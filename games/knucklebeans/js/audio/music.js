// All music: original tunes written as data, played note by note by a small look-ahead scheduler. The tunes of the other maps are in tunes/<map>.js and come with the map (audio.tunes(id)).
// Layers by intensity: 0 = bass, pads, shaker · .5 = drums and riff · 1 = lead too.
import { Sketch, SR, hz, seeded, toBuffer } from './synth.js';

const DUR = 1.6;     // held notes are this long and loop

// ---------- instruments: [seconds, release, level, recipe(S, f)]; `loop` ones can be held as long as needed ----------
export const held = (waves, o = {}) => (S, f) => { for (const [wave, mul, vol] of waves) S.tone({ dur: DUR, f: f * mul, wave, vol, a: o.a || .05, hold: DUR, lp: o.lp ? o.lp(f) : 0, vib: o.vib || 0, rate: 5.3 }); };
export const INST = {
  bass: [.9, .08, .5, (S, f) => { S.tone({ dur: .9, f, wave: 'saw', lp: f * 9, lpTo: f * 2, vol: .5, a: .004, curve: 2 }); S.tone({ dur: .9, f, vol: .8, a: .004, curve: 1.6 }); S.click(0, .12, 1200); }],
  sub: [2.4, .2, .5, held([['sine', 1, 1], ['tri', 2.003, .25], ['saw', 1.002, .18]], { a: .03, lp: f => f * 6 }), true],
  pad: [2.4, .7, .13, held([['saw', .995, .5], ['saw', 1.006, .5], ['tri', .5, .5]], { a: .25, lp: f => f * 4 }), true],
  choir: [2.4, .8, .17, (S, f) => { S.voice({ dur: DUR, path: [[0, f], [1, f]], form: [[650, 5, 1], [1080, 7, .7], [2700, 8, .2]], rough: 0, breath: .06, a: .3, hold: DUR }); S.echo(.0137, .9, 1); }, true],
  pluck: [1.1, .25, .42, (S, f) => { S.pluck({ f, dur: 1.1, bright: .65 }); S.tone({ dur: .25, f, vol: .35 }); }],
  marimba: [.7, .2, .42, (S, f) => { S.partials({ f, dur: .7, list: [[1, 1], [3.93, .3, .25], [9.1, .12, .1]], curve: 3 }); S.click(0, .18, 2000); }],
  bell: [2, .8, .3, (S, f) => S.bell(0, f, 1, 2)],
  glass: [1.6, .6, .3, (S, f) => { S.fm({ dur: 1.6, f, ratio: 3.5, index: 1.4, curve: 3.5 }); S.tone({ dur: 1.6, f: f * 1.004, vol: .5, curve: 3 }); }],
  reed: [2.4, .09, .25, held([['square', 1, .55], ['saw', 1.004, .35]], { a: .04, vib: .008, lp: f => f * 3.5 }), true],
  brass: [2.4, .15, .26, (S, f) => { for (const d of [.996, 1.005]) S.tone({ dur: DUR, f: f * d, wave: 'saw', vol: .5, a: .06, hold: DUR, lp: f * 2, lpTo: f * 4, vib: .004, rate: 5 }); }, true],
  whistle: [2.4, .12, .36, held([['sine', 1, 1], ['tri', 1.003, .3], ['sine', 2, .08]], { a: .035, vib: .007 }), true],
  fiddle: [2.4, .12, .25, held([['saw', 1, .6], ['saw', 1.007, .4]], { a: .05, vib: .01, lp: f => f * 5 }), true],
};
export const DRUMS = {
  k: [.8, S => { S.thump({ f: 160, to: 46, dur: .24, drive: 2 }); S.click(0, .35, 1800); }],
  s: [.42, S => { S.noise({ dur: .17, f: 2200, q: .7, vol: 1 }); S.thump({ f: 260, to: 160, dur: .09, vol: .7 }); }],
  h: [.13, S => S.noise({ dur: .045, type: 'hp', f: 7000, vol: 1, curve: 3 })],
  o: [.13, S => S.noise({ dur: .25, type: 'hp', f: 6500, vol: 1 })],
  t: [.7, S => { S.thump({ f: 130, to: 60, dur: .55, drive: 2.4 }); S.noise({ dur: .1, type: 'lp', f: 900, vol: .7 }); }],
  u: [.55, S => { S.thump({ f: 210, to: 110, dur: .3, drive: 1.8 }); S.noise({ dur: .05, f: 1200, vol: .5 }); }],
  c: [.34, S => { S.thump({ f: 420, to: 330, dur: .12, drive: 1 }); S.noise({ dur: .02, f: 2500, q: 1.5, vol: .7 }); }],
  d: [.42, S => { S.thump({ f: 230, to: 170, dur: .2, drive: 1.2 }); S.noise({ dur: .02, f: 1400, q: 1.5, vol: .6 }); }],
  r: [.25, S => S.knock(0, 900, 1)],
  p: [.3, S => { for (const t of [0, .011, .024]) S.noise({ t, dur: .08, f: 1500, q: 1.2 }); }],
  z: [.1, S => S.noise({ dur: .09, f: 5500, q: 1.2, a: .025 })],
  C: [.16, S => { S.noise({ dur: 1.4, type: 'hp', f: 4000, vol: 1, curve: 3 }); S.partials({ f: 370, dur: .9, vol: .15, list: [[1, 1], [2.43, .8], [5.1, .5], [7.7, .4]] }); }],
};

