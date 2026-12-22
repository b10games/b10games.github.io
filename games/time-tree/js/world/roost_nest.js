// The cloud dragons' nest on the Highest Roost: a ring of branches as thick as Sprig is tall, open on the side of the
// broad grassy top, a bed of cloud wool inside it, a hoard of shiny things (young dragons collect), the shell Nimbus
// came out of, and two eggs that have been waiting for warmth since the first days (they can rock, glow and hatch).
import { THREE, TAU, clamp, damp, blobGeo, merge, tint, worldMat, glowMat, tubeGeo } from '../core/engine.js';
import * as T from './sky_terrain.js';

const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const NEST = { x: -985, z: -905, r: 12.5, gap: 1.02, half: 0.36, rim: 14.2 };      // gap: the angle of the opening (x = cos, z = sin)
export const OUT = [Math.cos(NEST.gap), Math.sin(NEST.gap)];                               // the way out of the nest, over the grass
export const EGGS = [[-3.4, 0.6, 1.0], [0.6, -3.6, 0.92]];                                  // [x, z, size] from the middle
const C = new THREE.Color(), mixTint = (g, a, b, k) => tint(g, '#' + C.set(a).lerp(new THREE.Color(b), k).getHexString());

// an egg: pearl grey, with bands of blue and rose winding round the shell. (A broken one is a real cup: from the jagged
// edge the wall goes down again on the inside.) edgeAt = the height of the jagged edge all the way round.
const CUT = 0.7, wallAt = (y, s) => 1.6 * s * Math.sqrt(Math.max(0, 1 - (y / ((y > 0 ? 1.45 : 1.15) * 1.6 * s)) ** 2)), st = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const edgeAt = (a, s) => CUT * s + (Math.abs((a * 7 / TAU + 7) % 1 - 0.5) - 0.2) * 1.0 * s + 0.09 * s * Math.sin(a * 17 + 1);
export { wallAt };
export function eggGeo(s = 1, broke = false) {
  const g = new THREE.SphereGeometry(1.6 * s, 56, 40), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y * (y > 0 ? 1.45 : 1.15)); }
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const l = Math.hypot(x, z), a = Math.atan2(z, x); let inner = false;
    if (broke) { const e = edgeAt(a, s); if (y > e) { const top = 1.6 * 1.45 * s, u = Math.acos(Math.max(-1, Math.min(1, y / top))) / Math.acos(e / top), k = 1 - u; inner = k > 0.08; y = e - k * (e + 1.72 * s); const r = wallAt(y, s) * (1 - 0.07 * Math.min(1, k * 9)) * (1 - st(0.82, 1, k)); x = (l > 1e-4 ? x / l : 1) * r; z = (l > 1e-4 ? z / l : 0) * r; p.setXYZ(i, x, y, z); } }
    const h = (y / s + 1.84) / 4.16, q = y / s * 2.6 + a * 3, w1 = 0.85 * st(0.45, 0.96, 0.5 + 0.5 * Math.sin(q)), w2 = 0.6 * st(0.6, 0.99, 0.5 + 0.5 * Math.sin(q + 1.5)), B = [0.38 + 0.22 * h, 0.42 + 0.2 * h, 0.58 + 0.14 * h], M = (k, C) => { for (let n = 0; n < 3; n++) B[n] += (C[n] - B[n]) * k; };
    M(w1, [0.13, 0.40, 0.78]); M(w2, [0.78, 0.36, 0.50]); if (inner) { B[0] = 0.86 - 0.3 * h; B[1] = 0.56; B[2] = 0.50; } c.set(B, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}

