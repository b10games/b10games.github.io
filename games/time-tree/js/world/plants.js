// The shapes of the plants and stones of the Magic Forest, each in a detailed version (close by) and a
// simple version (far away). Every shape is built from code once at the start and drawn many times.
// Leaves carry an "anchor" (the middle of their crown): in the Gloom the crowns shrink and wither towards
// it, and when a Root Shrine heals the land they grow back out.
import { THREE, blobGeo, tubeGeo, merge, place, tint, col, TAU } from '../core/engine.js';
import { rng } from '../core/noise.js';

// add the anchor attribute: [x, y, z, leaf?]
function anch(g, x, y, z, leaf) {
  const n = g.attributes.position.count, a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { a[i * 4] = x; a[i * 4 + 1] = y; a[i * 4 + 2] = z; a[i * 4 + 3] = leaf; }
  g.setAttribute('anchor', new THREE.BufferAttribute(a, 4)); return g;
}
function glowA(g, v) { const n = g.attributes.position.count; g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(n).fill(v), 1)); return g; }
// shade a crown: darker underneath and inside, lighter on top (fakes light passing through leaves)
function shadeCrown(g, cy, r, top, bottom) {
  const p = g.attributes.position, c = g.attributes.color, T = new THREE.Color(top), B = new THREE.Color(bottom), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const k = THREE.MathUtils.clamp((p.getY(i) - (cy - r)) / (2 * r), 0, 1); t.copy(B).lerp(T, Math.pow(k, 0.8)); c.setXYZ(i, t.r, t.g, t.b); }
  return g;
}
function trunk(pts, seg, color, leafTop) {
  const g = tint(tubeGeo(pts, seg), color);
  const t = pts[pts.length - 1];
  return anch(g, t[0], t[1], t[2], 0);
}
function crownBlob(x, y, z, r, seed, detail, top, bottom, ay, squash = 0.85) {
  const g = blobGeo(r, seed, detail, 0.38, squash, 1.7); g.translate(x, y, z);
  tint(g, top); shadeCrown(g, y, r, top, bottom);
  return anch(g, x * 0.3, ay ?? y - r * 0.3, z * 0.3, 1);
}

