// The hand-made places of the Sky Isles, Year 0: the young Time Tree on Heartspring's hill (its Heart still
// beating), the Temple of First Light, the five Windharps (silent since the storm came), rope bridges between
// the islands, Aerie (the sky village) with its windmills and kites, the Old Rookery's ruins, Nimbus's Roost
// with the cloud dragons' eggs, the crystal spires of the Hollows, the never-ending storm over Stormcrown,
// the Orchard's beehives, and the creatures of the open sky (cloud rays and flocks of swifts).
import { THREE, worldMat, glowMat, blobGeo, tubeGeo, merge, tint, TAU, clamp, U, GLSL_COMMON } from '../core/engine.js';
import { rng, smooth } from '../core/noise.js';
import { paint, barkTrunk } from './landmarks.js';
import { fitTrunk, fitRoot } from './bark.js';
import { HeartGem } from './heart.js';
import { glowMatOf } from './keeper_stars.js';
import * as T from './sky_terrain.js';

const V3 = THREE.Vector3;
const gyAt = (x, z) => T.height(x, z);
// the lowest ground under a round footprint (so nothing floats)
function footY(x, z, r) { let lo = gyAt(x, z); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; lo = Math.min(lo, gyAt(x + Math.cos(a) * r, z + Math.sin(a) * r)); } return lo; }
function add(scene, g, mat, x, y, z, shadow = true) { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m; }
// shade a blob from its bottom colour to its top colour
function shadeY(g, cy, r, top, bottom) {
  tint(g, '#fff'); const p = g.attributes.position, c = g.attributes.color, A = new THREE.Color(top), B = new THREE.Color(bottom), t = new THREE.Color();
  for (let k = 0; k < p.count; k++) { const kk = clamp((p.getY(k) - (cy - r)) / (2 * r), 0, 1); t.copy(B).lerp(A, Math.pow(kk, 0.75)); c.setXYZ(k, t.r, t.g, t.b); }
  return g;
}
const cyl = (r0, r1, h, seg = 16, open = false) => new THREE.CylinderGeometry(r0, r1, h, seg, 1, open);
const at = (g, x, y, z, ry = 0) => { if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };

// ---------- the young Time Tree ----------
// All the years it took to grow this tall, in a few seconds (game/first_morning.js): the stems wind up out of the ground,
// thin at first; the roots and the branches reach out; and the leaves open, every tuft at its own moment. 0 is nothing yet,
// 1 is the Tree as it is. (Everything is worked out from the full-grown shape, and that is what is left at the end.)
// (its three stems wind round each other, and half-way up they part, like hands round something: that is where the Heart is)
const TURN0 = 0.884, WIND = 2.6, PART = 2.7, part = (t) => PART * Math.exp(-(((t - 0.475) / 0.105) ** 2));
function growing(barkM, veinM, leaves) {
  const TOP = 46, R0 = 3.2, keep = new Map(), o = [0, 0, 0];
  const src = (m) => { let a = keep.get(m); if (!a) { a = m.geometry.attributes.position.array.slice(); keep.set(m, a); } return a; };
  // g: 0 … 1; open: how far the stems have parted
  return (g, open = 1) => {
    const h = smooth(0, 1, g) * 0.6 + g * 0.4, br = h * (0.68 + 0.32 * smooth(0.35, 1, g)), ro = smooth(0.04, 0.8, g), deep = Math.min(1, g * 4), shut = 1 - open;
    const wood = (x, y, z) => {
      if (shut && y > 2 && y < 32 && x * x + z * z < 90) { const t = (y + 3) / 40, p = part(t) * shut; if (p > 0.02 || p < -0.02) { const w = TURN0 + t * WIND, n = Math.round((Math.atan2(z, x) - w) / TAU * 3), b = w + n * TAU / 3; x -= Math.cos(b) * p; z -= Math.sin(b) * p; } }
      const u = clamp(y / TOP, 0, 1), th = clamp(g * 1.35 - u * 0.35, 0, 1), rr = Math.hypot(x, z), k = rr > R0 ? (R0 * th + (rr - R0) * (y > 9 ? br : ro)) / rr : th; o[0] = x * k; o[1] = y > 0 ? y * h : y * deep; o[2] = z * k; };
    for (const m of [barkM, veinM]) { const a = src(m), P = m.geometry.attributes.position, b = P.array; for (let i = 0; i < a.length; i += 3) { wood(a[i], a[i + 1], a[i + 2]); b[i] = o[0]; b[i + 1] = o[1]; b[i + 2] = o[2]; } P.needsUpdate = true; m.visible = g > 0.001; }
    leaves.forEach(([m, L], gold) => {
      const a = src(m), P = m.geometry.attributes.position, b = P.array; let i = 0;
      L.forEach(([n, ax, ay, az], q) => {
        wood(ax, ay, az); const X = o[0], Y = o[1], Z = o[2], late = ((q * 0.618) % 1) * 0.24 + gold * 0.24, e = clamp((g - 0.02 - late) / 0.3, 0, 1), over = 1 + 2.4 * Math.pow(e - 1, 3) + 1.4 * Math.pow(e - 1, 2), s = over * (0.07 + 0.93 * h) * (1 + 0.07 * Math.sin(g * 44 + q * 2.4) * Math.min(1, (1 - g) * 3));
        for (let k = 0; k < n; k++, i += 3) { b[i] = X + (a[i] - ax) * s; b[i + 1] = Y + (a[i + 1] - ay) * s; b[i + 2] = Z + (a[i + 2] - az) * s; }
      });
      P.needsUpdate = true; m.visible = g > 0.02;
    });
    if (g >= 1 && open >= 1) { for (const [m, a] of keep) { m.geometry.attributes.position.array.set(a); m.geometry.attributes.position.needsUpdate = true; m.visible = true; } keep.clear(); }
    return h;
  };
}
export function buildYoungTree(scene, cols, x, z) {
  const gy = gyAt(x, z) - 1.2, R = rng(1), bark = [], leaf = [], gold = [], crown = [], tufts = [[], []];
  const A = '#c9ae8a', B = '#8e7058';
  // three young stems twisting round each other into one trunk
  const stems = [];
  for (let s = 0; s < 3; s++) {
    const a0 = TURN0 + s / 3 * TAU, tp = [];
    for (let i = 0; i <= 26; i++) { const t = i / 26, a = a0 + t * WIND, off = 2.8 * (1 - t) + 0.75 + part(t); tp.push([Math.cos(a) * off, -3 + t * 40, Math.sin(a) * off, 2.5 * (1 - t * 0.68) * (1 + 0.7 * Math.pow(1 - t, 5))]); }
    bark.push(paint(barkTrunk(tp, 30, 7, 0.24, 0.16, true), A, B, 0.22, s + 1)); stems.push(tp);
  }
  const stemG = bark.slice(), rootG = [], rough = cols.cyl(x, z, 5.4, gy - 4, gy + 40);      // (a rough shape for now, see walls() below)
  // roots spreading over the hilltop
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU + R() * 0.4, L = 13 + R() * 12, pts = [];
    for (let k = 0; k <= 6; k++) { const t = k / 6, d = 3 + t * L, px = Math.cos(a + t * 0.3) * d, pz = Math.sin(a + t * 0.3) * d; pts.push([px, gyAt(x + px, z + pz) - gy - 0.6 + 2.4 * Math.pow(1 - t, 2), pz, 1.9 * (1 - t) + 0.35]); }
    const g = tubeGeo(pts, 8); bark.push(paint(g, A, B, 0.3, i + 5)); rootG.push([g, pts]);
  }
  // branches up and out, each ending in a cloud of young leaves
  const tips = [];
  for (let b = 0; b < 8; b++) {
    const a = b / 8 * TAU + R() * 0.4, y0 = 22 + R() * 14, L = 12 + R() * 9, rise = 0.5 + 0.3 * R();
    const pts = [[Math.cos(a) * 1.2, y0, Math.sin(a) * 1.2, 1.35]];
    for (let k = 1; k <= 4; k++) { const t = k / 4; pts.push([Math.cos(a + t * 0.25) * L * t, y0 + L * rise * Math.sqrt(t), Math.sin(a + t * 0.25) * L * t, 1.35 * (1 - t) + 0.25]); }
    bark.push(paint(tubeGeo(pts, 7), A, B, 0.3, b + 20)); tips.push(pts[4]);
  }
  tips.push([0, 44, 0]);
  let q = 0;
  for (const t of tips) for (let n = 0; n < 3; n++, q++) {
    const big = t[1] > 43, r = (big ? 9.5 : 6.2) + R() * 3.5, lx = t[0] + (R() - 0.5) * 7, ly = t[1] + 2.5 + R() * 3.5, lz = t[2] + (R() - 0.5) * 7;
    const isGold = R() < 0.28, g = blobGeo(r, 40 + q, 1, 0.34, 0.78, 1.5); g.translate(lx, ly, lz);
    shadeY(g, ly, r, isGold ? '#fff4b0' : '#e4f79a', isGold ? '#e09a30' : '#5aa848');
    (isGold ? gold : leaf).push(g); crown.push([x + lx, z + lz, r, isGold ? 1 : 0]); tufts[isGold ? 1 : 0].push([g.index ? g.index.count : g.attributes.position.count, lx, ly, lz]);
  }
  const barkM = add(scene, merge(bark), worldMat({ vc: true, wrap: 0.5, corr: 'vert', leaf: true }), x, gy, z);
  const leafM = add(scene, merge(leaf), worldMat({ vc: true, wrap: 0.6, leaf: true, see: true, wind: 0.7, windH: 55, corr: 'vert' }), x, gy, z);
  const goldM = add(scene, merge(gold), worldMat({ vc: true, wrap: 0.6, leaf: true, see: true, wind: 0.7, windH: 55, emissive: '#ffd070', ei: 0.4, eshade: true }), x, gy, z);
  // veins of golden light winding up the stems: the Tree's light, still bright in the first days
  const veinMat = glowMat('#ffd76a', { k: 1.5 }), vg = [];
  for (const tp of stems) for (let v = 0; v < 2; v++) {
    const pts = [], a0 = v * Math.PI;
    for (let k = 0; k <= 32; k++) { const t = k / 32, f = t * 25, i = Math.min(25, Math.floor(f)), u = f - i, P = tp[i], Q = tp[i + 1], cx = P[0] + (Q[0] - P[0]) * u, cy = P[1] + (Q[1] - P[1]) * u, cz = P[2] + (Q[2] - P[2]) * u, rr = (P[3] + (Q[3] - P[3]) * u) * 1.04 + 0.08, a = a0 + t * 5; pts.push([cx + Math.cos(a) * rr, cy, cz + Math.sin(a) * rr, 0.16]); }
    vg.push(tubeGeo(pts, 4));
  }
  const veinM = add(scene, merge(vg), veinMat, x, gy, z, false);
  // the Heart: still beating in Year 0, between the three stems
  const gem = new HeartGem(), heart = gem.root; heart.position.set(x, gy + 16, z); scene.add(heart);
  const halo = new THREE.Sprite(glowMatOf(0.95, 1.05, 0.42)); halo.position.copy(heart.position); halo.scale.setScalar(15); scene.add(halo); let t0 = 0;
  // walls that fit the bark (when the whole world has its place)
  const walls = (cols, ground) => { rough.off = true; let n = fitTrunk(cols, stemG, [x, gy, z], () => [0, 0], { from: -2.9, low: 9, top: 36.5, thin: 1.4, thick: 4 }); for (const [g, pts] of rootG) n += fitRoot(cols, g, pts, [x, gy, z], ground, { seg: 8 }); return n; };
  return {
    walls, x, z, gy, crown, gem, heart, halo, veinMat, leafM, goldM, barkM, veinM, top: gy + 52, calm: false, asleep: false,
    parts: [barkM, leafM, goldM, veinM, heart, halo],
    grow: growing(barkM, veinM, [[leafM, tufts[0]], [goldM, tufts[1]]]),
    update(t) {
      if (this.asleep) return;      // (a film has it)
      // it beats slowly, and flickers now and then as if something were pulling at it from far away in time (until that is over)
      const beat = Math.pow(0.5 + 0.5 * Math.sin(t * 1.6), 6), flick = !this.calm && Math.sin(t * 13.7) * Math.sin(t * 3.1) > 0.82 ? 0.45 : 1;
      gem.update(clamp(t - t0, 0, 0.1)); t0 = t; heart.scale.setScalar((1 + beat * 0.14) * (0.85 + 0.15 * flick)); halo.scale.setScalar(14 + beat * 7); halo.material.opacity = (0.55 + beat * 0.45) * flick;
      veinMat.color.set('#ffd76a').multiplyScalar((1.1 + beat * 0.8) * (0.7 + 0.3 * flick));
    }
  };
}

