// The band of EMBERWORKS: hammers on anvils are the drums, low brass, a steam organ, a choir of stokers, and bellows that breathe under everything.
// The theme of the map is three blows and a jump: 1 1 1 5 b6 5. The forge works in its rhythm; for the Forgemaster it falls back on the anvil (5 b6 5 1 1 1),
// and in his last form (C) it gets shorter every time, like he does.
import { sec } from '../music.js';

const T = Math.PI * 2, L = 1.52, ph = f => (Math.round(f * 1.8 - .5) + .5) / 1.8;   // a held note is this long; ph: the nearest pitch that goes through the loop without a dip
const bars = s => sec('', s).lead;
/** brass: n overtones, each `dark` times the one before; the sound opens after the attack and rasps a little */
const brass = (S, f, a, dark, n, open, vib) => { let p = 0; const F = ph(f); S.span(0, L, { a, hold: L }, (i, s) => { p += F * (1 + vib * Math.min(1, s * 3) * Math.sin(T * 40 / 9 * s) - .03 * Math.exp(-s * 40)) / 32000; const w = T * p, b = dark * (1 - open * Math.exp(-s * 11)); let v = 0, k = 1, g = 1; for (; k <= n; k++, g *= b) v += g * Math.sin(k * w); return v; }); };

export const INST = {
  em_low: [1.5, .1, .27, (S, f) => { brass(S, f, .03, f > 500 ? .62 : .74, f > 500 ? 6 : 8, .45, .003); S.noise({ dur: .05, f: f * 3, q: 1, vol: .3, a: .004 }); }, true],
  em_horn: [1.5, .2, .27, (S, f) => { brass(S, f, .07, .5, 5, .5, .0045); }, true],
  em_steam: [1.5, .06, .26, (S, f) => { const F = ph(f); let p = 0; S.span(0, L, { a: .018, hold: L }, (i, s) => { p += F * (1 + .009 * Math.sin(T * 60 / 9 * s) - .05 * Math.exp(-s * 45)) / 32000; const w = T * p; return Math.sin(w) + .3 * Math.sin(2 * w) + .22 * Math.sin(3 * w) + .1 * Math.sin(4 * w); }); S.noise({ dur: L, type: 'hp', f: 3800, vol: .09, a: .02, hold: L }); S.noise({ dur: .05, f: F * 2, q: 1.5, vol: .5, a: .003 }); }, true],
  em_blade: [1.5, .07, .3, (S, f) => { for (const [m, v] of [[1, .7], [1.006, .24], [2.003, .16]]) S.tone({ dur: L, f: ph(f * m), wave: 'saw', vol: v, a: .02, hold: L, vib: .006, rate: 50 / 9, lp: f * 5 + 600 }); S.partials({ f: f * 3, dur: .22, vol: .3, list: [[1, 1], [1.52, .5]] }); }, true],
  em_tongs: [.9, .2, .34, (S, f) => { S.partials({ f, dur: .9, curve: 3.6, list: [[1, 1], [2.76, .34, .4], [5.4, .2, .18], [8.9, .08, .1]] }); S.click(0, .3, 3400); }],
  em_chug: [.55, .05, .36, (S, f) => { S.pluck({ f, dur: .55, bright: .8 }); S.tone({ dur: .4, f, wave: 'saw', lp: f * 7, lpTo: f * 1.6, vol: .7, a: .002, curve: 2.6, drive: 1.6 }); }],
  em_stokers: [1.5, .7, .115, (S, f) => { const F = ph(f); S.voice({ dur: L, path: [[0, F], [1, F]], form: [[330, 3.5, 1], [700, 6, .55]], rough: 0, breath: .16, a: .22, hold: L }); }, true],
  em_pump: [1.5, .06, .17, (S, f) => { for (const [w, m, v] of [['saw', 1, .6], ['square', 1.004, .18]]) S.tone({ dur: L, f: ph(f * m), wave: w, vol: v, a: .012, hold: L, lp: f * 3.4 }); }, true],
  em_tuba: [1.1, .08, .48, (S, f) => { S.tone({ dur: 1.1, f, a: .008, vol: .75, curve: 1.5 }); S.tone({ dur: 1.1, f, wave: 'saw', lp: f * 4, lpTo: f * 7, vol: .85, a: .012, curve: 1.7 }); S.noise({ dur: .04, f: 300, q: 1, vol: .3, a: .004 }); }],
};
// N O anvil high, low · P the big hammer · Q steam · R bellows · S iron plate · T U war drum low, high · V ratchet · W chain · X gong and steam · Y the chuff of an engine · Z tight kick
const anvil = (S, f, dur) => { S.partials({ f, dur, curve: 2.8, list: [[1, 1], [1.006, .4], [2.41, .7, .6], [3.88, .5, .4], [5.6, .3, .2]] }); S.click(0, .8, 5200); };
export const DRUMS = {
  N: [.2, S => anvil(S, 1568, .34)],
  O: [.26, S => anvil(S, 988, .46)],
  P: [.85, S => { S.thump({ f: 112, to: 44, dur: .4, drive: 2.4 }); S.partials({ f: 196, dur: .4, vol: .3, list: [[1, 1], [2.7, .6, .6], [4.9, .3, .3]] }); S.noise({ dur: .05, f: 1700, vol: .6 }); }],
  Q: [.15, S => S.noise({ dur: .22, type: 'hp', f: 3600, a: .02, curve: 1.8 })],
  R: [.3, S => { S.whoosh(0, .62, 240, 900, 300, 1, 1.1); S.noise({ dur: .6, type: 'lp', f: 260, vol: .5, a: .2 }); }],
  S: [.42, S => { S.noise({ dur: .15, f: 2100, q: .7 }); S.partials({ f: 620, dur: .16, vol: .5, list: [[1, 1], [1.7, .7], [2.9, .4]] }); S.thump({ f: 230, to: 160, dur: .07, vol: .6 }); }],
  T: [.72, S => { S.thump({ f: 134, to: 66, dur: .4, drive: 2.2 }); S.noise({ dur: .06, type: 'lp', f: 900, vol: .7 }); }],
  U: [.52, S => { S.thump({ f: 205, to: 118, dur: .26, drive: 1.8 }); S.noise({ dur: .04, f: 1200, vol: .5 }); }],
  V: [.24, S => { for (let k = 0; k < 5; k++) S.knock(k * .024, 900 + k * 90, .6 + k * .1); }],
  W: [.15, S => { S.noise({ dur: .05, type: 'hp', f: 6000, curve: 3 }); S.partials({ f: 3300, dur: .06, vol: .3, list: [[1, 1], [1.31, .8], [1.77, .6]] }); }],
  X: [.26, S => { S.noise({ dur: 1.5, type: 'hp', f: 2800, vol: .7, a: .01, curve: 2.4 }); S.partials({ f: 146, dur: 1.4, vol: .7, a: .01, curve: 2, list: [[1, 1], [1.47, .7], [2.09, .7], [2.93, .5, .7], [4.2, .3, .5]] }); }],
  Y: [.26, S => S.noise({ dur: .085, f: 1150, q: .7, a: .006, curve: 1.6 })],
  Z: [.75, S => { S.thump({ f: 165, to: 50, dur: .2, drive: 2.2 }); S.click(0, .4, 2400); }],
};

