// The great places of Neon City: the Time Tree in Heartline Plaza (eleven thousand years old, its bark gone the
// silver of old stone, ringed by the Heartline's collar), the Green Door at its foot, the Silverthread Canal in
// its stone walls with bridges where the streets cross, Glimmer Bay with its promenade and Arcade Pier (a Ferris
// wheel of light on the old lake island), Antler Stadium with its six great horns, Silverfall Station and the
// maglev line that rings the city on its pillars, the white dome of Kade Labs and its Relay Spire, the stair
// down to the undercity and the canal's spring.
import { THREE, TAU, clamp, smooth, blobGeo, merge, tint, worldMat, glowMat, tubeGeo, U, GLSL_COMMON } from '../core/engine.js';
import { rng } from '../core/noise.js';
import * as T from './city_terrain.js';
import { buildTimeTree } from './landmarks.js';
import { buildPortal } from './portal.js';
import { chunked, lampsAt } from './city_build.js';
import { nightGlowMat, signMat } from './city_mats.js';

const V3 = THREE.Vector3;
const box = (w, h, d, x, y, z, c) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return tint(g, c); };
const lerpC = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
const VIOLET = new THREE.Color('#a24bff'), GREEN = new THREE.Color('#5dff8c'), HOME = new THREE.Color('#ffd45a');

// ---------- the Time Tree, eleven thousand years on ----------
export function buildAncientTree(scene, cols) {
  const S = 1.12, x = T.P.plaza.x, z = T.P.plaza.z, gy = -2.5, n0 = scene.children.length;
  const wrap = { cyl: (cx, cz, r, y0, y1, o) => cols.cyl(x + (cx - x) * S, z + (cz - z) * S, r * S, gy + (y0 - gy) * S, gy + (y1 - gy) * S, o) };
  const t = buildTimeTree(scene, wrap, x, z, gy);
  for (const m of scene.children.slice(n0)) m.scale.setScalar(S);
  // the bark has turned the silver of old stone; the leaves are a deeper, bluer green
  { const c = t.bark.geometry.attributes.color, k = new THREE.Color(), s = new THREE.Color();
    for (let i = 0; i < c.count; i++) {
      k.setRGB(c.getX(i), c.getY(i), c.getZ(i));
      const leaf = k.g > k.r * 1.15 && k.g > k.b * 1.05, l = k.r * 0.3 + k.g * 0.55 + k.b * 0.15;
      if (leaf) s.setRGB(k.r * 0.7, k.g * 0.95, k.b * 1.25 + 0.02); else s.setRGB(l * 1.25 + 0.05, l * 1.3 + 0.06, l * 1.55 + 0.09).lerp(k, 0.3);
      c.setXYZ(i, s.r, s.g, s.b);
    }
    c.needsUpdate = true; }
  const sc = (v) => v.set(x + (v.x - x) * S, gy + (v.y - gy) * S, z + (v.z - z) * S);
  sc(t.mouth); sc(t.heartPos);
  t.crown = t.crown.map(([cx, cz, r, k]) => [x + (cx - x) * S, z + (cz - z) * S, r * S, k]);
  t.gy = gy; t.top = gy + 300; t.S = S;
  // the Heartline's collar round the trunk, and its six lines of light out across the plaza to the relays
  const cx = x + Math.sin(0.15 * 2.2) * 9 * S, cz = z + (Math.cos(0.15 * 1.7) * 6 - 3) * S;
  const ring = new THREE.TorusGeometry(40, 1.3, 10, 72); ring.rotateX(Math.PI / 2); ring.translate(0, 17, 0);
  const ring2 = new THREE.TorusGeometry(40.6, 0.45, 6, 72); ring2.rotateX(Math.PI / 2); ring2.translate(0, 15.4, 0);
  const metal = [tint(ring, '#9aa2b6'), tint(ring2, '#6e7688')], lines = [], ends = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + 0.26, ca = Math.cos(a), sa = Math.sin(a);
    // a strut from the collar down to the ground, then a strip of light out to the plaza's edge
    metal.push(tint(tubeGeo([[ca * 40, 17, sa * 40, 0.7], [ca * 46, 9, sa * 46, 0.6], [ca * 50, 0.3, sa * 50, 0.6]], 6), '#8a92a6'));
    const L = 128 - 52, g = new THREE.BoxGeometry(1.1, 0.14, L); g.translate(0, 0.08, 52 + L / 2); g.rotateY(Math.PI / 2 - a); lines.push(g);
    ends.push([cx + ca * 130, cz + sa * 130, a]);
  }
  const collar = new THREE.Mesh(merge(metal), worldMat({ vc: true, wrap: 0.5, rim: 0.6 })); collar.position.set(cx, 0, cz); scene.add(collar);
  const lineMat = glowMat('#a24bff', { k: 1.6 }), lineMesh = new THREE.Mesh(merge(lines), lineMat); lineMesh.position.set(cx, 0, cz); scene.add(lineMesh);
  const band = new THREE.TorusGeometry(40, 0.5, 6, 72); band.rotateX(Math.PI / 2); band.translate(0, 18.2, 0);
  const bandMesh = new THREE.Mesh(band, lineMat); bandMesh.position.set(cx, 0, cz); scene.add(bandMesh);
  t.heartline = { ends, centre: [cx, cz], mat: lineMat, power: 0, setPower(k) { this.power = k; lineMat.color.copy(VIOLET).lerp(GREEN, k).multiplyScalar(1.6 + k * 0.8); } };
  t.update = (time) => { const k = 0.85 + 0.15 * Math.sin(time * 2.1); const L = t.heartline; lineMat.color.copy(VIOLET).lerp(GREEN, L.power).lerp(HOME, (L.gold || 0) * 0.62).multiplyScalar((1.6 + L.power * 0.8) * (k + (L.beat || 0) * 0.9)); };
  return t;
}

