// A way of flying shards: at first they hang in the gate as a wall, then they swirl up and lock into place one after the other.
import * as THREE from 'three';
import { Tile } from './ground.js';
import { mat, U } from './mats.js';

const FLY = 1.25, V = THREE.Vector3;
const TURN = `
uniform float bT; attribute vec3 aHome, aWall; attribute vec4 aFly; varying float vLock;
vec3 bTurn(vec3 p, vec3 a, float r) { return p * cos(r) + cross(a, p) * sin(r) + a * dot(a, p) * (1. - cos(r)); }`;
const MOVE = `
{ float k = clamp((bT - aFly.x) / ${FLY.toFixed(2)}, 0., 1.), e = k * k * (3. - 2. * k), h = 1. - e; vec3 ax = normalize(vec3(sin(aFly.y * 17.), cos(aFly.y * 29.), sin(aFly.y * 41.)));
  vec3 at = mix(aWall, aHome, e); float s = sin(3.1416 * k), w = aFly.y * 6.2832 + k * 7.;
  at += vec3(cos(w), .55 + .5 * sin(w), sin(w)) * s * (3.5 + 3. * aFly.z); at.y += h * .22 * sin(kbTime * (.7 + aFly.z) + aFly.y * 9.);
  float r = h * (aFly.w + .12 * sin(kbTime * .5 + aFly.y * 20.)) + s * 3.; transformed = bTurn((position - aHome) * mix(1., .82, h), ax, r) + at;
  vLock = k > 0. ? smoothstep(.82, 1., k) * (1. - smoothstep(0., .7, bT - aFly.x - ${FLY.toFixed(2)})) : 0.; }`;

