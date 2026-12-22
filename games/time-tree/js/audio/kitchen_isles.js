// The sounds of the places that only wings can reach (world/hidden_isles.js, game/sunpearls.js) and of the two
// hatchlings: ribs that sing like bone flutes, bells as big as a cottage, a night that goes home, crystal that lets go
// of its star, and the smallest sneezes in the sky. kitchen_dragon.js hands over its tools (K) and its voices (D).
const TAU = Math.PI * 2;

export function islesSounds(K, D) {
  const { osc, saws, noise, crackle, pluck, modes, lp, hp, bp, formant, mul, add, drive, buf, mix, bell, twinkle, whoosh, thump, midi, glide, pts, ad, ahr, swell } = K, { voice, poof, knock, peep } = D;
  // a rib as long as a ship: breath over the edge, then the tone comes, hollow and wide, with a slow beat in it
  const rib = (r, m, len, k = 1) => { const n = len + 1.1, f = midi(m), G = t => f * (0.985 + 0.015 * Math.min(1, t / 0.16)) * (1 + 0.004 * Math.sin(TAU * 4.1 * t)); return mix(n, [[mul(osc(n, G, 'sine'), ahr(0.09, len * 0.5, len * 0.5 + 1)), 0, 0.8 * k], [mul(osc(n, t => G(t) * 1.004, 'sine'), ahr(0.16, len * 0.5, len * 0.5 + 0.9)), 0, 0.4 * k], [mul(osc(n, t => G(t) * 3.01, 'sine'), ahr(0.05, len * 0.3, len * 0.4 + 0.5)), 0, 0.13 * k], [mul(bp(noise(n, r, 'pink'), t => G(t) * 2, 5), ahr(0.03, len * 0.35, len * 0.6)), 0, 0.5 * k], [mul(bp(noise(0.3, r, 'pink'), f * 5, 1.6), ad(0.008, 0.16)), 0, 0.35 * k], [mul(osc(n, f * 0.5, 'sine'), ahr(0.12, len * 0.4, len * 0.5 + 1)), 0, 0.35 * k]]); };
  // a great bell: the hum under it, the strike, and partials that drift against each other
  const great = (r, m, d, k = 1) => { const f = midi(m); return mix(d, [[modes(d, f, [[0.5, 0.6, 12], [1, 1, 9], [1.253, 0.36, 5.4], [1.5, 0.26, 4.2], [2.003, 0.5, 4.6], [2.52, 0.16, 2.4], [3.01, 0.2, 2], [4.17, 0.11, 1.1], [5.43, 0.07, 0.7]]), 0, 1], [mul(osc(d, f * 1.0035, 'sine'), ad(0.004, 8)), 0, 0.45], [mul(hp(noise(0.12, r), 2400), ad(0.001, 0.03)), 0, 0.22], [thump(0.4, 130, 70, 0.12), 0, 0.35]]).map(v => v * k); };
  return {
    // ---------- the old dragon ----------
    ribNote: (r) => rib(r, 62, 1.3),
    // all nine at once: the chord it went to sleep on
    ribChord: (r) => { const d = 5.6, out = buf(d); [[50, 0], [57, 0.06], [62, 0.12], [66, 0.2], [69, 0.28], [74, 0.4]].forEach(([m, at], i) => add(out, rib(r, m, 3.2), at, 0.34 - i * 0.02)); add(out, twinkle(r, d - 1, 14, 1800, 5200, 3.4), 0.6, 0.06); return out; },
    // a jaw that has not moved since the first morning
    jawOpen: (r) => { const d = 2.9; return drive(mix(d, [[mul(formant(saws(d, pts([[0, 46], [0.8, 58], [1.7, 39], [2.9, 50]], true), r, 3, 0.02), [[190, 1], [420, 0.6], [1050, 0.2]], 2.4), t => swell(1.1, 2.7)(t) * (0.6 + 0.4 * Math.sin(TAU * 11 * t))), 0, 0.8], [mul(lp(crackle(d, r, glide(70, 190, 1.6), { len: 0.005 }), 2200), swell(1.3, 2.7)), 0, 0.9], [mul(lp(noise(d, r, 'brown'), 240), swell(1.2, 2.8)), 0, 0.9], [thump(0.9, 70, 30, 0.6), 1.9, 0.8]]), 1.25); },
    // ---------- a piece of the night ----------
    nightBlow: (r) => { const d = 1.9; return mix(d, [[whoosh(r, d, [[0, 260], [0.35, 900], [1.9, 200]], 1.1, ahr(0.08, 0.5, 1.2), 'brown'), 0, 1], [mul(osc(d, glide(98, 147, 1.4), 'tri', { vib: 0.02, vr: 3.5 }), swell(0.6, 1.7)), 0, 0.3], [twinkle(r, d - 0.4, 14, 1500, 4600, 1.1), 0.15, 0.2]]); },
    // it goes up, and every star in it says good night
    nightGone: (r) => { const d = 4.2, out = mix(d, [[whoosh(r, d, [[0, 180], [1.6, 900], [4.2, 3200]], 1.3, swell(1.5, 4)), 0, 0.7], [twinkle(r, d - 0.8, 46, 1600, 7200, 3), 0.1, 0.24]]); [50, 57, 62, 66, 69, 74, 78, 81, 86].forEach((m, i) => { add(out, bell(2.2, midi(m), 1.5), 0.1 + i * 0.21, 0.2); add(out, mul(osc(1.8, midi(m), 'sine'), swell(0.7, 1.7)), 0.05 + i * 0.21, 0.12); }); return out; },
    // ---------- the Hall of Winds ----------
    skyBell: (r) => great(r, 62, 6.4),
    // ---------- the tallest crystal ----------
    glassHit: (r) => { const d = 1.3, f = 1180 + r() * 200; return mix(d, [[modes(d, f, [[1, 1, 0.7], [1.52, 0.5, 0.5], [2.31, 0.45, 0.4], [3.87, 0.3, 0.2], [5.2, 0.2, 0.12]]), 0, 0.8], [mul(crackle(0.5, r, 240), ad(0.002, 0.22)), 0, 0.8], [thump(0.3, 180, 80, 0.12), 0, 0.6]]); },
    glassBreak: (r) => { const d = 3.2, out = mix(d, [[thump(0.8, 130, 40, 0.4), 0, 1], [mul(hp(noise(0.8, r), 2600), ad(0.001, 0.34)), 0, 0.8], [mul(crackle(1.6, r, glide(420, 20, 1.2)), ad(0.003, 1)), 0, 0.9], [twinkle(r, d - 0.6, 60, 1700, 8200, 1.5), 0.02, 0.42]]); for (let i = 0; i < 9; i++) add(out, modes(0.9, 900 + r() * 2200, [[1, 1, 0.35], [2.3, 0.5, 0.2], [4.1, 0.3, 0.1]]), 0.04 + r() * 0.7, 0.2); [74, 81, 86].forEach((m, i) => add(out, bell(2, midi(m), 1.6), 0.35 + i * 0.12, 0.2)); return out; },
    // ---------- small suns ----------
    // one opens its eyes, far away: first the warmth, then the light
    pearlWake: (r) => { const d = 2.8; return mix(d, [[mul(mix(d, [[osc(d, midi(50)), 0, 0.6], [osc(d, midi(57)), 0, 0.4], [osc(d, midi(62), 'tri'), 0, 0.25]]), swell(0.5, 2.6)), 0, 0.8], [bell(2.4, midi(74), 2), 0.25, 0.4], [bell(2.2, midi(81), 1.7), 0.33, 0.3], [bell(2, midi(86), 1.5), 0.41, 0.22], [twinkle(r, 1.4, 12, 2600, 7000, 0.8), 0.3, 0.14]]); },
    // laid down in the wool, and the shell beside it begins to hum
    pearlLay: (r) => { const d = 2.2; return mix(d, [[poof(r, 0.4, 900, 200, 0.2), 0, 0.5], [bell(2, midi(69), 1.6), 0.02, 0.5], [bell(1.8, midi(81), 1.2), 0.05, 0.2], [mul(osc(d, midi(57), 'tri', { vib: 0.004, vr: 5 }), swell(0.6, 2.1)), 0.05, 0.35], [mul(osc(d, midi(69), 'sine'), swell(0.7, 2.1)), 0.05, 0.25]]); },
    // for one breath it is the first morning of the world
    firstMorning: (r) => { const d = 11, out = buf(d), L = [[38, 0, 11], [50, 0.2, 10.6], [57, 1.2, 9.6], [62, 2.0, 8.8], [66, 2.8, 8], [69, 3.6, 7.2], [74, 4.4, 6.4], [78, 5.1, 5.7], [81, 5.7, 5.1], [86, 6.3, 4.6], [90, 6.3, 4.4]]; L.forEach(([m, at, len], i) => { const f = midi(m), e = swell(Math.max(0.4, 6.5 - at), len - 0.1); add(out, mul(mix(len, [[osc(len, f, 'sine', { vib: 0.004, vr: 4.6 + i * 0.2 }), 0, 0.7], [formant(saws(len, f, r, 3, 0.008), [[600, 1], [1100, 0.5], [2700, 0.2]], 1.8), 0, 0.3]]), e), at, 0.17 - i * 0.006); }); add(out, whoosh(r, 7, [[0, 200], [6.4, 3400], [7, 2400]], 1, swell(6.2, 6.9)), 0.2, 0.5); add(out, twinkle(r, 4.4, 44, 2000, 8000, 3), 6.3, 0.2); [74, 81, 86, 90, 93, 98].forEach((m, i) => add(out, bell(3.4, midi(m), 2.6), 6.35 + i * 0.09, 0.22)); return out; },
    // ---------- the three runs ----------
    // through a wreath: a harp string with breath on it, and the air that comes along
    wreath: (r) => { const d = 1.7, f = midi(74); return mix(d, [[pluck(d, f, r, { t60: 1.5, bright: 0.62 }), 0, 0.95], [pluck(d, f * 2, r, { t60: 0.9, bright: 0.7 }), 0.012, 0.3], [bell(1.5, f, 1.1), 0, 0.26], [mul(osc(1.2, f, 'sine', { vib: 0.004, vr: 5 }), swell(0.12, 1.1)), 0.02, 0.22], [whoosh(r, 0.7, [[0, 500], [0.2, 2600], [0.7, 900]], 1.1, ahr(0.04, 0.12, 0.5)), 0, 0.5], [twinkle(r, 0.9, 6, 2800, 7200, 0.3), 0.04, 0.12]]); },
    // and off they go
    runGo: (r) => { const d = 1.9, out = mix(d, [[whoosh(r, 1.5, [[0, 240], [0.7, 2200], [1.5, 1200]], 1.1, ahr(0.3, 0.3, 0.8)), 0, 0.7]]); [62, 69, 74, 78].forEach((m, i) => { add(out, pluck(1.4, midi(m), r, { t60: 1.2, bright: 0.6 }), i * 0.085, 0.5); add(out, bell(1.2, midi(m + 12), 0.8), i * 0.085, 0.12); }); return out; },
    // home: a run up the harp and the chord it was going to
    runDone: (r) => { const d = 3, out = buf(d); [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => { add(out, pluck(2, midi(m), r, { t60: 1.7, bright: 0.6 }), i * 0.06, 0.42); add(out, bell(1.8, midi(m), 1.2), i * 0.06, 0.13); }); [50, 57, 62, 66].forEach(m => add(out, mul(osc(2.6, midi(m), 'tri', { vib: 0.003, vr: 4.8 }), swell(0.5, 2.5)), 0.2, 0.15)); add(out, twinkle(r, 1.8, 14, 2600, 7200, 1), 0.42, 0.13); return out; },
    // first: the beginning of the flight song, in all the colours
    runWin: (r) => { const d = 4.6, out = buf(d), T = [[0, 74], [0.17, 81], [0.34, 83], [0.68, 81], [0.85, 83], [1.02, 86]], C = [[0, [50, 57, 62, 66]], [0.68, [55, 59, 62, 67]], [1.36, [50, 57, 62, 66, 69, 74]]]; for (const [at, m] of T) { add(out, pluck(2.2, midi(m), r, { t60: 1.8, bright: 0.66 }), at, 0.55); add(out, bell(2, midi(m), 1.4), at, 0.24); add(out, pluck(1.8, midi(m - 12), r, { t60: 1.4 }), at + 0.01, 0.3); }
      C.forEach(([at, L], i) => { const len = i === 2 ? 3.1 : 0.9; for (const m of L) { add(out, mul(formant(saws(len, midi(m), r, 3, 0.007), [[560, 1], [1150, 0.45], [2700, 0.16]], 1.8), i === 2 ? swell(0.35, 3) : ahr(0.05, 0.5, 0.3)), at, 0.075); add(out, pluck(len, midi(m), r, { t60: 1.5 }), at, 0.16); } }); add(out, thump(0.7, 110, 45, 0.3), 1.36, 0.55); add(out, mul(hp(noise(1.8, r), 5200), ad(0.004, 1.1)), 1.36, 0.16); [86, 90, 93, 98].forEach((m, i) => add(out, bell(2, midi(m), 1.3), 1.5 + i * 0.075, 0.13)); add(out, twinkle(r, 2.6, 26, 2600, 7800, 1.8), 1.5, 0.15); return out; },
    // somebody goes past somebody
    runLead: (r) => mix(0.9, [[pluck(0.8, midi(81), r, { t60: 0.7, bright: 0.7 }), 0, 0.8], [pluck(0.8, midi(86), r, { t60: 0.8, bright: 0.7 }), 0.085, 0.9], [bell(0.8, midi(86), 0.6), 0.085, 0.25]]),
    runBehind: (r) => mix(0.9, [[pluck(0.8, midi(69), r, { t60: 0.6, bright: 0.45 }), 0, 0.8], [pluck(0.8, midi(64), r, { t60: 0.7, bright: 0.4 }), 0.1, 0.8]]),
    // straight through a waterfall
    bigSplash: (r) => { const d = 1.9, out = mix(d, [[mul(lp(noise(d, r), pts([[0, 6400], [0.25, 3800], [1.9, 700]], true)), ahr(0.03, 0.16, 1.2)), 0, 0.9], [mul(lp(noise(d, r, 'brown'), 420), ahr(0.02, 0.12, 0.7)), 0, 0.9], [mul(hp(noise(0.7, r), 4200), ahr(0.05, 0.1, 0.45)), 0, 0.35]]); for (let i = 0; i < 16; i++) { const f = 700 + r() * 1500; add(out, mul(osc(0.09, glide(f, f * 1.7, 0.07)), ad(0.002, 0.05)), 0.25 + r() * 1.2, 0.09); } return out; },
    // new colours from the nose to the tail
    newCoat: (r) => { const d = 3.2, out = mix(d, [[whoosh(r, 2.2, [[0, 300], [1.4, 3600], [2.2, 2000]], 1, swell(1.3, 2.1)), 0, 0.5], [twinkle(r, 2.8, 40, 1800, 8000, 2), 0.1, 0.24]]); [62, 69, 74, 78, 81, 86, 90].forEach((m, i) => { add(out, bell(2.2, midi(m), 1.5), 0.15 + i * 0.16, 0.22); add(out, mul(osc(1.7, midi(m), 'sine'), swell(0.4, 1.6)), 0.1 + i * 0.16, 0.09); }); return out; },
    // ---------- a strip of red (game/ribbon.js) ----------
    // the end of a scarf gives way, thread by thread
    clothRip: (r) => { const d = 0.8, e = t => (t < 0.52 ? 0.3 + t * 1.35 : Math.max(0, 1 - (t - 0.52) / 0.05)); return mix(d, [[mul(bp(noise(d, r), glide(1100, 3000, 0.5), 1.2), t => e(t) * (0.55 + 0.45 * Math.sin(TAU * (70 * t + 60 * t * t)))), 0, 0.9], [mul(hp(crackle(0.58, r, glide(150, 520, 0.5), { len: 0.002 }), 1200), t => e(t)), 0, 0.7], [poof(r, 0.24, 900, 260, 0.08), 0.52, 0.45]]); },
    // round the horn, over, under, and pulled tight
    ribbonKnot: (r) => { const d = 2.6, out = buf(d); for (const [at, f, k] of [[0, 800, 0.4], [0.16, 1250, 0.5]]) add(out, mul(bp(noise(0.2, r, 'pink'), glide(f, f * 1.8, 0.14), 1.6), ahr(0.03, 0.05, 0.09)), at, k); add(out, mul(bp(crackle(0.2, r, 420, { len: 0.003 }), 1900, 0.9), ad(0.01, 0.13)), 0.34, 0.5); [62, 69, 74, 78, 81].forEach((m, i) => { add(out, pluck(1.9, midi(m), r, { t60: 1.5, bright: 0.5 }), 0.42 + i * 0.055, 0.36); add(out, bell(1.7, midi(m + 12), 1.1), 0.44 + i * 0.055, 0.09); }); add(out, twinkle(r, 1.4, 16, 2200, 7400, 0.9), 0.5, 0.16); return out; },
    // ---------- Cirra and Tuft ----------
    babySneeze: (r) => { const d = 0.95; return mix(d, [[peep(r, 0.14, 700, 1.35), 0, 0.6], [peep(r, 0.18, 820, 1.5), 0.2, 0.75], [voice(r, 0.26, glide(1900, 760, 0.18), ad(0.004, 0.18), { reed: 0.3, breath: 0.6 }), 0.46, 1], [mul(hp(noise(0.3, r), 3400), ad(0.002, 0.12)), 0.46, 0.55], [twinkle(r, 0.5, 5, 3000, 7000, 0.2), 0.55, 0.12]]); },
    babyLand: (r) => mix(0.3, [[poof(r, 0.24, 1500, 360, 0.1), 0, 1], [thump(0.2, 170, 90, 0.07), 0, 0.5]]),
    babyShriek: (r) => { const d = 0.9, f = 1250; return voice(r, d, t => f * (1 + 0.28 * Math.sin(TAU * 7.5 * t)) * (1 + 0.2 * t), ahr(0.02, 0.5, 0.36), { reed: 0.16, breath: 0.2, purr: 0.5, pr: 15 }); }
  };
}
export const ISLES_VERSIONS = { ribNote: 1, ribChord: 1, jawOpen: 1, nightBlow: 2, nightGone: 1, skyBell: 1, glassHit: 2, glassBreak: 1, pearlWake: 1, pearlLay: 1, firstMorning: 1, wreath: 2, runGo: 1, runDone: 1, runWin: 1, runLead: 1, runBehind: 1, bigSplash: 2, newCoat: 1, clothRip: 2, ribbonKnot: 1, babySneeze: 2, babyLand: 2, babyShriek: 1 };
