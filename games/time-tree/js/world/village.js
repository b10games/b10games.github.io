// Mossbrook, the beanfolk village by Silverthread River (Magic Forest). Round cottages with thatched roofs,
// mushroom houses, a house in a giant stump, Elder Rowan's hollow tree, Bramble's smithy, Marigold's
// market, the well with the little Heartling sapling in the middle of the square, the mill with its water
// wheel, Fennick's jetty, Thistle's vegetable plots, the stone bridge, fences, lanterns strung between the
// houses (lit at night), smoke from the chimneys.
// Everything is built from code and merged into a handful of meshes, so the whole village costs only a few
// draw calls. Buildings get colliders (walls you bump into, a bridge you walk on).
import { THREE, worldMat, glowMat, blobGeo, tubeGeo, merge, tint, TAU, clamp, lerp } from '../core/engine.js';
import { rng } from '../core/noise.js';
import { clearGrass } from './forest_layout.js';

const V3 = THREE.Vector3, _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new V3(1, 1, 1);
const UP = new V3(0, 1, 0);
const C = {
  plaster: ['#f3e7cc', '#efe0c0', '#f6edd9', '#ead7b4', '#f2dcc8'], stone: '#a8a092', stone2: '#8c8478', wood: '#8a5a34', wood2: '#6b4429', dark: '#4a2f1d',
  thatch: '#d9a24e', thatch2: '#b98a3e', door: ['#7a4a2a', '#3f6e8a', '#8a3a3a', '#4f7a3a', '#6a4a8a'], glass: '#ffd27a', moss: '#5f9a3a',
  cap: ['#d8463a', '#e07a2a', '#c43a6a', '#7a5ad8'], slate: ['#4f6d8a', '#a54a32', '#5a7a4a']
};

// a little workshop that turns parts into the village's few big meshes
class Kit {
  constructor() { this.L = { wall: [], roof: [], glass: [], cloth: [] }; this.m = new THREE.Matrix4(); }
  at(x, y, z, ry = 0) { this.m.compose(new V3(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s); this.ry = ry; this.o = new V3(x, y, z); return this; }
  // add a geometry (in the current building's own space)
  add(list, g, color, extra) { tint(g, color, extra); g.applyMatrix4(this.m); this.L[list].push(g); return g; }
  // the same with a local placement first
  addAt(list, g, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, extra) {
    g.applyMatrix4(new THREE.Matrix4().compose(new V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new V3(sx, sy, sz)));
    return this.add(list, g, color, extra);
  }
  // a point of the current building in world space
  w(x, y, z) { return new V3(x, y, z).applyMatrix4(this.m); }
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// (some of the village's parts are used again at the end of time: end_scenes.js)
export const PARTS = { Kit, well, stall, barrel, crate, roundHouse, lanternPost, stringLights, mats: () => ({ wall: worldMat({ vc: true, wrap: 0.45, rim: 0.3 }), roof: worldMat({ vc: true, wrap: 0.5, leaf: true }), glass: worldMat({ vc: true, glow: true, wrap: 0.5 }), cloth: worldMat({ vc: true, wrap: 0.6, double: true }) }) };
const cyl = (r0, r1, h, s = 12, open = false) => new THREE.CylinderGeometry(r0, r1, h, s, 1, open);
const sph = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);
// shade a part from bottom to top (walls darker at the foot, roofs darker at the eaves)
function grade(g, y0, y1, k0 = 0.78, k1 = 1.06) {
  const p = g.attributes.position, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) { const k = lerp(k0, k1, clamp((p.getY(i) - y0) / (y1 - y0), 0, 1)); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); }
  return g;
}
// a thatched cone that droops at the eaves, with uneven straw
function thatchGeo(R, H, seg = 22, seed = 1) {
  const g = new THREE.ConeGeometry(R, H, seg, 6, true), p = g.attributes.position, r = rng(seed);
  const jit = []; for (let i = 0; i <= seg; i++) jit.push(r());
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = (y + H / 2) / H, a = Math.atan2(z, x), j = jit[Math.round(((a + Math.PI) / TAU) * seg) % (seg + 1)];
    const bulge = 1 + Math.sin(t * Math.PI) * 0.12, droop = t < 0.15 ? (0.15 - t) * 1.6 : 0;
    p.setXYZ(i, x * bulge * (1 + j * 0.05), y - droop * (0.6 + j * 0.5), z * bulge * (1 + j * 0.05));
  }
  g.computeVertexNormals(); return g;
}
function door(k, R, H = 1.9, col = '#7a4a2a') {
  // a round-topped wooden door with planks, iron straps and a brass knob, and a little stone step
  const W = 1.1;
  k.addAt('wall', box(W, H - W / 2, 0.14), col, 0, (H - W / 2) / 2, R + 0.02);
  k.addAt('wall', new THREE.CylinderGeometry(W / 2, W / 2, 0.14, 14, 1, false, -Math.PI / 2, Math.PI), col, 0, H - W / 2, R + 0.02, Math.PI / 2, 0, 0);
  for (const y of [0.45, H - 0.75]) k.addAt('wall', box(W * 0.98, 0.07, 0.17), '#3a3a3a', 0, y, R + 0.03);
  k.addAt('wall', sph(0.06), '#e8b84a', 0.36, H * 0.48, R + 0.12);
  k.addAt('wall', new THREE.TorusGeometry(W / 2 + 0.06, 0.07, 6, 16, Math.PI), C.wood2, 0, H - W / 2, R + 0.05);
  k.addAt('wall', box(0.08, H - W / 2, 0.16), C.wood2, -W / 2 - 0.04, (H - W / 2) / 2, R + 0.05); k.addAt('wall', box(0.08, H - W / 2, 0.16), C.wood2, W / 2 + 0.04, (H - W / 2) / 2, R + 0.05);
  k.addAt('wall', cyl(0.8, 0.9, 0.2, 10), C.stone, 0, 0.05, R + 0.45);
}
function roundWindow(k, x, y, z, ry, r = 0.36) {
  k.addAt('glass', new THREE.CircleGeometry(r, 16), C.glass, x, y, z, 0, ry, 0, 1, 1, 1, { glow: 0.45 });
  k.addAt('wall', new THREE.TorusGeometry(r + 0.03, 0.065, 6, 18), C.wood2, x, y, z, 0, ry, 0);
  k.addAt('wall', box(0.05, r * 2, 0.05), C.wood2, x, y, z, 0, ry, 0); k.addAt('wall', box(r * 2, 0.05, 0.05), C.wood2, x, y, z, 0, ry, 0);
}
function squareWindow(k, x, y, z, ry, w = 0.8, h = 0.9) {
  k.addAt('glass', new THREE.PlaneGeometry(w, h), C.glass, x, y, z, 0, ry, 0, 1, 1, 1, { glow: 0.45 });
  const f = (gx, gy, gw, gh) => { const g = box(gw, gh, 0.1); g.translate(gx, gy, 0.02); k.addAt('wall', g, C.wood2, x, y, z, 0, ry, 0); };
  f(0, h / 2, w + 0.16, 0.09); f(0, -h / 2, w + 0.22, 0.12); f(-w / 2, 0, 0.09, h); f(w / 2, 0, 0.09, h); f(0, 0, 0.05, h); f(0, 0, w, 0.05);
  // a flower box underneath
  const fb = box(w + 0.2, 0.22, 0.3); fb.translate(0, -h / 2 - 0.2, 0.16); k.addAt('wall', fb, C.wood, x, y, z, 0, ry, 0);
  const R = rng(Math.round(x * 31 + z * 17));
  for (let i = 0; i < 5; i++) { const s = sph(0.08 + R() * 0.04, 6, 5); s.translate(-w / 2 + 0.1 + i * (w - 0.2) / 4, -h / 2 - 0.04, 0.17); k.addAt('wall', s, ['#ff6b8a', '#ffd23a', '#ff8a3a', '#c86bff', '#ffffff'][(i + Math.floor(R() * 5)) % 5], x, y, z, 0, ry, 0); }
}
function chimney(k, x, y0, z, h, fx, smoke) {
  k.addAt('wall', box(0.7, h, 0.7), C.stone2, x, y0 + h / 2, z);
  k.addAt('wall', box(0.85, 0.18, 0.85), C.stone, x, y0 + h, z);
  smoke.push(k.w(x, y0 + h + 0.2, z));
}

