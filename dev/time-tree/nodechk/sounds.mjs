// cook the new sounds and look at them: length, loudness, clicks at the ends, broken numbers
const { cook } = await import(process.argv[2] + '/games/time-tree/js/audio/kitchen.js');
for (const n of process.argv[3] ? process.argv[3].split(',') : ['stoneSing', 'stoneTap', 'veinPulse', 'gemLight', 'doorRumble', 'doorThud', 'doorOpen', 'eyeOpen', 'eyeWhisper', 'eyeShut', 'amb_hum']) {
  const t = Date.now(), v = cook(n, 32000), x = v[0]; let pk = 0, s = 0, bad = 0; for (const a of x) { if (!Number.isFinite(a)) bad++; pk = Math.max(pk, Math.abs(a)); s += a * a; }
  const seg = []; const k = Math.floor(x.length / 8); for (let i = 0; i < 8; i++) { let e = 0; for (let j = i * k; j < (i + 1) * k; j++) e += x[j] * x[j]; seg.push(Math.sqrt(e / k).toFixed(2)); }
  console.log(n.padEnd(11), v.length + 'x', (x.length / 32000).toFixed(2) + 's', 'peak', pk.toFixed(2), 'rms', Math.sqrt(s / x.length).toFixed(3), 'ends', x[0].toFixed(3), x[x.length - 1].toFixed(3), 'bad', bad, '|', seg.join(' '), '|', Date.now() - t + 'ms');
}
