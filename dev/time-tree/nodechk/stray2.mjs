import { pathToFileURL } from 'node:url';
const R = process.argv[2] + '/games/time-tree/js/', T = await import(pathToFileURL(R + 'world/forest_terrain.js').href);
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const roads = T.ROADS.map(r => r.pts || r.points || r.p || r); const rd = (x, z) => { let b = 1e9; for (const r of roads) for (let i = 0; i + 1 < r.length; i++) b = Math.min(b, seg(x, z, r[i], r[i + 1])); return Math.round(b); };
for (const [x, z] of JSON.parse(process.argv[3])) { const g = T.growth(x, z, T.height(x, z), 1); console.log(x, z, 'h', T.height(x, z).toFixed(1), JSON.stringify(T.regionName(x, z)), 'road', rd(x, z), 'growth', JSON.stringify(g).slice(0, 160)); }
