// do the smiths' own talks get the new choice, and does every line id that is used exist?
globalThis.document = globalThis.document || { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => (t[k] = v, true) }) }) };
globalThis.window = globalThis.window || globalThis; globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
import { readdirSync } from 'node:fs';
const R = process.argv[2] + '/games/time-tree/js/game/', S = await import(R + 'story.js');
for (const f of readdirSync(R).filter(f => /story|city_talk|city_rides|sky_people|city_people/.test(f))) { await import(R + f); console.log('loaded', f); }
const A = await import(R + 'arms_story.js'); A.hookArmsTalk();
for (const id of ['corra_0', 'corra_wait', 'corra_idle', 'rook_wait', 'rook_idle', 'rook_board', 'bramble_idle', 'hazel_rest']) { const L = S.LINES[id]; console.log(id, L ? (L.c || []).map(c => typeof c.t === 'function' ? '(fn)' : c.t + ' -> ' + (c.n || 'end')) : 'MISSING'); }
let miss = 0; for (const id in S.LINES) { const L = S.LINES[id]; for (const n of [L.n, L.else, ...(Array.isArray(L.c) ? L.c.map(c => c.n) : [])]) if (typeof n === 'string' && !S.LINES[n]) { miss++; console.log('no line', n, '(from', id + ')'); } const c = Array.isArray(L.c) ? L.c.length : 0; if (c > 4) console.log('more than four choices:', id, c, (L.c.filter(q => q.if).length) + ' of them with a condition'); }
console.log('lines', Object.keys(S.LINES).length, 'missing', miss);
