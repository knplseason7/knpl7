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
  var WS = API.replace(/^https/, 'wss') + '/ws';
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
    this.status = function (s) { self.st = s; if (opts.onStatus) opts.onStatus(s, self.rtt, self.mode); };
    this.open();
    setInterval(function () { self.ping(); }, 3000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && (!self.ws || self.ws.readyState > 1) && self.mode === 'ws') self.open(); });
    window.addEventListener('online', function () { self.fails = 0; self.mode = 'ws'; self.open(); });
  }
  Conn.prototype.now = function () { return Date.now() + this.offset; };
  Conn.prototype.open = function () {
    var self = this, o = this.opts;
    if (this.closedByKick) return;
    try { if (this.ws) { this.ws.onclose = null; this.ws.close(); } } catch (e) {}
    this.status('connecting');
    var ws; try { ws = new WebSocket(WS); } catch (e) { return this.retry(); }
    this.ws = ws;
    var t0 = Date.now(), opened = false;
    ws.onopen = function () { opened = true; self.fails = 0; self.mode = 'ws'; if (o.role && o.role !== 'view') ws.send(JSON.stringify({ t: 'hello', role: o.role, code: o.code })); self.status('online'); self.ping(); };
    ws.onmessage = function (e) { var m; try { m = JSON.parse(e.data); } catch (x) { return; } self.handle(m); };
    ws.onclose = function (e) { if (e.code === 4000) { self.closedByKick = true; self.status('kicked'); return; } self.retry(); };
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
      .then(function () { setTimeout(function () { self.poll(); }, 1000); });
  };
  Conn.prototype.handle = function (m) {
    if (m.t === 'pong') { this.rtt = Date.now() - m.c; this.offset = m.now - (m.c + this.rtt / 2); this.status(this.mode === 'ws' ? 'online' : 'online-http'); return; }
    if (m.t === 'state') { if (!this.state || m.v >= this.state.v || m.fx) { this.state = m; if (this.opts.onState) this.opts.onState(m); } return; }
    if (m.t === 'auth' && m.ok) this.authed = true;
    if (m.t === 'kicked') { this.closedByKick = true; }
    if (this.opts.onMsg) this.opts.onMsg(m);
  };
  Conn.prototype.ping = function () { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify({ t: 'ping', c: Date.now(), rtt: this.rtt })); };
  Conn.prototype.send = function (m) {
    var self = this;
    if (this.ws && this.ws.readyState === 1) { this.ws.send(JSON.stringify(m)); return; }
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
    var places = E.SQUAD - tm.squad.length, res = E.PTS_RES * Math.max(places - 1, 0);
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
  return { parts: parts, form: form, trend: trend, keys: keys, spot: spot, four: four, cards: cards, API: API, PRACT: PRACT, k: k, link: link, load: load, fmt: fmt, esc: esc, photo: photo, team: team, catS: catS, toast: toast, Conn: Conn, connPill: connPill, stepName: stepName };
})();
