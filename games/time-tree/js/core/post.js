// The finishing pass: the scene is drawn in high dynamic range (colours brighter than white are kept), then
// glow spreads from the bright parts (sun, magic, crystals) through a chain of ever smaller blurred copies,
// light shafts stream from the sun through leaves and clouds, and a filmic curve with gentle grading
// (warm light, cool shadows, rich but not garish colour) makes the final picture. Screen effects for big
// moments (white flash, colour fades, vignette, slow-motion tint) live here too.
import { THREE, QUALITY, pixelRatio } from './engine.js';

const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
// bright parts only (a soft knee above the threshold)
const PREFILTER = `uniform sampler2D tSrc; uniform vec2 px; uniform float thr; varying vec2 vUv;
void main(){
  vec3 c = texture2D(tSrc, vUv + vec2(-px.x, -px.y)).rgb + texture2D(tSrc, vUv + vec2(px.x, -px.y)).rgb + texture2D(tSrc, vUv + vec2(-px.x, px.y)).rgb + texture2D(tSrc, vUv + vec2(px.x, px.y)).rgb;
  c *= 0.25;
  float m = max(c.r, max(c.g, c.b));
  if (!(m >= 0. && m < 1e5)) { gl_FragColor = vec4(0., 0., 0., 1.); return; }     // (a broken pixel must not light up everything round it)
  float k = clamp(m - thr + 0.5, 0., 1.); k = k * k * 0.5;
  float w = max(k, m - thr) / max(m, 1e-4);
  gl_FragColor = vec4(min(c * w, vec3(60.)), 1.);
}`;
// 13-tap downsample (smooth, no flicker)
const DOWN = `uniform sampler2D tSrc; uniform vec2 px; varying vec2 vUv;
void main(){
  vec3 a = texture2D(tSrc, vUv + px * vec2(-2., 2.)).rgb, b = texture2D(tSrc, vUv + px * vec2(0., 2.)).rgb, c = texture2D(tSrc, vUv + px * vec2(2., 2.)).rgb;
  vec3 d = texture2D(tSrc, vUv + px * vec2(-2., 0.)).rgb, e = texture2D(tSrc, vUv).rgb, f = texture2D(tSrc, vUv + px * vec2(2., 0.)).rgb;
  vec3 g = texture2D(tSrc, vUv + px * vec2(-2., -2.)).rgb, h = texture2D(tSrc, vUv + px * vec2(0., -2.)).rgb, i = texture2D(tSrc, vUv + px * vec2(2., -2.)).rgb;
  vec3 j = texture2D(tSrc, vUv + px * vec2(-1., 1.)).rgb, k = texture2D(tSrc, vUv + px * vec2(1., 1.)).rgb, l = texture2D(tSrc, vUv + px * vec2(-1., -1.)).rgb, m = texture2D(tSrc, vUv + px * vec2(1., -1.)).rgb;
  vec3 o = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  gl_FragColor = vec4(o, 1.);
}`;
// tent upsample added onto the next bigger level
const UP = `uniform sampler2D tSrc; uniform sampler2D tBase; uniform vec2 px; uniform float k; varying vec2 vUv;
void main(){
  vec3 s = texture2D(tSrc, vUv + px * vec2(-1., -1.)).rgb + texture2D(tSrc, vUv + px * vec2(1., -1.)).rgb + texture2D(tSrc, vUv + px * vec2(-1., 1.)).rgb + texture2D(tSrc, vUv + px * vec2(1., 1.)).rgb;
  s += (texture2D(tSrc, vUv + px * vec2(0., -1.)).rgb + texture2D(tSrc, vUv + px * vec2(0., 1.)).rgb + texture2D(tSrc, vUv + px * vec2(-1., 0.)).rgb + texture2D(tSrc, vUv + px * vec2(1., 0.)).rgb) * 2.;
  s += texture2D(tSrc, vUv).rgb * 4.;
  gl_FragColor = vec4(texture2D(tBase, vUv).rgb + s / 16. * k, 1.);
}`;
// light shafts: the bright sky around the sun smeared towards the sun's place on screen
const RAYS = `uniform sampler2D tSrc; uniform vec2 sun; uniform float k; varying vec2 vUv;
void main(){
  vec2 d = (sun - vUv) / 40.; vec2 uv = vUv; vec3 s = vec3(0.); float w = 1.;
  for (int i = 0; i < 40; i++) { s += texture2D(tSrc, uv).rgb * w; w *= 0.955; uv += d; }
  gl_FragColor = vec4(s * k / 40., 1.);
}`;
const COMP = `uniform sampler2D tColor; uniform sampler2D tBloom; uniform sampler2D tRays; uniform vec2 px;
uniform float bloomK; uniform float useBloom; uniform float useRays; uniform float exposure; uniform float sat; uniform float vign;
uniform vec3 flashCol; uniform float flash; uniform float fade; uniform vec3 fadeCol; uniform vec3 tintCol; uniform float tintK; uniform float aberr; uniform float fxaa; uniform float wob; uniform float wt; uniform vec3 lift; uniform vec3 gain;
varying vec2 vUv;
vec3 aces(vec3 x){ const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14; return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0., 1.); }
float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 fetch(vec2 uv){
  if (aberr > 0.0001) { vec2 d = (uv - .5) * aberr; return vec3(texture2D(tColor, uv + d).r, texture2D(tColor, uv).g, texture2D(tColor, uv - d).b); }
  return texture2D(tColor, uv).rgb;
}
void main(){
  vec2 uv = vUv;
  if (wob > 0.) uv += wob * vec2(sin(uv.y * 13. + wt * 1.6) + 0.5 * sin(uv.y * 31. - wt * 1.1), cos(uv.x * 11. + wt * 1.3)) * 0.0016;   // (under water nothing keeps quite still)
  vec3 col = fetch(uv);
  if (fxaa > 0.5) {   // a cheap edge smoothing for the settings without multisampling
    vec3 n = fetch(uv + vec2(0., px.y)), s = fetch(uv - vec2(0., px.y)), e = fetch(uv + vec2(px.x, 0.)), w = fetch(uv - vec2(px.x, 0.));
    float ln = lum(n), ls = lum(s), le = lum(e), lw = lum(w), lc = lum(col);
    float range = max(max(ln, ls), max(max(le, lw), lc)) - min(min(ln, ls), min(min(le, lw), lc));
    if (range > 0.08 * max(lc, 0.2)) col = mix(col, (n + s + e + w) * 0.25, 0.5);
  }
  if (useBloom > 0.5) col += texture2D(tBloom, uv).rgb * bloomK;
  if (useRays > 0.5) col += texture2D(tRays, uv).rgb;
  col *= exposure;
  col = aces(col);
  col = pow(col, vec3(1. / 2.2));            // to display space for grading
  col = col * gain + lift * (1. - col);
  float l = lum(col);
  col = mix(vec3(l), col, sat);
  col = mix(col, col * tintCol, tintK);
  float v = smoothstep(0.95, 0.35, length((uv - 0.5) * vec2(1.2, 1.)));
  col *= mix(1. - vign, 1., v);
  col = mix(col, flashCol, clamp(flash, 0., 1.));
  col = mix(col, fadeCol, clamp(fade, 0., 1.));
  gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
}`;

