// When the last fight is heard, and how loud (its sounds are made in kitchen_king.js), and its music: Orin's song again.
// While he reads it is an angry song, when the friends come it gets its last note back, and when he holds on it is the
// same tune with sad chords under it and a clock that has begun to go.
export const KING_MIX = { kingLine: 0.85, keeperLine: 0.62, bookTurn: 0.4, bookShut: 1, bookDrop: 0.8, quillBig: 0.42, quillFast: 0.44, quillSlam: 0.85, quillSwipe: 0.72, pageTear: 0.5, pageFly: 0.36, pageBack: 0.72, ringWrite: 0.7, wallWrite: 0.95, cloakRise: 0.75, kingBreath: 0.7, cloakWind: 0.6, cloakWhirl: 0.8, kingHurt: 0.62, kingFall: 0.95, kingSigh: 0.6, kingInk: 0.62, inkCall: 0.8,
  echoStag: 0.8, echoRun: 0.85, echoBird: 0.62, echoLock: 0.5, echoLand: 0.95, echoMachine: 0.75, echoAim: 0.55, echoBeam: 0.8, wordsClose: 0.95, heartBeat: 0.75, friendsAnswer: 1, inkBreak: 0.9, wordsOff: 0.9, antlerHit: 0.95, heartGlow: 0.62, heartPull: 0.8, heartBurst: 0.95, keepersRise: 0.65, paperHit: 0.66, keeperWake: 0.75, keptBlock: 0.42, greatStart: 0.95, greatTock: 0.62, greatStop: 1, handHit: 0.85 };
export const KING_WET = { kingLine: 0.55, keeperLine: 0.6, bookShut: 0.5, bookDrop: 0.35, quillSlam: 0.28, quillSwipe: 0.2, pageBack: 0.35, ringWrite: 0.25, wallWrite: 0.5, cloakRise: 0.4, kingBreath: 0.5, kingHurt: 0.4, kingFall: 0.45, kingSigh: 0.5, inkCall: 0.5, echoStag: 0.45, echoBird: 0.45, echoMachine: 0.35, echoBeam: 0.3, wordsClose: 0.5, friendsAnswer: 0.65, inkBreak: 0.4, wordsOff: 0.45, antlerHit: 0.35, heartGlow: 0.45, heartBurst: 0.4, keepersRise: 0.45, keeperWake: 0.5, greatStart: 0.5, greatTock: 0.45, greatStop: 0.65 };
export const KING_JIT = { bookTurn: 0.6, quillBig: 0.6, quillFast: 0.5, quillSlam: 0.7, quillSwipe: 0.5, pageFly: 1.4, paperHit: 0, cloakWhirl: 0.5, kingHurt: 0.7, keptBlock: 0.8, echoRun: 0.3 };
export const KING_CAP = { kingLine: 1, keeperLine: 1, quillBig: 2, quillFast: 2, pageFly: 4, pageBack: 4, ringWrite: 3, kingHurt: 1, heartBeat: 2, greatTock: 3, paperHit: 3, keptBlock: 2 };
export const KING_DUCK = { bookShut: [0.35, 1.2], wallWrite: [0.5, 2.2], wordsClose: [0.3, 3.4], friendsAnswer: [0.12, 6.4], inkBreak: [0.6, 0.8], heartBurst: [0.6, 0.9], greatStart: [0.4, 2.6], greatStop: [0.35, 2.6], kingFall: [0.4, 2] };

// ---------- the music ----------
const _ = null, D_MAJ = [0, 2, 4, 6, 7, 9, 11], D_MIN = [0, 2, 3, 5, 7, 8, 10];
// the song in minor: [bar, step, length, note]
const ANGRY = [[0, 0, 6, 77], [0, 6, 2, 76], [0, 8, 4, 74], [0, 12, 4, 69], [1, 0, 8, 70], [1, 8, 8, 74], [2, 0, 6, 74], [2, 6, 2, 72], [2, 8, 4, 70], [2, 12, 4, 67], [3, 0, 14, 69],
  [4, 0, 6, 77], [4, 6, 2, 76], [4, 8, 4, 74], [4, 12, 4, 69], [5, 0, 4, 70], [5, 4, 4, 74], [5, 8, 8, 77], [6, 0, 6, 79], [6, 6, 2, 77], [6, 8, 4, 76], [6, 12, 4, 74], [7, 0, 4, 76], [7, 4, 12, 73]];
