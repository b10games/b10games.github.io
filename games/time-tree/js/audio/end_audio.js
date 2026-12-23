// When the Last Evening is heard, and how loud (its sounds are made in kitchen_end.js), and the song that belongs to it.
// Orin's song has a last note, but in the evening that never ends nobody has ever played it.
import { KING_MIX, KING_WET, KING_JIT, KING_CAP, KING_DUCK, hookKing } from './king_audio.js';
import { FIN_MIX, FIN_WET, FIN_JIT, FIN_CAP, FIN_DUCK, hookFinale } from './finale_audio.js';
export const END_MIX = { ...KING_MIX, ...FIN_MIX, kingSay: 0.8,
  inkDive: 0.5, inkHot: 0.42, inkSpike: 0.62, inkUp: 0.42, inkWrite: 0.3, inkLine: 0.5, inkWritten: 0.55, inkCut: 0.66, inkShake: 0.4, inkFree: 0.24, inkDown: 0.6, inkSlosh: 0.36, inkPour: 0.55, inkSplash: 0.56, inkLob: 0.5, inkCrouch: 0.42, inkStamp: 0.85, inkClump: 0.42, inkCrack: 0.62, inkEmerge: 0.5, inkRise: 0.85, inkWave: 0.55, inkWon: 0.75, inkBack: 0.6,
  letGo: 0.7, momentGo: 0.72, toLight: 0.34, keptGo: 0.55, birdLaid: 0.4, birdFly: 0.6, pagesFly: 0.95, edgeMist: 0.55, wade: 0.2, doorPull: 0.5, doorTug: 0.6, doorTurn: 0.85, doorLast: 0.9,
  flourPoof: 0.8, beanSneeze: 0.6, beanLaugh: 0.42, windBack: 0.7, hatLands: 0.36, sheepBaa: 0.46, pieSplat: 0.6, rainFalls: 0.5, dropTink: 0.16, flowersOut: 0.36, saidYes: 0.8, panClang: 0.24,
  appleThud: 0.55, bubblePop: 0.5, blowOut: 0.42, candleOut: 0.26, partyYay: 0.5, dogChomp: 0.42, dogPaws: 0.3, dogShake: 0.34, dogBark: 0.42, noonBell: 0.62, woodTok: 0.46, clockTick: 0.34, kingFalls: 0.46, cupCrash: 0.5, dripsOff: 0.36, whalePlunge: 0.8, softPuff: 0.42, littleChimes: 0.36, snowMelt: 0.42, farThunder: 0.95, rocketBloom: 0.75, crowdOooh: 0.42, rocketCrackle: 0.32 };
export const END_WET = { ...KING_WET, ...FIN_WET, kingSay: 0.75, inkHot: 0.1, inkSpike: 0.16, inkWritten: 0.3, inkCut: 0.35, inkDown: 0.3, inkFree: 0.35, inkStamp: 0.35, inkCrack: 0.3, inkRise: 0.45, inkWave: 0.35, inkWon: 0.45, inkBack: 0.3, letGo: 0.45, momentGo: 0.45, toLight: 0.55, keptGo: 0.45, birdLaid: 0.4, birdFly: 0.45, pagesFly: 0.4, edgeMist: 0.55, wade: 0.12, doorPull: 0.4, doorTug: 0.25, doorTurn: 0.5, doorLast: 0.55, windBack: 0.25, beanLaugh: 0.22, partyYay: 0.25, saidYes: 0.45, noonBell: 0.5, dropTink: 0.4, farThunder: 0.45, rocketBloom: 0.5, crowdOooh: 0.35, rocketCrackle: 0.35, littleChimes: 0.45, whalePlunge: 0.35 };
export const END_JIT = { ...KING_JIT, ...FIN_JIT, inkDive: 1.4, inkHot: 0.3, inkSpike: 0.8, inkUp: 1.4, inkWrite: 1, inkFree: 0, inkDown: 0, inkSplash: 1.2, inkEmerge: 1.2, inkClump: 1.2, beanLaugh: 1.2, dropTink: 0, wade: 1.6, toLight: 0, panClang: 0.4, doorTug: 0.8, kingSay: 0 };
export const END_CAP = { ...KING_CAP, ...FIN_CAP, inkDive: 3, inkHot: 2, inkSpike: 3, inkFree: 3, inkEmerge: 3, inkWrite: 2, inkSplash: 3, toLight: 7, dropTink: 3, wade: 2, kingSay: 1, beanLaugh: 9, noonBell: 3, dogBark: 2 };
export const END_DUCK = { ...KING_DUCK, ...FIN_DUCK, kingSay: [0.4, 4.6], inkRise: [0.35, 2.6], inkWon: [0.5, 2.4], pagesFly: [0.45, 8], doorTurn: [0.3, 4.2], doorLast: [0.25, 5], momentGo: [0.5, 2], saidYes: [0.6, 2.6], letGo: [0.6, 1.6], farThunder: [0.7, 2] };

