import { getRateLimiter } from './rateLimit.js';

const limiter = getRateLimiter('auth', 100, 60000);

export async function requireAuth(req) {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = forwarded ? forwarded.split(',')[0].trim() : (req.headers['x-real-ip'] || 'unknown');
  
  if (!limiter.check(ip)) {
    return { ok: false, status: 429, error: 'Terlalu banyak permintaan' };
  }

  const cookie = req.headers.cookie || '';
  const match = cookie.match(/ryu_session=([^;]+)/);
  if (!match) {
    return { ok: false, status: 401, error: 'Unauthorized' };
  }

  const token = match[1];
  const session = limiter.sessions.get(token);
  if (!session || session < Date.now()) {
    limiter.sessions.delete(token);
    return { ok: false, status: 401, error: 'Sesi habis' };
  }

  return { ok: true };
}
