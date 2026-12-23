// When the weapons are heard, and how loud. Each kind of weapon has its own swing and its own way of landing, with the
// weapon's element softly underneath; the special moves have sounds of their own. Many blows at once share the room:
// the first is heard in full, the next ones softer, the rest not at all.
import { ARMS } from '../game/arms.js';

export const ARM_MIX = {
  swGreat: 0.42, swScythe: 0.4, swHammer: 0.46, swStaff: 0.4, swSpear: 0.4, swTwin: 0.38, swFist: 0.4, swBell: 0.36, swKatana: 0.42, swPan: 0.4,
  elNature: 0.5, elFire: 0.34, elIce: 0.34, elStorm: 0.28, elAir: 0.3, elWater: 0.42, elEarth: 0.42, elLight: 0.24, elSound: 0.34, elTime: 0.3, elDark: 0.34, elNone: 0.36,
  hitHeavy: 0.64, slice: 0.52, panBong: 0.5, bellDing: 0.48, bassHit: 0.58,
  anvilSong: 0.6, flameDash: 0.5, fireBurst: 0.68, gardenGrow: 0.62, seedSpit: 0.4, bloom: 0.34, moonrise: 0.52, tideRise: 0.66, cyclone: 0.55, updraft: 0.5, zapBig: 0.42, sunbeam: 0.52, dawnBurst: 0.48,
  bellToll: 0.72, holoSplit: 0.52, frostInhale: 0.5, iceGrow: 0.42, absoluteZero: 0.72, freezeUp: 0.5, iceShatter: 0.6, leapUp: 0.42, bassDrop: 0.68, beatSoft: 0.18, onBeat: 0.38, flipUp: 0.42, splat: 0.6, munch: 0.5,
  clockStart: 0.56, clockTick: 0.42, rewind: 0.42, timeEcho: 0.4, hushOn: 0.6, hushOff: 0.5, darkGrow: 0.48,
  weaponSwitch: 0.42, switchStrike: 0.5, awakened: 0.46, healSmall: 0.2,
  armSleep: 0.3, trialStart: 0.66, trialWave: 0.6, trialWin: 0.66, trialLose: 0.5, armLift: 0.75, armUp: 0.66, armWake: 0.75, temperSet: 0.5, armSlot: 0.32, knockDoor: 0.62,
  bigTick: 0.34, clockStrike: 0.6, nightRise: 0.6, nightTake: 0.62, nightBlade: 0.6, duskFall: 0.5, bowlsUp: 0.5, bowlGive: 0.5, runWon: 0.6
};
export const ARM_WET = {
  anvilSong: 0.35, fireBurst: 0.25, gardenGrow: 0.4, bloom: 0.35, moonrise: 0.45, tideRise: 0.3, cyclone: 0.25, sunbeam: 0.35, dawnBurst: 0.4, bellToll: 0.5, holoSplit: 0.35, absoluteZero: 0.4, iceShatter: 0.3, onBeat: 0.3,
  clockStart: 0.3, timeEcho: 0.4, hushOn: 0.45, hushOff: 0.4, darkGrow: 0.35, awakened: 0.4, switchStrike: 0.35, bellDing: 0.35, panBong: 0.22,
  armSleep: 0.45, trialStart: 0.4, trialWave: 0.35, trialWin: 0.4, trialLose: 0.3, armLift: 0.45, armUp: 0.25, armWake: 0.45, temperSet: 0.35, armSlot: 0.05, knockDoor: 0.14, beatSoft: 0, weaponSwitch: 0.12,
  bigTick: 0.3, clockStrike: 0.5, nightRise: 0.45, nightTake: 0.45, nightBlade: 0.35, duskFall: 0.45, bowlsUp: 0.15, bowlGive: 0.15, runWon: 0.35
};
export const ARM_JIT = {
  swGreat: 0.8, swScythe: 0.8, swHammer: 0.7, swStaff: 1, swSpear: 1, swTwin: 1.2, swFist: 1, swBell: 0.5, swKatana: 0.8, swPan: 1, hitHeavy: 1, slice: 1.4, panBong: 1.6, bellDing: 0.3, bassHit: 1,
  elNature: 1, elFire: 1.2, elIce: 1, elStorm: 1.4, elWater: 1.2, elEarth: 1, elNone: 1, elDark: 0.8, zapBig: 1, iceGrow: 2, seedSpit: 1.5, flameDash: 0.8, freezeUp: 0.8, iceShatter: 0.8, splat: 1.2, weaponSwitch: 0.6, bigTick: 0.3, bowlGive: 0.6
};
export const ARM_CAP = {
  swGreat: 2, swScythe: 2, swHammer: 2, swStaff: 2, swSpear: 3, swTwin: 3, swFist: 3, swBell: 2, swKatana: 2, swPan: 2, elNature: 2, elFire: 2, elIce: 2, elStorm: 2, elAir: 2, elWater: 2, elEarth: 2, elLight: 2, elSound: 2, elTime: 2, elDark: 2, elNone: 2,
  hitHeavy: 3, slice: 4, panBong: 3, bellDing: 2, bassHit: 3, iceGrow: 4, zapBig: 3, bloom: 2, dawnBurst: 2, seedSpit: 3, timeEcho: 3, freezeUp: 2, iceShatter: 3, beatSoft: 1, clockTick: 2, healSmall: 1, cyclone: 1, armSleep: 1, updraft: 2
};
export const ARM_DUCK = { bellToll: [0.6, 1.6], absoluteZero: [0.55, 1.3], bassDrop: [0.6, 1], fireBurst: [0.65, 0.9], armLift: [0.35, 3.4], armWake: [0.4, 2.8], armUp: [0.55, 1.6], trialWin: [0.4, 2.4], trialStart: [0.55, 1.4], clockStrike: [0.55, 1.6], nightTake: [0.5, 1.6], runWon: [0.55, 1.6] };

