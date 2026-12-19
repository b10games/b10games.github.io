// The bean: every player is one (the same round little bean as in Bean Farm). Big eyes and a face that
// reacts (determined while fighting, squeezed shut when hit, dizzy when knocked down), stubby arms and
// legs, and a weapon that is often bigger than the bean itself.
// The weapon is driven by the attack animations in anims.js: each one is a path for the blade around the
// bean, so swings sweep in big arcs. The arms reach for the handle (they stretch a little, cartoon style)
// and the slash trail samples the blade many times per frame so fast swings still draw smooth arcs.
import { THREE, T, toonGradient, clamp, lerp, damp, smooth, fxLayer, DEG } from './engine.js';
import { ANIMS, animPose } from './anims.js';
import { WEAPONS } from './weapons.js';

// ---------- the bean shape ----------
const P_EXP = 2.35;
export function beanProfile(o = {}) {
  const H = o.H ?? 1.1, rb = o.rb ?? 0.47, rt = o.rt ?? 0.42, depth = o.depth ?? 0.84, bend = o.bend ?? 0.075;
  const r = v => { const t = Math.abs(2 * v - 1); return lerp(rb, rt, v) * Math.pow(Math.max(0, 1 - Math.pow(t, P_EXP)), 1 / P_EXP); };
  const bz = v => { const t = 2 * v - 1; return bend * (1 - t * t); };
  return { H, depth, r, bz };
}
export function beanGeometry(o = {}, segs = 34, rings = 26) {
  const pf = beanProfile(o), pos = [], idx = [], uv = [];
  for (let i = 0; i <= rings; i++) {
    const v = i / rings, y = v * pf.H, r = pf.r(v), b = pf.bz(v);
    for (let j = 0; j <= segs; j++) { const a = (j / segs) * Math.PI * 2 + Math.PI; pos.push(Math.sin(a) * r, y, Math.cos(a) * r * pf.depth + b); uv.push(j / segs, v); }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) { const a = i * (segs + 1) + j, b = a + segs + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let j = 0; j <= segs; j++) { n.setXYZ(j, 0, -1, 0); n.setXYZ(rings * (segs + 1) + j, 0, 1, 0); }
  g.computeBoundingSphere(); g.userData.pf = pf;
  return g;
}

const GEO = {
  eyeW: new THREE.SphereGeometry(1, 20, 14), iris: new THREE.SphereGeometry(1, 16, 12), shine: new THREE.SphereGeometry(1, 8, 6),
  arc: new THREE.TorusGeometry(0.06, 0.017, 6, 14, Math.PI), mouthArc: new THREE.TorusGeometry(0.06, 0.016, 6, 14, Math.PI),
  half: new THREE.CircleGeometry(0.075, 18, Math.PI, Math.PI), disc: new THREE.CircleGeometry(1, 18),
  brow: new THREE.CapsuleGeometry(0.014, 0.07, 3, 6), stroke: new THREE.CapsuleGeometry(0.016, 0.085, 3, 6),
  arm: new THREE.CapsuleGeometry(0.068, 0.2, 4, 10), hand: new THREE.SphereGeometry(0.084, 12, 10),
  leg: new THREE.CapsuleGeometry(0.075, 0.08, 4, 10), foot: new THREE.SphereGeometry(1, 14, 10), blob: new THREE.CircleGeometry(0.6, 24),
  ring: new THREE.RingGeometry(0.66, 0.76, 40), tongue: new THREE.CircleGeometry(0.035, 12), star: new THREE.OctahedronGeometry(0.07, 0)
};
GEO.brow.rotateZ(Math.PI / 2);
const MAT = {
  white: T('#ffffff'), ink: T('#1b2233'), iris: T('#20232f'), mouth: T('#5a1f2a'), tongue: T('#ff7a8a'),
  shine: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  cheek: new THREE.MeshBasicMaterial({ color: 0xff6f8e, transparent: true, opacity: 0.45, depthWrite: false }),
  blob: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false }),
  star: new THREE.MeshBasicMaterial({ color: 0xffe14d })
};
{ const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.6, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  MAT.blob.map = new THREE.CanvasTexture(c); }

const BODY_GEO = {}; let DETAIL = 2;
const bodyGeo = l => BODY_GEO[l] || (BODY_GEO[l] = l >= 3 ? beanGeometry({}, 56, 42) : l === 2 ? beanGeometry({}) : beanGeometry({}, 18, 13));   // 3 = Ultra High
export function setBeanDetail(l) { DETAIL = l; }

