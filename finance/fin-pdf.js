/* KNPL-7 Finance Desk – Expense Statement as a real PDF download (no print dialog).
 * Head-wise position, every payment still to be made with the payee's bank account / UPI / GPay number,
 * orders awaiting approval, Spending Ledger dues not yet raised as orders, and the payments already made.
 * Uses the vendored pdf-lib (vendor/pdf-lib.min.js), loaded only when the PDF is asked for. */
var FinPdf = (function () {
  'use strict';
  var BASE = (document.currentScript && document.currentScript.src) || location.href;   // paths relative to this file, wherever the page is
  var LIB = new URL('vendor/pdf-lib.min.js?v=1171', BASE).href, LOGO = new URL('../team/a/knpl.png', BASE).href;
  var STATUS = { SUBMITTED: 'Awaiting Finance verification', QUERY: 'Query sent to the raiser', AWAITING_ADMIN: 'Awaiting Admin approval', APPROVED: 'Approved - to pay', PAID: 'Paid' };
  var IN_APPROVAL = ['SUBMITTED', 'QUERY', 'AWAITING_ADMIN'];
  var SP_STAT = { REGISTERED: 'Registered - committee to check', QUERY: 'Query sent to the person', READY: 'Ready for expense order' };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function loadLib() {
    if (window.PDFLib) return Promise.resolve(window.PDFLib);
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = LIB;
      s.onload = function () { window.PDFLib ? res(window.PDFLib) : rej(new Error('The PDF maker did not load. Refresh the page and try again.')); };
      s.onerror = function () { rej(new Error('Could not load the PDF maker. Check the internet connection and try again.')); };
      document.head.appendChild(s);
    });
  }
  function r2(v) { return Math.round((Number(v) || 0) * 100) / 100; }
  function rs(v) { var n = r2(v), neg = n < 0; n = Math.abs(n); return (neg ? '- ' : '') + 'Rs ' + n.toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function dmy(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? Number(m[3]) + ' ' + MON[+m[2] - 1] + ' ' + m[1] : String(s || ''); }
  function nowIST() {
    var d = new Date(), o = { timeZone: 'Asia/Kolkata' };
    var p = {}; new Intl.DateTimeFormat('en-GB', Object.assign({ year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }, o)).formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    return { iso: p.year + '-' + p.month + '-' + p.day, text: Number(p.day) + ' ' + MON[+p.month - 1] + ' ' + p.year + ', ' + p.hour + ':' + p.minute + ' IST' };
  }
  function mask(ac) { ac = String(ac || ''); return ac.length > 4 ? 'XXXX' + ac.slice(-4) : ac; }

  /* --------------------------------------------------------------- data */
  function build(D, spend, opt) {
    var heads = {}, hid = function (c) { return heads[c] ? heads[c].name : (c === 'UNKNOWN' || !c ? 'Head not yet assigned' : c); };
    (D.heads || []).forEach(function (h) { heads[h.code] = h; });
    var ex = (D.expenses || []).filter(function (x) { return x.status !== 'REJECTED' && x.status !== 'CANCELLED' && x.status !== 'REVERSED'; });
    var byPayee = function (a, b) { return String(a.payee).localeCompare(String(b.payee)) || String(a.id).localeCompare(String(b.id)); };
    var toPay = ex.filter(function (x) { return x.status === 'APPROVED'; }).sort(byPayee);
    var inApp = ex.filter(function (x) { return IN_APPROVAL.indexOf(x.status) >= 0; }).sort(byPayee);
    var paid = ex.filter(function (x) { return x.status === 'PAID'; }).sort(function (a, b) { return String(a.paidOn).localeCompare(String(b.paidOn)) || String(a.id).localeCompare(String(b.id)); });
    var sl = (spend || []).filter(function (e) { return e.status !== 'VOID' && e.status !== 'CLOSED' && e.status !== 'TOKEN_RAISED'; })
      .sort(function (a, b) { return String(a.by && a.by.name).localeCompare(String(b.by && b.by.name)) || String(a.id).localeCompare(String(b.id)); });
    function sum(l) { var t = 0; l.forEach(function (x) { t += Number(x.amount) || 0; }); return r2(t); }
    // head-wise
    var rows = {}, order = [];
    function row(code) { if (!rows[code]) { rows[code] = { code: code, name: hid(code), budget: 0, paid: 0, toPay: 0, inApp: 0, ledger: 0, sort: heads[code] ? heads[code].sort || 0 : 9999 }; order.push(code); } return rows[code]; }
    ((D.summary && D.summary.heads) || []).forEach(function (h) { if (h.kind !== 'EXPENSE') return; var r = row(h.code); r.budget = r2(h.budget); r.paid = r2(h.actual); });
    toPay.forEach(function (x) { var r = row(x.head); r.toPay = r2(r.toPay + x.amount); });
    inApp.forEach(function (x) { var r = row(x.head); r.inApp = r2(r.inApp + x.amount); });
    sl.forEach(function (e) { var r = row(e.head && heads[e.head] ? e.head : 'UNKNOWN'); r.ledger = r2(r.ledger + e.amount); });
    var hw = order.map(function (c) { var r = rows[c]; r.due = r2(r.toPay + r.inApp + r.ledger); r.total = r2(r.paid + r.due); r.balance = r2(r.budget - r.total); return r; })
      .filter(function (r) { return r.budget || r.paid || r.due; })
      .sort(function (a, b) { return a.sort - b.sort || a.name.localeCompare(b.name); });
    var t = { budget: 0, paid: 0, toPay: sum(toPay), inApp: sum(inApp), ledger: sum(sl) };
    hw.forEach(function (r) { t.budget += r.budget; t.paid += r.paid; });
    t.budget = r2(t.budget); t.paid = r2(t.paid); t.due = r2(t.toPay + t.inApp + t.ledger); t.total = r2(t.paid + t.due); t.balance = r2(t.budget - t.total);
    return { toPay: toPay, inApp: inApp, paid: paid, spend: sl, heads: hw, t: t, hid: hid, mask: !!opt.mask, partial: !!opt.partial, spendNote: opt.spendNote || '', paidList: sum(paid) };
  }

  /* how to pay an expense order: lines with style flags (b = bold, c = colour) */
  function payTo(x, M) {
    var L = [], ph = String(x.phone || '').replace(/\D/g, '').slice(-10);
    if (x.payMethod === 'BANK') {
      L.push({ t: 'Bank transfer (NEFT / IMPS)', c: 'mut' });
      if (x.accName) L.push({ t: 'Name: ' + x.accName });
      L.push(x.accNo ? { t: 'A/c No: ' + (M ? mask(x.accNo) : x.accNo), b: 1 } : { t: 'Account number missing', b: 1, c: 'red' });
      L.push(x.ifsc ? { t: 'IFSC: ' + x.ifsc, b: 1 } : { t: 'IFSC missing', b: 1, c: 'red' });
      if (x.bank || x.branch) L.push({ t: [x.bank, x.branch].filter(Boolean).join(', '), c: 'mut' });
      if (ph) L.push({ t: 'GPay / PhonePe: ' + ph });
    } else if (x.payMethod === 'UPI') {
      L.push({ t: 'UPI / GPay', c: 'mut' });
      if (x.upi) L.push({ t: 'UPI ID: ' + x.upi, b: 1 });
      if (ph) L.push({ t: 'GPay / PhonePe: ' + ph, b: 1 });
      if (!x.upi && !ph) L.push({ t: 'UPI ID / GPay number missing', b: 1, c: 'red' });
      if (x.accName) L.push({ t: 'Name: ' + x.accName, c: 'mut' });
    } else {
      L.push({ t: 'Cash', b: 1 });
      if (ph) L.push({ t: 'Mobile: ' + ph });
    }
    return L;
  }
  /* how to settle a Spending Ledger entry */
  function spendTo(e, M) {
    var L = [];
    if (e.paidBy === 'PENDING') {
      var s = e.supplier || {};
      L.push({ t: 'Pay the supplier', c: 'mut' });
      if (s.name) L.push({ t: s.name, b: 1 });
      if (s.upi) L.push({ t: 'UPI ID: ' + s.upi, b: 1 });
      if (s.phone) L.push({ t: 'Phone / GPay: ' + s.phone, b: 1 });
      if (s.bank) L.push({ t: 'Bank: ' + s.bank });
      if (!s.upi && !s.phone && !s.bank) L.push({ t: 'Supplier account details still to be collected', b: 1, c: 'red' });
      return L;
    }
    var p = e.payout;
    L.push({ t: 'Reimburse ' + ((e.by && e.by.name) || 'the person'), c: 'mut' });
    if (p && p.kind === 'GPAY') L.push({ t: 'GPay / PhonePe: ' + p.value, b: 1 });
    else if (p && p.kind === 'UPI') L.push({ t: 'UPI ID: ' + p.value, b: 1 });
    else if (p && p.kind === 'BANK') { L.push({ t: 'A/c No: ' + (M ? mask(p.value) : p.value), b: 1 }); L.push({ t: 'IFSC: ' + p.ifsc, b: 1 }); }
    else L.push({ t: 'Payout details not given - confirm GPay on ' + ((e.by && e.by.mobile) || 'the registered number'), b: 1, c: 'red' });
    if (p && p.name) L.push({ t: 'Name: ' + p.name, c: 'mut' });
    return L;
  }

  /* -------------------------------------------------------------- writer */
  function make(PDFLib, logoBytes, D, X) {
    var rgb = PDFLib.rgb, A4 = [595.28, 841.89], M = 34, W = A4[0] - 2 * M, BOTTOM = 46;
    var C = { navy: rgb(0.043, 0.102, 0.22), ink: rgb(0.075, 0.13, 0.247), mut: rgb(0.357, 0.404, 0.518), line: rgb(0.85, 0.875, 0.925), zebra: rgb(0.962, 0.969, 0.984),
      orange: rgb(0.878, 0.478, 0.122), peach: rgb(1, 0.70, 0.40), white: rgb(1, 1, 1), red: rgb(0.722, 0.196, 0.149), green: rgb(0.114, 0.498, 0.329), soft: rgb(0.79, 0.83, 0.92),
      dueBg: rgb(1, 0.957, 0.91), okBg: rgb(0.925, 0.97, 0.945) };
    var doc, F, FB, FI, page, y, set, now = nowIST(), contHead = null;
    return PDFLib.PDFDocument.create().then(function (d) {
      doc = d;
      doc.setTitle('KNPL-7 Expense Statement ' + now.iso); doc.setAuthor('KNPL-7 Finance Desk'); doc.setSubject('Expense statement and pending payments'); doc.setCreator('KNPL-7 Finance Desk');
      return Promise.all([doc.embedFont(PDFLib.StandardFonts.Helvetica), doc.embedFont(PDFLib.StandardFonts.HelveticaBold), doc.embedFont(PDFLib.StandardFonts.HelveticaOblique), logoBytes ? doc.embedPng(logoBytes).catch(function () { return null; }) : null]);
    }).then(function (r) {
      F = r[0]; FB = r[1]; FI = r[2]; var logo = r[3];
      set = {}; F.getCharacterSet().forEach(function (c) { set[c] = 1; });
      function clean(s) {
        s = String(s == null ? '' : s).replace(/₹\s?/g, 'Rs ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/[ \t\r\n]+/g, ' ');
        var o = ''; for (var i = 0; i < s.length; i++) { var cp = s.codePointAt(i); if (cp > 0xffff) i++; o += set[cp] ? String.fromCodePoint(cp) : (cp > 127 ? '' : ' '); }
        return o.replace(/ {2,}/g, ' ').trim();
      }
      function tw(s, f, z) { return f.widthOfTextAtSize(s, z); }
      function wrap(s, f, z, w) {
        s = clean(s); if (!s) return [''];
        var words = s.split(' '), out = [], cur = '';
        words.forEach(function (wd) {
          while (tw(wd, f, z) > w) {                            // a very long word (UPI ID, account no.): break it
            var k = wd.length; while (k > 1 && tw((cur ? cur + ' ' : '') + wd.slice(0, k), f, z) > w) k--;
            if (k <= 1 && cur) { out.push(cur); cur = ''; continue; }
            out.push((cur ? cur + ' ' : '') + wd.slice(0, k)); cur = ''; wd = wd.slice(k);
          }
          var t = cur ? cur + ' ' + wd : wd;
          if (tw(t, f, z) > w && cur) { out.push(cur); cur = wd; } else cur = t;
        });
        if (cur || !out.length) out.push(cur);
        return out;
      }
      function text(s, x, yy, o) { o = o || {}; var f = o.b ? FB : o.i ? FI : F, z = o.z || 9, t = clean(s); if (o.align === 'r') x -= tw(t, f, z); else if (o.align === 'c') x -= tw(t, f, z) / 2; page.drawText(t, { x: x, y: yy, size: z, font: f, color: o.c || C.ink }); }
      function rect(x, yy, w, h, c, b) { var o = { x: x, y: yy, width: w, height: h }; if (c) o.color = c; if (b) { o.borderColor = b; o.borderWidth = 0.8; } page.drawRectangle(o); }
      function hr(yy, c, th) { page.drawLine({ start: { x: M, y: yy }, end: { x: M + W, y: yy }, thickness: th || 0.6, color: c || C.line }); }
      function newPage(first) {
        page = doc.addPage(A4);
        if (first) {
          var H = 78; rect(0, A4[1] - H, A4[0], H, C.navy); rect(0, A4[1] - H - 4, A4[0], 4, C.orange);
          var lx = M;
          if (logo) { page.drawCircle({ x: M + 26, y: A4[1] - H / 2, size: 27, color: C.white }); page.drawImage(logo, { x: M + 3, y: A4[1] - H / 2 - 23, width: 46, height: 46 }); lx = M + 62; }
          text(String((D.settings && D.settings.season) || 'KNPL Season 7').toUpperCase(), lx, A4[1] - 25, { b: 1, z: 8.5, c: C.peach });
          text((D.settings && D.settings.org) || 'Kerala Namboodiris Premier League (KNPL)', lx, A4[1] - 43, { b: 1, z: 14, c: C.white });
          text((D.settings && D.settings.venue) || '', lx, A4[1] - 58, { z: 8, c: C.soft });
          text('EXPENSE STATEMENT', M + W, A4[1] - 30, { b: 1, z: 15, c: C.white, align: 'r' });
          text('Pending payments & dues', M + W, A4[1] - 44, { z: 8.5, c: C.peach, align: 'r' });
          text('As on ' + now.text, M + W, A4[1] - 58, { z: 8, c: C.soft, align: 'r' });
          y = A4[1] - H - 22;
        } else {
          text('KNPL-7 Expense Statement  |  as on ' + now.text, M, A4[1] - 26, { b: 1, z: 8.5, c: C.mut });
          hr(A4[1] - 32, C.orange, 1.2); y = A4[1] - 46;
          if (contHead) contHead();
        }
      }
      function ensure(h) { if (y - h < BOTTOM) { newPage(false); return true; } return false; }
      function section(n, title, sub, accent) {
        contHead = null; ensure(sub ? 70 : 56);
        y -= 8; rect(M, y - 4, 4, 16, accent || C.orange);
        text(n + '. ' + title.toUpperCase(), M + 10, y, { b: 1, z: 11.5 }); y -= 8;
        hr(y, C.line, 1.2); y -= 12;
        if (sub) { wrap(sub, F, 8.2, W).forEach(function (l) { text(l, M, y, { z: 8.2, c: C.mut }); y -= 10.5; }); y -= 3; }
      }
      /* table: cols [{t, w (share), a:'r'}]; rows: { cells: [string | [{t,b,c}]], fill, bold, top } */
      function table(cols, rows) {
        var xs = [], x = M; cols.forEach(function (c) { xs.push(x); x += c.w * W; });
        var PAD = 4, Z = 8.4, LH = 10.6;
        function head() {
          ensure(22); rect(M, y - 6, W, 18, C.navy);
          cols.forEach(function (c, i) { var cw = c.w * W; text(c.t.toUpperCase(), c.a === 'r' ? xs[i] + cw - PAD : xs[i] + PAD, y, { b: 1, z: 7.2, c: C.white, align: c.a === 'r' ? 'r' : null }); });
          y -= 18;
        }
        contHead = head; head();
        rows.forEach(function (r, ri) {
          var cells = r.cells.map(function (cell, i) {
            var cw = cols[i].w * W - 2 * PAD, parts = Array.isArray(cell) ? cell : [{ t: cell, b: r.bold }], lines = [];
            parts.forEach(function (p) { if (p == null || p.t == null || p.t === '') return; var f = p.b || r.bold ? FB : p.i ? FI : F; wrap(p.t, f, p.z || Z, cw).forEach(function (l) { lines.push({ t: l, f: f, b: p.b || r.bold, i: p.i, c: p.c, z: p.z || Z }); }); });
            return lines;
          });
          var n = 1; cells.forEach(function (l) { n = Math.max(n, l.length); });
          var h = n * LH + 7, nx = rows[ri + 1];
          ensure(h + (nx && nx.top && ri + 2 === rows.length ? LH + 9 : 0));   // keep the total row with the last line (header is redrawn on a new page)
          if (r.fill) rect(M, y - h + 9, W, h, r.fill); else if (ri % 2 === 1) rect(M, y - h + 9, W, h, C.zebra);
          cells.forEach(function (lines, i) {
            var cw = cols[i].w * W, yy = y - 1;
            lines.forEach(function (l) { var col = l.c === 'red' ? C.red : l.c === 'mut' ? C.mut : l.c === 'green' ? C.green : C.ink;
              text(l.t, cols[i].a === 'r' ? xs[i] + cw - PAD : xs[i] + PAD, yy, { b: l.b, i: l.i, z: l.z, c: col, align: cols[i].a === 'r' ? 'r' : null }); yy -= LH; });
          });
          if (r.top) page.drawLine({ start: { x: M, y: y + 9 }, end: { x: M + W, y: y + 9 }, thickness: 1.2, color: C.ink });
          y -= h; hr(y + 9, r.top ? C.ink : C.line, r.top ? 1.2 : 0.5);
        });
        contHead = null; y -= 6;
      }
      function note(s, bg, bar) {
        var lines = wrap(s, F, 8.4, W - 20), h = (lines.length - 1) * 10.6 + 20; ensure(h + 6);
        var top = y + 4; rect(M, top - h, W, h, bg || C.zebra); rect(M, top - h, 3, h, bar || C.orange);
        var yy = top - 12.5; lines.forEach(function (l) { text(l, M + 10, yy, { z: 8.4 }); yy -= 10.6; }); y = top - h - 10;
      }

      var t = X.t;
      newPage(true);
      /* tiles */
      var tiles = [['Paid so far', rs(t.paid), X.paid.length + ' voucher(s)', C.green], ['Approved - to pay now', rs(t.toPay), X.toPay.length + ' order(s)', C.red], ['Awaiting approval', rs(t.inApp), X.inApp.length + ' order(s)', C.orange], ['Spending Ledger dues', rs(t.ledger), X.spend.length + ' entr' + (X.spend.length === 1 ? 'y' : 'ies') + ' not yet ordered', C.orange]];
      var gw = (W - 18) / 4;
      tiles.forEach(function (k, i) { var x = M + i * (gw + 6); rect(x, y - 44, gw, 50, C.white, C.line); rect(x, y + 3, gw, 3, k[3]);
        text(k[0].toUpperCase(), x + 7, y - 9, { b: 1, z: 6.8, c: C.mut }); text(k[1], x + 7, y - 26, { b: 1, z: 13 }); text(k[2], x + 7, y - 38, { z: 7.2, c: C.mut }); });
      y -= 60;
      /* total dues box */
      rect(M, y - 38, W, 44, C.dueBg, C.orange); rect(M, y - 38, 5, 44, C.red);
      text('TOTAL DUES TO CLEAR', M + 14, y - 8, { b: 1, z: 9, c: C.red });
      text(rs(t.due), M + 14, y - 28, { b: 1, z: 18 });
      text('Approved to pay ' + rs(t.toPay) + '  +  awaiting approval ' + rs(t.inApp), M + W - 10, y - 10, { z: 8.2, align: 'r', c: C.mut });
      text('+  Spending Ledger dues ' + rs(t.ledger), M + W - 10, y - 22, { z: 8.2, align: 'r', c: C.mut });
      text('Total expense with dues ' + rs(t.total) + '  |  budget ' + rs(t.budget), M + W - 10, y - 34, { b: 1, z: 8.2, align: 'r' });
      y -= 52;
      if (X.partial) note('This statement shows only the expense orders you raised. The Finance profiles see every order.', C.zebra);
      if (X.mask) note('Bank account numbers are masked for the Viewer profile. The payment profile prints the full numbers.', C.zebra);
      if (X.spendNote) note(X.spendNote, C.zebra);

      /* 1. to pay now */
      section(1, 'Payments to make now - approved', 'Every order below is verified and approved. Pay from the KNPL-7 account to the details shown, then record the payment against the order in the Finance Desk (Expenses > Open > Record payment) with the transaction reference.', C.red);
      var payCols = [{ t: '#', w: 0.045 }, { t: 'Order / head', w: 0.2 }, { t: 'Payee & purpose', w: 0.27 }, { t: 'Pay to - account / GPay', w: 0.32 }, { t: 'Amount', w: 0.165, a: 'r' }];
      if (X.toPay.length) {
        table(payCols, X.toPay.map(function (x, i) {
          return { cells: [String(i + 1), [{ t: x.id, b: 1 }, { t: X.hid(x.head), c: 'mut' }, x.invoiceNo ? { t: 'Bill ' + x.invoiceNo + (x.invoiceDate ? ', ' + dmy(x.invoiceDate) : ''), c: 'mut' } : null],
            [{ t: x.payee, b: 1 }, { t: x.title }, x.expKind ? { t: x.expKind === 'OVER' ? 'Over budget by ' + rs(x.overBy) : 'Not budgeted', c: 'red' } : null], payTo(x, X.mask), [{ t: rs(x.amount), b: 1, z: 10 }, { t: 'Approved', c: 'green' }]] };
        }).concat([{ cells: ['', '', 'Total to pay now', '', rs(t.toPay)], bold: 1, top: 1, fill: C.dueBg }]));
      } else note('Nothing approved and waiting for payment.', C.okBg, C.green);

      /* 2. awaiting approval */
      section(2, 'Awaiting approval - not yet cleared to pay', 'These orders are raised but not yet fully approved. Do not pay them until they move to "Approved - to pay".');
      if (X.inApp.length) {
        table(payCols, X.inApp.map(function (x, i) {
          return { cells: [String(i + 1), [{ t: x.id, b: 1 }, { t: X.hid(x.head), c: 'mut' }, x.invoiceNo ? { t: 'Bill ' + x.invoiceNo + (x.invoiceDate ? ', ' + dmy(x.invoiceDate) : ''), c: 'mut' } : null],
            [{ t: x.payee, b: 1 }, { t: x.title }, x.status === 'QUERY' && x.remarks ? { t: 'Query: ' + x.remarks, c: 'red', i: 1 } : null, x.expKind ? { t: x.expKind === 'OVER' ? 'Over budget by ' + rs(x.overBy) : 'Not budgeted', c: 'red' } : null],
            payTo(x, X.mask), [{ t: rs(x.amount), b: 1, z: 10 }, { t: STATUS[x.status] || x.status, c: 'red' }]] };
        }).concat([{ cells: ['', '', 'Total awaiting approval', '', rs(t.inApp)], bold: 1, top: 1 }]));
      } else note('No order is waiting for approval.', C.okBg, C.green);

      /* 3. spending ledger */
      section(3, 'Spending Ledger - dues not yet raised as orders', 'Money paid by committee members for KNPL (to be reimbursed) or bills still to be paid to suppliers, registered on the Spending Ledger. Each needs an expense order before it is paid.');
      if (X.spend.length) {
        table([{ t: '#', w: 0.045 }, { t: 'Entry / date', w: 0.15 }, { t: 'Registered by & purpose', w: 0.28 }, { t: 'Pay to - account / GPay', w: 0.32 }, { t: 'Amount', w: 0.205, a: 'r' }], X.spend.map(function (e, i) {
          return { cells: [String(i + 1), [{ t: e.id, b: 1 }, { t: dmy(e.date), c: 'mut' }, { t: X.hid(e.head && e.head !== 'UNKNOWN' ? e.head : 'UNKNOWN'), c: 'mut' }],
            [{ t: (e.by && e.by.name) || '-', b: 1 }, e.by && e.by.mobile ? { t: 'Mobile ' + e.by.mobile, c: 'mut' } : null, { t: e.purpose || e.note || e.remarks || '' }],
            spendTo(e, X.mask), [{ t: rs(e.amount), b: 1, z: 10 }, { t: e.paidBy === 'PENDING' ? 'Supplier unpaid' : 'Reimburse', c: 'red' }, { t: SP_STAT[e.status] || e.status, c: 'mut' }]] };
        }).concat([{ cells: ['', '', 'Total Spending Ledger dues', '', rs(t.ledger)], bold: 1, top: 1 }]));
      } else note(X.spendNote ? 'Spending Ledger dues are not included in this copy.' : 'No Spending Ledger entry is waiting for an expense order.', C.okBg, C.green);

      /* 4. head-wise */
      section(4, 'Head-wise position', 'Budget, amount paid and every due by expense head. Balance = budget - (paid + all dues); a negative balance means the head will cross its budget when the dues are cleared.');
      if (X.heads.length) {
        table([{ t: 'Expense head', w: 0.235 }, { t: 'Budget', w: 0.125, a: 'r' }, { t: 'Paid', w: 0.12, a: 'r' }, { t: 'To pay now', w: 0.13, a: 'r' }, { t: 'In approval', w: 0.13, a: 'r' }, { t: 'Ledger dues', w: 0.125, a: 'r' }, { t: 'Balance', w: 0.135, a: 'r' }],
          X.heads.map(function (r) {
            var z = function (v) { return v ? rs(v) : '-'; };
            return { cells: [[{ t: r.name, b: 1 }, r.due ? { t: 'Status: dues ' + rs(r.due), c: 'red' } : r.paid ? { t: 'Status: fully paid', c: 'green' } : { t: 'Status: nothing spent', c: 'mut' }], z(r.budget), z(r.paid), r.toPay ? [{ t: rs(r.toPay), b: 1, c: 'red' }] : '-', z(r.inApp), z(r.ledger), [{ t: rs(r.balance), b: r.balance < 0, c: r.balance < 0 ? 'red' : null }]] };
          }).concat([{ cells: ['Total', rs(t.budget), rs(t.paid), rs(t.toPay), rs(t.inApp), rs(t.ledger), rs(t.balance)], bold: 1, top: 1, fill: C.zebra }]));
      } else note('No expense head has a budget or an expense yet.');

      /* 5. paid */
      section(5, 'Payments already made', 'Every payment made against an approved expense order, with its voucher.', C.green);
      if (X.paid.length) {
        table([{ t: '#', w: 0.045 }, { t: 'Voucher / paid on', w: 0.19 }, { t: 'Payee & purpose', w: 0.3 }, { t: 'Head', w: 0.17 }, { t: 'Mode / ref', w: 0.14 }, { t: 'Amount', w: 0.155, a: 'r' }], X.paid.map(function (x, i) {
          return { cells: [String(i + 1), [{ t: x.voucherNo || x.id, b: 1 }, { t: dmy(x.paidOn), c: 'mut' }], [{ t: x.payee, b: 1 }, { t: x.title }], X.hid(x.head), [{ t: x.paidMode || '-' }, x.utr ? { t: x.utr, c: 'mut' } : null], [{ t: rs(x.amount), b: 1 }, { t: 'Paid', c: 'green' }]] };
        }).concat([{ cells: ['', '', 'Total paid against orders', '', '', rs(X.paidList)], bold: 1, top: 1, fill: C.okBg }]));
      } else note('No payment has been made yet.');
      if (Math.abs(X.paidList - t.paid) > 0.5) note('Paid by head (' + rs(t.paid) + ') is taken from the finance ledger, which also carries refunds and reversals; the list above shows only payments against expense orders (' + rs(X.paidList) + ').');

      /* sign-off */
      ensure(80); y -= 40;
      var sw = (W - 40) / 3;
      ['Prepared by', 'Finance - Vineeth Kannath', 'Admin - Krishnadas M N'].forEach(function (s, i) { var x = M + i * (sw + 20); page.drawLine({ start: { x: x, y: y }, end: { x: x + sw, y: y }, thickness: 1, color: C.ink }); text(s, x + sw / 2, y - 12, { z: 8.5, align: 'c' }); });

      /* footers */
      var pages = doc.getPages();
      pages.forEach(function (p, i) {
        page = p; hr(30, C.line, 0.6);
        text('Computer-generated by the KNPL-7 Finance Desk  |  ' + now.text, M, 19, { z: 7.2, c: C.mut });
        text('Page ' + (i + 1) + ' of ' + pages.length, M + W, 19, { z: 7.2, c: C.mut, align: 'r' });
      });
      return doc.save();
    });
  }

  /* D = Finance Desk data; spend = Spending Ledger entries (or null); opt = { mask, partial, spendNote } */
  function expenseStatement(D, spend, opt) {
    var X = build(D, spend, opt || {});
    return loadLib().then(function (PDFLib) {
      return fetch(LOGO).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).catch(function () { return null; })
        .then(function (logo) { return make(PDFLib, logo, D, X); });
    }).then(function (bytes) { return { bytes: bytes, name: 'KNPL-7 Expense Statement ' + nowIST().iso + '.pdf', totals: X.t }; });
  }
  return { expenseStatement: expenseStatement, _build: build };
})();
