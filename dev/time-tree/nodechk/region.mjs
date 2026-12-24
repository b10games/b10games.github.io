// which region a spot lies in, and a small map of the region names round a point
const root = process.argv[2] + '/games/time-tree/js/world/'; const T = await import(root + 'forest_terrain.js');
console.log(JSON.stringify(T.REGION_NAMES)); const pts = { cinderbriar: [-1006, -423], mossmother: [-1107, 828], harvestmoon: [-695, -822], tidebreaker: [716, 780], hush: [-1040, 138], hall: [803, -674] };
for (const k in pts) console.log(k, pts[k].join(','), T.regionAt(...pts[k]), T.regionName(...pts[k]));
const L = {}; let n = 0; for (let z = 200; z <= 1300; z += 50) { let s = String(z).padStart(5) + ' '; for (let x = -1500; x <= -300; x += 50) { const r = T.regionAt(x, z); s += (L[r] || (L[r] = 'abcdefghijklmnopq'[n++])) + ' '; } console.log(s); } console.log(JSON.stringify(L));
