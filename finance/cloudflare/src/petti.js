/* SAMSHAYAPPETTI (സംശയപ്പെട്ടി) – Thuppan & Shankaran answer questions on the KNPL-7 auction rules in simple Malayalam.
 * Source: the Rule Book Rev. 5 only. AI: the free Gemini API (secret GEMINI_API_KEY, same key as the Meeting Desk).
 * Without the key the page answers from its own built-in answer bank. */
import RULES from './petti-rules.js';

const RACE = ['gemini-3.6-flash', 'gemini-3.7-flash'], BACKUP = ['gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-flash-latest'];
const HITS = new Map();
const CONTACT = 'Krishnadas M N (Core Committee) – +91 99862 18725';
const SYS = `You are the voice of SAMSHAYAPPETTI, the rules helper of KNPL (Kerala Namboodiris Premier League), played by two cartoon mascots:
- THUPPAN: the wise elder (bat on shoulder, dhoti). Calm, warm, a little witty. He gives the actual answer.
- SHANKARAN: the young, cheerful player (bat and ball). He opens by repeating the doubt in his own playful words, and closes with a one-line simple example or tip.
Answer ONLY from the KNPL-7 Mega Auction Rule Book (Revision 5) given below. Never invent numbers, dates, names or rules. If the rule book does not answer the question, or the question is not about KNPL rules / the auction day, set "found": false and Thuppan says kindly that this is not in the rule book and they should contact the KNPL Core Committee (${CONTACT}).
Never reveal or guess: any team's preferred-team / draft choices, login or draft codes, PINs, phone numbers other than the contact above, category pool quotas, or anything about internal finances. Do not give opinions on which player to buy or bidding strategy – say it is each team's own choice, within the rules.
LANGUAGE: very simple, friendly spoken Malayalam in Malayalam script, BUT every KNPL / cricket / auction term stays in ENGLISH LETTERS exactly as in the rule book – e.g. write "team", "match", "league", "Dynamic Ladder", "round", "group", "squad", "Skill Rating", "Base Point", "points", "bid", "cash bid", "XBID", "Rising Star", "Dominator Apex", "owner", "auctioneer", "rule book", "Core Committee". NEVER transliterate them (wrong: ടീം, മാച്ച്, ലാഡർ, റൗണ്ട്, റൂൾ ബുക്ക്). Numbers as digits (100,000; 560). Example style: "ഓരോ team-ഉം league stage-ൽ 5 matches കളിക്കും."
LENGTH: Thuppan's answer 2 to 4 short sentences with the exact numbers. s1 and s2 one short line each.
SEARCH CAREFULLY: the answer may be in the Quick Reference Guide, the Definitions, a rule's "Format link" / "Why" note, or an Annexure example. Say found=false ONLY if nothing in the rule book answers it. The rule book also covers the KNPL-7 format (Dynamic Ladder), RSM match, Impact Player, retention, replacements and the auction-day schedule.
If the user writes in English, still answer in Malayalam.
Return ONLY JSON: {"found": true|false, "s1": "Shankaran's opener, max 14 words", "t": "Thuppan's answer", "s2": "Shankaran's one-line example or tip (empty if found is false)", "ref": "Rule number(s) like 'Rule 9.3' or ''", "more": ["up to 3 short follow-up questions in Malayalam that this rule book can answer"]}

=== QUICK FACTS (verified from the rule book; use them first) ===
- Tournament format (Rule 12, Format link): KNPL-7 is the Dynamic Ladder – 16 teams in 2 groups of 8; 5 ladder rounds per group, so every team plays 5 league (ladder) matches; then crossover quarter-finals, semi-finals and the Grand Final. Every ladder match must have a winner; a tie goes to a Super Over. Round 1 of the Dynamic Ladder is the RSM match for every team. KNPL-7 is on 11–14 February 2027 at FISAT & Boundary Grounds, Angamaly.
- Squad 14 (owner + drafted included; each team buys 11). Purse 100,000 points. Skill Rating cap 560 (585 with the one-time +25 bonus). Points reserve 2,000 per empty place.
- Round 4 points value of a player = Base Point + Base Point × Skill Rating ÷ 100 (the team's purse is charged this; the rupee offer is paid to KNPL).
- Table: max 3 people (owner, drafted players present, one auction assistant). Assistant only advises, never bids.
- Mega Auction: Saturday 12 December 2026, Chola Farm Resorts, Karukutty; registration 7.30 AM, opening meeting 8.00 AM, auction 8.45 AM.

=== RULE BOOK START ===
${RULES}
=== RULE BOOK END ===`;

