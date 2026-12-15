import api from '../services/api.js';

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
  verifyEmail: (code) => api.post('/auth/verify-email', { code }),
  resendVerification: () => api.post('/auth/resend-verification'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }),
  changePassword: (currentPassword, password) => api.put('/auth/password', { currentPassword, password }),
};

export const profileApi = {
  list: (params) => api.get('/profiles', { params }),
  meta: () => api.get('/profiles/meta'),
  get: (id) => api.get(`/profiles/${id}`),
  update: (id, payload) => api.put(`/profiles/${id}`, payload),
  upload: (file, field = 'avatar') => {
    const form = new FormData();
    form.append('image', file);
    form.append('field', field);
    return api.post('/profiles/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  block: (id) => api.post(`/profiles/${id}/block`),
  report: (id, payload) => api.post(`/profiles/${id}/report`, payload),
  favorite: (id) => api.post(`/profiles/${id}/favorite`),
  favorites: () => api.get('/profiles/favorites'),
};

export const bookingApi = {
  create: (payload) => api.post('/bookings', payload),
  my: (params) => api.get('/bookings/my', { params }),
  received: (params) => api.get('/bookings/received', { params }),
  upcoming: () => api.get('/bookings/upcoming'),
  get: (id) => api.get(`/bookings/${id}`),
  accept: (id, responseMessage = '') => api.put(`/bookings/${id}/accept`, { responseMessage }),
  reject: (id, responseMessage = '') => api.put(`/bookings/${id}/reject`, { responseMessage }),
  cancel: (id, responseMessage = '') => api.put(`/bookings/${id}/cancel`, { responseMessage }),
  complete: (id) => api.put(`/bookings/${id}/complete`, {}),
};

export const messageApi = {
  conversations: () => api.get('/messages/conversations'),
  thread: (userId) => api.get(`/messages/${userId}`),
  send: (receiverId, message) => api.post('/messages', { receiverId, message }),
  markRead: (userId) => api.post(`/messages/${userId}/read`),
  unread: () => api.get('/messages/unread/count'),
};

export const connectionApi = {
  send: (companionId, message = '') => api.post('/connections', { companionId, message }),
  received: () => api.get('/connections/received'),
  sent: () => api.get('/connections/sent'),
  accept: (id) => api.put(`/connections/${id}/accept`),
  decline: (id) => api.put(`/connections/${id}/decline`),
};

export const adminApi = {
  dashboard: () => api.get('/admin/dashboard'),
  users: (params) => api.get('/admin/users', { params }),
  updateUser: (id, payload) => api.put(`/admin/users/${id}/status`, payload),
  reports: (params) => api.get('/admin/reports', { params }),
  updateReport: (id, payload) => api.put(`/admin/reports/${id}`, payload),
  bookings: (params) => api.get('/admin/bookings', { params }),
};
