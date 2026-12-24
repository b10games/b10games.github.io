// What is left of a Dark King when he lets go: nothing at all inside. The dead branches of the crown break off one after
// another, the hood slides back, and four metres of cloak sink down in rings round somebody very small. All of it is
// worked out from where he happened to be when it began, and it always ends in the same heap, so it can also simply lie
// there (after a reload), and it can be put back together (a new game).
import { THREE, worldMat, clamp, lerp, smooth, TAU } from '../core/engine.js';

const V = THREE.Vector3, PI = Math.PI, _p = new V(), _q = new THREE.Quaternion(), _s = new V(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _u = new V(), _c = new THREE.Color();
// the heap: how far out and how high the cloth lies, from the hem (0) to the neck (1), before the folds
const HR = [2.25, 1.98, 1.7, 1.42, 1.18, 1.0, 0.88, 0.79, 0.72], HY = [0.0, 0.1, 0.22, 0.35, 0.46, 0.5, 0.44, 0.28, 0.05], NR = 9;
export const SEAT = 1.15;      // where the middle of the heap is: so far in front of where he knelt (in his own measure)
const START = 0.62, FALL = 2.35, CR = 30, CS = 144;   // (rings and slices of the falling cloth)

const hash = (i) => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };
const along = (L, q) => { const f = clamp(q, 0, 1) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(f)); return lerp(L[i], L[i + 1], f - i); };
function heap(ph, q, out) {
  const sn = Math.sin(ph), cs = Math.cos(ph), front = Math.pow(Math.max(0, cs), 1.4), wide = 1 + (0.14 * Math.sin(ph * 2 + 1) + 0.09 * Math.sin(ph * 3 + 4) + 0.07 * Math.sin(ph * 5 + 2)) * (1 - q * 0.8), tall = 1 + 0.3 * Math.sin(ph * 2 + 2.2) + 0.2 * Math.sin(ph * 4 + 0.7), env = Math.sin(PI * clamp(q * 1.04, 0, 1));
  // it has come down on itself: rings that fold over the next one, crossed by creases that run out from the middle
  const w = q * 23 + 1.6 * Math.sin(ph * 2 + 0.6) + 0.9 * Math.sin(ph * 5 + 2), c1 = Math.sin(ph * 8 + q * 7 + Math.sin(ph * 2) * 2), c2 = Math.sin(ph * 15 - q * 12 + 1), cr = Math.pow(Math.abs(c1), 0.6) * Math.sign(c1);
  const r = along(HR, q) * wide + Math.cos(w) * 0.1 * env + cr * 0.05 * (1 - q * 0.6), y = along(HY, q) * tall * (1 - 0.62 * front) + (Math.sin(w) * 0.075 * env + cr * 0.045 + c2 * 0.02) * (1 - 0.35 * front) * (q < 0.04 ? 0.25 : 1);
  return out.set(sn * r, Math.max(0.012 + q * 0.03, y), SEAT + cs * r);
}
// how high the heap is here (for the bits that land on it)
const heapY = (x, z) => { const r = Math.hypot(x, z - SEAT), k = clamp(1 - Math.abs(r - 1.05) / 1.1, 0, 1), f = Math.max(0, (z - SEAT) / (r || 1)); return 0.03 + 0.42 * k * (1 - 0.6 * f); };

// where the empty sleeves lie: from x, y, z (from the middle of the heap), in the direction x, y, z
const LIE = [[-0.86, 0.42, 0.42, -1, -0.36, 0.55], [0.95, 0.46, -0.12, 1, -0.4, -0.28]];

// a piece of a merged geometry by itself, with its middle at 0
function slice(g, a, n) {
  const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) o.setAttribute(k, new THREE.BufferAttribute(g.attributes[k].array.slice(a * 3, (a + n) * 3), 3)); o.computeBoundingBox(); const c = o.boundingBox.getCenter(new V()); o.translate(-c.x, -c.y, -c.z); return [o, c];
}

