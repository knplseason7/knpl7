/* KNPL-7 Finance Desk API on Cloudflare Workers.
 * The SAME business rules (core.js = finance/fin-core.js) run inside one Durable Object that keeps every table in SQLite.
 * Reads/writes are local and take milliseconds. The few things that live outside (Google Drive file saving, the Team Desk
 * links, the registration / sponsorship register sheets) go through the existing Apps Script web app ("bridge").
 * Because the core is synchronous, an outside call is done by running the request, noticing it needs the call, doing it,
 * and running the request again with the answer (the first run is rolled back, so nothing is applied twice). */
import { DurableObject } from 'cloudflare:workers';
import FinCore from './core.js';
export { FoodDO } from './food.js';
export { AuctionDO } from './auction.js';
export { GoingDO } from './going.js';
import { readTicket } from './xocr.js';
export { SpendDO } from './spend.js';
export { JerseyPropDO } from './jerseyprop.js';
import { petti } from './petti.js';

const TEAMDESK_URL = 'https://script.google.com/macros/s/AKfycbxX7MQ9VkfZo7USkdxQzldaOVKIkE8hFiwe-xZsJl_ynAKcGBu8wRX6OmwMBTb22ARg/exec';   // same Team Desk web app the Team Desk page uses
const SYNC_GAP_MS = 120000;
const BRIDGE_FNS = { saveFile: 1, fetchSources: 1, teamDeskDecide: 1, sponsorDecide: 1, regList: 1, teamDesk: 1, jersey: 1 };

class NeedExternal extends Error { constructor(name, args) { super('external:' + name); this.need = true; this.ext = name; this.extArgs = args; } }
function userError(msg, code) { const e = new Error(msg); e.user = true; if (code) e.code = code; return e; }

