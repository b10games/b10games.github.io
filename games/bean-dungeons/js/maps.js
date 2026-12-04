// Dungeon maps. Every map is a chain of rooms joined by winding corridors: a safe start chamber, five arenas
// where the waves happen (the gates lock behind you) and a big boss arena at the end. Infinity Mode uses one
// huge arena. The walkable floor is a distance field on a grid, so walking, sliding along walls, projectiles
// and spawning all use the same data. Walls on the camera side (south) are kept low so they never hide you.
import { THREE, T, G, clamp, lerp, rng, fbm, rockGeo, place, tint, merge, fxLayer, TAU, toonGradient } from './engine.js';

export const MAPS = {
  crystal: { name: 'Crystal Cave', seed: 7, boss: 'titan', blurb: 'Glowing crystals, mushrooms and pink pools deep under the bean fields.',
    th: { bg: '#0b0918', fogN: 26, fogF: 66, hemi: ['#8088ff', '#2a1838', 1.05], sun: ['#c4ccff', 1.25],
      floor: ['#3a3358', '#4b4270', '#241e3a'], rock: ['#433b6c', '#2d2749', '#5a5190'], glow: ['#3ff0ff', '#b46bff', '#ff4fd8', '#6a8aff'],
      pool: ['#ff4fd8', '#7a2aff', '#ffd0f4'], mush: ['#3ff0ff', '#ff6fd8', '#b46bff'], stem: '#d8d0ec', mote: '#8ae8ff', walls: 'rock' } },
  forest: { name: 'Dark Forest', seed: 23, boss: 'rotroot', blurb: 'Twisted trees, swamp pools and fireflies. Something old lives in the roots.',
    th: { bg: '#060d0b', fogN: 24, fogF: 62, hemi: ['#7aa6a0', '#1a2414', 1.0], sun: ['#b8d4c8', 1.15],
      floor: ['#24301f', '#33422a', '#161f12'], rock: ['#3a3f46', '#262a30', '#4f5660'], glow: ['#9dff6a', '#3ff0c8', '#e8ff6a', '#b46bff'],
      pool: ['#7dff4a', '#1f6e2a', '#e0ffd0'], mush: ['#b46bff', '#7dff9a', '#3ff0ff'], stem: '#e6dcc4', mote: '#e8ff6a', walls: 'tree',
      trunk: '#3a2a22', leaf: ['#1f3a2a', '#2a4a30', '#163024'] } },
  lava: { name: 'Lava Caverns', seed: 37, boss: 'behemoth', blurb: 'Rivers of lava, burning rocks and heat everywhere. Watch your step.',
    th: { bg: '#140604', fogN: 26, fogF: 64, hemi: ['#ff9a7a', '#2a0e08', 0.9], sun: ['#ffc8a0', 1.2],
      floor: ['#2e1d1b', '#3d2622', '#1c100e'], rock: ['#45302c', '#2a1a18', '#5e403a'], glow: ['#ff7a1a', '#ffb43a', '#ff3a10', '#ffd23a'],
      pool: ['#ffb43a', '#ff3a10', '#fff0b0'], mush: ['#ff7a1a', '#ffd23a', '#ff4fd8'], stem: '#5a4a44', mote: '#ffb43a', walls: 'rock', lava: true } }
};
export const MAP_ORDER = ['crystal', 'forest', 'lava'];

const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; const t = L ? clamp(((px - ax) * dx + (pz - az) * dz) / L, 0, 1) : 0; return Math.hypot(px - ax - dx * t, pz - az - dz * t); };
export function ellipseSdf(R, x, z) {
  const dx = x - R.x, dz = z - R.z, k = Math.hypot(dx / R.rx, dz / R.rz);
  if (k < 1e-4) return Math.min(R.rx, R.rz);
  const gx = dx / (R.rx * R.rx * k), gz = dz / (R.rz * R.rz * k);
  return (1 - k) / Math.hypot(gx, gz);
}

