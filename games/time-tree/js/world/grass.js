// Grass: thousands of little tufts of blades near the camera, coloured like the ground they grow from,
// bending in rolling gusts of wind and leaning away as you walk through. The ground is split into 16 m
// patches that are worked out once and kept; tall golden grass grows in the Amber Fields.
import { THREE, worldMat, U, tint, merge } from '../core/engine.js';
import { hash2, rng } from '../core/noise.js';

const CH = 16;
function tuftGeo(seed, blades, h, w) {
  const R = rng(seed), parts = [];
  for (let b = 0; b < blades; b++) {
    const a = R() * Math.PI * 2, d = R() * 0.28, bh = h * (0.6 + R() * 0.55), bw = w * (0.8 + R() * 0.4), lean = (R() - 0.5) * 0.5;
    const pos = [], idx = [], colr = [];
    const segs = 3;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs, y = t * bh, hw = bw * 0.5 * (1 - t * 0.92), off = lean * t * t * bh;
      pos.push(-hw, y, off, hw, y, off);
      const k = 0.72 + t * 0.48; colr.push(k, k, k, k, k, k);
    }
    for (let s = 0; s < segs; s++) { const q = s * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    g.rotateY(a); g.translate(Math.cos(a) * d, 0, Math.sin(a) * d);
    const ng = g.toNonIndexed(); const n = ng.attributes.position.count;
    const nor = new Float32Array(n * 3); for (let i = 0; i < n; i++) nor[i * 3 + 1] = 1;
    ng.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    const cc = new Float32Array(n * 3), cl = new Float32Array(colr), ix = g.index.array;
    for (let i = 0; i < n; i++) { const v = ix[i]; cc[i * 3] = cl[v * 3]; cc[i * 3 + 1] = cl[v * 3 + 1]; cc[i * 3 + 2] = cl[v * 3 + 2]; }
    ng.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    parts.push(ng);
  }
  return merge(parts);
}

