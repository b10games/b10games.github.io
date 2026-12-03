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
// Three graphics modes. Every mode keeps all gameplay, characters and animations; only looks change.
//  high  = NORMAL: soft detailed shadows, outlines from depth + normals, every particle, all grass, far view
//  low   = FAST: simpler smaller shadows, outlines from depth, fewer particles, less grass, a bit shorter view
//  ultra = ULTRA FAST (old iPads, tablets, phones): no shadow maps (beans keep their round shadow),
//          a lighter outline pass at fewer pixels, few particles, little grass, short view, lighter bean models
// On touch screens (iPads, phones) a few things are lighter so Normal can still run at 60 FPS: at most 1.5x the
// pixels, 6 outline taps instead of 8, and the sun's shadow map is redrawn every second frame.
// Every mode also has dynamic resolution: when frames get slow it draws fewer pixels (down to prMin) and
// sharpens again when there is room.
export const TOUCH = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
export const GFX = {
  high:  { name: 'Normal', pr: 2, prTouch: 1.5, prMin: 1, tapsTouch: 6, shadowEvery: 2, shadows: true, shadowSize: 2048, soft: true, normals: true, taps: 8, particles: 1, grass: 1, flowers: 1, draw: 160, detail: 80, lantern: true, beanDetail: 2, fog: 1 },
  low:   { name: 'Fast', pr: 1.25, prMin: 0.85, tapsTouch: 6, shadowEvery: 2, shadows: true, shadowSize: 1024, soft: false, normals: false, taps: 8, particles: 0.6, grass: 0.5, flowers: 0.7, draw: 125, detail: 55, lantern: true, beanDetail: 2, fog: 0.85 },
  ultra: { name: 'Ultra Fast', pr: 0.9, prMin: 0.7, shadows: false, shadowSize: 512, soft: false, normals: false, taps: 4, particles: 0.35, grass: 0.18, flowers: 0.4, draw: 90, detail: 36, lantern: false, beanDetail: 1, fog: 0.62 }
};
export const LAYER_MASK = 4;   // rarity outlines: crops drawn flat in their rarity colour into a small mask
export const LAYER_FX = 1;     // particles, sprites, water, grass: drawn after solid things, never outlined
export function createRenderer(canvas, quality) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NoToneMapping;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.shadowMap.enabled = GFX[quality].shadows;
  r.setPixelRatio(pixelRatio(quality));
  r.setSize(window.innerWidth, window.innerHeight, false);
  return r;
}
export function pixelRatio(q) { const d = window.devicePixelRatio || 1, c = GFX[q]; return Math.min(d, TOUCH && c.prTouch ? c.prTouch : c.pr); }

const POST_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const POST_FS = `
uniform sampler2D tColor; uniform sampler2D tNormal; uniform sampler2D tDepth;
uniform vec2 px; uniform float cnear; uniform float cfar; uniform vec3 ink; uniform float useNormal; uniform float inkK; uniform int taps;
uniform sampler2D tMask; uniform float useMask; uniform vec2 mpx;
varying vec2 vUv;
float lin(float d){ float z = d * 2. - 1.; return 2. * cnear * cfar / (cfar + cnear - z * (cfar - cnear)); }
void main(){
  vec4 col = texture2D(tColor, vUv);
  float d0 = lin(texture2D(tDepth, vUv).x);
  vec3 n0 = texture2D(tNormal, vUv).xyz * 2. - 1.;
  float e = 0., step_ = 6.283185 / float(taps);
  for (int i = 0; i < 8; i++) {
    if (i >= taps) break;
    float a = float(i) * step_ + 0.3926;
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
  // rarity outline: a coloured ring just outside crops in the mask (Rare = blue, Legendary = gold...)
  if (useMask > 0.5) {
    vec4 m0 = texture2D(tMask, vUv);
    if (m0.a < 0.5) {
      vec4 best = vec4(0.); vec2 bo = vec2(0.);
      for (int i = 0; i < 8; i++) {
        float a = float(i) * 0.785398;
        vec2 o1 = vec2(cos(a), sin(a)) * mpx, o2 = vec2(cos(a + 0.39), sin(a + 0.39)) * mpx * 0.55;
        vec4 m = texture2D(tMask, vUv + o1); if (m.a > best.a) { best = m; bo = o1; }
        m = texture2D(tMask, vUv + o2); if (m.a > best.a) { best = m; bo = o2; }
      }
      // ...but never on something in front of the crop (the bean walking past)
      float dc = lin(texture2D(tDepth, vUv + bo).x);
      col.rgb = mix(col.rgb, best.rgb / max(best.a, 0.001), smoothstep(0.25, 0.6, best.a) * step(dc * 0.97, d0));
    }
  }
  gl_FragColor = col;
  #include <colorspace_fragment>
}`;

