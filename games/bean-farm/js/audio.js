// Sound, all made in code: cute effects, ambience (birds by day, crickets at night, rain, thunder) and
// a little generative soundtrack (marimba, bass and shakers) that changes with day, night and region.
let ctx = null, master, musicBus, sfxBus, ambBus, noiseBuf;
const vol = { master: 0.8, music: 0.55, sfx: 0.8 };
export function setVolumes(v) { Object.assign(vol, v); if (master) { master.gain.value = vol.master; musicBus.gain.value = vol.music * 0.5; sfxBus.gain.value = vol.sfx; ambBus.gain.value = vol.sfx * 0.6; } }
export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = ctx.createGain(); master.connect(ctx.destination);
  musicBus = ctx.createGain(); sfxBus = ctx.createGain(); ambBus = ctx.createGain();
  musicBus.connect(master); sfxBus.connect(master); ambBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  setVolumes({});
  startMusic(); startAmbience();
}
const now = () => ctx.currentTime;
function tone(f, t, dur, { type = 'sine', vol: v = 0.2, bus = sfxBus, slide = 0, attack = 0.005, release = null } = {}) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + (release ?? dur));
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + (release ?? dur) + 0.05);
}
function noise(t, dur, { vol: v = 0.2, freq = 1200, q = 1, type = 'bandpass', bus = sfxBus, slide = 0, attack = 0.005 } = {}) {
  if (!ctx) return;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (slide) f.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);

