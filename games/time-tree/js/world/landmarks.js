// The big hand-made places of the Magic Forest: the Time Tree on Heartroot Hill, the Skyspire trees of
// Whisperwood (shelf fungus spirals up their trunks), Root Shrines, the Antler Ring, the Hollow Stump,
// the Ruins of Aldermoor with a floating stone above them, and the Gloom's dark whirl over Gloomfen.
import { THREE, worldMat, glowMat, blobGeo, tubeGeo, merge, place, tint, col, TAU, U, GLSL_COMMON, clamp } from '../core/engine.js';
import { ringFloor } from './ring_floor.js';
import { rng } from '../core/noise.js';
import { fitTrunk, fitRoot, outline, edgeOf, through } from './bark.js';
import { veinMat } from './heart.js';

const V3 = THREE.Vector3;
// paint a geometry with a colour that varies by noise (bark, stone)
export function paint(g, a, b, f = 0.3, seed = 1) {
  tint(g, a);
  const p = g.attributes.position, c = g.attributes.color, A = new THREE.Color(a), B = new THREE.Color(b), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const k = 0.5 + 0.5 * Math.sin(p.getX(i) * f + seed) * Math.sin(p.getY(i) * f * 1.7 + p.getZ(i) * f * 0.6 + seed * 2.1); t.copy(A).lerp(B, k); c.setXYZ(i, t.r, t.g, t.b); }
  return g;
}
// a trunk with deep vertical grooves and a twist
// (roll: for one that bends this way and that)
export function barkTrunk(pts, seg, grooves, depth, twist, roll) {
  const g = tubeGeo(pts, seg, roll), p = g.attributes.position;
  const n = pts.length, ring = seg + 1;
  for (let i = 0; i < n; i++) {
    const c = new V3(pts[i][0], pts[i][1], pts[i][2]);
    for (let j = 0; j <= seg; j++) {
      const v = i * ring + j, q = new V3(p.getX(v), p.getY(v), p.getZ(v)).sub(c);
      const a = j / seg * TAU, k = 1 + depth * Math.pow(Math.abs(Math.sin(a * grooves * 0.5 + i * twist)), 3) - depth * 0.5;
      q.multiplyScalar(k); p.setXYZ(v, c.x + q.x, c.y + q.y, c.z + q.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

// ---------- the Time Tree ----------
export function buildTimeTree(scene, cols, x, z, gy) {
  const R = rng(2026), parts = [], sick = [], gold = [];
  const BARK_A = '#7a5a43', BARK_B = '#4a3326';
  // the trunk: 230 m tall, 30 m wide at the base, slowly twisting
  const tp = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14, y = -8 + t * 235; tp.push([Math.sin(t * 2.2) * 9, y, Math.cos(t * 1.7) * 6 - 3, 31 * (1 - t * 0.58) * (1 + 0.25 * Math.pow(1 - t, 6))]); }
  parts.push(paint(barkTrunk(tp, 40, 18, 0.16, 0.35), BARK_A, BARK_B, 0.08, 3));
  // (rough shapes for now: other things look for their places round them. walls() below puts the real ones in)
  const trunkG = parts[0], rootG = [], rough = [cols.cyl(x, z, 30, gy - 10, gy + 240)];
  // roots arching out into the hill
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU + R() * 0.3, L = 70 + R() * 40, pts = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8, d = 20 + t * L, y = 26 * Math.pow(1 - t, 1.6) - 6 * t + 3;
      pts.push([Math.cos(a + t * 0.25) * d, y, Math.sin(a + t * 0.25) * d, 10 * (1 - t) + 1.8]);
    }
    const g = barkTrunk(pts, 14, 6, 0.18, 0.5); parts.push(paint(g, BARK_A, BARK_B, 0.1, i)); rootG.push([g, pts]);
    for (let k = 1; k < 8; k++) { const p = pts[k]; if (p[1] + p[3] > 1) rough.push(cols.cyl(x + p[0], z + p[2], p[3] * 0.9, gy - 5, gy + p[1] + p[3] * 0.8)); }
  }
  // great branches reaching out under the canopy
  const top = new V3(Math.sin(2.2) * 9, 225, Math.cos(1.7) * 6 - 3), ends = [];
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * TAU + R() * 0.35, y0 = 138 + R() * 64, L = 85 + R() * 50, pts = [];
    for (let k = 0; k <= 7; k++) { const t = k / 7; pts.push([Math.cos(a) * (12 + t * L), y0 + t * (42 + R() * 12) - t * t * 24, Math.sin(a) * (12 + t * L), 9.5 * (1 - t) + 1.2]); }
    parts.push(paint(barkTrunk(pts, 12, 5, 0.12, 0.4), BARK_A, BARK_B, 0.1, i + 20));
    ends.push(pts[7]);
  }
  // the canopy: a wide dome of leaf clusters (spread evenly over the top of a flattened ball) and more
  // clusters at the end of every branch
  const C = new V3(top.x, 248, top.z), RX = 150, RY = 64, leaves = [], mapCrown = [];
  for (let i = 0; i < 74; i++) {
    const t = (i + 0.5) / 74, phi = Math.acos(1 - t * 1.25), th = i * 2.399963;
    const sx = Math.sin(phi) * Math.cos(th), sy = Math.cos(phi), sz = Math.sin(phi) * Math.sin(th), r = 23 + R() * 15;
    leaves.push([C.x + sx * (RX - r * 0.45), C.y + sy * (RY - r * 0.3), C.z + sz * (RX - r * 0.45), r, sx]);
  }
  for (const e of ends) for (let b = 0; b < 2; b++) leaves.push([e[0] + (R() - 0.5) * 26, e[1] + 6 + R() * 12, e[2] + (R() - 0.5) * 26, 20 + R() * 10, e[0] / 150]);
  // colours: lit green on top, deep green below, some clusters of golden leaves; the west side is in the Gloom
  for (const [lx, ly, lz, r, side] of leaves) {
    const g = blobGeo(r, Math.floor(Math.abs(lx * 13 + lz)) + 7, 2, 0.32, 0.72, 1.4); g.translate(lx, ly, lz);
    const ill = side < -0.3 && R() < 0.75;
    const isGold = !ill && R() < 0.2;
    tint(g, '#fff');
    const p = g.attributes.position, c = g.attributes.color, t = new THREE.Color();
    const A = new THREE.Color(ill ? '#7a4aa6' : isGold ? '#fff0a0' : '#a8e86a'), B = new THREE.Color(ill ? '#1d0f2e' : isGold ? '#d88c26' : '#24683a');
    for (let k = 0; k < p.count; k++) { const kk = THREE.MathUtils.clamp((p.getY(k) - (ly - r)) / (2 * r), 0, 1); t.copy(B).lerp(A, Math.pow(kk, 0.75)); c.setXYZ(k, t.r, t.g, t.b); }
    (ill ? sick : isGold ? gold : parts).push(g);
    mapCrown.push([x + lx, z + lz, r, ill ? 2 : isGold ? 1 : 0]);   // (for the painted map)
  }
  // where the Heart was: a great burl high on the trunk, facing the village, with a deep hollow in it. The
  // bark there is found with rays first, so the burl sits snugly on the grooves (and well above the roots).
  const HY = 58, FA = 0.16, F = new V3(Math.sin(FA), 0, Math.cos(FA)), UP = new V3(0, 1, 0), SIDE = new V3().crossVectors(F, UP);
  const ht = (HY + 8) / 235, axis = new V3(Math.sin(ht * 2.2) * 9, HY, Math.cos(ht * 1.7) * 6 - 3);
  let outer = 0;
  { const tm = new THREE.Mesh(parts[0]), rc = new THREE.Raycaster(), back = F.clone().negate();
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      rc.set(axis.clone().addScaledVector(SIDE, i * 2.5).addScaledVector(UP, j * 3.5).addScaledVector(F, 70), back);
      const h = rc.intersectObject(tm)[0]; if (h) outer = Math.max(outer, h.point.clone().sub(axis).dot(F));
    } }
  if (!outer) outer = 31;
  const P0 = axis.clone().addScaledVector(F, outer + 3.9);     // the mouth of the hollow
  const bm = new THREE.Matrix4().makeBasis(SIDE, F, UP.clone().multiplyScalar(1.38)).setPosition(P0);
  { // a lathe: from a skirt deep in the trunk, up over a thick lip, and down into a deep cup
    const prof = [[14.5, -15], [13.2, -7], [11.6, -2], [9.8, 1.4], [8.2, 3.0], [7.0, 3.3], [6.0, 2.5], [5.5, 0.8], [5.0, -1.0], [4.0, -2.5], [2.5, -3.5], [0.01, -3.9]];
    const g = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), 44);
    paint(g, BARK_A, BARK_B, 0.35, 7);
    const p = g.attributes.position, c = g.attributes.color, t = new THREE.Color(), D = new THREE.Color('#0d0614'), LIP = new THREE.Color('#9a7656');
    for (let k = 0; k < p.count; k++) {
      const r = Math.hypot(p.getX(k), p.getZ(k)), h = p.getY(k);
      t.setRGB(c.getX(k), c.getY(k), c.getZ(k));
      if (r < 6.1) t.lerp(D, Math.pow(clamp((2.8 - h) / 6, 0, 1), 0.55));                  // darker deeper in the cup
      else t.lerp(LIP, clamp(1 - Math.abs(h - 3.2) / 1.6, 0, 1) * 0.55);                   // the worn crest of the lip
      c.setXYZ(k, t.r, t.g, t.b);
    }
    g.applyMatrix4(bm); parts.push(g);
  }
  const bark = new THREE.Mesh(merge(parts), worldMat({ vc: true, wrap: 0.5, leaf: true, emissive: '#ffb23e', ei: 0, eshade: true }));      // (at night the whole Tree glows, when its Heart is home: heart.js)
  bark.position.set(x, gy, z); bark.castShadow = true; bark.receiveShadow = true; scene.add(bark);
  const sickM = sick.length ? new THREE.Mesh(merge(sick), worldMat({ vc: true, wrap: 0.6, emissive: '#3a0f5a', ei: 0.6 })) : null;
  if (sickM) { sickM.position.set(x, gy, z); sickM.castShadow = true; scene.add(sickM); }
  const goldM = gold.length ? new THREE.Mesh(merge(gold), worldMat({ vc: true, wrap: 0.6, leaf: true, emissive: '#ffd070', ei: 0.4, eshade: true })) : null;
  if (goldM) { goldM.position.set(x, gy, z); goldM.castShadow = true; scene.add(goldM); }
  // the hollow's glow: a ring of light round the mouth and a soft light deep inside (violet while the Heart is gone)
  const rg = new THREE.TorusGeometry(6.3, 0.42, 8, 56); rg.rotateX(-Math.PI / 2); rg.translate(0, 2.75, 0); rg.applyMatrix4(bm);
  const rim = new THREE.Mesh(rg, glowMat('#b04dff', { k: 2.2 })); rim.position.set(x, gy, z); scene.add(rim);
  const hg = new THREE.CircleGeometry(3.0, 40, 0, TAU), hp = hg.attributes.position, hc = new Float32Array(hp.count * 3);
  for (let i = 0; i < hp.count; i++) { const v = Math.pow(clamp(1 - Math.hypot(hp.getX(i), hp.getY(i)) / 3.0, 0, 1), 2.6); hc[i * 3] = hc[i * 3 + 1] = hc[i * 3 + 2] = v; }
  hg.setAttribute('color', new THREE.BufferAttribute(hc, 3));
  hg.rotateX(-Math.PI / 2); hg.translate(0, -3.3, 0); hg.applyMatrix4(bm);
  const hollow = new THREE.Mesh(hg, glowMat('#9a35ff', { k: 1.6, add: true, opacity: 0.9, vc: true })); hollow.position.set(x, gy, z); scene.add(hollow);
  // veins of light winding up the bark (violet while the Heart is gone)
  const veins = veinMat('#a34bff', 1.15);
  for (let v = 0; v < 6; v++) {
    const pts = [], a0 = v / 6 * TAU;
    for (let k = 0; k <= 30; k++) { const t = k / 30, y = 4 + t * 150, q = clamp((y + 8) / 235 * 14, 0, 13.999), i = Math.floor(q), f = q - i, A = tp[i], B = tp[i + 1], at = (j) => A[j] + (B[j] - A[j]) * f; const a = a0 + t * 3.2, rr = at(3) * 1.06 + 0.4; pts.push([at(0) + Math.cos(a) * rr, y, at(2) + Math.sin(a) * rr, 0.38]); }
    const m = new THREE.Mesh(tubeGeo(pts, 5), veins); m.position.set(x, gy, z); scene.add(m);
  }
  const mouth = P0.clone().add(new V3(x, gy, z));
  // walls that fit the bark (when the whole world has its place). S: how much bigger the Tree has grown since
  const walls = (cols, ground, S = 1) => {
    for (const c of rough) c.off = true;
    const axis = (y) => { const f = clamp((y + 8) / 235 * 14, 0, 13.999), i = Math.floor(f), k = f - i, A = tp[i], B = tp[i + 1]; return [A[0] + (B[0] - A[0]) * k, A[2] + (B[2] - A[2]) * k]; };
    let n = fitTrunk(cols, [trunkG], [x, gy, z], axis, { from: -8, low: 30, top: 226, thin: 1.6, thick: 7, S });
    for (const [g, pts] of rootG) n += fitRoot(cols, g, pts, [x, gy, z], ground, { S, seg: 14 });
    return n;
  };
  return { walls, bark, sick: sickM, gold: goldM, rim, veinMat: veins, hollow, x, z, gy, face: FA, crown: mapCrown, out: F.clone(), mouth, heartPos: mouth.clone().addScaledVector(F, -0.9) };
}

