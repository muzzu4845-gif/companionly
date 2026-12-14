import Booking from '../models/Booking.js';
import User from '../models/User.js';
import Connection from '../models/Connection.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/ApiError.js';

const POPULATE = [
  { path: 'userId', select: 'name profileImage gender age lastSeen isOnline' },
  { path: 'companionId', select: 'name profileImage gender age location lastSeen isOnline' },
];

const shape = (b) => ({
  id: b._id,
  date: b.date,
  time: b.time,
  activity: b.activity,
  location: b.location,
  message: b.message,
  status: b.status,
  responseMessage: b.responseMessage,
  createdAt: b.createdAt,
  updatedAt: b.updatedAt,
  user: b.userId && b.userId.toPublic ? b.userId.toPublic() : b.userId,
  companion: b.companionId && b.companionId.toPublic ? b.companionId.toPublic() : b.companionId,
});

const assertParty = (booking, userId) =>
  String(booking.userId?._id || booking.userId) === String(userId) ||
  String(booking.companionId?._id || booking.companionId) === String(userId);

/** POST /api/bookings */
export const createBooking = asyncHandler(async (req, res) => {
  const { companionId, date, time, activity, location, message = '' } = req.body;

  if (String(companionId) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot book yourself.');
  }

  const companion = await User.findOne({ _id: companionId, role: 'companion' });
  if (!companion || !companion.isActive || !companion.profileVisible) {
    throw new ApiError(404, 'Companion is not available.');
  }
  if (!companion.acceptingBookings) {
    throw new ApiError(400, 'This companion is not accepting new requests right now.');
  }
  if (companion.blockedUsers.some((id) => String(id) === String(req.user._id))) {
    throw new ApiError(403, 'You cannot send a request to this companion.');
  }
  if (req.user.blockedUsers.some((id) => String(id) === String(companion._id))) {
    throw new ApiError(403, 'Unblock this companion before sending a request.');
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ApiError(400, 'Please choose a valid date.');
  const requested = new Date(`${date}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (Number.isNaN(requested.getTime()) || requested < today) {
    throw new ApiError(400, 'Please choose a date today or later.');
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new ApiError(400, 'Please choose a valid time.');

  const duplicate = await Booking.findOne({
    userId: req.user._id,
    companionId: companion._id,
    date,
    time,
    status: { $in: ['pending', 'accepted'] },
  });
  if (duplicate) throw new ApiError(409, 'You already have an open request for that date and time.');

  const booking = await Booking.create({
    userId: req.user._id,
    companionId: companion._id,
    date,
    time,
    activity,
    location,
    message,
  });

  const populated = await booking.populate(POPULATE);
  res.status(201).json({
    success: true,
    message: `Request sent to ${companion.name}. They will respond soon.`,
    data: shape(populated),
  });
});

/** GET /api/bookings/my - requests I sent */
export const myBookings = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { userId: req.user._id };
  if (status) filter.status = status;
  const bookings = await Booking.find(filter).sort({ createdAt: -1 }).populate(POPULATE);
  res.json({ success: true, data: bookings.map(shape) });
});

/** GET /api/bookings/received - requests sent to me (companion) */
export const receivedBookings = asyncHandler(async (req, res) => {
  if (req.user.role !== 'companion') {
    throw new ApiError(403, 'Only companions receive booking requests.');
  }
  const { status } = req.query;
  const filter = { companionId: req.user._id };
  if (status) filter.status = status;
  const bookings = await Booking.find(filter).sort({ createdAt: -1 }).populate(POPULATE);
  res.json({ success: true, data: bookings.map(shape) });
});

/** GET /api/bookings/:id */
export const getBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate(POPULATE);
  if (!booking) throw new ApiError(404, 'Booking not found.');
  if (!assertParty(booking, req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have access to this booking.');
  }
  res.json({ success: true, data: shape(booking) });
});

const transition = (fromStatuses, toStatus, { requireCompanion = false } = {}) =>
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id).populate(POPULATE);
    if (!booking) throw new ApiError(404, 'Booking not found.');

    const isCompanion = String(booking.companionId?._id || booking.companionId) === String(req.user._id);
    const isRequester = String(booking.userId?._id || booking.userId) === String(req.user._id);

    if (requireCompanion && !isCompanion) {
      throw new ApiError(403, 'Only the companion can respond to this request.');
    }
    if (!requireCompanion && !isCompanion && !isRequester) {
      throw new ApiError(403, 'You do not have access to this booking.');
    }
    if (!fromStatuses.includes(booking.status)) {
      throw new ApiError(400, `This request can no longer be ${toStatus}.`);
    }

    booking.status = toStatus;
    booking.responseMessage = String(req.body?.responseMessage || '').slice(0, 500);
    booking.respondedAt = new Date();
    if (toStatus === 'cancelled') booking.cancelledBy = req.user._id;
    await booking.save();

    // Chat opens once a request is accepted.
    if (toStatus === 'accepted') {
      const requester = String(booking.userId._id || booking.userId);
      const companion = String(booking.companionId._id || booking.companionId);
      await Connection.findOneAndUpdate(
        { requesterId: requester, companionId: companion },
        { $set: { status: 'accepted' } },
        { upsert: true, new: true }
      ).catch((err) => console.error('[connection] sync failed:', err.message));
    }

    res.json({ success: true, message: `Booking ${toStatus}.`, data: shape(booking) });
  });

export const acceptBooking = transition(['pending'], 'accepted', { requireCompanion: true });
export const rejectBooking = transition(['pending'], 'rejected', { requireCompanion: true });
export const cancelBooking = transition(['pending', 'accepted'], 'cancelled');
export const completeBooking = transition(['accepted'], 'completed', { requireCompanion: true });

/** GET /api/bookings/upcoming - companion's confirmed upcoming meetups */
export const upcomingBookings = asyncHandler(async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const bookings = await Booking.find({
    companionId: req.user._id,
    status: 'accepted',
    date: { $gte: today },
  })
    .sort({ date: 1, time: 1 })
    .populate(POPULATE);
  res.json({ success: true, data: bookings.map(shape) });
});
