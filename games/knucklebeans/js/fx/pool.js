// What all effects share: pools of instances that are written once and then move by themselves in the vertex shader,
// a small map of the ground heights for the shaders, colours and little helpers for shapes.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { facet } from '../core/facet.js';

const SIZE = 128;                                      // the height map: 128 x 128 places, one metre apart, around the camera
export const GLSL = `
#define TAU 6.2831853
uniform float uT; uniform highp sampler2D uG;
uint kbh(uint x) { x ^= x >> 16u; x *= 0x7feb352du; x ^= x >> 15u; x *= 0x846ca68bu; return x ^ (x >> 16u); }
float rnd(float a, float b) { return float(kbh(uint(int(a) * 7919 + int(b) * 104729 + 12345678)) >> 8u) / 16777215.; }
float gnd(vec2 p) { vec2 f = floor(p); ivec2 i = ivec2(f), m = ivec2(${SIZE - 1}); p -= f;
  return mix(mix(texelFetch(uG, i & m, 0).r, texelFetch(uG, (i + ivec2(1, 0)) & m, 0).r, p.x), mix(texelFetch(uG, (i + ivec2(0, 1)) & m, 0).r, texelFetch(uG, (i + 1) & m, 0).r, p.x), p.y); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float back(float x) { x = min(x, 1.) - 1.; return 1. + x * x * (2.9 * x + 1.9); }
float outq(float x) { x = 1. - clamp(x, 0., 1.); return 1. - x * x; }
`;
const VERT = `vec4 pull(vec4 mv, float d) { vec4 p = projectionMatrix * mv, q = projectionMatrix * vec4(mv.xy, min(mv.z + d, -.15), 1.); p.z = q.z / q.w * p.w; return p; }
#define GONE gl_Position = vec4(0., 0., 9., 1.)
`, FRAG = `float on(float d) { return clamp(d / max(fwidth(d), 1e-5), 0., 1.); }
float zig(float x, float s) { float i = floor(x), f = x - i, p = .25 + .5 * rnd(i, s + 7.); return (f < p ? f / p : (1. - f) / (1. - p)) * (.4 + .6 * rnd(i, s)); }
float lit(vec3 w) { vec3 n = normalize(cross(dFdx(w), dFdy(w))); if (dot(n, cameraPosition - w) < 0.) n = -n; return .8 + .3 * dot(n, vec3(-.45, .8, .4)); }
`;

const cols = new Map(), tc = new THREE.Color();
/** '#rrggbb' -> [r, g, b] (linear), remembered */
export function rgb(s) { let c = cols.get(s); if (!c) { tc.set(s); cols.set(s, c = [tc.r, tc.g, tc.b]); } return c; }
export const pick = a => a[Math.random() * a.length | 0], rand = (a, b) => a + Math.random() * (b - a);

