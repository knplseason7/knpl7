/* TENVOX XRIDE · Green Traveller – KNPL-7 ride sharing for the 4 tournament days (11–14 Feb 2027), two grounds.
 * Lives inside the Auction Pass Durable Object (GoingDO) so it can use the registration lookup (mobile -> Reg ID)
 * and the committee roster. Keys: 'xt:<token>' session, 'xp:<id>:<day>' a person's plan for a day,
 * 'xpos:<id>:<day>' a driver's live position, 'xset' announcement + ground pins, 'xlim:<pin>' login tries.
 * Sign in = last 4 digits of the own mobile, then pick the own name (same as the Sponsorship Log). */
import { randomBytes } from 'node:crypto';
import { XSQ } from './xsquad.js';

const DAYS = ['Thu 11 Feb', 'Fri 12 Feb', 'Sat 13 Feb', 'Sun 14 Feb'];
const DATES = ['2027-02-11', '2027-02-12', '2027-02-13', '2027-02-14'];
const MODES = { car: 1, bike: 1, need: 1, own: 1 };
const REACH_M = 450;                       // within this distance of a ground = reached
const LIVE_MS = 4 * 60000;                 // a live position older than this is shown as "last seen"
const CO2_KG_KM = 0.12;                    // one car/bike trip saved per shared seat, per km

