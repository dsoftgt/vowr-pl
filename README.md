# Vowr · landing (EN)

Landing page for Vowr: AI wedding planner and vendor marketplace, with a waitlist.

- Static page: `index.html`, photos in `img/`, Vowr design system in `ds/`.
- Waitlist: `api/waitlist.js` stores each sign-up as a private JSON file in the Vercel Blob store `vowr-waitlist` (one file per email, so repeats don't duplicate).
- Export: `GET /api/waitlist-export?key=<WAITLIST_ADMIN_KEY>` downloads every sign-up as CSV. The key is in the project's environment variables on Vercel.
- `GET /api/waitlist` returns the current count.
