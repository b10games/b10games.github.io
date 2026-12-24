// node nodechk/hmap.mjs <root> x0,x1,z0,z1,step   heights as a table (water shown as ~)
const [root, box] = process.argv.slice(2); const T = await import('file://' + root + '/games/time-tree/js/world/forest_terrain.js'); const [x0, x1, z0, z1, st] = box.split(',').map(Number);
let h = '      '; for (let x = x0; x <= x1; x += st) h += String(x).padStart(5); console.log(h);
for (let z = z0; z <= z1; z += st) { let r = String(z).padStart(5) + ' '; for (let x = x0; x <= x1; x += st) { const y = T.height(x, z); r += (y < T.LAKE_Y && Math.hypot((x - 880) / 330, (z - 620) / 260) < 1.1 ? '~' + y.toFixed(0) : y.toFixed(0)).padStart(5); } console.log(r); }