// ---------- trees ----------
function broadleaf(seed, o = {}) {
  const R = rng(seed), H = o.H || 7.5, near = !o.far;
  const top = o.top || '#7ccf4f', bottom = o.bottom || '#2f7a33', bark = o.bark || '#6b4a32';
  const parts = [];
  const lean = (R() - 0.5) * 0.6;
  const tp = [[0, -0.6, 0, 0.42], [lean * 0.2, H * 0.35, 0, 0.36], [lean * 0.6, H * 0.7, 0.1, 0.27], [lean, H, 0.05, 0.18]];
  parts.push(trunk(tp, near ? 7 : 5, bark));
  if (near) {
    // two or three branches reaching up into the crown
    for (let b = 0; b < 3; b++) {
      const a = R() * TAU, y0 = H * (0.45 + R() * 0.2);
      parts.push(trunk([[lean * 0.5, y0, 0, 0.16], [Math.cos(a) * 1.6, y0 + 1.2, Math.sin(a) * 1.6, 0.1], [Math.cos(a) * 2.4, y0 + 2.2, Math.sin(a) * 2.4, 0.05]], 5, bark));
    }
    const n = 5 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + R() * 0.6, d = i === 0 ? 0 : 1.6 + R() * 1.1;
      const r = i === 0 ? 2.6 + R() * 0.5 : 1.6 + R() * 0.9;
      parts.push(crownBlob(lean + Math.cos(a) * d, H + 0.4 + (i === 0 ? 0.8 : R() * 1.2 - 0.3), Math.sin(a) * d, r, seed * 7 + i, 1, top, bottom, H));
    }
  } else {
    parts.push(crownBlob(lean, H + 0.8, 0, 3.6, seed, 1, top, bottom, H, 0.8));
  }
  return merge(parts);
}
function conifer(seed, o = {}) {
  const R = rng(seed), H = o.H || 12, near = !o.far, parts = [];
  const top = o.top || '#3f9a5a', bottom = o.bottom || '#1d5a3c';
  parts.push(trunk([[0, -0.5, 0, 0.35], [0, H * 0.5, 0, 0.25], [0, H, 0, 0.08]], 6, '#5a3f2e'));
  const tiers = near ? 5 : 2;
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers, r = (1 - k) * 3.2 + 0.6, h = H * (0.25 + k * 0.62), ch = (near ? 2.6 : 4.5) * (1 - k * 0.4);
    const g = new THREE.ConeGeometry(r, ch * 1.4, near ? 9 : 6, 1); g.translate(0, h + ch * 0.4, 0);
    const p = g.attributes.position;
    for (let v = 0; v < p.count; v++) { const y = p.getY(v); if (y < h + ch * 0.2) { const a = Math.atan2(p.getZ(v), p.getX(v)); const w = 1 + 0.14 * Math.sin(a * 5 + seed + i); p.setX(v, p.getX(v) * w); p.setZ(v, p.getZ(v) * w); p.setY(v, y - 0.35 * Math.abs(Math.sin(a * 4 + i))); } }
    g.computeVertexNormals();
    tint(g, top); shadeCrown(g, h + ch * 0.4, ch, top, bottom);
    parts.push(anch(g, 0, h, 0, 1));
  }
  return merge(parts);
}
function birch(seed, o = {}) {
  const R = rng(seed), H = o.H || 9, near = !o.far, parts = [];
  parts.push(trunk([[0, -0.4, 0, 0.22], [0.2, H * 0.5, 0, 0.18], [-0.1, H, 0.1, 0.1]], near ? 6 : 4, '#e8e2d6'));
  if (near) {
    // dark marks on the white bark
    for (let i = 0; i < 5; i++) { const g = new THREE.BoxGeometry(0.46, 0.08, 0.46); g.translate(0.05, 1 + i * 1.3 + R(), 0); parts.push(anch(tint(g, '#3a3530'), 0, 0, 0, 0)); }
    for (let i = 0; i < 4; i++) { const a = R() * TAU, d = 0.6 + R() * 0.9; parts.push(crownBlob(Math.cos(a) * d, H * 0.7 + i * 0.9, Math.sin(a) * d, 1.3 + R() * 0.6, seed * 5 + i, 1, o.top || '#b7dc62', o.bottom || '#5d9a3a', H * 0.7, 1.2)); }
  } else parts.push(crownBlob(0, H * 0.85, 0, 2.2, seed, 1, o.top || '#b7dc62', o.bottom || '#5d9a3a', H * 0.7, 1.4));
  return merge(parts);
}
function giantwood(seed, o = {}) {
  // Whisperwood's big trees: thick, tall trunks with buttress roots and crowns high up
  const R = rng(seed), H = o.H || 24, near = !o.far, parts = [];
  const bark = '#5b4030';
  parts.push(trunk([[0, -1, 0, 1.25], [0.3, H * 0.3, 0, 0.95], [-0.2, H * 0.65, 0.3, 0.75], [0.2, H, 0, 0.5]], near ? 9 : 6, bark));
  if (near) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + R(); parts.push(trunk([[0, 2.6, 0, 0.55], [Math.cos(a) * 1.6, 0.6, Math.sin(a) * 1.6, 0.4], [Math.cos(a) * 2.8, -0.6, Math.sin(a) * 2.8, 0.25]], 5, '#4e3626')); }
  const n = near ? 7 : 2;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + R() * 0.5, d = i === 0 ? 0 : 2.8 + R() * 1.6;
    parts.push(crownBlob(Math.cos(a) * d, H + (i === 0 ? 1.8 : R() * 2 - 1), Math.sin(a) * d, (i === 0 ? 4.2 : 2.6 + R()) * (near ? 1 : 1.5), seed * 3 + i, 1, o.top || '#5fbf4d', o.bottom || '#1f5e33', H, 0.75));
  }
  return merge(parts);
}
function mushroomTree(seed, o = {}) {
  const R = rng(seed), H = o.H || 6, near = !o.far, parts = [];
  const cap = o.cap || '#e2557a', spot = o.spot || '#fff2c2';
  const stem = tubeGeo([[0, -0.3, 0, 0.55], [0.3, H * 0.5, 0, 0.42], [0, H, 0, 0.36]], near ? 9 : 6); tint(stem, '#f1e6cf'); anch(stem, 0, 0, 0, 0); parts.push(glowA(stem, 0));
  const c = new THREE.SphereGeometry(2.6, near ? 18 : 9, near ? 10 : 5, 0, TAU, 0, Math.PI * 0.5); c.scale(1, 0.62, 1); c.translate(0, H - 0.2, 0);
  tint(c, cap); anch(c, 0, H - 0.6, 0, 1); parts.push(glowA(c, 0.05));
  const under = new THREE.CircleGeometry(2.6, near ? 18 : 9); under.rotateX(Math.PI / 2); under.translate(0, H - 0.2, 0); tint(under, '#c99a7a'); anch(under, 0, H - 0.6, 0, 1); parts.push(glowA(under, 0));
  if (near) for (let i = 0; i < 9; i++) {
    const a = R() * TAU, el = 0.25 + R() * 1.1, r = 2.62;
    const s = new THREE.SphereGeometry(0.22 + R() * 0.16, 8, 6); s.scale(1, 0.45, 1);
    const x = Math.cos(a) * Math.cos(el) * r, y = Math.sin(el) * r * 0.62 + H - 0.2, z = Math.sin(a) * Math.cos(el) * r;
    s.lookAt(new THREE.Vector3(x, (y - H + 0.2) / 0.62, z)); s.translate(x, y, z);
    tint(s, spot); anch(s, 0, H - 0.6, 0, 1); parts.push(glowA(s, 0.9));
  }
  return merge(parts);
}
function deadTree(seed, o = {}) {
  const R = rng(seed), H = o.H || 7, parts = [], near = !o.far;
  parts.push(trunk([[0, -0.5, 0, 0.38], [0.4, H * 0.4, 0.2, 0.28], [-0.3, H * 0.75, -0.2, 0.18], [0.3, H, 0.1, 0.06]], 6, '#3e3340'));
  const nb = near ? 5 : 2;
  for (let i = 0; i < nb; i++) {
    const a = R() * TAU, y = H * (0.4 + R() * 0.5), l = 1.5 + R() * 2;
    parts.push(trunk([[0, y, 0, 0.12], [Math.cos(a) * l * 0.6, y + l * 0.5, Math.sin(a) * l * 0.6, 0.07], [Math.cos(a + 0.5) * l, y + l * 0.6 + R(), Math.sin(a + 0.5) * l, 0.02]], 4, '#3a2f3a'));
  }
  return merge(parts);
}

