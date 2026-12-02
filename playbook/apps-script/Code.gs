/**
 * KNPL-7 Playbook Review Desk — Google Apps Script backend
 * -----------------------------------------------------------------------------
 * Files:  Code.gs (this file) · Heads.gs (content of the 17 heads, generated)
 *
 * Setup (once, signed in as the KNPL account):
 *   1. script.google.com ▸ New project ▸ name it "KNPL-7 Playbook Desk".
 *   2. Paste Code.gs and Heads.gs (two files). Save.
 *   3. Run setup() once ▸ allow access ▸ read the ADMIN CODE and the Sheet link in the execution log.
 *   4. Optional AI assist: Project Settings ▸ Script properties ▸ add GEMINI_API_KEY (free, aistudio.google.com/apikey) or ANTHROPIC_API_KEY.
 *      Without it the page still gives its built-in "missing points" check.
 *   5. Deploy ▸ New deployment ▸ Web app ▸ Execute as: Me · Who has access: Anyone ▸ copy the /exec URL
 *      and put it in playbook/config.js (API_URL).
 *   After any change: Deploy ▸ Manage deployments ▸ Edit ▸ New version.
 */
var REG_SHEET_ID_ = '1yLTJPg-2sh2xjuF8jVH6imyHxF99tVRmd8RvdStvZpw';   // KNPL registration sheet (same one the FlexCard check reads)
var REG_TAB_ = 'Registrations';
var TOKEN_TTL_ = 6 * 3600;           // seconds a verified session stays valid
var MAX_FILE_MB_ = 6;
var AI_DAILY_LIMIT_ = 12;            // AI checks per presenter per day

function doGet() { return json_({ ok: true, result: { service: 'KNPL-7 Playbook Desk', heads: Object.keys(HEADS_).length } }); }

function doPost(e) {
  var body;
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return json_({ ok: false, error: 'Bad request.' }); }
  var fn = String(body.fn || ''), a = Array.isArray(body.args) ? body.args : [];
  try {
    var r;
    if (fn === 'list') r = list_();
    else if (fn === 'verify') r = verify_(a[0], a[1], a[2], a[3]);
    else if (fn === 'upload') r = upload_(a[0], a[1]);
    else if (fn === 'save') r = save_(a[0], a[1], a[2]);
    else if (fn === 'assist') r = assist_(a[0], a[1]);
    else if (fn === 'options') r = options_(a[0], a[1]);
    else if (fn === 'adminSummary') r = adminSummary_(a[0]);
    else throw userErr_('Unknown request.');
    return json_({ ok: true, result: r });
  } catch (err) {
    return json_({ ok: false, error: err.user ? err.message : 'Something went wrong. Please try again in a moment.' });
  }
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function userErr_(m) { var e = new Error(m); e.user = true; return e; }

/* ----------------------------- public list ----------------------------- */
function list_() {
  return Object.keys(HEADS_).map(function (k) { var h = HEADS_[k]; return { n: h.n, name: h.name, slot: h.slot, presenters: h.presenters.map(function (p) { return p.name; }) }; });
}

/* ----------------------------- verification ---------------------------- */
function regPhone_(regId) {
  var sh = SpreadsheetApp.openById(REG_SHEET_ID_).getSheetByName(REG_TAB_);
  if (!sh) throw userErr_('The registration list could not be opened. Please tell the Core Committee.');
  var v = sh.getDataRange().getValues(), head = v[0].map(function (x) { return String(x).trim(); });
  var ci = head.indexOf('Reg ID'), cw = head.indexOf('WhatsApp');
  if (ci < 0 || cw < 0) throw userErr_('The registration list could not be read. Please tell the Core Committee.');
  for (var i = 1; i < v.length; i++) if (String(v[i][ci]).trim().toUpperCase() === regId.toUpperCase()) return String(v[i][cw]).replace(/\D/g, '');
  return '';
}
function verify_(n, last4, regId, idx) {
  var h = HEADS_[String(n)]; if (!h) throw userErr_('Unknown head.');
  last4 = String(last4 || '').replace(/\D/g, '');
  if (last4.length !== 4) throw userErr_('Enter exactly 4 digits.');
  var p = (regId ? h.presenters.filter(function (x) { return x.reg === regId; })[0] : h.presenters[Number(idx) || 0]) || h.presenters[0];
  var cache = CacheService.getScriptCache(), lk = 'pbfail:' + p.reg, fails = Number(cache.get(lk) || 0);
  if (fails >= 6) throw userErr_('Too many wrong tries. Please wait 15 minutes and try again.');
  var phone = regPhone_(p.reg);
  if (!phone || phone.slice(-4) !== last4) {
    cache.put(lk, String(fails + 1), 900);
    throw userErr_('These digits do not match the WhatsApp number registered for ' + p.name + '.');
  }
  cache.remove(lk);
  var token = Utilities.getUuid();
  cache.put('pbtok:' + token, JSON.stringify({ n: h.n, reg: p.reg, name: p.name }), TOKEN_TTL_);
  return { token: token, presenter: p, head: h, draft: latest_(h.n) };
}
function session_(token) {
  var s = CacheService.getScriptCache().get('pbtok:' + String(token || ''));
  if (!s) throw userErr_('Your session has expired. Please verify again.');
  return JSON.parse(s);
}

