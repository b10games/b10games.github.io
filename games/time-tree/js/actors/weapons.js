// Weapons: how each one looks (built from code) and the glowing trail its blade leaves when swung.
// Melee weapons come first in this game; each has its own speed, reach, damage, element and special move.
import { THREE, worldMat, glowMat, tubeGeo, tint, merge, U, GLSL_COMMON, TAU } from '../core/engine.js';
import { leafGeo } from './bean.js';
import { ARMS, ELEMENTS } from '../game/arms.js';
import { hasModel, buildWeapon } from './weapon_models.js';

// a blade: a long pointed leaf in cross-section like a flat diamond (a ridge down the middle on both sides)
function bladeGeo(len, wid, thick, segs = 12, profile) {
  const pos = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, w = profile ? profile(t) * wid : wid * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)), 0.7) * (1 - t * 0.2);
    const y = t * len, th = thick * (1 - t * 0.6);
    pos.push(-w, y, 0, 0, y, th, w, y, 0, 0, y, -th);
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 4, b = a + 4;
    idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2, a + 2, b + 2, a + 3, a + 3, b + 2, b + 3, a + 3, b + 3, a, a, b + 3, b);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const ng = g.toNonIndexed(); ng.computeVertexNormals(); return ng;
}

// (name, element, rarity, words and the colour of its light, for every weapon there is; the rules are in game/arms.js)
export const WEAPONS = Object.fromEntries(Object.entries(ARMS).map(([id, W]) => [id, { name: W.name, kind: W.family, element: W.element, rarity: W.rarity, dmg: W.dmg, speed: W.speed, color: ELEMENTS[W.element].color, desc: W.desc, special: W.q.name + ': ' + W.q.text }]));

// the Sproutblade: a crystal leaf on a wooden handle wrapped in vine, two leaves for a guard, a golden seed
export function makeSproutblade() {
  const g = new THREE.Group();
  const wood = [];
  wood.push(tint(new THREE.CylinderGeometry(0.028, 0.032, 0.24, 8).translate(0, -0.01, 0), '#6b4630'));
  const vine = []; for (let k = 0; k <= 16; k++) { const t = k / 16, a = t * TAU * 2.5; vine.push([Math.cos(a) * 0.034, -0.12 + t * 0.22, Math.sin(a) * 0.034, 0.008]); }
  wood.push(tint(tubeGeo(vine, 5), '#4f9a3a'));
  // root guard curling up at both sides
  for (const s of [-1, 1]) {
    const pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push([s * (0.02 + t * 0.13), 0.1 + Math.sin(t * 2.4) * 0.05 + t * t * 0.03, Math.sin(t * 3) * 0.01, 0.022 * (1 - t * 0.7)]); }
    wood.push(tint(tubeGeo(pts, 6), '#7a5236'));
  }
  const woodM = new THREE.Mesh(merge(wood), worldMat({ vc: true, wrap: 0.5, rim: 0.8 })); woodM.castShadow = true; g.add(woodM);
  const leafM = worldMat({ color: '#6ad04a', double: true, wrap: 0.6, rim: 0.6 });
  for (const s of [-1, 1]) { const l = new THREE.Mesh(leafGeo(0.13, 0.045, 0.3, 0.2, 6), leafM); l.position.set(s * 0.06, 0.12, 0.01); l.rotation.set(0, 0, s * -1.2); g.add(l); }
  // the blade: pale green crystal, glowing along the middle
  const blade = new THREE.Mesh(bladeGeo(0.86, 0.075, 0.018, 14), worldMat({ color: '#dfffd2', wrap: 0.7, emissive: '#3bd96a', ei: 0.55, rim: 1.5 }));
  blade.position.y = 0.13; blade.castShadow = true; g.add(blade);
  const core = new THREE.Mesh(bladeGeo(0.8, 0.018, 0.021, 10), glowMat('#9dff7a', { k: 2.4 })); core.position.y = 0.15; g.add(core);
  const seed = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), glowMat('#ffd25a', { k: 2.2 })); seed.position.y = -0.15; seed.scale.y = 1.25; g.add(seed);
  g.userData.tip = new THREE.Vector3(0, 0.98, 0); g.userData.base = new THREE.Vector3(0, 0.2, 0);
  g.userData.glow = (k) => { blade.material.emissiveIntensity = 0.55 + k * 2.4; core.scale.set(1 + k * 1.4, 1, 1 + k * 1.4); };
  return g;
}
export function makeWeapon(id) { return hasModel(id) ? buildWeapon(id) : makeSproutblade(); }

