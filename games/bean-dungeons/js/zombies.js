// Zombie peas: dark green, rotten and very grumpy. Ten rotten models (lopsided eyes, a huge biting
// jaw, half a head missing, a wilted sprout, a cyclops, one still stuck in its pod...), the golden pea, and the medic, guard, twin (and its halves), bomber and flyer. Bite marks are
// placed at random on every single pea: the shader dents the body and paints the bite a lighter green.
// All peas of one model are drawn with one instanced mesh; walking, attacking, flinching, stuns, freezing,
// dying and rising from the ground are all animated in the vertex shader, so a whole horde stays cheap.
import { THREE, T, toonGradient, tint, place, merge, clamp, rng, fxLayer, TAU } from './engine.js';

const GREEN = '#3e6b2c', DARK = '#2c4d20', FLESH = '#a9c86a', MOUTH = '#2a0f12', TOOTH = '#f2ecd0', YTOOTH = '#e0d08a', WHITE = '#f4f4ea', PUPIL = '#111111';
export const BODY_Y = 0.74, BODY_R = 0.5;

// a body sphere with optional baked broken parts: dents = [{ dir:[x,y,z], ang, depth, flat, col }]
function bodyGeo(dents = [], R = BODY_R, col = GREEN) {
  const g = new THREE.SphereGeometry(R, 30, 22).toNonIndexed(), p = g.attributes.position, n = p.count;
  const colors = new Float32Array(n * 3), cBase = new THREE.Color(col), cDark = new THREE.Color(DARK), c = new THREE.Color(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    v.set(p.getX(i), p.getY(i), p.getZ(i));
    const d = v.clone().normalize();
    c.copy(cBase).lerp(cDark, clamp(-d.y * 0.6 + 0.15, 0, 0.7));
    for (const D of dents) {
      const dd = new THREE.Vector3(...D.dir).normalize(), ca = d.dot(dd), lim = Math.cos(D.ang);
      if (ca > lim) {
        const k = clamp((ca - lim) / (1 - lim) * 2.2, 0, 1);
        if (D.flat) { const plane = R * Math.cos(D.ang) * 0.92; const along = v.dot(dd); if (along > plane) v.addScaledVector(dd, plane - along); }
        else v.addScaledVector(d, -D.depth * k);
        c.set(D.col || FLESH); if (k < 0.35) c.lerp(new THREE.Color('#1e3014'), 0.65);
      }
    }
    p.setXYZ(i, v.x, v.y + BODY_Y, v.z);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}
const sph = (r, ws = 12, hs = 9) => new THREE.SphereGeometry(r, ws, hs);
const capsule = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 8);
// one part of the model: geometry + colour + which limb it belongs to + its pivot + glow
function part(geo, col, opts = {}) { return tint(geo, col, { aPart: opts.part || 0, aPivot: opts.pivot || [0, 0, 0], aGlow: opts.glow || 0, aBody: opts.body ? 1 : 0 }); }

// a point on the body surface, facing outward (for eyes, teeth...)
function onBody(ax, ay, R = BODY_R, lift = 0) { const a = ax * Math.PI / 180, e = ay * Math.PI / 180; return [Math.sin(a) * Math.cos(e) * (R + lift), BODY_Y + Math.sin(e) * (R + lift), Math.cos(a) * Math.cos(e) * (R + lift)]; }
function eye(L, ax, ay, size, o = {}) {
  const [x, y, z] = onBody(ax, ay, BODY_R, -size * 0.25);
  const w = part(place(sph(size, 14, 10), x, y, z, 0, 0, 0, 1, o.squash || 1, 0.75), o.white || WHITE);
  L.push(w);
  if (o.closed) { L.push(part(place(new THREE.BoxGeometry(size * 2.2, size * 0.3, size * 0.3), x, y, z + size * 0.6, 0, 0, 0.1), DARK)); return; }
  const pr = size * (o.pupil || 0.45), [px, py, pz] = onBody(ax + (o.lookX || 0), ay + (o.lookY || 0), BODY_R, size * 0.55);
  L.push(part(place(sph(pr, 10, 8), px, py, pz, 0, 0, 0, 1, 1, 0.5), o.pupilCol || PUPIL, { glow: o.glow || 0 }));
  if (o.lid) L.push(part(place(sph(size * 1.05, 12, 6, 0, TAU, 0, Math.PI / 2), x, y + size * 0.1, z + 0.01, -0.4 + o.lid, 0, 0, 1, 1, 0.85), DARK));
}
function teeth(L, ax0, ax1, ay, n, h, opts = {}) {
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1), ax = ax0 + (ax1 - ax0) * t, [x, y, z] = onBody(ax, ay, BODY_R, -0.01);
    const hh = h * (0.7 + ((i * 7) % 5) * 0.12), tilt = ((i * 13) % 7 - 3) * 0.09;
    const g = opts.cone ? new THREE.ConeGeometry(0.035, hh, 4) : new THREE.BoxGeometry(0.06, hh, 0.04);
    L.push(part(place(g, x, y + (opts.down ? -hh * 0.4 : hh * 0.4) * (opts.flip ? -1 : 1), z, opts.flip ? Math.PI : 0, ax * Math.PI / 180, tilt), i % 3 === 1 ? YTOOTH : TOOTH));
  }
}
function mouth(L, ax, ay, w, h, depth = 0.05) { const [x, y, z] = onBody(ax, ay, BODY_R, -depth); L.push(part(place(sph(1, 14, 8), x, y, z, 0, ax * Math.PI / 180, 0, w, h, 0.12), MOUTH)); }
function brow(L, ax, ay, rot, len = 0.14) { const [x, y, z] = onBody(ax, ay, BODY_R, 0.02); L.push(part(place(new THREE.BoxGeometry(len, 0.035, 0.05), x, y, z, 0, ax * Math.PI / 180, rot), DARK)); }
function arm(L, s, o = {}) {
  const piv = [0.44 * s * (o.w || 1), BODY_Y + 0.02, 0.06], len = o.len || 0.3, r = o.r || 0.075, part_ = s > 0 ? 1 : 2;
  L.push(part(place(capsule(r, len), piv[0], piv[1] - len / 2 - r * 0.5, piv[2]), o.col || GREEN, { part: part_, pivot: piv }));
  L.push(part(place(sph(r * 1.25, 10, 8), piv[0], piv[1] - len - r, piv[2]), o.hand || '#4d7a36', { part: part_, pivot: piv }));
  if (o.claws) for (const k of [-1, 0, 1]) L.push(part(place(new THREE.ConeGeometry(0.02, 0.09, 4), piv[0] + k * 0.035, piv[1] - len - r * 2.2, piv[2] + 0.02, Math.PI), YTOOTH, { part: part_, pivot: piv }));
}
function legs(L, o = {}) {
  for (const s of [1, -1]) {
    const piv = [0.17 * s, 0.32, 0], pt = s > 0 ? 3 : 4;
    L.push(part(place(capsule(0.08, 0.16), piv[0], 0.18, 0), o.col || DARK, { part: pt, pivot: piv }));
    L.push(part(place(sph(0.1, 10, 8), piv[0], 0.06, 0.05, 0, 0, 0, 1, 0.6, 1.4), o.foot || '#22381a', { part: pt, pivot: piv }));
  }
}
function stitches(L, ax, ay, n, len) { for (let i = 0; i < n; i++) { const [x, y, z] = onBody(ax + (i - (n - 1) / 2) * 7, ay, BODY_R, 0.01); L.push(part(place(new THREE.BoxGeometry(0.018, len, 0.02), x, y, z, 0, (ax + (i - (n - 1) / 2) * 7) * Math.PI / 180, 0.2), '#1a1a12')); } }
function crack(L, ax, ay, rot, len) { const [x, y, z] = onBody(ax, ay, BODY_R, 0.0); L.push(part(place(new THREE.BoxGeometry(len, 0.025, 0.03), x, y, z, 0, ax * Math.PI / 180, rot), '#1a2a12')); }

