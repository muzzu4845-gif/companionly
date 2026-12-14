import User from '../models/User.js';
import Message from '../models/Message.js';
import { verifyToken } from '../utils/token.js';
import { canCommunicate } from '../controllers/messageController.js';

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

export const initSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));
      const payload = verifyToken(token);
      const user = await User.findById(payload.id);
      if (!user || !user.isActive) return next(new Error('Account unavailable'));
      socket.user = { id: String(user._id), name: user.name, role: user.role };
      return next();
    } catch {
      return next(new Error('Invalid session'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.user.id;
    socket.join(`user:${userId}`);

    const size = addSocket(userId, socket.id);
    if (size === 1) {
      await User.updateOne({ _id: userId }, { isOnline: true, lastSeen: new Date() });
      socket.broadcast.emit('presence:update', { userId, isOnline: true });
    }

    socket.on('message:send', async (payload = {}, ack = () => {}) => {
      try {
        const { receiverId, message } = payload;
        if (!receiverId || !message || !String(message).trim()) {
          return ack({ success: false, message: 'Message cannot be empty' });
        }
        if (!(await canCommunicate(userId, receiverId))) {
          return ack({ success: false, message: 'You are not allowed to message this member' });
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
        ack({ success: true, data: dto });
        return undefined;
      } catch (err) {
        console.error('[socket] message:send failed:', err.message);
        return ack({ success: false, message: 'Could not send message' });
      }
    });

    socket.on('message:read', async ({ partnerId } = {}) => {
      if (!partnerId) return;
      const result = await Message.updateMany(
        { senderId: partnerId, receiverId: userId, readStatus: false },
        { $set: { readStatus: true } }
      );
      if (result.modifiedCount) {
        io.to(`user:${partnerId}`).emit('message:read', { by: userId });
      }
    });

    socket.on('typing', ({ receiverId, isTyping } = {}) => {
      if (!receiverId) return;
      socket.to(`user:${receiverId}`).emit('typing', { userId, isTyping: Boolean(isTyping) });
    });

    socket.on('disconnect', async () => {
      const remaining = removeSocket(userId, socket.id);
      if (remaining === 0) {
        await User.updateOne({ _id: userId }, { isOnline: false, lastSeen: new Date() });
        socket.broadcast.emit('presence:update', { userId, isOnline: false });
      }
    });
  });

  return io;
};

export const onlineUserIds = () => [...connections.keys()];
