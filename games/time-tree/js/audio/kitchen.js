// The sound kitchen of Time Tree. Every sound in the game is made here from plain maths (no sound files): the
// blade's swish, hits on Gloom creatures, footsteps in the grass, hooves, bells, harps, flutes, choirs, the
// guardian's roar, wind, brooks, crickets and birds. A few versions of each are made, so nothing repeats
// exactly. audio.js runs this file as a Worker, so cooking never makes the game stutter (node can run it too).
import { armSounds, ARM_VERSIONS } from './kitchen_arms.js';
import { rocSounds, ROC_VERSIONS } from './kitchen_roc.js';
import { dragonSounds, DRAGON_VERSIONS, DRAGON_LOOPS, LATER } from './kitchen_dragon.js';
import { lakeSounds, LAKE_VERSIONS, BEETLE_VERSIONS } from './kitchen_lake.js';

const TAU = Math.PI * 2;
let SR = 32000;
const N = d => Math.max(1, Math.round(d * SR));
const F_ = v => typeof v === 'function' ? v : () => v;
function rng(seed) { let s = (seed | 0) || 0x2545f491; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const midi = m => 440 * Math.pow(2, (m - 69) / 12);

// ---------- shapes over time ----------
const glide = (a, b, T, c = 1) => t => t >= T ? b : a * Math.pow(b / a, Math.pow(Math.max(0, t) / T, c));
const pts = (P, ex) => t => {
  if (t <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) if (t <= P[i][0]) { const [t0, v0] = P[i - 1], [t1, v1] = P[i], k = (t - t0) / ((t1 - t0) || 1); return ex && v0 > 0 && v1 > 0 ? v0 * Math.pow(v1 / v0, k) : v0 + (v1 - v0) * k; }
  return P[P.length - 1][1];
};
const ad = (a, t60, at = 0) => t => { t -= at; return t < 0 ? 0 : t < a ? t / a : Math.exp(-6.9 * (t - a) / t60); };
const ahd = (a, h, t60) => t => t < a ? t / a : t < a + h ? 1 : Math.exp(-6.9 * (t - a - h) / t60);
const swell = (a, t60, p = 2) => t => t < a ? Math.pow(t / a, p) : Math.exp(-6.9 * (t - a) / t60);
// rise, hold, fall (for sustained notes: flute, pads, choir)
const ahr = (a, h, r) => t => t < a ? Math.sin(t / a * Math.PI / 2) : t < a + h ? 1 : Math.max(0, Math.cos(Math.min(1, (t - a - h) / r) * Math.PI / 2));

// ---------- sources ----------
function blep(t, dt) { if (t < dt) { t /= dt; return t + t - t * t - 1; } if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; } return 0; }
function osc(d, f, type = 'sine', o = {}) {
  const n = N(d), out = new Float32Array(n), Fq = F_(f), vib = o.vib || 0, vr = o.vr ?? 5.5, vd = o.vd ?? 0;
  let ph = o.ph ?? 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR; let fr = Fq(t); if (vib) fr *= 1 + vib * Math.min(1, t / (vd || 1e-6) * (vd ? 1 : 1e6)) * Math.sin(TAU * vr * t);
    const dt = Math.min(0.49, Math.max(0, fr / SR)); let v;
    if (type === 'sine') v = Math.sin(TAU * ph);
    else if (type === 'tri') v = 1 - 4 * Math.abs(((ph + 0.25) % 1) - 0.5);
    else if (type === 'saw') v = 2 * ph - 1 - blep(ph, dt);
    else v = (ph < 0.5 ? 1 : -1) + blep(ph, dt) - blep((ph + 0.5) % 1, dt);
    out[i] = v; ph += dt; ph -= Math.floor(ph);
  }
  return out;
}
function saws(d, f, r, n = 5, det = 0.01, o = {}) {
  const out = new Float32Array(N(d)), Fq = F_(f);
  for (let k = 0; k < n; k++) { const m = 1 + (n > 1 ? (k / (n - 1) - 0.5) * 2 * det : 0); add(out, osc(d, t => Fq(t) * m, o.type || 'saw', { ph: r(), vib: o.vib, vr: (o.vr || 5) * (0.9 + r() * 0.2), vd: o.vd }), 0, 1 / Math.sqrt(n)); }
  return out;
}
function fm(d, f, ratio, idx) {
  const n = N(d), out = new Float32Array(n), Fq = F_(f), I = F_(idx); let pc = 0, pm = 0;
  for (let i = 0; i < n; i++) { const t = i / SR, fr = Fq(t); pm += fr * ratio / SR; pc += fr / SR; pm -= Math.floor(pm); pc -= Math.floor(pc); out[i] = Math.sin(TAU * pc + I(t) * Math.sin(TAU * pm)); }
  return out;
}
function noise(d, r, c = 'white') {
  const n = N(d), out = new Float32Array(n);
  if (c === 'pink') { let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0; for (let i = 0; i < n; i++) { const w = r() * 2 - 1; b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926; } }
  else if (c === 'brown') { let l = 0; for (let i = 0; i < n; i++) { l = (l + 0.02 * (r() * 2 - 1)) / 1.02; out[i] = l * 3.5; } }
  else for (let i = 0; i < n; i++) out[i] = r() * 2 - 1;
  return out;
}
function crackle(d, r, rate, o = {}) {
  const n = N(d), out = new Float32Array(n), R = F_(rate), len = o.len ?? 0.0018;
  for (let i = 0; i < n; i++) if (r() < R(i / SR) / SR) {
    const a = (0.25 + r() * 0.75) * (r() < 0.5 ? -1 : 1), L = Math.max(2, Math.round(len * SR * (0.5 + r())));
    for (let j = 0; j < L && i + j < n; j++) out[i + j] += a * (1 - j / L) * (r() * 2 - 1);
  }
  return out;
}
// a plucked string (harp, lute, bass)
function pluck(d, f, r, o = {}) {
  const n = N(d), out = new Float32Array(n), f0 = f, M = 8192, line = new Float32Array(M);
  const t60 = o.t60 ?? 1.5, g = Math.pow(0.001, 1 / (t60 * f0)), br = o.bright ?? 0.5;
  const P = Math.max(2, Math.round(SR / f0)); let prev = 0;
  for (let i = 0; i < P; i++) { const w = r() * 2 - 1; prev += (w - prev) * (o.tone ?? 0.75); line[i] = prev; }
  let wp = P % M, z = 0; const D = Math.max(2, SR / f0 - (1 - br) * 0.5);
  for (let i = 0; i < n; i++) {
    let rp = wp - D; if (rp < 0) rp += M;
    const i0 = rp | 0, fr = rp - i0, y = line[i0] + (line[(i0 + 1) % M] - line[i0]) * fr;
    line[wp] = g * (br * y + (1 - br) * z); z = y; wp = (wp + 1) % M; out[i] = y;
  }
  return out;
}
// struck things ring at a few frequencies: list = [[ratio, loudness, t60], ...]
function modes(d, f, list) {
  const n = N(d), out = new Float32Array(n);
  for (const [ratio, a, t60] of list) {
    const fr = f * ratio; if (fr >= SR * 0.46) continue;
    const w = TAU * fr / SR, dec = Math.exp(-6.9 / (Math.max(0.002, t60) * SR)), cr = dec * Math.cos(w), ci = dec * Math.sin(w);
    let re = 1, im = 0;
    for (let i = 0; i < n; i++) { const nr = re * cr - im * ci; im = re * ci + im * cr; re = nr; out[i] += im * a; }
  }
  return out;
}

// ---------- shaping ----------
function svf(x, mode, f, q = 0.707) {
  const Fq = F_(f), Q = F_(q), n = x.length, out = new Float32Array(n);
  let ic1 = 0, ic2 = 0, a1 = 0, a2 = 0, a3 = 0, k = 1;
  for (let i = 0; i < n; i++) {
    if ((i & 7) === 0) { const fc = Math.min(SR * 0.45, Math.max(12, Fq(i / SR))), g = Math.tan(Math.PI * fc / SR); k = 1 / Math.max(0.05, Q(i / SR)); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
    const v0 = x[i], v3 = v0 - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3;
    ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
    out[i] = mode === 'lp' ? v2 : mode === 'bp' ? v1 * k : v0 - k * v1 - v2;
  }
  return out;
}
const lp = (x, f, q) => svf(x, 'lp', f, q), hp = (x, f, q) => svf(x, 'hp', f, q), bp = (x, f, q) => svf(x, 'bp', f, q);
// a voice-like colour: the sound through a few vowel peaks
const formant = (x, F, Q = 6) => { const out = new Float32Array(x.length); F.forEach(([f, g], i) => add(out, bp(x, f, Q), 0, g ?? 1 / (i + 1))); return out; };
function mul(x, e) { const E = F_(e); for (let i = 0; i < x.length; i++) x[i] *= E(i / SR); return x; }
function add(dst, src, at = 0, g = 1) { const o = Math.round(at * SR); for (let i = 0; i < src.length && i + o < dst.length; i++) if (i + o >= 0) dst[i + o] += src[i] * g; return dst; }
function drive(x, k = 2) { const t = Math.tanh(k); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) / t; return x; }
function norm(x, peak = 0.9) { let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); if (m > 0) { const g = peak / m; for (let i = 0; i < x.length; i++) x[i] *= g; } return x; }
// a short fade at both ends, so nothing clicks
function edges(x, a = 0.002, b = 0.02) { const na = N(a), nb = N(b), n = x.length; for (let i = 0; i < na && i < n; i++) x[i] *= i / na; for (let i = 0; i < nb && i < n; i++) x[n - 1 - i] *= i / nb; return x; }
const buf = d => new Float32Array(N(d));
// several layers into one, each at its own start time and loudness: [[sound, at, gain], ...]
function mix(d, layers) { const out = buf(d); for (const [x, at, g] of layers) add(out, x, at || 0, g ?? 1); return out; }
// make a loop: the end fades into the start
function loopify(x, xf) { const n = N(xf), L = x.length - n, out = x.slice(0, L); for (let i = 0; i < n; i++) { const k = i / n; out[i] = x[i] * Math.sin(k * Math.PI / 2) + x[L + i] * Math.cos(k * Math.PI / 2); } return out; }

// ---------- little building blocks ----------
// a bell: a sine bent by another (bright at first, mellow as it fades)
const bell = (d, f, t60 = 1.2, ratio = 3.5, idx = 1.6) => mul(fm(d, f, ratio, t => idx * Math.exp(-t * 4)), ad(0.002, t60));
// glass and twinkles: many high sines that ring and fade
const twinkle = (r, d, n, lo = 2200, hi = 6000, spread = 0.25) => { const out = buf(d); for (let i = 0; i < n; i++) { const f = lo * Math.pow(hi / lo, r()); add(out, mul(osc(0.5, f), ad(0.001, 0.12 + r() * 0.25)), r() * spread, 0.5 + r() * 0.5); } return out; };
// a whoosh: noise through a band that sweeps (P = [[t, Hz], ...])
const whoosh = (r, d, P, q = 1.4, env = null, c = 'pink') => mul(bp(noise(d, r, c), pts(P, true), q), env || ahd(d * 0.3, d * 0.1, d * 0.5));
// a soft body thump
const thump = (d, f0, f1, t60) => mul(osc(d, glide(f0, f1, t60 * 0.6)), ad(0.002, t60));
// a scale for sparkles and chimes (D major, with the bright raised fourth)
const LYD = [62, 64, 66, 68, 69, 71, 73, 74, 76, 78, 80, 81, 83, 85, 86, 88, 90];
const arp = (notes, gap, d, t60 = 0.9, gain = 0.6) => { const out = buf(d); notes.forEach((m, i) => add(out, bell(Math.min(d, 2.4), midi(m), t60), i * gap, gain)); return out; };
const voice = (d, f, r, vowel = [[700, 1], [1150, 0.6], [2800, 0.25]]) => formant(mul(osc(d, f, 'saw', { vib: 0.012, vr: 6 }), ahr(0.015, d * 0.5, d * 0.4)), vowel, 5);