// ---------- the Green Door, at the Tree's foot on the side facing Lumen Row ----------
export function placeDoor(scene, cols, tree) {
  const x0 = T.P.plaza.x, z0 = T.P.plaza.z, base = Math.atan2(T.P.market.x - x0, T.P.market.z - z0), L = [];
  let best = null;
  for (let ai = -8; ai <= 8; ai++) for (let d = 66; d <= 118; d += 4) {
    const a = base + ai * 0.07, x = x0 + Math.sin(a) * d, z = z0 + Math.cos(a) * d;
    let hit = false;
    for (const q of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9], [6, 6], [-6, -6], [6, -6], [-6, 6]]) { for (const c of cols.near(x + q[0], z + q[1], L)) if (c.y1 < 60 && cols.over(c, x + q[0], z + q[1], 3)) { hit = true; break; } if (hit) break; }
    if (hit) continue;
    const score = Math.abs(ai) * 0.15 + Math.abs(d - 84) * 0.03;
    if (!best || score < best.score) best = { x, z, score };
  }
  if (!best) best = { x: x0 + Math.sin(base) * 100, z: z0 + Math.cos(base) * 100 };
  const face = Math.atan2(T.P.market.x - best.x, T.P.market.z - best.z);
  const door = buildPortal(scene, cols, best.x, best.z, -0.25, face, { stone: '#c9ccd8', stone2: '#e2e4ee', bark: '#a4a2b2', barkDark: '#74728a' });
  door.setOpen(true, true);
  return door;
}