export class Fall {
  constructor(m) { this.m = m; this.on = false; this.t = 0; this.drop = 0; this.bits = null; this.neck = new V(); this.onBit = null; }
  // from where everything is right now
  begin() {
    const m = this.m, B = m.body; if (this.on) return; this.on = true; this.t = 0; this.drop = 0; m.fallen = this; m.root.updateMatrixWorld(true); _inv.copy(m.root.matrixWorld).invert(); const from = (o) => { _m.multiplyMatrices(_inv, o.matrixWorld); const p = new V(), q = new THREE.Quaternion(), s = new V(); _m.decompose(p, q, s); return { p, q, s, M: _m.clone() }; };
    if (!this.cloth) this.weave(); const A = m.cloak.geometry.attributes.position, C = new V(), S = this.c0, M = from(m.cloak).M, n0 = A.count / NR - 1;
    for (let i = 0; i <= CS; i++) for (let j = 0; j <= CR; j++) { const f = i / CS * n0, a = Math.min(n0 - 1, Math.floor(f)), g = j / CR * (NR - 1), b = Math.min(NR - 2, Math.floor(g)); _p.fromBufferAttribute(A, a * NR + b).lerp(C.fromBufferAttribute(A, a * NR + b + 1), g - b); _u.fromBufferAttribute(A, (a + 1) * NR + b).lerp(C.fromBufferAttribute(A, (a + 1) * NR + b + 1), g - b); _p.lerp(_u, f - a).applyMatrix4(M).toArray(S, (i * (CR + 1) + j) * 3); }
    this.cloth.visible = true; m.cloak.visible = false; this.done = false; this.ink(0);
    this.head0 = from(m.head); this.arm0 = m.arms.map(a => from(a.sh)); const cr = from(m.crown), co = from(m.collar); if (!this.bits) this.cut(); let n = 0; for (const b of this.bits) { const s = b.leaf ? co : cr; b.p0.copy(b.c).applyMatrix4(s.M); b.q0.copy(s.q); b.at = b.leaf ? START + 0.15 + hash(n + 5) * 1.0 : 0.05 + (n * 5 % 7) * 0.09; b.dur = b.leaf ? 1.5 + hash(n + 9) * 1.5 : 0.62 + hash(n + 3) * 0.2; b.hit = false; n++; }
    B.position.set(0, 0, 0); B.rotation.set(0, 0, 0); m.cloak.rotation.set(0, 0, 0); m.cloak.scale.set(1, 1, 1); m.crown.visible = m.collar.visible = m.lining.visible = false; for (const b of this.bits) b.m.visible = true; this.top0 = this.head0.p.y + 0.1; this.tick(0);
  }
  // a finer cloth than the one he wears, with the same writing in it
  weave() {
    const m = this.m, n = (CS + 1) * (CR + 1), g = new THREE.BufferGeometry(), UV = new Float32Array(n * 2), C = new Float32Array(n * 3), I = [], lo = new THREE.Color('#0c0618'), hi = new THREE.Color('#3a2260'), c = new THREE.Color(); this.c0 = new Float32Array(n * 3);
    for (let i = 0; i <= CS; i++) for (let j = 0; j <= CR; j++) { const k = i * (CR + 1) + j; UV[k * 2] = i / CS; UV[k * 2 + 1] = j / CR; c.copy(lo).lerp(hi, 0.12 + j / CR * 0.75).toArray(C, k * 3); if (i < CS && j < CR) { const a = k, b = k + CR + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I);
    const k = m.mats.cloak; this.mat = worldMat({ vc: true, wrap: 0.35, rim: 0.7, bounce: 0.2, emissive: '#7a45e0', ei: 0.9, double: true }); this.mat.shadowSide = THREE.BackSide; if (k.emissiveMap) this.mat.emissiveMap = k.emissiveMap; this.mat.color.set('#ffffff');
    this.cloth = new THREE.Mesh(g, this.mat); this.cloth.castShadow = this.cloth.receiveShadow = true; this.cloth.frustumCulled = false; this.cloth.visible = false; m.root.add(this.cloth);
  }
  cut() {
    const m = this.m; this.bits = []; const add = (src, parts, mat, leaf) => { let a = 0; parts.forEach((n, i) => { const [g, c] = slice(src.geometry, a, n); a += n; const o = new THREE.Mesh(g, mat); o.castShadow = true; o.visible = false; m.root.add(o); this.bits.push({ m: o, c, leaf, p0: new V(), q0: new THREE.Quaternion(), p1: new V(), q1: new THREE.Quaternion(), i, ax: new V(hash(i + 1) - 0.5, hash(i + 2) - 0.5, hash(i + 4) - 0.5).normalize() }); }); };
    add(m.crown, m.crownParts, m.mats.crown, false); add(m.collar, m.collarParts, m.mats.leaf, true);
    // where each of them comes to rest: twigs out on the floor behind and beside him, leaves all over the heap
    for (const b of this.bits) { const i = b.i, h = hash(i + (b.leaf ? 40 : 0)), a = b.leaf ? lerp(0.75, TAU - 0.75, i / 15) + (h - 0.5) * 0.3 : lerp(-2.7, 2.7, (i * 3 % 7) / 6) + PI + h * 0.3, r = b.leaf ? 1.0 + h * 1.7 : 1.75 + h * 1.0; b.p1.set(Math.sin(a) * r, 0, SEAT + Math.cos(a) * r); b.p1.y = b.leaf ? heapY(b.p1.x, b.p1.z) + 0.05 : 0.07; b.q1.setFromEuler(_e.set(b.leaf ? 0.25 * (h - 0.5) : PI / 2 + 0.1, b.leaf ? h * 6 : 0, b.leaf ? 0.3 * (0.5 - h) : a + h, 'YXZ')); if (!b.leaf) b.q1.setFromAxisAngle(_u.set(0, 1, 0), a + h * 2).multiply(_q.setFromAxisAngle(_u.set(1, 0, 0), PI / 2)); }
  }
  // (the first and the last slice are the same seam: they share their light)
  sew() { const N = this.cloth.geometry.attributes.normal; for (let j = 0; j <= CR; j++) { const a = j, b = CS * (CR + 1) + j; _p.fromBufferAttribute(N, a).add(_u.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, _p.x, _p.y, _p.z); N.setXYZ(b, _p.x, _p.y, _p.z); } N.needsUpdate = true; }
  // his writing: 0 violet, as it was .. 1 the blue of the ribbon .. 2 gone to light, and the cloth is only cloth
  ink(k) { const e = this.mat.emissive, a = clamp(k, 0, 1), b = clamp(k - 1, 0, 1); e.set('#7a45e0').lerp(_c.set('#3f8cff'), a).lerp(_c.set('#ffc860'), smooth(0, 0.5, b)); this.mat.emissiveIntensity = lerp(0.9, 1.7, a) * (1 - smooth(0.35, 1, b) * 0.94); this.inkK = k; }
  // it is over: everything lies where it fell
  still() { if (!this.on) this.begin(); this.t = 99; this.done = false; this.tick(0); this.ink(2); }
  reset() {
    const m = this.m; if (!this.on) return; this.on = false; m.fallen = null; m.crown.visible = m.collar.visible = m.lining.visible = true; for (const b of this.bits) b.m.visible = false; m.ribbon.g.visible = true; for (const e of m.eyes) e.visible = true;
    m.head.position.set(0, 4.1, 0.02); m.head.rotation.set(0, 0, 0); m.head.scale.set(1, 1, 1); m.arms.forEach(a => { a.sh.position.set(a.s * 0.58, 3.72, 0.02); a.sh.rotation.set(0, 0, 0); a.sh.scale.set(1, 1, 1); a.hand.scale.setScalar(1); }); this.cloth.visible = false; m.cloak.visible = true;
  }
  get over() { return this.on && this.t > START + FALL + 1.6; }
  tick(dt) {
    const m = this.m, t = this.t += dt, k = clamp((t - START) / FALL, 0, 1), e = this.drop = k * k * (3 - 2 * k), wave = Math.sin(PI * e);
    // the cloak: every ring of it on its way to its place in the heap, the neck last, billowing as it goes
    if (!this.done) {
      const S = this.c0, g = this.cloth.geometry, P = g.attributes.position.array;
      for (let i = 0; i <= CS; i++) { const ph = i / CS * TAU, sn = Math.sin(ph), cs = Math.cos(ph); for (let j = 0; j <= CR; j++) { const o = (i * (CR + 1) + j) * 3, q = j / CR, u = smooth(0.02 + q * 0.1, 0.72 + q * 0.28, k), w = wave * (0.4 + (1 - q) * 0.6), b = 0.12 * w * Math.sin(ph * 6 + q * 13 + t * 5); heap(ph, q, _p); P[o] = lerp(S[o], _p.x, u) + sn * b; P[o + 2] = lerp(S[o + 2], _p.z, u) + cs * b; const y = lerp(S[o + 1], _p.y, u) + w * 0.09 * Math.sin(ph * 4 - q * 9 + t * 7); P[o + 1] = u > 0 ? Math.max(Math.min(0.012, S[o + 1] + u * 2), y) : y; } }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals(); this.sew(); this.done = k >= 1; }
    // the hood slides off backwards, and there is nothing in it
    const H = this.head0, h1 = smooth(0.1, 0.95, t), h = m.head; h.position.lerpVectors(H.p, _p.set(0, 0.36, SEAT - 1.35), e); h.position.z -= h1 * (1 - e) * 0.5; h.position.y -= h1 * (1 - e) * 0.12; h.quaternion.copy(H.q).slerp(_q.setFromEuler(_e.set(-1.72, 0.3, 0.12)), Math.max(h1 * 0.62, e)); h.scale.set(1 + e * 0.12, lerp(1, 0.7, e), lerp(1, 0.8, e)); m.ribbon.g.visible = h1 < 0.12; for (const q of m.eyes) { q.scale.setScalar(Math.max(0.001, 1 - t * 3.2)); q.visible = t < 0.34; }
    m.arms.forEach((a, i) => { const A = this.arm0[i], u = smooth(0, 1, clamp((t - START + 0.1) / (FALL * 0.8), 0, 1)); const L = LIE[i]; a.sh.position.lerpVectors(A.p, _p.set(L[0], L[1], SEAT + L[2]), u); a.sh.position.y += Math.sin(PI * u) * 0.12; a.sh.quaternion.copy(A.q).slerp(_q.setFromUnitVectors(_u.set(0, -1, 0), _s.set(L[3], L[4], L[5]).normalize()), u); a.sh.scale.set(lerp(1, 0.62, u), 1 - u * 0.1, lerp(1, 0.9, u)); a.hand.scale.setScalar(1 - u * 0.4); });
    for (const b of this.bits) {
      const u = clamp((t - b.at) / b.dur, 0, 1), y = b.leaf ? u : u * u; b.m.position.set(lerp(b.p0.x, b.p1.x, u), lerp(b.p0.y, b.p1.y, y), lerp(b.p0.z, b.p1.z, u)); b.m.quaternion.copy(b.q0).slerp(b.q1, smooth(0, 1, u)); if (b.leaf) b.m.scale.setScalar(1 - 0.42 * smooth(0, 1, u));
      if (u > 0 && u < 1) { const w = Math.sin(PI * u); if (b.leaf) { b.m.position.x += Math.sin(t * 4 + b.i) * 0.22 * w; b.m.position.z += Math.cos(t * 3.4 + b.i * 2) * 0.22 * w; } b.m.quaternion.multiply(_q.setFromAxisAngle(b.ax, w * (b.leaf ? 1.6 : 2.6))); }
      if (u >= 1 && !b.hit) { b.hit = true; if (this.onBit && dt > 0) this.onBit(b, b.m.getWorldPosition(new V())); }
    }
    // (the neck of the cloak, in his own measure: whoever was in there is coming down with it)
    this.neck.set(lerp(H.p.x, 0, smooth(0.1, 0.9, k)), lerp(H.p.y, 0, e), lerp(H.p.z, SEAT, smooth(0, 0.8, k)));
  }
}