// ---------- the Temple of First Light ----------
export function buildTemple(scene, cols, x, z) {
  const gy = gyAt(x, z) - 0.05, R = rng(3), stone = [], gold = [], glow = [];
  const W = '#f3ecdc', W2 = '#d9cfbb', BL = '#8fc0e6', GD = '#ffcf5a';
  // three round steps up to the floor
  const tiers = [[16.5, 1.3], [14.6, 1.0], [12.8, 0.8]]; let y = 0;
  for (const [r, h] of tiers) { stone.push(at(paint(cyl(r, r + 0.4, h + 3, 48), W, W2, 0.4, r), 0, y + h / 2 - 1.5, 0)); y += h; cols.cyl(x, z, r, gy - 3, gy + y, { shelf: true }); }
  const floor = y;
  // twelve columns, gold capitals, a ring of stone over them, a golden dome
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, cx = Math.cos(a) * 11, cz = Math.sin(a) * 11;
    stone.push(at(cyl(1.0, 1.15, 0.7, 14), cx, floor + 0.35, cz));
    const sh = paint(cyl(0.7, 0.78, 9, 14), W, W2, 1.2, i); stone.push(at(sh, cx, floor + 0.7 + 4.5, cz));
    gold.push(at(cyl(1.15, 0.8, 0.8, 14), cx, floor + 9.9, cz));
    cols.cyl(x + cx, z + cz, 0.85, gy, gy + floor + 10.3);
  }
  const ring = new THREE.LatheGeometry([[10.0, 0], [12.4, 0], [12.6, 0.6], [12.1, 1.4], [10.0, 1.4]].map(([r, h]) => new THREE.Vector2(r, h)), 48);
  stone.push(at(paint(ring, W, BL, 0.5, 4), 0, floor + 10.3, 0));
  const dome = new THREE.SphereGeometry(11.2, 40, 16, 0, TAU, 0, Math.PI / 2); dome.scale(1, 0.78, 1);
  gold.push(at(dome, 0, floor + 11.6, 0));
  gold.push(at(cyl(0.5, 1.4, 3.2, 12), 0, floor + 21.6, 0));
  // (one can stand on its stone edge and walk up over it; the camera has a stack of rings instead)
  cols.cyl(x, z, 12.3, gy + floor + 10.3, gy + floor + 11.7, { shelf: true }); cols.cyl(x, z, 11.1, gy + floor + 10.3, gy + floor + 11.6, { noCam: true, sx: 0, sz: 0, dome: [11.2, 0.78] });
  for (const r of [10, 8.5, 7, 5, 3]) cols.cyl(x, z, r - 0.6, gy + floor + 10.3, gy + floor + 11.6 + 0.78 * Math.sqrt(11.2 * 11.2 - r * r), { noStand: true });
  cols.cyl(x, z, 1.4, gy + floor + 19.9, gy + floor + 23.2, { noStand: true });
  // the First Light: a crystal floating over the altar, and another over the dome
  stone.push(at(paint(cyl(1.8, 2.2, 2.2, 20), W, BL, 1, 2), 0, floor + 1.1, 0)); cols.cyl(x, z, 2.1, gy, gy + floor + 2.2);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), glowMat('#fff5d6', { k: 3.2 })); crystal.scale.set(1, 1.7, 1); crystal.position.set(x, gy + floor + 5.4, z); scene.add(crystal);
  const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), glowMat('#ffe9a0', { k: 3 })); spark.scale.set(1, 1.6, 1); spark.position.set(x, gy + floor + 25, z); scene.add(spark);
  // lanterns floating in a ring around it
  const lanterns = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), glowMat(i % 2 ? '#ffd27a' : '#9fe8ff', { k: 2.4 })); m.position.set(x + Math.cos(a) * 19, gy + floor + 6, z + Math.sin(a) * 19); scene.add(m); lanterns.push({ m, a, y: m.position.y }); }
  add(scene, merge(stone), worldMat({ vc: true, wrap: 0.35, rim: 0.4 }), x, gy, z);
  add(scene, merge(gold.map(g => tint(g, GD))), worldMat({ vc: true, wrap: 0.4, rim: 1.1, emissive: '#ffb030', ei: 0.28 }), x, gy, z);
  void glow;
  return { x, z, gy, floor: gy + floor, crystal, spark, update(t) {
    crystal.rotation.y = t * 0.6; crystal.position.y = gy + floor + 5.4 + Math.sin(t * 1.3) * 0.4; spark.rotation.y = -t * 0.8;
    for (const L of lanterns) { L.m.position.y = L.y + Math.sin(t * 0.9 + L.a * 3) * 0.6; }
  } };
}