// ---------- a Skyspire tree of Whisperwood, with shelf fungus spiralling up the trunk ----------
export function buildSkyspire(scene, cols, x, z, gy, H, seed, shelvesTo) {
  const R = rng(seed), parts = [], shelves = [], crown = [];
  const r0 = 7 + H * 0.02;
  const tp = []; for (let i = 0; i <= 10; i++) { const t = i / 10; tp.push([Math.sin(t * 3 + seed) * 3, -4 + t * H, Math.cos(t * 2.4 + seed) * 3, r0 * (1 - t * 0.55) * (1 + 0.5 * Math.pow(1 - t, 8))]); }
  parts.push(paint(barkTrunk(tp, 24, 10, 0.2, 0.45), '#6b4b36', '#3f2b20', 0.12, seed));
  const trunkG = parts[0], rootG = [], rough = [cols.cyl(x, z, r0 * 0.95, gy - 5, gy + H)];      // (rough shapes for now, see walls() below)
  // (the root on the side towards Mossbrook is the way up: long and gentle, with an even back to run on)
  const home = Math.atan2(880 - z, 150 - x), wayUp = ((Math.round((home - 0.2) / TAU * 6) % 6) + 6) % 6;
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + R() * 0.4, up = i === wayUp; let pts = [];
    for (let k = 0; k <= 5; k++) { const t = k / 5, d = r0 * 0.7 + t * (14 + R() * 6); pts.push([Math.cos(a) * d, 7.4 * Math.pow(1 - t, 1.5) - 1.5 * t, Math.sin(a) * d, 3.2 * (1 - t) + 0.6]); }
    if (up) { pts = []; for (let k = 0; k <= 9; k++) { const t = k / 9, d = r0 * 0.7 + t * 25; pts.push([Math.cos(a + t * 0.12) * d, 9.9 * Math.pow(1 - t, 1.12) - 1.9 * t, Math.sin(a + t * 0.12) * d, 2.7 * (1 - t) + 0.75]); } }
    const g = barkTrunk(pts, 10, 4, up ? 0.08 : 0.2, up ? 0.1 : 0.5); parts.push(paint(g, '#6b4b36', '#3f2b20', 0.15, i)); rootG.push([g, pts]);
    for (let k = 1; k < 5; k++) { const p = pts[k]; rough.push(cols.cyl(x + p[0], z + p[2], p[3] * 0.9, gy - 3, gy + p[1] + p[3] * 0.7)); }
  }
  // the middle of the trunk at a height, and how far the bark reaches from there in a direction (it bends, and flares)
  const axis = (y) => { const f = clamp((y + 4) / H * 10, 0, 9.999), i = Math.floor(f), k = f - i, A = tp[i], B = tp[i + 1]; return [A[0] + (B[0] - A[0]) * k, A[2] + (B[2] - A[2]) * k]; };
  const bark = (y, a) => { const [cx, cz] = axis(y); return [cx, cz, edgeOf(outline([trunkG], y, cx, cz), Math.cos(a), Math.sin(a))]; };
  // the shelves: a spiral of half-discs you can jump up
  const sm = [];
  let a = R() * TAU;
  // the way up begins with that root: run up its back. Where it meets the trunk the shelves start,
  // above all the roots (how high the back of a root is where it comes out of the bark:)
  const back = ([g, pts]) => {
    const p = g.attributes.position.array, tris = []; for (let t = 0; t < p.length / 3; t += 3) tris.push(t);
    for (let u = 0; u < pts.length - 2; u += 0.04) {
      const i = Math.floor(u), k = u - i, A = pts[i], B = pts[i + 1], x = A[0] + (B[0] - A[0]) * k, z = A[2] + (B[2] - A[2]) * k, H = through(p, null, tris, x, z); if (!H) continue;
      const [cx, cz] = axis(H[1] + 0.6), aa = Math.atan2(z - cz, x - cx); if (Math.hypot(x - cx, z - cz) > bark(H[1] + 0.6, aa)[2] + 0.6) return { aa, y: H[1], x, z };
    }
    return { aa: 0, y: 9, x: 0, z: 0 };
  };
  const ways = rootG.map(back), ramp = ways[wayUp], foot = rootG[wayUp][1].at(-1);
  // (every step is one jump up, and so is the last one onto the platform; the gaps are jumps too, also round the wide foot)
  const topY = shelvesTo + 1, Y0 = Math.min(Math.max(...ways.map(w => w.y)) + 0.95, ramp.y + 1.35), Y1 = topY + 0.38 - 1.75, steps = Math.ceil((Y1 - Y0) / 1.75) + 1;
  let last = null; a = ramp.aa + 0.4;
  for (let s = 0; s < steps; s++) {
    const y = Y0 + (Y1 - Y0) * s / (steps - 1), [cx, cz, tr] = bark(y, a), sr = 2.4 + R() * 0.7;
    const px = cx + Math.cos(a) * (tr + sr * 0.55), pz = cz + Math.sin(a) * (tr + sr * 0.55);
    const g = new THREE.CylinderGeometry(sr, sr * 0.8, 0.45, 14, 1, false, 0, Math.PI); g.rotateY(-a + Math.PI / 2 + Math.PI); g.translate(px, y, pz);
    const gg = paint(g, s % 7 === 3 ? '#9ed8ff' : '#f0b46a', s % 7 === 3 ? '#5aa0e0' : '#c9783e', 0.5, s);
    sm.push(gg);
    cols.cyl(x + px, z + pz, sr * 0.75, gy + y - 0.5, gy + y + 0.22, { shelf: true });
    last = [px, pz, sr * 0.75, tr + sr * 0.55];
    a += Math.min(0.68 + R() * 0.1, 6.7 / (tr + sr * 0.55));
  }
  // a broad branch platform at the top of the spiral (a viewpoint)
  // (just far enough round the trunk that the last shelf ends at its edge, and is not under it)
  let tx = 0, tz = 0;
  a = Math.atan2(last[1], last[0]); for (let k = 0; k < 80; k++, a += 0.03) { const [tcx, tcz, ttr] = bark(topY, a); tx = tcx + Math.cos(a) * (ttr + 5.6); tz = tcz + Math.sin(a) * (ttr + 5.6); if (Math.hypot(tx - last[0], tz - last[1]) > 6.6 + last[2] - 0.25) break; }
  const plat = new THREE.CylinderGeometry(7, 6, 1.2, 18); plat.translate(tx, topY, tz);
  sm.push(paint(plat, '#7a5a43', '#5a3f2e', 0.3, 7));
  cols.cyl(x + tx, z + tz, 6.6, gy + topY - 0.6, gy + topY + 0.6, { shelf: true });
  // crown
  const mapCrown = []; let lid = H + 10;      // (lid: how high the leaves stand over its middle: the cup at the very top looks out over them, treetops.js)
  for (let i = 0; i < 16; i++) { const aa = R() * TAU, d = R() * 26, rr = 12 + R() * 9; const g = blobGeo(rr, seed * 7 + i, 1, 0.35, 0.7, 1.5), by = H + R() * 14 - d * 0.25; g.translate(Math.cos(aa) * d + tp[10][0], by, Math.sin(aa) * d + tp[10][2]); tint(g, '#fff');
    { const e = Math.max(0, d - 7); if (e < rr) lid = Math.max(lid, by + 0.76 * Math.sqrt(rr * rr - e * e)); }
    mapCrown.push([x + Math.cos(aa) * d + tp[10][0], z + Math.sin(aa) * d + tp[10][2], rr, 0]);
    const p = g.attributes.position, c = g.attributes.color, A = new THREE.Color('#6fd15a'), B = new THREE.Color('#1b5a32'), t = new THREE.Color(); const cy = H + 8;
    for (let k = 0; k < p.count; k++) { const kk = THREE.MathUtils.clamp((p.getY(k) - (cy - 22)) / 44, 0, 1); t.copy(B).lerp(A, kk); c.setXYZ(k, t.r, t.g, t.b); }
    crown.push(g); }
  const trunkM = new THREE.Mesh(merge(parts), worldMat({ vc: true, wrap: 0.45 })); trunkM.position.set(x, gy, z); trunkM.castShadow = trunkM.receiveShadow = true; scene.add(trunkM);
  const shelfM = new THREE.Mesh(merge(sm), folding(worldMat({ vc: true, wrap: 0.5, emissive: '#3a2010', ei: 0.4 }), { base: new V3(x, gy, z), H, seed, r0, topY })); shelfM.position.set(x, gy, z); shelfM.castShadow = shelfM.receiveShadow = true; scene.add(shelfM);
  const crownM = new THREE.Mesh(merge(crown), worldMat({ vc: true, wrap: 0.6, leaf: true, see: true, wind: 1.2, windH: H + 20 })); crownM.position.set(x, gy, z); crownM.castShadow = true; scene.add(crownM);
  // walls that fit the bark, all the way up (the trunk bends, and the shelves wind round it)
  const walls = (cols, ground) => {
    for (const c of rough) c.off = true;
    let n = fitTrunk(cols, [trunkG], [x, gy, z], axis, { from: -4, low: 13, top: H - 4.1, thin: 1.5, thick: 2.6 });
    for (const [g, pts] of rootG) n += fitRoot(cols, g, pts, [x, gy, z], ground, { seg: 10 });
    return n;
  };
  return { walls, top: new V3(x + tx, gy + topY + 0.6, z + tz), crown: mapCrown, way: { foot: [x + foot[0], z + foot[2]], end: [x + ramp.x, gy + ramp.y, z + ramp.z] }, stem: { x: x + tp[10][0], z: z + tp[10][2], r: tp[10][3], y0: gy + H - 4, lid: gy + lid } };
}
// the shelves are soft: they fold flat against the bark where something big climbs past (U.uFold: where it is, and 1 while it
// climbs), and spring out again behind it. The trunk's middle and its thickness are the ones it was built with (tp)
function folding(m, { base, H, seed, r0, topY }) {
  const first = m.onBeforeCompile, key = m.customProgramCacheKey, f = v => v.toFixed(4); m.customProgramCacheKey = () => key() + '|fold' + seed + '|' + H;
  m.onBeforeCompile = (sh, rd) => {
    first(sh, rd); sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    if (uFold.w > 0.) { float ft = (transformed.y + 4.) / ${f(H)}; vec2 ax = vec2(sin(ft * 3. + ${f(seed)}), cos(ft * 2.4 + ${f(seed)})) * 3., rv = transformed.xz - ax; float rl = max(length(rv), 0.01), rb = ${f(r0)} * (1. - ft * 0.55) * (1. + 0.5 * pow(max(0., 1. - ft), 8.));
      float fk = uFold.w * (1. - smoothstep(3.4, 6.2, distance(transformed + vec3(${f(base.x)}, ${f(base.y)}, ${f(base.z)}), uFold.xyz))) * step(0.75, abs(transformed.y - ${f(topY)})), ov = max(0., rl - rb);
      transformed.xz = ax + rv / rl * (min(rl, rb) + ov * (1. - fk * 0.93)); transformed.y -= ov * fk * 0.8; }`);
  };
  return m;
}

// ---------- a Root Shrine: a stone ring around a plinth where a Timeseed is planted ----------
export function buildShrine(scene, cols, x, z, gy, seed = 1) {
  const R = rng(seed), stone = [], roots = [];
  const base = new THREE.CylinderGeometry(5.2, 5.8, 0.9, 28); base.translate(0, 0.2, 0); stone.push(paint(base, '#a59d92', '#7d766f', 0.6, seed));
  const ring = new THREE.CylinderGeometry(4.2, 4.2, 0.25, 28); ring.translate(0, 0.72, 0); stone.push(paint(ring, '#8f877d', '#6a645e', 0.9, seed + 1));
  const plinth = new THREE.CylinderGeometry(0.9, 1.2, 1.3, 10); plinth.translate(0, 1.3, 0); stone.push(paint(plinth, '#b3aa9e', '#8a8279', 1.2, seed + 2));
  const runeStones = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU, h = 2.2 + R() * 1.1, g = new THREE.BoxGeometry(0.9, h, 0.6); g.translate(0, h / 2, 0);
    // lean a little, like old stones
    g.rotateZ((R() - 0.5) * 0.12); g.rotateY(-a); g.translate(Math.cos(a) * 4.6, 0.6, Math.sin(a) * 4.6);
    stone.push(paint(g, '#9d9589', '#6e675f', 1.1, seed + 3 + i));
    runeStones.push([Math.cos(a) * 4.6, 0.6 + h * 0.55, Math.sin(a) * 4.6, a]);
    cols.cyl(x + Math.cos(a) * 4.6, z + Math.sin(a) * 4.6, 0.55, gy - 1, gy + 0.6 + h);
  }
  cols.cyl(x, z, 1.1, gy - 1, gy + 1.95);
  cols.cyl(x, z, 5.4, gy - 2, gy + 0.85, { shelf: true });
  // roots curling around the ring
  for (let i = 0; i < 5; i++) {
    const a0 = R() * TAU, pts = [];
    for (let k = 0; k <= 8; k++) { const t = k / 8, a = a0 + t * 1.4, d = 5.6 + Math.sin(t * 3) * 0.5; pts.push([Math.cos(a) * d, 0.3 + Math.sin(t * Math.PI) * 0.9, Math.sin(a) * d, 0.35 * (1 - t * 0.6)]); }
    roots.push(tint(tubeGeo(pts, 6), '#6a4b35'));
  }
  const m = new THREE.Mesh(merge(stone), worldMat({ vc: true, wrap: 0.3, corr: 'vert' })); m.position.set(x, gy, z); m.castShadow = m.receiveShadow = true; scene.add(m);
  const rm = new THREE.Mesh(merge(roots), worldMat({ vc: true, corr: 'vert' })); rm.position.set(x, gy, z); rm.castShadow = true; scene.add(rm);
  // runes on the stones: violet while the land is sick, green-gold once healed
  const runeMat = glowMat('#b04dff', { k: 1.6 });
  const rg = [];
  for (const [rx, ry, rz, a] of runeStones) {
    const g = new THREE.TorusGeometry(0.22, 0.05, 6, 14); g.rotateY(-a + Math.PI / 2); g.translate(rx * 0.985 - Math.cos(a) * 0.32, ry, rz * 0.985 - Math.sin(a) * 0.32); rg.push(g);
    const g2 = new THREE.BoxGeometry(0.06, 0.5, 0.06); g2.rotateY(-a); g2.translate(rx * 0.985 - Math.cos(a) * 0.32, ry - 0.42, rz * 0.985 - Math.sin(a) * 0.32); rg.push(g2);
  }
  const runes = new THREE.Mesh(merge(rg.map(g => g.index ? g.toNonIndexed() : g)), runeMat); runes.position.set(x, gy, z); scene.add(runes);
  const socket = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), glowMat('#b04dff', { k: 1.2 })); socket.rotation.x = -Math.PI / 2; socket.position.set(x, gy + 1.96, z); scene.add(socket);
  return { x, z, gy, top: gy + 1.96, runeMat, socket, mesh: m };
}

// ---------- the Antler Ring: the guardian stag's circle of standing stones ----------
export function buildAntlerRing(scene, cols, x, z, gy, r) {
  const R = rng(77), stone = [];
  const stones = [];
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU + 0.15, h = 6 + R() * 3, w = 2.4, d = 1.6, sx = Math.cos(a) * (r - 4), sz = Math.sin(a) * (r - 4);
    const g = new THREE.BoxGeometry(w, h, d, 1, 3, 1); const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const yy = p.getY(k); if (yy > 0) { p.setX(k, p.getX(k) * 0.8); p.setZ(k, p.getZ(k) * 0.85); } }
    g.translate(0, h / 2, 0); g.rotateY(-a + Math.PI / 2); g.translate(sx, 0, sz);
    stone.push(paint(g, '#9b968a', '#6a665d', 0.9, i));
    // antler carvings on top
    const ant = tubeGeo([[0, h, 0, 0.25], [0.6, h + 1.1, 0, 0.18], [1.1, h + 1.6, 0.2, 0.1], [1.5, h + 2.3, 0, 0.04]], 5); ant.rotateY(-a + Math.PI / 2); ant.translate(sx, 0, sz); stone.push(tint(ant, '#b8b2a2'));
    const c = cols.box(x + sx, z + sz, w / 2 + 0.1, d / 2 + 0.1, a - Math.PI / 2, gy - 1, gy + h, { stone: i });
    stones.push({ x: x + sx, z: z + sz, a, h, col: c, i });
  }
  const m = new THREE.Mesh(merge(stone), worldMat({ vc: true, wrap: 0.3, corr: 'vert' })); m.position.set(x, gy, z); m.castShadow = m.receiveShadow = true; scene.add(m);
  scene.add(ringFloor(x, gy, z, r));
  return { x, z, gy, r, stones, mesh: m };
}

// ---------- the Hollow Stump: a huge broken trunk, open on one side ----------
export function buildHollowStump(scene, cols, x, z, gy, open = 0) {
  const R = rng(5), parts = [], r = 9.5, N = 16;
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU;
    if (Math.abs(Math.atan2(Math.sin(a - open), Math.cos(a - open))) < 0.45) continue;   // the way in
    const h = 9 + R() * 7 + (Math.abs(Math.sin(a * 2)) * 4);
    const g = new THREE.BoxGeometry(4.0, h, 2.2, 1, 4, 1); g.translate(0, h / 2 - 1, 0);
    const p = g.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) > h - 1.5) p.setY(k, p.getY(k) + (R() - 0.5) * 3);
    g.rotateY(-a + Math.PI / 2); g.translate(Math.cos(a) * r, 0, Math.sin(a) * r);
    parts.push(paint(g, '#6e4f39', '#47321f', 0.5, i));
    cols.box(x + Math.cos(a) * r, z + Math.sin(a) * r, 2.1, 1.15, a - Math.PI / 2, gy - 2, gy + h - 1);
  }
  const floor = new THREE.CylinderGeometry(r - 0.5, r - 0.5, 0.4, 24); floor.translate(0, 0.05, 0); parts.push(paint(floor, '#5a4a3a', '#3d2f24', 0.4, 9));
  for (let i = 0; i < 8; i++) { const a = R() * TAU, pts = []; for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push([Math.cos(a) * (r + t * 8), 2 * (1 - t), Math.sin(a) * (r + t * 8), 1.4 * (1 - t) + 0.3]); } parts.push(tint(tubeGeo(pts, 6), '#5e4330')); }
  const m = new THREE.Mesh(merge(parts), worldMat({ vc: true, wrap: 0.4, corr: 'vert' })); m.position.set(x, gy, z); m.castShadow = m.receiveShadow = true; scene.add(m);
  return { x, z, gy, mesh: m };
}

// ---------- the Ruins of Aldermoor, and the floating stone above them ----------
export function buildRuins(scene, cols, x, z, height) {
  const R = rng(31), parts = [];
  const add = (g, gx, gz, y = 0) => { const gy = height(gx, gz); g.translate(gx - x, gy + y, gz - z); parts.push(paint(g, '#c9c0ae', '#8e8676', 0.7, parts.length)); return gy; };
  // a broken colonnade
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, px = x + Math.cos(a) * 34, pz = z + Math.sin(a) * 34, h = R() < 0.35 ? 2 + R() * 3 : 9 + R() * 3;
    if (i === 10) continue;                      // (the Keepers' tower stands here: world/keepers.js)
    const g = new THREE.CylinderGeometry(1.1, 1.25, h, 12); g.translate(0, h / 2 - 0.5, 0); const gy = add(g, px, pz);
    cols.cyl(px, pz, 1.25, gy - 1, gy + h - 0.5);
    if (h > 8 && i % 2 === 0) { const cap = new THREE.BoxGeometry(3, 0.8, 3); cap.translate(0, h - 0.1, 0); add(cap, px, pz); }
  }
  // arches
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU + 0.5, px = x + Math.cos(a) * 70, pz = z + Math.sin(a) * 70;
    for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(2.4, 12, 2.4); g.translate(0, 5.5, 0); const ox = px + Math.cos(a + Math.PI / 2) * 5 * s, oz = pz + Math.sin(a + Math.PI / 2) * 5 * s; const gy = add(g, ox, oz); cols.box(ox, oz, 1.2, 1.2, 0, gy - 1, gy + 11.5); }
    const top = new THREE.TorusGeometry(5, 1.2, 6, 16, Math.PI); top.rotateY(a + Math.PI / 2); top.translate(0, 11.5, 0); add(top, px, pz);
  }
  const m = new THREE.Mesh(merge(parts), worldMat({ vc: true, wrap: 0.35, double: true })); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; scene.add(m);
  // a piece of an ancient sky island, still floating (a hint of Year 0)
  const isle = new THREE.Group();
  const rockG = blobGeo(16, 909, 2, 0.4, 1, 1.2, true); const rp = rockG.attributes.position;
  for (let k = 0; k < rp.count; k++) { const y = rp.getY(k); if (y < 0) rp.setY(k, y * 2.4 - Math.abs(rp.getX(k)) * 0.2); else rp.setY(k, y * 0.35); }
  rockG.computeVertexNormals(); paint(rockG, '#a08a72', '#6b5a4a', 0.2, 5);
  const p2 = rockG.attributes.position, c2 = rockG.attributes.color, gr = new THREE.Color('#7ccf4a');
  for (let k = 0; k < p2.count; k++) if (p2.getY(k) > 3.5) c2.setXYZ(k, gr.r, gr.g, gr.b);
  isle.add(new THREE.Mesh(rockG, worldMat({ vc: true, wrap: 0.45 })));
  const t2 = blobGeo(6, 33, 1, 0.35, 0.85); t2.translate(2, 12, -1); paint(t2, '#ffd0e6', '#e0789f', 0.4, 1);
  const tr2 = tubeGeo([[2, 4, -1, 0.7], [2.5, 9, -1, 0.4], [2, 12, -1, 0.2]], 6); tint(tr2, '#6a4b38');
  isle.add(new THREE.Mesh(merge([t2, tr2]), worldMat({ vc: true, leaf: true, wind: 0.4, windH: 14 })));
  isle.position.set(x - 30, height(x - 30, z + 20) + 95, z + 20); isle.children.forEach(c => { c.castShadow = true; });
  scene.add(isle);
  return { mesh: m, isle, isleBase: isle.position.y };
}

// ---------- the Gloom's whirl, a dark funnel over Gloomfen you can see from anywhere ----------
const VORTEX_VS = `varying vec2 vUv; varying vec3 vWP; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const VORTEX_FS = `uniform float k; varying vec2 vUv; varying vec3 vWP;
${GLSL_COMMON}
void main(){
  vec2 p = vec2(vUv.x * 6. + vUv.y * 2.5 - uTime * 0.05, vUv.y * 3. - uTime * 0.12);
  float n = tt_noise(p * 3.) * 0.6 + tt_noise(p * 7.) * 0.4;
  float a = smoothstep(0.35, 0.8, n) * smoothstep(0., 0.15, vUv.y) * smoothstep(1., 0.7, vUv.y) * k;
  vec3 c = mix(vec3(0.08, 0.02, 0.14), vec3(0.75, 0.25, 1.1), smoothstep(0.65, 0.9, n));
  gl_FragColor = vec4(tt_fog(c, vWP), a * 0.85);
}`;
export function buildVortex(scene, x, z, gy) {
  const g = new THREE.CylinderGeometry(160, 40, 520, 40, 12, true);
  const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), a = Math.atan2(p.getZ(k), p.getX(k)), r = Math.hypot(p.getX(k), p.getZ(k)), w = 1 + 0.12 * Math.sin(a * 3 + y * 0.02); p.setX(k, Math.cos(a + y * 0.004) * r * w); p.setZ(k, Math.sin(a + y * 0.004) * r * w); }
  const mat = new THREE.ShaderMaterial({ vertexShader: VORTEX_VS, fragmentShader: VORTEX_FS, uniforms: Object.assign({ k: { value: 1 } }, U), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const m = new THREE.Mesh(g, mat); m.position.set(x, gy + 260, z); m.renderOrder = 4; scene.add(m); m.size = (k) => { m.scale.setScalar(k); m.position.y = gy + 260 * k; };      // (it stands on the fen, however big it is)
  return m;
}
