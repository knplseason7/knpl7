/* KNPL-7 Team Desk – Jersey sponsorship proposal (Jersey tab).
 * The team enters the sponsor's name and mobile (and, if agreed otherwise, a different amount), marks the logo positions on the
 * jersey design, chooses English / Malayalam and gets a formal 2-page A4 PDF to hand to the sponsor.
 * The pages are drawn on canvas (so Malayalam is shaped by the phone's own fonts) and packed into a PDF here – no outside library. */
(function () {
  'use strict';
  const STD_AMOUNT = 7500, PW = 794, PH = 1123, SC = 2;
  let NAVY = '#0b1a38', SAFF = '#e07a1f', INK = '#13213f', MUTED = '#5b6784', LINE = '#d9dfec', SOFT = '#f3f5fa';
  const RED = '#d6322a';
  let ACC = '#e07a1f', ACCB = '#ffb366', SUBB = '#d9e1f5', AMTBG = '#fff3e6', ALT = '#fafbfe', LBL = '#e9edf7', STRIPE = ['#e07a1f'];
  /* Team colour theme: the document takes its colours from the team's jersey palette (auction/data.json 'col'). */
  const TEAM_COL = {"devils-of-chithrakoot": ["#141414", "#C8102E", "#D4A43A"], "ayodhya-warriors": ["#6B1422", "#D4A43A"], "spartans-of-nalanda": ["#19C2C9", "#1C2B5A"], "mighty-mithilas": ["#FFFFFF", "#1C2B5A", "#F5C211"], "kalinga-united": ["#C8281E", "#1C2B5A", "#D4A43A"], "kurukshetra-yodhas": ["#8C9298", "#9E1B24", "#1E1E1E"], "jaguars-of-jhansi": ["#F26522", "#1C2B5A"], "knights-of-kanchi": ["#C4166C", "#D4A43A"], "kombans-of-pataleeputhra": ["#0F4D2E", "#E6D29A"], "kaaliyanz-of-dwaraka": ["#1E1647", "#5B2C83", "#D4A43A"], "madhura-mavericks": ["#1C2B5A", "#D8BD8C"], "panchaala-panthers": ["#141414", "#D71920"], "gandhara-giants": ["#1565C0", "#1C2B5A", "#E86A17"], "vamos-vrindavan": ["#0F5563", "#7A1630", "#D4A43A"], "guardians-of-kamboja": ["#D6E6F0", "#137A8A", "#12305A"], "varahas-of-vijayanagara": ["#FFD21F", "#13A3A0", "#1C2B5A"], "mighty-midhilas": ["#FFFFFF", "#1C2B5A", "#F5C211"]};
  const hx = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const xh = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mixc = (a, b, t) => { const x = hx(a), y = hx(b); return xh(x.map((v, i) => v + (y[i] - v) * t)); };
  const lumc = h => { const c = hx(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const contr = (a, b) => { const l1 = lumc(a), l2 = lumc(b); return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05); };
  const satc = h => { const c = hx(h), mx = Math.max.apply(null, c), mn = Math.min.apply(null, c); return mx ? (mx - mn) / mx : 0; };
  function applyTheme(teamName) {
    const cols = TEAM_COL[slug(teamName)]; if (!cols || !cols.length) return;
    let band = cols.slice().sort((a, b) => lumc(a) - lumc(b))[0]; if (lumc(band) > .2) band = mixc(band, '#000000', .55);
    const rest = cols.filter(c => c.toLowerCase() !== band.toLowerCase() && lumc(c) < .8);
    let acc = rest.slice().sort((a, b) => satc(b) - satc(a))[0] || mixc(band, '#ffffff', .55);
    const lite = (c, bg, min) => { let k = 0; while (contr(c, bg) < min && k++ < 20) c = mixc(c, '#ffffff', .12); return c; };
    const dark = (c, bg, min) => { let k = 0; while (contr(c, bg) < min && k++ < 20) c = mixc(c, '#000000', .1); return c; };
    NAVY = band; ACC = acc; SAFF = dark(acc, '#ffffff', 3.6);
    INK = mixc(band, '#000000', .45); MUTED = dark(mixc(band, '#ffffff', .4), '#ffffff', 4.6);
    ACCB = lite(acc, band, 4.5); SUBB = mixc(band, '#ffffff', .86);
    const t = k => mixc('#ffffff', band, k); SOFT = t(.07); LINE = t(.2); LBL = t(.11); ALT = t(.035); AMTBG = mixc('#ffffff', acc, .13);
    STRIPE = cols.filter(c => lumc(c) < .8).sort((a, b) => (a === acc ? -1 : 0) - (b === acc ? -1 : 0));
  }
  const L = (en, ml) => (typeof LANG !== 'undefined' && LANG === 'ml') ? ml : en;
  const DEF_MARK = [{ x: 0.74, y: 0.27, w: 0.2, h: 0.075, n: 1 }, { x: 0.1, y: 0.3, w: 0.11, h: 0.07, n: 2 }, { x: 0.9, y: 0.3, w: 0.11, h: 0.07, n: 3 }];
  const SRV = 'https://knpl7-finance-api.sobhapremierleague2020.workers.dev/jerseyprop';
  let ST = null, host = null, srvTeam = '', srvState = '', srvMsg = null;
  const srv = (fn, extra) => fetch(SRV, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ fn, code: CODE }, extra || {})) })
    .catch(() => { throw new Error(L('Could not reach the server.', 'Server-ലേക്ക് ബന്ധപ്പെടാനായില്ല.')); }).then(r => r.json()).then(j => { if (!j.ok) throw new Error(j.error || 'Failed.'); return j.result; });
  const webpOk = (() => { try { return document.createElement('canvas').toDataURL('image/webp').indexOf('data:image/webp') === 0; } catch (e) { return false; } })();
  function packLogo(im) {            // smallest picture that still prints well: WebP (keeps transparency), ≤ 800 px, ≤ ~110 KB
    let k = Math.min(1, 800 / Math.max(im.width, im.height)), q = 0.82, out = '';
    for (let i = 0; i < 8; i++) {
      const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(im.width * k)); cv.height = Math.max(1, Math.round(im.height * k)); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      out = webpOk ? cv.toDataURL('image/webp', q) : cv.toDataURL('image/png');
      if (out.length <= 110000) break; k *= 0.8; q = Math.max(0.6, q - 0.05);
    }
    return out;
  }
  function recOf(withLogo) { const r = { confirmed: ST.confirmed, sponsor: ST.sponsor, phone: cleanPhone(ST.phone), amount: Number(ST.amount) || STD_AMOUNT, email: ST.semail, addr: ST.saddr, web: ST.web, lang: ST.lang, rep: ST.rep, repPhone: cleanPhone(ST.repPhone), marks: ST.marks, scale: ST.scale }; if (withLogo) r.logo = ST.logo || ''; return r; }
  async function sync(withLogo) {
    srvMsg = { t: L('Saving…', 'Save ചെയ്യുന്നു…') }; paintMsg();
    try { const r = await srv('save', { rec: recOf(withLogo) }); ST.logoDirty = false; ST.dirty = false; srvState = r.rec.at; srvMsg = { t: L('Saved to KNPL ✓', 'KNPL-ൽ Save ചെയ്തു ✓') }; save(); }
    catch (e) { srvMsg = { bad: 1, t: e.message }; }
    paintMsg();
  }
  function paintMsg() { const m = host && host.querySelector('.jsrv'); if (m) { m.className = 'small jsrv' + (srvMsg && srvMsg.bad ? ' err' : ''); m.textContent = srvMsg ? srvMsg.t : ''; } }
  async function pull() {            // the saved copy on the KNPL server is the master (so a new phone sees it too)
    if (srvTeam === S.team) return; srvTeam = S.team;
    try {
      const r = await srv('get'); const x = r.rec; if (!x) { if (ST.confirmed || ST.sponsor) ST.dirty = true; return; }
      if (ST.dirty) return;
      Object.assign(ST, { confirmed: x.confirmed, sponsor: x.sponsor, phone: x.phone, amount: x.amount || STD_AMOUNT, semail: x.email, saddr: x.addr, web: x.web, lang: ST.lang, rep: x.rep || ST.rep, repPhone: x.repPhone, logo: x.logo || '', marks: JSON.parse(JSON.stringify(DEF_MARK)), scale: 1 });
      srvState = x.at; srvMsg = { t: L('Saved copy loaded (', 'Save ചെയ്ത വിവരം എടുത്തു (') + x.at + ')' }; save(); build();
    } catch (e) { srvTeam = ''; }
  }

  /* ------------------------------------------------------------------ document text */
  const PAY = { name: 'ONE (Organization For Namboodiris Evolution)', no: '120040460298', ifsc: 'CNRB0007457', bank: 'Canara Bank, Pattikkad' };   // same account as the registration page
  // UPI QR of the same ONE account (no fixed amount). Square matrix, row by row; 1 = dark module.
  const UPI_QR = { n: 49, s: '1111111001010000011010000000001100001100101111111100000100010111100010110110101100110011110100000110111010111011011010101110110010011100011010111011011101010111011111100101000010100001101001011101101110101001001001000111111000110101110000101110110000010110111000011001000101100101001100010000011111111010101010101010101010101010101010101111111000000001010111010100110001101000010111010000000010111110001011110010111111100101001110111011111001101010010100110001100111101111010011100001011001101110111000111101001000100011110100000011000111101011001011101001110110000001101111101101100010000110001001001111000000101101000001001101110100110000110010011011000011010110001100101010001111101010010011100010010110111100011110011010111101101111101010111000111100110101011010001100110010000011110000101010011111100101111010011001101101010111100111001010011001111010101011100100101000110010101111001110000000101001110000101110101110011001011111101001110111100000101011011100111000101001000011011010111010011111011110110011000010001010011010010010001111000101100000111101101010101011110010000111111110101011010111111011011010101011111000101001000100000000100111000110010001010111000110111011101011001111000111101010000101111101101011111010110001100111010000010001100100100110010001100101001111101000011010111111110000011111011111110110000010011011110101111010000101110010000111110010010111111000011111010010100100000110111100111101000110001011001111110011100011010000100010010000101110001000001011000100000101000001101111011100011111100011101010011100101001000110101000001110000111110111011111111111110011110110010111110010001110010010100100010111001111100001101000101101101110001010100100011111101100110101100100101101101001111100101101100010100011010011111111100011001010110001011000101011110000101110000001001101101110111001000001100100001110101101100110100100010000000001000110010000101100101001000101001001111110100010111000000111000010000101100111110011010101001010111000111011000001001111111101100001101111111010100000000100111110101011000111010110111001000100011111111000101010000000101011010000101001101010011100000101100100101000110001011111101011110001001110111010110001110000001111110000001011011111100101011101010001010101110000001011000011000111011101101110101010111010101001110101000011011001100000010000010011111010001100100010100001101101110110011111111011111011000111001100100111111111011011111' };
  const DOC = {
    en: {
      kicker: 'KERALA NAMBOODIRIS PREMIER LEAGUE', season: 'Season 7 · 11–14 February 2027 · Angamaly',
      title: 'JERSEY SPONSORSHIP PROPOSAL', sub: 'Team Jersey Sponsor · 3 seasons – KNPL-7, KNPL-8 and KNPL-9',
      date: 'Date', to: 'To', from: 'From', mob: 'Mobile', owner: 'Team Owner', dear: 'Dear {n},',
      intro: 'Greetings from {team}! We are one of the franchise teams playing KNPL-7 – the Kerala Namboodiris Premier League, Season 7 – from 11 to 14 February 2027 at Angamaly. We warmly invite you to be the Jersey Sponsor of our team for the next three seasons – KNPL-7, KNPL-8 and KNPL-9. The details of the sponsorship are given below.',
      rows: [
        ['Sponsorship', 'Team Jersey Sponsor – for 3 seasons (KNPL-7, KNPL-8 and KNPL-9)'],
        ['Where your logo will be printed', 'On the team jersey: (1) on the back, at the top, above the player number, and (2) on both sleeves. The jersey design is shown on the next page.'],
        ['Number of jerseys', '30 jerseys in 3 years:\nKNPL-7 – 14 jerseys\nKNPL-8 – up to 8 jerseys\nKNPL-9 – up to 8 jerseys'],
        ['Last date for Jersey Sponsorship', '30 December 2026'],
        ['Amount to be paid', null]],
      amtNote: 'Total for all 3 seasons', terms: 'Terms',
      pay: 'Payment details', payL: ['Account name', 'Account number', 'IFSC', 'Bank / branch'], qr: 'Scan to pay (UPI)', payNote: 'Please share the payment screenshot with the team after paying.',
      termList: ['The amount above is the total for all three seasons. No further payment is needed for KNPL-8 and KNPL-9.',
        'Your logo will be printed on the team jerseys in the positions shown on the next page, for the number of jerseys given above.',
        'Please share your logo in high resolution (PNG / PDF / AI) with the team.',
        'The logo positions are marked on the jersey design on the next page.'],
      confirm: 'To confirm the sponsorship, please contact us, or pay online through our team sponsorship link:',
      regards: 'With thanks and regards,', ownerLine: 'Team Owner, {team}',
      p2: 'Where your logo will be printed', capFinal: 'Final jersey design from the manufacturer', capDesign: 'Jersey design',
      lgt: 'Logo positions', sp: 'Sponsor', legend: ['Back – top, above the player number', 'Left sleeve', 'Right sleeve'],
      note: 'The marked boxes show where your logo will be printed. Positions are indicative.', back: 'Back view of the jersey', name: 'PLAYER NAME',
      foot: 'KNPL-7 · Kerala Namboodiris Premier League'
    },
    ml: {
      kicker: 'KERALA NAMBOODIRIS PREMIER LEAGUE', season: 'സീസൺ 7 · 2027 ഫെബ്രുവരി 11–14 · അങ്കമാലി',
      title: 'ജേഴ്സി സ്പോൺസർഷിപ്പ് പ്രൊപ്പോസൽ', sub: 'ടീം ജേഴ്സി സ്പോൺസർ · 3 സീസൺ – KNPL-7, KNPL-8, KNPL-9',
      date: 'തീയതി', to: 'സ്വീകർത്താവ്', from: 'അയക്കുന്നത്', mob: 'മൊബൈൽ', owner: 'ടീം ഓണർ', dear: 'പ്രിയപ്പെട്ട {n},',
      intro: '{team}-ന്റെ നമസ്കാരം! 2027 ഫെബ്രുവരി 11 മുതൽ 14 വരെ അങ്കമാലിയിൽ നടക്കുന്ന KNPL-7 – കേരള നമ്പൂതിരീസ് പ്രീമിയർ ലീഗ് സീസൺ 7-ൽ കളിക്കുന്ന ഫ്രാഞ്ചൈസി ടീമുകളിൽ ഒന്നാണ് ഞങ്ങൾ. അടുത്ത മൂന്ന് സീസണുകളിൽ – KNPL-7, KNPL-8, KNPL-9 – ഞങ്ങളുടെ ടീമിന്റെ ജേഴ്സി സ്പോൺസർ ആകാൻ താങ്കളെ സ്നേഹപൂർവ്വം ക്ഷണിക്കുന്നു. സ്പോൺസർഷിപ്പിന്റെ വിശദാംശങ്ങൾ താഴെ കൊടുത്തിരിക്കുന്നു.',
      rows: [
        ['സ്പോൺസർഷിപ്പ്', 'ടീം ജേഴ്സി സ്പോൺസർ – 3 സീസണിലേക്ക് (KNPL-7, KNPL-8, KNPL-9)'],
        ['ലോഗോ പ്രിന്റ് ചെയ്യുന്ന സ്ഥലം', 'ടീം ജേഴ്സിയിൽ: (1) പിൻഭാഗത്ത് മുകളിൽ, കളിക്കാരന്റെ നമ്പറിന് മുകളിൽ, (2) രണ്ട് സ്ലീവുകളിലും. ജേഴ്സി ഡിസൈൻ അടുത്ത പേജിൽ കാണാം.'],
        ['ജേഴ്സികളുടെ എണ്ണം', '3 വർഷത്തിൽ ആകെ 30 ജേഴ്സി:\nKNPL-7 – 14 ജേഴ്സി\nKNPL-8 – പരമാവധി 8 ജേഴ്സി\nKNPL-9 – പരമാവധി 8 ജേഴ്സി'],
        ['ജേഴ്സി സ്പോൺസർഷിപ്പിനുള്ള അവസാന തീയതി', '2026 ഡിസംബർ 30'],
        ['അടയ്ക്കേണ്ട തുക', null]],
      amtNote: 'ആകെ 3 സീസണിലേക്കും കൂടി', terms: 'വ്യവസ്ഥകൾ',
      pay: 'പേയ്മെന്റ് വിവരങ്ങൾ', payL: ['അക്കൗണ്ട് പേര്', 'അക്കൗണ്ട് നമ്പർ', 'IFSC', 'ബാങ്ക് / ബ്രാഞ്ച്'], qr: 'UPI ആപ്പിൽ സ്കാൻ ചെയ്യൂ', payNote: 'പണം അടച്ച ശേഷം പേയ്മെന്റ് സ്ക്രീൻഷോട്ട് ടീമിന് അയച്ചുതരിക.',
      termList: ['മുകളിലെ തുക മൂന്ന് സീസണുകൾക്കും കൂടിയുള്ളതാണ്. KNPL-8, KNPL-9 സീസണുകളിൽ വീണ്ടും തുക അടയ്ക്കേണ്ടതില്ല.',
        'മുകളിൽ പറഞ്ഞ എണ്ണം ജേഴ്സികളിൽ, അടുത്ത പേജിൽ കാണിച്ചിരിക്കുന്ന സ്ഥലങ്ങളിൽ താങ്കളുടെ ലോഗോ പ്രിന്റ് ചെയ്യും.',
        'താങ്കളുടെ ലോഗോ ഉയർന്ന റെസല്യൂഷനിൽ (PNG / PDF / AI) ടീമിന് അയച്ചു തരിക.',
        'ലോഗോ വരുന്ന സ്ഥലങ്ങൾ അടുത്ത പേജിലെ ജേഴ്സി ഡിസൈനിൽ അടയാളപ്പെടുത്തിയിട്ടുണ്ട്.'],
      confirm: 'സ്പോൺസർഷിപ്പ് ഉറപ്പിക്കാൻ ഞങ്ങളെ ബന്ധപ്പെടുക, അല്ലെങ്കിൽ ഞങ്ങളുടെ ടീം സ്പോൺസർഷിപ്പ് ലിങ്ക് വഴി ഓൺലൈനായി അടയ്ക്കാം:',
      regards: 'നന്ദിയോടെ,', ownerLine: 'ടീം ഓണർ, {team}',
      p2: 'താങ്കളുടെ ലോഗോ പ്രിന്റ് ചെയ്യുന്ന സ്ഥലങ്ങൾ', capFinal: 'നിർമ്മാതാവ് തയ്യാറാക്കിയ ഫൈനൽ ജേഴ്സി ഡിസൈൻ', capDesign: 'ജേഴ്സി ഡിസൈൻ',
      lgt: 'ലോഗോ സ്ഥാനങ്ങൾ', sp: 'സ്പോൺസർ', legend: ['പിൻഭാഗം – മുകളിൽ, കളിക്കാരന്റെ നമ്പറിന് മുകളിൽ', 'ഇടത് സ്ലീവ്', 'വലത് സ്ലീവ്'],
      note: 'അടയാളപ്പെടുത്തിയ ബോക്സുകളിലാണ് താങ്കളുടെ ലോഗോ പ്രിന്റ് ചെയ്യുന്നത്. സ്ഥാനം ഏകദേശമാണ്.', back: 'ജേഴ്സിയുടെ പിൻഭാഗം', name: 'PLAYER NAME',
      foot: 'KNPL-7 · Kerala Namboodiris Premier League'
    }
  };
  const fmtN = n => Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const docDate = lang => { const d = new Date(Date.now() + 5.5 * 3600e3), y = d.getUTCFullYear(), m = d.getUTCMonth(), dd = d.getUTCDate(); return lang === 'ml' ? y + ' ' + ML_MONTHS[m] + ' ' + dd : dd + ' ' + EN_MONTHS[m] + ' ' + y; };
  const cleanPhone = v => String(v || '').replace(/\D/g, '').slice(-10);

  /* ------------------------------------------------------------------ state */
  const key = () => 'knpl7_jsp_' + slug(S.team);
  function loadState() {
    const d = { sponsor: '', phone: '', amount: STD_AMOUNT, lang: (typeof LANG !== 'undefined' && LANG === 'ml') ? 'ml' : 'en', rep: (S.owner && S.owner.name) || '', repPhone: '', marks: JSON.parse(JSON.stringify(DEF_MARK)), scale: 1, confirmed: false, logo: '', semail: '', saddr: '', web: '' };
    try { Object.assign(d, JSON.parse(localStorage.getItem(key()) || '{}')); } catch (e) {}
    d.marks = JSON.parse(JSON.stringify(DEF_MARK)); d.scale = 1;   // logo positions are fixed by KNPL, teams cannot move them
    return d;
  }
  const save = () => { try { localStorage.setItem(key(), JSON.stringify(ST)); } catch (e) {} };

  /* ------------------------------------------------------------------ images */
  function loadImg(src) { return new Promise(res => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
  function designSrc() {
    if (typeof DESIGN_IMG === 'string' && DESIGN_IMG) return { src: DESIGN_IMG, final: true };
    const a = document.getElementById('dsAimg'); if (a && a.getAttribute('src')) return { src: a.src, final: false };
    return { src: '', final: false };
  }

  /* ------------------------------------------------------------------ canvas drawing helpers */
  const fam = lang => lang === 'ml' ? '"Noto Sans Malayalam","Public Sans",system-ui,sans-serif' : '"Public Sans","Noto Sans Malayalam",system-ui,sans-serif';
  const disp = lang => lang === 'ml' ? '"Noto Sans Malayalam","Saira Condensed",sans-serif' : '"Saira Condensed","Arial Narrow",Arial,sans-serif';
  function wrap(g, text, maxW) {
    const out = [];
    String(text).split('\n').forEach(par => {
      const words = par.split(/\s+/).filter(Boolean); let line = '';
      if (!words.length) { out.push(''); return; }
      words.forEach(w => { const test = line ? line + ' ' + w : w; if (g.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test; });
      out.push(line);
    });
    return out;
  }
  function textBlock(g, text, x, y, maxW, font, color, lh) {   // returns the y below the block
    g.font = font; g.fillStyle = color; g.textBaseline = 'alphabetic';
    const lines = wrap(g, text, maxW); lines.forEach((l, i) => g.fillText(l, x, y + lh * (i + 1) - lh * 0.28)); return y + lines.length * lh;
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function circleImg(g, img, cx, cy, r) {
    g.save(); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    if (img) { g.beginPath(); g.arc(cx, cy, r - 3, 0, 7); g.clip(); const k = Math.min((2 * r - 6) / img.width, (2 * r - 6) / img.height), w = img.width * k, h = img.height * k; g.drawImage(img, cx - w / 2, cy - h / 2, w, h); }
    g.restore();
  }
  function band(g, lang, title, sub, knpl, tlogo, tall) {
    const H = tall ? 118 : 78;
    g.fillStyle = NAVY; g.fillRect(0, H > 0 ? 0 : 0, PW, H); { const n = STRIPE.length || 1, w = PW / n; for (let i = 0; i < n; i++) { g.fillStyle = STRIPE[i] || ACC; g.fillRect(Math.round(i * w), H, Math.ceil(w), 5); } }
    const r = tall ? 38 : 27; circleImg(g, knpl, 40 + r, H / 2, r);
    const tx = 40 + 2 * r + 18; g.textBaseline = 'alphabetic';
    if (tall) {
      g.font = '700 11px ' + fam('en'); g.fillStyle = ACCB; g.fillText(DOC[lang].kicker, tx, 38);
      g.font = '800 34px ' + disp('en'); g.fillStyle = '#fff'; g.fillText('KNPL-7', tx, 72);
      g.font = '600 13px ' + fam(lang); g.fillStyle = SUBB; g.fillText(sub, tx, 96);
    } else {
      g.font = '800 22px ' + disp(lang); g.fillStyle = '#fff'; g.fillText(title, tx, 36);
      g.font = '600 12px ' + fam(lang); g.fillStyle = ACCB; g.fillText(sub, tx, 57);
    }
    if (tlogo) circleImg(g, tlogo, PW - 40 - r, H / 2, r);
    return H + 5;
  }
  function footer(g, lang, n, link) {
    g.fillStyle = LINE; g.fillRect(40, PH - 52, PW - 80, 1);
    g.font = '500 11px ' + fam(lang); g.fillStyle = MUTED; g.textBaseline = 'alphabetic';
    g.fillText(DOC[lang].foot + (link ? ' · ' + link.replace(/^https?:\/\//, '') : ''), 40, PH - 30); g.textAlign = 'right'; g.fillText(n + ' / 2', PW - 40, PH - 30); g.textAlign = 'left';
  }
  const JERSEY_PATH = 'M105 38 L72 52 L30 96 L52 124 L78 106 L78 232 Q150 244 222 232 L222 106 L248 124 L270 96 L228 52 L195 38 Q150 66 105 38Z';
  function badge(g, x, y, n, r) { g.save(); g.fillStyle = RED; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '800 ' + Math.round(r * 1.2) + 'px ' + fam('en'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), x, y + 1); g.restore(); }
  function markBox(g, x, y, w, h, n, label, logo) {
    g.save(); g.fillStyle = logo ? 'rgba(255,255,255,.92)' : 'rgba(214,50,42,.16)'; rr(g, x, y, w, h, 4); g.fill(); g.setLineDash([6, 4]); g.lineWidth = 2.2; g.strokeStyle = RED; g.stroke(); g.setLineDash([]);
    if (logo) { const k = Math.min((w - 6) / logo.width, (h - 6) / logo.height), lw = logo.width * k, lh = logo.height * k; g.drawImage(logo, x + (w - lw) / 2, y + (h - lh) / 2, lw, lh); }
    else if (label) { g.fillStyle = RED; g.font = '800 ' + Math.max(8, Math.min(12, h * 0.4)) + 'px ' + fam('en'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, x + w / 2, y + h / 2 + 1); }
    g.restore(); badge(g, x, y, n, 10);
  }
  function jerseyBack(g, x, y, k, lang, logo) {     // schematic back view with the three logo boxes
    g.save(); g.translate(x, y); g.scale(k, k);
    const p = new Path2D(JERSEY_PATH); g.fillStyle = LBL; g.fill(p); g.lineWidth = 2; g.strokeStyle = MUTED; g.stroke(p);
    g.fillStyle = MUTED; g.font = '700 9px ' + fam('en'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(DOC[lang].name, 150, 108);
    g.fillStyle = MUTED; g.font = '800 56px ' + disp('en'); g.fillText('10', 150, 158);
    g.restore();
    const m = (ax, ay, aw, ah, n, lab) => markBox(g, x + ax * k, y + ay * k, aw * k, ah * k, n, lab, logo);
    m(108, 62, 84, 30, 1, 'LOGO'); m(26, 84, 36, 22, 2, '', logo); m(238, 84, 36, 22, 3, '', logo);
  }

  /* ------------------------------------------------------------------ the two pages */
  async function renderPages() {
    const lang = ST.lang, T = DOC[lang]; applyTheme(S.team);
    try { await Promise.all([document.fonts.load('700 16px "Noto Sans Malayalam"', 'അ'), document.fonts.load('600 16px "Public Sans"', 'A'), document.fonts.load('800 20px "Saira Condensed"', 'K')]); } catch (e) {}
    const ds = designSrc();
    const [knpl, tlogo, design, sl] = await Promise.all([loadImg('a/knpl.png'), loadImg('../draft/logos/' + slug(title(S.team)) + '.png'), loadImg(ds.src), ST.confirmed && ST.logo ? loadImg(ST.logo) : null]);
    const team = title(S.team), link = (typeof spoLink === 'function') ? spoLink() : '';
    const amount = Number(ST.amount) || STD_AMOUNT, words = (window.KNPLReceipt && KNPLReceipt.words) ? KNPLReceipt.words(amount) : '';
    const mk = () => { const c = document.createElement('canvas'); c.width = PW * SC; c.height = PH * SC; const g = c.getContext('2d'); g.scale(SC, SC); g.fillStyle = '#fff'; g.fillRect(0, 0, PW, PH); return { c, g }; };

    /* page 1 – drawn at a font scale that is reduced until everything fits (Malayalam runs longer) */
    let p1 = null;
    for (const s of [1, 0.94, 0.88, 0.82, 0.76, 0.70]) {
      p1 = mk(); const g = p1.g, F = n => Math.round(n * s * 10) / 10, X = 40, W = PW - 80;
      let y = band(g, lang, '', T.season, knpl, tlogo, true) + 26;
      g.font = '800 ' + F(30) + 'px ' + disp(lang); g.fillStyle = NAVY; g.textBaseline = 'alphabetic'; g.fillText(T.title, X, y + F(24));
      y += F(32); y = textBlock(g, T.sub, X, y, W, '700 ' + F(13) + 'px ' + fam(lang), SAFF, F(20)) + 12;
      // to / from
      const bw = (W - 16) / 2, bh = F(84);
      [[T.to, ST.sponsor || '—', T.mob + ': ' + (cleanPhone(ST.phone) || '—') + (ST.confirmed && ST.semail ? ' · ' + ST.semail : ''), X], [T.from, team, (ST.rep ? T.owner + ': ' + ST.rep : '') + (ST.repPhone ? ' · ' + cleanPhone(ST.repPhone) : ''), X + bw + 16]].forEach(b => {
        g.fillStyle = SOFT; rr(g, b[3], y, bw, bh, 10); g.fill();
        g.font = '800 ' + F(10.5) + 'px ' + fam(lang); g.fillStyle = SAFF; g.fillText(b[0].toUpperCase(), b[3] + 14, y + F(20));
        textBlock(g, b[1], b[3] + 14, y + F(24), bw - 28, '800 ' + F(15) + 'px ' + fam(lang), INK, F(20));
        textBlock(g, b[2], b[3] + 14, y + F(46), bw - 28, '500 ' + F(12.5) + 'px ' + fam(lang), MUTED, F(18));
      });
      y += bh + 10; g.textAlign = 'right'; g.font = '600 ' + F(12) + 'px ' + fam(lang); g.fillStyle = MUTED; g.fillText(T.date + ': ' + docDate(lang), X + W, y + F(10)); g.textAlign = 'left'; y += F(24);
      y = textBlock(g, T.dear.replace('{n}', ST.sponsor || ''), X, y, W, '700 ' + F(14) + 'px ' + fam(lang), INK, F(22)) + 2;
      y = textBlock(g, T.intro.replace('{team}', team), X, y, W, '500 ' + F(13) + 'px ' + fam(lang), INK, F(20.5)) + 12;
      // summary table
      const lw = 168;
      T.rows.forEach((r, i) => {
        const last = i === T.rows.length - 1; g.font = '500 ' + F(13) + 'px ' + fam(lang);
        const val = last ? [('₹' + fmtN(amount) + '/-'), words ? '(' + words + ')' : '', T.amtNote] : null;
        const vlines = last ? 3 : wrap(g, r[1], W - lw - 28).length; g.font = '800 ' + F(12.5) + 'px ' + fam(lang); const llines = wrap(g, r[0], lw - 22).length, rh = last ? F(78) : Math.max(F(40), vlines * F(20) + F(18), llines * F(19) + F(18)); g.font = '500 ' + F(13) + 'px ' + fam(lang);
        g.fillStyle = last ? AMTBG : (i % 2 ? ALT : '#fff'); g.fillRect(X, y, W, rh); g.strokeStyle = LINE; g.lineWidth = 1; g.strokeRect(X + .5, y + .5, W - 1, rh - 1);
        g.fillStyle = LBL; g.fillRect(X, y, lw, rh); g.strokeRect(X + .5, y + .5, lw, rh - 1);
        textBlock(g, r[0], X + 12, y + F(9), lw - 22, '800 ' + F(12.5) + 'px ' + fam(lang), NAVY, F(19));
        if (last) {
          g.font = '800 ' + F(30) + 'px ' + disp(lang === 'ml' ? 'en' : lang); g.fillStyle = SAFF; g.fillText(val[0], X + lw + 14, y + F(34));
          textBlock(g, val[1], X + lw + 14, y + F(38), W - lw - 28, '600 ' + F(11.5) + 'px ' + fam(lang), INK, F(16)); textBlock(g, val[2], X + lw + 14, y + F(54), W - lw - 28, '700 ' + F(11.5) + 'px ' + fam(lang), MUTED, F(16));
        } else textBlock(g, r[1], X + lw + 14, y + F(9), W - lw - 28, (i === 3 ? '800 ' + F(15) : (i === 1 || i === 2 ? '600 ' : '500 ') + F(13)) + 'px ' + fam(lang), i === 3 ? '#b42318' : INK, F(20));
        if (last) { g.fillStyle = ACC; g.fillRect(X, y, 5, rh); }
        y += rh;
      });
      y += 14; g.font = '800 ' + F(12) + 'px ' + fam(lang); g.fillStyle = NAVY; g.fillText(T.terms.toUpperCase(), X, y + F(12)); y += F(18);
      T.termList.forEach(tx => { g.fillStyle = SAFF; g.beginPath(); g.arc(X + 4, y + F(11), 2.6, 0, 7); g.fill(); y = textBlock(g, tx, X + 16, y, W - 16, '500 ' + F(12) + 'px ' + fam(lang), INK, F(18.5)) + 2; });
      y += 8; y = textBlock(g, T.confirm, X, y, W, '600 ' + F(12.5) + 'px ' + fam(lang), INK, F(19));
      if (link) y = textBlock(g, link, X, y, W, '600 ' + F(11) + 'px ' + fam('en'), SAFF, F(17));
      { const QM = 2.5, QN = UPI_QR.n, QS = QM * QN, DW = W - QS - 52;
        const rows = [[T.payL[0], PAY.name, 0, 0], [T.payL[1], PAY.no, 0, 1], [T.payL[2], PAY.ifsc, 1, 1], [T.payL[3], PAY.bank, 0, 2]], rh = F(34), bh2 = Math.max(F(30) + rh * 3 + F(4), F(22) + QS + F(30));
        y += 8; g.fillStyle = SOFT; rr(g, X, y, W, bh2, 10); g.fill(); g.fillStyle = ACC; g.fillRect(X, y + 10, 4, bh2 - 20);
        g.font = '800 ' + F(10.5) + 'px ' + fam(lang); g.fillStyle = SAFF; g.fillText(T.pay.toUpperCase(), X + 14, y + F(19));
        rows.forEach(r => { const cx = X + 14 + r[2] * (DW / 2), cy = y + F(26) + r[3] * rh;
          g.font = '600 ' + F(10.5) + 'px ' + fam(lang); g.fillStyle = MUTED; g.fillText(r[0], cx, cy + F(10));
          g.font = '800 ' + F(12.5) + 'px ' + fam('en'); g.fillStyle = INK; g.fillText(r[1], cx, cy + F(10) + F(15)); });
        // UPI QR (fixed size so it always scans)
        const qx = X + W - 14 - QS, qy = y + F(22); g.fillStyle = '#fff'; rr(g, qx - 6, qy - 6, QS + 12, QS + 12, 6); g.fill(); g.strokeStyle = LINE; g.lineWidth = 1; g.stroke();
        g.fillStyle = '#000'; for (let i = 0; i < QN; i++) for (let j = 0; j < QN; j++) if (UPI_QR.s.charCodeAt(i * QN + j) === 49) g.fillRect(qx + j * QM, qy + i * QM, QM, QM);
        g.font = '700 ' + F(10) + 'px ' + fam(lang); g.fillStyle = NAVY; g.textAlign = 'center'; g.fillText(T.qr, qx + QS / 2, qy + QS + F(22)); g.textAlign = 'left';
        y += bh2; y = textBlock(g, T.payNote, X, y + 2, W, '500 ' + F(11) + 'px ' + fam(lang), MUTED, F(16)); }
      y += 10; y = textBlock(g, T.regards, X, y, W, '600 ' + F(13) + 'px ' + fam(lang), INK, F(20));
      y = textBlock(g, (ST.rep || T.owner) + (ST.repPhone ? ' · ' + cleanPhone(ST.repPhone) : ''), X, y + 2, W, '800 ' + F(14) + 'px ' + fam(lang), NAVY, F(21));
      y = textBlock(g, T.ownerLine.replace('{team}', team), X, y, W, '500 ' + F(12) + 'px ' + fam(lang), MUTED, F(18));
      footer(g, lang, 1, '');
      if (y <= PH - 64) break;
    }

    /* page 2 – the jersey design with the logo positions marked */
    const p2 = mk(), g2 = p2.g;
    let y2 = band(g2, lang, T.p2, T.season, knpl, tlogo, false) + 18;
    g2.font = '700 13px ' + fam(lang); g2.fillStyle = MUTED; g2.fillText(design ? (ds.final ? T.capFinal : T.capDesign) : T.back, 40, y2 + 12); y2 += 24;
    const box = { x: 40, y: y2, w: PW - 80, h: design ? 610 : 0 };
    if (design) {
      g2.fillStyle = ALT; rr(g2, box.x, box.y, box.w, box.h, 12); g2.fill(); g2.strokeStyle = LINE; g2.lineWidth = 1.5; g2.stroke();
      const k = Math.min((box.w - 16) / design.width, (box.h - 16) / design.height), dw = design.width * k, dh = design.height * k, dx = box.x + (box.w - dw) / 2, dy = box.y + (box.h - dh) / 2;
      g2.drawImage(design, dx, dy, dw, dh);
      ST.marks.forEach(m => { const w = m.w * dw * ST.scale, h = m.h * dh * ST.scale; markBox(g2, dx + m.x * dw - w / 2, dy + m.y * dh - h / 2, w, h, m.n, 'LOGO', sl); });
      y2 = box.y + box.h + 20;
    }
    const ly = y2 + 4; g2.font = '800 13px ' + fam(lang); g2.fillStyle = NAVY; g2.textAlign = 'left'; g2.fillText(T.lgt, 40, ly + 10);
    let yy = ly + 26; T.legend.forEach((t, i) => { badge(g2, 52, yy + 10, i + 1, 11); yy = textBlock(g2, t, 74, yy, 380, '600 13px ' + fam(lang), INK, 21) + 8; });
    yy = textBlock(g2, T.note, 40, yy + 6, 420, '500 12px ' + fam(lang), MUTED, 19);
    if (ST.confirmed && (ST.saddr || ST.web)) { g2.font = '700 12px ' + fam(lang); g2.fillStyle = NAVY; g2.fillText(T.sp + ': ' + (ST.sponsor || ''), 40, yy + 22); yy = textBlock(g2, [ST.saddr, ST.web].filter(Boolean).join(' · '), 40, yy + 26, 420, '500 12px ' + fam(lang), MUTED, 19); }
    const k2 = design ? 0.78 : 1.1; const jy = design ? Math.min(y2 + 6, PH - 52 - 240 * k2 - 8) : y2 + 10;
    jerseyBack(g2, 500 + (design ? 0 : 20), jy, k2, lang, sl);
    g2.font = '600 11px ' + fam(lang); g2.fillStyle = MUTED; g2.textAlign = 'center'; g2.fillText(T.back, 500 + 150 * k2 + (design ? 0 : 20), jy + 250 * k2 + 6); g2.textAlign = 'left';
    footer(g2, lang, 2, link);
    return [p1.c, p2.c];
  }

  /* ------------------------------------------------------------------ PDF (JPEG pages, no library) */
  const b64u8 = d => { const s = atob(d.split(',')[1]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  function makePdf(canvases) {
    const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
    const push = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
    const obj = (n, body) => { offs[n] = len; push(n + ' 0 obj\n'); body.forEach(push); push('\nendobj\n'); };
    const n = canvases.length, imgs = canvases.map(c => ({ w: c.width, h: c.height, d: b64u8(c.toDataURL('image/jpeg', 0.8)) }));
    push('%PDF-1.4\n'); obj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
    obj(2, ['<< /Type /Pages /Count ' + n + ' /Kids [' + imgs.map((_, i) => (3 + i * 3) + ' 0 R').join(' ') + '] >>']);
    imgs.forEach((im, i) => {
      const pg = 3 + i * 3, ct = pg + 1, ig = pg + 2, cs = 'q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';
      obj(pg, ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ' + ig + ' 0 R >> >> /Contents ' + ct + ' 0 R >>']);
      obj(ct, ['<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream']);
      obj(ig, ['<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.d.length + ' >>\nstream\n', im.d, '\nendstream']);
    });
    const total = 3 + n * 3, xr = len; push('xref\n0 ' + total + '\n0000000000 65535 f \n');
    for (let i = 1; i < total; i++) push(String(offs[i]).padStart(10, '0') + ' 00000 n \n');
    push('trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }
  const fileName = () => ('KNPL-7 Jersey Sponsorship Proposal - ' + title(S.team) + (ST.sponsor ? ' - ' + ST.sponsor : '')).replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim() + '.pdf';

  /* ------------------------------------------------------------------ editor UI */
  function valid() {
    if (String(ST.sponsor).trim().length < 2) return L('Please type the sponsor\'s name.', 'Sponsor-ന്റെ പേര് ടൈപ്പ് ചെയ്യുക.');
    if (!/^[6-9]\d{9}$/.test(cleanPhone(ST.phone))) return L('Please type the sponsor\'s 10-digit mobile number.', 'Sponsor-ന്റെ 10 അക്ക മൊബൈൽ നമ്പർ ടൈപ്പ് ചെയ്യുക.');
    if (!(Number(ST.amount) > 0)) return L('Please type the sponsorship amount.', 'Sponsorship തുക ടൈപ്പ് ചെയ്യുക.');
    return '';
  }
  function field(label, input, hint) { const w = el('div', 'jf'); w.append(el('label', 'fl', label), input); if (hint) w.append(el('div', 'small muted', hint)); return w; }
  function inp(type, val, ph, on, extra) { const i = el('input'); i.type = type; i.value = val; i.placeholder = ph || ''; if (extra) Object.assign(i, extra); i.oninput = () => { on(i.value); ST.dirty = true; save(); }; return i; }

  function markerEditor() {
    const ds = designSrc(), wrapEl = el('div', 'jmk');
    if (!ds.src) { wrapEl.append(el('p', 'small muted', L('The jersey design will appear here once it is ready. The document will show a standard jersey diagram until then.', 'Jersey Design തയ്യാറായാൽ ഇവിടെ കാണാം. അതുവരെ Document-ൽ സാധാരണ Jersey ചിത്രം കാണിക്കും.'))); return wrapEl; }
    const stage = el('div', 'jstage'), im = el('img'); im.src = ds.src; im.alt = ''; im.draggable = false; stage.append(im);
    const boxes = [];
    const place = () => ST.marks.forEach((m, i) => { const b = boxes[i]; b.style.left = m.x * 100 + '%'; b.style.top = m.y * 100 + '%'; b.style.width = m.w * ST.scale * 100 + '%'; b.style.height = m.h * ST.scale * 100 + '%'; });
    ST.marks.forEach((m, i) => { const b = el('div', 'jbox'); b.append(el('span', 'jn', String(m.n)), el('span', 'jl', 'LOGO')); stage.append(b); boxes.push(b); });
    place();
    wrapEl.append(el('p', 'small', L('The logo positions are fixed by KNPL and cannot be changed: 1 = back top (above the player number), 2 = left sleeve, 3 = right sleeve.', 'ലോഗോ വരുന്ന സ്ഥാനങ്ങൾ KNPL നിശ്ചയിച്ചതാണ്, മാറ്റാൻ കഴിയില്ല: 1 = പിൻഭാഗത്ത് മുകളിൽ (പ്ലെയർ നമ്പറിന് മുകളിൽ), 2 = ഇടത് സ്ലീവ്, 3 = വലത് സ്ലീവ്.')));
    wrapEl.insertBefore(stage, wrapEl.firstChild);
    return wrapEl;
  }

  function build() {
    if (!host || !S) return; if (!ST) ST = loadState();
    const c = host; c.replaceChildren();
    c.append(el('h2', null, L('Jersey sponsorship proposal', 'Jersey Sponsorship Proposal')),
      el('p', 'muted', L('A ready, formal proposal for a jersey sponsor: where the logo is printed, number of jerseys, amount, your jersey design with the logo positions marked, and KNPL-7 details. Fill in the sponsor details and download the PDF to share.',
        'Jersey Sponsor-ന് നൽകാൻ തയ്യാറായ ഔദ്യോഗിക Proposal: ലോഗോ പ്രിന്റ് ചെയ്യുന്ന സ്ഥലം, ജേഴ്സികളുടെ എണ്ണം, തുക, ലോഗോ സ്ഥാനങ്ങൾ അടയാളപ്പെടുത്തിയ നിങ്ങളുടെ ജേഴ്സി ഡിസൈൻ, KNPL-7 വിവരങ്ങൾ. Sponsor വിവരങ്ങൾ നൽകി PDF ഡൗൺലോഡ് ചെയ്ത് അയയ്ക്കുക.')));
    const facts = el('ul', 'dl');
    [L('30 jerseys in 3 years: KNPL-7 – 14 · KNPL-8 – up to 8 · KNPL-9 – up to 8', '3 വർഷത്തിൽ 30 ജേഴ്സി: KNPL-7 – 14 · KNPL-8 – പരമാവധി 8 · KNPL-9 – പരമാവധി 8'),
      L('Logo printed on the back top (above the number) and both sleeves', 'ലോഗോ പിൻഭാഗത്ത് മുകളിൽ (നമ്പറിന് മുകളിൽ) രണ്ട് സ്ലീവുകളിലും'),
      L('Standard amount: ₹7,500 for 3 years', 'സാധാരണ തുക: 3 വർഷത്തേക്ക് ₹7,500')].forEach(x => facts.append(el('li', null, x)));
    c.append(facts);
    // language
    const lg = el('div', 'jlang'); lg.append(el('span', 'fl', L('Document language', 'Document ഭാഷ')));
    [['en', 'English'], ['ml', 'മലയാളം']].forEach(p => { const b = el('button', 'chipb' + (ST.lang === p[0] ? ' on' : ''), p[1]); b.type = 'button'; b.onclick = () => { ST.lang = p[0]; save(); build(); }; lg.append(b); });
    c.append(lg);
    const grid = el('div', 'jgrid');
    grid.append(field(L('Sponsor name *', 'Sponsor-ന്റെ പേര് *'), inp('text', ST.sponsor, L('Name of the sponsor / company', 'Sponsor / സ്ഥാപനത്തിന്റെ പേര്'), v => ST.sponsor = v)),
      field(L('Sponsor mobile *', 'Sponsor മൊബൈൽ *'), inp('tel', ST.phone, L('10-digit number', '10 അക്ക നമ്പർ'), v => ST.phone = v, { maxLength: 14, inputMode: 'numeric' })),
      field(L('Amount for 3 years (₹)', '3 വർഷത്തേക്കുള്ള തുക (₹)'), inp('number', ST.amount, '7500', v => ST.amount = v, { min: 1, inputMode: 'numeric' }), L('Standard ₹7,500. Change only if the sponsor has agreed another amount.', 'സാധാരണ ₹7,500. Sponsor വേറെ തുക സമ്മതിച്ചാൽ മാത്രം മാറ്റുക.')),
      field(L('Your name (team representative)', 'നിങ്ങളുടെ പേര് (ടീം പ്രതിനിധി)'), inp('text', ST.rep, '', v => ST.rep = v)),
      field(L('Your mobile (shown in the document)', 'നിങ്ങളുടെ മൊബൈൽ (Document-ൽ കാണിക്കും)'), inp('tel', ST.repPhone, L('10-digit number', '10 അക്ക നമ്പർ'), v => ST.repPhone = v, { maxLength: 14, inputMode: 'numeric' })));
    c.append(grid);
    // after the sponsor says yes: sponsor logo and details
    const cf = el('label', 'jcf'); const cb = el('input'); cb.type = 'checkbox'; cb.checked = !!ST.confirmed; cb.onchange = () => { ST.confirmed = cb.checked; ST.dirty = true; save(); build(); if (ST.confirmed) sync(false); };
    cf.append(cb, el('span', null, L(' Sponsorship confirmed by the sponsor', ' Sponsor സ്പോൺസർഷിപ്പ് ഉറപ്പിച്ചു')));
    c.append(cf);
    if (ST.confirmed) {
      const bx = el('div', 'jconf'); bx.append(el('p', 'small', L('Add the sponsor\'s logo and details. The logo will appear inside the marked boxes on the jersey design in the PDF, ready to send to the manufacturer.', 'Sponsor-ന്റെ ലോഗോയും വിവരങ്ങളും ചേർക്കുക. PDF-ലെ ജേഴ്സി ഡിസൈനിൽ അടയാളപ്പെടുത്തിയ ബോക്സുകളിൽ ലോഗോ കാണാം; നിർമ്മാതാവിന് അയക്കാം.')));
      const fi = el('input'); fi.type = 'file'; fi.accept = 'image/*';
      const pv = el('img', 'jlogo'); if (ST.logo) pv.src = ST.logo; else pv.hidden = true;
      fi.onchange = async () => { const f = fi.files[0]; if (!f) return; const u = URL.createObjectURL(f), im = await loadImg(u); URL.revokeObjectURL(u); if (!im) return; ST.logo = packLogo(im); ST.logoDirty = ST.dirty = true; save(); build(); sync(true); };
      const g2 = el('div', 'jgrid'); g2.append(field(L('Sponsor logo', 'Sponsor ലോഗോ'), fi), field(L('Sponsor email', 'Sponsor ഇമെയിൽ'), inp('email', ST.semail, '', v => ST.semail = v)),
        field(L('Address', 'വിലാസം'), inp('text', ST.saddr, '', v => ST.saddr = v)), field(L('Website', 'വെബ്സൈറ്റ്'), inp('text', ST.web, '', v => ST.web = v)));
      const sb = el('button', 'btn ok', L('💾 Save sponsor details to KNPL', '💾 Sponsor വിവരങ്ങൾ KNPL-ൽ Save ചെയ്യുക')); sb.type = 'button'; sb.onclick = () => sync(true);
      const kb = ST.logo ? Math.round(ST.logo.length * 0.75 / 1024) : 0;
      bx.append(g2, pv, el('div', 'small muted', ST.logo ? L('Logo saved compressed (' + kb + ' KB).', 'ലോഗോ compress ചെയ്ത് Save ചെയ്യും (' + kb + ' KB).') : ''), sb, el('div', 'small jsrv')); c.append(bx);
    }
    c.append(el('h3', null, L('Logo positions on your jersey', 'നിങ്ങളുടെ ജേഴ്സിയിലെ ലോഗോ സ്ഥാനങ്ങൾ')), markerEditor());
    const msg = el('div', 'msg'), bar = el('div', 'jbtns');
    const mkBtn = (cls, txt, fn) => { const b = el('button', cls, txt); b.type = 'button'; b.onclick = async () => { const e = valid(); if (e) { msg.className = 'msg err'; msg.textContent = e; return; } msg.className = 'msg'; msg.textContent = ''; b.disabled = true; try { await fn(); } catch (x) { msg.className = 'msg err'; msg.textContent = L('Could not make the document: ', 'Document ഉണ്ടാക്കാൻ കഴിഞ്ഞില്ല: ') + (x && x.message || x); } b.disabled = false; }; return b; };
    bar.append(mkBtn('btn', L('👁 Preview', '👁 Preview'), preview), mkBtn('btn ok', L('⬇ Download PDF', '⬇ PDF ഡൗൺലോഡ്'), () => deliver(false)));
    if (navigator.canShare) bar.append(mkBtn('btn ok', L('📤 Share', '📤 Share'), () => deliver(true)));
    c.append(bar, msg);
  }

  async function deliver(share) {
    if (ST.confirmed && ST.dirty) sync(ST.logoDirty);
    const pages = await renderPages(), blob = makePdf(pages), name = fileName();
    if (share && navigator.canShare) {
      const f = new File([blob], name, { type: 'application/pdf' });
      if (navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: name, text: L('Jersey sponsorship proposal – ', 'Jersey Sponsorship Proposal – ') + title(S.team) }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  async function preview() {
    const pages = await renderPages(), ov = el('div', 'jov'), top = el('div', 'jtop');
    const cl = el('button', 'btn sm ghost', L('✕ Close', '✕ അടയ്ക്കുക')); cl.type = 'button'; cl.onclick = () => ov.remove();
    const dl = el('button', 'btn sm ok', L('⬇ Download PDF', '⬇ PDF ഡൗൺലോഡ്')); dl.type = 'button'; dl.onclick = () => deliver(false);
    top.append(cl, el('b', null, L('Preview', 'Preview')), dl); const sc = el('div', 'jpages');
    pages.forEach(p => { const im = el('img'); im.src = p.toDataURL('image/jpeg', 0.85); im.alt = ''; sc.append(im); });
    ov.append(top, sc); document.body.append(ov);
  }

  /* ------------------------------------------------------------------ hook into the Jersey tab */
  const css = `
  #jspCard .jgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px;margin:10px 0}
  #jspCard .jf input{width:100%}#jspCard .jlang{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:10px 0}
  #jspCard .chipb{border:1.5px solid #d9dfec;background:#fff;border-radius:20px;padding:7px 16px;font:700 14px inherit;cursor:pointer}#jspCard .chipb.on{background:#0b1a38;color:#fff;border-color:#0b1a38}
  #jspCard .jstage{position:relative;display:inline-block;max-width:100%;border:1.5px solid #d9dfec;border-radius:12px;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;background:#fafbfe}
  #jspCard .jstage img{display:block;max-width:100%;max-height:420px;pointer-events:none}
  #jspCard .jbox{position:absolute;transform:translate(-50%,-50%);border:2px dashed #d6322a;background:rgba(214,50,42,.16);border-radius:4px;cursor:default;pointer-events:none;display:flex;align-items:center;justify-content:center;min-width:26px;min-height:18px}
  #jspCard .jbox.on{cursor:grabbing;background:rgba(214,50,42,.3)}#jspCard .jl{font:800 10px sans-serif;color:#d6322a;pointer-events:none}
  #jspCard .jn{position:absolute;left:-9px;top:-9px;width:20px;height:20px;border-radius:50%;background:#d6322a;color:#fff;font:800 12px/20px sans-serif;text-align:center;pointer-events:none}
  #jspCard .jcf{display:flex;gap:8px;align-items:center;margin:12px 0;font-weight:700}#jspCard .jlogo{max-height:70px;max-width:100%;border:1.5px solid #d9dfec;border-radius:8px;padding:4px;background:#fff}
  #jspCard .jsz{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0}#jspCard .jbtns{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}#jspCard .jbtns .btn{flex:1;min-width:140px}
  @media (max-width:560px){#jspCard .jgrid{grid-template-columns:1fr}}
  .jsrv.err{color:#d6322a}.jov{position:fixed;inset:0;z-index:9999;background:#e9edf5;display:flex;flex-direction:column}.jtop{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:10px 14px;background:#fff;border-bottom:1.5px solid #d9dfec}
  .jpages{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;align-items:center;gap:14px}.jpages img{width:100%;max-width:794px;height:auto;box-shadow:0 4px 18px rgba(11,26,56,.25);background:#fff}`;

  window.jsp = { refresh() {
    if (!S) return;
    if (!host) { const st = document.createElement('style'); st.textContent = css; document.head.append(st); const first = document.querySelector('#pg-jer .card'); host = el('div', 'card'); host.id = 'jspCard'; if (first) first.after(host); else document.getElementById('pg-jer').append(host); }
    if (ST) pull(); else { ST = loadState(); pull(); }
    const sig = S.team + '|' + (typeof LANG !== 'undefined' ? LANG : 'en') + '|' + designSrc().src.length;
    if (host.dataset.sig !== sig || !host.childElementCount) { if (host.dataset.team !== S.team) ST = null; host.dataset.team = S.team; host.dataset.sig = sig; build(); }
  }, renderPages, makePdf };
})();
