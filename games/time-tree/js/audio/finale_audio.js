// When the ending is heard, and how loud (its sounds are made in kitchen_finale.js), and its music. It is all the same
// song: a music box and one voice when they say goodbye, the whole of it (with its last note) while the sun goes down,
// a few bells under the first stars, one low note before the first morning, everybody at once when the Heart comes home,
// and on Lantern Night it turns out that it was always a dance.
import { babble, hush } from './babble.js';

export const FIN_MIX = { sylOld: 0.5, sylBean: 0.36, sylTap: 0.16, knotKnows: 0.62, kingUnwrites: 0.85, cloakFalls: 0.95, twig: 0.4, lastTurn: 0.75, goldLine: 0.66, goldWord: 0.6, seedGlint: 0.44, heartFree: 0.6, twelve: 0.5, starUp: 0.6, windHome: 0.72, leavesGo: 0.8, sunGone: 0.55, seedFalls: 0.46, seedPast: 0.66, heartGiven: 0.7,
  firstSeed: 0.85, sprout: 0.5, treeGrows: 0.9, firstBeat: 0.95, heartHome: 1, veinRun: 0.72, goldWave: 0.95, cityHeart: 0.8, lanternLit: 0.42, lanternUp: 0.42, lanternsAll: 0.8, penLast: 0.5, applause: 0.4, photoFocus: 0.4, photoSnap: 0.75, creditTick: 0.36, penMorning: 0.5, sunBack: 0.62,
  whaleCall: 0.3, whaleSplash: 0.34, lanternNudge: 0.4, chairSit: 0.42, blotOff: 0.3, blotGlad: 0.36, penLine: 0.26, newMorning: 0.42, teaCome: 0.42, teaGo: 0.46 };
export const FIN_WET = { sylOld: 0.3, sylBean: 0.2, sylTap: 0.12, knotKnows: 0.6, kingUnwrites: 0.5, cloakFalls: 0.4, twig: 0.4, lastTurn: 0.3, goldLine: 0.5, goldWord: 0.5, seedGlint: 0.7, heartFree: 0.5, twelve: 0.65, starUp: 0.65, windHome: 0.25, leavesGo: 0.35, sunGone: 0.6, seedFalls: 0.65, seedPast: 0.5, heartGiven: 0.4, firstSeed: 0.6, sprout: 0.4, treeGrows: 0.35, firstBeat: 0.55, heartHome: 0.55, veinRun: 0.5, goldWave: 0.4, cityHeart: 0.5, lanternLit: 0.3, lanternUp: 0.4, lanternsAll: 0.5, penLast: 0.2, applause: 0.3, photoFocus: 0.2, photoSnap: 0.3, creditTick: 0.35, penMorning: 0.16, sunBack: 0.5, whaleCall: 0.8, whaleSplash: 0.55, lanternNudge: 0.25, chairSit: 0.12, blotOff: 0.2, blotGlad: 0.24, penLine: 0.1, newMorning: 0.6, teaCome: 0.2, teaGo: 0.24 };
export const FIN_JIT = { sylOld: 0, sylBean: 0, sylTap: 0.6, twig: 1.4, lanternLit: 0, lanternUp: 0, whaleCall: 1.5, blotOff: 1.2, blotGlad: 1, penLine: 0.8, chairSit: 0.8 };
export const FIN_CAP = { sylOld: 90, sylBean: 90, sylTap: 90, twig: 5, twelve: 3, starUp: 6, lanternUp: 6, lanternLit: 5 };
export const FIN_DUCK = { kingUnwrites: [0.45, 3], cloakFalls: [0.35, 2], sunGone: [0.7, 1.4], firstSeed: [0.3, 2], heartHome: [0.55, 1.4], goldWave: [0.7, 2], cityHeart: [0.6, 1.6] };

const _ = null, D_MAJ = [0, 2, 4, 6, 7, 9, 11];
// Orin's song in dancing shoes (twice as fast), and then an answer to it that nobody had heard before
const DANCE = (S) => [...S.map(([b, s, n, m]) => { const at = (b * 16 + s) / 2; return [Math.floor(at / 16), at % 16, n / 2, m]; }),
  [4, 0, 3, 83], [4, 3, 1, 81], [4, 4, 4, 79], [4, 8, 3, 78], [4, 11, 1, 79], [4, 12, 4, 81], [5, 0, 6, 76], [5, 6, 2, 78], [5, 8, 6, 81], [5, 14, 2, 79], [6, 0, 3, 79], [6, 3, 1, 78], [6, 4, 4, 76], [6, 8, 3, 74], [6, 11, 1, 76], [6, 12, 4, 78], [7, 0, 4, 76], [7, 4, 2, 74], [7, 6, 2, 73], [7, 8, 8, 74]];
