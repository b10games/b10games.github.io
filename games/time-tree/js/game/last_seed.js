// The last seed: what is left of the light in the crown of the Tree at the end of time when the sun is gone. It falls off
// the last branch (ending.js), and down through all the ages (homecoming.js), on to bare stone on the first morning of
// all (first_morning.js).
import { THREE, worldMat, tubeGeo, merge, tint, clamp, smooth } from '../core/engine.js';
import { glowMatOf } from '../world/keeper_stars.js';

const V = THREE.Vector3, PI = Math.PI, v3 = (x, y, z) => new V(x, y, z), _a = new V(), _b = new V();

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
