/* KNPL Strategist Challenge: results poster (badge counts and participation).
   KSResults.make(snapshot, base) -> Promise<canvas 1080x1350>.   KSResults.mount(el, snapshot, {base, dl, share, name}) draws it with Download / Share buttons.
   snapshot = { at, eligible, took, attempts, avgPct, total, tiers:[{n,count}], topics:[{t,pct}] }  (counts only, no names) */
(function () {
  var TIERS = [
    { n: 'KSC Conqueror Core', ic: '👑', a: '#f59e0b', b: '#b45309' }, { n: 'KSC Dominator Apex', ic: '🔥', a: '#ef4444', b: '#9f1239' },
    { n: 'KSC Dominator Core', ic: '⚡', a: '#8b5cf6', b: '#4c1d95' }, { n: 'KSC Rising Star Elite', ic: '⭐', a: '#06b6d4', b: '#155e75' },
    { n: 'KSC Rising Star Core', ic: '🌱', a: '#22c55e', b: '#166534' }];
  var F = "'Saira Condensed','Barlow Condensed','Arial Narrow',Impact,sans-serif", P = "'Public Sans',Inter,'Noto Sans Malayalam',system-ui,Arial,sans-serif", EM = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  var IMG = {}, load = function (s) { return IMG[s] || (IMG[s] = new Promise(function (r) { var i = new Image(); i.onload = function () { r(i); }; i.onerror = function () { r(null); }; i.src = s; })); };
  function fit(c, t, max, w, f) { var s = max; do { c.font = f(s); if (c.measureText(t).width <= w) break; s -= 2; } while (s > 16); return s; }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
  function make(d, base) {
    base = base || '';
    return (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).catch(function () {}).then(function () { return Promise.all([load(base + 'm/logo.webp'), load(base + 'm/tp.webp'), load(base + 'm/kp.webp')]); }).then(function (im) {
      var W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var c = cv.getContext('2d');
      var took = d.took || 0, el = d.eligible || 0, pct = el ? Math.min(1, took / el) : 0;
      /* background */
      var g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#5b21b6'); g.addColorStop(.42, '#1d2f6b'); g.addColorStop(1, '#0b1a38'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.save(); c.globalAlpha = .06; c.strokeStyle = '#fff'; c.lineWidth = 3; for (var x = -H; x < W; x += 46) { c.beginPath(); c.moveTo(x, H); c.lineTo(x + H, 0); c.stroke(); } c.restore();
      g = c.createRadialGradient(540, 120, 20, 540, 120, 620); g.addColorStop(0, 'rgba(255,196,80,.38)'); g.addColorStop(1, 'rgba(255,196,80,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      var seed = 7, rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
      c.fillStyle = '#fff'; for (var i = 0; i < 46; i++) { c.globalAlpha = .15 + rnd() * .5; c.beginPath(); c.arc(rnd() * W, rnd() * 1000, 1 + rnd() * 3, 0, 7); c.fill(); } c.globalAlpha = 1;
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      /* header */
      c.fillStyle = '#fff'; c.beginPath(); c.arc(540, 92, 58, 0, 7); c.fill(); if (im[0]) c.drawImage(im[0], 484, 36, 112, 112);
      c.fillStyle = '#ffd6a5'; c.font = '800 26px ' + P; c.letterSpacing = '5px'; c.fillText('KNPL-7 PLAYBOOK SERIES', 540, 190); c.letterSpacing = '0px';
      c.fillStyle = '#fff'; var ts = fit(c, 'THE KNPL STRATEGIST CHALLENGE', 64, 960, function (s) { return '800 ' + s + 'px ' + F; }); c.font = '800 ' + ts + 'px ' + F; c.fillText('THE KNPL STRATEGIST CHALLENGE', 540, 252);
      g = c.createLinearGradient(240, 290, 840, 360); g.addColorStop(0, '#fbbf24'); g.addColorStop(1, '#f472b6'); c.fillStyle = g; rr(c, 250, 288, 580, 76, 38); c.fill();
      c.fillStyle = '#1b1240'; c.font = '800 40px ' + F; c.letterSpacing = '4px'; c.fillText('RESULTS ARE OUT', 540, 341); c.letterSpacing = '0px';
      /* participation ring */
      var cx = 290, cy = 560, R = 118;
      c.lineWidth = 36; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
      g = c.createLinearGradient(cx - R, cy - R, cx + R, cy + R); g.addColorStop(0, '#fbbf24'); g.addColorStop(1, '#f472b6'); c.strokeStyle = g;
      if (pct > 0) { c.beginPath(); c.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct); c.stroke(); } c.lineCap = 'butt';
      c.fillStyle = '#fff'; c.font = '800 84px ' + F; c.fillText(Math.round(pct * 100) + '%', cx, cy + 22);
      c.fillStyle = '#ffd6a5'; c.font = '700 19px ' + P; c.letterSpacing = '2px'; c.fillText('PARTICIPATION', cx, cy + 62); c.letterSpacing = '0px';
      c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = '800 96px ' + F; c.fillText(String(took), 480, 520); var tw = c.measureText(String(took)).width;
      c.font = '700 34px ' + P; c.fillStyle = '#ffd6a5'; c.fillText('of ' + el, 480 + tw + 14, 520);
      c.fillStyle = '#fff'; c.font = '700 30px ' + P; c.fillText('members took part', 480, 562);
      [['ATTEMPTS', String(d.attempts || 0)], ['AVERAGE SCORE', (d.avgPct || 0) + '%']].forEach(function (k, i) {
        var x2 = 480 + i * 280; c.fillStyle = 'rgba(255,255,255,.13)'; rr(c, x2, 596, 260, 92, 22); c.fill();
        c.fillStyle = '#ffd6a5'; c.font = '700 19px ' + P; c.letterSpacing = '2px'; c.fillText(k[0], x2 + 22, 628); c.letterSpacing = '0px';
        c.fillStyle = '#fff'; c.font = '800 46px ' + F; c.fillText(k[1], x2 + 22, 672);
      });
      /* badges */
      c.textAlign = 'center'; c.fillStyle = '#ffd6a5'; c.font = '800 26px ' + P; c.letterSpacing = '6px'; c.fillText('BADGES EARNED', 540, 756); c.letterSpacing = '0px';
      var cnt = {}; (d.tiers || []).forEach(function (t) { cnt[t.n] = t.count; }); var mx = Math.max.apply(null, TIERS.map(function (t) { return cnt[t.n] || 0; }).concat([1]));
      TIERS.forEach(function (t, i) {
        var y = 784 + i * 62, n = cnt[t.n] || 0;
        c.fillStyle = 'rgba(255,255,255,.12)'; rr(c, 110, y, 860, 52, 26); c.fill();
        g = c.createLinearGradient(118, y, 170, y + 44); g.addColorStop(0, t.a); g.addColorStop(1, t.b); c.fillStyle = g; c.beginPath(); c.arc(140, y + 26, 22, 0, 7); c.fill();
        c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke();
        c.fillStyle = '#fff'; c.font = '24px ' + EM; c.textAlign = 'center'; c.fillText(t.ic, 140, y + 35);
        c.textAlign = 'left'; c.font = '800 26px ' + P; c.fillStyle = '#fff'; c.fillText(t.n, 182, y + 35);
        c.fillStyle = 'rgba(255,255,255,.16)'; rr(c, 560, y + 17, 290, 18, 9); c.fill();
        if (n > 0) { g = c.createLinearGradient(560, 0, 850, 0); g.addColorStop(0, t.a); g.addColorStop(1, t.b); c.fillStyle = g; rr(c, 560, y + 17, Math.max(18, 290 * n / mx), 18, 9); c.fill(); }
        c.textAlign = 'right'; c.fillStyle = '#fff'; c.font = '800 38px ' + F; c.fillText(String(n), 944, y + 38);
      });
      /* topics */
      c.textAlign = 'center'; var tp = d.topics || [];
      if (tp.length > 1) {
        var best = tp[0], low = tp[tp.length - 1];
        c.font = '700 25px ' + P; c.fillStyle = '#fff'; c.fillText('💪 Strongest topic: ' + best.t + ' (' + Math.round(best.pct) + '%)', 540, 1124);
        c.fillStyle = '#ffd6a5'; c.fillText('🎯 Toughest topic: ' + low.t + ' (' + Math.round(low.pct) + '%)', 540, 1166);
      }
      /* mascots + footer */
      if (im[1]) c.drawImage(im[1], 8, H - 300, im[1].width * 300 / im[1].height, 300);
      if (im[2]) c.drawImage(im[2], W - 8 - im[2].width * 300 / im[2].height, H - 300, im[2].width * 300 / im[2].height, 300);
      c.fillStyle = '#fff'; c.font = '800 22px ' + P; c.fillText('11–14 FEB 2027  ·  ANGAMALY', 540, 1292);
      c.fillStyle = '#ffd6a5'; c.font = '700 23px ' + P; c.fillText('Know the game before the game.  ·  TEAM KNPL', 540, 1326);
      return cv;
    });
  }
  /* draw the poster into el, with Download and Share buttons */
  function mount(el, d, o) {
    o = o || {}; el.innerHTML = '<div style="text-align:center;opacity:.7">' + (o.gen || 'Making the poster…') + '</div>';
    return make(d, o.base).then(function (cv) {
      var cl = cv; cl.style.cssText = 'width:100%;max-width:460px;height:auto;display:block;margin:0 auto;border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,.3)'; cl.setAttribute('role', 'img'); cl.setAttribute('aria-label', 'KNPL Strategist Challenge results');
      el.innerHTML = ''; el.appendChild(cl); var row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;justify-content:center;margin-top:12px;flex-wrap:wrap'; el.appendChild(row);
      var fn = o.name || 'KNPL7_Strategist_Results.png', blob = function () { return new Promise(function (r) { cv.toBlob(r, 'image/png'); }); };
      var mk = function (label, cls) { var b = document.createElement('button'); b.className = cls || 'btn'; b.textContent = label; row.appendChild(b); return b; };
      mk(o.dl || 'Download ⬇').onclick = function () { blob().then(function (bl) { var u = URL.createObjectURL(bl), a = document.createElement('a'); a.href = u; a.download = fn; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }); };
      blob().then(function (bl) { var f = new File([bl], fn, { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) mk(o.share || 'Share 📤', 'btn ghost').onclick = function () { navigator.share({ files: [f], title: 'KNPL Strategist Challenge results' }).catch(function () {}); }; }).catch(function () {});
      return cv;
    });
  }
  window.KSResults = { make: make, mount: mount, TIERS: TIERS };
})();
