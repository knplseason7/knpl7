/* KNPL-7 Finance Desk – Spending tab. Committee view of the public Spending Ledger (finance/spend/).
 * Uses the Finance Desk session (ftoken) with the Worker's /spend route. */
(function () {
  'use strict';
  var STAT = { REGISTERED: 'Registered', QUERY: 'Query sent', READY: 'Ready for token', TOKEN_RAISED: 'Token raised', CLOSED: 'Closed', VOID: 'Deleted / cancelled' };
  var PILL = { REGISTERED: 'blue', QUERY: 'amber', READY: 'ok', TOKEN_RAISED: 'ok', CLOSED: '', VOID: '' };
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
  function mount(root, o) {
    var url = ((window.FIN_CONFIG || {}).API_URL || '').replace(/\/$/, '') + '/spend';
    var S = { data: null, f: { status: '_open', person: '', head: '', q: '' }, sel: {}, open: null, msg: null, busy: false };
    function call(fn, extra) {
      return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ fn: fn, ftoken: o.token() }, extra || {})) })
        .catch(function () { throw new Error('Could not reach the server.'); }).then(function (r) { return r.json(); })
        .then(function (j) { if (!j.ok) { var e = new Error(j.error || 'Failed.'); e.code = j.code; throw e; } return j.result; });
    }
    function load() { S.busy = true; draw(); call('aList').then(function (r) { S.data = r; S.busy = false; S.msg = null; draw(); }).catch(function (e) { S.busy = false; S.msg = { bad: 1, t: e.message }; if (e.code === 'SESSION' && o.onSession) o.onSession(e.message); draw(); }); }
    function save(id, patch) {
      return call('aUpdate', { id: id, patch: patch }).then(function (r) {
        S.data.entries = S.data.entries.map(function (x) { return x.id === id ? r.entry : x; }); S.msg = { t: id + ' updated.' }; draw();
      }).catch(function (e) { S.msg = { bad: 1, t: e.message }; draw(); });
    }
    function shown() {
      var f = S.f, q = f.q.toLowerCase();
      return S.data.entries.filter(function (e) {
        if (f.status === '_open' ? (e.status === 'VOID' || e.status === 'CLOSED' || e.status === 'TOKEN_RAISED') : f.status && e.status !== f.status) return false;
        if (f.person && e.by.mobile !== f.person) return false;
        if (f.head === 'UNKNOWN' ? e.head !== 'UNKNOWN' : f.head && e.head !== f.head) return false;
        if (q && (e.id + ' ' + e.by.name + ' ' + e.paidTo + ' ' + e.note + ' ' + e.purpose + ' ' + e.headName).toLowerCase().indexOf(q) < 0) return false;
        return true;
      });
    }
    function csv(list) {
      var rows = [['ID', 'Date', 'Person', 'Mobile', 'Amount', 'Mode', 'Head', 'Paid to', 'Asked by', 'Purpose', 'Bill amount', 'Status', 'Token', 'Files']];
      list.forEach(function (e) { rows.push([e.id, e.date, e.by.name, e.by.mobile, e.amount, e.mode, e.headName, e.paidTo, e.informedBy, e.purpose || e.note, e.billAmount || '', e.status, e.tokenRef || '', (e.files || []).map(function (f) { return f.u; }).join(' ')]); });
      var s = rows.map(function (r) { return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
      var a = h('a', { href: URL.createObjectURL(new Blob(['﻿' + s], { type: 'text/csv' })), download: 'knpl7-spending-ledger.csv' }); document.body.appendChild(a); a.click(); a.remove();
    }
    function askMore(e) {
      var m = prompt('What more does ' + e.by.name + ' need to provide for ' + e.id + '? (shown on their page)', e.query || ''); if (m == null) return;
      save(e.id, { query: m, status: 'QUERY' });
    }
    function del(e) {
      var m = prompt('Delete ' + e.id + ' (' + inr(e.amount) + ' by ' + e.by.name + ')? Give the reason. It is hidden from the lists but kept in the audit trail.'); if (m == null) return;
      call('aDelete', { id: e.id, reason: m }).then(function (r) { S.data.entries = S.data.entries.map(function (x) { return x.id === e.id ? r.entry : x; }); S.msg = { t: e.id + ' deleted.' }; draw(); }).catch(function (er) { S.msg = { bad: 1, t: er.message }; draw(); });
    }
    function detail(e) {
      var edit = o.canEdit, head = h('select', { disabled: !edit }, h('option', { value: 'UNKNOWN', selected: e.head === 'UNKNOWN' }, 'UNKNOWN'), o.heads.map(function (x) { return h('option', { value: x.code, selected: e.head === x.code }, x.name); }));
      var q = h('textarea', { rows: 2, placeholder: 'Question to the person (shown on their page)' }, e.query || ''), an = h('textarea', { rows: 2, placeholder: 'Internal note – the person cannot see this' }, e.adminNote || '');
      var tok = h('input', { type: 'text', value: e.tokenRef || '', placeholder: 'Expense token no. (next step)' });
      var bill = h('input', { type: 'number', step: '0.01', value: e.billAmount || '', placeholder: 'Bill amount' });
      var files = (e.files || []).map(function (f) { return h('div', null, h('a', { href: f.u, target: '_blank', rel: 'noopener' }, ({ receipt: 'Receipt', bill: 'Bill / quote', other: 'Other' })[f.k] + ' – ' + f.n), h('span', { class: 'muted small' }, ' ' + String(f.at || '').slice(0, 10))); });
      function st(s) { return h('button', { class: 'btn sm ' + (s === 'READY' ? 'ok' : s === 'QUERY' ? 'sf' : 'ghost'), disabled: !edit || e.status === 'VOID', onclick: function () { save(e.id, { head: head.value, billAmount: bill.value, adminNote: an.value, query: q.value, tokenRef: tok.value, status: s }); } }, s === 'READY' ? 'Mark ready for expense token' : s === 'QUERY' ? 'Ask for more details' : 'Set: ' + STAT[s]); }
      return h('tr', null, h('td', { colspan: 9, style: 'background:var(--surface2)' }, h('div', { class: 'grid g2' },
        h('div', null, h('div', null, h('b', null, e.by.name), ' · ', e.by.mobile), h('div', { class: 'small muted' }, (e.paidBy === 'PENDING' ? 'PAYMENT PENDING – pay the supplier' : 'Paid by ' + e.mode + ' – reimburse the person') + ' · ' + (e.paidTo || '–')),
          e.payout ? h('div', { class: 'small' }, 'Pay to: ' + ({ GPAY: 'GPay ', UPI: 'UPI ', BANK: 'Bank a/c ' })[e.payout.kind] + e.payout.value + (e.payout.ifsc ? ' · ' + e.payout.ifsc : '') + (e.payout.name ? ' · ' + e.payout.name : '')) : null,
          e.supplier ? h('div', { class: 'small' }, 'Supplier: ' + (e.supplier.name || '–') + (e.supplier.phone ? ' · ' + e.supplier.phone : '') + (e.supplier.upi ? ' · ' + e.supplier.upi : '')) : null,
          e.informedBy ? h('div', { class: 'small' }, 'Asked by: ' + e.informedBy) : null, e.purpose ? h('div', { class: 'small' }, 'Purpose: ' + e.purpose) : null, e.note ? h('div', { class: 'small' }, 'Note: ' + e.note) : null,
          h('h4', null, 'Proofs'), files.length ? files : h('div', { class: 'muted small' }, 'No files uploaded.'),
          h('h4', null, 'History'), (e.history || []).slice().reverse().slice(0, 6).map(function (x) { return h('div', { class: 'small muted' }, String(x.at).slice(0, 16) + ' · ' + x.by + ' · ' + x.action + (x.note ? ' – ' + x.note : '')); })),
        h('div', null, h('label', { class: 'small muted' }, 'Head'), head, h('label', { class: 'small muted' }, 'Bill amount'), bill, h('label', { class: 'small muted' }, 'Query'), q, h('label', { class: 'small muted' }, 'Internal note'), an, h('label', { class: 'small muted' }, 'Token ref'), tok,
          h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn sm sf', disabled: !edit || e.status === 'VOID', onclick: function () { save(e.id, { head: head.value, billAmount: bill.value, adminNote: an.value, tokenRef: tok.value }); } }, 'Save'), st('QUERY'), st('READY'), e.status === 'TOKEN_RAISED' || e.status === 'READY' ? st('TOKEN_RAISED') : null, e.status === 'TOKEN_RAISED' ? st('CLOSED') : null)))));
    }
    function draw() {
      root.replaceChildren();
      root.appendChild(h('div', { class: 'card' }, h('div', { class: 'row sp-b' }, h('div', null, h(o.compact ? 'h3' : 'h2', null, o.compact ? 'Spending by individuals – raise an expense token' : 'Spending Ledger'), h('div', { class: 'muted small' }, o.compact ? 'Select the entries of one person and create a single expense token to reimburse them.' : 'Payments made by individuals for KNPL – registered by them on the public page, to be regularised with an expense token.')),
        h('div', { class: 'row' }, h('a', { class: 'btn ghost sm', href: 'spend/', target: '_blank', rel: 'noopener' }, 'Open public page ↗'), h('button', { class: 'btn ghost sm', onclick: load }, 'Refresh')))));
      if (S.msg) root.appendChild(h('div', { class: 'card tight', style: 'color:var(' + (S.msg.bad ? '--red' : '--ok') + ')' }, S.msg.t));
      if (!S.data) { root.appendChild(h('div', { class: 'card muted' }, S.busy ? 'Loading…' : 'No data.')); return; }
      var all = S.data.entries, live = all.filter(function (e) { return e.status !== 'VOID'; }), unk = live.filter(function (e) { return e.head === 'UNKNOWN'; });
      var pend = live.filter(function (e) { return e.status !== 'TOKEN_RAISED' && e.status !== 'CLOSED'; });
      var kp = function (l, v, s) { return h('div', { class: 'kpi' }, h('div', { class: 'l' }, l), h('div', { class: 'v' }, v), s ? h('div', { class: 's' }, s) : null); };
      if (!o.compact) root.appendChild(h('div', { class: 'grid g4', style: 'margin-bottom:14px' }, kp('Awaiting regularisation', inr(pend.reduce(function (s, e) { return s + e.amount; }, 0)), pend.length + ' entries'),
        kp('Head UNKNOWN', String(unk.length), inr(unk.reduce(function (s, e) { return s + e.amount; }, 0))), kp('Queries open', String(live.filter(function (e) { return e.status === 'QUERY'; }).length)), kp('People', String(S.data.people.length), 'have registered spending')));
      var list = shown(), f = S.f;
      var sel = h('select', { onchange: function () { f.status = this.value; draw(); } }, [['', 'All statuses'], ['_open', 'Not yet tokenised']].concat(Object.keys(STAT).map(function (k) { return [k, STAT[k]]; })).map(function (x) { return h('option', { value: x[0], selected: f.status === x[0] }, x[1]); }));
      var ps = h('select', { onchange: function () { f.person = this.value; draw(); } }, h('option', { value: '' }, 'Everyone'), S.data.people.map(function (p) { return h('option', { value: p.mobile, selected: f.person === p.mobile }, p.name + ' (' + p.n + ')'); }));
      var hs = h('select', { onchange: function () { f.head = this.value; draw(); } }, h('option', { value: '' }, 'All heads'), h('option', { value: 'UNKNOWN', selected: f.head === 'UNKNOWN' }, 'UNKNOWN only'), o.heads.map(function (x) { return h('option', { value: x.code, selected: f.head === x.code }, x.name); }));
      var qi = h('input', { type: 'text', placeholder: 'Search…', value: f.q, oninput: function () { f.q = this.value; clearTimeout(S.tm); var el = this; S.tm = setTimeout(function () { draw(); var n = root.querySelector('input[type=text]'); if (n) { n.focus(); n.setSelectionRange(99, 99); } }, 350); } });
      root.appendChild(h('div', { class: 'card tight' }, h('div', { class: 'grid g4' }, sel, ps, hs, qi)));
      var picked = list.filter(function (e) { return S.sel[e.id]; }), ptot = picked.reduce(function (s, e) { return s + e.amount; }, 0);
      root.appendChild(h('div', { class: 'card tight row sp-b' }, h('div', null, h('b', null, picked.length + ' selected'), ' · ' + inr(ptot), picked.length && new Set(picked.map(function (e) { return e.by.mobile; })).size > 1 ? h('span', { class: 'muted small' }, '  (more than one person)') : null),
        h('div', { class: 'row' }, h('button', { class: 'btn ghost sm', onclick: function () { csv(list); } }, 'Export CSV'),
          o.onToken ? h('button', { class: 'btn sf sm', disabled: !picked.length, onclick: function () { o.onToken(picked, function () { S.sel = {}; load(); }); } }, 'Create expense token' + (picked.length ? ' (' + picked.length + ')' : '')) : h('span', { class: 'muted small' }, 'Your profile cannot raise expense tokens'))));
      var rows = [];
      list.forEach(function (e) {
        rows.push(h('tr', { style: 'cursor:pointer', onclick: function (ev) { if (ev.target.tagName === 'INPUT' || ev.target.tagName === 'A') return; S.open = S.open === e.id ? null : e.id; draw(); } },
          h('td', null, h('input', { type: 'checkbox', checked: !!S.sel[e.id], disabled: e.status === 'VOID' || e.status === 'CLOSED' || e.status === 'TOKEN_RAISED', style: 'width:auto', onchange: function () { S.sel[e.id] = this.checked; draw(); } })),
          h('td', { class: 'mono nowrap' }, e.id), h('td', { class: 'nowrap' }, dmy(e.date)), h('td', null, h('div', null, e.by.name), h('div', { class: 'muted small' }, e.by.mobile)),
          h('td', null, e.category ? [h('div', null, ({ AUCTION: 'Auction', TOURNAMENT: 'Tournament', OTHER: 'Other' })[e.category] + ' – ' + (e.remarks || '')), h('div', { class: 'muted small' }, e.head === 'UNKNOWN' ? 'Head: to assign' : e.headName)] : [e.headName, e.head === 'UNKNOWN' && e.purpose ? h('div', { class: 'muted small' }, e.purpose) : null]), h('td', { class: 'num' }, inr(e.amount), e.billAmount && e.billAmount !== e.amount ? h('div', { class: 'muted small' }, 'bill ' + inr(e.billAmount)) : null),
          h('td', null, (e.paidBy === 'PENDING' ? '⏳ Pending' : e.mode) + (e.files && e.files.length ? ' · 📎' + e.files.length : ' · no files')), h('td', null, h('span', { class: 'pill ' + (PILL[e.status] || '') }, STAT[e.status] || e.status)),
          h('td', { class: 'nowrap' }, e.status === 'VOID' || e.status === 'CLOSED' || e.status === 'TOKEN_RAISED' ? (e.tokenRef ? h('span', { class: 'mono small' }, e.tokenRef) : '') : [
            o.onToken ? h('button', { class: 'btn sf sm', onclick: function (ev) { ev.stopPropagation(); o.onToken([e], function () { S.sel = {}; load(); }); } }, 'Create token') : null, ' ',
            o.canEdit ? [h('button', { class: 'btn ghost sm', onclick: function (ev) { ev.stopPropagation(); askMore(e); } }, 'Ask details'), ' ', h('button', { class: 'btn ghost sm', style: 'color:var(--red)', onclick: function (ev) { ev.stopPropagation(); del(e); } }, 'Delete')] : null])));
        if (S.open === e.id) rows.push(detail(e));
      });
      root.appendChild(h('div', { class: 'card', style: 'overflow-x:auto' }, h('table', { class: 't' }, h('thead', null, h('tr', null, ['', 'ID', 'Date', 'Person', 'Head', 'Amount', 'Mode / files', 'Status', 'Action'].map(function (x) { return h('th', null, x); }))),
        h('tbody', null, rows.length ? rows : h('tr', null, h('td', { colspan: 9, class: 'muted' }, 'No entries match.')))), h('div', { class: 'muted small', style: 'margin-top:6px' }, list.length + ' of ' + all.length + ' entries · tap a row to open')));
      if (!o.compact) root.appendChild(h('div', { class: 'card' }, h('h3', null, 'People'), h('table', { class: 't' }, h('thead', null, h('tr', null, ['Name', 'Mobile', 'Entries', 'Total', 'Not yet tokenised'].map(function (x) { return h('th', null, x); }))),
        h('tbody', null, S.data.people.map(function (p) { return h('tr', { style: 'cursor:pointer', onclick: function () { f.person = p.mobile; draw(); } }, h('td', null, p.name), h('td', { class: 'mono' }, p.mobile), h('td', null, p.n), h('td', { class: 'num' }, inr(p.total)), h('td', { class: 'num' }, inr(p.openTotal))); })))));
    }
    load();
  }
  function link(token, ids, ref, head) {
    var url = ((window.FIN_CONFIG || {}).API_URL || '').replace(/\/$/, '') + '/spend';
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: 'aLink', ftoken: token, ids: ids, tokenRef: ref, head: head }) })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw new Error(j.error || 'Could not link the spending entries.'); return j.result; });
  }
  window.FinSpend = { mount: mount, link: link };
})();
