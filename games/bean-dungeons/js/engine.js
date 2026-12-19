// Rendering basics for Bean Dungeons: the same comic look as Bean Farm (flat toon shading and dark ink
// outlines found from depth), plus bloom so slashes, crystals, lava and magic really glow, and screen
// effects for big moments (white flash, anime-style impact frames, slow-motion colour, vignette).
import * as THREE from 'three';
export { THREE };

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));
export const dampAngle = (a, b, k, dt) => a + wrapAngle(b - a) * (1 - Math.exp(-k * dt));
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const pick = arr => arr[(Math.random() * arr.length) | 0];
export const DEG = Math.PI / 180;
export const TAU = Math.PI * 2;

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003) / 1000003; };
}
export function hash2(x, z) { const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return h - Math.floor(h); }
export function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
export function fbm(x, z, oct = 3) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += vnoise(x * f, z * f) * a; f *= 2.03; a *= 0.5; } return s; }

// a tiny event bus
const handlers = {};
export const bus = {
  on(ev, f) { (handlers[ev] = handlers[ev] || []).push(f); },
  off(ev, f) { handlers[ev] = (handlers[ev] || []).filter(g => g !== f); },
  emit(ev, d) { (handlers[ev] || []).forEach(f => { try { f(d); } catch (e) { console.error(e); } }); }
};

// ---------- toon materials ----------
let GRAD = null;
export function toonGradient() {
  if (GRAD) return GRAD;
  const d = new Uint8Array([95, 170, 255]);           // three flat tones: shade, mid, lit
  GRAD = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.needsUpdate = true;
  return GRAD;
}
const cache = new Map();
// T(color, {emissive, ei, opacity, double, vc, map}) -> a shared toon material
export function T(color, o = {}) {
  const key = o.map ? null : String(color) + JSON.stringify(o);
  if (key && cache.has(key)) return cache.get(key);
  const m = new THREE.MeshToonMaterial({
    color: new THREE.Color(color), gradientMap: toonGradient(),
    emissive: o.emissive ? new THREE.Color(o.emissive) : new THREE.Color(0), emissiveIntensity: o.ei ?? 1,
    transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, side: o.double ? THREE.DoubleSide : THREE.FrontSide,
    vertexColors: !!o.vc, depthWrite: o.depthWrite ?? true, fog: o.fog ?? true
  });
  if (o.map) m.map = o.map;
  if (key) cache.set(key, m);
  return m;
}
// unlit glowing material (crystals, runes, lava): full colour, blooms
export function G(color, o = {}) {
  const key = 'G' + color + JSON.stringify(o);
  if (cache.has(key)) return cache.get(key);
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: o.opacity !== undefined || !!o.add, opacity: o.opacity ?? 1,
    blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: o.add ? false : (o.depthWrite ?? true), side: o.double ? THREE.DoubleSide : THREE.FrontSide, vertexColors: !!o.vc, fog: o.fog ?? false, toneMapped: false });
  cache.set(key, m);
  return m;
}

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  return t;
}