// ---------- small plants and stones ----------
function bush(seed, o = {}) {
  const R = rng(seed), parts = [], near = !o.far, n = near ? 4 : 1;
  for (let i = 0; i < n; i++) { const a = R() * TAU, d = i ? 0.5 + R() * 0.4 : 0; parts.push(crownBlob(Math.cos(a) * d, 0.6 + R() * 0.2, Math.sin(a) * d, 0.8 + R() * 0.3, seed * 9 + i, 1, o.top || '#6fc24c', o.bottom || '#2c6b31', 0, 0.85)); }
  if (near && o.berries) for (let i = 0; i < 7; i++) { const a = R() * TAU, el = R() * 1.2; const s = new THREE.SphereGeometry(0.1, 6, 4); s.translate(Math.cos(a) * Math.cos(el) * 1.0, 0.6 + Math.sin(el) * 0.8, Math.sin(a) * Math.cos(el) * 1.0); parts.push(anch(tint(s, o.berries), 0, 0.4, 0, 1)); }
  return merge(parts);
}
function fern(seed) {
  const R = rng(seed), parts = [];
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU + R() * 0.4, l = 0.9 + R() * 0.5;
    const g = new THREE.PlaneGeometry(0.32, l, 1, 3); g.translate(0, l / 2, 0);
    const p = g.attributes.position; for (let v = 0; v < p.count; v++) { const y = p.getY(v); p.setZ(v, y * y * 0.45); p.setX(v, p.getX(v) * (1 - y / l * 0.85)); }
    g.rotateX(-0.6); g.rotateY(a); g.computeVertexNormals();
    tint(g, '#4ea844'); shadeCrown(g, 0.4, 0.5, '#7fd05a', '#2c6a2f'); parts.push(anch(g, 0, 0, 0, 1));
  }
  return merge(parts);
}
function rock(seed, o = {}) {
  const R = rng(seed), g = blobGeo(1, seed, o.far ? 0 : 1, 0.45, 0.65, 1.3, true);
  g.translate(0, 0.25, 0); tint(g, o.color || '#8f8c92');
  // moss on top
  const p = g.attributes.position, c = g.attributes.color, n = g.attributes.normal, base = new THREE.Color(o.color || '#8f8c92'), moss = new THREE.Color('#5e9a3e'), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const k = THREE.MathUtils.smoothstep(n.getY(i), 0.55, 0.85) * (o.moss ?? 0.8); t.copy(base).multiplyScalar(0.85 + R() * 0.3).lerp(moss, k); c.setXYZ(i, t.r, t.g, t.b); }
  return anch(g, 0, 0, 0, 0);
}
function flowers(seed, o = {}) {
  const R = rng(seed), parts = [], cols = o.cols || ['#ffffff', '#ffd84a', '#ff7eb6', '#b48cff', '#7ec8ff', '#ff9c55'];
  const n = o.far ? 4 : 9;
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, d = Math.sqrt(R()) * 1.3, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.32 + R() * 0.35;
    const stem = new THREE.CylinderGeometry(0.018, 0.022, h, 3); stem.translate(x, h / 2, z); parts.push(anch(tint(stem, '#4f9a3c'), x, 0, z, 1));
    const c = cols[(R() * cols.length) | 0];
    const head = o.far ? new THREE.OctahedronGeometry(0.12, 0) : new THREE.IcosahedronGeometry(0.1, 0);
    head.scale(1.3, 0.55, 1.3); head.translate(x, h + 0.02, z); parts.push(anch(tint(head, c), x, 0, z, 1));
    if (!o.far) { const ctr = new THREE.SphereGeometry(0.045, 5, 3); ctr.translate(x, h + 0.07, z); parts.push(anch(tint(ctr, '#ffcf3a'), x, 0, z, 1)); }
  }
  return merge(parts);
}
function reeds(seed) {
  const R = rng(seed), parts = [];
  for (let i = 0; i < 9; i++) {
    const a = R() * TAU, d = R() * 0.8, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 1.1 + R() * 0.9;
    const s = new THREE.CylinderGeometry(0.02, 0.035, h, 3); s.translate(x, h / 2, z); s.rotateZ((R() - 0.5) * 0.15); parts.push(anch(tint(s, '#6f9a3f'), x, 0, z, 1));
    if (R() < 0.5) { const c = new THREE.CapsuleGeometry(0.05, 0.22, 2, 4); c.translate(x, h + 0.05, z); parts.push(anch(tint(c, '#6b4428'), x, 0, z, 1)); }
  }
  return merge(parts);
}
function log(seed) {
  const R = rng(seed), g = tubeGeo([[-2.4, 0.35, 0, 0.36], [0, 0.4, 0.15, 0.4], [2.4, 0.33, 0, 0.32]], 8); tint(g, '#6a4b35');
  const ring = new THREE.CircleGeometry(0.33, 10); ring.rotateY(Math.PI / 2); ring.translate(2.4, 0.33, 0); tint(ring, '#c9a578');
  const moss = blobGeo(0.5, seed, 1, 0.3, 0.4); moss.translate(-0.6, 0.72, 0.05); tint(moss, '#5e9a3e');
  return anch(merge([g, ring, moss]), 0, 0, 0, 0);
}
function stump(seed) {
  const g = tubeGeo([[0, -0.3, 0, 0.65], [0, 0.4, 0, 0.55], [0, 0.75, 0, 0.5]], 9); tint(g, '#6a4b35');
  const top = new THREE.CircleGeometry(0.5, 10); top.rotateX(-Math.PI / 2); top.translate(0, 0.75, 0); tint(top, '#d1ad80');
  return anch(merge([g, top]), 0, 0, 0, 0);
}

