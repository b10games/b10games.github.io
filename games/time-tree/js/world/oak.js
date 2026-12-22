// The Firstday Oak (a thread of time). In Year 0 young Orin gives Sprig the first acorn the Time Tree ever
// dropped, and Sprig plants it in the Cradle, a ring of seven carved stones on Sunfield. The isles come down
// over the ages, so by Year 1,024 the same spot lies deep in Whisperwood, and the acorn has become the broadest
// tree in the forest: roots that have lifted the Cradle's stones up off the ground, great spreading limbs, a
// gold-green crown hung with acorns that glow like little suns, and shelf fungus winding up its trunk to the
// Acorn Loft on its first fork. By Year 12,000 it is the oldest living thing in Neon City, the heart of
// Rootwood Park, ringed with a lit rail and hung with lanterns. If the acorn was never planted, only the seven
// stones are there, in the forest and in the city.
import { THREE, worldMat, glowMat, blobGeo, tubeGeo, merge, tint, TAU, clamp } from '../core/engine.js';
import { rng } from '../core/noise.js';
import { paint, barkTrunk } from './landmarks.js';
import { nightGlowMat } from './city_mats.js';
import { P as FP } from './forest_terrain.js';

const V3 = THREE.Vector3;
// the same spot in all three ages: on Sunfield in Year 0, in Whisperwood in 1,024, in Rootwood Park in 12,000
// (the forest keeps the ground flat round it: forest_terrain.js)
export const OAK = { x: FP.oak.x, z: FP.oak.z };
// which way the way in faces in each age (towards where visitors come from: the Whisperwood road, the park's path)
const DOOR = { forest: 2.32, city: 2.82, sky: 2.6 };
const BARK_A = '#86643f', BARK_B = '#4c3524';
const STONE = {
  sky: ['#f1e8d2', '#cbbd9b', '#ffd66b'],      // freshly cut, runes of gold
  forest: ['#a3a190', '#6d7859', '#9dff9a'],   // grey and mossy, the runes a faint green
  city: ['#dcd6c8', '#a9a291', '#7ff0ff']      // cleaned and kept, the runes lit cyan
};
const SHELF_STEP = 1.7, SHELVES = 14, SHELF0 = 1.6;

// ---------- the Cradle's seven stones ----------
// a slim stone, rounded at the top (a blob pulled tall), with a leaf carved on its outer face
function stoneGeo(h, seed, cols) {
  const g = blobGeo(1, seed, 2, 0.16, 1, 1.3); g.scale(0.66, h / 2, 0.38); g.translate(0, h / 2 - 0.3, 0);
  return paint(g, cols[0], cols[1], 1.4, seed);
}
function runeGeo(h) {
  const pts = [], mid = [];
  for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU; pts.push([Math.sin(a) * 0.17, h * 0.6 + Math.cos(a) * 0.32, 0.36 + (1 - Math.abs(Math.cos(a))) * 0.02, 0.026]); }
  for (let i = 0; i <= 4; i++) { const t = i / 4; mid.push([0, h * 0.6 - 0.32 + t * 0.64, 0.38, 0.02]); }
  const one = merge([tubeGeo(pts, 4), tubeGeo(mid, 4)]);
  return merge([one, one.clone().rotateY(Math.PI)]);   // cut into both faces of the stone
}
// the Acorn Loft: one enormous bracket fungus, flat on top; underneath it sweeps back into the bark in pale ribs
// (tx, tz: from the loft's middle to the trunk's, at the loft's height)
function loftGeo(tx, tz) {
  const g = new THREE.CylinderGeometry(6.6, 6.6, 4, 48, 7), p = g.attributes.position, n = p.count, col = new Float32Array(n * 3);
  const TOP = new THREE.Color('#8f6e4c'), RIM = new THREE.Color('#c98a4a'), RIB = new THREE.Color('#f3dcae'), GAP = new THREE.Color('#b58752'), DEEP = new THREE.Color('#6b4a30'), t = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), u = (2 - y) / 4, rim = Math.hypot(x, z) > 6.3;
    if (u > 0.06) {
      const k = (u - 0.06) / 0.94, s = (1 - Math.pow(k, 0.65) * 0.82) * (1 + Math.sin(a * 5 + k * 3) * 0.035), q = Math.pow(k, 1.1);
      p.setXYZ(i, x * s + tx * q, y, z * s + tz * q);
      t.copy(Math.round(a / TAU * 48) & 1 ? RIB : GAP).lerp(DEEP, clamp(k * 1.15, 0, 1) * 0.75);
    } else t.copy(TOP).lerp(RIM, rim ? 0.55 : 0);
    col[i * 3] = t.r; col[i * 3 + 1] = t.g; col[i * 3 + 2] = t.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  return g;
}
const stoneMatrix = (s) => new THREE.Matrix4().compose(new V3(s.x, s.y, s.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(s.tilt || 0, s.ry, s.roll || 0, 'YXZ')), new V3(1, 1, 1));
function ringStones(R, r, gyAt) {
  const out = [];
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU + 0.3, x = Math.cos(a) * r, z = Math.sin(a) * r;
    out.push({ x, z, y: gyAt(x, z) - 0.1, ry: Math.atan2(x, z), h: 2.3 + R() * 0.8 + (i === 0 ? 0.5 : 0), tilt: 0 });
  }
  return out;
}

