import User from '../models/User.js';
import Message from '../models/Message.js';
import Connection from '../models/Connection.js';
import Booking from '../models/Booking.js';
import { verifyToken } from '../utils/token.js';
import { canCommunicate } from '../controllers/messageController.js';
import { consumeMessageQuota } from '../utils/messageQuota.js';

/** userId -> Set<socketId> */
const connections = new Map();

const addSocket = (userId, socketId) => {
  const set = connections.get(userId) || new Set();
  set.add(socketId);
  connections.set(userId, set);
  return set.size;
};

const removeSocket = (userId, socketId) => {
  const set = connections.get(userId);
  if (!set) return 0;
  set.delete(socketId);
  if (!set.size) connections.delete(userId);
  return set.size;
};

/** Event arguments are client-controlled: never destructure a non-object. */
const asObject = (value) => (value && typeof value === 'object' ? value : {});

/**
 * Accounts whose presence this user is allowed to observe: accepted
 * connections or open bookings, minus anyone either side has blocked.
 * Presence is private; unrelated members must not be able to monitor others.
 */
const relatedUserIds = async (userId) => {
  const [conns, bookings, me] = await Promise.all([
    Connection.find({
      status: 'accepted',
      $or: [{ requesterId: userId }, { companionId: userId }],
    })
      .select('requesterId companionId')
      .lean(),
    Booking.find({
      status: { $in: ['pending', 'accepted', 'completed'] },
      $or: [{ userId }, { companionId: userId }],
    })
      .select('userId companionId')
      .lean(),
    User.findById(userId).select('blockedUsers').lean(),
  ]);

  const ids = new Set();
  for (const c of conns) {
    ids.add(String(c.requesterId));
    ids.add(String(c.companionId));
  }
  for (const b of bookings) {
    ids.add(String(b.userId));
    ids.add(String(b.companionId));
  }
  ids.delete(String(userId));
  for (const blocked of me?.blockedUsers || []) ids.delete(String(blocked));

  if (ids.size) {
    // Drop accounts that have blocked this user.
    const blockers = await User.find({ _id: { $in: [...ids] }, blockedUsers: userId })
      .select('_id')
      .lean();
    for (const user of blockers) ids.delete(String(user._id));
  }
  return ids;
};

