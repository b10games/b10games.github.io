// how long it takes to cook every sound, and how much memory they fill: node cookall.mjs <folder>
const K = await import(process.argv[2] + '/games/time-tree/js/audio/kitchen.js');
let n = 0, t0 = performance.now(), L = []; for (const name of K.NAMES) { const t = performance.now(), v = K.cook(name, 32000), s = v.reduce((a, x) => a + x.length, 0); n += s; L.push([name, performance.now() - t, s / 32000, v.length]); }
console.log(K.NAMES.length, 'sounds', (n / 32000).toFixed(0), 's of sound', (n * 4 / 1e6).toFixed(0), 'MB', ((performance.now() - t0) / 1000).toFixed(1), 's to cook'); L.sort((a, b) => b[1] - a[1]); console.log(L.slice(0, 12).map(x => `${x[0]} ${x[1].toFixed(0)}ms ${x[2].toFixed(1)}s`).join(' | '));