// blade direction in the bean's own space: az around (0 = ahead, -90 = its right), el up
export function bladeDir(az, el, out = new THREE.Vector3()) { const a = az * DEG, e = el * DEG; return out.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); }
const SHOULDER = new THREE.Vector3(0, 0.74, 0.06);
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
const DOWN = new THREE.Vector3(0, -1, 0), FWD = new THREE.Vector3(0, 0, 1), UPV = new THREE.Vector3(0, 1, 0);

// ---------- emotes ----------
// every emote moves the body for a few seconds; the free (left) arm, the weapon, hops, twists and the face
function emotePose(E, P, wp) {
  const t = E.t, inn = smooth(0, 0.15, t) * (1 - smooth(E.dur - 0.25, E.dur, t));
  switch (E.id) {
    case 'wave':     // the free arm waves high above the head, a happy little bounce
      P.aLz = lerp(P.aLz, 2.55 + Math.sin(t * 11) * 0.4, inn); P.aLx = lerp(P.aLx, -0.2, inn); P.roll = Math.sin(t * 5.5) * 0.07 * inn; P.py = Math.abs(Math.sin(t * 5.5)) * 0.05 * inn; P.expr = 'happy'; break;
    case 'dance': {  // hop, twist, swing the legs and the weapon to the beat
      const b = t * 7.5; P.py = Math.abs(Math.sin(b)) * 0.22 * inn; P.twist = Math.sin(b * 0.5) * 0.75 * inn; P.roll = Math.sin(b) * 0.15 * inn;
      P.lL = Math.sin(b) * 0.75 * inn; P.lR = -Math.sin(b) * 0.75 * inn; P.aLz = lerp(P.aLz, 1.7 + Math.sin(b) * 0.9, inn); wp.el = lerp(wp.el, 60 + Math.sin(b + 1.5) * 40, inn); P.sq = Math.cos(b * 2) * 0.05 * inn; P.expr = 'joy'; break; }
    case 'laugh':    // leans back and shakes, a hand on the belly
      P.lean = (-0.28 + Math.sin(t * 26) * 0.04) * inn; P.sq = Math.sin(t * 20) * 0.06 * inn; P.aLx = lerp(P.aLx, 0.9, inn); P.aLz = lerp(P.aLz, 0.05, inn); P.py = Math.abs(Math.sin(t * 10)) * 0.035 * inn; P.expr = 'grin'; break;
    case 'gg': {     // a deep bow, weapon down
      const k = smooth(0.15, 0.6, t) * (1 - smooth(1.7, 2.3, t)); P.lean = 0.62 * k; P.aLx = lerp(P.aLx, 0.9, k); wp.el = lerp(wp.el, -25, k); wp.az = lerp(wp.az, -65, k); P.expr = 'smile'; break; }
    case 'flex': {   // both arms up, pumping
      const pump = 0.5 + 0.5 * Math.sin(t * 8); P.aLz = lerp(P.aLz, 2.2 + pump * 0.25, inn); P.aLx = lerp(P.aLx, -0.6, inn); wp.az = lerp(wp.az, -55, inn); wp.el = lerp(wp.el, 80 + pump * 6, inn); wp.r = lerp(wp.r, 0.22, inn);
      P.sq = pump * 0.07 * inn; P.lean = -0.08 * inn; P.expr = 'determined'; break; }
    case 'cry':      // hunched, a hand on the eyes, sobbing
      P.lean = (0.22 + Math.sin(t * 18) * 0.025) * inn; P.aLx = lerp(P.aLx, -1.9, inn); P.aLz = lerp(P.aLz, 0.55, inn); wp.el = lerp(wp.el, -30, inn); P.sq = (-0.04 + Math.sin(t * 18) * 0.025) * inn; P.expr = 'sad'; break;
  }
}