export const initSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));
      const payload = verifyToken(token);
      const user = await User.findById(payload.id);
      if (!user || !user.isActive) return next(new Error('Account unavailable'));
      if (Number(payload.tv || 0) !== Number(user.tokenVersion || 0)) {
        return next(new Error('Session expired'));
      }
      socket.user = {
        id: String(user._id),
        name: user.name,
        role: user.role,
        emailVerified: Boolean(user.emailVerified),
        tokenVersion: Number(user.tokenVersion || 0),
        expiresAt: payload.exp ? payload.exp * 1000 : null,
      };
      return next();
    } catch {
      return next(new Error('Invalid session'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user.id;
    let joined = false;

    // Existing sockets must honour the token's own expiry, not just the
    // handshake check.
    let expiryTimer = null;
    if (socket.user.expiresAt) {
      const delay = Math.min(Math.max(socket.user.expiresAt - Date.now(), 0), 2147483647);
      expiryTimer = setTimeout(() => {
        socket.emit('session:revoked', { reason: 'Session expired' });
        socket.disconnect(true);
      }, delay);
    }

    // Register listeners before any await: a disconnect that happens while we
    // write presence would otherwise be missed forever.
    socket.on('disconnect', () => {
      if (expiryTimer) clearTimeout(expiryTimer);
      if (!joined) return;
      joined = false;
      const remaining = removeSocket(userId, socket.id);
      if (remaining === 0) {
        User.updateOne({ _id: userId }, { isOnline: false, lastSeen: new Date() })
          .then(async () => {
            const related = await relatedUserIds(userId);
            if (related.size) {
              io.to([...related].map((id) => `user:${id}`)).emit('presence:update', {
                userId,
                isOnline: false,
              });
            }
          })
          .catch((err) => console.error('[socket] presence update failed:', err.message));
      }
    });

    socket.on('message:send', async (payload, ack) => {
      const reply = (data) => {
        if (typeof ack === 'function') ack(data);
      };
      try {
        const { receiverId, message } = asObject(payload);
        if (!receiverId || !message || !String(message).trim()) {
          return reply({ success: false, message: 'Message cannot be empty' });
        }
        if (!consumeMessageQuota(userId)) {
          return reply({ success: false, message: 'You are sending messages too quickly.' });
        }

        // Match the REST route: unverified senders cannot create messages and
        // a revoked or suspended session cannot keep sending on an old socket.
        const sender = await User.findById(userId).select('emailVerified isActive tokenVersion');
        if (!sender || !sender.isActive) {
          socket.emit('session:revoked', { reason: 'Account unavailable' });
          socket.disconnect(true);
          return reply({ success: false, message: 'Your session has ended. Please sign in again.' });
        }
        if (Number(sender.tokenVersion || 0) !== socket.user.tokenVersion) {
          socket.emit('session:revoked', { reason: 'Session expired' });
          socket.disconnect(true);
          return reply({ success: false, message: 'Your session has ended. Please sign in again.' });
        }
        if (!sender.emailVerified) {
          return reply({ success: false, message: 'Please verify your email before sending messages.' });
        }

        if (!(await canCommunicate(userId, receiverId))) {
          return reply({ success: false, message: 'You are not allowed to message this member' });
        }

        const doc = await Message.create({
          senderId: userId,
          receiverId,
          message: String(message).trim().slice(0, 2000),
        });
        const dto = {
          id: doc._id,
          senderId: doc.senderId,
          receiverId: doc.receiverId,
          message: doc.message,
          readStatus: doc.readStatus,
          createdAt: doc.createdAt,
        };
        io.to(`user:${receiverId}`).emit('message:new', dto);
        return reply({ success: true, data: dto });
      } catch (err) {
        console.error('[socket] message:send failed:', err.message);
        return reply({ success: false, message: 'Could not send message' });
      }
    });

    socket.on('message:read', async (payload) => {
      try {
        const { partnerId } = asObject(payload);
        if (!partnerId) return;
        const result = await Message.updateMany(
          { senderId: partnerId, receiverId: userId, readStatus: false },
          { $set: { readStatus: true } }
        );
        // Managing one's own inbox is fine after a block, but notifying the
        // blocked party is not. Only emit while the pair may still communicate.
        if (result.modifiedCount && (await canCommunicate(userId, partnerId))) {
          io.to(`user:${partnerId}`).emit('message:read', { by: userId });
        }
      } catch (err) {
        console.error('[socket] message:read failed:', err.message);
      }
    });

    socket.on('typing', async (payload) => {
      const { receiverId, isTyping } = asObject(payload);
      if (!receiverId) return;
      try {
        // Blocked or unrelated members must not receive typing signals.
        if (!(await canCommunicate(userId, receiverId))) return;
        socket.to(`user:${receiverId}`).emit('typing', { userId, isTyping: Boolean(isTyping) });
      } catch (err) {
        console.error('[socket] typing failed:', err.message);
      }
    });

    // Admission runs after the handshake so a suspension, token revocation or
    // disconnect that happened in between cannot leave a socket in the room.
    (async () => {
      const fresh = await User.findById(userId).select('isActive tokenVersion');
      if (
        !fresh ||
        !fresh.isActive ||
        Number(fresh.tokenVersion || 0) !== socket.user.tokenVersion
      ) {
        socket.emit('session:revoked', { reason: 'Account unavailable' });
        socket.disconnect(true);
        return;
      }
      if (socket.disconnected) return;

      socket.join(`user:${userId}`);
      const size = addSocket(userId, socket.id);
      joined = true;

      // Presence is limited to related accounts (connections and bookings).
      const related = await relatedUserIds(userId);
      socket.emit('presence:snapshot', {
        userIds: [...related].filter((id) => connections.has(id)),
      });

      if (size === 1) {
        await User.updateOne({ _id: userId }, { isOnline: true, lastSeen: new Date() });
        if (related.size) {
          io.to([...related].map((id) => `user:${id}`)).emit('presence:update', {
            userId,
            isOnline: true,
          });
        }
      }
    })().catch((err) => {
      console.error('[socket] admission failed:', err.message);
      socket.disconnect(true);
    });
  });

  return io;
};

export const onlineUserIds = () => [...connections.keys()];

/**
 * Force every live socket of an account offline. Used when an administrator
 * suspends the account so the change applies without waiting for reconnect.
 */
export const disconnectUser = (io, userId, reason = 'Session ended') => {
  if (!io || !userId) return 0;
  const room = `user:${userId}`;
  const sockets = io.sockets.adapter.rooms.get(room);
  const count = sockets ? sockets.size : 0;
  if (count) {
    io.to(room).emit('session:revoked', { reason });
    io.in(room).disconnectSockets(true);
  }
  return count;
};
