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
/* KNPL sponsor branding for demo pages. Add  ?sp=<sponsor-id>  to Dream XI, FlexCards or Legion 14 and the page shows
   "Presented by <sponsor>". Sponsors are made in the KNPL Admin Desk (Sponsors tab).
   <script src="../sponsor.js" data-page="dreamxi|flexcard|legion"></script> */
(function () {
  var me = document.currentScript, PAGE = (me && me.getAttribute('data-page')) || '', q = location.search;
  var m = q.match(/[?&]sp=([a-z0-9-]{3,40})/), id = m ? m[1] : '';
  try { if (id) sessionStorage.setItem('knplSp', id); else id = sessionStorage.getItem('knplSp') || ''; } catch (e) {}
  if (!id) return;
  var P = /[?&]r=p\b/.test(q) || (function () { try { return sessionStorage.getItem('knplSpP') === '1'; } catch (e) { return false; } })();
  try { if (/[?&]r=p\b/.test(q)) sessionStorage.setItem('knplSpP', '1'); } catch (e) {}
  var API = 'https://knpl7-finance-api.sobhapremierleague2020.workers.dev/auction' + (P ? '-practice' : '');
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  fetch(API + '/sp/get?id=' + id).then(function (r) { return r.json(); }).then(function (j) {
    if (!j.ok) return; var s = j.sp; window.KSP = s;
    if (PAGE && s.pages.indexOf(PAGE) < 0) return;
    var light = s.theme === 'light', bg = light ? '#ffffff' : '#10152b', fg = light ? '#1a1f36' : '#ffffff';
    var st = document.createElement('style');
    st.textContent = '#ksp{position:relative;z-index:50;display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding:7px 12px;background:' + bg + ';color:' + fg + ';border-bottom:3px solid ' + s.color + ';font:600 12px/1.3 system-ui,Inter,sans-serif;text-align:center}' +
      '#ksp .lg{height:30px;max-width:120px;object-fit:contain;border-radius:6px;background:' + (light ? '#fff' : 'rgba(255,255,255,.95)') + ';padding:2px 6px}#ksp b{font-weight:800;color:' + s.color + '}#ksp .tg{opacity:.8;font-weight:500}' +
      '#ksp .dm{background:' + s.color + ';color:#111;font-weight:800;letter-spacing:.08em;font-size:10px;padding:3px 8px;border-radius:999px}';
    document.head.appendChild(st);
    var bar = document.createElement('div'); bar.id = 'ksp';
    bar.innerHTML = '<span class="dm">DEMO PREVIEW</span><span>Presented by</span><img class="lg" src="' + s.logo + '" alt="' + esc(s.name) + '"><b>' + esc(s.name) + '</b>' + (s.tagline ? '<span class="tg">' + esc(s.tagline) + '</span>' : '');
    document.body.insertBefore(bar, document.body.firstChild);
    /* Dream XI: the header logo lock and footer carry the sponsor too */
    var rr = document.querySelector('.lock .lg-rr img'); if (rr) { rr.src = s.logo; rr.alt = s.name; }
    var ft = document.querySelector('.foot'); if (ft) ft.innerHTML = 'Presented by <b>' + esc(s.name) + '</b> &middot; Free to play &middot; KNPL-7, 11&ndash;14 Feb 2027';
    document.title = document.title + ' · ' + s.name;
    /* Dream XI is built with ROMS N RAKS as its default sponsor: show this sponsor instead, including after the page redraws */
    if (PAGE === 'dreamxi') {
      var RE = /ROMS\s*(?:N|&amp;|&)\s*RAKS/gi, busy = false;
      var swap = function () {
        if (busy) return; busy = true;
        [].forEach.call(document.querySelectorAll('img[src*="romsnraks"]'), function (i) { i.src = s.logo; i.alt = s.name; });
        var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, hit = [];
        while ((n = w.nextNode())) { if (n.parentNode && n.parentNode.id !== 'ksp' && RE.test(n.nodeValue)) hit.push(n); RE.lastIndex = 0; }
        hit.forEach(function (t) { t.nodeValue = t.nodeValue.replace(RE, s.name); });
        [].forEach.call(document.querySelectorAll('a[href*="romsnraks"]'), function (a) { a.removeAttribute('href'); });
        busy = false;
      };
      swap(); new MutationObserver(swap).observe(document.body, { childList: true, subtree: true });
    }
  }).catch(function () {});
})();
