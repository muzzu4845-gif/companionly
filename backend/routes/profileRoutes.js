import { Router } from 'express';
import { body } from 'express-validator';
import {
  listProfiles,
  getMeta,
  getProfile,
  updateProfile,
  uploadProfileImage,
  toggleBlock,
  getBlockStatus,
  reportProfile,
  toggleFavorite,
  listFavorites,
} from '../controllers/profileController.js';
import { protect, optionalAuth, requireVerifiedEmail } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { upload, validateImageContent } from '../middleware/upload.js';
import Report from '../models/Report.js';

const router = Router();

router.get('/', optionalAuth, listProfiles);
router.get('/meta', getMeta);
router.get('/favorites', protect, listFavorites);

router.put(
  '/:id',
  protect,
  body('name').optional().trim().isLength({ min: 2, max: 60 }),
  body('bio').optional().isLength({ max: 1200 }),
  validate,
  updateProfile
);

router.post('/upload', protect, upload.single('image'), validateImageContent, uploadProfileImage);

router.post('/:id/block', protect, toggleBlock);
router.get('/:id/block-status', protect, getBlockStatus);

router.post(
  '/:id/report',
  protect,
  requireVerifiedEmail,
  body('reason').isIn(Report.REASONS).withMessage('Choose a valid reason'),
  body('description').optional().isLength({ max: 1000 }),
  validate,
  reportProfile
);

router.post('/:id/favorite', protect, toggleFavorite);

router.get('/:id', optionalAuth, getProfile);

export default router;
