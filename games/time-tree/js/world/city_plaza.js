// Heartline Plaza, round the ancient Tree: blossom trees in round planters, benches that face the Tree, two
// fountains, little kiosks under glowing awnings, and a pair of slim pillars where each of the six Heartlines
// leaves the plaza (their caps shine with the line's own light, violet now, green once a relay is lit).
import { THREE, TAU, merge, tint, worldMat, glowMat } from '../core/engine.js';
import { rng } from '../core/noise.js';
import * as T from './city_terrain.js';
import { chunked, treeCrownGeo } from './city_build.js';
import { nightGlowMat } from './city_mats.js';

const AWN = ['#ff5ab8', '#5ef0ff', '#ffd25a', '#9a7bff', '#7dff9a'];

export function buildPlaza(scene, cols, tree, door) {
  const P = T.P.plaza, R = rng(515), [lx, lz] = tree.heartline.centre;
  const lines = tree.heartline.ends.map(([ex, ez]) => [lx, lz, ex, ez]);
  // is a spot free of the Heartlines, the Green Door, the Tree's roots and what already stands here?
  const L = [];
  const clear = (x, z, m) => {
    if (Math.hypot(x - P.x, z - P.z) > P.r - m - 2 || Math.hypot(x - lx, z - lz) < 56 + m) return false;
    if (Math.hypot(x - door.x, z - door.z) < 15 + m) return false;
    for (const [ax, az, bx, bz] of lines) {
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < 4 + m) return false;
    }
    for (const [ox, oz] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]])
      for (const c of cols.near(x + ox, z + oz, L)) if (c.y1 > 0.3 && c.y0 < 12 && cols.over(c, x, z, m)) return false;
    return true;
  };
  const stone = [], glow = [], plantT = [], plantC = [], soil = [], jets = [];
  const at = (r, a) => [P.x + Math.cos(a) * r, P.z + Math.sin(a) * r];
  // two fountains: a stone basin of bright water with a jet that rises and falls
  const fountains = [];
  for (const base of [Math.PI * 0.5, Math.PI * 1.5]) {
    let spot = null;
    for (let k = 0; k < 60 && !spot; k++) { const a = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.05, [x, z] = at(k % 3 === 2 ? 84 : 98, a); if (clear(x, z, 7)) spot = [x, z]; }
    if (!spot) continue;
    const [x, z] = spot;
    const b = new THREE.CylinderGeometry(6.4, 6.6, 0.8, 40); b.translate(x, 0.4, z); stone.push(tint(b, '#c9ccd8'));
    const c = new THREE.CylinderGeometry(0.7, 0.9, 2.2, 14); c.translate(x, 1.1, z); stone.push(tint(c, '#d8dae6'));
    const bowl = new THREE.CylinderGeometry(2.2, 0.8, 0.6, 20); bowl.translate(x, 2.4, z); stone.push(tint(bowl, '#d8dae6'));
    const w = new THREE.CylinderGeometry(5.9, 5.9, 0.08, 40); w.translate(x, 0.72, z); glow.push(w);
    const w2 = new THREE.CylinderGeometry(2.0, 2.0, 0.06, 20); w2.translate(x, 2.68, z); glow.push(w2);
    cols.cyl(x, z, 6.6, 0, 0.8); cols.cyl(x, z, 0.9, 0.8, 2.7, { noCam: true });
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.38, 1, 10, 1, true).translate(0, 0.5, 0), glowMat('#aef6ff', { k: 1.4, add: true, opacity: 0.55, double: true }));
    jet.position.set(x, 2.7, z); scene.add(jet); jets.push(jet);
    fountains.push([x, z]);
  }
  // blossom trees in planters, in a ring
  const PAL = ['#ffb2d6', '#fff0f6', '#d8b4ff', '#ffd27a', '#ff9ec4'];
  for (let i = 0; i < 30; i++) {
    const a = i / 30 * TAU + 0.05, [x, z] = at(112, a);
    if (!clear(x, z, 3.5)) continue;
    const s = 1.25 + R() * 0.3;
    const pg = new THREE.CylinderGeometry(3.1, 3.3, 0.9, 20); pg.translate(x, 0.45, z); stone.push(tint(pg, '#d2d4e0'));
    const sg = new THREE.CylinderGeometry(2.8, 2.8, 0.1, 20); sg.translate(x, 0.88, z); soil.push(tint(sg, '#5a9c4e'));
    plantT.push({ x, y: 0.85, z, sx: s * 1.3, sy: s, sz: s * 1.3, ry: R() * TAU });
    plantC.push({ x, y: 0.85, z, sx: s * 1.5, sy: s * 1.3, sz: s * 1.5, ry: R() * TAU, c: PAL[i % PAL.length] });
    cols.cyl(x, z, 3.3, 0, 0.9);
    cols.cyl(x, z, 0.45, 0.9, 5, { noCam: true });
  }
  // benches between them, facing the Tree
  const benches = [], kiosks = [];
  for (let i = 0; i < 24; i++) {
    const a = (i + 0.5) / 24 * TAU + 0.05, [x, z] = at(92, a);
    if (!clear(x, z, 2)) continue;
    const ry = -a - Math.PI / 2, parts = [];
    const seat = new THREE.BoxGeometry(2.6, 0.12, 0.62); seat.translate(0, 0.48, 0); parts.push(tint(seat, '#b98a5e'));
    const back = new THREE.BoxGeometry(2.6, 0.5, 0.09); back.translate(0, 0.86, 0.3); parts.push(tint(back, '#b98a5e'));
    for (const sx of [-1.1, 1.1]) { const l = new THREE.BoxGeometry(0.1, 0.48, 0.56); l.translate(sx, 0.24, 0); parts.push(tint(l, '#4c4e5c')); }
    const g = merge(parts); g.rotateY(ry); g.translate(x, 0, z); stone.push(g);
    cols.box(x, z, 1.3, 0.35, -ry, 0, 0.54);
    benches.push({ x, z, ry, front: { x: x - Math.sin(ry) * 0.95, z: z - Math.cos(ry) * 0.95, ry: ry + Math.PI } });
  }
  // kiosks under glowing awnings
  const awn = [];
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) / 8 * TAU + 0.3, [x, z] = at(126, a);
    if (!clear(x, z, 3.2)) continue;
    const ry = -a + Math.PI / 2, parts = [];
    const bx = new THREE.BoxGeometry(3.2, 2.6, 2.4); bx.translate(0, 1.3, 0); parts.push(tint(bx, '#e8e6f0'));
    const ct = new THREE.BoxGeometry(3.4, 0.12, 0.7); ct.translate(0, 1.15, -1.45); parts.push(tint(ct, '#4c4e5c'));
    const g = merge(parts); g.rotateY(ry); g.translate(x, 0, z); stone.push(g);
    const aw = new THREE.BoxGeometry(3.6, 0.14, 1.4); aw.rotateX(-0.28); aw.translate(0, 2.7, -1.6);
    tint(aw, AWN[i % AWN.length]); aw.rotateY(ry); aw.translate(x, 0, z); awn.push(aw);
    cols.box(x, z, 1.6, 1.2, -ry, 0, 2.6);
    kiosks.push({ x, z, ry, front: { x: x - Math.sin(ry) * 2.4, z: z - Math.cos(ry) * 2.4, ry } });
  }
  // pillars where the Heartlines leave the plaza
  const caps = [];
  for (const [ex, ez, a] of tree.heartline.ends) {
    const nx = -Math.sin(a), nz = Math.cos(a);
    for (const sd of [-1, 1]) {
      const x = ex - Math.cos(a) * 6 + nx * sd * 3.4, z = ez - Math.sin(a) * 6 + nz * sd * 3.4;
      const p = new THREE.CylinderGeometry(0.32, 0.5, 6, 10); p.translate(x, 3, z); stone.push(tint(p, '#9aa2b6'));
      const c = new THREE.CylinderGeometry(0.42, 0.42, 0.7, 10); c.translate(x, 6.35, z); caps.push(c);
      cols.cyl(x, z, 0.5, 0, 6.7);
    }
  }
  const mStone = new THREE.Mesh(merge(stone), worldMat({ vc: true, wrap: 0.45, corr: 'vert' })); mStone.castShadow = true; mStone.receiveShadow = true; scene.add(mStone);
  if (soil.length) scene.add(new THREE.Mesh(merge(soil), worldMat({ vc: true, wrap: 0.5, corr: 'vert' })));
  if (glow.length) scene.add(new THREE.Mesh(merge(glow), glowMat('#7fe8ff', { k: 0.85 })));
  if (awn.length) scene.add(new THREE.Mesh(merge(awn), nightGlowMat('#ffffff', { k: 1.8, day: 0.55, vc: true })));
  if (caps.length) scene.add(new THREE.Mesh(merge(caps), tree.heartline.mat));
  const tg = new THREE.CylinderGeometry(0.2, 0.3, 3.2, 7); tg.translate(0, 1.6, 0); tint(tg, '#6c4c3a');
  chunked(scene, tg, worldMat({ vc: true, wrap: 0.4 }), plantT, { cast: true, one: true });
  chunked(scene, treeCrownGeo(), worldMat({ vc: true, leaf: true, see: true, wind: 0.22, windH: 5.5, corr: 'inst', wrap: 0.65 }), plantC, { cast: true, one: true });
  return {
    fountains, benches, kiosks, trees: plantT.length,
    update(dt, time) { for (let i = 0; i < jets.length; i++) jets[i].scale.y = 3.2 + 1.4 * Math.sin(time * 1.7 + i * 2.1) + 0.4 * Math.sin(time * 5.3 + i); }
  };
}
