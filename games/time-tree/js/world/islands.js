// The floating islands' shapes: a grassy top (a grid of points cut to the island's wobbly edge, coloured
// like the land it shows) and the rock beneath it, hanging down into the sky in ledges of sandstone and slate
// with roots and vines dangling from the edge and, on some islands, glowing crystals. Each island has a
// detailed top for close by and a simple one for far away.
import { THREE, worldMat, glowMat, merge, tint, tubeGeo, blobGeo, clamp, TAU } from '../core/engine.js';
import { makeNoise, rng, smooth } from '../core/noise.js';
import * as T from './sky_terrain.js';

const NS = makeNoise(777), NR = makeNoise(778);
const lin = (hex) => { const c = new THREE.Color(hex); return c; };
// the island's top height at any point near it (outside the edge: the edge's height)
function topAt(I, x, z) {
  const dx = x - I.x, dz = z - I.z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx), rim = T.rimAt(I, a);
  if (d <= rim) return T.topOf(I, x, z, d / rim);
  const k = rim / d; return T.topOf(I, I.x + dx * k, I.z + dz * k, 1);
}
// ---------- the top ----------
// (gc: the ground's colour; far-off scenery islands bring their own)
export function topGeo(I, s, gc = T.groundColor) {
  const R = I.rmax + s, x0 = I.x - R, z0 = I.z - R, n = Math.ceil((2 * R) / s) + 1;
  const ins = new Uint8Array(n * n), px = new Float32Array(n * n), pz = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + i * s, z = z0 + j * s, dx = x - I.x, dz = z - I.z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx), rim = T.rimAt(I, a), q = j * n + i;
    if (d <= rim) { ins[q] = 1; px[q] = x; pz[q] = z; }
    else { const k = rim * 0.999 / d; px[q] = I.x + dx * k; pz[q] = I.z + dz * k; }
  }
  const vid = new Int32Array(n * n).fill(-1), pos = [], nor = [], colr = [], rock = [], idx = [];
  const e = Math.max(0.5, s * 0.5);
  const vert = (q) => {
    if (vid[q] >= 0) return vid[q];
    const x = px[q], z = pz[q], h = topAt(I, x, z);
    const hx = topAt(I, x + e, z) - topAt(I, x - e, z), hz = topAt(I, x, z + e) - topAt(I, x, z - e);
    const nx = -hx / (2 * e), nz = -hz / (2 * e), l = Math.hypot(nx, 1, nz);
    const g = gc(x, z, h, 1 / l, I);
    vid[q] = pos.length / 3;
    pos.push(x, h, z); nor.push(nx / l, 1 / l, nz / l); colr.push(g.c[0], g.c[1], g.c[2]); rock.push(g.rock);
    return vid[q];
  };
  const area = (a, b, c) => Math.abs((px[b] - px[a]) * (pz[c] - pz[a]) - (pz[b] - pz[a]) * (px[c] - px[a]));
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    if (!(ins[a] | ins[b] | ins[c] | ins[d])) continue;
    if (area(a, c, b) > s * s * 0.01) idx.push(vert(a), vert(c), vert(b));
    if (area(b, c, d) > s * s * 0.01) idx.push(vert(b), vert(c), vert(d));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  g.setAttribute('rock', new THREE.Float32BufferAttribute(rock, 1));
  g.setIndex(idx); g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}
