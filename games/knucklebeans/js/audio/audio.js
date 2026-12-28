// The sound of the game (SPEC 10). Everything is synthesised: effects are drawn once into buffers (synth.js, sounds.js),
// music is played live (music.js). Every call is harmless before start().
import { Sketch, seeded, toBuffer } from './synth.js';
import { SOUNDS } from './sounds.js';
import { Player, TRACKS, INST, DRUMS } from './music.js';
import { again, later } from '../core/util.js';

const MAX_VOICES = 28, SAME = 3, SAME_TIME = .06, NEAR = 6, FAR = 45;
const PENTA = [0, 2, 4, 7, 9, 12];
const snap = pitch => { const s = 12 * Math.log2(pitch), o = Math.floor(s / 12), r = s - o * 12; return 2 ** ((o * 12 + PENTA.reduce((a, b) => Math.abs(b - r) < Math.abs(a - r) ? b : a)) / 12); };
const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) | 0; return h; };

/** buses -> glue compressor -> soft ceiling -> master volume */
function mixer(ctx) {
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  const master = gain(1, ctx.destination), shaper = ctx.createWaveShaper(), comp = ctx.createDynamicsCompressor();
  const curve = new Float32Array(2049);
  for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); curve[i] = Math.sign(x) * (a < .7 ? a : .7 + .24 * Math.tanh((a - .7) / .24)); }
  shaper.curve = curve; shaper.connect(master);
  comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .16;
  comp.connect(shaper);
  const pre = gain(.72, comp), sfx = gain(1, pre), music = gain(1, pre), duck = gain(1, music);
  return { master, sfx, music, duck };
}

export class Sound {
  /** ctx: only for tests (an OfflineAudioContext) */
  constructor(ctx) {
    this.ctx = null; this.bus = null; this.player = null; this.want = null; this.level = .5; this.key = 0;
    this.vol = { master: .8, music: .7, sfx: .9 };
    this.ear = { x: 0, y: 0, z: 0, yaw: 0 };
    this.sounds = { ...SOUNDS }; this.bank = new Map(); this.voices = []; this.todo = []; this.warned = new Set(); this.r = seeded(99);
    if (ctx) this.#open(ctx);
  }

