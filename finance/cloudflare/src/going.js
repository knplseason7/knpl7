/* KNPL-7 Mega Auction – Auction Pass (who is going, the pledge, and ride sharing).
 * One Durable Object (SQLite). The people list (with mobile numbers) is never in the public site: the admin imports it once.
 * A person signs in with his name + the last 4 digits of his own mobile, which is checked here only. */
import { DurableObject } from 'cloudflare:workers';
import { createHash, randomBytes } from 'node:crypto';
import { xride, xrideAdmin } from './xride.js';

const ADMIN_HASH = 'bc75eaf7eff5606f6043cb1a3c48a9986c7c88e06aa4c97a05ac6109a2a2f6ae';  // sha256('knpl7-going:' + admin code)
const REG_KEY_HASH = '251c43454d519239830445ea860fc831984babd2b284740961428eded858a6c2';  // sha256('knpl7-reg:' + import key) – loads the registration lookup (Reg ID by mobile)
const DEADLINE = Date.UTC(2026, 11, 10, 15, 0);      // 10 Dec 2026, 8:30 PM IST: replies close
const EVENT = Date.UTC(2026, 11, 12, 1, 45);         // 12 Dec 2026, 7:15 AM IST
const VENUE = [10.23402, 76.39299];   // Chola Farm Resorts, Karukutty
const TRAVEL_END = Date.UTC(2026, 11, 12, 12, 30);   // 12 Dec 2026, 6:00 PM IST: travel plans can change till the return trip
const STATUS = { in: 1, maybe: 1, no: 1 };
const MODES = { car: 1, bike: 1, need: 1, own: 1 };