export function buildRoost(scene, cols) {
  const { x: cx, z: cz } = NEST, gy = T.height(cx, cz), R = rng(41), twigs = [], wool = [], junk = [], shine = [], inGap = (a, m = 0) => Math.abs(((a - NEST.gap + Math.PI) % TAU + TAU) % TAU - Math.PI) < NEST.half + m;
  const add = (g, m, sh = true) => { const o = new THREE.Mesh(g, m); o.position.set(cx, gy, cz); o.castShadow = sh; o.receiveShadow = true; scene.add(o); return o; };
  // branches laid round and round, over and under each other; lower towards the opening
  for (let n = 0; n < 190; n++) {
    const a = R() * TAU, span = 0.35 + R() * 0.75; if (inGap(a, -0.05) || inGap(a + span, -0.05) || inGap(a + span / 2, 0.05)) continue; const low = inGap(a, 0.35) || inGap(a + span, 0.35) ? 0.55 : 1, k = Math.pow(R(), 0.8), y0 = k * 3.4 * low, r = 11.2 + k * 1.5 + R() * 1.8, r2 = 11.2 + k * 1.5 + R() * 1.8, w = 0.34 - k * 0.16 + R() * 0.12, P = [];
    for (let i = 0; i <= 4; i++) { const t = i / 4, aa = a + span * t, rr = r + (r2 - r) * t + Math.sin(t * Math.PI) * 0.5; P.push([Math.cos(aa) * rr, y0 + Math.sin(t * Math.PI) * 0.35 + (R() - 0.5) * 0.24, Math.sin(aa) * rr, w * (1 - t * 0.55)]); }
    twigs.push(mixTint(tubeGeo(P, 5), '#6e5238', '#b08a60', R()));
  }
  // ends that stick out, some with a tuft of cloud wool caught on them
  for (let n = 0; n < 46; n++) { const a = R() * TAU; if (inGap(a, 0.06)) continue; const r = 12.4 + R() * 1.6, y = 0.8 + R() * 2.4, o = R() * 0.6 - 0.15, u = 0.7 + R() * 1.6; twigs.push(mixTint(tubeGeo([[Math.cos(a) * r, y, Math.sin(a) * r, 0.16], [Math.cos(a) * (r + u), y + u * (0.35 + o), Math.sin(a) * (r + u), 0.04]], 5), '#7d5e40', '#a5845e', R())); if (R() < 0.4) { const b = blobGeo(0.28 + R() * 0.3, n, 1, 0.4, 0.8); b.translate(Math.cos(a) * (r + u * 0.8), y + u * 0.35, Math.sin(a) * (r + u * 0.8)); wool.push(tint(b, '#ffffff')); } }
  // the bed: cloud wool, softest round the eggs
  for (let n = 0; n < 74; n++) { const a = R() * TAU, d = Math.sqrt(R()) * 10.6; if (inGap(a, -0.02) && d > 7) continue; const s = 0.8 + R() * 1.0 + (d > 8 ? 0.35 : 0), g = blobGeo(s, n + 7, 1, 0.42, 0.5, 1.7); g.rotateY(R() * TAU); g.translate(Math.cos(a) * d, (d > 8.4 ? 0.34 : -0.12) + R() * 0.12, Math.sin(a) * d); wool.push(mixTint(g, '#e4e4f3', ['#bdd4f0', '#efc8dc', '#efeef8'][n % 3], 0.6)); }
  // the hoard, at the back: a bronze bell, a heap of shells and coins, crystals, a little brass weathercock
  { const a = NEST.gap + Math.PI - 0.5, hx = Math.cos(a) * 8.6, hz = Math.sin(a) * 8.6, put = (g, x, y, z, c) => { g.translate(hx + x, y, hz + z); junk.push(tint(g, c)); };
    const bell = new THREE.LatheGeometry([[0, 1.5], [0.3, 1.46], [0.46, 1.1], [0.55, 0.6], [0.8, 0.12], [0.86, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 18); bell.rotateZ(0.5); put(bell, 0.4, 0.5, 0.3, '#d39a4a'); const ring = new THREE.TorusGeometry(0.2, 0.05, 6, 14); put(ring, -0.35, 1.95, 0.3, '#b98238');
    for (let i = 0; i < 26; i++) { const g = new THREE.CylinderGeometry(0.17, 0.17, 0.05, 12); g.rotateX(R() * 1.2); g.rotateZ(R() * 1.2); put(g, (R() - 0.5) * 3.4, 0.35 + R() * 0.5, (R() - 0.5) * 2.6, i % 3 ? '#ffce5a' : '#e8e2d8'); }
    for (let i = 0; i < 7; i++) { const g = new THREE.SphereGeometry(0.3 + R() * 0.2, 12, 8, 0, Math.PI); g.scale(1, 1, 0.5); g.rotateX(-1.1); g.rotateY(R() * TAU); put(g, (R() - 0.5) * 3.6, 0.45, (R() - 0.5) * 3, ['#ffb7cf', '#ffe3c4', '#cfe6ff'][i % 3]); }
    const pole = new THREE.CylinderGeometry(0.05, 0.05, 2.3, 6); pole.rotateZ(-0.35); put(pole, -1.5, 1.2, -0.6, '#c9913f'); const bird = new THREE.ConeGeometry(0.32, 1.1, 4); bird.scale(1, 1, 0.2); bird.rotateZ(-1.7); put(bird, -1.1, 2.3, -0.6, '#e0ab52');
    for (let i = 0; i < 9; i++) { const g = new THREE.OctahedronGeometry(0.2 + R() * 0.26); g.scale(1, 1.9, 1); g.rotateZ((R() - 0.5) * 1.2); g.translate(hx + (R() - 0.5) * 3.8, 0.6 + R() * 0.3, hz + (R() - 0.5) * 3); shine.push(tint(g, ['#8ff0ff', '#ffb3f0', '#c9b0ff'][i % 3])); } }
  // the shell Nimbus came out of
  const old = eggGeo(1.05, true); old.rotateZ(0.12); old.translate(7.4, 1.5, -2.2); const eggMat = () => worldMat({ vc: true, wrap: 0.6, rim: 0.7, emissive: '#5ac8ff', ei: 0.12, double: true });
  add(merge(twigs), worldMat({ vc: true, wrap: 0.5 })); add(merge(wool), worldMat({ vc: true, wrap: 0.8, rim: 0.4, emissive: '#c8dcf4', ei: 0.06 }), false); add(merge(junk), worldMat({ vc: true, wrap: 0.5, rim: 1.1 })); add(merge(shine), worldMat({ vc: true, wrap: 0.7, rim: 1.6, emissive: '#7ad8ff', ei: 0.4 })); add(old, eggMat()).receiveShadow = false;
  // the two eggs, each on its own (they rock, glow, crack)
  const eggs = EGGS.map(([x, z, s], i) => { const g = new THREE.Group(), m = new THREE.Mesh(eggGeo(s), eggMat()); m.castShadow = true; m.position.y = 1.75 * s; g.add(m); g.position.set(cx + x, gy + 0.05, cz + z); g.rotation.y = i * 2; scene.add(g); return { g, m, s, x: cx + x, z: cz + z, y: gy, rock: 0, glow: 0, warm: 0.25, ph: i * 3, col: null, open: false }; });
  // walls: the ring (low enough to climb), the hoard, the shells
  for (let k = 0; k < 26; k++) { const a = k / 26 * TAU; if (inGap(a, -0.02)) continue; cols.cyl(cx + Math.cos(a) * 12.6, cz + Math.sin(a) * 12.6, 1.6, gy - 1, gy + (inGap(a, 0.3) ? 1.7 : 2.8), { shelf: true }); }
  cols.cyl(cx + 7.4, cz - 2.2, 1.65, gy - 1, gy + 2.2); { const a = NEST.gap + Math.PI - 0.5; cols.cyl(cx + Math.cos(a) * 8.6, cz + Math.sin(a) * 8.6, 1.7, gy - 1, gy + 1.2, { shelf: true }); } for (const e of eggs) e.col = cols.cyl(e.x, e.z, 1.5 * e.s, gy - 1, gy + 4 * e.s);
  const nest = { x: cx, z: cz, gy, eggs, out: OUT, rim: NEST.rim };
  // every frame (from the story): rocking and glowing
  nest.update = (dt, t) => { for (const e of eggs) { if (e.open) continue; e.rock = damp(e.rock, 0, 1.4, dt); e.glow = damp(e.glow, 0, 1.2, dt); e.g.rotation.z = Math.sin(t * 9 + e.ph) * 0.16 * e.rock; e.g.rotation.x = Math.cos(t * 7.3 + e.ph) * 0.1 * e.rock; e.m.material.emissiveIntensity = clamp((e.warm + 0.08 * Math.sin(t * 1.7 + e.ph)) * 0.5 + e.glow * 0.26, 0, 0.8); } };
  return nest;
}