export class Post {
  constructor(renderer, quality) {
    this.r = renderer;
    this.fx = { flash: 0, flashCol: new THREE.Color(1, 1, 1), fade: 0, fadeCol: new THREE.Color(0, 0, 0), sat: 1.08, vign: 0.28, tint: new THREE.Color(1, 1, 1), tintK: 0, aberr: 0, exposure: 1.0, sunUV: null, raysK: 0, wob: 0 };
    const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    this.pre = mk(PREFILTER, { tSrc: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: 1.0 } });
    this.down = mk(DOWN, { tSrc: { value: null }, px: { value: new THREE.Vector2() } });
    this.up = mk(UP, { tSrc: { value: null }, tBase: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } });
    this.rays = mk(RAYS, { tSrc: { value: null }, sun: { value: new THREE.Vector2() }, k: { value: 0 } });
    this.comp = mk(COMP, {
      tColor: { value: null }, tBloom: { value: null }, tRays: { value: null }, px: { value: new THREE.Vector2() },
      bloomK: { value: 0.6 }, useBloom: { value: 0 }, useRays: { value: 0 }, exposure: { value: 1 }, sat: { value: 1.08 }, vign: { value: 0.28 },
      flashCol: { value: new THREE.Color(1, 1, 1) }, flash: { value: 0 }, fade: { value: 0 }, fadeCol: { value: new THREE.Color(0, 0, 0) },
      tintCol: { value: new THREE.Color(1, 1, 1) }, tintK: { value: 0 }, aberr: { value: 0 }, fxaa: { value: 0 }, wob: { value: 0 }, wt: { value: 0 },
      lift: { value: new THREE.Vector3(0.012, 0.016, 0.035) }, gain: { value: new THREE.Vector3(1.03, 1.0, 0.97) }
    });
    this.comp.toneMapped = false;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.comp); this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad);
    this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.setQuality(quality);
  }
  setQuality(q) {
    this.q = q; this.cfg = QUALITY[q];
    this.prMax = pixelRatio(q); this.prMin = Math.max(0.5, this.prMax * 0.6);
    this.r.setPixelRatio(this.prMax); this.ad = null;
    this.w = 0;
  }
  // dynamic resolution: slow frames -> fewer pixels, steady fast frames -> sharper again
  adapt(now) {
    const A = this.ad || (this.ad = { t0: now, last: now, n: 0, slow: 0, good: 0 });
    if (now - A.last > 1500) { A.t0 = now; A.n = 0; }
    A.last = now; A.n++;
    const span = now - A.t0; if (span < 1000) return;
    const fps = A.n * 1000 / span; A.t0 = now; A.n = 0; this.fps = fps;
    const cur = this.r.getPixelRatio();
    if (fps < 45) { A.good = 0; if (++A.slow >= 2 && cur > this.prMin + 0.01) { A.slow = 0; this.r.setPixelRatio(Math.round(Math.max(this.prMin, cur - 0.12) * 100) / 100); } }
    else if (fps > 57) { A.slow = 0; if (++A.good >= 6 && cur < this.prMax - 0.01) { A.good = 0; this.r.setPixelRatio(Math.round(Math.min(this.prMax, cur + 0.08) * 100) / 100); } }
    else { A.slow = 0; A.good = 0; }
  }
  alloc(w, h) {
    const key = w + 'x' + h + ':' + this.q;
    if (this.key === key) return;
    this.dispose(); this.key = key; this.w = w; this.h = h;
    this.scene = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.cfg.msaa || 0 });
    this.mips = [];
    if (this.cfg.bloom > 0) {
      const n = 3 + this.cfg.bloom;   // 4..6 levels: 1/2 .. 1/64
      let mw = w, mh = h;
      for (let i = 0; i < n; i++) { mw = Math.max(1, mw >> 1); mh = Math.max(1, mh >> 1); this.mips.push([new THREE.WebGLRenderTarget(mw, mh, { type: THREE.HalfFloatType, depthBuffer: false }), new THREE.WebGLRenderTarget(mw, mh, { type: THREE.HalfFloatType, depthBuffer: false })]); }
    }
    if (this.cfg.rays) this.rayRT = new THREE.WebGLRenderTarget(Math.max(1, w >> 2), Math.max(1, h >> 2), { type: THREE.HalfFloatType, depthBuffer: false });
  }
  dispose() {
    if (this.scene) this.scene.dispose();
    for (const [a, b] of this.mips || []) { a.dispose(); b.dispose(); }
    if (this.rayRT) this.rayRT.dispose();
    this.scene = null; this.mips = []; this.rayRT = null; this.key = null;
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.qs, this.qc); }
  render(scene, cam) {
    const r = this.r, pr = r.getPixelRatio(), cw = window.innerWidth, ch = window.innerHeight;
    if (!cw || !ch) return;
    const w = Math.max(2, Math.floor(cw * pr)), h = Math.max(2, Math.floor(ch * pr));
    this.alloc(w, h);
    if (cam.aspect !== cw / ch) { cam.aspect = cw / ch; cam.updateProjectionMatrix(); }
    r.setRenderTarget(this.scene); r.render(scene, cam);
    const F = this.fx, u = this.comp.uniforms;
    // glow: bright parts at half size, then down the chain and back up
    if (this.mips.length) {
      const m = this.mips;
      this.pre.uniforms.tSrc.value = this.scene.texture; this.pre.uniforms.px.value.set(0.5 / m[0][0].width, 0.5 / m[0][0].height);
      this.pass(this.pre, m[0][0]);
      for (let i = 1; i < m.length; i++) { this.down.uniforms.tSrc.value = m[i - 1][0].texture; this.down.uniforms.px.value.set(1 / m[i - 1][0].width, 1 / m[i - 1][0].height); this.pass(this.down, m[i][0]); }
      // up: each level = its own bright copy + the blurred smaller level
      let src = m[m.length - 1][0];
      for (let i = m.length - 2; i >= 0; i--) {
        this.up.uniforms.tSrc.value = src.texture; this.up.uniforms.tBase.value = m[i][0].texture; this.up.uniforms.px.value.set(1 / src.width, 1 / src.height); this.up.uniforms.k.value = 1;
        this.pass(this.up, m[i][1]); src = m[i][1];
      }
      u.tBloom.value = src.texture; u.useBloom.value = 1;
    } else u.useBloom.value = 0;
    // light shafts from the sun when it is on screen (or just off it)
    if (this.rayRT && this.mips.length && F.sunUV && F.raysK > 0.01) {
      this.rays.uniforms.tSrc.value = this.mips[0][0].texture; this.rays.uniforms.sun.value.copy(F.sunUV); this.rays.uniforms.k.value = F.raysK;
      this.pass(this.rays, this.rayRT); u.tRays.value = this.rayRT.texture; u.useRays.value = 1;
    } else u.useRays.value = 0;
    u.tColor.value = this.scene.texture; u.px.value.set(1 / w, 1 / h);
    u.bloomK.value = 0.55 + 0.1 * this.cfg.bloom; u.exposure.value = F.exposure; u.sat.value = F.sat; u.vign.value = F.vign;
    u.flash.value = F.flash; u.flashCol.value.copy(F.flashCol); u.fade.value = F.fade; u.fadeCol.value.copy(F.fadeCol);
    u.tintCol.value.copy(F.tint); u.tintK.value = F.tintK; u.aberr.value = F.aberr; u.fxaa.value = this.cfg.fxaa ? 1 : 0; u.wob.value = F.wob || 0; if (F.wob) u.wt.value = performance.now() / 1000 % 1000;
    this.quad.material = this.comp;
    r.setRenderTarget(null); r.render(this.qs, this.qc);
  }
}
