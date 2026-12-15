import { Router } from 'express';
import { body } from 'express-validator';
import {
  listConversations,
  getConversation,
  sendMessage,
  markRead,
  unreadCount,
} from '../controllers/messageController.js';
import { protect, requireVerifiedEmail } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { messageLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.use(protect);

router.get('/conversations', listConversations);
router.get('/unread/count', unreadCount);

router.post(
  '/',
  requireVerifiedEmail,
  messageLimiter,
  body('receiverId').isMongoId().withMessage('Invalid recipient'),
  body('message').trim().isLength({ min: 1, max: 2000 }).withMessage('Message must be 1-2000 characters'),
  validate,
  sendMessage
);

router.post('/:userId/read', markRead);
router.get('/:userId', getConversation);

export default router;
