/* KNPL-7 Food Counter: TRAINING DEMO (counter.html?demo=1). Runs the real Food backend code inside the browser on made-up data, so volunteers can practise.
   Nothing is saved or sent anywhere. PIN for the demo: 1111 (filled in). */
window.__demoReady = (async function () {
  const {makeFood} = await import('../../finance/cloudflare/src/food-core.js');
  const names = ['MADHURA MAVERICKS','PANCHAALA PANTHERS','KOMBANS OF PATALEEPUTHRA','VARAHAS OF VIJAYANAGARA','VAMOS VRINDAVAN','GUARDIANS OF KAMBOJA','KNIGHTS OF KANCHI','SPARTANS OF NALANDA','KALINGA UNITED','MIGHTY MITHILAS','KURUKSHETRA YODHAS','GANDHARA GIANTS','JAGUARS OF JHANSI','AYODHYA WARRIORS','DEVILS OF CHITHRAKOOT','KAALIYANZ OF DWARAKA'];
  const teams = names.map((n, i) => ({id: 'T' + (i + 1), name: n}));
  const matches = [{day: 1, start: 0, ground: 0, a: 'T1', b: 'T2'}, {day: 1, start: 0, ground: 1, a: 'T3', b: 'T4'}, {day: 1, start: 90, ground: 0, a: 'T5', b: 'T6'}, {day: 1, start: 90, ground: 1, a: 'T7', b: 'T8'}];
  const state = {settings: {dates: {1: '2020-02-11', 2: '2020-02-12', 3: '2020-02-13', 4: '2020-02-14'}, startTime: '07:30', grounds: ['FISAT', 'Boundary Grounds'], matchMins: 85}, teams, matches};
  const sheets = {};
  class Sheet { constructor(n) { this.rows = []; } appendRow(r) { this.rows.push(r.slice()); } setFrozenRows() {} getDataRange() { return {getValues: () => this.rows.map(r => r.slice())}; } getRange(row, col) { const me = this; return {setValue(v) { const r = me.rows[row - 1]; while (r.length < col) r.push(''); r[col - 1] = v; }}; } deleteRow(n) { this.rows.splice(n - 1, 1); } }
  const ss = {getSheetByName: n => sheets[n] || null, insertSheet: n => sheets[n] = new Sheet(n)};
  const kv = {}, pr = {PIN_0: '1111', PIN_1: '2222', ADMIN_CODE: '2468', OPEN_NOW: '1', JT_T1: 'demo'};
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now());
  const F = makeFood({getActiveSpreadsheet: () => ss}, {getScriptCache: () => ({get: k => kv[k] ?? null, put: (k, v) => { kv[k] = v; }, remove: k => { delete kv[k]; }})}, {getScriptProperties: () => ({getProperty: k => pr[k] ?? null, setProperty: (k, v) => { pr[k] = v; }})}, {getScriptLock: () => ({waitLock() {}, releaseLock() {}})}, {getUuid: uuid}, {fetch: (u, o) => { const b = JSON.parse((o && o.payload) || '{}'); let r; const PL = ['Ajith Nair', 'Anand Krishnan', 'Arun Menon', 'Gopi Nambudiri', 'Hari Sharma', 'Jayan Pillai', 'Mahesh Varma', 'Rajesh Iyer', 'Sreejith Warrier', 'Vinod Kumar', 'Vishnu Namboothiri'];
    if (b.fn === 'teamDeskLogin') r = {ok: true, result: {team: 'MADHURA MAVERICKS', jersey: {link: 'https://x/jersey/?t=demo'}}};
    else if (b.fn === 'teamDeskJerseyTeam') r = {ok: true, result: {players: PL.map((n, i) => ({id: String(i + 1), name: n}))}};
    else if (b.fn === 'teamDeskJerseyOpen') r = b.args[2] === '1234' ? {ok: true, result: {player: {id: b.args[1], name: PL[Number(b.args[1]) - 1]}}} : {ok: false, error: 'no'};
    else r = {ok: true, state}; return {getContentText: () => JSON.stringify(r)}; }}, {}, {});
  sheets.Teams = new Sheet(); sheets.Teams.appendRow(['teamId', 'teamName', 'code', 'consentBy', 'consentAt']); sheets.Teams.appendRow(['T1', 'MADHURA MAVERICKS', '12345', 'Demo Owner', '']);
  sheets.RSVP = new Sheet(); sheets.RSVP.appendRow(['teamId', 'playerKey', 'player', 'day', 'meal', 'yes', 'ts']);
  const yes = {T1: 14, T2: 13, T3: 15, T4: 12, T5: 14, T6: 12, T7: 13, T8: 15};
  Object.keys(yes).forEach(t => { for (let i = 0; i < yes[t]; i++) sheets.RSVP.appendRow([t, t + 'p' + i, 'p', 1, 'B', 1, '']); });
  const H = F.HANDLERS_; window.__FOOD_H = H;
  window.foodApi = async function (fn, args) {
    await new Promise(r => setTimeout(r, 80));
    if (fn === 'counterNow') return {day: 1, meal: 'B', practice: false};
    if (!H[fn]) throw new Error('Unknown request.');
    let r; try { r = H[fn](JSON.parse(JSON.stringify(args || {}))); } catch (e) { throw new Error(e.message); }
    if (fn === 'counterLogin') { r.practice = false; r.day = 1; r.meal = 'B'; }
    return JSON.parse(JSON.stringify(r));
  };
  const pin = document.getElementById('pin'); if (pin) pin.value = '1111';
})();