function cors(env, req) {
  const o = req.headers.get('Origin') || '';
  const ok = o === env.ALLOWED_ORIGIN || /^https:\/\/knplseason7\.github\.io$/i.test(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
  const pub = /^\/(going|petti)\/?$/.test(new URL(req.url).pathname);   // Auction Pass / Registration Desk / Samshayappetti: no cookies, codes travel in the body → any origin (Safari on Mac, saved copies)
  return { 'Access-Control-Allow-Origin': ok ? o : pub ? '*' : env.ALLOWED_ORIGIN, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin' };
}
function reply(env, req, obj, status) { return new Response(JSON.stringify(obj), { status: status || 200, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, cors(env, req)) }); }

export default {
  async scheduled(event, env, ctx) {                                                      // every minute: Food meal timer
    ctx.waitUntil(env.FOOD.get(env.FOOD.idFromName('main'), { locationHint: 'apac' }).tick());
  },
  async fetch(req, env, ctx) {
    const ap = new URL(req.url).pathname;                                                // KNPL-7 Mega Auction room (own Durable Object)
    if (ap === '/auction' || ap.startsWith('/auction/')) return env.AUCTION.get(env.AUCTION.idFromName('knpl7'), { locationHint: 'apac' }).fetch(req);
    if (ap === '/auction-practice' || ap.startsWith('/auction-practice/')) {
      if (Date.now() >= Date.UTC(2026, 11, 11, 12, 30)) return reply(env, req, { ok: false, error: 'The practice room has closed (11 Dec 2026, 6:00 PM). The real auction is on 12 Dec from 8:00 AM.' }, 410);   // practice ends the evening before            // separate practice room: no codes, never touches the real auction
      const u = new URL(req.url); u.pathname = ap.replace(/^\/auction-practice/, '/auction');
      const r2 = new Request(u.toString(), req); r2.headers.set('X-Room', 'practice');
      return env.AUCTION.get(env.AUCTION.idFromName('practice'), { locationHint: 'apac' }).fetch(r2);
    }
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(env, req) });
    // TENVOX public page: each team's food counter for a day (team names and counters only), any website may read it
    if (req.method === 'GET' && new URL(req.url).pathname.replace(/\/+$/, '') === '/food/public') {
      const f = env.FOOD.get(env.FOOD.idFromName('main'), { locationHint: 'apac' });
      const out = await f.publicFood(Number(new URL(req.url).searchParams.get('day')) || 0);
      return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=60', 'Access-Control-Allow-Origin': '*' } });
    }
    if (req.method === 'GET') return reply(env, req, { ok: true, result: { service: 'KNPL-7 Finance Desk', version: FinCore.VERSION, backend: 'cloudflare' } });
    if (req.method !== 'POST') return reply(env, req, { ok: false, error: 'Bad request.' }, 405);
    let text; try { text = await req.text(); } catch (e) { return reply(env, req, { ok: false, error: 'Bad request.' }, 400); }
    let body; try { body = JSON.parse(text || '{}'); } catch (e) { return reply(env, req, { ok: false, error: 'Bad request.' }); }
    if (new URL(req.url).pathname.replace(/\/+$/, '') === '/petti') {                     // Samshayappetti – rules Q&A (Thuppan & Shankaran)
      try { return reply(env, req, { ok: true, result: await petti(body, env, req, ctx) }); }
      catch (e) { return reply(env, req, { ok: false, error: e.user ? e.message : 'Thuppan is busy. Please try again.' }); }
    }
    if (new URL(req.url).pathname.replace(/\/+$/, '') === '/spend') {                    // Spending Ledger: public name+mobile page and the Finance Desk tab (own Durable Object)
      const fin = env.FIN.get(env.FIN.idFromName('main'), { locationHint: 'apac' });
      const heads = (await fin.publicHeads()).heads || [];
      let who = null;
      if (/^a[A-Z]/.test(String(body.fn || ''))) {                                     // committee calls must carry a live Finance Desk session
        const w = await fin.whoami(String(body.ftoken || ''));
        if (!w.ok) return reply(env, req, { ok: false, error: w.error, code: w.code || '' });
        who = w.result;
      }
      return reply(env, req, await env.SPEND.get(env.SPEND.idFromName('knpl7'), { locationHint: 'apac' }).run(body, who, heads));
    }
    if (new URL(req.url).pathname.replace(/\/+$/, '') === '/jerseyprop') {              // Jersey sponsorship proposal: team saves its sponsor + logo; committee lists them
      try {
        const jp = env.JERSEYPROP.get(env.JERSEYPROP.idFromName('knpl7'), { locationHint: 'apac' });
        if (String(body.fn || '') === 'pubList') return reply(env, req, await jp.run(body, '', null));   // public: confirmed jersey sponsors (team, sponsor, amount) for the Sponsorship Log
        if (/^a[A-Z]/.test(String(body.fn || ''))) {
          const w = await env.FIN.get(env.FIN.idFromName('main'), { locationHint: 'apac' }).whoami(String(body.ftoken || ''));
          if (!w.ok) return reply(env, req, { ok: false, error: w.error, code: w.code || '' });
          return reply(env, req, await jp.run(body, '', w.result));
        }
        const code = String(body.code || '').trim();                                      // the team proves who it is with its Team Desk code (checked by the Team Desk itself)
        if (!code || code.length > 40) return reply(env, req, { ok: false, error: 'Please sign in to the Team Desk again.' });
        let td; try { const r = await fetch(TEAMDESK_URL, { method: 'POST', body: JSON.stringify({ fn: 'teamDeskLogin', args: [code] }), redirect: 'follow' }); td = await r.json(); } catch (e) { td = null; }
        if (!td || !td.ok || !td.result || !td.result.team) return reply(env, req, { ok: false, error: td && td.error ? String(td.error).split('\n')[0] : 'Could not check your team code. Please try again.' });
        return reply(env, req, await jp.run(body, String(td.result.team), null));
      } catch (e) { return reply(env, req, { ok: false, error: 'Server busy – please try again.' }); }
    }
    if (new URL(req.url).pathname.replace(/\/+$/, '') === '/payfail') {                   // UPI app-button health for the Dream XI donation tab (counter in a GoingDO instance)
      try {
        let admin = false;
        if (/^a[A-Z]/.test(String(body.fn || ''))) {
          const w = await env.FIN.get(env.FIN.idFromName('main'), { locationHint: 'apac' }).whoami(String(body.ftoken || ''));
          if (!w.ok) return reply(env, req, { ok: false, error: w.error, code: w.code || '' });
          admin = w.result && w.result.role === 'ADMIN';
        }
        return reply(env, req, await env.GOING.get(env.GOING.idFromName('upi-health'), { locationHint: 'apac' }).payfail(body, admin));
      } catch (e) { return reply(env, req, { ok: false, error: 'Server busy – please try again.' }); }
    }
    if (new URL(req.url).pathname.replace(/\/+$/, '') === '/going') {                     // KNPL-7 Auction Pass (own Durable Object)
      delete body.ocr;                                                                   // only the Worker may fill this (XRIDE ticket reader)
      if (body.fn === 'xTicket') { try { body.ocr = await readTicket(env, body.img); } catch (e) { body.ocr = { read: false, why: 'error' }; } }
      try { return reply(env, req, await env.GOING.get(env.GOING.idFromName('knpl7'), { locationHint: 'apac' }).run(body)); }
      catch (e) { return reply(env, req, { ok: false, error: 'Server busy – please try again.' }, 200); }
    }
    if (new URL(req.url).pathname.replace(/\/+$/, '') === '/food') {                      // Food Arrangement (same Worker, its own Durable Object)
      const f = env.FOOD.get(env.FOOD.idFromName('main'), { locationHint: 'apac' });
      return reply(env, req, await f.run({ fn: String(body.fn || ''), args: body.args, adminSecret: req.headers.get('X-Admin-Secret') || String(body.adminSecret || '') }));
    }
    const fn = String(body.fn || '');
    if (fn === 'ping') return reply(env, req, { ok: true, result: { ok: true, version: FinCore.VERSION } });
    const stub = env.FIN.get(env.FIN.idFromName('main'), { locationHint: 'apac' });
    const res = await stub.run({ fn, args: Array.isArray(body.args) ? body.args : [], adminSecret: req.headers.get('X-Admin-Secret') || String(body.adminSecret || '') });
    return reply(env, req, res);
  }
};