// ---------- houses ----------
function roundHouse(k, o, smoke) {
  const R = o.R || 3.2, H = o.H || 3.0, r = rng(o.seed || 1), wallC = o.wall || C.plaster[0];
  k.addAt('wall', cyl(R * 1.1, R * 1.14, 0.9, 22), C.stone, 0, -0.15, 0);
  grade(k.addAt('wall', cyl(R, R * 1.03, H, 22), wallC, 0, H / 2 + 0.3, 0), 0.3, H + 0.3, 0.86, 1.04);
  // timber posts
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.39; k.addAt('wall', box(0.18, H, 0.18), C.wood, Math.sin(a) * R * 1.0, H / 2 + 0.3, Math.cos(a) * R * 1.0, 0, a, 0); }
  k.addAt('wall', new THREE.TorusGeometry(R * 1.01, 0.1, 6, 26), C.wood, 0, H + 0.25, 0, Math.PI / 2, 0, 0);
  // thatched roof with a knob on top
  const RH = o.roofH || 3.6, rg = thatchGeo(R * 1.42, RH, 22, o.seed || 1);
  grade(k.addAt('roof', rg, o.roof || C.thatch, 0, H + 0.3 + RH / 2 - 0.25, 0), H, H + RH, 0.72, 1.08);
  k.addAt('roof', sph(0.32, 10, 8), C.thatch2, 0, H + RH + 0.05, 0);
  door(k, R, 1.95, o.door || C.door[0]);
  for (const a of o.windows || [1.3, -1.3, 2.4]) roundWindow(k, Math.sin(a) * (R + 0.03), 1.75, Math.cos(a) * (R + 0.03), a);
  if (o.chimney !== false) chimney(k, R * 0.55, H + 0.8, -R * 0.35, 2.8, 0, smoke);
  if (o.dormer) { k.addAt('roof', thatchGeo(0.9, 1.2, 10, 3), C.thatch2, 0, H + 1.6, R * 0.95, 0.9, 0, 0); roundWindow(k, 0, H + 1.25, R * 1.12, 0, 0.26); }
}
function mushroomHouse(k, o, smoke) {
  const R = o.R || 2.8, H = o.H || 3.4, capC = o.cap || C.cap[0], r = rng(o.seed || 3);
  k.addAt('wall', cyl(R * 1.08, R * 1.15, 0.8, 18), C.stone, 0, -0.1, 0);
  const st = new THREE.CylinderGeometry(R * 0.92, R, H, 20, 4, true), p = st.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / H + 0.5, b = 1 + Math.sin(y * Math.PI) * 0.07; p.setX(i, p.getX(i) * b); p.setZ(i, p.getZ(i) * b); } st.computeVertexNormals();
  grade(k.addAt('wall', st, '#f4ecdc', 0, H / 2 + 0.3, 0), 0.3, H, 0.84, 1.02);
  // the cap: a wide dome with white spots and gills underneath
  const cr = R * 1.75, cap = new THREE.SphereGeometry(cr, 26, 12, 0, TAU, 0, Math.PI * 0.5), cp = cap.attributes.position;
  for (let i = 0; i < cp.count; i++) { const y = cp.getY(i); cp.setY(i, y * 0.62 + Math.sin(cp.getX(i) * 0.9 + (o.seed || 1)) * 0.08); } cap.computeVertexNormals();
  grade(k.addAt('roof', cap, capC, 0, H + 0.05, 0), H, H + cr * 0.62, 0.8, 1.1);
  k.addAt('wall', new THREE.ConeGeometry(cr * 0.98, 0.7, 26, 1, true), '#f0d9c0', 0, H - 0.3, 0, Math.PI, 0, 0);
  for (let i = 0; i < 11; i++) {
    const a = r() * TAU, el = 0.25 + r() * 1.0, x = Math.cos(a) * Math.cos(el) * cr, y = Math.sin(el) * cr * 0.62, z = Math.sin(a) * Math.cos(el) * cr;
    const s = sph(0.25 + r() * 0.3, 8, 6); s.scale(1, 1, 0.38); s.lookAt(new V3(x, y / 0.3844, z)); k.addAt('roof', s, '#fff6ea', x * 0.99, H + 0.05 + y * 0.99, z * 0.99);
  }
  door(k, R * 0.97, 1.9, o.door || C.door[1]);
  for (const a of o.windows || [1.2, -1.4]) roundWindow(k, Math.sin(a) * (R * 0.99 + 0.05), 1.85, Math.cos(a) * (R * 0.99 + 0.05), a, 0.32);
  if (o.chimney !== false) { k.addAt('wall', cyl(0.18, 0.22, 2.6, 8), '#6a6a72', -R * 0.6, H + 1.3, -R * 0.4); k.addAt('wall', cyl(0.32, 0.22, 0.35, 8), '#6a6a72', -R * 0.6, H + 2.6, -R * 0.4); smoke.push(k.w(-R * 0.6, H + 2.9, -R * 0.4)); }
}
function stumpHouse(k, o, smoke) {
  const R = o.R || 4.2, H = o.H || 5.2, r = rng(o.seed || 5);
  // a giant cut stump with roots spreading out, a door and windows, a garden and a little roof on top
  const pts = [[0, -0.6, 0, R * 1.15], [0, 0.6, 0, R * 1.02], [0, H * 0.5, 0, R * 0.96], [0, H, 0, R * 0.98]];
  const t = tubeGeo(pts, 24), tp = t.attributes.position;
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i), a = Math.atan2(z, x), g = 1 + Math.pow(Math.abs(Math.sin(a * 7)), 3) * 0.07; tp.setX(i, x * g); tp.setZ(i, z * g); } t.computeVertexNormals();
  grade(k.addAt('wall', t, '#93684a', 0, 0, 0), 0, H, 0.9, 1.08);
  k.addAt('wall', cyl(R * 0.98, R * 0.98, 0.25, 24), '#c8a070', 0, H + 0.02, 0);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r() * 0.4, rt = tubeGeo([[Math.cos(a) * R * 0.8, 1.2, Math.sin(a) * R * 0.8, 0.7], [Math.cos(a) * R * 1.3, 0.3, Math.sin(a) * R * 1.3, 0.5], [Math.cos(a) * R * 1.7, -0.3, Math.sin(a) * R * 1.7, 0.25]], 9); k.add('wall', rt, '#86603f'); }
  // moss and flowers on top, a pointed little roof over a lookout
  k.addAt('roof', cyl(R * 0.97, R * 0.9, 0.5, 20), C.moss, 0, H + 0.3, 0);
  k.addAt('wall', cyl(1.3, 1.3, 1.6, 12), '#f0e2c2', R * 0.3, H + 1.2, -R * 0.2);
  k.addAt('roof', thatchGeo(2.0, 2.0, 14, 9), C.thatch, R * 0.3, H + 2.9, -R * 0.2);
  roundWindow(k, R * 0.3, H + 1.3, -R * 0.2 + 1.32, 0, 0.28);
  for (let i = 0; i < 14; i++) { const a = r() * TAU, d = r() * R * 0.8; k.addAt('roof', sph(0.12 + r() * 0.1, 6, 5), ['#ff6b8a', '#ffd23a', '#ffffff', '#c86bff'][i % 4], Math.cos(a) * d, H + 0.6, Math.sin(a) * d); }
  door(k, R * 0.99, 2.0, o.door || C.door[3]);
  for (const a of [1.1, -1.2, 2.5]) roundWindow(k, Math.sin(a) * (R + 0.08), 2.4, Math.cos(a) * (R + 0.08), a, 0.34);
  roundWindow(k, Math.sin(0.5) * (R + 0.08), 3.9, Math.cos(0.5) * (R + 0.08), 0.5, 0.3);
  chimney(k, -R * 0.5, H + 0.4, R * 0.3, 1.8, 0, smoke);
}
function gableHouse(k, o, smoke) {
  const W = o.W || 6, D = o.D || 5, H = o.H || 4.6, roofC = o.roof || C.slate[0], wallC = o.wall || C.plaster[2];
  k.addAt('wall', box(W + 0.5, 0.9, D + 0.5), C.stone, 0, -0.1, 0);
  grade(k.addAt('wall', box(W, H, D), wallC, 0, H / 2 + 0.3, 0), 0.3, H, 0.85, 1.03);
  // half-timbering on the front and back
  for (const s of [1, -1]) {
    const z = s * (D / 2 + 0.03);
    for (const x of [-W / 2 + 0.1, -W / 6, W / 6, W / 2 - 0.1]) k.addAt('wall', box(0.18, H, 0.08), C.dark, x, H / 2 + 0.3, z);
    for (const y of [0.4, H / 2 + 0.3, H + 0.25]) k.addAt('wall', box(W, 0.16, 0.08), C.dark, 0, y, z);
    for (const sx of [-1, 1]) k.addAt('wall', box(0.14, H * 0.62, 0.07), C.dark, sx * W * 0.33, H * 0.72 + 0.3, z, 0, 0, sx * 0.6);
  }
  // the gable roof (two slopes, overhanging) and the triangle walls
  const RH = o.roofH || 2.8, half = W / 2 + 0.55, sl = Math.hypot(half, RH), ang = Math.atan2(RH, half);
  for (const s of [-1, 1]) { const g = box(sl + 0.2, 0.28, D + 1.1); grade(k.addAt('roof', g, roofC, s * half / 2, H + 0.3 + RH / 2, 0, 0, 0, s * -ang), H, H + RH, 0.9, 1.05); }
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-W / 2, 0, 0, W / 2, 0, 0, 0, RH, 0], 3)); tri.computeVertexNormals();
  for (const s of [1, -1]) { const g = tri.clone(); if (s < 0) g.rotateY(Math.PI); k.addAt('wall', g, wallC, 0, H + 0.3, s * D / 2); }
  k.addAt('roof', box(0.35, 0.35, D + 1.2), C.dark, 0, H + 0.3 + RH + 0.05, 0);
  // door, windows (two floors), a balcony on the front
  door(k, D / 2, 2.0, o.door || C.door[2]);
  for (const x of [-W / 3, W / 3]) squareWindow(k, x, 1.7, D / 2 + 0.06, 0);
  for (const x of [-W / 4, W / 4]) squareWindow(k, x, H - 0.2, D / 2 + 0.06, 0, 0.7, 0.8);
  for (const x of [-W / 3, W / 3]) squareWindow(k, x, 1.7, -D / 2 - 0.06, Math.PI);
  squareWindow(k, 0, H + RH * 0.4, D / 2 + 0.06, 0, 0.55, 0.6);
  if (o.chimney !== false) chimney(k, W * 0.28, H + 0.6, -D * 0.15, 3.2, 0, smoke);
}
// ---------- the square ----------
function well(k) {
  k.addAt('wall', cyl(2.2, 2.4, 1.0, 20), C.stone, 0, 0.4, 0);
  k.addAt('wall', new THREE.TorusGeometry(2.25, 0.25, 8, 24), C.stone2, 0, 0.95, 0, Math.PI / 2, 0, 0);
  k.addAt('glass', new THREE.CircleGeometry(2.0, 22), '#3f9ad0', 0, 0.75, 0, -Math.PI / 2, 0, 0, 1, 1, 1, { glow: 0.12 });
  // the Heartling: a cutting of the Time Tree, planted when the village was founded
  const tr = tubeGeo([[0, 0.5, 0, 0.32], [0.2, 1.6, 0.1, 0.25], [-0.15, 2.8, -0.05, 0.2], [0.1, 3.9, 0.1, 0.13], [0, 4.6, 0, 0.06]], 9);
  k.add('wall', tr, '#9a7048');
  for (let b = 0; b < 4; b++) { const a = b / 4 * TAU + 0.4, br = tubeGeo([[0, 3.0 + b * 0.3, 0, 0.1], [Math.cos(a) * 1.2, 3.8 + b * 0.25, Math.sin(a) * 1.2, 0.06], [Math.cos(a) * 1.7, 4.4 + b * 0.2, Math.sin(a) * 1.7, 0.03]], 5); k.add('wall', br, '#9a7048'); }
  const R = rng(77); for (let i = 0; i < 9; i++) { const a = R() * TAU, d = i ? 1 + R() * 0.8 : 0, g = blobGeo(1.0 + R() * 0.4, 70 + i, 1, 0.3, 0.85); g.translate(Math.cos(a) * d, 4.9 + R() * 0.8, Math.sin(a) * d); k.add('glass', g, i % 3 ? '#8fe06a' : '#ffd66b', { glow: i % 3 ? 0.12 : 0.5 }); }
  // little lanterns hanging from the branches
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.addAt('glass', sph(0.14, 8, 6), '#ffcf6a', Math.cos(a) * 1.5, 3.9, Math.sin(a) * 1.5, 0, 0, 0, 1, 1.3, 1, { glow: 1.2 }); }
}
function lanternPost(k, x, z, gy, h = 2.8) {
  k.at(x, gy, z, 0);
  k.addAt('wall', cyl(0.09, 0.12, h, 8), C.dark, 0, h / 2, 0);
  k.addAt('wall', box(0.7, 0.08, 0.08), C.dark, 0.3, h - 0.05, 0);
  k.addAt('wall', cyl(0.18, 0.13, 0.12, 8), C.dark, 0.6, h - 0.18, 0);
  k.addAt('glass', cyl(0.14, 0.17, 0.36, 8), '#ffcf6a', 0.6, h - 0.42, 0, 0, 0, 0, 1, 1, 1, { glow: 1.4 });
}
function stall(k, colA, colB) {
  // four posts, a low counter at the front (the stallholder stands behind it, between the back posts)
  for (const [x, z] of [[-1.6, -1], [1.6, -1], [-1.6, 1], [1.6, 1]]) k.addAt('wall', box(0.14, 2.6, 0.14), C.wood, x, 1.3, z);
  k.addAt('wall', box(3.4, 0.1, 1.15), C.wood, 0, 0.78, 0.42); k.addAt('wall', box(3.4, 0.74, 0.1), C.wood2, 0, 0.38, 1);
  for (const x of [-1.6, 1.6]) k.addAt('wall', box(0.1, 0.74, 1.15), C.wood2, x, 0.38, 0.42);
  k.addAt('wall', box(1.3, 0.18, 0.75), C.wood2, 0, 0.09, -0.58);   // a step for the stallholder, to see over the goods
  // striped awning
  for (let i = 0; i < 6; i++) { const g = box(0.6, 0.06, 2.6); k.addAt('cloth', g, i % 2 ? colA : colB, -1.5 + i * 0.6, 2.75, -0.05, 0.28, 0, 0); }
  for (let i = 0; i < 6; i++) { const g = new THREE.CylinderGeometry(0.3, 0.3, 0.6, 8, 1, false, 0, Math.PI); k.addAt('cloth', g, i % 2 ? colA : colB, -1.5 + i * 0.6, 2.42, 1.28, 0, 0, Math.PI / 2); }
  // goods at the two ends of the counter: crates of apples, lemons, pears and oranges, and glowing jars
  for (let i = 0; i < 4; i++) { const x = [-1.25, -0.62, 0.62, 1.25][i]; k.addAt('wall', box(0.56, 0.24, 0.5), C.wood, x, 0.95, 0.55); for (let j = 0; j < 5; j++) k.addAt('wall', sph(0.1, 7, 5), ['#e8402a', '#ffd23a', '#7bd44a', '#ff8a2a'][i], x - 0.16 + (j % 3) * 0.16, 1.1 + (j > 2 ? 0.07 : 0), 0.5 + (j > 2 ? 0.08 : (j % 2) * 0.1)); }
  for (let i = 0; i < 2; i++) k.addAt('glass', cyl(0.09, 0.09, 0.22, 8), ['#8fe0ff', '#ffd0f0'][i], i ? 0.28 : -0.28, 0.94, 0.86, 0, 0, 0, 1, 1, 1, { glow: 0.3 });
}
function barrel(k, x, z, gy, ry = 0) { k.at(x, gy, z, ry); k.addAt('wall', cyl(0.42, 0.36, 1.0, 12), C.wood, 0, 0.5, 0); for (const y of [0.15, 0.85]) k.addAt('wall', new THREE.TorusGeometry(0.4, 0.035, 4, 14), '#3a3a3a', 0, y, 0, Math.PI / 2, 0, 0); }
function crate(k, x, z, gy, ry = 0, s = 0.8) { k.at(x, gy, z, ry); k.addAt('wall', box(s, s, s), '#a8763e', 0, s / 2, 0); for (const sx of [-1, 1]) k.addAt('wall', box(0.08, s, s + 0.02), C.wood2, sx * s * 0.45, s / 2, 0); }
function bench(k, x, z, gy, ry) { k.at(x, gy, z, ry); k.addAt('wall', box(2.0, 0.12, 0.55), C.wood, 0, 0.5, 0); k.addAt('wall', box(2.0, 0.5, 0.1), C.wood, 0, 0.85, -0.25); for (const sx of [-0.8, 0.8]) k.addAt('wall', box(0.12, 0.5, 0.5), C.dark, sx, 0.25, 0); }
function signpost(k, x, z, gy, ry, n = 3) {
  k.at(x, gy, z, ry); k.addAt('wall', cyl(0.1, 0.12, 3.0, 8), C.wood2, 0, 1.5, 0);
  for (let i = 0; i < n; i++) { const g = box(1.4, 0.32, 0.08); g.translate(0.55, 0, 0); const sgn = new THREE.ConeGeometry(0.18, 0.3, 3); sgn.rotateZ(-Math.PI / 2); sgn.translate(1.38, 0, 0); k.addAt('wall', g, '#c89a5a', 0, 2.5 - i * 0.42, 0, 0, i * 2.1, 0); k.addAt('wall', sgn, '#c89a5a', 0, 2.5 - i * 0.42, 0, 0, i * 2.1, 0); }
}
function fence(k, pts, era, colls) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.2)), ry = Math.atan2(x1 - x0, z1 - z0);
    for (let j = 0; j <= n; j++) { const x = lerp(x0, x1, j / n), z = lerp(z0, z1, j / n), gy = era.gy(x, z); k.at(x, gy, z, ry); k.addAt('wall', box(0.16, 1.2, 0.16), C.wood2, 0, 0.55, 0); k.addAt('wall', new THREE.ConeGeometry(0.11, 0.2, 4), C.wood2, 0, 1.22, 0); }
    for (let j = 0; j < n; j++) { const xa = lerp(x0, x1, j / n), za = lerp(z0, z1, j / n), xb = lerp(x0, x1, (j + 1) / n), zb = lerp(z0, z1, (j + 1) / n), ya = era.gy(xa, za), yb = era.gy(xb, zb), l = Math.hypot(xb - xa, zb - za);
      for (const h of [0.45, 0.9]) { k.at((xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2, ry); k.addAt('wall', box(0.07, 0.12, l), C.wood, 0, h, 0, Math.atan2(ya - yb, l), 0, 0); } }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, gy = era.gy(cx, cz);
    colls.box(cx, cz, 0.12, L / 2, -ry, gy - 1, gy + 1.15, { noStand: true, noCam: true });
  }
}
// ---------- the mill, the jetty, the bridge, the farm ----------
function mill(k, smoke) {
  k.addAt('wall', box(7.6, 4.6, 6.6), C.stone, 0, -1.7, 0);      // (its feet stand in the river)
  grade(k.addAt('wall', box(7, 3.6, 6), C.stone, 0, 2.2, 0), 0, 4, 0.8, 1.0);
  grade(k.addAt('wall', box(7.2, 3.0, 6.2), C.plaster[1], 0, 5.5, 0), 4, 7, 0.9, 1.04);
  for (const x of [-3.5, 0, 3.5]) k.addAt('wall', box(0.2, 3.0, 6.3), C.dark, x, 5.5, 0);
  const RH = 3.2, half = 4.2, sl = Math.hypot(half, RH), ang = Math.atan2(RH, half);
  for (const s of [-1, 1]) k.addAt('roof', box(sl + 0.3, 0.3, 7.2), '#a54a32', s * half / 2, 7.0 + RH / 2, 0, 0, 0, s * -ang);
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-3.6, 0, 0, 3.6, 0, 0, 0, RH, 0], 3)); tri.computeVertexNormals();
  for (const s of [1, -1]) { const g = tri.clone(); if (s < 0) g.rotateY(Math.PI); k.addAt('wall', g, C.plaster[1], 0, 7.0, s * 3.1); }
  door(k, 3.0, 2.1, C.door[0]);
  for (const x of [-2.2, 2.2]) squareWindow(k, x, 5.4, 3.12, 0);
  squareWindow(k, -2, 2.4, 3.02, 0); squareWindow(k, 0, 8.2, 3.12, 0, 0.6, 0.6);
  chimney(k, -2.5, 7.4, -1.5, 2.6, 0, smoke);
  // the wheel's axle housing on the river side
  k.addAt('wall', box(1.0, 1.0, 1.0), C.dark, -3.9, 1.7, 0);
}
function wheelMesh() {
  const parts = [], R = 3.6, wood = '#7a5236';
  for (const s of [-0.55, 0.55]) { const rim = new THREE.TorusGeometry(R, 0.16, 6, 36); rim.translate(0, 0, s); parts.push(tint(rim, wood)); }
  for (let i = 0; i < 8; i++) { const g = box(0.16, R * 2, 0.16); g.rotateZ(i / 8 * Math.PI); for (const s of [-0.55, 0.55]) parts.push(tint(g.clone().translate(0, 0, s), wood)); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, g = box(0.9, 0.12, 1.3); g.rotateZ(a); g.translate(Math.cos(a) * R, Math.sin(a) * R, 0); parts.push(tint(g, '#8a6038')); }
  parts.push(tint(new THREE.CylinderGeometry(0.3, 0.3, 1.6, 10).rotateX(Math.PI / 2), '#4a3a2a'));
  const m = new THREE.Mesh(merge(parts), worldMat({ vc: true, wrap: 0.5 })); m.castShadow = true;
  return m;
}
function jetty(k, era, colls, x0, z0, ry, L) {
  k.at(x0, 0, z0, ry);
  const y = era.waterY + 0.7;
  for (let i = 0.4; i <= L; i += 2.4) for (const s of [-1, 1]) { k.at(x0, 0, z0, ry); const p = k.w(s * 1.3, 0, i); const gy = era.gy(p.x, p.z); const h = y - gy + 1.5; k.at(p.x, gy - 1, p.z, ry); k.addAt('wall', cyl(0.14, 0.16, h, 7), C.wood2, 0, h / 2, 0); }
  k.at(x0, y, z0, ry);
  for (let i = 0; i < L / 0.5; i++) k.addAt('wall', box(2.6, 0.1, 0.44), i % 3 ? '#9a6a3a' : '#8a5a30', (i % 2) * 0.04, 0, 0.25 + i * 0.5);
  const c = k.w(0, 0, L / 2); colls.box(c.x, c.z, 1.3, L / 2, -ry, y - 3, y + 0.05, { noCam: true, deck: true });
  // a fishing chair and a bucket at the end
  k.addAt('wall', box(0.8, 0.5, 0.8), C.wood, 0.6, 0.3, L - 0.8); k.addAt('wall', cyl(0.25, 0.2, 0.45, 10), '#6a8a9a', -0.5, 0.27, L - 0.6);
}
function bridge(k, era, colls, A, B, W = 4.2) {
  // a stone bridge with one arch over the river, a cobbled deck and low walls
  const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz), ry = Math.atan2(dx, dz), n = 16;
  const ya = era.gy(A.x, A.z), yb = era.gy(B.x, B.z), top = Math.max(ya, yb, era.waterY + 4.2);
  const yAt = t => { const base = lerp(ya, yb, t); return Math.max(base, lerp(base, top, Math.sin(t * Math.PI))); };
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, y0 = yAt(t0), y1 = yAt(t1), ym = (y0 + y1) / 2, len = L / n, cx = A.x + dx * (t0 + t1) / 2, cz = A.z + dz * (t0 + t1) / 2;
    k.at(cx, ym, cz, ry);
    const tilt = Math.atan2(y0 - y1, len);
    k.addAt('wall', box(W, 0.5, len + 0.05), i % 2 ? '#b0a898' : '#a49c8c', 0, -0.2, 0, tilt, 0, 0);
    for (const s of [-1, 1]) k.addAt('wall', box(0.45, 0.9, len + 0.05), '#968e80', s * (W / 2 + 0.1), 0.35, 0, tilt, 0, 0);
    // the arch underneath (deeper at the ends)
    const under = Math.max(0.6, ym - (era.waterY + 1.2) - Math.sin((t0 + t1) / 2 * Math.PI) * (top - era.waterY - 2.2));
    k.addAt('wall', box(W + 0.2, under, len + 0.05), '#8f8778', 0, -0.45 - under / 2, 0);
    colls.box(cx, cz, W / 2, len / 2 + 0.1, -ry, ym - 6, ym + 0.05, { noCam: true, bridge: true });
    for (const s of [-1, 1]) { const p = k.w(s * (W / 2 + 0.1), 0, 0); colls.box(p.x, p.z, 0.25, len / 2, -ry, ym - 6, ym + 0.8, { noStand: true, noCam: true }); }
  }
  // lanterns at both ends
  for (const t of [0.02, 0.98]) for (const s of [-1, 1]) { const x = A.x + dx * t, z = A.z + dz * t; k.at(x, yAt(t), z, ry); const p = k.w(s * (W / 2 + 0.1), 0, 0); lanternPost(k, p.x, p.z, yAt(t) + 0.7); }
}
function farm(k, era, x0, z0, ry, rows = 6, len = 14) {
  k.at(x0, era.gy(x0, z0), z0, ry);
  const R = rng(Math.round(x0 * 3 + z0));
  for (let i = 0; i < rows; i++) {
    const x = -rows + i * 2;
    k.addAt('wall', box(1.2, 0.35, len), '#6a4a2e', x, 0.05, 0);
    const kind = i % 3;
    for (let j = 0; j < len / 1.1; j++) {
      const z = -len / 2 + 0.6 + j * 1.1;
      if (kind === 0) { const g = blobGeo(0.33, i * 31 + j, 1, 0.3, 0.8); k.addAt('wall', g, R() < 0.5 ? '#7bd44a' : '#5fbf4a', x, 0.45, z); }
      else if (kind === 1) { const g = new THREE.SphereGeometry(0.38, 10, 7); const p = g.attributes.position; for (let q = 0; q < p.count; q++) { const a = Math.atan2(p.getZ(q), p.getX(q)); const rr = 1 + Math.cos(a * 8) * 0.06; p.setXYZ(q, p.getX(q) * rr, p.getY(q) * 0.72, p.getZ(q) * rr); } g.computeVertexNormals(); k.addAt('wall', g, R() < 0.8 ? '#ff8a2a' : '#ffc23a', x + (R() - 0.5) * 0.3, 0.45, z); k.addAt('wall', cyl(0.04, 0.05, 0.2, 5), '#4a7a2a', x, 0.78, z); }
      else { for (let q = 0; q < 3; q++) { const c = new THREE.ConeGeometry(0.05, 0.5, 4); k.addAt('wall', c, '#5fbf4a', x + (q - 1) * 0.12, 0.5, z, (q - 1) * 0.3, 0, 0); } }
    }
  }
}
function scarecrow(k, x, z, gy, ry) {
  k.at(x, gy, z, ry);
  k.addAt('wall', cyl(0.08, 0.1, 2.6, 6), C.wood2, 0, 1.3, 0); k.addAt('wall', box(2.0, 0.12, 0.12), C.wood2, 0, 1.9, 0);
  const b = new THREE.SphereGeometry(0.5, 12, 10); b.scale(1, 1.3, 0.9); k.addAt('cloth', b, '#d8b06a', 0, 2.2, 0);
  k.addAt('cloth', new THREE.ConeGeometry(0.75, 0.6, 12), '#8a5a2a', 0, 2.95, 0); k.addAt('cloth', cyl(0.9, 0.9, 0.06, 14), '#8a5a2a', 0, 2.68, 0);
  for (const s of [-1, 1]) k.addAt('wall', sph(0.07, 6, 5), '#2a2a2a', s * 0.16, 2.35, 0.43);
  k.addAt('cloth', box(1.9, 0.5, 0.3), '#c0503a', 0, 1.85, 0);
}
function stringLights(k, a, b, sag, n = 9) {
  // paper lanterns on a rope between two points
  const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push([lerp(a.x, b.x, t), lerp(a.y, b.y, t) - Math.sin(t * Math.PI) * sag, lerp(a.z, b.z, t), 0.025]); }
  k.at(0, 0, 0, 0); k.add('wall', tubeGeo(pts, 4), '#3a2a1a');
  const cols = ['#ff8a5a', '#ffd23a', '#ff6bb0', '#8fe0ff', '#b8ff8a'];
  for (let i = 1; i < n; i++) { const t = i / n, x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t) - Math.sin(t * Math.PI) * sag - 0.25, z = lerp(a.z, b.z, t); const g = sph(0.15, 10, 8); g.scale(1, 1.25, 1); g.translate(x, y, z); k.add('glass', g, cols[i % cols.length], { glow: 0.6 }); }
}

