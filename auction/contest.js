/* KNPL-7 auction contests on the live page: KNPL Legion 14 · Bid Prophet · Pavilion Pick. No login: name + mobile saved in this browser. */
(function () {
  var PRACT = /[?&]room=practice\b/.test(location.search);
  var API = 'https://knpl7-finance-api.sobhapremierleague2020.workers.dev/auction' + (PRACT ? '-practice' : '');
  var MODE = window.KC_MODE || 'live', LS = 'knplc7' + (PRACT ? 'p' : ''), U = null, ME = null, INFO = null, S = null, TAB = (window.KC_MODE === 'legion' ? 'legion' : 'predict'), OPEN = false, PICK = { team: null, ids: [] }, FIL = 'all', Q = '', TMR = null, BOARD = null, PRED = { bid: null, team: null }, LASTPID = null;
  try { U = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) {}
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n) { return Number(n).toLocaleString('en-IN'); };
  function api(path, body) {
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
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var btn = document.createElement('button'); btn.id = 'kcb'; btn.innerHTML = '🏆 PLAY &amp; WIN<small>Bid Prophet · Pavilion Pick</small>'; btn.onclick = open; document.body.appendChild(btn);
  /* auto-publish: the two auction-day contests appear on the live page at 8:00 AM IST, 12 Dec 2026 (practice room: always, for testing) */
  var LIVE_AT = Date.UTC(2026, 11, 12, 2, 30);
  function pubCheck() { btn.style.display = (MODE === 'legion' || PRACT || Date.now() >= LIVE_AT) ? '' : 'none'; }
  if (MODE === 'live') { pubCheck(); setInterval(pubCheck, 15000); } else btn.style.display = 'none';
  var box = document.createElement('div'); box.id = 'kc'; box.innerHTML = '<div class="kh"><b>KNPL-7 · PLAY &amp; WIN</b><button class="kx" id="kcx">Close ✕</button></div><div class="kt" id="kct"></div><div class="kb" id="kcbd"></div>'; document.body.appendChild(box);
  $('kcx').onclick = close; if (MODE === 'legion') { $('kcx').style.display = 'none'; document.querySelector('#kc .kh').style.display = 'none'; var hh = document.querySelector('.hd'); if (hh) box.style.top = hh.offsetHeight + 'px'; setTimeout(open, 50); setInterval(function () { fetch(API + '/state?t=' + Date.now()).then(function (r) { return r.json(); }).then(function (x) { S = x.state || x; if (OPEN && U && TAB === 'legion' && ME && ME.legion) draw(); }).catch(function () {}); }, 15000); }
  function open() { OPEN = true; box.className = 'on'; refresh(); clearInterval(TMR); TMR = setInterval(function () { if (OPEN && U && TAB !== 'legion') refresh(true); }, 6000); }
  function close() { OPEN = false; box.className = ''; clearInterval(TMR); }
  function refresh(soft) {
    if (!U) return draw();
    Promise.all([api('/c/me'), INFO ? Promise.resolve(INFO) : api('/c/info'), TAB === 'board' ? api('/c/board') : Promise.resolve(BOARD)]).then(function (r) {
      if (r[0].rejoin) { U = null; try { localStorage.removeItem(LS); } catch (e) {} return draw(); }
      ME = r[0]; INFO = r[1]; BOARD = r[2]; if (!soft || TAB !== 'legion') draw();
    });
  }
  function tabs() {
    var t = MODE === 'legion' ? [['legion', '🛡 KNPL Legion 14'], ['board', '🏅 Leaderboard']] : [['predict', '🎯 Bid Prophet & Pavilion Pick'], ['board', '🏅 Leaderboard']];
    $('kct').innerHTML = U ? t.map(function (x) { return '<button data-t="' + x[0] + '" class="' + (TAB === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') : '';
    [].forEach.call($('kct').querySelectorAll('button'), function (b) { b.onclick = function () { TAB = b.getAttribute('data-t'); refresh(); }; });
  }
  function draw() {
    tabs(); var bd = $('kcbd');
    if (!U) return drawJoin(bd);
    if (!ME || !INFO) { bd.innerHTML = '<p class="mu">Loading…</p>'; return; }
    if (TAB === 'legion') drawLegion(bd); else if (TAB === 'predict') drawPredict(bd); else drawBoard(bd);
  }
  function drawJoin(bd) {
    bd.innerHTML = (MODE === 'legion' ? '<h3>🛡 KNPL Legion 14</h3><p class="s">Pick a KNPL-7 team and build its 14 from the auction pool. On auction day, the closest match to the real squad wins. Just your name and mobile number – no password. We remember you on this browser.</p>' :
      '<h3>Play with the Auction</h3><p class="s">Two free contests while the KNPL-7 Mega Auction is on. Just your name and mobile number – no password. We remember you on this browser.</p><div class="card"><b>🎯 Bid Prophet</b><div class="mu">Predict the final bid of each player – exact guesses score the most.</div></div><div class="card"><b>🏏 Pavilion Pick</b><div class="mu">Predict which team each player goes to.</div></div>') +
      '<input type="text" id="kn" placeholder="Your name" maxlength="40" autocomplete="name"><input type="tel" id="km" placeholder="Mobile number (10 digits)" maxlength="14" autocomplete="tel"><div class="err" id="ke"></div><button class="btn" id="kj">Join the contests</button><p class="mu">Winners are confirmed by phone. One entry per mobile number.</p>';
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
      bd.innerHTML = '<h3>🛡 KNPL Legion 14</h3><p class="s">Step 1 · Choose the team you will build. Its owner and drafted players come ready; you pick the other 11 from the auction pool. Skill cap 560 · max 6 Conqueror+Dominator · min 8 Rising Star. One entry only – no changes after submit.</p><div class="tg">' +
        KA.DATA.teams.map(function (t, i) { return '<div class="tt" data-i="' + i + '"><img src="' + t.logo + '" alt="">' + esc(t.n) + '</div>'; }).join('') + '</div>';
      [].forEach.call(bd.querySelectorAll('.tt'), function (e) { e.onclick = function () { PICK = { team: +e.getAttribute('data-i'), ids: [] }; FIL = 'all'; Q = ''; draw(); }; });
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
      '<div class="card"><div class="mu">Already in the squad</div>' + fixedH + (pickH ? '<div class="mu" style="margin-top:8px">Your picks (tap to remove)</div>' + pickH : '') + '</div>' +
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
    var h = '<h3>🎯 Bid Prophet · 🏏 Pavilion Pick</h3><p class="s">When a player comes up, predict his final bid and the team he joins – before the first bid. Bid: exact = 10 pts, within 5% = 6, within 10% = 3. Team: 5 pts. Top scorers win.</p>';
    if (p) {
      h += '<div class="card"><div class="pl fix" style="border:0"><img src="' + KA.photo(pid) + '" alt=""><div class="n"><span style="font-size:18px">' + esc(p.n) + '</span><i>' + esc(p.c) + ' · SR ' + p.s + ' · opening bid ' + fmt(cur.open) + '</i></div></div>' +
        '<div class="mu" style="margin-top:8px">🎯 Bid Prophet – final bid (points)</div><div class="big" id="kbv">' + fmt(PRED.bid) + '</div><div class="step"><button data-d="-500">−500</button><button data-d="-100">−100</button><button data-d="100">+100</button><button data-d="500">+500</button><button data-d="2000">+2000</button></div>' +
        '<div class="mu" style="margin-top:8px">🏏 Pavilion Pick – which team gets him?</div><div class="tg">' + KA.DATA.teams.map(function (t, i) { return '<div class="tt' + (PRED.team === i ? ' on' : '') + '" data-i="' + i + '"><img src="' + t.logo + '" alt="">' + esc(t.n) + '</div>'; }).join('') + '</div>' +
        '<button class="btn" id="kps">Lock my prediction</button><div class="err" id="kpe"></div></div>';
    } else h += '<div class="card"><b>Waiting for the next player…</b><div class="mu">The prediction window opens as soon as the auctioneer calls a player and closes at the first bid. Predictions start once the auction goes live.</div></div>';
    h += '<div class="card"><div class="mu">Your score so far</div><div class="big">' + (ME.me.bid + ME.me.team) + ' pts</div><div class="mu">Bid Prophet ' + ME.me.bid + (ME.me.rankBid ? ' (rank ' + ME.me.rankBid + ')' : '') + ' · Pavilion Pick ' + ME.me.team + (ME.me.rankTeam ? ' (rank ' + ME.me.rankTeam + ')' : '') + '</div></div>';
    var done = []; ME.preds.forEach(function (x) { if (x.k === 'bid' && S && S.sold[x.pid] && S.sold[x.pid].step !== 'OWNER' && S.sold[x.pid].step !== 'DRAFT') done.push(x); });
    if (done.length) h += '<div class="card"><div class="mu">Your results</div><table><tr><th>Player</th><th>You</th><th>Final</th></tr>' + done.slice(-12).reverse().map(function (x) { var s = S.sold[x.pid], tp = mine[x.pid + 'team']; return '<tr><td>' + esc(P()[x.pid].n) + '</td><td>' + fmt(x.val) + (tp != null ? '<br><span class="mu">' + esc(TM(tp).n.split(' ')[0]) + '</span>' : '') + '</td><td>' + fmt(s.amt) + '<br><span class="mu">' + esc(TM(s.team).n.split(' ')[0]) + '</span></td></tr>'; }).join('') + '</table></div>';
    bd.innerHTML = h;
    [].forEach.call(bd.querySelectorAll('.step button'), function (e) { e.onclick = function () { PRED.bid = Math.max(cur.open, Math.min(100000, PRED.bid + (+e.getAttribute('data-d')))); $('kbv').textContent = fmt(PRED.bid); }; });
    [].forEach.call(bd.querySelectorAll('.tt'), function (e) { e.onclick = function () { PRED.team = +e.getAttribute('data-i'); [].forEach.call(bd.querySelectorAll('.tt'), function (z) { z.classList.remove('on'); }); e.classList.add('on'); }; });
    if ($('kps')) $('kps').onclick = function () { api('/c/pred', { pid: pid, bid: PRED.bid, team: PRED.team }).then(function (x) { if (!x.ok) $('kpe').textContent = x.error; else { $('kps').textContent = '✅ Locked – you can still change until the first bid'; refresh(true); } }); };
  }
  /* ---------- Leaderboard */
  function drawBoard(bd) {
    var b = BOARD; if (!b || !b.ok) { bd.innerHTML = '<p class="mu">Loading…</p>'; return; }
    var mine = U.mobile.slice(-4), T = function (rows, cols) { return '<table><tr><th>#</th><th>Name</th>' + cols.map(function (c) { return '<th>' + c[0] + '</th>'; }).join('') + '</tr>' + (rows.length ? rows.slice(0, 10).map(function (r, i) { return '<tr class="' + (r.m.slice(-4) === mine ? 'me' : '') + '"><td>' + (i + 1) + '</td><td>' + esc(r.name) + '<div class="mu">' + r.m + '</div></td>' + cols.map(function (c) { return '<td>' + c[1](r) + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="9" class="mu">No entries yet</td></tr>') + '</table>'; };
    bd.innerHTML = '<h3>🏅 Leaderboard</h3><p class="s">' + b.people + ' fans playing. Results update live as players are sold.</p>' +
      (MODE === 'legion' ? '<div class="card"><b>🛡 Legion 14</b><div class="mu">Matched players out of 11 · winner = highest match after the auction</div>' + T(b.legion, [['Team', function (r) { return esc(TM(r.team).n.split(' ')[0]); }], ['Match', function (r) { return '<b>' + r.hit + '</b>/11'; }]]) + '</div>' : '') + (MODE === 'legion' ? '' : '<div class="card"><b>🎯 Bid Prophet + 🏏 Pavilion Pick</b><div class="mu">Combined points · tie: most exact bids, then earlier entry</div>' + T(b.comb, [['Pts', function (r) { return '<b>' + r.pts + '</b>'; }], ['Exact', function (r) { return r.exact; }]]) + '</div>' +
      '<div class="card"><b>🎯 Bid Prophet</b>' + T(b.bid, [['Pts', function (r) { return '<b>' + r.bid + '</b>'; }], ['Exact', function (r) { return r.bidExact; }]]) + '</div>' +
      '<div class="card"><b>🏏 Pavilion Pick</b>' + T(b.team, [['Pts', function (r) { return '<b>' + r.team + '</b>'; }]]) + '</div>');
  }
  window.KContest = { onState: function (s) { S = s; if (OPEN && U && TAB === 'predict' && ME && s.cur && s.cur.pid !== ME.live) refresh(true); }, open: open };
})();
