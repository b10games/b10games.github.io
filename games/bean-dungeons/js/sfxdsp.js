// Bean Dungeons' sound kitchen. Every sound effect and every music instrument is cooked here from plain maths, with
// no sound files: layered clicks, thumps, whooshes, ringing metal, glass, bells, plucked strings, voices and booms,
// and a few versions of each, so a hit never sounds exactly like the one before it.
// audio.js runs this file as a Worker, so the cooking never makes the game stutter (and node can run it for checks).
(function (G) {
'use strict';
const TAU = Math.PI * 2;
let SR = 32000;
const N = d => Math.max(1, Math.round(d * SR));
const F_ = v => typeof v === 'function' ? v : () => v;
function rng(seed) { let s = (seed | 0) || 0x2545f491; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const midi = m => 440 * Math.pow(2, (m - 69) / 12);

// ---------- shapes over time ----------
const glide = (a, b, T, c = 1) => t => t >= T ? b : a * Math.pow(b / a, Math.pow(Math.max(0, t) / T, c));    // exponential pitch slide
const lin = (a, b, T) => t => t >= T ? b : a + (b - a) * Math.max(0, t) / T;
const pts = (P, ex) => t => {
  if (t <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) if (t <= P[i][0]) { const [t0, v0] = P[i - 1], [t1, v1] = P[i], k = (t - t0) / ((t1 - t0) || 1); return ex && v0 > 0 && v1 > 0 ? v0 * Math.pow(v1 / v0, k) : v0 + (v1 - v0) * k; }
  return P[P.length - 1][1];
};
const ad = (a, t60, at = 0) => t => { t -= at; return t < 0 ? 0 : t < a ? t / a : Math.exp(-6.9 * (t - a) / t60); };       // attack, then fade to -60 dB in t60
const ahd = (a, h, t60) => t => t < a ? t / a : t < a + h ? 1 : Math.exp(-6.9 * (t - a - h) / t60);
const swell = (a, t60, p = 2) => t => t < a ? Math.pow(t / a, p) : Math.exp(-6.9 * (t - a) / t60);

// ---------- sources ----------
function blep(t, dt) { if (t < dt) { t /= dt; return t + t - t * t - 1; } if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; } return 0; }
function osc(d, f, type = 'sine', o = {}) {
  const n = N(d), out = new Float32Array(n), Fq = F_(f), pw = o.pw ?? 0.5, vib = o.vib || 0, vr = o.vr ?? 5.5;
  let ph = o.ph ?? 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR; let fr = Fq(t); if (vib) fr *= 1 + vib * Math.sin(TAU * vr * t);
    const dt = Math.min(0.49, Math.max(0, fr / SR)); let v;
    if (type === 'sine') v = Math.sin(TAU * ph);
    else if (type === 'tri') v = 1 - 4 * Math.abs(((ph + 0.25) % 1) - 0.5);
    else if (type === 'saw') v = 2 * ph - 1 - blep(ph, dt);
    else v = (ph < pw ? 1 : -1) + blep(ph, dt) - blep((ph + 1 - pw) % 1, dt);
    out[i] = v; ph += dt; ph -= Math.floor(ph);
  }
  return out;
}
// several detuned saws: a wide, rich tone (pads, beams, roars)
function saws(d, f, r, n = 5, det = 0.012, type = 'saw') {
  const out = new Float32Array(N(d)), Fq = F_(f);
  for (let k = 0; k < n; k++) { const m = 1 + (n > 1 ? (k / (n - 1) - 0.5) * 2 * det : 0); add(out, osc(d, t => Fq(t) * m, type, { ph: r() }), 0, 1 / Math.sqrt(n)); }
  return out;
}
// FM: a sine bent by another sine (bells, hums, electric tones)
function fm(d, f, ratio, idx, o = {}) {
  const n = N(d), out = new Float32Array(n), Fq = F_(f), I = F_(idx); let pc = 0, pm = 0;
  for (let i = 0; i < n; i++) { const t = i / SR, fr = Fq(t); pm += fr * ratio / SR; pc += fr / SR; pm -= Math.floor(pm); pc -= Math.floor(pc); out[i] = Math.sin(TAU * pc + I(t) * Math.sin(TAU * pm)); }
  return out;
}
function noise(d, r, c = 'white') {
  const n = N(d), out = new Float32Array(n);
  if (c === 'pink') { let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0; for (let i = 0; i < n; i++) { const w = r() * 2 - 1; b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.115; b6 = w * 0.115926; } }
  else if (c === 'brown') { let l = 0; for (let i = 0; i < n; i++) { l = (l + 0.02 * (r() * 2 - 1)) / 1.02; out[i] = l * 3.5; } }
  else for (let i = 0; i < n; i++) out[i] = r() * 2 - 1;
  return out;
}
// random little clicks (fire, debris, electricity, ice growing): rate = clicks per second (a number or a shape)
function crackle(d, r, rate, o = {}) {
  const n = N(d), out = new Float32Array(n), R = F_(rate), len = o.len ?? 0.0018, A = o.amp ?? 1;
  for (let i = 0; i < n; i++) if (r() < R(i / SR) / SR) {
    const a = A * (0.25 + r() * 0.75) * (r() < 0.5 ? -1 : 1), L = Math.max(2, Math.round(len * SR * (0.5 + r())));
    for (let j = 0; j < L && i + j < n; j++) out[i + j] += a * (1 - j / L) * (r() * 2 - 1);
  }
  return out;
}
// a plucked string (Karplus-Strong): bows, guitars, harps
function pluck(d, f, r, o = {}) {
  const n = N(d), out = new Float32Array(n), Fq = F_(f), M = 8192, line = new Float32Array(M);
  const f0 = Fq(0), t60 = o.t60 ?? 1.5, g = Math.pow(0.001, 1 / (t60 * f0)), br = o.bright ?? 0.5;
  const P = Math.max(2, Math.round(SR / f0)); let prev = 0;
  for (let i = 0; i < P; i++) { const w = r() * 2 - 1; prev += (w - prev) * (o.tone ?? 0.75); line[i] = prev; }
  let wp = P % M, z = 0;
  for (let i = 0; i < n; i++) {
    const D = Math.max(2, SR / Fq(i / SR) - (1 - br)); let rp = wp - D; if (rp < 0) rp += M;
    const i0 = rp | 0, fr = rp - i0, y = line[i0] + (line[(i0 + 1) % M] - line[i0]) * fr;
    line[wp] = g * (br * y + (1 - br) * z); z = y; wp = (wp + 1) % M; out[i] = y;
  }
  return out;
}
// struck things ring at a few frequencies that fade on their own: list = [[ratio, loudness, t60], ...]
function modes(d, f, list) {
  const n = N(d), out = new Float32Array(n), f0 = F_(f)(0);
  for (const [ratio, a, t60] of list) {
    const fr = f0 * ratio; if (fr >= SR * 0.46) continue;
    const w = TAU * fr / SR, dec = Math.exp(-6.9 / (Math.max(0.002, t60) * SR)), cr = dec * Math.cos(w), ci = dec * Math.sin(w);
    let re = 1, im = 0;
    for (let i = 0; i < n; i++) { const nr = re * cr - im * ci; im = re * ci + im * cr; re = nr; out[i] += im * a; }
  }
  return out;
}

// ---------- shaping ----------
// a state-variable filter (stays smooth while it sweeps): mode lp, hp, bp (peak gain 1) or notch; f and q may be shapes
function svf(x, mode, f, q = 0.707) {
  const Fq = F_(f), Q = F_(q), n = x.length, out = new Float32Array(n);
  let ic1 = 0, ic2 = 0, a1 = 0, a2 = 0, a3 = 0, k = 1;
  for (let i = 0; i < n; i++) {
    if ((i & 7) === 0) { const fc = Math.min(SR * 0.45, Math.max(12, Fq(i / SR))), g = Math.tan(Math.PI * fc / SR); k = 1 / Math.max(0.05, Q(i / SR)); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
    const v0 = x[i], v3 = v0 - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3;
    ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
    out[i] = mode === 'lp' ? v2 : mode === 'bp' ? v1 * k : mode === 'hp' ? v0 - k * v1 - v2 : v0 - k * v1;
  }
  return out;
}
const lp = (x, f, q) => svf(x, 'lp', f, q), hp = (x, f, q) => svf(x, 'hp', f, q), bp = (x, f, q) => svf(x, 'bp', f, q);
function amp(x, e, g = 1) { const E = F_(e); for (let i = 0; i < x.length; i++) x[i] *= E(i / SR) * g; return x; }
function sat(x, k) { const t = Math.tanh(k); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) / t; return x; }
function add(o, s, at = 0, g = 1) { const off = Math.round(at * SR); for (let i = Math.max(0, -off); i < s.length && i + off < o.length; i++) o[i + off] += s[i] * g; return o; }
function echo(x, time, fb, mix, damp = 0.4) {        // a few repeats, each a bit darker
  const D = Math.round(time * SR), out = Float32Array.from(x); let z = 0;
  for (let i = D; i < out.length; i++) { z += (out[i - D] - z) * (1 - damp); out[i] += z * fb * (i < x.length ? 1 : 1); }
  for (let i = 0; i < out.length; i++) out[i] = x[i] * (1 - mix) + out[i] * mix;
  return out;
}
// talking/roaring through a mouth: parallel formant band-passes ('a', 'e', 'i', 'o', 'u'); k shifts them (lower = bigger)
const VOW = { a: [[800, 1, 80], [1150, 0.5, 90], [2900, 0.25, 120]], e: [[400, 1, 70], [1600, 0.4, 80], [2700, 0.25, 100]], i: [[300, 1, 60], [2100, 0.3, 90], [3000, 0.2, 100]], o: [[450, 1, 70], [800, 0.45, 80], [2830, 0.12, 100]], u: [[325, 1, 50], [700, 0.3, 60], [2530, 0.1, 170]] };
function formant(x, vow, k = 1) { const out = new Float32Array(x.length); for (const [f, a, bw] of VOW[vow]) add(out, bp(x, f * k, Math.max(1.2, f * k / bw)), 0, a); return out; }
function morph(x, v1, v2, k, T) { const A = formant(x, v1, k), B = formant(x, v2, k); for (let i = 0; i < A.length; i++) { const m = Math.min(1, i / SR / T); A[i] = A[i] * (1 - m) + B[i] * m; } return A; }
function buf(d) { return new Float32Array(N(d)); }

// ---------- building blocks for the recipes ----------
// a whoosh: band-passed noise whose pitch rises to a peak and falls again (a blade passing your ear)
function whoosh(r, d, f0, f1, o = {}) {
  const tp = o.tp ?? d * 0.42, fe = o.fe ?? f1 * 0.55, q = o.q ?? 1.3;
  const Fq = t => t < tp ? f0 * Math.pow(f1 / f0, t / tp) : f1 * Math.pow(fe / f1, Math.min(1, (t - tp) / Math.max(0.001, d - tp)));
  return amp(bp(noise(d, r, o.c || 'pink'), Fq, q), t => t < tp ? Math.pow(t / tp, o.ka ?? 1.5) : Math.exp(-6.9 * (t - tp) / Math.max(0.01, (d - tp) * (o.rel ?? 0.9))));
}
// the thump you feel: a low sine dropping in pitch, a little driven
function punch(d, f0, f1, t, o = {}) { return sat(amp(osc(d, glide(f0, f1, t), 'sine'), ad(o.a ?? 0.0008, o.t60 ?? d * 0.8)), o.drive ?? 1.6); }
// the front of a hit: a tiny bright tick
function click(r, f = 3200, d = 0.012) { return amp(hp(noise(d, r), f, 0.7), ad(0.0002, d * 0.7)); }
// a juicy water drop / bloop: a sine that slides up quickly
function drop(f0, f1, d) { return amp(osc(d, glide(f0, f1, d * 0.45), 'sine'), ad(0.0012, d)); }
// metal, glass, bells and wood (ring frequencies of real struck objects)
const metal = (d, f, t = 0.5) => modes(d, f, [[1, 1, t], [1.493, 0.7, t * 0.8], [2.27, 0.55, t * 0.6], [2.93, 0.42, t * 0.5], [3.87, 0.28, t * 0.4], [5.12, 0.2, t * 0.3], [6.6, 0.12, t * 0.22]]);
const glass = (d, f, t = 0.3) => modes(d, f, [[1, 1, t], [2.32, 0.55, t * 0.7], [4.25, 0.32, t * 0.45], [6.63, 0.18, t * 0.3]]);
const bell = (d, f, t = 0.8) => modes(d, f, [[1, 1, t], [2.0, 0.45, t * 0.7], [2.76, 0.4, t * 0.55], [5.4, 0.18, t * 0.35], [8.93, 0.08, t * 0.2]]);
const wood = (d, f, t = 0.4) => modes(d, f, [[1, 1, t], [3.93, 0.32, t * 0.3], [9.33, 0.1, t * 0.12]]);
// a shimmer: lots of tiny high pings scattered in time (magic, coins, rewards)
function sparkle(r, d, n, f0, f1, o = {}) {
  const out = buf(d);
  for (let i = 0; i < n; i++) { const at = (o.at ?? 0) + Math.pow(r(), o.spread ?? 1) * (d - 0.12) * (o.span ?? 1), f = f0 * Math.pow(f1 / f0, o.rise ? i / Math.max(1, n - 1) : r()); add(out, glass(0.12, f, 0.05 + r() * 0.06), at, (0.35 + r() * 0.65) / Math.sqrt(n) * 1.4); }
  return out;
}
// an explosion: crack + fireball (noise falling in pitch) + sub drop + debris + rumble
function boom(r, d, o = {}) {
  const s = o.size ?? 1, out = buf(d);
  add(out, click(r, 1500, 0.01), 0, 0.9);
  add(out, sat(amp(lp(noise(d, r, 'pink'), glide(4200 * s, 160, d * 0.55, 0.6), 0.9), ad(0.002, d * 0.62)), 2.2), 0, 0.9);
  add(out, punch(d * 0.8, 95 * s, 26, d * 0.35, { t60: d * 0.7, drive: 2.4 }), 0, 1.0);
  add(out, amp(lp(crackle(d * 0.7, r, glide(260, 30, d * 0.6), { len: 0.004 }), 3500, 0.7), ad(0.01, d * 0.6)), 0.03, 0.45);
  add(out, amp(lp(noise(d, r, 'brown'), 220, 0.7), swell(d * 0.12, d * 0.8)), 0.02, 0.8);
  return out;
}
// a voice through a mouth: a buzzing tone with vibrato, shaped by vowels (bean cheers, zombie growls, roars, ghosts)
function voice(r, d, f, v1, v2, o = {}) {
  const src = add(osc(d, f, o.type || 'saw', { vib: o.vib ?? 0.02, vr: o.vr ?? 5.5 }), noise(d, r), 0, o.breath ?? 0.08);
  if (o.rough) for (let i = 0; i < src.length; i++) src[i] *= 1 - o.rough * (0.5 + 0.5 * Math.sin(TAU * (o.rr ?? 30) * i / SR + r() * 0.3));
  return amp(morph(src, v1, v2 || v1, o.k ?? 1, o.mt ?? d), o.env || ad(0.02, d * 0.8));
}
// a strummed chord of plucked strings
function strum(r, d, notes, o = {}) { const out = buf(d); notes.forEach((m, i) => add(out, pluck(d - i * (o.gap ?? 0.008), midi(m), r, { t60: o.t60 ?? 1.2, bright: o.bright ?? 0.55, tone: o.tone ?? 0.8 }), i * (o.gap ?? 0.008), 1 / Math.sqrt(notes.length))); return out; }
// a little tune of bell notes: [[midi, time, loudness], ...]
function tune(d, notes, kind = bell, t = 0.6) { const out = buf(d); for (const [m, at, g] of notes) add(out, kind(Math.max(0.05, d - at), midi(m), t), at, g ?? 1); return out; }
// brass-like: saws through a filter that opens (horns, fanfares)
function brass(r, d, m, o = {}) { const f = midi(m); return amp(lp(saws(d, f, r, 3, 0.004), t => f * (1.5 + 6 * Math.min(1, t / (o.open ?? 0.12))) * (o.dark ?? 1), 0.9), ahd(o.a ?? 0.04, o.h ?? d * 0.4, o.t60 ?? d * 0.5)); }

// ---------- the sounds ----------
// each recipe gets a seeded random function r and the version number v; most draw their own little differences
const S = {};
const V = {};       // how many versions to cook (default 3)
const BYVAR = {};   // sounds whose version is chosen by the game (rarity), not at random
const LOUD = {};    // extra loudness after cooking (default 1)

// ===== hits and kills =====
V.hit = 6;
S.hit = r => {
  const k = 0.88 + r() * 0.24, o = buf(0.26);
  add(o, click(r, 3400 + r() * 1500, 0.012), 0, 0.55);
  add(o, punch(0.2, 250 * k, 58 * k, 0.07, { t60: 0.15, drive: 1.9 }), 0, 0.95);
  add(o, drop(760 * k, 300 * k, 0.07), 0.004, 0.26);
  add(o, amp(bp(noise(0.14, r, 'pink'), glide(1700 * k, 380, 0.1), 1.5), ad(0.0015, 0.09)), 0.002, 0.62);
  return o;
};
V.heavyhit = 4;
S.heavyhit = r => {
  const k = 0.9 + r() * 0.2, o = buf(0.55);
  add(o, click(r, 2500, 0.014), 0, 0.6);
  add(o, punch(0.45, 190 * k, 40, 0.1, { t60: 0.38, drive: 2.6 }), 0, 1);
  add(o, sat(amp(lp(noise(0.2, r, 'pink'), glide(3200, 500, 0.12), 0.8), ad(0.001, 0.13)), 2), 0, 0.7);
  add(o, amp(lp(crackle(0.3, r, glide(300, 40, 0.25)), 4000), ad(0.005, 0.25)), 0.03, 0.3);
  add(o, amp(bp(noise(0.2, r, 'pink'), glide(1200 * k, 300, 0.15), 1.2), ad(0.002, 0.15)), 0.004, 0.4);
  return o;
};
S.crit = r => {
  const k = 0.94 + r() * 0.12, o = buf(0.6);
  add(o, click(r, 5000, 0.008), 0, 0.5);
  add(o, amp(osc(0.08, glide(1300 * k, 3600 * k, 0.04), 'sine'), ad(0.001, 0.07)), 0, 0.3);
  add(o, metal(0.55, 2050 * k, 0.32), 0.006, 0.42);
  add(o, glass(0.4, 3900 * k, 0.18), 0.012, 0.18);
  add(o, punch(0.2, 160, 60, 0.06, { t60: 0.14 }), 0, 0.45);
  return echo(o, 0.075, 0.25, 0.3);
};
// a pea dies: a pop, a wet splat with droplets, and a soft thump
V.zdie = 5;
S.zdie = r => {
  const k = 0.88 + r() * 0.26, o = buf(0.55);
  add(o, drop(210 * k, 980 * k, 0.07), 0, 0.55);
  add(o, punch(0.25, 150 * k, 46, 0.1, { t60: 0.2, drive: 1.6 }), 0.005, 0.75);
  add(o, amp(lp(noise(0.3, r, 'pink'), glide(3600, 260, 0.18), 0.9), ad(0.002, 0.22)), 0.008, 0.7);
  add(o, amp(bp(noise(0.12, r), glide(2600, 700, 0.1), 2.2), ad(0.001, 0.08)), 0.01, 0.25);
  for (let i = 0; i < 4; i++) add(o, drop(500 + r() * 500, 1200 + r() * 1300, 0.035 + r() * 0.03), 0.05 + r() * 0.26, 0.1 + r() * 0.12);
  return o;
};
V.splat = 3;
S.splat = r => {
  const o = buf(0.45);
  add(o, amp(lp(noise(0.35, r, 'pink'), glide(2800, 220, 0.22), 1.1), ad(0.002, 0.28)), 0, 0.9);
  add(o, punch(0.2, 140, 55, 0.08, { t60: 0.16 }), 0, 0.5);
  for (let i = 0; i < 3; i++) add(o, drop(400 + r() * 400, 900 + r() * 900, 0.04), 0.04 + r() * 0.2, 0.15);
  return o;
};
S.stab = r => { const o = buf(0.16); add(o, amp(bp(noise(0.08, r), glide(2600, 1100, 0.05), 2), ad(0.001, 0.05)), 0, 0.8); add(o, punch(0.12, 220, 90, 0.04, { t60: 0.08 }), 0, 0.5); add(o, click(r, 4000, 0.006), 0, 0.4); return o; };
S.impact = r => { const o = buf(0.5); add(o, click(r, 2000, 0.012), 0, 0.8); add(o, punch(0.4, 140, 38, 0.1, { t60: 0.32, drive: 2.4 }), 0, 1); add(o, metal(0.4, 1600, 0.22), 0.004, 0.18); add(o, amp(lp(noise(0.2, r, 'pink'), 2400, 0.8), ad(0.001, 0.12)), 0, 0.5); return o; };

// ===== weapon swings (one family per weapon) =====
const SW = {
  blade: r => { const o = buf(0.32); add(o, whoosh(r, 0.3, 650, 3300, { q: 1.4 }), 0, 1); add(o, modes(0.2, 4300 + r() * 500, [[1, 1, 0.12], [1.37, 0.5, 0.09], [2.1, 0.3, 0.06]]), 0.1, 0.07); return o; },
  katana: r => { const o = buf(0.3); add(o, whoosh(r, 0.24, 1500, 6200, { q: 2, tp: 0.08 }), 0, 1); add(o, metal(0.28, 3300 + r() * 300, 0.18), 0.02, 0.12); return o; },
  dagger: r => whoosh(r, 0.15, 1800, 5600, { q: 1.8, tp: 0.05 }),
  heavy: r => { const o = buf(0.48); add(o, whoosh(r, 0.44, 240, 1300, { q: 1.1, tp: 0.2 }), 0, 1); add(o, amp(osc(0.4, glide(120, 70, 0.3)), swell(0.16, 0.2)), 0, 0.35); return o; },
  hammer: r => { const o = buf(0.5); add(o, whoosh(r, 0.46, 170, 900, { q: 1, tp: 0.22 }), 0, 1); add(o, amp(osc(0.45, glide(95, 55, 0.35)), swell(0.2, 0.2)), 0, 0.42); return o; },
  maul: r => { const o = buf(0.5); add(o, whoosh(r, 0.46, 160, 820, { q: 1, tp: 0.22 }), 0, 1); add(o, amp(osc(0.45, glide(80, 48, 0.35)), swell(0.2, 0.2)), 0, 0.45); add(o, amp(hp(crackle(0.25, r, 500), 2500), ad(0.01, 0.2)), 0.1, 0.25); return o; },
  spear: r => { const o = buf(0.22); add(o, whoosh(r, 0.2, 900, 4400, { q: 1.6, tp: 0.06 }), 0, 1); add(o, amp(osc(0.06, glide(700, 1700, 0.05)), ad(0.004, 0.05)), 0.01, 0.07); return o; },
  scythe: r => { const o = buf(0.46); add(o, whoosh(r, 0.44, 360, 2200, { q: 1.2, tp: 0.19 }), 0, 1); add(o, amp(osc(0.42, glide(270, 180, 0.4), 'tri', { vib: 0.03 }), swell(0.18, 0.2)), 0, 0.08); return o; },
  crystal: r => { const o = buf(0.5); add(o, whoosh(r, 0.26, 1200, 4300), 0, 1); add(o, glass(0.4, 2400 + r() * 400, 0.3), 0.08, 0.16); return o; },
  energy: r => { const o = buf(0.34); add(o, whoosh(r, 0.28, 900, 3200), 0, 0.85); const f = 105 + r() * 20; add(o, amp(lp(saws(0.3, glide(f * 1.25, f, 0.25), r, 2, 0.02), glide(2600, 600, 0.25), 2), swell(0.1, 0.2)), 0, 0.42); return o; },
  frost: r => { const o = buf(0.38); add(o, whoosh(r, 0.26, 1300, 4000), 0, 1); add(o, amp(hp(crackle(0.3, r, 400, { len: 0.001 }), 5000), ad(0.02, 0.25)), 0.03, 0.3); add(o, glass(0.3, 3000 + r() * 600, 0.16), 0.1, 0.1); return o; },
  whip: r => { const o = buf(0.42); add(o, whoosh(r, 0.22, 600, 2600, { tp: 0.16 }), 0, 0.8); add(o, click(r, 2500, 0.006), 0.17, 1); add(o, amp(osc(0.03, glide(1900, 450, 0.03), 'square'), ad(0.0005, 0.025)), 0.17, 0.2); add(o, amp(bp(noise(0.2, r), 1300, 1.5), ad(0.001, 0.14)), 0.175, 0.35); return o; },
  claw: r => { const o = buf(0.24); add(o, whoosh(r, 0.11, 1800, 4400, { q: 1.6, tp: 0.05 }), 0, 1); add(o, whoosh(r, 0.11, 2000, 4800, { q: 1.6, tp: 0.05 }), 0.06, 0.85); add(o, amp(bp(noise(0.08, r), 3000, 3), ad(0.001, 0.05)), 0.04, 0.25); return o; },
  reaper: r => { const o = buf(0.5); add(o, whoosh(r, 0.46, 300, 1800, { q: 1.2, tp: 0.2 }), 0, 1); add(o, amp(lp(osc(0.45, glide(95, 60, 0.4), 'saw'), 420), swell(0.2, 0.2)), 0, 0.22); add(o, voice(r, 0.45, 170, 'u', 'o', { env: swell(0.2, 0.2), breath: 0.3 }), 0, 0.06); return o; },
  staff: r => { const o = buf(0.5); add(o, whoosh(r, 0.3, 600, 2200), 0, 0.9); add(o, bell(0.4, 1320 * (r() < 0.5 ? 1 : 1.122), 0.35), 0.07, 0.1); add(o, bell(0.35, 1980, 0.25), 0.11, 0.05); return o; },
  gunblade: r => { const o = buf(0.36); add(o, whoosh(r, 0.26, 600, 2600), 0, 1); add(o, click(r, 3000, 0.004), 0.16, 0.7); add(o, metal(0.08, 3100, 0.03), 0.16, 0.25); add(o, click(r, 3000, 0.004), 0.21, 0.5); add(o, metal(0.08, 2600, 0.03), 0.21, 0.2); return o; },
  fan: r => { const o = buf(0.4); add(o, whoosh(r, 0.34, 1000, 3600, { q: 0.8, c: 'white' }), 0, 0.8); const f = whoosh(r, 0.3, 1500, 2600, { q: 2.5 }); for (let i = 0; i < f.length; i++) f[i] *= 0.5 + 0.5 * Math.sin(TAU * 26 * i / SR); add(o, f, 0.03, 0.4); return o; },
  aegis: r => { const o = buf(0.4); add(o, whoosh(r, 0.24, 1000, 3400), 0, 1); add(o, modes(0.35, 720 + r() * 60, [[1, 1, 0.25], [2.76, 0.4, 0.15], [5.4, 0.15, 0.08]]), 0.05, 0.07); return o; },
  guitar: r => { const o = buf(0.7); add(o, whoosh(r, 0.32, 300, 1400), 0, 0.7); const root = [43, 45, 47][(r() * 3) | 0]; add(o, lp(sat(strum(r, 0.6, [root, root + 7, root + 12], { t60: 0.6, gap: 0.006 }), 2.6), 2600), 0.03, 0.45); return o; },
  bubble: r => { const o = buf(0.4); add(o, whoosh(r, 0.24, 800, 2400, { q: 1 }), 0, 0.9); for (let i = 0; i < 3; i++) add(o, drop(400 + r() * 400, 900 + r() * 900, 0.05), 0.04 + i * 0.05 + r() * 0.02, 0.22); return o; },
  cards: r => { const o = buf(0.2); add(o, amp(hp(noise(0.02, r), glide(2500, 6000, 0.015), 0.8), ad(0.0005, 0.012)), 0, 0.9); const f = bp(noise(0.12, r), 2600, 2); for (let i = 0; i < f.length; i++) f[i] *= (0.5 + 0.5 * Math.sin(TAU * 68 * i / SR)) * Math.exp(-i / SR * 25); add(o, f, 0.015, 0.6); add(o, whoosh(r, 0.14, 1500, 4000, { q: 1.4 }), 0, 0.4); return o; },
  chrono: r => { const o = buf(0.36); add(o, whoosh(r, 0.28, 700, 2200), 0, 0.85); add(o, wood(0.05, 2600, 0.02), 0.06, 0.5); add(o, wood(0.05, 1900, 0.02), 0.17, 0.4); return o; },
  bow: r => { const o = buf(0.5); add(o, lp(pluck(0.45, glide(196 + r() * 10, 182, 0.2), r, { t60: 0.35, bright: 0.35, tone: 0.5 }), 1600), 0, 0.7); add(o, amp(bp(noise(0.2, r), glide(2600, 1100, 0.18), 3), swell(0.02, 0.15)), 0.01, 0.35); add(o, click(r, 1800, 0.006), 0, 0.3); return o; },
  magnet: r => { const o = buf(0.4); add(o, whoosh(r, 0.22, 600, 1800), 0, 0.85); add(o, amp(fm(0.36, glide(105, 150, 0.3), 2.01, 3), swell(0.08, 0.25)), 0, 0.22); return o; },
  yoyo: r => { const o = buf(0.36); const w = whoosh(r, 0.3, 900, 2800, { q: 2 }); for (let i = 0; i < w.length; i++) w[i] *= 0.6 + 0.4 * Math.sin(TAU * 40 * i / SR); add(o, w, 0, 1); add(o, click(r, 3500, 0.005), 0.28, 0.25); return o; },
  hive: r => { const o = buf(0.45); add(o, whoosh(r, 0.3, 600, 2200), 0, 0.85); add(o, amp(bp(osc(0.35, 210 + r() * 40, 'saw', { vib: 0.05, vr: 22 }), 1000, 1.4), swell(0.08, 0.22)), 0.02, 0.18); return o; },
  pan: r => { const o = buf(0.42); add(o, whoosh(r, 0.36, 300, 1500, { q: 1.1, tp: 0.15 }), 0, 1); add(o, amp(osc(0.35, glide(130, 85, 0.3)), swell(0.14, 0.18)), 0, 0.3); return o; },
  pick: r => { const o = buf(0.55); add(o, whoosh(r, 0.5, 160, 950, { q: 1, tp: 0.22 }), 0, 1); add(o, amp(osc(0.45, glide(90, 52, 0.35)), swell(0.2, 0.2)), 0, 0.42); add(o, metal(0.12, 1900 + r() * 200, 0.05), 0.2, 0.06); return o; },
  brush: r => { const o = buf(0.36); add(o, whoosh(r, 0.3, 700, 2600, { q: 0.9, c: 'pink' }), 0, 0.9); add(o, amp(lp(noise(0.25, r, 'pink'), glide(1800, 500, 0.2), 1.2), swell(0.06, 0.18)), 0.02, 0.3); return o; }
};
for (const k in SW) { S['sw_' + k] = SW[k]; V['sw_' + k] = k === 'guitar' || k === 'bow' ? 3 : 4; }

// ===== blades, air and movement =====
S.slash = r => { const o = buf(0.4); add(o, whoosh(r, 0.18, 1800, 6400, { q: 2, tp: 0.06 }), 0, 1); add(o, metal(0.35, 2800 + r() * 400, 0.22), 0.04, 0.16); add(o, click(r, 3500, 0.008), 0.05, 0.4); return o; };
S.heavyslash = r => { const o = buf(0.6); add(o, whoosh(r, 0.42, 380, 2500, { q: 1.2, tp: 0.15 }), 0, 1); add(o, metal(0.5, 1150 + r() * 100, 0.35), 0.1, 0.16); add(o, punch(0.35, 130, 48, 0.1, { t60: 0.25 }), 0.12, 0.6); return o; };
S.whoosh = r => whoosh(r, 0.55, 260 + r() * 80, 1500 + r() * 300, { q: 1.1, tp: 0.25 });
S.dash = r => { const o = buf(0.34); add(o, whoosh(r, 0.3, 600, 4500, { tp: 0.08, q: 1.2 }), 0, 1); add(o, amp(lp(osc(0.14, glide(300, 1700, 0.11), 'saw'), 2400), ad(0.005, 0.1)), 0, 0.15); return o; };
S.throw = r => { const o = buf(0.36); add(o, whoosh(r, 0.3, 700, 2600, { tp: 0.1 }), 0, 1); add(o, amp(osc(0.06, glide(600, 1400, 0.05)), ad(0.003, 0.05)), 0, 0.06); return o; };
S.catch = r => { const o = buf(0.2); add(o, wood(0.16, 1150 + r() * 100, 0.06), 0, 0.6); add(o, amp(lp(noise(0.06, r), 2500), ad(0.001, 0.04)), 0, 0.6); return o; };
S.whirr = r => { const x = whoosh(r, 0.26, 700, 1300, { q: 2.5, tp: 0.1 }); for (let i = 0; i < x.length; i++) x[i] *= 0.45 + 0.55 * Math.abs(Math.sin(TAU * 16 * i / SR)); return x; };
S.gust = r => { const o = buf(0.85); add(o, whoosh(r, 0.8, 350, 1700, { q: 0.9, tp: 0.3, c: 'white' }), 0, 0.8); const f = whoosh(r, 0.7, 1200, 2400, { q: 3, tp: 0.25 }); for (let i = 0; i < f.length; i++) f[i] *= 0.5 + 0.5 * Math.sin(TAU * (6 + i / SR * 8) * i / SR); add(o, f, 0.05, 0.3); return o; };
S.jump = r => { const o = buf(0.24); add(o, amp(osc(0.14, glide(250, 560, 0.08), 'sine'), ad(0.004, 0.1)), 0, 0.5); add(o, whoosh(r, 0.18, 500, 1800, { tp: 0.05 }), 0, 0.5); return o; };
S.land = r => { const o = buf(0.2); add(o, amp(lp(noise(0.14, r, 'pink'), glide(900, 150, 0.08)), ad(0.002, 0.1)), 0, 0.9); add(o, punch(0.14, 110, 55, 0.05, { t60: 0.1 }), 0, 0.4); return o; };
V.step = 6;
S.step = r => { const o = buf(0.1); const f = 500 + r() * 500; add(o, amp(lp(noise(0.08, r, 'pink'), glide(f * 2, f, 0.03), 0.9), ad(0.002, 0.05)), 0, 1); add(o, punch(0.06, 130 + r() * 30, 70, 0.03, { t60: 0.04, drive: 1 }), 0, 0.25); return o; };
S.roll = r => { const o = buf(0.36); add(o, whoosh(r, 0.32, 500, 1700, { q: 0.9, tp: 0.12 }), 0, 0.8); add(o, amp(lp(crackle(0.3, r, 900, { len: 0.003 }), 1800), ad(0.02, 0.25)), 0, 0.3); return o; };
S.dodge = r => whoosh(r, 0.24, 1500, 4800, { q: 1, tp: 0.07, c: 'white' });
S.thud = r => { const o = buf(0.4); add(o, amp(lp(noise(0.3, r, 'pink'), glide(800, 90, 0.15)), ad(0.001, 0.22)), 0, 0.8); add(o, punch(0.3, 100, 38, 0.1, { t60: 0.22, drive: 2 }), 0, 0.9); return o; };
S.twirl = r => { const o = buf(0.55); add(o, whoosh(r, 0.24, 900, 3000), 0, 0.7); add(o, whoosh(r, 0.24, 1000, 3400), 0.18, 0.7); add(o, sparkle(r, 0.5, 6, 2600, 5200, { rise: true, at: 0.1 }), 0, 0.3); return o; };
S.flurry = r => { const o = buf(0.48); for (let i = 0; i < 4; i++) add(o, whoosh(r, 0.1, 1700 + i * 200, 4600, { q: 1.6, tp: 0.04 }), i * 0.075, 0.9 - i * 0.08); add(o, metal(0.2, 3200, 0.1), 0.25, 0.06); return o; };
S.cross = r => { const o = buf(0.44); add(o, whoosh(r, 0.16, 1500, 5600, { q: 1.8, tp: 0.06 }), 0, 1); add(o, whoosh(r, 0.16, 1700, 6000, { q: 1.8, tp: 0.06 }), 0.12, 1); add(o, metal(0.25, 2900, 0.16), 0.15, 0.12); return o; };
S.raise = r => { const o = buf(0.6); add(o, amp(saws(0.55, glide(300, 600, 0.45), r, 3, 0.01, 'tri'), swell(0.4, 0.15)), 0, 0.25); add(o, amp(hp(noise(0.55, r), glide(800, 5000, 0.45)), swell(0.42, 0.12)), 0, 0.3); return o; };
S.katana = r => { const o = buf(0.7); add(o, amp(bp(noise(0.22, r), glide(3600, 7200, 0.2), 3), swell(0.15, 0.06)), 0, 0.5); add(o, metal(0.6, 3300 + r() * 200, 0.45), 0.15, 0.35); add(o, whoosh(r, 0.2, 2000, 6000, { tp: 0.06, q: 2 }), 0.14, 0.7); return o; };

// ===== impacts, earth and explosions =====
V.slam = 3;
S.slam = r => { const o = buf(0.95); add(o, click(r, 1200, 0.012), 0, 0.8); add(o, punch(0.8, 85, 30, 0.2, { t60: 0.65, drive: 2.6 }), 0, 1); add(o, amp(lp(noise(0.7, r, 'pink'), glide(2200, 120, 0.3), 0.8), ad(0.002, 0.5)), 0, 0.8); add(o, amp(lp(crackle(0.6, r, glide(220, 20, 0.5), { len: 0.005 }), 2600), ad(0.02, 0.45)), 0.04, 0.5); return o; };
V.bslam = 2;
S.bslam = r => { const o = buf(1.3); add(o, click(r, 900, 0.015), 0, 0.8); add(o, punch(1.1, 70, 22, 0.3, { t60: 1.0, drive: 3 }), 0, 1); add(o, amp(lp(noise(1.1, r, 'pink'), glide(1800, 80, 0.45), 0.8), ad(0.003, 0.8)), 0, 0.9); add(o, amp(lp(crackle(0.9, r, glide(260, 15, 0.8), { len: 0.006 }), 2200), ad(0.02, 0.7)), 0.05, 0.55); add(o, amp(lp(noise(1.2, r, 'brown'), 160), swell(0.1, 1.0)), 0, 0.7); return o; };
V.explode = 3;
S.explode = r => boom(r, 1.4, { size: 0.9 + r() * 0.2 });
S.nova = r => { const o = buf(1.5); add(o, amp(hp(noise(0.12, r), glide(800, 6000, 0.1)), swell(0.1, 0.02, 3)), 0, 0.4); add(o, boom(r, 1.35, { size: 1.1 }), 0.1, 0.85); add(o, amp(saws(1.1, glide(2600, 300, 0.8), r, 4, 0.02), ad(0.005, 0.9)), 0.1, 0.12); add(o, sparkle(r, 1.2, 10, 2200, 6000), 0.12, 0.35); return o; };
V.ultboom = 2;
S.ultboom = r => { const o = buf(2.6); add(o, boom(r, 2.4, { size: 1.2 }), 0, 1); add(o, boom(r, 1.6, { size: 0.7 }), 0.07, 0.5); add(o, punch(2.2, 90, 20, 0.9, { t60: 1.9, drive: 3 }), 0, 0.9); add(o, amp(saws(2, glide(1800, 220, 1.5), r, 5, 0.015), ad(0.005, 1.6)), 0.02, 0.08); add(o, sparkle(r, 2, 14, 1800, 5200), 0.05, 0.3); return o; };
S.thump = r => { const o = buf(0.42); add(o, punch(0.4, 72, 38, 0.12, { t60: 0.32, drive: 2.4 }), 0, 1); add(o, click(r, 1500, 0.01), 0, 0.4); add(o, amp(lp(noise(0.15, r, 'pink'), 500), ad(0.002, 0.1)), 0, 0.4); return o; };
S.poof = r => { const o = buf(0.6); add(o, amp(lp(noise(0.5, r, 'pink'), glide(2400, 280, 0.25), 0.8), swell(0.015, 0.4)), 0, 1); add(o, punch(0.25, 200, 85, 0.1, { t60: 0.2, drive: 1 }), 0, 0.35); return o; };
S.crack = r => { const o = buf(0.5); add(o, click(r, 2400, 0.006), 0, 1); add(o, amp(osc(0.04, glide(2000, 380, 0.035), 'square'), ad(0.0004, 0.03)), 0, 0.2); add(o, amp(bp(noise(0.35, r), glide(2200, 500, 0.3), 1.3), ad(0.001, 0.25)), 0.004, 0.55); return echo(o, 0.09, 0.3, 0.35); };
S.gunshot = r => { const o = buf(0.9); add(o, click(r, 2000, 0.008), 0, 1); add(o, sat(amp(lp(noise(0.6, r, 'pink'), glide(5000, 180, 0.3), 0.8), ad(0.001, 0.42)), 2.5), 0, 0.85); add(o, punch(0.5, 120, 36, 0.12, { t60: 0.42, drive: 2.5 }), 0, 0.85); add(o, metal(0.2, 2400, 0.08), 0.2, 0.12); return echo(o, 0.12, 0.25, 0.25); };
S.whistle = r => { const o = buf(0.75); add(o, amp(osc(0.72, glide(2100, 700, 0.7, 1.3), 'sine', { vib: 0.012, vr: 9 }), ahd(0.05, 0.4, 0.3)), 0, 0.6); add(o, amp(bp(noise(0.72, r), glide(2100, 700, 0.7, 1.3), 6), ahd(0.05, 0.4, 0.3)), 0, 0.3); return o; };
V.clang = 3;
S.clang = r => { const o = buf(0.8); const f = 560 + r() * 160; add(o, click(r, 3000, 0.006), 0, 0.6); add(o, metal(0.75, f, 0.55), 0, 0.6); add(o, metal(0.6, f * 1.006, 0.45), 0, 0.3); add(o, punch(0.15, 300, 140, 0.05, { t60: 0.1 }), 0, 0.3); return o; };
S.trap = r => { const o = buf(0.45); add(o, click(r, 2500, 0.004), 0, 1); add(o, metal(0.25, 1800, 0.08), 0, 0.45); add(o, amp(osc(0.3, glide(320, 120, 0.25), 'sine', { vib: 0.08, vr: 28 }), ad(0.002, 0.22)), 0.01, 0.3); add(o, punch(0.2, 160, 60, 0.06, { t60: 0.14 }), 0, 0.5); return o; };

// ===== elements and magic =====
V.zap = 4;
S.zap = r => {
  const d = 0.3, o = buf(d), n = N(d), x = new Float32Array(n); let ph = 0, f = 600;
  for (let i = 0; i < n; i++) { if (i % Math.round(SR * 0.008) === 0) f = 260 + r() * 1300; ph += f / SR; ph -= Math.floor(ph); x[i] = ph < 0.5 ? 1 : -1; }
  add(o, amp(hp(x, 500), ad(0.001, 0.22)), 0, 0.35); add(o, amp(hp(crackle(d, r, 900, { len: 0.0012 }), 1800), ad(0.001, 0.25)), 0, 0.8); add(o, click(r, 3000, 0.006), 0, 0.6);
  return o;
};
V.thunder = 2;
S.thunder = r => {
  const o = buf(1.8); add(o, click(r, 1800, 0.004), 0, 1);
  add(o, amp(hp(crackle(0.16, r, 2500, { len: 0.0015 }), 1500), ad(0.001, 0.14)), 0.002, 0.9);
  const rum = lp(noise(1.7, r, 'pink'), glide(1600, 120, 0.8), 0.7); let a = 1; const bumps = [0.1 + r() * 0.1, 0.35 + r() * 0.2, 0.7 + r() * 0.3];
  for (let i = 0; i < rum.length; i++) { const t = i / SR; a = Math.exp(-6.9 * t / 1.5); let b = 0.4; for (const bt of bumps) b += Math.exp(-Math.pow((t - bt) / 0.07, 2)) * 0.6; rum[i] *= a * b; }
  add(o, sat(rum, 1.8), 0.01, 0.9); add(o, punch(0.9, 70, 26, 0.3, { t60: 0.8, drive: 2 }), 0.01, 0.7);
  return o;
};
V.ice = 3;
S.ice = r => { const o = buf(0.5); for (let i = 0; i < 4; i++) add(o, glass(0.35, 2600 + r() * 2600, 0.2 + r() * 0.1), r() * 0.08, 0.35); add(o, amp(hp(noise(0.2, r), 6000), ad(0.001, 0.15)), 0, 0.2); return o; };
S.freeze = r => { const o = buf(0.85); add(o, amp(hp(crackle(0.55, r, lin(200, 2500, 0.5), { len: 0.0012 }), 3000), swell(0.5, 0.08)), 0, 0.7); add(o, amp(saws(0.7, glide(800, 2400, 0.55), r, 2, 0.01, 'sine'), swell(0.5, 0.2)), 0, 0.15); add(o, glass(0.4, 3100, 0.3), 0.5, 0.45); return o; };
S.shatter = r => { const o = buf(0.85); add(o, amp(hp(noise(0.5, r), 1500, 0.8), ad(0.001, 0.4)), 0, 0.6); for (let i = 0; i < 10; i++) add(o, glass(0.3, 2000 + r() * 4500, 0.1 + r() * 0.15), Math.pow(r(), 2) * 0.32, 0.22); add(o, punch(0.2, 180, 70, 0.06, { t60: 0.15 }), 0, 0.4); return o; };
S.souls = r => { const o = buf(1.1); add(o, voice(r, 1.0, glide(230, 300, 0.8), 'u', 'o', { vib: 0.03, breath: 0.35, env: swell(0.4, 0.6) }), 0, 0.6); add(o, voice(r, 0.9, glide(340, 450, 0.7), 'o', 'u', { vib: 0.035, breath: 0.35, env: swell(0.35, 0.5) }), 0.1, 0.4); add(o, amp(hp(noise(1, r), 3500), swell(0.4, 0.5)), 0, 0.08); return o; };
S.void = r => { const o = buf(0.8); add(o, amp(hp(noise(0.16, r), glide(300, 3000, 0.15)), swell(0.15, 0.02, 3)), 0, 0.3); add(o, amp(lp(saws(0.65, glide(240, 70, 0.5), r, 4, 0.02), 1100, 1.4), ad(0.004, 0.55)), 0.14, 0.6); add(o, punch(0.5, 60, 32, 0.2, { t60: 0.4 }), 0.14, 0.6); return o; };
S.rift = r => { const o = buf(0.6); add(o, amp(bp(noise(0.3, r), glide(3200, 300, 0.25), 3), ad(0.001, 0.25)), 0, 0.8); add(o, amp(lp(osc(0.4, glide(950, 110, 0.3), 'saw'), 2400), ad(0.002, 0.3)), 0, 0.3); add(o, punch(0.35, 65, 35, 0.12, { t60: 0.28 }), 0, 0.5); return o; };
S.vortex = r => { const o = buf(1.6); const x = bp(noise(1.55, r, 'pink'), t => 700 + 600 * Math.sin(TAU * (2 + t * 4) * t), 2.2); add(o, amp(x, swell(0.6, 0.9)), 0, 0.8); add(o, amp(osc(1.5, glide(110, 300, 1.2), 'tri'), swell(0.7, 0.7)), 0, 0.25); return o; };
S.heal = r => { const o = buf(0.9); add(o, tune(0.9, [[72, 0, 0.8], [76, 0.07, 0.7], [79, 0.14, 0.7], [84, 0.22, 0.6]], bell, 0.45), 0, 0.5); add(o, sparkle(r, 0.8, 8, 2600, 5200, { rise: true }), 0.05, 0.3); add(o, amp(saws(0.8, midi(60), r, 3, 0.008, 'tri'), swell(0.2, 0.5)), 0, 0.1); return o; };
S.hiss = r => { const o = buf(0.9); const x = bp(noise(0.85, r), 6200, 1.2); for (let i = 0; i < x.length; i++) x[i] *= 0.6 + 0.4 * Math.sin(TAU * 13 * i / SR); add(o, amp(x, swell(0.12, 0.6)), 0, 0.8); add(o, amp(hp(noise(0.85, r), 4500), swell(0.1, 0.5)), 0, 0.3); return o; };
S.dragon = r => { const o = buf(1.4); add(o, sat(voice(r, 1.3, pts([[0, 95], [0.25, 120], [1.3, 70]], true), 'a', 'o', { k: 0.75, rough: 0.5, rr: 34, breath: 0.25, env: swell(0.12, 0.9) }), 2.5), 0, 0.7); add(o, amp(osc(1.3, pts([[0, 48], [0.25, 60], [1.3, 35]], true), 'square'), swell(0.12, 0.8)), 0, 0.15); add(o, amp(lp(crackle(1.3, r, 700, { len: 0.003 }), 4000), swell(0.2, 0.9)), 0, 0.4); add(o, amp(bp(noise(1.3, r, 'pink'), 700, 0.8), swell(0.1, 0.9)), 0, 0.45); return o; };
S.roar = r => { const o = buf(1.6); add(o, sat(voice(r, 1.5, pts([[0, 80], [0.3, 112], [1.5, 62]], true), 'a', 'o', { k: 0.7, rough: 0.6, rr: 28, breath: 0.3, env: swell(0.15, 1.1) }), 3), 0, 0.75); add(o, amp(osc(1.5, pts([[0, 40], [0.3, 56], [1.5, 31]], true), 'saw'), swell(0.15, 1.0)), 0, 0.2); add(o, amp(lp(noise(1.5, r, 'brown'), 300), swell(0.2, 1)), 0, 0.5); return o; };
V.growl = 5;
S.growl = r => { const f = 72 + r() * 40, d = 0.55 + r() * 0.25, o = buf(d); add(o, sat(voice(r, d, glide(f * 1.15, f * 0.8, d), r() < 0.5 ? 'o' : 'a', 'u', { k: 0.8, rough: 0.55, rr: 20 + r() * 14, breath: 0.2, env: swell(0.1, d * 0.75) }), 2), 0, 0.9); return o; };
S.bite = r => { const o = buf(0.22); add(o, click(r, 1500, 0.004), 0, 0.9); add(o, wood(0.05, 1800, 0.015), 0, 0.35); add(o, click(r, 1500, 0.004), 0.045, 0.8); add(o, amp(bp(noise(0.1, r, 'pink'), glide(1200, 450, 0.08), 1.5), ad(0.002, 0.07)), 0.02, 0.6); return o; };
S.spit = r => { const o = buf(0.36); add(o, amp(osc(0.06, glide(320, 120, 0.05)), ad(0.001, 0.05)), 0, 0.5); add(o, amp(bp(noise(0.25, r), glide(1900, 800, 0.2), 1.6), ad(0.003, 0.18)), 0.01, 0.6); add(o, drop(500, 1100, 0.04), 0.05, 0.2); return o; };
S.spawn = r => { const o = buf(0.85); add(o, amp(lp(crackle(0.7, r, 600, { len: 0.004 }), 1400), swell(0.25, 0.4)), 0, 0.6); add(o, amp(lp(noise(0.7, r, 'brown'), 500), swell(0.3, 0.4)), 0, 0.6); add(o, voice(r, 0.6, glide(80, 95, 0.5), 'u', 'o', { k: 0.8, rough: 0.4, env: swell(0.35, 0.3) }), 0.15, 0.35); return o; };
S.warn = r => { const o = buf(0.42); for (const [at, f] of [[0, 880], [0.16, 740]]) add(o, amp(lp(osc(0.12, f, 'square', { pw: 0.35 }), 2200), ahd(0.004, 0.07, 0.04)), at, 0.5); return o; };
S.chime = r => { const o = buf(1.2); add(o, tune(1.2, [[84, 0, 1], [88, 0.04, 0.8], [91, 0.08, 0.7]], bell, 0.9), 0, 0.6); add(o, sparkle(r, 1, 8, 3000, 6000), 0.06, 0.25); return o; };
S.beam = r => { const o = buf(1.05); add(o, amp(lp(saws(1, midi(57), r, 4, 0.01), glide(600, 2200, 0.4), 1), ahd(0.08, 0.5, 0.35)), 0, 0.28); add(o, amp(lp(saws(1, midi(64), r, 3, 0.01), glide(700, 2400, 0.4), 1), ahd(0.1, 0.5, 0.35)), 0, 0.2); add(o, amp(hp(noise(1, r), 4500), ahd(0.1, 0.5, 0.35)), 0, 0.12); add(o, sparkle(r, 1, 10, 2500, 6000), 0, 0.3); return o; };
S.surge = r => { const o = buf(0.7); add(o, amp(bp(noise(0.6, r, 'pink'), glide(2800, 400, 0.45), 1), ad(0.004, 0.5)), 0, 0.9); add(o, amp(lp(osc(0.5, glide(520, 150, 0.4), 'saw'), 2000), ad(0.004, 0.4)), 0, 0.2); add(o, punch(0.4, 90, 40, 0.15, { t60: 0.3 }), 0, 0.5); return o; };
S.charge = r => { const o = buf(0.5); add(o, amp(fm(0.45, glide(160, 720, 0.42), 1.5, lin(1, 5, 0.42)), swell(0.4, 0.04)), 0, 0.35); add(o, amp(hp(noise(0.45, r), glide(600, 5000, 0.42)), swell(0.42, 0.03)), 0, 0.3); return o; };
S.magnet = r => { const o = buf(0.85); add(o, amp(fm(0.8, glide(80, 160, 0.6), 1.005, 4), swell(0.2, 0.55)), 0, 0.5); add(o, amp(osc(0.8, glide(420, 950, 0.6)), swell(0.4, 0.3)), 0, 0.06); for (let i = 0; i < 4; i++) add(o, metal(0.15, 2600 + r() * 1800, 0.06), 0.1 + r() * 0.5, 0.06); return o; };
V.splash = 3;
S.splash = r => { const o = buf(0.95); add(o, amp(lp(noise(0.25, r, 'pink'), 3200, 0.8), ad(0.001, 0.15)), 0, 0.8); add(o, amp(bp(noise(0.7, r), glide(2400, 700, 0.5), 0.9), ad(0.005, 0.5)), 0, 0.55); add(o, punch(0.3, 160, 60, 0.1, { t60: 0.2 }), 0, 0.5); for (let i = 0; i < 9; i++) add(o, drop(400 + r() * 600, 1000 + r() * 1600, 0.03 + r() * 0.04), 0.04 + Math.pow(r(), 1.5) * 0.6, 0.12 + r() * 0.1); return o; };
V.pop = 4;
S.pop = r => { const o = buf(0.14); add(o, drop(500 + r() * 200, 1500 + r() * 500, 0.05), 0, 0.8); add(o, click(r, 3000, 0.004), 0, 0.5); return o; };
S.bubbles = r => { const o = buf(0.6); for (let i = 0; i < 7; i++) add(o, drop(350 + r() * 500, 800 + r() * 1200, 0.03 + r() * 0.04), r() * 0.45, 0.3 + r() * 0.3); return o; };
V.card = 4;
S.card = r => SW.cards(r);
S.trick = r => { const o = buf(0.8); add(o, tune(0.8, [[88, 0, 0.8], [92, 0.06, 0.7], [95, 0.12, 0.7], [100, 0.18, 0.6]], bell, 0.4), 0, 0.5); add(o, sparkle(r, 0.7, 10, 3000, 6500), 0.02, 0.4); return o; };
V.tick = 3;
S.tick = r => { const o = buf(0.07); add(o, wood(0.06, 2500 + r() * 300, 0.025), 0, 0.8); add(o, click(r, 4000, 0.003), 0, 0.4); return o; };
S.clock = r => { const o = buf(1.6); const f = midi(55); add(o, modes(1.6, f, [[0.5, 0.5, 1.5], [1, 1, 1.3], [1.19, 0.5, 1.0], [1.5, 0.45, 0.8], [2, 0.5, 0.7], [2.52, 0.25, 0.5], [3, 0.2, 0.4], [4.07, 0.12, 0.3]]), 0, 0.8); add(o, click(r, 2000, 0.006), 0, 0.3); return o; };
S.rewind = r => { const o = buf(0.7); const x = lp(osc(0.65, glide(1000, 200, 0.6), 'saw'), 2600); for (let i = 0; i < x.length; i++) x[i] *= Math.sin(TAU * 18 * i / SR) > -0.2 ? 1 : 0.15; add(o, amp(x, swell(0.05, 0.6)), 0, 0.3); add(o, amp(bp(noise(0.6, r), glide(400, 3500, 0.55), 2), swell(0.5, 0.05, 3)), 0, 0.5); return o; };
S.twang = r => { const o = buf(0.6); add(o, sat(pluck(0.55, glide(225, 200, 0.25), r, { t60: 0.5, bright: 0.25, tone: 0.5 }), 1.6), 0, 0.8); add(o, click(r, 1500, 0.004), 0, 0.3); return o; };
V.arrow = 3;
S.arrow = r => { const o = buf(0.45); add(o, amp(bp(noise(0.42, r), glide(2900, 1300, 0.4), 5), swell(0.12, 0.25)), 0, 0.8); add(o, amp(osc(0.4, glide(2900, 1300, 0.4)), swell(0.12, 0.25)), 0, 0.04); return o; };
S.chord = r => { const o = buf(1.1); add(o, lp(sat(strum(r, 1.05, [45, 52, 57, 64], { t60: 1.4, gap: 0.009, bright: 0.6 }), 3), 3200), 0, 0.8); add(o, click(r, 2500, 0.005), 0, 0.3); return o; };
// ===== the five newest weapons =====
// Comet Yo-Yo: a spinning whirr up the string
S.yoyo = r => { const o = buf(0.5); const w = whoosh(r, 0.45, 900, 2600, { q: 2.2, tp: 0.2 }); for (let i = 0; i < w.length; i++) w[i] *= 0.55 + 0.45 * Math.sin(TAU * 34 * i / SR); add(o, w, 0, 0.9); add(o, amp(osc(0.42, glide(520, 980, 0.35), 'tri'), swell(0.15, 0.25)), 0, 0.08); add(o, sparkle(r, 0.45, 4, 3000, 6000), 0.1, 0.25); return o; };
// Hive Staff: a swarm of bees
V.buzz = 3;
S.buzz = r => { const d = 0.7, o = buf(d); for (let k = 0; k < 4; k++) { const f = 170 + r() * 90; add(o, amp(bp(osc(d, f, 'saw', { vib: 0.06, vr: 18 + r() * 14 }), 900 + r() * 500, 1.2), swell(0.12, 0.35)), r() * 0.05, 0.3); } add(o, amp(bp(noise(d, r), 1400, 2), swell(0.12, 0.35)), 0, 0.08); return o; };
// Chef's Pan: a cartoon frying-pan BONK, and hot oil
V.bonk = 3;
S.bonk = r => { const o = buf(0.9); const f = 380 + r() * 80; add(o, click(r, 2200, 0.01), 0, 0.7); add(o, punch(0.25, 300, 90, 0.06, { t60: 0.18, drive: 2 }), 0, 0.8); add(o, metal(0.85, f, 0.55), 0.002, 0.55); add(o, amp(osc(0.5, glide(f * 2.02, f * 1.98, 0.4)), ad(0.002, 0.45)), 0, 0.08); return o; };
S.sizzle = r => { const d = 0.9, o = buf(d); add(o, amp(hp(crackle(d, r, 900, { len: 0.0008 }), 3500), swell(0.06, 0.6)), 0, 0.7); add(o, amp(bp(noise(d, r), 6000, 0.7), swell(0.08, 0.6)), 0, 0.35); return o; };
// Miner's Pickaxe: the ground rumbles, a pick bites into dirt, a drill grinds, a fuse burns
S.rumble = r => { const d = 1.0, o = buf(d); add(o, amp(lp(noise(d, r, 'brown'), 260, 0.7), swell(0.15, 0.7)), 0, 1); add(o, amp(osc(d, glide(55, 38, 0.8)), swell(0.2, 0.6)), 0, 0.5); add(o, amp(lp(crackle(d, r, 60, { len: 0.004 }), 1800), swell(0.2, 0.6)), 0, 0.3); return o; };
V.dig = 3;
S.dig = r => { const o = buf(0.4); add(o, amp(bp(noise(0.25, r, 'pink'), glide(1800, 500, 0.15), 1.1), ad(0.002, 0.18)), 0, 0.9); add(o, punch(0.25, 160, 60, 0.08, { t60: 0.2 }), 0, 0.6); add(o, amp(lp(crackle(0.3, r, 220, { len: 0.003 }), 3000), ad(0.01, 0.25)), 0.02, 0.35); return o; };
S.drill = r => { const d = 1.1, o = buf(d); const x = lp(saws(d, glide(140, 260, 0.5), r, 3, 0.01), 2400, 1.2); for (let i = 0; i < x.length; i++) x[i] *= 0.6 + 0.4 * Math.sin(TAU * 45 * i / SR); add(o, amp(x, swell(0.08, 0.5)), 0, 0.5); add(o, amp(hp(crackle(d, r, 500, { len: 0.001 }), 2500), swell(0.1, 0.5)), 0, 0.35); add(o, amp(bp(noise(d, r), glide(1200, 2600, 0.6), 2), swell(0.1, 0.5)), 0, 0.25); return o; };
S.fizz = r => { const d = 0.8, o = buf(d); add(o, amp(hp(crackle(d, r, 1400, { len: 0.0006 }), 4200), swell(0.03, 0.6)), 0, 0.8); add(o, amp(bp(noise(d, r), 5200, 1.2), swell(0.03, 0.6)), 0, 0.3); return o; };
// Paint Brush: a wet stroke, a canvas tearing, a big rubber stamp
V.paint = 4;
S.paint = r => { const o = buf(0.5); add(o, whoosh(r, 0.32, 500, 1800, { q: 0.9, c: 'pink' }), 0, 0.7); add(o, amp(lp(noise(0.3, r, 'pink'), glide(2200, 600, 0.25), 1.4), ad(0.01, 0.25)), 0.03, 0.5); for (let i = 0; i < 3; i++) add(o, drop(300 + r() * 300, 700 + r() * 600, 0.05), 0.08 + r() * 0.25, 0.18); return o; };
S.tear = r => { const d = 0.55, o = buf(d); add(o, amp(bp(crackle(d, r, glide(300, 1400, 0.4), { len: 0.002 }), glide(900, 2600, 0.45), 1.4), swell(0.05, 0.45)), 0, 1); add(o, amp(bp(noise(d, r), glide(1200, 3200, 0.45), 1.5), swell(0.05, 0.4)), 0, 0.35); return o; };
S.stamp = r => { const o = buf(0.5); add(o, punch(0.35, 140, 50, 0.08, { t60: 0.28, drive: 2.2 }), 0, 1); add(o, amp(bp(noise(0.12, r, 'pink'), 1100, 1), ad(0.001, 0.09)), 0, 0.7); add(o, wood(0.2, 420 + r() * 40, 0.12), 0, 0.3); return o; };

// ===== the bean =====
S.hurt = r => { const o = buf(0.38); add(o, punch(0.2, 170, 60, 0.06, { t60: 0.15 }), 0, 0.6); add(o, amp(lp(noise(0.12, r, 'pink'), 1600), ad(0.001, 0.08)), 0, 0.5); add(o, voice(r, 0.25, glide(380, 250, 0.2), 'o', 'u', { type: 'square', env: ad(0.01, 0.18), vib: 0.04, vr: 12 }), 0.02, 0.4); return o; };
S.death = r => { const o = buf(1.4); add(o, voice(r, 1.2, pts([[0, 420], [0.4, 330], [1.2, 140]], true), 'a', 'o', { vib: 0.05, vr: 5, env: ahd(0.03, 0.5, 0.6) }), 0, 0.5); add(o, whoosh(r, 0.8, 1200, 300, { tp: 0.1, fe: 200 }), 0.2, 0.5); add(o, punch(0.4, 120, 45, 0.15, { t60: 0.3 }), 0.9, 0.6); return o; };
S.cheer = r => { const o = buf(0.55); add(o, voice(r, 0.42, glide(430, 640, 0.25), 'a', 'e', { type: 'square', pw: 0.3, vib: 0.03, vr: 9, env: ahd(0.02, 0.15, 0.2) }), 0, 0.45); add(o, sparkle(r, 0.5, 6, 2800, 5500, { rise: true, at: 0.08 }), 0, 0.35); return o; };

// ===== the ultimate =====
S.ultcharge = r => {
  const o = buf(1.2);
  add(o, amp(hp(noise(1.15, r, 'pink'), glide(300, 6000, 1.1)), swell(1.05, 0.04, 2.5)), 0, 0.6);
  for (const m of [36, 43, 48]) add(o, amp(lp(saws(1.15, glide(midi(m), midi(m + 12), 1.1), r, 3, 0.01), glide(400, 5000, 1.1)), swell(1.05, 0.04, 2)), 0, 0.14);
  let at = 0, gap = 0.2; for (let k = 0; k < 12 && at < 1.0; k++) { add(o, punch(0.18, 90, 40, 0.06, { t60: 0.12 }), at, 0.3 + at * 0.4); at += gap; gap = Math.max(0.045, gap * 0.8); }
  return o;
};
S.ultriser = r => amp(hp(noise(0.9, r, 'pink'), glide(500, 7000, 0.85)), swell(0.85, 0.03, 3));
S.ultready = r => { const o = buf(1.1); add(o, amp(bp(noise(0.6, r, 'pink'), glide(250, 2600, 0.4), 1.2), swell(0.08, 0.45)), 0, 0.55); add(o, amp(lp(crackle(0.9, r, 90, { len: 0.003 }), 5000), swell(0.1, 0.7)), 0.1, 0.4); add(o, tune(1, [[72, 0.05, 0.7], [79, 0.12, 0.8], [84, 0.2, 0.9]], bell, 0.5), 0, 0.45); return o; };

// ===== menus, coins and rewards =====
V.click = 3;
S.click = r => { const o = buf(0.1); add(o, wood(0.09, 1180 + r() * 60, 0.045), 0, 0.9); add(o, click(r, 4500, 0.003), 0, 0.35); return o; };
S.hover = r => wood(0.05, 2200, 0.02);
S.back = r => { const o = buf(0.14); add(o, wood(0.12, 760, 0.05), 0, 0.8); add(o, amp(osc(0.08, glide(620, 420, 0.07)), ad(0.002, 0.06)), 0, 0.25); return o; };
S.deny = r => { const o = buf(0.26); for (const [at, f] of [[0, 233], [0.09, 185]]) add(o, amp(lp(osc(0.12, f, 'square', { pw: 0.4 }), 900), ad(0.003, 0.09)), at, 0.55); return o; };
V.coin = 3;
S.coin = r => { const o = buf(0.5); add(o, bell(0.16, midi(83), 0.12), 0, 0.55); add(o, bell(0.45, midi(88), 0.32), 0.055, 0.7); add(o, amp(hp(noise(0.06, r), 6000), ad(0.001, 0.04)), 0.055, 0.12); return o; };
// ===== the secret cave: the cracked wall, treasure chests and keys =====
V.wallhit = 4;
S.wallhit = r => { const o = buf(0.7); add(o, click(r, 1800, 0.008), 0, 0.9); add(o, punch(0.45, 120, 45, 0.12, { t60: 0.35, drive: 2.2 }), 0, 0.85); add(o, amp(lp(crackle(0.45, r, glide(420, 60, 0.4), { len: 0.004 }), 3200), ad(0.004, 0.35)), 0.01, 0.6); add(o, amp(bp(noise(0.3, r, 'pink'), glide(1600, 400, 0.25), 1.2), ad(0.002, 0.22)), 0, 0.5); add(o, glass(0.45, 1250 + r() * 300, 0.22), 0.02, 0.16); return echo(o, 0.1, 0.25, 0.3); };
V.wallbreak = 2;
S.wallbreak = r => { const o = buf(2.3); add(o, click(r, 900, 0.015), 0, 0.8); add(o, punch(1.0, 75, 24, 0.3, { t60: 0.9, drive: 3 }), 0, 1); add(o, amp(lp(noise(1.2, r, 'pink'), glide(2400, 90, 0.6), 0.8), ad(0.003, 0.9)), 0, 0.85); for (let i = 0; i < 6; i++) add(o, amp(lp(crackle(0.4, r, glide(300, 40, 0.3), { len: 0.004 }), 2600), ad(0.005, 0.3)), 0.12 + i * 0.13 + r() * 0.06, 0.45 - i * 0.05); add(o, amp(lp(noise(1.6, r, 'brown'), 180), swell(0.1, 1.2)), 0, 0.6); add(o, sparkle(r, 1.4, 12, 2400, 6200, { rise: true, at: 0.5 }), 0.45, 0.35); add(o, tune(1.2, [[76, 0, 0.6], [83, 0.1, 0.7], [88, 0.2, 0.8]], bell, 0.6), 0.55, 0.3); return o; };
V.chest = 2;
S.chest = r => { const o = buf(1.5); add(o, click(r, 2600, 0.005), 0, 0.6); add(o, amp(bp(saws(0.35, glide(180, 320, 0.3), r, 2, 0.02, 'tri'), 900, 2), swell(0.05, 0.25)), 0.02, 0.22); add(o, wood(0.3, midi(55), 0.2), 0.3, 0.45); for (let i = 0; i < 7; i++) add(o, metal(0.25, 2600 + r() * 2400, 0.1), 0.34 + i * 0.045 + r() * 0.03, 0.12); add(o, tune(1.1, [[76, 0.36, 0.7], [79, 0.44, 0.7], [84, 0.52, 0.9]], bell, 0.45), 0, 0.5); add(o, sparkle(r, 1, 9, 2800, 6200), 0.4, 0.3); return o; };
V.bigchest = 2;
S.bigchest = r => { const o = buf(2.8); add(o, click(r, 1800, 0.008), 0, 0.7); add(o, amp(bp(saws(0.6, glide(120, 260, 0.5), r, 3, 0.02, 'tri'), 700, 2), swell(0.1, 0.4)), 0.02, 0.28); add(o, punch(0.4, 110, 50, 0.1, { t60: 0.3 }), 0.55, 0.5); for (let i = 0; i < 16; i++) add(o, metal(0.3, 2400 + r() * 3000, 0.12), 0.6 + i * 0.05 + r() * 0.04, 0.11); add(o, tune(2, [[72, 0.6, 0.7], [76, 0.7, 0.7], [79, 0.8, 0.8], [84, 0.9, 0.9], [88, 1.0, 0.9]], bell, 0.6), 0, 0.5); for (const m of [60, 64, 67, 72]) add(o, brass(r, 1.6, m, { a: 0.08, h: 0.6, t60: 0.7 }), 0.9, 0.12); add(o, sparkle(r, 1.9, 18, 2600, 6400, { rise: true, at: 0.3 }), 0.6, 0.35); return o; };
V.key = 2;
S.key = r => { const o = buf(1.1); add(o, metal(0.3, 3100, 0.15), 0, 0.3); add(o, metal(0.3, 4200, 0.12), 0.05, 0.25); add(o, tune(1, [[81, 0.04, 0.8], [88, 0.12, 0.9], [93, 0.2, 0.7]], bell, 0.5), 0, 0.55); add(o, sparkle(r, 0.9, 8, 3000, 6400, { rise: true }), 0.05, 0.3); return o; };
V.locked = 2;
S.locked = r => { const o = buf(0.7); for (const at of [0, 0.12]) { add(o, wood(0.15, midi(45), 0.08), at, 0.6); add(o, metal(0.15, 1800 + r() * 400, 0.06), at + 0.01, 0.25); } add(o, tune(0.5, [[57, 0.22, 0.7], [53, 0.32, 0.8]], wood, 0.3), 0, 0.35); return o; };
// a single bright note for hit streaks and coin streaks (the game picks the pitch)
V.ping = 2;
S.ping = r => { const o = buf(0.35); add(o, wood(0.3, midi(72), 0.22), 0, 0.8); add(o, bell(0.3, midi(84), 0.14), 0, 0.15); return o; };
S.buy = r => { const o = buf(1.0); for (let i = 0; i < 5; i++) add(o, metal(0.25, 2400 + r() * 2600, 0.12), i * 0.03 + r() * 0.02, 0.12); add(o, tune(1, [[72, 0.12, 0.7], [76, 0.18, 0.7], [79, 0.24, 0.8], [84, 0.3, 0.9]], bell, 0.5), 0, 0.5); add(o, amp(lp(noise(0.1, r), 3000), ad(0.002, 0.06)), 0, 0.4); return o; };
S.ready = r => tune(0.6, [[79, 0, 0.8], [86, 0.08, 1]], bell, 0.4);
S.lock = r => { const o = buf(0.22); add(o, click(r, 3500, 0.004), 0, 0.6); add(o, glass(0.15, 1600, 0.06), 0, 0.5); add(o, glass(0.18, 2400, 0.08), 0.045, 0.45); return o; };
// a new wave: a war horn over a big drum
S.wave = r => { const o = buf(1.5); for (const m of [50, 57, 62]) add(o, brass(r, 1.3, m, { open: 0.25, h: 0.5, t60: 0.5, dark: 0.7 }), 0, 0.3); add(o, punch(0.6, 110, 55, 0.2, { t60: 0.5, drive: 2 }), 0, 0.6); add(o, amp(lp(noise(0.5, r, 'pink'), 1500), ad(0.002, 0.35)), 0, 0.35); return o; };
S.clear = r => { const o = buf(1.5); add(o, tune(1.5, [[72, 0, 0.7], [76, 0.08, 0.7], [79, 0.16, 0.8], [84, 0.24, 1]], bell, 0.8), 0, 0.4); for (const m of [60, 64, 67, 72]) add(o, brass(r, 1.2, m, { a: 0.03, h: 0.5, t60: 0.5 }), 0.24, 0.12); add(o, sparkle(r, 1.2, 10, 2600, 6000), 0.24, 0.3); return o; };
S.wavedone = r => { const o = buf(0.9); add(o, tune(0.9, [[79, 0, 0.7], [84, 0.07, 0.8], [91, 0.14, 0.6]], bell, 0.45), 0, 0.5); add(o, sparkle(r, 0.8, 7, 3000, 6000), 0.1, 0.25); return o; };
S.upgrade = r => { const o = buf(1.1); add(o, tune(1.1, [[67, 0, 0.6], [72, 0.06, 0.6], [76, 0.12, 0.7], [79, 0.18, 0.8], [84, 0.24, 0.9]], bell, 0.6), 0, 0.5); add(o, amp(hp(noise(0.4, r), glide(800, 6000, 0.35)), swell(0.3, 0.1)), 0, 0.25); add(o, sparkle(r, 0.9, 10, 2800, 6200, { rise: true, at: 0.2 }), 0, 0.3); return o; };
S.win = r => {
  const o = buf(2.4), seq = [[60, 0], [64, 0.14], [67, 0.28], [72, 0.42], [67, 0.7], [72, 0.84]];
  for (const [m, at] of seq) add(o, brass(r, 0.5, m, { a: 0.02, h: 0.1, t60: 0.3 }), at, 0.28);
  for (const m of [60, 64, 67, 72, 76]) add(o, brass(r, 1.3, m, { a: 0.04, h: 0.6, t60: 0.6 }), 1.0, 0.16);
  add(o, amp(hp(noise(1.4, r), 5000), ad(0.002, 1.2)), 1.0, 0.25); add(o, sparkle(r, 1.3, 14, 2600, 6400), 1.0, 0.35);
  return o;
};
S.lose = r => { const o = buf(2.0); [[67, 0], [65, 0.3], [63, 0.6], [60, 0.95]].forEach(([m, at]) => add(o, amp(lp(saws(0.9, midi(m), r, 2, 0.006, 'tri'), 1400), ahd(0.03, 0.25, 0.5)), at, 0.4)); return o; };
// armor found: brighter and longer for every rarity (version = rarity)
V.loot = 5; BYVAR.loot = true;
S.loot = (r, v) => {
  const o = buf(0.5 + v * 0.3);
  if (v === 0) { add(o, tune(0.4, [[72, 0, 0.6], [76, 0.06, 0.7]], wood, 0.25), 0, 0.7); return o; }
  const notes = [[72, 76], [72, 76, 79], [72, 76, 79, 84], [72, 76, 79, 84, 88, 91]][v - 1], gap = 0.075 - v * 0.006;
  add(o, tune(o.length / SR, notes.map((m, i) => [m, i * gap, 0.8]), bell, 0.35 + v * 0.1), 0, 0.55);
  if (v >= 2) add(o, sparkle(r, o.length / SR, 4 + v * 3, 2800, 6400, { at: notes.length * gap * 0.6 }), 0, 0.3);
  if (v >= 3) add(o, amp(hp(noise(0.7, r), 5000), swell(0.2, 0.5)), 0.05, 0.15);
  if (v >= 4) { for (const m of [48, 55, 60, 64]) add(o, brass(r, 1.4, m, { a: 0.08, h: 0.5, t60: 0.6, dark: 0.8 }), 0, 0.1); add(o, punch(0.6, 90, 40, 0.2, { t60: 0.5 }), 0, 0.35); }
  return o;
};
V.equip = 5; BYVAR.equip = true;
S.equip = (r, v) => { const o = buf(0.45); add(o, metal(0.3, 1500, 0.15), 0, 0.3); add(o, click(r, 3000, 0.005), 0, 0.4); add(o, bell(0.4, midi(76 + v * 2), 0.25 + v * 0.04), 0.05, 0.4); if (v >= 2) add(o, sparkle(r, 0.4, 3 + v * 2, 3000, 6000), 0.05, 0.25); return o; };
// ===== emotes: little bean voices and tunes =====
V.emo_wave = 2; V.emo_dance = 1; V.emo_laugh = 2; V.emo_gg = 1; V.emo_flex = 2; V.emo_cry = 2;
S.emo_wave = r => { const o = buf(0.75); add(o, voice(r, 0.22, glide(380, 520, 0.18), 'a', 'i', { type: 'square', pw: 0.35, env: ahd(0.015, 0.08, 0.12) }), 0, 0.5); add(o, voice(r, 0.32, glide(560, 780, 0.14), 'i', 'i', { type: 'square', pw: 0.35, vib: 0.04, vr: 8, env: ahd(0.01, 0.1, 0.2) }), 0.2, 0.5); add(o, sparkle(r, 0.4, 5, 3000, 6000, { rise: true }), 0.22, 0.22); return o; };
S.emo_dance = r => { const o = buf(1.4); for (const [m, at] of [[72, 0], [76, 0.13], [79, 0.26], [76, 0.39], [81, 0.52], [79, 0.65], [84, 0.8]]) add(o, wood(0.42, midi(m), 0.32), at, 0.7); add(o, tune(1.4, [[60, 0, 0.6], [65, 0.52, 0.5], [67, 0.8, 0.6]], bell, 0.45), 0, 0.22); for (const at of [0, 0.26, 0.52, 0.8]) add(o, click(r, 2600, 0.006), at, 0.3); return o; };
S.emo_laugh = r => { const o = buf(0.9); for (let i = 0; i < 5; i++) { const f = 540 - i * 30 + r() * 20; add(o, voice(r, 0.1, glide(f * 1.12, f, 0.08), 'a', 'a', { type: 'square', pw: 0.3, breath: 0.22, env: ahd(0.008, 0.03, 0.06) }), i * 0.13, 0.55 - i * 0.05); } return o; };
S.emo_gg = r => { const o = buf(1.2); add(o, brass(r, 0.22, 67, { a: 0.02, h: 0.08, t60: 0.15 }), 0, 0.45); add(o, brass(r, 0.7, 72, { a: 0.02, h: 0.3, t60: 0.45 }), 0.18, 0.5); add(o, brass(r, 0.7, 76, { a: 0.02, h: 0.3, t60: 0.45 }), 0.18, 0.35); add(o, sparkle(r, 0.6, 8, 3000, 6500, { rise: true }), 0.2, 0.22); return o; };
S.emo_flex = r => { const o = buf(0.85); add(o, voice(r, 0.3, glide(150, 132, 0.25), 'o', 'u', { type: 'saw', rough: 0.3, env: ahd(0.04, 0.12, 0.15) }), 0, 0.45); add(o, voice(r, 0.22, glide(200, 265, 0.1), 'a', 'a', { type: 'saw', env: ahd(0.01, 0.06, 0.12) }), 0.32, 0.55); add(o, metal(0.45, 3100, 0.22), 0.36, 0.1); add(o, sparkle(r, 0.4, 5, 4000, 7000), 0.38, 0.28); return o; };
S.emo_cry = r => { const o = buf(1.3); add(o, voice(r, 1.1, pts([[0, 520], [0.25, 610], [1.1, 360]], true), 'u', 'a', { type: 'square', pw: 0.3, vib: 0.06, vr: 7, env: ahd(0.06, 0.6, 0.4) }), 0, 0.55); return o; };
S.salvage = r => { const o = buf(0.7); add(o, amp(lp(noise(0.25, r, 'pink'), 1800), ad(0.002, 0.18)), 0, 0.6); add(o, amp(lp(crackle(0.2, r, 400, { len: 0.004 }), 3000), ad(0.005, 0.15)), 0, 0.4); for (let i = 0; i < 3; i++) add(o, bell(0.3, midi(83 + i * 2), 0.18), 0.14 + i * 0.07, 0.35); return o; };
S.evolve = r => {
  const o = buf(2.6);
  add(o, amp(hp(noise(1.05, r, 'pink'), glide(300, 7000, 1)), swell(1, 0.03, 2.5)), 0, 0.45);
  add(o, amp(lp(saws(1.05, glide(midi(48), midi(60), 1), r, 3, 0.01), glide(400, 4000, 1)), swell(1, 0.03, 2)), 0, 0.18);
  add(o, punch(0.8, 110, 34, 0.25, { t60: 0.7, drive: 2.5 }), 1.03, 0.8);
  add(o, tune(1.5, [[72, 0, 0.8], [76, 0.03, 0.7], [79, 0.06, 0.7], [84, 0.09, 0.8], [88, 0.12, 0.6]], bell, 1.0), 1.03, 0.45);
  for (const m of [48, 55, 60, 64]) add(o, brass(r, 1.5, m, { a: 0.05, h: 0.6, t60: 0.7 }), 1.03, 0.1);
  add(o, sparkle(r, 1.4, 14, 2600, 6600), 1.08, 0.35);
  return o;
};
V.fuse = 5; BYVAR.fuse = true;
S.fuse = (r, v) => {
  const rar = Math.max(1, v), o = buf(2.0);
  add(o, amp(bp(noise(1, r, 'pink'), glide(300, 5200, 0.95), 1.5), swell(0.9, 0.06, 2)), 0, 0.3);
  for (let i = 0; i < 5; i++) add(o, metal(0.15, 2200 + i * 400, 0.06), 0.15 + i * 0.15, 0.12);
  add(o, punch(0.6, 120, 40, 0.2, { t60: 0.5, drive: 2 }), 1.0, 0.7);
  const notes = [[72, 76, 79], [72, 76, 79, 84], [72, 76, 79, 84, 88], [72, 76, 79, 84, 88, 91]][Math.min(3, rar - 1)];
  add(o, tune(1, notes.map((m, i) => [m, i * 0.05, 0.8]), bell, 0.7), 1.02, 0.5);
  if (rar >= 3) add(o, sparkle(r, 0.9, 10, 2800, 6400), 1.05, 0.3);
  if (rar >= 4) for (const m of [48, 55, 60]) add(o, brass(r, 0.95, m, { a: 0.05, h: 0.4, t60: 0.4 }), 1.02, 0.1);
  return o;
};
// a combo of kills: a bright stab that climbs with the count (version = how many, 2..6)
V.multi = 5; BYVAR.multi = true;
S.multi = (r, v) => { const n = v + 2, o = buf(0.8), base = 76 + v * 2; add(o, tune(0.8, [[base, 0, 0.8], [base + 4, 0.04, 0.7], [base + 7, 0.08, 0.8], [base + 12, 0.12, 0.6]].slice(0, 2 + Math.min(2, v)), bell, 0.45), 0, 0.5); add(o, sparkle(r, 0.7, 3 + n * 2, 3000, 6500, { rise: true }), 0.04, 0.3); add(o, punch(0.25, 150, 60, 0.08, { t60: 0.2 }), 0, 0.3); return o; };

// ===== music instruments (the game plays them at other pitches) =====
const M = {};
M.m_kick = r => { const o = buf(0.5); add(o, punch(0.48, 165, 44, 0.08, { t60: 0.42, drive: 2.2 }), 0, 1); add(o, click(r, 2600, 0.004), 0, 0.35); return o; };
M.m_snare = r => { const o = buf(0.36); add(o, amp(osc(0.2, glide(220, 175, 0.05), 'tri'), ad(0.001, 0.12)), 0, 0.55); add(o, amp(bp(noise(0.34, r), 3200, 0.6), ad(0.001, 0.22)), 0, 0.75); add(o, amp(hp(noise(0.2, r), 7000), ad(0.001, 0.1)), 0, 0.3); return o; };
const hatSrc = (d, r) => { const o = buf(d); for (const f of [205.3, 304.4, 369.6, 522.7, 540, 800]) add(o, osc(d, f * 1.6, 'square', { ph: r() }), 0, 0.18); return hp(bp(o, 9000, 0.8), 6500); };
M.m_hat = r => amp(hatSrc(0.08, r), ad(0.0005, 0.05));
M.m_ohat = r => amp(hatSrc(0.4, r), ad(0.001, 0.32));
M.m_shaker = r => amp(hp(noise(0.1, r), 5500, 0.9), swell(0.02, 0.06, 1.5));
M.m_tom = r => { const o = buf(0.55); add(o, punch(0.5, 150, 85, 0.12, { t60: 0.4, drive: 1.6 }), 0, 1); add(o, amp(lp(noise(0.1, r), 1800), ad(0.001, 0.06)), 0, 0.3); return o; };
M.m_clap = r => { const o = buf(0.3); for (let i = 0; i < 3; i++) add(o, amp(bp(noise(0.02, r), 1300, 1.2), ad(0.0005, 0.012)), i * 0.011, 0.6); add(o, amp(bp(noise(0.25, r), 1300, 1), ad(0.001, 0.16)), 0.03, 0.5); return o; };
M.m_crash = r => { const o = buf(2.2); add(o, amp(hp(noise(2.1, r), 4200), ad(0.001, 1.9)), 0, 0.6); add(o, amp(hatSrc(2.1, r), ad(0.001, 1.6)), 0, 0.3); return o; };
M.m_bass = r => { const f = midi(33), o = buf(0.95); add(o, amp(lp(add(osc(0.9, f, 'saw'), osc(0.9, f / 2, 'square'), 0, 0.5), t => 180 + 1500 * Math.exp(-t * 14), 1.4), ad(0.003, 0.75)), 0, 0.9); add(o, amp(osc(0.9, f, 'sine'), ad(0.003, 0.7)), 0, 0.5); return o; };
M.m_dbass = r => { const f = midi(33), o = buf(0.85); add(o, sat(amp(lp(saws(0.8, f, r, 3, 0.012), t => 300 + 2200 * Math.exp(-t * 9), 1.6), ad(0.003, 0.65)), 3), 0, 0.7); add(o, amp(osc(0.8, f, 'sine'), ad(0.003, 0.6)), 0, 0.5); return o; };
M.m_pluck = r => { const o = buf(1.0); add(o, pluck(0.95, midi(69), r, { t60: 0.75, bright: 0.62, tone: 0.85 }), 0, 0.8); add(o, amp(fm(0.6, midi(69), 2, glide(2.5, 0.2, 0.3)), ad(0.001, 0.4)), 0, 0.2); return o; };
M.m_marimba = r => { const o = buf(1.1); add(o, wood(1.05, midi(69), 0.85), 0, 0.9); add(o, click(r, 3000, 0.003), 0, 0.2); return o; };
M.m_pad = r => amp(lp(saws(4.6, midi(57), r, 5, 0.011), 1050, 0.8), t => t < 0.9 ? Math.pow(t / 0.9, 1.5) : t < 3.0 ? 1 : Math.exp(-6.9 * (t - 3.0) / 1.5));
M.m_choir = r => { const o = buf(4.4); for (let k = 0; k < 3; k++) add(o, voice(r, 4.3, midi(57) * (1 + (k - 1) * 0.006), 'a', 'o', { vib: 0.012 + k * 0.004, vr: 4.6 + k * 0.5, breath: 0.15, mt: 4, env: t => t < 1 ? Math.pow(t, 1.5) : t < 2.8 ? 1 : Math.exp(-6.9 * (t - 2.8) / 1.4) }), 0, 0.5); return o; };
M.m_bell = r => bell(2.2, midi(81), 1.6);
for (const k in M) { S[k] = M[k]; V[k] = k === 'm_hat' || k === 'm_snare' || k === 'm_kick' ? 2 : 1; }

// ---------- cooking ----------
function fin(x, loud = 1) {
  // a clean start and end, no DC, no silent tail, then the same loudness for every sound (the game sets the mix):
  // loudness = the loudest 40 ms, measured after a filter that hears like ears do (deep bass counts less), never clipping
  let y = 0; for (let i = 0; i < x.length; i++) { y += (x[i] - y) * (1 - Math.exp(-TAU * 16 / SR)); x[i] -= y; }
  let e = x.length; while (e > 64 && Math.abs(x[e - 1]) < 0.0006) e--;
  const out = x.slice(0, Math.min(x.length, e + 16));
  const fi = Math.min(out.length, 6), fo = Math.min(out.length >> 1, Math.round(0.005 * SR));
  for (let i = 0; i < fi; i++) out[i] *= i / fi;
  for (let i = 0; i < fo; i++) out[out.length - 1 - i] *= i / fo;
  let pk = 0; for (let i = 0; i < out.length; i++) { const a = Math.abs(out[i]); if (a > pk) pk = a; }
  if (!(pk > 1e-6) || !isFinite(pk)) { out.fill(0); return out; }
  const w = svf(out, 'hp', 140, 0.6), W = Math.round(0.04 * SR), H = Math.round(0.01 * SR);
  let best = 0;
  for (let s = 0; s < w.length; s += H) { let q = 0; const e2 = Math.min(w.length, s + W); for (let i = s; i < e2; i++) q += w[i] * w[i]; best = Math.max(best, q / W); }
  const lv = Math.sqrt(best) || pk / 4, g = Math.min(0.22 * loud / lv, 0.95 / pk);
  for (let i = 0; i < out.length; i++) out[i] *= g;
  return out;
}
function bake(name, v = 0) { const f = S[name]; if (!f) return null; const r = rng(hash(name) ^ Math.imul(v + 1, 0x9e3779b1)); return fin(f(r, v), LOUD[name] ?? 1); }
const API = { S, V, BYVAR, bake, list: () => Object.keys(S), setRate: s => { SR = s; }, midi };
if (typeof module === 'object' && module.exports) module.exports = API;
G.SFXK = API;
// as a Worker: cook every sound, the ones the game asked for first, and send each one home as soon as it is ready
if (typeof WorkerGlobalScope !== 'undefined' && G instanceof WorkerGlobalScope) {
  G.onmessage = e => {
    const m = e.data; if (!m || m.t !== 'go') return;
    SR = m.sr || 32000;
    const names = [...new Set([...(m.order || []).filter(n => S[n]), ...Object.keys(S)])];
    for (const name of names) {
      try { const vs = []; for (let v = 0; v < (V[name] || 3); v++) vs.push(bake(name, v)); G.postMessage({ t: 'snd', name, sr: SR, v: vs }, vs.map(x => x.buffer)); }
      catch (err) { G.postMessage({ t: 'err', name, msg: String(err && err.stack || err) }); }
    }
    G.postMessage({ t: 'done' });
  };
}
})(typeof self !== 'undefined' ? self : globalThis);