// ---------- the rock underneath ----------
const STRATA = ['#c9ab84', '#b08f6e', '#d6bd94', '#9b8070', '#b89a7c', '#8c7a78', '#a58a7a'].map(lin);
const CLOUDY = lin('#a9b4e4'), MOSS = lin('#5c9a48'), EARTH = lin('#8a6446'), DEEP = lin('#6e5f72'), STORMY = lin('#5a4a6e');
export function undersideGeo(I) {
  const R = rng(I.seed * 13 + 5), M = clamp(Math.round(I.r * 0.75), 20, 150), K = I.small ? 7 : 20;
  const tx = (R() - 0.5) * I.r * 0.35, tz = (R() - 0.5) * I.r * 0.35;
  const pos = [], colr = [], idx = [], c = new THREE.Color();
  const rims = [], tops = [];
  for (let m = 0; m < M; m++) { const a = m / M * TAU, r = T.rimAt(I, a); rims.push(r); tops.push(topAt(I, I.x + Math.cos(a) * r * 0.995, I.z + Math.sin(a) * r * 0.995)); }
  const stormy = I.look === 'storm', crystal = I.look === 'crystal', cloud = I.look === 'cloud';
  for (let k = 0; k <= K; k++) {
    for (let m = 0; m <= M; m++) {
      const mm = m % M, a = mm / M * TAU, ca = Math.cos(a), sa = Math.sin(a), rim = rims[mm], top = tops[mm];
      let r, y, t;
      if (k === 0) { r = rim * 0.985; y = top - 3.4; t = 0; }
      else if (k === 1) { r = rim * 1.0 + 0.2; y = top - 4.4; t = 0.02; }
      else {
        t = (k - 1) / (K - 1);
        const ledge = 1 + 0.07 * Math.sin(t * 24 + NS(ca * 2 + I.n1, sa * 2) * 3) * (1 - t) + 0.11 * NS(ca * 2.4 + I.n1, sa * 2.4 + t * 3.5) + 0.05 * NR(ca * 6 + t * 9, sa * 6);
        r = Math.max(rim * 1.02 * Math.pow(1 - t, 0.72) * ledge, I.D * 0.012);
        y = I.y - 3 - I.D * Math.pow(t, 1.15) + NR(ca * 3 + t * 5, sa * 3) * I.D * 0.03;
      }
      const ox = tx * t * t, oz = tz * t * t;
      // (a cloud island: a smooth bowl of shade, inside the heaps of the Hall of Winds: hidden_isles.js)
      if (cloud) { r = Math.max(1, rim * 0.97 * Math.pow(1 - t, 0.62)); y = I.y - 3 - I.D * 0.6 * Math.pow(t, 1.15); }
      pos.push(I.x + ox + ca * r, y, I.z + oz + sa * r);
      // colour: moss and earth at the top, bands of stone, darker towards the tip
      if (cloud) c.set('#ffffff').lerp(CLOUDY, clamp(t * 1.3, 0, 1));
      else if (k === 0) c.copy(EARTH);
      else if (k === 1) c.copy(EARTH).lerp(MOSS, 0.35);
      else {
        const band = Math.floor((y * 0.21 + NS(ca * 1.5, sa * 1.5) * 2.2) + 100) % STRATA.length;
        c.copy(STRATA[band]).multiplyScalar(0.86 + R() * 0.12);
        c.lerp(stormy ? STORMY : DEEP, smooth(0.25, 1, t) * 0.75);
        if (crystal) c.lerp(lin('#7d6aa8'), 0.25);
        // green streaks where water and moss run down
        const st = smooth(0.62, 0.8, NR(ca * 9 + I.n2, sa * 9)) * (1 - t) * 0.6; c.lerp(MOSS, st);
      }
      colr.push(c.r, c.g, c.b);
    }
  }
  const W = M + 1;
  for (let k = 0; k < K; k++) for (let m = 0; m < M; m++) { const a = k * W + m, b = a + 1, cc = a + W, d = cc + 1; idx.push(a, b, cc, b, d, cc); }
  // the tip
  const tip = pos.length / 3; pos.push(I.x + tx, I.y - 3 - I.D * (cloud ? 0.61 : 1.08), I.z + tz); colr.push(DEEP.r, DEEP.g, DEEP.b);
  for (let m = 0; m < M; m++) { const a = K * W + m; idx.push(a, a + 1, tip); }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(idx);
  g.computeVertexNormals();
  // make sure the outside faces out
  // (asked of the whole rock: one corner by a notch in the rim may well look inwards)
  { const n = g.attributes.normal; let out = 0; for (let k = 2; k < K; k++) for (let m = 0; m < M; m++) { const i = k * W + m, a = m / M * TAU; out += n.getX(i) * Math.cos(a) + n.getZ(i) * Math.sin(a); } if (out < 0) { for (let i = 0; i < idx.length; i += 3) { const t2 = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t2; } g.setIndex(idx); g.computeVertexNormals(); } }
  // (a corner without a direction would come out as a black dot with a big white glow round it)
  { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (!(Math.abs(n.getX(i)) + Math.abs(n.getY(i)) + Math.abs(n.getZ(i)) > 0.5)) n.setXYZ(i, 0, -1, 0); }
  const parts = [g.toNonIndexed()];
  // the lip: turf that hangs over the edge and earth under it. (Fine enough to follow every notch in the rim: the
  // rock's own rings are coarse, and there were gaps to see the sky through between them and the grass.)
  if (!cloud) {
    const F = M * 4, lp = [], lc = [], li = [], P = [[-1.7, -0.3, MOSS], [0, 0.0, MOSS], [0.5, -0.32, MOSS], [0, -2.3, EARTH], [0, -4.9, EARTH]], cc = new THREE.Color();
    for (let m = 0; m <= F; m++) {
      const a = (m % F) / F * TAU, ca = Math.cos(a), sa = Math.sin(a), rim = T.rimAt(I, a), h1 = topAt(I, I.x + ca * rim * 0.998, I.z + sa * rim * 0.998), h0 = topAt(I, I.x + ca * (rim - 1.7), I.z + sa * (rim - 1.7)), rag = 0.75 + 0.5 * NR(ca * 21 + I.n1, sa * 21);
      P.forEach(([o, dy, col], k) => { const r = k === 3 ? rim * 1.025 + 0.55 : k === 4 ? rim * 1.004 + 0.2 : rim + o; lp.push(I.x + ca * r, (k ? h1 : h0) + dy * (k === 3 ? rag : 1), I.z + sa * r); cc.copy(col); if (k === 3) cc.lerp(MOSS, 0.35); if (k === 4) cc.lerp(STRATA[3], 0.5); lc.push(cc.r, cc.g, cc.b); });
    }
    const w = P.length; for (let m = 0; m < F; m++) for (let k = 0; k < w - 1; k++) { const a = m * w + k, b = a + 1, c2 = a + w, d = c2 + 1; li.push(a, c2, b, b, c2, d); }
    const L = new THREE.BufferGeometry(); L.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); L.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3)); L.setIndex(li); L.computeVertexNormals(); parts.push(L.toNonIndexed());
  }
  // how high up a point of rock has to begin, so that no part of its flat top looks out of the island's rock
  const rockAt = (x, z, r0) => {
    let top = -1e9; for (let q = 0; q < 12; q++) {
      const X = x + Math.cos(q / 12 * TAU) * r0 * 1.15, Z = z + Math.sin(q / 12 * TAU) * r0 * 1.15; let y = I.y - 5;
      for (let t = 0.98; t > 0.02; t -= 0.02) { const dx = X - I.x - tx * t * t, dz = Z - I.z - tz * t * t; if (Math.hypot(dx, dz) < T.rimAt(I, Math.atan2(dz, dx)) * 1.02 * Math.pow(1 - t, 0.72) * 0.86) { y = I.y - 3 - I.D * Math.pow(t, 1.15); break; } }
      top = Math.max(top, y); }
    return Math.min(top + I.D * 0.03, I.y - 5);
  };
  // more points of rock hanging down under big islands
  if (!I.small && !cloud) {
    const extra = I.r > 120 ? 4 : I.r > 60 ? 2 : 1;
    for (let q = 0; q < extra; q++) {
      const a = R() * TAU, u = 0.35 + R() * 0.3, x = I.x + Math.cos(a) * I.r * u, z = I.z + Math.sin(a) * I.r * u, L = I.D * (0.25 + R() * 0.35), r0 = I.r * (0.1 + R() * 0.08), y0 = Math.max(T.bottomOf(I, u) + 6, rockAt(x, z, r0));
      const tube = tubeGeo([[x, y0, z, r0], [x + (R() - 0.5) * 4, y0 - L * 0.45, z + (R() - 0.5) * 4, r0 * 0.6], [x + (R() - 0.5) * 6, y0 - L * 0.8, z + (R() - 0.5) * 6, r0 * 0.25], [x, y0 - L, z, 0.2]], 9);
      tint(tube, STRATA[q % STRATA.length].clone().lerp(DEEP, 0.5)); parts.push(tube);
    }
  }
  // roots and vines dangling from the edge
  const nv = cloud ? 0 : I.small ? 2 : Math.round(I.r / 9);
  for (let q = 0; q < nv; q++) {
    const m = Math.floor(R() * M), a = m / M * TAU, r = rims[m] + 0.2, x = I.x + Math.cos(a) * r, z = I.z + Math.sin(a) * r, y = tops[m] - 1.2, L = 4 + R() * (I.small ? 5 : 18), w = 0.12 + R() * 0.18;
    const sway = (R() - 0.5) * 2.5, out = 0.6 + R();
    const v = tubeGeo([[x, y + 0.6, z, w], [x + Math.cos(a) * out, y - L * 0.4, z + Math.sin(a) * out, w * 0.85], [x + Math.cos(a) * out * 1.2 + sway, y - L * 0.75, z + Math.sin(a) * out * 1.2, w * 0.6], [x + Math.cos(a) * out + sway * 1.4, y - L, z + Math.sin(a) * out, 0.03]], 4);
    tint(v, R() < 0.5 ? '#4f8a3c' : '#6b4f36'); parts.push(v);
  }
  return merge(parts);
}
// crystals growing out of the rock (Crystal Hollows, the Roost, the harps' islets)
export function crystalGeo(I, n, colors) {
  const R = rng(I.seed * 7 + 1), parts = [];
  for (let q = 0; q < n; q++) {
    const a = R() * TAU, u = 0.55 + R() * 0.4, x = I.x + Math.cos(a) * I.r * u, z = I.z + Math.sin(a) * I.r * u, y = T.bottomOf(I, u) + 2 + R() * 6;
    const h = 2 + R() * 6, w = 0.5 + R() * 1.2;
    const g = new THREE.ConeGeometry(w, h, 5, 1); g.translate(0, -h / 2, 0);
    g.rotateZ((R() - 0.5) * 0.9); g.rotateX((R() - 0.5) * 0.9); g.translate(x, y, z);
    tint(g, colors[q % colors.length]); parts.push(g);
  }
  return merge(parts);
}

