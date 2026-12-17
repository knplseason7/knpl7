/**
 * KNPL-7 Player Profile API (Google Apps Script web app).
 *
 * What it does
 *  - Reads the data you ALREADY have in the "KNPL-7 Player Registration - 1st Phase" sheet (names, teams, WhatsApp, photo, CricHeroes IDs,
 *    CricHeroes bat/bowl type, jersey details) so the page can show it and ask the player only to CONFIRM.
 *  - Stores what is new (year of birth, main profession, role, emergency contact, consent) and each confirmation in ONE new tab: "Player Profile".
 *  - Jersey changes are written to the existing "Jersey Details" tab in the same columns the Team Desk uses (Updated By = "Player Profile").
 *  - A new photo is saved to the Drive folder "KNPL-7 Profile Photos" and REPLACES the old one in Registrations (Photo, Photo File ID) and Player Stats (Photo Link); the old file is moved to the Drive trash (recoverable for 30 days).
 *
 * Players log in with: name + last 4 digits of the WhatsApp number they registered with (5 wrong tries lock that player for 15 minutes).
 * Nothing sensitive is sent before login. After login the emergency number is only ever shown masked.
 *
 * Going live: see ../README.md
 */
var CFG = {
  SHEET_ID: '1yLTJPg-2sh2xjuF8jVH6imyHxF99tVRmd8RvdStvZpw',          // overridden by Script property SHEET_ID
  TAB: {reg: 'Registrations', squad: 'Team Squads', jersey: 'Jersey Details', stats: 'Player Stats', profile: 'Player Profile', log: 'Profile Log', summary: 'Profile Summary'},
  JERSEY_LAST: '2026-12-25T23:59:00+05:30',                           // overridden by Script property JERSEY_LAST
  SIZES: ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL'],
  YOB_MIN: 1955, YOB_MAX: 2012,
  PHOTO_FOLDER: 'KNPL-7 Profile Photos',
  MAX_PHOTO_B64: 260000,   // about 190 KB as a file; the page sends a 600x600 JPEG of roughly 40-90 KB, so Drive space stays small
  TRASH_OLD_PHOTO: true,   // true = when a player replaces a photo, move the OLD file to Drive trash (recoverable for 30 days) to free space
  MAX_TRIES: 5, LOCK_SECONDS: 900,
  PROFS: ['Student', 'IT / Software', 'Engineer', 'Doctor / Health', 'Teacher / Professor', 'Business / Self-employed', 'Government / PSU', 'Banking / Finance', 'CA / Lawyer / Consultant', 'Priest / Thantri / Pooja Rituals', 'Agriculture', 'Technician / Skilled work', 'Retired', 'Other'],
  ROLES: ['Opener', 'Middle order', 'Wicket-keeper', 'All-rounder', 'Bowler'],
  BATS: ['Right-hand', 'Left-hand'],
  BOWLS: ['Right-arm fast', 'Right-arm medium', 'Right-arm off-spin', 'Right-arm leg-spin', 'Left-arm fast', 'Left-arm medium', 'Left-arm orthodox', 'Does not bowl'],
  REQUIRED: ['photo', 'ch', 'jersey', 'about'],
  HOBBIES: ['Music', 'Travel', 'Reading', 'Cooking', 'Fitness / Gym', 'Movies', 'Photography', 'Gardening', 'Gaming', 'Temple / Spiritual', 'Trekking', 'Family time'],
  BLOODS: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'],
  ALLSTEPS: ['photo', 'ch', 'jersey', 'about', 'sub', 'game', 'likes', 'story', 'safety']
};
var PROFILE_HEAD = ['Reg ID', 'Player Name', 'Team', 'Year of Birth', 'Main Profession', 'Main Profession (Other)', 'Sub Profession', 'Sub Profession (Other)',
  'CricHeroes ID (KNPL-7)', 'CH Source', 'CH Confirmed On', 'Photo Status', 'New Photo File ID', 'Photo Confirmed On', 'Jersey Status', 'Jersey Confirmed On',
  'Playing Role', 'Batting Hand', 'Bowling Style', 'Emergency Contact', 'Emergency Mobile', 'Media Consent', 'Steps Done', 'Completed On', 'First Opened', 'Last Updated',
  'Birth Month', 'Hobbies', 'Blood Group', 'Favourite Cricketer', 'Life Mantra', 'Illam / House Name'];   // new columns are only ever added at the END