// ---------- the ten models ----------
const MODELS = [
  { name: 'Shambler', size: 1, build(L) {   // lopsided eyes, crooked teeth, a chunk missing on top
    L.push(part(bodyGeo([{ dir: [0.5, 0.85, -0.2], ang: 0.42, depth: 0.12 }]), GREEN, { body: true }));
    eye(L, -20, 18, 0.13, { lookX: 4 }); eye(L, 22, 12, 0.08, { lookX: -3, lookY: -4 });
    brow(L, -22, 34, 0.35); mouth(L, 2, -12, 0.2, 0.07); teeth(L, -12, 14, -7, 4, 0.07, { flip: true });
    arm(L, 1); arm(L, -1, { len: 0.26 }); legs(L);
  } },
  { name: 'Bulgy', size: 1.02, build(L) {    // one huge bulging eye on a stalk, the other stitched shut
    L.push(part(bodyGeo([]), GREEN, { body: true }));
    const piv = onBody(22, 16, BODY_R, 0);
    L.push(part(place(capsule(0.04, 0.12), piv[0] + 0.03, piv[1] + 0.02, piv[2] + 0.08, 1.2, 0, 0), '#6a2a2a', { part: 6, pivot: piv }));
    L.push(part(place(sph(0.17, 16, 12), piv[0] + 0.06, piv[1], piv[2] + 0.2), WHITE, { part: 6, pivot: piv }));
    L.push(part(place(sph(0.07, 10, 8), piv[0] + 0.07, piv[1] + 0.01, piv[2] + 0.35, 0, 0, 0, 1, 1, 0.5), '#c02020', { part: 6, pivot: piv, glow: 0.5 }));
    L.push(part(place(sph(0.035, 8, 6), piv[0] + 0.07, piv[1] + 0.01, piv[2] + 0.38), PUPIL, { part: 6, pivot: piv }));
    eye(L, -22, 16, 0.09, { closed: true }); stitches(L, -22, 16, 3, 0.11);
    mouth(L, -4, -14, 0.08, 0.08); arm(L, 1); arm(L, -1); legs(L);
  } },
  { name: 'Biter', size: 1.05, build(L) {     // a giant jaw full of jagged teeth, tiny angry red eyes
    L.push(part(bodyGeo([]), GREEN, { body: true }));
    eye(L, -18, 30, 0.07, { pupilCol: '#ff3030', glow: 1, pupil: 0.6 }); eye(L, 18, 30, 0.07, { pupilCol: '#ff3030', glow: 1, pupil: 0.6 });
    brow(L, -18, 40, -0.4, 0.12); brow(L, 18, 40, 0.4, 0.12);
    mouth(L, 0, 0, 0.34, 0.12, 0.04); teeth(L, -34, 34, 8, 9, 0.11, { cone: true, flip: true });
    // the lower jaw hinges open when it bites
    const jp = [0, BODY_Y - 0.08, 0.2];
    L.push(part(place(sph(1, 16, 8, 0, TAU, Math.PI / 2, Math.PI / 2), 0, BODY_Y - 0.08, 0.06, 0, 0, 0, 0.36, 0.22, 0.42), DARK, { part: 5, pivot: jp }));
    for (let i = 0; i < 7; i++) { const a = (-30 + i * 10) * Math.PI / 180; L.push(part(place(new THREE.ConeGeometry(0.03, 0.09, 4), Math.sin(a) * 0.4, BODY_Y - 0.06, 0.06 + Math.cos(a) * 0.4), TOOTH, { part: 5, pivot: jp })); }
    arm(L, 1, { claws: true }); arm(L, -1, { claws: true }); legs(L);
  } },
  { name: 'Half-Head', size: 1, build(L) {    // the top of its head is gone: you can see the pale insides
    L.push(part(bodyGeo([{ dir: [-0.55, 0.8, 0.1], ang: 0.75, depth: 0, flat: true, col: FLESH }]), GREEN, { body: true }));
    for (let i = 0; i < 5; i++) { const p = onBody(-35 + i * 8, 58 + (i % 2) * 6, BODY_R * 0.82, 0); L.push(part(place(sph(0.03, 6, 5), p[0], p[1] + 0.05, p[2]), '#6a8a3a')); }
    eye(L, 20, 14, 0.11, { lookY: -5 }); mouth(L, 6, -16, 0.16, 0.06); teeth(L, -4, 14, -11, 3, 0.07, { flip: true });
    L.push(part(place(capsule(0.025, 0.14), 0.05, BODY_Y - 0.36, 0.42), '#8fd04a', { glow: 0.3 }));
    arm(L, -1); legs(L);
  } },
  { name: 'Sprout', size: 0.98, build(L) {    // a wilted sprout on top, droopy sad eyes, cracks
    L.push(part(bodyGeo([{ dir: [0.6, -0.1, 0.75], ang: 0.22, depth: 0.08 }]), GREEN, { body: true }));
    const piv = [0, BODY_Y + BODY_R - 0.04, 0];
    L.push(part(place(capsule(0.025, 0.3), 0.06, piv[1] + 0.17, 0, 0, 0, -0.35), '#5a6a2a', { part: 6, pivot: piv }));
    L.push(part(place(sph(1, 10, 6), 0.24, piv[1] + 0.3, 0, 0, 0, -0.9, 0.16, 0.05, 0.09), '#7a8a3a', { part: 6, pivot: piv }));
    L.push(part(place(sph(1, 10, 6), -0.05, piv[1] + 0.34, 0.02, 0, 0, 0.6, 0.12, 0.04, 0.07), '#8a7a3a', { part: 6, pivot: piv }));
    eye(L, -18, 14, 0.1, { lid: 0.55 }); eye(L, 18, 14, 0.1, { lid: 0.55 });
    mouth(L, 0, -14, 0.1, 0.04); crack(L, -40, 30, 0.9, 0.2); crack(L, 46, -10, -0.6, 0.18); crack(L, -10, 44, 0.2, 0.12);
    arm(L, 1); arm(L, -1); legs(L);
  } },
  { name: 'Runner', size: 0.76, build(L) {     // small and fast: huge wide eyes with tiny pupils, tongue out
    L.push(part(bodyGeo([]), '#47782f', { body: true }));
    eye(L, -20, 16, 0.15, { pupil: 0.22, lookX: 6 }); eye(L, 20, 16, 0.15, { pupil: 0.22, lookX: -6 });
    mouth(L, 0, -14, 0.16, 0.08); L.push(part(place(sph(1, 10, 6), 0.03, BODY_Y - 0.17, 0.48, 0.6, 0, 0, 0.07, 0.03, 0.12), '#ff6a8a'));
    teeth(L, -8, 8, -8, 2, 0.06, { flip: true });
    arm(L, 1, { len: 0.24, r: 0.06 }); arm(L, -1, { len: 0.24, r: 0.06 }); legs(L);
  } },
  { name: 'Brute', size: 1.42, build(L) {      // big, bandaged, angry, with an underbite and two tusks
    L.push(part(bodyGeo([{ dir: [-0.3, 0.4, 0.85], ang: 0.16, depth: 0.06 }]), '#36602a', { body: true }));
    for (const [tilt, yaw, lift] of [[0.5, 0.25, 0.3], [-0.35, -0.5, -0.05]]) { const g = new THREE.TorusGeometry(BODY_R * 1.0, 0.045, 5, 16, 1.6); g.rotateZ(-0.8); g.rotateX(Math.PI / 2); g.rotateY(-Math.PI / 2); g.rotateX(-lift); g.rotateZ(tilt); g.rotateY(yaw); g.translate(0, BODY_Y, 0); L.push(part(g, '#d8ccb0')); }
    eye(L, -18, 18, 0.075, { pupil: 0.6, pupilCol: '#ffcc30', glow: 0.6 }); eye(L, 18, 18, 0.075, { pupil: 0.6, pupilCol: '#ffcc30', glow: 0.6 });
    brow(L, -18, 28, -0.5, 0.16); brow(L, 18, 28, 0.5, 0.16);
    mouth(L, 0, -16, 0.24, 0.06); teeth(L, -14, 14, -22, 5, 0.06, {});
    for (const s of [-1, 1]) { const [x, y, z] = onBody(s * 18, -18, BODY_R, 0); L.push(part(place(new THREE.ConeGeometry(0.04, 0.16, 5), x, y + 0.08, z + 0.02, -0.2, 0, -s * 0.2), TOOTH)); }
    stitches(L, 40, 30, 4, 0.08);
    arm(L, 1, { len: 0.34, r: 0.1, claws: true }); arm(L, -1, { len: 0.34, r: 0.1, claws: true }); legs(L);
  } },
  { name: 'Cyclops', size: 1.05, build(L) {    // one big eye in the middle, a zipped-up mouth
    L.push(part(bodyGeo([{ dir: [0.7, 0.5, -0.4], ang: 0.3, depth: 0.1 }]), GREEN, { body: true }));
    eye(L, 0, 18, 0.19, { pupil: 0.5, pupilCol: '#ff7a1a', glow: 0.4 });
    const [x, y, z] = onBody(0, 18, BODY_R, 0.17); L.push(part(place(sph(0.045, 8, 6), x, y, z + 0.02), PUPIL));
    brow(L, 0, 42, 0, 0.26);
    const [mx, my, mz] = onBody(0, -18, BODY_R, 0.0); L.push(part(place(new THREE.BoxGeometry(0.3, 0.02, 0.03), mx, my, mz), '#1a1a12')); stitches(L, 0, -18, 6, 0.08);
    arm(L, 1); arm(L, -1); legs(L);
  } },
  { name: 'Pod', size: 1.04, build(L) {        // still half stuck in its broken pea pod, hollow glowing eyes
    L.push(part(bodyGeo([]), GREEN, { body: true }));
    for (const s of [-1, 1]) L.push(part(place(new THREE.CylinderGeometry(0.62, 0.62, 0.95, 14, 1, true, Math.PI / 2 + (s > 0 ? 0.2 : Math.PI - 1.4), 1.2), 0, BODY_Y - 0.05, -0.1, 0, 0, s * 0.25), '#6fa83a'));
    L.push(part(place(new THREE.ConeGeometry(0.1, 0.35, 6), 0, BODY_Y + 0.62, -0.25, -0.5), '#5a8a2a'));
    eye(L, -18, 16, 0.1, { white: '#0e140c', pupilCol: '#7dff4a', glow: 1.4, pupil: 0.35 }); eye(L, 18, 16, 0.1, { white: '#0e140c', pupilCol: '#7dff4a', glow: 1.4, pupil: 0.35 });
    mouth(L, 0, -16, 0.18, 0.05); teeth(L, -10, 10, -11, 3, 0.06, { flip: true });
    arm(L, 1); arm(L, -1); legs(L);
  } },
  { name: 'Hollow', size: 1.0, build(L) {      // a hole right through its side, spiral eyes, drooling slime
    L.push(part(bodyGeo([{ dir: [0.75, 0.1, 0.55], ang: 0.4, depth: 0.32, col: '#16200f' }]), GREEN, { body: true }));
    for (const s of [-1, 1]) { const [x, y, z] = onBody(s * 22, 14, BODY_R, -0.02); L.push(part(place(sph(0.1, 12, 8), x, y, z, 0, 0, 0, 1, 1, 0.6), WHITE)); for (let k = 0; k < 3; k++) L.push(part(place(new THREE.TorusGeometry(0.025 + k * 0.025, 0.008, 4, 14), x, y, z + 0.06, 0, s * 0.4, 0), PUPIL)); }
    mouth(L, -6, -14, 0.14, 0.09);
    for (let i = 0; i < 3; i++) L.push(part(place(capsule(0.022, 0.1 + i * 0.05), -0.08 + i * 0.05, BODY_Y - 0.32 - i * 0.03, 0.43), '#8fd04a', { glow: 0.35 }));
    arm(L, 1, { len: 0.32 }); arm(L, -1); legs(L);
  } },
  { name: 'Golden', size: 0.92, build(L) {    // a shiny gold pea with a little crown, big sparkly eyes, a scared "O" mouth and a bag of coins
    const G1 = '#ffc21a', G2 = '#e09a10', G3 = '#fff0a0', BR = '#2a1a05';
    L.push(part(bodyGeo([]), G1, { glow: 0.16 }));          // not a "body": no bite marks and no dungeon skin on it
    eye(L, -20, 18, 0.13, { pupil: 0.5, pupilCol: BR, lookY: 4 }); eye(L, 20, 18, 0.13, { pupil: 0.5, pupilCol: BR, lookY: 4 });
    for (const s of [-1, 1]) { const [x, y, z] = onBody(s * 20 - 3, 24, BODY_R, 0.1); L.push(part(place(sph(0.028, 8, 6), x, y, z), '#ffffff', { glow: 1 })); }
    mouth(L, 0, -14, 0.09, 0.1);
    // the crown
    const cy = BODY_Y + BODY_R - 0.06;
    L.push(part(place(new THREE.CylinderGeometry(0.2, 0.22, 0.1, 14, 1, true), 0, cy + 0.05, 0), G2, { glow: 0.3, part: 6, pivot: [0, cy, 0] }));
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; L.push(part(place(new THREE.ConeGeometry(0.05, 0.14, 5), Math.sin(a) * 0.19, cy + 0.17, Math.cos(a) * 0.19), G3, { glow: 0.45, part: 6, pivot: [0, cy, 0] })); }
    L.push(part(place(sph(0.045, 10, 8), 0, cy + 0.06, 0.215, 0, 0, 0, 1, 1, 0.6), '#ff3a5a', { glow: 0.9, part: 6, pivot: [0, cy, 0] }));
    // a bag of coins on its back, with coins peeking out
    L.push(part(place(sph(0.26, 14, 10), 0, BODY_Y + 0.04, -0.52, 0, 0, 0, 1, 1.05, 0.85), '#9a6a3a'));
    L.push(part(place(new THREE.TorusGeometry(0.1, 0.03, 6, 12), 0, BODY_Y + 0.27, -0.52, Math.PI / 2), '#6a4220'));
    for (const [x, z, r] of [[-0.05, -0.5, 0.3], [0.07, -0.56, -0.4]]) L.push(part(place(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12), x, BODY_Y + 0.34, z, 1.2, 0, r), G3, { glow: 0.5 }));
    arm(L, 1, { col: G1, hand: G2 }); arm(L, -1, { col: G1, hand: G2 }); legs(L, { col: G2, foot: '#a8700a' });
  } }
];
MODELS.push(
  { name: 'Medic', size: 1, build(L) {       // heals the peas around it: a glowing green halo, a head bandage, a twig staff with a glowing bud
    L.push(part(bodyGeo([{ dir: [-0.4, 0.2, 0.9], ang: 0.2, depth: 0.06 }]), GREEN, { body: true }));
    eye(L, -18, 14, 0.1, { lid: 0.45 }); eye(L, 18, 14, 0.1, { lid: 0.45 }); mouth(L, 0, -14, 0.1, 0.04);
    const top = BODY_Y + BODY_R, hp = [0, top, 0];
    L.push(part(place(new THREE.TorusGeometry(0.27, 0.035, 6, 24), 0, top + 0.2, 0, Math.PI / 2), '#9aff6a', { glow: 1.3, part: 6, pivot: hp }));
    L.push(part(place(new THREE.TorusGeometry(BODY_R * 0.92, 0.06, 6, 22), 0, BODY_Y + 0.24, 0, Math.PI / 2 + 0.12), '#e8e2cc'));
    const [px, py, pz] = onBody(28, 30, BODY_R, 0.02); L.push(part(place(new THREE.BoxGeometry(0.05, 0.16, 0.03), px, py, pz, 0, 0.5, 0), '#5aff6a', { glow: 0.9 })); L.push(part(place(new THREE.BoxGeometry(0.16, 0.05, 0.03), px, py, pz, 0, 0.5, 0), '#5aff6a', { glow: 0.9 }));
    const piv = [0.44, BODY_Y + 0.02, 0.06];
    L.push(part(place(capsule(0.03, 0.95), 0.52, BODY_Y - 0.05, 0.22), '#6a4a2a', { part: 1, pivot: piv }));
    L.push(part(place(sph(0.09, 12, 10), 0.52, BODY_Y + 0.5, 0.22), '#7dff4a', { glow: 1.4, part: 1, pivot: piv }));
    for (const s of [-1, 1]) L.push(part(place(sph(1, 8, 6), 0.52 + s * 0.08, BODY_Y + 0.42, 0.22, 0, 0, s * 0.8, 0.07, 0.025, 0.04), '#5a9a2a', { part: 1, pivot: piv }));
    arm(L, 1); arm(L, -1); legs(L);
  } },
  { name: 'Guard', size: 1.14, build(L) {     // a pot for a helmet and a big round shield in front: hit it from the side or the back
    L.push(part(bodyGeo([]), '#3a6a2a', { body: true }));
    eye(L, -17, 12, 0.08, { pupil: 0.6, lookY: -3 }); eye(L, 17, 12, 0.08, { pupil: 0.6, lookY: -3 }); brow(L, -17, 22, -0.45, 0.14); brow(L, 17, 22, 0.45, 0.14);
    mouth(L, 0, -18, 0.14, 0.04); teeth(L, -8, 8, -13, 3, 0.05, { flip: true });
    const top = BODY_Y + BODY_R;
    L.push(part(place(sph(BODY_R * 1.06, 18, 10, 0, TAU, 0, Math.PI / 2), 0, BODY_Y + 0.12, 0), '#8a9098'));
    L.push(part(place(new THREE.TorusGeometry(BODY_R * 1.04, 0.045, 6, 24), 0, BODY_Y + 0.12, 0, Math.PI / 2), '#5a5e66'));
    L.push(part(place(capsule(0.03, 0.08), 0, top + 0.14, 0), '#5a5e66'));
    // the shield, held in front
    const sx = -0.1, sy = BODY_Y - 0.1, sz = 0.6;
    L.push(part(place(new THREE.CylinderGeometry(0.46, 0.46, 0.07, 22), sx, sy, sz, Math.PI / 2), '#8a5a2a'));
    L.push(part(place(new THREE.TorusGeometry(0.46, 0.05, 6, 24), sx, sy, sz + 0.01), '#a0a6b0'));
    for (const a of [0, Math.PI / 2]) L.push(part(place(new THREE.BoxGeometry(0.86, 0.06, 0.04), sx, sy, sz + 0.04, 0, 0, a), '#6a4220'));
    L.push(part(place(sph(0.11, 12, 8), sx, sy, sz + 0.06, 0, 0, 0, 1, 1, 0.6), '#c8ccd4'));
    arm(L, 1, { len: 0.3, r: 0.09 }); arm(L, -1, { len: 0.3, r: 0.09 }); legs(L);
  } },
  { name: 'Twin', size: 1.04, build(L) {      // two halves sewn together, one face on each: it splits in two when it dies
    L.push(part(bodyGeo([]), GREEN, { body: true }));
    for (let i = 0; i < 9; i++) { const ay = -50 + i * 15, [x, y, z] = onBody(0, ay, BODY_R, 0.005); L.push(part(place(new THREE.BoxGeometry(0.03, 0.13, 0.03), x, y, z, -ay * Math.PI / 180, 0, 0), '#1a2a12')); }
    for (let i = 0; i < 5; i++) { const [x, y, z] = onBody(0, -30 + i * 20, BODY_R, 0.01); L.push(part(place(new THREE.BoxGeometry(0.16, 0.02, 0.02), x, y, z, 0, 0, 0.3 * (i % 2 ? 1 : -1)), '#d8d0b0')); }
    eye(L, -26, 16, 0.13, { lookX: -4 }); eye(L, 26, 10, 0.08, { pupilCol: '#ff4a3a', glow: 0.6, pupil: 0.6 });
    mouth(L, -24, -14, 0.1, 0.06); mouth(L, 24, -18, 0.08, 0.04); teeth(L, -30, -18, -10, 2, 0.05, { flip: true });
    arm(L, 1); arm(L, -1); legs(L);
  } },
  { name: 'Bomber', size: 1, build(L) {       // a red bomb of a pea with a lit fuse on top and a crazy grin: kill it from afar
    L.push(part(bodyGeo([]), '#b8341a', { glow: 0.05 }));
    for (const ay of [-12, 30]) L.push(part(place(new THREE.TorusGeometry(BODY_R * Math.cos(ay * Math.PI / 180) * 1.005, 0.03, 5, 24), 0, BODY_Y + BODY_R * Math.sin(ay * Math.PI / 180), 0, Math.PI / 2), '#3a3a40'));
    eye(L, -18, 14, 0.13, { pupil: 0.25, lookX: 5 }); eye(L, 18, 14, 0.13, { pupil: 0.25, lookX: -5 });
    mouth(L, 0, -16, 0.24, 0.07); teeth(L, -22, 22, -13, 7, 0.06, { flip: true });
    const top = BODY_Y + BODY_R, fp = [0, top - 0.02, 0];
    L.push(part(place(new THREE.CylinderGeometry(0.11, 0.13, 0.1, 10), 0, top, 0), '#3a3a40'));
    L.push(part(place(capsule(0.025, 0.2), 0.05, top + 0.17, 0, 0, 0, -0.35), '#c8b080', { part: 6, pivot: fp }));
    L.push(part(place(sph(0.07, 10, 8), 0.1, top + 0.3, 0), '#ffd23f', { glow: 2, part: 6, pivot: fp }));
    arm(L, 1, { col: '#a02a14', hand: '#7a2010' }); arm(L, -1, { col: '#a02a14', hand: '#7a2010' }); legs(L, { col: '#5a1a0a', foot: '#3a1208' });
  } },
  { name: 'Flyer', size: 0.9, build(L) {      // flaps two big leaf wings and swoops down on you; huge bug eyes
    L.push(part(bodyGeo([]), '#4a7a30', { body: true }));
    eye(L, -24, 18, 0.15, { pupil: 0.3, white: '#e8ffb0' }); eye(L, 24, 18, 0.15, { pupil: 0.3, white: '#e8ffb0' });
    mouth(L, 0, -12, 0.08, 0.05); teeth(L, -6, 6, -7, 2, 0.05, { flip: true, cone: true });
    for (const s of [1, -1]) {
      const piv = [0.16 * s, BODY_Y + 0.26, -0.3], pt = s > 0 ? 7 : 8;
      L.push(part(place(sph(1, 12, 6), piv[0] + 0.46 * s, piv[1] + 0.1, piv[2] - 0.04, 0, 0, s * 0.35, 0.5, 0.05, 0.26), '#7ac83a', { part: pt, pivot: piv, glow: 0.15 }));
      L.push(part(place(new THREE.BoxGeometry(0.88, 0.02, 0.02), piv[0] + 0.44 * s, piv[1] + 0.12, piv[2] - 0.04, 0, 0, s * 0.35), '#3a6a1a', { part: pt, pivot: piv }));
    }
    L.push(part(place(capsule(0.02, 0.16), 0, BODY_Y + BODY_R + 0.08, 0.1, 0.5, 0, 0), '#3a5a1a'));
    arm(L, 1, { len: 0.2, r: 0.05 }); arm(L, -1, { len: 0.2, r: 0.05 }); legs(L);
  } },
  { name: 'Half', size: 0.66, build(L) {      // one half of a twin: one eye, a flat cut side, very angry
    L.push(part(bodyGeo([{ dir: [1, 0, 0], ang: 1.25, depth: 0, flat: true }]), GREEN, { body: true }));
    eye(L, -14, 14, 0.16, { pupilCol: '#ff4a3a', glow: 0.5, pupil: 0.5 }); brow(L, -14, 30, -0.5, 0.18);
    mouth(L, -10, -16, 0.12, 0.06); teeth(L, -20, 0, -10, 3, 0.06, { flip: true });
    for (let i = 0; i < 4; i++) { const [x, y, z] = onBody(70, -30 + i * 20, BODY_R, -0.02); L.push(part(place(new THREE.BoxGeometry(0.03, 0.12, 0.02), x - 0.04, y, z, 0, 0, 0.4), '#d8d0b0')); }
    arm(L, -1); legs(L);
  } }
);
export const ZOMBIE_MODELS = MODELS;
export const GOLD_V = 10;    // the golden pea's model
function buildGeo(i) { const L = []; MODELS[i].build(L); const g = merge(L); g.computeBoundingSphere(); g.boundingSphere.radius = 2.5; g.boundingSphere.center.set(0, 0.8, 0); return g; }

