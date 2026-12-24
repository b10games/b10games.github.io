const T = await import(process.argv[2] + '/games/time-tree/js/world/forest_terrain.js'); if (T.init) T.init();
const [x0, x1, z0, z1, st] = (process.argv[3] || '700,1000,500,760,12').split(',').map(Number); let l = '      '; for (let x = x0; x <= x1; x += st) l += String(x).padStart(6); console.log(l);
for (let z = z0; z <= z1; z += st) { let s = String(z).padStart(5) + ' '; for (let x = x0; x <= x1; x += st) s += T.height(x, z).toFixed(1).padStart(6); console.log(s); }
