/**
 * KNPL-7 Broadcaster Questionnaire - backend (Google Apps Script web app)
 *
 * Standalone project. On first run it creates its own Google Sheet ("KNPL-7 Broadcaster Submissions")
 * and a Drive folder for uploaded files, and remembers them in Script Properties.
 *
 * SETUP (once):
 *   1. Run setup() from the editor and approve the permissions.
 *   2. Project Settings > Script properties > add BQ_ADMIN_CODE = a private code of your choice
 *      (used by the committee comparison page; never put it in the web pages).
 *   3. Deploy > New deployment > Web app > Execute as: Me, Who has access: Anyone. Copy the /exec URL
 *      into broadcaster/config.js (API_URL).
 *
 * Public:  POST {bq:'submit', ...}   (broadcasters)            GET ?ping=1
 * Admin:   POST {bq:'list'|'review'|'award', code:'...'}       (committee page; needs BQ_ADMIN_CODE)
 */
var VERSION = '1.0';
var NOTIFY = 'knplone@gmail.com';          // KNPL gets a mail for each submission
var MATCHES = 47;
var MAX_FILES = 10, MAX_FILE_B64 = 6 * 1024 * 1024, MAX_TOTAL_B64 = 15 * 1024 * 1024, MAX_JSON = 120000, PER_EMAIL_PER_DAY = 6;
var SUB_HEAD = ['Ref', 'Submitted', 'Sid', 'Company', 'Contact', 'Mobile', 'Email', 'Channel', 'Fee (excl GST)', 'Files folder', 'Files', 'Status', 'Answers JSON'];
var REV_HEAD = ['Time', 'Reviewer', 'Ref', 'Quality', 'Reliability', 'Reach', 'Commercial', 'Weighted', 'Flags', 'Notes'];
var AWD_HEAD = ['Time', 'Ref', 'Company', 'By', 'Note'];

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function props_() { return PropertiesService.getScriptProperties(); }
function setup() {
  var s = ss_(); sub_(); rev_(); awd_(); folder_();
  Logger.log('Sheet: ' + s.getUrl());
  Logger.log('Now add the script property BQ_ADMIN_CODE (Project settings > Script properties), then deploy as a web app.');
}
function ss_() {
  var id = props_().getProperty('SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) { console.error('openById failed: ' + e); } }
  var s = SpreadsheetApp.create('KNPL-7 Broadcaster Submissions');
  props_().setProperty('SHEET_ID', s.getId());
  var first = s.getSheets()[0]; first.setName('Submissions'); head_(first, SUB_HEAD);
  return s;
}
function head_(t, head) { t.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold'); t.setFrozenRows(1); }
function tab_(name, head) { var s = ss_(), t = s.getSheetByName(name); if (!t) { t = s.insertSheet(name); head_(t, head); } return t; }
function sub_() { return tab_('Submissions', SUB_HEAD); }
function rev_() { return tab_('Reviews', REV_HEAD); }
function awd_() { return tab_('Award', AWD_HEAD); }
function folder_() {
  var id = props_().getProperty('FOLDER_ID'), f = null;
  if (id) { try { f = DriveApp.getFolderById(id); if (f.isTrashed()) f = null; } catch (e) { f = null; } }
  if (!f) { f = DriveApp.createFolder('KNPL-7 Broadcaster Files'); props_().setProperty('FOLDER_ID', f.getId()); }
  return f;
}
function safe_(v) { v = String(v == null ? '' : v); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function clip_(v, n) { v = String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''); return v.length > n ? v.slice(0, n) : v; }
function friendly_(err) {
  var m = String(err && err.message || err);
  if (/Lock timeout|another process/i.test(m)) return 'Many broadcasters are submitting right now. Please tap Submit once more in a few seconds.';
  if (/^!/.test(m)) return m.slice(1);
  console.error('bq error: ' + m + ' ' + (err && err.stack || ''));
  return 'Something went wrong on our side. Your answers are safe on your device. Please tap Submit once more in a minute. If it happens again, contact the KNPL team.';
}
function fail_(msg) { throw new Error('!' + msg); }   // message shown to the user as is

function doGet(e) {
  var p = (e && e.parameter) || {};
  return json_({ ok: true, v: VERSION, ready: !!props_().getProperty('SHEET_ID'), ping: !!p.ping });
}
function doPost(e) {
  var lock = null;
  try {
    var b;
    try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) { fail_('The request could not be read. Please refresh the page and try again.'); }
    var kind = b.bq;
    if (kind !== 'submit' && kind !== 'list' && kind !== 'review' && kind !== 'award') fail_('Unknown request.');
    if (kind !== 'submit') auth_(b.code);
    lock = LockService.getScriptLock(); lock.waitLock(25000);
    var out = kind === 'submit' ? submit_(b) : kind === 'list' ? list_() : kind === 'review' ? review_(b) : award_(b);
    return json_(out);
  } catch (err) {
    return json_({ ok: false, error: friendly_(err) });
  } finally { try { if (lock) lock.releaseLock(); } catch (z) {} }
}
function auth_(code) {
  var real = props_().getProperty('BQ_ADMIN_CODE');
  if (!real) fail_('The admin code has not been set up yet. Add BQ_ADMIN_CODE in the script properties.');
  if (String(code || '') !== String(real)) { Utilities.sleep(1200); fail_('That access code is not correct.'); }
}

function submit_(b) {
  if (b.hp) return { ok: true, ref: 'KNPL7-BRD-0000' };                    // honeypot: pretend success
  var a = b.answers || {}, files = b.files || [];
  var sj = JSON.stringify(a);
  if (sj.length > MAX_JSON) fail_('Your answers are too long to save. Please shorten the long text boxes and try again.');
  var need = [['co_name', 'company name'], ['ct_name', 'contact person'], ['ct_mobile', 'mobile number'], ['ct_email', 'email address'], ['ch_url', 'YouTube channel link'], ['fee', 'total fee'], ['sig', 'name of the person submitting']];
  var miss = []; need.forEach(function (n) { if (!String(a[n[0]] == null ? '' : a[n[0]]).trim()) miss.push(n[1]); });
  if (miss.length) fail_('Please fill in: ' + miss.join(', ') + '.');
  var email = String(a.ct_email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fail_('Please enter a valid email address.');
  var sid = clip_(b.sid, 40);
  if (!sid) fail_('The request could not be read. Please refresh the page and try again.');
  if (files.length > MAX_FILES) fail_('Please attach at most ' + MAX_FILES + ' files.');
  var total = 0;
  files.forEach(function (f) { var n = String(f.data || '').length; if (n > MAX_FILE_B64) fail_('A file is too large. Please send files below 4 MB each.'); total += n; });
  if (total > MAX_TOTAL_B64) fail_('The attached files are too large in total. Please send fewer or smaller files.');

  var t = sub_(), last = t.getLastRow(), rows = last > 1 ? t.getRange(2, 1, last - 1, SUB_HEAD.length).getValues() : [];
  var today = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd'), same = 0;
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][2]) === sid) return { ok: true, ref: rows[i][0], again: true };          // double tap / retry: same reference
    if (String(rows[i][6]).toLowerCase() === email && String(rows[i][1]).slice(0, 10) === today) same++;
  }
  if (same >= PER_EMAIL_PER_DAY) fail_('This email address has already submitted several times today. Please contact the KNPL team if you need to change something.');

  var seq = (parseInt(props_().getProperty('BQ_SEQ') || '0', 10) || 0) + 1; props_().setProperty('BQ_SEQ', String(seq));
  var ref = 'KNPL7-BRD-' + ('0000' + seq).slice(-4);
  var saved = [], folderUrl = '', note = '';
  if (files.length) {
    try {
      var fld = folder_().createFolder(ref + ' ' + clip_(a.co_name, 40).replace(/[\\\/:*?"<>|]/g, ' '));
      folderUrl = fld.getUrl();
      files.forEach(function (f) {
        try {
          var nm = ref + '-' + clip_(f.group, 12) + '-' + clip_(f.name, 60).replace(/[\\\/:*?"<>|]/g, '_');
          var file = fld.createFile(Utilities.newBlob(Utilities.base64Decode(f.data), clip_(f.mime, 60) || 'application/octet-stream', nm));
          saved.push(nm + ' ' + file.getUrl());
        } catch (e1) { console.error('file save failed: ' + e1); note = 'SOME FILES FAILED - ask the broadcaster to resend'; }
      });
    } catch (e2) { console.error('folder failed: ' + e2); note = 'UPLOAD FAILED - ask the broadcaster to resend files'; }
  }
  a.__ref = ref; a.__folder = folderUrl; a.__files_saved = saved.length;
  var row = [ref, Utilities.formatDate(new Date(), 'Asia/Kolkata', "yyyy-MM-dd'T'HH:mm:ss"), sid, safe_(clip_(a.co_name, 120)), safe_(clip_(a.ct_name, 80)), safe_(clip_(a.ct_mobile, 20)), safe_(email), safe_(clip_(a.ch_url, 200)),
    Number(String(a.fee).replace(/,/g, '')) || 0, folderUrl, (saved.join('\n') + (note ? '\n' + note : '')).trim(), 'Received', JSON.stringify(a)];
  t.getRange(last + 1, 1, 1, row.length).setValues([row]);
  SpreadsheetApp.flush && SpreadsheetApp.flush();
  mails_(ref, a, email, folderUrl);
  return { ok: true, ref: ref };
}
function mails_(ref, a, email, folderUrl) {
  try {
    MailApp.sendEmail({ to: email, replyTo: NOTIFY, name: 'KNPL-7 Broadcast Desk', subject: 'KNPL-7 broadcaster questionnaire received - ' + ref,
      body: 'Dear ' + clip_(a.ct_name, 60) + ',\n\nThank you for submitting the KNPL-7 live broadcast questionnaire for ' + clip_(a.co_name, 80) + '.\n\nYour reference number is ' + ref + '. Please keep it for any follow-up.\n\n' +
        'What happens next:\n- The KNPL Core Committee reviews all submissions on quality, reliability, reach and commercial terms.\n- We may watch the streams you linked and call your references.\n- Shortlisted broadcasters are invited for a call and a test stream.\n\n' +
        'With regards,\nKerala Namboodiris Premier League' });
  } catch (e) { console.error('vendor mail failed: ' + e); }
  try {
    MailApp.sendEmail({ to: NOTIFY, name: 'KNPL-7 Broadcast Desk', subject: 'New broadcaster submission ' + ref + ' - ' + clip_(a.co_name, 60),
      body: ref + ' from ' + clip_(a.co_name, 80) + '\nContact: ' + clip_(a.ct_name, 60) + ', ' + clip_(a.ct_mobile, 20) + ', ' + clip_(a.ct_email, 80) + '\nChannel: ' + clip_(a.ch_url, 200) + '\nFiles: ' + (folderUrl || 'none') + '\n\nOpen the committee comparison page to review.' });
  } catch (e) { console.error('notify mail failed: ' + e); }
}

function list_() {
  var t = sub_(), last = t.getLastRow(), rows = last > 1 ? t.getRange(2, 1, last - 1, SUB_HEAD.length).getValues() : [], subs = [];
  rows.forEach(function (r) { var a = {}; try { a = JSON.parse(r[12] || '{}'); } catch (e) {} subs.push({ ref: r[0], at: String(r[1]), company: r[3], email: String(r[6]).toLowerCase(), folder: r[9], status: r[11], answers: a }); });
  var rt = rev_(), rl = rt.getLastRow(), rr = rl > 1 ? rt.getRange(2, 1, rl - 1, REV_HEAD.length).getValues() : [];
  var reviews = rr.map(function (r) { var fl = []; try { fl = JSON.parse(r[8] || '[]'); } catch (e) {} return { at: String(r[0]), reviewer: r[1], ref: r[2], quality: Number(r[3]), reliability: Number(r[4]), reach: Number(r[5]), commercial: Number(r[6]), weighted: Number(r[7]), flags: fl, notes: r[9] }; });
  var at = awd_(), al = at.getLastRow(), award = null;
  if (al > 1) { var r = at.getRange(al, 1, 1, AWD_HEAD.length).getValues()[0]; award = { at: String(r[0]), ref: r[1], company: r[2], by: r[3], note: r[4] }; }
  return { ok: true, v: VERSION, subs: subs, reviews: reviews, award: award, sheet: ss_().getUrl() };
}
function review_(b) {
  var who = clip_(b.reviewer, 60).trim(); if (!who) fail_('Please enter the reviewer name.');
  var ref = clip_(b.ref, 30); if (!/^KNPL7-BRD-\d{4}$/.test(ref)) fail_('Unknown submission.');
  var s = b.scores || {}, n = function (k) { var v = Number(s[k]); return isFinite(v) ? Math.max(0, Math.min(5, Math.round(v * 10) / 10)) : 0; };
  var w = Number(b.weighted); w = isFinite(w) ? Math.max(0, Math.min(5, w)) : 0;
  var row = [Utilities.formatDate(new Date(), 'Asia/Kolkata', "yyyy-MM-dd'T'HH:mm:ss"), safe_(who), ref, n('quality'), n('reliability'), n('reach'), n('commercial'), w, JSON.stringify((b.flags || []).slice(0, 12).map(function (x) { return clip_(x, 120); })), safe_(clip_(b.notes, 1500))];
  var t = rev_(); t.getRange(t.getLastRow() + 1, 1, 1, row.length).setValues([row]);
  return { ok: true };
}
function award_(b) {
  var who = clip_(b.by, 60).trim(); if (!who) fail_('Please enter your name before awarding.');
  var ref = clip_(b.ref, 30); if (!/^KNPL7-BRD-\d{4}$/.test(ref)) fail_('Unknown submission.');
  var t = sub_(), last = t.getLastRow(), rows = last > 1 ? t.getRange(2, 1, last - 1, SUB_HEAD.length).getValues() : [], co = '';
  rows.forEach(function (r) { if (r[0] === ref) co = r[3]; });
  if (!co) fail_('Submission not found.');
  var row = [Utilities.formatDate(new Date(), 'Asia/Kolkata', "yyyy-MM-dd'T'HH:mm:ss"), ref, safe_(co), safe_(who), safe_(clip_(b.note, 1500))];
  var a = awd_(); a.getRange(a.getLastRow() + 1, 1, 1, row.length).setValues([row]);
  return { ok: true };
}
