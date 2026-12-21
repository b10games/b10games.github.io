// Seeded 2D simplex noise and the small helpers the world is shaped with. No three.js in here, so the
// same code runs in the page, in the background workers and in node (for test pictures of the map).

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003) / 1000003; };
}
// a quick, stable random number for a grid cell (the same cell always gets the same number)
export function hash2(x, z, s = 0) {
  let h = Math.imul((x | 0) ^ 0x27d4eb2d, 0x165667b1) ^ Math.imul((z | 0) + s * 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
const GX = new Float32Array([1, -1, 1, -1, 1, -1, 0, 0]), GY = new Float32Array([1, 1, -1, -1, 0, 0, 1, -1]);
export function makeNoise(seed) {
  const r = rng(seed), p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
  const perm = new Uint8Array(512); for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  return function noise(x, y) {
    const s = (x + y) * F2, i = Math.floor(x + s), j = Math.floor(y + s);
    const t = (i + j) * G2, x0 = x - (i - t), y0 = y - (j - t);
    const i1 = x0 > y0 ? 1 : 0, j1 = 1 - i1;
    const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
    const ii = i & 255, jj = j & 255;
    let n = 0, tt, g;
    tt = 0.5 - x0 * x0 - y0 * y0; if (tt > 0) { g = perm[ii + perm[jj]] & 7; tt *= tt; n += tt * tt * (GX[g] * x0 + GY[g] * y0); }
    tt = 0.5 - x1 * x1 - y1 * y1; if (tt > 0) { g = perm[ii + i1 + perm[jj + j1]] & 7; tt *= tt; n += tt * tt * (GX[g] * x1 + GY[g] * y1); }
    tt = 0.5 - x2 * x2 - y2 * y2; if (tt > 0) { g = perm[ii + 1 + perm[jj + 1]] & 7; tt *= tt; n += tt * tt * (GX[g] * x2 + GY[g] * y2); }
    return 70 * n;   // about -1..1
  };
}
// layered noise, about -1..1
export function fbm(noise, x, y, oct, lac = 2.03, gain = 0.5) {
  let a = 1, f = 1, s = 0, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise(x * f + i * 17.3, y * f - i * 9.1); n += a; a *= gain; f *= lac; }
  return s / n;
}
// sharp ridges (mountain crests), about 0..1
export function ridged(noise, x, y, oct, lac = 2.07, gain = 0.5) {
  let a = 1, f = 1, s = 0, n = 0, w = 1;
  for (let i = 0; i < oct; i++) {
    let v = 1 - Math.abs(noise(x * f + i * 31.7, y * f + i * 7.9)); v *= v; v *= w; w = Math.min(1, v * 1.6);
    s += a * v; n += a; a *= gain; f *= lac;
  }
  return s / n;
}

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// distance from a point to a segment, and how far along it (0..1)
export function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  let t = l2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = ax + dx * t - px, ez = az + dz * t - pz;
  return [Math.sqrt(ex * ex + ez * ez), t];
}

// a path (river or road) made into a smooth curve of short pieces, with a coarse grid that says which
// pieces are near a point (so asking "how far is the river from here" stays cheap anywhere on the map)
export class Path {
  constructor(pts, o = {}) {
    this.w = o.w || 6; this.reach = o.reach || 40; this.cell = 64;
    // Catmull-Rom through the points, a piece every ~8 m
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), n = Math.max(2, Math.ceil(len / 8));
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    out.push(pts[pts.length - 1].slice(0, 2));
    this.pts = out;
    // distance along the path at every point
    this.len = [0]; for (let i = 1; i < out.length; i++) this.len.push(this.len[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
    this.total = this.len[this.len.length - 1];
    this.grid = new Map();
    const R = this.reach + this.cell;
    for (let i = 0; i < out.length - 1; i++) {
      const [ax, az] = out[i], [bx, bz] = out[i + 1];
      const x0 = Math.floor((Math.min(ax, bx) - R) / this.cell), x1 = Math.floor((Math.max(ax, bx) + R) / this.cell);
      const z0 = Math.floor((Math.min(az, bz) - R) / this.cell), z1 = Math.floor((Math.max(az, bz) + R) / this.cell);
      for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) { const k = gx * 4096 + gz; let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(i); }
    }
  }
  // { d: distance to the path's middle line, s: distance along it, i: piece } or null when far away
  near(x, z) {
    const a = this.grid.get(Math.floor(x / this.cell) * 4096 + Math.floor(z / this.cell));
    if (!a) return null;
    let best = 1e9, bi = -1, bt = 0;
    for (const i of a) {
      const p = this.pts[i], q = this.pts[i + 1];
      const [d, t] = segDist(x, z, p[0], p[1], q[0], q[1]);
      if (d < best) { best = d; bi = i; bt = t; }
    }
    if (bi < 0 || best > this.reach) return null;
    return { d: best, s: this.len[bi] + (this.len[bi + 1] - this.len[bi]) * bt, i: bi, t: bt };
  }
  // a point (and direction) at a distance along the path
  at(s) {
    s = clamp(s, 0, this.total);
    let lo = 0, hi = this.len.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.len[m] <= s) lo = m; else hi = m; }
    const t = (s - this.len[lo]) / Math.max(1e-6, this.len[hi] - this.len[lo]), p = this.pts[lo], q = this.pts[hi];
    const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1;
    return { x: p[0] + dx * t, z: p[1] + dz * t, dx: dx / l, dz: dz / l };
  }
}
