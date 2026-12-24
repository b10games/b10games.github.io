// Orin's blue ribbon, and who wears it: whole, round the brow of the boy in Year 0; half of it on Sprig's wrist; the other
// half on the brow of somebody who has forgotten why. The loose ends trail behind whoever carries them, stir in the wind,
// and can be drawn towards a point (where there is no wind at all, the two halves still pull towards each other).
import { THREE, worldMat, U, damp, TAU } from '../core/engine.js';

const V = THREE.Vector3, UP = new V(0, 1, 0);
export const RIBBON = '#2766f0';
let MAT = null;
export const ribbonMat = () => { if (!MAT) { MAT = worldMat({ color: RIBBON, double: true, wrap: 0.8, rim: 0.45, emissive: '#1746c8', ei: 0.32 }); MAT.shadowSide = THREE.BackSide; } return MAT; };

const _p = new V(), _v = new V(), _d = new V(), _q = new THREE.Quaternion(), _g = new V(), _a = new V(), _b = new V(), _n = new V(), _s = new V();
// loose ends. list: [{ p: where it is tied, out: which way it leaves the knot, len, w }], all in the space of `parent`
export class RibbonEnds {
  constructor(parent, list, n = 9) {
    this.parent = parent; this.n = n; this.t = Math.random() * 9; this.k = 1; this.lag = new V(); this.last = null; this.pk = 0; this.pd = new V(0, 0, 1);
    this.L = list.map((o, j) => ({ p: new V(...o.p), out: new V(...o.out).normalize(), len: o.len, w: o.w || 0.045, ph: j * 2.3 }));
    const N = list.length * (n + 1) * 2, I = []; list.forEach((_, j) => { for (let i = 0; i < n; i++) { const a = (j * (n + 1) + i) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const g = this.g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I);
    this.m = new THREE.Mesh(g, ribbonMat()); this.m.frustumCulled = false; this.m.castShadow = true; parent.add(this.m);
  }
  // to: a point in the world that draws them (k: how hard, 0..1), or null
  update(dt, to = null, k = 0) {
    if (dt <= 0) return; const P = this.parent, t = this.t += dt; P.getWorldPosition(_p); P.getWorldQuaternion(_q).invert();
    if (this.last) { _v.copy(_p).sub(this.last).divideScalar(dt); if (_v.lengthSq() > 3600) _v.set(0, 0, 0); this.last.copy(_p); } else { _v.set(0, 0, 0); this.last = _p.clone(); }
    const wd = U.uWind.value; _v.multiplyScalar(-0.15).clampLength(0, 1.6); _v.x += wd * (0.2 + Math.sin(t * 1.3) * 0.12); _v.z += wd * 0.1; this.lag.lerp(_v.applyQuaternion(_q), 1 - Math.exp(-9 * dt));
    this.pk = damp(this.pk, to ? k : 0, 5, dt); if (to) { _d.copy(to).sub(_p).normalize().applyQuaternion(_q); this.pd.lerp(_d, 1 - Math.exp(-8 * dt)); if (this.pd.lengthSq() < 1e-4) this.pd.copy(_d); this.pd.normalize(); }
    _g.set(0, -1, 0).applyQuaternion(_q); const A = this.g.attributes.position.array, B = this.g.attributes.normal.array, n = this.n, go = this.lag.length(), amp = 0.1 + go * 0.4 + this.pk * 0.3, sp = 4 + go * 9 + this.pk * 7; let q = 0;
    for (const o of this.L) {
      _a.copy(o.p); const seg = o.len * this.k / n;
      for (let i = 0; i <= n; i++) {
        const u = i / n; _d.copy(_g).multiplyScalar(1 - this.pk * 0.95).addScaledVector(o.out, Math.max(0, 1 - u * 2.4) * 0.8).addScaledVector(this.lag, 0.4 + u).addScaledVector(this.pd, this.pk * 1.6);
        _s.crossVectors(_d, o.out); if (_s.lengthSq() < 1e-5) _s.crossVectors(_d, UP); _s.normalize(); const wv = Math.sin(u * 6.5 - t * sp + o.ph) * amp * (0.3 + u); _d.addScaledVector(o.out, wv).addScaledVector(_s, wv * 0.5).normalize();
        _b.crossVectors(_d, o.out); if (_b.lengthSq() < 1e-5) _b.copy(_s); _b.normalize(); _n.crossVectors(_b, _d); const w = o.w * 0.5 * (i ? 1 : 0.6);
        for (const s of [-1, 1]) { const cut = i === n && s > 0 ? o.w * 0.7 : 0; A[q] = _a.x + _b.x * w * s - _d.x * cut; A[q + 1] = _a.y + _b.y * w * s - _d.y * cut; A[q + 2] = _a.z + _b.z * w * s - _d.z * cut; B[q] = _n.x; B[q + 1] = _n.y; B[q + 2] = _n.z; q += 3; }
        _a.addScaledVector(_d, seg);
      }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
  dispose() { this.m.removeFromParent(); this.g.dispose(); }
}

const knot = (x, y, z, k = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.024 * k, 10, 8), ribbonMat()); m.position.set(x, y, z); m.scale.set(1, 1.25, 1); m.castShadow = true; return m; };

// ---------- half of it, round Sprig's left wrist ----------
export class WristRibbon {
  constructor(rig) {
    const g = this.g = new THREE.Group(); g.rotation.set(0.1, 0, -0.35); rig.hands[1].add(g); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.052, 20, 1, true), ribbonMat()); b.castShadow = true; g.add(b, knot(0.06, 0, -0.092));
    this.ends = new RibbonEnds(g, [{ p: [0.066, 0.004, -0.1], out: [0.5, 0.15, -1], len: 0.36, w: 0.05 }, { p: [0.056, -0.004, -0.102], out: [0.1, -0.1, -1], len: 0.27, w: 0.05 }]); this.on = false; g.visible = false;
  }
  update(dt, on, pull) { if (on !== this.on) { this.on = on; this.g.visible = on; this.ends.last = null; } if (on) this.ends.update(dt, pull ? pull.p : null, pull ? pull.k : 0); }
}

