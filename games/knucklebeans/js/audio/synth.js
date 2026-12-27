// Building blocks of every sound: plain sample maths that draws into one mono buffer, so it works with any BaseAudioContext
// and a finished sound costs one buffer source at play time.
//
// audio.add({ name: (S, o) => { ... } })
//   The recipe runs once per variant (up to 3) and is cached. vol, pitch, at and delay are handled by the engine; o.variant is 0, 1 or 2.
//   S.level = .5   loudness 0..1 (hits: light .35, medium .55, heavy .85)     S.tonal = true  follows the key of the music, no random pitch
//   S.heavy = true ducks the music a little
//   All times are seconds, frequencies Hz. Common fields: t start, dur length, vol, a attack, curve decay shape (higher = drier).
//
//   S.tone({ t, dur, f, to, bend, wave:'sine'|'tri'|'saw'|'square', vol, a, hold, curve, vib, rate, lp, lpTo, drive })  pitch slides f -> to
//   S.noise({ t, dur, f, to, q, type:'lp'|'bp'|'hp', vol, a, hold, curve })                                  filtered noise, sweeping
//   S.whoosh(t, dur, f0, fMid, f1, vol, q)      air: band-pass that rises and falls
//   S.thump({ t, f, to, dur, vol, drive })      body: sine with a fast falling pitch
//   S.click(t, vol, f)                          the first millisecond of a hit
//   S.fm({ t, dur, f, to, ratio, index, end, vol, a, curve })                                                clangy / glassy metal
//   S.partials({ t, f, dur, list: [[ratio, amp, length]], vol })                                             struck things
//   S.knock(t, f, vol)  wood      S.crack(t, f, vol)  stone      S.ping(t, f, vol, dur)  glass      S.ring(t, f, vol, dur)  metal
//   S.bell(t, f, vol, dur)        S.pluck({ t, f, dur, vol, bright })   plucked string
//   S.grains({ t, dur, n, lo, hi, kind:'glass'|'stone'|'wood'|'metal', vol })                                shattering pieces
//   S.voice({ t, dur, path: [[0, f], [1, f]], form: [[f, q, amp]], rough, rate, breath, vol, a, curve })     creature voice (path times 0..1)
//   S.echo(delay, gain, times)    tail           S.lp(f)  /  S.drive(k)   over the whole sound
//   S.rand(a, b)                  seeded random of this variant
export const SR = 32000;
const TAU = Math.PI * 2;
export const hz = m => 440 * 2 ** ((m - 69) / 12);
export const seeded = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const NOISE = (() => { const r = seeded(7), n = new Float32Array(SR * 2); for (let i = 0; i < n.length; i++) n[i] = r() * 2 - 1; return n; })();
const WAVES = {
  sine: p => Math.sin(TAU * p),
  tri: p => 1 - 4 * Math.abs(p - .5),
  saw: (p, d) => 2 * p - 1 - blep(p, d),
  square: (p, d) => (p < .5 ? 1 : -1) + blep(p, d) - blep((p + .5) % 1, d),
};
const blep = (p, d) => p < d ? (p /= d, p + p - p * p - 1) : p > 1 - d ? (p = (p - 1) / d, p * p + p + p + 1) : 0;

/** state variable filter, one sample at a time */
function svf(type, q) {
  let a = 0, b = 0, g = .1, k = 1 / q, c = 1;
  return {
    set(f) { g = Math.tan(Math.PI * Math.min(f, SR * .45) / SR); c = 1 / (1 + g * (g + k)); },
    run(x) { const v1 = c * (a + g * (x - b)), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; return type === 'lp' ? v2 : type === 'bp' ? v1 * k : x - k * v1 - v2; },
  };
}

export class Sketch {
  constructor(seed = 1, sr = SR) { this.d = new Float32Array(sr / 2 | 0); this.n = 0; this.r = seeded(seed); this.level = .5; this.tonal = false; this.heavy = false; }
  rand(a = 0, b = 1) { return a + (b - a) * this.r(); }

  /** run fn(i, seconds since t, progress 0..1) over a span and add env * result */
  span(t, dur, { vol = 1, a = .002, hold = 0, curve = 2.5 }, fn) {
    const i0 = Math.max(0, t * SR | 0), n = Math.max(1, dur * SR | 0), end = i0 + n;
    if (end > this.d.length) { const d = new Float32Array(Math.max(end, this.d.length * 2)); d.set(this.d); this.d = d; }
    this.n = Math.max(this.n, end);
    const na = Math.max(8, a * SR), nh = na + hold * SR;
    for (let i = 0; i < n; i++) {
      const env = i < na ? i / na : i < nh ? 1 : Math.pow(Math.max(0, 1 - (i - nh) / Math.max(1, n - nh)), curve);
      this.d[i0 + i] += vol * env * fn(i, i / SR, i / n);
    }
    return this;
  }

