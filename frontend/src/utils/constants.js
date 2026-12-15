export const ACTIVITIES = [
  'Coffee Meetup',
  'Dinner Date',
  'Movie Outing',
  'Shopping Companion',
  'Event Companion',
  'City Tour',
  'Public Social Meetup',
];

export const REPORT_REASONS = [
  'Inappropriate behaviour',
  'Sexual content or solicitation',
  'Fake profile or impersonation',
  'Harassment or abuse',
  'Spam or scam',
  'Underage user',
  'Other',
];

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const ACTIVITY_ICONS = {
  'Coffee Meetup': '☕',
  'Dinner Date': '🍽️',
  'Movie Outing': '🎬',
  'Shopping Companion': '🛍️',
  'Event Companion': '🎟️',
  'City Tour': '🏙️',
  'Public Social Meetup': '👋',
};

export const formatDate = (value, opts = {}) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short', ...opts });
};

export const formatTime = (time = '') => {
  if (!time || !time.includes(':')) return time;
  const [h, m] = time.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' });
};

export const timeAgo = (value) => {
  if (!value) return '';
  const diff = Date.now() - new Date(value).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(value, { year: 'numeric', weekday: undefined });
};

export const todayISO = () => {
  // Local calendar date (toISOString would shift to the previous day in UTC+).
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
