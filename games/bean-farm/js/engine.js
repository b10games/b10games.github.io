// Rendering basics for Bean Farm: a comic look with flat cel shading (toon materials) and dark ink
// outlines around everything (a post-process that finds edges in depth and normals), plus small helpers.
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

// a tiny event bus: the farm, quests, sounds and UI all listen to what happens in the game
const handlers = {};
export const bus = {
  on(ev, f) { (handlers[ev] = handlers[ev] || []).push(f); },
  emit(ev, d) { (handlers[ev] || []).forEach(f => { try { f(d); } catch (e) { console.error(e); } }); }
};

// ---------- toon materials ----------
let GRAD = null;
function gradient() {
  if (GRAD) return GRAD;
  // three flat tones: shade, mid, lit (the comic look)
  const d = new Uint8Array([105, 175, 255]);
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
    color: new THREE.Color(color), gradientMap: gradient(),
    emissive: o.emissive ? new THREE.Color(o.emissive) : new THREE.Color(0), emissiveIntensity: o.ei ?? 1,
    transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, side: o.double ? THREE.DoubleSide : THREE.FrontSide,
    vertexColors: !!o.vc, depthWrite: o.depthWrite ?? true
  });
  if (o.map) m.map = o.map;
  if (key) cache.set(key, m);
  return m;
}
export const toonGradient = gradient;

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  return t;
}

// paint a geometry one colour (as vertex colours) so many parts can be merged into one mesh
export function tint(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}
export function place(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  return geo.applyMatrix4(m);
}
// merge geometries that all have position+normal+color
export function merge(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
  let o = 0;
  for (const g of list) {
    P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
    if (g.attributes.color) C.set(g.attributes.color.array, o * 3); else C.fill(1, o * 3, (o + g.attributes.position.count) * 3);
    o += g.attributes.position.count;
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('color', new THREE.BufferAttribute(C, 3));
  r.computeBoundingSphere(); r.computeBoundingBox();
  return r;
}

// ---------- renderer + comic outline post-process ----------
// quality: 'high' (shadows + outlines from depth and normals), 'low' (outlines from depth only, no
// shadows), 'ultra' (no outlines, fewer pixels: old tablets)
export const LAYER_FX = 1;     // particles, sprites, water, grass: drawn but never outlined
export function createRenderer(canvas, quality) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NoToneMapping;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.shadowMap.enabled = quality === 'high';
  r.setPixelRatio(pixelRatio(quality));
  r.setSize(window.innerWidth, window.innerHeight, false);
  return r;
}
export function pixelRatio(q) { const d = window.devicePixelRatio || 1; return q === 'ultra' ? Math.min(d, 0.8) : q === 'low' ? Math.min(d, 1.25) : Math.min(d, 2); }

const POST_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const POST_FS = `
uniform sampler2D tColor; uniform sampler2D tNormal; uniform sampler2D tDepth;
uniform vec2 px; uniform float cnear; uniform float cfar; uniform vec3 ink; uniform float useNormal; uniform float inkK;
varying vec2 vUv;
float lin(float d){ float z = d * 2. - 1.; return 2. * cnear * cfar / (cfar + cnear - z * (cfar - cnear)); }
void main(){
  vec4 col = texture2D(tColor, vUv);
  float d0 = lin(texture2D(tDepth, vUv).x);
  vec3 n0 = texture2D(tNormal, vUv).xyz * 2. - 1.;
  float e = 0.;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.785398;
    vec2 o = vec2(cos(a), sin(a)) * px;
    float d = lin(texture2D(tDepth, vUv + o).x);
    // the near side of a depth jump gets the line (so lines have one even width)
    e = max(e, smoothstep(0.018, 0.05, (d - d0) / d0) * step(d0, cfar * 0.98));
    if (useNormal > 0.5) {
      vec3 n = texture2D(tNormal, vUv + o).xyz * 2. - 1.;
      e = max(e, smoothstep(0.35, 0.6, 1. - dot(n, n0)) * step(d0, cfar * 0.98) * step(abs(d - d0) / d0, 0.25) * 0.9);
    }
  }
  col.rgb = mix(col.rgb, ink, e * inkK);
  gl_FragColor = col;
  #include <colorspace_fragment>
}`;