export function finaleMusic(EVENING, MORNING) {
  return {
    fast: {},
    prog: { goodbye: ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'Em', 'A'], sunset: ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G|A', 'D'], starlight: ['Bm', 'G', 'D', 'A', 'D', 'Bm', 'G|A', 'D'], firstday: ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G|A', 'D'], home: ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G|A', 'D'], lanterns: ['D|Bm', 'G|A', 'D|Bm', 'A|D', 'G|D', 'A', 'G|Em', 'A|D'], curtain: ['D|Bm', 'G|A', 'D|Bm', 'A|D', 'G|D', 'A', 'G|Em', 'A|D'], letgo: ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G|A', 'D'], falling: ['D', 'G', 'Bm', 'A'], lastpage: ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G|A', 'D', 'G|D', 'A|D', 'D', 'D'] },
    moods: {
      // six times goodbye: a music box, a harp, and then the voice
      goodbye: { bpm: 56, scale: D_MAJ, tune: EVENING, by: [[['i_box', 'box', 0, 0.4, 0], ['i_flute', 'flute', 0, 0.26, 2], ['i_solo', 'solo', 0, 0.4, 4]], [['i_solo', 'solo', -12, 0.4, 0]]], mix: { box: 0.62, flute: 0.5, solo: 0.6, harp: 0.42, pad: 0.44, bass: 0.3, choir: 0.16 }, harp: [0, _, _, _, 2, _, _, _, 4, _, _, _, 3, _, _, _] },
      // the sun goes down in the time it takes to sing it: every bar somebody else joins, and its last note is the last of the light
      sunset: { each: true, bpm: 60, scale: D_MAJ, tune: MORNING, swell: [6], by: [[['i_box', 'box', 0, 0.44, 0], ['i_solo', 'solo', 0, 0.36, 0], ['i_flute', 'flute', 0, 0.3, 2], ['i_solo', 'solo', -12, 0.36, 4], ['i_strings', 'strings', -12, 0.34, 4], ['i_brass', 'brass', -12, 0.34, 6], ['i_flute', 'flute', 12, 0.18, 6]], [['i_box', 'box', 0, 0.3, 0]]], mix: { box: 0.6, solo: 0.62, flute: 0.56, strings: 0.6, brass: 0.5, choir: 0.62, harp: 0.6, pad: 0.55, bass: 0.5, cymbal: 0.42, bell: 0.16 }, grow: { choir: [2, 6], strings: [3, 6], brass: [5, 6], bass: [1, 4], bell: [2, 5] }, ebb: [8, 0.42], harp: [0, _, 2, _, 4, _, 2, _, 3, _, 5, _, 4, _, 2, _] },
      // the first stars. (Somewhere under them the music box remembers it)
      starlight: { each: true, bpm: 50, scale: D_MAJ, tune: MORNING, by: [[['i_box', 'box', 0, 0.26, 4], ['i_flute', 'flute', -12, 0.16, 6]]], mix: { box: 0.5, flute: 0.4, bell: 0.55, pad: 0.46, harp: 0.28, choir: 0.16, bass: 0.26 }, harp: [0, _, _, _, _, _, 2, _, _, _, 4, _, _, _, _, _] },
      // down through all the ages after a seed
      falling: { bpm: 84, scale: D_MAJ, mix: { harp: 0.55, bell: 0.5, pad: 0.6, choir: 0.42, bass: 0.34 }, harp: [5, 4, 3, 2, 4, 3, 2, 1, 3, 2, 1, 0, 2, 1, 0, 1] },
      // nobody is there yet to sing it: one note, and then more and more of them
      firstday: { each: true, bpm: 60, scale: D_MAJ, tune: MORNING, from: 2, by: [[['i_flute', 'flute', 0, 0.3, 0], ['i_solo', 'solo', 0, 0.36, 2], ['i_strings', 'strings', -12, 0.36, 3], ['i_brass', 'brass', -12, 0.34, 4]]], swell: [3], mix: { pad: 0.6, bass: 0.5, flute: 0.55, solo: 0.6, strings: 0.6, brass: 0.46, choir: 0.62, harp: 0.6, cymbal: 0.4, bell: 0.2 }, grow: { harp: [1, 3], choir: [2, 5], strings: [3, 5], brass: [4, 6], bell: [2, 4], pad: [-1, 2] }, harp: [0, _, 2, _, 3, _, 4, _, 5, _, 4, _, 3, _, 2, _] },
      // the Heart is home, and everybody sings it
      home: { each: true, bpm: 66, scale: D_MAJ, tune: MORNING, swell: [3, 6], by: [[['i_solo', 'solo', 0, 0.42, 0], ['i_brass', 'brass', -12, 0.5, 0], ['i_flute', 'flute', 0, 0.34, 0], ['i_strings', 'strings', -12, 0.3, 2], ['i_solo', 'solo', -12, 0.4, 4], ['i_flute', 'flute', 12, 0.2, 4]]], mix: { solo: 0.7, brass: 0.66, flute: 0.6, strings: 0.6, choir: 0.72, harp: 0.66, pad: 0.55, bass: 0.6, cymbal: 0.5, bell: 0.26, taiko: 0.62 }, harp: [0, 2, 4, 2, 3, 5, 4, 2, 0, 2, 4, 5, 6, 5, 4, 2] },
      // they let go. All of it at once; then somebody who still holds on, and only the music box; and then all of it again, up to the last star
      letgo: { each: true, bpm: 80, scale: D_MAJ, tune: MORNING, every: 8, swell: [2, 6], by: [[['i_brass', 'brass', -12, 0.5, 0], ['i_solo', 'solo', 0, 0.42, 0], ['i_strings', 'strings', -12, 0.34, 0], ['i_flute', 'flute', 12, 0.2, 0], ['i_box', 'box', 0, 0.4, 4]], [['i_box', 'box', 0, 0.4, 0], ['i_flute', 'flute', 0, 0.3, 1], ['i_solo', 'solo', 0, 0.4, 2], ['i_strings', 'strings', -12, 0.34, 2], ['i_brass', 'brass', -12, 0.46, 3], ['i_flute', 'flute', 12, 0.2, 4]]], mix: { box: 0.62, solo: 0.66, brass: 0.62, flute: 0.58, strings: 0.6, choir: 0.72, harp: 0.62, pad: 0.55, bass: 0.6, cymbal: 0.5, bell: 0.3, taiko: 0.5 },
        env: { box: [[0, 0.4], [4, 0.6], [5, 1], [9, 1], [11, 0.6], [15, 1]], solo: [[4, 1], [5, 0.3], [9, 0.3], [11, 1]], brass: [[4, 1], [5, 0], [10, 0], [12, 1], [15, 1], [16, 0]], flute: [[4, 1], [5, 0.2], [9, 0.5], [11, 1]], strings: [[4, 1], [5, 0.1], [9, 0.2], [11, 1], [15, 1], [16, 0.3]], choir: [[4, 1], [5, 0.16], [9, 0.24], [12, 1], [15, 1], [17, 0.4]], harp: [[4, 1], [5, 0.34], [9, 0.5], [11, 1], [15, 0.8], [16, 0.3]], pad: [[4, 1], [5, 0.6], [9, 0.6], [11, 1], [16, 0.6]], bass: [[4, 1], [5, 0.2], [9, 0.3], [11, 1], [16, 0.4]], cymbal: [[4, 1], [5, 0], [9, 0], [10, 1], [15, 0]], bell: [[0, 0.6], [5, 0.3], [9, 0.6], [12, 1]], taiko: [[0, 1], [3, 1], [4, 0], [10, 0], [11, 1], [15, 0.6], [16, 0]] }, harp: [0, 2, 4, 2, 3, 5, 4, 2, 0, 2, 4, 5, 6, 5, 4, 2] },
      // Lantern Night
      lanterns: { each: true, bpm: 92, scale: D_MAJ, tune: DANCE(MORNING), every: 8, swell: [7], by: [[['i_flute', 'flute', 0, 0.36, 0]], [['i_flute', 'flute', 0, 0.3, 0], ['i_solo', 'solo', 0, 0.3, 0]], [['i_box', 'box', 0, 0.36, 0], ['i_flute', 'flute', 12, 0.18, 4], ['i_solo', 'solo', -12, 0.34, 4]], [['i_flute', 'flute', 0, 0.34, 0], ['i_solo', 'solo', 0, 0.3, 0], ['i_strings', 'strings', -12, 0.28, 0], ['i_brass', 'brass', -12, 0.34, 4]]], mix: { lute: 0.72, harp: 0.5, flute: 0.62, solo: 0.55, box: 0.55, strings: 0.45, brass: 0.36, choir: 0.34, pad: 0.36, bass: 0.6, frame: 0.5, shaker: 0.32, cymbal: 0.24, bell: 0.16 }, harp: [0, _, 2, _, 4, _, 3, _, 2, _, 4, _, 5, _, 3, _] },
      // the curtain call: everybody who can hold an instrument, three times through and once more for the picture (its last
      // note is the flash: bar 27, and a half)
      curtain: { each: true, bpm: 92, scale: D_MAJ, tune: DANCE(MORNING), every: 8, swell: [7], stop: 27 * 16 + 8, by: [[['i_flute', 'flute', 0, 0.36, 0], ['i_solo', 'solo', 0, 0.3, 0], ['i_strings', 'strings', -12, 0.24, 4]], [['i_box', 'box', 0, 0.36, 0], ['i_solo', 'solo', -12, 0.36, 0], ['i_flute', 'flute', 12, 0.2, 2], ['i_brass', 'brass', -12, 0.34, 4]], [['i_box', 'box', 0, 0.42, 0], ['i_flute', 'flute', 0, 0.26, 2], ['i_solo', 'solo', 0, 0.34, 4], ['i_strings', 'strings', -12, 0.3, 4], ['i_brass', 'brass', -12, 0.36, 5]], [['i_flute', 'flute', 0, 0.36, 0], ['i_solo', 'solo', 0, 0.36, 0], ['i_strings', 'strings', -12, 0.32, 0], ['i_brass', 'brass', -12, 0.42, 0], ['i_box', 'box', 12, 0.24, 0]]], mix: { lute: 0.76, harp: 0.5, flute: 0.64, solo: 0.6, box: 0.6, strings: 0.5, brass: 0.44, choir: 0.4, pad: 0.38, bass: 0.62, frame: 0.56, shaker: 0.34, cymbal: 0.3, bell: 0.16 },
        env: { frame: [[15, 1], [18, 0.15], [20, 0.15], [21, 1]], shaker: [[15, 1], [18, 0], [20, 0], [21, 1]], lute: [[15, 1], [18, 0.3], [20, 0.3], [21, 1]], bass: [[15, 1], [18, 0.5], [20, 0.5], [21, 1]], choir: [[0, 0.7], [17, 0.7], [18, 1.5], [20, 1.5], [21, 1]], pad: [[17, 1], [18, 1.5], [20, 1.5], [21, 1]] }, harp: [0, _, 2, _, 4, _, 3, _, 2, _, 4, _, 5, _, 3, _] },
      // one last page: nothing but the music box. Its last note is a full stop, and then the sun comes up
      lastpage: { each: true, bpm: 80, scale: D_MAJ, tune: MORNING, every: 12, by: [[['i_box', 'box', 0, 0.5, 0], ['i_box', 'box', -12, 0.2, 4]]], mix: { box: 0.68, pad: 0.55, strings: 0.4, choir: 0.6, harp: 0.6, bass: 0.5, bell: 0.3 },
        env: { pad: [[0, 0.22], [6, 0.26], [7, 0.8], [8, 1], [10, 0.7], [11, 0.2]], choir: [[6, 0], [7, 0.5], [8, 1], [10, 0.6], [11, 0]], harp: [[6, 0], [7, 0.8], [10, 0.6], [11, 0]], bass: [[6, 0], [7, 1], [11, 0.3]], bell: [[4, 0], [5, 0.3], [7, 0.8], [11, 0]] }, harp: [0, _, 2, _, 3, _, 4, _, 5, _, 6, _, 5, _, 4, _] }
    },
    rhy: {
      bass: { goodbye: [[0, 'r', 16]], lastpage: [[0, 'r', 16]], sunset: [[0, 'r', 16]], starlight: [[0, 'r', 16]], falling: [[0, 'r', 16]], firstday: [[0, 'r', 16]], home: [[0, 'r', 8], [8, 'f', 4], [12, 'o', 4]], letgo: [[0, 'r', 8], [8, 'f', 4], [12, 'o', 4]], lanterns: [[0, 'r', 4], [4, 'f', 2], [6, 'o', 2], [8, 'r', 4], [12, 'f', 2], [14, 'o', 2]], curtain: [[0, 'r', 4], [4, 'f', 2], [6, 'o', 2], [8, 'r', 4], [12, 'f', 2], [14, 'o', 2]] },
      frame: { lanterns: [[0, 0.9], [3, 0.4], [4, 0.55], [6, 0.6], [8, 0.8], [11, 0.4], [12, 0.6], [14, 0.6]], curtain: [[0, 1], [3, 0.4], [4, 0.6], [6, 0.65], [8, 0.9], [10, 0.4], [11, 0.4], [12, 0.65], [14, 0.6]] },
      taiko: { home: [[0, 0.9], [8, 0.55], [14, 0.4]], letgo: [[0, 0.9], [8, 0.5], [14, 0.36]] },
      shaker: { lanterns: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14], curtain: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14] }
    }
  };
}

