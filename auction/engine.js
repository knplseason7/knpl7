/* KNPL-7 Mega Auction – rules engine (Rule Book Rev. 4 – Final).
 * One file used by the Cloudflare auction room, the auctioneer's offline standby and every page.
 * Pure functions on a plain state object; no clocks are read here – the caller passes `now`. */
var KEngine = (function () {
  'use strict';
  var PURSE = 100000, SQUAD = 14, SR_CAP = 560, BONUS = 25, PTS_RES = 2000, MAX_TOP = 6;
  var FIRST_MS = 15000, NEXT_MS = 10000;
  var LIVE_FROM = Date.UTC(2026, 11, 12, 2, 30);   // RESET FOR LIVE opens at 8:00 AM IST on 12 Dec 2026
  var CAT = {
    'Conqueror Vanguard': { g: 'C', bp: 12000, r2: 10000, price: 10000, s: 'CV' },
    'Conqueror Core':     { g: 'C', bp: 10000, r2: 8000,  price: 8000,  s: 'CC' },
    'Dominator Apex':     { g: 'D', bp: 8000,  r2: 6000,  price: 6000,  s: 'DA' },
    'Dominator Core':     { g: 'D', bp: 6000,  r2: 4000,  price: 4000,  s: 'DC' },
    'Rising Star Elite':  { g: 'R', bp: 4000,  r2: 2000,  price: 2000,  s: 'RSE' },
    'Rising Star Core':   { g: 'R', bp: 2000,  r2: 2000,  price: 1000,  s: 'RSC' }
  };
  /* Steps of the KNPL-7 order (no Conqueror left after the draft, so Steps 1-2 are not held). */
  var STEPS = [
    { k: 'DOM1', name: 'Dominator – 1st round',            mode: 'seq',  limits: 'all', open: 'bp', next: 'DOM2' },
    { k: 'DOM2', name: 'Dominator – 2nd round',            mode: 'seq',  limits: 'none', open: 'r2', next: 'RSC1' },
    { k: 'RSE1', name: 'Rising Star Elite – 1st round',    mode: 'seq',  limits: 'all', open: 'bp', next: 'RSE2' },
    { k: 'RSE2', name: 'Rising Star Elite – 2nd round',    mode: 'seq',  limits: 'none', open: 'r2', next: 'RSC1' },
    { k: 'RSC1', name: 'Rising Star Core + all unsold',    mode: 'rand', limits: 'rsc', open: 2000, next: 'RSC2' },
    { k: 'RSC2', name: 'Rising Star Core – 2nd round',     mode: 'rand', limits: 'none', open: 2000, next: 'R3' },
    { k: 'R3',   name: 'Round 3 – teams short of 14',      mode: 'rand', limits: 'none', open: 2000, next: null },
    { k: 'R4',   name: 'Round 4 – released players (cash bid)', mode: 'seq', limits: 'none', open: 0, next: null }
  ];
  var STEP = {}; STEPS.forEach(function (s, i) { s.i = i; STEP[s.k] = s; });

  function inc(b) { return b < 4000 ? 100 : b < 6000 ? 200 : b < 8000 ? 250 : b < 10000 ? 400 : 500; }
  function nextBid(cur) { return cur.bid == null ? cur.open : cur.bid + inc(cur.bid); }

  /* ---------- build a fresh state from data.json */
  function init(data) {
    var P = {}, st = { v: 1, phase: 'idle', step: 'DOM1', mode: {}, cur: null, status: {}, sold: {}, results: [], pools: {}, teams: [], ties: [], msg: '', coc: {}, real: false };
    data.players.forEach(function (p) { P[p.id] = p; st.status[p.id] = 'pool'; });
    STEPS.forEach(function (s) { st.mode[s.k] = s.mode; st.pools[s.k] = []; });
    data.teams.forEach(function (t, i) {
      var tm = { i: i, squad: [], pts: 0, sr: 0, bonus: false };
      t.init.forEach(function (x) { tm.squad.push(x.id); tm.pts += x.pt; tm.sr += P[x.id].s; st.status[x.id] = 'squad'; st.sold[x.id] = { team: i, amt: x.pt, step: x.role === 'Owner' ? 'OWNER' : 'DRAFT' }; });
      st.teams.push(tm);
    });
    var pool = data.players.filter(function (p) { return st.status[p.id] === 'pool'; });
    var bySR = function (a, b) { return b.s - a.s || (a.id < b.id ? -1 : 1); };
    st.pools.DOM1 = pool.filter(function (p) { return CAT[p.c].g === 'D' || CAT[p.c].g === 'C'; }).sort(bySR).map(function (p) { return p.id; });
    st.pools.RSE1 = pool.filter(function (p) { return p.c === 'Rising Star Elite'; }).sort(bySR).map(function (p) { return p.id; });
    st.pools.RSC1 = pool.filter(function (p) { return p.c === 'Rising Star Core'; }).sort(bySR).map(function (p) { return p.id; });
    /* order of steps actually run: DOM1, DOM2, RSE1, RSE2, RSC1, RSC2, R3 */
    st.order = ['DOM1', 'DOM2', 'RSE1', 'RSE2', 'RSC1', 'RSC2', 'R3', 'R4'];
    return st;
  }

  /* states saved before Round 4 existed */
  function fix4(st) { if (!st.pools.R4) st.pools.R4 = []; if (!st.mode.R4) st.mode.R4 = 'seq'; if (st.order && st.order.indexOf('R4') < 0) st.order.push('R4'); if (!st.rel) st.rel = {}; }
  function afterR2(st) { return !!st.r2done || STEP[st.step].i >= STEP.R3.i; }

  /* ---------- Squad check (Rules 8.7–8.8, as clarified on 10 Dec 2026).
     Can team t still reach 14 from the players left (each at least 2,000 points in Round 3)?
     -> { places, pts: short on points, sr: short on Skill Rating, pool: too few players left, bonus: +25 would solve the SR shortage } */
  function canFinish(st, P, t) {
    var tm = st.teams[t], places = SQUAD - tm.squad.length, r = { t: t, places: places, pts: false, sr: false, pool: false, bonus: false };
    if (places <= 0) return r;
    var c = counts(st, P, t), topRoom = MAX_TOP - c.C - c.D;
    var av = available(st).filter(function (id) { return CAT[P[id].c].g === 'R' || topRoom > 0; });
    if (av.length < places) { r.pool = true; return r; }
    /* same test as bidding (Rule 6.3 reserves): can the team bid 2,000 for at least one player left? */
    var k = check(st, P, t, av[0], PTS_RES), lowest = Math.min.apply(null, av.map(function (id) { return P[id].s; }));
    r.need = { pts: PTS_RES, maxBid: k.maxBid, srRoom: k.srRoom, lowest: lowest, places: places };
    if (k.maxBid < PTS_RES) { r.pts = true; return r; }
    if (lowest > k.srRoom) { r.sr = true; r.bonus = !tm.bonus && lowest <= k.srRoom + BONUS; }
    return r;
  }
  /* which player the rule releases: short on points → highest bid; short on Skill Rating → highest rated (points first if both).
     Owner, drafted players and Round 4 players are never released. Ties: the other measure, then by lot. */
  function releasePick(st, P, t) {
    var f = canFinish(st, P, t); if (!f.pts && !f.sr) return null;
    var why = f.pts ? 'pts' : 'sr', tm = st.teams[t];
    var c = tm.squad.filter(function (id) { var so = st.sold[id]; return so && so.step !== 'OWNER' && so.step !== 'DRAFT' && so.how !== 'round4'; });
    if (!c.length) return { why: why, none: true };
    var a = function (id) { return st.sold[id].amt; }, sr = function (id) { return P[id].s; };
    var k1 = why === 'pts' ? a : sr, k2 = why === 'pts' ? sr : a;
    var m1 = Math.max.apply(null, c.map(k1)); c = c.filter(function (id) { return k1(id) === m1; });
    var m2 = Math.max.apply(null, c.map(k2)); c = c.filter(function (id) { return k2(id) === m2; });
    return { why: why, ids: c, lot: c.length > 1 };
  }
  /* every team that cannot complete 14 – only after all the 2nd rounds (before that, only the +25 bonus hint) */
  function stuck(st, P) {
    var out = []; if (!afterR2(st)) return out;
    st.teams.forEach(function (tm, t) { var f = canFinish(st, P, t); if (f.pts || f.sr) { f.pick = releasePick(st, P, t); out.push(f); } });
    return out;
  }
  function release(st, P, t, now, rnd) {
    fix4(st);
    if (!afterR2(st)) return { ok: false, err: 'Releases are only after all the 2nd rounds.' };
    if (['bidding', 'going', 'paused'].indexOf(st.phase) >= 0 || st.cash) return { ok: false, err: 'Finish the current player first.' };
    var pk = releasePick(st, P, t); if (!pk) return { ok: false, err: 'This team can complete its squad – no release needed.' };
    if (pk.none) return { ok: false, err: 'No auction-bought player left to release.' };
    var pid = pk.ids[pk.lot ? Math.floor((rnd == null ? Math.random() : rnd) * pk.ids.length) % pk.ids.length : 0];
    var tm = st.teams[t], so = st.sold[pid];
    tm.squad.splice(tm.squad.indexOf(pid), 1); tm.pts -= so.amt; tm.sr -= P[pid].s;
    st.status[pid] = 'released'; st.rel[pid] = { from: t, why: pk.why, amt: so.amt, sold: so, lot: pk.lot ? pk.ids : null, at: now }; delete st.sold[pid];
    st.pools.R4.push(pid);
    st.results.push({ pid: pid, r: 'released', team: t, amt: so.amt, why: pk.why, step: st.step, at: now });
    if (st.phase === 'sold' || st.phase === 'unsold') st.phase = 'idle';
    st.last = { pid: pid, released: true, team: t, why: pk.why, amt: so.amt }; st.v++;
    return { ok: true, pid: pid, why: pk.why };
  }
  /* Round 4: a team can win at most one Round 4 player (Rule 8.9) */
  function hasR4(st, t) { return st.teams[t].squad.some(function (id) { var so = st.sold[id]; return so && so.how === 'round4'; }); }
  /* Round 4 points value (Rule 8.9): Base Point + Base Point × Skill Rating ÷ 100 */
  function r4Value(P, pid) { var k = CAT[P[pid].c]; return k.bp + Math.round(k.bp * P[pid].s / 100); }

  function idx(data) { var P = {}; data.players.forEach(function (p) { P[p.id] = p; }); return P; }

  /* ---------- reserves */
  function available(st) { return Object.keys(st.status).filter(function (id) { var s = st.status[id]; return s === 'pool' || s === 'unsold'; }); }
  /* Rule 6.3: points reserve per empty place = Base Point of the lowest category still available (2,000 while Rising Star Core players remain) */
  function ptsReserve(st, P) {
    var av = available(st), m = Infinity;
    for (var i = 0; i < av.length; i++) { var b = CAT[P[av[i]].c].bp; if (b < m) m = b; if (m <= 2000) break; }
    return m === Infinity ? PTS_RES : m;
  }
  function srReserve(st, P) {
    var av = available(st), order = ['Rising Star Core', 'Rising Star Elite', 'Dominator Core', 'Dominator Apex', 'Conqueror Core', 'Conqueror Vanguard'];
    for (var k = 0; k < order.length; k++) {
      var l = av.filter(function (id) { return P[id].c === order[k]; });
      if (l.length) return Math.ceil(l.reduce(function (a, id) { return a + P[id].s; }, 0) / l.length);
    }
    return 0;
  }

  function counts(st, P, t) {
    var c = { C: 0, D: 0, DA: 0, DC: 0, RSE: 0, RSC: 0, R: 0 };
    st.teams[t].squad.forEach(function (id) {
      var k = CAT[P[id].c]; c[k.g]++;
      if (k.s === 'DA') c.DA++; if (k.s === 'DC') c.DC++; if (k.s === 'RSE') c.RSE++; if (k.s === 'RSC') c.RSC++;
    });
    return c;
  }

  /* Which limits apply to this player in this step (Rule 7.2) */
  function limitsApply(st, P, pid) {
    var s = STEP[st.step]; if (!s) return false;
    if (s.limits === 'all') return true;
    if (s.limits === 'rsc') return P[pid].c === 'Rising Star Core' && !(st.moved && st.moved[pid]);
    return false;
  }

  /* Can team t buy player pid at amount amt?  -> {ok, why, maxBid, srRoom, places} */
  function check(st, P, t, pid, amt, opt) {
    opt = opt || {};
    var tm = st.teams[t], pl = P[pid], k = CAT[pl.c];
    var places = SQUAD - tm.squad.length;
    var ptsLeft = PURSE - tm.pts;
    var srr = srReserve(st, P);
    var cap = SR_CAP + (tm.bonus ? BONUS : 0);
    var r = { ok: true, why: '', places: places, ptsLeft: ptsLeft, maxBid: ptsLeft - ptsReserve(st, P) * Math.max(places - 1, 0), srLeft: cap - tm.sr, srRoom: cap - tm.sr - srr * Math.max(places - 1, 0), srRes: srr };
    function no(w) { r.ok = false; r.why = r.why || w; }
    if (places <= 0 && !opt.extra) no('Squad full (14)');
    if (amt != null && amt > r.maxBid && !opt.extra) no('Points reserve – max bid ' + r.maxBid.toLocaleString('en-IN'));
    if (pl.s > r.srRoom && !opt.extra) no('Skill Rating cap – room ' + r.srRoom);
    var c = counts(st, P, t);
    if (c.C + c.D + (k.g === 'C' || k.g === 'D' ? 1 : 0) > MAX_TOP) no('Max 6 Conqueror + Dominator');
    if (limitsApply(st, P, pid)) {
      if (k.g === 'C') { if (c.C >= 1) no('Conqueror limit (1)'); if (c.C + c.D >= 4) no('Top-tier limit (4)'); }
      if (k.g === 'D') {
        if (k.s === 'DA' && c.DA >= 1) no('Dominator Apex limit (1)');
        var dmax = c.C === 0 ? 4 : 3;
        if (c.D >= dmax) no('Dominator limit (' + dmax + ')');
        if (c.C + c.D >= 4) no('Top-tier limit (4)');
        if (k.s === 'DA' && c.C === 0 && c.D >= 3) no('Extra place is for Dominator Core only');
      }
      if (k.s === 'RSE' && c.RSE >= 7) no('Rising Star Elite limit (7)');
      if (k.s === 'RSC' && c.RSC >= 4) no('Rising Star Core limit (4)');
      if (k.g === 'R' && c.R >= 10) no('Rising Star limit (10)');
    }
    return r;
  }

  function openingBid(st, P, pid) {
    var s = STEP[st.step], k = CAT[P[pid].c];
    if (s.open === 'bp') return k.bp;
    if (s.open === 'r2') return k.r2;
    return s.open;
  }

  /* ---------- auctioneer actions. Each returns {ok, err} and mutates st. */
  function curPool(st) { return st.pools[st.step] || []; }

  function pickNext(st, rnd) {
    var pool = curPool(st);
    if (!pool.length) return null;
    if (st.mode[st.step] === 'rand') return pool[Math.floor((rnd == null ? Math.random() : rnd) * pool.length)];
    return pool[0];
  }

  function present(st, P, pid, now) {
    if (st.phase === 'bidding' || st.phase === 'going' || st.phase === 'paused') return { ok: false, err: 'Finish the current player first.' };
    fix4(st);
    var pool = curPool(st);
    if (pool.indexOf(pid) < 0) return { ok: false, err: 'Player is not in the current pool.' };
    if (st.step === 'R3' || st.step === 'R4') { var sk = stuck(st, P).filter(function (f) { return f.pick && !f.pick.none; }); if (sk.length) return { ok: false, err: 'Release first: ' + sk.length + ' team' + (sk.length > 1 ? 's' : '') + ' cannot complete 14 (Squad check).' }; }
    st.cur = { pid: pid, step: st.step, open: st.step === 'R4' ? r4Value(P, pid) : openingBid(st, P, pid), bid: null, by: null, hist: [], deadline: null, remain: null, at: now };
    st.ties = []; st.cash = null; st.phase = 'presented'; st.poster = null; st.v++;
    return { ok: true };
  }

  function openBidding(st, now) { st.poster = null;
    if (st.phase !== 'presented') return { ok: false, err: 'Present a player first.' };
    if (st.step === 'R4') return { ok: false, err: 'Round 4 is a closed cash bid – open the cash bid.' };
    st.phase = 'bidding'; st.cur.deadline = now + FIRST_MS; st.v++;
    return { ok: true };
  }

  function bid(st, P, t, amt, now) {
    if (st.phase !== 'bidding') return { ok: false, err: st.phase === 'paused' ? 'Bidding is paused.' : 'Bidding is closed.' };
    var cur = st.cur;
    if (st.ties.length) return { ok: false, err: 'Tie claimed – waiting for the auctioneer.' };
    if (cur.by === t && !cur.openAll) return { ok: false, err: 'You are already the highest bidder.' };
    var want = nextBid(cur);
    if (amt !== want) return { ok: false, err: 'Price moved to ' + want.toLocaleString('en-IN') + '.', moved: true };
    var c = check(st, P, t, cur.pid, amt);
    if (!c.ok) return { ok: false, err: c.why };
    cur.bid = amt; cur.by = t; cur.hist.push({ t: t, a: amt, at: now }); cur.deadline = now + NEXT_MS; st.ties = []; cur.openAll = false; st.v++;
    return { ok: true };
  }

  /* Team that is allowed exactly the current amount but not the next can claim a tie */
  function claimTie(st, P, t) {
    if ((st.phase !== 'bidding' && st.phase !== 'going') || st.cur.bid == null) return { ok: false, err: 'No bid to tie with.' };
    if (st.cur.by === t) return { ok: false, err: 'You are the highest bidder.' };
    var c = check(st, P, t, st.cur.pid, st.cur.bid);
    if (!c.ok) return { ok: false, err: c.why };
    if (check(st, P, t, st.cur.pid, nextBid(st.cur)).ok) return { ok: false, err: 'You can still bid higher – please bid instead.' };   // Rule 9.3: a tie only when a team cannot raise
    if (st.cash) return { ok: false, err: 'Cash bid already open.' };
    if (st.ties.indexOf(t) < 0) st.ties.push(t);
    if (st.phase === 'bidding') { st.phase = 'going'; st.cur.deadline = null; }   // bidding stops – the auctioneer decides
    st.v++; return { ok: true };
  }

  function timeUp(st, now) {
    if (st.phase === 'bidding' && st.cur.deadline != null && now >= st.cur.deadline) { st.phase = 'going'; st.v++; return true; }
    return false;
  }

  function pause(st, now) {
    if (st.phase !== 'bidding') return { ok: false, err: 'Nothing to pause.' };
    st.cur.remain = Math.max(st.cur.deadline - now, 3000); st.cur.deadline = null; st.phase = 'paused'; st.v++; return { ok: true };
  }
  function resume(st, now) { st.poster = null;
    if (st.phase !== 'paused') return { ok: false, err: 'Not paused.' };
    st.cur.deadline = now + Math.max(st.cur.remain || NEXT_MS, 5000); st.cur.remain = null; st.phase = 'bidding'; st.v++; return { ok: true };
  }
  /* auctioneer may reopen bidding after the timer ended (e.g. a team raised the ATTENTION baton) */
  function reopen(st, now) {
    if (st.phase !== 'going') return { ok: false, err: 'Not closed.' };
    if (st.cash) return { ok: false, err: 'Cash bid is open – cancel it first.' };
    if (st.ties.length) { st.ties = []; st.cur.openAll = true; }   // re-open after a tie: every eligible team, the leader included, may raise
    st.phase = 'bidding'; st.cur.deadline = now + NEXT_MS; st.v++; return { ok: true };
  }

  function removeFromPool(st, pid) { STEPS.forEach(function (s) { var a = st.pools[s.k], i = a.indexOf(pid); if (i >= 0) a.splice(i, 1); }); }

  function assign(st, P, pid, t, amt, how, now) {
    var tm = st.teams[t];
    removeFromPool(st, pid);
    tm.squad.push(pid); tm.pts += amt; tm.sr += P[pid].s;
    st.status[pid] = 'sold'; st.sold[pid] = { team: t, amt: amt, step: st.step, how: how, at: now };
    st.results.push({ pid: pid, r: 'sold', team: t, amt: amt, step: st.step, how: how, at: now });
  }

  function sell(st, P, now) {
    if (st.phase !== 'going' && st.phase !== 'bidding' && st.phase !== 'paused') return { ok: false, err: 'No live bid.' };
    if (st.cur.by == null) return { ok: false, err: 'No bid yet – mark unsold.' };
    if (st.ties.length) return { ok: false, err: 'Tie claimed – settle by cash bid and use Assign.' };
    assign(st, P, st.cur.pid, st.cur.by, st.cur.bid, 'bid', now);
    if (st.sold[st.cur.pid]) st.sold[st.cur.pid].open = st.cur.open;   // for the team report card (bargains)
    st.phase = 'sold'; st.last = { pid: st.cur.pid, team: st.cur.by, amt: st.cur.bid }; st.v++;
    return { ok: true };
  }

  function unsold(st, P, now) {
    if (!st.cur || (st.phase !== 'going' && st.phase !== 'bidding' && st.phase !== 'presented' && st.phase !== 'paused')) return { ok: false, err: 'No player on the block.' };
    if (st.cur.by != null) return { ok: false, err: 'There is a bid – sell or undo.' };
    var pid = st.cur.pid, s = STEP[st.step];
    removeFromPool(st, pid);
    st.status[pid] = st.step === 'R4' ? 'reserve' : 'unsold';
    if (s.next) { st.pools[s.next].push(pid); if (s.next === 'RSC1') { st.moved = st.moved || {}; st.moved[pid] = 1; } }
    st.results.push({ pid: pid, r: 'unsold', step: st.step, to: s.next, at: now });
    st.phase = 'unsold'; st.last = { pid: pid, unsold: true }; st.v++;
    return { ok: true };
  }

  /* Manual sale: tie settled by cash bid, Round 4, or a correction. opt.extra lets a 15th player in (Round 4). */
  function manual(st, P, pid, t, amt, opt, now) {
    opt = opt || {};
    if (st.status[pid] === 'sold' || st.status[pid] === 'squad') return { ok: false, err: 'Player already in a squad.' };
    if (!opt.force) { var c = check(st, P, t, pid, amt, opt); if (!c.ok) return { ok: false, err: c.why + ' (tick "override" to force)' }; }
    assign(st, P, pid, t, amt, opt.extra ? 'round4' : (opt.cash ? 'tie-cash' : 'manual'), now);
    if (st.cur && st.cur.pid === pid) { st.phase = 'sold'; st.last = { pid: pid, team: t, amt: amt }; }
    st.ties = []; st.cash = null; st.v++;
    return { ok: true };
  }

  /* ---------- Tie-breaker sealed cash bid (Rule Book 9.3). Each tied team, on its own phone, either SENDS a rupee offer
     (minimum = category Base Price) or WITHDRAWS. Nobody sees the amounts – the auctioneer too.
       open    – 3 min window (auctioneer can add 30 s); closes by itself when every tied team has sent or withdrawn, or at time up
       review  – auctioneer reads out who sent / withdrew and confirms nothing is missing → the system finds the result
       equal   – equal top offers: each of those teams may withdraw on its phone; one left → he gets the player;
                 all withdraw → draw of lots; two or more stay → the auctioneer re-opens the window for them (round 2)
       round 2 equal again → draw of lots.
     Every offer must be at least the category base price. The winner pays (in ₹) his last submitted offer – nothing if he never sent one
     (all withdrew → draw of lots) – and the tied points come off his purse like any sale. */
  var CASH_MS = 180000, CASH_EXT = 30000;
  function cashOpen(st, P, now, ms) {
    if (st.step === 'R4' && st.cur && st.cur.step === 'R4') {   // Round 4 (Rule 8.9): every team except the releasing team; no limits; points value by formula
      if (st.phase !== 'presented') return { ok: false, err: 'Call the released player first.' };
      if (st.cash) return { ok: false, err: 'Cash bid already open.' };
      var rl = (st.rel || {})[st.cur.pid], from = rl ? rl.from : -1, pr = CAT[P[st.cur.pid].c].price;
      st.cash = { r4: true, from: from, teams: st.teams.map(function (x, i) { return i; }).filter(function (i) { return i !== from && !hasR4(st, i); }), min: pr, base: pr, at: r4Value(P, st.cur.pid), deadline: now + (ms || CASH_MS), offers: {}, wd: [], last: {}, stage: 'open' };
      st.v++; return { ok: true };
    }
    if (st.phase !== 'going' || !st.cur || st.cur.by == null || !st.ties.length) return { ok: false, err: 'Cash bid needs a tie.' };
    if (st.cash) return { ok: false, err: 'Cash bid already open.' };
    st.cash = { teams: [st.cur.by].concat(st.ties), min: CAT[P[st.cur.pid].c].price, base: CAT[P[st.cur.pid].c].price, at: st.cur.bid, deadline: now + (ms || CASH_MS), offers: {}, wd: [], last: {}, stage: 'open' };
    st.v++; return { ok: true };
  }
  function cashOffer(st, t, amt, now, byAdmin) {
    var c = st.cash; if (!c) return { ok: false, err: 'No cash bid is open.' };
    if (c.stage !== 'open') return { ok: false, err: 'The cash bid window is closed.' };
    if (c.teams.indexOf(t) < 0) return { ok: false, err: 'Only the tied teams can make a cash offer.' };
    if (c.wd.indexOf(t) >= 0) return { ok: false, err: 'You have withdrawn from this player.' };
    amt = Math.round(Number(amt));
    if (!(amt >= c.min)) return { ok: false, err: 'Minimum offer is ₹' + c.min.toLocaleString('en-IN') + ' (category base price).' };
    if (amt > 1000000) return { ok: false, err: 'Please check the amount.' };
    if (c.offers[t] != null) return { ok: false, err: 'Your offer is already in – it cannot be changed.' };
    if (now > c.deadline + 3000) return { ok: false, err: 'Time is over.' };
    c.offers[t] = amt; c.last[t] = amt; st.v++; return { ok: true };
  }
  function cashExtend(st, now, ms) {
    var c = st.cash; if (!c) return { ok: false, err: 'No cash bid is open.' };
    if (c.stage !== 'open' && c.stage !== 'review') return { ok: false, err: 'Not now.' };
    c.deadline = Math.max(c.deadline, now) + (ms || CASH_EXT); c.stage = 'open'; st.v++; return { ok: true };
  }
  function answered(c, t) { return c.offers[t] != null || c.wd.indexOf(t) >= 0; }
  /* the system closes the window: every tied team has sent or withdrawn, or 3 s after time is over → review by the auctioneer */
  function cashAuto(st, P, now) {
    var c = st.cash; if (!c || c.stage !== 'open') return { ok: false, wait: true };
    if (!c.teams.every(function (t) { return answered(c, t); }) && now < c.deadline + 3000) return { ok: false, wait: true };
    c.stage = 'review'; st.v++; return { ok: true, review: true };
  }
  function owe(c, t) { return c.last[t] != null ? c.last[t] : 0; }   // what the winner pays in ₹: his last submitted offer (none sent → nothing)
  function award(st, P, win, now, draw) {
    var c = st.cash, pid = st.cur.pid, amt = owe(c, win);
    assign(st, P, pid, win, c.at, c.r4 ? 'round4' : 'tie-cash', now);    // the tied points (Round 4: his points value) come off the purse
    st.sold[pid].cash = amt; st.sold[pid].open = st.cur.open; st.results[st.results.length - 1].cash = amt;
    st.phase = 'sold'; st.last = { pid: pid, team: win, amt: c.at, cash: amt, viaCash: true, draw: draw || null, r4: !!c.r4 };
    st.ties = []; st.cash = null; st.v++;
    return { ok: true, sold: true };
  }
  /* draw of lots: the auctioneer spins a wheel of the teams in the lot; every screen shows the same spin; the system picks the winner */
  var SPIN_MS = 7000;
  function lot(st, P, among, now) { var c = st.cash; c.stage = 'lot'; c.lot = among.slice(); c.spin = null; st.v++; return { ok: true, lot: among.slice() }; }
  function cashSpin(st, now, rnd) {
    var c = st.cash; if (!c || c.stage !== 'lot') return { ok: false, err: 'No draw of lots now.' };
    if (c.spin) return { ok: false, err: 'The wheel is already spinning.' };
    var i = Math.floor((rnd == null ? Math.random() : rnd) * c.lot.length) % c.lot.length;
    c.spin = { win: c.lot[i], at: now, ms: SPIN_MS, turns: 5 + Math.floor((rnd == null ? Math.random() : rnd) * 3) }; st.v++; return { ok: true };
  }
  function cashSpinDone(st, P, now) {
    var c = st.cash; if (!c || c.stage !== 'lot' || !c.spin || now < c.spin.at + c.spin.ms) return { ok: false, wait: true };
    return award(st, P, c.spin.win, now, c.lot);
  }
  /* auctioneer: "nothing is missing" → the system finds the result */
  function cashConfirm(st, P, now, rnd) {
    var c = st.cash; if (!c || c.stage !== 'review') return { ok: false, err: 'Nothing to confirm.' };
    if (c.r4) {   // Round 4: only teams that sent an offer; no offer → reserve pool
      var got = c.teams.filter(function (t) { return c.wd.indexOf(t) < 0 && c.offers[t] != null; });
      if (!got.length) { st.cash = null; var u = unsold(st, P, now); return { ok: true, reserve: true, none: true, u: u }; }
      var hi = Math.max.apply(null, got.map(function (t) { return c.offers[t]; })), b4 = got.filter(function (t) { return c.offers[t] === hi; });
      if (b4.length === 1) return award(st, P, b4[0], now);
      if (c.round2) return lot(st, P, b4, now, rnd);
      c.stage = 'equal'; c.eq = b4; c.ewd = []; c.top = hi; st.v++; return { ok: true, equal: b4 };
    }
    var stay = c.teams.filter(function (t) { return c.wd.indexOf(t) < 0; });
    if (!stay.length) return lot(st, P, c.teams, now, rnd);              // everyone withdrew → draw of lots
    if (stay.length === 1) return award(st, P, stay[0], now);            // only one team stays in
    var sent = stay.filter(function (t) { return c.offers[t] != null; });   // a team that neither sent nor withdrew is out
    if (!sent.length) { st.cash = null; st.msg = 'No cash offer received – the tie stays with the auctioneer.'; st.v++; return { ok: true, none: true }; }
    if (sent.length === 1) return award(st, P, sent[0], now);
    var top = Math.max.apply(null, sent.map(function (t) { return c.offers[t]; }));
    var best = sent.filter(function (t) { return c.offers[t] === top; });
    if (best.length === 1) return award(st, P, best[0], now);
    if (c.round2) return lot(st, P, best, now, rnd);                     // equal again → draw of lots
    c.stage = 'equal'; c.eq = best; c.ewd = []; c.top = top; st.v++; return { ok: true, equal: best };
  }
  /* a team withdraws – on its phone (window open, or equal offers); the auctioneer can also mark it when told aloud */
  function cashWithdraw(st, P, t, now, undo, rnd) {
    var c = st.cash; if (!c) return { ok: false, err: 'No cash bid is open.' };
    if (c.stage === 'open') {
      if (c.teams.indexOf(t) < 0) return { ok: false, err: 'Only the tied teams.' };
      if (c.offers[t] != null) return { ok: false, err: 'Your offer is already in.' };
      if (undo) c.wd = c.wd.filter(function (x) { return x !== t; }); else if (c.wd.indexOf(t) < 0) c.wd.push(t);
      st.v++; return { ok: true };
    }
    if (c.stage === 'equal') {
      if (c.eq.indexOf(t) < 0) return { ok: false, err: 'Not now.' };
      if (undo) c.ewd = c.ewd.filter(function (x) { return x !== t; }); else if (c.ewd.indexOf(t) < 0) c.ewd.push(t);
      var left = c.eq.filter(function (x) { return c.ewd.indexOf(x) < 0; });
      if (left.length === 1) return award(st, P, left[0], now);           // one left → he gets the player at his offer
      if (!left.length) return lot(st, P, c.eq, now, rnd);               // all withdrew → draw of lots
      st.v++; return { ok: true };
    }
    return { ok: false, err: 'Not now.' };
  }
  function cashReopen(st, now, ms) {
    var c = st.cash; if (!c || c.stage !== 'equal') return { ok: false, err: 'Not now.' };
    var left = c.eq.filter(function (t) { return c.ewd.indexOf(t) < 0; }); if (left.length < 2) return { ok: false, err: 'Only one team is left.' };
    st.cash = { r4: !!c.r4, from: c.from, teams: left, min: c.base, base: c.base, at: c.at, deadline: now + (ms || CASH_MS), offers: {}, wd: [], last: c.last, stage: 'open', round2: true };
    st.v++; return { ok: true };
  }
  function cashCancel(st) { if (!st.cash) return { ok: false, err: 'No cash bid is open.' }; if (st.cash.spin) return { ok: false, err: 'The wheel is spinning.' }; st.cash = null; st.v++; return { ok: true }; }
  /* what everyone – the auctioneer too – may see: who sent / withdrew, never the amounts (sealed bid) */
  function cashPublic(c) { return c ? { r4: !!c.r4, from: c.from, teams: c.teams, min: c.min, at: c.at, deadline: c.deadline, round2: !!c.round2, stage: c.stage || 'open', done: Object.keys(c.offers).map(Number), wd: c.wd || [], eq: c.eq || null, ewd: c.ewd || null, lot: c.lot || null, spin: c.spin || null } : null; }

  function undo(st, P) {
    var r = st.results.pop(); if (!r) return { ok: false, err: 'Nothing to undo.' };
    fix4(st);
    if (r.r === 'released') {   // put the released player back in the team
      var rl = st.rel[r.pid], tr = st.teams[r.team];
      tr.squad.push(r.pid); tr.pts += r.amt; tr.sr += P[r.pid].s; st.sold[r.pid] = rl ? rl.sold : { team: r.team, amt: r.amt, step: r.step };
      st.status[r.pid] = 'sold'; delete st.rel[r.pid];
      var q = st.pools.R4.indexOf(r.pid); if (q >= 0) st.pools.R4.splice(q, 1);
      st.cur = null; st.phase = 'idle'; st.last = null; st.ties = []; st.cash = null; st.v++;
      return { ok: true, pid: r.pid };
    }
    if (r.r === 'sold') {
      var tm = st.teams[r.team], i = tm.squad.lastIndexOf(r.pid);
      if (i >= 0) tm.squad.splice(i, 1);
      tm.pts -= r.amt; tm.sr -= P[r.pid].s; delete st.sold[r.pid];
    } else {
      if (r.to) { var a = st.pools[r.to], j = a.lastIndexOf(r.pid); if (j >= 0) a.splice(j, 1); }
      if (st.moved) delete st.moved[r.pid];
    }
    st.status[r.pid] = r.step === 'R4' ? 'released' : 'pool';
    if (st.pools[r.step].indexOf(r.pid) < 0) st.pools[r.step].unshift(r.pid);
    st.step = r.step;
    st.cur = null; st.phase = 'idle'; st.last = null; st.ties = []; st.cash = null; st.v++;
    return { ok: true, pid: r.pid };
  }

  function setStep(st, k) {
    if (!STEP[k]) return { ok: false, err: 'Unknown step.' };
    if (st.phase === 'bidding' || st.phase === 'going' || st.phase === 'paused') return { ok: false, err: 'Finish the current player first.' };
    fix4(st); if (STEP[k].i >= STEP.R3.i) st.r2done = true;
    st.step = k; st.cur = null; st.phase = 'idle'; st.v++; return { ok: true };
  }
  function setMode(st, k, m) { if (!STEP[k] || (m !== 'seq' && m !== 'rand')) return { ok: false, err: 'Bad mode.' }; st.mode[k] = m; st.v++; return { ok: true }; }
  /* one-time +25 Skill Rating bonus (once in the KNPL-7–9 cycle). Can only be taken back while the squad is still within 560. */
  function setBonus(st, t, on) {
    var tm = st.teams[t]; if (!tm) return { ok: false, err: 'Bad team.' };
    if (on && !tm.bonus && afterR2(st)) return { ok: false, err: 'The +25 bonus can be used only till the end of the 2nd rounds.' };
    if (!on && tm.bonus && tm.sr > SR_CAP) return { ok: false, err: 'Cannot remove – squad is already above 560 with the bonus.' };
    tm.bonus = !!on; if (st.breq) delete st.breq[t]; st.v++; return { ok: true };
  }
  /* Code of conduct: a warning (yellow) must come before every marking (red).  st.coc[team] = [{k:'warn'|'mark', why, at}] */
  function cocList(st, t) { st.coc = st.coc || {}; return st.coc[t] || []; }
  function cocCount(st, t) { var a = cocList(st, t), w = 0, m = 0, open = false; a.forEach(function (x) { if (x.k === 'warn') { w++; open = true; } else { m++; open = false; } }); return { w: w, m: m, armed: open }; }
  function coc(st, t, kind, why, now) {
    if (!st.teams[t]) return { ok: false, err: 'Bad team.' };
    if (kind !== 'warn' && kind !== 'mark') return { ok: false, err: 'Bad conduct action.' };
    if (kind === 'mark' && !cocCount(st, t).armed) return { ok: false, err: 'Give a warning first.' };
    st.coc = st.coc || {}; (st.coc[t] = st.coc[t] || []).push({ k: kind, why: String(why || '').slice(0, 60), at: now }); st.v++; return { ok: true };
  }
  function cocDel(st, t) { var a = cocList(st, t); if (!a.length) return { ok: false, err: 'Nothing to remove.' }; a.pop(); st.v++; return { ok: true }; }
  /* poster on the live screens (lunch, tea, welcome …); cleared automatically when bidding starts or resumes */
  var POSTERS = ['welcome', 'lunch', 'tea', 'tech', 'round', 'stats', 'thanks'];
  function setPoster(st, k, note) { if (k && POSTERS.indexOf(k) < 0) return { ok: false, err: 'Unknown poster.' }; st.poster = k ? { k: k, note: String(note || '').slice(0, 40) } : null; st.v++; return { ok: true }; }
  /* owners and drafted players are fixed to their teams: check a state still has every one of them */
  function frozenOk(st, data) {
    var bad = []; data.teams.forEach(function (t, i) { t.init.forEach(function (x) { var so = st.sold && st.sold[x.id]; if (!st.teams[i] || st.teams[i].squad.indexOf(x.id) < 0 || !so || so.team !== i) bad.push(x.id); }); });
    return bad;
  }
  /* corrections: take back the last bid (wrong team tapped), or put a called player back in the pool (wrong player called, no bid yet) */
  function unbid(st, now) {
    var cur = st.cur; if (!cur || !cur.hist || !cur.hist.length) return { ok: false, err: 'No bid to remove.' };
    if (st.cash) return { ok: false, err: 'Cash bid is open – cancel it first.' };
    if (['bidding', 'going', 'paused'].indexOf(st.phase) < 0) return { ok: false, err: 'Bidding is closed.' };
    cur.hist.pop(); var p = cur.hist[cur.hist.length - 1];
    cur.bid = p ? p.a : null; cur.by = p ? p.t : null; st.ties = []; cur.openAll = false;
    if (st.phase === 'paused') cur.remain = p ? NEXT_MS : FIRST_MS; else { st.phase = 'bidding'; cur.deadline = now + (p ? NEXT_MS : FIRST_MS); }
    st.v++; return { ok: true };
  }
  function recall(st) {
    if (!st.cur || ['presented', 'bidding', 'paused'].indexOf(st.phase) < 0) return { ok: false, err: 'No player on the block.' };
    if (st.cur.hist && st.cur.hist.length) return { ok: false, err: 'Bids already made – remove them first, or mark Unsold.' };
    st.cur = null; st.phase = 'idle'; st.ties = []; st.cash = null; st.v++; return { ok: true };
  }
  function setMsg(st, m) { st.msg = String(m || '').slice(0, 140); st.v++; return { ok: true }; }

  /* Auto-advance to the next step whose pool has players */
  /* Close the auction (final allotment done): everybody not in a squad becomes unsold, every pool is emptied, nobody is on the block. */
  function complete(st, now) {
    var bad = st.teams.map(function (t, i) { return t.squad.length === SQUAD ? null : i; }).filter(function (x) { return x != null; });
    if (bad.length) return { ok: false, err: bad.length + ' team(s) do not have ' + SQUAD + ' players yet. Add the final allotment first.' };
    var uns = 0;
    Object.keys(st.status).forEach(function (id) { if (st.status[id] !== 'sold' && st.status[id] !== 'squad') { st.status[id] = 'unsold'; uns++; } });
    Object.keys(st.pools).forEach(function (k) { st.pools[k] = []; });
    st.cur = null; st.phase = 'idle'; st.last = null; st.ties = []; st.cash = null; st.r2done = true;
    st.done = { at: now, squad: st.teams.length * SQUAD, unsold: uns }; st.v++;
    return { ok: true };
  }

  function autoStep(st) {
    fix4(st);
    if (curPool(st).length) return false;
    if (st.step === 'RSC2' && !st.r2done) { st.r2done = true; st.v++; }   // all 2nd rounds over: the +25 bonus closes, the squad check starts
    var i = st.order.indexOf(st.step);
    for (var j = i + 1; j < st.order.length; j++) if (st.pools[st.order[j]].length) { if (STEP[st.order[j]].i >= STEP.R3.i) st.r2done = true; st.step = st.order[j]; st.v++; return true; }
    return false;
  }

  return {
    LIVE_FROM: LIVE_FROM, MAX_TOP: MAX_TOP, PURSE: PURSE, SQUAD: SQUAD, SR_CAP: SR_CAP, BONUS: BONUS, PTS_RES: PTS_RES, FIRST_MS: FIRST_MS, NEXT_MS: NEXT_MS,
    canFinish: canFinish, releasePick: releasePick, stuck: stuck, release: release, r4Value: r4Value, hasR4: hasR4, afterR2: afterR2, fix4: fix4,
    CAT: CAT, STEPS: STEPS, STEP: STEP, inc: inc, nextBid: nextBid, init: init, idx: idx, check: check, counts: counts,
    srReserve: srReserve, ptsReserve: ptsReserve, openingBid: openingBid, pickNext: pickNext, present: present, openBidding: openBidding, bid: bid,
    cashOpen: cashOpen, cashOffer: cashOffer, cashAuto: cashAuto, cashSpin: cashSpin, cashSpinDone: cashSpinDone, cashExtend: cashExtend, cashConfirm: cashConfirm, cashWithdraw: cashWithdraw, cashReopen: cashReopen, cashCancel: cashCancel, cashPublic: cashPublic, CASH_MS: CASH_MS,
    claimTie: claimTie, timeUp: timeUp, pause: pause, resume: resume, reopen: reopen, sell: sell, unsold: unsold, manual: manual,
    frozenOk: frozenOk, setPoster: setPoster, POSTERS: POSTERS, coc: coc, cocDel: cocDel, cocCount: cocCount, undo: undo, unbid: unbid, recall: recall, setStep: setStep, setMode: setMode, setBonus: setBonus, setMsg: setMsg, autoStep: autoStep, complete: complete, curPool: curPool, limitsApply: limitsApply
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = KEngine;
