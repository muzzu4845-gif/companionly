import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext.jsx';
import { messageApi } from '../services/endpoints.js';

const SocketContext = createContext(null);
// Same-origin deploys (Render serves the SPA) need no extra configuration.
const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000' : window.location.origin);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [unread, setUnread] = useState(0);
  const [onlineIds, setOnlineIds] = useState(() => new Set());
  // Ignore unread counts from requests that were overtaken by a newer one.
  const unreadRequest = useRef(0);

  const refreshUnread = useCallback(async () => {
    if (!user) return;
    const seq = ++unreadRequest.current;
    try {
      const { data } = await messageApi.unread();
      if (seq === unreadRequest.current) setUnread(data.count);
    } catch {
      /* ignore */
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setUnread(0);
      setOnlineIds(new Set());
      return undefined;
    }
    refreshUnread();

    const token = localStorage.getItem('companionly_token');
    const s = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 8,
    });

    const markSelfOnline = () =>
      setOnlineIds((prev) => new Set(prev).add(String(user.id)));

    s.on('connect', () => {
      markSelfOnline();
      // Reconnected or first connected: catch up on anything missed.
      refreshUnread();
      window.dispatchEvent(new CustomEvent('chat:resync'));
    });
    s.on('presence:snapshot', ({ userIds } = {}) => {
      setOnlineIds(new Set((Array.isArray(userIds) ? userIds : []).map(String)));
    });
    s.on('message:new', (message) => {
      if (String(message.receiverId) === String(user.id)) setUnread((n) => n + 1);
      window.dispatchEvent(new CustomEvent('chat:message', { detail: message }));
    });
    s.on('presence:update', ({ userId, isOnline } = {}) => {
      if (!userId) return;
      setOnlineIds((prev) => {
        const next = new Set(prev);
        if (isOnline) next.add(String(userId));
        else next.delete(String(userId));
        return next;
      });
    });
    s.on('connect_error', (err) => {
      // Expired credentials: surface it so the app can ask the user to log in.
      if (/session expired|invalid session|authentication required/i.test(err?.message || '')) {
        window.dispatchEvent(new CustomEvent('auth:expired'));
      }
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