export class ComicRenderer {
  constructor(renderer, scene, camera, quality) {
    this.r = renderer; this.scene = scene; this.cam = camera;
    this.normalMat = new THREE.MeshNormalMaterial();
    this.post = new THREE.ShaderMaterial({
      vertexShader: POST_VS, fragmentShader: POST_FS, depthTest: false, depthWrite: false,
      uniforms: { tMask: { value: null }, useMask: { value: 0 }, mpx: { value: new THREE.Vector2() }, tColor: { value: null }, tNormal: { value: null }, tDepth: { value: null }, px: { value: new THREE.Vector2() }, cnear: { value: 1 }, cfar: { value: 100 }, ink: { value: new THREE.Color('#1b2233') }, useNormal: { value: 1 }, inkK: { value: 0.92 }, taps: { value: 8 } }
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post); this.quad.frustumCulled = false;
    this.postScene = new THREE.Scene(); this.postScene.add(this.quad);
    this.postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.setQuality(quality);
  }
  setQuality(q) {
    this.q = q; this.cfg = GFX[q];
    this.prMax = pixelRatio(q); this.prMin = Math.min(this.prMax, this.cfg.prMin || this.prMax);
    this.taps = TOUCH && this.cfg.tapsTouch ? this.cfg.tapsTouch : this.cfg.taps;
    this.shadowEvery = TOUCH ? (this.cfg.shadowEvery || 1) : 1; this.fN = 0;
    this.ad = null;
    this.r.setPixelRatio(this.prMax);
    this.resize(true);
  }
  // dynamic resolution: call every frame with the real time; slow frames -> fewer pixels, steady fast frames -> sharper
  adapt(now) {
    const A = this.ad || (this.ad = { t0: now, last: now, n: 0, slow: 0, good: 0, ceil: Infinity, ceilT: 0 });
    if (now - A.last > 1500) { A.t0 = now; A.n = 0; }   // the tab was hidden or the game paused: start over
    A.last = now; A.n++;
    const span = now - A.t0; if (span < 1000) return;
    const fps = A.n * 1000 / span; A.t0 = now; A.n = 0; this.fps = fps;
    A.ceilT = Math.max(0, A.ceilT - 1);
    const cur = this.r.getPixelRatio();
    if (fps < 52) { A.good = 0; if (++A.slow >= 2 && cur > this.prMin + 0.01) { A.slow = 0; A.ceil = cur; A.ceilT = 40; this.setPR(Math.max(this.prMin, cur - 0.15)); } }
    else if (fps > 57) { A.slow = 0; if (++A.good >= 5 && cur < this.prMax - 0.01 && (cur + 0.1 < A.ceil - 0.01 || A.ceilT <= 0)) { A.good = 0; this.setPR(Math.min(this.prMax, cur + 0.1)); } }
    else { A.slow = 0; A.good = 0; }
  }
  setPR(pr) { this.r.setPixelRatio(Math.round(pr * 100) / 100); this.resize(); }
  resize(force) {
    const pr = this.r.getPixelRatio(), w = Math.max(1, Math.floor(window.innerWidth * pr)), h = Math.max(1, Math.floor(window.innerHeight * pr));
    this.r.setSize(window.innerWidth, window.innerHeight, false);
    this.cam.aspect = window.innerWidth / window.innerHeight; this.cam.updateProjectionMatrix();
    const wantNormal = this.cfg.normals;
    if (!force && this.color && this.color.width === w && this.color.height === h && !!this.normal === wantNormal) return;
    this.dispose();
    // the colour target keeps sRGB bytes (cheap on every device) and its depth for the outline pass
    this.color = new THREE.WebGLRenderTarget(w, h, { colorSpace: THREE.SRGBColorSpace });
    this.color.depthTexture = new THREE.DepthTexture(w, h); this.color.depthTexture.type = THREE.UnsignedIntType;
    if (wantNormal) this.normal = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    // the rarity mask shares the scene's depth, so crops hidden behind something leave no outline
    this.mask = new THREE.WebGLRenderTarget(w, h); this.mask.depthTexture = this.color.depthTexture;
    this.w = w; this.h = h;
  }
  dispose() {
    if (this.color) { this.color.depthTexture.dispose(); this.color.dispose(); this.color = null; }
    if (this.normal) { this.normal.dispose(); this.normal = null; }
    if (this.mask) { this.mask.dispose(); this.mask = null; }
  }
  render() {
    const r = this.r, cam = this.cam, s = this.scene;
    // 0) touch screens: the sun's shadow map is redrawn every second frame (its matrix only changes when it is drawn,
    //    so still shadows stay exactly in place; moving ones are at most one frame behind)
    if (this.shadowEvery > 1) r.shadowMap.autoUpdate = (this.fN = (this.fN + 1) % this.shadowEvery) === 0 || r.shadowMap.needsUpdate;
    else r.shadowMap.autoUpdate = true;
    // 1) solid things: colour + depth
    cam.layers.set(0);
    r.setRenderTarget(this.color); r.render(s, cam);
    // 2) effects on top (they test depth but never write it, so they get no outlines)
    // (a colour background makes three.js clear the screen, so it is taken away for this pass)
    const ac = r.autoClear, su = r.shadowMap.autoUpdate, bg0 = s.background;
    r.autoClear = false; r.shadowMap.autoUpdate = false; cam.layers.set(LAYER_FX); s.background = null;
    r.render(s, cam);
    s.background = bg0; cam.layers.set(0);
    // 3) NORMAL mode: a normals pass too, for the inner ink lines
    if (this.normal) {
      const bg = s.background, fog = s.fog;
      s.background = null; s.fog = null; s.overrideMaterial = this.normalMat;
      const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha();
      r.setClearColor(0x8080ff, 1); r.autoClear = true;
      r.setRenderTarget(this.normal); r.render(s, cam);
      r.setClearColor(cc, ca);
      s.background = bg; s.fog = fog; s.overrideMaterial = null;
    }
    // 3b) crops with a rarity, flat in their colour, into the mask (tested against the scene depth)
    if (this.useMask) {
      const bg = s.background, fog = s.fog, cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha();
      s.background = null; s.fog = null; cam.layers.set(LAYER_MASK);
      r.setClearColor(0x000000, 0); r.autoClear = false; r.setRenderTarget(this.mask); r.clear(true, false, false); r.render(s, cam);
      r.setClearColor(cc, ca); s.background = bg; s.fog = fog; cam.layers.set(0);
    }
    r.autoClear = ac; r.shadowMap.autoUpdate = su;
    cam.layers.enable(LAYER_FX);
    // 4) ink
    const u = this.post.uniforms, pr = r.getPixelRatio();
    u.tColor.value = this.color.texture; u.tDepth.value = this.color.depthTexture; u.tNormal.value = this.normal ? this.normal.texture : this.color.texture;
    const thick = Math.max(1, Math.round(1.25 * pr));
    u.px.value.set(thick / this.w, thick / this.h); u.cnear.value = cam.near; u.cfar.value = cam.far;
    u.useNormal.value = this.normal ? 1 : 0; u.taps.value = this.taps;
    u.useMask.value = this.useMask ? 1 : 0; u.tMask.value = this.mask.texture; const mk = Math.max(2, 2.6 * pr); u.mpx.value.set(mk / this.w, mk / this.h);
    r.setRenderTarget(null); r.render(this.postScene, this.postCam);
  }
}

// mark an object (and its children) as an effect: drawn, but never outlined or casting shadows
export function fxLayer(o) { o.traverse(c => { c.layers.set(LAYER_FX); c.castShadow = false; if (c.material) for (const m of [].concat(c.material)) m.depthWrite = false; }); return o; }
