// Neon City's buildings and streets: every tower, shop and warehouse (boxes whose windows, floors and neon are
// painted by the graphics card, see city_mats.js), what stands on the roofs (air units, water tanks, masts with
// blinking lights, pointed glass crowns), the neon signs and screens on the walls, the street lamps with their
// pools of light at night and the blossom trees along the avenues. Everything is drawn in chunks of the city,
// so what is out of view (or too far to matter) costs nothing.
import { THREE, TAU, clamp, smooth, blobGeo, merge, tint, worldMat, glowMat } from '../core/engine.js';
import { rng, hash2 } from '../core/noise.js';
import * as T from './city_terrain.js';
import { planCity, planLamps, KIND, NEONS } from './city_layout.js';
import { buildingMat, signMat, lampPoolMat, nightGlowMat, STYLES } from './city_mats.js';

const CH = 400;
const chunkKey = (x, z) => Math.floor((x + 4000) / CH) * 1000 + Math.floor((z + 4000) / CH);
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
// everything that is only drawn near the camera (see update)
export const CULL = [];

// instances spread over the city's chunks: one InstancedMesh per chunk, each with its own copy of the shape (for
// its own per-instance attributes). items: { x, y, z, sx, sy, sz, ry, c (colour or null), a: { name: values } }
// (o.one: all in a single mesh, for things far away)
export function chunked(root, geo, mat, items, o = {}) {
  const by = new Map(), out = [];
  for (const it of items) { const k = o.one ? 0 : chunkKey(it.x, it.z); let a = by.get(k); if (!a) by.set(k, a = []); a.push(it); }
  for (const list of by.values()) {
    const g = geo.clone(), n = list.length, im = new THREE.InstancedMesh(g, mat, n), A = o.attrs || {}, arr = {};
    for (const name in A) arr[name] = new Float32Array(n * A[name]);
    list.forEach((it, i) => {
      q4.setFromAxisAngle(UP, it.ry || 0);
      m4.compose(v3.set(it.x, it.y, it.z), q4, s3.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1)); im.setMatrixAt(i, m4);
      if (it.c != null) im.setColorAt(i, col.set(it.c));
      for (const name in arr) arr[name].set(it.a[name], i * A[name]);
    });
    for (const name in arr) g.setAttribute(name, new THREE.InstancedBufferAttribute(arr[name], A[name]));
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = !!o.cast; im.receiveShadow = !!o.receive;
    if (o.order !== undefined) im.renderOrder = o.order;
    im.computeBoundingSphere();
    im.userData.maxD = o.maxD || 0;
    if (o.maxD) CULL.push(im);
    root.add(im); out.push(im);
  }
  return out;
}

// the colour of a roof seen from above (for the map)
const ROOF = { glass: '#7f95c4', panel: '#d9d2ca', neon: '#5c4c6e', warehouse: '#a4aab0', lab: '#f4f6fa', old: '#7c6c68', spire: '#4c5c8e' };

