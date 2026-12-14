/* KNPL-7 Spending Ledger – public, no-login page (name + mobile). Talks to the Finance Worker at /spend. */
(function () {
  'use strict';
  var API = ((window.FIN_CONFIG || {}).API_URL || '').replace(/\/$/, '') + '/spend';
  var app = document.getElementById('app'), S = { tok: null, me: null, heads: [], tab: 'add', entry: null, ml: false, flt: 'all', entries: [] };
  try { S.ml = localStorage.getItem('knpl7_spend_ml') === '1' || (localStorage.getItem('knpl7_spend_ml') == null && /^ml/i.test(navigator.language || '')); } catch (e) {}
  var LS = 'knpl7_spend_me', ST = 'knpl7_spend_tok';
  var MODES = [['UPI', 'UPI / GPay'], ['BANK', 'Bank transfer'], ['CARD', 'Card'], ['CASH', 'Cash']], CATS = [['AUCTION', '🔨', 'Auction'], ['TOURNAMENT', '🏏', 'Tournament'], ['OTHER', '📦', 'Other']];
  var STAT = { REGISTERED: 'Registered', QUERY: 'Reply needed', READY: 'Verified', TOKEN_RAISED: 'Claim raised', CLOSED: 'Closed', VOID: 'Cancelled' };
  var ML = {
    'Your name': 'നിങ്ങളുടെ പേര്', 'Mobile number': 'മൊബൈൽ നമ്പർ', 'Continue': 'തുടരുക', 'Add spending': 'ചെലവ് ചേർക്കുക', 'My entries': 'എന്റെ എൻട്രികൾ', 'How it works': 'എങ്ങനെ?', 'Not me': 'ഞാനല്ല',
    'Step': 'ഘട്ടം', 'of': '/', 'Next': 'അടുത്തത് →', 'Back': '← പിന്നോട്ട്',
    'Upload receipts & bills': 'രസീതുകളും ബില്ലുകളും അപ്‌ലോഡ് ചെയ്യുക', 'Take a photo or pick from your gallery. You can add many.': 'ഫോട്ടോ എടുക്കുക, അല്ലെങ്കിൽ ഗാലറിയിൽ നിന്ന് തിരഞ്ഞെടുക്കുക. എത്രയെണ്ണം വേണമെങ്കിലും ചേർക്കാം.',
    '📷 Take a photo': '📷 ഫോട്ടോ എടുക്കുക', '🖼️ Choose from gallery / PDF': '🖼️ ഗാലറി / PDF തിരഞ്ഞെടുക്കുക', 'Reading the amount…': 'തുക വായിക്കുന്നു…', 'I have no receipt': 'എന്റെ കയ്യിൽ രസീത് ഇല്ല',
    'Check the details': 'വിവരങ്ങൾ ശരിയാണോ എന്ന് നോക്കുക', 'Total amount (₹)': 'ആകെ തുക (₹)', 'Date': 'തീയതി', 'Payment receipt': 'പേയ്മെന്റ് രസീത്', 'Bill / quote': 'ബിൽ / ക്വട്ടേഷൻ', 'Other': 'മറ്റുള്ളവ',
    'What is this expense for?': 'ഇത് എന്തിനുള്ള ചെലവാണ്?', 'Auction': 'ഓക്ഷൻ', 'Tournament': 'ടൂർണമെന്റ്', 'Remarks': 'വിവരണം',
    'Who paid?': 'ആരാണ് പണം നൽകിയത്?', 'I paid it myself': 'ഞാൻ തന്നെ പണം നൽകി', 'KNPL will pay me back': 'KNPL എനിക്ക് തിരികെ തരും', 'Payment pending': 'പണം നൽകാൻ ബാക്കിയുണ്ട്', 'KNPL will pay the supplier': 'KNPL സപ്ലയർക്ക് നേരിട്ട് നൽകും',
    'Where should KNPL send your money?': 'നിങ്ങളുടെ പണം KNPL എവിടേക്ക് അയക്കണം?', 'GPay number': 'GPay നമ്പർ', 'UPI ID': 'UPI ID', 'Bank account': 'ബാങ്ക് അക്കൗണ്ട്', 'How did you pay?': 'എങ്ങനെയാണ് പണം നൽകിയത്?', 'Cash': 'ക്യാഷ്',
    'Supplier details': 'സപ്ലയറുടെ വിവരങ്ങൾ', 'Supplier name': 'സപ്ലയറുടെ പേര്', "Supplier's phone / GPay": 'സപ്ലയറുടെ ഫോൺ / GPay', 'Ask the supplier on WhatsApp': 'WhatsApp-ൽ സപ്ലയറോട് ചോദിക്കുക', '📲 Send on WhatsApp': '📲 WhatsApp-ൽ അയക്കുക',
    'Check and submit': 'പരിശോധിച്ച് സമർപ്പിക്കുക', '✅ Save & Submit': '✅ സേവ് ചെയ്ത് സമർപ്പിക്കുക', 'Saved': 'സേവ് ചെയ്തു', 'You paid': 'നിങ്ങൾ നൽകിയത്', 'Proofs': 'തെളിവുകൾ'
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
  function post(body, ms) {
    var ac = window.AbortController ? new AbortController() : null, tm = ac ? setTimeout(function () { ac.abort(); }, ms || 45000) : null;
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ac ? ac.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) { clearTimeout(tm); return j; }, function () { clearTimeout(tm); var e = new Error('The internet is slow or not available.'); e.net = true; throw e; })
      .then(function (j) { if (!j.ok) { var e = new Error(j.error || 'Something went wrong.'); e.code = j.code; throw e; } return j.result; });
  }
  function call(fn, extra, ms) { return post(Object.assign({ fn: fn, token: S.tok }, extra || {}), ms); }
  function note(kind, msg) { return h('div', { class: 'note ' + kind, role: kind === 'err' ? 'alert' : 'status' }, msg); }
  function busy(btn, on, label) { btn.disabled = !!on; if (label) btn.textContent = label; }

  /* ---------- images: shrink hard before anything is sent (about 100–250 KB each) ---------- */
  function slowNet() { var c = navigator.connection; return !!(c && (c.saveData || /(^|-)(2g|3g)$/.test(c.effectiveType || ''))); }
  function istToday() { return new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); }
  function toBlobP(canvas, q) { return new Promise(function (res) { canvas.toBlob(res, 'image/jpeg', q); }); }
  function decode(file) {
    if (window.createImageBitmap) return createImageBitmap(file).catch(function () { return viaImg(file); });
    return viaImg(file);
  }
  function viaImg(file) {
    return new Promise(function (res, rej) { var u = URL.createObjectURL(file), i = new Image(); i.onload = function () { URL.revokeObjectURL(u); res(i); }; i.onerror = function () { URL.revokeObjectURL(u); rej(new Error('That picture could not be opened. Please try a screenshot or JPG.')); }; i.src = u; });
  }
  var WEBP = null;   // does this browser really encode WebP? (iPhone Safari silently gives PNG)
  function canWebp() { if (WEBP === null) { try { WEBP = document.createElement('canvas').toDataURL('image/webp').indexOf('data:image/webp') === 0; } catch (e) { WEBP = false; } } return WEBP; }
  function toFile(file) {
    var base = (file.name || 'photo').replace(/\.\w+$/, '');
    if (file.type === 'application/pdf') {
      if (file.size > 3.5 * 1024 * 1024) return Promise.reject(new Error('"' + file.name + '" is too big. Please take a photo of it instead, or use a PDF under 3 MB.'));
      return Promise.resolve({ name: file.name, mime: file.type, blob: file, url: null, size: file.size });
    }
    if (!/^image\//.test(file.type)) return Promise.reject(new Error('Please attach a photo/screenshot or a PDF.'));
    var web = canWebp(), mime = web ? 'image/webp' : 'image/jpeg', ext = web ? '.webp' : '.jpg', GOAL = 140 * 1024;
    return decode(file).then(function (img) {
      var w = img.width, hgt = img.height, sc = Math.min(1, 1400 / Math.max(w, hgt));
      if (file.type === 'image/jpeg' && file.size <= 110 * 1024 && sc === 1) return { name: base + '.jpg', mime: 'image/jpeg', blob: file, ocr: file, url: URL.createObjectURL(file), size: file.size };   // already tiny
      var c = document.createElement('canvas'); c.width = Math.round(w * sc); c.height = Math.round(hgt * sc);
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); if (img.close) img.close();
      var ocrP = toBlobP(c, 0.85);   // a clear copy only for reading the amount (never uploaded); the stored copy is squeezed much harder
      var qs = [0.62, 0.5, 0.4], k = 0;
      function enc(q) { return new Promise(function (res) { c.toBlob(res, mime, q); }); }
      function tryQ() {
        return enc(qs[k]).then(function (b) {
          if (b.size > GOAL && k < qs.length - 1) { k++; return tryQ(); }
          if (b.size > GOAL && c.width > 760) { var c2 = document.createElement('canvas'); c2.width = Math.round(c.width * 0.8); c2.height = Math.round(c.height * 0.8); var x2 = c2.getContext('2d'); x2.drawImage(c, 0, 0, c2.width, c2.height); c = c2; return enc(0.5).then(function (b2) { return b2.size > GOAL && c.width > 760 ? (k = 2, tryQ2()) : b2; }); }
          return b;
        });
      }
      function tryQ2() { return enc(0.45).then(function (b) { if (b.size > GOAL && c.width > 760) { var c3 = document.createElement('canvas'); c3.width = Math.round(c.width * 0.8); c3.height = Math.round(c.height * 0.8); c3.getContext('2d').drawImage(c, 0, 0, c3.width, c3.height); c = c3; return tryQ2(); } return b; }); }
      return tryQ().then(function (b) {
        if (b.type && b.type !== mime) { mime = b.type; ext = b.type === 'image/png' ? '.png' : '.jpg'; }
        if (b.size >= file.size && /^image\/(jpeg|webp)$/.test(file.type)) b = file, mime = file.type;   // never make a small original bigger
        return ocrP.then(function (o) { return { name: base + ext, mime: mime, blob: b, ocr: o, url: URL.createObjectURL(b), size: b.size }; });
      });
    });
  }
  function blobB64(b) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1]); }; r.onerror = function () { rej(new Error('Could not read the file.')); }; r.readAsDataURL(b); }); }

  /* ---------- outbox: everything is saved on the phone first, then sent in small pieces, retried until it arrives ---------- */
  var OB = { jobs: [], busy: false, tm: null, wait: 8000, dbp: null };
  function idb() {
    if (!OB.dbp) OB.dbp = new Promise(function (res) { try { var r = indexedDB.open('knpl7spend', 1); r.onupgradeneeded = function () { r.result.createObjectStore('jobs', { keyPath: 'jid' }); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { res(null); }; } catch (e) { res(null); } }).then(function (db) { if (!db) OB.nodb = true; return db; });
    return OB.dbp;
  }
  function dbRun(mode, fn) { return idb().then(function (db) { if (!db) return null; return new Promise(function (res) { var tx = db.transaction('jobs', mode), rq = fn(tx.objectStore('jobs')); tx.oncomplete = function () { res(rq ? rq.result : null); }; tx.onerror = tx.onabort = function () { res(null); }; }); }); }
  function jobSave(j) { return dbRun('readwrite', function (st) { return st.put(Object.assign({}, j, { files: j.files.map(function (f) { return Object.assign({}, f); }) })); }); }
  function jobDel(j) { return dbRun('readwrite', function (st) { return st.delete(j.jid); }); }
  function jobsLoad() { return dbRun('readonly', function (st) { return st.getAll(); }).then(function (all) { var have = {}; OB.jobs.forEach(function (j) { have[j.jid] = 1; }); (all || []).forEach(function (j) { if (!have[j.jid] && S.me && j.mobile === S.me.mobile) OB.jobs.push(j); }); }); }
  function barDraw() {
    var bar = document.getElementById('obBar'), q = OB.jobs.filter(function (j) { return !j.finished && !(S.done && S.done.job === j); });
    if (!q.length || !S.tok) { bar.hidden = true; return; }
    var off = q.some(function (j) { return j.offline; }), fatal = q.filter(function (j) { return j.fatal || j.dup; });
    bar.hidden = false; bar.className = 'obbar' + (off ? ' off' : '');
    bar.replaceChildren(h('span', null, (off ? '📵 ' : '📤 ') + q.length + (q.length === 1 ? ' expense' : ' expenses') + (off ? ' saved on your phone – will send by itself when the internet is back' : ' sending…')),
      h('button', { type: 'button', class: 'lnk3', onclick: function () { OB.wait = 8000; syncAll(true); } }, 'Send now'));
  }
  function persist(j) { jobSave(j); }
  function runJob(j) {
    var p = Promise.resolve();
    if (j.type === 'add' && !j.id) p = call('add', { entry: j.entry, files: {}, cid: j.jid, expect: j.files.length, force: !!j.force }).then(function (r) { if (r.duplicate) { j.dup = r.duplicate; return 'stop'; } j.id = r.entry.id; j.entryObj = r.entry; persist(j); });
    else if (j.type === 'update' && !j.entryDone) p = call('update', { id: j.id, entry: j.entry }).then(function () { j.entryDone = true; persist(j); });
    return p.then(function (r) {
      if (r === 'stop') return 'stop';
      var todo = j.files.filter(function (f) { return !f.done && !f.fail; });
      return ticketsFor(j, todo).then(function () { return todo; });
    }).then(function (todo) {
      if (todo === 'stop') return 'stop';
      return todo.reduce(function (q, f) {
        return q.then(function () {
          return sendFile(j, f)
            .then(function () { f.done = true; persist(j); tick(); }, function (e) { if (e.net || e.code === 'SESSION') throw e; f.fail = e.message; persist(j); });
        });
      }, Promise.resolve());
    });
  }
  /* Direct to Drive: one call gets signed tickets, then each file goes phone -> Drive, and the backend only records where it landed.
     If the direct road does not work (script not updated, blocked network) the file goes the old way, through the backend. */
  function ticketsFor(j, files) {
    j.tk = null; if (!files.length || directOff()) return Promise.resolve();
    return call('ticket', { id: j.id, keys: files.map(function (f) { return f.key; }) }, 20000).then(function (r) { j.tk = r && r.upload ? r : null; }, function (e) { if (e.code === 'SESSION') throw e; j.tk = null; });
  }
  function directOff() { try { return Date.now() < Number(localStorage.getItem('knpl7_spend_nodirect') || 0); } catch (e) { return false; } }
  function directBad() { try { localStorage.setItem('knpl7_spend_nodirect', String(Date.now() + 3600e3)); } catch (e) {} }
  function sendFile(j, f) {
    var tk = j.tk && j.tk.tickets[f.key];
    var viaBackend = function () { return blobB64(f.blob).then(function (b64) { var fl = {}; fl[f.kind] = [{ name: f.name, mime: f.mime, data: b64, key: f.key }]; return call('update', { id: j.id, files: fl }, 90000); }); };
    if (!tk) return viaBackend();
    var up = f.up ? Promise.resolve(f.up) : blobB64(f.blob).then(function (b64) {
      var ac = window.AbortController ? new AbortController() : null, tm = ac ? setTimeout(function () { ac.abort(); }, 60000) : null;
      return fetch(j.tk.upload, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ac ? ac.signal : undefined, body: JSON.stringify({ fn: 'upload', ticket: tk.t, sig: tk.s, kind: f.kind, file: { name: f.name, mime: f.mime, data: b64 } }) })
        .then(function (r) { return r.json(); }).then(function (r) { clearTimeout(tm); if (!r || !r.ok || !r.result) throw new Error('direct'); f.up = { t: tk.t, url: r.result.url, rsig: r.result.rsig }; persist(j); return f.up; });
    });
    return up.then(function (u) { return call('attach', { id: j.id, ticket: u.t, url: u.url, rsig: u.rsig, kind: f.kind, name: f.name }, 30000); })
      .catch(function (e) {
        if (e && e.code === 'SESSION') throw e;
        if (e && e.net) throw e;                          // the backend itself is not reachable: wait for the internet
        if (f.up) { f.up = null; }                        // it was saved but not accepted: do it the safe way
        directBad(); return viaBackend();
      });
  }
  function tick() { barDraw(); if (S.done) render(true); }
  function syncAll(force) {
    if (OB.busy || !S.tok || !S.me) return; clearTimeout(OB.tm);
    var todo = OB.jobs.filter(function (j) { return !j.finished && !j.fatal && !j.dup && j.mobile === S.me.mobile; });
    if (!todo.length) { barDraw(); return; }
    OB.busy = true; var net = false, changed = false;
    todo.reduce(function (q, j) {
      return q.then(function () {
        return runJob(j).then(function (r) { if (r === 'stop') return; j.offline = false; j.finished = true; changed = true; jobDel(j); OB.jobs = OB.jobs.filter(function (x) { return x !== j; }); }, function (e) {
          if (e.net) { j.offline = true; net = true; throw e; }
          if (e.code === 'SESSION') { throw e; }
          j.fatal = e.message; persist(j);
        });
      });
    }, Promise.resolve()).then(function () { OB.wait = 8000; }, function (e) {
      if (e.code === 'SESSION') { S.loginNote = 'Please sign in again. Your expense is saved on this phone and will be sent after you sign in.'; S.tok = null; try { localStorage.removeItem(ST); } catch (x) {} }
      else { OB.tm = setTimeout(function () { syncAll(); }, OB.wait); OB.wait = Math.min(OB.wait * 2, 60000); }
    }).then(function () { OB.busy = false; (changed ? refresh().catch(function () {}) : Promise.resolve()).then(function () { tick(); if (!S.tok) render(); else if (S.tab === 'list') render(true); }); });
  }
  window.addEventListener('beforeunload', function (e) { if (OB.nodb && OB.jobs.some(function (j) { return !j.finished && !j.fatal && !j.dup; })) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('online', function () { OB.wait = 8000; syncAll(true); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) syncAll(); });

  /* ====================== the step-by-step wizard ====================== */
  var BILL = (function () { var b = (window.FIN_CONFIG || {}).BILL_TO || {}; return { name: b.name || 'ONE (Organization For Namboodiris Evolution)', lines: b.lines || [] }; })();
  var CHIPS = {
    AUCTION: ['Auction day food', 'Sound system', 'LED wall', 'Stage & decoration', 'Photography / video', 'Printing & flex', 'Transport', 'Chairs & tables'],
    TOURNAMENT: ['Ground & pitch', 'Balls & equipment', 'Umpires & scorers', 'Food & water', 'Trophies & mementos', 'Jersey', 'Transport', 'First aid'],
    OTHER: ['Travel', 'Printing', 'Gifts', 'Stationery', 'Miscellaneous']
  };
  var TOTAL_STEPS = 6, W = null;
  function newW() {
    var pay = {}; try { pay = JSON.parse(localStorage.getItem('knpl7_spend_pay') || '{}'); } catch (e) {}
    return { step: 1, docs: [], seq: 0, total: '', totalAuto: true, date: S.today || new Date().toISOString().slice(0, 10), dateAuto: true, cat: '', remarks: '', paidBy: '', mode: '', modeAuto: true,
      pk: pay.kind || 'GPAY', pv: pay.value || S.me.mobile, pifsc: pay.ifsc || '', pname: pay.name || '', sName: '', sPhone: '', sUpi: '', sBank: '', note: '', err: '' };
  }
  function kindOf(d) { return d.utr ? 'receipt' : 'bill'; }
  function autoCalc() {
    if (W.totalAuto) {
      var rec = W.docs.filter(function (d) { return d.kind === 'receipt' && Number(d.amount) > 0; }), pool = rec.length ? rec : W.docs.filter(function (d) { return d.kind === 'bill' && Number(d.amount) > 0; });
      var sum = pool.reduce(function (s, d) { return s + Number(d.amount); }, 0); W.total = sum ? String(Math.round(sum * 100) / 100) : W.total;
    }
    if (W.dateAuto) { var ds = W.docs.map(function (d) { return d.date; }).filter(function (x) { return /^\d{4}-\d{2}-\d{2}$/.test(x) && x <= (S.today || '9999'); }).sort(); if (ds.length) W.date = ds[ds.length - 1]; }
    if (W.modeAuto && W.docs.length) W.mode = W.docs.some(function (d) { return d.utr; }) ? 'UPI' : (W.mode || '');
  }
  var queue = Promise.resolve();
  function readDoc(d, manual) {
    if (!window.KNPLOCR || (!manual && slowNet())) { d.st = 'none'; d.skipped = !!window.KNPLOCR; d.why = window.KNPLOCR ? '' : 'The reader did not load.'; return; }
    d.st = 'reading'; d.skipped = false; d.why = '';
    queue = queue.then(function () {
      var src = d.ocr || d.blob, f = new File([src], d.name, { type: src.type || d.mime });
      return Promise.resolve().then(function () { return window.KNPLOCR.read(f); })
        .then(function (r) {
          if (r && r.ok) { d.amount = r.amount ? String(r.amount) : ''; d.utr = r.utr || ''; d.date = r.date || ''; d.kind = kindOf(d); d.st = r.amount ? 'ok' : 'none'; if (!r.amount) d.why = 'Amount not found in this picture.'; }
          else { d.st = 'none'; d.why = 'Reader needs internet (first time).'; }
        })
        .catch(function () { d.st = 'none'; d.why = 'Reader could not start.'; }).then(function () { autoCalc(); if (W && !d.gone) soft(); });
    });
  }
  function soft() { if (S.tab === 'add' && W && !S.done && !S.upd) render(true); }
  function addFiles(files) {
    files = [].slice.call(files); W.err = '';
    files.reduce(function (p, f) {
      return p.then(function () {
        if (W.docs.length >= 14) { W.err = 'You can add up to 14 files.'; return; }
        return toFile(f).then(function (r) { var d = { id: ++W.seq, name: r.name, mime: r.mime, blob: r.blob, ocr: r.ocr, url: r.url, size: r.size, kind: 'bill', amount: '', utr: '', date: '', st: 'reading' }; W.docs.push(d); render(true); readDoc(d); });
      }).catch(function (e) { W.err = e.message; render(true); });
    }, Promise.resolve());
  }
  function picker(label, capture, multi, cls) {
    var inp = h('input', { type: 'file', accept: 'image/*,application/pdf', multiple: multi, capture: capture ? 'environment' : null, hidden: true });
    inp.addEventListener('change', function () { var l = inp.files; if (l && l.length) addFiles(l); inp.value = ''; });
    return h('span', null, inp, h('button', { type: 'button', class: 'btn ' + (cls || ''), onclick: function () { inp.click(); } }, t(label)));
  }
  function stepHead(n, title, sub) {
    return h('div', { style: 'margin-bottom:12px' },
      h('div', { class: 'prog' }, h('span', { class: 'small stpn' }, t('Step') + ' ' + n + ' ' + t('of') + ' ' + TOTAL_STEPS), h('div', { class: 'bar2' }, h('i', { style: 'width:' + Math.round(n / TOTAL_STEPS * 100) + '%' })), h('span', { class: 'cheer' }, n >= TOTAL_STEPS - 1 ? '🎉' : '')),
      h('h2', { class: 'big' }, ['📸 ', '🔍 ', '🏷️ ', '💰 ', '📝 ', '🎉 '][n - 1] + t(title)), sub ? h('p', { class: 'muted sub', style: 'margin:0' }, t(sub)) : null);
  }
  function navBar(next, nextLabel, backFn) {
    return h('div', { class: 'sticky navb' }, W.err ? note('err', W.err) : null, h('div', { class: 'row2' },
      W.step > 1 ? h('button', { type: 'button', class: 'btn ghost back', onclick: backFn || function () { W.step--; W.err = ''; render(); } }, t('Back')) : null,
      next ? h('button', { type: 'button', class: 'btn', id: 'nextBtn', onclick: next }, t(nextLabel || 'Next')) : null));
  }
  function go(n) { W.err = ''; W.step = n; render(); }

  /* 1 – upload */
  function st1() {
    var reading = W.docs.some(function (d) { return d.st === 'reading'; });
    var list = W.docs.map(function (d) {
      var inner = d.url ? h('img', { src: d.url, alt: '' }) : h('span', null, 'PDF');
      return h('div', { class: 'doc' }, h('div', { class: 'th' }, inner), h('div', { class: 'grow' }, h('div', { class: 'small', style: 'font-weight:700;word-break:break-all' }, d.name),
        d.st === 'reading' ? h('div', { class: 'small muted' }, '⏳ ' + t('Reading the amount…') + ' (first time may take up to a minute)') : d.amount ? h('div', { class: 'small', style: 'color:var(--ok);font-weight:700' }, '✓ ' + inr(d.amount) + (d.utr ? ' · UPI ref ' + d.utr : '')) : h('div', { class: 'small muted' }, d.skipped ? 'Slow internet – amount not read. You can type it next.' : (d.why || 'Amount not read') + ' Type it next.'), d.st === 'none' && d.mime !== 'application/pdf' ? h('button', { type: 'button', class: 'lnk3', onclick: function () { readDoc(d, true); render(true); } }, '🔎 Read again') : null),
        h('button', { type: 'button', class: 'x', 'aria-label': 'Remove', onclick: function () { d.gone = true; if (d.url) URL.revokeObjectURL(d.url); W.docs = W.docs.filter(function (x) { return x !== d; }); W.totalAuto = true; W.total = ''; autoCalc(); render(true); } }, '×'));
    });
    return h('div', null, stepHead(1, 'Upload receipts & bills', 'Take a photo or pick from your gallery. You can add many.'),
      h('div', { class: 'card' },
        h('div', { class: 'two' }, picker('📷 Take a photo', true, false, 'big'), picker('🖼️ Choose from gallery / PDF', false, true, 'big ghost')),
        list.length ? h('div', { style: 'margin-top:14px' }, list) : h('p', { class: 'muted small', style: 'margin:14px 0 0' }, 'Payment screenshots (GPay / PhonePe), shop bills, quotes, handwritten bills, WhatsApp messages – anything that shows the expense.')),
      reading ? note('info', '⏳ ' + t('Reading the amount…') + ' (first time may take up to a minute)') : null,
      !W.docs.length ? h('button', { type: 'button', class: 'lnk2', onclick: function () { go(2); } }, t('I have no receipt')) : null,
      navBar(W.docs.length ? function () { go(2); } : null, 'Next'));
  }
  /* 2 – verify */
  function st2() {
    var kinds = [['receipt', 'Payment receipt', '🧾'], ['bill', 'Bill / quote', '📄'], ['other', 'Other', '💬']];
    var totalIn = h('input', { type: 'number', inputmode: 'decimal', step: '0.01', class: 'amt', value: W.total, placeholder: '0', oninput: function () { W.total = this.value; W.totalAuto = false; } });
    var dateIn = h('input', { type: 'date', value: W.date, max: S.today || '', onchange: function () { W.date = this.value; W.dateAuto = false; } });
    var docs = W.docs.map(function (d) {
      return h('div', { class: 'card tight' }, h('div', { class: 'doc' }, h('div', { class: 'th' }, d.url ? h('img', { src: d.url, alt: '' }) : h('span', null, 'PDF')),
        h('div', { class: 'grow' }, h('div', { class: 'chips' }, kinds.map(function (k) { return h('button', { type: 'button', class: 'chip sm' + (d.kind === k[0] ? ' on' : ''), onclick: function () { d.kind = k[0]; W.totalAuto = true; autoCalc(); render(true); } }, k[2] + ' ' + t(k[1])); })),
          d.kind !== 'other' ? h('div', { style: 'margin-top:8px' }, h('input', { type: 'number', inputmode: 'decimal', step: '0.01', placeholder: 'Amount on this file (₹)', value: d.amount, oninput: function () { d.amount = this.value; W.totalAuto = true; autoCalc(); totalIn.value = W.total; } })) : null)));
    });
    return h('div', null, stepHead(2, 'Check the details', W.docs.length ? 'We read your files. Please check the amount and date.' : 'Type the amount and date.'),
      h('div', { class: 'card amtcard' }, h('div', { class: 'amtrow' }, h('div', null, h('label', { class: 'f' }, t('Total amount (₹)')), totalIn), h('div', null, h('label', { class: 'f' }, t('Date')), dateIn)),
        W.docs.length ? h('div', { class: 'small muted', style: 'margin-top:6px' }, 'Added up from your files. Change it if it is wrong.') : null),
      docs,
      navBar(function () {
        if (!(Number(W.total) > 0)) { W.err = 'Please type the total amount.'; return render(); }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(W.date) || W.date > (S.today || '9999')) { W.err = 'Please check the date.'; return render(); }
        go(3);
      }, 'Next', function () { go(1); }));
  }
  /* 3 – category + remarks */
  function st3() {
    var rem = h('input', { type: 'text', value: W.remarks, placeholder: 'e.g. Auction day food', oninput: function () { W.remarks = this.value; } });
    var chipBox = h('div', { class: 'chips', style: 'margin-top:10px' });
    function chips() { chipBox.replaceChildren.apply(chipBox, (CHIPS[W.cat] || []).map(function (c) { return h('button', { type: 'button', class: 'chip sm', onclick: function () { W.remarks = c; rem.value = c; rem.focus(); } }, c); })); }
    var tiles = h('div', { class: 'tiles' }, CATS.map(function (c) {
      return h('button', { type: 'button', class: 'tile' + (W.cat === c[0] ? ' on' : ''), onclick: function () { W.cat = c[0]; render(); } }, h('span', { class: 'e' }, c[1]), t(c[2])); }));
    chips();
    return h('div', null, stepHead(3, 'What is this expense for?'), tiles,
      W.cat ? h('div', { class: 'card', style: 'margin-top:14px' }, h('label', { class: 'f' }, t('Remarks')), rem, h('div', { class: 'small muted', style: 'margin-top:6px' }, 'Tap one below or type your own:'), chipBox) : null,
      navBar(function () {
        if (!W.cat) { W.err = 'Please choose Auction, Tournament or Other.'; return render(); }
        if (W.remarks.trim().length < 3) { W.err = 'Please write what it was for, for example "Auction day food".'; return render(); }
        go(4);
      }));
  }
  /* 4 – who paid */
  function st4() {
    function pick(v) { W.paidBy = v; if (v === 'ME' && !W.mode) W.mode = 'UPI'; go(5); }
    return h('div', null, stepHead(4, 'Who paid?'),
      h('button', { type: 'button', class: 'bigopt' + (W.paidBy === 'ME' ? ' on' : ''), onclick: function () { pick('ME'); } }, h('span', { class: 'e' }, '✅'), h('b', null, t('I paid it myself')), h('span', { class: 'muted' }, t('KNPL will pay me back'))),
      h('button', { type: 'button', class: 'bigopt' + (W.paidBy === 'PENDING' ? ' on' : ''), onclick: function () { pick('PENDING'); } }, h('span', { class: 'e' }, '⏳'), h('b', null, t('Payment pending')), h('span', { class: 'muted' }, t('KNPL will pay the supplier'))),
      navBar(null));
  }
  /* WhatsApp message to the supplier */
  function waText(amount, cat, remarks) {
    var lines = ['Namaskaram 🙏', 'This is ' + S.me.name + ' (' + S.me.mobile + ') from *KNPL Season 7* (cricket league).', '',
      '*Expense:* ' + ((CATS.filter(function (c) { return c[0] === cat; })[0] || [0, 0, cat])[2]) + ' – ' + remarks, '*Amount:* ₹' + Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 2 }), '',
      'To process the payment, please send:', '1) Your account details – bank A/c no. & IFSC, or GPay number / UPI ID', '2) A proper bill / invoice in this name:', '*' + BILL.name + '*'].concat(BILL.lines, ['', 'The payment will be released after we receive the bill. Thank you!']);
    return lines.join('\n');
  }
  function waLink(text, phone) { var p = String(phone || '').replace(/\D/g, '').slice(-10); return 'https://wa.me/' + (p.length === 10 ? '91' + p : '') + '?text=' + encodeURIComponent(text); }
  function waBlock(amount, cat, remarks, phone) {
    var text = waText(amount, cat, remarks);
    return h('div', { class: 'card wa' }, h('h3', null, '💬 ' + t('Ask the supplier on WhatsApp')), h('p', { class: 'small muted', style: 'margin:0 0 8px' }, 'Need their account details or a proper bill in the name of ONE? The message is ready.'),
      h('details', { class: 'msgd' }, h('summary', null, 'See the message'), h('pre', { class: 'msg' }, text)), h('div', { class: 'two' }, h('a', { class: 'btn green', href: waLink(text, phone), target: '_blank', rel: 'noopener' }, '📲 ' + t('Send') + ' WhatsApp'),
        h('button', { type: 'button', class: 'btn ghost', onclick: function () { var b = this; (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { b.textContent = '✓ Copied'; }, function () { b.textContent = 'Press and hold the message to copy'; }); } }, '📋')));
  }
  /* 5 – details */
  function st5() {
    if (W.paidBy === 'ME') {
      var kinds = [['GPAY', 'GPay number'], ['UPI', 'UPI ID'], ['BANK', 'Bank account']];
      var box = h('div');
      function fields() {
        var vin = h('input', { type: W.pk === 'GPAY' ? 'tel' : 'text', inputmode: W.pk === 'GPAY' ? 'numeric' : (W.pk === 'BANK' ? 'numeric' : 'email'), maxlength: W.pk === 'GPAY' ? 10 : 60, value: W.pv, placeholder: W.pk === 'GPAY' ? '10-digit number' : W.pk === 'UPI' ? 'name@bank' : 'Account number', oninput: function () { W.pv = this.value; } });
        box.replaceChildren(h('label', { class: 'f' }, t(kinds.filter(function (k) { return k[0] === W.pk; })[0][1])), vin,
          W.pk === 'BANK' ? [h('label', { class: 'f' }, 'IFSC code'), h('input', { type: 'text', value: W.pifsc, placeholder: 'e.g. CNRB0007457', oninput: function () { W.pifsc = this.value.toUpperCase(); } }), h('label', { class: 'f' }, 'Name on the account'), h('input', { type: 'text', value: W.pname, oninput: function () { W.pname = this.value; } })] : null);
      }
      var chips = h('div', { class: 'chips' }, kinds.map(function (k) { return h('button', { type: 'button', class: 'chip' + (W.pk === k[0] ? ' on' : ''), onclick: function () { if (W.pk !== k[0]) { W.pk = k[0]; W.pv = k[0] === 'GPAY' ? S.me.mobile : ''; } render(); } }, t(k[1])); }));
      fields();
      var modes = h('div', { class: 'chips' }, [['UPI', 'UPI / GPay'], ['CASH', 'Cash'], ['BANK', 'Bank transfer'], ['CARD', 'Card']].map(function (m) { return h('button', { type: 'button', class: 'chip' + (W.mode === m[0] ? ' on' : ''), onclick: function () { W.mode = m[0]; W.modeAuto = false; render(); } }, t(m[1])); }));
      return h('div', null, stepHead(5, 'Where should KNPL send your money?', 'KNPL will pay you back on this.'),
        h('div', { class: 'card' }, chips, box, h('label', { class: 'f' }, t('How did you pay?')), modes),
        navBar(function () {
          if (!W.mode) { W.err = 'Please choose how you paid.'; return render(); }
          var v = String(W.pv || '').trim();
          if (W.pk === 'GPAY' && !/^[6-9]\d{9}$/.test(v.replace(/\D/g, '').slice(-10))) { W.err = 'Please type your 10-digit GPay / PhonePe number.'; return render(); }
          if (W.pk === 'UPI' && !/^[\w.-]{2,}@[\w.-]{2,}$/.test(v)) { W.err = 'Your UPI ID looks like name@bank.'; return render(); }
          if (W.pk === 'BANK' && (v.replace(/\D/g, '').length < 6 || !/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(W.pifsc.trim()) || W.pname.trim().length < 2)) { W.err = 'Please check the account number, IFSC code and name.'; return render(); }
          go(6);
        }));
    }
    var nm = h('input', { type: 'text', value: W.sName, placeholder: 'Shop / supplier name', oninput: function () { W.sName = this.value; } });
    var ph = h('input', { type: 'tel', inputmode: 'numeric', maxlength: 10, value: W.sPhone, placeholder: '10-digit number', oninput: function () { W.sPhone = this.value; var a = document.getElementById('waBtnHost'); } });
    var up = h('input', { type: 'text', value: W.sUpi, placeholder: 'name@bank', oninput: function () { W.sUpi = this.value; } });
    return h('div', null, stepHead(5, 'Supplier details', 'Fill what you know. You can skip the rest.'),
      h('div', { class: 'card' }, h('label', { class: 'f' }, t('Supplier name')), nm, h('div', { class: 'amtrow', style: 'margin-top:4px' }, h('div', null, h('label', { class: 'f' }, t("Supplier's phone / GPay")), ph), h('div', null, h('label', { class: 'f' }, t('UPI ID') + ' (optional)'), up))),
      waBlock(W.total, W.cat, W.remarks, W.sPhone),
      navBar(function () {
        var p = W.sPhone.replace(/\D/g, ''); if (p && !/^[6-9]\d{9}$/.test(p.slice(-10))) { W.err = 'Please check the supplier phone number.'; return render(); }
        if (!W.sName.trim() && !W.docs.length) { W.err = 'Please add the supplier name, or go back and upload the quote / bill.'; return render(); }
        go(6);
      }));
  }
  /* 6 – review & submit */
  function st6() {
    var rows = [['Total amount (₹)', inr(W.total)], ['Date', dmy(W.date)], ['Category', ((CATS.filter(function (c) { return c[0] === W.cat; })[0] || [0, 0, ''])[2])], ['Remarks', W.remarks],
      ['Who paid?', W.paidBy === 'ME' ? 'I paid – KNPL pays me back' : 'Payment pending – KNPL pays the supplier'],
      W.paidBy === 'ME' ? ['Pay me on', ({ GPAY: 'GPay ', UPI: 'UPI ', BANK: 'Bank a/c ' })[W.pk] + W.pv + (W.pk === 'BANK' ? ' · ' + W.pifsc : '')] : ['Supplier', (W.sName || '–') + (W.sPhone ? ' · ' + W.sPhone : '') + (W.sUpi ? ' · ' + W.sUpi : '')],
      ['Files', W.docs.length + ' attached']];
    var noteIn = h('textarea', { placeholder: 'Anything else the committee should know (optional)', oninput: function () { W.note = this.value; } }, W.note);
    var msg = h('div'), btn = h('button', { type: 'button', class: 'btn', onclick: function () { submit(btn, msg, false); } }, t('✅ Save & Submit'));
    return h('div', null, stepHead(6, 'Check and submit'),
      h('div', { class: 'card' }, h('dl', { class: 'kv' }, rows.map(function (r) { return [h('dt', null, t(r[0])), h('dd', null, r[1])]; })), h('label', { class: 'f' }, 'Note'), noteIn),
      msg, h('div', { class: 'sticky navb' }, h('div', { class: 'row2' }, h('button', { type: 'button', class: 'btn ghost back', onclick: function () { go(5); } }, t('Back')), btn)));
  }
  function normU(u) { return String(u || '').replace(/\W/g, '').toUpperCase(); }
  function localDup() {   // the same payment already on this phone or in My entries
    var utrs = W.docs.map(function (d) { return normU(d.utr); }).filter(function (u) { return u.length >= 8; }), tot = Number(W.total);
    var pool = S.entries.filter(function (e) { return e.status !== 'VOID'; }).map(function (e) { return { id: e.id, amount: e.amount, date: e.date, remarks: e.remarks, paidBy: e.paidBy, docInfo: e.docInfo }; })
      .concat(OB.jobs.filter(function (j) { return j.type === 'add' && !j.fatal; }).map(function (j) { return { id: j.id || 'waiting to send', amount: Number(j.entry.amount), date: j.entry.date, remarks: j.entry.remarks, paidBy: j.entry.paidBy, docInfo: j.entry.docInfo }; }));
    for (var i = 0; i < pool.length; i++) { var e = pool[i];
      if (utrs.length && (e.docInfo || []).some(function (d) { return utrs.indexOf(normU(d.utr)) >= 0; })) return { e: e, why: 'UTR' };
      if (e.amount === tot && e.date === W.date && (e.remarks || '') === (W.remarks || '') && (e.paidBy || '') === (W.paidBy || '')) return { e: e, why: 'SAME' }; }
    return null;
  }
  function dupText(d) { return (d.why === 'UTR' ? 'This payment (same transaction ID) is already registered' : 'You already registered this same expense') + ' – ' + inr(d.amount || d.e.amount) + ' on ' + dmy(d.date || d.e.date) + ' (' + (d.id || d.e.id) + '). It cannot be added twice.'; }
  function submit(btn, msg) {
    var dp = localDup(); if (dp) { msg.replaceChildren(note('err', dupText(dp) + ' If something is missing, open “My entries” and add details there.')); return; }
    msg.replaceChildren(); busy(btn, true, 'Saving…');
    var entry = { flow: 2, date: W.date, amount: W.total, category: W.cat, remarks: W.remarks, paidBy: W.paidBy, note: W.note,
      docInfo: W.docs.map(function (d) { return { n: d.name, amount: d.amount, utr: d.utr, date: d.date }; }) };
    if (W.paidBy === 'ME') { entry.mode = W.mode; entry.payout = { kind: W.pk, value: W.pv, ifsc: W.pifsc, name: W.pname }; try { localStorage.setItem('knpl7_spend_pay', JSON.stringify({ kind: W.pk, value: W.pv, ifsc: W.pifsc, name: W.pname })); } catch (e) {} }
    else entry.supplier = { name: W.sName, phone: W.sPhone, upi: W.sUpi };
    var jid = 'j' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    var job = { jid: jid, type: 'add', mobile: S.me.mobile, entry: entry, id: null, force: false,
      files: W.docs.map(function (d, i) { return { key: jid + '-' + i, name: d.name, mime: d.mime, kind: d.kind, blob: d.blob, done: false }; }) };
    OB.jobs.push(job);
    var local = { id: null, amount: W.total, remarks: W.remarks, category: W.cat, paidBy: W.paidBy, supplier: entry.supplier };
    var phone = W.sPhone;
    W.docs.forEach(function (d) { if (d.url) URL.revokeObjectURL(d.url); });
    S.done = { job: job, entry: local, phone: phone }; W = null;
    jobSave(job).then(function () { render(); syncAll(true); });
  }
  function jobState(j) {
    var n = j.files.length, ok = j.files.filter(function (f) { return f.done; }).length, bad = j.files.filter(function (f) { return f.fail; });
    if (j.dup) return { c: 'err', t: '⛔ Not saved. ' + dupText(j.dup), dup: true };
    if (j.fatal) return { c: 'err', t: j.fatal, retry: true };
    if (j.finished) return bad.length ? { c: 'warn', t: 'Saved, but ' + bad.length + ' file(s) were not accepted: ' + bad.map(function (f) { return f.fail; }).join(' ') } : { c: 'ok', t: '✅ Sent to the committee' };
    if (j.offline) return { c: 'warn', t: '📵 No internet right now. Your expense is saved on this phone and will be sent by itself when the internet is back. You can close this page.' };
    return { c: 'info', t: '📤 Sending… ' + (n ? ok + ' of ' + n + ' files' : '') };
  }
  function doneView() {
    var d = S.done, e = d.entry, j = d.job, st = jobState(j), id = j.id || (j.entryObj && j.entryObj.id);
    var sent = !!j.finished;
    var again = h('button', { class: 'btn', type: 'button', onclick: function () { S.done = null; render(); barDraw(); } }, '＋ ' + t('Add spending'));
    var mine = h('button', { class: 'btn ghost back', type: 'button', onclick: function () { S.done = null; S.tab = 'list'; S.entry = id || null; render(); barDraw(); } }, t('My entries'));
    return h('div', { class: 'wiz' }, h('div', { class: 'step done' }, h('div', { class: 'wbody' },
      h('div', { class: 'card' }, h('div', { class: 'okbig' }, sent ? '✅' : '📤'), h('h2', { style: 'text-align:center' }, sent ? t('Saved') + ' – ' + id : t('Saved on your phone')),
        h('p', { style: 'text-align:center;margin:0 0 6px' }, h('b', null, inr(e.amount)), ' · ' + (e.remarks || '')),
        h('p', { class: 'thanks' }, 'Thank you for helping KNPL! 🙏'),
        note(st.c === 'ok' ? 'info' : st.c, st.t),
        st.dup ? h('button', { class: 'btn sm ghost', type: 'button', onclick: function () { OB.jobs = OB.jobs.filter(function (x) { return x !== j; }); jobDel(j); S.done = null; S.tab = 'list'; S.entry = j.dup.id; render(); } }, 'OK, open the earlier entry') : null,
        st.retry ? h('div', { class: 'row', style: 'margin:8px 0' }, h('button', { class: 'btn sm', type: 'button', onclick: function () { j.fatal = null; syncAll(true); render(true); } }, 'Try again'), h('button', { class: 'btn sm ghost', type: 'button', onclick: function () { OB.jobs = OB.jobs.filter(function (x) { return x !== j; }); jobDel(j); S.done = null; S.tab = 'add'; render(); } }, 'Discard and re-enter')) : null,
        sent ? note('info', e.paidBy === 'PENDING' ? 'The committee will arrange the payment to the supplier.' : 'The committee will check it and pay you back. If anything is needed you will see it under “My entries”.') : null),
      e.paidBy === 'PENDING' ? waBlock(e.amount, e.category, e.remarks, e.supplier && e.supplier.phone) : null),
      h('div', { class: 'sticky navb' }, h('div', { class: 'row2' }, mine, again))));
  }
  function wizard() {
    if (S.done) return doneView();
    if (S.upd) return h('div', { class: 'wiz' }, updateView());
    if (!W) W = newW(); autoCalc();
    return h('div', { class: 'wiz' }, fit([st1, st2, st3, st4, st5, st6][W.step - 1]()));
  }
  /* one screen: heading on top, buttons at the bottom, the middle part takes the rest (and scrolls inside itself only if a lot of files are added) */
  function fit(root) {
    var kids = [].slice.call(root.children), head = kids[0], nav = kids.filter(function (c) { return c.classList && c.classList.contains('navb'); })[0], body = h('div', { class: 'wbody' });
    kids.forEach(function (c) { if (c !== head && c !== nav) body.appendChild(c); });
    head.classList.add('shead'); root.className = 'step'; root.removeAttribute('style'); root.replaceChildren.apply(root, [head, body].concat(nav ? [nav] : [])); return root;
  }

  /* add more to an existing entry (bill later, reply to a question, supplier details) */
  function updateView() {
    var e = S.entries.filter(function (x) { return x.id === S.upd; })[0]; if (!e) { S.upd = null; return wizard(); }
    var add = [], thumbs = h('div', { class: 'thumbs' }), msg = h('div');
    var inp = h('input', { type: 'file', accept: 'image/*,application/pdf', multiple: true, hidden: true });
    function draw() { thumbs.replaceChildren.apply(thumbs, add.map(function (f, i) { return h('div', { class: 'th' }, f.url ? h('img', { src: f.url, alt: '' }) : h('span', null, 'PDF'), h('button', { type: 'button', onclick: function () { add.splice(i, 1); draw(); } }, '×')); })); }
    inp.addEventListener('change', function () { [].slice.call(inp.files).reduce(function (p, f) { return p.then(function () { return toFile(f).then(function (r) { add.push(r); draw(); }); }).catch(function (x) { msg.replaceChildren(note('err', x.message)); }); }, Promise.resolve()); inp.value = ''; });
    var pend = e.paidBy === 'PENDING', sp = e.supplier || {};
    var sn = h('input', { type: 'text', value: sp.name || '', placeholder: 'Supplier name' }), sph = h('input', { type: 'tel', inputmode: 'numeric', maxlength: 10, value: sp.phone || '', placeholder: 'Supplier phone / GPay' }), su = h('input', { type: 'text', value: sp.upi || '', placeholder: 'Supplier UPI ID' });
    var amt = h('input', { type: 'number', inputmode: 'decimal', step: '0.01', value: e.amount, class: 'amt' }), nt = h('textarea', { placeholder: 'Message to the committee (optional)' }, e.note || '');
    var go2 = h('button', { type: 'button', class: 'btn' }, 'Save');
    go2.onclick = function () {
      busy(go2, true, 'Saving…'); var kind = (e.status === 'QUERY' || !pend) ? 'bill' : 'bill';
      var entry = { amount: amt.value, note: nt.value }; if (pend) entry.supplier = { name: sn.value, phone: sph.value, upi: su.value, bank: sp.bank || '' };
      var jid = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      var job = { jid: jid, type: 'update', mobile: S.me.mobile, entry: entry, id: e.id, files: add.map(function (f, i) { return { key: jid + '-' + i, name: f.name, mime: f.mime, kind: 'bill', blob: f.blob, done: false }; }) };
      OB.jobs.push(job); S.upd = null; S.entry = e.id; S.tab = 'list';
      jobSave(job).then(function () { render(); syncAll(true); });
    };
    return h('div', { style: 'max-width:620px;margin:0 auto' }, h('h2', { class: 'big' }, e.id + ' – add details'),
      e.status === 'QUERY' ? note('warn', 'Committee asks: ' + (e.query || '')) : null,
      h('div', { class: 'card' }, h('div', { class: 'two' }, (function () { var i2 = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true }); i2.addEventListener('change', function () { [].slice.call(i2.files).forEach(function (f) { toFile(f).then(function (r) { add.push(r); draw(); }); }); i2.value = ''; }); return h('span', null, i2, h('button', { type: 'button', class: 'btn big', onclick: function () { i2.click(); } }, t('📷 Take a photo'))); })(),
        h('span', null, inp, h('button', { type: 'button', class: 'btn big ghost', onclick: function () { inp.click(); } }, t('🖼️ Choose from gallery / PDF')))), thumbs,
        pend ? [h('label', { class: 'f' }, t('Supplier name')), sn, h('label', { class: 'f' }, t("Supplier's phone / GPay")), sph, h('label', { class: 'f' }, t('UPI ID') + ' (optional)'), su] : null,
        h('label', { class: 'f' }, t('Total amount (₹)')), amt, h('label', { class: 'f' }, 'Note'), nt, msg),
      h('div', { class: 'sticky navb' }, h('div', { class: 'row2' }, h('button', { type: 'button', class: 'btn ghost back', onclick: function () { S.upd = null; S.tab = 'list'; render(); } }, t('Back')), go2)));
  }

  /* ====================== shell, login, my entries ====================== */
  var TABS = [['add', '＋', 'Add spending'], ['list', '📋', 'My entries'], ['how', 'ℹ️', 'How it works']];
  function shell() {
    var on = !!S.tok;
    document.getElementById('who').hidden = !on; document.getElementById('tabs').hidden = !on; document.body.classList.toggle('nonav', !on);
    document.getElementById('switch').textContent = t('Not me'); barDraw();
    if (!on) return;
    document.getElementById('whoName').textContent = S.me.name;
    var q = S.entries.filter(function (e) { return e.status === 'QUERY'; }).length, nav = document.getElementById('tabs');
    nav.replaceChildren.apply(nav, TABS.map(function (x) {
      return h('button', { type: 'button', role: 'tab', 'aria-selected': S.tab === x[0] ? 'true' : 'false', onclick: function () { S.tab = x[0]; S.upd = null; S.entry = null; S.done = null; render(); } },
        h('span', { class: 'ic' }, x[1]), t(x[2]), x[0] === 'list' && q ? h('span', { class: 'bdg' }, q) : null);
    }));
  }
  document.getElementById('switch').onclick = function () { logout(); };
  function howBlock() {
    var steps = [['📷', 'Upload', 'Photos of receipts, bills or WhatsApp messages. The amount is read for you.'], ['✍️', 'Choose', 'Auction / Tournament / Other, a few words about it, and whether you paid or payment is pending.'], ['✅', 'Submit', 'Done. The committee checks it and pays you (or the supplier).']];
    return h('div', { class: 'card' }, h('h3', null, t('How it works')), h('div', { class: 'how' }, steps.map(function (s, i) { return h('div', { class: 's' }, h('div', { class: 'big' }, s[0]), h('b', null, (i + 1) + '. ' + s[1]), h('span', { class: 'small muted' }, s[2])); })),
      h('div', { class: 'note info' }, 'No password. Use the same name and mobile number every time.'));
  }
  function howView() { return h('div', null, howBlock(), h('button', { class: 'btn', type: 'button', onclick: function () { S.tab = 'add'; render(); } }, '＋ ' + t('Add spending'))); }
  function loginView() {
    var saved = {}; try { saved = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) {}
    var name = h('input', { type: 'text', autocomplete: 'name', value: saved.name || '', placeholder: 'e.g. Krishnadas M N' });
    var mob = h('input', { type: 'tel', inputmode: 'numeric', maxlength: 10, autocomplete: 'tel-national', value: saved.mobile || '', placeholder: '10-digit mobile' });
    var msg = h('div'), go1 = h('button', { class: 'btn', type: 'button' }, t('Continue') + ' →');
    function submit() {
      msg.replaceChildren(); busy(go1, true, 'Please wait…');
      post({ fn: 'login', name: name.value, mobile: mob.value }).then(function (r) {
        S.tok = r.token; S.me = { name: r.name, mobile: r.mobile }; S.heads = r.heads; S.entries = r.entries; S.today = istToday(); W = null; jobsLoad().then(function () { syncAll(); });
        try { localStorage.setItem(LS, JSON.stringify(S.me)); localStorage.setItem(ST, r.token); } catch (e) {}
        S.tab = r.entries.some(function (e) { return e.status === 'QUERY'; }) ? 'list' : 'add'; render();
      }).catch(function (e) { msg.appendChild(note('err', e.message)); busy(go1, false, t('Continue') + ' →'); });
    }
    go1.onclick = submit; [name, mob].forEach(function (i) { i.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); }); });
    return h('div', { class: 'login' },
      h('div', { class: 'card' }, h('h2', { class: 'big' }, S.ml ? 'KNPL-ന് വേണ്ടി പണം ചെലവാക്കിയോ?' : 'Paid something for KNPL?'), h('p', { class: 'muted', style: 'margin:0 0 14px' }, S.ml ? 'ഇവിടെ രേഖപ്പെടുത്തുക – ഒന്നും മറക്കില്ല. പാസ്‌വേഡ് വേണ്ട.' : 'Note it here so it is never forgotten. No password.'),
        h('label', { class: 'f' }, t('Your name')), name, h('label', { class: 'f' }, t('Mobile number')), mob, msg, h('div', { style: 'margin-top:16px' }, go1)),
      howBlock());
  }
  function logout() { S.tok = null; S.me = null; S.entries = []; W = null; S.done = null; S.upd = null; try { localStorage.removeItem(ST); } catch (e) {} S.tab = 'add'; render(); }
  function refresh() { return call('me').then(function (r) { S.entries = r.entries; S.heads = r.heads; }); }

  function titleOf(e) { return e.flow === 2 ? ((e.category || '') ? ({ AUCTION: 'Auction', TOURNAMENT: 'Tournament', OTHER: 'Other' })[e.category] + ' – ' : '') + (e.remarks || '') : (e.headName || ''); }
  function flowOf(e) {
    var steps = [['Registered', 'REGISTERED'], ['Checked', 'READY'], ['Claim raised', 'TOKEN_RAISED'], ['Closed', 'CLOSED']], idx = { REGISTERED: 0, QUERY: 0, READY: 1, TOKEN_RAISED: 2, CLOSED: 3 }[e.status];
    return h('div', { class: 'flow' }, steps.map(function (s, i) { return h('div', { class: (i <= idx ? 'on' : '') + (i === idx ? ' cur' : '') }, s[0]); }));
  }
  function listView() {
    var es = S.entries, f = S.flt, wide = window.matchMedia('(min-width:900px)').matches;
    if (!S.entry && wide && es.length) S.entry = (es.filter(function (e) { return e.status === 'QUERY'; })[0] || es[0]).id;
    var open = es.filter(function (e) { return e.status !== 'VOID'; }), total = open.reduce(function (s, e) { return s + e.amount; }, 0);
    var groups = { all: es, reply: es.filter(function (e) { return e.status === 'QUERY'; }), wait: es.filter(function (e) { return e.status === 'REGISTERED' || e.status === 'READY'; }), done: es.filter(function (e) { return e.status === 'TOKEN_RAISED' || e.status === 'CLOSED'; }) };
    var queued = OB.jobs.filter(function (j) { return !j.finished && j.type === 'add' && !j.id; }).map(function (j) { var st = jobState(j); return note(st.c, inr(j.entry.amount) + ' · ' + (j.entry.remarks || '') + ' — ' + st.t); });
    var chips = h('div', { class: 'chips', style: 'margin-bottom:12px' }, [['all', 'All'], ['reply', 'Reply needed'], ['wait', 'With committee'], ['done', 'Claim raised']].map(function (c) {
      return h('button', { type: 'button', class: 'chip sm' + (f === c[0] ? ' on' : ''), onclick: function () { S.flt = c[0]; render(); } }, c[1] + ' (' + groups[c[0]].length + ')'); }));
    var rows = groups[f].map(function (e) {
      return h('button', { class: 'ent' + (S.entry === e.id ? ' on' : ''), type: 'button', onclick: function () { S.entry = e.id; render(); } },
        h('div', { class: 'row sb' }, h('span', { class: 't' }, inr(e.amount)), h('span', { class: 'pill s-' + e.status }, STAT[e.status] || e.status)),
        h('div', { class: 'small' }, e.id + ' · ' + dmy(e.date) + ' · ' + titleOf(e)), e.paidBy ? h('div', { class: 'muted small' }, e.paidBy === 'PENDING' ? '⏳ Payment pending' + (e.paidTo ? ' · ' + e.paidTo : '') : '✅ I paid') : (e.paidTo ? h('div', { class: 'muted small' }, 'To: ' + e.paidTo) : null),
        e.status === 'QUERY' && e.query ? h('div', { class: 'small', style: 'color:var(--amber);margin-top:4px' }, '❓ ' + e.query) : null); });
    var listCol = h('div', null, h('div', { class: 'tot' }, h('div', { class: 'muted small' }, t('You paid') + ' (' + open.length + ' ' + (open.length === 1 ? 'entry' : 'entries') + ')'), h('b', null, inr(total))), queued, chips,
      rows.length ? rows : h('div', { class: 'card muted' }, es.length ? 'Nothing in this group.' : 'No entries yet. Tap “Add spending”.'));
    var sel = es.filter(function (e) { return e.id === S.entry; })[0];
    if (!wide && sel) return detailView(sel, true);
    return h('div', { class: 'split list' }, listCol, wide ? h('div', { class: 'aside' }, sel ? detailView(sel, false) : h('div', { class: 'card muted' }, 'Select an entry to see its details.')) : null);
  }
  function detailView(e, back) {
    var live = e.status === 'REGISTERED' || e.status === 'QUERY' || e.status === 'READY', msg = h('div'), voidBox = h('div'), po = e.payout, sp = e.supplier;
    var kv = [['Amount', inr(e.amount)], ['Date', dmy(e.date)], e.category ? ['Category', ({ AUCTION: 'Auction', TOURNAMENT: 'Tournament', OTHER: 'Other' })[e.category]] : ['Head', e.headName], e.remarks ? ['Remarks', e.remarks] : (e.purpose ? ['Purpose', e.purpose] : null),
      e.paidBy ? ['Who paid', e.paidBy === 'PENDING' ? 'Payment pending (KNPL pays the supplier)' : 'I paid (KNPL pays me back)'] : ['Paid by', (MODES.filter(function (m) { return m[0] === e.mode; })[0] || [0, e.mode])[1]],
      po ? ['Pay me on', ({ GPAY: 'GPay ', UPI: 'UPI ', BANK: 'Bank a/c ' })[po.kind] + po.value + (po.ifsc ? ' · ' + po.ifsc : '')] : null,
      sp ? ['Supplier', (sp.name || '–') + (sp.phone ? ' · ' + sp.phone : '') + (sp.upi ? ' · ' + sp.upi : '')] : (e.paidTo ? ['Paid to', e.paidTo] : null),
      e.informedBy ? ['Asked by', e.informedBy] : null, e.note ? ['Note', e.note] : null, e.tokenRef ? ['Claim no.', e.tokenRef] : null,
      e.status === 'VOID' && e.voidReason ? ['Cancelled because', e.voidReason + (e.voidBy ? ' (committee)' : '')] : null].filter(Boolean);
    var files = (e.files || []).map(function (f) { return h('a', { class: 'fl', href: f.u, target: '_blank', rel: 'noopener' }, ({ receipt: '🧾 Payment receipt', bill: '📄 Bill / quote', other: '💬 Other' })[f.k] + ' – ' + f.n); });
    function askVoid() {
      var r = h('input', { type: 'text', placeholder: 'Reason, e.g. entered twice' }), go3 = h('button', { class: 'btn red sm', type: 'button' }, 'Cancel this entry');
      go3.onclick = function () { busy(go3, true); call('void', { id: e.id, reason: r.value }).then(refresh).then(function () { S.entry = null; render(); }).catch(function (x) { busy(go3, false); msg.replaceChildren(note('err', x.message)); }); };
      voidBox.replaceChildren(h('div', { style: 'margin-top:10px' }, h('label', { class: 'f' }, 'Why cancel?'), r, h('div', { style: 'margin-top:10px' }, go3)));
    }
    return h('div', null,
      back ? h('button', { class: 'btn ghost sm', type: 'button', style: 'margin-bottom:10px', onclick: function () { S.entry = null; render(); } }, '← All entries') : null,
      h('div', { class: 'card' }, h('div', { class: 'row sb' }, h('h2', { style: 'margin:0' }, e.id), h('span', { class: 'pill s-' + e.status }, STAT[e.status] || e.status)),
        e.status !== 'VOID' ? h('div', { style: 'margin:10px 0 4px' }, flowOf(e)) : null,
        e.status === 'QUERY' ? note('warn', 'Committee asks: ' + (e.query || '') + ' — please add the details using the button below.') : null,
        h('dl', { class: 'kv', style: 'margin-top:12px' }, kv.map(function (r) { return [h('dt', null, r[0]), h('dd', null, r[1])]; })),
        h('h4', { style: 'margin:14px 0 4px' }, t('Proofs')), files.length ? files : h('div', { class: 'muted small' }, 'No files yet.'), msg),
      e.paidBy === 'PENDING' && live ? waBlock(e.amount, e.category, e.remarks, sp && sp.phone) : null,
      live ? h('button', { class: 'btn', type: 'button', onclick: function () { S.upd = e.id; S.tab = 'add'; render(); } }, e.status === 'QUERY' ? '✍️ Reply – add details / file' : '＋ Add bill / file / details') : (e.status === 'VOID' ? null : note('info', 'This entry can no longer be edited. Please contact the Finance team for changes.')),
      (e.status === 'REGISTERED' || e.status === 'QUERY') ? h('button', { class: 'btn ghost', style: 'margin-top:8px', type: 'button', onclick: askVoid }, 'Cancel this entry') : null, voidBox);
  }

  function render(keepScroll) {
    shell(); var y = window.scrollY;
    var node = !S.tok ? loginView() : S.tab === 'add' ? wizard() : S.tab === 'list' ? listView() : howView();
    var ae = document.activeElement, ph = ae && ae.placeholder, wasInput = ae && /INPUT|TEXTAREA/.test(ae.tagName) && ae.type !== 'file';
    app.replaceChildren(node);
    if (keepScroll === true) { window.scrollTo(0, y); if (wasInput && ph) { var n = [].slice.call(app.querySelectorAll('input,textarea')).filter(function (x) { return x.placeholder === ph; })[0]; if (n) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch (e) {} } } } else window.scrollTo(0, 0);
  }
  function langBtn() { var b = document.getElementById('lang'); b.textContent = S.ml ? 'English' : 'മലയാളം'; }
  document.getElementById('lang').onclick = function () { S.ml = !S.ml; try { localStorage.setItem('knpl7_spend_ml', S.ml ? '1' : '0'); } catch (e) {} langBtn(); render(true); };
  window.addEventListener('resize', (function (tm) { return function () { clearTimeout(tm); tm = setTimeout(function () { if (S.tok && S.tab === 'list') render(); }, 250); }; })());

  function start() {
    langBtn(); S.today = istToday(); var tok = null, me = null; try { tok = localStorage.getItem(ST); me = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) {}
    if ('serviceWorker' in navigator) { try { navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (e) {} }
    if (!tok || !me) { render(); return; }
    S.tok = tok; S.me = { name: me.name, mobile: me.mobile }; S.tab = 'add';
    render();                                         // show the form at once, check the session in the background
    jobsLoad().then(function () { syncAll(); });
    call('me').then(function (r) { S.me = { name: r.name, mobile: r.mobile }; S.entries = r.entries; if (r.entries.some(function (e) { return e.status === 'QUERY'; }) && !W) S.tab = 'list'; render(true); })
      .catch(function (e) { if (e.code === 'SESSION') { S.tok = null; try { localStorage.removeItem(ST); } catch (x) {} render(); } });
  }
  if (!API || API === '/spend') app.replaceChildren(note('err', 'This page is not connected yet.')); else start();
})();