// the glowing ribbon a swing leaves in the air: the last few positions of the blade, fading with age
const TRAIL_VS = `attribute float age; varying float vAge; varying float vSide; attribute float side; varying vec3 vWP;
void main(){ vAge = age; vSide = side; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const TRAIL_FS = `uniform vec3 col; uniform float k; uniform float flat_; varying float vAge; varying float vSide; varying vec3 vWP;
${GLSL_COMMON}
void main(){
  // (flat_: a band of light behind something fast, soft along both edges, instead of a blade's sharp outer edge)
  float a = pow(1. - vAge, 1.6) * mix(smoothstep(0., 0.35, vSide), pow(4. * vSide * (1. - vSide), 1.5) * 0.5, flat_) * k;
  vec3 c = mix(col, vec3(1.), mix(pow(vSide, 4.), 0.25, flat_) * (1. - vAge)) * 2.2;
  c = tt_fog(c, vWP) - tt_fog(vec3(0.), vWP);
  gl_FragColor = vec4(c * a, a);
}`;
// (sub: how many pieces each stretch is bent into; a swung blade gives its own points along the arc instead, see push)
export class Trail {
  constructor(scene, color = '#9dff7a', n = 18, sub = 5, flat = 0) {
    this.n = n; this.sub = sub; this.pts = []; this.on = false; this.was = false; const N = this.N = (n - 1) * sub + 1;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(N * 2 * 3); this.age = new Float32Array(N * 2).fill(1); const side = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { side[i * 2] = 0; side[i * 2 + 1] = 1; }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('age', new THREE.BufferAttribute(this.age, 1)); g.setAttribute('side', new THREE.BufferAttribute(side, 1));
    this.idx = new Uint16Array((N - 1) * 6); g.setIndex(new THREE.BufferAttribute(this.idx, 1)); g.setDrawRange(0, 0);
    this.mat = new THREE.ShaderMaterial({ vertexShader: TRAIL_VS, fragmentShader: TRAIL_FS, uniforms: Object.assign({ col: { value: new THREE.Color(color) }, k: { value: 1 }, flat_: { value: flat } }, U),
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; this.mesh.visible = false; scene.add(this.mesh);
  }
  clear() { this.pts.length = 0; this.was = false; this.mesh.visible = false; }
  // add the blade's current base and tip (world space); life: how long a point lasts (s)
  // n, at(u, b, e): the blade went a long way since the last frame: n - 1 places on its way there (u 0..1, b and e are filled in)
  push(base, tip, dt, life = 0.16, n = 1, at = null) {
    const L = this.pts, d = dt / life; for (const p of L) p.t += d;
    while (L.length && L[L.length - 1].t >= 1) L.pop();
    if (this.on) {
      const H = L[0], go = this.was && H;
      // (hardly moved, as when a blow lands and everything stops: the end just follows the blade)
      if (go && L.length > 1 && !H.cut && near(H.b, base) && near(H.e, tip)) { set(H, base, tip); H.t = 0; }
      else {
        if (go && at) for (let q = 1; q < n; q++) { at(q / n, _b, _t); L.unshift(set({ b: [0, 0, 0], e: [0, 0, 0], t: d * (1 - q / n) }, _b, _t)); }
        // a new swing starts a new ribbon (cut: nothing is drawn from there back to the one before, which fades on its own)
        L.unshift(set({ b: [0, 0, 0], e: [0, 0, 0], t: 0, cut: !go }, base, tip));
      }
    }
    this.was = this.on;
    if (L.length > this.n) L.length = this.n;
    const m = L.length; if (m < 2) { this.mesh.visible = false; return; }
    const P = this.pos, A = this.age, I = this.idx, S = this.sub; let o = 0, k = 0;
    for (let i = 0; i < m; i++) {
      const p1 = L[i], p2 = L[i + 1], stop = !p2 || p1.cut, p0 = i && !L[i - 1].cut ? L[i - 1] : p1, p3 = p2 && !p2.cut && L[i + 2] || p2;
      for (let q = 0; q < (stop ? 1 : S); q++) {
        const u = q / S, u2 = u * u, u3 = u2 * u, c0 = -0.5 * u3 + u2 - 0.5 * u, c1 = 1.5 * u3 - 2.5 * u2 + 1, c2 = -1.5 * u3 + 2 * u2 + 0.5 * u, c3 = 0.5 * u3 - 0.5 * u2;
        for (let a = 0; a < 3; a++) {
          P[o * 6 + a] = q ? c0 * p0.b[a] + c1 * p1.b[a] + c2 * p2.b[a] + c3 * p3.b[a] : p1.b[a];
          P[o * 6 + 3 + a] = q ? c0 * p0.e[a] + c1 * p1.e[a] + c2 * p2.e[a] + c3 * p3.e[a] : p1.e[a];
        }
        A[o * 2] = A[o * 2 + 1] = q ? p1.t + (p2.t - p1.t) * u : p1.t;
        if (!stop) { const v = o * 2; I[k++] = v; I[k++] = v + 2; I[k++] = v + 1; I[k++] = v + 1; I[k++] = v + 2; I[k++] = v + 3; }
        o++;
      }
    }
    const g = this.mesh.geometry; this.mesh.visible = k > 0; g.setDrawRange(0, k); g.attributes.position.needsUpdate = true; g.attributes.age.needsUpdate = true; g.index.needsUpdate = true;
  }
}
const _b = new THREE.Vector3(), _t = new THREE.Vector3();
const near = (a, v) => (a[0] - v.x) ** 2 + (a[1] - v.y) ** 2 + (a[2] - v.z) ** 2 < 0.0006;
const set = (p, b, e) => { p.b[0] = b.x; p.b[1] = b.y; p.b[2] = b.z; p.e[0] = e.x; p.e[1] = e.y; p.e[2] = e.z; return p; };

// ---------- holding and swinging a blade ----------
// A blade's direction around the hero's body: th = turn (0 straight ahead, + towards the hero's left),
// ph = up/down, both in degrees. The hero looks along +z in their own space, so their right is -x.
const DR = Math.PI / 180, _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _z = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
export function bladeDir(th, ph, out = new THREE.Vector3()) {
  const t = th * DR, p = ph * DR;
  return out.set(Math.sin(t) * Math.cos(p), Math.sin(p), Math.cos(t) * Math.cos(p));
}
// turn a weapon (whose blade runs along its own +y, flat side facing z) to point along dir, with the
// cutting edge leading in the direction it is moving (tan)
export function bladeQuat(dir, tan, out = new THREE.Quaternion()) {
  _x.copy(tan).addScaledVector(dir, -tan.dot(dir));
  if (_x.lengthSq() < 1e-6) { _x.crossVectors(_up, dir); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); }
  _x.normalize(); _z.crossVectors(_x, dir).normalize();
  _m.makeBasis(_x, dir, _z);
  return out.setFromRotationMatrix(_m);
}
