// Lumen Row, the night market of Neon City, and the yard in front of Kade Labs.
// Lumen Row is one street in the market district closed to everything but feet: two rows of stalls face each
// other across a lane under the strings of coloured bulbs. Juno's noodle bar with its steaming pots, Rook's
// repair stand piled with scrap (a half-built hoverboard on the counter), a holo-trinket stall with a
// hologram turning over it, Old Sable's fortune tent, the last real flowers in the city, bubble tea, skewers
// on a glowing grill and a stall of parts. By day the signs are pale; at night they glow.
// The lab yard: a workbench, a rack of Viridian Cells, a big screen showing the Heartlines, crates and a
// bench, where Dr. Vesper Kade works in the open air with her robot Byte.
import { THREE, TAU, merge, tint, worldMat, glowMat, tubeGeo } from '../core/engine.js';
import * as T from './city_terrain.js';
import { nightGlowMat } from './city_mats.js';
import { clearAt } from './city_layout.js';

const box = (w, h, d, x, y, z, c) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return tint(g, c); };
const cyl = (r0, r1, h, n, x, y, z, c) => { const g = new THREE.CylinderGeometry(r0, r1, h, n); g.translate(x, y, z); return tint(g, c); };
// a list of geometries in a stall's own frame, moved into the world
const into = (list, x, y, z, ry) => list.map(g => { g.rotateY(ry); g.translate(x, y, z); return g; });

// ---------- the signs: one picture with every stall's name, glowing ----------
const SIGNS = [
  ['JUNO\'S NOODLES', '#ff6aa0', '#fff0f6'], ['ROOK FIXES IT', '#ffb43a', '#fff4dc'], ['HOLO TRINKETS', '#5ee0ff', '#e8fcff'],
  ['FORTUNES', '#c08cff', '#f6eeff'], ['GREEN THINGS', '#7cff9a', '#effff2'], ['BUBBLE TEA', '#b48cff', '#f4eeff'],
  ['SKEWERS', '#ffd25a', '#fff8e0'], ['PARTS & PIECES', '#7a9aff', '#eef2ff'], ['KADE LABS', '#6aff9a', '#efffef']
];
let signTex = null;
function signAtlas() {
  if (signTex) return signTex;
  const W = 512, RH = 64, cv = document.createElement('canvas'); cv.width = W; cv.height = RH * SIGNS.length;
  const c = cv.getContext('2d');
  SIGNS.forEach(([txt, col, core], i) => {
    const y = i * RH;
    c.fillStyle = '#16121e'; c.fillRect(0, y, W, RH);
    c.strokeStyle = col; c.lineWidth = 4; c.shadowColor = col; c.shadowBlur = 12; c.strokeRect(6, y + 6, W - 12, RH - 12);
    c.font = 'bold 38px "Trebuchet MS", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = col; c.shadowBlur = 18; c.fillText(txt, W / 2, y + RH / 2 + 2);
    c.fillStyle = core; c.shadowBlur = 4; c.fillText(txt, W / 2, y + RH / 2 + 2);
  });
  signTex = new THREE.CanvasTexture(cv); signTex.colorSpace = THREE.SRGBColorSpace; signTex.anisotropy = 4;
  return signTex;
}
// a sign board: a plane showing row i of the picture
function signGeo(i, w, h) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, n = SIGNS.length;
  for (let k = 0; k < uv.count; k++) uv.setY(k, (n - 1 - i + uv.getY(k)) / n);
  return g;
}

