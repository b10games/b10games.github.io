// The island's edge: the sea wall with its railing, the Glass Sea all round, the Shield (a curtain of faint
// light standing in the sea that keeps the storms of Year 12,000 away, and the edge of where Sprig can go) and,
// far across the water, the other shores of the city, which can be seen but not reached.
import { THREE, TAU, merge, worldMat, GLSL_COMMON, U } from '../core/engine.js';
import { rng } from '../core/noise.js';
import * as T from './city_terrain.js';
import { chunked } from './city_build.js';
import { wallRibbon } from './city_places.js';
import { buildingMat, nightGlowMat, STYLES } from './city_mats.js';
import { KIND, NEONS } from './city_layout.js';

// where the Shield stands (Sprig can't go past it: see the player's limit, T.HALF + 150)
export const SHIELD = T.HALF + 148;
const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

// points round the coast: [x, z, nx, nz] with n pointing out to sea
function coastPts(N, inset = 0) {
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const a = i / N * TAU, ca = Math.cos(a), sa = Math.sin(a);
    const r = T.COAST / Math.pow(Math.pow(Math.abs(ca), T.COAST_P) + Math.pow(Math.abs(sa), T.COAST_P), 1 / T.COAST_P);
    let x = ca * r, z = sa * r;
    const gx = T.coastE(x + 0.5, z) - T.coastE(x - 0.5, z), gz = T.coastE(x, z + 0.5) - T.coastE(x, z - 0.5), gl = Math.hypot(gx, gz) || 1;
    const nx = gx / gl, nz = gz / gl;
    x -= nx * inset; z -= nz * inset;
    pts.push([x, z, nx, nz]);
  }
  return pts;
}

export function buildCoast(scene, cols, water) {
  // the sea wall
  const wall = new THREE.Mesh(wallRibbon(coastPts(3000), true, 0.02, -16.4, '#8c8a9c', '#2c2a3c'), worldMat({ vc: true, wrap: 0.4 }));
  wall.receiveShadow = true; scene.add(wall);
  // the railing along it: posts, a rail, and a strip of light that glows at night
  const P = coastPts(3600, 0.75), posts = [], rails = [], glow = [];
  const seg = (a, b, y0, y1, th, list, c) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.01 || L > 8) return;
    const g = new THREE.BoxGeometry(L + 0.04, y1 - y0, th); g.rotateY(-Math.atan2(dz, dx)); g.translate((a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2);
    const col = new THREE.Color(c), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); list.push(g.toNonIndexed());
  };
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1];
    seg(a, b, 0.98, 1.1, 0.12, rails, '#9a9cac');
    seg(a, b, 0.5, 0.56, 0.06, rails, '#7a7c8c');
    seg(a, b, 1.1, 1.14, 0.08, glow, '#ffffff');
    if (i % 2 === 0) { const g = new THREE.BoxGeometry(0.1, 1.1, 0.1); g.translate(a[0], 0.55, a[1]); posts.push(g); }
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L > 0.01 && L < 8) cols.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L / 2 + 0.05, 0.12, Math.atan2(dz, dx), 0, 1.1, { noCam: true });
  }
  const pg = merge(posts.map(g => { const n = g.attributes.position.count, arr = new Float32Array(n * 3).fill(0.42); g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); return g.toNonIndexed(); }));
  const rail = new THREE.Mesh(merge([...rails, pg]), worldMat({ vc: true, wrap: 0.4 })); rail.castShadow = true; scene.add(rail);
  scene.add(new THREE.Mesh(merge(glow), nightGlowMat('#5ef0ff', { k: 2.2, day: 0.2 })));
  // the Glass Sea: four sheets round the island (not over it: the Lowlines lie below the sea)
  const E = 9000, I = 1500, mid = (I + E) / 2, w = E - I;
  const sea = { shallow: '#2fb4c8', deep: '#103a7c', seg: 12 };
  water.sheet(mid, 0, w, E * 2, T.WATER_Y, sea); water.sheet(-mid, 0, w, E * 2, T.WATER_Y, sea);
  water.sheet(0, mid, I * 2, w, T.WATER_Y, sea); water.sheet(0, -mid, I * 2, w, T.WATER_Y, sea);
  const shield = buildShield(scene);
  const far = buildFarShores(scene);
  return { shield, far };
}