export const sfx = {
  step(k = 0) { if (!ctx) return; noise(now(), 0.06, { vol: 0.05, freq: 500 + k * 120, q: 0.8, type: 'lowpass' }); },
  till() { const t = now(); noise(t, 0.12, { vol: 0.35, freq: 300, type: 'lowpass' }); tone(110, t, 0.12, { type: 'triangle', vol: 0.25, slide: 0.6 }); noise(t + 0.03, 0.18, { vol: 0.12, freq: 2200, q: 2 }); },
  water() { const t = now(); noise(t, 0.6, { vol: 0.18, freq: 2500, q: 0.7, slide: 0.6, attack: 0.08 }); for (let i = 0; i < 3; i++) tone(900 + i * 300 + Math.random() * 200, t + 0.1 + i * 0.12, 0.08, { vol: 0.05, slide: 1.6 }); },
  plant() { const t = now(); tone(500, t, 0.1, { vol: 0.2, slide: 1.8 }); noise(t, 0.08, { vol: 0.1, freq: 600, type: 'lowpass' }); },
  harvest(rare) { const t = now(); tone(330, t, 0.12, { type: 'triangle', vol: 0.22, slide: 2.2 }); [0, 4, 7, 12].forEach((s, i) => tone(NOTE(76 + s), t + 0.1 + i * 0.06, 0.25, { vol: 0.09 })); if (rare) [0, 4, 7, 11, 14, 19].forEach((s, i) => tone(NOTE(84 + s), t + 0.35 + i * 0.07, 0.4, { vol: 0.08, type: 'triangle' })); },
  coin(n = 1) { const t = now(); for (let i = 0; i < Math.min(n, 6); i++) { tone(NOTE(88), t + i * 0.07, 0.08, { type: 'square', vol: 0.05 }); tone(NOTE(93), t + i * 0.07 + 0.06, 0.2, { type: 'square', vol: 0.05 }); } },
  buy() { const t = now(); tone(NOTE(79), t, 0.1, { vol: 0.12, type: 'triangle' }); tone(NOTE(84), t + 0.08, 0.2, { vol: 0.12, type: 'triangle' }); },
  error() { const t = now(); tone(180, t, 0.18, { type: 'square', vol: 0.08, slide: 0.7 }); },
  click() { tone(900, now(), 0.04, { vol: 0.06, type: 'triangle' }); },
  open() { const t = now(); tone(600, t, 0.08, { vol: 0.08, slide: 1.5 }); },
  close() { const t = now(); tone(700, t, 0.08, { vol: 0.08, slide: 0.6 }); },
  jump() { tone(260, now(), 0.22, { type: 'triangle', vol: 0.16, slide: 2.4 }); },
  land() { noise(now(), 0.1, { vol: 0.14, freq: 250, type: 'lowpass' }); },
  levelup() { const t = now(); [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => { tone(NOTE(n + 12), t + i * 0.08, 0.35, { type: 'triangle', vol: 0.12 }); tone(NOTE(n), t + i * 0.08, 0.3, { vol: 0.06 }); }); noise(t + 0.6, 0.8, { vol: 0.08, freq: 6000, q: 0.5, type: 'highpass' }); },
  quest() { const t = now(); [72, 76, 79, 84].forEach((n, i) => tone(NOTE(n), t + i * 0.11, 0.4, { type: 'triangle', vol: 0.12 })); },
  talk(pitch = 1) { if (!ctx) return; tone((380 + Math.random() * 160) * pitch, now(), 0.06, { type: 'triangle', vol: 0.06, slide: 1.1 }); },
  pet() { const t = now(); tone(800, t, 0.12, { vol: 0.1, slide: 1.5 }); tone(1100, t + 0.1, 0.15, { vol: 0.08, slide: 1.3 }); },
  creature(type) {
    const t = now();
    if (type === 'moo') { tone(140, t, 0.7, { type: 'sawtooth', vol: 0.06, slide: 0.8, attack: 0.1 }); }
    else if (type === 'cluck') { for (let i = 0; i < 3; i++) tone(700 + i * 60, t + i * 0.09, 0.06, { type: 'square', vol: 0.04, slide: 1.4 }); }
    else if (type === 'quack') { tone(380, t, 0.18, { type: 'sawtooth', vol: 0.06, slide: 0.7 }); }
    else if (type === 'oink') { tone(220, t, 0.15, { type: 'sawtooth', vol: 0.06, slide: 1.2 }); tone(240, t + 0.18, 0.12, { type: 'sawtooth', vol: 0.05, slide: 1.2 }); }
    else if (type === 'fluff') { tone(300, t, 0.5, { type: 'sawtooth', vol: 0.05, slide: 0.95, attack: 0.05 }); }
    else { tone(1200, t, 0.2, { vol: 0.05, slide: 1.5 }); }
  },
  thunder() { const t = now(); noise(t, 2.5, { vol: 0.4, freq: 120, type: 'lowpass', attack: 0.05 }); noise(t, 0.4, { vol: 0.25, freq: 900, type: 'lowpass' }); },
  splash() { noise(now(), 0.3, { vol: 0.15, freq: 1800, q: 0.8, slide: 0.5 }); },
  build() { const t = now(); for (let i = 0; i < 4; i++) { noise(t + i * 0.16, 0.06, { vol: 0.25, freq: 1800, q: 3 }); tone(220, t + i * 0.16, 0.06, { type: 'square', vol: 0.05 }); } tone(NOTE(84), t + 0.7, 0.3, { type: 'triangle', vol: 0.1 }); },
  alert() { const t = now(); tone(NOTE(84), t, 0.12, { type: 'triangle', vol: 0.12 }); tone(NOTE(91), t + 0.12, 0.25, { type: 'triangle', vol: 0.12 }); },
  mail() { const t = now(); tone(NOTE(88), t, 0.3, { vol: 0.1 }); tone(NOTE(84), t + 0.15, 0.4, { vol: 0.1 }); },
  boing() { tone(150, now(), 0.4, { type: 'triangle', vol: 0.18, slide: 3 }); },
  pop() { tone(700, now(), 0.06, { vol: 0.1, slide: 0.4 }); },
  fall() { const t = now(); tone(500, t, 0.4, { type: 'triangle', vol: 0.12, slide: 0.3 }); noise(t + 0.35, 0.15, { vol: 0.25, freq: 300, type: 'lowpass' }); },
  laugh() { const t = now(); for (let i = 0; i < 4; i++) tone(520 - i * 30, t + i * 0.1, 0.07, { type: 'triangle', vol: 0.08, slide: 1.3 }); },
  poof() { const t = now(); noise(t, 0.35, { vol: 0.25, freq: 900, q: 0.6, slide: 0.3 }); tone(500, t, 0.25, { type: 'triangle', vol: 0.1, slide: 2.2 }); },
  boom() { const t = now(); noise(t, 2.2, { vol: 0.9, freq: 160, type: 'lowpass', attack: 0.005 }); noise(t, 0.6, { vol: 0.5, freq: 1200, type: 'lowpass' }); tone(70, t, 1.2, { type: 'sawtooth', vol: 0.3, slide: 0.4 }); },
  fuse() { const t = now(); for (let i = 0; i < 10; i++) noise(t + i * 0.08, 0.06, { vol: 0.08, freq: 5000 + Math.random() * 2000, q: 2 }); },
  click2() { tone(240, now(), 0.08, { type: 'square', vol: 0.08, slide: 0.6 }); },
  zap() { const t = now(); noise(t, 0.5, { vol: 0.3, freq: 3000, q: 0.6, slide: 0.2 }); tone(80, t, 0.6, { type: 'sawtooth', vol: 0.12, slide: 0.5 }); }
};

