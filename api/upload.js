import { put } from '@vercel/blob';
import { requireAuth } from './_lib/auth.js';
import { getRateLimiter } from './_lib/rateLimit.js';
import formidable from 'formidable';
import fs from 'fs';

const limiter = getRateLimiter('upload', 30, 60000);

// Wajib matiin bodyParser Vercel biar formidable bisa kerja
export const config = {
  api: {
    bodyParser: false,
  },
};

function sanitizeFileName(name) {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.{2,}/g, '_').replace(/^\.+/, '_');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const auth = await requireAuth(req);
  if (!auth.ok) {
    return res.status(auth.status).json({ ok: false, error: auth.error });
  }

  const forwarded = req.headers['x-forwarded-for'];
  const ip = forwarded ? forwarded.split(',')[0].trim() : (req.headers['x-real-ip'] || 'unknown');
  
  if (!limiter.check(ip)) {
    return res.status(429).json({ ok: false, error: 'Terlalu banyak upload, coba lagi nanti' });
  }

  try {
    const form = formidable({});
    const [fields, files] = await form.parse(req);
    
    const file = files.file[0];
    if (!file) {
      return res.status(400).json({ ok: false, error: 'File tidak valid atau kosong' });
    }

    const buffer = fs.readFileSync(file.filepath);
    const safeName = sanitizeFileName(file.originalFilename);

    const blob = await put(safeName, buffer, {
      access: 'public',
      addRandomSuffix: true
    });

    return res.status(200).json({
      ok: true,
      url: blob.url,
      pathname: blob.pathname,
      size: blob.size
    });
  } catch (err) {
    console.error('Upload error:', err);
    return res.status(500).json({ ok: false, error: 'Gagal upload ke storage' });
  }
}