// ---------- all the islands, with their two levels of detail ----------
export class Islands {
  constructor(root, cfg) {
    this.root = root; this.cfg = cfg; this.list = [];
    this.topMat = worldMat({ vc: true, terrain: true, corr: 'frag', wrap: 0.3 });
    this.rockMat = worldMat({ vc: true, corr: 'vert', wrap: 0.45 });
    this.near = cfg.far > 1000 ? 380 : 280;
  }
  async build(progress = () => {}) {
    const list = T.ISLANDS, t0 = performance.now(); let t = t0;
    for (let i = 0; i < list.length; i++) {
      const I = list[i];
      const sNear = I.small ? 1.25 : I.r < 45 ? 1.6 : 2, sFar = I.small ? 2.5 : clamp(I.r / 22, 4, 9);
      const near = new THREE.Mesh(topGeo(I, sNear), this.topMat), far = new THREE.Mesh(topGeo(I, sFar), this.topMat);
      near.receiveShadow = far.receiveShadow = true; near.visible = false;
      const under = new THREE.Mesh(undersideGeo(I), this.rockMat);
      this.root.add(near, far, under);
      this.list.push({ I, near, far, under, lod: 'far' });
      if (performance.now() - t > 30) { progress((i + 1) / list.length); await new Promise(r => setTimeout(r, 0)); t = performance.now(); }
    }
    progress(1);
  }
  update(cam) {
    const p = cam.position;
    for (const L of this.list) {
      const d = Math.hypot(p.x - L.I.x, p.z - L.I.z) - L.I.rmax, want = d < this.near ? 'near' : 'far';
      if (want !== L.lod) { L.lod = want; L.near.visible = want === 'near'; L.far.visible = want === 'far'; }
    }
  }
  // the detailed top of every island near a point, right now (after arriving)
  warm(cam) { this.update(cam); }
}
