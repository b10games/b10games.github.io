// The sounds of Lake Glimmer, and of the beetle who walks into it: an old bell under sixteen metres of water, a mill wheel
// that has been lying down since the Year 640, clams that shut, a chest full of air, a mayor who is a fish; and six feet, a
// horn, and somebody very polite inside a hill. Made from maths like the rest. K: the kitchen's tools (kitchen.js).
const TAU = Math.PI * 2;
// ah, eh, ee, oh, oo: a very wide mouth, with water in it
const MOUTH = [[[600, 1], [1020, 0.62], [2250, 0.14]], [[450, 1], [1460, 0.4], [2250, 0.15]], [[300, 0.9], [1850, 0.38], [2450, 0.12]], [[410, 1], [740, 0.62], [2150, 0.08]], [[310, 1], [610, 0.42], [2050, 0.05]]];

export function lakeSounds(K) {
  const { osc, saws, noise, crackle, modes, lp, hp, bp, formant, mul, add, buf, mix, bell, twinkle, whoosh, thump, arp, midi, glide, pts, ad, ahr, loopify, norm } = K;
  // one bubble sings higher and higher as it gets away; and a lot of them
  const blup = (f, d = 0.09, up = 1.9) => mul(osc(d, t => f * Math.pow(up, t / d)), ahr(0.004, d * 0.2, d * 0.74));
  const bubbles = (r, d, n, lo, hi, env = () => 1) => { const out = buf(d); for (let i = 0; i < n; i++) { const k = r(), len = 0.17 - 0.11 * k, t = r() * Math.max(0.001, d - len); add(out, blup(lo * Math.pow(hi / lo, k), len, 1.5 + r() * 0.8), t, env(t) * (0.4 + r() * 0.6) * (1 - k * 0.5)); } return out; };
  const fade = (a) => t => Math.exp(-t * a), rise = (a) => t => Math.min(1, t / a);
  // old wood that is asked to move: little jerks, close together, through the hollow of the beam
  const creak = (r, d, f0, f1, slow, F) => { const j = buf(d); let t = 0.01; while (t < d - 0.12) { const k = t / d, len = 0.04 + r() * 0.05, f = f0 + (f1 - f0) * k; add(j, mul(mix(len, [[saws(len, f + r() * f * 0.25, r, 2, 0.02), 0, 1], [noise(len, r, 'pink'), 0, 0.5]]), ahr(0.003, len * 0.2, len * 0.74)), t, 0.45 + 0.55 * r()); t += slow * (0.5 + r()) * (1.25 - k * 0.7); } return formant(j, F, 5); };
  const iron = (d, f, k = 1) => modes(d, f, [[1, 1, 0.9 * k], [1.47, 0.6, 0.62 * k], [2.09, 0.7, 0.7 * k], [2.56, 0.4, 0.5 * k], [3.9, 0.35, 0.34 * k], [5.2, 0.2, 0.2 * k], [7.1, 0.12, 0.12 * k]]);
  const knock = (r, d, f, k = 1) => mix(d, [[modes(d, f, [[1, 1, 0.1 * k], [2.4, 0.5, 0.06 * k], [4.6, 0.3, 0.035 * k]]), 0, 1], [mul(bp(noise(0.03, r), f * 2.6, 0.9), ad(0.0006, 0.02)), 0, 0.6]]);
  const shell = (r, f) => mix(0.7, [[modes(0.5, f, [[1, 1, 0.11], [1.83, 0.7, 0.08], [3.2, 0.45, 0.05], [5.3, 0.2, 0.03]]), 0, 1], [mul(bp(noise(0.05, r), 1300, 0.9), ad(0.0008, 0.03)), 0, 0.8], [thump(0.3, 150, 62, 0.16), 0, 0.9]]);
  const throat = (r, d, F, S, wet = 0.2) => mix(d, [[lp(formant(saws(d, F, r, 3, 0.006), S, 4.2), 3000), 0, 2.2], [osc(d, F), 0, 0.5], [bubbles(r, d, Math.round(d * 11), 240, 640), 0, wet]]);
  const STRIKE = 146.8, BELL = [[0.5, 1, 17], [0.5035, 0.5, 15], [1, 0.95, 11], [1.0045, 0.4, 10], [1.19, 0.62, 8], [1.5, 0.34, 6], [2, 0.8, 5], [2.51, 0.3, 2.4], [2.66, 0.22, 2.1], [3.01, 0.32, 1.8], [4.17, 0.2, 1.1], [5.43, 0.14, 0.7], [6.8, 0.08, 0.45]];
  return {
    // ---------- the bell of Old Glimmer: a little out of tune with itself. (1: from far away, through a lot of water) ----------
    lkBong: (r, v) => { const d = v ? 7 : 8.5; const x = mix(d, [[modes(d, STRIKE, v ? BELL.slice(0, 8) : BELL), 0, 1], ...(v ? [] : [[mul(bp(noise(0.06, r), 1900, 0.8), ad(0.0008, 0.04)), 0, 0.7], [thump(0.5, 120, 66, 0.3), 0, 0.8]])]); return mul(v ? lp(x, 620) : x, t => (v ? Math.min(1, t / 0.09) : 1) * Math.min(1, (d - t) / 2.4)); },
    lkClank: (r, v) => mix(1.5, [[iron(1.5, [286, 246, 318][v]), 0, 1], [mul(bp(noise(0.05, r), 2600, 0.8), ad(0.0006, 0.03)), 0, 0.8], [thump(0.3, 130, 70, 0.18), 0, 0.5], [bubbles(r, 0.9, 8, 300, 900, fade(3)), 0.06, 0.2]]),
    // iron that is drawn out of the sand after a long time
    lkLift: (r) => mix(1.6, [[mul(bp(noise(0.8, r, 'pink'), glide(420, 1500, 0.7), 1.2), ahr(0.1, 0.4, 0.3)), 0, 0.8], [iron(1.4, 214, 0.8), 0.3, 0.5], [bubbles(r, 1.2, 22, 240, 1100, fade(1.6)), 0.05, 0.5]]),
    // up it goes
    lkToss: (r) => mix(1.3, [[whoosh(r, 0.9, [[0, 140], [0.35, 640], [0.9, 240]], 0.9, ahr(0.06, 0.2, 0.62), 'brown'), 0, 1.6], [bubbles(r, 1.3, 52, 220, 1300, t => Math.exp(-Math.abs(t - 0.25) * 3)), 0, 0.6], [iron(0.8, 286, 0.35), 0, 0.12]]),

    // ---------- the mill wheel ----------
    lkGroan: (r) => { const d = 2.5; return mix(d, [[creak(r, d, 48, 96, 0.05, [[240, 1], [410, 0.8], [760, 0.5], [1500, 0.22]]), 0, 2.2], [mul(bp(noise(d, r, 'brown'), 130, 0.7), ahr(0.7, 0.9, 0.9)), 0, 1.7], [iron(1.6, 96, 1.4), 0.35, 0.3], [bubbles(r, d, 44, 180, 900, rise(0.7)), 0, 0.4]]); },
    lkThud: (r) => mix(1.9, [[thump(1.2, 78, 30, 0.8), 0, 1.3], [mul(lp(noise(1.4, r, 'brown'), glide(900, 90, 0.9)), ad(0.004, 1)), 0, 1.2], [knock(r, 0.9, 150, 3), 0.01, 0.6], [mul(crackle(0.9, r, pts([[0, 220], [0.8, 10]]), { len: 0.004 }), ad(0.01, 0.8)), 0.05, 0.35], [bubbles(r, 1.6, 46, 160, 1000, fade(1.6)), 0.15, 0.45]]),
    lkFound: (r) => mix(2.4, [[arp([62, 69, 74, 78], 0.12, 2.4, 1.2, 0.6), 0, 1], [bubbles(r, 1.4, 10, 500, 1500, fade(1.6)), 0, 0.2]]),

    // ---------- clams, and what they borrowed ----------
    lkClam: (r, v) => mix(0.75, [[shell(r, [330, 290, 372][v]), 0, 1], [bubbles(r, 0.65, 8, 320, 1100, fade(4)), 0.05, 0.45]]),
    lkClamOpen: (r) => { const d = 1.2, c = buf(d); for (let i = 0; i < 16; i++) add(c, modes(0.09, 380 + i * 16, [[1, 1, 0.03], [2.2, 0.4, 0.02]]), 0.05 + i * 0.062 + r() * 0.02, 0.35 + 0.4 * r()); return mix(d, [[c, 0, 0.7], [bubbles(r, d, 9, 380, 1200), 0, 0.5], [mul(osc(d, glide(180, 260, 1)), ahr(0.3, 0.3, 0.6)), 0, 0.12]]); },
    // it claps itself away over the sand
    lkClap: (r, v) => mix(1, [0, 0.17, 0.32].map((t, i) => [shell(r, (v ? 350 : 316) * (1 + i * 0.07)), t, 0.9 - i * 0.12]).concat([[bubbles(r, 0.9, 16, 300, 1300, fade(2.4)), 0.04, 0.5]])),
    lkPearl: (r) => { const out = buf(3); [66, 69, 74, 78, 81].forEach((m, i) => { add(out, bell(2, midi(m), 1.7 - i * 0.15, 2, 0.9), i * 0.085, 0.6); add(out, mul(osc(2, midi(m)), ad(0.012, 1.4)), i * 0.085, 0.35); }); return mix(3, [[out, 0, 1], [twinkle(r, 1.4, 14, 2200, 5200, 0.9), 0.3, 0.16], [bubbles(r, 1.2, 12, 500, 1700, fade(2)), 0, 0.25]]); },
    lkSand: (r) => mix(0.6, [[mul(lp(noise(0.6, r, 'brown'), glide(700, 180, 0.4)), ad(0.02, 0.45)), 0, 1], [bubbles(r, 0.5, 6, 260, 800), 0, 0.25]]),

    // ---------- Old Tolly's chest, his seven marks, the board, a tackle box ----------
    lkChest: (r) => mix(1.7, [[knock(r, 0.3, 420, 0.8), 0, 0.8], [knock(r, 0.3, 610, 0.6), 0.09, 0.5], [creak(r, 0.95, 120, 210, 0.034, [[520, 1], [980, 0.6], [1900, 0.3]]), 0.16, 1.5], [mul(bp(noise(1.1, r, 'pink'), glide(2600, 900, 0.8), 0.8), ahr(0.1, 0.2, 0.8)), 0.5, 0.35], [knock(r, 0.4, 170, 1.6), 1.05, 0.6]]),
    // something that breathes: in, and out
    lkMoss: (r) => { const d = 3.2, br = (t) => t < 1.3 ? Math.sin(t / 1.3 * Math.PI) : 0.8 * Math.sin(Math.min(1, (t - 1.3) / 1.7) * Math.PI); return mix(d, [[mul(formant(saws(d, midi(50), r, 4, 0.008), MOUTH[4], 5), br), 0, 1.2], [mul(formant(saws(d, midi(57), r, 4, 0.008), MOUTH[3], 5), br), 0, 0.8], [mul(bp(noise(d, r, 'pink'), t => 700 + 500 * br(t), 1.2), br), 0, 0.5], [bubbles(r, d, 34, 420, 1700, t => 0.3 + 0.7 * br(t)), 0, 0.4], [arp([74, 78, 81, 86], 0.1, 1.8, 1.2, 0.5), 1.35, 0.6]]); },
    lkMark: (r, v) => mix(1.7, [[bell(1.7, midi([62, 64, 66, 69, 71, 74, 78][v]), 1.4, 2, 0.8), 0, 0.8], [mul(osc(1.5, midi([62, 64, 66, 69, 71, 74, 78][v])), ad(0.01, 1)), 0, 0.4], [mul(bp(noise(0.18, r), 1700, 1.4), ahr(0.03, 0.05, 0.1)), 0, 0.3]]),
    lkBoard: (r) => mix(2.2, [...[0, 0.09, 0.17, 0.26, 0.42].map((t, i) => [knock(r, 0.25, 430 + (i % 2) * 90, 0.7), t, i === 4 ? 1 : 0.6]), [arp([69, 74, 78], 0.09, 1.6, 1, 0.5), 0.52, 0.7]]),
    lkBox: (r) => mix(0.9, [[iron(0.3, 1180, 0.14), 0, 0.5], [iron(0.3, 920, 0.16), 0.11, 0.5], [knock(r, 0.4, 260, 1.2), 0.02, 0.8], [mul(crackle(0.4, r, 70, { len: 0.003 }), ad(0.01, 0.35)), 0.14, 0.4], [bubbles(r, 0.7, 9, 380, 1200, fade(2.4)), 0.1, 0.5]]),

    // ---------- the Mayor ----------
    mySyl: (r, v) => { const d = 0.5, f = 94 * (0.97 + 0.06 * r()), ph = r() * TAU, F = t => f * (t < 0.04 ? 0.9 + t * 2.5 : 1) * (1 + 0.012 * Math.sin(TAU * 4.3 * t + ph)); return mul(throat(r, d, F, MOUTH[v % 5]), t => ahr(0.02, 0.22, 0.24)(t) * (0.82 + 0.18 * Math.sin(TAU * 13 * t + ph))); },
    myHalt: (r) => { const d = 2, F = t => 88 * (t < 0.1 ? 0.86 + t * 2 : 1.06 - 0.2 * Math.max(0, t - 0.5)) * (1 + 0.01 * Math.sin(TAU * 5 * t)); return mix(d, [[mul(bp(noise(0.12, r, 'pink'), 900, 0.8), ahr(0.03, 0.04, 0.05)), 0, 0.5], [mul(throat(r, 1.1, F, MOUTH[0], 0.3), ahr(0.03, 0.62, 0.4)), 0.07, 1.5], [thump(0.7, 82, 44, 0.5), 0.07, 0.7], [mul(bp(noise(0.06, r), 2200, 0.9), ad(0.001, 0.03)), 1.02, 0.4], [bubbles(r, 1.7, 60, 180, 1100, fade(1.3)), 0.1, 0.6]]); },
    // in: a rasp. Out: a great many bubbles, one after another
    mySnore: (r, v) => { const d = 3.4, out = buf(d); let t = 1.75; while (t < 3.1) { const len = 0.06 + r() * 0.03; add(out, blup(150 + r() * 90 + (t - 1.75) * 40, len, 1.7), t, 0.55 + 0.45 * r()); t += 0.055 + r() * 0.03; } return mix(d, [[mul(formant(mul(saws(1.6, t2 => 46 + 10 * t2 + v * 5, r, 3, 0.01), t2 => 0.6 + 0.4 * Math.sin(TAU * 24 * t2)), [[230, 1], [520, 0.6], [1100, 0.3]], 4), ahr(0.5, 0.6, 0.45)), 0, 1.5], [mul(bp(noise(1.6, r, 'pink'), glide(260, 520, 1.4), 1.4), ahr(0.5, 0.6, 0.45)), 0, 0.7], [out, 0, 0.8], [mul(formant(saws(1.4, 58, r, 2, 0.01), MOUTH[4], 5), ahr(0.15, 0.7, 0.5)), 1.75, 0.6]]); },
    myPop: (r) => mix(0.8, [[mul(bp(noise(0.03, r), 1700, 0.7), ad(0.0004, 0.016)), 0, 1], [mul(osc(0.18, glide(620, 120, 0.1)), ad(0.001, 0.12)), 0, 1], [bubbles(r, 0.75, 20, 380, 1700, fade(3.4)), 0.02, 0.6]]),

    // ---------- air and water ----------
    // out of the water, into a bubble as big as a house (and back)
    airIn: (r) => mix(1.3, [[mul(osc(0.5, glide(90, 300, 0.24)), ahr(0.02, 0.12, 0.3)), 0, 1], [mul(lp(noise(0.8, r, 'pink'), glide(500, 4200, 0.3)), ahr(0.05, 0.15, 0.55)), 0.03, 0.6], [mul(crackle(0.9, r, pts([[0, 90], [0.8, 4]]), { len: 0.003 }), ad(0.01, 0.8)), 0.2, 0.4], [mul(modes(1, 420, [[1, 1, 0.5], [1.61, 0.5, 0.4]]), ad(0.05, 0.6)), 0.06, 0.2]]),
    airOut: (r) => mix(1.2, [[mul(osc(0.45, glide(280, 84, 0.26)), ahr(0.02, 0.12, 0.28)), 0, 1], [mul(lp(noise(0.7, r, 'pink'), glide(3600, 320, 0.28)), ahr(0.03, 0.12, 0.5)), 0, 0.7], [bubbles(r, 1.1, 30, 240, 1300, fade(2)), 0.06, 0.6]]),
    diveIn: (r) => mix(1.3, [[mul(lp(noise(0.9, r, 'pink'), glide(3000, 300, 0.4)), ad(0.01, 0.7)), 0, 0.9], [thump(0.4, 130, 60, 0.24), 0, 0.6], [bubbles(r, 1.2, 44, 260, 1500, fade(1.8)), 0.05, 0.7]]),
    // the lake, from the inside: a very low room, a far-away hum, now and then a few bubbles
    amb_deep: (r) => { const d = 11.5, sw = (f, p, a = 0.4) => t => 1 - a + a * Math.sin(TAU * f * t + p); return loopify(norm(mix(d, [[mul(lp(noise(d, r, 'brown'), 190), sw(0.09, 0)), 0, 1.5], [mul(bp(noise(d, r, 'pink'), t => 320 + 90 * Math.sin(TAU * 0.13 * t), 1.6), sw(0.17, 2)), 0, 0.24], [mul(osc(d, midi(38)), sw(0.1, 1, 0.5)), 0, 0.12], [mul(osc(d, midi(45) * 1.003), sw(0.07, 3, 0.5)), 0, 0.09], [mul(osc(d, t => midi(62) * (1 + 0.004 * Math.sin(TAU * 0.3 * t))), sw(0.12, 4.4, 0.5)), 0, 0.028],
      [bubbles(r, 1.2, 9, 260, 900, fade(1.4)), 1.6, 0.16], [bubbles(r, 1.6, 14, 300, 1200, fade(1.2)), 6.2, 0.13], [bubbles(r, 0.8, 5, 420, 1300, fade(2)), 9.1, 0.12]]), 0.7), 1.5); },

    // ---------- Burdock: six feet, a horn, a pair of wings, and a very polite voice ----------
    bdStep: (r, v) => mix(0.24, [[knock(r, 0.22, [300, 344, 268, 322][v], 0.5), 0, 0.7], [thump(0.2, 104, 62, 0.1), 0, 0.9], [mul(lp(noise(0.16, r, 'pink'), 900), ad(0.002, 0.09)), 0.004, 0.4]]),
    bdStepWet: (r, v) => mix(0.4, [[thump(0.24, 92 + v * 8, 54, 0.13), 0, 1], [mul(lp(noise(0.3, r, 'brown'), 620), ad(0.006, 0.2)), 0, 0.8], [bubbles(r, 0.34, 3, 300, 800), 0.04, 0.3]]),
    // claws in bark
    bdGrab: (r, v) => mix(0.3, [[knock(r, 0.2, [520, 610, 470][v], 0.35), 0, 0.7], [mul(crackle(0.16, r, 500, { len: 0.0022 }), ad(0.002, 0.1)), 0, 0.6], [thump(0.14, 120, 80, 0.07), 0, 0.5]]),
    bdWind: (r) => mix(0.5, [[creak(r, 0.4, 150, 90, 0.026, [[380, 1], [820, 0.5]]), 0, 1.2], [mul(formant(saws(0.4, glide(120, 92, 0.3), r, 2, 0.01), MOUTH[3], 5), ahr(0.06, 0.12, 0.2)), 0, 0.7]]),
    bdToss: (r, v) => mix(0.9, [[whoosh(r, 0.42, [[0, 240], [0.14, 1250], [0.4, 420]], 1, ahr(0.04, 0.08, 0.28)), 0, 1.4], [mul(formant(saws(0.34, glide(138 + v * 10, 104, 0.26), r, 3, 0.012), MOUTH[0], 4.5), ahr(0.02, 0.1, 0.2)), 0.02, 1.1], [thump(0.3, 120, 60, 0.2), 0.03, 0.8]]),
    // he puts his hill down
    bdLand: (r, v) => mix(1, [[thump(0.7, 84 - v * 6, 34, 0.42), 0, 1.3], [mul(lp(noise(0.7, r, 'brown'), glide(1100, 160, 0.4)), ad(0.004, 0.5)), 0, 1], [knock(r, 0.4, 210, 1.4), 0.01, 0.4], [mul(crackle(0.6, r, pts([[0, 160], [0.5, 8]]), { len: 0.003 }), ad(0.01, 0.5)), 0.04, 0.3]]),
    bdLeap: (r) => mix(0.7, [[knock(r, 0.2, 240, 0.8), 0, 0.5], [thump(0.24, 90, 150, 0.16), 0, 0.7], [whoosh(r, 0.6, [[0, 300], [0.3, 900], [0.6, 500]], 0.9, ahr(0.08, 0.14, 0.36)), 0.03, 0.7]]),
    // the shell opens and there really are wings under it
    bdWing: (r) => { const d = 2.6, f = t => 58 + 26 * Math.min(1, t / 0.4) - 12 * Math.max(0, t - 1.8), buzz = mul(formant(saws(d, f, r, 3, 0.012), [[260, 1], [640, 0.7], [1500, 0.4], [2700, 0.2]], 2.6), t => 0.75 + 0.25 * Math.sin(TAU * 21 * t)); return mix(d, [[knock(r, 0.3, 360, 0.7), 0, 0.5], [mul(buzz, ahr(0.16, 1.7, 0.7)), 0.05, 1.3], [mul(bp(noise(d, r, 'pink'), 1100, 0.8), t => ahr(0.16, 1.7, 0.7)(t) * (0.6 + 0.4 * Math.sin(TAU * 21 * t))), 0.05, 0.6]]); },
    bdSplash: (r) => mix(1.7, [[mul(lp(noise(1.5, r, 'pink'), glide(4200, 500, 0.9)), ad(0.012, 1.2)), 0, 1.1], [thump(0.6, 96, 44, 0.4), 0, 1], [mul(bp(noise(1.2, r), 3200, 0.7), ahr(0.05, 0.2, 0.9)), 0.06, 0.3], [bubbles(r, 1.5, 50, 240, 1400, fade(1.5)), 0.1, 0.6]]),
    bdWade: (r, v) => mix(1, [[mul(bp(noise(0.9, r, 'pink'), glide(500, 1300 + v * 150, 0.5), 0.9), ahr(0.16, 0.2, 0.5)), 0, 1], [bubbles(r, 0.9, 14, 260, 1000), 0.05, 0.5]]),
    // the ground gets up: moss tears, roots let go, somebody yawns
    bdRise: (r) => mix(2.2, [[mul(lp(noise(1.8, r, 'brown'), glide(200, 800, 1.3)), ahr(0.5, 0.6, 0.6)), 0, 1.3], [mul(crackle(1.6, r, pts([[0, 20], [0.9, 320], [1.6, 20]]), { len: 0.004 }), ahr(0.3, 0.8, 0.4)), 0, 0.5], [creak(r, 1.3, 70, 120, 0.05, [[300, 1], [620, 0.6]]), 0.2, 0.9], [mul(formant(saws(1.1, pts([[0, 96], [0.45, 142], [1.1, 88]]), r, 3, 0.01), MOUTH[3], 5), ahr(0.2, 0.4, 0.5)), 0.9, 1]]),
    // "yes?" / "here I am" / up on top: a small hum in a very large chest
    bdHum: (r, v) => { const P = [[[0, 108], [0.2, 122], [0.5, 164]], [[0, 128], [0.18, 150], [0.36, 126], [0.7, 98]], [[0, 98], [0.25, 131], [0.5, 131], [0.9, 147]]][v], d = [0.62, 0.8, 1.05][v]; return mul(mix(d, [[lp(formant(saws(d, pts(P), r, 3, 0.008), MOUTH[4], 4), 1500), 0, 1.7], [osc(d, pts(P)), 0, 0.8]]), t => ahr(0.05, d - 0.3, 0.24)(t) * (0.9 + 0.1 * Math.sin(TAU * 17 * t))); },
    // a glowcap, whole
    bdMunch: (r, v) => mix(0.5, [0, 0.13, 0.27].map((t, i) => [mul(crackle(0.09, r, 900 - i * 120, { len: 0.0035 }), ad(0.003, 0.07)), t + r() * 0.02, 0.9]).concat([[thump(0.12, 150, 90, 0.06), 0.02, 0.4], [mul(bp(noise(0.3, r, 'pink'), 600 + v * 120, 1.2), ahr(0.04, 0.1, 0.14)), 0.05, 0.4]]))
  };
}
export const LAKE_VERSIONS = { lkBong: 2, lkClank: 3, lkLift: 1, lkToss: 1, lkGroan: 1, lkThud: 1, lkFound: 1, lkClam: 3, lkClamOpen: 1, lkClap: 2, lkPearl: 1, lkSand: 1, lkChest: 1, lkMoss: 1, lkMark: 7, lkBoard: 1, lkBox: 1, mySyl: 10, myHalt: 1, mySnore: 2, myPop: 1, airIn: 1, airOut: 1, diveIn: 1, amb_deep: 1 };
export const BEETLE_VERSIONS = { bdStep: 4, bdStepWet: 3, bdGrab: 3, bdWind: 1, bdToss: 2, bdLand: 2, bdLeap: 1, bdWing: 1, bdSplash: 1, bdWade: 2, bdRise: 1, bdHum: 3, bdMunch: 2 };
