/* KNPL-7: demo and practice links stop working from 11 Dec 2026, 6:00 PM IST (the real auction is 12 Dec, 8:00 AM) */
(function () {
  if (Date.now() < Date.UTC(2026, 11, 11, 12, 30)) return;
  var q = location.search;
  if (!(window.KC_DEMO_PAGE || /[?&]room=practice\b/.test(q) || /[?&]r=p\b/.test(q))) return;
  var u = new URL(location.href); u.searchParams.delete('room'); u.searchParams.delete('r');
  var go = window.KC_DEMO_PAGE ? 'live.html' : u.href;
  var msg = '<div style="position:fixed;inset:0;background:radial-gradient(120% 60% at 50% 0,#1c1450,#05080e);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;font:16px/1.5 system-ui,sans-serif"><div style="font-size:54px">🏁</div><h2 style="margin:8px 0;color:#f0c04c;font-size:26px">Demo and practice have ended</h2><p style="max-width:420px;margin:6px 0;color:#c9d2e6">The practice room and demo pages closed on 11 Dec 2026 at 6:00 PM. The real KNPL-7 Mega Auction is on Saturday 12 Dec 2026, from 8:00 AM.</p><p style="max-width:420px;margin:6px 0;color:#9aa7bd;font-size:14px">ഡെമോയും പ്രാക്ടീസും അവസാനിച്ചു. യഥാർത്ഥ KNPL-7 മെഗാ ലേലം 2026 ഡിസംബർ 12 ശനിയാഴ്ച രാവിലെ 8:00 മുതൽ.</p><a href="' + go + '" style="margin-top:14px;background:#f0c04c;color:#1a1200;font-weight:800;border-radius:12px;padding:13px 22px;text-decoration:none">Go to the real page</a></div>';
  document.documentElement.innerHTML = '<head><meta name="viewport" content="width=device-width,initial-scale=1"><title>KNPL-7</title></head><body style="margin:0;background:#05080e">' + msg + '</body>';
  try { window.stop(); } catch (e) {}
  throw new Error('KNPL practice ended');
})();
/* KNPL-7 Mega Auction – shared page code: data, live connection (WebSocket with auto-reconnect and HTTP fallback), helpers. */
var KA = (function () {
  var PRACT = /[?&]room=practice\b/.test(location.search);       // practice room: separate server room, no codes
  var API = 'https://knpl7-finance-api.sobhapremierleague2020.workers.dev/auction' + (PRACT ? '-practice' : '');
  function k(name) { return PRACT ? name + 'Practice' : name; }   // practice never overwrites the real saved codes/backup
  function link(u) { return PRACT ? u + (u.indexOf('?') < 0 ? '?' : '&') + 'room=practice' : u; }
  if (PRACT) document.addEventListener('DOMContentLoaded', function () {
    document.body.classList.add('pract'); var b = document.createElement('div'); b.textContent = 'PRACTICE ROOM – not the real auction';
    b.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99;background:#ffcc33;color:#111;text-align:center;font:800 13px/28px system-ui;letter-spacing:.08em';
    document.body.appendChild(b);
    document.querySelectorAll('a[href$=".html"],a[href*=".html?"]').forEach(function (a) { a.setAttribute('href', link(a.getAttribute('href'))); });
  });
  var WS = API.replace(/^https/, 'wss') + '/ws?d=1';   // d=1: this page can take change-only updates
  var DATA = null, P = {};
  function fmt(n) { return n == null ? '–' : Number(n).toLocaleString('en-IN'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function photo(id) { return '../spa/p/' + id + '.jpg'; }
  function team(i) { return DATA.teams[i]; }
  function catS(c) { return KEngine.CAT[c] ? KEngine.CAT[c].s : ''; }
  function load() {
    return fetch('data.json?v=' + Date.now()).then(function (r) { return r.json(); }).then(function (d) { DATA = d; P = KEngine.idx(d); KA.DATA = d; KA.P = P; return d; });
  }
  var tt;
  function toast(msg, err) {
    var el = document.getElementById('toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; document.body.appendChild(el); }
    el.textContent = msg; el.className = 'toast show' + (err ? ' err' : ''); clearTimeout(tt); tt = setTimeout(function () { el.className = 'toast'; }, err ? 3500 : 1800);
  }

  /* Live connection. opts: {role, code, onState, onMsg, onStatus} */
  function Conn(opts) {
    var self = this; this.opts = opts; this.ws = null; this.rtt = null; this.offset = 0; this.state = null; this.fails = 0; this.mode = 'ws'; this.authed = false; this.closedByKick = false;
    this.status = function (s) { if (self.closedByKick && s !== 'kicked') return; self.st = s; if (opts.onStatus) opts.onStatus(s, self.rtt, self.mode); };
    this.open();
    setInterval(function () {
      self.ping();
      // weak Wi-Fi often leaves a socket that looks open but carries nothing: no answer for 7 s → open a fresh link
      if (self.mode === 'ws' && self.ws && self.ws.readyState === 1 && self.lastMsg && Date.now() - self.lastMsg > 7000) { self.lastMsg = Date.now(); self.status('reconnecting'); self.open(); }
    }, 3000);
    window.addEventListener('offline', function () { self.status('reconnecting'); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) return; if (self.mode === 'ws' && (!self.ws || self.ws.readyState > 1 || Date.now() - (self.lastMsg || 0) > 6000)) self.open(); });
    addEventListener('pageshow', function (e) { if (e.persisted && self.mode === 'ws') self.open(); });
    window.addEventListener('online', function () { self.fails = 0; self.mode = 'ws'; self.open(); });
  }
  Conn.prototype.now = function () { return Date.now() + this.offset; };
  Conn.prototype.open = function () {
    var self = this, o = this.opts;
    if (this.closedByKick) return;
    try { if (this.ws) { this.ws.onclose = null; this.ws.close(); } } catch (e) {}
    this.status('connecting');
    var ws; try { ws = new WebSocket(WS + (this.opened1 ? '&re=1' : '')); this.opened1 = true; } catch (e) { return this.retry(); }
    this.ws = ws;
    var t0 = Date.now(), opened = false;
    ws.onopen = function () { opened = true; self.fails = 0; self.mode = 'ws'; if (o.role && o.role !== 'view') ws.send(JSON.stringify({ t: 'hello', role: o.role, code: o.code })); self.status('online'); self.ping(); };
    ws.onmessage = function (e) { var m; try { m = JSON.parse(e.data); } catch (x) { return; } self.handle(m); };
    ws.onclose = function (e) { if (e.code === 4000 || self.closedByKick) { self.closedByKick = true; self.status('kicked'); return; } self.retry(); };
    ws.onerror = function () {};
    setTimeout(function () { if (!opened && ws.readyState !== 1) { try { ws.close(); } catch (e) {} } }, 6000);
  };
  Conn.prototype.retry = function () {
    var self = this; this.fails++; this.status('reconnecting');
    if (this.fails >= 3 && this.mode === 'ws') { this.mode = 'http'; this.poll(); }
    setTimeout(function () { if (self.mode === 'ws' || self.fails % 5 === 0) self.open(); }, Math.min(1000 * this.fails, 5000));
  };
  Conn.prototype.poll = function () {           // HTTP fallback (some networks block WebSockets)
    var self = this; if (this.mode !== 'http') return;
    var body = this.opts.role && this.opts.role !== 'view' ? { role: this.opts.role, code: this.opts.code } : null;
    var t0 = Date.now();
    (body ? fetch(API + '/act', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) : fetch(API + '/state?t=' + t0))
      .then(function (r) { return r.json(); }).then(function (j) {
        self.rtt = Date.now() - t0; var st = j.state || j; self.offset = st.now - (t0 + self.rtt / 2); self.status('online-http'); self.handle(st);
        if (j.auth && !self.authed) { self.authed = true; if (self.opts.onMsg) self.opts.onMsg({ t: 'auth', ok: true, role: j.auth.role, team: j.auth.team }); }
      }).catch(function () { self.status('reconnecting'); })
      .then(function () {
        // teams poll every 1.5 s, screens every 3 s (and not while hidden); every 30 s try the fast WebSocket link again
        var team = self.opts.role && self.opts.role !== 'view', gap = team ? 1500 : (document.hidden ? 10000 : 3000);
        if (Date.now() - (self.wsTry || 0) > 30000) { self.wsTry = Date.now(); self.tryWs(); }
        setTimeout(function () { self.poll(); }, gap);
      });
  };
  Conn.prototype.tryWs = function () {         // back from HTTP fallback to WebSocket when the network allows it
    var self = this, ws; try { ws = new WebSocket(WS + '&re=1'); } catch (e) { return; }
    var t = setTimeout(function () { try { ws.close(); } catch (e) {} }, 5000);
    ws.onopen = function () { clearTimeout(t); try { ws.close(); } catch (e) {} self.mode = 'ws'; self.fails = 0; self.open(); };
    ws.onerror = function () {};
  };
  Conn.prototype.handle = function (m) {
    this.lastMsg = Date.now();
    if (m.t === 'pong') { if (m.seen) { this.seen = m.seen; this.seenAt = Date.now(); } if (m.v && this.state && m.v > this.state.v) this.resync(); this.rtt = Date.now() - m.c; this.offset = m.now - (m.c + this.rtt / 2); this.status(this.mode === 'ws' ? 'online' : 'online-http'); return; }
    if (m.t === 'state' && m.d) {   // only what changed: add it to the state this page already has
      if (!this.state || this.state.bs !== m.pb) { this.resync(true); return; }
      var full = Object.assign({}, this.state, m); delete full.d; delete full.pb; full.fx = m.fx || null;
      ['status', 'sold'].forEach(function (k) { var p = m[k + '~']; if (!p) return; var o = Object.assign({}, full[k] || {}); Object.keys(p.set || {}).forEach(function (id) { o[id] = p.set[id]; }); (p.del || []).forEach(function (id) { delete o[id]; }); full[k] = o; delete full[k + '~']; });
      m = full;
    }
    if (m.t === 'state') { if (!this.state || m.v >= this.state.v || m.fx) { this.state = m; if (this.opts.onState) this.opts.onState(m); } return; }
    if (m.t === 'auth' && m.ok) this.authed = true;
    if (m.t === 'kicked') { this.closedByKick = true; this.status('kicked'); }
    if (this.opts.onMsg) this.opts.onMsg(m);
  };
  Conn.prototype.resync = function (gap) {       // the server has a newer auction state than this page: fetch it (auctioneer: fresh link, so closed cash offers stay private)
    var self = this; if (this.syncing && Date.now() - this.syncing < (gap ? 800 : 4000)) return; this.syncing = Date.now();
    if (this.opts.role === 'admin') return this.open();
    fetch(API + '/state?t=' + Date.now()).then(function (r) { return r.json(); }).then(function (st) { st = st.state || st; if (self.state && st.v < self.state.v) return; self.state = null; self.handle(st); }).catch(function () {});
  };
  Conn.prototype.ping = function () { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify({ t: 'ping', c: Date.now(), rtt: this.rtt })); };
  Conn.prototype.send = function (m) {
    var self = this;
    if (this.closedByKick) { toast('Not sent – this team is now logged in on another device.', true); return; }   // a pushed-out phone never bids
    if (this.ws && this.ws.readyState === 1 && Date.now() - (this.lastMsg || 0) < 5000) { this.ws.send(JSON.stringify(m)); return; }   // a silent link gets the backup route instead
    fetch(API + '/act', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: this.opts.role, code: this.opts.code, m: m }) })
      .then(function (r) { return r.json(); }).then(function (j) { (j.out || []).forEach(function (o) { self.handle(o); }); if (j.state) self.handle(j.state); })
      .catch(function () { toast('Not sent – check your internet.', true); });
  };

  function connPill(el, s, rtt, mode) {
    var cls = s === 'online' || s === 'online-http' ? (rtt == null || rtt < 300 ? 'ok' : rtt < 800 ? 'warn' : 'bad') : s === 'kicked' ? 'bad' : 'warn';
    var txt = s === 'online' ? 'Live' + (rtt != null ? ' · ' + rtt + ' ms' : '') : s === 'online-http' ? 'Live (backup link)' + (rtt != null ? ' · ' + rtt + ' ms' : '') : s === 'kicked' ? 'Logged in on another device' : 'Reconnecting…';
    el.className = 'pill ' + cls; el.innerHTML = '<i></i>' + txt;
  }
  function stepName(k) { return KEngine.STEP[k] ? KEngine.STEP[k].name : k; }

  /* ---------- player insights (shared by auctioneer, team and live pages) */
  var PARTS = [['P', 'Performance'], ['W', 'Win Impact'], ['Aw', 'Awards'], ['C', 'Consistency'], ['E', 'Experience']];
  function parts(pl) {
    if (!pl.x) return '<div class="ins-na">Rating parts not available</div>';
    return '<div class="parts">' + PARTS.map(function (q) { var v = Math.round(pl.x[q[0]] || 0); return '<div class="pt"><span>' + q[1] + '</span><i><b style="width:' + v + '%"></b></i><em>' + v + '</em></div>'; }).join('') + '</div>';
  }
  function trend(pl) {
    var f = pl.f || [null, null, null], prev = [f[0], f[1]].filter(function (v) { return v != null; });
    if (f[2] == null && !prev.length) return { k: 'na', t: 'No season data' };
    if (f[2] == null) return { k: 'idle', t: 'Missed latest season' };
    if (!prev.length) return { k: 'new', t: 'New face' };
    var avg = prev.reduce(function (a, b) { return a + b; }, 0) / prev.length;
    if (f[2] >= avg * 1.15) return { k: 'up', t: '▲ Rising' };
    if (f[2] <= avg * 0.85) return { k: 'down', t: '▼ Dipping' };
    return { k: 'flat', t: '● Steady' };
  }
  function form(pl) {
    var f = pl.f || [null, null, null], mx = Math.max.apply(null, f.map(function (v) { return v || 0; }).concat([1])), tr = trend(pl);
    return '<div class="form"><div class="fbars">' + ['Older', 'Last', 'Latest'].map(function (l, i) { var v = f[i]; return '<div class="fb' + (i === 2 ? ' now' : '') + '"><em>' + (v == null ? '–' : v) + '</em><i style="height:' + (v == null ? 3 : Math.max(8, v / mx * 100)) + '%"></i><span>' + l + '</span></div>'; }).join('') + '</div><div class="ftr ' + tr.k + '">' + tr.t + '</div></div>';
  }
  function keys(pl, n) {
    var a = (pl.ks || []).filter(function (k) { return k[1] >= 1; }).map(function (k) { return '<span class="ks">' + (k[2] === 'Champion' ? '🏆 ' : k[2] ? '🥈 ' : '🔥 ') + esc(k[0]) + ' · ' + k[1] + '/match' + (k[2] ? ' · ' + esc(k[2]) : '') + '</span>'; });
    (pl.hl || []).forEach(function (h) { a.push('<span>★ ' + esc(h) + '</span>'); });
    return '<div class="keys">' + a.slice(0, n || 6).join('') + '</div>';
  }
  /* lines that rotate on screens while nobody has bid yet */
  function spot(pl) {
    var st = pl.st || {}, a = [];
    (pl.hl || []).forEach(function (h) { a.push('★ ' + h); });
    (pl.ks || []).filter(function (k) { return k[1] >= 1; }).forEach(function (k) { a.push((k[2] === 'Champion' ? '🏆 ' : '🔥 ') + k[0] + ' – ' + k[1] + ' MVP points a match' + (k[2] ? ' · ' + k[2] : '')); });
    if (st.runs) a.push('🏏 ' + fmt(st.runs) + ' runs' + (st.avg ? ' @ ' + st.avg : '') + (st.hs ? ' · best ' + st.hs : ''));
    if (st.s6) a.push('💥 ' + st.s6 + ' sixes');
    if (st.wk) a.push('🎯 ' + st.wk + ' wickets');
    if (st.pom) a.push('🏅 ' + st.pom + ' Player of the Match');
    var tr = trend(pl); if (tr.k === 'up') a.push('📈 Form rising in the latest season');
    if (pl.x) a.push('⭐ Performance ' + Math.round(pl.x.P) + ' · Win Impact ' + Math.round(pl.x.W) + ' · Consistency ' + Math.round(pl.x.C));
    if (!a.length) a.push('Skill Rating ' + pl.s + ' · ' + pl.c);
    return a;
  }
  /* the 4 details of a team for a player: players, max bid / reserve, Skill Rating room, category slots */
  function four(s, t, pid, amt) {
    var E = KEngine, P = KA.P, tm = s.teams[t], pl = P[pid], c = E.check(s, P, t, pid, amt), n = E.counts(s, P, t), k = E.CAT[pl.c];
    var places = E.SQUAD - tm.squad.length, res = E.ptsReserve(s, P) * Math.max(places - 1, 0);
    var lim = [], on = E.limitsApply(s, P, pid);
    if (k.g === 'C' || k.g === 'D') lim.push(['Con+Dom', n.C + n.D, E.MAX_TOP]);
    if (on) {
      if (k.g === 'C') lim.push(['Conqueror', n.C, 1], ['Top 4', n.C + n.D, 4]);
      if (k.g === 'D') { lim.push(['Dominator', n.D, n.C === 0 ? 4 : 3], ['Top 4', n.C + n.D, 4]); if (k.s === 'DA') lim.push(['Apex', n.DA, 1]); }
      if (k.s === 'RSE') lim.push(['RS Elite', n.RSE, 7]);
      if (k.s === 'RSC') lim.push(['RS Core', n.RSC, 4]);
      if (k.g === 'R') lim.push(['Rising Star', n.R, 10]);
    }
    var bar = function (v, m) { return '<i class="m"><b style="width:' + Math.min(100, Math.max(0, v / m * 100)) + '%"></b></i>'; };
    var cls = function (bad) { return bad ? ' bad' : ''; };
    var srBad = pl.s > c.srRoom, ptBad = amt != null && amt > c.maxBid;
    return '<div class="four">' +
      '<div class="f4' + cls(places <= 0) + '"><span>👥 Players</span><b>' + tm.squad.length + '<small>/14</small></b>' + bar(tm.squad.length, 14) + '</div>' +
      '<div class="f4' + cls(ptBad) + '"><span>💰 Max bid</span><b>' + fmt(Math.max(c.maxBid, 0)) + '</b><small>Reserve ' + fmt(res) + '</small></div>' +
      '<div class="f4' + cls(srBad) + '"><span>⭐ SR room</span><b>' + Math.max(c.srRoom, 0) + '</b><small>Left ' + c.srLeft + ' of ' + (E.SR_CAP + (tm.bonus ? E.BONUS : 0)) + '</small></div>' +
      '<div class="f4' + cls(lim.some(function (x) { return x[1] >= x[2]; })) + '"><span>🏷 Category</span><div class="lims">' + (lim.length ? lim.map(function (x) { return '<em class="' + (x[1] >= x[2] ? 'full' : '') + '">' + x[0] + ' ' + x[1] + '/' + x[2] + '</em>'; }).join('') : '<em>No limit</em>') + '</div></div>' +
      '</div>' + (c.ok ? '' : '<div class="f4why">⛔ ' + esc(c.why) + '</div>');
  }
  /* code of conduct cards: yellow = warning, red = marking */
  function cards(s, t, big) {
    var c = KEngine.cocCount(s, t); if (!c.w && !c.m) return big ? '<span class="cards clean">✓ Fair play</span>' : '';
    var h = ''; for (var i = 0; i < c.w; i++) h += '<i class="yc"></i>'; for (var j = 0; j < c.m; j++) h += '<i class="rc"></i>';
    return '<span class="cards">' + h + '</span>';
  }

  /* ---------- KNPL posters for the live screens (designed at 1600 × 900, scaled to fit) */
  var PINFO = {
    welcome: { t: 'WELCOME', ml: 'സ്വാഗതം', s: 'KNPL-7 Mega Auction', ico: '🏏', bg: 'bgw' },
    lunch: { t: 'LUNCH BREAK', ml: 'ഊണിന് ശേഷം ലേലം തുടരും', s: 'Bidding resumes after lunch', ico: '🍛', bg: 'bgl' },
    tea: { t: 'TEA BREAK', ml: 'ചായയ്ക്ക് ശേഷം ലേലം തുടരും', s: 'Bidding resumes soon', ico: '☕', bg: 'bgt' },
    tech: { t: 'SHORT PAUSE', ml: 'ഒരു നിമിഷം', s: 'Quick check – back in a moment', ico: '⏸', bg: 'bgk' },
    round: { t: 'ROUND COMPLETE', ml: 'അടുത്ത റൗണ്ട് ഉടൻ', s: '', ico: '🏁', bg: 'bgr' },
    stats: { t: 'TEAM STATS', ml: '', s: 'Bidding resumes soon', ico: '📊', bg: 'bgs' },
    thanks: { t: 'THANK YOU', ml: 'നന്ദി', s: 'See you at KNPL-7 · 11–14 Feb 2027 · FISAT & Boundary Grounds, Angamaly', ico: '🏆', bg: 'bgth' }
  };
  function nextRound(s) { var o = s.order || ['DOM1', 'DOM2', 'RSE1', 'RSE2', 'RSC1', 'RSC2', 'R3', 'R4'], i = o.indexOf(s.step); for (var j = i + 1; j < o.length; j++) if ((s.pools[o[j]] || 0) > 0) return stepName(o[j]); return ''; }
  function teamStrip(s) {
    return '<div class="pstrip">' + s.teams.map(function (tm, i) { var t = team(i); return '<div><img src="' + t.logo + '" alt=""><b>' + esc(t.n) + '</b><span>' + tm.squad.length + '/14 · ' + fmt(KEngine.PURSE - tm.pts) + '</span></div>'; }).join('') + '</div>';
  }
  function board(s, cap, sub2) {
    var E = KEngine, P = KA.P, sold = 0, uns = 0, spent = 0;
    Object.keys(s.status).forEach(function (id) { if (s.status[id] === 'sold') sold++; if (s.status[id] === 'unsold') uns++; });
    s.teams.forEach(function (tm) { spent += tm.pts; });
    var cards = s.teams.map(function (tm, i) {
      var t = team(i), last = null; for (var j = tm.squad.length - 1; j >= 0; j--) { var so = s.sold[tm.squad[j]]; if (so && so.step !== 'OWNER' && so.step !== 'DRAFT') { last = tm.squad[j]; break; } }
      var n = E.counts(s, P, i), cap2 = E.SR_CAP + (tm.bonus ? E.BONUS : 0);
      var gr = auctionBuys(s).some(function (id) { return s.sold[id].team === i; }) ? grade(s, i).g : '';
      return '<div class="bc"><div class="bh"><img src="' + t.logo + '" alt=""><div style="flex:1;min-width:0"><b>' + esc(t.n) + '</b><small>' + tm.squad.length + '/14 players</small></div>' + (gr ? '<span class="gch" title="Grade so far">' + gr + '</span>' : '') + '</div>' +
        '<i class="m"><b style="width:' + (tm.squad.length / 14 * 100) + '%"></b></i>' +
        '<div class="bn"><div><span>Points left</span><b>' + fmt(E.PURSE - tm.pts) + '</b></div><div><span>SR left</span><b>' + (cap2 - tm.sr) + '</b></div></div>' +
        '<div class="bk">' + [['C', n.C], ['D', n.D], ['RSE', n.RSE], ['RSC', n.RSC]].map(function (x) { return '<em>' + x[0] + ' ' + x[1] + '</em>'; }).join('') + '</div>' +
        (last ? '<div class="bl">Latest: ' + esc(P[last].n) + '</div>' : '<div class="bl">&nbsp;</div>') + '</div>';
    }).join('');
    return '<div class="board"><div class="bcap"><img src="../bidcast/knpl-logo.png" alt=""><div><h2>' + esc(cap) + '</h2>' + (sub2 ? '<p>' + esc(sub2) + '</p>' : '') + '</div><div class="sp"></div>' + spotHTML('break', 'Break time by', 'big') + '<div class="bsum"><div><b>' + sold + '</b><span>sold</span></div><div><b>' + uns + '</b><span>unsold</span></div><div><b>' + fmt(spent) + '</b><span>points spent</span></div></div></div><div class="bg2">' + cards + '</div></div>';
  }

  /* ---------- round summary poster: what every team bought in the round that just finished (1600 × 900) */
  function roundSum(s, step) {
    var P = KA.P, res = (s.results || []).filter(function (r) { return r.step === step; }), sold = 0, uns = 0, spent = 0, by = {};
    res.forEach(function (r) { if (r.r === 'sold') { sold++; spent += r.amt; (by[r.team] = by[r.team] || []).push(r); } else uns++; });
    var nx = nextRound(Object.assign({}, s, { step: step }));
    var cards = s.teams.map(function (tm, i) {
      var t = team(i), a = by[i] || [], sh = a.slice(0, 4);
      return '<div class="rc' + (a.length ? '' : ' none') + '"><div class="rh"><img src="' + t.logo + '" alt=""><b>' + esc(t.n) + '</b><em>' + (a.length ? a.length : '–') + '</em></div>' +
        (a.length ? sh.map(function (r) { return '<div class="rp"><span>' + esc(P[r.pid].n) + '</span><i>' + fmt(r.amt) + '</i></div>'; }).join('') + (a.length > 4 ? '<div class="rp more">+' + (a.length - 4) + ' more</div>' : '') : '<div class="rp more">No buy this round</div>') + '</div>';
    }).join('');
    return '<div class="board rsum"><div class="bcap"><img src="../bidcast/knpl-logo.png" alt=""><div><h2>ROUND COMPLETE</h2><p>' + esc(stepName(step)) + (nx ? ' · Next: ' + esc(nx) : '') + '</p></div><div class="sp"></div>' + spotHTML('break', 'Break time by', 'big') +
      '<div class="bsum"><div><b>' + sold + '</b><span>sold</span></div><div><b>' + uns + '</b><span>unsold</span></div><div><b>' + fmt(spent) + '</b><span>points</span></div></div></div><div class="rg">' + cards + '</div></div>';
  }
  function lastRound(s) { var r = (s.results || [])[(s.results || []).length - 1]; return r && (s.pools[r.step] || 0) === 0 ? r.step : null; }
  function poster(s, k, note) {
    var p = PINFO[k]; if (!p) return '';
    if (k === 'stats') return board(s, note || 'Have a tea break…', 'Bidding resumes soon');
    if (k === 'round' && lastRound(s)) return roundSum(s, lastRound(s));
    var sub2 = k === 'round' ? stepName(s.step) + ' done' + (nextRound(s) ? ' · Next: ' + nextRound(s) : '') : p.s;
    var body = '<div class="pico">' + p.ico + '</div><h1' + (p.t.length > 11 ? ' class="lg"' : '') + '>' + p.t + '</h1>' + (p.ml ? '<div class="pml">' + p.ml + '</div>' : '') + '<p>' + esc(sub2) + '</p>' + (note ? '<div class="pnote">' + esc(note) + '</div>' : '');
    if (k === 'welcome') body += '<div class="pmeta">12 December 2026 · Chola Farm Resorts, Karukutty</div>';
    if (k === 'thanks') body = '<img class="ptro" src="../bidcast/trophy.png" alt="">' + body.replace('<div class="pico">🏆</div>', '');
    return '<div class="poster ' + p.bg + '"><div class="ptop"><img src="../bidcast/knpl-logo.png" alt=""><span>KNPL-7 MEGA AUCTION</span><img src="m/xbid-dark.png?v=2" alt="XBID" style="height:58px"><div class="sp"></div>' + spotHTML('break', 'Break time by', 'big') + '<img class="ptv" src="../bidcast/tenvox-logo.png" alt=""></div><div class="pmid">' + body + '</div>' +
      (k === 'lunch' || k === 'tea' || k === 'tech' || k === 'round' ? teamStrip(s) : '<div class="ptag">Making the Impossible a Reality · ടീം സമം, കളി കേമം</div>') + '</div>';
  }
  /* fit a 1600 × 900 design into any box */
  function fit(box) { var w = box.clientWidth, h = box.clientHeight, inner = box.firstElementChild; if (!inner || !w || !h) return; var k = Math.min(w / 1600, h / 900); inner.style.transform = 'translate(' + ((w - 1600 * k) / 2) + 'px,' + ((h - 900 * k) / 2) + 'px) scale(' + k + ')'; }
  /* DEMO strip on every page until the auctioneer presses RESET FOR LIVE */
  function modeTag(s) {
    if (PRACT) return;
    var demo = !s.real, el = document.getElementById('demoStrip');
    if (demo && !el) { el = document.createElement('div'); el.id = 'demoStrip'; el.textContent = 'DEMO · MOCK AUCTION – bids are not real'; el.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99;background:#f0c04c;color:#111;text-align:center;font:800 13px/28px system-ui;letter-spacing:.08em'; document.body.appendChild(el); }
    if (el) el.style.display = demo ? '' : 'none';
    document.body.classList.toggle('pract', demo);
  }

  /* ---------- keep the page alive on phones: back button, calls, screen sleep */
  function keepAlive(opts) {
    opts = opts || {};
    try { history.replaceState({ k: 1 }, ''); history.pushState({ k: 2 }, ''); } catch (e) {}
    addEventListener('popstate', function () { try { history.pushState({ k: 2 }, ''); } catch (e) {} toast(opts.backMsg || 'Still here – the auction stays open'); });
    if (opts.confirmLeave) addEventListener('beforeunload', function (e) { if (opts.confirmLeave()) { e.preventDefault(); e.returnValue = ''; } });
    var lock = null;
    function wake() { if (!('wakeLock' in navigator) || document.hidden) return; navigator.wakeLock.request('screen').then(function (l) { lock = l; }).catch(function () {}); }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });
    document.addEventListener('click', function once() { wake(); document.removeEventListener('click', once); });
    wake();
  }

  /* ---------- sponsor spots (fetched apart from the auction state, only when they change) */
  var SPON = { v: -1, spots: {} }, sponCb = [];
  function spons(s, cb) {
    if (cb) sponCb.push(cb);
    var want = s && s.sv != null ? s.sv : 0;
    if (want === SPON.v || spons.busy) return;
    spons.busy = true;
    fetch(API + '/spons?v=' + want).then(function (r) { return r.json(); }).then(function (j) { SPON = j; SPON.v = want; sponCb.forEach(function (f) { f(SPON); }); }).catch(function () {}).then(function () { spons.busy = false; });
  }
  function sspot(k) { return SPON.spots && SPON.spots[k]; }
  function spotHTML(k, label, cls) { var x = sspot(k); if (!x || (!x.logo && !x.n)) return ''; return '<span class="spn ' + (cls || '') + '"><em>' + label + '</em>' + (x.logo ? '<img src="' + x.logo + '" alt="' + esc(x.n) + '">' : '<b>' + esc(x.n) + '</b>') + '</span>'; }

  /* ---------- Thuppan & Shankaran: comments worked out on each screen from the state it already has */
  var MASCOT = { T: { n: 'Thuppan', img: 'm/thuppan-head.png' }, S: { n: 'Shankaran', img: 'm/shankaran-head.png' } };
  function hsh(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function pick(arr, seed) { return arr[hsh(seed) % arr.length]; }
  function fill(t, d) { return t.replace(/\{(\w+)\}/g, function (_, k) { return d[k] == null ? '' : d[k]; }); }
  var PN = { P: 'Performance', W: 'Win Impact', Aw: 'Awards', C: 'Consistency', E: 'Experience' };
  function auctionBuys(s) { return Object.keys(s.sold).filter(function (id) { var x = s.sold[id]; return x.step !== 'OWNER' && x.step !== 'DRAFT'; }); }
  function talk(prev, s) {
    var out = [], P = KA.P, cur = s.cur, E = KEngine; if (!P || !s) return out;
    var say = function (who, arr, seed, d) { out.push({ who: who, t: fill(pick(arr, seed), d || {}) }); };
    if (prev && prev.step !== s.step && prev.step) say('S', ['{a} done! Up next: {b}.', 'That wraps {a}. Now – {b}!'], 'r' + s.step, { a: stepName(prev.step), b: stepName(s.step) });
    var pid = cur && s.phase !== 'idle' ? cur.pid : null, pl = pid ? P[pid] : null;
    if (pl && (!prev || !prev.cur || prev.cur.pid !== pid) && s.phase === 'presented') {
      var st = pl.st || {}, d = { name: pl.n, cat: pl.c, sr: pl.s, runs: fmt(st.runs || 0), wk: st.wk || 0, m: st.m || 0 };
      say('S', ['{name} walks in! {cat}, Skill Rating {sr}.', 'Next up: {name} – {runs} runs, {wk} wickets in {m} matches.', 'Eyes on {name}! SR {sr}, {cat}.'], 'i' + pid, d);
      var x = pl.x, tr = trend(pl), top = null;
      if (x) Object.keys(PN).forEach(function (k) { if (x[k] >= 80 && (!top || x[k] > x[top])) top = k; });
      var champ = (pl.ks || []).filter(function (k) { return k[2] === 'Champion'; })[0];
      if (champ) say('T', ['Champion in {s}. Winners know the way, mone.', '{s} champion. That medal is not for show!'], 'c' + pid, { s: champ[0] });
      else if (top) say('T', ['{p} {v}! This one is the real deal, mone.', '{p} at {v} – I have not seen many like that this morning.'], 'p' + pid, { p: PN[top], v: Math.round(x[top]) });
      else if (tr.k === 'up') say('T', ['Form is rising – {v} MVP a match last season. Watch him.', 'Climbing every season. Buy him before he becomes costly!'], 'u' + pid, { v: (pl.f || [])[2] });
      else if (tr.k === 'down') say('T', ['A small dip lately. Bargain hunters, wake up!', 'Last season was quiet. Could be a smart buy, mone.'], 'd' + pid);
      else if (!pl.x || pl.ns === 0) say('T', ['A fresh face! Somebody take a chance.', 'New name, new story. Who believes?'], 'n' + pid);
      else say('T', ['Steady player. Every team needs one, mone.', 'Solid, no drama. That is how matches are won.'], 'g' + pid);
    }
    if (s.fx && s.fx.bid != null && pl && cur.bid != null) {
      var team = KA.team(s.fx.bid).n, h = cur.hist || [], n = h.length, teams = {}, x2 = cur.bid / cur.open;
      h.forEach(function (b) { teams[b.t] = 1; }); var nt = Object.keys(teams).length;
      var mb = E.check(s, P, s.fx.bid, pid, null).maxBid;
      if (n === 1) say('S', ['{t} open the bidding at {a}!', 'First paddle up – {t}!', '{t} want him! {a} on the board.'], 'b1' + pid, { t: team, a: fmt(cur.bid) });
      else if (nt >= 3 && !(prev && prev.cur && prev.cur.hist && (function () { var q = {}; prev.cur.hist.forEach(function (b) { q[b.t] = 1; }); return Object.keys(q).length >= nt; })()) && (nt === 3 || nt === 5)) say('T', ['{n} teams in the fight. Ayyo, this is getting hot!', 'Bidding war! {n} teams want him.'], 'w' + nt + pid, { n: nt });
      else if (x2 >= 2 && prev && prev.cur && prev.cur.bid / prev.cur.open < 2) say('S', ['Double the opening already – {a}!', '2× the base! {t} mean business.'], 'x2' + pid, { a: fmt(cur.bid), t: team });
      else if (x2 >= 3 && prev && prev.cur && prev.cur.bid / prev.cur.open < 3) say('T', ['Three times the opening! Somebody really believes, mone.'], 'x3' + pid);
      else if (mb > 0 && cur.bid >= mb * 0.85 && n > 1) say('T', ['{t} are close to their limit – max bid {m}. Careful, mone!', '{t}, think twice. Only {m} max bid left.'], 'l' + n + pid, { t: team, m: fmt(mb) });
      else if (n % 4 === 0) say('S', ['{t} push it to {a}.', '{a} now – {t} lead!', 'Still going! {t} at {a}.'], 'n' + n + pid, { t: team, a: fmt(cur.bid) });
    }
    if (s.fx && s.fx.sold && s.last && s.last.team != null) {
      var lp = P[s.last.pid], tn = KA.team(s.last.team).n, buys = auctionBuys(s), amt = s.last.amt, op = prev && prev.cur && prev.cur.pid === s.last.pid ? prev.cur.open : null;
      say('S', ['SOLD! {p} to {t} for {a}.', '{p} goes to {t} – {a}!', 'Hammer down! {t} get {p} for {a}.'], 's' + s.last.pid, { p: lp.n, t: tn, a: fmt(amt) });
      var maxOther = 0; buys.forEach(function (id) { if (id !== s.last.pid) maxOther = Math.max(maxOther, s.sold[id].amt); });
      var tb = buys.filter(function (id) { return s.sold[id].team === s.last.team; }).length, tm = s.teams[s.last.team];
      if (amt > maxOther && buys.length > 3) say('T', ['Highest buy of the day so far! Adipoli!', 'New record, mone! Nobody has paid more today.'], 'rec' + s.last.pid);
      else if (op && amt === op) say('T', ['Sold at the opening price – that is a steal, mone.', 'Nobody else moved! Bargain for {t}.'], 'bg' + s.last.pid, { t: KA.team(s.last.team).n });
      else if (tm.squad.length === 14) say('T', ['{t} squad complete – 14 of 14! Sit back and enjoy, mone.'], 'full' + s.last.team, { t: tn });
      else if (tb === 1) say('T', ['{t} open their account!', 'First buy for {t}. Good start, mone.'], 'f1' + s.last.team, { t: tn });
    }
    if (s.fx && s.fx.unsold && s.last) say('T', ['No takers for {p}. Don\'t worry – he comes back later.', '{p} unsold for now. Second chances are coming, mone.'], 'un' + s.last.pid + (s.results || []).length, { p: P[s.last.pid].n });
    if (s.fx && s.fx.bonus != null) say('S', ['{t} use their one-time +25 bonus! Big move.', '⭐ Bonus time for {t} – room for one more star!'], 'bo' + s.fx.bonus, { t: KA.team(s.fx.bonus).n });
    if (prev && prev.phase !== 'paused' && s.phase === 'paused') say('T', ['Chaya time! ☕ Stretch your legs, check your purse.', 'Short break. Count your points, mone!'], 'pa' + (s.v || 0));
    return out;
  }

  /* ---------- system grade for a team: how it attended the auction */
  var GC = {};
  function grade(s, t, opts) {
    var E = KEngine, P = KA.P, tm = s.teams[t], buys = auctionBuys(s).filter(function (id) { return s.sold[id].team === t; });
    var all = auctionBuys(s), spentAll = 0, srAll = 0; all.forEach(function (id) { spentAll += s.sold[id].amt; srAll += P[id].s; });
    var spent = 0, sr = 0, bargains = 0, rising = 0; buys.forEach(function (id) { spent += s.sold[id].amt; sr += P[id].s; if (trend(P[id]).k === 'up') rising++; if (s.sold[id].open && s.sold[id].amt <= s.sold[id].open) bargains++; });
    var n = E.counts(s, P, t), cap = E.SR_CAP + (tm.bonus ? E.BONUS : 0), cc = E.cocCount(s, t);
    var lg = spentAll ? srAll / spentAll : 0, val = spent && lg ? (sr / spent) / lg : 1;
    var m = {
      squad: tm.squad.length / 14,
      strength: Math.min(1, tm.sr / cap),
      value: Math.max(0, Math.min(1, 0.5 + (val - 1) * 0.8)),
      balance: Math.min(1, ((n.C + n.D >= 3 ? 1 : (n.C + n.D) / 3) + (n.RSE >= 4 ? 1 : n.RSE / 4) + (n.RSC >= 2 ? 1 : n.RSC / 2)) / 3),
      form: buys.length ? Math.min(1, 0.4 + rising / buys.length) : 0.4,
      conduct: Math.max(0, 1 - cc.w * 0.15 - cc.m * 0.4)
    };
    var raw = m.squad * .15 + m.strength * .25 + m.value * .2 + m.balance * .15 + m.form * .1 + m.conduct * .15;
    if (opts && opts.raw) return raw;
    /* relative to the other teams, so grades spread fairly */
    var key = s.v + ':' + auctionBuys(s).length, all = GC[key];
    if (!all) { all = []; for (var j = 0; j < s.teams.length; j++) all.push(grade(s, j, { raw: true })); GC = {}; GC[key] = all; }
    var mean = all.reduce(function (a, b) { return a + b; }, 0) / all.length, sd = Math.sqrt(all.reduce(function (a, b) { return a + (b - mean) * (b - mean); }, 0) / all.length) || 0.01;
    var score = Math.max(35, Math.min(99, Math.round(74 + 11 * (raw - mean) / sd - cc.w * 3 - cc.m * 8)));
    var g = score >= 90 ? 'A+' : score >= 82 ? 'A' : score >= 74 ? 'B+' : score >= 66 ? 'B' : score >= 58 ? 'C+' : 'C';
    var badges = [];
    if (cc.w + cc.m === 0) badges.push('🤝 Fair Play');
    if (val >= 1.15 && buys.length >= 3) badges.push('💎 Value Hunter');
    if (m.strength >= 0.97) badges.push('⭐ Star Power');
    if (rising >= 3) badges.push('📈 Form Scout');
    if (m.balance >= 0.99) badges.push('⚖️ Balanced Squad');
    if (tm.bonus) badges.push('➕ Used the +25');
    var seed = 'g' + t + g;
    var tl = { 'A+': ['Adipoli! This is a title-winning squad, mone.', 'I have watched six seasons – this one is special.'], 'A': ['Very well built. The trophy is not far, mone.', 'Smart buying, strong spine. I like it.'], 'B+': ['Good squad. A little luck and you are there.', 'Solid work – a couple of sharp moves away from great.'], 'B': ['Decent squad, mone. Matches will tell the rest.', 'Not bad. Now the captain has to do the magic.'], 'C+': ['Hmm, some gaps here. Play as one team, mone.', 'The paper is weak, but cricket is played on grass!'], 'C': ['Tough squad to judge. Prove me wrong on the ground!', 'Ayyo… but underdogs win KNPL too, mone.'] }[g];
    var sl = val >= 1.1 ? ['Value for money – {v}% more rating per point than the league!', 'Every point well spent. Shrewd buying!'] : m.strength >= .95 ? ['{sr} Skill Rating – packed with talent!', 'They used almost all of their {cap} cap. Full power!'] : ['{sr} Skill Rating from {n} players. Let the games begin!', 'Ready for 11 February? I am!'];
    return { score: score, g: g, m: m, badges: badges, buys: buys.length, spent: spent, sr: tm.sr, cap: cap, left: E.PURSE - tm.pts, T: pick(tl, seed + 'T'), S: fill(pick(sl, seed + 'S'), { v: Math.round((val - 1) * 100), sr: tm.sr, cap: cap, n: tm.squad.length }) };
  }

  /* ---------- Phase 2 availability (locked at registration) – read once from the Skill Rating server, kept for the day */
  var AV = null, AVURL = 'https://script.google.com/macros/s/AKfycbxX7MQ9VkfZo7USkdxQzldaOVKIkE8hFiwe-xZsJl_ynAKcGBu8wRX6OmwMBTb22ARg/exec', avCb = [];
  function avKey(id) { return String(id).replace(/\D/g, '').replace(/^7?0*/, ''); }
  function availLoad(cb) {
    if (cb) avCb.push(cb);
    if (AV) return avCb.splice(0).forEach(function (f) { f(); });
    try { var c = JSON.parse(localStorage.getItem('knplAvail_v1') || 'null'); if (c && Date.now() - c.at < 6 * 3600e3) { AV = c.m; return avCb.splice(0).forEach(function (f) { f(); }); } } catch (e) {}
    if (availLoad.busy) return; availLoad.busy = true;
    fetch(AVURL, { method: 'POST', body: JSON.stringify({ fn: 'phase2Status', args: [] }), redirect: 'follow' }).then(function (r) { return r.json(); }).then(function (j) {
      var m = {}, ch = (j && j.result && j.result.choices) || {};
      Object.keys(ch).forEach(function (id) { var a = ch[id] && ch[id][0]; if (a) m[avKey(id)] = String(a).slice(0, 60); });   // availability only – nothing else is kept
      AV = m; try { localStorage.setItem('knplAvail_v1', JSON.stringify({ at: Date.now(), m: m })); } catch (e) {}
      avCb.splice(0).forEach(function (f) { f(); });
    }).catch(function () { availLoad.busy = false; });
  }
  function avail(id) { return AV ? AV[avKey(id)] || '' : ''; }
  function partial(id) { var a = avail(id); return !!a && !/all\s*days/i.test(a); }
  function availHTML(id) { var a = avail(id); return a ? '<span class="avl' + (partial(id) ? ' part' : '') + '">' + (partial(id) ? '⚠️ ' : '📅 ') + esc(a) + '</span>' : ''; }

  /* 11–14 Feb 2027: which of the four days the player marked in Phase 2 (null if the text cannot be read as days) */
  var DAYS = [[11, 'Thu'], [12, 'Fri'], [13, 'Sat'], [14, 'Sun']];
  function availDays(id) {
    var a = avail(id); if (!a) return null;
    if (/all\s*days/i.test(a)) return [1, 1, 1, 1];
    var t = a.replace(/2027|20\d\d/g, ''), neg = /not|except|unavail|absent|leave/i.test(t), on = [0, 0, 0, 0], hit = false;
    t.replace(/(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2})/g, function (m, x, y) { for (var d = +x; d <= +y; d++) if (d >= 11 && d <= 14) { on[d - 11] = 1; hit = true; } return ' '; })
     .replace(/\d{1,2}/g, function (m) { var d = +m; if (d >= 11 && d <= 14) { on[d - 11] = 1; hit = true; } return m; });
    if (!hit) return null;
    return neg ? on.map(function (x) { return x ? 0 : 1; }) : on;
  }
  function daysHTML(id, big) {
    var d = availDays(id); if (!d) return '';
    return '<div class="kdays' + (big ? ' big' : '') + '">' + DAYS.map(function (x, i) { return '<div class="' + (d[i] ? 'y' : 'n') + '"><b>' + x[0] + '</b><span>Feb · ' + x[1] + '</span><em>' + (d[i] ? '✔ Available' : '✖ Not available') + '</em></div>'; }).join('') + '</div>';
  }
  /* a player who is NOT available on all days: a clear alert when he is called (once per player), on every page */

  /* ---------- category / round board: a 10-second full-screen card when a category (seq rounds) or a round (random rounds) starts and ends – same on every page */
  var CP = { prev: null, shown: {}, t: null, wait: null, q: [], pt: null };
  function cpUnit(s, step, pid) { var st = KEngine.STEP[step]; if (!st || !KA.P[pid]) return null; var seq = step !== 'R4' && (s.mode && s.mode[step] || st.mode) === 'seq', c = KA.P[pid].c; return { k: step + (seq ? '|' + c : ''), step: step, cat: seq ? c : null, round: st.name }; }
  // the players of a category / round (the server sends pool sizes only, so they are worked out from each player's status)
  function cpIds(s, u) {
    var mv = s.moved || {}, st = s.status || {}, P = KA.P;
    return Object.keys(P).filter(function (id) {
      var x = st[id], c = P[id].c, g = KEngine.CAT[c] && KEngine.CAT[c].g;
      if (u.cat && c !== u.cat) return false;
      if (u.step === 'DOM1') return x === 'pool' && g === 'D';
      if (u.step === 'RSE1') return x === 'pool' && c === 'Rising Star Elite';
      if (u.step === 'DOM2') return x === 'unsold' && !mv[id] && g === 'D';
      if (u.step === 'RSE2') return x === 'unsold' && !mv[id] && c === 'Rising Star Elite';
      if (u.step === 'RSC1') return (x === 'pool' && c === 'Rising Star Core') || (x === 'unsold' && mv[id]);
      return false;
    });
  }
  function cpRules(s, u, pid) {
    var E = KEngine, st = E.STEP[u.step], k = E.CAT[KA.P[pid].c], a = [];
    if (st.limits === 'all') {
      if (k.g === 'D') { if (k.s === 'DA') a.push('Only <b>1 Dominator Apex</b> per team'); a.push('Max <b>4 Dominators</b> per team in this round (<b>3</b> if the team has a Conqueror)'); a.push('Max <b>4 Conqueror + Dominator</b> per team in the 1st rounds'); if (k.s === 'DA') a.push('A team with 3 Dominators and no Conqueror can take its 4th only as a <b>Dominator Core</b>'); }
      if (k.s === 'RSE') a.push('Max <b>7 Rising Star Elite</b> per team');
      if (k.g === 'R') a.push('Max <b>10 Rising Stars</b> per team');
    } else if (st.limits === 'rsc') { a.push('Rising Star Core: max <b>4</b> per team (players coming from earlier rounds are outside this limit)'); a.push('Max <b>10 Rising Stars</b> per team'); }
    else a.push('<b>No round limits</b> in this round');
    a.push('Squad: <b>14 players</b> · max <b>6 Conqueror + Dominator</b>'); a.push('Points reserve (Rule 6.3) and the <b>Skill Rating cap</b> apply to every bid');
    return a;
  }
  function cpQueue(html, cls, delay, say) { CP.q.push({ h: html, c: cls, at: Date.now() + (delay || 0), say: say }); cpPump(); }   // cards show one after another, in order
  function cpPump() { clearTimeout(CP.pt); if (cpVis() || !CP.q.length) return; var it = CP.q[0], w = it.at - Date.now(); if (w > 0) { CP.pt = setTimeout(cpPump, w); return; } CP.q.shift(); cpShow(it.h, it.c); if (it.say && KA.sayHook) try { KA.sayHook(it.say); } catch (e) {} }
  function cpShow(html, cls) {
    var el = document.getElementById('kaCat');
    if (!el) {
      var css = document.createElement('style');
      css.textContent = '#kaCat{position:fixed;inset:0;z-index:9989;display:none;flex-direction:column;align-items:center;justify-content:center;gap:clamp(6px,1.3vh,14px);padding:16px;text-align:center;color:#fff;background:radial-gradient(ellipse at 50% 22%,rgba(19,163,160,.45),transparent 62%),#060a14;font-family:Inter,system-ui,sans-serif;cursor:pointer;overflow:hidden}#kaCat.show{display:flex;animation:kaCatIn .35s ease-out}#kaCat.end{background:radial-gradient(ellipse at 50% 22%,rgba(240,192,76,.38),transparent 62%),#060a14}@keyframes kaCatIn{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}' +
        '#kaCat .kk{font:800 clamp(13px,2vh,18px) Inter,sans-serif;letter-spacing:.24em;color:#7ff0d8}#kaCat.end .kk{color:#ffd36b}#kaCat h2{margin:0;font:800 clamp(30px,min(8vh,8.5vw),86px)/1 "Saira Condensed","Arial Narrow",sans-serif;text-transform:uppercase;letter-spacing:.02em}#kaCat .rn{font:700 clamp(14px,2.3vh,22px) Inter,sans-serif;color:#c6d0e4}' +
        '#kaCat .nums{display:flex;gap:clamp(10px,3vw,40px);justify-content:center;flex-wrap:wrap}#kaCat .nums div{display:flex;flex-direction:column;align-items:center}#kaCat .nums b{font:800 clamp(28px,min(7vh,8vw),72px)/1 "Saira Condensed","Arial Narrow",sans-serif;color:#ffd21f}#kaCat .nums span{font:700 clamp(10px,1.6vh,14px) Inter;letter-spacing:.14em;text-transform:uppercase;color:#aab6cc}' +
        '#kaCat ul{list-style:none;margin:0;padding:0;display:grid;gap:4px;max-width:min(900px,96vw);text-align:left}#kaCat li{font:600 clamp(12px,1.9vh,17px)/1.3 Inter;color:#e7ecf6;background:rgba(255,255,255,.07);border-radius:10px;padding:5px 12px}#kaCat li b{color:#ffd21f}' +
        '#kaCat .chs{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;max-width:min(1000px,96vw);max-height:clamp(54px,14vh,150px);overflow:hidden}#kaCat .chs span{font:700 clamp(11px,1.7vh,15px) Inter;background:rgba(255,255,255,.1);border-radius:999px;padding:3px 10px;white-space:nowrap}#kaCat .chs span.no{background:rgba(214,69,69,.25);color:#ffc2c2}#kaCat .chs span.ok{background:rgba(31,157,85,.3);color:#c9ffe0}' +
        '#kaCat .lbl{font:800 clamp(10px,1.6vh,14px) Inter;letter-spacing:.16em;color:#8a98b3;text-transform:uppercase;margin-top:2px}#kaCat .nx{font:800 clamp(14px,2.3vh,22px) Inter;color:#7ff0d8}#kaCat small{font-size:clamp(11px,1.6vh,14px);color:#8a98b3}#kaCat .bar{width:min(420px,70vw);height:4px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden}#kaCat .bar i{display:block;height:100%;background:#7ff0d8;animation:kaCatBar 10s linear forwards}@keyframes kaCatBar{from{width:100%}to{width:0}}';
      document.head.appendChild(css);
      el = document.createElement('div'); el.id = 'kaCat'; el.setAttribute('role', 'status'); el.onclick = cpHide; document.body.appendChild(el);
    }
    el.innerHTML = html + '<div class="bar"><i></i></div><small>closes in 10 seconds · tap to close</small>'; el.className = 'show' + (cls ? ' ' + cls : '');
    clearTimeout(CP.t); CP.t = setTimeout(cpHide, 10000);
  }
  function cpHide() { clearTimeout(CP.t); var el = document.getElementById('kaCat'); if (el) el.className = ''; if (CP.q.length) return setTimeout(cpPump, 250); var w = CP.wait; CP.wait = null; if (w) partialAlert(w[0], w[1]); }
  function cpVis() { var el = document.getElementById('kaCat'); return !!(el && el.className.indexOf('show') >= 0); }
  function cpOpen() { return cpVis() || CP.q.length > 0; }
  function catPop(s) {
    if (!s || !KA.P || !s.pools) return; var E = KEngine, prev = CP.prev, res = s.results || [];
    CP.prev = { pid: s.cur ? s.cur.pid : null, phase: s.phase, n: res.length };
    if (!prev) return;                               // never on page load – only on what happens while the page is open
    // a category / round ended: its last player was just sold or went unsold
    if (res.length > prev.n) {
      var r = res[res.length - 1], u = cpUnit(s, r.step, r.pid);
      var over = u && (u.cat ? !((s.pools[u.step] || 0) && s.step === u.step && (s.next || []).some(function (id) { return KA.P[id] && KA.P[id].c === u.cat; })) : !(s.pools[u.step] || 0));
      if (u && over && !CP.shown['E' + u.k]) {
        CP.shown['E' + u.k] = 1;
        var inU = function (id) { return KA.P[id] && (!u.cat || KA.P[id].c === u.cat); };
        var sold = Object.keys(s.sold || {}).filter(function (id) { return s.sold[id].step === u.step && inU(id); }).map(function (id) { var o = s.sold[id]; return { pid: id, team: o.team, amt: o.amt, at: o.at || 0 }; }).sort(function (a, b) { return a.at - b.at; });
        var mv = s.moved || {}, uns = (u.step === 'DOM1' || u.step === 'RSE1') ? Object.keys(KA.P).filter(function (id) { return s.status[id] === 'unsold' && !mv[id] && inU(id); }).length : (u.step === 'DOM2' || u.step === 'RSE2') ? Object.keys(KA.P).filter(function (id) { return s.status[id] === 'unsold' && mv[id] && inU(id); }).length : null;
        var pts = sold.reduce(function (a, x) { return a + x.amt; }, 0), top = sold.slice().sort(function (a, b) { return b.amt - a.amt; })[0];
        var nx = null, n0 = (s.next || [])[0];
        if (u.cat && (s.pools[u.step] || 0) && n0 && KA.P[n0]) { var c2 = KA.P[n0].c, n2 = cpIds(s, { step: u.step, cat: c2 }).length; nx = c2 + (n2 ? ' · ' + n2 + ' player' + (n2 > 1 ? 's' : '') : ''); }
        else { var i = E.STEPS.findIndex(function (x) { return x.k === u.step; }); for (var j = i + 1; j < E.STEPS.length; j++) { var kk = E.STEPS[j].k; if (s.pools[kk]) { nx = E.STEPS[j].name + ' · ' + s.pools[kk] + ' players'; break; } } }
        var h = '<div class="kk">✔ COMPLETE</div><h2>' + esc(u.cat || u.round) + '</h2>' + (u.cat ? '<div class="rn">' + esc(u.round) + '</div>' : '') +
          '<div class="nums"><div><b>' + sold.length + '</b><span>sold</span></div>' + (uns != null ? '<div><b>' + uns + '</b><span>unsold</span></div>' : '') + '<div><b>' + fmt(pts) + '</b><span>points</span></div></div>' +
          (top ? '<div class="lbl">Top buy</div><div class="nx" style="color:#ffd21f">' + esc(KA.P[top.pid].n) + ' → ' + esc(team(top.team).n) + ' · ' + fmt(top.amt) + '</div>' : '') +
          (sold.length ? '<div class="chs">' + sold.map(function (x) { return '<span>' + esc(KA.P[x.pid].n) + ' → ' + esc(team(x.team).n) + '</span>'; }).join('') + '</div>' : '') +
          (uns ? '<small>Unsold players move to the next round</small>' : '') +
          '<div class="lbl">Up next</div><div class="nx">' + esc(nx || 'Auction complete') + '</div>';
        cpQueue(h, 'end', s.phase === 'sold' || s.phase === 'unsold' ? 3300 : 0, (u.cat || u.round) + ' complete. ' + sold.length + ' sold. Up next: ' + (nx || 'auction complete') + '.');   // after the SOLD / UNSOLD moment
      }
    }
    // a category / round starts: its first player is called
    if (s.phase === 'presented' && s.cur && s.cur.pid !== prev.pid) {
      var u2 = cpUnit(s, s.step, s.cur.pid);
      var lr = res[res.length - 1], lu = lr && cpUnit(s, lr.step, lr.pid);
      if (u2 && !CP.shown['S' + u2.k] && (!lu || lu.k !== u2.k)) {
        CP.shown['S' + u2.k] = 1;
        if (u2.step === 'R4') {   // Round 4 (Rule 8.9): released players, closed cash bid, no limits
          var rel = s.rel || {}, n4 = (s.pools.R4 || 0), from = rel[s.cur.pid] ? rel[s.cur.pid].from : null;
          var h4 = '<div class="kk">▶ STARTING NOW</div><h2>ROUND 4</h2><div class="rn">Released players · closed cash bid</div>' +
            '<div class="nums"><div><b>' + n4 + '</b><span>player' + (n4 === 1 ? '' : 's') + '</span></div><div><b>' + fmt(s.cur.open) + '</b><span>points value</span></div><div><b>' + s.teams.filter(function (tm, i) { return i !== from && !KEngine.hasR4(s, i); }).length + '</b><span>teams can bid</span></div></div>' +
            '<ul><li>Sealed rupee offers – minimum the category <b>Base Price</b></li><li><b>No</b> category, points or Skill Rating limits · <b>one</b> Round 4 player per team at most</li><li>The releasing team <b>cannot bid</b> for its own player</li><li>Winner takes him as an <b>extra player</b> · points value = Base Point + Base Point × SR ÷ 100</li><li>No offer → <b>reserve pool</b></li></ul>';
          cpQueue(h4, '', 0, 'Round 4 starts now. Released players, by closed cash bid. No limits apply, and the releasing team cannot bid.');
          return;
        }
        var ids = cpIds(s, u2), cnt = ids.length || (u2.cat ? 0 : s.pools[u2.step] || 0), pid = s.cur.pid, cant = [];
        s.teams.forEach(function (tm, t) { var c = E.check(s, KA.P, t, pid, s.cur.open); if (!c.ok) cant.push('<span class="no">' + esc(team(t).n) + ' – ' + esc(c.why.slice(0, 44)) + '</span>'); });
        var h2 = '<div class="kk">▶ STARTING NOW</div><h2>' + esc(u2.cat || u2.round) + '</h2>' + (u2.cat ? '<div class="rn">' + esc(u2.round) + '</div>' : '') +
          '<div class="nums"><div><b>' + cnt + '</b><span>players</span></div><div><b>' + fmt(s.cur.open) + '</b><span>opening bid</span></div><div><b>' + (16 - cant.length) + '</b><span>teams can bid</span></div></div>' +
          '<ul>' + cpRules(s, u2, pid).map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' +
          (cant.length ? '<div class="lbl">Cannot bid now</div><div class="chs">' + cant.join('') + '</div>' : '<div class="nx">✔ All 16 teams can bid</div>') +
          (ids.length ? '<div class="lbl">Players in this ' + (u2.cat ? 'category' : 'round') + '</div><div class="chs">' + ids.slice().sort(function (a, b) { return KA.P[b].s - KA.P[a].s; }).slice(0, 30).map(function (id) { return '<span>' + esc(KA.P[id].n) + '</span>'; }).join('') + (ids.length > 30 ? '<span>+' + (ids.length - 30) + ' more</span>' : '') + '</div>' : '');
        cpQueue(h2, '', 0, 'Starting now: ' + (u2.cat || u2.round) + '. ' + cnt + ' players. Opening bid ' + s.cur.open + '. ' + (16 - cant.length) + ' teams can bid.');
      }
    }
  }
  function partialAlert(s, opt) {
    opt = opt || {}; if (cpOpen()) { CP.wait = [s, opt]; return; }   // the category card goes first
    // live: closes by itself after 10 s · auctioneer {stay:true}: stays until tapped · team {ack:true}: stays until 'I understand'
    var cur = s && s.cur, ph = s && s.phase, id = cur && cur.pid;
    var el = document.getElementById('kaPart');
    if (!el) {
      var css = document.createElement('style');
      css.textContent = '#kaPart{position:fixed;inset:0;z-index:92;display:none;align-items:center;justify-content:center;flex-direction:column;gap:1.6vh;background:rgba(26,14,2,.93);text-align:center;padding:16px;cursor:pointer;color:#fff}' +
        '#kaPart.show{display:flex;animation:kaPopP .45s ease-out}@keyframes kaPopP{0%{transform:scale(.88);opacity:0}100%{transform:scale(1);opacity:1}}' +
        '#kaPart h4{margin:0;max-width:94%;font:800 clamp(30px,min(9vh,9vw),110px)/.95 "Saira Condensed","Arial Narrow",sans-serif;letter-spacing:.04em;color:#ff9f1a}' +
        '#kaPart img{width:clamp(96px,20vh,190px);height:auto;aspect-ratio:.79;border-radius:18px;object-fit:cover;object-position:50% 25%;box-shadow:0 0 0 5px #ff9f1a,0 0 70px rgba(255,159,26,.8);flex:none}' +
        '#kaPart b{display:block;max-width:92%;font:800 clamp(22px,min(5vh,6.5vw),54px)/1.05 "Saira Condensed","Arial Narrow",sans-serif}' +
        '#kaPart p{margin:0;max-width:92%;font:800 clamp(18px,min(3.8vh,5vw),40px)/1.15 "Saira Condensed","Arial Narrow",sans-serif;color:#ffd9a8}' +
        '.kdays{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(6px,1.2vw,14px);width:min(760px,94vw)}.kdays div{border-radius:14px;padding:clamp(6px,1.4vh,14px) 4px;display:flex;flex-direction:column;align-items:center;gap:2px}' +
        '.kdays b{font:800 clamp(30px,min(8vh,9vw),80px)/1 "Saira Condensed","Arial Narrow",sans-serif}.kdays span{font-size:clamp(11px,1.8vh,16px);font-weight:700}.kdays em{font-style:normal;font-weight:800;font-size:clamp(10px,1.7vh,15px)}' +
        '.kdays .y{background:#1f9d55;color:#fff;box-shadow:0 0 0 3px #3ddc84}.kdays .n{background:#3a3f4a;color:#9aa1ad;opacity:.75}.kdays .n b{text-decoration:line-through;text-decoration-thickness:3px}' +
        '#kaPart .kmsg{max-width:min(860px,94vw);background:#ffcf33;color:#2a1600;border-radius:12px;padding:clamp(6px,1.2vh,12px) clamp(10px,2vw,18px);font:800 clamp(15px,min(3vh,3.6vw),30px)/1.2 "Saira Condensed","Arial Narrow",sans-serif;letter-spacing:.02em;text-align:center}' +
        '#kaPart .kack{position:static;width:auto;height:auto;top:auto;right:auto;border:0;border-radius:14px;background:#1f9d55;color:#fff;font:800 clamp(16px,2.4vh,22px) Inter,sans-serif;padding:12px 26px;cursor:pointer;box-shadow:0 0 0 3px #3ddc84}' +
        '#kaPart small{font-size:clamp(12px,1.8vh,16px);color:#ffcf8f;opacity:.85}' +
        '#kaPart button{position:absolute;top:12px;right:14px;width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.15);color:#fff;font-size:20px;cursor:pointer}';
      document.head.appendChild(css);
      el = document.createElement('div'); el.id = 'kaPart'; el.setAttribute('role', 'alert');
      el.innerHTML = '<button aria-label="Close">✕</button><h4>⚠️ PARTIAL AVAILABILITY</h4><img alt=""><b></b><div class="kdw"></div><p></p><div class="kmsg">HE WILL BE ABLE TO PLAY ONLY ON THE DATES MENTIONED AS AVAILABLE IN REGISTRATION FORM</div><small>tap to close</small>';
      el.onclick = function () { if (!el.dataset.ack) el.className = ''; };
      el.querySelector('button').onclick = function (e) { e.stopPropagation(); el.className = ''; };
      document.body.appendChild(el);
    }
    if (!id || (ph !== 'presented' && ph !== 'bidding' && ph !== 'paused' && ph !== 'going') || !partial(id)) { if (partialAlert.k !== id && !opt.ack && !opt.stay) el.className = ''; return; }
    if (partialAlert.k === id) return; partialAlert.k = id;
    var p = KA.P[id]; el.querySelector('img').src = photo(id); el.querySelector('b').textContent = p.n + ' · ' + p.c;
    var dh = daysHTML(id, true); el.querySelector('.kdw').innerHTML = dh; el.querySelector('p').textContent = dh ? 'KNPL-7 · 11–14 Feb 2027' : '📅 Available: ' + avail(id);
    var sm = el.querySelector('small'), x = el.querySelector('button'), old = el.querySelector('.kack'); if (old) old.remove();
    if (opt.ack) {           // team page: the owner must acknowledge – no tap-anywhere, no ✕, no timer
      el.dataset.ack = '1'; x.style.display = 'none'; sm.style.display = 'none';
      var ok = document.createElement('button'); ok.className = 'kack'; ok.textContent = '✔ I understand – close';
      ok.onclick = function (e) { e.stopPropagation(); el.className = ''; }; sm.parentNode.insertBefore(ok, sm);
    } else { delete el.dataset.ack; x.style.display = ''; sm.style.display = ''; sm.textContent = 'tap to close'; }
    el.className = 'show'; clearTimeout(partialAlert.t);
    if (!opt.ack && !opt.stay) partialAlert.t = setTimeout(function () { el.className = ''; }, 10000);
  }

  /* ---------- the SOLD / UNSOLD moment – the same look on every page (live, auctioneer, team) */
  function soldFx(s, opt) {
    opt = opt || {};
    var ov = document.getElementById('kaOv');
    if (!ov) {
      var css = document.createElement('style');
      css.textContent = '#kaOv{position:fixed;inset:0;z-index:90;display:none;align-items:center;justify-content:center;flex-direction:column;gap:1.5vh;background:rgba(7,13,26,.9);text-align:center;cursor:pointer;padding:16px}' +
        '#kaOv.show{display:flex;animation:kaPop .45s ease-out}@keyframes kaPop{0%{transform:scale(.85);opacity:0}100%{transform:scale(1);opacity:1}}' +
        '#kaOv .w{max-width:94%;font:800 clamp(44px,min(16vh,15vw),190px) "Saira Condensed","Arial Narrow",sans-serif;letter-spacing:.06em;line-height:.9}' +
        '#kaOv img{width:clamp(90px,18vh,200px);height:clamp(90px,18vh,200px);border-radius:50%;background:#fff;object-fit:contain;padding:6px;box-shadow:0 0 0 6px var(--kc,#ffd21f),0 0 80px var(--kc,#ffd21f)}' +
        '#kaOv .t{max-width:92%;overflow-wrap:anywhere;font:800 clamp(18px,min(4.4vh,5.6vw),48px) "Saira Condensed","Arial Narrow",sans-serif;color:#fff}' +
        '#kaOv .x{position:absolute;top:12px;right:14px;width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.15);color:#fff;font-size:20px}';
      document.head.appendChild(css);
      ov = document.createElement('div'); ov.id = 'kaOv'; ov.innerHTML = '<button class="x" aria-label="Close">✕</button><div class="w"></div><img alt=""><div class="t"></div>';
      ov.onclick = function () { ov.className = ''; };
      document.body.appendChild(ov);
    }
    var key = s && s.last ? s.phase + '|' + s.last.pid + '|' + (s.last.team != null ? s.last.team : '') : '';
    if (!s || (s.phase !== 'sold' && s.phase !== 'unsold') || !s.last) { ov.className = ''; soldFx.k = key; return; }
    if (soldFx.k === key) return; soldFx.k = key;
    var w = ov.querySelector('.w'), im = ov.querySelector('img'), t = ov.querySelector('.t'), P = KA.P;
    if (s.phase === 'sold') {
      var tm = team(s.last.team); ov.style.setProperty('--kc', (tm.col && tm.col[1]) || '#ffd21f');
      w.textContent = opt.mine != null && s.last.team === opt.mine ? 'YOURS!' : 'SOLD!'; w.style.color = '#ffd21f'; im.src = tm.logo; im.style.display = '';
      t.textContent = P[s.last.pid].n + ' → ' + tm.n + ' · ' + fmt(s.last.amt) + (s.last.cash || s.last.viaCash ? ' · 💰 won the sealed cash bid' + (s.last.draw ? ' (draw of lots)' : '') : '');
    } else { w.textContent = 'UNSOLD'; w.style.color = '#9aa6bf'; im.style.display = 'none'; t.textContent = P[s.last.pid].n + ' · comes back later'; }
    ov.className = 'show'; clearTimeout(soldFx.tm); soldFx.tm = setTimeout(function () { ov.className = ''; }, opt.ms || 4000);
  }

  /* draw of lots: one wheel of the teams in the lot, the same spin on every screen (server clock); the auctioneer spins */
  function lotWheel(s, opt) {
    opt = opt || {};
    var c = s && s.cash, ov = document.getElementById('kaLot');
    if (!c || c.stage !== 'lot' || !c.lot || s.phase === 'sold') { if (ov) ov.className = ''; lotWheel.k = ''; return; }
    if (!ov) {
      var css = document.createElement('style');
      css.textContent = '#kaLot{position:fixed;inset:0;z-index:95;display:none;align-items:center;justify-content:center;flex-direction:column;gap:2vh;background:rgba(7,13,26,.92);text-align:center;color:#fff;padding:16px}' +
        '#kaLot.show{display:flex;animation:kaPop .35s ease-out}#kaLot .h{white-space:nowrap;font:800 clamp(20px,min(4.4vh,7.5vw),40px) "Saira Condensed","Arial Narrow",sans-serif;letter-spacing:.08em;color:#ffd21f}' +
        '#kaLot .sb{font-size:clamp(12px,1.9vh,16px);opacity:.8;max-width:520px}#kaLot .wb{position:relative;width:min(78vw,58vh,460px);aspect-ratio:1}' +
        '#kaLot svg{width:100%;height:100%;display:block;filter:drop-shadow(0 10px 40px rgba(0,0,0,.6))}#kaLot .pt{position:absolute;left:50%;top:-6px;transform:translateX(-50%);width:0;height:0;border-left:16px solid transparent;border-right:16px solid transparent;border-top:30px solid #ffd21f;filter:drop-shadow(0 2px 4px rgba(0,0,0,.6));z-index:2}' +
        '#kaLot .hub{position:absolute;left:50%;top:50%;width:16%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:#0b1330;border:4px solid #ffd21f;display:grid;place-items:center;font-size:clamp(16px,3vh,26px)}' +
        '#kaLot .go{padding:14px 30px;border:0;border-radius:14px;background:#ffd21f;color:#111;font:800 clamp(16px,2.4vh,20px) Inter,system-ui,sans-serif;cursor:pointer}#kaLot .go:disabled{opacity:.5}' +
        '#kaLot .res{font:800 clamp(24px,5vh,46px) "Saira Condensed","Arial Narrow",sans-serif;min-height:1.1em}';
      document.head.appendChild(css);
      ov = document.createElement('div'); ov.id = 'kaLot';
      ov.innerHTML = '<div class="h">🎡 DRAW OF LOTS</div><div class="sb"></div><div class="wb"><div class="pt"></div><svg viewBox="-100 -100 200 200"><g class="rot"></g></svg><div class="hub">🏏</div></div><div class="res"></div><div class="act"></div>';
      document.body.appendChild(ov);
    }
    var key = (s.cur ? s.cur.pid : '') + '|' + c.lot.join(',');
    var g = ov.querySelector('.rot'), n = c.lot.length, seg = 360 / n;
    if (lotWheel.k !== key) {                        // draw the wheel once per lot
      lotWheel.k = key; lotWheel.spinKey = ''; cancelAnimationFrame(lotWheel.raf); g.setAttribute('transform', 'rotate(0)');
      var pal = ['#1f6feb', '#e2552b', '#12a67a', '#9b4dff', '#d6336c', '#f0a500', '#0ea5b7', '#6f7f99'], h = '';
      c.lot.forEach(function (t, i) {
        var a0 = (i * seg - 90) * Math.PI / 180, a1 = ((i + 1) * seg - 90) * Math.PI / 180, tm = team(t), col = pal[i % pal.length];
        var x0 = 96 * Math.cos(a0), y0 = 96 * Math.sin(a0), x1 = 96 * Math.cos(a1), y1 = 96 * Math.sin(a1), mid = (i + 0.5) * seg - 90, mr = mid * Math.PI / 180;
        h += n === 1 ? '<circle r="96" fill="' + col + '" stroke="#ffd21f" stroke-width="1.5"/>' : '<path d="M0 0L' + x0.toFixed(2) + ' ' + y0.toFixed(2) + 'A96 96 0 ' + (seg > 180 ? 1 : 0) + ' 1 ' + x1.toFixed(2) + ' ' + y1.toFixed(2) + 'Z" fill="' + col + '" stroke="#0b1330" stroke-width="1.2"/>';
        var lx = 62 * Math.cos(mr), ly = 62 * Math.sin(mr), sz = Math.max(16, Math.min(40, 260 / n));
        h += '<g transform="translate(' + lx.toFixed(2) + ' ' + ly.toFixed(2) + ') rotate(' + (mid + 90) + ')"><circle r="' + (sz / 2 + 2) + '" fill="#fff"/><image href="' + tm.logo + '" x="' + (-sz / 2) + '" y="' + (-sz / 2) + '" width="' + sz + '" height="' + sz + '"/>' +
          (n <= 8 ? '<text y="' + (sz / 2 + 11) + '" text-anchor="middle" fill="#fff" font-size="' + (n <= 4 ? 7.5 : 6) + '" font-weight="800" font-family="Inter,system-ui,sans-serif">' + esc(tm.c || tm.n) + '</text>' : '') + '</g>';
      });
      g.innerHTML = h + '<circle r="97" fill="none" stroke="#ffd21f" stroke-width="2"/>';
      ov.querySelector('.res').textContent = '';
    }
    ov.querySelector('.sb').textContent = c.lot.map(function (t) { return team(t).n; }).join(' · ');
    var act = ov.querySelector('.act'), now = opt.now ? opt.now() : Date.now();
    if (!c.spin) {
      act.innerHTML = opt.admin ? '<button class="go">🎡 Spin the wheel</button>' : '<div class="sb">Waiting for the auctioneer to spin the wheel…</div>';
      if (opt.admin) act.querySelector('button').onclick = function () { this.disabled = true; opt.spin && opt.spin(); };
    } else if (lotWheel.spinKey !== key + '|' + c.spin.at) {
      lotWheel.spinKey = key + '|' + c.spin.at; act.innerHTML = '<div class="sb">Spinning…</div>';
      var wi = c.lot.indexOf(c.spin.win), end = (c.spin.turns || 6) * 360 + (360 - (wi + 0.5) * seg), ms = c.spin.ms, t0 = c.spin.at;
      var ease = function (p) { return 1 - Math.pow(1 - p, 4); };
      (function frame() {
        var p = Math.min(1, Math.max(0, ((opt.now ? opt.now() : Date.now()) - t0) / ms));
        g.setAttribute('transform', 'rotate(' + (end * ease(p)).toFixed(2) + ')');
        if (p < 1) lotWheel.raf = requestAnimationFrame(frame);
        else { var tm = team(c.spin.win); ov.querySelector('.res').innerHTML = '🎉 ' + esc(tm.n) + (opt.mine === c.spin.win ? ' – YOURS!' : ''); act.innerHTML = ''; }
      })();
    }
    ov.className = 'show';
  }

  /* full team names in small tiles: shrink each name just enough to fit in two lines – nothing is cut */
  var FITC = {};
  function fitNames(sel, max, min, lines) {
    lines = lines || 2;
    [].forEach.call(document.querySelectorAll(sel), function (el) {
      el.style.whiteSpace = 'normal'; el.style.wordBreak = 'normal';
      var k = sel + '|' + el.textContent + '|' + innerWidth + 'x' + innerHeight + '|' + max;   // measured once per name and screen size – later renders only reuse it (no layout work)
      if (FITC[k]) { el.style.fontSize = FITC[k] + 'px'; return; }
      if (!el.offsetParent) return;
      var w = el.clientWidth;
      var f = max; el.style.fontSize = f + 'px';
      var lh = parseFloat(getComputedStyle(el).lineHeight) / f || 1.1;
      while (f > min && (el.scrollWidth > w + 1 || el.scrollHeight > lh * f * lines + 2)) { f -= .5; el.style.fontSize = f + 'px'; }
      FITC[k] = f;
    });
  }


  /* why a team cannot bid for the player on the block – plain words + the numbers behind it (same rules as the engine) */
  function whyNot(s, t, pid, amt) {
    var E = KEngine, P = KA.P, c = E.check(s, P, t, pid, amt), tm = s.teams[t], pl = P[pid], n = E.counts(s, P, t), cur = s.cur;
    var places = E.SQUAD - tm.squad.length, resP = E.ptsReserve(s, P), cap = E.SR_CAP + (tm.bonus ? E.BONUS : 0);
    var w = c.why || '', msg = '';
    if (cur && cur.by === t) msg = 'You are the highest bidder now – wait for another team to bid.';
    else if (c.ok) msg = 'This team can bid ' + fmt(amt) + '.';
    else if (/Squad full/.test(w)) msg = 'The squad already has 14 players.';
    else if (/Points reserve/.test(w)) msg = 'Not enough points. The team must keep ' + fmt(resP) + ' points for each of its other ' + Math.max(places - 1, 0) + ' empty places, so the highest it can bid now is ' + fmt(Math.max(c.maxBid, 0)) + ' – the next bid is ' + fmt(amt) + '.';
    else if (/Skill Rating cap/.test(w)) msg = 'Skill Rating cap. ' + esc(pl.n) + ' has Skill Rating ' + pl.s + ', but the team can take at most ' + Math.max(c.srRoom, 0) + ' and still fill its other places within ' + cap + '.';
    else if (/Max 6/.test(w)) msg = 'The team already has ' + (n.C + n.D) + ' Conqueror + Dominator players – 6 is the most allowed in a squad.';
    else if (/Top-tier/.test(w)) msg = 'Round 1 limit: the team already has 4 top-tier players (Conqueror + Dominator). It can buy more only in a 2nd round.';
    else if (/Apex/.test(w) && /limit/.test(w)) msg = 'Round 1 limit: only 1 Dominator Apex per team, and this team already has one.';
    else if (/Extra place/.test(w)) msg = 'Round 1: the extra place for a team without a Conqueror can only be a Dominator Core, not an Apex.';
    else if (/Dominator limit/.test(w)) msg = 'Round 1 limit: the team already has its full number of Dominators (' + n.D + ').';
    else if (/Conqueror limit/.test(w)) msg = 'Round 1 limit: only 1 Conqueror per team.';
    else if (/Elite limit/.test(w)) msg = 'Round 1 limit: the team already has 7 Rising Star Elite players.';
    else if (/Core limit/.test(w)) msg = 'Round 1 limit: the team already has 4 Rising Star Core players.';
    else if (/Rising Star limit/.test(w)) msg = 'The team already has 10 Rising Stars.';
    else msg = esc(w);
    var rows = [['Next bid', fmt(amt)], ['Points left', fmt(c.ptsLeft)], ['Empty places', places], ['Kept aside', fmt(resP) + ' × ' + Math.max(places - 1, 0) + ' = ' + fmt(resP * Math.max(places - 1, 0))], ['Highest bid allowed', fmt(Math.max(c.maxBid, 0))],
      ['Player Skill Rating', pl.s], ['Skill Rating room', Math.max(c.srRoom, 0) + ' (cap ' + cap + ')'], ['Con + Dom', (n.C + n.D) + ' / 6'], ['RS Elite / RS Core', n.RSE + ' / ' + n.RSC]];
    return { ok: c.ok, short: w, html: '<div class="wn"><div class="wnm ' + (c.ok ? 'y' : 'n') + '">' + (c.ok ? '✅ ' : '⛔ ') + msg + '</div><div class="wng">' + rows.map(function (r) { return '<div><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join('') + '</div></div>' };
  }
  function infoPop(title, html) {
    var el = document.getElementById('kaInfo');
    if (!el) {
      var css = document.createElement('style');
      css.textContent = '#kaInfo{position:fixed;inset:0;z-index:94;display:none;align-items:center;justify-content:center;background:rgba(4,8,18,.72);padding:14px}#kaInfo.show{display:flex}' +
        '#kaInfo .bx{position:relative;width:min(520px,96vw);max-height:92vh;overflow:auto;background:#121a2e;border:2px solid #f0c04c;border-radius:18px;padding:16px 16px 14px;color:#eef2f8}' +
        '#kaInfo h3{margin:0 40px 10px 0;font:800 20px "Saira Condensed","Arial Narrow",sans-serif;letter-spacing:.02em}#kaInfo .x{position:absolute;top:10px;right:10px;width:36px;height:36px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:#fff;font-size:17px}' +
        '.wnm{font:700 14px/1.4 Inter,sans-serif;padding:10px 12px;border-radius:12px;margin-bottom:10px}.wnm.n{background:rgba(229,72,77,.14);color:#ffb4b0}.wnm.y{background:rgba(61,220,132,.12);color:#9ff0c4}' +
        '.wng{display:grid;grid-template-columns:1fr 1fr;gap:6px}.wng div{background:rgba(255,255,255,.05);border-radius:10px;padding:6px 9px;font:600 11px Inter,sans-serif;color:#8e9bb3}.wng b{display:block;font:800 15px "Saira Condensed","Arial Narrow",sans-serif;color:#eef2f8}';
      document.head.appendChild(css);
      el = document.createElement('div'); el.id = 'kaInfo'; el.innerHTML = '<div class="bx"><button class="x" aria-label="Close">✕</button><h3></h3><div class="bd"></div></div>';
      el.onclick = function (e) { if (e.target === el || e.target.className === 'x') el.className = ''; };
      document.body.appendChild(el);
    }
    el.querySelector('h3').textContent = title; el.querySelector('.bd').innerHTML = html; el.className = 'show';
  }
  /* ---------- keep pictures on the device (sw.js), saved in small batches in the background, never while a player is being bid on */
  var WARMED = false;
  function warm(getS) {
    if (WARMED || !DATA || !('serviceWorker' in navigator)) return; WARMED = true;
    navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
      var seen = {}, list = [], i = 0; function add(u) { if (u && !seen[u]) { seen[u] = 1; list.push(u); } }
      DATA.teams.forEach(function (t) { add(t.logo); });
      ['xl/KNPL7-auction-backup.xlsx?v=2', 'xl/map.json?v=2', '../bidcast/knpl-logo.png', '../bidcast/tenvox-logo.png', '../bidcast/tenvox-logo-white.png', 'm/thuppan-head.png', 'm/shankaran-head.png', 'm/xbid-dark.png?v=2'].forEach(add);
      var s0 = getS && getS(); ((s0 && s0.next) || []).forEach(function (id) { add(photo(id)); });
      Object.keys(P).forEach(function (id) { add(photo(id)); });
      function step() {
        if (i >= list.length) return;
        var s = getS && getS(); if (s && s.phase === 'bidding') return setTimeout(step, 2500);
        var b = list.slice(i, i + 6), ch = new MessageChannel(), done = false; i += 6;
        function next() { if (done) return; done = true; setTimeout(step, 300); }
        ch.port1.onmessage = next; setTimeout(next, 20000);
        try { (reg.active || navigator.serviceWorker.controller).postMessage({ warm: b }, [ch.port2]); } catch (e) { done = true; }
      }
      setTimeout(step, 2000);
    }).catch(function () {});
  }

  return { catPop: catPop, roundSum: roundSum, lastRound: lastRound, warm: warm, whyNot: whyNot, infoPop: infoPop, daysHTML: daysHTML, availDays: availDays, fitNames: fitNames, availLoad: availLoad, avail: avail, availHTML: availHTML, partial: partial, partialAlert: partialAlert, soldFx: soldFx, lotWheel: lotWheel, keepAlive: keepAlive, spons: spons, sspot: sspot, spotHTML: spotHTML, MASCOT: MASCOT, talk: talk, grade: grade, auctionBuys: auctionBuys, modeTag: modeTag, PINFO: PINFO, poster: poster, board: board, fit: fit, nextRound: nextRound, parts: parts, form: form, trend: trend, keys: keys, spot: spot, four: four, cards: cards, API: API, PRACT: PRACT, k: k, link: link, load: load, fmt: fmt, esc: esc, photo: photo, team: team, catS: catS, toast: toast, Conn: Conn, connPill: connPill, stepName: stepName };
})();
