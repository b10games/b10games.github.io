// The band of NEON HEIGHTS: a synth bass, arpeggios that never stop, a clap, a hat, a game console and a voice that was calculated.
// The theme of the map is the sound of logging in: 1 5 9 8. The Admin prefers it the other way round, which is logging off (8 9 5 1).
// No swing anywhere: he does not allow it.
import { sec } from '../music.js';

const T = Math.PI * 2, L = 1.52, ph = f => (Math.round(f * 1.8 - .5) + .5) / 1.8;   // a held note is this long; ph: the nearest pitch that goes through the loop without a dip
const bars = s => sec('', s).lead;
/** a held tone made of overtones: sum(phase, seconds) */
const blow = (S, f, a, vib, sum) => { let p = 0; const F = ph(f); S.span(0, L, { a, hold: L }, (i, s) => { p += F * (1 + vib * Math.min(1, s * 3) * Math.sin(T * 50 / 9 * s)) / 32000; return sum(T * p, s); }); };

export const INST = {
  ne_sub: [1.5, .1, .4, (S, f) => { S.tone({ dur: L, f: ph(f), vol: .6, a: .008, hold: L }); S.tone({ dur: L, f: ph(f), wave: 'saw', lp: f * 4, vol: .7, a: .008, hold: L }); }, true],
  ne_bass: [.9, .05, .42, (S, f) => { S.tone({ dur: .9, f, wave: 'saw', lp: f * 14, lpTo: f * 2.4, vol: .8, a: .002, curve: 2, drive: 1.4 }); S.tone({ dur: .9, f, wave: 'square', lp: f * 3, vol: .5, a: .003, curve: 1.6 }); }],
  ne_growl: [1.5, .05, .56, (S, f) => { blow(S, f, .006, 0, (w, s) => { const b = .74 + .14 * Math.sin(T * 40 / 9 * s); let v = 0, g = 1; for (let k = 1; k < 8; k++, g *= b) v += g * Math.sin(k * w) / (k > 1 ? 1.3 : 1); return v; }); S.noise({ dur: .03, f: 1200, vol: .3 }); }, true],
  ne_arp: [.8, .14, .3, (S, f) => { S.tone({ dur: .8, f, wave: 'saw', lp: f * 8, lpTo: f * 1.5, vol: .8, a: .002, curve: 3 }); S.tone({ dur: .5, f: f * 2.003, wave: 'square', lp: f * 5, lpTo: f * 2, vol: .22, a: .002, curve: 3.4 }); }],
  ne_chip: [1.5, .04, .29, (S, f) => { const n = Math.min(7, 13000 / f | 0), g = Array.from({ length: n }, (_, k) => Math.sin((k + 1) * Math.PI / 4) / (k + 1)); blow(S, f, .003, .006, w => { let v = 0; for (let k = 0; k < n; k++) if (k !== 3) v += g[k] * Math.sin((k + 1) * w); return v; }); }, true],
  ne_wave: [1.5, .1, .27, (S, f) => { for (const [m, v] of [[1, .7], [1.006, .24], [.5, .16]]) S.tone({ dur: L, f: ph(f * m), wave: 'saw', vol: v, a: .012, hold: L, vib: .005, rate: 50 / 9, lp: f * 5 + 700 }); }, true],
  ne_keys: [1.5, .25, .32, (S, f) => { S.fm({ dur: 1.5, f, ratio: 1, index: 1.5, end: .25, a: .003, curve: 2 }); S.tone({ dur: .2, f: f * 7, vol: .07, a: .001, curve: 3 }); S.tone({ dur: 1.5, f: f * 1.003, vol: .3, a: .004, curve: 2 }); }],
  ne_ping: [1.5, .6, .28, (S, f) => { S.fm({ dur: 1.5, f, ratio: 2, index: 1.5, end: 0, a: .002, curve: 2.8 }); S.tone({ dur: .4, f: f * 4, vol: .12, a: .001, curve: 3 }); }],
  ne_haze: [1.5, .8, .15, (S, f) => { blow(S, f, .3, 0, (w, s) => { const b = .52 + .16 * Math.sin(T * 10 / 9 * s); let v = 0, g = 1; for (let k = 1; k < 7; k++, g *= b) v += g * Math.sin(k * w); return v; }); S.tone({ dur: L, f: ph(f * 1.007), wave: 'saw', lp: f * 3, vol: .4, a: .3, hold: L }); }, true],
  ne_stab: [.45, .08, .19, (S, f) => { S.tone({ dur: .45, f, wave: 'saw', lp: f * 9, lpTo: f * 2, vol: .6, a: .003, curve: 2 }); S.tone({ dur: .45, f: f * 1.004, wave: 'square', lp: f * 5, lpTo: f * 2, vol: .3, a: .003, curve: 2 }); }],
  ne_vox: [1.5, .1, .27, (S, f) => { const F = ph(f); S.voice({ dur: L, path: [[0, F], [1, F]], form: [[f * 1.2 + 260, 2.4, 1], [f * 2 + 700, 4, .7], [3100, 5, .2]], rough: 0, breath: .03, a: .018, hold: L }); S.noise({ dur: .02, type: 'hp', f: 5000, vol: .12 }); }, true],
};
// 0 kick · 1 clap · 2 hat, shut · 3 hat, open · 4 snare · 5 a coin · 6 zap · 7 sweep up into the next part · 8 data ticks · 9 splash with a drop
export const DRUMS = {
  0: [.82, S => { S.thump({ f: 172, to: 48, dur: .27, drive: 2 }); S.click(0, .4, 3000); }],
  1: [.4, S => { for (const [t, d, v] of [[0, .02, .6], [.011, .02, .7], [.023, .15, 1]]) S.noise({ t, dur: d, f: 1500, q: .9, vol: v }); }],
  2: [.15, S => S.noise({ dur: .045, type: 'hp', f: 8000, curve: 3 })],
  3: [.14, S => S.noise({ dur: .19, type: 'hp', f: 7000, curve: 1.8 })],
  4: [.46, S => { S.tone({ f: 270, to: 175, dur: .12, vol: .7, a: .001 }); S.noise({ dur: .16, type: 'hp', f: 2000, vol: .75 }); }],
  5: [.13, S => { S.tone({ f: 932.3, dur: .08, wave: 'square', lp: 4200, a: .002, hold: .06 }); S.tone({ t: .075, f: 1244.5, dur: .3, wave: 'square', lp: 4200, a: .002 }); }],
  6: [.36, S => { S.tone({ f: 640, to: 85, dur: .19, a: .001, wave: 'tri' }); S.noise({ dur: .02, f: 3000, vol: .4 }); }],
  7: [.17, S => S.noise({ dur: 1.75, f: 450, to: 6500, q: 1.1, a: 1.55, curve: 2 })],
  8: [.27, S => { S.click(0, 1, 4300); S.tone({ f: 2700, to: 1900, dur: .022, vol: .5, a: .0006 }); }],
  9: [.3, S => { S.noise({ dur: 1.4, type: 'hp', f: 3600, vol: .8, a: .002, curve: 2.8 }); S.tone({ f: 118, to: 38, dur: .7, vol: .9, a: .002 }); S.partials({ f: 1900, dur: .8, vol: .22, list: [[1, 1], [1.5, .7], [2.25, .6, .7], [3.37, .4, .5]] }); }],
};

