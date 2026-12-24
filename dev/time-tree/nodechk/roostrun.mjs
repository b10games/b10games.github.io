import { pathToFileURL } from 'node:url'; const R = process.argv[2]; const T = await import(pathToFileURL(R + '/games/time-tree/js/world/sky_terrain.js').href);
const N = [-985, -905], g = 1.02;
for (const da of [-1.2, -0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9, 1.2]) { const a = g + da, o = []; for (let d = 16; d <= 100; d += 6) { const h = T.height(N[0] + Math.cos(a) * d, N[1] + Math.sin(a) * d); o.push(h < -100 ? '  --' : (h - 392.2).toFixed(1).padStart(4)); } console.log((da >= 0 ? ' ' : '') + da.toFixed(1), o.join(' ')); }