// paint a geometry one colour (as vertex colours) so many parts can be merged into one mesh
export function tint(geo, color, extra) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (extra) for (const k in extra) { const v = extra[k], sz = Array.isArray(v) ? v.length : 1, b = new Float32Array(n * sz); for (let i = 0; i < n; i++) for (let j = 0; j < sz; j++) b[i * sz + j] = Array.isArray(v) ? v[j] : v; g.setAttribute(k, new THREE.BufferAttribute(b, sz)); }
  return g;
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
export function place(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  _m4.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
  return geo.applyMatrix4(_m4);
}
// merge geometries that share the same attributes (position, normal, color + any extras)
export function merge(list) {
  const names = Object.keys(list[0].attributes).filter(k => k !== 'uv' && list.every(g => g.attributes[k]));
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const r = new THREE.BufferGeometry();
  for (const k of names) {
    const sz = list[0].attributes[k].itemSize, arr = new Float32Array(n * sz); let o = 0;
    for (const g of list) { arr.set(g.attributes[k].array, o * sz); o += g.attributes.position.count; }
    r.setAttribute(k, new THREE.BufferAttribute(arr, sz));
  }
  r.computeBoundingSphere(); r.computeBoundingBox();
  return r;
}
// a low-poly rock: an icosahedron pushed around by noise, flat shaded
export function rockGeo(r = 1, seed = 1, detail = 1, squash = 0.8) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, R = rng(seed * 977 + 13);
  const off = [R() * 10, R() * 10, R() * 10];
  const key = (x, y, z) => Math.round(x * 100) + ',' + Math.round(y * 100) + ',' + Math.round(z * 100), seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = key(x, y, z);
    if (!seen.has(k)) { const n = 0.72 + 0.5 * vnoise(x * 1.7 / r + off[0], z * 1.7 / r + off[1] + y * 1.3 / r); seen.set(k, n); }
    const n = seen.get(k); p.setXYZ(i, x * n, y * n * squash, z * n);
  }
  g.computeVertexNormals();
  return g;
}

// ---------- graphics modes ----------
// uhigh = ULTRA HIGH: more pixels than the screen has (supersampling, up to about a 4K picture) and FXAA smoothing,
//         ambient occlusion (soft shadows in corners, under peas and beans), a 4096 shadow map over a bigger area
//         redrawn every frame, bloom with three blur levels, richer colours, 60% more particles, 8 lights, more
//         decorations and smoother beans. For strong computers (dynamic resolution still steps in when it gets slow)
// high  = HIGH / NORMAL: soft shadows, bloom with two blur levels, every particle, 6 lights, all decorations
// fast  = FAST: smaller hard shadows, one bloom level, fewer particles and lights, fewer decorations
// ultra = ULTRA FAST: no shadow maps (round blob shadows instead), no bloom, few particles, 2 lights, fewer
//         pixels, simpler models. On touch screens (iPads) a few things are lighter so High still runs smoothly.
// Every mode also has dynamic resolution: when frames get slow it draws fewer pixels and sharpens again later.
export const TOUCH = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
export const GFX = {
  uhigh: { name: 'Ultra High', ss: 2, pr: 2.5, prTouch: 2, px: 8.4e6, prMin: 1, shadows: true, shadowSize: 4096, shadowExt: 24, soft: true, shadowEvery: 1, bloom: 3, bloomK: 1.05, taps: 8, particles: 1.6, lights: 8, decor: 1.35, beanDetail: 3, ao: 1, aa: 1, grade: 1 },
  high:  { name: 'High', pr: 2, prTouch: 1.5, prMin: 1, shadows: true, shadowSize: 2048, soft: true, shadowEvery: 2, bloom: 2, bloomK: 0.95, taps: 8, tapsTouch: 6, particles: 1, lights: 6, decor: 1, beanDetail: 2 },
  fast:  { name: 'Fast', pr: 1.25, prMin: 0.85, shadows: true, shadowSize: 1024, soft: false, shadowEvery: 2, bloom: 1, bloomK: 0.75, taps: 6, particles: 0.6, lights: 4, decor: 0.7, beanDetail: 2 },
  ultra: { name: 'Ultra Fast', pr: 0.85, prMin: 0.65, shadows: false, shadowSize: 512, soft: false, bloom: 0, bloomK: 0, taps: 4, particles: 0.35, lights: 2, decor: 0.45, beanDetail: 1 }
};
export const LAYER_FX = 1;     // particles, trails, glows: drawn after solid things, never outlined
export function createRenderer(canvas, quality) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NoToneMapping;
  r.shadowMap.type = GFX[quality].soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  r.shadowMap.enabled = GFX[quality].shadows;
  r.setPixelRatio(pixelRatio(quality));
  r.setSize(window.innerWidth, window.innerHeight, false);
  return r;
}
export function pixelRatio(q) {
  const d = window.devicePixelRatio || 1, c = GFX[q];
  // Ultra High: up to twice the screen's pixels each way (sharper, smoother edges), but never more than about a 4K picture
  if (c.ss) { const cap = Math.sqrt(c.px / Math.max(1, innerWidth * innerHeight)); return Math.round(Math.max(Math.min(d, 1), Math.min(d * c.ss, TOUCH ? c.prTouch : c.pr, cap)) * 100) / 100; }
  return Math.min(d, TOUCH && c.prTouch ? c.prTouch : c.pr);
}