// ---------- one stall, in its own frame (its front, the counter's side, looking down +z) ----------
// kind: which sign and what is on show. Returns the solid parts, the glowing parts, the cloth and the sign.
export function stallParts(kind, col) {
  const solid = [], glow = [], cloth = [], soft = [], R = Math.random;   // (soft: the tent's cloth, with little rim light so it stays dim inside)
  const wood = '#5a4a52', metal = '#3c3e4c';
  if (kind === 3) {
    // Old Sable's tent: a peaked tent of deep violet cloth, open at the front, stars stitched on it
    // (the cone leaves out its front quarter: the door, so Sable can be seen inside)
    const t = new THREE.ConeGeometry(2.4, 3.4, 12, 1, true, Math.PI * 0.27, Math.PI * 1.46); t.translate(0, 2.2, -0.9); soft.push(tint(t, '#3a2266'));
    const fl = new THREE.CylinderGeometry(2.42, 2.42, 0.9, 12, 1, true, Math.PI * 0.27, Math.PI * 1.46); fl.translate(0, 0.45, -0.9); soft.push(tint(fl, '#4a2a7a'));
    // the lining: a darker cloth just inside, so the tent is dim within and the crystal ball glows
    { const ti = new THREE.ConeGeometry(2.3, 3.26, 12, 1, true, Math.PI * 0.27, Math.PI * 1.46); ti.translate(0, 2.27, -0.9); soft.push(tint(ti, '#1c1030'));
      const fi = new THREE.CylinderGeometry(2.34, 2.34, 0.86, 12, 1, true, Math.PI * 0.27, Math.PI * 1.46); fi.translate(0, 0.45, -0.9); soft.push(tint(fi, '#24143e')); }
    // gold cord down both sides of the door
    const rod = (ax, ay, az, bx, by, bz) => { const d = new THREE.Vector3(bx - ax, by - ay, bz - az), L = d.length(); const g = new THREE.CylinderGeometry(0.035, 0.035, L, 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); solid.push(tint(g, '#e8c060')); };
    for (const sx of [-1, 1]) {
      const a = Math.PI * 0.27 * sx, sa = Math.sin(a), ca = Math.cos(a);
      rod(sa * 2.42, 0.5, -0.9 + ca * 2.42, 0, 3.9, -0.9);
      rod(sa * 2.44, 0.0, -0.9 + ca * 2.44, sa * 2.44, 0.9, -0.9 + ca * 2.44);
    }
    // a rug at the door, and cushions inside
    { const rg = new THREE.CylinderGeometry(1.3, 1.3, 0.02, 16); rg.scale(1, 1, 0.65); rg.translate(0, 0.012, 0.4); soft.push(tint(rg, '#7a3a5a')); }
    for (const [cx, cz, c] of [[-0.9, -1.6, '#c84a8a'], [0.85, -1.7, '#4a8ac8'], [0.1, -2.3, '#e0a040']]) { const cu = new THREE.SphereGeometry(0.32, 10, 6); cu.scale(1, 0.4, 1); cu.translate(cx, 0.13, cz); soft.push(tint(cu, c)); }
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, h = 1.2 + (k % 3) * 0.7, r = 2.4 * (1 - (h - 0.5) / 3.4) + 0.03; const s = new THREE.OctahedronGeometry(0.07); s.translate(Math.cos(a) * r, h, -0.9 + Math.sin(a) * r); glow.push(s); }
    solid.push(cyl(0.45, 0.35, 0.75, 10, 0, 0.38, 0.1, '#2a1e3a'), cyl(0.55, 0.55, 0.06, 12, 0, 0.78, 0.1, '#4a3a5a'));
    const ball = new THREE.SphereGeometry(0.22, 16, 12); ball.translate(0, 1.02, 0.1); glow.push(tint(ball, '#e2c8ff'));
    solid.push(cyl(0.12, 0.16, 0.08, 8, 0, 0.84, 0.1, '#c8a050'));
    // a lantern hanging at the door
    const ln = new THREE.SphereGeometry(0.16, 8, 6); ln.translate(1.1, 2.0, 0.55); glow.push(ln);
    return { solid, glow, cloth, soft, sign: [0, 3.0, 0.75, 2.4, 0.5] };
  }
  // the counter, the back wall with shelves, corner posts and a sloping awning
  solid.push(box(3.3, 1.0, 0.9, 0, 0.5, 0.4, wood), box(3.4, 0.07, 1.0, 0, 1.03, 0.4, '#8a7a82'));
  solid.push(box(3.6, 2.5, 0.22, 0, 1.25, -2.0, '#4a4256'));
  for (const sy of [1.2, 1.8]) solid.push(box(3.2, 0.06, 0.4, 0, sy, -1.78, '#6a5a6a'));
  for (const sx of [-1.75, 1.75]) for (const sz of [-1.95, 0.85]) solid.push(cyl(0.05, 0.05, 2.7, 6, sx, 1.35, sz, metal));
  solid.push(box(3.0, 0.18, 1.3, 0, 0.09, -1.1, '#5a4a52'));   // the step behind the counter
  { const a = new THREE.BoxGeometry(3.9, 0.08, 3.6); a.rotateX(0.13); a.translate(0, 2.78, -0.5); cloth.push(tint(a, col)); }
  { const e = new THREE.BoxGeometry(3.9, 0.12, 0.08); e.translate(0, 2.52, 1.3); glow.push(e); }
  // what each stall has on show
  if (kind === 0) {   // noodles: two big pots on burners, bowls, stools in front
    for (const sx of [-1.05, 1.05]) { solid.push(cyl(0.34, 0.3, 0.45, 12, sx, 1.3, -1.5, '#c8ccd8'), cyl(0.36, 0.36, 0.05, 12, sx, 1.53, -1.5, '#9a9eb0')); const f = new THREE.TorusGeometry(0.28, 0.04, 4, 14); f.rotateX(Math.PI / 2); f.translate(sx, 1.08, -1.5); glow.push(f); solid.push(box(0.66, 1.06, 0.62, sx, 0.53, -1.5, metal)); }
    for (let k = 0; k < 4; k++) solid.push(cyl(0.13, 0.09, 0.1, 10, -1.2 + k * 0.42, 1.12, 0.45, k % 2 ? '#ffffff' : '#ff9ac0'));
    for (const sx of [-1.0, 0.1, 1.2]) { solid.push(cyl(0.2, 0.2, 0.06, 10, sx, 0.62, 1.5, '#ff6aa0'), cyl(0.04, 0.05, 0.6, 5, sx, 0.3, 1.5, metal)); }
    for (let k = 0; k < 5; k++) { const l = new THREE.SphereGeometry(0.13, 8, 6); l.scale(1, 1.25, 1); l.translate(-1.6 + k * 0.8, 2.36, 1.25); glow.push(l); }
  } else if (kind === 1) {   // Rook's: scrap in heaps, tools on the wall, a half-built hoverboard on the counter
    solid.push(box(1.7, 0.08, 0.5, 0.2, 1.12, 0.35, '#2e3a5a'));
    const fin = new THREE.BoxGeometry(0.3, 0.05, 0.22); fin.translate(1.0, 1.13, 0.35); solid.push(tint(fin, '#ffb43a'));
    { const s = new THREE.BoxGeometry(1.5, 0.03, 0.06); s.translate(0.2, 1.17, 0.12); glow.push(s); }
    for (let k = 0; k < 7; k++) solid.push(box(0.3 + R() * 0.4, 0.15 + R() * 0.2, 0.3 + R() * 0.4, -1.1 + R() * 0.5, 0.1 + k * 0.12, -1.0 + R() * 0.4, k % 2 ? '#8a8e9e' : '#b98a4e'));
    for (let k = 0; k < 4; k++) { const w = new THREE.BoxGeometry(0.06, 0.45, 0.04); w.rotateZ(-0.3 + k * 0.2); w.translate(-1.1 + k * 0.6, 1.85, -1.86); solid.push(tint(w, '#c8ccd8')); }
    const wr = new THREE.TorusGeometry(0.22, 0.06, 6, 12, Math.PI * 1.6); wr.translate(0, 3.25, 1.36); glow.push(wr);
  } else if (kind === 2) {   // holo trinkets: little glowing cubes and spheres on the shelves, a hologram above (made at runtime)
    for (let k = 0; k < 8; k++) { const g = k % 2 ? new THREE.BoxGeometry(0.16, 0.16, 0.16) : new THREE.SphereGeometry(0.1, 8, 6); g.translate(-1.3 + k * 0.37, k < 4 ? 1.32 : 1.92, -1.78); glow.push(g); }
    for (let k = 0; k < 4; k++) { const g = new THREE.OctahedronGeometry(0.1); g.translate(-0.9 + k * 0.6, 1.15, 0.4); glow.push(g); }
  } else if (kind === 4) {   // flowers: pots of real flowers, the last in the city
    for (let k = 0; k < 9; k++) {
      const x = -1.4 + (k % 5) * 0.7, z = k < 5 ? 0.45 : -1.75, y = k < 5 ? 1.06 : 1.24;
      solid.push(cyl(0.14, 0.1, 0.22, 8, x, y + 0.11, z, '#b0603a'));
      const b = new THREE.SphereGeometry(0.18, 8, 6); b.scale(1, 0.8, 1); b.translate(x, y + 0.36, z); cloth.push(tint(b, '#4fa84a'));
      for (let f = 0; f < 3; f++) { const p = new THREE.SphereGeometry(0.06, 6, 4); p.translate(x + Math.cos(f * 2.1 + k) * 0.11, y + 0.46, z + Math.sin(f * 2.1 + k) * 0.11); cloth.push(tint(p, ['#ff7ab8', '#ffd25a', '#ffffff', '#b48cff'][(k + f) % 4])); }
    }
  } else if (kind === 5) {   // bubble tea: cups of every colour, a big cup on the roof
    for (let k = 0; k < 6; k++) { solid.push(cyl(0.08, 0.065, 0.24, 8, -1.2 + k * 0.48, 1.18, 0.45, ['#e8c8ff', '#ffd8a8', '#c8ffd8', '#ffc8e0', '#c8e8ff', '#fff0c0'][k])); solid.push(cyl(0.012, 0.012, 0.18, 4, -1.17 + k * 0.48, 1.36, 0.45, '#ff6aa0')); }
    const cup = new THREE.CylinderGeometry(0.4, 0.3, 0.9, 12); cup.translate(1.1, 3.3, -0.9); glow.push(cup);
  } else if (kind === 6) {   // skewers: a long grill glowing orange on the counter, skewers on it
    solid.push(box(2.6, 0.18, 0.5, 0, 1.12, 0.3, '#2a2a30'));
    { const g = new THREE.BoxGeometry(2.4, 0.03, 0.4); g.translate(0, 1.22, 0.3); glow.push(g); }
    for (let k = 0; k < 9; k++) { const s = new THREE.CylinderGeometry(0.015, 0.015, 0.6, 4); s.rotateX(Math.PI / 2); s.translate(-1.1 + k * 0.28, 1.27, 0.3); solid.push(tint(s, '#d8c8a0')); for (let b = 0; b < 3; b++) solid.push(box(0.08, 0.08, 0.1, -1.1 + k * 0.28, 1.27, 0.15 + b * 0.15, b % 2 ? '#a0402a' : '#e0a040')); }
  } else if (kind === 7) {   // parts: crates of bits and pieces
    for (let k = 0; k < 4; k++) { solid.push(box(0.7, 0.45, 0.6, -1.2 + k * 0.8, 1.27, 0.38, '#6a6058')); for (let b = 0; b < 4; b++) solid.push(box(0.12, 0.08, 0.12, -1.38 + k * 0.8 + (b % 2) * 0.3, 1.53, 0.28 + (b > 1 ? 0.2 : 0), b % 2 ? '#c8ccd8' : '#ffb43a')); }
    for (let k = 0; k < 6; k++) solid.push(box(0.4, 0.3, 0.3, -1.3 + k * 0.52, 1.37, -1.78, k % 2 ? '#7a8090' : '#5a6070'));
  }
  return { solid, glow, cloth, sign: [0, 3.25, 1.28, 3.2, 0.66] };
}

