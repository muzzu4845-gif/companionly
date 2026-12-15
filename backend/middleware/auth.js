import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/ApiError.js';
import { verifyToken } from '../utils/token.js';

const extractToken = (req) => {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  if (req.cookies?.token) return req.cookies.token;
  return null;
};

export const protect = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) throw new ApiError(401, 'Not authenticated. Please log in.');

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new ApiError(401, 'Session expired. Please log in again.');
  }

  const user = await User.findById(payload.id).select('+phone');
  if (!user) throw new ApiError(401, 'Account no longer exists.');
  if (!user.isActive) throw new ApiError(403, 'This account has been suspended. Contact support.');
  if (Number(payload.tv || 0) !== Number(user.tokenVersion || 0)) {
    throw new ApiError(401, 'Session expired. Please log in again.');
  }

  req.user = user;
  next();
});

/** Optional auth: attaches req.user when a valid token is present. */
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const payload = verifyToken(token);
    const user = await User.findById(payload.id);
    if (
      user &&
      user.isActive &&
      Number(payload.tv || 0) === Number(user.tokenVersion || 0)
    ) {
      req.user = user;
    }
  } catch {
    /* ignore invalid token for optional routes */
  }
  return next();
});

export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) return next(new ApiError(401, 'Not authenticated.'));
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to do that.'));
  }
  return next();
};

export const requireVerifiedEmail = (req, _res, next) => {
  if (!req.user?.emailVerified) {
    return next(new ApiError(403, 'Please verify your email before continuing.'));
  }
  return next();
};
