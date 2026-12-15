/* KNPL-7 Broadcaster Evaluation - committee comparison, scoring and award */
(function () {
  'use strict';
  var CFG = window.BQ_CONFIG || {}, BQ = window.BQ, root = document.getElementById('root');
  var DEMO = !CFG.API_URL || /[?&]demo=1/.test(location.search);
  var st = { code: '', who: '', vendors: [], reviews: [], award: null, sheet: '', weights: JSON.parse(JSON.stringify(BQ.weights)), scores: {}, tab: 'score', pick: null, msg: '', loaded: false };
  function h(tag, attrs, kids) { var el = document.createElement(tag); if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue; if (k === 'class') el.className = v; else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v); } (kids || []).forEach(function (c) { if (c == null) return; el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); return el; }
  function inr(n) { n = Math.round(n || 0); var s = String(n), l = s.slice(-3), r = s.slice(0, -3); if (r) l = r.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + l; return 'Rs ' + l; }
  function nf(n) { return n ? Math.round(n).toLocaleString('en-IN') : '0'; }
  function when(s) { var d = new Date(s); return isNaN(d) ? String(s).slice(0, 16).replace('T', ' ') : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }

  /* ---------- data ---------- */
  function api(body) {
    if (DEMO) return demoApi(body);
    return fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' })
      .then(function (r) { return r.text(); }).then(function (t) { var j; try { j = JSON.parse(t); } catch (e) { throw new Error('The server did not answer properly. Please try again.'); } if (!j.ok) throw new Error(j.error || 'Request failed'); return j; });
  }
  function prepare(list) {
    var by = {};
    list.forEach(function (s) { var k = s.email || s.ref; if (!by[k] || String(s.at) > String(by[k].at)) { s.superseded = (by[k] ? by[k].superseded : 0) + 1; by[k] = s; } else by[k].superseded = (by[k].superseded || 0) + 1; });
    return Object.keys(by).map(function (k) { var s = by[k]; var d = BQ.derive(s.answers); d.proofFiles = (s.answers.__files_saved || 0); s.d = d; s.flags = BQ.redFlags(d, d.proofFiles); s.superseded = Math.max(0, (s.superseded || 1) - 1); s.complete = BQ.pct(withFiles(s.answers)); return s; })
      .sort(function (a, b) { return String(a.ref).localeCompare(String(b.ref)); });
  }
  function withFiles(a) { var c = JSON.parse(JSON.stringify(a)); c.__files_proof = a.__files_saved ? 1 : 0; c.__files_datasheets = 1; return c; }
  function ctx() { var v = st.vendors, mx = function (f) { return v.reduce(function (m, x) { return Math.max(m, f(x.d)); }, 0); }; var fees = v.map(function (x) { return x.d.fee; }).filter(Boolean);
    return { maxConc: mx(function (d) { return d.conc; }), maxSubs: mx(function (d) { return d.subs; }), maxViews: mx(function (d) { return d.views; }), minFee: fees.length ? Math.min.apply(null, fees) : 0 }; }
  function myReview(ref) { var r = null; st.reviews.forEach(function (x) { if (x.ref === ref && x.reviewer.toLowerCase() === st.who.toLowerCase()) r = x; }); return r; }
  function initScores() {
    var c = ctx(); st.scores = {};
    st.vendors.forEach(function (v) { var a = BQ.autoScores(v.d, c); v.auto = a; var m = myReview(v.ref); st.scores[v.ref] = m ? { quality: m.quality, reliability: m.reliability, reach: m.reach, commercial: m.commercial, notes: m.notes || '' } : { quality: a.quality, reliability: a.reliability, reach: a.reach, commercial: a.commercial, notes: '' }; });
  }
  function weighted(sc) { var w = st.weights, t = w.quality + w.reliability + w.reach + w.commercial; if (!t) return 0; return Math.round((sc.quality * w.quality + sc.reliability * w.reliability + sc.reach * w.reach + sc.commercial * w.commercial) / t * 100) / 100; }
  function ranked() { return st.vendors.map(function (v) { return { v: v, w: weighted(st.scores[v.ref]) }; }).sort(function (a, b) { return b.w - a.w; }); }
  function committeeAvg(ref) { var latest = {}; st.reviews.forEach(function (r) { if (r.ref === ref) latest[r.reviewer.toLowerCase()] = r; }); var ks = Object.keys(latest); if (!ks.length) return null; return { n: ks.length, avg: Math.round(ks.reduce(function (s, k) { return s + latest[k].weighted; }, 0) / ks.length * 100) / 100 }; }

  /* ---------- screens ---------- */
  function gate() {
    root.innerHTML = '';
    var who = h('input', { type: 'text', id: 'who', placeholder: 'Your name', value: st.who, autocomplete: 'name' }), code = h('input', { type: 'password', id: 'code', placeholder: 'Committee access code', autocomplete: 'off' }), msg = h('div', { class: 'emsg', id: 'gmsg' });
    var go = function () { st.who = who.value.trim(); st.code = code.value; if (!st.who) { msg.textContent = 'Please enter your name. It is recorded with your scores.'; return; } if (!st.code) { msg.textContent = 'Please enter the access code.'; return; } msg.textContent = ''; btn.disabled = true; btn.textContent = 'Loading…'; load().catch(function (e) { msg.textContent = e.message; btn.disabled = false; btn.textContent = 'Open evaluation'; }); };
    code.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    var btn = h('button', { class: 'btn', onclick: go }, ['Open evaluation']);
    root.appendChild(h('section', { class: 'card gate' }, [h('h2', null, ['Committee sign in']), h('p', { class: 'lead' }, ['Only KNPL Core Committee members who review the broadcaster proposals. Your name is recorded with the scores you save.']),
      h('div', { class: 'in' }, [h('label', { class: 'fl', for: 'who' }, ['Your name']), who]), h('div', { class: 'in' }, [h('label', { class: 'fl', for: 'code' }, ['Access code']), code]), msg, h('div', { style: 'margin-top:14px' }, [btn]),
      DEMO ? h('div', { class: 'note info small', style: 'margin-top:14px' }, ['Preview mode with sample broadcasters. Type any name and any code.']) : null]));
  }
  function load() {
    return api({ bq: 'list', code: st.code }).then(function (j) { st.vendors = prepare(j.subs || []); st.reviews = j.reviews || []; st.award = j.award; st.sheet = j.sheet || ''; st.loaded = true; initScores(); $('#hbtns').hidden = false; render(); });
  }
  function $(s) { return document.querySelector(s); }
  function render() {
    root.innerHTML = '';
    if (!st.vendors.length) { root.appendChild(h('section', { class: 'card' }, [h('h2', null, ['No submissions yet']), h('p', { class: 'lead' }, ['When broadcasters submit the questionnaire they appear here. Use Refresh to check.'])])); return; }
    if (st.award) root.appendChild(h('div', { class: 'note ok', style: 'margin-bottom:14px' }, [h('b', null, ['Awarded: ']), st.award.company + ' (' + st.award.ref + ') by ' + st.award.by + ', ' + when(st.award.at) + (st.award.note ? '. ' + st.award.note : '')]));
    var tabs = [['score', 'Scoreboard and award'], ['side', 'Side by side'], ['ans', 'Full answers']];
    root.appendChild(h('div', { class: 'tabs', role: 'tablist' }, tabs.map(function (t) { return h('button', { class: 'tab' + (st.tab === t[0] ? ' on' : ''), role: 'tab', onclick: function () { st.tab = t[0]; render(); } }, [t[1]]); })));
    var pane = h('div', { class: 'tabpane' });
    if (st.tab === 'score') scoreView(pane); else if (st.tab === 'side') sideView(pane); else ansView(pane);
    root.appendChild(pane);
    if (st.tab !== 'score') { var pr = h('div', { class: 'pb' }); root.appendChild(pr); scoreView(pr); sideView(pr); }
    updateTotals();
  }

  function scoreView(p) {
    var rk = ranked(), top = rk[0], c = ctx();
    /* vendor cards */
    var grid = h('div', { class: 'vgrid' });
    rk.forEach(function (x, i) { var v = x.v, d = v.d;
      grid.appendChild(h('div', { class: 'vcard' + (i === 0 ? ' top1' : '') }, [h('div', { class: 'rank' + (i === 0 ? ' r1' : '') }, [String(i + 1)]), h('div', { class: 'ref' }, [v.ref]), h('h3', null, [v.company]),
        h('div', { class: 'mt' }, [(v.answers.ct_name || '') + (v.answers.ct_mobile ? ' | ' + v.answers.ct_mobile : ''), h('br'), 'Submitted ' + when(v.at) + (v.superseded ? ' (latest of ' + (v.superseded + 1) + ')' : ''), h('br'), 'Complete: ' + v.complete + '%  |  Proof files: ' + d.proofFiles]),
        h('div', null, [h('span', { class: 'total' }, [x.w.toFixed(2)]), ' / 5 weighted']),
        v.flags.length ? h('div', null, v.flags.map(function (f) { return h('span', { class: 'flag' }, [f]); })) : h('div', { class: 'good' }, ['No red flags']),
        h('div', { style: 'margin-top:8px' }, [v.answers.ch_url ? h('a', { href: v.answers.ch_url, target: '_blank', rel: 'noopener' }, ['Channel']) : null, v.answers.sample1 ? [' | ', h('a', { href: v.answers.sample1, target: '_blank', rel: 'noopener' }, ['Sample match'])] : null, v.folder ? [' | ', h('a', { href: v.folder, target: '_blank', rel: 'noopener' }, ['Files'])] : null].reduce(function (a, b) { return a.concat(b); }, []).filter(Boolean))]));
    });
    p.appendChild(h('section', { class: 'card' }, [h('h2', null, ['Broadcasters at a glance']), h('p', { class: 'lead' }, [st.vendors.length + ' broadcaster' + (st.vendors.length > 1 ? 's' : '') + ' compared. Ranking follows the weighted score below.']), grid]));

    /* weights + score table */
    var wrow = h('div', { class: 'wrow noprint' }, BQ.pillars.map(function (pl) { var inp = h('input', { type: 'number', min: '0', max: '100', value: st.weights[pl.id], 'aria-label': pl.name + ' weight', oninput: function () { st.weights[pl.id] = Math.max(0, parseFloat(this.value) || 0); updateTotals(); } }); return h('div', null, [h('label', null, [pl.name + ' %']), inp]); }));
    var wsum = h('div', { class: 'small muted', id: 'wsum' });
    var tbl = h('table', { class: 'cmp', id: 'scoretbl' }), thr = h('tr', null, [h('th', null, ['Broadcaster'])]);
    BQ.pillars.forEach(function (pl) { thr.appendChild(h('th', null, [pl.name + ' (0-5)'])); }); thr.appendChild(h('th', null, ['Weighted'])); thr.appendChild(h('th', null, ['Committee avg']));
    tbl.appendChild(h('thead', null, [thr]));
    var tb = h('tbody'); st.vendors.forEach(function (v) {
      var tr = h('tr', { 'data-ref': v.ref }, [h('td', null, [h('b', null, [v.company]), h('div', { class: 'small muted' }, [v.ref])])]);
      BQ.pillars.forEach(function (pl) { var inp = h('input', { type: 'number', min: '0', max: '5', step: '0.5', value: st.scores[v.ref][pl.id], 'aria-label': v.company + ' ' + pl.name + ' score', oninput: function () { var x = parseFloat(this.value); st.scores[v.ref][pl.id] = isFinite(x) ? Math.max(0, Math.min(5, x)) : 0; updateTotals(); } });
        tr.appendChild(h('td', { class: 'score' }, [inp, h('span', { class: 'auto' }, ['indicative ' + v.auto[pl.id].toFixed(1)])])); });
      tr.appendChild(h('td', { class: 'wt' })); var ca = committeeAvg(v.ref); tr.appendChild(h('td', { class: 'small' }, [ca ? ca.avg.toFixed(2) + ' (' + ca.n + ' reviewer' + (ca.n > 1 ? 's' : '') + ')' : 'none yet'])); tb.appendChild(tr);
    }); tbl.appendChild(tb);
    var notes = h('div', { class: 'noprint' }, st.vendors.map(function (v) { return h('div', { class: 'in' }, [h('label', { class: 'fl', for: 'n_' + v.ref }, ['Notes on ' + v.company]), h('textarea', { id: 'n_' + v.ref, rows: 2, placeholder: 'Your reasons, call notes, reference feedback', oninput: function () { st.scores[v.ref].notes = this.value; } }, [st.scores[v.ref].notes || ''])]); }));
    var saveMsg = h('span', { id: 'saveMsg', class: 'small' });
    var save = h('button', { class: 'btn noprint', onclick: saveScores }, ['Save my scores']);
    p.appendChild(h('section', { class: 'card' }, [h('h2', null, ['Score the broadcasters']), h('p', { class: 'lead' }, ['Each pillar starts at an indicative score worked out from the answers. Adjust it after you have watched the streams and called the references. Weights decide how much each pillar counts.']), wrow, wsum, h('div', { class: 'scroll' }, [tbl]), notes, h('div', { class: 'sel', style: 'margin-top:12px' }, [save, saveMsg])]));

    /* recommendation */
    var rec = h('section', { class: 'card rec' }); rec.appendChild(h('h2', null, ['Recommendation']));
    rec.appendChild(recText(rk));
    var ab = h('button', { class: 'btn noprint', style: 'margin-top:14px', onclick: function () { awardModal(top.v); } }, [st.award ? 'Change the award…' : 'Award the broadcastership…']);
    rec.appendChild(ab); rec.appendChild(h('p', { class: 'small', style: 'margin-top:10px;color:#aab4d4' }, ['The recommendation is a guide from the scores and answers. The committee decides after watching the streams, calling references and agreeing the final terms.']));
    p.appendChild(rec);
    if (st.sheet) p.appendChild(h('p', { class: 'small muted noprint' }, [h('a', { href: st.sheet, target: '_blank', rel: 'noopener' }, ['Open the submissions Google Sheet'])]));
  }
  function updateTotals() {
    var w = st.weights, t = w.quality + w.reliability + w.reach + w.commercial, ws = $('#wsum');
    if (ws) { ws.textContent = 'Weights add up to ' + t + '%' + (t === 100 ? '.' : '. They should add up to 100%. Scores are scaled to the total.'); ws.style.color = t === 100 ? '' : 'var(--red)'; }
    var rk = ranked(); document.querySelectorAll('#scoretbl tbody tr').forEach(function (tr) { var ref = tr.getAttribute('data-ref'), x = rk.filter(function (r) { return r.v.ref === ref; })[0], cell = tr.querySelector('.wt'); if (!cell) return; cell.innerHTML = ''; var pos = rk.indexOf(x) + 1;
      cell.appendChild(h('div', { class: 'total' }, [x.w.toFixed(2)])); cell.appendChild(h('div', { class: 'bar2' }, [h('b', { style: 'width:' + Math.round(x.w * 20) + '%' })])); cell.appendChild(h('div', { class: 'small muted' }, ['Rank ' + pos])); });
  }
  function recText(rk) {
    var box = h('div'), a = rk[0], b = rk[1];
    box.appendChild(h('p', { style: 'font-size:17px;color:#fff' }, [a.v.company + ' leads with ' + a.w.toFixed(2) + ' out of 5' + (b ? ', ahead of ' + b.v.company + ' (' + b.w.toFixed(2) + ').' : '.')]));
    var lines = [];
    if (b) {
      BQ.pillars.forEach(function (pl) { var da = st.scores[a.v.ref][pl.id], db = st.scores[b.v.ref][pl.id]; if (da - db >= 0.3) lines.push('Stronger on ' + pl.name.toLowerCase() + ' (' + da.toFixed(1) + ' against ' + db.toFixed(1) + ').'); else if (db - da >= 0.3) lines.push('Weaker on ' + pl.name.toLowerCase() + ' (' + da.toFixed(1) + ' against ' + db.toFixed(1) + ').'); });
      var fa = a.v.d.fee, fb = b.v.d.fee; if (fa && fb) { var diff = fa - fb; lines.push(diff > 0 ? 'Costs ' + inr(diff) + ' more than ' + b.v.company + ' (' + Math.round(diff * 100 / fb) + '% higher).' : (diff < 0 ? 'Costs ' + inr(-diff) + ' less than ' + b.v.company + '.' : 'Same price as ' + b.v.company + '.')); }
      if (a.w - b.w < 0.25) lines.push('The gap is small. Watch both streams and check references before deciding.');
    }
    if (a.v.flags.length) lines.push('Red flags to settle with ' + a.v.company + ': ' + a.v.flags.join('; ') + '.');
    if (a.v.d.perMatch) lines.push('Price per match: ' + inr(a.v.d.perMatch) + ' (fee excluding GST divided by 47).');
    if (lines.length) box.appendChild(h('ul', { class: 'tick', style: 'color:#e8ecfa' }, lines.map(function (l) { return h('li', null, [l]); })));
    return box;
  }
  function saveScores() {
    var m = $('#saveMsg'); m.textContent = 'Saving…'; var rk = ranked(), chain = Promise.resolve();
    st.vendors.forEach(function (v) { var s = st.scores[v.ref], w = weighted(s); chain = chain.then(function () { return api({ bq: 'review', code: st.code, reviewer: st.who, ref: v.ref, scores: { quality: s.quality, reliability: s.reliability, reach: s.reach, commercial: s.commercial }, weighted: w, flags: v.flags, notes: s.notes || '' }); }); });
    chain.then(function () { return api({ bq: 'list', code: st.code }); }).then(function (j) { st.reviews = j.reviews || []; m.textContent = 'Saved. Your scores are recorded under ' + st.who + '.'; m.style.color = 'var(--ok)'; })
      .catch(function (e) { m.textContent = e.message; m.style.color = 'var(--red)'; });
  }
  function awardModal(v) {
    var note = h('textarea', { rows: 3, placeholder: 'Reason for the decision, agreed terms, next steps (optional)' }), msg = h('div', { class: 'emsg' });
    var back = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' }), ok = h('button', { class: 'btn', onclick: function () { ok.disabled = true; ok.textContent = 'Saving…'; api({ bq: 'award', code: st.code, by: st.who, ref: v.ref, note: note.value }).then(function () { return api({ bq: 'list', code: st.code }); }).then(function (j) { st.award = j.award; document.body.removeChild(back); render(); }).catch(function (e) { msg.textContent = e.message; ok.disabled = false; ok.textContent = 'Confirm award'; }); } }, ['Confirm award']);
    back.appendChild(h('div', { class: 'box' }, [h('h2', null, ['Award the broadcastership?']), h('p', null, ['You are recording the decision to award the KNPL-7 live broadcast to ', h('b', null, [v.company]), ' (' + v.ref + '). This does not send any message to the broadcaster. It records the decision for the committee.']), note, msg,
      h('div', { class: 'nav' }, [h('button', { class: 'btn sec', onclick: function () { document.body.removeChild(back); } }, ['Cancel']), ok])]));
    document.body.appendChild(back);
  }

  /* side by side */
  function yn(b) { return b ? 'Yes' : 'No'; }
  var ROWS = [
    ['Reach'], ['Subscribers', function (v) { return nf(v.d.subs); }, function (v) { return v.d.subs; }, 'high'], ['Average live viewers per cricket match', function (v) { return nf(v.d.conc); }, function (v) { return v.d.conc; }, 'high'],
    ['Peak live viewers', function (v) { return nf(v.d.peak); }, function (v) { return v.d.peak; }, 'high'], ['Average total views per match', function (v) { return nf(v.d.views); }, function (v) { return v.d.views; }, 'high'],
    ['Live watch hours (12 months)', function (v) { return nf(v.d.hours); }, function (v) { return v.d.hours; }, 'high'], ['Promotion channels planned', function (v) { return String(v.d.promo); }, function (v) { return v.d.promo; }, 'high'],
    ['KNPL name and logo in titles', function (v) { return v.answers.ch_brand || '-'; }, function (v) { return v.d.brandOk ? 1 : 0; }, 'high'], ['Co-stream to KNPL channel', function (v) { return v.answers.ch_co || '-'; }, function (v) { return v.d.coOk ? 1 : 0; }, 'high'],
    ['Ad income', function (v) { return (v.answers.ch_rev || '-') + (v.answers.ch_rev_pct ? ' (' + v.answers.ch_rev_pct + '% to KNPL)' : ''); }],
    ['Experience'], ['Tournaments listed', function (v) { return String(v.d.tournaments); }, function (v) { return v.d.tournaments; }, 'high'], ['Largest event (days / matches)', function (v) { return v.d.bigDays + ' / ' + v.d.bigMatches; }, function (v) { return v.d.bigMatches; }, 'high'],
    ['Two grounds at the same time before', function (v) { return yn(v.d.twoGround); }, function (v) { return v.d.twoGround ? 1 : 0; }, 'high'], ['References given', function (v) { return String(v.d.refs); }, function (v) { return v.d.refs; }, 'high'],
    ['Quality'], ['Cameras per ground (league / knockout / Final)', function (v) { return v.d.camL + ' / ' + v.d.camK + ' / ' + v.d.camF; }, function (v) { return v.d.camL + v.d.camK + v.d.camF; }, 'high'],
    ['Video quality', function (v) { return v.answers.res || '-'; }, function (v) { return v.d.res; }, 'high'], ['Replays', function (v) { return v.answers.replay || '-'; }, function (v) { return v.d.replay; }, 'high'],
    ['CricHeroes score overlay', function (v) { return v.answers.overlay || '-'; }, function (v) { return v.d.overlay; }, 'high'], ['Graphics supplied', function (v) { return String(v.d.gfx); }, function (v) { return v.d.gfx; }, 'high'],
    ['Crew per ground', function (v) { return String(v.d.crew); }, function (v) { return v.d.crew; }, 'high'], ['Equipment lines listed', function (v) { return v.d.equipRows + ' of 20'; }, function (v) { return v.d.equipRows; }, 'high'],
    ['Main camera', function (v) { var r = (v.answers.equip || [])[0] || {}; return (r.model || '-') + (r.fw ? ' (' + r.fw + ')' : ''); }], ['Switcher and encoder', function (v) { var e = v.answers.equip || []; return [(e[5] || {}).model, (e[6] || {}).model].filter(Boolean).join('; ') || '-'; }],
    ['Commentary', function (v) { return v.answers.comm || '-'; }], ['Drone', function (v) { return v.answers.drone || '-'; }],
    ['Reliability'], ['Internet links per ground', function (v) { return String(v.d.links); }, function (v) { return v.d.links; }, 'high'], ['Total upload speed (Mbps)', function (v) { return nf(v.d.mbpsTotal); }, function (v) { return v.d.mbpsTotal; }, 'high'],
    ['Backup encoder', function (v) { return yn(v.d.bkEnc); }, function (v) { return v.d.bkEnc ? 1 : 0; }, 'high'], ['Power backup types', function (v) { return (v.answers.bk_power || []).join(', ') || '-'; }, function (v) { return v.d.power; }, 'high'],
    ['Failures in last 12 months', function (v) { return v.answers.fail_hist || '-'; }, function (v) { return v.d.fail; }, 'high'], ['Time to restore a failed stream', function (v) { return v.answers.restore || '-'; }, function (v) { return v.d.restore; }, 'high'],
    ['Second full production kit', function (v) { return yn(v.d.secondKit); }, function (v) { return v.d.secondKit ? 1 : 0; }, 'high'], ['Fully free on event dates', function (v) { return v.answers.avail || '-'; }, function (v) { return v.d.free ? 1 : 0; }, 'high'],
    ['Site visit and test stream', function (v) { return yn(v.d.siteTest); }, function (v) { return v.d.siteTest ? 1 : 0; }, 'high'], ['Firmware freeze before event', function (v) { return yn(v.d.fwFreeze); }, function (v) { return v.d.fwFreeze ? 1 : 0; }, 'high'], ['Insurance', function (v) { return v.answers.insured || '-'; }, function (v) { return v.d.insured ? 1 : 0; }, 'high'],
    ['Commercial'], ['Total fee excluding GST', function (v) { return v.d.fee ? inr(v.d.fee) : '-'; }, function (v) { return v.d.fee || null; }, 'low'], ['Fee per match (47 matches)', function (v) { return v.d.perMatch ? inr(v.d.perMatch) : '-'; }, function (v) { return v.d.perMatch || null; }, 'low'],
    ['GST', function (v) { return v.answers.gst || '-'; }], ['What the fee includes (of 8)', function (v) { return String(v.d.incl); }, function (v) { return v.d.incl; }, 'high'], ['Payment terms', function (v) { return v.answers.pay || '-'; }], ['Offer valid for', function (v) { return v.answers.valid || '-'; }],
    ['Accepts KNPL ownership of footage', function (v) { return v.answers.own || '-'; }, function (v) { return v.d.ownOk ? 1 : 0; }, 'high'], ['Accepts fee deduction for missed matches', function (v) { return yn(v.d.deduct); }, function (v) { return v.d.deduct ? 1 : 0; }, 'high'],
    ['Highlights turnaround', function (v) { return v.answers.hl || '-'; }, function (v) { return v.d.hl24 ? 1 : 0; }, 'high'], ['Social clips per day', function (v) { return String(v.d.clips); }, function (v) { return v.d.clips; }, 'high']
  ];
  function sideView(p) {
    var vs = ranked().map(function (x) { return x.v; }), tbl = h('table', { class: 'cmp' }), hr = h('tr', null, [h('th', null, [''])]);
    vs.forEach(function (v) { hr.appendChild(h('th', null, [v.company])); }); tbl.appendChild(h('thead', null, [hr]));
    var tb = h('tbody'); ROWS.forEach(function (r) {
      if (r.length === 1) { tb.appendChild(h('tr', { class: 'grp' }, [h('td', { colspan: String(vs.length + 1) }, [r[0]])])); return; }
      var tr = h('tr', null, [h('td', { class: 'lbl' }, [r[0]])]), nums = r[2] ? vs.map(function (v) { return r[2](v); }) : null, best = null, worst = null;
      if (nums) { var vals = nums.filter(function (x) { return x != null; }); if (vals.length > 1) { var mx = Math.max.apply(null, vals), mn = Math.min.apply(null, vals); if (mx !== mn) { best = r[3] === 'low' ? mn : mx; worst = r[3] === 'low' ? mx : mn; } } }
      vs.forEach(function (v, i) { var cls = 'num'; if (nums && best != null && nums[i] === best) cls += ' best'; else if (nums && worst != null && nums[i] === worst) cls += ' worst'; tr.appendChild(h('td', { class: cls }, [String(r[1](v))])); });
      tb.appendChild(tr); });
    tbl.appendChild(tb);
    p.appendChild(h('section', { class: 'card' }, [h('h2', null, ['Side by side']), h('p', { class: 'lead' }, ['Green marks the best figure in a row, red the weakest. The order of the columns follows the ranking.']), h('div', { class: 'scroll' }, [tbl])]));
  }

  /* full answers */
  function ansView(p) {
    var vs = ranked().map(function (x) { return x.v; }); if (!st.pick || !vs.some(function (v) { return v.ref === st.pick; })) st.pick = vs[0].ref;
    var v = vs.filter(function (x) { return x.ref === st.pick; })[0], a = v.answers;
    var sel = h('select', { 'aria-label': 'Choose a broadcaster', onchange: function () { st.pick = this.value; render(); } }, vs.map(function (x) { var o = h('option', { value: x.ref }, [x.company + ' (' + x.ref + ')']); if (x.ref === st.pick) o.selected = true; return o; }));
    var card = h('section', { class: 'card ans' }, [h('h2', null, ['Full answers']), h('div', { class: 'sel' }, [sel, v.folder ? h('a', { href: v.folder, target: '_blank', rel: 'noopener' }, ['Open uploaded files']) : null])]);
    BQ.sections.forEach(function (s) {
      card.appendChild(h('h4', null, [s.title]));
      s.fields.forEach(function (f) { if (f.type === 'file') return; var val = fmt(f, a); if (val === '' ) return; var vv = h('div', { class: 'v' }); if (/^https?:\/\/\S+$/.test(val)) vv.appendChild(h('a', { href: val, target: '_blank', rel: 'noopener' }, [val])); else vv.textContent = val; card.appendChild(h('div', { class: 'row' }, [h('div', { class: 'k' }, [f.label]), vv])); });
    });
    p.appendChild(card);
  }
  function fmt(f, a) {
    var v = a[f.id]; if (v == null || v === '') return '';
    if (f.type === 'multi') return (v || []).join(', ');
    if (f.type === 'table') { var lines = []; (v || []).forEach(function (r, i) { if (!BQ.filled(r)) return; var lab = f.fixedRows ? f.fixedRows[i] + ': ' : (i + 1) + '. '; lines.push(lab + f.cols.map(function (c) { return r[c.id] ? r[c.id] : ''; }).filter(Boolean).join(' | ')); }); return lines.join('\n'); }
    return String(v) + (f.unit && f.type === 'number' ? ' ' + f.unit : '');
  }

  /* ---------- demo ---------- */
  function demoVendor(n, o) {
    var eq = []; for (var i = 0; i < 20; i++) eq.push(i < o.eq ? { model: 'Item ' + (i + 1), qty: '2', own: 'Owned', fw: 'v1.' + i } : {});
    eq[0] = { model: o.cam, qty: String(o.camN), own: 'Owned', fw: 'v5.00' }; eq[5] = { model: o.mix, qty: '1', own: 'Owned', fw: '3.2' };
    var a = { co_name: n, ct_name: o.cn, ct_mobile: '98950' + o.id + '2854', ct_email: o.em, ch_url: 'https://youtube.com/@' + o.em.split('@')[0], ch_subs: o.subs, ch_avg_conc: o.conc, ch_peak: o.peak, ch_views: o.views, ch_hours: o.hours, ch_brand: o.brand, ch_co: o.co, ch_rev: 'Shared', ch_rev_pct: '20', ch_promo: o.promo,
      tournaments: o.t, refs: [{ org: 'A', person: 'B', mobile: '9' }, { org: 'C', person: 'D', mobile: '9' }], largest_days: o.bd, largest_matches: o.bm, two_ground: o.tg, cam_league: o.cl, cam_ko: o.ck, cam_final: o.cf, res: o.res, replay: o.rep, overlay: o.ov, graphics: o.gfx, crew_ground: o.crew,
      equip: eq, second_kit: o.sk, avail: o.av, fw_freeze: 'Yes', uplink: o.ul, bk_enc: o.be, bk_power: o.bp, fail_hist: o.fh, restore: o.rs, site_test: 'Yes', insured: o.ins, deduct: 'Yes', own: o.own, hl: o.hl, clips: o.clips, fee: o.fee, gst: '18%', incl: o.incl, pay: '30% advance, 40% before event, 30% after', valid: '30 days',
      audio: 'Two ambient mics, mixer, headsets.', comm: 'Both are possible', sample1: 'https://youtube.com/watch?v=demo' + o.id, __files_saved: o.files };
    return { ref: 'KNPL7-BRD-000' + o.id, at: '2026-12-1' + o.id + 'T10:15:00', email: o.em, company: n, folder: 'https://drive.google.com/drive/folders/demo', status: 'Received', answers: a };
  }
  var DEMO_SUBS = null;
  function demoData() {
    if (DEMO_SUBS) return DEMO_SUBS; var T = function (k) { var r = []; for (var i = 0; i < k; i++) r.push({ name: 'T' + i, dates: 'x', grounds: '2', matches: '30', link: 'https://y' }); return r; };
    DEMO_SUBS = [
      demoVendor('Sample Broadcaster A', { id: 1, cn: 'Anil', em: 'anil@sample-a.example', subs: '48000', conc: '620', peak: '1800', views: '14000', hours: '22000', brand: 'Yes', co: 'Yes, at no extra cost', promo: ['Pre-event posts', 'Daily shorts and reels', 'WhatsApp groups', 'YouTube community posts'], t: T(4), bd: '5', bm: '60', tg: 'Yes', cl: '2', ck: '3', cf: '5 or more', res: '1080p at 30 fps', rep: 'Dedicated replay system', ov: 'Done before with live CricHeroes data', gfx: ['Score bug', 'Line-ups', 'Partnership', 'Toss and result', 'Points table', 'Sponsor strips'], crew: '7', cam: 'Sony FX6', camN: 4, mix: 'vMix 27 (PC)', eq: 14, sk: 'Yes', av: 'No, fully available for KNPL-7', ul: [{ role: 'Primary', type: 'Fibre / leased line', provider: 'BSNL', mbps: '50' }, { role: 'Backup', type: 'Bonded 4G/5G', provider: 'Airtel+Jio', mbps: '25' }], be: 'Yes', bp: ['UPS', 'Generator'], fh: 'One short drop, restored quickly', rs: 'Within 2 minutes', ins: 'Yes, both', own: 'Yes', hl: 'Within 24 hours', clips: '10', fee: '285000', incl: ['Cameras and crew', 'Internet uplink', 'Score overlay and graphics', 'Replays', 'Highlights and clips', 'Recordings'], files: 3 }),
      demoVendor('Sample Broadcaster B', { id: 2, cn: 'Biju', em: 'biju@sample-b.example', subs: '9500', conc: '180', peak: '420', views: '3200', hours: '4000', brand: 'Yes, with conditions', co: 'Yes, with conditions', promo: ['Pre-event posts'], t: T(2), bd: '3', bm: '20', tg: 'No', cl: '1', ck: '2', cf: '3', res: '720p', rep: 'Software replay', ov: 'Manual score entry', gfx: ['Score bug'], crew: '4', cam: 'Canon XA40', camN: 2, mix: 'OBS', eq: 6, sk: 'No', av: 'Yes, partly', ul: [{ role: 'Primary', type: 'Single 4G/5G', provider: 'Jio', mbps: '15' }], be: 'No', bp: ['None'], fh: 'A few drops', rs: '5 to 10 minutes', ins: 'No', own: 'Yes, with conditions', hl: 'Within 48 hours', clips: '4', fee: '195000', incl: ['Cameras and crew', 'Recordings'], files: 0 }),
      demoVendor('Sample Broadcaster C', { id: 3, cn: 'Carol', em: 'carol@sample-c.example', subs: '26000', conc: '340', peak: '900', views: '8000', hours: '12000', brand: 'Yes', co: 'Yes, at no extra cost', promo: ['Pre-event posts', 'Daily shorts and reels', 'Paid promotion'], t: T(3), bd: '4', bm: '44', tg: 'Yes', cl: '2', ck: '3', cf: '4', res: '1080p at 30 fps', rep: 'Switcher with instant replay', ov: 'Can build, will show a sample', gfx: ['Score bug', 'Line-ups', 'Toss and result', 'Sponsor strips'], crew: '6', cam: 'Blackmagic URSA', camN: 3, mix: 'ATEM Mini Extreme', eq: 10, sk: 'Yes', av: 'No, fully available for KNPL-7', ul: [{ role: 'Primary', type: 'Fibre / leased line', provider: 'Kerala Vision', mbps: '40' }, { role: 'Backup', type: 'Bonded 4G/5G', provider: 'Jio', mbps: '20' }], be: 'Yes', bp: ['UPS'], fh: 'No failures', rs: '2 to 5 minutes', ins: 'Equipment only', own: 'Yes', hl: 'Within 24 hours', clips: '8', fee: '240000', incl: ['Cameras and crew', 'Internet uplink', 'Score overlay and graphics', 'Highlights and clips', 'Recordings', 'Insurance'], files: 2 })];
    return DEMO_SUBS;
  }
  function demoApi(body) {
    return new Promise(function (res) { setTimeout(function () {
      if (body.bq === 'list') return res({ ok: true, subs: demoData(), reviews: DEMO_REV, award: DEMO_AWD, sheet: '' });
      if (body.bq === 'review') { DEMO_REV.push({ at: new Date().toISOString(), reviewer: body.reviewer, ref: body.ref, quality: body.scores.quality, reliability: body.scores.reliability, reach: body.scores.reach, commercial: body.scores.commercial, weighted: body.weighted, flags: body.flags, notes: body.notes }); return res({ ok: true }); }
      if (body.bq === 'award') { var c = demoData().filter(function (s) { return s.ref === body.ref; })[0]; DEMO_AWD = { at: new Date().toISOString(), ref: body.ref, company: c.company, by: body.by, note: body.note }; return res({ ok: true }); }
      res({ ok: true }); }, 200); });
  }
  var DEMO_REV = [], DEMO_AWD = null;

  document.getElementById('bRefresh').onclick = function () { load().catch(function (e) { alert(e.message); }); };
  document.getElementById('bPrint').onclick = function () { window.print(); };
  gate();
})();
