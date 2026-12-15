import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/ApiError.js';
import { isAdult } from '../utils/age.js';
import { randomCode, randomToken, sha256, signToken } from '../utils/token.js';
import { sendPasswordResetEmail, sendVerificationEmail } from '../utils/mailer.js';
import { publicOrigin } from '../utils/origin.js';

const devCodes = () => process.env.SHOW_DEV_CODES === 'true' && process.env.NODE_ENV !== 'production';

const issueVerification = async (user, { strict = false } = {}) => {
  const code = randomCode(6);
  // Deliver first, then commit the code. If delivery fails the previously
  // issued (still usable) code is preserved instead of being replaced by an
  // undelivered one.
  try {
    await sendVerificationEmail(user, code);
  } catch (err) {
    console.error('[mail] failed to send verification email:', err.message);
    if (strict) throw new ApiError(502, 'The verification email could not be sent. Please try again.');
    return { code, delivered: false };
  }
  user.verificationCodeHash = sha256(code);
  user.verificationCodeExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save({ validateBeforeSave: false });
  return { code, delivered: true };
};

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    phone = '',
    password,
    dateOfBirth,
    gender,
    role = 'user',
    location = {},
    bio = '',
    interests = [],
    languages = [],
    hobbies = [],
    profileImage = '',
  } = req.body;

  if (!isAdult(dateOfBirth)) {
    throw new ApiError(400, 'You must be at least 18 years old to use this platform.');
  }

  const normalizedRole = role === 'companion' ? 'companion' : 'user';
  if (normalizedRole === 'companion' && gender !== 'female') {
    throw new ApiError(400, 'Companion profiles are available to female members only.');
  }

  const existing = await User.findOne({ email: String(email).toLowerCase() });
  if (existing) throw new ApiError(409, 'An account with that email already exists.');

  const user = await User.create({
    name,
    email,
    phone,
    password,
    dateOfBirth,
    gender,
    role: normalizedRole,
    location: { city: location.city || '', country: location.country || '' },
    bio,
    interests,
    languages,
    hobbies,
    profileImage,
    verificationStatus: normalizedRole === 'companion' ? 'pending' : 'unverified',
  });

  const verification = await issueVerification(user);

  res.status(201).json({
    success: true,
    message: verification.delivered
      ? 'Account created. Check your email for the verification code.'
      : 'Account created, but we could not deliver the verification email. Use "Resend code" shortly.',
    verificationSent: verification.delivered,
    token: signToken(user),
    user: user.toPublic(user),
    ...(devCodes() ? { devCode: verification.code } : {}),
  });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password +phone');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Incorrect email or password.');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'This account has been suspended. Please contact support.');
  }
  if (!isAdult(user.dateOfBirth)) {
    throw new ApiError(403, 'This platform is for adults aged 18 and over.');
  }

  user.isOnline = true;
  user.lastSeen = new Date();
  await user.save({ validateBeforeSave: false });

  res.json({
    success: true,
    message: 'Welcome back.',
    token: signToken(user),
    user: user.toPublic(user),
  });
});

// GET /api/auth/me
export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user.toPublic(req.user) });
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    req.user.isOnline = false;
    req.user.lastSeen = new Date();
    await req.user.save({ validateBeforeSave: false });
  }
  res.clearCookie('token');
  res.json({ success: true, message: 'You have been logged out.' });
});

// POST /api/auth/verify-email
export const verifyEmail = asyncHandler(async (req, res) => {
  const { code } = req.body;
  const user = await User.findById(req.user._id).select(
    '+verificationCodeHash +verificationCodeExpires +phone'
  );
  if (user.emailVerified) {
    return res.json({ success: true, message: 'Email already verified.', user: user.toPublic(user) });
  }
  if (
    !user.verificationCodeHash ||
    !user.verificationCodeExpires ||
    user.verificationCodeExpires < new Date()
  ) {
    throw new ApiError(400, 'That code has expired. Request a new one.');
  }
  if (user.verificationCodeHash !== sha256(String(code).trim())) {
    throw new ApiError(400, 'That verification code is not correct.');
  }

  user.emailVerified = true;
  user.verificationCodeHash = undefined;
  user.verificationCodeExpires = undefined;
  if (user.role === 'companion' && user.verificationStatus === 'unverified') {
    user.verificationStatus = 'pending';
  }
  await user.save({ validateBeforeSave: false });

  res.json({ success: true, message: 'Email verified. Welcome aboard!', user: user.toPublic(user) });
});

// POST /api/auth/resend-verification
export const resendVerification = asyncHandler(async (req, res) => {
  if (req.user.emailVerified) {
    return res.json({ success: true, message: 'Email already verified.' });
  }
  const verification = await issueVerification(req.user, { strict: true });
  res.json({
    success: true,
    message: 'A new verification code has been sent.',
    ...(devCodes() ? { devCode: verification.code } : {}),
  });
});

// POST /api/auth/forgot-password
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: String(email).toLowerCase() });
  const generic = {
    success: true,
    message:
      'If an account exists for that email, reset instructions have been sent. If nothing arrives, please try again shortly.',
  };

  if (!user || !user.isActive) return res.json(generic);

  const token = randomToken();
  const link = `${publicOrigin(req)}/reset-password?token=${token}`;

  // Send before storing the replacement credential. A failed delivery must
  // not invalidate a reset link the user may still have in their inbox.
  try {
    await sendPasswordResetEmail(user, link);
  } catch (err) {
    console.error('[mail] failed to send reset email:', err.message);
    return res.json(generic);
  }

  user.resetPasswordHash = sha256(token);
  user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  return res.json({ ...generic, ...(devCodes() ? { devToken: token, devLink: link } : {}) });
});

// POST /api/auth/reset-password
export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const user = await User.findOne({
    resetPasswordHash: sha256(token),
    resetPasswordExpires: { $gt: new Date() },
  }).select('+password +resetPasswordHash +resetPasswordExpires');

  if (!user) throw new ApiError(400, 'That reset link is invalid or has expired.');

  user.password = password;
  user.resetPasswordHash = undefined;
  user.resetPasswordExpires = undefined;
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();

  res.json({ success: true, message: 'Password updated. You can now log in.' });
});

// PUT /api/auth/password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, password } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw new ApiError(400, 'Your current password is not correct.');
  }
  user.password = password;
  // Revoke every previously issued token, then keep this browser signed in
  // by handing it a freshly signed token.
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save({ validateBeforeSave: false });
  res.json({ success: true, message: 'Password changed successfully.', token: signToken(user) });
});