export const TRACKS = {
  // Cinder Slopes: a tired march through ash, the bellows breathe in and out
  ember1: {
    bpm: 96, gain: 1.13, key: 5, ins: { bass: 'em_tuba', pad: 'em_stokers', riff: 'em_tongs', lead: 'em_low', alt: 'em_horn' }, crash: 'X', turn: { U: '........x.x.x.xx' },
    riff: '0 . . . 2 . 0 . . . 3 . 2 . 1 .', bass: 'R - . . . . R . F - . . . . F .',
    beat: { P: 'x...............', T: '........x.....x.', S: '....x.......x..o', N: 'x..x..x.....o...' }, soft: { R: 'x.......o.......', W: '....o.......o...' },
    A: sec('Dm Dm Bb C Dm Gm Bb A', 'D4 - D4 D4 A4 - - Bb4 | A4 - - - F4 - - . | Bb4 - Bb4 Bb4 F5 - - G5 | E5 - - - C5 - - . | D5 - D5 D5 A5 - - Bb5 | G5 - - A5 Bb5 - G5 - | F5 - D5 - Bb4 - D5 - | C#5 - - - E5 - - .'),
    B: sec('F C Gm Dm Bb F Gm A', 'C5 - F5 - A5 - - G5 | G5 - - E5 C5 - E5 - | D5 - G5 - Bb5 - - A5 | A5 - - F5 D5 - - . | D5 - F5 - Bb5 - - C6 | C6 - - A5 F5 - A5 - | Bb5 - - A5 G5 - D5 - | E5 - - - C#5 - A4 -', { riff: '0 . 2 . 3 . 2 . 1 . 2 . 3 . 2 .', beat: { T: 'x.........x.....', U: '..............x.', S: '....o.......x...', O: '..........x.....' },
      duo: bars('A4 - C5 - F5 - - E5 | E5 - - C5 G4 - C5 - | Bb4 - D5 - G5 - - F#5 | F5 - - D5 A4 - - . | Bb4 - D5 - F5 - - A5 | A5 - - F5 C5 - F5 - | G5 - - F5 D5 - Bb4 - | C#5 - - - A4 - E4 -') }),
    C: sec('Dm C Bb Am Dm C Bb A', 'A4 . A4 . F4 - D4 - | G4 . G4 . E4 - C4 - | F4 . F4 . D4 - F4 - | E4 - - - A4 - C5 - | D5 . D5 . A4 - F4 - | E5 . E5 . C5 - G4 - | F5 . F5 . D5 - Bb4 - | E5 - - - C#5 - E5 -', { bass: 'R . R . . . . . R . R . . . F .', beat: { P: 'x.......x.......', V: '......x.......x.', O: '....x.......x...', N: '..x.......x.....', S: '............o.oo' } }),
    form: 'ABAC',
  },
  // The Foundry: the machine is the drummer, everything locks into everything
  ember2: {
    bpm: 112, gain: 1.1, key: -5, ins: { bass: 'em_tuba', pad: 'em_stokers', riff: 'em_chug', lead: 'em_low', alt: 'em_tongs' }, crash: 'X', turn: { U: '........x..x.xxx', Q: 'x...............' },
    riff: '0 0 . 0 2 . 0 . 0 0 . 0 3 . 2 .', bass: 'R . . R . . R . R . . R . F . O',
    beat: { Z: 'x.....x.x.......', S: '....x.......x...', N: 'x..x..x...x..x..', O: '....x.......x...', W: 'x.x.x.x.x.x.x.x.' }, soft: { R: 'x.......o.......', V: '..............o.' },
    A: sec('Em Em G A Em Em C D', 'E4 - E4 E4 B4 - - C#5 | B4 - G4 - E4 - - . | G4 - G4 G4 D5 - - E5 | C#5 - A4 - E4 - - . | E5 - E5 E5 B5 - - C#6 | B5 - G5 - E5 - G5 - | C5 - E5 - G5 - - A5 | F#5 - D5 - A4 - - .'),
    B: sec('Am Em Am B7 C G Am B7', 'C5 - - - A4 - C5 - | B4 - - - G4 - E4 - | C5 - - - E5 - A5 - | F#5 - - - D#5 - B4 - | G5 - - - E5 - C5 - | D5 - - - B4 - D5 - | E5 - - - C5 - A4 - | B4 - D#5 - F#5 - A5 -', { ins: { lead: 'em_horn', alt: 'em_horn' }, riff: '0 . 1 . 2 . 3 . 2 . 1 . 2 . 3 .', bass: 'R - - - . . . . F - - - . . O .', beat: { Z: 'x.......x.......', Q: '....x.......x...', N: '..x..x....x..x..', V: '..............x.', W: 'o.o.o.o.o.o.o.o.' } }),
    C: sec('Em D C B7 Em D C B7', 'E5 . E5 . . . B4 B4 | D5 . D5 . . . A4 A4 | C5 . C5 . . . G4 G4 | B4 - D#5 - F#5 - - . | G5 . G5 . . . E5 E5 | F#5 . F#5 . . . D5 D5 | E5 . E5 . . . C5 C5 | D#5 - F#5 - B5 - A5 -', { beat: { P: 'x...............', Z: '......x.x.......', S: '....x.......x..x', O: '......x...x.....', N: 'x.xx..x.x.xx..x.', W: 'x.x.x.x.x.x.x.x.' } }),
    form: 'ABAC',
  },
  // Dragonbone Ridge: a horn in the red wind, for somebody who was very big
  ember3: {
    bpm: 88, gain: 1.13, key: -2, ins: { bass: 'em_tuba', pad: 'em_stokers', riff: 'em_tongs', lead: 'em_horn', alt: 'em_low' }, crash: 'X', turn: { T: '........x...x.xx' },
    riff: '0 . . 2 . . 3 . . 2 . . 1 . 2 .', bass: 'R - - - - - . . R - - - F - - .',
    beat: { T: 'x.....x.........', U: '..............x.', S: '............o...', O: '........o.......' }, soft: { R: 'x...........o...', W: '....o...o.......' },
    A: sec('Gm Gm Eb F Gm Bb Cm D', 'G4 - - - - - G4 - D5 - - - - - - Eb5 | D5 - - - Bb4 - G4 - | Bb4 - - Bb4 Eb5 - - G5 | F5 - - - C5 - A4 - | G5 - - G5 D6 - - C6 | Bb5 - - - F5 - D5 - | Eb5 - - D5 C5 - Eb5 - | D5 - - - - - . .'),
    B: sec('Eb Bb F Gm Eb Bb Cm D', 'G5 - - F5 Eb5 - Bb4 - | D5 - - - - - - Eb5 F5 - - - Bb5 - - - | A5 - - G5 F5 - C5 - | D5 - - - G5 - - . | G5 - - - - - - Ab5 Bb5 - - - Eb6 - - - | D6 - - C6 Bb5 - F5 - | G5 - - F5 Eb5 - C5 - | F#5 - - - A5 - - .', { riff: '0 1 2 3 4 3 2 1 0 1 2 3 4 3 2 1', bass: 'R - - - R - - - F - - - O - - -', beat: { P: 'x.......x.......', T: '...x..x....x..x.', S: '....x.......x...', W: 'o.o.o.o.o.o.o.o.' } }),
    C: sec('Gm Ab Gm Ab Cm Gm Ab D', 'D5 - - - - - Bb4 - | C5 - - - - - Ab4 - | Bb4 - - - - - G4 - | Ab4 - - - C5 - Eb5 - | Eb5 - - - - - C5 - | D5 - - - - - Bb4 - | C5 - - - Eb5 - Ab5 - | F#5 - - - D5 - A4 -', { riff: '. . . . 2 . . . . . 3 . . . . .', bass: 'R - - - - - - - - - - - - - . .', beat: { T: 'x...............', N: '......o.......o.', R: '....x.......x...' } }),
    form: 'ABAC',
  },
  // The Crucible: three heavy steps in the dark, hammer, anvil, anvil
  ember4: {
    bpm: 88, gain: 1.5, beats: 3, key: 2, ins: { bass: 'em_tuba', pad: 'em_stokers', riff: 'em_tongs', lead: 'em_low', alt: 'em_horn' }, crash: 'X', turn: { T: '......x.xxxx' },
    riff: '0 . 2 . 3 . 2 . 4 . 3 .', bass: 'R - - . R . F - - . F .',
    beat: { P: 'x...........', O: '....x...x...', N: '......x...x.', T: '..........o.', V: '..o.........' }, soft: { R: 'x.....o.....', W: '....o...o...' },
    A: sec('Bm Bm G F# Bm Em G F#', 'B4 - - - B4 - B4 - F#5 - - G5 | F#5 - - - D5 - | B4 - B4 B4 G5 A5 | A#5 - - - F#5 - | B5 - B5 B5 F#5 - | G5 - - F#5 E5 - | D5 - - E5 D5 B4 | C#5 - - - A#4 -'),
    B: sec('Em Bm Em F# G D Em F#7', 'G4 - B4 - E5 - | D5 - - - B4 - | E5 - G5 - B5 - | A#5 - - - F#5 - | B5 - - A5 G5 - | A5 - - - - - - G5 F#5 - - - | G5 - - F#5 E5 - | F#5 - - - E5 -', { riff: '0 1 2 3 2 1 2 3 4 3 2 1', beat: { P: 'x.......x...', S: '....x.......', O: '..........x.', W: 'x.x.x.x.x.x.' },
      duo: bars('E4 - G4 - B4 - | B4 - - - F#4 - | B4 - E5 - G5 - | F#5 - - - C#5 - | G5 - - F#5 D5 - | F#5 - - E5 D5 - | E5 - - D5 B4 - | C#5 - - - A#4 -') }),
    C: sec('Bm C Bm C Em Bm C F#', 'D5 - - - - - | E5 - - - C5 - | B4 - - - - - | G4 - - - C5 - | E5 - - - G5 - | F#5 - - - D5 - | E5 - - - G5 - | F#5 - - - C#5 -', { ins: { lead: 'em_horn', alt: 'em_horn' }, riff: '. . . . 3 . . . 2 . . .', bass: 'R - - - - - - - - - . .', beat: { P: 'x...........', R: '........x...', N: '....o...o...' } }),
    form: 'ABAC',
  },
  // Kettlegut: an engine that takes itself for a dance hall; in B the pressure rises, the last bar is the whistle
  ember_boss1: {
    bpm: 152, gain: 1.11, key: 0, ins: { bass: 'em_tuba', pad: 'em_pump', riff: 'em_tongs', lead: 'em_steam', alt: 'em_low' }, crash: 'X', pad: '. . x . . . x . . . x . . . x .', turn: { V: '........x.x.x.x.', S: 'x...x...x.x.xxxx' },
    riff: '0 . 2 . 3 . 2 . 0 . 2 . 4 . 2 .', bass: 'R - . . F - . . R - . . F - T .',
    beat: { Z: 'x...x...x...x...', S: '....x.......x...', Y: 'xoxxxoxxxoxxxoxx', N: '......x.......x.' }, soft: { Y: 'x.xxx.xxx.xxx.xx' },
    A: sec('C C F C C Am D7 G7', 'C5 C5 C5 . G5 - - A5 | G5 - E5 - C5 - - . | F5 F5 F5 . C6 - - D6 | C6 - G5 - E5 - - . | E5 E5 E5 . G5 - C6 - | A5 A5 A5 . E5 - C5 - | F#5 F#5 A5 . C6 - A5 - | G5 - B5 - D6 - - .'),
    B: sec('Cm Cm Ab Ab Fm Fm G7 G7', 'Eb5 . Eb5 D5 Eb5 . G5 . | C5 . C5 B4 C5 . Eb5 . | C5 . C5 Bb4 C5 . Eb5 . | Ab5 . Ab5 G5 Ab5 . C6 . | F5 . F5 E5 F5 . Ab5 . | C6 . C6 B5 C6 . Ab5 . | B5 . B5 A5 B5 . D6 . | F6 - - - D6 - B5 -', { riff: '0 0 . 0 0 . 1 . 2 2 . 2 2 . 3 .', bass: 'R . R . R . R . R . R . R . R .', beat: { Z: 'x...x...x...x...', T: '..x...x...x...x.', S: '....x.......x..x', Y: 'xxxxxxxxxxxxxxxx', Q: '..............x.' }, turn: { Q: 'x...x...x...x...', X: 'x...............' } }),
    C: sec('C G7 Am Em F C D7 G7', 'C6 B5 C6 G5 E5 G5 C5 - | D6 C6 D6 B5 G5 B5 D5 - | E6 D6 E6 C6 A5 C6 E5 - | B5 A5 B5 G5 E5 G5 B4 - | A5 G5 A5 F5 C5 F5 A4 - | G5 F5 G5 E5 C5 E5 G4 - | F#5 E5 F#5 A5 C6 A5 D6 - | B5 - D6 - F6 - D6 -'),
    form: 'ABAC',
  },
  // Tink and Tonk: one begins, the other finishes; in C both strike together
  ember_boss2: {
    bpm: 136, gain: 1.21, key: 0, ins: { bass: 'em_tuba', pad: 'em_pump', riff: 'em_chug', lead: 'em_tongs', alt: 'em_low' }, crash: 'X', pad: '. . . . x - . . . . . . x - x .', turn: { N: 'x.x.x.x.xxxxxxxx', O: 'x...x...x...x...' },
    riff: '0 . 0 2 . 0 3 . 0 . 0 2 . 0 1 .', bass: 'R . . R . . F . R . . R . F O .',
    beat: { Z: 'x.....x.x.......', S: '....x.......x...', N: 'x.x.x.....x.x...', O: '......x.x.....x.', W: 'x.x.x.x.x.x.x.x.' }, soft: { P: 'x.......x.......', W: 'o.x.o.x.o.x.o.x.' },
    A: sec('Am Am F E Am Dm E7 Am', 'A5 A5 A5 . E6 . . . | C6 C6 C6 . A5 . . . | A5 A5 A5 . F5 . . . | G#5 G#5 G#5 . E5 . . . | A5 B5 C6 . E6 . . . | D6 C6 D6 . A5 . . . | B5 A5 G#5 . B5 . D6 . | C6 - A5 - . . . .', {
      duo: bars('. . . . . . A4 A4 | . . . . . . E4 E4 | . . . . . . F4 F4 | . . . . . . B4 B4 | . . . . . . C5 A4 | . . . . . . F4 D4 | E4 - . . G#4 - . . | . . . . E4 - A4 -') }),
    B: sec('Dm Am Dm E7 F C Dm E7', 'F5 - - D5 A4 - D5 - | E5 - - C5 A4 - - . | F5 - - D5 A5 - F5 - | E5 - G#5 - B5 - - . | C6 - - A5 F5 - A5 - | G5 - - E5 C5 - E5 - | F5 - D5 - F5 - A5 - | G#5 - B5 - E6 - D6 -', { ins: { lead: 'em_low', alt: 'em_low' }, bass: 'R - - - . . . . F - - - . . . .', beat: { Z: 'x.......x.......', N: '....x...x...x...', O: 'x...............', S: '............x...', W: 'xoxoxoxoxoxoxoxo' } }),
    C: sec('Am G F E7 Am G F E7', 'A4 A4 A4 E5 - F5 E5 - | G4 G4 G4 D5 - E5 D5 - | F4 F4 F4 C5 - D5 C5 - | E4 E4 G#4 B4 - D5 B4 - | A5 A5 A5 E6 - F6 E6 - | G5 G5 G5 D6 - E6 D6 - | F5 F5 F5 C6 - D6 C6 - | E5 E5 G#5 B5 - D6 B5 -', { riff: '0 0 0 2 . . 2 . 0 0 0 2 . . 3 .', beat: { P: 'x...x...........', Z: '........x..x....', S: '......x.......x.', N: 'xxxx......xx....', O: 'x...x...x...x...', W: 'x.x.x.x.x.x.x.x.' },
      duo: bars('E5 E5 E5 A5 - A5 A5 - | D5 D5 D5 G5 - G5 G5 - | C5 C5 C5 F5 - F5 F5 - | G#4 G#4 B4 E5 - E5 E5 - | C5 C5 C5 A5 - A5 A5 - | B4 B4 B4 G5 - G5 G5 - | A4 A4 A4 F5 - F5 F5 - | G#4 G#4 B4 E5 - E5 E5 -') }),
    form: 'ABAC',
  },
  // Knivern: two hundred swords in the wind; C is the dive
  ember_boss3: {
    bpm: 160, gain: 0.85, key: -3, ins: { bass: 'em_tuba', pad: 'em_stokers', riff: 'em_chug', lead: 'em_blade', alt: 'em_low' }, crash: 'X', turn: { U: '........xxxxxxxx', T: 'x...x...x...x...' },
    riff: '0 . 0 0 1 . 0 0 2 . 0 0 3 . 2 1', bass: 'R . R R . . R . R . R R . F O .',
    beat: { Z: 'x.....x.x.x.....', S: '....x.......x...', W: 'xoxoxoxoxoxoxoxo', N: '...x......x.....', T: '..............x.' }, soft: { T: 'x.......x.......', W: '..x...x...x...x.' },
    A: sec('F#m F#m D E F#m F#m G C#7', 'F#5 F#5 F#5 C#6 - D6 C#6 - | A5 - - G#5 F#5 - C#5 - | D5 D5 D5 A5 - B5 A5 - | G#5 - - F#5 E5 - B4 - | C#6 - A5 - F#5 - A5 - | F#6 - - E6 C#6 - A5 - | D6 - - B5 G5 - B5 - | C#6 - B5 - G#5 - F5 -'),
    B: sec('D A E F#m D A Bm C#7', 'F#5 - - - A5 - D6 - | C#6 - - - E6 - C#6 - | B5 - - - G#5 - B5 - | A5 - - - F#5 - - . | F#5 - - - A5 - D6 - | E6 - - D6 C#6 - A5 - | D6 - - C#6 B5 - F#5 - | G#5 - - - C#6 - - .', { riff: '0 1 2 3 2 1 2 3 4 3 2 3 2 1 2 1', bass: 'R - - . R - - . F - - . O - F .', beat: { Z: 'x.......x.......', S: '....x.......x..x', W: 'x.x.x.x.x.x.x.x.', O: '..........x.....', T: '......x.........' } }),
    C: sec('F#m E D C#7 Bm F#m G C#7', 'C#6 A5 C#6 A5 F#5 A5 C#5 - | B5 G#5 B5 G#5 E5 G#5 B4 - | A5 F#5 A5 F#5 D5 F#5 A4 - | G#5 F5 G#5 F5 C#5 F5 G#5 - | D6 B5 D6 B5 F#5 B5 D6 - | C#6 A5 C#6 A5 F#5 A5 C#6 - | B5 G5 B5 G5 D5 G5 B5 - | C#6 - F5 - G#5 - B5 -', { beat: { Z: 'x...x...x...x...', S: '....x.......x...', W: 'xoxoxoxoxoxoxoxo', N: 'x..x..x..x..x.x.' } }),
    form: 'ABAC',
  },
  // The Forgemaster, the Pour: the theme falls on the anvil; B is the cooling water
  ember_king1: {
    bpm: 68, gain: 1.36, key: -4, ins: { bass: 'em_tuba', pad: 'em_stokers', riff: 'em_tongs', lead: 'em_low', alt: 'em_horn' }, crash: 'X', turn: { T: '........x...x.xx', U: '..........x...xx' },
    riff: '0 . . . 2 . . . 0 . . . 3 . 3 3', bass: 'R - - - - - R R F - - - R . R R',
    beat: { P: 'x.......x.......', O: '............x.xx', T: '......xx......x.', S: '....x.......x...', N: '..............oo' }, soft: { R: 'x.......o.......', T: 'x...............' },
    A: sec('Fm Fm Db C Fm Bbm Db C7', 'C5 - - - - - - Db5 C5 - - - F4 - F4 F4 | F4 - - - - - - - Ab4 - - - C5 - - - | Ab4 - - - - - - Bb4 Ab4 - - - Db4 - Db4 Db4 | C4 - - - - - - - E4 - - - G4 - - - | C5 - - - - - - Db5 C5 - - - F5 - F5 F5 | F5 - - - - - - Eb5 Db5 - - - Bb4 - - - | F5 - - - - - - - Db5 - - - Ab4 - - - | G4 - - - - - - - Bb4 - - - C5 - - -'),
    B: sec('Db Ab Eb Fm Db Ab Bbm C', 'F4 - Ab4 - Db5 - - - | C5 - - - Eb5 - Ab5 - | G5 - - - Eb5 - Bb4 - | Ab4 - C5 - F5 - - - | F5 - - - Ab5 - F5 - | Eb5 - - - C5 - Ab4 - | Db5 - - - F5 - Bb5 - | G5 - - - E5 - C5 -', { ins: { lead: 'em_horn', alt: 'em_horn' }, riff: '0 1 2 3 4 3 2 1 0 1 2 3 4 3 2 1', bass: 'R - - - - - - - F - - - - - - .', beat: { P: 'x...............', T: '..........x.....', Q: '....x.......x...', S: '............o...' } }),
    form: 'ABA',
  },
  // The Forgemaster, the Smith: he becomes what he needs: a sword (A), a hammer (B), a wheel (C)
  ember_king2: {
    bpm: 144, gain: 1.16, key: 3, ins: { bass: 'em_tuba', pad: 'em_stokers', riff: 'em_chug', lead: 'em_low', alt: 'em_blade' }, crash: 'X', turn: { P: 'x.......x...x.x.', U: '........xxxxxxxx' },
    riff: '0 0 . 0 0 . 2 . 0 0 . 0 3 . 2 .', bass: 'R R . R R . F . R R . R O . F .',
    beat: { P: 'x...............', Z: '......x.x.x.....', S: '....x.......x..o', O: 'x...x...x.x.x...', T: '..............xx', W: 'x.x.x.x.x.x.x.x.' }, soft: { T: 'x.......x.......', R: 'o.......o.......' },
    A: sec('Cm Cm Ab G Cm Fm Db G7', 'G5 Ab5 G5 - C5 C5 C5 - | Eb5 - - D5 C5 - G4 - | Eb5 F5 Eb5 - Ab4 Ab4 Ab4 - | B4 - - C5 D5 - G5 - | G5 Ab5 G5 - C6 C6 C6 - | Ab5 - - G5 F5 - C5 - | F5 - - Eb5 Db5 - Ab5 - | G5 - F5 - D5 - B4 -'),
    B: sec('Ab Bb Cm Cm Ab Bb G7 G7', 'C5 - - Eb5 Ab5 - - C6 | Bb5 - - F5 D5 - F5 - | Eb5 - - G5 C6 - - Eb6 | C6 - - G5 Eb5 - - . | Ab5 - - C6 Eb6 - - C6 | D6 - - Bb5 F5 - Bb5 - | B5 - - D6 F6 - D6 - | B5 . B5 . G5 G5 G5 -', { ins: { lead: 'em_low', alt: 'em_low' }, bass: 'R - - R - - R - F - - F - - O -', beat: { P: 'x.......x.......', S: '....x.......x...', N: '..x..x....x..x..', T: 'x..x..x.x..x..x.', W: 'x.x.x.x.x.x.x.x.' } }),
    C: sec('Cm Db Cm Db Fm Cm D7 G7', 'C5 Eb5 G5 Eb5 C5 Eb5 G5 - | Db5 F5 Ab5 F5 Db5 F5 Ab5 - | Eb5 G5 C6 G5 Eb5 G5 C6 - | F5 Ab5 Db6 Ab5 F5 Ab5 Db6 - | C6 - - Ab5 F5 - Ab5 - | G5 - - Eb5 C5 - Eb5 - | F#5 - A5 - C6 - A5 - | B5 - G5 - D5 - F5 -', { beat: { P: 'x.......x.......', Z: '...x..x....x..x.', S: '....x.......x...', V: '..x...x...x...x.', N: 'x...x...x...x...', W: 'xoxoxoxoxoxoxoxo' } }),
    form: 'ABAC',
  },
  // The Forgemaster, White Hot: everything glows, and every time he says his theme there is less of it
  ember_king3: {
    bpm: 174, gain: 1.17, key: 1, ins: { bass: 'em_tuba', pad: 'em_stokers', riff: 'em_chug', lead: 'em_blade', alt: 'em_low' }, crash: 'X', turn: { T: 'x...x...x...x...', U: '....xx..xxxxxxxx' },
    riff: '0 1 2 0 1 2 0 1 2 3 2 1 0 2 1 0', bass: 'R R . R R . R . R R . R F . O .',
    beat: { Z: 'x..x..x.x..x..x.', S: '....x.......x..o', O: 'x...x...x...x...', W: 'xoxoxoxoxoxoxoxo', N: '..x.......x.....' }, soft: { P: 'x.......x.......', T: '....x.......x...' },
    A: sec('Bbm Bbm F# F7 Ebm Bbm B F7', 'F5 F#5 F5 - Bb4 Bb4 Bb4 - | Db5 - - C5 Bb4 - F5 - | C#5 D#5 C#5 - F#5 F#5 F#5 - | A5 - - Bb5 C6 - A5 - | Bb5 B5 Bb5 - Eb5 Eb5 Eb5 - | F5 F#5 F5 - Db5 Db5 . . | D#5 . F#5 . B5 . D#6 . | C6 . A5 . F5 . . .'),
    B: sec('F# Ab Bbm Bbm F# Ab F7 F7', 'A#5 - - C#6 F#6 - C#6 - | C6 - - Eb6 Ab5 - C6 - | Db6 - - Bb5 F5 - Bb5 - | F5 - Db5 - Bb4 - - . | A#5 - - C#6 F#6 - - . | Eb6 - - C6 Ab5 - - . | A5 - C6 - F6 - - . | Eb6 . C6 . A5 . . .', { bass: 'R - R - R - R - F - F - O - F -', beat: { Z: 'x...x...x...x...', S: '....x.......x..x', T: '..x...x...x...x.', W: 'x.x.x.x.x.x.x.x.' } }),
    C: sec('Bbm F7 Bbm F7 Ebm Bbm C7 F7', 'Bb4 Bb4 Bb4 F5 - F#5 F5 - | F5 F5 F5 C6 - Db6 C6 - | Bb4 . Bb4 F5 - F#5 F5 . | F5 . F5 C6 - - . . | Eb5 . Eb5 . Bb5 . . . | Db6 . Bb5 . F5 . . . | E5 . G5 . Bb5 . C6 . | F6 . . . A5 . C6 .', { beat: { Z: 'x.......x.......', S: '....x.......x...', N: 'x...x...x...x...', W: 'xoxoxoxoxoxoxoxo', Q: '......x.......x.' } }),
    form: 'AABAC',
  },
};