/* ------------------------------- storage ------------------------------- */
function ss_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('SS_ID');
  if (id) return SpreadsheetApp.openById(id);
  var ss = SpreadsheetApp.create('KNPL-7 Playbook Desk – Presenter Responses');
  props.setProperty('SS_ID', ss.getId());
  return ss;
}
function tab_(name, headers) {
  var ss = ss_(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(headers); sh.setFrozenRows(1); sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#0b2a6f').setFontColor('#ffffff'); }
  return sh;
}
function root_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder('KNPL-7 Playbook Desk – Uploads'); props.setProperty('FOLDER_ID', f.getId()); return f;
}
function setup() {
  var props = PropertiesService.getScriptProperties();
  var ss = ss_();
  tab_('Responses', ['Saved At', 'Head No', 'Head', 'Presenter', 'Reg ID', 'Status', 'Payload (JSON)']);
  tab_('Consolidated', ['Head No', 'Head', 'Presenter', 'Status', 'Last Saved', 'Vision (chosen / own)', 'Pending + Q&A answered', 'Tasks agreed / changed / removed', 'Checklist agreed / modified / removed / n.a.', 'Extra points', 'Files', 'General comments']);
  tab_('Detail', ['Head No', 'Head', 'Section', 'Item', 'Response', 'Owner / Date', 'Comment']);
  var d = ss.getSheetByName('Sheet1'); if (d) ss.deleteSheet(d);
  root_();
  if (!props.getProperty('ADMIN_CODE')) props.setProperty('ADMIN_CODE', String(Math.floor(100000 + Math.random() * 900000)));
  console.log('ADMIN CODE: ' + props.getProperty('ADMIN_CODE'));
  console.log('RESPONSES SHEET: ' + ss.getUrl());
  console.log('UPLOAD FOLDER: ' + root_().getUrl());
}
function latest_(n) {
  var sh = ss_().getSheetByName('Responses'); if (!sh) return null;
  var v = sh.getDataRange().getValues();
  for (var i = v.length - 1; i >= 1; i--) if (Number(v[i][1]) === Number(n)) { try { var o = JSON.parse(v[i][6]); o._status = v[i][5]; o._at = v[i][0] instanceof Date ? v[i][0].toISOString() : String(v[i][0]); return o; } catch (e) { return null; } }
  return null;
}

