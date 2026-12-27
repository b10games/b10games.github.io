// The stones of a bridge: cut slabs that fit together, stones along the border and lights. They start in the stone of one region and end in that of the next.
import * as THREE from 'three';

const LOOK = [
  { top: ['#a98a6b', '#b89a78', '#6c9658'], side: '#8d6650', low: '#7a4d42', rail: ['#d9736b', '#d9c09a'], glow: '#ffe76a' },
  { top: ['#b87f57', '#a4633f', '#c79a6c'], side: '#8f3d28', low: '#6a2836', rail: ['#2fa79a', '#e0bd88'], glow: '#3df0e6' },
  { top: ['#a3b4de', '#b6c6ea', '#8fa3d4'], side: '#6f82c4', low: '#4a4f8f', rail: ['#7fd0ff', '#cfc8f0'], glow: '#ff9fe6' },
  { top: ['#b4aac9', '#cbc3dc', '#a297bb'], side: '#746c9c', low: '#3b3a66', rail: ['#f1ebe2', '#2b3270'], glow: '#ffdc8f' }];
export const GLOW = LOOK.map(l => l.glow);

/** geometry in world coordinates for Bridge.skin(): every piece has its own number in uv.x */
export function deck(b, i) {
  const pos = [], col = [], uv = [], c = new THREE.Color(), rnd = (k, s = 0) => { const v = Math.sin(k * 91.7 + s * 47.3 + i * 13.1) * 9631.7; return v - Math.floor(v); }; let id = 0;
  /** a point on the way: t along (0..24), u metres beside the middle, y metres above it */
  const P = (t, u, y = 0) => { const k = Math.max(0, Math.min(23, Math.floor(t))), f = t - k, p = b.pts[k], q = b.pts[k + 1], m = b.side(k), n = b.side(k + 1); return [p.x + (q.x - p.x) * f + (m.x + (n.x - m.x) * f) * u, p.y + (q.y - p.y) * f + y, p.z + (q.z - p.z) * f + (m.z + (n.z - m.z) * f) * u]; };
  const tri = (hex, kind, dark, ...v) => { c.set(hex).multiplyScalar(dark); for (const q of v) { pos.push(...q); col.push(c.r, c.g, c.b, kind); uv.push((id + .5) / 256, .5); } };
  const look = (t, k) => LOOK[i + (rnd(k, 5) < Math.max(0, Math.min(1, (t / 24 - .22) / .56)) ? 1 : 0)];
  /** a stone: corners seen from above in order, with a bevel, `h` thick, below it ends in a point if `tip` */
  const stone = (pts, L, top, h, tip, k) => {
    const n = pts.length, mt = pts.reduce((s, p) => s + p[0], 0) / n, mu = pts.reduce((s, p) => s + p[1], 0) / n, to = (p, f) => [p[0] + (mt - p[0]) * f, p[1] + (mu - p[1]) * f], tone = .95 + .1 * rnd(k, 7);
    const A = pts.map(p => P(...to(p, .05), 0)), B = pts.map(p => P(...p, -.10)), D = pts.map((p, j) => P(...to(p, .10), -h * (.85 + .3 * rnd(k * 9 + j, 2)))), T = P(mt, mu, -h - tip), M = P(mt, mu, 0);
    for (let a = 0; a < n; a++) { const e = (a + 1) % n; tri(top, 1, tone, A[a], A[e], M); tri(top, 1, tone * .88, A[a], B[a], B[e]); tri(top, 1, tone * .88, A[a], B[e], A[e]); tri(L.side, 1, tone * .92, B[a], D[a], D[e]); tri(L.side, 1, tone * .92, B[a], D[e], B[e]); tri(L.low, 1, tone * .8, D[a], T, D[e]); }
    id++;
  };
  const w = b.half + .75, cut = (r, u) => r === 0 || r === 24 ? r : r + (rnd(r, Math.round(u * 3) + 20) - .5) * .30;          // borders between the rows are jagged, both neighbours use the same line
  for (let r = 0; r < 24; r++) {
    const S = r % 2 ? [-w, -w * .38 + rnd(r, 1) * .5, w * .30 + rnd(r, 2) * .5, w] : [-w, -.4 + rnd(r, 3) * .9, w], g = .012;
    for (let s = 0; s < S.length - 1; s++) {
      const a = S[s] + .025, e = S[s + 1] - .025, k = r * 5 + s, L = look(r + .5, k), out = s === 0 ? -rnd(k, 8) * .35 : 0, out2 = s === S.length - 2 ? rnd(k, 9) * .35 : 0, skew = (rnd(r + s, 11) - .5) * .4 * (s > 0), skew2 = (rnd(r + s + 1, 11) - .5) * .4 * (s < S.length - 2), m = (a + e) / 2;
      stone([[cut(r, a) + g, a + skew + out], [cut(r, m) + g, m], [cut(r, e) + g, e + skew2 + out2], [cut(r + 1, e) - g, e - skew2 + out2 * .5], [cut(r + 1, m) - g, m], [cut(r + 1, a) - g, a - skew + out * .5]], L, L.top[Math.floor(rnd(k, 4) * 2.35)], .5, .35 + rnd(k, 6) * 1.3, k);
    }
  }
  /** a small tapered block or post on the border */
  const post = (t, u, l, d, h, hex, kind, k, cap) => {
    const y = [-.25, h], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], R = y.map((v, j) => q.map(([a, e]) => P(t + a * l * (j ? .78 : 1), u + e * d * (j ? .74 : 1), v + (j ? (rnd(k, a + e * 2 + 9) - .5) * .12 : 0)))), f = .93 + .14 * rnd(k, 3);
    for (let a = 0; a < 4; a++) { const e = (a + 1) % 4; tri(hex, kind, f * (a % 2 ? .92 : 1), R[0][a], R[1][e], R[0][e]); tri(hex, kind, f * (a % 2 ? .92 : 1), R[0][a], R[1][a], R[1][e]); } tri(hex, kind, f * 1.06, R[1][0], R[1][2], R[1][1]); tri(hex, kind, f * 1.06, R[1][0], R[1][3], R[1][2]);
    if (cap) { const n = 5, m = (j, r, v) => { const a = j / n * 6.283; return P(t + Math.sin(a) * r * .42, u + Math.cos(a) * r, v); }, T = P(t, u, h + 1.25), F = P(t, u, h - .05); for (let j = 0; j < n; j++) { const a = m(j, .24, h + .5), e = m(j + 1, .24, h + .5); tri(cap, .4, 1, a, e, T); tri(cap, .4, .8, a, F, e); } }
    id++;
  };
  for (let r = 0; r < 24; r += 1.5) for (const s of [-1, 1]) { const k = 400 + r * 4 + s, L = look(r + .7, k), tall = (r / 1.5 + (s > 0)) % 4 === 1; post(r + .75 + (rnd(k) - .5) * .2, s * (b.half + .42), tall ? .13 : .22 + rnd(k, 1) * .14, .3, tall ? 1.5 : .42 + rnd(k, 2) * .3, L.rail[tall ? 0 : rnd(k, 4) < .7 ? 1 : 0], 1, k, tall && L.glow); }
  for (let k = 0; k < 14; k++) { const t = 2 + rnd(k, 31) * 20, s = k % 2 ? 1 : -1, u = s * (6.2 + rnd(k, 32) * 6), y = -3.6 + rnd(k, 33) * 3.4, z = .35 + rnd(k, 34) * .9, L = look(t, k + 700); stone([[-1, -.4], [-.2, -1], [.9, -.6], [1, .5], [.1, 1], [-.8, .7]].map(([a, e]) => [Math.max(.1, Math.min(23.9, t + a * z * .42)), u + e * z]).reverse(), { ...L, side: L.side }, L.top[k % 3], z * .8, z * 1.4, k); const n = 6 * 18; for (let j = pos.length - n * 3; j < pos.length; j += 3) pos[j + 1] += y; }      // some stay in the air beside it
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return G;
}
