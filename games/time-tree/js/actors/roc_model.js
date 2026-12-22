// The Storm Roc. While the Gloom's thorn is in her breast she is Mournwing, the Storm that Weeps: a bird as big as a
// house, her feathers the colour of a thunderhead, a mane that rises when she is angry, lightning in her wings and burning
// tears. Freed she is Halcyon, the first kingfisher of the world: sea blue above, copper below, a white
// throat, and gold where the tears ran.
// One body with two coats of colour: `pure` lets her own spread from her breast out to the tips of her wings. Every
// feather of the wings and the tail is a piece of its own that moves with the bones, so the wings really fold.
// The fight drives her through `a` (listed in the constructor); the body works out the rest.
import { THREE, worldMat, glowMat, tubeGeo, merge, clamp, lerp, damp, smooth, TAU } from '../core/engine.js';
import { rng } from '../core/noise.js';

const V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, C = (h) => new THREE.Color(h);
const _v = new V(), _w = new V(), _x = new V(), _d = new V(), _n = new V(), _p = new V(), _m = new THREE.Matrix4(), _q = new Q(), _e = new THREE.Euler(), DOWN = new V(0, -1, 0);

// ---------- the two coats: [the storm's, her own] ----------
export const COAT = {
  back: ['#2c2456', '#0c7fb4'], back2: ['#463a86', '#25bfe0'], wing: ['#241d48', '#0a6298'], tip: ['#15102c', '#083e6c'], edge: ['#6f59c8', '#5fd8ee'],
  breast: ['#5a4f8a', '#ec7f33'], belly: ['#7a6fac', '#f7b36c'], throat: ['#9d94cc', '#fff3dc'], under: ['#4f4580', '#f2a058'],
  beak: ['#1c172c', '#2a3244'], beak2: ['#2e2548', '#e8703a'], leg: ['#40355c', '#ff7a38'], claw: ['#0e0a18', '#33262a'], cloud: ['#4a3d78', '#ffffff'], cloud2: ['#7466b0', '#e8f8ff']
};
const PAL = {}; for (const k in COAT) PAL[k] = COAT[k].map(C);
const mixPal = (a, b, k) => [0, 1].map(i => PAL[a][i].clone().lerp(PAL[b][i], k));

// a material with both coats in it. Each point knows its colour in either coat (`color`, `color2`), how far from the
// heart it is and its tone (`inst`), and where on a feather it lies (`tip`: along it, and how near the shaft)
function coat(o, u) {
  const m = worldMat(Object.assign({ vc: true }, o)), base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + '|coat';
  m.onBeforeCompile = (sh) => {
    base(sh); sh.uniforms.uPure = u.uPure; sh.uniforms.uZap = u.uZap; sh.uniforms.uHurt = u.uHurt;
    sh.vertexShader = 'attribute vec3 color2; attribute vec2 inst; attribute vec2 tip; uniform float uPure; varying vec3 vCoat;\n' + sh.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
      vCoat = vec3(smoothstep(0., 0.2, uPure * 1.2 - inst.x), tip.x, tip.y);
      vColor.rgb = mix(vColor.rgb, color2, vCoat.x) * inst.y * (0.78 + 0.44 * tip.x);`);
    sh.fragmentShader = 'uniform float uZap; uniform float uHurt; varying vec3 vCoat;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float storm = 1. - vCoat.x, front = vCoat.x * storm * 4., run = tt_noise(vec2(vCoat.y * 5. - uTime * 7., vWP.x * 0.7 + vWP.z * 0.5 + vWP.y));
        // (lightning runs along the shafts of her feathers, the edges light up before a strike)
        totalEmissiveRadiance += vec3(0.62, 0.36, 1.) * storm * (vCoat.z * (0.1 + uZap * 1.9) * (0.25 + 1.1 * run) + smoothstep(0.8, 1., vCoat.y) * uZap * 0.55 + uZap * 0.05);
        totalEmissiveRadiance += vec3(1.7, 1.15, 0.4) * front + diffuseColor.rgb * vCoat.x * 0.1 + vec3(0.95, 0.85, 1.) * uHurt; }`);
  };
  return m;
}
// paint a geometry in both coats: pick(point, normal) gives a pair of colours; far: how far from the heart (0..1)
function dress(g, pick, far = 0.2, tone = 1) {
  if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, n = g.attributes.normal, N = p.count, a = new Float32Array(N * 3), b = new Float32Array(N * 3), inst = new Float32Array(N * 2), tip = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    _p.fromBufferAttribute(p, i); _n.fromBufferAttribute(n, i); const c = pick(_p, _n); c[0].toArray(a, i * 3); c[1].toArray(b, i * 3);
    inst[i * 2] = typeof far === 'function' ? far(_p) : far; inst[i * 2 + 1] = tone; tip[i * 2] = 0.5; tip[i * 2 + 1] = 0;
  }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', p); r.setAttribute('normal', n);
  r.setAttribute('color', new THREE.BufferAttribute(a, 3)); r.setAttribute('color2', new THREE.BufferAttribute(b, 3)); r.setAttribute('inst', new THREE.BufferAttribute(inst, 2)); r.setAttribute('tip', new THREE.BufferAttribute(tip, 2)); return r;
}
const plain = (k) => () => PAL[k];

// ---------- one feather ----------
// it lies along +Z from its root, flat in XZ, one long and one wide (the instance makes it its size). `pick(t, x)`:
// the pair of colours at t along it and x across it (-1..1); null: the colours come with each instance
function featherGeo(pick, { n = 8, round = 0.4, droop = 0.07, cup = 0.05, root = 0.4 } = {}) {
  const X = [-1, -0.55, -0.07, 0.07, 0.55, 1], pos = [], col = [], col2 = [], tip = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, e = clamp((t - (1 - round)) / round, 0, 1), hw = 0.5 * Math.min(1, root + t * 2.6) * Math.sqrt(Math.max(0.0004, 1 - Math.pow(e, 2.3)));
    for (const x of X) { const s = Math.abs(x) < 0.1 ? 1 : 0; pos.push(x * hw, (s ? 0.018 : 0) - cup * x * x - droop * t * t, t); tip.push(t, s); if (pick) { const c = pick(t, x); col.push(c[0].r, c[0].g, c[0].b); col2.push(c[1].r, c[1].g, c[1].b); } }
  }
  const W = X.length; for (let i = 0; i < n; i++) for (let j = 0; j < W - 1; j++) { const a = i * W + j; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (pick) { g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('color2', new THREE.Float32BufferAttribute(col2, 3)); }
  return g;
}
const two = (f) => { const cache = new Map(); return (t, x) => { const k = t.toFixed(3) + x; if (!cache.has(k)) cache.set(k, f(t, x)); return cache.get(k); }; };

