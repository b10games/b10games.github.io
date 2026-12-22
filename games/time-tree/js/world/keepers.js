// The Keepers' tower in the Ruins of Aldermoor (forest, Year 1,024). The first Keepers of the Time Tree met here.
// Round it stand five Singing Stones, each tuned to one Windharp of Year 0, and out of its foot run eight veins
// of the Heartline, each woken by a Heartline Relay of Year 12,000 (the Heartline runs through the Time Tree's
// roots in every age at once). Its door has thirteen gems, one for each of them. Behind it: a round hall with
// the same veins cut in the floor, the Keepers' paintings on the walls, their names, and a chest.
// What happens here (the film of the door, the quest, what one can look at) is in game/vault.js.
import { THREE, worldMat, glowMat, blobGeo, tubeGeo, merge, tint, TAU, clamp } from '../core/engine.js';
import { rng } from '../core/noise.js';
import { paint } from './landmarks.js';
import { P as FP } from './forest_terrain.js';
import { muralTex, namesTex, EYE, buildEye } from './murals.js';

const V3 = THREE.Vector3;
// where the tower stands, and the way its door faces: onto the old colonnade's round square
export const KEEP = { x: FP.keep.x, z: FP.keep.z, door: Math.atan2(FP.ruins.z - FP.keep.z, FP.ruins.x - FP.keep.x) };
const R0 = 8.5, R1 = 7, TOP = 33;                               // the wall's radius at the foot and the top
const RIN = 7.62, LEDGE = 5.9;                                  // inside it is a thicker wall up to a ledge
const HALF = 1.75, SPRING = 3.1;                                // the doorway: half its width, and where its arch begins
const FLOOR = 0.14, DAIS = 0.5;
export const STONE_R = 16;
const D = KEEP.door, DX = Math.cos(D), DZ = Math.sin(D);
const wall = (y) => R0 + (R1 - R0) * clamp((y + 1) / (TOP + 1), 0, 1);
const wrapA = (a) => a - Math.round(a / TAU) * TAU;
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// the broken top: half of the tower has fallen
const topAt = (a) => TOP - Math.max(0, Math.sin(a * 1.5)) * 14 - hash(Math.round(a * 9)) * 2.6;
// an arched hole in the wall: middle angle, half its width (m), foot, where the arch begins
const inArch = (a, y, r, mid, half, y0, spring) => { const h = Math.abs(wrapA(a - mid)) * r; return h < half && y > y0 && y < spring + Math.sqrt(Math.max(0, half * half - h * h)); };
const WINDOWS = [[D + 1.35, 12], [D - 1.5, 14.5], [D + 2.9, 11], [D + 0.25, 17.5]].map(([a, y]) => [a, 0.75, y, y + 2.1]);