// the swing of each kind of weapon, and of the few that are unlike their kind; how high or low it is
const SWING = { sword: 'swing', great: 'swGreat', hammer: 'swHammer', staff: 'swStaff', scythe: 'swScythe', spear: 'swSpear', twin: 'swTwin', fists: 'swFist', bell: 'swBell' };
const OWN = { frostline: 'swKatana', skillet: 'swPan' }, PITCH = { hush: -3, skysplitter: 3, secondhand: 2, galecaller: 2, cinderbriar: -1 };
// how each kind lands: [the sound, how loud, and how much of a plain blow under it]
const LAND = { great: ['hitHeavy', 1, 0], hammer: ['hitHeavy', 1.05, 0], fists: ['bassHit', 1, 0], bell: ['bellDing', 1, 0.55], twin: ['slice', 1, 0.35], spear: ['slice', 0.9, 0.55], scythe: ['slice', 1, 0.6, -4], staff: ['hit', 0.95, 0, 2] };
const LANDS = { skillet: ['panBong', 1, 0.45], frostline: ['slice', 1, 0.6, 2] };
const EL = { none: 'elNone', nature: 'elNature', fire: 'elFire', ice: 'elIce', storm: 'elStorm', air: 'elAir', water: 'elWater', earth: 'elEarth', light: 'elLight', sound: 'elSound', time: 'elTime', dark: 'elDark' };
const ROBOT = { drone: 1, hound: 1, holo: 1, sentinel: 1 };

