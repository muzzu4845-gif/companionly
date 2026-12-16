const WINDOW_MS = 60 * 1000;
const LIMIT = process.env.NODE_ENV === 'production' ? 40 : 300;

const buckets = new Map();

export const consumeMessageQuota = (userId) => {
  const key = String(userId || '');
  if (!key) return false;

  const now = Date.now();
  const recent = (buckets.get(key) || []).filter((ts) => now - ts < WINDOW_MS);
  if (recent.length >= LIMIT) {
    buckets.set(key, recent);
    return false;
  }
  recent.push(now);
  buckets.set(key, recent);
  return true;
};

export const messageQuotaLimit = () => LIMIT;

export const resetMessageQuota = (userId) => buckets.delete(String(userId || ''));
