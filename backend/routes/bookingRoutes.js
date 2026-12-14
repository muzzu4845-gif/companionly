import { Router } from 'express';
import { body } from 'express-validator';
import {
  createBooking,
  myBookings,
  receivedBookings,
  getBooking,
  acceptBooking,
  rejectBooking,
  cancelBooking,
  completeBooking,
  upcomingBookings,
} from '../controllers/bookingController.js';
import { protect, authorize, requireVerifiedEmail } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import Booking from '../models/Booking.js';

const router = Router();

router.use(protect);

router.post(
  '/',
  requireVerifiedEmail,
  body('companionId').isMongoId().withMessage('Choose a companion'),
  body('date').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Choose a valid date'),
  body('time').matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('Choose a valid time'),
  body('activity').isIn(Booking.ACTIVITIES).withMessage('Choose a valid activity'),
  body('location').trim().isLength({ min: 3, max: 200 }).withMessage('Add a public meeting location'),
  body('message').optional().isLength({ max: 1000 }),
  validate,
  createBooking
);

router.get('/my', myBookings);
router.get('/received', authorize('companion'), receivedBookings);
router.get('/upcoming', authorize('companion'), upcomingBookings);
router.get('/:id', getBooking);

router.put('/:id/accept', authorize('companion'), acceptBooking);
router.put('/:id/reject', authorize('companion'), rejectBooking);
router.put('/:id/cancel', cancelBooking);
router.put('/:id/complete', authorize('companion'), completeBooking);

export default router;