// ---------- tracks ----------
// ch: one chord per bar · lead: notes per bar (8 per 4/4 bar, 6 per 3/4 bar; - holds, . rests)
// riff: chord tones 0 1 2 3(=octave) per step · bass: R root (or the note after the /), F fifth, O octave, T third · beat/soft: drum lanes, 16 steps (12 in 3/4), o = half as loud
// fill: drums of the fill at the end of a section (first time round, second, after B), or turn: own lanes for that bar · crash: drum that opens the third section
// pad: when the chord is struck ('. x x', like the bass) · duo: a second voice, written like the lead · a section can have its own riff, bass, beat, soft, pad, turn and ins
export const sec = (ch, lead, more) => ({ ch: ch.split(' '), lead: lead.split('|').map(b => b.trim().split(/\s+/)), ...more });
export const TRACKS = {
  lobby: {
    bpm: 94, swing: .2, key: 5, floor: .8, ins: { bass: 'bass', pad: 'pad', riff: 'marimba', lead: 'whistle', alt: 'pluck' },
    riff: '. 1 . 2 . . 3 . . 2 . 1 . . 2 .', bass: 'R . . R . . F . O . . F . R . .',
    beat: { k: 'x......x..x.....', p: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', r: '..........x...x.' }, soft: { z: '..x...x...x...x.' },
    A: sec('Fmaj7 Dm7 Gm7 C Fmaj7 Am7 Bbmaj7 C', 'A4 - C5 - E5 - D5 C5 | D5 - - . F4 A4 - . | Bb4 - D5 - F5 E5 D5 - | E5 - C5 - . . G4 A4 | A4 - C5 - A5 - G5 E5 | G5 - E5 - C5 - - . | D5 F5 - A5 - F5 D5 - | C5 - - - . . . .'),
    B: sec('Bbmaj7 Am7 Gm7 Fmaj7 Bbmaj7 Am7 Gm7 C', 'D5 . D5 F5 - D5 A4 - | C5 . C5 E5 - C5 G4 - | Bb4 - A4 G4 - Bb4 D5 - | C5 - A4 - - . F4 A4 | D5 . D5 F5 - A5 F5 - | E5 . E5 G5 - E5 C5 - | D5 - Bb4 - F5 - D5 - | E5 - G5 - C5 - - .'),
    form: 'AABA',
  },
  r1: {
    bpm: 126, gain: 1.1, key: 2, ins: { bass: 'bass', pad: 'pad', riff: 'pluck', lead: 'whistle', alt: 'brass' },
    riff: '0 . 2 1 3 . 2 . 0 . 2 1 3 2 1 .', bass: 'R . . . R . F . R . . . O . F .',
    beat: { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.xx', u: '..............x.' }, soft: { z: 'x.x.x.x.x.x.x.x.' },
    A: sec('D G A D Bm G A A', 'F#5 - A5 - D5 E5 F#5 - | G5 - - F#5 E5 - D5 - | E5 - A4 - C#5 E5 A5 - | F#5 - - - . . D5 E5 | F#5 - B5 - A5 - F#5 D5 | G5 - B5 - - A5 G5 - | A5 - E5 - F#5 G5 A5 - | E5 - - - . A4 B4 C#5'),
    B: sec('G D Em Bm G D Asus A', 'B4 D5 G5 - F#5 - D5 - | A4 D5 F#5 - E5 - D5 - | G5 - F#5 E5 - G5 B5 - | A5 - F#5 - - - . . | B4 D5 G5 - B5 - A5 G5 | F#5 - A5 - D6 - A5 - | B5 - A5 - G5 - F#5 - | E5 - - - A4 B4 C#5 E5'),
    form: 'AABA',
  },
  r2: {
    bpm: 108, gain: 1.1, swing: .12, key: -5, ins: { bass: 'bass', pad: 'pad', riff: 'marimba', lead: 'reed', alt: 'whistle' },
    riff: '0 . . 2 . . 1 . 3 . . 2 . 1 . .', bass: 'R . . R . . O . . R . . F . T .',
    beat: { t: 'x.........x.....', c: '...x..x..x..x.x.', d: '..x.....x.....x.', r: '....x.......x...' }, soft: { z: 'x.xxx.xxx.xxx.xx', d: 'x.......x.......' },
    A: sec('Em Em A Em Em G A Em', 'E5 - - G5 F#5 E5 B4 - | . . B4 D5 E5 - - . | C#5 - E5 - A5 - G5 E5 | E5 - - - . . . . | E5 - G5 - B5 - A5 G5 | B5 - A5 G5 - D5 - . | C#5 - E5 F#5 E5 C#5 A4 - | B4 - E5 - - - . .'),
    B: sec('C D Em Em C D Bm Bm', 'G5 - - E5 G5 - C6 - | A5 - - F#5 - D5 - . | B5 A5 G5 - E5 - B4 - | E5 - - - . B4 D5 E5 | G5 - - E5 G5 - C6 - | D6 - C6 A5 - F#5 - . | B5 - A5 F#5 - D5 E5 F#5 | B4 - - - - - . .'),
    form: 'AABA',
  },
  r3: {
    bpm: 132, key: 2, ins: { bass: 'sub', pad: 'pad', riff: 'glass', lead: 'bell', alt: 'glass' },
    riff: '0 1 2 3 4 3 2 1 0 1 2 3 4 3 2 1', bass: 'R - - - - - - - . . . . F - . .',
    beat: { k: 'x.........x.....', s: '........x.......', h: 'x.x.x.x.x.x.x.x.', o: '..............x.' }, soft: { z: '....x.......x...' },
    A: sec('Bm G D A Bm G Em F#', 'F#5 - - - D5 - B4 - | G5 - - - - - D5 - | F#5 - - - A5 - - - | E5 - - - - - . . | F#5 - - - B5 - F#5 - | D6 - - - B5 - G5 - | B5 - - - G5 - E5 - | C#5 - - - F#5 - - -'),
    B: sec('G A F#m Bm G A F# F#', 'B5 - A5 - G5 - D5 - | C#6 - - - A5 - E5 - | A5 - F#5 - C#5 - F#5 - | D6 - - - B5 - . . | D6 - B5 - G5 - B5 - | E6 - - - C#6 - A5 - | F#5 - A#5 - C#6 - - - | F#6 - - - - - . .'),
    form: 'AABA',
  },
  r4: {
    bpm: 90, key: 3, ins: { bass: 'sub', pad: 'choir', riff: 'marimba', lead: 'brass', alt: 'fiddle' },
    riff: '0 . 0 1 . 0 2 . 0 . 0 1 . 0 3 2', bass: 'R - - - . . R . R - - - . . F .',
    beat: { t: 'x..x..x.x...x...', u: '..........x...xx', s: '....x.......x...', h: '..x...x...x...x.' }, soft: { t: 'x...............' },
    A: sec('Cm Cm Ab Ab Fm Cm Ab G', 'C5 - - - G4 - - - | C5 - D5 - Eb5 - - - | C5 - - - Eb5 - - - | Ab5 - - - G5 - Eb5 - | F5 - - - Ab5 - - - | G5 - - Eb5 C5 - - - | Ab4 - C5 - Eb5 - Ab5 - | G5 - - - - - . .'),
    B: sec('Fm G Cm Cm Ab Bb G G', 'C5 - F5 - Ab5 - C6 - | B5 - - - G5 - D5 - | Eb5 - - - G5 - C6 - | - - - - . . G5 - | Ab5 - - G5 Ab5 - C6 - | Bb5 - - Ab5 Bb5 - D6 - | B5 - - - D6 - - - | G5 - - - - - . .'),
    form: 'AABA',
  },
  boss1: {
    bpm: 150, key: -2, ins: { bass: 'bass', pad: 'pad', riff: 'marimba', lead: 'reed', alt: 'brass' },
    riff: '0 . 2 . 1 . 2 . 0 . 2 . 3 . 2 1', bass: 'R . F . R . F . R . F . O . T .',
    beat: { k: 'x...x...x...x...', s: '....x.......x..x', h: '..x...x...x...x.', r: 'x..x..x.....x.x.' }, soft: { r: '..x...x...x...x.' },
    A: sec('Gm Gm Eb D Gm Gm Cm D', 'G5 . G5 Bb5 D5 . . . | G5 . G5 Bb5 C#6 D6 - . | Eb6 . D6 . C6 . Bb5 . | A5 - F#5 - D5 - . . | G5 . Bb5 . D6 . C#6 D6 | Bb5 - G5 - . D5 E5 F#5 | C6 . C6 . Eb6 . C6 . | D6 - - C6 A5 - F#5 -'),
    B: sec('Bb F Gm Gm Eb F D D', 'D5 F5 Bb5 - F5 - D5 - | C5 F5 A5 - F5 - C5 - | D5 G5 Bb5 D6 - . Bb5 . | G5 . . G5 G5 . . . | Eb5 G5 Bb5 - G5 - Eb6 - | F5 A5 C6 - A5 - F6 - | D6 . C#6 . C6 . B5 . | A5 - A5 - D5 - . .'),
    form: 'AABA',
  },
  boss2: {
    bpm: 138, key: 5, ins: { bass: 'bass', pad: 'choir', riff: 'marimba', lead: 'fiddle', alt: 'reed' },
    riff: '0 0 . 0 2 . 0 . 0 0 . 0 3 . 2 .', bass: 'R . R . . R . R R . R . F . O .',
    beat: { t: 'x..x..x...x..x..', u: '..x.....x...x.xx', c: 'x.xx..x.x.xx..x.', p: '....x.......x...' }, soft: { d: 'x..x..x.x..x..x.' },
    A: sec('Dm Dm C Dm Dm Bb C Dm', 'D5 - D5 F5 - D5 A5 - | G5 F5 D5 - . C5 D5 - | E5 - E5 G5 - E5 C6 - | A5 - - - D5 - . . | D5 - F5 - A5 - D6 - | D6 - Bb5 - F5 - Bb5 - | C6 - Bb5 A5 G5 - E5 - | D5 - - D5 D5 - . .'),
    B: sec('Gm Gm Dm Dm Bb C A A', 'Bb5 - A5 G5 - D5 G5 - | Bb5 - C6 Bb5 A5 G5 - . | A5 - G5 F5 - D5 F5 - | A5 - - F5 D5 - . . | F5 - Bb5 - D6 - F6 - | E6 - C6 - G5 - C6 - | C#6 - - A5 E5 - A5 - | C#6 - E6 - A5 - - .'),
    form: 'AABA',
  },
  boss3: {
    bpm: 172, gain: 1.45, beats: 3, key: 0, ins: { bass: 'bass', pad: 'pad', riff: 'glass', lead: 'fiddle', alt: 'bell' },
    riff: '. . . . 1 2 . . 1 2 . .', bass: 'R . . . . . . . . . F .',
    beat: { k: 'x...........', r: '....x...x...', h: '..x...x...x.', o: '..........x.' }, soft: { z: '....x...x...' },
    A: sec('Am Am Dm Am E E Am E', 'A5 - - - C6 E6 | E6 - - - D#6 E6 | F6 - E6 - D6 - | C6 - - - A5 - | B5 - - - G#5 B5 | D6 - - - C6 B5 | C6 - E6 - A6 - | G#6 - - - . .'),
    B: sec('F G C Am Dm Am E Am', 'A5 - C6 - F6 - | G6 - - F6 D6 - | E6 - - - G5 C6 | E6 - C6 - A5 - | F5 - A5 - D6 F6 | E6 - - - C6 A5 | B5 - G#5 - E5 G#5 | A5 - - - - -'),
    form: 'AABA',
  },
  king1: {
    bpm: 72, key: 5, ins: { bass: 'sub', pad: 'choir', riff: 'bell', lead: 'brass', alt: 'choir' },
    riff: '0 . . . . . . . 2 . . . . . . .', bass: 'R - - - - - - - R - - - . . R .',
    beat: { t: 'x.......x.....x.', s: '........x.......', u: '............x.xx' }, soft: { t: 'x...............' },
    A: sec('Dm Bb Gm A Dm Bb Eb A', 'D4 - - - A4 - - - | Bb4 - - - F4 - - - | G4 - - - Bb4 - D5 - | C#5 - - - - - . . | D5 - - - F5 - A5 - | Bb5 - - - A5 - F5 - | G5 - - - Eb5 - Bb4 - | A4 - - - C#5 - E5 -'),
    B: sec('Gm Dm Bb F Gm Dm A A', 'Bb4 - D5 - G5 - - - | A5 - - - F5 - D5 - | D5 - F5 - Bb5 - - - | A5 - - - - - C6 - | D6 - - - Bb5 - G5 - | F5 - - - D5 - A4 - | C#5 - E5 - A5 - C#6 - | E6 - - - - - . .'),
    form: 'AABA',
  },
  king2: {
    bpm: 152, key: -5, ins: { bass: 'bass', pad: 'choir', riff: 'pluck', lead: 'brass', alt: 'fiddle' },
    riff: '0 2 3 2 0 2 3 2 1 2 3 2 1 2 4 2', bass: 'R . R R . R R . R . R R . R O F',
    beat: { k: 'x.....x.x.x.....', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx', t: 'x.......x.......', u: '..........x...xx' }, soft: { t: 'x.......x.......' },
    A: sec('Em C G D Em C D B', 'B4 - - E5 - - G5 - | G5 - F#5 E5 - - C5 E5 | D5 - - G5 - - B5 - | A5 - - - F#5 - D5 - | E5 - - B5 - - G5 - | E6 - D6 C6 - - G5 - | A5 - - D6 - - F#6 - | F#6 - D#6 - B5 - - .'),
    B: sec('C D Em Em Am C B B', 'E5 G5 C6 - - B5 C6 - | F#5 A5 D6 - - C6 D6 - | E6 - - - B5 - G5 - | B5 - G5 - E5 - . . | A5 - C6 - E6 - A6 - | G6 - E6 - C6 - G5 - | B5 - - - D#6 - - - | F#6 - - - B5 B5 B5 -'),
    form: 'AABA',
  },
  king3: {
    bpm: 172, gain: .85, key: -3, ins: { bass: 'bass', pad: 'choir', riff: 'glass', lead: 'fiddle', alt: 'brass' },
    riff: '0 1 2 0 1 2 0 1 3 2 1 3 2 1 4 3', bass: 'R R O R R R O R R R O R F F O F',
    beat: { k: 'x..x..x.x..x..x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', t: 'x...x...x...x...', p: '....x.......x.x.' }, soft: { t: 'x...x...x...x...' },
    A: sec('F#m F#m D E F#m A D C#', 'F#5 - A5 - C#6 - F#6 - | E6 - C#6 A5 - F#5 G#5 A5 | D6 - - A5 F#5 - D6 - | E6 - - B5 G#5 - E6 - | F#6 - - E6 C#6 - A5 - | A6 - - G#6 E6 - C#6 - | D6 - F#6 - A6 - F#6 - | F6 - - - C#6 - G#5 -'),
    B: sec('Bm C# F#m F#m D E C# C#', 'B5 D6 F#6 - D6 - B5 - | C#6 F6 G#6 - F6 - C#6 - | F#6 - C#6 - A5 - C#6 - | F#6 F#6 . F#6 . E6 F#6 - | A6 - - F#6 D6 - A5 - | B6 - - G#6 E6 - B5 - | C#6 - F6 - G#6 - C#7 - | C#7 - - - G#6 - F6 -'),
    form: 'AABA',
  },
  win: {
    bpm: 112, key: 0, floor: 1, ins: { bass: 'bass', pad: 'pad', riff: 'pluck', lead: 'brass', alt: 'whistle' },
    riff: '0 . 1 . 2 . 3 . 2 . 1 . 2 . 3 .', bass: 'R . . . F . . . O . . . F . . .',
    beat: { k: 'x.......x.......', p: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' }, soft: { z: '..x...x...x...x.' },
    I: sec('C F G C', 'G4 G4 G4 C5 - E5 G5 - | A5 - - F5 A5 - C6 - | B5 - G5 - B5 - D6 - | C6 - - - - - . .', { beat: { k: 'x...x...x...x.x.', s: '....x.......xxxx', C: 'x...............' } }),
    A: sec('C Am F G C Am Dm G', 'E5 - - G5 - C6 - . | C6 - A5 - E5 - - . | F5 - A5 - C6 - A5 - | G5 - - - - - . . | E5 - G5 - E6 - D6 C6 | A5 - C6 - E6 - - . | D6 - A5 - F5 - A5 - | G5 - B5 - D6 - - .'),
    intro: 'I', form: 'AA',
  },
  lose: {
    bpm: 82, swing: .1, key: 5, floor: 1, ins: { bass: 'bass', pad: 'pad', riff: 'marimba', lead: 'whistle', alt: 'pluck' },
    riff: '0 . . . 2 . . . 1 . . . 2 . . .', bass: 'R . . . . . . . F . . . . . . .',
    beat: { k: 'x.......x.......', r: '....x.......x...' }, soft: { z: '....x.......x...' },
    I: sec('Dm Bbm F C', 'A5 - - G5 F5 - D5 - | F5 - - - Db5 - - - | C5 - F5 - A5 - - - | G5 - - - - - . .'),
    A: sec('F Am Bb C F Dm Gm C', 'A4 - C5 - F5 - - . | E5 - - - C5 - - . | D5 - F5 - Bb5 - A5 - | G5 - - - . . . . | A4 - C5 - A5 - G5 F5 | F5 - - - D5 - - . | Bb4 - D5 - G5 - F5 - | E5 - - - C5 - - .'),
    intro: 'I', form: 'AA',
  },
  // the wheel that picks a map: I bars 1-4 (0-3 s) pizzicato on tiptoe, bars 5-6 (3-4.5 s) one trembling chord, then the gallop (it begins when the bean pulls: js/world/wheel.js), D minor (A, 6 s) and from 10.5 s D major; it goes round from the gallop
  wheel: {
    bpm: 160, gain: .82, beats: 2, key: 2, floor: 1, ins: { bass: 'bass', pad: 'pad', riff: 'marimba', lead: 'fiddle', alt: 'fiddle' }, turn: { s: 'oooxxxxx' },
    riff: '0 . 0 0 2 . 2 1', bass: 'R . R R R . R F', beat: { t: 'x.oox.oo', k: 'x...x...', h: 'x.xxx.xx' }, soft: { r: 'x.x.x.x.' },
    I: sec('Dm Dm Dm A7 G#dim7 G#dim7', 'D4 . F4 . | A4 . G#4 A4 | D4 . F4 . | Bb4 A4 E4 . | D5 F5 G#4 B4 D5 F5 G#4 B4 D5 F5 G#4 B4 D5 F5 G#4 B4 | G#5 B5 D5 F5 G#5 B5 D5 F5 G#5 B5 D5 F5 G#5 B5 D5 F5', { ins: { lead: 'pluck', alt: 'fiddle' }, pad: '.', riff: '. .', bass: 'R - - -', beat: { r: 'x.......' },
      duo: sec('', '. . . . | . . . . | . . . . | . . . . | G#4 D5 F4 B4 G#4 D5 F4 B4 G#4 D5 F4 B4 G#4 D5 F4 B4 | D5 G#5 B4 F5 D5 G#5 B4 F5 D5 G#5 B4 F5 D5 G#5 B4 F5').lead }),
    A: sec('Dm Dm Bb C Dm Dm Gm A7', 'D5 D5 D5 D5 D5 D5 D5 D5 | D5 D5 D5 D5 D5 D5 D5 D5 | F5 F5 F5 F5 F5 F5 F5 F5 | G5 G5 G5 G5 G5 G5 G5 G5 | A5 A5 A5 A5 A5 A5 A5 A5 | A5 A5 A5 A5 A5 A5 A5 A5 | Bb5 Bb5 Bb5 Bb5 Bb5 Bb5 Bb5 Bb5 | C#6 C#6 C#6 C#6 C#6 C#6 C#6 C#6'),
    B: sec('D D G A D Bm G A7', 'F#5 F#5 F#5 F#5 F#5 F#5 F#5 F#5 | A5 A5 A5 A5 A5 A5 A5 A5 | B5 B5 B5 B5 B5 B5 B5 B5 | C#6 C#6 C#6 C#6 C#6 C#6 C#6 C#6 | D6 D6 D6 D6 D6 D6 D6 D6 | D6 D6 D6 D6 D6 D6 D6 D6 | B5 B5 B5 B5 D6 D6 D6 D6 | E6 E6 E6 E6 E6 E6 E6 E6', { beat: { t: 'x.xxx.xx', k: 'x...x...', s: '..xo..xx', h: 'x.x.x.x.' } }),
    intro: 'I', form: 'ABBB',
  },
};

// ---------- notes ----------
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const CHORDS = { m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], add9: [0, 2, 4, 7], sus: [0, 5, 7], sus2: [0, 2, 7], dim: [0, 3, 6], dim7: [0, 3, 6, 9], aug: [0, 4, 8] };
const pitch = (r, acc) => (PC[r] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0) + 12) % 12;
const midi = n => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
/** 'Dm7', 'A7/C#': root, tones above it, and what the bass plays: R lowest note, T next one above it, F the one next to a fifth */
function chord(name) {
  const [, r, acc, q, b, bacc] = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(name), root = pitch(r, acc), iv = CHORDS[q] || [0, 4, 7], low = b ? pitch(b, bacc) : root;
  const up = iv.map(k => (root + k - low + 12) % 12).sort((x, y) => x - y);
  return { root, iv, low, steps: { R: 0, O: 12, T: up.find(k => k > 2), F: up.reduce((x, y) => Math.abs(y - 7) < Math.abs(x - 7) ? y : x) } };
}

const cache = new Map();
function sample(ctx, name, m) {
  const key = name + m; let b = cache.get(key);
  if (b) return b;
  const S = new Sketch(m + name.length * 131);
  if (name.length === 1) DRUMS[name][1](S); else INST[name][3](S, hz(m));
  const d = S.done(), loop = INST[name]?.[4];
  let from = 0, to = 0;
  if (loop) {                      // cross-fade the end into what came before the loop start
    from = SR * .6; to = SR * 1.5;
    const n = SR * .25;
    for (let i = 0; i < n; i++) { const k = i / n; d[to - n + i] = d[to - n + i] * Math.cos(k * Math.PI / 2) + d[from - n + i] * Math.sin(k * Math.PI / 2); }
  }
  b = { buf: toBuffer(ctx, d), from: from / SR, to: to / SR };
  cache.set(key, b);
  return b;
}

/** one playing track: pump(until) puts every note before that time on the clock */
export class Player {
  constructor(ctx, name, out, when, intensity) {
    this.ctx = ctx; this.def = TRACKS[name]; this.name = name; this.queue = []; this.bar = 0; this.next = when; this.r = seeded(11);
    this.out = ctx.createGain(); this.out.connect(out);
    this.mix = ctx.createGain(); this.mix.gain.value = this.def.gain || 1; this.mix.connect(this.out);
    this.layers = [0, 1, 2, 3].map(() => { const g = ctx.createGain(); g.connect(this.mix); return g; });
    this.intensity(intensity, true);
  }

  intensity(x, now) {
    x = Math.max(x, this.def.floor || 0);
    const step = (a, b) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
    const g = [1, step(.15, .5), step(.2, .55), step(.6, .95)];
    this.layers.forEach((l, i) => { if (now) l.gain.value = g[i]; else l.gain.setTargetAtTime(g[i], this.ctx.currentTime, .5); });
  }

  /** every sample the track will ask for, so that they can be drawn before they are due */
  jobs() {
    const { bar, next, queue } = this, want = new Map();
    this.queue = [];
    const bars = (this.def.intro ? this.def[this.def.intro].ch.length : 0) + this.def.form.length * 16;     // twice round: the second time the partner instrument plays
    for (let i = 0; i < bars; i++) this.build();
    for (const n of this.queue) want.set(n.ins + n.m, n);
    Object.assign(this, { bar, next, queue });
    return [...want.values()].map(n => () => sample(this.ctx, n.ins, n.m));
  }

  pump(until) {
    const now = this.ctx.currentTime;
    if (this.next < now - .5) { this.next = now + .05; this.queue.length = 0; }
    for (;;) {
      if (!this.queue.length) { if (this.next >= until) return; this.build(); }
      if (this.queue[0].t >= until) return;
      this.play(this.queue.shift());
    }
  }

  play({ t, ins, m, len, vel, layer }) {
    if (t < this.ctx.currentTime - .02) return;
    const { buf, from, to } = sample(this.ctx, ins, m), src = this.ctx.createBufferSource(), g = this.ctx.createGain();
    const drum = ins.length === 1, rel = drum ? .05 : INST[ins][1], v = vel * (drum ? DRUMS[ins][0] : INST[ins][2]) * (.93 + this.r() * .12);
    src.buffer = buf;
    if (to) { src.loop = true; src.loopStart = from; src.loopEnd = to; }
    g.gain.setValueAtTime(v, t);
    const end = t + (drum ? buf.duration : len);
    g.gain.setTargetAtTime(0, end, rel / 4);
    src.connect(g).connect(this.layers[layer]);
    src.start(t); src.stop(end + rel);
    src.onended = () => g.disconnect();
  }

  build() {
    const d = this.def, beats = d.beats || 4, dur = beats * 60 / d.bpm, t0 = this.next;
    const intro = d.intro ? d[d.intro].ch.length : 0, len = d.form.length * 8;
    let S, i, loop = 0, name;
    if (this.bar < intro) { name = d.intro; S = d[name]; i = this.bar; }
    else { const k = this.bar - intro; loop = k / len | 0; name = d.form[(k % len) / 8 | 0]; S = d[name]; i = k % 8; }
    const part = (this.bar - intro) % len / 8 | 0, ch = chord(S.ch[i]), q = this.queue, I = { ...d.ins, ...S.ins };
    const add = (pos, ins, m, l, vel, layer) => q.push({ t: t0 + pos * dur, ins, m, len: l * dur, vel, layer });
    const tone = k => ch.iv[k % ch.iv.length] + 12 * (k / ch.iv.length | 0), on = (j, n) => j * beats % n === 0;   // on: this step is a beat
    const line = (steps, fn) => steps.forEach((s, j) => { if (s === '.' || s === '-') return; let l = 1; while (steps[j + l] === '-') l++; fn(s, j, l, steps.length); });   // '.' rests, '-' holds the note before

    // pad: close voicing around middle C
    line((S.pad || d.pad || 'x').split(' '), (s, j, l, n) => { for (const iv of ch.iv) add(j / n, I.pad, 53 + (ch.root + iv - 5 + 24) % 12, l / n * .98, on(j, n) ? 1 : .8, 0); });
    line((S.bass || d.bass).split(' '), (s, j, l, n) => add(j / n, I.bass, 36 + (ch.low + 8) % 12 - 8 + ch.steps[s], l / n * .95, 1, 0));

    // riff: every second time round it starts half a bar later
    const riff = (S.riff || d.riff).split(' '), shift = loop % 2 ? riff.length / 2 : 0;
    riff.forEach((_, j) => {
      const s = riff[(j + shift) % riff.length];
      if (s === '.') return;
      const sw = d.swing && j % 2 ? d.swing / riff.length : 0;
      add(j / riff.length + sw, I.riff, 60 + ch.root - (ch.root > 6 ? 12 : 0) + tone(+s), .9 / riff.length * 2, on(j, riff.length) ? .9 : .7, 2);
    });

    // drums, with a fill at the end of every section
    const turn = i === 7 && (S.turn || d.turn), fill = i === 7 && !turn;
    for (const [lanes, layer] of [[S.beat || d.beat, 1], [S.soft || d.soft, 0], [turn || {}, 1]]) for (const lane in lanes) {
      const p = lanes[lane];
      for (let j = 0; j < p.length; j++) {
        if (p[j] !== 'x' && p[j] !== 'o') continue;
        const sw = d.swing && j % 4 === 2 ? d.swing / p.length * 2 : 0;
        add(j / p.length + sw, lane, 60, .1, (on(j, p.length) ? 1 : .75) * (p[j] === 'o' ? .5 : 1), layer);
      }
    }
    if (fill) for (let j = 0; j < 4; j++) add(.75 + j / 16, (d.fill || 'dtu')[name === 'B' ? 2 : loop % 2], 60, .1, .5 + j * .16, 1);
    if (i === 0 && part > 1) add(0, d.crash || 'C', 60, .1, 1, 1);

    // lead: the third section's partner instrument takes over every other time; the first round of A rests half
    const alt = (loop + (part === 1 ? 1 : 0)) % 2 === 1, voices = alt ? [I.alt, I.lead] : [I.lead, I.alt];
    const rest = name !== d.intro && loop % 2 === 1 && part === 0 && i < 4;
    if (!rest) [S.lead, S.duo].forEach((v, k) => v && line(v[i], (s, j, l, n) => add(j / n + (d.swing && j % 2 ? d.swing / n : 0), voices[k], midi(s), l / n * .94, (on(j, n) ? 1 : .85) * (k ? .75 : 1), 3)));

    q.sort((a, b) => a.t - b.t);
    this.bar++; this.next = t0 + dur;
  }
}