export function buildCity(root, cols) {
  const plan = planCity(), R = rng(9001);
  const bld = [], clutter = [], tanks = [], masts = [], blinks = [], crowns = [], signs = [], houses = [];
  for (const b of plan) {
    const K = KIND[b.style], tc = lin(b.tint), nc = b.neon ? lin(b.neon) : [0, 0, 0];
    for (const p of b.parts) {
      bld.push({ x: p.x, y: p.y0, z: p.z, sx: p.hx * 2, sy: p.y1 - p.y0, sz: p.hz * 2, a: { aB: [STYLES[b.style], b.seed, K[0], K[1]], aTint: [tc[0], tc[1], tc[2], b.gy], aNeon: nc } });
      cols.box(p.x, p.z, p.hx, p.hz, 0, p.y0, p.y1, { bld: true });
    }
    roofStuff(b, R, clutter, tanks, masts, blinks, crowns, cols);
    signsFor(b, R, signs);
    const top = b.parts[b.parts.length - 1];
    houses.push({ kind: 'block', x: b.x, z: b.z, hx: b.hx, hz: b.hz, ry: 0, h: b.h, col: b.style === 'shop' ? b.tint : ROOF[b.style], neon: b.neon, tx: top.x, tz: top.z, thx: top.hx, thz: top.hz });
  }
  const meshes = [];
  // the buildings
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
  meshes.push(...chunked(root, box, buildingMat(), bld, { attrs: { aB: 4, aTint: 4, aNeon: 3 }, cast: true, receive: true }));
  // on the roofs
  const plain = worldMat({ wrap: 0.4, corr: 'inst' });
  meshes.push(...chunked(root, box, plain, clutter, { cast: true, receive: true, maxD: 1100 }));
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 12); cyl.translate(0, 0.5, 0);
  meshes.push(...chunked(root, cyl, plain, tanks, { cast: true, receive: true, maxD: 1100 }));
  meshes.push(...chunked(root, box, plain, masts, { cast: true, maxD: 2600 }));
  const cone = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); cone.rotateY(Math.PI / 4); cone.translate(0, 0.5, 0);
  meshes.push(...chunked(root, cone, worldMat({ wrap: 0.5, corr: 'inst', rim: 1.2 }), crowns, { cast: true, receive: true }));
  const blinkMat = glowMat('#ff2a3c', { k: 3 });
  meshes.push(...chunked(root, new THREE.SphereGeometry(1, 8, 6), blinkMat, blinks, { maxD: 4000 }));
  // the signs and screens
  const sbox = new THREE.BoxGeometry(1, 1, 1);
  meshes.push(...chunked(root, sbox, signMat(), signs, { attrs: { aNeon: 3, aS: 4 }, maxD: 2200 }));
  // the street lamps and their pools of light
  const lamps = planLamps();
  meshes.push(...lampsAt(root, cols, lamps));
  // blossom trees along the avenues, in planters
  const trees = planTrees(), trunks = [], crownsT = [], planters = [];
  const PAL = ['#ffb2d6', '#fff0f6', '#d8b4ff', '#a6e46e', '#ffd27a', '#ff9ec4', '#7fd46a'];
  for (const [x, z, k, r] of trees) {
    const y = T.height(x, z), s = 0.9 + r * 0.35, ry = r * TAU;
    trunks.push({ x, y, z, sx: s, sy: s, sz: s, ry });
    crownsT.push({ x, y, z, sx: s, sy: s, sz: s, ry, c: PAL[k % PAL.length] });
    planters.push({ x, y, z, sx: 1.7, sy: 0.55, sz: 1.7, c: '#b9bccb' });
    cols.cyl(x, z, 0.35, y, y + 2.8, { noCam: true });
    cols.box(x, z, 0.85, 0.85, 0, y, y + 0.55);
  }
  const tg = new THREE.CylinderGeometry(0.15, 0.22, 2.8, 6); tg.translate(0, 1.4, 0); tint(tg, '#6c4c3a');
  meshes.push(...chunked(root, tg, worldMat({ vc: true, wrap: 0.4 }), trunks, { cast: true, maxD: 800 }));
  meshes.push(...chunked(root, treeCrownGeo(), worldMat({ vc: true, leaf: true, see: true, wind: 0.22, windH: 5.5, corr: 'inst', wrap: 0.65 }), crownsT, { cast: true, maxD: 800 }));
  meshes.push(...chunked(root, box, plain, planters, { receive: true, maxD: 700 }));
  let blinkT = 0;
  return {
    plan, houses, meshes, lamps, trees,
    update(dt, cam) {
      blinkT += dt;
      const on = (blinkT % 1.6) < 0.18 ? 1 : 0.08; blinkMat.color.setRGB(3 * on, 0.25 * on, 0.35 * on);
      const cx = cam.position.x, cz = cam.position.z;
      for (const m of CULL) { const c = m.boundingSphere.center; m.visible = Math.hypot(c.x - cx, c.z - cz) < m.userData.maxD + m.boundingSphere.radius; }
    }
  };
}