// a little fruit tree (0 apple, 1 blossom, 2 lemon, 3 plain)
function fruitTree(k, x, z, gy, seed, kind) {
  const R = rng(seed), h = 2.2 + R() * 1.2, lean = (R() - 0.5) * 0.5;
  k.at(x, gy - 0.1, z, R() * TAU);
  k.addAt('wall', tubeGeo([[0, -0.2, 0, 0.3], [lean * 0.4, h * 0.5, 0, 0.22], [lean, h, 0.1, 0.16]], 8), kind === 2 ? '#c8bca8' : '#7a5638', 0, 0, 0);
  const leaf = [['#6fbf45', '#5aa83a'], ['#f6a8c8', '#f8c0d8'], ['#c8e06a', '#a8d050'], ['#7fcf5a', '#5fbf4a']][kind];
  const n = 5 + Math.floor(R() * 3);
  for (let i = 0; i < n; i++) { const a = R() * TAU, d = i ? 0.8 + R() * 0.8 : 0, g = blobGeo(1.0 + R() * 0.5, seed + i, 1, 0.3, 0.85); g.translate(lean + Math.cos(a) * d, h + 0.6 + R() * 0.9, Math.sin(a) * d); k.add('roof', g, leaf[i % 2]); }
  if (kind === 0 || kind === 2) for (let i = 0; i < 10; i++) { const a = R() * TAU; k.addAt('wall', sph(0.14, 6, 5), kind ? '#ffd23a' : '#e8402a', lean + Math.cos(a) * 2.05, h + 0.4 + R() * 0.9, Math.sin(a) * 2.05); }
}

