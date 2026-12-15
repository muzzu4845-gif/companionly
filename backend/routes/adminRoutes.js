import { Router } from 'express';
import {
  dashboard,
  listUsers,
  updateUserStatus,
  listReports,
  updateReport,
  listBookings,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', dashboard);
router.get('/users', listUsers);
router.put('/users/:id/status', updateUserStatus);
router.get('/reports', listReports);
router.put('/reports/:id', updateReport);
router.get('/bookings', listBookings);

export default router;
