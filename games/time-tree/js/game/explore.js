// Where the hero has been: the map is covered by old parchment until you have walked (or ridden, or glided)
// near a place. The world is cut into 128 x 128 squares (about 27 m each); a square is seen once the hero
// has been within 200 m of it. Saved as a short string (one bit per square).
export class Explore {
  constructor(x0 = -1700, size = 3400, n = 128) {
    this.x0 = x0; this.size = size; this.n = n; this.cell = size / n;
    this.bits = new Uint8Array(n * n); this.ver = 0;
  }
  load(str) {
    this.bits.fill(0); this.ver++;
    if (!str) return;
    try {
      const bin = atob(str);
      for (let i = 0; i < this.bits.length; i++) this.bits[i] = (bin.charCodeAt(i >> 3) >> (i & 7)) & 1;
    } catch (e) { this.bits.fill(0); }
  }
  save() {
    const bytes = new Uint8Array(this.bits.length >> 3);
    for (let i = 0; i < this.bits.length; i++) if (this.bits[i]) bytes[i >> 3] |= 1 << (i & 7);
    let s = ''; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
  }
  // mark every square within r metres of (x, z); true when something new was seen
  mark(x, z, r = 200) {
    const { n, cell, x0 } = this, ci = (x - x0) / cell, cj = (z - x0) / cell, rc = r / cell;
    let fresh = false;
    for (let j = Math.max(0, Math.floor(cj - rc)); j <= Math.min(n - 1, Math.ceil(cj + rc)); j++) {
      for (let i = Math.max(0, Math.floor(ci - rc)); i <= Math.min(n - 1, Math.ceil(ci + rc)); i++) {
        const dx = i + 0.5 - ci, dz = j + 0.5 - cj;
        if (dx * dx + dz * dz <= rc * rc && !this.bits[j * n + i]) { this.bits[j * n + i] = 1; fresh = true; }
      }
    }
    if (fresh) this.ver++;
    return fresh;
  }
  seen(x, z) {
    const i = Math.floor((x - this.x0) / this.cell), j = Math.floor((z - this.x0) / this.cell);
    return i >= 0 && j >= 0 && i < this.n && j < this.n && !!this.bits[j * this.n + i];
  }
  // how much of the walkable world (inside `half` metres of the middle) has been seen, 0..1
  share(half = 1600) {
    let a = 0, b = 0;
    for (let j = 0; j < this.n; j++) for (let i = 0; i < this.n; i++) {
      const x = this.x0 + (i + 0.5) * this.cell, z = this.x0 + (j + 0.5) * this.cell;
      if (Math.abs(x) > half * 0.94 || Math.abs(z) > half * 0.94) continue;
      b++; if (this.bits[j * this.n + i]) a++;
    }
    return b ? a / b : 0;
  }
}
