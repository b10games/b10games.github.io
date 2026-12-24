// How beans talk in the big films: not words, but the tune of them. Every syllable of what is written becomes a small
// sung vowel, in a voice of its own: the sentence falls at the end, a question climbs, a word that matters is higher
// and longer, and at every full stop somebody breathes. (The syllables are made in kitchen_finale.js.)
//   who: [which voice, how much higher (half notes), seconds a syllable takes, how loud, how much it echoes, how wide its tune is]
export const VOICES = { old: ['sylOld', 0, 0.205, 1, 0.3, 1], me: ['sylBean', 0, 0.135, 0.8, 0.2, 1.15], wyn: ['sylBean', -4, 0.21, 0.72, 0.75, 0.9], rowan: ['sylOld', 5, 0.17, 0.95, 0.25, 1.1], young: ['sylBean', 3, 0.14, 0.8, 0.25, 1.2], vesper: ['sylBean', -6, 0.15, 0.8, 0.25, 0.9], byte: ['sylBean', 9, 0.1, 0.5, 0.3, 1.5], nimbus: ['sylOld', -7, 0.3, 1, 0.6, 0.8],
  vela: ['sylBean', -3, 0.19, 0.74, 0.5, 0.85], wren: ['sylOld', 3, 0.19, 0.9, 0.3, 0.7], lio: ['sylBean', 2, 0.115, 0.8, 0.2, 1.3], skye: ['sylBean', 7, 0.115, 0.72, 0.2, 1.4], pip: ['sylBean', 6, 0.11, 0.76, 0.2, 1.45], posy: ['sylBean', 8, 0.12, 0.7, 0.2, 1.3], hazel: ['sylBean', -2, 0.15, 0.82, 0.2, 1.1],
  fennick: ['sylOld', 2, 0.17, 0.95, 0.2, 1.1], juno: ['sylBean', -1, 0.115, 0.86, 0.2, 1.5], pixel: ['sylBean', 5, 0.1, 0.76, 0.2, 1.6], quill: ['sylBean', -5, 0.145, 0.8, 0.25, 1.1], lumi: ['sylBean', 1, 0.15, 0.76, 0.25, 1.1], odo: ['sylBean', -7, 0.17, 0.76, 0.25, 0.9], aegis: ['sylOld', -3, 0.26, 0.95, 0.75, 0.5] };
// ah, eh, ee, oh, oo
const VOWEL = (g) => /^(ee|ea|ie|ey|i|y)/.test(g) ? 2 : /^(oo|ou|ow|u|ew)/.test(g) ? 4 : /^(oa|o)/.test(g) ? 3 : /^(ai|ay|e)/.test(g) ? 1 : 0;
const SMALL = new Set('a an and the of to it is was i you my in on at that this for with but so be as or he she they we me his her its had have has not'.split(' '));

// the sentence as a list of small sounds: [{ t, len, v (which vowel), p (half notes), k (how loud), c (how it begins: 0 nothing, 1 t, 2 s, 3 m) }]
export function syllables(text, pace, wide = 1, most = 99) {
  const out = []; let t = 0, loud = false, phrase = [];
  const close = (mark) => {      // (the tune of one phrase: it starts high and sinks; a question comes up again)
    const n = phrase.length; phrase.forEach((s, i) => { const k = n < 2 ? 1 : i / (n - 1), last = i === n - 1; s.p += (2.2 - 4.4 * k) * wide; if (last) { s.p += (mark === '?' ? 3.8 : mark === ',' ? 1.4 : -0.6) * wide; s.len *= mark === ',' ? 1.2 : 1.55; } else if (mark === '?' && i === n - 2) s.p += 0.8 * wide; });
    // (and every syllable already leans towards the next one)
    phrase.forEach((s, i) => { const q = phrase[i + 1]; s.e = q ? s.p + (q.p - s.p) * 0.55 - 0.3 : s.p + (mark === '?' ? 3.4 : mark === ',' ? 0.9 : -2.8) * wide; });
    let at = t; for (const s of phrase) { s.t = at; at += s.len; } t = at + (mark === '…' ? 0.5 : mark === '.' || mark === '!' || mark === '?' ? 0.3 : mark === ',' ? 0.12 : 0); out.push(...phrase); phrase = [];
  };
  for (const w of text.replace(/\.\.\./g, ' … ').replace(/([.,!?;:…])/g, ' $1 ').replace(/\*/g, ' * ').split(/\s+/)) {
    if (!w) continue; if (w === '*') { loud = !loud; continue; } if (/^[.,!?;:…]$/.test(w)) { if (phrase.length || w === '…') close(w === ';' || w === ':' ? ',' : w); continue; }
    const s = w.toLowerCase().replace(/[^a-z]/g, ''), g = s.replace(/([^aeiouy])e$/, '$1').match(/[aeiouy]+/g) || ['a'], small = SMALL.has(s);
    g.forEach((v, i) => { const first = i === 0, c = first ? (/^[sfzhcx]/.test(s) ? 2 : /^[mnwlr]/.test(s) ? 3 : /^[aeiouy]/.test(s) ? 0 : 1) : i % 2; phrase.push({ t: 0, len: pace * (small ? 0.72 : first ? 1.12 : 0.92) * (loud ? 1.3 : 1), v: VOWEL(v), p: ((first && !small ? 1.5 : 0) + (loud ? 1.9 : 0) + Math.sin((out.length + phrase.length) * 2.4 + s.length) * 0.8) * wide, k: (small ? 0.72 : first ? 1 : 0.84) * (loud ? 1.15 : 1), c }); });
  }
  close('.'); if (!out.length) return out; const end = out[out.length - 1], T = end.t + end.len; if (T > most) for (const s of out) { s.t *= most / T; s.len *= most / T; } return out;
}

// say it. A: the sounds; e: { who, text, dur (it must be said by then), at (where), vol }
export function babble(A, e) {
  hush(A); const V = VOICES[e.who] || VOICES.me, now = A.ctx ? A.ctx.currentTime : 0, L = A.saying = [], s = e.at && A.space ? A.space(e.at) : { pan: 0, far: 0 }, vol = V[3] * (e.vol ?? 1) * (1 - s.far * 0.4);
  for (const q of syllables(e.text, V[2], V[5], Math.max(0.6, (e.dur || 9) - 0.35))) {
    const n = Math.floor(Math.random() * 2), x = A.play(V[0], { v: q.v * 2 + n, pitch: V[1] + q.p, delay: 0.08 + q.t, vol: vol * q.k, pan: s.pan * 0.6, wet: V[4] }); if (!x) return;
    const t0 = now + 0.08 + q.t, t = t0 + q.len * 0.95, g = x.g.gain, g0 = g.value, D = x.src.detune; g.setValueAtTime(g0, t0 + q.len * 0.3); g.linearRampToValueAtTime(g0 * 0.6, t); g.setTargetAtTime(0, t, 0.035); D.setValueAtTime((V[1] + q.p) * 100, t0 + 0.02); D.linearRampToValueAtTime((V[1] + q.e) * 100, t); L.push(x);
    if (q.c) { const y = A.play('sylTap', { v: q.c - 1, pitch: V[1] * 0.4, delay: Math.max(0, 0.045 + q.t), vol: vol * q.k * 0.5, pan: s.pan * 0.6 }); if (y) L.push(y); }
  }
}
export function hush(A) { if (!A.saying || !A.ctx) return; const t = A.ctx.currentTime; for (const x of A.saying) { try { x.g.gain.cancelScheduledValues(t); x.g.gain.setTargetAtTime(0, t, 0.03); x.src.stop(t + 0.15); } catch (e) {} } A.saying = null; }
