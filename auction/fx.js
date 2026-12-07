/* XBID motion – the gavel on the SOLD screen (bids keep the classic look; the paddle code stays here, unused).
   Pure CSS + inline SVG: no libraries, no downloads, no sound. Every effect is a short-lived
   node that animates only transform/opacity and removes itself, so the page stays as fast as before.
   KFX.onState(s, {
     anchor: function (teamIndex) -> element the paddle rises from (team tile / price)
     price:  element showing the current bid (gets a short pop)
     gavel:  function () -> overlay element the gavel strikes in (SOLD screen)
     mine:   this page's own team (bigger "YOUR PADDLE" tag)
     size:   paddle height in px (default 96)
   }) */
(function () {
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var css =
    '.kfx{position:fixed;left:0;top:0;pointer-events:none;z-index:95;will-change:transform,opacity}' +
    '.kfx-pad{transform-origin:50% 100%;animation:kfxRaise 1.5s cubic-bezier(.22,1,.36,1) forwards}' +
    '@keyframes kfxRaise{0%{transform:translateY(42%) rotate(-12deg) scale(.86);opacity:0}16%{transform:translateY(48%) rotate(-14deg) scale(.86);opacity:1}' +
    '40%{transform:translateY(-14%) rotate(4deg) scale(1.06)}56%{transform:translateY(-4%) rotate(-2deg) scale(1)}72%{transform:translateY(-8%) rotate(1deg) scale(1.01);opacity:1}100%{transform:translateY(-10%) rotate(0) scale(1);opacity:0}}' +
    '.kfx-arc{border:3px solid rgba(19,208,128,.8);border-radius:50%;animation:kfxArc 1.1s cubic-bezier(.16,1,.3,1) .45s forwards;opacity:0}' +
    '@keyframes kfxArc{0%{transform:translate(-50%,-50%) scale(.3);opacity:.9}100%{transform:translate(-50%,-50%) scale(1.6);opacity:0}}' +
    '.kfx-sp{width:7px;height:7px;border-radius:50%;opacity:0;animation:kfxSp .7s cubic-bezier(.16,1,.3,1) .5s forwards}' +
    '@keyframes kfxSp{0%{transform:translate(0,0) scale(1.1);opacity:1}100%{transform:translate(var(--sx),var(--sy)) scale(.2);opacity:0}}' +
    '.kfx-tag{padding:3px 11px;border-radius:999px;background:#0A2240;color:#19DF82;border:1.5px solid #12B86A;font:800 clamp(12px,1.7vh,17px) "Saira Condensed","Arial Narrow",sans-serif;letter-spacing:.06em;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.35);opacity:0;animation:kfxTag 1.3s cubic-bezier(.16,1,.3,1) .4s forwards}' +
    '@keyframes kfxTag{0%{transform:translate(-50%,8px) scale(.75);opacity:0}22%{transform:translate(-50%,-10px) scale(1.06);opacity:1}100%{transform:translate(-50%,-70px) scale(.95);opacity:0}}' +
    '.kfx-pop{animation:kfxPop .6s ease-out}@keyframes kfxPop{25%{color:#19DF82;text-shadow:0 0 .35em rgba(25,223,130,.7)}100%{text-shadow:none}}' +
    '.kfx-lp{display:inline-block;position:relative;overflow:hidden;flex:none;vertical-align:middle;border-radius:22%}.kfx-lp svg{display:block;width:100%;height:100%;transform-origin:50% 100%}' +
    '.kfx-lp.go svg{animation:kfxUp 1.1s cubic-bezier(.22,1,.36,1)}@keyframes kfxUp{0%{transform:translateY(100%) rotate(-10deg)}45%{transform:translateY(-3%) rotate(4deg)}62%{transform:translateY(0) rotate(-3deg)}80%{transform:rotate(1.5deg)}100%{transform:none}}' +
    '.kfx-glow,.tm.flash{animation:kfxGlow 1.2s ease-out}@keyframes kfxGlow{0%{box-shadow:inset 0 0 0 2px #19DF82,inset 0 0 24px rgba(25,223,130,.55)}100%{box-shadow:inset 0 0 0 0 rgba(25,223,130,0),inset 0 0 0 rgba(25,223,130,0)}}' +
    '.kfx-gv{display:block;margin:0 auto -1vh;width:var(--gw,clamp(110px,19vh,230px));height:auto;overflow:visible}' +
    '.kfx-gv .hm{transform-origin:418px 256px;transform:rotate(26deg) translateY(-10px)}.kfx-gv.go .hm{animation:kfxStrike 1.05s cubic-bezier(.22,1,.36,1) forwards}' +
    '@keyframes kfxStrike{0%{transform:rotate(18deg) translateY(0)}38%{transform:rotate(48deg) translateY(-26px)}46%{transform:rotate(50deg) translateY(-28px)}58%{transform:rotate(-3deg) translateY(5px)}68%{transform:rotate(8deg) translateY(-6px)}82%{transform:rotate(1deg) translateY(1px)}100%{transform:rotate(14deg) translateY(-6px)}}' +
    '.kfx-gv .fl{opacity:0}.kfx-gv.go .fl{animation:kfxFlash .5s ease-out .6s}@keyframes kfxFlash{0%{opacity:1}100%{opacity:0}}' +
    '.kfx-gv .rp{opacity:0;transform-origin:185px 262px}.kfx-gv.go .rp{animation:kfxRip .9s cubic-bezier(.16,1,.3,1) .6s}.kfx-gv.go .rp2{animation-delay:.7s}' +
    '@keyframes kfxRip{0%{transform:scale(.5);opacity:.95}100%{transform:scale(2.6);opacity:0}}' +
    '.kfx-shake{animation:kfxShake .36s cubic-bezier(.36,.07,.19,.97) .6s both}@keyframes kfxShake{20%{transform:translate(-4px,4px)}45%{transform:translate(4px,-3px)}70%{transform:translate(-2px,2px)}100%{transform:none}}' +
    '.tm.flash{animation:kfxFlashIn .7s ease-out}@keyframes kfxFlashIn{0%{box-shadow:inset 0 0 0 3px rgba(255,210,63,.9),inset 0 0 22px rgba(255,210,63,.45)}100%{box-shadow:inset 0 0 0 0 rgba(255,210,63,0),inset 0 0 0 rgba(255,210,63,0)}}' +
    /* XBID logo pulse + shockwave inside the timer ring when no countdown is running */
    '.ring span.kx{position:relative;overflow:hidden;font-size:0!important}.pring>span.kx{position:absolute;inset:0;border-radius:50%;overflow:hidden;font-size:0!important}.ring span.kx>span.kxr,.pring>span.kx>span.kxr{position:absolute;inset:0;width:auto!important;height:auto!important;margin:0!important;padding:0!important;background:none!important;border:0!important;box-shadow:none!important;border-radius:50%;display:grid;place-items:center}' +
    '.kxr img{width:76%;height:auto;display:block;filter:drop-shadow(0 0 6px rgba(25,223,130,.45));animation:kxPulse 2.4s cubic-bezier(.22,1,.36,1) infinite}' +
    '.kxr i{position:absolute;left:50%;top:50%;width:78%;height:78%;border-radius:50%;border:2px solid #19DF82;opacity:0;animation:kxWave 2.4s cubic-bezier(.16,1,.3,1) infinite}.kxr i+i{border-color:rgba(255,255,255,.5);animation-delay:.25s}' +
    '@keyframes kxPulse{0%,100%{transform:scale(1)}22%{transform:scale(1.08)}42%{transform:scale(.98)}60%{transform:scale(1.02)}}' +
    '@keyframes kxWave{0%{transform:translate(-50%,-50%) scale(.55);opacity:.85}60%,100%{transform:translate(-50%,-50%) scale(1.45);opacity:0}}' +
    '.kxr.still img{animation:none;opacity:.5;filter:none;width:62%;transform:translateY(-28%)}.kxr.still i{display:none}.kxr b{position:absolute;top:56%;left:0;right:0;text-align:center;font:800 clamp(7px,1.1vh,10px) Inter,sans-serif;letter-spacing:.08em;color:#ffd21f;line-height:1}' +
    '.kxg{width:86%;height:86%;overflow:visible}.kxgh{transform-origin:86px 50px;animation:kxTap 1.1s cubic-bezier(.36,0,.66,-.4) infinite}.kxgf{animation:kxFl 1.1s ease-out infinite}' +
    '@keyframes kxTap{0%,100%{transform:rotate(-24deg)}50%{transform:rotate(-24deg)}62%{transform:rotate(2deg)}72%{transform:rotate(-6deg)}}@keyframes kxFl{0%,58%{opacity:0}63%{opacity:.9}90%,100%{opacity:0}}' +
    '@media (prefers-reduced-motion:reduce){.kxr img,.kxr i,.kxgh,.kxgf{animation:none!important}.kxr i{display:none}}' +
    '@media (prefers-reduced-motion:reduce){.kfx{display:none!important}.kfx-gv .hm{animation:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(n) { return (+n || 0).toLocaleString('en-IN'); }
  function add(cls, x, y, html, style) {
    var d = document.createElement('div'); d.className = 'kfx ' + cls; d.style.left = x + 'px'; d.style.top = y + 'px';
    if (style) for (var k in style) d.style[k] = style[k];
    if (html) d.innerHTML = html; document.body.appendChild(d); return d;
  }

  /* the XBID bidding paddle: team logo on a white face, team code on the green strip */
  function paddleSVG(t, mine) {
    return '<svg viewBox="0 0 120 160" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="overflow:visible;filter:drop-shadow(0 10px 14px rgba(0,0,0,.4))">' +
      '<defs><linearGradient id="kfxN" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#143A66"/><stop offset=".5" stop-color="#0A2240"/><stop offset="1" stop-color="#051326"/></linearGradient>' +
      '<linearGradient id="kfxF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#11294B"/><stop offset=".6" stop-color="#091930"/><stop offset="1" stop-color="#050E1D"/></linearGradient></defs>' +
      '<rect x="53" y="100" width="14" height="6" rx="2" fill="#CBD5E1"/><path d="M54 105h12l1.5 46c0 5-3.5 8-7.5 8s-7.5-3-7.5-8z" fill="url(#kfxN)"/>' +
      '<rect x="58.5" y="112" width="3" height="40" rx="1.5" fill="#12B86A"/>' +
      '<rect x="8" y="4" width="104" height="100" rx="20" fill="url(#kfxF)" stroke="' + (mine ? '#ffd21f' : '#19DF82') + '" stroke-width="' + (mine ? 3.4 : 2.6) + '"/>' +
      '<rect x="13" y="9" width="94" height="90" rx="16" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="1"/>' +
      '<circle cx="60" cy="42" r="28" fill="#fff"/>' +
      '<path d="M20 24v-6c0-1.4 1-2.4 2.4-2.4H29M100 24v-6c0-1.4-1-2.4-2.4-2.4H91" stroke="#19DF82" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      '<image href="' + esc(t.logo) + '" x="35" y="17" width="50" height="50" preserveAspectRatio="xMidYMid meet"/>' +
      '<rect x="22" y="76" width="76" height="18" rx="9" fill="#12B86A"/><circle cx="32" cy="85" r="3" fill="#04130B"/>' +
      '<text x="64" y="90" text-anchor="middle" font-family="Saira Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="13" letter-spacing="1.5" fill="#04130B">' + esc(t.c || '') + '</text></svg>';
  }

  /* the paddle that takes the place of the leading team's logo – same box, nothing else moves or is covered */
  function slotSVG(t, mine) {
    var rim = mine ? '#ffd21f' : '#19DF82';
    return '<svg viewBox="0 0 100 112" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><linearGradient id="kfxS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#11294B"/><stop offset=".6" stop-color="#091930"/><stop offset="1" stop-color="#050E1D"/></linearGradient></defs>' +
      '<rect x="43" y="84" width="14" height="28" rx="5" fill="#0A2240" stroke="#1E3A5F" stroke-width="1.5"/><rect x="48" y="90" width="4" height="18" rx="2" fill="#12B86A"/>' +
      '<rect x="5" y="3" width="90" height="84" rx="20" fill="url(#kfxS)" stroke="' + rim + '" stroke-width="5"/>' +
      '<circle cx="50" cy="45" r="32" fill="#fff"/><image href="' + esc(t.logo) + '" x="21" y="16" width="58" height="58" preserveAspectRatio="xMidYMid meet"/></svg>';
  }
  function decorate(row, t, mine, go) {
    if (!row) return; var im = row.querySelector('img'); if (!im) return;
    var w = im.offsetWidth, h = im.offsetHeight; if (!w || !h) return;
    var sp = document.createElement('span'); sp.className = 'kfx-lp' + (go && !still ? ' go' : ''); sp.style.width = w + 'px'; sp.style.height = h + 'px';
    sp.innerHTML = slotSVG(t, mine); im.replaceWith(sp);
  }

  /* raise a paddle above an element (team tile or price) */
  var lastP = 0;
  function paddle(el, t, amt, opt) {
    opt = opt || {}; if (still || !el || !t || document.hidden) return;
    var now = Date.now(); if (now - lastP < 250) return; lastP = now;   // a burst of bids shows one paddle at a time
    var r = el.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
    var h = opt.size || 96, w = h * .75, cx = r.left + r.width / 2, top = Math.max(26, r.top + r.height * .55 - h * .8);   // handle in the team's own tile, paddle head rising out of it
    var p = add('kfx-pad', cx - w / 2, top, paddleSVG(t, opt.mine), { width: w + 'px', height: h + 'px' });
    var hy = top + h * .3;
    var a = add('kfx-arc', cx, hy, '', { width: h * .9 + 'px', height: h * .9 + 'px' });
    var sp = [];
    for (var i = 0; i < 6; i++) {
      var ang = -Math.PI * Math.random(), d = 30 + Math.random() * 40;
      var s = add('kfx-sp', cx - 3 + (Math.random() - .5) * w * .6, hy + (Math.random() - .5) * h * .2, '', { background: i % 2 ? '#0A2240' : '#12B86A' });
      s.style.setProperty('--sx', Math.cos(ang) * d + 'px'); s.style.setProperty('--sy', Math.sin(ang) * d + 'px'); sp.push(s);
    }
    var tag = add('kfx-tag', cx, Math.max(2, top - 6), (opt.mine ? 'YOUR BID · ' : esc(t.c) + ' · ') + fmt(amt));
    setTimeout(function () { [p, a, tag].concat(sp).forEach(function (n) { n.remove(); }); }, 1800);
  }

  /* the XBID gavel striking its sound block – drawn once, replayed on each SOLD */
  var GAVEL = '<svg class="kfx-gv" viewBox="60 120 400 190" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<defs><linearGradient id="kgN" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#143A66"/><stop offset=".45" stop-color="#0A2240"/><stop offset="1" stop-color="#051326"/></linearGradient>' +
    '<linearGradient id="kgS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#E2E8F0"/><stop offset="1" stop-color="#94A3B8"/></linearGradient>' +
    '<linearGradient id="kgG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#19DF82"/><stop offset=".55" stop-color="#12B86A"/><stop offset="1" stop-color="#0B8A4E"/></linearGradient>' +
    '<radialGradient id="kgF"><stop offset="0" stop-color="#19DF82" stop-opacity=".9"/><stop offset=".7" stop-color="#12B86A" stop-opacity=".25"/><stop offset="1" stop-color="#0A2240" stop-opacity="0"/></radialGradient></defs>' +
    '<ellipse class="rp" cx="185" cy="262" rx="70" ry="16" fill="none" stroke="#19DF82" stroke-width="3"/><ellipse class="rp rp2" cx="185" cy="262" rx="70" ry="16" fill="none" stroke="#ffd21f" stroke-width="2"/>' +
    '<path d="M98 272c0 16 174 16 174 0l-8 18c0 13-158 13-158 0z" fill="url(#kgN)"/><path d="M102 268c0 15 166 15 166 0l-2 6c0 14-162 14-162 0z" fill="url(#kgS)"/>' +
    '<ellipse cx="185" cy="264" rx="84" ry="20" fill="url(#kgN)" stroke="#1E3A5F" stroke-width="1.5"/><ellipse cx="185" cy="262" rx="70" ry="15" fill="none" stroke="url(#kgG)" stroke-width="3.5"/>' +
    '<ellipse cx="185" cy="261" rx="54" ry="11" fill="#0D2B50" stroke="#94A3B8" stroke-width="1.2"/><ellipse class="fl" cx="185" cy="261" rx="72" ry="16" fill="url(#kgF)"/>' +
    '<g class="hm"><path d="M210 214l202 32c12 2 16 18 0 20l-202-34z" fill="url(#kgN)" stroke="#061529" stroke-width="1.5"/><path d="M222 221l182 31-1 5-181-31z" fill="url(#kgG)"/>' +
    '<rect x="382" y="242" width="38" height="26" rx="11" transform="rotate(8.5 382 242)" fill="url(#kgN)" stroke="#12B86A" stroke-width="2"/><circle cx="416" cy="257" r="7" fill="url(#kgS)"/><circle cx="416" cy="257" r="3.5" fill="#12B86A"/>' +
    '<g transform="rotate(8.5 185 218)"><rect x="148" y="160" width="74" height="114" rx="14" fill="url(#kgN)" stroke="#051326" stroke-width="2"/>' +
    '<rect x="144" y="152" width="82" height="15" rx="6" fill="url(#kgS)"/><rect x="144" y="267" width="82" height="15" rx="6" fill="url(#kgS)"/>' +
    '<rect x="150" y="167" width="70" height="7" rx="2" fill="url(#kgG)"/><rect x="150" y="260" width="70" height="7" rx="2" fill="url(#kgG)"/>' +
    '<rect x="148" y="186" width="74" height="62" fill="#F8FAFC"/><text x="185" y="226" text-anchor="middle" font-family="Saira Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="24" fill="#0A2240">X<tspan fill="#12B86A">BID</tspan></text>' +
    '<rect x="155" y="156" width="10" height="122" rx="4" fill="#fff" opacity=".22"/></g></g></svg>';
  function gavel(host, opt) {
    if (!host) return; opt = opt || {};
    var g = host.querySelector(':scope > .kfx-gv');
    if (!g) { var tmp = document.createElement('div'); tmp.innerHTML = GAVEL; g = tmp.firstChild; host.insertBefore(g, host.firstChild.nodeType === 1 && host.firstChild.tagName === 'BUTTON' ? host.firstChild.nextSibling : host.firstChild); }
    if (opt.w) g.style.setProperty('--gw', opt.w);
    g.style.display = ''; g.classList.remove('go'); void g.getBoundingClientRect(); if (!still) g.classList.add('go');
    var w = host.querySelector('.w'); if (w && !still) { w.classList.remove('kfx-shake'); void w.offsetWidth; w.classList.add('kfx-shake'); }
  }
  function gavelHide(host) { var g = host && host.querySelector(':scope > .kfx-gv'); if (g) g.style.display = 'none'; }

  /* watch the state: a new bid raises a paddle, a SOLD strikes the gavel */
  var prev = null;
  function onState(s, o) {
    o = o || {}; var p = prev; prev = s ? { pid: s.cur && s.cur.pid, bid: s.cur && s.cur.bid, by: s.cur && s.cur.by, phase: s.phase, last: s.last && (s.last.pid + '|' + s.last.team) } : null;
    if (!s || !p || !window.KA) return;
    if (o.gavel) {
      var host = o.gavel();
      if (s.phase === 'sold' && s.last && s.last.team != null) { if (p.phase !== 'sold' || p.last !== (s.last.pid + '|' + s.last.team)) setTimeout(function () { gavel(host, { w: o.gavelW }); }, 30); }
      else gavelHide(host);
    }
  }
  /* small XBID gavel for the ring while "going" – taps its block */
  var MINIGAVEL = '<svg class="kxg" viewBox="10 14 84 76" xmlns="http://www.w3.org/2000/svg" aria-label="Going">' +
    '<ellipse cx="38" cy="80" rx="27" ry="7" fill="#0A2240" stroke="#19DF82" stroke-width="2.5"/><ellipse class="kxgf" cx="38" cy="78" rx="20" ry="4.5" fill="#19DF82" opacity="0"/>' +
    '<g class="kxgh"><rect x="40" y="44.5" width="50" height="10" rx="5" fill="#1E3A5F" stroke="#0A2240" stroke-width="1"/><rect x="68" y="46.5" width="18" height="6" rx="3" fill="#12B86A"/>' +
    '<rect x="22" y="26" width="26" height="46" rx="6" fill="#0A2240" stroke="#19DF82" stroke-width="2.5"/><rect x="19" y="22" width="32" height="7" rx="3" fill="#E2E8F0"/><rect x="19" y="69" width="32" height="7" rx="3" fill="#E2E8F0"/>' +
    '<rect x="24" y="40" width="22" height="16" fill="#F8FAFC"/><text x="35" y="51.5" text-anchor="middle" font-family="Saira Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="9" letter-spacing="-.2" fill="#0A2240">X<tspan fill="#12B86A">BID</tspan></text></g></svg>';
  /* timer ring when no countdown runs: XBID mark pulses (still + PAUSED when paused, hammer while going) */
  function ring(el, phase) {
    if (!el) return;
    if (phase === 'going') { if (el.dataset.kx === 'going' && el.querySelector('.kxg')) return; el.dataset.kx = 'going'; el.classList.add('kx'); el.innerHTML = '<span class="kxr">' + MINIGAVEL + '</span>'; return; }
    var k = phase === 'paused' ? 'paused' : 'idle';
    if (el.dataset.kx === k && el.querySelector('.kxr')) return;   // already showing – never restart the animation every tick
    el.dataset.kx = k; el.classList.add('kx');
    el.innerHTML = '<span class="kxr' + (k === 'paused' ? ' still' : '') + '"><i></i><i></i><img src="m/xbid-mark-white.png?v=1" alt="XBID">' + (k === 'paused' ? '<b>PAUSED</b>' : '') + '</span>';
  }
  function ringNum(el, txt) { if (!el) return; if (el.dataset.kx) { el.dataset.kx = ''; el.classList.remove('kx'); } el.textContent = txt; }
  window.KFX = { paddle: paddle, gavel: gavel, onState: onState, ring: ring, ringNum: ringNum };
})();