// street lamps at [x, z, turn] spots (the arm points along the turn): a pole, a glowing head and, at night, a
// soft pool of light on the ground under it. color: the light's colour (or by district: warm in the old parts)
export function lampsAt(root, cols, spots, color) {
  const lampItems = [], heads = [], pools = [];
  for (const [x, z, ry] of spots) {
    const y = T.height(x, z), d = T.regionName(x, z);
    const c = color || (d === 'market' || d === 'low' || d === 'yards' ? '#ffd8a0' : '#cdf4ff');
    lampItems.push({ x, y, z, ry });
    heads.push({ x, y, z, ry, c });
    pools.push({ x: x + Math.sin(ry) * 2.1, y: y + 0.06, z: z + Math.cos(ry) * 2.1, sx: 7.5, sy: 1, sz: 7.5, c });
    cols.cyl(x, z, 0.2, y, y + 7.2, { noCam: true });
  }
  const out = [];
  out.push(...chunked(root, lampGeo(), LAMP.pole || (LAMP.pole = worldMat({ vc: true, wrap: 0.4 })), lampItems, { cast: true, maxD: 900 }));
  const hg = new THREE.BoxGeometry(0.34, 0.06, 0.78); hg.translate(0, 7.05, 2.2);
  out.push(...chunked(root, hg, LAMP.head || (LAMP.head = nightGlowMat('#ffffff', { k: 2.6, day: 0.12 })), heads, { maxD: 1400 }));
  const pg = new THREE.CircleGeometry(1, 24); pg.rotateX(-Math.PI / 2);
  if (!LAMP.pool) { const pm = LAMP.pool = lampPoolMat(); pm.polygonOffset = true; pm.polygonOffsetFactor = -2; pm.polygonOffsetUnits = -2; }
  out.push(...chunked(root, pg, LAMP.pool, pools, { order: 3, maxD: 650 }));
  return out;
}
const LAMP = {};

// ---------- on the roofs ----------
function roofStuff(b, R, clutter, tanks, masts, blinks, crowns, cols) {
  const p = b.parts[b.parts.length - 1], top = p.y1, ix = p.hx - 2.2, iz = p.hz - 2.2;
  if (ix < 2 || iz < 2) return;
  const GREYS = ['#a2a8b2', '#868c98', '#b8bcc6', '#9c9488'];
  if (b.style === 'spire' || (b.style === 'glass' && b.tall && R() < 0.5)) {
    // a pointed glass crown, and a mast on its tip
    const h = Math.min(p.hx, p.hz) * (1.2 + R() * 1.2);
    crowns.push({ x: p.x, y: top, z: p.z, sx: p.hx * 2, sy: h, sz: p.hz * 2, c: b.style === 'spire' ? '#30406a' : '#4a6a9a' });
    const mh = 6 + R() * 18;
    masts.push({ x: p.x, y: top + h * 0.85, z: p.z, sx: 0.45, sy: mh, sz: 0.45, c: '#c6cad4' });
    blinks.push({ x: p.x, y: top + h * 0.85 + mh, z: p.z, sx: 0.8, sy: 0.8, sz: 0.8 });
    return;
  }
  // air units on most roofs, water tanks on the old ones, a mast with a blinking light on the tall ones
  const n = b.style === 'warehouse' ? 2 + Math.floor(R() * 4) : 1 + Math.floor(R() * 3);
  for (let i = 0; i < n; i++) {
    const sx = 1.8 + R() * 2.8, sz = 1.8 + R() * 2.8, sy = 1.2 + R() * 1.4;
    const x = p.x + (R() * 2 - 1) * Math.max(0, ix - sx / 2), z = p.z + (R() * 2 - 1) * Math.max(0, iz - sz / 2);
    clutter.push({ x, y: top, z, sx, sy, sz, c: GREYS[Math.floor(R() * GREYS.length)] });
    cols.box(x, z, sx / 2, sz / 2, 0, top, top + sy);
  }
  if ((b.style === 'old' || b.dn === 'low' || b.dn === 'market') && R() < 0.6) {
    const r = 1.8 + R() * 1.2, h = 3 + R() * 2.5, x = p.x + (R() * 2 - 1) * Math.max(0, ix - r), z = p.z + (R() * 2 - 1) * Math.max(0, iz - r);
    tanks.push({ x, y: top + 1.2, z, sx: r, sy: h, sz: r, c: R() < 0.5 ? '#8a5c3e' : '#6e7a80' });
    for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) clutter.push({ x: x + dx * r, y: top, z: z + dz * r, sx: 0.25, sy: 1.25, sz: 0.25, c: '#4a4a50' });
    cols.cyl(x, z, r, top, top + 1.2 + h);
  }
  if (b.h > 70 && R() < 0.75) {
    const mh = 8 + R() * (b.h > 150 ? 30 : 14), x = p.x + (R() - 0.5) * ix, z = p.z + (R() - 0.5) * iz;
    masts.push({ x, y: top, z, sx: 0.5, sy: mh, sz: 0.5, c: '#c6cad4' });
    blinks.push({ x, y: top + mh, z, sx: 0.7, sy: 0.7, sz: 0.7 });
  }
}

