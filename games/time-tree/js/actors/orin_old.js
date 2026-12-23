// Old Orin. Under the crown, the hood and four metres of cloak there was never anybody big: only a very small, very old
// bean in a Keeper's robe that has been washed ten thousand times, with a white beard, half a blue ribbon round his brow
// and a leaf that has hung its head for nine thousand volumes. He moves like everybody else (actors/bean.js), and has a
// few things of his own: heavy eyelids, brows that can say something, sleeves, a tear now and then, and a leaf that can
// still turn green.
import { THREE, worldMat, tint, merge, tubeGeo, clamp, lerp, damp, smooth, TAU } from '../core/engine.js';
import { BeanRig, leafGeo } from './bean.js';
import { BrowRibbon } from './ribbonwear.js';

const V = THREE.Vector3, PI = Math.PI, UP = new V(0, 1, 0), _a = new V(), _b = new V();
const SKIN = '#c2d79a', ROBE = ['#6288bd', '#3a547f'], GOLD = '#c9a24e', SNOW = '#fbf9f2';

// ---------- his robe ----------
// (a = 0 is the front) wide at the hem, falling in folds, a gold seam down the front, two patches
const PROF = [[0.436, 0.625], [0.454, 0.59], [0.468, 0.52], [0.484, 0.4], [0.505, 0.28], [0.532, 0.17], [0.562, 0.08], [0.578, 0.035]], RN = 72, RM = PROF.length;
function robeGeo() {
  const P = [], C = [], I = [], hi = new THREE.Color(ROBE[0]), lo = new THREE.Color(ROBE[1]), g = new THREE.Color(GOLD), pt = new THREE.Color('#8ea3b4'), c = new THREE.Color();
  for (let i = 0; i <= RN; i++) {
    const a = i / RN * TAU, w = Math.atan2(Math.sin(a), Math.cos(a));
    for (let j = 0; j < RM; j++) {
      let [r, y] = PROF[j]; const v = j / (RM - 1), f = Math.sin(a * 11 + Math.sin(a * 3) * 1.2); r *= 1 + f * 0.03 * v * v; if (j === RM - 1) y += 0.016 * Math.sin(a * 7 + 1) + 0.012 * Math.sin(a * 17);
      let z = Math.cos(a) * r; if (z < 0) z *= 1 - 0.1 * Math.sin(PI * clamp(y / 1.1, 0, 1)); P.push(Math.sin(a) * r, y, z);
      c.copy(hi).lerp(lo, clamp(v * 0.85 + f * 0.16 * v, 0, 1)); if (j === 0 || Math.abs(w) < 0.04) c.copy(g); else if ((Math.abs(w - 1.15) < 0.17 && j > 2 && j < 5) || (Math.abs(w + 2.1) < 0.2 && j > 3 && j < 6)) c.copy(pt); C.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < RN; i++) for (let j = 0; j < RM - 1; j++) { const a = i * RM + j, b = a + RM; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I); q.computeVertexNormals(); return q;
}

// ---------- his beard: a sheet of locks from cheek to cheek, down to a point on his belly ----------
function beardGeo() {
  const nu = 48, nv = 16, P = [], C = [], I = [], w = new THREE.Color(SNOW), g = new THREE.Color('#b9bccb'), c = new THREE.Color();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu * 2 - 1, au = Math.abs(u), v = j / nv, lk = Math.cos(u * 19 + Math.sin(v * 2.6 + u * 3) * 0.9), top = 0.668 + 0.05 * u * u, tip = 0.17 + 0.4 * Math.pow(au, 1.35) + 0.035 * lk * (1 - au), y = lerp(top, tip, v), a = u * 1.0 * (1 - 0.33 * v);
    const base = lerp(0.42, 0.476, smooth(0.67, 0.615, y)) - 0.03 * smooth(0.72, 1, au), r = base + smooth(0, 0.2, v) * (0.02 + 0.095 * (1 - au * au) * Math.sin(PI * clamp(v * 0.84 + 0.08, 0, 1)) + lk * 0.015); P.push(Math.sin(a) * r, y, Math.cos(a) * r);
    c.copy(w).lerp(g, clamp(0.42 - lk * 0.42 + v * 0.12, 0, 1) * 0.8); C.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I); q.computeVertexNormals(); return q;
}
// white hair at the back of the head, under the ribbon
function hairGeo() {
  const L = []; for (let i = 0; i < 17; i++) { const a = lerp(1.62, TAU - 1.62, i / 16), k = (Math.sin(i * 7.3) + 1) / 2, g = leafGeo(0.2 + k * 0.07, 0.062, 0.35, 0.3, 5); g.rotateX(PI - 0.42 - k * 0.2); g.rotateY(a); g.translate(Math.sin(a) * 0.35, 0.93, Math.cos(a) * 0.335); L.push(tint(g, new THREE.Color(SNOW).multiplyScalar(0.86 + k * 0.14))); }
  return merge(L);
}

