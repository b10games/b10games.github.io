const root = process.argv[2]; const T = await import(root + '/games/time-tree/js/world/forest_terrain.js');
const CX = 150, CZ = 880, D = Math.PI / 180, dirTo = (x, z) => { const dx = x - CX, dz = z - CZ, l = Math.hypot(dx, dz); return [dx / l, dz / l]; };
const ST = { W: dirTo(40, 830), N: dirTo(140, 720), E: dirTo(330, 830), S: dirTo(158, 940) }, along = (st, s, side = 0) => { const [dx, dz] = ST[st]; return [CX + dx * s + dz * side, CZ + dz * s - dx * side].map(v => +v.toFixed(1)); };
const W = 22, h = (x, z) => +(T.height(x, z) - W).toFixed(2);
console.log('E end', along('E', 64), 'S end', along('S', 56), 'S 70', along('S', 70), 'S 85', along('S', 85));
console.log('old jetty', [216, 218, 220, 222, 224, 226, 228, 230, 232].map(x => x + ':' + h(x, 806)).join(' '));
for (const z of [838, 842, 845, 848]) console.log('jetty z', z, [214, 216, 218, 220, 222, 224, 226, 228, 230, 232, 234, 236].map(x => x + ':' + h(x, z)).join(' '));
for (const z of [878, 882, 886, 890]) console.log('mill z', z, [224, 228, 230, 232, 234, 236, 238, 240, 242, 244, 246, 248, 250, 252].map(x => x + ':' + h(x, z)).join(' '));
for (const [x, z] of [[136, 944], [136, 962], [148, 944], [148, 962], [172, 940], [182, 940], [172, 955], [182, 955], [160, 960], [150, 990], [185, 985]]) console.log('field', x, z, h(x, z));
