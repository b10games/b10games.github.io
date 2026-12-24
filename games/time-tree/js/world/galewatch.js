// Galewatch (Year 0): the islet half way out to the storm. A round lookout with a telescope that never looks at anything
// but Stormcrown, a mast with a wind-sock and spinning cups, a board full of drawings of the same storm, and the smallest
// house in the sky, tied down with ropes. Everything here leans away from the storm: the tree, the chimney and the sock.
// Una lives here (game/gale_story.js).
import { THREE, worldMat, glowMat, tint, merge, place, blobGeo, TAU, damp } from '../core/engine.js';
import { Kit } from './rest_props.js';
import { nightGlowMat } from './city_mats.js';
import * as T from './sky_terrain.js';

const STORM = [940, -480], I0 = T.BYID.galewatch;
const yawTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
// where things stand (world space); everybody who needs to know asks here
const LOOK = { x: 687, z: -144 }; LOOK.ry = yawTo(LOOK.x, LOOK.z, ...STORM);
const HOUSE = { x: 657.5, z: -133 }; HOUSE.ry = yawTo(HOUSE.x, HOUSE.z, LOOK.x, LOOK.z + 4);
const BOARD = { x: 678.5, z: -131.5 }; BOARD.ry = yawTo(BOARD.x, BOARD.z, I0.x - 3, I0.z + 19);
const TREE = { x: 660, z: -146.5 };
export const GALE = { x: I0.x, z: I0.z, LOOK, HOUSE, BOARD, TREE, STEP: 0.27, FLOOR: 0.54 };
// a place in a thing's own space (z = the way it faces) as a place in the world
export const inFront = (P, side, out) => { const c = Math.cos(P.ry), s = Math.sin(P.ry); return { x: P.x + side * c + out * s, z: P.z - side * s + out * c }; };

const low = (x, z, r) => { let y = T.height(x, z); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, h = T.height(x + Math.cos(a) * r, z + Math.sin(a) * r); if (h > -100) y = Math.min(y, h); } return y; };

