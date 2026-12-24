// When Lake Glimmer is heard, and how loud (its sounds are made in kitchen_lake.js), its music, and Burdock's feet. The
// tune of the lake is three strokes of an old bell that fall (this is the way home), and an answer to them.
import { VOICES } from './babble.js';

export const LAKE_MIX = { lkBong: 0.95, lkClank: 0.6, lkLift: 0.5, lkToss: 0.6, lkGroan: 0.8, lkThud: 0.9, lkFound: 0.5, lkClam: 0.55, lkClamOpen: 0.34, lkClap: 0.6, lkPearl: 0.6, lkSand: 0.4, lkChest: 0.6, lkMoss: 0.62, lkMark: 0.46, lkBoard: 0.55, lkBox: 0.5, mySyl: 0.42, myHalt: 0.95, mySnore: 0.55, myPop: 0.62, airIn: 0.55, airOut: 0.5, diveIn: 0.42,
  bdStep: 0.34, bdStepWet: 0.4, bdGrab: 0.46, bdWind: 0.5, bdToss: 0.72, bdLand: 0.62, bdLeap: 0.44, bdWing: 0.46, bdSplash: 0.7, bdWade: 0.44, bdRise: 0.75, bdHum: 0.5, bdMunch: 0.75 };
export const LAKE_WET = { lkBong: 0.6, lkClank: 0.45, lkLift: 0.35, lkToss: 0.3, lkGroan: 0.4, lkThud: 0.35, lkFound: 0.5, lkClam: 0.3, lkClamOpen: 0.3, lkClap: 0.3, lkPearl: 0.5, lkSand: 0.15, lkChest: 0.4, lkMoss: 0.45, lkMark: 0.6, lkBoard: 0.35, lkBox: 0.25, mySyl: 0.3, myHalt: 0.45, mySnore: 0.3, myPop: 0.3, airIn: 0.5, airOut: 0.3, diveIn: 0.25,
  bdStep: 0.06, bdStepWet: 0.12, bdGrab: 0.1, bdWind: 0.12, bdToss: 0.18, bdLand: 0.18, bdLeap: 0.12, bdWing: 0.15, bdSplash: 0.22, bdWade: 0.15, bdRise: 0.25, bdHum: 0.2, bdMunch: 0.1 };
export const LAKE_JIT = { lkBong: 0, lkFound: 0, lkPearl: 0, lkMoss: 0, lkMark: 0, lkClam: 1.2, lkClank: 0.8, mySyl: 0, myHalt: 0, mySnore: 0.7, bdStep: 1.6, bdStepWet: 1.4, bdGrab: 1.6, bdHum: 0.8, bdToss: 0.8, bdMunch: 1 };
export const LAKE_CAP = { lkBong: 4, lkClam: 3, lkMark: 7, mySyl: 3, mySnore: 1, bdStep: 4, bdStepWet: 4, bdGrab: 4, bdWing: 1, bdHum: 1 };
export const LAKE_DUCK = { myHalt: [0.45, 1.6], lkMoss: [0.6, 2.4], lkThud: [0.7, 1.2] };

const _ = null;
// eight bars of it: down, down, down; and up again. (D is the bell)
const TUNE = [[0, 0, 6, 74], [0, 6, 6, 69], [0, 12, 4, 66], [1, 0, 10, 71], [1, 10, 2, 69], [1, 12, 4, 71], [2, 0, 6, 74], [2, 6, 6, 78], [2, 12, 4, 76], [3, 0, 12, 73], [3, 12, 4, 69],
  [4, 0, 6, 71], [4, 6, 6, 74], [4, 12, 4, 79], [5, 0, 10, 78], [5, 10, 2, 76], [5, 12, 4, 74], [6, 0, 6, 76], [6, 6, 6, 71], [6, 12, 4, 67], [7, 0, 14, 69]];
export function lakeMusic() {
  return {
    prog: { lake: ['D', 'G', 'Bm', 'A', 'G', 'D', 'Em', 'A'] },
    moods: { lake: { bpm: 60, scale: [0, 2, 4, 6, 7, 9, 11], tune: TUNE, by: [[['i_flute', 'flute', 0, 0.3, 0]], [['i_bell', 'bell', 0, 0.2, 0], ['i_flute', 'flute', 0, 0.22, 4]]], mix: { pad: 0.52, harp: 0.5, flute: 0.5, bell: 0.42, bass: 0.34, choir: 0.16 }, harp: [0, _, _, 2, _, _, 4, _, 3, _, _, 2, _, _, 1, _] } },
    rhy: { bass: { lake: [[0, 'r', 16]] } }
  };
}
VOICES.mayor = ['mySyl', 0, 0.21, 1, 0.35, 1.2];

