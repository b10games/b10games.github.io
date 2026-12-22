// The crown that Stormcrown is named after: a ring of crooked black spires leaning in over a level floor of
// wind-flattened grass, and at its edge, on a shoulder of rock, a nest as big as a house. Mournwing built it of
// everything her storm tore loose: ships' masts, bridge planks, kite frames, sailcloth, and a cradle of storm wool.
// While she fights a wall of storm wind runs round the floor (setWall). While she grieves it rains here, and nowhere
// else. When she is free again the rain stops, the lightning in the spires turns to daylight, and flowers come up.
import { THREE, U, GLSL_COMMON, worldMat, glowMat, tubeGeo, blobGeo, tint, merge, clamp, lerp, smooth, damp, TAU } from '../core/engine.js';
import { Kit } from './rest_props.js';
import * as T from './sky_terrain.js';

const V = THREE.Vector3, PI = Math.PI;
export const FLOOR_R = 34, WALL_H = 17;
// from the middle of the floor out to the nest: away from the island's middle, so the sky is behind it
const NEST_D = 45.5, OUT = Math.atan2(T.FLATS.crown[0] - T.BYID.storm.x, T.FLATS.crown[1] - T.BYID.storm.z);
export const CROWN = { x: T.FLATS.crown[0], z: T.FLATS.crown[1], nest: { x: T.FLATS.crown[0] + Math.sin(OUT) * NEST_D, z: T.FLATS.crown[1] + Math.cos(OUT) * NEST_D, face: OUT + PI } };

const FLAT_VS = 'varying vec3 vWP; varying vec2 vP; void main(){ vP = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
// the floor: grass pressed flat in one great whorl, scorched where lightning keeps striking
const FLOOR_FS = `uniform float uPure; uniform float uK; varying vec3 vWP; varying vec2 vP; ${GLSL_COMMON}
  void main(){ float r = length(vP), a = atan(vP.y, vP.x) + log(r + 2.) * 1.9;
    vec2 d = vec2(cos(a), sin(a)); float s = tt_noise(d * 11. + r * 0.05) * 0.55 + tt_noise(d * 27. + 9. + r * 0.09) * 0.45;
    float blot = tt_noise(vP * 0.16 + 3.), burn = smoothstep(0.62, 0.8, tt_noise(vP * 0.11 + 20.)) * (1. - uPure);
    vec3 storm = mix(vec3(0.075, 0.065, 0.13), vec3(0.30, 0.26, 0.44), s), own = mix(vec3(0.08, 0.24, 0.20), vec3(0.36, 0.62, 0.42), s);
    vec3 col = mix(mix(storm, own, uPure), vec3(0.03, 0.025, 0.05), burn * 0.8);
    float k = (0.35 + 0.5 * smoothstep(0.25, 0.75, s) + burn * 0.4) * (1. - smoothstep(24., ${(FLOOR_R + 2).toFixed(1)}, r)) * (0.75 + 0.25 * blot) * uK;
    vec3 sun = mix(vec3(0.34, 0.38, 0.5), uSunCol, clamp(uSunDir.y * 2., 0., 1.) * 0.75) * mix(1., 0.45, uNight);
    gl_FragColor = vec4(tt_fog(col * sun * 1.5, vWP), k); }`;