  tone({ t = 0, dur = .2, f = 440, to = f, bend = 1, wave = 'sine', vib = 0, rate = 6, lp = 0, lpTo = lp, drive = 0, ...e }) {
    const w = WAVES[wave], fl = lp ? svf('lp', .8) : null; let p = this.rand(0, wave === 'sine' ? 0 : 1);
    return this.span(t, dur, e, (i, s, u) => {
      let fr = f === to ? f : f * (to / f) ** (u ** (1 / bend));
      if (vib) fr *= 1 + vib * Math.sin(TAU * rate * s);
      const d = fr / SR; p = (p + d) % 1;
      let v = w(p, d);
      if (fl) { if (!(i & 15)) fl.set(lp * (lpTo / lp) ** u); v = fl.run(v); }
      return drive ? Math.tanh(v * drive) : v;
    });
  }

  noise({ t = 0, dur = .1, f = 2000, to = f, q = .8, type = 'bp', ...e }) {
    const fl = svf(type, q); let j = this.r() * NOISE.length | 0;
    return this.span(t, dur, e, (i, s, u) => { if (!(i & 15)) fl.set(f * (to / f) ** u); return fl.run(NOISE[j = (j + 1) % NOISE.length]); });
  }

  whoosh(t, dur, f0, fm, f1, vol = 1, q = 1.6) {
    const fl = svf('bp', q); let j = this.r() * NOISE.length | 0;
    return this.span(t, dur, { vol, a: dur * .45, curve: 1.8 }, (i, s, u) => { if (!(i & 15)) fl.set(u < .5 ? f0 * (fm / f0) ** (u * 2) : fm * (f1 / fm) ** (u * 2 - 1)); return fl.run(NOISE[j = (j + 1) % NOISE.length]) * 1.6; });
  }

  thump({ t = 0, f = 140, to = 50, dur = .18, vol = 1, drive = 1.4, curve = 2.2 }) {
    let p = 0;
    return this.span(t, dur, { vol, a: .0015, curve }, (i, s) => { p += (to + (f - to) * Math.exp(-s * 5 / dur)) / SR; return Math.tanh(Math.sin(TAU * p) * drive); });
  }

  click(t = 0, vol = .6, f = 3000) { return this.noise({ t, dur: .012, f, q: .6, vol, a: .0004, curve: 3 }); }

  fm({ t = 0, dur = .3, f = 500, to = f, ratio = 1.41, index = 3, end = 0, curve = 2.5, ...e }) {
    let p = 0, m = 0;
    return this.span(t, dur, { curve, ...e }, (i, s, u) => { const fr = f * (to / f) ** u; p += fr / SR; m += fr * ratio / SR; return Math.sin(TAU * p + (index + (end - index) * u) * Math.sin(TAU * m)); });
  }

  partials({ t = 0, f = 600, dur = .3, list, vol = 1, a = .001, curve = 3 }) {
    for (const [ratio, amp, len = 1] of list) if (f * ratio < SR * .45) this.tone({ t, dur: dur * len, f: f * ratio, vol: vol * amp, a, curve });
    return this;
  }

  knock(t, f = 320, vol = .8) { this.partials({ t, f: f * this.rand(.94, 1.06), dur: .09, vol, list: [[1, 1], [2.57, .45, .6], [4.3, .2, .4]] }); return this.noise({ t, dur: .025, f: f * 3, q: 2, vol: vol * .7 }); }
  crack(t, f = 1400, vol = .8) {
    this.noise({ t, dur: .05, f: f * this.rand(.85, 1.15), q: 1.3, vol, curve: 2 });
    for (let k = 1; k < 4; k++) this.noise({ t: t + this.rand(.004, .012) * k, dur: .018, f: f * this.rand(.5, 1.8), q: 3, vol: vol * .7 / k });
    return this;
  }
  ping(t, f = 2200, vol = .5, dur = .25) { return this.partials({ t, f: f * this.rand(.97, 1.03), dur, vol, list: [[1, 1], [1.51, .5, .7], [2.76, .3, .45], [4.1, .15, .3]] }); }
  ring(t, f = 520, vol = .5, dur = .5) { return this.partials({ t, f: f * this.rand(.98, 1.02), dur, vol, curve: 2.4, list: [[1, .8], [1.006, .5], [2.32, .6, .7], [3.91, .4, .5], [5.43, .25, .3], [8.1, .1, .15]] }); }
  bell(t, f = 880, vol = .5, dur = 1) { return this.partials({ t, f, dur, vol, a: .002, curve: 2.6, list: [[1, 1], [2, .35, .7], [3.01, .2, .45], [4.17, .12, .3]] }); }