// ---------- the village ----------
// layout around the square (x 150, z 880); doors face the square
export const VILLAGE = { x: 150, z: 880 };
export function buildVillage(scene, era, fx) {
  const k = new Kit(), cols = era.cols, smoke = [], gy = (x, z) => era.gy(x, z), out = { houses: [], spots: {} };
  const faceTo = (x, z, tx = VILLAGE.x, tz = VILLAGE.z) => Math.atan2(tx - x, tz - z);
  const house = (kind, x, z, o = {}) => {
    const y = gy(x, z) - 0.2, ry = o.ry ?? faceTo(x, z, o.tx, o.tz);
    k.at(x, y, z, ry);
    if (kind === 'round') roundHouse(k, o, smoke); else if (kind === 'mush') mushroomHouse(k, o, smoke); else if (kind === 'stump') stumpHouse(k, o, smoke); else gableHouse(k, o, smoke);
    const top = y + (o.H || 4) + 1.5;
    if (kind === 'gable') cols.box(x, z, (o.W || 6) / 2 + 0.1, (o.D || 5) / 2 + 0.1, -ry, y - 1, top, { noStand: true });
    else cols.cyl(x, z, (o.R || (kind === 'stump' ? 4.2 : 3)) * (kind === 'stump' ? 1.05 : 1.08), y - 1, top, { noStand: true });
    clearGrass(x, z, (o.R || o.W || 4) + 1.5);
    const doorP = new V3(Math.sin(ry), 0, Math.cos(ry)).multiplyScalar((kind === 'gable' ? (o.D || 5) / 2 : (o.R || 3)) + 1.4).add(new V3(x, 0, z));
    out.houses.push({ id: o.id || kind + out.houses.length, x, z, ry, door: doorP, kind });
    if (o.id) out.spots[o.id] = { x, z, door: doorP, ry };
  };
  // ---- the plan: the square in the middle and four streets out of it: the road to the Wilted Glade
  // (west), the road to the Time Tree (north), the road over the bridge to Lake Glimmer (east) and the
  // lane down to Thistle's farm (south). Houses stand round the square and along the streets.
  const CX = VILLAGE.x, CZ = VILLAGE.z, D2R = Math.PI / 180;
  const dirTo = (x, z) => { const dx = x - CX, dz = z - CZ, l = Math.hypot(dx, dz); return [dx / l, dz / l]; };
  const ST = { W: dirTo(40, 830), N: dirTo(140, 720), E: dirTo(330, 830), S: dirTo(158, 940) };
  // s metres out along a street and `side` metres off it (W: + is south, N: + is west, E: + is north, S: + is east)
  const along = (st, s, side = 0) => { const [dx, dz] = ST[st]; return [CX + dx * s + dz * side, CZ + dz * s - dx * side]; };
  const ring = (deg, r) => [CX + Math.cos(deg * D2R) * r, CZ + Math.sin(deg * D2R) * r];
  const roofR = (kind, o) => kind === 'gable' ? Math.hypot((o.W || 6) / 2 + 0.6, (o.D || 5) / 2 + 0.6) : kind === 'mush' ? (o.R || 2.8) * 1.75 : kind === 'stump' ? (o.R || 4.2) * 1.5 : (o.R || 3.2) * 1.42;
  const placed = [];   // [x, z, radius] of everything big, so trees keep clear
  const H = (kind, x, z, o = {}) => { house(kind, x, z, o); placed.push([x, z, roofR(kind, o)]); };
  // a house by a street, its door to the street, with a little garden
  const SH = (st, s, side, kind, o = {}) => {
    const [x, z] = along(st, s, side), [rx, rz] = along(st, s, 0);
    H(kind, x, z, { tx: rx, tz: rz, ...o }); garden(x, z, rx, rz, kind, o, Math.abs(side));
  };
  const garden = (x, z, rx, rz, kind, o, toRoad) => {
    const R = rng(Math.round(x * 13.7 + z * 7.3)), ry = faceTo(x, z, rx, rz), y = gy(x, z);
    const loc = (lx, lz) => new V3(lx, 0, lz).applyAxisAngle(UP, ry).add(new V3(x, 0, z));   // a point of the plot
    const rad = kind === 'gable' ? (o.D || 5) / 2 : kind === 'stump' ? (o.R || 4.2) : (o.R || 3), side = kind === 'gable' ? (o.W || 6) / 2 : rad;
    k.at(x, y, z, ry);
    // stepping stones from the door to the street
    for (let d = rad + 1.7; d < toRoad - 4.4; d += 1.0) { const p = loc((R() - 0.5) * 0.3, d); k.at(p.x, gy(p.x, p.z) - 0.02, p.z, ry + R()); k.addAt('wall', cyl(0.42, 0.46, 0.12, 7), R() < 0.5 ? '#b9b1a0' : '#a59d8c', 0, 0, 0); clearGrass(p.x, p.z, 0.6); }
    // a flower bed on one side of the door
    const sb = R() < 0.5 ? 1 : -1, bx = sb * (side + 1.15);
    { const p = loc(bx, rad * 0.2); k.at(p.x, gy(p.x, p.z), p.z, ry);
      k.addAt('wall', box(0.95, 0.26, 2.6), '#5a3f2a', 0, 0.06, 0); for (const s of [-1, 1]) k.addAt('wall', box(0.08, 0.32, 2.7), C.wood, s * 0.5, 0.08, 0);
      const cols2 = [['#ff6b8a', '#ffd23a'], ['#ffffff', '#c86bff'], ['#ff8a3a', '#ffd23a'], ['#8fd0ff', '#ffffff']][Math.floor(R() * 4)];
      for (let i = 0; i < 12; i++) { const fx2 = (R() - 0.5) * 0.7, fz2 = -1.15 + i * 0.21; k.addAt('roof', blobGeo(0.17, 900 + i, 0, 0.2, 0.8), '#4f9a3a', fx2, 0.3, fz2); k.addAt('wall', sph(0.09 + R() * 0.04, 6, 5), cols2[i % 2], fx2 + 0.05, 0.46 + R() * 0.12, fz2); }
      clearGrass(p.x, p.z, 1.4); }
    // a hedge, a woodpile or a beehive on the other side
    const kind2 = R();
    if (kind2 < 0.45) {
      for (let i = 0; i < 4; i++) { const p = loc(-sb * (side + 1.3), -rad * 0.9 + i * 1.15); k.at(p.x, gy(p.x, p.z), p.z, ry); k.addAt('roof', blobGeo(0.75, 600 + Math.floor(R() * 99), 1, 0.25, 0.85), R() < 0.5 ? '#4f9a3a' : '#5aa842', 0, 0.55, 0); }
      const c = loc(-sb * (side + 1.3), -rad * 0.9 + 1.7); cols.box(c.x, c.z, 0.7, 2.4, -ry, y - 1, y + 1.2, { noStand: true, noCam: true });
    } else if (kind2 < 0.75) {
      const p = loc(-sb * (side + 0.9), -0.4); k.at(p.x, gy(p.x, p.z), p.z, ry);
      for (let i = 0; i < 9; i++) { const row = i < 4 ? 0 : i < 7 ? 1 : 2, n = [4, 3, 2][row], j = i - [0, 4, 7][row]; k.addAt('wall', cyl(0.17, 0.17, 1.3, 7), i % 2 ? '#9a6a3a' : '#8a5a30', 0, 0.2 + row * 0.32, (j - (n - 1) / 2) * 0.36, Math.PI / 2, 0, 0); }
      k.addAt('roof', box(0.8, 0.08, 1.8), C.slate[1], 0, 1.15, 0, 0, 0, 0.12);
      cols.box(p.x, p.z, 0.45, 0.8, -ry, y - 1, y + 1.0, { noStand: true, noCam: true });
    } else {
      const p = loc(-sb * (side + 1.2), -rad * 0.4); k.at(p.x, gy(p.x, p.z), p.z, ry + 0.4);
      k.addAt('wall', box(0.7, 0.5, 0.7), C.wood, 0, 0.25, 0);
      for (let i = 0; i < 3; i++) k.addAt('cloth', cyl(0.42 - i * 0.08, 0.46 - i * 0.08, 0.26, 12), '#e8b84a', 0, 0.62 + i * 0.24, 0);
      k.addAt('cloth', sph(0.2, 8, 6), '#d8a83a', 0, 1.3, 0); k.addAt('wall', cyl(0.07, 0.07, 0.02, 8), C.dark, 0, 0.66, 0.43, Math.PI / 2, 0, 0);
      fx && R() < 0.6 && fx.emitter({ kind: 'firefly', x: p.x, y: gy(p.x, p.z) + 1.2, z: p.z, rate: 0.6, r: 1.2, speed: 0.6, up: 0.1, out: 0.6, range: 60 });
      cols.cyl(p.x, p.z, 0.5, y - 1, y + 1.4, { noStand: true });
    }
  };

  // around the square, doors to the well
  H('mush', ...ring(17, 25), { id: 'marigold', R: 3.1, cap: C.cap[0], seed: 4 });                          // Marigold's shop
  H('round', ...ring(50, 25), { R: 3.0, seed: 8, wall: C.plaster[3], door: C.door[4] });
  H('round', ...ring(113, 25), { id: 'home', R: 3.3, seed: 2, wall: C.plaster[0], door: '#3f6e8a', dormer: true });   // Sprig's house
  H('gable', ...ring(143.5, 26.5), { W: 6, D: 5, roof: C.slate[2], seed: 22 });
  H('mush', ...ring(174, 25), { R: 2.7, cap: C.cap[1], seed: 9 });
  H('round', ...ring(235.5, 25), { R: 2.9, seed: 12, wall: C.plaster[2], door: C.door[2], dormer: true });
  H('gable', ...ring(305.5, 30), { id: 'inn', W: 8, D: 6.2, H: 5, roof: C.slate[1], seed: 23 });           // the Sleepy Acorn
  // the west street (Bramble's smithy on its north side)
  SH('W', 36, 11, 'round', { R: 3.0, seed: 31, wall: C.plaster[1], door: C.door[0] });
  SH('W', 52, 10, 'mush', { R: 2.6, cap: C.cap[2], seed: 32 });
  SH('W', 52, -10.5, 'gable', { W: 6, D: 5, roof: C.slate[0], seed: 33 });
  SH('W', 66, 10.5, 'stump', { R: 3.9, H: 4.6, seed: 34 });
  SH('W', 67, -10, 'round', { R: 3.1, seed: 35, wall: C.plaster[4], door: C.door[3], dormer: true });
  SH('W', 81, 10, 'round', { R: 2.8, seed: 36, wall: C.plaster[0], door: C.door[1] });
  // the north street, the road to the Time Tree (Elder Rowan's hollow tree on its west side)
  SH('N', 34, -10, 'round', { R: 3.0, seed: 41, wall: C.plaster[3], door: C.door[1] });
  SH('N', 34, 10, 'mush', { R: 2.5, cap: C.cap[3], seed: 42 });
  SH('N', 48, -10.5, 'gable', { W: 5.6, D: 4.8, roof: C.slate[2], seed: 43 });
  SH('N', 48, 10, 'round', { R: 2.9, seed: 44, wall: C.plaster[2], door: C.door[4], dormer: true });
  SH('N', 62, -10, 'mush', { R: 3.2, cap: C.cap[1], seed: 45 });
  SH('N', 78, -10.5, 'stump', { R: 3.7, H: 4.4, seed: 46 });
  // the east street, down to the bridge
  SH('E', 36, 10.5, 'round', { R: 3.0, seed: 51, wall: C.plaster[4], door: C.door[0] });
  SH('E', 36, -10.5, 'gable', { W: 6.2, D: 5, roof: C.slate[0], seed: 52 });
  SH('E', 50, 10, 'mush', { R: 2.6, cap: C.cap[0], seed: 53 });
  SH('E', 50, -10.5, 'round', { R: 3.0, seed: 54, wall: C.plaster[1], door: C.door[2], dormer: true });
  SH('E', 63, -10.5, 'gable', { W: 5.6, D: 4.8, roof: C.slate[1], seed: 55 });
  // the lane south to the farm
  SH('S', 34, 10, 'mush', { R: 2.7, cap: C.cap[2], seed: 61 });
  SH('S', 34, -10, 'round', { R: 3.0, seed: 62, wall: C.plaster[2], door: C.door[3] });
  SH('S', 48, 10.5, 'round', { R: 3.1, seed: 63, wall: C.plaster[0], door: C.door[4], dormer: true });
  SH('S', 48, -10.5, 'gable', { W: 6, D: 5, roof: C.slate[2], seed: 64 });

  // Elder Rowan's hollow tree, beside the road to the Time Tree
  { const [x, z] = along('N', 68, 16.5), y = gy(x, z) - 0.3, [tx, tz] = along('N', 64, 0), ry = faceTo(x, z, tx, tz);
    k.at(x, y, z, ry); stumpHouse(k, { R: 5.4, H: 9, seed: 30, door: '#6a3a6a' }, smoke);
    // the living tree above the house
    const tr = rng(31); for (let i = 0; i < 9; i++) { const a = tr() * TAU, d = i ? 3 + tr() * 3 : 0, g = blobGeo(3.4 + tr() * 1.5, 300 + i, 1, 0.35, 0.8); g.translate(Math.cos(a) * d, 15.5 + tr() * 3, Math.sin(a) * d); k.add('roof', g, i % 4 ? '#6fc24a' : '#8fd85a'); }
    k.addAt('wall', tubeGeo([[0, 8, 0, 2.2], [0.4, 11, 0.2, 1.6], [0, 14, 0, 1.0]], 12), '#8a6444', 0, 0, 0);
    cols.cyl(x, z, 5.8, y - 1, y + 12, { noStand: true }); clearGrass(x, z, 8); placed.push([x, z, 12]);
    { const lx = x + Math.sin(ry) * 6.6 + Math.cos(ry) * 2.3, lz = z + Math.cos(ry) * 6.6 - Math.sin(ry) * 2.3; lanternPost(k, lx, lz, gy(lx, lz)); cols.cyl(lx, lz, 0.15, gy(lx, lz) - 1, gy(lx, lz) + 2.8, { noStand: true }); }
    out.spots.rowan = { x, z, ry, door: new V3(x + Math.sin(ry) * 7, 0, z + Math.cos(ry) * 7) }; }

  // the square: cobbles, the well and the Heartling, benches, lantern posts with lanterns strung between them
  { const y = gy(CX, CZ);
    k.at(CX, y - 0.03, CZ, 0); cols.cyl(CX, CZ, 14.2, y - 1, y + 0.07, { shelf: true, noCam: true });      // (the ground is level here: forest_terrain.js)
    const R = rng(55);
    for (let ring2 = 0; ring2 < 6; ring2++) { const n = 10 + ring2 * 7, r0 = 3.2 + ring2 * 2.0; for (let i = 0; i < n; i++) { const a = i / n * TAU + ring2 * 0.3; k.addAt('wall', box(1.7, 0.2, 1.75), R() < 0.5 ? '#bdb4a2' : '#aaa190', Math.cos(a) * r0, 0, Math.sin(a) * r0, 0, -a + (R() - 0.5) * 0.1, 0); } }
    k.at(CX, y - 0.1, CZ, 0); well(k);
    cols.cyl(CX, CZ, 2.45, y - 1, y + 1.05, {}); cols.cyl(CX, CZ, 0.4, y, y + 4.5, { noStand: true });
    clearGrass(CX, CZ, 15); placed.push([CX, CZ, 16]);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.5, x = CX + Math.cos(a) * 9, z = CZ + Math.sin(a) * 9, ry = faceTo(x, z); bench(k, x, z, gy(x, z), ry); cols.box(x, z, 1.0, 0.3, -ry, gy(x, z) - 1, gy(x, z) + 0.55, {}); }
    const posts = [15, 50, 115, 145, 175, 235, 305].map(d => ring(d, 13.5));
    for (const [x, z] of posts) { lanternPost(k, x, z, gy(x, z), 3.7); cols.cyl(x, z, 0.15, gy(x, z) - 1, gy(x, z) + 3.7, { noStand: true }); }
    for (let i = 0; i < posts.length; i++) { const [x0, z0] = posts[i], [x1, z1] = posts[(i + 1) % posts.length]; stringLights(k, new V3(x0, gy(x0, z0) + 3.75, z0), new V3(x1, gy(x1, z1) + 3.75, z1), 0.4, 9); }
    // the notice board (side quests)
    { const [x, z] = ring(240, 16.5), y2 = gy(x, z), ry = faceTo(x, z); k.at(x, y2, z, ry);
      for (const s of [-1, 1]) k.addAt('wall', box(0.16, 2.4, 0.16), C.wood2, s * 0.95, 1.2, 0);
      k.addAt('wall', box(2.1, 1.3, 0.1), '#b88a50', 0, 1.6, 0); k.addAt('roof', box(2.5, 0.12, 0.6), C.slate[1], 0, 2.45, 0, 0.3, 0, 0);
      for (let i = 0; i < 4; i++) k.addAt('wall', box(0.42, 0.5, 0.02), '#f4ead0', -0.7 + i * 0.48, 1.6 + (i % 2) * 0.1, 0.07, 0, 0, (i - 1.5) * 0.08);
      cols.box(x, z, 1.1, 0.15, -ry, y2 - 1, y2 + 2.4, { noStand: true }); out.spots.board = { x, z, ry, door: new V3(x + Math.sin(ry) * 1.6, 0, z + Math.cos(ry) * 1.6) }; }
    out.spots.square = { x: CX, z: CZ, ry: 0 };
  }
  // Marigold's market at the edge of the square
  { const pts = [[...ring(290, 18), '#e8473f', '#fff4e0'], [...ring(322, 18), '#3f8ae8', '#fff4e0'], [...ring(37, 17.5), '#f0b02a', '#fff4e0']];
    for (const [x, z, a, b] of pts) { const ry = faceTo(x, z), y = gy(x, z); k.at(x, y, z, ry); stall(k, a, b); const fx = Math.sin(ry), fz = Math.cos(ry); cols.box(x + fx * 0.42, z + fz * 0.42, 1.72, 0.62, -ry, y - 1, y + 0.85, {}); for (const s of [-1, 1]) { const px = x - fx + fz * s * 1.6, pz = z - fz - fx * s * 1.6; cols.cyl(px, pz, 0.12, y - 1, y + 2.6, { noStand: true }); } cols.box(x - fx * 0.58, z - fz * 0.58, 0.65, 0.375, -ry, y - 1, y + 0.18, {}); clearGrass(x, z, 2.5); placed.push([x, z, 3]); }
    out.spots.market = { x: pts[2][0], z: pts[2][1], ry: faceTo(pts[2][0], pts[2][1]) }; }
  // Bramble's smithy: an open workshop with a forge that glows
  { const [x, z] = along('W', 40, -11.5), [tx, tz] = along('W', 40, 0), y = gy(x, z), ry = faceTo(x, z, tx, tz); k.at(x, y, z, ry);
    k.addAt('wall', box(7, 0.3, 5.5), C.stone, 0, 0.05, 0);
    for (const [px, pz] of [[-3.2, -2.5], [3.2, -2.5], [-3.2, 2.5], [3.2, 2.5]]) k.addAt('wall', box(0.3, 3.4, 0.3), C.wood2, px, 1.7, pz);
    k.addAt('roof', box(7.8, 0.25, 6.6), '#7a4a3a', 0, 3.6, 0, 0.18, 0, 0);
    k.addAt('wall', box(2.4, 1.3, 1.8), C.stone2, -1.6, 0.8, -1.6);
    k.addAt('glass', box(1.6, 0.25, 1.1), '#ff7a2a', -1.6, 1.5, -1.5, 0, 0, 0, 1, 1, 1, { glow: 1.6 });
    k.addAt('wall', box(1.2, 4.0, 1.2), C.stone2, -1.6, 3.2, -2.2); smoke.push(k.w(-1.6, 5.4, -2.2));
    k.addAt('wall', box(0.5, 0.8, 0.5), C.dark, 1.0, 0.55, 0.4); k.addAt('wall', box(1.2, 0.35, 0.5), '#4a4a52', 1.0, 1.1, 0.4); k.addAt('wall', new THREE.ConeGeometry(0.25, 0.6, 6).rotateZ(Math.PI / 2), '#4a4a52', 1.85, 1.15, 0.4);
    for (let i = 0; i < 4; i++) k.addAt('wall', box(0.08, 1.4, 0.04), '#c8d0d8', 2.4 + (i % 2) * 0.1, 1.2, -1.8 + i * 0.5, 0, 0, 0.1);
    k.addAt('wall', box(0.25, 1.4, 2.3), C.wood, 2.6, 0.9, -1.1);
    const bp = k.w(2.6, 0, 1.8); barrel(k, bp.x, bp.z, y);
    cols.box(x, z, 3.4, 2.7, -ry, y - 1, y + 0.3, {}); clearGrass(x, z, 5); placed.push([x, z, 5.5]);
    const fp = new V3(x, y, z).add(new V3(-1.6, 1.7, -1.5).applyAxisAngle(UP, ry));
    fx && fx.emitter({ kind: 'ember', x: fp.x, y: fp.y, z: fp.z, rate: 6, r: 0.5, speed: 1, up: 1.4, out: 0.3, range: 120 });
    out.spots.smithy = { x, z, ry, door: new V3(x + Math.sin(ry) * 3.4, 0, z + Math.cos(ry) * 3.4), anvil: new V3(x, y, z).add(new V3(1.0, 0, 1.5).applyAxisAngle(UP, ry)) }; }
  // the mill by the river with its wheel turning in the water
  const millP = { x: 237.9, z: 886.7 };
  { const ry = Math.atan2(-0.447, -0.894), y = Math.max(gy(millP.x, millP.z), era.waterY + 1.5) - 0.3; k.at(millP.x, y, millP.z, ry); mill(k, smoke);
    cols.box(millP.x, millP.z, 3.8, 3.3, -ry, y - 3, y + 9, { noStand: true }); clearGrass(millP.x, millP.z, 6); placed.push([millP.x, millP.z, 9]);
    const wheel = wheelMesh(); const wp = new V3(millP.x, y, millP.z).add(new V3(-5.0, 0, 0).applyAxisAngle(UP, ry)); wp.y = era.waterY + 2.75;
    wheel.position.copy(wp); wheel.rotation.y = ry + Math.PI / 2; scene.add(wheel); out.wheel = wheel;
    fx && fx.emitter({ kind: 'splash', x: wp.x, y: era.waterY + 0.2, z: wp.z, rate: 14, r: 1.4, speed: 1.4, up: 1, out: 0.5, range: 120 });
    out.spots.mill = { x: millP.x, z: millP.z, ry, door: new V3(millP.x + Math.sin(ry) * 4.4, 0, millP.z + Math.cos(ry) * 4.4) }; }
  // Fennick's jetty, just north of the bridge
  jetty(k, era, cols, 224.5, 846.2, Math.atan2(1, 0.12), 8); out.spots.jetty = { x: 223, z: 846, ry: Math.atan2(1, 0.12) }; placed.push([226, 846, 9]);
  // the bridge on the road to Lake Glimmer
  bridge(k, era, cols, new V3(222, 0, 860), new V3(256, 0, 850.5));
  // Thistle's plots at the end of the south lane, one on each side of it, with a scarecrow and a fence
  farm(k, era, 141, 950, 0.1, 7, 16); farm(k, era, 176, 947, -0.15, 5, 12);
  scarecrow(k, 168, 956, gy(168, 956), -0.5); cols.cyl(168, 956, 0.3, gy(168, 956) - 1, gy(168, 956) + 2.5, { noStand: true });
  fence(k, [[130.5, 941], [131.5, 961], [153, 963]], era, cols); fence(k, [[166, 960], [185, 957.5], [185, 939]], era, cols);
  clearGrass(141, 950, 12); clearGrass(176, 947, 9); out.spots.farm = { x: 157.5, z: 943, ry: Math.PI };
  // (the ways that are not streets: along the river to the jetty and to the mill, and into the field)
  out.ways = [[along('E', 64, 0), [217, 853], [222.6, 846.1], [231.6, 847.1]], [along('E', 64, 0), [221, 871.5], [230, 879.5], [235.9, 882.8]], [along('S', 58, 0), [150, 941], [143, 946]]];
  // lanterns along the streets, and strings of lanterns across them on poles
  for (const [st, s, side] of [['W', 29, 5.8], ['W', 58, -5.8], ['W', 74, 5.8], ['N', 29, -5.8], ['N', 56, 5.8], ['E', 29, 5.8], ['E', 57, -5.8], ['S', 28, -5.8], ['S', 41, 5.8]]) {
    const [x, z] = along(st, s, side); lanternPost(k, x, z, gy(x, z)); cols.cyl(x, z, 0.15, gy(x, z) - 1, gy(x, z) + 2.8, { noStand: true }); }
  const pole = (x, z) => { const y = gy(x, z); k.at(x, y, z, 0); k.addAt('wall', cyl(0.09, 0.12, 4.8, 7), C.wood2, 0, 2.4, 0); k.addAt('wall', sph(0.13, 7, 5), C.wood, 0, 4.85, 0); cols.cyl(x, z, 0.15, y - 1, y + 4.8, { noStand: true }); return new V3(x, y + 4.7, z); };
  for (const [st, s] of [['W', 44], ['N', 41], ['E', 43], ['S', 40]]) stringLights(k, pole(...along(st, s, 6.2)), pole(...along(st, s, -6.2)), 0.7, 9);
  // barrels, crates, a signpost where the west street leaves the square
  for (const [x, z] of [along('W', 45, -6.2), along('E', 41, -6.3), along('S', 39, 6.4), ring(27, 20.8), along('N', 41, -6.4), along('W', 61, 6.1)]) { barrel(k, x, z, gy(x, z)); cols.cyl(x, z, 0.45, gy(x, z) - 1, gy(x, z) + 1.0, {}); }
  for (const [x, z, s] of [[...along('E', 42.3, -6.6), 0.8], [...along('E', 43.4, -6.4), 0.6], [...ring(46, 20.4), 0.9], [...along('W', 46.5, -6.6), 0.7], [...along('S', 40.5, 6.6), 0.7]]) { crate(k, x, z, gy(x, z), x * 0.3, s); cols.box(x, z, s / 2, s / 2, -x * 0.3, gy(x, z) - 1, gy(x, z) + s, {}); }
  { const [x, z] = along('W', 17, -4.6); signpost(k, x, z, gy(x, z), Math.atan2(ST.W[0], ST.W[1]) + Math.PI / 2); cols.cyl(x, z, 0.15, gy(x, z) - 1, gy(x, z) + 3, { noStand: true }); }
  // fruit trees and blossom trees in the gaps between the houses
  { const R = rng(808), streets = Object.entries(ST), trees = [];
    const nearStreet = (x, z) => { let d = 1e9; for (const [id, [dx, dz]] of streets) { const px = x - CX, pz = z - CZ, s = px * dx + pz * dz; if (s < 0 || (id === 'S' && s > 100)) continue; d = Math.min(d, Math.abs(px * dz - pz * dx)); } return d; };
    for (let tries = 0; tries < 400 && trees.length < 30; tries++) {
      const a = R() * TAU, r = 30 + Math.sqrt(R()) * 72, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r;
      if (nearStreet(x, z) < 6.5 || gy(x, z) < era.waterY + 1.6) continue;
      if (x > 126 && x < 190 && z > 935 && z < 968) continue;   // the farm
      if (placed.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr + 3.2)) continue;
      if (trees.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 7)) continue;
      trees.push([x, z]); fruitTree(k, x, z, gy(x, z), Math.floor(R() * 1e4), trees.length % 4);
      if (trees.length % 4 === 1 && fx) fx.emitter({ kind: 'petal', x, y: gy(x, z) + 3.4, z, rate: 0.5, r: 2, speed: 0.4, up: -0.2, out: 0.5, range: 70 }); cols.cyl(x, z, 0.4, gy(x, z) - 1, gy(x, z) + 3, { noStand: true });
    }
    out.trees = trees; }
  // the merged meshes
  const mats = { wall: worldMat({ vc: true, wrap: 0.45, rim: 0.3 }), roof: worldMat({ vc: true, wrap: 0.5, leaf: true }), glass: worldMat({ vc: true, glow: true, wrap: 0.5 }), cloth: worldMat({ vc: true, wrap: 0.6, double: true }) };
  for (const key in k.L) { if (!k.L[key].length) continue; const m = new THREE.Mesh(merge(k.L[key]), mats[key]); m.castShadow = key !== 'glass'; m.receiveShadow = true; scene.add(m); out[key] = m; }
  // smoke from every chimney
  if (fx) for (const p of smoke) fx.emitter({ kind: 'smoke', x: p.x, y: p.y, z: p.z, rate: 1.6, r: 0.15, speed: 0.5, up: 2.2, out: 0.25, range: 220 });
  out.smoke = smoke;
  // the plan, for the villagers to find their way around
  out.plan = { CX, CZ, ST, along, ring };
  { const S = out.spots, at = (x, z, ry) => ({ x, z, ry });
    const [sx, sz] = ring(37, 18.12); S.stall = at(sx, sz, faceTo(sx, sz)); S.stall.via = ring(37, 19.6);   // in and out behind the stall
    const [fx, fz] = ring(37, 15.4); S.shopFront = at(fx, fz, faceTo(fx, fz) + Math.PI);   // where customers stand
    const [wx, wz] = ring(205, 4.3); S.well = at(wx, wz, faceTo(wx, wz));
    const [nx, nz] = along('N', 84, -3.6), [nx2, nz2] = along('N', 120, 0); S.gateN = at(nx, nz, faceTo(nx, nz, nx2, nz2));
    const [gx, gz] = along('W', 88, 3.6), [gx2, gz2] = along('W', 120, 0); S.gateW = at(gx, gz, faceTo(gx, gz, gx2, gz2));
    const jr = Math.atan2(1, 0.12); S.jettyEnd = at(224.5 + Math.sin(jr) * 6.8, 846.2 + Math.cos(jr) * 6.8, jr);
    S.innDoor = at(S.inn.door.x, S.inn.door.z, S.inn.ry); S.millDoor = at(S.mill.door.x, S.mill.door.z, S.mill.ry);
    S.anvil = at(S.smithy.anvil.x + Math.sin(S.smithy.ry + Math.PI) * 0.1, S.smithy.anvil.z, S.smithy.ry + Math.PI);
    // in front of the smithy, beside Marigold's stall, and a ring of five who stand and talk in front of the inn
    S.forge = at(S.smithy.x + Math.sin(S.smithy.ry) * 5.2, S.smithy.z + Math.cos(S.smithy.ry) * 5.2, S.smithy.ry + Math.PI);
    { const [px, pz] = ring(24, 15.6); S.shopSide = at(px, pz, faceTo(px, pz)); }
    { const ix = S.innDoor.x + Math.sin(S.inn.ry) * 3.3, iz = S.innDoor.z + Math.cos(S.inn.ry) * 3.3; S.innFront = at(ix, iz, S.inn.ry + Math.PI); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.5, x = ix + Math.cos(a) * 1.45, z = iz + Math.sin(a) * 1.45; S['inn' + i] = at(x, z, Math.atan2(ix - x, iz - z)); } }
    S.field = at(143, 946, 0); S.rowanDoor = at(S.rowan.door.x, S.rowan.door.z, S.rowan.ry); }
  return out;
}
