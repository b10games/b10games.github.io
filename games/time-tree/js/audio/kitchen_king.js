// The sounds of the last fight: a book as big as a door, a quill like a scythe, a cloak full of writing, three guardians
// made of ink, six old friends made of paper, the great clock when it begins to go, and what he whispers.
// Made from maths like the rest. K: the kitchen's tools, D: the dragon's voices, E: paper, ink and whispers (kitchen_end.js).
const TAU = Math.PI * 2;

// what he says, sound by sound ('_' a breath, '.' a longer one)
const LINES = [
  'Y UW _ L EH1 T _ DH EH M _ G OW1 . DH AH _ B EY1 K ER Z _ M AO1 R N IH NG . DH AH _ K AY1 T . DH AH _ R EY1 N',
  'DH EH R _ IH Z _ OW1 N L IY _ DH IH S _ IY1 V N IH NG _ L EH1 F T',
  'AY _ W IH L . N AO1 T . L EH T _ Y UW _ HH AE1 V _ IH T',
  'AY _ D UW _ N AO1 T _ N IY1 D _ DH AH _ P EY1 D SH',
  'AY _ N OW1 _ EH1 V R IY _ W AH N _ AH V _ DH EH M . B AY _ HH AA1 R T',
  'DH EH R _ IH Z _ N OW1 B AA D IY _ L EH1 F T . T UW _ HH IY1 R _ Y UW',
  'N OW1 . Y UW _ AA R _ OW1 V ER . AY _ R OW1 T _ Y UW _ D AW1 N . AY _ R OW T _ Y UW _ AO1 L _ D AW1 N',
  'AY _ K AO1 L D _ T UW1 . W AH1 N S',
  'N OW1 B AA D IY . K EY1 M',
  'DH IH S _ IH Z _ AO1 L _ AY _ HH AE V _ L EH1 F T',
  'T EY1 K _ IH T . DH EH1 N . Y UW _ W IH L _ HH AE V _ T UW _ T EY1 K _ IH T . AY _ D UW _ N AO T _ N OW1 . HH AW _ T UW _ L EH1 T _ G OW1',
  'S T EY1',
  'DH EH1 R . N AW1 _ Y UW _ K AE N _ S T EY1 . T UW1',
  'M AY1 N . OW1 N L IY _ DH IH1 S . OW1 N L IY _ DH IH S _ W AH1 N'
];
// and what his friends say, when somebody wakes them: Maelis, Tobb, Ferrow, Sanna, Ilk, Wyn
const FRIENDS = [
  'IH T _ W AH Z _ AH _ G UH1 D _ IY1 V N IH NG . AO1 R IH N . IH T _ W AH Z _ G UH1 D . B IH K AO1 Z _ IH T _ W EH1 N T',
  'Y UW _ K EH1 P T _ M AY _ K AH1 P . AY _ OW1 N L IY _ EH1 V ER _ W AO1 N T IH D _ DH AH _ T IY1',
  'AY _ P L AE1 N T IH D _ T R IY1 Z . AY _ W UH D _ N EH1 V ER _ S IH1 T _ AH1 N D ER . DH AE1 T _ W AH Z _ DH AH _ B EH1 S T _ P AA1 R T',
  'S IH1 K S _ AH V _ AH S _ W EH N T _ IH N _ T UW _ S L IY1 P . Y UW1 . S T EY1 D _ AH1 P _ T UW _ K AW1 N T',
  'L EH1 T _ DH AH _ L AE1 S T _ P EY1 D SH _ T ER1 N . L IH1 T L _ B R AH1 DH ER',
  'W IY _ AA R _ N AO1 T _ IH N _ DH AH _ B UH1 K . W IY _ N EH1 V ER _ W ER1'
];
const THROAT = [[196, 0.92], [110, 1.02], [98, 1.06], [175, 0.94], [104, 1.0], [220, 0.9]];   // [how high the voice is, how slowly it speaks]

