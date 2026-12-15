const WINDOW_MS = 60 * 1000;
const LIMIT = process.env.NODE_ENV === 'production' ? 40 : 300;

/** userId -> timestamps of messages sent inside the current window */
const buckets = new Map();

/**
 * Shared by the REST route and the Socket.IO send handler so switching
 * transports cannot bypass the messaging quota.
 */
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

/** Reset a user's bucket (used after suspension/cleanup in tests). */
export const resetMessageQuota = (userId) => buckets.delete(String(userId || ''));