// ---------- the canal: stone walls down to the water, a coping along the top, bridges where streets cross ----------
const WALL_D = T.CANAL_W + 2;
export function wallRibbon(pts, inside, yTop, yBot, c1, c2, cop = '#c4c2cc') {
  // pts: [[x, z, nx, nz]] along a shore, n pointing out over the water
  const pos = [], colr = [], idx = [], A = new THREE.Color(c1), B = new THREE.Color(c2), C = new THREE.Color(cop);
  const put = (x, y, z, c) => { pos.push(x, y, z); colr.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az, anx, anz] = pts[i], [bx, bz, bnx, bnz] = pts[i + 1];
    if (Math.hypot(bx - ax, bz - az) > 12) continue;
    // the wall's face (towards the water), then the coping on top (a flat strip with a lip)
    const a = put(ax, yTop, az, A), b = put(bx, yTop, bz, A), c = put(bx, yBot, bz, B), d = put(ax, yBot, az, B);
    idx.push(a, d, b, b, d, c);
    const e = put(ax + anx * 0.35, yTop + 0.16, az + anz * 0.35, C), f = put(bx + bnx * 0.35, yTop + 0.16, bz + bnz * 0.35, C);
    const g = put(ax - anx * 0.9, yTop + 0.16, az - anz * 0.9, C), h = put(bx - bnx * 0.9, yTop + 0.16, bz - bnz * 0.9, C);
    const e2 = put(ax + anx * 0.35, yTop - 0.25, az + anz * 0.35, C), f2 = put(bx + bnx * 0.35, yTop - 0.25, bz + bnz * 0.35, C);
    idx.push(g, e, h, h, e, f, e, e2, f, f, e2, f2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
export function buildCanal(scene, cols) {
  const C = T.CANAL, geos = [];
  for (const side of [-1, 1]) {
    const pts = [];
    for (let s = 0; s <= C.total; s += 2.5) {
      const p = C.at(s), nx = -p.dz * side, nz = p.dx * side, x = p.x + nx * WALL_D, z = p.z + nz * WALL_D;
      const ok = T.bayE(x, z) > 1.01 && Math.hypot(x - T.P.spring.x, z - T.P.spring.z) > T.P.spring.r + 1.5;
      // (a wall point on a tight bend can come too near the other side's middle: left out)
      const n = C.near(x, z);
      if (ok && n && n.d > WALL_D - 1.5) pts.push([x, z, -nx, -nz]); else pts.push([1e9, 1e9, 0, 0]);
    }
    geos.push(wallRibbon(pts, true, 0.02, -3.4, '#8c8a9c', '#4c4a5c'));
  }
  // the spring's round basin
  { const pts = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU, r = T.P.spring.r + 2; pts.push([T.P.spring.x + Math.cos(a) * r, T.P.spring.z + Math.sin(a) * r, -Math.cos(a), -Math.sin(a)]); }
    geos.push(wallRibbon(pts, true, 0.3, -3.4, '#a8a6b8', '#5c5a6c')); }
  // the bay's quay
  { const pts = [], N = 720;
    for (let i = 0; i <= N; i++) {
      const a = i / N * TAU, ca = Math.cos(a), sa = Math.sin(a), e = 2 / T.BAY_P;
      const x = T.P.bay.x + T.P.bay.rx * Math.sign(ca) * Math.pow(Math.abs(ca), e), z = T.P.bay.z + T.P.bay.rz * Math.sign(sa) * Math.pow(Math.abs(sa), e);
      const n = C.near(x, z), cut = n && n.d < WALL_D + 1;
      // the shore's outward normal (from the shape's gradient)
      const gx = (T.bayE(x + 0.5, z) - T.bayE(x - 0.5, z)), gz = (T.bayE(x, z + 0.5) - T.bayE(x, z - 0.5)), gl = Math.hypot(gx, gz) || 1;
      pts.push(cut ? [1e9, 1e9, 0, 0] : [x, z, -gx / gl, -gz / gl]);
    }
    geos.push(wallRibbon(pts, true, 0.02, -6.4, '#8c8a9c', '#3c3a4c')); }
  const walls = new THREE.Mesh(merge(geos), worldMat({ vc: true, wrap: 0.4, corr: 'vert' })); walls.receiveShadow = true; scene.add(walls);
  // bridges where the streets cross the canal
  const bridges = [], decks = [], rails = [], glows = [];
  const inC = (x, z) => { const n = C.near(x, z); return !!n && n.d < WALL_D + 0.3; };
  const ave = (k) => ((k % 3) + 3) % 3 === 0;
  for (const dir of ['x', 'z']) for (let k = -17; k <= 17; k++) {
    const line = (dir === 'x' ? T.GX0 : T.GZ0) + k * T.GRID, hw = (ave(k) ? T.AV : T.ST) + T.WALK;
    if (Math.abs(line) > T.HALF) continue;
    let run = null;
    for (let s = -T.HALF; s <= T.HALF + 1; s += 1) {
      const hit = [-hw, 0, hw].some(o => dir === 'x' ? inC(line + o, s) : inC(s, line + o));
      if (hit && !run) run = [s, s]; else if (hit) run[1] = s;
      else if (run) {
        const [a, b] = run; run = null;
        const L = b - a + 4, mid = (a + b) / 2, x = dir === 'x' ? line : mid, z = dir === 'x' ? mid : line;
        if (L > 70 || T.bayE(x, z) < 1.03 || Math.hypot(x - T.P.spring.x, z - T.P.spring.z) < T.P.spring.r + 6) continue;
        const hx = dir === 'x' ? hw : L / 2, hz = dir === 'x' ? L / 2 : hw;
        cols.box(x, z, hx, hz, 0, -0.7, 0.03, { bridge: true });
        bridges.push({ x, z, hx, hz, dir });
        decks.push(box(hx * 2, 0.7, hz * 2, x, -0.33, z, '#40424e'));
        decks.push(box(dir === 'x' ? hx * 2 - 9 : hx * 2, 0.04, dir === 'x' ? hz * 2 : hz * 2 - 9, x, 0.04, z, '#2a2c34'));
        // railings on both edges, with a strip of light along the top
        for (const sd of [-1, 1]) {
          const rx = dir === 'x' ? x + sd * (hx - 0.25) : x, rz = dir === 'x' ? z : z + sd * (hz - 0.25);
          rails.push(box(dir === 'x' ? 0.18 : L, 1.05, dir === 'x' ? L : 0.18, rx, 0.55, rz, '#6c7080'));
          glows.push(box(dir === 'x' ? 0.1 : L, 0.07, dir === 'x' ? L : 0.1, rx, 1.1, rz, '#ffffff'));
          cols.box(rx, rz, dir === 'x' ? 0.15 : L / 2, dir === 'x' ? L / 2 : 0.15, 0, 0, 1.1, { noCam: true });
        }
      }
    }
  }
  if (decks.length) { const m = new THREE.Mesh(merge([...decks, ...rails]), worldMat({ vc: true, wrap: 0.4, corr: 'vert' })); m.receiveShadow = true; m.castShadow = true; scene.add(m); }
  if (glows.length) scene.add(new THREE.Mesh(merge(glows), nightGlowMat('#5ef0ff', { k: 2.2, day: 0.25 })));
  return { bridges };
}

// ---------- Glimmer Bay: the promenade's lamps, Arcade Pier with its Ferris wheel, the boardwalk out to it ----------
export function buildBay(scene, cols, root) {
  const B = T.P.bay, PI = T.P.pier, R = rng(61);
  // the boardwalk: from the pier straight to the nearest shore
  let best = null;
  for (let i = 0; i < 360; i++) { const a = i / 360 * TAU; for (let d = 0; d < 600; d += 2) { const x = PI.x + Math.cos(a) * d, z = PI.z + Math.sin(a) * d; if (T.bayE(x, z) > 1.0) { if (!best || d < best.d) best = { a, d }; break; } } }
  const ba = best.a, bd = best.d, bx = Math.cos(ba), bz = Math.sin(ba);
  const parts = [], glows = [], deckY = 0.6;
  const deckRot = -ba + Math.PI / 2;
  { // the walk: planks on posts, rails both sides
    const L = bd - PI.r + 4, mx = PI.x + bx * (PI.r + L / 2 - 2), mz = PI.z + bz * (PI.r + L / 2 - 2);
    const g = new THREE.BoxGeometry(8, 0.5, L); g.translate(0, deckY - 0.25, 0); g.rotateY(deckRot); g.translate(mx, 0, mz); parts.push(tint(g, '#7a5e4c'));
    for (const sd of [-1, 1]) { const r = new THREE.BoxGeometry(0.15, 1, L); r.translate(sd * 3.9, deckY + 0.5, 0); r.rotateY(deckRot); r.translate(mx, 0, mz); parts.push(tint(r, '#5c6070'));
      const gl = new THREE.BoxGeometry(0.09, 0.07, L); gl.translate(sd * 3.9, deckY + 1.03, 0); gl.rotateY(deckRot); gl.translate(mx, 0, mz); glows.push(gl); }
    for (let s = 0; s < L; s += 9) { for (const sd of [-1, 1]) { const px = mx + bx * (s - L / 2) + (-bz) * sd * 3.4, pz = mz + bz * (s - L / 2) + bx * sd * 3.4; const p = new THREE.CylinderGeometry(0.3, 0.3, 7, 6); p.translate(px, deckY - 3.6, pz); parts.push(tint(p, '#4e3c32')); } }
    cols.box(mx, mz, 4, L / 2, -deckRot, deckY - 0.6, deckY, { bridge: true });
    for (const sd of [-1, 1]) cols.box(mx + (-bz) * sd * 3.9, mz + bx * sd * 3.9, 0.12, L / 2, -deckRot, deckY, deckY + 1, { noCam: true });
  }
  // the round pier: a deck on many posts, a rail round it, booths of the arcade
  { const d = new THREE.CylinderGeometry(PI.r, PI.r, 0.6, 64); d.translate(PI.x, deckY - 0.3, PI.z); parts.push(tint(d, '#8a6a52'));
    const rim = new THREE.TorusGeometry(PI.r - 0.3, 0.12, 6, 96); rim.rotateX(Math.PI / 2); rim.translate(PI.x, deckY + 1.05, PI.z); glows.push(rim);
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; const p = new THREE.CylinderGeometry(0.4, 0.4, 7, 6); p.translate(PI.x + Math.cos(a) * (PI.r - 2), deckY - 3.6, PI.z + Math.sin(a) * (PI.r - 2)); parts.push(tint(p, '#4e3c32')); }
    cols.cyl(PI.x, PI.z, PI.r, deckY - 0.6, deckY, { shelf: true });
    const BC = ['#ff7ab8', '#5ee0ff', '#ffd25a', '#b48cff', '#7cff9a', '#ff9a5a'];
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU + 0.3; if (Math.abs(((a - ba) % TAU + TAU) % TAU - Math.PI) > Math.PI - 0.5) continue;   // (not on the boardwalk)
      const x = PI.x + Math.cos(a) * (PI.r - 8), z = PI.z + Math.sin(a) * (PI.r - 8), ry = -a - Math.PI / 2, c = BC[i % BC.length];
      const g = new THREE.BoxGeometry(6, 4, 4.5); g.translate(0, deckY + 2, 0); g.rotateY(ry); g.translate(x, 0, z); parts.push(tint(g, c));
      const rf = new THREE.BoxGeometry(7, 0.5, 5.6); rf.translate(0, deckY + 4.2, 0.4); rf.rotateY(ry); rf.translate(x, 0, z); parts.push(tint(rf, '#f4f0f8'));
      const sg = new THREE.BoxGeometry(5, 0.6, 0.12); sg.translate(0, deckY + 3.4, 2.32); sg.rotateY(ry); sg.translate(x, 0, z); glows.push(sg);
      cols.box(x, z, 3, 2.25, -ry, deckY, deckY + 4.5);
    }
  }
  const mesh = new THREE.Mesh(merge(parts), worldMat({ vc: true, wrap: 0.45, corr: 'vert' })); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
  scene.add(new THREE.Mesh(merge(glows), nightGlowMat('#ffc0e8', { k: 2.4, day: 0.3 })));
  // the Ferris wheel, turning slowly, its rim and spokes lit
  const wheel = buildWheel(scene, cols, PI.x + Math.cos(ba + Math.PI) * 10, PI.z + Math.sin(ba + Math.PI) * 10, deckY, ba + Math.PI / 2);
  // lamps along the promenade, just outside the quay
  const spots = [];
  for (let i = 0; i < 260; i++) {
    const a = i / 260 * TAU, ca = Math.cos(a), sa = Math.sin(a), e = 2 / T.BAY_P, k = 1.012;
    const x = B.x + B.rx * k * Math.sign(ca) * Math.pow(Math.abs(ca), e), z = B.z + B.rz * k * Math.sign(sa) * Math.pow(Math.abs(sa), e);
    const n = T.CANAL.near(x, z); if (n && n.d < WALL_D + 4) continue;
    if (Math.hypot(x - (PI.x + bx * bd), z - (PI.z + bz * bd)) < 8) continue;
    const gx = T.bayE(x + 0.5, z) - T.bayE(x - 0.5, z), gz = T.bayE(x, z + 0.5) - T.bayE(x, z - 0.5);
    spots.push([x - gx * 0, z, Math.atan2(-gx, -gz)]);
  }
  lampsAt(root || scene, cols, spots, '#ffd0f0');
  return { wheel, pier: { x: PI.x, z: PI.z, y: deckY, walkA: ba, walkD: bd }, update(t, dt) { wheel.update(dt); } };
}
function buildWheel(scene, cols, x, z, y0, face) {
  const R = 34, NG = 20, hubY = y0 + R + 6, g = new THREE.Group(), parts = [], lit = [];
  // two rims, spokes, the hub
  for (const off of [-2.2, 2.2]) {
    const rim = new THREE.TorusGeometry(R, 0.45, 6, 80); rim.translate(0, 0, off); parts.push(tint(rim, '#e8e4f0'));
    const glow = new THREE.TorusGeometry(R + 0.55, 0.16, 4, 120); glow.translate(0, 0, off); lit.push(glow);
    for (let i = 0; i < NG; i++) { const a = i / NG * TAU; const sp = new THREE.CylinderGeometry(0.16, 0.16, R, 4); sp.translate(0, R / 2, 0); sp.rotateZ(a); sp.translate(0, 0, off); parts.push(tint(sp, '#c8c4d4')); }
  }
  const hub = new THREE.CylinderGeometry(1.6, 1.6, 5.6, 16); hub.rotateX(Math.PI / 2); parts.push(tint(hub, '#a8a4b8'));
  const wheelM = new THREE.Mesh(merge(parts), worldMat({ vc: true, wrap: 0.5 })); g.add(wheelM);
  const litM = new THREE.Mesh(merge(lit), nightGlowMat('#ff7ad8', { k: 2.6, day: 0.35 })); g.add(litM);
  // gondolas hang from the rim and stay upright
  const gond = [], GC = ['#ff7ab8', '#5ee0ff', '#ffd25a', '#b48cff', '#7cff9a', '#ff9a5a'];
  for (let i = 0; i < NG; i++) {
    const c = new THREE.Group(), body = new THREE.Mesh(tint(new THREE.BoxGeometry(3.2, 2.6, 3.2), GC[i % 6]), worldMat({ vc: true, wrap: 0.5 }));
    body.position.y = -2.2; c.add(body);
    const roof = new THREE.Mesh(tint(new THREE.ConeGeometry(2.4, 1.1, 4), '#f4f0f8'), worldMat({ vc: true })); roof.rotation.y = Math.PI / 4; roof.position.y = -0.4; c.add(roof);
    g.add(c); gond.push(c);
  }
  g.position.set(x, hubY, z); g.rotation.y = face; scene.add(g);
  // the legs: an A-frame on each side
  const legs = [];
  for (const off of [-4.2, 4.2]) for (const s of [-1, 1]) {
    const p = new THREE.CylinderGeometry(0.5, 0.8, Math.hypot(R * 0.55, hubY - y0), 8);
    const ang = Math.atan2(R * 0.55, hubY - y0);
    p.translate(0, (hubY - y0) / 2 * 0 + Math.hypot(R * 0.55, hubY - y0) / 2, 0); p.rotateZ(s * ang); p.translate(-s * R * 0.55, 0, off);
    p.rotateY(face); p.translate(x, y0, z); legs.push(tint(p, '#d8d4e4'));
    const lx = x + Math.cos(face) * (-s * R * 0.55) + Math.sin(face) * off, lz = z - Math.sin(face) * (-s * R * 0.55) + Math.cos(face) * off;
    cols.cyl(lx, lz, 0.9, y0, y0 + 4);
  }
  const lm = new THREE.Mesh(merge(legs), worldMat({ vc: true, wrap: 0.5 })); lm.castShadow = true; scene.add(lm);
  let a = 0;
  return {
    group: g,
    update(dt) {
      a += dt * 0.05; wheelM.rotation.z = a; litM.rotation.z = a;
      gond.forEach((c, i) => { const b = a + i / NG * TAU; c.position.set(Math.cos(b) * R, Math.sin(b) * R, 0); c.rotation.z = Math.sin(b * 3 + i) * 0.03; });
    }
  };
}

