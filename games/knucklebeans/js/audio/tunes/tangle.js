// The band of TANGLEWILD: wooden flutes, kalimba, harp, hand drums and a choir like wind; the bosses with stomping drums and a growling reed.
// The theme of the map is the crooked seed: up the chord, and then a bend (1 3 5 #4 5). It grows from region to region, Big Croak has the blues with it,
// Mother Thorn turns it around (5 #4 5 3 1), and in her last form it is there once more the way it was, small and in major: her heart.
import { sec } from '../music.js';

const T = Math.PI * 2, L = 1.52, ph = f => (Math.round(f * 1.8 - .5) + .5) / 1.8;   // a held note is this long; ph: the nearest pitch that goes through the loop without a dip
const bars = s => sec('', s).lead;
/** a held tone made of overtones: sum(phase, seconds) */
const blow = (S, f, a, vib, rate, scoop, sum) => { let p = 0; S.span(0, L, { a, hold: L }, (i, s) => { p += f * (1 + vib * Math.min(1, s * 3) * Math.sin(T * rate * s) - scoop * Math.exp(-s * 24)) / 32000; return sum(T * p, s); }); };

export const INST = {
  ta_flute: [1.5, .14, .33, (S, f) => { const F = ph(f); blow(S, F, .035, .0055, 50 / 9, .03, (w, s) => Math.sin(w) + .2 * Math.sin(2 * w) + (.1 + .4 * Math.exp(-s * 25)) * Math.sin(3 * w)); S.noise({ dur: L, f: F, q: 7, vol: .45, a: .03, hold: L }); S.noise({ dur: .08, f: F * 3, q: 1.2, vol: .4, a: .004 }); }, true],
  ta_ocarina: [1.5, .12, .3, (S, f) => { const F = ph(f); blow(S, F, .03, .007, 40 / 9, .07, w => Math.sin(w) + .07 * Math.sin(2 * w) + .13 * Math.sin(3 * w)); S.noise({ dur: L, f: F, q: 12, vol: .35, a: .06, hold: L }); }, true],
  ta_horn: [1.5, .18, .3, (S, f) => { const F = ph(f); blow(S, F, .06, .004, 40 / 9, .02, (w, s) => { const b = 1 - .5 * Math.exp(-s * 9); return Math.sin(w) + .55 * b * Math.sin(2 * w) + .34 * b * Math.sin(3 * w) + .18 * b * b * Math.sin(4 * w) + .08 * b * b * Math.sin(5 * w); }); S.noise({ dur: .06, f: F * 2, q: 1, vol: .25, a: .005 }); }, true],
  ta_growl: [1.5, .08, .3, (S, f) => { const F = ph(f); S.voice({ dur: L, wave: 'square', path: [[0, F * .94], [.03, F], [1, F]], form: [[430, 2.5, 1], [1050, 4, .7], [2300, 5, .3]], rough: .32, rate: 80 / 3, breath: .08, a: .02, hold: L }); }, true],
  ta_kalimba: [1.3, .5, .42, (S, f) => { S.partials({ f, dur: 1.3, curve: 3.4, list: [[1, 1], [2.005, .12, .5], [5.42, .2, .14], [8.6, .1, .06]] }); S.tone({ dur: .07, f: 190, vol: .2 }); S.click(0, .3, 1800); }],
  ta_harp: [1.5, .55, .4, (S, f) => { S.pluck({ f, dur: 1.5, bright: .42 }); S.tone({ dur: .8, f, vol: .4, a: .003, curve: 2.6 }); }],
  ta_wind: [1.5, .9, .17, (S, f) => { const F = ph(f); S.voice({ dur: L, path: [[0, F], [1, F]], form: [[390, 4, 1], [840, 6, .5], [2600, 7, .12]], rough: 0, breath: .28, a: .35, hold: L }); }, true],
  ta_pipe: [1.5, .07, .12, (S, f) => { const F = ph(f); for (const [w, m, v] of [['square', 1, .6], ['tri', 1.006, .3], ['sine', 2, .25]]) S.tone({ dur: L, f: ph(F * m), wave: w, vol: v, a: .015, hold: L, lp: F * 4 }); }, true],
  ta_log: [1.2, .1, .5, (S, f) => { S.tone({ dur: 1.2, f, a: .004, curve: 1.8 }); S.tone({ dur: 1, f, wave: 'saw', lp: f * 8, lpTo: f * 2.5, vol: .8, a: .004, curve: 2 }); S.knock(0, 170, .3); }],
};
// a e b hand drum open, edge, low · g stomp · m hollow trunk · l log · j seeds · n dry pods · i cricket · q frog scraper · v whip · f leaves
export const DRUMS = {
  a: [.42, S => { S.thump({ f: 225, to: 186, dur: .22, drive: 1.1, curve: 2.8 }); S.noise({ dur: .03, f: 900, q: 1, vol: .5 }); }],
  e: [.32, S => { S.noise({ dur: .07, f: 2300, q: 1.1, vol: 1, curve: 3 }); S.tone({ dur: .05, f: 410, to: 360, vol: .7 }); }],
  b: [.8, S => { S.thump({ f: 125, to: 62, dur: .42, drive: 1.6 }); S.noise({ dur: .06, type: 'lp', f: 700, vol: .5 }); }],
  g: [1, S => { S.thump({ f: 110, to: 42, dur: .48, drive: 2.6 }); S.noise({ dur: .12, type: 'lp', f: 420, vol: .9 }); S.noise({ dur: .03, f: 1500, vol: .3 }); }],
  m: [.6, S => { S.thump({ f: 172, to: 96, dur: .34, drive: 2 }); S.partials({ f: 236, dur: .2, vol: .5, list: [[1, 1], [2.6, .3, .5]] }); S.noise({ dur: .04, f: 800, vol: .4 }); }],
  l: [.3, S => S.partials({ f: 560, dur: .16, list: [[1, 1], [2.71, .35, .5], [4.6, .15, .3]] })],
  j: [.15, S => S.noise({ dur: .07, f: 6200, q: .9, a: .018, curve: 2 })],
  n: [.2, S => { for (const t of [0, .013, .03]) S.noise({ t, dur: .05, f: 4600, q: 1.4, vol: 1 - t * 14 }); S.partials({ f: 3150, dur: .07, vol: .25, list: [[1, 1], [1.37, .7], [1.9, .4]] }); }],
  i: [.16, S => { for (const t of [0, .034, .061]) S.partials({ t, f: 1900, dur: .035, vol: 1 - t * 8, list: [[1, 1], [2.3, .3]] }); }],
  q: [.36, S => { for (let k = 0; k < 7; k++) S.partials({ t: k * .021, f: 480 + k * 32, dur: .05, vol: .5 + k * .08, list: [[1, 1], [2.4, .5, .6], [4.1, .2, .4]] }); }],
  v: [.3, S => { S.whoosh(0, .16, 700, 4200, 5200, 1, 1.4); S.click(.13, 1, 3600); }],
  f: [.2, S => { S.noise({ dur: 1.4, f: 3000, to: 6500, q: .7, a: .3, curve: 1.6 }); S.grains({ dur: 1, n: 12, lo: 2500, hi: 6000, kind: 'wood', vol: .3 }); }],
};