export function hookFinale(A, on, app) {
  const play = (n, o) => A.play(n, o), wide = (p, vol = 1, keep = 0.75) => { const s = p ? A.space(p) : { pan: 0, far: 0 }; return { pan: s.pan * 0.8, vol: vol * (1 - s.far * (1 - keep)) }; };
  // cooked when somebody stands at the end of time (or has been there, and is not home yet)
  let t = 0, film = null; (A.ticks || (A.ticks = [])).push(dt => {
    if (A.saying && film !== app.director) hush(A);      // (a film that is skipped takes its words with it)
    t -= dt; if (t > 0) return; t = 1; const g = app.prog, E = g && g.end; if (app.era && (app.era.id === 'end' || (E && E.done && (!g.flags.homecoming || g.flags.lanternNight)))) A.need('finale');
  });
  // (and on the way there, so that they are ready when the Door opens)
  on('timeTravel', e => { if (e.to !== 'end') return; const E = app.prog && app.prog.end; for (const n of E && E.done ? ['finale', 'end'] : ['end', 'finale']) A.need(n); });
  // what somebody says in a film
  on('filmSays', e => { film = app.director; babble(A, e); });
  on('knotKnows', () => play('knotKnows')); on('kingUnwrites', e => play('kingUnwrites', wide(e.p))); on('cloakFalls', e => play('cloakFalls', wide(e.p, 1, 0.85))); on('twig', e => play('twig', { ...wide(e.p, 0.9), v: (e.i || 0) % 4 }));
  on('lastTurn', e => play('lastTurn', wide(e.p, 1, 0.9))); on('goldLine', () => play('goldLine')); on('goldWord', () => play('goldWord')); on('seedGlint', () => play('seedGlint'));
  on('heartFree', () => play('heartFree')); on('twelve', e => play('twelve', { vol: e.i === 11 ? 1.15 : e.i ? 0.62 : 1 })); on('starUp', e => play('starUp', { ...wide(e.p, 1, 0.9), v: e.i }));
  on('windHome', () => play('windHome')); on('leavesGo', () => play('leavesGo', { delay: 0.4 })); on('sunGone', () => play('sunGone')); on('seedFalls', () => play('seedFalls')); on('seedPast', () => play('seedPast')); on('heartGiven', () => play('heartGiven'));
  const ONE = ['firstSeed', 'sprout', 'treeGrows', 'firstBeat', 'heartHome', 'veinRun', 'goldWave', 'cityHeart', 'lanternsAll', 'penLast', 'penMorning', 'sunBack']; for (const n of ONE) on(n, e => play(n, { vol: e.k ?? 1, delay: e.wait || 0 }));
  on('applause', e => play('applause', { v: (e.i || 0) % 3, vol: e.k ?? 1, delay: e.wait || 0 })); on('photo', e => play(e.s === 'snap' ? 'photoSnap' : 'photoFocus')); on('creditTick', e => play('creditTick', { v: (e.i || 0) % 7 }));
  on('lanternLit', e => play('lanternLit', { at: e.p, v: (e.i || 0) % 4 })); on('lanternUp', e => play('lanternUp', { ...(e.p ? wide(e.p, 1, 0.5) : {}), v: (e.i || 0) % 6 }));
  // the mornings after it. (The whale is a long way off: one sees him first, and hears him then)
  on('whale', e => { const o = wide({ x: e.x, y: 0, z: e.z }, 1, 0.8), late = 0.9; if (Math.random() < 0.6) play('whaleCall', { ...o, delay: 0.2 }); play('whaleSplash', { ...o, vol: o.vol * 0.3, delay: 0.74 + late, pitch: 3 }); play('whaleSplash', { ...o, delay: 5.6 + late }); });
  on('lanternNudge', e => play('lanternNudge', { at: e.p })); on('sitDown', e => play('chairSit', { at: e.p })); on('blot', e => play(e.s === 'off' ? 'blotOff' : 'blotGlad', { at: e.p, v: (e.i || 0) % 3 })); on('penLine', e => play('penLine', { at: e.p }));
  on('littleThunder', e => play('bolt', { at: e.p, vol: 0.09, pitch: 17 }));
  on('newMorning', () => { if (app.era && app.era.id === 'end' && !app.director) play('newMorning'); }); on('teaBird', e => play(e.s === 'go' ? 'teaGo' : 'teaCome', { at: e.p }));
}
