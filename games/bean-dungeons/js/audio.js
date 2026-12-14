// All sound is made on the fly with WebAudio: swooshes, impacts, magic, zombies, the boss, menus and an
// ambient cave drone with a fighting layer. Ultimates stack several layers so they sound huge.
const AC = window.AudioContext || window.webkitAudioContext;

export class Audio {
  constructor() { this.ctx = null; this.vol = { sfx: 0.8, music: 0.5 }; this.lx = 0; this.lz = 0; this.last = {}; this.fight = 0; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.connect(c.destination);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(this.master);
    this.sfxG = c.createGain(); this.sfxG.gain.value = this.vol.sfx; this.sfxG.connect(comp);
    this.musG = c.createGain(); this.musG.gain.value = this.vol.music * 0.5; this.musG.connect(comp);
    const n = c.sampleRate * 1.5, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = b;
    // a short reverb for big sounds
    const rl = c.sampleRate * 1.6, rb = c.createBuffer(2, rl, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const x = rb.getChannelData(ch); for (let i = 0; i < rl; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rl, 3.2); }
    this.verb = c.createConvolver(); this.verb.buffer = rb; this.verbG = c.createGain(); this.verbG.gain.value = 0.35; this.verb.connect(this.verbG); this.verbG.connect(comp);
    this.startMusic();
  }
  setVol(k, v) { this.vol[k] = v; if (!this.ctx) return; if (k === 'sfx') this.sfxG.gain.value = v; else this.musG.gain.value = v * 0.5; }
  listen(x, z) { this.lx = x; this.lz = z; }
  // ---------- building blocks ----------
  env(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  tone(f0, f1, dur, type = 'sine', vol = 0.3, at = 0, a = 0.005, rev = 0) {
    const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    this.env(g, t, a, dur, vol * this.k); o.connect(g); g.connect(this.out); if (rev) { const r = c.createGain(); r.gain.value = rev; g.connect(r); r.connect(this.verb); }
    o.start(t); o.stop(t + a + dur + 0.05);
  }
  noise(dur, ftype, f0, f1, vol = 0.3, at = 0, a = 0.004, q = 1, rev = 0) {
    const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.playbackRate.value = 0.8 + Math.random() * 0.4;
    f.type = ftype; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    this.env(g, t, a, dur, vol * this.k); s.connect(f); f.connect(g); g.connect(this.out); if (rev) { const r = c.createGain(); r.gain.value = rev; g.connect(r); r.connect(this.verb); }
    s.start(t, Math.random() * 0.5); s.stop(t + a + dur + 0.05);
  }
  // ---------- named sounds ----------
  // x, z: where it happens (quieter far away); v: volume; variant: weapon sound family
  play(name, x, z, v = 1, variant) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime, key = name + (variant || '');
    if (this.last[key] && now - this.last[key] < 0.03) return; this.last[key] = now;
    let k = v;
    if (x !== undefined && x !== null) { const d = Math.hypot(x - this.lx, z - this.lz); k *= Math.max(0, 1 - Math.max(0, d - 8) / 26); }
    if (k < 0.02) return;
    this.k = k; this.out = this.sfxG;
    const S = SOUNDS[name]; if (S) S(this, variant);
  }
  ui(name, variant) { if (!this.ctx) return; this.k = 1; this.out = this.sfxG; const S = SOUNDS[name]; if (S) S(this, variant); }
  // ---------- music: a dark cave drone, plus a pulsing layer while fighting ----------
  startMusic() {
    const c = this.ctx, g = c.createGain(); g.gain.value = 0.55; g.connect(this.musG);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 2; lp.connect(g);
    for (const [f, ty, gv] of [[55, 'sawtooth', 0.09], [55.4, 'sawtooth', 0.08], [82.5, 'triangle', 0.1], [110.3, 'sine', 0.05]]) { const o = c.createOscillator(), og = c.createGain(); o.type = ty; o.frequency.value = f; og.gain.value = gv; o.connect(og); og.connect(lp); o.start(); }
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 260; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    // fight layer: a low pulse whose volume follows the action
    this.fightG = c.createGain(); this.fightG.gain.value = 0; this.fightG.connect(this.musG);
    const bass = c.createOscillator(), bf = c.createBiquadFilter(), am = c.createGain(), pulse = c.createOscillator(), pg = c.createGain();
    bass.type = 'sawtooth'; bass.frequency.value = 41.2; bf.type = 'lowpass'; bf.frequency.value = 240; pulse.type = 'square'; pulse.frequency.value = 2.25; pg.gain.value = 0.5; am.gain.value = 0.5;
    bass.connect(bf); bf.connect(am); am.connect(this.fightG); pulse.connect(pg); pg.connect(am.gain); bass.start(); pulse.start();
    this.musicOn = true;
  }
  setFight(k) { if (!this.ctx || !this.fightG) return; this.fight += (k - this.fight) * 0.03; this.fightG.gain.value = this.fight * 0.28; }
  setMenu(on) { if (!this.ctx) return; this.musG.gain.setTargetAtTime(on ? this.vol.music * 0.32 : this.vol.music * 0.5, this.ctx.currentTime, 0.4); }
}