// ---------- the shape of her body: a spine of rings, from the tail to the neck ----------
// [where along it, height, z, half width, half height]
const SPINE = [[0, 3.42, -2.95, 0.22, 0.18], [0.14, 3.36, -2.3, 0.7, 0.55], [0.33, 3.24, -1.25, 1.26, 1.1], [0.54, 3.35, 0, 1.62, 1.55], [0.72, 3.72, 1.05, 1.62, 1.62], [0.87, 4.32, 1.78, 1.3, 1.26], [1, 4.98, 2.2, 1.0, 0.94]];
function spineAt(t, o) {
  let i = 0; while (i < SPINE.length - 2 && t > SPINE[i + 1][0]) i++;
  const a = SPINE[Math.max(0, i - 1)], b = SPINE[i], c = SPINE[i + 1], d = SPINE[Math.min(SPINE.length - 1, i + 2)], u = clamp((t - b[0]) / (c[0] - b[0]), 0, 1), u2 = u * u, u3 = u2 * u;
  for (let k = 1; k < 5; k++) o[k] = 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u3);
  return o;
}
const _s0 = [], _s1 = [], _s2 = [];
// a point on her skin (and the way out of it, and the way forward along it): f 0 = her left side, PI/2 = her back
function skinAt(t, f, out, nor, fwd) {
  spineAt(t, _s0); spineAt(Math.max(0, t - 0.01), _s1); spineAt(Math.min(1, t + 0.01), _s2);
  const ty = _s2[1] - _s1[1], tz = _s2[2] - _s1[2], l = Math.hypot(ty, tz) || 1, uy = tz / l, uz = -ty / l, c = Math.cos(f), s = Math.sin(f);
  out.set(c * _s0[3], _s0[1] + uy * s * _s0[4], _s0[2] + uz * s * _s0[4]);
  if (nor) nor.set(c / _s0[3], uy * s / _s0[4], uz * s / _s0[4]).normalize(); if (fwd) fwd.set(0, ty / l, tz / l);
  return out;
}
// her colours at a spot on her body: blue back with a bright stripe down it, copper breast, paler belly, white throat
function skinCol(t, f) {
  const up = Math.sin(f), k = smooth(-0.12, 0.34, up - smooth(0.55, 0.95, t) * 0.22), stripe = smooth(0.72, 0.99, up) * smooth(1, 0.8, t);
  const top = mixPal('back', 'back2', stripe * 0.9 + 0.1), low = mixPal('belly', 'breast', smooth(0.35, 0.75, t)), th = smooth(0.86, 0.97, t) * smooth(0.25, -0.2, up);
  return [0, 1].map(i => low[i].clone().lerp(PAL.throat[i], th).lerp(top[i], k));
}

// ---------- the wing's bones ----------
const LU = 2.5, LF = 3.3, LH = 2.5, SHOULDER = [1.4, 4.42, 0.72], HIPS = [0, 3.1, -0.2], THIGH = 1.4, SHANK = 1.6;
// turn two axes a, b by an angle in the plane they span
function turn(a, b, th) { const c = Math.cos(th), s = Math.sin(th), ax = a.x, ay = a.y, az = a.z; a.set(ax * c + b.x * s, ay * c + b.y * s, az * c + b.z * s); b.set(b.x * c - ax * s, b.y * c - ay * s, b.z * c - az * s); }
// every feather of one wing: which bone it grows from, where on it, which way it points spread and folded, its size,
// how far above (or below) the bone it lies, and how much it bends with the air
function wingFeathers() {
  const F = { flight: [], cover: [], under: [] }, row = (list, n, f) => { for (let i = 0; i < n; i++) list.push(f(n > 1 ? i / (n - 1) : 0, i)); };
  row(F.flight, 10, (u, i) => ({ b: 2, u: 0.06 + u * 0.94, as: lerp(-1.42, -0.2, Math.pow(u, 1.15)), af: lerp(-1.6, -1.72, u), len: 3.0 + 1.35 * Math.sin(Math.min(1, u * 1.25) * PI / 2) - smooth(0.75, 1, u) * 0.55, w: 0.74 - u * 0.16, off: 0.012 * i, roll: 0.16, wt: 0.5 + u * 0.8 }));
  row(F.flight, 12, (u, i) => ({ b: 1, u: 0.02 + u * 0.95, as: lerp(-1.66, -1.48, u), af: -1.66, len: 2.75 + 0.25 * u, w: 0.72, off: -0.012 * (12 - i), roll: 0.16, wt: 0.35 + u * 0.15 }));
  row(F.flight, 5, (u, i) => ({ b: 0, u: 0.25 + u * 0.72, as: -1.7, af: -1.68, len: 2.1 + 0.55 * u, w: 0.78, off: -0.012 * (18 - i), roll: 0.16, wt: 0.2 }));
  // (four rows over the bones, each starting further forward than the one behind it; the first folds round the front edge)
  for (const [n, len, off, w, fwd, up] of [[20, 1.75, 0.13, 0.68, -0.05, 0.05], [21, 1.25, 0.25, 0.6, 0.12, 0.05], [23, 0.92, 0.33, 0.52, 0.34, 0.02], [25, 0.62, 0.17, 0.46, 0.5, 0.42]]) row(F.cover, n, (u, i) => {
    const k = u * 2.95 + 0.02, b = Math.min(2, Math.floor(k)), q = k - b, thin = b === 0 ? 1 : b === 1 ? 1 - q * 0.22 : 0.78 - q * 0.42, as = b === 0 ? lerp(-1.72, -1.66, q) : b === 1 ? lerp(-1.64, -1.44, q) : lerp(-1.4, -0.42, q);
    return { b, u: q, as, af: b === 2 ? -1.68 : -1.64, len: len * (b === 2 ? 1.02 - q * 0.3 : b === 0 ? 0.88 + q * 0.12 : 1), w: w * (b === 2 ? 0.88 : 1), off: off * thin + i * 0.002, fwd: fwd * thin, roll: 0.08, wt: b * 0.12, up };
  });
  row(F.under, 17, (u) => { const k = u * 2.9 + 0.05, b = Math.min(2, Math.floor(k)), q = k - b; return { b, u: q, as: b === 0 ? -1.68 : b === 1 ? lerp(-1.64, -1.46, q) : lerp(-1.4, -0.5, q), af: -1.66, len: b === 2 ? 1.5 : 1.7, w: 0.76, off: -0.13, roll: 0.1, wt: b * 0.1, down: 1 }; });
  return F;
}