const v3 = (x, y, z) => new V(x, y, z), two = (x, y, z) => [v3(-x, y, z), v3(x, y, z)];
// what he can do with himself: hands, feet, how far he bends, how low he sits (sit: the robe lies over his knees)
export const OLD = {
  stand: { lean: 0.16 },
  hold: { h: two(0.17, 0.27, 0.54), f: two(0.21, 0.06, 0.46), lean: 0.2, sit: 1 },
  open: { h: two(0.36, 0.44, 0.52), f: two(0.2, 0.06, 0.44), lean: 0.04, sit: 1 },
  floor: { h: two(0.3, 0.24, 0.44), f: two(0.2, 0.06, 0.44), lean: 0.12, sit: 1 },
  lap: { h: two(0.2, 0.3, 0.47), f: two(0.17, -0.2, 0.5), lean: 0.02, sit: 1 },
  step: { h: two(0.17, 0.42, 0.5), f: two(0.17, -0.2, 0.5), lean: 0.12, sit: 1 },
  brow: { h: [v3(-0.27, 0.92, 0.37), v3(0.2, 0.36, 0.5)], f: two(0.2, 0.06, 0.44), lean: 0.06, sit: 1 },
  wipe: { h: [v3(-0.19, 0.3, 0.46), v3(0.17, 0.79, 0.5)], f: two(0.17, -0.2, 0.5), lean: 0.1, sit: 1 },
  carry: { h: two(0.17, 0.36, 0.52), lean: 0.12 },
  give: { h: two(0.17, 0.58, 0.66), lean: 0.02 },
  show: { h: [v3(-0.46, 0.74, 0.34), v3(0.24, 0.42, 0.44)], lean: 0.06 },
  write: { h: [v3(-0.1, 0.46, 0.5), v3(0.24, 0.36, 0.46)], f: two(0.17, -0.2, 0.5), lean: 0.2, sit: 1 },
  wave: { h: [v3(-0.5, 1.02, 0.18), v3(0.3, 0.4, 0.3)], lean: 0 }
};

