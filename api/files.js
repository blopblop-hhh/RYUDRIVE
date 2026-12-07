import { list } from '@vercel/blob';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const { blobs } = await list({ limit: 100 });
    const files = blobs.map(b => ({
      url: b.url,
      pathname: b.pathname,
      size: b.size,
      uploadedAt: b.uploadedAt
    })).sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));

    return res.status(200).json({ ok: true, files });
  } catch (err) {
    console.error('List files error:', err);
    return res.status(500).json({ ok: false, error: 'Gagal memuat daftar file' });
  }
}
