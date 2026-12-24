// open, dry, fairly level places in the forest age for wandering creatures: far from villages, shrines and roads
import { pathToFileURL } from 'node:url';
const R = process.argv[2] + '/games/time-tree/js/', T = await import(pathToFileURL(R + 'world/forest_terrain.js').href), W = await import(pathToFileURL(R + 'world/forest_world.js').href).catch(() => null);
const P = T.P, camps = W ? W.CAMPS : [], out = [];
const road = T.pathDist || T.roadAt || T.pathAt || null;
for (let x = -1450; x <= 1450; x += 50) for (let z = -1450; z <= 1450; z += 50) {
  let ok = true, lo = 1e9, hi = -1e9; for (let a = 0; a < 12 && ok; a++) for (const r of [0, 9, 18, 27]) { const h = T.height(x + Math.cos(a / 12 * 6.283) * r, z + Math.sin(a / 12 * 6.283) * r); lo = Math.min(lo, h); hi = Math.max(hi, h); if (h < 24.5) ok = false; }
  if (!ok || hi - lo > 5) continue;
  let near = 1e9, who = ''; for (const k in P) { const p = P[k]; if (p && p.x !== undefined) { const d = Math.hypot(p.x - x, p.z - z); if (d < near) { near = d; who = k; } } } for (const c of camps) { const d = Math.hypot(c.x - x, c.z - z); if (d < near) { near = d; who = c.id; } }
  if (near < 190) continue; out.push([x, z, Math.round(near), who, +(hi - lo).toFixed(1), Math.round(lo), Math.round(Math.hypot(x - P.village.x, z - P.village.z))]);
}
console.log(Object.keys(T).join(' ')); console.log(out.length); for (const o of out) console.log(o.join('  '));
