import { createCookie } from './_lib/cookies.js';
import { getRateLimiter } from './_lib/rateLimit.js';

const limiter = getRateLimiter('logout', 10, 60000);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const forwarded = req.headers['x-forwarded-for'];
  const ip = forwarded ? forwarded.split(',')[0].trim() : (req.headers['x-real-ip'] || 'unknown');
  
  if (!limiter.check(ip)) {
    return res.status(429).json({ ok: false, error: 'Terlalu banyak permintaan' });
  }

  const cookie = req.headers.cookie || '';
  const match = cookie.match(/ryu_session=([^;]+)/);
  if (match) {
    limiter.sessions.delete(match[1]);
  }

  const clearedCookie = createCookie('ryu_session', '', {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    maxAge: 0,
    path: '/'
  });

  res.setHeader('Set-Cookie', clearedCookie);
  return res.status(200).json({ ok: true });
}