export class Grass {
  constructor(scene, T, rules, cfg) {
    this.scene = scene; this.T = T; this.rules = rules; this.cfg = cfg;
    this.R = cfg.grassR; U.uLod.value.w = this.R;
    this.chunks = new Map(); this.active = []; this.lastKey = '';
    const mk = (geo, h, bend, cap) => {
      const m = worldMat({ vc: true, corr: 'inst', shrink: 0.45, grass: true, grassH: h, grassBend: bend, double: true, wrap: 0.6 });
      const im = new THREE.InstancedMesh(geo, m, cap); im.count = 0; im.frustumCulled = false; im.receiveShadow = true;
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
      scene.add(im); return im;
    };
    const cap = Math.ceil(Math.PI * this.R * this.R * 1.3 * cfg.grass) + 2000;
    this.short = mk(tuftGeo(7, 9, 0.52, 0.085), 0.65, 0.3, cap);
    this.tall = mk(tuftGeo(9, 8, 1.35, 0.12), 1.5, 0.5, Math.ceil(cap * 0.7));
  }
  makeChunk(ci, cj) {
    const T = this.T, x0 = ci * CH, z0 = cj * CH, dens = this.cfg.grass;
    // the ground's colour and how much grass grows, on a 4 m grid (blended in between)
    const G = 5, gc = new Float32Array(G * G * 3), gg = new Float32Array(G * G), gt = new Float32Array(G * G), gv = new Float32Array(G * G);
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const x = x0 + i * 4, z = z0 + j * 4, h = T.height(x, z);
      const ny = 1 / Math.hypot((T.height(x + 1, z) - h), 1, (T.height(x, z + 1) - h));
      const c = T.groundColor(x, z, h, ny), g = T.growth(x, z, h, ny), q = j * G + i;
      gc[q * 3] = c.c[0]; gc[q * 3 + 1] = c.c[1]; gc[q * 3 + 2] = c.c[2];
      gg[q] = this.rules.grass ? this.rules.grass(x, z, g) : g.grass; gt[q] = g.tall; gv[q] = g.village || 0;
    }
    const bl = (arr, fx, fz, k = 0, st = 1) => {
      const i = Math.min(G - 2, Math.floor(fx)), j = Math.min(G - 2, Math.floor(fz)), u = fx - i, v = fz - j;
      const a = arr[(j * G + i) * st + k], b = arr[(j * G + i + 1) * st + k], c = arr[((j + 1) * G + i) * st + k], d = arr[((j + 1) * G + i + 1) * st + k];
      return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
    };
    const S = [], Tl = [], step = 1 / Math.sqrt(1.25 * dens), n = Math.ceil(CH / step);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      const r1 = hash2(ci * 64 + a, cj * 64 + b, 21), r2 = hash2(ci * 64 + a, cj * 64 + b, 22), r3 = hash2(ci * 64 + a, cj * 64 + b, 23);
      const lx = (a + r1) * step, lz = (b + r2) * step; if (lx >= CH || lz >= CH) continue;
      const fx = lx / 4, fz = lz / 4;
      const grow = bl(gg, fx, fz), tall = bl(gt, fx, fz), lawn = bl(gv, fx, fz);   // the village keeps its grass short
      if (r3 > grow * 1.15) continue;
      const x = x0 + lx, z = z0 + lz;
      if (this.rules.grassBlocked ? this.rules.grassBlocked(x, z) : (this.rules.blocked && this.rules.blocked(x, z, true))) continue;
      const y = T.height(x, z) - 0.04;
      const isTall = r3 < tall * 0.9;
      const s = (0.7 + hash2(ci * 64 + a, cj * 64 + b, 24) * 0.6) * (isTall ? 1 : 0.6 + grow * 0.5) * (1 - lawn * 0.58);
      q.setFromAxisAngle(up, r1 * 6.283); m.compose(p.set(x, y, z), q, sc.set(s, s * (0.8 + r2 * 0.5), s));
      const k = 1.08 + (r2 - 0.5) * 0.2;
      const cr = bl(gc, fx, fz, 0, 3) * k, cg = bl(gc, fx, fz, 1, 3) * k * 1.04, cb = bl(gc, fx, fz, 2, 3) * k;
      const L = isTall ? Tl : S; for (let e = 0; e < 16; e++) L.push(m.elements[e]); L.push(cr, cg, cb);
    }
    return { short: new Float32Array(S), tall: new Float32Array(Tl) };
  }
  update(cam) {
    const p = cam.position, ci = Math.floor(p.x / CH), cj = Math.floor(p.z / CH), n = Math.ceil(this.R / CH) + 1;
    const want = [];
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) {
      const cx = (ci + a + 0.5) * CH, cz = (cj + b + 0.5) * CH;
      if (Math.hypot(cx - p.x, cz - p.z) < this.R + CH) want.push((ci + a) * 100000 + (cj + b));
    }
    // a few new patches per frame, nearest first
    let made = 0; const t0 = performance.now();
    for (const k of want) {
      if (this.chunks.has(k)) continue;
      if (performance.now() - t0 > 4) break;
      const i = Math.round(k / 100000), j = k - i * 100000;
      this.chunks.set(k, this.makeChunk(i, j)); made++;
    }
    const key = ci + ',' + cj + ':' + made;
    if (key === this.lastKey && !made) return;
    this.lastKey = key;
    for (const [im, f] of [[this.short, 'short'], [this.tall, 'tall']]) {
      const M = im.instanceMatrix.array, C = im.instanceColor.array, cap = im.instanceMatrix.count;
      let c = 0;
      for (const k of want) {
        const ch = this.chunks.get(k); if (!ch) continue;
        const L = ch[f];
        for (let o = 0; o < L.length && c < cap; o += 19, c++) { M.set(L.subarray(o, o + 16), c * 16); C[c * 3] = L[o + 16]; C[c * 3 + 1] = L[o + 17]; C[c * 3 + 2] = L[o + 18]; }
      }
      im.count = c; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
    }
    if (this.chunks.size > want.length * 2 + 60) {
      const keep = new Set(want);
      for (const k of this.chunks.keys()) if (!keep.has(k)) this.chunks.delete(k);
    }
  }
}
