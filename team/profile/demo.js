/* Demo mode: made-up players and an in-memory "server" so owners and players can practise. Nothing leaves the browser. Demo last 4 digits: 1234 */
(function () {
  const av = (n, a, b) => 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/><circle cx="100" cy="78" r="38" fill="rgba(255,255,255,.88)"/><path d="M28 200c6-48 38-70 72-70s66 22 72 70z" fill="rgba(255,255,255,.88)"/><text x="100" y="92" text-anchor="middle" font-family="Arial" font-weight="700" font-size="38" fill="#0b1b3a">' + n + '</text></svg>');
  const TEAMS = ['AYODHYA WARRIORS', 'DEVILS OF CHITHRAKOOT', 'GANDHARA GIANTS', 'GUARDIANS OF KAMBOJA', 'JAGUARS OF JHANSI', 'KAALIYANZ OF DWARAKA', 'KALINGA UNITED', 'KNIGHTS OF KANCHI', 'KOMBANS OF PATALEEPUTHRA', 'KURUKSHETRA YODHAS', 'MADHURA MAVERICKS', 'MIGHTY MITHILAS', 'PANCHAALA PANTHERS', 'SPARTANS OF NALANDA', 'VAMOS VRINDAVAN', 'VARAHAS OF VIJAYANAGARA'];
  const NAMES = ['Arjun K', 'Vishnu P', 'Hari Narayanan', 'Akash M', 'Sreeram V', 'Mohan T', 'Rahul N', 'Anand S', 'Gopal R', 'Karthik B', 'Madhav C', 'Nikhil D', 'Prasad E', 'Ravi F'];
  const P = {}; let n = 0;
  TEAMS.forEach((t, ti) => { const cnt = t === 'MADHURA MAVERICKS' ? 14 : 4; for (let i = 0; i < cnt; i++) { n++; const id = String(9000 + n); const nm = NAMES[(i + ti) % NAMES.length] + ' (demo)'; P[id] = {id, name: nm, team: t, done: {}, photo: av(nm.charAt(0), ['#ff2d95', '#00e5ff', '#7cff4d', '#ffd400'][n % 4], '#1b2c55'), ids: i % 5 === 2 ? ['2241427', '1790981', '35703997'] : [String(1500000 + n * 137)],
    ch: '', jersey: i % 3 === 0 ? {size: 'XL', sleeve: 'Half', name: nm.split(' ')[0].toUpperCase().slice(0, 12), num: i + 7} : null, about: {}, game: {cricheroes: i % 2 ? 'RHB / Right-arm medium' : 'LHB / Slow left-arm orthodox'}, safety: {}, nophoto: i === 5}; if (P[id].nophoto) P[id].photo = ''; } });
  const REQ = ['photo', 'ch', 'jersey', 'about'], fin = p => REQ.every(k => p.done[k]);
  ['9042', '9045', '9048'].forEach((id, i) => { const p = P[id]; p.ch = p.ids[0]; p.jersey = p.jersey || {size: 'L', sleeve: 'Full', name: p.name.split(' ')[0].toUpperCase().slice(0, 12), num: 30 + i}; p.about = {yob: 1990 + i, prof: ['Engineer', 'Student', 'Business / Self-employed'][i], profOther: '', sub: '', subOther: ''}; p.game = {role: 'Bowler', bat: 'Right-hand', bowl: 'Right-arm medium', cricheroes: ''}; p.done = {photo: true, ch: true, jersey: true, about: true, game: true, safety: true}; });
  const NAT = (a, b) => new Error(a + '\n' + b);
  window.demoApi = async function (fn, a) {
    await new Promise(r => setTimeout(r, 180));
    if (fn === 'list') return {players: Object.values(P).map(p => ({id: p.id, name: p.name, team: p.team, done: fin(p)}))};
    const p = P[a.id]; if (!p) throw NAT('Player not found.', 'കളിക്കാരനെ കണ്ടില്ല.');
    if (String(a.last4) !== '1234') throw NAT('These digits do not match. Please try again.', 'അക്കങ്ങൾ യോജിക്കുന്നില്ല. വീണ്ടും ശ്രമിക്കുക.');
    if (fn === 'open') {
      const taken = Object.values(P).filter(x => x.team === p.team && x.id !== p.id && x.jersey).map(x => x.jersey.num);
      const j = p.jersey; return {player: {id: p.id, name: p.name, team: p.team}, photo: p.photo ? {data: p.photo, id: ''} : null, ch: {ids: p.ids, chosen: p.ch}, sizes: ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL'],
        jersey: Object.assign({filled: !!j, locked: false, taken}, j || {}), about: p.about, likes: p.likes || {hobbies: [], blood: ''}, story: p.story || {house: 'Demo Mana', cricketer: '', mantra: ''}, game: Object.assign({role: '', bat: '', bowl: ''}, p.game), safety: p.safety, done: Object.assign({}, p.done)};
    }
    if (fn === 'save') {
      const d = a.data || {}; if (a.step === 'photo' && d.action === 'new') p.photo = 'data:image/jpeg;base64,' + d.data;
      if (a.step === 'ch') p.ch = d.id; if (a.step === 'jersey' && !d.confirm) { const clash = Object.values(P).some(x => x.team === p.team && x.id !== p.id && x.jersey && Number(x.jersey.num) === Number(d.num)); if (clash) throw NAT('Number ' + d.num + ' is already taken in your team.', d.num + ' എന്ന നമ്പർ ടീമിൽ ഇതിനകം എടുത്തിട്ടുണ്ട്.'); p.jersey = {size: d.size, sleeve: d.sleeve, name: d.name, num: d.num}; }
      if (a.step === 'about') p.about = Object.assign(p.about || {}, d); if (a.step === 'sub') p.about = Object.assign(p.about || {}, {sub: d.sub, subOther: d.subOther}); if (a.step === 'likes' && !d.skipped) p.likes = d; if (a.step === 'story' && !d.skipped) p.story = d; if (a.step === 'game' && !d.skipped) Object.assign(p.game, d); if (a.step === 'safety' && !d.skipped) { if (d.cname) p.safety = {cname: d.cname, cphone: '••••••' + d.cphone.slice(-4), consent: d.consent}; else p.safety.consent = d.consent; }
      p.done[a.step] = true; return {ok: true};
    }
    throw new Error('Unknown request.');
  };
  window.demoTeamStatus = team => { const ps = Object.values(P).filter(x => x.team === team); return {done: ps.filter(fin).length, total: ps.length, players: ps.map(x => ({id: x.id, name: x.name, done: fin(x)}))}; };
})();
