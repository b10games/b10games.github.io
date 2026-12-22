// When Mournwing is heard, and how loud (her sounds are made in kitchen_roc.js). Many feathers and tears at once share
// the room: the first few are heard, the rest are left out.
export const ROC_MIX = {
  rocCry: 0.95, rocWhimper: 0.5, rocWail: 0.72, rocHurt: 0.7, rocFall: 0.9, rocSong: 0.85, rocFlap: 0.5, rocShake: 0.5, rocGust: 0.72, rocSlap: 0.85, rocRise: 0.72, rocHunt: 0.55, rocDive: 0.8, rocLand: 0.85, rocWall: 0.85, rocEyeStorm: 0.8, rocEye: 0.66,
  rocStep: 0.42, rocPeck: 0.5, rocStab: 0.78, rocFeather: 0.42, rocStick: 0.44, rocReturn: 0.4, rocCharge: 0.5, rocArc: 0.6, rocTear: 0.34, rocTearDrop: 0.55, rocThorn: 0.72, rocThornOut: 0.85, plumeGift: 0.7
};
export const ROC_WET = { rocCry: 0.55, rocWhimper: 0.45, rocWail: 0.6, rocHurt: 0.35, rocFall: 0.55, rocSong: 0.5, rocFlap: 0.2, rocGust: 0.25, rocSlap: 0.3, rocRise: 0.3, rocHunt: 0.35, rocDive: 0.3, rocLand: 0.35, rocWall: 0.4, rocEyeStorm: 0.4, rocEye: 0.5, rocStep: 0.15, rocStab: 0.3, rocStick: 0.4, rocReturn: 0.3, rocArc: 0.25, rocTear: 0.35, rocTearDrop: 0.4, rocThorn: 0.35, rocThornOut: 0.5, plumeGift: 0.45 };
export const ROC_JIT = { rocCry: 0.8, rocWhimper: 1, rocHurt: 1.4, rocFlap: 1.2, rocGust: 1, rocSlap: 0.8, rocStep: 1.4, rocPeck: 1.2, rocStab: 1, rocFeather: 1.2, rocArc: 1, rocTear: 1.4, rocTearDrop: 1.4 };
export const ROC_CAP = { rocCry: 1, rocWail: 1, rocFlap: 3, rocStep: 2, rocFeather: 3, rocStick: 5, rocReturn: 3, rocArc: 2, rocTear: 3, rocTearDrop: 3, rocCharge: 1, rocHurt: 1, rocGust: 2, rocHunt: 1 };
export const ROC_DUCK = { rocCry: [0.55, 2.2], rocWall: [0.5, 2.6], rocFall: [0.35, 3], rocThornOut: [0.3, 3], rocSong: [0.12, 7.4], plumeGift: [0.3, 3], rocEyeStorm: [0.65, 1.8] };

// the feathers in the floor ring one after another up an open scale, so a whole fan of them makes a chord
const RING = [0, 5, 7, 12, 3, 10, 15, 17];

export function hookRoc(A, on, boss) {
  const play = (n, o) => A.play(n, o), at = e => e.at || boss(), last = {}; let ring = 0;
  const gate = (k, ms) => { const t = performance.now(); if (t - (last[k] ?? -1e9) < ms) return false; last[k] = t; return true; };
  // (heard over the whole island, from the side she is on: her cry carries much further than other sounds)
  const far = (p, vol) => { const s = A.space(p); return { pan: s.pan, vol: vol * (1 - s.far * 0.7) }; };
  on('rocCry', e => { if (e.soft) play('rocWhimper', { at: at(e) }); else { const o = far(at(e), e.far ? 0.6 : 1); play('rocCry', { ...o, pitch: e.far ? -2 : 0 }); } });
  on('rocWeep', e => play('rocWail', far(at(e), 1))); on('rocHurt', e => play(e.last ? 'rocFall' : 'rocHurt', far(at(e), 1)));
  on('rocSong', e => play('rocSong', far(at(e), 1)));
  on('rocEye', e => play('rocEye', far(at(e), 1))); on('rocWall', () => play('rocWall')); on('rocEyeStorm', () => play('rocEyeStorm'));
  // (the big beats of a fight, and softer ones when she flies for the joy of it)
  on('rocFlap', e => play('rocFlap', { at: at(e), vol: e.big ? 1.1 : 0.6 })); on('rocStep', e => play('rocStep', { at: at(e) }));
  on('rocShake', e => play('rocShake', { at: at(e) })); on('rocRise', e => play('rocRise', { at: at(e) })); on('rocLand', e => play('rocLand', { at: at(e), vol: e.hard ? 1.15 : 0.6, pitch: e.hard ? 0 : 2 }));
  on('rocHunt', e => play('rocHunt', { ...far(at(e), 1) })); on('rocDive', e => play('rocDive', { ...far(at(e), 1) }));
  // before a blow: a short sound for each, so the ear learns them too
  on('rocWind', e => { const k = e.kind, o = { at: at(e) }; if (k === 'peck') play('rocWhimper', { ...o, vol: 0.7, pitch: 6 }); else if (k === 'slap' || k === 'sweep') play('rocFlap', { ...o, pitch: -3, vol: 1 }); else if (k === 'gust') play('windUp', { ...o, pitch: -5 }); else if (k === 'feathers') play('rocShake', { ...o, pitch: 3, vol: 0.8 }); else if (k === 'stalk') play('rocStep', o); });
  on('rocPeck', e => play('rocPeck', { at: at(e) })); on('rocStab', e => play('rocStab', { at: at(e) })); on('rocSlap', e => play('rocSlap', { at: at(e) })); on('rocGust', e => play('rocGust', { at: at(e), vol: e.soft ? 0.5 : 1 }));
  on('rocFeather', e => { if (gate('fe', 55)) play('rocFeather', { at: at(e) }); });
  on('rocStick', e => { if (gate('st', 45)) play('rocStick', { at: at(e), pitch: RING[ring++ % RING.length] }); });
  on('rocReturn', e => { if (gate('re', 55)) play('rocReturn', { at: at(e) }); });
  on('rocCharge', e => play('rocCharge', { at: at(e) })); on('rocZap', e => play('rocArc', { at: at(e), vol: e.soft ? 0.7 : 1 }));
  on('rocTear', e => { if (gate('te', 90)) play('rocTear', { at: at(e) }); }); on('rocTearDrop', e => play('rocTearDrop', { at: at(e) }));
  on('rocStrike', e => { if (gate('sk', 120)) play('bolt', { at: at(e), vol: 0.5, pitch: 3 }); play('rocTearDrop', { at: at(e), vol: 0.8 }); });
  on('rocThorn', () => play('rocThorn')); on('rocThornOut', () => play('rocThornOut'));
  // her gifts: the plume, and the wing beat of her armour
  on('plume', () => play('plumeGift')); on('wingBeat', () => { play('rocFlap', { pitch: 7, vol: 0.9 }); play('sparkle', { vol: 0.4, pitch: 3 }); });
}