/** heights of the ground around a point, as a texture that wraps around */
export class GroundMap {
  constructor(at) { this.at = at; this.h = new Float32Array(SIZE * SIZE); this.tex = new THREE.DataTexture(this.h, SIZE, SIZE, THREE.RedFormat, THREE.FloatType); this.tex.needsUpdate = true; this.i = this.j = 1e9; this.scan = 0; }
  #put(i, j) { const v = this.at(i, j), k = (j & SIZE - 1) * SIZE + (i & SIZE - 1), w = v > -60 ? v : v < 0 ? -60 : 0; if (Math.abs(this.h[k] - w) > .003) { this.h[k] = w; this.tex.needsUpdate = true; } }
  update(x, z) {
    const a = Math.round(x) - SIZE / 2, b = Math.round(z) - SIZE / 2;
    if (Math.abs(a - this.i) > 24 || Math.abs(b - this.j) > 24) { this.i = a; this.j = b; for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) this.#put(a + i, b + j); return; }
    while (this.i !== a) { const s = Math.sign(a - this.i); this.i += s; const c = s > 0 ? this.i + SIZE - 1 : this.i; for (let j = 0; j < SIZE; j++) this.#put(c, this.j + j); }
    while (this.j !== b) { const s = Math.sign(b - this.j); this.j += s; const c = s > 0 ? this.j + SIZE - 1 : this.j; for (let i = 0; i < SIZE; i++) this.#put(this.i + i, c); }
    for (let n = 0; n < 64; n++) { this.scan = (this.scan + 1) % (SIZE * SIZE); this.#put(a + this.scan % SIZE, b + (this.scan / SIZE | 0)); }      // bridges and broken floors: look again bit by bit
  }
}

export class Pool {
  /** layout: { iA: 4, ... } numbers per instance; geo: the shape; order: when it is drawn */
  constructor(fx, cap, layout, geo, mat, order = 0) {
    let s = 0; for (const k in layout) s += layout[k];
    this.fx = fx; this.cap = cap; this.s = s; this.d = new Float32Array(cap * s); this.end = new Float64Array(cap).fill(-1); this.own = new Array(cap).fill(null);
    const b = this.buf = new THREE.InstancedInterleavedBuffer(this.d, s, 1).setUsage(THREE.DynamicDrawUsage), g = this.geo = new THREE.InstancedBufferGeometry();
    for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    let o = 0; for (const k in layout) { g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, layout[k], o)); o += layout[k]; }
    g.instanceCount = 0; this.range = { start: 0, count: 0 }; this.lo = cap; this.hi = -1; this.head = this.top = 0; this.last = -1;
    const m = this.mesh = new THREE.Mesh(g, mat); m.frustumCulled = m.visible = m.matrixAutoUpdate = false; m.renderOrder = order; m.raycast = () => {}; fx.root.add(m);
  }
  /** a free place, or the oldest one if there is none: where its numbers start in d */
  take(delay, life, own = null) {
    const now = this.fx.t, cap = this.cap; let i = this.head, n = 0; while (n < 12 && this.end[i] > now) { i = i + 1 === cap ? 0 : i + 1; n++; } if (n === 12) i = this.head;
    this.head = i + 1 === cap ? 0 : i + 1; if (this.own[i]) this.own[i].i = -1; this.own[i] = own; if (own) own.i = i;
    this.end[i] = now + delay + life; if (this.end[i] > this.last) this.last = this.end[i]; if (i >= this.top) this.top = i + 1; this.touch(i); return i * this.s;
  }
  touch(i) { if (i < this.lo) this.lo = i; if (i > this.hi) this.hi = i; }
  flush() {
    if (this.top && this.fx.t > this.last) { this.top = this.head = 0; this.last = -1; }
    if (this.hi >= this.lo) {
      const r = this.range, u = this.buf.updateRanges, a = this.lo * this.s, b = (this.hi + 1) * this.s;
      if (u.length) { const e = Math.max(r.start + r.count, b); r.start = Math.min(r.start, a); r.count = e - r.start; } else { r.start = a; r.count = b - a; u.push(r); }
      this.buf.needsUpdate = true; this.lo = this.cap; this.hi = -1;
    }
    this.geo.instanceCount = this.top; this.mesh.visible = this.top > 0;
  }
  clear() { this.end.fill(-1); for (let i = 0; i < this.cap; i++) { if (this.own[i]) this.own[i].i = -1; this.own[i] = null; } this.top = this.head = 0; this.last = -1; }
  count() { let n = 0; for (let i = 0; i < this.top; i++) if (this.end[i] > this.fx.t) n++; return n; }
}

/** material for flat, glowing shapes; colours above 1 glow */
export const flat = (fx, vert, frag, o = {}) => new THREE.ShaderMaterial({ uniforms: fx.u, vertexShader: GLSL + VERT + vert, fragmentShader: GLSL + FRAG + frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, ...o });

/** the world's own stone-and-gem material with a vertex shader that moves the instances: body sets `transformed` and vColor */
export function solid(fx, key, decl, body) {
  const patch = s => { Object.assign(s.uniforms, fx.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL + decl).replace('#include <begin_vertex>', body); };
  const mat = facet({ key: 'fx_' + key, patch }), depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = patch; depth.customProgramCacheKey = () => 'fxd_' + key;
  return { mat, depth };
}

/** a geometry from a function that pushes numbers: build({ position: 3 }, a => a.position.push(..)) */
export function build(sizes, fill) { const a = {}; for (const k in sizes) a[k] = []; fill(a); const g = new THREE.BufferGeometry(); for (const k in sizes) g.setAttribute(k, new THREE.Float32BufferAttribute(a[k], sizes[k])); return g; }

/** stones and crystals: the hull of some points, every face with its own tone. Returns triangles [[p, p, p, normal, tone]] */
export function hull(points) {
  const g = new ConvexGeometry(points), p = g.attributes.position, out = [];
  for (let i = 0; i < p.count; i += 3) { const [a, b, c] = [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(p, i + k)), n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), h = Math.sin(Math.round(n.x * 9) * 12.99 + Math.round(n.y * 9) * 78.2 + Math.round(n.z * 9) * 37.7) * 43758.5; out.push([a, b, c, n, h - Math.floor(h)]); }
  g.dispose(); return out;
}
/** triangles -> geometry with position, normal and color (tone(tri) -> [r, g, b, a]) */
export const mesh = (tris, tone) => build({ position: 3, normal: 3, color: 4 }, a => { for (const t of tris) { const c = tone(t); for (let k = 0; k < 3; k++) { a.position.push(...t[k].toArray()); a.normal.push(...t[3].toArray()); a.color.push(...c); } } });
/** the same random numbers every time, for shapes */
export const dice = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