// ---------- the Shield: a lattice of faint light rising out of the sea, brighter at night ----------
const SH_VS = `varying vec3 vWP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SH_FS = `varying vec3 vWP;
${GLSL_COMMON}
float ttLat(float v, float w) { float f = abs(fract(v) - 0.5); return smoothstep(0.5 - w * 1.2 - 0.008, 0.5 - 0.008, f) * clamp(0.6 / (w * 30. + 0.6), 0.25, 1.); }
void main(){
  float along = abs(vWP.x) > abs(vWP.z) ? vWP.z : vWP.x, y = vWP.y;
  // three sets of lines make a lattice of triangles, 26 m across; it only shows where a slow wave of light
  // climbs through it, and as a bright seam where it meets the sea
  vec2 p = vec2(along, y) / 26.;
  float a = p.x, b = p.x * 0.5 + p.y * 0.866, c = p.x * 0.5 - p.y * 0.866;
  float lines = max(max(ttLat(a, fwidth(a)), ttLat(b, fwidth(b))), ttLat(c, fwidth(c)));
  float wave = pow(0.5 + 0.5 * sin(y * 0.018 - uTime * 0.35 + sin(along * 0.0021) * 2.5), 6.);
  float fade = smoothstep(300., 20., y) * smoothstep(-1., 1., y);
  float seam = exp(-max(y, 0.) / 2.5);
  float dist = length(vWP - cameraPosition);
  float k = (lines * (0.022 + wave * 0.2) + 0.008 + seam * 0.45) * fade * (0.25 + uNight * 0.75) * smoothstep(6000., 400., dist);
  gl_FragColor = vec4(vec3(0.32, 0.92, 1.0) * k, 1.);
}`;
function buildShield(scene) {
  const S = SHIELD, H = 340, g = [];
  for (const [x, z, ry] of [[S, 0, -Math.PI / 2], [-S, 0, Math.PI / 2], [0, S, Math.PI], [0, -S, 0]]) {
    const p = new THREE.PlaneGeometry(S * 2, H, 1, 1); p.translate(0, H / 2 - 2, 0); p.rotateY(ry); p.translate(x, 0, z); g.push(p);
  }
  const m = new THREE.Mesh(merge(g), new THREE.ShaderMaterial({ vertexShader: SH_VS, fragmentShader: SH_FS, uniforms: Object.assign({}, U), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));
  m.renderOrder = 7; m.frustumCulled = false; scene.add(m);
  return m;
}

// ---------- the far shores: towers on the other islands of the city, out past the Shield ----------
function buildFarShores(scene) {
  const R = rng(8080), items = [];
  const styles = ['glass', 'glass', 'panel', 'neon', 'spire', 'panel', 'glass'];
  const TINT = { glass: ['#3a5a8c', '#46628a', '#2c4c7a', '#5a6c9a'], panel: ['#d8d0c6', '#c8c8d2', '#e0d8cc', '#bcc4d0'], neon: ['#2c2c3e', '#362a42'], spire: ['#4c5c8e', '#5a5280'] };
  // shores in a ring 2.4 to 7 km out, in clusters with open sea between them
  for (let i = 0; i < 1400 && items.length < 900; i++) {
    const a = R() * TAU, cl = Math.pow(Math.sin(a * 4 + 0.7) * 0.5 + 0.5, 0.6);
    if (R() > 0.15 + cl * 0.85) continue;
    const d = 2400 + Math.pow(R(), 0.8) * 4600, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const style = styles[Math.floor(R() * styles.length)], K = KIND[style];
    const w = 18 + R() * 42, dd = 18 + R() * 42, h = (30 + Math.pow(R(), 2.2) * 420) * (0.7 + d / 9000);
    const tint = TINT[style][Math.floor(R() * TINT[style].length)];
    const neon = R() < 0.45 ? lin(NEONS[Math.floor(R() * NEONS.length)]) : [0, 0, 0];
    items.push({ x, y: -1, z, sx: w, sy: h, sz: dd, ry: R() * TAU, a: { aB: [STYLES[style], R(), K[0], K[1]], aTint: [...lin(tint), -1], aNeon: neon } });
  }
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
  const [m] = chunked(scene, box, buildingMat(), items, { attrs: { aB: 4, aTint: 4, aNeon: 3 }, one: true });
  m.frustumCulled = false;
  return { mesh: m, count: items.length };
}