  start() {
    try {
      if (!this.ctx) {
        const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!AC) return;
        this.#open(new AC({ latencyHint: 'interactive' }));
        this.last = 0;
        // keeps the music going when the tab is hidden and update() stops
        setInterval(() => { if (performance.now() - this.last > 150) this.#pump(document.hidden ? 1.6 : .25); }, 100);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch (e) { console.warn('no sound', e.message); }
  }

  #open(ctx) {
    this.ctx = ctx; this.bus = mixer(ctx); this.volume(this.vol);
    this.todo = Object.keys(this.sounds).map(n => this.#job(n));
    if (this.want) { const [name, o] = this.want; this.want = null; this.music(name, o); }
  }

  volume(v = {}) {
    for (const k of ['master', 'music', 'sfx']) if (typeof v[k] === 'number') this.vol[k] = Math.min(1, Math.max(0, v[k]));
    if (!this.bus) return;
    const t = this.ctx.currentTime, set = (g, x) => { g.gain.value = x; g.gain.setValueAtTime(x, t); };
    set(this.bus.master, this.vol.master ** 1.3); set(this.bus.music, this.vol.music ** 1.3 * .46); set(this.bus.sfx, this.vol.sfx ** 1.3 * 1.4);
  }

  add(map) {
    for (const name in map) {
      const v = map[name]; this.sounds[name] = Array.isArray(v) ? (S, o) => { S.level = v[0]; Object.assign(S, v[2]); v[1](S, o); } : v; this.bank.delete(name); // [loudness, recipe, { tonal, heavy }] or only a recipe
      if (this.ctx) this.todo.unshift(this.#job(name));
    }
  }

  /** draws a sound ahead of time, then queues its other variants */
  #job(name, v = 0) { return () => { const b = this.render(name, v); for (let k = 1; !v && k < b.count; k++) this.todo.push(this.#job(name, k)); }; }

  listener(pos, yaw = 0) { const e = this.ear; if (pos) { e.x = pos.x; e.y = pos.y; e.z = pos.z; } e.yaw = yaw; }

  /** the drawn sound, variant v */
  render(name, v = 0) {
    let b = this.bank.get(name);
    if (!b) this.bank.set(name, b = { list: [], last: -1 });
    if (!b.list[v]) {
      const S = new Sketch(hash(name) + v * 7919);
      try { this.sounds[name](S, { variant: v }); } catch (e) { console.warn('sound', name, e.message); }
      const buf = toBuffer(this.ctx, S.done());
      b.list[v] = buf; b.level = S.level; b.tonal = S.tonal; b.heavy = S.heavy;
      b.count = buf.duration < .5 ? 3 : buf.duration < 1.2 ? 2 : 1;
    }
    return b;
  }

  sfx(name, { vol = 1, pitch = 1, at = null, delay = 0 } = {}) {
    const ctx = this.ctx;
    if (!ctx || (ctx.state !== 'running' && ctx.startRendering === undefined)) return;
    if (!this.sounds[name]) { if (!this.warned.has(name)) { this.warned.add(name); console.warn('unknown sound: ' + name); } return; }
    let far = 0, pan = 0, fade = 1;
    if (at) {
      const e = this.ear, dx = at.x - e.x, dy = (at.y || 0) - e.y, dz = at.z - e.z, d = Math.hypot(dx, dy, dz);
      if (d >= FAR) return;
      far = Math.max(0, (d - NEAR) / (FAR - NEAR)); fade = (1 - far) ** 2;
      // right of the listener is (-cos yaw, 0, sin yaw)
      if (d > .01) pan = .8 * (-Math.cos(e.yaw) * dx + Math.sin(e.yaw) * dz) / d * Math.min(1, d / 4);
    }
    const t = ctx.currentTime + Math.max(0, delay);
    let b = this.render(name, 0);
    let v = this.r() * b.count | 0;
    if (v === b.last && b.count > 1) v = (v + 1) % b.count;
    b = this.render(name, v); b.last = v;
    const loud = b.level * vol * fade * (.86 + this.r() * .24);
    if (!(loud > .004)) return;
    if (!this.#room(name, t, loud)) return;

    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = b.list[v];
    const rate = b.tonal ? snap(pitch) * 2 ** (this.key / 12) : pitch * (.95 + this.r() * .1);
    src.playbackRate.value = Math.min(4, Math.max(.25, rate || 1));
    g.gain.value = loud;
    let node = src.connect(g);
    if (far > .1) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 14000 * .12 ** far; node = node.connect(f); }
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; node = node.connect(p); }
    node.connect(this.bus.sfx);
    src.start(t);
    const voice = { name, t, end: t + src.buffer.duration / src.playbackRate.value, loud, src, g };
    this.voices.push(voice);
    src.onended = () => { g.disconnect(); const i = this.voices.indexOf(voice); if (i >= 0) this.voices.splice(i, 1); };
    if (b.heavy && loud > .3) this.#duck(t);
  }

  /** voice limits: makes room for a new voice, or says no */
  #room(name, t, loud) {
    const vs = this.voices, now = this.ctx.currentTime;
    for (let i = vs.length - 1; i >= 0; i--) if (vs[i].end <= now) vs.splice(i, 1);
    let same = 0, weak = null, score = Infinity;
    for (const v of vs) if (v.name === name && Math.abs(v.t - t) < SAME_TIME) { same++; if (!weak || v.loud < weak.loud) weak = v; }
    if (same >= SAME) { if (weak.loud * 1.15 >= loud) return false; this.#cut(weak); }
    if (vs.length < MAX_VOICES) return true;
    weak = null;
    for (const v of vs) { const s = v.loud * Math.min(1, (v.end - now) / (v.end - v.t + .01) + .15); if (s < score) { score = s; weak = v; } }
    if (score > loud) return false;
    this.#cut(weak); return true;
  }

  #cut(v) {
    const t = Math.max(this.ctx.currentTime, v.t);
    v.g.gain.setValueAtTime(v.loud, t); v.g.gain.linearRampToValueAtTime(0, t + .012); v.src.stop(t + .015);
    this.voices.splice(this.voices.indexOf(v), 1);
  }

  #duck(t) {
    if (t - this.ducked < .12) return;
    this.ducked = t;
    const g = this.bus.duck.gain;
    g.setTargetAtTime(.72, t, .012); g.setTargetAtTime(1, t + .25, .15);
  }

  /** brings the tunes of a map: tunes/<id>.js exports TRACKS and, if it needs them, INST and DRUMS (more instruments) */
  async tunes(id) { if (!id || (this.maps ||= new Set()).has(id)) return; this.maps.add(id); try { const m = await again(i => import(`./tunes/${id}.js${later(i)}`)); Object.assign(INST, m.INST); Object.assign(DRUMS, m.DRUMS); Object.assign(TRACKS, m.TRACKS); } catch (e) { this.maps.delete(id); console.warn('no tunes', id, e.message); } }
  music(name, o = {}) {
    if (!this.ctx) { this.want = [name, o]; return; }
    if (name && !TRACKS[name]) { if (!this.warned.has(name)) { this.warned.add(name); console.warn('unknown music: ' + name); } return; }
    const old = this.player, fade = Math.max(.05, o.fade ?? 1.2), t = this.ctx.currentTime;
    if (old && old.name === name) return;
    if (old) {
      const g = old.out.gain;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + fade);
      (this.old ||= []).push({ p: old, until: t + fade });
    }
    this.player = null;
    if (!name) return;
    this.key = TRACKS[name].key;
    const p = this.player = new Player(this.ctx, name, this.bus.duck, t + .4, this.level);
    this.todo.unshift(...p.jobs());
    if (old) { p.out.gain.setValueAtTime(0, t); p.out.gain.linearRampToValueAtTime(1, t + fade); }
  }

  intensity(x) {
    x = Math.min(1, Math.max(0, +x || 0));
    if (x === this.level || (Math.abs(x - this.level) < .02 && x > 0 && x < 1)) return;
    this.level = x; this.player?.intensity(x);
  }

  /** puts the music on the clock up to `ahead` seconds from now */
  #pump(ahead) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.player?.pump(now + ahead);
    if (this.old?.length) this.old = this.old.filter(o => { if (now < o.until) { o.p.pump(Math.min(now + ahead, o.until)); return true; } if (now > o.until + 1) { o.p.out.disconnect(); return false; } return true; });
  }

  update() {
    if (!this.ctx) return;
    this.last = performance.now();
    this.#pump(.18);
    // draw the sounds nobody has asked for yet, a little every frame
    while (this.todo.length && performance.now() - this.last < 3) this.todo.shift()();
  }
}

export const audio = new Sound();
