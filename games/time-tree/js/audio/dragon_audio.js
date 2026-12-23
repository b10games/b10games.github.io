// When Nimbus is heard, and how loud (its sounds are made in kitchen_dragon.js), the wind round Sprig's ears in the
// air, and the tune that is played while they fly: Nimbus's own lonely song, not lonely any more.
import { clamp } from '../core/engine.js';
import { ISLES_MIX, ISLES_WET, ISLES_JIT, ISLES_CAP, ISLES_DUCK, hookIsles } from './isles_audio.js';
export const DRAGON_MIX = {
  ...ISLES_MIX,
  drSong: 0.8, drJoy: 0.85, drNote: 0.62, beanNote: 0.5, drYawn: 0.5, drChirp: 0.42, drCoo: 0.46, drPurr: 0.42, drSniff: 0.3, drSneeze: 0.8, drHuff: 0.46, drGrowl: 0.55, drRoar: 0.85, drFlap: 0.4, drStep: 0.3, drLeap: 0.68, drLand: 0.75, drRoll: 0.55, drSkim: 0.42, drBreath: 0.8, drBonk: 0.62, drCatch: 0.72,
  nestBite: 0.55, eggKnock: 0.42, eggCrack: 0.6, eggHatch: 0.75, babyPeep: 0.4, babyTrill: 0.4, dragonBond: 0.85, sunpearl: 0.7
};
export const DRAGON_WET = { ...ISLES_WET, drSong: 0.5, drJoy: 0.45, drNote: 0.45, beanNote: 0.35, drYawn: 0.2, drChirp: 0.22, drCoo: 0.25, drPurr: 0.1, drSneeze: 0.25, drGrowl: 0.2, drRoar: 0.5, drFlap: 0.12, drLeap: 0.2, drLand: 0.2, drRoll: 0.15, drBreath: 0.25, drCatch: 0.25, eggKnock: 0.35, eggCrack: 0.35, eggHatch: 0.4, babyPeep: 0.3, babyTrill: 0.3, dragonBond: 0.5, sunpearl: 0.5 };
export const DRAGON_JIT = { ...ISLES_JIT, drChirp: 1.6, drCoo: 1.2, drHuff: 1, drFlap: 1, drStep: 1.4, drSkim: 1.2, drBreath: 0.6, nestBite: 1.6, eggKnock: 1.2, babyPeep: 1.6, babyTrill: 1.4, drNote: 0, beanNote: 0 };
export const DRAGON_CAP = { ...ISLES_CAP, drFlap: 2, drStep: 3, drSkim: 2, drPurr: 1, drSong: 1, drJoy: 1, drGrowl: 1, drRoar: 1, nestBite: 3, babyPeep: 3, babyTrill: 2, drNote: 3, beanNote: 3 };
export const DRAGON_DUCK = { ...ISLES_DUCK, drRoar: [0.6, 1.8], drSong: [0.4, 7], drJoy: [0.25, 6], dragonBond: [0.35, 4], eggHatch: [0.5, 2], sunpearl: [0.5, 2.4] };

// the flight theme, eight bars: [bar, step, length, note]; it begins with the first three notes of the song
export const FLIGHT_TUNE = [[0, 0, 4, 74], [0, 4, 4, 81], [0, 8, 8, 83], [1, 0, 4, 81], [1, 4, 4, 79], [1, 8, 8, 74], [2, 0, 4, 74], [2, 4, 4, 78], [2, 8, 8, 83], [3, 0, 12, 81], [3, 12, 4, 76],
  [4, 0, 4, 74], [4, 4, 4, 81], [4, 8, 8, 86], [5, 0, 4, 83], [5, 4, 4, 81], [5, 8, 4, 79], [5, 12, 4, 83], [6, 0, 6, 79], [6, 6, 2, 78], [6, 8, 8, 76], [7, 0, 4, 76], [7, 4, 4, 78], [7, 8, 8, 81]];

const VOICE = { yawn: 'drYawn', song: 'drSong', chirp: 'drChirp', purr: 'drPurr', sniff: 'drSniff', sneeze: 'drSneeze', coo: 'drCoo', huff: 'drHuff', breath: 'drHuff', growl: 'drGrowl', roar: 'drRoar', joy: 'drJoy' };

