/* XRIDE Green Commuter: reads the journey date and time from a bus / train ticket photo with the free Gemini API
 * (same keys as Samshayappetti). Runs in the Worker before the request reaches the Durable Object; the page cannot set it. */
const MODELS = ['gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-flash-latest'];
const SCHEMA = { type: 'OBJECT', properties: {
  is_ticket: { type: 'BOOLEAN' }, kind: { type: 'STRING' }, date: { type: 'STRING' }, time: { type: 'STRING' },
  from: { type: 'STRING' }, to: { type: 'STRING' }, fare: { type: 'STRING' } }, required: ['is_ticket', 'date', 'time'] };
const PROMPT = 'This photo should be a public transport ticket from Keralam, India (KSRTC / private bus ETM ticket, Kochi Metro, railway UTS / journey ticket). ' +
  'Read it and return JSON: is_ticket (true only if it is a bus, train or metro ticket), kind ("bus", "train", "metro" or "other"), ' +
  'date = the journey or issue date as YYYY-MM-DD (empty if not printed or not readable), time = the issue or journey time as 24-hour HH:MM (empty if not readable), ' +
  'from and to = boarding and destination stops if printed, fare = amount if printed. Do not guess: leave a field empty when it is not clearly printed.';
export async function readTicket(env, img) {
  const keys = [env.GEMINI_API_KEY, env.GEMINI_API_KEY_2, env.GEMINI_API_KEY_3].filter(Boolean);
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(img || ''));
  if (!keys.length || !m) return { read: false, why: 'no reader' };
  const payload = JSON.stringify({ contents: [{ role: 'user', parts: [{ inlineData: { mimeType: m[1], data: m[2] } }, { text: PROMPT }] }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0, maxOutputTokens: 300 } });
  const t0 = Date.now();
  for (const key of keys) for (const model of MODELS) {
    if (Date.now() - t0 > 14000) return { read: false, why: 'timeout' };
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: payload, signal: AbortSignal.timeout(9000) });
      if (r.status === 429) break; if (!r.ok) continue;
      const j = await r.json(), txt = ((((j.candidates || [])[0] || {}).content || {}).parts || []).map((p) => p.text || '').join(''), mm = txt.match(/\{[\s\S]*\}/);
      if (!mm) continue;
      const o = JSON.parse(mm[0]);
      const date = /^\d{4}-\d{2}-\d{2}$/.test(o.date || '') ? o.date : '', time = /^([01]?\d|2[0-3]):[0-5]\d$/.test(o.time || '') ? o.time.padStart(5, '0') : '';
      const cl = (s) => String(s || '').replace(/[<>\u0000-\u001f]/g, ' ').trim().slice(0, 40);
      return { read: true, ticket: !!o.is_ticket, kind: cl(o.kind), date, time, from: cl(o.from), to: cl(o.to), fare: cl(o.fare) };
    } catch (e) { /* next model */ }
  }
  return { read: false, why: 'busy' };
}
