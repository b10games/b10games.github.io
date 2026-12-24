// how high the ground is round the ancient Tree in Neon City, going out from its middle
const root = process.argv[2];
const T = await import(root + '/games/time-tree/js/world/city_terrain.js');
const P = T.P.plaza; console.log('plaza', JSON.stringify(P), 'tree', JSON.stringify(T.P.tree || null));
for (const a of [0.9, 3.0, 5.1, 0, 1.5]) console.log('angle', a, [20, 40, 50, 60, 70, 80, 90, 100, 110, 120, 140, 160].map(r => r + ':' + T.height(P.x + Math.cos(a) * r, P.z + Math.sin(a) * r).toFixed(1)).join('  '));
