/* KNPL-7 Mega Auction room – one Durable Object ("knpl7") holds the live auction.
 * Every bid arrives here and is handled one at a time, so 16 teams pressing Bid Up together can never double-sell.
 * The rules are auction/engine.js (copied to auction-engine.js); the timer is a Durable Object alarm (server clock).
 * Sockets use the hibernation API: idle sockets cost nothing, and the room survives restarts because state is saved
 * to SQLite after every change. */
import { DurableObject } from 'cloudflare:workers';
import E from './auction-engine.js';
import DATA from './auction-data.js';
import HASH from './auction-hash.js';
import { sponsorRoute } from './sponsors.js';
import { contestInit, contestRoute } from './auction-contest.js';
/* KNPL-7 Mega Auction is complete (12 Dec 2026): team logins and every team action are refused in the live room. Auctioneer access is unchanged. */
const TEAM_LOCKED = true;

const P = E.idx(DATA);
const ORIGIN_OK = /^https:\/\/knplseason7\.github\.io$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

function hdr(req) {
  const o = req.headers.get('Origin') || '';
  return { 'Access-Control-Allow-Origin': ORIGIN_OK.test(o) ? o : '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8' };
}
async function sha(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s || '').trim().toUpperCase()));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

const PATCH = new Set(['status', 'sold']);   // maps keyed by player: sent as changed entries only
const HEAVY = new Set(['status', 'sold', 'teams', 'next', 'pools', 'mode', 'moved', 'coc', 'cocAck', 'breq', 'results', 'online', 'rel']);   // sent only when changed
export class AuctionDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS log (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, who TEXT, ev TEXT NOT NULL)');
    contestInit(this.sql);
    const row = this.sql.exec("SELECT v FROM kv WHERE k = 'state'").toArray()[0];
    this.st = row ? JSON.parse(row.v) : E.init(DATA);
    this.live = {};   // team index -> {rtt, at, attn}
    const sp = this.sql.exec("SELECT v FROM kv WHERE k = 'spons'").toArray()[0]; this.spons = sp ? JSON.parse(sp.v) : { v: 0, spots: {} };
    this.practice = (this.sql.exec("SELECT v FROM kv WHERE k = 'room'").toArray()[0] || {}).v === 'practice';
    const nh = this.sql.exec("SELECT v FROM kv WHERE k = 'net'").toArray()[0]; this.net = nh ? JSON.parse(nh.v) : { last: {}, hist: [] };   // saved network checks of team devices
    this.views = Number((this.sql.exec("SELECT v FROM kv WHERE k = 'views'").toArray()[0] || {}).v || 0);   // total page opens since the last reset
  }

  save() { this.sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES ('state', ?)", JSON.stringify(this.st)); this.trail(); }
  /* bid time log: one row per called player (pid + call time), server clock in ms; kept for the auctioneer only */
  trail() { const c = this.st && this.st.cur; if (!c || !c.pid || !Array.isArray(c.hist)) return; const k = 'b:' + c.pid + ':' + (c.at || 0); this.tr = this.tr || {}; const v = JSON.stringify(c.hist.map(h => [h.t, h.a, h.at])); if (this.tr[k] === v || (!c.hist.length && this.tr[k] == null)) return; this.tr[k] = v; this.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', k, v); const msg = JSON.stringify({ t: 'bidlog', k, h: JSON.parse(v) }); for (const w of this.sockets('admin')) { try { w.send(msg); } catch (e) {} } }
  bidlogs() { const o = {}; for (const r of this.sql.exec("SELECT k, v FROM kv WHERE k LIKE 'b:%'").toArray()) { try { o[r.k] = JSON.parse(r.v); } catch (e) {} } return o; }
  log(who, ev) { this.sql.exec('INSERT INTO log (at, who, ev) VALUES (?, ?, ?)', Date.now(), who, JSON.stringify(ev)); }

  pub(admin) {
    const s = this.st;
    const nocash = (o) => { if (!o || o.cash == null) return o; const c = Object.assign({}, o); delete c.cash; c.viaCash = true; return c; };   // sealed cash amounts stay in the export only
    return { t: 'state', done: s.done || null, cash: s.cash ? E.cashPublic(s.cash) : null, practice: this.practice, now: Date.now(), v: s.v, phase: s.phase, step: s.step, mode: s.mode, cur: s.cur, status: s.status, sold: Object.fromEntries(Object.entries(s.sold).map(([k, o]) => [k, nocash(o)])), teams: s.teams, ties: s.ties, rel: Object.fromEntries(Object.entries(s.rel || {}).map(([k, o]) => [k, { from: o.from, why: o.why, amt: o.amt, at: o.at }])), r2done: !!s.r2done, coc: s.coc || {}, cocAck: s.cocAck || {}, poster: s.poster || null, real: !!s.real, realAt: s.realAt || null, ask: !!s.ask, mockOk: !!s.mockOk, breq: s.breq || {}, sv: this.spons ? this.spons.v : 0,
      last: nocash(s.last) || null, msg: s.msg || '', pools: Object.fromEntries(Object.entries(s.pools).map(([k, a]) => [k, a.length])), next: E.curPool(s).slice(0, 8), moved: s.moved || {},
      results: s.results.slice(-12).map(nocash), online: this.onlineMap(), viewers: this.viewers(), views: this.views || 0, bs: this.bseq || 0 };
  }
  /* real room: team code hash; practice room: the team's short code (e.g. MAM) is enough */
  teamOf(code, h) {
    if (this.practice) { const c = String(code || '').trim().toUpperCase().split('-')[0]; return DATA.teams.findIndex((t) => t.c === c); }
    return HASH.teams.indexOf(h);
  }
  /* safety net for 12 Dec: from 8:10 AM a bid in DEMO mode is held until the auctioneer says LIVE or mock */
  askGuard(now) {
    const s = this.st;
    if (this.practice || s.real || s.mockOk || now < E.LIVE_FROM + 10 * 60000) return false;
    if (!s.ask) { s.ask = true; s.v++; this.save(); this.log('system', { ask: 'live-or-mock' }); this.broadcast(); }
    return true;
  }
  sockets(role) { return this.ctx.getWebSockets().filter((w) => { const a = w.deserializeAttachment() || {}; return !role || a.role === role; }); }
  viewers() { return this.ctx.getWebSockets().length; }
  onlineMap() {
    const m = {};
    for (const w of this.sockets('team')) { const a = w.deserializeAttachment(); const l = this.live[a.team] || {}; m[a.team] = { rtt: l.rtt || null, attn: !!l.attn, why: l.attn ? (l.why || '') : '', at: l.attn ? (l.at || 0) : 0 }; }
    return m;
  }
  /* Team phones and viewers get only what changed since the last update (the big player lists change only on SOLD / UNSOLD).
     Each update carries bs (this update) and pb (the one before); a page that missed one fetches the full state. Auctioneer screens always get the full state. */
  broadcast(extra) {
    const full = Object.assign(this.pub(), extra || {});
    const pb = this.bseq || 0; this.bseq = pb + 1; full.bs = this.bseq;
    const prev = this.lastSec, sec = {}, delta = { d: 1, pb };
    const pobj = this.lastObj || {}, obj = {};
    for (const k of Object.keys(full)) {
      if (!HEAVY.has(k)) { delta[k] = full[k]; continue; }
      const js = JSON.stringify(full[k]); sec[k] = js; obj[k] = full[k];
      if (prev && prev[k] === js) continue;
      if (PATCH.has(k) && prev && pobj[k] && full[k] && typeof full[k] === 'object') {   // big player maps: only the entries that changed
        const set = {}, del = [], a0 = pobj[k], a1 = full[k];
        for (const id of Object.keys(a1)) if (JSON.stringify(a1[id]) !== JSON.stringify(a0[id])) set[id] = a1[id];
        for (const id of Object.keys(a0)) if (!(id in a1)) del.push(id);
        delta[k + '~'] = { set, del };
      } else delta[k] = full[k];
    }
    this.lastSec = sec; this.lastObj = JSON.parse(JSON.stringify(obj));
    const msgF = JSON.stringify(full), msgD = prev ? JSON.stringify(delta) : msgF;   // first update after a restart: everyone gets the full state
    const adm = msgF;   // sealed cash offers: nobody sees the amounts, the auctioneer included
    for (const w of this.ctx.getWebSockets()) { try { const a = w.deserializeAttachment() || {}; w.send(a.role === 'admin' ? adm : a.dz ? msgD : msgF); /* older pages still get the full state */ } catch (e) {} }
  }
  async armTimer() {
    const c = this.st.cur;
    if (this.st.cash && this.st.cash.stage === 'open') await this.ctx.storage.setAlarm(this.st.cash.deadline + 3500);   // the system closes the sealed cash bid window
    else if (this.st.cash && this.st.cash.stage === 'lot' && this.st.cash.spin) await this.ctx.storage.setAlarm(this.st.cash.spin.at + this.st.cash.spin.ms + 150);   // the wheel stops → the player is given
    else if (this.st.phase === 'bidding' && c && c.deadline) await this.ctx.storage.setAlarm(c.deadline);
    else await this.ctx.storage.deleteAlarm();
  }
  /* closes the sealed cash bid window when every tied team has sent its offer, or at time up → the auctioneer reviews */
  cashCheck(now) {
    if (!this.st.cash) return null;
    const r = E.cashAuto(this.st, P, now);
    if (!r.ok) return null;
    this.log('cashauto', { review: true, done: Object.keys(this.st.cash.offers).length });
    return { cashreview: 1 };
  }
  async alarm() {
    if (this.st.cash && this.st.cash.stage === 'lot') { const r = E.cashSpinDone(this.st, P, Date.now()); if (r.ok) { this.log('lot', { team: this.st.last.team }); this.save(); this.broadcast({ fx: { sold: this.st.last } }); } else await this.armTimer(); return; }
    if (this.st.cash) { const fx = this.cashCheck(Date.now()); if (fx) { this.save(); this.broadcast({ fx }); } if (this.st.cash && this.st.cash.stage === 'open') await this.armTimer(); return; }
    if (E.timeUp(this.st, Date.now() + 30)) { this.log('timer', { phase: 'going', pid: this.st.cur.pid }); this.save(); this.broadcast(); }
    else if (this.st.phase === 'bidding') await this.armTimer();
  }

  async fetch(req) {
    const url = new URL(req.url), path = url.pathname.replace(/^\/auction/, '').replace(/\/+$/, '') || '/';
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: hdr(req) });
    if (req.headers.get('X-Room') === 'practice' && !this.practice) { this.practice = true; this.sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES ('room', 'practice')"); }
    if (req.headers.get('Upgrade') === 'websocket') {
      const pair = new WebSocketPair();
      this.ctx.acceptWebSocket(pair[1]);
      pair[1].serializeAttachment({ role: 'view', dz: /[?&]d=1/.test(req.url) });   // dz: this page understands change-only updates
      if (!/[?&]re=1/.test(req.url)) { this.views = (this.views || 0) + 1; this.sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES ('views', ?)", String(this.views)); }   // reconnects (?re=1) are not new views
      pair[1].send(JSON.stringify(this.pub()));
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    if (path.startsWith('/c/')) return contestRoute(this, path, req, (o, st) => new Response(JSON.stringify(o), { status: st || 200, headers: hdr(req) }), sha, HASH.desk);
    if (path.startsWith('/sp/')) return sponsorRoute(this, path, req, (o, st) => new Response(JSON.stringify(o), { status: st || 200, headers: Object.assign(hdr(req), path === '/sp/get' ? { 'Cache-Control': 'public, max-age=30' } : {}) }), sha, HASH.desk);
    if (path === '/xc') {                                         // squad cross-check page (one committee member, link token)
      const tok = req.method === 'POST' ? null : url.searchParams.get('t'); let b = null;
      if (req.method === 'POST') b = await req.json().catch(() => ({}));
      if ((await sha(b ? b.t : tok)) !== '4b5b66df1803aa37a140759fc04255473b2de54ec945f7c60b5ee9172824cce7') return new Response(JSON.stringify({ ok: false, error: 'This link is not valid.' }), { status: 403, headers: hdr(req) });
      if (b && b.data) { const v = JSON.stringify({ at: Date.now(), by: String(b.by || '').slice(0, 60), data: b.data }); if (v.length > 200000) return new Response(JSON.stringify({ ok: false, error: 'Too large.' }), { status: 413, headers: hdr(req) }); this.sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES ('xc', ?)", v); return new Response(JSON.stringify({ ok: true, at: Date.now() }), { headers: hdr(req) }); }
      const row = this.sql.exec("SELECT v FROM kv WHERE k = 'xc'").toArray()[0];
      return new Response(JSON.stringify({ ok: true, saved: row ? JSON.parse(row.v) : null }), { headers: hdr(req) });
    }
    if (path === '/ping') return new Response(JSON.stringify({ ok: true, now: Date.now() }), { headers: hdr(req) });
    if (path === '/launch' || path === '/launch/set') {          // KNPL launch control: tournament link + TENVOX relay + live/demo switch per app
      const DEF = { tournament: { url: '', id: '', slug: '' }, relay: { feed: 'https://raw.githubusercontent.com/sobhapremierleague2020-prog/tenvox-live/data/data/', page: 'https://sobhapremierleague2020-prog.github.io/tenvox-live/' }, apps: { fixture: { live: false, at: 0 }, dreamxi: { live: false, at: 0 }, flexcard: { live: false, at: 0 }, podium: { live: false, at: 0 }, food: { live: false, at: 0 }, thumbs: { live: false, at: 0 }, xview: { live: false, at: 0 } }, asst: { open: 0, close: 0 }, v: 0, updated: 0 };
      const row = this.sql.exec("SELECT v FROM kv WHERE k = 'launch'").toArray()[0], saved = row ? JSON.parse(row.v) : null, cur = saved ? Object.assign({}, DEF, saved, { apps: Object.assign({}, DEF.apps, saved.apps || {}) }) : DEF;   // apps added later get their own switch
      if (path === '/launch') return new Response(JSON.stringify({ ok: true, cfg: cur }), { headers: Object.assign(hdr(req), { 'Cache-Control': 'public, max-age=20' }) });
      if (req.method !== 'POST') return new Response(JSON.stringify({ ok: false, error: 'POST only.' }), { status: 405, headers: hdr(req) });
      const b = await req.json().catch(() => ({}));
      if (!this.practice && (await sha(b.code)) !== HASH.desk) return new Response(JSON.stringify({ ok: false, error: 'Wrong admin code.' }), { status: 403, headers: hdr(req) });
      const bad = (m) => new Response(JSON.stringify({ ok: false, error: m }), { status: 400, headers: hdr(req) });
      const n = JSON.parse(JSON.stringify(cur));
      if (b.tournamentUrl != null) {
        const u = String(b.tournamentUrl).trim();
        if (u === '') n.tournament = { url: '', id: '', slug: '' };
        else { const m = u.match(/^https:\/\/(?:www\.)?cricheroes\.com\/tournament\/(\d+)\/([A-Za-z0-9-]+)/); if (!m) return bad('Tournament link must look like https://cricheroes.com/tournament/<id>/<name>'); n.tournament = { url: 'https://cricheroes.com/tournament/' + m[1] + '/' + m[2], id: m[1], slug: m[2] }; }
      }
      if (b.relayFeed != null) { const f = String(b.relayFeed).trim(); if (!/^https:\/\/[^\s]+\/$/.test(f)) return bad('Relay feed must be an https address ending with /'); n.relay.feed = f; }
      if (b.relayPage != null) { const f = String(b.relayPage).trim(); if (f && !/^https:\/\/[^\s]+$/.test(f)) return bad('Relay page must be an https address.'); n.relay.page = f; }
      if (b.app && n.apps[b.app] && typeof b.live === 'boolean') {
        if (b.live && !n.tournament.id) return bad('Add the CricHeroes tournament link before launching.');
        n.apps[b.app] = { live: b.live, at: b.live ? Date.now() : 0 };
      }
      if (b.asstOpen !== undefined || b.asstClose !== undefined) {   // Auction Assistant request window on the Team Desk (0 = no limit)
        n.asst = Object.assign({ open: 0, close: 0 }, n.asst || {});
        if (b.asstOpen !== undefined) n.asst.open = Math.max(0, Number(b.asstOpen) || 0);
        if (b.asstClose !== undefined) n.asst.close = Math.max(0, Number(b.asstClose) || 0);
        if (n.asst.open && n.asst.close && n.asst.close <= n.asst.open) return bad('Closing time must be after the opening time.');
      }
      n.v = (cur.v || 0) + 1; n.updated = Date.now();
      this.sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES ('launch', ?)", JSON.stringify(n)); this.log('admin', { launch: n });
      return new Response(JSON.stringify({ ok: true, cfg: n }), { headers: hdr(req) });
    }
    if (path === '/links' || path === '/links/set') {           // KNPL-7 All Links: which page shows on the Public / Committee / Admin links pages
      const row = this.sql.exec("SELECT v FROM kv WHERE k = 'links'").toArray()[0], cur = row ? JSON.parse(row.v) : { marks: null, v: 0, updated: 0 };
      if (path === '/links') return new Response(JSON.stringify({ ok: true, cfg: cur }), { headers: Object.assign(hdr(req), { 'Cache-Control': 'public, max-age=15' }) });
      if (req.method !== 'POST') return new Response(JSON.stringify({ ok: false, error: 'POST only.' }), { status: 405, headers: hdr(req) });
      const b = await req.json().catch(() => ({}));
      if ((await sha(b.code)) !== HASH.desk) return new Response(JSON.stringify({ ok: false, error: 'Wrong admin code.' }), { status: 403, headers: hdr(req) });
      const m = {}, src = b.marks && typeof b.marks === 'object' ? b.marks : {};
      for (const k of Object.keys(src).slice(0, 300)) { if (!/^[a-z0-9-]{1,40}$/.test(k)) continue; const g = (Array.isArray(src[k]) ? src[k] : []).filter((x) => x === 'pub' || x === 'com' || x === 'adm'); m[k] = Array.from(new Set(g)); }
      const n = { marks: b.reset ? null : m, v: (cur.v || 0) + 1, updated: Date.now() };
      this.sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES ('links', ?)", JSON.stringify(n)); this.log('admin', { links: n.v });
      return new Response(JSON.stringify({ ok: true, cfg: n }), { headers: hdr(req) });
    }
    if (path === '/spons') return new Response(JSON.stringify(this.spons), { headers: Object.assign(hdr(req), { 'Cache-Control': 'public, max-age=30' }) });
    if (path === '/state') return new Response(JSON.stringify(this.pub()), { headers: hdr(req) });
    if (path === '/export' && req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      if (!this.practice && (await sha(b.code)) !== HASH.admin) return new Response(JSON.stringify({ ok: false, error: 'Wrong admin code.' }), { status: 403, headers: hdr(req) });
      const log = this.sql.exec('SELECT id, at, who, ev FROM log ORDER BY id').toArray();
      return new Response(JSON.stringify({ ok: true, state: this.st, log, bids: this.bidlogs() }), { headers: hdr(req) });
    }
    if (path === '/act' && req.method === 'POST') {                  // fallback when a network blocks WebSockets
      const b = await req.json().catch(() => ({})), h = await sha(b.code);
      let a = null;
      if (b.role === 'admin' && (h === HASH.admin || this.practice)) a = { role: 'admin' };
      if (b.role === 'team' && TEAM_LOCKED && !this.practice) return new Response(JSON.stringify({ ok: false, error: 'Team bidding is closed – the KNPL-7 Mega Auction is complete.' }), { status: 403, headers: hdr(req) });
      if (b.role === 'team') { const t = this.teamOf(b.code, h); if (t >= 0) a = { role: 'team', team: t }; }
      if (!a) return new Response(JSON.stringify({ ok: false, error: 'Wrong code.' }), { status: 403, headers: hdr(req) });
      if (!b.m) return new Response(JSON.stringify({ ok: true, auth: a, state: this.pub(a.role === 'admin') }), { headers: hdr(req) });
      const out = await this.act(a, b.m, Date.now());
      return new Response(JSON.stringify({ ok: true, auth: a, out, state: this.pub(a.role === 'admin') }), { headers: hdr(req) });
    }
    return new Response(JSON.stringify({ ok: true, service: 'KNPL-7 Mega Auction room', v: this.st.v }), { headers: hdr(req) });
  }

  async webSocketMessage(ws, raw) {
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    const a = ws.deserializeAttachment() || { role: 'view' };
    const now = Date.now();
    const say = (o) => { try { ws.send(JSON.stringify(o)); } catch (e) {} };

    if (m.t === 'ping') {
      const o = { t: 'pong', c: m.c, now, v: this.st.v };   // v: a page that missed a change notices and fetches it
      if (a.role === 'admin') { o.seen = {}; for (const w of this.sockets('team')) { const b = w.deserializeAttachment() || {}; const l = this.live[b.team] || {}; o.seen[b.team] = l.at ? now - l.at : null; } }   // how long since each team phone last answered
      say(o);
      if (a.role === 'team') { const l = this.live[a.team] = this.live[a.team] || {}; l.rtt = m.rtt || null; l.at = now; }
      return;
    }
    if (m.t === 'hello') {
      const h = await sha(m.code);
      if (m.role === 'admin') {
        if (h !== HASH.admin && !this.practice) return say({ t: 'auth', ok: false, error: 'Wrong admin code.' });
        ws.serializeAttachment({ role: 'admin', dz: a.dz }); say({ t: 'auth', ok: true, role: 'admin' }); say({ t: 'netsaved', net: this.net }); say({ t: 'bidlogs', all: this.bidlogs() }); return say(this.pub(true));
      }
      if (m.role === 'team' && TEAM_LOCKED && !this.practice) return say({ t: 'auth', ok: false, error: 'Team bidding is closed – the KNPL-7 Mega Auction is complete.' });
      if (m.role === 'team') {
        const t = this.teamOf(m.code, h);
        if (t < 0) return say({ t: 'auth', ok: false, error: this.practice ? 'Practice room: type your team short code, e.g. MAM.' : 'Wrong team code.' });
        for (const w of this.sockets('team')) {           // one login per team: the new device takes over
          const b = w.deserializeAttachment();
          if (b.team === t && w !== ws) { try { w.send(JSON.stringify({ t: 'kicked', error: 'Your team logged in on another device.' })); w.close(4000, 'replaced'); } catch (e) {} }
        }
        ws.serializeAttachment({ role: 'team', team: t, dz: a.dz }); this.log('team' + t, { login: true });
        say({ t: 'auth', ok: true, role: 'team', team: t }); this.broadcast(); return;
      }
      return;
    }

    const out = await this.act(a, m, now);
    for (const o of out) say(o);
  }

  /* Team / admin actions; returns the messages for the sender. Used by WebSockets and by the HTTP fallback. */
  async act(a, m, now) {
    const out = [], say = (o) => out.push(o);
    if (a.role === 'team' && TEAM_LOCKED && !this.practice) { say({ t: 'nack', k: m.t, error: 'Team bidding is closed – the KNPL-7 Mega Auction is complete.' }); return out; }
    if (a.role === 'team') {
      let r;
      if (m.t === 'bid' && this.askGuard(now)) { say({ t: 'nack', k: 'bid', error: 'Please wait – the auctioneer is confirming LIVE or mock.' }); return out; }
      if (m.t === 'bid') r = E.bid(this.st, P, a.team, Number(m.amt), now);
      else if (m.t === 'tie') r = E.claimTie(this.st, P, a.team);
      else if (m.t === 'cash') r = E.cashOffer(this.st, a.team, m.amt, now, false);
      else if (m.t === 'cashwd') r = E.cashWithdraw(this.st, P, a.team, now, false);   // the team withdraws from the cash bid on its phone
      else if (m.t === 'bonusreq') {                    // team asks for the one-time +25 bonus – the auctioneer decides
        const tm = this.st.teams[a.team];
        if (tm.bonus) { say({ t: 'nack', k: 'bonusreq', error: 'Your +25 bonus is already used.' }); return out; }
        if (E.afterR2(this.st)) { say({ t: 'nack', k: 'bonusreq', error: 'The +25 bonus can be used only till the end of the 2nd rounds.' }); return out; }
        this.st.breq = this.st.breq || {}; if (!this.st.breq[a.team]) { this.st.breq[a.team] = now; this.st.v++; this.save(); this.log('team' + a.team, { bonusreq: true }); this.broadcast({ fx: { breq: a.team } }); }
        say({ t: 'ack', k: 'bonusreq' }); return out;
      }
      else if (m.t === 'attn') { const l = this.live[a.team] = this.live[a.team] || {}; l.attn = !!m.on; l.why = m.on ? String(m.why || '').slice(0, 160) : ''; l.at = m.on ? now : 0; this.log('team' + a.team, { attn: !!m.on, why: l.why }); this.broadcast(); return out; }
      else if (m.t === 'here') { const msg = JSON.stringify({ t: 'here', team: a.team, id: Number(m.id) || 0 }); for (const w of this.sockets('admin')) { try { w.send(msg); } catch (e) {} } return out; }
      else if (m.t === 'netreport') { const r = m.r && typeof m.r === 'object' ? m.r : {}; const clean = {}; for (const k of ['avg', 'max', 'fails', 'ws', 'eff', 'down', 'online', 'vis', 'batt', 'chg', 'id']) if (r[k] != null) clean[k] = typeof r[k] === 'string' ? String(r[k]).slice(0, 20) : r[k]; clean.at = now; this.net.last[a.team] = clean; this.net.hist.push(Object.assign({ team: a.team }, clean)); if (this.net.hist.length > 400) this.net.hist = this.net.hist.slice(-400); this.sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES ('net', ?)", JSON.stringify(this.net)); const msg = JSON.stringify({ t: 'netreport', team: a.team, r: clean }); for (const w of this.sockets('admin')) { try { w.send(msg); } catch (e) {} } return out; }
      else if (m.t === 'cocack') { const s = this.st; s.cocAck = s.cocAck || {}; s.cocAck[a.team] = Math.max(0, Math.min(Number(m.n) || 0, ((s.coc || {})[a.team] || []).length)); s.v++; this.save(); this.log('team' + a.team, { cocack: s.cocAck[a.team] }); this.broadcast(); return out; }
      else return out;
      if (!r.ok) { say({ t: 'nack', k: m.t, error: r.err, moved: !!r.moved }); return out; }
      this.log('team' + a.team, { t: m.t, amt: m.t === 'cash' ? 'sealed' : m.amt, pid: this.st.cur && this.st.cur.pid });
      const cfx = r.sold ? { sold: this.st.last } : (m.t === 'cash' || m.t === 'cashwd') ? this.cashCheck(now) : null;
      this.save(); await this.armTimer(); say({ t: 'ack', k: m.t }); this.broadcast({ fx: m.t === 'bid' ? { bid: a.team } : cfx });
      return out;
    }

    if (a.role === 'admin') {
      const s = this.st; let r = { ok: true }, fx = null;
      switch (m.t) {
        case 'next': { E.autoStep(s); const pid = m.pid || E.pickNext(s); r = pid ? E.present(s, P, pid, now) : { ok: false, err: 'No players left in this step.' }; break; }
        case 'open': r = E.openBidding(s, now); break;
        case 'bidfor': if (this.askGuard(now)) { r = { ok: false, err: 'Confirm LIVE or mock first.' }; break; } r = E.bid(s, P, Number(m.team), Number(m.amt), now); if (r.ok) fx = { bid: Number(m.team) }; break;   // paddle bid entered by the auctioneer / simulator
        case 'tiefor': r = E.claimTie(s, P, Number(m.team)); break;
        case 'pause': r = E.pause(s, now); break;
        case 'resume': r = E.resume(s, now); break;
        case 'reopen': r = E.reopen(s, now); break;
        case 'cashopen': r = E.cashOpen(s, P, now, Number(m.ms) || E.CASH_MS); break;
        case 'cashauto': fx = this.cashCheck(now); break;
        case 'cashcancel': r = E.cashCancel(s); break;
        case 'release': r = E.release(s, P, Number(m.team), now); if (r.ok) fx = { released: s.last }; break;   // Rule 8.8 – auctioneer confirms the release XBID suggests
        case 'cashext': r = E.cashExtend(s, now); break;                                   // +30 s
        case 'cashok': r = E.cashConfirm(s, P, now); if (r.ok) { fx = r.sold ? { sold: s.last } : r.equal ? { casheq: r.equal } : r.reserve ? { unsold: s.last } : { cashnone: 1 }; if (r.reserve) E.autoStep(s); } break;   // "no offer is missing"
        case 'cashwd': r = E.cashWithdraw(s, P, Number(m.team), now, !!m.undo); if (r.ok && r.sold) fx = { sold: s.last }; break;   // a team said "withdraw" aloud
        case 'cashreopen': r = E.cashReopen(s, now); break;
        case 'cashspin': r = E.cashSpin(s, now); break;                                      // draw of lots: the auctioneer spins the wheel
        case 'sell': r = E.sell(s, P, now); if (r.ok) fx = { sold: s.last }; break;
        case 'unsold': r = E.unsold(s, P, now); if (r.ok) { fx = { unsold: s.last }; E.autoStep(s); } break;
        case 'manual': r = E.manual(s, P, m.pid, Number(m.team), Number(m.amt), { force: !!m.force, extra: !!m.extra, cash: !!m.cash }, now); if (r.ok) fx = { sold: { pid: m.pid, team: Number(m.team), amt: Number(m.amt) } }; break;
        case 'complete': r = E.complete(s, now); if (r.ok) this.log('admin', { complete: s.done }); break;   // final allotment done: mark the auction completed
        case 'undo': r = E.undo(s, P); break;
        case 'unbid': r = E.unbid(s, now); break;
        case 'recall': r = E.recall(s); break;
        case 'step': r = E.setStep(s, m.k); break;
        case 'mode': r = E.setMode(s, m.k, m.m); break;
        case 'bonus': { const had = s.teams[Number(m.team)] && s.teams[Number(m.team)].bonus; r = E.setBonus(s, Number(m.team), !!m.on); if (r.ok && m.on && !had) fx = { bonus: Number(m.team) }; break; }
        case 'bonusno': if (s.breq) delete s.breq[Number(m.team)]; s.v++; fx = { bonusno: Number(m.team) }; break;
        case 'msg': r = E.setMsg(s, m.text); break;
        case 'poster': if (m.k && s.phase === 'bidding') E.pause(s, now); r = E.setPoster(s, m.k, m.note); break;
        case 'coc': r = E.coc(s, Number(m.team), m.k, m.why, now); if (r.ok) fx = { coc: { team: Number(m.team), k: m.k, why: String(m.why || '').slice(0, 60) } }; break;
        case 'spons': {                                   // sponsor spots on the live screen – stored apart from the auction state
          const SP = ['hammer', 'clock', 'break', 'corner'];
          if (SP.indexOf(m.spot) < 0) { r = { ok: false, err: 'Unknown sponsor spot.' }; break; }
          const logo = String(m.logo || ''); if (logo && (!/^data:image\/(png|jpeg|webp);base64,/.test(logo) || logo.length > 300000)) { r = { ok: false, err: 'Logo must be a PNG / JPG under 200 KB.' }; break; }
          if (m.clear) delete this.spons.spots[m.spot]; else this.spons.spots[m.spot] = { n: String(m.n || '').slice(0, 40), logo };
          this.spons.v = (this.spons.v || 0) + 1; this.sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES ('spons', ?)", JSON.stringify(this.spons));
          s.sv = this.spons.v; s.v++; break;
        }
        case 'mockok': s.mockOk = true; s.ask = false; s.v++; break;   // auctioneer: this is a mock run
        case 'cocdel': r = E.cocDel(s, Number(m.team)); break;
        case 'logout': { const all = !!m.all, set = new Set((m.teams || []).map(Number)); let n = 0;
          for (const w of this.sockets('team')) { const at = w.deserializeAttachment() || {}; if (all || set.has(at.team)) { try { w.send(JSON.stringify({ t: 'kicked', by: 'admin', error: 'Logged out by the auctioneer.' })); w.close(4001, 'logged out'); n++; } catch (e) {} } }
          this.log('admin', { logout: all ? 'all' : [...set], devices: n }); r = { ok: true, n }; break; }
        case 'reload': { const all = !!m.all, set = new Set((m.teams || []).map(Number)); let n = 0; for (const w of this.sockets('team')) { const at = w.deserializeAttachment() || {}; if (all || set.has(at.team)) { try { w.send(JSON.stringify({ t: 'reload' })); n++; } catch (e) {} } } this.log('admin', { reload: all ? 'all' : [...set], devices: n }); r = { ok: true, n }; break; }
        case 'roll': { const id = Number(m.id) || now; let n = 0; for (const w of this.sockets('team')) { try { w.send(JSON.stringify({ t: 'roll', id })); n++; } catch (e) {} } this.log('admin', { attendance: n }); r = { ok: true, n }; break; }
        case 'netcheck': { const all = !!m.all, set = new Set((m.teams || []).map(Number)), id = now; let n = 0; this.log('admin', { netcheck: all ? 'all' : [...set] }); for (const w of this.sockets('team')) { const at = w.deserializeAttachment() || {}; if (all || set.has(at.team)) { try { w.send(JSON.stringify({ t: 'netcheck', id })); n++; } catch (e) {} } } r = { ok: true, n }; break; }
        case 'attnclear': { const l = this.live[Number(m.team)]; if (l) l.attn = false; break; }
        case 'attnreply': { const ti = Number(m.team), l = this.live[ti]; if (l) { l.attn = false; l.why = ''; } const txt = String(m.text || '').slice(0, 200); for (const w of this.sockets('team')) { const at = w.deserializeAttachment() || {}; if (at.team === ti) { try { w.send(JSON.stringify({ t: 'attnreply', text: txt })); } catch (e) {} } } this.log('admin', { attnreply: ti, text: txt }); break; }
        case 'import': {                                  // restore from standby / backup – owners and drafted players must stay with their teams
          if (!(m.state && m.state.teams && m.state.status)) { r = { ok: false, err: 'Bad backup file.' }; break; }
          const bad = E.frozenOk(m.state, DATA); if (bad.length) { r = { ok: false, err: 'Backup changes owners / drafted players (' + bad.slice(0, 3).join(', ') + ') – not loaded.' }; break; }
          const v0 = this.st.v || 0, wasReal = !!this.st.real; this.st = m.state; if (wasReal) { this.st.real = true; this.st.realAt = this.st.realAt || s.realAt; } this.st.v = Math.max(v0, this.st.v || 0) + 1; break;
        }
        case 'reset': {                                   // RESET FOR DEMO (mock runs) or RESET FOR LIVE (real auction, once)
          if (s.real) { r = { ok: false, err: 'The auction is LIVE – reset is locked.' }; break; }
          const live = m.mode === 'live';
          if (m.confirm !== (live ? 'LIVE' : 'DEMO') && m.confirm !== 'RESET') { r = { ok: false, err: 'Type ' + (live ? 'LIVE' : 'DEMO') + ' to confirm.' }; break; }
          if (live && m.confirm !== 'LIVE') { r = { ok: false, err: 'Type LIVE to confirm.' }; break; }
          if (live && !this.practice && now < E.LIVE_FROM) { r = { ok: false, err: 'RESET FOR LIVE opens at 8:00 AM on 12 Dec 2026.' }; break; }
          const v0 = s.v || 0; this.st = E.init(DATA); this.st.v = v0 + 1;
          this.sql.exec('DELETE FROM log'); this.sql.exec("DELETE FROM kv WHERE k LIKE 'b:%'"); this.tr = {};                // mock bids and events are not kept: every reset starts a clean record
          this.views = 0; this.sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES ('views', '0')");
          if (live && !this.practice) { this.st.real = true; this.st.realAt = now; fx = { live: true }; }
          if (!live) fx = { demo: true };
          break;
        }
        default: return out;
      }
      if (!r.ok) { say({ t: 'nack', k: m.t, error: r.err }); return out; }
      if (m.t === 'cashauto' && !fx) { say({ t: 'ack', k: m.t }); return out; }
      this.log('admin', Object.assign({}, m, { state: undefined, logo: m.logo ? '[logo]' : undefined }, m.t === 'cashfor' ? { amt: 'sealed' } : {}));
      this.save(); await this.armTimer(); say({ t: 'ack', k: m.t }); this.broadcast(fx ? { fx } : null);
    }
    return out;
  }

  async webSocketClose(ws) { this.broadcast(); }
  async webSocketError(ws) { }
}
