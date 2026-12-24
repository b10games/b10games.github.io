// flat dry places in Gloomfen near the city blocks of the Lowlines (same x, z in both ages)
const R = process.argv[2] + '/games/time-tree/js/'; const F = await import(R + 'world/forest_terrain.js'); const keys = Object.keys(F); console.log(keys.join(' '));
const h = F.height, FEN = F.FEN_Y; const L = [];
for (let x = -1260; x <= -960; x += 4) for (let z = -260; z <= 200; z += 4) { const y = h(x, z); if (y < FEN + 0.35) continue; let bump = 0, wet = 0; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832; for (const r of [3, 6, 10, 13]) { const q = h(x + Math.cos(a) * r, z + Math.sin(a) * r); if (r < 4) bump = Math.max(bump, Math.abs(q - y)); if (q < FEN - 0.3) wet++; if (Math.abs(q - y) > 2.2) wet += 2; } } if (bump < 0.5) L.push([wet, x, z, +(y - FEN).toFixed(2), +bump.toFixed(2)]); }
L.sort((a, b) => a[0] - b[0]); console.log(L.length); for (const l of L.slice(0, 40)) console.log(l.join('  '));
