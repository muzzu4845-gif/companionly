import Message from '../models/Message.js';
import User from '../models/User.js';
import Booking from '../models/Booking.js';
import Connection from '../models/Connection.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/ApiError.js';

const conversationKey = (a, b) => [String(a), String(b)].sort().join(':');

/**
 * Two members may message each other when they have an accepted connection or
 * any active/previous booking together, and neither has blocked the other.
 */
export const canCommunicate = async (aId, bId) => {
  const [a, b] = await Promise.all([
    User.findById(aId).select('blockedUsers isActive role'),
    User.findById(bId).select('blockedUsers isActive role'),
  ]);
  if (!a || !b || !a.isActive || !b.isActive) return false;
  if (a.blockedUsers.some((id) => String(id) === String(bId))) return false;
  if (b.blockedUsers.some((id) => String(id) === String(aId))) return false;
  if (a.role === 'user' && b.role === 'user') return false;

  const [conn, booking] = await Promise.all([
    Connection.findOne({
      $or: [
        { requesterId: aId, companionId: bId },
        { requesterId: bId, companionId: aId },
      ],
      status: 'accepted',
    }),
    Booking.findOne({
      $or: [
        { userId: aId, companionId: bId },
        { userId: bId, companionId: aId },
      ],
      status: { $in: ['pending', 'accepted', 'completed'] },
    }),
  ]);
  return Boolean(conn || booking);
};

/** GET /api/messages/conversations */
export const listConversations = asyncHandler(async (req, res) => {
  const me = req.user._id;
  const messages = await Message.aggregate([
    { $match: { $or: [{ senderId: me }, { receiverId: me }] } },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: '$conversationKey',
        lastMessage: { $first: '$message' },
        lastAt: { $first: '$createdAt' },
        lastSenderId: { $first: '$senderId' },
        unread: {
          $sum: {
            $cond: [
              { $and: [{ $eq: ['$receiverId', me] }, { $eq: ['$readStatus', false] }] },
              1,
              0,
            ],
          },
        },
      },
    },
    { $sort: { lastAt: -1 } },
    { $limit: 50 },
  ]);

  const otherIds = messages.map((m) => m._id.split(':').find((id) => id !== String(me)));
  const users = await User.find({ _id: { $in: otherIds } });
  const byId = new Map(users.map((u) => [String(u._id), u]));

  res.json({
    success: true,
    data: messages
      .map((m) => {
        const other = byId.get(m._id.split(':').find((id) => id !== String(me)));
        if (!other) return null;
        return {
          conversationKey: m._id,
          lastMessage: m.lastMessage,
          lastAt: m.lastAt,
          unread: m.unread,
          partner: other.toPublic(req.user),
        };
      })
      .filter(Boolean),
  });
});

/** GET /api/messages/:userId */
export const getConversation = asyncHandler(async (req, res) => {
  const otherId = req.params.userId;
  if (!(await canCommunicate(req.user._id, otherId))) {
    throw new ApiError(403, 'You can only message members you are connected with.');
  }

  const other = await User.findById(otherId);
  if (!other) throw new ApiError(404, 'User not found.');

  // Fetch the newest 500 messages, then reverse so the thread stays chronological.
  const newest = await Message.find({ conversationKey: conversationKey(req.user._id, otherId) })
    .sort({ createdAt: -1 })
    .limit(500);
  const messages = newest.reverse();

  const readResult = await Message.updateMany(
    { senderId: otherId, receiverId: req.user._id, readStatus: false },
    { $set: { readStatus: true } }
  );
  const io = req.app.get('io');
  if (io && readResult.modifiedCount) {
    io.to(`user:${otherId}`).emit('message:read', { by: String(req.user._id) });
  }

  res.json({
    success: true,
    data: {
      partner: other.toPublic(req.user),
      messages: messages.map((m) => ({
        id: m._id,
        senderId: m.senderId,
        receiverId: m.receiverId,
        message: m.message,
        readStatus: m.readStatus,
        createdAt: m.createdAt,
      })),
    },
  });
});

/** POST /api/messages */
export const sendMessage = asyncHandler(async (req, res) => {
  const { receiverId, message } = req.body;
  if (!message || !String(message).trim()) throw new ApiError(400, 'Message cannot be empty.');
  if (!(await canCommunicate(req.user._id, receiverId))) {
    throw new ApiError(403, 'You can only message members you are connected with.');
  }

  const doc = await Message.create({
    senderId: req.user._id,
    receiverId,
    message: String(message).trim().slice(0, 2000),
  });

  const io = req.app.get('io');
  if (io) {
    io.to(`user:${receiverId}`).emit('message:new', {
      id: doc._id,
      senderId: doc.senderId,
      receiverId: doc.receiverId,
      message: doc.message,
      readStatus: doc.readStatus,
      createdAt: doc.createdAt,
    });
  }

  res.status(201).json({
    success: true,
    data: {
      id: doc._id,
      senderId: doc.senderId,
      receiverId: doc.receiverId,
      message: doc.message,
      readStatus: doc.readStatus,
      createdAt: doc.createdAt,
    },
  });
});

/** POST /api/messages/:userId/read */
export const markRead = asyncHandler(async (req, res) => {
  const result = await Message.updateMany(
    { senderId: req.params.userId, receiverId: req.user._id, readStatus: false },
    { $set: { readStatus: true } }
  );
  const io = req.app.get('io');
  // The receiver may always tidy their own inbox, but a blocked member must
  // not be notified.
  if (io && result.modifiedCount && (await canCommunicate(req.user._id, req.params.userId))) {
    io.to(`user:${req.params.userId}`).emit('message:read', { by: String(req.user._id) });
  }
  res.json({ success: true, updated: result.modifiedCount });
});

/** GET /api/messages/unread/count */
export const unreadCount = asyncHandler(async (req, res) => {
  const count = await Message.countDocuments({ receiverId: req.user._id, readStatus: false });
  res.json({ success: true, count });
});
