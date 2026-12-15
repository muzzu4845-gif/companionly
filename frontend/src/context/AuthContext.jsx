import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { authApi } from '../services/endpoints.js';
import { errorMessage } from '../services/api.js';

const AuthContext = createContext(null);
const TOKEN_KEY = 'companionly_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  // Every login/register/boot attempt increments this; late responses from a
  // previous session are ignored instead of overwriting the current user.
  const generation = useRef(0);

  const restore = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setAuthError('');
      setUser(null);
      setLoading(false);
      return;
    }

    const gen = ++generation.current;
    setLoading(true);
    setAuthError('');
    try {
      const { data } = await authApi.me();
      if (gen !== generation.current) return;
      setUser(data.user);
    } catch (err) {
      if (gen !== generation.current) return;
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        // Token rejected or the account was suspended: end the local session.
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
      } else {
        // Transport/5xx failure must not delete a possibly valid token.
        setUser(null);
        setAuthError(errorMessage(err, 'Could not reach the server. Please check your connection and retry.'));
      }
    } finally {
      if (gen === generation.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    restore();
  }, [restore]);

  useEffect(() => {
    const handleExpired = () => setUser(null);
    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await authApi.login({ email, password });
    generation.current += 1;
    localStorage.setItem(TOKEN_KEY, data.token);
    setUser(data.user);
    setAuthError('');
    setLoading(false);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await authApi.register(payload);
    generation.current += 1;
    localStorage.setItem(TOKEN_KEY, data.token);
    setUser(data.user);
    setAuthError('');
    setLoading(false);
    return data;
  }, []);

  const logout = useCallback(async () => {
    generation.current += 1;
    try {
      await authApi.logout();
    } catch {
      /* token may already be invalid */
    }
    localStorage.removeItem(TOKEN_KEY);
    setAuthError('');
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    const { data } = await authApi.me();
    // Ignore a response that belongs to a session we have already replaced.
    if (localStorage.getItem(TOKEN_KEY) !== token) return null;
    setUser(data.user);
    return data.user;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      authError,
      retry: restore,
      login,
      register,
      logout,
      refresh,
      setUser,
      isAuthenticated: Boolean(user),
      isCompanion: user?.role === 'companion',
      isAdmin: user?.role === 'admin',
      emailVerified: Boolean(user?.emailVerified),
    }),
    [user, loading, authError, restore, login, register, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