function err(msg) { const e = new Error(msg); e.user = true; return e; }
const sha = (s) => createHash('sha256').update(String(s)).digest('hex');
const tidy = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase().replace(/(^|[\s.(-])([a-z])/g, (a, b, c) => b + c.toUpperCase()).replace(/\b([A-Za-z])\b(?=\s|$)/g, (a) => a.toUpperCase()).slice(0, 60);
/* exact start point, route to the venue, pickup point: numbers checked, rounded to ~1 m */
const num = (x, a, b) => { x = Number(x); return Number.isFinite(x) && x >= a && x <= b ? Math.round(x * 1e5) / 1e5 : null; };
const locOf = (o) => { if (!o || typeof o !== 'object') return null; const lat = num(o.lat, 6, 20), lng = num(o.lng, 72, 82); return lat == null || lng == null ? null : { lat, lng, lb: clean(o.lb, 70) }; };
const rtOf = (o) => { if (!o || !Array.isArray(o.pts)) return null; const pts = []; for (const q of o.pts.slice(0, 400)) { if (!Array.isArray(q)) continue; const a = num(q[0], 6, 20), b = num(q[1], 72, 82); if (a != null && b != null) pts.push([a, b]); } return pts.length > 1 ? { pts, km: num(o.km, 0, 3000) || 0, min: num(o.min, 0, 5000) || 0, ap: !!o.ap } : null; };
const pickOf = (o) => { const l = locOf(o); if (!l) return null; l.d = Math.round(num(o.d, 0, 500000) || 0); return l; };
const hav = (a, b) => { const R = 6371000, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
/* a route shown to others starts ~800 m after the driver's door: his home is never shown */
const trimRt = (pts) => { let d = 0, i = 0; while (i < pts.length - 2 && d < 800) { d += hav(pts[i], pts[i + 1]); i++; } return pts.slice(i); };
/* Thuppan's Cricket DNA (owners' quiz): open till Fri 11 Dec 2026, 6 PM IST */
const DNA_END = Date.UTC(2026, 11, 11, 12, 30);
const DNA_KEYS = { call: 40, nick: 40, place: 60, work: 80, age: 20, where: 60, hero: 60, now: 60, match: 140, moment: 300, role: 60, habit: 140, meaning: 200, mantra: 120, memory: 300, secret: 300, rate: 2, excite: 160 };
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n || 80);

export class GoingDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS g (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
  }
  get(k, d) { const r = this.sql.exec('SELECT v FROM g WHERE k = ?', k).toArray()[0]; return r ? JSON.parse(r.v) : d; }
  put(k, v) { this.sql.exec('INSERT OR REPLACE INTO g (k, v) VALUES (?, ?)', k, JSON.stringify(v)); }
  del(k) { this.sql.exec('DELETE FROM g WHERE k = ?', k); }
  /* UPI "open app" health (instance "upi-health"): donors tap "My payment failed"; after more than LIMIT different
   * devices report, the pages stop offering the UPI app button and show only the QR / UPI ID. */
  payfail(b, admin) {
    const LIMIT = 5, fn = String(b.fn || 'status');
    let st = this.get('pf', { list: [], off: false, offAt: '', resetAt: '' });
    const now = new Date(Date.now() + 330 * 60000).toISOString().replace('T', ' ').slice(0, 16);
    if (fn === 'fail') {
      const dev = String(b.dev || '').replace(/[^a-z0-9]/gi, '').slice(0, 24) || 'x' + Math.random().toString(36).slice(2, 10);
      const page = String(b.page || '').replace(/[^a-z0-9-]/gi, '').slice(0, 20);
      const app = String(b.app || '').replace(/[^a-z0-9 ]/gi, '').slice(0, 20);
      if (!st.list.some(x => x.dev === dev)) st.list.push({ dev, page, app, at: now });
      if (st.list.length > 300) st.list = st.list.slice(-300);
      if (!st.off && st.list.length > LIMIT) { st.off = true; st.offAt = now; }
      this.put('pf', st);
    } else if (fn === 'aReset' || fn === 'aOn' || fn === 'aOff') {
      if (!admin) return { ok: false, error: 'Admin only.' };
      if (fn === 'aReset') st = { list: [], off: false, offAt: '', resetAt: now };
      if (fn === 'aOn') { st.off = false; st.offAt = ''; }
      if (fn === 'aOff') { st.off = true; st.offAt = now; }
      this.put('pf', st);
    }
    const res = { off: st.off, count: st.list.length, limit: LIMIT, offAt: st.offAt };
    if (admin) { res.list = st.list.slice(-50); res.resetAt = st.resetAt; }
    return { ok: true, result: res };
  }
  people() { return this.get('roster', []); }
  resp(id) { return this.get('r:' + id, null); }
  allResp() { const o = {}; for (const r of this.sql.exec("SELECT k, v FROM g WHERE k LIKE 'r:%'").toArray()) o[r.k.slice(2)] = JSON.parse(r.v); return o; }
  settings() { return this.get('set', { board: false, lockAfter: DEADLINE }); }

  async run(body) {
    try { return { ok: true, result: this.call(body || {}) }; }
    catch (e) { return { ok: false, error: e.user ? e.message : 'Something went wrong. Please try again.' }; }
  }

  call(b) {
    const fn = String(b.fn || '');
    if (fn.startsWith('a')) {
      const al = this.get('alim2', { n: 0, t: 0 });
      if (al.n >= 10 && Date.now() - al.t < 10 * 60000) throw err('Too many wrong tries. Please wait 10 minutes.');
      if (sha('knpl7-going:' + String(b.admin || '').replace(/\D/g, '').slice(-10)) !== ADMIN_HASH) { this.put('alim2', { n: (Date.now() - al.t < 10 * 60000 ? al.n : 0) + 1, t: Date.now() }); throw err('Admin code is not correct.'); }
      if (al.n) this.del('alim2');
      return this.admin(fn, b);
    }
    if (fn === 'regUpload') return this.regUpload(b);
    if (fn.startsWith('x')) return xride(this, fn, b);          // TENVOX XRIDE · Green Traveller (KNPL-7 tournament rides)
    if (fn === 'info') return this.info();
    if (fn === 'tboard') return this.tboard();
    if (fn === 'dnaInfo') return this.dnaWin();
    if (fn === 'login') return this.login(b);
    const me = this.who(b.token);
    if (fn === 'me') return this.view(me);
    if (fn === 'save') return this.save(me, b);
    if (fn === 'board') return this.board(me);
    if (fn === 'take') return this.take(me, String(b.driver || ''));
    if (fn === 'leave') return this.leave(me);
    if (fn === 'reached') return this.reached(me, b);
    if (fn === 'plan') return this.plan(me, b.travel || {});
    if (fn === 'join') return this.join(me, String(b.driver || ''), b);
    if (fn === 'routes') return this.routes(me);
    if (fn === 'dnaGet') return this.dnaGet(me);
    if (fn === 'dnaSave') return this.dnaSave(me, b.a || {});
    if (fn === 'contact') return this.contact(me, String(b.driver || ''));
    throw err('Bad request.');
  }

  /* ---------- public summary: names, roles, teams and who is in (never mobile numbers) */
  info() {
    const ppl = this.people(), rs = this.allResp(), s = this.settings();
    const list = ppl.map((p) => { const r = rs[p.id]; return { id: p.id, name: p.name, roles: p.roles, team: p.team || '', pic: p.pic || '', st: r ? r.status : '', pledged: !!(r && r.pledge), green: !!(r && r.travel && r.travel.mode !== 'own' && r.status === 'in' && (r.travel.mode !== 'need' || r.with)) }; });
    let seats = 0, needing = 0;
    for (const p of ppl) { const r = rs[p.id]; if (!r || r.status !== 'in' || !r.travel) continue;
      if (r.travel.mode === 'car' || r.travel.mode === 'bike') seats += Math.max(0, this.cap(r) - (r.riders || []).length);
      if (r.travel.mode === 'need' && !r.with) needing++; }
    return { now: Date.now(), deadline: s.lockAfter, event: EVENT, board: !!s.board, list, seats, needing, ready: ppl.length > 0 };
  }

  /* ---------- sign in: name + last 4 digits of own mobile (rate limited) */
  login(b) {
    const id = String(b.id || ''), pin = String(b.pin || '').replace(/\D/g, '');
    const p = this.people().find((x) => x.id === id);
    if (!p) throw err('Please pick your name from the list.');
    const lk = 'lim:' + id, lim = this.get(lk, { n: 0, t: 0 });
    if (lim.n >= 6 && Date.now() - lim.t < 30 * 60000) throw err('Too many wrong tries. Please try again after 30 minutes, or call the committee.');
    if (pin.length !== 4 || !p.ph.endsWith(pin)) { this.put(lk, { n: (Date.now() - lim.t < 30 * 60000 ? lim.n : 0) + 1, t: Date.now() }); throw err('Those 4 digits do not match the mobile number we have for you.'); }
    this.del(lk);
    const token = randomBytes(18).toString('hex');
    this.put('t:' + token, id);
    return Object.assign({ token }, this.view(p));
  }
  who(token) {
    const id = token ? this.get('t:' + String(token), null) : null;
    const p = id && this.people().find((x) => x.id === id);
    if (!p) throw err('Please sign in again.');
    return p;
  }
  view(p) {
    const r = this.resp(p.id); const s = this.settings();
    const out = { me: { id: p.id, name: p.name, roles: p.roles, team: p.team || '', pic: p.pic || '', pass: p.pass || p.id }, resp: r, locked: Date.now() > s.lockAfter, board: !!s.board, size: (this.get('bb', {}).sz || {})[p.id] || '', reached: this.rchAt(p.id) };
    if (r && r.with) { const d = this.people().find((x) => x.id === r.with), dr = this.resp(r.with); if (d && dr) out.ride = { role: 'rider', id: d.id, pic: d.pic || '', name: d.name, ph: d.ph, mode: dr.travel.mode, area: dr.travel.area, date: dr.travel.date, time: dr.travel.time, pick: (r.travel && r.travel.pick) || null }; }
    if (r && r.riders && r.riders.length) out.ride = { role: 'driver', riders: r.riders.map((i) => { const q = this.people().find((x) => x.id === i); const qr = this.resp(i); return q ? { id: q.id, pic: q.pic || '', name: q.name, ph: q.ph, pick: (qr && qr.travel && qr.travel.pick) || null } : null; }).filter(Boolean) };
    return out;
  }

  /* ---------- save my reply */
  save(p, b) {
    if (Date.now() > this.settings().lockAfter) throw err('Replies closed on 10 Dec, 8:30 PM. Please call the committee for any change.');
    const status = String(b.status || ''); if (!STATUS[status]) throw err('Please choose In, Maybe or Can\'t make it.');
    const old = this.resp(p.id) || {};
    const r = { status, pledge: !!b.pledge || !!old.pledge, at: Date.now(), first: old.first || Date.now(), riders: old.riders || [], with: old.with || '' };
    if (status === 'in') {
      if (!r.pledge) throw err('Please take the pledge to get your Auction Pass.');
      const t = b.travel || {}, mode = String(t.mode || '');
      if (!MODES[mode]) throw err('Please tell us how you are coming.');
      r.travel = { mode, seats: mode === 'car' ? Math.max(1, Math.min(6, parseInt(t.seats, 10) || 1)) : mode === 'bike' ? 1 : 0,
        area: clean(t.area, 40), date: clean(t.date, 16), time: clean(t.time, 10), ret: !!t.ret, note: clean(t.note, 80) };
      const ot = old.travel || {}; if (ot.loc) { r.travel.loc = ot.loc; if (ot.rt) r.travel.rt = ot.rt; } if (mode === 'need' && ot.pick) r.travel.pick = ot.pick;
      if (mode !== 'own' && !r.travel.area) throw err('Please choose where you start from.');
      if (mode !== 'own' && !r.travel.date) throw err('Please choose your departure date.');
    }
    // a changed plan releases ride links that no longer fit
    const isDriver = r.status === 'in' && r.travel && (r.travel.mode === 'car' || r.travel.mode === 'bike');
    if (!isDriver && r.riders.length) { for (const i of r.riders) { const q = this.resp(i); if (q) { q.with = ''; this.put('r:' + i, q); } } r.riders = []; }
    if (isDriver && r.riders.length > this.cap(r)) { for (const i of r.riders.slice(this.cap(r))) { const q = this.resp(i); if (q) { q.with = ''; this.put('r:' + i, q); } } r.riders = r.riders.slice(0, this.cap(r)); }
    if (r.with && !(r.status === 'in' && r.travel && r.travel.mode === 'need')) { this.unlink(r.with, p.id); r.with = ''; }
    this.put('r:' + p.id, r);
    return this.view(p);
  }
  cap(r) { return r.travel ? (r.travel.mode === 'bike' ? 1 : r.travel.seats || 0) : 0; }
  unlink(driverId, riderId) { const d = this.resp(driverId); if (d) { d.riders = (d.riders || []).filter((x) => x !== riderId); this.put('r:' + driverId, d); } }

  /* ---------- the ride board (signed-in people only) */
  board(p) {
    const ppl = this.people(), rs = this.allResp(), name = (i) => (ppl.find((x) => x.id === i) || {}).name || '', pic = (i) => (ppl.find((x) => x.id === i) || {}).pic || '';
    const drivers = [], needs = [];
    for (const q of ppl) { const r = rs[q.id]; if (!r || r.status !== 'in' || !r.travel) continue;
      const t = r.travel;
      if (t.mode === 'car' || t.mode === 'bike') drivers.push({ id: q.id, pic: q.pic || '', name: q.name, team: q.team || '', mode: t.mode, area: t.area, date: t.date, time: t.time, ret: t.ret, note: t.note, cap: this.cap(r), riders: (r.riders || []).map(name), riderIds: (r.riders || []).map((i) => ({ id: i, pic: pic(i), name: name(i) })) });
      if (t.mode === 'need') needs.push({ id: q.id, pic: q.pic || '', name: q.name, team: q.team || '', area: t.area, date: t.date, time: t.time, ret: t.ret, with: r.with ? name(r.with) : '' });
    }
    return Object.assign(this.view(p), { drivers, needs, open: !!this.settings().board });
  }
  take(p, driverId) {
    if (!this.settings().board) throw err('The Ride Board is not open yet.');
    const me = this.resp(p.id); if (!me || me.status !== 'in' || !me.travel || me.travel.mode !== 'need') throw err('Only people who asked for a ride can take a seat. Change your travel to "Need a ride" first.');
    const d = this.resp(driverId); if (!d || d.status !== 'in' || !d.travel || !(d.travel.mode === 'car' || d.travel.mode === 'bike')) throw err('That ride is no longer offered.');
    if (driverId === p.id) throw err('That is your own ride.');
    if (me.with === driverId) return this.board(p);
    if ((d.riders || []).length >= this.cap(d)) throw err('Sorry, that seat was just taken. Pick another ride.');
    if (me.with) this.unlink(me.with, p.id);
    d.riders = (d.riders || []).concat(p.id); this.put('r:' + driverId, d);
    me.with = driverId; this.put('r:' + p.id, me);
    return this.board(p);
  }
  leave(p) { const me = this.resp(p.id); if (me && me.with) { this.unlink(me.with, p.id); me.with = ''; this.put('r:' + p.id, me); } return this.board(p); }

  /* ---------- Travel Board: everyone's plan on one public page (names, photos, areas, times – never mobile numbers) */
  /* arrival time: own mark, an admin mark, or the Registration Desk check-in – whichever exists */
  rchAt(id) { return (this.get('reach', {}))[id] || (this.get('checkin', {}))[id] || 0; }
  /* "I've reached the venue": the member marks his own arrival (separate from the desk check-in) */
  reached(p, b) {
    const r = this.resp(p.id); if (!r || r.status !== 'in') throw err('Please confirm you are coming on the Auction Pass first.');
    if (b.auto && !b.undo) {   // automatic mark: the phone must report a position at the venue (within 600 m)
      const la = Number(b.lat), ln = Number(b.lng); if (!isFinite(la) || !isFinite(ln)) throw err('Location not available.');
      const R = 6371000, rad = Math.PI / 180, dl = (la - VENUE[0]) * rad, dn = (ln - VENUE[1]) * rad;
      const h = Math.sin(dl / 2) ** 2 + Math.cos(la * rad) * Math.cos(VENUE[0] * rad) * Math.sin(dn / 2) ** 2;
      if (2 * R * Math.asin(Math.sqrt(h)) > 600) throw err('You are not at the venue yet.');
    }
    const m = this.get('reach', {}); if (b.undo) delete m[p.id]; else if (!m[p.id]) m[p.id] = Date.now();
    this.put('reach', m); return this.view(p);
  }
  tboard() {
    const ppl = this.people(), rs = this.allResp(), out = [], rm = this.get('reach', {}), ck = this.get('checkin', {});
    for (const q of ppl) { const r = rs[q.id]; if (!r || r.status !== 'in') continue; const t = r.travel || {};
      out.push({ id: q.id, name: q.name, pic: q.pic || '', team: q.team || '', roles: q.roles || [], mode: t.mode || '', area: t.area || '', date: t.date || '', time: t.time || '', ret: !!t.ret, pick: t.pick && t.pick.lb ? 'near ' + t.pick.lb : t.note || '', km: t.rt ? t.rt.km : 0, min: t.rt ? t.rt.min : 0, loc: !!t.loc, rc: rm[q.id] || ck[q.id] || 0,
        cap: this.cap(r), riders: (t.mode === 'car' || t.mode === 'bike') ? (r.riders || []) : [], with: r.with || '' }); }
    return { now: Date.now(), until: TRAVEL_END, people: out, total: ppl.length };
  }
  /* signed-in members: every car / bike route to the venue (trimmed at the start), to suggest the nearest pickup */
  routes(p) {
    const ppl = this.people(), rs = this.allResp(), out = [];
    for (const q of ppl) { const r = rs[q.id]; if (!r || r.status !== 'in' || !r.travel) continue; const t = r.travel;
      if (!(t.mode === 'car' || t.mode === 'bike')) continue;
      out.push(t.rt ? { id: q.id, pts: q.id === p.id ? t.rt.pts : trimRt(t.rt.pts), km: t.rt.km, min: t.rt.min } : { id: q.id, pts: null }); }
    return { routes: out };
  }
  /* a driver's number, only on tap, only for a signed-in member who is IN, only for someone offering a car / bike (max 30 a day) */
  contact(p, driverId) {
    this.travelOpen();
    const me = this.resp(p.id); if (!me || me.status !== 'in') throw err('Please confirm you are coming on the Auction Pass first.');
    const d = this.resp(driverId), q = this.people().find((x) => x.id === driverId);
    if (!q || !d || d.status !== 'in' || !d.travel || !(d.travel.mode === 'car' || d.travel.mode === 'bike')) throw err('That ride is no longer offered.');
    const day = new Date(Date.now() + 19800000).toISOString().slice(0, 10), k = 'ct:' + p.id, c = this.get(k, { day, n: [] });
    if (c.day !== day) { c.day = day; c.n = []; }
    if (!c.n.includes(driverId)) { if (c.n.length >= 30) throw err('Daily limit reached. Please try again tomorrow.'); c.n.push(driverId); this.put(k, c); }
    return { ph: q.ph || '', name: q.name };
  }
  dnaWin() { const w = this.get('dnaSet', { on: true, end: DNA_END }); return { on: !!w.on, end: w.end || DNA_END, open: !!w.on && Date.now() < (w.end || DNA_END) }; }
  dnaGet(p) { if (!(p.roles || []).includes('Owner')) throw err('This quiz is for franchise owners.'); const w = this.dnaWin(); return { a: this.get('dna:' + p.id, null), until: w.end, open: w.open, name: p.name, team: p.team || '' }; }
  dnaSave(p, a) {
    if (!(p.roles || []).includes('Owner')) throw err('This quiz is for franchise owners.');
    if (!this.dnaWin().open) throw err('The quiz has closed. Thank you!');
    const o = { at: Date.now() }; for (const k in DNA_KEYS) o[k] = clean(a[k], DNA_KEYS[k]);
    if (!o.call || !o.hero || !o.mantra) throw err('Please answer the questions marked *.');
    this.put('dna:' + p.id, o); return { a: o, until: this.dnaWin().end };
  }
  travelOpen() { if (Date.now() > TRAVEL_END) throw err('Travel plans are closed.'); }
  /* change only the travel plan (allowed till the return trip, even after replies close) */
  plan(p, t) {
    this.travelOpen();
    const r = this.resp(p.id); if (!r || r.status !== 'in') throw err('Please confirm you are coming on the Auction Pass first.');
    const mode = String(t.mode || ''); if (!MODES[mode]) throw err('Please choose how you are coming.');
    const tv = { mode, seats: mode === 'car' ? Math.max(1, Math.min(6, parseInt(t.seats, 10) || 1)) : mode === 'bike' ? 1 : 0, area: clean(t.area, 40), date: clean(t.date, 16), time: clean(t.time, 10), ret: !!t.ret, note: clean(t.note, 80) };
    const L = locOf(t.loc); if (L) { tv.loc = L; const R = rtOf(t.rt); if (R) tv.rt = R; }
    if (mode === 'need' && r.with && r.travel && r.travel.pick) tv.pick = r.travel.pick;
    if (mode !== 'own' && !tv.area) throw err('Please choose where you start from.');
    if (mode !== 'own' && !tv.date) throw err('Please choose your departure date.');
    r.travel = tv; r.riders = r.riders || []; r.at = Date.now();
    const isDriver = mode === 'car' || mode === 'bike';
    if (!isDriver && r.riders.length) { for (const i of r.riders) { const q = this.resp(i); if (q) { q.with = ''; this.put('r:' + i, q); } } r.riders = []; }
    if (isDriver && r.riders.length > this.cap(r)) { for (const i of r.riders.slice(this.cap(r))) { const q = this.resp(i); if (q) { q.with = ''; this.put('r:' + i, q); } } r.riders = r.riders.slice(0, this.cap(r)); }
    if (r.with && mode !== 'need') { this.unlink(r.with, p.id); r.with = ''; }
    this.put('r:' + p.id, r);
    return this.view(p);
  }
  /* "I'd like to join": my plan becomes "Need a ride" on that driver's trip, and I take his seat */
  join(p, driverId, b) {
    if (this.rchAt(driverId)) throw err('That driver has already reached the venue.');
    b = b || {};
    this.travelOpen();
    const me = this.resp(p.id); if (!me || me.status !== 'in') throw err('Please confirm you are coming on the Auction Pass first.');
    if (driverId === p.id) throw err('That is your own ride.');
    const d = this.resp(driverId); if (!d || d.status !== 'in' || !d.travel || !(d.travel.mode === 'car' || d.travel.mode === 'bike')) throw err('That ride is no longer offered.');
    if (me.with === driverId) return this.view(p);
    if ((d.riders || []).length >= this.cap(d)) throw err('Sorry, that ride is full. Pick another one.');
    if ((me.riders || []).length && me.travel && (me.travel.mode === 'car' || me.travel.mode === 'bike')) throw err('People are riding with you. Ask them to change first, or keep driving.');
    if (me.with) this.unlink(me.with, p.id);
    const t = d.travel, ot = me.travel || {}; me.travel = { mode: 'need', seats: 0, area: t.area, date: t.date, time: t.time, ret: !!t.ret, note: t.note }; me.riders = [];
    const L = locOf(b.loc) || ot.loc; if (L) { me.travel.loc = L; if (ot.rt && ot.loc && ot.loc.lat === L.lat && ot.loc.lng === L.lng) me.travel.rt = ot.rt; else { const R = rtOf(b.rt); if (R) me.travel.rt = R; } }
    const K = pickOf(b.pick); if (K) me.travel.pick = K;
    d.riders = (d.riders || []).concat(p.id); this.put('r:' + driverId, d);
    me.with = driverId; me.at = Date.now(); this.put('r:' + p.id, me);
    return this.view(p);
  }
  /* ---------- KNPL registration lookup: mobile -> Reg ID + registered name (kept here only, never public) */
  regUpload(b) {
    if (sha('knpl7-reg:' + String(b.key || '')) !== REG_KEY_HASH) throw err('Not allowed.');
    if (b.map && typeof b.map === 'object') this.put('regmap', b.map);
    if (b.sizes && typeof b.sizes === 'object') {   // Bid Blazer sizes from the Team Jersey export (Reg ID -> size); fills the order list
      const bb = this.get('bb', { sz: {}, off: {}, inc: {}, extra: [] }), SZ = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL', '6XL']; let n = 0;
      for (const p of this.people()) { let z = String(b.sizes[p.reg || p.id] || b.sizes[p.id] || '').toUpperCase(); if (z === '2XL') z = 'XXL'; if (SZ.includes(z)) { bb.sz[p.id] = z; n++; } }
      this.put('bb', bb); return { sized: n };
    }
    const ppl = this.people(); const n = this.applyReg(ppl, true); this.put('roster', ppl);
    const ext = ppl.filter((p) => !/^KNPL7-\d{4}$/.test(p.id));
    return { matched: n, list: ext.map((p) => ({ id: p.id, name: p.name, team: p.team, roles: p.roles, reg: p.reg || '' })) };
  }
  regOf(ph) { const m = this.get('regmap', {}); const k = String(ph || '').replace(/\D/g, '').slice(-10); return k.length === 10 && m[k] ? { reg: m[k][0], name: m[k][1] } : null; }
  applyReg(ppl, redo) {
    const m = this.get('regmap', {}); let n = 0;
    for (const p of ppl) {
      if (/^KNPL7-\d{4}$/.test(p.id) || (p.reg && !redo)) continue;
      const r = m[p.ph];
      if (!r) continue;
      if (!p.typed) p.typed = p.name;
      p.reg = r[0]; p.pic = r[0]; p.name = tidy(r[1]) || p.name; n++;
    }
    return n;
  }

  /* ---------- admin */
  admin(fn, b) {
    if (fn.startsWith('aX')) return xrideAdmin(this, fn, b);
    if (fn === 'aImport') {
      const list = Array.isArray(b.roster) ? b.roster : [];
      if (!list.length) throw err('Empty list.');
      const cur = this.people(), have = new Set(cur.map((x) => x.id));
      const merged = cur.slice();
      for (const x of list) { const p = this.norm(x); if (!have.has(p.id)) { merged.push(p); have.add(p.id); } else if (b.replace) merged[merged.findIndex((y) => y.id === p.id)] = p; }
      this.applyReg(merged); this.put('roster', merged); return this.adminView();
    }
    if (fn === 'aList') return this.adminView();
    if (fn === 'aRegFind') { const o = {}; for (const ph of (Array.isArray(b.phones) ? b.phones : []).slice(0, 300)) { const r = this.regOf(ph); if (r) o[String(ph).replace(/\D/g, '').slice(-10)] = { reg: r.reg, name: tidy(r.name) }; } return o; }
    if (fn === 'aAdd') {
      const ppl = this.people(); const batch = Array.isArray(b.people) ? b.people : [b.person]; let added = 0, skipped = 0;
      for (const x of batch) {
        const roles = Array.isArray(x.roles) && x.roles.length ? x.roles : ['Auction Assistant'];
        const pre = roles.includes('Auction Assistant') ? 'AA-' : 'KP-';
        const n = ppl.filter((y) => y.id.startsWith(pre)).reduce((m, y) => Math.max(m, parseInt(y.id.slice(3), 10) || 0), 0) + 1;
        const p = this.norm(Object.assign({}, x, { id: pre + String(n).padStart(2, '0'), roles }));
        if (p.ph.length < 10) { if (batch.length === 1) throw err('Please give a 10-digit mobile number.'); skipped++; continue; }
        if (ppl.some((y) => y.ph.slice(-10) === p.ph.slice(-10))) { if (batch.length === 1) throw err('This mobile number is already in the list.'); skipped++; continue; }
        ppl.push(p); added++;
      }
      this.applyReg(ppl); this.put('roster', ppl); return Object.assign(this.adminView(), { added, skipped });
    }
    if (fn === 'aEdit') {
      const ppl = this.people(), i = ppl.findIndex((x) => x.id === String(b.id)); if (i < 0) throw err('Not found.');
      const before = ppl[i].ph; ppl[i] = this.norm(Object.assign({}, ppl[i], b.person || {}, { id: ppl[i].id }));
      if (ppl[i].ph !== before) { ppl[i].reg = ''; if (!/^KNPL7-/.test(ppl[i].id)) ppl[i].pic = ''; if (ppl[i].typed && !(b.person && b.person.name)) ppl[i].name = ppl[i].typed; }
      this.applyReg(ppl); this.put('roster', ppl); return this.adminView();
    }
    if (fn === 'aRemove') {
      const id = String(b.id); const r = this.resp(id);
      if (r && r.with) this.unlink(r.with, id);
      if (r && r.riders) for (const i of r.riders) { const q = this.resp(i); if (q) { q.with = ''; this.put('r:' + i, q); } }
      this.del('r:' + id); this.put('roster', this.people().filter((x) => x.id !== id)); return this.adminView();
    }
    if (fn === 'aDNA') {
      const out = []; for (const r of this.sql.exec("SELECT k, v FROM g WHERE k LIKE 'dna:%'").toArray()) { const id = r.k.slice(4), q = this.people().find((x) => x.id === id) || {}; out.push(Object.assign({ id, name: q.name || id, team: q.team || '', pic: q.pic || '' }, JSON.parse(r.v))); }
      return { dna: out, win: this.dnaWin(), owners: this.people().filter((x) => (x.roles || []).includes('Owner')).map((x) => ({ id: x.id, name: x.name, team: x.team || '', pic: x.pic || '', ph: x.ph || '' })) };
    }
    if (fn === 'aDNASet') { const w = this.get('dnaSet', { on: true, end: DNA_END }); if ('on' in b) w.on = !!b.on; if (b.end) w.end = Number(b.end) || w.end; this.put('dnaSet', w); return this.admin('aDNA', b); }
    if (fn === 'aDNAClear') { this.del('dna:' + String(b.id)); return this.admin('aDNA', b); }
    if (fn === 'aDNAPut') {
      const id = String(b.id), q = this.people().find((x) => x.id === id); if (!q) throw err('Not found.');
      const old = this.get('dna:' + id, { at: Date.now() }), a = b.a || {}; for (const k in DNA_KEYS) if (k in a) old[k] = clean(a[k], DNA_KEYS[k]);
      old.note = clean(a.note != null ? a.note : old.note, 400); old.ed = Date.now(); this.put('dna:' + id, old); return this.admin('aDNA', b);
    }
    if (fn === 'aSetStatus') {
      const id = String(b.id); if (!this.people().some((x) => x.id === id)) throw err('Not found.');
      const r = this.resp(id) || { first: Date.now(), riders: [], with: '' };
      r.status = STATUS[b.status] ? b.status : ''; r.at = Date.now(); r.byAdmin = true; if (!r.status) { this.del('r:' + id); } else this.put('r:' + id, r);
      return this.adminView();
    }
    if (fn === 'aDeskTable' || fn === 'aDeskTableSet' || fn === 'aDeskTableClear' || fn === 'aDeskKit') return this.deskOp(fn, b);
    if (fn === 'aCheckin') {
      const ck = this.get('checkin', {}); const id = String(b.id); if (b.undo) delete ck[id]; else ck[id] = Date.now(); this.put('checkin', ck); return this.adminView();
    }
    if (fn === 'aReached') {   // admin marks / unmarks a person as reached the venue
      const m = this.get('reach', {}), id = String(b.id); if (b.undo) delete m[id]; else if (!m[id]) m[id] = Date.now(); this.put('reach', m); return this.adminView();
    }
    if (fn === 'aBB') {   // Bid Blazer order list: sizes per person, people left out / added, extra names (no personal data beyond a name)
      const SZ = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL', '6XL'], x = b.bb || {}, ids = new Set(this.people().map((p) => p.id)), out = { sz: {}, off: {}, inc: {}, extra: [] };
      for (const [k, v] of Object.entries(x.sz || {})) if (SZ.includes(v) && (ids.has(k) || /^X\d{1,4}$/.test(k))) out.sz[k] = v;
      for (const k of Object.keys(x.off || {})) if (ids.has(k)) out.off[k] = 1;
      for (const k of Object.keys(x.inc || {})) if (ids.has(k)) out.inc[k] = 1;
      for (const e of (Array.isArray(x.extra) ? x.extra : []).slice(0, 150)) { const k = String(e.k || ''); if (/^X\d{1,4}$/.test(k)) out.extra.push({ k, n: clean(e.n, 60) || 'Guest', note: clean(e.note, 40) }); }
      this.put('bb', out); return { bb: out };
    }
    if (fn === 'aSettings') {
      const s = this.settings(); if ('board' in b) s.board = !!b.board; if (b.lockAfter) s.lockAfter = Number(b.lockAfter) || s.lockAfter; this.put('set', s); return this.adminView();
    }
    throw err('Bad request.');
  }
  norm(x) {
    const roles = (Array.isArray(x.roles) ? x.roles : String(x.roles || x.role || '').split(/\s*[&,\/]\s*/)).map((r) => clean(r, 30)).filter(Boolean);
    return { id: clean(x.id, 20), name: clean(x.name, 60), roles, team: clean(x.team, 40), ph: String(x.ph || '').replace(/\D/g, '').slice(-10), pass: clean(x.pass || x.id, 20), cat: clean(x.cat, 30), pic: /^KNPL7-\d{4}$/.test(String(x.pic || '')) ? String(x.pic) : (/^KNPL7-\d{4}$/.test(String(x.id || '')) ? String(x.id) : ''), src: clean(x.src, 40), reg: /^KNPL7-\d{4}$/.test(String(x.reg || '')) ? String(x.reg) : '', typed: clean(x.typed, 60) };
  }
  /* Registration desk: one table per team (first come, first issued: lowest free number of 16) and the team kit ticks.
   * The Durable Object runs one request at a time, so two desks can never be given the same table. */
  deskOp(fn, b) {
    const d = this.get('desk', { tables: {}, kit: {}, seq: 0 }), team = clean(b.team, 60), by = clean(b.by, 30);
    if (!team) throw err('Team missing.');
    if (fn === 'aDeskTable') {
      if (!d.tables[team]) {
        const used = new Set(Object.values(d.tables).map((x) => x.n)); let n = 0;
        for (let i = 1; i <= 16; i++) if (!used.has(i)) { n = i; break; }
        if (!n) throw err('All 16 tables are already issued.');
        d.seq = (d.seq || 0) + 1; d.tables[team] = { n, t: Date.now(), by, o: d.seq };
      }
    } else if (fn === 'aDeskTableSet') {
      const n = Math.round(Number(b.n)); if (!(n >= 1 && n <= 16)) throw err('Table must be 1 to 16.');
      const o = Object.keys(d.tables).find((k) => k !== team && d.tables[k].n === n); if (o) throw err('Table ' + n + ' is already issued to ' + o + '.');
      const cur = d.tables[team]; if (!cur) d.seq = (d.seq || 0) + 1;
      d.tables[team] = Object.assign({ t: Date.now(), o: d.seq }, cur || {}, { n, by });
    } else if (fn === 'aDeskTableClear') {
      delete d.tables[team];
    } else {
      const ITEMS = ['blz', 'baton', 'legion', 'planner', 'pencils', 'notepad', 'water', 'card'];
      const k = d.kit[team] || { items: {}, blz: 0, recv: '', t: 0 };
      if (b.item) { if (!ITEMS.includes(b.item)) throw err('Unknown item.'); k.items[b.item] = !!b.on; }
      if (b.blz != null) k.blz = Math.max(0, Math.min(30, Math.round(Number(b.blz)) || 0));
      if (b.recv != null) k.recv = clean(b.recv, 40);
      if (b.all) { ITEMS.forEach((i) => (k.items[i] = true)); }
      const done = k.blz > 0 && ITEMS.every((i) => k.items[i]);
      k.t = done ? (k.t || Date.now()) : 0; k.by = by; d.kit[team] = k;
    }
    this.put('desk', d); return this.adminView();
  }
  adminView() {
    const rs = this.allResp(), ck = this.get('checkin', {}), rm = this.get('reach', {});
    return { people: this.people().map((p) => Object.assign({}, p, { resp: rs[p.id] || null, checkin: ck[p.id] || 0, reached: rm[p.id] || ck[p.id] || 0, manual: rm[p.id] || 0 })), settings: this.settings(), bb: this.get('bb', { sz: {}, off: {}, inc: {}, extra: [] }), desk: this.get('desk', { tables: {}, kit: {}, seq: 0 }), now: Date.now() };
  }
}
