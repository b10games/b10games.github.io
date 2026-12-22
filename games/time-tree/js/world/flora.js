// Planting the world: trees, stones, bushes, flowers and reeds are placed by rules (region, slope, water,
// roads, clearings) on a grid of 64 m cells, always the same way, so the forest is identical every visit.
// Only cells around the camera are worked out. Each kind is drawn with two instanced meshes: the detailed
// shape near the camera and a simple one far away, dissolving into each other with no popping.
import { THREE, worldMat, U, clamp } from '../core/engine.js';
import { hash2 } from '../core/noise.js';
import { KINDS } from './plants.js';

const CELL = 64;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();

export class Flora {
  // rules: { trees(x, z, h, ny, rand) -> [kind, scale] | null, small(...) -> [kind, scale] | null }
  constructor(scene, T, rules, cfg, o = {}) {
    this.scene = scene; this.T = T; this.rules = rules; this.cfg = cfg;
    this.cells = new Map(); this.meshes = {}; this.last = new THREE.Vector3(1e9, 0, 1e9); this.dirty = true;
    U.uLod.value.set(cfg.near, cfg.far, Math.max(10, cfg.near * 0.12), 0);
    for (const k of o.kinds || Object.keys(KINDS)) {
      const K = KINDS[k];
      const mk = (far) => {
        const geo = K.make({ far });
        const mat = worldMat({ vc: true, wind: K.wind || 0, windH: K.H, corr: 'inst', crown: true, leaf: !!K.leaf, glow: !!K.glow, fade: K.nofar ? (K.small ? null : 'near') : (far ? 'far' : 'near'), double: !!K.double, wrap: K.rock ? 0.25 : 0.45, see: !far && !!K.leaf });
        const cap = far ? 9000 : (K.small ? 6000 : 3000);
        const im = new THREE.InstancedMesh(geo, mat, cap);
        im.count = 0; im.frustumCulled = false; im.castShadow = !far && !!K.shadow; im.receiveShadow = !K.small || !!K.flower;
        im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
        scene.add(im);
        return im;
      };
      this.meshes[k] = { near: mk(false), far: K.nofar ? null : mk(true), K };
    }
  }
  key(i, j) { return i * 10000 + j; }
  // the plants of one cell: big ones (seen from far) and, when asked, the small ones near the camera
  makeCell(i, j, small) {
    const k = this.key(i, j);
    let c = this.cells.get(k);
    if (!c) { c = { i, j, big: null, small: null, cols: [] }; this.cells.set(k, c); }
    const T = this.T, R = this.rules, x0 = i * CELL, z0 = j * CELL;
    const add = (list, kind, x, y, z, s, rot, tint) => { (list[kind] || (list[kind] = [])).push(x, y, z, rot, s, tint); };
    const ny = (x, z, h) => { const a = T.height(x + 1.5, z) - h, b = T.height(x, z + 1.5) - h; return 1 / Math.hypot(a / 1.5, 1, b / 1.5); };
    if (!c.big) {
      const list = {}, step = 8;
      for (let a = 0; a < CELL / step; a++) for (let b = 0; b < CELL / step; b++) {
        const r1 = hash2(i * 8 + a, j * 8 + b, 1), r2 = hash2(i * 8 + a, j * 8 + b, 2), r3 = hash2(i * 8 + a, j * 8 + b, 3);
        const x = x0 + (a + r1) * step, z = z0 + (b + r2) * step;
        if (R.blocked(x, z)) continue;
        const h = T.height(x, z), n = ny(x, z, h);
        const pick = R.trees(x, z, h, n, r3, hash2(i * 8 + a, j * 8 + b, 4));
        if (!pick) continue;
        const [kind, s] = pick, K = KINDS[kind], rot = r1 * 6.283;
        const tint = 0.86 + r2 * 0.28;
        add(list, kind, x, h - (K.rock ? 0.3 * s : 0.05), z, s, rot, tint);
        if (K.r > 0) c.cols.push(x, z, K.r * s, h + (K.rock ? s * 0.95 : 40), K.rock ? 1 : 0);
      }
      c.big = list;
    }
    if (small && !c.small) {
      const list = {}, step = 4;
      for (let a = 0; a < CELL / step; a++) for (let b = 0; b < CELL / step; b++) {
        const r1 = hash2(i * 16 + a, j * 16 + b, 11), r2 = hash2(i * 16 + a, j * 16 + b, 12), r3 = hash2(i * 16 + a, j * 16 + b, 13);
        const x = x0 + (a + r1) * step, z = z0 + (b + r2) * step;
        if (R.blocked(x, z, true)) continue;
        const h = T.height(x, z);
        const pick = R.small(x, z, h, ny(x, z, h), r3, hash2(i * 16 + a, j * 16 + b, 14));
        if (!pick) continue;
        const [kind, s] = pick;
        add(list, kind, x, h - 0.05, z, s, r1 * 6.283, 0.88 + r2 * 0.24);
        if (KINDS[kind].r > 0) c.cols.push(x, z, KINDS[kind].r * s, h + s * 0.9, 1);
      }
      c.small = list;
    }
    return c;
  }
  // plant everything around a point now (at the start, behind the loading screen)
  async prebuild(p, onProgress) {
    const far = this.cfg.far, n = Math.ceil(far / CELL), ci = Math.floor(p.x / CELL), cj = Math.floor(p.z / CELL);
    const todo = [];
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (Math.hypot(a, b) * CELL <= far + CELL) todo.push([ci + a, cj + b, Math.hypot(a, b) * CELL < this.cfg.near + CELL * 1.5]);
    let t = performance.now();
    for (let k = 0; k < todo.length; k++) {
      this.makeCell(todo[k][0], todo[k][1], todo[k][2]);
      if (performance.now() - t > 30) { onProgress && onProgress(k / todo.length); await new Promise(r => setTimeout(r, 0)); t = performance.now(); }
    }
    this.dirty = true; this.update(p, true);
  }
  update(cam, force) {
    const p = cam.position || cam;
    // new cells come in a few at a time
    const far = this.cfg.far, near = this.cfg.near, n = Math.ceil(far / CELL), ci = Math.floor(p.x / CELL), cj = Math.floor(p.z / CELL);
    const t0 = performance.now();
    let made = 0;
    for (let r = 0; r <= n && performance.now() - t0 < 3; r++) {
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
        if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
        const d = Math.hypot(a, b) * CELL; if (d > far + CELL) continue;
        const c = this.cells.get(this.key(ci + a, cj + b)), wantSmall = d < near + CELL * 1.5;
        if (!c || !c.big || (wantSmall && !c.small)) { this.makeCell(ci + a, cj + b, wantSmall); made++; if (performance.now() - t0 > 3) break; }
      }
    }
    if (made) this.dirty = true;
    const moved = Math.hypot(p.x - this.last.x, p.z - this.last.z);
    if (!force && !(moved > 16 || (this.dirty && moved > 4) || (this.dirty && made === 0))) return;
    this.last.set(p.x, 0, p.z); this.dirty = false;
    this.rebuild(p);
    // forget cells far behind
    if (this.cells.size > 4000) for (const [k, c] of this.cells) if (Math.hypot((c.i + 0.5) * CELL - p.x, (c.j + 0.5) * CELL - p.z) > far * 1.6) this.cells.delete(k);
  }
  rebuild(p) {
    const far = this.cfg.far, near = this.cfg.near, band = U.uLod.value.z, n = Math.ceil(far / CELL), ci = Math.floor(p.x / CELL), cj = Math.floor(p.z / CELL);
    const cnt = {};
    for (const k in this.meshes) cnt[k] = [0, 0];
    const put = (im, idx, x, y, z, rot, s, tint) => {
      _q.setFromAxisAngle(_y, rot); _m.compose(_p.set(x, y, z), _q, _s.set(s, s, s)); im.setMatrixAt(idx, _m);
      im.instanceColor.setXYZ(idx, tint, tint * (0.97 + (tint - 1) * 0.2), tint * 0.95);
    };
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) {
      const c = this.cells.get(this.key(ci + a, cj + b)); if (!c || !c.big) continue;
      const cd = Math.hypot((c.i + 0.5) * CELL - p.x, (c.j + 0.5) * CELL - p.z);
      if (cd > far + CELL) continue;
      for (const lists of [c.big, cd < near + CELL * 1.5 ? c.small : null]) {
        if (!lists) continue;
        for (const kind in lists) {
          const M = this.meshes[kind], L = lists[kind], C = cnt[kind];
          for (let q = 0; q < L.length; q += 6) {
            const x = L[q], z = L[q + 2], d = Math.hypot(x - p.x, z - p.z);
            if (d < near + band && C[0] < M.near.instanceMatrix.count) put(M.near, C[0]++, x, L[q + 1], z, L[q + 3], L[q + 4], L[q + 5]);
            if (M.far && d > near - band && d < far && C[1] < M.far.instanceMatrix.count) put(M.far, C[1]++, x, L[q + 1], z, L[q + 3], L[q + 4], L[q + 5]);
          }
        }
      }
    }
    for (const k in this.meshes) {
      const M = this.meshes[k];
      M.near.count = cnt[k][0]; M.near.instanceMatrix.needsUpdate = true; M.near.instanceColor.needsUpdate = true;
      if (M.far) { M.far.count = cnt[k][1]; M.far.instanceMatrix.needsUpdate = true; M.far.instanceColor.needsUpdate = true; }
    }
    this.counts = cnt;
  }
  // trunks and stones near a point: [x, z, r, top, solidTop]
  collidersNear(x, z, out = []) {
    out.length = 0;
    const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const c = this.cells.get(this.key(ci + a, cj + b)); if (!c) continue;
      const L = c.cols;
      for (let q = 0; q < L.length; q += 5) if (Math.abs(L[q] - x) < 12 && Math.abs(L[q + 1] - z) < 12) out.push(L[q], L[q + 1], L[q + 2], L[q + 3], L[q + 4]);
    }
    return out;
  }
}
