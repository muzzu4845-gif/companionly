import { Router } from 'express';
import { body } from 'express-validator';
import {
  register,
  login,
  me,
  logout,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  changePassword,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimit.js';

const router = Router();

const passwordRule = body('password')
  .isLength({ min: 8, max: 72 })
  .withMessage('Password must be 8-72 characters long')
  .custom((value) => {
    if (Buffer.byteLength(String(value), 'utf8') > 72) {
      throw new Error('Password must be at most 72 bytes when UTF-8 encoded');
    }
    return true;
  })
  .matches(/[a-zA-Z]/)
  .withMessage('Password must include at least one letter')
  .matches(/[0-9]/)
  .withMessage('Password must include at least one number');

router.post(
  '/register',
  authLimiter,
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('phone')
    .optional({ values: 'falsy' })
    .matches(/^[+()\-\s0-9]{6,20}$/)
    .withMessage('Phone number looks invalid'),
  passwordRule,
  body('dateOfBirth').isISO8601().withMessage('A valid date of birth is required'),
  body('gender').isIn(['male', 'female', 'other']).withMessage('Choose a gender'),
  body('role').optional().isIn(['user', 'companion']).withMessage('Choose a valid account type'),
  body('bio').optional().isLength({ max: 1200 }),
  validate,
  register
);

router.post(
  '/login',
  authLimiter,
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
  login
);

router.get('/me', protect, me);
router.post('/logout', protect, logout);

router.post(
  '/verify-email',
  protect,
  authLimiter,
  body('code').isLength({ min: 4, max: 8 }).withMessage('Enter the code from your email'),
  validate,
  verifyEmail
);
router.post('/resend-verification', protect, authLimiter, resendVerification);

router.post(
  '/forgot-password',
  authLimiter,
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  validate,
  forgotPassword
);

router.post(
  '/reset-password',
  authLimiter,
  body('token').notEmpty().withMessage('Reset token is required'),
  passwordRule,
  validate,
  resetPassword
);

router.put(
  '/password',
  protect,
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  passwordRule,
  validate,
  changePassword
);

export default router;
