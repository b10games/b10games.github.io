const root = process.argv[2]; const T = await import(`file://${root}/games/time-tree/js/world/sky_terrain.js`);
const I = T.BYID.galewatch; let s = '';
for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, r = T.rimAt(I, a); s += `${(a * 180 / Math.PI).toFixed(0)}°:${r.toFixed(1)} `; } console.log(s);
for (let z = -166; z <= -110; z += 4) { let l = z + ': '; for (let x = 644; x <= 700; x += 4) { const h = T.height(x, z); l += (h > -100 ? h.toFixed(1) : '  .  ') + ' '; } console.log(l); }
