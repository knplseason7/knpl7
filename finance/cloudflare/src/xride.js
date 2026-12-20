/* TENVOX XRIDE · Green Traveller – KNPL-7 ride sharing for the 4 tournament days (11–14 Feb 2027), two grounds.
 * Lives inside the Auction Pass Durable Object (GoingDO) so it can use the registration lookup (mobile -> Reg ID)
 * and the committee roster. Keys: 'xt:<token>' session, 'xp:<id>:<day>' a person's plan for a day,
 * 'xpos:<id>:<day>' a live position (driver on a live trip, or an accepted rider who switched sharing on), 'xset' announcement + ground pins, 'xlim:<pin>' login tries.
 * Sign in = last 4 digits of the own mobile, then pick the own name (same as the Sponsorship Log); each person is then locked to that phone.
 * XRIDE Green Champions: marks come ONLY from GPS-verified shared rides ('xtr:<id>:<day>' trip samples, 'xvoid' committee voids). */
import { randomBytes } from 'node:crypto';
import { XSQ } from './xsquad.js';

const DAYS = ['Thu 11 Feb', 'Fri 12 Feb', 'Sat 13 Feb', 'Sun 14 Feb', 'Wed 10 Feb'];   // index 4 = 10 Feb, for those who travel a day early (shown first)
const DATES = ['2027-02-11', '2027-02-12', '2027-02-13', '2027-02-14', '2027-02-10'];
const MODES = { car: 1, bike: 1, need: 1, own: 1, pub: 1, walk: 1 };   // pub = bus / train / metro, walk = walk / cycle
const REACH_M = 450;                       // within this distance of a ground = reached
const LIVE_MS = 4 * 60000;                 // a live position older than this is shown as "last seen"
const CO2_KG_KM = 0.12;                    // one car/bike trip saved per shared seat, per km
const FREEZE = Date.UTC(2027, 1, 14, 8, 30);   // 14 Feb 2027, 2:00 PM IST: rides reaching later do not count
const MK_RIDE = 10, MK_LONG = 5, LONG_KM = 15, KM_CAP = 60, PAIR_MAX = 2, MK_PUB = 8, MK_WALK = 5, MIN_START_KM = 2;
const CO2_SAVE = { pub: 0.09, walk: 0.12 };   // kg per km saved against driving alone