// ---------- layout + distance field ----------
export function buildMap(id, mode = 'normal') {
  const M = MAPS[id], R = rng(M.seed * 31 + (mode === 'infinity' ? 999 : 1));
  const rooms = [], cors = [], obst = [], gates = [];
  if (mode === 'infinity') rooms.push({ x: 0, z: 0, rx: 20, rz: 16.5, kind: 'arena' });
  else {
    rooms.push({ x: 0, z: 0, rx: 9, rz: 8, kind: 'start' });
    let x = 0, z = 0;
    for (let i = 1; i <= 5; i++) { z -= 33 + R() * 5; x = clamp(x + (R() - 0.5) * 26, -18, 18); rooms.push({ x, z, rx: 12.5 + R() * 2.5, rz: 10.5 + R() * 1.5, kind: 'arena' }); }
    z -= 42; rooms.push({ x: x * 0.3, z, rx: 17.5, rz: 15, kind: 'boss' });
    for (let i = 0; i < rooms.length - 1; i++) {
      const A = rooms[i], B = rooms[i + 1], dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz);
      const off = (R() - 0.5) * 14, cx = (A.x + B.x) / 2 - dz / L * off, cz = (A.z + B.z) / 2 + dx / L * off, hw = 2.8 + R() * 0.5;
      const P = t => { const u = 1 - t; return [u * u * A.x + 2 * u * t * cx + t * t * B.x, u * u * A.z + 2 * u * t * cz + t * t * B.z]; };
      const pts = []; for (let k = 0; k <= 10; k++) pts.push(P(k / 10));
      cors.push({ a: i, b: i + 1, pts, hw });
      let tA = 0, tB = 1;
      for (let t = 0; t <= 1; t += 0.004) if (ellipseSdf(A, ...P(t)) < -0.6) { tA = t; break; }
      for (let t = 1; t >= 0; t -= 0.004) if (ellipseSdf(B, ...P(t)) < -0.6) { tB = t; break; }
      const mk = (t, room, side) => {
        const [gx, gz] = P(t), [hx, hz] = P(Math.min(1, t + 0.01)), d = Math.hypot(hx - gx, hz - gz) || 1, nx = (hx - gx) / d, nz = (hz - gz) / d;
        const half = hw + 0.9; gates.push({ x: gx, z: gz, nx, nz, ax: gx - nz * half, az: gz + nx * half, bx: gx + nz * half, bz: gz - nx * half, half, closed: false, k: 0, room, side });
        return gates.length - 1;
      };
      A.gOut = mk(tA, i, 'out'); B.gIn = mk(tB, i + 1, 'in');
    }
  }
  // pillars and pools inside the arenas
  const farFrom = (x, z, r) => obst.every(o => Math.hypot(o.x - x, o.z - z) > o.r + r + 2.6) && gates.every(g => Math.hypot(g.x - x, g.z - z) > r + 5.5);
  rooms.forEach((rm, i) => {
    if (rm.kind === 'start') return;
    if (rm.kind === 'boss') { for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; obst.push({ x: rm.x + Math.cos(a) * rm.rx * 0.62, z: rm.z + Math.sin(a) * rm.rz * 0.62, r: 1.5, kind: 'pillar' }); } return; }
    const pools = mode === 'infinity' ? 2 : (i % 2 === 0 ? 1 : 0), pillars = mode === 'infinity' ? 5 : 2 + ((R() * 3) | 0);
    for (let k = 0, tries = 0; k < pools + pillars && tries < 200; tries++) {
      const pool = k < pools, a = R() * TAU, f = 0.3 + R() * 0.4, x = rm.x + Math.cos(a) * rm.rx * f, z = rm.z + Math.sin(a) * rm.rz * f, r = pool ? 2.1 + R() * 0.9 : 0.9 + R() * 0.6;
      if (Math.hypot(x - rm.x, z - rm.z) < 4.5 + r || !farFrom(x, z, r)) continue;
      obst.push({ x, z, r, kind: pool ? 'pool' : 'pillar', room: i }); k++;
    }
  });
  // the grid: positive = free floor (distance to the nearest wall), negative = inside rock
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const r of rooms) { x0 = Math.min(x0, r.x - r.rx); x1 = Math.max(x1, r.x + r.rx); z0 = Math.min(z0, r.z - r.rz); z1 = Math.max(z1, r.z + r.rz); }
  for (const c of cors) for (const [x, z] of c.pts) { x0 = Math.min(x0, x - c.hw); x1 = Math.max(x1, x + c.hw); z0 = Math.min(z0, z - c.hw); z1 = Math.max(z1, z + c.hw); }
  const pad = 10, step = 0.33; x0 -= pad; z0 -= pad; x1 += pad; z1 += pad;
  const nx = Math.ceil((x1 - x0) / step) + 1, nz = Math.ceil((z1 - z0) / step) + 1, F = new Float32Array(nx * nz).fill(-9);
  const box = (bx0, bz0, bx1, bz1, fn) => {
    const i0 = clamp(Math.floor((bx0 - x0) / step), 0, nx - 1), i1 = clamp(Math.ceil((bx1 - x0) / step), 0, nx - 1), j0 = clamp(Math.floor((bz0 - z0) / step), 0, nz - 1), j1 = clamp(Math.ceil((bz1 - z0) / step), 0, nz - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * nx + i, x0 + i * step, z0 + j * step);
  };
  for (const r of rooms) box(r.x - r.rx - 9, r.z - r.rz - 9, r.x + r.rx + 9, r.z + r.rz + 9, (k, x, z) => { const v = ellipseSdf(r, x, z); if (v > F[k]) F[k] = v; });
  for (const c of cors) for (let s = 0; s < c.pts.length - 1; s++) {
    const [ax, az] = c.pts[s], [bx, bz] = c.pts[s + 1], m = c.hw + 9;
    box(Math.min(ax, bx) - m, Math.min(az, bz) - m, Math.max(ax, bx) + m, Math.max(az, bz) + m, (k, x, z) => { const v = c.hw - segDist(x, z, ax, az, bx, bz); if (v > F[k]) F[k] = v; });
  }
  for (const o of obst) box(o.x - o.r - 6, o.z - o.r - 6, o.x + o.r + 6, o.z + o.r + 6, (k, x, z) => { const v = Math.hypot(x - o.x, z - o.z) - o.r; if (v < F[k]) F[k] = v; });

  const sample = (x, z) => {
    const fx = (x - x0) / step, fz = (z - z0) / step;
    if (fx < 0 || fz < 0 || fx >= nx - 1 || fz >= nz - 1) return -9;
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * nx + i;
    return (F[k] * (1 - u) + F[k + 1] * u) * (1 - v) + (F[k + nx] * (1 - u) + F[k + nx + 1] * u) * v;
  };
  const grad = (x, z, out = [0, 0]) => { const h = step, gx = sample(x + h, z) - sample(x - h, z), gz = sample(x, z + h) - sample(x, z - h), L = Math.hypot(gx, gz) || 1; out[0] = gx / L; out[1] = gz / L; return out; };
  const g2 = [0, 0];
  // push a circle (x, z, radius) out of walls, pillars and closed gates
  const collide = (p, r) => {
    for (let it = 0; it < 3; it++) { const f = sample(p.x, p.z); if (f >= r) break; grad(p.x, p.z, g2); p.x += g2[0] * (r - f); p.z += g2[1] * (r - f); }
    for (const g of gates) {
      if (g.k < 0.5) continue;
      const d = segDist(p.x, p.z, g.ax, g.az, g.bx, g.bz), m = r + 0.35;
      if (d < m) { const side = (p.x - g.x) * g.nx + (p.z - g.z) * g.nz >= 0 ? 1 : -1; p.x += g.nx * side * (m - d); p.z += g.nz * side * (m - d); }
    }
    return p;
  };
  // is the straight line free (for projectiles and dashes)? returns the last free fraction 0..1
  const ray = (ax, az, bx, bz, r = 0.2) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.25));
    for (let i = 1; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (sample(x, z) < r || gateBlocks(x, z, r)) return (i - 1) / n; }
    return 1;
  };
  const gateBlocks = (x, z, r) => gates.some(g => g.k >= 0.5 && segDist(x, z, g.ax, g.az, g.bx, g.bz) < r + 0.35);
  // spawn points for a wave in room i, away from the players
  const spawnPts = (i, n, avoid = [], rr = R) => {
    const rm = rooms[i], out = [];
    for (let tries = 0; out.length < n && tries < n * 40; tries++) {
      const a = rr() * TAU, f = 0.45 + rr() * 0.47, x = rm.x + Math.cos(a) * rm.rx * f, z = rm.z + Math.sin(a) * rm.rz * f;
      if (sample(x, z) < 1.1) continue;
      if (avoid.some(p => Math.hypot(p.x - x, p.z - z) < 6.5)) continue;
      if (out.some(p => Math.hypot(p.x - x, p.z - z) < 1.6)) continue;
      out.push({ x, z });
    }
    while (out.length < n) out.push({ x: rm.x + (rr() - 0.5) * rm.rx, z: rm.z + (rr() - 0.5) * rm.rz });
    return out;
  };
  const roomAt = (x, z, m = 0) => rooms.findIndex(r => ellipseSdf(r, x, z) > m);
  const start = mode === 'infinity' ? { x: 0, z: 3 } : { x: 0, z: 2 };
  return { id, mode, name: M.name, th: M.th, seed: M.seed, boss: M.boss, rooms, cors, obst, gates, grid: { x0, z0, step, nx, nz, F }, sample, grad, collide, ray, gateBlocks, spawnPts, roomAt, start };
}

