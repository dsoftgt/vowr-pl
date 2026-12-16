import { put, get, list } from '@vercel/blob';
import { createHash } from 'node:crypto';

const PREFIX = 'waitlist/';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clip = (v, n = 120) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

async function count() {
  let total = 0, cursor;
  do {
    const r = await list({ prefix: PREFIX, cursor, limit: 1000 });
    total += r.blobs.length;
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return total;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'GET') return res.status(200).json({ count: await count() });
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    if (b.website) return res.status(200).json({ ok: true, position: 0, ref: '' }); // honeypot
    const email = clip(b.email, 200).toLowerCase();
    const role = b.role === 'vendor' ? 'vendor' : 'couple';
    if (!EMAIL.test(email)) return res.status(400).json({ error: 'Please enter a valid email.' });
    if (b.consent !== true) return res.status(400).json({ error: 'Please accept the privacy note.' });

    const id = createHash('sha256').update(email).digest('hex');
    const path = `${PREFIX}${id}.json`;
    const prev = await get(path, { access: 'private', useCache: false });
    if (prev) {
      const rec = JSON.parse(await new Response(prev.stream).text());
      return res.status(200).json({ ok: true, existing: true, position: rec.position, ref: rec.ref });
    }

    const rec = {
      email, role,
      name: clip(b.name), city: clip(b.city, 60), date: clip(b.date, 20),
      guests: clip(b.guests, 20), needs: Array.isArray(b.needs) ? b.needs.slice(0, 8).map(x => clip(x, 40)) : [],
      business: clip(b.business), category: clip(b.category, 60), link: clip(b.link, 200),
      referredBy: clip(b.ref, 16), lang: clip(b.lang, 8) || 'en',
      ref: id.slice(0, 8), position: (await count()) + 1, createdAt: new Date().toISOString()
    };
    await put(path, JSON.stringify(rec), { access: 'private', contentType: 'application/json', addRandomSuffix: false });
    return res.status(201).json({ ok: true, position: rec.position, ref: rec.ref });
  } catch (e) {
    console.error('waitlist error', e);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
}
