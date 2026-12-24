const T = await import(process.argv[2] + '/games/time-tree/js/world/sky_terrain.js');
const A = T.BYID.sunfield, B = T.BYID.rookgate, C = T.BYID.rookery;
for (const [I, J] of [[A, B], [B, A], [B, C], [C, B]]) { const w = Math.atan2(J.z - I.z, J.x - I.x), r = T.rimAt(I, w); console.log(I.id, '->', J.id, 'rim', (I.x + Math.cos(w) * r).toFixed(1), (I.z + Math.sin(w) * r).toFixed(1), 'height 4 m in', T.height(I.x + Math.cos(w) * (r - 4), I.z + Math.sin(w) * (r - 4)).toFixed(1), '8 m in', T.height(I.x + Math.cos(w) * (r - 8), I.z + Math.sin(w) * (r - 8)).toFixed(1), 'dir', Math.cos(w).toFixed(3), Math.sin(w).toFixed(3)); }
for (const b of T.BRIDGES.slice(-2)) console.log(b.map(v => typeof v === 'number' ? v.toFixed(1) : v).join(' '));