const LAKE = { x: 810, z: 620 };
export function hookLake(A, on, app) {
  const play = (n, o) => A.play(n, o), any = (n) => Math.floor(Math.random() * n), wide = (p, vol = 1, keep = 0.75) => { const s = p ? A.space(p) : { pan: 0, far: 0 }; return { pan: s.pan * 0.8, vol: vol * (1 - s.far * (1 - keep)) }; };
  const beetle = () => app.riding && app.riding.beetle && app.riding.beetle._b;
  // cooked when somebody comes near the lake; Burdock's when there is a Burdock
  let t = 0, wing = 0; (A.ticks || (A.ticks = [])).push(dt => {
    const b = beetle(), up = b && b.mode === 'air' && b.m.a.buzz > 0.4; if (!up) wing = 0; else if ((wing -= dt) <= 0) { wing = 2.1; play('bdWing', { at: b.pos }); }
    t -= dt; if (t > 0) return; t = 1; const g = app.prog; if (!app.era || app.era.id !== 'forest' || !g) return; const p = app.player.pos, d = Math.hypot(p.x - LAKE.x, p.z - LAKE.z); if (d < 520 || g.flags.breathmoss) A.need('lake'); if (g.flags.burdock || b) A.need('beetle');
  });
  // the bell: from close by all of it; from the land only its big slow notes, across the whole lake
  const bong = (e) => {
    if (!app.era || app.era.id !== 'forest') return; const c = app.camera.position, d = Math.hypot(c.x - e.p.x, c.z - e.p.z), inside = app.under && app.under.on; if (d > 950) return; const s = A.space(e.p), k = e.film ? 1 : Math.pow(1 - d / 950, 1.4);
    play('lkBong', { v: inside ? 0 : 1, vol: (e.k || 1) * k * (inside ? 1 : 0.85), pan: s.pan * 0.7 }); if (d < 200) A.duck(0.4, 3.4);
  };
  // his voice, when he says something by himself: a few syllables from where he is
  const mutter = (e) => { const n = Math.min(14, Math.max(3, Math.round((e.n || 30) / 6))); for (let i = 0; i < n; i++) play('mySyl', { at: e.p, v: any(10), pitch: 1.6 - 3 * i / n + Math.sin(i * 2.4) * 1.2, delay: i * 0.185, vol: 0.9 }); };
  const at = (n, o = {}) => (e) => play(n, { at: e.p, ...o });
  const L = { bong, talk: mutter, clank: e => play('lkClank', { at: e.p, vol: e.k || 1 }), lift: at('lkLift'), whoosh: at('lkToss'), groan: at('lkGroan'), thud: e => { play('lkThud', wide(e.p)); play('lkClank', { at: e.p, vol: 0.4, pitch: -5, delay: 0.1 }); }, found: () => play('lkFound', { delay: 0.2 }),
    clam: at('lkClam'), clamOpen: at('lkClamOpen'), clap: at('lkClap'), sand: at('lkSand'), pearl: () => play('lkPearl'), chest: at('lkChest'), moss: () => play('lkMoss'), mark: e => play('lkMark', { v: Math.min(6, e.i || 0) }), board: at('lkBoard'), box: () => play('lkBox'), halt: e => play('myHalt', wide(e.p)) };
  on('lake', e => { const f = L[e.s]; if (f) f(e); });
  on('mayor', e => play(e.s === 'snore' ? 'mySnore' : 'myPop', { at: e.p }));
  let n = 0; on('blip', e => { if (e.who !== 'mayor' || n++ % 3) return; play('mySyl', { v: any(10), pitch: Math.sin(n * 0.9) * 2 + (Math.random() - 0.5) * 1.6 }); }); on('talkLine', () => { n = 0; });
  on('airIn', () => play('airIn')); on('airOut', () => play('airOut')); on('dive', () => play('diveIn'));
  // ---------- Burdock ----------
  on('beetleStep', e => play(e.wet ? 'bdStepWet' : e.wall ? 'bdGrab' : 'bdStep', { at: e.p, vol: e.wall ? 0.6 : 0.3 + Math.min(1, (e.speed || 0) / 11) * 0.7 }));
  on('beetleGrab', e => play('bdGrab', { at: e.p, vol: 1.3 })); on('beetleTop', e => play('bdHum', { at: e.p, v: 2 })); on('beetleLeap', e => play('bdLeap', { at: e.p })); on('beetleSplash', e => play('bdSplash', { at: e.p })); on('beetleWade', e => play('bdWade', { at: e.p })); on('beetleRise', e => { play('bdRise', { at: e.p }); });
  on('beetleLand', e => play(e.wet ? 'bdStepWet' : 'bdLand', { at: e.p, v: e.hard ? 1 : 0, vol: e.wet ? 1.4 : e.hard ? 1.1 : 0.6 })); on('beetleTossWind', e => play('bdWind', { at: e.p })); on('beetleToss', e => play('bdToss', { at: e.p })); on('beetleMunch', e => play('bdMunch', { at: e.p })); on('beetleHum', e => play('bdHum', { at: e.p, v: e.i || 0 }));
  on('steedArrive', e => { const b = beetle(); if (e && e.id === 'burdock' && b) play('bdHum', { at: b.pos, v: 1 }); }); on('mount', e => { if (e && e.id === 'burdock') play('bdHum', { v: 0, vol: 0.6, delay: 0.35 }); });
}
