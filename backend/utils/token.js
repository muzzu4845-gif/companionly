import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const WEAK_SECRETS = new Set([
  'dev-only-insecure-secret-change-me',
  'replace-with-a-long-random-secret',
  'change-me',
  'secret',
]);

const SECRET = () => {
  const secret = String(process.env.JWT_SECRET || '').trim();
  if (!secret) {
    throw new Error('JWT_SECRET is missing. Set a long random value in backend/.env before starting the server.');
  }
  if (process.env.NODE_ENV === 'production' && (WEAK_SECRETS.has(secret) || secret.length < 32)) {
    throw new Error('JWT_SECRET is too weak for production. Use at least 32 random characters.');
  }
  return secret;
};

/** Fail fast on startup when the signing secret is not configured. */
export const assertAuthConfig = () => {
  SECRET();
};

export const signToken = (user) =>
  jwt.sign({ id: String(user._id), role: user.role, tv: Number(user.tokenVersion || 0) }, SECRET(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

export const verifyToken = (token) => jwt.verify(token, SECRET());

export const randomCode = (digits = 6) => {
  const max = 10 ** digits;
  return String(crypto.randomInt(0, max)).padStart(digits, '0');
};

export const randomToken = () => crypto.randomBytes(32).toString('hex');

export const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');
