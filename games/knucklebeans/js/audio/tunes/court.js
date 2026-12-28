// The band of THE DROWNED COURT: glass harp, slow bells, a harpsichord under water, notes from very deep down; the bosses with concertina, conch horns and a ship's deck to stamp on.
// The theme of the map sinks: a little wave, then down a step, and again (5 6 5 3 / 4 5 4 2 / 3 4 3 1), mostly over a bass that goes down with it.
// For the Empress it turns around and rises (1 7 1 3 / 2 1 2 4 / 3 2 3 5); in her last form (C) she gives everything back, and it sinks again.
import { sec } from '../music.js';

const T = Math.PI * 2, L = 1.52, ph = f => (Math.round(f * 1.8 - .5) + .5) / 1.8;   // a held note is this long; ph: the nearest pitch that goes through the loop without a dip
const bars = s => sec('', s).lead;
/** a held tone made of overtones: sum(phase, seconds) */
const blow = (S, f, a, vib, rate, scoop, sum) => { let p = 0; S.span(0, L, { a, hold: L }, (i, s) => { p += f * (1 + vib * Math.min(1, s * 3) * Math.sin(T * rate * s) - scoop * Math.exp(-s * 24)) / 32000; return sum(T * p, s); }); };
/** under water: the pitch of the finished sound sways a little and the top is gone */
const drown = (S, depth, top) => { S.lp(top); const n = S.n, d = S.d, o = new Float32Array(d.length); for (let i = 0; i < n; i++) { const x = Math.max(0, i - depth * (1 - Math.cos(i / 32000 * T * 5.2))), k = x | 0; o[i] = d[k] + ((d[k + 1] || 0) - d[k]) * (x - k); } S.d = o; };

