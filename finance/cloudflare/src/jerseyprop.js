/* KNPL-7 jersey sponsorship proposals – one record per team (the sponsor the team has found, its logo and details).
 * Teams save from the Team Desk (team code checked against the Team Desk first, in index.js); the committee reads them in the Finance Desk > Jersey tab.
 * The logo arrives already compressed by the phone (WebP, at most ~120 KB) and is stored as it is. Records are never deleted, only replaced (older copy kept in history). */
import { DurableObject } from 'cloudflare:workers';

const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f<>]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n || 80);
const err = (m, code) => { const e = new Error(m); e.user = true; if (code) e.code = code; return e; };
const MAX_LOGO = 160000;                 // characters of the data URL (≈ 120 KB of image)
const LOGO_RE = /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/;
const istNow = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().replace('T', ' ').slice(0, 16);

export class JerseyPropDO extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql; this.sql.exec('CREATE TABLE IF NOT EXISTS p (team TEXT PRIMARY KEY, v TEXT NOT NULL)'); this.sql.exec('CREATE TABLE IF NOT EXISTS h (id INTEGER PRIMARY KEY AUTOINCREMENT, team TEXT, at TEXT, v TEXT)'); }
  async run(b, team, who) {
    try { return { ok: true, result: this.call(b || {}, team, who) }; }
    catch (e) { if (!e.user) console.error('jerseyprop', e && e.stack ? e.stack : e); return { ok: false, error: e.user ? e.message : 'Could not save. Please try again.' }; }
  }
  rec(team) { const r = this.sql.exec('SELECT v FROM p WHERE team = ?', team).toArray()[0]; return r ? JSON.parse(r.v) : null; }
  call(b, team, who) {
    const fn = String(b.fn || '');
    if (fn === 'get') return { rec: this.rec(team) };
    if (fn === 'pubList') return { list: this.sql.exec('SELECT v FROM p ORDER BY team').toArray().map((r) => JSON.parse(r.v)).filter((x) => x.confirmed).map((x) => ({ team: x.team, sponsor: x.sponsor, amount: x.amount, at: x.confirmedAt })) };
    if (fn === 'save') return this.save(b, team);
    if (fn === 'aList') {
      if (!who || !who.spendView) throw err('Sign in to the Finance Desk with a committee profile.', 'SESSION');
      const rows = this.sql.exec('SELECT team, v FROM p ORDER BY team').toArray().map((r) => JSON.parse(r.v));
      return { list: rows, bytes: rows.reduce((n, x) => n + (x.logo ? x.logo.length : 0), 0) };
    }
    throw err('Bad request.');
  }
  save(b, team) {
    const d = b.rec || {}, prev = this.rec(team);
    const rec = {
      team, confirmed: !!d.confirmed, sponsor: clean(d.sponsor, 80), phone: String(d.phone || '').replace(/\D/g, '').slice(-10), amount: Math.max(0, Math.min(10000000, Number(d.amount) || 0)),
      email: clean(d.email, 80), addr: clean(d.addr, 160), web: clean(d.web, 80), lang: d.lang === 'ml' ? 'ml' : 'en', rep: clean(d.rep, 60), repPhone: String(d.repPhone || '').replace(/\D/g, '').slice(-10),
      marks: Array.isArray(d.marks) ? d.marks.slice(0, 3).map((m) => ({ x: +m.x || 0, y: +m.y || 0, w: +m.w || 0, h: +m.h || 0, n: +m.n || 0 })) : [], scale: Math.max(0.5, Math.min(2, Number(d.scale) || 1)),
      logo: prev ? prev.logo : '', at: istNow(), confirmedAt: prev && prev.confirmed && d.confirmed ? prev.confirmedAt : (d.confirmed ? istNow() : '')
    };
    if (rec.confirmed && rec.sponsor.length < 2) throw err('Enter the sponsor name.');
    if (d.logo !== undefined) {                                          // '' removes it; a data URL replaces it (kept small)
      const lg = String(d.logo || '');
      if (lg && (!LOGO_RE.test(lg) || lg.length > MAX_LOGO)) throw err('The logo is too large or not a PNG / JPG / WebP picture.');
      rec.logo = lg;
    }
    if (prev) this.sql.exec('INSERT INTO h (team, at, v) VALUES (?, ?, ?)', team, prev.at, JSON.stringify(Object.assign({}, prev, { logo: prev.logo && prev.logo === rec.logo ? '(same)' : prev.logo })));
    this.sql.exec('INSERT OR REPLACE INTO p (team, v) VALUES (?, ?)', team, JSON.stringify(rec));
    return { rec };
  }
}
