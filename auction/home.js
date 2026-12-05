/* Home button for every auction page: goes back to the auction landing page (index.html).
   Placed first in the page header, and on login screens so it is there before signing in. */
(function () {
  var css = '.homeb{display:inline-flex;align-items:center;gap:6px;flex:none;text-decoration:none;color:#fff;font:700 13px Inter,Poppins,sans-serif;' +
    'padding:6px 12px 6px 9px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.07);white-space:nowrap;line-height:1}' +
    '.homeb:hover{border-color:#13D080;background:rgba(19,208,128,.14)}.homeb i{font-style:normal;font-size:16px}' +
    '.homeb.inl{margin:14px auto 0;justify-content:center}' +
    '@media(max-width:700px){.homeb:not(.inl) span{display:none}.homeb:not(.inl){padding:7px 9px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var ADMIN = /admin\.html/.test(location.pathname);
  function link(inl) {
    var a = document.createElement('a'); a.href = 'index.html'; a.className = 'homeb' + (inl ? ' inl' : '');
    a.title = 'Home – KNPL-7 Mega Auction'; a.innerHTML = '<i>🏠</i><span>Home</span>';
    if (ADMIN) a.addEventListener('click', function (e) { if (!confirm('Leave the auctioneer console and go to Home?')) e.preventDefault(); });
    return a;
  }
  function init() {
    ['.hd', '.bar', '.top'].forEach(function (sel) {
      var h = document.querySelector(sel);
      if (h && !h.querySelector('.homeb') && !(sel === '.bar' && !h.querySelector('img'))) h.insertBefore(link(false), h.firstChild);
    });
    var shown = [].some.call(document.querySelectorAll('.homeb'), function (a) { return a.offsetParent; });
    if (!shown) document.querySelectorAll('.login').forEach(function (l) {
      if (!l.querySelector('.homeb')) { var w = document.createElement('div'); w.style.textAlign = 'center'; w.appendChild(link(true)); l.appendChild(w); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