export class RocModel {
  constructor() {
    const root = this.root = new THREE.Group(), body = this.body = new THREE.Group(), inn = this.inn = new THREE.Group(), R = rng(41);
    root.add(body); body.position.set(...HIPS); inn.position.set(-HIPS[0], -HIPS[1], -HIPS[2]); body.add(inn);
    const u = this.u = { uPure: { value: 0 }, uZap: { value: 0 }, uHurt: { value: 0 } };
    const M = this.mats = {
      skin: coat({ wrap: 0.45, rim: 0.9, see: true }, u), quill: coat({ wrap: 0.5, rim: 0.7, double: true, see: true }, u), horn: coat({ wrap: 0.4, rim: 1.2 }, u),
      vein: glowMat('#b07cff', { k: 2.2, add: true, opacity: 1, double: true }), eye: glowMat('#c9a0ff', { k: 2.4 }), iris: worldMat({ color: '#1a1420', rim: 1.4, wrap: 0.6 }), spark: glowMat('#ffffff', { k: 2 }),
      tear: glowMat('#c9a4ff', { k: 2.4, double: true }), thorn: worldMat({ color: '#120a1a', rim: 1.6, emissive: '#7a1ab8', ei: 0.35, flat: true }), thornGlow: glowMat('#ff4fd8', { k: 2.4, add: true, opacity: 0.9, double: true })
    };
    const mesh = (g, m, par = inn, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = false; par.add(o); return o; };

    // ---------- the body: her skin, and rows of small feathers lying over it like tiles ----------
    {
      const NU = 26, NV = 28, pos = [], idx = [], c1 = [], c2 = [], inst = [], tip = [];
      for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const t = i / NU, f = j / NV * TAU; skinAt(t, f, _v); pos.push(_v.x, _v.y, _v.z); const c = skinCol(t, f); c1.push(c[0].r, c[0].g, c[0].b); c2.push(c[1].r, c[1].g, c[1].b); inst.push(clamp(_v.distanceTo(_w.set(0, 3.8, 2.2)) / 14, 0, 1), 0.86); tip.push(0.4, 0); }
      const W = NV + 1; for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * W + j; idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c1, 3)); g.setAttribute('color2', new THREE.Float32BufferAttribute(c2, 3)); g.setAttribute('inst', new THREE.Float32BufferAttribute(inst, 2)); g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 2)); g.setIndex(idx); g.computeVertexNormals();
      mesh(g, M.skin);
      const list = []; for (let r = 0; r < 13; r++) { const t = 0.965 - r * 0.07, n = Math.round(lerp(11, 21, Math.sin(clamp(t, 0.1, 1) * PI * 0.86))); for (let k = 0; k < n; k++) list.push([t + (R() - 0.5) * 0.012, (k + (r % 2) * 0.5) / n * TAU]); }
      const fg = featherGeo(null, { n: 5, round: 0.62, droop: 0.05, cup: 0.1, root: 0.62 }), N = list.length, a = new Float32Array(N * 3), b = new Float32Array(N * 3), at = new Float32Array(N * 2), im = new THREE.InstancedMesh(fg, M.quill, N);
      list.forEach(([t, f], i) => {
        skinAt(t, f, _p, _n, _d); const c = skinCol(clamp(t - 0.02, 0, 1), f), s = 1 + R() * 0.12, belly = Math.sin(f) < -0.2 ? 0.9 : 1; c[0].toArray(a, i * 3); c[1].toArray(b, i * 3); at[i * 2] = clamp(_p.distanceTo(_w.set(0, 3.8, 2.2)) / 14, 0, 1); at[i * 2 + 1] = 0.94 + R() * 0.16;
        // (each lies back along the skin, its tip a little off it)
        skinAt(Math.max(0, t - 0.06), f, _d).sub(_p).normalize().addScaledVector(_n, 0.16).normalize(); _x.crossVectors(_n, _d).normalize(); _n.crossVectors(_d, _x); _m.makeBasis(_x.multiplyScalar(0.92 * s * belly), _n.multiplyScalar(0.8), _d.multiplyScalar(1.0 * s)); _m.setPosition(_p); im.setMatrixAt(i, _m);
      });
      fg.setAttribute('color', new THREE.InstancedBufferAttribute(a, 3)); fg.setAttribute('color2', new THREE.InstancedBufferAttribute(b, 3)); fg.setAttribute('inst', new THREE.InstancedBufferAttribute(at, 2)); im.castShadow = true; im.frustumCulled = false; inn.add(im); this.scales = im;
    }

    // ---------- the wings ----------
    const F = wingFeathers(), wingAt = (b, uu) => clamp((1.2 + (b === 0 ? LU * uu : b === 1 ? LU + LF * uu : LU + LF + LH * uu)) / 14, 0, 1);
    const flightCol = two((t, x) => { const e = smooth(0.5, 1, Math.abs(x)), base = mixPal('wing', 'back', smooth(0.7, 0.1, t)); return [0, 1].map(i => base[i].clone().lerp(PAL.tip[i], smooth(0.55, 1, t) * 0.8).lerp(PAL.edge[i], x > 0 ? e * 0.55 * (1 - smooth(0.7, 1, t) * 0.6) : e * 0.18)); });
    const coverCol = two((t, x) => { const base = mixPal('back', 'back2', 0.25 + 0.3 * smooth(0.2, 0.9, t)), spot = smooth(0.62, 0.86, t) * (1 - smooth(0.0, 0.75, Math.abs(x))); return [0, 1].map(i => base[i].clone().lerp(PAL.edge[i], spot * (i ? 0.85 : 0.35))); });
    const underCol = two((t) => [0, 1].map(i => PAL.under[i].clone().lerp(PAL.belly[i], smooth(0.4, 1, t) * 0.7)));
    this.fans = [['flight', flightCol, { n: 9, round: 0.34, droop: 0.05 }], ['cover', coverCol, { n: 5, round: 0.55, droop: 0.05, cup: 0.08, root: 0.55 }], ['under', underCol, { n: 5, round: 0.5, droop: 0.05, cup: 0.06, root: 0.55 }]].map(([k, pick, o]) => {
      const L = [...F[k].map(f => ({ ...f, k: 0 })), ...F[k].map(f => ({ ...f, k: 1 }))], g = featherGeo(pick, o), at = new Float32Array(L.length * 2); L.forEach((f, i) => { at[i * 2] = wingAt(f.b, f.u); at[i * 2 + 1] = 0.93 + R() * 0.14; });
      g.setAttribute('inst', new THREE.InstancedBufferAttribute(at, 2)); const im = new THREE.InstancedMesh(g, M.quill, L.length); im.frustumCulled = false; im.castShadow = true; inn.add(im); return { im, L };
    });
    const bone = (r0, r1) => dress(tubeGeo([[0, 0, -0.02, r0 * 0.8], [0, 0, 0.12, r0], [0, 0, 0.55, lerp(r0, r1, 0.5)], [0, 0, 0.95, r1], [0, 0, 1.02, r1 * 0.6]], 9), (p, n) => (n.y > -0.1 ? PAL.back2 : PAL.under), 0.3);
    const veinGeo = (seed) => { const Rv = rng(seed), parts = []; for (const y of [1, -1]) for (let q = 0; q < 2; q++) { const pts = []; for (let i = 0; i <= 7; i++) pts.push([(Rv() - 0.5) * 0.42 - (q ? 0.55 : 0.05), y * (q ? 0.3 : 0.42), i / 7, 0.028 * (1 - Math.abs(i / 7 - 0.5) * 1.2) + 0.006]); parts.push(tubeGeo(pts, 4)); } return merge(parts); };
    this.wings = [0, 1].map(k => ({ s: k ? -1 : 1, bones: [[0.4, 0.33], [0.32, 0.24], [0.23, 0.08]].map(([a, b], i) => { const m = mesh(bone(a, b), M.skin); m.matrixAutoUpdate = false; m.frustumCulled = false; const v = mesh(veinGeo(k * 7 + i + 3), M.vein, inn, false); v.matrixAutoUpdate = false; v.frustumCulled = false; return { m, v }; }), fr: [0, 1, 2].map(() => ({ o: new V(), f: new V(), n: new V(), p0: new V(), p1: new V() })), tip: new V() }));

    // ---------- the tail ----------
    {
      const g = featherGeo(two((t, x) => { const c = flightCol(t, x), e = smooth(0.82, 0.9, t) * (1 - smooth(0.93, 1, t)); return [c[0].clone().lerp(PAL.edge[0], e * 0.5), c[1].clone().lerp(PAL.edge[1], e * 0.8)]; }), { n: 8, round: 0.3, droop: 0.02 }), n = 9, at = new Float32Array(n * 2); for (let i = 0; i < n; i++) { at[i * 2] = 0.45; at[i * 2 + 1] = 0.95 + (i % 2) * 0.08; }
      g.setAttribute('inst', new THREE.InstancedBufferAttribute(at, 2)); this.tail = new THREE.InstancedMesh(g, M.quill, n); this.tail.castShadow = true; this.tail.frustumCulled = false; inn.add(this.tail);
    }

    // ---------- the mane: long feathers round her neck and shoulders that rise when she is angry ----------
    {
      this.manes = []; for (const [t, n, len, w] of [[0.99, 17, 1.05, 0.46], [0.95, 19, 1.35, 0.54], [0.905, 21, 1.6, 0.6], [0.855, 21, 1.7, 0.64]]) for (let k = 0; k < n; k++) { const f = -PI / 2 + (k + (this.manes.length % 2) * 0.5 + 0.25) / n * TAU, front = Math.max(0, -Math.sin(f)), q = { t, f, len: len * (1 - front * 0.42) * (0.9 + R() * 0.2), w, ph: R() * TAU, up: 0.8 + R() * 0.4 }; skinAt(t, f, _v, _n); q.p = _v.clone().addScaledVector(_n, 0.04); q.n = _n.clone(); q.d = skinAt(t - 0.07, f, new V()).sub(_v).normalize(); this.manes.push(q); }
      const N = this.manes.length, g = featherGeo(two((t, x) => { const e = smooth(0.35, 1, Math.abs(x)) * 0.5 + smooth(0.7, 1, t) * 0.5, c = mixPal('back', 'cloud2', 0.12 + 0.3 * t); return [c[0].clone().lerp(PAL.edge[0], e * 0.6), PAL.cloud[1].clone().lerp(PAL.cloud2[1], smooth(0.4, 1, t)).lerp(PAL.edge[1], e * 0.35)]; }), { n: 6, round: 0.6, droop: 0.12, cup: 0.07, root: 0.5 }), at = new Float32Array(N * 2); for (let i = 0; i < N; i++) { at[i * 2] = 0.05; at[i * 2 + 1] = 0.9 + R() * 0.2; }
      g.setAttribute('inst', new THREE.InstancedBufferAttribute(at, 2)); this.mane = new THREE.InstancedMesh(g, M.quill, N); this.mane.castShadow = true; this.mane.frustumCulled = false; inn.add(this.mane);
      // (and three rows on the neck itself, that turn with it)
      this.collars = []; for (const [y, z, r, n, len] of [[0.28, 0.13, 0.95, 17, 1.0], [0.6, 0.31, 0.93, 17, 0.9], [0.9, 0.48, 0.9, 16, 0.8]]) for (let k = 0; k < n; k++) { const f = (k + (y > 0.5 && y < 0.7 ? 0.5 : 0)) / n * TAU, nn = new V(Math.cos(f), Math.sin(f) * -0.55, Math.sin(f) * 0.83).normalize(); this.collars.push({ p: new V(nn.x * r, y + nn.y * r, z + nn.z * r), n: nn, d: new V(0, -0.83, -0.55), len: len * (0.9 + R() * 0.2), w: 0.44, ph: R() * TAU, up: 0.7 + R() * 0.3 }); }
      const g2 = g.clone(), n2 = this.collars.length, a2 = new Float32Array(n2 * 2); for (let i = 0; i < n2; i++) { a2[i * 2] = 0.06; a2[i * 2 + 1] = 0.92 + R() * 0.18; } g2.setAttribute('inst', new THREE.InstancedBufferAttribute(a2, 2)); this.collar = new THREE.InstancedMesh(g2, M.quill, n2); this.collar.castShadow = true; this.collar.frustumCulled = false;
    }

    // ---------- the neck and the head ----------
    const neck = this.neck = new THREE.Group(); neck.position.set(0, 4.72, 1.98); inn.add(neck); neck.add(this.collar);
    mesh(dress(tubeGeo([[0, -0.3, -0.25, 1.02], [0, 0.35, 0.18, 0.98], [0, 0.95, 0.52, 0.9]], 18), (p, n) => (n.z > 0.1 || n.y < -0.3 ? PAL.throat : PAL.back), 0.1), M.skin, neck);
    const head = this.head = new THREE.Group(); head.position.set(0, 1.12, 0.62); neck.add(head);
    {
      // the skull: a blue cap, copper cheeks, a white throat and a white patch behind each cheek
      const g = new THREE.SphereGeometry(1, 34, 26); g.scale(0.98, 0.95, 1.2); g.translate(0, 0.1, 0.12); g.computeVertexNormals();
      mesh(dress(g, (p) => { const cap = smooth(0.3, 0.52, p.y + p.z * 0.1), cheek = smooth(-0.35, -0.1, p.y) * smooth(-0.75, -0.35, p.z), patch = smooth(-0.35, -0.6, p.z) * smooth(0.5, 0.2, p.y); return [0, 1].map(i => PAL.throat[i].clone().lerp(PAL.breast[i], cheek).lerp(PAL.throat[i], patch * 0.9).lerp(mixPal('back', 'back2', 0.3)[i], cap)); }, 0.13), M.skin, head);
      // small bright spots over the cap
      const sp = []; for (let i = 0; i < 26; i++) { const a = R() * TAU, r = 0.15 + R() * 0.62, y = Math.sqrt(Math.max(0, 1 - r * r)), s = new THREE.SphereGeometry(0.055, 6, 5); s.scale(1, 0.3, 1.5); s.translate(Math.cos(a) * r * 0.98, 0.1 + y * 0.955, 0.02 + Math.sin(a) * r * 1.2); sp.push(s); }
      mesh(dress(merge(sp), plain('edge'), 0.14), M.skin, head, false);
      // the beak: a dagger as long as Sprig is tall, twice over; the lower half opens
      const half = (low) => { const g2 = tubeGeo([[0, 0, 0.75, 0.5], [0, -0.01, 1.25, 0.42], [0, -0.03, 2.0, 0.29], [0, -0.07, 2.8, 0.15], [0, -0.11, 3.4, 0.02]].map(p => [p[0], p[1], p[2], p[3]]), 12); const p = g2.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * 0.82); p.setY(i, low ? Math.min(0, y) * 0.62 : (y > 0 ? y * 0.86 : y * 0.06)); } g2.computeVertexNormals(); return g2; };
      const up = half(false); up.translate(0, 0.02, 0); mesh(dress(up, (p) => mixPal('beak2', 'beak', smooth(1.0, 1.5, p.z)), 0.16), M.horn, head);
      this.jaw = new THREE.Group(); this.jaw.position.set(0, -0.04, 0.7); head.add(this.jaw); const lo = half(true); lo.scale(0.94, 1, 0.95); lo.translate(0, 0, -0.68); mesh(dress(lo, (p) => mixPal('beak2', 'beak', smooth(0.5, 1.6, p.z)), 0.16), M.horn, this.jaw);
      mesh(dress(new THREE.SphereGeometry(0.4, 12, 8).scale(0.95, 0.5, 0.9).translate(0, -0.02, 0.35), plain('beak2'), 0.16), M.horn, this.jaw);
      // the eyes: burning while the Gloom is in her, big and dark and kind when it is gone; the brows say how she feels
      this.eyes = []; for (const s of [1, -1]) {
        const e = new THREE.Group(); e.position.set(s * 0.82, 0.3, 0.72); e.rotation.set(0, s * 0.92, 0); head.add(e);
        const rim = new THREE.TorusGeometry(0.27, 0.055, 8, 22); mesh(dress(rim, plain('beak'), 0.15), M.horn, e, false);
        const fire = mesh(new THREE.SphereGeometry(0.255, 16, 12).scale(1, 1, 0.55), M.eye, e, false), iris = mesh(new THREE.SphereGeometry(0.255, 16, 12).scale(1, 1, 0.6), M.iris, e, false), gl = mesh(new THREE.SphereGeometry(0.06, 8, 6), M.spark, iris, false); gl.position.set(s * 0.02 + 0.08, 0.1, 0.125);
        const lid = new THREE.Group(); lid.scale.set(1.12, 1.12, 0.72); e.add(lid); const cup = new THREE.Group(); lid.add(cup); mesh(dress(new THREE.SphereGeometry(0.27, 18, 10, 0, TAU, 0, PI / 2), plain('back'), 0.14), M.skin, cup, false);
        this.eyes.push({ g: e, fire, iris, lid, cup, s });
      }
      // the tracks of her tears, from each eye down her cheek and her throat
      const tr = []; for (const s of [1, -1]) for (const o of [0, 1]) { const pts = [], k = o ? 0.8 : 1; for (let i = 0; i <= 8; i++) { const t = i / 8, a = lerp(0.86, 1.42 - o * 0.2, t), y = lerp(0.12, -0.72 * k, t), r = Math.sqrt(Math.max(0.05, 1 - Math.pow((y - 0.1) / 0.95, 2))) + 0.012; pts.push([s * Math.cos(a - 0.35) * r * 0.99, y, Math.sin(a - 0.35) * r * 1.2 + 0.13, (0.055 - t * 0.025) * (o ? 0.6 : 1)]); } tr.push(tubeGeo(pts, 5)); }
      this.tears = mesh(merge(tr), M.tear, head, false);
      // the crest
      const cg = featherGeo(two((t, x) => { const c = mixPal('back2', 'edge', smooth(0.3, 1, t)); return c; }), { n: 6, round: 0.7, droop: -0.12, cup: 0.04, root: 0.5 }), n = 9, at = new Float32Array(n * 2); for (let i = 0; i < n; i++) { at[i * 2] = 0.16; at[i * 2 + 1] = 1; }
      cg.setAttribute('inst', new THREE.InstancedBufferAttribute(at, 2)); this.crest = new THREE.InstancedMesh(cg, M.quill, n); this.crest.castShadow = true; this.crest.frustumCulled = false; head.add(this.crest);
    }

    // ---------- the legs: two bones each, and four toes with claws ----------
    this.legs = [1, -1].map(s => {
      const th = tubeGeo([[0, 0.25, 0, 0.35], [0, 0, 0, 0.62], [0, -0.45, 0, 0.46], [0, -0.92, 0, 0.22], [0, -1.02, 0, 0.12]], 12), sh = tubeGeo([[0, 0.02, 0, 0.15], [0, -0.4, 0, 0.125], [0, -0.96, 0, 0.15], [0, -1.02, 0, 0.1]], 9);
      const thigh = mesh(dress(th, (p, n) => mixPal('breast', 'belly', smooth(0.2, -0.6, p.y)), 0.22), M.skin, root), shank = mesh(dress(sh, plain('leg'), 0.3), M.horn, root), foot = new THREE.Group(); root.add(foot);
      const toes = [[-0.5, 1], [0, 1.12], [0.5, 1], [PI, 0.8]].map(([a, L]) => { const g = new THREE.Group(); g.rotation.set(0, a, 0, 'YXZ'); foot.add(g); mesh(dress(tubeGeo([[0, 0.05, 0, 0.17], [0, 0.1, 0.3 * L, 0.14], [0, 0.02, 0.66 * L, 0.13], [0, -0.02, 0.8 * L, 0.1]], 8), plain('leg'), 0.3), M.horn, g); mesh(dress(tubeGeo([[0, 0, 0.74 * L, 0.11], [0, 0.07, 0.98 * L, 0.08], [0, -0.03, 1.2 * L, 0.045], [0, -0.17, 1.32 * L, 0.006]], 7), plain('claw'), 0.32), M.horn, g); return { g, a }; });
      return { s, thigh, shank, foot, toes, hip: new V(), at: new V(), step: 0 };
    });

    // ---------- lightning over her breast, and the thorn of the black crown it all comes from ----------
    {
      const Rv = rng(9), parts = []; for (let q = 0; q < 9; q++) { let t = 0.8, f = -PI / 2 + 0.18; const pts = [], dt = (Rv() - 0.62) * 0.05, df = (q / 9 - 0.44) * 0.72; for (let i = 0; i <= 8; i++) { skinAt(clamp(t, 0.2, 0.97), f, _v, _n); pts.push([_v.x + _n.x * 0.14, _v.y + _n.y * 0.14, _v.z + _n.z * 0.14, 0.045 * (1 - i / 9) + 0.006]); t += dt + (Rv() - 0.5) * 0.045; f += df * 0.4 + (Rv() - 0.5) * 0.2; } parts.push(tubeGeo(pts, 4)); }
      this.veins = mesh(merge(parts), M.vein, inn, false);
      const g = this.thorn = new THREE.Group(); skinAt(0.8, -PI / 2 + 0.18, _v, _n); g.position.copy(_v).addScaledVector(_n, -0.35); g.quaternion.setFromUnitVectors(new V(0, 1, 0), _n.clone().add(new V(0.18, 0.35, 0)).normalize()); inn.add(g);
      const th = [tubeGeo([[0, -0.3, 0, 0.2], [0.03, 0.4, 0.02, 0.17], [-0.04, 0.95, 0.05, 0.12], [0.08, 1.45, 0.0, 0.065], [0.05, 1.8, 0.04, 0.008]], 5), tubeGeo([[0, 0.75, 0.02, 0.1], [0.28, 1.05, 0.06, 0.06], [0.36, 1.38, 0.02, 0.006]], 5), tubeGeo([[0, 0.5, 0.0, 0.09], [-0.26, 0.72, -0.08, 0.05], [-0.4, 1.02, -0.04, 0.005]], 5)];
      mesh(merge(th), M.thorn, g); const ring = mesh(new THREE.TorusGeometry(0.27, 0.05, 6, 20).rotateX(PI / 2).translate(0, 0.3, 0), M.thornGlow, g, false); this.thornRing = ring;
    }

    // what the fight and the films steer: spread 0 folded .. 1 out; lift: the wing's angle; sweep: swept back; twist: its
    // front edge up; curl: the outer wing up; flap: how hard she beats them, at `rate`; pitch: + nose down; crouch, lie:
    // down on the ground; air: feet off the ground, talon: claws forward; neck, head, jaw, crest, mane, tail; zap: lightning in her feathers
    this.a = { spreadL: 0, spreadR: 0, liftL: 0.12, liftR: 0.12, sweepL: 0, sweepR: 0, twistL: 0, twistR: 0, curlL: 0, curlR: 0, flap: 0, rate: 5, pitch: -0.3, roll: 0, yaw: 0, crouch: 0, lie: 0, air: 0, talon: 0, speed: 0, turn: 0, bob: 1,
      neckP: 0, neckY: 0, headP: 0, headY: 0, headR: 0, jaw: 0, crest: 0.2, fan: 0.15, tailP: 0, mane: 0.35, zap: 0, brow: -0.5, blink: 0, sleepy: 0, thorn: 1, hurt: 0 };
    this.t = 0; this.ph = 0; this.step = 0; this.beats = 0; this.pure = 0; this.setPure(0); this.update(0);
  }

  // 0: the storm's colours, 1: her own (between: her own spread outwards from her breast)
  setPure(k) { this.pure = k; this.u.uPure.value = k; const s = k < 0.5; this.veins.visible = k < 0.12; this.wings.forEach(w => w.bones.forEach(b => { b.v.visible = k < 0.4; })); for (const e of this.eyes) { e.fire.visible = k < 0.3; e.iris.visible = k >= 0.3; } this.mats.tear.color.set(s ? '#c9a4ff' : '#ffd070').multiplyScalar(s ? 2.4 : 1.15); }

  update(dt) {
    const a = this.a, B = this.body; this.t += dt; const t = this.t, was = Math.sin(this.ph); this.ph += dt * a.rate; const fl = Math.sin(this.ph), lag = -Math.cos(this.ph); if (was > -0.6 && fl <= -0.6 && a.flap > 0.2) this.beats++;
    const calm = 1 - clamp(a.flap * 2, 0, 1), br = Math.sin(t * 1.35);
    // the body: breathing, sinking, rising with each beat of the wings
    B.position.y = HIPS[1] + br * 0.05 * calm * a.bob - a.crouch * 1.15 - a.lie * 1.62 - fl * 0.34 * a.flap; B.rotation.set(a.pitch + br * 0.012 * calm, a.yaw, a.roll, 'YXZ');
    // the head stays level while the body tips
    const keep = -(a.pitch) * 0.82; this.neck.rotation.set(a.neckP + br * 0.02 + keep * 0.45, a.neckY, 0, 'YXZ'); this.head.rotation.set(a.headP + keep * 0.55 + Math.sin(t * 0.9) * 0.02, a.headY, a.headR, 'YXZ'); this.jaw.rotation.x = clamp(a.jaw, 0, 1.2) * 0.62;
    for (const e of this.eyes) { const q = Math.max(a.blink, this.blinkT(t)); e.lid.rotation.z = e.s * a.brow * 0.42; e.cup.rotation.x = lerp(-0.72 + Math.abs(a.brow) * 0.42 + a.sleepy * 0.6, 1.35, q); }
    this.wing(0, a.spreadL, a.liftL + fl * a.flap * 0.62, a.sweepL, a.twistL - lag * a.flap * 0.16, a.curlL + lag * a.flap * 0.5, br * calm);
    this.wing(1, a.spreadR, a.liftR + fl * a.flap * 0.62, a.sweepR, a.twistR - lag * a.flap * 0.16, a.curlR + lag * a.flap * 0.5, br * calm);
    for (const w of this.fans) w.im.instanceMatrix.needsUpdate = true;
    // the tail fans out, the crest rises
    const fan = 0.05 + a.fan * 0.15; for (let i = 0; i < 9; i++) { const q = i - 4; this.lay(this.tail, i, _p.set(q * 0.06, 3.46 - Math.abs(q) * 0.018, -2.72), q * fan, a.tailP - 0.05 + Math.sin(t * 1.1 + i) * 0.008, q * -0.05, 2.75 - Math.abs(q) * 0.09, 0.62); } this.tail.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 9; i++) { const u = i / 8, y = lerp(0.9, 0.52, u); this.lay(this.crest, i, _p.set((i % 2 ? 1 : -1) * 0.05 * (i > 0 ? 1 : 0), 0.1 + y * 0.95, lerp(0.35, -0.95, u)), (i % 2 ? 1 : -1) * 0.1 * u, lerp(0.2, 1.05, a.crest) * lerp(0.85, 0.55, u) + Math.sin(t * 1.7 + i) * 0.02, 0, lerp(0.75, 1.25, Math.sin(u * PI)), 0.34); } this.crest.instanceMatrix.needsUpdate = true;
    // the mane ruffles in the wind, and stands up
    for (const [im, L] of [[this.mane, this.manes], [this.collar, this.collars]]) { L.forEach((q, i) => { const up = 0.1 + a.mane * 0.95 * q.up + Math.sin(t * 2.3 + q.ph) * (0.03 + a.mane * 0.05); _d.copy(q.d); _n.copy(q.n); turn(_d, _n, up); _x.crossVectors(_n, _d).normalize(); _n.crossVectors(_d, _x); _m.makeBasis(_x.multiplyScalar(q.w), _n.multiplyScalar(q.len), _d.multiplyScalar(q.len)); _m.setPosition(q.p); im.setMatrixAt(i, _m); }); im.instanceMatrix.needsUpdate = true; }
    // legs
    this.step += dt * clamp(a.speed, 0, 9) * 0.34 + dt * Math.abs(a.turn) * 0.55; this.legs.forEach((L, i) => this.leg(L, i));
    // lightning, tears and the thorn
    const z = a.zap, fk = 0.55 + 0.45 * Math.sin(t * 31) * Math.sin(t * 17.3); this.u.uZap.value = z * (0.7 + 0.3 * fk); this.u.uHurt.value = a.hurt; this.mats.vein.opacity = clamp((0.34 + z * 0.75) * (0.55 + 0.45 * fk) * (1 - this.pure), 0, 1); this.mats.eye.color.set('#c9a0ff').multiplyScalar(2 + z * 1.6);
    this.thorn.visible = a.thorn > 0.02; this.thorn.scale.setScalar(Math.max(0.01, a.thorn * 1.45)); const tk = 1 + Math.sin(t * 4.2) * 0.16; this.thornRing.scale.set(tk, 1, tk); this.mats.thornGlow.opacity = 0.6 + Math.sin(t * 4.2) * 0.25;
  }
  blinkT(t) { const q = (t * 0.23) % 1; return q > 0.965 ? Math.sin((q - 0.965) / 0.035 * PI) : 0; }
  // put one feather of a fan: root, turned sideways, tipped up, rolled, long, wide (they point backwards)
  lay(im, i, p, side, up, roll, len, w) {
    _d.set(Math.sin(side) * Math.cos(up), Math.sin(up), -Math.cos(side) * Math.cos(up)); _x.set(-Math.cos(side), 0, -Math.sin(side)); _n.crossVectors(_d, _x);
    if (roll) turn(_x, _n, roll); _m.makeBasis(_x.multiplyScalar(w), _n.multiplyScalar(len), _d.multiplyScalar(len)); _m.setPosition(p); im.setMatrixAt(i, _m);
  }
  wing(k, spread, lift, sweep, twist, curl, br) {
    const W = this.wings[k], e = clamp(spread, 0, 1), s = e * e * (3 - 2 * e), o = W.o || (W.o = new V()), f = W.f || (W.f = new V()), n = W.n || (W.n = new V()), p = W.p || (W.p = new V());
    o.set(W.s, 0, 0); f.set(0, 0, 1); n.set(0, 1, 0); p.set(W.s * SHOULDER[0], SHOULDER[1], SHOULDER[2]);
    const TH = [lerp(-1.2 + br * 0.015, lift, s), lerp(-0.12, curl * 0.6 + 0.05, s), lerp(-0.1, curl * 0.85 - 0.03, s)], AL = [lerp(-1.32, -0.3, s) - sweep * 0.35, lerp(1.22, 0.46, s) - sweep * 0.95, lerp(-1.5, -0.12, s) - sweep * 0.95], LEN = [LU, LF, LH];
    turn(f, n, lerp(0, twist, s));
    for (let b = 0; b < 3; b++) {
      turn(o, n, TH[b]); const fr = W.fr[b], ca = Math.cos(AL[b]), sa = Math.sin(AL[b]); fr.o.copy(o); fr.f.copy(f); fr.n.copy(n); fr.p0.copy(p);
      _d.copy(o).multiplyScalar(ca).addScaledVector(f, sa); p.addScaledVector(_d, LEN[b]); fr.p1.copy(p); _x.crossVectors(n, _d); const m = W.bones[b].m.matrix; _w.copy(n); m.makeBasis(_x, _w, _d.multiplyScalar(LEN[b])); m.setPosition(fr.p0); W.bones[b].v.matrix.copy(m); W.bones[b].m.matrixWorldNeedsUpdate = W.bones[b].v.matrixWorldNeedsUpdate = true;
    }
    W.tip.copy(p).addScaledVector(W.fr[2].o, 2.6);
    for (const { im, L } of this.fans) for (let i = k ? L.length / 2 : 0, E = k ? L.length : L.length / 2; i < E; i++) {
      const F = L[i], fr = W.fr[F.b], an = lerp(F.af, F.as - sweep * (F.b === 2 ? 0.75 : F.b === 1 ? 0.35 : 0.1), s), up = (F.up || 0) * -1 + curl * F.wt * 0.35 * s;
      _d.copy(fr.o).multiplyScalar(Math.cos(an)).addScaledVector(fr.f, Math.sin(an)); _n.copy(fr.n); if (up) turn(_d, _n, up);
      _p.copy(fr.p0).lerp(fr.p1, F.u).addScaledVector(fr.n, F.off + (F.b === 0 ? 0.05 : 0)); if (F.fwd) _p.addScaledVector(fr.f, F.fwd * (F.b === 1 ? lerp(-0.35, 1, s) : 1)); if (F.down) _n.negate();
      _x.crossVectors(_n, _d); turn(_x, _n, F.roll * W.s * (F.down ? -1 : 1)); _m.makeBasis(_x.multiplyScalar(F.w), _n.multiplyScalar(F.len), _d.multiplyScalar(F.len)); _m.setPosition(_p); im.setMatrixAt(i, _m);
    }
  }
  leg(L, i) {
    const a = this.a, s = L.s, B = this.body, st = 0.95 * clamp(a.speed / 5, 0, 1), u = (this.step + i * 0.5) % 1, sw = u > 0.58, q = sw ? (u - 0.58) / 0.42 : u / 0.58, moving = clamp(a.speed / 1.5 + Math.abs(a.turn), 0, 1);
    L.hip.set(s * 0.8, 2.6, -0.35).sub(_v.set(...HIPS)).applyQuaternion(B.quaternion).add(B.position);
    const up = sw ? Math.sin(q * PI) * 0.62 * moving : 0, z = 0.12 + (sw ? lerp(-st, st, q * q * (3 - 2 * q)) : lerp(st, -st, q)), at = L.at.set(s * (0.98 + a.lie * 0.35), 0.13 + up, z + a.lie * 0.5);
    if (a.air > 0) { const k = clamp(a.talon, 0, 1), y = a.yaw; _w.set(s * (0.1 + 0.25 * k), lerp(-0.95, -1.95, k), lerp(-1.75, 1.75, k)).applyAxisAngle(_x.set(0, 1, 0), y).add(L.hip); at.lerp(_w, clamp(a.air, 0, 1)); }
    // two bones, the heel bent backwards
    _d.subVectors(at, L.hip); let len = _d.length(); const max = THIGH + SHANK - 0.03; if (len > max) { _d.multiplyScalar(max / len); at.copy(L.hip).add(_d); len = max; } _d.multiplyScalar(1 / Math.max(len, 1e-4)); len = Math.max(len, 0.35);
    const ca = clamp((THIGH * THIGH + len * len - SHANK * SHANK) / (2 * THIGH * len), -1, 1), sa = Math.sqrt(1 - ca * ca); _n.set(0, 0.15, -1).addScaledVector(_d, -(_d.z * -1 + _d.y * 0.15)).normalize(); _p.copy(L.hip).addScaledVector(_d, ca * THIGH).addScaledVector(_n, sa * THIGH);
    const limb = (m, A, Z) => { _w.subVectors(Z, A); const l = _w.length() || 1; m.position.copy(A); m.quaternion.setFromUnitVectors(DOWN, _w.multiplyScalar(1 / l)); m.scale.set(1, l, 1); };
    limb(L.thigh, L.hip, _p); limb(L.shank, _p, at);
    const air = clamp(a.air, 0, 1), k = clamp(a.talon, 0, 1); L.foot.position.copy(at); L.foot.rotation.set(air * lerp(1.9, 0.25, k) + (sw ? 0.5 * moving * Math.sin(q * PI) : 0), s * 0.12 + a.yaw * air, 0, 'YXZ'); const curl = air * lerp(0.75, -0.25 + 0.5 * (a.grip || 0), k) + (sw ? 0.35 * moving * Math.sin(q * PI) : 0); for (const T of L.toes) T.g.rotation.x = curl;
  }

  // places on her, in the world
  world(obj, x, y, z, v) { this.root.updateMatrixWorld(true); return v.set(x, y, z).applyMatrix4(obj.matrixWorld); }
  headWorld(v) { return this.world(this.head, 0, 0.1, 0.1, v); }
  beakWorld(v, f = 1) { return this.world(this.head, 0, -0.06, lerp(0.8, 3.4, f), v); }
  eyeWorld(s, v) { return this.world(this.head, s * 0.98, 0.24, 0.86, v); }
  breastWorld(v) { return this.world(this.inn, 0.1, 3.7, 2.65, v); }
  thornWorld(v, f = 0.5) { return this.world(this.thorn, 0, f * 1.8, 0, v); }
  heartWorld(v) { return this.world(this.inn, 0, 3.6, 0.7, v); }
  tipWorld(k, v) { this.root.updateMatrixWorld(true); return v.copy(this.wings[k].tip).applyMatrix4(this.inn.matrixWorld); }
  // a point along the hand and the forearm of a wing (u 0 at the shoulder .. 1 at the tip)
  wingWorld(k, u, v) { this.root.updateMatrixWorld(true); const W = this.wings[k], q = clamp(u, 0, 0.999) * 3, b = Math.floor(q); return v.copy(W.fr[b].p0).lerp(W.fr[b].p1, q - b).applyMatrix4(this.inn.matrixWorld); }
  footWorld(i, v) { this.root.updateMatrixWorld(true); return v.copy(this.legs[i].at).applyMatrix4(this.root.matrixWorld); }
}