function err(msg) { const e = new Error(msg); e.user = true; return e; }
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n || 80);
const num = (x, a, b) => { x = Number(x); return Number.isFinite(x) && x >= a && x <= b ? Math.round(x * 1e5) / 1e5 : null; };
const hav = (a, b) => { const R = 6371000, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const rough = (x) => Math.round(x * 100) / 100;                       // ~1 km: a home is never shown exactly
const dayOf = (d) => { d = Number(d); if (!(d >= 0 && d <= 4)) throw err('Pick a day.'); return Math.floor(d); };

/* everyone who may use XRIDE: the 224 squad players (mobile from the registration lookup) + the committee roster */
function people(D) {
  if (D._xp && D._xpAt > Date.now() - 60000) return D._xp;
  const rm = D.get('regmap', {}), byReg = {};
  for (const ph in rm) { const r = rm[ph]; if (r && r[0]) byReg[r[0]] = ph; }
  const out = {};
  for (const id in XSQ) if (byReg[id]) out[id] = { id, name: XSQ[id][0], team: XSQ[id][1], ph: byReg[id], pic: id };
  for (const p of D.people()) {                                        // committee & others from the Auction Pass roster
    const id = p.reg && XSQ[p.reg] ? p.reg : p.id;
    if (out[id] || !p.ph) continue;
    out[id] = { id, name: p.name, team: XSQ[id] ? XSQ[id][1] : '', ph: p.ph, pic: /^KNPL7-\d{4}$/.test(p.pic || '') ? p.pic : '', roles: (p.roles || []).join(', ') };
  }
  D._xp = out; D._xpAt = Date.now(); return out;
}
const pub = (p) => p && { id: p.id, name: p.name, team: p.team || '', pic: p.pic || '' };
function settings(D) { return D.get('xset', { ann: '', annAt: 0, g: [null, null] }); }
function grounds(D) { const g = settings(D).g || []; return [{ n: 'FISAT', p: g[0] || null }, { n: 'Boundary Grounds', p: g[1] || null }]; }
const planOf = (D, id, d) => D.get('xp:' + id + ':' + d, null);
const putPlan = (D, id, d, v) => { D._xr = null; return v ? D.put('xp:' + id + ':' + d, v) : D.del('xp:' + id + ':' + d); };
function allPlans(D) {
  const o = [];
  for (const r of D.sql.exec("SELECT k, v FROM g WHERE k LIKE 'xp:%'").toArray()) { const [, id, d] = r.k.split(':'); o.push({ id, d: +d, v: JSON.parse(r.v) }); }
  return o;
}
function who(D, token) {
  const id = token ? D.get('xt:' + String(token), null) : null, p = id && people(D)[id];
  if (!p) throw err('Please sign in again.');
  return p;
}
const livePos = (D, id, d) => { const x = D.get('xpos:' + id + ':' + d, null); return x && Date.now() - x.at < 3 * 3600000 ? x : null; };
const dropPos = (D, id, d) => D.del('xpos:' + id + ':' + d);
/* undo every link a plan has: its riders and pending requests (driver), or its ride and pending request (rider) */
function unlink(D, id, d, pl, keepRider) {
  if (!pl) return;
  for (const i of pl.riders || []) { const rp = planOf(D, i, d); if (rp) { delete rp.with; rp.share = false; dropPos(D, i, d); putPlan(D, i, d, rp); } }
  for (const i of pl.req || []) { const rp = planOf(D, i, d); if (rp && rp.ask === id) { delete rp.ask; putPlan(D, i, d, rp); } }
  if (!keepRider) {
    if (pl.with) { const dp = planOf(D, pl.with, d); if (dp) { dp.riders = (dp.riders || []).filter((i) => i !== id); putPlan(D, pl.with, d, dp); } }
    if (pl.ask) { const dp = planOf(D, pl.ask, d); if (dp) { dp.req = (dp.req || []).filter((i) => i !== id); putPlan(D, pl.ask, d, dp); } }
  }
}
const capOf = (pl) => (pl.mode === 'bike' ? 1 : Math.max(1, Math.min(6, pl.seats || 3)));
const groundPt = (D, gi) => { const g = grounds(D)[gi]; return g && g.p ? [g.p.lat, g.p.lng] : null; };
function tripKm(D, pl) { const g = groundPt(D, pl.g); return pl.from && g ? Math.round(hav([pl.from.lat, pl.from.lng], g) * 1.3 / 100) / 10 : 0; }

/* ---------- verified rides ----------
 * A ride (driver d -> rider r on a day) is VERIFIED only when:
 *  1. the driver accepted the rider, the driver ran a live trip and the rider had live location on;
 *  2. the two phones were together on the road (within 250 m, same 2 minutes) for at least 3 samples spanning 5+ minutes,
 *     and moved at least 1.5 km together;
 *  3. both phones reached the same ground by GPS, within 15 minutes of each other, before the freeze;
 *  4. they are two different phones, the track has no impossible jumps, and the committee has not voided it. */
const trk = (D, id, d) => D.get('xtr:' + id + ':' + d, []);
function together(a, b) {
  const hits = [];
  for (const x of a) for (const y of b) if (Math.abs(x[2] - y[2]) <= 120000 && hav([x[0], x[1]], [y[0], y[1]]) <= 250) { hits.push(x); break; }
  if (hits.length < 3) return null;
  const span = hits[hits.length - 1][2] - hits[0][2], km = hav([hits[0][0], hits[0][1]], [hits[hits.length - 1][0], hits[hits.length - 1][1]]) / 1000;
  return { n: hits.length, span, km };
}
function jumpy(t) { for (let i = 1; i < t.length; i++) { const dt = (t[i][2] - t[i - 1][2]) / 3600000; if (dt > 0 && hav([t[i][0], t[i][1]], [t[i - 1][0], t[i - 1][1]]) / 1000 / dt > 160) return true; } return false; }
function nearAt(t, g, at) { return t.some((x) => Math.abs(x[2] - at) <= 20 * 60000 && hav([x[0], x[1]], g) <= 600); }
function checkRide(D, did, rid, d) {
  const dp = planOf(D, did, d), rp = planOf(D, rid, d), out = { d, did, rid, ok: false, why: '', flag: '', km: 0 };
  if (!dp || !rp || rp.with !== did) return Object.assign(out, { why: 'Not in this ride' });
  if (!dp.rch) return Object.assign(out, { why: 'Driver has not reached the ground yet' });
  const g = groundPt(D, dp.rch.g); if (!g) return Object.assign(out, { why: 'Ground pin not set' });
  if (dp.rch.at > FREEZE) return Object.assign(out, { why: 'Reached after the freeze (14 Feb, 2 PM)' });
  const td = trk(D, did, d), tr = trk(D, rid, d);
  if (td.length < 3) return Object.assign(out, { why: 'Driver did not run a live trip' });
  if (tr.length < 3) return Object.assign(out, { why: 'Rider did not switch on live location' });
  const dv = D.get('xdv:' + did, ''), rv = D.get('xdv:' + rid, '');
  if (dv && dv === rv) return Object.assign(out, { why: 'Driver and rider used the same phone', flag: 'same phone' });
  const tg = together(td, tr);
  if (!tg || tg.span < 5 * 60000 || tg.km < 1.5) return Object.assign(out, { why: 'Phones were not seen travelling together' });
  if (!nearAt(tr, g, dp.rch.at) && !(rp.rch && !rp.rch.with && Math.abs(rp.rch.at - dp.rch.at) <= 15 * 60000)) return Object.assign(out, { why: 'Rider\u2019s phone did not reach the ground' });
  if (jumpy(td) || jumpy(tr)) out.flag = 'location jumps (possible fake GPS)';
  const v = D.get('xvoid', {})[d + ':' + did + ':' + rid];
  if (v) return Object.assign(out, { why: 'Voided by committee: ' + v.r, void: v });
  const st = td[0]; out.km = Math.min(KM_CAP, Math.round(hav([st[0], st[1]], g) * 1.3 / 100) / 10);
  out.at = dp.rch.at; out.g = dp.rch.g;
  if (out.flag) return Object.assign(out, { why: 'Flagged for committee review: ' + out.flag });
  return Object.assign(out, { ok: true, why: 'Verified' });
}
const istDate = (ms) => new Date(ms + 330 * 60000).toISOString().slice(0, 10);
const istMin = (ms) => { const x = new Date(ms + 330 * 60000); return x.getUTCHours() * 60 + x.getUTCMinutes(); };
const hhmm = (m) => String(Math.floor(((m % 1440) + 1440) % 1440 / 60)).padStart(2, '0') + ':' + String(((m % 60) + 60) % 60).padStart(2, '0');
const fmtDay = (iso) => { const [y, mo, dd] = iso.split('-').map(Number); return dd + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][mo - 1] + ' ' + y; };
/* auto match of the ticket with the trip: same day, and the ticket time between 45 min before the trip started and the arrival at the ground */
function ticketMatch(tk, d, t, rchAt) {
  const o = tk && tk.ocr;
  if (!o || !o.read || !o.ticket || !o.date || !o.time) return { auto: 'unread' };
  if (o.date !== DATES[d]) return { auto: 'no', why: 'Ticket date is ' + fmtDay(o.date) + ', not ' + fmtDay(DATES[d]) };
  if (!t.length) return { auto: 'wait' };
  const [h, mi] = o.time.split(':').map(Number), tm = h * 60 + mi, a = istMin(t[0][2]) - 45, b = istMin(rchAt || t[t.length - 1][2]) + 5;
  if (tm < a || tm > b) return { auto: 'no', why: 'Ticket time ' + o.time + ' does not match your trip (' + hhmm(a + 45) + '–' + hhmm(b - 5) + ')' };
  return { auto: 'yes' };
}
/* Green Commuter: bus / train / metro (GPS trip + ticket approved by the committee) or walk / cycle (GPS trip) */
function checkCommute(D, id, d) {
  const pl = planOf(D, id, d), out = { c: 1, d, rid: id, did: '', ok: false, why: '', flag: '', km: 0, mode: pl ? pl.mode : '' };
  if (!pl || !(pl.mode === 'pub' || pl.mode === 'walk')) return Object.assign(out, { why: 'Not a commute' });
  if (!pl.rch) return Object.assign(out, { why: 'Not reached the ground yet. Tap “I’m on my way” when you leave.' });
  if (pl.rch.with) return Object.assign(out, { why: 'Reached with a driver' });
  const g = groundPt(D, pl.rch.g); if (!g) return Object.assign(out, { why: 'Ground pin not set' });
  if (pl.rch.at > FREEZE) return Object.assign(out, { why: 'Reached after the freeze (14 Feb, 2 PM)' });
  const t = trk(D, id, d);
  if (t.length < 3 || t[t.length - 1][2] - t[0][2] < 5 * 60000) return Object.assign(out, { why: 'Live location was not on during the trip' });
  const st = t[0], km0 = hav([st[0], st[1]], g) / 1000;
  if (km0 < MIN_START_KM) return Object.assign(out, { why: 'Trip started within 2 km of the ground' });
  if (pl.mode === 'pub') {
    if (!pl.tk) return Object.assign(out, { why: 'Upload your bus / train ticket' });
    if (pl.tk.st === 'REJECTED') return Object.assign(out, { why: 'Ticket not accepted: ' + (pl.tk.r || '') });
    if (pl.tk.st !== 'APPROVED') {                                     // committee decision overrides the automatic match
      const mt = ticketMatch(pl.tk, d, t, pl.rch.at); out.tkAuto = mt.auto;
      if (mt.auto === 'no') return Object.assign(out, { why: mt.why + '. Upload the right ticket, or the committee can check it.', pend: 1 });
      if (mt.auto !== 'yes') return Object.assign(out, { why: 'Ticket could not be read automatically – waiting for committee check', pend: 1 });
    }
  }
  if (jumpy(t)) out.flag = 'location jumps (possible fake GPS)';
  const v = D.get('xvoid', {})['c:' + d + ':' + id];
  if (v) return Object.assign(out, { why: 'Voided by committee: ' + v.r, void: v });
  out.km = Math.min(KM_CAP, Math.round(km0 * 1.3 * 10) / 10); out.at = pl.rch.at; out.g = pl.rch.g;
  if (out.flag) return Object.assign(out, { why: 'Flagged for committee review: ' + out.flag });
  return Object.assign(out, { ok: true, why: 'Verified' });
}
/* every ride of the tournament, checked, with marks (pair counted at most twice, one ride per person per day) */
function rides(D) {
  if (D._xr && D._xrAt > Date.now() - 20000) return D._xr;
  const all = [];
  for (const x of allPlans(D)) { if ((x.v.mode === 'car' || x.v.mode === 'bike')) for (const rid of x.v.riders || []) all.push(checkRide(D, x.id, rid, x.d)); if (x.v.mode === 'pub' || x.v.mode === 'walk') all.push(checkCommute(D, x.id, x.d)); }
  const pairN = {}, mk = {};
  all.sort((a, b) => a.d - b.d || (a.at || 0) - (b.at || 0));
  for (const r of all) {
    r.dm = 0; r.rm = 0; if (!r.ok) continue;
    if (r.c) { r.rm = r.mode === 'pub' ? MK_PUB + (r.km > LONG_KM ? MK_LONG : 0) : MK_WALK; continue; }
    const pk = [r.did, r.rid].sort().join('|'); pairN[pk] = (pairN[pk] || 0) + 1;
    if (pairN[pk] > PAIR_MAX) { r.why = 'Same driver and rider already counted twice'; r.ok = false; continue; }
    const bonus = r.km > LONG_KM ? MK_LONG : 0; r.dm = MK_RIDE + bonus; r.rm = MK_RIDE + bonus;
  }
  D._xr = all; D._xrAt = Date.now(); return all;
}
function marksOf(D, id) {
  const per = {}; for (const r of rides(D)) { if (r.did === id) per[r.d] = (per[r.d] || 0) + r.dm; if (r.rid === id) per[r.d] = (per[r.d] || 0) + r.rm; }
  return per;
}