// ---------- Antler Stadium: a ring of stands, a hover track round a green field, six great horns of light ----------
export function buildStadium(scene, cols) {
  const A = T.P.arena, x = A.x, z = A.z, r = A.r, H = 24, parts = [], lit = [];
  const N = 48, gate = (i) => i % 12 === 0 || i % 12 === 1;
  for (let i = 0; i < N; i++) {
    if (gate(i)) continue;
    const a0 = i / N * TAU, a1 = (i + 1) / N * TAU, am = (a0 + a1) / 2, len = 2 * (r + 7) * Math.sin(Math.PI / N) + 0.3;
    const wx = x + Math.cos(am) * (r + 7), wz = z + Math.sin(am) * (r + 7);
    const g = new THREE.BoxGeometry(len, H, 2.2); g.translate(0, H / 2, 0); g.rotateY(-am + Math.PI / 2); g.translate(wx, 0, wz); parts.push(tint(g, i % 2 ? '#e6e2ee' : '#dcd8e6'));
    cols.box(wx, wz, len / 2, 1.1, am - Math.PI / 2, 0, H);
    // the stands: steps rising towards the wall
    for (let s = 0; s < 6; s++) {
      const rr = r + 0.2 + s * 1.1, sy = 0.9 + s * 1.5, sl = 2 * rr * Math.sin(Math.PI / N) + 0.3;
      const st = new THREE.BoxGeometry(sl, sy, 1.2); st.translate(0, sy / 2, 0); st.rotateY(-am + Math.PI / 2); st.translate(x + Math.cos(am) * rr, 0, z + Math.sin(am) * rr);
      parts.push(tint(st, s % 2 ? '#6a5a9a' : '#7a6aaa'));
      cols.box(x + Math.cos(am) * rr, z + Math.sin(am) * rr, sl / 2, 0.6, am - Math.PI / 2, 0, sy);
    }
    // bands of light round the outside
    for (const by of [6, 18]) { const b = new THREE.BoxGeometry(len, 0.4, 0.2); b.translate(0, by, 1.2); b.rotateY(-am + Math.PI / 2); b.translate(wx, 0, wz); lit.push(b); }
  }
  // the field and the track
  const field = new THREE.CircleGeometry(r - 8, 64); field.rotateX(-Math.PI / 2); field.translate(x, 0.06, z); parts.push(tint(field, '#4fae5a'));
  const track = new THREE.RingGeometry(r - 8, r, 96); track.rotateX(-Math.PI / 2); track.translate(x, 0.07, z); parts.push(tint(track, '#2c2e3c'));
  for (const rr of [r - 8, r - 0.3]) { const e = new THREE.RingGeometry(rr - 0.18, rr + 0.18, 128); e.rotateX(-Math.PI / 2); e.translate(x, 0.09, z); lit.push(e); }
  // the six horns, rising from the rim and curling outwards, with tines
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + 0.52, ca = Math.cos(a), sa = Math.sin(a), pts = [];
    for (let k = 0; k <= 10; k++) { const t = k / 10, d = r + 7 + t * t * 16, y = H + t * 38; pts.push([x + ca * d, y - 1, z + sa * d, 2.2 * (1 - t) + 0.35]); }
    parts.push(tint(tubeGeo(pts, 8), '#f2eee6'));
    for (const t of [0.45, 0.7]) { const k = Math.round(t * 10), p = pts[k], q = [[p[0], p[1], p[2], 0.9], [p[0] - ca * 4 + (-sa) * 3, p[1] + 7, p[2] - sa * 4 + ca * 3, 0.15]]; parts.push(tint(tubeGeo(q, 6), '#f2eee6')); }
    const tip = new THREE.SphereGeometry(1.1, 10, 8); const e = pts[10]; tip.translate(e[0], e[1], e[2]); lit.push(tip);
  }
  const mesh = new THREE.Mesh(merge(parts), worldMat({ vc: true, wrap: 0.45, corr: 'vert' })); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
  const litMat = nightGlowMat('#5ef0ff', { k: 2.4, day: 0.4 }); scene.add(new THREE.Mesh(merge(lit), litMat));
  return { x, z, r, litMat };
}