// ---------- Lumen Row ----------
const ROW = [   // [sign/kind, awning colour] on each side of the lane (north row, then south row)
  [[0, '#ff6aa0'], [2, '#5ee0ff'], [4, '#7cff9a'], [3, '#3a2266']],
  [[1, '#ffb43a'], [5, '#b48cff'], [6, '#ffd25a'], [7, '#7a9aff']]
];
export function buildLumenRow(scene, cols) {
  // the street: the east–west street nearest the market's heart, between a side street and an avenue
  const M = T.P.market, kz = Math.round((M.z - T.GZ0) / T.GRID), z0 = T.GZ0 + kz * T.GRID;
  const kx = Math.floor((M.x - T.GX0) / T.GRID), xa = T.GX0 + kx * T.GRID, xb = xa + T.GRID;
  const x0 = xa + 26, step = (xb - xa - 26 - 26) / 3, OFF = 6.4;
  const solid = [], glow = [], cloth = [], soft = [], signs = [], stalls = [], holos = [], steam = [];
  ROW.forEach((row, side) => row.forEach(([kind, col], i) => {
    const sd = side ? 1 : -1, x = x0 + i * step, z = z0 + sd * OFF, gy = T.height(x, z), ry = sd > 0 ? Math.PI : 0;
    const P = stallParts(kind, col);
    solid.push(...into(P.solid, x, gy, z, ry)); glow.push(...into(P.glow, x, gy, z, ry)); cloth.push(...into(P.cloth, x, gy, z, ry)); if (P.soft) soft.push(...into(P.soft, x, gy, z, ry));
    { const [sx, sy, sz, w, h] = P.sign, g = signGeo(kind, w, h); g.rotateX(-0.12); g.translate(sx, sy, sz); g.rotateY(ry); g.translate(x, gy, z); signs.push(g); }
    // what Sprig and the people bump into: the counter and the back wall (or the tent)
    const f = (lz) => [x + Math.sin(ry) * lz, z + Math.cos(ry) * lz];
    if (kind === 3) {
      // the tent's wall all round except the door (posts close enough that nobody slips between them), and the table
      for (let k = 0; k <= 8; k++) { const a = Math.PI * (0.34 + k / 8 * 1.32), lx = Math.sin(a) * 2.15, lz = -0.9 + Math.cos(a) * 2.15; cols.cyl(x + Math.sin(ry) * lz + Math.cos(ry) * lx, z + Math.cos(ry) * lz - Math.sin(ry) * lx, 0.42, gy - 0.5, gy + 3.2); }
      const [tx, tz] = f(0.1); cols.cyl(tx, tz, 0.55, gy - 0.5, gy + 0.85);
    }
    else { const [cx, cz] = f(0.4); cols.box(cx, cz, 1.65, 0.45, ry, gy - 0.5, gy + 1.06); const [bx, bz] = f(-2.0); cols.box(bx, bz, 1.8, 0.12, ry, gy - 0.5, gy + 2.5); const [px, pz] = f(-1.1); cols.box(px, pz, 1.5, 0.65, ry, gy - 0.5, gy + 0.18); }
    // where the seller stands (behind the counter, in the tent) and where a customer stands
    const [px, pz] = kind === 3 ? f(-1.25) : f(-0.95), [qx, qz] = f(kind === 3 ? 1.6 : 2.0);
    stalls.push({ kind, x: px, z: pz, ry, front: { x: qx, z: qz, ry: ry + Math.PI }, name: SIGNS[kind][0] });
    if (kind === 2) holos.push([x, gy + 3.9, z]);
    if (kind === 0) for (const sx of [-1.05, 1.05]) { const [hx, hz] = f(-1.5); steam.push([hx + Math.cos(ry) * sx, gy + 1.6, hz - Math.sin(ry) * sx]); }
  }));
  clearAt((xa + xb) / 2, z0, 52, true);
  const sm = new THREE.Mesh(merge(solid), worldMat({ vc: true, wrap: 0.45, rim: 0.9 })); sm.castShadow = true; sm.receiveShadow = true; scene.add(sm);
  const cm = new THREE.Mesh(merge(cloth), worldMat({ vc: true, wrap: 0.6, double: true, rim: 1.2 })); cm.castShadow = true; scene.add(cm);
  if (soft.length) { const tm = new THREE.Mesh(merge(soft), worldMat({ vc: true, wrap: 0.35, double: true, rim: 0.15 })); tm.castShadow = true; scene.add(tm); }
  scene.add(new THREE.Mesh(merge(glow), nightGlowMat('#ffe0f0', { k: 1.7, day: 0.4 })));
  const smat = nightGlowMat('#ffffff', { k: 1.25, day: 0.55, double: true }); smat.map = signAtlas();
  scene.add(new THREE.Mesh(merge(signs), smat));
  // the hologram over the trinket stall: a slowly turning wire shape, cyan and pink
  const holo = new THREE.Group(); scene.add(holo);
  const hm = [new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), glowMat('#5ee0ff', { k: 1.6, add: true, opacity: 0.6 })), new THREE.Mesh(new THREE.TorusKnotGeometry(0.32, 0.06, 48, 6), glowMat('#ff6aa0', { k: 1.8, add: true, opacity: 0.7 }))];
  hm[0].material.wireframe = true;
  for (const [hx, hy, hz] of holos) { const g = new THREE.Group(); g.position.set(hx, hy, hz); g.add(hm[0].clone(), hm[1].clone()); holo.add(g); }
  // steam off the noodle pots: soft puffs that rise and fade, round and round
  const puffs = [], pm = new THREE.SpriteMaterial({ map: puffTex(), color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false });
  for (const s of steam) for (let k = 0; k < 5; k++) { const sp = new THREE.Sprite(pm.clone()); sp.userData = { s, ph: k / 5 }; scene.add(sp); puffs.push(sp); }
  return {
    x: (xa + xb) / 2, z: z0, x0: xa, x1: xb, stalls,
    update(t, dt) {
      for (const g of holo.children) { g.rotation.y = t * 0.8; g.children[1].rotation.x = t * 1.3; g.position.y += Math.sin(t * 1.6) * 0.002; }
      for (const p of puffs) { const k = (t * 0.35 + p.userData.ph) % 1, s = p.userData.s; p.position.set(s[0] + Math.sin(t + k * 6) * 0.15, s[1] + k * 1.6, s[2]); p.scale.setScalar(0.25 + k * 0.7); p.material.opacity = 0.32 * Math.sin(k * Math.PI); }
    }
  };
}