// ---------- the shader ----------
const DECL = `
attribute float aPart; attribute vec3 aPivot; attribute float aGlow; attribute float aBody;
attribute vec4 iA; attribute vec4 iB; attribute vec4 iC;
varying vec3 vZDir; varying float vZBody; varying float vZGlow; varying vec4 vZTint; varying float vZSeed; varying float vZHit;
mat3 zRotX(float a){ float c = cos(a), s = sin(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }
mat3 zRotZ(float a){ float c = cos(a), s = sin(a); return mat3(c, s, 0., -s, c, 0., 0., 0., 1.); }
vec3 zBite(float seed, float k){ float a = fract(sin(seed * 91.37 + k * 17.13) * 4375.85) * 6.2832; float e = fract(sin(seed * 37.77 + k * 29.31) * 2357.31) * 1.25 - 0.3; return normalize(vec3(cos(a) * cos(e), sin(e), sin(a) * cos(e))); }
float zBites(float seed){ return 1. + floor(fract(seed * 13.7) * 2.99); }
void zDeform(inout vec3 p, inout vec3 n){
  float phase = iA.x, walk = iA.y, atk = iA.z, hit = iA.w, dead = iB.x, wob = iB.y, seed = iB.z, spawn = iB.w;
  vZBody = aBody; vZGlow = aGlow; vZTint = iC; vZSeed = seed; vZHit = hit;
  vec3 c = vec3(0., ${BODY_Y.toFixed(3)}, 0.);
  vZDir = normalize(p - c);
  if (aBody > 0.5) { float nb = zBites(seed); for (int k = 0; k < 3; k++) { if (float(k) >= nb) break; float ca = dot(vZDir, zBite(seed, float(k))); p -= vZDir * smoothstep(0.9, 0.975, ca) * 0.075; } }
  if (aPart > 0.5) {
    mat3 R = mat3(1.);
    if (aPart < 2.5) { float s = aPart < 1.5 ? 1. : -1.; R = zRotZ(s * (0.12 + atk * 0.3)) * zRotX(-1.3 + sin(phase + s * 1.57) * 0.3 * walk - atk * 0.8 + sin(phase * 0.5 + s) * 0.07); }
    else if (aPart < 4.5) { float s = aPart < 3.5 ? 0. : 3.14159; R = zRotX(sin(phase + s) * 0.75 * walk); }
    else if (aPart < 5.5) { R = zRotX(atk * 0.7 + abs(sin(phase * 1.3)) * 0.12); }
    else if (aPart < 6.5) { R = zRotZ(sin(phase * 0.6) * 0.3 + sin(wob * 40.) * 0.2 * step(0.01, wob)) * zRotX(sin(phase * 0.45) * 0.2); }
    else { float s = aPart < 7.5 ? 1. : -1.; R = zRotZ(s * (0.3 + sin(phase * 2.4) * 0.75)); }
    p = R * (p - aPivot) + aPivot; n = R * n;
  }
  p.y += abs(sin(phase)) * 0.06 * walk;
  float sway = sin(phase) * 0.1 * walk + sin(wob * 47.) * 0.07 * step(0.01, wob);
  float fall = smoothstep(0., 0.45, dead);
  mat3 B = zRotX(-fall * 1.5) * zRotZ(sway) * zRotX(0.12 * walk + atk * 0.38 - hit * 0.5);
  p = B * p; n = B * n;
  p.z += atk * 0.25 - hit * 0.14;
  float jig = sin((1. - hit) * 19.) * hit;      // a hit squashes the pea, then it wobbles back like jelly
  p.y *= 1. - hit * 0.15 + jig * 0.07 - smoothstep(0.45, 1., dead) * 0.75; p.xz *= 1. + hit * 0.09 - jig * 0.04 + smoothstep(0.45, 1., dead) * 0.35;
  p.y -= (1. - spawn) * 1.5;
}`;
// the dungeon dresses its peas: 0 plain, 1 mossy (forest), 2 frozen with snow on the head (frost), 3 ghoul with a hood and glowing eyes (graveyard), 4 charred with glowing cracks (lava),
// 5 barnacled sea pea (temple), 6 riveted iron (foundry), 7 wrapped in bandages (tomb), 8 crackling with lightning (spire), 9 starry void (rift)
export const ZSKIN = { value: 0 };
export const SKIN_OF = { forest: 1, frost: 2, grave: 3, lava: 4, temple: 5, foundry: 6, tomb: 7, spire: 8, void: 9 };
const FRAG_DECL = `
uniform float uZSkin;
float zH3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float zN3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(zH3(i), zH3(i + vec3(1., 0., 0.)), f.x), mix(zH3(i + vec3(0., 1., 0.)), zH3(i + vec3(1., 1., 0.)), f.x), f.y),
             mix(mix(zH3(i + vec3(0., 0., 1.)), zH3(i + vec3(1., 0., 1.)), f.x), mix(zH3(i + vec3(0., 1., 1.)), zH3(i + vec3(1., 1., 1.)), f.x), f.y), f.z); }
varying vec3 vZDir; varying float vZBody; varying float vZGlow; varying vec4 vZTint; varying float vZSeed; varying float vZHit;
vec3 zBite(float seed, float k){ float a = fract(sin(seed * 91.37 + k * 17.13) * 4375.85) * 6.2832; float e = fract(sin(seed * 37.77 + k * 29.31) * 2357.31) * 1.25 - 0.3; return normalize(vec3(cos(a) * cos(e), sin(e), sin(a) * cos(e))); }
float zBites(float seed){ return 1. + floor(fract(seed * 13.7) * 2.99); }`;
const FRAG_BITE = `
vec3 zEm = vec3(0.);
if (vZBody > 0.5) {
  vec3 d = normalize(vZDir); float nb = zBites(vZSeed);
  for (int k = 0; k < 3; k++) {
    if (float(k) >= nb) break;
    vec3 bd = zBite(vZSeed, float(k)); vec3 t1 = normalize(cross(bd, vec3(0.01, 1., 0.02))); vec3 t2 = cross(bd, t1);
    float r = acos(clamp(dot(d, bd), -1., 1.)); float ang = atan(dot(d, t2), dot(d, t1));
    float R = 0.3 + 0.045 * cos(ang * 7. + vZSeed * 30.);
    if (r < R) diffuseColor.rgb = mix(vec3(0.52, 0.74, 0.3), vec3(0.62, 0.82, 0.38), smoothstep(R - 0.08, R, r));
    else if (r < R + 0.035) diffuseColor.rgb *= 0.55;
  }
}
if (uZSkin > 0.5) {
  vec3 d = normalize(vZDir); vec3 c = diffuseColor.rgb; float lum = dot(c, vec3(0.3, 0.59, 0.11)), nz = zN3(d * 4.2 + vZSeed * 17.);
  bool green = vZGlow < 0.05 && c.g > c.r * 1.15 && c.g > c.b * 1.1;
  if (uZSkin < 1.5) {
    if (green) diffuseColor.rgb = mix(c, vec3(0.1, 0.13, 0.03), smoothstep(0.56, 0.62, nz) * 0.8);
  } else if (uZSkin < 2.5) {
    if (green) diffuseColor.rgb = mix(c, vec3(0.3, 0.5, 0.6) * (0.55 + lum * 2.2), 0.6);
    if (vZBody > 0.5) { float cap = d.y - 0.52 + (nz - 0.5) * 0.4; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.97, 1.), smoothstep(0., 0.04, cap)); }
    zEm += vec3(0.04, 0.1, 0.18) * smoothstep(0.62, 0.72, nz);
  } else if (uZSkin < 3.5) {
    if (green) diffuseColor.rgb = mix(c, vec3(0.3, 0.33, 0.28) * (0.5 + lum * 2.6), 0.65);
    if (vZBody > 0.5) { float hood = d.y + max(0., -d.z) * 0.8 + 0.07 * sin(atan(d.x, d.z) * 9. + vZSeed * 20.); if (hood > 0.48) diffuseColor.rgb = vec3(0.1, 0.075, 0.14) * (0.75 + nz * 0.5); }
    else if (max(max(c.r, c.g), c.b) < 0.008) { diffuseColor.rgb = vec3(0.3, 1., 0.55); zEm += vec3(0.3, 1., 0.55) * 0.8; }
  } else if (uZSkin < 4.5) {
    if (green) diffuseColor.rgb = mix(c, vec3(0.1, 0.075, 0.06) * (0.8 + lum * 3.), 0.7);
    float cr = abs(zN3(d * 5.5 + vZSeed * 31.) - 0.5);
    if (vZBody > 0.5 && cr < 0.04) { diffuseColor.rgb = vec3(1., 0.45, 0.1); zEm += vec3(1., 0.4, 0.06) * 1.1; }
  } else if (uZSkin < 5.5) {
    if (green) diffuseColor.rgb = mix(c, vec3(0.12, 0.42, 0.4) * (0.6 + lum * 2.2), 0.65);
    if (vZBody > 0.5) {
      float b = zN3(d * 9. + vZSeed * 13.);
      if (b > 0.72) diffuseColor.rgb = vec3(0.86, 0.84, 0.74) * (0.8 + (b - 0.72) * 2.);
      else if (nz > 0.7 && d.y < 0.3) { diffuseColor.rgb = vec3(1., 0.42, 0.55); zEm += vec3(1., 0.3, 0.45) * 0.35; }
    }
  } else if (uZSkin < 6.5) {
    if (green) diffuseColor.rgb = mix(c, vec3(0.42, 0.38, 0.33) * (0.55 + lum * 2.4), 0.75);
    if (vZBody > 0.5) {
      float band = abs(fract(d.y * 2.6 + 0.3) - 0.5);
      if (band < 0.035) diffuseColor.rgb = vec3(0.12, 0.1, 0.09);
      else if (band < 0.09 && fract(atan(d.x, d.z) * 1.91) < 0.12) diffuseColor.rgb = vec3(0.85, 0.66, 0.32);
    } else if (max(max(c.r, c.g), c.b) < 0.008) { diffuseColor.rgb = vec3(1., 0.6, 0.15); zEm += vec3(1., 0.55, 0.12) * 0.9; }
  } else if (uZSkin < 7.5) {
    if (vZBody > 0.5) { float w = fract((d.y * 1.6 + atan(d.x, d.z) * 0.12 + nz * 0.08) * 5.); diffuseColor.rgb = mix(vec3(0.84, 0.76, 0.58), vec3(0.62, 0.52, 0.36), smoothstep(0.75, 0.85, w)) * (0.85 + nz * 0.3); if (w < 0.05) diffuseColor.rgb *= 0.5; }
    else if (green) diffuseColor.rgb = mix(c, vec3(0.7, 0.6, 0.42) * (0.6 + lum * 2.), 0.7);
    else if (max(max(c.r, c.g), c.b) < 0.008) { diffuseColor.rgb = vec3(1., 0.8, 0.25); zEm += vec3(1., 0.75, 0.2) * 0.9; }
  } else if (uZSkin < 8.5) {
    if (green) diffuseColor.rgb = mix(c, vec3(0.2, 0.24, 0.36) * (0.6 + lum * 2.4), 0.72);
    float cr = abs(zN3(d * 6. + vZSeed * 23.) - 0.5);
    if (vZBody > 0.5 && cr < 0.018) { diffuseColor.rgb = vec3(0.6, 0.95, 1.); zEm += vec3(0.4, 0.85, 1.) * 0.9; }
  } else {
    if (green) diffuseColor.rgb = mix(c, vec3(0.12, 0.07, 0.2) * (0.7 + lum * 2.6), 0.8);
    if (vZBody > 0.5 && zH3(floor(d * 38. + vZSeed * 7.)) > 0.975) { diffuseColor.rgb = vec3(1.); zEm += vec3(1., 0.85, 1.) * 0.9; }
    else if (max(max(c.r, c.g), c.b) < 0.008) { diffuseColor.rgb = vec3(1., 0.3, 0.85); zEm += vec3(1., 0.3, 0.85) * 0.9; }
  }
}
diffuseColor.rgb = mix(diffuseColor.rgb, vZTint.rgb, vZTint.a);`;
function patch(mat, depth) {
  mat.onBeforeCompile = sh => {
    if (!depth) sh.uniforms.uZSkin = ZSKIN;
    sh.vertexShader = DECL + '\n' + sh.vertexShader;
    if (depth) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 zN = vec3(0., 1., 0.); vec3 zPos = position; zDeform(zPos, zN); vec3 transformed = zPos;');
    else {
      sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal); vec3 zPos = position; zDeform(zPos, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = zPos;');
      sh.fragmentShader = FRAG_DECL + '\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_BITE).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vZGlow * 1.4 + vec3(vZHit * vZHit * 1.5 + vZHit * 0.3) + zEm;');
    }
  };
  mat.customProgramCacheKey = () => depth ? 'zdepth' : 'zbody';
  return mat;
}
const MAT = patch(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() }), false);
const DEPTH = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), true);

