// The sounds of Mournwing, the storm that weeps, and of Halcyon, who she is: a kingfisher's rattle grown as big as a
// mountain, wings like sails, a beak on stone, feathers that ring like harp strings, her tears, and the song she has
// not sung for a year. Made from maths like everything else: kitchen.js hands over its tools (K) and gets recipes back.
const TAU = Math.PI * 2;

export function rocSounds(K) {
  const { osc, saws, noise, crackle, pluck, modes, lp, hp, bp, formant, mul, add, drive, buf, mix, bell, twinkle, whoosh, thump, midi, glide, pts, ad, ahd, swell, ahr } = K;
  const back = x => x.reverse();
  const chord = (d, notes, r, cut, env, g = 0.2) => { const out = buf(d); for (const m of notes) add(out, mul(lp(saws(d, midi(m), r, 3, 0.008), cut), env), 0, g); return out; };
  // her throat: a few saws and a hoarse breath that follow one line of pitch (F), heard through a long beak
  const BEAK = [[980, 1], [2100, 0.75], [3400, 0.4]], HOLLOW = [[430, 1], [880, 0.5], [2300, 0.16]];
  const throat = (r, d, F, env, o = {}) => {
    const x = saws(d, F, r, 3, o.det ?? 0.007, { vib: o.vib ?? 0.018, vr: o.vr ?? 6.4, vd: o.vd ?? 0.6 }), k = o.rough || 0;
    if (k) mul(x, t => 1 - k + k * Math.sin(TAU * (o.rr || 47) * t));
    const out = formant(x, o.shape || BEAK, 2.6); add(out, bp(noise(d, r, 'pink'), t => F(t) * 1.01, 7), 0, o.breath ?? 0.7); add(out, osc(d, F, 'tri'), 0, o.body ?? 0.25);
    return mul(out, env);
  };
  // a kingfisher's rattle: quick chirps one after another
  const rattle = (r, n, f, gap = 0.072, d = 1.2) => { const out = buf(d); for (let i = 0; i < n; i++) { const q = f * (1 - i * 0.018) * (0.98 + r() * 0.04); add(out, mul(formant(osc(0.07, glide(q * 1.25, q * 0.82, 0.05), 'saw'), [[q * 1.1, 1], [q * 2.2, 0.5]], 2), ad(0.004, 0.06)), i * gap, 0.55 + 0.45 * Math.sin((i + 1) / (n + 1) * Math.PI)); } return out; };
  // small stones that jump and settle
  const rubble = (r, d, n = 10) => { const out = buf(d); for (let i = 0; i < n; i++) add(out, modes(0.12, 420 + r() * 1300, [[1, 0.6, 0.04], [2.3, 0.35, 0.03], [4.1, 0.2, 0.02]]), 0.04 + r() * r() * (d - 0.2), 0.14 + r() * 0.3); return out; };
  // cloth, or a wing, beaten once
  const flap = (r, d, lo, hi, t60) => mix(d, [[whoosh(r, d, [[0, lo], [d * 0.28, hi * (0.9 + r() * 0.2)], [d, lo * 0.8]], 0.9, ahd(d * 0.16, d * 0.06, d * 0.55), 'brown'), 0, 1], [whoosh(r, d, [[0, lo * 3], [d * 0.26, hi * 3], [d, lo * 3]], 1.5, ahd(d * 0.2, 0.02, d * 0.3)), 0, 0.35], [thump(d, 74, 34, t60), d * 0.12, 0.7], [mul(hp(crackle(d, r, 260, { len: 0.0025 }), 700), ahd(d * 0.2, 0.03, d * 0.3)), 0, 0.12]]);

  return {
    // ---------- her voice ----------
    // the cry: a rattle that swells, then one long note that falls and breaks
    rocCry: (r) => {
      const d = 3.6, F = pts([[0, 860], [0.16, 1720 + r() * 120], [0.7, 1500], [1.5, 1080], [2.5, 600], [3.2, 470]], true);
      const out = mix(d, [[rattle(r, 8, 1500, 0.066, 1), 0, 0.6], [throat(r, 3.1, F, ahr(0.12, 1.5, 1.4), { rough: 0.22, vib: 0.03, vr: 7 }), 0.42, 1], [throat(r, 3.1, t => F(t) * 0.5, ahr(0.2, 1.3, 1.5), { rough: 0.3, rr: 31, body: 0.6, breath: 0.4 }), 0.42, 0.55], [mul(lp(noise(d, r, 'brown'), 220), swell(0.7, 2)), 0, 0.7]]);
      return drive(out, 1.5);
    },
    // a small one: two notes falling, like a question nobody answers
    rocWhimper: (r) => { const d = 1.5; return mix(d, [[throat(r, 0.6, glide(980 + r() * 60, 820, 0.5), ahr(0.06, 0.16, 0.34), { vib: 0.02, breath: 0.5, body: 0.8 }), 0, 0.9], [throat(r, 0.9, glide(740, 610, 0.7), ahr(0.07, 0.3, 0.5), { vib: 0.035, vr: 5.5, breath: 0.6, body: 0.9 }), 0.55, 1]]); },
    // weeping: a hollow moan that sinks, catches and sinks again
    rocWail: (r) => { const d = 4.2, F = pts([[0, 330], [0.4, 415], [1.3, 311], [1.75, 392], [2.9, 262], [4.2, 233]], true); return mix(d, [[throat(r, d, F, ahr(0.35, 2.1, 1.6), { shape: HOLLOW, vib: 0.03, vr: 5.2, breath: 0.45, body: 0.7 }), 0, 1], [throat(r, d, t => F(t) * 1.5, ahr(0.6, 1.6, 1.6), { shape: HOLLOW, vib: 0.025, breath: 0.2, body: 0.4 }), 0, 0.28], [mul(lp(noise(d, r, 'brown'), 300), swell(1.6, 2)), 0, 0.5]]); },
    // struck: a short bark that cracks upward
    rocHurt: (r) => { const d = 0.95; return drive(mix(d, [[throat(r, d, pts([[0, 1500 + r() * 200], [0.12, 1050], [0.34, 1320], [0.9, 640]], true), ahr(0.012, 0.25, 0.6), { rough: 0.35, rr: 60 }), 0, 1], [thump(0.5, 130, 48, 0.3), 0, 0.5]]), 1.6); },
    // the last blow: everything goes out of her at once
    rocFall: (r) => { const d = 4.2, F = pts([[0, 1500], [0.3, 1180], [1.4, 720], [2.8, 392], [3.8, 330]], true); return mix(d, [[throat(r, 3.8, F, ahr(0.02, 1.6, 2), { rough: 0.16, vib: 0.045, vr: 5 }), 0, 1], [throat(r, 3.8, t => F(t) * 0.5, ahr(0.05, 1.4, 2.2), { shape: HOLLOW, body: 0.8 }), 0, 0.6], [thump(1.6, 70, 28, 1.2), 0.1, 0.9], [mul(lp(noise(d, r, 'pink'), glide(3800, 240, 3)), swell(0.3, 3)), 0, 0.4]]); },
    // the song of the calm: a warm, round voice, each note with a small trill at its start, over a slow bright chord
    rocSong: (r) => {
      const d = 8.4, out = buf(d), T = [[81, 0.1, 0.5], [86, 0.65, 0.5], [90, 1.2, 1.15], [88, 2.4, 0.45], [86, 2.9, 0.45], [83, 3.4, 0.5], [86, 3.95, 1.5], [93, 5.6, 0.45], [90, 6.1, 0.5], [86, 6.65, 1.5]];
      for (const [m, at, len] of T) {
        const f = midi(m - 12), F = t => f * (1 + (t < 0.11 ? 0.055 * Math.sin(TAU * 21 * t) * (1 - t / 0.11) : 0)), e = ahr(0.04, len * 0.55, len * 0.6 + 0.25), n = len * 1.15 + 0.35;
        add(out, mul(mix(n, [[osc(n, F, 'sine', { vib: 0.012, vr: 5.2, vd: 0.5 }), 0, 0.8], [osc(n, t => F(t) * 2, 'sine', { vib: 0.012, vr: 5.2, vd: 0.5 }), 0, 0.22], [osc(n, t => F(t) * 3, 'sine'), 0, 0.07], [bp(noise(n, r, 'pink'), f * 2, 6), 0, 0.2]]), e), at, 0.5);
        add(out, mul(pluck(1.6, midi(m), r, { t60: 1.1, bright: 0.35 }), ad(0.003, 1)), at + 0.02, 0.12);
      }
      add(out, chord(d, [50, 57, 62, 66], r, 900, swell(2.6, 5, 1.4), 0.07), 0, 1); add(out, chord(d - 3.4, [55, 62, 67, 71], r, 800, swell(1, 3, 1.4), 0.045), 3.4, 1); add(out, twinkle(r, d - 1, 16, 2400, 6400, 6), 0.6, 0.08);
      return out;
    },

    // ---------- wings and weather ----------
    rocFlap: (r) => flap(r, 0.85, 120, 480, 0.5),
    // she shakes herself: wet feathers rattling
    rocShake: (r) => { const d = 1.1; return mix(d, [[mul(hp(noise(d, r, 'pink'), 1300), t => ahr(0.05, 0.5, 0.5)(t) * (0.5 + 0.5 * Math.sin(TAU * 19 * t))), 0, 1], [mul(lp(noise(d, r, 'brown'), 400), t => ahr(0.05, 0.5, 0.5)(t) * (0.5 + 0.5 * Math.sin(TAU * 19 * t))), 0, 0.8], [twinkle(r, 0.9, 12, 1800, 5200, 0.7), 0.1, 0.12]]); },
    // a wall of wind from both wings
    rocGust: (r) => { const d = 2; return mix(d, [[flap(r, 0.9, 140, 620, 0.5), 0, 0.8], [whoosh(r, d, [[0, 260], [0.35, 1500], [1.2, 900], [2, 260]], 0.8, ahr(0.16, 0.7, 1)), 0.08, 1], [whoosh(r, d, [[0, 900], [0.5, 2600 + r() * 400], [2, 700]], 9, ahr(0.25, 0.5, 1)), 0.05, 0.35]]); },
    // both wings brought down on the floor
    rocSlap: (r) => { const d = 1.4; return drive(mix(d, [[whoosh(r, 0.4, [[0, 200], [0.16, 1300], [0.4, 300]], 1, ahd(0.12, 0.03, 0.2)), 0, 0.6], [thump(1.2, 96, 30, 0.8), 0.14, 1], [mul(lp(noise(0.8, r), glide(5200, 400, 0.4)), ad(0.002, 0.35)), 0.14, 0.75], [rubble(r, 1.1, 9), 0.2, 0.6]]), 1.5); },
    // up and away: three great beats, one on top of the other
    rocRise: (r) => { const d = 2.4, out = buf(d); for (let i = 0; i < 3; i++) add(out, flap(r, 0.85, 130 + i * 25, 520 + i * 130, 0.45), i * 0.38, 1 - i * 0.16); add(out, whoosh(r, d, [[0, 200], [1.2, 1500], [2.4, 700]], 1, swell(1.1, 1.3)), 0, 0.55); return out; },
    // she hangs over you: thin, high wind through her feathers
    rocHunt: (r) => { const d = 2; return mix(d, [[whoosh(r, d, [[0, 1700], [1, 2350], [2, 1800]], 14, ahr(0.4, 0.8, 0.8)), 0, 1], [whoosh(r, d, [[0, 2550], [1, 3500], [2, 2700]], 16, ahr(0.5, 0.6, 0.8)), 0, 0.4], [flap(r, 0.8, 110, 420, 0.4), 0.3, 0.4]]); },
    // and comes down: a howl that climbs until it is over you
    rocDive: (r) => { const d = 1.7, F = pts([[0, 520], [1.2, 1650], [1.7, 1900]], true); return mix(d, [[whoosh(r, d, [[0, 380], [1.3, 3300], [1.7, 1200]], 1.6, t => Math.pow(Math.min(1, t / 1.25), 1.8) * (t > 1.4 ? Math.max(0, 1 - (t - 1.4) / 0.3) : 1)), 0, 1], [throat(r, d, F, t => Math.pow(Math.min(1, t / 1.2), 1.5) * (t > 1.35 ? Math.max(0, 1 - (t - 1.35) / 0.3) : 1), { rough: 0.2 }), 0, 0.55]]); },
    rocLand: (r) => { const d = 1.5; return drive(mix(d, [[thump(1.4, 84, 27, 1), 0, 1], [mul(lp(noise(0.9, r, 'pink'), glide(2600, 240, 0.6)), ad(0.004, 0.5)), 0, 0.8], [rubble(r, 1.3, 14), 0.05, 0.8], [flap(r, 0.7, 140, 420, 0.3), 0.08, 0.35]]), 1.5); },
    // the wind closes round the crown: it comes from everywhere, and it has a voice in it
    rocWall: (r) => { const d = 5; return mix(d, [[whoosh(r, d, [[0, 160], [1.8, 1100], [3.2, 700], [5, 420]], 0.8, swell(1.9, 3.4, 1.7)), 0, 1], [whoosh(r, d, [[0, 500], [2, 2100], [3.4, 1500], [5, 1100]], 11, swell(2.1, 2.8, 2)), 0, 0.4], [chord(d, [38, 45, 50, 53, 57], r, glide(240, 1700, 2.2), swell(2.1, 2.8, 2), 0.12), 0, 1], [mul(lp(noise(d, r, 'brown'), 130), swell(1.9, 3)), 0, 1]]); },
    // the storm draws itself together over her, with one still place in it
    rocEyeStorm: (r) => { const d = 4.4; return mix(d, [[whoosh(r, d, [[0, 240], [2.6, 1900], [4.4, 500]], 1.1, t => swell(2.5, 1.8, 1.4)(t) * (0.72 + 0.28 * Math.sin(TAU * (0.8 + t * 0.9) * t))), 0, 1], [chord(d, [50, 57, 62, 69], r, glide(300, 2200, 2.6), swell(2.5, 1.8, 2), 0.1), 0, 1], [mul(osc(d, midi(74), 'sine', { vib: 0.006, vr: 4 }), swell(2.4, 1.8)), 0, 0.12], [mul(crackle(d, r, t => 20 + t * 60), swell(2.4, 1.4)), 0, 0.4]]); },
    // one eye opens in the nest: a low string and a ring of glass
    rocEye: (r) => { const d = 2.6; return mix(d, [[mul(lp(saws(d, midi(38), r, 4, 0.012), pts([[0, 160], [0.5, 1300], [2.6, 220]], true)), ahr(0.05, 0.6, 1.8)), 0, 0.6], [bell(2.4, midi(77), 2, 2.76, 1.1), 0.06, 0.26], [bell(2.2, midi(86), 1.6, 2.76, 0.8), 0.14, 0.16], [thump(1.2, 60, 36, 0.9), 0, 0.7]]); },

    // ---------- beak, claws and feathers ----------
    rocStep: (r) => { const d = 0.55; return mix(d, [[thump(0.5, 92, 40, 0.26), 0, 1], [modes(0.25, 520 + r() * 160, [[1, 0.5, 0.07], [2.63, 0.3, 0.05], [4.2, 0.2, 0.03]]), 0.012, 0.35], [modes(0.2, 760 + r() * 200, [[1, 0.5, 0.05], [2.4, 0.3, 0.03]]), 0.05, 0.22], [rubble(r, 0.5, 4), 0.03, 0.35]]); },
    // the beak drawn back and thrown forward ...
    rocPeck: (r) => { const d = 0.55; return mix(d, [[whoosh(r, d, [[0, 420], [0.16, 2700 + r() * 400], [0.55, 700]], 1.5, ahd(0.09, 0.03, 0.26)), 0, 1], [rattle(r, 2, 1300, 0.05, 0.4), 0, 0.3]]); },
    // ... into the stone
    rocStab: (r) => { const d = 1; return drive(mix(d, [[mul(hp(noise(0.2, r), 1200), ad(0.0008, 0.05)), 0, 0.9], [modes(0.7, 340 + r() * 50, [[1, 0.6, 0.18], [2.3, 0.45, 0.12], [3.9, 0.3, 0.08], [6.1, 0.2, 0.05]]), 0, 0.8], [thump(0.7, 130, 42, 0.36), 0, 1], [rubble(r, 0.9, 12), 0.03, 0.75]]), 1.6); },
    // a feather leaves the wing like a string let go; it sticks in the floor and goes on ringing; it is called home
    rocFeather: (r) => { const d = 0.5; return mix(d, [[whoosh(r, 0.4, [[0, 1500], [0.08, 5200 + r() * 900], [0.4, 1600]], 1.8, ahd(0.02, 0.02, 0.22)), 0, 0.8], [mul(pluck(d, midi(74), r, { t60: 0.35, bright: 0.8 }), ad(0.001, 0.3)), 0, 0.6]]); },
    rocStick: (r) => { const d = 1.5, f = midi(69), w = t => f * (1 + 0.025 * Math.exp(-t * 5) * Math.sin(TAU * 16 * t)); return mix(d, [[modes(0.2, 900 + r() * 200, [[1, 0.6, 0.04], [2.5, 0.4, 0.03]]), 0, 0.8], [thump(0.3, 180, 70, 0.1), 0, 0.6], [mul(osc(d, w, 'tri'), ad(0.003, 1)), 0, 0.4], [mul(osc(d, t => w(t) * 2.01), ad(0.003, 0.7)), 0, 0.2], [mul(pluck(d, f, r, { t60: 1.1, bright: 0.7 }), ad(0.001, 1.1)), 0, 0.6]]); },
    rocReturn: (r) => { const d = 0.9; return mix(d, [[back(mul(pluck(0.6, midi(76), r, { t60: 0.6, bright: 0.7 }), ad(0.002, 0.55))), 0, 0.8], [whoosh(r, d, [[0, 700], [0.55, 3600], [0.9, 1800]], 1.8, swell(0.55, 0.25)), 0, 0.7]]); },
    // the feathers in the floor find each other: a hum that climbs, then the line between them burns
    rocCharge: (r) => { const d = 1.4; return mix(d, [[mul(lp(saws(d, glide(110, 220, 1.2), r, 3, 0.02), glide(400, 3200, 1.2)), swell(1.15, 0.2)), 0, 0.5], [mul(osc(d, glide(440, 880, 1.2), 'tri'), t => swell(1.15, 0.2)(t) * (0.6 + 0.4 * Math.sin(TAU * (9 + t * 14) * t))), 0, 0.3], [mul(hp(crackle(d, r, t => 30 + t * 260), 1600), swell(1.1, 0.25)), 0, 0.7]]); },
    rocArc: (r) => { const d = 0.8; return drive(mix(d, [[mul(bp(crackle(d, r, t => Math.max(40, 1500 - t * 1900), { len: 0.0028 }), 2600, 0.6), ad(0.001, 0.5)), 0, 1], [mul(lp(saws(d, glide(230, 180, 0.5), r, 3, 0.02), 3400), t => ad(0.002, 0.42)(t) * (0.55 + 0.45 * Math.sin(TAU * 58 * t))), 0, 0.5], [thump(0.4, 150, 60, 0.16), 0, 0.6]]), 1.6); },

    // ---------- tears ----------
    // one falls: a round, heavy drop on its way down, and where it lands
    rocTear: (r) => { const d = 1.1; return mix(d, [[mul(osc(d, glide(1500 + r() * 200, 620, 0.9)), swell(0.7, 0.3)), 0, 0.3], [mul(osc(d, glide(1504, 640, 0.9), 'tri'), swell(0.75, 0.3)), 0.04, 0.14], [twinkle(r, 0.9, 5, 2600, 5200, 0.6), 0.1, 0.12]]); },
    rocTearDrop: (r) => { const d = 1.6; return mix(d, [[mul(osc(0.4, glide(330, 980, 0.12)), ad(0.004, 0.18)), 0, 0.8], [mul(osc(0.4, glide(260, 700, 0.14)), ad(0.004, 0.16)), 0.13, 0.4], [mul(lp(noise(0.7, r), glide(5200, 900, 0.4)), ad(0.002, 0.34)), 0, 0.4], [bell(1.5, midi(81), 1.2, 2.76, 0.7), 0.02, 0.2], [crackle(1.4, r, t => 90 * Math.exp(-t * 3)), 0.1, 0.4]]); },

    // ---------- the thorn ----------
    // Gloom creaks as the hand closes round it ...
    rocThorn: (r) => { const d = 2.2; return mix(d, [[mul(bp(saws(d, t => 62 + 26 * Math.sin(TAU * 0.7 * t) + 14 * Math.sin(TAU * 3.1 * t), r, 2, 0.05), 520, 2.4), t => ahr(0.2, 1.2, 0.7)(t) * (0.5 + 0.5 * Math.sin(TAU * (11 + 6 * t) * t))), 0, 0.9], [mul(lp(noise(d, r, 'brown'), 200), swell(1.7, 0.4)), 0, 0.8], [throat(r, 1.2, glide(700, 560, 1), ahr(0.1, 0.4, 0.6), { vib: 0.04, breath: 0.8, body: 0.8 }), 0.7, 0.4]]); },
    // ... and lets go: a crack like ice on a lake, black glass falling, one long breath out
    rocThornOut: (r) => { const d = 3.8, out = buf(d); add(out, mul(hp(noise(0.25, r), 900), ad(0.0008, 0.09)), 0, 1); add(out, thump(1.6, 150, 30, 1.1), 0, 1); for (let i = 0; i < 12; i++) add(out, modes(0.7, 1300 + r() * 3000, [[1, 0.5, 0.4], [1.62, 0.3, 0.3], [2.4, 0.2, 0.2]]), 0.05 + r() * r() * 1.5, 0.2); add(out, whoosh(r, 2.8, [[0, 1800], [1, 900], [2.8, 300]], 1, ahr(0.5, 0.6, 1.6)), 0.5, 0.45); add(out, chord(3, [50, 57, 62, 66, 69], r, glide(500, 2600, 1.4), swell(1.4, 1.6), 0.1), 0.8, 1); add(out, twinkle(r, 2.4, 22, 2300, 7000, 1.8), 1, 0.2); return out; },
    // her gift: a feather settling in the hand, and every string of the isles answering it
    plumeGift: (r) => { const d = 3.8, out = buf(d); [62, 66, 69, 74, 78, 81, 85, 86, 90].forEach((m, i) => add(out, mul(pluck(2.4, midi(m), r, { t60: 1.8, bright: 0.55 }), ad(0.002, 1.8)), 0.2 + i * 0.085, 0.36)); add(out, whoosh(r, 1.6, [[0, 500], [0.8, 2600], [1.6, 900]], 2, ahr(0.4, 0.3, 0.8)), 0, 0.3); add(out, chord(d, [50, 57, 62, 66, 73], r, 1500, swell(1.1, 2.6), 0.09), 0, 1); add(out, twinkle(r, 3, 18, 2600, 7200, 2), 0.7, 0.16); return out; }
  };
}
// how many versions of each (the rest: three)
export const ROC_VERSIONS = { rocCry: 2, rocWhimper: 2, rocWail: 1, rocHurt: 2, rocFall: 1, rocSong: 1, rocShake: 1, rocGust: 2, rocSlap: 2, rocRise: 1, rocHunt: 1, rocDive: 2, rocLand: 2, rocWall: 1, rocEyeStorm: 1, rocEye: 1, rocReturn: 2, rocCharge: 1, rocArc: 2, rocTear: 2, rocTearDrop: 2, rocThorn: 1, rocThornOut: 1, plumeGift: 1 };
