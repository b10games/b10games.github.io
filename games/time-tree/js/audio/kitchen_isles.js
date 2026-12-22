// The sounds of the places that only wings can reach (world/hidden_isles.js, game/sunpearls.js) and of the two
// hatchlings: ribs that sing like bone flutes, bells as big as a cottage, a night that goes home, crystal that lets go
// of its star, and the smallest sneezes in the sky. kitchen_dragon.js hands over its tools (K) and its voices (D).
const TAU = Math.PI * 2;

export function islesSounds(K, D) {
  const { osc, saws, noise, crackle, modes, lp, hp, bp, formant, mul, add, drive, buf, mix, bell, twinkle, whoosh, thump, midi, glide, pts, ad, ahr, swell } = K, { voice, poof, knock, peep } = D;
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
    // ---------- Cirra and Tuft ----------
    babySneeze: (r) => { const d = 0.95; return mix(d, [[peep(r, 0.14, 700, 1.35), 0, 0.6], [peep(r, 0.18, 820, 1.5), 0.2, 0.75], [voice(r, 0.26, glide(1900, 760, 0.18), ad(0.004, 0.18), { reed: 0.3, breath: 0.6 }), 0.46, 1], [mul(hp(noise(0.3, r), 3400), ad(0.002, 0.12)), 0.46, 0.55], [twinkle(r, 0.5, 5, 3000, 7000, 0.2), 0.55, 0.12]]); },
    babyLand: (r) => mix(0.3, [[poof(r, 0.24, 1500, 360, 0.1), 0, 1], [thump(0.2, 170, 90, 0.07), 0, 0.5]]),
    babyShriek: (r) => { const d = 0.9, f = 1250; return voice(r, d, t => f * (1 + 0.28 * Math.sin(TAU * 7.5 * t)) * (1 + 0.2 * t), ahr(0.02, 0.5, 0.36), { reed: 0.16, breath: 0.2, purr: 0.5, pr: 15 }); }
  };
}
export const ISLES_VERSIONS = { ribNote: 1, ribChord: 1, jawOpen: 1, nightBlow: 2, nightGone: 1, skyBell: 1, glassHit: 2, glassBreak: 1, pearlWake: 1, pearlLay: 1, firstMorning: 1, babySneeze: 2, babyLand: 2, babyShriek: 1 };
