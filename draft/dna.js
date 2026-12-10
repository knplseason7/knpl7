/* Thuppan's Cricket DNA – a 2-minute fun quiz for franchise owners (answers kept on the KNPL server, owner signs in with the last 4 digits of his mobile) */
(function () {
  'use strict';
  const API = 'https://knpl7-finance-api.sobhapremierleague2020.workers.dev/going';
  const END = Date.UTC(2026, 11, 11, 12, 30);
  const $ = (i) => document.getElementById(i);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ss = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };
  async function api(b) { let r; try { r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); } catch (e) { throw new Error('No internet. Please try again.'); } const j = await r.json(); if (!j.ok) throw new Error(j.error || 'Please try again.'); return j.result; }
  const Q = [
    { t: 'First, what should we call you?', ml: 'നിങ്ങളെ എന്ത് വിളിക്കണം?', f: [{ k: 'call', ph: 'Name you like to be called *', req: 1 }, { k: 'nick', ph: 'Nickname friends use (optional)' }] },
    { t: 'Where are you from, and what do you do?', ml: 'നാട് / ഇല്ലം, ജോലി', f: [{ k: 'place', ph: 'Hometown or illam' }, { k: 'work', ph: 'Profession, in one line' }] },
    { t: 'When did cricket first catch you?', ml: 'ക്രിക്കറ്റ് ആദ്യമായി മനസ്സിൽ കയറിയത് എപ്പോൾ?', f: [{ k: 'age', chips: ['Below 6', '6 – 9', '10 – 13', '14 or later'], only: 1 }, { k: 'where', chips: ['Home courtyard', 'Temple ground', 'School ground', 'Paddy field', 'Street / gully'], ph: 'Where? (or type your own)' }] },
    { t: 'Your childhood cricket hero?', ml: 'കുട്ടിക്കാലത്തെ ക്രിക്കറ്റ് ഹീറോ', f: [{ k: 'hero', req: 1, chips: ['Sachin Tendulkar', 'Kapil Dev', 'Sunil Gavaskar', 'Rahul Dravid', 'Sourav Ganguly', 'Brian Lara', 'Shane Warne', 'Wasim Akram'], ph: 'Or type your hero *' }] },
    { t: 'And your favourite player today?', ml: 'ഇന്നത്തെ ഇഷ്ട താരം', f: [{ k: 'now', chips: ['MS Dhoni', 'Virat Kohli', 'Rohit Sharma', 'Jasprit Bumrah', 'Sanju Samson', 'Shubman Gill'], ph: 'Or type a name' }] },
    { t: 'The one match you can never forget?', ml: 'ഒരിക്കലും മറക്കാത്ത ഒരു match', f: [{ k: 'match', chips: ['1983 World Cup final', '2007 T20 World Cup final', '2011 World Cup final', '2024 T20 World Cup final', 'A local match I played'], ph: 'Or describe it in a line' }] },
    { t: 'Your proudest moment on a cricket ground?', ml: 'Ground-ൽ നിങ്ങളുടെ ഏറ്റവും അഭിമാന നിമിഷം', sub: 'A six, a catch, a win – local, temple-ground, office or family cricket, anything counts.', f: [{ k: 'moment', area: 1, ph: 'Tell us in a line or two' }] },
    { t: 'If you played in KNPL-7, you would be the…', ml: 'KNPL-7-ൽ കളിച്ചാൽ നിങ്ങൾ…', f: [{ k: 'role', only: 1, chips: ['Opener', 'Finisher', 'Spinner', 'Fast bowler', 'Wicket-keeper', 'All-rounder', 'Captain', '12th man with the drinks 😄'] }] },
    { t: 'Any match-day habit or superstition?', ml: 'Match ദിവസത്തെ ഒരു ശീലം / വിശ്വാസം?', f: [{ k: 'habit', chips: ['Lucky jersey or cap', 'Same seat every time', 'A prayer before the toss', 'Can\'t watch the last over', 'None at all'], ph: 'Or type your own' }] },
    { t: 'What does your team\'s name mean to you?', ml: 'നിങ്ങളുടെ team-ന്റെ പേര് നിങ്ങൾക്ക് എന്താണ്?', f: [{ k: 'meaning', area: 1, ph: 'In one line' }] },
    { t: 'Your team\'s mantra for KNPL-7?', ml: 'KNPL-7-ലേക്കുള്ള team mantra', sub: 'One line your team lives by this season.', f: [{ k: 'mantra', req: 1, ph: 'e.g. Never give up till the last ball *' }] },
    { t: 'Your best KNPL memory – or why you became an owner?', ml: 'ഏറ്റവും നല്ല KNPL ഓർമ്മ / Owner ആയതിന്റെ കാരണം', f: [{ k: 'memory', area: 1, ph: 'A line or two' }] },
    { t: 'Something most KNPL people don\'t know about you?', ml: 'KNPL-ൽ അധികമാർക്കും അറിയാത്ത ഒരു കാര്യം', sub: 'A talent, a hobby, an achievement – surprise us!', f: [{ k: 'secret', area: 1, ph: 'e.g. I sing Kathakali padams' }] },
    { t: 'Last two – quick ones', ml: 'അവസാനത്തെ രണ്ടെണ്ണം', f: [{ k: 'rate', stars: 1, lb: 'How useful was the Playbook Series?' }, { k: 'excite', multi: 1, lb: 'What excites you most in KNPL-7? (tap any)', chips: ['XBID auction', 'LEGION board', 'Bid Blazer', 'Dynamic Ladder', 'Legion 14 contest', 'Ever-Rolling Trophy', 'FitSquad 360', 'Travel Board'] }] },
  ];
  const css = `.dna{border:1.5px solid var(--saffron);background:linear-gradient(135deg,var(--saffron-soft),var(--surface));border-radius:14px;padding:14px 16px;margin-bottom:16px;display:flex;gap:14px;align-items:center}
.dna img{width:64px;height:64px;object-fit:contain;flex:none}.dna .tx{flex:1;min-width:0}.dna b.h{display:block;font:800 22px/1.05 var(--display)}.dna .tx span{font-size:13.5px;color:var(--muted)}
.dnaq{border:1.5px solid var(--line);background:var(--surface);border-radius:14px;padding:16px;margin-bottom:16px}
.dnaq .bar{height:6px;border-radius:3px;background:var(--line);overflow:hidden;margin-bottom:12px}.dnaq .bar i{display:block;height:100%;background:var(--saffron);transition:width .25s}
.dnaq h3{margin:0;font:800 24px/1.15 var(--display)}.dnaq .ml2{font-family:"Noto Sans Malayalam",var(--body);color:var(--muted);font-size:14px;margin:2px 0 10px}
.dnaq .chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}.dnaq .chips button{font:600 14px var(--body);border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:20px;padding:7px 12px;cursor:pointer}
.dnaq .chips button.on{background:var(--navy);color:#fff;border-color:var(--navy)}
.dnaq input.t,.dnaq textarea{width:100%;font:500 16px var(--body);color:var(--ink);background:var(--bg);border:2px solid var(--line);border-radius:10px;padding:11px 12px;margin:4px 0 8px;text-transform:none;letter-spacing:0}
.dnaq textarea{min-height:84px;resize:vertical}.dnaq .lb{font-weight:700;margin:6px 0 2px}
.dnaq .stars button{font-size:30px;background:none;border:0;cursor:pointer;color:var(--line);padding:0 3px}.dnaq .stars button.on{color:#f0b400}
.dnaq .pin{display:flex;gap:10px;margin:12px 0}.dnaq .pin input{width:54px;height:58px;text-align:center;font:700 24px var(--body);border:2px solid var(--line);border-radius:12px;background:var(--bg);color:var(--ink)}
.dnaq .err{color:var(--red);font-weight:600;min-height:20px}.dnaq .nv{display:flex;justify-content:space-between;gap:8px;margin-top:8px}`;
  let OWN = null, TOK = null, A = {}, I = 0, box = null, card = null;
  const thuppan = '../thuppan/thuppan.png';
  function mount() {
    if (!document.getElementById('dnacss')) { const st = document.createElement('style'); st.id = 'dnacss'; st.textContent = css; document.head.appendChild(st); }
    const app = $('app'), tb = app.querySelector('.teambar');
    card = $('dnaCard') || document.createElement('div'); card.id = 'dnaCard'; card.className = 'dna';
    box = $('dnaBox') || document.createElement('div'); box.id = 'dnaBox'; box.className = 'dnaq'; box.hidden = true;
    tb.after(card); card.after(box);
  }
  function cardView(done) {
    const open = Date.now() < END;
    card.innerHTML = `<img src="${thuppan}" alt="" onerror="this.remove()"><div class="tx"><b class="h">🧬 Thuppan's Cricket DNA</b><span>${done ? '✓ Thank you! Your Cricket DNA is in. You can change it till Fri, 11 Dec, 6 PM.' : 'Owners\' edition · a 2-minute fun quiz for the KNPL-7 Souvenir. Open till Fri, 11 Dec, 6 PM.'}</span><div class="ml small" style="color:var(--muted)">${done ? 'നന്ദി! വെള്ളി വൈകിട്ട് 6 വരെ മാറ്റാം.' : 'Owners-നുള്ള 2 മിനിറ്റ് fun quiz – KNPL-7 Souvenir-ന്.'}</div></div>${open ? `<button class="btn or" type="button" id="dnaGo">${done ? 'Edit' : 'Start ▶'}</button>` : ''}`;
    if ($('dnaGo')) $('dnaGo').onclick = begin;
  }
  async function check() {
    const t = ss.get('knplDnaTok') || ss.get('knplPassTok'); if (!t) return null;
    try { const m = await api({ fn: 'me', token: t }); if (m.me && m.me.id === OWN) { TOK = t; return t; } } catch (e) {}
    return null;
  }
  async function begin() {
    box.hidden = false; box.innerHTML = '<p class="muted">Loading…</p>'; box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (!(await check())) return pin();
    load();
  }
  function pin() {
    box.innerHTML = `<h3>Quick check – is it you?</h3><div class="ml2">Enter the last 4 digits of your registered mobile number.</div><div class="pin">${[0, 1, 2, 3].map((i) => `<input inputmode="numeric" maxlength="1" id="dp${i}" autocomplete="one-time-code">`).join('')}</div><div class="err" id="dpe"></div><div class="nv"><button class="btn ghost" type="button" id="dpx">Later</button><button class="btn or" type="button" id="dpg">Continue</button></div>`;
    const ins = [0, 1, 2, 3].map((i) => $('dp' + i)); ins[0].focus();
    ins.forEach((el, i) => { el.oninput = () => { el.value = el.value.replace(/\D/g, '').slice(-1); if (el.value && i < 3) ins[i + 1].focus(); if (ins.every((x) => x.value)) go(); }; el.onkeydown = (e) => { if (e.key === 'Backspace' && !el.value && i) ins[i - 1].focus(); }; });
    let busy = false;
    async function go() { if (busy) return; busy = true; $('dpe').textContent = '';
      try { const r = await api({ fn: 'login', id: OWN, pin: ins.map((x) => x.value).join('') }); TOK = r.token; ss.set('knplDnaTok', TOK); load(); }
      catch (e) { $('dpe').textContent = e.message; ins.forEach((x) => (x.value = '')); ins[0].focus(); } busy = false; }
    $('dpg').onclick = go; $('dpx').onclick = () => { box.hidden = true; };
  }
  async function load() {
    try { const r = await api({ fn: 'dnaGet', token: TOK }); A = Object.assign({}, r.a || {}); I = 0; step(); }
    catch (e) { box.innerHTML = `<p class="err">${esc(e.message)}</p>`; }
  }
  function step() {
    const q = Q[I], last = I === Q.length - 1;
    let h = `<div class="bar"><i style="width:${Math.round(((I + 1) / Q.length) * 100)}%"></i></div><div class="small muted">Question ${I + 1} of ${Q.length}</div><h3>${esc(q.t)}</h3><div class="ml2">${esc(q.ml)}${q.sub ? '<br>' + esc(q.sub) : ''}</div>`;
    q.f.forEach((f) => {
      if (f.lb) h += `<div class="lb">${esc(f.lb)}</div>`;
      if (f.stars) h += `<div class="stars" data-k="${f.k}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-n="${n}" class="${+A[f.k] >= n ? 'on' : ''}" aria-label="${n} stars">★</button>`).join('')}</div>`;
      if (f.chips) { const cur = String(A[f.k] || ''), sel = f.multi ? cur.split(', ') : [cur]; h += `<div class="chips" data-k="${f.k}" data-m="${f.multi ? 1 : ''}">${f.chips.map((c) => `<button type="button" class="${sel.includes(c) ? 'on' : ''}">${esc(c)}</button>`).join('')}</div>`; }
      if (f.ph) h += f.area ? `<textarea data-k="${f.k}" placeholder="${esc(f.ph)}">${esc(A[f.k] || '')}</textarea>` : `<input class="t" data-k="${f.k}" placeholder="${esc(f.ph)}" value="${esc(A[f.k] || '')}">`;
    });
    h += `<div class="err" id="dqe"></div><div class="nv"><button class="btn ghost" type="button" id="dqb">${I ? '← Back' : 'Later'}</button><button class="btn or" type="button" id="dqn">${last ? 'Submit ✓' : 'Next →'}</button></div><div class="small muted" style="margin-top:6px">Type in English or Malayalam – whatever is easy.</div>`;
    box.innerHTML = h;
    box.querySelectorAll('.chips').forEach((c) => c.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const k = c.dataset.k;
      if (c.dataset.m) { b.classList.toggle('on'); A[k] = [...c.querySelectorAll('button.on')].map((x) => x.textContent).join(', '); }
      else { c.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); A[k] = b.textContent; const inp = box.querySelector(`[data-k="${k}"]:not(.chips)`); if (inp) inp.value = A[k]; } });
    box.querySelectorAll('.stars').forEach((c) => c.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; A[c.dataset.k] = b.dataset.n; c.querySelectorAll('button').forEach((x) => x.classList.toggle('on', +x.dataset.n <= +b.dataset.n)); });
    box.querySelectorAll('input.t,textarea').forEach((el) => el.oninput = () => { A[el.dataset.k] = el.value; const c = box.querySelector(`.chips[data-k="${el.dataset.k}"]`); if (c) c.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.textContent === el.value)); });
    const f1 = box.querySelector('input.t,textarea'); if (f1 && !f1.value && window.innerWidth > 700) f1.focus();
    $('dqb').onclick = () => { if (I) { I--; step(); } else box.hidden = true; };
    $('dqn').onclick = async () => {
      const miss = q.f.find((f) => f.req && !String(A[f.k] || '').trim()); if (miss) { $('dqe').textContent = 'Please fill this one – it\'s the heart of your DNA 🙂'; return; }
      if (!last) { I++; step(); box.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      $('dqn').disabled = true;
      try { const r = await api({ fn: 'dnaSave', token: TOK, a: A }); A = r.a; done(); }
      catch (e) { $('dqe').textContent = e.message; $('dqn').disabled = false; if (/marked \*/.test(e.message)) { I = Q.findIndex((x) => x.f.some((f) => f.req && !String(A[f.k] || '').trim())); step(); } }
    };
  }
  function done() {
    box.innerHTML = `<div style="text-align:center"><img src="${thuppan}" alt="" style="width:110px" onerror="this.remove()"><h3>🧬 Your Cricket DNA is in!</h3><div class="ml2">നന്ദി! Thuppan ഇത് ശ്രദ്ധയോടെ സൂക്ഷിക്കും 😄<br>See you at the KNPL-7 Mega Auction on Sat, 12 Dec.</div><button class="btn ghost" type="button" id="dqc">Close</button></div>`;
    $('dqc').onclick = () => { box.hidden = true; }; cardView(true);
  }
  window.dnaInit = async function (r) {
    try {
      OWN = 'KNPL7-' + String(r.ownerId || '').replace(/\D/g, '').slice(-4).padStart(4, '0'); mount(); cardView(false);
      if (await check()) { try { const g = await api({ fn: 'dnaGet', token: TOK }); if (g.a) cardView(true); } catch (e) {} }
    } catch (e) {}
  };
})();