// ---------- Silverfall Station: a long hall of glass over the maglev's platforms ----------
export function buildStation(scene, cols) {
  const S = T.P.station, x = 1410, z = S.z, L = 170, W = 56, H = 34, parts = [], lit = [], glass = [];
  for (const sd of [-1, 1]) {
    parts.push(box(1.4, H, L, x + sd * W / 2, H / 2, z, '#d8dce8'));
    cols.box(x + sd * W / 2, z, 0.7, L / 2, 0, 0, H);
    for (let k = -8; k <= 8; k++) lit.push(box(0.3, H - 2, 0.3, x + sd * (W / 2 + 0.8), H / 2, z + k * 10, '#ffffff'));
  }
  // the arched roof: glass between white ribs
  const arch = new THREE.CylinderGeometry(W / 2 + 0.5, W / 2 + 0.5, L, 24, 1, true, -Math.PI / 2, Math.PI); arch.rotateZ(Math.PI / 2); arch.rotateY(Math.PI / 2);
  arch.scale(1, 0.42, 1); arch.translate(x, H, z); glass.push(tint(arch, '#9ec6e8'));
  for (let k = -8; k <= 8; k++) { const rib = new THREE.TorusGeometry(W / 2 + 0.7, 0.4, 6, 24, Math.PI); rib.scale(1, 0.42, 1); rib.translate(x, H, z + k * 10); parts.push(tint(rib, '#f0f2f8')); }
  // the platforms up at the trains' level, reached by a grav-lift
  const PY = 21.5;
  for (const sd of [-1, 1]) { parts.push(box(10, 1, L - 8, x + sd * 12, PY - 0.5, z, '#b8bccc')); cols.box(x + sd * 12, z, 5, (L - 8) / 2, 0, PY - 1, PY); lit.push(box(0.2, 0.08, L - 8, x + sd * 7.1, PY + 0.04, z, '#ffffff')); }
  // the hall's floor and a big sign over each end
  parts.push(box(W - 2, 0.12, L, x, 0.06, z, '#c8ccd8'));
  const ends = [];
  for (const sd of [-1, 1]) ends.push({ x, y: H - 6, z: z + sd * (L / 2 + 0.4), sx: 26, sy: 3.4, sz: 0.4, ry: sd > 0 ? 0 : Math.PI, a: { aNeon: [0.3, 0.85, 1.0], aS: [0.77 + sd, 0, 0, 0] } });
  chunked(scene, new THREE.BoxGeometry(1, 1, 1), signMat(), ends, { attrs: { aNeon: 3, aS: 4 } });
  const mesh = new THREE.Mesh(merge(parts), worldMat({ vc: true, wrap: 0.45, corr: 'vert' })); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
  const gm = new THREE.Mesh(merge(glass), worldMat({ vc: true, wrap: 0.5, transparent: true, opacity: 0.55, double: true, rim: 1.4, depthWrite: false })); gm.renderOrder = 4; scene.add(gm);
  scene.add(new THREE.Mesh(merge(lit), nightGlowMat('#dff6ff', { k: 2, day: 0.2 })));
  // (the lift stands between the east platform and the wall, clear of the trains in the middle)
  return { x, z, L, W, PY, lift: { x: x + 19.6, z, r: 2.2, y0: 0, roof: PY, top: PY + 2.6, push: [-1, 0] } };
}

