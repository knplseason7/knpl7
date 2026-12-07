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
/* KNPL-7 auction contests on the live page: KNPL Legion 14 · Bid Prophet · Pavilion Pick. No login: name + mobile saved in this browser. */
(function () {
  var PRACT = /[?&]room=practice\b/.test(location.search);
  var API = 'https://knpl7-finance-api.sobhapremierleague2020.workers.dev/auction' + (PRACT ? '-practice' : '');
  var MODE = window.KC_MODE || 'live', LS = 'knplc7' + (window.KC_DEMO ? 'demo' : PRACT ? 'p' : ''), U = null, ME = null, INFO = null, S = null, TAB = (window.KC_MODE === 'legion' ? 'legion' : 'predict'), OPEN = false, PICK = { team: null, ids: [] }, FIL = 'all', Q = '', TMR = null, BOARD = null, PRED = { bid: null, team: null }, LASTPID = null;
  try { U = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) {}
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n) { return Number(n).toLocaleString('en-IN'); };
  function api(path, body) {
    if (window.KC_DEMO) return DEMO.api(path, body);
    var o = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({}, body, U ? { mobile: U.mobile, tok: U.tok } : {})) } : {};
    var url = API + path + (body ? '' : (path.indexOf('?') < 0 ? '?' : '&') + (U ? 'm=' + U.mobile + '&tok=' + U.tok + '&' : '') + 't=' + Date.now());
    return fetch(url, o).then(function (r) { return r.json(); }).catch(function () { return { ok: false, error: 'No connection – please try again.' }; });
  }
  var css = '#kcb{position:fixed;right:14px;bottom:' + (PRACT ? 40 : 14) + 'px;z-index:60;background:linear-gradient(135deg,#f0c04c,#e8923a);color:#1a1200;border:0;border-radius:999px;padding:12px 18px;font:800 14px Inter,system-ui,sans-serif;letter-spacing:.04em;box-shadow:0 6px 24px rgba(240,192,76,.45);cursor:pointer}' +
    '#kcb small{display:block;font:600 10px Inter,sans-serif;opacity:.8;letter-spacing:.02em}' +
    '#kc{position:fixed;inset:0;top:' + (window.KC_MODE === 'legion' ? 59 : 0) + 'px;z-index:100;background:#05080e;color:#eef2f7;font:15px/1.45 Inter,system-ui,sans-serif;display:none;flex-direction:column}#kc.on{display:flex}' +
    '#kc .kh{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid #223}#kc .kh b{font:800 17px "Barlow Condensed",Inter,sans-serif;letter-spacing:.08em;color:#f0c04c;flex:1}' +
    '#kc .kx{background:#1c2433;color:#fff;border:0;border-radius:8px;padding:8px 12px;font-weight:700;cursor:pointer}' +
    '#kc .kt{display:flex;gap:6px;padding:8px 10px;overflow-x:auto;border-bottom:1px solid #223}#kc .kt button{flex:none;background:#141b28;color:#aab;border:1px solid #2a3550;border-radius:999px;padding:8px 14px;font-weight:700;cursor:pointer}#kc .kt button.on{background:#f0c04c;color:#1a1200;border-color:#f0c04c}' +
    '#kc .kb{box-sizing:border-box;flex:1;overflow:auto;padding:14px;max-width:760px;width:100%;margin:0 auto}' +
    '#kc h3{margin:0 0 4px;font:800 22px "Barlow Condensed",Inter,sans-serif;letter-spacing:.04em;color:#f0c04c}#kc p.s{margin:0 0 12px;color:#9aa7bd;font-size:13px}' +
    '#kc .card{background:#111826;border:1px solid #243049;border-radius:12px;padding:12px;margin:10px 0}' +
    '#kc input[type=text],#kc input[type=tel],#kc input[type=number]{width:100%;box-sizing:border-box;background:#0b1019;color:#fff;border:1px solid #33425f;border-radius:10px;padding:12px;font-size:16px;margin:6px 0}' +
    '#kc .btn{background:#13d080;color:#04210f;border:0;border-radius:10px;padding:13px 18px;font:800 15px Inter,sans-serif;cursor:pointer;width:100%;margin-top:8px}#kc .btn[disabled]{background:#2a3550;color:#778;cursor:not-allowed}#kc .btn.g{background:#1c2433;color:#fff}' +
    '#kc .tg{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}#kc .tt{background:#141b28;border:1px solid #2a3550;border-radius:10px;padding:8px;text-align:center;cursor:pointer;font-size:12px;font-weight:600;color:#dde}#kc .tt img{width:38px;height:38px;object-fit:contain;display:block;margin:0 auto 4px}#kc .tt.on{border-color:#f0c04c;background:#2a2410}' +
    '#kc .st{position:sticky;top:-14px;z-index:3;background:#05080e;padding:8px 0;display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}#kc .st span{background:#141b28;border:1px solid #2a3550;border-radius:8px;padding:5px 9px;font-size:12px;font-weight:700}#kc .st span.ok{border-color:#13d080;color:#13d080}#kc .st span.bad{border-color:#ff5a5a;color:#ff7a7a}' +
    '#kc .pl{display:flex;align-items:center;gap:10px;padding:7px 4px;border-bottom:1px solid #1b2538;cursor:pointer}#kc .pl img{width:36px;height:36px;border-radius:50%;object-fit:cover;background:#222}#kc .pl .n{flex:1;font-weight:600}#kc .pl .n i{display:block;font-style:normal;font-weight:500;font-size:11px;color:#8a97ad}#kc .pl b{font-size:12px;color:#f0c04c}#kc .pl.sel{background:#16301f}#kc .pl.fix{opacity:.7;cursor:default}#kc .pl.off{opacity:.35}' +
    '#kc .fl{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}#kc .fl button{background:#141b28;color:#aab;border:1px solid #2a3550;border-radius:8px;padding:6px 10px;font-weight:700;font-size:12px;cursor:pointer}#kc .fl button.on{background:#2a3550;color:#fff}' +
    '#kc table{width:100%;border-collapse:collapse;font-size:13px}#kc td,#kc th{padding:6px 4px;border-bottom:1px solid #1b2538;text-align:left}#kc th{color:#8a97ad;font-size:11px;text-transform:uppercase}#kc .me td{background:#16301f}' +
    '#kc .big{font:800 30px "Barlow Condensed",Inter,sans-serif;color:#f0c04c}#kc .mu{color:#8a97ad;font-size:12px}#kc .err{color:#ff7a7a;font-weight:700;margin-top:6px}' +
    '#kc .step{display:flex;gap:6px;margin:6px 0}#kc .step button{flex:1;background:#1c2433;color:#fff;border:1px solid #33425f;border-radius:8px;padding:9px 4px;font-weight:700;cursor:pointer}';
  css += '@keyframes kcp{0%,100%{box-shadow:0 0 0 0 rgba(240,192,76,.55)}50%{box-shadow:0 0 0 12px rgba(240,192,76,0)}}@keyframes kcl{0%,100%{opacity:1}50%{opacity:.45}}' +
    '#kcb{animation:kcp 1.8s infinite}' +
    '#kc{background:radial-gradient(120% 60% at 50% 0,#1c1450 0,#0a0f24 45%,#05080e 100%)}' +
    '#kc .kz-hero{border-radius:16px;padding:18px 16px;margin:0 0 12px;background:linear-gradient(135deg,#6a2cf0,#e8467c 55%,#f0a43a);color:#fff;text-align:center;position:relative;overflow:hidden}' +
    '#kc .kz-hero:after{content:"🏏";position:absolute;right:-6px;bottom:-14px;font-size:70px;opacity:.18;transform:rotate(-20deg)}' +
    '#kc .kz-t{font:800 24px/1.1 "Barlow Condensed",Inter,sans-serif;letter-spacing:.06em}#kc .kz-s{font-weight:700;font-size:14px;margin-top:6px}#kc .kz-ml{font-size:12.5px;opacity:.92;margin-top:5px}' +
    '#kc .kz-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0}#kc .kz-steps div{background:#141b2e;border:1px solid #2a3550;border-radius:12px;padding:10px 6px;text-align:center;font-size:12px;font-weight:700}#kc .kz-steps b{display:block;font-size:22px;margin-bottom:2px}' +
    '#kc .kz-card{border-radius:14px;padding:13px;margin:10px 0;color:#fff}#kc .kz-card h4{margin:0 0 3px;font:800 20px "Barlow Condensed",Inter,sans-serif;letter-spacing:.05em}#kc .kz-card p{margin:0 0 8px;font-size:13px;opacity:.95}' +
    '#kc .kz-bp{background:linear-gradient(135deg,#4a2bd1,#8a3df0)}#kc .kz-pp{background:linear-gradient(135deg,#0c8a74,#17c28a)}' +
    '#kc .kz-ch{display:flex;gap:6px;flex-wrap:wrap}#kc .kz-ch span{background:rgba(255,255,255,.18);border-radius:999px;padding:4px 10px;font-size:12px;font-weight:800}' +
    '#kc .kz-live{border-radius:12px;padding:10px 12px;margin:0 0 10px;font-weight:800;line-height:1.4}#kc .kz-live.on{background:linear-gradient(90deg,#c2185b,#f0583a);color:#fff}#kc .kz-live.on i{animation:kcl 1s infinite;font-style:normal}#kc .kz-live.off{background:#16203a;border:1px dashed #3b4a73;color:#c8d2e8}' +
    '#kc .kz-sc{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:8px;margin:10px 0}#kc .kz-sc div{border-radius:12px;padding:10px;text-align:center;color:#fff}#kc .kz-sc small{display:block;font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;opacity:.9}#kc .kz-sc b{font:800 26px "Barlow Condensed",Inter,sans-serif}' +
    '#kc .kz-sc .a small{color:#3a2a00;opacity:1}#kc .kz-sc .a{background:linear-gradient(135deg,#e8923a,#f0c04c);color:#1a1200}#kc .kz-sc .b{background:linear-gradient(135deg,#4a2bd1,#8a3df0)}#kc .kz-sc .c{background:linear-gradient(135deg,#0c8a74,#17c28a)}' +
    '#kc .kz-bid{font:800 44px "Barlow Condensed",Inter,sans-serif;color:#f0c04c;text-align:center;line-height:1;margin:4px 0}' +
    '#kc .step button{background:#2a1f66;border-color:#5a49b8;font-size:15px;padding:12px 2px}#kc .tt{border-width:2px;padding:10px 6px}#kc .tt.on{background:#0f3a2c;border-color:#13d080;box-shadow:0 0 0 2px #13d08066}' +
    '#kc .btn.go{background:linear-gradient(135deg,#13d080,#9be34d);font-size:17px;padding:15px;box-shadow:0 6px 18px #13d08044}' +
    '#kc .kt button.on{background:linear-gradient(135deg,#f0c04c,#e8923a);color:#1a1200;border-color:#f0c04c}' +
    '#kcpr{position:fixed;left:0;right:0;top:0;z-index:59;background:linear-gradient(90deg,#6a2cf0,#e8467c,#f0a43a);color:#fff;display:none;align-items:center;gap:10px;padding:8px 12px;font:700 13px Inter,system-ui,sans-serif}#kcpr b{flex:1}#kcpr button{border:0;border-radius:999px;padding:7px 14px;font-weight:800;cursor:pointer}#kcpr .g{background:#fff;color:#5b21d6}#kcpr .x{background:transparent;color:#fff;padding:7px 8px}';

  /* ---------- DEMO mode (predict-demo.html): simulated players and fans, nothing is sent to the server or saved */
  var DEMO = !window.KC_DEMO ? null : (function () {
    var D = { me: { bid: 0, team: 0 }, preds: [], live: null, cur: null, sold: {}, left: 0, n: 0, fans: [['Anand K', 41], ['Sreejith M', 37], ['Vishnu P', 33], ['Hari R', 29], ['Mohan T', 24], ['Gopan S', 18], ['Ravi V', 12]].map(function (f, i) { return { name: f[0], m: '98470' + (10000 + i * 1111), pts: f[1], exact: Math.round(f[1] / 9) }; }), pool: null, timer: null };
    function pickPool() {   // the REAL auction order: Dominators highest Skill Rating first, then Rising Star Elite highest first, then Rising Star Core in random order (owners and drafted players are not in the pool)
      var st = KEngine.init(KA.DATA), core = st.pools.RSC1.slice();
      for (var i = core.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), t = core[i]; core[i] = core[k]; core[k] = t; }
      return st.pools.DOM1.concat(st.pools.RSE1, core);
    }
    function openOf(id) { return KEngine.CAT[KA.P[id].c].bp; }
    function label(id) { var c = KA.P[id].c; return KEngine.CAT[c].g !== 'R' ? 'Dominator round' : c === 'Rising Star Elite' ? 'Rising Star Elite round' : 'Rising Star Core round (random pick)'; }
    function nextPlayer() {
      if (!D.pool) D.pool = pickPool();
      var id = D.pool[D.n % D.pool.length]; D.n++;
      D.live = id; D.cur = { pid: id, open: openOf(id) }; D.left = 20; S = { cur: D.cur, sold: D.sold }; refresh(true);
    }
    function sell() {
      var id = D.live, open = D.cur.open, amt = Math.round(open * (1.2 + Math.random() * 2.2) / 100) * 100, team = Math.floor(Math.random() * KA.DATA.teams.length);
      D.sold[id] = { amt: amt, team: team, step: 'BID' };
      var bp = D.preds.filter(function (x) { return x.pid === id; }), pb = bp.filter(function (x) { return x.k === 'bid'; })[0], pt = bp.filter(function (x) { return x.k === 'team'; })[0];
      if (pb) { var d = Math.abs(pb.val - amt) / amt; D.me.bid += d === 0 ? 10 : d <= .05 ? 6 : d <= .1 ? 3 : 0; }
      if (pt && pt.val === team) D.me.team += 5;
      D.fans.forEach(function (f) { var g = [0, 3, 6, 10][Math.floor(Math.random() * 4)] + (Math.random() < .3 ? 5 : 0); f.pts += g; if (g === 10) f.exact++; });
      D.live = null; D.cur = null; S = { cur: null, sold: D.sold }; D.left = 6; refresh(true);
    }
    function tick() {
      if (!U) return; D.left--;
      var el = document.getElementById('kcd'); if (el) el.textContent = D.left > 0 ? D.left + 's' : '';
      if (D.left <= 0) { if (D.live) sell(); else nextPlayer(); }
    }
    function rank(list, key, mine) { var s = list.slice().sort(function (a, b) { return b[key] - a[key]; }), i = s.findIndex(function (x) { return x.me; }); return i + 1; }
    function board() {
      var me = { name: U.name, m: U.mobile, pts: D.me.bid + D.me.team, exact: D.preds.filter(function () { return false; }).length, me: true };
      var all = D.fans.map(function (f) { return { name: f.name, m: f.m, pts: f.pts, exact: f.exact, bid: Math.round(f.pts * .65), team: Math.round(f.pts * .35), bidExact: f.exact }; });
      all.push({ name: U.name, m: U.mobile, pts: D.me.bid + D.me.team, exact: 0, bid: D.me.bid, team: D.me.team, bidExact: 0, me: true });
      var by = function (k) { return all.slice().sort(function (a, b) { return b[k] - a[k]; }); };
      return { ok: true, people: all.length, comb: by('pts'), bid: by('bid'), team: by('team'), legion: [], _r: { bid: by('bid').findIndex(function (x) { return x.me; }) + 1, team: by('team').findIndex(function (x) { return x.me; }) + 1 } };
    }
    return {
      label: label,
      start: function () { clearInterval(D.timer); D.timer = setInterval(tick, 1000); if (!D.live && U) nextPlayer(); },
      api: function (path, body) {
        var res = function (o) { return Promise.resolve(o); };
        if (path === '/c/join') { var m = String(body.mobile || '').replace(/\D/g, ''); if (!String(body.name || '').trim()) return res({ ok: false, error: 'Please enter your name.' }); if (m.length < 10) return res({ ok: false, error: 'Enter your 10-digit mobile number.' }); return res({ ok: true, name: body.name.trim(), mobile: m.slice(-10), tok: 'demo' }); }
        if (path === '/c/info') return res({ ok: true, pool: [] });
        if (path === '/c/me') { var b = board(); return res({ ok: true, me: { bid: D.me.bid, team: D.me.team, rankBid: b._r.bid, rankTeam: b._r.team }, live: D.live, preds: D.preds, open: false, legion: null }); }
        if (path === '/c/board') return res(board());
        if (path === '/c/pred') {
          if (!D.live || D.live !== body.pid) return res({ ok: false, error: 'The window for this player has closed.' });
          D.preds = D.preds.filter(function (x) { return x.pid !== body.pid; }); D.preds.push({ pid: body.pid, k: 'bid', val: body.bid }); if (body.team != null) D.preds.push({ pid: body.pid, k: 'team', val: body.team });
          return res({ ok: true });
        }
        return res({ ok: false, error: 'Not available in the demo.' });
      }
    };
  })();
  css += '#kc .kb.fit{overflow:hidden;display:flex;flex-direction:column;padding:8px 10px;max-width:1120px;min-height:0}#kc .kb.fit>*{min-width:0}' +
    '#kc .kt{padding:6px 8px}#kc .kt button{padding:7px 12px}#kc .kh{padding:8px 12px}' +
    '.kzp{display:flex;flex-direction:column;gap:6px;flex:1;min-height:0}' +
    '.kzcols{display:grid;gap:8px;flex:1;min-height:0;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}' +
    '.kzl,.kzr{min-height:0;min-width:0;display:flex;flex-direction:column}' +
    '#kc .kz-sc{margin:0;gap:6px}#kc .kz-sc div{padding:5px 6px}#kc .kz-sc b{font-size:clamp(18px,4vh,26px)}#kc .kz-sc small{font-size:9.5px}' +
    '#kc .kz-live{margin:0;padding:6px 10px;font-size:13px}' +
    '#kc .kzl .card{margin:0;padding:8px 10px}' +
    '#kc .kz-bid{font-size:clamp(30px,7vh,46px)}#kc .step{margin:2px 0 0}#kc .step button{padding:clamp(6px,1.6vh,12px) 2px;font-size:14px}' +
    '#kc .kzr .tg{flex:1;min-height:0;display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:minmax(0,1fr);gap:5px}' +
    '#kc .kzr .tt{padding:3px 2px;font-size:10px;line-height:1.1;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;min-height:0}#kc .kzr .tt img{height:clamp(18px,4.2vh,34px);width:auto;max-width:90%;object-fit:contain;margin:0 0 2px}' +
    '#kc .kzr .btn{margin-top:6px;padding:clamp(9px,2vh,14px)}#kc .kzr .lb{font-size:12px;color:#9aa7bd;margin:0 0 4px}' +
    '#kc .kz-wait{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:6px;background:#111826;border:1px dashed #3b4a73;border-radius:14px;padding:12px;grid-row:1/3}#kc .kz-wait b{font-size:18px}' +
    '#kc .kz-last{font-size:12px;color:#9aa7bd;background:#111826;border-radius:10px;padding:6px 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#kc .kzj,#kc .kzh{display:grid;gap:8px;grid-template-columns:minmax(0,1fr);flex:1;min-height:0;align-content:start}' +
    '#kc .kz-hero{padding:clamp(8px,2vh,16px) 12px;margin:0}#kc .kz-t{font-size:clamp(18px,4.2vh,26px)}#kc .kz-s{font-size:clamp(11px,1.8vh,14px);margin-top:3px}#kc .kz-ml{font-size:clamp(10px,1.6vh,12.5px);margin-top:3px}' +
    '#kc .kz-steps{margin:0;gap:6px}#kc .kz-steps div{padding:6px 4px;font-size:clamp(10px,1.6vh,12px)}#kc .kz-steps b{font-size:clamp(14px,2.6vh,20px)}' +
    '#kc .kz-card{margin:0;padding:clamp(6px,1.4vh,12px) 12px}#kc .kz-card h4{font-size:clamp(15px,2.6vh,19px)}#kc .kz-card p{font-size:clamp(11px,1.7vh,13px);margin:2px 0 5px}#kc .kz-ch span{font-size:clamp(10px,1.6vh,12px);padding:3px 8px}' +
    '#kc .kzj input{margin:3px 0;padding:clamp(8px,1.8vh,12px)}#kc .kzj .btn{margin-top:4px;padding:clamp(10px,2vh,15px)}#kc .kzj .err{margin:2px 0}' +
    '#kc .kzj .mu,#kc .kzh .mu{font-size:11px}#kc .kzside{display:flex;flex-direction:column;gap:8px;min-height:0}' +
    '#kc .seg{display:flex;gap:6px;margin:0 0 6px}#kc .seg button{flex:1;background:#141b28;color:#aab;border:1px solid #2a3550;border-radius:10px;padding:7px 4px;font-weight:800;font-size:12px;cursor:pointer}#kc .seg button.on{background:linear-gradient(135deg,#f0c04c,#e8923a);color:#1a1200;border-color:#f0c04c}' +
    '#kc .kzb{flex:1;min-height:0;overflow:auto}#kc .kzb td,#kc .kzb th{padding:clamp(3px,.9vh,7px) 4px}' +
    '#kc .kz-p{font-size:clamp(11px,1.7vh,13px);color:#c9d2e6;margin-top:2px}' +
    '@media(max-height:700px){#kc .kzp>.kz-live,#kc .kzr .lb{display:none}#kc .kz-sc small{font-size:9px}#kc .kz-sc div{padding:3px 4px}#kc .kz-sc b{font-size:20px}#kc .kzr .tg{grid-template-columns:repeat(6,1fr)}#kc .kzl .card{padding:6px 8px}#kc .kzl .card>.mu{display:none}#kc .kz-bid{font-size:30px}}' +
    '@media(max-height:700px) and (min-width:860px){#kc .kzr .tg{grid-template-columns:repeat(8,1fr)}}' +
    '#kc .kzside>*{flex-shrink:0}@media(max-height:760px) and (max-width:859px){#kc .kzh .kz-hero{display:none}}' +
    '@media(max-height:660px){#kc .kz-ml,#kc .kz-card p{display:none}#kc .kz-s{display:none}}' +
    '@media(max-height:560px){#kc .kz-steps span{display:none}#kc .kz-live{display:none}}' +
    '@media(min-width:860px){#kc .kzcols{grid-template-columns:minmax(0,.9fr) minmax(0,1.3fr);grid-template-rows:minmax(0,1fr)}#kc .kz-wait{grid-row:auto;grid-column:1/3}#kc .kzr .tg{grid-template-columns:repeat(8,1fr)}#kc .kzj,#kc .kzh{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);align-content:center}#kc .kz-bid{font-size:clamp(36px,9vh,56px)}#kc .kzl .card{flex:1;display:flex;flex-direction:column;justify-content:center}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var btn = document.createElement('button'); btn.id = 'kcb'; btn.innerHTML = '🏆 PLAY &amp; WIN · FREE<small>Bid Prophet · Pavilion Pick</small>'; btn.onclick = open; document.body.appendChild(btn);
  /* auto-publish: the two auction-day contests appear on the live page at 8:00 AM IST, 12 Dec 2026 (practice room: always, for testing) */
  var LIVE_AT = Date.UTC(2026, 11, 12, 2, 30);
  var pr = document.createElement('div'); pr.id = 'kcpr'; pr.innerHTML = '<b>🎯 Predict each player\'s final bid &amp; the team he joins. Free to play, top scorers win!</b><button class="g" id="kcpg">Play now</button><button class="x" id="kcpx" aria-label="Hide">✕</button>'; if (MODE === 'live' && !window.KC_DEMO) document.body.appendChild(pr);
  var PRHID = false; pr.addEventListener('click', function (e) { if (e.target.id === 'kcpg') open(); if (e.target.id === 'kcpx') { PRHID = true; pr.style.display = 'none'; } });
  function pubCheck() { var on = MODE === 'legion' || PRACT || window.KC_DEMO || Date.now() >= LIVE_AT; btn.style.display = on && !window.KC_DEMO ? '' : 'none'; pr.style.display = (on && !PRHID && MODE === 'live' && !OPEN) ? 'flex' : 'none'; }
  if (MODE === 'live') { pubCheck(); setInterval(pubCheck, 15000); if (window.KC_DEMO) DEMO.start(); } else btn.style.display = 'none';
  var box = document.createElement('div'); box.id = 'kc'; box.innerHTML = '<div class="kh"><b>KNPL-7 · PLAY &amp; WIN</b><button class="kx" id="kcx">Close ✕</button></div><div class="kt" id="kct"></div><div class="kb" id="kcbd"></div>'; document.body.appendChild(box);
  $('kcx').onclick = close; if (MODE === 'legion') { $('kcx').style.display = 'none'; document.querySelector('#kc .kh').style.display = 'none'; var hh = document.querySelector('.hd'); if (hh) box.style.top = hh.offsetHeight + 'px'; setTimeout(open, 50); setInterval(function () { fetch(API + '/state?t=' + Date.now()).then(function (r) { return r.json(); }).then(function (x) { S = x.state || x; if (OPEN && U && TAB === 'legion' && ME && ME.legion) draw(); }).catch(function () {}); }, 15000); }
  function open() { OPEN = true; box.className = 'on'; pr.style.display = 'none'; if (MODE !== 'legion') document.body.style.overflow = 'hidden'; refresh(); clearInterval(TMR); TMR = setInterval(function () { if (OPEN && U && TAB !== 'legion') refresh(true); }, 6000); }
  function close() { OPEN = false; box.className = ''; document.body.style.overflow = ''; clearInterval(TMR); pubCheck(); }
  function refresh(soft) {
    if (!U) return draw();
    Promise.all([api('/c/me'), INFO ? Promise.resolve(INFO) : api('/c/info'), TAB === 'board' ? api('/c/board') : Promise.resolve(BOARD)]).then(function (r) {
      if (r[0].rejoin) { U = null; try { localStorage.removeItem(LS); } catch (e) {} return draw(); }
      ME = r[0]; INFO = r[1]; BOARD = r[2]; if (!soft || TAB !== 'legion') draw();
    });
  }
  function tabs() {
    var t = MODE === 'legion' ? [['legion', '🛡 KNPL Legion 14'], ['board', '🏅 Leaderboard']] : [['predict', '🎯 Predict'], ['how', '📖 How to play'], ['board', '🏅 Leaderboard']];
    $('kct').innerHTML = U ? t.map(function (x) { return '<button data-t="' + x[0] + '" class="' + (TAB === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') : '';
    [].forEach.call($('kct').querySelectorAll('button'), function (b) { b.onclick = function () { TAB = b.getAttribute('data-t'); refresh(); }; });
  }
  function draw() {
    tabs(); var bd = $('kcbd'); bd.className = 'kb' + (MODE === 'legion' ? '' : ' fit');
    if (!U) return drawJoin(bd);
    if (!ME || !INFO) { bd.innerHTML = '<p class="mu">Loading…</p>'; return; }
    if (TAB === 'legion') drawLegion(bd); else if (TAB === 'how') drawHow(bd); else if (TAB === 'predict') drawPredict(bd); else drawBoard(bd);
  }
  function HOWHTML() {
    return '<div class="kz-hero"><div class="kz-t">PREDICT THE AUCTION.<br>WIN BRAGGING RIGHTS!</div><div class="kz-s">Guess the final bid. Pick the team. Climb the leaderboard.</div><div class="kz-ml">ലേലം പ്രവചിക്കൂ: അവസാന ബിഡും ടീമും ഊഹിച്ച് ലീഡർബോർഡിൽ മുന്നിലെത്തൂ!</div></div>' +
      '<div class="kz-steps"><div><b>1️⃣</b>Join with name &amp; mobile<br><span class="mu">പേരും മൊബൈലും</span></div><div><b>2️⃣</b>Predict when a player is called<br><span class="mu">കളിക്കാരൻ വരുമ്പോൾ പ്രവചിക്കൂ</span></div><div><b>3️⃣</b>Watch your points grow<br><span class="mu">പോയിന്റ് കൂടുന്നത് കാണൂ</span></div></div>' +
      '<div class="kz-card kz-bp"><h4>🎯 BID PROPHET</h4><p>Guess the final bid of each player.<br><span style="opacity:.85">ഓരോ കളിക്കാരന്റെയും അവസാന ബിഡ് ഊഹിക്കൂ.</span></p><div class="kz-ch"><span>Exact = 10 pts</span><span>Within 5% = 6</span><span>Within 10% = 3</span></div></div>' +
      '<div class="kz-card kz-pp"><h4>🏏 PAVILION PICK</h4><p>Pick the team that gets the player.<br><span style="opacity:.85">കളിക്കാരൻ ഏത് ടീമിലേക്ക് പോകും?</span></p><div class="kz-ch"><span>Right team = 5 pts</span></div></div>';
  }
  function drawHow(bd) {
    bd.innerHTML = '<div class="kzh"><div class="kzside">' + HOWHTML() + '</div><div class="kzside"><div class="kz-card" style="background:#141b2e;border:1px solid #2a3550"><h4 style="color:#f0c04c">WHEN CAN I PREDICT?</h4><div class="kz-p">A window opens as soon as the auctioneer calls a player. It closes at the first bid. You can change your pick until then.</div></div><div class="kz-card" style="background:#141b2e;border:1px solid #2a3550"><h4 style="color:#f0c04c">WHO WINS?</h4><div class="kz-p">The fans with the most points at the end of the auction. Tie: most exact bids, then the earlier entry. Winners are confirmed by phone. One entry per mobile number.</div></div><button class="btn go" id="khp" style="margin-top:2px">🎯 Start predicting</button></div></div>';
    $('khp').onclick = function () { TAB = 'predict'; refresh(); };
  }
  function drawJoin(bd) {
    bd.innerHTML = (MODE === 'legion' ? '<h3>🛡 KNPL Legion 14</h3><p class="s">Pick a KNPL-7 team and build its 14 from the auction pool. On auction day, the closest match to the real squad wins. Just your name and mobile number – no password. We remember you on this browser.</p>' :
      '<div class="kzj"><div class="kzside">' + HOWHTML() + '</div><div class="kzside" style="justify-content:center">') +
      '<input type="text" id="kn" placeholder="Your name" maxlength="40" autocomplete="name"><input type="tel" id="km" placeholder="Mobile number (10 digits)" maxlength="14" autocomplete="tel"><div class="err" id="ke"></div><button class="btn go" id="kj">🚀 Join free &amp; start playing</button><p class="mu">Winners are confirmed by phone. One entry per mobile number.</p>' + (MODE === 'legion' ? '' : '</div></div>');
    $('kj').onclick = function () {
      $('kj').disabled = true; api('/c/join', { name: $('kn').value, mobile: $('km').value }).then(function (r) {
        $('kj').disabled = false; if (!r.ok) return $('ke').textContent = r.error;
        U = { name: r.name, mobile: r.mobile, tok: r.tok }; try { localStorage.setItem(LS, JSON.stringify(U)); } catch (e) {} refresh();
      });
    };
  }
  /* ---------- Legion 14 */
  var P = function () { return KA.P; }, TM = function (i) { return KA.DATA.teams[i]; };
  function rules(team, ids) {
    var all = TM(team).init.map(function (x) { return x.id; }).concat(ids), sr = 0, top = 0, rs = 0;
    all.forEach(function (id) { var p = P()[id]; sr += p.s; if (KEngine.CAT[p.c].g === 'R') rs++; else top++; });
    return { n: all.length, sr: sr, top: top, rs: rs, ok: all.length === 14 && sr <= 560 && top <= 6 && rs >= 8 };
  }
  function drawLegion(bd) {
    var lg = ME.legion;
    if (lg) {
      var team = TM(lg.team), init = team.init.map(function (x) { return x.id; });
      var row = function (id, fixed) { var r = resultOf(id), tag = fixed ? '<b>Owner/Draft</b>' : r === 'hit' ? '<b style="color:#13d080">✓ bought by ' + esc(team.n.split(' ')[0]) + '</b>' : r === 'miss' ? '<b style="color:#ff7a7a">✗ went elsewhere</b>' : '<b class="mu">waiting</b>'; var p = P()[id]; return '<div class="pl' + (fixed ? ' fix' : '') + '"><img src="' + KA.photo(id) + '" alt=""><div class="n">' + esc(p.n) + '<i>' + esc(p.c) + ' · SR ' + p.s + '</i></div>' + tag + '</div>'; };
      bd.innerHTML = '<h3>Your Legion 14 is locked ✅</h3><div class="card"><div style="display:flex;gap:10px;align-items:center"><img src="' + team.logo + '" style="width:44px;height:44px;object-fit:contain"><div><b>' + esc(team.n) + '</b><div class="mu">Your predicted squad</div></div></div><div class="big">' + lg.hit + ' / 11 matched' + '</div><div class="mu">' + (lg.rank ? 'Rank ' + lg.rank + ' of ' + lg.of + ' entries (live)' : '') + ' · Winner = closest match to the final squad.</div></div>' +
        '<div class="card">' + init.map(function (id) { return row(id, true); }).join('') + lg.picks.map(function (id) { return row(id, false); }).join('') + '</div>';
      return;
    }
    if (!ME.open) { bd.innerHTML = '<h3>Legion 14 entries are closed</h3><p class="s">The auction has started, so new squads cannot be submitted. You can still play Bid Prophet and Pavilion Pick, and follow the leaderboard.</p>'; return; }
    if (PICK.team == null) {
      bd.innerHTML = '<h3>🛡 KNPL Legion 14</h3><p class="s">Step 1 · Choose the team you will build. Its owner and drafted players come ready; you pick the other 11 from the auction pool. Skill cap 560 (owner and drafted players count, you build with the balance) · max 6 Conqueror+Dominator · min 8 Rising Star. One entry only – no changes after submit.</p><div class="tg">' +
        KA.DATA.teams.map(function (t, i) { var off = (ME.blocked || []).indexOf(i) >= 0; return '<div class="tt' + (off ? ' off' : '') + '" data-i="' + i + '"' + (off ? ' style="opacity:.38;filter:grayscale(.8)"' : '') + '><img src="' + t.logo + '" alt="">' + esc(t.n) + (off ? '<br><small>🚫 your own team</small>' : '') + '</div>'; }).join('') + '</div>';
      [].forEach.call(bd.querySelectorAll('.tt'), function (e) { e.onclick = function () { if (e.className.indexOf('off') >= 0) return; PICK = { team: +e.getAttribute('data-i'), ids: [] }; FIL = 'all'; Q = ''; draw(); }; });
      return;
    }
    var t = TM(PICK.team), r = rules(PICK.team, PICK.ids);
    var init = t.init.map(function (x) { return x.id; });
    var pool = INFO.pool.filter(function (id) { var p = P()[id], g = KEngine.CAT[p.c].g; return (FIL === 'all' || (FIL === 'top' && g !== 'R') || (FIL === 'rs' && g === 'R')) && (!Q || p.n.toLowerCase().indexOf(Q) >= 0); }).sort(function (a, b) { return P()[b].s - P()[a].s; });
    var fixedH = init.map(function (id) { var p = P()[id]; return '<div class="pl fix"><img src="' + KA.photo(id) + '" alt=""><div class="n">' + esc(p.n) + '<i>' + esc(p.c) + ' · SR ' + p.s + '</i></div><b>fixed</b></div>'; }).join('');
    var pickH = PICK.ids.map(function (id) { var p = P()[id]; return '<div class="pl sel" data-id="' + id + '"><img src="' + KA.photo(id) + '" alt=""><div class="n">' + esc(p.n) + '<i>' + esc(p.c) + ' · SR ' + p.s + '</i></div><b>remove ✕</b></div>'; }).join('');
    var poolH = pool.map(function (id) { var p = P()[id], on = PICK.ids.indexOf(id) >= 0; return '<div class="pl' + (on ? ' sel' : '') + '" data-id="' + id + '"><img src="' + KA.photo(id) + '" alt="" loading="lazy"><div class="n">' + esc(p.n) + '<i>' + esc(p.c) + '</i></div><b>SR ' + p.s + '</b></div>'; }).join('');
    bd.innerHTML = '<h3 style="display:flex;align-items:center;gap:8px"><img src="' + t.logo + '" style="width:34px;height:34px;object-fit:contain">' + esc(t.n) + '</h3>' +
      '<div class="st"><span class="' + (r.n === 14 ? 'ok' : '') + '">Players ' + r.n + '/14</span><span class="' + (r.sr <= 560 ? (r.n === 14 ? 'ok' : '') : 'bad') + '">Skill ' + r.sr + '/560</span><span class="' + (r.top <= 6 ? '' : 'bad') + '">C+D ' + r.top + '/6 max</span><span class="' + (r.rs >= 8 ? 'ok' : '') + '">Rising Star ' + r.rs + ' (min 8)</span></div>' +
      '<button class="btn" id="kls" ' + (r.ok ? '' : 'disabled') + '>' + (r.ok ? 'Submit my Legion 14 (final)' : 'Pick ' + (14 - r.n) + ' more within the rules') + '</button><div class="err" id="kle"></div><button class="btn g" id="klb">← Change team</button>' +
      '<div class="card"><div class="mu">Locked in (owner + drafted, skill counted in the 560)</div>' + fixedH + (pickH ? '<div class="mu" style="margin-top:8px">Your picks (tap to remove)</div>' + pickH : '') + '</div>' +
      '<div class="fl"><button data-f="all" class="' + (FIL === 'all' ? 'on' : '') + '">All 200</button><button data-f="top" class="' + (FIL === 'top' ? 'on' : '') + '">Conqueror/Dominator</button><button data-f="rs" class="' + (FIL === 'rs' ? 'on' : '') + '">Rising Star</button></div><input type="text" id="kq" placeholder="Search player" value="' + esc(Q) + '"><div>' + poolH + '</div>';
    [].forEach.call(bd.querySelectorAll('.pl[data-id]'), function (e) { e.onclick = function () { var id = e.getAttribute('data-id'), i = PICK.ids.indexOf(id); if (i >= 0) PICK.ids.splice(i, 1); else if (PICK.ids.length < 11) PICK.ids.push(id); var y = bd.scrollTop; draw(); bd.scrollTop = y; }; });
    [].forEach.call(bd.querySelectorAll('.fl button'), function (e) { e.onclick = function () { FIL = e.getAttribute('data-f'); draw(); }; });
    $('kq').oninput = function () { Q = this.value.toLowerCase(); var pos = this.selectionStart; draw(); var q = $('kq'); q.focus(); q.setSelectionRange(pos, pos); };
    $('klb').onclick = function () { PICK = { team: null, ids: [] }; draw(); };
    $('kls').onclick = function () {
      if (!confirm('Submit this Legion 14 for ' + t.n + '? You cannot change it later.')) return;
      $('kls').disabled = true; api('/c/legion', { team: PICK.team, picks: PICK.ids }).then(function (x) { if (!x.ok) { $('kle').textContent = x.error; $('kls').disabled = false; return; } PICK = { team: null, ids: [] }; refresh(); });
    };
  }
  function resultOf(id) {
    if (!S) return 'wait'; var x = S.sold[id], tm = ME.legion.team;
    if (x && x.step !== 'OWNER' && x.step !== 'DRAFT') return x.team === tm ? 'hit' : 'miss'; return 'wait';
  }
  /* ---------- Bid Prophet + Pavilion Pick */
  function drawPredict(bd) {
    var pid = ME.live, cur = S && S.cur, p = pid && P()[pid], mine = {};
    ME.preds.forEach(function (x) { mine[x.pid + x.k] = x.val; });
    if (pid !== LASTPID) { LASTPID = pid; PRED = { bid: pid ? (mine[pid + 'bid'] || cur.open) : null, team: pid ? (mine[pid + 'team'] != null ? mine[pid + 'team'] : null) : null }; }
    var h = '<div class="kzp"><div class="kz-sc"><div class="a"><small>Your points</small><b>' + (ME.me.bid + ME.me.team) + '</b></div><div class="b"><small>🎯 Bid Prophet</small><b>' + ME.me.bid + '</b>' + (ME.me.rankBid ? '<small>rank ' + ME.me.rankBid + '</small>' : '') + '</div><div class="c"><small>🏏 Pavilion Pick</small><b>' + ME.me.team + '</b>' + (ME.me.rankTeam ? '<small>rank ' + ME.me.rankTeam + '</small>' : '') + '</div></div>' +
      (p ? '<div class="kz-live on"><i>🔴</i> LIVE NOW: predict before the first bid!' + (window.KC_DEMO ? ' <span class="mu" style="float:right">' + DEMO.label(pid) + ' · closes in <b id="kcd"></b></span>' : '') + '</div>' : '') + '<div class="kzcols">';
    if (p) {
      h += '<div class="kzl"><div class="card"><div class="pl fix" style="border:0;padding:0 0 4px"><img src="' + KA.photo(pid) + '" alt=""><div class="n"><span style="font-size:17px">' + esc(p.n) + '</span><i>' + esc(p.c) + ' · SR ' + p.s + ' · opening bid ' + fmt(cur.open) + '</i></div></div>' +
        '<div class="mu">🎯 Bid Prophet: final bid (points)</div><div class="kz-bid" id="kbv">' + fmt(PRED.bid) + '</div><div class="step"><button data-d="-500">−500</button><button data-d="-100">−100</button><button data-d="100">+100</button><button data-d="500">+500</button><button data-d="2000">+2000</button></div></div></div>' +
        '<div class="kzr"><div class="lb">🏏 Pavilion Pick: which team gets him?</div><div class="tg">' + KA.DATA.teams.map(function (t, i) { return '<div class="tt' + (PRED.team === i ? ' on' : '') + '" data-i="' + i + '"><img src="' + t.logo + '" alt="">' + esc(t.n.split(' ')[0]) + '</div>'; }).join('') + '</div>' +
        '<button class="btn go" id="kps">🔒 Lock my prediction</button><div class="err" id="kpe"></div></div>';
    } else h += '<div class="kz-wait"><div style="font-size:34px">⏳</div><b>Waiting for the next player</b><div class="mu" style="max-width:340px">The window opens when the auctioneer calls a player and closes at the first bid. See <b>How to play</b> meanwhile.</div></div>';
    h += '</div>';
    var done = []; ME.preds.forEach(function (x) { if (x.k === 'bid' && S && S.sold[x.pid] && S.sold[x.pid].step !== 'OWNER' && S.sold[x.pid].step !== 'DRAFT') done.push(x); });
    if (done.length) { var x = done[done.length - 1], s = S.sold[x.pid], tp = mine[x.pid + 'team']; h += '<div class="kz-last">Last: <b>' + esc(P()[x.pid].n) + '</b> · you ' + fmt(x.val) + (tp != null ? ' (' + esc(TM(tp).n.split(' ')[0]) + ')' : '') + ' · final ' + fmt(s.amt) + ' (' + esc(TM(s.team).n.split(' ')[0]) + ')</div>'; }
    bd.innerHTML = h + '</div>';
    [].forEach.call(bd.querySelectorAll('.step button'), function (e) { e.onclick = function () { PRED.bid = Math.max(cur.open, Math.min(100000, PRED.bid + (+e.getAttribute('data-d')))); $('kbv').textContent = fmt(PRED.bid); }; });
    [].forEach.call(bd.querySelectorAll('.tt'), function (e) { e.onclick = function () { PRED.team = +e.getAttribute('data-i'); [].forEach.call(bd.querySelectorAll('.tt'), function (z) { z.classList.remove('on'); }); e.classList.add('on'); }; });
    if ($('kps')) $('kps').onclick = function () { api('/c/pred', { pid: pid, bid: PRED.bid, team: PRED.team }).then(function (x) { if (!x.ok) $('kpe').textContent = x.error; else { $('kps').textContent = '✅ Locked. You can change it until the first bid.'; refresh(true); } }); };
  }
  /* ---------- Leaderboard */
  var BT = 'comb';
  function drawBoardLive(bd) {
    var b = BOARD; if (!b || !b.ok) { bd.innerHTML = '<p class="mu">Loading…</p>'; return; }
    var mine = U.mobile.slice(-4), L = b[BT] || [], key = BT === 'comb' ? 'pts' : BT === 'bid' ? 'bid' : 'team', ex = BT === 'team' ? null : (BT === 'comb' ? 'exact' : 'bidExact');
    var meI = L.findIndex(function (r) { return String(r.m).slice(-4) === mine; }), rows = L.slice(0, 8), more = meI >= 8 ? meI : -1;
    var tr = function (r, i) { return '<tr class="' + (String(r.m).slice(-4) === mine ? 'me' : '') + '"><td>' + (i + 1) + '</td><td>' + esc(r.name) + '</td><td><b>' + r[key] + '</b></td>' + (ex ? '<td>' + (r[ex] || 0) + '</td>' : '') + '</tr>'; };
    bd.innerHTML = '<div class="kzp"><div class="mu">🏅 ' + b.people + ' fans playing. Results update live as players are sold.</div><div class="seg">' + [['comb', '🏆 Overall'], ['bid', '🎯 Bid Prophet'], ['team', '🏏 Pavilion Pick']].map(function (x) { return '<button data-b="' + x[0] + '" class="' + (BT === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div><div class="kzb"><table><tr><th>#</th><th>Name</th><th>Pts</th>' + (ex ? '<th>Exact</th>' : '') + '</tr>' + (rows.length ? rows.map(tr).join('') + (more >= 0 ? '<tr><td colspan="4" class="mu">…</td></tr>' + tr(L[more], more) : '') : '<tr><td colspan="4" class="mu">No entries yet. Be the first!</td></tr>') + '</table></div></div>';
    [].forEach.call(bd.querySelectorAll('.seg button'), function (e) { e.onclick = function () { BT = e.getAttribute('data-b'); drawBoardLive(bd); }; });
  }
  function drawBoard(bd) {
    if (MODE !== 'legion') return drawBoardLive(bd);
    var b = BOARD; if (!b || !b.ok) { bd.innerHTML = '<p class="mu">Loading…</p>'; return; }
    var mine = U.mobile.slice(-4), T = function (rows, cols) { return '<table><tr><th>#</th><th>Name</th>' + cols.map(function (c) { return '<th>' + c[0] + '</th>'; }).join('') + '</tr>' + (rows.length ? rows.slice(0, 10).map(function (r, i) { return '<tr class="' + (r.m.slice(-4) === mine ? 'me' : '') + '"><td>' + (i + 1) + '</td><td>' + esc(r.name) + '<div class="mu">' + r.m + '</div></td>' + cols.map(function (c) { return '<td>' + c[1](r) + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="9" class="mu">No entries yet</td></tr>') + '</table>'; };
    bd.innerHTML = '<h3>🏅 Leaderboard</h3><p class="s">' + b.people + ' fans playing. Results update live as players are sold.</p>' +
      (MODE === 'legion' ? '<div class="card"><b>🛡 Legion 14</b><div class="mu">Matched players out of 11 · winner = highest match after the auction</div>' + T(b.legion, [['Team', function (r) { return esc(TM(r.team).n.split(' ')[0]); }], ['Match', function (r) { return '<b>' + r.hit + '</b>/11'; }]]) + '</div>' : '') + (MODE === 'legion' ? '' : '<div class="card"><b>🎯 Bid Prophet + 🏏 Pavilion Pick</b><div class="mu">Combined points · tie: most exact bids, then earlier entry</div>' + T(b.comb, [['Pts', function (r) { return '<b>' + r.pts + '</b>'; }], ['Exact', function (r) { return r.exact; }]]) + '</div>' +
      '<div class="card"><b>🎯 Bid Prophet</b>' + T(b.bid, [['Pts', function (r) { return '<b>' + r.bid + '</b>'; }], ['Exact', function (r) { return r.bidExact; }]]) + '</div>' +
      '<div class="card"><b>🏏 Pavilion Pick</b>' + T(b.team, [['Pts', function (r) { return '<b>' + r.team + '</b>'; }]]) + '</div>');
  }
  window.KContest = { onState: function (s) { S = s; if (OPEN && U && TAB === 'predict' && ME && s.cur && s.cur.pid !== ME.live) refresh(true); }, open: open };
})();