// a bubble shield: a soft glowing shell (Sunken Temple peas)
const BUB_MAT = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.); vN = mat3(modelViewMatrix * instanceMatrix) * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying vec3 vN; varying vec3 vV; void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV))); float a = pow(f, 2.4) * 0.9 + 0.05; gl_FragColor = vec4(mix(vec3(0.55, 1., 0.95), vec3(1.), pow(f, 5.)) * a, 1.); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
// ---------- the horde renderer ----------
const CAP = 72;
export class Horde {
  constructor(scene) {
    this.scene = scene; this.meshes = []; this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.p = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < MODELS.length; i++) {
      const g = buildGeo(i);
      const A = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4), C = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4);
      for (const a of [A, B, C]) a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('iA', A); g.setAttribute('iB', B); g.setAttribute('iC', C);
      const m = new THREE.InstancedMesh(g, MAT, CAP); m.customDepthMaterial = DEPTH; m.castShadow = true; m.receiveShadow = false; m.count = 0; m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(m); this.meshes.push({ m, A, B, C, n: 0 });
    }
    // little health bars over hurt peas (one draw call)
    this.bars = new HpBars(scene, 160);
    this.bub = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), BUB_MAT, CAP); this.bub.count = 0; this.bub.frustumCulled = false; this.bub.instanceMatrix.setUsage(THREE.DynamicDrawUsage); fxLayer(this.bub); scene.add(this.bub);
  }
  // list: [{ v (model), x, y, z, rot, scale, phase, walk, atk, hit, dead, wob, seed, spawn, tint:[r,g,b,k], hp (0..1), bar }]
  // cut (films only): { c: camera, p: the caster } — peas right in front of the film camera shrink away
  // film: an ultimate film is playing, so no health bars (up close they would fill the screen)
  draw(list, camera, cut, film) {
    for (const M of this.meshes) M.n = 0;
    this.bars.begin(); let nb = 0;
    let cx = 0, cy = 0, cz = 0, nx = 0, ny = 0, nz = 0, L = 0;
    if (cut) { cx = cut.c.x; cy = cut.c.y; cz = cut.c.z; nx = cut.p.x - cx; ny = cut.p.y - cy; nz = cut.p.z - cz; L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L; }
    for (const z of list) {
      const M = this.meshes[z.v]; if (!M || M.n >= CAP) continue;
      let sc = z.scale;
      if (cut) {
        const qx = z.x - cx, qy = (z.y || 0) + 0.7 - cy, qz = z.z - cz, t = qx * nx + qy * ny + qz * nz;
        if (t > -0.6 && t < Math.min(L * 0.62, L - 1.3)) { const perp = Math.hypot(qx - nx * t, qy - ny * t, qz - nz * t), rr = 0.95 + (L - t) * 0.1; if (perp < rr) sc *= clamp((perp - rr * 0.55) / (rr * 0.45), 0, 1); }
        if (sc < 0.03) continue;
      }
      const i = M.n++;
      this.q.setFromAxisAngle(this.up, z.rot); this.s.setScalar(sc); this.p.set(z.x, z.y || 0, z.z);
      this.m4.compose(this.p, this.q, this.s); M.m.setMatrixAt(i, this.m4);
      M.A.setXYZW(i, z.phase, z.walk, z.atk, z.hit); M.B.setXYZW(i, z.dead, z.wob, z.seed, z.spawn);
      const t = z.tint; M.C.setXYZW(i, t ? t[0] : 0, t ? t[1] : 0, t ? t[2] : 0, t ? t[3] : 0);
      if (z.bub && z.dead <= 0 && (z.spawn ?? 1) > 0.6 && nb < CAP) { const b = sc * (0.98 + 0.03 * Math.sin(z.phase * 1.7)); this.s.setScalar(b); this.p.set(z.x, (z.y || 0) + 0.76 * sc, z.z); this.m4.compose(this.p, this.q, this.s); this.bub.setMatrixAt(nb++, this.m4); }
      if (!film && z.bar && (z.hpf < 1 || z.lock) && z.dead <= 0 && (z.spawn ?? 1) > 0.35) this.bars.add(z.x, (z.y || 0) + 1.55 * z.scale, z.z, z.hpf, z.lock ? 1.45 : z.elite ? 1.3 : 0.9, (z.elite ? 1 : 0) + (z.lock ? 2 : 0));
    }
    for (const M of this.meshes) { M.m.count = M.n; if (M.n) { M.m.instanceMatrix.needsUpdate = true; M.A.needsUpdate = M.B.needsUpdate = M.C.needsUpdate = true; } }
    this.bub.count = nb; if (nb) this.bub.instanceMatrix.needsUpdate = true;
    this.bars.end();
  }
  dispose() { for (const M of this.meshes) { M.m.removeFromParent(); M.m.geometry.dispose(); } this.bars.mesh.removeFromParent(); this.bub.removeFromParent(); }
}