// ---------- the maglev: a loop round the middle of the city on pillars, trains gliding along it ----------
const LOOP = [[-390, -710], [1410, -710], [1410, 790], [510, 790], [510, 190], [-390, 190]];
export const TRACK_Y = 24;
function roundLoop(pts, r) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[(i + pts.length - 1) % pts.length], b = pts[i], c = pts[(i + 1) % pts.length];
    const d1 = Math.hypot(b[0] - a[0], b[1] - a[1]), d2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const u = [(b[0] - a[0]) / d1, (b[1] - a[1]) / d1], v = [(c[0] - b[0]) / d2, (c[1] - b[1]) / d2];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8, p0 = [b[0] - u[0] * r, b[1] - u[1] * r], p2 = [b[0] + v[0] * r, b[1] + v[1] * r];
      out.push([(1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * b[0] + t * t * p2[0], (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * b[1] + t * t * p2[1]]);
    }
  }
  out.push(out[0]);
  return out;
}
export function buildMaglev(scene, cols) {
  const P = roundLoop(LOOP, 60), len = [0];
  for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const total = len[len.length - 1];
  const at = (s) => {
    s = ((s % total) + total) % total; let lo = 0, hi = len.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (len[m] <= s) lo = m; else hi = m; }
    const t = (s - len[lo]) / Math.max(1e-6, len[hi] - len[lo]), p = P[lo], q = P[hi], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1;
    return { x: p[0] + dx * t, z: p[1] + dz * t, dx: dx / l, dz: dz / l };
  };
  // the beam (a ribbon with sides), a strip of light down each side, pillars every 36 m
  const pos = [], idx = [], colr = [], lit = [], pillars = [], Wd = 3.4;
  const C1 = new THREE.Color('#d8dce8'), C2 = new THREE.Color('#9aa0b4');
  const N = Math.ceil(total / 4);
  for (let i = 0; i <= N; i++) {
    const p = at(i / N * total), nx = -p.dz, nz = p.dx;
    for (const [o, y, c] of [[-Wd, TRACK_Y, C1], [Wd, TRACK_Y, C1], [Wd, TRACK_Y - 1.6, C2], [-Wd, TRACK_Y - 1.6, C2]]) { pos.push(p.x + nx * o, y, p.z + nz * o); colr.push(c.r, c.g, c.b); }
    if (i < N) { const a = i * 4, b = a + 4; idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2, a + 3, b + 3, a, a, b + 3, b, a + 2, b + 2, a + 3, a + 3, b + 2, b + 3); }
  }
  const beam = new THREE.BufferGeometry(); beam.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); beam.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); beam.setIndex(idx); beam.computeVertexNormals();
  const bm = new THREE.Mesh(beam, worldMat({ vc: true, wrap: 0.45, double: true })); bm.castShadow = true; bm.receiveShadow = true; scene.add(bm);
  for (const o of [-Wd - 0.05, Wd + 0.05]) {
    const pts = []; for (let i = 0; i <= N; i++) { const p = at(i / N * total); pts.push([p.x - p.dz * o, TRACK_Y - 0.5, p.z + p.dx * o, 0.12]); }
    lit.push(tubeGeo(pts, 4));
  }
  scene.add(new THREE.Mesh(merge(lit), nightGlowMat('#5ef0ff', { k: 2.2, day: 0.3 })));
  const pg = [];
  for (let s = 0; s < total; s += 36) {
    const p = at(s); if (T.bayE(p.x, p.z) < 1.0) { /* (in the bay: taller, down to the bed) */ }
    const gy = T.height(p.x, p.z), h = TRACK_Y - 1.6 - gy;
    const g = new THREE.CylinderGeometry(1.1, 1.4, h, 10); g.translate(p.x, gy + h / 2, p.z); pg.push(tint(g, '#c4c8d6'));
    const cap = new THREE.BoxGeometry(5, 1.2, 3); cap.rotateY(Math.atan2(p.dx, p.dz)); cap.translate(p.x, TRACK_Y - 2.2, p.z); pg.push(tint(cap, '#b4b8c8'));
    cols.cyl(p.x, p.z, 1.3, gy - 4, TRACK_Y - 1.6);
    pillars.push([p.x, p.z]);
  }
  const pm = new THREE.Mesh(merge(pg), worldMat({ vc: true, wrap: 0.45, corr: 'inst' })); pm.castShadow = true; pm.receiveShadow = true; scene.add(pm);
  // three trains of five cars
  const carGeo = (() => {
    const b = new THREE.CapsuleGeometry(1.7, 9, 4, 12); b.rotateX(Math.PI / 2); b.scale(1, 0.85, 1); b.translate(0, 1.6, 0); tint(b, '#f2f4fa');
    const w = new THREE.BoxGeometry(3.5, 0.9, 10.5); w.translate(0, 2.1, 0); tint(w, '#26304a');
    const s = new THREE.BoxGeometry(3.52, 0.18, 11); s.translate(0, 0.9, 0); tint(s, '#3ac8ff');
    return merge([b, w, s]);
  })();
  const nCars = 15, cars = new THREE.InstancedMesh(carGeo, worldMat({ vc: true, wrap: 0.5, rim: 0.8 }), nCars); cars.castShadow = true; cars.frustumCulled = false; scene.add(cars);
  const trains = [0, total / 3, total * 2 / 3].map(s => ({ s, v: 34 }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0), vv = new V3(), one = new V3(1, 1, 1);
  const update = (dt) => {
    let i = 0;
    for (const tr of trains) {
      tr.s = (tr.s + tr.v * dt) % total;
      for (let k = 0; k < 5; k++) { const p = at(tr.s - k * 12.2); q.setFromAxisAngle(up, Math.atan2(p.dx, p.dz)); m4.compose(vv.set(p.x, TRACK_Y + 0.1, p.z), q, one); cars.setMatrixAt(i++, m4); }
    }
    cars.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { at, total, pillars, trains, update, loop: LOOP };
}

// ---------- Kade Labs: a white dome, glass walkways, and the Relay Spire with its crystal ----------
export function buildLabs(scene, cols) {
  const L = T.P.labs, x = L.x, z = L.z, parts = [], lit = [];
  const dome = new THREE.SphereGeometry(40, 48, 20, 0, TAU, 0, Math.PI / 2); dome.translate(x, -2, z); parts.push(tint(dome, '#f4f6fa'));
  // bands of green light round the dome, and its door
  for (const a of [0.25, 0.5]) { const t = new THREE.TorusGeometry(40 * Math.cos(a * Math.PI / 2) + 0.1, 0.3, 6, 96); t.rotateX(Math.PI / 2); t.translate(x, -2 + 40 * Math.sin(a * Math.PI / 2), z); lit.push(t); }
  parts.push(box(10, 9, 8, x, 4.5, z + 38, '#e8ecf4'));
  lit.push(box(7, 0.4, 0.2, x, 8, z + 42.1, '#ffffff'));
  cols.cyl(x, z, 39, -2, 36);
  cols.box(x, z + 38, 5, 4, 0, 0, 9);
  // the Relay Spire beside it: the tallest of the city's relays, a crystal at its top (dark while the Heart is gone)
  const sx = x + 70, sz = z - 20, H = 150;
  const sp = new THREE.CylinderGeometry(1.8, 6, H, 6); sp.translate(sx, H / 2, sz); parts.push(tint(sp, '#e4e8f0'));
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; const f = new THREE.BoxGeometry(0.6, H * 0.9, 1.4); f.translate(0, H * 0.45, 5.2); f.rotateY(a); f.translate(sx, 0, sz); parts.push(tint(f, '#c8ccd8')); }
  for (let k = 1; k < 10; k++) { const r = 6 - k * 0.42; const t = new THREE.TorusGeometry(r + 0.3, 0.18, 4, 24); t.rotateX(Math.PI / 2); t.translate(sx, k * 15, sz); lit.push(t); }
  cols.cyl(sx, sz, 6, 0, H);
  const crystalMat = glowMat('#a24bff', { k: 2.4 });
  const cr = new THREE.Mesh(new THREE.OctahedronGeometry(5, 0), crystalMat); cr.scale.set(1, 1.8, 1); cr.position.set(sx, H + 9, sz); scene.add(cr);
  const mesh = new THREE.Mesh(merge(parts), worldMat({ vc: true, wrap: 0.45, corr: 'vert' })); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
  const litMat = nightGlowMat('#6aff9a', { k: 2.2, day: 0.35 }); scene.add(new THREE.Mesh(merge(lit), litMat));
  return { x, z, spire: { x: sx, z: sz, top: H + 9, crystal: cr, mat: crystalMat }, update(t) { cr.rotation.y = t * 0.4; cr.position.y = H + 9 + Math.sin(t * 0.8) * 0.8; } };
}