export function kingMusic(EVENING, MORNING) {
  const eight = [0, 2, 1, 2, 3, 2, 1, 2, 0, 2, 1, 2, 4, 3, 2, 1];
  return {
    fast: { lastboss: 1, lastfriends: 1, lasthold: 1 },
    prog: { lastboss: ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb', 'Gm', 'A'], lastfriends: ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'A', 'D'], lasthold: ['Bm', 'G', 'Em', 'A', 'Bm', 'G', 'Em', 'F#'], stay: ['Dm', 'Dm', 'Bb', 'Dm'], alone: ['Bm', 'G', 'Em', 'A', 'Bm', 'G', 'Em', 'F#'], solo: ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G', 'A'] },
    moods: {
      // he reads, he remembers: brass and the old men's choir have the tune
      lastboss: { bpm: 126, scale: D_MIN, stabs: true, tune: ANGRY, by: [[['i_brass', 'brass', -12, 0.62, 0], ['i_low', 'low', -24, 0.5, 4]], [['i_low', 'low', -24, 0.75, 0], ['i_solo', 'solo', 0, 0.3, 4]]], mix: { strings: 0.8, taiko: 0.85, kick: 0.4, frame: 0.4, brass: 0.62, low: 0.5, choir: 0.42, solo: 0.5, pad: 0.3, bass: 0.62, cymbal: 0.45, bell: 0.22 } },
      // somebody came: the same song in the light, with its last note
      lastfriends: { bpm: 132, scale: D_MAJ, stabs: true, tune: MORNING, by: [[['i_brass', 'brass', -12, 0.6, 0], ['i_flute', 'flute', 0, 0.34, 0], ['i_solo', 'solo', 0, 0.3, 4]], [['i_solo', 'solo', 0, 0.42, 0], ['i_flute', 'flute', 12, 0.2, 4], ['i_brass', 'brass', -12, 0.5, 4]]], mix: { strings: 0.66, harp: 0.6, taiko: 0.85, kick: 0.45, frame: 0.42, brass: 0.62, choir: 0.6, solo: 0.6, flute: 0.6, pad: 0.42, bass: 0.62, cymbal: 0.5, bell: 0.25, shaker: 0.2 }, harp: [0, 2, 4, 2, 3, 5, 4, 2, 0, 2, 4, 5, 6, 5, 4, 2] },
      // he holds on: two ticks in every second, a heart, and one voice. It stops before the end again
      lasthold: { bpm: 120, scale: D_MAJ, tune: EVENING, by: [[['i_solo', 'solo', 0, 0.46, 0], ['i_strings', 'strings', -24, 0.3, 4]], [['i_solo', 'solo', -12, 0.5, 0], ['i_flute', 'flute', 0, 0.34, 0], ['i_solo', 'solo', 0, 0.3, 4]]], mix: { strings: 0.66, solo: 0.72, flute: 0.5, choir: 0.5, low: 0.34, taiko: 0.72, pad: 0.45, bass: 0.55, harp: 0.4, bell: 0.2, cymbal: 0.4, brass: 0.26, hat: 0.5 }, harp: [0, _, 2, _, 4, _, 2, _, 3, _, 5, _, 4, _, 2, _], clock: [[0, 0.8], [4, 0.45], [8, 0.65], [12, 0.45]] },
      // held by everything he wrote
      stay: { bpm: 60, scale: D_MIN, mix: { low: 0.55, pad: 0.34, bell: 0.16, bass: 0.36 } },
      // he called too, once
      alone: { bpm: 66, scale: D_MAJ, tune: EVENING, by: [[['i_solo', 'solo', -12, 0.5, 0]]], mix: { solo: 0.7, pad: 0.36, bass: 0.25 } },
      // a music box, and nothing else
      solo: { bpm: 50, scale: D_MAJ, tune: EVENING, by: [[['i_box', 'box', 0, 0.5, 0]], [['i_box', 'box', 0, 0.42, 0], ['i_box', 'box', 12, 0.14, 2]]], mix: { box: 0.8, pad: 0.1 } }
    },
    rhy: {
      bass: { lastboss: [[0, 'r', 3], [3, 'r', 3], [6, 'r', 2], [8, 'r', 3], [11, 'f', 3], [14, 'o', 2]], lastfriends: [[0, 'r', 3], [3, 'r', 1], [4, 'o', 2], [6, 'r', 2], [8, 'r', 3], [11, 'f', 1], [12, 'o', 2], [14, 'f', 2]], lasthold: [[0, 'r', 6], [6, 'r', 2], [8, 'f', 6], [14, 'o', 2]], stay: [[0, 'r', 16]], alone: [[0, 'r', 16]] },
      frame: { lastboss: [[0, 1], [2, 0.5], [4, 0.7], [6, 0.5], [8, 0.9], [10, 0.5], [12, 0.7], [14, 0.6]], lastfriends: [[0, 1], [3, 0.6], [4, 0.8], [6, 0.6], [8, 0.9], [11, 0.6], [12, 0.8], [14, 0.7]] },
      kick: { lastboss: [[0, 1], [6, 0.6], [8, 0.9], [14, 0.5]], lastfriends: [[0, 1], [4, 0.7], [8, 0.95], [12, 0.7]] },
      taiko: { lastboss: [[0, 1], [3, 0.55], [8, 0.85], [11, 0.55]], lastfriends: [[0, 1], [3, 0.5], [6, 0.7], [8, 0.9], [12, 0.7], [14, 0.55], [15, 0.4]], lasthold: [[0, 0.95], [1, 0.55], [8, 0.75], [9, 0.45]] },
      shaker: { lastfriends: [0, 2, 4, 6, 8, 10, 12, 14] },
      strings: { lastboss: [0, 0, 3, 0, 0, 2, 0, 3, 0, 0, 3, 0, 4, 3, 2, 1], lastfriends: eight, lasthold: [0, 1, 2, 1, 3, 1, 2, 1, 0, 1, 2, 1, 4, 3, 2, 1] }
    }
  };
}
// which of them it is now (audio.js asks twice a second while he is there); null: the evening goes on
export function kingMood(K) {
  if (!K) return null; if (K.state === 'knees' || K.state === 'small') return 'solo'; if (!K.awake) return null; if (K.state === 'over') return 'stay';
  return K.phase >= 3 ? 'lasthold' : K.phase === 2 && K.friends ? 'lastfriends' : 'lastboss';
}

// ---------- when ----------
const LINE = [4.2, 3, 3.2, 2.4, 3.4, 3.2, 5.4, 2, 2, 2.2, 6.6, 1.6, 3.2, 3.6], ECHO = { stag: 0, bird: 1, machine: 2 };
export function hookKing(A, on, app) {
  const play = (n, o) => A.play(n, o), last = {}, gate = (k, ms) => { const t = performance.now(); if (t - (last[k] ?? -1e9) < ms) return false; last[k] = t; return true; };
  // (he is heard over the whole court)
  const wide = (p, vol = 1, keep = 0.65) => { const s = p ? A.space(p) : { pan: 0, far: 0 }; return { pan: s.pan * 0.8, vol: vol * (1 - s.far * (1 - keep)) }; };
  const K = () => app.boss, him = () => K() && K().pos;
  // what he says, and the music steps back while he says it
  const line = (i, vol = 1) => { play('kingLine', { v: i, vol }); A.duck(0.42, LINE[i] || 3); };
  on('kingLine', e => line(e.i)); on('kingSays', e => { if (e.k === 4) line(12); }); on('keeperSays', e => { play('keeperLine', { v: e.i }); A.duck(0.55, 3.4); });
  // things that go on until they stop: he writes, a heart beats
  let pen = null, heart = 0; const loop = (n, p, every, vol) => { pen = { n, p, every, vol, t: 0 }; };
  (A.ticks || (A.ticks = [])).push(dt => {
    if (pen) { const B = K(); if (pen.fast && !(B && B.state === 'write')) pen = null; else if ((pen.t -= dt) <= 0) { pen.t = pen.every; play(pen.n, wide(pen.p, pen.vol)); } }
    const B = K(); if (B && B.awake && B.state === 'over') { if ((heart -= dt) <= 0) { heart = 1.3; play('heartBeat'); } } else heart = 1.6;
  });
  on('kingScratch', e => { if (e.on) loop('quillBig', e.p, 1.35, 1); else pen = null; });
  on('kingWrite', e => { play('kingSigh', wide(e.p, 0.9)); loop('quillFast', e.p, 0.86, 1); pen.fast = true; pen.t = 0.5; }); on('kingWrote', e => { pen = null; play('inkRise', wide(e.p, 0.6)); });
  // the first look, and up
  on('kingLook', e => play('kingBreath', wide(e.p, 1, 0.85))); on('kingStand', e => { play('cloakRise', wide(e.p, 1, 0.85)); play('bookTurn', { ...wide(e.p, 0.8), delay: 0.4 }); });
  on('kingHeart', e => play('heartGlow', wide(e.p, 1, 0.8))); on('kingWall', () => play('wallWrite')); on('kingShut', e => play('bookShut', wide(e.p, 1, 0.8)));
  on('kingSink', e => play('kingInk', { ...wide(e.p), v: 1 })); on('kingRise', e => { play('kingInk', { ...wide(e.p), v: 0 }); play('cloakRise', { ...wide(e.p, 0.55), delay: 0.15 }); });
  on('kingDrop', e => play('bookDrop', { ...wide(e.p), delay: 0 })); on('kingFall', e => { play('kingHurt', { ...wide(e.p, 1.2), pitch: -2 }); play('kingFall', { ...wide(e.p, 1, 0.85), delay: 1.08 }); });
  // his attacks
  on('kingStay', () => { if (gate('stay', 6000)) line(11, 1); });
  on('kingRing', e => { const f = (K() && K().phase) || 1; play('ringWrite', { at: e.p, pitch: f >= 3 ? 2.6 : f === 2 ? 1.26 : 0, vol: 1.1 }); });
  on('kingSlam', e => play('quillSlam', wide(e.p))); on('kingNib', e => { if (gate('nib', 70)) play('inkSpike', { at: e.p, vol: 0.55, pitch: 3 }); });
  on('kingTear', e => play('pageTear', wide(e.p))); on('kingPage', e => { if (gate('page', 60)) play('pageFly', wide(e.p)); }); let combo = 0, comboT = 0;
  on('kingReturn', e => { if (!gate('ret', 45)) return; const t = performance.now(); combo = t - comboT < 2200 ? combo + 1 : 0; comboT = t; play('pageBack', { ...wide(e.p), pitch: [0, 2, 4, 5, 7, 9, 12][Math.min(6, combo)] }); });
  on('kingSwipe', e => play('quillSwipe', { ...wide(e.p, 1 + (e.i || 0) * 0.1), pitch: [0, 1.5, -2][(e.i || 0) % 3] })); on('kingWhirl', e => play(e.s === 'go' ? 'cloakWhirl' : 'cloakWind', wide(e.p)));
  on('kingCall', e => play('inkCall', wide(e.p, 1, 0.8)));
  on('kingHurt', e => { if (gate('hurt', 700)) play('kingHurt', wide(e.p, 0.9)); }); on('kingKept', e => { if (gate('kept', 110)) play('keptBlock', { at: e.p }); });
  // the three, in ink
  on('kingEcho', e => {
    const o = wide(e.p, 1, 0.75); if (e.s === 'rise') play('kingInk', { ...o, v: 0, vol: o.vol * 0.7 }); else if (e.s === 'up') play(['echoStag', 'echoBird', 'echoMachine'][ECHO[e.k]], o);
    else if (e.s === 'run') play('echoRun', o); else if (e.s === 'lock') play('echoLock', o); else if (e.s === 'land') play('echoLand', o); else if (e.s === 'aim') play('echoAim', o); else if (e.s === 'beam') play('echoBeam', o);
  });
  // everything he wrote closes over Sprig; the ribbon pulls; and somebody hears a whistle
  on('kingOver', () => play('wordsClose')); on('kingWants', () => play('doorTug', { pitch: 3, vol: 0.9 }));
  on('kingFriend', e => {
    const o = wide(e.p, 1, 0.75);
    if (e.s === 'answer') play('friendsAnswer'); else if (e.s === 'free') play('wordsOff'); else if (e.s === 'break') play('inkBreak', { ...o, v: ECHO[e.k] ?? 0 }); else if (e.s === 'hoof') { if (gate('hoof', 70)) { play('hoof', o); play('wade', { ...o, vol: o.vol * 0.8 }); } }
    else if (e.s === 'cry') { if (e.k === 'bird') play('rocCry', { ...o, vol: o.vol * 0.9 }); else { play('snort', o); play('noonBell', { ...o, vol: o.vol * 0.4, pitch: 12 }); } }
    else if (e.s === 'call') { play('whistle', { vol: 0.8 }); if (e.k === 'dragon') play('drCoo', { delay: 0.45, vol: 0.8 }); else if (e.k === 'bird') play('rocCry', { delay: 0.45, vol: 0.55, pitch: 2 }); else if (e.k === 'stag') play('snort', { delay: 0.4 }); else play('servo', { delay: 0.4, pitch: -3 }); }
    else if (e.s === 'hit') play('antlerHit', o); else if (e.s === 'gust') { play('rocFlap', o); play('rocGust', o); } else if (e.s === 'land') { play('crash', { ...o, vol: o.vol * 0.7, pitch: -2 }); play('hexWall', { ...o, delay: 0.15 }); } else if (e.s === 'blow') play('drBreath', o); else if (e.s === 'stand') play('choir', { vol: 0.5 });
  });
  // he holds on
  on('kingPull', e => { play('heartPull', wide(e.p, 1, 0.8)); if (gate('mine', 14000)) line(13); }); on('kingBurst', e => play('heartBurst', wide(e.p, 1, 0.8)));
  on('kingGather', e => play('cloakRise', wide(e.p, 0.8))); on('kingOpen', e => { play('heartGlow', wide(e.p)); play('kingSigh', { ...wide(e.p, 0.8), delay: 0.25 }); });
  on('kingKeepers', e => { if (e.s === 'rise') play('keepersRise', wide(e.p)); else if (e.s === 'hit') play('paperHit', { at: e.p, pitch: ((e.n || 1) - 1) * 2 }); else if (e.s === 'wake') play('keeperWake', { ...wide(e.p, 1, 0.8), v: e.i || 0 }); });
  on('kingHand', e => { if (e.s === 'start') play('greatStart'); else if (e.s === 'stop') play('greatStop'); else if (e.s === 'hit') play('handHit', { at: e.p }); else play('greatTock', { v: (e.n || 0) % 2 }); });
}
