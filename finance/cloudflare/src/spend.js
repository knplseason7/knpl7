/* KNPL-7 Spending Ledger – a person who paid for something on KNPL's behalf registers it here at once (no login: name + mobile).
 * The committee sees every entry in the Finance Desk "Spending" tab and later turns selected entries into an expense token.
 * One Durable Object (SQLite key/value). Files (payment receipt, supplier bill / quote, WhatsApp screenshots, handwritten bills) are saved in the
 * Finance Desk's Google Drive folder through the same bridge the Finance Desk uses. Nothing is ever deleted: a wrong entry is marked VOID. */
import { DurableObject } from 'cloudflare:workers';

const MODES = { UPI: 'UPI / GPay / PhonePe', BANK: 'Bank transfer', CARD: 'Card', CASH: 'Cash' };
const STATUS = { REGISTERED: 'Registered', QUERY: 'More details needed', READY: 'Ready for expense token', TOKEN_RAISED: 'Expense token raised', CLOSED: 'Closed', VOID: 'Cancelled by the person' };
const ADMIN_STATUS = { REGISTERED: 1, QUERY: 1, READY: 1, TOKEN_RAISED: 1, CLOSED: 1 };
const KINDS = { receipt: 8, bill: 8, other: 6 };
const CATS = { AUCTION: 'Auction', TOURNAMENT: 'Tournament', OTHER: 'Other' };
const MAX_FILES = 16;
const MAX_B64 = 8 * 1024 * 1024;       // ~6 MB file (the page shrinks photos to a few hundred KB first)
const MAX_AMOUNT = 5000000;
const DAY_LIMIT = 40;                  // entries per mobile per day
const SESSION_MS = 60 * 86400000;

function err(msg, code) { const e = new Error(msg); e.user = true; if (code) e.code = code; return e; }
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f<>]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n || 80);
const pad = (n, w) => String(n).padStart(w, '0');
const r2 = (x) => Math.round((Number(x) || 0) * 100) / 100;
const mobile10 = (s) => { const d = String(s || '').replace(/\D/g, ''); return d.length > 10 ? d.slice(-10) : d; };
const istNow = (t) => new Date((t || Date.now()) + 5.5 * 3600e3).toISOString();
const todayIST = () => istNow().slice(0, 10);
const validDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(Date.parse(s + 'T00:00:00Z')).toISOString().slice(0, 10) === s;
const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w.length > 1);
const niceName = (s) => clean(s, 60).toLowerCase().replace(/(^|[\s.(-])([a-z])/g, (a, b, c) => b + c.toUpperCase());
function hex(n) { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a).map((b) => b.toString(16).padStart(2, '0')).join(''); }

