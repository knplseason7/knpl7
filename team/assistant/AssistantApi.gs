/* ============================================================================
   KNPL-7 AUCTION ASSISTANT REQUESTS - backend (Google Apps Script web app)
   SETUP (once, about 5 minutes):
   1. Create a new Google Sheet "KNPL-7 Auction Assistants". Extensions > Apps Script. Paste this whole file (replace Code.gs).
   2. Project Settings > Script properties: add  ADMIN_EMAIL  (where new requests are mailed, e.g. the committee email).
   3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy the /exec URL into team/assistant/config.js (ASST_API_URL).
   4. Requests are APPROVED automatically when the owner ticks all 4 promises and the jersey confirmation (the server checks this). One approved assistant per team. To cancel one, set Status to REJECTED in tab "Requests": the team may then submit again.
   Owners are checked with the Team Desk code, exactly as the Food tab does. One approved assistant per team.
   ============================================================================ */
var ADMIN_API = 'https://knpl7-finance-api.sobhapremierleague2020.workers.dev/auction/c/admin';
var TEAMDESK_API = 'https://script.google.com/macros/s/AKfycbxX7MQ9VkfZo7USkdxQzldaOVKIkE8hFiwe-xZsJl_ynAKcGBu8wRX6OmwMBTb22ARg/exec';
var HEAD = ['ts', 'team', 'status', 'name', 'phone', 'mail', 'size', 'sleeve', 'pname', 'num', 'owner', 'promises', 'jerseyTerms', 'note', 'pool'];
// Rising Star Core pool players: Reg ID -> 10-digit mobile. Filled only in the deployed copy of this script (private); never commit real numbers.
var POOL_PH = {};
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function fail_(en, ml) { throw new Error(en + (ml ? '\n' + ml : '')); }
function doGet() { return out_({ ok: true, service: 'KNPL-7 auction assistants' }); }
function doPost(e) {
  try {
    var b = JSON.parse(e.postData.contents), H = { ownerLogin: ownerLogin_, assistantState: state_, assistantSubmit: submit_, poolLookup: poolLookup_, adminList: adminList_, adminSetStatus: adminSetStatus_, adminAdd: adminAdd_ }[b.fn];
    if (!H) fail_('Unknown request.');
    return out_({ ok: true, result: H(b.args || {}) });
  } catch (err) { return out_({ ok: false, error: String((err && err.message) || err) }); }
}
function sheet_() { var ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheetByName('Requests'); if (!s) { s = ss.insertSheet('Requests'); s.appendRow(HEAD); s.setFrozenRows(1); s.getRange('C2:C1000').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['PENDING', 'APPROVED', 'REJECTED'], true).build()); } return s; }
function ownerLogin_(a) {
  var code = String(a.code || '').trim(); if (!code) fail_('Enter your Team Desk code.', 'Team Desk കോഡ് നൽകുക.');
  var r = UrlFetchApp.fetch(TEAMDESK_API, { method: 'post', contentType: 'text/plain', payload: JSON.stringify({ fn: 'teamDeskLogin', args: [code] }), muteHttpExceptions: true, followRedirects: true });
  var j = JSON.parse(r.getContentText()); if (!j.ok) fail_(j.error || 'Team code not recognised.');
  var t = Utilities.getUuid(); CacheService.getScriptCache().put('t_' + t, JSON.stringify({ team: j.result.team, owner: (j.result.owner && j.result.owner.name) || '' }), 21600);
  return { token: t, team: j.result.team };
}
function auth_(t) { var v = CacheService.getScriptCache().get('t_' + t); if (!v) fail_('Please log in again.', 'വീണ്ടും Log in ചെയ്യുക.'); return JSON.parse(v); }
function mine_(team) {
  var v = sheet_().getDataRange().getValues(), r = [];
  for (var i = 1; i < v.length; i++) if (String(v[i][1]) === team) r.push({ ts: v[i][0], status: String(v[i][2] || 'PENDING'), name: v[i][3], size: v[i][6], sleeve: v[i][7], pname: v[i][8], num: v[i][9] });
  return r;
}
function poolLookup_(a) {
  auth_(a.token); var id = String(a.id || '').trim(), ph = POOL_PH[id];
  if (!ph) fail_('This player was not found in the pool list. Type the details manually.', 'ഈ കളിക്കാരനെ Pool list-ൽ കണ്ടില്ല. വിവരങ്ങൾ സ്വയം നൽകുക.');
  return { id: id, phone: ph };
}
function poolTaken_(id, team) {
  var v = sheet_().getDataRange().getValues();
  for (var i = 1; i < v.length; i++) if (String(v[i][14]) === id && String(v[i][2]) !== 'REJECTED' && String(v[i][1]) !== team) return true;
  return false;
}
function admin_(a) {
  var r = UrlFetchApp.fetch(ADMIN_API, { method: 'post', contentType: 'application/json', payload: JSON.stringify({ code: String(a.code || '') }), muteHttpExceptions: true });
  var j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
  if (!j.ok) fail_('Wrong admin code.');
}
function adminList_(a) {
  admin_(a); var v = sheet_().getDataRange().getValues(), r = [];
  for (var i = 1; i < v.length; i++) r.push({ row: i + 1, ts: v[i][0], team: v[i][1], status: String(v[i][2] || 'PENDING'), name: v[i][3], phone: String(v[i][4]).replace(/\D/g, ''), mail: v[i][5], size: v[i][6], sleeve: v[i][7], pname: v[i][8], num: v[i][9], owner: v[i][10], pool: String(v[i][14] || '') });
  return { requests: r };
}
function adminSetStatus_(a) {
  admin_(a); var st = String(a.status || ''); if (['APPROVED', 'REJECTED'].indexOf(st) < 0) fail_('Unknown status.');
  var s = sheet_(), row = Number(a.row), v = s.getRange(row, 1, 1, 3).getValues()[0];
  if (row < 2 || String(v[1]) !== String(a.team)) fail_('The list changed. Refresh and try again.');
  s.getRange(row, 3).setValue(st); return adminList_(a);
}
/* Committee adds an assistant on a team's request (Admin Desk) – any time, window or not. Jersey details optional. */
function adminAdd_(a) {
  admin_(a); var l = LockService.getScriptLock(); l.waitLock(20000);
  try {
    var team = String(a.team || '').trim(); if (!team) fail_('Choose the team.');
    if (!a.force && mine_(team).some(function (x) { return x.status === 'APPROVED' || x.status === 'PENDING'; })) fail_('This team already has an approved Auction Assistant. Reject it first, or tick "add anyway".');
    var poolId = String(a.poolId || '').trim(), phone = String(a.phone || '').replace(/\D/g, '');
    if (poolId) { if (!POOL_PH[poolId] && !phone) fail_('Pool player not found – type his mobile.'); if (poolTaken_(poolId, team)) fail_('This player is already the Auction Assistant of another team.'); phone = phone || POOL_PH[poolId]; }
    var name = String(a.name || '').trim(); if (name.length < 3) fail_('Enter the full name.');
    if (!/^[6-9]\d{9}$/.test(phone)) fail_('Enter a 10-digit mobile number.');
    var pn = String(a.pname || '').toUpperCase().trim(), num = String(a.num == null ? '' : a.num).trim();
    sheet_().appendRow([new Date().toISOString(), team, 'APPROVED', name, "'" + phone, String(a.mail || '').trim(), String(a.size || ''), String(a.sleeve || ''), pn, num, String(a.owner || ''), '', '', 'Added by the committee on the team\'s request' + (a.note ? ': ' + String(a.note).slice(0, 120) : ''), poolId]);
    return adminList_(a);
  } finally { l.releaseLock(); }
}
function state_(a) { return { requests: mine_(auth_(a.token).team) }; }
function submit_(a) {
  var u = auth_(a.token), q = a.req || {}, l = LockService.getScriptLock(); l.waitLock(20000);
  try {
    if (mine_(u.team).some(function (x) { return x.status === 'APPROVED' || x.status === 'PENDING'; })) fail_('You already have an approved Auction Assistant. Only one is allowed per team.', 'നിങ്ങൾക്ക് ഇതിനകം Approve ചെയ്ത ഒരു Auction Assistant ഉണ്ട്. ഒരു ടീമിന് ഒരാൾ മാത്രം.');
    var poolId = String(q.poolId || '').trim();
    if (poolId) {
      if (!POOL_PH[poolId]) fail_('This player was not found in the pool list.', 'ഈ കളിക്കാരനെ Pool list-ൽ കണ്ടില്ല.');
      if (poolTaken_(poolId, u.team)) fail_('This player is already the Auction Assistant of another team.', 'ഈ കളിക്കാരൻ മറ്റൊരു ടീമിന്റെ Auction Assistant ആയി ചേർന്നിട്ടുണ്ട്.');
      q.phone = POOL_PH[poolId];
    }
    var name = String(q.name || '').trim(), phone = String(q.phone || '').replace(/\D/g, ''), mail = String(q.mail || '').trim(), size = String(q.size || ''), sl = String(q.sleeve || ''), pn = String(q.pname || '').toUpperCase().trim(), num = String(q.num == null ? '' : q.num);
    if (name.length < 3) fail_('Enter the full name.', 'മുഴുവൻ പേര് നൽകുക.');
    if (!/^[6-9]\d{9}$/.test(phone)) fail_('Enter a 10-digit mobile number.', '10 അക്ക മൊബൈൽ നമ്പർ നൽകുക.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) fail_('Enter a correct email ID.', 'ശരിയായ Email ID നൽകുക.');
    if (['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL'].indexOf(size) < 0) fail_('Choose the jersey size.', 'Jersey Size തിരഞ്ഞെടുക്കുക.');
    if (['Half', 'Full'].indexOf(sl) < 0) fail_('Choose half or full sleeve.', 'Half / Full Sleeve തിരഞ്ഞെടുക്കുക.');
    if (!/^[A-Z][A-Z .\-']{0,11}$/.test(pn)) fail_('Enter the name to print.', 'പ്രിന്റ് ചെയ്യേണ്ട പേര് നൽകുക.');
    if (!/^\d{1,2}$/.test(num)) fail_('Enter a number from 0 to 99.', '0 മുതൽ 99 വരെ ഒരു നമ്പർ നൽകുക.');
    if (!(q.agreed && q.agreed.length === 4 && q.jerseyTerms)) fail_('All promises must be accepted.', 'എല്ലാ ഉറപ്പുകളും അംഗീകരിക്കണം.');
    sheet_().appendRow([new Date().toISOString(), u.team, 'APPROVED', name, "'" + phone, mail, size, sl, pn, num, u.owner, q.agreed.join(' | '), q.jerseyTerms, '', poolId]);
    try { var em = PropertiesService.getScriptProperties().getProperty('ADMIN_EMAIL'); if (em) MailApp.sendEmail(em, 'KNPL-7 Auction Assistant approved automatically: ' + u.team, u.team + ' (owner ' + u.owner + ') added ' + name + ', ' + phone + ', ' + mail + (poolId ? ' (pool player #' + poolId + ')' : '') + '. Jersey: ' + pn + ' ' + num + ', ' + size + ', ' + sl + ' sleeve. To cancel, set Status to REJECTED in the sheet.'); } catch (e) {}
    return { requests: mine_(u.team) };
  } finally { l.releaseLock(); }
}
