// What moves over Neon City's streets: flying cars streaming along the avenues in lanes stacked above each
// other (headlights white, tail lights red, a glow of neon underneath), and the grav-lifts: columns of light
// on the sidewalks that carry Sprig up the side of a building and set it down on the roof.
import { THREE, TAU, clamp, smooth, merge, tint, worldMat, glowMat, U, GLSL_COMMON } from '../core/engine.js';
import { rng } from '../core/noise.js';
import * as T from './city_terrain.js';
import { TRACK_Y } from './city_places.js';

// ---------- flying cars ----------
const BODIES = [['#ff5aa8', '#2ad8ff'], ['#f4f6fa', '#a6ff4a'], ['#ffcc33', '#ff4a6a'], ['#5a6cff', '#ff3fb4'], ['#2a2c38', '#2ff0ff'], ['#3ad6a0', '#ffe14a']];
function carGeo(body, under) {
  const parts = [], glow = [];
  const add = (g, c, k) => { tint(g, c); const n = g.attributes.position.count; g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1)); parts.push(g); };
  const b = new THREE.BoxGeometry(2.3, 0.75, 4.8); b.translate(0, 0, 0);
  // (a wedge: the nose lower than the tail)
  { const p = b.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0 && p.getY(i) > 0) p.setY(i, p.getY(i) - 0.25); }
  add(b, body, 0);
  const cab = new THREE.BoxGeometry(1.8, 0.62, 2.3); cab.translate(0, 0.62, -0.35); add(cab, '#18203a', 0);
  for (const s of [-1, 1]) { const f = new THREE.BoxGeometry(0.16, 0.3, 2.2); f.translate(s * 1.25, 0.1, -1.4); add(f, body, 0); }
  const ug = new THREE.BoxGeometry(2.0, 0.08, 4.1); ug.translate(0, -0.42, 0); add(ug, under, 1.2);
  for (const s of [-1, 1]) {
    const t = new THREE.BoxGeometry(0.55, 0.16, 0.08); t.translate(s * 0.75, 0.1, -2.42); add(t, '#ff2a3c', 1.4);
    const h = new THREE.BoxGeometry(0.5, 0.14, 0.08); h.translate(s * 0.72, -0.05, 2.42); add(h, '#f4f8ff', 1.6);
  }
  return merge(parts);
}
export function buildTraffic(scene) {
  const R = rng(4404), lanes = [];
  const ave = (k) => ((k % 3) + 3) % 3 === 0;
  for (let k = -18; k <= 18; k++) {
    if (!ave(k)) continue;
    const x = T.GX0 + k * T.GRID, z = T.GZ0 + k * T.GRID;
    for (const [y, d] of [[40, 1], [46, -1], [70, 1], [76, -1], [104, 1]]) {
      if (Math.abs(x) < T.HALF - 120) lanes.push({ axis: 'z', c: x + d * 3.6, y: y + (Math.abs(y - TRACK_Y) < 8 ? 10 : 0), d });
      if (Math.abs(z) < T.HALF - 120) lanes.push({ axis: 'x', c: z + d * 3.6, y: y + 3, d });
    }
  }
  const cars = [];
  for (const L of lanes) { const n = 2 + Math.floor(R() * 2); for (let i = 0; i < n; i++) cars.push({ L, s: (R() * 2 - 1) * T.HALF, v: 24 + R() * 22, ph: R() * TAU, kind: Math.floor(R() * BODIES.length) }); }
  const mat = worldMat({ vc: true, glow: true, wrap: 0.5, rim: 0.7 });
  const meshes = BODIES.map(([b, u], i) => {
    const list = cars.filter(c => c.kind === i), m = new THREE.InstancedMesh(carGeo(b, u), mat, Math.max(1, list.length));
    m.frustumCulled = false; m.count = list.length; scene.add(m); return { m, list };
  });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  let t = 0;
  const update = (dt) => {
    t += dt;
    for (const { m, list } of meshes) {
      for (let i = 0; i < list.length; i++) {
        const c = list[i], L = c.L, lim = T.HALF - 100;
        c.s += c.v * L.d * dt; if (c.s > lim) c.s -= lim * 2; if (c.s < -lim) c.s += lim * 2;
        const fade = smooth(lim, lim - 80, Math.abs(c.s)), y = L.y + Math.sin(t * 1.3 + c.ph) * 0.35;
        if (L.axis === 'z') { v.set(L.c, y, c.s); e.set(0, L.d > 0 ? 0 : Math.PI, Math.sin(t * 0.7 + c.ph) * 0.04); }
        else { v.set(c.s, y, L.c); e.set(0, L.d > 0 ? Math.PI / 2 : -Math.PI / 2, Math.sin(t * 0.7 + c.ph) * 0.04); }
        q.setFromEuler(e); m4.compose(v, q, s.setScalar(Math.max(0.001, fade))); m.setMatrixAt(i, m4);
      }
      m.instanceMatrix.needsUpdate = true;
    }
  };
  update(0);
  return { cars, lanes, update };
}

