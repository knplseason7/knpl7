/* KNPL-7 Roms N Raks Paw Picks – free prediction contest (practice mode).
   Practice mode runs a rehearsal tournament in the browser with the real fixture engine. For the live contest, replace
   Source (bottom of file) with the TENVOX relay feed: fixtures, "started" status, scorecards and the MVP list. */
(function () {
  'use strict';
  const KEY = 'pp_demo_v1';
  const PTS = { win: 10, perf: 15, impact: 10, award: 15, cons: 5, ladder: 20 };
  const ROUNDS = [1, 2, 3, 4, 5];                       // ladder rounds that have a "Rank 1" pick
  const ORDER = ['A-R1', 'A-R2', 'A-R3', 'B-R1', 'B-R2', 'B-R3', 'R4', 'R5', 'QF', 'SF', 'F'];
  const REFP = 3.396;                                   // Performance reference (MVP per match), as on the Skill Rating page
  const PILLARS = [
    { k: 'perf', cls: 'P', name: 'Performance', w: 55, pts: PTS.perf, q: 'Top performer', d: 'Who will earn the most MVP points in this match?' },
    { k: 'impact', cls: 'W', name: 'Win Impact', w: 15, pts: PTS.impact, q: 'Match winner', d: 'Who will be one of the winning team’s top 2 MVP scorers?' },
    { k: 'award', cls: 'A', name: 'Awards', w: 10, pts: PTS.award, q: 'Player of the Match', d: 'Who will take the Player of the Match award?' },
    { k: 'cons', cls: 'C', name: 'Consistency', w: 10, pts: PTS.cons, q: 'Steady star', d: 'Pick a player you trust to score at least 1 MVP point.' }
  ];
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick1 = a => a[Math.floor(Math.random() * a.length)];
  const KE = window.KE; KE.LOOK.on = false;
  let S = null, PLAYERS = [], PMAP = {}, VIEW = 'matches', FILTER = 'open', OPEN = null, TOAST = null;

  /* ---------- storage ---------- */
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };

  /* ---------- practice tournament (stand-in for the live relay) ---------- */
  function newPractice(user) {
    const st = KE.newState(), ids = shuffle(st.teams.map(t => t.id));
    st.groups = { A: ids.slice(0, 8), B: ids.slice(8) }; st.draw.groupsDone = true;
    ['A', 'B'].forEach(g => { const s = shuffle(st.groups[g]); st.lot[g] = [[s[0], s[1]], [s[2], s[3]], [s[4], s[5]], [s[6], s[7]]]; });
    const pool = shuffle(PLAYERS), squads = {};
    st.teams.forEach((t, i) => squads[t.id] = pool.slice(i * 12, i * 12 + 12).map(p => p.id));
    const strength = {}; st.teams.forEach(t => strength[t.id] = 0.5 + Math.random());
    const names = ['Anand R', 'Meera S', 'Vishnu K', 'Gayathri N', 'Arjun P', 'Lakshmi M', 'Rahul V', 'Devika T', 'Hari C', 'Sneha B', 'Nikhil D', 'Anjana E'];
    const bots = names.map((n, i) => ({ id: 'b' + i, name: n + ' (sample)', m: {}, l: {} }));
    S = { user: user || null, st, ptr: 0, squads, strength, bots, res: {}, lres: {}, picks: { m: {}, l: {} } };
    ensure('A-R1'); ensure('B-R1');
    save();
  }
  function ensure(id) { if (!S.st.stages[id]) { try { KE.generate(S.st, id); } catch (e) { } } }
  const mstate = m => m.status === 'done' ? 'done' : (m.live ? 'live' : 'open');
  const stageMatches = id => S.st.matches.filter(m => m.stage === id);
  const curStage = () => ORDER[S.ptr] || null;
  function lotBots(m) {
    S.bots.forEach(b => { const sq = S.squads[m.a].concat(S.squads[m.b]);
      b.m[m.no] = { win: pick1([m.a, m.b]), perf: pick1(sq), impact: pick1(sq), award: pick1(sq), cons: pick1(sq) }; });
  }
  function stageStart() {
    const id = curStage(); if (!id) return; ensure(id);
    stageMatches(id).forEach(m => { if (!m.live && m.status !== 'done') { m.live = true; lotBots(m); } });
    startedRounds();
    save();
  }
  function startedRounds() {   // bots lock their ladder picks when a group's round starts
    ['A', 'B'].forEach(g => ROUNDS.forEach(n => { const k = g + n; if (ladderClosed(g, n)) S.bots.forEach(b => { if (!b.l[k]) b.l[k] = pick1(S.st.groups[g]); }); }));
  }
  function mvpSim(m, w) {
    const out = {};
    [m.a, m.b].forEach(t => S.squads[t].forEach(pid => {
      const sr = PMAP[pid] ? PMAP[pid].sr : 50; let v = Math.pow(Math.random(), 1.4) * 9 * (0.5 + sr / 100) * (t === w ? 1.3 : 0.9);
      if (Math.random() < 0.22) v = 0; out[pid] = Math.round(v * 10) / 10; }));
    return out;
  }
  function simResult(m) {
    const sa = S.strength[m.a] || 1, sb = S.strength[m.b] || 1, aw = Math.random() < sa / (sa + sb);
    const ra = 70 + Math.floor(Math.random() * 70), rb = 70 + Math.floor(Math.random() * 70);
    return { winner: aw ? m.a : m.b, ra: aw ? Math.max(ra, rb + 1) : Math.min(ra, rb - 1), oa: '10', rb: aw ? Math.min(rb, ra - 1) : Math.max(rb, ra + 1), ob: '10', sim: true };
  }
  function stageFinish() {
    const id = curStage(); if (!id) return; ensure(id);
    stageMatches(id).forEach(m => {
      if (m.status === 'done') return; if (!m.live) { m.live = true; lotBots(m); }
      KE.setResult(S.st, m.no, simResult(m));
      const w = m.result.winner, mvp = mvpSim(m, w), ko = m.kind !== 'league';
      const wt = S.squads[w].slice().sort((x, y) => mvp[y] - mvp[x]);
      const all = Object.keys(mvp).sort((x, y) => mvp[y] - mvp[x]);
      S.res[m.no] = { w, mvp, perf: all[0], top2: wt.slice(0, 2), pom: wt[0], ko };
    });
    ['A', 'B'].forEach(g => ROUNDS.forEach(n => { const k = g + n, sid = stageFor(g, n); if (!S.lres[k] && S.st.stages[sid] && stageMatches(sid).filter(m => m.group === g).every(m => m.status === 'done') && stageMatches(sid).some(m => m.group === g)) S.lres[k] = KE.standings(S.st, g)[0].id; }));
    S.ptr++; const nx = curStage(); if (nx) ensure(nx);
    startedRounds(); save();
  }
  const stageFor = (g, n) => n <= 3 ? g + '-R' + n : 'R' + n;
  function ladderClosed(g, n) { const sid = stageFor(g, n); return stageMatches(sid).some(m => m.group === g && (m.live || m.status === 'done')); }

  /* ---------- scoring ---------- */
  function pillarScores(m, pid) {
    const r = S.res[m.no], v = r.mvp[pid] || 0, team = S.squads[r.w].includes(pid);
    const P = Math.min(100, v / REFP * 100), W = team && r.top2.includes(pid) ? 100 : 0, A = r.pom === pid ? 100 : 0, C = v >= 1 ? 100 : 0;
    return { v, P, W, A, C, sr: (0.55 * P + 0.15 * W + 0.10 * A + 0.10 * C) / 0.90 };
  }
  function scoreMatch(p, m) {
    if (!p || m.status !== 'done') return null;
    const r = S.res[m.no]; if (!r) return null;
    const o = { win: p.win === r.w, perf: !!p.perf && p.perf === r.perf, impact: !!p.impact && S.squads[r.w].includes(p.impact) && r.top2.includes(p.impact), award: !!p.award && p.award === r.pom, cons: !!p.cons && (r.mvp[p.cons] || 0) >= 1 };
    o.pts = (o.win ? PTS.win : 0) + (o.perf ? PTS.perf : 0) + (o.impact ? PTS.impact : 0) + (o.award ? PTS.award : 0) + (o.cons ? PTS.cons : 0);
    return o;
  }
  function totalFor(picks) {
    let t = 0;
    S.st.matches.forEach(m => { const s = scoreMatch(picks.m[m.no], m); if (s) t += s.pts; });
    Object.keys(S.lres).forEach(k => { if (picks.l[k] && picks.l[k] === S.lres[k]) t += PTS.ladder; });
    return t;
  }
  const meTotal = () => totalFor(S.picks);

  /* ---------- helpers ---------- */
  const T = id => KE.team(S.st, id);
  const logo = id => `<img src="assets/teams/${id}.png" alt="" loading="lazy">`;
  const pname = id => PMAP[id] ? PMAP[id].n : id;
  const toast = t => { TOAST = t; render(); clearTimeout(toast.h); toast.h = setTimeout(() => { TOAST = null; render(); }, 1800); };
  const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const ICON = { matches: svg('<circle cx="12" cy="12" r="9"/><path d="M5 8c4 3 10 3 14 0M5 16c4-3 10-3 14 0"/>'), ladder: svg('<path d="M7 3v18M17 3v18M7 7h10M7 12h10M7 17h10"/>'), ranks: svg('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>'), learn: svg('<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>'), give: svg('<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>') };
  const PAW = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><ellipse cx="6" cy="10" rx="2.2" ry="3"/><ellipse cx="18" cy="10" rx="2.2" ry="3"/><ellipse cx="10" cy="5.5" rx="2.2" ry="3"/><ellipse cx="14" cy="5.5" rx="2.2" ry="3"/><path d="M12 11c-3.5 0-6 3-6 5.5C6 19 8 20 10 19.5c1.5-.4 2.5-.4 4 0 2 .5 4-.5 4-3C18 14 15.5 11 12 11z"/></svg>';

  /* ---------- views ---------- */
  function viewJoin() {
    return `<section class="card hero"><div class="logos"><img class="lg-knpl" src="assets/knpl.png" alt="KNPL"><span class="x">&times;</span><span class="lg-rr"><img src="assets/romsnraks.jpg" alt="ROMS N RAKS"></span></div>
    <h1>KNPL-7 Roms N Raks Paw Picks</h1><div class="tag">Predict. Cheer. Win. Repeat.</div>
    <p class="mut">A free prediction contest for every KNPL-7 match, presented by ROMS N RAKS.</p>
    <div class="pts"><div><b>Pick the winner</b>+${PTS.win} points</div><div><b>Pick the stars</b>up to +${PTS.perf + PTS.impact + PTS.award + PTS.cons} points</div><div><b>Call the ladder</b>+${PTS.ladder} per round</div></div></section>
    <form class="card" id="join" novalidate><h2>Join the pack</h2><p class="mut">Name and mobile number are all we need. No fee.</p>
    <label for="nm">Your name</label><input id="nm" type="text" autocomplete="name" maxlength="40" placeholder="e.g. Anand R">
    <label for="mb">Mobile number</label><input id="mb" type="tel" inputmode="numeric" autocomplete="tel" maxlength="10" placeholder="10-digit mobile number">
    <label class="chk"><input type="checkbox" id="c1"><span>I agree to play and to my name appearing on the leaderboard.</span></label>
    <label class="chk"><input type="checkbox" id="c2"><span>Optional: ROMS N RAKS may send me contest and pet-care updates on this number.</span></label>
    <div class="err" id="jerr" role="alert"></div><button class="btn" type="submit">${PAW} Start picking</button></form>`;
  }
  function pickOptions(m, sel) {
    const opt = id => `<optgroup label="${esc(T(id).name)}">${S.squads[id].map(pid => `<option value="${pid}"${sel === pid ? ' selected' : ''}>${esc(pname(pid))} · SR ${PMAP[pid] ? PMAP[pid].sr : '-'}</option>`).join('')}</optgroup>`;
    return `<option value="">Skip this pick</option>` + opt(m.a) + opt(m.b);
  }
  function matchCard(m) {
    const a = T(m.a), b = T(m.b), s = mstate(m), p = S.picks.m[m.no] || {}, open = OPEN === m.no, sc = scoreMatch(p, m);
    const pill = s === 'open' ? '<span class="pill p-open">Open</span>' : s === 'live' ? '<span class="pill p-live">Locked · live</span>' : '<span class="pill p-done">Final</span>';
    const mine = s === 'done' && sc ? `<span class="pill p-you">${sc.pts} pts</span>` : (p.win ? '<span class="pill p-you">Picked</span>' : '');
    let body = '';
    if (open) {
      const locked = s !== 'open';
      body = `<div class="mb" data-m="${m.no}"><p class="mut" style="margin-top:12px">${locked ? 'This match has started, so picks are locked.' : 'Picks stay open until the match starts. You can change them any time before that.'}</p>
      <b>Who wins?</b> <span class="mut">+${PTS.win} points</span><div class="win">${[m.a, m.b].map(id => `<button class="wbtn" data-act="win" data-t="${id}" aria-pressed="${p.win === id}" ${locked ? 'disabled' : ''}>${logo(id)}<span>${esc(T(id).name)}</span></button>`).join('')}</div>
      ${PILLARS.map(pl => `<div class="pk c-${pl.cls}"><span class="pp">+${pl.pts}</span><b>${pl.q}</b><small>${pl.name} pillar · ${pl.d}</small><select data-act="pk" data-k="${pl.k}" aria-label="${pl.q}" ${locked ? 'disabled' : ''}>${pickOptions(m, p[pl.k])}</select></div>`).join('')}
      ${locked ? '' : `<button class="btn" data-act="saved">Done, picks saved</button>`}
      ${s === 'done' ? resultBlock(m, p, sc) : ''}</div>`;
    }
    return `<article class="card mc"><button class="mh" data-act="toggle" data-m="${m.no}" aria-expanded="${open}"><div class="vs"><span class="tm">${logo(m.a)}<span>${esc(a.name)}</span></span><span class="tm">${logo(m.b)}<span>${esc(b.name)}</span></span></div><div class="side">${pill}${mine}</div></button>
    <div class="meta">${KE.fmtDate(S.st, m.day)} \u00b7 ${KE.clock12(S.st, m.start)} \u00b7 ${esc(S.st.settings.grounds[m.ground])} \u00b7 ${esc(KE.matchLabel(S.st, m))}</div>${body}</article>`;
  }
  function resultBlock(m, p, sc) {
    const r = S.res[m.no], top = Object.keys(r.mvp).sort((x, y) => r.mvp[y] - r.mvp[x]).slice(0, 6);
    const row = (lbl, ok, pts) => `<div>${lbl}: <span class="${ok ? 'ok' : 'no'}">${ok ? '+' + pts : '0'}</span></div>`;
    return `<div class="rs"><h3>Result: ${esc(T(r.w).name)} won</h3>
    <div>${row('Winner', sc && sc.win, PTS.win)}${PILLARS.map(pl => row(pl.q, sc && sc[pl.k], pl.pts)).join('')}<b>Your points: ${sc ? sc.pts : 0}</b></div>
    <h3 style="margin-top:14px">Match Skill Rating (the 4 parts, this match)</h3>
    <div class="tw"><table><thead><tr><th>Player</th><th>MVP</th><th>P</th><th>W</th><th>A</th><th>C</th><th>SR</th></tr></thead><tbody>${top.map(pid => { const q = pillarScores(m, pid); return `<tr><td>${esc(pname(pid))}</td><td>${q.v}</td><td>${Math.round(q.P)}</td><td>${Math.round(q.W)}</td><td>${Math.round(q.A)}</td><td>${Math.round(q.C)}</td><td><b>${Math.round(q.sr)}</b></td></tr>`; }).join('')}</tbody></table></div>
    <p class="mut" style="font-size:.84rem">P Performance, W Win Impact, A Awards, C Consistency, SR Match Skill Rating. Same method as the KNPL-7 Skill Rating, for this one match: Performance 55%, Win Impact 15%, Awards 10%, Consistency 10%. Experience needs many matches, so it is left out and the four parts are scaled to 100.</p></div>`;
  }
  function viewMatches() {
    const ms = S.st.matches.slice().sort((x, y) => x.day - y.day || x.start - y.start || x.no - y.no);
    const list = ms.filter(m => FILTER === 'all' || mstate(m) === FILTER);
    let h = `<div class="chips" role="group" aria-label="Filter">${[['open', 'Open'], ['live', 'Live'], ['done', 'Done'], ['all', 'All']].map(([k, l]) => `<button class="chip" data-act="filter" data-f="${k}" aria-pressed="${FILTER === k}">${l} (${k === 'all' ? ms.length : ms.filter(m => mstate(m) === k).length})</button>`).join('')}</div>`;
    if (!list.length) h += `<div class="card mut">No matches here right now. New matches appear as soon as the fixture is loaded.</div>`;
    let last = '';
    list.forEach(m => { const lab = KE.STAGE_NAME[m.stage] + (m.group && m.kind === 'league' ? ' · Group ' + m.group : ''); const k = KE.fmtDate(S.st, m.day) + ' · ' + lab; if (k !== last) { h += `<div class="stg">${esc(k)}</div>`; last = k; } h += matchCard(m); });
    return h + practicePanel();
  }
  function viewLadder() {
    let h = `<div class="card"><h2>Ladder leaders</h2><p class="mut">Who will be Rank 1 in each group after each round? +${PTS.ladder} points for every correct call. A round locks the moment its first match starts.</p></div>`;
    ROUNDS.forEach(n => {
      h += `<div class="card"><h3>Round ${n}${n === 1 ? ' · RSM match' : ''}</h3><div class="lad">`;
      ['A', 'B'].forEach(g => {
        const k = g + n, closed = ladderClosed(g, n), res = S.lres[k], mine = S.picks.l[k];
        const opts = `<option value="">Skip</option>` + S.st.groups[g].map(id => `<option value="${id}"${mine === id ? ' selected' : ''}>${esc(T(id).name)}</option>`).join('');
        h += `<div><label for="l${k}">Group ${g} leader</label><select id="l${k}" data-act="lad" data-k="${k}" ${closed ? 'disabled' : ''}>${opts}</select>
        <div class="rs">${res ? `Rank 1 was <b>${esc(T(res).name)}</b>. ${mine ? (mine === res ? '<span class="ok">+' + PTS.ladder + '</span>' : '<span class="no">No points</span>') : '<span class="mut">You skipped</span>'}` : closed ? '<span class="mut">Locked. Result after the round.</span>' : '<span class="mut">Open until Round ' + n + ' starts</span>'}</div></div>`;
      });
      h += `</div></div>`;
    });
    return h + practicePanel();
  }
  function viewRanks() {
    const rows = S.bots.map(b => ({ n: b.name, t: totalFor({ m: b.m, l: b.l }) })).concat([{ n: S.user.name, t: meTotal(), me: 1 }]).sort((a, b) => b.t - a.t);
    return `<div class="card"><h2>Leaderboard</h2><p class="mut">Practice players are samples so you can see how it feels.</p><div class="tw"><table><thead><tr><th>#</th><th>Player</th><th>Points</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${r.me ? 'me' : ''}"><td>${i + 1}</td><td style="text-align:left">${esc(r.n)}${r.me ? ' (you)' : ''}</td><td>${r.t}</td></tr>`).join('')}</tbody></table></div></div>` + practicePanel();
  }
  function viewLearn() {
    return `<div class="card"><h2>How Paw Picks works</h2><p>Before each match, pick the winner and four players. Before each ladder round, pick who will lead each group. Picks close when the match or round starts. It is free to play.</p>
    <h3 style="margin-top:14px">Points</h3><div class="tw"><table><tbody><tr><td>Match winner</td><td>${PTS.win}</td></tr>${PILLARS.map(p => `<tr><td>${p.q} (${p.name})</td><td>${p.pts}</td></tr>`).join('')}<tr><td>Ladder leader, each correct call</td><td>${PTS.ladder}</td></tr></tbody></table></div></div>
    <div class="card"><h2>The Skill Rating, match by match</h2><p>KNPL-7 players are rated on five parts. For a single match we work out the four that a match can show, so you learn what makes a player rate high.</p><div class="how">
    ${[['P', 'Performance', 55, 'MVP points earned in the match, scored against the KNPL-7 reference.'], ['W', 'Win Impact', 15, 'Full marks if the team won and the player was among its top 2 MVP scorers.'], ['A', 'Awards', 10, 'Full marks for the Player of the Match.'], ['C', 'Consistency', 10, 'Full marks for scoring at least 1 MVP point.']].map(([c, n, w, d]) => `<div class="pk c-${c}"><em>${w}%</em><b>${n}</b><small style="margin:0">${d}</small></div>`).join('')}</div>
    <p class="mut" style="font-size:.88rem">The fifth part, Experience (10%), counts matches played over seasons, so a single match leaves it out and scales the four parts to 100.</p></div>
    <div class="card"><h2>Presented by ROMS N RAKS</h2><p>"One Stop Shop For Everything Pet Care." Love. Care. Shop. Repeat.</p><a class="btn alt" href="https://romsnraks.com/" target="_blank" rel="noopener">Visit romsnraks.com</a></div>`;
  }
  function viewGive() {
    const upi = (pa, pn, tn) => `upi://pay?pa=${encodeURIComponent(pa)}&pn=${encodeURIComponent(pn)}&am=5&cu=INR&tn=${encodeURIComponent(tn)}`;
    return `<div class="card"><h2>Give a little, if you wish</h2><p>Playing is free. If you like, you can give Rs. 5 to Sahayog and Rs. 5 to Farmrise. It is entirely voluntary, never affects your points, rank or prizes, and the money raised is used only for these two causes.</p></div>
    <div class="card"><h3>Sahayog</h3><p class="mut">Collected through ONE (Organization For Namboodiris Evolution).</p><div class="give"><a class="btn" href="${upi('339980003460298@cnrb', 'ONE', 'Sahayog Paw Picks')}">Give Rs. 5 by UPI</a><button class="btn alt" data-act="copy" data-v="339980003460298@cnrb">Copy UPI ID</button></div></div>
    <div class="card"><h3>Farmrise</h3><p class="mut">Payment details coming soon.</p><div class="give"><button class="btn" disabled>Give Rs. 5 by UPI</button></div></div>`;
  }
  function practicePanel() {
    const id = curStage(), nm = id ? (id.length > 3 ? '' : '') + stageLabel(id) : '';
    return `<div class="prac"><b>Practice controls</b> · Only for this rehearsal. In the live contest, matches lock by themselves when CricHeroes shows them as started.
    <div>${id ? 'Next stage: ' + esc(nm) : 'The practice tournament is complete.'}</div><div class="row">
    ${id ? `<button class="btn alt sm" data-act="start">Start matches (locks picks)</button><button class="btn alt sm" data-act="finish">Finish matches (results)</button>` : ''}
    <button class="btn alt sm" data-act="reset">Start a new practice</button></div></div>`;
  }
  const stageLabel = id => (KE.STAGES.find(s => s.id === id) || { label: id }).label;

  /* ---------- render ---------- */
  function render() {
    const app = $('#app'), nav = $('#nav'); $('#demo').hidden = false;
    if (!S.user) { nav.hidden = true; app.innerHTML = viewJoin(); return; }
    nav.hidden = false;
    const tabs = [['matches', 'Matches'], ['ladder', 'Ladder'], ['ranks', 'Ranks'], ['learn', 'Learn'], ['give', 'Give']];
    nav.innerHTML = tabs.map(([k, l]) => `<button data-act="tab" data-v="${k}" aria-current="${VIEW === k}">${ICON[k]}<span>${l}</span></button>`).join('');
    const hello = `<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><b>${esc(S.user.name)}</b><div class="mut" style="font-size:.88rem">Your points</div></div><div class="big">${meTotal()}</div></div>`;
    app.innerHTML = (VIEW === 'learn' || VIEW === 'give' ? '' : hello) + ({ matches: viewMatches, ladder: viewLadder, ranks: viewRanks, learn: viewLearn, give: viewGive }[VIEW])() + (TOAST ? `<div class="toast" role="status">${esc(TOAST)}</div>` : '');
  }

  /* ---------- events ---------- */
  document.addEventListener('submit', e => {
    if (e.target.id !== 'join') return; e.preventDefault();
    const nm = $('#nm').value.trim().replace(/\s+/g, ' '), mb = $('#mb').value.replace(/\D/g, ''), err = $('#jerr');
    if (nm.length < 2) return err.textContent = 'Please enter your name.';
    if (!/^[6-9]\d{9}$/.test(mb)) return err.textContent = 'Please enter a valid 10-digit mobile number.';
    if (!$('#c1').checked) return err.textContent = 'Please tick the first box to continue.';
    S.user = { name: nm, mobile: mb, contact: $('#c2').checked, at: Date.now() }; save(); render(); window.scrollTo(0, 0);
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
    if (a === 'tab') { VIEW = b.dataset.v; OPEN = null; render(); window.scrollTo(0, 0); }
    else if (a === 'filter') { FILTER = b.dataset.f; render(); }
    else if (a === 'toggle') { const n = +b.dataset.m; OPEN = OPEN === n ? null : n; render(); }
    else if (a === 'win') { const n = +b.closest('[data-m]').dataset.m, m = S.st.matches.find(x => x.no === n); if (mstate(m) !== 'open') return; (S.picks.m[n] = S.picks.m[n] || {}).win = b.dataset.t; save(); render(); }
    else if (a === 'saved') { toast('Picks saved. Good luck!'); OPEN = null; render(); }
    else if (a === 'start') { stageStart(); render(); }
    else if (a === 'finish') { stageFinish(); render(); toast('Results are in'); }
    else if (a === 'reset') { if (confirm('Start a new practice tournament? Your practice picks will be cleared.')) { newPractice(S.user); OPEN = null; render(); } }
    else if (a === 'copy') { try { navigator.clipboard.writeText(b.dataset.v); toast('UPI ID copied'); } catch (x) { toast(b.dataset.v); } }
  });
  document.addEventListener('change', e => {
    const s = e.target.closest('select[data-act]'); if (!s) return;
    if (s.dataset.act === 'pk') { const n = +s.closest('[data-m]').dataset.m, m = S.st.matches.find(x => x.no === n); if (mstate(m) !== 'open') return; (S.picks.m[n] = S.picks.m[n] || {})[s.dataset.k] = s.value || undefined; save(); }
    else if (s.dataset.act === 'lad') { const k = s.dataset.k; if (ladderClosed(k[0], +k.slice(1))) return; S.picks.l[k] = s.value || undefined; save(); toast('Saved'); }
  });

  /* ---------- start ---------- */
  fetch('data/players.json').then(r => r.json()).then(p => {
    PLAYERS = p; p.forEach(x => PMAP[x.id] = x);
    S = load();
    if (!S || !S.st || !S.squads) newPractice(S && S.user);
    render();
  }).catch(() => { $('#app').innerHTML = '<div class="card">Could not load the page data. Please refresh.</div>'; });
  window.PP = { get S() { return S; }, stageStart, stageFinish, render };
})();