// ---------- the kinds, with their colliders ----------
// r: trunk radius for collisions (x the instance scale), wind: sway at the top, H: height for the sway
// glowing crystals growing out of the ground (the Sky Isles' Crystal Hollows and windharp rocks)
function crystals(seed, o = {}) {
  const R = rng(seed), parts = [], cols = o.cols || ['#7ff3ff', '#b58cff', '#dffbff', '#8fd8ff'], n = o.far ? 3 : 7;
  for (let i = 0; i < n; i++) {
    const h = (i === 0 ? 2.8 : 0.8 + R() * 1.7) * (o.H || 1), w = h * (0.15 + R() * 0.06), sides = 6;
    const body = new THREE.CylinderGeometry(w * 0.8, w, h, sides, 1, true); body.translate(0, h / 2, 0);
    const tip = new THREE.ConeGeometry(w * 0.8, w * 2.4, sides, 1, true); tip.translate(0, h + w * 1.2, 0);
    const g = merge([body, tip]);
    const a = R() * TAU, lean = i === 0 ? 0.08 : 0.25 + R() * 0.45, d = i === 0 ? 0 : 0.25 + R() * 0.5;
    g.rotateZ(lean); g.rotateY(a); g.translate(Math.cos(a) * d, -0.15, Math.sin(a) * d);
    g.computeVertexNormals();
    tint(g, cols[i % cols.length]);
    parts.push(glowA(anch(g, 0, 0, 0, 0), 0.55 + R() * 0.35));
  }
  // a little rock they grow from
  const base = blobGeo(0.9, seed + 3, o.far ? 0 : 1, 0.4, 0.45, 1.3, true); base.translate(0, -0.1, 0); tint(base, '#8d8aa0');
  parts.push(glowA(anch(base, 0, 0, 0, 0), 0));
  return merge(parts);
}