export class Bean {
  // o: { color, scale, ring, ringColor }
  constructor(o = {}) {
    this.o = o;
    this.root = new THREE.Group();                 // feet on the ground, rotation.y = facing
    this.pivot = new THREE.Group(); this.pivot.position.y = 0.2; this.root.add(this.pivot);
    this.body = new THREE.Group(); this.pivot.add(this.body);
    const geo = bodyGeo(DETAIL), pf = geo.userData.pf; this.pf = pf;
    this.mat = new THREE.MeshToonMaterial({ gradientMap: toonGradient(), color: new THREE.Color(o.color || '#e8523a') });
    this.limbMat = this.mat;
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.castShadow = true; this.body.add(this.mesh);
    this.buildFace();
    const vs = 0.47, sy = vs * pf.H, sx = pf.r(vs) + 0.01;
    this.arms = [-1, 1].map(s => {
      const a = new THREE.Group(); a.position.set(sx * s, sy, pf.bz(vs) * 0.6);
      const m = new THREE.Mesh(GEO.arm, this.mat); m.position.y = -0.15; m.castShadow = true; a.add(m);
      const h = new THREE.Mesh(GEO.hand, this.mat); h.position.y = -0.3; h.castShadow = true; a.add(h);
      a.userData = { s, base: a.position.clone() };
      this.body.add(a); return a;
    });
    this.legs = [-1, 1].map(s => {
      const l = new THREE.Group(); l.position.set(0.17 * s, 0.06, 0.02);
      const m = new THREE.Mesh(GEO.leg, this.mat); m.position.y = -0.1; m.castShadow = true; l.add(m);
      const f = new THREE.Mesh(GEO.foot, this.mat); f.position.set(0, -0.2, 0.05); f.scale.set(0.1, 0.065, 0.14); f.castShadow = true; l.add(f);
      this.pivot.add(l); return l;
    });
    this.hatSlot = new THREE.Group(); this.hatSlot.position.set(0, pf.H - 0.07, pf.bz(0.95) * 0.5); this.hatSlot.rotation.x = -0.12; this.body.add(this.hatSlot);
    // dizzy stars when knocked down
    this.stars = new THREE.Group(); this.stars.position.y = 1.45; this.stars.visible = false; this.root.add(this.stars);
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(GEO.star, MAT.star); s.position.set(Math.cos(i * Math.PI / 2) * 0.32, 0, Math.sin(i * Math.PI / 2) * 0.32); this.stars.add(s); }
    fxLayer(this.stars);
    this.blob = new THREE.Mesh(GEO.blob, MAT.blob); this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = 0.03; this.blob.renderOrder = 1; fxLayer(this.blob); this.root.add(this.blob);
    if (o.ring) { this.ring = new THREE.Mesh(GEO.ring, new THREE.MeshBasicMaterial({ color: new THREE.Color(o.ringColor || '#ffffff'), transparent: true, opacity: 0.85, depthWrite: false })); this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.04; fxLayer(this.ring); this.root.add(this.ring); }
    // the weapon rig lives in the bean's root space (not the squashing body)
    this.rig = new THREE.Group(); this.root.add(this.rig);
    this.wpn = []; this.W = null; this.wid = '';
    this.zs = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(1, 0, 0)];   // blade flat normals (smoothed)
    this.cp = { az: -25, el: 35, r: 0.3, azL: 25, elL: -30, rL: 0.28, hx: 0, hy: 0, hz: 0, tw: 0, lean: 0, lunge: 0, hop: 0, sq: 0, spin: 0 };
    this.t = Math.random() * 10; this.phase = 0; this.sq = 1; this.sqV = 0; this.wasGround = true;
    this.blinkT = 1 + Math.random() * 3; this.lookT = 0; this.gaze = new THREE.Vector2(); this.lookTo = new THREE.Vector2();
    this.act = null; this.override = null; this.expr = 'smile'; this.exprT = 0; this.hurtK = 0;
    this.trailSink = null; this.flash = 0; this.col = o.color || '#e8523a'; this.emiBase = 0; this.spd = 0; this.air = false; this.emo = null;
    this.patFn = null; this.onWeapon = null; this.cosTick = null;
    if (o.scale) this.root.scale.setScalar(o.scale);
  }
  setColor(c) { this.col = c; if (this.patFn) this.patFn(c); else this.mat.color.set(c); }
  buildFace() {
    const pf = this.pf, f = this.face = new THREE.Group(); this.body.add(f);
    const ev = 0.645, ex = 0.15;
    const surf = (x, v) => { const r = pf.r(v), a = Math.asin(clamp(x / r, -1, 1)); return new THREE.Vector3(Math.sin(a) * r, v * pf.H, Math.cos(a) * r * pf.depth + pf.bz(v)); };
    const orient = (o, x, v) => { o.position.copy(surf(x, v)); const r = pf.r(v); o.rotation.set(-(v - 0.5) * 1.0, Math.asin(clamp(x / r, -1, 1)) * 0.9, 0); };
    this.eyes = [];
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); orient(e, ex * s, ev);
      const open = new THREE.Group(); e.add(open);
      const w = new THREE.Mesh(GEO.eyeW, MAT.white); w.scale.set(0.115, 0.15, 0.042); open.add(w);
      const iris = new THREE.Group(); iris.position.z = 0.034; open.add(iris);
      const ir = new THREE.Mesh(GEO.iris, MAT.iris); ir.scale.set(0.074, 0.1, 0.026); iris.add(ir);
      const sh1 = new THREE.Mesh(GEO.shine, MAT.shine); sh1.scale.set(0.026, 0.03, 0.01); sh1.position.set(-0.022, 0.034, 0.03); iris.add(sh1);
      fxLayer(sh1);
      const closed = new THREE.Mesh(GEO.arc, MAT.ink); closed.position.z = 0.015; closed.visible = false; e.add(closed);
      // > < squeezed eyes (hurt) and X eyes (knocked out)
      const sq = new THREE.Group(); sq.visible = false; e.add(sq);
      for (const k of [-1, 1]) { const st = new THREE.Mesh(GEO.stroke, MAT.ink); st.rotation.z = Math.PI / 2 + k * 0.55 * s; st.position.set(-0.025 * s, k * 0.03, 0.02); sq.add(st); }
      const xx = new THREE.Group(); xx.visible = false; e.add(xx);
      for (const k of [-1, 1]) { const st = new THREE.Mesh(GEO.stroke, MAT.ink); st.rotation.z = k * 0.8; st.position.z = 0.02; xx.add(st); }
      const brow = new THREE.Mesh(GEO.brow, MAT.ink); brow.position.set(0, 0.19, 0.01); e.add(brow);
      e.userData = { open, iris, closed, brow, s, sq, xx };
      f.add(e); this.eyes.push(e);
    }
    const mg = new THREE.Group(); orient(mg, 0, 0.465); f.add(mg);
    const smile = new THREE.Mesh(GEO.mouthArc, MAT.ink); smile.rotation.z = Math.PI; smile.position.y = 0.03; mg.add(smile);
    const frown = new THREE.Mesh(GEO.mouthArc, MAT.ink); frown.position.y = -0.03; frown.scale.set(0.8, 0.7, 1); mg.add(frown);
    const grin = new THREE.Group(); mg.add(grin);
    const gm = new THREE.Mesh(GEO.half, MAT.mouth); gm.position.z = 0.004; grin.add(gm);
    const tg = new THREE.Mesh(GEO.tongue, MAT.tongue); tg.position.set(0, -0.045, 0.008); tg.scale.y = 0.6; grin.add(tg);
    const o = new THREE.Mesh(GEO.disc, MAT.mouth); o.scale.set(0.04, 0.05, 1); o.position.z = 0.004; mg.add(o);
    const flat = new THREE.Mesh(GEO.brow, MAT.ink); flat.scale.set(1.2, 1, 1); mg.add(flat);
    this.mouths = { smile, frown, grin, o, flat };
    this.cheeks = [-1, 1].map(s => { const c = new THREE.Mesh(GEO.disc, MAT.cheek); orient(c, 0.27 * s, 0.53); c.scale.set(0.06, 0.035, 1); c.position.z += 0.004; fxLayer(c); f.add(c); return c; });
  }

  // ---------- weapon ----------
  setWeapon(id) {
    if (this.wid === id) return;
    for (const w of this.wpn) w.removeFromParent();
    const W = WEAPONS[id]; this.W = W; this.wid = id;
    this.wpn = W.dual ? [W.build(), W.build(true)] : [W.build()];
    for (const w of this.wpn) { w.traverse(m => { if (m.isMesh && m.layers.mask === 1) m.castShadow = true; }); this.rig.add(w); }
    Object.assign(this.cp, W.rest);
    if (this.onWeapon) this.onWeapon();      // a weapon skin from the wardrobe
  }
  showWeapon(v) { for (const w of this.wpn) w.visible = v; }

  // play an attack/ability animation: { speed, mirror, onHit(i), onEnd, hold (stay at the last pose) }
  play(name, o = {}) {
    const A = ANIMS[name]; if (!A) return 0;
    const dur = (o.dur || A.dur) / (o.speed || 1);
    if (this.act && this.trailSink) this.trailSink(-1);
    const C = this.cp, from = { az: C.az + C.spin / DEG, el: C.el, r: C.r, azL: C.azL, elL: C.elL, rL: C.rL, hx: C.hx, hy: C.hy, hz: C.hz };
    // keep the swing direction sensible: start from the nearest equivalent angle
    const ps0 = animPose(A, 0, {}); const a0 = o.mirror ? -ps0.az : ps0.az;
    while (from.az - a0 > 180) from.az -= 360; while (from.az - a0 < -180) from.az += 360;
    this.act = { name, A, t: 0, dur, u: 0, mirror: !!o.mirror, onHit: o.onHit, onEnd: o.onEnd, hold: !!o.hold, hit: 0, pose: {}, from };
    if (A.hideAfter === undefined) this.showWeapon(true);
    return dur;
  }
  stopAct() { if (this.act) { if (this.trailSink) this.trailSink(-1); const e = this.act.onEnd; this.act = null; this.showWeapon(true); if (e) e(); } }
  get acting() { return !!this.act; }
  emote(id, dur = 2.6) { this.emo = { id, t: 0, dur }; }
  say(expr, dur = 1) { this.expr = expr; this.exprT = dur; }
  bounce(k = 1) { this.sqV += 5 * k; }
  hit(k = 1) { this.hurtK = Math.max(this.hurtK, k); this.flash = 1; this.say('hurt', 0.35); }

  poseAt(A, u, mirror, out) {
    animPose(A, u, out);
    if (mirror) { out.az = -out.az; out.tw = -out.tw; out.spin = -out.spin; if (out.azL !== null) out.azL = -out.azL; }
    return out;
  }
  // hand + blade tip/base in root space for a pose
  bladeLocal(az, el, r, ho, i, base, tip) {
    const W = this.W, d = bladeDir(az, el, _v1);
    const h = _v2.copy(SHOULDER).addScaledVector(d, r);
    if (ho) h.add(ho);
    base.copy(h).addScaledVector(d, W.tr0); tip.copy(h).addScaledVector(d, W.len);
    return h;
  }

  // st: { speed, grounded, vy, roll (0..1 or -1), downed, dead, frozen, run }
  update(dt, st = {}) {
    if (st.frozen) dt = 0;
    this.t += dt;
    const sp = st.speed || 0, grounded = st.grounded !== false, C = this.cp, W = this.W;
    if (grounded && !this.wasGround) { const k = Math.min(1, -(st.vy || 0) / 14); this.sqV -= 3 + k * 7; }
    if (!grounded && this.wasGround && (st.vy || 0) > 2) this.sqV += 6;
    this.wasGround = grounded;
    this.sqV += (1 - this.sq) * 260 * dt; this.sqV *= Math.exp(-11 * dt); this.sq += this.sqV * dt;
    this.hurtK = Math.max(0, this.hurtK - dt * 3); this.flash = Math.max(0, this.flash - dt * 6);
    // ---- target pose ----
    const P = { aLx: 0, aLz: 0.18, lL: 0, lR: 0, lean: 0, roll: 0, twist: 0, bob: 0, py: 0, sq: 0, lunge: 0, spin: 0, expr: null };
    const R = W ? (this.restPose && !this.act ? this.restPose : sp > 3.2 && !this.act ? W.runPose || W.rest : W.rest) : { az: -25, el: 35, r: 0.3 };
    let wp = { az: R.az, el: R.el, r: R.r, azL: R.azL ?? null, elL: R.elL ?? 0, rL: R.rL ?? 0.3, hx: R.hx || 0, hy: R.hy || 0, hz: R.hz || 0 }, wk = 10;
    if (!grounded) {
      const up = (st.vy || 0) > 0;
      P.lL = -0.9; P.lR = -0.3; P.lean = up ? 0.05 : -0.1; P.expr = up ? 'determined' : 'o'; P.aLx = up ? -2.2 : -1.2; P.aLz = 0.6;
    } else if (sp > 0.3) {
      this.phase += dt * (5.5 + sp * 1.4);
      const s = Math.sin(this.phase), c = Math.cos(this.phase), k = Math.min(1.25, sp / 4.2);
      P.lL = s * 0.85 * k; P.lR = -s * 0.85 * k; P.aLx = s * 0.8 * k; P.aLz = 0.2;
      P.bob = Math.abs(c) * 0.075 * k; P.lean = 0.08 + 0.16 * clamp(sp / 4.2 - 0.3, 0, 1.3); P.roll = s * 0.08 * Math.min(1, k); P.twist = s * 0.1 * k;
      wp.el += s * 4 * k; wp.az += c * 3 * k;
    } else {
      const b = Math.sin(this.t * 2.2);
      P.sq = b * 0.018; P.aLz = 0.16 + b * 0.04; P.roll = Math.sin(this.t * 1.1) * 0.025; wp.el += b * 2.5;
    }
    // dodge roll: a full forward somersault, weapon tucked in
    let rollAng = 0;
    if (st.roll >= 0 && st.roll < 1) { rollAng = st.roll * Math.PI * 2; P.sq = -0.12; wp.r = 0.12; P.expr = 'determined'; P.lL = P.lR = -1.2; }
    // knocked down / out
    if (st.downed || st.dead) { P.lean = st.dead ? -1.35 : -0.25; P.py = st.dead ? -0.05 : -0.16; P.lL = P.lR = -1.4; P.aLz = 1.0; wp = { az: -70, el: -40, r: 0.4, azL: null, elL: 0, rL: 0.3, hx: 0, hy: -0.2, hz: 0 }; P.expr = st.dead ? 'dead' : 'dizzy'; }
    // ---- emote layer ----
    const E = this.emo;
    if (E) { E.t += dt; if (E.t >= E.dur || st.downed || st.dead || sp > 0.6 || !grounded || this.act) this.emo = null; else emotePose(E, P, wp); }
    // ---- action layer ----
    let A = this.act;
    if (A) {
      const prevU = A.u;
      A.t += dt; A.u = Math.min(1, A.t / A.dur);
      const hits = A.A.hits || [];
      while (A.hit < hits.length && A.u >= hits[A.hit]) { const i = A.hit++; if (A.onHit) A.onHit(i); }
      if (A.A.hideAfter !== undefined) this.showWeapon(A.u < A.A.hideAfter);
      // slash trail: sample the blade between last frame and this one
      if (this.trailSink && A.A.trail) this.sampleTrail(A, prevU, A.u);
      const ps = this.poseAt(A.A, A.u, A.mirror, A.pose);
      // blend in from wherever the weapon was over the first few hundredths of a second
      const k = smooth(0, 0.07, A.t), F = A.from;
      wp.az = lerp(F.az, ps.az, k); wp.el = lerp(F.el, ps.el, k); wp.r = lerp(F.r, ps.r, k); wp.hx = F.hx * (1 - k); wp.hy = F.hy * (1 - k); wp.hz = F.hz * (1 - k);
      if (ps.azL !== null) { wp.azL = lerp(F.azL, ps.azL, k); wp.elL = lerp(F.elL, ps.elL, k); wp.rL = lerp(F.rL, ps.rL, k); }
      P.twist = ps.tw * DEG * 0.45; P.lean = ps.lean; P.lunge = ps.lunge; P.py = ps.hop; P.sq = ps.sq; P.spin = ps.spin * DEG; P.expr = 'determined';
      wk = 60;
      if (A.u >= 1) {
        if (A.hold) { A.t = A.dur; }
        else { if (this.trailSink) this.trailSink(-1); this.act = null; if (A.onEnd) A.onEnd(); }
      }
    } else if (this.override) {
      const o = this.override; Object.assign(wp, o); if (o.tw !== undefined) P.twist = o.tw * DEG * 0.45; if (o.lean !== undefined) P.lean = o.lean; if (o.hop !== undefined) P.py = o.hop; if (o.expr) P.expr = o.expr; wk = 14;
    }
    if (this.hurtK > 0) { P.lean -= 0.35 * this.hurtK; P.sq -= 0.1 * this.hurtK; }
    // ---- blend toward the pose ----
    const kk = A ? 30 : 14;
    C.lean = damp(C.lean, P.lean, kk, dt); C.tw = damp(C.tw, P.twist, kk, dt); C.lunge = damp(C.lunge, P.lunge, kk, dt); C.hop = damp(C.hop, P.py, A ? 40 : 14, dt);
    C.bob = damp(C.bob || 0, P.bob, 16, dt); C.roll = damp(C.roll || 0, P.roll, 16, dt);
    C.spin = A ? P.spin : damp(C.spin, 0, 30, dt);
    if (A) { C.az = wp.az; C.el = wp.el; C.r = wp.r; C.hx = wp.hx; C.hy = wp.hy; C.hz = wp.hz; }
    else { C.az = damp(C.az, wp.az, wk, dt); C.el = damp(C.el, wp.el, wk, dt); C.r = damp(C.r, wp.r, wk, dt); C.hx = damp(C.hx, wp.hx, wk, dt); C.hy = damp(C.hy, wp.hy, wk, dt); C.hz = damp(C.hz, wp.hz, wk, dt); }
    if (wp.azL !== null) { if (A) { C.azL = wp.azL; C.elL = wp.elL; C.rL = wp.rL; } else { C.azL = damp(C.azL, wp.azL, wk, dt); C.elL = damp(C.elL, wp.elL, wk, dt); C.rL = damp(C.rL, wp.rL, wk, dt); } }
    const sq = clamp(this.sq + P.sq, 0.6, 1.45);
    this.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    this.pivot.position.set(0, 0.2 + C.bob + C.hop, C.lunge);
    this.pivot.rotation.set(C.lean + rollAng, C.tw + C.spin, C.roll);
    if (rollAng) this.pivot.position.y += 0.35 * Math.sin(st.roll * Math.PI);
    const [lL, lR] = this.legs; lL.rotation.x = P.lL; lR.rotation.x = P.lR;
    this.stars.visible = !!st.downed && !st.dead; if (this.stars.visible) this.stars.rotation.y += dt * 4;
    // ---- weapon and arms ----
    this.root.updateMatrixWorld(true);
    if (W) { this.placeWeapons(st, P); for (const w of this.wpn) if (w.userData.tick) w.userData.tick(dt, this); }   // live parts: whip lash, orbs, sparks
    // ---- face ----
    if (this.exprT > 0) this.exprT -= dt;
    const ex = (st.dead ? 'dead' : null) || (this.exprT > 0 ? this.expr : null) || P.expr || 'smile';
    this.setExpr(ex, dt);
    const em = Math.max(this.flash, this.emiBase); this.mat.emissive.setRGB(em, em, em);
    this.spd = sp; this.air = !grounded;
    if (this.cosTick) this.cosTick(dt, this);      // capes, wings, propellers, jet flames
  }
  placeWeapons(st, P) {
    const C = this.cp, W = this.W, lift = C.hop + C.bob;
    const hoff = _v4.set(C.hx, C.hy + lift, C.hz + C.lunge);
    for (let i = 0; i < this.wpn.length; i++) {
      const left = i === 1, az = (left ? C.azL : C.az) + C.spin / DEG, el = left ? C.elL : C.el, r = left ? C.rL : C.r;
      const w = this.wpn[i], d = bladeDir(az, el, _v1).clone();
      const h = _v2.copy(SHOULDER).addScaledVector(d, r).add(hoff);
      if (left) h.x += 0.12; else if (W.dual) h.x -= 0.12;
      if (left && W.shield) {
        // a shield stands upright on the left arm, its face turned between forward and where the arm points
        const f = _v3.set(d.x, 0, d.z); if (f.lengthSq() < 1e-4) f.set(0, 0, 1); f.normalize().add(FWD).normalize();
        const xa = f.clone().negate(), za = new THREE.Vector3().crossVectors(xa, UPV).normalize();
        _m.makeBasis(xa, UPV, za); w.quaternion.setFromRotationMatrix(_m); w.position.copy(h);
        this.reach(this.arms[1], h); continue;
      }
      // the blade's flat faces the swing plane (edge leading); at rest it faces sideways
      let zt = null;
      const A = this.act;
      if (A && A.A.blade) {
        const u2 = Math.min(1, A.u + 0.02), ps = this.poseAt(A.A, u2, A.mirror, {});
        const d2 = bladeDir((left && ps.azL !== null ? ps.azL : ps.az) + ps.spin, left && ps.azL !== null ? ps.elL : ps.el, _v3);
        const tg = d2.sub(d); if (tg.lengthSq() > 1e-5) zt = new THREE.Vector3().crossVectors(d, tg).normalize();
      }
      if (!zt) { zt = new THREE.Vector3().crossVectors(d, FWD); if (zt.lengthSq() < 1e-4) zt.set(1, 0, 0); zt.normalize(); if (W.restFlip) zt.negate(); }
      const z = this.zs[i];
      if (zt.dot(z) < 0) zt.negate();
      z.lerp(zt, A ? 0.5 : 0.15);
      z.addScaledVector(d, -z.dot(d)).normalize();
      const x = new THREE.Vector3().crossVectors(d, z).normalize();
      _m.makeBasis(x, d, z); w.quaternion.setFromRotationMatrix(_m); w.position.copy(h);
      // arms reach for the handle
      if (!left) {
        this.reach(this.arms[0], h);
        if (W.two) this.reach(this.arms[1], _v3.copy(h).addScaledVector(d, -0.16));
      } else this.reach(this.arms[1], h);
    }
    if (!W.two && !W.dual) {
      // the free arm swings for balance
      const a = this.arms[1]; a.scale.y = 1; a.quaternion.setFromEuler(new THREE.Euler(P.aLx - (this.act ? 0.6 : 0), 0, -(P.aLz + (this.act ? 0.5 : 0))));
    }
  }
  reach(arm, targetRoot) {
    const p = _v3.copy(targetRoot); this.root.localToWorld(p); this.body.worldToLocal(p);
    const d = p.sub(arm.position), len = d.length();
    arm.quaternion.setFromUnitVectors(DOWN, d.normalize());
    arm.scale.y = clamp(len / 0.3, 0.75, 1.75);
  }
  // world positions of blade i's base and tip right now
  bladeWorld(i, base, tip) {
    const C = this.cp, az = (i === 1 ? C.azL : C.az) + C.spin / DEG, el = i === 1 ? C.elL : C.el, r = i === 1 ? C.rL : C.r;
    const ho = _v4.set(C.hx + (i === 1 ? 0.12 : this.W.dual ? -0.12 : 0), C.hy + C.hop + C.bob, C.hz + C.lunge);
    this.bladeLocal(az, el, r, ho, i, base, tip);
    this.root.localToWorld(base); this.root.localToWorld(tip);
  }
  sampleTrail(A, u0, u1) {
    const [a, b] = A.A.trail;
    const lo = Math.max(u0, a), hi = Math.min(u1, b);
    if (hi <= lo) { if (u0 < b && u1 >= b) this.trailSink(-1); return; }
    const p0 = this.poseAt(A.A, lo, A.mirror, {}), p1 = this.poseAt(A.A, hi, A.mirror, {});
    const ang = bladeDir(p0.az + p0.spin, p0.el, _v1).angleTo(bladeDir(p1.az + p1.spin, p1.el, _v2)) / DEG;
    const n = clamp(Math.ceil(ang / 3), 1, 24);
    const base = new THREE.Vector3(), tip = new THREE.Vector3(), ho = new THREE.Vector3();
    for (let s = (u0 < a ? 0 : 1); s <= n; s++) {
      const u = lo + (hi - lo) * s / n, ps = this.poseAt(A.A, u, A.mirror, {});
      for (let i = 0; i < this.wpn.length; i++) {
        const left = i === 1; if (left && this.W.shield) continue;
        const az = (left && ps.azL !== null ? ps.azL : ps.az) + ps.spin, el = left && ps.azL !== null ? ps.elL : ps.el, r = left && ps.azL !== null ? ps.rL : ps.r;
        ho.set(left ? 0.12 : this.W.dual ? -0.12 : 0, ps.hop, ps.lunge);
        this.bladeLocal(az, el, r, ho, i, base, tip);
        this.root.localToWorld(base); this.root.localToWorld(tip);
        this.trailSink(i, base, tip);
      }
    }
    if (u1 >= b) this.trailSink(-1);
  }

  setExpr(ex, dt) {
    const m = this.mouths;
    m.smile.visible = ex === 'smile' || ex === 'determined';
    m.grin.visible = ex === 'happy' || ex === 'joy' || ex === 'grin';
    m.o.visible = ex === 'o' || ex === 'surprised' || ex === 'hurt' || ex === 'dizzy';
    m.frown.visible = ex === 'sad' || ex === 'dead';
    m.flat.visible = ex === 'flat';
    m.smile.scale.setScalar(ex === 'determined' ? 0.6 : 0.85);
    m.o.scale.set(ex === 'surprised' ? 0.05 : 0.035, ex === 'surprised' || ex === 'hurt' ? 0.06 : 0.045, 1);
    this.blinkT -= dt;
    if (this.blinkT < 0) this.blinkT = 2 + Math.random() * 3.5;
    const blink = this.blinkT < 0.11;
    const closed = ex === 'joy';
    this.lookT -= dt;
    if (this.lookT < 0) { this.lookT = 0.7 + Math.random() * 2.5; this.lookTo.set(Math.random() < 0.5 ? 0 : (Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.03); }
    this.gaze.x = damp(this.gaze.x, this.lookTo.x, 12, dt || 0); this.gaze.y = damp(this.gaze.y, this.lookTo.y, 12, dt || 0);
    for (const e of this.eyes) {
      const u = e.userData, sqz = ex === 'hurt', xx = ex === 'dead';
      u.open.visible = !closed && !sqz && !xx; u.closed.visible = closed; u.sq.visible = sqz; u.xx.visible = xx;
      const big = ex === 'surprised' ? 1.22 : ex === 'determined' ? 0.92 : 1;
      u.open.scale.set(big, blink ? 0.1 : big * (ex === 'determined' ? 0.7 : 1), 1);
      if (ex === 'dizzy') { u.iris.position.x = Math.sin(this.t * 8 + u.s) * 0.03; u.iris.position.y = Math.cos(this.t * 8 + u.s) * 0.03; }
      else { u.iris.position.x = this.gaze.x; u.iris.position.y = this.gaze.y; }
      const s = u.s;
      u.brow.position.y = ex === 'surprised' ? 0.225 : 0.19;
      u.brow.rotation.z = ex === 'sad' ? -0.45 * s : ex === 'determined' ? 0.45 * s : ex === 'happy' || ex === 'joy' ? -0.1 * s : 0;
    }
  }
  dispose() { this.root.removeFromParent(); }
}
