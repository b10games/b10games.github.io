// the ground round the temple's rock: height at each angle (rows, 90 = south) and distance (columns)
const js = 'file://' + process.argv[2] + '/games/time-tree/js/'; const T = await import(js + 'world/sky_terrain.js');
const [cx, cz] = T.FLATS.temple; const ds = [15, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 32, 35, 40, 46, 54, 62, 70, 76];
console.log('ang ' + ds.map(d => String(d).padStart(6)).join(''));
for (let a = 0; a < 360; a += 15) console.log(String(a).padStart(3) + ' ' + ds.map(d => { const h = T.height(cx + Math.cos(a * Math.PI / 180) * d, cz + Math.sin(a * Math.PI / 180) * d); return (h < 0 ? '-' : h.toFixed(1)).padStart(6); }).join(''));
