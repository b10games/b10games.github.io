// The very tops of the four Skyspires, high above their own leaves: each trunk comes out of its crown as a slim stem and
// opens like a great wooden flower, wide enough to walk about in, with moss on its floor. The shelves on the trunk only
// lead halfway up: to get here one must climb the bark itself, or fly.
import { THREE, TAU, merge, tint, worldMat, blobGeo, tubeGeo, clamp, lerp, smooth } from '../core/engine.js';
import { rng } from '../core/noise.js';
import { fitTrunk } from './bark.js';

export const TOPS = [
  { id: 'fiddler', name: 'The Fiddler', sub: 'It creaks in the west wind, and some nights there is a tune in it' },
  { id: 'grandmother', name: 'Grandmother', sub: 'The tallest tree in Whisperwood, and the oldest by a hundred years' },
  { id: 'lookout', name: 'The Lookout', sub: 'On a clear day you can count the chimneys of Mossbrook' },
  { id: 'littletim', name: 'Little Tim', sub: 'Only ninety-eight metres. Still growing' }
];
const CUP = 5.6, PETALS = 7, SEG = PETALS * 14, C = (h) => new THREE.Color(h);

// one big leaf, folded a little along its middle and curling down at its tip: it grows along +z from (0, 0, 0)
export function leafGeo(len, wide, a, b, curl = 0.5) {
  const pos = [], colr = [], A = C(a), B = C(b), t = new THREE.Color(), n = 7, P = [];
  for (let i = 0; i <= n; i++) { const k = i / n, w = wide * Math.pow(Math.sin(Math.PI * Math.pow(k, 0.72)), 0.8) * 0.5, z = len * k * (1 - curl * 0.18 * k), y = len * curl * (0.55 * k - 0.95 * k * k); P.push([[-w, y + w * 0.34, z], [0, y, z], [w, y + w * 0.34, z], k]); }
  const v = (p, k, s) => { pos.push(p[0], p[1], p[2]); t.copy(A).lerp(B, k * 0.8 + s); colr.push(t.r, t.g, t.b); };
  for (let i = 0; i < n; i++) { const p = P[i], q = P[i + 1]; for (const [l, r, s] of [[0, 1, 0], [1, 2, 0.2]]) { v(p[l], p[3], s); v(q[l], q[3], s); v(q[r], q[3], s); v(p[l], p[3], s); v(q[r], q[3], s); v(p[r], p[3], s); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.computeVertexNormals(); return g;
}
// a small flower on a stalk, for the moss
function flower(R, x, y, z, color) {
  const out = [], h = 0.16 + R() * 0.2, s = 0.1 + R() * 0.05, a0 = R() * TAU, st = new THREE.CylinderGeometry(0.012, 0.018, h, 4); st.translate(0, h / 2, 0); out.push(tint(st, '#3f7a34'));
  for (let i = 0; i < 5; i++) { const g = leafGeo(s, s * 0.7, color, color, 0.35); g.rotateX(-0.35); g.rotateY(a0 + i / 5 * TAU); g.translate(0, h, 0); out.push(g); }
  const m = new THREE.IcosahedronGeometry(s * 0.24, 0); m.translate(0, h + s * 0.06, 0); out.push(tint(m, '#ffd75a')); const g = merge(out); g.translate(x, y, z); return g;
}

// S: the top of a trunk { x, z, r, y0, lid } (world/landmarks.js); lid: how high its leaves stand
export function buildTreetop(scene, S, i) {
  const R = rng(311 + i * 17), lip = S.lid + 2.6, y0 = S.y0 - 3, H = lip - y0, base = [S.x, y0, S.z], floor = lip - 1.15, turn = i * 1.3;
  const lobe = a => Math.pow(Math.abs(Math.cos((a - turn) * PETALS / 2)), 0.8), tall = a => 1 + 0.22 * Math.sin(a * 2 + i) + 0.14 * Math.sin(a * 3 - i * 2);
  // the stem and the cup up to where the petals part, all in one turned piece
  const line = new THREE.SplineCurve([[S.r, 0], [S.r * 0.82, 4], [Math.max(2.2, S.r * 0.58), H * 0.42], [2.05, H - 10], [2.25, H - 7.4], [3.2, H - 5], [4.7, H - 2.9], [5.9, H - 1.5], [6.35, H - 0.75]].map(([r, y]) => new THREE.Vector2(r, y))).getPoints(26);
  const rows = []; for (const q of line) rows.push(() => [q.x, q.y, 0]);
  for (const w of [0.2, 0.4, 0.62, 0.82, 1]) rows.push(a => { const l = lobe(a); return [6.35 + (w * 0.5 + w * w * 0.95) * l, H - 0.75 + w * (0.3 + 2.15 * l * tall(a)), 1 + w]; });
  for (const w of [1, 0.8, 0.55, 0.3, 0.08]) rows.push(a => { const l = lobe(a); return [6.35 + (w * 0.5 + w * w * 0.95) * l - 0.12 - (1 - w) * 0.34, H - 0.75 + w * (0.3 + 2.15 * l * tall(a)) + (w === 1 ? 0.02 : 0), 4 - w]; });
  for (const r of [CUP, 4.4, 3.1, 1.6, 0.02]) rows.push(a => [r, H - 1.15 + (Math.sin(Math.cos(a) * r * 1.3) * Math.cos(Math.sin(a) * r * 1.1) * 0.06), 5]);
  const N = rows.length, pos = new Float32Array(N * (SEG + 1) * 3), cl = new Float32Array(pos.length), idx = [], t = new THREE.Color(), bark = [C('#3d2a20'), C('#7d5a42')], moss = [C('#3f7f35'), C('#7cbb4c')], petal = [C('#b8476f'), C('#ffe9bd')], rose = C('#e0638a');
  for (let r = 0; r < N; r++) for (let s = 0; s <= SEG; s++) {
    const a = s / SEG * TAU, [rr, y, part] = rows[r](a), k = r * (SEG + 1) + s, vein = Math.sin(a * 9 + y * 0.16 + i) * 0.55 + Math.sin(a * 21 - y * 0.3) * 0.3, rad = part < 1 ? rr * (1 + vein * 0.05 * smooth(H - 0.7, H - 4, y)) : rr; pos.set([Math.cos(a) * rad, y, Math.sin(a) * rad], k * 3);
    const fine = Math.cos((a - turn) * PETALS * 6) * 0.5 + 0.5;
    if (part === 0) t.copy(bark[0]).lerp(bark[1], clamp(0.5 + vein * 0.5, 0, 1)).lerp(moss[1], smooth(H - 4, H - 0.9, y) * 0.35);
    else if (part <= 2) t.copy(bark[1]).lerp(moss[1], 0.45).lerp(petal[1], smooth(1.35, 2, part) * 0.7);
    else if (part < 5) { const w = 4 - part; t.copy(petal[0]).lerp(petal[1], smooth(0.02, 0.8, w)).lerp(rose, clamp(fine * fine * 0.75 * (1.15 - w), 0, 1)).lerp(moss[0], smooth(0.22, 0, w) * 0.7); }
    else t.copy(moss[0]).lerp(moss[1], clamp(0.5 + Math.sin(Math.cos(a) * rr * 2.1 + Math.sin(a) * rr) * 0.3 + Math.sin(Math.sin(a) * rr * 3.3) * 0.25, 0, 1));
    cl.set([t.r, t.g, t.b], k * 3);
  }
  for (let r = 0; r < N - 1; r++) for (let s = 0; s < SEG; s++) { const a = r * (SEG + 1) + s, b = a + SEG + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const cup = new THREE.BufferGeometry(); cup.setAttribute('position', new THREE.BufferAttribute(pos, 3)); cup.setAttribute('color', new THREE.BufferAttribute(cl, 3)); cup.setIndex(idx); cup.computeVertexNormals();
  // (its normals where the two ends of the round meet: the same on both sides, or a seam shows)
  { const n = cup.attributes.normal; for (let r = 0; r < N; r++) { const a = r * (SEG + 1), b = a + SEG, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } }
  const solid = [cup.toNonIndexed()], leaf = [], put = (g, x, y, z, yaw, up) => { g.rotateX(-up); g.rotateY(yaw); g.translate(x, y, z); leaf.push(g); }, GREEN = [['#3f9a44', '#a6e56c'], ['#358a45', '#83d45f'], ['#4fae48', '#c8f07a']];
  // big leaves in the gaps between the petals, and under the cup
  for (let k = 0; k < PETALS; k++) {
    const a = turn + (k + 0.5) / PETALS * TAU, sx = Math.cos(a), sz = Math.sin(a), yaw = Math.atan2(sx, sz);
    const tw = tubeGeo([[sx * 5.8, H - 1.6, sz * 5.8, 0.2], [sx * 6.6, H - 0.8, sz * 6.6, 0.14], [sx * 7.3, H + 0.1, sz * 7.3, 0.07], [sx * 7.6, H + 0.7, sz * 7.6, 0.02]], 6, true); solid.push(tint(tw.index ? tw.toNonIndexed() : tw, '#6b4b36'));
    for (let q = 0; q < 5; q++) { const f = q / 4, r = lerp(6.3, 7.5, f), c = GREEN[(k + q) % 3]; put(leafGeo(1.5 + R() * 0.7, 0.75 + R() * 0.25, c[0], c[1], 0.45 + R() * 0.35), sx * r, H - 1.0 + f * 1.6, sz * r, yaw + (q === 4 ? 0 : (q % 2 ? 1 : -1) * (0.7 + R() * 0.5)), 0.35 + f * 0.5 + R() * 0.2); }
  }
  for (let k = 0; k < 16; k++) { const a = k / 16 * TAU + R() * 0.3, r = 2.1 + (k % 2) * 0.3, c = GREEN[k % 3]; put(leafGeo(2.6 + R() * 1.4, 1.2 + R() * 0.4, c[0], c[1], 0.7), Math.cos(a) * r, H - 7.6 - (k % 3) * 0.9, Math.sin(a) * r, Math.PI / 2 - a, 0.5 + R() * 0.3); }
  // leaves in a loose collar where the stem leaves the crown
  for (let k = 0; k < 11; k++) { const a = k / 11 * TAU + R() * 0.3, r = 4.4 + R() * 2.6, b = blobGeo(1.8 + R() * 1.2, 700 + i * 40 + k, 1, 0.35, 0.65, 1.4); b.translate(Math.cos(a) * r, H - 11.2 + R() * 1.8, Math.sin(a) * r); leaf.push(tint(b, k % 2 ? '#4fa546' : '#62bb50')); }
  // little cushions of moss, and flowers
  const free = []; for (let k = 0; k < 9; k++) { const a = R() * TAU, r = 2.6 + R() * 2.8, s = 0.3 + R() * 0.45, b = blobGeo(s, 520 + i * 30 + k, 1, 0.2, 0.42, 1.2); b.translate(Math.cos(a) * r, H - 1.2, Math.sin(a) * r); solid.push(tint(b, ['#5fa344', '#77b84c', '#4c8f3c'][k % 3])); free.push([Math.cos(a) * r, Math.sin(a) * r, s]); }
  for (let k = 0; k < 30; k++) { const a = R() * TAU, r = 1.4 + Math.sqrt(R()) * 4; leaf.push(flower(R, Math.cos(a) * r, H - 1.14, Math.sin(a) * r, ['#ffffff', '#ffe89a', '#f7b2df', '#c9d6ff'][k % 4])); }
  const group = new THREE.Group(); group.position.set(...base);
  const wm = new THREE.Mesh(merge(solid), worldMat({ vc: true, wrap: 0.55, rim: 0.3 })), lm = new THREE.Mesh(merge(leaf), worldMat({ vc: true, wrap: 0.7, leaf: true, see: true, double: true, wind: 0.1, windH: H + 2 })); wm.castShadow = wm.receiveShadow = lm.castShadow = true; group.add(wm, lm); scene.add(group);
  // what one climbs (its outside, up to the floor), what one stands on, and the petals (soft: something big walks over them)
  const walls = (cols) => {
    fitTrunk(cols, [cup], base, () => [0, 0], { from: 1, low: H, top: H - 1.2, thin: 1.1, thick: 1.1 }); cols.cyl(S.x, S.z, CUP + 0.6, floor - 1.2, floor, { deck: true });
    for (let k = 0; k < PETALS; k++) { const a = turn + k / PETALS * TAU; for (const [o, h] of [[-0.24, 0.9], [0, 1.6], [0.24, 0.9]]) cols.cyl(S.x + Math.cos(a + o) * 6.75, S.z + Math.sin(a + o) * 6.75, 0.5, floor - 1, floor + h, { noCam: true, noStand: true, petal: true }); }
  };
  return Object.assign({ x: S.x, z: S.z, y: floor, r: CUP, i, turn, group, walls }, TOPS[i]);
}
