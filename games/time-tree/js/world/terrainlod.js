// Drawing a world kilometres wide: the ground is split into square tiles in a quadtree. Close to the camera
// the tiles are small and detailed (2 m between points), far away big and coarse. Tiles are worked out in
// background workers a few at a time, and a tile is only swapped for its four detailed children when all
// four are ready, so there are never holes. Short "skirts" hang down at the edges to hide the cracks.
import { THREE } from '../core/engine.js';

const RES = 32;
function makeWorker() { return new Worker(new URL('./tileworker.js', import.meta.url), { type: 'module' }); }

export class TerrainLOD {
  // T: the era's terrain module (height, groundColor); o: { root, leaf, split, workers }
  constructor(scene, material, T, era, o = {}) {
    this.scene = scene; this.mat = material; this.T = T; this.era = era;
    this.root = o.root || 8192; this.leaf = o.leaf || 64; this.split = o.split || 1.8; this.keep = o.keep || 1024;
    this.budget = o.budget || 5; this.maxNodes = o.maxNodes || 520;
    this.nodes = new Map(); this.visible = new Set(); this.queue = new Set(); this.frame = 0;
    this.index = this.makeIndex();
    this.group = new THREE.Group(); scene.add(this.group);
    this.workers = []; this.jobs = new Map(); this.done = []; this.nextId = 1;
    try {
      const n = Math.max(1, Math.min(o.workers || 3, (navigator.hardwareConcurrency || 2) - 1));
      for (let i = 0; i < n; i++) {
        const w = makeWorker(); w.busy = 0;
        w.onmessage = (e) => { w.busy--; const job = this.jobs.get(e.data.id); this.jobs.delete(e.data.id); if (!job) return; if (job.resolve) job.resolve(e.data.C || e.data.H); else this.done.push([job, e.data]); };
        w.onerror = (err) => { console.warn('terrain worker failed, building on the page instead', err.message || err); this.workers = []; };
        this.workers.push(w);
      }
    } catch (e) { this.workers = []; }
  }
  dispose() {
    for (const w of this.workers) w.terminate();
    for (const n of this.nodes.values()) if (n.mesh) { n.mesh.geometry.setIndex(null); n.mesh.geometry.dispose(); }
    this.scene.remove(this.group); this.nodes.clear();
  }
  request(n) {
    if (n.pending || n.mesh || !this.workers.length) return;
    const w = this.workers.reduce((a, b) => (b.busy < a.busy ? b : a));
    if (w.busy >= 3) return;
    const id = this.nextId++, s = n.size / RES;
    n.pending = true; this.jobs.set(id, n); w.busy++;
    w.postMessage({ era: this.era, id, x0: n.cx - n.size / 2, z0: n.cz - n.size / 2, s, G: RES + 3, W: RES + 1 });
  }
  // a big square grid of heights, worked out in the workers (split in strips across all of them)
  bake(x0, z0, s, N) {
    if (!this.workers.length) {
      const H = new Float32Array(N * N);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = this.T.height(x0 + i * s, z0 + j * s);
      return Promise.resolve(H);
    }
    const strips = this.workers.length * 2, rows = Math.ceil(N / strips), out = new Float32Array(N * N), parts = [];
    for (let k = 0; k < strips; k++) {
      const j0 = k * rows, nr = Math.min(rows, N - j0); if (nr <= 0) break;
      parts.push(new Promise(resolve => {
        const w = this.workers[k % this.workers.length], id = this.nextId++;
        this.jobs.set(id, { resolve: (H) => { for (let j = 0; j < nr; j++) for (let i = 0; i < N; i++) out[(j0 + j) * N + i] = H[j * N + i]; resolve(); } });
        w.busy++;
        w.postMessage({ era: this.era, kind: 'bake', id, x0, z0: z0 + j0 * s, s, N, rows: nr });
      }));
    }
    return Promise.all(parts).then(() => out);
  }
  // the ground's colours on an N x N grid (linear RGB bytes), worked out by the workers in strips
  bakeColors(x0, z0, s, N) {
    const out = new Uint8Array(N * N * 3);
    if (!this.workers.length) return Promise.resolve(out);
    const strips = this.workers.length * 2, rows = Math.ceil(N / strips), parts = [];
    for (let k = 0; k < strips; k++) {
      const j0 = k * rows, nr = Math.min(rows, N - j0); if (nr <= 0) break;
      parts.push(new Promise(resolve => {
        const w = this.workers[k % this.workers.length], id = this.nextId++;
        this.jobs.set(id, { resolve: (C) => { out.set(C, j0 * N * 3); resolve(); } });
        w.busy++;
        w.postMessage({ era: this.era, kind: 'colors', id, x0, z0: z0 + j0 * s, s, N, rows: nr });
      }));
    }
    return Promise.all(parts).then(() => out);
  }
  makeIndex() {
    const W = RES + 1, idx = [];
    for (let z = 0; z < RES; z++) for (let x = 0; x < RES; x++) { const a = z * W + x, b = a + W; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const base = W * W, edges = this.edges = [];
    for (let i = 0; i < W; i++) edges.push(i);
    for (let i = 1; i < W; i++) edges.push(i * W + RES);
    for (let i = RES - 1; i >= 0; i--) edges.push(RES * W + i);
    for (let i = RES - 1; i >= 1; i--) edges.push(i * W);
    const E = edges.length;
    for (let i = 0; i < E; i++) { const a = edges[i], b = edges[(i + 1) % E], sa = base + i, sb = base + (i + 1) % E; idx.push(a, sa, b, b, sa, sb, a, b, sa, b, sb, sa); }
    return new THREE.Uint32BufferAttribute(idx, 1);
  }
  node(size, cx, cz) {
    const k = size + ':' + cx + ':' + cz;
    let n = this.nodes.get(k);
    if (!n) { n = { k, size, cx, cz, mesh: null, used: 0 }; this.nodes.set(k, n); }
    return n;
  }
  // the work a worker does, done here (only without workers)
  compute(n) {
    const s = n.size / RES, G = RES + 3, W = RES + 1, x0 = n.cx - n.size / 2, z0 = n.cz - n.size / 2, T = this.T;
    const H = new Float32Array(G * G);
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) H[j * G + i] = T.height(x0 + (i - 1) * s, z0 + (j - 1) * s);
    const C = new Uint8Array(W * W * 3), R = new Uint8Array(W * W);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const gi = (j + 1) * G + (i + 1), nx = (H[gi - 1] - H[gi + 1]) / (2 * s), nz = (H[gi - G] - H[gi + G]) / (2 * s), ny = 1 / Math.hypot(nx, 1, nz);
      const g = T.groundColor(x0 + i * s, z0 + j * s, H[gi], ny), v = j * W + i;
      C[v * 3] = Math.min(255, g.c[0] * 255); C[v * 3 + 1] = Math.min(255, g.c[1] * 255); C[v * 3 + 2] = Math.min(255, g.c[2] * 255); R[v] = g.rock * 255;
    }
    return { H, C, R };
  }
  build(n, D = this.compute(n)) {
    n.pending = false;
    const { H, C, R } = D, s = n.size / RES, W = RES + 1, G = RES + 3, x0 = n.cx - n.size / 2, z0 = n.cz - n.size / 2;
    const E = this.edges.length, V = W * W + E;
    const pos = new Float32Array(V * 3), nor = new Float32Array(V * 3), col = new Uint8Array(V * 3), rock = new Uint8Array(V);
    let minY = 1e9, maxY = -1e9;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const v = j * W + i, gi = (j + 1) * G + (i + 1), h = H[gi];
      pos[v * 3] = x0 + i * s; pos[v * 3 + 1] = h; pos[v * 3 + 2] = z0 + j * s;
      if (h < minY) minY = h; if (h > maxY) maxY = h;
      let nx = (H[gi - 1] - H[gi + 1]) / (2 * s), nz = (H[gi - G] - H[gi + G]) / (2 * s);
      const l = Math.hypot(nx, 1, nz); nor[v * 3] = nx / l; nor[v * 3 + 1] = 1 / l; nor[v * 3 + 2] = nz / l;
    }
    col.set(C, 0); rock.set(R, 0);
    const drop = 1.5 + n.size * 0.01;
    this.edges.forEach((e, i) => {
      const v = W * W + i;
      pos[v * 3] = pos[e * 3]; pos[v * 3 + 1] = pos[e * 3 + 1] - drop; pos[v * 3 + 2] = pos[e * 3 + 2];
      nor[v * 3] = nor[e * 3]; nor[v * 3 + 1] = nor[e * 3 + 1]; nor[v * 3 + 2] = nor[e * 3 + 2];
      col[v * 3] = col[e * 3]; col[v * 3 + 1] = col[e * 3 + 1]; col[v * 3 + 2] = col[e * 3 + 2]; rock[v] = rock[e];
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
    g.setAttribute('rock', new THREE.BufferAttribute(rock, 1, true));
    g.setIndex(this.index);
    g.boundingBox = new THREE.Box3(new THREE.Vector3(x0, minY - drop, z0), new THREE.Vector3(x0 + n.size, maxY, z0 + n.size));
    g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, this.mat);
    m.receiveShadow = true; m.matrixAutoUpdate = false; m.visible = false;
    this.group.add(m);
    n.mesh = m; n.minY = minY; n.maxY = maxY; n.H = H;
  }
  async prebuild(onProgress) {
    const list = [];
    for (let size = this.root; size >= this.keep; size /= 2) {
      const cnt = this.root / size;
      for (let j = 0; j < cnt; j++) for (let i = 0; i < cnt; i++) list.push(this.node(size, -this.root / 2 + (i + 0.5) * size, -this.root / 2 + (j + 0.5) * size));
    }
    if (this.workers.length) {
      let left = list.length;
      while (left > 0) {
        for (const n of list) if (!n.mesh && !n.pending) this.request(n);
        await new Promise(r => setTimeout(r, 10));
        while (this.done.length) { const [n, D] = this.done.shift(); if (!n.mesh) { this.build(n, D); left--; } }
        onProgress && onProgress(1 - left / list.length);
        if (!this.workers.length) break;
      }
      if (!this.workers.length) for (const n of list) if (!n.mesh) this.build(n);
      return;
    }
    let t = performance.now();
    for (let i = 0; i < list.length; i++) {
      this.build(list[i]);
      if (performance.now() - t > 40) { onProgress && onProgress(i / list.length); await new Promise(r => setTimeout(r, 0)); t = performance.now(); }
    }
  }
  update(cam, ahead) {
    this.frame++;
    const want = [], cp = cam.position, self = this;
    function d1(p, n) { const dx = Math.max(Math.abs(p.x - n.cx) - n.size / 2, 0), dz = Math.max(Math.abs(p.z - n.cz) - n.size / 2, 0); const y = p.y - Math.min(Math.max(p.y, n.minY ?? 0), n.maxY ?? 600); return Math.hypot(dx, dz, y * 0.5); }
    function dist(n) { return ahead ? Math.min(d1(cp, n), d1(ahead, n)) : d1(cp, n); }
    function visit(n) {
      n.used = self.frame;
      if (n.size > self.leaf && dist(n) < n.size * self.split) {
        const h = n.size / 2, q = h / 2, kids = [self.node(h, n.cx - q, n.cz - q), self.node(h, n.cx + q, n.cz - q), self.node(h, n.cx - q, n.cz + q), self.node(h, n.cx + q, n.cz + q)];
        for (const k of kids) k.used = self.frame;
        if (kids.every(k => k.mesh)) { kids.forEach(visit); return; }
        for (const k of kids) if (!k.mesh && !k.pending) { k.prio = dist(k) / k.size; self.queue.add(k); }
      }
      want.push(n);
    }
    visit(this.node(this.root, 0, 0));
    const now = new Set(want);
    for (const n of this.visible) if (!now.has(n) && n.mesh) n.mesh.visible = false;
    for (const n of now) if (n.mesh) n.mesh.visible = true;
    this.visible = now;
    const t0 = performance.now();
    while (this.done.length && performance.now() - t0 < this.budget) { const [n, D] = this.done.shift(); if (this.nodes.get(n.k) === n && !n.mesh) this.build(n, D); else n.pending = false; }
    if (this.queue.size) {
      const q = [...this.queue].sort((a, b) => a.prio - b.prio);
      for (const n of q) {
        if (n.mesh || n.used < this.frame - 1) { this.queue.delete(n); continue; }
        if (this.workers.length) { this.request(n); if (n.pending) this.queue.delete(n); }
        else { if (performance.now() - t0 > this.budget) break; this.queue.delete(n); this.build(n); }
      }
      for (const n of this.queue) if (n.used < this.frame - 2) this.queue.delete(n);
    }
    if (this.nodes.size > this.maxNodes && this.frame % 30 === 0) {
      const old = [...this.nodes.values()].filter(n => n.mesh && !n.pending && n.size < this.keep && !now.has(n)).sort((a, b) => a.used - b.used);
      for (const n of old.slice(0, this.nodes.size - this.maxNodes)) { this.group.remove(n.mesh); n.mesh.geometry.setIndex(null); n.mesh.geometry.dispose(); n.mesh = null; n.H = null; this.nodes.delete(n.k); }
    }
  }
  // make the ground around a point detailed right now (after a teleport); with workers it may take a few frames
  warm(cam, frames = 60) {
    const b = this.budget; this.budget = 1000;
    for (let i = 0; i < frames; i++) { this.update(cam); if (!this.queue.size && !this.done.length && !this.jobs.size) break; }
    this.budget = b;
  }
  get pendingCount() { return this.queue.size + this.jobs.size + this.done.length; }
  // the height of the ground as it is drawn (the tiles are a little coarser than the real shape)
  heightAt(x, z) {
    let best = null;
    for (const n of this.visible) {
      if (!n.mesh) continue;
      const h = n.size / 2;
      if (x < n.cx - h || x > n.cx + h || z < n.cz - h || z > n.cz + h) continue;
      if (!best || n.size < best.size) best = n;
    }
    if (!best || best.size > 128) return null;
    const W = RES + 1, s = best.size / RES, P = best.mesh.geometry.attributes.position.array;
    const fx = (x - (best.cx - best.size / 2)) / s, fz = (z - (best.cz - best.size / 2)) / s;
    const i = Math.min(RES - 1, Math.max(0, Math.floor(fx))), j = Math.min(RES - 1, Math.max(0, Math.floor(fz))), u = fx - i, v = fz - j;
    const a = j * W + i, b = a + W, ha = P[a * 3 + 1], ha1 = P[(a + 1) * 3 + 1], hb = P[b * 3 + 1], hb1 = P[(b + 1) * 3 + 1];
    return u + v <= 1 ? ha + u * (ha1 - ha) + v * (hb - ha) : hb1 + (1 - u) * (hb - hb1) + (1 - v) * (ha1 - hb1);
  }
}
