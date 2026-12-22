// The places where eleven of the weapons have been waiting: a stump that still smoulders, a fairy ring, a scarecrow, the
// ribs of a wrecked ship, a wind shrine, a crown of black stone where lightning strikes, a temple floor with the sun in
// it, a broken belfry, a dead neon sign, a cold-store capsule and a little stage. Every one is a small scene of its own.
// buildRest(kind) -> { group, tick(dt, t, ctx), hold: { p, r, float, sway, pair }, cols, stand: [x, z], top }
// Local space: y = 0 is the ground, +z is the side people come from. ctx: { fx, sfx, at (V3), near (0..1), beat }.
import { THREE, worldMat, glowMat, tint, merge, place, TAU, clamp } from '../core/engine.js';

const V = THREE.Vector3, PI = Math.PI;
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

// collects painted pieces (s: lit, g: glowing) and what to bump into
export class Kit {
  constructor(seed = 1) { this.s = []; this.g = []; this.m = []; this.cols = []; this.n = seed * 9.7; }
  r(a = 0, b = 1) { this.n += 1.37; return a + hash(this.n, this.n * 0.3, 1) * (b - a); }
  put(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { this.s.push(tint(place(geo, x, y, z, rx, ry, rz, sx, sy, sz), color)); return this; }
  lit(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { this.g.push(tint(place(geo, x, y, z, rx, ry, rz, sx, sy, sz), color)); return this; }
  box(w, h, d, c, x, y, z, rx, ry, rz) { return this.put(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz); }
  cyl(a, b, h, n, c, x, y, z, rx, ry, rz) { return this.put(new THREE.CylinderGeometry(a, b, h, n), c, x, y, z, rx, ry, rz); }
  ball(r, c, x, y, z, sx = 1, sy = sx, sz = sx, n = 12) { return this.put(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), c, x, y, z, 0, 0, 0, sx, sy, sz); }
  // a lump: a ball knocked out of shape
  rock(r, c, x, y, z, sx = 1, sy = sx, sz = sx, k = 0.22) { return this.put(rough(new THREE.IcosahedronGeometry(r, 1), k * r, x + z), c, x, y, z, 0, this.r(0, 6), 0, sx, sy, sz); }
  // a soft heap of sand or earth that runs out into the ground round it
  mound(r, h, c, x, z, sx = 1, sz = 1) {
    const N = 32, M = 10, P = [], I = [], g = new THREE.BufferGeometry();
    for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) { const t = j / M, a = i / N * TAU, q = r * t * (1 + 0.13 * Math.sin(a * 2 + x * 3 + 1) + 0.07 * Math.sin(a * 5 + z * 7)); P.push(x + Math.cos(a) * q * sx, h * (1 - t * t) ** 1.5 * (1 + 0.14 * t * Math.sin(a * 3 + t * 5)) - 0.45 * t ** 5, z + Math.sin(a) * q * sz); }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N; I.push(a, b, a + N, b, b + N, a + N); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); this.m.push(tint(g, c)); return this;
  }
  // a root, a rib, a pipe: a tube through points, thick at the start and thin at the end
  limb(pts, r0, r1, c, sides = 7, segs = 12, lit = false) {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => new V(...p))), g = new THREE.TubeGeometry(cv, segs, 1, sides, false), P = g.attributes.position, q = new V();
    for (let i = 0; i <= segs; i++) { cv.getPointAt(i / segs, q); const k = r0 + (r1 - r0) * i / segs; for (let j = 0; j <= sides; j++) { const n = i * (sides + 1) + j; P.setXYZ(n, q.x + (P.getX(n) - q.x) * k, q.y + (P.getY(n) - q.y) * k, q.z + (P.getZ(n) - q.z) * k); } }
    g.computeVertexNormals(); (lit ? this.g : this.s).push(tint(g, c)); return this;
  }
  bump(x, z, r, y1, o = {}) { this.cols.push({ x, z, r, y0: -0.4, y1, ...o }); return this; }
  wall(x, z, hw, hd, y1, rot = 0, o = {}) { this.cols.push({ x, z, hw, hd, rot, y0: -0.4, y1, ...o }); return this; }
  // everything together: a little darker near the ground
  done(o = {}) {
    const G = new THREE.Group();
    if (this.s.length) {
      const g = merge(this.s), P = g.attributes.position, C = g.attributes.color; g.computeBoundingSphere();
      for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = 0.68 + 0.32 * clamp(y / 0.7, 0, 1) + (hash(Math.round(P.getX(i) * 9), Math.round(y * 9), Math.round(P.getZ(i) * 9)) - 0.5) * 0.1; C.setXYZ(i, C.getX(i) * k, C.getY(i) * k, C.getZ(i) * k); }
      const m = new THREE.Mesh(g, SOLID()); m.castShadow = m.receiveShadow = true; G.add(m);
    }
    if (this.m.length) { const m = new THREE.Mesh(merge(this.m), EARTH()); m.receiveShadow = true; G.add(m); }
    let lamp = null; if (this.g.length) { lamp = new THREE.Mesh(merge(this.g), glowMat('#ffffff', { vc: true, k: o.k ?? 1.5 })); lamp.userData.k = o.k ?? 1.5; G.add(lamp); }
    return { group: G, lamp, cols: this.cols };
  }
}
let solid = null, earth = null; const SOLID = () => solid || (solid = worldMat({ vc: true, wrap: 0.45, rim: 0.5 }));
const EARTH = () => earth || (earth = worldMat({ vc: true, wrap: 0.25, rim: 0 }));   // (as dull as the ground it lies on)
// (neighbouring corners move together, so nothing tears open)
function rough(g, k, seed = 0) {
  const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.round(x * 50), b = Math.round(y * 50), c = Math.round(z * 50); P.setXYZ(i, x + (hash(a + seed, b, c) - 0.5) * k * 2, y + (hash(b, c + seed, a) - 0.5) * k * 2, z + (hash(c, a, b + seed) - 0.5) * k * 2); }
  g.computeVertexNormals(); return g;
}
export const pulse = (R, k) => { if (R.lamp) R.lamp.material.color.setScalar(R.lamp.userData.k * k); };
// where the grip is when the blade (len long) has its point at `tip` and leans like `r`
const stuck = (tip, len, r) => { const d = new V(0, len, 0).applyEuler(new THREE.Euler(...r)); return [tip[0] - d.x, tip[1] - d.y, tip[2] - d.z]; };

