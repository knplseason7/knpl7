/* KNPL-7 Broadcaster Questionnaire - supplier form (screen-fit pages, colour-coded sections) */
(function () {
  'use strict';
  var CFG = window.BQ_CONFIG || {}, S = window.BQ.sections, NS = S.length;
  var app = document.getElementById('app'), stage = document.getElementById('stage');
  var KEY = 'bq_draft_v2';
  var DEMO = !CFG.API_URL || /[?&]demo=1/.test(location.search);
  /* sec: -1 welcome, 0..NS-1 sections, NS review, NS+1 submit, NS+2 done */
  var st = { sec: -1, key: null, pg: 0, a: {}, files: { proof: [], datasheets: [] }, sid: uid(), errors: {}, bad: {}, sent: null, busy: false, dir: 1 };
  var META = [
    { ic: '🏢', c: '#d9701a', cs: '#fff0df' }, { ic: '📡', c: '#0b7f75', cs: '#dff5f2' }, { ic: '🏆', c: '#3b63d0', cs: '#e5ecfd' }, { ic: '🎬', c: '#d63b52', cs: '#fde6ea' },
    { ic: '🎥', c: '#7c4dcc', cs: '#eee7fb' }, { ic: '🛡️', c: '#1a8a55', cs: '#ddf5e8' }, { ic: '📦', c: '#b27800', cs: '#fcf0cc' }, { ic: '💰', c: '#d6347f', cs: '#fde3ef' },
    { ic: '✅', c: '#0b1a38', cs: '#e6eaf5' }
  ];
  var WEL = { c: '#d9701a', cs: '#fff0df' };
  function uid() { return 'S' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function $(sel, el) { return (el || document).querySelector(sel); }
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === 'class') el.className = v; else if (k === 'html') el.innerHTML = v; else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v); }
    (kids || []).forEach(function (c) { if (c == null) return; el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var QN = {}; (function () { var n = 0; S.forEach(function (s) { s.fields.forEach(function (f) { if (!f.showIf) QN[f.id] = ++n; }); }); })();

  /* ---------- draft ---------- */
  var saveT, flashT;
  function save(flash) {
    if (st.sec > NS + 1) return;
    try { localStorage.setItem(KEY, JSON.stringify({ a: st.a, sec: st.sec, key: st.key, sid: st.sid, t: Date.now() })); } catch (e) {}
    if (flash) { var el = $('#cheer'); if (el) { el.textContent = 'Saved ✓'; clearTimeout(flashT); flashT = setTimeout(cheerText, 1600); } }
  }
  function load() {
    try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.a) { st.a = d.a; st.sid = d.sid || st.sid; st.sec = (typeof d.sec === 'number' && d.sec >= 0 && d.sec <= NS + 1) ? d.sec : -1; st.key = d.key || null; return true; } } catch (e) {}
    return false;
  }
  function clearDraft() { try { localStorage.removeItem(KEY); } catch (e) {} }
  var resumed = load(); var resumeAt = { sec: st.sec, key: st.key };
  if (resumed && st.sec < 0) resumed = false;
  st.sec = -1; /* always open on the welcome screen; "Continue" jumps back */
  st.a.__files_proof = 0; st.a.__files_datasheets = 0;
  var autoT; function autosave() { clearTimeout(autoT); autoT = setTimeout(function () { save(true); }, 700); }

  /* ---------- validation ---------- */
  function fieldError(f) {
    if (!window.BQ.shown(f, st.a)) return '';
    var v = st.a[f.id];
    if (f.required && !window.BQ.hasValue(f, st.a)) {
      if (f.type === 'file') return 'Please attach at least one file.';
      if (f.type === 'table') return 'Please fill in at least ' + (f.minRows || 1) + ' row' + ((f.minRows || 1) > 1 ? 's' : '') + '.';
      if (f.type === 'select' || f.type === 'radio' || f.type === 'multi') return 'Please choose an option.';
      return 'Please answer this question.';
    }
    if (v == null || v === '') return '';
    var s = String(v).trim();
    if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return 'Please enter a valid email address.';
    if (f.type === 'tel' && s.replace(/\D/g, '').length < 10) return 'Please enter a 10-digit mobile number.';
    if (f.type === 'url' && !/^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(s)) return 'Please enter a full web link, for example https://youtube.com/...';
    if (f.type === 'number') { var n = parseFloat(s.replace(/,/g, '')); if (!isFinite(n)) return 'Please enter a number.'; if (f.min != null && n < f.min) return 'The number cannot be below ' + f.min + '.'; if (f.max != null && n > f.max) return 'The number cannot be above ' + f.max + '.'; }
    if (f.type === 'select' && /Other$/.test(String(v)) && f.options.indexOf('Other') >= 0 && !String(st.a[f.id + '_other'] || '').trim()) return 'Please write the details for "Other".';
    return '';
  }
  function validateSection(i) {
    var first = null;
    S[i].fields.forEach(function (f) { var m = fieldError(f); if (m) { st.errors[f.id] = m; if (!first) first = f.id; } else delete st.errors[f.id]; });
    st.bad[i] = !!first; return first;
  }

  /* ---------- controls ---------- */
  function setVal(f, v) { st.a[f.id] = v; clearErr(f); autosave(); updateMeter(); }
  function clearErr(f) { if (st.errors[f.id]) { delete st.errors[f.id]; var q = document.getElementById('q_' + f.id); if (q) { q.classList.remove('err'); var m = q.querySelector('.emsg'); if (m) m.remove(); } } }
  function paintErr(f, msg) {
    var q = document.getElementById('q_' + f.id); if (!q) return;
    q.classList.add('err'); var m = q.querySelector('.emsg'); if (m) m.remove();
    q.appendChild(h('div', { class: 'emsg', role: 'alert' }, [msg]));
    q.classList.remove('shake'); void q.offsetWidth; q.classList.add('shake');
  }
  function showCond(items) { items.forEach(function (it) { if (it.f.showIf) { var q = document.getElementById('q_' + it.f.id); if (q) q.hidden = !window.BQ.shown(it.f, st.a); } }); }
  var curItems = [];

  function control(f) {
    var id = 'f_' + f.id, v = st.a[f.id], t = f.type;
    if (t === 'textarea') return h('textarea', { id: id, rows: f.rows || 3, placeholder: f.placeholder || '', oninput: function () { setVal(f, this.value); } }, [v || '']);
    if (t === 'select') {
      var sel = h('select', { id: id, onchange: function () { setVal(f, this.value); var o = document.getElementById('oth_' + f.id); if (o) o.hidden = !(this.value === 'Other'); } }, [h('option', { value: '' }, ['Select…'])].concat(f.options.map(function (o) { return h('option', { value: o }, [o]); })));
      sel.value = v || '';
      var wrap = h('div', null, [sel]);
      if (f.options.indexOf('Other') >= 0) wrap.appendChild(h('input', { type: 'text', id: 'oth_' + f.id, placeholder: 'Please write the details', value: st.a[f.id + '_other'] || '', hidden: v !== 'Other', style: 'margin-top:8px', oninput: function () { st.a[f.id + '_other'] = this.value; clearErr(f); autosave(); } }));
      return wrap;
    }
    if (t === 'radio') return h('div', { class: 'pills', role: 'radiogroup' }, f.options.map(function (o, i) {
      var inp = h('input', { type: 'radio', name: id, value: o, id: i ? null : id, checked: v === o, onchange: function () { setVal(f, o); showCond(curItems); } });
      return h('label', { class: 'pill' }, [inp, h('span', null, [o])]); }));
    if (t === 'multi') return h('div', { class: 'pills multi' }, f.options.map(function (o, i) {
      var inp = h('input', { type: 'checkbox', value: o, id: i ? null : id, checked: (v || []).indexOf(o) >= 0, onchange: function () { var cur = (st.a[f.id] || []).slice(), k = cur.indexOf(o); if (this.checked && k < 0) cur.push(o); if (!this.checked && k >= 0) cur.splice(k, 1); setVal(f, cur); } });
      return h('label', { class: 'pill' }, [inp, h('span', null, [o])]); }));
    if (t === 'file') return fileCtl(f);
    var attrs = { id: id, type: t === 'number' ? 'text' : t, inputmode: t === 'number' ? 'decimal' : (t === 'tel' ? 'tel' : null), placeholder: f.placeholder || '', value: v == null ? '' : v, autocomplete: t === 'email' ? 'email' : (t === 'tel' ? 'tel' : 'off'),
      enterkeyhint: 'next', oninput: function () { setVal(f, this.value); }, onblur: function () { if (t === 'url' && this.value && !/^https?:\/\//i.test(this.value.trim())) { this.value = 'https://' + this.value.trim(); setVal(f, this.value); } } };
    var inp2 = h('input', attrs);
    if (f.unit) return h('div', { class: 'unitwrap' }, [inp2, h('span', { class: 'unit' }, [f.unit])]);
    return inp2;
  }
  function tableCtl(f, from, to) {
    var cols = f.cols, nrows = f.fixedRows ? f.fixedRows.length : f.rows, rows = st.a[f.id] || (st.a[f.id] = []);
    for (var i = 0; i < nrows; i++) if (!rows[i]) rows[i] = {};
    var tpl = (f.fixedRows ? '1.2fr ' : '') + cols.map(function (c) { return c.type === 'number' ? '.6fr' : '1fr'; }).join(' ');
    var box = h('div', { class: 'tbl', id: 'f_' + f.id + '_' + from });
    box.appendChild(h('div', { class: 'tr th', style: 'grid-template-columns:' + tpl }, (f.fixedRows ? [h('div', null, ['Item'])] : []).concat(cols.map(function (c) { return h('div', null, [c.label]); }))));
    for (var r = from; r < to; r++) (function (r) {
      var row = h('div', { class: 'tr' + (f.fixedRows ? '' : ' nolab'), style: 'grid-template-columns:' + tpl });
      if (f.fixedRows) row.appendChild(h('div', { class: 'lab' }, [f.fixedRows[r]]));
      cols.forEach(function (c) {
        var cell = h('div', null, [h('div', { class: 'cl' }, [c.label])]), ctl;
        if (c.type === 'select') { ctl = h('select', { 'aria-label': c.label, onchange: function () { rows[r][c.id] = this.value; clearErr(f); autosave(); updateMeter(); } }, [h('option', { value: '' }, [c.label])].concat(c.options.map(function (o) { return h('option', { value: o }, [o]); }))); ctl.value = rows[r][c.id] || ''; }
        else { ctl = h('input', { type: 'text', inputmode: c.type === 'number' ? 'decimal' : (c.type === 'tel' ? 'tel' : null), 'aria-label': (f.fixedRows ? f.fixedRows[r] + ' ' : 'Row ' + (r + 1) + ' ') + c.label, placeholder: c.placeholder || c.label, value: rows[r][c.id] || '', oninput: function () { rows[r][c.id] = this.value; clearErr(f); autosave(); updateMeter(); }, onblur: function () { if (c.type === 'url' && this.value && !/^https?:\/\//i.test(this.value.trim())) { this.value = 'https://' + this.value.trim(); rows[r][c.id] = this.value; } } }); }
        cell.appendChild(ctl); row.appendChild(cell);
      });
      box.appendChild(row);
    })(r);
    return box;
  }

  /* ---------- files ---------- */
  var MAXB = 4 * 1024 * 1024;
  function fileCtl(f) {
    var list = h('div', { class: 'flist' }), msg = h('div', { class: 'emsg', hidden: true });
    var inp = h('input', { type: 'file', id: 'f_' + f.id, multiple: true, accept: f.accept || '', hidden: true, onchange: function () { addFiles(f, this.files, list, msg); this.value = ''; } });
    var dz = h('div', { class: 'dz' }, [h('p', null, ['Photos, screenshots or PDF. Up to ' + f.max + ' files, 4 MB each. Files are not kept if you close the page, so attach them in one sitting.']), h('button', { type: 'button', class: 'btn sm', onclick: function () { inp.click(); } }, ['📎 Choose files']), inp]);
    renderFiles(f, list);
    return h('div', { id: 'dzwrap_' + f.id }, [dz, msg, list]);
  }
  function renderFiles(f, list) {
    list.innerHTML = '';
    st.files[f.group].forEach(function (x, i) {
      list.appendChild(h('div', { class: 'fi' }, [x.mime.indexOf('image') === 0 ? h('img', { src: 'data:' + x.mime + ';base64,' + x.data, alt: '' }) : h('span', { class: 'badge mid' }, ['PDF']), h('span', { class: 'nm' }, [x.name + ' (' + Math.round(x.size / 1024) + ' KB)']),
        h('button', { type: 'button', class: 'btn link', onclick: function () { st.files[f.group].splice(i, 1); renderFiles(f, list); updateMeter(); } }, ['Remove'])]));
    });
    st.a['__files_' + f.group] = st.files[f.group].length;
  }
  function addFiles(f, fl, list, msg) {
    msg.hidden = true; var arr = Array.prototype.slice.call(fl), bad = [], chain = Promise.resolve();
    arr.forEach(function (file) { chain = chain.then(function () {
      if (st.files[f.group].length >= f.max) { bad.push('You can attach up to ' + f.max + ' files.'); return; }
      return processFile(file).then(function (x) { st.files[f.group].push(x); }).catch(function (e) { bad.push(file.name + ': ' + e.message); }); }); });
    chain.then(function () { renderFiles(f, list); clearErr(f); updateMeter(); if (bad.length) { msg.textContent = bad.join(' '); msg.hidden = false; } });
  }
  function processFile(file) {
    return new Promise(function (res, rej) {
      var isImg = /^image\//.test(file.type), isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
      if (!isImg && !isPdf) return rej(new Error('please choose a photo, screenshot or PDF.'));
      var fr = new FileReader();
      fr.onerror = function () { rej(new Error('could not read the file.')); };
      fr.onload = function () {
        if (isPdf) { if (file.size > MAXB) return rej(new Error('PDF is larger than 4 MB. Please send a smaller file.')); return res({ name: file.name, mime: 'application/pdf', size: file.size, data: String(fr.result).split(',')[1] }); }
        var img = new Image();
        img.onerror = function () { rej(new Error('this image type is not supported. Please use JPG or PNG.')); };
        img.onload = function () {
          var sc = Math.min(1, 1800 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
          cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
          var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
          var q = 0.82, url = cv.toDataURL('image/jpeg', q); while (url.length * 0.75 > MAXB && q > 0.4) { q -= 0.1; url = cv.toDataURL('image/jpeg', q); }
          if (url.length * 0.75 > MAXB) return rej(new Error('image is too large even after shrinking.'));
          res({ name: file.name.replace(/\.[^.]+$/, '') + '.jpg', mime: 'image/jpeg', size: Math.round(url.length * 0.75), data: url.split(',')[1] });
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  /* ---------- fitting questions to the screen ---------- */
  var GAP = 14;
  function dims() {
    var cw = stage.clientWidth || window.innerWidth, ch = stage.clientHeight || (window.innerHeight - 200);
    return { w: Math.min(cw, 1000) - 32 - 37, h: ch - 71, two: cw >= 760, mob: cw < 700 };
  }
  function isWide(f) {
    if (f.type === 'textarea' || f.type === 'multi' || f.type === 'file') return true;
    if (f.label.length > 62) return true;
    if (f.type === 'radio') { var t = 0; f.options.forEach(function (o) { t += o.length; }); if (t > 34) return true; }
    return false;
  }
  function layoutH(items, two) {
    var tot = 0, open = null;
    items.forEach(function (it) {
      if (!two || it.wide) { if (open) { tot += open.h + GAP; open = null; } tot += it.h + GAP; }
      else if (open) { tot += Math.max(open.h, it.h) + GAP; open = null; } else open = it;
    });
    if (open) tot += open.h + GAP;
    return tot - GAP;
  }
  /* one question block, used for the real page and for off-screen measuring */
  function buildQ(it) {
    var f = it.f, d = it.d;
    var wrap = h('div', { class: 'q' + (f.showIf ? ' cond' : '') + (it.wide ? ' wide' : '') + (st.errors[f.id] && !(f.type === 'table' && !it.last) ? ' err' : ''), id: 'q_' + f.id, hidden: it.measure ? false : !window.BQ.shown(f, st.a) });
    var lbl = f.label + (it.from != null && it.n > (it.to - it.from) ? '  (items ' + (it.from + 1) + ' to ' + it.to + ' of ' + it.n + ')' : '');
    var n = QN[f.id];
    var lab = h('label', { class: 'fl', for: 'f_' + f.id }, [n ? h('span', { class: 'qn' }, [String(n)]) : null, lbl, f.required ? h('span', { class: 'req', 'aria-hidden': 'true' }, ['*']) : h('span', { class: 'opt' }, ['optional'])]);
    wrap.appendChild(h('div', { class: 'ql' }, [lab, f.help ? h('button', { type: 'button', class: 'hbtn', 'aria-label': 'Help for this question', title: 'Help', onclick: function () { helpSheet(f); } }, ['?']) : null]));
    wrap.appendChild(f.type === 'table' ? tableCtl(f, it.from, it.to) : control(f));
    if (!it.measure && st.errors[f.id] && (f.type !== 'table' || it.last)) wrap.appendChild(h('div', { class: 'emsg' }, [st.errors[f.id]]));
    return wrap;
  }
  var pgCache = {};
  function pagesFor(si) {
    var d = dims(), ck = si + '|' + Math.round(d.w / 16) + 'x' + Math.round(d.h / 16);
    if (pgCache[ck]) return pgCache[ck];
    var s = S[si], colN = d.two ? Math.floor((d.w - 16) / 2) : d.w;
    var box = h('div', { style: 'position:fixed;left:-9999px;top:0;visibility:hidden;pointer-events:none' });
    document.body.appendChild(box);
    function measure(it, width) { var cell = h('div', { style: 'width:' + width + 'px' }, [buildQ(it)]); box.appendChild(cell); var ht = cell.offsetHeight; box.removeChild(cell); return ht; }
    var groups = [], introH = Math.ceil(s.intro.length * 6.9 / d.w) * 20 + 14;
    s.fields.forEach(function (f) {
      var wide = isWide(f), cw = (wide || !d.two) ? d.w : colN;
      if (f.type === 'table') {
        var nrows = f.fixedRows ? f.fixedRows.length : f.rows;
        var h1 = measure({ f: f, from: 0, to: 1, n: nrows, last: false, measure: true }, d.w), h2 = nrows > 1 ? measure({ f: f, from: 0, to: 2, n: nrows, last: false, measure: true }, d.w) : h1 + 60;
        var rowH = Math.max(40, h2 - h1), head = h1 - rowH;
        var cap = Math.max(1, Math.floor((d.h - 54 - head - 14 - (groups.length === 0 ? introH : 0)) / rowH));
        for (var r = 0; r < nrows; r += cap) groups.push({ tbl: true, items: [{ f: f, from: r, to: Math.min(nrows, r + cap), last: r + cap >= nrows, n: nrows, h: head + Math.min(cap, nrows - r) * rowH, wide: true }] });
      } else {
        var it = { f: f, wide: wide, cond: !!f.showIf, measure: true }; it.h = measure(it, cw);
        if (f.showIf && groups.length && !groups[groups.length - 1].tbl) groups[groups.length - 1].items.push(it); else groups.push({ items: [it] });
      }
    });
    document.body.removeChild(box);
    /* pack groups into pages; then even them out so no page is left nearly empty */
    function pack(limit) {
      var out = [], cur = [];
      function flush() { if (cur.length) { out.push({ items: cur }); cur = []; } }
      groups.forEach(function (g) {
        var avail = Math.min(limit, d.h - 54 - 8) - (out.length === 0 ? introH : 0);
        if (g.tbl) { flush(); out.push({ items: g.items }); return; }
        if (cur.length && layoutH(cur.concat(g.items), d.two) > avail) flush();
        cur = cur.concat(g.items);
      });
      flush(); return out;
    }
    var full = d.h - 54 - 8, pages = pack(full), want = pages.length;
    for (var L = full - 12; L > 150; L -= 12) { var t = pack(L); if (t.length === want) pages = t; else if (t.length > want) break; }
    pages.forEach(function (p) { p.key = p.items[0].f.id + ':' + (p.items[0].from || 0); });
    pgCache[ck] = pages; return pages;
  }
  function pageIndex(pages, key) { for (var i = 0; i < pages.length; i++) { for (var j = 0; j < pages[i].items.length; j++) { var it = pages[i].items[j]; if (it.f.id + ':' + (it.from || 0) === key) return i; } } return 0; }

  /* ---------- shell: theme, tabs, header, bar ---------- */
  function theme(i) { var m = (i >= 0 && i <= NS) ? META[i] : (i === NS + 1 ? META[NS] : WEL); var r = document.documentElement.style; r.setProperty('--c', m.c); r.setProperty('--cs', m.cs); }
  var tabRow = $('#tabrow'), tabEls = [];
  (function buildTabs() {
    S.forEach(function (s, i) {
      var b = h('button', { type: 'button', class: 'tab', style: '--tc:' + META[i].c + ';--tcs:' + META[i].cs, 'aria-label': 'Section ' + (i + 1) + ': ' + s.title, onclick: function () { gotoSec(i); } }, [h('span', { class: 'ic', 'aria-hidden': 'true' }, [META[i].ic]), h('span', null, [s.short])]);
      tabEls.push(b); tabRow.appendChild(b);
    });
    var r = h('button', { type: 'button', class: 'tab', style: '--tc:' + META[NS].c + ';--tcs:' + META[NS].cs, 'aria-label': 'Review and submit', onclick: function () { gotoSec(NS); } }, [h('span', { class: 'ic', 'aria-hidden': 'true' }, [META[NS].ic]), h('span', null, ['Review'])]);
    tabEls.push(r); tabRow.appendChild(r);
  })();
  function secPct(i) { return window.BQ.pct(st.a, S[i].id); }
  function overall() { var t = 0; S.forEach(function (s, i) { t += secPct(i); }); return Math.round(t / NS); }
  function cheerMsg(p) { return p >= 100 ? 'All set! 🎉' : p >= 75 ? 'Almost there! 🙌' : p >= 50 ? 'Over halfway! 💪' : p >= 25 ? 'Going great! 👏' : p > 0 ? 'Great start! 🌟' : 'Let\'s begin ✨'; }
  function cheerText() { var el = $('#cheer'); if (el) el.textContent = cheerMsg(overall()); }
  function updateMeter() {
    var p = overall(); $('#pct').textContent = p + '%'; $('#pbar').style.width = p + '%'; cheerText();
    tabEls.forEach(function (b, i) { if (i < NS) { var done = secPct(i) === 100; b.classList.toggle('done', done && !st.bad[i]); b.classList.toggle('bad', !!st.bad[i]); } });
  }
  function updateTabs() {
    tabEls.forEach(function (b, i) { var on = st.sec === i; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    var on = tabEls[Math.min(st.sec, NS)]; if (on && st.sec >= 0 && on.scrollIntoView) { try { var left = on.offsetLeft - (tabRow.clientWidth - on.offsetWidth) / 2; tabRow.scrollTo({ left: left, behavior: 'smooth' }); } catch (e) { tabRow.scrollLeft = on.offsetLeft - 20; } }
  }
  var backB = $('#back'), nextB = $('#next');
  backB.addEventListener('click', goBack); nextB.addEventListener('click', goNext);
  function setBar(pages, idx) {
    var dots = $('#dots'); dots.innerHTML = '';
    if (st.sec < NS) { pages.forEach(function (p, i) { dots.appendChild(h('i', { class: i === idx ? 'on' : (i < idx ? 'dn' : '') })); }); $('#midt').textContent = 'Part ' + (idx + 1) + ' of ' + pages.length + ' · ' + S[st.sec].short; }
    else if (st.sec === NS) { dots.innerHTML = ''; $('#midt').textContent = 'Review your answers'; }
    else { dots.innerHTML = ''; $('#midt').textContent = 'Last step!'; }
    var lastPg = st.sec < NS && idx === pages.length - 1;
    nextB.textContent = st.sec >= NS + 1 ? '' : (lastPg ? (st.sec === NS - 1 ? 'Review ✓' : 'Next: ' + S[st.sec + 1].short + ' →') : (st.sec === NS ? 'Continue →' : 'Next →'));
    nextB.hidden = st.sec >= NS + 1;
  }

  /* ---------- navigation ---------- */
  function go(sec, key, dir) { st.sec = sec; st.key = key || null; st.dir = dir || 1; save(); render(); }
  function gotoSec(i) { if (st.sec === i) return; go(i, null, i > st.sec ? 1 : -1); }
  function goBack() {
    if (st.sec === 0) { var P = pagesFor(0), i = pageIndex(P, st.key); if (i > 0) return go(0, P[i - 1].key, -1); return go(-1, null, -1); }
    if (st.sec > 0 && st.sec < NS) { var P2 = pagesFor(st.sec), i2 = pageIndex(P2, st.key); if (i2 > 0) return go(st.sec, P2[i2 - 1].key, -1); var pv = pagesFor(st.sec - 1); return go(st.sec - 1, pv[pv.length - 1].key, -1); }
    if (st.sec === NS) { var L = pagesFor(NS - 1); return go(NS - 1, L[L.length - 1].key, -1); }
    if (st.sec === NS + 1) return go(NS, null, -1);
  }
  function checkPage(pg) {
    var first = null;
    pg.items.forEach(function (it) {
      if (it.f.type === 'table' && !it.last) return;
      var m = fieldError(it.f);
      if (m) { st.errors[it.f.id] = m; paintErr(it.f, m); if (!first) first = it.f.id; } else { delete st.errors[it.f.id]; }
    });
    st.bad[st.sec] = S[st.sec].fields.some(function (f) { return st.errors[f.id]; });
    return first;
  }
  function goNext() {
    if (st.sec >= 0 && st.sec < NS) {
      var P = pagesFor(st.sec), i = pageIndex(P, st.key), first = checkPage(P[i]);
      if (first) { updateMeter(); var q = document.getElementById('q_' + first); if (q) { q.scrollIntoView({ block: 'center', behavior: 'smooth' }); var inp = q.querySelector('input:not([type=radio]):not([type=checkbox]),select,textarea'); if (inp && window.matchMedia('(hover:hover)').matches) try { inp.focus({ preventScroll: true }); } catch (e) {} } toast('Please complete the highlighted question' + (P[i].items.length > 1 ? 's' : '') + ' 👆'); return; }
      if (i < P.length - 1) return go(st.sec, P[i + 1].key, 1);
      if (secPct(st.sec) === 100) toast('🎉 ' + S[st.sec].short + ' done! ' + (st.sec < NS - 1 ? 'On to ' + S[st.sec + 1].short + '.' : 'Time to review.'));
      return go(st.sec + 1, null, 1);
    }
    if (st.sec === NS) return go(NS + 1, null, 1);
  }
  var toastT;
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 2300); }

  /* ---------- sheet (help and checklist) ---------- */
  var sbg = $('#sheetbg'), sheet = $('#sheet'), lastFocus = null;
  function openSheet(html, focusBtn) { lastFocus = document.activeElement; sheet.innerHTML = html; sbg.hidden = false; var b = sheet.querySelector('.btn'); if (b) { b.addEventListener('click', closeSheet); b.focus(); } }
  function closeSheet() { sbg.hidden = true; sheet.innerHTML = ''; if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  sbg.addEventListener('click', function (e) { if (e.target === sbg) closeSheet(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sbg.hidden) closeSheet(); });
  function helpSheet(f) {
    var hp = f.help || {};
    openSheet('<h3>Need a hand?</h3><p class="qt">' + esc(f.label) + '</p>' +
      (hp.why ? '<div class="hb"><em>💡</em><p><b>Why we ask</b>' + esc(hp.why) + '</p></div>' : '') +
      (hp.good ? '<div class="hb"><em>✅</em><p><b>What a good answer looks like</b>' + esc(hp.good) + '</p></div>' : '') +
      (hp.eg ? '<div class="hb"><em>✏️</em><p><b>Example</b>' + esc(hp.eg) + '</p></div>' : '') + '<button type="button" class="btn">Got it</button>');
  }

  /* ---------- screens ---------- */
  function swap(node, cls) { stage.innerHTML = ''; node.style.setProperty('--dx', (st.dir < 0 ? -14 : 14) + 'px'); stage.appendChild(node); stage.scrollTop = 0; }
  function render() {
    var s = st.sec; app.className = (s < 0 || s > NS + 1) ? 'mode-w' : ''; theme(s); updateTabs(); $('#meter').hidden = s < 0;
    updateMeter();
    if (s < 0) welcome(); else if (s < NS) pageView(); else if (s === NS) reviewView(); else if (s === NS + 1) submitView(); else doneView();
  }
  function pageView() {
    var si = st.sec, s = S[si], P = pagesFor(si), idx = pageIndex(P, st.key), pg = P[idx], d = dims();
    st.key = pg.key; curItems = pg.items;
    var card = h('section', { class: 'card' }, [h('div', { class: 'ph' }, [h('div', { class: 'pb', 'aria-hidden': 'true' }, [META[si].ic]), h('h2', null, [s.title]), P.length > 1 ? h('span', { class: 'part' }, [(idx + 1) + ' / ' + P.length]) : null])]);
    if (idx === 0) card.appendChild(h('p', { class: 'intro' }, [s.intro]));
    var grid = h('div', { class: 'fields' + (d.two ? ' two' : '') });
    pg.items.forEach(function (it) { grid.appendChild(buildQ(it)); });
    card.appendChild(grid);
    var page = h('div', { class: 'page' }, [card]); swap(page);
    setBar(P, idx);
    /* Enter moves forward from single-line boxes */
    grid.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && /^(text|email|tel|url)$/.test(e.target.type)) { e.preventDefault(); e.target.blur(); goNext(); } });
    if (window.matchMedia('(hover:hover)').matches) { var f1 = grid.querySelector('.q:not([hidden]) input:not([type=radio]):not([type=checkbox]):not([hidden]),.q:not([hidden]) textarea'); if (f1 && !f1.value) try { f1.focus({ preventScroll: true }); } catch (e) {} }
  }
  function welcome() {
    var facts = [['11 – 14 Feb 2027', 'Four match days', '#fff0df'], ['47 matches', 'League to the Final', '#dff5f2'], ['2 grounds', 'FISAT Ground and Boundary Grounds, Angamaly', '#e5ecfd'], ['16 teams', 'Two pools, played in parallel', '#fde6ea'], ['7:30 AM – 6 PM', 'Daily, no floodlights', '#eee7fb']];
    var hero = h('section', { class: 'hero' }, [h('div', { class: 'herocard' }, [
      h('div', { class: 'hk' }, ['Kerala Namboodiris Premier League · Season 7']), h('h2', null, ['Be the live voice of KNPL-7 🎙️']),
      h('p', null, ['Thank you for your interest in broadcasting KNPL-7. Please answer a few short sections. We compare broadcasters on quality, reliability and reach, then award the broadcast.']),
      h('div', { class: 'chips' }, [h('span', { class: 'chip' }, ['⏱ About 20 minutes']), h('span', { class: 'chip' }, ['8 short sections']), h('span', { class: 'chip' }, ['? Help on every question']), h('span', { class: 'chip' }, ['🔒 Confidential'])]),
      h('div', { class: 'facts' }, facts.map(function (f) { var el = h('div', { class: 'fact', style: '--fc:' + f[2] }, [h('b', null, [f[0]]), h('span', null, [f[1]])]); return el; })),
      h('div', { class: 'cta' }, ctas()),
      DEMO ? h('p', { class: 'pv' }, ['Preview mode: nothing you enter is sent anywhere.']) : (CFG.DEADLINE ? h('p', { class: 'pv' }, ['Please submit by ' + CFG.DEADLINE + '.']) : null)])]);
    swap(hero);
  }
  function ctas() {
    var keep = h('button', { class: 'btn sec', onclick: ready }, ['What to keep ready']);
    if (!resumed) return [h('button', { class: 'btn big', onclick: function () { go(0, null, 1); } }, ['Start now →']), keep];
    return [h('button', { class: 'btn big', onclick: function () { go(resumeAt.sec, resumeAt.key, 1); } }, ['Continue where I stopped →']),
      h('button', { class: 'btn sec', onclick: function () { if (confirm('Clear your saved answers and start again?')) { st.a = { __files_proof: 0, __files_datasheets: 0 }; st.files = { proof: [], datasheets: [] }; st.errors = {}; st.bad = {}; clearDraft(); resumed = false; go(0, null, 1); } } }, ['Start again']), keep];
  }
  function ready() {
    openSheet('<h3>Keep these ready</h3><p class="qt">They make the questionnaire quick to finish.</p><ul><li>YouTube Studio analytics screenshots (average and peak viewers, subscribers)</li><li>Equipment list with make, model and firmware or software versions</li><li>Internet uplink details for the main line and the backup</li><li>Links to two recent cricket streams you produced</li><li>Your total price for the full scope</li></ul><p class="qt" style="margin:6px 0 0">Tap the <b>?</b> beside any question for an explanation and an example. Your answers are saved on this device as you type, so you can close the page and return.</p><button type="button" class="btn">Got it</button>');
  }
  function reviewView() {
    var open = 0;
    var sums = h('div', { class: 'sums' }, S.map(function (s, i) {
      var p = secPct(i), miss = 0; s.fields.forEach(function (f) { if (f.required && window.BQ.shown(f, st.a) && !window.BQ.hasValue(f, st.a)) miss++; }); open += miss;
      return h('button', { type: 'button', class: 'sum', style: '--sc:' + META[i].cs + ';--sk:' + META[i].c, onclick: function () { go(i, null, -1); } }, [h('span', { class: 'sb' }, [META[i].ic]), h('span', { class: 'tx' }, [h('b', null, [(i + 1) + '. ' + s.short]), h('small', null, [miss ? miss + ' open · tap to fix' : 'Complete ✓']), h('div', { class: 'mb' }, [h('u', { style: 'width:' + p + '%' })])]), h('span', { class: 'badge' + (miss ? ' no' : '') }, [miss ? p + '%' : '100%'])]);
    }));
    var head = h('div', { class: 'ph' }, [h('div', { class: 'pb' }, ['✅']), h('h2', null, ['Review your answers'])]);
    var lead = h('p', { class: 'intro' }, [open ? 'Almost there! Tap any section that still has open questions to finish it.' : 'Wonderful, everything is filled in! Tap any section to change an answer, or continue to submit.']);
    swap(h('div', { class: 'page' }, [h('section', { class: 'card' }, [head, lead, sums])])); setBar([], 0);
  }
  function submitView() {
    var chk = h('input', { type: 'checkbox', id: 'decl', checked: !!st.a.decl, onchange: function () { st.a.decl = this.checked; autosave(); } });
    var card = h('section', { class: 'card' }, [h('div', { class: 'ph' }, [h('div', { class: 'pb' }, ['🚀']), h('h2', null, ['Last step, almost done!'])]),
      h('p', { class: 'intro' }, ['Please confirm and send. We read every submission carefully and will be in touch.']),
      h('label', { class: 'decl', for: 'decl' }, [chk, h('span', null, ['I confirm that the information in this form is true and complete. I understand that KNPL may check it with my references and my channel analytics, and that submitting this form does not commit KNPL to appoint me.'])]),
      h('div', { style: 'margin-top:12px' }, [h('label', { class: 'fl', for: 'sig', style: 'margin-bottom:6px' }, ['Name of the authorised person ', h('span', { class: 'req' }, ['*'])]), h('input', { type: 'text', id: 'sig', placeholder: 'Full name of the person submitting', value: st.a.sig || '', autocomplete: 'name', oninput: function () { st.a.sig = this.value; autosave(); } })]),
      h('input', { type: 'text', class: 'hp', name: 'website', tabindex: '-1', autocomplete: 'off', id: 'hp', 'aria-hidden': 'true' }),
      h('div', { id: 'subMsg', hidden: true }),
      h('div', { style: 'margin-top:14px;text-align:center' }, [h('button', { class: 'btn big', id: 'subBtn', onclick: submit }, ['Submit questionnaire 🚀'])])]);
    swap(h('div', { class: 'page' }, [card])); setBar([], 0);
  }
  function say(kind, html) { var m = $('#subMsg'); if (!m) return; m.className = 'note ' + kind; m.innerHTML = html; m.hidden = false; m.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  function submit() {
    if (st.busy) return;
    var bad = []; S.forEach(function (s, i) { if (validateSection(i)) bad.push(i); }); updateMeter();
    if (bad.length) { say('err', 'Please finish the required questions in ' + bad.map(function (i) { return '<b>' + esc(S[i].short) + '</b>'; }).join(', ') + ' before submitting. Those tabs are marked with !. <button type="button" class="btn link" id="gofix">Take me there</button>'); var g = $('#gofix'); if (g) g.onclick = function () { go(bad[0], null, -1); }; return; }
    if (!st.a.decl || !String(st.a.sig || '').trim()) { say('err', 'Please tick the declaration and write the name of the person submitting.'); return; }
    var btn = $('#subBtn'); st.busy = true; btn.disabled = true; btn.textContent = 'Sending… please wait';
    var files = []; ['proof', 'datasheets'].forEach(function (g) { st.files[g].forEach(function (x) { files.push({ group: g, name: x.name, mime: x.mime, data: x.data }); }); });
    var answers = JSON.parse(JSON.stringify(st.a)); delete answers.decl;
    var payload = { bq: 'submit', sid: st.sid, answers: answers, files: files, hp: ($('#hp') || {}).value || '', ua: navigator.userAgent.slice(0, 120) };
    if (DEMO) { setTimeout(function () { done({ ok: true, ref: 'KNPL7-BRD-DEMO' }); }, 700); return; }
    post(payload, 0).then(done).catch(function (e) { st.busy = false; btn.disabled = false; btn.textContent = 'Submit questionnaire 🚀'; say('err', friendly(e)); });
  }
  function post(payload, tries) {
    var ctl = new AbortController(), to = setTimeout(function () { ctl.abort(); }, 120000);
    return fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload), signal: ctl.signal, redirect: 'follow' })
      .then(function (r) { clearTimeout(to); return r.text(); })
      .then(function (t) { var j; try { j = JSON.parse(t); } catch (e) { throw new Error('NONJSON'); } if (!j.ok) throw new Error(j.error || 'FAIL'); return j; })
      .catch(function (e) { clearTimeout(to); if (tries < 2 && (e.name === 'AbortError' || /Failed to fetch|NetworkError|NONJSON|Load failed/i.test(e.message))) return new Promise(function (r) { setTimeout(r, 2500); }).then(function () { return post(payload, tries + 1); }); throw e; });
  }
  function friendly(e) {
    var m = e && e.message || '';
    if (m && !/^(NONJSON|FAIL|Failed to fetch|NetworkError|Load failed|The user aborted|signal is aborted)/i.test(m) && m.length < 400) return esc(m);
    return 'We could not reach our server just now. <b>Your answers are safe on this device.</b> Please check your internet and tap Submit once more. Submitting twice will not create two entries.';
  }
  function done(res) {
    st.busy = false; st.sent = res; clearDraft(); st.sec = NS + 2; st.dir = 1; clearTimeout(toastT); $('#toast').classList.remove('show'); render();
    confetti();
  }
  function doneView() {
    var res = st.sent || {}, steps = [['🔍', 'The Core Committee reviews every submission on quality, reliability, reach and price.', '#fff0df'], ['📺', 'We may watch your linked streams and call your references.', '#dff5f2'], ['📞', 'Shortlisted broadcasters get a call and a test stream.', '#e5ecfd'], ['📝', 'The broadcaster is awarded by a signed work order.', '#fde6ea']];
    swap(h('div', { class: 'done' }, [h('section', { class: 'donecard' }, [h('div', { class: 'tickbig' }, ['✓']), h('h2', null, ['Thank you! Your questionnaire is in 🎉']), h('p', { style: 'margin:0;color:#5d6783' }, ['We have received the answers of ' + (st.a.co_name || 'your company') + '. Your reference number is']), h('div', { class: 'refno' }, [res.ref || '']),
      h('p', { style: 'margin:0;color:#5d6783;font-size:13px' }, ['A confirmation has been sent to ' + (st.a.ct_email || 'your email') + '. Please keep this number for any follow-up.']),
      h('div', { class: 'next4' }, steps.map(function (x) { return h('div', { style: '--nc:' + x[2] }, [h('b', null, [x[0]]), x[1]]); })),
      h('div', { style: 'margin-top:14px' }, [h('button', { class: 'btn sec sm', onclick: function () { window.print(); } }, ['Print or save this page'])])])]));
  }
  function confetti() {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches; if (reduce) return;
    var cv = h('canvas', { id: 'cf', 'aria-hidden': 'true' }); document.body.appendChild(cv);
    var W = cv.width = window.innerWidth, H = cv.height = window.innerHeight, cx = cv.getContext('2d'), cols = ['#d9701a', '#0b7f75', '#3b63d0', '#d63b52', '#7c4dcc', '#d49a00', '#d6347f'], ps = [], t0 = Date.now();
    for (var i = 0; i < 90; i++) ps.push({ x: Math.random() * W, y: -20 - Math.random() * H * .5, vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 3.5, s: 6 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[i % cols.length] });
    (function tick() {
      var el = Date.now() - t0; cx.clearRect(0, 0, W, H);
      ps.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.r += p.vr; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .6); cx.restore(); });
      if (el < 3200) requestAnimationFrame(tick); else cv.remove();
    })();
  }

  /* ---------- resize: re-fit pages, but never while someone is typing ---------- */
  var rzT, rzDirty = false, lastW = window.innerWidth, lastH = window.innerHeight;
  function typing() { var a = document.activeElement; return a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && stage.contains(a); }
  function refit() { if (st.sec < 0 || st.sec >= NS) return; pgCache = {}; var key = st.key; render(); st.key = key; }
  window.addEventListener('resize', function () {
    clearTimeout(rzT); rzT = setTimeout(function () {
      var w = window.innerWidth, hh = window.innerHeight; if (Math.abs(w - lastW) < 30 && Math.abs(hh - lastH) < 60) return;
      if (typing()) { rzDirty = true; return; } lastW = w; lastH = hh; refit();
    }, 250);
  });
  document.addEventListener('focusout', function () { if (rzDirty) setTimeout(function () { if (!typing()) { rzDirty = false; lastW = window.innerWidth; lastH = window.innerHeight; refit(); } }, 350); });
  window.addEventListener('pagehide', function () { if (st.sec >= 0) save(false); });

  render();
})();
