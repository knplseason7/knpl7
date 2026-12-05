/* XBID lockup with a typing tagline.
   <div class="xbadge" style="--h:120px"></div>  -> dark badge: X+BID mark, typed EXHIBIT BIDDING, "by TENVOX SPORTS"
   <span class="xbt"></span>                     -> just the typed tagline (inherits font size)
   The full text is laid out invisibly first, so nothing around it moves while it types. */
(function () {
  var TEXT = 'EXHIBIT BIDDING';
  var css = '@import url("https://fonts.googleapis.com/css2?family=Orbitron:wght@800&display=swap");' +
    '.xbt{position:relative;display:inline-block;font-family:Orbitron,"Saira Condensed",sans-serif;font-weight:800;letter-spacing:.18em;color:#13D080;text-shadow:0 0 .45em rgba(19,208,128,.55);white-space:nowrap;line-height:1.2}' +
    '.xbt .g{visibility:hidden}.xbt .t{position:absolute;left:0;top:0}' +
    '.xbt .t:after{content:"";display:inline-block;width:.55em;height:1em;margin-left:.08em;vertical-align:-.12em;background:#13D080;box-shadow:0 0 .4em rgba(19,208,128,.7);animation:xbblink .9s steps(1) infinite}' +
    '@keyframes xbblink{50%{opacity:0}}' +
    '.xbadge{--h:120px;display:inline-flex;flex-direction:column;align-items:center;gap:calc(var(--h)*.04);padding:calc(var(--h)*.08) calc(var(--h)*.16);background:#0b1222;border-radius:calc(var(--h)*.11);box-shadow:0 0 0 1px rgba(19,208,128,.25),0 calc(var(--h)*.05) calc(var(--h)*.2) rgba(0,0,0,.35)}' +
    '.xbadge img{height:calc(var(--h)*.6);display:block}' +
    '.xbadge .xbt{font-size:calc(var(--h)*.085)}' +
    '.xbadge .by{font:700 calc(var(--h)*.062) Inter,Poppins,sans-serif;letter-spacing:.25em;color:#8e9bb3;white-space:nowrap}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function type(el) {
    el.innerHTML = '<span class="g">' + TEXT + '</span><span class="t"></span>';
    var t = el.querySelector('.t');
    if (still) { t.textContent = TEXT; return; }
    var i = 0, dir = 1;
    (function step() {
      t.textContent = TEXT.slice(0, i);
      var wait = 95;
      if (dir > 0) { if (i < TEXT.length) i++; else { dir = -1; wait = 2600; } }
      else { if (i > 0) { i--; wait = 40; } else { dir = 1; wait = 700; } }
      if (dir > 0 && TEXT.charAt(i - 1) === ' ') wait = 180;
      setTimeout(step, wait);
    })();
  }
  function init() {
    document.querySelectorAll('.xbadge:not([data-on])').forEach(function (b) {
      b.setAttribute('data-on', '1');
      b.innerHTML = '<img src="m/xbid-mark-white.png?v=1" alt="XBID"><span class="xbt"></span><span class="by">by TENVOX SPORTS</span>';
    });
    document.querySelectorAll('.xbt:not([data-on])').forEach(function (e) { e.setAttribute('data-on', '1'); type(e); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.XBID = { init: init };
})();
