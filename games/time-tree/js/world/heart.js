// The Heart of the Time Tree, and what the great Tree looks like when it is home (and when it is not).
import { THREE, U, GLSL_COMMON, glowMat, clamp, lerp, smooth } from '../core/engine.js';
import { glowMatOf } from './keeper_stars.js';

const _c = new THREE.Color(), VIOLET = { rim: glowOf('#b04dff', 2.2), hollow: glowOf('#9a35ff', 1.6) }, GOLD = { rim: glowOf('#ffd76a', 2.4), hollow: glowOf('#ffc24a', 1.3) };
function glowOf(hex, k) { return new THREE.Color(hex).multiplyScalar(k); }
export const SHADOW = 0.35;      // how much of the Gloom is left in a place that nobody has healed, when the Heart is home

// The Heart itself: a green-gold jewel of light with two rings of gold turning round it
export class HeartGem {
  constructor() {
    const g = this.root = new THREE.Group();
    this.core = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), glowMat('#d8ff8a', { k: 3.2 })); g.add(this.core);
    this.shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35, 0), glowMat('#7dff6a', { k: 1.2, add: true, opacity: 0.5 })); g.add(this.shell);
    this.rings = [];
    for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(2.0 + i * 0.35, 0.06, 6, 64), glowMat('#ffd76a', { k: 2.4 })); r.rotation.x = i ? 1.1 : -0.5; g.add(r); this.rings.push(r); }
    this.halo = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 14), glowMat('#b6ff6a', { k: 0.6, add: true, opacity: 0.2 })); g.add(this.halo);
    this.t = 0; this.dim = 0;
  }
  // how many seconds ago it beat
  get since() { const T = Math.PI * 2 / 2.6; return (((this.t - Math.PI / 2 / 2.6) % T) + T) % T; }
  update(dt) {
    this.t += dt; const t = this.t;
    const beat = 1 + Math.pow(Math.max(0, Math.sin(t * 2.6)), 8) * 0.12;
    this.core.scale.setScalar(beat); this.core.rotation.y += dt * 0.4; this.shell.rotation.y -= dt * 0.25; this.shell.rotation.x += dt * 0.15;
    this.rings[0].rotation.z += dt * 0.7; this.rings[1].rotation.z -= dt * 0.5; this.rings[1].rotation.y += dt * 0.3;
    this.halo.scale.setScalar(1 + Math.sin(t * 2.6) * 0.04);
  }
}