// put a finished Kit into the world, with what there is to bump into
function stand(scene, cols, K, P, y, k = 1.2) {
  const R = K.done({ k }), c = Math.cos(P.ry), s = Math.sin(P.ry); R.group.position.set(P.x, y, P.z); R.group.rotation.y = P.ry; scene.add(R.group);
  for (const { x, z, r, hw, hd, rot = 0, y0, y1, ...o } of K.cols) { const wx = P.x + x * c + z * s, wz = P.z - x * s + z * c; if (hw) cols.box(wx, wz, hw, hd, -(P.ry + rot), y + y0, y + y1, o); else cols.cyl(wx, wz, r, y + y0, y + y1, o); }
  return R;
}
const flat = (pts, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
// one of her drawings: a spiral of ink on a sheet (n turns, r wide), as a thin ribbon
function spiral(r, turns, w, seed) {
  const N = Math.ceil(turns * 14), P = [], Q = []; for (let i = 0; i <= N; i++) { const t = i / N, a = seed + t * turns * TAU, d = r * (0.1 + 0.9 * t) * (1 + 0.07 * Math.sin(a * 3 + seed)), k = w * (0.5 + 0.7 * Math.sin(t * 3.1)); for (const e of [-k, k]) P.push(Math.cos(a) * (d + e), Math.sin(a) * (d + e) * 0.86, 0); if (i) { const b = i * 2; Q.push(b - 2, b - 1, b, b, b - 1, b + 1); } }
  return flat(P, Q);
}

export function buildGalewatch(scene, cols, fx) {
  const parts = [], ORANGE = '#ff8436', CREAM = '#fff4e2', STONE = '#ece4d2', STONE2 = '#d8cdb6', WOOD = '#8a6040', WOOD2 = '#6e4a30', BRASS = '#e8b648', BLUE = '#3f74b8';
  // ---------- the lookout ----------
  const fy = low(LOOK.x, LOOK.z, 3.4) - 0.02;
  {
    const K = new Kit(21);
    K.cyl(3.5, 3.7, 1.2, 36, STONE2, 0, GALE.STEP - 0.6, 0).cyl(3.05, 3.12, 0.6, 36, STONE, 0, GALE.FLOOR - 0.3, 0);
    K.put(new THREE.TorusGeometry(2.2, 0.05, 5, 40).rotateX(Math.PI / 2), BLUE, 0, GALE.FLOOR + 0.005, 0, 0, 0, 0, 1, 0.3, 1);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.box(0.09, 0.02, i % 2 ? 0.45 : 0.85, BLUE, Math.sin(a) * (i % 2 ? 1.95 : 1.75), GALE.FLOOR + 0.005, Math.cos(a) * (i % 2 ? 1.95 : 1.75), 0, a, 0); }
    K.bump(0, 0, 3.5, GALE.STEP, { shelf: true }).bump(0, 0, 3.05, GALE.FLOOR, { shelf: true });
    // a low wall towards the storm
    for (let i = -4; i <= 4; i++) { const a = i * 0.235, r = 2.83, h = 0.62 + (i % 2 ? 0 : 0.12); K.box(0.7, h, 0.34, i % 2 ? STONE : STONE2, Math.sin(a) * r, GALE.FLOOR + h / 2, Math.cos(a) * r, 0, a, 0); K.wall(Math.sin(a) * r, Math.cos(a) * r, 0.36, 0.17, GALE.FLOOR + h, a); }
    // her instruments along the wall: a little glass, a bell and a jar of rain
    K.put(new THREE.LatheGeometry([[0.01, 0], [0.09, 0.01], [0.1, 0.1], [0.05, 0.2], [0.05, 0.24], [0.01, 0.24]].map(([r, h]) => new THREE.Vector2(r, h)), 12), '#bfe8ff', -1.66, GALE.FLOOR + 0.62, 2.28);
    K.cyl(0.02, 0.1, 0.12, 12, BRASS, -1.12, GALE.FLOOR + 0.8, 2.6).ball(0.03, BRASS, -1.12, GALE.FLOOR + 0.88, 2.6);
    // the telescope on its three legs, and the stool she forgets to sit on
    const sx = 0.55, sz = 1.55, sy = GALE.FLOOR; K.sight = [sx, sy + 1.14, sz + 0.96];
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.52; K.limb([[sx, sy + 0.92, sz], [sx + Math.sin(a) * 0.42, sy, sz + Math.cos(a) * 0.42]], 0.032, 0.026, WOOD2, 6, 2); }
    K.ball(0.09, BRASS, sx, sy + 0.95, sz); const tilt = Math.PI / 2 - 0.07;
    K.cyl(0.115, 0.125, 0.62, 16, BLUE, sx, sy + 1.075, sz + 0.42, tilt, 0, 0).cyl(0.085, 0.095, 0.62, 16, BRASS, sx, sy + 1.03, sz - 0.14, tilt, 0, 0).cyl(0.145, 0.145, 0.07, 16, BRASS, sx, sy + 1.096, sz + 0.73, tilt, 0, 0).cyl(0.055, 0.075, 0.14, 12, WOOD2, sx, sy + 1.004, sz - 0.5, tilt, 0, 0);
    K.lit(new THREE.CircleGeometry(0.115, 18), '#a8dcff', sx, sy + 1.1, sz + 0.77, -0.07, 0, 0); K.bump(sx, sz, 0.3, sy + 1.05, { noStand: true });
    K.cyl(0.2, 0.17, 0.07, 14, WOOD, 1.4, sy + 0.42, 0.9); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; K.limb([[1.4 + Math.sin(a) * 0.1, sy + 0.42, 0.9 + Math.cos(a) * 0.1], [1.4 + Math.sin(a) * 0.19, sy, 0.9 + Math.cos(a) * 0.19]], 0.024, 0.02, WOOD2, 5, 2); }
    // a bench with its back to the way in: a blanket on it, and a cup of tea gone cold
    const bz = -1.95; K.box(1.7, 0.07, 0.46, WOOD, 0, sy + 0.42, bz).box(1.7, 0.36, 0.06, WOOD, 0, sy + 0.72, bz - 0.24, -0.14, 0, 0); for (const s of [-1, 1]) K.box(0.09, 0.42, 0.42, WOOD2, s * 0.7, sy + 0.2, bz).box(0.07, 0.42, 0.07, WOOD2, s * 0.7, sy + 0.66, bz - 0.24, -0.14, 0, 0);
    for (let i = 0; i < 5; i++) K.box(0.13, 0.06, 0.5, i % 2 ? CREAM : ORANGE, -0.72 + i * 0.13, sy + 0.475, bz + 0.01);
    K.cyl(0.055, 0.045, 0.1, 10, '#f4a0b8', 0.6, sy + 0.505, bz + 0.05).cyl(0.045, 0.045, 0.01, 10, '#8a5a34', 0.6, sy + 0.553, bz + 0.05); K.wall(0, bz - 0.04, 0.85, 0.26, sy + 0.5);
    // the mast: a stout foot, wedges, a ladder of pegs and a gold knob
    const mx = -2.05, mz = -0.9; K.mast = [mx, mz]; K.cyl(0.2, 0.26, 0.5, 10, STONE2, mx, sy + 0.25, mz).cyl(0.075, 0.12, 9.4, 10, WOOD, mx, sy + 4.7, mz); K.bump(mx, mz, 0.24, sy + 9, { noStand: true });
    for (let i = 0; i < 9; i++) K.cyl(0.022, 0.022, 0.42, 5, WOOD2, mx, sy + 1.2 + i * 0.52, mz, 0, i % 2 ? 0.5 : -0.5, Math.PI / 2);
    for (const [a, r] of [[0.6, 1.1], [2.7, 1.1], [4.6, 1.1]]) K.limb([[mx, sy + 6.6, mz], [mx + Math.sin(a) * r * 0.5, sy + 3.1, mz + Math.cos(a) * r * 0.5], [mx + Math.sin(a) * r, sy + 0.05, mz + Math.cos(a) * r]], 0.014, 0.014, '#d8c89a', 4, 4);
    parts.push([K, stand(scene, cols, K, LOOK, fy)]);
  }
  const lookK = parts[0][0], up = (lx, ly, lz) => { const q = inFront(LOOK, lx, lz); return new THREE.Vector3(q.x, fy + ly, q.z); };
  // the wind-sock: eight striped rings that hang from one another, and the wind lifts them (bent anew every frame)
  const RINGS = 8, SIDES = 12, LEN = 3.3, sockG = new THREE.BufferGeometry();
  {
    const n = RINGS * 2 * (SIDES + 1), P = new Float32Array(n * 3), C = new Float32Array(n * 3), Q = [], a = new THREE.Color(ORANGE), b = new THREE.Color(CREAM);
    for (let r = 0; r < RINGS; r++) for (let e = 0; e < 2; e++) for (let j = 0; j <= SIDES; j++) { const i = (r * 2 + e) * (SIDES + 1) + j, c = r % 2 ? b : a; C.set([c.r, c.g, c.b], i * 3); if (!e && j < SIDES) Q.push(i, i + 1, i + SIDES + 1, i + 1, i + SIDES + 2, i + SIDES + 1); }
    sockG.setAttribute('position', new THREE.BufferAttribute(P, 3)); sockG.setAttribute('color', new THREE.BufferAttribute(C, 3)); sockG.setIndex(Q);
  }
  const top = up(lookK.mast[0], GALE.FLOOR + 9.0, lookK.mast[1]), sock = new THREE.Mesh(sockG, worldMat({ vc: true, double: true, wrap: 0.6 })); sock.position.copy(top); sock.castShadow = true; sock.frustumCulled = false; scene.add(sock);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 6, 20), worldMat({ color: BRASS, rim: 1 })); scene.add(hoop);
  // three cups that spin on the very top
  const cups = new THREE.Group(); { const L = []; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, g = new THREE.CylinderGeometry(0.018, 0.018, 0.55, 5); L.push(tint(place(g, Math.cos(a) * 0.28, 0, -Math.sin(a) * 0.28, 0, a, Math.PI / 2), WOOD2)); L.push(tint(place(new THREE.SphereGeometry(0.13, 10, 6, 0, TAU, 0, Math.PI / 2), Math.cos(a) * 0.56, 0, -Math.sin(a) * 0.56, Math.PI / 2, a, 0), i ? CREAM : ORANGE)); } const m = new THREE.Mesh(merge(L), worldMat({ vc: true, double: true, wrap: 0.5 })); m.castShadow = true; cups.add(m); } cups.position.copy(top).y += 0.55; scene.add(cups);

  // ---------- the board with the drawings ----------
  const by = low(BOARD.x, BOARD.z, 1.8) - 0.02, K = new Kit(22);
  for (const s of [-1, 1]) K.cyl(0.08, 0.1, 2.9, 8, WOOD2, s * 1.85, 1.35, 0); K.box(3.66, 1.86, 0.08, WOOD, 0, 1.62, 0).box(4.3, 0.07, 0.62, BLUE, 0, 2.86, 0.14, 0.3, 0, 0).box(4.3, 0.07, 0.4, BLUE, 0, 2.87, -0.28, -0.42, 0, 0); K.wall(0, 0, 1.95, 0.12, 2.9, 0, { noStand: true });
  const page = (g, x, y, z, r, c) => K.s.push(tint(place(g, x, y, z, 0, 0, r), c)); let day = 0;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++, day++) {
    // (one place is empty: she keeps it for something)
    if (j === 2 && (i === 6 || i === 7) || j === 3 && (i === 6 || i === 7)) continue;
    const x = -1.62 + i * 0.405 + K.r(-0.03, 0.03), y = 2.34 - j * 0.44 + K.r(-0.03, 0.03), r = K.r(-0.12, 0.12), big = 0.055 + 0.085 * Math.min(1, day / 22) * K.r(0.75, 1.1), z = 0.046 + (day % 3) * 0.004;
    page(new THREE.PlaneGeometry(0.34, 0.37), x, y, z, r, ['#fffaf0', '#f6ecd6', '#fdf4e0'][day % 3]); page(spiral(big, 2.2 + big * 9, 0.006 + big * 0.03, day * 1.7), x, y + 0.02, z + 0.003, r, day % 5 === 3 ? '#5a4a9a' : '#33476e');
    page(new THREE.CircleGeometry(0.014, 8), x - Math.sin(r) * 0.16, y + 0.165, z + 0.006, 0, day % 2 ? '#e8473f' : BRASS);
  }
  stand(scene, cols, K, BOARD, by);
  // the day after the storm: a new page, blue all over, with a sun in it
  const after = new THREE.Group(); { const L = [tint(new THREE.PlaneGeometry(0.72, 0.78), '#fffaf0'), tint(place(new THREE.PlaneGeometry(0.62, 0.68), 0, 0, 0.003), '#7cc6f4')]; L.push(tint(place(new THREE.CircleGeometry(0.115, 20), 0.08, 0.1, 0.006), '#ffcf3a')); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2; L.push(tint(place(new THREE.PlaneGeometry(0.022, 0.075), 0.08 - Math.sin(a) * 0.18, 0.1 + Math.cos(a) * 0.18, 0.006, 0, 0, a), '#ffcf3a')); } L.push(tint(place(new THREE.CircleGeometry(0.02, 8), 0, 0.37, 0.008), '#e8473f')); const m = new THREE.Mesh(merge(L), worldMat({ vc: true, wrap: 0.5 })), q = inFront(BOARD, 0.98 + 0.02, 0.05); after.add(m); after.position.set(q.x, by + 1.24, q.z); after.rotation.set(0, BOARD.ry, 0); m.rotation.z = 0.05; after.visible = false; scene.add(after); }

  // ---------- the smallest house in the sky ----------
  const hy = low(HOUSE.x, HOUSE.z, 2.4) - 0.04;
  {
    const H = new Kit(23), h = 2.9, r = 2.2; H.cyl(r, r + 0.12, h + 0.6, 24, '#fbf4e6', 0, h / 2 - 0.3, 0).cyl(r + 0.09, r + 0.1, 0.16, 24, WOOD, 0, 1.75, 0).cyl(r + 0.07, r + 0.09, 0.2, 24, WOOD, 0, h - 0.1, 0);
    H.put(new THREE.ConeGeometry(r + 0.75, 2.7, 24, 1), BLUE, 0, h + 1.28, 0); H.ball(0.14, BRASS, 0, h + 2.68, 0);
    // (Gerald has taken a tile here and there. She has mended it with what there was)
    for (const [a, u, c] of [[0.5, 0.42, ORANGE], [1.7, 0.62, CREAM], [2.9, 0.35, '#f0b13c'], [4.1, 0.56, ORANGE], [5.3, 0.4, '#d65d82']]) { const R = (r + 0.75) * (1 - u), slope = Math.atan2(r + 0.75, 2.7); H.put(new THREE.BoxGeometry(0.62, 0.05, 0.56), c, Math.sin(a) * R, h - 0.07 + 2.7 * u, Math.cos(a) * R, 0, 0, 0); const m = H.s.pop(); void m; const g = new THREE.BoxGeometry(0.62, 0.05, 0.56); g.rotateX(Math.PI / 2 - slope); g.rotateY(a); g.translate(Math.sin(a) * (R + 0.02), h - 0.07 + 2.7 * u + 0.02, Math.cos(a) * (R + 0.02)); H.s.push(tint(g, c)); }
    // the door, with a step and a lamp; round windows
    H.box(1.0, 1.9, 0.12, WOOD2, 0, 0.92, r + 0.05).box(1.16, 0.1, 0.2, WOOD, 0, 1.92, r + 0.06).ball(0.05, BRASS, 0.32, 0.92, r + 0.14).box(1.3, 0.16, 0.7, STONE2, 0, 0.06, r + 0.4);
    // the chimney leans the way the wind blows, and so does everything else here
    const w = new THREE.Vector3(-0.617, 0, 0.787).applyAxisAngle(new THREE.Vector3(0, 1, 0), -HOUSE.ry); H.limb([[-0.9, h + 0.7, -0.7], [-0.9, h + 2.1, -0.7], [-0.9 + w.x * 0.35, h + 2.7, -0.7 + w.z * 0.35], [-0.9 + w.x * 1.0, h + 2.95, -0.7 + w.z * 1.0]], 0.2, 0.17, '#8a8f9c', 9, 10); H.pipe = [-0.9 + w.x * 1.1, h + 3.0, -0.7 + w.z * 1.1];
    // ropes over the roof, tied to pegs in the ground
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.62, c = Math.cos(a), s = Math.sin(a); H.limb([[s * 0.1, h + 2.6, c * 0.1], [s * (r + 0.8), h + 0.02, c * (r + 0.8)], [s * (r + 1.5), 0.12, c * (r + 1.5)]], 0.028, 0.028, '#d8c89a', 5, 16); H.cyl(0.05, 0.03, 0.5, 6, WOOD2, s * (r + 1.55), 0.12, c * (r + 1.55), 0.3 * c, 0, -0.3 * s); }
    // the barrel by the door: all her umbrellas, after they have met Gerald
    const bx = 1.55, bz = 2.05; H.cyl(0.32, 0.28, 0.66, 14, WOOD, bx, 0.33, bz).cyl(0.335, 0.325, 0.06, 14, '#8a8f9c', bx, 0.52, bz).cyl(0.31, 0.3, 0.06, 14, '#8a8f9c', bx, 0.14, bz); H.bump(bx, bz, 0.34, 0.68);
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4, tx = bx + Math.cos(a) * 0.32, tz = bz + Math.sin(a) * 0.32; H.limb([[bx + Math.cos(a) * 0.1, 0.4, bz + Math.sin(a) * 0.1], [tx, 1.15, tz], [tx + 0.02, 1.3, tz], [tx + 0.1, 1.32, tz + 0.02], [tx + 0.12, 1.22, tz + 0.02]], 0.02, 0.018, i % 2 ? WOOD2 : '#3a4a6a', 5, 10); }
    { const g = new THREE.ConeGeometry(0.62, 0.5, 8, 1, true); g.rotateX(Math.PI); const P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0.2) P.setY(i, P.getY(i) + (i % 2 ? 0.14 : -0.04)); const q = tint(place(g, bx - 0.12, 1.5, bz - 0.05, 0.25, 0, 0.3), '#e8473f'), n = q.clone(), A = n.attributes.position, N = q.attributes.position; for (let i = 0; i < A.count; i += 3) for (const [d, e] of [[1, 2], [2, 1]]) A.setXYZ(i + d, N.getX(i + e), N.getY(i + e), N.getZ(i + e)); n.computeVertexNormals(); H.s.push(q, n); H.limb([[bx - 0.02, 0.5, bz], [bx - 0.2, 1.75, bz - 0.1]], 0.018, 0.016, WOOD2, 5, 2); }
    H.bump(0, 0, r + 0.12, h + 0.4); const R = stand(scene, cols, H, HOUSE, hy); void R;
    // windows and the lamp over the door: lit at night
    const G = []; for (const a of [-0.85, 0.85, 2.4, -2.4]) { const g = new THREE.CircleGeometry(0.34, 16); g.rotateY(a); g.translate(Math.sin(a) * (r + 0.06), 1.35, Math.cos(a) * (r + 0.06)); G.push(tint(g, '#ffd68a')); } G.push(tint(place(new THREE.SphereGeometry(0.13, 10, 8), 0, 2.24, r + 0.26), '#ffe0a0'));
    const win = new THREE.Mesh(merge(G), nightGlowMat('#ffffff', { vc: true, k: 1.5, day: 0.42 })); win.position.set(HOUSE.x, hy, HOUSE.z); win.rotation.y = HOUSE.ry; scene.add(win);
    if (fx) { const q = inFront(HOUSE, H.pipe[0], H.pipe[2]); fx.emitter({ kind: 'smoke', x: q.x, y: hy + H.pipe[1], z: q.z, rate: 0.9, r: 0.12, speed: 0.4, up: 0.8, out: 0.25, range: 160, era: 'sky' }); }
  }
  // ---------- the tree that gave in to the wind ----------
  {
    const ty = low(TREE.x, TREE.z, 0.7), B = new Kit(24), wx = -0.617, wz = 0.787, at = (d, y) => [wx * d, y, wz * d];
    B.limb([[0, -0.4, 0], at(0.1, 0.8), at(0.75, 1.9), at(2.1, 2.7), at(3.7, 3.0)], 0.3, 0.09, '#8f7358', 9, 16).limb([at(0.95, 2.05), [wx * 1.5 + 0.4, 2.9, wz * 1.5 + 0.3], [wx * 2.7 + 0.7, 3.5, wz * 2.7 + 0.5]], 0.13, 0.05, '#8f7358', 7, 10);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.5; B.limb([[Math.cos(a) * 0.16, 0.22, Math.sin(a) * 0.16], [Math.cos(a) * 0.62, 0.02, Math.sin(a) * 0.62], [Math.cos(a) * 1.0, -0.22, Math.sin(a) * 1.0]], 0.13, 0.04, '#8f7358', 6, 6); }
    B.bump(0, 0, 0.34, 1.7, { noStand: true }); stand(scene, cols, B, { ...TREE, ry: 0 }, ty);
    const L = []; for (const [d, y, sd, r, c] of [[2.4, 3.05, 0, 0.95, '#9fd86a'], [3.6, 3.3, 0.25, 1.05, '#8ccc5e'], [4.7, 3.2, -0.1, 0.8, '#aee278'], [2.9, 3.8, 0.75, 0.8, '#b6e884'], [3.9, 3.95, 0.6, 0.6, '#9fd86a']]) { const g = blobGeo(r, 7 + d * 3, 1, 0.34, 0.55, 1.6); g.scale(1, 1, 1.75); g.rotateY(Math.atan2(wx, wz)); g.translate(wx * d + sd * wz, y, wz * d - sd * wx); L.push(tint(g, c)); }
    const m = new THREE.Mesh(merge(L), worldMat({ vc: true, wrap: 0.6, leaf: true, see: true, wind: 1.1, windH: 4 })); m.castShadow = true; m.position.set(TREE.x, ty, TREE.z); scene.add(m);
  }

  // ---------- the wind ----------
  // (calm: 0 the storm blows straight at her, 1 it is gone and only the ordinary breeze is left)
  const S = { gy: fy, floor: fy + GALE.FLOOR, sight: up(...lookK.sight), after, blow: 1, calm: 0, spin: 0 };
  const DROOP = 1.15, bend = (t) => {
    const P = sockG.attributes.position.array, f = S.blow, away = Math.atan2(-0.617, 0.787), yaw = away + 0.14 * Math.sin(t * 0.63) + (1 - f) * 0.9 * Math.sin(t * 0.21 + 1); let x = 0, y = 0, z = 0, i = 0;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), st = LEN / RINGS;
    for (let r = 0; r < RINGS; r++) {
      // how far this ring hangs down (0 straight out in the wind), and how it flaps
      const u = r / (RINGS - 1), hang = (0.1 + DROOP * (1 - f) * (0.55 + 0.45 * u)) + (0.05 + 0.13 * u) * Math.sin(t * (5 + 4 * f) - u * 5.2) * (0.35 + 0.65 * f), sw = (0.04 + 0.16 * u) * Math.sin(t * (3.7 + 2.6 * f) - u * 4.1 + 1.7) * (0.3 + 0.7 * f), c = Math.cos(yaw + sw), s = Math.sin(yaw + sw), dy = -Math.sin(hang), dh = Math.cos(hang);
      for (let e = 0; e < 2; e++) {
        const rad = 0.5 - 0.27 * (r + e) / RINGS;      // (the ring's own two directions: sideways, and up)
        for (let j = 0; j <= SIDES; j++) { const a = j / SIDES * TAU, p = Math.cos(a) * rad, q = Math.sin(a) * rad; P[i++] = x + c * p - s * dy * q; P[i++] = y + dh * q; P[i++] = z - s * p - c * dy * q; }
        if (!e) { x += s * dh * st; y += dy * st; z += c * dh * st; }
      }
    }
    void cy; void sy; sockG.attributes.position.needsUpdate = true; sockG.computeVertexNormals(); hoop.position.copy(top); hoop.rotation.set(0, yaw, 0);
  };
  S.update = (t, dt, cam, calm = 0) => {
    after.visible = calm > 0.96; const want = 1 - Math.min(1, calm) * 0.82; S.blow = damp(S.blow, want, 1.2, dt); S.spin += dt * (1.2 + 13 * S.blow * (0.8 + 0.2 * Math.sin(t * 0.9))); cups.rotation.y = S.spin;
    if (Math.abs(cam.position.x - LOOK.x) < 260 && Math.abs(cam.position.z - LOOK.z) < 260) bend(t);
  };
  bend(0); sockG.computeBoundingSphere(); void glowMat;
  return S;
}