function stats(D) {
  const P = people(D), all = allPlans(D), R = rides(D), team = {}, per = {}, carried = {}, rode = {}, comm = {};
  let drivers = 0, seats = 0, matched = 0, co2 = 0, reached = 0, own = 0, verified = 0;
  for (const x of all) {
    const pl = x.v; if (!P[x.id]) continue;
    if (pl.mode === 'car' || pl.mode === 'bike') { drivers++; seats += capOf(pl); matched += (pl.riders || []).length; }
    if (pl.mode === 'own') own++;
    if (pl.rch) reached++;
  }
  for (const r of R) {
    if (!r.ok) continue; verified++; co2 += r.km * (r.c ? CO2_SAVE[r.mode] : CO2_KG_KM);
    if (r.c) { const p = P[r.rid]; if (p) { per[r.rid] = (per[r.rid] || 0) + r.rm; if (p.team) team[p.team] = (team[p.team] || 0) + r.rm; const q = comm[r.rid] || (comm[r.rid] = { n: 0, km: 0 }); q.n++; q.km += r.km; } continue; }
    for (const [id, m] of [[r.did, r.dm], [r.rid, r.rm]]) { const p = P[id]; if (!p) continue; per[id] = (per[id] || 0) + m; if (p.team) team[p.team] = (team[p.team] || 0) + m; }
    const c = carried[r.did] || (carried[r.did] = { n: 0, km: 0 }); c.n++; c.km += r.km;
    const q = rode[r.rid] || (rode[r.rid] = { n: 0, km: 0 }); q.n++; q.km += r.km;
  }
  const board = Object.keys(team).map((t) => ({ t, pts: team[t], people: Object.keys(per).filter((i) => P[i] && P[i].team === t).length })).filter((x) => x.pts > 0).sort((a, b) => b.pts - a.pts || b.people - a.people);
  const top = Object.keys(per).sort((a, b) => per[b] - per[a]).slice(0, 10).map((i) => Object.assign(pub(P[i]), { pts: per[i] }));
  const sarathi = Object.keys(carried).filter((i) => P[i]).sort((a, b) => carried[b].n - carried[a].n || carried[b].km - carried[a].km).slice(0, 5).map((i) => Object.assign(pub(P[i]), { n: carried[i].n, km: Math.round(carried[i].km) }));
  const greenRider = Object.keys(rode).filter((i) => P[i]).sort((a, b) => rode[b].n - rode[a].n || rode[b].km - rode[a].km).slice(0, 5).map((i) => Object.assign(pub(P[i]), { n: rode[i].n, km: Math.round(rode[i].km) }));
  const commuter = Object.keys(comm).filter((i) => P[i]).sort((a, b) => comm[b].n - comm[a].n || comm[b].km - comm[a].km).slice(0, 5).map((i) => Object.assign(pub(P[i]), { n: comm[i].n, km: Math.round(comm[i].km) }));
  return { commuter, greenRider, drivers, seats, matched, own, reached, verified, co2: Math.round(co2), board, top, sarathi, frozen: Date.now() > FREEZE };
}