// a soft glowing disc (light pooling on the ground)
function glowDisc(r, color, k = 1) {
  const g = new THREE.CircleGeometry(r, 40), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const v = Math.pow(clamp(1 - Math.hypot(p.getX(i), p.getY(i)) / r, 0, 1), 1.8); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, glowMat(color, { k, add: true, opacity: 0.9, vc: true }));
}

// little floating motes of light (a soft dot texture, drifting)
let dotTex = null;
function dot() {
  if (dotTex) return dotTex;
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
  const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  return (dotTex = new THREE.CanvasTexture(c));
}
function motes(n, R, box, color, size) {
  const pos = new Float32Array(n * 3), base = [];
  for (let i = 0; i < n; i++) { const b = [box[0] + (R() - 0.5) * box[3] * 2, box[1] + R() * box[4], box[2] + (R() - 0.5) * box[3] * 2, R() * TAU, 0.4 + R()]; base.push(b); pos.set(b.slice(0, 3), i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color, size, map: dot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false;
  pts.userData.drift = (t) => {
    for (let i = 0; i < n; i++) { const b = base[i], s = b[4]; pos[i * 3] = b[0] + Math.sin(t * 0.3 * s + b[3]) * 2.2; pos[i * 3 + 1] = b[1] + Math.sin(t * 0.45 * s + b[3] * 2) * 1.6; pos[i * 3 + 2] = b[2] + Math.cos(t * 0.27 * s + b[3]) * 2.2; }
    g.attributes.position.needsUpdate = true;
  };
  return pts;
}

// a plaque with words on it (a canvas, drawn once)
function plaqueTex(title, lines) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#141a2c'; x.fillRect(0, 0, 512, 256);
  x.strokeStyle = '#7ff0ff'; x.lineWidth = 6; x.strokeRect(10, 10, 492, 236);
  x.fillStyle = '#e8fbff'; x.textAlign = 'center';
  x.font = 'bold 40px Georgia, serif'; x.fillText(title, 256, 78);
  x.font = '24px Georgia, serif'; lines.forEach((l, i) => x.fillText(l, 256, 128 + i * 36));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// ---------- the oak ----------
// built round (0, 0, 0) at the foot of the trunk; gyAt(x, z) is the ground's height there (in the same space).
// door: the side where the roots leave a way in to the trunk (and the shelves begin)
function buildOakParts(R, gyAt, o) {
  const parts = [], leafG = [], goldG = [], nutG = [], capG = [], shelfG = [], cyls = [], crown = [];
  // the trunk: wide and short, flaring into the roots, slowly leaning
  const tp = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12, y = -6 + t * 46; tp.push([Math.sin(t * 2.1 + 0.4) * 2.2 - 0.85, y, Math.cos(t * 1.6) * 1.8 - 1.8, 8.4 * (1 - t * 0.42) * (1 + 0.55 * Math.pow(1 - t, 5))]); }
  parts.push(paint(barkTrunk(tp, 32, 14, 0.18, 0.4), BARK_A, BARK_B, 0.11, 5));
  const at = (y) => { for (let i = 0; i < tp.length - 1; i++) if (y <= tp[i + 1][1]) { const a = tp[i], b = tp[i + 1], k = clamp((y - a[1]) / (b[1] - a[1]), 0, 1); return [a[0] + (b[0] - a[0]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k]; } const L = tp[tp.length - 1]; return [L[0], L[2], L[3]]; };
  // the trunk's colliders follow the bark: thin slices round its flared foot, long ones above.
  // (the 7th number is how far out the camera has to stay, past the bark's ridges)
  const slice = (y0, y1) => { const a = at(y0), b = at(y1); cyls.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.min(a[2], b[2]) * 0.95, y0, y1, false, Math.max(a[2], b[2]) * 1.09 + 0.35]); };
  for (let y = -8; y < 8; y++) slice(y, y + 1);
  for (let y = 8; y < 40; y += 4) slice(y, y + 4);
  // roots: seven great roots, low and broad, leaving a way in on the door side; each holds up a stone of the Cradle
  const lifted = [], door = o.door ?? 0;
  for (let i = 0; i < 7; i++) {
    const a = door + 1.04 + i * 0.72 + (R() - 0.5) * 0.12, L = 14 + R() * 10, pts = [];
    for (let k = 0; k <= 7; k++) {
      const t = k / 7, d = 7 + t * L, px = Math.cos(a + t * 0.16) * d, pz = Math.sin(a + t * 0.16) * d;
      pts.push([px, gyAt(px, pz) + 1.6 * Math.pow(1 - t, 1.5) + 0.2 - t * 1.0, pz, 3.0 * (1 - t) + 0.7]);
    }
    parts.push(paint(barkTrunk(pts, 12, 5, 0.18, 0.5), BARK_A, BARK_B, 0.12, i + 40));
    for (let k = 1; k < 7; k++) { const p = pts[k]; cyls.push([p[0], p[2], p[3] * 0.85, gyAt(p[0], p[2]) - 3, p[1] + p[3] * 0.75]); }
    const p = pts[3]; lifted.push({ x: p[0], y: p[1] + p[3] * 0.55, z: p[2], ry: Math.atan2(p[0], p[2]), tilt: 0.25 + R() * 0.3, roll: (R() - 0.5) * 0.3, h: 2.3 + R() * 0.8 });
  }
  // limbs: seven spreading out and up, then two climbing to the top of the crown (all above the Acorn Loft)
  const ends = [];
  for (let i = 0; i < 9; i++) {
    const up = i >= 7, a = up ? (i - 7) * Math.PI + 1.1 : i / 7 * TAU + R() * 0.4, y0 = up ? 40 : 33 + R() * 7, L = up ? 12 + R() * 5 : 28 + R() * 14;
    const rise = up ? 20 + R() * 5 : 9 + R() * 7, c0 = at(y0), pts = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8, d = 2 + t * L, aa = a + t * 0.22;
      pts.push([c0[0] + Math.cos(aa) * d, y0 + rise * Math.sin(t * Math.PI * (up ? 0.5 : 0.62)) + t * (up ? 4 : 5) - (up ? 0 : t * t * 6), c0[1] + Math.sin(aa) * d, (up ? 3.2 : 3.9) * (1 - t) + 0.6]);
    }
    parts.push(paint(barkTrunk(pts, 12, 5, 0.14, 0.45), BARK_A, BARK_B, 0.11, i + 60));
    ends.push(pts[8]);
    // a few twigs off the end
    for (let b = 0; b < 2; b++) { const e = pts[6], ba = a + (b ? 0.9 : -0.9), tw = []; for (let k = 0; k <= 3; k++) { const t = k / 3; tw.push([e[0] + Math.cos(ba) * t * 8, e[1] + t * 4, e[2] + Math.sin(ba) * t * 8, 1.1 * (1 - t) + 0.25]); } parts.push(tint(tubeGeo(tw, 6), BARK_B)); ends.push(tw[3]); }
  }
  // the crown: a broad low dome of leaf clusters, and more at the end of every limb and twig
  const C = new V3(-1, 53, -2), RX = 45, RY = 17, leaves = [];
  for (let i = 0; i < 66; i++) {
    const t = (i + 0.5) / 66, phi = Math.acos(1 - t * 1.18), th = i * 2.399963, r = 9.5 + R() * 6;
    leaves.push([C.x + Math.sin(phi) * Math.cos(th) * (RX - r * 0.4), C.y + Math.cos(phi) * (RY - r * 0.3), C.z + Math.sin(phi) * Math.sin(th) * (RX - r * 0.4), r, 2]);
  }
  for (const e of ends) leaves.push([e[0] + (R() - 0.5) * 8, e[1] + 3 + R() * 4, e[2] + (R() - 0.5) * 8, 7 + R() * 4.5, 1]);
  const tc = new THREE.Color();
  for (const [lx, ly, lz, r, det] of leaves) {
    const g = blobGeo(r, Math.floor(Math.abs(lx * 11 + lz * 3)) + 5, det, 0.3, 0.74, 1.4); g.translate(lx, ly, lz); tint(g, '#fff');
    const gold = R() < 0.2, A = new THREE.Color(gold ? '#fff09a' : '#cdee6c'), B = new THREE.Color(gold ? '#d8902a' : '#2c6c34');
    const p = g.attributes.position, c = g.attributes.color;
    for (let k = 0; k < p.count; k++) { const kk = clamp((p.getY(k) - (ly - r)) / (2 * r), 0, 1); tc.copy(B).lerp(A, Math.pow(kk, 0.7)); c.setXYZ(k, tc.r, tc.g, tc.b); }
    (gold ? goldG : leafG).push(g);
    crown.push([lx, lz, r, gold ? 1 : 0]);
  }
  // the acorns that glow: hung under the outer clusters
  const outer = leaves.filter(L => Math.hypot(L[0] - C.x, L[2] - C.z) > 16);
  for (let i = 0; i < 56; i++) {
    const L = outer[Math.floor(R() * outer.length)], ax = L[0] + (R() - 0.5) * L[3] * 0.9, az = L[2] + (R() - 0.5) * L[3] * 0.9, ay = L[1] - L[3] * (0.62 + R() * 0.15);
    const nut = new THREE.SphereGeometry(0.42, 7, 5); nut.scale(1, 1.3, 1); nut.translate(ax, ay, az); nutG.push(nut);
    const cap = new THREE.SphereGeometry(0.47, 7, 3, 0, TAU, 0, Math.PI * 0.5); cap.scale(1, 0.7, 1); cap.translate(ax, ay + 0.3, az); capG.push(tint(cap, '#6b4a2c'));
    const st = new THREE.CylinderGeometry(0.05, 0.05, 0.5, 4); st.translate(ax, ay + 0.75, az); capG.push(tint(st, '#5a3e26'));
  }
  // shelf fungus up the trunk to the Acorn Loft (in the forest, where anyone may climb): it starts in the way in
  // between the roots, one jump off the ground, and winds round as the trunk narrows
  let loft = null;
  if (o.shelves) {
    let a = door - 0.31;
    for (let s = 0; s < SHELVES; s++) {
      const y = SHELF0 + s * SHELF_STEP, [cx, cz, tr] = at(y), sr = 2.5 + R() * 0.4, d = tr * 0.9;
      const px = cx + Math.cos(a) * d, pz = cz + Math.sin(a) * d;
      // a half-disc with its flat side against the bark, its round side facing out
      const g = new THREE.CylinderGeometry(sr, sr * 0.8, 0.45, 14, 1, false, 0, Math.PI); g.rotateY(-a); g.translate(px, y, pz);
      const glowy = s % 5 === 3;
      shelfG.push(paint(g, glowy ? '#ffe9a0' : '#f0b46a', glowy ? '#e0a03a' : '#c9783e', 0.5, s));
      cyls.push([px + Math.cos(a) * sr * 0.45, pz + Math.sin(a) * sr * 0.45, sr * 0.6, y - 0.5, y + 0.22, true]);
      a += 0.5;
    }
    const ly = SHELF0 + SHELVES * SHELF_STEP, [cx, cz, tr] = at(ly), d = tr + 4.2, lx = cx + Math.cos(a) * d, lz = cz + Math.sin(a) * d;
    // (one more step up from the last shelf: its top is where the next shelf's would be)
    { const [tx, tz] = at(ly), plat = loftGeo(tx - lx, tz - lz); plat.translate(lx, ly + 0.22 - 2, lz); shelfG.push(plat); }
    const rim = new THREE.TorusGeometry(6.5, 0.28, 6, 40); rim.rotateX(Math.PI / 2); rim.translate(lx, ly + 0.17, lz); shelfG.push(tint(rim, '#c98a4a'));
    // little fungus caps round the loft's edge
    for (let k = 0; k < 9; k++) { const b = a + Math.PI * 0.35 + k / 9 * Math.PI * 1.3, q = new THREE.SphereGeometry(0.5 + R() * 0.3, 8, 4, 0, TAU, 0, Math.PI * 0.5); q.scale(1, 0.45, 1); q.translate(lx + Math.cos(b) * 6.1, ly + 0.17, lz + Math.sin(b) * 6.1); shelfG.push(tint(q, '#ffe9a0')); }
    cyls.push([lx, lz, 6.3, ly - 0.98, ly + 0.22, true]);
    loft = { x: lx, y: ly + 0.22, z: lz, a };
  }
  return { parts, leafG, goldG, nutG, capG, shelfG, cyls, crown, lifted, loft, ends, at, top: C.y + RY };
}

