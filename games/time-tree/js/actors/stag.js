// The great stag of Whisperwood. One model, two looks: Gloamhorn, grown over with the Gloom (deep violet
// fur, black thorns, glowing violet crystals, angry pink eyes), and Glimmerhorn, the same stag freed
// (cream-white fur with a soft golden glow, antlers in leaf and flower). The legs walk, trot and gallop,
// a front hoof can paw the ground, the body rears up on the hind legs, kneels, and the neck turns and
// dips so the antlers can sweep and charge.
import { THREE, worldMat, glowMat, blobGeo, tubeGeo, tint, merge, clamp, lerp, damp, smooth, TAU } from '../core/engine.js';

const V = THREE.Vector3;

// colours: [the Gloom's, freed]
export const PAL = {
  fur: ['#3a2652', '#ecd3a4'], pale: ['#5e4478', '#fff5de'], dark: ['#1b1029', '#7a5634'], mane: ['#2a1940', '#fbeccb'],
  antler: ['#55415f', '#f4dea6'], furE: ['#4a0f70', '#7a5410'], antlerE: ['#3a0a5a', '#9a7212']
};

// grey shading by height (darker underneath), so one material colour still has light and shade
function grade(g, lo, hi, y0, y1) {
  tint(g, '#ffffff'); const p = g.attributes.position, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) { const k = lerp(lo, hi, smooth(y0, y1, p.getY(i))); c.setXYZ(i, k, k, k); }
  return g;
}
const gray = (g, k) => tint(g, new THREE.Color(k, k, k));