function err(msg) { const e = new Error(msg); e.user = true; return e; }
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n || 80);
const num = (x, a, b) => { x = Number(x); return Number.isFinite(x) && x >= a && x <= b ? Math.round(x * 1e5) / 1e5 : null; };
const hav = (a, b) => { const R = 6371000, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const rough = (x) => Math.round(x * 100) / 100;                       // ~1 km: a home is never shown exactly
const dayOf = (d) => { d = Number(d); if (!(d >= 0 && d <= 3)) throw err('Pick a day.'); return Math.floor(d); };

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
const putPlan = (D, id, d, v) => (v ? D.put('xp:' + id + ':' + d, v) : D.del('xp:' + id + ':' + d));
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
const capOf = (pl) => (pl.mode === 'bike' ? 1 : Math.max(1, Math.min(6, pl.seats || 3)));
const groundPt = (D, gi) => { const g = grounds(D)[gi]; return g && g.p ? [g.p.lat, g.p.lng] : null; };
function tripKm(D, pl) { const g = groundPt(D, pl.g); return pl.from && g ? Math.round(hav([pl.from.lat, pl.from.lng], g) * 1.3 / 100) / 10 : 0; }

/* Green points: sharing is what counts */
function points(pl) {
  if (!pl) return 0;
  let n = 0;
  if (pl.mode === 'car' || pl.mode === 'bike') n += (pl.riders || []).length ? 10 + 5 * pl.riders.length : 2;
  if (pl.mode === 'need' && pl.with) n += 5;
  if (pl.rch) n += 2;
  return n;
}

function stats(D) {
  const P = people(D), all = allPlans(D), team = {}, per = {};
  let drivers = 0, seats = 0, matched = 0, co2 = 0, reached = 0, own = 0;
  for (const x of all) {
    const pl = x.v, p = P[x.id]; if (!p) continue;
    if (pl.mode === 'car' || pl.mode === 'bike') { drivers++; seats += capOf(pl); const r = (pl.riders || []).length; matched += r; co2 += r * tripKm(D, pl) * CO2_KG_KM; }
    if (pl.mode === 'own') own++;
    if (pl.rch) reached++;
    const pt = points(pl); per[x.id] = (per[x.id] || 0) + pt;
    if (p.team) team[p.team] = (team[p.team] || 0) + pt;
  }
  const board = Object.keys(team).map((t) => ({ t, pts: team[t] })).filter((x) => x.pts > 0).sort((a, b) => b.pts - a.pts);
  const top = Object.keys(per).filter((i) => per[i] > 0).sort((a, b) => per[b] - per[a]).slice(0, 10).map((i) => Object.assign(pub(P[i]), { pts: per[i] }));
  return { drivers, seats, matched, own, reached, co2: Math.round(co2), board, top };
}

/* a person's view: plans for the 4 days, with the other side of each ride (phone shared only between linked people) */
function view(D, p) {
  const P = people(D), s = settings(D), days = [];
  for (let d = 0; d < 4; d++) {
    const pl = planOf(D, p.id, d); if (!pl) { days.push(null); continue; }
    const o = Object.assign({}, pl, { pts: points(pl), km: tripKm(D, pl) });
    if ((pl.mode === 'car' || pl.mode === 'bike') && pl.riders) o.riderList = pl.riders.map((i) => { const q = P[i], qp = planOf(D, i, d); return q ? Object.assign(pub(q), { ph: q.ph, from: qp && qp.from ? qp.from : null, rch: !!(qp && qp.rch) }) : null; }).filter(Boolean);
    if (pl.mode === 'need' && pl.with) {
      const q = P[pl.with], dp = planOf(D, pl.with, d);
      if (q && dp) { const pos = D.get('xpos:' + pl.with + ':' + d, null); o.driver = Object.assign(pub(q), { ph: q.ph, mode: dp.mode, time: dp.time, g: dp.g, lb: dp.from ? dp.from.lb : '', live: !!dp.live, rch: !!dp.rch, pos: pos && Date.now() - pos.at < 6 * 3600000 ? pos : null }); }
    }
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
  const token = randomBytes(18).toString('hex'); D.put('xt:' + token, p.id);
  return Object.assign({ token }, view(D, p));
}

function savePlan(D, p, b) {
  const d = dayOf(b.day), old = planOf(D, p.id, d);
  if (b.clear) {
    if (old) {
      if (old.with) { const dp = planOf(D, old.with, d); if (dp) { dp.riders = (dp.riders || []).filter((i) => i !== p.id); putPlan(D, old.with, d, dp); } }
      for (const i of old.riders || []) { const rp = planOf(D, i, d); if (rp) { delete rp.with; putPlan(D, i, d, rp); } }
    }
    putPlan(D, p.id, d, null); return view(D, p);
  }
  const mode = String(b.mode || ''); if (!MODES[mode]) throw err('Pick how you are coming.');
  const g = Number(b.g); if (g !== 0 && g !== 1) throw err('Pick the ground.');
  const time = /^\d{1,2}:\d{2}$/.test(String(b.time || '')) ? String(b.time) : '';
  let from = null;
  if (b.from) { const lat = num(b.from.lat, 6, 20), lng = num(b.from.lng, 72, 82); if (lat != null && lng != null) from = { lat, lng, lb: clean(b.from.lb, 70) }; }
  if ((mode === 'car' || mode === 'bike' || mode === 'need') && !from) throw err('Set where you start from.');
  const pl = { mode, g, time, from, note: clean(b.note, 120), at: Date.now() };
  if (mode === 'car') pl.seats = Math.max(1, Math.min(6, Number(b.seats) || 3));
  if (old && (old.mode === 'car' || old.mode === 'bike') && (mode === 'car' || mode === 'bike')) {
    pl.riders = (old.riders || []).slice(0, capOf(pl)); pl.live = old.live; pl.rch = old.rch;
    for (const i of (old.riders || []).slice(capOf(pl))) { const rp = planOf(D, i, d); if (rp) { delete rp.with; putPlan(D, i, d, rp); } }
  } else if (old) {
    for (const i of old.riders || []) { const rp = planOf(D, i, d); if (rp) { delete rp.with; putPlan(D, i, d, rp); } }
    if (old.with && mode === 'need') pl.with = old.with;
    else if (old.with) { const dp = planOf(D, old.with, d); if (dp) { dp.riders = (dp.riders || []).filter((i) => i !== p.id); putPlan(D, old.with, d, dp); } }
    if (old.rch) pl.rch = old.rch;
  }
  putPlan(D, p.id, d, pl);
  return view(D, p);
}

function board(D, p, b) {
  const d = dayOf(b.day), P = people(D), mine = planOf(D, p.id, d), rides = [], needs = []; let own = 0;
  for (const x of allPlans(D)) {
    if (x.d !== d || x.id === p.id) continue; const q = P[x.id], pl = x.v; if (!q) continue;
    const base = Object.assign(pub(q), { g: pl.g, time: pl.time, lb: pl.from ? pl.from.lb : '', at: pl.from ? [rough(pl.from.lat), rough(pl.from.lng)] : null, note: pl.note || '' });
    if (pl.mode === 'car' || pl.mode === 'bike') { const left = capOf(pl) - (pl.riders || []).length; rides.push(Object.assign(base, { mode: pl.mode, left, cap: capOf(pl), live: !!pl.live, rch: !!pl.rch })); }
    else if (pl.mode === 'need' && !pl.with) needs.push(base);
    else if (pl.mode === 'own') own++;
  }
  const ref = mine && mine.from ? [mine.from.lat, mine.from.lng] : null;
  if (ref) { const k = (x) => (x.at ? hav(ref, x.at) : 9e9); rides.sort((a, c) => k(a) - k(c)); needs.sort((a, c) => k(a) - k(c)); rides.forEach((x) => { x.dist = x.at ? Math.round(hav(ref, x.at)) : null; }); needs.forEach((x) => { x.dist = x.at ? Math.round(hav(ref, x.at)) : null; }); }
  return { day: d, rides, needs, own };
}

function join(D, p, b) {
  const d = dayOf(b.day), id = String(b.driver || ''), dp = planOf(D, id, d);
  if (!dp || !(dp.mode === 'car' || dp.mode === 'bike')) throw err('This ride is no longer available.');
  if (id === p.id) throw err('That is your own ride.');
  const mine = planOf(D, p.id, d);
  if (mine && (mine.riders || []).length) throw err('You have riders with you on this day. Change your plan first.');
  if (!(dp.riders || []).includes(p.id) && capOf(dp) - (dp.riders || []).length <= 0) throw err('Sorry, this ride is full now.');
  if (mine && mine.with && mine.with !== id) { const op = planOf(D, mine.with, d); if (op) { op.riders = (op.riders || []).filter((i) => i !== p.id); putPlan(D, mine.with, d, op); } }
  dp.riders = [...new Set([...(dp.riders || []), p.id])]; putPlan(D, id, d, dp);
  const from = mine && mine.from ? mine.from : (b.from && num(b.from.lat, 6, 20) != null ? { lat: num(b.from.lat, 6, 20), lng: num(b.from.lng, 72, 82), lb: clean(b.from.lb, 70) } : null);
  putPlan(D, p.id, d, { mode: 'need', g: dp.g, time: dp.time, from, with: id, note: mine ? mine.note || '' : '', at: Date.now(), rch: mine ? mine.rch : undefined });
  return view(D, p);
}
function leave(D, p, b) {
  const d = dayOf(b.day), mine = planOf(D, p.id, d);
  if (mine && mine.with) { const dp = planOf(D, mine.with, d); if (dp) { dp.riders = (dp.riders || []).filter((i) => i !== p.id); putPlan(D, mine.with, d, dp); } delete mine.with; putPlan(D, p.id, d, mine); }
  return view(D, p);
}
function dropRider(D, p, b) {
  const d = dayOf(b.day), mine = planOf(D, p.id, d), rid = String(b.rider || '');
  if (!mine || !(mine.riders || []).includes(rid)) throw err('Not in your ride.');
  mine.riders = mine.riders.filter((i) => i !== rid); putPlan(D, p.id, d, mine);
  const rp = planOf(D, rid, d); if (rp) { delete rp.with; putPlan(D, rid, d, rp); }
  return view(D, p);
}

/* reached a ground: checked against the ground pins; a driver's riders who travel with him are marked too */
function markReach(D, p, d, gi, at) {
  const pl = planOf(D, p.id, d) || { mode: 'own', g: gi, at };
  if (!pl.rch) { pl.rch = { at, g: gi }; pl.live = false; putPlan(D, p.id, d, pl); }
  if ((pl.mode === 'car' || pl.mode === 'bike')) for (const i of pl.riders || []) { const rp = planOf(D, i, d); if (rp && !rp.rch) { rp.rch = { at, g: gi, with: p.id }; putPlan(D, i, d, rp); } }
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
  if (pl && (pl.mode === 'car' || pl.mode === 'bike') && pl.live && (!last || now - last.at > 8000)) D.put('xpos:' + p.id + ':' + d, { lat, lng, at: now, acc: Math.round(Number(b.acc) || 0) });
  const ng = nearGround(D, lat, lng); let reached = '';
  if (ng && !(pl && pl.rch)) { markReach(D, p, d, ng.i, now); reached = grounds(D)[ng.i].n; }
  return { ok: 1, reached };
}

export function xride(D, fn, b) {
  if (fn === 'xInfo') { const s = settings(D); return { stats: stats(D), grounds: grounds(D), ann: s.ann || '', DAYS, DATES }; }
  if (fn === 'xLogin') return login(D, b);
  const p = who(D, b.token);
  if (fn === 'xMe') return view(D, p);
  if (fn === 'xPlan') return savePlan(D, p, b);
  if (fn === 'xBoard') return board(D, p, b);
  if (fn === 'xJoin') return join(D, p, b);
  if (fn === 'xLeave') return leave(D, p, b);
  if (fn === 'xDrop') return dropRider(D, p, b);
  if (fn === 'xReach') return reach(D, p, b);
  if (fn === 'xStart') return start(D, p, b, true);
  if (fn === 'xStop') return start(D, p, b, false);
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
  if (fn === 'aXList') {
    const P = people(D);
    const missing = Object.keys(XSQ).filter((id) => !P[id]).map((id) => ({ id, name: XSQ[id][0], team: XSQ[id][1] }));
    return { settings: s, people: Object.keys(P).length, squad: Object.keys(XSQ).length, squadIn: Object.keys(XSQ).length - missing.length, missing, plans: allPlans(D).map((x) => Object.assign({ day: DAYS[x.d] }, pub(P[x.id]) || { id: x.id }, { ph: P[x.id] ? P[x.id].ph : '', mode: x.v.mode, g: x.v.g, time: x.v.time, from: x.v.from ? x.v.from.lb : '', seats: x.v.mode === 'car' ? x.v.seats : x.v.mode === 'bike' ? 1 : '', riders: (x.v.riders || []).length, with: x.v.with || '', reached: x.v.rch ? new Date(x.v.rch.at + 330 * 60000).toISOString().slice(11, 16) : '' })), stats: stats(D) };
  }
  throw err('Bad request.');
}
