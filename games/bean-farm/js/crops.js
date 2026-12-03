// Crop models: 5 growth stages (seed, sprout, young, grown, ready) for every crop, each merged into one
// vertex-coloured geometry so a whole field is cheap to draw. Stage 4 shows the produce.
import { THREE, T, tint, place, merge } from './engine.js';
import { CROPS } from './data.js';

const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const sph = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h);
const cyl = (a, b, h, s = 6) => new THREE.CylinderGeometry(a, b, h, s);
const cone = (r, h, s = 7) => new THREE.ConeGeometry(r, h, s);
const leafGeo = (len, w) => { const g = sph(1, 8, 6); g.scale(w, 0.05 + w * 0.1, len); g.translate(0, 0, len * 0.9); return g; };
const shade = (hex, k) => { const c = new THREE.Color(hex), h = {}; c.getHSL(h); c.setHSL(h.h, h.s, Math.max(0, Math.min(1, h.l + k))); return '#' + c.getHexString(); };
const RAINBOW = ['#ff4d6d', '#ff9f1c', '#ffe14d', '#5ce07a', '#4dc3ff', '#9b6bff'];

// leaves fanning out from the middle: n leaves, length, upward tilt
function rosette(P, n, len, w, tilt, col, y = 0.05, twist = 0) {
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + twist, g = leafGeo(len, w);
    g.rotateX(-tilt); g.rotateY(a); g.translate(0, y, 0);
    P.push(tint(g, i % 2 ? col : shade(col, 0.06)));
  }
}
function fruitAt(P, kind, col, x, y, z, s = 1) {
  if (kind === 'long') { P.push(tint(place(new THREE.CapsuleGeometry(0.06 * s, 0.22 * s, 4, 8), x, y - 0.1 * s, z, 0.2, 0, 0.15), col)); return; }
  if (kind === 'egg') { P.push(tint(place(sph(0.13 * s, 10, 8), x, y - 0.12 * s, z, 0, 0, 0, 0.85, 1.35, 0.85), col)); P.push(tint(place(cone(0.07 * s, 0.08 * s, 6), x, y + 0.05 * s, z, Math.PI), '#4f8f3a')); return; }
  if (kind === 'bunch') { for (let i = 0; i < 10; i++) { const row = i < 4 ? 0 : i < 7 ? 1 : i < 9 ? 2 : 3, n = [4, 3, 2, 1][row], j = [0, 4, 7, 9][row], a = (i - j) / n * Math.PI * 2 + row; P.push(tint(place(sph(0.05 * s, 7, 5), x + Math.cos(a) * 0.055 * s * (n > 1 ? 1 : 0), y - row * 0.065 * s, z + Math.sin(a) * 0.055 * s * (n > 1 ? 1 : 0)), i % 3 ? col : shade(col, 0.1))); } P.push(tint(place(cyl(0.008 * s, 0.008 * s, 0.08 * s, 4), x, y + 0.06 * s, z), '#6a5a2a')); return; }
  P.push(tint(place(sph(0.11 * s, 10, 8), x, y, z), col));
}
// a five-pointed star (star fruit)
function starGeo(r) { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? r * 0.45 : r; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const g = new THREE.ExtrudeGeometry(sh, { depth: r * 0.5, bevelEnabled: true, bevelSize: r * 0.12, bevelThickness: r * 0.12, bevelSegments: 1 }); g.translate(0, 0, -r * 0.25); return g.index ? g : g; }
// little star speckles over a geometry's vertex colours (galaxy melon)
function speckle(g, seed) { const c = g.attributes.color, w = new THREE.Color('#ffffff'), b = new THREE.Color('#8fe8ff'); for (let i = 0; i < c.count; i++) { const h = Math.sin(i * 12.9898 + seed) * 43758.5453; const f = h - Math.floor(h); if (f > 0.93) { const q = f > 0.97 ? w : b; c.setXYZ(i, q.r, q.g, q.b); } } return g; }