// Orin's song: [bar, step, length, note]. In the evening it stops on the note before the last one, and waits
const SONG = [[0, 0, 6, 78], [0, 6, 2, 76], [0, 8, 4, 74], [0, 12, 4, 69], [1, 0, 8, 71], [1, 8, 8, 74], [2, 0, 6, 74], [2, 6, 2, 73], [2, 8, 4, 71], [2, 12, 4, 67], [3, 0, 14, 69],
  [4, 0, 6, 78], [4, 6, 2, 76], [4, 8, 4, 74], [4, 12, 4, 69], [5, 0, 4, 71], [5, 4, 4, 74], [5, 8, 8, 78]];
export const EVENING_TUNE = [...SONG, [6, 0, 6, 79], [6, 6, 2, 78], [6, 8, 4, 76], [6, 12, 4, 74], [7, 0, 4, 76], [7, 4, 12, 73]];
export const MORNING_TUNE = [...SONG, [6, 0, 4, 79], [6, 4, 2, 78], [6, 6, 2, 76], [6, 8, 4, 74], [6, 12, 4, 73], [7, 0, 14, 74]];
// who sings it: every time round somebody else, [[instrument, part, how much higher, how loud, from which bar], …]
export const EVENING_BY = [[['i_flute', 'flute', 0, 0.36, 0], ['i_flute', 'flute', -12, 0.18, 4]], [['i_solo', 'solo', -12, 0.4, 0]], [['i_box', 'box', 0, 0.5, 0], ['i_box', 'box', 12, 0.16, 4]]];
export const MORNING_BY = [[['i_solo', 'solo', -12, 0.4, 0], ['i_flute', 'flute', 0, 0.24, 4]], [['i_flute', 'flute', 0, 0.36, 0], ['i_flute', 'flute', -12, 0.2, 4]], [['i_box', 'box', 0, 0.44, 0], ['i_solo', 'solo', -12, 0.34, 4]]];

const INK = { dive: ['inkDive'], hot: ['inkHot'], spike: ['inkSpike'], up: ['inkUp'], write: ['inkWrite'], line: ['inkLine'], written: ['inkWritten'], cut: ['inkCut'], shake: ['inkShake'], free: ['inkFree', 150], down: ['inkDown'], slosh: ['inkSlosh', 420], pour: ['inkPour'], splash: ['inkSplash'], lob: ['inkLob'], crouch: ['inkCrouch'], stamp: ['inkStamp'], clump: ['inkClump', 90], crack: ['inkCrack'], emerge: ['inkEmerge'] };
const KEPT = { thud0: ['appleThud', 1, 0], thud1: ['appleThud', 0.6, 2], thud2: ['appleThud', 0.34, 4], pop: ['bubblePop'], blow: ['blowOut'], fwip: ['candleOut'], yay: ['partyYay'], chomp: ['dogChomp'], paws: ['dogPaws'], shake: ['dogShake'], tok: ['woodTok'], tick: ['clockTick'], clack: ['kingFalls'], bark: ['dogBark', 1, 0, [0, 1]], bark2: ['dogBark', 1, 0, [2]], crash: ['cupCrash'], drops: ['dripsOff'], plunge: ['whalePlunge'], wind: ['softPuff'], chimes: ['littleChimes'], melt: ['snowMelt'], zap: ['zap'], thunder: ['farThunder'], boomSoft: ['rocketBloom'], oooh: ['crowdOooh'], crackle: ['rocketCrackle'] };
const STEP = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];

