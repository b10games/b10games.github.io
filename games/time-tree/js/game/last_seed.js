// The last seed: what is left of the light in the crown of the Tree at the end of time when the sun is gone. It falls off
// the last branch (ending.js), and down through all the ages (homecoming.js), on to bare stone on the first morning of
// all (first_morning.js).
import { THREE, worldMat, tubeGeo, merge, tint, clamp, smooth } from '../core/engine.js';
import { glowMatOf } from '../world/keeper_stars.js';

const V = THREE.Vector3, PI = Math.PI, v3 = (x, y, z) => new V(x, y, z), _a = new V(), _b = new V(), _t1 = new V(), _t2 = new V(), _t3 = new V(), _t4 = new V();

// a small golden thing with a light round it that can be seen from very far away
export class LastSeed {
  constructor(scene) {
    const g = this.root = new THREE.Group(), prof = [], N = 48; for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * PI; prof.push(new THREE.Vector2(Math.sin(a) * 0.26 * (1 - t * 0.35) * (0.75 + 0.25 * Math.sin(a)), -Math.cos(a) * 0.32 + 0.02)); }
    // six soft ribs, amber in the grooves and gold on the crests, and a little stalk
    const core = new THREE.LatheGeometry(prof, N), q = core.attributes.position, col = new Float32Array(q.count * 3), A = new THREE.Color('#b8641a'), B = new THREE.Color('#ffd879'), c = new THREE.Color();
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), rib = 0.5 + 0.5 * Math.cos(Math.atan2(z, x) * 6), k = 0.9 + 0.12 * Math.pow(rib, 0.6); q.setX(i, x * k); q.setZ(i, z * k); c.copy(A).lerp(B, Math.pow(rib, 0.7) * 0.85 + 0.15); col.set([c.r, c.g, c.b], i * 3); }
    core.setAttribute('color', new THREE.BufferAttribute(col, 3)); core.computeVertexNormals(); { const n = core.attributes.normal, H = prof.length; for (let j = 0; j < H; j++) { const b = N * H + j; _a.fromBufferAttribute(n, j); _b.fromBufferAttribute(n, b); _a.add(_b).normalize(); n.setXYZ(j, _a.x, _a.y, _a.z); n.setXYZ(b, _a.x, _a.y, _a.z); } }
    const stem = tint(tubeGeo([[0, 0.26, 0, 0.025], [0.02, 0.36, 0, 0.02], [0.08, 0.44, 0, 0.01]], 7), '#8fd05a'); g.add(new THREE.Mesh(merge([core, stem].map(m => { const f = m.index ? m.toNonIndexed() : m; for (const k in f.attributes) if (k !== 'position' && k !== 'normal' && k !== 'color') f.deleteAttribute(k); return f; })), worldMat({ vc: true, wrap: 0.9, rim: 1.6, emissive: '#ffe2a0', ei: 1.25, eshade: true })));
    this.halo = new THREE.Sprite(glowMatOf()); g.add(this.halo); this.glow = this.halo.material.color.clone(); this.near = 2.4; this.t = 0; this.scale = 1; g.visible = false; scene.add(g);
  }
  // (its light never gets smaller than a star, however far off it is; and from close by one can see that it is a seed)
  update(dt, cam) { this.t += dt; const g = this.root, d = cam ? cam.position.distanceTo(g.position) : 10, s = this.near * (1 + Math.sin(this.t * 3.1) * 0.08); const q = Math.max(this.scale, d * 0.006); this.halo.scale.setScalar(Math.max(s, d * (this.far || 0.034)) / q); this.halo.material.color.copy(this.glow).multiplyScalar(0.2 + 0.8 * smooth(3, 16, d)); g.scale.setScalar(q); g.rotation.y += dt * 1.1; g.rotation.z = Math.sin(this.t * 1.3) * 0.25; }
  at(p) { this.root.position.copy(p); this.root.visible = true; return this; }
  show(on) { this.root.visible = on; }
  dispose() { this.root.removeFromParent(); }
}

// a smooth way through points that are reached at set times: [[t, x, y, z], …]
export function flight(K) {
  const C = new THREE.CatmullRomCurve3(K.map(k => v3(k[1], k[2], k[3])), false, 'centripetal'), n = K.length - 1;
  return (t, out = new V()) => { let i = 0; while (i < n - 1 && t > K[i + 1][0]) i++; const u = clamp((t - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1); return C.getPoint((i + u) / n, out); };
}

// the way it has come, as a tail of light that gets thinner and is gone: F(t, out) is where it was at the time t
export class SeedTail {
  constructor(scene, { n = 30, len = 0.75, w = 0.16, color = '#ffc24a' } = {}) {
    this.n = n; this.len = len; this.w = w; const g = new THREE.BufferGeometry(), I = [], A = new Float32Array(n * 8); this.pos = new THREE.BufferAttribute(new Float32Array(n * 6), 3); this.col = new THREE.BufferAttribute(A, 4);
    for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); const c = new THREE.Color(color); for (let i = 0; i < n; i++) { const k = Math.pow(1 - i / (n - 1), 1.7); for (let e = 0; e < 2; e++) A.set([c.r * (1.1 + k * 1.6), c.g * (0.95 + k * 1.7), c.b * (0.7 + k * 2.2), k * 0.95], (i * 2 + e) * 4); }
    g.setAttribute('position', this.pos); g.setAttribute('color', this.col); g.setIndex(I); this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; scene.add(this.mesh);
  }
  update(F, t, cam) {
    const n = this.n, P = this.pos.array, p = _t1, q = _t2, d = _t3, s = _t4; F(t, p);
    for (let i = 0; i < n; i++) { const u = i / (n - 1); F(Math.max(0, t - u * this.len), p); F(Math.max(0, t - u * this.len - 0.03), q); d.subVectors(p, q); s.subVectors(p, cam.position); const far = s.length(); s.cross(d); if (s.lengthSq() > 1e-9) s.normalize(); const w = (this.w + far * 0.0045) * (1 - u) * Math.min(1, 0.35 + u * 9); P.set([p.x + s.x * w, p.y + s.y * w, p.z + s.z * w, p.x - s.x * w, p.y - s.y * w, p.z - s.z * w], i * 6); }
    this.pos.needsUpdate = true;
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