// ---------- signs: blades at the corners, shop fronts, screens on the towers, letters on the roofs ----------
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// the turn that makes a flat sign face out of the side (sx, sz)
const faceRy = (sx, sz) => sx ? (sx > 0 ? Math.PI / 2 : -Math.PI / 2) : (sz > 0 ? 0 : Math.PI);
function signsFor(b, R, out) {
  const p = b.parts[0], baseTop = p.y1 - b.gy;
  const busy = b.style === 'shop' || b.style === 'neon' || b.style === 'old' || b.dn === 'market' || b.dn === 'low';
  if (!busy && !b.neon && R() > 0.3) return;
  const NC = () => lin(NEONS[Math.floor(R() * NEONS.length)]);
  const add = (x, y, z, w, h, d, ry, kind) => out.push({ x, y, z, sx: w, sy: h, sz: d, ry, a: { aNeon: NC(), aS: [R(), kind, R(), 0] } });
  // a blade sign sticking out of a corner, letters running down it
  if (baseTop > 12 && R() < (busy ? 0.85 : 0.45)) {
    const [sx, sz] = SIDES[Math.floor(R() * 4)], w = 1.5 + R() * 1.3, h = Math.min(baseTop - 7, 6 + R() * 15);
    const y = b.gy + 5.5 + h / 2 + R() * Math.max(0, Math.min(30, baseTop - h - 9)), side = R() < 0.5 ? -1 : 1;
    if (sx) add(p.x + sx * (p.hx + w / 2 + 0.15), y, p.z + side * Math.max(0, p.hz - 1.6), w, h, 0.32, 0, 0);
    else add(p.x + side * Math.max(0, p.hx - 1.6), y, p.z + sz * (p.hz + w / 2 + 0.15), w, h, 0.32, Math.PI / 2, 0);
  }
  // shop fronts: a bright band of letters over the street door
  if (busy || b.style === 'panel') {
    const n = busy ? 1 + Math.floor(R() * 2) : (R() < 0.4 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const [sx, sz] = SIDES[Math.floor(R() * 4)], W = sx ? p.hz * 2 : p.hx * 2; if (W < 6) continue;
      const w = Math.min(W - 2, 4.5 + R() * 8), h = 1.2 + R() * 1.1, off = (R() - 0.5) * (W - w - 2), y = b.gy + KIND[b.style][0] + 0.9 + h / 2;
      if (sx) add(p.x + sx * (p.hx + 0.2), y, p.z + off, w, h, 0.3, faceRy(sx, 0), 0);
      else add(p.x + off, y, p.z + sz * (p.hz + 0.2), w, h, 0.3, faceRy(0, sz), 0);
    }
  }
  // a big screen high on a tower
  if (b.h > 60 && R() < (b.dn === 'plaza' || b.dn === 'downtown' ? 0.4 : 0.25)) {
    const P2 = b.parts.reduce((a, q) => (q.y1 - q.y0 > a.y1 - a.y0 ? q : a)), [sx, sz] = SIDES[Math.floor(R() * 4)], W = sx ? P2.hz * 2 : P2.hx * 2;
    const w = Math.min(W * 0.8, 12 + R() * 16), h = w * (0.45 + R() * 0.25), lo = Math.max(P2.y0 + 8, b.gy + 22), hi = P2.y1 - h - 6;
    if (w > 8 && hi > lo) {
      const y = lo + R() * (hi - lo) + h / 2;
      if (sx) add(P2.x + sx * (P2.hx + 0.25), y, P2.z, w, h, 0.4, faceRy(sx, 0), 1);
      else add(P2.x, y, P2.z + sz * (P2.hz + 0.25), w, h, 0.4, faceRy(0, sz), 1);
    }
  }
  // letters standing on the roof's edge
  if (b.h > 18 && b.h < 95 && R() < 0.16) {
    const q = b.parts[b.parts.length - 1], [sx, sz] = SIDES[Math.floor(R() * 4)], W = sx ? q.hz * 2 : q.hx * 2;
    const w = Math.min(W * 0.8, 8 + R() * 12), h = 2.2 + R() * 2.4, y = q.y1 + 0.6 + h / 2;
    if (w > 6) { if (sx) add(q.x + sx * (q.hx - 1), y, q.z, w, h, 0.4, faceRy(sx, 0), 0); else add(q.x, y, q.z + sz * (q.hz - 1), w, h, 0.4, faceRy(0, sz), 0); }
  }
}

