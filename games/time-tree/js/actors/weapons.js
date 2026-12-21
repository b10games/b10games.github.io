// Weapons: how each one looks (built from code) and the glowing trail its blade leaves when swung.
// Melee weapons come first in this game; each has its own speed, reach, damage, element and special move.
import { THREE, worldMat, glowMat, tubeGeo, tint, merge, U, GLSL_COMMON, TAU } from '../core/engine.js';
import { leafGeo } from './bean.js';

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

export const WEAPONS = {
  sproutblade: {
    name: 'Sproutblade', kind: 'sword', element: 'nature', rarity: 'rare', dmg: 14, speed: 1, reach: 2.5, color: '#8dff6a',
    desc: 'A living branch from the Time Tree, grown into a blade. Its leaf-edge never dulls.',
    special: 'Bramble Line: roots burst from the ground in a line ahead.', len: 0.98
  }
};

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
  g.userData.bladeMat = blade.material; g.userData.core = core;
  return g;
}
export function makeWeapon(id) { if (id === 'sproutblade') return makeSproutblade(); return makeSproutblade(); }

// the glowing ribbon a swing leaves in the air: the last few positions of the blade, fading with age
const TRAIL_VS = `attribute float age; varying float vAge; varying float vSide; attribute float side; varying vec3 vWP;
void main(){ vAge = age; vSide = side; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const TRAIL_FS = `uniform vec3 col; uniform float k; varying float vAge; varying float vSide; varying vec3 vWP;
${GLSL_COMMON}
void main(){
  float a = pow(1. - vAge, 1.6) * smoothstep(0., 0.35, vSide) * k;
  vec3 c = mix(col, vec3(1.), pow(vSide, 4.) * (1. - vAge)) * 2.2;
  c = tt_fog(c, vWP) - tt_fog(vec3(0.), vWP);
  gl_FragColor = vec4(c * a, a);
}`;
export class Trail {
  constructor(scene, color = '#9dff7a', n = 18) {
    this.n = n; this.pts = []; this.on = false; this.k = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 2 * 3); this.age = new Float32Array(n * 2); const side = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { side[i * 2] = 0; side[i * 2 + 1] = 1; }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('age', new THREE.BufferAttribute(this.age, 1)); g.setAttribute('side', new THREE.BufferAttribute(side, 1));
    const idx = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({ vertexShader: TRAIL_VS, fragmentShader: TRAIL_FS, uniforms: Object.assign({ col: { value: new THREE.Color(color) }, k: { value: 0 } }, U),
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; scene.add(this.mesh);
  }
  // add the blade's current base and tip (world space); life: how long a point lasts (s)
  push(base, tip, dt, life = 0.16) {
    for (const p of this.pts) p.t += dt / life;
    this.pts = this.pts.filter(p => p.t < 1);
    if (this.on) this.pts.unshift({ b: base.clone(), e: tip.clone(), t: 0 });
    if (this.pts.length > this.n) this.pts.length = this.n;
    const m = this.pts.length;
    for (let i = 0; i < this.n; i++) {
      const p = this.pts[Math.min(i, m - 1)];
      if (!p) { this.pos.fill(0); break; }
      this.pos.set([p.b.x, p.b.y, p.b.z], i * 6); this.pos.set([p.e.x, p.e.y, p.e.z], i * 6 + 3);
      this.age[i * 2] = this.age[i * 2 + 1] = i < m ? p.t : 1;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.age.needsUpdate = true;
    this.mat.uniforms.k.value = m > 1 ? 1 : 0;
  }
}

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
