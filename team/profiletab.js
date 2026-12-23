/* Team Desk: "Player Cards" tab. The owner sees how many players have completed their player card, who is pending, and gets the
 * link + a ready WhatsApp message for the team group. Needs desk.js (S, tab), common.js and profile/config.js. */
(function () {
  Object.assign(window.TX, {
    tabProf: ['Player Cards', 'പ്ലെയർ കാർഡ്'], pfTitle: ['Player Cards', 'പ്ലെയർ കാർഡ്'],
    pfNote: ['Every player confirms the photo, CricHeroes ID and jersey we already have, and adds a few details. It takes about 2 minutes. Share the link in your team group.', 'ഓരോ കളിക്കാരനും നമ്മുടെ കയ്യിലുള്ള ഫോട്ടോ, CricHeroes ID, ജഴ്സി എന്നിവ ശരിയാണെന്ന് ഉറപ്പാക്കി ഏതാനും വിവരങ്ങൾ കൂടി നൽകണം. ഏകദേശം 2 മിനിറ്റ് മതി. ലിങ്ക് ടീം ഗ്രൂപ്പിൽ പങ്കിടുക.'],
    pfLive: ['📊 Live view: all teams', '📊 എല്ലാ ടീമുകളുടെയും Live വിവരം'],
    pfDup: ['Jersey number used twice: {l}. Please fix it in the Jersey tab.', 'Jersey നമ്പർ രണ്ട് പേർക്ക്: {l}. Jersey ടാബിൽ തിരുത്തുക.'],
    pfReady: ['{d} of {n} players ready', '{n} കളിക്കാരിൽ {d} പേർ തയ്യാർ'], pfAllReady: ['All players are ready. Well done!', 'എല്ലാ കളിക്കാരും തയ്യാർ. അഭിനന്ദനങ്ങൾ!'],
    pfLinkH: ['Player link', 'പ്ലെയർ ലിങ്ക്'], pfOpen: ['Open', 'തുറക്കുക'], pfMsgH: ['Message for your players (you can edit it)', 'കളിക്കാർക്കുള്ള സന്ദേശം (മാറ്റാം)'],
    pfWa: ['Send on WhatsApp', 'WhatsApp-ൽ അയക്കുക'], pfCopyMsg: ['Copy message', 'സന്ദേശം copy ചെയ്യുക'], pfPending: ['Still to do', 'ബാക്കിയുള്ളവർ'], pfDone: ['Ready', 'തയ്യാർ'],
    pfRefresh: ['Refresh', 'പുതുക്കുക'], pfLoading: ['Loading…', 'ലോഡ് ചെയ്യുന്നു…'], pfErr: ['Could not load. Try again.', 'ലോഡ് ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കുക.'],
    pfDemo: ['DEMO · made-up players, nothing is saved. The real page goes live soon.', 'ഡെമോ · സാങ്കല്പിക കളിക്കാർ, ഒന്നും സേവ് ആകില്ല. യഥാർത്ഥ പേജ് ഉടൻ തുറക്കും.'], pfNoneP: ['Nobody is pending.', 'ആരും ബാക്കിയില്ല.']
  });
  const css = document.createElement('style');
  css.textContent = '.ic-prof::before{content:"🪪"}.pfring{--p:0;flex:none;width:92px;height:92px;border-radius:50%;background:conic-gradient(var(--ok) calc(var(--p)*1%),var(--line) 0);display:grid;place-items:center;transition:background .6s}' +
    '.pfring i{font-style:normal;width:70px;height:70px;border-radius:50%;background:var(--surface);display:grid;place-items:center;font:800 22px var(--display)}.pfhead{display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin:10px 0}' +
    '.pfchips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.pfchip{padding:5px 11px;border-radius:999px;font-weight:700;font-size:13px;background:var(--amber-soft);color:var(--amber)}.pfchip.ok{background:var(--ok-soft);color:var(--ok)}' +
    '.pfspin{display:inline-block;width:16px;height:16px;border:3px solid var(--line);border-top-color:var(--ok);border-radius:50%;vertical-align:-3px;animation:pfsp .8s linear infinite}@keyframes pfsp{to{transform:rotate(360deg)}}.pfmsg{width:100%;min-height:150px;font:14px/1.5 var(--body);border:1.5px solid var(--line);border-radius:10px;padding:10px;background:var(--bg);color:var(--ink);resize:vertical}.pflink{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.pflink input{flex:1;min-width:200px}';
  document.head.append(css);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  let ST = null, DEMO = false, LOAD = false, ERR = '', TIMER = null, MSG = null;
  const link = () => new URL('profile/?team=' + slug(title(S.team)) + (DEMO ? '&demo=1' : ''), location.href).href;
  function message() {
    return ['👉 ' + link(), '', '*KNPL-7 Player Card · ' + title(S.team) + '*',
      'Confirm your photo, CricHeroes ID and jersey in 2 minutes.', 'ഫോട്ടോ, CricHeroes ID, ജഴ്സി എന്നിവ 2 മിനിറ്റിൽ ഉറപ്പാക്കൂ.',
      'Pick your name, then enter the last 4 digits of your registered WhatsApp number.', 'പേര് തിരഞ്ഞെടുത്ത്, രജിസ്റ്റർ ചെയ്ത WhatsApp നമ്പറിന്റെ അവസാന 4 അക്കം നൽകുക.'].join('\n');
  }
  async function copy(text, btn) { try { await navigator.clipboard.writeText(text); } catch (e) { const ta = document.createElement('textarea'); ta.value = text; document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); } const o = btn.textContent; btn.textContent = t('copied'); setTimeout(() => btn.textContent = o, 1400); }
  function paint() {
    const box = $('profbox'); if (!box) return;
    if (!ST) { box.innerHTML = '<div class="card"><p class="muted">' + (ERR ? '' : '<span class="pfspin"></span> ') + esc(ERR || t('pfLoading')) + '</p>' + (ERR ? '<button class="btn sm" id="pfRetry">' + esc(t('pfRefresh')) + '</button>' : '') + '</div>'; const r = $('pfRetry'); if (r) r.onclick = () => load(); return; }
    const pct = ST.total ? Math.round(ST.done / ST.total * 100) : 0, pend = ST.players.filter(p => !p.done), done = ST.players.filter(p => p.done);
    if (window.PROFILE_FROZEN && !DEMO) {   // collection closed: no link or share message, just the final list
      box.innerHTML = '<div class="card"><h2>' + esc(t('pfTitle')) + '</h2><p style="background:#e8f7ee;color:#137333;font-weight:800;border-radius:10px;padding:10px 12px;margin:8px 0">✅ ' + esc('All Player Cards completed and frozen on ' + window.PROFILE_FROZEN + '. No more changes can be made. / എല്ലാ Player Card-ഉം പൂർത്തിയായി, freeze ചെയ്തു.') + '</p>' +
        '<div class="pfhead"><div class="pfring" style="--p:' + pct + '"><i>' + pct + '%</i></div><div><b>' + esc(t('pfReady', {d: ST.done, n: ST.total})) + '</b></div></div></div>' +
        '<div class="card">' + (pend.length ? '<h3>' + esc(t('pfPending')) + ' (' + pend.length + ')</h3><div class="pfchips">' + pend.map(p => '<span class="pfchip">' + esc(p.name) + '</span>').join('') + '</div>' : '') +
        '<h3' + (pend.length ? ' style="margin-top:16px"' : '') + '>' + esc(t('pfDone')) + ' (' + done.length + ')</h3><div class="pfchips">' + done.map(p => '<span class="pfchip ok">✓ ' + esc(p.name) + '</span>').join('') + '</div></div>';
      return;
    }
    if (MSG === null) MSG = message();
    box.innerHTML = (DEMO ? '<div class="card" style="background:var(--amber-soft);color:var(--amber);font-weight:700">' + esc(t('pfDemo')) + '</div>' : '') +
      '<div class="card"><h2>' + esc(t('pfTitle')) + '</h2><p class="muted">' + esc(t('pfNote')) + '</p>' +
      '<p style="margin:6px 0 10px"><a class="btn sm" target="_blank" rel="noopener" href="profile/live/">' + esc(t('pfLive')) + '</a></p>' +
      '<div class="pfhead"><div class="pfring" style="--p:' + pct + '"><i>' + pct + '%</i></div><div><b>' + esc(t('pfReady', {d: ST.done, n: ST.total})) + '</b><div class="small muted">' + esc(ST.done === ST.total && ST.total ? t('pfAllReady') : '') + '</div></div></div>' +
      '<div class="small" style="font-weight:700;margin-top:6px">' + esc(t('pfLinkH')) + '</div><div class="pflink"><input readonly value="' + esc(link()) + '" onclick="this.select()"><a class="btn sm" target="_blank" rel="noopener" href="' + esc(link()) + '">' + esc(t('pfOpen')) + '</a></div>' +
      '<div class="small" style="font-weight:700;margin-top:14px">' + esc(t('pfMsgH')) + '</div><textarea class="pfmsg" id="pfMsg"></textarea>' +
      '<div class="pflink" style="margin-top:8px"><button class="btn or" id="pfCopy">' + esc(t('pfCopyMsg')) + '</button><a class="btn" id="pfWa" target="_blank" rel="noopener">' + esc(t('pfWa')) + '</a><button class="btn ghost sm" id="pfRef">' + esc(t('pfRefresh')) + '</button></div></div>' +
      ((ST.jerseyDupes || []).length ? '<div class="card" style="background:var(--red-soft,#fde8e8);color:#b42318;font-weight:700">⚠️ ' + esc(t('pfDup', {l: ST.jerseyDupes.map(x => '#' + x.num + ' (' + x.names.join(', ') + ')').join('; ')})) + '</div>' : '') +
      '<div class="card"><h3>' + esc(t('pfPending')) + ' (' + pend.length + ')</h3>' + (pend.length ? '<div class="pfchips">' + pend.map(p => '<span class="pfchip">' + esc(p.name) + '</span>').join('') + '</div>' : '<p class="muted">' + esc(t('pfNoneP')) + '</p>') +
      (done.length ? '<h3 style="margin-top:16px">' + esc(t('pfDone')) + ' (' + done.length + ')</h3><div class="pfchips">' + done.map(p => '<span class="pfchip ok">✓ ' + esc(p.name) + '</span>').join('') + '</div>' : '') + '</div>';
    const ta = $('pfMsg'); ta.value = MSG; ta.oninput = () => { MSG = ta.value; $('pfWa').href = 'https://wa.me/?text=' + encodeURIComponent(MSG); }; $('pfWa').href = 'https://wa.me/?text=' + encodeURIComponent(MSG);
    $('pfCopy').onclick = () => copy(ta.value, $('pfCopy')); $('pfRef').onclick = () => load();
  }
  async function load(quiet) {
    if (LOAD) return; LOAD = true; if (!quiet) { ERR = ''; if (!ST) paint(); }
    try {
      if (window.PROFILE_API_URL) {
        let j = null, last = null;
        for (let k = 0; k < 3 && !j; k++) {                                   // first call after idle can be slow or fail once: retry quietly
          try { const ac = new AbortController(), to = setTimeout(() => ac.abort(), 20000); const r = await fetch(window.PROFILE_API_URL, {method: 'POST', body: JSON.stringify({fn: 'teamStatus', args: {team: S.team}}), redirect: 'follow', signal: ac.signal}); clearTimeout(to); const x = await r.json(); if (!x.ok) throw new Error(String(x.error || 'error').split('\n')[0]); j = x; } catch (e) { last = e; await new Promise(res => setTimeout(res, 900)); }
        }
        if (!j) throw last || new Error('no response');
        ST = j.result; DEMO = false;
      }
      else { if (!window.demoTeamStatus) await new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'profile/demo.js?v=1'; sc.onload = res; sc.onerror = rej; document.head.append(sc); }); ST = window.demoTeamStatus(S.team); DEMO = true; }
      ERR = '';
    } catch (e) { if (!quiet) ERR = t('pfErr') + ' (' + String(e && e.message || e).slice(0, 80) + ')'; }
    LOAD = false; MSG = MSG === null || quiet ? MSG : null; paint();
  }
  window.paintProf = () => { MSG = null; paint(); };
  window.renderProf = () => { if (!ST && !LOAD) load(); else paint(); if (!TIMER && !window.PROFILE_FROZEN) TIMER = setInterval(() => { const pg = document.getElementById('pg-prof'); if (pg && !pg.hidden && !document.hidden) load(true); }, 60000); };
  applyStatic();
})();