// ---------- the recipes ----------
// each takes a random source r and the version number v; return a Float32Array at SR
const S = {
  // the hero's blade
  swing: (r) => { const d = 0.28, a = 2300 + r() * 700; return mix(d, [[whoosh(r, d, [[0, 600], [0.08, a], [0.28, 800]], 1.3, ahd(0.04, 0.03, 0.15)), 0, 1], [mul(hp(noise(d, r), 5200), ad(0.025, 0.09)), 0, 0.22]]); },
  swingHeavy: (r) => { const d = 0.5; return mix(d, [[whoosh(r, d, [[0, 350], [0.16, 1500 + r() * 300], [0.5, 420]], 1.1, ahd(0.12, 0.05, 0.26)), 0, 1], [thump(d, 110, 55, 0.3), 0.08, 0.35], [mul(hp(noise(d, r), 4500), ahd(0.1, 0.02, 0.12)), 0, 0.15]]); },
  hit: (r) => { const d = 0.32; return drive(mix(d, [[thump(d, 150 + r() * 30, 52, 0.13), 0, 0.9], [mul(bp(noise(d, r), 1400 + r() * 700, 1.1), ad(0.001, 0.05)), 0, 0.8], [mul(bp(noise(d, r, 'pink'), 620, 2.2), ad(0.002, 0.1)), 0.004, 0.7], [mul(osc(d, 2400 + r() * 800), ad(0.001, 0.07)), 0.01, 0.16]]), 1.6); },
  crit: (r) => { const d = 0.7; return drive(mix(d, [[thump(d, 170, 45, 0.2), 0, 1], [mul(bp(noise(d, r), 1800, 1), ad(0.001, 0.07)), 0, 0.9], [mul(modes(d, 1760 + r() * 120, [[1, 0.6, 0.5], [2.76, 0.3, 0.3], [5.4, 0.2, 0.15]]), ad(0.001, 0.6)), 0.005, 0.45], [twinkle(r, d, 5, 3000, 7000, 0.12), 0.02, 0.25]]), 1.4); },
  poof: (r) => { const d = 0.8; const notes = [0, 1, 2].map(() => LYD[8 + Math.floor(r() * 8)]); return mix(d, [[whoosh(r, d, [[0, 3200], [0.35, 500]], 1.2, ad(0.003, 0.3)), 0, 0.75], [thump(d, 120, 50, 0.15), 0, 0.4], [arp(notes, 0.05, d, 0.35, 0.3), 0.06, 1]]); },
  step: (r) => { const d = 0.09; return mix(d, [[mul(lp(noise(d, r, 'pink'), 800 + r() * 600), ad(0.004, 0.035)), 0, 1], [mul(hp(noise(d, r), 3200), ad(0.002, 0.018)), 0.004, 0.25]]); },
  jump: (r) => { const d = 0.2; return whoosh(r, d, [[0, 450], [0.12, 1500 + r() * 300]], 1.5, ahd(0.02, 0.02, 0.08)); },
  land: (r) => { const d = 0.2; return mix(d, [[mul(lp(noise(d, r, 'pink'), 380), ad(0.002, 0.08)), 0, 1], [thump(d, 90, 45, 0.09), 0, 0.6]]); },
  landHard: (r) => { const d = 0.4; return mix(d, [[mul(lp(noise(d, r, 'pink'), 600), ad(0.002, 0.15)), 0, 1], [thump(d, 80, 35, 0.22), 0, 0.9], [mul(lp(crackle(d, r, glide(400, 30, 0.3)), 2500), ad(0.01, 0.25)), 0.02, 0.35]]); },
  dash: (r) => { const d = 0.32; return mix(d, [[whoosh(r, d, [[0, 900], [0.07, 3400], [0.3, 900]], 1.2, ahd(0.03, 0.03, 0.16)), 0, 1], [mul(osc(d, glide(1760, 2640, 0.12)), ad(0.004, 0.12)), 0.01, 0.12]]); },
  glide: (r) => { const d = 0.75, x = mul(bp(noise(d, r, 'pink'), 950, 1.6), t => (0.55 + 0.45 * Math.sin(TAU * 17 * t)) * swell(0.18, 0.5)(t)); return x; },
  slam: (r) => { const d = 1.1; return drive(mix(d, [[thump(d, 95, 32, 0.5), 0, 1], [mul(lp(noise(d, r), 900), ad(0.002, 0.25)), 0, 0.8], [mul(lp(crackle(d, r, glide(500, 20, 0.8)), 3000), ad(0.02, 0.6)), 0.03, 0.4], [twinkle(r, d, 6, 1800, 4000, 0.2), 0.05, 0.12]]), 1.8); },
  roots: (r) => { const d = 1.3; return mix(d, [[mul(lp(crackle(d, r, glide(160, 25, 1.0), { len: 0.004 }), 2600), swell(0.15, 0.9)), 0, 0.9], [mul(lp(noise(d, r, 'brown'), 160), swell(0.25, 0.9)), 0, 0.8], [arp([69, 74, 78, 81], 0.09, d, 0.6, 0.35), 0.12, 1], [modes(d, 330 + r() * 60, [[1, 0.5, 0.08], [2.3, 0.3, 0.05], [4.1, 0.2, 0.04]]), 0.02, 0.5]]); },
  snap: (r) => { const d = 0.25; return mix(d, [[modes(d, 360 + r() * 140, [[1, 0.6, 0.07], [2.3, 0.4, 0.05], [4.1, 0.25, 0.03]]), 0, 1], [mul(bp(noise(d, r), 2500, 0.8), ad(0.0005, 0.02)), 0, 0.6]]); },
  charge: (r) => { const d = 0.7; return mix(d, [[mul(lp(saws(d, glide(180, 520, 0.65), r, 3, 0.02), glide(500, 3000, 0.65)), t => swell(0.6, 0.15)(t) * (0.7 + 0.3 * Math.sin(TAU * 14 * t))), 0, 0.7], [twinkle(r, d, 6, 2500, 6000, 0.6), 0.05, 0.2]]); },
  charged: (r) => { const d = 0.9; return mix(d, [[bell(d, midi(86), 0.8, 2, 1.2), 0, 0.7], [bell(d, midi(93), 0.6, 2, 1), 0.04, 0.45], [twinkle(r, d, 6, 3000, 7500, 0.15), 0, 0.25]]); },
  parry: (r) => { const d = 0.8; return mix(d, [[modes(d, 880 + r() * 60, [[1, 0.6, 0.5], [2.4, 0.4, 0.35], [3.9, 0.3, 0.2], [5.6, 0.2, 0.12]]), 0, 0.9], [mul(hp(noise(d, r), 3000), ad(0.0005, 0.03)), 0, 0.6], [bell(d, midi(88), 0.5), 0.01, 0.3]]); },
  hurt: (r) => { const d = 0.3, f = 200 + r() * 40; return mix(d, [[voice(0.2, glide(f, f * 0.72, 0.18), r, [[650, 1], [1080, 0.55], [2500, 0.2]]), 0, 0.8], [thump(d, 130, 50, 0.12), 0, 0.7], [mul(bp(noise(d, r), 900, 1), ad(0.001, 0.05)), 0, 0.4]]); },
  drink: (r) => { const d = 1.2, g = (at) => [mul(lp(osc(0.09, glide(320, 170, 0.08)), 900), ahr(0.01, 0.03, 0.04)), at, 0.6]; return mix(d, [g(0), g(0.14), [arp([74, 78, 81, 86], 0.07, d, 0.8, 0.28), 0.3, 1], [twinkle(r, d, 8, 2500, 6000, 0.6), 0.32, 0.12]]); },
  pickup: (r) => { const d = 0.7, b = [76, 81, 83][Math.floor(r() * 3)]; return mix(d, [[bell(d, midi(b), 0.45), 0, 0.6], [bell(d, midi(b + 7), 0.5), 0.07, 0.5]]); },
  loot: (r) => arp([74, 78, 81, 86], 0.06, 1.1, 0.7, 0.45),
  // a mushroom comes loose with a soft pop, three of them one after another; a golden branch: warm wood and a shimmer
  pickCap: (r) => { const d = 0.9, out = buf(d); for (let i = 0; i < 3; i++) { const t = i * 0.085, f = (300 + r() * 60) * (1 + i * 0.22); add(out, mul(osc(0.14, glide(f, f * 2.3, 0.06)), ad(0.002, 0.1)), t, 0.6); add(out, mul(bp(noise(0.06, r), 1700 + i * 500, 1.2), ad(0.001, 0.045)), t, 0.4); add(out, bell(0.7, midi(83 + [0, 4, 7][i]), 0.5), t + 0.03, 0.16); } return out; },
  pickWood: (r) => { const d = 1.6, out = buf(d); for (const [m, t, g] of [[57, 0, 0.8], [64, 0.1, 0.65], [69, 0.2, 0.6]]) add(out, modes(0.7, midi(m), [[1, 0.8, 0.34], [3.93, 0.3, 0.12], [9.2, 0.12, 0.05]]), t, g); add(out, mul(bp(noise(0.1, r), 900, 1.4), ad(0.001, 0.07)), 0, 0.4); add(out, twinkle(r, 1.2, 12, 2400, 6400, 0.7), 0.16, 0.16); return out; },
  seedFound: (r) => { const d = 2.4, up = [62, 66, 69, 73, 76, 78, 81, 85, 88]; const harp = buf(d); up.forEach((m, i) => add(harp, mul(pluck(1.8, midi(m), r, { t60: 1.6, bright: 0.6 }), ad(0.002, 1.4)), i * 0.035, 0.35)); return mix(d, [[harp, 0, 1], [arp([86, 90, 93], 0.12, d, 1.4, 0.35), 0.32, 1], [mul(saws(d, midi(62), r, 5, 0.008), t => swell(0.6, 1.4)(t) * 0.18), 0, 1], [twinkle(r, d, 14, 3000, 7000, 1.4), 0.2, 0.12]]); },
  plant: (r) => { const d = 0.9; return mix(d, [[mul(lp(noise(d, r, 'brown'), 420), ad(0.004, 0.16)), 0, 1], [mul(lp(noise(d, r, 'brown'), 420), ad(0.004, 0.14)), 0.2, 0.8], [thump(d, 100, 50, 0.1), 0, 0.5], [bell(d, midi(81), 0.6), 0.3, 0.3]]); },
  restore: (r) => {
    const d = 4.2, out = buf(d), chord = [50, 57, 62, 66, 69, 74];
    for (const m of chord) add(out, mul(lp(saws(d, midi(m), r, 3, 0.007), pts([[0, 300], [1.6, 3200], [4.2, 900]], true)), swell(1.4, 2.6)), 0, 0.16);
    add(out, mul(formant(saws(d, midi(69), r, 4, 0.01, { vib: 0.01, vd: 0.5 }), [[800, 1], [1150, 0.5], [2900, 0.2]], 4), swell(1.6, 2.4)), 0, 0.35);
    add(out, arp([81, 86, 90, 93, 98], 0.09, d, 1.8, 0.28), 1.35);
    add(out, twinkle(r, d, 26, 2500, 7500, 2.6), 0.9, 0.12);
    add(out, thump(d, 70, 35, 0.8), 1.35, 0.5);
    return out;
  },
  rune: (r) => { const d = 1.6; return mix(d, [[mul(fm(d, 220, 1.4, t => 2.2 * Math.exp(-t * 2)), ad(0.004, 1.2)), 0, 0.6], [twinkle(r, d, 6, 2000, 5000, 0.8), 0.1, 0.15]]); },
  rest: (r) => { const d = 2.6, out = buf(d); [50, 57, 62, 66, 69, 74].forEach((m, i) => add(out, mul(pluck(2.4, midi(m), r, { t60: 2.2, bright: 0.45 }), ad(0.002, 2)), i * 0.06, 0.35)); return add(out, bell(d, midi(86), 1.4), 0.45, 0.2); },
  questStart: (r) => { const d = 1.6, out = buf(d); [[69, 0], [74, 0.16], [76, 0.32]].forEach(([m, at], i) => add(out, flute(i === 2 ? 1.1 : 0.3, midi(m), r), at, 0.5)); [50, 57, 62].forEach((m, i) => add(out, mul(pluck(1.4, midi(m), r, { t60: 1.2 }), ad(0.002, 1.1)), 0.32 + i * 0.03, 0.3)); return out; },
  questDone: (r) => {
    const d = 2.8, out = buf(d);
    for (const [m, at] of [[62, 0], [66, 0], [69, 0], [74, 0.18], [78, 0.18], [81, 0.18]]) add(out, mul(lp(saws(1.8, midi(m), r, 3, 0.006), pts([[0, 600], [0.15, 2600], [1.8, 1200]], true)), ahd(0.05, 0.5, 0.9)), at, 0.16);
    const up = [62, 66, 69, 74, 78, 81, 86]; up.forEach((m, i) => add(out, mul(pluck(1.6, midi(m), r, { t60: 1.3 }), ad(0.002, 1.2)), 0.02 + i * 0.03, 0.25));
    add(out, arp([86, 90, 93], 0.1, d, 1.5, 0.3), 0.35); add(out, twinkle(r, d, 12, 3000, 7000, 1.2), 0.3, 0.1);
    return out;
  },
  questStep: (r) => mix(1, [[bell(1, midi(81), 0.6), 0, 0.5], [bell(1, midi(86), 0.7), 0.09, 0.45]]),
  discover: (r) => { const d = 2.6, out = buf(d); for (const m of [57, 62, 66, 69]) add(out, mul(lp(saws(d, midi(m), r, 3, 0.008), 1600), swell(0.9, 1.6)), 0, 0.12); add(out, bell(d, midi(86), 1.6), 0.6, 0.3); add(out, bell(d, midi(81), 1.6), 0.9, 0.25); return out; },
  blip: (r, v) => { const d = 0.1, f = [300, 360, 420, 330, 390][v % 5] * (0.95 + r() * 0.1); const V = [[[700, 1], [1200, 0.5], [2600, 0.2]], [[400, 1], [2000, 0.6], [2800, 0.2]], [[500, 1], [900, 0.6], [2500, 0.2]]][v % 3]; return voice(d, glide(f, f * (r() < 0.5 ? 1.15 : 0.88), 0.08), r, V); },
  click: (r) => mix(0.08, [[modes(0.08, 1900 + r() * 300, [[1, 0.6, 0.025], [2.7, 0.3, 0.015]]), 0, 1], [mul(hp(noise(0.08, r), 3000), ad(0.0003, 0.006)), 0, 0.4]]),
  tab: (r) => { const d = 0.2; return mix(d, [[mul(bp(noise(d, r), 3200, 0.9), ahd(0.01, 0.02, 0.05)), 0, 0.7], [mul(bp(noise(d, r), 2200, 0.9), ad(0.004, 0.04)), 0.06, 0.4]]); },
  book: (r) => { const d = 0.5; return mix(d, [[whoosh(r, d, [[0, 700], [0.18, 2600], [0.4, 1200]], 0.8, ahd(0.08, 0.04, 0.2)), 0, 0.8], [mul(lp(noise(d, r, 'pink'), 300), ad(0.003, 0.06)), 0.2, 0.6]]); },
  buy: (r) => { const d = 0.6, c = (f, at) => [modes(0.5, f, [[1, 0.5, 0.25], [2.1, 0.3, 0.18], [3.3, 0.2, 0.1]]), at, 0.6]; return mix(d, [c(2600 + r() * 200, 0), c(3150 + r() * 200, 0.06), [bell(d, midi(88), 0.4), 0.1, 0.25]]); },
  nope: (r) => mix(0.25, [[thump(0.25, 190, 120, 0.1), 0, 0.8], [mul(lp(noise(0.25, r), 700), ad(0.002, 0.05)), 0, 0.4]]),
  splash: (r) => { const d = 0.9, out = mix(d, [[mul(bp(noise(d, r), pts([[0, 2400], [0.4, 900]], true), 0.8), ad(0.004, 0.3)), 0, 0.9], [mul(lp(noise(d, r, 'brown'), 400), ad(0.004, 0.2)), 0, 0.6]]); for (let i = 0; i < 9; i++) add(out, mul(osc(0.08, glide(400 + r() * 700, 900 + r() * 900, 0.06)), ad(0.002, 0.04)), 0.05 + r() * 0.5, 0.12); return out; },
  // the steed
  hoof: (r) => { const d = 0.16; return mix(d, [[modes(d, 520 + r() * 260, [[1, 0.5, 0.04], [1.8, 0.3, 0.03], [2.9, 0.2, 0.02]]), 0, 0.8], [mul(lp(noise(d, r, 'pink'), 260), ad(0.002, 0.05)), 0, 0.9]]); },
  snort: (r) => { const d = 0.55; return mix(d, [[mul(bp(noise(d, r), 850 + r() * 200, 1.6), t => ahd(0.02, 0.12, 0.22)(t) * (0.6 + 0.4 * Math.sin(TAU * 31 * t))), 0, 1], [mul(lp(noise(d, r, 'brown'), 300), ahd(0.02, 0.12, 0.2)), 0, 0.5]]); },
  whistle: (r) => { const d = 0.75, f = t => t < 0.18 ? 1500 + t * 2400 : t < 0.32 ? 1650 : 1650 + (t - 0.32) * 1400; return mix(d, [[mul(osc(d, f, 'sine', { vib: 0.01, vr: 7 }), t => t < 0.16 ? Math.min(1, t / 0.02) : t < 0.26 ? 0.35 : Math.min(1, (t - 0.26) / 0.02) * Math.exp(-(t - 0.3) * 5)), 0, 0.5], [mul(bp(noise(d, r), 1700, 2), ad(0.01, 0.35)), 0, 0.08]]); },
  sparkle: (r) => { const d = 1.4; return mix(d, [[twinkle(r, d, 16, 2500, 7500, 0.9), 0, 0.3], [mul(saws(d, midi(74), r, 3, 0.01), t => swell(0.5, 0.7)(t) * 0.12), 0, 1], [bell(d, midi(86), 0.9), 0.4, 0.25]]); },
  saddle: (r) => { const d = 0.35; return mix(d, [[mul(bp(crackle(d, r, 260, { len: 0.003 }), 900, 1.2), ahd(0.05, 0.1, 0.12)), 0, 0.9], [whoosh(r, d, [[0, 900], [0.15, 1800], [0.35, 700]], 1, ahd(0.06, 0.03, 0.12)), 0, 0.5]]); },
  bigSweep: (r) => { const d = 0.9; return mix(d, [[whoosh(r, d, [[0, 250], [0.25, 1300], [0.9, 300]], 0.9, ahd(0.2, 0.05, 0.4)), 0, 1], [bell(d, midi(81), 0.7, 2, 1), 0.18, 0.25], [thump(d, 80, 40, 0.3), 0.2, 0.3]]); },
  windUp: (r) => { const d = 0.6; return whoosh(r, d, [[0, 300], [0.55, 1800]], 2, swell(0.55, 0.06)); },
  // the guardian (and other big beasts)
  growl: (r) => { const d = 1.4; const x = mul(lp(saws(d, t => 62 + 8 * Math.sin(TAU * 0.7 * t), r, 4, 0.03), 700), t => swell(0.3, 1)(t) * (0.6 + 0.4 * Math.abs(Math.sin(TAU * 21 * t)))); return drive(mix(d, [[x, 0, 1], [mul(formant(noise(d, r, 'pink'), [[400, 1], [800, 0.5]], 3), swell(0.3, 0.9)), 0, 0.5]]), 2); },
  roar: (r) => {
    const d = 2.4, f = pts([[0, 95], [0.35, 150], [1.4, 120], [2.4, 70]], true);
    const body = mul(formant(saws(d, f, r, 5, 0.03, { vib: 0.04, vr: 9 }), [[520, 1], [950, 0.7], [2400, 0.3]], 3), swell(0.3, 1.8));
    return drive(mix(d, [[body, 0, 1], [mul(bp(noise(d, r), pts([[0, 600], [0.4, 1600], [2.4, 500]], true), 0.8), swell(0.3, 1.6)), 0, 0.5], [mul(lp(noise(d, r, 'brown'), 120), swell(0.4, 2)), 0, 0.8]]), 2.4);
  },
  stampede: (r) => { const d = 1.6; return mix(d, [[mul(lp(noise(d, r, 'brown'), 170), t => swell(0.3, 1.2)(t) * (0.55 + 0.45 * Math.max(0, Math.sin(TAU * 7.5 * t)))), 0, 1], [mul(lp(crackle(d, r, 120), 2000), swell(0.3, 1.1)), 0, 0.3]]); },
  crash: (r) => { const d = 2.0; return drive(mix(d, [[thump(d, 70, 26, 1.1), 0, 1], [mul(lp(noise(d, r), 1300), ad(0.002, 0.4)), 0, 0.9], [mul(lp(crackle(d, r, glide(600, 15, 1.5)), 3500), ad(0.02, 1.2)), 0.04, 0.5]]), 2); },
  thorns: (r) => { const d = 0.8; return mix(d, [[mul(bp(crackle(d, r, glide(900, 60, 0.5)), 2200, 0.8), ad(0.005, 0.45)), 0, 1], [whoosh(r, d, [[0, 500], [0.2, 2200], [0.8, 600]], 1.2, ad(0.02, 0.4)), 0, 0.5], [modes(d, 300, [[1, 0.4, 0.06], [2.3, 0.3, 0.04]]), 0.03, 0.4]]); },
  skid: (r) => { const d = 0.8; return mix(d, [[mul(bp(noise(d, r, 'pink'), 650, 0.9), ahd(0.04, 0.35, 0.3)), 0, 1], [mul(lp(crackle(d, r, 200), 1500), ahd(0.04, 0.35, 0.3)), 0, 0.4]]); },
  shatter: (r) => { const d = 1.6, out = mix(d, [[mul(hp(noise(d, r), 3000), ad(0.001, 0.12)), 0, 0.8]]); for (let i = 0; i < 14; i++) add(out, modes(1.2, 2600 + r() * 4500, [[1, 0.4, 0.3 + r() * 0.6], [2.32, 0.2, 0.2]]), r() * 0.25, 0.3); return out; },
  collapse: (r) => { const d = 2.2; return drive(mix(d, [[thump(d, 80, 30, 1.0), 0, 1], [mul(lp(noise(d, r, 'brown'), 300), ad(0.01, 0.8)), 0, 0.9], [mul(lp(saws(d, glide(110, 55, 1.5), r, 3, 0.02), 500), swell(0.2, 1.4)), 0.1, 0.4]]), 1.8); },
  choir: (r) => {
    const d = 4.4, out = buf(d);
    for (const m of [62, 66, 69, 74, 78]) add(out, mul(formant(saws(d, midi(m), r, 3, 0.008, { vib: 0.012, vd: 0.6 }), [[800, 1], [1150, 0.55], [2900, 0.25]], 5), swell(1.4, 2.8)), 0, 0.26);
    add(out, arp([86, 90, 93, 98], 0.14, d, 2, 0.25), 1.2); add(out, twinkle(r, d, 20, 2800, 7500, 3), 0.6, 0.1);
    return out;
  },
  // the Dark King, the Heart, the Gloom
  kingDrone: (r) => { const d = 4.5; return mix(d, [[mul(lp(saws(d, midi(38), r, 4, 0.012), pts([[0, 150], [2.5, 900], [4.5, 300]], true)), swell(2.2, 2)), 0, 0.6], [mul(lp(saws(d, midi(44), r, 4, 0.012), 700), swell(2.4, 2)), 0, 0.4], [mul(hp(noise(d, r), 2000), swell(2.3, 0.3, 3)), 0, 0.25]]); },
  heartTaken: (r) => { const d = 3; return mix(d, [[arp([86, 81, 77, 74, 69], 0.16, d, 1.6, 0.4), 0, 1], [thump(d, 60, 28, 1.2), 0.75, 0.8], [mul(lp(saws(d, midi(38), r, 3, 0.02), 400), swell(0.8, 1.8)), 0.6, 0.35]]); },
  gloomBurst: (r) => { const d = 3.4; return drive(mix(d, [[thump(d, 60, 22, 1.8), 0, 1], [mul(lp(noise(d, r), pts([[0, 4000], [2.5, 180]], true)), ad(0.004, 1.6)), 0, 0.9], [mul(lp(saws(d, midi(32), r, 4, 0.03), 300), ad(0.02, 2.5)), 0, 0.5]]), 2); },
  rift: (r) => { const d = 2.8; return mix(d, [[mul(bp(noise(d, r), pts([[0, 300], [1.4, 3200], [2.8, 900]], true), 6), swell(0.6, 2)), 0, 0.9], [mul(lp(crackle(d, r, 300), 3000), swell(0.6, 1.8)), 0, 0.35], [mul(lp(saws(d, midi(37), r, 3, 0.02), 260), swell(0.8, 2)), 0, 0.5]]); },
  timeslip: (r) => { const d = 1.4; return mix(d, [[mul(osc(d, glide(520, 70, 1.0)), swell(0.15, 1)), 0, 0.5], [mul(bp(noise(d, r), glide(3000, 400, 1), 3), swell(0.2, 0.8)), 0, 0.4], [modes(0.2, 1300, [[1, 0.5, 0.04], [2.6, 0.3, 0.02]]), 0.3, 0.5], [modes(0.2, 1000, [[1, 0.5, 0.04], [2.6, 0.3, 0.02]]), 0.75, 0.5]]); },
  bladeWake: (r) => { const d = 2.2, out = buf(d); [74, 78, 81, 86, 90, 93].forEach((m, i) => add(out, bell(1.6, midi(m), 1.2), i * 0.07, 0.3)); add(out, mul(saws(d, midi(62), r, 4, 0.01), t => swell(0.8, 1.2)(t) * 0.15), 0, 1); add(out, twinkle(r, d, 16, 3000, 7500, 1.4), 0.1, 0.12); return out; },
  anvil: (r) => mix(1.6, [[modes(1.6, 520 + r() * 40, [[1, 0.5, 1.2], [2.76, 0.4, 0.8], [5.4, 0.3, 0.5], [8.9, 0.2, 0.3]]), 0, 0.8], [mul(hp(noise(0.2, r), 2500), ad(0.0005, 0.02)), 0, 0.5]]),
  chitter: (r) => { const d = 0.4; return mix(d, [[mul(bp(noise(d, r), glide(2200 + r() * 600, 1400, 0.3), 5), t => ad(0.01, 0.25)(t) * (0.4 + 0.6 * Math.abs(Math.sin(TAU * 26 * t)))), 0, 1], [mul(osc(d, glide(900, 600, 0.3), 'saw'), ad(0.01, 0.15)), 0, 0.08]]); },
  snarl: (r) => drive(mix(0.5, [[mul(formant(saws(0.5, glide(170, 120, 0.4), r, 3, 0.04), [[600, 1], [1200, 0.6]], 3), ahd(0.02, 0.1, 0.25)), 0, 1], [mul(bp(noise(0.5, r), 1500, 1), ad(0.01, 0.2)), 0, 0.3]]), 2.2),
  stun: (r) => { const d = 0.9, out = buf(d); for (let i = 0; i < 3; i++) add(out, mul(osc(0.25, glide(2700 - i * 200, 2100 - i * 200, 0.2)), ahr(0.01, 0.05, 0.12)), i * 0.22, 0.3); return out; },
  wake: (r) => mix(2, [[mul(saws(2, midi(69), r, 3, 0.01), t => swell(0.7, 1.1)(t) * 0.15), 0, 1], [bell(2, midi(81), 1.2), 0.5, 0.35], [bell(2, midi(86), 1.2), 0.7, 0.3]]),
  travel: (r) => { const d = 1.2; return mix(d, [[whoosh(r, d, [[0, 400], [0.6, 3500]], 1.1, swell(0.6, 0.4)), 0, 0.7], [arp([74, 78, 81, 86, 90], 0.08, d, 0.8, 0.28), 0.2, 1], [twinkle(r, d, 12, 2500, 7000, 0.8), 0.2, 0.15]]); },
  arrive: (r) => { const d = 1.3; return mix(d, [[arp([90, 86, 81, 78], 0.06, d, 0.9, 0.25), 0, 1], [thump(d, 90, 45, 0.2), 0.05, 0.4], [twinkle(r, d, 10, 2500, 6500, 0.6), 0, 0.15]]); },
  // the Green Door waking up: stone humming, then a ring of bright notes going up
  portalWake: (r) => { const d = 3.4, out = buf(d); add(out, mul(lp(saws(d, midi(38), r, 3, 0.01), 500), swell(1.2, 2)), 0, 0.3); add(out, arp([62, 66, 69, 74, 78, 81, 86], 0.16, d, 1.4, 0.3), 0.5, 1); add(out, twinkle(r, d, 24, 2500, 8000, 2.2), 0.7, 0.18); add(out, whoosh(r, d, [[0, 300], [1.6, 2600], [3.4, 900]], 0.9, swell(1.8, 1.2)), 0, 0.35); return out; },
  // stepping through: the world pulled in, a deep swell and a long rising rush with bells
  timeRush: (r) => { const d = 3.4; return mix(d, [[whoosh(r, d, [[0, 160], [1.4, 900], [2.7, 4400], [3.4, 1500]], 0.9, swell(2.3, 0.9)), 0, 0.9], [thump(d, 70, 26, 1.8), 0, 0.5], [arp([62, 66, 69, 74, 78, 81, 86, 90, 93], 0.2, d, 1.6, 0.22), 0.5, 1], [twinkle(r, d, 30, 2500, 9000, 2.8), 0.4, 0.2]]); },
  // out of the tunnel: a burst of light and a bright chord blooming
  timeArrive: (r) => { const d = 3.2, out = buf(d); add(out, whoosh(r, d, [[0, 5200], [0.6, 600]], 1, ad(0.01, 0.7)), 0, 0.6); for (const m of [50, 62, 69, 74, 78, 81]) add(out, mul(lp(saws(d, midi(m), r, 3, 0.008), 2200), swell(0.15, 2.6)), 0, 0.085); add(out, bell(d, midi(90), 2.2), 0.1, 0.3); add(out, bell(d, midi(86), 2.2), 0.4, 0.25); add(out, bell(d, midi(93), 2.2), 0.7, 0.2); add(out, twinkle(r, d, 18, 3000, 8000, 1.8), 0.05, 0.2); return out; },
  victory: (r) => { const d = 1.8, out = buf(d); [62, 66, 69, 74, 78].forEach((m, i) => add(out, mul(pluck(1.5, midi(m), r, { t60: 1.3 }), ad(0.002, 1.2)), i * 0.05, 0.35)); add(out, bell(d, midi(86), 1.2), 0.3, 0.3); return out; },
  pop: (r) => mix(0.12, [[mul(osc(0.12, glide(700, 220, 0.05)), ad(0.001, 0.05)), 0, 0.8], [mul(hp(noise(0.12, r), 2000), ad(0.0005, 0.01)), 0, 0.3]]),
  whoosh: (r) => whoosh(r, 0.4, [[0, 500], [0.15, 2000], [0.4, 600]], 1.2),
  // ---------- the Sky Isles ----------
  // a Stormling gathers its charge: a buzz and a crackle that rise
  zap: (r) => { const d = 0.9, env = swell(0.7, 0.15); return mix(d, [[mul(bp(crackle(d, r, glide(150, 1400, 0.75), { len: 0.0015 }), 3400, 0.7), env), 0, 0.8], [mul(lp(saws(d, glide(90, 260, 0.75), r, 3, 0.04, { type: 'square' }), 1800), t => env(t) * (0.55 + 0.45 * Math.sin(TAU * 37 * t))), 0, 0.35]]); },
  // lightning: a sharp crack, then thunder rolling away
  bolt: (r) => { const d = 2.2; return drive(mix(d, [[mul(hp(noise(d, r), 1800), ad(0.0005, 0.06)), 0, 1], [mul(bp(crackle(d, r, 2600, { len: 0.001 }), 4200, 0.8), ad(0.001, 0.12)), 0, 0.8], [mul(lp(noise(d, r, 'brown'), pts([[0, 900], [1.8, 160]], true)), t => ad(0.01, 1.4)(t) * (0.7 + 0.3 * Math.sin(TAU * 3.1 * t))), 0.03, 1], [thump(d, 75, 30, 0.7), 0.02, 0.7]]), 1.5); },
  // a Gale Harrier's cry as it dives
  screech: (r) => { const d = 0.75, f = 1500 + r() * 300; return mix(d, [[formant(mul(osc(d, t => f * (1.15 - 0.35 * t) * (1 + 0.04 * Math.sin(TAU * 26 * t)), 'saw'), ahr(0.02, 0.3, 0.35)), [[2400, 1], [3600, 0.6], [5200, 0.3]], 4), 0, 0.9], [mul(hp(noise(d, r), 4000), ahr(0.02, 0.2, 0.3)), 0, 0.15]]); },
  // a Shardling curls up: glass settling
  curl: (r) => { const d = 0.6, out = buf(d); for (let i = 0; i < 6; i++) add(out, modes(0.4, 1800 + r() * 2200, [[1, 0.5, 0.12], [2.3, 0.3, 0.08]]), i * 0.035 + r() * 0.02, 0.25); add(out, mul(bp(noise(d, r), 2600, 1), ad(0.004, 0.2)), 0, 0.3); return out; },
  // ...and rolls: a grinding, ringing rumble
  roll: (r) => { const d = 1.1, env = ahd(0.05, 0.6, 0.3); return mix(d, [[mul(lp(noise(d, r, 'brown'), 500), env), 0, 1], [mul(bp(crackle(d, r, 180, { len: 0.004 }), 2400, 1.2), env), 0, 0.6], [mul(osc(d, 3100), t => env(t) * (0.5 + 0.5 * Math.sin(TAU * 9 * t))), 0, 0.06]]); },
  // a blade bounces off a curled Shardling
  clang: (r) => mix(0.9, [[modes(0.9, 1240 + r() * 120, [[1, 0.5, 0.6], [2.32, 0.4, 0.45], [4.25, 0.3, 0.3], [6.8, 0.2, 0.2]]), 0, 0.9], [mul(hp(noise(0.9, r), 3500), ad(0.0005, 0.03)), 0, 0.5]]),
  // a creature knocked off an island: a cry that falls away
  fallAway: (r) => { const d = 1.6; return mix(d, [[mul(formant(osc(d, glide(520, 120, 1.4), 'saw'), [[700, 1], [1200, 0.5]], 4), t => ahr(0.02, 0.5, 0.9)(t) * Math.max(0, 1 - t / 1.6)), 0, 0.5], [whoosh(r, d, [[0, 1800], [1.6, 400]], 1.2, ahd(0.05, 0.4, 0.9)), 0, 0.6]]); },
  // a long gust of wind
  gust: (r) => { const d = 2.6; return mix(d, [[whoosh(r, d, [[0, 300], [0.9, 1400], [2.6, 380]], 0.9, swell(0.9, 1.3)), 0, 1], [mul(lp(noise(d, r, 'pink'), 280), swell(0.9, 1.4)), 0, 0.7]]); },
  // one string of a Windharp (played higher or lower for each string)
  harpPluck: (r) => mul(add(pluck(2.6, midi(74), r, { t60: 2.2, bright: 0.65, tone: 0.65 }), mul(osc(2.6, midi(86)), ad(0.002, 0.8)), 0, 0.12), 1),
  // the crystal rises into the harp: a hum that grows, glass that sings
  ariaStart: (r) => { const d = 2.4, env = swell(2.1, 0.4, 1.6); return mix(d, [[mul(add(osc(d, midi(69)), osc(d, midi(76)), 0, 0.6), t => env(t) * (0.8 + 0.2 * Math.sin(TAU * 5.5 * t))), 0, 0.4], [mul(twinkle(r, d, 18, 3000, 7000, 2.1), env), 0, 0.25], [whoosh(r, d, [[0, 500], [2.2, 2600]], 1.6, env), 0, 0.3]]); },
  // ...and clicks into place
  ariaSet: (r) => { const d = 2.2; return mix(d, [[modes(d, 1320, [[1, 0.6, 1.4], [2.01, 0.35, 1.1], [3.02, 0.2, 0.7], [4.4, 0.15, 0.4]]), 0, 0.6], [arp([81, 88, 93], 0.05, d, 1.4, 0.35), 0, 1], [thump(d, 140, 60, 0.15), 0, 0.5], [twinkle(r, d, 16, 3200, 8000, 0.4), 0, 0.2]]); },
  // a Windharp sings again: the wind runs up and down its strings, and the isles sing with it
  harpSing: (r) => {
    const d = 5, out = buf(d), up = [62, 66, 69, 73, 74, 78, 81, 85, 86, 90, 93];
    up.forEach((m, i) => add(out, pluck(3, midi(m), r, { t60: 2.6, bright: 0.6, tone: 0.65 }), 0.1 + i * 0.07, 0.3));
    up.slice().reverse().forEach((m, i) => add(out, pluck(2.4, midi(m - 12), r, { t60: 2, bright: 0.55 }), 1.0 + i * 0.06, 0.2));
    for (const m of [62, 69, 74, 78]) add(out, mul(formant(saws(d, midi(m), r, 3, 0.008, { vib: 0.012, vd: 0.6 }), [[800, 1], [1150, 0.55], [2900, 0.25]], 5), swell(1.8, 2.8)), 0.4, 0.18);
    add(out, whoosh(r, d, [[0, 400], [1.5, 1500], [5, 500]], 0.8, swell(1.6, 3)), 0, 0.35);
    add(out, twinkle(r, d, 24, 2800, 7800, 3.5), 0.5, 0.1);
    return out;
  },
  // all five harps at once: the Song of the Isles
  songOfIsles: (r) => {
    const d = 7, out = buf(d), melody = [[74, 0], [78, 0.5], [81, 1.0], [86, 1.6], [85, 2.4], [81, 2.9], [83, 3.4], [86, 4.2]];
    for (const [m, at] of melody) { add(out, pluck(2.6, midi(m), r, { t60: 2.4, bright: 0.62 }), at, 0.35); add(out, bell(2.4, midi(m + 12), 1.6), at, 0.08); }
    for (const [chord, at] of [[[50, 62, 66, 69], 0], [[47, 59, 62, 66], 1.6], [[43, 55, 62, 67], 3.2], [[45, 57, 61, 64, 69], 4.6]]) for (const m of chord) add(out, mul(formant(saws(2.8, midi(m), r, 3, 0.008, { vib: 0.01, vd: 0.5 }), [[800, 1], [1150, 0.5], [2900, 0.2]], 4), swell(0.7, 1.9)), at, 0.12);
    add(out, twinkle(r, d, 30, 2800, 8000, 6), 0.3, 0.1);
    return out;
  },
  // ---------- instruments for the music (cooked at one note; the player shifts the pitch) ----------
  i_harp: (r, v) => { const m = [50, 62, 74][v]; return mul(add(pluck(3, midi(m), r, { t60: 2.6 - v * 0.5, bright: 0.55, tone: 0.6 }), mul(osc(3, midi(m) * 2), ad(0.002, 0.5)), 0, 0.05), ad(0.003, 2.6 - v * 0.5)); },
  i_lute: (r, v) => { const m = [50, 62, 74][v], f = midi(m); return mul(add(pluck(1.6, f, r, { t60: 1.1, bright: 0.75, tone: 0.9 }), pluck(1.6, f * 1.003, r, { t60: 1.1, bright: 0.75, tone: 0.9 }), 0, 0.7), ad(0.002, 1.1)); },
  i_bass: (r, v) => { const m = [38, 50][v], f = midi(m); return lp(mul(add(pluck(1.8, f, r, { t60: 1.2, bright: 0.3, tone: 0.5 }), osc(1.8, f), 0, 0.35), ad(0.006, 1.3)), 900); },
  i_flute: (r, v) => flute(1.6, midi([62, 74, 86][v]), r),
  i_pad: (r, v) => { const m = [50, 62][v]; return mul(lp(saws(4.5, midi(m), r, 5, 0.009, { vib: 0.004 }), 1500), ahr(0.9, 2.4, 1.2)); },
  i_choir: (r, v) => { const m = [57, 69][v]; return mul(formant(saws(4.5, midi(m), r, 4, 0.009, { vib: 0.014, vd: 0.8 }), [[750, 1], [1150, 0.55], [2850, 0.22]], 5), ahr(1.0, 2.2, 1.2)); },
  i_bell: (r, v) => { const m = [74, 86][v]; return mix(2.2, [[mul(osc(2.2, midi(m)), ad(0.002, 1.8)), 0, 0.7], [mul(osc(2.2, midi(m) * 4), ad(0.002, 0.4)), 0, 0.15], [mul(fm(2.2, midi(m), 3.5, t => 1.2 * Math.exp(-t * 6)), ad(0.002, 1.2)), 0, 0.3]]); },
  i_strings: (r, v) => { const m = [38, 50][v]; return mul(lp(saws(0.45, midi(m), r, 3, 0.008), pts([[0, 2400], [0.3, 900]], true)), ahd(0.008, 0.1, 0.18)); },
  i_brass: (r, v) => { const m = [50, 62][v]; return mul(lp(saws(1.4, midi(m), r, 3, 0.006), pts([[0, 500], [0.12, 2600], [1.4, 900]], true)), ahd(0.04, 0.35, 0.6)); },
  i_kick: (r) => mix(0.6, [[thump(0.6, 120, 48, 0.32), 0, 1], [mul(lp(noise(0.6, r, 'pink'), 500), ad(0.002, 0.05)), 0, 0.4]]),
  i_frame: (r) => mix(0.5, [[thump(0.5, 190, 140, 0.22), 0, 0.8], [mul(bp(noise(0.5, r, 'pink'), 900, 1), ad(0.002, 0.08)), 0, 0.5]]),
  i_taiko: (r) => drive(mix(1.2, [[thump(1.2, 90, 42, 0.6), 0, 1], [mul(lp(noise(1.2, r), 900), ad(0.002, 0.12)), 0, 0.6]]), 1.6),
  i_shaker: (r) => mul(hp(noise(0.12, r), 5200), ahd(0.012, 0.012, 0.04)),
  i_rim: (r) => mix(0.1, [[modes(0.1, 1700, [[1, 0.5, 0.03], [2.5, 0.3, 0.02]]), 0, 1], [mul(hp(noise(0.1, r), 3000), ad(0.0005, 0.008)), 0, 0.4]]),
  i_cymbal: (r) => mul(hp(noise(2.2, r), 5500), swell(1.6, 0.4, 3)),
  // ---------- Neon City's synths and drum machine ----------
  // a bright pluck for the arpeggios: two detuned saws through a filter that closes fast
  i_arp: (r, v) => { const m = [62, 74][v]; return mul(lp(saws(0.7, midi(m), r, 2, 0.007), pts([[0, 4200], [0.08, 1600], [0.5, 500]], true), 1.4), ad(0.002, 0.45)); },
  // a soft lead with a slow vibrato (the night tunes)
  i_lead: (r, v) => { const m = [62, 74, 86][v], f = midi(m); return mul(lp(add(osc(2.2, f, 'square', { vib: 0.008, vr: 5, vd: 0.35 }), osc(2.2, f * 1.004, 'saw', { vib: 0.008, vr: 5, vd: 0.35 }), 0, 0.6), 2600, 0.9), ahr(0.025, 1.7, 0.4)); },
  // a round synth bass
  i_sub: (r, v) => { const m = [38, 50][v], f = midi(m); return mul(add(lp(saws(1.0, f, r, 2, 0.004), pts([[0, 1400], [0.2, 420]], true), 1.2), osc(1.0, f), 0, 0.6), ad(0.004, 0.6)); },
  i_hat: (r) => mul(hp(noise(0.09, r), 7400), ad(0.0008, 0.045)),
  i_clap: (r) => { const out = buf(0.4); for (const at of [0, 0.011, 0.023]) add(out, mul(bp(noise(0.06, r), 1500, 1.1), ad(0.0005, 0.018)), at, 0.8); add(out, mul(bp(noise(0.4, r), 1300, 0.9), ad(0.002, 0.16)), 0.03, 0.5); return out; },
  i_dkick: (r) => mix(0.5, [[thump(0.5, 150, 44, 0.28), 0, 1], [mul(hp(noise(0.5, r), 2400), ad(0.0005, 0.006)), 0, 0.35]]),
  // a flying car going by overhead
  carPass: (r) => { const d = 2.2, sw = pts([[0, 380], [1.0, 1500], [2.2, 300]], true); return mix(d, [[mul(bp(noise(d, r, 'pink'), sw, 1.6), ahr(0.9, 0.15, 1.1)), 0, 1], [mul(lp(osc(d, pts([[0, 210], [1.0, 236], [2.2, 180]], true), 'saw'), 700), ahr(0.9, 0.15, 1.1)), 0, 0.22]]); },
  // the city's hum: far traffic, the deep thrum of the towers, the hiss of the air lanes
  amb_city: (r) => { const d = 9.5, g = t => 0.6 + 0.25 * Math.sin(TAU * 0.13 * t) + 0.15 * Math.sin(TAU * 0.31 * t + 2);
    return loopify(norm(mix(d, [[mul(lp(noise(d, r, 'pink'), t => 300 + 160 * g(t)), g), 0, 1], [mul(bp(noise(d, r, 'pink'), 1100, 1.4), t => 0.3 + 0.2 * g(t)), 0, 0.3], [mul(osc(d, 55, 'sine'), t => 0.5 + 0.2 * Math.sin(TAU * 0.07 * t)), 0, 0.12], [mul(osc(d, 110.4, 'sine'), 0.4), 0, 0.04]]), 0.7), 1.5); },
  // ---------- the sounds of the land (loops) and birds ----------
  amb_wind: (r) => { const d = 9.5, n = noise(d, r, 'pink'), g = t => 0.55 + 0.25 * Math.sin(TAU * 0.11 * t) + 0.2 * Math.sin(TAU * 0.27 * t + 1); return loopify(norm(add(mul(lp(n, t => 420 + 260 * g(t)), g), mul(bp(noise(d, r, 'pink'), t => 900 + 500 * g(t), 2), g), 0, 0.25), 0.7), 1.5); },
  // leaves: no hiss, but many tiny leaf ticks (more of them in a gust) over a soft breath of air
  amb_leaves: (r) => {
    const d = 9, gust = t => Math.pow(0.5 + 0.5 * Math.sin(TAU * 0.19 * t) * Math.sin(TAU * 0.07 * t + 2), 2);
    const ticks = bp(crackle(d, r, t => 40 + 700 * gust(t), { len: 0.005 }), t => 1700 + 900 * gust(t), 0.8);
    const air = mul(lp(noise(d, r, 'pink'), t => 500 + 700 * gust(t)), t => 0.12 + 0.88 * gust(t));
    return loopify(norm(add(lp(ticks, 5200), air, 0, 0.9), 0.6), 1.5);
  },
  amb_water: (r) => { const d = 7.5, out = mul(lp(noise(d, r, 'brown'), 900), 0.9); for (let i = 0; i < 160; i++) add(out, mul(osc(0.07, glide(300 + r() * 900, 700 + r() * 1400, 0.05)), ad(0.003, 0.035)), r() * (d - 0.1), 0.05 + r() * 0.06); add(out, mul(bp(noise(d, r), 2400, 0.8), 0.18)); return loopify(norm(out, 0.65), 1.5); },
  amb_fall: (r) => { const d = 7.5; return loopify(norm(add(lp(noise(d, r, 'brown'), 500), mul(bp(noise(d, r, 'pink'), 1500, 0.6), 0.5)), 0.7), 1.5); },
  amb_crickets: (r) => {
    const d = 6.5, out = buf(d);
    for (const [f, rate, ph] of [[4300, 0.62, 0], [4750, 0.81, 0.3], [3900, 1.07, 0.55]]) for (let t = ph; t < d - 0.3; t += rate * (0.9 + r() * 0.2)) for (let k = 0; k < 3; k++) add(out, mul(osc(0.04, f * 0.86), ahr(0.006, 0.01, 0.014)), t + k * 0.05, 0.2);
    return loopify(lp(out, 4200), 0.6);
  },
  amb_gloom: (r) => { const d = 9.5; return loopify(norm(mix(d, [[mul(lp(saws(d, midi(26), r, 4, 0.02), 220), t => 0.7 + 0.3 * Math.sin(TAU * 0.13 * t)), 0, 1], [mul(lp(saws(d, midi(32), r, 3, 0.015), 260), 0.6), 0, 0.6], [mul(bp(noise(d, r), 1400, 3), t => 0.3 + 0.7 * Math.pow(Math.sin(TAU * 0.09 * t), 6)), 0, 0.35]]), 0.7), 1.5); },
  bird: (r, v) => {
    const d = 1.2, out = buf(d), base = [3100, 2400, 3600, 2800][v % 4];
    if (v % 4 === 0) for (let i = 0; i < 3 + (r() * 3 | 0); i++) add(out, mul(osc(0.12, glide(base * (1.1 + r() * 0.1), base * 0.8, 0.1)), ahr(0.005, 0.03, 0.05)), i * 0.13, 0.4);
    else if (v % 4 === 1) { add(out, mul(osc(0.3, t => base + 600 * Math.sin(TAU * 18 * t)), ahr(0.02, 0.15, 0.1)), 0, 0.35); add(out, mul(osc(0.25, glide(base * 1.3, base * 0.9, 0.2)), ahr(0.01, 0.1, 0.1)), 0.38, 0.35); }
    else if (v % 4 === 2) for (let i = 0; i < 6; i++) add(out, mul(osc(0.06, base * (1 + (i % 2) * 0.12)), ahr(0.003, 0.02, 0.02)), i * 0.07, 0.3);
    else { add(out, mul(osc(0.35, glide(base * 0.7, base * 1.2, 0.3)), ahr(0.03, 0.2, 0.1)), 0, 0.3); add(out, mul(osc(0.35, glide(base * 1.2, base * 0.75, 0.3)), ahr(0.03, 0.2, 0.1)), 0.45, 0.3); }
    return out;
  },
  owl: (r) => { const d = 1.4, out = buf(d); for (const [at, len] of [[0, 0.28], [0.45, 0.5]]) add(out, mul(lp(osc(len + 0.1, t => 380 - t * 60, 'tri'), 900), ahr(0.06, len * 0.5, len * 0.4)), at, 0.35); return out; }
};
// ---------- Neon City's machines and relays ----------
const crush = (x, q) => { for (let i = 0; i < x.length; i++) x[i] = Math.round(x[i] * q) / q; return x; };
Object.assign(S, {
  // a targeting lock: two quick beeps, then a tone that climbs
  lockOn: (r) => { const d = 0.8, out = buf(d); [0, 0.1].forEach((at, i) => add(out, mul(osc(0.07, 1700 + i * 450, 'square'), ahr(0.003, 0.045, 0.02)), at, 0.24)); add(out, mul(osc(0.52, glide(2100, 3000, 0.45), 'square'), ahr(0.01, 0.42, 0.06)), 0.22, 0.16); return lp(out, 6000); },
  // the beam sweeping the street: a falling buzz with a shimmer and a hiss
  laser: (r) => { const d = 0.85; return mix(d, [[mul(lp(saws(d, glide(1500, 230, 0.6), r, 3, 0.02), 4200), ahr(0.004, 0.45, 0.28)), 0, 0.55], [mul(osc(d, t => 950 + 520 * Math.sin(TAU * 40 * t)), ahr(0.004, 0.4, 0.3)), 0, 0.32], [mul(hp(noise(d, r), 4200), ahr(0.003, 0.5, 0.2)), 0, 0.16]]); },
  // a robot dog's growl: a low square buzz that stutters, with a servo whining over it
  mgrowl: (r) => { const d = 0.75; return drive(mix(d, [[mul(lp(saws(d, glide(88, 60, 0.6), r, 3, 0.03, { type: 'square' }), 900), t => ahd(0.03, 0.3, 0.3)(t) * (0.5 + 0.5 * Math.abs(Math.sin(TAU * 27 * t)))), 0, 1], [mul(osc(d, glide(620, 940, 0.6), 'saw'), ahd(0.05, 0.25, 0.25)), 0, 0.1]]), 2); },
  // a Holo-Wisp skipping through space: a crushed chirp
  blink: (r) => { const d = 0.35, c = crush(mul(osc(d, glide(380, 2500, 0.12), 'square'), ahr(0.002, 0.08, 0.15)), 5); return mix(d, [[lp(c, 5200), 0, 0.5], [mul(hp(noise(d, r), 6000), ad(0.001, 0.05)), 0, 0.2]]); },
  // its burst: noise held in ever longer steps, so it breaks into blocks of sound, over a thump
  pixelBurst: (r) => { const d = 0.9, n = noise(d, r), out = buf(d); let hold = 0, k = 0; for (let i = 0; i < out.length; i++) { const t = i / SR; if (k-- <= 0) { hold = n[i]; k = Math.round(3 + t * 70); } out[i] = hold * Math.exp(-t * 5.5); } return mix(d, [[lp(out, 7000), 0, 0.7], [thump(d, 160, 48, 0.3), 0, 0.6], [mul(osc(d, glide(1300, 140, 0.5), 'square'), ad(0.002, 0.3)), 0, 0.12]]); },
  // a stutter of little digital blips
  glitch: (r) => { const d = 0.5, out = buf(d); for (let i = 0; i < 7; i++) add(out, mul(osc(0.05, 220 + r() * 3200, 'square'), ahr(0.001, 0.018 + r() * 0.02, 0.005)), i * 0.05 + r() * 0.03, 0.28); return lp(out, 6500); },
  // a servo straining (the Sentinel raising its fists, a hound coiling to pounce)
  servo: (r) => { const d = 0.9, P = pts([[0, 300], [0.35, 900], [0.6, 820], [0.9, 520]], true), env = ahr(0.03, 0.6, 0.25); return mix(d, [[mul(osc(d, P, 'saw'), env), 0, 0.22], [mul(bp(noise(d, r), pts([[0, 900], [0.4, 2600], [0.9, 1200]], true), 4), env), 0, 0.5], [mul(osc(d, 55, 'square'), ahr(0.05, 0.5, 0.3)), 0, 0.1]]); },
  // a machine powering down: a whine falling away, sparks, and the clank of it hitting the street
  robotDown: (r) => { const d = 1.6; return mix(d, [[mul(osc(1.3, glide(1300, 70, 1.1, 0.6), 'saw'), ahr(0.01, 0.8, 0.4)), 0, 0.2], [mul(bp(crackle(1.2, r, t => Math.max(10, 220 - t * 160), { len: 0.002 }), 3000, 0.8), ad(0.01, 0.8)), 0, 0.5], [modes(1.0, 420 + r() * 60, [[1, 0.6, 0.5], [2.6, 0.35, 0.3], [5.1, 0.2, 0.2]]), 0.55, 0.6], [thump(0.6, 110, 45, 0.3), 0.55, 0.7]]); },
  // a blade striking metal
  clank: (r) => mix(0.5, [[modes(0.5, 700 + r() * 300, [[1, 0.5, 0.25], [2.76, 0.35, 0.18], [5.4, 0.2, 0.1]]), 0, 0.8], [mul(hp(noise(0.5, r), 2500), ad(0.0005, 0.02)), 0, 0.6], [thump(0.3, 180, 90, 0.08), 0, 0.5]]),
  // a machine has seen Sprig: a two-tone alarm
  alert: (r) => { const d = 0.45, out = buf(d); [[0, 1500], [0.13, 2000]].forEach(([at, f]) => add(out, mul(osc(0.12, f, 'square'), ahr(0.004, 0.08, 0.03)), at, 0.2)); return lp(out, 5000); },
  // a Viridian Cell held up: a hum that rises, sparkles round it
  cellStart: (r) => { const d = 1.6; return mix(d, [[mul(saws(d, midi(57), r, 3, 0.01), t => swell(1.2, 0.5)(t) * 0.25), 0, 1], [twinkle(r, d, 8, 3000, 7000, 0.7), 0.3, 0.25], [mul(osc(d, glide(220, 440, 1.4)), swell(1.2, 0.4)), 0, 0.3]]); },
  // the cell clicks into the socket and the charge runs up
  cellSet: (r) => { const d = 1.4; return mix(d, [[modes(0.4, 2200, [[1, 0.5, 0.08], [2.4, 0.3, 0.05]]), 0, 0.6], [thump(0.4, 220, 90, 0.1), 0, 0.6], [mul(osc(1.2, glide(200, 1600, 0.9), 'saw'), swell(0.9, 0.25)), 0.05, 0.1], [mul(bp(noise(1.2, r), glide(600, 4000, 0.9), 2), swell(0.9, 0.25)), 0.05, 0.3]]); },
  // a ring of the relay lighting: a bright synth note
  relayRing: (r) => { const d = 1.2; return mix(d, [[mul(lp(saws(d, midi(69), r, 3, 0.008), pts([[0, 6000], [0.15, 2400], [1.2, 900]], true)), ad(0.004, 0.9)), 0, 0.6], [bell(d, midi(81), 0.8), 0, 0.25], [mul(hp(noise(0.2, r), 5000), ad(0.001, 0.04)), 0, 0.2]]); },
  // the relay wakes: a rush of air up into a boom and a wide bright chord
  relayOn: (r) => { const d = 4.2, ch = [45, 52, 57, 61, 64].map(m => [mul(saws(3, midi(m), r, 4, 0.012), ahr(0.02, 1.2, 1.6)), 1.15, 0.16]); return mix(d, [[whoosh(r, 1.4, [[0, 200], [1.2, 3000], [1.4, 1800]], 1.2, swell(1.2, 0.3)), 0, 0.6], [thump(2, 70, 32, 1.2), 1.15, 1], ...ch, [arp([69, 73, 76, 81, 85, 88], 0.07, 2.8, 1.4, 0.35), 1.2, 0.8], [twinkle(r, 2.6, 18, 2500, 8000, 1.2), 1.2, 0.3]]); },
  // all eight lit: three chords climbing and a shower of bells
  cityLit: (r) => { const d = 6.5, out = buf(d); [[45, 52, 57, 61, 64], [50, 57, 62, 66, 69], [52, 59, 64, 68, 71]].forEach((c, k) => c.forEach(m => add(out, mul(saws(2.6, midi(m), r, 3, 0.01), ahr(0.08, 1.4, 1.0)), k * 1.9, 0.11))); add(out, arp([81, 85, 88, 93, 97], 0.09, 3, 1.6, 0.35), 3.8, 0.8); add(out, thump(2, 60, 30, 1.4), 0, 0.8); return lp(out, 7000); }
});
// Byte: a few quick chirps that slide up or down, like a small robot talking to itself
Object.assign(S, {
  byteChirp: (r) => { const d = 1.0, out = buf(d); let at = 0; const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const L = 0.05 + r() * 0.08, f0 = 900 + r() * 1500, f1 = f0 * (0.6 + r() * 1.3); add(out, mul(osc(L + 0.05, glide(f0, f1, L), 'sine', { vib: 0.02, vr: 34, vd: 0 }), ahr(0.004, L, 0.035)), at, 0.5); add(out, mul(osc(L + 0.05, glide(f0 * 2, f1 * 2, L), 'square'), ahr(0.004, L * 0.6, 0.02)), at, 0.04); at += L + 0.025 + r() * 0.05; } return lp(out, 7000); },
  // its scanner: a soft ping sweeping up, echoing away
  byteScan: (r) => { const d = 1.3, out = buf(d), ping = mul(osc(0.5, glide(700, 1900, 0.25), 'sine'), ahr(0.01, 0.12, 0.3)); add(out, ping, 0, 0.5); add(out, ping, 0.22, 0.2); add(out, ping, 0.44, 0.08); add(out, mul(osc(0.3, 3800, 'sine'), ad(0.002, 0.08)), 0, 0.06); return out; },
  // an old stone remembering: a warm chord swelling up, a shimmer, one clear bell
  memory: (r) => { const d = 3.4; return mix(d, [...[60, 64, 67, 71].map(m => [mul(osc(d, midi(m), 'sine', { vib: 0.004, vr: 4.5, vd: 0.3 }), swell(1.1, 1.6)), 0, 0.16]), [twinkle(r, 2.2, 10, 2500, 6000, 0.6), 0.6, 0.22], [bell(2, midi(84), 1.2), 1.05, 0.2], [mul(lp(noise(d, r, 'pink'), 900), swell(1.0, 1.0)), 0, 0.12]]); }
});
// AEGIS, the guardian machine: hydraulics, hard light, a lance of light, an eye that burns
Object.assign(S, {
  // something huge stirring under the field: a deep rumble and a groan of metal
  aegisRumble: (r) => { const d = 2.8; return mix(d, [[mul(lp(noise(d, r, 'brown'), 160), swell(1.6, 1.0)), 0, 1.2], [mul(lp(saws(d, glide(41, 33, 2.4), r, 3, 0.02), 260), swell(1.4, 1.0)), 0, 0.5], [mul(bp(saws(1.2, glide(180, 130, 1.0), r, 2, 0.03), 400, 3), ahr(0.3, 0.4, 0.5)), 0.9, 0.25]]); },
  // it rises: a hiss of hydraulics and a servo climbing, then it locks into place
  aegisRise: (r) => { const d = 3.4; return mix(d, [[whoosh(r, 3.2, [[0, 250], [2.4, 2600], [3.2, 900]], 1.0, swell(2.4, 0.6)), 0, 0.7], [mul(lp(saws(3.2, glide(110, 440, 2.6), r, 3, 0.015), 1800), swell(2.4, 0.5)), 0, 0.3], [mul(hp(noise(1.2, r), 3500), ahr(0.05, 0.6, 0.5)), 0.2, 0.25], [thump(1.2, 90, 40, 0.8), 2.5, 0.9], [modes(0.6, 640, [[1, 0.5, 0.3], [2.7, 0.3, 0.2]]), 2.5, 0.35]]); },
  // its eye opens: a synth swelling open, a glassy ping
  aegisEye: (r) => { const d = 2.2; return mix(d, [[mul(lp(saws(d, glide(55, 110, 0.5), r, 4, 0.02), pts([[0, 200], [0.4, 3000], [2.2, 400]], true)), ahr(0.02, 0.5, 1.4)), 0, 0.55], [bell(1.8, midi(86), 1.4), 0.05, 0.3], [mul(osc(d, midi(74), 'sine', { vib: 0.01, vr: 6 }), ahr(0.1, 0.6, 1.2)), 0, 0.2]]); },
  // the walls of hard light rise round the field: a glassy chord climbing, a shimmer
  hexWall: (r) => { const d = 3.2, out = buf(d); [50, 57, 62, 65, 69].forEach((m, i) => add(out, mul(saws(d, t => midi(m) * (1 + 0.004 * Math.sin(TAU * 0.5 * t + i)), r, 3, 0.01), swell(1.4, 1.4)), i * 0.12, 0.1)); add(out, twinkle(r, 2.6, 26, 2400, 8000, 1.6), 0.2, 0.35); add(out, whoosh(r, 2.0, [[0, 200], [1.6, 4000]], 1.3, swell(1.5, 0.3)), 0, 0.4); return lp(out, 7500); },
  // the lance drawn back: a whine charging up
  lanceCharge: (r) => { const d = 0.9; return mix(d, [[mul(osc(d, glide(400, 1800, 0.8), 'saw'), swell(0.75, 0.1)), 0, 0.12], [mul(bp(noise(d, r), glide(800, 5000, 0.8), 4), swell(0.75, 0.1)), 0, 0.4]]); },
  // the lance thrust: a stab of light, a boom
  lanceThrust: (r) => { const d = 0.8; return mix(d, [[whoosh(r, 0.5, [[0, 3000], [0.1, 6000], [0.5, 800]], 1.2, ahd(0.005, 0.05, 0.3)), 0, 0.8], [mul(lp(saws(0.6, glide(900, 120, 0.4), r, 3, 0.03), 3500), ad(0.003, 0.35)), 0, 0.4], [thump(0.5, 140, 50, 0.25), 0, 0.6]]); },
  // the shield rush: the hover jet roaring, the shield's hard light buzzing
  shieldRush: (r) => { const d = 1.6; return mix(d, [[mul(bp(noise(d, r, 'pink'), glide(300, 1400, 1.2), 1.5), ahr(0.05, 0.9, 0.6)), 0, 0.8], [mul(lp(saws(d, glide(70, 110, 1.0), r, 4, 0.03, { type: 'square' }), 700), ahr(0.05, 0.9, 0.6)), 0, 0.35], [mul(osc(d, t => 220 + 30 * Math.sin(TAU * 31 * t), 'tri'), ahr(0.05, 0.9, 0.5)), 0, 0.12]]); },
  // a blow turned by the shield: a glassy clang and a buzz of hard light
  shieldBlock: (r) => mix(0.9, [[modes(0.9, 1500 + r() * 150, [[1, 0.5, 0.5], [2.41, 0.35, 0.35], [3.9, 0.25, 0.25], [5.8, 0.15, 0.15]]), 0, 0.6], [mul(osc(0.4, glide(2400, 1200, 0.3), 'square'), ad(0.002, 0.12)), 0, 0.08], [mul(hp(noise(0.3, r), 3000), ad(0.0005, 0.03)), 0, 0.5], [thump(0.3, 220, 100, 0.08), 0, 0.4]]),
  // it rushed into the relay: the Tree's light crackles through it
  aegisShock: (r) => { const d = 2.4; return drive(mix(d, [[mul(bp(crackle(d, r, t => Math.max(30, 900 - t * 380), { len: 0.003 }), 2400, 0.7), ad(0.005, 1.6)), 0, 0.9], [mul(lp(saws(d, glide(60, 45, 1.5), r, 3, 0.04, { type: 'square' }), 900), t => ad(0.01, 1.4)(t) * (0.6 + 0.4 * Math.sin(TAU * 13 * t))), 0, 0.5], [thump(1, 120, 40, 0.6), 0, 1], ...[57, 64, 69].map(m => [mul(saws(1.4, midi(m), r, 3, 0.01), ad(0.01, 1.0)), 0, 0.08])]), 1.6); },
  // a hexagon thrown: a quick blip climbing
  hexThrow: (r) => { const d = 0.45; return mix(d, [[mul(osc(d, glide(600, 1900, 0.2), 'square'), ahr(0.002, 0.08, 0.2)), 0, 0.12], [mul(bp(noise(d, r), glide(1500, 4500, 0.3), 3), ad(0.005, 0.25)), 0, 0.4]]); },
  // where it lands: a crisp pop of light
  hexBurst: (r) => { const d = 0.7; return mix(d, [[thump(0.4, 260, 60, 0.18), 0, 0.8], [mul(hp(noise(d, r), 2000), ad(0.001, 0.2)), 0, 0.5], [crush(mul(osc(0.4, glide(1800, 300, 0.25), 'square'), ad(0.002, 0.2)), 6), 0, 0.15], [twinkle(r, 0.6, 5, 3000, 7000, 0.2), 0, 0.2]]); },
  // the eye charging, and its beam: a buzzing bar of light
  beamCharge: (r) => { const d = 1.3; return mix(d, [[mul(osc(d, glide(200, 1400, 1.2), 'sine', { vib: 0.02, vr: 18 }), swell(1.15, 0.1)), 0, 0.3], [mul(bp(noise(d, r), glide(500, 3500, 1.2), 5), swell(1.15, 0.1)), 0, 0.35]]); },
  eyeBeam: (r) => { const d = 2.6, env = ahr(0.05, 2.0, 0.5); return mix(d, [[mul(lp(saws(d, t => 220 + 8 * Math.sin(TAU * 7 * t), r, 4, 0.02), 2600), env), 0, 0.35], [mul(osc(d, t => 880 + 60 * Math.sin(TAU * 23 * t), 'tri'), env), 0, 0.12], [mul(bp(noise(d, r), 3200, 2), env), 0, 0.35], [mul(lp(osc(d, 55, 'square'), 300), env), 0, 0.25]]); },
  // the low sweep of the lance all round
  lanceSweep: (r) => { const d = 1.0; return mix(d, [[whoosh(r, 0.9, [[0, 400], [0.3, 2800], [0.9, 500]], 1.3, ahd(0.05, 0.25, 0.4)), 0, 1], [mul(lp(saws(0.9, glide(300, 90, 0.7), r, 3, 0.03), 2000), ahd(0.03, 0.3, 0.4)), 0, 0.35]]); },
  // up on its thrusters
  thrusters: (r) => { const d = 2.0; return mix(d, [[mul(bp(noise(d, r, 'pink'), glide(200, 900, 1.0), 0.9), ahr(0.15, 1.0, 0.8)), 0, 1], [mul(lp(noise(d, r, 'brown'), 300), ahr(0.1, 1.0, 0.8)), 0, 0.9], [mul(osc(d, glide(90, 180, 1.0), 'saw'), ahr(0.1, 1.0, 0.7)), 0, 0.08]]); },
  // overload: an alarm, a power surge climbing, a boom
  overload: (r) => { const d = 2.6, out = buf(d); for (let i = 0; i < 3; i++) add(out, mul(osc(0.32, glide(700, 1400, 0.3), 'square'), ahr(0.01, 0.22, 0.06)), i * 0.4, 0.14); add(out, mul(lp(saws(d, glide(60, 240, 1.8), r, 4, 0.03), pts([[0, 300], [1.8, 4000], [2.6, 800]], true)), swell(1.8, 0.5)), 0, 0.45); add(out, mul(bp(crackle(d, r, t => 40 + t * 300, { len: 0.002 }), 3000, 0.8), swell(1.6, 0.6)), 0, 0.6); add(out, thump(1, 100, 40, 0.7), 1.8, 0.9); return out; },
  // the chest opens on the Gloom: a hiss, a clunk, a low dark drone and a voice in it
  breach: (r) => { const d = 2.8; return mix(d, [[mul(hp(noise(1.2, r), 2500), ahr(0.02, 0.4, 0.7)), 0, 0.5], [mul(osc(1.2, glide(500, 300, 0.9), 'saw'), ahr(0.05, 0.6, 0.4)), 0, 0.12], [modes(0.8, 520, [[1, 0.5, 0.4], [2.6, 0.3, 0.25]]), 0.55, 0.4], [mul(lp(saws(d, midi(38), r, 4, 0.03), 500), swell(1.4, 1.2)), 0.3, 0.45], [mul(formant(saws(d, midi(50), r, 3, 0.02), [[400, 1], [900, 0.5]], 4), swell(1.6, 1.0)), 0.6, 0.25]]); },
  // beaten: a long power-down, sparks, the clunk of it settling on the field
  powerDown: (r) => { const d = 3.0; return mix(d, [[mul(osc(2.6, glide(900, 40, 2.4, 0.6), 'saw'), ahr(0.02, 1.6, 0.8)), 0, 0.2], [mul(lp(saws(2.6, glide(110, 30, 2.4), r, 4, 0.03), 600), ahr(0.02, 1.6, 0.8)), 0, 0.5], [mul(bp(crackle(2.4, r, t => Math.max(10, 300 - t * 120), { len: 0.002 }), 2600, 0.8), ad(0.01, 1.8)), 0, 0.5], [thump(1.2, 80, 30, 0.9), 1.1, 1]]); },
  // a hologram fizzing into the air
  holo: (r) => { const d = 2.4, out = buf(d); add(out, mul(osc(d, t => midi(81) * (1 + 0.003 * Math.sin(TAU * 9 * t)), 'sine'), ahr(0.4, 1.2, 0.8)), 0, 0.15); add(out, crush(mul(bp(noise(d, r), 4000, 2), ahr(0.3, 1.2, 0.8)), 12), 0, 0.25); add(out, twinkle(r, 2, 14, 3000, 8000, 1.2), 0, 0.3); add(out, mul(osc(d, glide(300, 1200, 0.6), 'tri'), ahr(0.02, 0.3, 0.3)), 0, 0.1); return out; }
});
// a flute: a pure tone with breath and a little vibrato that grows
function flute(d, f, r) {
  const n = mul(bp(noise(d, r), f * 2, 3), 0.25);
  const tone = mix(d, [[osc(d, f, 'sine', { vib: 0.007, vr: 5.2, vd: 0.35 }), 0, 1], [osc(d, f * 2, 'sine', { vib: 0.007, vr: 5.2, vd: 0.35 }), 0, 0.12], [osc(d, f * 3, 'sine'), 0, 0.04], [n, 0, 1]]);
  return mul(tone, ahr(0.07, Math.max(0.05, d - 0.4), 0.3));
}
// how many versions of each sound to make, and which are not made at the start (made on first use)
// Sparrow the hoverboard: a hum that loops (played under the board, its pitch rising with speed), and its moves
Object.assign(S, {
  boardHum: (r) => { const d = 2.5, w = t => 0.82 + 0.18 * Math.sin(TAU * 1.0 * t);
    return loopify(norm(mix(d, [[mul(osc(d, 110), w), 0, 0.5], [mul(osc(d, 165), w), 0, 0.2], [mul(lp(saws(d, 220, r, 3, 0.006), 900), 0.5), 0, 0.22], [mul(bp(noise(d, r, 'pink'), 1300, 0.8), t => 0.6 + 0.4 * Math.sin(TAU * 1.5 * t)), 0, 0.32]]), 0.7), 0.5); },
  boardOn: (r) => { const d = 0.9; return mix(d, [[whoosh(r, 0.6, [[0, 400], [0.3, 3200], [0.6, 1200]], 1.2), 0, 0.7], [twinkle(r, 0.8, 10, 2500, 8000, 0.4), 0.05, 0.4], [mul(osc(0.7, glide(300, 900, 0.3)), ad(0.01, 0.35)), 0, 0.22]]); },
  boardOff: (r) => { const d = 0.7; return mix(d, [[whoosh(r, 0.5, [[0, 1800], [0.2, 2400], [0.5, 500]], 1.2), 0, 0.6], [mul(osc(0.6, glide(800, 280, 0.4)), ad(0.01, 0.3)), 0, 0.2], [twinkle(r, 0.5, 6, 2000, 6000, 0.3), 0, 0.25]]); },
  boardCrouch: (r) => { const d = 0.8; return mix(d, [[mul(osc(d, glide(300, 900, 0.75), 'tri'), swell(0.7, 0.1)), 0, 0.14], [mul(bp(noise(d, r), glide(600, 3000, 0.75), 3), swell(0.7, 0.1)), 0, 0.25]]); },
  boardHop: (r) => { const d = 0.35; return mix(d, [[mul(osc(d, glide(320, 760, 0.12)), ad(0.004, 0.14)), 0, 0.35], [whoosh(r, 0.3, [[0, 700], [0.1, 2600], [0.3, 1200]], 1.4), 0, 0.5], [mul(hp(noise(0.05, r), 3000), ad(0.001, 0.02)), 0, 0.3]]); },
  boardLeap: (r) => { const d = 0.9; return mix(d, [[thump(0.4, 120, 55, 0.25), 0, 0.6], [whoosh(r, 0.75, [[0, 300], [0.4, 4200], [0.75, 1800]], 1.4), 0, 0.65], [mul(osc(0.6, glide(200, 1400, 0.5), 'tri'), ad(0.02, 0.4)), 0, 0.2], [twinkle(r, 0.7, 8, 3000, 8000, 0.5), 0.1, 0.25]]); },
  boardLand: (r) => { const d = 0.5; return mix(d, [[thump(0.35, 140, 50, 0.2), 0, 0.8], [mul(hp(noise(0.3, r), 3000), ad(0.001, 0.06)), 0, 0.3], [modes(0.4, 900 + r() * 200, [[1, 0.4, 0.2], [2.7, 0.2, 0.1]]), 0, 0.22]]); },
  boardBoost: (r) => { const d = 1.0; return mix(d, [[whoosh(r, 0.9, [[0, 200], [0.25, 3600], [0.9, 900]], 1.1), 0, 0.8], [mul(lp(saws(0.8, glide(110, 330, 0.3), r, 3, 0.02), 2400), ad(0.02, 0.6)), 0, 0.32], [thump(0.3, 90, 50, 0.2), 0, 0.4]]); },
  boardWinded: (r) => whoosh(r, 0.6, [[0, 1500], [0.6, 300]], 1.0),
  boardSpin: (r) => { const d = 0.5; return mix(d, [[whoosh(r, 0.45, [[0, 600], [0.2, 2800], [0.45, 800]], 2), 0, 0.8], [mul(osc(0.45, glide(500, 1200, 0.3), 'tri'), t => ad(0.01, 0.35)(t) * (0.6 + 0.4 * Math.sin(TAU * 30 * t))), 0, 0.2]]); },
  boardSkid: (r) => { const d = 0.6; return mix(d, [[mul(bp(noise(d, r), 2800, 2.5), ahd(0.02, 0.2, 0.3)), 0, 0.6], [mul(bp(crackle(d, r, 400, { len: 0.002 }), 4000, 1), ahd(0.01, 0.2, 0.3)), 0, 0.5]]); },
  boardBonk: (r) => mix(0.6, [[modes(0.6, 420 + r() * 80, [[1, 0.6, 0.3], [2.4, 0.4, 0.2], [4.1, 0.2, 0.1]]), 0, 0.7], [thump(0.35, 160, 60, 0.2), 0, 0.7], [mul(hp(noise(0.2, r), 2000), ad(0.001, 0.04)), 0, 0.4]]),
  boardFloat: (r) => { const d = 1.0; return mix(d, [[mul(saws(d, midi(79), r, 3, 0.008), swell(0.3, 0.6)), 0, 0.12], [twinkle(r, 0.9, 8, 3000, 7000, 0.6), 0, 0.3]]); },
  // Rook at his bench: four blows of the hammer, then the core wakes up and the board lifts
  boardBuild: (r) => { const d = 4.6, out = buf(d);
    for (const t of [0.15, 0.6, 1.05, 1.5]) { add(out, modes(0.6, 620 + r() * 160, [[1, 0.6, 0.35], [2.76, 0.4, 0.2], [5.4, 0.25, 0.1]]), t, 0.6); add(out, thump(0.3, 200, 90, 0.1), t, 0.4); }
    add(out, mul(lp(saws(2.0, glide(80, 420, 1.8), r, 4, 0.02), 2600), swell(1.8, 0.3)), 2.0, 0.3);
    [67, 71, 74, 79].forEach((m, i) => add(out, bell(1.4, midi(m), 1.2), 2.15 + i * 0.06, 0.22));
    add(out, twinkle(r, 1.6, 18, 2500, 8000, 1.2), 2.2, 0.35);
    return out; }
});
// the Lark, Vesper's flying car: an engine hum that loops (its pitch follows the speed), and its moves
Object.assign(S, {
  larkHum: (r) => { const d = 2.5, w = t => 0.85 + 0.15 * Math.sin(TAU * 0.5 * t);
    return loopify(norm(mix(d, [[mul(osc(d, 92), w), 0, 0.5], [mul(osc(d, 138), w), 0, 0.18], [mul(osc(d, 552), t => 0.5 + 0.5 * Math.sin(TAU * 2 * t)), 0, 0.05], [mul(lp(saws(d, 184, r, 3, 0.004), 700), 0.5), 0, 0.2], [mul(bp(noise(d, r, 'pink'), 900, 0.7), t => 0.7 + 0.3 * Math.sin(TAU * 1 * t)), 0, 0.3]]), 0.7), 0.5); },
  // the film on the pad: the key, Byte's zap, the lights stuttering and catching, the power and the rings
  // spinning up, a chime, and the lift
  larkWake: (r) => { const d = 6.6, out = buf(d);
    add(out, mul(hp(noise(0.05, r), 3000), ad(0.001, 0.03)), 0.5, 0.5); add(out, modes(0.3, 2400, [[1, 0.3, 0.1], [2.3, 0.2, 0.06]]), 0.55, 0.3);
    add(out, mul(bp(crackle(0.5, r, 900, { len: 0.003 }), 3500, 1), ad(0.005, 0.35)), 2.0, 0.7); add(out, mul(saws(0.3, glide(2400, 600, 0.25), r, 2, 0.02), ad(0.002, 0.2)), 2.0, 0.25);
    add(out, mul(bp(crackle(0.3, r, 700, { len: 0.003 }), 3000, 1), ad(0.005, 0.25)), 2.7, 0.45);
    add(out, mul(lp(saws(2.0, 100, r, 2, 0.01), 1400), t => (Math.sin((t + 2.0) * 47) > 0.1 ? 1 : 0.12) * Math.min(1, t / 1.6 + 0.2) * (t < 1.8 ? 1 : Math.max(0, 1 - (t - 1.8) * 5))), 2.0, 0.18);
    add(out, mul(lp(saws(2.6, glide(55, 220, 2.2), r, 3, 0.01), 1600), swell(2.2, 0.6)), 2.6, 0.3);
    add(out, mul(bp(noise(3.0, r, 'pink'), glide(300, 2600, 2.0), 2), swell(2.0, 1.0)), 2.6, 0.35);
    [72, 76, 79, 84].forEach((m, i) => add(out, bell(1.6, midi(m), 1.3), 4.0 + i * 0.07, 0.2));
    add(out, twinkle(r, 1.6, 16, 2500, 8000, 1.0), 4.0, 0.3);
    add(out, whoosh(r, 1.8, [[0, 200], [0.9, 1400], [1.8, 600]], 1.2), 4.2, 0.4);
    add(out, thump(0.4, 110, 50, 0.3), 4.0, 0.45);
    return out; },
  larkIn: (r) => mix(1.1, [[mul(saws(0.35, glide(500, 900, 0.3), r, 2, 0.01), ahd(0.02, 0.2, 0.1)), 0, 0.12], [mul(bp(noise(0.35, r), 1800, 2), ahd(0.02, 0.2, 0.1)), 0, 0.2], [thump(0.25, 160, 70, 0.15), 0.32, 0.5], [bell(0.8, midi(76), 0.7), 0.4, 0.2], [bell(0.8, midi(79), 0.7), 0.5, 0.2], [bell(0.6, midi(84), 0.8), 0.6, 0.22]]),
  larkOut: (r) => mix(0.9, [[mul(saws(0.35, glide(900, 480, 0.3), r, 2, 0.01), ahd(0.02, 0.2, 0.1)), 0, 0.12], [mul(bp(noise(0.35, r), 1500, 2), ahd(0.02, 0.2, 0.1)), 0, 0.2], [bell(0.6, midi(79), 0.6), 0.25, 0.18], [bell(0.54, midi(72), 0.7), 0.36, 0.18]]),
  larkBoost: (r) => mix(1.3, [[whoosh(r, 1.2, [[0, 150], [0.3, 2800], [1.2, 700]], 1.0), 0, 0.85], [mul(lp(saws(1.1, glide(90, 300, 0.4), r, 4, 0.015), 2000), ad(0.03, 0.8)), 0, 0.35], [thump(0.35, 80, 40, 0.3), 0, 0.5], [twinkle(r, 0.8, 6, 3000, 8000, 0.4), 0.05, 0.2]]),
  // its horn: a cheerful toot-toot, the notes chirping up into place like a bird's
  larkHonk: (r) => { const hn = (f, len) => mul(add(osc(len, glide(f * 0.94, f, 0.04), 'square'), osc(len, glide(f * 1.41, f * 1.5, 0.04)), 0, 0.5), ahd(0.005, len - 0.08, 0.06));
    return mix(0.6, [[lp(hn(midi(76), 0.16), 2600), 0, 0.32], [lp(hn(midi(81), 0.22), 2600), 0.17, 0.32], [mul(osc(0.12, glide(2600, 3600, 0.1)), ad(0.005, 0.08)), 0.17, 0.08]]); },
  larkLand: (r) => mix(0.6, [[thump(0.4, 120, 45, 0.3), 0, 0.8], [mul(bp(noise(0.4, r, 'pink'), 700, 1), ad(0.005, 0.25)), 0, 0.4], [modes(0.4, 700 + r() * 100, [[1, 0.3, 0.15], [2.6, 0.2, 0.08]]), 0, 0.15]]),
  larkBonk: (r) => mix(0.8, [[modes(0.8, 300 + r() * 60, [[1, 0.7, 0.4], [2.3, 0.5, 0.25], [3.9, 0.3, 0.15], [5.6, 0.2, 0.1]]), 0, 0.7], [thump(0.4, 120, 45, 0.25), 0, 0.8], [mul(hp(noise(0.3, r), 1800), ad(0.001, 0.06)), 0, 0.4]]),
  larkCall: (r) => mix(1.6, [[bell(1.0, midi(84), 0.8), 0, 0.2], [bell(1.0, midi(88), 0.8), 0.09, 0.18], [whoosh(r, 1.5, [[0, 300], [0.8, 1800], [1.5, 500]], 1.0, swell(0.9, 0.5)), 0.1, 0.5]]),
  larkArrive: (r) => mix(1.0, [[whoosh(r, 0.8, [[0, 1600], [0.5, 500], [0.8, 300]], 1.0, ahd(0.05, 0.2, 0.4)), 0, 0.55], [thump(0.35, 130, 55, 0.25), 0.25, 0.5], [twinkle(r, 0.7, 8, 2500, 7000, 0.4), 0.25, 0.25]]),
  // Vesper's Sky Rings: a bright chime through each (pitched up ring by ring), a fanfare at the end
  ringPass: (r) => mix(1.2, [[bell(1.1, midi(84), 1.0), 0, 0.35], [bell(1.1, midi(91), 0.9), 0.04, 0.2], [twinkle(r, 0.9, 10, 3000, 9000, 0.4), 0, 0.3], [whoosh(r, 0.5, [[0, 2000], [0.5, 6000]], 2), 0, 0.2]]),
  ringsDone: (r) => { const d = 2.6, out = buf(d);
    [72, 76, 79, 84].forEach((m, i) => add(out, bell(1.8, midi(m), 1.5), i * 0.12, 0.25));
    for (const [m, g] of [[60, 0.06], [67, 0.05], [76, 0.04]]) add(out, mul(saws(2.0, midi(m), r, 5, 0.008), swell(0.5, 1.4)), 0.4, g);
    add(out, twinkle(r, 2.0, 24, 2500, 9000, 1.2), 0.3, 0.35);
    return out; }
});
// armour: finding it (a chime that grows grander with its rarity), wearing it, locking it, fusing it, chests,
// and the sets' own moments (the shield of hard light, the last stand, thorns)
Object.assign(S, {
  armorGet: (r) => mix(1.3, [[arp([74, 81], 0.07, 1.3, 0.8, 0.6), 0, 0.6], [mul(hp(noise(0.25, r), 2500), ad(0.004, 0.1)), 0, 0.22], [modes(0.6, 700 + r() * 120, [[1, 0.5, 0.3], [2.41, 0.3, 0.2], [3.93, 0.2, 0.12]]), 0.03, 0.32]]),
  armorRare: (r) => mix(1.8, [[arp([74, 78, 81, 86], 0.07, 1.8, 1.0, 0.5), 0, 0.7], [twinkle(r, 1.3, 14, 3000, 9000, 0.5), 0.15, 0.32], [modes(0.7, 760, [[1, 0.5, 0.35], [2.41, 0.3, 0.22], [3.93, 0.2, 0.14]]), 0, 0.28]]),
  armorEpic: (r) => { const d = 2.4, out = buf(d);
    add(out, arp([69, 74, 78, 81, 86], 0.08, 2.2, 1.3, 0.5), 0, 0.7);
    for (const [m, g] of [[62, 0.07], [69, 0.05], [74, 0.04]]) add(out, mul(saws(2.0, midi(m), r, 5, 0.009), swell(0.35, 1.3)), 0.08, g);
    add(out, twinkle(r, 1.8, 22, 2500, 9000, 1.0), 0.2, 0.32); add(out, thump(0.6, 130, 55, 0.35), 0, 0.35);
    return out; },
  armorLegend: (r) => { const d = 3.4, out = buf(d);
    add(out, thump(0.9, 110, 40, 0.6), 0, 0.5); add(out, whoosh(r, 1.0, [[0, 300], [1.0, 7000]], 2), 0, 0.3);
    [62, 66, 69, 74, 78, 81, 86, 90].forEach((m, i) => add(out, bell(2.6, midi(m), 2.0), 0.05 + i * 0.07, 0.3));
    for (const [m, g] of [[50, 0.06], [62, 0.07], [66, 0.05], [69, 0.05], [74, 0.04]]) add(out, mul(saws(3.0, midi(m), r, 6, 0.008), swell(0.6, 2.0)), 0.1, g);
    add(out, twinkle(r, 2.8, 40, 2500, 10000, 2.0), 0.3, 0.38);
    return out; },
  armorDrop: (r) => mix(1.8, [[whoosh(r, 0.8, [[0, 400], [0.8, 5000]], 2), 0, 0.4], [thump(0.5, 170, 60, 0.3), 0.22, 0.5], [bell(1.4, midi(81), 1.2), 0.25, 0.38], [twinkle(r, 1.3, 12, 3000, 9000, 0.7), 0.22, 0.3]]),
  armorOn: (r) => mix(0.6, [[mul(bp(noise(0.3, r), 1700, 1.1), ad(0.01, 0.14)), 0, 0.5], [modes(0.4, 1150 + r() * 200, [[1, 0.5, 0.12], [2.7, 0.3, 0.08]]), 0.11, 0.42], [modes(0.3, 1500 + r() * 200, [[1, 0.4, 0.06], [2.2, 0.2, 0.04]]), 0.19, 0.3]]),
  armorOff: (r) => mix(0.6, [[modes(0.3, 1100 + r() * 150, [[1, 0.45, 0.08], [2.5, 0.25, 0.05]]), 0, 0.4], [mul(bp(noise(0.35, r), glide(2200, 900, 0.3), 1.0), ad(0.02, 0.18)), 0.06, 0.5]]),
  armorLock: (r) => mix(0.4, [[modes(0.25, 2300, [[1, 0.6, 0.035], [1.52, 0.3, 0.025]]), 0, 0.6], [modes(0.25, 1600, [[1, 0.5, 0.04]]), 0.06, 0.5], [thump(0.15, 220, 120, 0.06), 0.06, 0.25]]),
  fuseIn: (r) => mix(0.9, [[bell(0.8, midi(83 + Math.floor(r() * 3)), 0.6, 2.0, 1.2), 0, 0.5], [modes(0.4, 1800 + r() * 300, [[1, 0.4, 0.1], [2.1, 0.2, 0.06]]), 0, 0.3]]),
  fuseOut: (r) => mix(0.6, [[bell(0.6, midi(74), 0.4, 2.0, 0.8), 0, 0.4], [whoosh(r, 0.35, [[0, 3000], [0.35, 600]], 1.6), 0, 0.4]]),
  fuseGo: (r) => { const d = 1.9, out = buf(d);
    add(out, whoosh(r, 1.2, [[0, 250], [1.0, 5000], [1.2, 9000]], 2.5, ahd(1.0, 0.05, 0.25)), 0, 0.6);
    add(out, mul(osc(1.15, glide(110, 660, 1.05), 'saw'), t => Math.min(1, t / 1.05) * (t < 1.05 ? 1 : Math.exp(-(t - 1.05) * 40))), 0, 0.07);
    add(out, mul(osc(1.15, glide(220, 1320, 1.05), 'tri'), t => Math.min(1, t / 1.05) * (t < 1.05 ? 1 : Math.exp(-(t - 1.05) * 40))), 0, 0.08);
    add(out, twinkle(r, 1.0, 16, 2000, 8000, 0.9), 0.1, 0.22);
    return out; },
  armorFused: (r) => { const d = 3.0, out = buf(d);
    add(out, modes(1.6, 420, [[1, 0.6, 1.2], [2.76, 0.4, 0.8], [5.4, 0.3, 0.5], [8.9, 0.2, 0.3]]), 0, 0.5);
    add(out, thump(0.7, 120, 45, 0.4), 0, 0.6); add(out, mul(hp(noise(0.3, r), 3000), ad(0.001, 0.08)), 0, 0.3);
    [74, 78, 81, 86, 90].forEach((m, i) => add(out, bell(2.2, midi(m), 1.7), 0.08 + i * 0.06, 0.3));
    for (const [m, g] of [[62, 0.06], [69, 0.05], [78, 0.04]]) add(out, mul(saws(2.4, midi(m), r, 5, 0.008), swell(0.4, 1.6)), 0.15, g);
    add(out, twinkle(r, 2.4, 30, 2500, 10000, 1.6), 0.15, 0.35);
    return out; },
  chestOpen: (r) => { const d = 2.4, out = buf(d);
    add(out, modes(0.25, 1500, [[1, 0.5, 0.04], [2.3, 0.3, 0.03]]), 0, 0.5);
    add(out, mul(bp(noise(0.55, r, 'brown'), glide(260, 760, 0.5), 7), ahd(0.06, 0.28, 0.2)), 0.05, 0.9);
    add(out, thump(0.4, 150, 70, 0.22), 0.38, 0.4);
    add(out, arp([74, 78, 81, 85, 86, 90], 0.055, 1.8, 1.1, 0.45), 0.42, 0.6);
    add(out, twinkle(r, 1.6, 24, 2500, 9500, 1.0), 0.42, 0.35);
    return out; },
  gearShield: (r) => mix(1.0, [[bell(0.9, midi(93), 0.6, 1.41, 2), 0, 0.45], [modes(0.7, 2300, [[1, 0.4, 0.3], [1.73, 0.3, 0.25], [2.9, 0.2, 0.2]]), 0, 0.4], [mul(hp(noise(0.3, r), 4000), ad(0.002, 0.08)), 0, 0.3], [thump(0.3, 200, 90, 0.15), 0, 0.3]]),
  gearShieldUp: (r) => mix(1.1, [[mul(osc(0.9, glide(300, 600, 0.6), 'tri'), swell(0.55, 0.35)), 0, 0.22], [bell(0.8, midi(81), 0.7), 0.5, 0.3], [twinkle(r, 0.6, 8, 3000, 8000, 0.4), 0.45, 0.2]]),
  gearStand: (r) => { const d = 2.4, out = buf(d);
    add(out, thump(0.8, 100, 40, 0.5), 0, 0.55); add(out, whoosh(r, 0.8, [[0, 500], [0.8, 4000]], 2), 0, 0.3);
    [62, 69, 74, 78].forEach((m, i) => add(out, bell(2.0, midi(m), 1.6), 0.05 + i * 0.05, 0.32));
    for (const [m, g] of [[62, 0.06], [66, 0.05], [69, 0.05]]) add(out, mul(saws(2.0, midi(m), r, 5, 0.008), swell(0.3, 1.4)), 0.05, g);
    return out; },
  gearThorns: (r) => mix(0.45, [[mul(hp(noise(0.2, r), 3000), ad(0.001, 0.05)), 0, 0.5], [modes(0.35, 900 + r() * 200, [[1, 0.5, 0.06], [2.3, 0.3, 0.04], [3.7, 0.2, 0.03]]), 0, 0.42], [thump(0.15, 260, 120, 0.06), 0, 0.3]])
});
// Threads of Time: Orin's acorn
Object.assign(S, {
  acornGive: (r) => mix(1.3, [[bell(1.2, midi(81), 1.1), 0, 0.4], [bell(1.1, midi(88), 1.0), 0.09, 0.3], [bell(1.0, midi(93), 0.9), 0.18, 0.2], [twinkle(r, 1.3, 8, 2500, 6500, 1.0), 0.05, 0.14]]),
  oakGrow: (r) => { const d = 3, out = buf(d);
    add(out, mul(bp(noise(d, r, 'brown'), glide(220, 1500, 1.3), 2), swell(0.9, 1.6)), 0, 0.5);
    [57, 62, 66, 69, 74, 78, 81].forEach((m, i) => add(out, mul(pluck(2.2, midi(m), r, { t60: 1.9, bright: 0.5 }), ad(0.002, 2)), 0.22 + i * 0.085, 0.3));
    add(out, thump(d, 82, 40, 0.5), 0.18, 0.42); add(out, twinkle(r, d, 20, 2500, 7200, 2), 0.5, 0.13);
    return out; },
  timeLapse: (r) => mix(3.2, [[mul(bp(noise(3.2, r), glide(380, 2800, 2.8), 2.4), swell(1.3, 1.7)), 0, 0.5], [mul(osc(3.2, glide(110, 440, 3)), swell(1.5, 1.5)), 0, 0.16], [twinkle(r, 3.2, 22, 3000, 8000, 2.6), 0.4, 0.12]]),
  threadTied: (r) => { const d = 3.8, out = buf(d);
    [[74, 0], [81, 0.13], [86, 0.26], [90, 0.39]].forEach(([m, at]) => add(out, bell(2.8, midi(m), 1.7), at, 0.26));
    for (const m of [50, 57, 62, 66]) add(out, mul(lp(saws(d, midi(m), r, 3, 0.006), 1600), swell(0.6, 2.8)), 0, 0.13);
    add(out, twinkle(r, d, 14, 2600, 7200, 2.4), 0.3, 0.1);
    return out; },
  oakReveal: (r) => { const d = 5.4, out = buf(d);
    for (const m of [50, 57, 62, 66, 69]) add(out, mul(formant(saws(d, midi(m), r, 3, 0.008, { vib: 0.01, vd: 0.6 }), [[800, 1], [1150, 0.55], [2900, 0.25]], 5), swell(1.8, 3.4)), 0, 0.2);
    add(out, arp([74, 78, 81, 86, 90, 93], 0.16, d, 2.4, 0.26), 1.0); add(out, thump(d, 55, 30, 1.2), 0.9, 0.45); add(out, twinkle(r, d, 24, 2500, 7500, 3.4), 1.2, 0.1);
    return out; }
});
// The Keepers' Door: standing stones that sing, veins and gems waking, a slab of stone going down, and the
// thing in the last painting
Object.assign(S, {
  // one stone's note: glass, a string and a far-off voice (each stone is pitched to its own note of the chord)
  stoneSing: (r) => { const d = 3.4, out = buf(d);
    add(out, mul(formant(saws(d, midi(62), r, 3, 0.006, { vib: 0.006, vd: 0.5 }), [[620, 1], [1100, 0.5], [2700, 0.2]], 5), swell(0.55, 2.6)), 0, 0.3);
    add(out, bell(3.0, midi(74), 2.4), 0, 0.3); add(out, mul(pluck(2.8, midi(62), r, { t60: 2.4, bright: 0.6 }), ad(0.002, 2.6)), 0, 0.42);
    add(out, twinkle(r, 2.0, 8, 3000, 8000, 1.2), 0.1, 0.1); return out; },
  stoneTap: (r) => mix(0.5, [[modes(0.4, 520 + r() * 60, [[1, 0.5, 0.08], [2.2, 0.25, 0.05]]), 0, 0.5], [thump(0.2, 190, 90, 0.08), 0, 0.5]]),
  veinPulse: (r) => mix(1.4, [[mul(lp(saws(1.2, glide(98, 196, 0.8), r, 3, 0.01), 1500), swell(0.65, 0.5)), 0, 0.3], [mul(bp(noise(1.2, r, 'pink'), glide(300, 1900, 0.8), 2), swell(0.65, 0.45)), 0, 0.4], [thump(0.35, 130, 55, 0.25), 0.66, 0.4], [bell(0.7, midi(67), 0.6), 0.66, 0.16]]),
  gemLight: (r) => mix(1.5, [[bell(1.4, midi(74), 1.1), 0, 0.42], [bell(1.0, midi(86), 0.7), 0.01, 0.16], [mul(hp(noise(0.1, r), 5000), ad(0.001, 0.04)), 0, 0.12], [twinkle(r, 0.7, 4, 4000, 9000, 0.4), 0.03, 0.1]]),
  // stone grinding on stone, for as long as the slab takes to go down
  doorRumble: (r) => { const d = 3.6, held = (up, end) => t => Math.min(1, t * up) * (t < 2.95 ? 1 : Math.max(0, 1 - (t - 2.95) * end));
    return mix(d, [[mul(lp(noise(d, r, 'brown'), 170), held(4, 3)), 0, 1], [mul(bp(noise(d, r), glide(460, 300, 3), 3), t => (0.55 + 0.45 * Math.sin(TAU * (6.5 * t + Math.sin(t * 2.3)))) * held(5, 4)(t)), 0, 0.42],
      [mul(bp(crackle(d, r, 130, { len: 0.004 }), 1800, 1), held(6, 5)), 0, 0.32], [thump(0.8, 80, 34, 0.5), 0, 0.7]]); },
  doorThud: (r) => mix(1.3, [[thump(1.1, 78, 30, 0.7), 0, 1], [mul(lp(noise(0.8, r, 'brown'), 400), ad(0.002, 0.5)), 0, 0.7], [mul(bp(crackle(1.0, r, 90, { len: 0.004 }), 1500, 1), ad(0.01, 0.8)), 0.05, 0.4]]),
  // light coming out: voices stacking up into one great chord
  doorOpen: (r) => { const d = 7, out = buf(d);
    for (const [m, at] of [[38, 0], [50, 0], [57, 0.1], [62, 0.25], [66, 0.7], [69, 1.1], [74, 1.6]]) add(out, mul(formant(saws(d - at, midi(m), r, 3, 0.008, { vib: 0.01, vd: 0.8 }), [[760, 1], [1150, 0.5], [2800, 0.22]], 5), swell(1.5, 4.2)), at, 0.2);
    add(out, arp([74, 78, 81, 86, 90, 93, 98], 0.14, 4, 2.4, 0.28), 1.5); add(out, twinkle(r, 5, 30, 2600, 8000, 3.4), 1.0, 0.1); add(out, thump(1.2, 60, 32, 0.9), 0.1, 0.5);
    return out; },
  // the painted eye: two low notes that do not fit together, and a cold breath
  eyeOpen: (r) => { const d = 5.2;
    return mix(d, [[mul(lp(saws(d, midi(26), r, 4, 0.015), 320), swell(1.5, 3.2)), 0, 0.7], [mul(lp(saws(d, midi(32), r, 3, 0.02), 460), swell(1.8, 2.8)), 0, 0.42], [mul(bp(noise(d, r), glide(480, 2400, 2.5), 6), swell(2.2, 2.0)), 0, 0.32], [bell(3.4, midi(49), 2.8, 1.41, 3), 0.1, 0.16]]); },
  // a whisper, two voices not quite together: "if it cannot end, it cannot be lost"
  eyeWhisper: (r) => { const d = 4.2, out = buf(d);
    const say = (t0, len, f1, f2, g, stop) => { for (const [dt, k, q] of [[0, 1, 1], [0.045, 0.82, 0.6]]) { const n = noise(len, r); add(out, mul(formant(n, [[f1 * k, 1], [f2 * k, 0.8], [3100 * k, 0.35]], 7), ahr(0.04, len * 0.35, len * 0.55)), t0 + dt, g * q); } if (stop) add(out, mul(hp(noise(0.06, r), 3200), ad(0.001, 0.03)), t0 + len * 0.92, 0.12); };
    const I = [400, 1990], AE = [660, 1720], O = [570, 860], E = [530, 1840], EE = [290, 2280];
    say(0.10, 0.24, ...I, 0.8); say(0.36, 0.2, ...I, 0.8, 1); say(0.62, 0.26, ...AE, 1); say(0.88, 0.3, ...O, 1, 1); say(1.24, 0.62, ...E, 1.1);
    say(2.05, 0.2, ...I, 0.8, 1); say(2.3, 0.26, ...AE, 1); say(2.56, 0.3, ...O, 1, 1); say(2.9, 0.26, ...EE, 0.9); say(3.2, 0.42, ...O, 1.1);
    add(out, mul(bp(noise(0.3, r), 5600, 2), ahr(0.05, 0.08, 0.16)), 3.5, 0.5); add(out, mul(hp(noise(0.07, r), 3200), ad(0.001, 0.04)), 3.78, 0.2);
    return out; },
  eyeShut: (r) => mix(1.2, [[thump(0.8, 90, 36, 0.45), 0, 0.7], [mul(bp(noise(0.5, r), glide(2600, 300, 0.4), 2), ad(0.004, 0.3)), 0, 0.4]]),
  // the stones' hum, all day and all night: a fifth and its octave, beating slowly against itself
  amb_hum: (r) => { const d = 9.5, sw = (f, p) => t => 0.72 + 0.28 * Math.sin(TAU * f * t + p);
    return loopify(norm(mix(d, [[mul(osc(d, midi(38)), sw(0.11, 0)), 0, 0.5], [mul(osc(d, midi(38) * 1.004), sw(0.17, 1)), 0, 0.35], [mul(osc(d, midi(45)), sw(0.13, 2)), 0, 0.42], [mul(osc(d, midi(50)), sw(0.21, 4)), 0, 0.34], [mul(osc(d, midi(54)), sw(0.09, 1.5)), 0, 0.2], [mul(osc(d, midi(62) * 1.002), sw(0.15, 3)), 0, 0.12],
      [mul(formant(saws(d, midi(50), r, 3, 0.006), [[500, 1], [900, 0.4]], 6), sw(0.1, 5)), 0, 0.3]]), 0.7), 1.5); }
});
// (the weapons' sounds, the storm bird's and the dragon's have files of their own)
const TOOLS = { N, osc, saws, fm, noise, crackle, pluck, modes, lp, hp, bp, formant, mul, add, drive, buf, mix, bell, twinkle, whoosh, thump, arp, voice, midi, glide, pts, ad, ahd, swell, ahr, loopify, norm };
Object.assign(S, armSounds(TOOLS), rocSounds(TOOLS), dragonSounds(TOOLS), lakeSounds(TOOLS));
const LOOPS = new Set(['boardHum', 'larkHum', ...DRAGON_LOOPS]);
const VERSIONS = { stoneSing: 1, stoneTap: 2, veinPulse: 1, gemLight: 1, doorRumble: 1, doorThud: 1, doorOpen: 1, eyeOpen: 1, eyeWhisper: 1, eyeShut: 1, amb_hum: 1, acornGive: 1, oakGrow: 1, timeLapse: 1, threadTied: 1, oakReveal: 1, armorLegend: 1, armorEpic: 1, armorFused: 1, chestOpen: 1, gearStand: 1, fuseGo: 1, armorRare: 2, armorDrop: 2, gearShieldUp: 1, larkHum: 1, larkWake: 1, larkIn: 1, larkOut: 1, larkHonk: 1, larkCall: 1, larkArrive: 2, ringsDone: 1, boardHum: 1, boardBuild: 1, boardFloat: 1, boardCrouch: 1, boardOn: 2, boardOff: 2, boardBoost: 2, boardWinded: 1, aegisRumble: 1, aegisRise: 1, aegisEye: 1, hexWall: 1, lanceCharge: 2, lanceThrust: 2, shieldRush: 1, shieldBlock: 3, aegisShock: 1, hexThrow: 3, hexBurst: 3, beamCharge: 1, eyeBeam: 1, lanceSweep: 2, thrusters: 1, overload: 1, breach: 1, powerDown: 1, holo: 1, byteChirp: 4, byteScan: 1, memory: 1, lockOn: 2, laser: 3, mgrowl: 2, blink: 2, pixelBurst: 2, glitch: 3, servo: 2, robotDown: 2, clank: 4, alert: 2, cellStart: 1, cellSet: 1, relayRing: 2, relayOn: 1, cityLit: 1, i_arp: 2, i_lead: 3, i_sub: 2, i_hat: 3, i_clap: 2, i_dkick: 1, carPass: 3, amb_city: 1, i_harp: 3, i_lute: 3, i_bass: 2, i_flute: 3, i_pad: 2, i_choir: 2, i_bell: 2, i_strings: 2, i_brass: 2, bird: 4, blip: 5, amb_wind: 1, amb_leaves: 1, amb_water: 1, amb_fall: 1, amb_crickets: 1, amb_gloom: 1, restore: 1, choir: 1, kingDrone: 1, heartTaken: 1, gloomBurst: 1, rift: 1, seedFound: 2, questDone: 1, questStart: 1, discover: 1, rest: 1, wake: 1, roar: 2, crash: 2, collapse: 1, i_kick: 2, i_frame: 2, i_taiko: 2, i_shaker: 3, i_rim: 2, i_cymbal: 1, harpPluck: 2, harpSing: 1, songOfIsles: 1, ariaStart: 1, ariaSet: 1, gust: 2, bolt: 2, fallAway: 2, step: 6, hoof: 5, hit: 4, swing: 4, owl: 1 };
Object.assign(VERSIONS, ARM_VERSIONS, ROC_VERSIONS, DRAGON_VERSIONS, LAKE_VERSIONS, BEETLE_VERSIONS); LATER.lake = Object.keys(LAKE_VERSIONS); LATER.beetle = Object.keys(BEETLE_VERSIONS);
// (everything that is cooked when the page opens, and what can wait until it is needed)
const WAITS = new Set(Object.values(LATER).flat());
export const NAMES = Object.keys(S).filter(n => !WAITS.has(n));
export { LATER };
export function cook(name, sr = 32000) {
  SR = sr;
  const n = VERSIONS[name] ?? 3, out = [];
  for (let v = 0; v < n; v++) { const r = rng(hash(name) + v * 7919); let x = S[name](r, v); if (!name.startsWith('amb_') && !LOOPS.has(name)) x = edges(x); out.push(norm(x, name.startsWith('i_') ? 0.8 : 0.9)); }
  return out;
}
// as a Worker: cook what is asked, in order, and send each back as soon as it is ready
if (typeof self !== 'undefined' && typeof window === 'undefined' && typeof self.postMessage === 'function') {
  self.onmessage = (e) => {
    const { list, sr } = e.data;
    for (const name of list) { if (!S[name]) continue; const v = cook(name, sr); self.postMessage({ name, v }, v.map(a => a.buffer)); }
    self.postMessage({ done: true });
  };
}