/* a person's view: plans for the 4 days, with the other side of each ride (phone shared only between linked people) */
function view(D, p) {
  const P = people(D), s = settings(D), days = [], mk = marksOf(D, p.id), R = rides(D);
  for (let d = 0; d < DAYS.length; d++) {
    const pl = planOf(D, p.id, d); if (!pl) { days.push(null); continue; }
    const o = Object.assign({}, pl, { pts: (mk[d] || 0), km: tripKm(D, pl) });
    if ((pl.mode === 'car' || pl.mode === 'bike') && pl.riders) o.riderList = pl.riders.map((i) => { const q = P[i], qp = planOf(D, i, d); return q ? Object.assign(pub(q), { ph: q.ph, from: qp && qp.from ? qp.from : null, rch: !!(qp && qp.rch), share: !!(qp && qp.share), pos: qp && qp.share ? livePos(D, i, d) : null }) : null; }).filter(Boolean);
    if (o.riderList) { const me = livePos(D, p.id, d); o.riderList.forEach((r) => { r.picked = !!(me && r.pos && hav([me.lat, me.lng], [r.pos.lat, r.pos.lng]) < 150); }); }
    if ((pl.mode === 'car' || pl.mode === 'bike') && pl.req && pl.req.length) o.reqList = pl.req.map((i) => { const q = P[i], qp = planOf(D, i, d); if (!q || !qp) return null; const dist = qp.from && pl.from ? Math.round(hav([pl.from.lat, pl.from.lng], [qp.from.lat, qp.from.lng])) : null; return Object.assign(pub(q), { lb: qp.from ? qp.from.lb.split(',')[0] : '', dist, time: qp.time || '' }); }).filter(Boolean);   // no phone before accepting
    if (pl.mode === 'need' && pl.ask) { const q = P[pl.ask], dp = planOf(D, pl.ask, d); if (q && dp) o.asked = Object.assign(pub(q), { mode: dp.mode, time: dp.time, lb: dp.from ? dp.from.lb.split(',')[0] : '' }); }
    if (pl.mode === 'need' && pl.dec && P[pl.dec]) o.declined = pub(P[pl.dec]);
    if (pl.mode === 'need' && pl.with) {
      const q = P[pl.with], dp = planOf(D, pl.with, d);
      if (q && dp) { o.driver = Object.assign(pub(q), { ph: q.ph, mode: dp.mode, time: dp.time, g: dp.g, lb: dp.from ? dp.from.lb : '', from: dp.from ? { lat: dp.from.lat, lng: dp.from.lng } : null, live: !!dp.live, rch: !!dp.rch, pos: livePos(D, pl.with, d) }); const mp = livePos(D, p.id, d); o.driver.picked = !!(mp && o.driver.pos && hav([mp.lat, mp.lng], [o.driver.pos.lat, o.driver.pos.lng]) < 150); }
    }
    o.checks = R.filter((r) => r.d === d && (r.did === p.id || r.rid === p.id)).map((r) => ({ ok: r.ok, why: r.why, c: r.c ? r.mode : '', with: r.c ? pub(p) : pub(P[r.did === p.id ? r.rid : r.did]), m: r.did === p.id ? r.dm : r.rm }));
    if (pl.tk) { const mt = ticketMatch(pl.tk, d, trk(D, p.id, d), pl.rch && pl.rch.at); o.tk = { st: pl.tk.st || 'PENDING', r: pl.tk.r || '', at: pl.tk.at, date: pl.tk.ocr && pl.tk.ocr.date ? fmtDay(pl.tk.ocr.date) : '', time: (pl.tk.ocr && pl.tk.ocr.time) || '', auto: mt.auto, why: mt.why || '' }; }
    days.push(o);
  }
  let total = 0; days.forEach((x) => { if (x) total += x.pts; });
  return { me: pub(p), days, total, ann: s.ann || '', annAt: s.annAt || 0, grounds: grounds(D), DAYS, DATES, now: Date.now() };
}

