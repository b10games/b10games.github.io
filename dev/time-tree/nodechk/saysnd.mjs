// a sentence as the film will say it, mixed by hand: node saysnd.mjs <root> → tt/out/snd_say_<n>.f32
import fs from 'fs'; const R = process.argv[2] + '/games/time-tree/js/audio/', K = await import(R + 'kitchen.js'), { syllables, VOICES } = await import(R + 'babble.js');
const B = {}; for (const n of ['sylOld', 'sylBean', 'sylTap']) B[n] = K.cook(n, 32000);
const L = [['old', '...I know that *knot*.'], ['old', 'And then?'], ['me', 'Then sit *here*.'], ['old', 'Take it home, Sprig. *It was only ever borrowed.*'], ['wyn', 'We got your *letter*, Orin.'], ['old', 'I stopped it one breath before *the best part*.']];
L.forEach(([who, text], n) => {
  const V = VOICES[who], S = syllables(text, V[2], V[5]), T = S[S.length - 1].t + 1.6, out = new Float32Array(Math.round(T * 32000));
  const put = (x, at, r0, r1, g, len) => { const o = Math.round(at * 32000); let j = 0; for (let i = 0; o + i < out.length; i++) { const t = i / 32000, k = Math.min(1, t / len); j += Math.pow(2, (r0 + (r1 - r0) * k) / 12); const a = Math.floor(j), f = j - a; if (a + 1 >= x.length) break; out[o + i] += (x[a] * (1 - f) + x[a + 1] * f) * g * (t < len * 0.3 ? 1 : t < len ? 1 - 0.4 * (t / len - 0.3) / 0.7 : 0.6 * Math.exp(-(t - len) / 0.035)); } };
  for (const q of S) { put(B[V[0]][q.v * 2], 0.08 + q.t, V[1] + q.p, V[1] + q.e, q.k * 0.6, q.len * 0.95); if (q.c) put(B.sylTap[q.c - 1], 0.045 + q.t, V[1] * 0.4, V[1] * 0.4, q.k * 0.3, 1); }
  let pk = 0; for (const v of out) pk = Math.max(pk, Math.abs(v)); fs.writeFileSync(`/tmp/claude-0/s/796632787297/scratchpad/tt/out/snd_say_${n}.f32`, Buffer.from(out.buffer)); console.log(n, who, text, 'sec', T.toFixed(2), 'peak', pk.toFixed(2), 'syllables', S.length);
});
