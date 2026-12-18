// Bean Dungeons' sound system. sfxdsp.js cooks every sound effect and every instrument from maths, in a Worker, as
// soon as the page opens (a few versions of each, so nothing repeats exactly). This file plays them: in stereo from
// where they happen, quieter and with more cave echo far away, through a mixer that keeps big moments clear, plus
// music that is played live from patterns and follows the fight (calm, fighting, frantic, boss) in each dungeon's key.
const AC = window.AudioContext || window.webkitAudioContext;
const SR = 32000;

// how loud each sound sits in the mix (every sound is cooked to the same loudness)
const MIX = {
  hit: 0.5, heavyhit: 0.66, crit: 0.5, zdie: 0.56, splat: 0.5, stab: 0.48, impact: 0.66,
  slash: 0.52, heavyslash: 0.62, whoosh: 0.46, dash: 0.46, throw: 0.42, catch: 0.38, whirr: 0.38, gust: 0.5, jump: 0.32, land: 0.36,
  step: 0.12, roll: 0.42, dodge: 0.42, thud: 0.56, twirl: 0.42, flurry: 0.48, cross: 0.52, raise: 0.46, katana: 0.56,
  slam: 0.8, bslam: 0.9, explode: 0.8, nova: 0.8, ultboom: 1, thump: 0.56, poof: 0.42, crack: 0.58, gunshot: 0.7, whistle: 0.38,
  clang: 0.52, trap: 0.52, zap: 0.46, thunder: 0.85, ice: 0.42, freeze: 0.46, shatter: 0.56, souls: 0.46, void: 0.56, rift: 0.5,
  vortex: 0.5, heal: 0.46, hiss: 0.36, dragon: 0.75, roar: 0.8, growl: 0.3, bite: 0.46, spit: 0.42, spawn: 0.44, warn: 0.5,
  chime: 0.46, beam: 0.55, surge: 0.56, charge: 0.46, magnet: 0.5, splash: 0.56, pop: 0.42, bubbles: 0.38, card: 0.42, trick: 0.42,
  tick: 0.36, clock: 0.56, rewind: 0.46, twang: 0.5, arrow: 0.42, chord: 0.56, hurt: 0.66, death: 0.75, cheer: 0.46,
  ultcharge: 0.75, ultriser: 0.55, ultready: 0.55,
  click: 0.42, hover: 0.22, back: 0.38, deny: 0.46, coin: 0.3, ping: 0.32, buy: 0.55, ready: 0.46, lock: 0.42, wave: 0.62,
  clear: 0.6, wavedone: 0.46, upgrade: 0.55, win: 0.75, lose: 0.66, loot: 0.55, equip: 0.5, salvage: 0.5, evolve: 0.75, fuse: 0.7, multi: 0.5,
  emo_wave: 0.4, emo_dance: 0.42, emo_laugh: 0.4, emo_gg: 0.46, emo_flex: 0.42, emo_cry: 0.38,
  yoyo: 0.46, buzz: 0.42, bonk: 0.55, sizzle: 0.36, rumble: 0.7, dig: 0.48, drill: 0.46, fizz: 0.34, paint: 0.46, tear: 0.5, stamp: 0.6,
  wallhit: 0.6, wallbreak: 0.85, chest: 0.6, bigchest: 0.7, key: 0.55, locked: 0.45
};
const SWING_MIX = 0.4;
// how far (in semitones) each copy may drift in pitch; tuned sounds (bells, chords, coins) stay in tune
const JIT = { hit: 1.2, heavyhit: 0.8, zdie: 1.5, splat: 1, stab: 1, step: 1.6, growl: 1.6, pop: 2, bubbles: 1, crit: 0.3, land: 1, thud: 0.8, slash: 0.6, whoosh: 0.9, dodge: 0.9, dash: 0.6, roll: 0.8, bite: 1, spit: 1, card: 1, buzz: 1, bonk: 0.6, paint: 1, dig: 1, stamp: 0.6 };
const TUNED = new Set(['coin', 'ping', 'chime', 'heal', 'trick', 'buy', 'ready', 'wave', 'clear', 'wavedone', 'upgrade', 'win', 'lose', 'loot', 'equip', 'evolve', 'fuse', 'multi', 'ultready', 'clock', 'chord', 'sw_guitar', 'sw_staff', 'salvage', 'cheer', 'twang', 'sw_bow', 'emo_dance', 'emo_gg', 'chest', 'bigchest', 'key', 'locked']);
// how much cave echo each sound gets (more when it is far away)
const WET = { rumble: 0.3, explode: 0.34, ultboom: 0.38, bslam: 0.34, slam: 0.28, thunder: 0.4, roar: 0.3, dragon: 0.3, nova: 0.34, chime: 0.3, heal: 0.26, beam: 0.24, souls: 0.4, void: 0.3, clock: 0.34, evolve: 0.3, win: 0.26, clear: 0.24, crit: 0.2, gunshot: 0.3, crack: 0.24, wave: 0.3, warn: 0.15, growl: 0.2, spawn: 0.25, click: 0.04, hover: 0.03, back: 0.04, deny: 0.04, lock: 0.06, step: 0.05, hit: 0.1, zdie: 0.12, coin: 0.1, ping: 0.12 };
// at most this many copies of one sound at once (the oldest fades out)
const CAP = { hit: 5, zdie: 5, coin: 6, step: 2, ping: 3, heavyhit: 3, crit: 3, pop: 4, tick: 3 };
// big sounds briefly make the music step back: [how low, for how long]
const DUCK = { ultboom: [0.3, 1.4], bslam: [0.55, 0.7], explode: [0.7, 0.45], nova: [0.65, 0.6], thunder: [0.65, 0.8], roar: [0.5, 1.1], dragon: [0.6, 0.9], evolve: [0.35, 2.4], win: [0.25, 2.8], lose: [0.3, 2.2], fuse: [0.5, 1.9], clear: [0.6, 1.3], wave: [0.7, 1.0], death: [0.4, 1.5], ultcharge: [0.5, 1.2] };
// sounds whose version the game picks (rarity, combo size) instead of chance
const BYVAR = { loot: 1, equip: 1, fuse: 1, multi: 1 };
// cook the sounds the game needs first, first
const ORDER = ['click', 'hover', 'back', 'ready', 'deny', 'buy', 'lock', 'm_kick', 'm_hat', 'm_shaker', 'm_snare', 'm_bass', 'm_marimba', 'm_pad', 'm_bell', 'm_pluck',
  'hit', 'zdie', 'step', 'sw_blade', 'sw_katana', 'sw_dagger', 'sw_heavy', 'sw_hammer', 'coin', 'ping', 'wave', 'dodge', 'roll', 'hurt', 'crit', 'heavyhit'];