export class ComicRenderer {
  constructor(renderer, scene, camera, quality) {
    this.r = renderer; this.scene = scene; this.cam = camera; this.setQuality(quality);
    this.normalMat = new THREE.MeshNormalMaterial();
    this.post = new THREE.ShaderMaterial({
      vertexShader: POST_VS, fragmentShader: POST_FS, depthTest: false, depthWrite: false,
      uniforms: { tColor: { value: null }, tNormal: { value: null }, tDepth: { value: null }, px: { value: new THREE.Vector2() }, cnear: { value: 1 }, cfar: { value: 100 }, ink: { value: new THREE.Color('#1b2233') }, useNormal: { value: 1 }, inkK: { value: 0.92 } }
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post); this.quad.frustumCulled = false;
    this.postScene = new THREE.Scene(); this.postScene.add(this.quad);
    this.postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  setQuality(q) {
    this.q = q;
    this.r.shadowMap.enabled = q === 'high';
    this.r.setPixelRatio(pixelRatio(q));
    this.resize();
  }
  resize() {
    const w = Math.max(1, Math.floor(window.innerWidth * this.r.getPixelRatio())), h = Math.max(1, Math.floor(window.innerHeight * this.r.getPixelRatio()));
    this.r.setSize(window.innerWidth, window.innerHeight, false);
    this.cam.aspect = window.innerWidth / window.innerHeight; this.cam.updateProjectionMatrix();
    if (this.q === 'ultra') { this.dispose(); return; }
    if (this.color && this.color.width === w && this.color.height === h) return;
    this.dispose();
    this.color = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace });
    this.normal = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.normal.depthTexture = new THREE.DepthTexture(w, h); this.normal.depthTexture.type = THREE.UnsignedIntType;
    this.w = w; this.h = h;
  }
  dispose() { if (this.color) { this.color.dispose(); this.normal.depthTexture.dispose(); this.normal.dispose(); this.color = this.normal = null; } }
  render() {
    const r = this.r, cam = this.cam, s = this.scene;
    cam.layers.set(0); cam.layers.enable(LAYER_FX);
    if (this.q === 'ultra' || !this.color) { r.setRenderTarget(null); r.render(s, cam); return; }
    r.setRenderTarget(this.color); r.render(s, cam);
    // second pass: normals + depth of solid things only
    const bg = s.background, fog = s.fog, sh = r.shadowMap.autoUpdate;
    s.background = null; s.fog = null; s.overrideMaterial = this.normalMat; r.shadowMap.autoUpdate = false;
    cam.layers.set(0);
    const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha();
    r.setClearColor(0x8080ff, 1);
    r.setRenderTarget(this.normal); r.render(s, cam);
    r.setClearColor(cc, ca);
    s.background = bg; s.fog = fog; s.overrideMaterial = null; r.shadowMap.autoUpdate = sh;
    cam.layers.enable(LAYER_FX);
    const u = this.post.uniforms, pr = r.getPixelRatio();
    u.tColor.value = this.color.texture; u.tNormal.value = this.normal.texture; u.tDepth.value = this.normal.depthTexture;
    const thick = Math.max(1, Math.round(1.25 * pr));
    u.px.value.set(thick / this.w, thick / this.h); u.cnear.value = cam.near; u.cfar.value = cam.far;
    u.useNormal.value = this.q === 'high' ? 1 : 0;
    r.setRenderTarget(null); r.render(this.postScene, this.postCam);
  }
}

// mark an object (and its children) as an effect: drawn, but never outlined or casting shadows
export function fxLayer(o) { o.traverse(c => { c.layers.set(LAYER_FX); c.castShadow = false; }); return o; }
