import { get, list } from '@vercel/blob';
import { timingSafeEqual } from 'node:crypto';

const COLS = ['position', 'createdAt', 'role', 'email', 'name', 'city', 'date', 'guests', 'needs', 'business', 'category', 'link', 'referredBy', 'ref', 'lang'];
const cell = v => {
  const s = Array.isArray(v) ? v.join('; ') : String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const key = process.env.WAITLIST_ADMIN_KEY || '';
  const given = String(req.query.key || req.headers['x-admin-key'] || '');
  if (!key || !same(given, key)) return res.status(401).send('Unauthorized');

  const rows = [];
  let cursor;
  do {
    const r = await list({ prefix: 'waitlist/', cursor, limit: 1000 });
    for (const b of r.blobs) {
      const g = await get(b.pathname, { access: 'private', useCache: false });
      if (g) rows.push(JSON.parse(await new Response(g.stream).text()));
    }
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  rows.sort((a, b) => a.position - b.position);

  const csv = [COLS.join(','), ...rows.map(r => COLS.map(c => cell(r[c])).join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="vowr-waitlist.csv"');
  return res.status(200).send(csv);
}
