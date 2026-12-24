// The sounds of the Last Evening: ink that crawls out of a page, thousands of pages in the wind, one of everything
// going on where it was stopped, beans that laugh, rain on lanterns, and an old voice that whispers in words.
// Made from maths like the rest: kitchen.js hands over its tools (K), kitchen_dragon.js its voices (D).
import { kingSounds, KING_VERSIONS } from './kitchen_king.js';
import { finaleSounds, FINALE_VERSIONS, TEA_VERSIONS } from './kitchen_finale.js';
const TAU = Math.PI * 2;

// ---------- a whisper with words in it ----------
// the shapes of a mouth: vowels [F1, F2, F3, seconds], gliding ones [from, to, seconds], soft ones [F1, F2, F3, seconds,
// loudness], hissing ones {f, q, a, d} and stops {b, d, a} (a closed mouth and then a little burst)
const PH = {
  AA: [730, 1090, 2440, 0.17], AE: [660, 1720, 2410, 0.17], AH: [600, 1190, 2390, 0.12], AO: [570, 840, 2410, 0.18], EH: [530, 1840, 2480, 0.13], ER: [490, 1350, 1690, 0.15], IH: [390, 1990, 2550, 0.11], IY: [270, 2290, 3010, 0.16], UH: [440, 1020, 2240, 0.11], UW: [300, 870, 2240, 0.16],
  AY: [[730, 1200, 2500], [330, 2200, 2900], 0.23], EY: [[530, 1850, 2500], [330, 2250, 2900], 0.22], OW: [[560, 950, 2400], [340, 820, 2300], 0.23], AW: [[730, 1200, 2450], [400, 900, 2300], 0.23],
  M: [250, 1000, 2200, 0.09, 0.3], N: [250, 1700, 2600, 0.08, 0.32], NG: [250, 2100, 2700, 0.09, 0.3], L: [360, 1100, 2600, 0.08, 0.55], R: [350, 1200, 1600, 0.08, 0.55], W: [300, 700, 2200, 0.08, 0.5], Y: [270, 2200, 3000, 0.05, 0.5], HH: [500, 1500, 2500, 0.07, 0.5],
  S: { f: 5600, q: 1.2, a: 0.5, d: 0.12 }, Z: { f: 5200, q: 1.2, a: 0.3, d: 0.09 }, SH: { f: 2900, q: 1.1, a: 0.6, d: 0.12 }, F: { f: 4300, q: 0.5, a: 0.24, d: 0.1 }, V: { f: 3600, q: 0.5, a: 0.16, d: 0.06 }, TH: { f: 5000, q: 0.5, a: 0.2, d: 0.09 }, DH: { f: 3500, q: 0.5, a: 0.14, d: 0.05 },
  T: { b: 4300, d: 0.075, a: 0.8 }, D: { b: 3500, d: 0.055, a: 0.5 }, K: { b: 1900, d: 0.075, a: 0.8 }, G: { b: 1700, d: 0.055, a: 0.5 }, P: { b: 900, d: 0.075, a: 0.6 }, B: { b: 700, d: 0.055, a: 0.4 }
};

