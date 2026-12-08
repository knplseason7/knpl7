/* Team Desk ▸ Sponsorship: start a sponsorship request (price range → suggestions → brochures → WhatsApp),
   and follow up each request (opened · choosing · form · submitted · approved · receipt & poster). */
(function () {
  const HUB = 'https://knplseason7.github.io/knpl7-cover-drive/';
  const MULTI = 'https://script.google.com/macros/s/AKfycbzIXS5l4ne_7SlZZnJcRdCENAayBASFSYH6sMzr0hBCto30iGjs1qUxXb6ykdfC1Ds/exec';
  const DOCS = {
    annadanam: { c: '#4f9a3c', name: 'Annadanam Mithra', pdf: 'KNPL-7_Sponsorship_Brochure_5_ANNADANAM_MITHRA.pdf', one: '' },
    straight: { c: '#1f8f83', name: 'Straight Drive', pdf: 'KNPL-7_Sponsorship_Brochure_3_STRAIGHT_DRIVE.pdf', one: 'KNPL-7_OnePager_3_STRAIGHT_DRIVE.pdf' },
    flick: { c: '#d86a1e', name: 'The Flick', pdf: 'KNPL-7_Sponsorship_Brochure_2_FLICK.pdf', one: 'KNPL-7_OnePager_2_FLICK.pdf' },
    poster: { c: '#7556d6', name: 'The KNPL Poster Boy', pdf: 'KNPL-7_Sponsorship_Brochure_4_THE_KNPL_POSTER_BOY.pdf', one: 'KNPL-7_OnePager_4_THE_KNPL_POSTER_BOY.pdf' },
    cover: { c: '#b8860b', name: 'Cover Drive', pdf: 'KNPL-7_Sponsorship_Brochure_1_COVER_DRIVE.pdf', one: 'KNPL-7_OnePager_1_COVER_DRIVE.pdf' }
  };
  const ORDER = ['annadanam', 'straight', 'flick', 'poster', 'cover'];
  const PORTAL = { CD: 'cover-drive/', FL: 'flick/', SD: 'straight-drive/', PB: 'poster-boy/', AM: 'annadanam-mithra/' };
  const RANGES = [[0, 500], [500, 2000], [2000, 10000], [10000, 50000], [50000, 200000], [0, 0]];
  const L = (en, ml) => LANG === 'ml' ? ml : en;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const W = { step: 0, label: '', from: 0, to: 0, inv: null, err: '' };
  let FU = null, FUERR = '';

  async function multi(body) {
    const r = await fetch(MULTI, { method: 'POST', body: JSON.stringify(body) });
    const j = await r.json(); if (!j.ok) throw new Error(j.error || 'Request failed'); return j;
  }
  const teamNo = () => PORTAL_TEAMS.findIndex(n => sNorm(n) === sNorm(S.team)) + 1;
  const rangeTxt = (a, b) => !b ? L('Any amount', 'ഏത് തുകയും') : !a ? L('Up to ', '') + inr(b) + L('', ' വരെ') : b >= 200000 ? L('Above ', '') + inr(a) + L('', '-ന് മുകളിൽ') : inr(a) + ' – ' + inr(b);
  const inR = (a, from, to) => !to || (a.rate <= to && (a.rate >= from || (a.slots > 1 && a.rate * a.left >= from)));
  const nm = s => String(s).replace(/^KNPL-7\s+/, '').replace(/ Sponsor$/, '');
  function linkFor(inv) {
    const q = new URLSearchParams({ team: String(teamNo()) });
    if (inv) q.set('inv', inv);
    if (W.to) { q.set('min', String(W.from)); q.set('max', String(W.to)); }
    return HUB + '?' + q.toString();
  }

  /* ---------------- start a request ---------------- */
  function openWiz() { W.step = 1; W.inv = null; W.err = ''; paintWiz(); $('spWiz').hidden = false; $('spWiz').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  function paintWiz() {
    const box = $('spWiz'); if (W.step === 0) { box.hidden = true; return; }
    const head = `<div class="spw-head"><div class="spw-steps">${[L('Amount', 'തുക'), L('Suggestions', 'നിർദ്ദേശങ്ങൾ'), L('Send', 'അയയ്ക്കുക')].map((x, i) => `<span class="${i + 1 === W.step ? 'on' : i + 1 < W.step ? 'done' : ''}"><i>${i + 1}</i>${x}</span>`).join('')}</div><button class="btn sm ghost" data-w="close">✕</button></div>`;
    if (W.step === 1) {
      box.innerHTML = head + `<h3>${L('Who are you inviting, and what amount suits them?', 'ആരെയാണ് ക്ഷണിക്കുന്നത്, ഏത് തുകയാണ് അവർക്ക് ചേരുക?')}</h3>
        <label class="fl">${L('Sponsor name (only for your follow-up)', 'Sponsor-ന്റെ പേര് (നിങ്ങളുടെ Follow-up-ന് മാത്രം)')}</label>
        <input type="text" id="wLabel" maxlength="60" value="${esc(W.label)}" placeholder="${L('e.g. Ramesh uncle / Sree Traders', 'ഉദാ. രമേശ് അങ്കിൾ / Sree Traders')}">
        <label class="fl">${L('Amount range', 'തുകയുടെ പരിധി')}</label>
        <div class="chips2">${RANGES.map(([a, b]) => `<button class="chip2 ${W.from === a && W.to === b && W.picked ? 'on' : ''}" data-r="${a}-${b}">${rangeTxt(a, b)}</button>`).join('')}</div>
        <div class="two2"><div><label class="fl">${L('From ₹', 'മുതൽ ₹')}</label><input type="number" id="wFrom" min="0" value="${W.picked ? W.from || '' : ''}" placeholder="500"></div>
          <div><label class="fl">${L('To ₹', 'വരെ ₹')}</label><input type="number" id="wTo" min="0" value="${W.picked ? W.to || '' : ''}" placeholder="5000"></div></div>
        <p class="msg err">${esc(W.err)}</p>
        <div class="row"><button class="btn or big" data-w="suggest">${L('Show matching sponsorships →', 'ചേരുന്ന Sponsorships കാണിക്കുക →')}</button></div>`;
      return;
    }
    const av = (SPO ? SPO.av : []).filter(a => inR(a, W.from, W.to));
    const groups = ORDER.map(k => ({ k, d: DOCS[k], items: av.filter(a => a.key === k).sort((x, y) => x.rate - y.rate) })).filter(g => g.items.length);
    if (W.step === 2) {
      box.innerHTML = head + `<h3>${L('Open sponsorships for ', 'ലഭ്യമായ Sponsorships: ')}${rangeTxt(W.from, W.to)}</h3>
        <p class="small muted">${groups.length ? L('Download a brochure to send along, then continue to the WhatsApp message.', 'Brochure Download ചെയ്ത് ഒപ്പം അയയ്ക്കാം, പിന്നെ WhatsApp സന്ദേശത്തിലേക്ക് പോകാം.') : L('Nothing open in this range. Try a wider range.', 'ഈ പരിധിയിൽ ഒന്നും ലഭ്യമല്ല. പരിധി കൂട്ടി നോക്കൂ.')}</p>
        ${groups.map(g => `<div class="sgrp" style="--gc:${g.d.c}"><div class="sgh"><b>${esc(g.d.name)}</b><span class="small muted">${g.items.length} ${L('options', 'എണ്ണം')}</span>
            <a class="btn sm ghost" href="${HUB}brochures/${g.d.pdf}" download target="_blank" rel="noopener">⬇ ${L('Brochure', 'Brochure')}</a>${g.d.one ? `<a class="btn sm ghost" href="${HUB}brochures/${g.d.one}" download target="_blank" rel="noopener">⬇ ${L('One page', 'One page')}</a>` : ''}</div>
          <ul class="sgl">${g.items.slice(0, 8).map(a => `<li><span>${esc(nm(a.name))}</span><b>${inr(a.rate)}${a.slots > 1 ? `<small> · ${a.left} ${L('left', 'ബാക്കി')}</small>` : ''}</b></li>`).join('')}${g.items.length > 8 ? `<li class="muted small">+ ${g.items.length - 8} ${L('more on the page', 'കൂടി പേജിൽ')}</li>` : ''}</ul></div>`).join('')}
        <p class="msg err">${esc(W.err)}</p>
        <div class="row spw-bar"><button class="btn ghost" data-w="back1">← ${L('Change amount', 'തുക മാറ്റുക')}</button>${groups.length ? `<button class="btn or big" data-w="make">${L('Prepare WhatsApp message →', 'WhatsApp സന്ദേശം തയ്യാറാക്കുക →')}</button>` : ''}</div>`;
      return;
    }
    // step 3: message
    const link = linkFor(W.inv), msg = waMsg(groups, link);
    box.innerHTML = head + `<h3>${L('Send it to ', 'അയയ്ക്കാം: ')}${esc(W.label || L('your sponsor', 'Sponsor-ന്'))}</h3>
      <p class="small muted">${L('This link is only for this sponsor, so you can see below when they open it, choose, and pay.', 'ഈ Link ഈ Sponsor-ന് മാത്രം. അവർ തുറന്നോ, തിരഞ്ഞെടുത്തോ, പണമടച്ചോ എന്ന് താഴെ കാണാം.')}</p>
      <textarea id="wMsg" style="min-height:220px;font-size:14px">${esc(msg)}</textarea>
      <div class="row"><a class="btn ok big" id="wWa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">${L('Send on WhatsApp', 'WhatsApp-ൽ അയയ്ക്കുക')}</a>
        <button class="btn ghost" data-w="copymsg">${L('Copy message', 'സന്ദേശം Copy ചെയ്യുക')}</button><button class="btn ghost" data-w="copylink">${L('Copy link', 'Link Copy ചെയ്യുക')}</button></div>
      <p class="small ok-note">✓ ${L('Saved in Follow up below.', 'താഴെ Follow up-ൽ ചേർത്തു.')}</p>
      <div class="row"><button class="btn ghost" data-w="new">+ ${L('Invite another sponsor', 'മറ്റൊരു Sponsor-നെ ക്ഷണിക്കുക')}</button></div>`;
    $('wMsg').oninput = () => { $('wWa').href = 'https://wa.me/?text=' + encodeURIComponent($('wMsg').value); };
  }
  /* English sentence, then its Malayalam line */
  function waMsg(groups, link) {
    const team = title(S.team), who = W.label ? ' ' + W.label : '';
    const top = []; groups.forEach(g => g.items.slice(0, 3).forEach(a => top.push('• ' + nm(a.name) + ' – ' + inr(a.rate))));
    return [
      '🏏 *KNPL Season 7 · ' + team + '*', '',
      'Namaskaram' + who + '! We warmly invite you to be part of KNPL Season 7, our community cricket league (11–14 Feb 2027, Angamaly).',
      'നമസ്കാരം' + who + '! നമ്മുടെ സമുദായ ക്രിക്കറ്റ് ലീഗായ KNPL സീസൺ 7-ന്റെ (11–14 ഫെബ്രുവരി 2027, അങ്കമാലി) ഭാഗമാകാൻ സ്നേഹപൂർവ്വം ക്ഷണിക്കുന്നു.', '',
      'Here are a few sponsorships ' + (W.to ? 'from ' + rangeTxtEn(W.from, W.to) : 'still open') + ':',
      (W.to ? rangeTxtMl(W.from, W.to) + ' ഉള്ള ചില Sponsorships:' : 'ഇപ്പോഴും ലഭ്യമായ ചില Sponsorships:'),
      top.slice(0, 8).join('\n'), '',
      'Choose one in two minutes and pay by UPI. Your receipt and sponsor poster will come on WhatsApp.',
      'രണ്ട് മിനിറ്റിൽ തിരഞ്ഞെടുത്ത് UPI വഴി പണമടയ്ക്കാം. Receipt-ഉം Sponsor Poster-ഉം WhatsApp-ൽ ലഭിക്കും.', '',
      '👉 ' + link, '',
      'Thank you for supporting ' + team + ' and KNPL! 🙏',
      team + '-നെയും KNPL-നെയും പിന്തുണയ്ക്കുന്നതിന് ഹൃദയം നിറഞ്ഞ നന്ദി! 🙏', '', '– ' + team + ' · KNPL-7'
    ].join('\n');
  }
  const rangeTxtMl = (a, b) => !a ? inr(b) + ' വരെ' : b >= 200000 ? inr(a) + '-ന് മുകളിൽ' : inr(a) + ' മുതൽ ' + inr(b) + ' വരെ';
  const rangeTxtEn = (a, b) => !b ? 'any amount' : !a ? 'up to ' + inr(b) : b >= 200000 ? 'above ' + inr(a) : inr(a) + ' to ' + inr(b);

  async function make() {
    const btn = document.querySelector('[data-w=make]'); if (btn) { btn.disabled = true; btn.textContent = L('Preparing…', 'തയ്യാറാക്കുന്നു…'); }
    try {
      const r = await multi({ action: 'inviteCreate', code: CODE, label: W.label, from: W.from, to: W.to });
      W.inv = r.id; W.step = 3; W.err = ''; paintWiz(); loadFU();
    } catch (e) {
      // still let them share the plain team link if the follow-up service is unreachable
      W.inv = null; W.step = 3; W.err = ''; paintWiz();
      $('spWiz').insertAdjacentHTML('beforeend', `<p class="msg err">${L('Follow-up could not be saved (', 'Follow-up സേവ് ചെയ്യാനായില്ല (')}${esc(e.message)}). ${L('The link still works.', 'Link പ്രവർത്തിക്കും.')}</p>`);
    }
  }

  /* ---------------- follow up ---------------- */
  const STEPS = [['sent', L('Sent', 'അയച്ചു')], ['opened', L('Opened', 'തുറന്നു')], ['choosing', L('Choosing', 'തിരഞ്ഞെടുക്കുന്നു')], ['form', L('Filling form', 'Form പൂരിപ്പിക്കുന്നു')], ['submitted', L('Paid · awaiting approval', 'പണമടച്ചു · Approval കാത്ത്')], ['approved', L('Approved ✓', 'Approved ✓')]];
  function ago(iso) {
    if (!iso) return ''; const m = Math.round((Date.now() - new Date(iso)) / 60000);
    return m < 1 ? L('just now', 'ഇപ്പോൾ') : m < 60 ? m + L(' min ago', ' മിനിറ്റ് മുമ്പ്') : m < 1440 ? Math.round(m / 60) + L(' h ago', ' മണിക്കൂർ മുമ്പ്') : (Math.round(m / 1440) === 1 ? L('1 day ago', '1 ദിവസം മുമ്പ്') : Math.round(m / 1440) + L(' days ago', ' ദിവസം മുമ്പ്'));
  }
  function advice(v) {
    return { sent: L('Not opened yet. A gentle reminder after a day often helps.', 'ഇതുവരെ തുറന്നിട്ടില്ല. ഒരു ദിവസം കഴിഞ്ഞ് സ്നേഹപൂർവ്വം ഓർമ്മിപ്പിക്കാം.'),
      opened: L('Opened the page but has not chosen yet. A quick call can help them decide.', 'പേജ് തുറന്നു, ഇതുവരെ തിരഞ്ഞെടുത്തിട്ടില്ല. ഒരു ഫോൺ വിളി സഹായിക്കും.'),
      choosing: L('Was choosing a sponsorship. Ask if they have any questions.', 'Sponsorship തിരഞ്ഞെടുക്കുകയായിരുന്നു. സംശയങ്ങൾ ഉണ്ടോ എന്ന് ചോദിക്കാം.'),
      form: L('Reached the payment step but did not finish. Offer to help with UPI.', 'പണമടയ്ക്കുന്ന ഘട്ടം വരെ എത്തി, പൂർത്തിയാക്കിയില്ല. UPI-യിൽ സഹായിക്കാം.'),
      submitted: L('Paid. The KNPL finance team is verifying the payment.', 'പണമടച്ചു. KNPL Finance Team പരിശോധിക്കുന്നു.'),
      approved: L('Approved. Thank them, and share their receipt and poster.', 'Approved. നന്ദി പറഞ്ഞ് Receipt-ഉം Poster-ഉം അയയ്ക്കാം.'),
      rejected: L('Not approved – the payment could not be matched. Please contact the Sponsorship Desk.', 'Approve ആയില്ല – പണമടവ് കണ്ടെത്താനായില്ല. Sponsorship Desk-നെ ബന്ധപ്പെടുക.') }[v.stage] || '';
  }
  function paintFU() {
    $('fuTitle').textContent = L('Follow up your sponsors', 'Sponsors-നെ Follow up ചെയ്യുക');
    $('fuRefresh').textContent = L('↻ Refresh', '↻ പുതുക്കുക');
    $('fuNote').textContent = L('Every request you send from here is tracked: opened, choosing, filling the form, paid and approved.', 'ഇവിടെ നിന്ന് അയയ്ക്കുന്ന ഓരോ ക്ഷണവും: തുറന്നോ, തിരഞ്ഞെടുത്തോ, Form പൂരിപ്പിച്ചോ, പണമടച്ചോ, Approve ആയോ എന്ന് കാണാം.');
    const box = $('fuList');
    if (FUERR) { box.innerHTML = `<p class="msg err">${esc(FUERR)}</p>`; return; }
    if (!FU) { box.innerHTML = `<p class="small muted">${L('Loading…', 'ലോഡ് ചെയ്യുന്നു…')}</p>`; return; }
    if (!FU.length) { box.innerHTML = `<div class="fu-empty">${L('No requests yet. Tap <b>Start a sponsorship request</b> above to send your first one.', 'ഇതുവരെ ഒന്നുമില്ല. മുകളിലെ <b>Sponsorship അഭ്യർത്ഥന തുടങ്ങുക</b> അമർത്തി ആദ്യത്തേത് അയയ്ക്കൂ.')}</div>`; return; }
    box.innerHTML = FU.map(v => {
      const idx = v.stage === 'approved' ? 6 : v.stage === 'rejected' ? 4 : STEPS.findIndex(s => s[0] === v.stage);
      const steps = STEPS.map((s, i) => `<span class="${i < idx ? 'done' : i === idx ? (v.stage === 'rejected' ? 'bad' : 'on') : ''}"><i></i><em>${s[1]}</em></span>`).join('');
      const facts = [L('Sent ', 'അയച്ചത് ') + ago(v.created)];
      if (v.opens) facts.push(L('opened ', 'തുറന്നത് ') + v.opens + L(v.opens > 1 ? ' times' : ' time', ' തവണ') + ' · ' + L('last seen ', 'അവസാനം ') + ago(v.lastSeen));
      if (v.amount) facts.push(inr(v.amount));
      const recs = (v.receipts || []).map(r => `<span class="pill ${r.status === 'Confirmed' ? 'APPROVED' : r.status === 'Rejected' ? 'REJECTED' : 'PENDING'}">${esc(r.no)}</span>${r.status === 'Confirmed' ? ` <a class="btn sm ok" target="_blank" rel="noopener" href="${HUB}${PORTAL[(r.no.match(/^KNPL7-([A-Z]{2})-/) || [])[1]] || ''}?receipt=${encodeURIComponent(r.no)}&m=${encodeURIComponent(v.mobile || '')}">${L('Receipt & poster', 'Receipt & Poster')}</a>` : ''}`).join(' ');
      const remind = 'https://wa.me/?text=' + encodeURIComponent(L('Namaskaram! Just a gentle reminder about KNPL Season 7 sponsorship. It takes two minutes: ', 'നമസ്കാരം! KNPL സീസൺ 7 Sponsorship-നെക്കുറിച്ച് ഒരു ചെറിയ ഓർമ്മപ്പെടുത്തൽ. രണ്ട് മിനിറ്റ് മതി: ') + HUB + '?' + new URLSearchParams(Object.assign({ team: String(teamNo()), inv: v.id }, v.to ? { min: String(v.from || 0), max: String(v.to) } : {})) + ' 🙏');
      return `<div class="fu fu-${v.stage}"><div class="fu-top"><div><b>${esc(v.label || L('Sponsor', 'Sponsor'))}</b><span class="small muted"> · ${rangeTxt(Number(v.from) || 0, Number(v.to) || 0)}</span></div>
          <div class="small muted">${facts.join(' · ')}</div></div>
        <div class="fu-steps">${steps}</div>
        <p class="small fu-adv">${advice(v)}</p>
        <div class="row fu-act">${recs}${v.stage !== 'approved' && v.stage !== 'submitted' ? `<a class="btn sm ok" target="_blank" rel="noopener" href="${remind}">${L('Send reminder', 'ഓർമ്മിപ്പിക്കുക')}</a>` : ''}${!(v.receipts || []).length ? `<button class="btn sm ghost" data-del="${esc(v.id)}">${L('Remove', 'നീക്കുക')}</button>` : ''}</div></div>`;
    }).join('');
  }
  async function loadFU() {
    try { const r = await multi({ action: 'invites', code: CODE }); FU = r.invites; FUERR = ''; }
    catch (e) { FUERR = L('Could not load the follow-up list: ', 'Follow-up ലിസ്റ്റ് ലോഡ് ആയില്ല: ') + e.message; }
    paintFU();
  }

  /* ---------------- wiring ---------------- */
  window.spoExtra = function () {
    $('spStart').textContent = '➕ ' + L('Start a sponsorship request', 'Sponsorship അഭ്യർത്ഥന തുടങ്ങുക');
    $('spStartNote').textContent = L('Pick an amount range, get matching options with brochures, and send a WhatsApp message in 3 easy steps.', 'തുക തിരഞ്ഞെടുക്കൂ, ചേരുന്ന Sponsorships-ഉം Brochures-ഉം കാണൂ, WhatsApp സന്ദേശം അയയ്ക്കൂ – 3 എളുപ്പ ഘട്ടങ്ങൾ.');
    if (W.step) paintWiz();
    paintFU();
    if (FU === null && !FUERR && !loadFU.busy) { loadFU.busy = 1; loadFU().finally(() => loadFU.busy = 0); }
  };
  document.addEventListener('click', e => {
    if (e.target.closest('#spStart')) { openWiz(); return; }
    if (e.target.closest('#fuRefresh')) { FU = null; paintFU(); loadFU(); return; }
    const d = e.target.closest('[data-del]');
    if (d) { if (!confirm(L('Remove this request from your follow-up list?', 'ഈ ക്ഷണം Follow-up-ൽ നിന്ന് നീക്കണോ?'))) return; multi({ action: 'inviteDelete', code: CODE, id: d.dataset.del }).then(loadFU).catch(err => alert(err.message)); return; }
    const r = e.target.closest('[data-r]');
    if (r) { const [a, b] = r.dataset.r.split('-').map(Number); W.from = a; W.to = b; W.picked = 1; W.label = $('wLabel').value; paintWiz(); return; }
    const w = e.target.closest('[data-w]'); if (!w) return;
    const k = w.dataset.w;
    if (k === 'close') { W.step = 0; paintWiz(); }
    else if (k === 'suggest') {
      W.label = $('wLabel').value.trim();
      const f = Number($('wFrom').value) || 0, to = Number($('wTo').value) || 0;
      if ($('wFrom').value || $('wTo').value) { W.from = f; W.to = to; W.picked = 1; }
      if (!W.picked) { W.err = L('Please choose an amount range.', 'തുകയുടെ പരിധി തിരഞ്ഞെടുക്കുക.'); paintWiz(); return; }
      if (W.to && W.from > W.to) { W.err = L('"From" should be less than "To".', '"മുതൽ" "വരെ"-യിലും കുറവായിരിക്കണം.'); paintWiz(); return; }
      W.err = ''; W.step = 2; paintWiz();
      if (!SPO) loadSpo();
    }
    else if (k === 'back1') { W.step = 1; paintWiz(); }
    else if (k === 'make') make();
    else if (k === 'new') { W.step = 1; W.label = ''; W.picked = 0; W.from = W.to = 0; W.inv = null; paintWiz(); }
    else if (k === 'copymsg' || k === 'copylink') {
      const txt = k === 'copymsg' ? $('wMsg').value : linkFor(W.inv);
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).catch(() => {}).finally(() => { w.textContent = L('Copied ✓', 'Copy ചെയ്തു ✓'); setTimeout(() => paintWiz(), 1400); });
    }
  });
  setInterval(() => { if (!$('pg-spo').hidden && FU) loadFU(); }, 120000);
})();