// a soft round puff of steam
export function puffTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- the yard in front of Kade Labs ----------
export function buildLabYard(scene, cols) {
  const L = T.P.labs, dx = L.x, dz = L.z + 38 + 9;   // just outside the dome's door
  const solid = [], glow = [], gy = T.height(dx, dz);
  // the workbench, to the door's left (looking out of it): a long table, a screen on an arm, tools, a cell half-taken apart
  const wx = dx - 9, wz = dz + 1.5;
  solid.push(box(3.6, 0.09, 1.3, wx, gy + 0.95, wz, '#dfe3ec'), box(3.4, 0.9, 0.08, wx, gy + 0.45, wz - 0.6, '#a8aec0'));
  for (const sx of [-1.7, 1.7]) for (const sz of [-0.55, 0.55]) solid.push(cyl(0.05, 0.05, 0.95, 6, wx + sx, gy + 0.47, wz + sz, '#7a8094'));
  solid.push(cyl(0.035, 0.035, 0.9, 6, wx - 1.2, gy + 1.4, wz - 0.4, '#7a8094'), box(0.9, 0.55, 0.05, wx - 1.2, gy + 1.95, wz - 0.35, '#2a2e3a'));
  { const s = new THREE.PlaneGeometry(0.8, 0.46); s.translate(wx - 1.2, gy + 1.95, wz - 0.32); glow.push(tint(s, '#6aff9a')); }
  for (let k = 0; k < 5; k++) solid.push(box(0.08 + k * 0.03, 0.05, 0.3, wx - 0.2 + k * 0.32, gy + 1.03, wz + 0.2, '#8a90a8'));
  { const c = new THREE.CylinderGeometry(0.14, 0.14, 0.42, 10); c.rotateZ(Math.PI / 2); c.translate(wx + 1.1, gy + 1.15, wz); glow.push(tint(c, '#7dffb0')); }
  cols.box(wx, wz, 1.85, 0.7, 0, gy - 0.5, gy + 1.0);
  // the cell rack, to the door's right: a frame of glowing green cells, some empty
  const rx = dx + 9, rz = dz + 0.5;
  solid.push(box(2.6, 2.2, 0.7, rx, gy + 1.1, rz - 0.15, '#c8ccd8'), box(2.4, 2.0, 0.5, rx, gy + 1.1, rz - 0.05, '#2a2e3a'));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { if ((r * 5 + c) % 4 === 3) continue; const g = new THREE.CylinderGeometry(0.13, 0.13, 0.45, 10); g.translate(rx - 0.9 + c * 0.45, gy + 0.55 + r * 0.6, rz + 0.12); glow.push(tint(g, '#7dffb0')); }
  cols.box(rx, rz - 0.15, 1.3, 0.35, 0, gy - 0.5, gy + 2.2);
  // a big screen on legs facing the yard: the city's eight Heartlines drawn on it
  const sx = dx + 3, sz = dz + 7.5;
  solid.push(box(4.4, 2.6, 0.18, sx, gy + 2.6, sz, '#2a2e3a'));
  for (const o of [-1.9, 1.9]) solid.push(cyl(0.07, 0.07, 1.4, 6, sx + o, gy + 0.7, sz, '#7a8094'));
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 150; const c = cv.getContext('2d');
  c.fillStyle = '#071a14'; c.fillRect(0, 0, 256, 150); c.strokeStyle = '#6aff9a'; c.shadowColor = '#6aff9a'; c.shadowBlur = 8; c.lineWidth = 3;
  c.beginPath(); c.arc(128, 75, 12, 0, TAU); c.stroke();
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.3, r = 55 + (k % 3) * 8; c.beginPath(); c.moveTo(128 + Math.cos(a) * 14, 75 + Math.sin(a) * 14); c.lineTo(128 + Math.cos(a) * r, 75 + Math.sin(a) * r * 0.85); c.stroke(); c.beginPath(); c.arc(128 + Math.cos(a) * r, 75 + Math.sin(a) * r * 0.85, 5, 0, TAU); c.fillStyle = '#c070ff'; c.fill(); }
  c.font = 'bold 15px Arial'; c.fillStyle = '#b8ffd0'; c.fillText('HEARTLINE GRID', 8, 18); c.fillText('POWER 0%', 180, 142);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 2.35), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  scr.position.set(sx, gy + 2.6, sz - 0.1); scr.rotation.y = Math.PI; scene.add(scr);
  const back = new THREE.Mesh(scr.geometry, scr.material); back.position.set(sx, gy + 2.6, sz + 0.1); scene.add(back);   // (the same picture on the street side)
  cols.box(sx, sz, 2.2, 0.15, 0, gy + 1.3, gy + 3.9); for (const o of [-1.9, 1.9]) cols.cyl(sx + o, sz, 0.12, gy - 0.5, gy + 1.4);
  // crates and a bench
  for (let k = 0; k < 4; k++) { const x = dx - 12 + (k % 2) * 1.1, z = dz + 5 + Math.floor(k / 2) * 1.0; solid.push(box(1, 0.8, 0.9, x, gy + 0.4 + (k > 1 && k % 2 ? 0.8 : 0), z, k % 2 ? '#c8ccd8' : '#a8b0c0')); }
  cols.box(dx - 11.45, dz + 5.5, 1.1, 1.0, 0, gy - 0.5, gy + 1.6);
  solid.push(box(2.4, 0.1, 0.6, dx + 10, gy + 0.48, dz + 6, '#e4e8f0'), box(2.4, 0.5, 0.08, dx + 10, gy + 0.8, dz + 6.3, '#e4e8f0'));
  for (const o of [-1, 1]) solid.push(box(0.1, 0.45, 0.5, dx + 10 + o, gy + 0.22, dz + 6, '#8a90a8'));
  cols.box(dx + 10, dz + 6, 1.2, 0.35, 0, gy - 0.5, gy + 0.55, { shelf: true });
  // the sign over the door
  { const g = signGeo(8, 5.6, 1.1); g.translate(dx, gy + 10.1 - 0.0, dz - 4.8); const m = nightGlowMat('#ffffff', { k: 1.3, day: 0.6 }); m.map = signAtlas(); scene.add(new THREE.Mesh(g, m)); }
  const sm = new THREE.Mesh(merge(solid), worldMat({ vc: true, wrap: 0.45, rim: 0.9 })); sm.castShadow = true; sm.receiveShadow = true; scene.add(sm);
  scene.add(new THREE.Mesh(merge(glow), glowMat('#ffffff', { k: 1.8, vc: true })));
  clearAt(dx, dz + 4, 18, true);
  const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  return {
    door: { x: dx, z: dz }, gy,
    spots: {
      vdoor: { x: dx + 2.6, z: dz + 2.2, ry: 0 },
      bench: { x: wx, z: wz + 1.2, ry: Math.PI },
      rack: { x: rx, z: rz + 1.1, ry: Math.PI },
      screen: { x: sx, z: sz - 1.6, ry: 0 },
      seat: { x: dx + 10, z: dz + 5.7, ry: Math.PI },
      crates: { x: dx - 10, z: dz + 3.2, ry: face(dx - 10, dz + 3.2, dx - 11.5, dz + 5.5) },
      inside: { x: dx, z: dz - 3.5, ry: 0 }
    },
    screen: { tex, cv, ctx: c, power: -1 },
    // the screen shows how many Heartlines are lit
    setPower(n) {
      const S = this.screen; if (S.power === n) return; S.power = n;
      c.fillStyle = '#0d2b24'; c.fillRect(0, 0, 256, 150); c.lineWidth = 3; c.shadowBlur = 8;
      c.strokeStyle = '#6aff9a'; c.shadowColor = '#6aff9a'; c.beginPath(); c.arc(128, 75, 12, 0, TAU); c.stroke();
      for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.3, r = 55 + (k % 3) * 8, on = k < n; c.strokeStyle = on ? '#6aff9a' : '#a060e0'; c.shadowColor = c.strokeStyle; c.beginPath(); c.moveTo(128 + Math.cos(a) * 14, 75 + Math.sin(a) * 14); c.lineTo(128 + Math.cos(a) * r, 75 + Math.sin(a) * r * 0.85); c.stroke(); c.beginPath(); c.arc(128 + Math.cos(a) * r, 75 + Math.sin(a) * r * 0.85, 5, 0, TAU); c.fillStyle = on ? '#b8ffd0' : '#c070ff'; c.fill(); }
      c.shadowBlur = 0; c.font = 'bold 15px Arial'; c.fillStyle = '#b8ffd0'; c.fillText('HEARTLINE GRID', 8, 18); c.fillText('POWER ' + Math.round(n / 8 * 100) + '%', 168, 142);
      S.tex.needsUpdate = true;
    }
  };
}
