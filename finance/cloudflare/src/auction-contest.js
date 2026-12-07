/* KNPL-7 auction-day contests (no login): KNPL Legion 14, Bid Prophet, Pavilion Pick.
 * Lives inside the auction Durable Object (own SQLite tables) and only READS the auction state – bidding is never affected. */
import E from './auction-engine.js';
import DATA from './auction-data.js';

const P = E.idx(DATA);
const INIT = new Set(); DATA.teams.forEach((t) => t.init.forEach((x) => INIT.add(x.id)));
const POOL = DATA.players.filter((p) => !INIT.has(p.id)).map((p) => p.id);
const POOLSET = new Set(POOL);
const PRIZE_STEPS = { OWNER: 1, DRAFT: 1 };

export function contestInit(sql) {
  sql.exec('CREATE TABLE IF NOT EXISTS cp (mobile TEXT PRIMARY KEY, name TEXT NOT NULL, tok TEXT NOT NULL, at INTEGER NOT NULL)');
  sql.exec('CREATE TABLE IF NOT EXISTS cl (mobile TEXT PRIMARY KEY, team INTEGER NOT NULL, picks TEXT NOT NULL, at INTEGER NOT NULL)');
  sql.exec('CREATE TABLE IF NOT EXISTS cpred (mobile TEXT NOT NULL, pid TEXT NOT NULL, k TEXT NOT NULL, val INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (mobile, pid, k))');
}

