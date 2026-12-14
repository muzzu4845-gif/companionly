import { Router } from 'express';
import { body } from 'express-validator';
import {
  sendConnectionRequest,
  receivedConnections,
  sentConnections,
  acceptConnection,
  declineConnection,
} from '../controllers/connectionController.js';
import { protect, requireVerifiedEmail } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.post(
  '/',
  requireVerifiedEmail,
  body('companionId').isMongoId().withMessage('Choose a companion'),
  body('message').optional().isLength({ max: 500 }),
  validate,
  sendConnectionRequest
);
router.get('/received', receivedConnections);
router.get('/sent', sentConnections);
router.put('/:id/accept', acceptConnection);
router.put('/:id/decline', declineConnection);

export default router;