// ---------- the Keepers' Stair, up the side of the temple's rock ----------
// (where it runs, and the cut in the rock for it: sky_terrain.js KEEPERS)
export function buildStair(scene, cols) {
  const K = T.KEEPERS, W = K.W, stone = [], gold = [], blue = [], R = rng(8), C1 = '#f3ecdc', C2 = '#cfc4ac', [B, D] = K.discs, X0 = K.x, Z0 = K.z;
  // a point s metres up and d metres to the side (on the way round the rock: outwards)
  const P = (s, d) => { const [x, z, y, tx, tz] = T.stairAt(s); return [x + tz * d, y, z - tx * d]; };
  const steps = (s0, s1, w) => {
    const a = T.stairAt(s0)[2], b = T.stairAt(s1 - 0.001)[2], n = Math.max(1, Math.round(Math.abs(b - a) / 0.26)), ds = (s1 - s0) / n;
    for (let i = 0; i < n; i++) { const [x, z, y, tx, tz] = T.stairAt(s0 + (i + 0.5) * ds), g = new THREE.BoxGeometry(w * 2, 0.8, ds * 1.32); stone.push(at(paint(g, C1, C2, 0.25, i * 1.7), x, y - 0.36, z, Math.atan2(tx, tz))); }
  };
  // what one stands on: sloping boxes, one after the other
  const walk = (s0, s1, w) => {
    const n = Math.max(1, Math.round((s1 - s0) / 3));
    for (let i = 0; i < n; i++) { const a = P(s0 + (s1 - s0) * i / n, 0), b = P(s0 + (s1 - s0) * (i + 1) / n, 0), dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), k = (b[1] - a[1]) / L; cols.box((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, w, L / 2 + 0.12, Math.atan2(-dx, dz), Math.min(a[1], b[1]) - 1.5, (a[1] + b[1]) / 2, { shelf: true, sx: k * dx / L, sz: k * dz / L }); }
  };
  // a wall along it, between d0 and d1 metres to the side, from lo to hi metres over the steps
  const wall = (s0, s1, d0, d1, lo, hi) => {
    const n = Math.max(2, Math.round((s1 - s0) / 1.3)), pos = [], idx = []; let q = null;
    for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, a = P(s, d0), b = P(s, d1); pos.push(a[0], a[1] + lo, a[2], a[0], a[1] + hi, a[2], b[0], b[1] + hi, b[2], b[0], b[1] + lo, b[2]); if (i) { const o = (i - 1) * 4; for (let k = 0; k < 4; k++) { const u = o + k, v = o + (k + 1) % 4; idx.push(u, u + 4, v, v, u + 4, v + 4); } } }
    idx.push(0, 1, 2, 0, 2, 3); const e = n * 4; idx.push(e, e + 2, e + 1, e, e + 3, e + 2);
    stone.push(solid(pos, idx));
    for (let i = 0; i < n; i += 2) { const j = Math.min(n, i + 2), a = P(s0 + (s1 - s0) * i / n, (d0 + d1) / 2), b = P(s0 + (s1 - s0) * j / n, (d0 + d1) / 2), dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1, k = (b[1] - a[1]) / L; q = cols.box((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, Math.abs(d1 - d0) / 2, L / 2 + 0.05, Math.atan2(-dx, dz), Math.min(a[1], b[1]) + lo, (a[1] + b[1]) / 2 + hi, { noCam: true, sx: k * dx / L, sz: k * dz / L }); }
    return q;
  };
  // a round wall about a landing, from angle b0 to b1
  const round = ([x, z, y], r0, r1, b0, b1, lo, hi) => {
    const n = Math.max(3, Math.round(Math.abs(b1 - b0) * r0 / 0.8)), pos = [], idx = [];
    for (let i = 0; i <= n; i++) { const a = b0 + (b1 - b0) * i / n, c = Math.cos(a), s = Math.sin(a); pos.push(x + c * r0, y + lo, z + s * r0, x + c * r0, y + hi, z + s * r0, x + c * r1, y + hi, z + s * r1, x + c * r1, y + lo, z + s * r1); if (i) { const o = (i - 1) * 4; for (let k = 0; k < 4; k++) { const u = o + k, v = o + (k + 1) % 4; idx.push(u, u + 4, v, v, u + 4, v + 4); } } }
    idx.push(0, 1, 2, 0, 2, 3); const e = n * 4; idx.push(e, e + 2, e + 1, e, e + 3, e + 2); stone.push(solid(pos, idx));
    for (let i = 0; i < n; i++) { const a = b0 + (b1 - b0) * (i + 0.5) / n, m = (r0 + r1) / 2; cols.box(x + Math.cos(a) * m, z + Math.sin(a) * m, Math.abs(r1 - r0) / 2, m * Math.abs(b1 - b0) / n / 2 + 0.05, a, y + lo, y + hi, { noCam: true }); }
  };
  // (whichever way its corners were listed, the faces look outwards)
  function solid(pos, idx) {
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); let v = 0;
    for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], ox = pos[0], oy = pos[1], oz = pos[2], ax = pos[a] - ox, ay = pos[a + 1] - oy, az = pos[a + 2] - oz, bx = pos[b] - ox, by = pos[b + 1] - oy, bz = pos[b + 2] - oz, cx = pos[c] - ox, cy = pos[c + 1] - oy, cz = pos[c + 2] - oz; v += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx); }
    if (v < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); }
    g = g.toNonIndexed(); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return paint(g, C1, C2, 0.3, 2);
  }
  // a post with a ball of light on it
  let nb = 0; const light = (x, y, z, h = 0.9) => { stone.push(at(paint(cyl(0.2, 0.27, h, 10), C1, C2, 0.5, nb), x, y + h / 2, z)); (nb++ % 2 ? blue : gold).push(at(new THREE.SphereGeometry(0.3, 12, 9), x, y + h + 0.24, z)); };
  // the first flight, straight up the slope to the turn
  const s1 = K.pts[1][3]; steps(0, s1, W); walk(0, s1 + 0.2, W); wall(0, s1 + 0.5, W, W + 0.45, -2.2, 0.6); wall(0, s1 + 0.5, -W, -W - 0.45, -2.2, 0.6);
  for (const d of [-1, 1]) { const p = P(0, d * (W + 0.25)); light(p[0], p[1] + 0.5, p[2], 1.3); }
  // the turn, and the long way round the rock
  for (const [x, z, y, r] of [B, D]) { stone.push(at(paint(cyl(r, r + 0.15, 0.7, 36), C1, C2, 0.3, r), x, y - 0.33, z)); cols.cyl(x, z, r, y - 1.5, y + 0.03, { shelf: true }); }
  const A = Math.atan2(B[1] - Z0, B[0] - X0); round(B, 2.75, 3.5, A - 0.9, A - Math.PI - 0.62, -1, 1.1);
  steps(K.from, K.to, W); walk(K.from - 0.1, K.to, W);
  // (the last metre before the landing is level)
  { const e = K.total - 3.2, [x, z, y, tx, tz] = T.stairAt((K.to + e) / 2); stone.push(at(paint(new THREE.BoxGeometry(W * 2, 0.7, (e - K.to) * 1.3), C1, C2, 0.25, 3), x, y - 0.33, z, Math.atan2(tx, tz))); walk(K.to, e, W); }
  wall(K.turn + 1.9, K.total - 1.9, -W, -W - 1.35, -1.2, 0.65); wall(K.turn + 2.2, K.total - 2.1, W, W + 0.45, -8, 0.7);
  { const p = P(K.turn + 2.2, W + 0.22); light(p[0], p[1] + 0.6, p[2], 1.1); }
  for (let s = K.from + 7; s < K.to - 3; s += 7.2) { const p = P(s, W + 0.22); light(p[0], p[1] + 0.6, p[2]); }
  // the landing at the top, and the last steps up to the temple's floor between two of its columns
  round(D, 3.5, 3.95, K.end - 1.05, K.end + 1.5, -5, 0.7); for (const b of [-1.05, 0.2, 1.5]) light(D[0] + Math.cos(K.end + b) * 3.72, D[2] + 0.6, D[1] + Math.sin(K.end + b) * 3.72);
  const ca = Math.cos(K.end), sa = Math.sin(K.end), r0 = 19.3, r1 = 12.85, hi = 3.1, n = 12, w = 2.1;
  for (let i = 0; i < n; i++) { const r = r0 + (r1 - r0) * (i + 0.5) / n, g = new THREE.BoxGeometry(w * 2, 1.2, (r0 - r1) / n * 1.3); stone.push(at(paint(g, C1, C2, 0.25, i * 1.3), X0 + ca * r, D[2] + hi * (i + 0.5) / n - 0.54, Z0 + sa * r, Math.atan2(ca, sa))); }
  { const r = (r0 + r1) / 2, k = hi / (r0 - r1); cols.box(X0 + ca * r, Z0 + sa * r, w, (r0 - r1) / 2 + 0.05, Math.atan2(-ca, sa), D[2] - 1, D[2] + hi / 2, { shelf: true, sx: -k * ca, sz: -k * sa }); }
  for (const d of [-1, 1]) {
    const o = d * (w + 0.25), pos = [], q = (r, u, y) => [X0 + ca * r - sa * u, y, Z0 + sa * r + ca * u];
    for (const [r, y] of [[r0 + 0.2, D[2]], [r1 + 0.4, D[2] + hi]]) for (const [u, v] of [[o - 0.22, -1.5], [o - 0.22, 0.5], [o + 0.22, 0.5], [o + 0.22, -1.5]]) pos.push(...q(r, u, y + v));
    stone.push(solid(pos, [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 3, 6, 7, 3, 7, 0, 0, 7, 4, 0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]));
    const r = (r0 + r1) / 2 + 0.3, k = hi / (r0 - r1), m = q(r, o, 0); cols.box(m[0], m[2], 0.22, (r0 - r1) / 2 - 0.1, Math.atan2(-ca, sa), D[2] - 1.5, D[2] + hi / 2 + 0.4, { noCam: true, sx: -k * ca, sz: -k * sa });
    const f = q(r0 + 0.2, o, D[2]); light(f[0], f[1] + 0.3, f[2], 1.2);
  }
  add(scene, merge(stone), worldMat({ vc: true, wrap: 0.35, rim: 0.4 }), 0, 0, 0);
  for (const [L, c] of [[gold, '#ffd27a'], [blue, '#9fe8ff']]) { const m = new THREE.Mesh(merge(L), glowMat(c, { k: 2.2 })); scene.add(m); }
}

