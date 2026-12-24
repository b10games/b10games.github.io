// the ground along a bridge near its ends: node … ends.mjs <root> <bridge>
const T = await import(process.argv[2] + '/games/time-tree/js/world/sky_terrain.js'); const [ax, az, bx, bz, a, b] = T.BRIDGES[+process.argv[3]], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L; console.log(a, b, L.toFixed(1));
for (const e of [0, 1]) console.log(e ? b : a, Array.from({ length: 13 }, (_, i) => { const s = i * 1 - 4, S = e ? L - s : s, x = ax + ux * S, z = az + uz * S; return s + ':' + T.height(x, z).toFixed(1); }).join(' '));
