// Aerie's ground: how much of it is too steep to walk on, and how much the ground under each house differs in height
import { pathToFileURL } from 'node:url';
const T = await import(pathToFileURL(process.argv[2] + '/games/time-tree/js/world/sky_terrain.js').href), I = T.BYID.aerie;
let n = 0, st = 0, mx = 0; for (let x = I.x - 170; x <= I.x + 170; x += 1.5) for (let z = I.z - 170; z <= I.z + 170; z += 1.5) { const h = T.islandAt(x, z); if (!h || h.I !== I || h.u > 0.86) continue; const e = 0.6, a = (T.height(x + e, z) - T.height(x - e, z)) / 1.2, b = (T.height(x, z + e) - T.height(x, z - e)) / 1.2, s = Math.hypot(a, b); n++; if (1 / Math.hypot(1, s) < 0.64) st++; mx = Math.max(mx, s); }
console.log('points', n, 'too steep', st, 'steepest', mx.toFixed(2));