// ---------- grav-lifts ----------
const LIFT_VS = `varying vec2 vUv; varying vec3 vWP; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const LIFT_FS = `uniform float uH; uniform vec3 uCol; varying vec2 vUv; varying vec3 vWP;
${GLSL_COMMON}
void main(){
  float y = vUv.y * uH;
  float rings = smoothstep(0.75, 1.0, fract(y * 0.22 - uTime * 0.9)) * 0.9;
  float streak = smoothstep(0.6, 1.0, tt_noise(vec2(vUv.x * 18., y * 0.05 - uTime * 0.7)));
  float fade = smoothstep(0., 0.04, vUv.y) * smoothstep(1., 0.9, vUv.y);
  float k = (0.16 + rings * 0.55 + streak * 0.25) * fade * (0.6 + uNight * 0.6);
  gl_FragColor = vec4(uCol * 1.6, k);
}`;
export function buildLifts(scene, plan, extra = []) {
  const R = rng(515), lifts = [];
  // tall buildings near the places people go, with a facade looking onto a street
  const want = [[T.P.plaza.x, T.P.plaza.z, 3], [180, -380, 2], [-420, -420, 1], [120, -900, 2], [T.P.market.x, T.P.market.z, 1], [700, 300, 1], [-260, 330, 1], [560, -1150, 1]];
  const used = new Set();
  for (const [wx, wz, n] of want) {
    const near = plan.filter(b => !used.has(b) && b.parts[0].y1 - b.gy > 30 && b.parts[0].y1 - b.gy < 140 && b.gy === 0).map(b => [b, Math.hypot(b.x - wx, b.z - wz)]).sort((a, b) => a[1] - b[1]);
    let got = 0;
    for (const [b] of near) {
      if (got >= n) break;
      const p = b.parts[0];
      // the side that faces a street: a point a little out from the middle of the side is on the street
      for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]].sort(() => R() - 0.5)) {
        const fx = p.x + sx * p.hx, fz = p.z + sz * p.hz, out = 2.6, lx = fx + sx * out, lz = fz + sz * out;
        const g = T.grid(fx + sx * 9, fz + sz * 9);
        if (!(g.dx < g.wx || g.dz < g.wz) || !T.cityGround(lx, lz)) continue;
        if (lifts.some(L => Math.hypot(L.x - lx, L.z - lz) < 120)) break;
        lifts.push({ x: lx, z: lz, r: 1.7, y0: 0, roof: p.y1, top: p.y1 + 2.6, push: [-sx, -sz] });
        used.add(b); got++; break;
      }
    }
  }
  for (const L of extra) lifts.push(L);
  // their columns of light, a ring on the ground and one at the top
  const rings = [];
  for (const L of lifts) {
    const h = L.top + 3 - L.y0, g = new THREE.CylinderGeometry(L.r, L.r, h, 20, 1, true); g.translate(0, h / 2, 0);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: LIFT_VS, fragmentShader: LIFT_FS, uniforms: Object.assign({ uH: { value: h }, uCol: { value: new THREE.Color('#5effc8') } }, U), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.AdditiveBlending }));
    m.position.set(L.x, L.y0, L.z); m.renderOrder = 6; scene.add(m); L.mesh = m;
    for (const y of [L.y0 + 0.08, L.roof + 0.1]) { const t = new THREE.TorusGeometry(L.r + 0.15, 0.12, 6, 32); t.rotateX(Math.PI / 2); t.translate(L.x, y, L.z); rings.push(t); }
  }
  if (rings.length) scene.add(new THREE.Mesh(merge(rings), glowMat('#5effc8', { k: 2.4 })));
  return {
    lifts,
    // inside a lift's column: carried up; at the top, floated sideways until Sprig is well over the roof
    carryAt(x, y, z) {
      for (const L of lifts) {
        if (y > L.top + 1 || y < L.y0 - 1) continue;
        const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz);
        const along = dx * L.push[0] + dz * L.push[1], across = Math.abs(dx * L.push[1] - dz * L.push[0]);
        const out = y > L.roof + 0.2 && along > 0 && along < L.r + 4.5 && across < L.r + 0.6;
        if (d > L.r && !out) continue;
        // (fast up a tall tower, slowing near the roof, then a gentle float across it)
        const atTop = y > L.roof + 0.4, fast = clamp(10 + (L.roof - L.y0) * 0.08, 10, 22);
        return { vy: atTop ? 0.3 : y > L.roof - 6 ? 7 : fast, push: atTop ? [L.push[0] * 6, L.push[1] * 6] : [-dx * 2.5, -dz * 2.5], top: atTop };
      }
      return null;
    }
  };
}