/* -------------------------------- upload ------------------------------- */
function upload_(token, file) {
  var s = session_(token);
  if (!file || !file.data) throw userErr_('No file received.');
  var bytes = Utilities.base64Decode(file.data);
  if (bytes.length > MAX_FILE_MB_ * 1048576) throw userErr_('The file is larger than ' + MAX_FILE_MB_ + ' MB.');
  var h = HEADS_[String(s.n)], rf = root_(), name = s.n + ' ' + h.name.replace(/[^\w ]/g, ''), it = rf.getFoldersByName(name), f = it.hasNext() ? it.next() : rf.createFolder(name);
  var stamp = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMdd-HHmmss');
  var nm = stamp + ' ' + s.name + ' – ' + String(file.name || 'upload').replace(/[\\\/:*?"<>|]/g, '_').slice(0, 80);
  var fl = f.createFile(Utilities.newBlob(bytes, file.mime || 'application/octet-stream', nm));
  fl.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { name: String(file.name || 'file'), url: 'https://drive.google.com/file/d/' + fl.getId() + '/view' };
}

/* --------------------------------- save -------------------------------- */
function save_(token, payload, final) {
  var s = session_(token), h = HEADS_[String(s.n)], lock = LockService.getScriptLock();
  payload = payload || {};
  var json = JSON.stringify(payload); if (json.length > 90000) throw userErr_('The response is too long to save. Please shorten the comments.');
  lock.waitLock(20000);
  try {
    var status = final ? 'Submitted' : 'Draft', now = new Date();
    tab_('Responses', ['Saved At', 'Head No', 'Head', 'Presenter', 'Reg ID', 'Status', 'Payload (JSON)']).appendRow([now, h.n, h.name, s.name, s.reg, status, json]);
    refresh_(h, s, payload, status, now);
    return { ok: true, status: status, at: now.toISOString(), ref: 'PB-' + h.n + '-' + Utilities.formatDate(now, 'Asia/Kolkata', 'ddHHmm') };
  } finally { lock.releaseLock(); }
}
function count_(arr, key, val) { return (arr || []).filter(function (x) { return x && x[key] === val; }).length; }
function refresh_(h, s, p, status, now) {
  var detail = tab_('Detail', ['Head No', 'Head', 'Section', 'Item', 'Response', 'Owner / Date', 'Comment']);
  var v = detail.getDataRange().getValues();
  for (var i = v.length - 1; i >= 1; i--) if (Number(v[i][0]) === Number(h.n)) detail.deleteRow(i + 1);
  var rows = [], vis = p.vision || {};
  var vtxt = vis.choice === 'own' ? 'Own: ' + (vis.own || '') : vis.choice === 'keep' || vis.choice === undefined || vis.choice === '' ? '(not chosen)' : 'Option ' + 'ABC'.charAt(Number(vis.choice)) + ': ' + (h.vision[Number(vis.choice)] || '');
  rows.push([h.n, h.name, 'Vision', 'Chosen vision', vtxt, '', vis.comment || '']);
  (p.pending || []).forEach(function (x) { rows.push([h.n, h.name, 'Pending', x.q, x.a || '(no answer)', '', '']); });
  (p.tasks || []).forEach(function (x) { rows.push([h.n, h.name, 'Task', x.t, x.status || 'agree', ((x.owner || '') + ' ' + (x.date || '')).trim(), x.comment || '']); });
  (p.checklist || []).forEach(function (x) { rows.push([h.n, h.name, 'Checklist · ' + (x.phase || ''), x.text, x.status || 'agree', '', x.comment || '']); });
  (p.addChecks || []).forEach(function (x) { rows.push([h.n, h.name, 'Checklist · added', x.text, 'added', '', x.comment || '']); });
  (p.qa || []).forEach(function (x) { rows.push([h.n, h.name, 'Q&A · ' + (x.src === 'ai' ? 'AI' : 'Built-in') + ' · ' + (x.cat || ''), x.q, x.a || (x.flag ? '(' + x.flag + ')' : '(no answer)'), x.flag || '', '']); });
  (p.extra || []).forEach(function (x) { rows.push([h.n, h.name, 'Additional points', x.text || '', 'added', '', (x.files || []).map(function (f) { return f.url; }).join('  ')]); });
  if (p.general) rows.push([h.n, h.name, 'General', 'General comments', p.general, '', '']);
  if (rows.length) detail.getRange(detail.getLastRow() + 1, 1, rows.length, 7).setValues(rows);
  var files = []; (p.extra || []).forEach(function (x) { (x.files || []).forEach(function (f) { files.push(f.url); }); });
  var row = [h.n, h.name, s.name, status, now, vtxt, (p.pending || []).filter(function (x) { return x.a; }).length + ' / ' + (p.pending || []).length + ' · Q&A ' + (p.qa || []).filter(function (x) { return x.a || x.flag; }).length + ' / ' + (p.qa || []).length,
    count_(p.tasks, 'status', 'agree') + ' / ' + count_(p.tasks, 'status', 'change') + ' / ' + count_(p.tasks, 'status', 'remove'),
    count_(p.checklist, 'status', 'agree') + ' / ' + count_(p.checklist, 'status', 'modify') + ' / ' + count_(p.checklist, 'status', 'remove') + ' / ' + count_(p.checklist, 'status', 'na'),
    ((p.extra || []).length + (p.addChecks || []).length), files.join('\n'), p.general || ''];
  var cons = tab_('Consolidated', ['Head No', 'Head', 'Presenter', 'Status', 'Last Saved', 'Vision (chosen / own)', 'Pending + Q&A answered', 'Tasks agreed / changed / removed', 'Checklist agreed / modified / removed / n.a.', 'Extra points', 'Files', 'General comments']);
  var cv = cons.getDataRange().getValues(), at = -1;
  for (var j = 1; j < cv.length; j++) if (Number(cv[j][0]) === Number(h.n)) { at = j + 1; break; }
  if (at < 0) cons.appendRow(row); else cons.getRange(at, 1, 1, row.length).setValues([row]);
}

/* ------------------------------ admin view ----------------------------- */
function adminSummary_(code) {
  var real = PropertiesService.getScriptProperties().getProperty('ADMIN_CODE');
  var cache = CacheService.getScriptCache(), fails = Number(cache.get('pbadminfail') || 0);
  if (fails >= 8) throw userErr_('Too many wrong tries. Please wait 15 minutes.');
  if (!real || String(code || '').trim() !== real) { cache.put('pbadminfail', String(fails + 1), 900); throw userErr_('Wrong admin code.'); }
  cache.remove('pbadminfail');
  var out = [];
  Object.keys(HEADS_).forEach(function (k) {
    var h = HEADS_[k], l = latest_(h.n);
    out.push({ n: h.n, name: h.name, presenters: h.presenters.map(function (p) { return p.name; }), vision: h.vision, checklistCount: h.checklist.length, pending: h.pending, tasks: h.tasks, response: l });
  });
  return { heads: out, sheet: ss_().getUrl() };
}

/* ------------------------------- AI assist ----------------------------- */
/* The AI acts as an interviewer: from the head's data and the vision the presenter has chosen or written, it asks every
   question needed to plan the head; the presenter's answers are what we collect. Needs GEMINI_API_KEY (free) or ANTHROPIC_API_KEY. */
function assist_(token, payload) {
  var s = session_(token), props = PropertiesService.getScriptProperties(), gKey = props.getProperty('GEMINI_API_KEY'), aKey = props.getProperty('ANTHROPIC_API_KEY');
  if (!gKey && !aKey) return { mode: 'basic', questions: [] };
  var cache = CacheService.getScriptCache(), day = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMdd'), ck = 'pbai:' + s.reg + day, used = Number(cache.get(ck) || 0);
  if (used >= AI_DAILY_LIMIT_) throw userErr_('The daily limit of Thuppan\'s AI questions is reached. The built-in questions are still available.');
  cache.put(ck, String(used + 1), 86400);
  var h = HEADS_[String(s.n)], strip = function (t) { return String(t || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); };
  payload = payload || {};
  var qa = (payload.qa || []).slice(0, 80).map(function (x) { return { q: String(x.q || '').slice(0, 300), a: String(x.a || '').slice(0, 600) }; });
  var ctx = {
    event: 'KNPL-7 cricket tournament, 11-14 Feb 2027 (two grounds, 16 franchise teams, Dynamic Ladder format) and the Mega Auction on 12 Dec 2026, Kerala',
    head: h.name, presenter: s.name,
    vision: String(payload.vision || '').slice(0, 600),
    alreadyDecided: h.defined.map(function (d) { return strip(d.html); }).join(' ').slice(0, 5000),
    otherAreasDecided: trends_(h.n),
    pendingPoints: h.pending, tasksAhead: h.tasks,
    checklistItems: h.checklist.map(function (c) { return c.text; }),
    questionsAskedSoFarWithAnswers: qa, round: Number(payload.round) || 1
  };
  var sys = 'You are Thuppan, the friendly KNPL mascot, acting as an experienced event-operations interviewer for the organising committee of the KNPL-7 cricket tournament. The presenter owns one head (area). Using the facts given and the presenter\'s vision, ask ALL the further questions needed to plan and deliver that vision: scope, people and roles, dates, quantities, money, vendors, quality standards, risks and backups, communication, compliance, sponsor visibility, the day itself and the after-event follow-up. Rules: never repeat a question already asked; if an earlier answer is thin or vague, ask a sharper follow-up that refers to it; make each question specific to this head and this vision; one question at a time, plain words, under 30 words; do not invent facts, names or numbers. Each question must be answerable by tapping options, so give 3 to 5 short, realistic answer options (each under 7 words) that fit that exact question; the presenter can still write more. Answer ONLY with a JSON array of up to 12 objects {"cat": "one or two words", "q": "the question", "opts": ["option 1", "option 2", "option 3"], "sug": "a bold, practical suggestion of at most 28 words that takes KNPL to greater heights on this point"}.';
  var text = '';
  try { text = gKey ? geminiText_(gKey, sys, JSON.stringify(ctx), props.getProperty('GEMINI_MODEL')) : claudeText_(aKey, sys, JSON.stringify(ctx), props.getProperty('AI_MODEL')); }
  catch (e) { console.log('AI error ' + e.message); return { mode: 'basic', questions: [], note: 'Thuppan\'s AI is busy right now; the built-in questions are shown.' }; }
  var m = text.match(/\[[\s\S]*\]/), arr = [];
  try { arr = JSON.parse(m ? m[0] : '[]'); } catch (e) { arr = []; }
  return { mode: 'ai', questions: arr.slice(0, 12).map(function (x) { return { cat: String(x.cat || 'AI').slice(0, 30), q: String(x.q || '').slice(0, 300), opts: Array.isArray(x.opts) ? x.opts.slice(0, 5).map(function (o) { return String(o).slice(0, 80); }).filter(function (o) { return o; }) : [], sug: String(x.sug || '').replace(/\*\*/g, '').slice(0, 220) }; }).filter(function (x) { return x.q; }) };
}
/* How the other areas were set: decided facts of every other head, used so that suggestions stay in line with the same rules and patterns. */
function trends_(exceptN) {
  var out = [], strip = function (t) { return String(t || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); };
  Object.keys(HEADS_).forEach(function (k) { var o = HEADS_[k]; if (Number(o.n) === Number(exceptN) || [11, 12, 14].indexOf(Number(o.n)) >= 0) return; var t = o.defined.map(function (d) { return strip(d.html); }).join(' ').split(/(?<=[.;])\s+/).filter(function (x) { return !/₹|\bRs\b|instal|advance|payment|\bpaid\b|\bfees?\b|amount|budget/i.test(x); }).join(' ').slice(0, 700); if (t) out.push(o.name + ': ' + t); });
  return out.join(' || ').slice(0, 9000);
}
/* Tap-options for the built-in questions, written for this head from its decided rules and the patterns of other areas. Cached per head + vision. */
function options_(token, payload) {
  var s = session_(token), props = PropertiesService.getScriptProperties(), gKey = props.getProperty('GEMINI_API_KEY'), aKey = props.getProperty('ANTHROPIC_API_KEY');
  if (!gKey && !aKey) return { opts: {}, mode: 'basic' };
  payload = payload || {};
  var qs = (payload.qs || []).slice(0, 60).map(function (x) { return { k: Number(x.k), q: String(x.q || '').slice(0, 300) }; });
  if (!qs.length) return { opts: {}, mode: 'basic' };
  var cache = CacheService.getScriptCache(), h = HEADS_[String(s.n)], vision = String(payload.vision || '').slice(0, 600);
  var raw = s.n + '|' + vision + '|' + qs.map(function (x) { return x.q; }).join('~'), ck = 'pbopt:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, raw)).slice(0, 22), hit = cache.get(ck);
  if (hit) { try { return { opts: JSON.parse(hit), mode: 'ai' }; } catch (e) {} }
  var day = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMdd'), lk = 'pbol:' + s.reg + day, used = Number(cache.get(lk) || 0);
  if (used >= 15) return { opts: {}, mode: 'basic' };
  cache.put(lk, String(used + 1), 86400);
  var strip = function (t) { return String(t || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); };
  var ctx = { event: 'KNPL-7 cricket tournament, 11-14 Feb 2027, and the Mega Auction on 12 Dec 2026, Kerala', head: h.name, vision: vision,
    alreadyDecidedForThisHead: h.defined.map(function (d) { return strip(d.html); }).join(' ').slice(0, 5000), pendingPoints: h.pending, tasksAhead: h.tasks,
    howOtherAreasWereSet: trends_(h.n), questions: qs };
  var sys = 'You are Thuppan, the KNPL mascot, helping presenters answer by tapping. For EACH question give 3 to 5 short, realistic answer options (each under 9 words) written for this head. Options MUST be consistent with (a) the facts already decided for this head and the KNPL Rule Book Rev. 4A, and (b) the patterns of how the other KNPL areas were set (same cut-off style, same approval route, same communication habits, closed-door and team-code practices, Word of Honour, fairness, transparency). Prefer options that apply or extend an existing decision, for example "Same as the auction cut-off rule". Never contradict a decided rule. Never invent names, numbers, prices or dates that are not in the facts; when a value is unknown phrase the option as an approach, for example "Fixed by the Core Committee". Options for one question must be different choices, not rewordings. ALSO give for each question one "sug": a bold, practical suggestion (at most 28 words) that would take KNPL to greater heights on that exact point, consistent with the decided rules and patterns, written as advice the presenter can adopt as their answer. Answer ONLY with a JSON array of objects {"k": the question number as given, "opts": ["option 1", "option 2", "option 3"], "sug": "the suggestion"}.';
  var text = '';
  try { text = gKey ? geminiText_(gKey, sys, JSON.stringify(ctx), props.getProperty('GEMINI_MODEL')) : claudeText_(aKey, sys, JSON.stringify(ctx), props.getProperty('AI_MODEL')); }
  catch (e) { console.log('options error ' + e.message); return { opts: {}, mode: 'basic' }; }
  var m = text.match(/\[[\s\S]*\]/), arr = [], map = {};
  try { arr = JSON.parse(m ? m[0] : '[]'); } catch (e) { arr = []; }
  arr.forEach(function (x) { if (x && x.k != null && Array.isArray(x.opts)) { var o = x.opts.slice(0, 5).map(function (z) { return String(z).slice(0, 90); }).filter(function (z) { return z; }); if (o.length >= 2) map[String(x.k)] = { o: o, s: String(x.sug || '').replace(/\*\*/g, '').slice(0, 220) }; } });
  if (Object.keys(map).length) { try { cache.put(ck, JSON.stringify(map), 21600); } catch (e) {} }
  return { opts: map, mode: 'ai' };
}
/* Gemini (free tier from aistudio.google.com/apikey); retries and falls back across Flash models like the Meeting Desk does */
function geminiText_(key, sys, user, model) {
  var models = [model || 'gemini-3.6-flash'].concat(['gemini-3.7-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite'].filter(function (m) { return m !== model; })), lastErr = '';
  var body = JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: { responseMimeType: 'application/json' } });
  for (var mi = 0; mi < models.length; mi++) for (var at = 0; at < 2; at++) {
    var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + models[mi] + ':generateContent', { method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: body, muteHttpExceptions: true });
    var code = r.getResponseCode(), j = {}; try { j = JSON.parse(r.getContentText() || '{}'); } catch (e) {}
    if (code === 200) { var c = (j.candidates || [])[0], t = c && c.content && (c.content.parts || []).map(function (p) { return p.text || ''; }).join(''); if (t) return t; lastErr = 'no text'; break; }
    lastErr = (j.error && j.error.message) || ('HTTP ' + code);
    var busy = code === 429 || code >= 500 || /demand|overload|unavailable|try again/i.test(lastErr);
    if (!busy) break;
    if (at === 0) Utilities.sleep(2000);
  }
  throw new Error(lastErr);
}
function claudeText_(key, sys, user, model) {
  var res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' }, payload: JSON.stringify({ model: model || 'claude-sonnet-5-5', max_tokens: 1400, system: sys, messages: [{ role: 'user', content: user }] }) });
  if (res.getResponseCode() !== 200) throw new Error('HTTP ' + res.getResponseCode());
  return ((JSON.parse(res.getContentText()).content || [])[0] || {}).text || '';
}
