// Plain stand-ins for regions whose models are not there yet.
import * as THREE from 'three';
import { Tile } from './ground.js';
import { mat, triangles } from './mats.js';
const COL = [['#79cf6b', '#d9a98a'], ['#f0a254', '#b9512f'], ['#bcd9f7', '#4a4f8f'], ['#cfc6d8', '#8d86a8']], rnd = (k, s = 0) => { const v = Math.sin(k * 91.7 + s * 47.3) * 9631.7; return v - Math.floor(v); };
export const tint = (g, c, k = 0) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 4), q = new THREE.Color(); for (let i = 0; i < n; i++) { q.set(c).multiplyScalar(1 - k * rnd(Math.floor(i / 3))); a.set([q.r, q.g, q.b, 1], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(a, 4)); return g; };
export const box = (w, h, d, c) => { const m = new THREE.Mesh(tint(new THREE.BoxGeometry(w, h, d), c), mat()); m.castShadow = m.receiveShadow = true; return m; };
export function region(world, r) {
  const [c, rock] = COL[r.i], G = world.ground, p = [], poly = [], { x, y, z } = r.center; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, d = 44 + rnd(i, r.i) * 3.5; poly.push(x + Math.sin(a) * d, z + Math.cos(a) * d); }
  const g = tint(new THREE.CircleGeometry(48.2, 48).rotateX(-Math.PI / 2), c, .06), m = new THREE.Mesh(g, mat({ see: false })); m.receiveShadow = m.userData.floor = true; r.group.add(m); G.tiles.push(new Tile(triangles(g, x, y, z))); G.areas.push({ poly, mid: { x, z } });
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + .4, d = 28 + rnd(k, 5) * 10, ox = Math.sin(a) * d, oz = Math.cos(a) * d; if (Math.hypot(ox - r.bossSpot.x + x, oz - r.bossSpot.z + z) < 20) continue;
    if (k % 2) { const w = 1.5 + rnd(k, 6) * 2, h = 2 + rnd(k, 7) * 3, e = 1 + rnd(k, 8), yaw = rnd(k, 9) * 3, b = box(w * 2, h, e * 2, rock); b.position.set(ox, h / 2, oz); b.rotation.y = yaw; r.group.add(b); G.solids.push({ x: x + ox, z: z + oz, w, d: e, yaw }); }
    else { const R = .8 + rnd(k, 6), b = new THREE.Mesh(tint(new THREE.CylinderGeometry(R * .7, R, 4, 7), rock), mat()); b.position.set(ox, 2, oz); b.castShadow = true; r.group.add(b); G.solids.push({ x: x + ox, z: z + oz, r: R }); } }
}
export function deck(b, i) {
  const pos = [], col = [], uv = [], c = new THREE.Color(); let k = 0;
  for (let r = 0; r < 24; r++) for (let s = 0; s < 4; s++, k++) { const p = b.pts[r], q = b.pts[r + 1], f = b.side(r), g = b.side(r + 1), a = (s / 2 - 1) * b.half * 1.05 + .06, e = ((s + 1) / 2 - 1) * b.half * 1.05 - .06, P = (o, n, t, y) => [o.x + n.x * t, o.y + y, o.z + n.z * t], A = P(p, f, a, 0), B = P(p, f, e, 0), C = P(q, g, e, 0), D = P(q, g, a, 0), M = [(A[0] + C[0]) / 2, A[1] - .9, (A[2] + C[2]) / 2];
    c.set(COL[i + (r / 24 > rnd(k) ? 1 : 0)][s % 2]); for (const t of [[A, D, C], [A, C, B], [A, B, M], [B, C, M], [C, D, M], [D, A, M]]) for (const v of t) { pos.push(...v); col.push(c.r, c.g, c.b, 1); uv.push((k + .5) / 256, .5); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return G;
}
