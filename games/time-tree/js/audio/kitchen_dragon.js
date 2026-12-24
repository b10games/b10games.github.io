// The sounds of Nimbus, a young cloud dragon: a warm round voice, half flute and half cat, great soft wings, paws of
// cloud, breath that comes out as weather, and the pearly knocks of eggs that are thinking about hatching. Made from
// maths like everything else: kitchen.js hands over its tools (K) and gets recipes back.
import { islesSounds, ISLES_VERSIONS } from './kitchen_isles.js';
import { endSounds, END_VERSIONS, FINALE_VERSIONS, TEA_VERSIONS } from './kitchen_end.js';
const TAU = Math.PI * 2;

export function dragonSounds(K) {
  const { osc, saws, noise, crackle, pluck, modes, lp, hp, bp, formant, mul, add, drive, buf, mix, bell, twinkle, whoosh, thump, midi, glide, pts, ad, ahd, swell, ahr, loopify, norm } = K;
  // its throat: a flute with a little reed in it, breath round the edge, and a mouth that opens (shape)
  const OO = [[420, 1], [860, 0.4], [2500, 0.1]], AH = [[720, 1], [1240, 0.6], [2600, 0.2]], EE = [[380, 0.8], [2100, 0.7], [2900, 0.3]];
  const voice = (r, d, F, env, o = {}) => {
    const vib = o.vib ?? 0.012, vr = o.vr ?? 5.4, G = t => F(t) * (1 + vib * Math.sin(TAU * vr * t) * Math.min(1, t / (o.vd ?? 0.25))), x = mix(d, [[osc(d, G, 'sine'), 0, 0.8], [osc(d, t => G(t) * 2, 'sine'), 0, o.bright ?? 0.26], [osc(d, t => G(t) * 3, 'sine'), 0, (o.bright ?? 0.26) * 0.4]]);
    add(x, formant(saws(d, G, r, 2, 0.006), o.shape || OO, 2.2), 0, o.reed ?? 0.22); add(x, bp(noise(d, r, 'pink'), t => G(t) * 1.5, 3), 0, o.breath ?? 0.24); if (o.purr) mul(x, t => 1 - o.purr + o.purr * (0.5 + 0.5 * Math.sin(TAU * (o.pr || 24) * t))); return mul(x, env);
  };
  // wool on wool: soft, no edge at all
  const poof = (r, d, f0, f1, t60 = 0.3) => mix(d, [[mul(lp(noise(d, r, 'pink'), glide(f0, f1, d * 0.6)), ad(0.012, d * 0.7)), 0, 1], [thump(Math.min(d, 0.6), 92, 44, t60), 0, 0.55]]);
  const wing = (r, d, lo, hi, low = 0.6) => mix(d, [[whoosh(r, d, [[0, lo], [d * 0.3, hi * (0.9 + r() * 0.2)], [d, lo * 0.7]], 0.8, ahd(d * 0.2, d * 0.08, d * 0.55), 'brown'), 0, 1], [whoosh(r, d, [[0, lo * 4], [d * 0.28, hi * 3.4], [d, lo * 3]], 1.2, ahd(d * 0.22, 0.02, d * 0.34)), 0, 0.2], [thump(Math.min(d, 0.7), 66, 32, 0.45), d * 0.13, low]]);
  // one note of its song: a grace note, then the note itself with air round it, and a glass harp far behind
  const note = (r, m, len, o = {}) => { const n = len + 0.5, f = midi(m); return mix(n, [[voice(r, n, t => f * (t < 0.07 ? 0.94 + 0.06 * t / 0.07 : 1), ahr(0.05, len * 0.6, len * 0.4 + 0.35), { vib: 0.01, reed: 0.1, breath: 0.3, bright: 0.2, ...o }), 0, 1], [mul(osc(n, f * 2.005, 'sine'), swell(len * 0.3, len, 0.4)), 0, 0.06], [pluck(1.1, f * 2, r, { t60: 0.9, bright: 0.25 }), 0.03, 0.08]]); };
  const phrase = (r, d, L) => { const out = buf(d); for (const [m, at, len, k = 1] of L) add(out, note(r, m, len), at, 0.6 * k); return out; };
  const knock = (r, f) => modes(0.4, f, [[1, 1, 0.09], [2.42, 0.5, 0.06], [4.7, 0.22, 0.03]]);
  const peep = (r, d, f, k = 1.5) => mul(mix(d, [[osc(d, glide(f, f * k, d * 0.7), 'sine'), 0, 1], [osc(d, t => glide(f, f * k, d * 0.7)(t) * 2, 'sine'), 0, 0.3]]), ahr(0.012, d * 0.35, d * 0.5));

  return {
    ...islesSounds(K, { voice, poof, knock, peep }), ...endSounds(K, { voice, poof, knock, peep }),
    // ---------- its voice ----------
    // the song nobody has answered: it asks, waits, asks lower, and lets go
    drSong: (r) => { const d = 9.2, out = phrase(r, d, [[62, 0.1, 0.55], [69, 0.7, 0.55], [71, 1.3, 1.3], [69, 2.8, 0.45], [64, 3.3, 1.5], [62, 5.2, 0.5], [66, 5.75, 0.5], [64, 6.3, 0.6, 0.9], [57, 7.0, 1.6, 0.9]]); add(out, twinkle(r, d - 1, 12, 2200, 5200, 6), 0.8, 0.05); return out; },
    // and the same song with somebody to sing it to: higher, quicker, a second voice under it
    drJoy: (r) => { const d = 6.6, out = phrase(r, d, [[74, 0.05, 0.3], [81, 0.35, 0.3], [83, 0.65, 0.65], [86, 1.35, 0.3], [83, 1.65, 0.3], [81, 1.95, 0.7], [78, 2.7, 0.3], [81, 3.0, 0.3], [83, 3.3, 0.4], [86, 3.75, 1.6]]); for (const [m, at, len] of [[62, 0.05, 1.2], [67, 1.35, 1.2], [69, 2.7, 0.9], [66, 3.75, 1.7]]) add(out, note(r, m, len), at, 0.35); add(out, twinkle(r, 5, 22, 2400, 7200, 3), 0.3, 0.09); return out; },
    // one note, for the game of question and answer (the pitch is set when it plays); and Sprig's answer, small and round
    drNote: (r) => note(r, 62, 0.62),
    beanNote: (r) => { const d = 0.75, f = midi(74), G = t => f * (1 + 0.015 * Math.sin(TAU * 6.5 * t) * Math.min(1, t / 0.2)) * (t < 0.05 ? 0.9 + 2 * t : 1); return mul(mix(d, [[osc(d, G, 'tri'), 0, 0.7], [formant(osc(d, G, 'saw'), [[f * 1.02, 1], [f * 2, 0.35]], 2.4), 0, 0.3], [bp(noise(d, r, 'pink'), f * 2, 4), 0, 0.12]]), ahr(0.03, 0.3, 0.38)); },
    drYawn: (r) => { const d = 2.1, F = pts([[0, 210], [0.7, 520], [1.2, 480], [2.1, 170]], true); return mix(d, [[voice(r, d, F, ahr(0.25, 0.8, 0.95), { shape: AH, reed: 0.45, breath: 0.6, vib: 0.02 }), 0, 1], [mul(bp(noise(d, r, 'pink'), 900, 0.8), swell(0.7, 1.4)), 0, 0.35]]); },
    drChirp: (r) => { const d = 0.42, f = 520 + r() * 90; return voice(r, d, pts([[0, f], [0.1, f * 1.1], [0.32, f * 1.75]], true), ahr(0.015, 0.16, 0.2), { purr: 0.7, pr: 31, reed: 0.3, bright: 0.34 }); },
    drCoo: (r) => { const d = 0.95, f = 430 + r() * 40; return voice(r, d, pts([[0, f * 1.18], [0.22, f * 1.3], [0.36, f], [0.95, f * 0.92]], true), ahr(0.04, 0.4, 0.45), { reed: 0.16, breath: 0.35 }); },
    drPurr: (r) => { const d = 1.7; return mix(d, [[mul(formant(saws(d, t => 58 + 5 * Math.sin(TAU * 0.6 * t), r, 3, 0.01), [[210, 1], [620, 0.5], [1500, 0.12]], 1.6), t => swell(0.5, 1.2)(t) * (0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(TAU * 23 * t), 2))), 0, 1], [mul(lp(noise(d, r, 'brown'), 500), t => swell(0.5, 1.2)(t) * (0.5 + 0.5 * Math.sin(TAU * 23 * t))), 0, 0.5]]); },
    drSniff: (r) => { const d = 0.62, s = (o, f) => [mul(bp(noise(0.22, r, 'pink'), glide(f, f * 1.7, 0.18), 1.6), ahr(0.03, 0.06, 0.1)), o, 1]; return mix(d, [s(0, 1150), s(0.24, 1350)]); },
    drSneeze: (r) => { const d = 1.7; return mix(d, [[voice(r, 0.3, glide(420, 640, 0.25), ahr(0.04, 0.12, 0.12), { breath: 0.7 }), 0, 0.6], [voice(r, 0.36, glide(480, 860, 0.3), ahr(0.04, 0.18, 0.12), { breath: 0.8 }), 0.32, 0.75], [voice(r, 0.5, glide(1050, 300, 0.3), ad(0.006, 0.36), { shape: EE, reed: 0.7, breath: 0.6 }), 0.74, 1], [poof(r, 0.9, 5200, 420), 0.76, 1.1], [twinkle(r, 0.8, 9, 2600, 6400, 0.5), 0.86, 0.12]]); },
    drHuff: (r) => { const d = 0.7; return mix(d, [[whoosh(r, d, [[0, 700], [0.12, 1500], [0.7, 380]], 0.9, ahr(0.03, 0.14, 0.48)), 0, 1], [voice(r, 0.4, glide(230, 150, 0.3), ahr(0.02, 0.1, 0.24), { shape: AH, reed: 0.7, breath: 0.4 }), 0, 0.4]]); },
    // stay away: a rumble like a cat's under a door, no more than that
    drGrowl: (r) => { const d = 1.6; return drive(mix(d, [[mul(formant(saws(d, t => 74 + 12 * Math.sin(TAU * 0.9 * t), r, 3, 0.012), [[320, 1], [760, 0.6], [1900, 0.25]], 1.8), t => ahr(0.2, 0.7, 0.65)(t) * (0.5 + 0.5 * Math.sin(TAU * 34 * t))), 0, 1], [mul(hp(noise(d, r, 'pink'), 2600), ahr(0.25, 0.5, 0.8)), 0, 0.3]]), 1.3); },
    // its great voice: a horn, a flute and a storm in one throat, young enough to crack at the top
    drRoar: (r) => { const d = 2.6, F = pts([[0, 210], [0.18, 330], [0.75, 392], [0.98, 440], [1.05, 588], [1.2, 440], [2.0, 262], [2.6, 196]], true); return drive(mix(d, [[voice(r, d, F, ahr(0.09, 1.1, 1.35), { shape: AH, reed: 1.1, breath: 0.6, vib: 0.02, vr: 7, bright: 0.4 }), 0, 1], [voice(r, d, t => F(t) * 0.5, ahr(0.12, 1.1, 1.3), { shape: AH, reed: 1.2, breath: 0.2 }), 0, 0.7], [mul(lp(noise(d, r, 'brown'), 260), swell(0.6, 1.8)), 0, 0.6]]), 1.5); },
    // ---------- wings, paws and weather ----------
    drFlap: (r) => wing(r, 0.8, 130, 430), drStep: (r) => mix(0.3, [[poof(r, 0.26, 900, 260, 0.14), 0, 1], [mul(hp(noise(0.12, r), 3000), ad(0.002, 0.05)), 0.01, 0.1]]),
    drLeap: (r) => mix(1.3, [[poof(r, 0.5, 2400, 300, 0.3), 0, 0.8], [wing(r, 1.1, 150, 640, 0.9), 0.05, 1.1], [whoosh(r, 1.2, [[0, 300], [0.5, 1500], [1.2, 500]], 1.6, swell(0.4, 1)), 0.1, 0.4]]),
    drLand: (r) => mix(1.2, [[wing(r, 0.7, 160, 560, 0.4), 0, 0.8], [poof(r, 0.9, 2600, 220, 0.5), 0.12, 1.1], [thump(0.8, 74, 34, 0.5), 0.12, 0.9]]),
    drRoll: (r) => { const d = 1.1; return mix(d, [[whoosh(r, d, [[0, 400], [0.3, 1900], [0.55, 700], [0.8, 1700], [1.1, 400]], 1.4, ahr(0.12, 0.5, 0.45)), 0, 1], [whoosh(r, d, [[0, 200], [0.4, 600], [1.1, 180]], 0.8, swell(0.4, 1), 'brown'), 0, 0.7]]); },
    drSkim: (r) => { const d = 0.7; return mix(d, [[mul(bp(noise(d, r, 'pink'), pts([[0, 1200], [0.25, 2600], [0.7, 1400]]), 0.8), swell(0.25, 0.65)), 0, 1], [mul(lp(noise(d, r, 'brown'), 600), swell(0.2, 0.6)), 0, 0.5]]); },
    // a burst of cloud: the breath in, the great soft FOOMP, and the hiss of it flying
    drBreath: (r) => { const d = 1.5; return mix(d, [[whoosh(r, 0.22, [[0, 500], [0.2, 1900]], 1.4, swell(0.17, 0.21)), 0, 0.6], [drive(poof(r, 1.0, 3600, 240, 0.6), 1.3), 0.15, 1.2], [whoosh(r, 1.2, [[0, 1400], [0.2, 900], [1.2, 300]], 0.7, ahr(0.02, 0.2, 0.9), 'pink'), 0.15, 0.9], [voice(r, 0.5, glide(360, 210, 0.4), ahr(0.02, 0.2, 0.25), { shape: AH, reed: 0.6 }), 0.15, 0.3], [twinkle(r, 0.9, 10, 2400, 6000, 0.6), 0.25, 0.1]]); },
    drBonk: (r) => mix(1.0, [[poof(r, 0.7, 2000, 200, 0.4), 0, 1.2], [knock(r, 170), 0, 0.5], [voice(r, 0.4, glide(520, 330, 0.25), ahr(0.015, 0.1, 0.25), { reed: 0.4, breath: 0.5 }), 0.09, 0.7]]),
    drCatch: (r) => mix(1.6, [[wing(r, 1.0, 170, 700, 0.8), 0, 1], [poof(r, 0.6, 1600, 260, 0.3), 0.16, 0.8], [voice(r, 0.42, pts([[0, 560], [0.1, 640], [0.34, 1000]], true), ahr(0.015, 0.16, 0.2), { purr: 0.6, pr: 30, bright: 0.34 }), 0.42, 0.7], [twinkle(r, 0.9, 10, 2400, 6000, 0.7), 0.3, 0.12]]),
    // the air round its ears when it flies (a loop: louder and higher with speed)
    drWind: (r) => { const d = 6.5, g = t => 0.62 + 0.22 * Math.sin(TAU * 0.31 * t) + 0.16 * Math.sin(TAU * 0.77 * t + 1); return loopify(norm(mix(d, [[mul(lp(noise(d, r, 'pink'), t => 520 + 380 * g(t)), g), 0, 1], [mul(bp(noise(d, r, 'pink'), t => 1300 + 500 * g(t + 1.3), 2.2), t => 0.25 + 0.3 * g(t + 0.6)), 0, 0.4], [mul(lp(noise(d, r, 'brown'), 140), 0.8), 0, 0.7]]), 0.8), 0.9); },
    // ---------- the nest ----------
    nestBite: (r) => { const d = 0.6; return mix(d, [[mul(crackle(d, r, 90), ad(0.004, 0.3)), 0, 0.8], [modes(0.3, 340 + r() * 120, [[1, 1, 0.05], [2.7, 0.6, 0.03], [5.1, 0.3, 0.02]]), 0, 0.9], [modes(0.3, 520 + r() * 160, [[1, 1, 0.04], [2.3, 0.5, 0.03]]), 0.09, 0.6], [thump(0.3, 120, 60, 0.15), 0, 0.5]]); },
    eggKnock: (r) => mix(0.7, [[knock(r, 620 + r() * 60), 0, 1], [knock(r, 680 + r() * 60), 0.13, 0.8], [mul(osc(0.6, 1860, 'sine'), ad(0.004, 0.5)), 0, 0.08]]),
    eggCrack: (r) => mix(1.1, [[knock(r, 900), 0, 0.8], [mul(crackle(0.7, r, 160), ad(0.004, 0.45)), 0, 1], [mul(hp(noise(0.3, r), 3600), ad(0.002, 0.12)), 0, 0.5], [bell(1.0, midi(93), 0.7), 0.05, 0.16]]),
    eggHatch: (r) => { const d = 2.6; return mix(d, [[mul(crackle(0.9, r, 220), ad(0.004, 0.6)), 0, 1], [knock(r, 760), 0, 0.8], [knock(r, 940), 0.12, 0.6], [whoosh(r, 1.6, [[0, 500], [0.5, 2600], [1.6, 1200]], 1.2, swell(0.5, 1.5)), 0.05, 0.5], [bell(2, midi(86), 1.4), 0.15, 0.25], [bell(2, midi(93), 1.4), 0.3, 0.2], [twinkle(r, 2.2, 26, 2200, 7000, 1.4), 0.1, 0.22]]); },
    babyPeep: (r) => { const f = 1150 + r() * 260; return mix(0.5, [[peep(r, 0.16, f, 1.45), 0, 1], [peep(r, 0.24, f * 1.15, 1.35), 0.19, 0.9]]); },
    babyTrill: (r) => { const d = 0.7, f = 1300 + r() * 200; return mul(osc(d, t => f * (1 + 0.16 * Math.sin(TAU * 17 * t)) * (1 + 0.25 * t), 'sine'), ahr(0.03, 0.3, 0.35)); },
    // ---------- friends for life ----------
    // the spiral on its brow and the one on Sprig's leaf light up: two voices find the same note, and it opens
    dragonBond: (r) => { const d = 5.4, out = buf(d); [[62, 0], [69, 0.35], [74, 0.7], [78, 1.05], [81, 1.4], [86, 1.75]].forEach(([m, at], i) => { add(out, bell(3.2, midi(m), 2.4), at, 0.24 - i * 0.015); add(out, mul(osc(d - at, midi(m), 'sine', { vib: 0.004, vr: 5 }), swell(1.1, d - at, 1.3)), at, 0.12); }); add(out, note(r, 74, 2.2), 1.1, 0.34); add(out, note(r, 69, 2.4), 1.1, 0.26); add(out, twinkle(r, 4.4, 40, 2400, 8200, 3), 0.5, 0.14); return out; },
    // a pearl with the first sunrise in it, found
    sunpearl: (r) => { const d = 3.4, out = buf(d); [[69, 0], [74, 0.1], [78, 0.2], [81, 0.32], [86, 0.46], [90, 0.62]].forEach(([m, at], i) => { add(out, bell(2.6, midi(m), 1.9), at, 0.26); add(out, pluck(1.6, midi(m), r, { t60: 1.3, bright: 0.5 }), at, 0.2); }); add(out, mul(mix(d, [[osc(d, midi(62)), 0, 0.5], [osc(d, midi(69)), 0, 0.4], [osc(d, midi(78)), 0, 0.3]]), swell(0.8, d, 1.4)), 0, 0.35); add(out, twinkle(r, 2.8, 30, 2600, 8400, 1.6), 0.15, 0.16); return out; }
  };
}
export const DRAGON_VERSIONS = { ...ISLES_VERSIONS, ...END_VERSIONS, ...FINALE_VERSIONS, ...TEA_VERSIONS, drSong: 1, drJoy: 1, drNote: 1, beanNote: 1, drYawn: 1, drChirp: 3, drCoo: 3, drPurr: 1, drSniff: 1, drSneeze: 1, drHuff: 2, drGrowl: 1, drRoar: 1, drFlap: 3, drStep: 3, drLeap: 1, drLand: 1, drRoll: 1, drSkim: 2, drBreath: 2, drBonk: 1, drCatch: 1, drWind: 1, nestBite: 3, eggKnock: 2, eggCrack: 2, eggHatch: 1, babyPeep: 3, babyTrill: 2, dragonBond: 1, sunpearl: 1 };
export const DRAGON_LOOPS = ['drWind'];
// (sounds that are only needed at the end of the world: audio.js asks for them when it gets that far)
export const LATER = { end: Object.keys(END_VERSIONS), finale: Object.keys(FINALE_VERSIONS) };