// ---------- the pieces ----------
// a ring of stone courses with the doorway (and the windows) left out: the outer wall with its ragged top, or
// the thick inner wall up to its ledge
function wallGeo(rad, y0, y1, ragged, A0, B0, windows) {
  const as = [], ys = [];
  for (let a = -0.42; a < 0.42 - 1e-6; a += 0.045) as.push(D + a);
  for (let k = 0; k <= 48; k++) as.push(D + 0.42 + (TAU - 0.84) * k / 48);
  for (let y = y0; y < Math.min(y1, 6); y += 0.35) ys.push(y);
  for (let y = 6; y < y1; y += 0.8) ys.push(y);
  ys.push(y1);
  const na = as.length, ny = ys.length, pos = new Float32Array(na * ny * 3), col = new Float32Array(na * ny * 3), idx = [];
  const A = new THREE.Color(A0), B = new THREE.Color(B0), M = new THREE.Color('#7d8f5a'), t = new THREE.Color();
  for (let j = 0; j < ny; j++) for (let i = 0; i < na; i++) {
    const last = i === na - 1, q = last ? 0 : i;                  // (the seam's two sides are the same)
    const a = as[i], y = ragged ? Math.min(ys[j], topAt(as[q])) : ys[j], r = rad(y) + (hash(q, j) - 0.5) * 0.16, v = (j * na + i) * 3;
    pos[v] = Math.cos(a) * r; pos[v + 1] = y; pos[v + 2] = Math.sin(a) * r;
    const row = Math.floor(y / 0.8), course = (row + Math.floor(a * 5 + (row & 1) * 0.5)) & 1;
    t.copy(A).lerp(B, 0.24 + course * 0.2 + hash(q * 3, j) * 0.3).lerp(M, clamp(1 - y / 5, 0, 1) * hash(q, j + 9) * (ragged ? 0.55 : 0.2));
    col[v] = t.r; col[v + 1] = t.g; col[v + 2] = t.b;
  }
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < na - 1; i++) {
    const am = (as[i] + as[i + 1]) / 2, ym = (ys[j] + ys[j + 1]) / 2;
    if (ragged && ym > topAt(am)) continue;
    if (inArch(am, ym, rad(ym), D, HALF + 0.12, -0.5, SPRING)) continue;
    if (windows && WINDOWS.some(w => inArch(am, ym, rad(ym), ...w))) continue;
    const p = j * na + i, q = p + 1, r = p + na, s = r + 1; idx.push(p, r, q, q, r, s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// the points along the doorway's outline: how far to the side, how high
const outline = (w) => { const L = []; for (const y of [-0.5, 0.4, 1.3, 2.2, SPRING]) L.push([-w, y]); for (let k = 1; k < 18; k++) { const b = Math.PI - k / 18 * Math.PI; L.push([Math.cos(b) * w, SPRING + Math.sin(b) * w]); } for (const y of [SPRING, 2.2, 1.3, 0.4, -0.5]) L.push([w, y]); return L; };
const onWall = (u, y, rr) => { const d = Math.sqrt(Math.max(0, rr * rr - u * u)); return [DX * d - DZ * u, y, DZ * d + DX * u]; };
// a moulding laid along the outline, (rad) from the tower's middle
const archGeo = (rad, r, w) => tubeGeo(outline(w).map(([u, y]) => [...onWall(u, y, rad(y)), r]), 7);
// the doorway's sides: the wall's thickness, seen as one walks through
function jambGeo(w) {
  const L = outline(w), pos = [], idx = [];
  L.forEach(([u, y]) => { pos.push(...onWall(u, y, wall(y) + 0.05), ...onWall(u, y, RIN - 0.04)); });
  for (let i = 0; i < L.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const setColour = (attr, from, n, c, k) => { for (let i = from; i < from + n; i++) attr.setXYZ(i, c.r * k, c.g * k, c.b * k); attr.needsUpdate = true; };
const HARPLIGHT = new THREE.Color('#bdeeff'), HEARTLIGHT = new THREE.Color('#6dffa8');

// ---------- the site ----------
// E: the forest (scene, cols, groundAt); harps, relays: the ids of the Windharps and the Relays, in order
export class KeepersSite {
  constructor(E, { harps, relays }) {
    this.E = E; this.x = KEEP.x; this.z = KEEP.z; this.t = 0; this.open = false; this.pulse = null; this.eye = 0;
    const X = KEEP.x, Z = KEEP.z, gy = this.gy = E.groundAt(X, Z), R = rng(4242), cols = E.cols;
    const at = (x, z) => E.groundAt(X + x, Z + z) - gy;
    this.root = new THREE.Group(); this.root.position.set(X, gy, Z); E.scene.add(this.root);
    this.near = new THREE.Group(); this.root.add(this.near);          // (the small things: hidden from far away)
    const mesh = (g, m, into = this.near, shadow = true) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = shadow; into.add(q); return q; };

    // ---- the tower ----
    const stone = [
      wallGeo(wall, -1.6, TOP, true, '#cbc1ad', '#938a79', true), wallGeo(() => RIN, -0.3, LEDGE, false, '#ded3bc', '#b0a48c', false),
      paint(jambGeo(HALF + 0.05), '#c4b9a2', '#978c76', 0.9, 21),
      // the doorway's frame, outside and inside
      paint(archGeo(y => wall(y) + 0.06, 0.33, HALF + 0.12), '#e4dac5', '#a89c84', 1.3, 3), paint(archGeo(() => RIN - 0.02, 0.24, HALF + 0.1), '#d6cbb4', '#9c9079', 1.3, 7)
    ];
    { const led = new THREE.RingGeometry(RIN - 0.12, wall(LEDGE) + 0.02, 60); led.rotateX(-Math.PI / 2); led.translate(0, LEDGE, 0); stone.push(paint(led, '#d2c7b0', '#a4987f', 1, 9));
      const lip = new THREE.TorusGeometry(RIN - 0.03, 0.14, 6, 60); lip.rotateX(Math.PI / 2); lip.translate(0, LEDGE - 0.02, 0); stone.push(paint(lip, '#e2d8c2', '#b1a58d', 1, 10)); }
    { const k = new THREE.BoxGeometry(0.8, 0.95, 1.1); k.rotateY(Math.PI / 2 - D); k.translate(DX * (wall(5) - 0.1), SPRING + HALF + 0.3, DZ * (wall(5) - 0.1)); stone.push(paint(k, '#eee4cf', '#b8ac93', 1, 5)); }
    for (const [a, half, y0, y1] of WINDOWS) { const s = new THREE.BoxGeometry(half * 2 + 0.7, 0.32, 0.8); s.rotateY(Math.PI / 2 - a); s.translate(Math.cos(a) * wall(y0), y0 - 0.1, Math.sin(a) * wall(y0)); stone.push(paint(s, '#ddd2bb', '#a89c84', 1, 4)); }
    // old ivy on the wall
    const leafs = [];
    for (let i = 0; i < 6; i++) {
      let a = D + 0.7 + i * 0.93 + R() * 0.3; const h = 7 + R() * 9, pts = [];
      for (let k = 0; k <= 8; k++) { const t = k / 8, y = t * h; pts.push([Math.cos(a) * (wall(y) + 0.1), y - 0.2, Math.sin(a) * (wall(y) + 0.1), 0.12 * (1 - t) + 0.04]); a += (R() - 0.5) * 0.12; }
      stone.push(tint(tubeGeo(pts, 5), '#4c3a26'));
      for (let k = 1; k <= 8; k++) for (let q = 0; q < 2; q++) { const p = pts[k], s = 0.45 + R() * 0.4, b = blobGeo(s, i * 31 + k * 7 + q, 1, 0.4, 0.6, 1.8); const ca = Math.atan2(p[2], p[0]); b.translate(p[0] + (R() - 0.5) * 1.1 + Math.cos(ca) * 0.12, p[1] + (R() - 0.5) * 0.9, p[2] + (R() - 0.5) * 1.1 + Math.sin(ca) * 0.12); leafs.push(paint(b, '#5fae46', '#2c6a30', 2, i + k)); }
    }
    // stones that fell off the top
    for (let i = 0; i < 11; i++) { const a = D + 1.0 + R() * 4.3, d = 10.2 + R() * 4.6, s = 0.5 + R() * 0.85, bx = Math.cos(a) * d, bz = Math.sin(a) * d, by = at(bx, bz), b = new THREE.BoxGeometry(s * 1.4, s, s); b.rotateY(R() * 3); b.rotateX((R() - 0.5) * 0.7); b.translate(bx, by + s * 0.25, bz); stone.push(paint(b, '#cfc5b0', '#948a77', 1.2, i)); if (s > 0.8) cols.cyl(X + bx, Z + bz, s * 0.7, gy + by - 0.5, gy + by + s * 0.7, { noCam: true }); }
    this.tower = mesh(merge(stone), worldMat({ vc: true, wrap: 0.38, double: true }), this.root);
    mesh(merge(leafs), worldMat({ vc: true, wrap: 0.6, leaf: true, wind: 0.3, windH: 16 }), this.root);
    // the floor inside and the round step in its middle
    { const fl = [], f = new THREE.CylinderGeometry(7.75, 7.9, 0.5, 44); f.translate(0, FLOOR - 0.25, 0); fl.push(paint(f, '#d8ceb9', '#b7ab93', 0.7, 11));
      const st = new THREE.CylinderGeometry(1.75, 1.95, 0.6, 28); st.translate(0, DAIS - 0.3, 0); fl.push(paint(st, '#eae1ce', '#c6baa1', 1.1, 13));
      for (const [r, w, c] of [[1.98, 0.09, '#b08f4e'], [4.4, 0.05, '#b08f4e'], [6.7, 0.08, '#b08f4e']]) { const g = new THREE.TorusGeometry(r, w, 5, 60); g.rotateX(Math.PI / 2); g.scale(1, 0.35, 1); g.translate(0, FLOOR + 0.01, 0); fl.push(tint(g, c)); }
      mesh(merge(fl), worldMat({ vc: true, wrap: 0.45 })); }
    // what one bumps into: the wall (a ring of boxes with the doorway left open), the floor, the step
    { const gap = (HALF + 0.12) / R0, n = 24, step = (TAU - gap * 2) / n, r = 8.02;
      for (let i = 0; i < n; i++) { const a = D + gap + (i + 0.5) * step; cols.box(X + Math.cos(a) * r, Z + Math.sin(a) * r, 0.46, r * Math.tan(step / 2) + 0.12, a, gy - 1.5, gy + topAt(a) - 0.4, { noCam: true }); }
      cols.cyl(X, Z, 7.75, gy - 1.5, gy + FLOOR, { noCam: true }); cols.cyl(X, Z, 1.8, gy - 1.5, gy + DAIS, { noCam: true }); }
    // the camera: this wall is hollow, and one can look in through the open door (actors/camera.js)
    this.shell = { x: X, z: Z, r0: RIN - 0.3, r1: R0 + 0.3, y1: gy + 17, door: D, half: HALF - 0.35, doorY: gy + SPRING + HALF - 0.5, open: false };
    (E.shells || (E.shells = [])).push(this.shell);

    // ---- the door: one slab, the Time Tree carved on it, thirteen gems round it ----
    this.slab = new THREE.Group(); this.slab.position.set(DX * (wall(1.5) - 0.3), 0, DZ * (wall(1.5) - 0.3)); this.slab.rotation.y = Math.PI / 2 - D; this.near.add(this.slab);
    { const sh = new THREE.Shape(), w = HALF + 0.06; sh.moveTo(-w, -0.5); sh.lineTo(-w, SPRING); sh.absarc(0, SPRING, w, Math.PI, 0, true); sh.lineTo(w, -0.5); sh.lineTo(-w, -0.5);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1, curveSegments: 14 }); g.translate(0, 0, -0.3); g.computeVertexNormals();
      mesh(paint(g, '#b3a892', '#857a66', 1.4, 17), worldMat({ vc: true, wrap: 0.42 }), this.slab); }
    { // the tree: lines of gold, dim until the door wakes
      const cy = 2.35, tr = [], br = (p) => tr.push(tubeGeo(p, 5)), z = 0.15;
      br([[0, 0.55, z, 0.1], [0.02, 1.1, z, 0.08], [-0.02, 1.7, z, 0.07], [0, cy, z, 0.055]]); br([[0, cy, z, 0.055], [0.05, 2.8, z, 0.04], [0, 3.3, z, 0.012]]);
      for (const s of [-1, 1]) {
        br([[0, 0.62, z, 0.07], [s * 0.3, 0.48, z, 0.05], [s * 0.62, 0.52, z, 0.02]]); br([[0, 0.8, z, 0.05], [s * 0.2, 0.62, z, 0.035], [s * 0.36, 0.34, z, 0.015]]);
        br([[0, 1.5, z, 0.055], [s * 0.32, 1.92, z, 0.045], [s * 0.72, 2.12, z, 0.03], [s * 0.95, 2.4, z, 0.013]]);
        br([[0, 1.85, z, 0.045], [s * 0.24, 2.4, z, 0.035], [s * 0.5, 2.8, z, 0.025], [s * 0.56, 3.08, z, 0.011]]);
        br([[s * 0.36, 1.97, z, 0.03], [s * 0.62, 2.42, z, 0.022], [s * 0.8, 2.74, z, 0.011]]);
      }
      for (let k = 0; k < 15; k++) { const a = k / 14 * Math.PI, q = 0.62 + (k % 2) * 0.3, b = new THREE.SphereGeometry(0.055 + (k % 3) * 0.014, 6, 5); b.translate(Math.cos(a) * q * 1.05, 2.42 + Math.sin(a) * q, z + 0.01); tr.push(b); }
      this.treeMat = glowMat('#ffd97a', { k: 1 }); mesh(merge(tr), this.treeMat, this.slab, false); }
    { // the gems: five for the harps over the tree, eight for the relays under it, in a ring
      const gems = [], sock = [], cy = 2.2, rr = 1.42;
      const put = (a) => { const x = Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 1.12, g = new THREE.OctahedronGeometry(0.15, 0); g.scale(1, 1.25, 0.6); g.translate(x, y, 0.2); gems.push(g); const s = new THREE.TorusGeometry(0.2, 0.045, 5, 14); s.translate(x, y, 0.15); sock.push(tint(s, '#7a6b52')); };
      for (let i = 0; i < 5; i++) put(Math.PI * (0.18 + 0.64 * (4 - i) / 4));                        // over the tree, left to right
      for (let i = 0; i < 8; i++) put(Math.PI * (1.03 + 0.94 * i / 7));                              // under it, left to right
      this.gemN = gems[0].attributes.position.count; const gg = merge(gems.map(g => tint(g, '#fff'))); this.gemN = gg.attributes.position.count / 13;
      this.gemCol = gg.attributes.color; this.gemMat = glowMat('#ffffff', { vc: true }); mesh(gg, this.gemMat, this.slab, false); mesh(merge(sock), worldMat({ vc: true, wrap: 0.4 }), this.slab); }
    this.slabCol = cols.box(X + DX * (R0 - 0.3), Z + DZ * (R0 - 0.3), 0.4, HALF + 0.35, D, gy - 1.5, gy + SPRING + HALF + 0.4, { noCam: true });
    // light standing in the doorway while it opens
    { const sh = new THREE.Shape(), w = HALF; sh.moveTo(-w, 0); sh.lineTo(-w, SPRING); sh.absarc(0, SPRING, w, Math.PI, 0, true); sh.lineTo(w, 0); sh.lineTo(-w, 0); const g = new THREE.ShapeGeometry(sh, 14);
      this.glare = new THREE.Mesh(g, glowMat('#ffe6a8', { add: true, opacity: 0, double: true })); this.glare.position.set(DX * RIN, 0.1, DZ * RIN); this.glare.rotation.y = Math.PI / 2 - D; this.glare.renderOrder = 4; this.glare.visible = false; this.near.add(this.glare); }

    // ---- the Singing Stones: a tall stone each, a harp cut into both its faces ----
    this.stones = harps.map((id, i) => {
      const a = D + TAU / 10 + i * TAU / 5, sx = Math.cos(a) * STONE_R, sz = Math.sin(a) * STONE_R, sy = at(sx, sz), h = 3.7 + hash(i, 3) * 0.7;
      const g = blobGeo(1, 61 + i * 5, 2, 0.13, 1, 1.2); g.scale(0.82, h / 2, 0.46); g.translate(0, h / 2 - 0.35, 0); paint(g, '#dfe2d8', '#9aa094', 1.1, i + 20);
      { const p = g.attributes.position, c = g.attributes.color, M = new THREE.Color('#6f8a4c'), t = new THREE.Color(); for (let k = 0; k < p.count; k++) { t.fromBufferAttribute(c, k).lerp(M, clamp(1 - p.getY(k) / 0.9, 0, 1) * 0.7); c.setXYZ(k, t.r, t.g, t.b); } }
      const f = [[-0.34, 0.36], [-0.36, 0.55], [-0.34, 0.72], [-0.2, 0.8], [0.05, 0.74], [0.32, 0.6], [0.3, 0.42], [0.05, 0.34], [-0.34, 0.36]].map(([x, y]) => [x, h * y, 0, 0.036]), parts = [tubeGeo(f, 5)];
      for (let k = 0; k < 5; k++) { const x = -0.22 + k * 0.11; parts.push(tubeGeo([[x, h * (0.37 + k * 0.012), 0, 0.015], [x, h * (0.755 - k * 0.035), 0, 0.015]], 4)); }
      const harp = merge(parts), mat = glowMat('#bff0ff', { k: 0.1 }), grp = new THREE.Group(); grp.position.set(sx, sy, sz); grp.rotation.y = Math.atan2(Math.cos(a), Math.sin(a)); this.near.add(grp);
      mesh(g, worldMat({ vc: true, wrap: 0.42 }), grp); mesh(merge([harp.clone().translate(0, 0, 0.47), harp.clone().rotateY(Math.PI).translate(0, 0, -0.47)]), mat, grp, false);
      cols.cyl(X + sx, Z + sz, 0.72, gy + sy - 1, gy + sy + h - 0.5);
      return { id, i, a, mat, x: X + sx, z: Z + sz, y: gy + sy, h, lit: false, flash: 0, at: new V3(X + sx, gy + sy, Z + sz), pos: new V3(X + sx, gy + sy + h * 0.6, Z + sz) };
    });

    // ---- the Heartline's veins: roots out of the tower's foot, and the same lines cut in its floor ----
    { const roots = [], lines = []; this.veins = relays.map((id, i) => ({ id, i, from: 0, n: 0, lit: false }));
      for (let i = 0; i < 8; i++) {
        const a0 = D + TAU / 16 + i * TAU / 8, out = [], line = [], inn = []; let a = a0;
        for (let k = 0; k <= 8; k++) { const t = k / 8, d = 8.3 + t * 7.4, x = Math.cos(a) * d, z = Math.sin(a) * d, y = at(x, z), r = 0.34 * (1 - t) + 0.08; out.push([x, y + r * 0.35 - t * 0.12, z, r]); line.push([x, y + r * 1.25 - t * 0.12, z, 0.06 * (1 - t * 0.5)]); a += Math.sin(i * 2.1 + k * 1.3) * 0.035; }
        for (let k = 0; k <= 8; k++) { const t = k / 8, d = 2.05 + t * 5.4, b = a0 + Math.sin(t * Math.PI * 2 + i) * 0.05; inn.push([Math.cos(b) * d, FLOOR + 0.012, Math.sin(b) * d, 0.05]); }
        roots.push(paint(tubeGeo(out, 7), '#5a463a', '#2e231e', 1.6, i));
        const g = merge([tubeGeo(line, 5), tubeGeo(inn, 5)]); this.veins[i].n = g.attributes.position.count; this.veins[i].tip = new V3(X + out[8][0], gy + out[8][1] + 0.2, Z + out[8][2]); this.veins[i].foot = new V3(X + out[0][0], gy + out[0][1] + 0.3, Z + out[0][2]); lines.push(g);
      }
      let o = 0; for (const v of this.veins) { v.from = o; o += v.n; }
      mesh(merge(roots), worldMat({ vc: true, wrap: 0.4 }));
      const lg = tint(merge(lines), '#fff'); this.veinCol = lg.attributes.color; this.veinMat = glowMat('#ffffff', { vc: true }); mesh(lg, this.veinMat, this.near, false); }

    // ---- the hall: four paintings, lamps between them, the Keepers' names on the step ----
    this.murals = [];
    for (let k = 0; k < 4; k++) {
      const a = D + 0.62 + (TAU - 1.24) * (k + 0.5) / 4, hw = 0.5, r = 7.5, y0 = 1.2, h = 3.25;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16, 1, true, Math.PI / 2 - a - hw, hw * 2), new THREE.MeshLambertMaterial({ color: '#cbbfa6', side: THREE.BackSide })); m.position.y = y0 + h / 2; m.receiveShadow = true; this.near.add(m);
      this.murals.push({ k, id: 'mural' + (k + 1), a, hw, r, y0, h, mesh: m, painted: null, at: new V3(X + Math.cos(a) * 5.6, gy + FLOOR, Z + Math.sin(a) * 5.6), pos: new V3(X + Math.cos(a) * r, gy + y0 + h / 2, Z + Math.sin(a) * r) });
    }
    { const lamps = [], br = []; for (let k = 0; k <= 4; k++) { const a = D + 0.62 + (TAU - 1.24) * k / 4, c = Math.cos(a), s = Math.sin(a), l = new THREE.SphereGeometry(0.19, 12, 9); l.translate(c * 7.05, 3.5, s * 7.05); lamps.push(l); br.push(tint(tubeGeo([[c * 7.7, 3.2, s * 7.7, 0.07], [c * 7.3, 3.02, s * 7.3, 0.06], [c * 7.05, 3.22, s * 7.05, 0.09]], 6), '#6a573d')); }
      this.lampMat = glowMat('#ffe0a0', { k: 1.5 }); mesh(merge(lamps), this.lampMat, this.near, false); mesh(merge(br), worldMat({ vc: true, wrap: 0.4 })); }
    // the painted eye, that opens (once)
    { const M = this.murals[3], a = M.a + M.hw * (2 * EYE[0] - 1), r = M.r - 0.06;
      this.eyeM = buildEye(); this.eyePos = new V3(X + Math.cos(a) * r, gy + M.y0 + M.h * (1 - EYE[1]), Z + Math.sin(a) * r);
      this.eyeM.position.set(Math.cos(a) * r, M.y0 + M.h * (1 - EYE[1]), Math.sin(a) * r); this.eyeM.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); this.near.add(this.eyeM); }
    { const t = namesTex(), f = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.6), new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.15 })), g = new THREE.Mesh(tint(new THREE.BoxGeometry(2.05, 0.72, 0.14), '#b9ad95'), worldMat({ vc: true, wrap: 0.45 }));
      f.position.z = 0.075; const slab = new THREE.Group(); slab.add(g, f); slab.position.set(DX * 2.5, FLOOR + 0.3, DZ * 2.5); slab.rotation.order = 'YXZ'; slab.rotation.y = Math.PI / 2 - D; slab.rotation.x = -0.62; this.near.add(slab);
      this.names = { id: 'keepnames', at: new V3(X + DX * 3.6, gy + FLOOR, Z + DZ * 3.6), pos: new V3(X + DX * 2.5, gy + FLOOR + 0.3, Z + DZ * 2.5) }; cols.box(X + DX * 2.45, Z + DZ * 2.45, 0.25, 0.95, D, gy - 1, gy + FLOOR + 0.5, { noCam: true }); }

    this.dir = new V3(DX, 0, DZ);                                                     // (out through the door)
    this.doorAt = new V3(X + DX * (R0 + 2.2), gy, Z + DZ * (R0 + 2.2)); this.doorPos = new V3(X + DX * (R0 + 0.1), gy + 2.2, Z + DZ * (R0 + 0.1));
    this.chestAt = { x: X, y: gy + DAIS, z: Z, face: Math.atan2(DX, DZ) };
    this.handAt = { x: X - DX * 5.3, y: gy + FLOOR, z: Z - DZ * 5.3, face: Math.atan2(DX, DZ), R: 0 };     // (the clock in the floor: world/gift_props.js)
    this.light(() => false); this.setOpen(false);
  }
  // which stones hum and which veins glow: lit(id) for every harp and relay
  light(lit) {
    let n = 0;
    for (const s of this.stones) { s.lit = !!lit(s.id); if (s.lit) n++; }
    for (const v of this.veins) { v.lit = !!lit(v.id); if (v.lit) n++; setColour(this.veinCol, v.from, v.n, HEARTLIGHT, v.lit ? 1.5 : 0.05); }
    for (let i = 0; i < 13; i++) this.gem(i, this.litAt(i) ? 1.7 : 0.06);
    this.count = n; return n;
  }
  litAt(i) { return i < 5 ? this.stones[i].lit : this.veins[i - 5].lit; }
  gem(i, k) { setColour(this.gemCol, i * this.gemN, this.gemN, i < 5 ? HARPLIGHT : HEARTLIGHT, k); }
  vein(i, k) { const v = this.veins[i]; setColour(this.veinCol, v.from, v.n, HEARTLIGHT, k); }
  setTree(k) { this.treeMat.color.set('#ffd97a').multiplyScalar(k); }
  // the slab, sunk into the ground (k: 0..1)
  sink(k) { this.slab.position.y = -k * (SPRING + HALF + 0.9); this.slab.visible = k < 0.999; this.shell.open = k > 0.6; }
  setOpen(on) { this.open = on; this.sink(on ? 1 : 0); this.slabCol.off = on; this.setTree(on ? 1.5 : 0.22); }
  // the paintings are painted one at a time when somebody comes close (planted: is the acorn in the ground?)
  paintOne(planted) {
    for (const M of this.murals) {
      const want = M.k === 0 && planted ? 'b' : 'a'; if (M.painted === want) continue;
      const t = muralTex(M.k, planted); t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1;
      if (M.mesh.material.map) M.mesh.material.map.dispose(); M.mesh.material.dispose();
      M.mesh.material = new THREE.MeshLambertMaterial({ map: t, side: THREE.BackSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.34 }); M.painted = want; return true;
    }
    return false;
  }
  // how loud the stones hum at a point (0..1)
  hum(P) { let b = 0; for (const s of this.stones) if (s.lit) b = Math.max(b, clamp(1 - Math.hypot(P.x - s.x, P.z - s.z) / 26, 0, 1)); return b * b * clamp(1 - Math.abs(P.y - this.gy) / 30, 0, 1); }
  // is this point inside the hall?
  inside(p) { return Math.hypot(p.x - this.x, p.z - this.z) < RIN && p.y < this.gy + 12 && p.y > this.gy - 1; }
  update(dt, cam) {
    this.t += dt; const t = this.t;
    const far = Math.hypot(cam.x - this.x, cam.z - this.z); this.near.visible = far < 420; if (far > 420) return;
    this.stones.forEach((s, i) => { s.flash = Math.max(0, s.flash - dt * 0.9); s.mat.color.set('#bff0ff').multiplyScalar(s.lit ? 1.15 + Math.sin(t * (2.1 + i * 0.37) + i) * 0.25 + Math.sin(t * 11 + i * 2) * 0.08 + s.flash * 3 : 0.1); });
    this.veinMat.color.setScalar(1 + Math.sin(t * 1.6) * 0.18); this.gemMat.color.setScalar(1 + Math.sin(t * 2.3 + 1) * 0.12);
    // the lamps; and when the eye opens, they go down to a violet glimmer and the paintings with them
    const e = this.eye, li = (1.45 + Math.sin(t * 7.3) * 0.06 + Math.sin(t * 13.1) * 0.05) * (1 - e * 0.82);
    this.lampMat.color.set('#ffe0a0').lerp(_c.set('#a05cff'), e * 0.85).multiplyScalar(li);
    for (const M of this.murals) if (M.painted) M.mesh.material.emissiveIntensity = 0.34 * (1 - e * (M.k === 3 ? 0.55 : 0.92));
    this.eyeM.userData.set(e, t);
  }
}
const _c = new THREE.Color();
export { FLOOR, DAIS, HALF, SPRING, R0, RIN };