// ---------- a Windharp (silent until an Aria Crystal is set in its socket) ----------
export function buildWindharp(scene, cols, x, z, face) {
  const gy = footY(x, z, 3.6), R = rng(Math.round(x * 3 + z)), stone = [], wood = [];
  stone.push(at(paint(cyl(3.6, 4.0, 1.4, 28), '#e8e0cc', '#bfb39a', 0.6, 1), 0, 0.2, 0));
  cols.cyl(x, z, 3.8, gy - 2, gy + 0.9, { shelf: true });
  // two arms curving up in the shape of a lyre, joined by a bar with spirals at both ends
  const H = 11.5, arms = [];
  for (const sd of [-1, 1]) {
    const pts = [];
    for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push([sd * (1.6 + Math.sin(t * Math.PI) * 1.7 - t * 0.3), 0.9 + t * H, Math.sin(t * Math.PI * 2) * 0.25, 0.42 - t * 0.16]); }
    wood.push(tubeGeo(pts, 8)); arms.push(pts);
    cols.cyl(x + Math.cos(face) * sd * 2.2, z - Math.sin(face) * sd * 2.2, 0.6, gy, gy + H);
    const sp = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * TAU * 1.4, r = 0.9 * (1 - k / 18); sp.push([sd * (1.3 + 0.9 + Math.cos(a) * r), H + 1.1 + Math.sin(a) * r, 0, 0.16]); }
    wood.push(tubeGeo(sp, 5));
  }
  wood.push(tubeGeo([[-1.6, H + 0.9, 0, 0.3], [0, H + 1.5, 0, 0.32], [1.6, H + 0.9, 0, 0.3]], 8));
  wood.push(tubeGeo([[-1.9, 1.6, 0, 0.22], [1.9, 1.6, 0, 0.22]], 6));
  // the strings
  const sg = [];
  for (let i = 0; i < 7; i++) { const u = (i - 3) / 3.6, top = H + 1.25 - Math.abs(u) * 0.5; sg.push(tubeGeo([[u * 1.75, 1.6, 0, 0.035], [u * 1.6, top, 0, 0.035]], 3)); }
  const strMat = glowMat('#a8b4cc', { k: 0.6 });
  // the socket for the crystal, at the foot of the strings
  const sock = new THREE.TorusGeometry(0.7, 0.16, 8, 20); sock.rotateX(Math.PI / 2);
  const group = new THREE.Group(); group.position.set(x, gy, z); group.rotation.y = face; scene.add(group);
  const m1 = new THREE.Mesh(merge(stone), worldMat({ vc: true, wrap: 0.35 })); m1.castShadow = m1.receiveShadow = true; group.add(m1);
  const m2 = new THREE.Mesh(merge(wood.map(g => paint(g, '#f2e6c8', '#d8b878', 2, R()))), worldMat({ vc: true, wrap: 0.4, rim: 0.6 })); m2.castShadow = true; group.add(m2);
  const m3 = new THREE.Mesh(merge(sg), strMat); group.add(m3);
  const sockM = new THREE.Mesh(sock, glowMat('#6f7f99', { k: 0.8 })); sockM.position.set(0, 1.25, 0); group.add(sockM);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), glowMat('#8ff6ff', { k: 3 })); crystal.scale.set(1, 1.8, 1); crystal.position.set(0, 2.1, 0); crystal.visible = false; group.add(crystal);
  return { x, z, gy, group, strMat, sockM, crystal, singing: 0,
    set(on) { this.singing = on ? 1 : 0; crystal.visible = !!on; sockM.material.color.set(on ? '#8ff6ff' : '#6f7f99').multiplyScalar(on ? 2.4 : 0.8); },
    update(t) { if (this.singing) { crystal.rotation.y = t * 1.5; strMat.color.set('#bff8ff').multiplyScalar(1.4 + Math.sin(t * 6) * 0.4); } } };
}

// ---------- rope bridges between the islands ----------
export function buildBridges(scene, cols) {
  const planks = [], ropes = [], posts = [], R = rng(9), out = [];
  for (const [ax, az, bx, bz, ia, ib] of T.BRIDGES) {
    const ya = gyAt(ax, az), yb = gyAt(bx, bz), L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, px = -dz, pz = dx;
    // level over the grass at both ends, and hanging a little in between (a steep one hangs less)
    const E0 = Math.min(4.2, L * 0.2), sag = Math.max(0.3, L * 0.045 - Math.abs(yb - ya) * 0.05), rot = Math.atan2(dx, dz);
    const yAt = (t) => { const k = Math.max(0, Math.min(1, (t * L - E0) / (L - 2 * E0))); return ya + 0.03 + (yb - ya) * k - sag * 4 * k * (1 - k); };
    const n = Math.round(L / 0.82);
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = ax + dx * L * t, z = az + dz * L * t, y = yAt(t);
      const g = new THREE.BoxGeometry(2.7 + (R() - 0.5) * 0.3, 0.14, 0.62); g.rotateY(rot + (R() - 0.5) * 0.06); g.translate(x, y - 0.07, z);
      planks.push(tint(g, new THREE.Color('#a87a52').multiplyScalar(0.8 + R() * 0.35)));
    }
    // walkable pieces (the deck: each slopes the way the bridge does, so that nobody has to jump up it like a stair), with
    // low rope sides you can still jump over
    const seg = Math.max(4, 2 + Math.round((L - 2 * E0) / 2.4)), tAt = i => (i <= 0 ? 0 : i >= seg ? 1 : (E0 + (L - 2 * E0) * (i - 1) / (seg - 2)) / L);
    for (let i = 0; i < seg; i++) {
      const t0 = tAt(i), t1 = tAt(i + 1), tm = (t0 + t1) / 2, hl = (t1 - t0) * L / 2 + 0.05, x = ax + dx * L * tm, z = az + dz * L * tm, h0 = yAt(t0), h1 = yAt(t1), y = (h0 + h1) / 2, k = (h1 - h0) / ((t1 - t0) * L);
      cols.box(x, z, 1.4, hl, -rot, Math.min(h0, h1) - 0.6, y, { bridge: true, sx: k * dx, sz: k * dz });
      for (const sd of [-1, 1]) cols.box(x + px * sd * 1.55, z + pz * sd * 1.55, 0.12, hl, -rot, Math.min(h0, h1) - 0.4, Math.max(h0, h1) + 1.15, { noStand: true, noCam: true });
    }
    // the rope rails, hanging ropes down to the planks, and a pair of posts at each end
    for (const sd of [-1, 1]) {
      const rail = []; for (let i = 0; i <= 24; i++) { const t = i / 24; rail.push([ax + dx * L * t + px * sd * 1.5, yAt(t) + 1.15 + sag * 0.15 * 4 * t * (1 - t), az + dz * L * t + pz * sd * 1.5, 0.07]); }
      ropes.push(tubeGeo(rail, 4));
      for (let i = 1; i < 12; i++) { const t = i / 12, x = ax + dx * L * t + px * sd * 1.5, z = az + dz * L * t + pz * sd * 1.5, y = yAt(t); ropes.push(tubeGeo([[x, y, z, 0.04], [x, y + 1.15, z, 0.04]], 3)); }
      for (const [ex, ez, ey, e] of [[ax, az, ya, -1], [bx, bz, yb, 1]]) {
        const x = ex + px * sd * 1.55 + dx * e * 0.3, z = ez + pz * sd * 1.55 + dz * e * 0.3;
        posts.push(at(cyl(0.22, 0.3, 2.6, 8), x, ey + 0.6, z)); cols.cyl(x, z, 0.32, ey - 2, ey + 1.9);
      }
    }
    out.push({ ax, az, bx, bz, ya, yb, ia, ib, L });
  }
  // the bridge that broke: a stub at each end to jump off from, and the rest of it hanging down on what is left of the ropes
  for (const [x0, z0, x1, z1] of T.BROKEN) for (const [ax, az, bx, bz, hang] of [[x0, z0, x1, z1, 10], [x1, z1, x0, z0, 25]]) {
    const ya = gyAt(ax, az), L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, px = -dz, pz = dx, rot = Math.atan2(dx, dz), S0 = 5.2, bend = 1.3, quarter = bend * Math.PI / 2;
    // s metres along it -> [how far out, how far down, how steep]
    const at2 = s => { if (s < S0) return [s, s * 0.05, 0.05]; const u = s - S0, a = Math.min(u / bend, Math.PI / 2 - 0.06); return [S0 + bend * Math.sin(a), S0 * 0.05 + bend * (1 - Math.cos(a)) + Math.max(0, u - quarter), a]; };
    for (let s = 0; s < S0 + hang; s += 0.82) {
      const gone = s > S0 + 1 && R() < 0.3; if (gone) continue; const [o, d, a] = at2(s), loose = s > S0 ? (R() - 0.5) * 0.5 : 0;
      const g = new THREE.BoxGeometry(2.7 + (R() - 0.5) * 0.3, 0.14, 0.62); g.rotateZ(loose * 0.6); g.rotateX(a + (s > S0 ? (R() - 0.5) * 0.7 : 0)); g.rotateY(rot + (R() - 0.5) * 0.06); g.translate(ax + dx * o, ya - d - 0.07, az + dz * o);
      planks.push(tint(g, new THREE.Color('#98704c').multiplyScalar(0.75 + R() * 0.35)));
    }
    cols.box(ax + dx * S0 / 2, az + dz * S0 / 2, 1.4, S0 / 2 + 0.2, -rot, ya - 0.9, ya - S0 * 0.025, { bridge: true });
    for (const sd of [-1, 1]) {
      const end = S0 + hang * (sd > 0 ? 1 : 0.72) + 1.2, line = []; for (let s = 0; s <= end; s += 0.7) { const [o, d] = at2(s), w = 1.32 + Math.sin(s * 0.9 + sd) * 0.05; line.push([ax + dx * o + px * sd * w, ya - d + 0.02, az + dz * o + pz * sd * w, 0.06]); } ropes.push(tubeGeo(line, 4));
      // the rail, cut through: from the post out over the edge and down
      const cut = 5 + R() * 5, rail = []; for (let i = 0; i <= 12; i++) { const s = i / 12 * cut, u = Math.max(0, s - 1.2); rail.push([ax + dx * Math.min(s, 2.2 + u * 0.35) + px * sd * (1.5 + u * 0.02), ya + 1.15 - u * u * 0.16, az + dz * Math.min(s, 2.2 + u * 0.35) + pz * sd * (1.5 + u * 0.02), 0.07]); } ropes.push(tubeGeo(rail, 4));
      const x = ax + px * sd * 1.55 - dx * 0.3, z = az + pz * sd * 1.55 - dz * 0.3, g = cyl(0.22, 0.3, 2.6, 8); g.rotateZ(sd * 0.06 + (R() - 0.5) * 0.1); posts.push(at(g, x, ya + 0.6, z)); cols.cyl(x, z, 0.32, ya - 2, ya + 1.9);
    }
    // an arrow on a crooked post: up!
    if (hang < 20) {
      const s = new THREE.Shape([[-0.17, -0.55], [0.17, -0.55], [0.17, 0.12], [0.42, 0.12], [0, 0.62], [-0.42, 0.12], [-0.17, 0.12]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false }); g.rotateZ(-0.13); g.translate(0, 2.05, 0.09); g.rotateY(rot + Math.PI);
      const x = ax + px * 3.4 - dx * 1.5, z = az + pz * 3.4 - dz * 1.5, y = gyAt(x, z), q = g.index ? g.toNonIndexed() : g; q.translate(x, y, z); planks.push(tint(q, '#ffd98a')); const k = cyl(0.09, 0.12, 2.9, 7); k.rotateZ(0.05); posts.push(at(k, x, y + 1.1, z)); cols.cyl(x, z, 0.2, y - 1, y + 2.4);
    }
  }
  add(scene, merge(planks), worldMat({ vc: true, wrap: 0.4 }), 0, 0, 0);
  add(scene, merge(ropes.map(g => tint(g, '#d9c08e'))), worldMat({ vc: true, wrap: 0.5 }), 0, 0, 0, false);
  add(scene, merge(posts.map(g => tint(g, '#7a5638'))), worldMat({ vc: true, wrap: 0.4 }), 0, 0, 0);
  return out;
}