// ---------- shapes ----------
function lampGeo() {
  const pole = new THREE.CylinderGeometry(0.09, 0.13, 7.2, 8); pole.translate(0, 3.6, 0);
  const base = new THREE.CylinderGeometry(0.24, 0.28, 0.5, 8); base.translate(0, 0.25, 0);
  const arm = new THREE.BoxGeometry(0.11, 0.11, 2.3); arm.translate(0, 7.12, 1.12);
  const head = new THREE.BoxGeometry(0.44, 0.16, 0.95); head.translate(0, 7.12, 2.2);
  return merge([tint(pole, '#3c414e'), tint(base, '#2c3038'), tint(arm, '#3c414e'), tint(head, '#24262c')]);
}
export function treeCrownGeo() {
  const parts = [[0, 3.7, 0, 1.75], [0.95, 3.15, 0.35, 1.2], [-0.8, 3.3, -0.45, 1.3], [0.1, 4.6, -0.2, 1.05]];
  const list = parts.map(([x, y, z, r], i) => {
    const g = blobGeo(r, 31 + i * 7, 1, 0.3, 0.85, 1.6); g.translate(x, y, z); tint(g, '#ffffff');
    const p = g.attributes.position, c = g.attributes.color;
    for (let k = 0; k < p.count; k++) { const t = clamp((p.getY(k) - (y - r)) / (2 * r), 0, 1), f = 0.6 + 0.4 * Math.pow(t, 0.8); c.setXYZ(k, f, f, f); }
    return g;
  });
  return merge(list);
}

// ---------- where the avenue trees stand: on the sidewalks between the lamps, not at crossings ----------
function planTrees() {
  const out = [], R = rng(77);
  const ok = (x, z) => {
    if (Math.abs(x) > T.HALF - 20 || Math.abs(z) > T.HALF - 20) return false;
    if (!T.cityGround(x, z) || T.parkK(x, z) > 0.02 || T.bayE(x, z) < 1.04) return false;
    const g = T.grid(x, z); if (g.dx < g.wx + 7 && g.dz < g.wz + 7) return false;
    const c = T.CANAL.near(x, z); if (c && c.d < T.CANAL_W + 5) return false;
    if (Math.hypot(x - T.P.plaza.x, z - T.P.plaza.z) < T.P.plaza.r + T.P.plaza.ring + 4) return false;
    if (T.lowK(x, z) > 0.02) return false;
    const r = T.regionName(x, z); return r !== 'yards' && r !== 'labs' && r !== 'station';
  };
  const ave = (k) => ((k % 3) + 3) % 3 === 0;
  for (let k = -18; k <= 18; k++) {
    if (!ave(k)) continue;
    const x = T.GX0 + k * T.GRID, z = T.GZ0 + k * T.GRID;
    for (const side of [-1, 1]) {
      for (let s = -T.HALF + 37 + 17; s < T.HALF; s += 34) {
        const seg = Math.floor(s / 300);
        { const tx = x + side * (T.AV + 3.1); if (ok(tx, s)) out.push([tx, s, Math.floor(hash2(k, seg, 5) * 7), R()]); }
        { const tz = z + side * (T.AV + 3.1); if (ok(s, tz)) out.push([s, tz, Math.floor(hash2(seg, k, 9) * 7), R()]); }
      }
    }
  }
  return out;
}
