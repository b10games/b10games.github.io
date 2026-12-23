// The Green Door: a ring of living roots on a round stone dais at the foot of the Time Tree, in every age.
// Asleep, its runes glow a faint violet and the ring is empty. Awake, a door of swirling green light fills
// it, motes of light drift in, and stepping up to it takes Sprig through time.
import { THREE, U, GLSL_COMMON, worldMat, glowMat, tubeGeo, merge, tint, TAU, clamp } from '../core/engine.js';
import { rng } from '../core/noise.js';

const DOOR_VS = `varying vec2 vUv; varying vec3 vWP; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const DOOR_FS = `uniform float uOpen; uniform float uPull; uniform float uGold; uniform vec3 uTint; varying vec2 vUv; varying vec3 vWP;
${GLSL_COMMON}
float fb(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++){ v += a * tt_noise(p); p = p * 2.07 + 3.1; a *= .5; } return v; }
void main(){
  vec2 q = (vUv - .5) * 2.; float r = length(q), a = atan(q.y, q.x);
  if (r > 1.) discard;
  // a whirl of light that pours inwards; faster when Sprig is being pulled in
  float t = uTime * (0.55 + uPull * 2.5);
  float sw = a + r * 5.5 - t * 1.6;
  vec2 p = vec2(cos(sw), sin(sw)) * (1.2 + r * 2.4) + vec2(r * 3. - t * 0.8, 0.);
  float f = fb(p * 1.3 + vec2(0., t * 0.2));
  float arms = pow(0.5 + 0.5 * sin(sw * 3. + f * 4.), 3.);
  vec3 deep = mix(vec3(0.02, 0.16, 0.08), vec3(0.06, 0.45, 0.2), f);
  deep = mix(deep, mix(vec3(0.17, 0.05, 0.05), vec3(0.62, 0.24, 0.08), f), uGold);   // (gold: the evening shines through it)
  vec3 c = deep + mix(uTint, vec3(1., 0.66, 0.26), uGold) * arms * (0.7 + f) * 1.3;
  c += mix(vec3(0.85, 1., 0.75), vec3(1., 0.9, 0.7), uGold) * pow(1. - r, 3.) * (1.8 + uPull * 4.);            // the bright heart of the door
  c += vec3(1., 0.85, 0.45) * smoothstep(0.82, 0.98, r) * (0.6 + 0.4 * sin(a * 9. + uTime * 3.)) * 1.4;  // a golden rim
  float spark = step(0.985, tt_hash(floor(vec2(a * 30., r * 18. - t * 3.)))) * (1. - r);
  c += vec3(1.) * spark * 3.;
  float alpha = smoothstep(1., 0.9, r) * uOpen;
  c = tt_fog(c * uOpen, vWP);
  gl_FragColor = vec4(c, alpha);
}`;

const GREEN = new THREE.Color('#5dff8f'), GOLD = new THREE.Color('#ffc050');
// x, z: where it stands; gy: the ground; face: the angle it faces (0 = towards +z); o: { scale, stone, bark }
export function buildPortal(root, cols, x, z, gy, face, o = {}) {
  const S = o.scale || 1, R = rng(o.seed || 7), parts = [], stone = [];
  const bark = o.bark || '#6e4e38', dark = o.barkDark || '#4a3326';
  const H = 10.5 * S, W = 4.2 * S;          // the ring's height and half-width
  // the dais: two round steps of old stone
  const d1 = new THREE.CylinderGeometry(7.2 * S, 7.8 * S, 0.8, 36); d1.translate(0, 0.1, 0); stone.push(tint(d1, o.stone || '#b7ad9c'));
  const d2 = new THREE.CylinderGeometry(5.6 * S, 6.0 * S, 0.5, 36); d2.translate(0, 0.65, 0); stone.push(tint(d2, o.stone2 || '#cfc5b2'));
  // (on sloping ground: a skirt of stone under the dais, down into the hillside)
  if (o.skirt) { const sk = new THREE.CylinderGeometry(7.75 * S, 8.5 * S, o.skirt, 36, 1, true); sk.translate(0, -0.3 - o.skirt / 2 + 0.05, 0); stone.push(tint(sk, o.stone3 || '#968c7b')); }
  cols.cyl(x, z, 7.6 * S, gy - (o.skirt || 2), gy + 0.5, { shelf: true }); cols.cyl(x, z, 5.8 * S, gy - 2, gy + 0.9, { shelf: true });
  // the ring: two roots rising from the dais and curving in to meet in a pointed arch
  const arch = (side) => {
    const pts = [];
    for (let k = 0; k <= 18; k++) {
      const t = k / 18, a = t * Math.PI / 2;
      pts.push([side * W * Math.cos(a) * (1 + 0.06 * Math.sin(t * 9)), 0.8 + (H - 0.8) * Math.sin(a) + Math.sin(t * Math.PI) * 0.6 * S, Math.sin(t * 7 + side) * 0.25 * S, (0.75 - t * 0.35) * S]);
    }
    return pts;
  };
  for (const side of [-1, 1]) {
    parts.push(tint(tubeGeo(arch(side), 9), bark));
    // a thinner root winding round the big one
    const p = arch(side).map(([px, py, pz, r], k) => { const a = k * 0.9 + side; return [px + Math.cos(a) * r * 1.05, py, pz + Math.sin(a) * r * 1.05, r * 0.38]; });
    parts.push(tint(tubeGeo(p, 6), dark));
    // feet spreading over the dais
    for (let q = 0; q < 3; q++) {
      const a = (q - 1) * 0.7 + (side > 0 ? 0 : Math.PI), L = (1.8 + R() * 1.2) * S;
      parts.push(tint(tubeGeo([[side * W, 1.3, 0, 0.55 * S], [side * W + Math.cos(a) * L * 0.6, 0.95, Math.sin(a) * L * 0.6, 0.35 * S], [side * W + Math.cos(a) * L, 0.75, Math.sin(a) * L, 0.08]], 6), bark));
    }
    cols.cyl(x + Math.cos(face) * side * W, z - Math.sin(face) * side * W, 0.75 * S, gy, gy + H);
  }
  // little leaves and buds along the ring
  for (let q = 0; q < 26; q++) {
    const side = q % 2 ? 1 : -1, t = R() * 0.95, a = t * Math.PI / 2, px = side * W * Math.cos(a), py = 0.8 + (H - 0.8) * Math.sin(a);
    const g = new THREE.SphereGeometry((0.28 + R() * 0.25) * S, 6, 4); g.scale(1.6, 0.5, 1); g.rotateZ(R() * TAU); g.translate(px + (R() - 0.5) * 0.8, py + (R() - 0.5) * 0.6, (R() - 0.5) * 0.9);
    parts.push(tint(g, R() < 0.3 ? (o.leafB || '#ffd86b') : (o.leafA || '#7fd85a')));
  }
  const group = new THREE.Group(); group.position.set(x, gy, z); group.rotation.y = face; root.add(group);
  const wood = new THREE.Mesh(merge(parts), worldMat({ vc: true, wrap: 0.5, leaf: true })); wood.castShadow = true; group.add(wood);
  const dais = new THREE.Mesh(merge(stone), worldMat({ vc: true, wrap: 0.3 })); dais.receiveShadow = true; dais.castShadow = true; group.add(dais);
  // runes round the dais: violet while asleep, green when awake
  const rg = [];
  for (let q = 0; q < 12; q++) { const a = q / 12 * TAU, g = new THREE.BoxGeometry(0.16 * S, 0.06, 0.7 * S); g.rotateY(-a); g.translate(Math.cos(a) * 6.6 * S, 0.52, Math.sin(a) * 6.6 * S); rg.push(g.toNonIndexed()); }
  const runeMat = glowMat('#8a4dff', { k: 1.4 }), runes = new THREE.Mesh(merge(rg), runeMat); group.add(runes);
  // the door of light
  const u = { uOpen: { value: 0 }, uPull: { value: 0 }, uGold: { value: o.gold || 0 }, uTint: { value: new THREE.Color(o.tint || '#5dff8f') } };
  const dg = new THREE.CircleGeometry(1, 64); dg.scale(W * 0.93, (H - 0.9) * 0.53, 1); dg.translate(0, 0.9 + (H - 0.9) * 0.5, 0);
  // (uv stays a plain 0..1 square over the oval)
  const door = new THREE.Mesh(dg, new THREE.ShaderMaterial({ vertexShader: DOOR_VS, fragmentShader: DOOR_FS, uniforms: Object.assign({}, U, u), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  door.renderOrder = 4; door.visible = false; group.add(door);
  // (its light runs out softly round the edge)
  const hg = new THREE.RingGeometry(W * 0.9, W * 1.4, 48, 5), hc = [], hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const k = Math.pow(1 - Math.min(1, Math.max(0, (Math.hypot(hp.getX(i), hp.getY(i)) / W - 0.9) / 0.5)), 1.8); hc.push(k, k, k); } hg.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3));
  const halo = new THREE.Mesh(hg, glowMat('#5dff8f', { k: 0.8, add: true, opacity: 0.0, double: true, vc: true }));
  halo.scale.set(1, (H - 0.9) * 0.53 / W, 1); halo.position.y = 0.9 + (H - 0.9) * 0.5; halo.visible = false; group.add(halo);
  const front = new THREE.Vector3(Math.sin(face), 0, Math.cos(face));
  const centre = new THREE.Vector3(x, gy + 0.9 + (H - 0.9) * 0.5, z);
  const P = {
    x, z, gy, face, front, centre, group, door, halo, runes, u, open: 0, want: 0, t: 0, H, W, S,
    // where to stand to use it (in front of it, on the dais)
    stand: { x: x + front.x * 3.2 * S, z: z + front.z * 3.2 * S },
    gold(k) { u.uGold.value = k; this.apply(); },
    setOpen(on, instant) { this.want = on ? 1 : 0; if (instant) { this.open = this.want; this.apply(); } },
    apply() {
      const k = this.open; u.uOpen.value = k; door.visible = halo.visible = k > 0.01;
      halo.material.opacity = k * 0.35;
      runeMat.color.set(k > 0.5 ? '#6dff9a' : o.sleep || '#8a4dff').lerp(GOLD, k * u.uGold.value).multiplyScalar(1.2 + k * 1.6); halo.material.color.copy(GREEN).lerp(GOLD, u.uGold.value).multiplyScalar(0.7);
    },
    update(dt, fx, near) {
      this.t += dt;
      if (this.open !== this.want) { this.open = this.want > this.open ? Math.min(this.want, this.open + dt * 0.6) : Math.max(this.want, this.open - dt * 1.5); this.apply(); }
      // motes of light drift into the door
      if (fx && this.open > 0.5 && near) {
        this.motes = (this.motes || 0) + dt * 16;
        while (this.motes >= 1) {
          this.motes -= 1;
          const a = Math.random() * TAU, r = (W + 2 + Math.random() * 4) * 1, sx = Math.cos(a) * r, sy = Math.sin(a) * r * 0.9;
          const px = x + Math.cos(face) * sx + front.x * (Math.random() - 0.5) * 3, pz = z - Math.sin(face) * sx + front.z * (Math.random() - 0.5) * 3, py = centre.y + sy;
          fx.one(Math.random() < 0.25 ? 'gold' : 'magic', px, py, pz, (centre.x - px) * 0.55, (centre.y - py) * 0.55, (centre.z - pz) * 0.55, { life: 1.8 });
        }
      }
    }
  };
  P.apply();
  return P;
}