function login(D, b) {
  const pin = String(b.pin || '').replace(/\D/g, '');
  if (pin.length !== 4) throw err('Type the last 4 digits of your mobile number.');
  const lk = 'xlim:' + pin, lim = D.get(lk, { n: 0, t: 0 });
  if (lim.n >= 8 && Date.now() - lim.t < 30 * 60000) throw err('Too many tries. Please try again after 30 minutes.');
  const P = people(D), hits = Object.values(P).filter((p) => p.ph.endsWith(pin));
  if (!hits.length) { D.put(lk, { n: (Date.now() - lim.t < 30 * 60000 ? lim.n : 0) + 1, t: Date.now() }); throw err('No KNPL-7 player or committee member has a mobile number ending with these 4 digits.'); }
  if (!b.id) return { pick: hits.map(pub) };
  const p = hits.find((x) => x.id === String(b.id)); if (!p) throw err('Please pick your name.');
  const dev = clean(b.dev, 40);
  if (dev.length >= 16) { const had = D.get('xdv:' + p.id, ''); if (had && had !== dev) throw err('Your XRIDE is already set up on another phone. Please use that phone, or ask the committee to reset it.'); if (!had) D.put('xdv:' + p.id, dev); }
  else throw err('Please update the page and try again.');
  const token = randomBytes(18).toString('hex'); D.put('xt:' + token, p.id);
  return Object.assign({ token }, view(D, p));
}

function savePlan(D, p, b) {
  const d = dayOf(b.day), old = planOf(D, p.id, d);
  if (b.clear) { unlink(D, p.id, d, old); dropPos(D, p.id, d); putPlan(D, p.id, d, null); return view(D, p); }
  const mode = String(b.mode || ''); if (!MODES[mode]) throw err('Pick how you are coming.');
  const g = Number(b.g); if (g !== 0 && g !== 1) throw err('Pick the ground.');
  const time = /^\d{1,2}:\d{2}$/.test(String(b.time || '')) ? String(b.time) : '';
  let from = null;
  if (b.from) { const lat = num(b.from.lat, 6, 20), lng = num(b.from.lng, 72, 82); if (lat != null && lng != null) from = { lat, lng, lb: clean(b.from.lb, 70) }; }
  if (mode !== 'own' && !from) throw err('Set where you start from.');
  const pl = { mode, g, time, from, note: clean(b.note, 120), at: Date.now() };
  if (mode === 'car') pl.seats = Math.max(1, Math.min(6, Number(b.seats) || 3));
  const drv = (m) => m === 'car' || m === 'bike';
  if (old && drv(old.mode) && drv(mode) && old.g === g) {                 // same ride, edited: keep riders (up to the seats) and requests
    pl.riders = (old.riders || []).slice(0, capOf(pl)); pl.req = old.req || []; pl.live = old.live; pl.rch = old.rch;
    unlink(D, p.id, d, { riders: (old.riders || []).slice(capOf(pl)) }, true);
  } else if (old && old.mode === 'need' && mode === 'need' && old.g === g) { // rider, same ground: keep the ride / request
    ['with', 'ask', 'share', 'rch'].forEach((k) => { if (old[k] != null) pl[k] = old[k]; });
  } else if (old && old.mode === mode && (mode === 'pub' || mode === 'walk')) { ['tk', 'live', 'rch'].forEach((k) => { if (old[k] != null) pl[k] = old[k]; });
  } else if (old) { unlink(D, p.id, d, old); if (old.rch) pl.rch = old.rch; }
  putPlan(D, p.id, d, pl);
  return view(D, p);
}
/* the same plan for several days at once (one form, fewer taps) */
function savePlans(D, p, b) {
  const days = [...new Set([b.day].concat(Array.isArray(b.also) ? b.also : []).map(Number).filter((x) => x >= 0 && x <= 4))];
  let v; for (const d of days) v = savePlan(D, p, Object.assign({}, b, { day: d }));
  return v;
}

