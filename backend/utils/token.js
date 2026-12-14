import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const SECRET = () => process.env.JWT_SECRET || 'dev-only-insecure-secret-change-me';

export const signToken = (user) =>
  jwt.sign({ id: String(user._id), role: user.role }, SECRET(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

export const verifyToken = (token) => jwt.verify(token, SECRET());

export const randomCode = (digits = 6) => {
  const max = 10 ** digits;
  return String(crypto.randomInt(0, max)).padStart(digits, '0');
};

export const randomToken = () => crypto.randomBytes(32).toString('hex');

export const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');
