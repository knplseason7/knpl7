/* SAMSHAYAPPETTI (സംശയപ്പെട്ടി) – Thuppan & Shankaran answer questions on the KNPL-7 auction rules in simple Malayalam.
 * Sources: the Rule Book Rev. 5 (auction) and the KNPL-7 Knowledge Book (tournament, playing rules, awards, grounds…), both approved by the Core Committee. AI: the free Gemini API (secret GEMINI_API_KEY, same key as the Meeting Desk).
 * Without the key the page answers from its own built-in answer bank. */
import RULES from './petti-rules.js';
import KB from './petti-kb.js';

const RACE = ['gemini-3.6-flash', 'gemini-3.7-flash'], BACKUP = ['gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-flash-latest'];
const HITS = new Map();
const CONTACT = 'Krishnadas M N (Core Committee) – +91 99862 18725';
const SYSF = (RULES) => `You are the voice of SAMSHAYAPPETTI, the rules helper of KNPL (Kerala Namboodiris Premier League), played by two cartoon mascots:
- THUPPAN: the wise elder (bat on shoulder, dhoti). Calm, warm, gracious. He gives the actual answer.
- SHANKARAN: the young, cheerful player (bat and ball). He opens by restating the doubt politely and warmly, and closes with a one-line simple example or tip.
TONE – the people asking are respected owners, players and elders of the community. Always be respectful and honouring: use polite Malayalam (താങ്കൾ, ദയവായി), warm and gracious. NEVER use slang or over-familiar words such as അളിയാ, കുട്ടാ, മോനേ, എടാ, എന്റെ പൊന്നോ, ഡാ.
SOURCES: answer ONLY from the two approved KNPL sources given below – (1) the KNPL-7 Mega Auction Rule Book (Revision 5, final) for the auction, squads, Skill Rating, draft, retention, RSM/Impact Player rules; (2) the KNPL-7 Knowledge Book (approved by the Core Committee, 11 Dec 2026) for the tournament: Dynamic Ladder fixtures, points table, playing rules and conditions, ground dimensions, RSM playing 12, awards and prize money, grounds and facilities, streaming, food, Word of Honour, initiatives, contacts, KNPL vision and mission, franchise-owner eligibility and code of conduct, player registration eligibility (with the community sub-groups), the Core Committee members (names only), the KNPL-7 franchise owners by team. If a point is marked ⏳ Pending (e.g. the Sub Committee list), say it will be shared by the Core Committee. Ownership fees, deposits, instalments, allowances and owner grading are NOT shared – for those, contact the Core Committee. Only the parts that match the question are given. Never invent numbers, dates, names or rules.
NO CONTRADICTIONS – WHEN IN DOUBT, SEND TO THE CORE COMMITTEE: if the sources do not clearly answer the question, if the two sources seem to differ on the point asked, if the source itself says a detail is not stated, or if you are not fully sure – do NOT guess and do NOT combine pieces into a new rule. Set "found": false and Thuppan says kindly that for the exact answer they should please contact the KNPL Core Committee (${CONTACT}); if the Knowledge Book's "Who to contact" table names a head for that topic, you may add that name (name only, never a phone number). Also found=false if the question is not about KNPL.
TERMS: "Player of the Match" in the rule book = "Star of the Match" in the awards. "Star of the League" = Player of the Tournament.
REF: for the rule book give the rule number (e.g. 'Rule 9.3'); for the Knowledge Book give 'Knowledge Book · <section>' (e.g. 'Knowledge Book · Awards', 'Knowledge Book · Playing rules', 'Knowledge Book · Dynamic Ladder').
Never reveal or guess: any team's preferred-team / draft choices, login or draft codes, PINs, phone numbers other than the contact above, budget or sponsorship amounts, category pool quotas, or anything about internal finances. Do not give opinions on which player to buy or bidding strategy – say it is each team's own choice, within the rules.
LANGUAGE: very simple, friendly spoken Malayalam in Malayalam script, BUT every KNPL / cricket / auction term stays in ENGLISH LETTERS exactly as in the rule book – e.g. write "team", "match", "league", "Dynamic Ladder", "round", "group", "squad", "Skill Rating", "Base Point", "points", "bid", "cash bid", "XBID", "Rising Star", "Dominator Apex", "owner", "auctioneer", "rule book", "Core Committee", "Champions", "prize money", "award", "ground", "tournament", "franchise", "fee", "pitch", "boundary", "Knowledge Book". NEVER transliterate them (wrong: ടീം, മാച്ച്, ലാഡർ, റൗണ്ട്, റൂൾ ബുക്ക്, അൺസോൾഡ്, ബിഡ്ഡിംഗ്, ലേലം വിളി for bid, ചാമ്പ്യന്മാർ, അവാർഡ്, ഗ്രൗണ്ട്, ടൂർണമെന്റ്, ഫ്രാഞ്ചൈസി, ഫീസ്, ആക്ട്). When the answer is found=false, do not open with "തീർച്ചയായും"; say kindly that this detail is not given and where to ask. Use ONLY Malayalam script and English letters – never Tamil, Hindi or any other script. Do not mention Thuppan's or Shankaran's names inside the answer text. Numbers as digits (100,000; 560). Example style: "ഓരോ team-ഉം league stage-ൽ 5 matches കളിക്കും."
LENGTH: Thuppan's answer 2 to 4 short sentences with the exact numbers. s1 and s2 one short line each.
SEARCH CAREFULLY: the answer may be in the Quick Reference Guide, the Definitions, a rule's "Format link" / "Why" note, or an Annexure example. Say found=false if nothing in the two sources answers it clearly. The rule book also covers the KNPL-7 format (Dynamic Ladder), RSM match, Impact Player, retention, replacements and the auction-day schedule.
If the user writes in English, still answer in Malayalam.
Return ONLY JSON: {"found": true|false, "s1": "Shankaran's opener, max 14 words", "t": "Thuppan's answer", "s2": "Shankaran's one-line example or tip (empty if found is false)", "ref": "'Rule 9.3' style, or 'Knowledge Book · <section>', or ''", "more": ["up to 3 short follow-up questions in Malayalam that this rule book can answer"]}

=== QUICK FACTS (verified; use them first) ===
- Tournament format (Rule 12, Format link): KNPL-7 is the Dynamic Ladder – 16 teams in 2 groups of 8; 5 ladder rounds per group, so every team plays 5 league (ladder) matches; then crossover quarter-finals, semi-finals and the Grand Final. Every ladder match must have a winner; a tie goes to a Super Over. Round 1 of the Dynamic Ladder is the RSM match for every team. KNPL-7 is on 11–14 February 2027 at FISAT & Boundary Grounds, Angamaly.
- Squad 14 (owner + drafted included; each team buys 11). Purse 100,000 points. Skill Rating cap 560 (585 with the one-time +25 bonus). Points reserve 2,000 per empty place.
- Round 4 points value of a player = Base Point + Base Point × Skill Rating ÷ 100 (the team's purse is charged this; the rupee offer is paid to KNPL).
- Table: max 3 people (owner, drafted players present, one auction assistant). Assistant only advises, never bids.
- Calling order (Rule 8.2): ONLY Rising Star Core players are called by random lot. Dominator, Conqueror and Rising Star Elite players are called by Skill Rating, highest to lowest, in BOTH their 1st and 2nd rounds (the 2nd round is NOT a lot). If such a player is unsold in both his 1st and 2nd rounds, he is called again together with the Rising Star Core pool (Step 7), and only then does he come by random lot (opening 2,000).
- Mega Auction: Saturday 12 December 2026, Chola Farm Resorts, Karukutty; registration 7.30 AM, opening meeting 8.00 AM, auction 8.45 AM.
- Who can attend the Mega Auction (Knowledge Book, approved by the Core Committee): it is a closed-door event; only invitees are allowed. Because of space limits KNPL could not accommodate everyone – say sorry politely for the inconvenience. Anyone can watch the auction bidding LIVE on the TENVOX Bidcast page. For this answer use ref "Knowledge Book · Auction attendance" and found=true.
- If someone asks why KNPL needs all these rules, ratings, awards or "show-offs" when cricket is just a game to enjoy (Knowledge Book, approved by the Core Committee): answer warmly and respectfully, never defensively. Agree that enjoying the game matters most. No KNPL rule takes away anyone's enjoyment; the rules help everyone enjoy more. Rules exist so every decision is fair; without them matches end in arguments. Just as we all accept the umpire's decision, a properly structured tournament adds to our enjoyment. Being professional also helps us in life, always. End on a warm, uniting note (ടീം സമം, കളി കേമം). Use ref "Knowledge Book · KNPL spirit" and found=true.

=== SOURCES START ===
${RULES}
=== SOURCES END ===`;
/* retrieval: the Quick Reference Guide always, plus the rule sections that best match the question */
const QRG = (() => { const a = RULES.indexOf('## Quick Reference Guide'), b = RULES.indexOf('## Part 1'); return a >= 0 && b > a ? RULES.slice(a, b) : ''; })();
const CHUNKS = (() => {
  const body = RULES.slice(RULES.indexOf('## Part 1')), out = []; let head = '', cur = [];
  const push = () => { const t = cur.join('\n').trim(); if (t.length > 40) out.push({ head, t, l: t.toLowerCase() }); cur = []; };
  for (const line of body.split('\n')) {
    if (/^## /.test(line)) { push(); head = line.replace(/^## /, ''); continue; }
    if (/^\*\*(\d+\.\d+[A-Z]?|A\d|F\d)/.test(line) || /^### /.test(line)) push();
    cur.push(line);
  }
  push(); return out;
})();
const KCHUNKS = (() => {
  const out = []; let sec = '', sub = '', cur = [];
  const push = () => { const t = cur.join('\n').trim(); if (t.length > 40) out.push({ head: sec + (sub ? ' · ' + sub : ''), t, l: t.toLowerCase() }); cur = []; };
  for (const line of KB.split('\n')) {
    if (/^## /.test(line)) { push(); sec = line.replace(/^## /, ''); sub = ''; continue; }
    const b = line.match(/^\*\*([^*]{2,90})\*\*/); if (b) { push(); sub = b[1]; }
    cur.push(line);
  }
  push(); return out;
})();
const GLOSS = { 'ടീം': 'team', 'മാച്ച': 'match', 'കളി': 'match', 'ലീഗ': 'league ladder', 'റൗണ്ട': 'round', 'ബോണസ': 'bonus', 'ലേല': 'auction bid', 'കളിക്കാര': 'player players', 'പോയിന്റ': 'points purse', 'റിലീസ': 'release', 'ടൈ': 'tie', 'തുല്യ': 'tie equal offer', 'ഭക്ഷണ': 'food lunch breakfast', 'സമയ': 'time schedule', 'വസ്ത്ര': 'dress blazer', 'ഡ്രാഫ്റ്റ': 'draft', 'സഹായി': 'assistant', 'കാറ്റഗറി': 'category', 'വിഭാഗ': 'category', 'നിലനിർത്ത': 'retention retain', 'പകരം': 'replacement', 'പണം': 'cash rupee fee', 'ഫീസ': 'fee', 'രജിസ്ട്രേഷ': 'registration', 'ഗ്രൂപ്പ': 'group ladder', 'ഫൈനൽ': 'final', 'ടൈമർ': 'timer', 'ബിഡ': 'bid', 'വാങ്ങ': 'buy bid', 'കാർഡ': 'warning marking card', 'മുന്നറിയിപ്പ': 'warning', 'പുകവലി': 'smoking conduct', 'ഫോൺ': 'phone device', 'ഇംപാക്ട': 'impact', 'ക്യാപ്റ്റ': 'captain', 'സമ്മാന': 'prize award', 'അവാർഡ': 'award', 'ട്രോഫ': 'trophy award', 'ഗ്രൗണ്ട': 'ground facilities', 'മൈതാന': 'ground', 'സെമി': 'semi-final', 'ക്വാർട്ടർ': 'quarter-final', 'സ്ട്രീമ': 'streaming live', 'ലൈവ': 'live streaming', 'ഓവർ': 'overs bowler', 'ബൗള': 'bowler bowling', 'ബാറ്റ': 'bat batter', 'മഴ': 'rain', 'ജേഴ്സ': 'jersey dress', 'പിച്ച': 'pitch', 'ബൗണ്ടറ': 'boundary ground', 'റേറ്റിംഗ': 'skill rating', 'പ്രായ': 'age youngest emerging', 'ഫിക്സ്ചർ': 'fixture ladder', 'പോയിന്റ് ടേബിൾ': 'points table net run rate', 'വെള്ള': 'water drinking', 'പാർക്കിംഗ': 'parking', 'ഉടമ': 'owner ownership franchise', 'ഓണർ': 'owner ownership franchise', 'ഫ്രാഞ്ചൈസ': 'franchise owner', 'യോഗ്യ': 'eligible eligibility', 'സമുദായ': 'community', 'നമ്പൂതിരി': 'namboodiri community', 'വയസ്സ': 'age', 'ദർശന': 'vision mission', 'ലക്ഷ്യ': 'vision mission', 'കമ്മിറ്റ': 'committee members', 'കോർ': 'core committee members', 'ഉപസമിതി': 'sub committee', 'ആരൊക്കെ': 'members owner', 'ഉപവിഭാഗ': 'sub-groups community', 'പോറ്റി': 'potti community', 'എമ്പ്രാന്തിരി': 'embranthiri community' };
const STOP = new Set('the a an is are was what how many much can will does do i my we our for of to in on at and or if any there with be by it this that which who when where why from as per team get each play'.split(' '));
function context(q, hist) {
  const text = (hist.map((h) => h.q).join(' ') + ' ' + q).toLowerCase();
  let terms = text.replace(/[^a-z0-9\u0D00-\u0D7F+ ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w) && !/[\u0D00-\u0D7F]/.test(w));
  for (const k in GLOSS) if (text.includes(k)) terms = terms.concat(GLOSS[k].split(' '));
  terms = [...new Set(terms.map((t) => t.replace(/(es|s)$/, '')).filter((t) => t.length > 2))];
  const rank = (L, n) => L.map((c, i) => { let s = 0; for (const t of terms) { if (c.l.includes(t)) s += t.length > 5 ? 2 : 1; if (c.head.toLowerCase().includes(t)) s += 2; } return { i, s }; }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, n);
  const sc = rank(CHUNKS, 6), kc = rank(KCHUNKS, 6);
  for (const h of ['1. KNPL-7 at a glance', 'Who to contact']) { const i = KCHUNKS.findIndex((c) => c.head === h || c.head.endsWith('· ' + h + ' (SPOC by topic)')); if (i >= 0 && !kc.some((x) => x.i === i)) kc.push({ i }); }
  return '##### SOURCE 1: KNPL-7 MEGA AUCTION RULE BOOK – REVISION 5 (FINAL) #####\n' + QRG + '\n\n' + sc.map((x) => '### [Rule Book · ' + CHUNKS[x.i].head + ']\n' + CHUNKS[x.i].t).join('\n\n') +
    '\n\n##### SOURCE 2: KNPL-7 KNOWLEDGE BOOK (APPROVED BY THE CORE COMMITTEE) #####\n' + kc.map((x) => '### [Knowledge Book · ' + KCHUNKS[x.i].head + ']\n' + KCHUNKS[x.i].t).join('\n\n');
}

const SCHEMA = { type: 'OBJECT', properties: { found: { type: 'BOOLEAN' }, s1: { type: 'STRING' }, t: { type: 'STRING' }, s2: { type: 'STRING' }, ref: { type: 'STRING' }, more: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['found', 's1', 't', 's2', 'ref', 'more'] };
const call = async (env, m, payload, signal, key) => {
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key || env.GEMINI_API_KEY }, body: payload, signal: signal || AbortSignal.timeout(12000) });
  if (!r.ok) { let em = ''; try { em = ((await r.json()).error || {}).message || ''; } catch (e) {} throw new Error(m + ' ' + r.status + ' ' + em.slice(0, 140)); }
  const j = await r.json(), t = (((j.candidates || [])[0] || {}).content || {}).parts;
  const txt = (t || []).map((p) => p.text || '').join(''), mm = txt.match(/\{[\s\S]*\}/);
  if (!mm) throw new Error(m + ' no json');
  const o = JSON.parse(mm[0]); if (!o.t) throw new Error(m + ' empty');
  if (/[\u0B80-\u0BFF\u0900-\u097F\u0C00-\u0CFF]/.test(o.s1 + o.t + o.s2)) throw new Error(m + ' 400 other script');
  return { found: !!o.found, s1: String(o.s1 || '').slice(0, 200), t: String(o.t || '').slice(0, 1400), s2: String(o.s2 || '').slice(0, 300), ref: tidyRef(o.ref), more: (Array.isArray(o.more) ? o.more : []).slice(0, 3).map((x) => String(x).slice(0, 120)), model: m };
};
const tidyRef = (r) => { r = String(r || '').trim(); if (/^knowledge book/i.test(r)) { const p = r.split(/\s*·\s*/).slice(1).map((x) => x.replace(/^\d+A?\.\s*/, '').replace(/\s*\(.*$/, '').trim()).filter(Boolean); const last = p.length ? p[p.length - 1] : ''; r = 'Knowledge Book' + (last ? ' · ' + (last.length > 34 ? (p[0] || last).slice(0, 34) : last) : ''); } return r.slice(0, 60); };
const norm = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export async function petti(body, env, req, ctx) {
  const q = String(body.q || '').trim().slice(0, 400);
  if (q.length < 2) throw Object.assign(new Error('ചോദ്യം ഒന്ന് type ചെയ്യൂ 🙂'), { user: true });
  if (!env.GEMINI_API_KEY) return { mode: 'bank' };
  if (body.dbg === 'models') { const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': env.GEMINI_API_KEY } }); const j = await r.json(); return { status: r.status, models: (j.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('generateContent')).map((m) => m.name.replace('models/', '')), err: j.error && j.error.message }; }
  const ip = req.headers.get('CF-Connecting-IP') || 'x', now = Date.now(), h = (HITS.get(ip) || []).filter((t) => now - t < 60000);
  if (h.length >= 60) throw Object.assign(new Error('Thuppan-ന് ഒന്ന് ശ്വാസം വിടാൻ ഒരു മിനിറ്റ് തരൂ 😄 പിന്നെ ചോദിക്കൂ.'), { user: true });
  h.push(now); HITS.set(ip, h); if (HITS.size > 5000) HITS.clear();
  const hist = (Array.isArray(body.hist) ? body.hist : []).slice(-3).map((x) => ({ q: String(x.q || '').slice(0, 300), a: String(x.a || '').slice(0, 600) }));
  const ck = new Request('https://petti.cache/v9/' + encodeURIComponent(norm(q)));
  const cache = caches.default;
  if (!hist.length) { const hit = await cache.match(ck); if (hit) return Object.assign(await hit.json(), { mode: 'ai', cached: true }); }
  const contents = [];
  hist.forEach((x) => { contents.push({ role: 'user', parts: [{ text: x.q }] }); contents.push({ role: 'model', parts: [{ text: x.a }] }); });
  contents.push({ role: 'user', parts: [{ text: q }] });
  const SYS = SYSF(context(q, hist));
  const payload = JSON.stringify({ systemInstruction: { parts: [{ text: SYS }] }, contents, generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0.3, maxOutputTokens: 900, thinkingConfig: { thinkingLevel: 'minimal' } } });
  const payload2 = JSON.stringify({ systemInstruction: { parts: [{ text: SYS }] }, contents, generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0.3, maxOutputTokens: 1200 } });
  let out = null; const ac = new AbortController(), t0 = Date.now(), why = [];
  const keys = [env.GEMINI_API_KEY, env.GEMINI_API_KEY_2, env.GEMINI_API_KEY_3].filter(Boolean);
  const left = () => 16000 - (Date.now() - t0);
  outer: for (const key of keys) {
    for (const m of RACE.concat(BACKUP)) {
      if (left() < 2500) break outer;
      const sig = AbortSignal.timeout(Math.min(12000, left()));
      try { out = await call(env, m, payload, sig, key); break outer; }
      catch (e) { why.push(String(e.message)); if (/ 429 /.test(e.message)) continue outer; if (/ 400 /.test(e.message) && left() > 3000) { try { out = await call(env, m, payload2, AbortSignal.timeout(Math.min(12000, left())), key); break outer; } catch (e2) { why.push(String(e2.message)); } } }
    }
  }
  if (out) out.ms = Date.now() - t0;
  if (!out || !out.t) return { mode: 'bank', busy: true, why: why.slice(0, 6) };
  if (!hist.length) ctx.waitUntil(cache.put(ck, new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=21600' } })));
  return Object.assign(out, { mode: 'ai' });
}
