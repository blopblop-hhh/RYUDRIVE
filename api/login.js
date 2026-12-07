import { createCookie } from './_lib/cookies.js';
import { getRateLimiter } from './_lib/rateLimit.js';

const limiter = getRateLimiter('login', 5, 60000);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const forwarded = req.headers['x-forwarded-for'];
  const ip = forwarded ? forwarded.split(',')[0].trim() : (req.headers['x-real-ip'] || 'unknown');
  
  if (!limiter.check(ip)) {
    return res.status(429).json({ ok: false, error: 'Terlalu banyak percobaan, coba lagi nanti' });
  }

  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    return res.status(500).json({ ok: false, error: 'SESSION_SECRET belum di-set' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  const { username, password } = body || {};
  const adminUser = process.env.ADMIN_USER || 'Ryu';
  const adminPass = process.env.ADMIN_PASS || 'Akward123';

  if (username === adminUser && password === adminPass) {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    const token = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    
    const expiry = Date.now() + 24 * 60 * 60 * 1000;
    limiter.sessions.set(token, expiry);

    const cookie = createCookie('ryu_session', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      maxAge: 86400,
      path: '/'
    });

    res.setHeader('Set-Cookie', cookie);
    return res.status(200).json({ ok: true });
  }

  return res.status(401).json({ ok: false, error: 'invalid credentials' });
}