// ---------- Aerie, the village above the clouds ----------
const ROOFS = ['#3fb6c8', '#e2703e', '#5a8fe0', '#f0b13c', '#46b885', '#d65d82'];
export function buildAerie(scene, cols, fx) {
  const I = T.BYID.aerie, cx = I.x, cz = I.z, R = rng(21), wall = [], roof = [], wood = [], cloth = [], glass = [], stoneP = [];
  const houses = [], lamps = [], mills = [], stalls = [], millSpots = [];
  let dock = null;
  const plazaY = gyAt(cx, cz);
  // the plaza: round paving and a wind-bell arch in the middle
  stoneP.push(at(paint(cyl(19, 19.5, 0.6, 48), '#e6dcc6', '#c8b896', 0.3, 3), 0, -0.2, 0));
  for (const sd of [-1, 1]) { stoneP.push(at(paint(cyl(0.6, 0.7, 7.5, 10), '#efe6d2', '#cfc2a6', 1, sd), sd * 2.4, 3.75, 0)); cols.cyl(cx + sd * 2.4, cz, 0.7, plazaY, plazaY + 7.6); }
  stoneP.push(tubeGeo([[-2.4, 7.4, 0, 0.45], [0, 8.6, 0, 0.5], [2.4, 7.4, 0, 0.45]], 8));
  const bell = new THREE.Group(); bell.position.set(cx, plazaY + 7.2, cz); scene.add(bell);
  { const b = new THREE.LatheGeometry([[0.05, 0], [0.5, -0.1], [0.75, -0.9], [0.95, -1.4], [0.05, -1.4]].map(([r, h]) => new THREE.Vector2(r, h)), 20); tint(b, '#ffcf5a'); const m = new THREE.Mesh(b, worldMat({ vc: true, rim: 1, emissive: '#ffb030', ei: 0.2 })); m.castShadow = true; bell.add(m); }
  // houses on rings around the plaza: round walls, tall pointed roofs, round windows, a door facing the plaza
  const spots = [];
  for (let i = 0; i < 9; i++) spots.push([30 + (i % 2) * 6, i / 9 * TAU + 0.3]);
  for (let i = 0; i < 12; i++) spots.push([62 + (i % 3) * 7, i / 12 * TAU + 0.05]);
  for (let i = 0; i < 6; i++) spots.push([98 + (i % 2) * 8, i / 6 * TAU + 0.6]);
  for (const [d, a] of spots) {
    const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, h = T.islandAt(x, z); if (!h || h.u > 0.82) continue;
    const r = 3.2 + R() * 1.8, H = 4.5 + R() * 3, gy = footY(x, z, r) - 0.3, ry = Math.atan2(cx - x, cz - z);
    const lx = x - cx, lz = z - cz;
    wall.push(at(paint(cyl(r, r + 0.15, H + 1, 20), '#fbf4e6', '#e9dcc2', 0.8, i2(x)), lx, gy - plazaY + H / 2 - 0.5, lz));
    // a band of timber round the middle and the top
    wood.push(at(cyl(r + 0.12, r + 0.12, 0.35, 20, true), lx, gy - plazaY + H * 0.55, lz));
    wood.push(at(cyl(r + 0.16, r + 0.16, 0.4, 20, true), lx, gy - plazaY + H - 0.2, lz));
    const rh = r * (1.5 + R() * 0.6), rf = new THREE.ConeGeometry(r + 1.1, rh, 20, 1); at(rf, lx, gy - plazaY + H + rh / 2 - 0.3, lz);
    roof.push(tint(rf, ROOFS[houses.length % ROOFS.length]));
    // door and windows (facing the plaza)
    const fx_ = Math.sin(ry), fz_ = Math.cos(ry);
    const door = new THREE.BoxGeometry(1.3, 2.2, 0.3); door.rotateY(ry); door.translate(lx + fx_ * (r - 0.05), gy - plazaY + 1.1, lz + fz_ * (r - 0.05)); wood.push(door);
    for (const wa of [-0.9, 0.9]) {
      const wy = gy - plazaY + H * 0.72, wx = lx + Math.sin(ry + wa) * (r + 0.02), wz = lz + Math.cos(ry + wa) * (r + 0.02);
      const g = new THREE.CircleGeometry(0.42, 14); g.rotateY(ry + wa); g.translate(wx, wy, wz); glass.push(g);
    }
    // a little flag on the roof's point
    cloth.push(tint(at(new THREE.ConeGeometry(0.35, 1.4, 3), lx + 0.4, gy - plazaY + H + rh + 0.2, lz).rotateZ(0), ROOFS[(houses.length + 2) % ROOFS.length]));
    cols.cyl(x, z, r + 0.2, gy - 1, gy + H + rh * 0.4);
    houses.push({ id: 'aerie' + houses.length, x, z, ry, kind: 'round', door: { x: x + fx_ * (r + 0.6), z: z + fz_ * (r + 0.6) } });
  }
  // two windmills on the outer ring
  for (const a of [1.2, 4.1]) {
    const d = 112, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, h = T.islandAt(x, z); if (!h) continue;
    const gy = footY(x, z, 3.5) - 0.3, lx = x - cx, lz = z - cz, H = 13;
    wall.push(at(paint(cyl(2.4, 3.4, H, 16), '#f6eedc', '#e0d0b0', 0.6, a), lx, gy - plazaY + H / 2, lz));
    const rf = new THREE.ConeGeometry(2.9, 3.6, 16); at(rf, lx, gy - plazaY + H + 1.6, lz); roof.push(tint(rf, '#c8603a'));
    cols.cyl(x, z, 3.3, gy - 1, gy + H);
    { const ry = Math.atan2(cx - x, cz - z); millSpots.push({ x: x + Math.sin(ry) * 4.8, z: z + Math.cos(ry) * 4.8, ry }); }
    const hub = new THREE.Group(); hub.position.set(x - cx, gy - plazaY + H - 1.2, z - cz); const face = Math.atan2(-(x - cx), -(z - cz)); hub.rotation.y = face;
    const sails = new THREE.Group(); sails.position.z = 3.2; hub.add(sails);
    const sg = [];
    for (let s = 0; s < 4; s++) { const g = new THREE.BoxGeometry(0.25, 7.5, 0.1); g.translate(0, 4, 0); const c = new THREE.BoxGeometry(1.6, 6, 0.05); c.translate(0.95, 4.6, 0); const p = merge([tint(g, '#7a5638'), tint(c, s % 2 ? '#fff6e8' : '#ffd9a8')]); p.rotateZ(s / 4 * TAU); sg.push(p); }
    const sm = new THREE.Mesh(merge(sg), worldMat({ vc: true, wrap: 0.6, double: true })); sm.castShadow = true; sails.add(sm);
    mills.push({ hub, sails, sp: 0.5 + R() * 0.3 });
  }
  // market stalls with striped awnings, crates and baskets of sky-apples
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * TAU + 0.75, d = 15.5, lx = Math.cos(a) * d, lz = Math.sin(a) * d, ry = Math.atan2(-lx, -lz);
    const tb = new THREE.BoxGeometry(3.2, 1, 1.4); tb.rotateY(ry); tb.translate(lx, 0.5, lz); wood.push(tb);
    for (const sx of [-1.5, 1.5]) for (const sz of [-0.6, 0.6]) { const p = cyl(0.07, 0.07, 2.6, 6); p.translate(sx, 1.3, sz); p.rotateY(ry); p.translate(lx, 0, lz); wood.push(p); }
    for (let s = 0; s < 5; s++) { const g = new THREE.BoxGeometry(0.72, 0.08, 1.9); g.rotateX(-0.25); g.translate(-1.44 + s * 0.72, 2.65, 0); g.rotateY(ry); g.translate(lx, 0, lz); cloth.push(tint(g, s % 2 ? '#fff4e0' : ROOFS[i])); }
    for (let k = 0; k < 4; k++) { const g = new THREE.SphereGeometry(0.16, 6, 5); g.translate(-1 + k * 0.6, 1.12, 0.1); g.rotateY(ry); g.translate(lx, 0, lz); cloth.push(tint(g, k % 2 ? '#ff5a4a' : '#ffd24a')); }
    cols.box(cx + lx, cz + lz, 1.7, 0.8, -ry, plazaY - 1, plazaY + 1.05);
    // (the seller stands behind the counter, a customer in front of it)
    stalls.push({ x: cx + Math.cos(a) * 17.3, z: cz + Math.sin(a) * 17.3, ry, front: { x: cx + Math.cos(a) * 13.4, z: cz + Math.sin(a) * 13.4, ry: ry + Math.PI } });
  }
  // lantern posts along the rings, and strings of pennants across the plaza
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU, d = i % 2 ? 46 : 22, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!T.islandAt(x, z)) continue;
    const gy = gyAt(x, z), lx = x - cx, lz = z - cz;
    wood.push(at(cyl(0.09, 0.12, 3.2, 6), lx, gy - plazaY + 1.6, lz));
    const g = new THREE.SphereGeometry(0.3, 10, 8); g.translate(lx, gy - plazaY + 3.35, lz); glass.push(g);
    lamps.push([x, gy + 3.35, z]); cols.cyl(x, z, 0.18, gy, gy + 3.3);
  }
  for (let s = 0; s < 6; s++) {
    const a0 = s / 6 * TAU, a1 = a0 + Math.PI * 0.9, A = [Math.cos(a0) * 19, 6.5, Math.sin(a0) * 19], B = [Math.cos(a1) * 19, 6.5, Math.sin(a1) * 19];
    for (let k = 0; k <= 18; k++) {
      const t = k / 18, x = A[0] + (B[0] - A[0]) * t, z = A[2] + (B[2] - A[2]) * t, y = 6.5 + (A[1] - 6.5) - Math.sin(t * Math.PI) * 2.2;
      if (k < 18) { const g = new THREE.ConeGeometry(0.28, 0.75, 3); g.rotateX(Math.PI); g.rotateY(Math.atan2(B[0] - A[0], B[2] - A[2]) + Math.PI / 2); g.translate(x, y - 0.4, z); cloth.push(tint(g, ROOFS[(k + s) % ROOFS.length])); }
    }
    const pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push([A[0] + (B[0] - A[0]) * t, 6.5 - Math.sin(t * Math.PI) * 2.2, A[2] + (B[2] - A[2]) * t, 0.03]); }
    wood.push(tubeGeo(pts, 3));
  }
  // the kite dock: a wooden deck out over the edge towards Heartspring, with kites flying from it
  const kites = [];
  { const a = Math.atan2(0 - cz, 0 - cx), rim = T.rimAt(I, a), x0 = cx + Math.cos(a) * (rim - 6), z0 = cz + Math.sin(a) * (rim - 6), gy = gyAt(x0, z0) + 0.1, ry = Math.atan2(Math.cos(a), Math.sin(a));
    const deck = new THREE.BoxGeometry(5, 0.35, 16); deck.translate(0, 0, 6); deck.rotateY(ry); deck.translate(x0 - cx, gy - plazaY, z0 - cz); wood.push(deck);
    for (let k = 0; k < 6; k++) { const p = cyl(0.18, 0.18, 6, 6); p.translate(k % 2 ? 2.2 : -2.2, -2.8, Math.floor(k / 2) * 6); p.rotateY(ry); p.translate(x0 - cx, gy - plazaY, z0 - cz); wood.push(p); }
    cols.box(x0 + Math.cos(a) * 6, z0 + Math.sin(a) * 6, 2.5, 8, -ry, gy - 1, gy + 0.17, { bridge: true });
    dock = { x: x0, z: z0, a, gy, ry, tip: { x: x0 + Math.cos(a) * 11, z: z0 + Math.sin(a) * 11, ry } };
    for (let k = 0; k < 3; k++) {
      const kite = new THREE.Group(); scene.add(kite);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.9, 0, -0.7, 0, 0, 0, -1.1, 0, 0, 0.9, 0, 0, -1.1, 0, 0.7, 0, 0], 3)); g.computeVertexNormals();
      const km = new THREE.Mesh(tint(g, ROOFS[k * 2]), worldMat({ vc: true, double: true, wrap: 0.6 })); km.scale.setScalar(1.6); kite.add(km);
      kites.push({ g: kite, x: x0 + Math.cos(a) * 14, y: gy, z: z0 + Math.sin(a) * 14, a, k });
    }
  }
  const root = new THREE.Group(); root.position.set(cx, plazaY, cz); scene.add(root);
  const mk = (g, m, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; root.add(o); return o; };
  mk(merge(wall), worldMat({ vc: true, wrap: 0.45, rim: 0.3 }));
  mk(merge(roof), worldMat({ vc: true, wrap: 0.5 }));
  mk(merge(wood.map(g => g.attributes.color ? g : tint(g, '#8a6040'))), worldMat({ vc: true, wrap: 0.4, see: true }));
  mk(merge(cloth), worldMat({ vc: true, wrap: 0.6, double: true, wind: 0.15, windH: 8, see: true }), false);
  mk(merge(stoneP.map(g => g.attributes.color ? g : tint(g, '#efe6d2'))), worldMat({ vc: true, wrap: 0.35 }));
  mk(merge(glass.map(g => glowAttr(tint(g, '#ffd98a'), 0.45))), worldMat({ vc: true, glow: true, wrap: 0.5 }), false);
  for (const M of mills) root.add(M.hub);
  // chimney smoke and fireflies by the lanterns at night
  if (fx) for (let i = 0; i < houses.length; i += 3) { const h = houses[i]; fx.emitter({ kind: 'smoke', x: h.x, y: gyAt(h.x, h.z) + 9, z: h.z, rate: 0.8, r: 0.2, speed: 0.5, up: 2, out: 0.25, range: 220, era: 'sky' }); }
  return { x: cx, z: cz, gy: plazaY, houses, lamps, bell, stalls, dock, millSpots, update(t) {
    for (const M of mills) M.sails.rotation.z = t * M.sp;
    bell.rotation.z = Math.sin(t * 1.1) * 0.08;
    for (const K of kites) { const s = t * 0.5 + K.k * 2.1; K.g.position.set(K.x + Math.cos(K.a) * (10 + K.k * 6) + Math.sin(s) * 3, K.y + 14 + K.k * 5 + Math.sin(s * 1.7) * 2, K.z + Math.sin(K.a) * (10 + K.k * 6) + Math.cos(s * 0.8) * 3); K.g.rotation.set(Math.sin(s * 2) * 0.3, K.a + Math.PI / 2, Math.sin(s * 1.3) * 0.4); }
  } };
}
function i2(x) { return Math.abs(Math.round(x * 7)) % 97; }
function glowAttr(g, v) { g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1)); return g; }