export function hookArms(A, on) {
  const play = (n, o) => A.play(n, o), last = {}, el = (id) => EL[(ARMS[id] || ARMS.sproutblade).element];
  // (at most one of these every so many milliseconds)
  const gate = (k, ms) => { const t = performance.now(); if (t - (last[k] ?? -1e9) < ms) return false; last[k] = t; return true; };
  // (how loud the next of many at once may be)
  const crowd = { t: -1e9, n: 0 }, room = () => { const t = performance.now(); if (t - crowd.t > 60) { crowd.t = t; crowd.n = 0; } return [1, 0.55, 0.32][crowd.n++] || 0; };
  const swing = (id, fam, vol, pitch = 0) => play(OWN[id] || SWING[fam] || 'swing', { vol, pitch: (PITCH[id] || 0) + pitch });

  on('swing', e => {
    if (e.kind !== 'spin' && e.kind !== 'air' && e.kind !== 'plunge') return; const p = e.power || 0;
    swing(e.id, e.family, e.kind === 'air' ? 0.95 : 1.15, e.kind === 'air' ? 1 : -1.5); if (e.kind !== 'air') play('swingHeavy', { vol: 0.65, pitch: p * -2 }); if (p > 0.95) play(el(e.id), { vol: 0.8 });
  });
  on('whoosh', e => {
    if (e.kind === 'whirl') { swing(e.id, e.family, 0.45 + (e.c || 0) * 0.35, -2 + (e.c || 0) * 4); return; }
    swing(e.id, e.family, e.big ? 1.2 : 1, (e.big ? -2 : 0) + (e.i || 0) * 0.8); if (e.big) play('swingHeavy', { vol: 0.55 });
    if (gate('sw', 120)) play(el(e.id), { vol: e.big ? 0.4 : 0.24, pitch: e.i || 0 });
  });
  on('hit', e => {
    const half = e.half ? 0.5 : 1, k = room() * half * (e.big ? 1.12 : 1); if (!k) return;
    if (!e.family) play(e.crit ? 'crit' : 'hit', { vol: k });
    else {
      const [n, v, under, pitch] = LANDS[e.id] || LAND[e.family] || ['hit', 1, 0]; play(n, { vol: v * k, pitch: (pitch || 0) - (e.big ? 1.5 : 0) });
      if (under) play('hit', { vol: under * k }); if (e.crit) play('crit', { vol: 0.75 * k });
      if (gate('el', 70)) play(EL[e.el], { vol: (e.half ? 0.32 : 0.62) * (e.big ? 1.25 : 1) });
    }
    if (ROBOT[e.kind]) play('clank', { vol: 0.9 * k });
  });
  on('slam', e => { if (e.hero) { play('slam', { vol: e.small ? 0.68 : 1, pitch: e.small ? 2 : 0 }); if (e.family === 'hammer') play('hitHeavy', { vol: 0.5, pitch: -3 }); } });
  // the special moves
  on('special', e => { if (e.kind === 'bramble') play('roots'); else play(el(e.id), { vol: 0.9, pitch: -2 }); });
  on('anvilSong', e => play('anvilSong', { pitch: e.last ? -5 : (e.i || 0) * 2, vol: e.last ? 1.15 : 0.8 }));
  on('waltz', e => play('flameDash', { pitch: (e.i || 0) * 1.5 })); on('fireBurst', e => play('fireBurst', { at: e.at, vol: 0.9, pitch: (e.i || 0) * 1.5 }));
  on('garden', e => play('gardenGrow', { at: e.at })); on('seedSpit', () => play('seedSpit')); on('bloom', e => play('bloom', { at: e.at }));
  on('moonrise', e => play('moonrise', { pitch: e.dir < 0 ? 3 : 0, vol: e.dir < 0 ? 0.7 : 1 })); on('tide', e => play('tideRise', { pitch: e.back ? -3 : 0, vol: e.back ? 0.8 : 1 }));
  on('cyclone', e => play('cyclone', { at: e.at })); on('upward', () => play('updraft'));
  on('zap', e => { if (e.hero) play('zapBig', { pitch: (e.i || 0) * 0.7 }); else if (gate('zap', 50)) play('zapBig', { at: e.at, vol: 0.5, pitch: 4 }); }); on('thunder', e => play('bolt', { at: e.at, vol: 0.8, pitch: 2 }));
  on('daybreak', () => play('sunbeam')); on('dawnBurst', e => play('dawnBurst', { at: e.at }));
  on('toll', e => play('bellToll', { pitch: e.roof ? -5 : [0, 2, 4, 7, 9][e.i || 0] || 0 })); on('copies', () => play('holoSplit'));
  on('inhale', () => play('frostInhale')); on('zero', () => play('absoluteZero')); on('ice', () => { if (gate('ice', 40)) play('iceGrow'); });
  on('freeze', e => play('freezeUp', { at: e.at })); on('shatter', e => play('iceShatter', { at: e.at }));
  on('leap', () => play('leapUp')); on('bassDrop', e => play('bassDrop', { vol: e.i ? 0.7 : 1, pitch: (e.i || 0) * 2 })); on('beat', () => play('beatSoft')); on('onBeat', () => play('onBeat'));
  on('flipUp', () => play('flipUp')); on('splat', e => play('splat', { at: e.at })); on('munch', () => play('munch', { delay: 0.1 }));
  on('clockStart', () => play('clockStart')); on('tick', e => play('clockTick', { pitch: (e.i || 0) % 2 ? -3 : 0 })); on('rewind', () => play('rewind')); on('echo', e => play('timeEcho', { at: e.at, pitch: (e.i || 0) * 1.5 }));
  // (Hush: the world itself goes quiet while it lasts)
  on('hush', e => { play(e.on ? 'hushOn' : 'hushOff'); A.still(e.on ? 0.12 : 1, e.on ? 0.25 : 0.7); });
  on('darkGrow', e => play('darkGrow', { pitch: Math.min(7, (e.n || 1) - 1) * 0.7 }));
  on('switchStrike', () => play('switchStrike')); on('awakened', e => { play('awakened'); play(EL[e.el], { vol: 1.1, pitch: -3 }); }); on('healed', () => { if (gate('heal', 400)) play('healSmall'); });
  on('knock', e => play('knockDoor', { at: { x: e.x, z: e.z } }));      // on somebody's door
  // changing weapons, taking them out and putting them away
  on('weaponSwitch', e => { gate('draw', 0); play('weaponSwitch'); play(el(e.id), { vol: 0.36, delay: 0.07 }); });
  on('draw', () => { if (gate('draw', 400)) play('weaponSwitch', { vol: 0.42, pitch: 2 }); }); on('sheathe', () => play('weaponSwitch', { vol: 0.24, pitch: -5 }));
  on('notReady', e => { if (e.kind === 'slot') play('armSlot', { vol: 0.5 }); else play('nope', { vol: 0.7 }); });
  // finding and improving them
  on('armHum', e => play('armSleep', { at: e.at })); on('trialStart', () => play('trialStart')); on('trialWave', () => play('trialWave')); on('trialWin', () => play('trialWin')); on('trialLose', () => play('trialLose'));
  // (what a sleeping weapon does while Sprig is tested: its own element, further away and softer than Sprig's moves)
  on('restBeat', e => { if (gate('rb', 300)) play('beatSoft', { at: e.at, vol: 0.8 }); });
  on('trialFoe', e => { if (gate('foe', 90)) play('gloomBurst', { at: e.at, vol: 0.28, pitch: 7 }); });
  const WARN = { fire: ['flameDash', 0.3, 4], bolt: ['zap', 0.45, 5], neon: ['zap', 0.4, 8], ice: ['frostInhale', 0.42, 3], moon: ['elLight', 0.9, -5], ray: ['elLight', 0.9, 0] }, FALL = { fire: ['fireBurst', 0.55, 3], bolt: ['bolt', 0.6, 2], neon: ['zapBig', 0.6, 3], ice: ['iceShatter', 0.5, 2], moon: ['dawnBurst', 0.6, -4], ray: ['dawnBurst', 0.55, 2] };
  const RING = { spore: ['bloom', 1, -5], tide: ['tideRise', 0.55, 2], toll: ['bellToll', 0.6, 0], beat: ['bassHit', 0.85, 0] };
  on('trialWarn', e => { const w = WARN[e.look]; if (w && gate('tw', 90)) play(w[0], { at: e.at, vol: w[1], pitch: w[2] }); }); on('trialHit', e => { const w = FALL[e.look]; if (w && gate('th', 60)) play(w[0], { at: e.at, vol: w[1], pitch: w[2] }); });
  on('trialPulse', e => { const w = RING[e.look]; if (w) play(w[0], { at: e.at, vol: w[1], pitch: w[2] }); }); on('trialGust', e => play('cyclone', { at: e.at, vol: 1.1, pitch: -3 }));
  on('trialSweep', e => play('nightBlade', { at: e.at })); on('sweepPass', e => play('swScythe', { at: e.at, vol: 1.1, pitch: -5 }));
  // the clock in the hall, the shards in the black water, and Tansy's stew
  on('dialWake', e => { play('clockStart', { at: e.at, vol: 0.9, pitch: -2 }); play('doorRumble', { at: e.at, vol: 0.3, pitch: 6 }); }); on('dialStand', e => play('clockStrike', { at: e.at })); on('dialTick', e => play('bigTick', { at: e.at, vol: e.vol || 0.75, pitch: (e.i || 0) % 2 ? -3 : 0 }));
  on('shardRise', e => play('nightRise', { at: e.at })); on('shardWhisper', () => play('eyeWhisper', { vol: 0.9, pitch: -4 })); on('shardTake', e => play('nightTake', { pitch: (e.n || 1) > 1 ? 2 : 0 })); on('waitDark', () => play('duskFall'));
  on('runStart', () => play('bowlsUp')); on('runGive', e => play('bowlGive', { pitch: ((e.n || 1) - 1) * 2 })); on('runWon', () => play('runWon', { delay: 0.35 })); on('runCold', () => play('trialLose', { vol: 0.8, pitch: 4 })); on('runTick', e => play('clockTick', { vol: 0.9, pitch: e.left <= 5 ? 4 : 0 }));
  on('armLift', () => play('armLift')); on('armUp', () => play('armUp')); on('armWake', () => play('armWake')); on('temperSet', () => play('temperSet')); on('armSlot', () => play('armSlot'));
}