// the note each instrument was cooked at
const BASE = { m_bass: 33, m_dbass: 33, m_pluck: 69, m_marimba: 69, m_pad: 57, m_choir: 57, m_bell: 81 };

// ---------- music: keys, chords and patterns ----------
const SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phryg: [0, 1, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11] };
// each dungeon has its own key and mood
const KEY = { lobby: [48, 'major'], crystal: [45, 'dorian'], forest: [50, 'minor'], frost: [54, 'minor'], grave: [48, 'harm'], lava: [52, 'phryg'],
  temple: [43, 'dorian'], foundry: [52, 'minor'], tomb: [50, 'phryg'], spire: [53, 'minor'], void: [49, 'phryg'] };
// chord progressions as scale steps (four bars, then again)
const PROG = { major: [0, 4, 5, 3], minor: [0, 5, 2, 6], dorian: [0, 3, 0, 6], phryg: [0, 1, 0, 6], harm: [0, 5, 3, 4], boss: [0, 5, 3, 4] };
const BPM = { lobby: 88, run: 104, boss: 128, end: 80, story: 76 };
// patterns per mood: 16 steps per bar. arp: chord tone per step (3-5 = an octave up), null = rest.
// bass: [step, 'r'oot / 'f'ifth / 'o'ctave, loudness, length in steps]
const _ = null, ALL = [...Array(16).keys()], EIGHTHS = [0, 2, 4, 6, 8, 10, 12, 14];
const PAT = {
  lobby: { kick: [0, 10], kv: 0.45, shaker: EIGHTHS, sv: 0.26, keys: 'm_marimba', arp: [0, _, 2, _, 4, _, 2, 3, _, 1, _, 2, _, _, 0, _], av: 0.5,
    bass: [[0, 'r', 0.5, 10], [10, 'f', 0.35, 6]], pad: 'm_pad', bell: 2, mix: { pad: 0.6, keys: 0.95, bass: 0.65, drums: 0.7, bell: 0.6 } },
  calm: { kick: [], shaker: EIGHTHS, sv: 0.16, keys: 'm_pluck', arp: [0, _, _, _, _, _, 2, _, _, _, 1, _, 4, _, _, _], av: 0.42,
    bass: [[0, 'r', 0.45, 14]], pad: 'm_pad', bell: 4, mix: { pad: 0.6, keys: 0.6, bass: 0.5, drums: 0.45, bell: 0.5 } },
  low: { kick: [0, 8], kv: 0.7, hat: [2, 6, 10, 14], hv: 0.3, shaker: EIGHTHS, sv: 0.14, keys: 'm_pluck', arp: [0, _, 1, _, 2, _, 3, _, 2, _, 1, _, 0, _, 2, _], av: 0.42,
    bass: [[0, 'r', 0.8, 3], [6, 'r', 0.55, 2], [8, 'r', 0.75, 3], [14, 'o', 0.5, 2]], pad: 'm_pad', mix: { pad: 0.5, keys: 0.7, bass: 0.75, drums: 0.75, bell: 0.4 } },
  mid: { kick: [0, 6, 8], kv: 0.8, snare: [4, 12], nv: 0.6, hat: EIGHTHS, hv: 0.32, keys: 'm_pluck', arp: [0, _, 1, 2, _, 1, 3, _, 2, _, 4, 3, _, 2, 1, _], av: 0.44,
    bass: [[0, 'r', 0.85, 2], [2, 'r', 0.5, 2], [4, 'o', 0.6, 2], [6, 'r', 0.55, 2], [8, 'r', 0.8, 2], [10, 'r', 0.5, 2], [12, 'f', 0.6, 2], [14, 'o', 0.55, 2]],
    pad: 'm_pad', mix: { pad: 0.42, keys: 0.8, bass: 0.85, drums: 0.85, bell: 0.3 } },
  high: { kick: [0, 4, 8, 10, 12], kv: 0.85, snare: [4, 12], nv: 0.65, ghost: [15], hat: ALL, hv: 0.26, ohat: [6, 14], keys: 'm_pluck', arp: [0, 1, 2, 3, 2, 1, 4, 3, 0, 1, 2, 4, 5, 4, 3, 1], av: 0.42,
    bass: [[0, 'r', 0.9, 2], [2, 'r', 0.55, 1], [3, 'o', 0.5, 1], [4, 'r', 0.7, 2], [6, 'f', 0.6, 2], [8, 'r', 0.85, 2], [10, 'o', 0.55, 2], [12, 'r', 0.7, 2], [14, 'f', 0.6, 2]],
    pad: 'm_pad', fill: true, crash: 4, mix: { pad: 0.4, keys: 0.85, bass: 0.95, drums: 1, bell: 0.3 } },
  boss: { kick: [0, 3, 6, 8, 11, 14], kv: 0.9, snare: [4, 12], nv: 0.7, clap: [12], hat: ALL, hv: 0.26, ohat: [14], keys: 'm_pluck', arp: [0, 3, 1, 3, 2, 3, 1, 3, 0, 4, 1, 4, 2, 5, 1, 4], av: 0.4,
    bass: [[0, 'r', 0.9, 1], [2, 'r', 0.6, 1], [3, 'r', 0.6, 1], [4, 'o', 0.7, 1], [6, 'r', 0.8, 1], [7, 'r', 0.6, 1], [8, 'r', 0.85, 1], [10, 'r', 0.6, 1], [11, 'r', 0.6, 1], [12, 'f', 0.7, 1], [14, 'o', 0.7, 1], [15, 'r', 0.5, 1]],
    dbass: true, pad: 'm_choir', bell: 4, fill: true, crash: 4, mix: { pad: 0.55, keys: 0.75, bass: 1, drums: 1, bell: 0.45 } },
  end: { kick: [], keys: 'm_marimba', arp: [0, _, _, _, 2, _, _, _, 4, _, _, _, _, _, _, _], av: 0.35, bass: [], pad: 'm_pad', mix: { pad: 0.45, keys: 0.5, bass: 0, drums: 0, bell: 0.4 } },
  // the story films: a soft pad, a music-box tune and a low hum, no drums
  story: { kick: [], keys: 'm_pluck', arp: [0, _, _, 2, _, _, 4, _, 3, _, _, 2, _, 1, _, _], av: 0.34, bass: [[0, 'r', 0.35, 16]], pad: 'm_pad', bell: 2, mix: { pad: 0.7, keys: 0.6, bass: 0.4, drums: 0, bell: 0.55 } }
};