export const KINDS = {
  oak:      { make: o => broadleaf(11, o), r: 0.42, wind: 0.35, H: 10, shadow: true, leaf: true },
  oak2:     { make: o => broadleaf(29, Object.assign({ H: 6.5, top: '#9bd85a', bottom: '#3d8a35' }, o)), r: 0.38, wind: 0.35, H: 9, shadow: true, leaf: true },
  autumn:   { make: o => broadleaf(43, Object.assign({ top: '#ffb347', bottom: '#c2512b', bark: '#5e4030' }, o)), r: 0.42, wind: 0.35, H: 10, shadow: true, leaf: true },
  blossom:  { make: o => broadleaf(57, Object.assign({ H: 6, top: '#ffd0e6', bottom: '#e0789f', bark: '#5d4038' }, o)), r: 0.38, wind: 0.3, H: 9, shadow: true, leaf: true },
  birch:    { make: o => birch(61, o), r: 0.22, wind: 0.4, H: 11, shadow: true, leaf: true },
  pine:     { make: o => conifer(71, o), r: 0.35, wind: 0.25, H: 14, shadow: true, leaf: true },
  giantwood:{ make: o => giantwood(83, o), r: 1.25, wind: 0.5, H: 30, shadow: true, leaf: true },
  mushroom: { make: o => mushroomTree(97, o), r: 0.5, wind: 0.05, H: 6, shadow: true, glow: true },
  mushroom2:{ make: o => mushroomTree(101, Object.assign({ H: 4.2, cap: '#7f6bff', spot: '#b7fff4' }, o)), r: 0.45, wind: 0.05, H: 5, shadow: true, glow: true },
  dead:     { make: o => deadTree(113, o), r: 0.38, wind: 0.08, H: 8, shadow: true },
  bush:     { make: o => bush(127, o), r: 0, wind: 0.12, H: 1.6, small: true, leaf: true },
  berrybush:{ make: o => bush(131, Object.assign({ berries: '#ff4d6d' }, o)), r: 0, wind: 0.12, H: 1.6, small: true, leaf: true },
  fern:     { make: o => fern(137), r: 0, wind: 0.18, H: 1.2, small: true, leaf: true, double: true, nofar: true },
  rock:     { make: o => rock(139, o), r: 0.9, wind: 0, H: 1, shadow: true, rock: true },
  rock2:    { make: o => rock(149, Object.assign({ color: '#a39a8f', moss: 0.5 }, o)), r: 0.9, wind: 0, H: 1, shadow: true, rock: true },
  flowers:  { make: o => flowers(151, o), r: 0, wind: 0.1, H: 0.7, small: true, nofar: true, flower: true },
  flowers2: { make: o => flowers(157, Object.assign({ cols: ['#ffffff', '#fff3a8', '#ffd84a'] }, o)), r: 0, wind: 0.1, H: 0.7, small: true, nofar: true, flower: true },
  reeds:    { make: o => reeds(163), r: 0, wind: 0.25, H: 2, small: true, nofar: true },
  log:      { make: o => log(167), r: 0, wind: 0, H: 1, shadow: true, nofar: true },
  stump:    { make: o => stump(173), r: 0.55, wind: 0, H: 1, shadow: true, nofar: true },
  // ---------- the Sky Isles (Year 0): a young, bright world ----------
  skyoak:   { make: o => broadleaf(203, Object.assign({ H: 7.5, top: '#b8f070', bottom: '#3f9d4a', bark: '#7a5a40' }, o)), r: 0.42, wind: 0.45, H: 10, shadow: true, leaf: true },
  sunbloom: { make: o => broadleaf(211, Object.assign({ H: 6.5, top: '#fff3b8', bottom: '#f0a63c', bark: '#7d5c3c' }, o)), r: 0.4, wind: 0.45, H: 9, shadow: true, leaf: true },
  skyblossom:{ make: o => broadleaf(223, Object.assign({ H: 6, top: '#fff0f8', bottom: '#f08cc4', bark: '#6c4c40' }, o)), r: 0.38, wind: 0.45, H: 9, shadow: true, leaf: true },
  cloudpine:{ make: o => conifer(229, Object.assign({ H: 11, top: '#86e0bc', bottom: '#2c7a68' }, o)), r: 0.35, wind: 0.35, H: 13, shadow: true, leaf: true },
  skyapple: { make: o => broadleaf(237, Object.assign({ H: 4.6, top: '#c2ec5e', bottom: '#5c9e38', bark: '#6e5038' }, o)), r: 0.34, wind: 0.4, H: 7, shadow: true, leaf: true },
  crystal:  { make: o => crystals(241, o), r: 0.6, wind: 0, H: 3, shadow: true, glow: true, rock: true },
  crystal2: { make: o => crystals(251, Object.assign({ cols: ['#ffd27a', '#ff9de2', '#fff3c4'], H: 0.8 }, o)), r: 0.5, wind: 0, H: 2.4, shadow: true, glow: true, rock: true }
};
// which kinds each age grows (each kind is two meshes, so an age only makes the ones it uses)
export const FOREST_KINDS = ['oak', 'oak2', 'autumn', 'blossom', 'birch', 'pine', 'giantwood', 'mushroom', 'mushroom2', 'dead', 'bush', 'berrybush', 'fern', 'rock', 'rock2', 'flowers', 'flowers2', 'reeds', 'log', 'stump'];
export const SKY_KINDS = ['skyoak', 'sunbloom', 'skyblossom', 'cloudpine', 'skyapple', 'birch', 'crystal', 'crystal2', 'bush', 'berrybush', 'fern', 'rock', 'rock2', 'flowers', 'flowers2', 'stump'];
