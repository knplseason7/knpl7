/* KNPL-7 XBID – Excel backup sheet.
   fill(): takes the template (xl/KNPL7-auction-backup.xlsx, built by xl/build.py) and writes the live results into it → .xlsx download.
   read(): reads a backup sheet (as saved by Excel / Google Sheets) → rows + bonus flags, for ⬆ Load Excel.
   Works without the internet once the template has been fetched (the page keeps it in memory and on the device). */
var KXL = (function () {
  'use strict';
  var TPL = 'xl/KNPL7-auction-backup.xlsx?v=1', N0 = 8, N1 = 407, buf = null;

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
  var HOW = { bid: 'Bid', 'tie-cash': 'Tie-cash', manual: 'Given', round4: 'Round 4' };
  function label(p) { return p.n + ' (' + p.id.slice(-4) + ')'; }
  /* rows from the auction state: the full history if this copy has it (auctioneer backup), else every sale in time order (team page) */
  function rowsOf(s) {
    var P = KA.P, res = s.results || [], sold = s.sold || {};
    var nSold = Object.keys(sold).filter(function (id) { return sold[id].step !== 'OWNER' && sold[id].step !== 'DRAFT'; }).length;
    var full = res.filter(function (r) { return r.r === 'sold'; }).length >= nSold;
    var list = full ? res : Object.keys(sold).filter(function (id) { return sold[id].step !== 'OWNER' && sold[id].step !== 'DRAFT'; }).map(function (id) { var o = sold[id]; return { pid: id, r: 'sold', team: o.team, amt: o.amt, step: o.step, how: o.how, cash: o.cash, at: o.at || 0 }; }).sort(function (a, b) { return a.at - b.at; });
    return { full: full, rows: list.filter(function (r) { return P[r.pid]; }).map(function (r) { var o = sold[r.pid] || {}; return { step: r.step, label: label(P[r.pid]), res: r.r === 'sold' ? 'SOLD' : 'UNSOLD', team: r.r === 'sold' ? KA.team(r.team).n : '', amt: r.r === 'sold' ? r.amt : '', how: r.r === 'sold' ? (HOW[r.how || o.how] || '') : '', cash: r.r === 'sold' ? (r.cash || o.cash || '') : '' }; }) };
  }
  function fill(s, opt) {
    opt = opt || {};
    return load().then(unzip).then(function (f) {
      var A = 'xl/worksheets/sheet1.xml', T = 'xl/worksheets/sheet2.xml', M = 'xl/worksheets/sheet3.xml', dec = new TextDecoder(), enc = new TextEncoder();
      var ro = rowsOf(s), mA = {}, mT = {}, mM = {}, team = opt.team != null ? KA.team(opt.team).n : null;
      ro.rows.slice(0, N1 - N0 + 1).forEach(function (r, i) { var x = N0 + i; mA['B' + x] = r.step; mA['C' + x] = r.label; mA['G' + x] = r.res; mA['H' + x] = r.team; mA['I' + x] = r.amt === '' ? '' : Number(r.amt); mA['J' + x] = r.how; mA['K' + x] = r.cash === '' ? '' : Number(r.cash); });
      var when = new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
      mA.A2 = 'Prepared from XBID on ' + when + ' · ' + (s.real ? 'LIVE auction' : 'DEMO / mock') + ' · round now: ' + KA.stepName(s.step) + ' · ' + ro.rows.length + ' results' + (ro.full ? '' : ' (sales only)') + (team ? ' · for ' + team : '');
      if (team) { mA.C3 = team; mM.C3 = team; }
      s.teams.forEach(function (tm, i) { mT['R' + (5 + i)] = tm.bonus ? 'Y' : 'N'; });
      f[A] = enc.encode(setCells(dec.decode(f[A]), mA)); f[T] = enc.encode(setCells(dec.decode(f[T]), mT)); if (team) f[M] = enc.encode(setCells(dec.decode(f[M]), mM));
      return zip(f).then(function (blob) { return { blob: blob, rows: ro.rows.length, full: ro.full }; });
    });
  }
  function save(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }

  /* ---------- read a saved sheet */
  function read(ab) {
    return unzip(ab).then(function (f) {
      var dec = new TextDecoder(), X = function (n) { return f[n] ? new DOMParser().parseFromString(dec.decode(f[n]), 'application/xml') : null; };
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
          if (val !== null && val !== '') cells[c.getAttribute('r')] = val;
        });
        return cells;
      };
      var A = sheet('AUCTION'), T = sheet('TEAMS'); if (!A || !T) throw new Error('This is not the KNPL-7 backup sheet (AUCTION / TEAMS sheets missing).');
      var rows = [];
      for (var r = N0; r <= N1; r++) { var g = function (c) { var v = A[c + r]; return v == null ? '' : typeof v === 'string' ? v.trim() : v; };
        if (g('C') === '' && g('G') === '' && g('H') === '') continue;
        rows.push({ n: r, step: String(g('B')).toUpperCase(), label: String(g('C')), res: String(g('G')).toUpperCase(), team: String(g('H')), amt: g('I') === '' ? null : Number(g('I')), how: String(g('J')), cash: g('K') === '' ? 0 : Number(g('K')) }); }
      var bonus = {}; for (var i = 5; i <= 20; i++) if (T['A' + i]) bonus[String(T['A' + i]).trim()] = String(T['R' + i] || '').trim().toUpperCase() === 'Y';
      return { rows: rows, bonus: bonus };
    });
  }

  /* ---------- replay the rows into a fresh auction state with the XBID engine (only rows the rules accept count – the green rows) */
  function replay(x, keep) {
    var E = KEngine, P = KA.P, st = E.init(KA.DATA), now = Date.now(), ok = 0, uns = 0, bad = [], names = {}, last = null;
    KA.DATA.teams.forEach(function (t, i) { names[t.n.trim().toLowerCase()] = i; });
    Object.keys(x.bonus).forEach(function (n) { var t = names[n.toLowerCase()]; if (t != null && x.bonus[n]) st.teams[t].bonus = true; });
    if (keep && keep.coc) st.coc = JSON.parse(JSON.stringify(keep.coc));
    var byLabel = {}; Object.keys(P).forEach(function (id) { byLabel[label(P[id]).toLowerCase()] = id; byLabel[P[id].n.toLowerCase()] = byLabel[P[id].n.toLowerCase()] || id; });
    x.rows.forEach(function (r) {
      var no = function (w) { bad.push('Row ' + r.n + ': ' + w); };
      if (!E.STEP[r.step]) return no('round "' + r.step + '" not known');
      var m = r.label.match(/\((\d{4})\)\s*$/), pid = m ? 'KNPL7-' + m[1] : byLabel[r.label.toLowerCase()];
      if (!pid || !P[pid]) return no('player "' + r.label + '" not found');
      st.step = r.step; last = r.step;
      if (r.res === 'UNSOLD') {
        if (st.status[pid] !== 'pool' && st.status[pid] !== 'unsold') return no(P[pid].n + ' is already in a squad');
        if ((st.pools[r.step] || []).indexOf(pid) < 0) return no(P[pid].n + ' is not in the ' + r.step + ' pool');
        E.present(st, P, pid, now); E.unsold(st, P, now); uns++; return;
      }
      if (r.res !== 'SOLD') return no('SOLD or UNSOLD missing');
      var t = names[r.team.trim().toLowerCase()]; if (t == null) return no('team "' + r.team + '" not found');
      if (!(r.amt >= 0)) return no('points missing');
      if (st.status[pid] === 'sold' || st.status[pid] === 'squad') return no(P[pid].n + ' is already in a squad');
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
    return { state: st, sold: ok, unsold: uns, bad: bad };
  }
  return { fill: fill, save: save, read: read, replay: replay, load: load, rowsOf: rowsOf, TPL: TPL };
})();