export const TRACKS = {
  // Backstreet Nine: the sun goes down after the rain, puddles, an electric piano; in C the lights log in one after the other
  neon1: {
    bpm: 100, gain: 1.07, key: 2, ins: { bass: 'ne_sub', pad: 'ne_haze', riff: 'ne_arp', lead: 'ne_keys', alt: 'ne_ping' }, crash: '9', turn: { 6: '..........x.x.xx', 3: '......x.........' },
    riff: '0 . 2 3 . 4 . 3 . 2 . 3 . 1 . 2', bass: 'R - - . . . R . F - - . . . O .',
    beat: { 0: 'x......x..x.....', 4: '....x.......x...', 2: 'x.x.x.x.x.x.x.xo', 8: '...x.....x....x.' }, soft: { 8: 'x..x..x...x..x..', 2: '....x.......x...' },
    A: sec('Dadd9 Bm7 Gadd9 A Dadd9 F#m7 G A', 'D4 A4 E5 - D5 - - - | B4 - D5 - F#5 - - E5 | G4 D5 A5 - G5 - - - | E5 - - C#5 A4 - - . | D4 A4 E5 - D5 - F#5 - | E5 - - C#5 A4 - C#5 - | B4 - D5 - G5 - - A5 | A5 - - E5 C#5 - E5 -'),
    B: sec('Bm7 F#m7 G D Em7 Bm7 G A', 'F#5 - - - D5 - B4 - | E5 - - - C#5 - A4 - | D5 - - E5 G5 - B5 - | A5 - - - F#5 - - . | G5 - - F#5 E5 - B4 - | F#5 - - E5 D5 - B4 - | D5 - G5 - B5 - - A5 | A5 - - - E5 - C#5 -', { riff: '0 1 2 3 2 1 2 3 0 1 2 3 4 3 2 1', bass: 'R - - - - - . . R - - - F - - .', beat: { 0: 'x.......x.x.....', 1: '....x.......x...', 2: '..x...x...x...x.', 8: 'x..x..x..x..x..x' } }),
    C: sec('G A F#m7 Bm7 Gadd9 Aadd9 Dadd9 D', 'B5 - - A5 G5 - D5 - | C#6 - - B5 A5 - E5 - | A5 - - - C#6 - A5 - | B5 - - A5 F#5 - - . | G4 D5 A5 - G5 - - - | A4 E5 B5 - A5 - - - | D5 A5 E6 - D6 - - - | A5 - F#5 - D5 - - .', { riff: '. . 3 . . . 2 . . . 3 . . . 4 .', beat: { 0: 'x..x....x..x....', 4: '....x.......x...', 2: 'x.x.x.x.x.x.x.x.', 3: '..............x.' },
      duo: bars('. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . D5 G5 | . . . . . . E5 A5 | . . . . . . A5 D6 | F#5 - D5 - A4 - - .') }),
    form: 'ABAC',
  },
  // Arcade Row: forty machines and every one of them wants to be played
  neon2: {
    bpm: 118, gain: 1.16, key: -2, ins: { bass: 'ne_bass', pad: 'ne_stab', riff: 'ne_arp', lead: 'ne_chip', alt: 'ne_arp' }, crash: '9', pad: '. . . x . . x . . . . x . . x .', turn: { 6: 'x..x..x.x.x.xxxx', 5: 'x...............' },
    riff: '0 . 3 . 2 3 . 4 . 3 . 2 3 . 1 .', bass: 'R . . R . O . R . . F . O . T .',
    beat: { 0: 'x..x..x...x..x..', 1: '....x.......x...', 2: 'xoxoxoxoxoxoxoxo', 3: '..............x.' }, soft: { 2: '..x...x...x...x.', 8: 'x..x..x...x..x..' },
    A: sec('Gm7 Gm7 C7 C7 Eb F Gm7 D7', 'G4 - . D5 - . A5 . G5 - . . F5 . D5 . | . . . . . . F5 . G5 . F5 . D5 . Bb4 . | C5 - . G5 - . D6 . C6 - . . Bb5 . G5 . | . . . . . . Bb5 . C6 . Bb5 . G5 . E5 . | Eb5 - . Bb5 - . F6 . Eb6 - . . Bb5 . G5 . | A5 - . F5 - . C5 . F5 - . . A5 . C6 . | Bb5 - . G5 - . D5 . F5 - . . G5 . . . | F#5 . A5 . C6 . A5 . F#5 . . . D5 . . .'),
    B: sec('Eb F Gm7 Gm7 Eb F D7 D7', 'G5 - - - Bb5 - G5 - | A5 - - - C6 - A5 - | Bb5 - - A5 G5 - D5 - | F5 - - D5 G5 - - . | G5 - - - Bb5 - Eb6 - | F6 - - Eb6 C6 - A5 - | F#5 A5 C6 - A5 F#5 D5 - | A5 - - - C6 - D6 -', { ins: { lead: 'ne_chip', alt: 'ne_chip' }, riff: '0 2 3 0 2 3 0 2 3 0 2 3 0 2 3 2', bass: 'R - . R . . R . R - . R . . F .', beat: { 0: 'x...x...x...x...', 1: '....x.......x..x', 3: '..x...x...x...x.', 2: 'x.x.x.x.x.x.x.x.' } }),
    C: sec('Gm7 C7 Gm7 C7 Cm7 F Bb D7', 'G5 Bb5 D6 . G5 Bb5 D6 . F5 . G5 . . . . . | G5 C6 E6 . G5 C6 E6 . Bb5 . C6 . . . . . | D5 G5 Bb5 . D5 G5 Bb5 . F5 . D5 . . . . . | E5 G5 C6 . E5 G5 C6 . Bb5 . G5 . E5 . . . | Eb5 - - - G5 - Bb5 - | A5 - - - C6 - A5 - | D6 - - C6 Bb5 - F5 - | F#5 A5 C6 A5 D6 - C6 A5', { beat: { 0: 'x.....x...x.....', 4: '....x.......x...', 2: 'x.xxx.xxx.xxx.xx', 5: '............x...', 8: '.x..x..x..x..x..' } }),
    form: 'ABAC',
  },
  // Skyway Loop: flat out above the clouds; C is the tunnel
  neon3: {
    bpm: 122, gain: 1.14, key: -3, ins: { bass: 'ne_bass', pad: 'ne_haze', riff: 'ne_arp', lead: 'ne_wave', alt: 'ne_chip' }, crash: '9', turn: { 4: 'x...x...x.x.xxxx', 7: 'x...............' },
    riff: '0 2 3 4 3 2 3 4 0 2 3 4 3 2 1 2', bass: 'R . O . R . O . R . O . R . O .',
    beat: { 0: 'x...x...x...x...', 1: '....x.......x...', 2: 'x.xox.xox.xox.xo', 3: '..x...x...x...x.' }, soft: { 2: '..x...x...x...x.', 8: 'x...x...x...x...' },
    A: sec('Aadd9 E F#m7 Dadd9 Aadd9 C#m7 D E', 'A4 E5 B5 - A5 - - - | G#5 - - F#5 E5 - B4 - | A5 - - G#5 F#5 - C#5 - | D5 A5 E6 - D6 - - - | C#6 - - B5 A5 - E5 - | E5 - - G#5 B5 - G#5 - | F#5 - A5 - D6 - - C#6 | B5 - - - G#5 - B5 -'),
    B: sec('D E F#m7 C#m7 D E A E/G#', 'F#5 - - - - - A5 - | B5 - - - - - G#5 - | A5 - - - C#6 - E6 - | G#5 - - - E5 - - . | F#5 - A5 - D6 - - . | E6 - - D6 B5 - G#5 - | C#6 - - B5 A5 - E5 - | G#5 - - - B5 - - .', { ins: { lead: 'ne_wave', alt: 'ne_wave' }, bass: 'R - - . R - - . R - - . F - O .', beat: { 0: 'x...x...x...x...', 1: '....x.......x...', 3: '..x...x...x...x.', 8: 'x.xxx.xxx.xxx.xx' },
      duo: bars('D5 - - - - - F#5 - | G#5 - - - - - E5 - | F#5 - - - A5 - C#6 - | E5 - - - C#5 - - . | D5 - F#5 - A5 - - . | B5 - - - G#5 - E5 - | A5 - - G#5 E5 - C#5 - | E5 - - - G#5 - - .') }),
    C: sec('F#m7 D A E F#m7 D Bm7 E7', 'C#5 . C#5 . F#5 . A5 . | A5 . F#5 . D5 . F#5 . | E5 . E5 . A5 . C#6 . | B5 . G#5 . E5 - - . | F#5 . F#5 . C#6 . E6 . | D6 . A5 . F#5 . A5 . | D6 - - C#6 B5 - F#5 - | G#5 - B5 - D6 - E6 -', { riff: '0 . . 0 . . 0 . . 0 . . 2 . 3 .', beat: { 0: 'x.....x...x.....', 4: '....x.......x...', 2: 'x.x.x.x.x.x.x.x.', 6: '..............x.' } }),
    form: 'AABAC',
  },
  // Zero Floor: black glass, one light, and something that counts
  neon4: {
    bpm: 106, gain: 1.48, key: 1, ins: { bass: 'ne_sub', pad: 'ne_haze', riff: 'ne_arp', lead: 'ne_ping', alt: 'ne_keys' }, crash: '9', turn: { 6: '............x.xx', 7: 'x...............' },
    riff: '. . 3 . . . . 2 . . 4 . . . . .', bass: 'R - - - . . . . . . R . . . R -',
    beat: { 0: 'x.........x.....', 1: '........x.......', 2: '..x.x...x.x...x.', 8: 'x..x.x.....x.x.x' }, soft: { 8: 'x..x.....x..x...', 2: '....o.......o...' },
    A: sec('Bbm7 Bbm7 F# F# Ebm7 Ebm7 F F7', 'Bb4 - . F5 - . C6 - Bb5 - - - - - - . | . . . . . . . . Ab5 - - - F5 - - - | F#4 - . C#5 - . G#5 - F#5 - - - - - - . | . . . . . . . . C#5 - - - A#4 - - - | Eb5 - . Bb5 - . F6 - Eb6 - - - - - - . | . . . . . . . . Db6 - - - Bb5 - - - | A5 - - - - - - - C6 - - - - - - - | Eb6 - - - C6 - - - A5 - - - F5 - - -'),
    B: sec('F# Ab Bbm Bbm F# Ab F F7', 'C#5 - - - F#5 - A#5 - | C6 - - - Ab5 - Eb5 - | Db5 - - - F5 - Bb5 - | F5 - - - - - - . | A#5 - - - C#6 - A#5 - | C6 - - - Eb6 - C6 - | A5 - C6 - F6 - C6 - | Eb6 - - - A5 - - .', { ins: { lead: 'ne_keys', alt: 'ne_keys' }, riff: '0 . 2 . 3 . 4 . 3 . 2 . 3 . 2 .', bass: 'R - - - R - - . R - - - F - - .', beat: { 0: 'x...x...x...x...', 1: '....x.......x...', 2: '..x...x...x...x.', 8: 'x..x..x..x..x..x' } }),
    C: sec('Ebm7 Bbm Ebm7 Bbm F# Db Ebm7 F7', 'Bb5 . . Bb5 . . Db6 . | F5 . . F5 . . Bb5 . | F#5 . . F#5 . . Bb5 . | Db5 . . Db5 . . F5 . | A#4 . . A#4 . . C#5 . | Ab4 . . Ab4 . . Db5 . | Bb4 - - - Db5 - Eb5 - | C5 - - - Eb5 - A5 -', { riff: '. . . . 2 . . . . . 3 . . . . 4', beat: { 0: 'x.....x.........', 4: '........x.......', 2: 'x.x.x.x.x.x.x.x.', 8: '...x..x....x..x.' } }),
    form: 'ABAC',
  },
  // Vendetta: a vending machine hums while it counts; B is after the kick; C is the jackpot. Exact change only
  neon_boss1: {
    bpm: 112, gain: 0.98, key: 3, ins: { bass: 'ne_bass', pad: 'ne_stab', riff: 'ne_arp', lead: 'ne_chip', alt: 'ne_arp' }, crash: '9', pad: '. . x . . . x . . . x . . . x .', turn: { 5: 'x.x.x.x.x.x.x.x.', 6: '........x..x..x.' },
    riff: '0 . 2 . 3 . 2 . 0 . 2 . 4 3 2 .', bass: 'R . . . F . . R R . . . F . T .',
    beat: { 0: 'x.....x.x.......', 1: '....x.......x...', 2: 'x.x.x.x.x.x.x.x.', 5: '..........x.....', 8: '..xx.......x..x.' }, soft: { 8: 'x.x...x.x.x...x.', 0: 'x.......x.......' },
    A: sec('Eb Eb Ab Eb C7 F7 Bb7 Bb7', 'Eb5 . Bb5 . . F6 Eb6 . | G5 . Eb5 . Bb4 . . . | Ab4 . Eb5 . . Bb5 Ab5 . | G5 . Bb5 . Eb5 . . . | E5 . G5 . . C6 Bb5 . | A5 . C6 . . Eb6 C6 . | D6 . Bb5 . F5 . Ab5 . | D5 . F5 . Bb5 . . .'),
    B: sec('Cm G7 Cm F7 Cm G7 Ab Bb7', 'C5 C5 . Eb5 G5 . Eb5 . | B4 B4 . D5 F5 . D5 . | C5 C5 . Eb5 G5 . C6 . | A5 - - G5 F5 - Eb5 - | Eb5 Eb5 . G5 C6 . G5 . | D5 D5 . F5 B5 . G5 . | C6 - - Bb5 Ab5 - Eb5 - | D5 . F5 . Ab5 . Bb5 .', { ins: { lead: 'ne_wave', alt: 'ne_wave' }, riff: '0 0 . 0 0 . 2 . 0 0 . 0 3 . 2 .', bass: 'R R . R R . R . R R . R F . T .', beat: { 0: 'x..x..x.x..x....', 4: '....x.......x...', 2: 'xoxoxoxoxoxoxoxo', 6: '..............x.' } }),
    C: sec('Eb Db Eb Db Eb Db Bb7 Bb7', 'G5 Bb5 Eb6 Bb5 G5 Bb5 Eb6 - | F5 Ab5 Db6 Ab5 F5 Ab5 Db6 - | Eb5 G5 Bb5 G5 Eb5 G5 Bb5 - | Db5 F5 Ab5 F5 Db5 F5 Ab5 - | G5 - - - Bb5 - Eb6 - | F6 - - Eb6 Db6 - Ab5 - | D6 . Bb5 . Ab5 . F5 . | D5 . F5 . Ab5 . D6 .', { beat: { 0: 'x...x...x...x...', 1: '....x.......x...', 3: '..x...x...x...x.', 2: 'x.x.x.x.x.x.x.x.', 5: 'x.......x.......' } }),
    form: 'ABAC',
  },
  // DJ Overdrive: 128, four to the floor, every beat is .46875 s and he hits on it; B takes the floor away, C is the drop
  neon_boss2: {
    bpm: 128, gain: 1.59, key: -4, ins: { bass: 'ne_bass', pad: 'ne_stab', riff: 'ne_arp', lead: 'ne_wave', alt: 'ne_arp' }, crash: '9', pad: '. . x . . . x . . . x . . . x .', turn: { 4: 'x...x...x.x.xxxx', 7: 'x...............' },
    riff: '0 . 3 . . 2 . 3 0 . 3 . . 4 . 2', bass: '. . R . . . R . . . R . . . O .',
    beat: { 0: 'x...x...x...x...', 1: '....x.......x...', 3: '..x...x...x...x.', 2: 'xoxoxoxoxoxoxoxo' }, soft: { 8: 'x...x...x...x...', 2: '..x...x...x...x.' },
    A: sec('Fm Db Ab Eb Fm Db Bbm C', 'F4 - . C5 - . G5 - F5 - - . C5 . Eb5 . | F5 - - . Db5 . F5 . Ab5 - - . F5 . . . | Ab4 - . Eb5 - . Bb5 - Ab5 - - . Eb5 . . . | G5 - - . Eb5 . G5 . Bb5 - - . G5 . . . | C6 - . Ab5 - . F5 - C5 - - . F5 . Ab5 . | Db6 - . Ab5 - . F5 - Db5 - - . F5 . Ab5 . | Bb5 - . F5 - . Db5 - F5 - - . Bb5 . Db6 . | C6 - - - G5 - - - E5 - - - . . . .'),
    B: sec('Db Eb Fm Fm Db Eb C C7', 'Ab5 - - - F5 - - - | G5 - - - Bb5 - - - | Ab5 - - - C6 - - - | F5 - - - - - - . | Ab5 - - - Db6 - - - | Bb5 - - - Eb6 - - - | E6 - - - C6 - - - | Bb5 . G5 . E5 . C5 .', { ins: { pad: 'ne_haze', lead: 'ne_wave', alt: 'ne_wave' }, pad: 'x', riff: '0 1 2 3 4 3 2 1 0 1 2 3 4 5 4 3', bass: 'R - - - - - - - - - - - - - - -', beat: { 0: 'x.......x.......', 1: '............x...', 2: '..x...x...x...x.', 8: 'x...x...x...x...' } }),
    C: sec('Fm Fm Db Eb Fm Fm Db C', 'F5 F5 . F5 . . Ab5 . F5 . . C5 . . Eb5 . | F5 F5 . F5 . . Ab5 . C6 . . Ab5 . . F5 . | F5 F5 . F5 . . Ab5 . F5 . . Db5 . . Ab4 . | G5 G5 . G5 . . Bb5 . G5 . . Eb5 . . Bb4 . | C6 C6 . C6 . . Eb6 . C6 . . Ab5 . . F5 . | Ab5 Ab5 . Ab5 . . C6 . F6 . . C6 . . Ab5 . | Db6 Db6 . Db6 . . F6 . Db6 . . Ab5 . . F5 . | C6 . . G5 . . E5 . C5 . . . . . . .', { bass: '. R R R . R R R . R R R . R O R', beat: { 0: 'x...x...x...x...', 1: '....x.......x...', 3: '..x...x...x...x.', 2: 'x.xxx.xxx.xxx.xx', 6: '..............x.' } }),
    form: 'ABCAC',
  },
  // Redline: no brakes; in B he shifts up, half a step every two bars
  neon_boss3: {
    bpm: 126, gain: 1.11, key: -5, ins: { bass: 'ne_growl', pad: 'ne_haze', riff: 'ne_arp', lead: 'ne_wave', alt: 'ne_arp' }, crash: '9', turn: { 6: 'x..x..x..x..xxxx', 7: 'x...............' },
    riff: '0 . . 3 . . 2 . . 3 . . 4 . 3 .', bass: 'R . O R . O R . O R . O R . F O',
    beat: { 0: 'x.....x.x.x.....', 4: '....x.......x...', 2: 'x.x.x.x.x.x.x.x.', 3: '..............x.' }, soft: { 2: 'x.o.x.o.x.o.x.o.', 8: '...x..x....x..x.' },
    A: sec('Em Em C D Em Em F B7', 'E5 - . B5 - . F#6 . E6 - - . B5 . . . | G5 - - . E5 . G5 . B5 - - - - - . . | C5 - . G5 - . D6 . C6 - - . G5 . . . | A5 - - . F#5 . A5 . D6 - - - - - . . | E6 - - D6 B5 - G5 - | B5 - - A5 G5 - E5 - | A5 - - G5 F5 - C5 - | D#5 - F#5 - A5 - B5 -'),
    B: sec('Em Em Fm Fm F#m F#m G B7', 'E5 . E5 G5 . E5 B5 . | G5 . G5 B5 . G5 E6 . | F5 . F5 Ab5 . F5 C6 . | Ab5 . Ab5 C6 . Ab5 F6 . | F#5 . F#5 A5 . F#5 C#6 . | A5 . A5 C#6 . A5 F#6 . | G5 - B5 - D6 - - . | D#6 - - - B5 - A5 -', { riff: '0 0 . 0 0 . 2 . 0 0 . 0 0 . 3 .', beat: { 0: 'x...x...x...x...', 4: '....x.......x...', 2: 'xoxoxoxoxoxoxoxo', 8: '..x...x...x...x.' } }),
    C: sec('C D Em G C D B7 B7', 'G5 - - - - - E5 - | A5 - - - - - F#5 - | B5 - - - - - G5 - | D6 - - - B5 - - . | E6 - - D6 C6 - G5 - | D6 - - C6 A5 - F#5 - | F#5 - A5 - B5 - D#6 - | F#6 - - - D#6 - B5 -', { riff: '0 2 3 4 3 2 3 4 0 2 3 4 3 2 3 4', beat: { 0: 'x...x...x...x...', 1: '....x.......x...', 3: '..x...x...x...x.', 2: 'x.x.x.x.x.x.x.x.' } }),
    form: 'AABAC',
  },
  // The Admin, the Screen: he logs you off, slowly, from very high up; C is the scan
  neon_king1: {
    bpm: 103, gain: 1.16, key: 4, ins: { bass: 'ne_growl', pad: 'ne_haze', riff: 'ne_ping', lead: 'ne_vox', alt: 'ne_ping' }, crash: '9', turn: { 6: '........x...x.xx', 7: 'x...............' },
    riff: '0 . . . 2 . . . 3 . . . 2 . . .', bass: 'R - - - - - . . R - - . F - - .',
    beat: { 0: 'x.....x.........', 4: '........x.......', 2: 'x.x.x.x.x.x.x.x.', 8: '...x..x....x..x.', 6: '..............x.' }, soft: { 8: 'x.....x.x.....x.', 0: 'x.......x.......' },
    A: sec('C#m A F#m G#7 C#m A D G#7', 'C#6 - - - - - D#6 . G#5 - - - C#5 - - - | A4 - - - C#5 - E5 - | F#5 - - - - - G#5 . C#5 - - - F#4 - - - | C5 - - - D#5 - F#5 - | C#6 - - - - - D#6 . G#5 - - - C#5 - - - | E5 - - - A5 - C#6 - | D6 - - - - - E6 . A5 - - - D5 - - - | G#5 - - - F#5 - D#5 -'),
    B: sec('A B C#m C#m A B G# G#', 'E5 - - - C#5 - A4 - | F#5 - - - D#5 - B4 - | G#5 - - - E5 - C#5 - | G#4 - - - - - - . | A5 - - - E5 - C#5 - | B5 - - - F#5 - D#5 - | C6 - - - G#5 - D#5 - | C5 - D#5 - G#5 - - .', { ins: { lead: 'ne_wave', alt: 'ne_wave' }, riff: '0 . 2 . 3 . 2 . 4 . 3 . 2 . 3 .', beat: { 0: 'x...x...x...x...', 1: '....x.......x...', 2: '..x...x...x...x.', 8: 'x..x..x..x..x..x' } }),
    C: sec('C#m D C#m D C#m D D#dim7 G#7', 'G#5 . G#5 . . . G#5 . | A5 . A5 . . . A5 . | C#6 . C#6 . . . C#6 . | D6 . D6 . . . D6 . | C#6 - G#5 - E5 - C#5 - | D6 - A5 - F#5 - D5 - | D#6 - C6 - A5 - F#5 - | F#5 - D#5 - C5 - G#4 -', { riff: '. . . . . . . . 3 . . . 4 . . .', bass: 'R . R . . . R . R . R . . . R .', beat: { 0: 'x.x...x.x.x...x.', 4: '....x.......x...', 8: 'xxxxxxxxxxxxxxxx' } }),
    form: 'ABAC',
  },
  // The Admin, the Avatar: A reads the same from the front and from the back, chords and all; in B everything he says is copied and pasted
  neon_king2: {
    bpm: 115, gain: 1.5, key: 5, ins: { bass: 'ne_growl', pad: 'ne_haze', riff: 'ne_arp', lead: 'ne_wave', alt: 'ne_vox' }, crash: '9', turn: { 6: 'x.....x..x.....x', 4: '....xx....xx....' },
    riff: '0 . 2 3 . 4 . 2 2 . 4 . 3 2 . 0', bass: 'R . R . . R . R R . R . . R . R',
    beat: { 0: 'x...x...x...x...', 1: '....x.......x...', 2: 'x.xx.xx..xx.xx.x', 3: '..x...x...x...x.' }, soft: { 8: 'x..x..x..x..x..x', 0: 'x...............' },
    A: sec('Dsus2 C G Dm Dm G C Dsus2', 'D6 - - E6 A5 - D5 - | E5 - G5 - C6 - - - | B5 - - - G5 - D5 - | F5 - A5 - D6 - - - | D6 - - - A5 - F5 - | D5 - G5 - B5 - - - | C6 - - - G5 - E5 - | D5 - A5 - E6 D6 - -'),
    B: sec('Am Am F F Dm G E7 A7', 'A5 C6 E6 C6 A5 - E5 - | . . . . . . . . | A5 C6 F6 C6 A5 - F5 - | . . . . . . . . | D6 - - E6 F6 - D6 - | D6 - - C6 B5 - G5 - | B5 - D6 - E6 - D6 - | C#6 - - - G5 - E5 -', { riff: '0 1 2 3 0 1 2 3 0 1 2 3 0 1 2 3', bass: 'R - - . R - - . R - - . R - - .', beat: { 0: 'x.......x.......', 4: '....x.......x...', 2: 'x.x.x.x.x.x.x.x.', 8: 'xx..xx..xx..xx..' },
      duo: bars('. . . . . . . . | A5 C6 E6 C6 A5 - E5 - | . . . . . . . . | A5 C6 F6 C6 A5 - F5 - | A5 - - - D6 - A5 - | B5 - - - G5 - D5 - | G#5 - B5 - - - - - | E5 - - - C#5 - - .') }),
    C: sec('Dsus2 Csus2 Bbsus2 Csus2 Dsus2 Csus2 Bbsus2 A', 'D5 . A5 . E6 . D6 . | C5 . G5 . D6 . C6 . | Bb4 . F5 . C6 . Bb5 . | C5 . G5 . D6 . C6 . | D6 . E6 . A5 . D5 . | C6 . D6 . G5 . C5 . | Bb5 . C6 . F5 . Bb4 . | C#5 - E5 - A5 - C#6 -', { riff: '0 . 2 . 3 . 4 . 4 . 3 . 2 . 0 .', bass: 'R . R . R . R . R . R . R . R .', beat: { 0: 'x...x...x...x...', 1: '....x.......x...', 3: '..x...x...x...x.', 2: 'xoxoxoxoxoxoxoxo' } }),
    form: 'ABAC',
  },
  // The Admin, Safe Mode: very small, very fast, very angry; in B he thinks he is still big, C is him stamping on the spot
  neon_king3: {
    bpm: 124, gain: 1.5, key: 2, ins: { bass: 'ne_growl', pad: 'ne_haze', riff: 'ne_arp', lead: 'ne_chip', alt: 'ne_arp' }, crash: '9', turn: { 6: 'x.xx.xx.xx.xx.xx', 4: '........x.x.xxxx' },
    riff: '0 1 2 0 1 2 0 1 2 0 1 2 0 1 2 1', bass: 'R . R . R . R R . R . R . R O .',
    beat: { 0: 'x..x..x.x..x..x.', 4: '....x.......x..x', 2: 'xoxoxoxoxoxoxoxo', 3: '..........x.....' }, soft: { 8: 'x.xxx.x.x.xxx.x.', 0: 'x.......x.......' },
    A: sec('Bm Bm G F#7 Bm Bm Em F#7', 'B5 C#6 F#5 B4 . . B4 B4 B5 . F#5 . B4 . . . | D5 . F#5 . B5 . F#5 . D6 - - . B5 . . . | G5 A5 D5 G4 . . G4 G4 G5 . D5 . G4 . . . | A#4 . C#5 . E5 . C#5 . F#5 - - . E5 . . . | B5 C#6 F#5 B4 B5 C#6 F#5 B4 D6 . B5 . F#5 . . . | D6 . D6 . B5 . B5 . F#5 . F#5 . D5 . D5 . | E6 F#6 B5 E5 . . E5 E5 G5 . B5 . E6 . . . | C#6 . A#5 . F#5 . E5 . C#5 . E5 . F#5 . A#5 .'),
    B: sec('G A Bm F#m G A F# F#7', 'B5 - - - D6 - B5 - | C#6 - - - E6 - C#6 - | D6 - - - F#6 - D6 - | C#6 - - - A5 - - . | B5 - - - D6 - B5 - | C#6 - - - A5 - E5 - | A#5 - C#6 - F#6 - C#6 - | E6 . C#6 . A#5 . F#5 .', { ins: { lead: 'ne_wave', alt: 'ne_wave' }, riff: '0 . 2 . 3 . 4 . 3 . 2 . 3 . 4 .', bass: 'R - - - R - - - F - - - R - - -', beat: { 0: 'x...x...x...x...', 1: '....x.......x...', 3: '..x...x...x...x.', 2: 'x.x.x.x.x.x.x.x.' } }),
    C: sec('Bm C Bm C Bm C F#7 F#7', 'F#5 F#5 F#5 F#5 F#5 . D5 . B4 . . . . . . . | G5 G5 G5 G5 G5 . E5 . C5 . . . . . . . | B5 B5 B5 B5 B5 . F#5 . D5 . F#5 . B5 . . . | C6 C6 C6 C6 C6 . G5 . E5 . G5 . C6 . . . | D6 - B5 - F#5 - B5 - | E6 - C6 - G5 - C6 - | C#6 A#5 F#5 C#6 A#5 F#5 C#6 A#5 F#5 C#6 A#5 F#5 E5 . . . | A#4 - C#5 - E5 - A#5 -', { riff: '. . . . . . . . 0 2 3 . 0 2 3 .', beat: { 0: 'xxxxx...x...x...', 4: '....x.......x...', 6: '........x.x.x.x.', 2: 'x.x.x.x.x.x.x.x.' } }),
    form: 'ABAC',
  },
};