const BAR_VS = `attribute vec3 iPos; attribute vec3 iVal; varying vec2 vUv; varying vec3 vVal;
void main(){ vUv = position.xy + 0.5; vVal = iVal; vec4 mv = modelViewMatrix * vec4(iPos, 1.); mv.xy += position.xy * vec2(iVal.y, 0.13 + 0.05 * step(1.5, iVal.z)); gl_Position = projectionMatrix * mv; }`;
const BAR_FS = `varying vec2 vUv; varying vec3 vVal;
void main(){ vec2 q = abs(vUv - 0.5) * 2.; float lk = step(1.5, vVal.z), el = step(0.5, vVal.z - lk * 2.); float edge = step(0.9 - lk * 0.1, max(q.x * (1. + lk * 0.04), q.y * 0.95)); vec3 fill = el > 0.5 ? vec3(0.75, 0.3, 1.) : vec3(1., 0.25, 0.2); vec3 c = vUv.x < vVal.x ? fill : vec3(0.12, 0.08, 0.14); gl_FragColor = vec4(mix(c, mix(vec3(0.03, 0.02, 0.06), vec3(1., 0.85, 0.3), lk), edge), 0.95); }`;
class HpBars {
  constructor(scene, max) {
    this.max = max; const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.P = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.V = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.P.setUsage(THREE.DynamicDrawUsage); this.V.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iPos', this.P); g.setAttribute('iVal', this.V); g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: BAR_VS, fragmentShader: BAR_FS, transparent: true, depthWrite: false, depthTest: false }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; fxLayer(this.mesh); scene.add(this.mesh); this.g = g;
  }
  begin() { this.n = 0; }
  add(x, y, z, hp, w, flags) { if (this.n >= this.max) return; this.P.setXYZ(this.n, x, y, z); this.V.setXYZ(this.n, clamp(hp, 0, 1), w, +flags || 0); this.n++; }   // flags: 1 elite, 2 locked on
  end() { this.g.instanceCount = this.n; this.P.needsUpdate = this.V.needsUpdate = true; }
}