const rid = () => [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, '0')).join('');
const cleanMobile = (m) => { const d = String(m || '').replace(/\D/g, '').slice(-10); return /^[6-9]\d{9}$/.test(d) ? d : ''; };
const cleanName = (n) => String(n || '').replace(/[<>&"'`\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
const mask = (m) => 'XXXXXX' + m.slice(-4);

/* Owners and drafted players may not build their OWN team's Legion 14 (they can build any other team).
 * Matched by exact name (registered name = player name) and by an admin-held mobile list (kv 'c_own': {mobile: [teamIdx,...]}). */
const normName = (n) => String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const OWNNAME = {}; DATA.teams.forEach((t, i) => t.init.forEach((x) => { const k = normName(P[x.id].n); (OWNNAME[k] = OWNNAME[k] || new Set()).add(i); }));
function ownMap(sql) { try { return JSON.parse((sql.exec("SELECT v FROM kv WHERE k = 'c_own'").toArray()[0] || {}).v || '{}') || {}; } catch (e) { return {}; } }
function ownTeams(sql, mobile, name) {
  const s = new Set(OWNNAME[normName(name)] || []); (ownMap(sql)[mobile] || []).forEach((t) => s.add(t)); return [...s].sort((a, b) => a - b);
}

function squadRules(team, picks) {
  const ids = DATA.teams[team].init.map((x) => x.id).concat(picks);
  let sr = 0, top = 0, rs = 0;
  ids.forEach((id) => { const p = P[id]; sr += p.s; const g = E.CAT[p.c].g; if (g === 'R') rs++; else top++; });
  return { n: ids.length, sr, top, rs };
}

/* Legion 14 is separate from the auction: entries stay open until 8:00 AM IST on 12 Dec 2026 (practice room: always open),
 * so mock auctions in the main room never close it. */
function legionOpen(self) {
  const o = (self.sql.exec("SELECT v FROM kv WHERE k = 'c_legion'").toArray()[0] || {}).v;   // admin override: 'open' | 'closed' | none = automatic
  if (o === 'closed') return false; if (o === 'open') return true;
  return self.practice || Date.now() < E.LIVE_FROM;
}
/* Only the real auction counts: the room must be switched to LIVE (RESET FOR LIVE) – mock sales never score */
function counts(self) { return self.practice || !!self.st.real; }

/* a player can be predicted while on the block and before the first bid */
function liveWindow(self) {
  const s = self.st;
  if (!counts(self)) return null;
  if (!s.cur || !(s.phase === 'presented' || (s.phase === 'bidding' && s.cur.bid == null))) return null;
  return s.cur.pid;
}

function results(self) {
  const out = {};
  if (!counts(self)) return out;
  for (const r of self.st.results) { if (r.r === 'sold') out[r.pid] = { team: r.team, amt: r.amt, unsold: false }; }
  for (const pid of Object.keys(self.st.sold)) { const x = self.st.sold[pid]; if (!PRIZE_STEPS[x.step] && !out[pid]) out[pid] = { team: x.team, amt: x.amt }; }
  return out;
}

function bidPts(pred, amt, base) {
  if (pred === amt) return 10;
  const step = Math.max(100, amt * 0.05);
  if (Math.abs(pred - amt) <= step) return 6;
  if (Math.abs(pred - amt) <= amt * 0.10) return 3;
  return 0;
}

function board(self) {
  const sql = self.sql, R = results(self);
  const people = {}; for (const r of sql.exec('SELECT mobile, name, at FROM cp').toArray()) people[r.mobile] = { name: r.name, m: r.mobile, at: r.at, bid: 0, bidExact: 0, bidN: 0, team: 0, teamN: 0, legion: null };
  for (const r of sql.exec('SELECT mobile, pid, k, val, at FROM cpred').toArray()) {
    const p = people[r.mobile]; if (!p) continue; const res = R[r.pid]; if (!res) continue;
    if (r.k === 'bid') { const pts = bidPts(r.val, res.amt); p.bid += pts; p.bidN++; if (pts === 10) p.bidExact++; }
    else if (r.k === 'team') { p.teamN++; if (r.val === res.team) p.team += 5; }
  }
  const legion = [];
  for (const r of sql.exec('SELECT mobile, team, picks, at FROM cl').toArray()) {
    const picks = JSON.parse(r.picks), p = people[r.mobile]; if (!p) continue;
    const hit = picks.filter((id) => R[id] && R[id].team === r.team).length;
    const done = picks.filter((id) => R[id] || self.st.status[id] === 'unsold').length;
    p.legion = { team: r.team, hit, done, at: r.at, picks };
    legion.push({ m: r.mobile, name: p.name, team: r.team, hit, done, at: r.at });
  }
  legion.sort((a, b) => b.hit - a.hit || a.at - b.at);
  const list = Object.values(people);
  const bid = list.filter((p) => p.bidN).sort((a, b) => b.bid - a.bid || b.bidExact - a.bidExact || a.at - b.at);
  const team = list.filter((p) => p.teamN).sort((a, b) => b.team - a.team || a.at - b.at);
  const comb = list.filter((p) => p.bidN || p.teamN).map((p) => ({ m: p.m, name: p.name, pts: p.bid + p.team, exact: p.bidExact, at: p.at })).sort((a, b) => b.pts - a.pts || b.exact - a.exact || a.at - b.at);
  return { legion, bid, team, comb, people: list.length, all: list };
}
const pubRow = (r) => ({ name: r.name, m: mask(r.m), team: r.team, hit: r.hit, done: r.done, bid: r.bid, bidExact: r.bidExact, pts: r.pts, exact: r.exact });

export async function contestRoute(self, path, req, ok, sha, HASHADMIN) {
  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
  const sql = self.sql;
  const who = () => { const m = cleanMobile(body.mobile || new URL(req.url).searchParams.get('m')); const tok = String(body.tok || new URL(req.url).searchParams.get('tok') || '');
    if (!m) return null; const r = sql.exec('SELECT name, tok FROM cp WHERE mobile = ?', m).toArray()[0]; return r && r.tok === tok ? { m, name: r.name } : null; };
  const J = (o, st) => ok(o, st);

  if (path === '/c/join') {
    const m = cleanMobile(body.mobile), name = cleanName(body.name);
    if (!m) return J({ ok: false, error: 'Please enter a valid 10-digit mobile number.' }, 400);
    if (name.length < 2) return J({ ok: false, error: 'Please enter your name.' }, 400);
    const ex = sql.exec('SELECT name, tok FROM cp WHERE mobile = ?', m).toArray()[0];
    if (ex) return J({ ok: true, name: ex.name, mobile: m, tok: ex.tok, again: true });
    const tok = rid(); sql.exec('INSERT INTO cp (mobile, name, tok, at) VALUES (?, ?, ?, ?)', m, name, tok, Date.now());
    return J({ ok: true, name, mobile: m, tok });
  }
  if (path === '/c/info') {                                   // pool + team start lists + rules, for the picker
    return J({ ok: true, pool: POOL, open: legionOpen(self), cap: 560 });
  }
  if (path === '/c/me') {
    const u = who(); if (!u) return J({ ok: false, error: 'Please join again.', rejoin: true }, 401);
    const lg = sql.exec('SELECT team, picks, at FROM cl WHERE mobile = ?', u.m).toArray()[0];
    const preds = sql.exec('SELECT pid, k, val FROM cpred WHERE mobile = ?', u.m).toArray();
    const b = board(self), me = {
      bid: (b.bid.find((x) => x.m === u.m) || {}).bid || 0, team: (b.team.find((x) => x.m === u.m) || {}).team || 0,
      rankBid: b.bid.findIndex((x) => x.m === u.m) + 1, rankTeam: b.team.findIndex((x) => x.m === u.m) + 1, rankComb: b.comb.findIndex((x) => x.m === u.m) + 1,
    };
    let legion = null;
    if (lg) { const picks = JSON.parse(lg.picks), row = b.legion.find((x) => x.m === u.m); legion = { team: lg.team, picks, hit: row ? row.hit : 0, done: row ? row.done : 0, rank: b.legion.findIndex((x) => x.m === u.m) + 1, of: b.legion.length }; }
    return J({ ok: true, name: u.name, blocked: ownTeams(sql, u.m, u.name), legion, preds, me, open: legionOpen(self), live: liveWindow(self), practice: self.practice });
  }
  if (path === '/c/legion' && req.method === 'POST') {
    const u = who(); if (!u) return J({ ok: false, error: 'Please join again.', rejoin: true }, 401);
    if (!legionOpen(self)) return J({ ok: false, error: 'Legion 14 entries are closed (they closed at 8:00 AM on auction day).' }, 403);
    if (sql.exec('SELECT 1 FROM cl WHERE mobile = ?', u.m).toArray().length) return J({ ok: false, error: 'You have already submitted your Legion 14. It cannot be changed.' }, 409);
    const team = Number(body.team), picks = Array.isArray(body.picks) ? body.picks.map(String) : [];
    if (!(team >= 0 && team < DATA.teams.length)) return J({ ok: false, error: 'Pick a team.' }, 400);
    if (picks.length !== 11 || new Set(picks).size !== 11 || !picks.every((id) => POOLSET.has(id))) return J({ ok: false, error: 'Pick exactly 11 different auction-pool players.' }, 400);
    if (ownTeams(sql, u.m, u.name).includes(team)) return J({ ok: false, error: 'Owners and drafted players cannot build their own team. Please choose another team.' }, 403);
    const r = squadRules(team, picks);
    if (r.sr > 560) return J({ ok: false, error: 'Skill Rating ' + r.sr + ' is above the cap of 560.' }, 400);
    if (r.top > 6) return J({ ok: false, error: 'Maximum 6 Conqueror + Dominator (you have ' + r.top + ').' }, 400);
    if (r.rs < 8) return J({ ok: false, error: 'At least 8 Rising Star players needed (you have ' + r.rs + ').' }, 400);
    sql.exec('INSERT INTO cl (mobile, team, picks, at) VALUES (?, ?, ?, ?)', u.m, team, JSON.stringify(picks), Date.now());
    return J({ ok: true, sr: r.sr });
  }
  if (path === '/c/pred' && req.method === 'POST') {
    const u = who(); if (!u) return J({ ok: false, error: 'Please join again.', rejoin: true }, 401);
    const lw = liveWindow(self), pid = String(body.pid || '');
    if (!lw || lw !== pid) return J({ ok: false, error: 'Predictions for this player are closed.' }, 403);
    const out = {};
    if (body.bid != null) {
      const v = Math.round(Number(body.bid)), pl = P[pid], base = self.st.cur.open;
      if (!(v >= base && v <= 100000)) return J({ ok: false, error: 'Bid prediction must be at least the opening bid ' + base + '.' }, 400);
      sql.exec('INSERT OR REPLACE INTO cpred (mobile, pid, k, val, at) VALUES (?, ?, ?, ?, ?)', u.m, pid, 'bid', v, Date.now()); out.bid = v;
    }
    if (body.team != null) {
      const t = Number(body.team); if (!(t >= 0 && t < DATA.teams.length)) return J({ ok: false, error: 'Pick a team.' }, 400);
      sql.exec('INSERT OR REPLACE INTO cpred (mobile, pid, k, val, at) VALUES (?, ?, ?, ?, ?)', u.m, pid, 'team', t, Date.now()); out.team = t;
    }
    return J({ ok: true, saved: out });
  }
  if (path === '/c/board') {
    const b = board(self);
    return J({ ok: true, people: b.people, legion: b.legion.slice(0, 20).map(pubRow), bid: b.bid.slice(0, 20).map(pubRow), team: b.team.slice(0, 20).map(pubRow), comb: b.comb.slice(0, 20).map(pubRow) });
  }
  if ((path === '/c/admin' || path === '/c/ctl') && req.method === 'POST') {   // full numbers + controls, admin code only
    if (!self.practice && (await sha(body.code)) !== HASHADMIN) return J({ ok: false, error: 'Wrong admin code.' }, 403);
    if (path === '/c/ctl') {
      if (body.legion === 'open' || body.legion === 'closed') sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES ('c_legion', ?)", body.legion);
      if (body.legion === 'auto') sql.exec("DELETE FROM kv WHERE k = 'c_legion'");
      if (typeof body.own === 'string') {   // lines: "9876543210 DOC" (mobile + team code); replaces the list
        const m = {}; body.own.split(/\n/).forEach((ln) => { const mm = cleanMobile(ln.split(/[\s,;]+/)[0]), c = (ln.split(/[\s,;]+/)[1] || '').toUpperCase(), ti = DATA.teams.findIndex((t) => t.c === c); if (mm && ti >= 0) (m[mm] = m[mm] || []).push(ti); });
        sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES ('c_own', ?)", JSON.stringify(m));
      }
      if (body.del) { const m = cleanMobile(body.del); sql.exec('DELETE FROM cpred WHERE mobile = ?', m); sql.exec('DELETE FROM cl WHERE mobile = ?', m); sql.exec('DELETE FROM cp WHERE mobile = ?', m); }
    }
    const b = board(self), o = (sql.exec("SELECT v FROM kv WHERE k = 'c_legion'").toArray()[0] || {}).v || 'auto';
    return J({ ok: true, people: b.people, legion: b.legion, bid: b.bid, team: b.team, comb: b.comb, all: b.all, legionOpen: legionOpen(self), legionMode: o, ownList: Object.fromEntries(Object.entries(ownMap(sql)).map(([m, a]) => [m, a.map((t) => DATA.teams[t].c)])), counting: counts(self), now: Date.now(), closeAt: E.LIVE_FROM, practice: self.practice });
  }
  return J({ ok: false, error: 'Unknown contest request.' }, 404);
}
