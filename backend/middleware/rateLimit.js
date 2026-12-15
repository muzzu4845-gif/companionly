import rateLimit from 'express-rate-limit';
import { consumeMessageQuota } from '../utils/messageQuota.js';

const isDev = process.env.NODE_ENV !== 'production';

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isDev ? 5000 : 400,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please slow down and try again shortly.' },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isDev ? 500 : 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Try again in 15 minutes.' },
});

/**
 * Per-user messaging quota shared with Socket.IO sends so switching
 * transports cannot bypass the limit.
 */
export const messageLimiter = (req, res, next) => {
  if (!req.user?._id) return next();
  if (!consumeMessageQuota(req.user._id)) {
    return res.status(429).json({ success: false, message: 'You are sending messages too quickly.' });
  }
  return next();
};