  pluck({ t = 0, f = 440, dur = .7, vol = 1, bright = .6 }) {
    const n = SR / f, size = Math.ceil(n) + 2, line = new Float32Array(size); let w = 0, last = 0, lp = 0;
    for (let i = 0; i < size; i++) { lp += (this.r() * 2 - 1 - lp) * (.15 + .8 * bright); line[i] = lp; }
    const g = Math.pow(.02, 1 / (f * dur));
    return this.span(t, dur, { vol, a: .001, curve: 1 }, () => {
      let r = w - n + .5; if (r < 0) r += size;
      const k = r | 0, fr = r - k, x = line[k] * (1 - fr) + line[(k + 1) % size] * fr;
      line[w] = g * (x + last) * .5; last = x; w = (w + 1) % size; return x;
    });
  }

  grains({ t = 0, dur = .25, n = 8, lo = 1800, hi = 5000, kind = 'glass', vol = .5 }) {
    for (let k = 0; k < n; k++) {
      const at = t + dur * (k ? this.r() ** 1.6 : 0), f = lo * (hi / lo) ** this.r(), v = vol * this.rand(.35, 1) * (1 - (at - t) / dur * .6);
      if (kind === 'glass') { this.ping(at, f, v, this.rand(.04, .13)); this.click(at, v * .4, f * 1.5); }
      else if (kind === 'stone') { this.noise({ t: at, dur: this.rand(.02, .06), f, q: 3, vol: v * 1.8 }); this.tone({ t: at, dur: .03, f: f * .5, to: f * .3, vol: v * .5 }); }
      else if (kind === 'wood') this.knock(at, f, v);
      else this.ring(at, f, v, this.rand(.06, .18));
    }
    return this;
  }

  voice({ t = 0, dur = .8, path = [[0, 200], [1, 100]], form = [[600, 4, 1], [1300, 5, .5]], rough = .3, rate = 34, breath = .15, vol = 1, a = .03, hold = dur * .5, curve = 1.6, wave = 'saw' }) {
    const fs = form.map(([f, q, amp]) => { const s = svf('bp', q); s.set(f); return [s, amp]; }), w = WAVES[wave]; let p = 0, sub = 0, k = 0, j = this.r() * NOISE.length | 0, wob = 0;
    return this.span(t, dur, { vol, a, hold, curve }, (i, s, u) => {
      while (k < path.length - 2 && u > path[k + 1][0]) k++;
      const [u0, f0] = path[k], [u1, f1] = path[k + 1], c = Math.min(1, Math.max(0, (u - u0) / (u1 - u0 || 1)));
      if (!(i & 63)) wob = this.r() - .5;
      const fr = (f0 === f1 ? f0 : f0 * (f1 / f0) ** c) * (1 + rough * .12 * wob), d = fr / SR; p = (p + d) % 1; sub = (sub + d / 2) % 1;
      const src = w(p, d) * (rough ? 1 - rough * .5 * (1 + Math.sin(TAU * rate * s)) : 1) + Math.sin(TAU * sub) * rough + NOISE[j = (j + 1) % NOISE.length] * breath;
      let out = 0; for (const [fl, amp] of fs) out += fl.run(src) * amp;
      return Math.tanh(out * 1.6);
    });
  }

  echo(delay = .09, gain = .3, times = 2) {
    const n = this.n, extra = delay * times * SR | 0, dry = this.d.slice(0, n), d = new Float32Array(n + extra); d.set(dry);
    let low = 0;
    for (let k = 1; k <= times; k++) { const o = delay * k * SR | 0, g = gain ** k; for (let i = 0; i < n; i++) { low += (dry[i] - low) * .45; d[i + o] += low * g; } }
    this.d = d; this.n = d.length; return this;
  }
  lp(f) { const fl = svf('lp', .7); fl.set(f); for (let i = 0; i < this.n; i++) this.d[i] = fl.run(this.d[i]); return this; }
  drive(k = 2) { let m = 0; for (let i = 0; i < this.n; i++) m = Math.max(m, Math.abs(this.d[i])); if (m) for (let i = 0; i < this.n; i++) this.d[i] = Math.tanh(this.d[i] / m * k) * m; return this; }

  /** finished samples: no DC, peak 1, soft ends */
  done() {
    const n = this.n || 1, d = new Float32Array(n); let x1 = 0, y = 0, m = 1e-9;
    for (let i = 0; i < n; i++) { const x = this.d[i] || 0; y = x - x1 + .996 * y; x1 = x; d[i] = y; m = Math.max(m, Math.abs(y)); }
    const fi = Math.min(n, 24), fo = Math.min(n, SR * .006 | 0);
    for (let i = 0; i < n; i++) d[i] /= m;
    for (let i = 0; i < fi; i++) d[i] *= i / fi;
    for (let i = 0; i < fo; i++) d[n - 1 - i] *= i / fo;
    return d;
  }
}

export function toBuffer(ctx, data, sr = SR) { const b = ctx.createBuffer(1, data.length, sr); b.getChannelData(0).set(data); return b; }
