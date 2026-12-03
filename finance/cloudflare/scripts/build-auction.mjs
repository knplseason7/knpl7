// Copies the shared auction rules + data into the Worker (run after editing auction/engine.js or auction/data.json).
import fs from 'node:fs';
const root = new URL('../../../auction/', import.meta.url);
const eng = fs.readFileSync(new URL('engine.js', root), 'utf8').replace(/\nif \(typeof module[^\n]*\n?$/, '\n');
fs.writeFileSync(new URL('../src/auction-engine.js', import.meta.url), '/* GENERATED from auction/engine.js – do not edit */\n' + eng + '\nexport default KEngine;\n');
// the server only needs what the rules use – insights (stats, form, highlights) stay on the pages, so the room stays light
const full = JSON.parse(fs.readFileSync(new URL('data.json', root), 'utf8'));
const data = JSON.stringify({ teams: full.teams.map((t) => ({ n: t.n, c: t.c, init: t.init })), players: full.players.map((p) => ({ id: p.id, n: p.n, c: p.c, s: p.s })) });
fs.writeFileSync(new URL('../src/auction-data.js', import.meta.url), '/* GENERATED from auction/data.json – do not edit */\nexport default ' + data + ';\n');
console.log('auction engine + data copied');