export class FinanceDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS rows (tbl TEXT NOT NULL, pos INTEGER NOT NULL, json TEXT NOT NULL, PRIMARY KEY (tbl, pos))');
    this.sql.exec('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL, exp INTEGER NOT NULL)');
  }

  /* ------------------------------------------------------------ storage (synchronous SQLite) */
  makeStore() {
    const sql = this.sql, snap = {};
    const load = (name) => { if (!snap[name]) snap[name] = sql.exec('SELECT json FROM rows WHERE tbl = ? ORDER BY pos', name).toArray().map((r) => r.json); return snap[name]; };
    return {
      get(name) { return load(name).map((j) => JSON.parse(j)); },
      put(name, rows) {
        const old = load(name), next = rows.map((r) => JSON.stringify(r));
        for (let i = 0; i < next.length; i++) if (old[i] !== next[i]) sql.exec('INSERT OR REPLACE INTO rows (tbl, pos, json) VALUES (?, ?, ?)', name, i, next[i]);
        if (old.length > next.length) sql.exec('DELETE FROM rows WHERE tbl = ? AND pos >= ?', name, next.length);
        snap[name] = next;
      }
    };
  }
  makeCache() {
    const sql = this.sql;
    return {
      get: (k) => { const r = sql.exec('SELECT v, exp FROM kv WHERE k = ?', k).toArray()[0]; return r && r.exp > Date.now() ? r.v : null; },
      put: (k, v, sec) => { sql.exec('INSERT OR REPLACE INTO kv (k, v, exp) VALUES (?, ?, ?)', k, String(v), Date.now() + Math.min(21600, sec || 600) * 1000); },
      remove: (k) => { sql.exec('DELETE FROM kv WHERE k = ?', k); }
    };
  }
  makeCtx(results) {
    let n = 0;
    const ext = (name) => (...args) => {
      const i = n++;
      if (i < results.length) { const r = results[i]; if (r.ok) return r.value; throw userError(r.error); }
      throw new NeedExternal(name, args);
    };
    return {
      now: new Date(), cache: this.makeCache(), uuid: () => crypto.randomUUID(),
      saveFile: ext('saveFile'), fetchSources: ext('fetchSources'), teamDeskDecide: ext('teamDeskDecide'), sponsorDecide: ext('sponsorDecide'),
      regList: ext('regList'), teamDesk: ext('teamDesk'), jersey: ext('jersey'),
      teamDeskAdminPin: this.env.TEAMDESK_ADMIN_PIN_SET === '1'
    };
  }

  /* ------------------------------------------------------------ used by the Spending Ledger Durable Object (RPC) */
  async whoami(token) {
    try { return { ok: true, result: this.ctx.storage.transactionSync(() => FinCore.whoami(this.makeStore(), this.makeCtx([]), String(token || ''))) }; }
    catch (e) { return { ok: false, error: e && e.user ? e.message : 'Please sign in to the Finance Desk again.', code: e && e.code ? e.code : 'SESSION' }; }
  }
  async publicHeads() {
    try { return { ok: true, heads: FinCore.publicHeads(this.makeStore()) }; } catch (e) { return { ok: true, heads: [] }; }
  }

  /* ------------------------------------------------------------ the bridge to the existing Apps Script */
  async bridge(name, args) {
    if (!BRIDGE_FNS[name] && name !== 'exportAll') throw userError('Unknown outside call.');
    if (!this.env.BRIDGE_URL || !this.env.BRIDGE_SECRET) throw userError('The Google link is not set up yet (BRIDGE_URL / BRIDGE_SECRET).');
    const r = await fetch(this.env.BRIDGE_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: 'bridge', args: [this.env.BRIDGE_SECRET, name, args] }), redirect: 'follow' });
    let j; try { j = await r.json(); } catch (e) { throw userError('The Google link sent an unexpected reply.'); }
    if (!j.ok) throw userError(String(j.error || 'The Google link request failed.'));
    return j.result;
  }

  /* ------------------------------------------------------------ one request */
  /* One-time Admin access-code reset. Only acts when the Worker has the private setting RESET_ADMIN_CODE (set in the Cloudflare
     dashboard, never in the code). It sets the Admin profile's code once per value, and is
     recorded in the audit trail without the code. Remove the setting afterwards. */
  async applyAdminReset() {
    const raw = String(this.env.RESET_ADMIN_CODE || '').trim(), norm = FinCore.normCode(raw);
    if (!raw) return;
    if (norm.length < 8) throw userError('RESET_ADMIN_CODE needs at least 8 letters or digits.');
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('reset:' + norm));
    const mark = Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, '0')).join('');
    const seen = this.sql.exec("SELECT v FROM kv WHERE k = 'adminResetMark'").toArray()[0];
    if (seen && seen.v === mark) return;
    this.ctx.storage.transactionSync(() => {
      FinCore.issueCode(this.makeStore(), this.makeCtx([]), 'ADMIN', raw);
      this.sql.exec("INSERT OR REPLACE INTO kv (k, v, exp) VALUES ('adminResetMark', ?, 9007199254740991)", mark);
    });
  }
  /* One-time budget update from the KNPL-7 Budget deck (5 Dec 2026). Runs once, only when the heads already exist. */
  applyBudgetOnce() {
    const done = this.sql.exec("SELECT v FROM kv WHERE k = 'budgetV2'").toArray()[0];
    if (done) return;
    if (!this.sql.exec("SELECT 1 FROM rows WHERE tbl = 'Heads' LIMIT 1").toArray().length) return;
    this.ctx.storage.transactionSync(() => {
      FinCore.applyBudget(this.makeStore(), this.makeCtx([]), 'budget-5Dec2026');
      this.sql.exec("INSERT OR REPLACE INTO kv (k, v, exp) VALUES ('budgetV2', '1', 9007199254740991)");
    });
  }
  applySponsorOnce() {
    if (this.sql.exec("SELECT 1 FROM kv WHERE k = 'sponsV3'").toArray().length) return;
    if (!this.sql.exec("SELECT 1 FROM rows WHERE tbl = 'Heads' LIMIT 1").toArray().length) return;
    this.ctx.storage.transactionSync(() => {
      FinCore.applySponsorTarget(this.makeStore(), this.makeCtx([]), 'sponsorship-5Dec2026');
      this.sql.exec("INSERT OR REPLACE INTO kv (k, v, exp) VALUES ('sponsV3', '1', 9007199254740991)");
    });
  }
  applyTbaOnce() {
    if (this.sql.exec("SELECT 1 FROM kv WHERE k = 'tbaV4'").toArray().length) return;
    if (!this.sql.exec("SELECT 1 FROM rows WHERE tbl = 'Heads' LIMIT 1").toArray().length) return;
    this.ctx.storage.transactionSync(() => {
      FinCore.applyBudget(this.makeStore(), this.makeCtx([]), 'allowance-head-7Dec2026', ['EXP-TBA']);
      this.sql.exec("INSERT OR REPLACE INTO kv (k, v, exp) VALUES ('tbaV4', '1', 9007199254740991)");
    });
  }
  applyRegOnce() {
    if (this.sql.exec("SELECT 1 FROM kv WHERE k = 'regV5'").toArray().length) return;
    if (!this.sql.exec("SELECT 1 FROM rows WHERE tbl = 'Heads' LIMIT 1").toArray().length) return;
    this.ctx.storage.transactionSync(() => {
      FinCore.applyIncomeHeads(this.makeStore(), this.makeCtx([]), 'registration-7Dec2026', ['INC-REG']);
      this.sql.exec("INSERT OR REPLACE INTO kv (k, v, exp) VALUES ('regV5', '1', 9007199254740991)");
    });
  }
  async run(req) {
    const fn = req.fn, args = req.args;
    try {
      if (this.env.RESET_ADMIN_CODE) await this.applyAdminReset();
      this.applyBudgetOnce();
      this.applySponsorOnce();
      this.applyTbaOnce();
      this.applyRegOnce();
      if (fn === '__import') return await this.importAll(req);
      if (fn === '__status') { this.guard(req); return { ok: true, result: { tables: this.sql.exec('SELECT tbl, COUNT(*) AS n FROM rows GROUP BY tbl').toArray() } }; }
      const results = [];
      if (fn === 'syncSources') {                                              // automatic fetches from open pages run at most every 2 minutes; the Fetch button always runs
        const early = this.syncGate(args); if (early) return { ok: true, result: early };
      }
      for (let pass = 0; pass < 8; pass++) {
        try {
          const out = this.ctx.storage.transactionSync(() => this.once(fn, args, results));
          return { ok: true, result: out };
        } catch (err) {
          if (!(err && err.need)) throw err;
          let r; try { r = { ok: true, value: await this.bridge(err.ext, err.extArgs) }; } catch (e2) { r = { ok: false, error: e2.message }; }
          results.push(r);
        }
      }
      throw userError('Too many outside calls in one request.');
    } catch (err) {
      const msg = err && err.user ? err.message : 'Server error: ' + (err && err.message ? err.message : err);
      if (!(err && err.user)) console.error(fn, err && err.stack ? err.stack : err);
      return { ok: false, error: msg, code: err && err.code ? err.code : '' };
    }
  }
  once(fn, args, results) {
    const store = this.makeStore(), ctx = this.makeCtx(results);
    const out = FinCore.handle(store, ctx, fn, args);
    if (fn === 'syncSources') ctx.cache.put('syncAt', String(Date.now()), 600);    // rolled back with everything else if the run had to be repeated
    return out;
  }
  syncGate(args) {
    const manual = args[1] === 'manual';
    const last = Number(this.makeCache().get('syncAt') || 0);
    if (manual || Date.now() - last >= SYNC_GAP_MS) return null;
    const store = this.makeStore(), ctx = this.makeCtx([]);
    // sign-in and permission are still checked; the data comes back without reading the outside sources
    FinCore.requireSync(store, ctx, String(args[0] || ''));
    return { result: { read: 0, added: 0, updated: 0, autoApproved: 0, skipped: 0, warnings: [], throttled: true }, data: FinCore.handle(store, ctx, 'boot', [String(args[0] || '')]) };
  }

  /* ------------------------------------------------------------ one-time import from the Google Sheet */
  guard(req) { if (!this.env.ADMIN_SECRET || req.adminSecret !== this.env.ADMIN_SECRET) throw userError('Not allowed.'); }
  async importAll(req) {
    this.guard(req);
    const dump = req.args[0] && req.args[0].tables ? req.args[0] : await this.bridge('exportAll', []);
    const tables = dump.tables || {}, names = Object.keys(tables), counts = {};
    this.ctx.storage.transactionSync(() => {
      for (const n of names) {
        this.sql.exec('DELETE FROM rows WHERE tbl = ?', n);
        tables[n].forEach((r, i) => this.sql.exec('INSERT INTO rows (tbl, pos, json) VALUES (?, ?, ?)', n, i, JSON.stringify(r)));
        counts[n] = tables[n].length;
      }
      this.sql.exec('DELETE FROM kv');
    });
    return { ok: true, result: counts };
  }
}
