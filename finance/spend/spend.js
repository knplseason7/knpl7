/* KNPL-7 Spending Ledger – public, no-login page (name + mobile). Talks to the Finance Worker at /spend. */
(function () {
  'use strict';
  var API = ((window.FIN_CONFIG || {}).API_URL || '').replace(/\/$/, '') + '/spend';
  var app = document.getElementById('app'), S = { tok: null, me: null, heads: [], view: 'home', entry: null, ml: false };
  var LS = 'knpl7_spend_me', ST = 'knpl7_spend_tok';
  var MODES = [['UPI', 'UPI / GPay'], ['BANK', 'Bank transfer'], ['CARD', 'Card'], ['CASH', 'Cash']];
  var STAT = { REGISTERED: 'Registered', QUERY: 'Committee has a question', READY: 'Ready for expense token', TOKEN_RAISED: 'Expense token raised', CLOSED: 'Closed', VOID: 'Cancelled' };
  var ML = {
    'Spending Ledger': 'ചെലവ് രജിസ്റ്റർ', 'Your name': 'നിങ്ങളുടെ പേര്', 'Mobile number': 'മൊബൈൽ നമ്പർ', 'Continue': 'തുടരുക',
    'Add a spending': 'ചെലവ് ചേർക്കുക', 'My entries': 'എന്റെ എൻട്രികൾ', 'Amount paid (₹)': 'നൽകിയ തുക (₹)', 'Date paid': 'പണം നൽകിയ തീയതി',
    'How did you pay?': 'എങ്ങനെ പണം നൽകി?', 'Head': 'ഹെഡ്', 'Payment receipt': 'പേയ്മെന്റ് രസീത്', 'Save spending': 'സേവ് ചെയ്യുക'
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

  /* ---------- screens ---------- */
  function setTitle(x) { document.getElementById('hTitle').textContent = x; }
  function loginView() {
    setTitle(t('Spending Ledger'));
    var saved = {}; try { saved = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) {}
    var name = h('input', { type: 'text', autocomplete: 'name', value: saved.name || '', placeholder: 'e.g. Krishnadas M N' });
    var mob = h('input', { type: 'tel', inputmode: 'numeric', maxlength: 10, autocomplete: 'tel-national', value: saved.mobile || '', placeholder: '10-digit mobile' });
    var msg = h('div'), go = h('button', { class: 'btn', type: 'button' }, t('Continue'));
    function submit() {
      msg.replaceChildren(); busy(go, true, 'Please wait…');
      post({ fn: 'login', name: name.value, mobile: mob.value }).then(function (r) {
        S.tok = r.token; S.me = { name: r.name, mobile: r.mobile }; S.heads = r.heads; S.entries = r.entries;
        try { localStorage.setItem(LS, JSON.stringify(S.me)); sessionStorage.setItem(ST, r.token); } catch (e) {}
        S.view = 'home'; render();
      }).catch(function (e) { msg.appendChild(note('err', e.message)); busy(go, false, t('Continue')); });
    }
    go.onclick = submit;
    return h('div', null,
      h('div', { class: 'card' }, h('h2', null, 'Paid something for KNPL? Note it here.'),
        h('p', { class: 'muted', style: 'margin:0' }, 'Takes one minute, no password. This makes sure no payment is forgotten – the committee will regularise it later.'),
        h('label', { class: 'f' }, t('Your name')), name, h('label', { class: 'f' }, t('Mobile number')), mob, msg, h('div', { style: 'margin-top:16px' }, go)),
      h('div', { class: 'card' }, h('h3', null, 'How it works'),
        h('div', { class: 'hl' }, h('span', { class: 'n' }, '1'), h('span', null, 'Enter your name and number (the same every time).')),
        h('div', { class: 'hl' }, h('span', { class: 'n' }, '2'), h('span', null, 'Add the amount, upload the payment screenshot (or choose Cash).')),
        h('div', { class: 'hl' }, h('span', { class: 'n' }, '3'), h('span', null, 'Bill or quote not yet received? Add it later from “My entries”.'))));
  }

  function homeView() {
    setTitle(t('Spending Ledger'));
    var es = S.entries || [], open = es.filter(function (e) { return e.status !== 'VOID'; });
    var total = open.reduce(function (s, e) { return s + e.amount; }, 0), q = es.filter(function (e) { return e.status === 'QUERY'; }).length;
    return h('div', null,
      h('div', { class: 'row sb', style: 'margin-bottom:10px' }, h('div', null, h('b', null, S.me.name), h('div', { class: 'muted small' }, S.me.mobile)),
        h('button', { class: 'btn ghost sm', type: 'button', onclick: logout }, 'Not me')),
      h('button', { class: 'btn', type: 'button', onclick: function () { S.view = 'add'; S.edit = null; render(); } }, '＋ ' + t('Add a spending')),
      h('div', { style: 'height:14px' }),
      q ? note('warn', 'The committee has asked a question on ' + q + ' ' + (q > 1 ? 'entries' : 'entry') + '. Please open it and reply.') : null,
      h('div', { class: 'tot' }, h('div', { class: 'muted small' }, 'You have registered'), h('b', null, inr(total)), h('span', { class: 'muted small' }, ' in ' + open.length + ' ' + (open.length === 1 ? 'entry' : 'entries'))),
      h('h3', null, t('My entries')),
      es.length ? es.map(entryRow) : h('p', { class: 'muted' }, 'Nothing yet. Tap “Add a spending” when you pay for KNPL.'));
  }
  function entryRow(e) {
    return h('button', { class: 'ent', type: 'button', onclick: function () { S.view = 'detail'; S.entry = e.id; render(); } },
      h('div', { class: 'row sb' }, h('span', { class: 't' }, inr(e.amount)), h('span', { class: 'pill s-' + e.status }, STAT[e.status] || e.status)),
      h('div', { class: 'small' }, e.id + ' · ' + dmy(e.date) + ' · ' + (e.headName || '')),
      e.paidTo ? h('div', { class: 'muted small' }, 'To: ' + e.paidTo) : null,
      e.status === 'QUERY' && e.query ? h('div', { class: 'small', style: 'color:var(--amber);margin-top:4px' }, '❓ ' + e.query) : null);
  }
  function logout() { S.tok = null; S.me = null; try { sessionStorage.removeItem(ST); } catch (e) {} S.view = 'login'; render(); }

  function addView() {
    var editing = S.edit ? (S.entries || []).filter(function (x) { return x.id === S.edit; })[0] : null;
    setTitle(editing ? 'Update ' + editing.id : t('Add a spending'));
    var v = editing || { date: S.today || new Date().toISOString().slice(0, 10), head: '', mode: '' };
    var msg = h('div');
    var amount = h('input', { type: 'number', inputmode: 'decimal', min: 0, step: '0.01', class: 'amt', value: v.amount || '', placeholder: '0' });
    var date = h('input', { type: 'date', value: v.date, max: S.today || '' });
    var mode = v.mode || '', modeBox = h('div', { class: 'chips' });
    var receiptNeeded = h('div');
    function drawModes() { modeBox.replaceChildren.apply(modeBox, MODES.map(function (m) { return h('button', { type: 'button', class: 'chip' + (mode === m[0] ? ' on' : ''), onclick: function () { mode = m[0]; drawModes(); hint(); } }, m[1]); })); }
    var head = h('select', null, h('option', { value: '' }, 'Choose…'), S.heads.map(function (x) { return h('option', { value: x.code, selected: v.head === x.code }, x.name); }), h('option', { value: 'UNKNOWN', selected: v.head === 'UNKNOWN' }, 'UNKNOWN – I am not sure'));
    var who = h('input', { type: 'text', value: v.informedBy || '', placeholder: 'Name of the person who told you' });
    var purpose = h('textarea', { placeholder: 'e.g. Ground roller hire for practice' }, v.purpose || '');
    var unk = h('div', { hidden: true }, h('label', { class: 'f' }, 'Who asked you to pay?'), who, h('label', { class: 'f' }, 'What was it for? (purpose)'), purpose, note('info', 'The committee will assign the right head later.'));
    head.onchange = function () { unk.hidden = head.value !== 'UNKNOWN'; }; unk.hidden = head.value !== 'UNKNOWN';
    var paidTo = h('input', { type: 'text', value: v.paidTo || '', placeholder: 'Shop / supplier / person paid' });
    var noteF = h('textarea', { placeholder: 'Anything useful – what it is for, who will reimburse, etc.' }, v.note || '');
    var billAmt = h('input', { type: 'number', inputmode: 'decimal', step: '0.01', value: v.billAmount || '', placeholder: 'Bill / quote amount (optional)' });
    var ocrMsg = h('div');
    var rec = fileBox('🧾', t('Payment receipt'), 'GPay / PhonePe / bank screenshot. Not needed for cash.', 3);
    var bill = fileBox('📄', 'Supplier quote or bill', 'Photo or PDF – add now or later.', 4, function (list) {
      if (!list.length || !window.KNPLOCR || billAmt.value) return;
      var f = list[list.length - 1]; if (f.mime === 'application/pdf' || f._ocr) return; f._ocr = 1;
      ocrMsg.replaceChildren(note('info', 'Reading the amount from the bill…'));
      fetch('data:' + f.mime + ';base64,' + f.data).then(function (r) { return r.blob(); }).then(function (b) { return window.KNPLOCR.read(new File([b], f.name, { type: f.mime })); }).then(function (r) {
        ocrMsg.replaceChildren(); if (r && r.ok && r.amount && !billAmt.value) { billAmt.value = r.amount; ocrMsg.appendChild(note('ok', 'Read ' + inr(r.amount) + ' from the bill – please check it.')); }
      }).catch(function () { ocrMsg.replaceChildren(); });
    });
    var other = fileBox('💬', 'WhatsApp screenshot / handwritten bill', 'Anything that explains what was needed.', 6);
    function hint() { receiptNeeded.replaceChildren(mode === 'CASH' ? note('info', 'Cash: a bill, a WhatsApp screenshot or a short note is enough.') : mode ? note('warn', 'Please attach the payment receipt below.') : ''); }
    drawModes(); hint();
    var save = h('button', { class: 'btn', type: 'button' }, editing ? 'Save changes' : t('Save spending'));
    function send(force) {
      msg.replaceChildren(); busy(save, true, 'Saving…');
      var entry = { date: date.value, amount: amount.value, mode: mode, head: head.value, paidTo: paidTo.value, note: noteF.value, informedBy: who.value, purpose: purpose.value, billAmount: billAmt.value };
      var strip = function (l) { return l.map(function (f) { return { name: f.name, mime: f.mime, data: f.data }; }); };
      var files = { receipt: strip(rec.files()), bill: strip(bill.files()), other: strip(other.files()) };
      var p = editing ? call('update', { id: editing.id, entry: entry, files: files }) : call('add', { entry: entry, files: files, force: !!force });
      p.then(function (r) {
        if (r.duplicate) {
          busy(save, false, t('Save spending'));
          msg.appendChild(note('warn', 'You already have ' + inr(r.duplicate.amount) + ' on ' + dmy(r.duplicate.date) + ' (' + r.duplicate.id + '). Is this a different payment?'));
          msg.appendChild(h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn sm', type: 'button', onclick: function () { send(true); } }, 'Yes, add it too'), h('button', { class: 'btn ghost sm', type: 'button', onclick: function () { S.view = 'home'; render(); } }, 'No, cancel')));
          return;
        }
        S.done = { entry: r.entry, failed: r.failedFiles || [], edited: !!editing }; return refresh().then(function () { S.view = 'done'; render(); });
      }).catch(function (e) {
        if (e.code === 'SESSION') { logout(); return; }
        busy(save, false, editing ? 'Save changes' : t('Save spending')); msg.appendChild(note('err', e.message));
        msg.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
    }
    save.onclick = function () { send(false); };
    return h('div', null,
      h('div', { class: 'card' },
        h('label', { class: 'f', style: 'margin-top:0' }, t('Amount paid (₹)')), amount,
        h('label', { class: 'f' }, t('Date paid')), date,
        h('label', { class: 'f' }, t('How did you pay?')), modeBox, receiptNeeded,
        h('label', { class: 'f' }, t('Head')), head, unk,
        h('label', { class: 'f' }, h('span', null, 'Paid to '), h('span', { class: 'opt' }, '(optional)')), paidTo),
      h('div', { class: 'card' }, h('h3', null, 'Proofs'),
        h('div', { style: 'margin-bottom:12px' }, rec.el), h('div', { style: 'margin-bottom:12px' }, bill.el),
        h('label', { class: 'f', style: 'margin-top:0' }, h('span', null, 'Bill / quote amount '), h('span', { class: 'opt' }, '(read from the bill if possible)')), billAmt, ocrMsg,
        h('div', { style: 'margin-top:12px' }, other.el),
        h('label', { class: 'f' }, h('span', null, 'Note '), h('span', { class: 'opt' }, '(optional)')), noteF),
      msg, h('div', { class: 'sticky' }, save, h('div', { style: 'height:8px' }), h('button', { class: 'btn ghost', type: 'button', onclick: function () { S.view = editing ? 'detail' : 'home'; render(); } }, 'Back')));
  }
  function refresh() { return call('me').then(function (r) { S.entries = r.entries; S.heads = r.heads; S.today = r.today; }); }

  function doneView() {
    setTitle('Saved'); var d = S.done, e = d.entry;
    return h('div', { class: 'card' }, h('h2', null, '✅ ' + (d.edited ? 'Updated' : 'Registered') + ' – ' + e.id),
      h('p', null, inr(e.amount) + ' · ' + dmy(e.date) + ' · ' + e.headName),
      d.failed.length ? note('warn', 'Your entry is saved, but these files did not upload: ' + d.failed.join(', ') + '. Open the entry and add them again.') : null,
      e.head === 'UNKNOWN' ? note('info', 'The committee will assign the head from your note.') : null,
      h('p', { class: 'muted small' }, 'Bill or quote not yet available? Open “My entries” and add it when you get it.'),
      h('div', { style: 'height:10px' }), h('button', { class: 'btn', type: 'button', onclick: function () { S.edit = null; S.view = 'add'; render(); } }, '＋ Add another'),
      h('div', { style: 'height:8px' }), h('button', { class: 'btn ghost', type: 'button', onclick: function () { S.view = 'home'; render(); } }, 'Done'));
  }

  function detailView() {
    var e = (S.entries || []).filter(function (x) { return x.id === S.entry; })[0]; if (!e) { S.view = 'home'; return homeView(); }
    setTitle(e.id);
    var live = e.status === 'REGISTERED' || e.status === 'QUERY' || e.status === 'READY', msg = h('div');
    var kv = [['Amount', inr(e.amount)], ['Date', dmy(e.date)], ['Paid by', MODES.filter(function (m) { return m[0] === e.mode; }).map(function (m) { return m[1]; })[0] || e.mode], ['Head', e.headName],
      e.paidTo ? ['Paid to', e.paidTo] : null, e.informedBy ? ['Asked by', e.informedBy] : null, e.purpose ? ['Purpose', e.purpose] : null, e.note ? ['Note', e.note] : null,
      e.billAmount ? ['Bill amount', inr(e.billAmount)] : null, e.tokenRef ? ['Expense token', e.tokenRef] : null, e.status === 'VOID' && e.voidReason ? ['Cancelled because', e.voidReason + (e.voidBy ? ' (by the committee)' : '')] : null].filter(Boolean);
    var files = (e.files || []).map(function (f) { return h('a', { href: f.u, target: '_blank', rel: 'noopener', style: 'display:block;margin:3px 0' }, ({ receipt: '🧾 Receipt', bill: '📄 Bill/quote', other: '💬 Other' })[f.k] + ' – ' + f.n); });
    var reply = null;
    if (e.status === 'QUERY') reply = note('warn', 'Committee asks: ' + (e.query || '') + ' — Please add the details or the file below.');
    var voidBox = h('div');
    function askVoid() {
      var r = h('input', { type: 'text', placeholder: 'Reason, e.g. entered twice' }), go = h('button', { class: 'btn red sm', type: 'button' }, 'Cancel this entry');
      go.onclick = function () { busy(go, true); call('void', { id: e.id, reason: r.value }).then(refresh).then(function () { S.view = 'home'; render(); }).catch(function (x) { busy(go, false); msg.replaceChildren(note('err', x.message)); }); };
      voidBox.replaceChildren(h('div', { class: 'card' }, h('label', { class: 'f', style: 'margin-top:0' }, 'Why cancel?'), r, h('div', { style: 'margin-top:10px' }, go)));
    }
    return h('div', null,
      h('div', { class: 'card' }, h('div', { class: 'row sb' }, h('span', { class: 'pill s-' + e.status }, STAT[e.status] || e.status), h('span', { class: 'muted small' }, 'Added ' + String(e.createdAt || '').slice(0, 10))),
        reply, h('dl', { class: 'kv', style: 'margin-top:10px' }, kv.map(function (r) { return [h('dt', null, r[0]), h('dd', null, r[1])]; })),
        h('h4', { style: 'margin:12px 0 4px' }, 'Files'), files.length ? files : h('div', { class: 'muted small' }, 'No files yet.')),
      msg,
      live ? h('button', { class: 'btn', type: 'button', onclick: function () { S.edit = e.id; S.view = 'add'; render(); } }, '＋ Add bill / file or edit') : note('info', 'This entry can no longer be edited. Please contact the Finance team for changes.'),
      h('div', { style: 'height:8px' }),
      (e.status === 'REGISTERED' || e.status === 'QUERY') ? h('button', { class: 'btn ghost', type: 'button', onclick: askVoid }, 'Cancel this entry') : null, voidBox,
      h('div', { style: 'height:8px' }), h('button', { class: 'btn ghost', type: 'button', onclick: function () { S.view = 'home'; render(); } }, 'Back'));
  }

  function render() {
    var v = !S.tok ? 'login' : S.view;
    var node = v === 'login' ? loginView() : v === 'add' ? addView() : v === 'detail' ? detailView() : v === 'done' ? doneView() : homeView();
    app.replaceChildren(node); window.scrollTo(0, 0);
  }
  document.getElementById('lang').onclick = function () { S.ml = !S.ml; this.textContent = S.ml ? 'English' : 'മലയാളം'; render(); };

  /* ---------- start ---------- */
  function start() {
    var tok = null; try { tok = sessionStorage.getItem(ST); } catch (e) {}
    post({ fn: 'info' }).then(function (r) { S.heads = r.heads; S.today = r.today; }).catch(function () {}).then(function () {
      if (tok) { S.tok = tok; return call('me').then(function (r) { S.me = { name: r.name, mobile: r.mobile }; S.entries = r.entries; S.heads = r.heads; S.today = r.today; S.view = 'home'; }).catch(function () { S.tok = null; }); }
    }).then(render);
  }
  if (!API || API === '/spend') app.replaceChildren(note('err', 'This page is not connected yet.')); else start();
})();
