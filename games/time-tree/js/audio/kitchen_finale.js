// The sounds of the ending: the voices of beans in the big films, a crown that falls in twigs, a page as big as a sail,
// a clock that is allowed to strike, six old friends who go up as the first notes of a song, a wind that comes back
// after nine thousand years, a seed that falls through all the ages, a Heart that comes home, and a night of lanterns.
// Made from maths like the rest. K: the kitchen's tools, D: the dragon's voices, E: paper, ink and gold (kitchen_end.js).
const TAU = Math.PI * 2;
// ah, eh, ee, oh, oo: the shapes a small round mouth can make
const MOUTH = [[[760, 1], [1280, 0.6], [2650, 0.2]], [[560, 1], [1850, 0.5], [2600, 0.25]], [[340, 0.9], [2280, 0.6], [3000, 0.3]], [[520, 1], [920, 0.55], [2500, 0.12]], [[370, 1], [800, 0.42], [2400, 0.1]]];
// the first bar and a half of Orin's song: one note for each of them
const PHRASE = [78, 76, 74, 69, 71, 74];

export function finaleSounds(K, D, E) {
  const { osc, saws, noise, crackle, pluck, modes, lp, hp, bp, formant, mul, add, buf, mix, bell, twinkle, whoosh, thump, midi, glide, pts, ad, ahd, swell, ahr } = K, { voice } = D, { nib, sheet, flutter, gold, glow, sing, glassy, OO, AH } = E;
  const beat = (r, d = 1.1, f = 62) => mix(d, [[thump(0.5, f * 1.35, f * 0.72, 0.34), 0, 1], [thump(0.5, f * 1.15, f * 0.66, 0.3), 0.24, 0.7], [mul(lp(noise(0.5, r, 'brown'), 240), ad(0.01, 0.3)), 0, 0.35]]);
  // a throat, and a mouth in front of it (body: how much of a hum there is under the vowel; air: breath)
  const mouth = (r, d, F, S, body, air) => mix(d, [[lp(formant(saws(d, F, r, 2, 0.004), S, 4.5), 4600), 0, 2.1], [osc(d, F), 0, body], [formant(noise(d, r, 'pink'), S, 3.5), 0, air]]);
  const wood = (r, d, f, k = 1) => mix(d, [[modes(d, f, [[1, 1, 0.09 * k], [2.7, 0.6, 0.06 * k], [5.1, 0.35, 0.035 * k]]), 0, 1], [mul(bp(noise(0.03, r), f * 2.4, 0.9), ad(0.0006, 0.018)), 0, 0.7]]);
  // leaves: thousands of little dry touches, close together
  const rustle = (r, d, n, lo, hi, env) => { const out = buf(d); for (let i = 0; i < n; i++) { const t = r() * (d - 0.08), len = 0.02 + r() * 0.05; add(out, mul(bp(noise(len, r), lo * Math.pow(hi / lo, r()), 1.1), ahr(len * 0.2, len * 0.2, len * 0.6)), t, env(t) * (0.3 + r() * 0.7)); } return out; };
  const blup = (f0, f1, d) => mul(osc(d, glide(f0, f1, d * 0.75)), ahr(0.006, d * 0.25, d * 0.68));
  // a small iron hook that would like some oil
  const fmSqueak = (d, a, b) => mix(d, [[osc(d, glide(a, b, d)), 0, 0.7], [osc(d, t => glide(a, b, d)(t) * 2.76), 0, 0.3], [osc(d, t => glide(a, b, d)(t) * 4.1), 0, 0.16]]);
  const paper = (r, d = 0.22) => mix(d, [[flutter(r, d, 30, 1500, 2600, ahr(0.015, d * 0.3, d * 0.55)), 0, 0.8], [mul(bp(noise(0.05, r), 2300, 0.9), ad(0.002, 0.04)), 0, 0.5]]);
  return {
    // ---------- voices ----------
    // an old bean: thin and warm, and it trembles a little (two of each vowel)
    sylOld: (r, v) => { const d = 0.78, f = 188 * (0.985 + 0.03 * r()), ph = r() * TAU; return mul(mouth(r, d, t => f * (t < 0.05 ? 0.94 + t * 1.2 : 1) * (1 + 0.016 * Math.sin(TAU * 4.7 * t + ph) * Math.min(1, t / 0.15)), MOUTH[v >> 1], 0.3, 0.55), t => ahr(0.026, 0.42, 0.32)(t) * (0.9 + 0.1 * Math.sin(TAU * 7.1 * t + ph))); },
    // a young one: round and clear
    sylBean: (r, v) => { const d = 0.6, f = 352 * (0.985 + 0.03 * r()), ph = r() * TAU; return mul(mouth(r, d, t => f * (t < 0.035 ? 0.93 + t * 2 : 1) * (1 + 0.007 * Math.sin(TAU * 5.6 * t + ph)), MOUTH[v >> 1].map(([a, g]) => [a * 1.2, g]), 0.34, 0.24), ahr(0.014, 0.3, 0.27)); },
    // how a word begins: the tip of a tongue, a little air, a closed mouth
    sylTap: (r, v) => v === 0 ? mul(bp(noise(0.05, r), 2900, 0.8), ad(0.0015, 0.022)) : v === 1 ? mul(bp(noise(0.11, r), 5200, 0.9), ahr(0.025, 0.03, 0.05)) : mul(mix(0.1, [[osc(0.1, 210), 0, 0.7], [bp(noise(0.1, r, 'pink'), 420, 2), 0, 0.5]]), ahr(0.02, 0.03, 0.05)),

    // ---------- the ribbon ----------
    // he feels the knot: the first two notes of a song he has not finished
    knotKnows: (r) => mix(4.2, [[gold(r, 3.2, 78, 2.6), 0, 0.8], [gold(r, 3, 76, 2.4), 0.62, 0.7], [gold(r, 3, 74, 2.8), 0.92, 0.75], [sing(r, 4, [50, 57, 62], OO, swell(1.1, 2.6), 0.16), 0.1, 1]]),
    // everything he wrote on himself lets go of him: the quills run backwards, and it turns to light
    kingUnwrites: (r) => { const d = 5.4, w = nib(r, d - 0.6, 74, 2300), out = buf(d); for (let i = 0; i < w.length; i++) out[w.length - 1 - i] = w[i] * 0.34; mul(out, t => Math.min(1, t / 0.6) * Math.max(0, 1 - Math.max(0, t - 3.4) / 1.9)); add(out, glow(r, d, [50, 57, 62, 66, 69], 2.4, 2.8, 0.1), 0, 1); add(out, whoosh(r, d, [[0, 260], [2.6, 1500], [4.6, 3600]], 1.2, swell(2.8, 2.4)), 0, 0.42); for (let i = 0; i < 26; i++) add(out, bell(1.4, midi([74, 76, 78, 81, 83, 86, 88, 90][(r() * 8) | 0]), 0.8, 2, 0.7), 0.5 + i * 0.15 + r() * 0.1, 0.05 + 0.05 * r()); return out; },
    // a cloak as big as a house, and nobody in it
    cloakFalls: (r) => { const d = 3.8; return mix(d, [[whoosh(r, 1.5, [[0, 900], [0.6, 520], [1.4, 150]], 0.8, ahr(0.25, 0.5, 0.75)), 0, 1], [flutter(r, 1.7, 9, 380, 900, ahr(0.2, 0.7, 0.8)), 0, 0.7], [mul(lp(noise(1.5, r, 'brown'), glide(520, 90, 1)), ad(0.02, 1.1)), 1.02, 1.3], [thump(0.9, 74, 34, 0.6), 1.06, 0.8], [sheet(r, 0.5, 1300), 1.2, 0.35], [sheet(r, 0.45, 1700), 1.55, 0.28], [whoosh(r, 1.7, [[0, 700], [1.7, 240]], 0.7, ahr(0.2, 0.3, 1.1)), 1.3, 0.4]]); },
    // the crown comes down in small pieces
    twig: (r, v) => { const f = [1050, 1320, 880, 1500][v], d = 0.7; return mix(d, [[wood(r, 0.3, f), 0, 1], [wood(r, 0.25, f * 1.12), 0.13 + r() * 0.03, 0.5], [wood(r, 0.2, f * 0.93), 0.23 + r() * 0.04, 0.28], [mul(crackle(0.12, r, 700, { len: 0.002 }), ad(0.002, 0.08)), 0, 0.25]]); },

    // ---------- the last page ----------
    // it is as big as Sprig, and has never been turned before
    lastTurn: (r) => { const d = 3.4; return mix(d, [[flutter(r, 2.5, 7, 420, 1300, ahr(0.4, 1.3, 0.8)), 0, 0.9], [whoosh(r, 2.6, [[0, 240], [1.2, 1100], [2.5, 380]], 0.8, ahr(0.5, 1.2, 0.9)), 0, 0.6], [mul(crackle(2.3, r, t => 30 + 60 * Math.sin(Math.PI * Math.min(1, t / 2.3)), { len: 0.004 }), ahr(0.1, 1.6, 0.5)), 0, 0.3], [mul(lp(noise(0.5, r), 620), ad(0.006, 0.26)), 2.46, 1], [thump(0.5, 110, 52, 0.22), 2.46, 0.5], [sing(r, 1.8, [62, 69], OO, swell(0.8, 0.9), 0.12), 1.6, 1]]); },
    // a golden pen draws by itself, and every line is a note
    goldLine: (r) => { const d = 6.6, out = buf(d), T = [62, 66, 69, 74, 76, 78, 81, 83, 86, 90]; add(out, mul(nib(r, 5.8, 60, 2700), t => 0.8), 0, 0.16); T.forEach((m, i) => add(out, gold(r, 2.6, m, 2), 0.1 + i * 0.57, 0.42 + i * 0.02)); add(out, glow(r, d, [50, 57, 62, 69], 4.8, 1.6, 0.07), 0, 1); add(out, twinkle(r, d, 26, 2600, 7600, 5.4), 0.3, 0.1); return out; },
    goldWord: (r) => mix(3.6, [[nib(r, 1.3, 16, 2600), 0, 0.3], [gold(r, 3, 74, 2.6), 1.0, 0.7], [gold(r, 3, 78, 2.5), 1.05, 0.55], [gold(r, 3, 81, 2.4), 1.1, 0.5], [gold(r, 3, 86, 2.2), 1.16, 0.4], [sing(r, 2.5, [62, 66, 69], AH, swell(0.5, 1.9), 0.16), 0.9, 1]]),
    // something small and golden, very high up
    seedGlint: (r) => mix(3, [[bell(2.8, midi(93), 2.2, 2, 0.5), 0, 0.5], [bell(2.6, midi(98), 1.8, 2, 0.4), 0.16, 0.36], [bell(2.4, midi(105), 1.4, 2, 0.3), 0.3, 0.2], [twinkle(r, 2.4, 9, 4200, 9000, 1.4), 0.2, 0.12]]),

    // ---------- goodbye ----------
    heartFree: (r) => mix(3.6, [[beat(r, 1.1, 62), 0, 0.8], [beat(r, 1.1, 62), 1.25, 0.7], [glow(r, 3.5, [62, 66, 69, 74], 1.5, 1.9, 0.1), 0, 1], [mul(osc(3.4, glide(midi(62), midi(74), 2.4, 1.2)), swell(1.8, 1.4)), 0, 0.14], [twinkle(r, 3.2, 14, 2600, 7000, 2.2), 0.5, 0.12]]),
    // the great clock strikes
    twelve: (r) => { const d = 5.6; return mix(d, [[modes(d, midi(50), [[0.5, 0.55, 5.4], [1, 1, 4.6], [1.19, 0.5, 3.4], [1.5, 0.34, 2.8], [2, 0.55, 2.6], [2.52, 0.26, 1.7], [3.01, 0.2, 1.2], [4.16, 0.12, 0.7], [5.43, 0.07, 0.4]]), 0, 0.9], [mul(bp(noise(0.05, r), 1500, 0.8), ad(0.001, 0.03)), 0, 0.35], [thump(0.4, 140, 72, 0.16), 0, 0.3]]); },
    // one of them goes up, and is a note of the song
    starUp: (r, v) => { const m = PHRASE[v], d = 4; return mix(d, [[gold(r, 3.6, m, 3), 0.05, 0.9], [gold(r, 3.2, m - 12, 2.6), 0.05, 0.42], [gold(r, 3, m + 12, 2), 0.2, 0.26], [voice(r, 1.7, pts([[0, midi(m) * 0.97], [0.12, midi(m)], [1.7, midi(m)]], true), ahr(0.18, 0.5, 1), { shape: AH, reed: 0.42, breath: 0.5, vib: 0.012 }), 0.1, 0.24], [whoosh(r, 1.9, [[0, 600], [1.6, 5200]], 2.2, swell(0.9, 0.9)), 0, 0.22], [twinkle(r, 3, 18, 3000, 9000, 2), 0.3, 0.13]]); },

    // ---------- the first sunset ----------
    // the wind, for the first time in nine thousand years
    windHome: (r) => { const d = 9; return mix(d, [[mul(bp(noise(d, r, 'pink'), t => 300 + 420 * Math.sin(Math.PI * Math.min(1, t / 7)) + 90 * Math.sin(t * 1.7), 0.9), swell(4.2, 4.6)), 0, 1], [mul(bp(noise(d, r), t => 1300 + 700 * Math.sin(t * 0.9 + 1), 1.4), swell(4.6, 4)), 0, 0.28], [mul(lp(noise(d, r, 'brown'), 160), swell(3.6, 5)), 0, 0.7]]); },
    // every leaf of the Tree lets go
    leavesGo: (r) => { const d = 9; return mix(d, [[rustle(r, d, 900, 1900, 6200, t => Math.pow(Math.sin(Math.PI * Math.min(1, t / 9)), 0.7) * (0.6 + 0.4 * Math.sin(t * 2.1))), 0, 0.9], [mul(bp(noise(d, r), 3400, 0.7), t => 0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, t / 9)), 2)), 0, 0.3], [sing(r, 7, [38, 45, 50], OO, swell(2.6, 4), 0.2), 0.4, 0.8], [mul(bp(saws(5, glide(58, 41, 4), r, 2, 0.02), 320, 2.4), t => Math.max(0, Math.sin(t * 2.3)) ** 3 * Math.max(0, 1 - t / 5)), 0.3, 0.35]]); },
    // the last bit of the sun
    sunGone: (r) => { const d = 7; return mix(d, [[modes(d, midi(38), [[1, 1, 6], [2, 0.5, 4.4], [2.76, 0.26, 3], [4.07, 0.14, 1.8]]), 0, 0.6], [sing(r, 6.6, [50, 57, 62, 66], OO, swell(0.9, 5), 0.16), 0, 1], [mul(osc(3, glide(midi(86), midi(98), 0.5)), swell(0.12, 1.4)), 0, 0.09], [whoosh(r, 5, [[0, 1600], [4.8, 220]], 0.8, ahr(0.4, 1, 3.4)), 0, 0.3]]); },
    // it comes down through the dark, turning
    seedFalls: (r) => { const d = 8.4, out = buf(d), S = [98, 95, 93, 90, 86, 83, 81, 78, 76, 74, 71, 69, 66, 64, 62]; S.forEach((m, i) => add(out, bell(2.2, midi(m), 1.5, 2, 0.7), 0.05 + i * 0.5 + (r() - 0.5) * 0.06, 0.3 + i * 0.018)); add(out, mul(osc(d, t => glide(midi(93), midi(62), 8)(t) * (1 + 0.012 * Math.sin(TAU * 3.2 * t))), ahr(1.2, 5.6, 1.4)), 0, 0.08); add(out, whoosh(r, d, [[0, 4200], [8, 700]], 2, ahr(1.6, 5, 1.6)), 0, 0.16); add(out, twinkle(r, d, 40, 3000, 9000, 7.4), 0.2, 0.08); return out; },
    seedPast: (r) => mix(3.4, [[whoosh(r, 2.4, [[0, 500], [1.1, 3400], [2.3, 700]], 1.3, ahr(0.8, 0.4, 1.1)), 0, 0.8], [mul(osc(2.6, pts([[0, midi(81)], [1.1, midi(81)], [1.5, midi(76)], [2.6, midi(74)]], true)), swell(1.15, 1.2)), 0, 0.16], [twinkle(r, 2.8, 30, 2600, 8400, 1.6), 0.6, 0.18], [gold(r, 2.2, 86, 1.8), 1.05, 0.4], [gold(r, 2.2, 81, 1.8), 1.18, 0.36]]),
    // from his hands into two others: it skips a beat, and goes on
    heartGiven: (r) => mix(5, [[beat(r, 1.1, 58), 0, 0.8], [beat(r, 1.1, 66), 1.75, 0.9], [beat(r, 1.1, 66), 2.75, 0.8], [beat(r, 1.1, 66), 3.75, 0.66], [glow(r, 3.8, [62, 69, 74, 78], 0.8, 2.6, 0.09), 1.05, 1], [gold(r, 3, 74, 2.6), 1.2, 0.5], [gold(r, 3, 78, 2.6), 1.34, 0.46], [gold(r, 3, 81, 2.6), 1.48, 0.42]]),

    // ---------- the first morning of all ----------
    // it reaches the ground, and the light goes in
    firstSeed: (r) => { const d = 5.4; return mix(d, [[thump(1.2, 120, 40, 0.8), 0, 0.9], [mul(lp(noise(0.6, r, 'brown'), 420), ad(0.004, 0.4)), 0, 0.7], [glow(r, d, [38, 50, 57, 62], 0.3, 4.6, 0.12), 0, 1], [gold(r, 4, 62, 3.4), 0.02, 0.7], [gold(r, 4, 69, 3), 0.1, 0.5], [twinkle(r, 4, 34, 2200, 8000, 2.8), 0.1, 0.16], [whoosh(r, 3.4, [[0, 300], [0.5, 1800], [3.2, 300]], 0.9, ahr(0.08, 0.5, 2.6)), 0, 0.4]]); },
    // two leaves
    sprout: (r) => mix(2.6, [[mul(osc(0.24, glide(240, 620, 0.12)), ahr(0.01, 0.06, 0.16)), 0, 0.8], [mul(bp(noise(0.2, r), glide(700, 2600, 0.12), 1.4), ahr(0.02, 0.05, 0.12)), 0, 0.5], [mul(crackle(0.7, r, 60, { len: 0.004 }), ahr(0.05, 0.3, 0.3)), 0, 0.4], [gold(r, 2.2, 86, 1.8), 0.16, 0.5], [gold(r, 2.2, 90, 1.7), 0.42, 0.45], [sheet(r, 0.24, 2600), 0.14, 0.14]]),
    // years and years, in nine seconds
    treeGrows: (r) => { const d = 11, out = buf(d), k = t => Math.min(1, t / 8.6); add(out, mul(lp(noise(d, r, 'brown'), t => 90 + 240 * k(t)), t => 0.3 + 0.9 * k(t) * (t > 8.6 ? Math.max(0, 1 - (t - 8.6) / 2.2) : 1)), 0, 0.9); for (let i = 0; i < 34; i++) { const t = 0.2 + i * 0.25 + r() * 0.12, f = 330 * Math.pow(0.32, k(t)) * (0.85 + r() * 0.3), len = 0.12 + 0.3 * k(t); add(out, mul(bp(saws(len, glide(f * 0.22, f * 0.3, len), r, 2, 0.03), f * 2.4, 3), ahr(0.02, len * 0.4, len * 0.5)), t, 0.28 + 0.4 * r()); add(out, mul(crackle(len, r, 90, { len: 0.004 }), ahr(0.01, len * 0.4, len * 0.5)), t, 0.4); } add(out, rustle(r, 9.6, 620, 2200, 6500, t => k(t) ** 1.6), 0.6, 0.8); [50, 57, 62, 64, 66, 69, 74, 76, 78, 81, 86].forEach((m, i) => add(out, sing(r, d - i * 0.75, [m], i % 2 ? AH : OO, swell(1.2, d - i * 0.75 - 1.6), 0.09), i * 0.75, 0.55)); return out; },
    // and something in it begins to beat
    firstBeat: (r) => { const d = 6.6; return mix(d, [[beat(r, 1.2, 56), 0, 1.1], [beat(r, 1.2, 56), 1.5, 0.9], [beat(r, 1.2, 58), 2.7, 0.85], [beat(r, 1.2, 60), 3.8, 0.8], [glow(r, d, [50, 57, 62, 66, 69, 74], 0.7, 5.4, 0.1), 0.04, 1], [sing(r, 5.6, [62, 69, 74, 78], AH, swell(0.6, 4.8), 0.13), 0.1, 1], [gold(r, 4, 74, 3.4), 0.05, 0.5], [gold(r, 4, 78, 3.2), 0.2, 0.44], [gold(r, 4, 81, 3), 0.35, 0.4], [gold(r, 4, 86, 2.8), 0.5, 0.34]]); },

    // ---------- the Heart comes home ----------
    heartHome: (r) => { const d = 9; return mix(d, [[thump(1.8, 96, 30, 1.2), 0, 1.1], [beat(r, 1.2, 62), 0.02, 0.7], [beat(r, 1.2, 62), 1.3, 0.9], [beat(r, 1.2, 62), 2.4, 0.9], [glow(r, d, [50, 57, 62, 66, 69, 74, 78], 0.35, 7.6, 0.11), 0, 1], [sing(r, 8, [62, 66, 69, 74, 78], AH, swell(0.5, 7), 0.15), 0.05, 1], [mul(hp(noise(4, r), 3800), ad(0.02, 3)), 0, 0.16], ...[74, 78, 81, 86, 90].map((m, i) => [gold(r, 4, m, 3.4), 0.05 + i * 0.11, 0.42]), [twinkle(r, 7, 60, 2400, 8600, 5), 0.2, 0.14]]); },
    // light runs up through the bark
    veinRun: (r) => { const d = 4.6, out = buf(d); [50, 57, 62, 66, 69, 74, 78, 81, 86, 90, 93].forEach((m, i) => add(out, gold(r, 2.4, m, 1.9), i * 0.2, 0.34 + i * 0.02)); add(out, whoosh(r, 3.4, [[0, 240], [2.6, 3600]], 1.4, swell(2.4, 0.9)), 0, 0.5); add(out, rustle(r, 3, 260, 2400, 6800, swell(1.2, 1.6)), 1.4, 0.6); return out; },
    // and out over the whole land
    goldWave: (r) => { const d = 9; return mix(d, [[whoosh(r, 7.6, [[0, 160], [1.6, 1500], [4, 2600], [7.4, 500]], 0.8, ahr(0.9, 2.6, 4)), 0, 1], [mul(lp(noise(6, r, 'brown'), 200), ahr(0.5, 1.4, 3.9)), 0, 0.9], [rustle(r, 7.6, 520, 2000, 6400, t => Math.pow(Math.sin(Math.PI * Math.min(1, t / 7.6)), 0.8)), 0.4, 0.7], [glow(r, 8.6, [50, 57, 62, 69, 74], 1.8, 6, 0.09), 0, 1], [twinkle(r, 8, 80, 2300, 8000, 6.6), 0.5, 0.12]]); },
    // eleven thousand years later somebody turns the light on
    cityHeart: (r) => { const d = 7.4, out = buf(d); [50, 57, 62, 66, 69, 74, 78, 81].forEach((m, i) => { add(out, mul(saws(1.7, midi(m), r, 3, 0.006), ad(0.01, 1.3)), 0.1 + i * 0.32, 0.1); add(out, glassy(2, midi(m + 12)), 0.1 + i * 0.32, 0.2); }); add(out, glow(r, d, [38, 50, 57, 62, 66], 2.7, 4, 0.11), 0, 1); add(out, mul(osc(d, 73.4), t => 0.5 * Math.min(1, t / 2.6) * Math.max(0, 1 - Math.max(0, t - 4) / 3.2) * (0.75 + 0.25 * Math.sin(TAU * 1.1 * t))), 0, 0.3); add(out, beat(r, 1.2, 62), 2.7, 0.9); add(out, beat(r, 1.2, 62), 3.9, 0.7); return out; },

    // ---------- Lantern Night ----------
    // a flame in paper
    lanternLit: (r, v) => mix(1.3, [[mul(bp(noise(0.3, r), glide(700, 1900, 0.12), 1), ahr(0.03, 0.06, 0.2)), 0, 0.6], [paper(r, 0.2), 0.02, 0.4], [gold(r, 1.1, [74, 78, 81, 86][v], 0.9), 0.1, 0.42]]),
    // somebody lets go of one
    lanternUp: (r, v) => { const m = [69, 74, 76, 78, 81, 83][v]; return mix(2.4, [[paper(r, 0.26), 0, 0.5], [whoosh(r, 1.7, [[0, 320], [1.4, 1500]], 1, swell(0.5, 1.1)), 0, 0.5], [gold(r, 2.1, m, 1.8), 0.1, 0.5], [voice(r, 0.7, pts([[0, midi(m - 12) * 0.96], [0.1, midi(m - 12)], [0.7, midi(m - 12) * 1.02]], true), ahr(0.12, 0.2, 0.36), { shape: OO, reed: 0.3, breath: 0.5 }), 0.05, 0.12]]); },
    // a hundred of them
    lanternsAll: (r) => { const d = 8.6, out = buf(d), S = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90]; for (let i = 0; i < 46; i++) { const t = Math.pow(i / 46, 1.15) * 6; add(out, gold(r, 2.2, S[Math.min(12, Math.floor(i / 46 * 9 + r() * 4))], 1.7), t + r() * 0.12, 0.16 + 0.1 * r()); if (i % 2) add(out, paper(r, 0.22), t + r() * 0.2, 0.16); } add(out, whoosh(r, 8, [[0, 240], [6, 1700], [8, 1200]], 0.8, ahr(2, 3, 3)), 0, 0.5); add(out, sing(r, 8.4, [62, 66, 69, 74], AH, swell(3.2, 5), 0.11), 0, 1); return out; },
    // small soft hands, a great many of them, and a few who cannot keep quiet
    applause: (r, v) => { const d = 3.6, out = buf(d), env = t => Math.min(1, t / 0.35) * (t > 1.9 ? Math.max(0, 1 - (t - 1.9) / 1.6) : 1); for (let i = 0; i < 120; i++) { const t = r() * 3.4, k = env(t); if (r() > k) continue; const f = 620 + r() * 900; add(out, mix(0.09, [[mul(bp(noise(0.05, r), f, 1.5), ad(0.001, 0.03)), 0, 0.9], [mul(lp(noise(0.04, r), 380), ad(0.001, 0.025)), 0, 0.5]]), t, (0.25 + 0.5 * r()) * k); }
      for (let i = 0; i < 6; i++) { const m = 69 + Math.floor(r() * 5) * 2 + v, t = 0.1 + r() * 0.9, l = 0.5 + r() * 0.45; add(out, voice(r, l, pts([[0, midi(m) * 0.8], [l * 0.35, midi(m) * 1.12], [l, midi(m) * (r() < 0.5 ? 0.84 : 1.05)]], true), ahr(0.05, l * 0.4, l * 0.5), { shape: r() < 0.5 ? AH : OO, reed: 0.5, breath: 0.3 }), t, 0.12 + 0.08 * r()); } return out; },
    // Byte takes a picture: bip, bip, a very small motor. And then the light
    photoFocus: (r) => mix(0.75, [[mul(osc(0.07, 1568), ahr(0.004, 0.04, 0.02)), 0, 0.5], [mul(osc(0.09, 2093), ahr(0.004, 0.05, 0.03)), 0.12, 0.5], [mul(bp(saws(0.36, glide(180, 320, 0.3), r, 2, 0.01), 1300, 1.6), ahr(0.03, 0.24, 0.08)), 0.27, 0.3]]),
    photoSnap: (r) => mix(3.2, [[mul(bp(noise(0.03, r), 3000, 0.9), ad(0.0006, 0.012)), 0, 1], [mul(bp(noise(0.05, r), 1500, 1.1), ad(0.0008, 0.022)), 0.055, 0.85], [thump(0.12, 260, 120, 0.05), 0, 0.5], [mul(hp(noise(0.8, r), 2400), ad(0.002, 0.34)), 0.01, 0.4], [mul(osc(1.9, glide(5200, 9200, 1.6)), ahr(0.1, 0.7, 1)), 0.3, 0.03], [gold(r, 2.8, 86, 2.4), 0.02, 0.42], [gold(r, 2.6, 93, 2), 0.09, 0.3], [twinkle(r, 2.2, 14, 3600, 9000, 1.3), 0.1, 0.14]]),
    // one more line about Sprig
    creditTick: (r, v) => { const m = [74, 76, 78, 81, 83, 86, 90][v]; return mix(1.6, [[modes(0.3, 940 + v * 30, [[1, 1, 0.05], [2.7, 0.4, 0.03]]), 0, 0.5], [gold(r, 1.5, m, 1.3), 0.008, 0.6]]); },
    // somebody turns a page, and writes two words
    penLast: (r) => mix(3.2, [[sheet(r, 0.4, 1700), 0, 0.5], [nib(r, 1.3, 13, 2500), 0.75, 0.6], [mul(bp(noise(0.03, r), 2100, 1), ad(0.0008, 0.018)), 2.3, 0.7]]),
    // and on the first morning he writes four lines (as long as MORNING1 in world/morning_things.js), and a full stop
    penMorning: (r) => mix(8.6, [[sheet(r, 0.42, 1600), 0, 0.5], [nib(r, 1.75, 17, 2400), 0.92, 0.6], [nib(r, 1.4, 16, 2600), 3.32, 0.55], [nib(r, 1.3, 15, 2550), 4.92, 0.55], [nib(r, 0.46, 5, 2350), 6.62, 0.6], [mul(bp(noise(0.03, r), 2100, 1), ad(0.0008, 0.02)), 7.4, 1], [mul(lp(noise(0.05, r), 420), ad(0.001, 0.03)), 7.4, 0.7], [sheet(r, 0.3, 1500), 8.1, 0.2]]),
    // the sun comes up, and for the first time in nine thousand years there is a bird that has something to say about it
    sunBack: (r) => { const d = 10.5, out = mix(d, [[glow(r, d, [50, 57, 62, 66, 69, 74], 3.6, 5.4, 0.1), 0, 1], [sing(r, 9, [62, 66, 69], AH, swell(3.4, 4.4), 0.13), 0.4, 0.8], [gold(r, 4, 74, 3.4), 3.1, 0.5], [gold(r, 4, 78, 3.2), 3.5, 0.44], [gold(r, 4, 81, 3), 3.9, 0.4], [gold(r, 4, 86, 3), 4.5, 0.4], [whoosh(r, 7, [[0, 240], [3, 620], [7, 300]], 0.6, swell(3, 3.6)), 0.5, 0.22]]);
      const peep = (t, a, b, l, g) => add(out, mul(osc(l, glide(a, b, l * 0.9)), ahr(0.012, l * 0.4, l * 0.5)), t, g); for (const [t, g] of [[5.0, 0.11], [6.7, 0.13], [8.5, 0.09]]) { peep(t, 3300, 4100, 0.13, g); peep(t + 0.17, 4200, 3500, 0.11, g); peep(t + 0.31, 3600, 4700, 0.2, g * 1.1); if (g > 0.1) peep(t + 0.6, 4500, 3300, 0.26, g * 0.8); } return out; },

    // ---------- the next morning, and the ones after it ----------
    // very far out something very big has a good day, and says so
    whaleCall: (r, v) => { const d = 6, F = pts(v ? [[0, 98], [0.8, 136], [2, 122], [3.2, 188], [4.4, 172], [6, 150]] : [[0, 168], [0.7, 128], [2.1, 102], [3.2, 146], [4.2, 138], [6, 104]], true), env = pts([[0, 0], [0.5, 0.8], [1.5, 1], [2.3, 0.35], [2.7, 0.5], [3.4, 1], [4.4, 0.7], [6, 0]]); return mix(d, [[mul(lp(formant(saws(d, F, r, 2, 0.003, { vib: 0.006, vr: 3 }), OO, 5), 900), env), 0, 1.6], [mul(osc(d, F), env), 0, 0.5], [mul(osc(d, t => F(t) * 2.01), t => env(t) * 0.6), 0, 0.22], [mul(bp(noise(d, r, 'pink'), t => F(t) * 4, 5), t => env(t) * 0.5), 0, 0.2]]); },
    // and comes down again. (The water needs a while to think about it)
    whaleSplash: (r) => { const d = 5.4; return mix(d, [[thump(1.6, 70, 30, 1), 0, 0.9], [mul(lp(noise(d, r, 'brown'), pts([[0, 900], [0.4, 520], [5.4, 120]], true)), ahr(0.09, 0.3, 4)), 0, 1.2], [mul(bp(noise(d, r), pts([[0, 1500], [0.9, 1100], [5.4, 420]], true), 0.7), ahr(0.3, 0.7, 3.6)), 0.05, 0.42], [rustle(r, 4.6, 260, 900, 3200, t => Math.pow(Math.sin(Math.PI * Math.min(1, t / 4.6)), 1.4)), 0.7, 0.4]]); },
    // paper on a hook, and somebody small inside it who says hello
    lanternNudge: (r) => mix(1.9, [[paper(r, 0.24), 0, 0.5], [mul(fmSqueak(0.16, 720, 980), ahr(0.03, 0.05, 0.08)), 0.1, 0.16], [mul(fmSqueak(0.18, 940, 690), ahr(0.03, 0.06, 0.08)), 0.62, 0.12], [mul(fmSqueak(0.16, 700, 900), ahr(0.03, 0.05, 0.08)), 1.16, 0.07], [gold(r, 1.6, 86, 1.3), 0.06, 0.4], [gold(r, 1.5, 81, 1.2), 0.2, 0.34]]),
    // an old chair, and a friend in it
    chairSit: (r) => mix(1.3, [[whoosh(r, 0.4, [[0, 500], [0.16, 1100], [0.4, 380]], 0.8, ahr(0.06, 0.1, 0.22)), 0, 0.5], [thump(0.3, 150, 84, 0.09), 0.14, 0.8], [mul(lp(noise(0.2, r, 'pink'), 520), ad(0.006, 0.12)), 0.14, 0.8], [mul(bp(crackle(0.5, r, t => 120 - 150 * t, { len: 0.003 }), 760, 2.4), ahr(0.04, 0.22, 0.22)), 0.24, 0.9], [mul(fmSqueak(0.34, 260, 210), ahr(0.08, 0.12, 0.13)), 0.3, 0.13], [wood(r, 0.3, 210, 1.2), 0.15, 0.4]]),
    // three drops of ink have an idea
    blotOff: (r, v) => { const f = [430, 520, 640][v]; return mix(0.5, [[blup(f, f * 2.1, 0.09), 0, 0.8], [mul(bp(noise(0.05, r), 1500, 1), ad(0.002, 0.03)), 0, 0.25], [blup(f * 1.2, f * 1.7, 0.06), 0.16, 0.3]]); },
    // and are very pleased with it
    blotGlad: (r, v) => { const m = [74, 78, 81][v]; return mix(1.2, [[blup(midi(m) * 0.7, midi(m), 0.09), 0, 0.7], [blup(midi(m + 3) * 0.7, midi(m + 3), 0.08), 0.2, 0.65], [blup(midi(m + 8) * 0.72, midi(m + 8), 0.12), 0.4, 0.8], [voice(r, 0.5, pts([[0, midi(m) * 0.9], [0.16, midi(m + 5)], [0.5, midi(m + 3)]], true), ahr(0.04, 0.16, 0.26), { shape: OO, reed: 0.35, breath: 0.4 }), 0.42, 0.2]]); },
    // a line, written by an old hand that is in no hurry
    penLine: (r, v) => { const d = 2.6; return mix(d, [[nib(r, 0.95 + v * 0.12, 9 + v * 2, 2350 + v * 90), 0, 0.6], [nib(r, 0.9, 10, 2500), 1.3 + v * 0.06, 0.55]]); },
    // one more
    newMorning: (r) => mix(5, [[gold(r, 3.6, 62, 2.8), 0, 0.4], [gold(r, 3.6, 69, 2.8), 0.14, 0.42], [gold(r, 3.6, 74, 2.8), 0.28, 0.5], [gold(r, 3.4, 78, 2.6), 0.9, 0.5], [gold(r, 3.2, 81, 2.4), 1.2, 0.42], [glow(r, 4.8, [50, 57, 62, 66], 1.3, 3.2, 0.06), 0, 1]]),
    // a bird made of a letter: down, and on its way again (in the ages where the rest of these sounds is not needed)
    teaCome: (r) => { const d = 6, out = buf(d); for (let i = 0; i < 34; i++) { const at = i * 0.148 + (i > 22 ? (i - 22) * 0.012 : 0); if (i % 9 > 6 || at > 5.5) continue; const g = 0.25 + 0.75 * Math.min(1, at / 4); add(out, mul(bp(noise(0.09, r), 1300 + (i % 2) * 800, 1), ahr(0.014, 0.014, 0.055)), at, 0.75 * g); add(out, thump(0.09, 150, 100, 0.05), at, 0.14 * g); } add(out, sheet(r, 0.24, 2300), 5.45, 0.7); add(out, sheet(r, 0.18, 2800), 5.68, 0.4); add(out, gold(r, 0.9, 81, 0.7), 5.05, 0.16); return out; },
    teaGo: (r) => { const d = 3.6, out = buf(d); add(out, sheet(r, 0.2, 2500), 0, 0.5); for (let i = 0; i < 26; i++) { const at = 0.12 + i * (0.09 + i * 0.0006), g = Math.max(0, 1 - at / 3.1); add(out, mul(bp(noise(0.08, r), 1500 + (i % 2) * 900, 1.1), ahr(0.012, 0.012, 0.05)), at, 0.8 * g); add(out, thump(0.09, 170, 110, 0.05), at, 0.2 * g); } [74, 78, 81].forEach((m, i) => add(out, gold(r, 1.9, m, 1.5), 0.3 + i * 0.16, 0.26)); return out; },
  };
}
export const FINALE_VERSIONS = { sylOld: 10, sylBean: 10, sylTap: 3, knotKnows: 1, kingUnwrites: 1, cloakFalls: 1, twig: 4, lastTurn: 1, goldLine: 1, goldWord: 1, seedGlint: 1, heartFree: 1, twelve: 1, starUp: 6, windHome: 1, leavesGo: 1, sunGone: 1, seedFalls: 1, seedPast: 1, heartGiven: 1, firstSeed: 1, sprout: 1, treeGrows: 1, firstBeat: 1, heartHome: 1, veinRun: 1, goldWave: 1, cityHeart: 1, lanternLit: 4, lanternUp: 6, lanternsAll: 1, penLast: 1, applause: 3, photoFocus: 1, photoSnap: 1, creditTick: 7, penMorning: 1, sunBack: 1, whaleCall: 2, whaleSplash: 1, lanternNudge: 1, chairSit: 1, blotOff: 3, blotGlad: 3, penLine: 3, newMorning: 1 };
// (these two are heard in every age, so they are made at the start)
export const TEA_VERSIONS = { teaCome: 1, teaGo: 1 };