// ---------- visuals ----------
const POOL_VS = `varying vec2 vP; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const POOL_FS = `uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform float time; varying vec2 vP; varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){
  float r = length(vUv - 0.5) * 2.;
  vec2 p = vP * 0.55;
  float a = n(p + vec2(time * 0.35, time * 0.2)) * 0.6 + n(p * 2.3 - vec2(time * 0.5, -time * 0.3)) * 0.4;
  float veins = smoothstep(0.42, 0.5, a) * smoothstep(0.6, 0.5, a);
  vec3 col = mix(c1, c0, smoothstep(0.25, 0.85, a));
  col += c2 * veins * 0.9;
  col = mix(col, c2, smoothstep(0.86, 0.97, r) * 0.8);
  gl_FragColor = vec4(col * 1.15, smoothstep(1., 0.94, r));
}`;
const GATE_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const GATE_FS = `uniform vec3 col; uniform float time; uniform float k; varying vec2 vUv;
void main(){ float s = fract(vUv.x * 6. - time * 0.8) ; float st = smoothstep(0.0, 0.1, s) * smoothstep(0.5, 0.35, s);
  float edge = smoothstep(0.75, 1., vUv.y) + smoothstep(0.25, 0., vUv.y) * 0.6;
  float a = (0.18 + st * 0.35 + edge * 0.5) * (1. - vUv.y * 0.65) * k;
  gl_FragColor = vec4(col * (1.2 + st), a); }`;

function crystalGeo(R, h, r, col, lean) {
  const c = new THREE.Color(col), base = c.clone().multiplyScalar(0.3), tip = c.clone().lerp(new THREE.Color('#ffffff'), 0.45);
  const g = merge([place(new THREE.CylinderGeometry(r * 0.85, r, h, 6, 1).toNonIndexed(), 0, h / 2, 0), place(new THREE.ConeGeometry(r * 0.85, r * 2.2, 6, 1).toNonIndexed(), 0, h + r * 1.1, 0)].map(x => { if (x.attributes.uv) x.deleteAttribute('uv'); return x; }));
  const p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), top = h + r * 2.2, cc = new THREE.Color();
  for (let i = 0; i < n; i++) { cc.copy(base).lerp(tip, Math.pow(clamp(p.getY(i) / top, 0, 1), 0.8)); a.set([cc.r, cc.g, cc.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.rotateZ(lean[0]); g.rotateX(lean[1]);
  return g;
}
function colorRock(g, c0, c1, c2, R) {
  const p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), A = new THREE.Color(c0), B = new THREE.Color(c1), C = new THREE.Color(c2), cc = new THREE.Color();
  g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y;
  for (let i = 0; i < n; i += 3) {     // flat shaded: one colour per face
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, t = (y - y0) / (y1 - y0 || 1);
    cc.copy(B).lerp(A, clamp(t * 1.3, 0, 1)); if (t > 0.72) cc.lerp(C, (t - 0.72) * 1.6); cc.multiplyScalar(0.9 + R() * 0.2);
    for (let k = 0; k < 3; k++) a.set([cc.r, cc.g, cc.b], (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

// see-through walls: rock between the camera and your bean is cut away with a soft dithered edge
export const CUT = { p: { value: new THREE.Vector3() }, q: { value: new THREE.Vector3() }, c: { value: new THREE.Vector3() }, r: { value: 0 }, k: { value: 0 } };   // p, q: what must stay visible; k: the cut widens toward the camera (films)
function cutMat() {
  const m = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: toonGradient() });
  m.onBeforeCompile = sh => {
    sh.uniforms.uCutP = CUT.p; sh.uniforms.uCutQ = CUT.q; sh.uniforms.uCutC = CUT.c; sh.uniforms.uCutR = CUT.r; sh.uniforms.uCutK = CUT.k;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCutW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvCutW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vCutW; uniform vec3 uCutP; uniform vec3 uCutQ; uniform vec3 uCutC; uniform float uCutR; uniform float uCutK;
float cutLine(vec3 P) {
  vec3 d = P - uCutC; float L = length(d); vec3 n = d / max(L, 0.001); vec3 q = vCutW - uCutC; float t = dot(q, n);
  if (t <= 0.0 || t >= L - 0.9) return 0.0;
  float rr = uCutR + (L - t) * uCutK;
  return smoothstep(rr, rr * 0.5, length(q - n * t));
}`)
      .replace('void main() {', `void main() {
  if (uCutR > 0.0) {
    float k = max(cutLine(uCutP), cutLine(uCutQ)) * smoothstep(0.0, 0.35, vCutW.y);
    float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (k > ign * 0.92 + 0.04) discard;
  }`);
  };
  m.customProgramCacheKey = () => 'cutwall';
  return m;
}

