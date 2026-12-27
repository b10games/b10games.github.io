// The floor of the whole world: exact heights, and how far it is to the next wall, prop or edge.
const C = .5, FAR = 7;                                       // size of a cell, the longest distance that is kept
const LOW = -1e9;

/** exact heights of a triangle mesh seen from above. tri: x, y, z of three points per triangle, in world coordinates */
export class Tile {
  constructor(tri, cell = .75) {
    const n = tri.length / 9; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let i = 0; i < tri.length; i += 3) { x0 = Math.min(x0, tri[i]); x1 = Math.max(x1, tri[i]); z0 = Math.min(z0, tri[i + 2]); z1 = Math.max(z1, tri[i + 2]); }
    Object.assign(this, { x0, z0, x1, z1, k: 1 / cell, open: true }); const w = this.w = Math.ceil((x1 - x0) / cell) + 1, h = Math.ceil((z1 - z0) / cell) + 1;
    // per triangle: three edges (a, b, c: inside when a*x + b*z + c >= 0) and the plane (y = a*x + b*z + c)
    const E = this.e = new Float32Array(n * 12), cells = [[], []], count = this.start = new Uint32Array(w * h + 1), used = [];
    for (let t = 0; t < n; t++) {
      const o = t * 9, ax = tri[o] - x0, ay = tri[o + 1], az = tri[o + 2] - z0, bx = tri[o + 3] - x0, by = tri[o + 4], bz = tri[o + 5] - z0, cx = tri[o + 6] - x0, cy = tri[o + 7], cz = tri[o + 8] - z0;
      const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (Math.abs(area) < 1e-5) continue;
      const s = Math.sign(area), q = t * 12, edge = (k, px, pz, qx, qz) => { const l = s / Math.hypot(qx - px, qz - pz); E[q + k] = -(qz - pz) * l; E[q + k + 1] = (qx - px) * l; E[q + k + 2] = ((qz - pz) * px - (qx - px) * pz) * l; };
      edge(0, ax, az, bx, bz); edge(3, bx, bz, cx, cz); edge(6, cx, cz, ax, az);
      const A = ((by - ay) * (cz - az) - (cy - ay) * (bz - az)) / area, B = ((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / area; E[q + 9] = A; E[q + 10] = B; E[q + 11] = ay - A * ax - B * az;
      const i0 = Math.floor(Math.min(ax, bx, cx) / cell), i1 = Math.floor(Math.max(ax, bx, cx) / cell), j0 = Math.floor(Math.min(az, bz, cz) / cell), j1 = Math.floor(Math.max(az, bz, cz) / cell), r = cell * .5;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = (i + .5) * cell, z = (j + .5) * cell; let ok = true;
        for (let k = 0; k < 9 && ok; k += 3) ok = E[q + k] * x + E[q + k + 1] * z + E[q + k + 2] >= -r * (Math.abs(E[q + k]) + Math.abs(E[q + k + 1])) - 1e-4;
        if (ok) { cells[0].push(j * w + i); cells[1].push(t); count[j * w + i + 1]++; }
      }
    }
    for (let i = 0; i < w * h; i++) count[i + 1] += count[i];
    const at = count.slice(), list = this.list = new Uint32Array(cells[0].length); for (let i = 0; i < cells[0].length; i++) list[at[cells[0][i]]++] = cells[1][i] * 12;
  }
  y(x, z) {
    x -= this.x0; z -= this.z0; const c = Math.floor(z * this.k) * this.w + Math.floor(x * this.k), s = this.start, l = this.list, e = this.e; let y = LOW;
    for (let i = s[c], n = s[c + 1]; i < n; i++) {
      const q = l[i]; if (e[q] * x + e[q + 1] * z + e[q + 2] < -.002 || e[q + 3] * x + e[q + 4] * z + e[q + 5] < -.002 || e[q + 6] * x + e[q + 7] * z + e[q + 8] < -.002) continue;
      const v = e[q + 9] * x + e[q + 10] * z + e[q + 11]; if (v > y) y = v;
    }
    return y;
  }
}

