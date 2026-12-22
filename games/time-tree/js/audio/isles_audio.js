// When the hidden isles, the Sunpearls and the hatchlings are heard, and how loud (the sounds: kitchen_isles.js).
export const ISLES_MIX = { ribNote: 0.72, ribChord: 0.85, jawOpen: 0.7, nightBlow: 0.62, nightGone: 0.72, skyBell: 0.7, glassHit: 0.6, glassBreak: 0.8, pearlWake: 0.66, pearlLay: 0.6, firstMorning: 0.95, wreath: 0.6, runGo: 0.6, runDone: 0.7, runWin: 0.85, runLead: 0.42, runBehind: 0.36, bigSplash: 0.7, newCoat: 0.66, clothRip: 0.42, ribbonKnot: 0.7, babySneeze: 0.5, babyLand: 0.26, babyShriek: 0.42 };
export const ISLES_WET = { ribNote: 0.55, ribChord: 0.6, jawOpen: 0.4, nightBlow: 0.4, nightGone: 0.55, skyBell: 0.55, glassHit: 0.35, glassBreak: 0.4, pearlWake: 0.55, pearlLay: 0.4, firstMorning: 0.5, wreath: 0.4, runGo: 0.35, runDone: 0.45, runWin: 0.45, runLead: 0.25, runBehind: 0.25, bigSplash: 0.25, newCoat: 0.5, clothRip: 0.12, ribbonKnot: 0.4, babySneeze: 0.3, babyLand: 0.1, babyShriek: 0.3 };
export const ISLES_JIT = { ribNote: 0, ribChord: 0, skyBell: 0, pearlWake: 0, pearlLay: 0, firstMorning: 0, wreath: 0, runGo: 0, runDone: 0, runWin: 0, runLead: 0, runBehind: 0, newCoat: 0, ribbonKnot: 0, nightGone: 0, glassHit: 1, babySneeze: 1.4, babyLand: 1.4, babyShriek: 1.2 };
export const ISLES_CAP = { ribNote: 5, wreath: 4, bigSplash: 2, skyBell: 6, babyLand: 3, babySneeze: 2, babyShriek: 2, glassHit: 3 };
export const ISLES_DUCK = { ribChord: [0.35, 4], nightGone: [0.45, 3], firstMorning: [0.15, 9], runDone: [0.55, 1.8], runWin: [0.35, 3.4], newCoat: [0.6, 2], ribbonKnot: [0.6, 1.6], glassBreak: [0.6, 1.4], pearlWake: [0.55, 1.6], skyBell: [0.7, 1.2] };
const STEP = [0, 2, 4, 7, 9, 12, 14], TUNE = [74, 81, 83, 81, 79, 74, 74, 78, 83, 81, 76, 74, 81];   // (the flight song, a note for every wreath)

export function hookIsles(A, on) {
  const play = (n, o) => A.play(n, o), wide = (p, vol, keep = 0.4) => { const s = p ? A.space(p) : { pan: 0, far: 0 }; return { pan: s.pan, vol: vol * (1 - s.far * (1 - keep)) }; };
  on('ribSing', e => play('ribNote', { ...wide(e.at, 1, 0.6), pitch: e.n })); on('ribChord', () => play('ribChord')); on('jawOpen', () => play('jawOpen'));
  on('nightBlow', e => play('nightBlow', { ...wide(e.at, 1, 0.6), pitch: (e.n || 1) * 2 - 2 })); on('nightGone', e => play('nightGone', { vol: e.soft ? 0.5 : 1 }));
  on('skyBell', e => play('skyBell', { ...wide(e.at, 1, 0.5), pitch: e.n })); on('glassHit', e => play('glassHit', { at: e.at, pitch: (e.n || 1) * 2 - 2 })); on('glassBreak', e => play('glassBreak', { at: e.at }));
  on('pearlWake', e => play('pearlWake', { pitch: [0, 5, 7][((e.n || 1) - 1) % 3] })); on('pearlLay', e => play('pearlLay', { pitch: STEP[((e.n || 1) - 1) % 7] })); on('morning', () => play('firstMorning'));
  on('runStart', () => play('runGo')); on('wreath', e => play('wreath', { pitch: (e.last ? 86 : TUNE[e.n % TUNE.length]) - 74 })); on('runSplash', () => play('bigSplash')); on('runLead', () => play('runLead')); on('runBehind', () => play('runBehind'));
  on('runDone', e => play(e.won || (e.better && !e.first) ? 'runWin' : 'runDone')); on('coat', e => play('newCoat', { vol: e.isNew ? 1 : 0.6 }));
  on('clothRip', () => play('clothRip')); on('ribbonTied', () => play('ribbonKnot')); on('babyTickle', e => { play('babyShriek', { at: e.at }); play('babyTrill', { at: e.at, delay: 0.5, vol: 0.7 }); });
  on('babySneeze', e => play('babySneeze', { at: e.at, pitch: e.pitch || 0 })); on('babyLand', e => play('babyLand', { at: e.at })); on('babyLaugh', e => play('babyShriek', { at: e.at, pitch: e.pitch || 0 }));
}