export function cropGeo(id, stage) {
  const C = CROPS[id], P = [], L = C.leaf, col = C.col;
  const soil = '#6a4428';
  if (stage === 0) {
    P.push(tint(place(sph(0.28, 10, 6), 0, -0.12, 0, 0, 0, 0, 1, 0.45, 1), shade(soil, 0.05)));
    for (let i = 0; i < 3; i++) P.push(tint(place(sph(0.045, 6, 5), (i - 1) * 0.11, 0.0, (i % 2) * 0.06 - 0.03), '#e8d5a6'));
    return merge(P);
  }
  if (stage === 1) {
    P.push(tint(place(cyl(0.02, 0.025, 0.22), 0, 0.11, 0), L));
    for (const s of [-1, 1]) { const g = leafGeo(0.13, 0.08); g.rotateX(-0.5); g.rotateY(s * Math.PI / 2); g.translate(0, 0.2, 0); P.push(tint(g, shade(L, 0.08))); }
    return merge(P);
  }
  const k = stage === 2 ? 0.55 : 1;      // young plants are a smaller version
  switch (C.kind) {
    case 'root':
      rosette(P, stage === 2 ? 4 : 6, 0.32 * k + 0.1, 0.07, 1.0, L, 0.05);
      if (stage === 4 && C.tip) { P.push(tint(place(sph(0.15, 12, 10), 0, 0.1, 0, 0, 0, 0, 1, 0.9, 1), col)); P.push(tint(place(cone(0.05, 0.14, 6), 0, -0.04, 0, Math.PI), C.tip)); break; }
      if (stage === 4) { P.push(tint(place(cone(0.13, 0.3, 8), 0, 0.02, 0, Math.PI), col)); P.push(tint(place(cyl(0.135, 0.13, 0.05, 8), 0, 0.17, 0), shade(col, 0.08))); }
      break;
    case 'leafy':
      for (let r = 0; r < (stage === 2 ? 1 : 2); r++) rosette(P, 6, (0.24 - r * 0.07) * (k + 0.3), 0.16 - r * 0.03, 0.35 + r * 0.6, r ? shade(col, 0.08) : L, 0.04 + r * 0.06, r * 0.5);
      if (stage >= 3 && C.bumpy) { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.1 + (i % 2) * 0.03 : 0; P.push(tint(place(sph(0.085 * (k + 0.2) / 1.2 + 0.02, 8, 6), Math.sin(a) * r, 0.2 + (i ? 0 : 0.05), Math.cos(a) * r), stage === 4 ? (i % 2 ? col : shade(col, -0.05)) : shade(L, 0.15))); } break; }
      if (stage >= 3) P.push(tint(place(sph(0.16 * k + 0.04, 10, 8), 0, 0.17, 0, 0, 0, 0, 1, 0.85, 1), stage === 4 ? col : shade(col, -0.05)));
      break;
    case 'tuber':
      P.push(tint(place(ico(0.3 * k, 1), 0, 0.3 * k, 0, 0, 0, 0, 1, 0.8, 1), L));
      P.push(tint(place(ico(0.22 * k, 1), 0.18 * k, 0.22 * k, 0.1, 0, 0, 0, 1, 0.8, 1), shade(L, 0.07)));
      if (stage === 3) for (let i = 0; i < 4; i++) P.push(tint(place(sph(0.04, 6, 4), Math.sin(i * 1.6) * 0.24, 0.5, Math.cos(i * 1.6) * 0.24), '#ffffff'));
      if (stage === 4) for (let i = 0; i < 3; i++) P.push(tint(place(C.crystal ? new THREE.OctahedronGeometry(0.12) : sph(0.12, 8, 6), Math.sin(i * 2.1) * 0.28, 0.03, Math.cos(i * 2.1) * 0.28 + 0.1, 0, i, 0, 1.2, C.crystal ? 1.4 : 0.85, 1), C.crystal ? (i % 2 ? '#c8b0ff' : col) : col));
      break;
    case 'grain':
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, r = (i % 3) * 0.1, h = (0.5 + (i % 2) * 0.12) * k + 0.1, x = Math.sin(a) * r, z = Math.cos(a) * r;
        P.push(tint(place(cyl(0.012, 0.016, h), x, h / 2, z, Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12), stage === 4 ? '#d9c25a' : L));
        if (stage >= 3) P.push(tint(place(new THREE.CapsuleGeometry(0.035, 0.12, 3, 6), x, h + 0.06, z), stage === 4 ? col : shade(L, 0.12)));
      }
      break;
    case 'vine': {
      const H = 0.95 * k + 0.1;
      if (stage >= 3) P.push(tint(place(cyl(0.02, 0.02, H + 0.2), 0.12, (H + 0.2) / 2, -0.1), '#b98a5a'));
      for (let i = 0; i < 5; i++) { const y = 0.15 + i / 5 * H, a = i * 2.1; P.push(tint(place(ico(0.15 * (k + 0.2) * (1 - i * 0.08), 1), Math.sin(a) * 0.16, y, Math.cos(a) * 0.12, 0, 0, 0, 1, 0.65, 1), i % 2 ? L : shade(L, 0.08))); }
      if (stage === 3) for (let i = 0; i < 3; i++) P.push(tint(place(sph(0.05, 6, 4), Math.sin(i * 2) * 0.2, 0.4 + i * 0.2, Math.cos(i * 2) * 0.18), '#ffe680'));
      if (stage === 4) for (let i = 0; i < 4; i++) fruitAt(P, C.fruit, col, Math.sin(i * 2.3) * 0.22, 0.32 + i * 0.17 + (C.fruit === 'bunch' ? 0.12 : 0), Math.cos(i * 2.3) * 0.18 + 0.05, C.fruit === 'egg' ? 1.25 : C.fruit === 'bunch' ? 1.2 : 1);
      break; }
    case 'berry': {
      P.push(tint(place(ico(0.3 * k + 0.05, 1), 0, 0.22 * k, 0, 0, 0, 0, 1.15, 0.6, 1.15), L));
      rosette(P, 5, 0.22 * k + 0.05, 0.1, 0.4, shade(L, 0.08), 0.06);
      if (stage === 3) for (let i = 0; i < 5; i++) P.push(tint(place(sph(0.045, 6, 4), Math.sin(i * 1.3) * 0.26, 0.32, Math.cos(i * 1.3) * 0.26), '#ffffff'));
      if (stage === 4) for (let i = 0; i < 7; i++) {
        const a = i * 0.9, x = Math.sin(a) * 0.3, z = Math.cos(a) * 0.3, y = 0.2 + (i % 3) * 0.08, c = C.rainbow ? RAINBOW[i % 6] : col;
        if (id.includes('strawberry')) P.push(tint(place(cone(0.08, 0.15, 8), x, y, z, Math.PI), c)); else P.push(tint(place(sph(0.065, 8, 6), x, y, z), c));
      }
      break; }
    case 'bulb':
      for (let i = 0; i < 5; i++) { const a = i * 1.26, h = (0.55 + (i % 2) * 0.1) * k + 0.1; P.push(tint(place(cyl(0.025, 0.035, h), Math.sin(a) * 0.05, h / 2 + 0.05, Math.cos(a) * 0.05, Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25), L)); }
      if (stage >= 3) P.push(tint(place(sph(stage === 4 ? 0.2 : 0.12, 10, 8), 0, stage === 4 ? 0.12 : 0.04, 0, 0, 0, 0, 1, 0.9, 1), col));
      break;
    case 'stalk': {
      const H = 1.7 * k + 0.1;
      P.push(tint(place(cyl(0.04, 0.06, H), 0, H / 2, 0), shade(L, -0.05)));
      for (let i = 0; i < 4; i++) { const g = leafGeo(0.42 * k + 0.1, 0.07); g.rotateX(-0.25); g.rotateY(i * 1.7); g.translate(0, 0.25 + i * H * 0.2, 0); P.push(tint(g, i % 2 ? L : shade(L, 0.08))); }
      if (stage >= 3) P.push(tint(place(cone(0.06, 0.25, 5), 0, H + 0.1, 0), '#e8d07a'));
      if (stage === 4) for (const s of [-1, 1]) { P.push(tint(place(new THREE.CapsuleGeometry(0.075, 0.22, 4, 8), 0.12 * s, H * 0.55, 0.05, 0, 0, s * 0.35), col)); P.push(tint(place(cone(0.08, 0.2, 6), 0.17 * s, H * 0.55 + 0.17, 0.05, 0, 0, s * 0.35), '#9fcf5a')); }
      break; }
    case 'flower': {
      const H = 1.5 * k + 0.1;
      P.push(tint(place(cyl(0.03, 0.04, H), 0, H / 2, 0), L));
      for (let i = 0; i < 3; i++) { const g = leafGeo(0.25, 0.1); g.rotateX(-0.3); g.rotateY(i * 2.1); g.translate(0, 0.3 + i * 0.25 * k, 0); P.push(tint(g, shade(L, i * 0.04))); }
      if (stage === 3) P.push(tint(place(sph(0.12, 8, 6), 0, H + 0.05, 0.03), shade(L, 0.12)));
      if (stage === 4) {
        const head = [];
        head.push(tint(place(cyl(0.17, 0.17, 0.06, 14), 0, 0, 0, Math.PI / 2), C.glow ? '#7a8acf' : '#6a3a1a'));
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; head.push(tint(place(sph(0.1, 6, 4), Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0, 0, 0, a, 1.6, 0.6, 0.4), C.glow ? (i % 2 ? '#ffffff' : col) : col)); }
        for (const g of head) { g.rotateX(-0.45); g.translate(0, H + 0.12, 0.06); P.push(g); }
      }
      break; }
    case 'gourd': {
      const S = C.giant ? 2.0 : 1;
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; P.push(tint(place(ico(0.17 * (k + 0.3), 1), Math.sin(a) * 0.35, 0.12, Math.cos(a) * 0.35, 0, 0, 0, 1, 0.5, 1), i % 2 ? L : shade(L, 0.08))); }
      P.push(tint(place(cyl(0.02, 0.02, 0.8, 4), 0, 0.05, 0, Math.PI / 2, 0.6), shade(L, -0.1)));
      if (stage >= 3) {
        const r = (stage === 4 ? 0.36 : 0.17) * S, wm = !!C.stripes;
        const g = sph(r, 16, 10); g.scale(wm ? 1.25 : 1.2, wm ? 0.85 : 0.82, wm ? 0.95 : 1.2);
        // pumpkin ribs: bulge every 8th sector
        if (!wm && !C.galaxy) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), b = 1 + Math.cos(a * 8) * 0.05; p.setX(i, x * b); p.setZ(i, z * b); } g.computeVertexNormals(); }
        g.translate(0, r * 0.75, 0.05);
        const gc = tint(g, stage === 4 ? col : shade(L, 0.08));
        if (C.galaxy && stage === 4) speckle(gc, 3);
        if (wm && stage === 4) { const c = gc.attributes.color, p = gc.attributes.position, dk = new THREE.Color('#1f6a2a'); for (let i = 0; i < p.count; i++) if (Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 7) > 0.4) c.setXYZ(i, dk.r, dk.g, dk.b); }
        P.push(gc);
        if (stage === 4 && !wm) P.push(tint(place(cyl(0.04 * S, 0.06 * S, 0.16 * S, 6), 0, r * 1.45, 0.05, 0.2), C.galaxy ? '#2a1a5a' : '#5a7a2a'));
      }
      break; }
    case 'pineapple': {
      // a spiky rosette, then a big fruit with a diamond skin and a leafy crown
      for (let i = 0; i < 10; i++) { const g = leafGeo((0.36 + (i % 2) * 0.1) * k + 0.08, 0.05); g.rotateX(-0.75 - (i % 3) * 0.15); g.rotateY(i * 0.63); g.translate(0, 0.04, 0); P.push(tint(g, i % 2 ? L : shade(L, 0.08))); }
      if (stage >= 3) {
        const r = stage === 4 ? 0.17 : 0.09, g = sph(r, 12, 10); g.scale(1, 1.45, 1); g.translate(0, 0.2 + r * 1.3, 0);
        const fc = tint(g, stage === 4 ? col : shade(L, 0.1));
        if (stage === 4) { const c = fc.attributes.color, p = fc.attributes.position, dk = new THREE.Color(shade(col, -0.22)); for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i); if (Math.sin(a * 6 + y * 30) * Math.sin(a * 6 - y * 30) > 0.55) c.setXYZ(i, dk.r, dk.g, dk.b); } }
        P.push(fc);
        for (let i = 0; i < 7; i++) { const g2 = leafGeo(0.14 + (i % 2) * 0.05, 0.04); g2.rotateX(-1.15); g2.rotateY(i * 0.9); g2.translate(0, 0.2 + r * 2.7, 0); P.push(tint(g2, shade(L, 0.05))); }
      }
      break; }
    case 'tree': {
      // a small fruit tree (or a palm): trunk, a leafy crown, fruit when ripe
      const H = (C.palm ? 1.9 : 1.35) * k + 0.15, trunk = C.palm ? '#a8794a' : '#8a5a32';
      if (C.palm) {
        for (let i = 0; i < 5; i++) { const y0 = i / 5 * H; P.push(tint(place(cyl(0.07 - i * 0.006, 0.08 - i * 0.006, H / 5 + 0.02, 7), i * i * 0.008, y0 + H / 10, 0), i % 2 ? trunk : shade(trunk, -0.06))); }
        for (let i = 0; i < 7; i++) { const g = leafGeo(0.75 * k + 0.12, 0.12); g.rotateX(0.35); g.rotateY(i / 7 * Math.PI * 2); g.translate(0.13, H + 0.02, 0); P.push(tint(g, i % 2 ? L : shade(L, 0.08))); }
        if (stage === 4) for (let i = 0; i < 3; i++) { const a = i * 2.1; P.push(tint(place(sph(0.1, 9, 7), 0.13 + Math.cos(a) * 0.1, H - 0.08, Math.sin(a) * 0.1), col)); }
      } else {
        P.push(tint(place(cyl(0.06, 0.09, H, 7), 0, H / 2, 0), trunk));
        const cr = 0.42 * k + 0.12;
        for (let i = 0; i < 4; i++) { const a = i * 1.7; P.push(tint(place(ico(cr * (i ? 0.72 : 1), 1), i ? Math.sin(a) * cr * 0.6 : 0, H + (i ? 0.05 : 0.2), i ? Math.cos(a) * cr * 0.6 : 0), i % 2 ? L : shade(L, 0.07))); }
        if (stage === 3) for (let i = 0; i < 6; i++) { const a = i * 1.05; P.push(tint(place(sph(0.04, 6, 4), Math.sin(a) * cr * 0.95, H + 0.15 + (i % 2) * 0.15, Math.cos(a) * cr * 0.95), '#ffffff')); }
        if (stage === 4) for (let i = 0; i < 7; i++) {
          const a = i * 0.9 + 0.3, y = H + 0.05 + (i % 3) * 0.14, x = Math.sin(a) * cr * 0.98, z = Math.cos(a) * cr * 0.98;
          if (C.star) P.push(tint(place(starGeo(0.1), x, y, z, 0, a, 0.3), i % 2 ? col : shade(col, 0.08)));
          else { P.push(tint(place(sph(0.085, 9, 7), x, y, z), i % 2 ? col : shade(col, -0.06))); P.push(tint(place(cyl(0.008, 0.008, 0.06, 4), x, y + 0.09, z), '#5a3a1a')); }
        }
      }
      break; }
    case 'cactus': {
      // dragon fruit: a ribbed cactus with arms and pink scaly fruit
      const H = 0.95 * k + 0.12, rib = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), b = 1 + Math.cos(a * 6) * 0.12; p.setX(i, x * b); p.setZ(i, z * b); } g.computeVertexNormals(); return g; };
      P.push(tint(place(rib(cyl(0.11, 0.13, H, 18)), 0, H / 2, 0), L));
      P.push(tint(place(sph(0.11, 12, 8), 0, H, 0, 0, 0, 0, 1.12, 0.7, 1.12), shade(L, 0.05)));
      if (stage >= 3) for (const sd of [-1, 1]) { P.push(tint(place(rib(cyl(0.07, 0.08, 0.24, 14)), 0.17 * sd, H * 0.5, 0, 0, 0, sd * 1.3), L)); P.push(tint(place(rib(cyl(0.065, 0.07, 0.3, 14)), 0.28 * sd, H * 0.5 + 0.2, 0), shade(L, -0.04))); }
      if (stage === 4) for (const [x, y] of [[0, H + 0.12], [0.28, H * 0.5 + 0.43], [-0.28, H * 0.5 + 0.43]]) { P.push(tint(place(sph(0.1, 10, 8), x, y, 0.02, 0, 0, 0, 0.95, 1.2, 0.95), col)); for (let j = 0; j < 4; j++) P.push(tint(place(cone(0.03, 0.09, 4), x + Math.cos(j * 1.57) * 0.08, y + 0.02, Math.sin(j * 1.57) * 0.08 + 0.02, 0, 0, (j % 2 ? 1 : -1) * 0.8), '#7ad04a')); }
      break; }
  }
  return merge(P);
}