/** Areas are closed outlines ({ poly: [x, z, ...] }) or ways ({ line: [x, z, ...], half }); solids are circles ({ x, z, r }) or turned boxes ({ x, z, w, d, yaw }: half sizes). */
export class Ground {
  constructor(x0, z0, x1, z1) {
    Object.assign(this, { x0, z0, w: Math.ceil((x1 - x0) / C) + 1, h: Math.ceil((z1 - z0) / C) + 1, areas: [], solids: [], tiles: [], extra: [], nx: 0, nz: 0 });
    this.d = new Float32Array(this.w * this.h).fill(-FAR);
  }
  /** works out the distances again, everywhere or in a box around some points */
  build(pts = null, pad = 0) {
    let a = 0, b = 0, c = this.w - 1, e = this.h - 1;
    if (pts) { const X = pts.filter((_, i) => !(i % 2)), Z = pts.filter((_, i) => i % 2); a = Math.max(0, Math.floor((Math.min(...X) - pad - this.x0) / C)); c = Math.min(c, Math.ceil((Math.max(...X) + pad - this.x0) / C)); b = Math.max(0, Math.floor((Math.min(...Z) - pad - this.z0) / C)); e = Math.min(e, Math.ceil((Math.max(...Z) + pad - this.z0) / C)); }
    for (let j = b; j <= e; j++) this.d.fill(-FAR, j * this.w + a, j * this.w + c + 1);
    for (const q of this.areas) if (q.open !== false) this.#area(q, a, b, c, e);
    for (const q of this.solids) this.#solid(q, a, b, c, e);
  }
  #area(q, a, b, c, e) {
    const P = q.poly || q.line, n = P.length / 2, half = q.half || 0, R = FAR + half, X = P.filter((_, i) => !(i % 2)), Z = P.filter((_, i) => i % 2), D = this.d, w = this.w;
    a = Math.max(a, Math.floor((Math.min(...X) - R - this.x0) / C)); c = Math.min(c, Math.ceil((Math.max(...X) + R - this.x0) / C)); b = Math.max(b, Math.floor((Math.min(...Z) - R - this.z0) / C)); e = Math.min(e, Math.ceil((Math.max(...Z) + R - this.z0) / C));
    const m = c - a + 1; if (m <= 0 || e < b) return; const T = new Float32Array(m * (e - b + 1)).fill(R);
    for (let k = 0; k < (q.poly ? n : n - 1); k++) {
      const l = (k + 1) % n, px = X[k], pz = Z[k], dx = X[l] - px, dz = Z[l] - pz, L = dx * dx + dz * dz || 1e-9;
      const i0 = Math.max(a, Math.floor((Math.min(px, X[l]) - R - this.x0) / C)), i1 = Math.min(c, Math.ceil((Math.max(px, X[l]) + R - this.x0) / C)), j0 = Math.max(b, Math.floor((Math.min(pz, Z[l]) - R - this.z0) / C)), j1 = Math.min(e, Math.ceil((Math.max(pz, Z[l]) + R - this.z0) / C));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = this.x0 + i * C - px, z = this.z0 + j * C - pz, t = Math.max(0, Math.min(1, (x * dx + z * dz) / L)), v = Math.hypot(x - dx * t, z - dz * t), o = (j - b) * m + i - a; if (v < T[o]) T[o] = v; }
    }
    for (let j = b; j <= e; j++) {
      const z = this.z0 + j * C, cut = []; if (q.poly) { for (let k = 0; k < n; k++) { const l = (k + 1) % n; if ((Z[k] > z) !== (Z[l] > z)) cut.push(X[k] + (z - Z[k]) / (Z[l] - Z[k]) * (X[l] - X[k])); } cut.sort((u, v) => u - v); }
      let s = 0; for (let i = a; i <= c; i++) { const x = this.x0 + i * C, o = j * w + i; let v = T[(j - b) * m + i - a]; if (q.poly) { while (s < cut.length && cut[s] < x) s++; if (!(s % 2)) v = -v; } else v = half - v; if (v > D[o]) D[o] = Math.min(FAR, v); }
    }
  }
  #solid(q, a, b, c, e) {
    const R = FAR + (q.r || Math.hypot(q.w, q.d)), D = this.d, w = this.w, co = Math.cos(q.yaw || 0), si = Math.sin(q.yaw || 0);
    a = Math.max(a, Math.floor((q.x - R - this.x0) / C)); c = Math.min(c, Math.ceil((q.x + R - this.x0) / C)); b = Math.max(b, Math.floor((q.z - R - this.z0) / C)); e = Math.min(e, Math.ceil((q.z + R - this.z0) / C));
    for (let j = b; j <= e; j++) for (let i = a; i <= c; i++) {
      const x = this.x0 + i * C - q.x, z = this.z0 + j * C - q.z, o = j * w + i; let v;
      if (q.r) v = Math.hypot(x, z) - q.r; else { const u = Math.abs(x * co - z * si) - q.w, t = Math.abs(x * si + z * co) - q.d; v = Math.hypot(Math.max(u, 0), Math.max(t, 0)) + Math.min(0, Math.max(u, t)); }
      if (v < D[o]) D[o] = v;
    }
  }
  /** metres to the next wall or edge (at most 7, negative inside of things); this.nx, this.nz then point away from it */
  at(x, z) {
    const u = (x - this.x0) / C, v = (z - this.z0) / C, i = Math.floor(u), j = Math.floor(v), w = this.w; if (i < 0 || j < 0 || i >= w - 1 || j >= this.h - 1) { this.nx = this.nz = 0; return -FAR; }
    const D = this.d, o = j * w + i, a = D[o], b = D[o + 1], c = D[o + w], d = D[o + w + 1], s = u - i, t = v - j, gx = (b - a) * (1 - t) + (d - c) * t, gz = (c - a) * (1 - s) + (d - b) * s, l = Math.hypot(gx, gz);
    if (l > .02) { this.nx = gx / l; this.nz = gz / l; } else this.nx = this.nz = 0;
    return (a * (1 - s) + b * s) * (1 - t) + (c * (1 - s) + d * s) * t;
  }
  y(x, z) { let y = LOW; for (const t of this.tiles) if (t.open && x >= t.x0 && x <= t.x1 && z >= t.z0 && z <= t.z1) { const v = t.y(x, z); if (v > y) y = v; } return y; }
  /** moves p (x, z) out of everything; true if it had to */
  push(p, r) {
    let hit = false;
    for (let k = 0; k < 10; k++) {
      let ok = true; const d = this.at(p.x, p.z);
      if (d < r - .003) {
        let { nx, nz } = this; ok = false;
        if (!nx && !nz) { if (d > 0) break; let best = 1e9; for (const a of this.areas) if (a.mid) { const x = a.mid.x - p.x, z = a.mid.z - p.z, l = Math.hypot(x, z); if (l < best) { best = l; nx = x / l; nz = z / l; } } }
        const s = Math.max(.004, r - d); p.x += nx * s; p.z += nz * s;
      }
      for (const e of this.extra) { const x = p.x - e.x, z = p.z - e.z, l = Math.hypot(x, z), s = r + e.r - l; if (s > .003) { ok = false; if (l > 1e-4) { p.x += x / l * s; p.z += z / l * s; } else p.x += s; } }
      if (ok) return hit; hit = true;
    }
    const e = this.at(p.x, p.z);
    if (e < r - .25) {          // in a pocket that is too narrow: towards the middle until there is room, big ones step by step
      let m = null, b = 1e9; for (const a of this.areas) if (a.mid) { const l = Math.hypot(a.mid.x - p.x, a.mid.z - p.z); if (l < b) { b = l; m = a.mid; } }
      if (b > 1) { const x = (m.x - p.x) / b, z = (m.z - p.z) / b; let n = 0; do { p.x += x; p.z += z; } while ((e < 0 || r < 1.3) && ++n < b - 1 && this.at(p.x, p.z) < r); }
    }
    return hit;
  }
  free(x, z, r = .5) {
    for (const e of this.extra) if (Math.hypot(x - e.x, z - e.z) < r + e.r) return false;
    if (r <= FAR - .1) return this.at(x, z) >= r;
    for (let i = 0; i < 24; i++) if (this.at(x + Math.sin(i * .2618) * (r - FAR + .1), z + Math.cos(i * .2618) * (r - FAR + .1)) < FAR - .15) return false;
    return this.at(x, z) >= FAR - .15;
  }
  /** can something with this radius go straight from a to b? */
  clear(ax, az, bx, bz, r = .4) {
    const l = Math.hypot(bx - ax, bz - az) || 1e-6, dx = (bx - ax) / l, dz = (bz - az) / l;
    for (let s = 0, n = 0; s < l && n < 60; n++) { const d = this.at(ax + dx * s, az + dz * s); if (d < r) return false; s += Math.max(.3, d - r); }
    return true;
  }
}
