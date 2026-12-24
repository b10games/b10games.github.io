// the ground along a line from a resting place: args root, era module (sky|forest|city), x, z, face
const R = process.argv[2] + '/games/time-tree/js/', T = await import(R + 'world/' + process.argv[3] + '_terrain.js'), x = +process.argv[4], z = +process.argv[5], f = +process.argv[6]; const h = T.height || T.heightAt;
for (const a of [0, 0.5, -0.5, Math.PI]) console.log('turned', a.toFixed(1), [-6, 0, 4, 8, 12, 16, 20, 24, 28, 34, 40].map(d => d + ':' + h(x + Math.sin(f + a) * d, z + Math.cos(f + a) * d).toFixed(1)).join('  '));
