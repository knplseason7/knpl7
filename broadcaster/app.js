/* KNPL-7 Broadcaster Questionnaire - supplier form */
(function () {
  'use strict';
  var CFG = window.BQ_CONFIG || {}, S = window.BQ.sections, root = document.getElementById('root');
  var KEY = 'bq_draft_v1';
  var DEMO = !CFG.API_URL || /[?&]demo=1/.test(location.search);
  var st = { step: -1, a: {}, files: { proof: [], datasheets: [] }, sid: uid(), errors: {}, badSteps: {}, sent: null, busy: false };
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

  /* ---------- draft save ---------- */
  var saveT;
  function save(flash) {
    try { localStorage.setItem(KEY, JSON.stringify({ a: st.a, step: st.step, sid: st.sid, t: Date.now() })); } catch (e) {}
    if (flash) { var el = $('#savedMsg'); if (el) { el.textContent = 'Saved on this device'; clearTimeout(saveT); saveT = setTimeout(function () { el.textContent = ''; }, 2200); } }
  }
  function load() {
    try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.a) { st.a = d.a; st.sid = d.sid || st.sid; st.step = typeof d.step === 'number' ? d.step : -1; return true; } } catch (e) {}
    return false;
  }
  function clearDraft() { try { localStorage.removeItem(KEY); } catch (e) {} }
  var resumed = load();
  st.a.__files_proof = 0; st.a.__files_datasheets = 0;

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
  function validateStep(i) {
    var bad = {}, first = null;
    S[i].fields.forEach(function (f) { var m = fieldError(f); if (m) { bad[f.id] = m; if (!first) first = f.id; } else delete st.errors[f.id]; });
    Object.keys(bad).forEach(function (k) { st.errors[k] = bad[k]; });
    st.badSteps[i] = !!first;
    return first;
  }

  /* ---------- rendering helpers ---------- */
  function qno(f) { var n = 0; for (var i = 0; i < S.length; i++) for (var j = 0; j < S[i].fields.length; j++) { var g = S[i].fields[j]; if (!g.showIf || g.id === f.id) n++; if (g.id === f.id) return f.showIf ? '' : n; } return ''; }
  function helpBlock(f) {
    if (!f.help) return null;
    var box = h('div', { class: 'help', hidden: true, id: 'help_' + f.id });
    box.innerHTML = '<p><b>Why we ask:</b> ' + esc(f.help.why) + '</p>' + (f.help.good ? '<p><b>What a good answer looks like:</b> ' + esc(f.help.good) + '</p>' : '') + (f.help.eg ? '<p><b>Example:</b> ' + esc(f.help.eg) + '</p>' : '');
    return box;
  }
  function labelRow(f, box) {
    var n = qno(f);
    var lab = h('label', { class: 'fl', for: 'f_' + f.id }, [n ? h('span', { class: 'qn' }, [n + '.']) : null, ' ' + f.label, f.required ? h('span', { class: 'req', 'aria-hidden': 'true' }, ['*']) : h('span', { class: 'opt' }, ['optional'])]);
    var kids = [lab];
    if (f.help) kids.push(h('button', { type: 'button', class: 'hbtn', 'aria-expanded': 'false', 'aria-controls': 'help_' + f.id, 'aria-label': 'Help for this question', title: 'Help', onclick: function () { var b = this, open = b.getAttribute('aria-expanded') === 'true'; b.setAttribute('aria-expanded', open ? 'false' : 'true'); box.hidden = open; } }, ['?']));
    return h('div', { class: 'ql' }, kids);
  }
  function setVal(f, v) { st.a[f.id] = v; clearErr(f); autosave(); }
  var autoT; function autosave() { clearTimeout(autoT); autoT = setTimeout(function () { save(true); }, 600); }
  function clearErr(f) { if (st.errors[f.id]) { delete st.errors[f.id]; var q = document.getElementById('q_' + f.id); if (q) { q.classList.remove('err'); var m = q.querySelector('.emsg'); if (m) m.remove(); } } }
  function showCond() { S[st.step].fields.forEach(function (f) { var q = document.getElementById('q_' + f.id); if (!q || !f.showIf) return; q.hidden = !window.BQ.shown(f, st.a); }); }

  function control(f) {
    var id = 'f_' + f.id, v = st.a[f.id];
    var t = f.type;
    if (t === 'textarea') return h('textarea', { id: id, rows: f.rows || 3, placeholder: f.placeholder || '', oninput: function () { setVal(f, this.value); } }, [v || '']);
    if (t === 'select') {
      var sel = h('select', { id: id, onchange: function () { setVal(f, this.value); var o = document.getElementById('oth_' + f.id); if (o) o.hidden = !(this.value === 'Other'); } }, [h('option', { value: '' }, ['Select…'])].concat(f.options.map(function (o) { return h('option', { value: o }, [o]); })));
      sel.value = v || '';
      var wrap = h('div', null, [sel]);
      if (f.options.indexOf('Other') >= 0) { var oi = h('input', { type: 'text', id: 'oth_' + f.id, placeholder: 'Please write the details', value: st.a[f.id + '_other'] || '', hidden: v !== 'Other', style: 'margin-top:8px', oninput: function () { st.a[f.id + '_other'] = this.value; clearErr(f); autosave(); } }); wrap.appendChild(oi); }
      return wrap;
    }
    if (t === 'radio') return h('div', { class: 'pills', role: 'radiogroup' }, f.options.map(function (o, i) {
      var inp = h('input', { type: 'radio', name: id, value: o, id: i ? null : id, checked: v === o, onchange: function () { setVal(f, o); showCond(); } });
      return h('label', { class: 'pill' }, [inp, h('span', null, [o])]); }));
    if (t === 'multi') return h('div', { class: 'pills multi' }, f.options.map(function (o, i) {
      var inp = h('input', { type: 'checkbox', value: o, id: i ? null : id, checked: (v || []).indexOf(o) >= 0, onchange: function () { var cur = (st.a[f.id] || []).slice(), k = cur.indexOf(o); if (this.checked && k < 0) cur.push(o); if (!this.checked && k >= 0) cur.splice(k, 1); setVal(f, cur); } });
      return h('label', { class: 'pill' }, [inp, h('span', null, [o])]); }));
    if (t === 'table') return tableCtl(f);
    if (t === 'file') return fileCtl(f);
    var attrs = { id: id, type: t === 'number' ? 'text' : t, inputmode: t === 'number' ? 'decimal' : (t === 'tel' ? 'tel' : null), placeholder: f.placeholder || '', value: v == null ? '' : v, autocomplete: t === 'email' ? 'email' : (t === 'tel' ? 'tel' : 'off'),
      oninput: function () { setVal(f, this.value); }, onblur: function () { if (t === 'url' && this.value && !/^https?:\/\//i.test(this.value.trim())) { this.value = 'https://' + this.value.trim(); setVal(f, this.value); } } };
    var inp2 = h('input', attrs);
    if (f.unit) return h('div', { class: 'unitwrap' }, [inp2, h('span', { class: 'unit' }, [f.unit])]);
    return inp2;
  }
  function tableCtl(f) {
    var cols = f.cols, nrows = f.fixedRows ? f.fixedRows.length : f.rows, rows = st.a[f.id] || (st.a[f.id] = []);
    for (var i = 0; i < nrows; i++) if (!rows[i]) rows[i] = {};
    var tpl = (f.fixedRows ? '1.2fr ' : '') + cols.map(function (c) { return c.type === 'number' ? '.6fr' : '1fr'; }).join(' ');
    var box = h('div', { class: 'tbl', id: 'f_' + f.id });
    var head = h('div', { class: 'tr th', style: 'grid-template-columns:' + tpl }, (f.fixedRows ? [h('div', null, ['Item'])] : []).concat(cols.map(function (c) { return h('div', null, [c.label]); })));
    box.appendChild(head);
    for (var r = 0; r < nrows; r++) (function (r) {
      var row = h('div', { class: 'tr', style: 'grid-template-columns:' + tpl });
      if (f.fixedRows) row.appendChild(h('div', { class: 'lab' }, [f.fixedRows[r]]));
      cols.forEach(function (c) {
        var cell = h('div', null, [h('div', { class: 'cl' }, [c.label])]);
        var ctl;
        if (c.type === 'select') { ctl = h('select', { 'aria-label': c.label, onchange: function () { rows[r][c.id] = this.value; clearErr(f); autosave(); } }, [h('option', { value: '' }, ['Select…'])].concat(c.options.map(function (o) { return h('option', { value: o }, [o]); }))); ctl.value = rows[r][c.id] || ''; }
        else { ctl = h('input', { type: 'text', inputmode: c.type === 'number' ? 'decimal' : (c.type === 'tel' ? 'tel' : null), 'aria-label': (f.fixedRows ? f.fixedRows[r] + ' ' : 'Row ' + (r + 1) + ' ') + c.label, placeholder: c.placeholder || '', value: rows[r][c.id] || '', oninput: function () { rows[r][c.id] = this.value; clearErr(f); autosave(); }, onblur: function () { if (c.type === 'url' && this.value && !/^https?:\/\//i.test(this.value.trim())) { this.value = 'https://' + this.value.trim(); rows[r][c.id] = this.value; } } }); }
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
    var dz = h('div', { class: 'dz' }, [h('p', null, ['Tap to choose files. Photos, screenshots or PDF. Up to ' + f.max + ' files, 4 MB each. (Files are not kept if you close the page, so attach them in one sitting.)']), h('button', { type: 'button', class: 'btn sec sm', onclick: function () { inp.click(); } }, ['Choose files']), inp]);
    renderFiles(f, list);
    return h('div', { id: 'dzwrap_' + f.id }, [dz, msg, list]);
  }
  function renderFiles(f, list) {
    list.innerHTML = '';
    st.files[f.group].forEach(function (x, i) {
      var it = h('div', { class: 'fi' }, [x.mime.indexOf('image') === 0 ? h('img', { src: 'data:' + x.mime + ';base64,' + x.data, alt: '' }) : h('span', { class: 'badge mid' }, ['PDF']), h('span', { class: 'nm' }, [x.name + ' (' + Math.round(x.size / 1024) + ' KB)']),
        h('button', { type: 'button', class: 'btn link', onclick: function () { st.files[f.group].splice(i, 1); st.a['__files_' + f.group] = st.files[f.group].length; renderFiles(f, list); } }, ['Remove'])]);
      list.appendChild(it);
    });
    st.a['__files_' + f.group] = st.files[f.group].length;
  }
  function addFiles(f, fl, list, msg) {
    msg.hidden = true; var arr = Array.prototype.slice.call(fl), bad = [];
    var chain = Promise.resolve();
    arr.forEach(function (file) { chain = chain.then(function () {
      if (st.files[f.group].length >= f.max) { bad.push('You can attach up to ' + f.max + ' files.'); return; }
      return processFile(file).then(function (x) { st.files[f.group].push(x); }).catch(function (e) { bad.push(file.name + ': ' + e.message); }); }); });
    chain.then(function () { renderFiles(f, list); clearErr(f); if (bad.length) { msg.textContent = bad.join(' '); msg.hidden = false; } });
  }
  function processFile(file) {
    return new Promise(function (res, rej) {
      var isImg = /^image\//.test(file.type), isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
      if (!isImg && !isPdf) return rej(new Error('please choose a photo, screenshot or PDF.'));
      var fr = new FileReader();
      fr.onerror = function () { rej(new Error('could not read the file.')); };
      fr.onload = function () {
        if (isPdf) { if (file.size > MAXB) return rej(new Error('PDF is larger than 4 MB. Please send a smaller file.')); var b = String(fr.result).split(',')[1]; return res({ name: file.name, mime: 'application/pdf', size: file.size, data: b }); }
        var img = new Image();
        img.onerror = function () { rej(new Error('this image type is not supported. Please use JPG or PNG.')); };
        img.onload = function () {
          var mx = 1800, sc = Math.min(1, mx / Math.max(img.width, img.height)), cv = document.createElement('canvas');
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

  /* ---------- screens ---------- */
  function stepper() {
    var steps = S.map(function (s, i) { return h('button', { type: 'button', class: 'st' + (st.step === i ? ' on' : '') + (st.badSteps[i] ? ' bad' : (i < st.step || window.BQ.pct(st.a, s.id) === 100 && i !== st.step ? ' done' : '')), onclick: function () { go(i); }, 'aria-label': 'Step ' + (i + 1) + ': ' + s.short }, [h('i', null, [st.badSteps[i] ? '!' : String(i + 1)]), h('span', null, [s.short])]); });
    steps.push(h('button', { type: 'button', class: 'st' + (st.step === S.length ? ' on' : ''), onclick: function () { go(S.length); }, 'aria-label': 'Review and submit' }, [h('i', null, ['✓']), h('span', null, ['Review'])]));
    var total = S.length + 1, pctv = Math.round((Math.max(st.step, 0)) * 100 / total);
    return h('div', { class: 'stepper' }, [h('div', { class: 'steps' }, steps), h('div', { class: 'bar' }, [h('b', { style: 'width:' + pctv + '%' })]),
      h('div', { class: 'stepinfo' }, [h('span', null, [st.step < S.length ? 'Step ' + (st.step + 1) + ' of ' + total + ': ' + S[st.step].short : 'Final step: review and submit']), h('span', { id: 'savedMsg', class: 'saved' })])]);
  }
  function go(i) {
    if (st.step >= 0 && st.step < S.length && i > st.step) validateStep(st.step); /* flag, do not block jumping */
    st.step = i; save(); render(); window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }
  function welcome() {
    root.innerHTML = '';
    var hero = h('section', { class: 'card hero' }, [h('h2', null, ['Be the live voice of KNPL-7']),
      h('p', null, ['Thank you for your interest in broadcasting the Kerala Namboodiris Premier League, Season 7. Please answer the questions in this form. We will use your answers to compare broadcasters on quality, reliability and reach, and to award the broadcast.']),
      h('div', { class: 'chips' }, [h('span', { class: 'chip' }, ['About 25 minutes']), h('span', { class: 'chip' }, ['8 short steps']), h('span', { class: 'chip' }, ['Help on every question']), h('span', { class: 'chip' }, ['Your answers are confidential'])])]);
    root.appendChild(hero);
    var facts = h('section', { class: 'card' }, [h('h3', null, ['The event at a glance']), h('div', { class: 'facts' }, [
      fact('11 to 14 Feb 2027', 'Four match days'), fact('47 matches', 'League, quarterfinals, semifinals, Final'), fact('2 grounds', 'FISAT Ground and Boundary Grounds, Angamaly'), fact('16 teams', 'In two pools, played in parallel'), fact('7:30 AM to 6 PM', 'Daily, no floodlights')])]);
    root.appendChild(facts);
    var ready = h('section', { class: 'card' }, [h('h3', null, ['Keep these ready']), h('ul', { class: 'tick' }, [h('li', null, ['Your YouTube Studio analytics screenshots (average and peak viewers, subscribers)']), h('li', null, ['Your equipment list with make, model and firmware or software versions']), h('li', null, ['Internet uplink details for backup and speed']), h('li', null, ['Links to two recent cricket streams you produced']), h('li', null, ['Your total price for the full scope'])]),
      h('p', { class: 'small muted', style: 'margin:10px 0 0' }, ['Tap the ? next to any question for an explanation and an example. Your answers are saved on this device as you type, so you can close the page and come back.'])]);
    root.appendChild(ready);
    if (CFG.DEADLINE) root.appendChild(h('div', { class: 'note warn', style: 'margin-bottom:16px' }, ['Please submit by ' + CFG.DEADLINE + '.']));
    var btns = h('div', { class: 'nav' }, [h('span'), h('div', { class: 'r' }, [resumed && st.step >= 0 ? h('button', { class: 'btn sec big', onclick: function () { go(st.step); } }, ['Continue where I stopped']) : null, h('button', { class: 'btn big', onclick: function () { go(0); } }, [resumed ? 'Start again' : 'Start the questionnaire'])])]);
    if (resumed) btns.querySelector('.btn.big:last-child').onclick = function () { if (confirm('Clear your saved answers and start again?')) { st.a = { __files_proof: 0, __files_datasheets: 0 }; st.files = { proof: [], datasheets: [] }; clearDraft(); resumed = false; go(0); } };
    root.appendChild(btns);
    if (DEMO) root.appendChild(h('div', { class: 'note info small', style: 'margin-top:14px' }, ['Preview mode: submissions are not sent anywhere.']));
  }
  function fact(a, b) { return h('div', { class: 'fact' }, [h('b', null, [a]), h('span', null, [b])]); }
  function stepView() {
    var s = S[st.step];
    root.innerHTML = ''; root.appendChild(stepper());
    var card = h('section', { class: 'card' }, [h('h2', null, [s.title]), h('p', { class: 'lead' }, [s.intro])]);
    s.fields.forEach(function (f) {
      var box = helpBlock(f), wrap = h('div', { class: 'q' + (st.errors[f.id] ? ' err' : ''), id: 'q_' + f.id, hidden: !window.BQ.shown(f, st.a) });
      wrap.appendChild(labelRow(f, box)); if (box) wrap.appendChild(box);
      var c = h('div', { class: 'in' }, [control(f)]); wrap.appendChild(c);
      if (st.errors[f.id]) wrap.appendChild(h('div', { class: 'emsg' }, [st.errors[f.id]]));
      if (f.showIf) wrap.classList.add('cond');
      card.appendChild(wrap);
    });
    root.appendChild(card);
    var last = st.step === S.length - 1;
    root.appendChild(h('div', { class: 'nav' }, [h('button', { class: 'btn sec', onclick: function () { go(st.step - 1 < 0 ? -1 : st.step - 1); } }, ['Back']),
      h('div', { class: 'r' }, [h('button', { class: 'btn sec', onclick: function () { save(true); } }, ['Save']), h('button', { class: 'btn', onclick: next }, [last ? 'Review answers' : 'Next'])])]));
  }
  function next() {
    var first = validateStep(st.step);
    if (first) { render(); var q = document.getElementById('q_' + first); if (q) { q.scrollIntoView({ block: 'center' }); var i = q.querySelector('input,select,textarea,button'); if (i && i.focus) try { i.focus({ preventScroll: true }); } catch (e) {} } return; }
    go(st.step + 1);
  }
  function review() {
    root.innerHTML = ''; root.appendChild(stepper());
    var allBad = [];
    var card = h('section', { class: 'card' }, [h('h2', null, ['Review and submit']), h('p', { class: 'lead' }, ['Check each part. Required questions that are still open are marked. You can go back to any step and change an answer.'])]);
    S.forEach(function (s, i) {
      var p = window.BQ.pct(st.a, s.id), open = []; s.fields.forEach(function (f) { if (f.required && window.BQ.shown(f, st.a) && !window.BQ.hasValue(f, st.a)) open.push(f.label); });
      if (open.length) allBad.push(i);
      card.appendChild(h('div', { class: 'sum' }, [h('div', null, [h('b', null, [(i + 1) + '. ' + s.title]), open.length ? h('div', { class: 'small muted' }, [open.length + ' required question' + (open.length > 1 ? 's' : '') + ' still open']) : null]),
        h('div', null, [h('span', { class: 'badge' + (open.length ? ' no' : '') }, [open.length ? p + '%' : 'Complete']), ' ', h('button', { class: 'btn link', onclick: function () { go(i); } }, [open.length ? 'Fix' : 'Edit'])])]));
    });
    root.appendChild(card);
    var dcard = h('section', { class: 'card' }, [h('h3', null, ['Declaration'])]);
    var chk = h('input', { type: 'checkbox', id: 'decl', checked: !!st.a.decl, onchange: function () { st.a.decl = this.checked; autosave(); } });
    dcard.appendChild(h('label', { class: 'decl', for: 'decl' }, [chk, h('span', null, ['I confirm that the information in this form is true and complete. I understand that KNPL may check it with my references and my channel analytics, and that submitting this form does not commit KNPL to appoint me.'])]));
    var nm = h('input', { type: 'text', id: 'sig', placeholder: 'Full name of the person submitting', value: st.a.sig || '', oninput: function () { st.a.sig = this.value; autosave(); } });
    dcard.appendChild(h('div', { class: 'in', style: 'margin-top:12px' }, [h('label', { class: 'fl', for: 'sig' }, ['Name of the authorised person ', h('span', { class: 'req' }, ['*'])]), nm]));
    dcard.appendChild(h('input', { type: 'text', class: 'hp', name: 'website', tabindex: '-1', autocomplete: 'off', id: 'hp', 'aria-hidden': 'true' }));
    root.appendChild(dcard);
    var msg = h('div', { id: 'subMsg', hidden: true });
    root.appendChild(msg);
    var btn = h('button', { class: 'btn big', id: 'subBtn', onclick: submit }, ['Submit questionnaire']);
    root.appendChild(h('div', { class: 'nav' }, [h('button', { class: 'btn sec', onclick: function () { go(S.length - 1); } }, ['Back']), h('div', { class: 'r' }, [btn])]));
  }
  function say(kind, html) { var m = $('#subMsg'); if (!m) return; m.className = 'note ' + kind; m.style.marginTop = '12px'; m.innerHTML = html; m.hidden = false; m.scrollIntoView({ block: 'center' }); }
  function submit() {
    if (st.busy) return;
    var badIdx = []; S.forEach(function (s, i) { if (validateStep(i)) badIdx.push(i); });
    if (badIdx.length) { say('err', 'Please complete the required questions in step' + (badIdx.length > 1 ? 's ' : ' ') + badIdx.map(function (i) { return i + 1; }).join(', ') + ' before submitting. The steps marked ! need your attention.'); var sb = document.querySelectorAll('.st'); badIdx.forEach(function (i) { if (sb[i]) sb[i].classList.add('bad'); }); return; }
    if (!st.a.decl || !String(st.a.sig || '').trim()) { say('err', 'Please tick the declaration and write the name of the person submitting.'); return; }
    var btn = $('#subBtn'); st.busy = true; btn.disabled = true; btn.textContent = 'Submitting… please wait';
    var files = []; ['proof', 'datasheets'].forEach(function (g) { st.files[g].forEach(function (x) { files.push({ group: g, name: x.name, mime: x.mime, data: x.data }); }); });
    var answers = JSON.parse(JSON.stringify(st.a)); delete answers.decl;
    var payload = { bq: 'submit', sid: st.sid, answers: answers, files: files, hp: ($('#hp') || {}).value || '', ua: navigator.userAgent.slice(0, 120) };
    if (DEMO) { setTimeout(function () { done({ ok: true, ref: 'KNPL7-BRD-DEMO' }); }, 700); return; }
    post(payload, 0).then(done).catch(function (e) { st.busy = false; btn.disabled = false; btn.textContent = 'Submit questionnaire'; say('err', friendly(e)); });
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
    st.busy = false; st.sent = res; clearDraft();
    root.innerHTML = '';
    var co = esc(st.a.co_name || 'your company');
    root.appendChild(h('section', { class: 'card refbox' }, [h('div', { class: 'tickbig' }, ['✓']), h('h2', null, ['Thank you, your questionnaire is submitted']), h('p', { class: 'lead' }, ['We have received the answers of ' + (st.a.co_name || 'your company') + '. Your reference number is']), h('div', { class: 'refno' }, [res.ref]),
      h('p', { class: 'muted small' }, ['A confirmation has been sent to ' + (st.a.ct_email || 'your email') + '. Please keep this number for any follow-up.'])]));
    root.appendChild(h('section', { class: 'card' }, [h('h3', null, ['What happens next']), h('ul', { class: 'tick' }, [h('li', null, ['The KNPL Core Committee reviews all submissions on quality, reliability, reach and commercial terms.']), h('li', null, ['We may watch the streams you linked and call your references.']), h('li', null, ['Shortlisted broadcasters are invited for a call and a test stream.']), h('li', null, ['The broadcaster is awarded by a signed work order.'])]),
      h('div', { class: 'nav' }, [h('span'), h('button', { class: 'btn sec', onclick: function () { window.print(); } }, ['Print or save this page'])])]));
    window.scrollTo(0, 0);
  }
  function render() { if (st.step < 0) { welcome(); } else if (st.step >= S.length) { review(); } else { stepView(); } if (CFG.CONTACT) { var f = $('#foot'); if (f && f.textContent.indexOf(CFG.CONTACT) < 0) f.textContent += ' ' + CFG.CONTACT; } }
  render();
})();