export function buildMapScene(map, scene, gfx) {
  const th = map.th, R = rng(map.seed * 131 + 7), grp = new THREE.Group(); scene.add(grp);
  scene.background = new THREE.Color(th.bg); scene.fog = new THREE.Fog(th.bg, th.fogN, th.fogF);
  const { x0, z0, step, nx, nz, F } = map.grid, S = map.sample, anchors = [], decor = gfx.decor ?? 1;
  const chunks = new Map(), chunk = (z, kind) => { const k = kind + ':' + Math.floor(z / 26); if (!chunks.has(k)) chunks.set(k, []); return chunks.get(k); };
  const gr = [0, 0];

  // floor: a grid mesh over everything near the walkable area, coloured with noise
  {
    const fs = 1.0, fx0 = x0, fz0 = z0, fnx = Math.ceil((nx * step) / fs), fnz = Math.ceil((nz * step) / fs);
    const pos = [], col = [], idx = [], vid = new Int32Array((fnx + 1) * (fnz + 1)).fill(-1);
    const cA = new THREE.Color(th.floor[0]), cB = new THREE.Color(th.floor[1]), cD = new THREE.Color(th.floor[2]), cc = new THREE.Color(), pc = new THREE.Color(th.pool[0]);
    const vert = (i, j) => {
      const k = j * (fnx + 1) + i; if (vid[k] >= 0) return vid[k];
      const x = fx0 + i * fs, z = fz0 + j * fs, f = S(x, z), n = fbm(x * 0.13, z * 0.13, 3);
      cc.copy(cA).lerp(cB, clamp((n - 0.35) * 2.2, 0, 1)); cc.lerp(cD, clamp(1 - f / 2.2, 0, 1) * 0.8);
      for (const o of map.obst) if (o.kind === 'pool') { const d = Math.hypot(x - o.x, z - o.z) - o.r; if (d < 2.5) cc.lerp(pc, clamp(1 - d / 2.5, 0, 1) * 0.28); }
      pos.push(x, (fbm(x * 0.4 + 9, z * 0.4, 2) - 0.5) * 0.12 - (f < -0.5 ? 0.15 : 0), z); col.push(cc.r, cc.g, cc.b);
      return (vid[k] = pos.length / 3 - 1);
    };
    for (let j = 0; j < fnz; j++) for (let i = 0; i < fnx; i++) {
      const x = fx0 + i * fs, z = fz0 + j * fs;
      if (Math.max(S(x, z), S(x + fs, z), S(x, z + fs), S(x + fs, z + fs)) < -2.8) continue;
      const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1);
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, T('#ffffff', { vc: true })); m.receiveShadow = true; grp.add(m);
  }

  // walls: rocks (or trees) along the edge of the walkable area. South-facing (towards the camera) stays low.
  const used = new Set(), crystalSpots = [];
  const wallPiece = (x, z, nX, nZ, outer) => {
    const south = nZ < -0.42, Rk = R();     // the floor is north of this piece: it stands between the camera and the room
    if (th.walls === 'tree' && (outer || (!south && Rk < 0.55))) {
      if (south) return;
      const h = 3.2 + R() * 2.6, tr = 0.32 + R() * 0.2, L = chunk(z, 'w');
      L.push(colorRock(place(new THREE.CylinderGeometry(tr * 0.7, tr * 1.25, h, 7, 2).toNonIndexed(), x, h / 2, z, (R() - 0.5) * 0.15, R() * 6, (R() - 0.5) * 0.15), th.trunk, '#1e1410', '#4a382c', R));
      for (let k = 0; k < 3; k++) { const cr = 1.5 + R() * 1.1; L.push(colorRock(place(rockGeo(cr, (R() * 9999) | 0, 1, 0.75), x + (R() - 0.5) * 1.6, h + (R() - 0.2) * 1.2, z + (R() - 0.5) * 1.6 - 0.5), th.leaf[k % 3], th.leaf[2], th.leaf[1], R)); }
      return;
    }
    const r = outer ? 2.0 + R() * 1.4 : 1.2 + R() * 1.3, sq = south ? 0.32 + R() * 0.22 : outer ? 1.7 + R() * 1.3 : 1.05 + R() * 1.0;
    const px = x - nX * r * 0.45, pz = z - nZ * r * 0.45, L = chunk(pz, 'w');
    const g = rockGeo(r, (R() * 99999) | 0, outer && gfx.decor < 0.6 ? 0 : 1, sq); place(g, px, r * sq * 0.42, pz, 0, R() * TAU, 0);
    L.push(colorRock(g, outer ? th.rock[1] : th.rock[0], th.rock[1], th.rock[2], R));
    if (!south && !outer && R() < 0.3 * decor) crystalSpots.push([x + nX * 0.35, z + nZ * 0.35, 0.9 + R() * 0.5]);
  };
  const cell = 1.9;
  for (let j = 0; j < nz; j += 2) for (let i = 0; i < nx; i += 2) {
    const f = F[j * nx + i]; if (f > -0.15 || f < -1.3) continue;
    const x = x0 + i * step, z = z0 + j * step, key = Math.floor(x / cell) + ',' + Math.floor(z / cell);
    if (used.has(key)) continue; used.add(key);
    map.grad(x, z, gr); wallPiece(x, z, gr[0], gr[1], false);
  }
  const used2 = new Set();
  for (let j = 0; j < nz; j += 3) for (let i = 0; i < nx; i += 3) {
    const f = F[j * nx + i]; if (f > -2.6 || f < -4.2) continue;
    const x = x0 + i * step, z = z0 + j * step, key = Math.floor(x / 3.2) + ',' + Math.floor(z / 3.2);
    if (used2.has(key) || R() > 0.55 + decor * 0.45) continue; used2.add(key);
    map.grad(x, z, gr); if (gr[1] < -0.42) continue;
    wallPiece(x, z, gr[0], gr[1], true);
  }
  // pillars and pools inside rooms
  const pools = [];
  for (const o of map.obst) {
    const L = chunk(o.z, 'w');
    if (o.kind === 'pillar') {
      if (th.walls === 'tree') {     // a dead twisted tree stump with glowing fungus
        const h = 2.6 + R() * 1.4;
        L.push(colorRock(place(new THREE.CylinderGeometry(o.r * 0.55, o.r * 0.95, h, 8, 3).toNonIndexed(), o.x, h / 2, o.z, 0, R() * 3, 0), th.trunk, '#1e1410', '#4a382c', R));
        for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + R(); L.push(colorRock(place(new THREE.CylinderGeometry(0.12, 0.3, o.r * 1.6, 5, 1).toNonIndexed(), o.x + Math.cos(a) * o.r * 0.9, 0.2, o.z + Math.sin(a) * o.r * 0.9, Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2), th.trunk, '#1e1410', '#4a382c', R)); }
        crystalSpots.push([o.x, o.z + o.r * 0.6, 0.7, h * 0.6]);
      } else {
        const g = rockGeo(o.r * 1.05, (R() * 99999) | 0, 1, 0.95 + R() * 0.3); place(g, o.x, o.r * 0.42, o.z, 0, R() * TAU, 0);
        L.push(colorRock(g, th.rock[0], th.rock[1], th.rock[2], R));
        for (let k = 0; k < 2; k++) { const a = R() * TAU, rr = o.r * (0.4 + R() * 0.2), g2 = rockGeo(rr, (R() * 99999) | 0, 0, 0.8); place(g2, o.x + Math.cos(a) * o.r * 0.95, rr * 0.3, o.z + Math.sin(a) * o.r * 0.95, 0, R() * 6, 0); L.push(colorRock(g2, th.rock[0], th.rock[1], th.rock[2], R)); }
        crystalSpots.push([o.x + (R() - 0.5) * o.r * 0.6, o.z + (R() - 0.5) * o.r * 0.6, 0.9, o.r * 0.9]);
      }
    } else {
      // glowing pool / swamp / lava with a ring of small rocks
      const m = new THREE.ShaderMaterial({ vertexShader: POOL_VS, fragmentShader: POOL_FS, transparent: true, depthWrite: false, fog: false,
        uniforms: { c0: { value: new THREE.Color(th.pool[0]) }, c1: { value: new THREE.Color(th.pool[1]) }, c2: { value: new THREE.Color(th.pool[2]) }, time: { value: 0 } } });
      const disc = new THREE.Mesh(new THREE.CircleGeometry(o.r + 0.5, 40), m); disc.rotation.x = -Math.PI / 2; disc.position.set(o.x, 0.04, o.z); disc.renderOrder = 1; grp.add(disc); pools.push(m);
      for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + R() * 0.3, rr = 0.35 + R() * 0.4, g = rockGeo(rr, (R() * 99999) | 0, 0, 0.6); place(g, o.x + Math.cos(a) * (o.r + 0.55), rr * 0.2, o.z + Math.sin(a) * (o.r + 0.55), 0, R() * 6, 0); L.push(colorRock(g, th.rock[0], th.rock[1], th.rock[2], R)); }
      anchors.push({ x: o.x, y: 1.2, z: o.z, col: new THREE.Color(th.pool[0]), i: 7, d: o.r + 8, pool: o });
    }
  }
  // crystal clusters (glowing) along the walls and on pillars; they light the cave
  const cr = [];
  const glowAt = (x, z, s, y = 0) => {
    const c = th.glow[(R() * th.glow.length) | 0], n = 3 + ((R() * 4) | 0);
    for (let k = 0; k < n; k++) {
      const h = (0.5 + R() * 1.3) * s, r = (0.12 + R() * 0.12) * s, ox = (R() - 0.5) * 0.9 * s, oz = (R() - 0.5) * 0.9 * s;
      const g = crystalGeo(R, h, r, k === 0 ? c : (R() < 0.7 ? c : th.glow[(R() * th.glow.length) | 0]), [(R() - 0.5) * 0.9 + ox * 0.5, (R() - 0.5) * 0.9 + oz * 0.5]);
      g.translate(x + ox, y, z + oz); cr.push(g);
    }
    anchors.push({ x, y: y + 1.4, z: z + 0.6, col: new THREE.Color(c), i: 5 * s, d: 8 + 3 * s });
  };
  for (const [x, z, s, y] of crystalSpots) glowAt(x, z, s, y || 0);
  // a few free-standing clusters inside rooms near the walls
  for (let j = 0; j < nz; j += 4) for (let i = 0; i < nx; i += 4) {
    const f = F[j * nx + i]; if (f < 0.4 || f > 1.2 || R() > 0.018 * decor) continue;
    glowAt(x0 + i * step, z0 + j * step, 0.55 + R() * 0.3);
  }
  if (cr.length) { const m = new THREE.Mesh(merge(cr), G('#ffffff', { vc: true })); m.castShadow = false; grp.add(m); }

  // glowing mushrooms in little patches near the walls
  const stems = [], caps = [];
  for (let j = 0; j < nz; j += 3) for (let i = 0; i < nx; i += 3) {
    const f = F[j * nx + i]; if (f < 0.25 || f > 1.6 || R() > 0.03 * decor) continue;
    const cx = x0 + i * step, cz = z0 + j * step, n = 2 + ((R() * 4) | 0), mc = th.mush[(R() * th.mush.length) | 0];
    for (let k = 0; k < n; k++) {
      const s = 0.25 + R() * 0.45, x = cx + (R() - 0.5) * 1.4, z = cz + (R() - 0.5) * 1.4, h = s * 1.4;
      stems.push(tint(place(new THREE.CylinderGeometry(s * 0.14, s * 0.2, h, 6, 1), x, h / 2, z, (R() - 0.5) * 0.3, 0, (R() - 0.5) * 0.3), th.stem));
      const cg = tint(place(new THREE.SphereGeometry(s * 0.55, 10, 6, 0, TAU, 0, Math.PI / 2), x, h * 0.95, z, 0, 0, 0, 1, 0.6, 1), mc);
      const p = cg.attributes.position, cl = cg.attributes.color, w = new THREE.Color('#ffffff'), cc = new THREE.Color(mc);
      for (let q = 0; q < p.count; q++) { const t = clamp((p.getY(q) - h * 0.95) / (s * 0.33), 0, 1); const c = cc.clone().multiplyScalar(0.55 + t * 0.6).lerp(w, t * t * 0.3); cl.setXYZ(q, c.r, c.g, c.b); }
      caps.push(cg);
    }
    if (R() < 0.35) anchors.push({ x: cx, y: 0.8, z: cz, col: new THREE.Color(mc), i: 2.5, d: 5 });
  }
  if (stems.length) { const m = new THREE.Mesh(merge(stems), T('#ffffff', { vc: true })); grp.add(m); const c = new THREE.Mesh(merge(caps), G('#ffffff', { vc: true })); grp.add(c); }

  // pebbles and floor shards
  const peb = [];
  for (let k = 0; k < 900 * decor; k++) {
    const x = x0 + R() * nx * step, z = z0 + R() * nz * step, f = S(x, z); if (f < 0.3) continue;
    const r = 0.08 + R() * 0.22; peb.push(colorRock(place(rockGeo(r, k, 0, 0.6), x, r * 0.15, z, 0, R() * 6, 0), th.rock[0], th.rock[1], th.rock[2], R));
  }
  if (peb.length) grp.add(new THREE.Mesh(merge(peb), T('#ffffff', { vc: true })));

  // merge the wall chunks (separate meshes so the camera and shadow map can skip far ones)
  const wallMat = cutMat();
  for (const [k, L] of chunks) { if (!L.length) continue; const m = new THREE.Mesh(merge(L), wallMat); m.castShadow = true; m.receiveShadow = true; grp.add(m); }

  // gates: glowing crystal bars + an energy curtain that rise out of the floor when the room locks
  const gateViews = map.gates.map(g => {
    const o = new THREE.Group(); o.position.set(g.x, 0, g.z); o.rotation.y = Math.atan2(g.nx, g.nz); grp.add(o);
    const bars = new THREE.Group(); o.add(bars);
    const n = Math.round(g.half * 2 / 0.9), c = th.glow[0];
    const bg = [];
    for (let k = 0; k <= n; k++) { const x = -g.half + k * (g.half * 2 / n), h = 2.2 + (k % 2) * 0.6 + R() * 0.4; const cg = crystalGeo(R, h, 0.16, c, [(R() - 0.5) * 0.15, (R() - 0.5) * 0.15]); cg.translate(x, 0, 0); bg.push(cg); }
    bars.add(new THREE.Mesh(merge(bg), G('#ffffff', { vc: true })));
    const cm = new THREE.ShaderMaterial({ vertexShader: GATE_VS, fragmentShader: GATE_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { col: { value: new THREE.Color(c) }, time: { value: 0 }, k: { value: 0 } } });
    const cur = new THREE.Mesh(new THREE.PlaneGeometry(g.half * 2, 2.6), cm); cur.position.y = 1.3; fxLayer(cur); o.add(cur);
    bars.position.y = -3.4; o.visible = false;
    return { g, o, bars, cm };
  });

  // light anchors near each other merge into one, so the light pool has fewer, stronger spots
  const merged = [];
  for (const a of anchors) { const m = merged.find(b => Math.hypot(b.x - a.x, b.z - a.z) < 3.5 && !b.pool && !a.pool); if (m) { m.i = Math.max(m.i, a.i) * 1.08; } else merged.push(a); }

  let t = 0;
  return {
    grp, anchors: merged,
    update(dt) {
      t += dt;
      for (const m of pools) m.uniforms.time.value = t;
      for (const v of gateViews) {
        const k = v.g.k = clamp(v.g.k + (v.g.closed ? dt * 2.2 : -dt * 1.6), 0, 1);
        v.o.visible = k > 0.001; v.bars.position.y = -3.4 * (1 - k * k * (3 - 2 * k)); v.cm.uniforms.k.value = k; v.cm.uniforms.time.value = t;
      }
    },
    dispose() { grp.traverse(o => { if (o.geometry) o.geometry.dispose(); }); grp.removeFromParent(); }
  };
}