export const INST = {
  co_glass: [1.5, .5, .26, (S, f) => { const F = ph(f); blow(S, F, .09, .0015, 40 / 9, .004, (w, s) => (1 + .14 * Math.sin(T * 50 / 9 * s)) * Math.sin(w) + .12 * Math.sin(2 * w) + .08 * Math.sin(3 * w) + .03 * Math.sin(5 * w)); S.noise({ dur: L, f: F * 2, q: 9, vol: .1, a: .1, hold: L }); }, true],
  co_harpsi: [1.1, .16, .34, (S, f) => { S.pluck({ f, dur: 1.1, bright: .95 }); S.pluck({ f: f * 2, dur: .7, vol: .4, bright: .9 }); S.tone({ dur: .5, f, wave: 'saw', lp: f * 6, lpTo: f * 2, vol: .3, a: .002, curve: 3 }); S.click(0, .25, 2600); drown(S, 9, 3600); }],
  co_bell: [1.7, 1, .3, (S, f) => { S.span(0, 1.7, { a: .003, curve: 1.4 }, (i, s) => { const w = T * f * s; return .45 * Math.exp(-s * .8) * Math.sin(w / 2) + Math.exp(-s * 1.4) * Math.sin(w) + .5 * Math.exp(-s * 3) * Math.sin(2 * w) + .25 * Math.exp(-s * 5) * Math.sin(3.01 * w) + (f < 2000 ? .14 * Math.exp(-s * 9) * Math.sin(4.18 * w) : 0); }); S.click(0, .12, 1500); }],
  co_deep: [1.5, .25, .46, (S, f) => { const F = ph(f); blow(S, F, .03, 0, 1, -.05, (w, s) => Math.sin(w) + (.6 + .3 * Math.exp(-s * 6)) * Math.sin(2 * w) + (.34 + .4 * Math.exp(-s * 9)) * Math.sin(3 * w) + .16 * Math.sin(4 * w)); }, true],
  co_tide: [1.5, .8, .16, (S, f) => { const F = ph(f); blow(S, F, .3, 0, 1, 0, (w, s) => { const b = 1 + .3 * Math.sin(T * 10 / 9 * s); return Math.sin(w) + .4 * b * Math.sin(2 * w) + .24 * b * Math.sin(3 * w) + .12 * b * b * Math.sin(5 * w); }); S.tone({ dur: L, f: ph(f * 1.006), wave: 'tri', vol: .5, a: .3, hold: L }); }, true],
  co_squeeze: [1.5, .07, .24, (S, f) => { for (const [w, m, v] of [['saw', 1, .5], ['square', 1.0045, .35], ['sine', .5, .15]]) S.tone({ dur: L, f: ph(f * m), wave: w, vol: v, a: .03, hold: L, lp: f * 5 + 500 }); }, true],
  co_pump: [1.5, .06, .115, (S, f) => { for (const [w, m, v] of [['square', 1, .55], ['saw', 1.005, .35]]) S.tone({ dur: L, f: ph(f * m), wave: w, vol: v, a: .012, hold: L, lp: f * 4 }); }, true],
  co_conch: [1.5, .12, .3, (S, f) => { const F = ph(f); blow(S, F, .045, .004, 40 / 9, .06, (w, s) => { const b = 1 - .6 * Math.exp(-s * 12); return Math.sin(w) + .7 * b * Math.sin(2 * w) + .45 * b * Math.sin(3 * w) + .3 * b * b * Math.sin(4 * w) + .16 * b * b * Math.sin(5 * w) + .08 * b * b * Math.sin(6 * w); }); S.noise({ dur: L, f: F * 2.5, q: 1.2, vol: .1, a: .03, hold: L }); }, true],
  co_gamba: [1.5, .13, .28, (S, f) => { const F = ph(f); S.voice({ dur: L, path: [[0, F * .985], [.05, F], [1, F]], form: [[f * 1.5 + 120, 1.6, 1], [f * 3 + 400, 2.4, .8]], rough: 0, breath: .05, a: .045, hold: L }); }, true],
};
// A drop · B bubbles · D E timpani low, high · F G stamp and slap on deck · H shells · I sand · J ship's bell · K a plank that creaks · L wave · M parade drum
export const DRUMS = {
  A: [.26, S => { S.tone({ f: 520, to: 1500, dur: .07, a: .003, curve: 1.5 }); S.echo(.11, .3, 2); }],
  B: [.24, S => { for (let k = 0; k < 6; k++) S.tone({ t: k * .045 + S.rand(0, .02), f: 380 + k * 90, to: 900 + k * 160, dur: .05, vol: .5 + S.rand(0, .5), a: .003, curve: 1.6 }); }],
  D: [.72, S => { S.thump({ f: 104, to: 62, dur: .48, drive: 1.7, curve: 2.2 }); S.tone({ f: 124, dur: .36, vol: .35, a: .003 }); S.noise({ dur: .07, type: 'lp', f: 600, vol: .5 }); }],
  E: [.55, S => { S.thump({ f: 164, to: 104, dur: .36, drive: 1.4, curve: 2.6 }); S.noise({ dur: .05, type: 'lp', f: 900, vol: .4 }); }],
  F: [.7, S => { S.thump({ f: 150, to: 58, dur: .24, drive: 2.2 }); S.knock(0, 230, .7); S.noise({ dur: .08, type: 'lp', f: 500, vol: .6 }); }],
  G: [.4, S => { for (const t of [0, .012]) S.noise({ t, dur: .09, f: 1250, q: .9 }); S.knock(0, 420, .5); }],
  H: [.18, S => { S.noise({ dur: .1, type: 'hp', f: 5200, vol: .8, a: .004, curve: 2.4 }); S.partials({ f: 2600, dur: .08, vol: .3, list: [[1, 1], [1.41, .8], [1.93, .5]] }); }],
  I: [.13, S => S.noise({ dur: .11, f: 4300, q: .8, a: .035, curve: 1.8 })],
  J: [.2, S => { S.partials({ f: 1174, dur: .8, list: [[1, 1], [2.01, .5, .6], [2.98, .35, .4], [4.2, .2, .25]] }); }],
  K: [.2, S => { S.voice({ dur: .5, path: [[0, 95], [.4, 150], [1, 118]], form: [[720, 6, 1], [1500, 7, .6]], rough: .7, rate: 19, breath: .05, a: .1, hold: .15 }); }],
  L: [.24, S => { S.noise({ dur: 1.5, type: 'lp', f: 500, to: 3200, q: .7, a: .55, curve: 1.8 }); S.grains({ t: .4, dur: .8, n: 8, lo: 900, hi: 2200, kind: 'glass', vol: .12 }); }],
  M: [.42, S => { S.noise({ dur: .13, f: 2600, q: .6, vol: 1 }); S.noise({ dur: .16, type: 'hp', f: 5000, vol: .35 }); S.thump({ f: 240, to: 180, dur: .07, vol: .7 }); }],
};