const KINDS = {
  // ---------- Magic Forest ----------
  stump() {
    const K = new Kit(3), bark = '#4a3529', coal = '#241b17';
    const t = new THREE.CylinderGeometry(0.88, 1.12, 1, 16, 4, true); t.translate(0, 0.5, 0); const P = t.attributes.position; for (let i = 0; i < P.count; i++) { if (P.getY(i) > 0.95) { const a = Math.atan2(P.getZ(i), P.getX(i)); P.setY(i, 0.82 + 0.34 * hash(Math.round(a * 5), 2, 3) + (Math.abs(a + 2.75) < 0.55 ? 0.5 : 0)); } }
    K.put(rough(t, 0.06), bark); const inn = t.clone(); inn.scale(0.86, 0.97, 0.86); const ix = inn.index ? inn.toNonIndexed() : inn, IP = ix.attributes.position, IN = ix.attributes.normal; for (let i = 0; i < IP.count; i += 3) { for (const A of [IP, IN]) { const x = A.getX(i + 1), y = A.getY(i + 1), z = A.getZ(i + 1); A.setXYZ(i + 1, A.getX(i + 2), A.getY(i + 2), A.getZ(i + 2)); A.setXYZ(i + 2, x, y, z); } } K.put(ix, coal);
    K.cyl(0.8, 0.8, 0.06, 16, coal, 0, 0.72, 0);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + K.r(-0.2, 0.2), l = K.r(0.35, 0.62); K.lit(new THREE.BoxGeometry(l, 0.02, 0.035), i % 2 ? '#ff6a1e' : '#ffb04a', Math.cos(a) * l * 0.5, 0.757, Math.sin(a) * l * 0.5, 0, -a, 0); }
    for (let i = 0; i < 11; i++) { const a = K.r(0, TAU), y = K.r(0.12, 0.62), r = 1.135 - y * 0.24; K.lit(new THREE.BoxGeometry(0.03, K.r(0.12, 0.34), 0.03), '#ff7a2a', Math.cos(a) * r, y, Math.sin(a) * r, 0, -a, K.r(-0.5, 0.5)); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.3, l = K.r(1.7, 2.6); K.limb([[Math.cos(a) * 0.8, 0.42, Math.sin(a) * 0.8], [Math.cos(a) * 1.3, 0.2, Math.sin(a) * 1.3], [Math.cos(a + 0.18) * l * 0.8, 0.05, Math.sin(a + 0.18) * l * 0.8], [Math.cos(a + 0.1) * l, -0.18, Math.sin(a + 0.1) * l]], 0.26, 0.05, bark); }
    // a burnt log, coals, and the first green shoots pushing up between them
    K.cyl(0.2, 0.24, 2, 9, '#35271f', -1.9, 0.2, -0.9, 0, 0.7, PI / 2); K.lit(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 9), '#ff7a2a', -1.13, 0.2, -1.56, 0, 0.7, PI / 2);
    for (let i = 0; i < 12; i++) { const a = K.r(0, TAU), r = K.r(1.4, 2.7); K.rock(K.r(0.08, 0.2), coal, Math.cos(a) * r, 0.03, Math.sin(a) * r, 1, 0.7, 1); }
    for (let i = 0; i < 7; i++) { const a = K.r(0, TAU), r = K.r(1.5, 2.6); for (const s of [-1, 1]) K.put(new THREE.ConeGeometry(0.05, 0.26, 5), '#8fe05a', Math.cos(a) * r + s * 0.04, 0.1, Math.sin(a) * r, 0, 0, s * -0.5, 1, 1, 0.4); }
    K.bump(0, 0, 1.0, 0.8); const R = K.done({ k: 1.7 }), r = [PI - 0.18, 0.5, 0.12]; let puff = 0;
    return { ...R, hold: { p: stuck([0.05, 0.66, 0.05], 1.1, r), r }, stand: [0, 2.0], top: 1.8, tick(dt, t, c) { pulse(R, 0.75 + 0.3 * Math.sin(t * 2.1) + 0.12 * Math.sin(t * 7.3)); puff -= dt; if (c.near > 0 && puff <= 0) { puff = 0.12; const a = Math.random() * TAU, q = Math.random() * 0.6; c.fx.one('ember', c.at.x + Math.cos(a) * q, c.at.y + 0.9, c.at.z + Math.sin(a) * q, (Math.random() - 0.5) * 0.6, 0.9 + Math.random(), (Math.random() - 0.5) * 0.6); if (Math.random() < 0.16) c.fx.one('smoke', c.at.x, c.at.y + 1.3, c.at.z, 0.1, 0.6, 0.1, { scale: 0.45, a: 0.16 }); } } };
  },
  ring() {
    const K = new Kit(5), caps = ['#d84a62', '#e88a3e', '#8a5ae0', '#d84a62', '#4aa0d8'];
    K.mound(1.8, 0.54, '#62a03c', 0, 0); for (let i = 0; i < 5; i++) K.rock(K.r(0.2, 0.34), '#8a8f86', K.r(-0.9, 0.9), 0.24, K.r(-0.9, 0.7), 1, 0.7, 1);
    for (let i = 0; i < 13; i++) {
      const a = PI / 2 + 0.62 + i / 12 * (TAU - 1.24), r = 2.55 + K.r(-0.16, 0.16), h = K.r(0.34, 1.15), s = 0.18 + h * 0.3, x = Math.cos(a) * r, z = Math.sin(a) * r, lean = K.r(-0.1, 0.1), c = caps[i % 5];
      K.limb([[x, -0.1, z], [x + lean, h * 0.5, z], [x + lean * 1.4, h, z + lean]], s * 0.34, s * 0.24, '#f4ead2', 8, 5);
      const cap = new THREE.SphereGeometry(s, 14, 7, 0, TAU, 0, PI / 2); K.put(cap, c, x + lean * 1.4, h - s * 0.14, z + lean, 0, 0, 0, 1.15, 0.86, 1.15); K.put(new THREE.CircleGeometry(s * 1.13, 14), '#ffe9c8', x + lean * 1.4, h - s * 0.13, z + lean, PI / 2, 0, 0);
      for (let j = 0; j < 5; j++) { const b = j / 5 * TAU + i, q = j ? 0.62 : 0.05, yy = Math.sqrt(1 - q * q); K.lit(new THREE.SphereGeometry(s * (j ? 0.13 : 0.17), 6, 4), '#eaffb0', x + lean * 1.4 + Math.cos(b) * q * s * 1.15, h - s * 0.14 + yy * s * 0.86, z + lean + Math.sin(b) * q * s * 1.15, 0, 0, 0, 1, 0.5, 1); }
    }
    // roots that have grown up round the stick
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, p = []; for (let j = 0; j < 6; j++) { const u = j / 5, r = 0.85 * (1 - u) ** 1.6 + 0.1, b = a + u * 3.2; p.push([Math.cos(b) * r, 0.18 + u * 1.05, Math.sin(b) * r]); } K.limb(p, 0.085, 0.022, '#7a5636', 6, 14); }
    for (let i = 0; i < 16; i++) { const a = K.r(0, TAU), r = K.r(0.6, 2.1), y = r < 1.1 ? 0.42 - r * 0.24 : 0.04, x = Math.cos(a) * r, z = Math.sin(a) * r, c = ['#fff', '#ffd2ea', '#ffe88a'][i % 3]; K.cyl(0.012, 0.015, 0.2, 4, '#5f9a3e', x, y + 0.08, z); for (let j = 0; j < 5; j++) { const b = j / 5 * TAU; K.put(new THREE.SphereGeometry(0.035, 6, 4), c, x + Math.cos(b) * 0.042, y + 0.19, z + Math.sin(b) * 0.042, 0, 0, 0, 1, 0.5, 1); } K.put(new THREE.SphereGeometry(0.024, 6, 4), '#ffb83a', x, y + 0.2, z); }
    K.bump(0, 0, 0.85, 0.42); const R = K.done({ k: 1.3 }); let s = 0;
    return { ...R, hold: { p: [0, 1.18, 0], r: [0.06, 0.5, -0.05] }, stand: [0, 1.7], top: 2.4, tick(dt, t, c) { pulse(R, 0.8 + 0.35 * Math.sin(t * 1.5)); s -= dt; if (c.near > 0 && s <= 0) { s = 0.16; const a = Math.random() * TAU, r = 1.5 + Math.random() * 1.2; c.fx.one('magic', c.at.x + Math.cos(a) * r, c.at.y + 0.3, c.at.z + Math.sin(a) * r, 0, 0.35, 0, { life: 2.2, scale: 0.5 }); } } };
  },
  scarecrow() {
    const K = new Kit(7), straw = '#e6c763', coat = '#4d6a92', wood = '#7a5636';
    K.cyl(0.07, 0.08, 2.2, 7, wood, 0, 1.0, 0, 0.03, 0, 0.03); K.cyl(0.055, 0.055, 2.1, 7, wood, 0, 1.45, 0, 0, 0, PI / 2 + 0.06);
    K.put(rough(new THREE.CylinderGeometry(0.25, 0.56, 1.06, 12, 4, true), 0.045), coat, 0, 1.02, 0); K.put(new THREE.CylinderGeometry(0.27, 0.27, 0.05, 12), '#3a5274', 0, 1.54, 0); K.cyl(0.4, 0.44, 0.09, 12, '#b0503a', 0, 0.98, 0); K.box(0.12, 0.13, 0.05, '#f0c860', 0, 0.98, 0.42);
    for (const [x, y, c] of [[-0.2, 0.72, '#c8804a'], [0.24, 1.24, '#8aa85a']]) K.box(0.18, 0.18, 0.02, c, x, y, x < 0 ? 0.46 : 0.31, -0.22, x * 0.6, 0.2);
    for (const s of [-1, 1]) { K.put(rough(new THREE.CylinderGeometry(0.17, 0.12, 0.74, 9, 2, true), 0.03), coat, s * 0.52, 1.45 + s * 0.03, 0, 0, 0, s * PI / 2 + 0.06); for (let i = 0; i < 9; i++) K.put(new THREE.ConeGeometry(0.018, K.r(0.26, 0.42), 4), straw, s * (1.02 + K.r(0, 0.06)), 1.45 + s * 0.05 + K.r(-0.06, 0.06), K.r(-0.06, 0.06), K.r(-0.5, 0.5), 0, s * (-PI / 2 + K.r(-0.45, 0.45))); }
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; K.put(new THREE.ConeGeometry(0.02, K.r(0.22, 0.4), 4), straw, Math.cos(a) * 0.5, 0.42, Math.sin(a) * 0.5, PI + Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); }
    // its head: a sack, a stitched smile, a hat
    K.ball(0.28, '#d9b67c', 0, 1.86, 0.02, 1, 1.12, 0.95, 14); K.cyl(0.13, 0.19, 0.14, 10, straw, 0, 1.58, 0);
    for (const s of [-1, 1]) { K.box(0.1, 0.022, 0.02, '#3a2a1e', s * 0.11, 1.92, 0.275, 0, s * 0.35, 0.78); K.box(0.1, 0.022, 0.02, '#3a2a1e', s * 0.11, 1.92, 0.275, 0, s * 0.35, -0.78); }
    for (let i = 0; i < 7; i++) { const u = i / 6 * 2 - 1; K.box(0.016, 0.055, 0.02, '#3a2a1e', u * 0.13, 1.745 + u * u * 0.05, 0.268 - u * u * 0.035, 0, u * 0.4, 0); }
    K.limb([[-0.14, 1.79, 0.255], [0, 1.742, 0.282], [0.14, 1.79, 0.255]], 0.012, 0.012, '#3a2a1e', 5, 8);
    K.cyl(0.6, 0.64, 0.045, 18, '#7a4e2c', 0, 2.09, 0, 0.1, 0, -0.12); K.put(rough(new THREE.CylinderGeometry(0.17, 0.31, 0.4, 12, 2), 0.03), '#7a4e2c', 0.03, 2.28, 0, 0.1, 0, -0.16); K.cyl(0.315, 0.325, 0.07, 14, '#c0503a', 0.01, 2.14, 0, 0.1, 0, -0.12);
    // what the field gave: pumpkins, a bale, stubble
    for (const [x, z, s] of [[-1.35, 0.7, 0.42], [-0.95, 1.15, 0.27], [1.7, -0.5, 0.36]]) { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.put(new THREE.SphereGeometry(s * 0.5, 9, 7), i % 2 ? '#ee8a30' : '#e07a24', x + Math.cos(a) * s * 0.5, s * 0.62, z + Math.sin(a) * s * 0.5, 0, 0, 0, 1, 1.3, 1); } K.limb([[x, s * 1.1, z], [x + 0.03, s * 1.1 + 0.12, z], [x + 0.12, s * 1.1 + 0.18, z + 0.03]], 0.05, 0.025, '#6a8a3a', 6, 5); }
    K.put(rough(new THREE.CylinderGeometry(0.55, 0.55, 1.05, 16, 2), 0.03), '#dcb95a', 1.75, 0.5, -1.5, 0, 0.5, PI / 2); K.put(new THREE.TorusGeometry(0.56, 0.025, 5, 20), '#a8763a', 1.57, 0.5, -1.4, 0, 0.5 + PI / 2, 0); K.put(new THREE.TorusGeometry(0.56, 0.025, 5, 20), '#a8763a', 1.93, 0.5, -1.6, 0, 0.5 + PI / 2, 0);
    for (let i = 0; i < 34; i++) { const a = K.r(0, TAU), r = K.r(0.9, 2.9); K.put(new THREE.ConeGeometry(0.022, K.r(0.2, 0.42), 4), '#d4ae4e', Math.cos(a) * r, 0.1, Math.sin(a) * r, K.r(-0.25, 0.25), 0, K.r(-0.25, 0.25)); }
    K.bump(0, 0, 0.42, 2.2, { noStand: true }).bump(-1.35, 0.7, 0.4, 0.6).bump(1.75, -1.5, 0.6, 1.0); const R = K.done();
    // a crow that has long stopped being afraid of it
    const C = new Kit(8); C.ball(0.13, '#20222e', 0, 0, 0, 1, 0.9, 1.5, 10).ball(0.085, '#20222e', 0, 0.12, 0.15, 1, 1, 1, 10).put(new THREE.ConeGeometry(0.03, 0.12, 5), '#f0a030', 0, 0.11, 0.27, PI / 2, 0, 0).put(new THREE.ConeGeometry(0.07, 0.26, 5), '#171923', 0, 0.02, -0.26, -PI / 2 - 0.2, 0, 0, 1, 1, 0.4); for (const s of [-1, 1]) C.ball(0.017, '#ffffff', s * 0.055, 0.145, 0.205, 1, 1, 1, 6).cyl(0.009, 0.009, 0.12, 4, '#f0a030', s * 0.045, -0.15, 0.02);
    const crow = C.done().group; crow.position.set(-0.82, 1.68, 0); R.group.add(crow); let hop = 2;
    return { ...R, hold: { p: [0.98, 1.3, 0.17], r: [0, PI, 0.04] }, stand: [0.9, 1.6], top: 2.8, tick(dt, t, c) {
      hop -= dt; if (hop < 0) hop = 2.5 + Math.random() * 4; const h = hop < 0.3 ? Math.sin(hop / 0.3 * PI) : 0;
      if (c.trial) { crow.userData.f = Math.min(3, (crow.userData.f || 0) + dt); } else crow.userData.f = Math.max(0, (crow.userData.f || 0) - dt * 1.5); const f = crow.userData.f; crow.visible = f < 2.9; crow.position.set(-0.82 - f * f * 1.6, 1.68 + h * 0.14 + f * 1.9, -f * f * 0.9); crow.rotation.set(f > 0 ? Math.sin(t * 22) * 0.4 : 0, (Math.sin(t * 0.6) > 0.3 ? 0.7 : -0.3) - (f > 0 ? 1.4 : 0), h * 0.2);
      if (c.near > 0 && Math.random() < dt * 5) c.fx.one('mote', c.at.x + (Math.random() - 0.5) * 3, c.at.y + 0.6 + Math.random() * 2, c.at.z + (Math.random() - 0.5) * 3, 0, 0.1, 0);
    } };
  },
  shore() {
    const K = new Kit(9), old = '#9a8870', sand = '#ecd9a2';
    K.mound(2.7, 0.52, sand, 0, 0, 1.1, 1); K.mound(1.7, 0.3, sand, -1.6, 0.9, 1.2, 1);
    // the ship's ribs, some of her planks still on
    for (let i = 0; i < 4; i++) { const z = -1.5 + i * 0.95, h = [1.7, 2.5, 2.7, 1.5][i]; for (const s of [-1, 1]) { if (i === 3 && s > 0) continue; const hh = h * (s > 0 ? 0.86 : 1); K.limb([[s * 0.55, -0.3, z], [s * 1.75, 0.35, z], [s * 2.15, hh * 0.6, z + 0.05], [s * 1.95, hh, z + 0.1]], 0.15, 0.085, i % 2 ? old : '#8a7862', 7, 12); K.bump(s * 1.95, z, 0.18, hh, { noStand: true }); } }
    K.limb([[0, -0.1, -2.6], [0, 0.0, -1], [0, -0.05, 1.6]], 0.17, 0.15, '#7a6a55', 7, 8);
    for (const [y, x, l, a] of [[0.62, -2.02, 2.7, 0.02], [0.95, -2.12, 1.9, -0.03], [0.6, 2.0, 1.6, 0.05]]) K.box(0.07, 0.26, l, '#a89478', x, y, -0.7, 0, a, 0);
    K.limb([[-1.9, 2.3, -0.4], [-1.2, 1.5, 0.1], [-0.4, 1.2, 0.35], [-0.05, 1.45, 0.05]], 0.035, 0.03, '#d2b27a', 6, 16);
    for (let i = 0; i < 4; i++) K.put(new THREE.TorusGeometry(0.34 - (i % 2) * 0.03, 0.05, 6, 18), '#d2b27a', 1.15, 0.3 + i * 0.085, 1.0, PI / 2, 0, 0);
    K.put(new THREE.CylinderGeometry(0.3, 0.3, 0.8, 12, 1), '#a8703e', -1.25, 0.42, 1.35, 0.1, 0, 0.25); K.put(new THREE.CylinderGeometry(0.345, 0.345, 0.34, 12, 1), '#a8703e', -1.25, 0.42, 1.35, 0.1, 0, 0.25); for (const y of [-0.24, 0.24]) K.put(new THREE.CylinderGeometry(0.335, 0.335, 0.055, 12, 1), '#5a6470', -1.25 - y * 0.25, 0.42 + y * 0.96, 1.35 + y * 0.1, 0.1, 0, 0.25);
    // shells and a starfish
    for (let i = 0; i < 9; i++) { const a = K.r(0, TAU), r = K.r(1, 2.4); K.put(new THREE.SphereGeometry(0.1, 8, 5, 0, TAU, 0, PI / 2), ['#ffd8d0', '#fff4e4', '#d8c4f0'][i % 3], Math.cos(a) * r, 0.24 - Math.max(0, r - 1) * 0.15, Math.sin(a) * r, K.r(-0.5, 0.5), a, 0, 1, 0.7, 1.2); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; K.put(new THREE.ConeGeometry(0.06, 0.24, 5), '#ff8a5a', 0.95 + Math.cos(a) * 0.1, 0.4, -0.25 + Math.sin(a) * 0.1, PI / 2, 0, -a - PI / 2, 1, 1, 0.5); }
    K.lit(new THREE.SphereGeometry(0.09, 8, 6), '#8fe8ff', -1.94, 1.86, -0.52); K.box(0.2, 0.03, 0.2, '#5a6470', -1.94, 2.0, -0.52); K.box(0.2, 0.03, 0.2, '#5a6470', -1.94, 1.74, -0.52);
    K.bump(0, 0, 0.45, 0.48).bump(-1.25, 1.35, 0.36, 0.8); const R = K.done({ k: 1.8 }), r = [PI, 0.55, 0.2]; let d = 0;
    return { ...R, hold: { p: stuck([0, 0.22, 0], 1.38, r), r }, stand: [0, 1.7], top: 1.9, tick(dt, t, c) { pulse(R, 0.8 + 0.3 * Math.sin(t * 1.7)); d -= dt; if (c.near > 0 && d <= 0) { d = 0.35; const a = Math.random() * TAU; c.fx.one('splash', c.at.x + Math.cos(a) * 0.3, c.at.y + 1.1, c.at.z + Math.sin(a) * 0.3, 0, 0, 0, { life: 0.7, scale: 0.7 }); if (Math.random() < 0.3) c.fx.one('mist', c.at.x, c.at.y + 0.3, c.at.z, Math.cos(a) * 0.4, 0.1, Math.sin(a) * 0.4, { scale: 0.3, a: 0.2 }); } } };
  },
  // ---------- Sky Isles ----------
  vane() {
    const K = new Kit(11), white = '#f6f1e6', gold = '#ffd66b';
    for (const [r, h, y] of [[1.65, 0.2, 0.06], [1.25, 0.22, 0.26], [0.82, 0.3, 0.52]]) { K.cyl(r, r + 0.05, h, 8, white, 0, y, 0, 0, 0.39, 0); K.cyl(r + 0.015, r + 0.015, 0.035, 8, gold, 0, y + h / 2, 0, 0, 0.39, 0); }
    K.lit(new THREE.TorusGeometry(0.5, 0.025, 6, 32), '#d6fff4', 0, 0.7, 0, PI / 2, 0, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.lit(new THREE.BoxGeometry(0.2, 0.01, 0.03), '#d6fff4', Math.cos(a) * 0.64, 0.685, Math.sin(a) * 0.64, 0, -a, 0); }
    const G = [], cloth = ['#ff9ab0', '#8ad8ff', '#ffe27a', '#b8f08a'], ribs = [], wheels = [];
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + i * PI / 2, x = Math.cos(a) * 2.2, z = Math.sin(a) * 2.2; K.limb([[x, -0.2, z], [x * 1.04, 1.3, z * 1.04], [x * 1.12, 2.6, z * 1.12], [x * 1.02, 3.5, z * 1.02]], 0.085, 0.04, white, 7, 10); K.cyl(0.18, 0.24, 0.24, 8, white, x, 0.05, z); K.put(new THREE.SphereGeometry(0.075, 8, 6), gold, x * 1.02, 3.55, z * 1.02); K.bump(x, z, 0.16, 3, { noStand: true });
      const g = new THREE.PlaneGeometry(0.3, 2.5, 1, 14); g.translate(0, -1.25, 0); const m = new THREE.Mesh(g, worldMat({ color: cloth[i], double: true, wrap: 0.6 })); m.position.set(x * 1.03, 3.4, z * 1.03); m.userData = { a: i * 1.7, base: g.attributes.position.array.slice() }; ribs.push(m); G.push(m);
      const w = new Kit(i); for (let j = 0; j < 6; j++) { const b = j / 6 * TAU, tr = new THREE.BufferGeometry(); tr.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, Math.cos(b) * 0.36, Math.sin(b) * 0.36, 0.05, Math.cos(b + 0.62) * 0.24, Math.sin(b + 0.62) * 0.24, -0.06, 0, 0, 0, Math.cos(b + 0.62) * 0.24, Math.sin(b + 0.62) * 0.24, -0.06, Math.cos(b) * 0.36, Math.sin(b) * 0.36, 0.05], 3)); tr.computeVertexNormals(); w.put(tr, j % 2 ? '#ffffff' : cloth[(i + 1) % 4]); } w.ball(0.045, gold, 0, 0, 0.05, 1, 1, 1, 8);
      const W = w.done().group; W.position.set(x * 1.09, 2.55, z * 1.09 + 0.12); wheels.push(W); G.push(W);
    }
    // little bells of glass on a line
    for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, b = a + PI / 2, A = [Math.cos(a) * 2.35, 3.0, Math.sin(a) * 2.35], B = [Math.cos(b) * 2.35, 3.0, Math.sin(b) * 2.35], M = [(A[0] + B[0]) / 2, 2.5, (A[2] + B[2]) / 2]; if (i === 0) continue; K.limb([A, M, B], 0.014, 0.014, '#d8c89a', 4, 14); for (let j = 1; j < 6; j++) { const u = j / 6, y = 3.0 - 0.95 * u * (1 - u) * 2.1; K.lit(new THREE.ConeGeometry(0.05, 0.13, 7), j % 2 ? '#c4f4ff' : '#fff2c0', A[0] + (B[0] - A[0]) * u, y - 0.1, A[2] + (B[2] - A[2]) * u); } }
    K.bump(0, 0, 1.6, 0.16).bump(0, 0, 1.2, 0.37).bump(0, 0, 0.8, 0.66); const R = K.done({ k: 1.25 }); R.group.add(...G);
    return { ...R, hold: { p: [0, 1.72, 0], r: [0, 0, 0], float: 0.09, turn: 0.5 }, stand: [0, 1.75], top: 3.1, tick(dt, t, c) {
      const gust = 0.7 + 0.5 * Math.sin(t * 0.7) + (c.trial ? 1.2 : 0); pulse(R, 0.85 + 0.25 * Math.sin(t * 2));
      for (const m of ribs) { const P = m.geometry.attributes.position, b = m.userData.base; for (let i = 0; i < P.count; i++) { const u = -b[i * 3 + 1] / 2.5, w = Math.sin(t * 3.4 - u * 5 + m.userData.a) * 0.22 * u, l = u * u * gust * 0.85; P.setXYZ(i, b[i * 3] + l, b[i * 3 + 1] + l * 0.42 + Math.abs(w) * 0.2, w + b[i * 3] * w); } P.needsUpdate = true; m.geometry.computeVertexNormals(); }
      wheels.forEach((w, i) => { w.rotation.z += dt * (1.5 + gust * 4 + i * 0.4); });
      if (c.near > 0 && Math.random() < dt * 6) { const a = t * 1.6 + Math.random() * 1.5, r = 1 + Math.random(); c.fx.one(Math.random() < 0.5 ? 'petal' : 'mote', c.at.x + Math.cos(a) * r, c.at.y + 0.6 + Math.random() * 1.6, c.at.z + Math.sin(a) * r, -Math.sin(a) * 1.6, 0.3, Math.cos(a) * 1.6, { life: 2.4 }); }
    } };
  },
  spire() {
    const K = new Kit(13), tips = [], dark = ['#3d4152', '#343748', '#474c60'];
    for (let i = 0; i < 11; i++) {
      const a = PI / 2 + 0.78 + i / 10 * (TAU - 1.56), r = K.r(1.85, 2.4), h = K.r(1.1, 2.4) + (i > 2 && i < 8 ? 1.5 : 0), w = K.r(0.3, 0.5), lean = K.r(0.04, 0.2), x = Math.cos(a) * r, z = Math.sin(a) * r;
      const g = new THREE.CylinderGeometry(w * 0.86, w, h + 0.5, 6, 3); g.translate(0, (h - 0.5) / 2, 0); K.put(rough(g, 0.03, i), dark[i % 3], x, 0, z, Math.sin(a) * -lean, K.r(0, 1), Math.cos(a) * lean); K.bump(x, z, w * 0.95, h * 0.95, { noStand: true });
      const tx = x - Math.cos(a) * Math.sin(lean) * h, tz = z - Math.sin(a) * Math.sin(lean) * h; tips.push([tx, h * 0.98, tz]);
      // lightning turned to glass, running down the stone
      const inn = 0.96, p = []; for (let j = 0; j < 6; j++) { const u = j / 5; p.push([x - Math.cos(a) * (w * inn + Math.sin(lean) * h * (1 - u)) + K.r(-0.08, 0.08), Math.max(0.02, h * (1 - u) * 0.95), z - Math.sin(a) * (w * inn + Math.sin(lean) * h * (1 - u)) + K.r(-0.08, 0.08)]); } K.limb(p, 0.02, 0.035, '#ffe35a', 4, 12, true);
    }
    K.put(rough(new THREE.CylinderGeometry(0.42, 0.6, 0.8, 6, 2), 0.05), dark[0], 0, 0.36, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.2; K.limb([[Math.cos(a) * 0.1, 0.785, Math.sin(a) * 0.1], [Math.cos(a) * 0.4, 0.775, Math.sin(a) * 0.4], [Math.cos(a + 0.15) * 0.6, 0.35, Math.sin(a + 0.15) * 0.6], [Math.cos(a) * 1.3, 0.03, Math.sin(a) * 1.3]], 0.018, 0.012, '#fff0a0', 4, 10, true); }
    for (let i = 0; i < 8; i++) { const a = K.r(0, TAU), r = K.r(0.9, 2.6); K.rock(K.r(0.1, 0.24), dark[i % 3], Math.cos(a) * r, 0.04, Math.sin(a) * r); }
    K.bump(0, 0, 0.55, 0.76); const R = K.done({ k: 1.6 }); let next = 1, fl = 0;
    return { ...R, hold: { p: [0, 2.05, 0], r: [PI, 0, 0], float: 0.07, turn: 0.25 }, stand: [0, 1.7], top: 4, tick(dt, t, c) {
      fl = Math.max(0, fl - dt * 3); pulse(R, 0.55 + fl * 1.4 + 0.15 * Math.sin(t * 9) * Math.sin(t * 1.3)); next -= dt * (c.trial ? 2 : 1); if (next > 0 || c.near <= 0) return; next = 0.9 + Math.random() * 2.2; fl = 1; const s = tips[Math.floor(Math.random() * tips.length)], w = c.world;
      if (c.sfx) c.sfx.bolt(w(s[0], s[1], s[2]), w(0, 1.6 + Math.random() * 0.4, 0), { color: '#ffe14a', width: 0.09, life: 0.26, forks: 2 }); const q = w(0, 1.5, 0); c.fx.burst('spark', q.x, q.y, q.z, 8, 3.5, { col: [3, 2.6, 0.9] }); if (c.zap) c.zap();
    } };
  },
  dais() {
    const K = new Kit(15), marble = '#fbf5e8', gold = '#ffcf58';
    for (const [r, h, y] of [[2.5, 0.2, 0.02], [1.95, 0.2, 0.2], [1.4, 0.2, 0.38]]) { K.cyl(r, r + 0.04, h, 32, marble, 0, y, 0); K.put(new THREE.TorusGeometry(r, 0.02, 5, 48), gold, 0, y + h / 2, 0, PI / 2, 0, 0); }
    // the sun laid into the floor
    K.lit(new THREE.CircleGeometry(0.36, 32), '#ffe08a', 0, 0.486, 0, -PI / 2, 0, 0); K.lit(new THREE.RingGeometry(1.12, 1.17, 48), '#ffd860', 0, 0.486, 0, -PI / 2, 0, 0);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, l = i % 2 ? 0.34 : 0.56, tr = new THREE.BufferGeometry(); tr.setAttribute('position', new THREE.Float32BufferAttribute([0.42, 0, 0.055, 0.42 + l, 0, 0, 0.42, 0, -0.055].map((v, j) => j % 3 === 2 ? v * (i % 2 ? 1 : 1.5) : v), 3)); tr.computeVertexNormals(); K.lit(tr, '#ffd860', 0, 0.487, 0, 0, a, 0); }
    const col = (x, z, h, whole) => { K.cyl(0.32, 0.34, 0.16, 12, marble, x, 0.08, z); const g = new THREE.CylinderGeometry(0.21, 0.24, h, 16, 4), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), k = 1 - 0.08 * (Math.round(a / TAU * 16) % 2); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); if (!whole && P.getY(i) > h / 2 - 0.01) P.setY(i, h / 2 + 0.24 * Math.cos(a - 1) - 0.1); } g.computeVertexNormals(); K.put(g, marble, x, 0.15 + h / 2, z); if (whole) { K.cyl(0.36, 0.25, 0.18, 12, gold, x, 0.22 + h, z); K.box(0.76, 0.1, 0.76, marble, x, 0.36 + h, z); } K.bump(x, z, 0.33, h + 0.2, { noStand: true }); };
    col(-2.2, -2.1, 2.7, true); col(2.2, -2.1, 2.7, true); col(-3.05, 0.2, 1.5); col(3.05, 0.2, 0.8); col(0, -3.0, 2.0);
    K.box(5.2, 0.26, 0.5, marble, 0, 3.4, -2.1); K.box(5.3, 0.07, 0.56, gold, 0, 3.56, -2.1);
    for (const [x, z, a, l] of [[2.7, 1.7, 0.6, 0.9], [3.4, 1.15, 0.9, 0.55]]) K.cyl(0.22, 0.22, l, 14, marble, x, 0.2, z, 0, a, PI / 2);
    K.bump(0, 0, 2.45, 0.12).bump(0, 0, 1.9, 0.3).bump(0, 0, 1.36, 0.48); const R = K.done({ k: 1.35 }), r = [0, 0.4, PI - 0.5], tip = [0, 0.36, 0], d = new V(0, -1, 0).applyEuler(new THREE.Euler(...r));
    // the sunbeam it is a piece of
    const g = new THREE.CylinderGeometry(0.95, 0.22, 15, 20, 1, true); g.translate(0, 7.5, 0); const beam = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 u; varying vec3 n, w; void main(){ u = uv; n = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.); w = normalize(-m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec2 u; varying vec3 n, w; uniform float k; void main(){ float e = pow(abs(dot(normalize(n), w)), 1.6); gl_FragColor = vec4(vec3(1., .84, .46) * e * (1. - u.y) * (.25 + .75 * smoothstep(.0, .16, u.y)) * k * .42, 1.); }' }));
    beam.position.set(...tip); beam.quaternion.setFromUnitVectors(new V(0, 1, 0), d); beam.renderOrder = 4; R.group.add(beam);
    return { ...R, beam, hold: { p: stuck(tip, 1.72, r), r }, stand: [0.2, 1.75], top: 2.6, tick(dt, t, c) { pulse(R, 0.85 + 0.25 * Math.sin(t * 1.2)); beam.material.uniforms.k.value = (c.taken ? 0.25 : 1) * (0.85 + 0.15 * Math.sin(t * 0.9)); if (c.near > 0 && Math.random() < dt * 7) { const u = Math.random() * 3, q = c.world(d.x * u + (Math.random() - 0.5) * 0.7, 0.4 + d.y * u, d.z * u + (Math.random() - 0.5) * 0.7); c.fx.one('gold', q.x, q.y, q.z, 0, 0.2, 0, { life: 2.5, scale: 0.6 }); } } };
  },
  belfry() {
    const K = new Kit(17), stone = ['#efe7d6', '#e4dac6', '#f6f0e2'], wood = '#8c6a48';
    const pillar = (s, n) => { for (let i = 0; i < n; i++) K.put(rough(new THREE.BoxGeometry(0.78, 0.44, 0.78, 2, 1, 2), 0.02, i + s), stone[(i + (s > 0 ? 1 : 0)) % 3], s * 1.55 + K.r(-0.03, 0.03), 0.2 + i * 0.44, K.r(-0.03, 0.03), 0, K.r(-0.06, 0.06), 0); K.box(1.0, 0.16, 1.0, stone[2], s * 1.55, 0.06, 0); K.wall(s * 1.55, 0, 0.42, 0.42, n * 0.44, 0, { noStand: true }); };
    pillar(-1, 8); pillar(1, 7); K.put(rough(new THREE.BoxGeometry(0.6, 0.3, 0.7, 2, 1, 2), 0.05), stone[1], 1.5, 3.2, 0.03, 0.1, 0.2, 0.14);
    // the beam it hangs from, and what is left of the roof
    K.box(4.1, 0.26, 0.3, wood, 0, 3.55, 0, 0, 0, 0.035); K.box(0.2, 0.2, 1.9, wood, -1.5, 3.76, 0); K.cyl(0.13, 0.13, 0.34, 10, '#7a8494', 0, 3.5, 0, PI / 2, 0, 0);
    for (const s of [-1, 1]) K.limb([[-1.5, 3.8, s * 0.85], [-1.45, 4.5, s * 0.4], [-1.42, 4.95, 0]], 0.09, 0.07, wood, 6, 6); K.limb([[-1.42, 4.92, 0], [-0.4, 4.86, 0]], 0.08, 0.05, wood, 6, 4);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { if (i + j > 4) continue; for (const s of [-1, 1]) { if (s > 0 && i > 1) continue; K.box(0.32, 0.05, 0.5, ['#7d9cc4', '#6f8db6', '#8cabd0'][(i + j) % 3], -1.75 + i * 0.32, 4.02 + j * 0.31, s * (0.94 - j * 0.27), s * 0.86, 0, K.r(-0.04, 0.04)); } }
    // fallen stones, a rope, and the rooks' old nest
    for (let i = 0; i < 7; i++) { const a = K.r(0.4, 5.8), r = K.r(1.4, 2.8); K.put(rough(new THREE.BoxGeometry(K.r(0.3, 0.6), 0.3, 0.36, 2, 1, 2), 0.04, i), stone[i % 3], Math.sin(a) * r, 0.1, -Math.cos(a) * r, K.r(-0.3, 0.3), a, K.r(-0.3, 0.3)); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; K.put(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 4), i % 2 ? '#a88a58' : '#8a6e44', 1.5 + Math.cos(a) * 0.24, 3.42 + (i % 3) * 0.045, Math.sin(a) * 0.24, 0, -a + PI / 2 + K.r(-0.3, 0.3), PI / 2 + K.r(-0.2, 0.2)); } for (const [x, z] of [[-0.06, 0.03], [0.07, -0.04], [0.01, 0.1]]) K.ball(0.065, '#bfe4ee', 1.5 + x, 3.47, z, 1, 1.25, 1, 8);
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1; K.rock(K.r(0.08, 0.18), '#a5c878', s * 1.55 + K.r(-0.4, 0.4), K.r(0.05, 2.8), 0.4, 1, 0.6, 0.35); }
    const R = K.done();
    return { ...R, hold: { p: [0, 3.36, 0], r: [PI, PI / 2, 0], sway: 0.13 }, stand: [0, 1.5], top: 3.4, tick(dt, t, c) { if (c.near > 0 && Math.random() < dt * 5) c.fx.one('mote', c.at.x + (Math.random() - 0.5) * 4, c.at.y + 0.5 + Math.random() * 3, c.at.z + (Math.random() - 0.5) * 3, 0.1, 0.05, 0.1); } };
  },
  // ---------- Neon City ----------
  sign() {
    const K = new Kit(19), steel = '#4a5068', dark = '#2a2d3e';
    for (const s of [-1, 1]) { K.cyl(0.09, 0.11, 3.9, 8, steel, s * 2.1, 1.9, -0.7); K.box(0.5, 0.1, 0.5, dark, s * 2.1, 0.04, -0.7); K.bump(s * 2.1, -0.7, 0.2, 3.6, { noStand: true }); } K.box(4.5, 0.12, 0.12, steel, 0, 3.82, -0.7);
    const S = new THREE.Group(); S.position.set(-2.0, 3.55, -0.62); S.rotation.z = -0.17; const F = new Kit(20); F.box(4.0, 1.45, 0.2, dark, 2.0, -0.72, 0).box(4.12, 0.09, 0.26, steel, 2.0, 0.02, 0).box(4.12, 0.09, 0.26, steel, 2.0, -1.46, 0); for (const x of [0, 4]) F.box(0.09, 1.55, 0.26, steel, x, -0.72, 0); for (let i = 0; i < 5; i++) F.cyl(0.03, 0.03, 0.05, 6, '#8a90a8', 0.2 + i * 0.9, 0.0, 0.14, PI / 2, 0, 0); S.add(F.done().group);
    // OPEN LATE: half of it still tries
    const word = (txt, color, x, y, on) => { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const q = c.getContext('2d'); q.font = '900 128px "Arial Black", Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; if (on) { q.shadowColor = color; q.shadowBlur = 26; } q.lineWidth = 9; q.strokeStyle = on ? color : '#5a5f74'; q.strokeText(txt, 256, 84); if (on) { q.shadowBlur = 0; q.lineWidth = 3; q.strokeStyle = '#fff'; q.strokeText(txt, 256, 84); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 0.58), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, blending: on ? THREE.AdditiveBlending : THREE.NormalBlending })); m.position.set(x, y, 0.115); S.add(m); return m; };
    word('OPEN', '#ff5ad0', 1.1, -0.42, false); word('LATE', '#5ae8ff', 2.95, -1.02, false); const open = word('OPEN', '#ff5ad0', 1.1, -0.42, true), late = word('LATE', '#5ae8ff', 2.95, -1.02, true);
    // crates, cables, a bin
    for (const [x, z, s, a] of [[0, 0.1, 0.84, 0.25], [-1.25, 0.25, 0.7, -0.3], [1.3, 0.0, 0.62, 0.6], [-1.2, -0.02, 0.5, 0.2]]) { const y = x === -1.2 ? 0.95 : s / 2; K.box(s, s, s, '#5b4a78', x, y, z, 0, a, 0); for (const h of [-1, 1]) K.box(s + 0.04, 0.07, s + 0.04, '#33284a', x, y + h * (s / 2 - 0.05), z, 0, a, 0); K.lit(new THREE.BoxGeometry(s * 0.5, 0.035, 0.02), x ? '#5ae8ff' : '#ff5ad0', x + Math.sin(a) * (s / 2 + 0.02), y, z + Math.cos(a) * (s / 2 + 0.02), 0, a, 0); if (y < 0.9) K.wall(x, z, s / 2, s / 2, s, -a); }
    K.limb([[1.9, 2.5, -0.6], [1.7, 1.4, -0.3], [1.2, 0.9, 0.35], [0.5, 1.0, 0.35], [0.12, 0.92, 0.1]], 0.035, 0.03, '#15161f', 6, 18); K.limb([[-1.9, 3.3, -0.6], [-2.4, 1.6, -0.2], [-1.9, 0.12, 0.7], [-0.6, 0.04, 1.0], [0.6, 0.04, 0.9]], 0.035, 0.03, '#15161f', 6, 20);
    K.cyl(0.3, 0.26, 0.8, 10, '#3a5a5a', 2.0, 0.4, 0.4); K.cyl(0.34, 0.34, 0.07, 10, '#2a4444', 2.02, 0.84, 0.4, 0.08, 0, 0.05); K.bump(2.0, 0.4, 0.3, 0.86);
    const R = K.done({ k: 1.6 }); R.group.add(S); let sp = 1;
    return { ...R, hold: { p: stuck([-0.13, 0.56, 0.12], 0.84, [PI, 0.2, 0.34]), r: [PI, 0.2, 0.34], pair: { p: stuck([0.13, 0.56, 0.12], 0.84, [PI, -0.2, -0.34]), r: [PI, -0.2, -0.34] } }, stand: [0, 1.5], top: 1.7, tick(dt, t, c) {
      const f = (s) => (Math.sin(t * 13 + s) + Math.sin(t * 31 + s * 2) > (c.trial ? -0.4 : 0.5) ? 1 : 0.1), k = t % 7 < 2.6 ? f(0) : 0.06; open.material.color.setScalar(1.7 * k); late.material.color.setScalar(1.7 * (t % 5 < 3.4 ? f(4) : 0.1)); pulse(R, 0.7 + 0.3 * Math.sin(t * 5)); S.rotation.z = -0.17 + Math.sin(t * 0.9) * 0.012;
      sp -= dt; if (c.near > 0 && sp <= 0) { sp = 0.8 + Math.random() * 2.4; const q = c.world(1.9, 2.5, -0.55); c.fx.burst('spark', q.x, q.y, q.z, 9, 2.6, { col: [1.2, 2.6, 3] }); }
    } };
  },
  cryo() {
    const K = new Kit(21), met = '#9aa4b8', dark = '#3a4254', ice = '#c4ecff';
    K.cyl(1.25, 1.4, 0.32, 20, dark, 0, 0.12, 0); K.cyl(1.16, 1.22, 0.1, 20, met, 0, 0.33, 0); K.lit(new THREE.TorusGeometry(1.26, 0.035, 6, 40), '#7fe8ff', 0, 0.27, 0, PI / 2, 0, 0);
    K.cyl(1.22, 1.16, 0.2, 20, met, 0, 3.05, 0); K.cyl(0.8, 1.2, 0.36, 20, dark, 0, 3.32, 0); K.lit(new THREE.TorusGeometry(1.19, 0.03, 6, 40), '#7fe8ff', 0, 2.96, 0, PI / 2, 0, 0);
    for (const a of [-2.75, -PI / 2, -0.39]) { K.box(0.16, 2.7, 0.12, met, Math.cos(a) * 1.13, 1.65, Math.sin(a) * 1.13, 0, -a + PI / 2, 0); K.bump(Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0.24, 3.2, { noStand: true }); }
    for (let i = 0; i < 4; i++) { const a = -2.6 + i * 0.7, x = Math.cos(a), z = Math.sin(a); K.limb([[x * 0.7, 3.4, z * 0.7], [x * 1.4, 3.7, z * 1.4], [x * 2.0, 2.6, z * 2.0], [x * 1.9, 0.6, z * 1.9], [x * 2.4, -0.1, z * 2.4]], 0.11, 0.11, i % 2 ? dark : '#c06a4a', 8, 20); }
    // the panel that still counts, and the ice that has grown out over the years
    K.box(0.5, 0.9, 0.2, dark, 1.75, 0.45, 0.6, 0, -0.5, 0); K.box(0.46, 0.34, 0.06, '#14202e', 1.69, 0.84, 0.7, -0.4, -0.5, 0); for (let i = 0; i < 4; i++) K.lit(new THREE.BoxGeometry(0.07, 0.03 + i * 0.04, 0.02), i === 3 ? '#ff6a6a' : '#7fffd0', 1.58 + i * 0.075, 0.83, 0.71 + i * 0.04, -0.4, -0.5, 0); K.bump(1.75, 0.6, 0.3, 0.9);
    const R = K.done({ k: 1.5 }), I = new Kit(22);
    for (let i = 0; i < 24; i++) { const a = K.r(0, TAU), r = K.r(1.25, 2.1), h = K.r(0.2, 0.95) * (Math.sin(a) > 0.6 ? 0.35 : 1); I.put(new THREE.CylinderGeometry(0.0, K.r(0.07, 0.17), h, 5), i % 3 ? ice : '#eaf8ff', Math.cos(a) * r, h * 0.4, Math.sin(a) * r, Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); }
    for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, h = K.r(0.12, 0.5); I.put(new THREE.ConeGeometry(0.045, h, 5), ice, Math.cos(a) * 1.12, 2.95 - h / 2, Math.sin(a) * 1.12, PI, 0, 0); }
    const im = new THREE.Mesh(merge(I.s), worldMat({ vc: true, wrap: 0.8, rim: 1.4, emissive: '#2a5a78', ei: 0.55 })); im.castShadow = true; R.group.add(im);
    // frosted glass round the back
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 2.62, 30, 1, true, PI * 0.42, PI * 1.16), worldMat({ color: '#bfe8ff', transparent: true, opacity: 0.32, double: true, depthWrite: false, rim: 1.5, emissive: '#3a7a9a', ei: 0.35 })); gl.position.y = 1.65; gl.renderOrder = 3; R.group.add(gl);
    K.bump(0, 0, 1.2, 0.36);
    return { ...R, hold: { p: [0, 2.18, 0], r: [PI, 0, 0], float: 0.06, turn: 0.22 }, stand: [0, 1.6], top: 3.5, tick(dt, t, c) { pulse(R, 0.8 + 0.25 * Math.sin(t * 1.9)); if (c.near > 0 && Math.random() < dt * 5) { const a = Math.random() * PI, r = 0.9 + Math.random() * 0.8, q = c.world(Math.cos(a) * r, 0.35, Math.sin(a) * r); c.fx.one('mist', q.x, q.y, q.z, 0, 0.05, 0.1, { scale: 0.26, a: 0.24, col: [0.8, 0.94, 1], life: 2 }); if (Math.random() < 0.5) { const w = c.world((Math.random() - 0.5) * 1.2, 2.6, (Math.random() - 0.5) * 1.2); c.fx.one('star', w.x, w.y, w.z, 0, -0.5, 0, { col: [1.4, 2.4, 3], scale: 0.35, life: 1.6 }); } } } };
  },
  stage() {
    const K = new Kit(23), dark = '#26283c', mid = '#3a3d58', pink = '#ff8ad8', gold = '#ffb84a';
    K.cyl(2.5, 2.6, 0.42, 28, dark, 0, 0.18, 0); K.cyl(2.44, 2.44, 0.03, 28, mid, 0, 0.4, 0); K.lit(new THREE.TorusGeometry(2.54, 0.04, 6, 60), pink, 0, 0.36, 0, PI / 2, 0, 0); K.box(1.3, 0.2, 0.5, mid, 0, 0.09, 2.72); K.lit(new THREE.BoxGeometry(1.3, 0.03, 0.03), gold, 0, 0.19, 2.96);
    // the truss with its lamps
    for (const s of [-1, 1]) { for (const o of [-0.12, 0.12]) { K.cyl(0.03, 0.03, 3.5, 6, '#9aa0b8', s * 2.05 + o, 2.0, -1.2); } for (let i = 0; i < 8; i++) K.cyl(0.018, 0.018, 0.48, 4, '#9aa0b8', s * 2.05, 0.6 + i * 0.42, -1.2, 0, 0, i % 2 ? 0.55 : -0.55); K.bump(s * 2.05, -1.2, 0.2, 3.7, { noStand: true }); }
    for (const o of [3.6, 3.84]) K.cyl(0.03, 0.03, 4.34, 6, '#9aa0b8', 0, o, -1.2, 0, 0, PI / 2); for (let i = 0; i < 10; i++) K.cyl(0.018, 0.018, 0.48, 4, '#9aa0b8', -1.9 + i * 0.42, 3.72, -1.2, 0, 0, i % 2 ? 1.05 : -1.05);
    const beams = []; for (let i = 0; i < 4; i++) { const x = -1.35 + i * 0.9, c = [pink, '#5ae8ff', gold, '#a88aff'][i]; K.cyl(0.13, 0.17, 0.3, 10, '#15161f', x, 3.42, -1.12, -0.5, 0, 0); K.lit(new THREE.CircleGeometry(0.13, 12), c, x, 3.28, -1.03, PI / 2 - 0.5, 0, 0); const g = new THREE.CylinderGeometry(0.12, 0.72, 3.0, 16, 1, true); g.translate(0, -1.5, 0); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.position.set(x, 3.3, -1.05); m.rotation.x = -0.45; m.renderOrder = 4; beams.push(m); }
    // two towers of loudspeakers
    const cones = []; for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { const y = 0.42 + 0.42 + i * 0.84; K.box(0.94, 0.8, 0.72, i % 2 ? '#5a3a8a' : '#452c70', s * 1.75, y, -0.45, 0, -s * 0.35, 0); K.box(0.98, 0.05, 0.76, gold, s * 1.75, y + 0.39, -0.45, 0, -s * 0.35, 0); const c = new Kit(i); c.cyl(0.3, 0.3, 0.05, 18, '#15161f', 0, 0, 0, PI / 2, 0, 0).put(new THREE.ConeGeometry(0.25, 0.12, 18, 1, true), '#2c2e44', 0, 0, 0.03, -PI / 2, 0, 0).ball(0.09, gold, 0, 0, 0.03, 1, 1, 0.6, 10).lit(new THREE.TorusGeometry(0.3, 0.022, 6, 28), i % 2 ? '#5ae8ff' : pink, 0, 0, 0.03); const C = c.done({ k: 1.7 }).group, n = new V(-Math.sin(s * 0.35), 0, Math.cos(s * 0.35)); C.position.set(s * 1.75 + n.x * 0.38, y, -0.45 + n.z * 0.38); C.rotation.y = -s * 0.35; cones.push(C); } K.wall(s * 1.75, -0.45, 0.47, 0.36, 2.94, s * 0.35, { noStand: true }); }
    // floor tiles that light up on the beat, and the stand the pair hangs on
    const tiles = []; for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * 0.68, z = (Math.floor(i / 3) - 1) * 0.68 + 0.65, m = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 0.62), glowMat([pink, '#5ae8ff', gold, '#a88aff'][(i * 7) % 4], { k: 0.3 })); m.position.set(x, 0.425, z); m.userData.c = m.material.color.clone().multiplyScalar(1 / 0.3); tiles.push(m); }
    K.cyl(0.3, 0.34, 0.07, 14, mid, 0, 0.46, 0); K.cyl(0.04, 0.04, 1.05, 8, '#9aa0b8', 0, 0.95, 0); K.cyl(0.035, 0.035, 0.9, 8, '#9aa0b8', 0, 1.46, 0, 0, 0, PI / 2);
    K.bump(0, 0, 2.5, 0.42).bump(0, 0, 0.2, 1.5, { noStand: true }).wall(0, 2.72, 0.65, 0.25, 0.19); const R = K.done({ k: 1.6 }); R.group.add(...beams, ...cones, ...tiles); let was = 0;
    return { ...R, hold: { p: [-0.34, 1.36, 0.05], r: [0, 0.25, 0], pair: { p: [0.34, 1.36, 0.05], r: [0, -0.25, 0] }, beat: 0.05 }, stand: [0, 1.5], base: 0.42, top: 2.2, tick(dt, t, c) {
      const b = t % 0.6 / 0.6, k = Math.pow(1 - b, 3), n = Math.floor(t / 0.6), live = c.trial ? 1 : c.near > 0 ? 0.6 : 0.25; pulse(R, 0.6 + k * 0.7 * live); cones.forEach((m, i) => m.scale.set(1 + k * 0.07 * live, 1 + k * 0.07 * live, 1 + k * 0.5 * live));
      tiles.forEach((m, i) => { const on = hash(i, n, 5) > 0.55; m.material.color.copy(m.userData.c).multiplyScalar(on ? 0.12 + k * 1.1 * live : 0.09); }); beams.forEach((m, i) => { m.rotation.z = Math.sin(t * 0.9 + i * 1.3) * 0.32; m.material.opacity = 0.05 + 0.1 * live * (hash(i, n, 2) > 0.4 ? 0.5 + k : 0.3); });
      if (n !== was) { was = n; if (c.near > 0 && c.beat) c.beat(n); }
    } };
  }
};
export function buildRest(kind) { const R = KINDS[kind](); R.kind = kind; return R; }
export const REST_KINDS = Object.keys(KINDS);