export class Bridge {
  constructor(ground, b) {
    Object.assign(this, { b, ground, t: -1, open: false, done: false }); const A = new V(...b.from), B = new V(...b.to), side = new V().subVectors(B, A).cross(new V(0, 1, 0)).normalize(), M = A.clone().lerp(B, .5).addScaledVector(side, b.bow * 2);
    this.pts = Array.from({ length: 25 }, (_, i) => { const t = i / 24, p = A.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(M, 2 * t * (1 - t)).addScaledVector(B, t * t); p.y = A.y + (B.y - A.y) * this.rise(t); return p; });
    this.len = this.pts.reduce((l, p, i) => l + (i ? p.distanceTo(this.pts[i - 1]) : 0), 0); const dir = new V().subVectors(this.pts[2], A).setY(0).normalize(), back = new V().subVectors(B, this.pts[22]).setY(0).normalize();
    this.at = A; this.yaw = Math.atan2(dir.x, dir.z); this.line = [A.clone().addScaledVector(dir, -5), ...this.pts, B.clone().addScaledVector(back, 5)].flatMap(p => [p.x, p.z]); this.half = b.half;
    this.area = { line: this.line, half: b.half, open: false }; ground.areas.push(this.area);
    const tri = [], w = b.half + .8; for (let i = 0; i < 24; i++) { const p = this.pts[i], q = this.pts[i + 1], f = this.side(i), g = this.side(i + 1), a = [p.x - f.x * w, p.y, p.z - f.z * w], c = [p.x + f.x * w, p.y, p.z + f.z * w], d = [q.x - g.x * w, q.y, q.z - g.z * w], e = [q.x + g.x * w, q.y, q.z + g.z * w]; tri.push(...a, ...c, ...d, ...c, ...e, ...d); }
    this.tile = new Tile(new Float32Array(tri)); this.tile.open = false; ground.tiles.push(this.tile);
  }
  rise(t) { const k = .14; return t < k ? t * t / (2 * k * (1 - k)) : t > 1 - k ? 1 - (1 - t) ** 2 / (2 * k * (1 - k)) : (t - k / 2) / (1 - k); }
  side(i) { const a = this.pts[Math.max(0, i - 1)], b = this.pts[Math.min(24, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z); return { x: -(b.z - a.z) / l, z: (b.x - a.x) / l }; }
  /** how far along the way a point is (0..1) and how far beside it */
  along(x, z) { let best = 1e9, r = 0; for (let i = 0; i < 24; i++) { const a = this.pts[i], b = this.pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t); if (d < best) { best = d; r = (i + t) / 24; } } this.off = best; return r; }
  /** geo: the finished way in world coordinates, uv.x = number of the piece (n + .5) / 256; glow: the flash when a piece locks */
  skin(geo, glow = '#ffe76a') {
    const p = geo.attributes.position, uv = geo.attributes.uv, n = p.count, mid = [], home = new Float32Array(n * 3), wall = new Float32Array(n * 3), fly = new Float32Array(n * 4), id = i => Math.floor(uv.getX(i) * 256);
    for (let i = 0; i < n; i++) { const m = mid[id(i)] ||= { x: 0, y: 0, z: 0, n: 0 }; m.x += p.getX(i); m.y += p.getY(i); m.z += p.getZ(i); m.n++; }
    const rnd = (k, s) => { const v = Math.sin(k * 127.1 + s * 311.7) * 43758.5; return v - Math.floor(v); }, f = { x: Math.sin(this.yaw), z: Math.cos(this.yaw) }, s = this.side(1), cols = 6; this.pieces = 0; let last = 0;
    mid.forEach((m, k) => { m.x /= m.n; m.y /= m.n; m.z /= m.n; const a = this.along(m.x, m.z); m.d = a * this.len * .075 + rnd(k, 1) * .5; last = Math.max(last, m.d);
      const c = this.pieces % cols, row = Math.floor(this.pieces / cols), u = (c + .5 + (row % 2 ? .25 : -.25)) / cols * 2 - 1; this.pieces++;
      m.w = [this.at.x + s.x * u * (this.half + 1.4) + f.x * (row % 3 - .6) * .9, this.at.y + .5 + (row % 7) * .95 * (1 - .28 * u * u) + rnd(k, 2) * .4, this.at.z + s.z * u * (this.half + 1.4) + f.z * (row % 3 - .6) * .9]; });
    for (let i = 0; i < n; i++) { const k = id(i), m = mid[k]; home.set([m.x, m.y, m.z], i * 3); wall.set(m.w, i * 3); fly.set([m.d, rnd(k, 3), rnd(k, 4), 1 + rnd(k, 5) * 4], i * 4); }
    geo.setAttribute('aHome', new THREE.BufferAttribute(home, 3)); geo.setAttribute('aWall', new THREE.BufferAttribute(wall, 3)); geo.setAttribute('aFly', new THREE.BufferAttribute(fly, 4)); this.time = last + FLY;
    const u = { bT: { value: -1 }, bGlow: { value: new THREE.Color(glow) } }, turn = v => v.replace('#include <common>', '#include <common>' + TURN).replace('#include <begin_vertex>', '#include <begin_vertex>' + MOVE);
    const m = mat({ key: 'bridge', patch: q => { Object.assign(q.uniforms, u); q.vertexShader = turn(q.vertexShader.replace('#include <common>', '#include <common>\nuniform float kbTime;')); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLock; uniform vec3 bGlow;').replace('#include <opaque_fragment>', 'outgoingLight += bGlow * vLock * 1.6;\n#include <opaque_fragment>'); } });
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = q => { Object.assign(q.uniforms, u, { kbTime: U.kbTime }); q.vertexShader = turn(q.vertexShader.replace('#include <common>', '#include <common>\nuniform float kbTime;')); };
    this.u = u; this.mesh = new THREE.Mesh(geo, m); this.mesh.customDepthMaterial = d; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; return this;
  }
  /** starts to build it (now: it is simply there). Returns how many seconds it takes */
  start(now = false) { if (!this.open) { this.open = true; this.t = now ? 1e3 : 0; if (now) this.#finish(); } return this.time || 0; }
  #finish() { this.done = this.area.open = this.tile.open = true; this.ground.build(this.line, 14); this.onDone?.(); }
  close() { this.t = -1; if (this.done) { this.done = this.area.open = this.tile.open = false; this.ground.build(this.line, 14); this.onDone?.(); } this.open = false; }
  update(dt) { if (this.open && this.t < 1e3) { this.t += dt; if (!this.done && this.t > (this.time || 0)) this.#finish(); } if (this.u) this.u.bT.value = this.t; }
}
