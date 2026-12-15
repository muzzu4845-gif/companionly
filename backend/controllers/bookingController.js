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
  const requested = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(requested.getTime()) || requested.toISOString().slice(0, 10) !== date) {
    throw new ApiError(400, 'Please choose a valid calendar date.');
  }
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  if (date < todayStr) throw new ApiError(400, 'Please choose a date today or later.');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new ApiError(400, 'Please choose a valid time.');

  const duplicate = await Booking.findOne({
    userId: req.user._id,
    companionId: companion._id,
    date,
    time,
    status: { $in: ['pending', 'accepted'] },
  });
  if (duplicate) throw new ApiError(409, 'You already have an open request for that date and time.');

  let booking;
  try {
    booking = await Booking.create({
      userId: req.user._id,
      companionId: companion._id,
      date,
      time,
      activity,
      location,
      message,
    });
  } catch (err) {
    if (err?.code === 11000) {
      throw new ApiError(409, 'You already have an open request for that date and time.');
    }
    throw err;
  }

  const populated = await booking.populate(POPULATE);
  res.status(201).json({
    success: true,
    message: `Request sent to ${companion.name}. They will respond soon.`,
    data: shape(populated),
  });
});

const STATUSES = ['pending', 'accepted', 'rejected', 'cancelled', 'completed'];

const statusFilter = (status) => {
  if (!status) return undefined;
  if (!STATUSES.includes(status)) throw new ApiError(400, 'Invalid booking status filter.');
  return status;
};

/** GET /api/bookings/my - requests I sent */
export const myBookings = asyncHandler(async (req, res) => {
  const filter = { userId: req.user._id };
  const status = statusFilter(req.query.status);
  if (status) filter.status = status;
  const bookings = await Booking.find(filter).sort({ createdAt: -1 }).populate(POPULATE);
  res.json({ success: true, data: bookings.map(shape) });
});

/** GET /api/bookings/received - requests sent to me (companion) */
export const receivedBookings = asyncHandler(async (req, res) => {
  if (req.user.role !== 'companion') {
    throw new ApiError(403, 'Only companions receive booking requests.');
  }
  const filter = { companionId: req.user._id };
  const status = statusFilter(req.query.status);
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
    const booking = await Booking.findById(req.params.id);
    if (!booking) throw new ApiError(404, 'Booking not found.');

    const isCompanion = String(booking.companionId) === String(req.user._id);
    const isRequester = String(booking.userId) === String(req.user._id);

    if (requireCompanion && !isCompanion) {
      throw new ApiError(403, 'Only the companion can respond to this request.');
    }
    if (!requireCompanion && !isCompanion && !isRequester) {
      throw new ApiError(403, 'You do not have access to this booking.');
    }
    if (!fromStatuses.includes(booking.status)) {
      throw new ApiError(400, `This request can no longer be ${toStatus}.`);
    }

    const update = {
      status: toStatus,
      responseMessage: String(req.body?.responseMessage || '').slice(0, 500),
      respondedAt: new Date(),
    };
    if (toStatus === 'cancelled') update.cancelledBy = req.user._id;

    // Conditional write: only the caller that still sees an allowed
    // predecessor status wins. The loser gets a conflict instead of silently
    // overwriting the other decision.
    const updated = await Booking.findOneAndUpdate(
      { _id: booking._id, status: { $in: fromStatuses } },
      { $set: update, $unset: { activeKey: 1 } },
      { new: true }
    ).populate(POPULATE);
    if (!updated) {
      throw new ApiError(409, 'This request was already updated by someone else. Refresh to see the latest status.');
    }

    // Chat opens once a request is accepted. The connection row is a second
    // commit, so retry it and roll the acceptance back if it cannot be made
    // durable: that keeps "accepted" and chat authority in agreement and lets
    // the companion simply retry.
    if (toStatus === 'accepted') {
      const requester = String(updated.userId?._id || updated.userId);
      const companion = String(updated.companionId?._id || updated.companionId);
      const activeKey = `${requester}:${companion}:${updated.date}:${updated.time}`;
      let linked = false;
      let lastErr;
      for (let attempt = 0; attempt < 3 && !linked; attempt += 1) {
        try {
          await Connection.findOneAndUpdate(
            { requesterId: requester, companionId: companion },
            { $set: { status: 'accepted' } },
            { upsert: true, new: true }
          );
          linked = true;
        } catch (err) {
          lastErr = err;
          // A concurrent upsert can win the unique index race; retrying turns
          // that into a normal update.
          if (err?.code !== 11000) {
            await new Promise((resolve) => setTimeout(resolve, 100 * (attempt + 1)));
          }
        }
      }

      if (!linked) {
        console.error('[connection] sync failed:', lastErr?.message);
        await Booking.updateOne(
          { _id: updated._id, status: 'accepted', respondedAt: update.respondedAt },
          { $set: { status: 'pending', activeKey, responseMessage: '' }, $unset: { respondedAt: 1 } }
        ).catch((err) => console.error('[booking] accept rollback failed:', err.message));
        throw new ApiError(
          503,
          'The connection could not be finalized. Please try accepting again.'
        );
      }
    }

    res.json({ success: true, message: `Booking ${toStatus}.`, data: shape(updated) });
  });

export const acceptBooking = transition(['pending'], 'accepted', { requireCompanion: true });
export const rejectBooking = transition(['pending'], 'rejected', { requireCompanion: true });
export const cancelBooking = transition(['pending', 'accepted'], 'cancelled');
export const completeBooking = transition(['accepted'], 'completed', { requireCompanion: true });

/** GET /api/bookings/upcoming - companion's confirmed upcoming meetups */
export const upcomingBookings = asyncHandler(async (req, res) => {
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const bookings = await Booking.find({
    companionId: req.user._id,
    status: 'accepted',
    date: { $gte: today },
  })
    .sort({ date: 1, time: 1 })
    .populate(POPULATE);
  res.json({ success: true, data: bookings.map(shape) });
});
