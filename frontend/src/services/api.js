import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || '/api';
export const ASSET_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/api\/?$/, '') || '';

const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('companionly_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    // Remember which session this request belongs to so a late 401 from an old
    // token cannot sign out a newer login.
    config.authToken = token;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error.config?.url || '';
    const sentToken = error.config?.authToken || '';
    const currentToken = localStorage.getItem('companionly_token');
    if (
      error.response?.status === 401 &&
      !url.includes('/auth/login') &&
      currentToken &&
      sentToken === currentToken
    ) {
      localStorage.removeItem('companionly_token');
      window.dispatchEvent(new CustomEvent('auth:expired'));
    }
    return Promise.reject(error);
  }
);

export const errorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  const data = error?.response?.data;
  if (data?.details?.length) return `${data.message} ${data.details.join(' ')}`.trim();
  return data?.message || error?.message || fallback;
};

/** Resolve an upload path returned by the API to a usable image URL. */
export const imageUrl = (path, fallback = '') => {
  if (!path) return fallback;
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;
  return `${ASSET_URL}${path}`;
};

export default api;
