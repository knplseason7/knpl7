/* KNPL-7 Team Desk – Mock Auction (practice game). Real pool, real post-draft balances; 15 other teams are bots. Nothing is saved. */
(function () {
  'use strict';
  const CFG = {PURSE: 100000, SRCAP: 560, BONUS: 25, SQUAD: 14, PTS_RES: 2000, SR_RES: 19, FIRST: 15, NEXT: 10, TOP_MAX: 6, RSE_MAX: 7, RSC_MAX: 4};
  const TX = {
    title: ['Mock Auction', 'Mock Auction (പരിശീലന ലേലം)'],
    tag: ['Practice the Mega Auction with the real pool. No points are used for real.', 'യഥാർത്ഥ pool ഉപയോഗിച്ച് Mega Auction പരിശീലിക്കാം. യഥാർത്ഥ പോയിന്റ് ഒന്നും നഷ്ടമാകില്ല.'],
    login: ['Log in', 'ലോഗിൻ'], loginNote: ['Use your Team Draft code, the same as Team Desk.', 'Team Desk-ലെ അതേ Team Draft code നൽകുക.'],
    teamCode: ['Team code', 'Team code'], loginBtn: ['Log in', 'ലോഗിൻ'], back: ['← Team Desk', '← Team Desk'], checking: ['Checking…', 'പരിശോധിക്കുന്നു…'], enterCode: ['Enter your team code.', 'Team code നൽകുക.'],
    demoTag: ['Practice game · nothing here is real', 'പരിശീലന game · ഇതൊന്നും യഥാർത്ഥമല്ല'],
    startTitle: ['Play a mock auction', 'ഒരു Mock Auction കളിക്കാം'],
    startIntro: ['You bid for your own team. The other 15 teams are played by the computer, each with its own balance, Skill Rating room and category limits after the draft. Players come up in the real calling order.', 'നിങ്ങൾ സ്വന്തം ടീമിന് വേണ്ടി bid ചെയ്യുക. ബാക്കി 15 ടീമുകളെ computer കളിപ്പിക്കും; ഓരോ ടീമിനും draft കഴിഞ്ഞുള്ള ബാക്കി പോയിന്റ്, Skill Rating, category പരിധി എന്നിവയുണ്ട്. കളിക്കാർ യഥാർത്ഥ വിളി ക്രമത്തിൽ വരും.'],
    modeLbl: ['How long?', 'എത്ര നേരം?'],
    m1: ['Quick', 'Quick'], m1d: ['20 players · about 8 minutes', '20 കളിക്കാർ · ഏകദേശം 8 മിനിറ്റ്'],
    m2: ['Half', 'Half'], m2d: ['60 players · about 25 minutes', '60 കളിക്കാർ · ഏകദേശം 25 മിനിറ്റ്'],
    m3: ['Full', 'Full'], m3d: ['All 200 players, both rounds · 1 hour+', 'എല്ലാ 200 കളിക്കാർ, രണ്ട് round · 1 മണിക്കൂറിലധികം'],
    begin: ['Start auction', 'ലേലം തുടങ്ങുക'],
    rulesTitle: ['Rules used in this game', 'ഈ game-ൽ ഉപയോഗിക്കുന്ന നിയമങ്ങൾ'],
    r1: ['Squad of 14 including the owner and drafted players. Purse 1,00,000 points; your balance is what is left after the draft.', '14 പേരുടെ squad (ഉടമയും drafted കളിക്കാരും ഉൾപ്പെടെ). Purse 1,00,000 പോയിന്റ്; draft കഴിഞ്ഞ് ബാക്കിയുള്ളതാണ് നിങ്ങളുടെ balance.'],
    r2: ['Skill Rating cap 560 for the squad, plus a one-time +25 bonus you may switch on once.', 'Squad-ന്റെ Skill Rating cap 560; കൂടാതെ ഒരിക്കൽ മാത്രം ഉപയോഗിക്കാവുന്ന +25 bonus.'],
    r3: ['Always keep 2,000 points and 19 Skill Rating for each place still to fill, so the squad can be completed.', 'ഒഴിഞ്ഞ ഓരോ സ്ഥാനത്തിനും 2,000 പോയിന്റും 19 Skill Rating-ഉം ബാക്കി വയ്ക്കണം; അതിലൂടെ squad പൂർത്തിയാക്കാം.'],
    r4: ['Round 1 limits: 1 Conqueror, 3 Dominators (Apex max 1). A team without a Conqueror may take one extra Dominator Core. Conqueror + Dominator never more than 6.', 'Round 1 പരിധി: 1 Conqueror, 3 Dominator (Apex പരമാവധി 1). Conqueror ഇല്ലാത്ത ടീമിന് ഒരു അധിക Dominator Core ആകാം. Conqueror + Dominator 6-ൽ കൂടരുത്.'],
    r5: ['Calling order: Dominators by Skill Rating (highest first), then Rising Star Elite. Round 2: unsold players and Rising Star Core by random lot, no category limit.', 'വിളി ക്രമം: Dominator (Skill Rating കൂടിയവർ ആദ്യം), പിന്നെ Rising Star Elite. Round 2: unsold കളിക്കാരും Rising Star Core-ഉം random lot-ൽ, category പരിധി ഇല്ല.'],
    r6: ['Base points: Apex 8,000 · Dominator Core 6,000 · Rising Star Elite 4,000 · Rising Star Core 2,000. In round 2: 4,000 and 2,000.', 'Base point: Apex 8,000 · Dominator Core 6,000 · Rising Star Elite 4,000 · Rising Star Core 2,000. Round 2-ൽ: 4,000, 2,000.'],
    r7: ['Bid steps: 2,000–4,000 by 100 · 4,000–6,000 by 200 · 6,000–8,000 by 250 · 8,000–10,000 by 400 · above 10,000 by 500.', 'Bid വർധന: 2,000–4,000: 100 · 4,000–6,000: 200 · 6,000–8,000: 250 · 8,000–10,000: 400 · 10,000-ന് മുകളിൽ: 500.'],
    r8: ['Timer: 15 seconds for the first bid, then 10 seconds after every bid. When it ends the player goes to the last bidder.', 'Timer: ആദ്യ bid-ന് 15 സെക്കൻഡ്, ഓരോ bid-നും ശേഷം 10 സെക്കൻഡ്. തീരുമ്പോൾ ഒടുവിലത്തെ bidder-ന് കളിക്കാരനെ ലഭിക്കും.'],
    rulesNote: ['This is a practice. The computer teams bid by their own simple logic, so real owners will behave differently.', 'ഇത് പരിശീലനം മാത്രം. Computer ടീമുകൾ ലളിതമായ യുക്തിയിലാണ് bid ചെയ്യുന്നത്; യഥാർത്ഥ ഉടമകൾ വ്യത്യസ്തമായി പെരുമാറും.'],
    purse: ['Purse left', 'ബാക്കി പോയിന്റ്'], maxBid: ['Highest bid now', 'ഇപ്പോൾ പരമാവധി bid'], places: ['Places to fill', 'നിറയ്ക്കേണ്ട സ്ഥാനം'], srU: ['Skill Rating', 'Skill Rating'],
    srLeft: ['{n} room', '{n} ബാക്കി'], bonusBtn: ['Use +25 bonus', '+25 bonus ഉപയോഗിക്കുക'], bonusOn: ['+25 bonus on', '+25 bonus ഉപയോഗിച്ചു'],
    cats: ['Conq · Dom · Apex', 'Conq · Dom · Apex'],
    round: ['Round {n}', 'Round {n}'], cnt: ['Player {i} of {n}', 'കളിക്കാരൻ {i} / {n}'], paused: ['Paused', 'നിർത്തി'],
    sr: ['Skill Rating', 'Skill Rating'], base: ['Base point', 'Base point'], avail: ['Available', 'ലഭ്യത'], allDays: ['All 4 days', '4 ദിവസവും'],
    curBid: ['Current bid', 'നിലവിലെ bid'], noBid: ['No bid yet', 'bid ഇല്ല'], youLead: ['You are leading', 'നിങ്ങളാണ് മുന്നിൽ'], leads: ['{t} leads', '{t} മുന്നിൽ'],
    bidBtn: ['BID {a}', 'BID {a}'], bidFirst: ['BID {a} (base)', 'BID {a} (base)'],
    goOnce: ['Going once…', 'ഒന്ന്…'], goTwice: ['Going twice…', 'രണ്ട്…'], lastCall: ['Last call!', 'അവസാന വിളി!'], open: ['Bidding open', 'Bidding തുറന്നിരിക്കുന്നു'], next: ['Next player…', 'അടുത്ത കളിക്കാരൻ…'],
    sold: ['SOLD to {t} for {a}', '{t}-ന് {a}-ന് SOLD'], soldMe: ['SOLD to YOU for {a}!', 'നിങ്ങൾക്ക് {a}-ന് SOLD!'], unsold: ['UNSOLD', 'UNSOLD'],
    wFull: ['Your squad is full.', 'നിങ്ങളുടെ squad നിറഞ്ഞു.'], wLead: ['You are the highest bidder. Wait for a counter bid.', 'ഏറ്റവും ഉയർന്ന bid നിങ്ങളുടേതാണ്. മറ്റു ടീം bid ചെയ്യുന്നത് വരെ കാത്തിരിക്കുക.'],
    wPurse: ['Not allowed: you must keep {r} points for your other {k} place(s). Your highest bid now is {m}.', 'അനുവദനീയമല്ല: ശേഷിക്കുന്ന {k} സ്ഥാനത്തിനായി {r} പോയിന്റ് ബാക്കി വയ്ക്കണം. ഇപ്പോൾ പരമാവധി bid {m}.'],
    wSr: ['Not allowed: Skill Rating cap. You can add at most {m} Skill Rating now.', 'അനുവദനീയമല്ല: Skill Rating cap. ഇപ്പോൾ പരമാവധി {m} Skill Rating കൂട്ടാം.'],
    wBonus: ['Over the cap. Switch on your one-time +25 bonus to bid.', 'Cap കടക്കുന്നു. Bid ചെയ്യാൻ ഒറ്റത്തവണ +25 bonus ഓൺ ചെയ്യുക.'],
    wConq: ['Not allowed: Round 1 allows only 1 Conqueror per team.', 'അനുവദനീയമല്ല: Round 1-ൽ ഒരു ടീമിന് 1 Conqueror മാത്രം.'],
    wDom: ['Not allowed: Round 1 limit of Dominators reached.', 'അനുവദനീയമല്ല: Round 1-ലെ Dominator പരിധി എത്തി.'],
    wApex: ['Not allowed: only 1 Dominator Apex per team in Round 1.', 'അനുവദനീയമല്ല: Round 1-ൽ ഒരു ടീമിന് 1 Dominator Apex മാത്രം.'],
    wTop: ['Not allowed: Conqueror + Dominator cannot be more than 6.', 'അനുവദനീയമല്ല: Conqueror + Dominator 6-ൽ കൂടരുത്.'],
    wPaused: ['Paused. Press Resume.', 'നിർത്തിയിരിക്കുന്നു. Resume അമർത്തുക.'], wWait: ['Wait for the next player.', 'അടുത്ത കളിക്കാരനായി കാത്തിരിക്കുക.'],
    pause: ['⏸ Pause', '⏸ നിർത്തുക'], resume: ['▶ Resume', '▶ തുടരുക'], skip: ['Skip player', 'ഈ കളിക്കാരനെ ഒഴിവാക്കുക'], auto: ['Auto-finish the rest', 'ബാക്കി automatic'], end: ['End & see results', 'അവസാനിപ്പിച്ച് ഫലം കാണുക'],
    feed: ['Bid feed', 'Bid feed'], mysquad: ['Your squad', 'നിങ്ങളുടെ squad'], allTeams: ['All teams', 'എല്ലാ ടീമുകളും'],
    tTeam: ['Team', 'ടീം'], tPurse: ['Purse', 'പോയിന്റ്'], tPl: ['Places', 'സ്ഥാനം'], tSr: ['SR', 'SR'], tCat: ['C/D', 'C/D'],
    bidF: ['{t} bid {a}', '{t} {a} bid ചെയ്തു'], youBid: ['You bid {a}', 'നിങ്ങൾ {a} bid ചെയ്തു'], soldF: ['{p} → {t} for {a}', '{p} → {t}, {a}'], uns: ['{p} unsold', '{p} unsold'],
    wRse: ['Not allowed: a squad can have at most 7 Rising Star Elite players.', 'അനുവദനീയമല്ല: ഒരു squad-ൽ പരമാവധി 7 Rising Star Elite മാത്രം.'],
    wRsc: ['Not allowed: a squad can have at most 4 Rising Star Core players.', 'അനുവദനീയമല്ല: ഒരു squad-ൽ പരമാവധി 4 Rising Star Core മാത്രം.'],
    reset: ['↺ Reset', '↺ Reset'], again2: ['Play again (same length)', 'വീണ്ടും കളിക്കുക (ഇതേ ദൈർഘ്യം)'], change: ['Change length', 'ദൈർഘ്യം മാറ്റുക'],
    r9: ['Squad limits: at most 7 Rising Star Elite and 4 Rising Star Core, and at least 8 Rising Stars in all (so Conqueror + Dominator stay at 6 or less).', 'Squad പരിധി: പരമാവധി 7 Rising Star Elite, 4 Rising Star Core; ആകെ കുറഞ്ഞത് 8 Rising Star (അതായത് Conqueror + Dominator 6-ൽ കൂടരുത്).'],
    owner: ['Owner', 'ഉടമ'], drafted: ['Drafted', 'Drafted'], bought: ['Bought', 'വാങ്ങിയത്'],
    resTitle: ['Auction finished', 'ലേലം കഴിഞ്ഞു'], resYou: ['Your result', 'നിങ്ങളുടെ ഫലം'], resBought: ['Players bought', 'വാങ്ങിയ കളിക്കാർ'], resSpent: ['Points spent', 'ചെലവഴിച്ച പോയിന്റ്'], resLeft: ['Purse left', 'ബാക്കി പോയിന്റ്'],
    resSq: ['Squad size', 'Squad'], resSr: ['Skill Rating used', 'ഉപയോഗിച്ച Skill Rating'], resAvg: ['Average price', 'ശരാശരി വില'], resUns: ['Unsold players', 'Unsold കളിക്കാർ'],
    resNeed: ['{n} place(s) still empty. In the real auction you must complete 14 by the end.', '{n} സ്ഥാനം ഒഴിഞ്ഞു കിടക്കുന്നു. യഥാർത്ഥ ലേലത്തിൽ 14 പേരെ പൂർത്തിയാക്കണം.'],
    resFull: ['Squad complete.', 'Squad പൂർത്തിയായി.'], again: ['Play again', 'വീണ്ടും കളിക്കുക'], resAll: ['All teams', 'എല്ലാ ടീമുകളും'],
    tSpent: ['Spent', 'ചെലവ്']
  };
  const L = () => (LANG === 'ml' ? 1 : 0);
  const tr = (k, v) => { const e = TX[k]; let s = e ? (e[L()] || e[0]) : k; if (v) Object.keys(v).forEach(n => { s = s.split('{' + n + '}').join(v[n]); }); return s; };
  window.TX = Object.assign(window.TX || {}, TX);
  const E = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const nf = n => Number(n).toLocaleString('en-IN');
  const rnd = (a, b) => a + Math.random() * (b - a);
  const logoOf = name => '../draft/logos/' + slug(title(name)) + '.png';
  const isDom = c => /^Dominator/.test(c), isConq = c => /^Conqueror/.test(c), isApex = c => c === 'Dominator Apex';
  const COL = {'Dominator Apex': '#b4232a', 'Dominator Core': '#c8601a', 'Rising Star Elite': '#1f6d8a', 'Rising Star Core': '#2f7d58', 'Conqueror Vanguard': '#6b2fa0', 'Conqueror Core': '#6b2fa0'};
  const inc = p => p < 4000 ? 100 : p < 6000 ? 200 : p < 8000 ? 250 : p < 10000 ? 400 : 500;
  const BASE2 = {'Dominator Apex': 4000, 'Dominator Core': 4000, 'Rising Star Elite': 2000, 'Rising Star Core': 2000};

  let POOL = null, STAND = null, ME = '', G = null, mode = 'quick', timerId = null, SPEED = 2;

  /* ---------- data ---------- */
  async function loadData() {
    if (POOL && STAND) return;
    const [a, b] = await Promise.all([fetch('a/auction-pool.json?v=1', {cache: 'no-cache'}).then(r => r.json()), fetch('a/standings.json?v=1', {cache: 'no-cache'}).then(r => r.json())]);
    POOL = a; STAND = b;
  }
  function valueTable() {   // private "fair value" of every pool player, used only by the computer teams
    const V = {}, all = [];
    POOL.groups.forEach(g => g.players.forEach(p => all.push(Object.assign({c: g.c, bp: g.bp}, p))));
    const grp = (f) => { const l = all.filter(f), lo = Math.min(...l.map(x => x.sr)), hi = Math.max(...l.map(x => x.sr)); return {lo, hi}; };
    const gd = grp(p => isDom(p.c)), ge = grp(p => p.c === 'Rising Star Elite'), gc = grp(p => p.c === 'Rising Star Core');
    all.forEach(p => {
      let r, v;
      if (isDom(p.c)) { r = (p.sr - gd.lo) / (gd.hi - gd.lo || 1); v = 5200 + Math.pow(r, 1.5) * 17000; }
      else if (p.c === 'Rising Star Elite') { r = (p.sr - ge.lo) / (ge.hi - ge.lo || 1); v = 3000 + Math.pow(r, 1.6) * 7000; }
      else { r = (p.sr - gc.lo) / (gc.hi - gc.lo || 1); v = 1900 + r * 1700; }
      V[p.id] = v;
    });
    return V;
  }

  /* ---------- teams ---------- */
  function mkTeams() {
    const V = valueTable();
    return STAND.teams.map(t => {
      const o = {name: t.team, me: t.team === ME, purse: CFG.PURSE - t.ptsUsed, sr: t.srUsed, count: t.players.length,
        conq: t.players.filter(p => isConq(p.c)).length, dom: t.players.filter(p => isDom(p.c)).length, apex: t.players.filter(p => isApex(p.c)).length,
        rse: t.players.filter(p => p.c === 'Rising Star Elite').length, rsc: t.players.filter(p => p.c === 'Rising Star Core').length, bonus: false, spent: 0, roster: t.players.map(p => ({n: p.n, id: p.id, c: p.c, sr: p.sr, role: p.role, price: p.pt})), bought: [],
        f: rnd(0.8, 1.28), noise: {}};
      return o;
    }).map(o => (o.V = V, o));
  }
  const places = t => CFG.SQUAD - t.count;
  const maxBid = t => places(t) > 0 ? t.purse - CFG.PTS_RES * (places(t) - 1) : 0;
  const srRoom = (t, ai) => (CFG.SRCAP + (ai ? CFG.BONUS : (t.bonus ? CFG.BONUS : 0))) - t.sr - CFG.SR_RES * Math.max(0, places(t) - 1);
  /* can this team bid `amt` for player p in round rd? returns null if ok, else a reason key */
  function why(t, p, amt, rd, ai) {
    if (places(t) <= 0) return 'wFull';
    if (amt > maxBid(t)) return 'wPurse';
    if (p.sr > srRoom(t, ai)) return (!ai && !t.bonus && p.sr <= srRoom(t, ai) + CFG.BONUS) ? 'wBonus' : 'wSr';
    if ((isDom(p.c) || isConq(p.c)) && t.conq + t.dom + 1 > CFG.TOP_MAX) return 'wTop';
    if (p.c === 'Rising Star Elite' && t.rse >= CFG.RSE_MAX) return 'wRse';
    if (p.c === 'Rising Star Core' && t.rsc >= CFG.RSC_MAX) return 'wRsc';
    if (rd === 1) {
      if (isConq(p.c) && t.conq >= 1) return 'wConq';
      if (isApex(p.c) && t.apex >= 1) return 'wApex';
      if (isDom(p.c)) { const lim = 3 + ((t.conq === 0 && !isApex(p.c)) ? 1 : 0); if (t.dom + 1 > lim) return 'wDom'; }
    }
    return null;
  }

  /* ---------- game set-up ---------- */
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function buildQueues(md) {
    const doms = [], rse = [], rsc = [];
    POOL.groups.forEach(g => g.players.forEach(p => { const x = Object.assign({c: g.c, bp: g.bp}, p); (isDom(g.c) ? doms : g.c === 'Rising Star Elite' ? rse : rsc).push(x); }));
    const bySr = (a, b) => b.sr - a.sr || a.id.localeCompare(b.id);
    doms.sort(bySr); rse.sort(bySr);
    const n = md === 'quick' ? [6, 8, 6] : md === 'half' ? [12, 30, 18] : [doms.length, rse.length, rsc.length];
    const q1 = doms.slice(0, n[0]).concat(rse.slice(0, n[1])).map(p => ({p, base: p.bp}));
    const r2 = shuffle(rsc.slice().sort(() => Math.random() - .5)).slice(0, n[2]);
    return {q1, rsc: r2};
  }
  function newGame() {
    const T = mkTeams(), qs = buildQueues(mode);
    G = {T, me: T.find(t => t.me), round: 1, queue: qs.q1.slice(), rscPending: qs.rsc, unsold: [], total: qs.q1.length + qs.rsc.length, done: 0,
      cur: null, phase: 'between', wait: 2.5, paused: false, feed: [], sold: [], clock: 0, banner: null, mode, auto: false, ended: false};
    next();
  }
  const supplyLeft = () => G.queue.length + G.rscPending.length + (G.cur && G.cur.phase !== 'closed' ? 1 : 0);

  function next() {
    if (G.T.every(t => places(t) <= 0)) return finish();
    if (!G.queue.length) {
      if (G.round === 1) {
        G.round = 2;
        G.queue = shuffle(G.unsold.map(x => ({p: x.p, base: BASE2[x.p.c]})).concat(G.rscPending.map(p => ({p, base: BASE2[p.c]}))));
        G.rscPending = []; G.unsold = [];
        if (!G.queue.length) return finish();
      } else return finish();
    }
    const it = G.queue.shift();
    G.cur = {it, p: it.p, base: it.base, price: null, leader: null, remain: CFG.FIRST, aiIn: rnd(1.5, 6), phase: 'open', n: ++G.done};
    G.phase = 'open'; G.banner = null; renderStage(true);
  }

  /* ---------- computer teams ---------- */
  function val(t, it) {
    const p = it.p; let n = t.noise[p.id]; if (n == null) n = t.noise[p.id] = Math.max(0.7, 1 + (Math.random() + Math.random() + Math.random() - 1.5) * 0.4);
    let v = t.V[p.id] * t.f * n;
    // a team short of top-tier players values them a little more
    if (isDom(p.c) && t.dom < 2) v *= 1.1;
    if (isDom(p.c) && t.conq === 0) v *= 1.06;
    const pl = places(t);
    if (pl > 0) v = Math.min(v, (t.purse / pl) * (isDom(p.c) ? 4.6 : p.c === 'Rising Star Elite' ? 2.6 : 1.6) + 600);
    if (pl > 0 && supplyLeft() <= G.T.reduce((s, x) => s + Math.max(0, places(x)), 0) * 1.1) v = Math.max(v, it.base * 1.5);   // must-fill late in the auction
    return Math.min(v, maxBid(t));
  }
  function nextAmount() { const c = G.cur; return c.price == null ? c.base : c.price + inc(c.price); }
  function aiPick() {
    const c = G.cur, amt = nextAmount(), pool = [];
    G.T.forEach(t => {
      if (t.me && !G.auto) { /* user's own team never bids by itself, unless auto-finishing */ return; }
      if (c.leader === t) return;
      if (why(t, c.p, amt, G.round, true)) return;
      const v = val(t, c.it); if (v < amt) return;
      pool.push({t, w: (v - amt + 150) * (0.5 + Math.random())});
    });
    if (!pool.length) return null;
    pool.sort((a, b) => b.w - a.w); return pool[0].t;
  }
  function placeBid(t) {
    const c = G.cur, amt = nextAmount(); c.price = amt; c.leader = t; c.remain = CFG.NEXT; c.aiIn = rnd(0.9, 3.4);
    log(t.me ? tr('youBid', {a: nf(amt)}) : tr('bidF', {t: title(t.name), a: nf(amt)}), t.me ? 'me' : '');
  }
  function closeCur() {
    const c = G.cur; c.phase = 'closed';
    if (c.leader) {
      const t = c.leader, p = c.p, price = c.price;
      t.purse -= price; t.spent += price; t.sr += p.sr; t.count++; if (isConq(p.c)) t.conq++; if (isDom(p.c)) t.dom++; if (isApex(p.c)) t.apex++; if (p.c === 'Rising Star Elite') t.rse++; if (p.c === 'Rising Star Core') t.rsc++;
      if (t.sr > CFG.SRCAP) t.bonus = true;
      t.bought.push({n: p.n, id: p.id, c: p.c, sr: p.sr, price, role: 'Bought'});
      G.sold.push({p, t, price, round: G.round});
      G.banner = {k: t.me ? 'mine' : 'sold', t, price};
      log(tr('soldF', {p: cap(p.n), t: title(t.name), a: nf(price)}), t.me ? 'sold me' : 'sold');
    } else {
      if (G.round === 1) G.unsold.push({p: c.p});
      G.banner = {k: 'uns'}; log(tr('uns', {p: cap(c.p.n)}), 'uns');
    }
    G.phase = 'between'; G.wait = 2.2; renderStage(); renderSide();
  }
  const cap = s => String(s || '').split(' ').map(w => w.length > 2 ? w.charAt(0) + w.slice(1).toLowerCase() : w).join(' ');
  function log(text, cls) { G.feed.unshift({text, cls}); if (G.feed.length > 60) G.feed.pop(); if (G.feed.length) renderFeed(); }

  /* ---------- clock ---------- */
  function step(dt) {
    if (!G || G.ended) return;
    G.clock += dt;
    if (G.phase === 'between') { G.wait -= dt; if (G.wait <= 0) next(); updateTimer(); return; }
    const c = G.cur; if (!c || c.phase !== 'open') return;
    c.remain -= dt; c.aiIn -= dt;
    if (c.aiIn <= 0) { const t = aiPick(); if (t) { placeBid(t); renderStage(); renderSide(); } else c.aiIn = Infinity; }
    if (c.remain <= 0) closeCur();
    updateTimer();
  }
  function tick() { if (!G || G.paused || G.ended) return; step(0.1 * SPEED); }

  /* ---------- user actions ---------- */
  function userWhy() {
    if (!G || !G.cur) return 'wWait';
    if (G.paused) return 'wPaused';
    const c = G.cur; if (G.phase !== 'open' || c.phase !== 'open') return 'wWait';
    if (c.leader === G.me) return 'wLead';
    return why(G.me, c.p, nextAmount(), G.round, false);
  }
  function userBid() { if (userWhy()) return; placeBid(G.me); renderStage(); renderSide(); }
  function skipPlayer() { // resolve the current player quickly with computer bids only (never bids for you)
    if (!G || G.phase !== 'open') return; if (G.cur.leader === G.me) return;
    G.quiet = true; let guard = 0; while (G.phase === 'open' && guard++ < 4000) { const c = G.cur; if (c.leader === G.me) break; step(0.25); }
    G.quiet = false; renderStage(); renderSide(); renderFeed();
  }
  function autoFinish() { G.auto = true; G.quiet = true; let guard = 0; while (!G.ended && guard++ < 900000) step(0.25); G.quiet = false; }
  function finish() { G.ended = true; G.phase = 'end'; clearInterval(timerId); timerId = null; showResults(); }

  /* ---------- rendering ---------- */
  const $ = id => document.getElementById(id);
  function renderStats() {
    if (G.quiet) return;
    const t = G.me, b = $('mystats'); b.replaceChildren();
    const mk = (lab, val, sub, cls) => { const d = E('div', 'st' + (cls ? ' ' + cls : '')); d.append(E('small', null, lab), E('b', null, val)); if (sub) d.append(typeof sub === 'string' ? E('span', null, sub) : sub); b.append(d); return d; };
    mk(tr('purse'), nf(t.purse), '');
    mk(tr('maxBid'), nf(Math.max(0, maxBid(t))), '');
    mk(tr('places'), String(places(t)) + ' / ' + CFG.SQUAD, '');
    const cap = CFG.SRCAP + (t.bonus ? CFG.BONUS : 0);
    let sub;
    if (!t.bonus) { const bt = E('button', 'btn ghost sm', tr('bonusBtn')); bt.type = 'button'; bt.onclick = () => { t.bonus = true; renderStats(); renderStage(); }; sub = bt; }
    else sub = tr('bonusOn');
    mk(tr('srU'), t.sr + ' / ' + cap, sub, t.sr > cap ? 'warn' : '');
    mk(tr('cats'), t.conq + ' · ' + t.dom + ' · ' + t.apex, 'max 1 · 3(+1) · 1');
    mk('RS Elite · Core', t.rse + ' · ' + t.rsc, 'max 7 · 4');
  }
  function renderStage(fresh) {
    const c = G.cur; if (!c || G.quiet) return;
    $('rnd').textContent = tr('round', {n: G.round}); $('cnt').textContent = tr('cnt', {i: c.n, n: G.total});
    const p = c.p; $('pname').textContent = p.n; $('psub').textContent = 'KNPL7-' + p.id + ' · ' + p.d;
    const pc = $('pcat'); pc.textContent = p.c; pc.style.background = COL[p.c] || '#0b1a38';
    $('psr').textContent = p.sr; $('pbase').textContent = nf(c.base); $('pav').textContent = p.av === 'All 4 days' ? tr('allDays') : p.av;
    if (fresh) { const im = $('pimg'); im.style.visibility = 'visible'; im.src = '../pool/f/' + p.id + '.jpg'; im.onerror = () => im.style.visibility = 'hidden'; }
    $('amt').textContent = c.price == null ? tr('noBid') : nf(c.price);
    const ld = $('lead'); ld.replaceChildren(); ld.className = 'lead';
    if (c.leader) { const im = E('img'); im.alt = ''; im.src = logoOf(c.leader.name); im.onerror = () => im.remove(); ld.append(im, E('span', null, c.leader.me ? tr('youLead') : tr('leads', {t: title(c.leader.name)}))); if (c.leader.me) ld.classList.add('me'); }
    const bb = $('bid'), w = userWhy(), amt = nextAmount();
    bb.textContent = tr(c.price == null ? 'bidFirst' : 'bidBtn', {a: nf(amt)}); bb.disabled = !!w;
    $('why').textContent = w && w !== 'wWait' ? tr(w, whyVars()) : '';
    const old = $('stage').querySelector('.banner'); if (old) old.remove();
    if (G.banner && G.phase === 'between') {
      const b = E('div', 'banner ' + G.banner.k, G.banner.k === 'uns' ? tr('unsold') : G.banner.k === 'mine' ? tr('soldMe', {a: nf(G.banner.price)}) : tr('sold', {t: title(G.banner.t.name), a: nf(G.banner.price)}));
      $('bidbox').after(b); if (G.banner.k === 'mine') { $('stage').classList.remove('sold-flash'); void $('stage').offsetWidth; $('stage').classList.add('sold-flash'); }
    }
    renderStats();
  }
  function whyVars() { const t = G.me; const left = Math.max(0, places(t) - 1); return {r: nf(CFG.PTS_RES * left), k: left, m: G.cur ? (nf(Math.max(0, maxBid(t)))) : '', n: ''}; }
  function updateTimer() {
    const c = G.cur, f = $('tfill'), m = $('tmsg'); if (!c) return;
    if (G.phase === 'between') { f.style.width = '0%'; m.textContent = tr('next'); return; }
    const full = c.price == null ? CFG.FIRST : CFG.NEXT, pct = Math.max(0, Math.min(100, c.remain / full * 100));
    f.style.width = pct + '%'; f.style.background = c.remain < 3 ? 'var(--red)' : c.remain < 5 ? 'var(--saffron)' : 'var(--ok)';
    m.textContent = c.price != null && c.remain < 2 ? tr('lastCall') : c.price != null && c.remain < 4 ? tr('goTwice') : c.price != null && c.remain < 6 ? tr('goOnce') : tr('open');
    const bb = $('bid'), w = userWhy(); if (bb.disabled !== !!w) renderStage();
  }
  function renderFeed() { if (G.quiet) return; const u = $('feed'); u.replaceChildren(); G.feed.slice(0, 14).forEach(f => u.append(E('li', f.cls, f.text))); }
  function renderSquad() {
    const b = $('squad'); b.replaceChildren(); const t = G.me;
    t.roster.concat(t.bought).forEach(p => { const d = E('div', 'sq'); d.append(E('b', null, cap(p.n)), E('span', null, p.c + ' · SR ' + p.sr + ' · ' + (p.role === 'Owner' ? tr('owner') : p.role === 'Drafted' ? tr('drafted') : tr('bought'))), E('i', null, nf(p.price))); b.append(d); });
    if (!t.roster.length && !t.bought.length) b.append(E('p', 'muted', '–'));
  }
  function renderTeams() {
    const tb = $('teams'); tb.replaceChildren();
    const h = E('tr'); [tr('tTeam'), tr('tPurse'), tr('tPl'), tr('tSr'), tr('tCat')].forEach(x => h.append(E('th', null, x))); tb.append(h);
    G.T.slice().sort((a, b) => b.purse - a.purse).forEach(t => {
      const r = E('tr', t.me ? 'me' : ''), c0 = E('td'), im = E('img'); im.alt = ''; im.src = logoOf(t.name); im.onerror = () => im.remove(); c0.append(im, document.createTextNode(title(t.name)));
      r.append(c0, E('td', null, nf(t.purse)), E('td', null, String(places(t))), E('td', null, String(t.sr)), E('td', null, t.conq + '/' + t.dom)); tb.append(r);
    });
  }
  function renderSide() { if (G.quiet) return; renderSquad(); renderTeams(); renderStats(); }

  function showResults() {
    $('game').hidden = true; const box = $('res'); box.hidden = false; box.replaceChildren();
    const me = G.me, spent = me.spent, nb = me.bought.length, left = places(me);
    const c = E('div', 'card'); c.append(E('h2', null, tr('resTitle')), E('h3', null, tr('resYou')));
    const grid = E('div', 'rs'); const tile = (a, b) => { const d = E('div', 'st'); d.append(E('small', null, a), E('b', null, b)); grid.append(d); };
    tile(tr('resBought'), String(nb)); tile(tr('resSpent'), nf(spent)); tile(tr('resAvg'), nb ? nf(Math.round(spent / nb)) : '–'); tile(tr('resLeft'), nf(me.purse)); tile(tr('resSq'), (CFG.SQUAD - left) + ' / ' + CFG.SQUAD); tile(tr('resSr'), me.sr + ' / ' + (CFG.SRCAP + (me.bonus ? CFG.BONUS : 0)));
    c.append(grid, E('p', left ? 'small muted' : 'small', left ? tr('resNeed', {n: left}) : tr('resFull')));
    const sq = E('div'); me.roster.concat(me.bought).forEach(p => { const d = E('div', 'sq'); d.append(E('b', null, cap(p.n)), E('span', null, p.c + ' · SR ' + p.sr + ' · ' + (p.role === 'Owner' ? tr('owner') : p.role === 'Drafted' ? tr('drafted') : tr('bought'))), E('i', null, nf(p.price))); sq.append(d); });
    c.append(sq); box.append(c);
    const c2 = E('div', 'card'); c2.append(E('h3', null, tr('resAll')));
    const w = E('div', 'tblw'), tb = E('table', 'tt'), h = E('tr'); [tr('tTeam'), tr('resBought'), tr('tSpent'), tr('tPurse'), tr('tPl'), tr('tSr')].forEach(x => h.append(E('th', null, x))); tb.append(h);
    G.T.slice().sort((a, b) => b.bought.length - a.bought.length || b.spent - a.spent).forEach(t => { const r = E('tr', t.me ? 'me' : '', ''); const c0 = E('td'), im = E('img'); im.alt = ''; im.src = logoOf(t.name); im.onerror = () => im.remove(); c0.append(im, document.createTextNode(title(t.name))); r.append(c0, E('td', null, String(t.bought.length)), E('td', null, nf(t.spent)), E('td', null, nf(t.purse)), E('td', null, String(places(t))), E('td', null, String(t.sr))); tb.append(r); });
    w.append(tb); c2.append(w);
    const un = G.round === 2 ? G.sold.length : 0; void un;
    const top = G.sold.slice().sort((a, b) => b.price - a.price).slice(0, 5);
    const l = E('ol', 'rl'); top.forEach(s => l.append(E('li', null, cap(s.p.n) + ' – ' + title(s.t.name) + ' · ' + nf(s.price)))); c2.append(E('h3', null, 'Top 5'), l);
    box.append(c2);
    const row = E('div', 'row'); const b = E('button', 'btn or big', tr('again2')); b.onclick = () => { begin(); paintSpeed(); }; const b2 = E('button', 'btn ghost', tr('change')); b2.onclick = doReset; row.append(b, b2); box.append(row);
    window.scrollTo(0, 0);
  }

  /* ---------- start / wire-up ---------- */
  function doReset() { if (timerId) clearInterval(timerId); timerId = null; G = null; $('game').hidden = true; $('res').hidden = true; $('start').hidden = false; paintStart(); paintSpeed(); window.scrollTo(0, 0); }
  function begin() {
    $('start').hidden = true; $('res').hidden = true; $('game').hidden = false; newGame(); renderSide(); renderFeed(); renderStage(true); updateTimer();
    if (timerId) clearInterval(timerId); timerId = setInterval(tick, 100); window.scrollTo(0, 0);
  }
  function paintStart() {
    const m = $('modes'); m.replaceChildren();
    [['quick', 'm1'], ['half', 'm2'], ['full', 'm3']].forEach(([k, n]) => { const b = E('button', 'mode'); b.type = 'button'; b.setAttribute('aria-pressed', mode === k); b.append(E('b', null, tr(n)), E('span', null, tr(n + 'd'))); b.onclick = () => { mode = k; paintStart(); }; m.append(b); });
    const r = $('rules'); r.replaceChildren(); ['r1', 'r2', 'r3', 'r4', 'r9', 'r5', 'r6', 'r7', 'r8'].forEach(k => r.append(E('li', null, tr(k))));
  }
  function paintSpeed() {
    const s = $('spd'); s.replaceChildren(); [1, 2, 4, 8].forEach(v => { const b = E('button', null, v + '×'); b.type = 'button'; b.setAttribute('aria-pressed', SPEED === v); b.onclick = () => { SPEED = v; paintSpeed(); }; s.append(b); });
    $('reset').textContent = tr('reset'); $('pause').textContent = G && G.paused ? tr('resume') : tr('pause'); $('skip').textContent = tr('skip'); $('auto').textContent = tr('auto'); $('end').textContent = tr('end');
    const pz = $('paused'); pz.hidden = !(G && G.paused); pz.textContent = tr('paused');
  }
  function repaint() { applyStatic(); paintStart(); if (G && !G.ended) { paintSpeed(); renderStage(true); renderSide(); renderFeed(); updateTimer(); } }
  async function show(team) {
    ME = String(team || '').toUpperCase(); $('gate').hidden = true; $('app').hidden = false;
    const im = E('img', 'tlogo'); im.alt = ''; im.src = logoOf(ME); im.onerror = () => im.remove(); $('tlogo').replaceChildren(im); $('tname').textContent = title(ME);
    try { await loadData(); } catch (e) { $('start').replaceChildren(E('p', 'msg err', 'Could not load the auction pool. Please refresh.')); return; }
    if (!STAND.teams.some(t => t.team === ME)) { $('start').replaceChildren(E('p', 'msg err', 'Your team was not found in the draft data.')); return; }
    paintStart(); paintSpeed();
  }
  async function login() {
    const c = $('code').value.trim(); $('gmsg').textContent = '';
    if (!c) { $('gmsg').textContent = tr('enterCode'); return; }
    $('go').disabled = true; $('go').textContent = tr('checking');
    try { const S = await api('teamDeskLogin', c); try { sessionStorage.setItem('knpl_td', c); } catch (e) {} show(S.team); }
    catch (e) { $('gmsg').textContent = msgOf(e); }
    finally { $('go').disabled = false; $('go').textContent = tr('loginBtn'); }
  }
  document.querySelectorAll('.lang button').forEach(b => b.onclick = () => setLang(b.dataset.l, repaint));
  $('go').onclick = login; $('code').onkeydown = e => { if (e.key === 'Enter') login(); };
  $('begin').onclick = () => { begin(); paintSpeed(); };
  $('bid').onclick = userBid;
  $('pause').onclick = () => { G.paused = !G.paused; paintSpeed(); renderStage(); };
  $('skip').onclick = skipPlayer;
  $('auto').onclick = autoFinish;
  $('reset').onclick = doReset; $('end').onclick = () => { if (G && !G.ended) finish(); };
  document.addEventListener('keydown', e => { if (e.code === 'Space' && G && !G.ended && !$('game').hidden && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); userBid(); } });
  applyStatic(); paintStart();
  (async () => { try { const c = sessionStorage.getItem('knpl_td'); if (c) { $('code').value = c; login(); } } catch (e) {} })();
  window.MOCK = {CFG, get G() { return G; }, newGame: (m) => { mode = m || 'quick'; return loadData().then(() => { ME = ME || 'MADHURA MAVERICKS'; newGame(); }); }, step, why, setME: n => { ME = n; }, autoFinish, nextAmount, userBid, begin, inc};
})();