// a bubble of light, bright at its edges, that grows out over the land (dark violet when the Gloom burst out, gold when the
// Heart came home). uniforms: col, k (how strong)
export function lightWave(color) {
  const m = new THREE.ShaderMaterial({ uniforms: { col: { value: new THREE.Color(color) }, k: { value: 1 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform vec3 col; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1. - abs(dot(normalize(vN), vV)), 2.2); gl_FragColor = vec4(col * (f * 1.5 + 0.02) * k, 1.); }', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m); s.visible = false; s.frustumCulled = false; return s;
}

// The veins of light in the bark of the great Tree. `color` is what they look like while the Heart is gone; between two
// heights (uRun.z and .w, metres above the foot) they are gold, and every beat of the Heart runs along them as a wave.
export function veinMat(hex, k) {
  const u = Object.assign({ uCol: { value: glowOf(hex, k) }, uGold: { value: glowOf('#c4ff6a', 1.35) }, uRun: { value: new THREE.Vector4(0, 1, 0, 0) }, uBeat: { value: new THREE.Vector4(58, 0, 0, 0) } }, U);
  const m = new THREE.ShaderMaterial({ uniforms: u, toneMapped: false,
    vertexShader: 'varying vec3 vWP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uCol; uniform vec3 uGold; uniform vec4 uRun; uniform vec4 uBeat; varying vec3 vWP;
${GLSL_COMMON}
void main(){
  float y = (vWP.y - uRun.x) / uRun.y, on = step(uRun.z + 0.01, uRun.w);
  float lit = on * smoothstep(uRun.z - 4., uRun.z + 2., y) * (1. - smoothstep(uRun.w - 2., uRun.w + 4., y));
  float a = (y - uRun.w) / 5., b = (y - uRun.z) / 5., edge = on * (exp(-a * a) + exp(-b * b));
  float w = (abs(y - uBeat.x) - uBeat.y) / 10., beat = exp(-w * w) * uBeat.z;
  vec3 c = mix(uCol, uGold * (0.62 + 1.25 * beat), lit) + vec3(2.6, 1.9, 0.7) * edge * uBeat.w;
  gl_FragColor = vec4(tt_fog(c, vWP), 1.);
}` });
  m.color = u.uCol.value; return m;
}

// the Tree with its Heart: set(true) at once, or bit by bit in a film: gem.root and glow (where the Heart is), light(from, to)
// (the veins), mouth(k) (the hollow's rim), leaves(r) (the violet leaves turn green again, r metres round the hollow)
export class TreeHeart {
  constructor(scene, tree) {
    const T = this.T = tree, S = this.S = T.S || 1; this.home = false;
    this.gem = new HeartGem(); this.gem.root.position.copy(T.heartPos); this.gem.root.scale.setScalar(1.6 * S); scene.add(this.gem.root);
    this.glow = new THREE.Sprite(glowMatOf(1.25, 1.35, 0.5)); this.glow.position.copy(T.heartPos).addScaledVector(T.out, 5 * S); scene.add(this.glow); this.k = 0;
    const V = T.veinMat.uniforms; V.uRun.value.set(T.gy, S, 0, 0); this.H = (T.heartPos.y - T.gy) / S; V.uBeat.value.set(this.H, 0, 0, 0); this.run = V.uRun.value; this.beat = V.uBeat.value;
    const m = T.sick; if (m) {
      const c = m.geometry.attributes.color, p = m.geometry.attributes.position, n = c.count, A = new THREE.Color('#a8e86a'), B = new THREE.Color('#24683a'); this.ill = c.array.slice(); this.well = new Float32Array(n * 3); this.far = new Float32Array(n); this.illMat = m.material; this.ei = m.material.emissiveIntensity;
      const hx = T.heartPos.x - m.position.x, hy = T.heartPos.y - m.position.y, hz = T.heartPos.z - m.position.z;
      for (let i = 0; i < n; i++) { const l = clamp((this.ill[i * 3] * 0.3 + this.ill[i * 3 + 1] * 0.59 + this.ill[i * 3 + 2] * 0.11) / 0.45, 0, 1); _c.copy(B).lerp(A, l); if (T.S) _c.setRGB(_c.r * 0.7, _c.g * 0.95, _c.b * 1.25 + 0.02); this.well.set([_c.r, _c.g, _c.b], i * 3); this.far[i] = Math.hypot(p.getX(i) * S - hx, p.getY(i) * S - hy, p.getZ(i) * S - hz) / S; }
      this.reach = this.far.reduce((a, b) => Math.max(a, b), 0);
    }
    this.lit = [[T.bark.material, 0, 1.15]]; if (T.gold) this.lit.push([T.gold.material, T.gold.material.emissiveIntensity, 1.5]); this.set(false);
  }
  show(on) { this.gem.root.visible = this.glow.visible = on; }
  light(a, b, edge = 0) { this.run.z = a; this.run.w = b; this.beat.w = edge; }
  mouth(k) { this.T.rim.material.color.copy(VIOLET.rim).lerp(GOLD.rim, k); this.T.hollow.material.color.copy(VIOLET.hollow).lerp(GOLD.hollow, k); }
  leaves(r) {
    const m = this.T.sick; if (!m) return; const c = m.geometry.attributes.color, a = c.array, done = r > this.reach + 16;
    if (done || r <= 0) a.set(done ? this.well : this.ill); else for (let i = 0; i < c.count; i++) { const f = smooth(0, 16, r - this.far[i]); for (let k = i * 3; k < i * 3 + 3; k++) a[k] = lerp(this.ill[k], this.well[k], f); }
    c.needsUpdate = true; m.material = done ? this.T.bark.material : this.illMat; this.illMat.emissiveIntensity = this.ei * (1 - clamp(r / this.reach, 0, 1));
  }
  set(home) { this.home = home; this.k = home ? 1 : 0; this.show(home); this.gem.root.position.copy(this.T.heartPos); this.gem.root.scale.setScalar(1.6 * this.S); this.light(home ? -30 : 0, home ? 400 : 0); this.mouth(home ? 1 : 0); this.leaves(home ? 1e9 : 0); }
  update(dt, night = 0) {
    if (!this.gem.root.visible) { this.beat.z = 0; for (const [m, a] of this.lit) m.emissiveIntensity = a; if (this.T.heartline) this.T.heartline.gold = this.T.heartline.beat = 0; return; }
    this.gem.update(dt); const s = this.gem.since, b = Math.exp(-s * 2.2); this.beat.y = s * 62; this.beat.z = Math.exp(-s * 0.9) * this.k;
    if (this.T.heartline) { this.T.heartline.gold = this.k; this.T.heartline.beat = b * this.k; }
    // (and when it is dark, the light of it goes out into every leaf)
    this.shine = this.k * night * (this.shineK ?? 1); for (const [m, a, c] of this.lit) m.emissiveIntensity = a + c * this.shine * (0.86 + 0.24 * b);
    this.glow.scale.setScalar(this.S * (30 + 24 * b) * this.k); this.glow.material.opacity = (0.3 + 0.35 * night) * (0.6 + 0.4 * b);
  }
}

// An age with the Heart home (or not): its Tree, and the Gloom.
export function heartIn(E, home) {
  if (!E.setDim) return;      // (the end of time has a morning of its own)
  E.setDim(home ? SHADOW : 1); if (E.vortex) E.vortex.size(home ? 0.3 : 1);
  if (E.id === 'sky') E.tree.calm = home; else if (home || E.heart) (E.heart || (E.heart = new TreeHeart(E.scene, E.tree))).set(home);
}
export function syncHearts(app) { const home = !!app.prog.flags.homecoming; for (const id in app.eras) heartIn(app.eras[id], home); }
