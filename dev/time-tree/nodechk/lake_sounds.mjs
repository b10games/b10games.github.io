// cook the last fight's sounds: length, loudness, clicks at the ends, broken numbers, time.  node king_sounds.mjs <root> [part/parts]
const R = process.argv[2] + '/games/time-tree/js/audio/', K = await import(R + 'kitchen.js'), { LAKE_VERSIONS, BEETLE_VERSIONS } = await import(R + 'kitchen_lake.js'), KING_VERSIONS = { ...LAKE_VERSIONS, ...BEETLE_VERSIONS };
const [part, of] = (process.argv[3] || '0/1').split('/').map(Number), names = Object.keys(KING_VERSIONS).filter((_, i) => i % of === part); let T = 0, sec = 0, bad = 0;
for (const n of names) {
  const t = Date.now(), v = K.cook(n, 32000), ms = Date.now() - t; T += ms; for (const y of v) { sec += y.length / 32000; for (const a of y) if (!Number.isFinite(a)) bad++; }
  const x = v[0], k = Math.floor(x.length / 8), seg = []; let pk = 0, s = 0; for (const a of x) { pk = Math.max(pk, Math.abs(a)); s += a * a; }
  for (let i = 0; i < 8; i++) { let e = 0; for (let j = i * k; j < (i + 1) * k; j++) e += x[j] * x[j]; seg.push(Math.sqrt(e / k).toFixed(2)); }
  let mx = 0; const w = 1600; for (let i = 0; i + w < x.length; i += 400) { let e = 0; for (let j = i; j < i + w; j++) e += x[j] * x[j]; mx = Math.max(mx, Math.sqrt(e / w)); }
  let dd = 0; for (let i = 1; i < x.length; i++) dd += (x[i] - x[i - 1]) ** 2; const br = Math.sqrt(dd / s) * 32000 / (2 * Math.PI);
  console.log(n.padEnd(13), v.length + 'x', v.map(y => (y.length / 32000).toFixed(1)).join(',') + 's', 'loud', mx.toFixed(2), 'hz', Math.round(br), 'end', x[x.length - 1].toFixed(3), '|', seg.join(' '), '|', ms + 'ms');
}
console.log('sounds', names.length, 'time', T + 'ms', 'seconds', sec.toFixed(1), 'bad', bad);
