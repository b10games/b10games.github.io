// Renderer, light, sky, glow and quality levels.
import * as THREE from 'three';
import { MOODS } from './palette.js';
import { facetUniforms, facetOptions, makeEnv } from './facet.js';

// res = most pixels per css pixel, msaa samples, shadow map size and radius, glow steps, ao = shade in corners at screen level
export const QUALITY = [
  { name: 'Low', res: .8, msaa: 0, shadow: 1024, reach: 34, bloom: 0, cheap: true, ao: 0 },
  { name: 'Medium', res: 1, msaa: 2, shadow: 2048, reach: 42, bloom: 4, cheap: false, ao: 0 },
  { name: 'High', res: 1.5, msaa: 4, shadow: 3072, reach: 50, bloom: 5, cheap: false, ao: 0 },
  { name: 'Ultra', res: 2, msaa: 4, shadow: 4096, reach: 60, bloom: 6, cheap: false, ao: 1 },
];
const QUAD = new THREE.BufferGeometry(); QUAD.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const VS = 'varying vec2 v; void main() { v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });

export class Engine {
  constructor(canvas, { quality = 2 } = {}) {
    this.canvas = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.toneMapping = THREE.NoToneMapping; this.r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(58, 1, .1, 1600); this.scene.add(this.camera);
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; this.sun.shadow.bias = -.0005; this.sun.shadow.normalBias = .035; this.scene.add(this.sun, this.sun.target);
    this.scene.fog = new THREE.Fog('#cfe6f2', 70, 520); this.focus = new THREE.Vector3(); this.sunDir = new THREE.Vector3(0, 1, 0);
    this.scale = 1; this.saturation = 1.06; this.vignette = .22; this.fade = 0; this.fadeCol = new THREE.Color('#1d1b2e'); this.tint = new THREE.Color('#ffffff'); this.tintPow = 0;
    this.#sky(); this.#post(); this.setQuality(quality); this.mood('dawn'); this.resize(); addEventListener('resize', () => this.resize());
  }
  #sky() {
    this.skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, disc: { value: 1 } };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 top, mid, low, sun, sunCol; uniform float disc;
        void main() { vec3 n = normalize(d); float h = n.y; vec3 c = h > .0 ? mix(low, mid, smoothstep(0., .32, h)) : low; c = mix(c, top, smoothstep(.22, .95, h));
        float s = max(0., dot(n, sun)); c += sunCol * (pow(s, 6.) * .10 + pow(s, 60.) * .22) * disc; gl_FragColor = vec4(c, 1.); }` });
    const g = new THREE.IcosahedronGeometry(1, 5); this.sky = new THREE.Mesh(g, m); this.sky.frustumCulled = false; this.sky.renderOrder = -1000; this.scene.add(this.sky);
  }
  #post() {
    this.cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(QUAD, null); this.quad.frustumCulled = false; this.post = new THREE.Scene(); this.post.add(this.quad);
    this.bright = pass(`varying vec2 v; uniform sampler2D t; uniform vec2 px; void main() { vec3 c = vec3(0.); float w = 0.;
      for (int i = 0; i < 4; i++) { vec2 o = vec2(i % 2 == 0 ? -1. : 1., i < 2 ? -1. : 1.); vec3 s = min(texture2D(t, v + o * px).rgb, vec3(24.)); float l = max(s.r, max(s.g, s.b)); float k = max(0., l - .92) / max(l, 1e-4); float q = 1. / (1. + l); c += s * k * q; w += q; }
      gl_FragColor = vec4(c / w, 1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.down = pass(`varying vec2 v; uniform sampler2D t; uniform vec2 px; void main() { vec3 c = texture2D(t, v).rgb * 4.; c += texture2D(t, v + px * vec2(-1., -1.)).rgb + texture2D(t, v + px * vec2(1., -1.)).rgb + texture2D(t, v + px * vec2(-1., 1.)).rgb + texture2D(t, v + px).rgb; gl_FragColor = vec4(c / 8., 1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.up = pass(`varying vec2 v; uniform sampler2D t, b; uniform vec2 px; uniform float k; void main() { vec3 c = vec3(0.); c += texture2D(t, v + px * vec2(-1., 0.)).rgb * 2. + texture2D(t, v + px * vec2(1., 0.)).rgb * 2. + texture2D(t, v + px * vec2(0., 1.)).rgb * 2. + texture2D(t, v + px * vec2(0., -1.)).rgb * 2.;
      c += texture2D(t, v + px * vec2(-.7, -.7)).rgb + texture2D(t, v + px * vec2(.7, -.7)).rgb + texture2D(t, v + px * vec2(-.7, .7)).rgb + texture2D(t, v + px * vec2(.7, .7)).rgb; gl_FragColor = vec4(texture2D(b, v).rgb + c / 12. * k, 1.); }`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, k: { value: .9 } });
    this.final = pass(`varying vec2 v; uniform sampler2D t, bloom, aoT; uniform float exposure, glow, sat, vig, fade, tintPow, useAo; uniform vec3 fadeCol, tint;
      vec3 neutral(vec3 c) { float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < .76) return c; float d = .24, n = 1. - d * d / (p + d - .76); c *= n / p; float g = 1. - 1. / (.15 * (p - n) + 1.); return mix(c, vec3(n), g); }
      vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(.41666)) - .055, step(.0031308, c)); }
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() { vec3 c = texture2D(t, v).rgb; if (useAo > .5) c *= texture2D(aoT, v).r; c += texture2D(bloom, v).rgb * glow; c *= exposure; float l = dot(c, vec3(.2126, .7152, .0722)); c = max(vec3(0.), mix(vec3(l), c, sat));
        vec2 q = v - .5; float e = dot(q, q); c *= 1. - vig * smoothstep(.18, .72, e * 1.6); c = mix(c, c * tint + tint * .04, tintPow); c = srgb(neutral(c)); c = mix(c, fadeCol, fade); gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., 1.); }`,
      { t: { value: null }, bloom: { value: null }, aoT: { value: null }, useAo: { value: 0 }, exposure: { value: 1 }, glow: { value: .75 }, sat: { value: 1 }, vig: { value: 0 }, fade: { value: 0 }, fadeCol: { value: this.fadeCol }, tint: { value: this.tint }, tintPow: { value: 0 } });
  }
  setQuality(q) {
    this.q = Math.max(0, Math.min(3, q)); const Q = this.Q = QUALITY[this.q]; facetOptions.cheap = Q.cheap;
    this.sun.shadow.mapSize.set(Q.shadow, Q.shadow); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    const c = this.sun.shadow.camera; c.left = c.bottom = -Q.reach; c.right = c.top = Q.reach; c.near = 1; c.far = 260; c.updateProjectionMatrix(); this.resize();
  }
  resize(w = innerWidth, h = innerHeight) {
    this.w = w; this.h = h; const pr = Math.min(devicePixelRatio || 1, this.Q.res) * this.scale; this.r.setPixelRatio(1); const W = this.W = Math.max(2, Math.round(w * pr)), H = this.H = Math.max(2, Math.round(h * pr));
    this.r.setSize(W, H, false); this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px'; this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: this.Q.msaa, depthBuffer: true });
    this.mips?.forEach(m => m.dispose()); this.mips = []; let a = W, b = H; for (let i = 0; i < Math.max(1, this.Q.bloom); i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false }), new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false })); }
    this.#clearBloom = true;
  }
  #clearBloom = true;
  /** light and air: mood('dawn') or a blend mood('dawn', 'gorge', .4) */
  mood(a, b = a, k = 0) {
    const A = MOODS[a], B = MOODS[b] || A, C = (o, n) => o.set(A[n]).lerp(tmp.set(B[n]), k), N = n => A[n] + (B[n] - A[n]) * k, tmp = new THREE.Color(), key = `${a}|${b}|${Math.round(k * 5)}`;
    C(this.skyU.top.value, 'top'); C(this.skyU.mid.value, 'mid'); C(this.skyU.low.value, 'low'); C(this.skyU.sunCol.value, 'sunCol'); C(this.sun.color, 'sunCol'); this.sun.intensity = N('sunPow'); C(this.scene.fog.color, 'fog'); this.scene.fog.near = N('fogNear'); this.scene.fog.far = N('fogFar');
    this.sunDir.set(...A.sun).lerp(new THREE.Vector3(...B.sun), k).normalize(); this.skyU.sun.value.copy(this.sunDir); C(facetUniforms.kbRim.value, 'rim'); facetUniforms.kbRimPow.value = N('rimPow'); for (const [u, n] of [[facetUniforms.kbSky.value, 'mid'], [facetUniforms.kbGnd.value, 'ground']]) { C(u, n); const l = u.r * .3 + u.g * .55 + u.b * .15; u.lerp(tmp.setRGB(l * 1.02, l * .96, l * 1.12), .5).multiplyScalar(.89 * N('amb')); } this.exposure = N('exposure'); this.scene.environmentIntensity = N('amb');
    if (key !== this.envKey) { this.envKey = key; const mix = {}; for (const n in A) mix[n] = Array.isArray(A[n]) ? this.sunDir.toArray() : typeof A[n] === 'string' ? '#' + C(new THREE.Color(), n).getHexString() : N(n); const old = this.env; this.env = makeEnv(this.r, mix); this.scene.environment = this.env.texture; old?.dispose(); }
  }
  #draw(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.post, this.cam2); }
  render(dt = 0) {
    const r = this.r, S = this.sun, f = this.focus, t = this.Q.reach * 2 / this.Q.shadow; facetUniforms.kbTime.value += dt; r.info.reset();
    // the shadow box follows the focus in whole shadow pixels, so that edges do not swim
    const x = new THREE.Vector3(0, 1, 0).cross(this.sunDir).normalize(), y = this.sunDir.clone().cross(x), a = Math.round(f.dot(x) / t) * t, b = Math.round(f.dot(y) / t) * t, c = f.dot(this.sunDir);
    S.target.position.set(0, 0, 0).addScaledVector(x, a).addScaledVector(y, b).addScaledVector(this.sunDir, c); S.position.copy(S.target.position).addScaledVector(this.sunDir, 130);
    this.sky.position.copy(this.camera.position); r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.camera);
    const F = this.final.uniforms, n = this.Q.bloom, M = this.mips;
    if (n) {
      this.bright.uniforms.t.value = this.rt.texture; this.bright.uniforms.px.value.set(.5 / this.W, .5 / this.H); this.#draw(this.bright, M[0]);
      for (let i = 1; i < n; i++) { const s = M[(i - 1) * 2]; this.down.uniforms.t.value = s.texture; this.down.uniforms.px.value.set(.5 / s.width, .5 / s.height); this.#draw(this.down, M[i * 2]); }
      let last = M[(n - 1) * 2]; for (let i = n - 2; i >= 0; i--) { const U = this.up.uniforms; U.t.value = last.texture; U.b.value = M[i * 2].texture; U.px.value.set(1 / last.width, 1 / last.height); this.#draw(this.up, M[i * 2 + 1]); last = M[i * 2 + 1]; }
      F.bloom.value = last.texture; F.glow.value = .55;
    } else { if (this.#clearBloom) { r.setRenderTarget(M[0]); r.setClearColor(0, 1); r.clear(); this.#clearBloom = false; } F.bloom.value = M[0].texture; F.glow.value = 0; }
    F.t.value = this.rt.texture; F.exposure.value = this.exposure; F.sat.value = this.saturation; F.vig.value = this.vignette; F.fade.value = this.fade; F.tintPow.value = this.tintPow; this.#draw(this.final, null);
  }
}
