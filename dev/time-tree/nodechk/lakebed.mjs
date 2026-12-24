const T = await import(process.argv[2] + '/games/time-tree/js/world/forest_terrain.js'); let low = 1e9, at = null; const rows = [];
for (let z = 340; z <= 900; z += 35) { let r = String(z).padStart(4) + ' '; for (let x = 560; x <= 1240; x += 34) { const h = T.height(x, z); if (h < low) { low = h; at = [x, z]; } r += (h > 8 ? '   .' : String(Math.round(8 - h)).padStart(4)); } rows.push(r); }
console.log('x from 560 step 34; depth in metres'); console.log(rows.join('\n')); console.log('deepest', (8 - low).toFixed(1), at);