export class StagModel {
  constructor(seed = 3) {
    this.t = 0; this.ph = 0; this.seed = seed;
    const root = this.root = new THREE.Group();
    this.lift = new THREE.Group(); root.add(this.lift);
    this.rear = new THREE.Group(); this.rear.position.set(0, 2.75, -1.45); this.lift.add(this.rear);
    this.body = new THREE.Group(); this.body.position.set(0, -2.75, 1.45); this.rear.add(this.body);
    const M = this.mats = {
      fur: worldMat({ vc: true, wrap: 0.3, rim: 1.1, emissive: PAL.furE[0], ei: 0.3 }),
      pale: worldMat({ vc: true, wrap: 0.35, rim: 1.0, emissive: PAL.furE[0], ei: 0.25 }),
      dark: worldMat({ vc: true, wrap: 0.25, rim: 0.9 }),
      mane: worldMat({ vc: true, wrap: 0.35, rim: 0.9, double: true }),
      antler: worldMat({ vc: true, wrap: 0.3, rim: 1.0, emissive: PAL.antlerE[0], ei: 0.3 }),
      thorn: worldMat({ color: '#170b22', rim: 1.2, emissive: '#5a1a8a', ei: 0.3 }),
      crystal: glowMat('#d050ff', { k: 1.9 }),
      eye: glowMat('#ff4fd8', { k: 3 }),
      leaf: worldMat({ vc: true, wrap: 0.6, rim: 1.4, emissive: '#3a7a10', ei: 0.35, double: true }),
      bloom: glowMat('#ffe9a0', { k: 1.6 })
    };
    M.fur.color.set(PAL.fur[0]); M.pale.color.set(PAL.pale[0]); M.dark.color.set(PAL.dark[0]); M.mane.color.set(PAL.mane[0]); M.antler.color.set(PAL.antler[0]);
    this.buildBody(); this.buildLegs(); this.buildHead();
    root.traverse(o => { if (o.isMesh && o.material !== M.crystal && o.material !== M.eye && o.material !== M.bloom) o.castShadow = true; });
    this.a = { speed: 0, gallop: 0, rear: 0, kneel: 0, neckPitch: 0, neckYaw: 0, neckRoll: 0, headPitch: 0, scrape: 0, flail: 0, breathe: 1, lie: 0, tuck: 0 };
    this.cur = Object.assign({}, this.a);
    this.pure = 0;
  }
  buildBody() {
    const M = this.mats, fur = [], pale = [], dark = [];
    const tor = blobGeo(1, 7, 2, 0.1, 1, 1.3); tor.scale(0.95, 1.0, 2.05); tor.translate(0, 3.0, -0.05); fur.push(grade(tor, 0.72, 1.05, 2.2, 3.8));
    const chest = blobGeo(1, 8, 2, 0.12, 1, 1.3); chest.scale(0.98, 1.12, 0.98); chest.translate(0, 2.95, 1.35); fur.push(grade(chest, 0.72, 1.05, 2.0, 3.9));
    const rump = blobGeo(1, 9, 2, 0.1, 1, 1.3); rump.scale(0.96, 0.98, 0.92); rump.translate(0, 3.05, -1.5); fur.push(grade(rump, 0.72, 1.05, 2.2, 3.9));
    const hump = blobGeo(0.7, 10, 1, 0.12); hump.scale(0.85, 0.7, 1.25); hump.translate(0, 3.72, 1.0); fur.push(grade(hump, 0.9, 1.1, 3.3, 4.2));
    const tail = blobGeo(0.32, 11, 1, 0.2); tail.scale(0.8, 1.3, 0.7); tail.rotateX(0.5); tail.translate(0, 3.38, -2.35); fur.push(gray(tail, 0.9));
    const belly = blobGeo(1, 12, 1, 0.1); belly.scale(0.6, 0.34, 1.5); belly.translate(0, 2.3, 0.15); pale.push(gray(belly, 0.95));
    const tu = blobGeo(0.24, 13, 1, 0.2); tu.scale(0.8, 1.2, 0.6); tu.rotateX(0.5); tu.translate(0, 3.25, -2.47); pale.push(gray(tu, 1));
    this.torso = new THREE.Mesh(merge(fur), M.fur); this.body.add(this.torso);
    this.body.add(new THREE.Mesh(merge(pale), M.pale));
    // thorns and crystals of the Gloom along the spine and shoulders
    const R = rngLite(this.seed), th = [], cr = [];
    for (let i = 0; i < 9; i++) {
      const z = -1.9 + i * 0.42, y = 3.85 + Math.sin((z + 2) / 4.2 * Math.PI) * 0.12 + (z > 0.6 ? 0.18 : 0);
      for (const s of [-1, 1]) { const c = new THREE.ConeGeometry(0.06, 0.4 + R() * 0.25, 5); c.rotateX(-0.7); c.rotateZ(s * (0.5 + R() * 0.3)); c.translate(s * (0.28 + R() * 0.12), y - 0.08, z); th.push(c); }
    }
    for (const [x, y, z, rx, rz, s] of [[0.15, 4.1, 1.15, -0.5, -0.3, 1.25], [-0.25, 4.0, 0.75, -0.3, 0.45, 1], [0.3, 3.95, 0.4, 0.2, -0.6, 0.85], [-0.1, 3.9, -0.25, 0.4, 0.25, 0.8], [0.55, 3.2, 1.9, 0.9, -0.8, 0.7], [-0.55, 3.25, 1.85, 0.9, 0.8, 0.65]]) {
      const c = new THREE.OctahedronGeometry(0.24, 0); c.scale(0.7 * s, 2 * s, 0.7 * s); c.rotateX(rx); c.rotateZ(rz); c.translate(x, y, z); cr.push(c);
      const c2 = new THREE.OctahedronGeometry(0.15, 0); c2.scale(0.7 * s, 1.7 * s, 0.7 * s); c2.rotateX(rx + 0.4); c2.rotateZ(rz - 0.5); c2.translate(x + 0.12, y - 0.1, z - 0.1); cr.push(c2);
    }
    this.backThorns = new THREE.Mesh(merge(th.map(g => g.toNonIndexed())), M.thorn); this.body.add(this.backThorns);
    this.crystals = [new THREE.Mesh(merge(cr.map(g => g.toNonIndexed())), M.crystal)]; this.body.add(this.crystals[0]);
  }
  buildLegs() {
    const M = this.mats; this.legs = [];
    const make = (front, side) => {
      const up = new THREE.Group(), knee = new THREE.Group();
      if (front) up.position.set(side * 0.52, 2.72, 1.42); else up.position.set(side * 0.56, 2.78, -1.45);
      const top = front ? [[0, 0.15, 0, 0.34], [0, -0.5, 0.05, 0.27], [0, -1.0, 0.02, 0.19], [0, -1.32, 0, 0.15]]
                        : [[0, 0.2, 0.05, 0.5], [0, -0.45, -0.12, 0.36], [0, -0.95, -0.3, 0.22], [0, -1.18, -0.38, 0.16]];
      up.add(new THREE.Mesh(grade(tubeGeo(top, 9), 0.7, 1, -1.3, 0.1), M.fur));
      if (front) knee.position.set(0, -1.32, 0); else knee.position.set(0, -1.18, -0.38);
      const low = front ? [[0, 0.04, 0, 0.14], [0, -0.6, 0, 0.105], [0, -1.18, 0, 0.1]] : [[0, 0.04, 0, 0.15], [0, -0.7, 0.12, 0.11], [0, -1.38, 0.2, 0.1]];
      knee.add(new THREE.Mesh(gray(tubeGeo(low, 7), 1), M.dark));
      const hoof = new THREE.CylinderGeometry(0.15, 0.2, 0.24, 8); hoof.translate(0, front ? -1.3 : -1.5, front ? 0.03 : 0.22);
      knee.add(new THREE.Mesh(gray(hoof, 0.55), M.dark));
      // a tuft of fur at the joint
      const tuft = blobGeo(0.2, 20 + this.legs.length, 1, 0.3); tuft.scale(1, 0.7, 1); knee.add(new THREE.Mesh(gray(tuft, 0.8), M.mane));
      up.add(knee); this.body.add(up);
      this.legs.push({ up, knee, front, side });
    };
    make(true, -1); make(true, 1); make(false, -1); make(false, 1);
  }
  buildHead() {
    const M = this.mats, R = rngLite(this.seed + 5);
    const neck = this.neck = new THREE.Group(); neck.position.set(0, 3.45, 1.75); this.body.add(neck);
    neck.add(new THREE.Mesh(grade(tubeGeo([[0, -0.1, -0.15, 0.74], [0, 0.45, 0.32, 0.64], [0, 0.9, 0.72, 0.52], [0, 1.22, 1.05, 0.44]], 10), 0.8, 1.05, 0, 1.3), M.fur));
    // a shaggy ruff down the front of the neck, and a mane down its back
    const mane = [];
    for (let i = 0; i < 16; i++) {
      const t = i / 15, a = (R() - 0.5) * 1.6;
      const c = new THREE.ConeGeometry(0.16, 0.7 + R() * 0.3, 4); c.translate(0, -0.3, 0); c.rotateX(Math.PI - 0.35); c.rotateY(a);
      c.translate(Math.sin(a) * 0.4, 0.15 + t * 1.0, 0.55 + t * 0.55 + Math.cos(a) * 0.25 - 0.25); mane.push(gray(c, 0.85 + R() * 0.2));
    }
    for (let i = 0; i < 10; i++) {
      const t = i / 9, s = i % 2 ? 1 : -1;
      const c = new THREE.ConeGeometry(0.13, 0.55, 4); c.translate(0, 0.25, 0); c.rotateX(-1.2 - t * 0.3); c.rotateZ(s * 0.25);
      c.translate(s * 0.08, 0.2 + t * 1.15, -0.25 + t * 0.85); mane.push(gray(c, 0.9));
    }
    neck.add(new THREE.Mesh(merge(mane.map(g => g.toNonIndexed())), M.mane));
    const thr = blobGeo(0.5, 14, 1, 0.12); thr.scale(0.62, 1.1, 0.45); thr.rotateX(-0.6); thr.translate(0, 0.75, 0.72); neck.add(new THREE.Mesh(gray(thr, 1), M.pale));
    // the head
    const head = this.head = new THREE.Group(); head.position.set(0, 1.3, 1.12); neck.add(head);
    const hg = []; const h0 = blobGeo(0.5, 15, 2, 0.08); h0.scale(0.78, 0.8, 1.05); h0.translate(0, 0.06, 0.2); hg.push(grade(h0, 0.85, 1.05, -0.3, 0.4));
    hg.push(grade(tubeGeo([[0, 0.02, 0.4, 0.36], [0, -0.1, 0.82, 0.3], [0, -0.24, 1.2, 0.21]], 10), 0.85, 1.05, -0.4, 0.2));
    for (const s of [-1, 1]) { const e = new THREE.ConeGeometry(0.2, 0.78, 6); e.scale(1, 1, 0.42); e.translate(0, 0.39, 0); e.rotateX(-0.25); e.rotateZ(s * -0.72); e.rotateY(s * 0.35); e.translate(s * 0.3, 0.38, -0.08); hg.push(gray(e, 0.95)); }
    head.add(new THREE.Mesh(merge(hg.map(g => g.toNonIndexed())), M.fur));
    const nose = new THREE.SphereGeometry(0.16, 10, 8); nose.scale(1.25, 0.8, 0.8); nose.translate(0, -0.26, 1.32); head.add(new THREE.Mesh(gray(nose, 0.6), M.dark));
    const ears = []; for (const s of [-1, 1]) { const e = new THREE.ConeGeometry(0.11, 0.52, 6); e.scale(1, 1, 0.32); e.translate(0, 0.33, 0.04); e.rotateX(-0.25); e.rotateZ(s * -0.72); e.rotateY(s * 0.35); e.translate(s * 0.3, 0.38, -0.06); ears.push(gray(e, 1)); }
    head.add(new THREE.Mesh(merge(ears.map(g => g.toNonIndexed())), M.pale));
    this.eyes = [];
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), M.eye); e.scale.set(1, 0.55, 0.6); e.rotation.z = s * 0.4; e.position.set(s * 0.33, 0.17, 0.44); head.add(e); this.eyes.push(e); }
    // the antlers: two great beams with tines, grown over with black thorns and violet crystals while sick,
    // and (hidden until he is freed) leaves and little glowing flowers
    const ant = new THREE.Group(); ant.position.set(0, 0.42, 0.02); head.add(ant); this.antlers = ant;
    const bone = [], thorns = [], crys = [], leaves = [], blooms = []; this.tips = [];
    for (const s of [-1, 1]) {
      const X = (p) => [p[0] * s, p[1], p[2], p[3]];
      const beam = [[0.2, 0, 0, 0.17], [0.55, 0.55, -0.15, 0.15], [0.95, 1.2, -0.25, 0.13], [1.3, 1.9, -0.1, 0.11], [1.55, 2.6, 0.15, 0.085], [1.62, 3.2, 0.35, 0.055], [1.5, 3.62, 0.45, 0.02]].map(X);
      bone.push(grade(tubeGeo(beam, 8), 0.75, 1.1, 0, 3.6));
      const tines = [[[0.45, 0.42, -0.1, 0.1], [0.62, 0.62, 0.3, 0.07], [0.72, 0.78, 0.62, 0.02]], [[0.95, 1.2, -0.25, 0.09], [1.05, 1.6, 0.15, 0.065], [1.1, 1.95, 0.55, 0.02]],
        [[1.3, 1.9, -0.1, 0.08], [1.7, 2.25, 0.0, 0.055], [2.08, 2.52, 0.12, 0.02]], [[1.55, 2.6, 0.15, 0.07], [1.45, 3.0, 0.6, 0.05], [1.3, 3.32, 0.92, 0.02]], [[1.58, 2.9, 0.25, 0.06], [1.9, 3.05, 0.05, 0.04], [2.22, 3.18, -0.18, 0.015]]];
      for (const T of tines) { bone.push(grade(tubeGeo(T.map(X), 6), 0.85, 1.12, 0, 3.6)); const tip = X(T[T.length - 1]); this.tips.push(new V(tip[0], tip[1], tip[2])); }
      this.tips.push(new V(beam[6][0], beam[6][1], beam[6][2]));
      // thorns along the beam
      for (let i = 1; i < 6; i++) {
        const p = beam[i], q = beam[i - 1];
        for (let k = 0; k < 2; k++) { const c = new THREE.ConeGeometry(0.05, 0.3, 4); c.translate(0, 0.15, 0); c.rotateZ(s * (-1.2 - R() * 0.8)); c.rotateY(R() * TAU); const u = 0.3 + k * 0.4; c.translate(lerp(q[0], p[0], u), lerp(q[1], p[1], u), lerp(q[2], p[2], u)); thorns.push(c); }
      }
      // crystals at three tips
      for (const T of [tines[2], tines[3], tines[4]]) { const p = X(T[2]); const c = new THREE.OctahedronGeometry(0.16, 0); c.scale(0.7, 1.9, 0.7); c.rotateZ(-s * 0.4); c.translate(p[0], p[1] + 0.12, p[2]); crys.push(c); }
      // leaves and flowers (for later)
      for (let i = 0; i < 14; i++) {
        const b = beam[1 + (i % 5)], l = new THREE.SphereGeometry(0.14, 6, 4); l.scale(1, 0.22, 2.1); l.translate(0, 0, 0.22); l.rotateX(-0.6 - R() * 0.8); l.rotateY(R() * TAU); l.translate(b[0] + (R() - 0.5) * 0.2, b[1] + (R() - 0.5) * 0.25, b[2] + (R() - 0.5) * 0.2);
        leaves.push(tint(l, new THREE.Color().setHSL(0.24 + R() * 0.08, 0.7, 0.45 + R() * 0.15)));
      }
      for (let i = 0; i < 7; i++) { const b = beam[2 + (i % 4)], f = new THREE.IcosahedronGeometry(0.09, 0); f.translate(b[0] + (R() - 0.5) * 0.3, b[1] + 0.12 + R() * 0.15, b[2] + (R() - 0.5) * 0.3); blooms.push(f); }
    }
    ant.add(new THREE.Mesh(merge(bone.map(g => g.toNonIndexed())), M.antler));
    this.antlerThorns = new THREE.Mesh(merge(thorns.map(g => g.toNonIndexed())), M.thorn); ant.add(this.antlerThorns);
    this.crystals.push(new THREE.Mesh(merge(crys.map(g => g.toNonIndexed())), M.crystal)); ant.add(this.crystals[1]);
    this.leaves = new THREE.Mesh(merge(leaves.map(g => g.toNonIndexed())), M.leaf); this.leaves.visible = false; ant.add(this.leaves);
    this.blooms = new THREE.Mesh(merge(blooms.map(g => g.toNonIndexed())), M.bloom); this.blooms.visible = false; ant.add(this.blooms);
  }
  // 0 = Gloamhorn, 1 = Glimmerhorn (and anything between, while he is being freed)
  setPure(k) {
    this.pure = k; const M = this.mats, c = new THREE.Color(), c2 = new THREE.Color();
    const mix = (pair) => c.set(pair[0]).lerp(c2.set(pair[1]), k);
    M.fur.color.copy(mix(PAL.fur)); M.pale.color.copy(mix(PAL.pale)); M.dark.color.copy(mix(PAL.dark)); M.mane.color.copy(mix(PAL.mane)); M.antler.color.copy(mix(PAL.antler));
    M.fur.emissive.copy(mix(PAL.furE)); M.pale.emissive.copy(mix(PAL.furE)); M.antler.emissive.copy(mix(PAL.antlerE));
    M.fur.emissiveIntensity = lerp(0.35, 0.28, k);
    M.eye.color.set('#ff4fd8').lerp(c2.set('#ffe28a'), k).multiplyScalar(lerp(3, 2.2, k));
    const thornK = 1 - smooth(0.05, 0.5, k);
    this.backThorns.visible = this.antlerThorns.visible = thornK > 0.01;
    this.backThorns.scale.setScalar(Math.max(0.01, thornK)); this.antlerThorns.scale.setScalar(Math.max(0.01, thornK));
    for (const c of this.crystals) c.visible = k < 0.35;
    const g = smooth(0.4, 1, k); this.leaves.visible = this.blooms.visible = g > 0.01;
    this.leaves.scale.setScalar(Math.max(0.01, g)); this.blooms.scale.setScalar(Math.max(0.01, g));
  }
  // where an antler tip is in the world (for orbs, sparks)
  tipWorld(i, out) { return this.antlers.localToWorld(out.copy(this.tips[i % this.tips.length])); }
  headWorld(out) { return this.head.localToWorld(out.set(0, 0, 0.6)); }
  // move the parts towards the wanted pose
  update(dt) {
    this.t += dt;
    const A = this.a, C = this.cur, t = this.t;
    for (const k of ['gallop', 'rear', 'kneel', 'neckPitch', 'neckYaw', 'neckRoll', 'headPitch', 'scrape', 'flail', 'lie']) C[k] = damp(C[k], A[k], A.snap && A.snap[k] ? A.snap[k] : 7, dt);
    C.tuck = damp(C.tuck || 0, A.tuck || 0, 9, dt);
    C.speed = damp(C.speed, A.speed, 6, dt);
    const sp = C.speed, gal = C.gallop, stride = lerp(3.4, 6.2, gal);
    this.ph += dt * sp / stride * TAU;
    const amp = clamp(sp / 5, 0, 1) * lerp(0.45, 0.8, gal);
    const off = gal > 0.5 ? [0, 0.12, 0.52, 0.64] : [0, 0.5, 0.5, 0];
    const kneel = C.kneel, lie = C.lie;
    this.legs.forEach((L, i) => {
      const ph = this.ph + off[i] * TAU, sw = Math.sin(ph) * amp, kb = Math.max(0, Math.sin(ph + 1.3)) * amp * 1.5;
      let ux = -sw, kx = L.front ? kb : -kb * 0.8;
      if (L.front) {
        ux = lerp(ux, -0.55 - Math.sin(t * 9 + i) * 0.35, C.flail); kx = lerp(kx, 1.25, C.flail);
        if (i === 0 && C.scrape > 0.01) { ux = lerp(ux, -0.35 + Math.sin(t * 13) * 0.55, C.scrape); kx = lerp(kx, 0.55 + Math.max(0, Math.sin(t * 13 + 1.5)) * 0.6, C.scrape); }
        ux = lerp(ux, -0.95, kneel); kx = lerp(kx, 2.1, kneel);
      } else {
        ux += C.rear; ux = lerp(ux, 0.55, kneel * 0.6 + lie * 0.4); kx = lerp(kx, -1.0, kneel * 0.6 + lie * 0.4);
      }
      // a leap: front legs folded up under the chest, hind legs stretched out behind
      if (C.tuck > 0.01) { ux = lerp(ux, L.front ? -1.05 : 0.85, C.tuck); kx = lerp(kx, L.front ? 1.8 : -0.5, C.tuck); }
      L.up.rotation.x = ux; L.knee.rotation.x = kx;
    });
    // the body: rearing, kneeling, galloping
    const bob = Math.abs(Math.sin(this.ph)) * 0.22 * gal * clamp(sp / 8, 0, 1) + Math.abs(Math.sin(this.ph * 2)) * 0.05 * (1 - gal) * clamp(sp / 3, 0, 1);
    this.rear.rotation.x = -C.rear + kneel * 0.22 + Math.sin(this.ph) * 0.05 * gal * clamp(sp / 8, 0, 1) - lie * 0.05;
    this.lift.position.y = bob - kneel * 1.05 - lie * 1.55;
    this.torso.scale.y = 1 + Math.sin(t * 1.7) * 0.015 * C.breathe;
    // the neck and head
    this.neck.rotation.x = C.neckPitch + Math.sin(t * 1.7 + 0.5) * 0.025;
    this.neck.rotation.y = C.neckYaw; this.neck.rotation.z = C.neckRoll;
    this.head.rotation.x = C.headPitch;
  }
}

function rngLite(seed) { let s = (seed * 9301 + 49297) % 233280; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