// mark an object (and its children) as an effect: drawn after solids, never outlined, no shadows
export function fxLayer(o) { o.traverse(c => { c.layers.set(LAYER_FX); c.castShadow = false; c.receiveShadow = false; }); return o; }

// ---------- post-processing: ink outlines + bloom + screen effects ----------
const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const BRIGHT = `uniform sampler2D tColor; uniform vec2 px; uniform float thr; varying vec2 vUv;
void main(){
  vec3 c = texture2D(tColor, vUv + vec2(-px.x, -px.y)).rgb + texture2D(tColor, vUv + vec2(px.x, -px.y)).rgb + texture2D(tColor, vUv + vec2(-px.x, px.y)).rgb + texture2D(tColor, vUv + vec2(px.x, px.y)).rgb;
  c *= 0.25;
  float m = max(c.r, max(c.g, c.b));
  float k = smoothstep(thr, thr + 0.22, m);
  gl_FragColor = vec4(c * k, 1.);
}`;
const BLUR = `uniform sampler2D tSrc; uniform vec2 dir; varying vec2 vUv;
void main(){
  vec3 c = texture2D(tSrc, vUv).rgb * 0.227;
  c += (texture2D(tSrc, vUv + dir * 1.385).rgb + texture2D(tSrc, vUv - dir * 1.385).rgb) * 0.316;
  c += (texture2D(tSrc, vUv + dir * 3.231).rgb + texture2D(tSrc, vUv - dir * 3.231).rgb) * 0.07;
  gl_FragColor = vec4(c, 1.);
}`;
const COMP = `uniform sampler2D tColor; uniform sampler2D tDepth; uniform sampler2D tBloomA; uniform sampler2D tBloomB; uniform sampler2D tBloomC;
uniform vec2 px; uniform float cnear; uniform float cfar; uniform vec3 ink; uniform float inkK; uniform int taps;
uniform float bloomK; uniform float useA; uniform float useB; uniform float useC; uniform float grade;
uniform float vign; uniform vec3 flashCol; uniform float flash; uniform float impact; uniform float sat; uniform float aberr; uniform float dark; uniform vec3 tintCol; uniform float tintK;
varying vec2 vUv;
float lin(float d){ float z = d * 2. - 1.; return 2. * cnear * cfar / (cfar + cnear - z * (cfar - cnear)); }
void main(){
  vec2 uv = vUv;
  vec3 col;
  if (aberr > 0.0001) { vec2 d = (uv - .5) * aberr; col = vec3(texture2D(tColor, uv + d).r, texture2D(tColor, uv).g, texture2D(tColor, uv - d).b); }
  else col = texture2D(tColor, uv).rgb;
  float d0 = lin(texture2D(tDepth, uv).x);
  float e = 0., st = 6.283185 / float(taps);
  for (int i = 0; i < 8; i++) {
    if (i >= taps) break;
    float a = float(i) * st + 0.3926;
    vec2 o = vec2(cos(a), sin(a)) * px;
    float d = lin(texture2D(tDepth, uv + o).x);
    e = max(e, smoothstep(0.02, 0.055, (d - d0) / d0) * step(d0, cfar * 0.98));
  }
  col = mix(col, ink, e * inkK);
  if (useA > 0.5) col += texture2D(tBloomA, uv).rgb * bloomK;
  if (useB > 0.5) col += texture2D(tBloomB, uv).rgb * bloomK * 0.9;
  if (useC > 0.5) col += texture2D(tBloomC, uv).rgb * bloomK * 0.75;
  if (grade > 0.001) {     // Ultra High: richer colours where they are dull and a soft S-curve (worked out in display space)
    vec3 g = sqrt(max(col, vec3(0.)));
    float gl = dot(g, vec3(0.299, 0.587, 0.114)), gs = max(g.r, max(g.g, g.b)) - min(g.r, min(g.g, g.b));
    g = mix(vec3(gl), g, 1. + grade * 0.3 * (1. - gs));
    vec3 gc = clamp(g, 0., 1.); g = mix(g, gc * gc * (3. - 2. * gc) + max(g - 1., vec3(0.)), grade * 0.2);
    col = g * g;
  }
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, sat);
  col = mix(col, col * tintCol, tintK);
  col *= 1. - dark;
  float v = smoothstep(0.95, 0.3, length((uv - 0.5) * vec2(1.15, 1.)));
  col *= mix(1. - vign, 1., v);
  col = mix(col, flashCol, clamp(flash, 0., 1.));
  if (impact > 0.01) {
    float t = smoothstep(0.32, 0.38, l);
    vec3 ic = impact > 1.5 ? vec3(1. - t) * vec3(1., 0.96, 1.) : vec3(t) * vec3(1., 0.95, 0.98) + vec3(0.02, 0., 0.04);
    col = mix(col, ic, 0.92);
  }
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`;
// Ultra High: ambient occlusion from the depth buffer (half size): the view-space point and its normal (from the
// neighbour with the smaller depth jump, so edges don't smear), 12 samples in the half-sphere above the surface
const AO_FS = `uniform sampler2D tDepth; uniform vec2 px; uniform float cnear; uniform float cfar; uniform vec2 tanH; uniform float rad; varying vec2 vUv;
float lin(float d){ float z = d * 2. - 1.; return 2. * cnear * cfar / (cfar + cnear - z * (cfar - cnear)); }
vec3 vpos(vec2 uv){ float z = lin(texture2D(tDepth, uv).x); return vec3((uv * 2. - 1.) * tanH * z, -z); }
void main(){
  if (texture2D(tDepth, vUv).x > 0.99999) { gl_FragColor = vec4(1.); return; }
  vec3 P = vpos(vUv);
  vec3 L = vpos(vUv - vec2(px.x, 0.)), R = vpos(vUv + vec2(px.x, 0.)), D = vpos(vUv - vec2(0., px.y)), U = vpos(vUv + vec2(0., px.y));
  vec3 dx = abs(R.z - P.z) < abs(P.z - L.z) ? R - P : P - L, dy = abs(U.z - P.z) < abs(P.z - D.z) ? U - P : P - D;
  vec3 N = normalize(cross(dx, dy)); if (N.z < 0.) N = -N;
  vec3 T = normalize(cross(abs(N.y) < 0.99 ? vec3(0., 1., 0.) : vec3(1., 0., 0.), N)), B = cross(N, T);
  float a0 = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) * 6.2831, occ = 0.;
  for (int i = 0; i < 12; i++) {
    float f = (float(i) + 0.5) / 12., a = a0 + float(i) * 2.39996, ct = 1. - f * 0.85, st = sqrt(1. - ct * ct);
    float len = rad * mix(0.15, 1., f * f);
    vec3 S = P + (T * (cos(a) * st) + B * (sin(a) * st) + N * ct) * len;
    vec2 su = S.xy / (-S.z) / tanH * 0.5 + 0.5;
    float sz = lin(texture2D(tDepth, su).x);
    occ += step(sz, -S.z - 0.02 - 0.04 * len) * smoothstep(0., 1., rad / max(abs(-P.z - sz), 1e-3));
  }
  gl_FragColor = vec4(vec3(clamp(1. - occ / 12., 0., 1.)), 1.);
}`;
// a blur that keeps to one surface (it skips samples at a very different depth)
const AOBLUR_FS = `uniform sampler2D tAO; uniform sampler2D tDepth; uniform vec2 dir; uniform float cnear; uniform float cfar; varying vec2 vUv;
float lin(float d){ float z = d * 2. - 1.; return 2. * cnear * cfar / (cfar + cnear - z * (cfar - cnear)); }
void main(){
  float z0 = lin(texture2D(tDepth, vUv).x), s = 0., w = 0.;
  for (int i = -3; i <= 3; i++) {
    vec2 uv = vUv + dir * float(i);
    float k = exp(-float(i * i) / 7.) * max(0., 1. - abs(lin(texture2D(tDepth, uv).x) - z0) / (z0 * 0.03));
    s += texture2D(tAO, uv).r * k; w += k;
  }
  gl_FragColor = vec4(vec3(w > 0.001 ? s / w : 1.), 1.);
}`;
const AOMUL_FS = `uniform sampler2D tAO; uniform float k; varying vec2 vUv;
void main(){ float a = texture2D(tAO, vUv).r; gl_FragColor = vec4(vec3(mix(1., a * a, k)), 1.); }`;
// FXAA (the console version): smooths the edges that are left, the ink lines too (luma in display space)
const FXAA_FS = `uniform sampler2D tSrc; uniform vec2 px; varying vec2 vUv;
float lu(vec3 c){ return sqrt(dot(c, vec3(0.299, 0.587, 0.114))); }
void main(){
  vec3 nw = texture2D(tSrc, vUv + vec2(-1., -1.) * px).rgb, ne = texture2D(tSrc, vUv + vec2(1., -1.) * px).rgb, sw = texture2D(tSrc, vUv + vec2(-1., 1.) * px).rgb, se = texture2D(tSrc, vUv + vec2(1., 1.) * px).rgb;
  vec3 m = texture2D(tSrc, vUv).rgb;
  float lNW = lu(nw), lNE = lu(ne), lSW = lu(sw), lSE = lu(se), lM = lu(m);
  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
  vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
  float red = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125), rcp = 1. / (min(abs(dir.x), abs(dir.y)) + red);
  dir = clamp(dir * rcp, vec2(-8.), vec2(8.)) * px;
  vec3 a = 0.5 * (texture2D(tSrc, vUv + dir * (1. / 3. - 0.5)).rgb + texture2D(tSrc, vUv + dir * (2. / 3. - 0.5)).rgb);
  vec3 b = a * 0.5 + 0.25 * (texture2D(tSrc, vUv - dir * 0.5).rgb + texture2D(tSrc, vUv + dir * 0.5).rgb);
  float lB = lu(b);
  gl_FragColor = vec4((lB < lMin || lB > lMax) ? a : b, 1.);
  #include <colorspace_fragment>
}`;