export function endSounds(K, D) {
  const { osc, saws, noise, crackle, pluck, modes, lp, hp, bp, formant, mul, add, drive, buf, mix, bell, twinkle, whoosh, thump, midi, glide, pts, ad, ahd, swell, ahr } = K, { voice, poof } = D;
  const OO = [[420, 1], [860, 0.4], [2500, 0.1]], AH = [[720, 1], [1240, 0.6], [2600, 0.2]], EE = [[380, 0.8], [2100, 0.7], [2900, 0.3]], LYD = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86];
  const any = (r, L) => L[Math.floor(r() * L.length)];
  // say(words): '_' is a breath, '.' a longer one. pace: slower is older. hum: how much throat there is under the breath
  const say = (r, words, { pace = 1, hum = 0.3, f0 = 74 } = {}) => {
    const F = [[0, 500, 1500, 2500, 0]], hiss = []; let t = 0.12;      // (a track of what the mouth does: [time, F1, F2, F3, loudness])
    const put = (at, f, a) => F.push([at, f[0], f[1], f[2], a]);
    for (const w of words.split(/\s+/)) {
      if (w === '_') { t += 0.06 * pace; F.push([t - 0.03 * pace, ...F[F.length - 1].slice(1, 4), 0]); continue; } if (w === '.') { t += 0.42 * pace; F.push([t - 0.34 * pace, ...F[F.length - 1].slice(1, 4), 0]); continue; }
      const strong = w.endsWith('1'), p = PH[strong ? w.slice(0, -1) : w]; if (!p) throw new Error('no such sound: ' + w);
      const k = (strong ? 1.3 : 1) * pace * (0.94 + r() * 0.12), a = strong ? 1 : 0.72;
      if (Array.isArray(p)) { if (Array.isArray(p[0])) { const d = p[2] * k; put(t + d * 0.18, p[0], a); put(t + d * 0.55, p[0].map((x, i) => (x + p[1][i]) / 2), a); put(t + d * 0.92, p[1], a * 0.75); t += d; } else { const d = p[3] * k, q = p[4] ?? 1; put(t + d * 0.25, p, a * q); put(t + d * 0.8, p, a * q); t += d; } }
      else if (p.f) { const d = p.d * k; hiss.push([t, d, p.f, p.q, p.a]); F.push([t + d * 0.3, ...F[F.length - 1].slice(1, 4), 0.06], [t + d * 0.8, ...F[F.length - 1].slice(1, 4), 0.06]); t += d; }
      else { const d = p.d * k; hiss.push([t + d * 0.7, 0.03, p.b, 0.9, p.a]); F.push([t + d * 0.15, ...F[F.length - 1].slice(1, 4), 0.02], [t + d * 0.8, ...F[F.length - 1].slice(1, 4), 0.02]); t += d; }
    }
    const d = t + 0.4; F.push([t + 0.12, ...F[F.length - 1].slice(1, 4), 0], [d + 1, 500, 1500, 2500, 0]);
    const at = i => { let j = 0; return q => { while (j < F.length - 2 && q > F[j + 1][0]) j++; while (j > 0 && q < F[j][0]) j--; const A = F[j], B = F[j + 1], k = Math.min(1, Math.max(0, (q - A[0]) / Math.max(1e-4, B[0] - A[0]))), s = k * k * (3 - 2 * k); return A[i] + (B[i] - A[i]) * s; }; };
    const mouth = x => hp(mix(d, [[bp(x, at(1), 5), 0, 1], [bp(x, at(2), 9), 0, 1.05], [bp(x, at(3), 10), 0, 0.7]]), 130), out = mouth(noise(d, r)); if (hum) add(out, mouth(saws(d, q => f0 * (1 - 0.1 * q / d) * (1 + 0.012 * Math.sin(TAU * 4.3 * q)), r, 2, 0.012)), 0, hum); mul(out, at(4));
    for (const [q, len, f, w, a] of hiss) add(out, mul(bp(noise(len + 0.04, r), f, w), ahr(len * 0.35, len * 0.3, len * 0.35 + 0.03)), q, a * 0.62); add(out, mul(bp(noise(d, r, 'pink'), 700, 0.6), q => at(4)(q) * 0.5), 0, 0.12); return out;
  };
  const KING = ['G OW1 HH OW1 M . L IH1 T L W AH N . N AH1 TH IH NG _ HH IY R _ IH Z EH1 V ER _ F IH1 N IH SH T . DH AE1 T IH Z W AY _ IH T S S EY1 F', 'W AH1 T . W AH Z DH AE T _ S AW1 N D . W AH Z _ DH AE1 T . . L AE1 F IH NG', 'P L IY1 Z _ D OW1 N T . . DH AE1 T W AH N _ W AH Z M AY1 N', 'N OW1 . N OW1 _ N OW1 _ N OW1 . IH T W AH Z S EY1 F _ HH IY R . IH T W AH Z _ AO1 L _ S EY1 F'];

  // ---------- wet things, paper and glass ----------
  const blup = (f0, f1, d) => mul(osc(d, glide(f0, f1, d * 0.75)), ahr(0.006, d * 0.25, d * 0.68));
  const wet = (r, d, P, env, q = 2.4) => mul(lp(noise(d, r, 'pink'), pts(P, true), q), env);
  const nib = (r, d, n, f = 3000) => { const out = buf(d); let t = 0; for (let i = 0; i < n && t < d - 0.06; i++) { const len = 0.028 + r() * 0.075, g = f * (0.75 + r() * 0.6), up = r() < 0.5; add(out, mul(bp(noise(len, r), glide(g, g * (up ? 1.5 : 0.7), len), 1.6), ahr(len * 0.2, len * 0.35, len * 0.45)), t, 0.5 + r() * 0.5); add(out, mul(bp(crackle(len, r, 900, { len: 0.0014 }), 900, 0.8), ahr(0.004, len * 0.5, len * 0.4)), t, 0.35); t += len * (0.75 + r() * 0.7) + (r() < 0.2 ? 0.07 : 0); } return out; };
  const flutter = (r, d, rate, lo, hi, env, q = 0.9) => { const ph = r() * TAU, w = 0.12 + r() * 0.1; return mul(bp(noise(d, r), t => (lo + (hi - lo) * t / d) * (1 + 0.3 * Math.sin(TAU * 1.7 * t + ph)), q), t => env(t) * Math.pow(0.5 + 0.5 * Math.sin(TAU * rate * t * (1 + w * Math.sin(t * 3 + ph)) + ph), 2)); };
  const sheet = (r, d = 0.34, f = 2100) => mix(d, [[flutter(r, d, 26, f, f * 1.5, ahr(0.02, d * 0.3, d * 0.6)), 0, 0.8], [mul(bp(noise(0.09, r), f * 1.4, 1), ad(0.003, 0.06)), d * 0.12, 0.6]]);
  const glassy = (d, f, k = 1) => modes(d, f, [[1, 1, 1.3 * k], [2.32, 0.5, 0.8 * k], [4.25, 0.3, 0.45 * k], [6.63, 0.16, 0.25 * k]]);
  // harp and bell together, the colour of everything that is let go
  const gold = (r, d, m, t60 = 1.4) => mix(d, [[pluck(d, midi(m), r, { t60, bright: 0.6 }), 0, 0.7], [bell(d, midi(m), t60 * 0.8), 0, 0.28]]);
  const glow = (r, d, L, up, down, k = 0.12) => { const out = buf(d); for (const m of L) add(out, mul(lp(saws(d, midi(m), r, 3, 0.007), pts([[0, 350], [up, 2600], [d, 700]], true)), swell(up, down)), 0, k); return out; };
  const sing = (r, d, L, shape, env, k = 0.2) => { const out = buf(d); for (const m of L) add(out, mul(formant(saws(d, midi(m), r, 4, 0.01, { vib: 0.012, vd: 0.5 }), shape, 4), env), 0, k); return out; };
  // a bean: a round little voice, all vowel
  const ha = (r, f, d = 0.13, shape = AH) => mix(d + 0.03, [[mul(bp(noise(0.05, r), 1500, 0.8), ahr(0.012, 0.01, 0.028)), 0, 0.4], [voice(r, d, glide(f * 1.12, f * 0.9, d), ahr(0.014, d * 0.35, d * 0.55), { shape, reed: 0.42, breath: 0.4, bright: 0.3, vib: 0 }), 0.022, 1]]);
  const laugh = (r, f, n, gap = 0.15) => { const out = buf(n * gap + 0.35); for (let i = 0; i < n; i++) add(out, ha(r, f * Math.pow(0.955, i) * (0.97 + r() * 0.06) * (i === 0 ? 1.08 : 1), 0.1 + r() * 0.04, r() < 0.25 ? EE : AH), i * gap * (0.93 + r() * 0.14), 1 - i * 0.55 / n); return out; };

  return { ...kingSounds(K, D, { say, blup, wet, nib, flutter, sheet, glassy, gold, glow, sing, OO, AH }), ...finaleSounds(K, D, { nib, flutter, sheet, glassy, gold, glow, sing, OO, AH }),
    // ---------- three instruments for a song that stops one note too soon (audio.js plays them) ----------
    // somebody who sings without words
    i_solo: (r, v) => { const m = [57, 64, 71, 78][v], d = 3.8, f = midi(m), G = t => f * (1 + 0.0045 * Math.sin(TAU * 5.1 * t) * Math.min(1, Math.max(0, (t - 0.35) / 0.5))) * (t < 0.07 ? 0.982 + 0.26 * t : 1); return mul(mix(d, [[formant(saws(d, G, r, 2, 0.004), [[v < 2 ? 640 : 760, 1], [1120, 0.55], [2750, 0.2]], 3), 0, 0.8], [osc(d, G), 0, 0.5], [osc(d, t => G(t) * 2), 0, 0.15], [bp(noise(d, r, 'pink'), t => G(t) * 2, 1.6), 0, 0.12]]), ahr(0.1, 2.55, 1.05)); },
    // a choir of old men, a long way down
    i_low: (r, v) => { const m = [38, 45, 50][v], d = 4.4; return mul(mix(d, [[formant(saws(d, midi(m), r, 5, 0.012, { vib: 0.008, vd: 0.7, vr: 4.6 }), [[430, 1], [790, 0.6], [2450, 0.13]], 2.8), 0, 1], [osc(d, midi(m)), 0, 0.3]]), ahr(0.16, 2.9, 1.25)); },
    // a music box
    i_box: (r, v) => { const f = midi([62, 74, 86][v]); return mix(2.6, [[mul(osc(2.6, f), ad(0.001, 2)), 0, 0.8], [mul(osc(1.2, f * 2.002), ad(0.001, 0.7)), 0, 0.16], [mul(osc(0.4, f * 6.27), ad(0.0008, 0.14)), 0, 0.12], [mul(hp(noise(0.02, r), 3000), ad(0.0004, 0.01)), 0, 0.14]]); },
    // ---------- him ----------
    kingSay: (r, v) => say(r, KING[v], { pace: v ? 1 : 0.92 }),
    // ---------- the ink ----------
    // it goes down into the floor, and somewhere under Sprig it gets hot
    inkDive: (r) => mix(0.6, [[blup(430, 74, 0.24), 0.02, 0.9], [wet(r, 0.42, [[0, 3400], [0.12, 1500], [0.42, 160]], ahr(0.02, 0.08, 0.3)), 0, 0.9], [blup(300, 520, 0.07), 0.3, 0.25], [blup(240, 450, 0.06), 0.4, 0.18]]),
    inkHot: (r) => { const d = 0.75, u = glide(420, 1650, 0.62, 1.4); return mix(d, [[mul(bp(noise(d, r), t => u(t) * 1.6, 2.2), t => Math.min(1, t / 0.5) ** 1.5 * (0.45 + 0.55 * Math.sin(TAU * (16 + 22 * t) * t)) * (t > 0.66 ? Math.max(0, 1 - (t - 0.66) / 0.08) : 1)), 0, 0.9], [mul(osc(d, u, 'tri'), t => 0.5 * Math.min(1, t / 0.5) ** 2 * (t > 0.66 ? Math.max(0, 1 - (t - 0.66) / 0.08) : 1)), 0, 0.42], [mul(lp(noise(d, r, 'brown'), 260), swell(0.6, 0.3)), 0, 0.5]]); },
    inkSpike: (r) => { const d = 0.8, f = 2050 + r() * 240; return mix(d, [[mul(bp(noise(0.2, r), glide(1500, 5200, 0.07), 1.1), ad(0.003, 0.14)), 0, 1], [modes(d, f, [[1, 0.7, 0.55], [2.76, 0.32, 0.3], [5.4, 0.14, 0.14]]), 0.022, 0.42], [thump(0.3, 190, 60, 0.12), 0, 0.7], [wet(r, 0.34, [[0, 2600], [0.34, 300]], ad(0.004, 0.24)), 0.03, 0.6]]); },
    inkUp: (r) => mix(0.5, [[blup(96, 420, 0.2), 0, 0.95], [wet(r, 0.4, [[0, 260], [0.14, 2100], [0.4, 420]], ahr(0.05, 0.05, 0.28)), 0, 0.75], [blup(380, 640, 0.06), 0.2, 0.3]]),
    // a quill that writes in the air
    inkWrite: (r) => mix(0.95, [[nib(r, 0.9, 15), 0, 1], [mul(bp(noise(0.95, r, 'pink'), 520, 0.8), ahr(0.1, 0.5, 0.3)), 0, 0.18]]),
    // a line of words, running over the floor and muttering
    inkLine: (r) => { const d = 1.25, out = mix(d, [[whoosh(r, d, [[0, 420], [0.35, 1500], [1.25, 700]], 1.2, ahr(0.1, 0.4, 0.7)), 0, 0.6]]); for (let i = 0; i < 9; i++) { const f = 480 + r() * 1700, len = 0.05 + r() * 0.06; add(out, mul(bp(noise(len, r), f, 5), ahr(len * 0.25, len * 0.35, len * 0.4)), 0.05 + i * 0.11 + r() * 0.03, 0.9); add(out, mul(bp(noise(0.03, r), 3600 + r() * 2200, 1), ahr(0.006, 0.01, 0.014)), 0.02 + i * 0.11, 0.32); } return out; },
    // round and round Sprig: held by a sentence
    inkWritten: (r) => { const d = 0.9; return mix(d, [[flutter(r, 0.6, 21, 900, 2400, ahr(0.03, 0.3, 0.26)), 0, 0.8], [nib(r, 0.5, 8, 3600), 0, 0.5], [mul(osc(d, glide(196, 131, 0.5), 'tri', { vib: 0.02, vr: 9 }), ad(0.02, 0.7)), 0.04, 0.4]]); },
    // CUT! a tear, and two clear notes
    inkCut: (r) => { const d = 1.1; return mix(d, [[mul(bp(noise(0.2, r), glide(1700, 4200, 0.16), 1.2), t => ahr(0.01, 0.1, 0.09)(t) * (0.5 + 0.5 * Math.sin(TAU * 90 * t))), 0, 1], [mul(hp(crackle(0.18, r, 700, { len: 0.002 }), 1500), ahr(0.01, 0.1, 0.07)), 0, 0.6], [gold(r, 0.9, 81, 0.7), 0.06, 0.6], [gold(r, 0.9, 86, 0.8), 0.13, 0.7]]); },
    inkShake: (r) => mix(0.5, [[flutter(r, 0.42, 30, 1500, 3400, ahr(0.02, 0.2, 0.2)), 0, 0.9], [mul(bp(noise(0.2, r), 3000, 1), ad(0.01, 0.12)), 0.1, 0.4]]),
    // a dry blot lets go of the floor
    inkFree: (r) => mix(1, [[twinkle(r, 0.9, 9, 1800, 5200, 0.4), 0, 0.6], [bell(0.8, midi(any(r, LYD) + 12), 0.5), 0.04, 0.35], [mul(hp(noise(0.3, r), 3200), ahr(0.06, 0.05, 0.18)), 0, 0.18]]),
    // it was only ink. what was in it goes up
    inkDown: (r) => { const d = 1.4, m = any(r, [69, 74, 76]); return mix(d, [[wet(r, 0.5, [[0, 3800], [0.08, 2200], [0.5, 200]], ad(0.004, 0.36)), 0, 1], [thump(0.3, 150, 48, 0.14), 0, 0.6], [blup(210, 620, 0.09), 0.09, 0.4], [voice(r, 0.5, glide(520, 260, 0.45), ahr(0.05, 0.12, 0.32), { shape: OO, reed: 0.2, breath: 0.8 }), 0.05, 0.36], [gold(r, 1.1, m, 0.9), 0.17, 0.5], [gold(r, 1.0, m + 7, 0.9), 0.25, 0.4], [twinkle(r, 1, 9, 2200, 6000, 0.5), 0.2, 0.2]]); },
    // the Inkwell: a bottle as big as a cottage, and what is in it
    inkSlosh: (r) => { const d = 0.8; return mix(d, [[wet(r, d, [[0, 240], [0.22, 820], [0.5, 300], [0.8, 420]], ahr(0.12, 0.25, 0.4), 3.2), 0, 1], [mul(osc(d, t => 92 + 30 * Math.sin(TAU * 2.1 * t)), ahr(0.1, 0.25, 0.4)), 0, 0.35], [blup(170, 330, 0.11), 0.2, 0.3], [blup(140, 260, 0.13), 0.44, 0.25]]); },
    inkPour: (r) => { const d = 1.6, out = mix(d, [[wet(r, d, pour, ahr(0.12, 0.9, 0.5), 3.4), 0, 0.9], [mul(bp(noise(d, r), 2600, 0.8), ahr(0.2, 0.8, 0.5)), 0, 0.18]]); for (let i = 0; i < 15; i++) { const f = 150 + r() * 170 + i * 11; add(out, blup(f, f * 1.8, 0.07 + r() * 0.05), 0.08 + i * 0.09 + r() * 0.03, 0.42); } return out; },
    inkSplash: (r) => { const d = 0.75, out = mix(d, [[wet(r, 0.6, [[0, 5200], [0.07, 2600], [0.6, 240]], ad(0.003, 0.42)), 0, 1], [thump(0.35, 140, 46, 0.16), 0, 0.75]]); for (let i = 0; i < 7; i++) { const f = 420 + r() * 700; add(out, blup(f, f * 1.7, 0.045), 0.1 + r() * 0.42, 0.2); } return out; },
    inkLob: (r) => mix(0.55, [[blup(118, 300, 0.12), 0, 1], [thump(0.3, 210, 74, 0.1), 0, 0.7], [mul(bp(noise(0.12, r), 900, 1.2), ad(0.002, 0.08)), 0, 0.5], [whoosh(r, 0.45, [[0, 500], [0.2, 1300], [0.45, 800]], 1.3, ahr(0.08, 0.1, 0.26)), 0.05, 0.35]]),
    inkCrouch: (r) => { const d = 0.7; return mix(d, [[mul(formant(saws(d, pts([[0, 150], [0.4, 260], [0.7, 210]], true), r, 2, 0.02), [[620, 1], [1450, 0.6], [2900, 0.3]], 7), t => ahr(0.05, 0.4, 0.22)(t) * (0.4 + 0.6 * Math.sin(TAU * 27 * t) ** 2)), 0, 0.6], [wet(r, 0.5, [[0, 300], [0.5, 900]], swell(0.4, 0.3)), 0, 0.6]]); },
    inkStamp: (r) => { const d = 1.7, f = 610 + r() * 40; return drive(mix(d, [[thump(d, 92, 31, 0.6), 0, 1.1], [mul(lp(noise(0.5, r), 1100), ad(0.002, 0.26)), 0, 0.8], [glassy(1.5, f, 1.1), 0.004, 0.3], [glassy(1.2, f * 1.34, 0.8), 0.012, 0.16], [wet(r, 0.8, [[0, 1600], [0.8, 260]], ad(0.02, 0.6)), 0.05, 0.55]]), 1.4); },
    inkClump: (r) => mix(0.4, [[thump(0.3, 104, 46, 0.12), 0, 1], [glassy(0.4, 760 + r() * 160, 0.22), 0, 0.2], [wet(r, 0.24, [[0, 900], [0.24, 260]], ad(0.004, 0.18)), 0, 0.4]]),
    inkCrack: (r) => { const d = 1.5, out = mix(d, [[mul(hp(noise(0.12, r), 2400), ad(0.001, 0.07)), 0, 0.9], [glassy(1.3, 1320, 0.9), 0, 0.5], [mul(crackle(0.8, r, glide(260, 14, 0.7)), ad(0.003, 0.6)), 0.02, 0.7]]); for (let i = 0; i < 8; i++) add(out, glassy(0.5, 1500 + r() * 2600, 0.3), 0.06 + r() * 0.6, 0.14); return out; },
    // one climbs out of the page
    inkEmerge: (r) => mix(0.85, [[blup(82, 360, 0.3), 0.05, 0.8], [wet(r, 0.6, [[0, 200], [0.3, 2300], [0.6, 500]], ahr(0.16, 0.06, 0.36)), 0, 0.8], [sheet(r, 0.3, 1900), 0.02, 0.5], [blup(420, 760, 0.06), 0.4, 0.3], [blup(520, 900, 0.05), 0.5, 0.22]]),
    // the ink will not let go: every word on the page at once
    inkRise: (r) => { const d = 3.4, out = mix(d, [[mul(formant(saws(d, pts([[0, 55], [1.4, 73], [3.4, 49]], true), r, 4, 0.02), [[260, 1], [620, 0.5], [1500, 0.16]], 2.4), swell(1.2, 2.4)), 0, 0.8], [wet(r, d, [[0, 200], [1.1, 1900], [3.4, 160]], swell(1.1, 2.2)), 0, 0.7], [thump(1.2, 74, 32, 0.8), 1.15, 1], [flutter(r, 1.8, 18, 1200, 2600, swell(1, 0.9)), 0, 0.6]]);
      for (let i = 0; i < 34; i++) { const len = 0.05 + r() * 0.08, at = Math.pow(r(), 0.7) * 2.1; add(out, mul(bp(noise(len, r), 420 + r() * 2100, 6), ahr(len * 0.25, len * 0.35, len * 0.4)), at, 0.5 * Math.min(1, 0.3 + at)); } return out; },
    inkWave: (r) => mix(1.5, [[thump(1.2, 80, 34, 0.7), 0, 1], [mul(formant(saws(1.4, 73.4, r, 3, 0.02), [[300, 1], [700, 0.4]], 2.4), ahr(0.04, 0.3, 0.95)), 0, 0.5], [nib(r, 0.5, 7, 2400), 0.1, 0.3]]),
    // the last blot is gone, and the page is only paper
    inkWon: (r) => { const d = 3.4, out = glow(r, d, [50, 57, 62, 66, 69], 0.7, 2.5, 0.12); [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => add(out, gold(r, 2.3, m, 1.7), 0.05 + i * 0.075, 0.42)); add(out, twinkle(r, d - 0.4, 26, 2200, 7000, 1.8), 0.3, 0.16); return out; },
    inkBack: (r) => { const d = 1.8; return mix(d, [[wet(r, 1.2, [[0, 300], [1.1, 3000], [1.2, 400]], t => Math.pow(Math.min(1, t / 1.1), 2.4) * (t > 1.1 ? Math.max(0, 1 - (t - 1.1) / 0.06) : 1)), 0, 0.9], [flutter(r, 1.1, 22, 1600, 900, swell(1, 0.1)), 0, 0.5], [thump(0.5, 120, 48, 0.2), 1.12, 1], [mul(bp(noise(0.14, r), 1100, 0.8), ad(0.002, 0.09)), 1.12, 0.7]]); },
    // ---------- letting go ----------
    // a finger on the last word, and the page turns
    letGo: (r) => mix(2.4, [[sheet(r, 0.5, 1700), 0, 0.7], [gold(r, 2.1, 62, 1.8), 0.16, 0.7], [gold(r, 2, 74, 1.6), 0.24, 0.55], [gold(r, 1.9, 78, 1.6), 0.4, 0.45], [gold(r, 1.7, 81, 1.5), 0.56, 0.4], [glow(r, 2.4, [50, 57, 62], 0.8, 1.5, 0.12), 0, 0.8]]),
    // the clock that stood still says the next second
    momentGo: (r) => { const d = 3.2, out = mix(d, [[modes(0.5, 330, [[1, 1, 0.12], [2.8, 0.5, 0.07], [5.2, 0.25, 0.04]]), 0, 0.9], [thump(0.5, 130, 62, 0.16), 0, 0.8], [mul(bp(noise(1.2, r, 'pink'), glide(500, 2600, 1), 0.7), swell(0.9, 0.5)), 0.05, 0.4], [glow(r, 2.9, [50, 57, 62, 66, 73], 0.8, 2, 0.11), 0.1, 1]]); [69, 74, 78, 83].forEach((m, i) => add(out, gold(r, 2.1, m, 1.5), 0.86 + i * 0.05, 0.36)); return out; },
    // somebody goes up in light (one bean, one stall): every one of them a different note
    toLight: (r, v) => { const d = 1.9, m = [74, 76, 78, 81, 83][v]; return mix(d, [[gold(r, d, m, 1.3), 0, 0.8], [mul(osc(1.5, midi(m), 'sine', { vib: 0.005, vr: 5 }), swell(0.3, 1.2)), 0, 0.3], [mul(osc(1.4, t => midi(m + 12) * (1 + 0.06 * t), 'sine'), swell(0.4, 1)), 0.05, 0.1], [twinkle(r, 1.5, 10, 2600, 7200, 0.9), 0.05, 0.24]]); },
    keptGo: (r) => mix(1.5, [[modes(0.3, 420, [[1, 1, 0.09], [2.7, 0.4, 0.05]]), 0, 0.6], [gold(r, 1.4, 69, 1.2), 0.03, 0.7], [gold(r, 1.3, 76, 1.1), 0.12, 0.5], [glow(r, 1.5, [57, 64], 0.4, 1, 0.12), 0, 0.7]]),
    birdLaid: (r) => mix(1.5, [[sheet(r, 0.24, 2400), 0, 0.7], [sheet(r, 0.2, 2900), 0.3, 0.5], [gold(r, 1, 86, 0.8), 0.5, 0.4]]),
    birdFly: (r) => { const d = 3.4, out = buf(d); for (let i = 0; i < 26; i++) { const at = i * (0.085 + i * 0.0006), g = Math.max(0, 1 - at / 3); add(out, mul(bp(noise(0.08, r), 1500 + (i % 2) * 900, 1.1), ahr(0.012, 0.012, 0.05)), at, 0.8 * g); add(out, thump(0.09, 170, 110, 0.05), at, 0.22 * g); } [62, 69, 74, 78, 81, 86].forEach((m, i) => add(out, gold(r, 1.9, m, 1.5), 0.35 + i * 0.13, 0.3)); return out; },
    // a wall of paper as high as a tower lets go: the wind takes thousands of pages into the sun
    pagesFly: (r) => {
      const d = 11, out = buf(d), e = pts([[0, 0], [0.7, 0.3], [3.4, 1], [6, 0.8], [11, 0]]);
      for (let i = 0; i < 8; i++) add(out, flutter(r, d, 8 + r() * 16, 520 * Math.pow(1.38, i), 760 * Math.pow(1.38, i), e, 1.1), 0, 0.42 / (1 + i * 0.1));
      for (let i = 0; i < 74; i++) { const at = Math.pow(r(), 0.8) * 8.2; add(out, sheet(r, 0.16 + r() * 0.2, 1300 + r() * 2200), at, (0.12 + 0.24 * r()) * e(at)); }
      add(out, whoosh(r, d, [[0, 180], [3.2, 760], [6.5, 520], [11, 200]], 0.8, e, 'brown'), 0, 0.9); add(out, glow(r, d, [38, 50, 57, 62, 66, 69], 4.6, 6, 0.09)); add(out, sing(r, d, [62, 69, 74], OO, swell(4.8, 5.6), 0.1));
      [[1.3, 0], [3.1, 1], [5, 2]].forEach(([at, k]) => [50, 57, 62, 64, 66, 69, 74, 76, 78, 81, 86, 88, 90].forEach((m, i) => add(out, pluck(2.4, midi(m), r, { t60: 2, bright: 0.6 }), at + i * (0.085 - k * 0.012), 0.13 + k * 0.03))); return out; },
    edgeMist: (r) => { const d = 3.4; return mix(d, [[whoosh(r, d, [[0, 240], [1.5, 900], [3.4, 260]], 0.8, swell(1.5, 2)), 0, 0.8], [sing(r, d, [57, 64, 69], OO, swell(1.4, 2), 0.16), 0, 1], [gold(r, 1.8, 76, 1.5), 1.35, 0.3], [gold(r, 1.8, 69, 1.5), 1.6, 0.25]]); },
    wade: (r) => mix(0.36, [[wet(r, 0.3, [[0, 2600], [0.05, 1300], [0.3, 380]], ad(0.008, 0.2)), 0, 0.9], [blup(330 + r() * 160, 620 + r() * 200, 0.05), 0.05 + r() * 0.03, 0.35], [blup(500 + r() * 200, 900, 0.04), 0.12 + r() * 0.05, 0.2]]),
    // ---------- the Door without a number ----------
    // the ribbon pulls: cloth that is stretched, and something very far away that hums the same note
    doorPull: (r) => { const d = 3.4; return mix(d, [[mul(bp(crackle(d, r, t => 60 + 160 * Math.max(0, Math.sin(TAU * 0.9 * t)), { len: 0.004 }), 1500, 0.9), swell(1.4, 1.8)), 0, 0.7], [mul(osc(d, midi(50), 'tri', { vib: 0.004, vr: 4 }), swell(1.8, 1.5)), 0, 0.4], [mul(osc(d, midi(57), 'sine'), swell(2.2, 1.2)), 0, 0.3], [whoosh(r, d, [[0, 300], [2, 760], [3.4, 420]], 1, swell(2, 1.4)), 0, 0.4]]); },
    doorTug: (r) => mix(0.6, [[mul(bp(noise(0.12, r), glide(1300, 2900, 0.05), 1), ad(0.003, 0.08)), 0, 1], [thump(0.3, 160, 70, 0.1), 0.01, 0.7], [mul(osc(0.5, midi(62), 'tri'), ad(0.01, 0.35)), 0.01, 0.3]]),
    // the light in it changes, and it turns the other way
    doorTurn: (r) => { const d = 5.2, out = mix(d, [[mul(lp(noise(d, r, 'brown'), 190), swell(1.6, 3)), 0, 0.9], [whoosh(r, d, [[0, 300], [1.8, 1900], [5.2, 500]], 1.1, swell(1.8, 3.2)), 0, 0.5]]); [[55, 57], [59, 62], [62, 66], [67, 69], [71, 74]].forEach(([a, b], i) => add(out, mul(formant(saws(d, t => midi(a + (b - a) * Math.min(1, Math.max(0, (t - 1) / 1.5))), r, 4, 0.009, { vib: 0.01, vd: 0.4 }), AH, 3.4), swell(2.1, 2.8)), 0, 0.17 - i * 0.012)); add(out, twinkle(r, d - 0.6, 48, 1600, 7000, 3.6), 0.5, 0.2); add(out, thump(1.4, 66, 30, 1), 2.4, 0.7); return out; },
    // four notes of a song that nobody finished
    doorLast: (r) => { const d = 6.4, out = glow(r, d, [38, 50, 57, 62, 66], 1, 5, 0.12); [[78, 0.05], [76, 0.75], [74, 1.0], [69, 1.5]].forEach(([m, at]) => { add(out, gold(r, 4, m, 3), at, 0.62); add(out, bell(3.6, midi(m - 12), 2.6), at, 0.2); }); add(out, sing(r, d, [50, 57, 62, 66], AH, swell(1.4, 4.6), 0.12)); add(out, thump(1.6, 62, 29, 1.2), 0, 0.9); return out; },
    // ---------- Mossbrook, a Tuesday ----------
    flourPoof: (r) => mix(1.7, [[poof(r, 0.9, 2100, 190, 0.26), 0, 1], [mul(hp(noise(1.6, r), 3800), ad(0.03, 1.3)), 0.04, 0.2], [thump(0.4, 120, 52, 0.2), 0, 0.6]]),
    beanSneeze: (r) => mix(1.3, [[ha(r, 480, 0.12), 0, 0.4], [ha(r, 560, 0.16), 0.2, 0.55], [mul(hp(noise(0.34, r), 2500), ad(0.004, 0.22)), 0.46, 1], [voice(r, 0.34, glide(1050, 420, 0.24), ahr(0.006, 0.08, 0.24), { shape: OO, reed: 0.5, breath: 0.9, vib: 0 }), 0.47, 0.8], [poof(r, 0.6, 1500, 260, 0.16), 0.48, 0.5]]),
    beanLaugh: (r, v) => laugh(r, [440, 560, 660, 380, 520][v], [6, 5, 7, 5, 8][v], [0.15, 0.135, 0.12, 0.18, 0.125][v]),
    // ---------- Aerie, a windy day ----------
    // the wind had been standing still for three million evenings
    windBack: (r) => { const d = 6.4, g = pts([[0, 0], [0.9, 1], [2.1, 0.55], [3.4, 0.85], [6.4, 0]]); return mix(d, [[whoosh(r, d, [[0, 180], [0.9, 980], [2.1, 480], [3.4, 820], [6.4, 220]], 0.9, g), 0, 1], [mul(hp(noise(d, r), 2600), t => g(t) * (0.35 + 0.65 * Math.sin(TAU * 0.7 * t + 1) ** 2)), 0, 0.12], [mul(osc(d, midi(69), 'sine', { vib: 0.01, vr: 3 }), swell(1, 4)), 0, 0.12], [mul(osc(d, midi(76), 'sine', { vib: 0.012, vr: 2.6 }), swell(1.6, 3.6)), 0, 0.08]]); },
    hatLands: (r) => mix(0.4, [[poof(r, 0.3, 1300, 300, 0.1), 0, 0.9], [mul(bp(noise(0.16, r), 2400, 1), ad(0.004, 0.1)), 0, 0.35]]),
    sheepBaa: (r) => { const d = 1.05, f = 300; return mul(voice(r, d, pts([[0, f * 0.86], [0.12, f * 1.08], [0.8, f], [1.05, f * 0.8]], true), ahr(0.05, 0.62, 0.36), { shape: [[640, 1], [1750, 0.8], [2600, 0.4]], reed: 1.1, breath: 0.4, bright: 0.4, vib: 0.03, vr: 8.5 }), t => 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(TAU * 8.5 * t))); },
    pieSplat: (r) => mix(0.7, [[wet(r, 0.4, [[0, 4200], [0.06, 1500], [0.4, 260]], ad(0.003, 0.26)), 0, 1], [thump(0.3, 170, 66, 0.1), 0, 0.8], [blup(260, 520, 0.08), 0.1, 0.4], [blup(200, 390, 0.1), 0.22, 0.3], [mul(crackle(0.3, r, 260, { len: 0.003 }), ad(0.002, 0.2)), 0, 0.35]]),
    // ---------- Neon City, the last rain ----------
    // it falls again: first all of it at once, then like rain
    rainFalls: (r) => { const d = 12.4, e = pts([[0, 0], [0.25, 0.4], [0.62, 1.25], [1.3, 0.85], [9, 0.8], [12.4, 0]]), out = mix(d, [[mul(hp(noise(d, r, 'pink'), 1100), e), 0, 0.6], [mul(bp(noise(d, r), 5200, 0.6), e), 0, 0.2], [mul(bp(noise(d, r, 'brown'), 420, 0.8), e), 0, 0.5]]); for (let i = 0; i < 190; i++) { const at = 0.5 + r() * 11, f = 700 + r() * r() * 3200; add(out, blup(f, f * 1.5, 0.018 + r() * 0.03), at, (0.1 + r() * 0.24) * e(at)); } return out; },
    dropTink: (r, v) => { const f = midi([86, 90, 93, 98][v]); return mix(0.7, [[glassy(0.7, f, 0.28), 0, 0.8], [blup(f * 0.6, f * 0.9, 0.03), 0, 0.3]]); },
    flowersOut: (r) => { const out = buf(1.6); [74, 76, 78, 81, 83, 86, 90].forEach((m, i) => add(out, pluck(1.2, midi(m), r, { t60: 1, bright: 0.65 }), i * 0.045, 0.5)); add(out, mul(bp(noise(0.4, r), 2600, 0.9), ahr(0.05, 0.08, 0.24)), 0, 0.25); return out; },
    // it could have been no
    saidYes: (r) => { const d = 4.2, out = glow(r, d, [50, 57, 62, 66, 69, 73], 0.35, 3.6, 0.12); add(out, voice(r, 0.62, pts([[0, 480], [0.1, 560], [0.32, 800], [0.62, 720]], true), ahr(0.03, 0.28, 0.3), { shape: EE, reed: 0.4, breath: 0.35 }), 0, 0.8); [62, 69, 74, 78, 81, 85, 86].forEach((m, i) => add(out, gold(r, 3, m, 2.2), 0.14 + i * 0.05, 0.42)); add(out, twinkle(r, 3, 28, 2400, 7600, 1.6), 0.2, 0.18); return out; },
    panClang: (r) => { const f = 940 + r() * 60; return mix(0.7, [[modes(0.7, f, [[1, 1, 0.4], [1.47, 0.6, 0.32], [2.09, 0.5, 0.26], [2.56, 0.34, 0.16], [3.9, 0.22, 0.1]]), 0, 0.9], [mul(hp(noise(0.03, r), 2600), ad(0.0005, 0.02)), 0, 0.5]]); },
    // ---------- one of everything ----------
    appleThud: (r) => mix(0.4, [[thump(0.3, 190, 84, 0.1), 0, 1], [modes(0.2, 410, [[1, 1, 0.05], [2.4, 0.4, 0.03]]), 0, 0.5], [mul(lp(noise(0.08, r), 1600), ad(0.001, 0.04)), 0, 0.4]]),
    bubblePop: (r) => mix(0.3, [[mul(hp(noise(0.02, r), 1800), ad(0.0005, 0.012)), 0, 0.9], [blup(900, 2300, 0.05), 0, 0.8], [twinkle(r, 0.28, 3, 3400, 7000, 0.05), 0.01, 0.2]]),
    blowOut: (r) => mix(1.0, [[ha(r, 420, 0.1, OO), 0, 0.12], [mul(bp(noise(0.8, r, 'pink'), pts([[0, 700], [0.25, 1700], [0.8, 900]], true), 0.8), ahr(0.1, 0.35, 0.34)), 0.05, 1]]),
    candleOut: (r) => mix(0.5, [[mul(bp(noise(0.3, r), glide(3200, 900, 0.2), 1.1), ad(0.004, 0.18)), 0, 0.9], [mul(bp(noise(0.3, r), glide(2600, 800, 0.2), 1.1), ad(0.004, 0.16)), 0.1, 0.6], [mul(bp(noise(0.24, r), glide(2900, 900, 0.18), 1.1), ad(0.004, 0.16)), 0.2, 0.5]]),
    // a whole party
    partyYay: (r) => { const d = 1.9, out = buf(d); for (let i = 0; i < 7; i++) { const f = 400 + r() * 330; add(out, voice(r, 1.25, pts([[0, f * 0.85], [0.3, f * 1.35], [0.8, f * 1.25], [1.25, f * 0.95]], true), ahr(0.05, 0.6, 0.6), { shape: i % 2 ? EE : AH, reed: 0.45, breath: 0.4, vib: 0.02 }), r() * 0.16, 0.34); } for (let i = 0; i < 16; i++) add(out, mul(bp(noise(0.05, r), 1100 + r() * 900, 0.9), ad(0.001, 0.03)), 0.35 + r() * 1.2, 0.36); return out; },
    dogChomp: (r) => mix(0.35, [[mul(bp(noise(0.05, r), 1500, 0.9), ad(0.001, 0.035)), 0, 1], [thump(0.12, 260, 120, 0.05), 0, 0.7], [mul(bp(noise(0.05, r), 1200, 0.9), ad(0.001, 0.03)), 0.12, 0.6]]),
    dogPaws: (r) => { const out = buf(0.7); [0, 0.07, 0.17, 0.24, 0.36, 0.43].forEach(t => { add(out, mul(lp(noise(0.05, r), 1500), ad(0.002, 0.03)), t, 0.8); add(out, mul(hp(noise(0.02, r), 3800), ad(0.001, 0.012)), t, 0.25); }); return out; },
    // from the nose to the tail
    dogShake: (r) => mul(mix(0.95, [[mul(bp(noise(0.9, r, 'pink'), 900, 0.7), ahr(0.08, 0.5, 0.3)), 0, 1], [mul(hp(noise(0.9, r), 3400), ahr(0.1, 0.45, 0.3)), 0, 0.25]]), t => 0.12 + 0.88 * Math.pow(Math.abs(Math.sin(TAU * 6.8 * t * (1 - 0.18 * t))), 1.5)),
    dogBark: (r, v) => { const f = [610, 660, 560][v], one = k => mix(0.24, [[voice(r, 0.17, glide(f * 1.15 * k, f * 0.58 * k, 0.12), ahr(0.006, 0.05, 0.11), { shape: AH, reed: 1.1, breath: 0.6, bright: 0.45, vib: 0 }), 0, 1], [mul(bp(noise(0.05, r), 1700, 0.8), ad(0.001, 0.03)), 0, 0.5], [thump(0.1, 220, 110, 0.05), 0, 0.5]]); return v === 2 ? mix(0.62, [[one(1), 0, 1], [one(1.08), 0.23, 0.9]]) : mix(0.3, [[one(1), 0, 1]]); },
    // the bell that stood in the middle of a swing
    noonBell: (r) => { const d = 6, f = midi(62); return mix(d, [[modes(d, f, [[0.5, 0.6, 9], [1, 1, 6.5], [1.2, 0.5, 4.4], [1.5, 0.3, 3.4], [2, 0.55, 3.2], [2.67, 0.2, 1.8], [3.01, 0.24, 1.4], [4.1, 0.12, 0.8], [5.4, 0.08, 0.5]]), 0, 1], [mul(osc(d, f * 1.0032), ad(0.004, 6)), 0, 0.4], [mul(hp(noise(0.05, r), 1800), ad(0.0005, 0.03)), 0, 0.25]]); },
    woodTok: (r) => mix(0.25, [[modes(0.2, 640 + r() * 40, [[1, 1, 0.05], [2.6, 0.5, 0.03], [4.8, 0.25, 0.02]]), 0, 1], [thump(0.12, 200, 120, 0.05), 0, 0.5]]),
    clockTick: (r) => mix(0.16, [[modes(0.1, 2300, [[1, 1, 0.025], [1.9, 0.5, 0.018]]), 0, 1], [mul(hp(noise(0.01, r), 3000), ad(0.0003, 0.006)), 0, 0.5]]),
    kingFalls: (r) => mix(0.7, [[modes(0.2, 560, [[1, 1, 0.05], [2.7, 0.5, 0.03]]), 0, 0.9], [modes(0.2, 700, [[1, 1, 0.05], [2.7, 0.5, 0.03]]), 0.15, 0.6], [modes(0.2, 660, [[1, 1, 0.04], [2.7, 0.5, 0.03]]), 0.25, 0.4], [modes(0.2, 690, [[1, 1, 0.04]]), 0.32, 0.26], [modes(0.2, 680, [[1, 1, 0.04]]), 0.37, 0.18]]),
    // it was the ugly cup
    cupCrash: (r) => { const d = 1.5, out = mix(d, [[mul(hp(noise(0.14, r), 1700), ad(0.0006, 0.08)), 0, 1], [thump(0.2, 210, 100, 0.06), 0, 0.5], [wet(r, 0.4, [[0, 3000], [0.4, 500]], ad(0.004, 0.26)), 0.01, 0.4]]); for (let i = 0; i < 12; i++) { const f = 1700 + r() * 3600; add(out, modes(0.4, f, [[1, 1, 0.1 + r() * 0.14], [1.58, 0.5, 0.08], [2.4, 0.3, 0.05]]), Math.pow(r(), 1.6) * 0.75, 0.3 * (1 - i * 0.05)); } return out; },
    dripsOff: (r) => { const out = buf(1.5); for (let i = 0; i < 16; i++) { const f = 520 + r() * 900; add(out, blup(f, f * 1.7, 0.04), Math.pow(r(), 0.7) * 1.3, 0.3 + r() * 0.4); } add(out, mul(hp(noise(1.3, r), 3000), ahr(0.2, 0.3, 0.8)), 0, 0.12); return out; },
    whalePlunge: (r) => { const d = 2.8, out = mix(d, [[thump(1.4, 84, 30, 0.9), 0, 1], [wet(r, d, [[0, 700], [0.18, 4600], [0.7, 2400], [2.8, 300]], ahr(0.05, 0.4, 2.2)), 0, 1], [mul(hp(noise(1.6, r), 3600), ahr(0.12, 0.2, 1.2)), 0.05, 0.24]]); for (let i = 0; i < 24; i++) { const f = 260 + r() * 800; add(out, blup(f, f * 1.8, 0.05), 0.5 + r() * 2, 0.16); } return out; },
    softPuff: (r) => mix(1.6, [[whoosh(r, 1.5, [[0, 500], [0.3, 1400], [1.5, 600]], 0.9, ahr(0.16, 0.2, 1.1)), 0, 0.9], [twinkle(r, 1.4, 8, 2800, 6400, 0.9), 0.2, 0.1]]),
    littleChimes: (r) => { const out = buf(2.6), L = [74, 76, 81, 83, 86, 88]; for (let i = 0; i < 8; i++) add(out, bell(1.8, midi(any(r, L)), 1.3), i * 0.13 + r() * 0.09, 0.4 - i * 0.025); return out; },
    snowMelt: (r) => { const out = buf(2.6); [86, 83, 81, 78, 76, 74, 71, 69].forEach((m, i) => { add(out, pluck(1.2, midi(m), r, { t60: 0.8, bright: 0.4 }), i * 0.19 + r() * 0.03, 0.4); const f = 600 + r() * 500; add(out, blup(f, f * 1.6, 0.05), i * 0.19 + 0.1, 0.36); }); add(out, wet(r, 1.4, [[0, 1500], [1.4, 260]], ahr(0.3, 0.3, 0.8)), 0.7, 0.4); return out; },
    farThunder: (r) => { const d = 5.4, out = buf(d); for (let i = 0; i < 9; i++) { const at = i ? 0.2 + r() * 3 : 0, len = 1 + r() * 1.6; add(out, mul(lp(noise(len, r, 'brown'), glide(420 - i * 24, 90, len)), ahr(0.03 + r() * 0.12, len * 0.2, len * 0.6)), at, (1 - at / 4.4) * (0.6 + r() * 0.5)); } add(out, thump(2, 58, 27, 1.4), 0.02, 0.8); return out; },
    rocketBloom: (r) => mix(2, [[thump(1.2, 88, 34, 0.6), 0, 1], [mul(lp(noise(1, r), 900), ad(0.003, 0.5)), 0, 0.7], [twinkle(r, 1.8, 22, 1900, 6400, 0.9), 0.1, 0.3]]),
    crowdOooh: (r) => { const d = 2.4, out = buf(d); for (let i = 0; i < 8; i++) { const f = 250 + r() * 260; add(out, voice(r, 2, pts([[0, f * 0.9], [0.55, f * 1.36], [1.2, f * 1.2], [2, f * 0.86]], true), ahr(0.18, 0.8, 0.95), { shape: OO, reed: 0.36, breath: 0.4, vib: 0.012 }), r() * 0.22, 0.34); } return out; },
    rocketCrackle: (r) => mix(2.4, [[mul(hp(crackle(2.3, r, glide(150, 16, 2.1), { len: 0.004 }), 1600), ahr(0.05, 1, 1.2)), 0, 0.9], [twinkle(r, 2.2, 30, 2600, 7600, 1.8), 0, 0.2]])
  };
}
const pour = [[0, 380], [0.5, 760], [1.6, 1300]];
export { FINALE_VERSIONS, TEA_VERSIONS };
export const END_VERSIONS = { i_solo: 4, i_low: 3, i_box: 3, kingSay: 4, toLight: 5, beanLaugh: 5, dropTink: 4, dogBark: 3, inkDive: 3, inkHot: 2, inkSpike: 3, inkUp: 2, inkWrite: 3, inkLine: 2, inkWritten: 1, inkCut: 2, inkShake: 2, inkFree: 3, inkDown: 3, inkSlosh: 2, inkPour: 1, inkSplash: 3, inkLob: 2, inkCrouch: 1, inkStamp: 1, inkClump: 2, inkCrack: 1, inkEmerge: 2, inkRise: 1, inkWave: 1, inkWon: 1, inkBack: 1, letGo: 1, momentGo: 1, keptGo: 1, birdLaid: 1, birdFly: 1, pagesFly: 1, edgeMist: 1, wade: 4, doorPull: 1, doorTug: 2, doorTurn: 1, doorLast: 1, flourPoof: 1, beanSneeze: 1, windBack: 1, hatLands: 1, sheepBaa: 1, pieSplat: 1, rainFalls: 1, flowersOut: 1, saidYes: 1, panClang: 2, appleThud: 2, bubblePop: 1, blowOut: 1, candleOut: 1, partyYay: 1, dogChomp: 1, dogPaws: 1, dogShake: 1, noonBell: 1, woodTok: 2, clockTick: 1, kingFalls: 1, cupCrash: 1, dripsOff: 1, whalePlunge: 1, softPuff: 1, littleChimes: 1, snowMelt: 1, farThunder: 1, rocketBloom: 1, crowdOooh: 1, rocketCrackle: 1, ...KING_VERSIONS };