function board(D, p, b) {
  const d = dayOf(b.day), P = people(D), mine = planOf(D, p.id, d), rides = [], needs = []; let own = 0;
  for (const x of allPlans(D)) {
    if (x.d !== d || x.id === p.id) continue; const q = P[x.id], pl = x.v; if (!q) continue;
    const base = Object.assign(pub(q), { g: pl.g, time: pl.time, lb: pl.from ? pl.from.lb : '', at: pl.from ? [rough(pl.from.lat), rough(pl.from.lng)] : null, note: pl.note || '' });
    if (pl.mode === 'car' || pl.mode === 'bike') { const left = capOf(pl) - (pl.riders || []).length; rides.push(Object.assign(base, { _f: pl.from ? [pl.from.lat, pl.from.lng] : null, mode: pl.mode, left, cap: capOf(pl), live: !!pl.live, rch: !!pl.rch, asked: !!(mine && mine.ask === x.id), mine: !!(mine && mine.with === x.id) })); }
    else if (pl.mode === 'need' && !pl.with && !pl.ask) needs.push(base);
    else if (pl.mode === 'own') own++;
  }
  const ref = mine && mine.from ? [mine.from.lat, mine.from.lng] : null;
  /* best match for a rider's pickup point: the smallest extra drive for the driver to pick him up on the way to the ground,
     plus a small penalty for a different leaving time (10 minutes = 1 km). Exact homes are used only here, never returned. */
  if (ref && mine && mine.mode === 'need') {
    const tmin = (t) => (/^\d{1,2}:\d{2}$/.test(t || '') ? Number(t.split(':')[0]) * 60 + Number(t.split(':')[1]) : null), myT = tmin(mine.time);
    for (const x of rides) {
      const g = groundPt(D, x.g);
      if (x._f && g) { x.detour = Math.max(0, Math.round((hav(x._f, ref) + hav(ref, g) - hav(x._f, g)) / 100) / 10); }
      const dt = myT != null && tmin(x.time) != null ? Math.abs(myT - tmin(x.time)) : 0;
      x.score = (x.detour != null ? x.detour : 50) + dt / 10 + (x.left > 0 ? 0 : 1000) + (x.g === mine.g ? 0 : 500);
    }
    rides.sort((a, c) => a.score - c.score);
    const top = rides.find((x) => x.left > 0 && x.g === mine.g && !x.mine); if (top) top.best = true;
  }
  rides.forEach((x) => { delete x._f; delete x.score; });
  if (ref) { const k = (x) => (x.at ? hav(ref, x.at) : 9e9); if (!(mine && mine.mode === 'need')) rides.sort((a, c) => k(a) - k(c)); needs.sort((a, c) => k(a) - k(c)); rides.forEach((x) => { x.dist = x.at ? Math.round(hav(ref, x.at)) : null; }); needs.forEach((x) => { x.dist = x.at ? Math.round(hav(ref, x.at)) : null; }); }
  return { day: d, rides, needs, own };
}

/* a rider asks for a seat; the driver accepts or declines. Phone numbers and live locations are shared only after accepting. */
function ask(D, p, b) {
  const d = dayOf(b.day), id = String(b.driver || ''), dp = planOf(D, id, d);
  if (!dp || !(dp.mode === 'car' || dp.mode === 'bike')) throw err('This ride is no longer available.');
  if (id === p.id) throw err('That is your own ride.');
  let mine = planOf(D, p.id, d);
  if (mine && (mine.riders || []).length) throw err('You have riders with you on this day. Change your plan first.');
  if (mine && mine.with === id) return view(D, p);
  if (capOf(dp) - (dp.riders || []).length <= 0) throw err('Sorry, this ride is full now.');
  if (mine) unlink(D, p.id, d, mine);                                      // one ride / one request at a time
  const from = mine && mine.from ? mine.from : null;
  if (!from) throw err('Set where you start from first.');
  mine = { mode: 'need', g: dp.g, time: (mine && mine.time) || dp.time, from, note: mine ? mine.note || '' : '', at: Date.now(), rch: mine ? mine.rch : undefined, ask: id };
  dp.req = [...new Set([...(dp.req || []), p.id])]; putPlan(D, id, d, dp); putPlan(D, p.id, d, mine);
  return view(D, p);
}
function cancelAsk(D, p, b) {
  const d = dayOf(b.day), mine = planOf(D, p.id, d);
  if (mine && mine.ask) { const dp = planOf(D, mine.ask, d); if (dp) { dp.req = (dp.req || []).filter((i) => i !== p.id); putPlan(D, mine.ask, d, dp); } delete mine.ask; putPlan(D, p.id, d, mine); }
  return view(D, p);
}
function answer(D, p, b, yes) {
  const d = dayOf(b.day), mine = planOf(D, p.id, d), rid = String(b.rider || ''), rp = planOf(D, rid, d);
  if (!mine || !(mine.req || []).includes(rid)) throw err('This request is no longer open.');
  mine.req = mine.req.filter((i) => i !== rid);
  if (!rp || rp.ask !== p.id) { putPlan(D, p.id, d, mine); throw err('The rider has cancelled the request.'); }
  if (yes) {
    if (capOf(mine) - (mine.riders || []).length <= 0) { putPlan(D, p.id, d, mine); throw err('Your ride is full. Add a seat in Edit first.'); }
    mine.riders = [...new Set([...(mine.riders || []), rid])]; delete rp.ask; delete rp.dec; rp.with = p.id; rp.g = mine.g;
  } else { delete rp.ask; rp.dec = p.id; }
  putPlan(D, p.id, d, mine); putPlan(D, rid, d, rp);
  return view(D, p);
}
/* a rider in an accepted ride switches live location sharing on / off (only the driver and co-riders of that ride see it) */
/* bus / train ticket photo (compressed on the phone; only the committee sees it) */
function ticket(D, p, b) {
  const d = dayOf(b.day), pl = planOf(D, p.id, d);
  if (!pl || pl.mode !== 'pub') throw err('Choose “By bus / train” for this day first.');
  if (pl.tk && pl.tk.st === 'APPROVED') throw err('Your ticket is already approved.');
  const img = String(b.img || '');
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 700000) throw err('Please attach a clear photo of the ticket.');
  const ocr = b.ocr && typeof b.ocr === 'object' ? b.ocr : { read: false };
  if (ocr.read && !ocr.ticket) throw err('This photo does not look like a bus, train or metro ticket. Please take a clear photo of the ticket.');
  if (ocr.read && ocr.date && ocr.date !== DATES[d]) throw err('The ticket date reads ' + fmtDay(ocr.date) + ', but this trip is on ' + fmtDay(DATES[d]) + '. Please upload the ticket for this day.');
  D.put('xtk:' + p.id + ':' + d, { img, note: clean(b.note, 120), at: Date.now(), ocr });
  pl.tk = { st: 'PENDING', at: Date.now(), ocr }; putPlan(D, p.id, d, pl);
  return Object.assign(view(D, p), { ocr });
}
function share(D, p, b) {
  const d = dayOf(b.day), mine = planOf(D, p.id, d);
  if (!mine || !mine.with) throw err('Location sharing opens once your driver accepts you.');
  mine.share = !!b.on; putPlan(D, p.id, d, mine); if (!b.on) dropPos(D, p.id, d);
  return view(D, p);
}
function leave(D, p, b) {
  const d = dayOf(b.day), mine = planOf(D, p.id, d);
  if (mine && mine.with) { const dp = planOf(D, mine.with, d); if (dp) { dp.riders = (dp.riders || []).filter((i) => i !== p.id); putPlan(D, mine.with, d, dp); } delete mine.with; mine.share = false; dropPos(D, p.id, d); putPlan(D, p.id, d, mine); }
  return view(D, p);
}
function dropRider(D, p, b) {
  const d = dayOf(b.day), mine = planOf(D, p.id, d), rid = String(b.rider || '');
  if (!mine || !(mine.riders || []).includes(rid)) throw err('Not in your ride.');
  mine.riders = mine.riders.filter((i) => i !== rid); putPlan(D, p.id, d, mine);
  const rp = planOf(D, rid, d); if (rp) { delete rp.with; rp.share = false; dropPos(D, rid, d); putPlan(D, rid, d, rp); }
  return view(D, p);
}

