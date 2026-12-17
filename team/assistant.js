/* Team Desk: Auction Assistant request tab. Needs desk.js (CODE, S, tab, TX), common.js and assistant/config.js. */
(function () {
  Object.assign(window.TX, {
    tabAsst: ['Auction assistant', 'Auction Assistant'],
    asTitle: ['Add an Auction Assistant', 'Auction Assistant-നെ ചേർക്കാം'],
    asIntro: ['Use this form to add one Auction Assistant to your team. It takes about 3 minutes.', 'നിങ്ങളുടെ ടീമിന് ഒരു Auction Assistant-നെ ചേർക്കാൻ ഈ ഫോം ഉപയോഗിക്കുക. ഏകദേശം 3 മിനിറ്റ് മതി.'],
    asPool: ['Is the assistant a player from the Rising Star Core pool?', 'Assistant Rising Star Core pool-ലെ ഒരു കളിക്കാരനാണോ?'],
    asPoolH: ['Optional. Search by name or player ID and tap the player. Otherwise skip and type the name below.', 'നിർബന്ധമില്ല. പേരോ Player ID-യോ തിരഞ്ഞ് കളിക്കാരനെ ടാപ്പ് ചെയ്യുക. അല്ലെങ്കിൽ ഒഴിവാക്കി താഴെ പേര് ടൈപ്പ് ചെയ്യുക.'],
    asPoolPh: ['Search name or ID', 'പേര് / ID തിരയുക'], asPoolNone: ['No Rising Star Core player found', 'Rising Star Core-ൽ കളിക്കാരനെ കണ്ടില്ല'],
    asPoolSel: ['Selected from the pool', 'Pool-ൽ നിന്ന് തിരഞ്ഞെടുത്തു'], asPoolRm: ['Remove', 'ഒഴിവാക്കുക'], asPoolRow: ['Rising Star Core player', 'Rising Star Core കളിക്കാരൻ'],
    asHandyH: ['Please keep these details handy before you start', 'തുടങ്ങുന്നതിന് മുമ്പ് ഈ വിവരങ്ങൾ കയ്യിൽ കരുതുക'],
    asHandy: [['Full name of the assistant', 'Mobile number', 'Email ID', 'Jersey size', 'Number to be printed on the jersey', 'Name to be printed on the jersey', 'Sleeve: half or full'], ['അസിസ്റ്റന്റിന്റെ മുഴുവൻ പേര്', 'മൊബൈൽ നമ്പർ', 'Email ID', 'Jersey Size', 'Jersey-യിൽ പ്രിന്റ് ചെയ്യേണ്ട നമ്പർ', 'Jersey-യിൽ പ്രിന്റ് ചെയ്യേണ്ട പേര്', 'Sleeve: Half അല്ലെങ്കിൽ Full']],
    asStepsH: ['How it works', 'എങ്ങനെ'],
    asSteps: [['Read and tick the 4 promises', 'Fill the assistant\'s details', 'Check everything and submit'], ['4 ഉറപ്പുകൾ വായിച്ച് ടിക് ചെയ്യുക', 'അസിസ്റ്റന്റിന്റെ വിവരങ്ങൾ നൽകുക', 'എല്ലാം പരിശോധിച്ച് Submit ചെയ്യുക']],
    asStart: ['Start the request', 'അപേക്ഷ തുടങ്ങാം'], asNext: ['Next', 'അടുത്തത്'], asBack: ['Back', 'പിന്നിലേക്ക്'], asSubmit: ['Submit and approve', 'Submit ചെയ്ത് Approve ചെയ്യുക'],
    asStep: ['Step {n} of 3', 'ഘട്ടം {n} / 3'], asS1: ['Promises', 'ഉറപ്പുകൾ'], asS2: ['Details', 'വിവരങ്ങൾ'], asS3: ['Check', 'പരിശോധന'],
    asAgreeH: ['Please tick all 4 promises', '4 ഉറപ്പുകളും ടിക് ചെയ്യുക'], asAgreeP: ['You are the owner, so these promises are made by you.', 'നിങ്ങൾ ഉടമയാണ്, അതിനാൽ ഈ ഉറപ്പുകൾ നിങ്ങളുടേതാണ്.'],
    asC1: ['The person belongs to the Namboodiri community as per the Kerala Namboodiri Act.', 'ഈ വ്യക്തി Kerala Namboodiri Act പ്രകാരം നമ്പൂതിരി സമുദായത്തിൽ ഉൾപ്പെടുന്നു.'],
    asC2: ['He is a Rising Star Core category player, or he is not from the auction pool.', 'അദ്ദേഹം Rising Star Core category കളിക്കാരനാണ്, അല്ലെങ്കിൽ Auction Pool-ൽ ഉള്ള ആളല്ല.'],
    asC3: ['I would like to add him as my Auction Assistant, as my drafted players are unavailable.', 'എന്റെ Drafted കളിക്കാർ ലഭ്യമല്ലാത്തതിനാൽ, അദ്ദേഹത്തെ എന്റെ Auction Assistant ആയി ചേർക്കാൻ ആഗ്രഹിക്കുന്നു.'],
    asC4: ['I take responsibility for this person with respect to the Auction Code of Conduct and all other rules and regulations of the Committee.', 'Auction Code of Conduct, കമ്മിറ്റിയുടെ മറ്റ് എല്ലാ നിയമങ്ങളും സംബന്ധിച്ച് ഈ വ്യക്തിയുടെ ഉത്തരവാദിത്തം ഞാൻ ഏറ്റെടുക്കുന്നു.'],
    asTickAll: ['Tick all 4', 'നാലും ടിക് ചെയ്യുക'], asLeft: ['{n} more to tick', 'ഇനി {n} എണ്ണം ടിക് ചെയ്യണം'], asAllTicked: ['All 4 promises ticked', '4 ഉറപ്പുകളും ടിക് ചെയ്തു'],
    asDetH: ['Details of your Auction Assistant', 'നിങ്ങളുടെ Auction Assistant-ന്റെ വിവരങ്ങൾ'], asPers: ['About the person', 'വ്യക്തിയെക്കുറിച്ച്'], asJer: ['Jersey details', 'Jersey വിവരങ്ങൾ'],
    asName: ['Full name', 'മുഴുവൻ പേര്'], asPhone: ['Contact number', 'Contact നമ്പർ'], asMail: ['Email ID', 'Email ID'], asPhoneH: ['10-digit mobile number', '10 അക്ക മൊബൈൽ നമ്പർ'],
    asSize: ['Jersey size', 'Jersey Size'], asNum: ['Number to be printed', 'പ്രിന്റ് ചെയ്യേണ്ട നമ്പർ'], asNumH: ['0 to 99', '0 മുതൽ 99 വരെ'], asPName: ['Name to be printed', 'പ്രിന്റ് ചെയ്യേണ്ട പേര്'], asPNameH: ['Capital letters, up to 12', 'വലിയ അക്ഷരങ്ങൾ, പരമാവധി 12'], asSleeve: ['Sleeve', 'Sleeve'], asHalf: ['Half', 'Half'], asFull: ['Full', 'Full'],
    asPrev: ['This is how the back of the jersey will look', 'Jersey-യുടെ പിൻഭാഗം ഇങ്ങനെയായിരിക്കും'],
    asRevH: ['Please check everything', 'എല്ലാം ഒന്നുകൂടി പരിശോധിക്കുക'], asEdit: ['Change', 'മാറ്റുക'],
    asJC: ['I confirm that the details given are correct. I also agree that if I get a jersey sponsor, I do not need to pay for this jersey. If not, I will pay the extra jersey amount along with my other team jerseys.', 'നൽകിയ വിവരങ്ങൾ ശരിയാണെന്ന് ഞാൻ സ്ഥിരീകരിക്കുന്നു. Jersey Sponsor ലഭിച്ചാൽ ഈ Jersey-ക്ക് ഞാൻ പണം നൽകേണ്ടതില്ല; ഇല്ലെങ്കിൽ, എന്റെ മറ്റ് ടീം Jersey-കളോടൊപ്പം അധിക Jersey തുക ഞാൻ അടയ്ക്കും.'],
    asDone: ['Your Auction Assistant is approved', 'നിങ്ങളുടെ Auction Assistant Approve ചെയ്തു'], asDoneP: ['The Core Committee has been informed. Keep the Auction Assistant\'s phone reachable and share the Auction Code of Conduct with him.', 'Core Committee-നെ അറിയിച്ചിട്ടുണ്ട്. Auction Assistant-ന്റെ ഫോൺ ലഭ്യമാക്കി വയ്ക്കുകയും Auction Code of Conduct അദ്ദേഹത്തിന് നൽകുകയും ചെയ്യുക.'],
    asStatus: ['Status', 'സ്ഥിതി'], asPending: ['Waiting for approval', 'Approval കാത്തിരിക്കുന്നു'], asApproved: ['Approved', 'Approve ചെയ്തു'], asRejected: ['Not approved', 'Approve ചെയ്തില്ല'],
    asYour: ['Your request', 'നിങ്ങളുടെ അപേക്ഷ'], asNew: ['Send another request', 'മറ്റൊരു അപേക്ഷ അയക്കുക'], asSent: ['Sent on {d}', '{d}-ന് അയച്ചു'],
    asDemo: ['PREVIEW · you can try the form, nothing is saved or sent yet.', 'PREVIEW · ഫോം പരീക്ഷിക്കാം, ഇപ്പോൾ ഒന്നും സേവ് ആകുകയോ അയക്കുകയോ ഇല്ല.'],
    asDemoDone: ['Preview only: nothing was saved. The real form will be switched on soon.', 'Preview മാത്രം: ഒന്നും സേവ് ചെയ്തിട്ടില്ല. യഥാർത്ഥ ഫോം ഉടൻ തുറക്കും.'], asHave: ['You already have an approved Auction Assistant. Only one is allowed per team. To change him, contact the Core Committee.', 'നിങ്ങൾക്ക് ഇതിനകം Approve ചെയ്ത ഒരു Auction Assistant ഉണ്ട്. ഒരു ടീമിന് ഒരാൾ മാത്രം. മാറ്റം വേണമെങ്കിൽ Core Committee-നെ ബന്ധപ്പെടുക.'], asWinClosed: ['The Auction Assistant request window is closed{d}. For any change, contact the Core Committee.', 'Auction Assistant അപേക്ഷയുടെ സമയം അവസാനിച്ചു{d}. മാറ്റങ്ങൾക്ക് Core Committee-നെ ബന്ധപ്പെടുക.'], asWinSoon: ['Requests open on {d}.', 'അപേക്ഷ {d}-ന് തുറക്കും.'], asWinOpen: ['Requests are open until {d}.', '{d} വരെ അപേക്ഷിക്കാം.'], asIntroA: ['Your request is approved at once when you tick all promises and submit.', 'എല്ലാ ഉറപ്പുകളും ടിക് ചെയ്ത് Submit ചെയ്താൽ അപേക്ഷ ഉടൻ Approve ആകും.'],
    asPending1: ['You already have a request waiting for approval.', 'നിങ്ങൾക്ക് Approval കാത്തിരിക്കുന്ന ഒരു അപേക്ഷ ഉണ്ട്.'], asLoading: ['Loading…', 'ലോഡ് ചെയ്യുന്നു…'], asSaving: ['Sending…', 'അയയ്ക്കുന്നു…'],
    vC: ['Please tick all 4 promises to continue.', 'തുടരാൻ 4 ഉറപ്പുകളും ടിക് ചെയ്യുക.'], vName: ['Enter the full name.', 'മുഴുവൻ പേര് നൽകുക.'], vPhone: ['Enter a 10-digit mobile number.', '10 അക്ക മൊബൈൽ നമ്പർ നൽകുക.'], vMail: ['Enter a correct email ID.', 'ശരിയായ Email ID നൽകുക.'],
    vSize: ['Choose the jersey size.', 'Jersey Size തിരഞ്ഞെടുക്കുക.'], vNum: ['Enter a number from 0 to 99.', '0 മുതൽ 99 വരെ ഒരു നമ്പർ നൽകുക.'], vNumUsed: ['Number {n} is already used by {p} in your team. Choose another number.', 'നമ്പർ {n} നിങ്ങളുടെ ടീമിലെ {p} ഉപയോഗിക്കുന്നുണ്ട്. മറ്റൊരു നമ്പർ തിരഞ്ഞെടുക്കുക.'], vPName: ['Enter the name to print (capital letters, up to 12).', 'പ്രിന്റ് ചെയ്യേണ്ട പേര് നൽകുക (വലിയ അക്ഷരം, പരമാവധി 12).'], vSleeve: ['Choose half or full sleeve.', 'Half / Full Sleeve തിരഞ്ഞെടുക്കുക.'], vJC: ['Please tick the confirmation to submit.', 'Submit ചെയ്യാൻ സ്ഥിരീകരണം ടിക് ചെയ്യുക.']
  });
  const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL'], esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const L = () => LANG === 'ml' ? 1 : 0, T = (k, v) => t(k, v), TA = k => TX[k][0].map((_, i) => TX[k][L()][i]);
  let ST = 'intro', ASS = null, TOKEN = '', REQS = [], LOAD = false, ERR = '', DEMO = false, ERRMSG = '', SENT = false;
  const F = {c: [0, 0, 0, 0], name: '', phone: '', mail: '', size: '', num: '', pname: '', sleeve: '', jc: false, pool: null};
  let POOL = null, PQ = '';
  const css = document.createElement('style'); css.textContent = `
  .as .stp{display:flex;gap:6px;margin:4px 0 14px}.as .stp i{flex:1;text-align:center;font:700 13px var(--body);padding:8px 4px;border-radius:10px;background:var(--bg);color:var(--muted);font-style:normal}.as .stp i.on{background:var(--navy);color:#fff}.as .stp i.dn{background:var(--ok-soft);color:var(--ok)}
  .as .handy{border:2.5px dashed var(--saffron);background:var(--saffron-soft);border-radius:14px;padding:14px 16px;margin:12px 0}.as .handy b{font-size:17px}.as .handy ul{margin:8px 0 0;padding-left:0;list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;font-weight:600}.as .handy li::before{content:"☐  "}@media (max-width:620px){.as .handy ul{grid-template-columns:1fr}}
  .as .big{font-size:16px;padding:15px 22px;width:auto;min-width:160px}.as .nav{display:flex;gap:10px;margin-top:16px;flex-wrap:wrap}
  .as .cb{display:flex;gap:12px;align-items:flex-start;border:2px solid var(--line);border-radius:14px;padding:14px;margin-top:10px;cursor:pointer;font-weight:600;font-size:16px;line-height:1.4;background:var(--surface)}.as .cb.on{border-color:var(--ok);background:var(--ok-soft)}.as .cb input{width:26px;height:26px;flex:none;margin-top:1px}.as .cb em{font-style:normal;flex:none;width:26px;height:26px;border-radius:50%;background:var(--navy);color:#fff;text-align:center;font:800 14px/26px var(--display)}
  .as .sec{font:800 13px var(--body);letter-spacing:.06em;text-transform:uppercase;color:var(--saffron);margin:18px 0 4px}.as .hint{font-size:13px;color:var(--muted);margin:2px 0 0}.as label.fl{margin-top:12px;display:block;font-size:15px}
  .as .opts{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}.as .opt{font:700 16px var(--body);min-width:58px;padding:12px 14px;border:2px solid var(--line);background:var(--surface);color:var(--ink);border-radius:12px;cursor:pointer}.as .opt.on{background:var(--navy);color:#fff;border-color:var(--navy)}
  .as .pv{margin:14px 0 4px;background:#13213f;color:#fff;border-radius:14px;text-align:center;padding:14px 8px}.as .pv small{display:block;color:#aab6d4;font-size:12px}.as .pv i{display:block;font:800 20px var(--display);font-style:normal;letter-spacing:.08em;min-height:26px}.as .pv b{display:block;font:800 64px/1.1 var(--display)}
  .as dl.rv{display:grid;grid-template-columns:130px 1fr;gap:0;margin:8px 0;border:1.5px solid var(--line);border-radius:12px;overflow:hidden}.as dl.rv dt,.as dl.rv dd{margin:0;padding:10px 12px;border-bottom:1px solid var(--line)}.as dl.rv dt{background:var(--bg);color:var(--muted);font-weight:700;font-size:14px}.as dl.rv dd{font-weight:700;word-break:break-word}.as dl.rv dt:last-of-type,.as dl.rv dd:last-of-type{border-bottom:0}
  .as .demoband{background:var(--amber-soft);color:var(--ink);border:2px solid var(--amber);padding:10px 12px;border-radius:10px;font-weight:700;margin-bottom:12px}.as .okbox{text-align:center;padding:10px 0}.as .okbox .tick{width:64px;height:64px;border-radius:50%;background:var(--ok);color:#fff;font:800 38px/64px var(--display);margin:0 auto 10px}
  .as .pool{border:2px dashed var(--saffron);background:var(--saffron-soft);border-radius:14px;padding:12px 14px;margin:8px 0 4px}.as .pool .pr{display:flex;flex-direction:column;gap:6px;margin-top:8px}.as .pool .pb{text-align:left;font:700 15px var(--body);padding:10px 12px;border:2px solid var(--line);background:var(--surface);color:var(--ink);border-radius:10px;cursor:pointer}.as .pool .pb small{font-weight:600;color:var(--muted)}.as .pool .sel{display:flex;justify-content:space-between;align-items:center;gap:10px;font-weight:700}
  `; document.head.append(css);
  const steps = n => '<div class="stp">' + [1, 2, 3].map(i => '<i class="' + (i === n ? 'on' : i < n ? 'dn' : '') + '">' + (i < n ? '✓ ' : i + '. ') + T('asS' + i) + '</i>').join('') + '</div>';
  function ownerPhoneNote() { return ''; }
  function paint() {
    const box = document.getElementById('asstbox'); if (!box) return;
    let h = '<div class="as">';
    if (DEMO) h += '<div class="demoband">' + esc(T('asDemo')) + '</div>';
    if (LOAD) h += '<div class="card"><p>' + esc(T('asLoading')) + '</p></div>';
    else if (ST === 'intro') h += intro();
    else if (ST === 'agree') h += agree();
    else if (ST === 'details') h += details();
    else if (ST === 'review') h += review();
    else if (ST === 'done') h += done();
    box.innerHTML = h + '</div>'; wire();
  }
  function reqCards() {
    if (!REQS.length) return '';
    return '<div class="card"><h3>' + esc(T('asYour')) + '</h3>' + REQS.map(r => '<div class="note"><b>' + esc(r.name) + '</b> · ' + esc(r.size) + ' · ' + esc(r.sleeve) + ' · ' + esc(r.pname) + ' ' + esc(r.num) + '<br><span class="small muted">' + esc(T('asSent', {d: dmy(String(r.ts).slice(0, 10))})) + '</span> · <b>' + esc(T(r.status === 'APPROVED' ? 'asApproved' : r.status === 'REJECTED' ? 'asRejected' : 'asPending')) + '</b></div>').join('') + '</div>';
  }
  function intro() {
    const have = REQS.some(r => r.status === 'APPROVED' || r.status === 'PENDING');
    return '<div class="card"><h2>' + esc(T('asTitle')) + '</h2><p>' + esc(T('asIntro')) + '</p>' +
      '<div class="handy"><b>📝 ' + esc(T('asHandyH')) + '</b><ul>' + TA('asHandy').map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' +
      '<h3>' + esc(T('asStepsH')) + '</h3><ol class="flow" style="grid-template-columns:1fr">' + TA('asSteps').map((x, i) => '<li><b>' + (i + 1) + '</b><span>' + esc(x) + '</span></li>').join('') + '</ol>' +
      '<p class="small muted">' + esc(T('asIntroA')) + '</p>' + (have ? '<div class="note">' + esc(T('asHave')) + '</div>' : winState() !== 'open' ? winNote() : winNote() + '<div class="nav"><button class="btn or big" id="asStart">' + esc(T('asStart')) + ' →</button></div>') + '</div>' + reqCards();
  }
  function agree() {
    const n = F.c.filter(x => !x).length;
    return '<div class="card">' + steps(1) + '<h2>' + esc(T('asAgreeH')) + '</h2><p class="muted">' + esc(T('asAgreeP')) + '</p>' +
      [1, 2, 3, 4].map(i => '<label class="cb' + (F.c[i - 1] ? ' on' : '') + '"><input type="checkbox" data-c="' + (i - 1) + '"' + (F.c[i - 1] ? ' checked' : '') + '><em>' + i + '</em><span>' + esc(T('asC' + i)) + '</span></label>').join('') +
      '<div class="row" style="margin-top:12px"><button class="btn ghost sm" id="asAll">' + esc(T('asTickAll')) + '</button> <span class="small muted" style="margin-left:8px">' + esc(n ? T('asLeft', {n}) : '✓ ' + T('asAllTicked')) + '</span></div>' +
      '<div class="msg err" id="asMsg" role="alert">' + esc(ERRMSG) + '</div><div class="nav"><button class="btn ghost big" id="asBack">← ' + esc(T('asBack')) + '</button><button class="btn or big" id="asNext">' + esc(T('asNext')) + ' →</button></div></div>';
  }
  function poolMatches() {
    const q = PQ.trim().toLowerCase(); if (!q || !POOL) return [];
    return POOL.filter(p => p.n.toLowerCase().includes(q) || p.id.includes(q)).slice(0, 8);
  }
  function poolList() {
    if (!PQ.trim()) return ''; const m = poolMatches();
    return m.length ? m.map(p => '<button type="button" class="pb" data-pid="' + esc(p.id) + '">' + esc(p.n) + ' <small>#' + esc(p.id) + ' · ' + esc(p.d) + '</small></button>').join('') : '<div class="hint">' + esc(T('asPoolNone')) + '</div>';
  }
  function poolBox() {
    if (!POOL) return '';
    return '<div class="pool"><b>' + esc(T('asPool')) + '</b><div class="hint">' + esc(T('asPoolH')) + '</div>' + (F.pool
      ? '<div class="sel"><span>✓ ' + esc(T('asPoolSel')) + ': ' + esc(F.pool.n) + ' <small>#' + esc(F.pool.id) + '</small></span><button type="button" class="btn ghost" id="asPoolRm">' + esc(T('asPoolRm')) + '</button></div>'
      : '<input id="asPoolQ" type="text" autocomplete="off" placeholder="' + esc(T('asPoolPh')) + '" value="' + esc(PQ) + '"><div class="pr" id="asPoolRes">' + poolList() + '</div>') + '</div>';
  }
  function details() {
    return '<div class="card">' + steps(2) + '<h2>' + esc(T('asDetH')) + '</h2>' +
      '<div class="sec">1 · ' + esc(T('asPers')) + '</div>' + poolBox() +
      '<label class="fl" for="asName">' + esc(T('asName')) + '</label><input id="asName" type="text" autocomplete="off" maxlength="60"' + (F.pool ? ' readonly' : '') + ' value="' + esc(F.name) + '">' +
      '<div class="grid2"><div><label class="fl" for="asPhone">' + esc(T('asPhone')) + '</label><input id="asPhone" type="text" inputmode="numeric" autocomplete="off" maxlength="10"' + (F.pool && !DEMO ? ' readonly' : '') + ' value="' + esc(F.phone) + '"><div class="hint">' + esc(T('asPhoneH')) + '</div></div>' +
      '<div><label class="fl" for="asMail">' + esc(T('asMail')) + '</label><input id="asMail" type="text" inputmode="email" autocapitalize="none" autocomplete="off" value="' + esc(F.mail) + '"></div></div>' +
      '<div class="sec">2 · ' + esc(T('asJer')) + '</div>' +
      '<label class="fl">' + esc(T('asSize')) + '</label><div class="opts" id="asSize">' + SIZES.map(s => '<button type="button" class="opt' + (F.size === s ? ' on' : '') + '" data-v="' + s + '">' + s + '</button>').join('') + '</div>' +
      '<label class="fl">' + esc(T('asSleeve')) + '</label><div class="opts" id="asSleeve">' + [['Half', 'asHalf'], ['Full', 'asFull']].map(([v, k]) => '<button type="button" class="opt' + (F.sleeve === v ? ' on' : '') + '" data-v="' + v + '">' + esc(T(k)) + '</button>').join('') + '</div>' +
      '<div class="grid2"><div><label class="fl" for="asPName">' + esc(T('asPName')) + '</label><input id="asPName" type="text" autocomplete="off" autocapitalize="characters" maxlength="12" value="' + esc(F.pname) + '"><div class="hint">' + esc(T('asPNameH')) + '</div></div>' +
      '<div><label class="fl" for="asNum">' + esc(T('asNum')) + '</label><input id="asNum" type="text" inputmode="numeric" maxlength="2" value="' + esc(F.num) + '"><div class="hint">' + esc(T('asNumH')) + '</div></div></div>' +
      '<div class="pv"><small>' + esc(T('asPrev')) + '</small><i id="asPvN">' + esc(F.pname || 'NAME') + '</i><b id="asPvB">' + esc(F.num || '00') + '</b></div>' +
      '<div class="msg err" id="asMsg" role="alert">' + esc(ERRMSG) + '</div><div class="nav"><button class="btn ghost big" id="asBack">← ' + esc(T('asBack')) + '</button><button class="btn or big" id="asNext">' + esc(T('asNext')) + ' →</button></div></div>';
  }
  function review() {
    const rows = [['asName', F.name], ...(F.pool ? [['asPoolRow', '#' + F.pool.id]] : []), ['asPhone', F.phone], ['asMail', F.mail], ['asSize', F.size], ['asSleeve', T(F.sleeve === 'Half' ? 'asHalf' : 'asFull')], ['asPName', F.pname], ['asNum', F.num]];
    return '<div class="card">' + steps(3) + '<h2>' + esc(T('asRevH')) + '</h2><dl class="rv">' + rows.map(([k, v]) => '<dt>' + esc(T(k)) + '</dt><dd>' + esc(v) + '</dd>').join('') + '</dl>' +
      '<div class="pv"><small>' + esc(T('asPrev')) + '</small><i>' + esc(F.pname) + '</i><b>' + esc(F.num) + '</b></div>' +
      '<label class="cb' + (F.jc ? ' on' : '') + '"><input type="checkbox" id="asJC"' + (F.jc ? ' checked' : '') + '><span>' + esc(T('asJC')) + '</span></label>' +
      '<div class="msg err" id="asMsg" role="alert">' + esc(ERRMSG) + '</div><div class="nav"><button class="btn ghost big" id="asBack">← ' + esc(T('asEdit')) + '</button><button class="btn ok big" id="asSubmit">' + esc(T('asSubmit')) + '</button></div></div>';
  }
  function done() {
    return '<div class="card"><div class="okbox"><div class="tick">✓</div><h2>' + esc(T('asDone')) + '</h2><p>' + esc(DEMO ? T('asDemoDone') : T('asDoneP')) + '</p></div>' +
      '<dl class="rv"><dt>' + esc(T('asName')) + '</dt><dd>' + esc(F.name) + '</dd><dt>' + esc(T('asStatus')) + '</dt><dd>' + esc(T('asApproved')) + '</dd></dl></div>' + reqCards();
  }
  const go = s => { ST = s; ERRMSG = ''; paint(); window.scrollTo({top: document.getElementById('pg-asst').offsetTop - 60, behavior: 'smooth'}); };
  const val = id => (document.getElementById(id) || {}).value || '';
  function grab() {
    if (document.getElementById('asName')) { F.name = val('asName').trim(); F.phone = val('asPhone').replace(/\D/g, ''); F.mail = val('asMail').trim(); F.pname = val('asPName').toUpperCase().replace(/[^A-Z .\-']/g, ''); F.num = val('asNum').replace(/\D/g, ''); }
  }
  function check() {
    if (!/^[A-Za-z][A-Za-z .'\-]{2,59}$/.test(F.name)) return 'vName';
    if (!/^[6-9]\d{9}$/.test(F.phone)) return 'vPhone';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(F.mail)) return 'vMail';
    if (!F.size) return 'vSize'; if (!F.sleeve) return 'vSleeve';
    if (!/^[A-Z][A-Z .\-']{0,11}$/.test(F.pname)) return 'vPName';
    if (F.num === '' || Number(F.num) > 99) return 'vNum';
    const used = ((typeof S !== 'undefined' && S && S.players) || []).find(p => p.j && p.j.num !== '' && p.j.num != null && String(Number(p.j.num)) === String(Number(F.num)));
    if (used) { ERRMSG = T('vNumUsed', {n: Number(F.num), p: used.name}); return ''; }
    return null;
  }
  function wirePick(b) { b.onclick = () => { grab(); const p = POOL.find(x => x.id === b.dataset.pid); if (p) { F.pool = {id: p.id, n: p.n}; F.name = p.n.replace(/\s+/g, ' ').trim(); if (!F.pname) F.pname = F.name.toUpperCase().replace(/[^A-Z .\-']/g, '').slice(0, 12).trim(); F.phone = ''; fetchPoolPhone(p.id); } paint(); }; }
  async function fetchPoolPhone(id) {
    if (DEMO) return;
    try {
      if (!TOKEN) TOKEN = (await aApi('ownerLogin', {code: CODE})).token;
      let r; try { r = await aApi('poolLookup', {token: TOKEN, id}); } catch (e) { if (/log in again/i.test(e.message)) { TOKEN = (await aApi('ownerLogin', {code: CODE})).token; r = await aApi('poolLookup', {token: TOKEN, id}); } else throw e; }
      if (F.pool && F.pool.id === id) { F.phone = r.phone; if (ST === 'details') { const e = document.getElementById('asPhone'); if (e) e.value = F.phone; } }
    } catch (e) { ERRMSG = msgOf(e); if (ST === 'details') paint(); }
  }
  function wire() {
    const g = id => document.getElementById(id), on = (id, f) => { if (g(id)) g(id).onclick = f; };
    on('asStart', () => go('agree')); on('asNew', () => { Object.assign(F, {c: [0, 0, 0, 0], name: '', phone: '', mail: '', size: '', num: '', pname: '', sleeve: '', jc: false, pool: null}); PQ = ''; go('intro'); });
    document.querySelectorAll('[data-c]').forEach(c => c.onchange = () => { F.c[Number(c.dataset.c)] = c.checked ? 1 : 0; ERRMSG = ''; paint(); });
    on('asAll', () => { F.c = [1, 1, 1, 1]; paint(); });
    if (ST === 'agree') { on('asBack', () => go('intro')); on('asNext', () => { if (F.c.some(x => !x)) { ERRMSG = T('vC'); paint(); } else go('details'); }); }
    if (ST === 'details') {
      const pv = () => { grab(); g('asName').value = F.name; g('asPName').value = F.pname; g('asNum').value = F.num; g('asPhone').value = F.phone; g('asPvN').textContent = F.pname || 'NAME'; g('asPvB').textContent = F.num || '00'; };
      ['asName', 'asPhone', 'asMail', 'asPName', 'asNum'].forEach(i => g(i).oninput = pv);
      if (g('asPoolQ')) g('asPoolQ').oninput = e => { PQ = e.target.value; g('asPoolRes').innerHTML = poolList(); document.querySelectorAll('[data-pid]').forEach(wirePick); };
      document.querySelectorAll('[data-pid]').forEach(wirePick);
      on('asPoolRm', () => { grab(); F.pool = null; PQ = ''; paint(); });
      document.querySelectorAll('#asSize .opt').forEach(b => b.onclick = () => { grab(); F.size = b.dataset.v; paint(); });
      document.querySelectorAll('#asSleeve .opt').forEach(b => b.onclick = () => { grab(); F.sleeve = b.dataset.v; paint(); });
      on('asBack', () => { grab(); go('agree'); });
      on('asNext', () => { grab(); ERRMSG = ''; const e = check(); if (e) ERRMSG = T(e); if (ERRMSG) { paint(); const m = g('asMsg'); if (m) m.scrollIntoView({block: 'center'}); } else go('review'); });
    }
    if (ST === 'review') { on('asBack', () => go('details')); g('asJC').onchange = e => { F.jc = e.target.checked; ERRMSG = ''; paint(); }; on('asSubmit', submit); }
  }
  async function aApi(fn, args) {
    let r; try { r = await fetch(window.ASST_API_URL, {method: 'POST', body: JSON.stringify({fn, args: args || {}}), redirect: 'follow'}); }
    catch (_) { throw new Error('Could not reach the server. Check your internet connection and try again.\nസെർവറുമായി ബന്ധിപ്പിക്കാനായില്ല. ഇന്റർനെറ്റ് പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.'); }
    const j = await r.json(); if (!j.ok) throw new Error(j.error || 'Request failed.'); return j.result;
  }
  async function submit() {
    if (!F.jc) { ERRMSG = T('vJC'); paint(); return; }
    await loadWin(); if (winState() !== 'open') { ERRMSG = winState() === 'soon' ? T('asWinSoon', {d: fdt(WIN.open)}) : T('asWinClosed', {d: WIN.close ? ' (' + fdt(WIN.close) + ')' : ''}); paint(); return; }
    const b = document.getElementById('asSubmit'); b.disabled = true; const m = document.getElementById('asMsg'); m.className = 'msg'; m.textContent = T('asSaving');
    try {
      if (!DEMO) {
        if (!TOKEN) TOKEN = (await aApi('ownerLogin', {code: CODE})).token;
        try { REQS = (await aApi('assistantSubmit', {token: TOKEN, req: payload()})).requests; }
        catch (e) { if (/log in again/i.test(e.message)) { TOKEN = (await aApi('ownerLogin', {code: CODE})).token; REQS = (await aApi('assistantSubmit', {token: TOKEN, req: payload()})).requests; } else throw e; }
      }
      go('done');
    } catch (e) { ERRMSG = msgOf(e); paint(); }
  }
  const payload = () => ({name: F.name, phone: F.phone, mail: F.mail, size: F.size, num: String(Number(F.num)), pname: F.pname, sleeve: F.sleeve, poolId: F.pool ? F.pool.id : '', poolName: F.pool ? F.pool.n : '', agreed: [T('asC1'), T('asC2'), T('asC3'), T('asC4')].map((_, i) => TX['asC' + (i + 1)][0]), jerseyTerms: TX.asJC[0]});
  /* request window set by the committee in the Admin Desk (0 = no limit) */
  let WIN = null;
  function loadWin() { return fetch('https://knpl7-finance-api.sobhapremierleague2020.workers.dev/auction/launch?t=' + Math.floor(Date.now() / 20000), {cache: 'no-cache'}).then(r => r.json()).then(j => { WIN = (j.cfg && j.cfg.asst) || {open: 0, close: 0}; }).catch(() => { WIN = WIN || {open: 0, close: 0}; }); }
  const winState = () => { const w = WIN || {open: 0, close: 0}, n = Date.now(); return w.open && n < w.open ? 'soon' : w.close && n >= w.close ? 'closed' : 'open'; };
  const fdt = ms => new Date(ms).toLocaleString(L() ? 'ml-IN' : 'en-IN', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'});
  function winNote() {
    const st = winState(), w = WIN || {};
    if (st === 'closed') return '<div class="note">🔒 ' + esc(T('asWinClosed', {d: w.close ? ' (' + fdt(w.close) + ')' : ''})) + '</div>';
    if (st === 'soon') return '<div class="note">🗓 ' + esc(T('asWinSoon', {d: fdt(w.open)})) + '</div>';
    return w.close ? '<p class="small muted">⏰ ' + esc(T('asWinOpen', {d: fdt(w.close)})) + '</p>' : '';
  }
  function loadPool() { fetch('a/auction-pool.json?v=1', {cache: 'no-cache'}).then(r => r.json()).then(j => { const g = (j.groups || []).find(x => x.c === 'Rising Star Core'); POOL = g ? g.players : null; if (POOL && ST === 'details') paint(); }).catch(() => {}); }
  async function load() {
    loadPool(); loadWin().then(() => { if (!LOAD) paint(); });
    DEMO = !window.ASST_API_URL; if (DEMO) { paint(); return; }
    LOAD = true; paint();
    try { TOKEN = (await aApi('ownerLogin', {code: CODE})).token; REQS = (await aApi('assistantState', {token: TOKEN})).requests; } catch (e) { ERRMSG = msgOf(e); }
    LOAD = false; paint();
  }
  window.paintAsst = paint;
  window.renderAsst = () => { if (!ASS) { ASS = 1; load(); } else paint(); };
  applyStatic();
})();