// ---------- the Old Rookery: ruins older than time, with great old nests on the towers ----------
export function buildRookery(scene, cols) {
  const I = T.BYID.rookery, cx = I.x, cz = I.z, R = rng(31), stone = [], nest = [];
  const gy0 = gyAt(cx, cz);
  const towers = [[0, 0, 5.5, 26], [24, -14, 4, 17], [-20, 12, 4.5, 21], [8, 26, 3.5, 12]];
  for (const [dx, dz, r, H] of towers) {
    const gy = footY(cx + dx, cz + dz, r) - 0.5, ly = gy - gy0, ring = [];
    // a round tower of big blocks with a broken top
    for (let k = 0; k < Math.floor(H / 1.6); k++) for (let s = 0; s < 14; s++) {
      const a = s / 14 * TAU + (k % 2) * 0.22, top = H - (0.5 + 0.5 * Math.sin(a * 3 + dx)) * 6;
      if (k * 1.6 > top) continue;
      const g = new THREE.BoxGeometry(r * 0.5, 1.5, 1.1); g.rotateY(-a + Math.PI / 2); g.translate(dx + Math.cos(a) * r, ly + 0.8 + k * 1.6, dz + Math.sin(a) * r);
      ring.push(paint(g, '#d8ccb4', '#a89a84', 0.9, k + s));
    }
    stone.push(...ring); cols.cyl(cx + dx, cz + dz, r + 0.5, gy - 2, gy + H - 6);
    // a great old nest of twigs on top of the tallest
    if (H > 20) for (let n = 0; n < 40; n++) { const a = n / 40 * TAU * 3, rr = r + 0.8 + Math.sin(n) * 0.6; nest.push(tubeGeo([[dx + Math.cos(a) * rr, ly + H - 5.5 + (n % 5) * 0.25, dz + Math.sin(a) * rr, 0.2], [dx + Math.cos(a + 1.2) * rr, ly + H - 5.2 + (n % 3) * 0.3, dz + Math.sin(a + 1.2) * rr, 0.16]], 4)); }
  }
  // arches and fallen columns between them
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU + 0.5, d = 14, ax = Math.cos(a) * d, az = Math.sin(a) * d, gy = gyAt(cx + ax, cz + az) - gy0;
    for (const sd of [-1, 1]) { const px = ax + Math.cos(a + Math.PI / 2) * sd * 3, pz = az + Math.sin(a + Math.PI / 2) * sd * 3; stone.push(at(paint(cyl(0.7, 0.8, 7, 10), '#e0d4bc', '#b0a28a', 1, i), px, gy + 3.5, pz)); cols.cyl(cx + px, cz + pz, 0.8, gy0 + gy - 1, gy0 + gy + 7); }
    const arc = []; for (let k = 0; k <= 10; k++) { const t = k / 10, ang = Math.PI * t; arc.push([ax + Math.cos(a + Math.PI / 2) * Math.cos(ang) * 3, gy + 7 + Math.sin(ang) * 2.4, az + Math.sin(a + Math.PI / 2) * Math.cos(ang) * 3, 0.55]); }
    stone.push(paint(tubeGeo(arc, 8), '#e0d4bc', '#b0a28a', 1, i + 3));
  }
  for (let i = 0; i < 6; i++) { const a = R() * TAU, d = 8 + R() * 30, x = Math.cos(a) * d, z = Math.sin(a) * d, gy = gyAt(cx + x, cz + z) - gy0; const g = cyl(0.7, 0.7, 3 + R() * 3, 10); g.rotateZ(Math.PI / 2); g.rotateY(R() * TAU); g.translate(x, gy + 0.5, z); stone.push(paint(g, '#d8ccb4', '#a89a84', 1, i)); }
  add(scene, merge(stone), worldMat({ vc: true, wrap: 0.35, corr: 'vert' }), cx, gy0, cz);
  add(scene, merge(nest.map(g => tint(g, '#8a6a48'))), worldMat({ vc: true, wrap: 0.5, corr: 'vert' }), cx, gy0, cz);
  return { x: cx, z: cz, gy: gy0 };
}