/* reached a ground: checked against the ground pins; a driver's riders who travel with him are marked too */
function markReach(D, p, d, gi, at) {
  const pl = planOf(D, p.id, d) || { mode: 'own', g: gi, at };
  if (!pl.rch) { pl.rch = { at, g: gi }; pl.live = false; pl.share = false; putPlan(D, p.id, d, pl); } dropPos(D, p.id, d);
  if ((pl.mode === 'car' || pl.mode === 'bike')) for (const i of pl.riders || []) { const rp = planOf(D, i, d); if (rp && !rp.rch) { rp.rch = { at, g: gi, with: p.id }; putPlan(D, i, d, rp); } }   // the rider's own phone keeps sharing until it reaches the ground too
}
function nearGround(D, lat, lng) {
  let best = null;
  grounds(D).forEach((g, i) => { if (!g.p) return; const m = hav([lat, lng], [g.p.lat, g.p.lng]); if (m <= REACH_M && (!best || m < best.m)) best = { i, m }; });
  return best;
}
function reach(D, p, b) {
  const d = dayOf(b.day), lat = num(b.lat, 6, 20), lng = num(b.lng, 72, 82);
  if (lat == null || lng == null) throw err('Location not available.');
  const ng = nearGround(D, lat, lng);
  if (!ng) { if (!grounds(D).some((g) => g.p)) throw err('Check-in opens once the committee sets the ground locations.'); return Object.assign(view(D, p), { far: true }); }
  markReach(D, p, d, ng.i, Date.now());
  return Object.assign(view(D, p), { reached: grounds(D)[ng.i].n });
}
function start(D, p, b, on) {
  const d = dayOf(b.day), pl = planOf(D, p.id, d);
  if (!pl) throw err('Make your plan for this day first.');
  pl.live = on ? Date.now() : false; putPlan(D, p.id, d, pl);
  if (!on) D.del('xpos:' + p.id + ':' + d);
  return view(D, p);
}
function pos(D, p, b) {
  const d = dayOf(b.day), lat = num(b.lat, 6, 20), lng = num(b.lng, 72, 82); if (lat == null || lng == null) throw err('Bad location.');
  const pl = planOf(D, p.id, d), now = Date.now();
  const last = D.get('xpos:' + p.id + ':' + d, null);
  const sends = pl && (((pl.mode === 'car' || pl.mode === 'bike') && pl.live && (pl.riders || []).length) || (pl.mode === 'need' && pl.with && pl.share));
  if (sends && (!last || now - last.at > 8000)) D.put('xpos:' + p.id + ':' + d, { lat, lng, at: now, acc: Math.round(Number(b.acc) || 0) });
  if (sends || (pl && pl.mode === 'need' && pl.with && pl.share) || (pl && (pl.mode === 'pub' || pl.mode === 'walk') && pl.live && !pl.rch)) {
    const t = trk(D, p.id, d), lt = t[t.length - 1], acc = Math.round(Number(b.acc) || 0);
    if (acc <= 200 && (!lt || now - lt[2] >= 25000) && t.length < 600) { t.push([lat, lng, now, acc]); D.put('xtr:' + p.id + ':' + d, t); }
  }
  const ng = nearGround(D, lat, lng); let reached = '';
  if (ng && !(pl && pl.rch)) { markReach(D, p, d, ng.i, now); reached = grounds(D)[ng.i].n; }
  else if (ng && pl && pl.mode === 'need' && pl.share) { pl.share = false; putPlan(D, p.id, d, pl); dropPos(D, p.id, d); reached = grounds(D)[ng.i].n; }
  return { ok: 1, reached };
}

