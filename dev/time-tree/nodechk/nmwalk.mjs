// everything Orin can say on the next morning: missing lines, empty texts, odd asterisks, more than four answers
const root = process.argv[2] + '/games/time-tree/js/'; const show = process.argv[3] === 'show';
globalThis.window = globalThis; globalThis.document = { getElementById: () => ({ classList: { add() {}, remove() {} }, style: {} }), createElement: () => ({ getContext: () => ({}), style: {} }) }; globalThis.localStorage = { getItem: () => null, setItem() {} };
const S = await import(root + 'game/story.js'), T = await import(root + 'game/morning_talk.js'); await import(root + 'game/end_story.js'); T.hookMorningTalk();
let bad = 0, n = 0; const seen = new Set(), err = (id, m) => { bad++; console.log('BAD', id, m); };
function world(o) {
  const g = { prog: { flags: { homecoming: 1, nextMorning: 1, ...o.flags }, end: { done: 1, days: o.days, kept: o.kept || {} }, items: {}, quests: {} }, sky: { time: o.h }, era: { id: 'end', free: true, morning: { orin: { seat: o.seat ? {} : null, nap: o.nap, want: null, standUp() { this.seat = null; }, awake: 0 } }, portal: { x: 0, z: 306, gy: 1 } }, hud: { item() {}, toast() {} }, bus: { emit() {} }, quests: { state: () => -1, start() {}, advance() {} }, invite: { B: { go() {} }, who: { pos: {} } }, combat: { heal() {} }, player: {} };
  globalThis.__app = g; return g;
}
const val = (v, g) => typeof v === 'function' ? v(g) : v;
function walk(g, id, depth, path) {
  if (depth > 9) return; let L = S.LINES[id]; if (!L) return err(id, 'no such line, from ' + path); if (L.if && !L.if(g)) { if (L.else) return walk(g, L.else, depth, path); return; } if (L.do) L.do(g, {});
  const t = val(L.t, g); n++; if (typeof t !== 'string' || !t.trim()) err(id, 'no text'); else { if ((t.match(/\*/g) || []).length % 2) err(id, 'asterisks: ' + t); if (/undefined|NaN|\[object/.test(t)) err(id, t); if (t.replace(/\*/g, '').length > 300) err(id, 'long ' + t.length + ': ' + t); if (show && !seen.has(id + t)) { seen.add(id + t); console.log(id.padEnd(9), t); } }
  const C = (L.c || []).filter(c => !c.if || c.if(g)); if (C.length > 4) err(id, C.length + ' answers'); if (L.c && !C.length) err(id, 'no answers left');
  for (const c of C) { const q = val(c.t, g); if (typeof q !== 'string' || !q.trim() || (q.match(/\*/g) || []).length % 2) err(id, 'answer ' + q); if (c.n !== undefined && !S.LINES[c.n]) err(id, 'answer goes to ' + c.n); if (show && depth < 9 && !seen.has('c' + id + q)) { seen.add('c' + id + q); console.log('          > ' + q); } }
  for (const c of C) if (c.n) { const a = JSON.stringify(g.prog), k = g.era.morning.orin.seat; if (c.do) c.do(g, {}); if (!visited.has(c.n + depth)) { visited.add(c.n + depth); walk(g, c.n, depth + 1, path + ' > ' + id); } g.prog = JSON.parse(a); g.era.morning.orin.seat = k; } else if (c.do) { const a = JSON.stringify(g.prog); c.do(g, {}); g.prog = JSON.parse(a); }
  if (L.after) L.after(g); if (L.n && !S.LINES[L.n]) err(id, 'goes to ' + L.n);
}
let visited = new Set();
const flagSets = [{}, { oldOrin: 1 }, { pipSoup: 1, aegisPost: 1 }, { pipSoup: 2, oldOrin: 1, toldEggs: 1 }]; const all = {}; for (let i = 0; i < 12; i++) all['k' + i] = 1;
for (const days of [1, 2, 6, 7, 12, 21, 40, 77]) for (const h of [3, 4.5, 9, 18.5, 22]) for (const f of flagSets) for (const seat of [0, 1]) for (const nap of [0, 1]) { const g = world({ days, h, flags: f, seat, nap, kept: days > 20 ? all : { apple: 1 } }); visited = new Set(); walk(g, S.TALK.endorin(g), 0, 'start'); }
for (const h of [4, 9]) { const g = world({ days: 1, h }); delete g.prog.flags.nextMorning; visited = new Set(); const id = S.TALK.endorin(g); if (id !== 'nm_1') err(id, 'first'); walk(g, id, 0, 'first'); walk(g, 'nm_gift', 0, 'gift'); }
walk(world({ days: 1, h: 9 }), S.TALK.teabird(), 0, 'bird');
// the book: every page
for (let d = 1; d < 90; d++) { const t = T.ENTRY(d); if (t === undefined || (d !== 6 && !t)) err('entry ' + d, t); else if ((t.match(/\*/g) || []).length % 2) err('entry ' + d, t); }
// all topics come up, one after the other
{ const g = world({ days: 3, h: 10, flags: { oldOrin: 1 } }), got = []; for (let i = 0; i < 12; i++) { const L = S.LINES.nm_more; L.do(g); const c = L.c.filter(c => !c.if || c.if(g)); got.push(c[0].n); c[0].do && c[0].do(g); if (c[0].n === 'nm_eggs') g.prog.flags.toldEggs = 1; } console.log('topics', got.join(' ')); }
// what he says to the sea
for (const h of [5, 10, 18, 22]) { const g = world({ days: 3, h }), s = { said: [] }, L = []; for (let i = 0; i < 12; i++) { const t = T.idleWords(g, s); if (t) { L.push(t); if ((t.match(/\*/g) || []).length % 2) err('idle', t); } } if (new Set(L.slice(0, 4)).size < 4) err('idle', 'repeats at ' + h); }
console.log(n + ' texts, faults ' + bad);
