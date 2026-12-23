// Nimbus, the last of the cloud dragons: a long pearly body that bends like a wave, wings like a sunrise, a mane, a
// beard and socks of real cloud, and a face that shows what the heart is up to.
// The body is one smooth skin swept along a spine of joints that is worked out anew every frame, so neck and tail can
// curl round the nest as easily as they stream out behind in the wind. The wings are bones and thin skin that fold up
// like an umbrella. All colours come from a coat (COATS), so Nimbus can change them.
// The game steers the body through `a` (listed in the constructor); the body works out the rest.
import { THREE, worldMat, glowMat, tubeGeo, blobGeo, merge, clamp, lerp, damp, smooth, TAU } from '../core/engine.js';
import { rng } from '../core/noise.js';

const V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI;
const _v = new V(), _w = new V(), _x = new V(), _d = new V(), _n = new V(), _p = new V(), _r = new V(), _m = new THREE.Matrix4(), _q = new Q(), _q2 = new Q(), _e = new THREE.Euler(), _s = new V(), DOWN = new V(0, -1, 0), X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);

// ---------- coats: Nimbus's own, and the ones that can be won ----------
export const COATS = {
  dawn: { name: 'Dawn', sub: 'The colours Nimbus hatched in', back: '#5db4f2', side: '#e6f1ff', belly: '#ffe6cf', mark: '#9d8cf5', w0: '#ffb7cf', w1: '#66c4ff', w2: '#a58bff', mane: '#ffffff', shade: '#a9c4f2', horn: '#ffd88a', glow: '#8ff0ff' },
  dusk: { name: 'Dusk', sub: 'The sky just after the sun has gone', back: '#7a4fc8', side: '#f0c4e4', belly: '#ffe0c4', mark: '#ff7fb0', w0: '#ff9a6a', w1: '#c04fd0', w2: '#4a3fb8', mane: '#ffe9f4', shade: '#c79be6', horn: '#ffe7b0', glow: '#ffb0e0' },
  storm: { name: 'Storm', sub: 'A thunderhead with the sun behind it', back: '#26386f', side: '#8fa6d6', belly: '#dfe8ff', mark: '#ffd34f', w0: '#5a7fd0', w1: '#22306a', w2: '#ffd34f', mane: '#c9d6f2', shade: '#5d6fa8', horn: '#fff2c0', glow: '#ffe27a' },
  aurora: { name: 'Aurora', sub: 'The green lights over the end of the world', back: '#16958c', side: '#c4f5e4', belly: '#f4ffe0', mark: '#7dff9a', w0: '#9effc0', w1: '#1fb0b8', w2: '#8a6bff', mane: '#eafff6', shade: '#8fd8d0', horn: '#d9fff0', glow: '#8dffb4' },
  sunrise: { name: 'First Morning', sub: 'Seven sunrises in one dragon', back: '#ff8a58', side: '#fff0da', belly: '#fff7e8', mark: '#ff5f8c', w0: '#ffd24a', w1: '#ff7a70', w2: '#c46cff', mane: '#fffaf2', shade: '#f2ba9a', horn: '#fff0b4', glow: '#ffd27a' },
  silver: { name: 'Old Silver', sub: 'The colours Nimbus will have in a thousand years', back: '#86aecb', side: '#f4f6f6', belly: '#fff2da', mark: '#e6bf62', w0: '#ffe2c0', w1: '#a2c6e2', w2: '#c8b6ee', mane: '#ffffff', shade: '#b4c0d8', horn: '#ffe7ae', glow: '#ffe6a0' },
  // a dragon that has turned to stone (world/dragonhill.js)
  stone: { baby: true, name: 'Stone', back: '#80877c', side: '#9b9d95', belly: '#86837a', mark: '#64844f', w0: '#8d908a', w1: '#7b817b', w2: '#868a86', mane: '#a2a59d', shade: '#666c67', horn: '#989889', glow: '#4a5048' },
  // the two hatchlings' own colours (baby: not for Nimbus), and Old Nimbus's grandchildren's
  drizzle: { baby: true, name: 'Drizzle', back: '#6f8ff0', side: '#eef2ff', belly: '#fff0e0', mark: '#8ff0ff', w0: '#c4e2ff', w1: '#7aa0ff', w2: '#b48cff', mane: '#ffffff', shade: '#a9b6ea', horn: '#ffe2a2', glow: '#a8d8ff' },
  thunder: { baby: true, name: 'Thunder', back: '#ffb44a', side: '#fff6e4', belly: '#fffaf0', mark: '#ff7a5a', w0: '#fff0b0', w1: '#ffb060', w2: '#ff8a9a', mane: '#fffdf6', shade: '#ecc79a', horn: '#fff0c0', glow: '#ffe08a' },
  cirra: { baby: true, name: 'Cirra', back: '#ff9ac4', side: '#fff0f6', belly: '#ffeed6', mark: '#ffcf78', w0: '#ffdca6', w1: '#ff9ed2', w2: '#c79cff', mane: '#fffafc', shade: '#f0b6d4', horn: '#ffe2a2', glow: '#ffc4e8' },
  tuft: { baby: true, name: 'Tuft', back: '#54ccb0', side: '#ecfff6', belly: '#fff4d2', mark: '#ffe27a', w0: '#dcffc4', w1: '#6adfce', w2: '#7db4ff', mane: '#ffffff', shade: '#a6dbd0', horn: '#ffe9aa', glow: '#a8ffda' }
};

