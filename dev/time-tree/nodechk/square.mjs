const R = process.argv[2] + '/games/time-tree/js/';
const T = await import(R + 'world/forest_terrain.js');
console.log('centre', T.height(150, 880).toFixed(2));
for (let r = 2; r <= 16; r += 2) console.log(String(r).padStart(3), [0, 45, 90, 135, 180, 225, 270, 315].map(d => T.height(150 + Math.cos(d * Math.PI / 180) * r, 880 + Math.sin(d * Math.PI / 180) * r).toFixed(2)).join('  '));
console.log('further out'); for (let r = 18; r <= 36; r += 3) console.log(String(r).padStart(3), [0, 45, 90, 135, 180, 225, 270, 315].map(d => T.height(150 + Math.cos(d * Math.PI / 180) * r, 880 + Math.sin(d * Math.PI / 180) * r).toFixed(2)).join('  '));