// ---------- the stair down to the undercity (sealed for now), and its sign ----------
export function buildSubway(scene, cols) {
  const S = T.P.subway, x = S.x, z = S.z, parts = [], lit = [];
  parts.push(box(12, 1.1, 0.5, x, 0.55, z - 9, '#8a8ea0'), box(0.5, 1.1, 18, x - 6, 0.55, z, '#8a8ea0'), box(0.5, 1.1, 18, x + 6, 0.55, z, '#8a8ea0'));
  parts.push(box(11, 0.2, 17, x, 0.02, z, '#2a2c38'));
  // the gate: bars of violet light across the way down
  for (let k = -4; k <= 4; k++) lit.push(box(0.12, 3.6, 0.12, x + k * 1.2, 1.8, z + 8.6, '#ffffff'));
  parts.push(box(13, 0.6, 1.2, x, 3.9, z + 8.6, '#5a5e70'));
  cols.box(x, z - 9, 6, 0.25, 0, 0, 1.1); cols.box(x - 6, z, 0.25, 9, 0, 0, 1.1); cols.box(x + 6, z, 0.25, 9, 0, 0, 1.1); cols.box(x, z + 8.6, 6.5, 0.6, 0, 0, 4.2);
  scene.add(new THREE.Mesh(merge(parts), worldMat({ vc: true, wrap: 0.45, corr: 'vert' })));
  const gate = glowMat('#a24bff', { k: 1.8 }); scene.add(new THREE.Mesh(merge(lit), gate));
  chunked(scene, new THREE.BoxGeometry(1, 1, 1), signMat(), [{ x, y: 6.2, z: z + 8.6, sx: 10, sy: 1.8, sz: 0.3, ry: 0, a: { aNeon: [0.62, 0.28, 1.0], aS: [0.31, 0, 0.6, 0] } }], { attrs: { aNeon: 3, aS: 4 } });
  return { x, z, gate };
}

