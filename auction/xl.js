/* KNPL-7 XBID – Excel backup sheet.
   fill(): takes the template (xl/KNPL7-auction-backup.xlsx, built by xl/build.py) and writes the live results into it → .xlsx download.
   read(): reads a backup sheet (as saved by Excel / Google Sheets) → rows + bonus flags, for ⬆ Load Excel.
   Works without the internet once the template has been fetched (the page keeps it in memory and on the device). */
var KXL = (function () {
  'use strict';
  var BASE = window.KXL_BASE || '', TPL = BASE + 'xl/KNPL7-auction-backup.xlsx?v=2', N0 = 8, N1 = 407, buf = null;

  /* ---------- zip */
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function pipe(u, stream) { return new Response(new Blob([u]).stream().pipeThrough(stream)).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function unzip(ab) {
    var u = new Uint8Array(ab), dv = new DataView(ab), e = u.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) return Promise.reject(new Error('Not an Excel (.xlsx) file.'));
    var n = dv.getUint16(e + 10, true), p = dv.getUint32(e + 16, true), list = [];
    for (var i = 0; i < n; i++) {
      var m = dv.getUint16(p + 10, true), cs = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      var name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
      var ds = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
      list.push({ name: name, m: m, data: u.subarray(ds, ds + cs) }); p += 46 + nl + xl + cl;
    }
    var out = {};
    return Promise.all(list.map(function (f) {
      if (f.m === 0) { out[f.name] = f.data; return; }
      if (f.m !== 8) throw new Error('Unsupported zip method');
      return pipe(f.data, new DecompressionStream('deflate-raw')).then(function (d) { out[f.name] = d; });
    })).then(function () { return out; });
  }
  function zip(files) {                      // files: {name: Uint8Array} → Blob (deflate where the browser can, else stored)
    var names = Object.keys(files), canZ = typeof CompressionStream !== 'undefined';
    return Promise.all(names.map(function (nm) { var d = files[nm]; return canZ ? pipe(d, new CompressionStream('deflate-raw')).then(function (z) { return { nm: nm, d: d, z: z, m: 8 }; }) : { nm: nm, d: d, z: d, m: 0 }; })).then(function (fs) {
      var parts = [], cen = [], off = 0, enc = new TextEncoder();
      fs.forEach(function (f) {
        var nb = enc.encode(f.nm), c = crc32(f.d), h = new DataView(new ArrayBuffer(30));
        h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, f.m, true); h.setUint32(14, c, true); h.setUint32(18, f.z.length, true); h.setUint32(22, f.d.length, true); h.setUint16(26, nb.length, true);
        parts.push(new Uint8Array(h.buffer), nb, f.z);
        var cd = new DataView(new ArrayBuffer(46)); cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true); cd.setUint16(8, 0x0800, true); cd.setUint16(10, f.m, true); cd.setUint32(16, c, true); cd.setUint32(20, f.z.length, true); cd.setUint32(24, f.d.length, true); cd.setUint16(28, nb.length, true); cd.setUint32(42, off, true);
        cen.push(new Uint8Array(cd.buffer), nb); off += 30 + nb.length + f.z.length;
      });
      var csz = cen.reduce(function (a, b) { return a + b.length; }, 0), end = new DataView(new ArrayBuffer(22));
      end.setUint32(0, 0x06054b50, true); end.setUint16(8, fs.length, true); end.setUint16(10, fs.length, true); end.setUint32(12, csz, true); end.setUint32(16, off, true);
      return new Blob(parts.concat(cen, [new Uint8Array(end.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    });
  }

  /* ---------- template */
  function load() { if (buf) return Promise.resolve(buf); return fetch(TPL).then(function (r) { if (!r.ok) throw new Error('Template not reachable'); return r.arrayBuffer(); }).then(function (b) { buf = b; return b; }); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function setCells(xml, map) {             // one pass: replace the listed cells, keep their style
    return xml.replace(/<c r="([A-Z]+[0-9]+)"([^>]*?)(\/>|>[\s\S]*?<\/c>)/g, function (all, ref, attrs) {
      if (!(ref in map)) return all; var v = map[ref], s = (attrs.match(/ s="\d+"/) || [''])[0];
      if (v == null || v === '') return '<c r="' + ref + '"' + s + '/>';
      if (typeof v === 'number') return '<c r="' + ref + '"' + s + '><v>' + v + '</v></c>';
      return '<c r="' + ref + '"' + s + ' t="inlineStr"><is><t xml:space="preserve">' + esc(v) + '</t></is></c>';
    });
  }
  var HOW = { bid: 'Bid', 'tie-cash': 'Tie-cash', manual: 'Given', round4: 'Round 4' }, MAP = null;
  function map() { if (MAP) return Promise.resolve(MAP); return fetch(BASE + 'xl/map.json?v=2').then(function (r) { return r.json(); }).then(function (m) { MAP = m; return m; }); }
  function isRSC(id) { return KA.P[id].c === 'Rising Star Core'; }
  function sheetOfAttempt(id, n) { return isRSC(id) ? ({ 1: 1, 2: 2, 3: 5 })[n] : n; }   // n-th time the player is called → round sheet
  function sheetOfStep(id, step) { var r = isRSC(id); return ({ DOM1: 1, RSE1: 1, DOM2: 2, RSE2: 2, RSC1: r ? 1 : 3, RSC2: r ? 2 : 4, R3: 5 })[step]; }
  /* each pool player's entry in each round sheet, from the auction state */
  function entriesOf(s) {
    var P = KA.P, res = s.results || [], sold = s.sold || {}, E = {}, n = {};
    var pool = function (id) { return sold[id] ? sold[id].step !== 'OWNER' && sold[id].step !== 'DRAFT' : true; };
    var nSold = Object.keys(sold).filter(function (id) { return pool(id); }).length;
    var full = res.filter(function (r) { return r.r === 'sold'; }).length >= nSold;
    var put = function (id, k, e) { E[id + '|' + k] = e; };
    var last = {};
    if (full) res.forEach(function (r) { if (!P[r.pid]) return;
      if (r.r === 'released') { var e0 = last[r.pid] && E[last[r.pid]]; if (e0) e0.how = 'Released – Round 4'; return; }   // Rule 8.8: the sale row stays, marked released
      if (r.step === 'R4') return;                                                                                        // Round 4 is not in the round sheets (see the XBID rule audit)
      n[r.pid] = (n[r.pid] || 0) + 1; var k = sheetOfAttempt(r.pid, n[r.pid]); if (!k) return; last[r.pid] = r.pid + '|' + k;
      var o = sold[r.pid] || {}; put(r.pid, k, r.r === 'sold' ? { res: 'SOLD', team: KA.team(r.team).n, amt: r.amt, how: HOW[r.how || o.how] || '', cash: r.cash || o.cash || '' } : { res: 'UNSOLD' }); });
    else Object.keys(P).forEach(function (id) {
      var o = sold[id], st = s.status[id];
      if (o && pool(id)) { var k = sheetOfStep(id, o.step) || 1; for (var j = 1; j < k; j++) if (!(isRSC(id) && (j === 3 || j === 4))) put(id, j, { res: 'UNSOLD' }); put(id, k, { res: 'SOLD', team: KA.team(o.team).n, amt: o.amt, how: HOW[o.how] || '', cash: o.cash || '' }); }
      else if (st === 'unsold') { put(id, 1, { res: 'UNSOLD' }); if (!isRSC(id) && s.moved && s.moved[id]) put(id, 2, { res: 'UNSOLD' }); }
    });
    return { E: E, full: full, count: Object.keys(E).length };
  }
  function elig(id, k, R) { var g = function (j) { var e = R[id + '|' + j]; return e && e.res; }, r = isRSC(id);
    if (k === 1) return true; if (k === 2) return g(1) === 'UNSOLD'; if (k === 3) return !r && g(2) === 'UNSOLD'; if (k === 4) return g(3) === 'UNSOLD'; return (!r && g(4) === 'UNSOLD') || (r && g(2) === 'UNSOLD'); }
  /* row of every player in every round sheet (sheet 1 fixed; later sheets list the eligible players in order) */
  function rowsFor(m, R) { var row = {};
    Object.keys(m.s1row).forEach(function (id) { row[id + '|1'] = m.s1row[id]; });
    for (var k = 2; k <= 5; k++) { var n = 0; m.order.forEach(function (id) { if (elig(id, k, R)) row[id + '|' + k] = m.r0 + n++; }); }
    return row; }
  function fill(s, opt) {
    opt = opt || {};
    return Promise.all([load().then(unzip), map()]).then(function (a) {
      var f = a[0], m = a[1], dec = new TextDecoder(), enc = new TextEncoder(), en = entriesOf(s), row = rowsFor(m, en.E), mm = { 1: {}, 2: {}, 3: {}, 4: {}, 5: {}, 6: {}, 7: {} };
      var team = opt.team != null ? KA.team(opt.team).n : null;
      Object.keys(en.E).forEach(function (key) { var e = en.E[key], k = +key.split('|')[1], r = row[key]; if (!r) return; var x = mm[k];
        x['H' + r] = e.res; if (e.res === 'SOLD') { x['I' + r] = e.team; x['J' + r] = Number(e.amt); x['K' + r] = e.how === 'Bid' ? '' : e.how; x['L' + r] = e.cash === '' ? '' : Number(e.cash); } });
      var when = new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
      mm[1].A2 = 'Prepared from XBID on ' + when + ' · ' + (s.real ? 'LIVE auction' : 'DEMO / mock') + ' · XBID round now: ' + KA.stepName(s.step) + (en.full ? '' : ' · sales and unsold from this phone') + (team ? ' · for ' + team : '') + '. Fill Result, Team and Points against each player; UNSOLD players move to ROUND 2.';
      if (team) { for (var k = 1; k <= 5; k++) mm[k].C3 = team; mm[7].C3 = team; }
      s.teams.forEach(function (tm, i) { mm[6]['R' + (5 + i)] = tm.bonus ? 'Y' : 'N'; });
      Object.keys(mm).forEach(function (k) { if (!Object.keys(mm[k]).length) return; var nm = 'xl/worksheets/sheet' + k + '.xml'; f[nm] = enc.encode(setCells(dec.decode(f[nm]), mm[k])); });
      return zip(f).then(function (blob) { return { blob: blob, rows: Object.keys(en.E).length, full: en.full }; });
    });
  }
  function save(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }

  /* ---------- read a saved sheet */
  function read(ab) {
    return Promise.all([unzip(ab), map()]).then(function (a) {
      var f = a[0], m = a[1], dec = new TextDecoder(), X = function (n) { return f[n] ? new DOMParser().parseFromString(dec.decode(f[n]), 'application/xml') : null; };
      var ss = [], sx = X('xl/sharedStrings.xml');
      if (sx) [].forEach.call(sx.getElementsByTagName('si'), function (si) { ss.push([].map.call(si.getElementsByTagName('t'), function (t) { return t.textContent; }).join('')); });
      var wbx = X('xl/workbook.xml'), rel = X('xl/_rels/workbook.xml.rels'), tgt = {};
      [].forEach.call(rel.getElementsByTagName('Relationship'), function (r) { tgt[r.getAttribute('Id')] = r.getAttribute('Target'); });
      var sheet = function (name) {
        var el = [].filter.call(wbx.getElementsByTagName('sheet'), function (x) { return x.getAttribute('name') === name; })[0]; if (!el) return null;
        var id = el.getAttribute('r:id') || el.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'), t = tgt[id].replace(/^\/?(xl\/)?/, '');
        var doc = X('xl/' + t), cells = {};
        [].forEach.call(doc.getElementsByTagName('c'), function (c) {
          var ty = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], val = null;
          if (ty === 's') val = v ? ss[+v.textContent] : null; else if (ty === 'inlineStr') val = [].map.call(c.getElementsByTagName('t'), function (t) { return t.textContent; }).join('');
          else if (v) val = ty === 'str' || ty === 'b' ? v.textContent : +v.textContent;
          if (val !== null && val !== '') cells[c.getAttribute('r')] = typeof val === 'string' ? val.trim() : val;
        });
        return cells;
      };
      var S = m.sheets.map(sheet), T = sheet('TEAMS'); if (!S[0] || !T) throw new Error('This is not the KNPL-7 backup sheet (ROUND 1 / TEAMS sheets missing).');
      var R = {}, bad = [], byRow = {};
      for (var k = 1; k <= 5; k++) {
        var c = S[k - 1]; if (!c) continue;
        var exp = {}; if (k === 1) Object.keys(m.s1row).forEach(function (id) { exp[m.s1row[id]] = id; }); else { var n = 0; m.order.forEach(function (id) { if (elig(id, k, R)) exp[m.r0 + n++] = id; }); }
        Object.keys(exp).forEach(function (r) {
          var res = String(c['H' + r] || '').toUpperCase(); if (!res) return;
          var id = (k > 1 && c['B' + r]) ? String(c['B' + r]) : exp[r];
          if (k > 1 && c['B' + r] && String(c['B' + r]) !== exp[r]) bad.push(m.sheets[k - 1] + ' row ' + r + ': player list changed – check this row');
          R[id + '|' + k] = { n: m.sheets[k - 1] + ' row ' + r, res: res, team: String(c['I' + r] || ''), amt: c['J' + r] == null ? null : Number(c['J' + r]), how: String(c['K' + r] || ''), cash: c['L' + r] == null ? 0 : Number(c['L' + r]) };
        });
      }
      var bonus = {}; for (var i = 5; i <= 20; i++) if (T['A' + i]) bonus[String(T['A' + i])] = String(T['R' + i] || '').toUpperCase() === 'Y';
      return { R: R, bonus: bonus, warn: bad, slots: m.slots };
    });
  }

  /* ---------- replay the entries into a fresh auction state with the XBID engine, in auction order (only rows the rules accept count – the green rows) */
  function replay(x, keep) {
    var E = KEngine, P = KA.P, st = E.init(KA.DATA), now = Date.now(), ok = 0, uns = 0, bad = x.warn.slice(), names = {}, last = null, rows = 0;
    KA.DATA.teams.forEach(function (t, i) { names[t.n.trim().toLowerCase()] = i; });
    Object.keys(x.bonus).forEach(function (n) { var t = names[n.toLowerCase()]; if (t != null && x.bonus[n]) st.teams[t].bonus = true; });
    if (keep && keep.coc) st.coc = JSON.parse(JSON.stringify(keep.coc));
    x.slots.forEach(function (sl) {
      var pid = sl[0], k = sl[1], step = sl[2], r = x.R[pid + '|' + k]; if (!r) return; rows++;
      var no = function (w) { bad.push(r.n + ': ' + w); };
      if (st.status[pid] !== 'pool' && st.status[pid] !== 'unsold') return no(P[pid].n + ' is already in a squad');
      if ((st.pools[step] || []).indexOf(pid) < 0) return no(P[pid].n + ' is not in this round');
      st.step = step; last = step;
      if (r.res === 'UNSOLD') { E.present(st, P, pid, now); E.unsold(st, P, now); uns++; return; }
      if (r.res !== 'SOLD') return no('write SOLD or UNSOLD');
      var t = names[r.team.trim().toLowerCase()]; if (t == null) return no('team "' + r.team + '" not found');
      if (!(r.amt >= 0)) return no('points missing');
      var how = r.how === 'Round 4' ? 'round4' : r.how === 'Tie-cash' ? 'tie-cash' : r.how === 'Given' ? 'manual' : 'bid';
      if (how !== 'round4') {
        if (how !== 'manual' && r.amt < E.openingBid(st, P, pid)) return no(P[pid].n + ' below the opening bid');
        var c = E.check(st, P, t, pid, r.amt); if (!c.ok) return no(P[pid].n + ' → ' + KA.team(t).n + ': ' + c.why);
        if (how === 'tie-cash' && r.cash < E.CAT[P[pid].c].price) return no(P[pid].n + ': cash offer below the minimum');
      }
      E.manual(st, P, pid, t, r.amt, { force: true, extra: how === 'round4', cash: how === 'tie-cash' }, now++);
      st.sold[pid].how = how; st.results[st.results.length - 1].how = how; if (r.cash) { st.sold[pid].cash = r.cash; st.results[st.results.length - 1].cash = r.cash; }
      ok++;
    });
    st.cur = null; st.phase = 'idle'; st.ties = []; st.cash = null; st.last = null; st.poster = null; if (last) { st.step = last; E.autoStep(st); }
    return { state: st, sold: ok, unsold: uns, bad: bad, rows: rows };
  }
  return { fill: fill, save: save, read: read, replay: replay, load: function () { return Promise.all([load(), map()]); }, entriesOf: entriesOf, TPL: TPL };
})();
