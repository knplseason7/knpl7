/* KNPL-7 KNPL Dream XI – free Dream XI contest (practice mode).
   Build an XI from the two squads under a Skill Rating cap; points come from the CricHeroes match MVP list; Captain 2x.
   Practice mode runs a rehearsal tournament with the real fixture engine. For the live contest replace the practice stand-in
   (newPractice / stageStart / stageFinish) with the TENVOX relay: fixtures, "started" status, playing XII, MVP list, Player of the Match. */
(function () {
  'use strict';
  const KEY = 'pp_xi_devar_v2';
  const CFG = { XI: 12, MIN_SIDE: 3, MAX_SIDE: 9, CAP_PCT: 0.8, C: 2, LADDER: 20 };
  const ROUNDS = [1, 2, 3, 4, 5];
  const ORDER = ['A-R1', 'A-R2', 'A-R3', 'B-R1', 'B-R2', 'B-R3', 'R4', 'R5', 'QF', 'SF', 'F'];
  const REFP = 3.396;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick1 = a => a[Math.floor(Math.random() * a.length)];
  const f1 = n => (Math.round(n * 10) / 10).toFixed(1);
  const KE = window.KE; KE.LOOK.on = false;
  let S = null, PLAYERS = [], PMAP = {}, VIEW = 'matches', FILTER = 'open', OPEN = null, BUILD = null, TOAST = null;

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };

  /* ---------- Dream XI rules ---------- */
  const sr = pid => PMAP[pid] ? PMAP[pid].sr : 30;
  const pool = m => S.squads[m.a].concat(S.squads[m.b]);
  const capOf = m => { const t = pool(m).map(sr).sort((x, y) => y - x).slice(0, CFG.XI).reduce((a, b) => a + b, 0); return Math.round(t * CFG.CAP_PCT / 5) * 5; };
  const sideOf = (m, pid) => S.squads[m.a].includes(pid) ? m.a : m.b;
  const used = sel => sel.reduce((a, p) => a + sr(p), 0);
  function minRest(m, sel) {                // cheapest way to finish the XI within the per-side limits (Infinity if impossible)
    const r = CFG.XI - sel.length; if (r < 0) return Infinity; if (r === 0) return 0;
    const cnt = t => sel.filter(p => sideOf(m, p) === t).length;
    const pre = t => { let c = 0; return [0].concat(S.squads[t].filter(p => !sel.includes(p)).map(sr).sort((x, y) => x - y).map(v => c += v)); };
    const pa = pre(m.a), pb = pre(m.b), ca = cnt(m.a), cb = cnt(m.b); let best = Infinity;
    for (let x = 0; x <= r; x++) { const y = r - x; if (x >= pa.length || y >= pb.length) continue; const na = ca + x, nb = cb + y; if (na < CFG.MIN_SIDE || na > CFG.MAX_SIDE || nb < CFG.MIN_SIDE || nb > CFG.MAX_SIDE) continue; best = Math.min(best, pa[x] + pb[y]); }
    return best;
  }
  function canAdd(m, sel, pid) {            // keeps a valid XI still reachable
    if (sel.includes(pid) || sel.length >= CFG.XI) return false;
    const n = sel.concat(pid);
    return used(n) + minRest(m, n) <= capOf(m);
  }
  function validate(m, xi, c) {
    if (xi.length !== CFG.XI) return `Pick ${CFG.XI} players (you have ${xi.length}).`;
    if (used(xi) > capOf(m)) return 'Your XI is over the Skill Rating cap.';
    for (const t of [m.a, m.b]) { const n = xi.filter(p => sideOf(m, p) === t).length; if (n < CFG.MIN_SIDE) return `Pick at least ${CFG.MIN_SIDE} players from ${T(t).name}.`; if (n > CFG.MAX_SIDE) return `Pick at most ${CFG.MAX_SIDE} players from ${T(t).name}.`; }
    if (!c || !xi.includes(c)) return 'Choose your Captain (C). Captain points count double.';
    return '';
  }
  function randomXI(m) {
    for (let k = 0; k < 40; k++) { let sel = []; shuffle(pool(m)).forEach(p => { if (canAdd(m, sel, p)) sel.push(p); });
      if (sel.length === CFG.XI) { const c = pick1(sel); if (!validate(m, sel, c)) return { xi: sel, c }; } }
    return null;
  }

  /* ---------- practice tournament (stand-in for the live relay) ---------- */
  function newPractice(user) {
    const st = KE.newState(), ids = shuffle(st.teams.map(t => t.id));
    st.groups = { A: ids.slice(0, 8), B: ids.slice(8) }; st.draw.groupsDone = true;
    ['A', 'B'].forEach(g => { const s = shuffle(st.groups[g]); st.lot[g] = [[s[0], s[1]], [s[2], s[3]], [s[4], s[5]], [s[6], s[7]]]; });
    const pl = shuffle(PLAYERS), squads = {};
    st.teams.forEach((t, i) => squads[t.id] = pl.slice(i * 12, i * 12 + 12).map(p => p.id));
    const strength = {}; st.teams.forEach(t => strength[t.id] = 0.5 + Math.random());
    const names = ['Anand R', 'Meera S', 'Vishnu K', 'Gayathri N', 'Arjun P', 'Lakshmi M', 'Rahul V', 'Devika T', 'Hari C', 'Sneha B', 'Nikhil D', 'Anjana E'];
    S = { user: user || null, st, ptr: 0, squads, strength, bots: names.map((n, i) => ({ id: 'b' + i, name: n + ' (sample)', m: {}, l: {} })), res: {}, lres: {}, picks: { m: {}, l: {} } };
    BUILD = null; ensure('A-R1'); ensure('B-R1'); save();
  }
  function ensure(id) { if (!S.st.stages[id]) { try { KE.generate(S.st, id); } catch (e) { } } }
  const mstate = m => m.status === 'done' ? 'done' : (m.live ? 'live' : 'open');
  const stageMatches = id => S.st.matches.filter(m => m.stage === id);
  const curStage = () => ORDER[S.ptr] || null;
  const stageFor = (g, n) => n <= 3 ? g + '-R' + n : 'R' + n;
  const ladderClosed = (g, n) => stageMatches(stageFor(g, n)).some(m => m.group === g && (m.live || m.status === 'done'));
  function lockMatch(m) { m.live = true; S.bots.forEach(b => { const x = randomXI(m); if (x) b.m[m.no] = x; }); }
  function startedRounds() { ['A', 'B'].forEach(g => ROUNDS.forEach(n => { const k = g + n; if (ladderClosed(g, n)) S.bots.forEach(b => { if (!b.l[k]) b.l[k] = pick1(S.st.groups[g]); }); })); }
  function stageStart() { const id = curStage(); if (!id) return; ensure(id); stageMatches(id).forEach(m => { if (!m.live && m.status !== 'done') lockMatch(m); }); startedRounds(); save(); }
  function simResult(m) {
    const sa = S.strength[m.a] || 1, sb = S.strength[m.b] || 1, aw = Math.random() < sa / (sa + sb), ra = 70 + Math.floor(Math.random() * 70), rb = 70 + Math.floor(Math.random() * 70);
    return { winner: aw ? m.a : m.b, ra: aw ? Math.max(ra, rb + 1) : Math.min(ra, rb - 1), oa: '10', rb: aw ? Math.min(rb, ra - 1) : Math.max(rb, ra + 1), ob: '10', sim: true };
  }
  function mvpSim(m, w) {                     // stand-in for the CricHeroes match MVP list
    const out = {};
    [m.a, m.b].forEach(t => S.squads[t].forEach(pid => { let v = Math.pow(Math.random(), 1.4) * 9 * (0.5 + sr(pid) / 100) * (t === w ? 1.3 : 0.9); if (Math.random() < 0.22) v = 0; out[pid] = Math.round(v * 10) / 10; }));
    return out;
  }
  function stageFinish() {
    const id = curStage(); if (!id) return; ensure(id);
    stageMatches(id).forEach(m => {
      if (m.status === 'done') return; if (!m.live) lockMatch(m);
      KE.setResult(S.st, m.no, simResult(m));
      const w = m.result.winner, mvp = mvpSim(m, w), wt = S.squads[w].slice().sort((x, y) => mvp[y] - mvp[x]), all = Object.keys(mvp).sort((x, y) => mvp[y] - mvp[x]);
      S.res[m.no] = { w, mvp, perf: all[0], top2: wt.slice(0, 2), pom: wt[0] };
    });
    ['A', 'B'].forEach(g => ROUNDS.forEach(n => { const k = g + n, sid = stageFor(g, n), ms = stageMatches(sid).filter(m => m.group === g); if (!S.lres[k] && S.st.stages[sid] && ms.length && ms.every(m => m.status === 'done')) S.lres[k] = KE.standings(S.st, g)[0].id; }));
    S.ptr++; const nx = curStage(); if (nx) ensure(nx); startedRounds(); save();
  }

  /* ---------- scoring: Total = sum(regular) + 2 x Captain ---------- */
  function pillars(m, pid) {                  // the 4 Skill Rating parts for one player in one match
    const r = S.res[m.no], v = r.mvp[pid] || 0;
    const P = Math.min(100, v / REFP * 100), W = S.squads[r.w].includes(pid) && r.top2.includes(pid) ? 100 : 0, A = r.pom === pid ? 100 : 0, C = v >= 1 ? 100 : 0;
    return { v, P, W, A, C, sr: (0.55 * P + 0.15 * W + 0.10 * A + 0.10 * C) / 0.90 };
  }
  function scoreXI(p, m) {
    if (!p || !p.xi || m.status !== 'done' || !S.res[m.no]) return null;
    const rows = p.xi.map(pid => { const base = S.res[m.no].mvp[pid] || 0, mult = pid === p.c ? CFG.C : 1; return { pid, base, mult, pts: base * mult }; });
    return { rows, total: rows.reduce((a, r) => a + r.pts, 0) };
  }
  function totalFor(picks) {
    let t = 0; S.st.matches.forEach(m => { const s = scoreXI(picks.m[m.no], m); if (s) t += s.total; });
    Object.keys(S.lres).forEach(k => { if (picks.l[k] && picks.l[k] === S.lres[k]) t += CFG.LADDER; });
    return t;
  }

  /* ---------- helpers ---------- */
  const T = id => KE.team(S.st, id);
  const logo = id => `<img src="assets/teams/${id}.png" alt="" loading="lazy">`;
  const ph = id => `<img class="ph" src="assets/p/${id}.jpg" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`;
  const pname = id => PMAP[id] ? PMAP[id].n : id;
  const toast = t => { TOAST = t; render(); clearTimeout(toast.h); toast.h = setTimeout(() => { TOAST = null; render(); }, 1800); };
  const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const ICON = { matches: svg('<circle cx="12" cy="12" r="9"/><path d="M5 8c4 3 10 3 14 0M5 16c4-3 10-3 14 0"/>'), ladder: svg('<path d="M7 3v18M17 3v18M7 7h10M7 12h10M7 17h10"/>'), ranks: svg('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>'), learn: svg('<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>'), give: svg('<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>') };
  const PAW = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><ellipse cx="6" cy="10" rx="2.2" ry="3"/><ellipse cx="18" cy="10" rx="2.2" ry="3"/><ellipse cx="10" cy="5.5" rx="2.2" ry="3"/><ellipse cx="14" cy="5.5" rx="2.2" ry="3"/><path d="M12 11c-3.5 0-6 3-6 5.5C6 19 8 20 10 19.5c1.5-.4 2.5-.4 4 0 2 .5 4-.5 4-3C18 14 15.5 11 12 11z"/></svg>';

  /* ---------- views ---------- */
  function viewJoin() {
    return `<section class="card hero"><div class="logos"><img class="lg-knpl" src="assets/knpl.png" alt="KNPL"><span class="x">&times;</span><span class="lg-rr"><img src="assets/devar.png" alt="Devar"></span></div>
    <h1>KNPL Dream XI</h1><div class="tag">Pick. Cheer. Win. Repeat.</div>
    <p class="mut">Build your Dream XI for every KNPL-7 match. Free to play, presented by Devar.</p>
    <div class="pts"><div><b>Pick 12</b>XI + Impact Sub, under the Skill Rating cap</div><div><b>Captain 2&times;</b>double points</div><div><b>Score</b>with real match MVP points</div></div></section>
    <form class="card" id="join" novalidate><h2>Join the contest</h2><p class="mut">Name and mobile number are all we need. There is no fee to play.</p>
    <label for="nm">Your name</label><input id="nm" type="text" autocomplete="name" maxlength="40" placeholder="e.g. Anand R">
    <label for="mb">Mobile number</label><input id="mb" type="tel" inputmode="numeric" autocomplete="tel" maxlength="10" placeholder="10-digit mobile number">
    <label class="chk"><input type="checkbox" id="c0"><span>I am 18 years or older.</span></label>
    <label class="chk"><input type="checkbox" id="c1"><span>I agree to the contest rules and to my name appearing on the leaderboard.</span></label>
    <label class="chk"><input type="checkbox" id="c2"><span>Optional: Devar (SHV Dairy Products) may send me contest and product updates on this number.</span></label>
    <div class="err" id="jerr" role="alert"></div><button class="btn" type="submit">${PAW} Start building</button></form>`;
  }
  function matchCard(m) {
    const a = T(m.a), b = T(m.b), s = mstate(m), p = S.picks.m[m.no], open = OPEN === m.no, sc = scoreXI(p, m);
    const pill = s === 'open' ? '<span class="pill p-open">Open</span>' : s === 'live' ? '<span class="pill p-live">Locked · live</span>' : '<span class="pill p-done">Final</span>';
    const mine = s === 'done' && sc ? `<span class="pill p-you">${f1(sc.total)} pts</span>` : (p && p.xi ? '<span class="pill p-you">XI ready</span>' : '');
    let body = '';
    if (open) {
      body = `<div class="mb"><div class="capbox"><span>Skill Rating cap <b>${capOf(m)}</b></span><span>Squads <b>${S.squads[m.a].length} + ${S.squads[m.b].length}</b></span></div>
      ${p && p.xi ? `<p><b>Your XI</b> · SR ${used(p.xi)} of ${capOf(m)} · Captain ${esc(pname(p.c))}</p>` : '<p class="mut">You have not built an XI for this match yet.</p>'}
      ${s === 'open' ? `<button class="btn" data-act="build" data-m="${m.no}">${p && p.xi ? 'Edit my XI' : 'Build my XI'}</button><p class="mut" style="font-size:.85rem">Your team locks when the match starts. You can change it any time before that.</p>` : '<p class="mut">This match has started, so teams are locked.</p>'}
      ${s === 'done' ? resultBlock(m, p, sc) : ''}</div>`;
    }
    return `<article class="card mc"><button class="mh" data-act="toggle" data-m="${m.no}" aria-expanded="${open}"><div class="vs"><span class="tm">${logo(m.a)}<span>${esc(a.name)}</span></span><span class="tm">${logo(m.b)}<span>${esc(b.name)}</span></span></div><div class="side">${pill}${mine}</div></button>
    <div class="meta">${KE.fmtDate(S.st, m.day)} · ${KE.clock12(S.st, m.start)} · ${esc(S.st.settings.grounds[m.ground])} · ${esc(KE.matchLabel(S.st, m))}</div>${body}</article>`;
  }
  function resultBlock(m, p, sc) {
    const r = S.res[m.no], rows = (sc ? sc.rows : []).slice().sort((x, y) => y.pts - x.pts);
    return `<div class="rs"><h3>${esc(T(r.w).name)} won</h3>
    ${sc ? `<p><b>Your XI: ${f1(sc.total)} points</b></p><div class="tw"><table><thead><tr><th>Player</th><th>MVP</th><th>&times;</th><th>Pts</th><th>P</th><th>W</th><th>A</th><th>C</th><th>SR</th></tr></thead><tbody>${rows.map(x => { const q = pillars(m, x.pid); return `<tr><td class="pc">${ph(x.pid)}${esc(pname(x.pid))}${x.mult === CFG.C ? ' (C)' : ''}</td><td>${f1(x.base)}</td><td>${x.mult}</td><td><b>${f1(x.pts)}</b></td><td>${Math.round(q.P)}</td><td>${Math.round(q.W)}</td><td>${Math.round(q.A)}</td><td>${Math.round(q.C)}</td><td>${Math.round(q.sr)}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="mut">You did not build an XI for this match.</p>'}
    <p class="mut" style="font-size:.84rem">P Performance, W Win Impact, A Awards, C Consistency, SR Match Skill Rating: the same parts as the KNPL-7 Skill Rating, worked out for this one match (Experience is left out and the four parts are scaled to 100). Points are the match MVP points; Captain 2&times;.</p></div>`;
  }
  function viewBuilder() {
    const m = S.st.matches.find(x => x.no === BUILD.no), sel = BUILD.xi, cap = capOf(m), u = used(sel), left = cap - u;
    const side = id => sel.filter(p => sideOf(m, p) === id).length;
    let list = pool(m).slice().sort((x, y) => sr(y) - sr(x)); if (BUILD.f !== 'all') list = list.filter(p => sideOf(m, p) === BUILD.f);
    const err = validate(m, sel, BUILD.c);
    return `<div class="card"><button class="btn alt sm" data-act="back">← Back to matches</button>
      <h2 style="margin-top:12px">Build your XI</h2><div class="vs2">${logo(m.a)}<b>${esc(T(m.a).name)}</b> <span class="mut">v</span> ${logo(m.b)}<b>${esc(T(m.b).name)}</b></div>
      <div class="meter" role="img" aria-label="Skill Rating used ${u} of ${cap}"><i style="width:${Math.min(100, u / cap * 100)}%"></i></div>
      <div class="capbox"><span>Players <b>${sel.length}/${CFG.XI}</b></span><span>Skill Rating <b>${u}/${cap}</b></span><span>Left <b>${left}</b></span></div>
      <div class="capbox"><span>${esc(T(m.a).name)} <b>${side(m.a)}</b></span><span>${esc(T(m.b).name)} <b>${side(m.b)}</b></span></div>
      <p class="mut" style="font-size:.86rem">Choose ${CFG.XI} players: your XI plus an Impact Sub, ${CFG.MIN_SIDE} to ${CFG.MAX_SIDE} from each team, within the cap. Then tap C to make one player your Captain; his points count ${CFG.C}&times;.</p>
      <div class="chips"><button class="chip" data-act="bf" data-f="all" aria-pressed="${BUILD.f === 'all'}">Both teams</button><button class="chip" data-act="bf" data-f="${m.a}" aria-pressed="${BUILD.f === m.a}">${esc(T(m.a).name)}</button><button class="chip" data-act="bf" data-f="${m.b}" aria-pressed="${BUILD.f === m.b}">${esc(T(m.b).name)}</button></div>
      </div>
    <div class="card" style="padding:6px 12px">${list.map(pid => { const on = sel.includes(pid), ok = on || canAdd(m, sel, pid); return `<div class="pr${on ? ' on' : ''}${ok ? '' : ' off'}"><button class="pb" data-act="tog" data-p="${pid}" ${ok ? '' : 'disabled'} aria-pressed="${on}">${ph(pid)}<span class="pn">${esc(pname(pid))}<small>${esc(T(sideOf(m, pid)).name)}</small></span><span class="srt">SR ${sr(pid)}</span><span class="tick">${on ? '✓' : '+'}</span></button>${on ? `<button class="cv${BUILD.c === pid ? ' act' : ''}" data-act="cap" data-p="${pid}" aria-pressed="${BUILD.c === pid}">C</button>` : ''}</div>`; }).join('')}</div>
    <div class="savebar"><div class="err" role="alert">${esc(err)}</div><button class="btn" data-act="savexi" ${err ? 'disabled' : ''}>Save my XI</button></div>`;
  }
  function viewMatches() {
    const ms = S.st.matches.slice().sort((x, y) => x.day - y.day || x.start - y.start || x.no - y.no), list = ms.filter(m => FILTER === 'all' || mstate(m) === FILTER);
    let h = `<div class="chips" role="group" aria-label="Filter">${[['open', 'Open'], ['live', 'Live'], ['done', 'Done'], ['all', 'All']].map(([k, l]) => `<button class="chip" data-act="filter" data-f="${k}" aria-pressed="${FILTER === k}">${l} (${k === 'all' ? ms.length : ms.filter(m => mstate(m) === k).length})</button>`).join('')}</div>`;
    if (!list.length) h += `<div class="card mut">No matches here right now. New matches appear as soon as the fixture is loaded.</div>`;
    let last = '';
    list.forEach(m => { const k = KE.fmtDate(S.st, m.day) + ' · ' + KE.STAGE_NAME[m.stage] + (m.group && m.kind === 'league' ? ' · Group ' + m.group : ''); if (k !== last) { h += `<div class="stg">${esc(k)}</div>`; last = k; } h += matchCard(m); });
    return h + practicePanel();
  }
  function viewLadder() {
    let h = `<div class="card"><h2>Ladder leaders (bonus)</h2><p class="mut">Who will be Rank 1 in each group after each round? +${CFG.LADDER} points for every correct call. A round locks the moment its first match starts.</p></div>`;
    ROUNDS.forEach(n => {
      h += `<div class="card"><h3>Round ${n}${n === 1 ? ' · RSM match' : ''}</h3><div class="lad">`;
      ['A', 'B'].forEach(g => {
        const k = g + n, closed = ladderClosed(g, n), res = S.lres[k], mine = S.picks.l[k];
        const opts = `<option value="">Skip</option>` + S.st.groups[g].map(id => `<option value="${id}"${mine === id ? ' selected' : ''}>${esc(T(id).name)}</option>`).join('');
        h += `<div><label for="l${k}">Group ${g} leader</label><select id="l${k}" data-act="lad" data-k="${k}" ${closed ? 'disabled' : ''}>${opts}</select>
        <div class="rs">${res ? `Rank 1 was <b>${esc(T(res).name)}</b>. ${mine ? (mine === res ? '<span class="ok">+' + CFG.LADDER + '</span>' : '<span class="no">No points</span>') : '<span class="mut">You skipped</span>'}` : closed ? '<span class="mut">Locked. Result after the round.</span>' : '<span class="mut">Open until Round ' + n + ' starts</span>'}</div></div>`;
      });
      h += `</div></div>`;
    });
    return h + practicePanel();
  }
  function viewRanks() {
    const rows = S.bots.map(b => ({ n: b.name, t: totalFor({ m: b.m, l: b.l }) })).concat([{ n: S.user.name, t: totalFor(S.picks), me: 1 }]).sort((a, b) => b.t - a.t);
    return `<div class="card"><h2>KNPL Dream XI Leaderboard</h2><p class="mut">Practice players are samples so you can see how it feels. Equal scores share the same rank.</p><div class="tw"><table><thead><tr><th>#</th><th>Player</th><th>Points</th></tr></thead><tbody>${rows.map(r => { const rk = 1 + rows.findIndex(x => Math.abs(x.t - r.t) < 1e-9); return `<tr class="${r.me ? 'me' : ''}"><td>${rk}</td><td style="text-align:left">${esc(r.n)}${r.me ? ' (you)' : ''}</td><td>${f1(r.t)}</td></tr>`; }).join('')}</tbody></table></div></div>` + practicePanel();
  }
  function viewLearn() {
    return `<div class="card"><h2>How the Dream XI works</h2><ol class="steps"><li><b>Pick a match.</b> Open matches appear as soon as the fixture is loaded.</li><li><b>Build your XI.</b> Choose ${CFG.XI} players (your XI plus an Impact Sub) from the two squads, ${CFG.MIN_SIDE} to ${CFG.MAX_SIDE} from each team.</li><li><b>Stay under the Skill Rating cap.</b> Every player's cost is his KNPL-7 Skill Rating. The cap is ${Math.round(CFG.CAP_PCT * 100)}% of the best possible 12 in that match, so you cannot simply take all the stars.</li><li><b>Choose a Captain.</b> His points count ${CFG.C}&times;.</li><li><b>Teams lock</b> when the match starts in CricHeroes. Nobody can change a locked team.</li><li><b>Score.</b> Each player earns his match MVP points. Total = the other eleven players + ${CFG.C} &times; Captain.</li></ol></div>
    <div class="card"><h2>The Skill Rating, match by match</h2><p>After every match you see four of the five Skill Rating parts worked out for each player in your XI.</p><div class="how">
    ${[['P', 'Performance', 55, 'MVP points earned in the match, against the KNPL-7 reference.'], ['W', 'Win Impact', 15, 'Full marks if the team won and the player was among its top 2 MVP scorers.'], ['A', 'Awards', 10, 'Full marks for the Player of the Match.'], ['C', 'Consistency', 10, 'Full marks for scoring at least 1 MVP point.']].map(([c, n, w, d]) => `<div class="pk c-${c}"><em>${w}%</em><b>${n}</b><small style="margin:0">${d}</small></div>`).join('')}</div>
    <p class="mut" style="font-size:.88rem">Experience (10%) counts matches over seasons, so a single match leaves it out and scales the four parts to 100.</p></div>
    <div class="card"><h2>Fair play</h2><p class="mut">Free to enter, no payment of any kind. No cash prizes. Prizes, if any, are gifts from the sponsor. Teams stay hidden from others until the match locks. If CricHeroes corrects a statistic, scores are recalculated before they become final.</p></div>
    <div class="card"><h2>Presented by Devar</h2><p>"Delivering Freshness Through Innovation." Pure ghee and dairy, made with hygiene and traced batch by batch.</p><a class="btn alt" href="https://shvdairyproducts.com/" target="_blank" rel="noopener">Visit shvdairyproducts.com</a></div>`;
  }
  /* UPI app-button health: donors report "My payment failed"; after more than 5 different phones report,
   * the shared counter (Finance Desk worker /payfail) switches the button off for everyone. */
  const PF_API = 'https://knpl7-finance-api.sobhapremierleague2020.workers.dev/payfail', PF_PAGE = 'devar';
  const UPIH = { off: false, failed: false, checked: false };
  try { UPIH.off = localStorage.getItem('knpl_upi_off') === '1'; } catch (e) { }
  function upiHealth() {
    if (UPIH.checked) return; UPIH.checked = true;
    fetch(PF_API, { method: 'POST', body: JSON.stringify({ fn: 'status' }) }).then(r => r.json()).then(j => {
      if (!j.ok) return; const off = !!j.result.off; try { localStorage.setItem('knpl_upi_off', off ? '1' : '0'); } catch (e) { }
      if (off !== UPIH.off) { UPIH.off = off; if (VIEW === 'give') render(); }
    }).catch(() => { });
  }
  function payFailed() {
    UPIH.failed = true; render();
    let dev = ''; try { dev = localStorage.getItem('knpl_dev') || ''; if (!dev) { dev = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem('knpl_dev', dev); } } catch (e) { }
    const ua = navigator.userAgent, app = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : 'Other';
    fetch(PF_API, { method: 'POST', body: JSON.stringify({ fn: 'fail', page: PF_PAGE, dev, app }) }).then(r => r.json()).then(j => {
      if (j.ok && j.result.off) { UPIH.off = true; try { localStorage.setItem('knpl_upi_off', '1'); } catch (e) { } }
    }).catch(() => { });
  }
  function viewGive() {
    const UPI = '339980003460298@cnrb';
    return `<div class="card"><h2>Give a little, if you wish</h2><p>Playing is free and always will be. If you like, you can give Rs. 5 to Sahayog and Rs. 5 to Farmrise, or Rs. 10 as KNPL Social Welfare for both. It is entirely voluntary. It is not a fee, it does not buy entries, and it never affects your points, rank or prizes. The money raised is used only for these two causes.</p></div>
    <div class="card"><blockquote class="quote">At KNPL, we believe the greatest use of a human is to be useful. Through SAHAYOG and FARMRISE, we channel our resources to support community welfare and sustainable agriculture, touching lives beyond the boundary.</blockquote>
    <p><b>Sahayog:</b> the money raised will go towards medical help for Mr. Akshaydev, handed to him directly.</p><p><b>Farmrise:</b> an initiative to support a financially backward farmer by giving him something he needs to uplift his farming.</p></div>
    <div class="card"><h3>Pay in 3 easy steps</h3>
    <ol class="steps"><li>Copy the UPI ID below, or scan the QR code with any UPI app from another phone.</li><li>Open GPay, PhonePe, Paytm or any UPI app, choose <b>Pay to UPI ID</b>, and paste it.</li><li>Choose how to give, and type the matching words in the payment note or remarks, so ONE can match your payment to its cause:<br>\u2022 <b>Rs. 10</b> for both causes: note <b>KNPL Social Welfare</b><br>\u2022 <b>Rs. 5</b> to Sahayog only: note <b>Sahayog</b><br>\u2022 <b>Rs. 5</b> to Farmrise only: note <b>Farmrise</b></li></ol>
    <div class="upi"><span class="mut">UPI ID</span><b id="upiid">${UPI}</b></div>
    <div class="give"><button class="btn" data-act="copy" data-v="${UPI}">Copy UPI ID</button>${UPIH.off ? '' : `<a class="btn alt" href="upi://pay?pa=${UPI}&pn=ONE&cu=INR">Open my UPI app</a>`}</div>
    ${UPIH.off ? '' : UPIH.failed ? `<div class="pfail" role="status"><b>Sorry for the trouble.</b> Please use the other way: tap <b>Copy UPI ID</b> above, open GPay / PhonePe / Paytm, choose <b>Pay to UPI ID</b> and paste it. Or scan the QR below from another phone, or use the bank details. These always work.<span class="ml">UPI ID copy ചെയ്ത് UPI app-ൽ "Pay to UPI ID"-ൽ paste ചെയ്ത് pay ചെയ്യുക, അല്ലെങ്കിൽ QR scan ചെയ്യുക.</span></div>`
      : `<p class="pf"><button class="linkish" data-act="payfail">My payment failed</button></p>`}
    <div class="qr"><img src="assets/one-upi-qr.png" alt="UPI QR code for ONE" width="200" height="200"><p class="mut">Scan with any UPI app. Pay Rs. 10 with the note KNPL Social Welfare to support both causes.</p></div>
    <p class="mut" style="font-size:.88rem">Payee: ONE (Organization For Namboodiris Evolution) \u00b7 Canara Bank, Pattikkad. Both causes are collected through ONE. ${UPIH.off ? 'Copy the UPI ID or scan the QR. That always works.' : 'If the &quot;Open my UPI app&quot; button does not work, tap &quot;My payment failed&quot; and use the UPI ID or QR. That always works.'}</p></div>
    <div class="card"><h3>Prefer a bank transfer?</h3><p class="mut">A/c name ONE (Organization For Namboodiris Evolution) \u00b7 Canara Bank, Pattikkad branch</p><div class="give"><button class="btn alt" data-act="copy" data-v="120040460298">Copy account number</button><button class="btn alt" data-act="copy" data-v="CNRB0007457">Copy IFSC</button></div></div>`;
  }
  const stageLabel = id => (KE.STAGES.find(s => s.id === id) || { label: id }).label;
  function practicePanel() {
    const id = curStage();
    return `<div class="prac"><b>Practice controls</b> · Only for this rehearsal. In the live contest, teams lock by themselves when CricHeroes shows a match as started.
    <div>${id ? 'Next stage: ' + esc(stageLabel(id)) : 'The practice tournament is complete.'}</div><div class="row">
    ${id ? `<button class="btn alt sm" data-act="start">Start matches (locks teams)</button><button class="btn alt sm" data-act="finish">Finish matches (results)</button>` : ''}
    <button class="btn alt sm" data-act="reset">Start a new practice</button></div></div>`;
  }

  /* ---------- render ---------- */
  function render() {
    const app = $('#app'), nav = $('#nav'); $('#demo').hidden = false;
    if (!S.user) { nav.hidden = true; app.innerHTML = viewJoin(); return; }
    nav.hidden = false;
    nav.innerHTML = [['matches', 'Matches'], ['ladder', 'Ladder'], ['ranks', 'Ranks'], ['learn', 'Learn'], ['give', 'Give']].map(([k, l]) => `<button data-act="tab" data-v="${k}" aria-current="${VIEW === k}">${ICON[k]}<span>${l}</span></button>`).join('');
    const hello = `<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><b>${esc(S.user.name)}</b><div class="mut" style="font-size:.88rem">Your points</div></div><div class="big">${f1(totalFor(S.picks))}</div></div>`;
    const body = BUILD ? viewBuilder() : (VIEW === 'learn' || VIEW === 'give' ? '' : hello) + ({ matches: viewMatches, ladder: viewLadder, ranks: viewRanks, learn: viewLearn, give: viewGive }[VIEW])();
    app.innerHTML = body + (TOAST ? `<div class="toast" role="status">${esc(TOAST)}</div>` : '');
  }

  /* ---------- events ---------- */
  document.addEventListener('submit', e => {
    if (e.target.id !== 'join') return; e.preventDefault();
    const nm = $('#nm').value.trim().replace(/\s+/g, ' '), mb = $('#mb').value.replace(/\D/g, ''), err = $('#jerr');
    if (nm.length < 2) return err.textContent = 'Please enter your name.';
    if (!/^[6-9]\d{9}$/.test(mb)) return err.textContent = 'Please enter a valid 10-digit mobile number.';
    if (!$('#c0').checked) return err.textContent = 'This contest is for players aged 18 or above.';
    if (!$('#c1').checked) return err.textContent = 'Please agree to the contest rules to continue.';
    S.user = { name: nm, mobile: mb, adult: true, contact: $('#c2').checked, at: Date.now() }; save(); render(); window.scrollTo(0, 0);
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
    if (a === 'tab') { VIEW = b.dataset.v; OPEN = null; BUILD = null; if (VIEW === 'give') upiHealth(); render(); window.scrollTo(0, 0); }
    else if (a === 'payfail') payFailed();
    else if (a === 'filter') { FILTER = b.dataset.f; render(); }
    else if (a === 'toggle') { const n = +b.dataset.m; OPEN = OPEN === n ? null : n; render(); }
    else if (a === 'build') { const n = +b.dataset.m, m = S.st.matches.find(x => x.no === n); if (mstate(m) !== 'open') return; const p = S.picks.m[n] || {}; BUILD = { no: n, xi: (p.xi || []).slice(), c: p.c || null, f: 'all' }; render(); window.scrollTo(0, 0); }
    else if (a === 'back') { BUILD = null; render(); }
    else if (a === 'bf') { BUILD.f = b.dataset.f; render(); }
    else if (a === 'tog') { const m = S.st.matches.find(x => x.no === BUILD.no), p = b.dataset.p, i = BUILD.xi.indexOf(p); if (i >= 0) { BUILD.xi.splice(i, 1); if (BUILD.c === p) BUILD.c = null; } else if (canAdd(m, BUILD.xi, p)) BUILD.xi.push(p); render(); }
    else if (a === 'cap') { BUILD.c = b.dataset.p; render(); }
    else if (a === 'savexi') { const m = S.st.matches.find(x => x.no === BUILD.no); if (mstate(m) !== 'open') { toast('This match has started. Teams are locked.'); BUILD = null; return; } if (validate(m, BUILD.xi, BUILD.c)) return; S.picks.m[BUILD.no] = { xi: BUILD.xi.slice(), c: BUILD.c }; save(); BUILD = null; render(); toast('XI saved. Good luck!'); }
    else if (a === 'start') { stageStart(); render(); }
    else if (a === 'finish') { stageFinish(); render(); toast('Results are in'); }
    else if (a === 'reset') { if (confirm('Start a new practice tournament? Your practice teams will be cleared.')) { newPractice(S.user); OPEN = null; render(); } }
    else if (a === 'copy') { try { navigator.clipboard.writeText(b.dataset.v); toast('Copied'); } catch (x) { toast(b.dataset.v); } }
  });
  document.addEventListener('change', e => {
    const s = e.target.closest('select[data-act=lad]'); if (!s) return; const k = s.dataset.k;
    if (ladderClosed(k[0], +k.slice(1))) return; S.picks.l[k] = s.value || undefined; save(); toast('Saved');
  });

  fetch('data/players.json?v=2').then(r => r.json()).then(p => {
    PLAYERS = p; p.forEach(x => PMAP[x.id] = x);
    S = load(); if (!S || !S.st || !S.squads) newPractice(S && S.user);
    render();
  }).catch(() => { $('#app').innerHTML = '<div class="card">Could not load the page data. Please refresh.</div>'; });
  window.PP = { get S() { return S; }, stageStart, stageFinish, render };
})();
