// Copies the shared auction rules + data into the Worker (run after editing auction/engine.js or auction/data.json).
import fs from 'node:fs';
const root = new URL('../../../auction/', import.meta.url);
const eng = fs.readFileSync(new URL('engine.js', root), 'utf8').replace(/\nif \(typeof module[^\n]*\n?$/, '\n');
fs.writeFileSync(new URL('../src/auction-engine.js', import.meta.url), '/* GENERATED from auction/engine.js – do not edit */\n' + eng + '\nexport default KEngine;\n');
const data = fs.readFileSync(new URL('data.json', root), 'utf8');
fs.writeFileSync(new URL('../src/auction-data.js', import.meta.url), '/* GENERATED from auction/data.json – do not edit */\nexport default ' + data + ';\n');
console.log('auction engine + data copied');