export function hookEnd(A, on, app) {
  const play = (n, o) => A.play(n, o), last = {}, gate = (k, ms) => { const t = performance.now(); if (t - (last[k] ?? -1e9) < ms) return false; last[k] = t; return true; };
  // (big things are heard from a long way off)
  const wide = (p, vol = 1, keep = 0.5) => { const s = p ? A.space(p) : { pan: 0, far: 0 }; return { pan: s.pan, vol: vol * (1 - s.far * (1 - keep)) }; };
  // these sounds are cooked when the story gets here, not before
  let t = 0; (A.ticks || (A.ticks = [])).push(dt => { t -= dt; if (t > 0) return; t = 1; if (app.era && (app.era.id === 'end' || (app.prog && (app.prog.flags.lastOpen || (app.quests && app.quests.on('lastdoor', 'door')))))) A.need('end'); });
  on('ink', e => { const S = INK[e.s]; if (!S || (S[1] && !gate('ink' + e.s, S[1]))) return; const big = e.k > 1.4; play(S[0], { at: e.p, pitch: big ? -3 : e.k < 0.8 ? 2 : 0, vol: big ? 1.15 : e.s === 'free' ? 0.7 : 1 }); });
  on('inkRise', e => play('inkRise', wide(e.p))); on('inkWave', e => { if (e.i) play('inkWave'); }); on('inkWon', () => play('inkWon')); on('inkBack', e => play('inkBack', wide(e.p)));
  // letting go
  on('letGo', () => play('letGo')); on('momentGo', () => play('momentGo')); on('toLight', e => { if (gate('light' + (e.big ? 1 : 0), 90)) play('toLight', wide(e, e.big ? 1 : 0.8)); });
  on('pagesFly', () => play('pagesFly')); on('kingSays', e => { if ((e.k || 0) < 4) play('kingSay', { v: e.k || 0 }); }); hookKing(A, on, app); hookFinale(A, on, app);
  on('keptGo', e => play('keptGo', { at: e.p })); on('keptCount', e => play('sparkle', { pitch: STEP[Math.min(11, (e.n || 1) - 1)] - 7, vol: 0.7 }));
  on('keptSound', e => { if (e.s.startsWith('dong')) { const i = +e.s.slice(4) || 0; play('noonBell', { ...wide(e.p, Math.pow(0.8, i)), pitch: i % 2 ? -0.04 : 0 }); return; } const S = KEPT[e.s]; if (!S) return; const far = e.s === 'thunder' || e.s === 'boomSoft' || e.s === 'plunge' || e.s === 'zap', o = { pitch: S[2] || 0, ...(far ? wide(e.p, S[1] || 1, 0.7) : { at: e.p, vol: S[1] || 1 }) }; if (S[3]) o.v = S[3][Math.floor(Math.random() * S[3].length)]; play(S[0], o); });
  on('birdLaid', () => play('birdLaid', { delay: 3.6 })); on('birdFly', () => play('birdFly')); on('edge', () => play('edgeMist')); on('wade', e => { if (gate('wade', 120)) play('wade', { vol: 0.5 + 0.6 * (e.k || 0.6) }); });
  on('lastDoor', e => play({ pull: 'doorPull', tug: 'doorTug', turn: 'doorTurn', open: 'doorLast' }[e.s], { pitch: e.s === 'tug' ? (e.i || 0) * 2 : 0 }));
  // the three moments
  on('flour', p => play('flourPoof', { at: p })); on('sneeze', p => play('beanSneeze', { at: p }));
  on('laughs', e => { const n = Math.min(9, e.n || 1); for (let i = 0; i < n; i++) play('beanLaugh', { at: e.p, delay: i ? 0.05 + Math.random() * 0.9 : 0, pitch: (Math.random() - 0.5) * 5, vol: (i ? 0.75 : 1) / Math.sqrt(1 + n * 0.12) }); if (n > 4) for (let i = 0; i < 5; i++) play('beanLaugh', { at: e.p, delay: 1.3 + i * 0.35 + Math.random() * 0.3, pitch: (Math.random() - 0.5) * 6, vol: 0.5 - i * 0.07 }); });
  on('windBack', () => play('windBack')); on('hatLands', p => play('hatLands', { at: p })); on('baa', p => play('sheepBaa', { at: p })); on('pieLands', p => play('pieSplat', { at: p }));
  on('rainOn', () => play('rainFalls')); on('drops', e => { if (gate('drops', 70)) play('dropTink', { at: e.p, vol: Math.min(1.4, 0.7 + 0.15 * (e.n || 1)) }); }); on('flowers', p => play('flowersOut', { at: p })); on('yes', () => play('saidYes')); on('panClang', p => play('panClang', { at: p })); on('puddle', p => play('splash', { at: p, pitch: 4, vol: 0.6 }));
}