/* ---------------- web app entry ---------------- */
function doGet() { return ContentService.createTextOutput('KNPL-7 Player Profile API is running.'); }
function doPost(e) {
  var out;
  try {
    var b = JSON.parse((e && e.postData && e.postData.contents) || '{}'), fn = String(b.fn || ''), a = b.args || {};
    var map = {list: list_, open: open_, save: save_, teamStatus: teamStatus_, awardsExport: awardsExport_};
    if (!map[fn]) fail_('Unknown request.', 'അജ്ഞാത അഭ്യർത്ഥന.');
    out = {ok: true, result: map[fn](a)};
  } catch (err) {
    if (!err.user) { log_('ERROR', String(err && err.stack || err)); }
    out = {ok: false, error: err.user ? err.message : 'Something went wrong. Please try again.\nഎന്തോ പിഴവ് സംഭവിച്ചു. വീണ്ടും ശ്രമിക്കുക.'};
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function fail_(en, ml) { var e = new Error(en + '\n' + ml); e.user = true; throw e; }

/* ---------------- sheet helpers ---------------- */
function prop_(k, d) { var v = PropertiesService.getScriptProperties().getProperty(k); return v ? v : d; }
function ss_() { return SpreadsheetApp.openById(prop_('SHEET_ID', CFG.SHEET_ID)); }
function tab_(name) { var s = ss_().getSheetByName(name); if (!s) throw new Error('Tab not found: ' + name); return s; }
function read_(name) {                                    // {sheet, head, rows}: display values, so 0026 stays 0026
  var s = tab_(name), v = s.getDataRange().getDisplayValues();
  return {sheet: s, head: v[0].map(function (x) { return String(x).trim(); }), rows: v.slice(1)};
}
function col_(head, name, optional) {
  var n = String(name).toLowerCase(), i = -1;
  for (var k = 0; k < head.length; k++) { if (head[k].toLowerCase() === n) { i = k; break; } }
  if (i < 0 && !optional) throw new Error('Column not found: ' + name);
  return i;
}
function id4_(v) { var m = String(v == null ? '' : v).match(/(\d+)\s*$/); return m ? ('0000' + m[1]).slice(-4) : ''; }
function digits_(v) { return String(v == null ? '' : v).replace(/\D/g, ''); }
function teamKey_(t) { return String(t || '').toUpperCase().replace(/[^A-Z]/g, ''); }
function nowIst_() { return Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM yyyy, h:mm a'); }
function jerseyStamp_() { return Utilities.formatDate(new Date(), 'Asia/Kolkata', 'd MMM yyyy, h:mm a'); }
function log_(kind, msg) {
  try { var s = ss_().getSheetByName(CFG.TAB.log) || ss_().insertSheet(CFG.TAB.log); if (!s.getLastRow()) s.appendRow(['Time (IST)', 'Kind', 'Message']); s.appendRow([nowIst_(), kind, String(msg).slice(0, 900)]); } catch (e) {}
}

/* the squads (224 players): Team Squads gives team + name, Registrations gives everything else */
function squad_() {
  var sq = read_(CFG.TAB.squad), cT = col_(sq.head, 'Team'), cI = col_(sq.head, 'Reg ID'), cN = col_(sq.head, 'Player Name'), out = [];
  sq.rows.forEach(function (r) { var id = id4_(r[cI]); if (id && String(r[cT]).trim()) out.push({id: id, team: String(r[cT]).trim(), name: String(r[cN]).trim()}); });
  return out;
}
function profileTab_() {
  var s = ss_().getSheetByName(CFG.TAB.profile);
  if (!s) { s = ss_().insertSheet(CFG.TAB.profile); s.getRange(1, 1, 1, PROFILE_HEAD.length).setValues([PROFILE_HEAD]).setFontWeight('bold').setBackground('#0b1b3a').setFontColor('#ffffff'); s.setFrozenRows(1); s.getRange(1, 1, 1000, 1).setNumberFormat('@'); }
  var have = s.getLastColumn(); if (have < PROFILE_HEAD.length) { s.getRange(1, 1, 1, PROFILE_HEAD.length).setValues([PROFILE_HEAD]).setFontWeight('bold').setBackground('#0b1b3a').setFontColor('#ffffff'); }   // older sheet: add the new columns
  return s;
}
function profileRows_() {                                  // map id -> {row, vals}
  var s = profileTab_(), v = s.getLastRow() > 1 ? s.getRange(2, 1, s.getLastRow() - 1, PROFILE_HEAD.length).getDisplayValues() : [], m = {};
  v.forEach(function (r, i) { var id = id4_(r[0]); if (id) m[id] = {row: i + 2, vals: r}; });
  return {sheet: s, map: m};
}
function stepsOf_(vals) { var o = {}; String(vals ? vals[22] : '').split(',').forEach(function (k) { k = k.trim(); if (k) o[k] = true; });
  if (o.about && vals && !String(vals[26] || '').trim()) delete o.about;      // birth month was added later: ask older answers again
  return o; }
function isDone_(steps) { return CFG.REQUIRED.every(function (k) { return steps[k]; }); }

/* ---------------- list (no personal data: names, teams, done flag) ---------------- */
function list_() {
  var cache = CacheService.getScriptCache(), hit = cache.get('pf_list'); if (hit) return JSON.parse(hit);
  var pr = profileRows_().map, res = {players: squad_().map(function (p) { var r = pr[p.id]; return {id: p.id, name: p.name, team: p.team, done: !!(r && isDone_(stepsOf_(r.vals)))}; })};
  try { cache.put('pf_list', JSON.stringify(res), 60); } catch (e) {}
  return res;
}
function teamStatus_(a) {
  var k = teamKey_(a.team), all = list_().players.filter(function (p) { return teamKey_(p.team) === k; });
  return {team: all.length ? all[0].team : a.team, total: all.length, done: all.filter(function (p) { return p.done; }).length, players: all.map(function (p) { return {id: p.id, name: p.name, done: p.done}; }), jerseyDupes: jerseyDupes_(k)};
}
function jerseyDupes_(teamK) {                             // safety net: jersey numbers used twice in one team, whichever page (Player Card, team link, Team Desk) saved them
  try { var jd = read_(CFG.TAB.jersey), cT = col_(jd.head, 'Team'), cU = col_(jd.head, 'Number'), cN = col_(jd.head, 'Player Name'), by = {};
    jd.rows.forEach(function (r) { if (teamKey_(r[cT]) !== teamK) return; var n = String(r[cU]).trim(); if (n === '' || isNaN(Number(n))) return; (by[Number(n)] = by[Number(n)] || []).push(String(r[cN]).trim()); });
    return Object.keys(by).filter(function (n) { return by[n].length > 1; }).map(function (n) { return {num: Number(n), names: by[n]}; });
  } catch (e) { return []; }
}

/* ---------------- login ---------------- */
function auth_(id, last4) {
  id = id4_(id); last4 = digits_(last4);
  var cache = CacheService.getScriptCache(), fk = 'pf_try_' + id, tries = Number(cache.get(fk) || 0);
  if (tries >= CFG.MAX_TRIES) fail_('Too many wrong tries. Please try again after 15 minutes.', 'ഒരുപാട് തെറ്റായ ശ്രമങ്ങൾ. 15 മിനിറ്റിന് ശേഷം വീണ്ടും ശ്രമിക്കുക.');
  var sq = squad_().filter(function (p) { return p.id === id; })[0]; if (!sq) fail_('Player not found.', 'കളിക്കാരനെ കണ്ടില്ല.');
  var reg = read_(CFG.TAB.reg), cI = col_(reg.head, 'Reg ID'), cW = col_(reg.head, 'WhatsApp'), row = null, rowNo = 0;
  for (var i = 0; i < reg.rows.length; i++) { if (id4_(reg.rows[i][cI]) === id) { row = reg.rows[i]; rowNo = i + 2; break; } }
  if (!row) fail_('Player not found.', 'കളിക്കാരനെ കണ്ടില്ല.');
  var wa = digits_(row[cW]);
  if (last4.length !== 4 || wa.slice(-4) !== last4) { cache.put(fk, String(tries + 1), CFG.LOCK_SECONDS); fail_('These digits do not match. Please try again.', 'അക്കങ്ങൾ യോജിക്കുന്നില്ല. വീണ്ടും ശ്രമിക്കുക.'); }
  cache.remove(fk);
  return {id: id, sq: sq, reg: reg, row: row, rowNo: rowNo};
}

/* ---------------- open: everything the page needs for one player ---------------- */
function parseIds_(s) { var seen = {}, out = []; String(s || '').split(/[^0-9]+/).forEach(function (x) { if (x.length >= 4 && x.length <= 10 && !seen[x]) { seen[x] = 1; out.push(x); } }); return out; }
function photoData_(fileId) {
  if (!fileId) return null;
  var cache = CacheService.getScriptCache(), k = 'pf_ph_' + fileId, hit = cache.get(k); if (hit) return hit;
  try {
    var r = UrlFetchApp.fetch('https://drive.google.com/thumbnail?id=' + encodeURIComponent(fileId) + '&sz=w600', {headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken()}, muteHttpExceptions: true});
    if (r.getResponseCode() === 200 && /^image\//.test(r.getHeaders()['Content-Type'] || r.getHeaders()['content-type'] || '')) {
      var uri = 'data:image/jpeg;base64,' + Utilities.base64Encode(r.getBlob().getBytes()); if (uri.length < 95000) cache.put(k, uri, 21600); return uri;
    }
  } catch (e) {}
  return null;
}
function open_(a) {
  var au = auth_(a.id, a.last4), id = au.id, reg = au.reg, row = au.row, head = reg.head;
  var g = function (n) { var i = col_(head, n, true); return i < 0 ? '' : String(row[i]).trim(); };
  var ids = parseIds_(g('All CricHeroes IDs')), stats = null, rawBB = '';
  try { var st = read_(CFG.TAB.stats), cK = col_(st.head, 'KNPL ID'), cB = col_(st.head, 'BAT / BOWL TYPE (CricHeroes)', true), cU = col_(st.head, 'CricHeroes IDs Used', true);
    for (var i = 0; i < st.rows.length; i++) { if (id4_(st.rows[i][cK]) === id) { if (cB >= 0) rawBB = String(st.rows[i][cB]).trim(); if (cU >= 0) parseIds_(st.rows[i][cU]).forEach(function (x) { if (ids.indexOf(x) < 0) ids.push(x); }); break; } }
  } catch (e) {}
  var pr = profileRows_(), pv = pr.map[id] ? pr.map[id].vals : null, P = function (i) { return pv ? String(pv[i]).trim() : ''; }, steps = stepsOf_(pv);
  if (!pv) touch_(au, {});                                 // first time this player opens the page
  var photoId = g('Photo File ID') || P(12);
  var jr = jerseyOf_(au.sq.team, id), locked = new Date() > new Date(prop_('JERSEY_LAST', CFG.JERSEY_LAST));
  var ecm = P(20) ? '••••••' + P(20).slice(-4) : '';
  return {
    player: {id: id, name: au.sq.name, team: au.sq.team, district: g('District'), illam: g('Illam / House Name')},
    photo: {id: photoId, data: photoData_(photoId)},
    ch: {ids: ids, chosen: P(8)},
    sizes: CFG.SIZES,
    jersey: {filled: !!jr.mine, locked: locked, size: jr.mine ? jr.mine.size : '', sleeve: jr.mine ? jr.mine.sleeve : '', name: jr.mine ? jr.mine.name : '', num: jr.mine ? jr.mine.num : '', taken: jr.taken},
    about: {yob: P(3) ? Number(P(3)) : '', month: P(26) ? Number(P(26)) : '', prof: P(4), profOther: P(5), sub: P(6), subOther: P(7)},
    likes: {hobbies: P(27) ? P(27).split(' | ') : [], blood: P(28)},
    story: {house: P(31) || g('Illam / House Name'), cricketer: P(29), mantra: P(30)},
    game: {role: P(16), bat: P(17), bowl: P(18), cricheroes: rawBB},
    safety: {cname: P(19), cphone: ecm, consent: P(21) === 'YES'},
    done: steps
  };
}
function jerseyOf_(team, id) {
  var jd = read_(CFG.TAB.jersey), cT = col_(jd.head, 'Team'), cI = col_(jd.head, 'Reg ID'), cS = col_(jd.head, 'Size'), cL = col_(jd.head, 'Sleeve'), cN = col_(jd.head, 'Name to Print'), cU = col_(jd.head, 'Number'), mine = null, taken = [];
  jd.rows.forEach(function (r) {
    if (teamKey_(r[cT]) !== teamKey_(team)) return; var n = String(r[cU]).trim();
    if (id4_(r[cI]) === id) mine = {size: String(r[cS]).trim(), sleeve: String(r[cL]).trim(), name: String(r[cN]).trim(), num: n === '' ? '' : Number(n)}; else if (n !== '' && !isNaN(Number(n))) taken.push(Number(n));
  });
  if (mine && (!mine.size || !mine.sleeve || !mine.name || mine.num === '')) mine = null;
  return {mine: mine, taken: taken};
}

/* ---------------- save ---------------- */
function touch_(au, vals) { return upsert_(au, vals, null); }
function upsert_(au, vals, step) {                          // vals: {columnName: value}. Returns steps map.
  var pr = profileRows_(), s = pr.sheet, ex = pr.map[au.id], row = ex ? ex.row : s.getLastRow() + 1, cur = ex ? ex.vals.slice() : [];
  while (cur.length < PROFILE_HEAD.length) cur.push('');
  if (!ex) { cur[0] = au.id; cur[1] = au.sq.name; cur[2] = au.sq.team; cur[24] = nowIst_(); }
  Object.keys(vals).forEach(function (k) { var i = PROFILE_HEAD.indexOf(k); if (i >= 0) cur[i] = vals[k]; });
  var steps = stepsOf_(cur); if (step) steps[step] = true; cur[22] = CFG.ALLSTEPS.filter(function (k) { return steps[k]; }).join(',');
  if (!cur[23] && isDone_(steps)) cur[23] = nowIst_();
  cur[25] = nowIst_();
  s.getRange(row, 1, 1, 1).setNumberFormat('@'); s.getRange(row, 1, 1, PROFILE_HEAD.length).setValues([cur]);
  CacheService.getScriptCache().remove('pf_list');
  return steps;
}
function save_(a) {
  var au = auth_(a.id, a.last4), step = String(a.step || ''), d = a.data || {}, lock = LockService.getScriptLock();
  if (CFG.ALLSTEPS.indexOf(step) < 0) fail_('Unknown step.', 'അജ്ഞാത ഘട്ടം.');
  lock.waitLock(25000);
  try {
    var t = nowIst_(), v = {}, extra = {};
    if (step === 'photo') {
      if (d.action === 'new') {
        var b64 = String(d.data || ''); if (b64.length < 1000 || b64.length > CFG.MAX_PHOTO_B64 || b64.indexOf('/9j/') !== 0) fail_('The photo is too small or too large. Please choose another.', 'ഫോട്ടോ വളരെ ചെറുതോ വലുതോ ആണ്. മറ്റൊന്ന് തിരഞ്ഞെടുക്കുക.');
        var blob = Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', 'KNPL7-' + au.id + '-' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMdd-HHmmss') + '.jpg');
        var fs = DriveApp.getFoldersByName(CFG.PHOTO_FOLDER), folder = fs.hasNext() ? fs.next() : DriveApp.createFolder(CFG.PHOTO_FOLDER);
        var f = folder.createFile(blob), oldId = String(au.row[col_(au.reg.head, 'Photo File ID', true)] || '').trim();
        f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);                 // same visibility the registration photos have
        replacePhoto_(au, f);
        if (CFG.TRASH_OLD_PHOTO && oldId) { try { DriveApp.getFileById(oldId).setTrashed(true); } catch (e) {} }
                                                                           // the new photo now REPLACES the old one in Registrations and Player Stats
        v['New Photo File ID'] = f.getId(); v['Photo Status'] = 'Replaced by player' + (oldId ? ' (old file kept in Drive: ' + oldId + ')' : '');
      } else { v['Photo Status'] = 'Confirmed'; }
      v['Photo Confirmed On'] = t;
    } else if (step === 'ch') {
      var cid = digits_(d.id); if (!/^\d{4,10}$/.test(cid)) fail_('Enter 4 to 10 digits.', '4 മുതൽ 10 വരെ അക്കം നൽകുക.');
      var found = parseIds_(au.row[col_(au.reg.head, 'All CricHeroes IDs', true)]);
      v['CricHeroes ID (KNPL-7)'] = cid; v['CH Source'] = found.indexOf(cid) >= 0 ? 'Confirmed (from registration)' : 'Entered by player'; v['CH Confirmed On'] = t;
    } else if (step === 'jersey') {
      var jr = jerseyOf_(au.sq.team, au.id), locked = new Date() > new Date(prop_('JERSEY_LAST', CFG.JERSEY_LAST));
      if (d.confirm) { if (!jr.mine) fail_('Please enter your jersey details first.', 'ആദ്യം ജഴ്സി വിവരങ്ങൾ നൽകുക.'); v['Jersey Status'] = 'Confirmed'; v['Jersey Confirmed On'] = t; }
      else {
        if (locked) fail_('Jersey details are closed now. Please call Ivish Kumar: +91 98466 54562.', 'ജഴ്സി വിവരങ്ങൾ ഇപ്പോൾ അടച്ചു. Ivish Kumar-നെ വിളിക്കുക: +91 98466 54562.');
        var nm = String(d.name || '').toUpperCase().replace(/\s+/g, ' ').trim(), num = Number(d.num);
        if (CFG.SIZES.indexOf(d.size) < 0 || (d.sleeve !== 'Half' && d.sleeve !== 'Full') || !/^[A-Z .\-']{1,12}$/.test(nm) || !(num >= 0 && num <= 99 && Math.floor(num) === num)) fail_('Please check the jersey size, sleeve, name and number.', 'ജഴ്സി സൈസ്, സ്ലീവ്, പേര്, നമ്പർ പരിശോധിക്കുക.');
        if (jr.taken.indexOf(num) >= 0) fail_('Number ' + num + ' is already taken in your team.', num + ' എന്ന നമ്പർ ടീമിൽ ഇതിനകം എടുത്തിട്ടുണ്ട്.');
        writeJersey_(au, d.size, d.sleeve, nm, num); v['Jersey Status'] = jr.mine ? 'Updated by player' : 'Filled by player'; v['Jersey Confirmed On'] = t; extra.jersey = {filled: true, size: d.size, sleeve: d.sleeve, name: nm, num: num};
      }
    } else if (step === 'about') {
      var y = Number(d.yob); if (!(y >= CFG.YOB_MIN && y <= CFG.YOB_MAX) || Math.floor(y) !== y) fail_('Choose your year of birth.', 'ജനന വർഷം തിരഞ്ഞെടുക്കുക.');
      if (CFG.PROFS.indexOf(d.prof) < 0) fail_('Choose your main profession.', 'പ്രധാന തൊഴിൽ തിരഞ്ഞെടുക്കുക.');
      var po = String(d.profOther || '').trim().slice(0, 40), so = String(d.subOther || '').trim().slice(0, 40), sub = String(d.sub || '');
      if (d.prof === 'Other' && !po) fail_('Type your work.', 'നിങ്ങളുടെ ജോലി എഴുതുക.'); if (sub && CFG.PROFS.indexOf(sub) < 0) sub = '';
      var mo = Number(d.month); if (!(mo >= 1 && mo <= 12) || Math.floor(mo) !== mo) fail_('Choose your birth month.', 'ജനന മാസം തിരഞ്ഞെടുക്കുക.');
      v['Year of Birth'] = y; v['Birth Month'] = mo; v['Main Profession'] = d.prof; v['Main Profession (Other)'] = d.prof === 'Other' ? po : '';
    } else if (step === 'sub') {
      var sb = String(d.sub || ''), sbo = String(d.subOther || '').trim().slice(0, 40); if (sb && CFG.PROFS.indexOf(sb) < 0) sb = '';
      if (sb === 'Other' && !sbo) fail_('Type your second work.', 'രണ്ടാമത്തെ ജോലി എഴുതുക.');
      v['Sub Profession'] = sb; v['Sub Profession (Other)'] = sb === 'Other' ? sbo : '';
    } else if (step === 'likes') {
      if (!d.skipped) { var hb = (Array.isArray(d.hobbies) ? d.hobbies : []).filter(function (h, i, A) { return CFG.HOBBIES.indexOf(h) >= 0 && A.indexOf(h) === i; }).slice(0, 3), bl = CFG.BLOODS.indexOf(d.blood) >= 0 ? d.blood : '';
        v['Hobbies'] = hb.join(' | '); v['Blood Group'] = bl; }
    } else if (step === 'story') {
      if (!d.skipped) { var cl = function (x, n) { return String(x || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); };
        v['Illam / House Name'] = cl(d.house, 50); v['Favourite Cricketer'] = cl(d.cricketer, 40); v['Life Mantra'] = cl(d.mantra, 90); }
    } else if (step === 'game') {
      if (!d.skipped) { if (CFG.ROLES.indexOf(d.role) < 0) fail_('Choose your main role.', 'പ്രധാന റോൾ തിരഞ്ഞെടുക്കുക.'); v['Playing Role'] = d.role; v['Batting Hand'] = CFG.BATS.indexOf(d.bat) >= 0 ? d.bat : ''; v['Bowling Style'] = CFG.BOWLS.indexOf(d.bowl) >= 0 ? d.bowl : ''; }
    } else if (step === 'safety') {
      if (!d.skipped) {
        v['Media Consent'] = d.consent ? 'YES' : 'NO';
        if (d.cname || d.cphone) { var ph = digits_(d.cphone).replace(/^(91|0)(?=\d{10}$)/, ''), cn = String(d.cname || '').trim().slice(0, 40); if (!cn || !/^[6-9]\d{9}$/.test(ph)) fail_('Enter the name and a 10-digit mobile number.', 'പേരും 10 അക്ക മൊബൈൽ നമ്പറും നൽകുക.'); v['Emergency Contact'] = cn; v['Emergency Mobile'] = ph; }
      }
    }
    upsert_(au, v, step);
    return extra.jersey ? {ok: true, jersey: extra.jersey} : {ok: true};
  } finally { lock.releaseLock(); }
}
function replacePhoto_(au, file) {
  var url = 'https://drive.google.com/file/d/' + file.getId() + '/view?usp=drivesdk';
  var h = au.reg.head, sh = au.reg.sheet, r = au.rowNo;                                         // Registrations row of this player
  var cp = col_(h, 'Photo', true), ci = col_(h, 'Photo File ID', true);
  if (cp >= 0) sh.getRange(r, cp + 1).setValue(url); if (ci >= 0) sh.getRange(r, ci + 1).setValue(file.getId());
  try { var st = read_(CFG.TAB.stats), cK = col_(st.head, 'KNPL ID'), cL = col_(st.head, 'Photo Link', true);
    if (cL >= 0) for (var i = 0; i < st.rows.length; i++) { if (id4_(st.rows[i][cK]) === au.id) { st.sheet.getRange(i + 2, cL + 1).setValue(url); break; } } } catch (e) {}
  CacheService.getScriptCache().remove('pf_ph_' + file.getId());
}
function writeJersey_(au, size, sleeve, name, num) {
  var jd = read_(CFG.TAB.jersey), s = jd.sheet, h = jd.head, cI = col_(h, 'Reg ID'), row = -1;
  for (var i = 0; i < jd.rows.length; i++) { if (id4_(jd.rows[i][cI]) === au.id) { row = i + 2; break; } }
  var vals = {'Team': au.sq.team, 'Reg ID': au.id, 'Player Name': au.sq.name, 'Size': size, 'Sleeve': sleeve, 'Name to Print': name, 'Number': num, 'Updated On (IST)': jerseyStamp_(), 'Updated By': 'Player Profile'};
  var cur = row > 0 ? s.getRange(row, 1, 1, h.length).getValues()[0] : h.map(function () { return ''; });
  Object.keys(vals).forEach(function (k) { var c = col_(h, k, true); if (c >= 0) cur[c] = vals[k]; });
  if (row < 0) row = s.getLastRow() + 1;
  s.getRange(row, cI + 1).setNumberFormat('@'); s.getRange(row, 1, 1, h.length).setValues([cur]);
}

/* ---------------- admin helpers (run from the Apps Script editor) ---------------- */
function setup() {                                         // run once: creates the Player Profile tab and the photo folder
  profileTab_(); var fs = DriveApp.getFoldersByName(CFG.PHOTO_FOLDER); if (!fs.hasNext()) DriveApp.createFolder(CFG.PHOTO_FOLDER);
  Logger.log('Ready. Sheet: ' + ss_().getUrl() + ' · Tab "' + CFG.TAB.profile + '" · Drive folder "' + CFG.PHOTO_FOLDER + '"');
}
function commentaryNotes() {                               // run from the editor: builds a "Commentary Notes" tab, one line per player, for the commentators
  var pr = profileRows_().map, sq = squad_(), reg = read_(CFG.TAB.reg || 'Registrations'), mon = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var out = [['Team', 'Player', 'Jersey', 'Illam / House', 'Born', 'Profession', 'Second work', 'Role', 'Bat', 'Bowl', 'Hobbies', 'Favourite cricketer', 'Life mantra']];
  sq.forEach(function (p) { var r = pr[p.id], v = r ? r.vals : []; var X = function (i) { return String(v[i] || '').trim(); }; var jr = jerseyOf_(p.team, p.id).mine;
    out.push([p.team, p.name, jr ? jr.num : '', X(31), (X(26) ? mon[Number(X(26))] + ' ' : '') + X(3), X(4) === 'Other' ? X(5) : X(4), X(6) === 'Other' ? X(7) : X(6), X(16), X(17), X(18), X(27), X(29), X(30)]); });
  var s = ss_().getSheetByName('Commentary Notes') || ss_().insertSheet('Commentary Notes'); s.clear(); s.getRange(1, 1, out.length, out[0].length).setValues(out); s.getRange(1, 1, 1, out[0].length).setFontWeight('bold'); s.setFrozenRows(1);
  Logger.log('Commentary Notes ready: ' + out.length + ' rows');
}
function rebuildSummary() {                                // per-team progress + who is pending, in the "Profile Summary" tab
  var all = list_().players, by = {}; all.forEach(function (p) { (by[p.team] = by[p.team] || []).push(p); });
  var rows = [['Team', 'Players', 'Done', 'Pending', 'Pending players']];
  Object.keys(by).sort().forEach(function (t) { var d = by[t].filter(function (p) { return p.done; }).length; rows.push([t, by[t].length, d, by[t].length - d, by[t].filter(function (p) { return !p.done; }).map(function (p) { return p.name; }).join(', ')]); });
  var s = ss_().getSheetByName(CFG.TAB.summary) || ss_().insertSheet(CFG.TAB.summary); s.clear(); s.getRange(1, 1, rows.length, 5).setValues(rows); s.getRange(1, 1, 1, 5).setFontWeight('bold'); s.setFrozenRows(1);
}


/* ---------------- TENVOX Award Engine export (server to server, needs the AWARDS_SECRET script property) ----------------
 * Gives the Award Engine, for every squad player: CricHeroes ID used in KNPL-7, year and month of birth, main and sub profession,
 * playing role, category, whether new to KNPL (no KNPL season in Player Stats > Check Details) and jersey number.
 * No phone numbers, emergency contacts or photos leave the sheet. Without the secret the call is refused. */
function awardsExport_(a) {
  var want = prop_('AWARDS_SECRET', '');
  if (!want || String(a.secret || '') !== want) fail_('Not allowed.', 'അനുമതിയില്ല.');
  var pf = profileRows_().map;
  var monthOf = function (v) {
    if (v instanceof Date) return v.getFullYear() < 1901 ? v.getDate() : v.getMonth() + 1;   // a month typed as 9 but shown as a date (9 Jan 1900)
    var t = String(v == null ? '' : v).trim(), m = t.match(/^(\d{1,2})$/); if (m) return +m[1];
    var d = t.match(/^(\d{1,2})\s+jan\s+1900/i); if (d) return +d[1];
    var names = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], i = names.indexOf(t.slice(0, 3).toLowerCase());
    return i >= 0 ? i + 1 : '';
  };
  var raw = {}; var ps = profileTab_(); if (ps.getLastRow() > 1) ps.getRange(2, 1, ps.getLastRow() - 1, PROFILE_HEAD.length).getValues().forEach(function (r) { var id = id4_(r[0]); if (id) raw[id] = r; });
  var stats = {}; try { var st = read_(CFG.TAB.stats), sI = col_(st.head, 'KNPL ID'), sC = col_(st.head, 'Check Details'), sU = col_(st.head, 'CricHeroes IDs Used', true);
    st.rows.forEach(function (r) { var id = id4_(r[sI]); if (id) stats[id] = {seasons: (String(r[sC]).match(/KNPL-\d+/gi) || []), ch: sU >= 0 ? parseIds_(r[sU]) : []}; }); } catch (e) {}
  var cat = {}; try { var ap = read_('Final Auction Pool (Frozen 22-11-2026)'), aI = col_(ap.head, 'Reg ID'), aC = col_(ap.head, 'Category');
    ap.rows.forEach(function (r) { var id = id4_(r[aI]); if (id) cat[id] = String(r[aC]).trim(); }); } catch (e) {}
  try { var dr = read_('Final Draft (Frozen 27-11-2026)'), dP = col_(dr.head, 'Drafted Players (name | category | SR | draft point | draft price)');
    dr.rows.forEach(function (r) { String(r[dP]).split('\n').forEach(function (l) { var m = l.match(/KNPL7-(\d{4})[^|]*\|\s*([^|]+)\|/); if (m && !cat[m[1]]) cat[m[1]] = m[2].trim(); }); }); } catch (e) {}
  var jer = {}; try { var jd = read_(CFG.TAB.jersey), jI = col_(jd.head, 'Reg ID'), jN = col_(jd.head, 'Number');
    jd.rows.forEach(function (r) { var id = id4_(r[jI]); if (id && String(r[jN]).trim()) jer[id] = String(r[jN]).trim(); }); } catch (e) {}
  var out = squad_().map(function (p) {
    var v = (pf[p.id] || {}).vals || [], r = raw[p.id] || [], st = stats[p.id] || {seasons: [], ch: []};
    var main = String(v[4] || ''), mainO = String(v[5] || ''), sub = String(v[6] || ''), subO = String(v[7] || '');
    return {reg: p.id, name: p.name, team: p.team, ch: String(v[8] || '').trim() || (st.ch[0] || ''), chAll: st.ch,
      yob: +v[3] || '', month: monthOf(r[26] !== undefined ? r[26] : v[26]),
      prof: main === 'Other' ? (mainO || 'Other') : main, sub: sub === 'Other' ? (subO || 'Other') : sub,
      role: String(v[16] || ''), cat: cat[p.id] || '', newKnpl: st.seasons.length === 0, knplSeasons: st.seasons.join(', '), jersey: jer[p.id] || ''};
  });
  return {players: out, at: nowIst_()};
}