function purge(D) {               // live positions are kept only for 3 hours
  if (D._xpg && D._xpg > Date.now() - 600000) return; D._xpg = Date.now();
  for (const r of D.sql.exec("SELECT k, v FROM g WHERE k LIKE 'xpos:%'").toArray()) { try { if (Date.now() - JSON.parse(r.v).at > 3 * 3600000) D.del(r.k); } catch (e) { D.del(r.k); } }
}
export function xride(D, fn, b) {
  purge(D);
  if (fn === 'xInfo') { const s = settings(D); return { stats: stats(D), grounds: grounds(D), ann: s.ann || '', DAYS, DATES }; }
  if (fn === 'xLogin') return login(D, b);
  const p = who(D, b.token);
  if (fn === 'xMe') return view(D, p);
  if (fn === 'xPlan') return savePlans(D, p, b);
  if (fn === 'xBoard') return board(D, p, b);
  if (fn === 'xAsk' || fn === 'xJoin') return ask(D, p, b);
  if (fn === 'xCancel') return cancelAsk(D, p, b);
  if (fn === 'xAccept') return answer(D, p, b, true);
  if (fn === 'xDecline') return answer(D, p, b, false);
  if (fn === 'xShare') return share(D, p, b);
  if (fn === 'xTicket') return ticket(D, p, b);
  if (fn === 'xLeave') return leave(D, p, b);
  if (fn === 'xDrop') return dropRider(D, p, b);
  if (fn === 'xReach') return reach(D, p, b);
  if (fn === 'xStart') return start(D, p, b, true);
  if (fn === 'xStop') return start(D, p, b, false);
  if (fn === 'xOut') { D.del('xt:' + String(b.token)); return { ok: 1 }; }
  if (fn === 'xPos') return pos(D, p, b);
  if (fn === 'xStats') return stats(D);
  throw err('Bad request.');
}

/* committee (Auction Pass admin code): announcement, ground pins, full list */
export function xrideAdmin(D, fn, b) {
  const s = settings(D);
  if (fn === 'aXAnn') { s.ann = clean(b.text, 240); s.annAt = Date.now(); D.put('xset', s); return s; }
  if (fn === 'aXGround') {
    const gi = Number(b.g); if (gi !== 0 && gi !== 1) throw err('Ground 0 or 1.');
    const lat = num(b.lat, 6, 20), lng = num(b.lng, 72, 82); if (lat == null || lng == null) throw err('Bad location.');
    s.g = s.g || [null, null]; s.g[gi] = { lat, lng }; D.put('xset', s); return s;
  }
  if (fn === 'aXRides') {
    const P = people(D), nm = (i) => (P[i] ? P[i].name : i), tm = (i) => (P[i] ? P[i].team : '');
    return { rides: rides(D).map((r) => ({ c: r.c ? r.mode : '', id: r.rid, d: r.d, tk: r.c && planOf(D, r.rid, r.d) && planOf(D, r.rid, r.d).tk ? (planOf(D, r.rid, r.d).tk.st === 'PENDING' ? (r.tkAuto === 'yes' ? 'AUTO' : 'PENDING') : planOf(D, r.rid, r.d).tk.st) : '', key: (r.c ? 'c:' + r.d + ':' + r.rid : r.d + ':' + r.did + ':' + r.rid), day: DAYS[r.d], driver: nm(r.did), dteam: tm(r.did), rider: nm(r.rid), rteam: tm(r.rid), ok: r.ok, why: r.why, flag: r.flag || '', km: r.km, marks: r.dm + r.rm, at: r.at ? new Date(r.at + 330 * 60000).toISOString().slice(11, 16) : '', g: r.g, voided: !!r.void })), stats: stats(D) };
  }
  if (fn === 'aXVoid') { const k = clean(b.key, 80), v = D.get('xvoid', {}); if (b.undo) delete v[k]; else { const r = clean(b.reason, 120); if (r.length < 4) throw err('Give a reason.'); v[k] = { r, at: Date.now() }; } D.put('xvoid', v); D._xr = null; return { ok: 1 }; }
  if (fn === 'aXTicket') { const x = D.get('xtk:' + clean(b.id, 20) + ':' + dayOf(b.d), null); if (!x) throw err('No ticket.'); return x; }
  if (fn === 'aXTkDecide') {
    const id = clean(b.id, 20), d = dayOf(b.d), pl = planOf(D, id, d); if (!pl || !pl.tk) throw err('No ticket.');
    if (b.ok) pl.tk = { st: 'APPROVED', at: pl.tk.at }; else { const r = clean(b.reason, 120); if (r.length < 4) throw err('Give a reason.'); pl.tk = { st: 'REJECTED', at: pl.tk.at, r }; }
    putPlan(D, id, d, pl); return { ok: 1 };
  }
  if (fn === 'aXReset') { const id = clean(b.id, 20); D.del('xdv:' + id); return { ok: 1 }; }
  if (fn === 'aXList') {
    const P = people(D);
    const missing = Object.keys(XSQ).filter((id) => !P[id]).map((id) => ({ id, name: XSQ[id][0], team: XSQ[id][1] }));
    return { settings: s, people: Object.keys(P).length, squad: Object.keys(XSQ).length, squadIn: Object.keys(XSQ).length - missing.length, missing, plans: allPlans(D).map((x) => Object.assign({ day: DAYS[x.d] }, pub(P[x.id]) || { id: x.id }, { ph: P[x.id] ? P[x.id].ph : '', mode: x.v.mode, g: x.v.g, time: x.v.time, from: x.v.from ? x.v.from.lb : '', seats: x.v.mode === 'car' ? x.v.seats : x.v.mode === 'bike' ? 1 : '', riders: (x.v.riders || []).length, with: x.v.with || '', reached: x.v.rch ? new Date(x.v.rch.at + 330 * 60000).toISOString().slice(11, 16) : '' })), stats: stats(D) };
  }
  throw err('Bad request.');
}
