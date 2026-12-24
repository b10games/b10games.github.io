// does a story file overwrite a line, a quest, a name or an item that another one has already made?  node --import … linesclash.mjs <root>
import fs from 'node:fs';
const G = process.argv[2] + '/games/time-tree/js/game/', S = await import(G + 'story.js'), QM = await import(G + 'quests.js'), IT = await import(G + 'items.js');
const T = { LINES: S.LINES, QUESTS: QM.QUESTS, NAMES: S.NAMES || {}, ITEMS: IT.ITEMS || {} }, snap = {}, by = {}; for (const k in T) { snap[k] = new Map(Object.entries(T[k])); for (const id in T[k]) by[k + id] = 'story.js'; }
let n = 0; for (const f of fs.readdirSync(G).filter(f => f.endsWith('.js')).sort()) { let M; try { M = await import(G + f); } catch (e) { console.log('cannot load', f, e.message.slice(0, 90)); continue; }
  for (const k in T) for (const id in T[k]) { const was = snap[k].get(id), now = T[k][id]; if (was === undefined) by[k + id] = f; else if (was !== now) { n++; console.log(k, id, ': made by', by[k + id], ', written over by', f); } snap[k].set(id, now); } }
// (what an import cannot see: the same name twice in one file)
for (const f of fs.readdirSync(G).filter(f => f.endsWith('.js'))) { const s = fs.readFileSync(G + f, 'utf8'), seen = {}; for (const m of s.matchAll(/(?:^|[\s;])say\('([a-z0-9_]+)'/g)) { if (seen[m[1]]) { n++; console.log('twice in', f, m[1]); } seen[m[1]] = 1; } }
console.log('clashes', n, 'lines', Object.keys(T.LINES).length, 'quests', Object.keys(T.QUESTS).length);