// ---------- the skin: colours by zone (belly .. back), a mark, a tone, and little scales ----------
const PELT_V = `attribute vec4 zone; attribute vec2 suv; uniform vec3 uBk; uniform vec3 uSd; uniform vec3 uBl; uniform vec3 uMk; varying vec3 vPelt; varying vec4 vZn; varying vec2 vSuv;\n`;
const PELT_F = `uniform vec3 uGl; uniform float uShine; varying vec3 vPelt; varying vec4 vZn; varying vec2 vSuv;
float nm_scale(vec2 p){ float r = floor(p.x); vec2 q = vec2(fract(p.x), fract(p.y + mod(r, 2.) * .5) - .5); float a = length(vec2(q.x, q.y * 1.1)), b = length(vec2(q.x - 1., abs(q.y) - .5) * vec2(1., 1.1)); return smoothstep(.42, .62, min(a, b)); }\n`;
function pelt(o, u) {
  const m = worldMat(o), base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + '|pelt';
  m.onBeforeCompile = (sh) => {
    base(sh); for (const k of ['uBk', 'uSd', 'uBl', 'uMk', 'uGl', 'uShine']) sh.uniforms[k] = u[k];
    sh.vertexShader = PELT_V + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vPelt = mix(mix(uBl, uSd, smoothstep(0.04, 0.42, zone.x)), uBk, smoothstep(0.5, 1., zone.x)); vZn = zone; vSuv = suv;`);
    sh.fragmentShader = PELT_F + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float sc = nm_scale(vSuv), near = 1. - smoothstep(12., 34., length(vWP - cameraPosition));
        diffuseColor.rgb = mix(vPelt, uMk0, vZn.y) * vZn.z * (1. - sc * 0.2 * vZn.w * near); }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float fr = 1. - abs(dot(normal, normalize(vViewPosition))); vec3 ir = .5 + .5 * cos(6.2831 * (fr * 1.15 + vSuv.x * .02 + vec3(0., .33, .67)));
        totalEmissiveRadiance += ir * pow(fr, 1.6) * 0.17 + uGl * vZn.y * (uShine * 1.5 + uNight * 0.55) + diffuseColor.rgb * (0.05 + uNight * 0.1); }`).replace(/uMk0/g, 'uMk');
    sh.fragmentShader = 'uniform vec3 uMk;\n' + sh.fragmentShader;
  };
  return m;
}
// a geometry with its zones: pick(point, normal) -> [zone 0 belly .. 1 back, mark, tone, scales]
function dress(g, pick, k = 7) {
  if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, n = g.attributes.normal, N = p.count, z = new Float32Array(N * 4), s = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { _p.fromBufferAttribute(p, i); _n.fromBufferAttribute(n, i); const c = pick(_p, _n); z.set(c, i * 4); s[i * 2] = (_p.y + _p.z * 0.6) * k; s[i * 2 + 1] = Math.atan2(_p.x, _p.z) * 2.2; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', p); r.setAttribute('normal', n); r.setAttribute('zone', new THREE.BufferAttribute(z, 4)); r.setAttribute('suv', new THREE.BufferAttribute(s, 2)); return r;
}
function join(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count; const r = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'zone', 'suv']) { const sz = list[0].attributes[k].itemSize, a = new Float32Array(n * sz); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } r.setAttribute(k, new THREE.BufferAttribute(a, sz)); }
  return r;
}
// cloud: white on top, the coat's shade below, soft at the rim
function cloudMat(u) {
  const m = worldMat({ wrap: 0.75, rim: 0.7 }), base = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'nim|cloud';
  m.onBeforeCompile = (sh) => {
    base(sh); for (const k of ['uMn', 'uSh', 'uGl', 'uShine']) sh.uniforms[k] = u[k];
    sh.vertexShader = 'varying float vUpN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 wn = normal;
      #ifdef USE_INSTANCING
        wn = mat3(instanceMatrix) * wn;
      #endif
        vUpN = normalize(mat3(modelMatrix) * wn).y; }`);
    sh.fragmentShader = 'uniform vec3 uMn; uniform vec3 uSh; uniform vec3 uGl; uniform float uShine; varying float vUpN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb = mix(uSh, uMn, smoothstep(-0.75, 0.45, vUpN));`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * (0.1 + uNight * 0.12) + uGl * uShine * 0.18;`);
  };
  return m;
}
// one lock of cloud: a round head and smaller and smaller puffs trailing off behind it (-Z)
function lockGeo(seed = 1, trail = 1) {
  const L = [[0, 0, 0, 1, 2], [0.58, 0.22, -0.12, 0.66, 1], [-0.56, 0.26, -0.2, 0.64, 1], [0.05, 0.5, -0.42, 0.68, 2], [0.32, 0.12, -0.92 * trail, 0.62, 1], [-0.3, 0.3, -1.0 * trail, 0.58, 1], [0.04, 0.34, -1.5 * trail, 0.46, 1], [-0.05, 0.5, -1.95 * trail, 0.28, 1]];
  const g = merge(L.map(([x, y, z, r, d], i) => blobGeo(r, seed * 7 + i, d, 0.24, 0.94, 1.5).translate(x, y, z)));
  return g;
}
// the thin skin of the wings: sunrise at the arm, sky at the edge, fine veins, and freckles that shine at night
function wingMat(u) {
  const m = worldMat({ wrap: 0.7, rim: 0.4, double: true }), base = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'nim|wing';
  m.onBeforeCompile = (sh) => {
    base(sh); for (const k of ['uW0', 'uW1', 'uW2', 'uGl', 'uShine']) sh.uniforms[k] = u[k];
    sh.vertexShader = 'attribute vec3 wuv; varying vec3 vWuv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWuv = wuv;');
    sh.fragmentShader = 'uniform vec3 uW0; uniform vec3 uW1; uniform vec3 uW2; uniform vec3 uGl; uniform float uShine; varying vec3 vWuv;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float nwU = vWuv.x, nwV = vWuv.y, nwE = 1. - abs(nwV * 2. - 1.);
      vec3 nwC = mix(uW0, uW1, smoothstep(0.08, 0.66, nwU + (tt_noise(vWuv.xy * vec2(5., 4.) + vWuv.z * 7.) - .5) * .22)); nwC = mix(nwC, uW2, smoothstep(0.72, 1., nwU) * .8);
      float nwVein = (1. - smoothstep(.0, .05, abs(fract(nwV * 3. + nwU * .7) - .5))) * smoothstep(.0, .3, nwU) * (1. - nwU) * .5;
      vec2 nwG = vec2(nwU * 16., nwV * 8. + vWuv.z * 3.7), nwI = floor(nwG); float nwH = tt_hash(nwI + vWuv.z * 17.); vec2 nwO = vec2(tt_hash(nwI + 3.1), tt_hash(nwI + 9.7)) * .6 + .2;
      float nwStar = step(.66, nwH) * (1. - smoothstep(.05, .2, length(fract(nwG) - nwO))) * smoothstep(.35, .7, nwU);
      diffuseColor.rgb = nwC * (1. - nwVein * .35) + nwStar * .5;`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 sd = normalize((viewMatrix * vec4(uSunDir, 0.)).xyz); float th = max(0., -dot(normal, sd) * sign(dot(normal, normalize(vViewPosition))));
        totalEmissiveRadiance += diffuseColor.rgb * (0.1 + th * 0.55 * (1. - uNight) + uNight * 0.1) + uGl * nwStar * (0.25 + uNight * 1.6 + uShine * 2.4 * (.6 + .4 * sin(uTime * 3. + nwH * 40.))) + uGl * smoothstep(.93, 1., nwU) * (uShine * .8 + uNight * .25); }`);
  };
  return m;
}

// ---------- the spine: [length to the next joint, half width, half height, how far the middle hangs below the joint] ----------
const TAIL = 10, NECK = 6;
//            tail tip .................................. tail root, hips, middle, chest, neck root, neck ................ skull
const LEN = [0.5, 0.52, 0.54, 0.55, 0.56, 0.56, 0.56, 0.55, 0.52, 0.5, 0.95, 0.95, 0.72, 0.5, 0.46, 0.44, 0.42, 0.4, 0.36];
const RX = [0.05, 0.075, 0.1, 0.13, 0.165, 0.205, 0.25, 0.31, 0.39, 0.5, 0.74, 0.72, 0.82, 0.62, 0.47, 0.39, 0.345, 0.32, 0.31, 0.3];
const RY = [0.05, 0.08, 0.11, 0.145, 0.185, 0.23, 0.285, 0.35, 0.44, 0.57, 0.8, 0.78, 0.94, 0.7, 0.53, 0.44, 0.39, 0.36, 0.345, 0.32];
const NJ = RX.length, MID = TAIL + 1, HIP = TAIL, CHEST = MID + 1, ROOT = MID + 2, HEAD = NJ - 1;   // joints
const SUB = 3, NR = (NJ - 1) * SUB + 1, NS = 18;                                                    // rings, sides
export const STAND = 2.42;                                                                          // the middle of the back stands this high

// ---------- wings ----------
const WU = 1.5, WF = 2.05, FL = [3.35, 3.2, 2.75, 2.2], FS = [-0.05, -0.5, -0.98, -1.5], FF = [-1.66, -1.7, -1.74, -1.79], NU = 8, NV = 6;
function turn(a, b, th) { const c = Math.cos(th), s = Math.sin(th), ax = a.x, ay = a.y, az = a.z; a.set(ax * c + b.x * s, ay * c + b.y * s, az * c + b.z * s); b.set(b.x * c - ax * s, b.y * c - ay * s, b.z * c - az * s); }

function eyeTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#eef6ff'; g.fillRect(0, 0, 256, 128);
  const G = g.createRadialGradient(64, 64, 4, 64, 64, 45); G.addColorStop(0, '#fff0a8'); G.addColorStop(0.42, '#ffcf4a'); G.addColorStop(0.62, '#2fd0c8'); G.addColorStop(0.86, '#1479b8'); G.addColorStop(1, '#0b2a5c');
  g.fillStyle = G; g.beginPath(); g.arc(64, 64, 45, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; g.beginPath(); g.moveTo(64 + Math.cos(a) * 20, 64 + Math.sin(a) * 20); g.lineTo(64 + Math.cos(a) * 41, 64 + Math.sin(a) * 41); g.stroke(); }
  g.fillStyle = '#081024'; g.beginPath(); g.ellipse(64, 64, 16, 25, 0, 0, TAU); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export class DragonModel {
  // baby: a hatchling (bigger head and eyes, stubby wings, fewer clouds)
  constructor({ baby = false, old = false, coat = 'dawn', seed = 5 } = {}) {
    this.baby = baby; const R = rng(seed), root = this.root = new THREE.Group();
    const u = this.u = { uShine: { value: 0 } }; for (const k of ['uBk', 'uSd', 'uBl', 'uMk', 'uGl', 'uW0', 'uW1', 'uW2', 'uMn', 'uSh']) u[k] = { value: new THREE.Color() };
    const M = this.mats = { skin: pelt({ wrap: 0.55, rim: coat === 'stone' ? 0.16 : 0.8 }, u), cloud: cloudMat(u), wing: wingMat(u), horn: worldMat({ color: '#ffd88a', wrap: 0.5, rim: 1.2, emissive: '#ffb040', ei: 0.12 }), claw: worldMat({ color: '#fff0c8', wrap: 0.5, rim: 1 }),
      eye: worldMat({ map: eyeTex(), wrap: 0.9, rim: 0.3 }), dark: worldMat({ color: '#2a2036', wrap: 0.6 }), mouth: worldMat({ color: '#e0607a', wrap: 0.8, double: true }), spark: glowMat('#ffffff', { k: 1.5 }), mark: glowMat('#8ff0ff', { k: 1.2 }) };
    const mesh = (g, m, par = root, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; par.add(o); return o; };
    this.J = []; for (let i = 0; i < NJ; i++) this.J.push({ p: new V(), q: new Q() });
    this.hs = baby ? 1.75 : 1.2; this.len = LEN.map((l, i) => l * (!baby ? 1 : i >= ROOT ? 0.52 : i < TAIL ? 0.66 : 0.9));                                      // how big the head is
    this.ws = baby ? 0.62 : 1;                                        // and the wings

    // ---------- the skin along the spine ----------
    {
      const g = this.skin = new THREE.BufferGeometry(), W = NS + 1, N = NR * W, idx = [], zone = new Float32Array(N * 4), suv = new Float32Array(N * 2); this.ps = new Float32Array(N * 3); this.ns = new Float32Array(N * 3);
      let len = 0; for (let i = 0; i < NR; i++) {
        const t = i / SUB, b = Math.min(NJ - 2, Math.floor(t)), f = t - b, back = t / (NJ - 1); len += (LEN[b] || 0.3) / SUB;
        for (let j = 0; j < W; j++) {
          const a = j / NS * TAU, up = Math.sin(a), side = Math.abs(Math.cos(a)), k = i * W + j;
          // (the back's colour runs down the sides in soft waves, a paler belly, violet marks down the flanks and rings on the tail)
          const wave = Math.sin(t * 1.9 + Math.cos(a) * 1.4) * 0.07, z = smooth(-0.62, 0.86, up + wave), rings = t < TAIL ? smooth(0.62, 0.9, Math.sin(t * PI * 1.0 + 0.6)) * smooth(-0.35, 0.3, up) * 0.85 : 0;
          const flank = t > TAIL - 1 && t < ROOT + 3 ? smooth(0.7, 0.95, Math.sin(t * 5.2 + up * 2.1)) * smooth(0.5, 0.8, side) * smooth(-0.2, 0.1, up) * 0.8 : 0;
          zone.set([z, Math.max(rings, flank), 0.94 + 0.1 * z, smooth(-0.5, -0.1, up)], k * 4); suv[k * 2] = len * 4.2; suv[k * 2 + 1] = j / NS * Math.max(4, Math.round(lerp(RX[b], RX[b + 1], f) * 26));
        }
      }
      for (let i = 0; i < NR - 1; i++) for (let j = 0; j < NS; j++) { const a = i * W + j; idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
      g.setAttribute('position', new THREE.BufferAttribute(this.ps, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.ns, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('zone', new THREE.BufferAttribute(zone, 4)); g.setAttribute('suv', new THREE.BufferAttribute(suv, 2)); g.setIndex(idx);
      this.body = mesh(g, M.skin); this.body.frustumCulled = false;
    }

    // ---------- clouds: the mane, a ruff over the chest, a line down the back, the tail's end, socks and cuffs ----------
    // [joint it sits at, way round the body (PI/2 = the back), how far out, size, how much it streams in the wind]
    {
      const L = this.puffs = [], add = (t, f, out, r, st = 1) => L.push({ t, f, out, r, st, ph: R() * TAU, sq: 0.85 + R() * 0.25 });
      const n = baby ? 0.6 : 1;
      // (down the neck: a crest in the middle and two rows beside it, biggest at the withers)
      for (let i = 0; i < 11; i++) { const u = i / 10, t = HEAD - 0.15 - i * 0.5, big = 0.55 + 0.45 * Math.sin((u * 0.85 + 0.12) * PI); for (const o of [0, -0.7, 0.7, -1.25, 1.25]) { if ((i % 2 === 1) === (Math.abs(o) === 0.7)) continue; if (Math.abs(o) > 1 && (i < 1 || i > 8)) continue; add(t + (R() - 0.5) * 0.24, PI / 2 + o * (0.9 + R() * 0.25), 0.7, (o ? 0.2 : 0.235) * (0.75 + big * 0.65) * (0.85 + R() * 0.35)); } }
      // (a ruff round the chest)
      for (let i = 0; i < 11; i++) { const a = -PI / 2 + (i - 5) * 0.4; add(ROOT - 0.2 + Math.abs(i - 5) * 0.09 + (i % 2) * 0.22, a, 0.76, (0.33 - Math.abs(i - 5) * 0.018) * (0.85 + R() * 0.3), 0.4); }
      for (let i = 0; i < 7; i++) { const a = -PI / 2 + (i - 3) * 0.5; add(ROOT + 0.85 + (i % 2) * 0.15, a, 0.78, (0.26 - Math.abs(i - 3) * 0.02) * (0.85 + R() * 0.3), 0.4); }
      // (small ones down the back, a gap where a friend can sit, and a long plume at the end of the tail)
      for (let i = 0; i < 18; i++) { const t = CHEST - 0.55 - i * 0.58; if (t < 1.4) break; if (t > MID - 0.4) continue; add(t, PI / 2 + (i % 2 ? 0.16 : -0.16), 0.9, lerp(0.1, 0.2, clamp(t / HIP, 0, 1)) * (0.8 + R() * 0.4), 1.1); }
      for (let i = 0; i < 20; i++) { const k = i / 19, a = i * 2.4, w = Math.sin(Math.min(1, k * 1.25 + 0.12) * PI * 0.8); add(1.7 - k * 4.1, a, 0.7 + w * 2.2, 0.09 + w * 0.2 * (1 - k * 0.45) * (0.8 + R() * 0.4), 1.5); }
      const G = lockGeo(3, 1); this.cloud = new THREE.InstancedMesh(G, M.cloud, L.length); this.cloud.castShadow = true; this.cloud.frustumCulled = false; root.add(this.cloud); this.puffK = n;
    }

    // ---------- the head ----------
    const head = this.head = new THREE.Group(); root.add(head); const H = this.headIn = new THREE.Group(); H.scale.setScalar(this.hs); head.add(H);
    {
      const back = (p, n, o = 0) => smooth(-0.35, 0.5, n.y + o), S = [];
      const sk = new THREE.SphereGeometry(0.46, 28, 22); sk.scale(1.0, 0.92, 1.08); sk.translate(0, 0.12, 0.24); sk.computeVertexNormals();
      S.push(dress(sk, (p, n) => [smooth(-0.1, 0.32, p.y), 0, 1, 0.8]));
      // the muzzle: soft and round, a little wider at the lips
      const mz = tubeGeo([[0, 0.07, 0.34, 0.39], [0, 0.04, 0.56, 0.36], [0, 0.01, 0.76, 0.315], [0, 0.0, 0.93, 0.29], [0, -0.005, 1.05, 0.24], [0, -0.01, 1.115, 0.15], [0, -0.01, 1.13, 0.01]], 20);
      { const p = mz.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), c = -0.005; p.setY(i, c + (y - c) * (y > c ? 0.84 : 0.42)); p.setX(i, p.getX(i) * 1.02); } mz.computeVertexNormals(); }
      S.push(dress(mz, (p, n) => [smooth(-0.02, 0.2, p.y - (p.z - 0.5) * 0.02) * smooth(1.2, 0.55, p.z) * 0.92 + 0.06, 0, 1, 0.5 * smooth(1.0, 0.55, p.z)]));
      // brows and a soft bump over the nose
      for (const s of [1, -1]) S.push(dress(tubeGeo([[s * 0.15, 0.42, 0.62, 0.02], [s * 0.27, 0.485, 0.54, 0.055], [s * 0.4, 0.44, 0.38, 0.06], [s * 0.46, 0.32, 0.2, 0.03]], 8), () => [0.98, 0, 0.98, 0]));
      const nb = new THREE.SphereGeometry(0.1, 12, 9); nb.scale(1.5, 0.75, 1); nb.translate(0, 0.185, 0.93); S.push(dress(nb, () => [0.6, 0, 1, 0]));
      mesh(join(S), M.skin, H);
      const no = []; for (const s of [1, -1]) { const g = new THREE.SphereGeometry(0.036, 8, 6); g.scale(0.8, 0.8, 1.3); g.rotateX(-0.6); g.translate(s * 0.095, 0.225, 0.985); no.push(g); } mesh(merge(no), M.dark, H, false);
      // the jaw
      const jaw = this.jaw = new THREE.Group(); jaw.position.set(0, -0.08, 0.32); H.add(jaw);
      const jg = tubeGeo([[0, 0, 0, 0.34], [0, -0.01, 0.24, 0.325], [0, -0.005, 0.44, 0.275], [0, 0, 0.6, 0.23], [0, 0.005, 0.71, 0.14], [0, 0.005, 0.74, 0.01]], 18); { const p = jg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y > 0 ? y * 0.1 + 0.02 : y * 0.46); } jg.computeVertexNormals(); }
      jg.scale(0.95, 1, 0.97); mesh(dress(jg, () => [0.05, 0, 0.97, 0]), M.skin, jaw);
      const tg = new THREE.SphereGeometry(0.15, 14, 8); tg.scale(0.95, 0.22, 1.7); tg.translate(0, 0.045, 0.38); mesh(tg, M.mouth, jaw, false);
      const roof = new THREE.SphereGeometry(0.2, 14, 8); roof.scale(1.05, 0.16, 1.8); roof.translate(0, -0.06, 0.68); mesh(roof, M.mouth, H, false);
      const fg = []; for (const s of [1, -1]) { const g = new THREE.ConeGeometry(0.03, 0.11, 7); g.rotateX(PI); g.translate(s * 0.17, -0.14, 0.93); fg.push(g); } mesh(merge(fg), M.claw, H, false);
      // horns: two that sweep back in a long curve, two small ones under them
      const hn = (pts) => { const g = tubeGeo(pts, 9); return g; }, hg = [];
      const k = baby ? 0.42 : 1; for (const s of [1, -1]) { hg.push(hn([[s * 0.19, 0.38, 0.14, 0.09], [s * 0.25, 0.38 + 0.2 * k, 0.14 - 0.14 * k, 0.088], [s * (0.25 + 0.1 * k), 0.38 + 0.4 * k, 0.14 - 0.48 * k, 0.07], [s * (0.25 + 0.17 * k), 0.38 + 0.46 * k, 0.14 - 0.92 * k, 0.045], [s * (0.25 + 0.12 * k), 0.38 + 0.6 * k, 0.14 - 1.3 * k, 0.008]]));
        if (!baby) hg.push(hn([[s * 0.36, 0.2, -0.02, 0.055], [s * 0.5, 0.25, -0.22, 0.045], [s * 0.56, 0.22, -0.46, 0.006]]));
        if (!baby) for (let i = 0; i < 5; i++) { const t = 0.12 + i * 0.13, tr = new THREE.TorusGeometry(0.09 - i * 0.008, 0.016, 5, 14); tr.rotateX(0.75 + i * 0.22); tr.translate(s * (0.21 + t * 0.2), 0.46 + t * 0.62 - t * t * 0.32, 0.1 - t * 0.72); hg.push(tr); } }
      mesh(merge(hg.map(g => (g.deleteAttribute('uv'), g))), M.horn, H);
      // ears: thin leaves of wing skin that turn towards what Nimbus hears
      this.ears = [1, -1].map(s => {
        const g = new THREE.Group(); g.position.set(s * 0.37, 0.2, 0.02); H.add(g); const n = 7, pos = [], uv = [], ix = []; const E = baby ? 0.62 : 0.78;
        for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(Math.pow(t, 0.72) * PI) * 0.2 + 0.012; for (const q of [-1, 0, 1]) { pos.push(s * t * E, q * w + t * 0.16, -t * t * 0.2 - (q ? 0.05 : 0) * Math.sin(t * PI)); uv.push(0.05 + t * 0.6, 0.5 + q * 0.4, s); } }
        for (let i = 0; i < n; i++) for (const q of [0, 1]) { const a = i * 3 + q; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
        const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); e.setAttribute('wuv', new THREE.Float32BufferAttribute(uv, 3)); e.setIndex(ix); e.computeVertexNormals(); mesh(e, M.wing, g); return { g, s };
      });
      // eyes: big, round and bright, with lids above and below
      const lidG = (up) => dress(new THREE.SphereGeometry(up ? 0.1865 : 0.183, 22, 10, 0, TAU, 0, PI / 2).rotateX(up ? 0 : PI), () => [up ? 0.9 : 0.25, 0, 1, 0]);
      const er = baby ? 1.5 : 1.3; this.eyes = [1, -1].map(s => {
        const e = new THREE.Group(); e.position.set(s * 0.3, 0.27, 0.5); e.rotation.set(-0.05, s * 0.72, 0); e.scale.setScalar(er); H.add(e);
        const sock = mesh(new THREE.SphereGeometry(0.176, 18, 14).scale(1, 1, 0.8).translate(0, 0, -0.02), M.dark, e, false);
        const ball = mesh(new THREE.SphereGeometry(0.17, 24, 18), M.eye, e, false), g1 = mesh(new THREE.SphereGeometry(0.036, 8, 6), M.spark, e, false), g2 = mesh(new THREE.SphereGeometry(0.017, 6, 5), M.spark, e, false); g1.position.set(-s * 0.02 + 0.045, 0.07, 0.146); g2.position.set(-0.055, -0.045, 0.153);
        const top = new THREE.Group(), low = new THREE.Group(); e.add(top, low); mesh(lidG(true), M.skin, top, false); mesh(lidG(false), M.skin, low, false);
        // (a dark line along the edge of the upper lid: a soft curve when the eye is shut)
        mesh(tubeGeo(Array.from({ length: 15 }, (_, i) => { const a = PI * (0.05 + 0.9 * i / 14); return [Math.cos(a) * 0.187, 0, Math.sin(a) * 0.187, 0.002 + 0.0062 * Math.sin(a)]; }), 5), M.dark, top, false); return { e, ball, top, low, g1, g2, s, sock };
      });
      // the spiral on the brow (it lights up when Nimbus sings, and for good once Nimbus has a friend)
      { const pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30, a = t * TAU * 1.75, r = 0.015 + t * 0.105, x = Math.cos(a) * r, y = Math.sin(a) * r, zz = 0.52 + y * 0.32, sx = x, yy = 0.47 - y * 0.62; const d = _v.set(sx / 0.46, (yy - 0.1) / 0.423, (zz - 0.24) / 0.497).normalize(); pts.push([d.x * 0.466, 0.12 + d.y * 0.43, 0.24 + d.z * 0.504, 0.0145 * (1 - t * 0.4)]); } this.spiral = mesh(tubeGeo(pts, 5), M.mark, H, false); }
      // clouds on the head: a curl between the horns, cheeks, a beard
      const cl = [[0, 0.54, 0.16, 0.16, -0.5], [0.12, 0.53, -0.02, 0.17, -0.4], [-0.12, 0.52, -0.06, 0.17, -0.4], [0, 0.46, -0.24, 0.2, -0.3]]; for (const s of [1, -1]) cl.push([s * 0.4, -0.1, 0.06, 0.17, 0.35], [s * 0.36, -0.2, 0.2, 0.12, 0.6], [s * 0.42, 0.06, -0.14, 0.16, 0]); if (!baby) cl.push([0, -0.3, 0.56, 0.11, 1.1], [0.03, -0.42, 0.46, 0.085, 1.25]);
      if (old) this.beard(mesh, M, H);
      this.tuft = mesh(merge(cl.map(([x, y, z, r, tilt], i) => lockGeo(i + 4, 0.9).scale(r, r, r).rotateX(-tilt).translate(x, y, z))), M.cloud, H);
    }
    // whiskers: two long threads that float beside the muzzle
    this.whisk = baby ? [] : [1, -1].map(s => { const n = old ? 20 : 9, g = new THREE.BufferGeometry(), sg = 5, pos = new Float32Array((n + 1) * sg * 3), nor = new Float32Array((n + 1) * sg * 3), z = [], sv = [], ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j < sg; j++) { z.push(0.75, i / n > 0.7 ? 0.9 : 0, 1, 0); sv.push(0, 0); if (i < n) { const a = i * sg + j, b = i * sg + (j + 1) % sg; ix.push(a, b, a + sg, b, b + sg, a + sg); } }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('zone', new THREE.Float32BufferAttribute(z, 4)); g.setAttribute('suv', new THREE.Float32BufferAttribute(sv, 2)); g.setIndex(ix); const o = mesh(g, M.skin); o.frustumCulled = false; const P = []; for (let i = 0; i <= n; i++) P.push(new V()); return { mesh: o, s, g, pos, nor, n, sg, P, started: false }; });

    // ---------- the wings: ten bones a side, and one sheet of thin skin in five panels ----------
    {
      const bone = tubeGeo([[0, 0, -0.03, 0.75], [0, 0, 0.1, 1], [0, 0, 0.5, 0.82], [0, 0, 0.92, 0.72], [0, 0, 1.03, 0.4]], 8); this.nb = 10; this.bones = new THREE.InstancedMesh(dress(bone, (p, n) => [n.y > -0.3 ? 0.85 : 0.35, 0, 1, 0]), M.skin, this.nb * 2); this.bones.castShadow = true; this.bones.frustumCulled = false; root.add(this.bones);
      const panels = 5, W = NV + 1, per = (NU + 1) * W, N = per * panels, wuv = new Float32Array(N * 3), ix = [];
      for (let q = 0; q < panels; q++) for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const k = q * per + i * W + j; wuv.set(q === 4 ? [0.12, j / NV, 9] : [q === 3 ? 0.08 + i / NU * 0.86 : 0.1 + i / NU * 0.9, j / NV, q + 1], k * 3); if (i < NU && j < NV) ix.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); }
      this.wings = [1, -1].map((s, wi) => { const g = new THREE.BufferGeometry(), pos = new Float32Array(N * 3); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('wuv', new THREE.BufferAttribute(wuv, 3)); g.setIndex(ix); const m = mesh(g, M.wing); m.frustumCulled = false;
        const F = []; for (let i = 0; i < 4; i++) { F.push([]); for (let j = 0; j <= NU; j++) F[i].push(new V()); }
        const hook = mesh(tubeGeo([[0, 0, 0, 0.075], [0.02, 0.1, 0.12, 0.06], [0, 0.12, 0.28, 0.008]], 7), M.claw);
        return { s, wi, g, pos, m, per, F, S: new V(), E: new V(), K: new V(), B: new V(), o: new V(), f: new V(), n: new V(), d: new V(), hook, tip: new V(), prev: new V() }; });
      // (a cuff of cloud at each wrist and shoulder)
      this.cuffs = new THREE.InstancedMesh(blobGeo(1, 8, 2, 0.42, 0.95, 1.7), M.cloud, 4 + 4 * 5); this.cuffs.castShadow = true; this.cuffs.frustumCulled = false; root.add(this.cuffs);
    }

    // ---------- the legs: thick thighs, soft paws in socks of cloud ----------
    this.legs = [[1, 1], [-1, 1], [1, 0], [-1, 0]].map(([s, fr], i) => {
      const L1 = fr ? 1.08 : 1.02, L2 = fr ? 1.04 : 0.98, th = tubeGeo(fr ? [[0, 0.34, 0, 0.2], [0, 0.12, 0, 0.42], [0, -0.3, 0, 0.36], [0, -0.8, 0, 0.225], [0, -1.02, 0, 0.17]] : [[0, 0.38, 0, 0.24], [0, 0.12, 0, 0.56], [0, -0.3, 0, 0.47], [0, -0.78, 0, 0.26], [0, -1.02, 0, 0.18]], 14), sh = tubeGeo([[0, 0.08, 0, 0.17], [0, -0.18, 0, 0.225], [0, -0.62, 0, 0.17], [0, -1.0, 0, 0.16], [0, -1.05, 0, 0.1]], 12);
      const col = (p, n) => [smooth(-0.4, 0.9, n.x * s * 0.6 + n.y * 0.5 + 0.35), 0, 1, 0.8], thigh = mesh(dress(th, col), M.skin), shank = mesh(dress(sh, col), M.skin), foot = new THREE.Group(); root.add(foot); foot.scale.setScalar(1.22);
      const pg = new THREE.SphereGeometry(0.24, 16, 11); pg.scale(1.02, 0.62, 1.12); pg.translate(0, 0.13, 0.08); { const p = pg.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) p.setY(k, 0); pg.computeVertexNormals(); }
      const ps = [dress(pg, () => [0.35, 0, 1, 0])], cs = []; for (const a of [-0.55, 0, 0.55]) { const t = new THREE.SphereGeometry(0.115, 12, 9); t.scale(0.95, 0.82, 1.3); t.translate(Math.sin(a) * 0.3, 0.09, 0.1 + Math.cos(a) * 0.24); ps.push(dress(t, () => [0.3, 0, 1.02, 0])); const c = tubeGeo([[Math.sin(a) * 0.36, 0.1, 0.12 + Math.cos(a) * 0.34, 0.042], [Math.sin(a) * 0.42, 0.095, 0.14 + Math.cos(a) * 0.44, 0.032], [Math.sin(a) * 0.45, 0.03, 0.14 + Math.cos(a) * 0.53, 0.004]], 7); cs.push(c); }
      mesh(join(ps), M.skin, foot); mesh(merge(cs), M.claw, foot); return { s, fr, i, L1, L2, thigh, shank, foot, hip: new V(), at: new V(), fl: 0 };
    });

    // what the game steers. spread 0 folded .. 1 out; lift: the wing's angle; sweep: swept back; twist: front edge up;
    // curl: the tips up; flap: how hard, at `rate`; pitch + nose down, roll, height (added to standing height), lie: down
    // on the belly, curl round (coil: neck and tail wrap to one side), sit; air: feet off the ground, reach: feet forward
    // to land; speed: walking, m/s; neckS: the bend in the neck, neckP/Y, headP/Y/R; jaw; ears -1 back .. 1 up; lid: sleepy,
    // smile, brow; tailP/Y, tailC curl, wag; wind: how fast the air goes by; shine: marks aglow
    this.a = { spreadL: 0, spreadR: 0, liftL: 0.1, liftR: 0.1, sweepL: 0, sweepR: 0, twistL: 0, twistR: 0, curlL: 0, curlR: 0, flap: 0, rate: 4.2, pitch: 0, roll: 0, yaw: 0, h: 0, lie: 0, coil: 0, coilN: 1, side: 1, sit: 0, air: 0, reach: 0, speed: 0, turn: 0, bob: 1,
      neckS: 1, neckP: 0, neckY: 0, headP: 0, headY: 0, headR: 0, jaw: 0, ears: 0.2, lid: 0, smile: 0, brow: 0, gx: 0, gy: 0, tailP: 0, tailY: 0, tailC: 0, wag: 0.25, wind: 0, shine: 0, puff: 1 };
    this.t = R() * 10; this.ph = 0; this.step = 0; this.beats = 0; this.steps = 0; this.fy = [0, 0, 0, 0]; this.coat(coat); this.update(0);
  }

  // very old: a long beard of cloud, and brows of it
  beard(mesh, M, H) {
    const L = []; for (let i = 0; i < 9; i++) { const u = i / 8; L.push([Math.sin(i * 2.3) * 0.07 * (1 - u), -0.2 - u * 1.25, 0.5 - u * 0.34 - u * u * 0.1, 0.2 * (1 - u * 0.62) + 0.03, 0.4 + u * 0.7]); if (i < 5) for (const s of [1, -1]) L.push([s * (0.19 - u * 0.12), -0.12 - u * 0.72, 0.42 - u * 0.24, 0.15 * (1 - u * 0.5), 0.3]); }
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) L.push([s * (0.2 + i * 0.1), 0.43 + i * 0.015 - (i === 3 ? 0.05 : 0), 0.56 - i * 0.09, 0.105 - i * 0.014, -0.5]);
    mesh(merge(L.map(([x, y, z, r, tilt], i) => lockGeo(i + 20, 0.7).scale(r, r, r).rotateX(-tilt).translate(x, y, z))), M.cloud, H);
  }
  // a strip of cloth round one horn, with two ends that hang and flutter (a friend tied it there)
  ribbon(hex = '#e23c2c') {
    if (this.rib) { this.rib.mat.color.set(hex); this.rib.g.visible = true; return this.rib; }
    const g = new THREE.Group(), mat = worldMat({ color: hex, double: true, wrap: 0.75, rim: 0.5 }), d = new V(0.06, 0.2, -0.14).normalize(), q = new Q().setFromUnitVectors(Z, d), H = this.headIn, C = new V(0.223, 0.5, 0.056), parts = [];
    for (const [u, r] of [[-0.035, 0.103], [0.03, 0.1]]) { const t = new THREE.TorusGeometry(r, 0.036, 7, 20); t.applyQuaternion(q); t.translate(C.x + d.x * u, C.y + d.y * u, C.z + d.z * u); parts.push(t); }
    const K = new V(C.x + 0.125, C.y - 0.03, C.z - 0.02), kn = new THREE.SphereGeometry(0.058, 10, 8); kn.scale(0.8, 1, 1.1); kn.translate(K.x, K.y, K.z); parts.push(kn);
    const m = new THREE.Mesh(merge(parts.map(p => (p.deleteAttribute('uv'), p))), mat); m.castShadow = true; g.add(m);
    const tails = [[0.78, 0.075, 0], [0.6, 0.07, 1.9]].map(([len, w, ph]) => { const s = new THREE.PlaneGeometry(w * 2, 1, 1, 8), t = new THREE.Mesh(s, mat); t.frustumCulled = false; t.castShadow = true; g.add(t); return { s, len, w, ph }; });
    H.add(g); this.rib = { g, mat, tails, K }; this.flutter(this.t); return this.rib;
  }
  flutter(t) {
    // (straight down in the world, more and more straight back the faster the air goes by)
    const R = this.rib, w = clamp(this.a.wind, 0, 1); this.head.updateWorldMatrix(true, false); _q.setFromRotationMatrix(this.headIn.matrixWorld).invert(); _d.set(0, -1, 0).applyQuaternion(_q).multiplyScalar(1 - w * 0.9); _d.z -= w; _d.normalize(); _n.set(1, 0, 0).addScaledVector(_d, -_d.x).normalize(); _x.crossVectors(_d, _n);
    for (const T of R.tails) { const p = T.s.attributes.position; for (let i = 0; i < p.count; i++) { const row = i >> 1, u = row / 8, side = i & 1 ? 1 : -1, L = u * T.len, a = Math.sin(t * (2.2 + w * 9) - u * 4.2 + T.ph) * (0.05 + w * 0.09) * u * 1.6, b = Math.sin(t * 1.3 + T.ph * 2 - u * 2) * 0.05 * u + (T.ph ? 0.1 : -0.03) * u, W = T.w * (u > 0.9 && side > 0 ? 0.4 : 1) * side;
      p.setXYZ(i, R.K.x + _d.x * L + _x.x * a + _n.x * (W + b), R.K.y + _d.y * L + _x.y * a + _n.y * (W + b), R.K.z + _d.z * L + _x.z * a + _n.z * (W + b)); } p.needsUpdate = true; T.s.computeVertexNormals(); }
  }
  coat(id) { const c = COATS[id] || COATS.dawn, u = this.u, S = (k, h) => u[k].value.set(h); this.coatId = id; S('uBk', c.back); S('uSd', c.side); S('uBl', c.belly); S('uMk', c.mark); S('uGl', c.glow); S('uW0', c.w0); S('uW1', c.w1); S('uW2', c.w2); S('uMn', c.mane); S('uSh', c.shade); this.mats.horn.color.set(c.horn); this.mats.mark.color.set(c.glow).multiplyScalar(1.2); this.glow = c.glow; }

  update(dt) {
    const a = this.a; this.t += dt; const t = this.t, was = Math.sin(this.ph); this.ph += dt * a.rate; const fl = Math.sin(this.ph); if (was > 0.5 && fl <= 0.5 && Math.cos(this.ph) < 0 && a.flap > 0.2) this.beats++;
    this.u.uShine.value = a.shine; const br = Math.sin(t * 1.5) * a.bob, calm = 1 - clamp(a.flap * 2, 0, 1); this.br = br;
    this.spine(t, fl, br, calm); this.sweep(br);
    this.placeHead(t, br); this.wing(this.wings[0], a.spreadL, a.liftL, a.sweepL, a.twistL, a.curlL, br * calm); this.wing(this.wings[1], a.spreadR, a.liftR, a.sweepR, a.twistR, a.curlR, br * calm);
    this.bones.instanceMatrix.needsUpdate = true; this.step += dt * clamp(a.speed, 0, 14) * (a.speed > 6.5 ? 0.21 : 0.3) + dt * Math.abs(a.turn) * 0.5; for (const L of this.legs) this.leg(L); this.clouds(t); for (const w of this.whisk) this.whisker(w, dt); if (this.rib && this.rib.g.visible) this.flutter(t);
  }

  // ---------- where every joint is ----------
  spine(t, fl, br, calm) {
    const a = this.a, J = this.J, mid = J[MID], sd = a.side, lie = clamp(a.lie, 0, 1), sit = a.sit, coil = a.coil, air = a.air;
    mid.p.set(0, STAND + a.h + br * 0.025 * calm - lie * 1.62 - sit * 0.52 - fl * 0.2 * a.flap, 0);
    if (a.speed > 0.3 && air < 0.5) mid.p.y += Math.sin(this.step * TAU * 2) * 0.05 * clamp(a.speed / 6, 0.3, 1.6);
    mid.q.setFromEuler(_e.set(a.pitch - sit * 0.82, a.yaw, a.roll, 'YXZ'));
    // forward: chest, the root of the neck, the neck, the skull
    const S = a.neckS, bend = [0.02, -0.42 * S, -0.34 * S, -0.26 * S, -0.08 * S, 0.2 * S, 0.34 * S, 0.3 * S], arch = -a.pitch * 0.55 + sit * 0.72;
    for (let i = MID, k = 0; i < NJ - 1; i++, k++) {
      const n = k > 1 ? 1 : 0, yaw = (k === 0 ? 0.1 : k === 1 ? 0.14 : 0.152) * a.neckY + (k === 0 ? 0.28 : 0.4) * coil * sd + a.turn * 0.04 * n + Math.sin(t * 0.9 + k * 0.5) * 0.012 * n;
      const p = bend[k] + (k ? a.neckP * 0.155 : 0) + (n ? arch / 6 : 0) + lie * (k === 1 ? 0.3 : k === 2 ? 0.22 : k > 4 ? -0.12 : 0.06) + br * 0.008 * n + Math.sin(this.ph - 0.6 - k * 0.25) * 0.035 * a.flap * n;
      _q.setFromEuler(_e.set(p, yaw, 0, 'YXZ')); J[i + 1].q.copy(J[i].q).multiply(_q); J[i + 1].p.copy(J[i].p).addScaledVector(_v.copy(Z).applyQuaternion(J[i + 1].q), this.len[i]);
    }
    // back: hips, the root of the tail, the tail
    for (let i = MID, k = 0; i > 0; i--, k++) {
      const n = k > 1 ? 1 : 0, u = n ? (k - 1) / TAIL : 0, w = 0.35 + u * 0.9;
      const wave = Math.sin(t * (1.3 + a.wind * 1.3) - k * 0.62) * (0.035 + a.wind * 0.045) * w * n + Math.sin(t * 5.2 - k * 0.42) * a.wag * 0.075 * n * w * (1 - clamp(air, 0, 1) * 0.6);
      const yaw = -((k === 0 ? 0.25 : k === 1 ? 0.4 : 0.36) * coil * sd + (n ? a.tailY * 0.1 + a.tailC * 0.2 * w : 0) + wave) - a.turn * 0.05 * n;
      // (standing, the tail droops and lifts again at the end; in the air it streams out straight; lying, it rests on the ground)
      const droop = (k === 0 ? 0.04 : k === 1 ? 0.24 : k < 5 ? 0.1 : -0.12), p = droop * (1 - air * 0.85) * (1 - lie) * (1 - sit) - a.tailP * 0.1 * n + (n ? -a.pitch * 0.05 * (1 - air) : 0) + sit * (k === 0 ? 0.0 : k === 1 ? -0.3 : k === 2 ? -0.3 : k === 3 ? -0.16 : 0) + lie * (k === 1 ? 0.14 : k === 2 ? 0.05 : k === 3 ? -0.1 : k === 4 ? -0.09 : 0) + Math.sin(this.ph - 0.9 - k * 0.45) * 0.05 * a.flap * n;
      _q.setFromEuler(_e.set(-p, yaw, 0, 'YXZ')); J[i - 1].q.copy(J[i].q).multiply(_q); J[i - 1].p.copy(J[i].p).addScaledVector(_v.copy(Z).applyQuaternion(J[i - 1].q), -this.len[i - 1]);
    }
    // curled up: the tail and the neck lie along the ground, they don't stand up in the air
    if (lie * coil > 0.02) for (let i = 0; i < NJ; i++) { if (i >= HIP - 1 && i <= ROOT) continue; const lo = RY[i] * 0.86 + 0.02, u = i < HIP ? clamp((HIP - 1 - i) / 3, 0, 1) : clamp((i - ROOT) / 2, 0, 1) * a.coilN; if (J[i].p.y > lo) J[i].p.y = lerp(J[i].p.y, lo, u * lie * clamp(coil * 1.6, 0, 1) * 0.9); }
    // nothing sinks into the ground
    if (air < 0.6) for (let i = 0; i < NJ; i++) { const lo = RY[i] * 0.82 + 0.02; if (i !== MID && J[i].p.y < lo) J[i].p.y = lerp(lo, J[i].p.y, 0.08); }
  }
  // a point of the skin: joint `t` (may lie between two), way round `f`; out: how far from the skin's middle (1 = on it)
  at(t, f, out, pos, dir) {
    const J = this.J, b = clamp(Math.floor(t), 0, NJ - 2), k = clamp(t - b, 0, 1), k2 = k * k, k3 = k2 * k, p0 = J[Math.max(0, b - 1)].p, p1 = J[b].p, p2 = J[b + 1].p, p3 = J[Math.min(NJ - 1, b + 2)].p;
    pos.set(0, 0, 0).addScaledVector(p0, -0.5 * k3 + k2 - 0.5 * k).addScaledVector(p1, 1.5 * k3 - 2.5 * k2 + 1).addScaledVector(p2, -1.5 * k3 + 2 * k2 + 0.5 * k).addScaledVector(p3, 0.5 * k3 - 0.5 * k2);
    _q2.copy(J[b].q).slerp(J[b + 1].q, k); const rx = lerp(RX[b], RX[b + 1], k), ry = lerp(RY[b], RY[b + 1], k); _r.set(Math.cos(f) * rx * out, Math.sin(f) * ry * out, 0).applyQuaternion(_q2); pos.add(_r); if (dir) dir.copy(_r).normalize(); return pos;
  }
  sweep(br) {
    const W = NS + 1, P = this.ps, N = this.ns, J = this.J;
    for (let i = 0; i < NR; i++) {
      const t = i / SUB, b = Math.min(NJ - 2, Math.floor(t)), k = t - b, k2 = k * k, k3 = k2 * k, c = [-0.5 * k3 + k2 - 0.5 * k, 1.5 * k3 - 2.5 * k2 + 1, -1.5 * k3 + 2 * k2 + 0.5 * k, 0.5 * k3 - 0.5 * k2], id = [Math.max(0, b - 1), b, b + 1, Math.min(NJ - 1, b + 2)];
      _p.set(0, 0, 0); let rx = 0, ry = 0; for (let q = 0; q < 4; q++) { _p.addScaledVector(J[id[q]].p, c[q]); rx += RX[id[q]] * c[q]; ry += RY[id[q]] * c[q]; }
      _q.copy(J[b].q).slerp(J[b + 1].q, k); const chest = Math.exp(-Math.pow((t - CHEST) / 1.1, 2)) * br * 0.022; rx *= 1 + chest; ry *= 1 + chest;
      _x.copy(X).applyQuaternion(_q); _n.copy(Y).applyQuaternion(_q);
      for (let j = 0; j < W; j++) { const an = j / NS * TAU, cs = Math.cos(an), sn = Math.sin(an), o = (i * W + j) * 3, belly = sn < 0 ? 1.04 : 1; const u1 = cs * rx, u2 = sn * ry * belly; P[o] = _p.x + _x.x * u1 + _n.x * u2; P[o + 1] = _p.y + _x.y * u1 + _n.y * u2; P[o + 2] = _p.z + _x.z * u1 + _n.z * u2; const m1 = cs * ry, m2 = sn * rx, l = Math.hypot(m1, m2) || 1; N[o] = (_x.x * m1 + _n.x * m2) / l; N[o + 1] = (_x.y * m1 + _n.y * m2) / l; N[o + 2] = (_x.z * m1 + _n.z * m2) / l; }
    }
    this.skin.attributes.position.needsUpdate = true; this.skin.attributes.normal.needsUpdate = true;
  }
  placeHead(t, br) {
    const a = this.a, E = this.J[HEAD], H = this.head; H.position.copy(E.p); if (this.baby) H.position.y += 0.1;
    // the head keeps its own level, whatever the neck does: its way comes from the neck, its tilt from headP
    _v.copy(Z).applyQuaternion(E.q); const yaw = Math.atan2(_v.x, _v.z), up = Math.asin(clamp(_v.y, -1, 1)); H.rotation.set(a.headP + -up * 0.18 + a.pitch * 0.35 + Math.sin(t * 0.8) * 0.015, yaw + a.headY, a.headR + a.roll * 0.45, 'YXZ');
    this.jaw.rotation.x = clamp(a.jaw, 0, 1.2) * 0.6 + 0.02; const q = Math.max(a.lid, this.blinkT(t));
    for (const e of this.eyes) { e.ball.rotation.set(a.gy * 0.5, a.gx * 0.5 - e.s * 0.1, 0); const sm = clamp(a.smile, 0, 1); e.top.rotation.set(lerp(-0.62 + Math.max(0, a.brow) * 0.5, 1.12, q), 0, e.s * a.brow * 0.45, 'ZXY'); e.low.rotation.set(lerp(0.75, -0.42, Math.max(sm, q * 0.3)), 0, 0); e.g1.visible = e.g2.visible = q < 0.75; }
    for (const e of this.ears) e.g.rotation.set(0, e.s * (0.35 - a.ears * 0.5) + e.s * a.wind * 0.35, e.s * (0.05 + a.ears * 0.62) + Math.sin(t * 2.1 + e.s) * 0.03, 'YXZ');
    this.mats.mark.color.set(this.glow).multiplyScalar(0.75 + a.shine * 2.4);
  }
  blinkT(t) { const q = (t * 0.21) % 1; return q > 0.965 ? Math.sin((q - 0.965) / 0.035 * PI) : 0; }

  // ---------- one wing: the arm, four fingers, and the skin stretched between them and the flank ----------
  wing(W, spread, lift, sweep, twist, curl, br) {
    const a = this.a, C = this.J[CHEST], s = W.s, up = Math.cos(this.ph), fl = Math.sin(this.ph), F = a.flap, K = this.ws, o = W.o, f = W.f, n = W.n, d = W.d;
    // (on the way up the wing half closes, on the way down it is wide open)
    const e = clamp(spread - Math.max(0, up) * F * 0.2, 0, 1), k = e * e * (3 - 2 * e), lf = lift + fl * F * 0.72 + 0.06 * F, lag = -up;
    o.copy(X).multiplyScalar(s).applyQuaternion(C.q); f.copy(Z).applyQuaternion(C.q); n.copy(Y).applyQuaternion(C.q);
    W.S.copy(C.p).addScaledVector(o, 0.5).addScaledVector(n, 0.6).addScaledVector(f, 0.02); const Hp = this.J[HIP]; W.B.copy(Hp.p).lerp(this.J[MID].p, 0.35).addScaledVector(_v.copy(X).multiplyScalar(s).applyQuaternion(Hp.q), 0.62).addScaledVector(_v.copy(Y).applyQuaternion(Hp.q), 0.3);
    turn(f, n, twist * k - lag * F * 0.13); turn(o, n, lerp(-0.62 + br * 0.012, lf, k));
    // the arm
    const a0 = lerp(-1.4, -0.3, k) - sweep * 0.4, a1 = lerp(1.3, 0.34, k) - sweep * 0.7; d.copy(o).multiplyScalar(Math.cos(a0)).addScaledVector(f, Math.sin(a0)); if (k < 1) d.addScaledVector(n, 0.42 * (1 - k)).normalize(); W.E.copy(W.S).addScaledVector(d, WU * K); this.bone(W, 0, W.S, W.E, 0.19, n);
    turn(o, n, lerp(-0.42, curl * 0.5 + lag * F * 0.3, k)); d.copy(o).multiplyScalar(Math.cos(a1)).addScaledVector(f, Math.sin(a1)); W.K.copy(W.E).addScaledVector(d, WF * K); this.bone(W, 1, W.E, W.K, 0.145, n);
    // the fingers: each bends back a little along its length, and the tips up or down with the air
    turn(o, n, lerp(-0.05, curl * 0.35 + lag * F * 0.32, k)); const bow = (curl * 0.16 + lag * F * 0.2) * k;
    for (let i = 0; i < 4; i++) { const an = lerp(FF[i], FS[i] - sweep * (1.0 - i * 0.12), k), L = FL[i] * K * lerp(0.94, 1, k); for (let j = 0; j <= NU; j++) { const u = j / NU, q = an - u * lerp(0.02, 0.22, k); W.F[i][j].copy(W.K).addScaledVector(o, Math.cos(q) * L * u).addScaledVector(f, Math.sin(q) * L * u).addScaledVector(n, bow * L * u * u - i * 0.03 * (1 - k)); }
      const m = NU >> 1; this.bone(W, 2 + i * 2, W.F[i][0], W.F[i][m], 0.078 - i * 0.008, n); this.bone(W, 3 + i * 2, W.F[i][m], W.F[i][NU], 0.052 - i * 0.006, n, 0.35); }
    W.tip.copy(W.F[0][NU]); W.hook.position.copy(W.K); _m.makeBasis(_x.crossVectors(n, f), n, f); W.hook.quaternion.setFromRotationMatrix(_m);
    // the skin
    const P = W.pos, bil = (0.16 + F * 0.1 - lag * F * 0.32 + a.wind * 0.1) * k, G = (q, i, j, v) => { const x = (q * W.per + i * (NV + 1) + j) * 3; P[x] = v.x; P[x + 1] = v.y; P[x + 2] = v.z; };
    for (let q = 0; q < 3; q++) for (let j = 0; j <= NV; j++) { const v = j / NV, sag = Math.sin(v * PI), sc = 1 - sag * 0.17 * k; for (let i = 0; i <= NU; i++) { const u = i / NU * sc * NU, b = Math.min(NU - 1, Math.floor(u)), r = u - b; _v.copy(W.F[q][b]).lerp(W.F[q][b + 1], r); _w.copy(W.F[q + 1][b]).lerp(W.F[q + 1][b + 1], r); G(q, i, j, _v.lerp(_w, v).addScaledVector(n, sag * Math.sin(Math.min(1, i / NU * 0.92 + 0.08) * PI * 0.72) * bil * 0.85)); } }
    // (from the arm to the flank: the edge runs from the last finger's tip in to the hip)
    for (let j = 0; j <= NV; j++) { const v = j / NV, arm = v < 0.5 ? _w.copy(W.K).lerp(W.E, v * 2) : _w.copy(W.E).lerp(W.S, v * 2 - 1); _d.copy(W.F[3][NU]).lerp(W.B, v); const sag = Math.sin(v * PI); _p.copy(arm).lerp(_d, 1 - sag * 0.24 * k); for (let i = 0; i <= NU; i++) { const u = i / NU; if (v === 0) _v.copy(W.F[3][i]); else _v.copy(arm).lerp(_p, u).addScaledVector(n, sag * Math.sin(u * PI) * bil * 1.1); G(3, i, j, _v); } }
    // (and the little sail in front of the elbow)
    for (let j = 0; j <= NV; j++) { const v = j / NV, arm = v < 0.5 ? _w.copy(W.S).lerp(W.E, v * 2) : _w.copy(W.E).lerp(W.K, v * 2 - 1); _d.copy(W.S).lerp(W.K, v).addScaledVector(f, Math.sin(v * PI) * 0.12 * k); for (let i = 0; i <= NU; i++) G(4, i, j, _v.copy(_d).lerp(arm, i / NU)); }
    W.g.attributes.position.needsUpdate = true; W.g.computeVertexNormals();
  }
  bone(W, i, A, B, r, n, end = 1) { _d.subVectors(B, A); const l = _d.length() || 0.01; _d.multiplyScalar(1 / l); _x.crossVectors(n, _d).normalize(); _n.crossVectors(_d, _x); _m.makeBasis(_x.multiplyScalar(r * lerp(1, end, 0.4)), _n.multiplyScalar(r * lerp(1, end, 0.4)), _d.multiplyScalar(l)); _m.setPosition(A); this.bones.setMatrixAt(W.wi * this.nb + i, _m); }

  // ---------- the legs ----------
  leg(L) {
    const a = this.a, N = this.J[L.fr ? CHEST : HIP], s = L.s, run = clamp((a.speed - 6) / 4, 0, 1), air = clamp(a.air, 0, 1);
    L.hip.set(s * (L.fr ? 0.6 : 0.56), L.fr ? -0.34 : -0.12, L.fr ? 0.02 : -0.05).applyQuaternion(N.q).add(N.p);
    // the walk: opposite corners together; at a run the front pair, then the back pair
    const off = lerp(L.fr ? (s > 0 ? 0 : 0.5) : (s > 0 ? 0.5 : 0), L.fr ? (s > 0 ? 0 : 0.12) : (s > 0 ? 0.5 : 0.62), run), u = ((this.step + off) % 1 + 1) % 1, st = clamp(a.speed * 0.17, 0, 1.15), mv = clamp(a.speed / 1.2 + Math.abs(a.turn) * 1.2, 0, 1), duty = lerp(0.62, 0.42, run), sw = u > duty, q = sw ? (u - duty) / (1 - duty) : u / duty;
    if (mv > 0.3 && L.fl && !sw && air < 0.3) { this.steps++; this.lastFoot = L; } L.fl = sw && mv > 0.3 ? 1 : 0;
    const gz = L.fr ? 1.05 : -0.95, z = sw ? lerp(-st, st, q * q * (3 - 2 * q)) : lerp(st, -st, q), up = sw ? Math.sin(q * PI) * (0.42 + run * 0.25) * mv : 0, at = L.at;
    at.set(s * (L.fr ? 0.56 : 0.62), up + this.fy[L.i], gz + z * mv);
    if (a.sit > 0) at.lerp(_v.set(s * (L.fr ? 0.36 : 0.86), this.fy[L.i], L.fr ? 1.28 : -0.12), a.sit);
    if (a.lie > 0) at.lerp(_v.set(s * (L.fr ? 0.62 : 0.98), this.fy[L.i], L.fr ? 1.75 : -0.25), a.lie);
    if (a.yaw) at.applyAxisAngle(Y, a.yaw * 0.6);
    if (air > 0) { // tucked up in flight, reaching out to land
      const r = clamp(a.reach, 0, 1); _v.set(s * (0.06 + r * 0.16), L.fr ? lerp(-0.62, -1.62, r) : lerp(-0.5, -1.72, r), L.fr ? lerp(-0.62, 0.95, r) : lerp(-1.42, 0.62, r)).applyQuaternion(N.q).add(L.hip); at.lerp(_v, air); }
    const ank = _w.copy(at); ank.y += lerp(0.24, 0.05, air); if (!L.fr) ank.z -= 0.1 * (1 - air);
    _d.subVectors(ank, L.hip); let len = _d.length(); const max = L.L1 + L.L2 - 0.02; if (len > max) { _d.multiplyScalar(max / len); ank.copy(L.hip).add(_d); at.copy(ank); at.y -= lerp(0.24, 0.05, air); len = max; } _d.normalize(); len = Math.max(len, 0.3);
    const ca = clamp((L.L1 * L.L1 + len * len - L.L2 * L.L2) / (2 * L.L1 * len), -1, 1), sa = Math.sqrt(1 - ca * ca); _n.set(s * (0.2 + a.lie * 1.4 + a.sit * (L.fr ? 0 : 0.8)), 0.25, L.fr ? -1 : 1).applyQuaternion(N.q); _n.addScaledVector(_d, -_n.dot(_d)).normalize(); _p.copy(L.hip).addScaledVector(_d, ca * L.L1).addScaledVector(_n, sa * L.L1);
    this.limb(L.thigh, L.hip, _p, L.L1); this.limb(L.shank, _p, ank, L.L2);
    L.foot.position.copy(at); L.foot.rotation.set(air * lerp(1.9, 0.35, a.reach) + (sw ? 0.5 * mv * Math.sin(q * PI) : 0), s * 0.1 + a.yaw * (1 - air), 0, 'YXZ'); L.ank = L.ank || new V(); L.ank.copy(ank);
  }
  limb(m, A, B, L0) { _r.subVectors(B, A); const l = _r.length() || 1; m.position.copy(A); m.quaternion.setFromUnitVectors(DOWN, _r.multiplyScalar(1 / l)); m.scale.set(1, l, 1); }

  // ---------- the clouds ride on the skin, bob, and stream out in the wind ----------
  clouds(t) {
    const a = this.a, K = this.puffK * a.puff, wind = clamp(a.wind, 0, 1.4); this.puffs.forEach((q, i) => {
      if (q.t < 0) { this.at(0, q.f, q.out * 1.4 * (1 + q.t * 0.3), _p); _p.addScaledVector(_v.copy(Z).applyQuaternion(this.J[0].q), q.t * 0.62); const sway = Math.sin(t * (1.6 + wind * 2) + q.t * 1.3) * q.t * 0.13; _p.addScaledVector(_v.copy(X).applyQuaternion(this.J[0].q), sway); _p.y += q.t * q.t * 0.05 * (1 - wind); _d.copy(Y); } else this.at(q.t, q.f, q.t < 1 ? q.out : Math.max(0.2, q.out), _p, _d);
      const b = 1 + Math.sin(t * 1.9 + q.ph) * 0.045, r = q.r * K * b; _p.addScaledVector(_d, q.t < 1 ? 0 : q.r * 0.28); const jb = clamp(Math.floor(q.t), 0, NJ - 2); _q.copy(this.J[jb].q);
      _p.addScaledVector(_v.copy(Z).applyQuaternion(_q), -wind * q.st * q.r * 0.5); _s.set(r * (1 - wind * 0.08), r * q.sq * (1 - wind * 0.1), r * (1 + wind * q.st * 0.32)); _m.compose(_p, _q, _s); this.cloud.setMatrixAt(i, _m);
    }); this.cloud.instanceMatrix.needsUpdate = true;
    let c = 0; const put = (p, r, y = 1) => { _m.compose(p, _q.identity(), _s.set(r, r * y, r)); this.cuffs.setMatrixAt(c++, _m); };
    for (const W of this.wings) { put(_p.copy(W.S).addScaledVector(W.n, 0.02), 0.32 * this.ws * K); put(_p.copy(W.K), 0.105 * this.ws * K); }
    for (const L of this.legs) for (let i = 0; i < 5; i++) { const an = i / 5 * TAU + L.i; _p.copy(L.ank); _p.x += Math.cos(an) * 0.16; _p.z += Math.sin(an) * 0.16; _p.y += 0.07 + (i % 2) * 0.06; put(_p, (0.145 + (i % 2) * 0.03) * K, 0.9); }
    this.cuffs.instanceMatrix.needsUpdate = true;
  }
  // a thread that trails behind its root: every point follows the one before it, pulled back by the wind
  setWhiskers(on) { for (const w of this.whisk) w.mesh.visible = on; }
  whisker(w, dt) {
    const H = this.headIn; H.updateWorldMatrix(true, false); _m.copy(this.root.matrixWorld).invert().multiply(H.matrixWorld); const P = w.P, t = this.t, wind = this.a.wind; P[0].set(w.s * 0.24, 0.03, 0.9).applyMatrix4(_m);
    _d.set(w.s * 1.0, -0.12, 0.28).transformDirection(_m); const back = _v.set(0, 0, -1).transformDirection(_m), sg = 1.9 / w.n; for (let i = 1; i <= w.n; i++) { const u = i / w.n; _w.copy(_d).lerp(back, clamp(u * 1.25 + wind * 0.3, 0, 0.86)); _w.y += Math.sin(t * (2 + wind * 5) - u * 7.2 + w.s) * (0.22 + wind * 0.12) - (1 - wind) * 0.12 * u; _w.x += Math.cos(t * 1.7 - u * 5.4) * 0.12 * w.s; _w.normalize().multiplyScalar(sg).add(P[i - 1]); if (!w.started || !dt) P[i].copy(_w); else { P[i].lerp(_w, 1 - Math.exp(-(14 - u * 9) * dt * 1.4)); _r.subVectors(P[i], P[i - 1]).setLength(sg); P[i].copy(P[i - 1]).add(_r); } } w.started = true;
    for (let i = 0; i <= w.n; i++) { _d.subVectors(P[Math.min(w.n, i + 1)], P[Math.max(0, i - 1)]).normalize(); _x.crossVectors(_d, Y).normalize(); _n.crossVectors(_x, _d); const r = 0.03 * (1 - i / w.n * 0.75); for (let j = 0; j < w.sg; j++) { const an = j / w.sg * TAU, c = Math.cos(an), s = Math.sin(an), o = (i * w.sg + j) * 3; for (let q = 0; q < 3; q++) { const nn = _x.getComponent(q) * c + _n.getComponent(q) * s; w.nor[o + q] = nn; w.pos[o + q] = P[i].getComponent(q) + nn * r; } } }
    w.g.attributes.position.needsUpdate = true; w.g.attributes.normal.needsUpdate = true;
  }

  // ---------- places on the body, in the world ----------
  world(v) { this.root.updateMatrixWorld(true); return v.applyMatrix4(this.root.matrixWorld); }
  // between the wings: where a friend sits (and which way that spot is turned)
  seat(v, q) { this.at(CHEST + 0.42, PI / 2, 1, v); if (q) q.copy(this.root.quaternion).multiply(_q2.copy(this.J[CHEST].q)); return this.world(v); }
  mouth(v) { this.headIn.updateWorldMatrix(true, false); return v.set(0, -0.06, 1.13).applyMatrix4(this.headIn.matrixWorld); }
  brow(v) { this.headIn.updateWorldMatrix(true, false); return v.set(0, 0.42, 0.62).applyMatrix4(this.headIn.matrixWorld); }
  headWorld(v) { this.headIn.updateWorldMatrix(true, false); return v.set(0, 0.1, 0.4).applyMatrix4(this.headIn.matrixWorld); }
  lookDir(v) { this.headIn.updateWorldMatrix(true, false); return v.set(0, -0.04, 1).transformDirection(this.headIn.matrixWorld); }
  tipWorld(k, v) { return this.world(v.copy(this.wings[k].tip)); }
  tailWorld(v) { return this.world(v.copy(this.J[0].p)); }
  footWorld(L, v) { return this.world(v.copy(L.at)); }
}