// ---------- the crystal spires of the Hollows, and the mouth of the caves ----------
export function buildHollows(scene, cols) {
  const I = T.BYID.hollows, cx = I.x, cz = I.z, R = rng(51), cr = [], rock = [], list = [];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU + R() * 0.5, d = 25 + R() * 70, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!T.islandAt(x, z)) continue;
    const gy = footY(x, z, 2) - 1, H = 9 + R() * 20, w = 1.3 + R() * 1.6, col = ['#7ff3ff', '#b58cff', '#9fe8ff'][i % 3];
    const g = merge([at(cyl(w * 0.8, w, H, 6, true), 0, H / 2, 0), at(new THREE.ConeGeometry(w * 0.8, w * 3, 6, 1, true), 0, H + w * 1.5, 0)]);
    g.rotateZ((R() - 0.5) * 0.3); g.rotateX((R() - 0.5) * 0.3); g.computeVertexNormals(); g.translate(x, gy, z); cr.push(tint(g, col));
    cols.cyl(x, z, w + 0.3, gy, gy + H); list.push([x, z, H, col]);
  }
  // the caves' mouth: an arch of boulders on the island's north side (the way in opens later)
  { const a = -1.9, d = 70, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, gy = gyAt(x, z), ry = Math.atan2(cx - x, cz - z);
    for (let k = 0; k <= 9; k++) { const t = k / 9, ang = Math.PI * t, lx = Math.cos(ang) * 6, ly = Math.sin(ang) * 7; const g = blobGeo(2.2 + R() * 0.8, k + 3, 1, 0.4, 0.8, 1.3, true); g.translate(lx, ly, 0); g.rotateY(ry); g.translate(x, gy, z); rock.push(paint(g, '#8a82a0', '#5e5872', 0.6, k)); if (k === 0 || k === 9) cols.cyl(x + Math.cos(ry) * (k ? -6 : 6), z - Math.sin(ry) * (k ? -6 : 6), 2.2, gy - 1, gy + 4); }
    const dark = new THREE.CircleGeometry(5.5, 24, 0, Math.PI); dark.rotateY(ry); dark.translate(x, gy, z); tint(dark, '#05030a');
    rock.push(dark); list.cave = [x, z, gy];
  }
  add(scene, merge(cr), worldMat({ vc: true, wrap: 0.6, rim: 1.6, emissive: '#6ad8ff', ei: 0.55 }), 0, 0, 0);
  add(scene, merge(rock), worldMat({ vc: true, wrap: 0.35, double: true }), 0, 0, 0);
  return { x: cx, z: cz, spires: list };
}

