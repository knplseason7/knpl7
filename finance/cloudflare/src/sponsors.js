/* KNPL sponsor demo links: a sponsor's name, logo and colour, stored in the auction room's kv table.
   Public: GET /sp/get?id=<id>.  Admin (code in body): POST /sp/list, /sp/set, /sp/del. */
const PAGES = ['dreamxi', 'flexcard', 'legion'];
const MAX_LOGO = 420000;   // characters of the data URL

const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'sponsor';
const rnd = () => Array.from({ length: 4 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

export async function sponsorRoute(self, path, req, ok, sha, HASHADMIN) {
  const sql = self.sql, J = ok;
  const all = () => sql.exec("SELECT v FROM kv WHERE k LIKE 'sp:%'").toArray().map((r) => JSON.parse(r.v));
  if (path === '/sp/get') {
    const id = new URL(req.url).searchParams.get('id') || '';
    const row = /^[a-z0-9-]{3,40}$/.test(id) ? sql.exec('SELECT v FROM kv WHERE k = ?', 'sp:' + id).toArray()[0] : null;
    if (!row) return J({ ok: false, error: 'Sponsor link not found.' }, 404);
    const s = JSON.parse(row.v);
    return J({ ok: true, sp: { id: s.id, name: s.name, tagline: s.tagline, color: s.color, theme: s.theme, logo: s.logo, pages: s.pages, note: s.note, v: s.updated } });
  }
  if (req.method !== 'POST') return J({ ok: false, error: 'POST only.' }, 405);
  const b = await req.json().catch(() => ({}));
  if (!self.practice && (await sha(b.code)) !== HASHADMIN) return J({ ok: false, error: 'Wrong admin code.' }, 403);
  const bad = (m) => J({ ok: false, error: m }, 400);
  if (path === '/sp/list') return J({ ok: true, list: all().sort((a, c) => c.updated - a.updated) });
  if (path === '/sp/del') { sql.exec('DELETE FROM kv WHERE k = ?', 'sp:' + String(b.id || '')); return J({ ok: true, list: all().sort((a, c) => c.updated - a.updated) }); }
  if (path === '/sp/set') {
    const name = clean(b.name, 60); if (name.length < 2) return bad('Enter the sponsor name.');
    let cur = null;
    if (b.id) { const r = sql.exec('SELECT v FROM kv WHERE k = ?', 'sp:' + String(b.id)).toArray()[0]; if (!r) return bad('Sponsor not found.'); cur = JSON.parse(r.v); }
    const logo = b.logo == null ? (cur && cur.logo) : String(b.logo);
    if (!logo || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(logo)) return bad('Add the sponsor logo (PNG, JPG or WebP).');
    if (logo.length > MAX_LOGO) return bad('Logo is too large. Try a smaller image.');
    const color = /^#[0-9a-fA-F]{6}$/.test(b.color) ? b.color.toLowerCase() : '#f0c04c';
    const pages = (Array.isArray(b.pages) ? b.pages : PAGES).filter((p) => PAGES.indexOf(p) >= 0);
    if (!pages.length) return bad('Choose at least one demo page.');
    const id = cur ? cur.id : slug(name) + '-' + rnd(), now = Date.now();
    const s = { id, name, tagline: clean(b.tagline, 100), note: clean(b.note, 240), color, theme: b.theme === 'light' ? 'light' : 'dark', logo, pages, created: cur ? cur.created : now, updated: now };
    sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)", 'sp:' + id, JSON.stringify(s));
    if (self.log) self.log('admin', { sponsor: id, name });
    return J({ ok: true, sp: s, list: all().sort((a, c) => c.updated - a.updated) });
  }
  return J({ ok: false, error: 'Unknown sponsor request.' }, 404);
}
