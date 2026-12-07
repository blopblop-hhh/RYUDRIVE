// file: api/_lib/rateLimit.js
// runtime: nodejs
const limiters = new Map();

export function getRateLimiter(name, maxRequests, windowMs) {
  if (!limiters.has(name)) {
    limiters.set(name, {
      maxRequests,
      windowMs,
      requests: new Map(),
      sessions: new Map()
    });
  }
  const limiter = limiters.get(name);
  const now = Date.now();

  function cleanup(map) {
    for (const [key, value] of map.entries()) {
      if (typeof value === 'number' && value < now) map.delete(key);
      else if (value && typeof value === 'object' && value.timestamp < now) map.delete(key);
    }
  }

  return {
    check(key) {
      cleanup(limiter.requests);
      const entry = limiter.requests.get(key) || { count: 0, resetAt: now + limiter.windowMs };
      if (now > entry.resetAt) {
        entry.count = 0;
        entry.resetAt = now + limiter.windowMs;
      }
      if (entry.count >= limiter.maxRequests) return false;
      entry.count++;
      limiter.requests.set(key, entry);
      return true;
    },
    sessions: limiter.sessions
  };
}
