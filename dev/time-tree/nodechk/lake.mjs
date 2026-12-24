// why the anchor by the lake finds no place: what is wrong with each spot round it
const root = process.argv[2] + '/games/time-tree/js/world/'; const T = await import(root + 'forest_terrain.js'); console.log(Object.keys(T).join(' ')); const h = T.height, L = T.LAKE_Y; const x0 = 1010, z0 = 760;
for (let z = 700; z <= 840; z += 10) { let s = String(z).padStart(5) + ' '; for (let x = 930; x <= 1100; x += 10) s += (h(x, z) - L).toFixed(1).padStart(6); console.log(s); }