export function hookDragon(A, on, app) {
  const play = (n, o) => A.play(n, o), last = {}, where = e => e.at || (app.riding && app.riding.n && app.riding.n.pos), mine = () => !!(app.player && app.player.ride && app.player.ride.icon === 'dragon');
  const gate = (k, ms) => { const t = performance.now(); if (t - (last[k] ?? -1e9) < ms) return false; last[k] = t; return true; };
  const far = (p, vol, keep = 0.35) => { const s = A.space(p); return { pan: s.pan, vol: vol * (1 - s.far * (1 - keep)) }; };      // (its song carries over half the sky)
  on('dragonVoice', e => { const n = VOICE[e.id]; if (!n || !gate('v' + e.id, 180)) return; if (e.id === 'song' || e.id === 'roar' || e.id === 'joy') play(n, Object.assign(far(where(e), e.vol ?? 1), { pitch: e.pitch || 0 })); else play(n, { at: where(e), vol: (e.vol ?? 1) * (e.id === 'breath' ? 0.35 : 1), pitch: e.pitch || 0 }); });
  on('dragonFlap', e => play('drFlap', { at: where(e), vol: (mine() ? 0.62 : 1) * (0.55 + 0.45 * (e.k ?? 1)), pitch: mine() ? -1 : 0 }));
  on('dragonStep', e => play('drStep', { at: where(e), vol: e.run ? 1.1 : 0.7 }));
  on('dragonLeap', e => play('drLeap', { at: where(e) })); on('dragonLand', e => play('drLand', { at: where(e), vol: 0.6 + 0.5 * (e.hard || 0), pitch: 2 - 3 * (e.hard || 0) }));
  on('dragonSkim', e => { if (gate('skim', 260)) play(e.grass ? 'dash' : 'drSkim', { at: where(e), vol: e.sea ? 0.8 : 1, pitch: e.wet ? 3 : 0 }); });
  on('dragonBreath', e => play('drBreath', { at: where(e) })); on('dragonRoll', () => play('drRoll')); on('dragonBonk', e => play('drBonk', { at: where(e), vol: 0.6 + 0.5 * (e.hard || 0) }));
  on('dragonCatch', () => play('drCatch')); on('dragonRescue', () => play('drRoar', { vol: 0.5, pitch: 3 })); on('dragonSprint', () => play('drFlap', { vol: 1.2, pitch: -4 }));
  on('dragonWinded', () => play('drHuff', { vol: 0.9 })); on('dragonJoy', () => { if (gate('joy', 14000)) { play('drChirp', { vol: 0.9, pitch: 2 }); play('drCoo', { vol: 0.7, delay: 0.35, pitch: 4 }); } });
  on('dragonCall', () => [0, 7, 9].forEach((n, i) => play('beanNote', { delay: i * 0.17, pitch: n, vol: 0.9 })));      // (Sprig whistles the first three notes of the song)
  on('dragonArrive', e => play('drCoo', { at: where(e), vol: 0.9 })); on('dragonPet', () => { play('drPurr', { vol: 1 }); play('drPurr', { vol: 0.9, delay: 1.3 }); }); on('dragonMount', () => play('leap', { vol: 0.5 }));
  on('dragonNote', e => play('drNote', { at: where(e), pitch: e.n })); on('beanNote', e => play('beanNote', { pitch: e.n, vol: e.bad ? 0.7 : 1 })); on('dragonBond', () => play('dragonBond'));
  on('tagged', e => [0, 4, 7, 12].forEach((n, i) => play('beanNote', { delay: i * 0.07, pitch: n + e.n * 2, vol: 0.55 }))); on('steedNew', e => { if (e.id === 'nimbus') play('drJoy', { vol: 0.5, delay: 0.4 }); });
  on('nestBite', e => { if (gate('nb', 90)) play('nestBite', { at: e.at }); }); on('eggKnock', e => play('eggKnock', { at: e.at, pitch: e.pitch || 0 })); on('eggCrack', e => play('eggCrack', { at: e.at })); on('eggHatch', e => play('eggHatch', { at: e.at }));
  on('babyPeep', e => play(e.trill ? 'babyTrill' : 'babyPeep', { at: e.at, pitch: e.pitch || 0, vol: e.vol ?? 1 })); hookIsles(A, on); on('sunpearl', () => play('sunpearl'));
  // the wind round their ears: louder and higher the faster they go
  let W = null; (A.ticks || (A.ticks = [])).push(() => {
    const ctx = A.ctx; if (!ctx || ctx.state !== 'running') return; const R = app.riding, live = mine() && R.n.air && (app.state === 'play' || app.state === 'cine'), v = live ? clamp((R.spd - 6) / 55, 0, 1) : 0;
    if (!W) { if (!live || !A.bufs.drWind) return; const src = ctx.createBufferSource(); src.buffer = A.bufs.drWind[0]; src.loop = true; const g = ctx.createGain(); g.gain.value = 0; src.connect(g); g.connect(A.sfx); src.start(); W = { src, g }; }
    W.g.gain.setTargetAtTime(v * v * 0.42 + v * 0.12, ctx.currentTime, 0.18); W.src.playbackRate.setTargetAtTime(0.8 + v * 0.55, ctx.currentTime, 0.25);
    if (!live && W.g.gain.value < 0.002) { W.src.stop(); W = null; }
  });
}
