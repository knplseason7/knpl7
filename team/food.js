/* Team Desk: Food Arrangement tab. Needs desk.js (CODE, tab, TX), common.js and food/config.js. */
(function () {
  Object.assign(window.TX, {
    tabFood: ['Food', 'ഭക്ഷണം'], fdTitle: ['Food Arrangement', 'Food Arrangement (ഭക്ഷണ ക്രമീകരണം)'],
    fdNotOn: ['Food Arrangement is not switched on yet. Please read the rules below.', 'Food Arrangement ഇതുവരെ ആരംഭിച്ചിട്ടില്ല. താഴെയുള്ള നിയമങ്ങൾ വായിക്കുക.'],
    fdNotOpen: ['Opens on {d}. Please read the rules below.', '{d}-ന് തുറക്കും. താഴെയുള്ള നിയമങ്ങൾ വായിക്കുക.'], fdLoading: ['Loading…', 'ലോഡ് ചെയ്യുന്നു…'],
    fdConsentH: ['Start for your team', 'നിങ്ങളുടെ ടീമിന് ആരംഭിക്കുക'], fdConsentP: ['Enter the owner name to get the player link.', 'പ്ലെയർ ലിങ്ക് ലഭിക്കാൻ ഉടമയുടെ പേര് നൽകുക.'],
    fdOwnerName: ['Owner name', 'ഉടമയുടെ പേര്'], fdAgree: ['I have read the rules and accept them on behalf of my franchise.', 'നിയമങ്ങൾ വായിച്ചു, എന്റെ ഫ്രാഞ്ചൈസിക്ക് വേണ്ടി അംഗീകരിക്കുന്നു.'], fdAccept: ['Accept and show my code', 'അംഗീകരിച്ച് കോഡ് കാണിക്കുക'],
    fdCodeH: ['Your Food Team Code', 'നിങ്ങളുടെ Food Team Code'], fdCodeNote: ['Share it only with your own players. Never share it with another team.', 'സ്വന്തം കളിക്കാരോട് മാത്രം പങ്കുവെക്കുക. മറ്റ് ടീമുകളുമായി പങ്കുവെക്കരുത്.'],
    fdLink: ['Player link', 'പ്ലെയർ ലിങ്ക്'], fdOpenLink: ['Open', 'തുറക്കുക'], fdClosesNote: ['The Yes/No window closes on {d}.', 'Yes/No {d}-ന് അവസാനിക്കും.'],
    fdClosed: ['The Yes/No window has closed. Any change is made only by the Core Committee.', 'Yes/No അവസാനിച്ചു. മാറ്റങ്ങൾ Core Committee വഴി മാത്രം.'],
    fdMsg: ['Message for your players (you can edit it)', 'കളിക്കാർക്കുള്ള സന്ദേശം (മാറ്റാം)'], fdWa: ['Send on WhatsApp', 'WhatsApp-ൽ അയക്കുക'],
    fdAnswered: ['{n} players have answered', '{n} കളിക്കാർ ഉത്തരം നൽകി'], fdPlayers: ['Players who answered', 'ഉത്തരം നൽകിയവർ'],
    fdPlanH: ['Your counters and food record', 'നിങ്ങളുടെ കൗണ്ടറുകളും ഭക്ഷണ കണക്കും'], fdPlanNote: ['Your counter appears here automatically at 7:30 AM, 12:00 noon and 3:00 PM. Please inform your players.', 'നിങ്ങളുടെ കൗണ്ടർ രാവിലെ 7:30-നും ഉച്ചയ്ക്ക് 12:00-നും വൈകുന്നേരം 3:00-നും ഇവിടെ സ്വയം തെളിയും. കളിക്കാരെ അറിയിക്കുക.'],
    fdThMeal: ['Meal', 'നേരം'], fdThCounter: ['Counter', 'കൗണ്ടർ'], fdThYes: ['Yes', 'Yes'], fdThServed: ['Served', 'വിളമ്പി'], fdThBuf: ['Buffer', 'Buffer'],
    fdAtTime: ['Shown at {t}', '{t}-ന് കാണിക്കും'], fdNowH: ['Right now', 'ഇപ്പോൾ'], fdNowTxt: ['Your {m} counter is', 'നിങ്ങളുടെ {m} കൗണ്ടർ'],
    fdBmatch: ['Match here', 'ഇവിടെ മത്സരം'], fdBnearest: ['Nearest match', 'അടുത്ത മത്സരം'], fdBbalance: ['Committee split', 'Committee വിഭജനം'], fdBadmin: ['Set by Committee', 'Committee നിശ്ചയിച്ചത്'],
    fdCopyMsg: ['Copy message', 'സന്ദേശം copy ചെയ്യുക'], fdRulesH: ['Rules', 'നിയമങ്ങൾ'], fdRefresh: ['Refresh', 'പുതുക്കുക'], fdRetry: ['Try again', 'വീണ്ടും ശ്രമിക്കുക'],
    fdDemo: ['DEMO · try everything, nothing is saved. The real page opens on {d}.', 'ഡെമോ · എല്ലാം പരീക്ഷിക്കാം, ഒന്നും സേവ് ആകില്ല. യഥാർത്ഥ പേജ് {d}-ന് തുറക്കും.'], fdGuestH: ['Guests (max 5 per meal for 4 days)', 'അതിഥികൾ (4 ദിവസത്തേക്ക് ഓരോ നേരത്തിനും പരമാവധി 5)'], fdGuestNote: ['Tap + or − . Guests are counted in your Yes and eat from the Buffer at the counter.', '+ അല്ലെങ്കിൽ − ടാപ്പ് ചെയ്യുക. അതിഥികൾ നിങ്ങളുടെ Yes-ൽ കണക്കാകും; കൗണ്ടറിൽ Buffer-ൽ നിന്ന് വിളമ്പും.'], fdUsed: ['{u}/{m} used', '{u}/{m} ഉപയോഗിച്ചു'], fdGuestSaved: ['Saved ✔', 'സേവ് ചെയ്തു ✔'],
    fdDay: ['Day {n}', 'ദിവസം {n}'], fdBuf: ['Buffer', 'Buffer']
  });
  const MEAL = {B: ['Breakfast', '7:30', '9:00 AM', '7:30 AM'], L: ['Lunch', '12:00', '1:30 PM', '12:00 noon'], T: ['Tea', '3:00', '4:30 PM', '3:00 PM']};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  let FDEMO = false, FS = null, FTOKEN = '', FERR = '', FLOAD = false, FMSG = null, FTIMER = null;
  const win = m => MEAL[m][1] + '–' + MEAL[m][2];
  const rsvpLink = c => new URL('food/rsvp.html?' + (FDEMO ? 'demo=1' : 'c=' + c), location.href).href;
  const fmtClose = () => new Date(window.FOOD_CLOSES).toLocaleString('en-GB', {day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata'});
  const bothLang = (e, m) => e + '\n' + m;
  function codeMessage() {
    const link = rsvpLink(FS.code), tn = title(FS.team), cl = fmtClose();
    return [
      '*KNPL-7 Food · ' + tn + '*' + (FDEMO ? ' (DEMO)' : ''), '',
      'Please tap every meal you will eat before ' + cl + '. Pick your name, then enter the last 4 digits of your registered mobile. One count per meal per day.',
      cl + '-ന് മുൻപ് നിങ്ങൾ കഴിക്കുന്ന ഓരോ നേരവും ടാപ്പ് ചെയ്യുക. പേര് തിരഞ്ഞെടുത്ത്, രജിസ്റ്റർ ചെയ്ത മൊബൈലിന്റെ അവസാന 4 അക്കം നൽകുക. ഒരു നേരത്തിന് ഒരു ദിവസം ഒരു കൗണ്ട്.', '',
      '👉 ' + link, '',
      'Please do not waste food. Tap only the meals you will really eat.', 'ദയവായി ഭക്ഷണം പാഴാക്കരുത്. നിങ്ങൾ ശരിക്കും കഴിക്കുന്ന നേരങ്ങൾ മാത്രം ടാപ്പ് ചെയ്യുക.', '',
      'At the food counter, just tell your team name.', 'ഭക്ഷണ കൗണ്ടറിൽ ടീമിന്റെ പേര് പറഞ്ഞാൽ മതി.'
    ].join('\n');
  }
  function mealMessage(p) {
    const m = MEAL[p.meal][0];
    return ['*KNPL-7 · ' + m + ' counter*', '', m + ' counter today: *' + p.ground + '* (' + win(p.meal) + ').', 'ഇന്നത്തെ ' + m + ' കൗണ്ടർ: *' + p.ground + '* (' + win(p.meal) + ').', '', 'At the counter, tell your team name and wear your team jersey.', 'കൗണ്ടറിൽ ടീമിന്റെ പേര് പറയുകയും ടീം ജേഴ്സി ധരിക്കുകയും ചെയ്യുക.'].join('\n');
  }
  async function copy(text, btn) { try { await navigator.clipboard.writeText(text); } catch (e) { const ta = document.createElement('textarea'); ta.value = text; document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); } const o = btn.textContent; btn.textContent = t('copied'); setTimeout(() => btn.textContent = o, 1500); }
  function nowRow() {
    if (!FS.plan) return null; const nowMs = Date.now(), today = FS.plan.filter(p => p.startsAt && p.locked && p.ground && nowMs >= Date.parse(p.startsAt) - 60000 && nowMs < Date.parse(p.startsAt) + 90 * 60000 + 60000);
    return today[today.length - 1] || null;
  }
  function guestsHtml() {
    const G = FS.guests || {}, mx = FS.guestMax || 5, days = [1, 2, 3, 4], dis = FS.closed;
    let h = '<div class="card"><h3>' + esc(t('fdGuestH')) + '</h3><p class="small muted">' + esc(t('fdGuestNote')) + '</p><table class="gtbl"><thead><tr><th></th>' + days.map(d => '<th>' + esc(t('fdDay', {n: d})) + '</th>').join('') + '</tr></thead><tbody>';
    ['B', 'L', 'T'].forEach(m => {
      const used = days.reduce((a, d) => a + (G[d + m] || 0), 0);
      h += '<tr><td>' + esc(MEAL[m][0]) + '<div class="gused' + (used >= mx ? ' full' : '') + '">' + esc(t('fdUsed', {u: used, m: mx})) + '</div></td>' + days.map(d => { const n = G[d + m] || 0; return '<td><span class="stp"><button data-gm="' + d + m + '" data-dl="-1"' + (dis || n <= 0 ? ' disabled' : '') + '>−</button><b>' + n + '</b><button data-gm="' + d + m + '" data-dl="1"' + (dis || used >= mx ? ' disabled' : '') + '>+</button></span></td>'; }).join('') +
        '</tr>';
    });
    return h + '</tbody></table><div class="msg" id="fdGuestMsg" role="status"></div></div>';
  }
  function paintFood() {
    const box = $('foodbox'); if (!box) return;
    let h = '<div class="card"><div class="cardhead"><h2 style="margin:0">' + esc(t('fdTitle')) + '</h2><button class="btn ghost sm" id="fdRef">' + esc(t('fdRefresh')) + '</button></div>';
    if (FLOAD && !FS) h += '<p class="muted">' + esc(t('fdLoading')) + '</p>';
    if (FERR) h += '<div class="msg err">' + esc(FERR) + '</div>';
    if (FDEMO) h += '<div class="demoband">' + esc(t('fdDemo', {d: dmy('2027-02-05')})) + '</div>';
    if (!FS && !FLOAD && !window.FOOD_API_URL) h += '<div class="note">' + esc(t('fdNotOn')) + '</div>';
    h += '</div>';
    if (FS && FS.open && FS.consent) {
      const nr = nowRow();
      if (nr) h += '<div class="fnow"><div class="kick2">' + esc(t('fdNowH')) + '</div>' + esc(t('fdNowTxt', {m: MEAL[nr.meal][0]})) + '<b class="g">' + esc(nr.ground) + '</b><div class="small" style="margin-top:6px">' + esc(win(nr.meal)) + '</div><div class="row" style="margin-top:10px"><button class="btn or sm" id="fdNowCopy">' + esc(t('fdCopyMsg')) + '</button><a class="btn ok sm" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(mealMessage(nr)) + '">' + esc(t('fdWa')) + '</a></div></div>';
      h += '<div class="card"><h3>' + esc(t('fdLink')) + '</h3>';
      h += '<div class="linkrow"><input type="text" readonly id="fdLinkIn" value="' + esc(rsvpLink(FS.code)) + '"><button class="btn sm" id="fdLinkCopy">' + esc(t('copy')) + '</button><a class="btn or sm" target="_blank" rel="noopener" href="' + esc(rsvpLink(FS.code)) + '">' + esc(t('fdOpenLink')) + '</a></div>';
      h += '<p class="small ' + (FS.closed ? 'msg err' : 'muted') + '">' + esc(FS.closed ? t('fdClosed') : t('fdClosesNote', {d: fmtClose()})) + '</p>';
      h += '<div class="row" style="margin-top:10px"><a class="btn ok" id="fdWa" target="_blank" rel="noopener">' + esc(t('fdWa')) + '</a><button class="btn ghost" id="fdMsgCopy">' + esc(t('copy')) + '</button></div><details style="margin-top:8px"><summary class="small">' + esc(t('fdMsg')) + '</summary><textarea id="fdMsgIn" style="min-height:230px;font-size:14px;margin-top:6px"></textarea></details>';
      h += '<p class="small muted" style="margin-top:12px">' + esc(t('fdAnswered', {n: FS.players.length})) + '</p>';
      if (FS.players.length) h += '<details><summary class="small">' + esc(t('fdPlayers')) + '</summary><div class="small" style="margin-top:6px">' + FS.players.map(p => esc(p.name) + ' <span class="muted">(' + Object.values(p.a).filter(v => v === 1).length + '/12 Yes)</span>').join(' · ') + '</div></details>';
      h += '</div>';
      h += guestsHtml();
      h += '<div class="card"><h3>' + esc(t('fdPlanH')) + '</h3><p class="small muted">' + esc(t('fdPlanNote')) + '</p><div style="overflow-x:auto"><table class="ftbl"><thead><tr><th>' + esc(t('fdThMeal')) + '</th><th>' + esc(t('fdThCounter')) + '</th><th>' + esc(t('fdThYes')) + '</th><th>' + esc(t('fdThServed')) + '</th><th></th></tr></thead><tbody>';
      let lastDay = 0;
      FS.plan.forEach((p, i) => {
        if (p.day !== lastDay) { lastDay = p.day; h += '<tr class="dayrow"><td colspan="5">' + esc(t('fdDay', {n: p.day})) + (p.date ? ' · ' + esc(dmy(p.date)) : '') + '</td></tr>'; }
        const basis = p.basis ? '<span class="chip ' + (p.basis === 'admin' ? 'admin' : '') + '">' + esc(t({match: 'fdBmatch', nearest: 'fdBnearest', balance: 'fdBbalance', admin: 'fdBadmin'}[p.basis])) + '</span>' : '';
        const cell = p.ground ? '<span class="gr">' + esc(p.ground) + '</span>' + basis : '<span class="muted">' + esc(t('fdAtTime', {t: MEAL[p.meal][3]})) + '</span>';
        const used = p.locked ? '<b>' + p.served + '</b> / ' + p.yes + (p.buffer ? ' <span class="chip">+' + p.buffer + ' ' + esc(t('fdBuf')) + '</span>' : '') : '–';
        h += '<tr' + (nr && nr.day === p.day && nr.meal === p.meal ? ' class="cur"' : '') + '><td><b>' + esc(MEAL[p.meal][0]) + '</b><div class="small muted">' + esc(win(p.meal)) + '</div></td><td>' + cell + '</td><td>' + (p.yes || 0) + '</td><td>' + used + '</td><td>' + (p.ground ? '<button class="btn ghost sm" data-cm="' + i + '">' + esc(t('fdCopyMsg')) + '</button>' : '') + '</td></tr>';
      });
      h += '</tbody></table></div></div>';
    } else if (FS && FS.open) {
      h += '<div class="card"><h3>' + esc(t('fdConsentH')) + '</h3><p class="muted">' + esc(t('fdConsentP')) + '</p><label class="fl" for="fdOwner">' + esc(t('fdOwnerName')) + '</label><input type="text" id="fdOwner" maxlength="60"><div class="row"><button class="btn or" id="fdAccept" disabled>' + esc(t('fdAccept')) + '</button></div><div class="msg" id="fdMsgBox" role="status"></div></div>';
    }
    box.innerHTML = h; bind();
  }
  function bind() {
    const g = id => document.getElementById(id);
    if (g('fdRef')) g('fdRef').onclick = () => loadFood();
    if (g('fdOwner') && g('fdAccept')) g('fdOwner').oninput = () => g('fdAccept').disabled = g('fdOwner').value.trim().length < 2;
    if (g('fdAccept')) g('fdAccept').onclick = async () => { g('fdAccept').disabled = true; try { await foodApi('ownerConsent', {token: FTOKEN, name: g('fdOwner').value}); await loadFood(); } catch (e) { g('fdMsgBox').className = 'msg err'; g('fdMsgBox').textContent = msgOf(e); g('fdAccept').disabled = false; } };
    if (g('fdLinkCopy')) g('fdLinkCopy').onclick = () => copy(g('fdLinkIn').value, g('fdLinkCopy'));
    if (g('fdMsgIn')) { const ta = g('fdMsgIn'); ta.value = FMSG === null ? codeMessage() : FMSG; const wa = () => g('fdWa').href = 'https://wa.me/?text=' + encodeURIComponent(ta.value); wa(); ta.oninput = () => { FMSG = ta.value; wa(); }; g('fdMsgCopy').onclick = () => copy(ta.value, g('fdMsgCopy')); }
    document.querySelectorAll('[data-gm]').forEach(b => b.onclick = async () => {
      const k = b.dataset.gm, d = Number(k[0]), m = k[1], n = (FS.guests[k] || 0) + Number(b.dataset.dl), box = document.getElementById('fdGuestMsg');
      document.querySelectorAll('[data-gm]').forEach(x => x.disabled = true);
      try { const r = await foodApi('ownerGuests', {token: FTOKEN, day: d, meal: m, n}); FS.guests = r.guests; paintFood(); const bx = document.getElementById('fdGuestMsg'); bx.className = 'msg ok'; bx.textContent = t('fdGuestSaved'); }
      catch (e) { paintFood(); const bx = document.getElementById('fdGuestMsg'); bx.className = 'msg err'; bx.textContent = msgOf(e); }
    });
    if (g('fdNowCopy')) g('fdNowCopy').onclick = () => copy(mealMessage(nowRow()), g('fdNowCopy'));
    document.querySelectorAll('[data-cm]').forEach(b => b.onclick = () => copy(mealMessage(FS.plan[Number(b.dataset.cm)]), b));
  }
  async function startDemo() {   // before the real window opens the tab runs on made-up data inside the browser, so owners can practise
    await new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'food/demo.js?v=4'; sc.onload = res; sc.onerror = rej; document.head.append(sc); });
    await window.__demoReady; FDEMO = true; FMSG = null; FTOKEN = (await foodApi('ownerLogin', {code: 'X'})).token; FS = await foodApi('ownerState', {token: FTOKEN});
  }
  async function loadFood(quiet) {
    if (!window.FOOD_API_URL) { paintFood(); return; }
    if (!quiet) { FLOAD = true; FERR = ''; paintFood(); }
    try {
      if (!FTOKEN) FTOKEN = (await foodApi('ownerLogin', {code: CODE})).token;
      try { FS = await foodApi('ownerState', {token: FTOKEN}); if (!FS.open && !FDEMO) await startDemo(); }
      catch (e) { if (/log in again/i.test(e.message)) { FTOKEN = (await foodApi('ownerLogin', {code: CODE})).token; FS = await foodApi('ownerState', {token: FTOKEN}); } else throw e; }
      FERR = '';
    } catch (e) { if (!quiet) FERR = msgOf(e); }
    FLOAD = false; paintFood();
  }
  window.paintFood = paintFood;
  window.renderFood = () => { if (!FS && !FLOAD) loadFood(); else paintFood(); if (!FTIMER) FTIMER = setInterval(() => { const pg = document.getElementById('pg-food'); if (pg && !pg.hidden && !document.hidden && FTOKEN) loadFood(true); }, 60000); };
  applyStatic();
})();