// ---------- Stormcrown: a storm that never ends (until the windharps sing again) ----------
const STORM_VS = `varying vec2 vUv; varying vec3 vWP; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const STORM_FS = `uniform float uK; uniform float uFlash; varying vec2 vUv; varying vec3 vWP;
${GLSL_COMMON}
void main(){
  vec2 q = vUv - .5; float r = length(q) * 2., a = atan(q.y, q.x);
  if (r > 1.) discard;
  float sw = a * 2. + r * 6. - uTime * 0.35;
  float n = tt_noise(vec2(cos(sw), sin(sw)) * 2.5 + r * 3.) * 0.6 + tt_noise(q * 9. + uTime * 0.05) * 0.4;
  vec3 c = mix(vec3(0.16, 0.1, 0.3), vec3(0.42, 0.3, 0.62), n) + vec3(0.8, 0.7, 1.) * uFlash * (1. - r);
  float alpha = smoothstep(1., 0.55, r) * (0.55 + 0.45 * n) * uK;
  gl_FragColor = vec4(tt_fog(c, vWP), alpha);
}`;
export function buildStorm(scene, cloudGeo, cloudMat) {
  const I = T.BYID.storm, cx = I.x, cz = I.z, R = rng(61);
  const u = { uK: { value: 1 }, uFlash: { value: 0 } };
  // a slow whirl of dark cloud over the island, and a ring of heavy storm clouds round it
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(520, 520).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ vertexShader: STORM_VS, fragmentShader: STORM_FS, uniforms: Object.assign({}, U, u), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  disc.position.set(cx, I.y + 150, cz); disc.renderOrder = 3; scene.add(disc);
  const ring = new THREE.InstancedMesh(cloudGeo, cloudMat, 26); ring.frustumCulled = false; scene.add(ring);
  const puffs = []; for (let i = 0; i < 26; i++) puffs.push({ a: i / 26 * TAU + R() * 0.2, r: 150 + R() * 80, y: I.y + 105 + R() * 70, s: 60 + R() * 50 });
  // lightning: a jagged bolt shown for a blink now and then
  const boltMat = glowMat('#e9dcff', { k: 4, add: true, opacity: 1, double: true });
  const bolt = new THREE.Mesh(new THREE.BufferGeometry(), boltMat); bolt.visible = false; bolt.frustumCulled = false; scene.add(bolt);
  // rocks torn off the island, circling it
  const rocks = new THREE.InstancedMesh(blobGeo(1, 7, 1, 0.45, 0.7, 1.4, true), worldMat({ vc: false, color: '#7d6f8c', wrap: 0.3 }), 40); rocks.castShadow = true; scene.add(rocks);
  const debris = []; for (let i = 0; i < 40; i++) debris.push({ a: R() * TAU, r: 175 + R() * 60, y: I.y - 20 + R() * 70, s: 2 + R() * 6, sp: 0.02 + R() * 0.03, spin: R() * TAU });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new V3(), sv = new V3(), e = new THREE.Euler();
  let flashT = 0, next = 2;
  return { x: cx, z: cz, disc, u, calm: 0, update(t, dt, cam, fx) {
    const k = 1 - this.calm; u.uK.value = k; disc.visible = ring.visible = k > 0.02;
    for (let i = 0; i < puffs.length; i++) { const P = puffs[i], a = P.a + t * 0.012; q.setFromAxisAngle(v.set(0, 1, 0), a * 2); m4.compose(v.set(cx + Math.cos(a) * P.r, P.y, cz + Math.sin(a) * P.r), q, sv.set(P.s, P.s * 0.7, P.s)); ring.setMatrixAt(i, m4); }
    ring.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < debris.length; i++) { const D = debris[i], a = D.a + t * D.sp * (0.3 + k * 0.7); e.set(t * 0.2 + D.spin, D.spin, t * 0.13); q.setFromEuler(e); m4.compose(v.set(cx + Math.cos(a) * D.r, D.y + Math.sin(t * 0.3 + D.spin) * 3, cz + Math.sin(a) * D.r), q, sv.set(D.s, D.s * 0.8, D.s)); rocks.setMatrixAt(i, m4); }
    rocks.instanceMatrix.needsUpdate = true;
    // lightning, more often the closer you are
    next -= dt; flashT = Math.max(0, flashT - dt);
    if (k > 0.3 && next <= 0) {
      next = 1.5 + Math.random() * 5;
      flashT = 0.18;
      const a = Math.random() * TAU, r = Math.random() * 120, x0 = cx + Math.cos(a) * r, z0 = cz + Math.sin(a) * r, y0 = I.y + 150, y1 = gyAt(x0, z0) > -100 ? gyAt(x0, z0) : I.y - 60;
      const pos = []; let px = x0, pz = z0, py = y0;
      while (py > y1) {
        const ny = Math.max(y1, py - 8 - Math.random() * 10), nx = px + (Math.random() - 0.5) * 10, nz = pz + (Math.random() - 0.5) * 10, w = 0.9;
        // two crossed ribbons, so it reads from every side
        pos.push(px - w, py, pz, px + w, py, pz, nx + w, ny, nz, px - w, py, pz, nx + w, ny, nz, nx - w, ny, nz);
        pos.push(px, py, pz - w, px, py, pz + w, nx, ny, nz + w, px, py, pz - w, nx, ny, nz + w, nx, ny, nz - w);
        px = nx; py = ny; pz = nz;
      }
      bolt.geometry.dispose(); bolt.geometry = new THREE.BufferGeometry(); bolt.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      this.lastBolt = { x: x0, z: z0 };
    }
    bolt.visible = flashT > 0;
    u.uFlash.value = flashT > 0 ? 1 : 0;
    this.flash = flashT;
  } };
}

// ---------- the Orchard's beehives and the farmer's round house ----------
export function buildOrchard(scene, cols, fx) {
  const I = T.BYID.orchard, cx = I.x, cz = I.z, R = rng(71), parts = [];
  const [fx0, fz0] = T.FLATS.orchard, gy0 = gyAt(fx0, fz0);
  // the farmhouse
  parts.push(at(paint(cyl(4.2, 4.4, 5, 20), '#fbf2de', '#e6d6b6', 0.7, 2), fx0 - cx, gy0 - gy0 + 2.5, fz0 - cz));
  parts.push(at(tint(new THREE.ConeGeometry(5.4, 6, 20), '#e8a63a'), fx0 - cx, 5 + 2.8, fz0 - cz));
  cols.cyl(fx0, fz0, 4.4, gy0 - 1, gy0 + 6.5);
  // beehives on little stands, and bees around them
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU, x = fx0 + 13 + Math.cos(a) * 5, z = fz0 - 6 + Math.sin(a) * 5, gy = gyAt(x, z);
    const hv = new THREE.SphereGeometry(0.75, 12, 10); const p = hv.attributes.position; for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) * 1.15);
    parts.push(at(tint(hv, '#f2c04a'), x - cx, gy - gy0 + 1.6, z - cz));
    for (let b = 0; b < 3; b++) parts.push(at(tint(new THREE.TorusGeometry(0.7 - b * 0.12, 0.05, 6, 16).rotateX(Math.PI / 2), '#c8922a'), x - cx, gy - gy0 + 1.3 + b * 0.35, z - cz));
    parts.push(at(tint(cyl(0.6, 0.6, 0.9, 8), '#8a6040'), x - cx, gy - gy0 + 0.45, z - cz));
    cols.cyl(x, z, 0.8, gy, gy + 2.4);
    if (fx) fx.emitter({ kind: 'firefly', x, y: gy + 2, z, rate: 1.4, r: 1.2, speed: 0.8, up: 0.2, out: 0.8, range: 80, era: 'sky', o: { col: [3, 2.4, 0.6], scale: 0.5, life: 1.6 } });
  }
  add(scene, merge(parts), worldMat({ vc: true, wrap: 0.45 }), cx, gy0, cz);
  return { x: fx0, z: fz0 };
}

// ---------- the creatures of the open sky ----------
// cloud rays: huge, gentle and slow, gliding in wide circles between the islands
export function buildCloudRays(scene) {
  const rays = [], R = rng(81);
  const body = (() => {
    const pos = [], col = [];
    const P = (x, y, z, c) => { pos.push(x, y, z); col.push(...c); };
    const top = [0.86, 0.93, 1], belly = [0.98, 0.9, 0.8], tip = [0.5, 0.72, 0.95];
    // a flat diamond with a long tail: wings are separate meshes so they can flap
    const tri = (a, b, c, ca, cb, cc) => { P(...a, ca); P(...b, cb); P(...c, cc); };
    tri([0, 0.6, 5], [-2.4, 0.2, 0], [2.4, 0.2, 0], top, top, top);
    tri([-2.4, 0.2, 0], [0, 0.4, -6], [2.4, 0.2, 0], top, top, top);
    tri([0, -0.4, 5], [2.4, 0, 0], [-2.4, 0, 0], belly, belly, belly);
    tri([-2.4, 0, 0], [2.4, 0, 0], [0, -0.2, -6], belly, belly, belly);
    tri([0, 0.2, -6], [-0.25, 0.1, -16], [0.25, 0.1, -16], tip, tip, tip);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  })();
  const wing = (() => {
    const g = new THREE.BufferGeometry(), c1 = [0.82, 0.9, 1], c2 = [0.45, 0.68, 0.98];
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 4, 0, 0, -4.5, 13, 0, -2.5, 0, 0, 4, 13, 0, -2.5, 9, 0, 1.5], 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute([...c1, ...c1, ...c2, ...c1, ...c2, ...c2], 3)); g.computeVertexNormals(); return g;
  })();
  const mat = worldMat({ vc: true, double: true, wrap: 0.7, rim: 1.2, emissive: '#7ab8ff', ei: 0.12 });
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(), b = new THREE.Mesh(body, mat), wl = new THREE.Mesh(wing, mat), wr = new THREE.Mesh(wing, mat);
    wl.position.x = -2.2; wl.scale.x = -1; wr.position.x = 2.2; g.add(b, wl, wr); g.scale.setScalar(1.6 + R() * 0.8); scene.add(g);
    rays.push({ g, wl, wr, cx: (R() - 0.5) * 1400, cz: (R() - 0.5) * 1400, r: 300 + R() * 400, y: 40 + R() * 200, sp: (0.012 + R() * 0.01) * (R() < 0.5 ? 1 : -1), ph: R() * TAU });
  }
  // flocks of swifts: little dark birds sweeping around the islands
  const birdG = new THREE.BufferGeometry(); birdG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.3, -0.9, 0.15, -0.2, 0, 0, -0.3, 0, 0, 0.3, 0, 0, -0.3, 0.9, 0.15, -0.2], 3)); birdG.computeVertexNormals();
  const birds = new THREE.InstancedMesh(birdG, worldMat({ color: '#3a4060', double: true }), 90); birds.frustumCulled = false; scene.add(birds);
  const flocks = [[0, -120, 230], [500, 150, 260], [-570, 270, 200], [225, -645, 380], [845, 430, 210]].map(([x, z, y], i) => ({ x, z, y, n: 18, ph: i * 1.7 }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new V3(), sv = new V3(), e = new THREE.Euler();
  return { rays, update(t) {
    for (const Rr of rays) {
      const a = Rr.ph + t * Rr.sp, x = Rr.cx + Math.cos(a) * Rr.r, z = Rr.cz + Math.sin(a) * Rr.r, y = Rr.y + Math.sin(t * 0.2 + Rr.ph) * 12;
      Rr.g.position.set(x, y, z); Rr.g.rotation.set(0, a + (Rr.sp > 0 ? Math.PI : 0), Math.sin(t * 0.3 + Rr.ph) * 0.12);
      const f = Math.sin(t * 0.9 + Rr.ph) * 0.35; Rr.wl.rotation.z = -f; Rr.wr.rotation.z = f;
    }
    let k = 0;
    for (const F of flocks) for (let i = 0; i < F.n; i++, k++) {
      const s = t * 0.35 + F.ph + i * 0.21, rr = 40 + Math.sin(i * 1.3 + t * 0.2) * 14, x = F.x + Math.cos(s) * rr + Math.sin(s * 2.3 + i) * 6, z = F.z + Math.sin(s) * rr + Math.cos(s * 1.7 + i) * 6, y = F.y + Math.sin(s * 1.9 + i) * 8;
      e.set(0, -s + Math.PI, Math.sin(t * 14 + i * 2) * 0.6); q.setFromEuler(e); m4.compose(v.set(x, y, z), q, sv.set(1.4, 1.4, 1.4)); birds.setMatrixAt(k, m4);
    }
    birds.instanceMatrix.needsUpdate = true;
  } };
}