// ---------- one age's oak site ----------
// E: the age's world (scene, cols, groundAt); age: 'sky' | 'forest' | 'city'
// light from below, worked out once per corner: the lamps round its foot light the bark, and the lanterns hung
// between its limbs light the undersides of the limbs and the leaves (the 'glow' attribute, see worldMat)
function litFromBelow(g, foot, high, warm) {
  const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z) || 1, out = (n.getX(i) * x + n.getZ(i) * z) / r, dn = -n.getY(i);
    a[i] = foot * Math.exp(-Math.max(0, y) / 11) * (0.25 + 0.75 * clamp(out * 0.75 + dn * 0.5, 0, 1)) + high * Math.exp(-Math.pow((y - 24) / 13, 2)) * Math.exp(-r / 24) * clamp(dn * 0.75 + 0.3 + out * 0.15, 0, 1) * warm;
  }
  g.setAttribute('glow', new THREE.BufferAttribute(a, 1)); return g;
}
export class OakSite {
  constructor(E, age) {
    this.E = E; this.age = age; this.x = OAK.x; this.z = OAK.z; this.t = 0; this.door = DOOR[age];
    const x = this.x, z = this.z, gy = this.gy = E.groundAt(x, z), R = rng(1024 + age.length * 17);
    const gyAt = (lx, lz) => E.groundAt(x + lx, z + lz) - gy;
    this.root = new THREE.Group(); this.root.position.set(x, gy, z); E.scene.add(this.root);
    this.before = new THREE.Group(); this.after = new THREE.Group(); this.root.add(this.before, this.after);
    this.colsBefore = []; this.colsAfter = []; this.things = { before: [], after: [] };
    const SC = STONE[age], cyl = (list, c) => list.push(E.cols.cyl(x + c[0], z + c[1], c[2], gy + c[3], gy + c[4], c[5] ? { shelf: true } : c[6] ? { camR: c[6] } : undefined));
    const stoneMat = worldMat({ vc: true, wrap: 0.45 });
    this.runeK = age === 'sky' ? 1.7 : age === 'city' ? 1.4 : 0.9;
    // ---- the Cradle as it stands with nothing grown in it (in Year 0 it stays, round the sapling) ----
    {
      const ring = ringStones(R, age === 'sky' ? 5.2 : 5.6, gyAt), into = age === 'sky' ? this.root : this.before;
      const b = new THREE.Mesh(merge(ring.map((s, i) => stoneGeo(s.h, 11 + i * 7, SC).applyMatrix4(stoneMatrix(s)))), stoneMat); b.castShadow = b.receiveShadow = true; into.add(b);
      // each stone's rune is its own (in Year 0 they light up one by one as the acorn goes in)
      this.runePos = ring.map(s => { const l = Math.hypot(s.x, s.z) || 1; return new V3(x + s.x + s.x / l * 0.45, gy + s.y + s.h * 0.6, z + s.z + s.z / l * 0.45); });   // (where each rune is, for sparks)
      this.runes = ring.map(s => { const m = new THREE.Mesh(runeGeo(s.h).applyMatrix4(stoneMatrix(s)), glowMat(SC[2], { k: this.runeK })); into.add(m); return m; });
      const keep = age === 'sky' ? [] : this.colsBefore;
      for (const s of ring) cyl(keep, [s.x, s.z, 0.55, s.y - 0.5, s.y + s.h - 0.3]);
      if (age === 'sky') {
        // the bed in the middle: fresh dark earth ringed with little white and gold flowers
        const bed = new THREE.CylinderGeometry(2.1, 2.3, 0.4, 28); bed.translate(0, 0.05, 0); const fl = [];
        for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, f = new THREE.SphereGeometry(0.13, 6, 4); f.translate(Math.cos(a) * 2.45, 0.22, Math.sin(a) * 2.45); fl.push(tint(f, i % 3 ? '#ffffff' : '#ffe58a')); }
        const m = new THREE.Mesh(merge([paint(bed, '#5d4330', '#3d2a1e', 2, 3), ...fl]), worldMat({ vc: true, wrap: 0.5 })); m.receiveShadow = true; this.root.add(m);
      }
      this.pool = glowDisc(age === 'sky' ? 2.4 : 3.2, SC[2], age === 'sky' ? 0.5 : 0.35); this.pool.position.y = 0.32; into.add(this.pool);
      const mid = new V3(x, gy, z);
      if (age === 'forest') this.things.before.push({ id: 'oakstones', name: 'the Cradle Stones', verb: 'Look at', at: mid.clone(), pos: mid.clone().setY(gy + 1.2) });
      this.centre = mid;
    }
    if (age === 'sky') {
      this.sapling = this.buildSapling(); this.sapling.visible = false; this.root.add(this.sapling);
      this.lightRunes(0);
      return;
    }
    if (age === 'city') {
      // (the plaque stands beside the gate, not in it)
      this.fence(this.before, 8.6, 16, gyAt, this.colsBefore, 0.36);
      this.things.before.push(this.plaque(this.before, 10.5, 'cradleplaque', 'THE CRADLE STONES', ['Older than the city, older than the forest.', 'Nobody knows what they were for.'], 0.53));
    }
    // ---- the grown oak ----
    const O = this.oakParts = buildOakParts(R, gyAt, { shelves: age === 'forest', door: this.door });
    const city = age === 'city', lit = (g, foot, high, warm = 1) => (city ? litFromBelow(g, foot, high, warm) : g);
    const barkM = new THREE.Mesh(lit(merge([...O.parts, ...O.capG]), 0.34, 0.2), worldMat({ vc: true, wrap: 0.5, glow: city, bounce: city ? 0 : 1.1 })); barkM.castShadow = barkM.receiveShadow = true;
    const leafM = new THREE.Mesh(lit(merge(O.leafG), 0, 0.2), worldMat({ vc: true, wrap: 0.62, leaf: true, see: true, wind: 0.9, windH: 70, glow: city })); leafM.castShadow = true;
    const goldM = new THREE.Mesh(lit(merge(O.goldG), 0, 0.2), worldMat(Object.assign({ vc: true, wrap: 0.62, leaf: true, see: true, wind: 0.9, windH: 70, glow: city }, city ? null : { emissive: '#ffb020', ei: 0.24 }))); goldM.castShadow = true;
    this.nutMat = glowMat('#ffd25a', { k: 1.7 });
    this.after.add(barkM, leafM, goldM, new THREE.Mesh(merge(O.nutG), this.nutMat));
    if (O.shelfG.length) { const sh = new THREE.Mesh(merge(O.shelfG), worldMat({ vc: true, wrap: 0.5, emissive: '#3a2010', ei: 0.4 })); sh.castShadow = sh.receiveShadow = true; this.after.add(sh); }
    for (const c of O.cyls) cyl(this.colsAfter, c);
    // the Cradle's stones, lifted up on the roots (their runes still faintly lit)
    { const b = new THREE.Mesh(merge(O.lifted.map((s, i) => stoneGeo(s.h, 51 + i * 7, SC).applyMatrix4(stoneMatrix(s)))), stoneMat); b.castShadow = true; this.after.add(b);
      this.after.add(new THREE.Mesh(merge(O.lifted.map(s => runeGeo(s.h).applyMatrix4(stoneMatrix(s)))), glowMat(SC[2], { k: this.runeK }))); }
    // light at its foot, gold motes drifting under the crown
    const foot = glowDisc(16, '#ffd98a', 0.22); foot.position.y = 0.25; this.after.add(foot);
    this.motes = motes(age === 'city' ? 70 : 110, R, [0, 6, 0, 34, 40], age === 'city' ? '#ffe0b0' : '#ffe58a', 0.55); this.after.add(this.motes);
    this.loft = O.loft ? { x: x + O.loft.x, y: gy + O.loft.y, z: z + O.loft.z, a: O.loft.a } : null;
    if (age === 'forest') this.things.after.push(this.carvedStone(this.after, gyAt));
    if (age === 'city') {
      this.fence(this.after, 38, 60, gyAt, this.colsAfter, 0.13);
      this.garlands(this.after, O);
      this.things.after.push(this.plaque(this.after, 40.5, 'oakplaque', 'THE FIRSTDAY OAK', ['The oldest living thing in Neon City.', 'Planted in Year 0. By whom, nobody knows.'], 0.2));
    }
    this.crown = O.crown.map(([lx, lz, r, k]) => [x + lx, z + lz, r, k]);
    this.sync(false);
  }
  // ---------- the parts only some ages have ----------
  buildSapling() {
    const g = new THREE.Group(), bark = [], green = [], gold = [], tips = [];
    // a slim young trunk with a little S in it, and five side shoots
    const S = (t) => [Math.sin(t * 2.4) * 0.16, 0.12 + t * 2.7, Math.cos(t * 1.7) * 0.1 - 0.1];
    const pts = []; for (let i = 0; i <= 9; i++) { const t = i / 9, [px, py, pz] = S(t); pts.push([px, py, pz, 0.17 * Math.pow(1 - t, 0.75) + 0.035]); }
    bark.push(tubeGeo(pts, 8)); tips.push([...S(1), 0.48]);
    for (const [t, a, L] of [[0.42, 0.4, 0.8], [0.52, 2.6, 0.85], [0.62, 4.5, 0.75], [0.74, 1.4, 0.6], [0.8, 3.5, 0.55]]) {
      const [bx, by, bz] = S(t), sh = [];
      for (let k = 0; k <= 4; k++) { const u = k / 4; sh.push([bx + Math.cos(a) * L * u, by + L * (0.55 * u - 0.15 * u * u), bz + Math.sin(a) * L * u, 0.06 * (1 - u) + 0.018]); }
      bark.push(tubeGeo(sh, 5)); tips.push([sh[4][0], sh[4][1], sh[4][2], 0.32 + L * 0.1]);
    }
    // leaf clusters at every tip and round the top: young green, with a little gold in it (the oak to come)
    const cl = (list, x, y, z, r, seed, A, B) => {
      const b = blobGeo(r, seed, 1, 0.32, 0.78, 1.5); b.translate(x, y, z); tint(b, '#fff');
      const p = b.attributes.position, c = b.attributes.color, ca = new THREE.Color(A), cb = new THREE.Color(B), t = new THREE.Color();
      for (let k = 0; k < p.count; k++) { t.copy(cb).lerp(ca, Math.pow(clamp((p.getY(k) - (y - r * 0.8)) / (1.6 * r), 0, 1), 0.8)); c.setXYZ(k, t.r, t.g, t.b); }
      list.push(b);
    };
    const GREEN = ['#d7f47c', '#4f9a3c'], GOLD = ['#fff3a8', '#dd9a2c'];
    tips.forEach(([x, y, z, r], i) => { const G = i === 2 || i === 4; cl(G ? gold : green, x, y + r * 0.35, z, r, 23 + i * 11, ...(G ? GOLD : GREEN)); });
    const [tx, ty, tz] = S(1);
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.5; cl(green, tx + Math.cos(a) * 0.42, ty - 0.15 + (k % 2) * 0.22, tz + Math.sin(a) * 0.42, 0.36, 90 + k * 7, ...GREEN); }
    const trunk = new THREE.Mesh(tint(merge(bark), '#7a5a3c'), worldMat({ vc: true, wrap: 0.5 }));
    const lm = { vc: true, wrap: 0.62, leaf: true, wind: 0.22, windH: 3.4 };
    const leaves = new THREE.Mesh(merge(green), worldMat(lm)), golds = new THREE.Mesh(merge(gold), worldMat(Object.assign({}, lm, { emissive: '#ffb020', ei: 0.25 })));
    // Orin's little blue ribbon round the stem, tied on the side facing the way in
    const [rx, ry, rz] = S(0.28), fx = Math.cos(this.door), fz = Math.sin(this.door), kn = 0.21;
    const rib = [new THREE.TorusGeometry(0.185, 0.045, 6, 18).rotateX(Math.PI / 2).translate(rx, ry, rz), new THREE.SphereGeometry(0.075, 8, 6).translate(rx + fx * kn, ry, rz + fz * kn)];
    for (const s of [-1, 1]) rib.push(new THREE.BoxGeometry(0.08, 0.36, 0.016).translate(0, -0.19, 0).rotateZ(s * 0.3).rotateY(Math.PI / 2 - this.door).translate(rx + fx * (kn + 0.03), ry, rz + fz * (kn + 0.03)));
    const ribbon = new THREE.Mesh(tint(merge(rib), '#5aa8ff'), worldMat({ vc: true, wrap: 0.5 }));
    const glow = glowDisc(1.6, '#ffe07a', 0.8); glow.position.y = 0.3;
    trunk.castShadow = leaves.castShadow = golds.castShadow = true;
    g.add(trunk, leaves, golds, ribbon, glow);
    return g;
  }
  plaque(into, r, id, title, lines, da = 0) {
    // on a slanted stand, on the side facing the way in
    const a = this.door + da, px = Math.cos(a) * r, pz = Math.sin(a) * r, gy = this.E.groundAt(this.x + px, this.z + pz) - this.gy, h = 0.95;
    const g = new THREE.Group(); g.position.set(px, gy, pz); g.rotation.y = Math.atan2(px, pz);
    const stand = new THREE.Mesh(tint(new THREE.BoxGeometry(1.6, h, 0.4).translate(0, h / 2, 0), '#3a4152'), worldMat({ vc: true, wrap: 0.4 }));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.9), new THREE.MeshBasicMaterial({ map: plaqueTex(title, lines), toneMapped: false }));
    face.position.set(0, h + 0.25, 0.12); face.rotation.x = -0.5;
    const back = new THREE.Mesh(tint(new THREE.BoxGeometry(1.9, 1.0, 0.12), '#2a3040'), worldMat({ vc: true })); back.position.set(0, h + 0.25, 0.04); back.rotation.x = -0.5;
    g.add(stand, back, face); into.add(g);
    const wx = this.x + px, wz = this.z + pz, wy = this.gy + gy;
    (into === this.after ? this.colsAfter : this.colsBefore).push(this.E.cols.box(wx, wz, 0.85, 0.3, -g.rotation.y, wy - 0.3, wy + h + 0.5));
    const out = Math.hypot(px, pz) || 1, sx = wx + px / out * 1.1, sz = wz + pz / out * 1.1;
    return { id, name: 'the Plaque', verb: 'Read', at: new V3(sx, wy, sz), pos: new V3(wx, wy + h + 0.3, wz) };
  }
  // a low lit rail round the site (a real one: it has colliders), open on the side of the way in
  fence(into, r, n, gyAt, cols, gate) {
    const posts = [], rail = [], a0 = this.door + gate, span = TAU - gate * 2;
    for (let i = 0; i <= n; i++) {
      const a = a0 + i / n * span, px = Math.cos(a) * r, pz = Math.sin(a) * r, y = gyAt(px, pz);
      const p = new THREE.CylinderGeometry(0.09, 0.11, 1.1, 6); p.translate(px, y + 0.55, pz); posts.push(tint(p, '#2a3040'));
      rail.push([px, y + 1.08, pz, 0.06]);
      if (i < n) {
        const b = a0 + (i + 1) / n * span, qx = Math.cos(b) * r, qz = Math.sin(b) * r, wy = this.gy + y;
        cols.push(this.E.cols.box(this.x + (px + qx) / 2, this.z + (pz + qz) / 2, Math.hypot(qx - px, qz - pz) / 2 + 0.05, 0.14, Math.atan2(qz - pz, qx - px), wy - 0.4, wy + 1.15));
      }
    }
    into.add(new THREE.Mesh(merge(posts), worldMat({ vc: true, wrap: 0.4 })));
    into.add(new THREE.Mesh(tubeGeo(rail, 4), nightGlowMat('#7ff0ff', { k: 2.0, day: 0.35 })));
  }
  // strings of lanterns looping from limb to limb (city)
  garlands(into, O) {
    const bulbs = [], wire = [], L = O.ends.filter((e, i) => i % 3 === 0).slice(0, 7);
    for (let i = 0; i < L.length; i++) {
      const a = L[i], b = L[(i + 1) % L.length], A = new V3(a[0] * 0.62, a[1] - 7, a[2] * 0.62), B = new V3(b[0] * 0.62, b[1] - 7, b[2] * 0.62), w = [];
      for (let k = 0; k <= 12; k++) { const t = k / 12, p = new V3().lerpVectors(A, B, t); p.y -= Math.sin(t * Math.PI) * 4.5; w.push([p.x, p.y, p.z, 0.03]); if (k % 2 === 1) { const s = new THREE.SphereGeometry(0.26, 8, 6); s.translate(p.x, p.y - 0.3, p.z); bulbs.push(s); } }
      wire.push(tubeGeo(w, 3));
    }
    into.add(new THREE.Mesh(tint(merge(wire), '#2a2430'), worldMat({ vc: true })));
    into.add(new THREE.Mesh(merge(bulbs), nightGlowMat('#ffd9a0', { k: 2.6, day: 0.45 })));
  }
  // an old stone at the oak's foot, in the way in, with words cut in it (forest)
  carvedStone(into, gyAt) {
    const a = this.door + 0.18, px = Math.cos(a) * 15.5, pz = Math.sin(a) * 15.5, y = gyAt(px, pz);
    const g = blobGeo(1, 77, 2, 0.15, 1, 1.2); g.scale(0.95, 0.8, 0.5); g.rotateY(Math.atan2(px, pz)); g.translate(px, y + 0.55, pz);
    const m = new THREE.Mesh(paint(g, '#a8a594', '#707a5c', 1.2, 3), worldMat({ vc: true, wrap: 0.45 })); m.castShadow = true;
    into.add(m);
    const wx = this.x + px, wz = this.z + pz, wy = this.gy + y;
    this.colsAfter.push(this.E.cols.cyl(wx, wz, 0.85, wy - 0.5, wy + 1.15));
    const out = Math.hypot(px, pz), sx = wx + px / out * 1.2, sz = wz + pz / out * 1.2;
    return { id: 'oakstone', name: 'the Old Stone', verb: 'Read', at: new V3(sx, wy, sz), pos: new V3(wx, wy + 1.0, wz) };
  }
  // ---------- planted or not ----------
  sync(planted) {
    this.planted = !!planted;
    if (this.age === 'sky') { this.sapling.visible = this.planted; this.sapling.scale.setScalar(1); this.lightRunes(this.planted ? 1 : 0); this.pool.material.opacity = this.planted ? 0.35 : 0.9; return; }
    this.before.visible = !this.planted; this.after.visible = this.planted;
    for (const c of this.colsBefore) c.off = this.planted;
    for (const c of this.colsAfter) c.off = !this.planted;
  }
  // the Cradle's runes (Year 0): k 0..1 lights them one after another (dim until then)
  lightRunes(k) { this.runes.forEach((m, i) => { const on = clamp(k * 7 - i, 0, 1); m.material.color.set(STONE[this.age][2]).multiplyScalar(this.runeK * (0.28 + on * 0.72)); }); }
  // the sapling springing up (k: 0..1), for the planting film
  grow(k) { if (!this.sapling) return; const e = k * k * (3 - 2 * k), w = 1 + Math.sin(k * Math.PI) * 0.18; this.sapling.visible = k > 0; this.sapling.scale.set((0.2 + e * 0.8) * w, Math.max(0.001, e) * w, (0.2 + e * 0.8) * w); }
  // what can be read here now (the stones, the plaque)
  readables() { return this.age === 'sky' ? [] : this.planted ? this.things.after : this.things.before; }
  update(dt) {
    this.t += dt;
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 1.3);
    if (this.nutMat && this.after.visible) this.nutMat.color.setRGB(1.7, 1.35 + pulse * 0.25, 0.55 + pulse * 0.2);
    if (this.motes && this.after.visible) this.motes.userData.drift(this.t);
    if (this.pool) this.pool.scale.setScalar(1 + pulse * 0.06);
  }
  // a viewpoint for films: out from the trunk at an angle, a distance and a height
  view(a, d, h) { return new V3(this.x + Math.cos(a) * d, this.gy + h, this.z + Math.sin(a) * d); }
}
