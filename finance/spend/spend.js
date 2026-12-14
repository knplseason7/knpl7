/* KNPL-7 Spending Ledger – public, no-login page (name + mobile). Talks to the Finance Worker at /spend. */
(function () {
  'use strict';
  var API = ((window.FIN_CONFIG || {}).API_URL || '').replace(/\/$/, '') + '/spend';
  var app = document.getElementById('app'), S = { tok: null, me: null, heads: [], tab: 'add', entry: null, ml: false, flt: 'all', entries: [] };
  var LS = 'knpl7_spend_me', ST = 'knpl7_spend_tok';
  var MODES = [['UPI', 'UPI / GPay'], ['BANK', 'Bank transfer'], ['CARD', 'Card'], ['CASH', 'Cash']];
  var STAT = { REGISTERED: 'Registered', QUERY: 'Reply needed', READY: 'Verified', TOKEN_RAISED: 'Claim raised', CLOSED: 'Closed', VOID: 'Cancelled' };
  var ML = {
    'Your name': 'നിങ്ങളുടെ പേര്', 'Mobile number': 'മൊബൈൽ നമ്പർ', 'Continue': 'തുടരുക', 'Add spending': 'ചെലവ് ചേർക്കുക', 'My entries': 'എന്റെ എൻട്രികൾ', 'How it works': 'എങ്ങനെ?',
    'Amount paid (₹)': 'നൽകിയ തുക (₹)', 'Date paid': 'പണം നൽകിയ തീയതി', 'How did you pay?': 'എങ്ങനെ പണം നൽകി?', 'What is it for? (Head)': 'എന്തിനു വേണ്ടി? (ഹെഡ്)', 'Payment receipt': 'പേയ്മെന്റ് രസീത്',
    'Save': 'സേവ് ചെയ്യുക', 'Not me': 'ഞാനല്ല', 'You paid': 'നിങ്ങൾ നൽകിയത്', 'Proofs': 'തെളിവുകൾ'
  };
  function t(s) { return S.ml && ML[s] ? ML[s] : s; }
  function h(tag, a) {
    var e = document.createElement(tag), kids = [].slice.call(arguments, 2);
    if (a) Object.keys(a).forEach(function (k) {
      var v = a[k]; if (v == null || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else if (k === 'checked' || k === 'disabled' || k === 'selected') e[k] = !!v;
      else e.setAttribute(k, v === true ? '' : v);
    });
    (function add(l) { l.forEach(function (c) { if (c == null || c === false) return; if (Array.isArray(c)) add(c); else e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }); })(kids);
    return e;
  }
  function inr(n) { return '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 }); }
  function dmy(d) { var p = String(d || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '-' + p[1] + '-' + p[0] : d || ''; }
  function post(body) {
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .catch(function () { throw new Error('No internet connection. Your details are still on this screen – please try again.'); })
      .then(function (j) { if (!j.ok) { var e = new Error(j.error || 'Something went wrong.'); e.code = j.code; throw e; } return j.result; });
  }
  function call(fn, extra) { return post(Object.assign({ fn: fn, token: S.tok }, extra || {})); }
  function note(kind, msg) { return h('div', { class: 'note ' + kind, role: kind === 'err' ? 'alert' : 'status' }, msg); }
  function busy(btn, on, label) { btn.disabled = !!on; if (label) btn.textContent = label; }

  /* ---------- images: shrink photos before upload ---------- */
  function toFile(file, maxSide) {
    return new Promise(function (res, rej) {
      if (file.type === 'application/pdf') {
        if (file.size > 4.2 * 1024 * 1024) return rej(new Error('"' + file.name + '" is too large. Please use a PDF under 4 MB or a photo.'));
        var fr = new FileReader(); fr.onload = function () { res({ name: file.name, mime: file.type, data: String(fr.result).split(',')[1], blob: file }); }; fr.onerror = function () { rej(new Error('Could not read the file.')); }; return fr.readAsDataURL(file);
      }
      if (!/^image\//.test(file.type)) return rej(new Error('Please attach a photo/screenshot or a PDF.'));
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var sc = Math.min(1, maxSide / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        var d = c.toDataURL('image/jpeg', 0.82); URL.revokeObjectURL(url);
        res({ name: (file.name || 'photo').replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', data: d.split(',')[1], blob: file });
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('That picture could not be opened. Please try a screenshot or JPG.')); };
      img.src = url;
    });
  }
  /* a file box: shows thumbnails, returns {el, files()} */
  function fileBox(icon, title, hint, max, cb) {
    var list = [], thumbs = h('div', { class: 'thumbs' }), err = h('div'), input = h('input', { type: 'file', accept: 'image/*,application/pdf', multiple: true, hidden: true });
    function draw() {
      thumbs.replaceChildren.apply(thumbs, list.map(function (f, i) {
        var inner = f.mime === 'application/pdf' ? h('span', null, 'PDF') : h('img', { src: 'data:' + f.mime + ';base64,' + f.data, alt: '' });
        return h('div', { class: 'th' }, inner, h('button', { type: 'button', 'aria-label': 'Remove', onclick: function () { list.splice(i, 1); draw(); cb && cb(list); } }, '×'));
      }));
      if (cb) cb(list);
    }
    input.addEventListener('change', function () {
      err.replaceChildren(); var picked = [].slice.call(input.files); input.value = '';
      if (list.length + picked.length > max) { err.appendChild(note('err', 'You can add up to ' + max + ' files here.')); picked = picked.slice(0, max - list.length); }
      picked.reduce(function (p, f) { return p.then(function () { return toFile(f, 1600).then(function (r) { list.push(r); draw(); }); }).catch(function (e) { err.appendChild(note('err', e.message)); }); }, Promise.resolve());
    });
    var btn = h('button', { type: 'button', class: 'drop', onclick: function () { input.click(); } }, h('span', { class: 'ic' }, icon), h('span', null, h('b', null, title), h('span', { class: 'muted small' }, hint)));
    return { el: h('div', null, btn, input, thumbs, err), files: function () { return list.slice(); }, reset: function () { list = []; draw(); } };
  }

  /* ---------- shell: header chip + tabs ---------- */
  var TABS = [['add', '＋', 'Add spending'], ['list', '📋', 'My entries'], ['how', 'ℹ️', 'How it works']];
  function shell() {
    var on = !!S.tok;
    document.getElementById('who').hidden = !on; document.getElementById('tabs').hidden = !on; document.body.classList.toggle('nonav', !on);
    if (!on) return;
    document.getElementById('whoName').textContent = S.me.name;
    var q = S.entries.filter(function (e) { return e.status === 'QUERY'; }).length, nav = document.getElementById('tabs');
    nav.replaceChildren.apply(nav, TABS.map(function (x) {
      return h('button', { type: 'button', role: 'tab', 'aria-selected': S.tab === x[0] ? 'true' : 'false', onclick: function () { S.tab = x[0]; S.edit = null; S.entry = null; S.done = null; render(); } },
        h('span', { class: 'ic' }, x[1]), t(x[2]), x[0] === 'list' && q ? h('span', { class: 'bdg' }, q) : null);
    }));
  }
  document.getElementById('switch').onclick = function () { logout(); };

  /* ---------- how it works ---------- */
  function howBlock() {
    return h('div', { class: 'card' }, h('h3', null, 'How it works'),
      h('div', { class: 'how' },
        h('div', { class: 's' }, h('div', { class: 'big' }, '1️⃣ 💸'), h('b', null, 'You pay & note it'), h('span', { class: 'small muted' }, 'Paid something for KNPL from your pocket? Add the amount and the payment screenshot here – takes one minute.')),
        h('div', { class: 's' }, h('div', { class: 'big' }, '2️⃣ 🔎'), h('b', null, 'Committee checks'), h('span', { class: 'small muted' }, 'They may ask for the bill or a detail. You will see the question under “My entries”.')),
        h('div', { class: 's' }, h('div', { class: 'big' }, '3️⃣ ✅'), h('b', null, 'Claim is raised'), h('span', { class: 'small muted' }, 'An expense token is created in your name and KNPL reimburses you. Nothing gets forgotten.'))),
      h('div', { class: 'note info' }, 'No password. Just use the same name and mobile number every time. Bill not available yet? Save now, add the bill later.'));
  }
  function howView() { return h('div', null, howBlock(),
    h('div', { class: 'card' }, h('h3', null, 'Good to know'),
      h('ul', { class: 'small', style: 'margin:0;padding-left:20px;line-height:1.8' }, h('li', null, 'Paid by UPI / bank / card → attach the payment screenshot. Paid in cash → pick Cash.'), h('li', null, 'Not sure which head? Choose UNKNOWN and tell us who asked you to pay and why.'),
        h('li', null, 'WhatsApp screenshots and handwritten bills are welcome as extra proof.'), h('li', null, 'Entered something twice? Cancel it from “My entries”.'))),
    h('button', { class: 'btn', type: 'button', onclick: function () { S.tab = 'add'; render(); } }, '＋ Add spending')); }

  /* ---------- login ---------- */
  function loginView() {
    var saved = {}; try { saved = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) {}
    var name = h('input', { type: 'text', autocomplete: 'name', value: saved.name || '', placeholder: 'e.g. Krishnadas M N' });
    var mob = h('input', { type: 'tel', inputmode: 'numeric', maxlength: 10, autocomplete: 'tel-national', value: saved.mobile || '', placeholder: '10-digit mobile' });
    var msg = h('div'), go = h('button', { class: 'btn', type: 'button' }, t('Continue') + ' →');
    function submit() {
      msg.replaceChildren(); busy(go, true, 'Please wait…');
      post({ fn: 'login', name: name.value, mobile: mob.value }).then(function (r) {
        S.tok = r.token; S.me = { name: r.name, mobile: r.mobile }; S.heads = r.heads; S.entries = r.entries; S.today = r.today;
        try { localStorage.setItem(LS, JSON.stringify(S.me)); sessionStorage.setItem(ST, r.token); } catch (e) {}
        S.tab = r.entries.some(function (e) { return e.status === 'QUERY'; }) ? 'list' : 'add'; render();
      }).catch(function (e) { msg.appendChild(note('err', e.message)); busy(go, false, t('Continue') + ' →'); });
    }
    go.onclick = submit; [name, mob].forEach(function (i) { i.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); }); });
    return h('div', { class: 'login' },
      h('div', { class: 'card' }, h('h2', null, 'Paid something for KNPL?'), h('p', { class: 'muted', style: 'margin:0 0 14px' }, 'Note it here so it is never forgotten. No password.'),
        h('label', { class: 'f' }, t('Your name')), name, h('label', { class: 'f' }, t('Mobile number')), mob, msg, h('div', { style: 'margin-top:16px' }, go)),
      howBlock());
  }
  function logout() { S.tok = null; S.me = null; S.entries = []; try { sessionStorage.removeItem(ST); } catch (e) {} S.tab = 'add'; render(); }

  /* ---------- add / update ---------- */
  function addView() {
    var editing = S.edit ? S.entries.filter(function (x) { return x.id === S.edit; })[0] : null;
    if (S.done) return doneView();
    var v = editing || { date: S.today || new Date().toISOString().slice(0, 10), head: '', mode: '' };
    var msg = h('div'), mode = v.mode || '';
    var amount = h('input', { type: 'number', inputmode: 'decimal', min: 0, step: '0.01', class: 'amt', value: v.amount || '', placeholder: '0' });
    var date = h('input', { type: 'date', value: v.date, max: S.today || '' });
    var modeBox = h('div', { class: 'chips' }), recReq = h('span', { class: 'req' }, ' *');
    var head = h('select', null, h('option', { value: '' }, 'Choose…'), S.heads.map(function (x) { return h('option', { value: x.code, selected: v.head === x.code }, x.name); }), h('option', { value: 'UNKNOWN', selected: v.head === 'UNKNOWN' }, 'UNKNOWN – I am not sure'));
    var who = h('input', { type: 'text', value: v.informedBy || '', placeholder: 'Name of the person who told you' });
    var purpose = h('textarea', { placeholder: 'e.g. Ground roller hire for practice' }, v.purpose || '');
    var unk = h('div', { hidden: true, class: 'unk' }, h('label', { class: 'f' }, 'Who asked you to pay?'), who, h('label', { class: 'f' }, 'What was it for?'), purpose, note('info', 'No problem – the committee will assign the right head.'));
    var paidTo = h('input', { type: 'text', value: v.paidTo || '', placeholder: 'Shop / supplier / person paid' });
    var noteF = h('textarea', { placeholder: 'Anything useful – what it is for, who will reimburse, etc.' }, v.note || '');
    var billAmt = h('input', { type: 'number', inputmode: 'decimal', step: '0.01', value: v.billAmount || '', placeholder: 'Bill / quote amount (optional)' }), ocrMsg = h('div');
    var chkEl = h('ul', { class: 'chk' }), save = h('button', { class: 'btn', type: 'button' });
    var rec = fileBox('🧾', 'Payment receipt', 'GPay / PhonePe / bank screenshot', 3, update);
    var bill = fileBox('📄', 'Supplier quote or bill', 'Photo or PDF – add now or later', 4, function (list) {
      update();
      if (!list.length || !window.KNPLOCR || billAmt.value) return;
      var f = list[list.length - 1]; if (f.mime === 'application/pdf' || f._ocr) return; f._ocr = 1;
      ocrMsg.replaceChildren(note('info', 'Reading the amount from the bill…'));
      fetch('data:' + f.mime + ';base64,' + f.data).then(function (r) { return r.blob(); }).then(function (b) { return window.KNPLOCR.read(new File([b], f.name, { type: f.mime })); }).then(function (r) {
        ocrMsg.replaceChildren(); if (r && r.ok && r.amount && !billAmt.value) { billAmt.value = r.amount; ocrMsg.appendChild(note('ok', 'Read ' + inr(r.amount) + ' from the bill – please check it.')); }
      }).catch(function () { ocrMsg.replaceChildren(); });
    });
    var other = fileBox('💬', 'WhatsApp screenshot / handwritten bill', 'Anything that explains what was needed', 6, update);
    function drawModes() { modeBox.replaceChildren.apply(modeBox, MODES.map(function (m) { return h('button', { type: 'button', class: 'chip' + (mode === m[0] ? ' on' : ''), onclick: function () { mode = m[0]; drawModes(); update(); } }, m[1]); })); }
    function update() {
      unk.hidden = head.value !== 'UNKNOWN';
      var hasRec = rec.files().length > 0 || (editing && (editing.files || []).some(function (f) { return f.k === 'receipt'; }));
      var needRec = mode && mode !== 'CASH';
      var items = [[Number(amount.value) > 0, 'Amount'], [!!mode, 'How you paid'], [head.value && (head.value !== 'UNKNOWN' || (who.value.trim().length > 1 && purpose.value.trim().length > 3)), head.value === 'UNKNOWN' ? 'Who asked & purpose' : 'Head'],
        [mode === 'CASH' ? true : hasRec, mode === 'CASH' ? 'Receipt – not needed for cash' : 'Payment receipt']];
      chkEl.replaceChildren.apply(chkEl, items.map(function (x) { return h('li', { class: x[0] ? 'ok' : '' }, h('i', null, x[0] ? '✓' : '○'), x[1]); }));
      save.textContent = (editing ? 'Save changes' : 'Save spending') + (Number(amount.value) > 0 ? ' · ' + inr(amount.value) : '');
      recReq.hidden = !needRec;
    }
    [amount, date, head, who, purpose].forEach(function (i) { i.addEventListener('input', update); i.addEventListener('change', update); });
    function send(force) {
      msg.replaceChildren(); busy(save, true, 'Saving…');
      var entry = { date: date.value, amount: amount.value, mode: mode, head: head.value, paidTo: paidTo.value, note: noteF.value, informedBy: who.value, purpose: purpose.value, billAmount: billAmt.value };
      var strip = function (l) { return l.map(function (f) { return { name: f.name, mime: f.mime, data: f.data }; }); };
      var files = { receipt: strip(rec.files()), bill: strip(bill.files()), other: strip(other.files()) };
      var p = editing ? call('update', { id: editing.id, entry: entry, files: files }) : call('add', { entry: entry, files: files, force: !!force });
      p.then(function (r) {
        if (r.duplicate) {
          busy(save, false); update();
          msg.appendChild(note('warn', 'You already have ' + inr(r.duplicate.amount) + ' on ' + dmy(r.duplicate.date) + ' (' + r.duplicate.id + '). Is this a different payment?'));
          msg.appendChild(h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn sm', type: 'button', onclick: function () { send(true); } }, 'Yes, add it too'), h('button', { class: 'btn ghost sm', type: 'button', onclick: function () { S.tab = 'list'; render(); } }, 'No, cancel')));
          return;
        }
        S.done = { entry: r.entry, failed: r.failedFiles || [], edited: !!editing }; return refresh().then(function () { render(); });
      }).catch(function (e) {
        if (e.code === 'SESSION') { logout(); return; }
        busy(save, false); update(); msg.appendChild(note('err', e.message)); msg.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
    }
    save.onclick = function () { send(false); };
    drawModes(); update();
    var left = h('div', null,
      h('div', { class: 'card' }, h('div', { class: 'stp' }, h('span', { class: 'n' }, '1'), h('h3', null, 'What did you pay?')),
        h('div', { class: 'grid2' }, h('div', null, h('label', { class: 'f' }, t('Amount paid (₹)')), amount), h('div', null, h('label', { class: 'f' }, t('Date paid')), date)),
        h('label', { class: 'f' }, t('How did you pay?')), modeBox,
        h('label', { class: 'f' }, t('What is it for? (Head)')), head, unk,
        h('label', { class: 'f' }, h('span', null, 'Paid to '), h('span', { class: 'opt' }, '(optional)')), paidTo));
    var right = h('div', { class: 'aside' },
      h('div', { class: 'card' }, h('div', { class: 'stp' }, h('span', { class: 'n' }, '2'), h('h3', null, 'Add proofs')),
        h('div', { style: 'margin-bottom:10px' }, rec.el), h('div', { style: 'margin-bottom:10px' }, bill.el),
        h('label', { class: 'f', style: 'margin-top:4px' }, h('span', null, 'Bill amount '), h('span', { class: 'opt' }, '(auto-read from the bill)')), billAmt, ocrMsg,
        h('div', { style: 'margin-top:12px' }, other.el),
        h('label', { class: 'f' }, h('span', null, 'Note '), h('span', { class: 'opt' }, '(optional)')), noteF),
      h('div', { class: 'card' }, h('div', { class: 'stp' }, h('span', { class: 'n' }, '3'), h('h3', null, 'Save')), chkEl, msg, h('div', { style: 'height:12px' }), save,
        h('div', { class: 'small muted', style: 'margin-top:8px' }, 'Missing something? You can still save and add it later from “My entries”.')));
    return h('div', null,
      editing ? h('div', { class: 'row sb', style: 'margin-bottom:10px' }, h('h2', { style: 'margin:0' }, 'Update ' + editing.id), h('button', { class: 'btn ghost sm', type: 'button', onclick: function () { S.edit = null; S.tab = 'list'; render(); } }, '← Back')) : null,
      h('div', { class: 'split add' }, left, right));
  }
  function refresh() { return call('me').then(function (r) { S.entries = r.entries; S.heads = r.heads; S.today = r.today; }); }

  function doneView() {
    var d = S.done, e = d.entry;
    return h('div', { style: 'max-width:560px;margin:0 auto' }, h('div', { class: 'card' }, h('h2', null, '✅ ' + (d.edited ? 'Updated' : 'Saved') + ' – ' + e.id),
      h('p', { style: 'margin:0 0 8px' }, h('b', null, inr(e.amount)), ' · ' + dmy(e.date) + ' · ' + e.headName),
      d.failed.length ? note('warn', 'Entry saved, but these files did not upload: ' + d.failed.join(', ') + '. Open it in “My entries” and add them again.') : null,
      note('info', e.head === 'UNKNOWN' ? 'The committee will assign the head from your note and raise your claim.' : 'The committee will check it and raise your claim. If they need anything, you will see it under “My entries”.'),
      h('div', { style: 'height:14px' }), h('button', { class: 'btn', type: 'button', onclick: function () { S.done = null; S.edit = null; render(); } }, '＋ Add another spending'),
      h('div', { style: 'height:8px' }), h('button', { class: 'btn ghost', type: 'button', onclick: function () { S.done = null; S.tab = 'list'; S.entry = e.id; render(); } }, 'View my entries')));
  }

  /* ---------- my entries (list + detail side by side on laptop) ---------- */
  function flowOf(e) {
    var steps = [['Registered', 'REGISTERED'], ['Checked', 'READY'], ['Claim raised', 'TOKEN_RAISED'], ['Closed', 'CLOSED']], idx = { REGISTERED: 0, QUERY: 0, READY: 1, TOKEN_RAISED: 2, CLOSED: 3 }[e.status];
    return h('div', { class: 'flow' }, steps.map(function (s, i) { return h('div', { class: (i <= idx ? 'on' : '') + (i === idx ? ' cur' : '') }, s[0]); }));
  }
  function listView() {
    var es = S.entries, f = S.flt, wide = window.matchMedia('(min-width:900px)').matches;
    if (!S.entry && wide && es.length) S.entry = (es.filter(function (e) { return e.status === 'QUERY'; })[0] || es[0]).id;
    var open = es.filter(function (e) { return e.status !== 'VOID'; }), total = open.reduce(function (s, e) { return s + e.amount; }, 0);
    var groups = { all: es, reply: es.filter(function (e) { return e.status === 'QUERY'; }), wait: es.filter(function (e) { return e.status === 'REGISTERED' || e.status === 'READY'; }), done: es.filter(function (e) { return e.status === 'TOKEN_RAISED' || e.status === 'CLOSED'; }) };
    var chips = h('div', { class: 'chips', style: 'margin-bottom:12px' }, [['all', 'All'], ['reply', 'Reply needed'], ['wait', 'With committee'], ['done', 'Claim raised']].map(function (c) {
      return h('button', { type: 'button', class: 'chip sm' + (f === c[0] ? ' on' : ''), onclick: function () { S.flt = c[0]; render(); } }, c[1] + ' (' + groups[c[0]].length + ')'); }));
    var rows = groups[f].map(function (e) {
      return h('button', { class: 'ent' + (S.entry === e.id ? ' on' : ''), type: 'button', onclick: function () { S.entry = e.id; render(); } },
        h('div', { class: 'row sb' }, h('span', { class: 't' }, inr(e.amount)), h('span', { class: 'pill s-' + e.status }, STAT[e.status] || e.status)),
        h('div', { class: 'small' }, e.id + ' · ' + dmy(e.date) + ' · ' + (e.headName || '')), e.paidTo ? h('div', { class: 'muted small' }, 'To: ' + e.paidTo) : null,
        e.status === 'QUERY' && e.query ? h('div', { class: 'small', style: 'color:var(--amber);margin-top:4px' }, '❓ ' + e.query) : null); });
    var listCol = h('div', null, h('div', { class: 'tot' }, h('div', { class: 'muted small' }, t('You paid') + ' (' + open.length + ' ' + (open.length === 1 ? 'entry' : 'entries') + ')'), h('b', null, inr(total))), chips,
      rows.length ? rows : h('div', { class: 'card muted' }, es.length ? 'Nothing in this group.' : 'No entries yet. Use “Add spending” when you pay for KNPL.'));
    var sel = es.filter(function (e) { return e.id === S.entry; })[0];
    if (!wide && sel) return detailView(sel, true);
    return h('div', { class: 'split list' }, listCol, wide ? h('div', { class: 'aside' }, sel ? detailView(sel, false) : h('div', { class: 'card muted' }, 'Select an entry to see its details.')) : null);
  }
  function detailView(e, back) {
    var live = e.status === 'REGISTERED' || e.status === 'QUERY' || e.status === 'READY', msg = h('div'), voidBox = h('div');
    var kv = [['Amount', inr(e.amount)], ['Date', dmy(e.date)], ['Paid by', (MODES.filter(function (m) { return m[0] === e.mode; })[0] || [0, e.mode])[1]], ['Head', e.headName], e.paidTo ? ['Paid to', e.paidTo] : null, e.informedBy ? ['Asked by', e.informedBy] : null,
      e.purpose ? ['Purpose', e.purpose] : null, e.note ? ['Note', e.note] : null, e.billAmount ? ['Bill amount', inr(e.billAmount)] : null, e.tokenRef ? ['Claim no.', e.tokenRef] : null,
      e.status === 'VOID' && e.voidReason ? ['Cancelled because', e.voidReason + (e.voidBy ? ' (committee)' : '')] : null].filter(Boolean);
    var files = (e.files || []).map(function (f) { return h('a', { class: 'fl', href: f.u, target: '_blank', rel: 'noopener' }, ({ receipt: '🧾 Receipt', bill: '📄 Bill / quote', other: '💬 Other' })[f.k] + ' – ' + f.n); });
    function askVoid() {
      var r = h('input', { type: 'text', placeholder: 'Reason, e.g. entered twice' }), go = h('button', { class: 'btn red sm', type: 'button' }, 'Cancel this entry');
      go.onclick = function () { busy(go, true); call('void', { id: e.id, reason: r.value }).then(refresh).then(function () { S.entry = null; render(); }).catch(function (x) { busy(go, false); msg.replaceChildren(note('err', x.message)); }); };
      voidBox.replaceChildren(h('div', { style: 'margin-top:10px' }, h('label', { class: 'f' }, 'Why cancel?'), r, h('div', { style: 'margin-top:10px' }, go)));
    }
    return h('div', null,
      back ? h('button', { class: 'btn ghost sm', type: 'button', style: 'margin-bottom:10px', onclick: function () { S.entry = null; render(); } }, '← All entries') : null,
      h('div', { class: 'card' }, h('div', { class: 'row sb' }, h('h2', { style: 'margin:0' }, e.id), h('span', { class: 'pill s-' + e.status }, STAT[e.status] || e.status)),
        e.status !== 'VOID' ? h('div', { style: 'margin:10px 0 4px' }, flowOf(e)) : null,
        e.status === 'QUERY' ? note('warn', 'Committee asks: ' + (e.query || '') + ' — please add the details or file using the button below.') : null,
        h('dl', { class: 'kv', style: 'margin-top:12px' }, kv.map(function (r) { return [h('dt', null, r[0]), h('dd', null, r[1])]; })),
        h('h4', { style: 'margin:14px 0 4px' }, t('Proofs')), files.length ? files : h('div', { class: 'muted small' }, 'No files yet.'), msg),
      live ? h('button', { class: 'btn', type: 'button', onclick: function () { S.edit = e.id; S.tab = 'add'; render(); } }, e.status === 'QUERY' ? '✍️ Reply – add details / file' : '＋ Add bill / file or edit') : (e.status === 'VOID' ? null : note('info', 'This entry can no longer be edited. Please contact the Finance team for changes.')),
      (e.status === 'REGISTERED' || e.status === 'QUERY') ? h('button', { class: 'btn ghost', style: 'margin-top:8px', type: 'button', onclick: askVoid }, 'Cancel this entry') : null, voidBox);
  }

  function render() {
    shell();
    var node = !S.tok ? loginView() : S.tab === 'add' ? addView() : S.tab === 'list' ? listView() : howView();
    app.replaceChildren(node); window.scrollTo(0, 0);
  }
  document.getElementById('lang').onclick = function () { S.ml = !S.ml; this.textContent = S.ml ? 'English' : 'മലയാളം'; render(); };
  window.addEventListener('resize', (function (tm) { return function () { clearTimeout(tm); tm = setTimeout(function () { if (S.tok && S.tab === 'list') render(); }, 250); }; })());

  /* ---------- start ---------- */
  function start() {
    var tok = null; try { tok = sessionStorage.getItem(ST); } catch (e) {}
    post({ fn: 'info' }).then(function (r) { S.heads = r.heads; S.today = r.today; }).catch(function () {}).then(function () {
      if (tok) { S.tok = tok; return call('me').then(function (r) { S.me = { name: r.name, mobile: r.mobile }; S.entries = r.entries; S.heads = r.heads; S.today = r.today; S.tab = r.entries.some(function (e) { return e.status === 'QUERY'; }) ? 'list' : 'add'; }).catch(function () { S.tok = null; }); }
    }).then(render);
  }
  if (!API || API === '/spend') app.replaceChildren(note('err', 'This page is not connected yet.')); else start();
})();