export const TRACKS = {
  // Puffcap Glade: morning mist, a kalimba that hops, the seed grows by a note every time
  tangle1: {
    bpm: 92, gain: 0.97, key: 0, ins: { bass: 'ta_log', pad: 'ta_wind', riff: 'ta_kalimba', lead: 'ta_flute', alt: 'ta_harp' }, crash: 'f', turn: { a: '.........xxx', l: '......x.x...' },
    riff: '0 2 . 1 3 . 0 2 . 1 4 .', bass: 'R - - . . R F - - . . .',
    beat: { b: 'x.....x.....', a: '.....x..x..o', e: '...x.....x..', l: 'x.......x...' }, soft: { j: 'x.ox.ox.ox.o' },
    A: sec('C D C D Em7 Am7 D7 G', 'C5 - E5 G5 - F#5 G5 - - - . . | A5 - G5 F#5 - E5 D5 - - - . . | C5 - E5 G5 - F#5 G5 - B5 C6 - B5 | A5 - B5 A5 - F#5 D5 - - - . . | E5 - G5 B5 - A#5 B5 - - D6 - B5 | C6 - B5 A5 - G5 E5 - - - . . | F#5 - A5 D6 - C6 A5 - - F#5 - D5 | G5 - - - - - D5 - - . . .'),
    B: sec('Am7 Em7 Am7 Em7 C G Am7 D', 'E6 - - C6 - - A5 - - - - . | B5 - - G5 - - E5 - - - . . | C6 - - A5 - - G5 - A5 C6 - - | B5 - - - - - - - . . . . | G5 - A5 G5 - E5 C5 - D5 E5 - G5 | D5 - E5 G5 - B5 D6 - - B5 - - | C6 - B5 A5 - G5 E5 - G5 A5 - C6 | A5 - B5 A5 - F#5 D5 - - . . .', {
      riff: '0 . 2 3 . 2 4 . 3 2 . 1', bass: 'R - - - - - F - - - . .', beat: { b: 'x...........', a: '......x..o.o', e: '.........x..' },
      duo: bars('C5 - - - - - E5 - - - - - | D5 - - - - - B4 - - - - - | A4 - - - - - E5 - - - - - | G5 - - - - - E5 - - - . . | E5 - - - - - G4 - - - - - | B4 - - - - - G5 - - - - - | E5 - - - - - C5 - - - - - | F#5 - - - - - A4 - - - . .') }),
    C: sec('C C D D Em7 Bm7 C D', 'G5 . G5 E5 . C5 E5 . E5 G5 . . | G5 . G5 C6 . G5 E5 - - . . . | A5 . A5 F#5 . D5 F#5 . F#5 A5 . . | A5 . A5 D6 . A5 F#5 - - . . . | B5 . B5 G5 . E5 G5 . G5 B5 . G5 | A5 - F#5 D5 - F#5 B4 - - . . . | C5 - E5 G5 - F#5 G5 - - - . . | A5 - - F#5 - - D5 - - . . .', { riff: '. 2 3 . 2 4 . 2 3 . 2 1', bass: 'R . . F . . O . . F . .' }),
    form: 'ABAC',
  },
  // Lantern Hollow: under trees where no sun comes; the last part is the pond, every phrase comes back upside down
  tangle2: {
    bpm: 88, gain: 0.8, key: -4, ins: { bass: 'sub', pad: 'ta_wind', riff: 'ta_kalimba', lead: 'ta_ocarina', alt: 'ta_harp' }, crash: 'f', turn: { a: '..........x.x.xo', i: '......x.........' },
    riff: '0 . . 2 . . 3 . . 2 . . 1 . . .', bass: 'R - - - - - . . F - - - . . . .',
    beat: { b: 'x.........x.....', a: '......x.......o.', e: '....o.......x...', l: '...x..x.....x...' }, soft: { j: '..o...o...o...o.', i: '........o.......' },
    A: sec('Fm Ab Db Eb Fm C7 Db C7', 'F4 - Ab4 - C5 - - B4 | C5 - - - Eb5 - C5 - | Db5 - - C5 Ab4 - F4 - | G4 - - - Bb4 - - . | F4 - Ab4 - C5 - - B4 | C5 - - - E5 - G5 - | F5 - - Eb5 Db5 - Ab4 - | G4 - - - - - . .'),
    B: sec('Db Eb Ab Fm Db Eb C7 C7', 'F5 - - Db5 Ab4 - Db5 - | Eb5 - - G5 - - Eb5 - | C5 - - Eb5 Ab5 - - G5 | F5 - - - C5 - Ab4 - | Db5 - F5 - Ab5 - F5 - | G5 - - F5 Eb5 - Bb4 - | C5 - E5 - Bb5 - G5 - | E5 - - - - - . .', { riff: '0 . 2 . 3 . 4 . 3 . 2 . 1 . 2 .', beat: { b: 'x.......x.......', a: '......x...x...o.', e: '....x.......x..o', l: '..............x.' },
      duo: bars('Ab4 - - - F4 - - - | G4 - - - Bb4 - - - | Ab4 - - - C5 - - - | C5 - - - F4 - - - | F4 - - - Db5 - - - | Bb4 - - - G4 - - - | G4 - - - C5 - - - | Bb4 - - - G4 - . .') }),
    C: sec('Fm Fm Bbm Bbm Db Ab Bbm C7', 'F4 - Ab4 - C5 - - B4 | C5 - Ab4 - F4 - - E4 | F4 - Bb4 - Db5 - - C5 | Db5 - Bb4 - F4 - - E4 | F4 - Ab4 - Db5 - - F5 | Eb5 - - C5 Ab4 - - - | Db5 - - C5 Bb4 - F4 - | G4 - - - C5 - . .', { riff: '. . 3 . . 4 . . . . 3 . . 2 . .', beat: { b: 'x...............', a: '..........o...o.', i: '....x.......x...' } }),
    form: 'ABAC',
  },
  // Thornwater Ruins: noon, the harp falls like the water, a dance on temple stairs
  tangle3: {
    bpm: 116, key: 4, ins: { bass: 'ta_log', pad: 'ta_wind', riff: 'ta_harp', lead: 'ta_flute', alt: 'ta_kalimba' }, crash: 'f', turn: { a: '........x.xx.xxx' },
    riff: '4 3 2 1 3 2 1 . 4 3 2 1 3 2 1 .', bass: 'R - . R . . F - R - . R . . O .',
    beat: { b: 'x.....x...x.....', a: '...x.....x....x.', e: '....x.......x..o', j: 'x.oxx.oxx.oxx.ox' }, soft: { j: 'o...x...o...x...' },
    A: sec('E E F# B C#m A F#7 B', 'E5 - G#5 B5 - A#5 B5 - | B5 - - G#5 B5 - E6 - | C#6 - A#5 F#5 - G#5 A#5 - | F#5 - - - D#5 - - . | E5 - G#5 C#6 - B5 C#6 - | E6 - - C#6 A5 - C#6 - | A#5 - F#5 A#5 - C#6 E6 - | D#6 - - B5 - - . .'),
    B: sec('A B G#m C#m A E F#7 B', 'C#6 - - B5 A5 - E5 - | D#6 - - C#6 B5 - F#5 - | D#6 - B5 G#5 - B5 D#6 - | E6 - - - C#6 - . . | C#6 - - B5 A5 - E5 - | B5 - - A5 G#5 - E5 - | F#5 - A#5 C#6 - A#5 F#5 - | B5 - F#5 B5 - C#6 D#6 -', { riff: '0 . 2 . 3 . 4 . 3 . 4 . 3 . 2 .', bass: 'R - - . F - - . O - - . F - . .' }),
    C: sec('C#m G#m A E C#m G#m A B', 'G#5 - - - E5 - C#5 - | D#5 - - - G#5 - - - | A5 - - G#5 A5 - C#6 - | B5 - - - - - G#5 - | C#6 - - B5 C#6 - E6 - | D#6 - - - B5 - G#5 - | A5 - C#6 - E6 - C#6 - | D#6 - - - F#5 - B5 -', { riff: '0 2 3 . 4 . 3 . 0 2 3 . 5 . 4 .', bass: 'R - - - - - . . F - - - . . . .', beat: { b: 'x.........x.....', a: '......x.......o.', e: '....o.......x...', l: 'x..x..x...x.x...' },
      duo: bars('E5 - - - C#5 - G#4 - | B4 - - - D#5 - - - | C#5 - - - E5 - - - | G#5 - - - B4 - - - | E5 - - - G#5 - - - | G#5 - - - D#5 - - - | E5 - - - A5 - - - | F#5 - - - B4 - - -') }),
    form: 'ABAC',
  },
  // Heartwood Crown: golden evening on top of the world tree, the theme on a long wooden horn (whose own scale has the bent fourth)
  tangle4: {
    bpm: 104, gain: 0.93, beats: 3, key: -5, ins: { bass: 'sub', pad: 'ta_wind', riff: 'ta_harp', lead: 'ta_horn', alt: 'ta_flute' }, crash: 'f', turn: { m: '......x.xxxx' },
    riff: '0 1 2 3 4 3 5 4 3 2 1 2', bass: 'R - - - - - - - F - - .',
    beat: { b: 'x.......x...', a: '....x.....x.', e: '......o...o.', m: 'x...........' }, soft: { j: 'x.o.x.o.x.o.' },
    A: sec('G A G D Em A7 C D', 'G4 - B4 - D5 - | C#5 - - D5 E5 - | D5 - - - - - | A4 - D5 - F#5 - | G5 - - - E5 - | C#5 - E5 - A5 - | G5 - - F#5 E5 - | D5 - - - - -'),
    B: sec('C D Bm Em C G A7 D', 'E5 - G5 - C6 - | A5 - - - F#5 - | D5 - F#5 - B5 - | G5 - - - E5 - | E5 - G5 - C6 - | B5 - - A5 G5 - | A5 - C#6 - E6 - | D6 - - - - -', { riff: '0 2 3 4 5 4 3 4 3 2 3 2', beat: { b: 'x.....x.x...', a: '....x.....xx', e: '....x...x...', m: 'x...........' },
      duo: bars('G4 - - - E5 - | F#4 - - - A4 - | B4 - - - D5 - | B4 - - - G4 - | C5 - - - E5 - | D5 - - - B4 - | E5 - - - G5 - | F#5 - - - A4 -') }),
    C: sec('Em Bm C G Em Bm Am7 D7', 'B5 - - - G5 - | F#5 - - - D5 - | E5 - - - C5 - | D5 - - - - - | G5 - B5 - E6 - | D6 - - - B5 - | C6 - - B5 A5 - | F#5 - A5 - C6 -', { riff: '0 . 2 . 3 . 4 . 3 . 2 .', beat: { b: 'x...........', a: '........x...', l: '....x.....x.' } }),
    form: 'AABACB',
  },
  // Big Croak: a heavy shuffle, the seed as a blues, the frog scraper on two and four
  tangle_boss1: {
    bpm: 126, gain: 0.83, key: 3, ins: { bass: 'ta_log', pad: 'ta_pipe', riff: 'ta_kalimba', lead: 'ta_growl', alt: 'ta_ocarina' }, crash: 'f', pad: '. . x . . x . . x . . x', turn: { m: '......x..xxx', q: '...x........' },
    riff: '0 . 2 . . 3 1 . 2 . . 4', bass: 'R - . F - . O - . F - T',
    beat: { g: 'x.....x..x..', e: '...x.....x..', q: '...x........', l: '..x..x..x..x', j: 'x.xx.xx.xx.x' }, soft: { b: 'x.....x.....', j: '..o..o..o..o' },
    A: sec('Cm Cm Fm Cm G7 Fm Cm G7', 'C4 - Eb4 G4 - F#4 G4 - - . . C4 | C5 - Bb4 G4 - F#4 G4 - Eb4 C4 - - | F4 - Ab4 C5 - B4 C5 - - . . F4 | Eb5 - C5 G4 - F#4 G4 - - . . . | G4 - G4 B4 - D5 F5 - D5 B4 - G4 | Ab4 - Ab4 C5 - Ab4 F4 - - . . . | C4 - Eb4 G4 - F#4 G4 - Eb4 C4 - - | D4 - - F4 - - G4 - - B4 - -'),
    B: sec('Ab Ab Eb Eb Fm Fm G7 G7', 'C5 - - Ab4 - Ab4 C5 - - Eb5 - - | C5 - Bb4 Ab4 - - . . . . . . | Bb4 - - G4 - G4 Bb4 - - Eb5 - - | G4 - F4 Eb4 - - . . . . . . | Ab4 - - F4 - F4 Ab4 - - C5 - - | F5 - Eb5 C5 - Ab4 F4 - - . . . | G4 - F#4 G4 - F#4 G4 - B4 D5 - F5 | D5 - - B4 - - G4 - - . . .', { riff: '0 . . 2 . 2 3 . . 2 . .', beat: { g: 'x..x..x..x..', e: '...x.....x..', q: '.........x..', m: 'x.....x.....', j: 'x.xx.xx.xx.x' },
      duo: bars('Eb4 - - C4 - C4 Eb4 - - Ab4 - - | . . . . . . Ab4 - Bb4 C5 - - | G4 - - Eb4 - Eb4 G4 - - Bb4 - - | . . . . . . Eb4 - F4 G4 - - | F4 - - C4 - C4 F4 - - Ab4 - - | Ab4 - - F4 - - C4 - - . . . | D4 - - D4 - - D4 - - G4 - - | B4 - - G4 - - D4 - - . . .') }),
    form: 'AABA',
  },
  // Lady Lanternwing: a tarantella of a duchess; she hovers (B) and then the dust falls in spirals (C)
  tangle_boss2: {
    bpm: 138, gain: 0.9, key: -5, ins: { bass: 'ta_log', pad: 'ta_wind', riff: 'ta_harp', lead: 'ta_flute', alt: 'ta_harp' }, crash: 'f', turn: { a: '......x.xxxx', m: 'x..x........' },
    riff: '0 2 3 4 3 2 1 2 3 5 3 2', bass: 'R - . F - . O - . F - R',
    beat: { g: 'x.....x.....', a: '...x.x...x.x', n: 'x.xx.xx.xx.x', e: '...x.....x..' }, soft: { b: 'x.....x.....', j: 'x.ox.ox.ox.o' },
    A: sec('Em Em Am B7 Em C F#7 B7', 'E5 . G5 B5 A#5 B5 E6 - - B5 - - | G5 . B5 E6 D#6 E6 G6 - - E6 - - | C6 - B5 C6 - A5 E5 - - A5 - - | F#5 - E5 F#5 - A5 B5 - - D#6 - - | E6 . D#6 E6 . B5 G5 - A5 B5 - - | C6 . B5 C6 . G5 E5 - F#5 G5 - - | A#5 - - C#6 - - E6 - C#6 A#5 - F#5 | B5 - - - - - F#5 - - . . .'),
    B: sec('C G Am Em C G F#7 B7', 'G5 - - - - - E5 - - C6 - - | B5 - - - - - D5 - - G5 - - | E5 - - - - - A5 - - C6 - - | B5 - - - A5 G5 E5 - - - . . | G5 - - - - - C6 - - E6 - - | D6 - - - - - B5 - - G5 - - | A#5 - - C#6 - - E6 - - C#6 - - | D#6 - - - - - B5 - - . . .', { ins: { lead: 'ta_harp', alt: 'ta_flute' }, riff: '0 . 2 3 . 4 5 . 4 3 . 2', beat: { g: 'x...........', b: '......x.....', n: '...x.xx..x.x', l: '..x..x..x..x' },
      duo: bars('E5 - - - - - G4 - - E5 - - | D5 - - - - - B4 - - D5 - - | C5 - - - - - E5 - - A5 - - | G5 - - - - - B4 - - - . . | E5 - - - - - G5 - - C6 - - | B5 - - - - - G5 - - D5 - - | C#5 - - E5 - - A#5 - - F#5 - - | F#5 - - - - - D#5 - - . . .') }),
    C: sec('Em D C B7 Em D C B7', 'B5 G5 B5 G5 B5 G5 E6 - - B5 - - | A5 F#5 A5 F#5 A5 F#5 D6 - - A5 - - | G5 E5 G5 E5 G5 E5 C6 - - G5 - - | F#5 D#5 F#5 A5 F#5 A5 B5 - - D#6 - - | E6 D#6 E6 B5 A#5 B5 G5 - - E5 - - | D6 C#6 D6 A5 G#5 A5 F#5 - - D5 - - | C6 B5 C6 G5 F#5 G5 E5 - - C5 - - | B5 - - D#5 - - F#5 - - A5 - -', { bass: 'R - . R - . F - . O - F' }),
    form: 'ABAC',
  },
  // Snaptrio: three heads, one lunch. A bites (reed), B spits seeds (kalimba), C sings (flute), D is dinner: all at once, the biter in the bass
  tangle_boss3: {
    bpm: 140, gain: 0.84, key: 5, ins: { bass: 'ta_log', pad: 'ta_pipe', riff: 'ta_kalimba', lead: 'ta_flute', alt: 'ta_flute' }, crash: 'f', pad: '. . . x . . x . . . . x . . x .', turn: { m: '........x.x.xxxx', g: 'x...x...x...x...' },
    riff: '0 . . 0 . . 1 . 2 . . 2 . . 3 .', bass: 'R - . R - . R . F - . F - . O .',
    beat: { g: 'x.....x...x.....', e: '....x.......x..x', l: 'x..x..x.x..x..x.', a: '..........o..xx.', j: 'x.x.x.x.x.x.x.x.' }, soft: { b: 'x.......x.......', l: '..o...o...o...o.' },
    A: sec('Dm Dm Gm A7 Dm Dm Bb A7', 'D4 . F4 . A4 G#4 A4 . | D4 . F4 . A4 G#4 A4 D5 | G4 . Bb4 . D5 C#5 D5 . | C#5 . A4 . G4 . E4 . | D5 . A4 . F4 E4 F4 . | D4 . F4 . A4 G#4 A4 D5 | D5 . Bb4 . F4 . Bb4 . | A4 . . . E4 . A4 .', { ins: { lead: 'ta_growl', alt: 'ta_growl' } }),
    B: sec('F C Dm A7 F C Bb A7', 'C6 C6 . A5 . . C6 . A5 . F5 . . . . . | G5 G5 . E5 . . G5 . E5 . C5 . . . . . | D6 D6 . A5 . . D6 . A5 . F5 . A5 . D6 . | C#6 C#6 . A5 . . E5 . G5 . . . A5 . . . | A5 A5 . C6 . . A5 . C6 . F6 . . . . . | G5 G5 . C6 . . G5 . C6 . E6 . . . . . | F5 F5 . Bb5 . . D6 . Bb5 . F5 . D5 . . . | E5 . A5 . C#6 . E6 . C#6 . A5 . . . . .', { ins: { lead: 'ta_kalimba', alt: 'ta_kalimba' }, beat: { g: 'x..........x....', e: '....x.......x...', l: 'xx.x..x.xx.x..x.', n: '..x...x...x...x.' } }),
    C: sec('Bb C Am Dm Gm Dm E7 A7', 'D5 - - - F5 - - - | E5 - - - G5 - - - | E5 - - - C5 - E5 - | D5 - - - - - A4 - | Bb4 - - - D5 - G5 - | F5 - - - D5 - A4 - | G#4 - - - B4 - D5 - | C#5 - - - - - . .', { pad: 'x', riff: '0 1 2 3 4 3 2 1 0 1 2 3 4 3 2 1', bass: 'R - - - - . . . F - - - - . . .', beat: { g: 'x.......x.......', a: '......x.......x.', n: '....x.......x...' } }),
    D: sec('Dm C Bb A7 Dm C Bb A7', 'D5 - D5 F5 - D5 A5 - | G5 - E5 C5 - E5 G5 - | F5 - F5 Bb5 - F5 D6 - | C#6 - A5 E5 - G5 A5 - | D6 - A5 F5 - A5 D6 - | E6 - C6 G5 - C6 E6 - | D6 - Bb5 F5 - Bb5 D6 - | C#6 - E6 - A5 - - .', { ins: { bass: 'ta_growl' }, bass: 'R . T . F - F . R . T . O - F .', beat: { g: 'x...x...x...x...', e: '....x.......x..x', l: 'x..x..x.x..x..x.', n: 'x.x.x.x.x.x.x.x.' } }),
    form: 'ABCD',
  },
  // Mother Thorn, the Bud: the theme backwards, slow, under a choir; in the middle she opens a little
  tangle_king1: {
    bpm: 76, gain: 0.87, key: -3, ins: { bass: 'sub', pad: 'ta_wind', riff: 'ta_kalimba', lead: 'ta_growl', alt: 'ta_horn' }, crash: 'f', turn: { m: '........x.x.xxxx' },
    riff: '0 . . . 2 . . 1 3 . . . 2 . . .', bass: 'R - - - - - - R F - - - - - R .',
    beat: { g: 'x.......x..x....', m: '......x.......x.', e: '....o.......x...', l: '..x..x....x..x..' }, soft: { b: 'x.........o.....', i: '......o.........' },
    A: sec('F#m D Bm C#7 F#m D G C#7', 'C#5 - - - - - - C5 C#5 - - - A4 - - - | F#4 - - - - - - - A4 - - - D5 - - - | D5 - - - - - - C#5 B4 - - - F#4 - - - | G#4 - - - - - - - F4 - - - - - . . | F#5 - - - - - - F5 F#5 - - - C#5 - - - | A5 - - - - - - - F#5 - - - D5 - - - | G5 - - - - - - F#5 D5 - - - B4 - - - | C#5 - - - - - - - G#4 - - - B4 - - -'),
    B: sec('D A E F#m D A G C#7', 'F#4 - A4 - D5 - - - | C#5 - - - E5 - A5 - | G#5 - - - E5 - B4 - | C#5 - - - A4 - - - | A4 - D5 - F#5 - - - | E5 - - - A5 - C#6 - | B5 - - - G5 - D5 - | F5 - - - G#5 - - -', { riff: '0 . 2 . 3 . 4 . 3 . 4 . 3 . 2 .', beat: { g: 'x.....x.x.......', m: '..............xx', e: '....x.......x...', l: 'x..x..x...x..x..' },
      duo: bars('D4 - - - F#4 - A4 - | A4 - - - C#5 - - - | B4 - - - G#4 - - - | A4 - - - F#4 - - - | F#4 - - - A4 - - - | C#5 - - - E5 - - - | D5 - - - B4 - - - | G#4 - - - F4 - - -') }),
    form: 'ABA',
  },
  // Mother Thorn, the Queen: she glides, the whips crack, everything she sows shoots
  tangle_king2: {
    bpm: 150, gain: 0.87, key: 2, ins: { bass: 'ta_log', pad: 'ta_wind', riff: 'ta_harp', lead: 'ta_growl', alt: 'ta_flute' }, crash: 'C', turn: { m: 'x.x.x.x.xxxxxxxx' },
    riff: '0 2 3 4 3 2 0 2 3 4 3 2 1 2 3 2', bass: 'R - R . R - R . R - R . O - F .',
    beat: { g: 'x.....x.x.x.....', e: '....x.......x...', v: '...........x....', m: '..x.......x..x.x', j: 'xoxoxoxoxoxoxoxo' }, soft: { g: 'x.......x.......', l: '..o...o...o...o.' },
    A: sec('Bm G Em F#7 Bm G C F#7', 'F#5 - - F5 F#5 - D5 - | B4 - - D5 G5 - - - | B5 - - A#5 B5 - G5 - | F#5 - - E5 C#5 - A#4 - | B4 - D5 - F#5 F5 F#5 B5 | D6 - - B5 G5 - B5 - | C6 - - G5 E5 - G5 - | A#5 - C#6 - F#5 - - .'),
    B: sec('G A Bm Bm G A F#7 F#7', 'D5 . D5 G5 - D5 B5 - | E5 . E5 A5 - E5 C#6 - | D6 - - C#6 B5 - F#5 - | B5 - F#5 - D5 - - . | B5 . B5 D6 - B5 G5 - | C#6 . C#6 E6 - C#6 A5 - | F#6 - - E6 C#6 - A#5 - | C#6 - A#5 - F#5 F#5 F#5 -', { riff: '0 . 2 3 . 2 4 . 0 . 2 3 . 2 4 3', beat: { g: 'x...x...x...x...', e: '....x.......x...', v: '.......x........', m: '......x.......xx', j: 'xoxoxoxoxoxoxoxo' },
      duo: bars('B4 . B4 D5 - B4 G4 - | C#5 . C#5 E5 - C#5 A4 - | F#5 - - - D5 - B4 - | F#5 - D5 - B4 - - . | G5 . G5 B5 - G5 D5 - | A5 . A5 C#6 - A5 E5 - | C#6 - - A#5 F#5 - E5 - | E5 - C#5 - A#4 A#4 A#4 -') }),
    C: sec('Em Bm Em Bm G D C F#7', 'E5 - G5 - B5 A#5 B5 - | F#5 - - - D5 - B4 - | G5 - B5 - E6 D#6 E6 - | D6 - - - B5 - F#5 - | G5 - - B5 D6 - - B5 | A5 - - F#5 D5 - F#5 A5 | G5 - - E5 C5 - E5 G5 | F#5 - A#5 - C#6 - E6 -', { bass: 'R - - - - - R . F - - - - - R .', beat: { g: 'x.......x.......', e: '........x.......', v: '......x.......x.', m: 'x..x..x..x..x.x.', j: 'x.x.x.x.x.x.x.x.' } }),
    form: 'ABAC',
  },
  // Mother Thorn, Withered: a fencer, dry leaves everywhere; in B the seed itself, whole and in major
  tangle_king3: {
    bpm: 176, gain: 1.05, key: 1, ins: { bass: 'ta_log', pad: 'ta_wind', riff: 'ta_harp', lead: 'ta_flute', alt: 'ta_harp' }, crash: 'C', turn: { m: 'x..x..xxxxxx' },
    riff: '0 2 3 4 3 2 3 2 1 2 3 2', bass: 'R - R F - R O - R F - T',
    beat: { g: 'x.....x..x..', e: '...x.....x..', m: '.....x.....x', j: 'xoxxoxxoxxox' }, soft: { g: 'x.....x.....', j: '..o..o..o..o' },
    A: sec('Bbm Bbm Gb F7 Bbm Ebm B F7', 'F5 E5 F5 Db5 - - Bb4 - - F5 - - | Bb5 A5 Bb5 F5 - - Db5 - - Bb5 - - | Db6 C6 Db6 Bb5 - - Gb5 - - Db5 - - | C6 B5 C6 A5 - - F5 - - Eb5 - - | Db5 - F5 Bb5 - F5 Db6 - Bb5 F6 - - | Eb6 - Db6 Bb5 - Gb5 Eb5 - - Gb5 - - | F#5 - - D#5 - F#5 B5 - - D#6 - - | C6 - - A5 - - F5 - - . . .'),
    B: sec('Gb Db Ebm Bbm Db Gb Ab F7', 'Bb5 - - - - - Db6 - - - - - | Ab5 - - - - - F5 - - - - - | Gb5 - - - - - Bb5 - - - - - | F5 - - - - - Db5 - - . . . | Db5 - F5 Ab5 - G5 Ab5 - - - - - | Bb5 - - Db6 - - Gb5 - - - - - | Ab5 - C6 Eb6 - D6 Eb6 - - C6 - - | C6 - - A5 - - F5 - - . . .', { ins: { lead: 'ta_harp', alt: 'ta_flute' }, riff: '0 . 2 3 . 2 4 . 3 2 . 1', bass: 'R - - - - - F - - - - .', beat: { g: 'x...........', e: '......x.....', m: '.........x.x', j: 'x.xx.xx.xx.x' },
      duo: bars('Gb5 - - - - - Bb4 - - - - - | F5 - - - - - Db5 - - - - - | Bb4 - - - - - Gb5 - - - - - | Db5 - - - - - F4 - - . . . | Ab4 - - Db5 - - F5 - - - - - | Gb5 - - Bb5 - - Db5 - - - - - | C5 - - Ab5 - - C6 - - Ab5 - - | Eb5 - - F5 - - A4 - - . . .') }),
    C: sec('Bbm Ab Gb F7 Bbm Ab Gb F7', 'Db6 Bb5 F5 Bb5 F5 Db5 F5 Db5 Bb4 Db5 - - | C6 Ab5 Eb5 Ab5 Eb5 C5 Eb5 C5 Ab4 C5 - - | Bb5 Gb5 Db5 Gb5 Db5 Bb4 Db5 - - Gb5 - - | A5 F5 C5 Eb5 C5 A4 C5 - - F5 - - | F6 - - Db6 - Bb5 F5 - - Bb5 - - | Eb6 - - C6 - Ab5 Eb5 - - Ab5 - - | Db6 - - Bb5 - Gb5 Db5 - - Gb5 - - | A5 - C6 F6 - E6 F6 - - Eb6 - -'),
    form: 'AABACB',
  },
};