// ---------- music ----------
// moods: day, night, plus a key and scale per region
const SCALES = { major: [0, 2, 4, 7, 9], dorian: [0, 2, 3, 7, 9], lydian: [0, 2, 4, 6, 7, 11], minor: [0, 3, 5, 7, 10] };
const MOODS = [
  { root: 60, scale: 'major', chords: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], bpm: 96 },    // farm
  { root: 62, scale: 'major', chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], bpm: 104 },     // village
  { root: 65, scale: 'major', chords: [[0, 4, 7], [2, 5, 9], [5, 9, 12], [7, 11, 14]], bpm: 100 },     // meadow / fields
  { root: 57, scale: 'dorian', chords: [[0, 3, 7], [5, 9, 12], [3, 7, 10], [5, 9, 12]], bpm: 84 }      // forests, crystals
];
let mood = 0, night = 0, party = false, step = 0, nextT = 0, timer = null, melodyPos = 2, musicOn = true;
export function setMusic(o) { if (o.mood !== undefined) mood = o.mood; if (o.night !== undefined) night = o.night; if (o.party !== undefined) party = o.party; }
function startMusic() {
  nextT = ctx.currentTime + 0.3;
  timer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    while (nextT < ctx.currentTime + 0.15) { schedule(nextT); const m = MOODS[mood], bpm = (party ? 124 : m.bpm) * (night > 0.5 && !party ? 0.8 : 1); nextT += 60 / bpm / 2; step++; }
  }, 30);
}
function marimba(f, t, v) { tone(f, t, 0.5, { vol: v, release: 0.45 }); tone(f * 4, t, 0.08, { vol: v * 0.25, release: 0.07 }); }
function schedule(t) {
  const m = MOODS[mood], bar = Math.floor(step / 8) % 4, beat = step % 8, ch = m.chords[bar], sc = SCALES[m.scale];
  const soft = night > 0.5 && !party ? 0.55 : 1;
  // bass on 1 and 5
  if (beat === 0 || beat === 4) tone(NOTE(m.root - 24 + ch[0]), t, 0.4, { type: 'triangle', vol: 0.16 * soft, bus: musicBus, release: 0.38 });
  // chord stabs
  if (beat === 2 || beat === 6 || (party && beat % 2 === 1)) ch.forEach(c => marimba(NOTE(m.root + c), t, 0.035 * soft));
  // melody: a gentle walk on the scale
  if (Math.random() < (night > 0.5 && !party ? 0.35 : 0.55) && beat !== 7) {
    melodyPos = Math.max(0, Math.min(sc.length * 2 - 1, melodyPos + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
    const n = m.root + 12 + sc[melodyPos % sc.length] + 12 * Math.floor(melodyPos / sc.length);
    marimba(NOTE(n), t, 0.07 * soft);
  }
  // shaker
  if (!night || party) noise(t, 0.04, { vol: beat % 2 ? 0.012 : 0.02, freq: 7000, q: 0.5, type: 'highpass', bus: musicBus });
  if (party && beat % 4 === 0) { tone(60, t, 0.15, { type: 'sine', vol: 0.3, slide: 0.5, bus: musicBus }); }
}

// ---------- ambience ----------
let amb = { rain: 0, nightK: 0, day: 1 }, rainNode = null, rainGain = null, ambTimer = null;
function startAmbience() {
  rainNode = ctx.createBufferSource(); rainNode.buffer = noiseBuf; rainNode.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
  rainGain = ctx.createGain(); rainGain.gain.value = 0; rainNode.connect(f); f.connect(rainGain); rainGain.connect(ambBus); rainNode.start();
  ambTimer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    if (amb.rain < 0.3 && amb.nightK < 0.5 && Math.random() < 0.25) { const f0 = 2200 + Math.random() * 1500; for (let i = 0; i < 2 + Math.random() * 3; i++) tone(f0 * (1 + Math.random() * 0.2), t + i * 0.09, 0.07, { vol: 0.025, slide: 1.3, bus: ambBus }); }
    if (amb.nightK > 0.5 && Math.random() < 0.6) { for (let i = 0; i < 3; i++) tone(4200, t + i * 0.05, 0.03, { vol: 0.012, type: 'square', bus: ambBus }); }
  }, 450);
}
export function setAmbience(o) { Object.assign(amb, o); if (rainGain) rainGain.gain.setTargetAtTime(Math.min(1, amb.rain) * 0.22, ctx.currentTime, 0.5); }
