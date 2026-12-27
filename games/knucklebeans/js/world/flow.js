// The way to the nearest bean around everything that stands in between: a search over a coarse grid that starts at the beans.
// It runs in small slices and starts again four times per second.
const S = 1.5, NONE = 65535, DX = [1, -1, 0, 0, 1, -1, 1, -1], DZ = [0, 0, 1, -1, 1, 1, -1, -1], Q = 256;

export class Flow {
  constructor(ground) {
    const g = this.g = ground; this.w = Math.ceil((g.w - 1) * .5 / S); this.h = Math.ceil((g.h - 1) * .5 / S); const n = this.w * this.h;
    this.node = new Float32Array(n * 2); this.room = new Float32Array(n); this.link = new Uint8Array(n);
    this.A = { dist: new Uint16Array(n).fill(NONE), from: new Int32Array(n), who: new Uint8Array(n), beans: [] }; this.B = { dist: new Uint16Array(n).fill(NONE), from: new Int32Array(n), who: new Uint8Array(n), beans: [] };
    this.next = new Int32Array(n); this.prev = new Int32Array(n); this.head = new Int32Array(Q).fill(-1); this.left = 0; this.cur = 0; this.time = -1e9; this.map();
  }
  /** which cells are open and which neighbours can be reached; pts, pad: only around these points */
  map(pts = null, pad = 0) {
    const { g, w, h, node, room, link } = this; let a = 0, b = 0, c = w - 1, e = h - 1;
    if (pts) { const X = pts.filter((_, i) => !(i % 2)), Z = pts.filter((_, i) => i % 2); a = Math.max(0, Math.floor((Math.min(...X) - pad - g.x0) / S)); c = Math.min(c, Math.ceil((Math.max(...X) + pad - g.x0) / S)); b = Math.max(0, Math.floor((Math.min(...Z) - pad - g.z0) / S)); e = Math.min(e, Math.ceil((Math.max(...Z) + pad - g.z0) / S)); }
    for (let j = b; j <= e; j++) for (let i = a; i <= c; i++) {
      const o = j * w + i; let best = -9;
      for (let k = 0; k < 9; k++) { const x = g.x0 + (i + .5 + (k % 3 - 1) * .34) * S, z = g.z0 + (j + .5 + ((k / 3 | 0) - 1) * .34) * S, d = Math.min(1.5, g.at(x, z)) - (k === 4 ? 0 : .12); if (d > best) { best = d; node[o * 2] = x; node[o * 2 + 1] = z; } }
      room[o] = best;
    }
    for (let j = Math.max(1, b); j <= Math.min(h - 2, e); j++) for (let i = Math.max(1, a); i <= Math.min(w - 2, c); i++) {
      const o = j * w + i; let m = 0;
      if (room[o] > .55) for (let k = 0; k < 8; k++) { const q = o + DX[k] + DZ[k] * w; if (room[q] > .55 && g.clear(node[o * 2], node[o * 2 + 1], node[q * 2], node[q * 2 + 1], .45)) m |= 1 << k; }
      link[o] = m;
    }
  }
  #cell(x, z) { const i = Math.floor((x - this.g.x0) / S), j = Math.floor((z - this.g.z0) / S); return i < 1 || j < 1 || i >= this.w - 1 || j >= this.h - 1 ? -1 : j * this.w + i; }
  #near(x, z, ok) {           // the cell of a point, or the closest open one next to it
    const c = this.#cell(x, z); if (c < 0) return -1; if (ok(c)) return c; let best = 1e9, r = -1;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const o = c + i + j * this.w; if (o < 0 || o >= this.link.length || !ok(o)) continue; const d = Math.hypot(this.node[o * 2] - x, this.node[o * 2 + 1] - z); if (d < best) { best = d; r = o; } }
    return r;
  }
  #put(c, d) { const k = d % Q, h = this.head[k]; this.next[c] = h; this.prev[c] = -1 - k; if (h >= 0) this.prev[h] = c; this.head[k] = c; this.left++; }
  #take(c) { const n = this.next[c], p = this.prev[c]; if (p >= 0) this.next[p] = n; else this.head[-1 - p] = n; if (n >= 0) this.prev[n] = p; this.left--; }
  /** call it every frame with the beans (anything with .pos or x, z); it does a small part of the work */
  update(beans, work = 900) {
    const now = performance.now(), B = this.B, { link, room, w, head } = this;
    if (!this.left) {
      if (this.busy) { this.busy = false; [this.A, this.B] = [this.B, this.A]; }
      if (now - this.time < 240 || !beans.length) return; this.time = now; this.busy = true; const N = this.B; N.dist.fill(NONE); N.beans.length = 0; head.fill(-1); this.cur = 0;
      for (const b of beans) { if (b.dead) continue; const p = b.pos || b, c = this.#near(p.x, p.z, o => link[o]); if (c >= 0 && N.dist[c]) { if (N.dist[c] !== NONE) this.#take(c); N.dist[c] = 0; N.from[c] = -1; N.who[c] = N.beans.length; this.#put(c, 0); } N.beans.push({ x: p.x, z: p.z }); }
      if (!this.left) this.busy = false; return;
    }
    for (let n = 0; n < work && this.left; ) {
      let c = head[this.cur % Q]; if (c < 0) { this.cur++; continue; } n++; this.#take(c); const d = B.dist[c], m = link[c];
      for (let k = 0; k < 8; k++) if (m & 1 << k) {
        const q = c + DX[k] + DZ[k] * w, v = d + Math.round((k < 4 ? 15 : 21) * (1 + 1.6 * Math.max(0, 1.5 - room[q]))); if (v >= B.dist[q] || v > 6000) continue;
        if (B.dist[q] !== NONE) this.#take(q); B.dist[q] = v; B.from[q] = c; B.who[q] = B.who[c]; this.#put(q, v);
      }
    }
  }
  /** the direction to go from here (out.x, out.z); r = radius of the body. Returns about how many metres it is, or Infinity if there is no way */
  dir(x, z, out, r = .5) {
    const { A, g, node, w } = this, body = r, go = (tx, tz) => {
      const l = Math.hypot(tx - x, tz - z) || 1; let u = (tx - x) / l, v = (tz - z) / l;
      if (g.at(x, z) < body + .3) { const { nx, nz } = g, k = u * nx + v * nz; if (k < 0) { u -= nx * k; v -= nz * k; let m = Math.hypot(u, v); if (m < .25) { const e = nz * u - nx * v < 0 ? -1 : 1; u = nz * e; v = -nx * e; m = 1; } u = u / m + nx * .05; v = v / m + nz * .05; } }      // along the wall, not into it
      const m = Math.hypot(u, v) || 1; out.x = u / m; out.z = v / m; return l; }; r = Math.min(r, .9);
    let near = null, nd = 1e9; for (const b of A.beans) { const d = Math.hypot(b.x - x, b.z - z); if (d < nd) { nd = d; near = b; } }
    if (!near) { out.x = out.z = 0; return Infinity; }
    if (g.clear(x, z, near.x, near.z, r * .9)) return go(near.x, near.z);
    const c = this.#near(x, z, o => A.dist[o] !== NONE); if (c < 0) { go(near.x, near.z); return Infinity; }
    let best = 1e9, t = c;
    for (let k = -1; k < 8; k++) {        // the cell next to us from which it is shortest, counted from where we really stand
      const q = k < 0 ? c : c + DX[k] + DZ[k] * w; if (A.dist[q] === NONE || (k >= 0 && !(this.link[c] & 1 << k))) continue;
      const v = A.dist[q] + Math.hypot(node[q * 2] - x, node[q * 2 + 1] - z) * 11; if (v < best && (q === c || g.clear(x, z, node[q * 2], node[q * 2 + 1], r * .7))) { best = v; t = q; }
    }
    for (let i = 0; i < 7; i++) { const n = A.from[t]; if (n < 0 || !g.clear(x, z, node[n * 2], node[n * 2 + 1], r)) break; t = n; }
    const b = A.beans[A.who[c]]; if (A.from[t] < 0 && b) go(b.x, b.z); else go(node[t * 2], node[t * 2 + 1]);
    return A.dist[c] / 10;
  }
}