// ---------- strings of lanterns across the streets of Lumen Row ----------
export function buildMarketLights(scene) {
  const M = T.P.market, R = rng(808), bulbs = [], wires = [];
  const COLS = ['#ff7ab8', '#ffd25a', '#5ee0ff', '#b48cff', '#7cff9a', '#ff9a5a'];
  for (let k = -18; k <= 18; k++) for (const dir of ['x', 'z']) {
    const line = (dir === 'x' ? T.GX0 : T.GZ0) + k * T.GRID, hw = ((((k % 3) + 3) % 3) === 0 ? T.AV : T.ST) + T.WALK - 0.6;
    for (let s = -T.HALF; s < T.HALF; s += 16) {
      const x = dir === 'x' ? line : s, z = dir === 'x' ? s : line;
      if (Math.hypot(x - M.x, z - M.z) > M.r * 0.92 || !T.cityGround(x, z)) continue;
      const g = T.grid(x, z); if (g.dx < g.wx + 2 && g.dz < g.wz + 2) continue;
      const n = T.CANAL.near(x, z); if (n && n.d < T.CANAL_W + 6) continue;
      // a sagging wire from one side of the street to the other, bulbs along it
      const y = 7 + R() * 2, sag = 1.2 + R(), pts = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12, o = -hw + t * hw * 2, yy = y - Math.sin(t * Math.PI) * sag;
        const px = dir === 'x' ? x + o : x, pz = dir === 'x' ? z : z + o;
        pts.push([px, yy, pz, 0.03]);
        if (i > 0 && i < 12) bulbs.push({ x: px, y: yy - 0.18, z: pz, sx: 0.22, sy: 0.22, sz: 0.22, c: COLS[Math.floor(R() * COLS.length)] });
      }
      wires.push(tubeGeo(pts, 3));
    }
  }
  if (wires.length) scene.add(new THREE.Mesh(merge(wires), worldMat({ color: '#2a2a30' })));
  chunked(scene, new THREE.SphereGeometry(1, 6, 4), nightGlowMat('#ffffff', { k: 2.6, day: 0.35 }), bulbs, { maxD: 900 });
  return { bulbs: bulbs.length };
}
