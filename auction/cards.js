/* KNPL-7 team posters with the system grade – built in the auctioneer's browser, downloaded as PNG (html2canvas, loaded on demand). */
var KCards = (function () {
  var W = { squad: [1080, 1350], report: [1080, 1350], story: [1080, 1920] };
  var NAMES = { squad: 'Squad Card', report: 'Report Card', story: 'Story (WhatsApp status)' };
  function esc(s) { return KA.esc(s); }
  function col(t) { var c = KA.team(t).col || []; return { a: c[0] || '#0b1f45', b: c[1] || '#c8102e', c: c[2] || '#f0c04c' }; }
  function squadList(s, t) {
    var P = KA.P; return s.teams[t].squad.map(function (id) { var so = s.sold[id] || {}; return { id: id, p: P[id], amt: so.amt, role: so.step === 'OWNER' ? 'Owner' : so.step === 'DRAFT' ? 'Drafted' : 'Auction' }; });
  }
  function head(t, s) {
    var tm = KA.team(t), g = KA.grade(s, t);
    return { tm: tm, g: g, c: col(t) };
  }
  var CSS = '<style>.kc{font-family:Inter,sans-serif;color:#fff;position:relative;overflow:hidden}.kc *{box-sizing:border-box}.kc .sc{font-family:"Saira Condensed","Arial Narrow",sans-serif;font-weight:800}' +
    '.kc .top{display:flex;align-items:center;gap:18px;padding:36px 48px}.kc .top img{height:84px}.kc .top .tv{height:52px;background:#fff;border-radius:10px;padding:5px 10px}.kc .top span{font:800 26px "Saira Condensed","Arial Narrow",sans-serif;letter-spacing:.2em}' +
    '.kc .sp{flex:1}.kc .tlogo{width:150px;height:150px;border-radius:50%;background:#fff;object-fit:contain;padding:6px;box-shadow:0 0 0 6px rgba(255,255,255,.25)}' +
    '.kc .gd{display:grid;place-items:center;border-radius:28px;background:#f0c04c;color:#1a1405;font:800 110px/1 "Saira Condensed","Arial Narrow",sans-serif}' +
    '.kc .lbl{font:800 16px Inter;letter-spacing:.2em;text-transform:uppercase;opacity:.75}' +
    '.kc .pl{text-align:center;font-size:15px;min-width:0}.kc .pl img{width:100%;aspect-ratio:.79;object-fit:cover;object-position:50% 22%;border-radius:14px;display:block;background:#18233b}.kc .pl b{display:block;margin-top:6px;font:800 17px Inter;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kc .pl i{font-style:normal;font-size:13px;opacity:.8}' +
    '.kc .tag{display:inline-block;font:800 11px Inter;padding:2px 7px;border-radius:6px;margin-top:3px}' +
    '.kc .bb{display:flex;gap:12px;align-items:flex-start}.kc .bb img{width:84px;height:84px;border-radius:50%;background:#fff;flex:none}.kc .bb div{background:rgba(255,255,255,.12);border-radius:6px 22px 22px 22px;padding:14px 18px;font:600 22px/1.35 Inter}.kc .bb div b{display:block;font:800 14px Inter;letter-spacing:.16em;color:#f0c04c;text-transform:uppercase;margin-bottom:2px}' +
    '.kc .ft{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;gap:14px;padding:22px 48px;background:rgba(0,0,0,.35);font:700 18px Inter}.kc .ft img{height:40px;background:#fff;border-radius:8px;padding:4px 8px}' +
    '.kc .met{display:grid;grid-template-columns:200px 1fr 60px;gap:14px;align-items:center;font:700 22px Inter;margin:12px 0}.kc .met i{height:16px;border-radius:9px;background:rgba(255,255,255,.15);overflow:hidden}.kc .met i b{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#2fbf7a,#f0c04c)}.kc .met em{font-style:normal;text-align:right;font-family:"Saira Condensed","Arial Narrow",sans-serif;font-size:30px}' +
    '.kc .bdg{display:flex;flex-wrap:wrap;gap:10px}.kc .bdg span{background:rgba(240,192,76,.18);border:2px solid rgba(240,192,76,.6);color:#ffe08a;border-radius:99px;padding:8px 16px;font:800 20px Inter}' +
    '.kc .st{display:flex;gap:16px}.kc .st div{flex:1;background:rgba(0,0,0,.25);border-radius:18px;padding:14px 18px}.kc .st span{display:block;font:700 14px Inter;letter-spacing:.12em;text-transform:uppercase;opacity:.75}.kc .st b{font:800 46px "Saira Condensed","Arial Narrow",sans-serif}</style>';
  function chip(p) { var c = { CV: '#7b2fbf', CC: '#7b2fbf', DA: '#b4233c', DC: '#e07a1f', RSE: '#1a8f5c', RSC: '#3a5fb0' }[KA.catS(p.c)] || '#24427e'; return '<span class="tag" style="background:' + c + '">' + KA.catS(p.c) + ' ' + p.s + '</span>'; }
  function top(h) { return '<div class="top"><img src="../bidcast/knpl-logo.png" alt=""><span>KNPL-7 MEGA AUCTION</span><img src="m/xbid-dark.png?v=2" alt="XBID" style="height:54px"><div class="sp"></div><img class="tv" src="../bidcast/tenvox-logo.png" alt=""></div>'; }
  function foot() { return '<div class="ft"><span>KNPL-7 · 11–14 February 2027 · FISAT &amp; Boundary Grounds, Angamaly</span><div class="sp"></div><img src="m/xbid-dark.png?v=2" alt="XBID" style="height:34px;background:none;padding:0"><span style="font-size:13px;letter-spacing:.2em;opacity:.8">POWERED BY</span><img src="../bidcast/tenvox-logo.png" alt=""></div>'; }
  function bubble(who, text) { var m = KA.MASCOT[who]; return '<div class="bb"><img src="' + m.img + '" alt=""><div><b>' + m.n + ' says</b>' + esc(text) + '</div></div>'; }

  function squad(s, t) {
    var h = head(t, s), L = squadList(s, t), g = h.g;
    var cells = L.map(function (x) { return '<div class="pl"><img src="' + KA.photo(x.id) + '" alt=""><b>' + esc(x.p.n) + '</b>' + chip(x.p) + '<br><i>' + (x.role === 'Auction' ? KA.fmt(x.amt) + ' pts' : x.role) + '</i></div>'; }).join('');
    for (var i = L.length; i < 14; i++) cells += '<div class="pl"><div style="aspect-ratio:.79;border:2px dashed rgba(255,255,255,.25);border-radius:14px"></div></div>';
    return '<div class="kc" style="width:1080px;height:1350px;background:radial-gradient(900px 700px at 90% 0%,' + h.c.b + '55 0,transparent 60%),linear-gradient(160deg,#0a1428,' + h.c.a + ' 140%)">' + top(h) +
      '<div style="display:flex;align-items:center;gap:28px;padding:0 48px"><img class="tlogo" src="' + h.tm.logo + '" alt=""><div style="flex:1"><div class="lbl">Squad · KNPL-7</div><div class="sc" style="font-size:72px;line-height:.95">' + esc(h.tm.n) + '</div><div style="font:700 22px Inter;opacity:.85;margin-top:6px">' + s.teams[t].squad.length + ' players · Skill Rating ' + g.sr + ' / ' + g.cap + '</div></div><div style="text-align:center"><div class="lbl">Auction grade</div><div class="gd" style="width:170px;height:150px;margin-top:6px">' + g.g + '</div></div></div>' +
      '<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:14px;padding:34px 48px 0">' + cells + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:22px;padding:44px 48px">' + bubble('T', g.T) + bubble('S', g.S) + '</div>' +
      '<div style="padding:0 48px"><div class="st"><div><span>Bought at auction</span><b>' + g.buys + '</b></div><div><span>Points spent</span><b>' + KA.fmt(g.spent) + '</b></div><div><span>Points left</span><b>' + KA.fmt(g.left) + '</b></div><div><span>Score</span><b>' + g.score + '</b></div></div><div class="bdg" style="margin-top:16px">' + g.badges.map(function (b) { return '<span>' + b + '</span>'; }).join('') + '</div></div>' + foot() + '</div>';
  }
  function report(s, t) {
    var h = head(t, s), g = h.g, P = KA.P, m = g.m;
    var buys = KA.auctionBuys(s).filter(function (id) { return s.sold[id].team === t; }).sort(function (a, b) { return s.sold[b].amt - s.sold[a].amt; }).slice(0, 3);
    var mets = [['Squad', m.squad], ['Strength', m.strength], ['Value', m.value], ['Balance', m.balance], ['Form', m.form], ['Conduct', m.conduct]].map(function (x) { var v = Math.round(x[1] * 100); return '<div class="met"><span>' + x[0] + '</span><i><b style="width:' + v + '%"></b></i><em>' + v + '</em></div>'; }).join('');
    return '<div class="kc" style="width:1080px;height:1350px;background:radial-gradient(800px 600px at 10% 10%,' + h.c.b + '66 0,transparent 60%),radial-gradient(800px 700px at 100% 100%,#f0c04c33 0,transparent 60%),#08101f">' + top(h) +
      '<div style="text-align:center;padding:0 48px"><div class="lbl">Auction report card</div><div style="display:flex;align-items:center;justify-content:center;gap:30px;margin-top:14px"><img class="tlogo" src="' + h.tm.logo + '" alt=""><div class="gd" style="width:220px;height:200px;font-size:150px;border-radius:40px">' + g.g + '</div></div>' +
      '<div class="sc" style="font-size:64px;margin-top:14px">' + esc(h.tm.n) + '</div><div style="font:700 22px Inter;opacity:.8">Score ' + g.score + ' / 100 · ' + g.buys + ' buys at the auction · ' + KA.fmt(g.left) + ' points left</div></div>' +
      '<div style="display:grid;grid-template-columns:1.1fr 1fr;gap:34px;padding:30px 48px"><div>' + mets + '<div class="bdg" style="margin-top:18px">' + g.badges.map(function (b) { return '<span>' + b + '</span>'; }).join('') + '</div></div>' +
      '<div><div class="lbl" style="margin-bottom:12px">Top buys</div><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px">' + buys.map(function (id) { return '<div class="pl"><img src="' + KA.photo(id) + '" alt=""><b>' + esc(P[id].n) + '</b><i>' + KA.fmt(s.sold[id].amt) + '</i></div>'; }).join('') + '</div></div></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:22px;padding:0 48px">' + bubble('T', g.T) + bubble('S', g.S) + '</div>' + foot() + '</div>';
  }
  function story(s, t) {
    var h = head(t, s), g = h.g, L = squadList(s, t), P = KA.P;
    var buys = KA.auctionBuys(s).filter(function (id) { return s.sold[id].team === t; }).sort(function (a, b) { return s.sold[b].amt - s.sold[a].amt; }).slice(0, 4);
    var names = L.map(function (x) { return '<div style="font:700 24px Inter;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.12);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(x.p.n) + ' <span style="opacity:.6;font-size:18px">' + KA.catS(x.p.c) + '</span></div>'; }).join('');
    return '<div class="kc" style="width:1080px;height:1920px;background:linear-gradient(180deg,' + h.c.a + ' 0%,#08101f 45%,#08101f 70%,' + h.c.b + '88 140%)">' + top(h) +
      '<div style="text-align:center;padding:10px 48px 0"><img class="tlogo" src="' + h.tm.logo + '" alt="" style="width:230px;height:230px"><div class="sc" style="font-size:88px;line-height:.95;margin-top:18px">' + esc(h.tm.n) + '</div>' +
      '<div style="display:flex;justify-content:center;align-items:center;gap:22px;margin-top:20px"><div class="lbl">Auction grade</div><div class="gd" style="width:170px;height:150px">' + g.g + '</div><div class="bdg" style="max-width:420px">' + g.badges.slice(0, 3).map(function (b) { return '<span>' + b + '</span>'; }).join('') + '</div></div></div>' +
      '<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;padding:40px 48px 0">' + buys.map(function (id) { return '<div class="pl"><img src="' + KA.photo(id) + '" alt=""><b>' + esc(P[id].n) + '</b><i>' + KA.fmt(s.sold[id].amt) + '</i></div>'; }).join('') + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 40px;padding:36px 48px 0">' + names + '</div>' +
      '<div style="position:absolute;left:30px;right:30px;bottom:110px;display:flex;align-items:flex-end;justify-content:space-between">' +
      '<div style="display:flex;align-items:flex-end;gap:10px;width:50%"><img src="m/thuppan.png" alt="" style="height:360px"><div class="bb" style="margin-bottom:220px"><div><b>Thuppan</b>' + esc(g.T) + '</div></div></div>' +
      '<div style="display:flex;align-items:flex-end;gap:10px;width:50%;flex-direction:row-reverse"><img src="m/shankaran.png" alt="" style="height:360px"><div class="bb" style="margin-bottom:220px"><div><b>Shankaran</b>' + esc(g.S) + '</div></div></div></div>' + foot() + '</div>';
  }
  var D = { squad: squad, report: report, story: story };
  function html(s, t, d) { return CSS + D[d](s, t); }
  var lib = null;
  function h2c() { if (lib) return lib; lib = new Promise(function (res, rej) { if (window.html2canvas) return res(window.html2canvas); var sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js'; sc.onload = function () { res(window.html2canvas); }; sc.onerror = function () { lib = null; rej(new Error('Could not load the poster tool – check internet')); }; document.head.appendChild(sc); }); return lib; }
  function wait(el) { return Promise.all([].map.call(el.querySelectorAll('img'), function (im) { return im.complete ? 0 : new Promise(function (r) { im.onload = im.onerror = r; }); })); }
  function download(s, t, d) {
    var wh = W[d], box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + wh[0] + 'px;height:' + wh[1] + 'px'; box.innerHTML = html(s, t, d); document.body.appendChild(box);
    return h2c().then(function (f) { return wait(box).then(function () { return (document.fonts ? document.fonts.ready : Promise.resolve()); }).then(function () { return f(box.lastElementChild, { width: wh[0], height: wh[1], scale: 1, useCORS: true, backgroundColor: null, logging: false }); }); })
      .then(function (cv) { return new Promise(function (r) { cv.toBlob(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'KNPL7-' + KA.team(t).c + '-' + d + '.png'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); r(); }, 'image/png'); }); })
      .finally(function () { box.remove(); });
  }
  return { W: W, NAMES: NAMES, html: html, download: download };
})();