// ---------- the whole of it, round a bean's brow (and what is left of it, afterwards) ----------
export class BrowRibbon {
  constructor(rig) {
    const g = this.g = new THREE.Group(), pr = [[0.352, 0.912], [0.334, 0.946], [0.313, 0.978]].map(([r, y]) => new THREE.Vector2(r + 0.006, y)), band = new THREE.LatheGeometry(pr, 30), p = band.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0) p.setZ(i, p.getZ(i) * 0.965);
    const b = new THREE.Mesh(band, ribbonMat()); b.castShadow = true; g.add(b, knot(0.345, 0.94, -0.03, 1.35)); rig.body.add(g); this.half = false;
    this.ends = new RibbonEnds(g, [{ p: [0.355, 0.945, -0.02], out: [1, 0.2, 0.25], len: 0.46, w: 0.06 }, { p: [0.355, 0.935, -0.045], out: [1, 0, -0.5], len: 0.38, w: 0.06 }]);
  }
  update(dt, half, pull) { if (half !== this.half) { this.half = half; this.ends.k = half ? 0.42 : 1; } this.ends.update(dt, pull ? pull.p : null, pull ? pull.k : 0); }
}

// ---------- the other half, across the brow of a hood (r: half its width and half its depth at that height) ----------
export class HoodRibbon {
  constructor(head, { y = 0.63, a = 0.462, b = 0.535, z = -0.06, w = 0.115, arc = 1.95 } = {}) {
    const n = 34, P = [], I = []; for (let i = 0; i <= n; i++) { const t = (i / n * 2 - 1) * arc, dip = Math.cos(t) * -0.035 + Math.sin(t) * 0.02; for (const s of [-1, 1]) P.push(Math.sin(t) * (a - s * 0.012), y + dip + s * w * 0.5, z + Math.cos(t) * (b - s * 0.012)); if (i < n) { const q = i * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const G = this.g = new THREE.Group(), m = this.band = new THREE.Mesh(g, ribbonMat()); m.castShadow = true; G.add(m); head.add(G);
    const e = 1.32, kx = Math.sin(e) * a + 0.02, kz = z + Math.cos(e) * b + 0.02; this.k = knot(kx, y + 0.01, kz, 2.1); G.add(this.k); this.at = new V(0, y, z + b);
    this.ends = new RibbonEnds(G, [{ p: [kx + 0.02, y + 0.01, kz], out: [1, 0.25, 0.4], len: 0.95, w: 0.11 }, { p: [kx + 0.01, y - 0.02, kz - 0.03], out: [0.9, 0, -0.5], len: 0.72, w: 0.11 }], 12);
  }
  update(dt, pull) { this.ends.update(dt, pull ? pull.p : null, pull ? pull.k : 0); }
  // where it is, in the world
  world(out) { return this.g.localToWorld(out.copy(this.at)); }
}
