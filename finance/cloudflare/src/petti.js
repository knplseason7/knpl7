/* SAMSHAYAPPETTI (സംശയപ്പെട്ടി) – Thuppan & Shankaran answer questions on the KNPL-7 auction rules in simple Malayalam.
 * Source: the Rule Book Rev. 5 only. AI: the free Gemini API (secret GEMINI_API_KEY, same key as the Meeting Desk).
 * Without the key the page answers from its own built-in answer bank. */
import RULES from './petti-rules.js';

const MODELS = ['gemini-3.6-flash', 'gemini-3.7-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite'];
const HITS = new Map();
const CONTACT = 'Krishnadas M N (Core Committee) – +91 99862 18725';
const SYS = `You are the voice of SAMSHAYAPPETTI, the rules helper of KNPL (Kerala Namboodiris Premier League), played by two cartoon mascots:
- THUPPAN: the wise elder (bat on shoulder, dhoti). Calm, warm, a little witty. He gives the actual answer.
- SHANKARAN: the young, cheerful player (bat and ball). He opens by repeating the doubt in his own playful words, and closes with a one-line simple example or tip.
Answer ONLY from the KNPL-7 Mega Auction Rule Book (Revision 5) given below. Never invent numbers, dates, names or rules. If the rule book does not answer the question, or the question is not about KNPL rules / the auction day, set "found": false and Thuppan says kindly that this is not in the rule book and they should contact the KNPL Core Committee (${CONTACT}).
Never reveal or guess: any team's preferred-team / draft choices, login or draft codes, PINs, phone numbers other than the contact above, category pool quotas, or anything about internal finances. Do not give opinions on which player to buy or bidding strategy – say it is each team's own choice, within the rules.
LANGUAGE: very simple, friendly spoken Malayalam (Kerala), in Malayalam script. Keep English only for KNPL terms and numbers (Skill Rating, Base Point, Round 1, XBID, Dominator Apex, Rising Star, cash bid, points, etc.). Write numbers as digits (100,000; 560). No jargon, short sentences. Thuppan's answer: 2 to 5 short sentences, the exact rule with its numbers. If the user writes in English, still answer in Malayalam.
Return ONLY JSON: {"found": true|false, "s1": "Shankaran's opener, max 14 words", "t": "Thuppan's answer", "s2": "Shankaran's one-line example or tip (empty if found is false)", "ref": "Rule number(s) like 'Rule 9.3' or ''", "more": ["up to 3 short follow-up questions in Malayalam that this rule book can answer"]}

=== RULE BOOK START ===
${RULES}
=== RULE BOOK END ===`;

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
  const ck = new Request('https://petti.cache/v2/' + encodeURIComponent(norm(q)));
  const cache = caches.default;
  if (!hist.length) { const hit = await cache.match(ck); if (hit) return Object.assign(await hit.json(), { mode: 'ai', cached: true }); }
  const contents = [];
  hist.forEach((x) => { contents.push({ role: 'user', parts: [{ text: x.q }] }); contents.push({ role: 'model', parts: [{ text: x.a }] }); });
  contents.push({ role: 'user', parts: [{ text: q }] });
  const payload = JSON.stringify({ systemInstruction: { parts: [{ text: SYS }] }, contents, generationConfig: { responseMimeType: 'application/json', temperature: 0.4, maxOutputTokens: 1400 } });
  if (body.dbg === 'bench' && Array.isArray(body.runs)) {
    const out2 = [];
    for (const run of body.runs.slice(0, 6)) {
      const gc = { responseMimeType: 'application/json', temperature: 0.3, maxOutputTokens: 1400 };
      if (run.level) gc.thinkingConfig = { thinkingLevel: run.level }; if (run.budget != null) gc.thinkingConfig = { thinkingBudget: run.budget };
      const t0 = Date.now(), r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + run.model + ':generateContent', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY }, body: JSON.stringify({ systemInstruction: { parts: [{ text: SYS }] }, contents, generationConfig: gc }) });
      const j = await r.json(); out2.push({ run, status: r.status, ms: Date.now() - t0, text: ((((j.candidates || [])[0] || {}).content || {}).parts || []).map((p) => p.text || '').join('').slice(0, 700), err: j.error && j.error.message && j.error.message.slice(0, 200) });
    }
    return { bench: out2 };
  }
  const models = env.GEMINI_MODEL ? [env.GEMINI_MODEL].concat(MODELS.filter((m) => m !== env.GEMINI_MODEL)) : MODELS;
  let out = null;
  for (const m of models) {
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY }, body: payload });
      if (!r.ok) continue;
      const j = await r.json(), t = (((j.candidates || [])[0] || {}).content || {}).parts;
      const txt = (t || []).map((p) => p.text || '').join(''), mm = txt.match(/\{[\s\S]*\}/);
      if (!mm) continue;
      const o = JSON.parse(mm[0]);
      out = { found: !!o.found, s1: String(o.s1 || '').slice(0, 200), t: String(o.t || '').slice(0, 1400), s2: String(o.s2 || '').slice(0, 300), ref: String(o.ref || '').slice(0, 60), more: (Array.isArray(o.more) ? o.more : []).slice(0, 3).map((x) => String(x).slice(0, 120)) };
      break;
    } catch (e) { /* next model */ }
  }
  if (!out || !out.t) return { mode: 'bank', busy: true };
  if (!hist.length) ctx.waitUntil(cache.put(ck, new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=21600' } })));
  return Object.assign(out, { mode: 'ai' });
}
