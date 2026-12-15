import Connection from '../models/Connection.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/ApiError.js';

const shape = (c) => ({
  id: c._id,
  message: c.message,
  status: c.status,
  createdAt: c.createdAt,
  requester: c.requesterId?.toPublic ? c.requesterId.toPublic() : c.requesterId,
  companion: c.companionId?.toPublic ? c.companionId.toPublic() : c.companionId,
});

/** POST /api/connections */
export const sendConnectionRequest = asyncHandler(async (req, res) => {
  const { companionId, message = '' } = req.body;
  if (String(companionId) === String(req.user._id)) throw new ApiError(400, 'Invalid request.');

  const companion = await User.findOne({ _id: companionId, role: 'companion', isActive: true, profileVisible: true });
  if (!companion) throw new ApiError(404, 'Companion not found.');
  if (companion.blockedUsers.some((id) => String(id) === String(req.user._id))) {
    throw new ApiError(403, 'You cannot connect with this companion.');
  }

  const existing = await Connection.findOne({ requesterId: req.user._id, companionId: companion._id });
  if (existing) {
    if (existing.status === 'accepted') throw new ApiError(409, 'You are already connected.');
    if (existing.status === 'pending') throw new ApiError(409, 'Your request is already pending.');
    // Re-send only from the state that authorised it: a concurrent acceptance
    // must not be overwritten by this write.
    const resent = await Connection.findOneAndUpdate(
      { _id: existing._id, status: 'declined' },
      { $set: { status: 'pending', message: String(message).slice(0, 500) } },
      { new: true }
    );
    if (!resent) {
      throw new ApiError(409, 'This request can no longer be re-sent. Refresh to see its latest status.');
    }
    return res.json({ success: true, message: 'Connection request re-sent.', data: shape(resent) });
  }

  let conn;
  try {
    conn = await Connection.create({
      requesterId: req.user._id,
      companionId: companion._id,
      message: String(message).slice(0, 500),
    });
  } catch (err) {
    if (err?.code === 11000) throw new ApiError(409, 'Your request is already pending.');
    throw err;
  }
  res.status(201).json({
    success: true,
    message: `Connection request sent to ${companion.name}.`,
    data: shape(conn),
  });
});

/** GET /api/connections/received */
export const receivedConnections = asyncHandler(async (req, res) => {
  if (req.user.role !== 'companion') throw new ApiError(403, 'Only companions receive connection requests.');
  const list = await Connection.find({ companionId: req.user._id })
    .sort({ createdAt: -1 })
    .populate('requesterId', 'name profileImage gender age location');
  res.json({ success: true, data: list.map(shape) });
});

/** GET /api/connections/sent */
export const sentConnections = asyncHandler(async (req, res) => {
  const list = await Connection.find({ requesterId: req.user._id })
    .sort({ createdAt: -1 })
    .populate('companionId', 'name profileImage gender age location isVerified');
  res.json({ success: true, data: list.map(shape) });
});

const respond = (decision) =>
  asyncHandler(async (req, res) => {
    // Atomic: only the first decision on a pending record takes effect.
    const conn = await Connection.findOneAndUpdate(
      { _id: req.params.id, companionId: req.user._id, status: 'pending' },
      { $set: { status: decision } },
      { new: true }
    ).populate('requesterId', 'name profileImage gender age location');
    if (!conn) throw new ApiError(409, 'This request is no longer pending. Refresh to see its latest status.');
    res.json({
      success: true,
      message: decision === 'accepted' ? 'Connection accepted. You can now chat.' : 'Connection declined.',
      data: shape(conn),
    });
  });

export const acceptConnection = respond('accepted');
export const declineConnection = respond('declined');
