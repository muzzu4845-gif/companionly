import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext.jsx';
import { messageApi } from '../services/endpoints.js';

const SocketContext = createContext(null);
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [unread, setUnread] = useState(0);
  const [onlineIds, setOnlineIds] = useState(() => new Set());

  const refreshUnread = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await messageApi.unread();
      setUnread(data.count);
    } catch {
      /* ignore */
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setUnread(0);
      return undefined;
    }
    refreshUnread();

    const token = localStorage.getItem('companionly_token');
    const s = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 8,
    });

    s.on('connect', () => {
      setOnlineIds((prev) => new Set(prev).add(String(user.id)));
    });
    s.on('message:new', (message) => {
      if (String(message.receiverId) === String(user.id)) setUnread((n) => n + 1);
      window.dispatchEvent(new CustomEvent('chat:message', { detail: message }));
    });
    s.on('presence:update', ({ userId, isOnline }) => {
      setOnlineIds((prev) => {
        const next = new Set(prev);
        if (isOnline) next.add(String(userId));
        else next.delete(String(userId));
        return next;
      });
    });

    setSocket(s);

    return () => {
      s.disconnect();
      setSocket(null);
    };
  }, [user, refreshUnread]);

  const value = useMemo(
    () => ({ socket, unread, setUnread, refreshUnread, onlineIds }),
    [socket, unread, refreshUnread, onlineIds]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
};
