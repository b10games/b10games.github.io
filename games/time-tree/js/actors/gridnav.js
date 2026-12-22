// Finding the way round a village that has no streets laid out in advance (Aerie's round plaza and its
// rings of houses, the temple's terrace): a grid of points over the open ground, each joined to its
// neighbours where nothing stands in between, searched with A*. The path is then pulled straight wherever
// a straight walk is clear, so people don't zigzag from point to point.
export class GridNav {
  // free(x, z): can someone stand here? cx, cz, R: the area; step: metres between points
  constructor(free, cx, cz, R, step = 6) {
    this.free = free; this.N = [];
    const idx = new Map(), key = (i, j) => i * 4096 + j, n = Math.ceil(R / step);
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const x = cx + i * step, z = cz + j * step;
      if (Math.hypot(x - cx, z - cz) > R || !free(x, z)) continue;
      idx.set(key(i, j), this.N.length); this.N.push({ x, z, e: [], i, j });
    }
    for (let a = 0; a < this.N.length; a++) {
      const { i, j } = this.N[a];
      for (const [di, dj] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
        const b = idx.get(key(i + di, j + dj)); if (b === undefined) continue;
        const A = this.N[a], B = this.N[b];
        if (this.clear(A.x, A.z, B.x, B.z)) { const d = Math.hypot(A.x - B.x, A.z - B.z); A.e.push([b, d]); B.e.push([a, d]); }
      }
    }
  }
  // nothing in the way along a straight line?
  clear(x0, z0, x1, z1) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 1.2));
    for (let k = 1; k < n; k++) { const t = k / n; if (!this.free(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t)) return false; }
    return true;
  }
  nearest(x, z) {
    let best = -1, bd = 1e9;
    for (let i = 0; i < this.N.length; i++) { const n = this.N[i], d = Math.hypot(n.x - x, n.z - z); if (d < bd && (d < 4 || this.clear(x, z, n.x, n.z))) { bd = d; best = i; } }
    if (best < 0) for (let i = 0; i < this.N.length; i++) { const n = this.N[i], d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; best = i; } }
    return best;
  }
  route(x0, z0, x1, z1) {
    if (this.clear(x0, z0, x1, z1) || !this.N.length) return [[x1, z1]];
    const a = this.nearest(x0, z0), b = this.nearest(x1, z1), N = this.N;
    if (a < 0 || b < 0) return [[x1, z1]];
    const g = new Float32Array(N.length).fill(1e9), from = new Int32Array(N.length).fill(-1), done = new Uint8Array(N.length);
    const h = i => Math.hypot(N[i].x - N[b].x, N[i].z - N[b].z);
    // a small binary heap of [f, node]
    const heap = [], push = (f, i) => { heap.push([f, i]); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = c * 2 + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top; };
    g[a] = 0; push(h(a), a);
    while (heap.length) {
      const [, u] = pop(); if (done[u]) continue; done[u] = 1; if (u === b) break;
      for (const [v, w] of N[u].e) if (!done[v] && g[u] + w < g[v]) { g[v] = g[u] + w; from[v] = u; push(g[v] + h(v), v); }
    }
    if (from[b] < 0 && a !== b) return [[x1, z1]];
    const pts = []; for (let u = b; u >= 0; u = from[u]) { pts.unshift([N[u].x, N[u].z]); if (u === a) break; }
    pts.push([x1, z1]);
    // pull the path straight: from each point, jump to the furthest one in plain view
    const out = []; let cx = x0, cz = z0, i = 0;
    while (i < pts.length) {
      let j = pts.length - 1; while (j > i && !this.clear(cx, cz, pts[j][0], pts[j][1])) j--;
      out.push(pts[j]); cx = pts[j][0]; cz = pts[j][1]; i = j + 1;
    }
    return out;
  }
}