const SWING = {
  blade: a => { a.noise(0.16, 'bandpass', 900, 3200, 0.35, 0, 0.01, 1.4); a.tone(500, 900, 0.1, 'sine', 0.05); },
  katana: a => { a.noise(0.12, 'bandpass', 2400, 5200, 0.35, 0, 0.005, 2); a.tone(1800, 2600, 0.12, 'sine', 0.04); },
  dagger: a => { a.noise(0.09, 'bandpass', 2000, 4200, 0.3, 0, 0.004, 1.6); },
  heavy: a => { a.noise(0.32, 'bandpass', 260, 900, 0.5, 0, 0.03, 1.1); a.tone(120, 70, 0.25, 'sine', 0.15); },
  hammer: a => { a.noise(0.34, 'bandpass', 200, 700, 0.5, 0, 0.04, 1); a.tone(90, 55, 0.3, 'sine', 0.18); },
  spear: a => { a.noise(0.14, 'bandpass', 1400, 3800, 0.35, 0, 0.008, 1.8); a.tone(900, 1600, 0.08, 'sawtooth', 0.03); },
  scythe: a => { a.noise(0.3, 'bandpass', 500, 1800, 0.4, 0, 0.03, 1.2); a.tone(240, 160, 0.3, 'triangle', 0.06); },
  crystal: a => { a.noise(0.14, 'bandpass', 1500, 4000, 0.3, 0, 0.008, 1.5); a.tone(1800, 2400, 0.2, 'sine', 0.06); a.tone(2700, 3600, 0.15, 'sine', 0.03, 0.03); },
  energy: a => { a.noise(0.16, 'bandpass', 1200, 3000, 0.3, 0, 0.008, 1.5); a.tone(300, 900, 0.16, 'sawtooth', 0.06); a.tone(600, 1800, 0.12, 'square', 0.025); },
  frost: a => { a.noise(0.15, 'bandpass', 1400, 3600, 0.32, 0, 0.008, 1.5); a.tone(2100, 2900, 0.16, 'sine', 0.05); a.noise(0.18, 'highpass', 5000, 8000, 0.12, 0.03); },
  maul: a => { a.noise(0.36, 'bandpass', 180, 650, 0.55, 0, 0.04, 1); a.tone(80, 45, 0.32, 'sine', 0.2); a.tone(900, 300, 0.12, 'sawtooth', 0.025, 0.05); },
  whip: a => { a.noise(0.2, 'bandpass', 700, 2600, 0.3, 0, 0.06, 1.3); a.noise(0.05, 'highpass', 3000, 6000, 0.45, 0.17, 0.002, 1); a.tone(1700, 500, 0.05, 'square', 0.05, 0.17); },
  claw: a => { a.noise(0.1, 'bandpass', 1800, 3800, 0.32, 0, 0.004, 1.6); a.noise(0.08, 'bandpass', 2400, 4400, 0.22, 0.04, 0.004, 1.6); },
  reaper: a => { a.noise(0.32, 'bandpass', 420, 1600, 0.42, 0, 0.03, 1.2); a.tone(180, 110, 0.32, 'triangle', 0.07); a.tone(90, 60, 0.3, 'sawtooth', 0.04, 0.02); },
  staff: a => { a.noise(0.2, 'bandpass', 700, 2000, 0.3, 0, 0.03, 1.3); a.tone(1320, 1760, 0.16, 'sine', 0.05, 0.02); a.tone(1980, 2640, 0.12, 'sine', 0.025, 0.05); },
  gunblade: a => { a.noise(0.2, 'bandpass', 600, 2400, 0.4, 0, 0.012, 1.3); a.tone(220, 140, 0.07, 'square', 0.04); a.noise(0.04, 'highpass', 3000, 5000, 0.2, 0.12, 0.002, 1); },
  fan: a => { a.noise(0.24, 'bandpass', 1200, 3600, 0.32, 0, 0.04, 0.9); a.noise(0.1, 'bandpass', 2400, 2000, 0.15, 0.08, 0.01, 3); },
  aegis: a => { a.noise(0.15, 'bandpass', 1000, 3400, 0.33, 0, 0.006, 1.5); a.tone(900, 1100, 0.12, 'triangle', 0.03); },
  guitar: a => { a.noise(0.3, 'bandpass', 300, 1200, 0.42, 0, 0.03, 1.1); a.tone(196, 190, 0.28, 'sawtooth', 0.05, 0.02); a.tone(294, 290, 0.24, 'sawtooth', 0.03, 0.03); },
  // the five newest: a bubbly wand, a flick of cards, a ticking staff, a bowstring and a humming magnet punch
  bubble: a => { a.noise(0.18, 'bandpass', 900, 2400, 0.25, 0, 0.03, 1.2); a.tone(600, 1300, 0.08, 'sine', 0.06, 0.05); a.tone(900, 1800, 0.06, 'sine', 0.04, 0.09); },
  cards: a => { a.noise(0.08, 'highpass', 2500, 5000, 0.35, 0, 0.002, 1.2); a.noise(0.12, 'bandpass', 1500, 3200, 0.2, 0.03, 0.01, 1.4); },
  chrono: a => { a.noise(0.2, 'bandpass', 700, 2000, 0.28, 0, 0.03, 1.3); a.tone(2400, 2400, 0.02, 'square', 0.05, 0.06); a.tone(1800, 1800, 0.02, 'square', 0.04, 0.16); },
  bow: a => { a.tone(220, 160, 0.22, 'triangle', 0.12, 0, 0.002); a.noise(0.06, 'bandpass', 1800, 900, 0.3, 0, 0.002, 2); a.noise(0.2, 'highpass', 3000, 1500, 0.12, 0.02, 0.01, 1); },
  magnet: a => { a.noise(0.12, 'bandpass', 600, 1800, 0.35, 0, 0.005, 1.3); a.tone(110, 120, 0.2, 'sawtooth', 0.05, 0.02); a.tone(220, 240, 0.16, 'square', 0.02, 0.02); }
};
export const SOUNDS = {
  swing: (a, v) => (SWING[v] || SWING.blade)(a),
  hit: (a, v) => { a.noise(0.08, 'lowpass', 2400, 600, 0.55); a.tone(180, 60, 0.12, 'sine', 0.35); a.noise(0.12, 'bandpass', 700, 300, 0.25, 0.01, 0.004, 3); },
  crit: a => { a.tone(1400, 2200, 0.12, 'square', 0.08); a.noise(0.1, 'highpass', 3000, 6000, 0.25); },
  heavyhit: a => { a.noise(0.16, 'lowpass', 1800, 300, 0.7); a.tone(110, 40, 0.24, 'sine', 0.5); },
  slash: a => { a.noise(0.2, 'bandpass', 1500, 4500, 0.4, 0, 0.004, 1.3); a.tone(1200, 500, 0.15, 'sine', 0.05); },
  heavyslash: a => { a.noise(0.32, 'bandpass', 500, 2400, 0.55, 0, 0.01, 1); a.tone(150, 60, 0.3, 'sine', 0.3); },
  whoosh: a => { a.noise(0.45, 'bandpass', 300, 1600, 0.4, 0, 0.12, 1.2); },
  dash: a => { a.noise(0.25, 'bandpass', 600, 4000, 0.45, 0, 0.01, 1.2); a.tone(300, 1200, 0.15, 'sawtooth', 0.06); },
  charge: a => { a.tone(120, 520, 0.35, 'sawtooth', 0.08, 0, 0.1); a.noise(0.35, 'bandpass', 400, 2400, 0.15, 0, 0.2, 4); },
  surge: a => { a.noise(0.6, 'bandpass', 2600, 500, 0.5, 0, 0.01, 1.2, 0.4); a.tone(500, 150, 0.5, 'sawtooth', 0.12); },
  slam: a => { a.noise(0.5, 'lowpass', 900, 80, 0.9, 0, 0.003, 1, 0.3); a.tone(80, 30, 0.5, 'sine', 0.7); a.noise(0.25, 'bandpass', 300, 120, 0.4, 0.04, 0.01, 2); },
  explode: a => { a.noise(0.9, 'lowpass', 2600, 60, 0.9, 0, 0.003, 0.8, 0.5); a.tone(90, 25, 0.7, 'sine', 0.7); },
  nova: a => { a.noise(1.1, 'lowpass', 5000, 80, 0.9, 0, 0.003, 0.8, 0.6); a.tone(1200, 60, 0.9, 'sawtooth', 0.15); a.tone(70, 25, 0.9, 'sine', 0.8); },
  thunder: a => { a.noise(0.08, 'highpass', 4000, 4000, 0.7); a.noise(0.9, 'lowpass', 3000, 90, 0.75, 0.02, 0.003, 0.7, 0.5); a.tone(60, 30, 0.6, 'sine', 0.5); },
  zap: a => { a.tone(1600, 300, 0.12, 'sawtooth', 0.12); a.noise(0.1, 'highpass', 3000, 6000, 0.3); },
  ice: a => { a.tone(2200, 3200, 0.18, 'sine', 0.1); a.tone(3100, 4200, 0.14, 'sine', 0.06, 0.04); a.noise(0.2, 'highpass', 5000, 8000, 0.2); },
  freeze: a => { a.noise(0.5, 'highpass', 2000, 7000, 0.3, 0, 0.05); a.tone(800, 2400, 0.4, 'sine', 0.08); },
  shatter: a => { for (let i = 0; i < 5; i++) a.tone(2000 + Math.random() * 3000, 1500, 0.15, 'sine', 0.08, i * 0.025); a.noise(0.45, 'highpass', 3000, 2000, 0.6, 0, 0.003, 1, 0.3); },
  poof: a => { a.noise(0.5, 'lowpass', 1500, 200, 0.5, 0, 0.01, 1); a.tone(200, 90, 0.3, 'sine', 0.12); },
  souls: a => { a.tone(300, 900, 0.6, 'triangle', 0.08, 0, 0.1, 0.5); a.tone(450, 1350, 0.5, 'sine', 0.05, 0.08, 0.1, 0.5); },
  void: a => { a.tone(200, 70, 0.5, 'sawtooth', 0.12, 0, 0.01, 0.4); a.noise(0.5, 'bandpass', 600, 200, 0.3, 0, 0.01, 3); },
  heal: a => { a.tone(660, 990, 0.25, 'sine', 0.12); a.tone(990, 1320, 0.25, 'sine', 0.08, 0.1); },
  katana: a => { a.noise(0.08, 'highpass', 5000, 8000, 0.3); a.tone(3200, 2400, 0.22, 'sine', 0.08); a.noise(0.18, 'bandpass', 2600, 5000, 0.35, 0.02, 0.004, 2); },
  dagger: a => SWING.dagger(a),
  stab: a => { a.noise(0.07, 'bandpass', 1600, 900, 0.4, 0, 0.002, 2); },
  throw: a => { a.noise(0.25, 'bandpass', 800, 2600, 0.4, 0, 0.02, 1.4); },
  catch: a => { a.tone(400, 300, 0.08, 'square', 0.08); a.noise(0.06, 'bandpass', 1500, 900, 0.3); },
  whirr: a => { a.noise(0.14, 'bandpass', 700, 1200, 0.25, 0, 0.03, 3); },
  spear: a => SWING.spear(a),
  energy: a => SWING.energy(a),
  scythe: a => SWING.scythe(a),
  claw: a => SWING.claw(a),
  staff: a => SWING.staff(a), gunblade: a => SWING.gunblade(a), fan: a => SWING.fan(a), aegis: a => SWING.aegis(a), guitar: a => SWING.guitar(a),
  // the newest weapons' sounds: a cannon shot, a holy chime, a gust of wind, a shield clang, a power chord, a beam of
  // sunlight, an amp's bass thump and a mortar whistle
  gunshot: a => { a.noise(0.06, 'highpass', 2000, 5000, 0.8, 0, 0.001, 1); a.noise(0.45, 'lowpass', 3000, 200, 0.7, 0, 0.003, 0.8, 0.3); a.tone(120, 40, 0.3, 'sine', 0.5); },
  chime: a => { [1046, 1568, 2093].forEach((f, i) => a.tone(f, f, 0.6, 'triangle', 0.07, i * 0.04, 0.003, 0.5)); },
  gust: a => { a.noise(0.6, 'bandpass', 400, 1800, 0.45, 0, 0.15, 0.8, 0.3); a.noise(0.4, 'highpass', 3000, 6000, 0.12, 0.1, 0.1, 1); },
  clang: a => { a.tone(600, 580, 0.2, 'square', 0.07); a.tone(1400, 1350, 0.35, 'triangle', 0.08, 0, 0.002, 0.3); a.noise(0.1, 'bandpass', 3000, 2500, 0.4, 0, 0.002, 2); },
  chord: a => { a.noise(0.05, 'highpass', 2000, 4000, 0.3, 0, 0.002, 1); [110, 165, 220, 330].forEach((f, i) => a.tone(f, f * 0.995, 0.75, 'sawtooth', 0.075, i * 0.006, 0.004, 0.4)); },
  beam: a => { a.tone(220, 250, 0.9, 'sawtooth', 0.06, 0, 0.05, 0.3); a.tone(880, 940, 0.9, 'sine', 0.05, 0, 0.05, 0.3); a.noise(0.9, 'bandpass', 2000, 3000, 0.12, 0, 0.1, 2); },
  thump: a => { a.tone(62, 38, 0.3, 'sine', 0.65); a.noise(0.2, 'lowpass', 400, 100, 0.4, 0, 0.003, 1); },
  whistle: a => { a.tone(1800, 600, 0.55, 'sine', 0.06, 0, 0.02); },
  crack: a => { a.noise(0.06, 'highpass', 2500, 5000, 0.8, 0, 0.001, 1); a.tone(1800, 400, 0.06, 'square', 0.12); a.noise(0.25, 'bandpass', 1200, 400, 0.25, 0.02, 0.005, 2, 0.3); },
  hiss: a => { a.noise(0.7, 'highpass', 4000, 6500, 0.3, 0, 0.08, 1.5); a.noise(0.5, 'bandpass', 2500, 1800, 0.15, 0.1, 0.1, 3); },
  dragon: a => { a.tone(110, 70, 1.2, 'sawtooth', 0.28, 0, 0.08, 0.6); a.tone(165, 100, 1.1, 'square', 0.1, 0.03, 0.08, 0.5); a.noise(1.2, 'bandpass', 700, 250, 0.55, 0, 0.06, 1.5, 0.5); a.noise(0.9, 'lowpass', 2500, 300, 0.4, 0.1, 0.1, 1); },
  rift: a => { a.tone(900, 120, 0.35, 'sawtooth', 0.1, 0, 0.005, 0.4); a.noise(0.3, 'bandpass', 3000, 400, 0.35, 0, 0.005, 2); a.tone(60, 40, 0.3, 'sine', 0.3); },
  vortex: a => { a.tone(60, 240, 1.5, 'sawtooth', 0.12, 0, 0.3); a.noise(1.5, 'bandpass', 200, 1200, 0.3, 0, 0.4, 2); },
  jump: a => { a.tone(220, 520, 0.14, 'sine', 0.12); },
  land: a => { a.noise(0.1, 'lowpass', 600, 150, 0.3); },
  roll: a => { a.noise(0.22, 'lowpass', 1100, 300, 0.32, 0, 0.02); },
  thud: a => { a.noise(0.18, 'lowpass', 700, 90, 0.6); a.tone(90, 40, 0.18, 'sine', 0.4); },
  hurt: a => { a.tone(420, 180, 0.2, 'square', 0.12); a.noise(0.12, 'lowpass', 1200, 300, 0.4); },
  death: a => { a.tone(500, 80, 0.9, 'sawtooth', 0.15, 0, 0.01, 0.5); },
  dodge: a => { a.noise(0.15, 'highpass', 2000, 4000, 0.2); },
  // zombies
  spawn: a => { a.noise(0.5, 'lowpass', 400, 120, 0.3, 0, 0.1); a.tone(90, 70, 0.4, 'sawtooth', 0.05, 0.05, 0.1); },
  growl: a => { const f = 70 + Math.random() * 40; a.tone(f, f * 0.7, 0.45, 'sawtooth', 0.09, 0, 0.05); a.noise(0.4, 'bandpass', 300, 200, 0.18, 0, 0.05, 4); },
  bite: a => { a.noise(0.06, 'bandpass', 1200, 800, 0.4, 0, 0.002, 3); a.tone(260, 140, 0.08, 'square', 0.08); },
  spit: a => { a.noise(0.18, 'bandpass', 900, 400, 0.35, 0, 0.01, 2); a.tone(300, 600, 0.12, 'sine', 0.08); },
  splat: a => { a.noise(0.2, 'lowpass', 1400, 200, 0.45); a.tone(200, 80, 0.14, 'sine', 0.15); },
  zdie: a => { a.noise(0.28, 'lowpass', 1800, 160, 0.55); a.tone(240, 70, 0.3, 'sine', 0.2); a.tone(500 + Math.random() * 200, 200, 0.15, 'square', 0.04, 0.03); },
  bslam: a => { a.noise(0.6, 'lowpass', 700, 60, 1, 0, 0.003, 1, 0.4); a.tone(55, 25, 0.6, 'sine', 0.8); },
  roar: a => { a.tone(80, 55, 1.4, 'sawtooth', 0.25, 0, 0.1, 0.5); a.tone(120, 80, 1.3, 'square', 0.08, 0.05, 0.1, 0.5); a.noise(1.4, 'bandpass', 400, 250, 0.5, 0, 0.1, 2, 0.4); },
  warn: a => { a.tone(880, 880, 0.12, 'square', 0.08); a.tone(660, 660, 0.12, 'square', 0.08, 0.15); },
  // ultimate layers
  ultcharge: a => { a.tone(80, 700, 1.0, 'sawtooth', 0.14, 0, 0.3, 0.4); a.noise(1, 'bandpass', 200, 4000, 0.3, 0, 0.6, 2, 0.4); a.tone(160, 1400, 1.0, 'square', 0.04, 0, 0.3); },
  ultboom: a => { a.noise(1.8, 'lowpass', 6000, 40, 1, 0, 0.002, 0.7, 0.8); a.tone(110, 20, 1.6, 'sine', 1, 0, 0.002, 0.5); a.tone(55, 20, 1.8, 'sawtooth', 0.25, 0.02, 0.01, 0.5); a.noise(0.25, 'highpass', 3000, 8000, 0.5, 0, 0.002, 1); },
  ultriser: a => { a.noise(0.9, 'highpass', 400, 6000, 0.3, 0, 0.6, 1, 0.3); },
  impact: a => { a.tone(2400, 400, 0.08, 'square', 0.1); a.noise(0.2, 'highpass', 2000, 300, 0.6, 0, 0.002); },
  // menus and rewards
  click: a => { a.tone(700, 900, 0.05, 'triangle', 0.18); },
  hover: a => { a.tone(1200, 1300, 0.03, 'sine', 0.05); },
  back: a => { a.tone(700, 450, 0.08, 'triangle', 0.15); },
  coin: a => { a.tone(1320, 1320, 0.07, 'square', 0.05); a.tone(1760, 1760, 0.12, 'square', 0.05, 0.06); },
  buy: a => { for (let i = 0; i < 4; i++) a.tone(660 * Math.pow(1.26, i), 660 * Math.pow(1.26, i), 0.12, 'triangle', 0.15, i * 0.07); a.tone(1760, 2640, 0.4, 'sine', 0.06, 0.28); },
  deny: a => { a.tone(220, 180, 0.14, 'square', 0.1); },
  wave: a => { a.tone(196, 196, 0.5, 'sawtooth', 0.12, 0, 0.05, 0.5); a.tone(294, 294, 0.6, 'sawtooth', 0.1, 0.2, 0.05, 0.5); a.noise(0.6, 'lowpass', 300, 100, 0.3, 0, 0.05); },
  clear: a => { [523, 659, 784, 1046].forEach((f, i) => a.tone(f, f, 0.3, 'triangle', 0.15, i * 0.09, 0.005, 0.4)); },
  upgrade: a => { [392, 523, 659, 784, 1046].forEach((f, i) => a.tone(f, f * 1.01, 0.35, 'sine', 0.13, i * 0.06, 0.005, 0.5)); },
  win: a => { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => a.tone(f, f, 0.35, 'triangle', 0.16, i * 0.12, 0.005, 0.5)); },
  lose: a => { [392, 349, 311, 262].forEach((f, i) => a.tone(f, f * 0.98, 0.5, 'sawtooth', 0.08, i * 0.22, 0.01, 0.5)); },
  ready: a => { a.tone(880, 1320, 0.12, 'sine', 0.12); },
  lock: a => { a.tone(1100, 1500, 0.05, 'triangle', 0.12); a.tone(1650, 2200, 0.07, 'sine', 0.07, 0.045); },
  // armor found: a little brighter and longer for every rarity, a fanfare for Legendary
  loot: (a, r = 0) => {
    if (r <= 0) { a.tone(520, 700, 0.1, 'triangle', 0.14); a.tone(780, 900, 0.12, 'sine', 0.08, 0.06); return; }
    const notes = [[523, 659], [523, 659, 784], [523, 659, 784, 1046], [523, 659, 784, 1046, 1318, 1568]][r - 1];
    notes.forEach((f, i) => a.tone(f, f, 0.22 + r * 0.04, 'triangle', 0.14, i * (0.075 - r * 0.006), 0.005, 0.25 + r * 0.08));
    if (r >= 2) a.tone(2093, 3136, 0.5, 'sine', 0.05, notes.length * 0.06, 0.02, 0.5);
    if (r >= 3) a.noise(0.7, 'highpass', 5000, 9000, 0.12, 0.05, 0.1, 1, 0.5);
    if (r >= 4) { a.tone(130, 130, 0.9, 'sawtooth', 0.1, 0, 0.05, 0.6); a.tone(196, 196, 0.9, 'sawtooth', 0.08, 0.02, 0.05, 0.6); }
  },
  // inventory: putting armor on (a metal clink, brighter for better pieces), melting a piece into coins, and
  // the big one: a weapon's E ability evolving (a riser, a golden chord and a shimmer)
  equip: (a, r = 0) => { a.noise(0.06, 'bandpass', 3200, 2400, 0.12); a.tone(1480, 1480, 0.18, 'triangle', 0.08, 0.01, 0.004, 0.3); a.tone(660 + r * 90, 990 + r * 120, 0.16, 'sine', 0.1, 0.05); },
  salvage: a => { a.noise(0.22, 'lowpass', 1800, 400, 0.18); a.tone(300, 120, 0.2, 'square', 0.05); for (let i = 0; i < 3; i++) a.tone(1320 + i * 220, 1320 + i * 220, 0.07, 'square', 0.04, 0.12 + i * 0.06); },
  evolve: a => {
    a.tone(180, 900, 1.05, 'sawtooth', 0.05, 0, 0.6, 0.3); a.noise(1.05, 'bandpass', 400, 6000, 0.08, 0, 0.9, 2, 0.4);
    [523, 659, 784, 1046, 1318].forEach((f, i) => a.tone(f, f, 1.3, 'triangle', 0.1, 1.05 + i * 0.03, 0.005, 0.9));
    a.tone(130, 65, 0.7, 'sine', 0.3, 1.05, 0.005, 0.5); a.noise(0.5, 'lowpass', 900, 120, 0.25, 1.05, 0.005, 1, 0.5);
    a.tone(2093, 3136, 1.1, 'sine', 0.06, 1.2, 0.02, 0.8); a.noise(1.2, 'highpass', 6000, 9000, 0.07, 1.15, 0.05, 1, 0.6);
  },
  // armor fusion: the pieces whirl in (a rising whoosh and little clinks), merge with a thump, then a chord that
  // gets bigger for every rarity (r = the new rarity)
  fuse: (a, r = 1) => {
    a.noise(1.0, 'bandpass', 300, 5200, 0.08, 0, 0.8, 2, 0.4); a.tone(200, 760 + r * 160, 1.0, 'triangle', 0.05, 0, 0.7, 0.3);
    for (let i = 0; i < 5; i++) a.tone(900 + i * 210, 1150 + i * 240, 0.07, 'sine', 0.05, 0.15 + i * 0.15);
    a.noise(0.4, 'lowpass', 1400, 140, 0.24, 1.0, 0.005, 1, 0.5); a.tone(150, 60, 0.55, 'sine', 0.28, 1.0, 0.005, 0.5);
    const notes = [[523, 659, 784], [523, 659, 784, 1046], [523, 659, 784, 1046, 1318], [523, 659, 784, 1046, 1318, 1568]][Math.max(0, Math.min(3, r - 1))];
    notes.forEach((f, i) => a.tone(f, f, 0.7, 'triangle', 0.11, 1.03 + i * 0.05, 0.005, 0.6));
    a.tone(2093, 3136, 0.8, 'sine', 0.05, 1.12, 0.02, 0.7);
    if (r >= 4) { a.tone(130, 130, 1, 'sawtooth', 0.09, 1.0, 0.05, 0.6); a.tone(196, 196, 1, 'sawtooth', 0.07, 1.02, 0.05, 0.6); a.noise(0.9, 'highpass', 5000, 9000, 0.1, 1.05, 0.1, 1, 0.5); }
  },
  // the ultimate is charged: its button catches fire (a whoosh of flame and a few crackles) and a bright chord
  ultready: a => {
    a.noise(0.55, 'bandpass', 240, 2600, 0.16, 0, 0.02, 1.3, 0.3); a.noise(0.9, 'lowpass', 900, 180, 0.08, 0.12, 0.05, 1, 0.3);
    for (let i = 0; i < 6; i++) a.noise(0.03, 'highpass', 2600, 5200, 0.06, 0.18 + i * 0.08 + Math.random() * 0.05, 0.002, 1, 0);
    a.tone(523, 1046, 0.4, 'sawtooth', 0.07, 0.04, 0.01, 0.4); a.tone(784, 1568, 0.4, 'sine', 0.1, 0.14, 0.01, 0.4);
  },
  // the five newest weapons: bubbles and water, cards and magic tricks, clocks and time, bows and traps, magnets
  pop: a => { a.tone(500, 1400, 0.05, 'sine', 0.2, 0, 0.001); a.noise(0.04, 'highpass', 2000, 4000, 0.2, 0, 0.001, 1); },
  splash: a => { a.noise(0.5, 'lowpass', 2400, 400, 0.45, 0, 0.005, 0.8, 0.2); a.noise(0.3, 'bandpass', 1200, 3000, 0.2, 0.05, 0.01, 1.2); a.tone(180, 70, 0.25, 'sine', 0.2); },
  bubbles: a => { for (let i = 0; i < 5; i++) a.tone(400 + Math.random() * 600, 900 + Math.random() * 900, 0.06, 'sine', 0.06, i * 0.05 + Math.random() * 0.03, 0.002); },
  card: a => { a.noise(0.06, 'highpass', 3000, 6000, 0.3, 0, 0.001, 1); a.tone(1400, 900, 0.04, 'triangle', 0.05); },
  trick: a => { [1318, 1568, 2093, 2637].forEach((f, i) => a.tone(f, f * 1.01, 0.25, 'sine', 0.05, i * 0.05, 0.002, 0.4)); },
  tick: a => { a.tone(2600, 2600, 0.015, 'square', 0.12, 0, 0.001); a.tone(1300, 1300, 0.02, 'square', 0.05, 0.005); },
  clock: a => { a.tone(392, 390, 1.2, 'triangle', 0.18, 0, 0.003, 0.5); a.tone(784, 780, 0.9, 'sine', 0.08, 0, 0.003, 0.5); a.tone(1176, 1170, 0.5, 'sine', 0.04, 0.01, 0.003, 0.5); },
  rewind: a => { a.tone(900, 200, 0.5, 'sawtooth', 0.06); a.noise(0.5, 'bandpass', 3000, 400, 0.15, 0, 0.02, 2); },
  twang: a => { a.tone(240, 170, 0.25, 'triangle', 0.16, 0, 0.002); a.noise(0.08, 'bandpass', 2000, 800, 0.25, 0, 0.002, 2); },
  arrow: a => { a.noise(0.18, 'bandpass', 2600, 1200, 0.2, 0, 0.01, 3); },
  trap: a => { a.noise(0.05, 'highpass', 2000, 4000, 0.6, 0, 0.001, 1); a.tone(1800, 600, 0.06, 'square', 0.12); a.tone(300, 120, 0.12, 'sine', 0.2, 0.01); },
  magnet: a => { a.tone(80, 160, 0.5, 'sawtooth', 0.08, 0, 0.05); a.tone(160, 320, 0.5, 'square', 0.03, 0, 0.05); a.noise(0.5, 'bandpass', 300, 900, 0.1, 0, 0.05, 4); }
};