export function kingSounds(K, D, E) {
  const { osc, saws, noise, crackle, modes, lp, hp, bp, formant, mul, add, drive, buf, mix, bell, twinkle, whoosh, thump, midi, glide, pts, ad, swell, ahr } = K, { voice, poof } = D, { say, blup, wet, nib, flutter, sheet, glassy, gold, glow, sing, OO, AH } = E;
  // an old man's voice, a long way down
  const old = (r, d, F, env, k = 1) => mul(mix(d, [[formant(saws(d, F, r, 3, 0.012, { vib: 0.016, vr: 4.4, vd: 0.3 }), [[330, 1], [700, 0.6], [1700, 0.18]], 3), 0, 0.9 * k], [bp(noise(d, r, 'pink'), 640, 1), 0, 0.4]]), env);
  // many voices that read half aloud
  const mutter = (r, d, n, e, lo = 420, hi = 2100) => { const out = buf(d); for (let i = 0; i < n; i++) { const len = 0.05 + r() * 0.08, at = r() * (d - 0.15); add(out, mul(bp(noise(len, r), lo + r() * (hi - lo), 6), ahr(len * 0.25, len * 0.35, len * 0.4)), at, 0.5 * e(at)); } return out; };
  const rip = (r, d = 0.15) => mix(d + 0.02, [[mul(bp(noise(d, r), glide(900, 3900, d * 0.85), 1.1), t => ahr(0.008, d * 0.5, d * 0.35)(t) * (0.5 + 0.5 * Math.sin(TAU * 78 * t))), 0, 1], [mul(hp(crackle(d, r, 700, { len: 0.002 }), 1500), ahr(0.01, d * 0.5, d * 0.3)), 0, 0.5]]);
  const beat = (k = 1) => mix(0.7, [[thump(0.42, 72 * k, 38, 0.19), 0, 1], [thump(0.36, 60 * k, 33, 0.16), 0.21, 0.72]]);
  const wood = (d, f, k = 1) => modes(d, f, [[1, 1, 0.2 * k], [2.41, 0.5, 0.11 * k], [4.3, 0.28, 0.06 * k], [6.1, 0.14, 0.035 * k]]);

  return {
    // ---------- what he says ----------
    kingLine: (r, v) => say(r, LINES[v], { pace: v === 11 ? 2.1 : v === 0 ? 0.78 : v === 6 ? 0.84 : v === 10 ? 0.86 : 0.98, hum: v === 11 ? 0.6 : 0.42, f0: v === 11 ? 66 : 74 }),
    keeperLine: (r, v) => say(r, FRIENDS[v], { pace: THROAT[v][1], hum: 0.85, f0: THROAT[v][0] }),
    // ---------- the book and the quill ----------
    bookTurn: (r) => mix(0.8, [[flutter(r, 0.55, 14, 700, 1500, ahr(0.06, 0.16, 0.3)), 0, 1], [whoosh(r, 0.5, [[0, 300], [0.2, 900], [0.5, 400]], 0.9, ahr(0.08, 0.1, 0.3)), 0, 0.5], [mul(lp(noise(0.12, r), 700), ad(0.003, 0.08)), 0.42, 0.6]]),
    bookShut: (r) => { const d = 2.6; return drive(mix(d, [[whoosh(r, 0.14, [[0, 300], [0.12, 1400], [0.14, 1400]], 1, swell(0.12, 0.03)), 0, 0.6], [thump(1.5, 104, 36, 0.7), 0.12, 0.72], [mul(bp(noise(0.12, r), 900, 0.7), ad(0.001, 0.06)), 0.12, 1.3], [wood(0.6, 210), 0.12, 0.8], [wood(0.5, 324), 0.125, 0.4], [sheet(r, 0.36, 1500), 0.13, 0.7], [poof(r, 1.1, 1000, 160, 0.32), 0.16, 1], [mul(lp(noise(0.3, r), 700), ad(0.003, 0.2)), 0.46, 0.2], [mul(hp(noise(1.6, r), 3600), ad(0.04, 1.2)), 0.2, 0.08]]), 1.2); },
    bookDrop: (r) => mix(2, [[flutter(r, 0.5, 19, 900, 2200, swell(0.4, 0.1)), 0, 0.8], [thump(1.1, 110, 40, 0.45), 0.42, 1.1], [mul(bp(noise(0.16, r), 700, 0.8), ad(0.002, 0.1)), 0.42, 0.9], [wood(0.4, 180, 0.8), 0.42, 0.35], [thump(0.4, 120, 60, 0.14), 0.62, 0.35], [sheet(r, 0.5, 1500), 0.52, 0.6], [sheet(r, 0.4, 1900), 0.82, 0.42], [sheet(r, 0.3, 2300), 1.1, 0.26]]),
    // (writing slowly, and writing for his life)
    quillBig: (r) => mix(1.3, [[nib(r, 1.2, 12, 1750), 0, 1], [mul(bp(noise(1.2, r, 'pink'), 420, 0.9), ahr(0.1, 0.8, 0.3)), 0, 0.3]]),
    quillFast: (r) => mix(0.95, [[nib(r, 0.9, 19, 2350), 0, 1], [nib(r, 0.9, 11, 1500), 0.02, 0.5], [mul(osc(0.95, glide(110, 165, 0.9), 'tri'), ahr(0.12, 0.5, 0.33)), 0, 0.22]]),
    quillSlam: (r) => drive(mix(1.4, [[whoosh(r, 0.1, [[0, 600], [0.1, 2600]], 1.2, swell(0.085, 0.02)), 0, 0.5], [thump(1.1, 136, 37, 0.5), 0.08, 1.1], [modes(0.5, 330 + r() * 40, [[1, 1, 0.12], [2.3, 0.6, 0.08], [4.7, 0.3, 0.05]]), 0.08, 0.5], [mul(crackle(0.6, r, glide(420, 20, 0.5), { len: 0.003 }), ad(0.002, 0.42)), 0.09, 0.7], [wet(r, 0.5, [[0, 3600], [0.5, 260]], ad(0.004, 0.36)), 0.1, 0.55]]), 1.3),
    quillSwipe: (r) => { const out = mix(0.7, [[whoosh(r, 0.52, [[0, 260], [0.13, 1650], [0.52, 420]], 1, ahr(0.03, 0.07, 0.38)), 0, 1.1], [flutter(r, 0.45, 34, 900, 1900, ahr(0.04, 0.1, 0.28)), 0.02, 0.6], [mul(lp(noise(0.4, r, 'brown'), 300), ahr(0.03, 0.08, 0.26)), 0, 0.6]]); for (let i = 0; i < 6; i++) { const f = 480 + r() * 700; add(out, blup(f, f * 1.7, 0.04), 0.18 + r() * 0.36, 0.17); } return out; },
    pageTear: (r) => { const out = buf(1.15); [0, 0.17, 0.33, 0.5, 0.65].forEach((t, i) => { add(out, rip(r, 0.13 + r() * 0.04), t, 0.9); add(out, sheet(r, 0.26, 1600 + i * 180), t + 0.1, 0.4); }); return out; },
    pageFly: (r) => mix(0.72, [[flutter(r, 0.65, 24, 1200, 2600, ahr(0.05, 0.2, 0.38)), 0, 1], [whoosh(r, 0.65, [[0, 700], [0.22, 1900], [0.65, 900]], 1.2, ahr(0.06, 0.12, 0.42)), 0, 0.6]]),
    // struck back!
    pageBack: (r, v) => mix(1.1, [[modes(0.8, 1480 + v * 160, [[1, 1, 0.4], [2.76, 0.4, 0.2], [5.4, 0.18, 0.1]]), 0, 0.5], [gold(r, 0.9, v ? 86 : 81, 0.8), 0, 0.7], [mul(bp(noise(0.08, r), 2400, 0.9), ad(0.001, 0.05)), 0, 0.8], [flutter(r, 0.5, 32, 1700, 3600, ahr(0.01, 0.12, 0.34)), 0.02, 0.6], [thump(0.2, 230, 90, 0.07), 0, 0.6]]),
    // the word "stay", and it closes
    ringWrite: (r) => { const d = 2.2, T = 1.82, e = t => Math.min(1, t / 0.5) * (t > T ? 0 : 1), out = mix(d, [[whoosh(r, d, [[0, 240], [0.8, 420], [T, 1900], [d, 300]], 1.4, t => (0.25 + 0.75 * Math.pow(Math.min(1, t / T), 1.6)) * e(t)), 0, 0.75], [mul(osc(d, pts([[0, 131], [0.8, 147], [T, 294], [d, 294]], true), 'tri', { vib: 0.02, vr: 9 }), t => 0.6 * Math.pow(Math.min(1, t / T), 2) * e(t)), 0, 0.45], [nib(r, 0.8, 13, 2700), 0, 0.5], [blup(260, 84, 0.12), T, 0.8], [thump(0.3, 150, 60, 0.12), T, 0.7]]); for (let i = 0; i < 16; i++) { const at = 0.1 + i / 16 * 1.65, len = 0.05 + r() * 0.05; add(out, mul(bp(noise(len, r), 500 + i * 95 + r() * 700, 5), ahr(len * 0.25, len * 0.35, len * 0.4)), at, 0.7); } return out; },
    // writing as high as a house, all the way round
    wallWrite: (r) => { const d = 3.4, e = pts([[0, 0], [0.7, 0.8], [1.9, 1], [3.4, 0]]), out = mix(d, [[mutter(r, d, 60, e), 0, 1.3], [whoosh(r, d, [[0, 180], [1.4, 760], [3.4, 260]], 0.9, e), 0, 0.6], [sing(r, d, [38, 45, 50], [[300, 1], [640, 0.6], [1500, 0.16]], swell(1.3, 2.2), 0.24), 0, 1], [thump(1.4, 78, 34, 0.8), 0.02, 0.42]]); for (let i = 0; i < 5; i++) add(out, mul(nib(r, 2.2, 32, 1700 + i * 420), t => e(t)), i * 0.09, 0.42); return out; },
    // ---------- him ----------
    cloakRise: (r) => mix(2.3, [[whoosh(r, 2.2, [[0, 150], [0.9, 540], [2.2, 200]], 0.8, swell(0.8, 1.7)), 0, 0.9], [flutter(r, 1.8, 9, 260, 640, ahr(0.35, 0.7, 0.7)), 0, 0.8], [mul(bp(crackle(0.9, r, t => 40 + 130 * t, { len: 0.004 }), 620, 2), ahr(0.2, 0.4, 0.3)), 0.05, 0.6], [mul(osc(2.3, midi(38)), swell(0.9, 1.6)), 0, 0.5], [sheet(r, 0.4, 1400), 0.5, 0.3]]),
    kingBreath: (r) => mix(1.5, [[mul(bp(noise(1.4, r, 'pink'), pts([[0, 420], [0.8, 900], [1.4, 500]], true), 1), swell(0.75, 0.6)), 0, 1], [old(r, 0.7, pts([[0, 82], [0.3, 98], [0.7, 78]], true), ahr(0.1, 0.2, 0.38), 0.7), 0.75, 0.55]]),
    cloakWind: (r) => mix(0.85, [[mul(bp(noise(0.8, r, 'pink'), glide(220, 940, 0.7), 1.2), swell(0.68, 0.14, 1.6)), 0, 1], [flutter(r, 0.8, 12, 300, 800, swell(0.66, 0.16)), 0, 0.7]]),
    cloakWhirl: (r) => { const d = 1.35, out = mix(d, [[mul(bp(noise(d, r, 'pink'), t => 620 + 420 * Math.sin(TAU * 2.6 * t), 0.8), t => (0.3 + 0.7 * Math.pow(Math.sin(Math.PI * 2.6 * t), 2)) * ahr(0.04, 0.6, 0.66)(t)), 0, 1.3], [flutter(r, d, 17, 420, 1400, ahr(0.03, 0.55, 0.7)), 0, 0.8], [thump(0.5, 110, 48, 0.2), 0, 0.8]]); for (let i = 0; i < 12; i++) { const f = 380 + r() * 800; add(out, blup(f, f * 1.7, 0.045), 0.1 + r() * 0.8, 0.2); } return out; },
    kingHurt: (r) => { const f = 150 + r() * 14; return mix(1.2, [[old(r, 0.85, pts([[0, f * 0.8], [0.07, f * 1.3], [0.3, f], [0.85, f * 0.55]], true), ahr(0.015, 0.2, 0.6)), 0, 1.1], [sheet(r, 0.4, 1500), 0.02, 0.6], [flutter(r, 0.8, 20, 700, 1700, ahr(0.02, 0.2, 0.55)), 0.04, 0.55], [thump(0.4, 130, 52, 0.18), 0, 0.7]]); },
    kingFall: (r) => { const out = mix(2.9, [[flutter(r, 0.7, 10, 300, 700, swell(0.5, 0.3)), 0, 0.8], [thump(1.3, 90, 33, 0.7), 0.42, 0.8], [mul(lp(noise(0.3, r), 620), ad(0.003, 0.2)), 0.42, 1.1], [thump(0.8, 92, 38, 0.4), 0.72, 0.6], [old(r, 1.5, pts([[0, 118], [0.3, 104], [1.5, 66]], true), ahr(0.08, 0.4, 1)), 0.5, 0.75], [whoosh(r, 1.8, [[0, 420], [0.3, 300], [1.8, 140]], 0.8, ahr(0.05, 0.3, 1.4)), 0.45, 0.4]]); for (let i = 0; i < 6; i++) add(out, wood(0.2, 700 + r() * 700, 0.35), 0.8 + i * 0.11 + r() * 0.08, 0.2 - i * 0.02); return out; },
    kingSigh: (r) => mix(2.4, [[mul(bp(noise(2.2, r, 'pink'), pts([[0, 900], [0.5, 620], [2.2, 320]], true), 0.9), ahr(0.2, 0.4, 1.5)), 0, 0.9], [old(r, 2, pts([[0, 123], [0.4, 110], [2, 73]], true), ahr(0.18, 0.5, 1.3), 0.8), 0.05, 0.7]]),
    // up out of the ink, and down
    kingInk: (r, v) => { const d = 1.5; return v ? mix(d, [[wet(r, 1.1, [[0, 2600], [0.3, 1100], [1.1, 120]], ahr(0.03, 0.2, 0.85)), 0, 1], [blup(300, 46, 0.5), 0.04, 0.9], [flutter(r, 0.8, 12, 900, 300, ahr(0.04, 0.2, 0.5)), 0, 0.5], [blup(190, 330, 0.1), 0.62, 0.3], [blup(160, 290, 0.1), 0.78, 0.22]]) : mix(d, [[wet(r, 1.1, [[0, 130], [0.4, 2300], [1.1, 420]], ahr(0.3, 0.12, 0.65)), 0, 1], [blup(50, 260, 0.45), 0.02, 0.9], [thump(0.8, 84, 38, 0.3), 0.36, 0.8], [flutter(r, 0.9, 11, 300, 760, swell(0.4, 0.5)), 0.1, 0.6]]); },
    // he calls the ones he has written down
    inkCall: (r) => { const d = 3.2, out = mix(d, [[sing(r, d, [38, 45, 50, 53], [[430, 1], [820, 0.55], [2300, 0.12]], swell(0.7, 2.3), 0.3), 0, 1.5], [mutter(r, 2.6, 34, t => Math.min(1, t / 0.6)), 0, 1.2], [thump(1.2, 80, 35, 0.7), 0.05, 0.42]]); for (let i = 0; i < 6; i++) add(out, sheet(r, 0.24, 1500 + r() * 900), 0.08 + i * 0.085, 0.42); return out; },
    // ---------- the three, in ink ----------
    echoStag: (r) => { const d = 2.4, F = pts([[0, 98], [0.28, 208], [1.1, 175], [2.4, 78]], true); return mix(d, [[mul(lp(formant(saws(d, F, r, 5, 0.02, { vib: 0.02, vr: 5.5, vd: 0.4 }), [[420, 1], [880, 0.6], [1900, 0.2]], 3), 1500), ahr(0.12, 0.8, 1.3)), 0, 1.1], [wet(r, 1.6, [[0, 260], [0.5, 1500], [1.6, 240]], swell(0.45, 1)), 0, 0.6], [mul(bell(d, midi(50), 2), swell(0.5, 1.6)), 0, 0.3], [mutter(r, 1.6, 14, () => 1), 0.1, 0.5]]); },
    echoRun: (r) => { const out = mix(1.7, [[mul(lp(noise(1.6, r, 'brown'), 170), pts([[0, 0.3], [0.7, 1], [1.6, 0]])), 0, 1.1]]); let t = 0; for (let i = 0; i < 14; i++) { const g = Math.min(1, 0.45 + i * 0.09) * (i > 10 ? 0.6 : 1); add(out, thump(0.2, 108, 44, 0.1), t, 0.95 * g); add(out, wet(r, 0.16, [[0, 2600], [0.16, 400]], ad(0.003, 0.11)), t, 0.35 * g); t += i % 2 ? 0.135 : 0.075; } return out; },
    echoBird: (r) => { const d = 1.8; return mix(d, [[mul(lp(voice(r, 1.7, pts([[0, 480], [0.12, 1080], [0.6, 900], [1.7, 360]], true), ahr(0.02, 0.6, 1), { shape: [[900, 1], [2100, 0.7], [3000, 0.3]], reed: 1.1, breath: 0.6, vib: 0.03 }), 2600), t => 0.55 + 0.45 * Math.sin(TAU * 33 * t)), 0, 1], [wet(r, 1.2, [[0, 400], [0.2, 2200], [1.2, 300]], ahr(0.05, 0.2, 0.9)), 0, 0.6], [flutter(r, 1.2, 9, 260, 700, ahr(0.05, 0.4, 0.7)), 0.1, 0.8]]); },
    echoLock: (r) => mix(1, [[mul(osc(0.85, glide(1750, 380, 0.8, 1.2), 'tri', { vib: 0.012, vr: 11 }), swell(0.68, 0.14, 1.3)), 0, 0.5], [whoosh(r, 0.85, [[0, 2400], [0.8, 500]], 2, swell(0.7, 0.12)), 0, 0.8]]),
    echoLand: (r) => { const out = drive(mix(2, [[thump(1.6, 90, 28, 0.9), 0, 1.2], [wet(r, 1.1, [[0, 5600], [0.1, 2600], [1.1, 200]], ad(0.003, 0.8)), 0, 1.1], [flutter(r, 1, 15, 500, 1100, ahr(0.01, 0.25, 0.7)), 0, 0.5], [whoosh(r, 1.6, [[0, 300], [0.5, 900], [1.6, 300]], 1, ahr(0.1, 0.3, 1.1)), 0.05, 0.4]]), 1.25); for (let i = 0; i < 12; i++) { const f = 340 + r() * 700; add(out, blup(f, f * 1.7, 0.05), 0.12 + r() * 0.8, 0.16); } return out; },
    echoMachine: (r) => mix(2, [[mul(lp(saws(1.9, pts([[0, 41], [1, 82], [1.9, 73]], true), r, 3, 0.01), pts([[0, 200], [1, 1300], [1.9, 400]], true)), t => ahr(0.15, 0.9, 0.8)(t) * (0.6 + 0.4 * Math.sin(TAU * 21 * t))), 0, 1], [modes(0.8, 208, [[1, 1, 0.5], [1.52, 0.6, 0.4], [2.7, 0.4, 0.2]]), 0.95, 0.4], [thump(0.8, 86, 36, 0.3), 0.95, 0.8], [wet(r, 1.5, [[0, 200], [0.8, 1700], [1.5, 260]], swell(0.75, 0.8)), 0, 0.7]]),
    echoAim: (r) => mix(0.95, [[mul(osc(0.9, glide(196, 784, 0.85, 1.4), 'tri'), t => swell(0.8, 0.1)(t) * (0.6 + 0.4 * Math.sin(TAU * (14 + 20 * t) * t))), 0, 0.6], [nib(r, 0.85, 15, 2500), 0, 0.6], [whoosh(r, 0.9, [[0, 500], [0.85, 2600]], 1.6, swell(0.8, 0.1)), 0, 0.5]]),
    echoBeam: (r) => { const d = 2.6, e = ahr(0.06, 1.8, 0.7); return mix(d, [[mul(lp(saws(d, midi(38), r, 4, 0.014), pts([[0, 600], [1.2, 2300], [2.6, 500]], true)), t => e(t) * (0.55 + 0.45 * Math.sin(TAU * 38 * t))), 0, 0.8], [mul(lp(saws(d, midi(45), r, 3, 0.01), pts([[0, 500], [1.2, 1700], [2.6, 400]], true)), e), 0, 0.4], [mutter(r, 2.4, 44, () => 1, 700, 2800), 0, 0.8], [whoosh(r, d, [[0, 500], [1.2, 1600], [2.6, 500]], 1.1, e), 0, 0.6]]); },
    // everything he remembers at once, and it closes
    wordsClose: (r) => { const d = 5, out = mix(d, [[sing(r, d, [38, 44, 50, 51, 57], [[360, 1], [780, 0.5], [2200, 0.1]], swell(2.4, 2.4), 0.26), 0, 1.5], [mutter(r, 4, 90, t => Math.min(1, 0.2 + t / 2.4)), 0, 1.7], [thump(1.6, 72, 32, 1), 2.35, 0.55], [flutter(r, 3.4, 16, 700, 2400, swell(2.2, 1)), 0, 0.5], [whoosh(r, 3.2, [[0, 200], [2.3, 1500], [3.2, 200]], 1, swell(2.3, 0.6)), 0, 0.6]]); return out; },
    heartBeat: () => beat(),
    // ---------- the friends ----------
    // a long way over the water: a stag, a bird, a machine and a dragon, one after another
    friendsAnswer: (r) => {
      const d = 7.4, out = glow(r, d, [38, 50, 57, 62, 66, 69], 4.6, 2.6, 0.13);
      add(out, voice(r, 1.9, pts([[0, 147], [0.35, 294], [1.3, 277], [1.9, 220]], true), ahr(0.12, 0.9, 0.85), { shape: OO, reed: 0.9, breath: 0.5, vib: 0.012 }), 0.15, 0.6); add(out, bell(3.4, midi(74), 2.6), 0.3, 0.24); add(out, bell(3.4, midi(62), 2.8), 0.3, 0.2);
      for (const [at, a, b] of [[1.5, 1175, 1760], [1.86, 1760, 2349], [2.3, 1568, 1760]]) add(out, mul(osc(0.42, glide(a, b, 0.2), 'sine', { vib: 0.02, vr: 14, vd: 0.2 }), ahr(0.02, 0.16, 0.22)), at, 0.32);
      for (const [m, k] of [[50, 1], [57, 0.8], [62, 0.6]]) add(out, mul(lp(saws(1.9, midi(m), r, 3, 0.008), pts([[0, 500], [0.4, 1900], [1.9, 700]], true)), ahr(0.14, 1, 0.7)), 2.75, 0.26 * k);
      add(out, voice(r, 1.7, pts([[0, 440], [0.25, 587], [1.1, 587], [1.7, 740]], true), ahr(0.08, 0.9, 0.7), { shape: OO, reed: 0.3, breath: 0.3, bright: 0.3, vib: 0.018 }), 3.9, 0.55);
      [62, 66, 69, 74, 78, 81].forEach((m, i) => add(out, gold(r, 2.2, m, 1.9), 4.4 + i * 0.09, 0.3)); add(out, sing(r, 3.4, [62, 66, 69, 74], AH, swell(1.4, 1.9), 0.16), 4, 1); return out; },
    // ink that was only ink
    inkBreak: (r, v) => { const d = 2.4, out = mix(d, [[mul(hp(noise(0.14, r), 1900), ad(0.001, 0.09)), 0, 1], [thump(0.9, 116, 40, 0.36), 0, 1], [glassy(1.4, 980, 1), 0, 0.4], [wet(r, 0.8, [[0, 4800], [0.1, 2200], [0.8, 260]], ad(0.003, 0.5)), 0.01, 0.8], [mul(crackle(0.9, r, glide(320, 16, 0.8)), ad(0.003, 0.7)), 0.02, 0.6], [twinkle(r, 2.1, 26, 2200, 7200, 1.2), 0.08, 0.26]]); for (let i = 0; i < 7; i++) add(out, glassy(0.5, 1400 + r() * 2600, 0.3), 0.05 + r() * 0.5, 0.13); [0, 7, 12, 16].forEach((q, i) => add(out, gold(r, 2, 62 + [0, 5, 7][v] + q, 1.6), 0.08 + i * 0.06, 0.42)); return out; },
    wordsOff: (r) => { const d = 3, out = mix(d, [[flutter(r, 0.9, 28, 1000, 3600, ahr(0.05, 0.3, 0.5)), 0, 0.9], [sheet(r, 0.4, 2200), 0.05, 0.6], [glow(r, d, [50, 57, 62, 66, 69], 0.5, 2.4, 0.12), 0, 1], [twinkle(r, 2.4, 30, 2200, 7600, 1.4), 0.1, 0.22]]); [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => add(out, gold(r, 2.4, m, 1.9), 0.12 + i * 0.055, 0.42)); return out; },
    antlerHit: (r) => drive(mix(1.5, [[thump(1, 128, 38, 0.44), 0, 1.2], [wood(0.7, 260, 1.4), 0, 0.7], [wood(0.5, 390, 1), 0.012, 0.4], [mul(bp(noise(0.12, r), 1100, 0.7), ad(0.001, 0.07)), 0, 0.9], [sheet(r, 0.4, 1600), 0.03, 0.4], [gold(r, 1.3, 62, 1.1), 0.02, 0.5], [gold(r, 1.2, 69, 1.1), 0.04, 0.4]]), 1.3),
    // ---------- the Heart ----------
    heartGlow: (r) => mix(3, [[beat(), 0, 0.9], [beat(), 1.0, 0.6], [sing(r, 2.9, [62, 69, 74], AH, swell(0.7, 2.1), 0.2), 0.05, 1], [gold(r, 2.2, 74, 1.8), 0.1, 0.5], [gold(r, 2.1, 81, 1.7), 0.22, 0.4], [twinkle(r, 2.4, 14, 2400, 6400, 1.4), 0.2, 0.14]]),
    heartPull: (r) => { const d = 3.5, T = 2.95, out = mix(d, [[whoosh(r, d, [[0, 180], [T, 1500], [d, 1500]], 1, t => Math.pow(Math.min(1, t / T), 1.8) * (t > T ? Math.max(0, 1 - (t - T) / 0.05) : 1)), 0, 1], [mul(osc(d, pts([[0, 147], [T, 220]], true), 'tri', { vib: 0.012, vr: 6 }), t => Math.min(1, t / T) * (t > T ? Math.max(0, 1 - (t - T) / 0.05) : 1)), 0, 0.4], [sing(r, d, [50, 57], OO, swell(2.7, 0.3), 0.2), 0, 0.9]]); [0.2, 0.95, 1.55, 2.05, 2.45, 2.75].forEach((t, i) => add(out, beat(1 + i * 0.05), t, 0.55 + i * 0.09)); return out; },
    heartBurst: (r) => { const d = 2.4, out = drive(mix(d, [[thump(1.5, 104, 30, 0.8), 0, 1.2], [mul(bp(noise(0.5, r), glide(2600, 500, 0.4), 0.8), ad(0.002, 0.36)), 0, 0.9], [glassy(1.8, 660, 1.3), 0, 0.4], [glow(r, d, [50, 57, 62, 69], 0.06, 2.2, 0.16), 0, 1]]), 1.2); add(out, twinkle(r, 2, 20, 2000, 6600, 1), 0.06, 0.24); return out; },
    // ---------- six friends made of paper ----------
    keepersRise: (r) => mix(2.6, [[sheet(r, 0.45, 1300), 0.05, 0.8], [sheet(r, 0.45, 1500), 0.33, 0.8], [sheet(r, 0.45, 1750), 0.61, 0.8], [nib(r, 1.2, 14, 2200), 0.05, 0.4], [sing(r, 2.5, [50, 57, 62], [[280, 1], [900, 0.3], [2200, 0.08]], swell(1, 1.5), 0.24), 0, 1]]),
    paperHit: (r) => mix(0.55, [[mul(bp(noise(0.1, r), 1300 + r() * 300, 0.8), ad(0.001, 0.06)), 0, 1], [thump(0.24, 190, 78, 0.08), 0, 0.9], [sheet(r, 0.32, 1900), 0.02, 0.6], [bell(0.5, midi(74), 0.35), 0, 0.2]]),
    keeperWake: (r, v) => { const m = [66, 57, 54, 64, 59, 69][v], d = 3.2, out = glow(r, d, [m - 12, m - 5, m], 0.4, 2.6, 0.13); add(out, voice(r, 1.5, pts([[0, midi(m) * 0.94], [0.25, midi(m)], [1.5, midi(m) * 0.97]], true), ahr(0.14, 0.5, 0.8), { shape: AH, reed: 0.5, breath: 0.6, vib: 0.012 }), 0.05, 0.42); [m, m + 7, m + 12, m + 16, m + 19].forEach((q, i) => add(out, gold(r, 2.4, q, 1.9), 0.04 + i * 0.07, 0.42)); add(out, sheet(r, 0.4, 1800), 0, 0.4); add(out, twinkle(r, 2.4, 18, 2300, 7000, 1.4), 0.15, 0.18); return out; },
    // nothing reaches him
    keptBlock: (r) => mix(0.8, [[lp(bell(0.8, midi(50), 0.6), 700), 0, 0.8], [sheet(r, 0.3, 1200), 0, 0.6], [thump(0.24, 150, 80, 0.09), 0, 0.7]]),
    // ---------- the great clock ----------
    greatStart: (r) => { const d = 4.6, out = mix(d, [[mul(bp(crackle(2.2, r, t => 30 + 90 * t, { len: 0.005 }), 420, 1.6), swell(1.6, 0.8)), 0, 0.8], [mul(lp(noise(d, r, 'brown'), 150), swell(1.8, 2.4)), 0, 0.9], [thump(2.2, 66, 29, 1.5), 1.55, 1], [modes(3, midi(38), [[1, 1, 3.2], [2, 0.6, 2.2], [2.4, 0.4, 1.6], [3.01, 0.3, 1.2], [4.2, 0.18, 0.7]]), 1.55, 0.6]]); let t = 0.2, g = 0.34; for (let i = 0; i < 8; i++) { add(out, wood(0.4, i % 2 ? 330 : 392, 0.9), t, 0.5); t += g; g *= 0.94; if (t > 1.5 && t < 1.8) t = 1.9; } return out; },
    greatTock: (r, v) => mix(1.3, [[wood(0.9, v ? 175 : 220, 1.6), 0, 1], [thump(0.7, v ? 88 : 104, 44, 0.24), 0, 0.9], [modes(1.2, v ? 392 : 523, [[1, 1, 0.5], [2.02, 0.3, 0.3]]), 0.004, 0.16], [mul(hp(noise(0.02, r), 2400), ad(0.0005, 0.012)), 0, 0.4]]),
    greatStop: (r) => mix(5, [[wood(0.9, 165, 1.7), 0, 1], [thump(1.6, 78, 28, 1), 0, 1.1], [modes(5, midi(38), [[1, 1, 5], [2, 0.6, 3.4], [2.4, 0.42, 2.4], [3.01, 0.3, 1.8], [4.2, 0.2, 1]]), 0.02, 0.8], [mul(crackle(0.7, r, glide(180, 12, 0.6), { len: 0.004 }), ad(0.004, 0.5)), 0.03, 0.5]]),
    handHit: (r) => mix(0.7, [[wood(0.5, 190, 1.2), 0, 1], [thump(0.5, 124, 48, 0.2), 0, 1], [mul(bp(noise(0.09, r), 900, 0.8), ad(0.001, 0.05)), 0, 0.8]])
  };
}
export const KING_VERSIONS = { bookTurn: 3, bookShut: 1, bookDrop: 1, quillBig: 3, quillFast: 3, quillSlam: 2, quillSwipe: 3, pageTear: 1, pageFly: 3, pageBack: 2, ringWrite: 2, wallWrite: 1, cloakRise: 1, kingBreath: 1, cloakWind: 1, cloakWhirl: 2, kingHurt: 2, kingFall: 1, kingSigh: 1, kingInk: 2, inkCall: 1, echoStag: 1, echoRun: 1, echoBird: 1, echoLock: 1, echoLand: 1, echoMachine: 1, echoAim: 1, echoBeam: 1, wordsClose: 1, heartBeat: 1, friendsAnswer: 1, inkBreak: 3, wordsOff: 1, antlerHit: 1, heartGlow: 1, heartPull: 1, heartBurst: 1, keepersRise: 1, paperHit: 3, keeperWake: 6, keptBlock: 1, greatStart: 1, greatTock: 2, greatStop: 1, handHit: 1, kingLine: 14, keeperLine: 6 };