export class Post {
  constructor(renderer, quality, main = true) {
    this.r = renderer; this.main = main;
    this.fx = { flash: 0, flashCol: new THREE.Color(1, 1, 1), impact: 0, sat: 1, vign: 0.32, aberr: 0, dark: 0, tint: new THREE.Color(1, 1, 1), tintK: 0 };
    const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    this.bright = mk(BRIGHT, { tColor: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: 0.78 } });
    this.blur = mk(BLUR, { tSrc: { value: null }, dir: { value: new THREE.Vector2() } });
    this.comp = mk(COMP, {
      tColor: { value: null }, tDepth: { value: null }, tBloomA: { value: null }, tBloomB: { value: null },
      px: { value: new THREE.Vector2() }, cnear: { value: 1 }, cfar: { value: 100 }, ink: { value: new THREE.Color('#0b0a16') }, inkK: { value: 0.88 }, taps: { value: 8 },
      bloomK: { value: 1 }, useA: { value: 0 }, useB: { value: 0 },
      vign: { value: 0.32 }, flashCol: { value: new THREE.Color(1, 1, 1) }, flash: { value: 0 }, impact: { value: 0 }, sat: { value: 1 }, aberr: { value: 0 }, dark: { value: 0 }, tintCol: { value: new THREE.Color(1, 1, 1) }, tintK: { value: 0 },
      tBloomC: { value: null }, useC: { value: 0 }, grade: { value: 0 }
    });
    // Ultra High only
    this.ao = mk(AO_FS, { tDepth: { value: null }, px: { value: new THREE.Vector2() }, cnear: { value: 1 }, cfar: { value: 100 }, tanH: { value: new THREE.Vector2(1, 1) }, rad: { value: 0.95 } });
    this.aoBlur = mk(AOBLUR_FS, { tAO: { value: null }, tDepth: { value: null }, dir: { value: new THREE.Vector2() }, cnear: { value: 1 }, cfar: { value: 100 } });
    this.aoMul = mk(AOMUL_FS, { tAO: { value: null }, k: { value: 0.78 } });
    Object.assign(this.aoMul, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    this.fxaa = mk(FXAA_FS, { tSrc: { value: null }, px: { value: new THREE.Vector2() } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.comp); this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad);
    this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.setQuality(quality);
  }
  setQuality(q) {
    this.q = q; this.cfg = GFX[q];
    this.taps = TOUCH && this.cfg.tapsTouch ? this.cfg.tapsTouch : this.cfg.taps;
    this.shadowEvery = TOUCH ? (this.cfg.shadowEvery || 1) : 1; this.fN = 0;
    if (this.main) { this.prMax = pixelRatio(q); this.prMin = Math.min(this.prMax, this.cfg.prMin || this.prMax); this.r.setPixelRatio(this.prMax); this.ad = null; }
    this.w = 0;   // reallocate on the next render
  }
  // the window changed size: Ultra High's pixel budget depends on it
  refit() {
    if (!this.main) return;
    const m = pixelRatio(this.q); this.prMax = m; this.prMin = Math.min(m, this.cfg.prMin || m);
    if (this.r.getPixelRatio() > m + 0.01) this.r.setPixelRatio(m);
  }
  // dynamic resolution for the main view: slow frames -> fewer pixels, steady fast frames -> sharper
  adapt(now) {
    const A = this.ad || (this.ad = { t0: now, last: now, n: 0, slow: 0, good: 0, ceil: Infinity, ceilT: 0 });
    if (now - A.last > 1500) { A.t0 = now; A.n = 0; }
    A.last = now; A.n++;
    const span = now - A.t0; if (span < 1000) return;
    const fps = A.n * 1000 / span; A.t0 = now; A.n = 0; this.fps = fps;
    A.ceilT = Math.max(0, A.ceilT - 1);
    const cur = this.r.getPixelRatio();
    if (fps < 50) { A.good = 0; if (++A.slow >= 2 && cur > this.prMin + 0.01) { A.slow = 0; A.ceil = cur; A.ceilT = 40; this.r.setPixelRatio(Math.round(Math.max(this.prMin, cur - 0.15) * 100) / 100); } }
    else if (fps > 57) { A.slow = 0; if (++A.good >= 5 && cur < this.prMax - 0.01 && (cur + 0.1 < A.ceil - 0.01 || A.ceilT <= 0)) { A.good = 0; this.r.setPixelRatio(Math.round(Math.min(this.prMax, cur + 0.1) * 100) / 100); } }
    else { A.slow = 0; A.good = 0; }
  }
  alloc(w, h) {
    const key = this.cfg.bloom * 4 + (this.cfg.ao ? 2 : 0) + (this.cfg.aa ? 1 : 0);
    if (this.w === w && this.h === h && this.bq === key) return;
    this.dispose();
    this.w = w; this.h = h; this.bq = key;
    this.color = new THREE.WebGLRenderTarget(w, h, { colorSpace: THREE.SRGBColorSpace });
    this.color.depthTexture = new THREE.DepthTexture(w, h); this.color.depthTexture.type = THREE.UnsignedIntType;
    const o = { depthBuffer: false, type: THREE.HalfFloatType };
    if (this.cfg.bloom > 0) {
      const w2 = Math.max(1, w >> 2), h2 = Math.max(1, h >> 2);
      this.b1 = new THREE.WebGLRenderTarget(w2, h2, o); this.b2 = new THREE.WebGLRenderTarget(w2, h2, o);
      if (this.cfg.bloom > 1) { const w3 = Math.max(1, w >> 3), h3 = Math.max(1, h >> 3); this.b3 = new THREE.WebGLRenderTarget(w3, h3, o); this.b4 = new THREE.WebGLRenderTarget(w3, h3, o); }
      if (this.cfg.bloom > 2) { const w4 = Math.max(1, w >> 4), h4 = Math.max(1, h >> 4); this.b5 = new THREE.WebGLRenderTarget(w4, h4, o); this.b6 = new THREE.WebGLRenderTarget(w4, h4, o); }
    }
    if (this.cfg.ao) { const w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1), a = { depthBuffer: false }; this.a1 = new THREE.WebGLRenderTarget(w2, h2, a); this.a2 = new THREE.WebGLRenderTarget(w2, h2, a); }
    if (this.cfg.aa) this.fin = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, colorSpace: THREE.SRGBColorSpace });
  }
  dispose() {
    if (this.color) { this.color.depthTexture.dispose(); this.color.dispose(); this.color = null; }
    for (const k of ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'a1', 'a2', 'fin']) if (this[k]) { this[k].dispose(); this[k] = null; }
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.qs, this.qc); }
  // rect: { x, y, w, h } in CSS pixels for a small view (the shop preview); null = the whole screen
  render(scene, cam, rect = null) {
    const r = this.r, pr = r.getPixelRatio();
    const cw = rect ? rect.w : window.innerWidth, ch = rect ? rect.h : window.innerHeight;
    const w = Math.max(2, Math.floor(cw * pr)), h = Math.max(2, Math.floor(ch * pr));
    this.alloc(w, h);
    if (cam.aspect !== cw / ch) { cam.aspect = cw / ch; cam.updateProjectionMatrix(); }
    // touch screens: the shadow map is redrawn every second frame
    if (this.main) { if (this.shadowEvery > 1) r.shadowMap.autoUpdate = (this.fN = (this.fN + 1) % this.shadowEvery) === 0 || r.shadowMap.needsUpdate; else r.shadowMap.autoUpdate = true; }
    // 1) solid things
    cam.layers.set(0);
    r.setRenderTarget(this.color); r.render(scene, cam);
    // 1b) Ultra High: ambient occlusion, worked out from the depth at half size, blurred, then multiplied into the solids
    //     (before the effects go on top, so glows and sparks stay bright)
    if (this.cfg.ao) {
      const A = this.ao.uniforms, th = Math.tan(cam.fov * Math.PI / 360);
      A.tDepth.value = this.color.depthTexture; A.px.value.set(2 / w, 2 / h); A.cnear.value = cam.near; A.cfar.value = cam.far; A.tanH.value.set(th * cam.aspect, th);
      this.pass(this.ao, this.a1);
      const B = this.aoBlur.uniforms; B.tDepth.value = this.color.depthTexture; B.cnear.value = cam.near; B.cfar.value = cam.far;
      B.tAO.value = this.a1.texture; B.dir.value.set(1 / this.a1.width, 0); this.pass(this.aoBlur, this.a2);
      B.tAO.value = this.a2.texture; B.dir.value.set(0, 1 / this.a1.height); this.pass(this.aoBlur, this.a1);
      this.aoMul.uniforms.tAO.value = this.a1.texture;
      const ac0 = r.autoClear; r.autoClear = false; this.pass(this.aoMul, this.color); r.autoClear = ac0;
    }
    // 2) effects on top (they test depth but never write it, so they get no outlines)
    const ac = r.autoClear, su = r.shadowMap.autoUpdate, bg0 = scene.background;
    r.autoClear = false; r.shadowMap.autoUpdate = false; cam.layers.set(LAYER_FX); scene.background = null;
    r.render(scene, cam);
    scene.background = bg0; r.autoClear = ac; r.shadowMap.autoUpdate = su;
    cam.layers.set(0); cam.layers.enable(LAYER_FX);
    // 3) bloom: bright parts, blurred at 1/4 (and 1/8 in High)
    const u = this.comp.uniforms, F = this.fx;
    if (this.cfg.bloom > 0) {
      this.bright.uniforms.tColor.value = this.color.texture; this.bright.uniforms.px.value.set(1.5 / w, 1.5 / h);
      this.pass(this.bright, this.b1);
      const bl = this.blur.uniforms;
      bl.tSrc.value = this.b1.texture; bl.dir.value.set(1 / this.b1.width, 0); this.pass(this.blur, this.b2);
      bl.tSrc.value = this.b2.texture; bl.dir.value.set(0, 1 / this.b1.height); this.pass(this.blur, this.b1);
      if (this.cfg.bloom > 1) {
        bl.tSrc.value = this.b1.texture; bl.dir.value.set(1 / this.b3.width, 0); this.pass(this.blur, this.b3);
        bl.tSrc.value = this.b3.texture; bl.dir.value.set(0, 1 / this.b3.height); this.pass(this.blur, this.b4);
        bl.tSrc.value = this.b4.texture; bl.dir.value.set(2 / this.b3.width, 0); this.pass(this.blur, this.b3);
        bl.tSrc.value = this.b3.texture; bl.dir.value.set(0, 2 / this.b3.height); this.pass(this.blur, this.b4);
      }
      if (this.cfg.bloom > 2) {     // Ultra High: a third, wider glow at 1/16
        bl.tSrc.value = this.b4.texture; bl.dir.value.set(1 / this.b5.width, 0); this.pass(this.blur, this.b5);
        bl.tSrc.value = this.b5.texture; bl.dir.value.set(0, 1 / this.b5.height); this.pass(this.blur, this.b6);
        bl.tSrc.value = this.b6.texture; bl.dir.value.set(2 / this.b5.width, 0); this.pass(this.blur, this.b5);
        bl.tSrc.value = this.b5.texture; bl.dir.value.set(0, 2 / this.b5.height); this.pass(this.blur, this.b6);
      }
    }
    // 4) ink + bloom + screen effects, onto the screen
    u.tColor.value = this.color.texture; u.tDepth.value = this.color.depthTexture;
    u.tBloomA.value = this.b1 ? this.b1.texture : this.color.texture; u.tBloomB.value = this.b4 ? this.b4.texture : this.color.texture;
    u.useA.value = this.cfg.bloom > 0 ? 1 : 0; u.useB.value = this.cfg.bloom > 1 ? 1 : 0; u.bloomK.value = this.cfg.bloomK;
    u.tBloomC.value = this.b6 ? this.b6.texture : this.color.texture; u.useC.value = this.cfg.bloom > 2 ? 1 : 0; u.grade.value = this.cfg.grade || 0;
    const thick = Math.max(1, Math.round(1.25 * pr));
    u.px.value.set(thick / w, thick / h); u.cnear.value = cam.near; u.cfar.value = cam.far; u.taps.value = this.taps;
    u.flash.value = F.flash; u.flashCol.value.copy(F.flashCol); u.impact.value = F.impact; u.sat.value = F.sat; u.vign.value = F.vign; u.aberr.value = F.aberr; u.dark.value = F.dark; u.tintCol.value.copy(F.tint); u.tintK.value = F.tintK;
    // Ultra High: the picture goes through FXAA on its way to the screen
    if (this.cfg.aa) { this.pass(this.comp, this.fin); this.fxaa.uniforms.tSrc.value = this.fin.texture; this.fxaa.uniforms.px.value.set(1 / w, 1 / h); this.quad.material = this.fxaa; }
    else this.quad.material = this.comp;
    r.setRenderTarget(null);
    if (rect) {
      const H = window.innerHeight;
      r.setViewport(rect.x, H - rect.y - rect.h, rect.w, rect.h); r.setScissor(rect.x, H - rect.y - rect.h, rect.w, rect.h); r.setScissorTest(true);
      r.render(this.qs, this.qc);
      r.setScissorTest(false); r.setViewport(0, 0, window.innerWidth, window.innerHeight);
    } else r.render(this.qs, this.qc);
    this.quad.material = this.comp;
  }
}
