// How peas find their way to a bean: around pillars, pools, the arena wall and closed gates (and into the secret cave).
// A coarse copy of the floor (every second cell of the map's grid, about 0.66 m) and, for each bean, how many steps
// every cell is from that bean on foot, worked out again when the bean moves to another cell (at most 5 times a second).
// A pea that cannot walk straight at its bean walks toward the cells that are fewer steps away.
const CLEAR = 0.5;            // a pea's middle fits where the floor is at least this far from rock
const MAXD = 230;             // how far the steps are counted (2 per cell, 3 per diagonal: about 75 m of walking)
const FAR = 65535;            // not reached
const NB = [1, 0, 2, -1, 0, 2, 0, 1, 2, 0, -1, 2, 1, 1, 3, 1, -1, 3, -1, 1, 3, -1, -1, 3];   // the 8 neighbours: di, dj, steps
const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L)) : 0; return Math.hypot(px - ax - dx * t, pz - az - dz * t); };

export class Flow {
  constructor(map) {
    const G = map.grid; this.map = map; this.s = G.step * 2; this.x0 = G.x0; this.z0 = G.z0;
    const nx = this.nx = ((G.nx - 1) >> 1) + 1, nz = this.nz = ((G.nz - 1) >> 1) + 1;
    this.base = new Uint8Array(nx * nz); this.free = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) this.base[j * nx + i] = G.F[j * 2 * G.nx + i * 2] >= CLEAR ? 1 : 0;
    this.free.set(this.base); this.fields = new Map(); this.gk = null; this.B = [[], [], [], []]; this.out = [0, 0];
  }
  // once a frame: closed gates are walls too (when one opens or closes, the old step counts are thrown away)
  tick() {
    const gates = this.map.gates || []; let k = '';
    for (const g of gates) k += g.k >= 0.5 ? '1' : '0';
    if (k === this.gk) return;
    this.gk = k; this.free.set(this.base); this.fields.clear();
    const { nx, nz, s, x0, z0 } = this, m = 0.35 + CLEAR + s * 0.5;
    for (const g of gates) {
      if (g.k < 0.5) continue;
      const i0 = Math.max(0, Math.floor((Math.min(g.ax, g.bx) - m - x0) / s)), i1 = Math.min(nx - 1, Math.ceil((Math.max(g.ax, g.bx) + m - x0) / s));
      const j0 = Math.max(0, Math.floor((Math.min(g.az, g.bz) - m - z0) / s)), j1 = Math.min(nz - 1, Math.ceil((Math.max(g.az, g.bz) + m - z0) / s));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (segDist(x0 + i * s, z0 + j * s, g.ax, g.az, g.bx, g.bz) < m) this.free[j * nx + i] = 0;
    }
  }
  cell(x, z) { const i = Math.round((x - this.x0) / this.s), j = Math.round((z - this.z0) / this.s); return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i; }
  // how many steps every cell is from this bean (counted again when the bean is in another cell, at most every 0.2 s)
  field(p, t) {
    const c0 = this.cell(p.x, p.z); if (c0 < 0) return null;
    let f = this.fields.get(p.id);
    if (f && (f.c === c0 || t - f.t < 0.2)) return f;
    if (!f) { f = { d: new Uint16Array(this.nx * this.nz), c: -1, t: 0 }; this.fields.set(p.id, f); }
    f.c = c0; f.t = t;
    const D = f.d, free = this.free, nx = this.nx, nz = this.nz, B = this.B;
    D.fill(FAR); D[c0] = 0; B[0].push(c0); let n = 1;
    for (let cur = 0; n > 0 && cur <= MAXD; cur++) {           // steps are 2 or 3, so 4 buckets in a ring are enough
      const b = B[cur & 3];
      while (b.length) {
        const c = b.pop(); n--; if (D[c] !== cur) continue;
        const i = c % nx, j = (c - i) / nx;
        for (let k = 0; k < 24; k += 3) {
          const di = NB[k], dj = NB[k + 1], ii = i + di, jj = j + dj;
          if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
          const q = jj * nx + ii; if (!free[q]) continue;
          if (di && dj && (!free[j * nx + ii] || !free[jj * nx + i])) continue;     // no cutting corners
          const nd = cur + NB[k + 2]; if (nd < D[q]) { D[q] = nd; B[nd & 3].push(q); n++; }
        }
      }
    }
    for (const b of B) b.length = 0;
    return f;
  }
  // which way a pea at (x, z) should walk to reach bean p: a unit vector toward the cell two steps down the way, or null
  dir(x, z, p, t) {
    const f = this.field(p, t); if (!f) return null;
    let c = this.cell(x, z); if (c < 0) return null;
    const D = f.d, free = this.free, nx = this.nx, nz = this.nz;
    let tgt = -1;
    for (let hop = 0; hop < 2; hop++) {
      const i = c % nx, j = (c - i) / nx; let best = -1, bd = D[c];
      for (let k = 0; k < 24; k += 3) {
        const di = NB[k], dj = NB[k + 1], ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
        const q = jj * nx + ii; if (D[q] >= bd) continue;
        if (di && dj && (!free[j * nx + ii] || !free[jj * nx + i])) continue;
        bd = D[q]; best = q;
      }
      if (best < 0) break;
      tgt = c = best;
    }
    if (tgt < 0) return null;
    const ti = tgt % nx, tj = (tgt - ti) / nx, dx = this.x0 + ti * this.s - x, dz = this.z0 + tj * this.s - z, L = Math.hypot(dx, dz);
    if (L < 1e-4) return null;
    this.out[0] = dx / L; this.out[1] = dz / L; return this.out;
  }
}