export class OldOrin {
  constructor() {
    const rig = this.rig = new BeanRig({ body: SKIN, belly: '#eef0d6', leaf: '#9a7a46', boots: '#4a3a2e', scale: 0.94, noScarf: true, fine: true }), body = rig.body; this.root = rig.root; rig.mouth.visible = false;
    const cloth = worldMat({ vc: true, double: true, wrap: 0.55, rim: 0.7, bounce: 0.25 }), white = worldMat({ vc: true, double: true, wrap: 0.75, rim: 0.9, bounce: 0.3 }); cloth.shadowSide = white.shadowSide = THREE.BackSide; const put = (g, m, p = body) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    this.robe = put(robeGeo(), cloth); this.robe0 = this.robe.geometry.attributes.position.array.slice(); this.sit = this.sitW = 0;
    this.beard = put(beardGeo(), white); put(hairGeo(), white);
    // the ends of his moustache hang; when he smiles they do not
    this.lip = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(0, 0.662, 0.44); body.add(g); put(tint(tubeGeo([[s * 0.004, 0, 0, 0.012], [s * 0.06, 0.004, 0.03, 0.034], [s * 0.125, -0.016, 0.014, 0.036], [s * 0.19, -0.062, -0.036, 0.022], [s * 0.226, -0.112, -0.07, 0.004]], 9), SNOW), white, g); return g; });
    this.brows = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * 0.15, 0.893, 0.385); body.add(g); put(tint(tubeGeo([[s * -0.085, -0.008, 0.03, 0.012], [s * -0.03, 0.01, 0.022, 0.027], [s * 0.035, 0.008, 0.0, 0.029], [s * 0.095, -0.014, -0.045, 0.02], [s * 0.125, -0.04, -0.075, 0.004]], 8), SNOW), white, g); return g; });
    // eyelids that come down as far as he likes
    const skin = worldMat({ color: SKIN, wrap: 0.55, rim: 1.2 }), dome = new THREE.SphereGeometry(0.1, 18, 8, 0, TAU, 0, PI / 2); this.lids = rig.eyes.map(e => { const g = new THREE.Group(); g.scale.set(1.06, 1.33, 0.64); const m = new THREE.Mesh(dome, skin); g.add(m); e.g.add(g); return m; });
    const wet = new THREE.MeshBasicMaterial({ color: '#e4f6ff', transparent: true, opacity: 0.85 }), drop = new THREE.SphereGeometry(0.02, 10, 8).scale(1, 1.45, 0.8); this.tears = [-1, 1].map(s => { const m = new THREE.Mesh(drop, wet); m.visible = false; body.add(m); return { m, s, t: -1 }; });
    // sleeves: from the wrist a little way up towards the shoulder
    const cg = new THREE.CylinderGeometry(0.072, 0.142, 0.25, 16, 1, true).translate(0, 0.055, 0), tg = new THREE.TorusGeometry(0.14, 0.013, 6, 18).rotateX(PI / 2).translate(0, -0.07, 0); this.sleeves = [0, 1].map(() => put(merge([tint(cg.clone(), ROBE[0]), tint(tg.clone(), GOLD)]), cloth, rig.pivot));
    this.ribbon = new BrowRibbon(rig); this.pull = null;
    this.leafM = rig.sprout.children[0].material; this.brown = new THREE.Color('#9a7a46'); this.green = new THREE.Color('#6fce4c'); this.leaf0 = rig.sprout.children.slice(1).map(l => l.rotation.z);
    // how he feels (each eased towards): lid 0 open .. 1 shut, brow -1 sorrow .. 1 wonder, smile 0..1, fresh: his leaf, 0 withered .. 1 green, up: how far the leaf has unfolded
    this.w = { lid: 0.34, brow: -0.4, smile: 0, fresh: 0, up: 1 }; this.c = { ...this.w }; this.pos = new V(); this.yaw = 0; this.speed = 0; this.P = OLD.stand; this.pose = { h0: null, h1: null, f0: null, f1: null, lean: 0, twist: 0, bob: 0 }; this.twist = 0; this.nod = 0; this.t = 0; this.heart = new V(); this.shut = false; this.talk = 0;
  }
  addTo(scene) { this.rig.addTo(scene); return this; }
  remove() { this.rig.remove(); }
  show(on) { this.root.visible = on; }
  get shown() { return this.root.visible; }
  do(name, o = {}) { this.P = OLD[name] || OLD.stand; this.act = name; Object.assign(this.w, o); return this; }
  at(x, y, z, yaw = this.yaw) { this.pos.set(x, y, z); this.yaw = yaw; return this; }
  // at once, without getting there first
  snap() { Object.assign(this.c, this.w); this.sit = (this.P.sit || 0) + 0.02; this.ribbon.ends.last = null; for (let i = 0; i < 30; i++) this.update(1 / 30); return this; }
  // a tear from one eye (0 the right, 1 the left)
  tear(i = 0) { this.tears[i].t = 0; }
  look(x, y) { this.rig.look.set(x, y); }
  // his head follows somebody (a point in the world), as far as a bean can turn
  watch(p, k = 1) { if (!p) { this.rig.look.set(0, 0); this.turn = 0; return; } const a = Math.atan2(p.x - this.pos.x, p.z - this.pos.z) - this.yaw, d = Math.atan2(Math.sin(a), Math.cos(a)), h = Math.hypot(p.x - this.pos.x, p.z - this.pos.z), e = Math.atan2(p.y - this.pos.y - 0.75, h); this.turn = clamp(d, -0.7, 0.7) * 0.6 * k; this.rig.look.set(clamp(d * 1.6, -1, 1) * k, clamp(e * 2.2, -1, 1) * k); }
  update(dt) {
    const c = this.c, w = this.w, rig = this.rig, P = this.P, Q = this.pose, t = this.t += dt; for (const k in w) c[k] = damp(c[k], w[k], k === 'fresh' ? 1.2 : 5, dt); const old = Math.sin(t * 1.7) * 0.012 + Math.sin(t * 13) * 0.0016;   // (old hands are never quite still)
    if (P.h) { Q.h0 = (this._h0 || (this._h0 = new V())).copy(P.h[0]); Q.h1 = (this._h1 || (this._h1 = new V())).copy(P.h[1]); Q.h0.y += old; Q.h1.y += old * 0.8; if (this.act === 'wave') Q.h0.x += Math.sin(t * 7) * 0.09; if (this.act === 'write') Q.h0.set(Q.h0.x + ((t * 0.09) % 0.2) - 0.08, Q.h0.y + Math.sin(t * 15) * 0.008, Q.h0.z + Math.sin(t * 11) * 0.008); } else Q.h0 = Q.h1 = null;
    if (P.f) { Q.f0 = P.f[0]; Q.f1 = P.f[1]; } else Q.f0 = Q.f1 = null; Q.lean = (P.lean || 0) + this.nod + this.talk * Math.sin(t * 9) * 0.02; Q.twist = this.twist + (this.turn || 0); Q.bob = P.sit ? -0.03 : 0;
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw; if (this.shut) rig.blink = 1; else if (rig.blink > 0.5) rig.blink = 0; rig.update(dt, { speed: this.speed, ground: true, vy: 0, mode: 'ground', pose: Q });
    // the robe over his knees
    const s = damp(this.sit, P.sit || 0, 7, dt); if (Math.abs(s - this.sit) > 1e-4) { this.sit = s; const b = this.robe0, A = this.robe.geometry.attributes.position, p = A.array; for (let i = 0; i < b.length; i += 3) { const y = b[i + 1], z = b[i + 2], u = smooth(0.42, 0.06, y) * smooth(-0.1, 0.4, z) * s; p[i + 2] = z + u * 0.2; p[i + 1] = y + u * 0.07 * smooth(0.5, 0.1, Math.abs(b[i])); } A.needsUpdate = true; this.robe.geometry.computeVertexNormals(); }
    for (let i = 0; i < 2; i++) { const h = rig.hands[i].position, S = this.sleeves[i]; _a.set((i ? 1 : -1) * 0.34, 0.6, 0.06).sub(h).normalize(); S.position.copy(h).addScaledVector(_a, 0.045); S.quaternion.setFromUnitVectors(UP, _a); }
    // his face
    for (const m of this.lids) m.rotation.x = lerp(-1.2, 0.95, clamp(c.lid, 0, 1)); this.brows.forEach((g, i) => { const d = i ? 1 : -1; g.rotation.z = d * -c.brow * -0.32 * (c.brow < 0 ? 1 : 0.25); g.position.y = 0.893 + Math.max(0, c.brow) * 0.035 - Math.max(0, -c.brow) * 0.008; });
    this.lip.forEach((g, i) => { const d = i ? 1 : -1; g.rotation.z = d * (c.smile * 0.42 - 0.04) + d * Math.sin(t * 16) * 0.05 * this.talk; g.position.y = 0.662 + Math.abs(Math.sin(t * 11)) * 0.012 * this.talk; });
    this.beard.rotation.x = -Math.abs(Math.sin(t * 11)) * 0.03 * this.talk;
    for (const q of this.tears) { if (q.t < 0) { q.m.visible = false; continue; } q.t += dt / 1.9; const k = q.t; if (k >= 1) { q.t = -1; q.m.visible = false; continue; } q.m.visible = true; const e = k < 0.35 ? k / 0.35 * 0.12 : 0.12 + Math.pow((k - 0.35) / 0.65, 1.6) * 0.88; q.m.position.set(q.s * (0.165 + e * 0.045), lerp(0.672, 0.56, e), lerp(0.402, 0.462, e)); q.m.scale.setScalar(smooth(0, 0.3, k) * (1 - smooth(0.85, 1, k))); }
    // his leaf
    const sp = rig.sprout, u = c.up; sp.scale.setScalar(Math.max(0.01, u)); this.leafM.color.copy(this.brown).lerp(this.green, c.fresh); sp.children.slice(1).forEach((l, i) => { l.rotation.z = this.leaf0[i] * (1 + (1 - c.fresh) * 0.95) + Math.sin(t * 2 + i) * 0.03; });
    this.ribbon.update(dt, true, this.pull);
    // where the Heart is when he holds it
    rig.pivot.localToWorld(this.heart.copy(rig.hands[0].position).add(rig.hands[1].position).multiplyScalar(0.5).add(_b.set(0, 0.13, 0.07)));
  }
}
