// What the player bumps into and stands on besides the ground: upright cylinders (trunks, pillars, stones,
// shelf-fungus steps up the giant trees) and boxes that can be turned (walls, houses, platforms). Their top
// faces can be walked on. Kept in a coarse grid so only nearby shapes are checked.
const CELL = 32;
export class Colliders {
  constructor() { this.grid = new Map(); this.all = []; this.dyn = []; }
  key(i, j) { return i * 100003 + j; }
  add(c) {
    // c: { kind: 'cyl', x, z, r, y0, y1 } | { kind: 'box', x, z, hx, hz, rot, y0, y1 }
    c.id = this.all.length; this.all.push(c);
    const R = c.kind === 'cyl' ? c.r : Math.hypot(c.hx, c.hz);
    c.R = R;
    if (c.kind === 'box') { c.cs = Math.cos(c.rot || 0); c.sn = Math.sin(c.rot || 0); }
    const i0 = Math.floor((c.x - R) / CELL), i1 = Math.floor((c.x + R) / CELL), j0 = Math.floor((c.z - R) / CELL), j1 = Math.floor((c.z + R) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = this.key(i, j); let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(c); }
    return c;
  }
  cyl(x, z, r, y0, y1, o) { return this.add(Object.assign({ kind: 'cyl', x, z, r, y0, y1 }, o)); }
  box(x, z, hx, hz, rot, y0, y1, o) { return this.add(Object.assign({ kind: 'box', x, z, hx, hz, rot, y0, y1 }, o)); }
  near(x, z, out = []) {
    out.length = 0;
    const a = this.grid.get(this.key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (a) for (const c of a) if (!c.off) out.push(c);
    for (const c of this.dyn) if (!c.off && Math.abs(c.x - x) < c.R + 4 && Math.abs(c.z - z) < c.R + 4) out.push(c);
    return out;
  }
  // a point in a shape's own flat space (for boxes)
  local(c, x, z) { const dx = x - c.x, dz = z - c.z; return [dx * c.cs + dz * c.sn, -dx * c.sn + dz * c.cs]; }
  // is (x, z) over the top of this shape (with an extra margin)?
  over(c, x, z, m = 0) {
    if (c.kind === 'cyl') return Math.hypot(x - c.x, z - c.z) < c.r + m;
    const [lx, lz] = this.local(c, x, z); return Math.abs(lx) < c.hx + m && Math.abs(lz) < c.hz + m;
  }
  // push a circle (radius r, standing from y0 to y1) out of a shape; returns the push or null
  push(c, x, z, r, y0, y1) {
    if (y1 <= c.y0 || y0 >= c.y1 - 0.05) return null;
    if (c.kind === 'cyl') {
      const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), m = c.r + r;
      if (d >= m) return null;
      if (d < 1e-5) return [m, 0];
      return [dx / d * (m - d), dz / d * (m - d)];
    }
    const [lx, lz] = this.local(c, x, z);
    const qx = Math.max(-c.hx, Math.min(c.hx, lx)), qz = Math.max(-c.hz, Math.min(c.hz, lz));
    let dx = lx - qx, dz = lz - qz, d = Math.hypot(dx, dz);
    let px, pz;
    if (d > 1e-5) { if (d >= r) return null; px = dx / d * (r - d); pz = dz / d * (r - d); }
    else {   // inside the box: out through the nearest side
      const ex = c.hx - Math.abs(lx), ez = c.hz - Math.abs(lz);
      if (ex < ez) { px = Math.sign(lx || 1) * (ex + r); pz = 0; } else { px = 0; pz = Math.sign(lz || 1) * (ez + r); }
    }
    return [px * c.cs - pz * c.sn, px * c.sn + pz * c.cs];
  }
}
