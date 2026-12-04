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
// high  = HIGH / NORMAL: soft shadows, bloom with two blur levels, every particle, 6 lights, all decorations
// fast  = FAST: smaller hard shadows, one bloom level, fewer particles and lights, fewer decorations
// ultra = ULTRA FAST: no shadow maps (round blob shadows instead), no bloom, few particles, 2 lights, fewer
//         pixels, simpler models. On touch screens (iPads) a few things are lighter so High still runs smoothly.
// Every mode also has dynamic resolution: when frames get slow it draws fewer pixels and sharpens again later.
export const TOUCH = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
export const GFX = {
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
export function pixelRatio(q) { const d = window.devicePixelRatio || 1, c = GFX[q]; return Math.min(d, TOUCH && c.prTouch ? c.prTouch : c.pr); }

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
const COMP = `uniform sampler2D tColor; uniform sampler2D tDepth; uniform sampler2D tBloomA; uniform sampler2D tBloomB;
uniform vec2 px; uniform float cnear; uniform float cfar; uniform vec3 ink; uniform float inkK; uniform int taps;
uniform float bloomK; uniform float useA; uniform float useB;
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
      vign: { value: 0.32 }, flashCol: { value: new THREE.Color(1, 1, 1) }, flash: { value: 0 }, impact: { value: 0 }, sat: { value: 1 }, aberr: { value: 0 }, dark: { value: 0 }, tintCol: { value: new THREE.Color(1, 1, 1) }, tintK: { value: 0 }
    });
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
    if (this.w === w && this.h === h && this.bq === this.cfg.bloom) return;
    this.dispose();
    this.w = w; this.h = h; this.bq = this.cfg.bloom;
    this.color = new THREE.WebGLRenderTarget(w, h, { colorSpace: THREE.SRGBColorSpace });
    this.color.depthTexture = new THREE.DepthTexture(w, h); this.color.depthTexture.type = THREE.UnsignedIntType;
    const o = { depthBuffer: false, type: THREE.HalfFloatType };
    if (this.cfg.bloom > 0) {
      const w2 = Math.max(1, w >> 2), h2 = Math.max(1, h >> 2);
      this.b1 = new THREE.WebGLRenderTarget(w2, h2, o); this.b2 = new THREE.WebGLRenderTarget(w2, h2, o);
      if (this.cfg.bloom > 1) { const w3 = Math.max(1, w >> 3), h3 = Math.max(1, h >> 3); this.b3 = new THREE.WebGLRenderTarget(w3, h3, o); this.b4 = new THREE.WebGLRenderTarget(w3, h3, o); }
    }
  }
  dispose() {
    if (this.color) { this.color.depthTexture.dispose(); this.color.dispose(); this.color = null; }
    for (const k of ['b1', 'b2', 'b3', 'b4']) if (this[k]) { this[k].dispose(); this[k] = null; }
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
    }
    // 4) ink + bloom + screen effects, onto the screen
    u.tColor.value = this.color.texture; u.tDepth.value = this.color.depthTexture;
    u.tBloomA.value = this.b1 ? this.b1.texture : this.color.texture; u.tBloomB.value = this.b4 ? this.b4.texture : this.color.texture;
    u.useA.value = this.cfg.bloom > 0 ? 1 : 0; u.useB.value = this.cfg.bloom > 1 ? 1 : 0; u.bloomK.value = this.cfg.bloomK;
    const thick = Math.max(1, Math.round(1.25 * pr));
    u.px.value.set(thick / w, thick / h); u.cnear.value = cam.near; u.cfar.value = cam.far; u.taps.value = this.taps;
    u.flash.value = F.flash; u.flashCol.value.copy(F.flashCol); u.impact.value = F.impact; u.sat.value = F.sat; u.vign.value = F.vign; u.aberr.value = F.aberr; u.dark.value = F.dark; u.tintCol.value.copy(F.tint); u.tintK.value = F.tintK;
    this.quad.material = this.comp;
    r.setRenderTarget(null);
    if (rect) {
      const H = window.innerHeight;
      r.setViewport(rect.x, H - rect.y - rect.h, rect.w, rect.h); r.setScissor(rect.x, H - rect.y - rect.h, rect.w, rect.h); r.setScissorTest(true);
      r.render(this.qs, this.qc);
      r.setScissorTest(false); r.setViewport(0, 0, window.innerWidth, window.innerHeight);
    } else r.render(this.qs, this.qc);
  }
}
