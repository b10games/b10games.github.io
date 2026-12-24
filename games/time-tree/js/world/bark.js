// Walls that fit the wood. A great tree is much wider at its foot than higher up, and its roots are long limbs that
// arch over the ground: one plain cylinder would let Sprig (and the camera) walk metres into the bark. So the shapes
// are measured on the meshes themselves. The trunk gets a stack of rings whose edge follows the grooves, and every
// root rows of short posts whose tops slope with its back: one can run up a root, and walk under it where it arches.
const TAU = Math.PI * 2, BINS = 72;

// how far the wood reaches from (cx, cz) at the height y, all the way round (BINS directions)
const Q = [0, 0, 0, 0];
export function outline(geos, y, cx, cz) {
  const rim = new Float32Array(BINS);
  for (const g of geos) {
    const p = g.attributes.position.array, ix = g.index ? g.index.array : null, n = ix ? ix.length : p.length / 3;
    for (let t = 0; t < n; t += 3) {
      let k = 0;                                    // the two points where the triangle's sides pass this height
      for (let e = 0; e < 3 && k < 2; e++) {
        const a = (ix ? ix[t + e] : t + e) * 3, b = (ix ? ix[t + (e + 1) % 3] : t + (e + 1) % 3) * 3, ya = p[a + 1], yb = p[b + 1];
        if ((ya < y) === (yb < y)) continue;
        const f = (y - ya) / (yb - ya); Q[k * 2] = p[a] + (p[b] - p[a]) * f - cx; Q[k * 2 + 1] = p[a + 2] + (p[b + 2] - p[a + 2]) * f - cz; k++;
      }
      if (k < 2) continue;
      let da = Math.atan2(Q[3], Q[2]) - Math.atan2(Q[1], Q[0]); da -= Math.round(da / TAU) * TAU;
      const m = Math.max(1, Math.ceil(Math.abs(da) / TAU * BINS * 2.5));
      for (let i = 0; i <= m; i++) { const f = i / m, x = Q[0] + (Q[2] - Q[0]) * f, z = Q[1] + (Q[3] - Q[1]) * f, r = Math.hypot(x, z), b = Math.round((Math.atan2(z, x) / TAU + 1) * BINS) % BINS; if (r > rim[b]) rim[b] = r; }
    }
  }
  // (a direction no side passed through: between its neighbours)
  for (let b = 0; b < BINS; b++) if (!rim[b]) { let i = 1, j = 1; while (i < BINS && !rim[(b + BINS - i) % BINS]) i++; while (j < BINS && !rim[(b + j) % BINS]) j++; rim[b] = (rim[(b + BINS - i) % BINS] * j + rim[(b + j) % BINS] * i) / (i + j); }
  return rim;
}
// the edge of a ring in the direction (dx, dz)
export function edgeOf(rim, dx, dz) { const f = (Math.atan2(dz, dx) / TAU + 1) * BINS, i = Math.floor(f), k = f - i; return rim[i % BINS] * (1 - k) + rim[(i + 1) % BINS] * k; }

// ---------- a trunk ----------
// geos: its meshes, built round (0, 0, 0); at: where that is in the world [x, y, z]; axis(y): the middle of the trunk at a
// height; thin rings up to 'low' (where Sprig walks), long ones up to 'top'
export function fitTrunk(cols, geos, at, axis, { from = -8, low = 12, top = 100, thin = 1.5, thick = 5, S = 1 } = {}) {
  let n = 0;
  for (let y = from; y < top - 0.01;) {
    const h = Math.min(y < low ? thin : thick, top - y), [cx, cz] = axis(y + h / 2), rim = outline(geos, y + h * 0.4, cx, cz); let r = 0;
    for (let i = 0; i < BINS; i++) { rim[i] *= S; r = Math.max(r, rim[i]); }
    if (r > 0.05) { cols.cyl(at[0] + cx * S, at[2] + cz * S, r, at[1] + y * S, at[1] + (y + h) * S, { rim, noStand: true, bark: true }); n++; }
    y += h;
  }
  return n;
}

// ---------- a root ----------
// the wood over and under a point of the ground: [underside, top], or null
export function through(p, ix, tris, x, z) {
  let lo = 1e9, hi = -1e9;
  for (const t of tris) {
    const a = (ix ? ix[t] : t) * 3, b = (ix ? ix[t + 1] : t + 1) * 3, c = (ix ? ix[t + 2] : t + 2) * 3, x0 = p[a], z0 = p[a + 2], x1 = p[b] - x0, z1 = p[b + 2] - z0, x2 = p[c] - x0, z2 = p[c + 2] - z0, D = x1 * z2 - x2 * z1; if (Math.abs(D) < 1e-9) continue;
    const u = ((x - x0) * z2 - x2 * (z - z0)) / D, v = (x1 * (z - z0) - (x - x0) * z1) / D; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
    const y = p[a + 1] + (p[b + 1] - p[a + 1]) * u + (p[c + 1] - p[a + 1]) * v; if (y < lo) lo = y; if (y > hi) hi = y;
  }
  return hi < lo ? null : [lo, hi];
}
// g: the root's own mesh, pts: the line through its middle [[x, y, z, radius]] (both round the same (0, 0, 0) as the
// trunk), ground(x, z): the height of the ground in the world, seg: the sides of the tube
export function fitRoot(cols, g, pts, at, ground, { S = 1, seg = 12, room = 1.6 } = {}) {
  const p = g.attributes.position.array, ix = g.index ? g.index.array : null, per = seg * 6; let n = 0, left = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const A = pts[i], B = pts[i + 1], dx = B[0] - A[0], dz = B[2] - A[2], L = Math.hypot(dx, dz) || 1e-6, nx = -dz / L, nz = dx / L;
    const tris = []; for (let k = Math.max(0, i - 1); k <= Math.min(pts.length - 2, i + 1); k++) for (let t = k * per; t < (k + 1) * per; t += 3) tris.push(t);
    let s = left;
    for (; s < L;) {
      const f = s / L, r = A[3] + (B[3] - A[3]) * f, a = Math.max(1.0, r * 0.32), b = Math.max(1.0, r * 0.32), R = Math.max(a, b) * 0.7, W = r * 1.06, w = Math.max(0, W - R * 0.7), m = Math.ceil(w * 2 / b);
      for (let j = 0; j <= m; j++) {
        const u = m ? -w + w * 2 * j / m : 0, x = A[0] + dx * f + nx * u, z = A[2] + dz * f + nz * u, H = through(p, ix, tris, x, z); if (!H) continue;
        const wx = at[0] + x * S, wz = at[2] + z * S, y0 = at[1] + H[0] * S, y1 = at[1] + H[1] * S, gr = ground(wx, wz); if (y1 < gr + 0.12) continue;      // (under the ground)
        // how its back rises along the root here (measured a step on either side)
        const e = 0.5, P1 = through(p, ix, tris, x + dx / L * e, z + dz / L * e), P0 = through(p, ix, tris, x - dx / L * e, z - dz / L * e), k = Math.max(-1.6, Math.min(1.6, ((P1 || H)[1] - (P0 || H)[1]) / ((P1 ? e : 0) + (P0 ? e : 0) || 1)));
        cols.cyl(wx, wz, Math.min(R, Math.max(r * 0.9, 0.3)) * S, y0 - gr < room ? Math.min(gr, y0) - 3 : y0, y1 - 0.04, { bark: true, sx: k * dx / L, sz: k * dz / L }); n++;
      }
      s += a;
    }
    left = s - L;
  }
  return n;
}