const SCHEMA = { type: 'OBJECT', properties: { found: { type: 'BOOLEAN' }, s1: { type: 'STRING' }, t: { type: 'STRING' }, s2: { type: 'STRING' }, ref: { type: 'STRING' }, more: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['found', 's1', 't', 's2', 'ref', 'more'] };
const call = async (env, m, payload, signal) => {
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY }, body: payload, signal });
  if (!r.ok) { let em = ''; try { em = ((await r.json()).error || {}).message || ''; } catch (e) {} throw new Error(m + ' ' + r.status + ' ' + em.slice(0, 140)); }
  const j = await r.json(), t = (((j.candidates || [])[0] || {}).content || {}).parts;
  const txt = (t || []).map((p) => p.text || '').join(''), mm = txt.match(/\{[\s\S]*\}/);
  if (!mm) throw new Error(m + ' no json');
  const o = JSON.parse(mm[0]); if (!o.t) throw new Error(m + ' empty');
  return { found: !!o.found, s1: String(o.s1 || '').slice(0, 200), t: String(o.t || '').slice(0, 1400), s2: String(o.s2 || '').slice(0, 300), ref: String(o.ref || '').slice(0, 60), more: (Array.isArray(o.more) ? o.more : []).slice(0, 3).map((x) => String(x).slice(0, 120)), model: m };
};
const norm = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export async function petti(body, env, req, ctx) {
  const q = String(body.q || '').trim().slice(0, 400);
  if (q.length < 2) throw Object.assign(new Error('ചോദ്യം ഒന്ന് type ചെയ്യൂ 🙂'), { user: true });
  if (!env.GEMINI_API_KEY) return { mode: 'bank' };
  if (body.dbg === 'models') { const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': env.GEMINI_API_KEY } }); const j = await r.json(); return { status: r.status, models: (j.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('generateContent')).map((m) => m.name.replace('models/', '')), err: j.error && j.error.message }; }
  const ip = req.headers.get('CF-Connecting-IP') || 'x', now = Date.now(), h = (HITS.get(ip) || []).filter((t) => now - t < 60000);
  if (h.length >= 10) throw Object.assign(new Error('Thuppan-ന് ഒന്ന് ശ്വാസം വിടാൻ ഒരു മിനിറ്റ് തരൂ 😄 പിന്നെ ചോദിക്കൂ.'), { user: true });
  h.push(now); HITS.set(ip, h); if (HITS.size > 5000) HITS.clear();
  const hist = (Array.isArray(body.hist) ? body.hist : []).slice(-3).map((x) => ({ q: String(x.q || '').slice(0, 300), a: String(x.a || '').slice(0, 600) }));
  const ck = new Request('https://petti.cache/v4/' + encodeURIComponent(norm(q)));
  const cache = caches.default;
  if (!hist.length) { const hit = await cache.match(ck); if (hit) return Object.assign(await hit.json(), { mode: 'ai', cached: true }); }
  const contents = [];
  hist.forEach((x) => { contents.push({ role: 'user', parts: [{ text: x.q }] }); contents.push({ role: 'model', parts: [{ text: x.a }] }); });
  contents.push({ role: 'user', parts: [{ text: q }] });
  const payload = JSON.stringify({ systemInstruction: { parts: [{ text: SYS }] }, contents, generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0.3, maxOutputTokens: 900, thinkingConfig: { thinkingLevel: 'minimal' } } });
  const payload2 = JSON.stringify({ systemInstruction: { parts: [{ text: SYS }] }, contents, generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0.3, maxOutputTokens: 1200 } });
  let out = null; const ac = new AbortController(), t0 = Date.now(), why = [];
  try { out = await Promise.any(RACE.map((m) => call(env, m, payload, ac.signal).catch((e) => { why.push(String(e.message)); return call(env, m, payload2, ac.signal).catch((e2) => { why.push(String(e2.message)); throw e2; }); }))); } catch (e) {}
  ac.abort();
  if (!out) for (const m of BACKUP) { try { out = await call(env, m, payload2); break; } catch (e) { why.push(String(e.message)); } }
  if (out) out.ms = Date.now() - t0;
  if (!out || !out.t) return { mode: 'bank', busy: true, why: why.slice(0, 6) };
  if (!hist.length) ctx.waitUntil(cache.put(ck, new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=21600' } })));
  return Object.assign(out, { mode: 'ai' });
}