// a dark, rocky cave echo: a few early bounces off the walls, then a tail that gets darker as it fades
function makeIR(c, dur = 2.2) {
  const sr = c.sampleRate, n = Math.round(dur * sr), b = c.createBuffer(2, n, sr);
  let s = 90210; const r = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  for (let ch = 0; ch < 2; ch++) {
    const x = b.getChannelData(ch); let z = 0;
    for (let k = 0; k < 9; k++) { const t = 0.007 + r() * 0.07; x[Math.round(t * sr)] += (0.5 + r() * 0.5) * Math.exp(-t * 14) * (r() < 0.5 ? -1 : 1); }
    for (let i = 0; i < n; i++) { const t = i / sr, a = 1 - Math.exp(-6.283 * (700 + 6500 * Math.exp(-t * 2.6)) / sr); z += a * ((r() * 2 - 1) - z); x[i] += z * Math.exp(-6.9 * t / dur) * Math.min(1, t / 0.02) * 0.5; }
  }
  return b;
}

export class Audio {
  constructor() {
    this.ctx = null; this.vol = { sfx: 0.8, music: 0.5 }; this.lx = 0; this.lz = 0; this.fight = 0;
    this.last = {}; this.lastVar = {}; this.raw = {}; this.bufs = {}; this.voices = [];
    this.mus = { mode: 'lobby', want: 'lobby', map: 'crystal', step: 0, bar: 0, next: 0, bpm: BPM.lobby, pads: [], chord: [57, 60, 64], lvl: 'lobby' };
    this.cook();
  }
  // ---------- cooking (starts at page load, needs no sound permission) ----------
  cook() {
    const got = m => { if (m.t === 'snd') this.raw[m.name] = { sr: m.sr, v: m.v }; else if (m.t === 'done') this.cooked = true; };
    let heard = false, fell = false; this.via = 'worker';
    const fallback = () => { if (fell || this.cooked) return; fell = true; try { if (this.worker) this.worker.terminate(); } catch (e) { /* gone */ } this.worker = null; this.cookHere(got); };
    try {
      const w = this.worker = new Worker(new URL('./sfxdsp.js', import.meta.url));
      w.onmessage = e => { heard = true; got(e.data); if (e.data.t === 'done') { w.terminate(); this.worker = null; } };
      w.onerror = () => fallback();
      w.postMessage({ t: 'go', sr: SR, order: ORDER });
      setTimeout(() => { if (!heard) fallback(); }, 3500);
    } catch (e) { fallback(); }
  }
  // no Worker (old browser, opened as a file): cook here in small slices between frames
  cookHere(got) {
    this.via = 'page';
    const run = () => {
      const K = window.SFXK; if (!K) return;
      K.setRate(SR);
      const names = [...new Set([...ORDER, ...K.list()])].filter(n => K.S[n] && !this.raw[n]);
      let i = 0;
      const slice = () => {
        const t0 = performance.now();
        while (i < names.length && performance.now() - t0 < 8) { const n = names[i++], vs = []; for (let v = 0; v < (K.V[n] || 3); v++) vs.push(K.bake(n, v)); got({ t: 'snd', name: n, sr: SR, v: vs }); }
        if (i < names.length) setTimeout(slice, 20); else got({ t: 'done' });
      };
      slice();
    };
    if (window.SFXK) return run();
    const s = document.createElement('script'); s.src = new URL('./sfxdsp.js', import.meta.url).href; s.onload = run; document.head.appendChild(s);
  }
  has(id) { return !!(this.bufs[id] || this.raw[id]); }
  get(id) {
    const b = this.bufs[id]; if (b) return b;
    const r = this.raw[id]; if (!r || !this.ctx) return null;
    delete this.raw[id];
    return (this.bufs[id] = r.v.map(a => { const B = this.ctx.createBuffer(1, a.length, r.sr); B.getChannelData(0).set(a); return B; }));
  }
  // ---------- the mixer ----------
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    if (!AC) return;
    let c; try { c = this.ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { c = this.ctx = new AC(); }
    const G = v => { const g = c.createGain(); g.gain.value = v; return g; };
    const comp = (th, knee, ratio, at, rel) => { const k = c.createDynamicsCompressor(); k.threshold.value = th; k.knee.value = knee; k.ratio.value = ratio; k.attack.value = at; k.release.value = rel; return k; };
    this.master = G(1); this.master.connect(c.destination);
    const lim = comp(-2, 0, 20, 0.001, 0.1); lim.connect(this.master);                 // never clip
    const glue = comp(-17, 10, 2.6, 0.006, 0.2); glue.connect(lim);                    // glues it together, a bit of pump on big hits
    this.sfxBus = G(this.vol.sfx); this.sfxBus.connect(glue);
    this.sfxWet = G(this.vol.sfx);                                                     // echo sends follow the volume slider too
    this.musBus = G(this.vol.music * 0.6); this.duckG = G(1); this.musBus.connect(this.duckG); this.duckG.connect(glue);
    this.verb = c.createConvolver(); this.verb.buffer = makeIR(c); const vOut = G(0.55); this.verb.connect(vOut); vOut.connect(glue);
    this.sfxWet.connect(this.verb);
    const mSend = G(0.2); this.duckG.connect(mSend); mSend.connect(this.verb);
    this.startMusic();
  }
  setVol(k, v) {
    this.vol[k] = v; if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (k === 'sfx') { this.sfxBus.gain.setTargetAtTime(v, t, 0.03); this.sfxWet.gain.setTargetAtTime(v, t, 0.03); } else this.musBus.gain.setTargetAtTime(v * 0.6, t, 0.03);
  }
  listen(x, z) { this.lx = x; this.lz = z; }
  // ---------- sounds ----------
  // x, z: where it happens (null = in your ears); v: volume; variant: weapon family for 'swing', rarity for loot/equip/fuse,
  // combo size for 'multi'; semis: play it higher or lower (streaks climb the scale)
  play(name, x, z, v = 1, variant, semis = 0) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    this.fire(name, x, z, v, variant, semis);
  }
  ui(name, variant, semis = 0) { if (this.ctx) this.fire(name, null, null, 1, variant, semis); }
  fire(name, x, z, v, variant, semis) {
    let id = name, mix;
    if (name === 'swing') { id = 'sw_' + (variant && this.has('sw_' + variant) ? variant : 'blade'); mix = SWING_MIX; }
    else if (MIX[name] === undefined && this.has('sw_' + name)) { id = 'sw_' + name; mix = SWING_MIX * 1.3; }   // a weapon's own swing (films)
    else mix = MIX[name] ?? 0.5;
    const c = this.ctx, now = c.currentTime, key = id + (BYVAR[id] ? '' + variant : '') + (semis ? '|' + semis : '');
    if (this.last[key] && now - this.last[key] < 0.03) return; this.last[key] = now;
    let k = v * mix, pan = 0, wet = WET[id] ?? 0.14;
    if (x !== undefined && x !== null) {
      const dx = x - this.lx, d = Math.hypot(dx, z - this.lz);
      k *= Math.max(0, 1 - Math.max(0, d - 8) / 26); pan = Math.max(-0.75, Math.min(0.75, dx / 13)); wet = Math.min(0.6, wet + d * 0.012);
    }
    if (k < 0.015) return;
    const list = this.get(id); if (!list || !list.length) return;
    let vi = 0;
    if (BYVAR[id]) vi = Math.max(0, Math.min(list.length - 1, variant | 0));
    else if (list.length > 1) { vi = (Math.random() * list.length) | 0; if (vi === this.lastVar[id]) vi = (vi + 1 + ((Math.random() * (list.length - 1)) | 0)) % list.length; }
    this.lastVar[id] = vi;
    const j = TUNED.has(id) ? 0 : JIT[id] ?? 0.35;
    this.voice(id, list[vi], k, pan, wet, Math.pow(2, (semis + (Math.random() * 2 - 1) * j) / 12));
    const du = DUCK[id]; if (du && k > 0.25) this.duck(du[0], du[1]);
  }
  voice(id, buf, k, pan, wet, rate) {
    const c = this.ctx, now = c.currentTime, cap = CAP[id] ?? 3;
    let same = 0, oldest = null;
    for (const v of this.voices) if (v.on && v.id === id) { same++; if (!oldest) oldest = v; }
    if (same >= cap) this.fade(oldest);
    if (this.voices.length >= 42) this.fade(this.voices.find(v => v.on && !DUCK[v.id]) || this.voices[0]);
    const s = c.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate;
    const g = c.createGain(); g.gain.value = k; s.connect(g);
    let out = g;
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
    out.connect(this.sfxBus);
    let send = null; if (wet > 0.02) { send = c.createGain(); send.gain.value = wet; out.connect(send); send.connect(this.sfxWet); }
    const v = { id, s, g, on: true };
    s.onended = () => { v.on = false; const i = this.voices.indexOf(v); if (i >= 0) this.voices.splice(i, 1); try { out.disconnect(); if (send) send.disconnect(); } catch (e) { /* done */ } };
    s.start(now); this.voices.push(v);
  }
  fade(v) { if (!v || !v.on) return; v.on = false; const t = this.ctx.currentTime; try { v.g.gain.setTargetAtTime(0, t, 0.012); v.s.stop(t + 0.07); } catch (e) { /* ended */ } }
  duck(depth, hold) {
    const g = this.duckG.gain, t = this.ctx.currentTime;
    if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); }
    g.setTargetAtTime(depth, t, 0.03); g.setTargetAtTime(1, t + hold, 0.45);
  }
  // ---------- music ----------
  startMusic() {
    const c = this.ctx, M = this.mus;
    M.L = {};
    for (const k of ['pad', 'keys', 'bass', 'drums', 'bell']) { const g = c.createGain(); g.gain.value = 0; g.connect(this.musBus); M.L[k] = g; }
    // a soft echo on the plucks and marimba, in time with the beat
    const dl = M.delay = c.createDelay(2), fb = c.createGain(), lp = c.createBiquadFilter(), out = c.createGain();
    fb.gain.value = 0.32; lp.type = 'lowpass'; lp.frequency.value = 2600; out.gain.value = 0.32;
    M.L.keys.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(out); out.connect(this.musBus);
    M.next = c.currentTime + 0.15; M.step = 0;
    this.timer = setInterval(() => this.tick(), 25);
  }
  // lobby, run (calm → frantic by itself), boss, end
  setMusic(mode) {
    const M = this.mus; if (M.want === mode) return; M.want = mode;
    if (!this.ctx) { M.mode = mode; return; }
    if (mode === 'boss' || mode === 'end' || mode === 'story') { M.step = 0; M.next = Math.max(M.next, this.ctx.currentTime + 0.05); }   // these start right away
  }
  setMap(id) { this.mus.map = id; }
  // menus: lobby music; leaving the menu never interrupts a boss fight or the end of a run
  setMenu(on) { if (on) this.setMusic('lobby'); else if (this.mus.want === 'lobby') this.setMusic('run'); }
  setFight(k) { this.fight += (k - this.fight) * 0.02; }
  // the i-th note of a scale that climbs in the music's key, in semitones from C5 (kill and coin streaks ring in tune)
  streak(i) {
    const M = this.mus, [root, sc] = M.mode === 'lobby' ? KEY.lobby : KEY[M.map] || KEY.crystal, S = SCALE[M.mode === 'boss' ? 'harm' : sc], D = sc === 'major' ? [0, 1, 2, 4, 5] : [0, 2, 3, 4, 6];
    let r = root; while (r < 60) r += 12; while (r > 71) r -= 12;
    return r - 72 + S[D[i % 5]] + 12 * Math.floor(i / 5);
  }
  // a crash and a drum fill when a new wave starts
  cue(kind) { if (kind === 'wave') this.mus.cue = 'wave'; }
  tick() {
    const c = this.ctx, M = this.mus; if (!c || c.state !== 'running') return;
    const now = c.currentTime, ahead = document.hidden ? 1.5 : 0.35;
    // fell behind (a long frame, a sleeping tab): move silently to where the music should be, never a burst of notes
    if (M.next < now - 4) M.next = now;
    while (M.next < now - 0.02) { this.step(M.next, true); M.next += 60 / M.bpm / 4; }
    while (M.next < now + ahead) { this.step(M.next); M.next += 60 / M.bpm / 4; }
  }
  step(t, mute) {
    const M = this.mus, s = M.step;
    if (s === 0) this.barLine(t, mute);
    if (mute) { M.step = (s + 1) % 16; return; }
    const P = M.pat, hum = () => 0.88 + Math.random() * 0.24;
    if (P.kick && P.kick.includes(s)) this.drum('m_kick', t, (P.kv || 0.7) * (s === 0 ? 1 : 0.85));
    if (P.snare && P.snare.includes(s)) this.drum('m_snare', t, (P.nv || 0.6) * hum());
    if (P.ghost && P.ghost.includes(s)) this.drum('m_snare', t, 0.18 * hum());
    if (P.clap && P.clap.includes(s)) this.drum('m_clap', t, 0.4 * hum());
    if (P.hat && P.hat.includes(s)) this.drum('m_hat', t, (P.hv || 0.3) * (s % 4 === 2 ? 1 : s % 2 ? 0.55 : 0.75) * hum());
    if (P.ohat && P.ohat.includes(s) && M.bar % 2) this.drum('m_ohat', t, 0.22);
    if (P.shaker && P.shaker.includes(s)) this.drum('m_shaker', t, (P.sv || 0.2) * (s % 4 === 2 ? 1 : 0.6) * hum());
    // a tom fill on the last bar of every four, and on cue when a wave starts
    if ((P.fill && M.bar % 4 === 0 && s >= 12) || (M.fillNow && s >= 12)) this.drum('m_tom', t, 0.5 + (s - 12) * 0.08, [5, 2, -2, -5][s - 12]);
    const ch = M.chord, tones = [ch[0], ch[1], ch[2], ch[0] + 12, ch[1] + 12, ch[2] + 12];
    const a = P.arp && P.arp[s]; if (a !== null && a !== undefined) this.note(P.keys, t, this.fit(tones[a], 62, 81), (P.av || 0.45) * (s % 4 === 0 ? 1 : 0.75) * hum(), 'keys', P.keys === 'm_marimba' ? 0 : 60 / M.bpm * 0.9);
    for (const b of P.bass || []) if (b[0] === s) { const n = M.root + (b[1] === 'o' ? 12 : b[1] === 'f' ? M.fifth : 0); this.note(P.dbass ? 'm_dbass' : 'm_bass', t, this.fit(n, 28, 42), b[2], 'bass', b[3] * 60 / M.bpm / 4); }
    M.step = (s + 1) % 16;
  }
  barLine(t, mute) {
    const M = this.mus, c = this.ctx;
    if (M.want !== M.mode) { M.mode = M.want; M.bar = 0; }
    const lvl = M.mode === 'run' ? (this.fight < 0.05 ? 'calm' : this.fight < 0.3 ? 'low' : this.fight < 0.62 ? 'mid' : 'high') : M.mode;
    M.lvl = lvl; M.pat = PAT[lvl] || PAT.calm; M.bpm = BPM[M.mode] || 100;
    M.fillNow = M.cue === 'wave' && lvl !== 'lobby'; const crashNow = M.fillPrev; M.fillPrev = M.fillNow; M.cue = null;
    // the chord for this bar
    const [root0, sc0] = M.mode === 'lobby' ? KEY.lobby : KEY[M.map] || KEY.crystal, sc = M.mode === 'boss' ? 'harm' : sc0;
    const prog = PROG[M.mode === 'boss' ? 'boss' : M.mode === 'lobby' ? 'major' : sc], deg = prog[M.bar % 4], S = SCALE[sc];
    const at = d => root0 + 12 * Math.floor(d / 7) + S[((d % 7) + 7) % 7];
    M.chord = [at(deg), at(deg + 2), at(deg + 4)]; M.root = at(deg); M.fifth = at(deg + 4) - at(deg);
    // pads: three held notes that fade into the next chord
    const t1 = Math.max(t, c.currentTime);
    for (const p of M.pads) { try { p.g.gain.setTargetAtTime(0, t1, 0.25); p.s.stop(t1 + 1.5); } catch (e) { /* ended */ } }
    M.pads = [];
    // each layer slides to its level for this mood
    const mix = M.pat.mix; for (const k in M.L) M.L[k].gain.setTargetAtTime(mix[k] ?? 0, t1, M.mode === 'boss' ? 0.1 : 0.6);
    if (!mute) {
      if (M.pat.pad) for (const n of M.chord) { const v = this.note(M.pat.pad, t, this.fit(n, 52, 63), 0.42, 'pad', 0); if (v) M.pads.push(v); }
      if (M.pat.bell && M.bar % M.pat.bell === 0) this.note('m_bell', t + (M.bar % (M.pat.bell * 2) ? 60 / M.bpm * 2 : 0), this.fit(M.chord[2] + 12, 74, 88), 0.4, 'bell', 0);
      if ((M.pat.crash && M.bar % M.pat.crash === 0 && M.bar) || crashNow || (M.mode === 'boss' && M.bar === 0)) this.drum('m_crash', t, 0.36);
      M.delay.delayTime.setValueAtTime(60 / M.bpm * 0.75, t);
    }
    M.bar++;
  }
  fit(n, lo, hi) { while (n < lo) n += 12; while (n > hi) n -= 12; return n; }
  note(id, t, midi, vel, layer, dur) {
    const list = this.get(id); if (!list) return null;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain();
    s.buffer = list[(Math.random() * list.length) | 0]; s.playbackRate.value = Math.pow(2, (midi - (BASE[id] ?? midi)) / 12);
    g.gain.value = vel; s.connect(g); g.connect(this.mus.L[layer]); s.start(t);
    if (dur) { g.gain.setValueAtTime(vel, t + dur); g.gain.setTargetAtTime(0, t + dur, 0.05); s.stop(t + dur + 0.4); }
    s.onended = () => { try { g.disconnect(); } catch (e) { /* done */ } };
    return { s, g };
  }
  drum(id, t, vel, semis = 0) {
    const list = this.get(id); if (!list) return;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain();
    s.buffer = list[(Math.random() * list.length) | 0]; if (semis) s.playbackRate.value = Math.pow(2, semis / 12);
    g.gain.value = vel; s.connect(g); g.connect(this.mus.L.drums); s.start(t);
    s.onended = () => { try { g.disconnect(); } catch (e) { /* done */ } };
  }
}