export class SpendDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS g (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
  }
  get(k, d) { const r = this.sql.exec('SELECT v FROM g WHERE k = ?', k).toArray()[0]; return r ? JSON.parse(r.v) : d; }
  put(k, v) { this.cache = null; this.sql.exec('INSERT OR REPLACE INTO g (k, v) VALUES (?, ?)', k, JSON.stringify(v)); }
  del(k) { this.sql.exec('DELETE FROM g WHERE k = ?', k); }
  entry(id) { return this.get('e:' + id, null); }
  allEntries() { if (!this.cache) this.cache = this.sql.exec("SELECT v FROM g WHERE k LIKE 'e:%'").toArray().map((r) => JSON.parse(r.v)).sort((a, b) => b.no - a.no); return this.cache; }   // parsed once, dropped on every write (callers must not mutate)
  mine(m) { return this.allEntries().filter((e) => e.by.mobile === m); }

  /* ------------------------------------------------------------ entry point.  who = the verified Finance Desk session (admin calls only) */
  async run(b, who, heads) {
    try { return { ok: true, result: await this.call(b || {}, who || null, heads || []) }; }
    catch (e) {
      if (!e.user) console.error('spend', b && b.fn, e && e.stack ? e.stack : e);
      return { ok: false, error: e.user ? e.message : 'Something went wrong. Your entry may not have been saved – please check "My entries" and try again.', code: e.code || '' };
    }
  }
  async call(b, who, heads) {
    const fn = String(b.fn || '');
    if (fn === 'info') return this.info(heads);
    if (fn === 'login') return this.login(b, heads);
    if (/^a[A-Z]/.test(fn)) {
      if (!who || !who.spendView) throw err('Sign in to the Finance Desk with a profile that can see spending.', 'SESSION');
      if (fn === 'aList') return this.aList();
      if (!who.spendEdit) throw err('Your profile can view the Spending Ledger but cannot change it.');
      if (fn === 'aUpdate') return this.aUpdate(b, who, heads);
      if (fn === 'aLink') return this.aLink(b, who, heads);
      if (fn === 'aDelete') return this.aDelete(b, who);
      throw err('Bad request.');
    }
    const me = this.who(b.token);
    if (fn === 'me') return this.view(me, heads);
    if (fn === 'add') return await this.add(me, b, heads);
    if (fn === 'update') return await this.update(me, b, heads);
    if (fn === 'void') return this.voidIt(me, b);
    if (fn === 'ticket') return await this.ticket(me, b);
    if (fn === 'attach') return await this.attach(me, b);
    throw err('Bad request.');
  }

  /* ------------------------------------------------------------ people (name + mobile) */
  info(heads) { return { heads: heads, modes: MODES, today: todayIST(), kinds: KINDS }; }
  login(b, heads) {
    const name = niceName(b.name), mob = mobile10(b.mobile);
    if (normName(name).length < 1 || name.length < 2) throw err('Please type your name.');
    if (!/^[6-9]\d{9}$/.test(mob)) throw err('Please type your 10-digit mobile number.');
    const fails = this.get('lf:' + mob, { n: 0, t: 0 });
    if (fails.n >= 8 && Date.now() - fails.t < 15 * 60000) throw err('Too many tries with this number. Please wait 15 minutes.');
    const p = this.get('p:' + mob, null);
    if (p) {                                                                   // same number: the name must match the first time's name (at least one word)
      const a = normName(p.name), c = normName(name);
      const ok = c.some((w) => a.indexOf(w) >= 0) || a.join('') === c.join('');
      if (!ok) { this.put('lf:' + mob, { n: (Date.now() - fails.t < 15 * 60000 ? fails.n : 0) + 1, t: Date.now() }); throw err('This number is already used with the name "' + p.name.split(' ')[0] + '…". Please type your name the same way.'); }
      if (fails.n) this.del('lf:' + mob);
      if (p.names.indexOf(name) < 0) { p.names.push(name); p.names = p.names.slice(-5); }
      p.last = istNow(); this.put('p:' + mob, p);
    } else this.put('p:' + mob, { name, names: [name], first: istNow(), last: istNow() });
    const token = hex(24);
    this.put('t:' + token, { m: mob, n: p ? p.name : name, exp: Date.now() + SESSION_MS });
    return Object.assign({ token, name: p ? p.name : name, mobile: mob }, this.view({ mobile: mob, name: p ? p.name : name }, heads));
  }
  who(token) {
    const t = token ? this.get('t:' + String(token), null) : null;
    if (!t || t.exp < Date.now()) throw err('Please enter your name and mobile number again.', 'SESSION');
    return { mobile: t.m, name: t.n };
  }
  view(me, heads) {
    return { name: me.name, mobile: me.mobile, heads: heads, modes: MODES, today: todayIST(), entries: this.mine(me.mobile).map((e) => this.pub(e)) };
  }
  pub(e) { const o = JSON.parse(JSON.stringify(e)); delete o.adminNote; return o; }

  /* ------------------------------------------------------------ add / update */
  headOf(code, heads) {
    code = String(code || '').trim();
    if (code === 'UNKNOWN') return { code: 'UNKNOWN', name: 'Unknown (committee will assign)' };
    const h = heads.filter((x) => x.code === code)[0];
    if (!h) throw err('Please choose a head, or choose UNKNOWN.');
    return { code: h.code, name: h.name };
  }
  /* the simple step-by-step page (flow 2): category + remarks instead of a head, paid-by-me / payment-pending, payout or supplier details */
  readPayout(p) {
    p = p || {}; const kind = String(p.kind || '').toUpperCase();
    if (kind === 'GPAY') { const m = mobile10(p.value); if (!/^[6-9]\d{9}$/.test(m)) throw err('Please give the 10-digit GPay / PhonePe number where KNPL should send your money.'); return { kind, value: m, name: clean(p.name, 60) }; }
    if (kind === 'UPI') { const u = clean(p.value, 60).toLowerCase().replace(/\s/g, ''); if (!/^[a-z0-9._-]{2,}@[a-z0-9.-]{2,}$/.test(u)) throw err('That UPI ID does not look right. It looks like name@bank.'); return { kind, value: u, name: clean(p.name, 60) }; }
    if (kind === 'BANK') {
      const ac = String(p.value || '').replace(/\D/g, ''), ifsc = clean(p.ifsc, 11).toUpperCase().replace(/\s/g, '');
      if (ac.length < 6 || ac.length > 20) throw err('Please check the bank account number.');
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) throw err('Please check the IFSC code (11 letters/numbers, for example CNRB0007457).');
      if (clean(p.name, 60).length < 2) throw err('Please give the name on the bank account.');
      return { kind, value: ac, ifsc, name: clean(p.name, 60) };
    }
    throw err('Please tell us where KNPL should send your money (GPay number, UPI ID or bank account).');
  }
  readFields2(d) {
    const o = { flow: 2 };
    const date = clean(d.date, 10); if (!validDate(date)) throw err('Please check the date.');
    if (date > todayIST()) throw err('The date cannot be in the future.');
    if (date < new Date(Date.now() - 400 * 86400000).toISOString().slice(0, 10)) throw err('That date is too old.');
    o.date = date;
    const amount = r2(d.amount); if (!(amount > 0)) throw err('Please type the total amount.'); if (amount > MAX_AMOUNT) throw err('That amount looks too large. Please check it.');
    o.amount = amount;
    const cat = String(d.category || '').toUpperCase(); if (!CATS[cat]) throw err('Please choose Auction, Tournament or Other.');
    o.category = cat;
    o.remarks = clean(d.remarks, 120); if (o.remarks.length < 3) throw err('Please write what the expense was for, for example "Auction day food".');
    o.purpose = o.remarks; o.head = 'UNKNOWN'; o.headName = 'To be assigned by the committee'; o.informedBy = clean(d.informedBy, 60);
    const pb = String(d.paidBy || '').toUpperCase(); if (pb !== 'ME' && pb !== 'PENDING') throw err('Please choose "I paid" or "Payment pending".');
    o.paidBy = pb;
    if (pb === 'ME') {
      const mode = String(d.mode || '').toUpperCase(); if (!MODES[mode]) throw err('Please choose how you paid (UPI, bank, card or cash).');
      o.mode = mode; o.payout = this.readPayout(d.payout); o.supplier = null; o.paidTo = clean(d.paidTo, 80);
    } else {
      o.mode = 'PENDING'; o.payout = null;
      const sp = d.supplier || {}, ph = mobile10(sp.phone);
      if (ph && !/^[6-9]\d{9}$/.test(ph)) throw err('Please check the supplier phone number (10 digits).');
      o.supplier = { name: clean(sp.name, 80), phone: ph, upi: clean(sp.upi, 60).toLowerCase().replace(/\s/g, ''), bank: clean(sp.bank, 160) };
      o.paidTo = o.supplier.name;
    }
    o.note = clean(d.note, 300);
    const ba = d.billAmount === '' || d.billAmount == null ? null : r2(d.billAmount); o.billAmount = ba && ba > 0 && ba <= MAX_AMOUNT ? ba : null; o.billNo = clean(d.billNo, 40);
    o.docInfo = (Array.isArray(d.docInfo) ? d.docInfo : []).slice(0, 16).map((x) => ({ n: clean(x && x.n, 60), amount: r2(x && x.amount) || null, utr: clean(x && x.utr, 30), date: clean(x && x.date, 10) }));
    return o;
  }
  readFields(d, heads, old) {
    if (d.flow === 2) return this.readFields2(d);
    const o = {};
    const date = clean(d.date, 10); if (!validDate(date)) throw err('Please give the date you paid.');
    if (date > todayIST()) throw err('The date cannot be in the future.');
    if (date < new Date(Date.now() - 400 * 86400000).toISOString().slice(0, 10)) throw err('That date is too old.');
    o.date = date;
    const amount = r2(d.amount); if (!(amount > 0)) throw err('Please type the amount you paid.'); if (amount > MAX_AMOUNT) throw err('That amount looks too large. Please check it.');
    o.amount = amount;
    const mode = String(d.mode || '').toUpperCase(); if (!MODES[mode]) throw err('Please choose how you paid (UPI, bank, card or cash).');
    o.mode = mode;
    const h = this.headOf(d.head, heads); o.head = h.code; o.headName = h.name;
    o.paidTo = clean(d.paidTo, 80);
    o.note = clean(d.note, 300);
    o.informedBy = clean(d.informedBy, 60);
    o.purpose = clean(d.purpose, 300);
    if (h.code === 'UNKNOWN') {
      if (o.informedBy.length < 2) throw err('Please tell who asked you to pay.');
      if (o.purpose.length < 4) throw err('Please tell in a few words what the payment was for.');
    } else if (!o.purpose && !o.note) { o.purpose = ''; }
    const ba = d.billAmount === '' || d.billAmount == null ? null : r2(d.billAmount);
    if (ba != null && (ba < 0 || ba > MAX_AMOUNT)) throw err('Please check the bill amount.');
    o.billAmount = ba && ba > 0 ? ba : null;
    o.billNo = clean(d.billNo, 40);
    return o;
  }
  cleanFile(f, label) {
    if (!f || typeof f !== 'object' || !f.data) throw err('A file was empty. Please attach it again.');
    if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(f.mime || '')) throw err('Files must be photos (JPG, PNG, WEBP) or PDF.');
    if (String(f.data).length > MAX_B64) throw err('A file is larger than 6 MB. Please attach a smaller photo.');
    return { name: clean(f.name || 'upload', 80), mime: f.mime, data: String(f.data), key: clean(f.key, 40).replace(/[^\w-]/g, '') };
  }
  async saveFiles(e, files, by) {
    const failed = [];
    for (const kind of Object.keys(KINDS)) {
      const list = Array.isArray(files && files[kind]) ? files[kind] : [];
      for (const f of list) {
        const at = istNow();
        if (f.key && e.files.some((x) => x.key === f.key)) continue;          // a retried upload of a file that already arrived
        try {
          const url = await this.bridge('saveFile', [{ name: f.name, mime: f.mime, data: f.data }, 'Spend ' + e.id + ' ' + kind]);
          e.files.push({ k: kind, u: url, n: f.name, at, key: f.key || undefined });
        } catch (x) { failed.push(f.name); }
      }
    }
    return failed;
  }
  prepFiles(files, existingCount) {
    const out = {}; let n = existingCount || 0;
    for (const kind of Object.keys(KINDS)) {
      const list = Array.isArray(files && files[kind]) ? files[kind] : [];
      if (list.length > KINDS[kind]) throw err('Too many files in one box (maximum ' + KINDS[kind] + ').');
      out[kind] = list.map((f) => this.cleanFile(f, kind)); n += list.length;
    }
    if (n > MAX_FILES) throw err('Too many files on one entry (maximum ' + MAX_FILES + ').');
    return out;
  }
  async bridge(name, args) {
    if (!this.env.BRIDGE_URL || !this.env.BRIDGE_SECRET) throw err('File saving is not set up yet.');
    const r = await fetch(this.env.BRIDGE_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: 'bridge', args: [this.env.BRIDGE_SECRET, name, args] }), redirect: 'follow' });
    let j; try { j = await r.json(); } catch (e) { throw err('The file store sent an unexpected reply.'); }
    if (!j.ok) throw err(String(j.error || 'The file store request failed.'));
    return j.result;
  }
  hist(e, by, action, note) { e.history = e.history || []; e.history.push({ at: istNow(), by, action, note: note || '' }); }

  async add(me, b, heads) {
    const dayKey = 'dl:' + me.mobile + ':' + todayIST(), used = this.get(dayKey, 0);
    if (used >= DAY_LIMIT) throw err('That is a lot of entries for one day. Please try again tomorrow.');
    const cid = clean(b.cid, 40).replace(/[^\w-]/g, '');
    if (cid) { const same = this.mine(me.mobile).filter((x) => x.cid === cid)[0]; if (same) return { entry: this.pub(same), failedFiles: [] }; }   // the page re-sent the same submission (slow network)
    const f = this.readFields(b.entry || {}, heads);
    const files = this.prepFiles(b.files, 0);
    const nFiles = files.receipt.length + files.bill.length + files.other.length + Math.min(14, Math.max(0, Math.floor(Number(b.expect) || 0)));   // 'expect' = files the page will upload right after
    if (f.flow === 2) {
      if (f.paidBy === 'ME' && f.mode !== 'CASH' && !nFiles) throw err('Please upload the payment receipt (a screenshot of the payment). If you paid in cash, choose Cash.');
      if (f.paidBy === 'PENDING' && !nFiles && !f.supplier.name) throw err('Please upload the supplier quote / bill, or tell us who the supplier is.');
    } else if (f.mode !== 'CASH' && !files.receipt.length) throw err('Please attach the payment receipt (screenshot of the UPI / bank payment). If you paid in cash, choose Cash.');
    else if (f.mode === 'CASH' && !files.receipt.length && !files.bill.length && !files.other.length && !f.note && !f.purpose) throw err('For a cash payment please attach the bill, or write a short note about the payment.');
    const dup = this.findDup(Object.assign({ by_mobile: me.mobile }, f));                                              // blocked, not just warned: the same payment must not be claimed twice
    if (dup) return { duplicate: dup };
    const no = this.get('seq', 0) + 1; this.put('seq', no); this.put(dayKey, used + 1);
    const e = Object.assign({ id: 'SP-' + pad(no, 4), no, createdAt: istNow(), by: { name: me.name, mobile: me.mobile }, status: 'REGISTERED', files: [], history: [] }, cid ? { cid } : {}, f);
    this.hist(e, me.name, 'REGISTERED', '');
    this.put('e:' + e.id, e);                                                  // registered first: the entry is never lost even if a file fails to save
    const failed = await this.saveFiles(e, files, me.name);
    if (failed.length) this.hist(e, me.name, 'FILE_FAILED', failed.join(', '));
    this.put('e:' + e.id, e);
    return { entry: this.pub(e), failedFiles: failed };
  }

  findDup(f, selfId) {
    const utrs = ((f.docInfo || []).map((d) => String(d.utr || '').replace(/\W/g, '').toUpperCase()).filter((u) => u.length >= 8));
    for (const e of this.allEntries()) {
      if (e.status === 'VOID' || e.id === selfId) continue;
      if (utrs.length && (e.docInfo || []).some((d) => utrs.indexOf(String(d.utr || '').replace(/\W/g, '').toUpperCase()) >= 0))
        return { id: e.id, amount: e.amount, date: e.date, why: 'UTR' };                    // same bank reference, whoever entered it
      if (e.by.mobile === f.by_mobile && e.amount === f.amount && e.date === f.date && (e.remarks || '') === (f.remarks || '') && (e.paidBy || '') === (f.paidBy || ''))
        return { id: e.id, amount: e.amount, date: e.date, why: 'SAME' };
    }
    return null;
  }

  /* ---- direct upload: the phone sends the file straight to Google Drive with a short-lived signed ticket, then tells us where it landed */
  async hmac(text) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(this.env.BRIDGE_SECRET || '')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text)))].map((x) => x.toString(16).padStart(2, '0')).join('');
  }
  async ticket(me, b) {
    const e = this.entry(String(b.id || ''));
    if (!e || e.by.mobile !== me.mobile) throw err('That entry was not found under your number.');
    if (e.status === 'VOID' || e.status === 'TOKEN_RAISED' || e.status === 'CLOSED') throw err('This entry can no longer take files.');
    if (!this.env.BRIDGE_URL || !this.env.BRIDGE_SECRET) return { upload: '', tickets: {} };
    const keys = (Array.isArray(b.keys) ? b.keys : []).map((k) => clean(k, 40).replace(/[^\w-]/g, '')).filter(Boolean).slice(0, 14), out = {}, exp = Date.now() + 30 * 60 * 1000;
    for (const k of keys) { const t = [e.id, me.mobile, k, exp].join('|'); out[k] = { t, s: await this.hmac(t) }; }
    return { upload: this.env.BRIDGE_URL, tickets: out };
  }
  async attach(me, b) {
    const e = this.entry(String(b.id || ''));
    if (!e || e.by.mobile !== me.mobile) throw err('That entry was not found under your number.');
    if (e.status === 'VOID' || e.status === 'TOKEN_RAISED' || e.status === 'CLOSED') throw err('This entry can no longer take files.');
    const t = String(b.ticket || ''), url = String(b.url || ''), p = t.split('|'), kind = KINDS[b.kind] ? b.kind : 'bill';
    if (p.length !== 4 || p[0] !== e.id || p[1] !== me.mobile || !/^https:\/\/drive\.google\.com\//.test(url) || (await this.hmac('R|' + t + '|' + url)) !== String(b.rsig || '')) throw err('That upload could not be verified.');
    if (e.files.some((x) => x.key === p[2])) return { entry: this.pub(e) };
    if (e.files.length >= MAX_FILES) throw err('Too many files on one entry.');
    e.files.push({ k: kind, u: url, n: clean(b.name, 80) || 'upload', at: istNow(), key: p[2] });
    if (e.status === 'QUERY') { e.status = 'REGISTERED'; e.query = ''; }
    if (e.status === 'READY') e.status = 'REGISTERED';
    this.hist(e, me.name, 'UPDATED', 'file +1');
    this.put('e:' + e.id, e);
    return { entry: this.pub(e) };
  }

  async update(me, b, heads) {
    const e = this.entry(String(b.id || ''));
    if (!e || e.by.mobile !== me.mobile) throw err('That entry was not found under your number.');
    if (e.status === 'VOID') throw err('This entry was cancelled.');
    if (e.status === 'TOKEN_RAISED' || e.status === 'CLOSED') throw err('An expense token is already raised for this entry. Please contact the Finance team for changes.');
    const files = this.prepFiles(b.files, e.files.length);
    let changed = [], fieldsChanged = false;
    if (b.entry && (e.status === 'REGISTERED' || e.status === 'QUERY' || e.status === 'READY')) {
      const f = this.readFields(Object.assign({}, e, b.entry), heads);
      ['date', 'amount', 'mode', 'head', 'headName', 'paidTo', 'note', 'informedBy', 'purpose', 'billAmount', 'billNo', 'category', 'remarks', 'paidBy', 'payout', 'supplier', 'docInfo'].forEach((k) => { if (JSON.stringify(e[k]) !== JSON.stringify(f[k])) { changed.push(k); fieldsChanged = true; e[k] = f[k]; } });
    }
    const had = e.files.length;
    const failed = await this.saveFiles(e, files, me.name);
    if (e.files.length > had) changed.push('files +' + (e.files.length - had));
    if ((e.status === 'QUERY' && changed.length) || (e.status === 'READY' && fieldsChanged)) { e.status = 'REGISTERED'; e.query = ''; }   // anything changed goes back for a fresh look
    if (changed.length) this.hist(e, me.name, 'UPDATED', changed.join(', '));
    if (failed.length) this.hist(e, me.name, 'FILE_FAILED', failed.join(', '));
    this.put('e:' + e.id, e);
    return { entry: this.pub(e), failedFiles: failed };
  }
  voidIt(me, b) {
    const e = this.entry(String(b.id || ''));
    if (!e || e.by.mobile !== me.mobile) throw err('That entry was not found under your number.');
    if (e.status !== 'REGISTERED' && e.status !== 'QUERY') throw err('Only an entry that is still waiting can be cancelled. Please contact the Finance team.');
    const reason = clean(b.reason, 200); if (reason.length < 3) throw err('Please give a short reason (for example "entered twice").');
    e.status = 'VOID'; e.voidReason = reason; this.hist(e, me.name, 'VOID', reason); this.put('e:' + e.id, e);
    return { entry: this.pub(e) };
  }

  /* ------------------------------------------------------------ committee side (Finance Desk tab) */
  aList() {
    const entries = this.allEntries();
    const people = {};
    entries.filter((e) => e.status !== 'VOID').forEach((e) => { const p = people[e.by.mobile] || (people[e.by.mobile] = { name: e.by.name, mobile: e.by.mobile, n: 0, total: 0, open: 0, openTotal: 0 }); p.n++; p.total = r2(p.total + e.amount); if (e.status !== 'TOKEN_RAISED' && e.status !== 'CLOSED') { p.open++; p.openTotal = r2(p.openTotal + e.amount); } });
    return { entries, people: Object.keys(people).map((k) => people[k]).sort((a, b) => b.openTotal - a.openTotal), statuses: STATUS };
  }
  /* an expense token was raised for these entries: link them (and give an UNKNOWN head its real head) */
  aLink(b, who, heads) {
    const ids = (Array.isArray(b.ids) ? b.ids : []).map(String).slice(0, 60), ref = clean(b.tokenRef, 40);
    if (!ids.length || !ref) throw err('Nothing to link.');
    const h = b.head ? this.headOf(b.head, heads) : null, es = [];
    ids.forEach((id) => {
      const e = this.entry(id); if (!e) throw err('Entry ' + id + ' not found.');
      if (e.status === 'VOID') throw err(id + ' was cancelled by the person.');
      if (e.status === 'TOKEN_RAISED' || e.status === 'CLOSED') throw err(id + ' already has an expense token (' + (e.tokenRef || '') + ').');
      es.push(e);
    });
    es.forEach((e) => {
      const note = [];
      if (h && h.code !== 'UNKNOWN' && e.head === 'UNKNOWN') { e.head = h.code; e.headName = h.name; note.push('head → ' + h.name); }
      e.tokenRef = ref; e.status = 'TOKEN_RAISED'; note.push('token ' + ref);
      this.hist(e, who.name, 'TOKEN_RAISED', note.join(' · ')); this.put('e:' + e.id, e);
    });
    return { linked: es.length };
  }
  /* committee "delete": the entry disappears from the working lists but is kept (VOID) with the reason, as the audit trail */
  aDelete(b, who) {
    const e = this.entry(String(b.id || '')); if (!e) throw err('Entry not found.');
    if (e.status === 'TOKEN_RAISED' || e.status === 'CLOSED') throw err('An expense token is already raised for ' + e.id + '.');
    if (e.status === 'VOID') throw err(e.id + ' is already deleted.');
    const reason = clean(b.reason, 200); if (reason.length < 3) throw err('Give a short reason (for example "duplicate" or "not a KNPL expense").');
    e.status = 'VOID'; e.voidReason = reason; e.voidBy = who.name; this.hist(e, who.name, 'DELETED', reason); this.put('e:' + e.id, e);
    return { entry: e };
  }
  aUpdate(b, who, heads) {
    const e = this.entry(String(b.id || '')); if (!e) throw err('Entry not found.');
    const p = b.patch || {}, ch = [];
    const set = (k, v) => { if (JSON.stringify(e[k]) !== JSON.stringify(v)) { ch.push(k + ': ' + (e[k] == null || e[k] === '' ? '–' : e[k]) + ' → ' + v); e[k] = v; } };
    if (p.head != null) { const h = this.headOf(p.head, heads); set('head', h.code); set('headName', h.name); }
    if (p.amount != null) { const a = r2(p.amount); if (!(a > 0) || a > MAX_AMOUNT) throw err('Please check the amount.'); set('amount', a); }
    if (p.billAmount != null) { const a = p.billAmount === '' ? null : r2(p.billAmount); if (a != null && (a < 0 || a > MAX_AMOUNT)) throw err('Please check the bill amount.'); set('billAmount', a); }
    if (p.billNo != null) set('billNo', clean(p.billNo, 40));
    if (p.paidTo != null) set('paidTo', clean(p.paidTo, 80));
    if (p.informedBy != null) set('informedBy', clean(p.informedBy, 60));
    if (p.purpose != null) set('purpose', clean(p.purpose, 300));
    if (p.adminNote != null) set('adminNote', clean(p.adminNote, 400));
    if (p.query != null) set('query', clean(p.query, 300));
    if (p.tokenRef != null) set('tokenRef', clean(p.tokenRef, 40));
    if (p.status != null) {
      const s = String(p.status); if (!ADMIN_STATUS[s]) throw err('Unknown status.');
      if (e.status === 'VOID') throw err('The person cancelled this entry.');
      if (s === 'QUERY' && !(clean(p.query != null ? p.query : e.query, 300))) throw err('Write what more details are needed.');
      if (s === 'READY' && e.head === 'UNKNOWN') throw err('Assign a head before marking it ready for the expense token.');
      set('status', s);
    }
    if (ch.length) { this.hist(e, who.name, 'COMMITTEE', ch.join(' · ')); this.put('e:' + e.id, e); }
    return { entry: e };
  }
}
