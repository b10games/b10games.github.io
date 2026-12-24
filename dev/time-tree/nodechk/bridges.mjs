// how steep the bridges of the Sky Isles are: node … bridges.mjs <root>
const T = await import(process.argv[2] + '/games/time-tree/js/world/sky_terrain.js');
for (const [ax, az, bx, bz, a, b] of T.BRIDGES) { const L = Math.hypot(bx - ax, bz - az), h = T.height(bx, bz) - T.height(ax, az), sag = L * 0.045, seg = Math.max(2, Math.round(L / 2.4)); console.log(a.padEnd(11), b.padEnd(11), 'long', L.toFixed(0).padStart(3), 'rise', h.toFixed(1).padStart(6), 'slope', (h / L).toFixed(2).padStart(5), 'old step', (Math.abs(h) / seg).toFixed(2), 'steepest', ((Math.abs(h) + 4 * sag) / L).toFixed(2)); }