const cache = new Map();
export function getCropGeo(id, stage) {
  const k = id + stage;
  if (!cache.has(k)) cache.set(k, cropGeo(id, stage));
  return cache.get(k);
}
// a small model of the produce, for the harvest pop and icons
export function produceModel(id) {
  const C = CROPS[id], P = [];
  if (!C) return null;
  if (C.kind === 'root') { P.push(tint(place(cone(0.14, 0.42, 8), 0, -0.1, 0, Math.PI), C.col)); rosette(P, 4, 0.18, 0.05, 1.2, C.leaf, 0.1); }
  else if (C.kind === 'leafy') { P.push(tint(sph(0.2, 10, 8), C.col)); rosette(P, 5, 0.16, 0.12, 0.2, C.leaf, -0.05); }
  else if (C.kind === 'tuber') P.push(tint(place(C.crystal ? new THREE.OctahedronGeometry(0.2) : sph(0.18, 10, 8), 0, 0, 0, 0, 0, 0, 1.2, 0.9, 1), C.col));
  else if (C.kind === 'grain') { for (let i = 0; i < 5; i++) P.push(tint(place(new THREE.CapsuleGeometry(0.04, 0.3, 3, 6), (i - 2) * 0.05, 0, 0, 0, 0, (i - 2) * 0.15), C.col)); }
  else if (C.kind === 'vine') fruitAt(P, C.fruit, C.col, 0, 0.08, 0, 1.7);
  else if (C.kind === 'berry') { if (id.includes('strawberry')) P.push(tint(place(cone(0.15, 0.28, 8), 0, 0, 0, Math.PI), C.rainbow ? '#ff5ac8' : C.col)); else for (let i = 0; i < 3; i++) P.push(tint(place(sph(0.1, 8, 6), (i - 1) * 0.12, 0, (i % 2) * 0.08), C.col)); }
  else if (C.kind === 'bulb') P.push(tint(place(sph(0.2, 10, 8), 0, 0, 0, 0, 0, 0, 1, 0.9, 1), C.col));
  else if (C.kind === 'stalk') P.push(tint(place(new THREE.CapsuleGeometry(0.1, 0.3, 4, 8), 0, 0, 0, 0, 0, 0.3), C.col));
  else if (C.kind === 'flower') { P.push(tint(place(cyl(0.12, 0.12, 0.05, 12), 0, 0, 0, Math.PI / 2), '#6a3a1a')); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; P.push(tint(place(sph(0.07, 6, 4), Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0, 0, 0, a, 1.6, 0.6, 0.4), C.col)); } }
  else if (C.kind === 'gourd') { const g = sph(C.giant ? 0.42 : 0.26, 14, 10); g.scale(1.2, 0.85, 1.2); const t = tint(g, C.col); if (C.galaxy) speckle(t, 3); P.push(t); }
  else if (C.kind === 'pineapple') { P.push(tint(place(sph(0.17, 10, 8), 0, 0, 0, 0, 0, 0, 1, 1.4, 1), C.col)); for (let i = 0; i < 6; i++) { const g = leafGeo(0.14, 0.04); g.rotateX(-1.1); g.rotateY(i); g.translate(0, 0.2, 0); P.push(tint(g, C.leaf)); } }
  else if (C.kind === 'tree') { if (C.star) P.push(tint(starGeo(0.2), C.col)); else { P.push(tint(sph(C.palm ? 0.2 : 0.17, 10, 8), C.col)); P.push(tint(place(cyl(0.012, 0.012, 0.1, 4), 0, 0.19, 0), '#5a3a1a')); } }
  else if (C.kind === 'cactus') P.push(tint(place(sph(0.17, 10, 8), 0, 0, 0, 0, 0, 0, 0.95, 1.2, 0.95), C.col));
  const m = new THREE.Mesh(merge(P), new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: T('#fff').gradientMap, emissive: new THREE.Color(C.glow || (C.gold ? '#6a4a00' : '#000')), emissiveIntensity: C.glow ? 0.6 : C.gold ? 0.4 : 0 }));
  m.castShadow = true;
  return m;
}