// the wall of wind: long streaks tearing round, thick at the foot, torn open at the top
const WALL_VS = 'varying vec3 vWP; varying vec2 vU; void main(){ vU = vec2(uv.x, position.y); vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const WALL_FS = `uniform float uK; uniform float uFlash; uniform float uDir; varying vec3 vWP; varying vec2 vU; ${GLSL_COMMON}
  const float C = ${(FLOOR_R * TAU).toFixed(2)};
  float layer(vec2 p, vec2 s){ return mix(tt_noise(p * s), tt_noise((p - vec2(C, 0.)) * s), smoothstep(C - 26., C, p.x)); }
  void main(){ float u = fract(vU.x * uDir + uTime * 0.085) * C, h = vU.y / ${WALL_H.toFixed(1)}, y = vU.y - u * 0.06;
    float a = layer(vec2(u, y), vec2(0.075, 0.75)), b = layer(vec2(u, y + 40.), vec2(0.17, 1.7)), c = layer(vec2(fract(vU.x * uDir + uTime * 0.13) * C, vU.y + 80.), vec2(0.05, 2.6));
    float streak = smoothstep(0.42, 0.86, a * 0.55 + b * 0.35 + c * 0.25), foot = 1. - smoothstep(0., 0.16, h), top = 1. - smoothstep(0.35 + a * 0.5, 0.62 + a * 0.45, h);
    float k = clamp(streak * 0.8 + foot * 0.45 + 0.1, 0., 1.) * top * uK;
    vec3 col = mix(vec3(0.16, 0.13, 0.27), vec3(0.72, 0.66, 0.95), clamp(b * 0.6 + c * 0.55, 0., 1.)) * mix(1., 0.55, uNight) + vec3(0.8, 0.6, 1.4) * uFlash * (0.25 + streak);
    gl_FragColor = vec4(col, k * 0.86); }`;
// rain: thin streaks that fall and start again at the top
const RAIN_VS = `attribute vec4 drop; uniform float uK; varying float vA; ${GLSL_COMMON}
  void main(){ float H = 26., sp = 24. + drop.w * 14.; vec3 p = vec3(drop.x, mod(drop.y - uTime * sp, H), drop.z); p.x += (H - p.y) * 0.1;
    vec4 w = modelMatrix * vec4(p, 1.); vec3 dir = normalize(vec3(-0.1, 1., 0.)), side = normalize(cross(dir, normalize(cameraPosition - w.xyz)));
    w.xyz += dir * position.y * 1.15 + side * position.x * 0.02; vA = uK * step(drop.w, uK) * smoothstep(0., 2., p.y) * smoothstep(1.5, 5., length(cameraPosition - w.xyz)); gl_Position = projectionMatrix * viewMatrix * w; }`;

export function buildStormnest(scene, cols, cfg = {}) {
  const [cx, cz] = T.FLATS.crown, gy = T.height(cx, cz), N = CROWN.nest, G = new THREE.Group(), R = new Kit(77), lit = []; G.position.set(cx, gy, cz); scene.add(G);
  const u = { uPure: { value: 0 }, uK: { value: 1 } }, uW = { uK: { value: 0 }, uFlash: { value: 0 }, uDir: { value: 1 } }, uR = { uK: { value: 0 } };
  // ---------- the floor ----------
  const fg = new THREE.PlaneGeometry(FLOOR_R * 2 + 6, FLOOR_R * 2 + 6, 24, 24).rotateX(-PI / 2);
  const floor = new THREE.Mesh(fg, new THREE.ShaderMaterial({ vertexShader: FLAT_VS, fragmentShader: FLOOR_FS, uniforms: { ...U, ...u }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false })); floor.position.y = 0.05; floor.renderOrder = -1; G.add(floor);

  // ---------- the spires ----------
  const stone = [], dark = new THREE.Color('#17131f'), pale = new THREE.Color('#4d4560'), col = new THREE.Color();
  const spire = (a, d, h, r, lean) => {
    const x = Math.sin(a) * d, z = Math.cos(a) * d, y0 = T.height(cx + x, cz + z) - gy, ix = -Math.sin(a), iz = -Math.cos(a), tw = R.r(-0.5, 0.5), pts = [];
    for (let i = 0; i <= 9; i++) { const t = i / 9, k = lean * t * t, q = Math.sin(t * 5 + d) * 0.35; pts.push([x + ix * k + iz * (tw * t * 2 + q), y0 - 2.5 + (h + 2.5) * t, z + iz * k - ix * (tw * t * 2 + q), r * (1 - Math.pow(t, 1.5) * 0.93) * (1 + 0.2 * (1 - t) * Math.sin(i * 2.6 + d))]); }
    const g = tubeGeo(pts, 8).toNonIndexed(), P = g.attributes.position, c = new Float32Array(P.count * 3); g.computeVertexNormals(); if (g.attributes.uv) g.deleteAttribute('uv');
    for (let i = 0; i < P.count; i += 3) { const y = (P.getY(i) - y0) / h, n = Math.abs(Math.sin(i * 12.9)); col.copy(pale).lerp(dark, clamp(y * 1.1 + n * 0.3, 0, 1)); for (let j = 0; j < 3; j++) col.toArray(c, (i + j) * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); stone.push(g);
    // a vein of lightning that never quite goes out runs up each of them
    const vein = []; for (let i = 2; i <= 9; i++) { const p = pts[i], w = tw * 3 + i * 0.5 + d, e = p[3] * 0.97; vein.push([p[0] + Math.cos(w) * e, p[1], p[2] + Math.sin(w) * e, 0.075 * (1 - i / 12)]); } lit.push(tint(tubeGeo(vein, 4), '#ffffff'));
    for (let i = 0; i < 4; i++) { const b = R.r(0, TAU), e = r * R.r(0.9, 1.5), s = R.r(0.5, 1.5); stone.push(tint(blobGeo(s, i + d, 1, 0.5, 0.75, 1.5, true).translate(x + Math.cos(b) * e, y0 + s * 0.15, z + Math.sin(b) * e), i % 2 ? '#3a3350' : '#2a243a')); }
    cols.cyl(cx + x + ix * lean * 0.08, cz + z + iz * lean * 0.08, r * 0.95, gy + y0 - 2, gy + y0 + h * 0.85, { noStand: true });
    return { x: pts[9][0], y: pts[9][1], z: pts[9][2], mid: pts[6] };
  };
  const tips = [], n = 15; for (let i = 0; i < n; i++) {
    // (a gap towards the nest, a wide gate towards the island, and no two alike)
    const a = OUT + PI + (i - (n - 1) / 2) / n * (TAU - 0.62) + R.r(-0.06, 0.06), gate = Math.abs(i - (n - 1) / 2) < 0.6; if (gate) continue;
    tips.push(spire(a, 38.6 + R.r(0, 2.6), i % 3 === 0 ? R.r(16, 21) : R.r(8.5, 14), R.r(1.9, 3), R.r(3.5, 7)));
  }
  const spires = new THREE.Mesh(merge(stone), worldMat({ vc: true, wrap: 0.3, rim: 0.9 })); spires.castShadow = spires.receiveShadow = true; G.add(spires);
  const veinMat = glowMat('#b98aff', { k: 2 }), veins = new THREE.Mesh(merge(lit), veinMat); G.add(veins);
  // torn sails caught between some of them
  const cloth = []; const sail = (A, B, c, drop, seed) => {
    const M = 14, K = 7, pos = [], idx = [], g = new THREE.BufferGeometry();
    for (let i = 0; i <= M; i++) { const s = i / M, x = lerp(A[0], B[0], s), z = lerp(A[2], B[2], s), y = lerp(A[1], B[1], s) - Math.sin(s * PI) * 1.4, L = drop * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.7 + seed) * Math.cos(i * 0.6 + seed * 2))); for (let j = 0; j <= K; j++) { const q = j / K, bl = Math.sin(q * PI * 0.8 + s * 3) * 0.7 * q; pos.push(x + bl * 0.8, y - L * q, z + bl); } }
    for (let i = 0; i < M; i++) for (let j = 0; j < K; j++) { const a = i * (K + 1) + j; idx.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); cloth.push(tint(g, c));
  };
  sail(tips[1].mid, tips[2].mid, '#cbbf9f', 4.2, 1); sail(tips[5].mid, tips[6].mid, '#b8604a', 3.4, 2); sail(tips[9].mid, tips[10].mid, '#4f8fa8', 4.6, 3); sail(tips[12].mid, tips[13].mid, '#cbbf9f', 3.6, 4);

  // ---------- the nest ----------
  const K = new Kit(31), nx = N.x - cx, nz = N.z - cz, top = 1.25, W = (x, z) => { const c = Math.cos(N.face), s = Math.sin(N.face); return [nx + x * c + z * s, nz - x * s + z * c]; };   // (+z: towards the floor)
  { const g = blobGeo(1, 5, 3, 0.22, 1, 1.4), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setY(i, y > 0 ? Math.min(y, 0.42) * 0.9 : y); } g.scale(10.4, 6.6, 9.8); g.computeVertexNormals(); const b = new THREE.Box3().setFromBufferAttribute(P); K.put(g, '#39324c', nx, top - b.max.y + 0.05, nz); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = K.r(8.6, 10.2), [x, z] = W(Math.sin(a) * r, Math.cos(a) * r); K.rock(K.r(0.9, 1.9), i % 2 ? '#443c58' : '#332c45', x, K.r(-0.4, 0.3), z, 1, 0.7, 1); }
  const wood = ['#9a7a54', '#7d5f42', '#b7986c', '#6a5240', '#8e8a92'], paint = ['#d8694a', '#4a9ab8', '#e0b04a', '#7aa85a'];
  const stick = (i, n0, layer) => {
    const gap = 0.52, a = gap + (i + K.r(-0.3, 0.3)) / n0 * (TAU - gap * 2), r = 6.3 + layer * 0.24 + K.r(-0.8, 0.8), y = top + 0.12 + layer * 0.42 + K.r(-0.1, 0.4), [x, z] = W(Math.sin(a) * r, Math.cos(a) * r), ry = N.face + a + PI / 2 + K.r(-0.42, 0.42), tilt = K.r(-0.3, 0.3), kind = K.r(), L = K.r(2.6, 5.6);
    let g, c = wood[Math.floor(K.r(0, 5))]; if (kind < 0.36) g = new THREE.CylinderGeometry(0.11, 0.2, L, 7).rotateX(PI / 2); else if (kind < 0.8) { g = new THREE.BoxGeometry(0.55, 0.11, L * 0.8); if (K.r() < 0.3) c = paint[Math.floor(K.r(0, 4))]; } else { g = new THREE.CylinderGeometry(0.05, 0.05, L * 0.8, 5).rotateX(PI / 2); c = '#d9c39a'; }
    g.rotateZ(K.r(0, 3)); g.rotateX(tilt); K.put(g, c, x, y, z, 0, ry, 0);
  };
  for (let l = 0; l < 6; l++) for (let i = 0; i < 58 - l * 6; i++) stick(i, 58 - l * 6, l);
  // the masts of two ships, a yard with what is left of its sail, and a bridge's hand rope with its pegs
  const mast = (x, z, h, lx, lz, r) => { const [a, b] = W(x, z), [c, d] = W(x + lx, z + lz); K.limb([[a, 0.4, b], [(a + c) / 2, h * 0.5, (b + d) / 2], [c, h, d]], r, r * 0.55, '#8a6a48', 9, 8); return [c, h, d]; };
  const M1 = mast(-3.4, -5.8, 12.5, -1.4, -1.6, 0.27), M2 = mast(4.6, -4.8, 8.2, 2.4, -1.2, 0.22);
  { const y = 9.4, [a, b] = W(-6.9, -6.4), [c, d] = W(-1.4, -7.3); K.limb([[a, y - 0.7, b], [(a + c) / 2, y, (b + d) / 2], [c, y + 0.5, d]], 0.12, 0.09, '#7d5f42', 7, 6); sail([a, y - 0.8, b], [c, y + 0.4, d], '#d8ccae', 3.6, 6); const [e, f] = W(6.6, -6.2), [g, h] = W(3.4, -5.4); sail([e, 7.4, f], [g, 6.2, h], '#c2563e', 2.6, 8); }
  // storm wool, heaped into a cradle
  const wool = []; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + K.r(-0.1, 0.1), r = i < 15 ? K.r(4.2, 5.4) : K.r(0.4, 3), s = K.r(0.75, 1.35), [x, z] = W(Math.sin(a) * r, Math.cos(a) * r); if (Math.cos(a) > 0.86 && r > 3.6) continue; wool.push(tint(blobGeo(s, 90 + i, 2, 0.4, i < 15 ? 0.6 : 0.3, 2.2).translate(x, top + (i < 15 ? 0.3 : 0.02), z), i % 3 ? '#b9b0d6' : '#d8d2ea')); }
  // Lio's best kite, tangled in the top of the mast
  const [kx, ky, kz] = M1, kite = new THREE.Group(); kite.position.set(kx + 0.2, ky - 0.5, kz + 0.3); { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.1, 0, 0.75, 0.25, 0.08, 0, 0.25, 0.2, 0, 1.1, 0, 0, 0.25, 0.2, -0.75, 0.25, 0.08, 0, -1.2, 0, 0, 0.25, 0.2, 0.75, 0.25, 0.08, 0, -1.2, 0, -0.75, 0.25, 0.08, 0, 0.25, 0.2], 3)); g.computeVertexNormals(); const c = new Float32Array(36), A = new THREE.Color('#e84a3a'), B = new THREE.Color('#ffd23e'); for (let i = 0; i < 12; i++) (Math.floor(i / 3) % 2 ? A : B).toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(g, worldMat({ vc: true, double: true, wrap: 0.6 })); m.castShadow = true; m.rotation.set(0.5, 0.7, 0.6); kite.add(m);
    const tail = []; for (let i = 0; i < 9; i++) tail.push([0.25 + Math.sin(i * 0.9) * 0.35, -0.7 - i * 0.42, 0.1 + Math.cos(i * 0.7) * 0.25, 0.022]); kite.add(new THREE.Mesh(tint(tubeGeo(tail, 4), '#fff2d0'), worldMat({ vc: true, wrap: 0.6 }))); for (let i = 1; i < 9; i += 2) { const b = new THREE.Mesh(tint(new THREE.OctahedronGeometry(0.15).scale(1.5, 0.7, 0.4), i % 4 === 1 ? '#4a9ab8' : '#e84a3a'), worldMat({ vc: true, wrap: 0.6 })); b.position.set(tail[i][0], tail[i][1], tail[i][2]); kite.add(b); } } G.add(kite);
  // the way up to it from the floor: two flat stones
  for (const [x, z, r, y] of [[0.6, 11.2, 1.9, 0.42], [-0.5, 9.1, 2.3, 0.85]]) { const [a, b] = W(x, z); K.put(blobGeo(r, r * 9, 2, 0.25, 0.34, 1.4), '#4a4260', a, y - r * 0.27, b); cols.cyl(cx + a, cz + b, r * 0.92, gy - 1, gy + y); }
  const built = K.done({ k: 1 }); G.add(built.group); const fluff = new THREE.Mesh(merge(wool), worldMat({ vc: true, wrap: 0.8, rim: 0.8 })); fluff.castShadow = fluff.receiveShadow = true; G.add(fluff);
  const sails = new THREE.Mesh(merge(cloth), worldMat({ vc: true, double: true, wrap: 0.6, wind: 0.35, windH: 12 })); sails.castShadow = true; G.add(sails);
  cols.cyl(N.x, N.z, 9.1, gy - 3, gy + top, { shelf: true });
  for (let i = 0; i < 15; i++) { const a = 0.62 + i / 14 * (TAU - 1.24), [x, z] = W(Math.sin(a) * 6.7, Math.cos(a) * 6.7); cols.cyl(cx + x, cz + z, 1.15, gy + top - 0.2, gy + top + 2.3, { noStand: true }); }
  for (const [p, r] of [[W(-3.6, -6), 0.4], [W(4.9, -4.9), 0.35]]) cols.cyl(cx + p[0], cz + p[1], r, gy, gy + 8, { noStand: true });

  // ---------- flowers that come up when she is free ----------
  const petal = []; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, g = new THREE.SphereGeometry(0.1, 6, 4).scale(1, 0.35, 0.65).translate(0.12, 0.42, 0).rotateY(a); petal.push(tint(g, '#ffffff')); } petal.push(tint(new THREE.SphereGeometry(0.06, 6, 5).translate(0, 0.44, 0), '#ffe08a')); petal.push(tint(new THREE.CylinderGeometry(0.018, 0.024, 0.42, 4).translate(0, 0.21, 0), '#6ac07a'));
  const nf = cfg.fx < 0.7 ? 160 : 300, flowers = new THREE.InstancedMesh(merge(petal), worldMat({ vc: true, wrap: 0.7, wind: 0.06, windH: 0.5 }), nf), at = []; { const c = ['#8fe8ff', '#ffb27a', '#ffffff', '#ffd98a']; for (let i = 0; i < nf; i++) { const a = R.r(0, TAU), r = Math.sqrt(R.r(0.02, 1)) * 37; at.push([Math.sin(a) * r, Math.cos(a) * r, R.r(0.8, 1.7), R.r(0, TAU), r]); flowers.setColorAt(i, col.set(c[i % 4])); } } flowers.visible = false; flowers.frustumCulled = false; flowers.castShadow = false; G.add(flowers);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v4 = new V(), s4 = new V(), UP = new V(0, 1, 0); let grown = -1;
  const grow = (k) => { if (Math.abs(k - grown) < 0.004) return; grown = k; flowers.visible = k > 0.01; at.forEach(([x, z, s, a, r], i) => { const e = smooth(r / 48, r / 48 + 0.22, k); m4.compose(v4.set(x, r > 35 ? T.height(cx + x, cz + z) - gy : 0, z), q4.setFromAxisAngle(UP, a), s4.setScalar(Math.max(0.001, s * e))); flowers.setMatrixAt(i, m4); }); flowers.instanceMatrix.needsUpdate = true; };

  // ---------- the wall of wind, what it carries round, and the rain ----------
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(FLOOR_R + 0.6, FLOOR_R + 0.2, WALL_H, 96, 6, true).translate(0, WALL_H / 2, 0), new THREE.ShaderMaterial({ vertexShader: WALL_VS, fragmentShader: WALL_FS, uniforms: { ...U, ...uW }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); wall.visible = false; wall.renderOrder = 4; wall.frustumCulled = false; G.add(wall);
  const nb = 54, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.12, 0.3), worldMat({ vc: false, wrap: 0.5 }), nb), fly = []; for (let i = 0; i < nb; i++) { fly.push({ a: R.r(0, TAU), r: FLOOR_R + R.r(-0.5, 1.4), y: R.r(0.6, 12), sp: R.r(0.5, 0.95), s: R.r(0.25, 1.1), ph: R.r(0, 9) }); bits.setColorAt(i, col.set(i % 3 ? '#4a3d78' : wood[i % 5])); } bits.visible = false; bits.frustumCulled = false; G.add(bits);
  const nr = Math.round(900 * (cfg.fx ?? 1)), rg = new THREE.InstancedBufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); { const d = new Float32Array(nr * 4); for (let i = 0; i < nr; i++) { const a = R.r(0, TAU), r = Math.sqrt(R.r()) * 56; d.set([Math.sin(a) * r, R.r(0, 26), Math.cos(a) * r, R.r()], i * 4); } rg.setAttribute('drop', new THREE.InstancedBufferAttribute(d, 4)); } rg.instanceCount = nr;
  const rain = new THREE.Mesh(rg, new THREE.ShaderMaterial({ vertexShader: RAIN_VS, fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(vec3(0.72, 0.7, 1.), vA * 0.34); }`, uniforms: { ...U, ...uR }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); rain.visible = false; rain.frustumCulled = false; rain.renderOrder = 5; G.add(rain);

  const S = {
    c: new V(cx, gy, cz), gy, r: FLOOR_R, group: G, kite, seat: { x: N.x, y: gy + top + 0.12, z: N.z, face: N.face }, wallK: 0, wallWant: 0, rainWant: 0, rainK: 0, pure: 0, dir: 1,
    setPure(k) { S.pure = k; u.uPure.value = k; grow(k); veinMat.color.set('#b98aff').lerp(col.set('#ffe6a8'), k).multiplyScalar(lerp(2, 0.9, k)); },
    // on: the wind closes round the floor; now: at once
    setWall(on, now = false) { S.wallWant = on ? 1 : 0; if (now) S.wallK = S.wallWant; },
    flash(k = 1) { uW.uFlash.value = Math.max(uW.uFlash.value, k); },
    update(t, dt, cam) {
      const d = cam ? Math.hypot(cam.position.x - cx, cam.position.z - cz) : 0; G.visible = d < 900; if (!G.visible) return;
      S.wallK = damp(S.wallK, S.wallWant, S.wallWant ? 1.8 : 1.1, dt); S.rainK = damp(S.rainK, S.rainWant, 0.9, dt); uW.uK.value = S.wallK; uW.uFlash.value = damp(uW.uFlash.value, 0, 7, dt); wall.visible = S.wallK > 0.01; wall.scale.set(1, 0.25 + 0.75 * S.wallK, 1);
      uR.uK.value = S.rainK; rain.visible = S.rainK > 0.02 && d < 190; flowers.visible = grown > 0.01 && d < 260;
      if (S.pure < 0.5) { const f = Math.sin(t * 23) * Math.sin(t * 7.3) > 0.72 ? 1.8 : 0; veinMat.color.set('#b98aff').multiplyScalar(1.1 + Math.sin(t * 1.7) * 0.4 + f + uW.uFlash.value * 2); }
      kite.rotation.set(Math.sin(t * 1.3) * 0.12, Math.sin(t * 0.7) * 0.2, Math.sin(t * 1.9) * 0.1);
      bits.visible = wall.visible; if (bits.visible) { fly.forEach((f, i) => { const a = f.a - t * f.sp * S.dir, y = f.y * (0.2 + 0.8 * S.wallK) + Math.sin(t * 1.7 + f.ph) * 0.6; m4.makeRotationY(a + PI / 2); q4.setFromRotationMatrix(m4).multiply(_q.setFromEuler(_e.set(t * 3 + f.ph, t * 2.1, f.ph))); m4.compose(v4.set(Math.sin(a) * f.r, y, Math.cos(a) * f.r), q4, s4.setScalar(f.s * S.wallK)); bits.setMatrixAt(i, m4); }); bits.instanceMatrix.needsUpdate = true; }
    }
  };
  S.setPure(0); return S;
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