export const TRACKS = {
  // Coral Gardens: a gavotte in the sun, the bass goes down the garden stairs
  court1: {
    bpm: 104, gain: 1.09, key: -2, ins: { bass: 'co_deep', pad: 'co_tide', riff: 'co_harpsi', lead: 'co_glass', alt: 'co_harpsi' }, crash: 'L', turn: { E: '........x...x.x.', B: '............x...' },
    riff: '0 . 2 . 1 . 2 . 0 . 2 . 1 . 3 .', bass: 'R - - . . . R . R - - . . . O .',
    beat: { D: 'x...............', E: '........x.....o.', H: '....x..o....x..o', A: '..........x.....' }, soft: { I: '..x...x...x...x.' },
    A: sec('Bb F7/A Gm Dm/F Eb Bb/D C7 F', 'F5 G5 F5 - D5 - Bb4 - | Eb5 F5 Eb5 - C5 - A4 - | D5 Eb5 D5 - Bb4 - G4 - | F4 - A4 - D5 - - . | Eb5 F5 Eb5 - G5 - Bb5 - | F5 - - D5 Bb4 - D5 - | E5 F5 E5 - G5 - Bb5 - | A5 - F5 - C5 - - .'),
    B: sec('Gm D7/F# F C/E Eb Bb/D Cm7 F7', 'Bb5 - - A5 G5 - D5 - | A5 - - G5 F#5 - D5 - | A5 - - G5 F5 - C5 - | G5 - - F5 E5 - C5 - | G5 - Bb5 - Eb6 - - D6 | F5 - Bb5 - D6 - - C6 | C6 - Bb5 - G5 - Eb5 - | F5 - A5 - C6 - - .', { ins: { lead: 'co_glass', alt: 'co_glass' }, riff: '0 . 1 2 3 . 2 1 0 . 1 2 3 . 2 1', bass: 'R - - - - - - - R - - - - - . .', beat: { D: 'x.......o.......', H: '....o.......o...', A: '......x.......x.' } }),
    C: sec('Bb Eb F Bb Gm Eb C7 F7', 'D5 . F5 . Bb5 . F5 . | G5 . Bb5 . G5 . Eb5 . | F5 . A5 . C6 . A5 . | Bb5 . F5 . D5 - - . | D5 Eb5 D5 . G5 . Bb5 . | Bb5 . G5 . Eb5 . G5 . | E5 F5 E5 . G5 . C6 . | A5 - - G5 F5 - Eb5 -', { riff: '. . 2 . . . 1 . . . 2 . . . 3 .', bass: 'R - . . F - . . R - . . F - . .', beat: { D: 'x.......x.......', E: '....x.......x...', H: 'x.o.x.o.x.o.x.o.', A: '......x...x.....' } }),
    form: 'ABAC',
  },
  // Kelp Cathedral: slow bells and a passacaglia, the bass sinks by half steps; B is the window
  court2: {
    bpm: 80, gain: 0.99, key: -5, ins: { bass: 'co_deep', pad: 'co_tide', riff: 'co_bell', lead: 'co_glass', alt: 'co_gamba' }, crash: 'L', turn: { E: '............x.x.' },
    riff: '0 . . . . . 2 . 1 . . . . . . .', bass: 'R - - - - - - - - - - - F - - .',
    beat: { D: 'x.........o.....', E: '..............o.', H: '....o.......o...', A: '......x......x..' }, soft: { I: 'x.......x.......', A: '...........x....' },
    A: sec('Em B/D# D A/C# C G/B Am B', 'B4 - - - - - - C5 B4 - - - G4 - - - | F#5 - - - D#5 - B4 - | A4 - - - - - - B4 A4 - - - F#4 - - - | E5 - - - C#5 - A4 - | G5 - - - - - - A5 G5 - - - E5 - - - | D5 - - - B4 - G4 - | C5 - - - - - - D5 C5 - - - A4 - - - | B4 - - - D#5 - F#5 -'),
    B: sec('C D Em Em C D G B7', 'E5 - - - G5 - C6 - | A5 - - - - - - G5 F#5 - - - D5 - - - | G5 - - - B5 - - - | E5 - - - - - . . | E5 - - - G5 - C6 - | D6 - - C6 A5 - F#5 - | B5 - - - G5 - D5 - | F#5 - - - D#5 - A4 -', { riff: '0 . . . 2 . . . 3 . . . 2 . . .', bass: 'R - - - - - - - F - - - - - - .', beat: { D: 'x.......x.......', E: '......o.......o.', H: '....x.......x...', B: '..........x.....' },
      duo: bars('G4 - - - E5 - G5 - | F#5 - - - A4 - - - | B4 - - - E5 - - - | G4 - - - - - . . | C5 - - - E5 - G5 - | F#5 - - - D5 - A4 - | D5 - - - B4 - - - | A4 - - - F#4 - - -') }),
    form: 'ABA',
  },
  // The Wreckyard: a shanty that nobody sings any more, planks creak in the dark
  court3: {
    bpm: 76, gain: 1.17, beats: 2, key: 0, ins: { bass: 'co_deep', pad: 'co_tide', riff: 'co_harpsi', lead: 'co_squeeze', alt: 'co_glass' }, crash: 'L', turn: { F: '......x.x.x.', B: '........x...' },
    riff: '0 . . 2 . 1 3 . . 2 . 1', bass: 'R - - - - . F - - - . .',
    beat: { F: 'x...........', G: '......x.....', H: 'o...o.x...o.', E: '..........o.' }, soft: { I: 'x...x.x...x.', K: '........o...' },
    A: sec('Am G Am Em F C/E Dm E', 'E5 F5 E5 C5 - A4 | D5 E5 D5 B4 - G4 | C5 D5 C5 A4 - C5 | B4 - - E4 - - | A4 - C5 F5 - E5 | G5 - E5 C5 - D5 | F5 - D5 A4 - D5 | E5 - - - - .'),
    B: sec('F C G Am F C E7 Am', 'C6 - A5 F5 - A5 | G5 - - E5 - C5 | D5 - G5 B5 - A5 | A5 - - E5 - . | C6 - C6 A5 - F5 | G5 - E5 C5 - E5 | D5 - B4 G#4 - B4 | A4 - - - - .', { riff: '0 . 2 3 . 2 0 . 2 3 . 2', beat: { F: 'x.....x.....', G: '......x.....', H: 'x...o.x...o.', E: '....o.......' },
      duo: bars('A5 - F5 C5 - F5 | E5 - - C5 - G4 | B4 - D5 G5 - F5 | E5 - - C5 - . | A5 - A5 F5 - C5 | E5 - C5 G4 - C5 | B4 - G#4 E4 - G#4 | E4 - - - - .') }),
    C: sec('Dm Am E Am Dm Am B7 E', 'F5 G5 F5 D5 - - | E5 - - C5 - - | B4 C5 B4 G#4 - - | A4 - - - - . | A5 Bb5 A5 F5 - - | E5 F5 E5 C5 - - | D#5 E5 D#5 B4 - - | E5 - - G#5 - B5', { riff: '. . . . . . 4 . . 3 . .', beat: { F: 'x...........', H: '......o.....', K: '....x.......', A: '..........x.' } }),
    form: 'AABACB',
  },
  // The Abyss Throne: a sarabande in an empty ballroom, lit by things that live there
  court4: {
    bpm: 70, gain: 1.39, beats: 3, key: 4, ins: { bass: 'co_deep', pad: 'co_tide', riff: 'co_harpsi', lead: 'co_glass', alt: 'co_glass' }, crash: 'L', turn: { D: '........x.x.', E: '..........xx' },
    riff: '0 . 1 2 3 . 2 . 1 . 2 .', bass: 'R - - - - - - - - - F .',
    beat: { D: 'x...o.......', E: '....x.....o.', H: '....x...o...', J: 'o...........' }, soft: { I: '....x.......', A: '..........o.' },
    A: sec('C#m G#7/C B F#/A# A E/G# F#m G#7', 'G#5 - - A5 G#5 - - - - - E5 - | F#5 - - G#5 F#5 - - - - - D#5 - | D#5 - - E5 D#5 - - - - - B4 - | C#5 - F#5 - - A#5 | C#6 - - - - - - B5 A5 - - - | B5 - - - - - - A5 G#5 - - - | A5 - - - - - - G#5 F#5 - - - | G#5 - - - - .'),
    B: sec('A E B C#m A E F#m G#', 'E5 - C#5 - - E5 | G#5 - B5 - - G#5 | F#5 - D#5 - - F#5 | E5 - G#5 - - - | A5 - C#6 - - E6 | B5 - G#5 - - B5 | A5 - F#5 - - C#5 | D#5 - C5 - - -', { ins: { lead: 'co_gamba', alt: 'co_gamba' }, riff: '0 . 2 . 4 . 3 . 2 . 3 .', beat: { D: 'x...........', E: '....o.......', H: '....o...o...', B: '......x.....' } }),
    C: sec('C#m D C#m D F#m C#m G#7 C#m', 'E6 - - D#6 C#6 - | D6 - - C#6 A5 - | G#5 - - - - - - A5 G#5 - - - | A5 - - F#5 D5 - | F#5 - A5 - C#6 - | E6 - - C#6 G#5 - | F#5 - D#5 - C5 - | C#5 - - - - .', { ins: { riff: 'co_bell' }, riff: '0 . . . . . 2 . . . . .', bass: 'R - - - - - - - - - - .', beat: { D: 'x.......o...', J: '....o.......', A: '......x...x.' } }),
    form: 'ABAC',
  },
  // Sir Pinchalot: a hornpipe on deck; B is the knight without his shell, on tiptoe; C the treasure chest
  court_boss1: {
    bpm: 148, gain: 1.18, key: -5, ins: { bass: 'co_deep', pad: 'co_pump', riff: 'co_harpsi', lead: 'co_squeeze', alt: 'co_harpsi' }, crash: 'L', pad: '. . . x - . . . . x - .', turn: { E: '......x.xxxx', J: 'x...........' },
    riff: '0 . 2 3 . 2 1 . 2 3 . 2', bass: 'R - . . . . F - . . . R',
    beat: { F: 'x.....x..x..', G: '...x.....x..', H: 'x.xx.xx.xx.x', E: '..........o.' }, soft: { F: 'x.....x.....', I: '..x..x..x..x' },
    A: sec('G G C G Em A7 D D7', 'D5 - E5 D5 - B4 G4 - B4 D5 - B4 | G5 - F#5 G5 - D5 B4 - D5 G5 - - | C5 - D5 C5 - G4 E4 - G4 C5 - E5 | D5 - C5 B4 - A4 G4 - - . . D5 | E5 - F#5 E5 - B4 G4 - B4 E5 - G5 | C#5 - D5 C#5 - A4 E5 - C#5 A5 - G5 | F#5 - G5 F#5 - D5 A4 - D5 F#5 - A5 | D5 - C5 A4 - F#4 D5 - - . . .'),
    B: sec('Em B7 Em B7 C G A7 D7', 'E5 . E5 G5 . E5 B5 . A#5 B5 . . | D#5 . D#5 F#5 . D#5 A5 . G#5 A5 . . | G5 . F#5 G5 . E5 B5 . A5 G5 . E5 | F#5 . E5 D#5 . C#5 B4 - - . . . | E5 . E5 G5 . E5 C6 . B5 C6 . . | D5 . D5 G5 . D5 B5 . A5 B5 . . | C#5 . C#5 E5 . C#5 A5 . G5 E5 . C#5 | D5 - F#5 A5 - F#5 C6 - A5 F#5 - D5', { riff: '. . 2 . . 3 . . 2 . . 1', bass: 'R . . F . . R . . F . .', beat: { F: 'x.....x.....', G: '...o.....o..', H: '..x..x..x..x', K: '.........o..' } }),
    C: sec('G D Em Bm C G Am7 D7', 'G5 B5 D6 B5 G5 D5 G5 - - B5 - - | F#5 A5 D6 A5 F#5 D5 F#5 - - A5 - - | E5 G5 B5 G5 E5 B4 E5 - - G5 - - | D5 F#5 B5 F#5 D5 B4 D5 - - F#5 - - | C5 E5 G5 C6 G5 E5 C6 - - G5 - - | B4 D5 G5 B5 G5 D5 B5 - - G5 - - | A5 - G5 E5 - C5 A4 - C5 E5 - G5 | F#5 - - A5 - - D6 - - . . .', { beat: { F: 'x.....x..x..', G: '...x.....x..', H: 'xoxxoxxoxxox', J: '......x.....' } }),
    form: 'ABAC',
  },
  // Puffmajor Boom: a parade for himself; in B he takes a deep breath, half step by half step, until it goes pop
  court_boss2: {
    bpm: 132, gain: 1.14, key: 5, ins: { bass: 'co_deep', pad: 'co_pump', riff: 'co_harpsi', lead: 'co_conch', alt: 'co_squeeze' }, crash: 'C', pad: '. . x . . . x . . . x . . . x .', turn: { M: 'x..xx.xxx.xxxxxx', D: 'x...x...x...x...' },
    riff: '0 . . 2 3 . 2 . 0 . . 2 4 . 3 .', bass: 'R - . . F - . . R - . . F - O .',
    beat: { D: 'x.......x.....x.', M: '....x..oo...x.oo', F: 'x...x...x...x...', H: 'x...x...x...x...', E: '..........x.....' }, soft: { M: '....o.......o...', D: 'x.......x.......', H: '..o...o...o...o.' },
    A: sec('F F Bb F C7 F G7 C7', 'C5 - - C5 F5 - A5 - | C6 D6 C6 - A5 - F5 - | Bb5 C6 Bb5 - F5 - D5 - | F5 G5 F5 - C5 - - . | G5 - - G5 Bb5 - G5 - | A5 Bb5 A5 - F5 - C5 - | B4 - D5 - F5 - G5 - | C6 - G5 - E5 - C5 -'),
    B: sec('F F#dim7 Gm G#dim7 Am Bb C7 C7', 'A4 - C5 - F5 - - . | A4 - C5 - F#5 - - . | Bb4 - D5 - G5 - - . | B4 - D5 - G#5 - - . | C5 - E5 - A5 - - . | D5 - F5 - Bb5 - - . | E5 - G5 - Bb5 - C6 - | E6 . . . C5 . . .', { ins: { lead: 'co_conch', alt: 'co_conch' }, riff: '0 1 2 0 1 2 0 1 2 0 1 2 0 1 2 3', bass: 'R . R . R . R . R . R . R . R .', beat: { D: 'x.......x.......', M: 'ooooooooxoxoxoxo', E: '....x.......x...', B: '........x.......' }, turn: { C: 'x...............', B: 'x.....x.....x...' } }),
    C: sec('Bb F Bb F Gm C7 F C7', 'D5 D5 F5 - Bb5 - F5 - | C5 C5 F5 - A5 - F5 - | D5 D5 F5 - Bb5 - D6 - | C6 - A5 - F5 - - . | D6 D6 Bb5 - G5 - Bb5 - | C6 C6 Bb5 - G5 - E5 - | F5 - A5 - C6 - A5 - | G5 - E5 - C5 - - .', { beat: { F: 'x.......x.......', G: '....x.......x...', M: 'x.oxx.x.x.oxx.xx', H: 'x.x.x.x.x.x.x.x.' } }),
    form: 'ABAC',
  },
  // Old Gloom: five beats, so nobody knows where he comes from; the bell is his lamp; C is the lullaby he sings to his lunch
  court_boss3: {
    bpm: 164, gain: 0.93, beats: 5, key: 6, ins: { bass: 'co_deep', pad: 'co_tide', riff: 'co_bell', lead: 'co_gamba', alt: 'co_gamba' }, crash: 'L', turn: { D: 'x...........x...x...', E: '......x...x...x...xx' },
    riff: '. . 4 . . . . 3 . .', bass: 'R - . R . F - . O .',
    beat: { F: 'x.....x.....x.......', G: '........x.......x...', H: 'x.o.x.o.x.o.x.o.x.o.', E: '..................o.', D: 'x...................' }, soft: { D: 'x...........o.......', I: '..x...x...x...x...x.' },
    A: sec('Ebm Ebm B B Abm Ebm F7 Bb7', 'Bb4 - - B4 Bb4 - F#4 - Eb4 - | Eb5 - - D5 Eb5 - Bb4 - - . | B4 - - C#5 B4 - F#4 - D#4 - | F#5 - - E5 D#5 - B4 - - . | Eb5 - - F5 Eb5 - B4 - Ab4 - | Bb4 - Eb5 - F#5 - Bb5 - - . | A4 - C5 - Eb5 - F5 - - . | D5 - F5 - Ab5 - F5 - D5 -'),
    B: sec('Ebm Bb/D Db Ab/C B Bb7 B Bb7', 'Eb5 . Eb5 F#5 . Eb5 Bb5 . F#5 . | D5 . D5 F5 . D5 Bb5 . F5 . | Db5 . Db5 F5 . Db5 Ab5 . F5 . | C5 . C5 Eb5 . C5 Ab5 . Eb5 . | D#5 . D#5 F#5 . D#5 B5 . F#5 . | D5 . D5 F5 . D5 Ab5 . F5 . | B4 . D#5 . F#5 . B5 . D#6 . | D6 - - - Bb5 - F5 - D5 -', { riff: '. . 4 . . 3 . . 4 .', bass: 'R . R R . R F . F .', beat: { F: 'x...x.x.x...x.x.x...', G: '....x.......x.......', H: 'x.x.x.x.x.x.x.x.x.x.', M: '................xxxx' } }),
    C: sec('F# C#7 F# D#m B F# F7 Bb7', 'C#5 - - D#5 C#5 - A#4 - - . | B4 - - C#5 B4 - G#4 - - . | A#4 - - B4 A#4 - F#4 - - . | D#5 - - - F#5 - A#5 - - . | B5 - - A#5 F#5 - D#5 - - . | C#6 - - D#6 C#6 - A#5 - - . | C6 - - A5 F5 - Eb5 - - . | D5 - - - - - Ab5 - F5 -', { ins: { lead: 'co_conch', alt: 'co_conch' }, riff: '0 . . . 2 . 1 . . .', bass: 'R - - - . . F - - .', beat: { D: 'x...........x.......', H: '....o.......o...o...', A: '........x.......x...', B: '..............x.....' } }),
    form: 'ABAC',
  },
  // Empress Octavia, Audience: an overture with a stiff neck; the theme rises, she does not
  court_king1: {
    bpm: 74, gain: 1.18, key: 3, ins: { bass: 'co_deep', pad: 'co_tide', riff: 'co_harpsi', lead: 'co_gamba', alt: 'co_gamba' }, crash: 'L', turn: { D: '........x..xx.xx', J: '............x...' },
    riff: '0 . . 2 3 . . 2 1 . . 2 4 . 3 2', bass: 'R - - - - - - R F - - - - - . O',
    beat: { D: 'x......xx.......', E: '...........xx...', M: '....x.......x..o', H: '....x.......x...', J: 'o...............' }, soft: { D: 'x...............', I: '....x.......x...' },
    A: sec('Cm G7/B Cm Fm Eb Bb/D Cm G7', 'C5 - - B4 C5 - - - Eb5 - - - - - . D5 | D5 - - C5 D5 - - - F5 - - - - - . Eb5 | Eb5 - - D5 Eb5 - - - G5 - - - - - . F5 | F5 - - G5 Ab5 - - - C6 - - - Ab5 - - - | Bb5 - - - G5 - - F5 Eb5 - - - G5 - - - | F5 - - - D5 - - Eb5 F5 - - - Bb5 - - - | Eb5 - - - C5 - - - G5 - - F5 Eb5 - - - | D5 - - - B4 - - - G5 - - - F5 - - -'),
    B: sec('Ab Eb Fm Cm Ab Eb D7 G7', 'C5 - Eb5 - Ab5 - - G5 | G5 - - F5 Eb5 - Bb4 - | Ab4 - C5 - F5 - - Eb5 | Eb5 - - D5 C5 - G4 - | C5 - Eb5 - Ab5 - C6 - | Bb5 - - - - - - Ab5 G5 - - - Eb5 - - - | F#5 - A5 - C6 - A5 - | B5 - - - G5 - F5 -', { ins: { lead: 'co_conch', alt: 'co_conch' }, riff: '0 2 3 4 3 2 3 2 0 2 3 4 5 4 3 2', beat: { D: 'x.........x.....', E: '......x.......x.', M: '............o.oo', H: '..x...x...x...x.', A: '....x...........' },
      duo: bars('Ab4 - C5 - Eb5 - C5 - | Eb5 - - D5 Bb4 - G4 - | F4 - Ab4 - C5 - Ab4 - | C5 - - B4 G4 - Eb4 - | Ab4 - C5 - Eb5 - Ab5 - | G5 - - F5 Eb5 - Bb4 - | D5 - F#5 - A5 - F#5 - | G5 - - - D5 - B4 -') }),
    form: 'ABA',
  },
  // Empress Octavia, the Ball: a grand waltz; in C somebody is asked for a dance
  court_king2: {
    bpm: 176, gain: 1.47, beats: 3, key: 5, ins: { bass: 'co_deep', pad: 'co_harpsi', riff: 'co_glass', lead: 'co_gamba', alt: 'co_conch' }, crash: 'C', pad: '. x x', turn: { E: '....x.x.x.xx', M: 'x...x...xxxx' },
    riff: '. . . . 2 . . . 3 . . .', bass: 'R - . . . .',
    beat: { D: 'x...........', M: '....x...x..o', H: 'x...x...x...', E: '..........o.' }, soft: { D: 'x...........', G: '....o...o...', I: '....x...x...' },
    A: sec('Dm A7/C# Dm Dm Gm Dm E7 A7', 'D5 C#5 D5 - F5 - | E5 D5 E5 - G5 - | F5 E5 F5 - A5 - | D6 - - - A5 - | Bb5 - - A5 G5 - | A5 - - F5 D5 - | G#5 - - E5 B4 - | C#5 - E5 - A5 -'),
    B: sec('Bb F/A Gm Dm/F Eb Dm A7 Dm', 'D6 - - C6 Bb5 - | C6 - - Bb5 A5 - | Bb5 - - A5 G5 - | A5 - - - F5 - | G5 - - F5 Eb5 - | F5 - - E5 D5 - | C#5 - E5 - G5 - | F5 - D5 - - .', { ins: { lead: 'co_gamba', alt: 'co_gamba' }, riff: '0 . 2 . 3 . 4 . 3 . 2 .', beat: { D: 'x...........', M: '....x...x...', H: 'x.x.x.x.x.x.', E: '......o.....' } }),
    C: sec('D A7/C# Bm F#m/A G D/F# Em7 A7', 'F#5 - A5 - D6 - | E6 - - D6 C#6 - | D6 - - C#6 B5 - | C#6 - - B5 A5 - | B5 - - A5 G5 - | A5 - - G5 F#5 - | G5 - B5 - D6 - | C#6 - - - A5 -', { riff: '0 . 2 . 3 . 4 . 3 . 2 .', beat: { D: 'x...........', G: '....x...x...', H: 'x.o.x.o.x.o.', J: 'o...........' },
      duo: bars('D5 - F#5 - A5 - | C#5 - - E5 A5 - | B4 - - D5 F#5 - | A4 - - C#5 F#5 - | G4 - - B4 D5 - | F#4 - - A4 D5 - | E5 - G5 - B5 - | A5 - - - E5 -') }),
    form: 'AABACB',
  },
  // Empress Octavia, High Tide: water from every side; at the end (C) the theme sinks again
  court_king3: {
    bpm: 168, gain: 1.3, key: -3, ins: { bass: 'co_deep', pad: 'co_tide', riff: 'co_harpsi', lead: 'co_conch', alt: 'co_gamba' }, crash: 'C', turn: { E: '........x.x.xxxx' },
    riff: '0 1 2 3 4 5 4 3 2 1 0 1 2 3 2 1', bass: 'R . R R . R R . F . F F . F O .',
    beat: { D: 'x..x....x..x....', M: '....x.......x..o', F: 'x...x...x...x...', H: 'x.x.x.x.x.x.x.x.' }, soft: { D: 'x.......x.......', I: '..x...x...x...x.' },
    A: sec('F#m C#7 A D Bm F#m G C#7', 'F#5 F5 F#5 - A5 - C#6 - | G#5 F#5 G#5 - B5 - C#6 - | A5 G#5 A5 - C#6 - E6 - | F#6 - - E6 D6 - A5 - | D6 C#6 D6 - B5 - F#5 - | C#6 B5 C#6 - A5 - F#5 - | B5 A5 B5 - G5 - D5 - | C#5 - F5 - G#5 - B5 -'),
    B: sec('D E F#m F#m D E C#7 C#7', 'A5 - - - F#5 - D5 - | B5 - - - G#5 - E5 - | C#6 - - - A5 - F#5 - | A5 - C#6 - F#6 - - . | F#6 - - E6 D6 - A5 - | E6 - - D6 B5 - G#5 - | C#6 - - B5 G#5 - F5 - | G#5 - B5 - C#6 - - .', { bass: 'R - - - R - - - F - - - F - - -', beat: { D: 'x.......x.......', M: '....x.......x...', H: 'xoxoxoxoxoxoxoxo', L: 'x...............', E: '......x.......x.' } }),
    C: sec('F#m E D C#7 F#m E D C#7', 'C#6 D6 C#6 - A5 - F#5 - | B5 C#6 B5 - G#5 - E5 - | A5 B5 A5 - F#5 - D5 - | G#5 A5 G#5 - F5 - C#5 - | F#5 - A5 - C#6 - F#6 - | E6 - B5 - G#5 - B5 - | D6 - A5 - F#5 - A5 - | C#6 - - - G#5 - F5 -', { riff: '4 3 2 1 3 2 1 0 4 3 2 1 3 2 1 0' }),
    form: 'AABAC',
  },
};
