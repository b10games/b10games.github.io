// Which way leads from isle to isle in the Sky Isles? Works out every flight an ordinary Sprig can make on the leaf
// (no armor, some stamina kept back) and writes js/world/sky_ways.js for the guide (js/game/sky_guide.js).
//   node tools/skyways.mjs            write the file
//   node tools/skyways.mjs --check    does the file still fit the isles? (run it after moving an island, a stone or rising air)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, '../js/world/sky_ways.js');
const T = await import(path.join(HERE, '../js/world/sky_terrain.js'));
const SPEED = 9.5, FALL = 2.4, COST = 2.6, USE = 84;      // (actors/player.js: how fast and how steep the leaf glides, what it costs; stamina used at most)
const isles = T.ISLANDS.filter(I => !I.small).map(I => ({ id: I.id, x: I.x, z: I.z, r: I.r, rmax: I.rmax, on: (x, z) => { const h = T.islandAt(x, z); return !!h && h.I === I && h.u < 0.985; }, y: (x, z) => T.height(x, z), I }));
// (one place that is no island: the golden dome of the temple)
const D = T.DOME; isles.push({ id: 'dome', x: D[0], z: D[1], r: D[2], rmax: D[2], on: (x, z) => Math.hypot(x - D[0], z - D[1]) < D[2] * 0.6, y: () => D[3], dome: true });
const rim = (I, f) => { const L = []; for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, r = T.rimAt(I, a) * f, x = I.x + Math.cos(a) * r, z = I.z + Math.sin(a) * r; L.push([x, z, T.height(x, z)]); } return L; };
const EDGE = {}; for (const A of isles) if (!A.dome) EDGE[A.id] = [...rim(A.I, 0.97), ...rim(A.I, 0.85)];
// gliding from (x, z, y): where on B is it best to land, and with how many metres of height to spare?
function land(x, z, y, B, st) {
  let best = null; const N = B.dome ? 0 : 3;
  for (let k = -N; k <= N; k++) {
    const a = Math.atan2(B.z - z, B.x - x), tx = B.x - Math.sin(a) * B.r * k * 0.2, tz = B.z + Math.cos(a) * B.r * k * 0.2, L = Math.hypot(tx - x, tz - z), ux = (tx - x) / L, uz = (tz - z) / L;
    for (let d = Math.max(0, L - B.rmax - 4); d < L + 2; d += 1.5) {
      const t = d / SPEED; if (t * COST > st) break; const X = x + ux * d, Z = z + uz * d; if (!B.on(X, Z)) continue;
      const m = y - FALL * t - B.y(X, Z); if (!best || m > best.m) best = { m, st: t * COST, x: X + ux * 5, z: Z + uz * 5 }; if (m < 0) break;
    }
  }
  return best;
}
const AIR = [], GLIDES = [], n = v => Math.round(v);
T.UPDRAFTS.forEach(([ux, uz, r, top], i) => {
  for (const A of isles) {
    if (A.dome) continue; let e = null;      // (how to get from A into the column)
    for (const [x, z, y] of EDGE[A.id]) { const d = Math.max(0, Math.hypot(x - ux, z - uz) - r * 0.8), yy = y + 3 - d / SPEED * FALL; if (yy > T.height(ux, uz) + 2 && yy < top - 50 && (!e || d < e.d)) e = { d, st: d / SPEED * COST, y: yy, x, z }; }
    if (A.on(ux, uz)) e = { d: 0, st: 0, y: T.height(ux, uz), x: ux, z: uz };
    if (!e || e.st > USE * 0.6) continue; const rise = Math.max(0, top - 12 - e.y) / 11 * 0.6;
    for (const B of isles) { if (B === A) continue; const g = land(ux, uz, top - 12, B, USE - e.st - rise); if (g && g.m > 4) AIR.push([A.id, i, B.id, n(g.m), n(e.st + rise + g.st), n(e.x), n(e.z), n(g.x), n(g.z)]); }
  }
});
for (const A of isles) for (const B of isles) {
  if (A === B || A.dome || B.dome) continue; const L = Math.hypot(A.x - B.x, A.z - B.z); if (L - A.rmax - B.rmax > USE / COST * SPEED) continue;
  let g = null; for (const [x, z, y] of EDGE[A.id]) { if (Math.hypot(x - B.x, z - B.z) > L) continue; const q = land(x, z, y + 2.9, B, USE); if (q && (!g || q.m > g.m)) { g = q; g.fx = x; g.fz = z; } }
  if (g && g.m > 4) GLIDES.push([A.id, B.id, n(g.m), n(g.st), n(g.fx), n(g.fz), n(g.x), n(g.z)]);
}
const q = v => typeof v === 'string' ? `'${v}'` : v, rows = L => { const o = []; let l = '  '; for (const e of L) { const s = '[' + e.map(q).join(', ') + '], '; if (l.length + s.length > 128) { o.push(l.trimEnd()); l = '  '; } l += s; } o.push(l.trimEnd().replace(/,$/, '')); return o.join('\n'); };
const text = `// The flights an ordinary Sprig can make on the leaf, isle by isle. Written by tools/skyways.mjs: run it again when an
// island or a column of rising air moves (do not change this file by hand).
// from isle, column of rising air (UPDRAFTS), to isle, metres to spare, stamina used, where to leave the edge, where to land
export const AIR = [
${rows(AIR)}
];
// from isle, to isle, metres to spare, stamina used, where to leave the edge, where to land
export const GLIDES = [
${rows(GLIDES)}
];
`;
if (process.argv.includes('--check')) { const ok = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text; console.log(ok ? 'sky_ways.js fits the isles' : 'BAD sky_ways.js is old: run node tools/skyways.mjs'); process.exitCode = ok ? 0 : 1; }
else { fs.writeFileSync(OUT, text); console.log(AIR.length + ' flights by rising air, ' + GLIDES.length + ' plain ones, ' + text.length + ' letters'); }
