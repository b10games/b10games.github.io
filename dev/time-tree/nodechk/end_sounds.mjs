// cook the weapons' sounds: length, loudness, clicks at the ends, broken numbers, time
const R = process.argv[2] + '/games/time-tree/js/audio/', K = await import(R + 'kitchen.js'), { endSounds: armSounds } = await import(R + 'kitchen_end.js');
const names = Object.keys(armSounds(new Proxy({}, { get: () => () => new Float32Array(1) }), new Proxy({}, { get: () => () => new Float32Array(1) }))); let T = 0, sec = 0, bad = 0;
for (const n of names) {
  const t = Date.now(), v = K.cook(n, 32000), ms = Date.now() - t; T += ms; for (const y of v) sec += y.length / 32000; const x = v[0]; let pk = 0, s = 0, b = 0, dc = 0; for (const a of x) { if (!Number.isFinite(a)) b++; pk = Math.max(pk, Math.abs(a)); s += a * a; dc += a; } bad += b;
  const seg = [], k = Math.floor(x.length / 8); for (let i = 0; i < 8; i++) { let e = 0; for (let j = i * k; j < (i + 1) * k; j++) e += x[j] * x[j]; seg.push(Math.sqrt(e / k).toFixed(2)); }
  let mx = 0; const w = 1600; for (let i = 0; i + w < x.length; i += 400) { let e = 0; for (let j = i; j < i + w; j++) e += x[j] * x[j]; mx = Math.max(mx, Math.sqrt(e / w)); }
  // brightness: how fast the wave moves compared with how big it is
  let dd = 0; for (let i = 1; i < x.length; i++) dd += (x[i] - x[i - 1]) ** 2; const br = Math.sqrt(dd / s) * 32000 / (2 * Math.PI);
  console.log(n.padEnd(13), v.length + 'x', (x.length / 32000).toFixed(2) + 's', 'peak', pk.toFixed(2), 'loud', mx.toFixed(2), 'hz', String(Math.round(br)).padStart(5), 'end', x[x.length - 1].toFixed(3), 'dc', (dc / x.length).toFixed(3), b ? 'BAD ' + b : '', '|', seg.join(' '), '|', ms + 'ms');
}
console.log('sounds', names.length, 'time', T + 'ms', 'seconds', sec.toFixed(1), 'MB', (sec * 32000 * 4 / 1e6).toFixed(1), 'bad', bad);
