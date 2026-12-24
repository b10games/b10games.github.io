// Sprig, the bean hero (and the same body for the beanfolk of the villages): a round bean with big eyes,
// rosy cheeks, a leaf sprouting from the top of the head, a scarf that flows behind, floating hands and
// little boots. There are no bones: every pose is worked out in code each frame (squash and stretch,
// leaning into turns, steps, arm swings, blinking, the scarf swinging) so it always moves smoothly.
import { THREE, worldMat, glowMat, tint, merge, clamp, lerp, damp, TAU } from '../core/engine.js';

const V = THREE.Vector3;

// a leaf: a pointed oval with a fold down the middle, curling a little at the tip
export function leafGeo(len, wid, fold = 0.25, curl = 0.2, segs = 8) {
  const pos = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, w = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.8) * wid;
    for (const s of [-1, 0, 1]) pos.push(s * w, t * len, -Math.abs(s) * w * fold + t * t * curl * len);
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// the bean's body: a lathe of a bean outline, the back slightly hollow (kidney shaped), a lighter belly
// (fine: for the ones a film looks at from close by)
function bodyGeo(c1, c2, fine) {
  let pr = [[0, 0.07], [0.2, 0.1], [0.33, 0.18], [0.405, 0.32], [0.43, 0.5], [0.42, 0.68], [0.385, 0.84], [0.315, 0.97], [0.21, 1.06], [0.1, 1.105], [0, 1.115]];
  if (fine) pr = new THREE.CatmullRomCurve3(pr.map(p => new V(p[0], p[1], 0)), false, 'centripetal').getPoints(36).map(p => [Math.max(0, p.x), p.y]);
  const g = new THREE.LatheGeometry(pr.map(p => new THREE.Vector2(p[0], p[1])), fine ? 56 : 28);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), z = p.getZ(i);
    if (z < 0) p.setZ(i, z * (1 - 0.1 * Math.sin(Math.PI * clamp(y / 1.1, 0, 1))));
  }
  g.computeVertexNormals();
  const n = p.count, col = new Float32Array(n * 3), A = new THREE.Color(c1), B = new THREE.Color(c2), t = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const y = p.getY(i), z = p.getZ(i), x = p.getX(i);
    const belly = clamp((z - 0.12) / 0.25, 0, 1) * (1 - clamp((y - 0.62) / 0.25, 0, 1)) * clamp((y - 0.12) / 0.2, 0, 1) * (1 - clamp(Math.abs(x) / 0.36, 0, 1));
    t.copy(A).lerp(B, belly * 0.9); const top = clamp((y - 0.7) / 0.4, 0, 1) * 0.12; t.offsetHSL(0, 0, top * 0.5);
    col[i * 3] = t.r; col[i * 3 + 1] = t.g; col[i * 3 + 2] = t.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// an open mouth, with a tongue in it (one shape for everybody; it is as big as 1, and lies flat against the face)
let GAPE = null;
function gape() {
  if (!GAPE) { const lip = new THREE.CircleGeometry(1, 20, Math.PI, Math.PI), T = new THREE.Shape(), a = 0.5; T.absarc(0, 0, 0.9, Math.PI + a, TAU - a, false); T.quadraticCurveTo(0, -0.14, -0.9 * Math.cos(a), -0.9 * Math.sin(a)); const tongue = new THREE.ShapeGeometry(T, 12); tongue.translate(0, 0, 0.004); GAPE = { geo: merge([tint(lip, '#571427'), tint(tongue, '#f0697c')]), mat: worldMat({ vc: true, wrap: 0.7 }) }; GAPE.geo.userData.keep = true; }
  const m = new THREE.Mesh(GAPE.geo, GAPE.mat); m.position.set(0, 0.645, 0.429); m.rotation.x = -0.045; m.visible = false; return m;
}

// o: { body, belly, scarf, boots, leaf, eye, scale, hero }
export class BeanRig {
  constructor(o = {}) {
    this.o = o;
    const S = o.scale || 1;
    this.root = new THREE.Group();            // at the feet, turned to face where the bean faces (+z)
    this.pivot = new THREE.Group(); this.root.add(this.pivot);   // the whole body leans and squashes around here
    this.root.scale.setScalar(S);
    const mat = (c, ex = {}) => worldMat(Object.assign({ color: c, wrap: 0.55, rim: 1.2 }, ex));
    // body
    this.bodyMat = worldMat({ vc: true, wrap: 0.55, rim: 1.3 });
    this.body = new THREE.Mesh(bodyGeo(o.body || '#9bd768', o.belly || '#e9f8c0', o.fine), this.bodyMat);
    this.body.castShadow = true; this.body.receiveShadow = true;
    this.pivot.add(this.body);
    this.face = new THREE.Group(); this.body.add(this.face);
    // eyes
    const white = mat('#ffffff'), dark = new THREE.MeshBasicMaterial({ color: o.eye || '#1d1633' }), shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.eyes = [];
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(s * 0.145, 0.775, 0.335); e.rotation.y = s * 0.36; e.rotation.x = -0.08;
      const sc = new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 14), white); sc.scale.set(1, 1.28, 0.55);
      const pu = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 10), dark); pu.scale.set(1, 1.18, 0.5); pu.position.set(0, -0.005, 0.045);
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 6), shine); hl.position.set(0.022, 0.035, 0.07);
      const hl2 = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 4), shine); hl2.position.set(-0.02, -0.03, 0.07);
      pu.add(hl); pu.add(hl2); e.add(sc); e.add(pu);
      // the eyelid that closes when blinking (same colour as the body), with the line of its lashes
      const lid = new THREE.Group(), cover = new THREE.Mesh(new THREE.SphereGeometry(0.104, 18, 12), mat(o.body || '#9bd768')), line = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.012, 5, 14, Math.PI), dark);
      cover.scale.set(1.03, 1.3, 0.93); line.rotation.z = Math.PI; line.position.set(0, 0.015, 0.085); lid.add(cover, line); lid.visible = false;
      e.add(lid);
      this.face.add(e); this.eyes.push({ g: e, pupil: pu, lid, line, s });
    }
    // mouth and cheeks
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.013, 6, 14, Math.PI), new THREE.MeshBasicMaterial({ color: '#4a1f2a' }));
    mouth.position.set(0, 0.63, 0.405); mouth.rotation.set(-0.25, 0, Math.PI); this.face.add(mouth); this.mouth = mouth; this.gape = gape(); this.face.add(this.gape); this.laugh = 0;
    const cheekM = new THREE.MeshBasicMaterial({ color: '#ff8fa3', transparent: true, opacity: 0.55, depthWrite: false });
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CircleGeometry(0.05, 14), cheekM); c.position.set(s * 0.255, 0.665, 0.33); c.rotation.y = s * 0.62; c.scale.set(1.2, 0.8, 1); this.face.add(c); }
    // the leaf sprout
    this.sprout = new THREE.Group(); this.sprout.position.set(0, 1.09, -0.01); this.body.add(this.sprout);
    const leafM = worldMat({ color: o.leaf || '#5fc04a', double: true, wrap: 0.6, leaf: true, rim: 0.6 });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.02, 0.16, 6), leafM); stem.position.y = 0.07; this.sprout.add(stem);
    for (const s of [-1, 1]) { const l = new THREE.Mesh(leafGeo(0.22, 0.075, 0.3, 0.15), leafM); l.position.y = 0.14; l.rotation.set(0.15, 0, s * -0.95); l.castShadow = true; this.sprout.add(l); }
    // scarf: a ring round the middle and a tail that swings behind (simulated as a little chain)
    const scarfM = worldMat({ color: o.scarf || '#e8473f', double: true, wrap: 0.6, rim: 0.8 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.405, 0.055, 8, 28), scarfM); ring.rotation.x = Math.PI / 2; ring.position.y = 0.52; ring.scale.set(1.02, 1.0, 1.2); ring.castShadow = true;
    if (!o.noScarf) this.body.add(ring); this.scarfRing = ring;
    this.tailN = 7; this.tail = []; for (let i = 0; i < this.tailN; i++) this.tail.push({ p: new V(), o: new V() });
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.tailN * 2 * 3), 3));
    const ti = []; for (let i = 0; i < this.tailN - 1; i++) { const a = i * 2; ti.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } tg.setIndex(ti);
    this.tailMesh = new THREE.Mesh(tg, scarfM); this.tailMesh.frustumCulled = false; this.tailMesh.castShadow = true; this.tailMesh.visible = !o.noScarf;
    this.tailInit = false;
    // hands and boots
    const handM = mat(o.hand || o.body || '#9bd768'), bootM = mat(o.boots || '#7a5236');
    this.hands = [-1, 1].map(s => { const h = new THREE.Mesh(new THREE.SphereGeometry(0.1, o.fine ? 24 : 14, o.fine ? 16 : 10), handM); h.scale.set(1, 0.92, 1); h.castShadow = true; this.pivot.add(h); return h; });
    this.feet = [-1, 1].map(s => { const f = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), bootM); f.scale.set(1, 0.62, 1.38); f.castShadow = true; this.root.add(f); return f; });
    // where things are held: the right hand (weapon), the back (sheathed weapon), the head (hats)
    this.handSlot = new THREE.Group(); this.hands[0].add(this.handSlot);   // the right hand (the hero looks along +z, so right is -x)
    this.backSlot = new THREE.Group(); this.backSlot.position.set(0.05, 0.6, -0.4); this.backSlot.rotation.set(0.25, 0, 0.75); this.body.add(this.backSlot);
    this.headSlot = new THREE.Group(); this.headSlot.position.set(0, 1.0, 0); this.body.add(this.headSlot);
    // the glider leaf (only out while gliding)
    const gl = new THREE.Mesh(leafGeo(1.5, 0.62, 0.18, -0.05, 10), worldMat({ color: '#7fd457', double: true, wrap: 0.6, leaf: true }));
    gl.rotation.x = -Math.PI / 2; gl.position.set(0, 0, -0.75);
    this.glider = new THREE.Group(); this.glider.add(gl); this.glider.position.set(0, 1.75, 0.05); this.glider.visible = false; this.glider.scale.setScalar(0.01); this.pivot.add(this.glider);
    gl.castShadow = true;
    // state for the animation
    this.t = Math.random() * 10; this.phase = 0; this.sq = 1; this.sqV = 0; this.lean = 0; this.side = 0; this.blinkT = 2 + Math.random() * 3; this.blink = 0;
    this.handP = [new V(-0.42, 0.42, 0.05), new V(0.42, 0.42, 0.05)]; this.footP = [new V(-0.15, 0.07, 0), new V(0.15, 0.07, 0)];
    this.flip = 0; this.gl = 0; this.look = new THREE.Vector2(); this.flash = 0; this.mood = 'happy';
  }
  addTo(scene) { scene.add(this.root); scene.add(this.tailMesh); return this; }
  remove() { this.root.removeFromParent(); this.tailMesh.removeFromParent(); }
  // squash (below 1) or stretch (above 1) right now; it springs back by itself
  kick(v) { this.sqV += v; }
  // s: { speed, ground, vy, mode ('ground' | 'air' | 'glide' | 'swim' | 'dash' | 'ko' | 'plant' | 'cheer'), turn, pose (hands/body
  //      from an attack), drawn }
  update(dt, s) {
    this.t += dt;
    const t = this.t, sp = s.speed || 0, mode = s.mode || 'ground';
    // squash and stretch spring
    const k = 180, d = 14; this.sqV += (-(this.sq - 1) * k - this.sqV * d) * dt; this.sq += this.sqV * dt;
    if (mode === 'air') this.sq = lerp(this.sq, 1 + clamp(s.vy * 0.012, -0.08, 0.12), 0.2);
    const sq = clamp(this.sq, 0.6, 1.5);
    this.pivot.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    // steps: the phase runs with the distance walked
    const run = clamp(sp / 6.5, 0, 1.6);
    if (s.ground && sp > 0.2) this.phase += dt * (sp * 1.55 + 2.2);
    const ph = this.phase, st = Math.sin(ph), ct = Math.cos(ph);
    let bob = 0, leanX = 0, rollZ = 0;
    const hp = this.handP, fp = this.footP, P = s.pose;
    // targets for the hands and feet in the body's own space
    const H = [new V(), new V()], F = [new V(), new V()];
    if (mode === 'ground' || mode === 'plant' || mode === 'cheer') {
      const moving = clamp(sp / 1.5, 0, 1);
      bob = moving * Math.abs(st) * (0.05 + run * 0.06) + (1 - moving) * Math.sin(t * 2.1) * 0.012;
      leanX = run * 0.22; if (this.talk > 0) { bob += Math.abs(Math.sin(t * 5.2)) * 0.022 * this.talk; leanX += Math.sin(t * 3.1) * 0.05 * this.talk; }
      for (let i = 0; i < 2; i++) {
        const sd = i ? 1 : -1, sw = (i ? st : -st);
        F[i].set(sd * 0.15, 0.065 + moving * Math.max(0, i ? ct : -ct) * (0.1 + run * 0.1), sw * moving * (0.2 + run * 0.14));
        H[i].set(sd * (0.44 - moving * 0.04 * run), 0.42 + moving * run * 0.08 + (1 - moving) * Math.sin(t * 2.1 + i) * 0.015, -sw * moving * (0.16 + run * 0.18) + 0.04);
      }
      if (mode === 'plant') { leanX = 0.5; bob = -0.12; H[0].set(-0.16, 0.25, 0.42); H[1].set(0.16, 0.25, 0.42); }
      if (mode === 'cheer') { const j = Math.abs(Math.sin(t * 7)); bob = j * 0.25; H[0].set(-0.38, 1.25 + j * 0.1, 0.05); H[1].set(0.38, 1.25 + j * 0.1, 0.05); }
    } else if (mode === 'air') {
      leanX = 0.08;
      for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1; F[i].set(sd * 0.16, s.vy > 0 ? 0.2 : 0.05, s.vy > 0 ? 0.08 : -0.05); H[i].set(sd * 0.5, s.vy > 0 ? 0.72 : 0.85 + Math.sin(t * 14 + i * 2) * 0.05, 0.02); }
    } else if (mode === 'glide') {
      leanX = 0.42; rollZ = clamp(-(s.turn || 0) * 0.5, -0.45, 0.45);
      for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1; F[i].set(sd * 0.12, 0.0, -0.28 + Math.sin(t * 5 + i * 3) * 0.04); H[i].set(sd * 0.22, 1.38, 0.18); }
    } else if (mode === 'swim') {
      leanX = 0.9; bob = Math.sin(t * 3) * 0.04;
      for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1, a = t * (4 + run * 3) + i * Math.PI; H[i].set(sd * (0.45 + Math.cos(a) * 0.12), 0.55 + Math.sin(a) * 0.12, 0.25 + Math.cos(a) * 0.2); F[i].set(sd * 0.14, 0.05, -0.15 + Math.sin(a * 1.3) * 0.12); }
    } else if (mode === 'dive') {
      // under water: stretched out along the way he swims (s.pitch: up or down), long strokes with both hands and little kicks
      const go = clamp(sp / 3, 0, 1), a = t * (2.4 + run * 3.6), out = Math.max(0, Math.sin(a)), back = Math.max(0, -Math.sin(a)); leanX = lerp(0.4 + Math.sin(t * 1.5) * 0.08, (1.08 - (s.pitch || 0) * 0.9) / 0.6, go); rollZ = clamp(-(s.turn || 0) * 0.7, -0.5, 0.5);
      for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1; H[i].set(sd * lerp(0.5, 0.15 + 0.48 * out, go), lerp(0.55 + Math.sin(t * 1.9 + i * 2) * 0.1, 0.74 + 0.42 * Math.cos(a), go), lerp(0.1, 0.1 + back * 0.2, go)); F[i].set(sd * 0.15, 0.02, -0.03 + Math.sin(a * 2 + i * Math.PI) * (0.06 + go * 0.13)); }
    } else if (mode === 'dash') {
      leanX = 0.75;
      for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1; H[i].set(sd * 0.36, 0.5, -0.4); F[i].set(sd * 0.14, 0.12, -0.3); }
    } else if (mode === 'ride') {
      // astride a steed: legs over his back, hands in his mane, leaning in at a gallop and bouncing with his stride
      const R = s.ride || {}, g = R.gallop || 0, j = Math.abs(Math.sin(t * (6 + g * 5))) * (0.02 + g * 0.06) * (1 - (R.air || 0));
      leanX = 0.12 + g * 0.42 + (R.air || 0) * 0.25 - (R.swim || 0) * 0.1; bob = j;
      for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1; F[i].set(sd * 0.36, 0.14, 0.06); H[i].set(sd * (0.2 + (R.air || 0) * 0.2), 0.48 + g * 0.04 + (R.air || 0) * 0.5, 0.42 - (R.air || 0) * 0.1); }
      if (R.sweep) { H[1].set(0.45, 0.95, 0.2); }
    } else if (mode === 'board') {
      // on a hoverboard: side-on, knees bent, arms out for balance; crouched to leap, tucked low when boosting,
      // leaning into carves, arms up when the core floats Sprig down, flung out wide in a spin
      const R = s.ride || {}, cr = R.crouch || 0, bo = R.boost || 0, air = R.air || 0, fl = R.float || 0;
      leanX = 0.06 + bo * 0.3 + cr * 0.32; rollZ = clamp((R.carve || 0) * 0.5, -0.4, 0.4);
      bob = -0.05 - cr * 0.18 + Math.sin(t * 2.6) * 0.012 * (1 - bo);
      F[0].set(0.03, 0.06, 0.33); F[1].set(-0.03, 0.06, -0.31);
      const sw = Math.sin(t * 2.2) * 0.04 * (1 - bo);
      for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1; H[i].set(sd * (0.6 - bo * 0.26 - fl * 0.22), 0.58 + (i ? -sw : sw) - bo * 0.12 + air * 0.22 + fl * 0.62 - cr * 0.1, (i ? 0.12 : -0.06) - bo * 0.24); }
      if (R.spin) { H[0].set(-0.74, 0.86, 0); H[1].set(0.74, 0.86, 0); }
    } else if (mode === 'drive') {
      // in the Lark's seat: sitting up, feet forward, both hands on the yoke and turning it into a turn; pressed
      // back a little when it boosts, a hand up to the horn, arms up for the hop in
      const R = s.ride || {}, st = R.steer || 0, bo = R.boost || 0;
      leanX = -0.08 - bo * 0.14; rollZ = -st * 0.1; bob = 0;
      F[0].set(-0.17, 0.14, 0.3); F[1].set(0.17, 0.14, 0.3);
      for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1, a = st * 0.9; H[i].set(sd * 0.17 * Math.cos(a), 0.6 + sd * 0.17 * Math.sin(a), 0.5); }
      if (R.honk) H[1].set(0.1, 0.86, 0.52);
      if (R.hop) { H[0].set(-0.5, 0.95, 0.05); H[1].set(0.5, 0.95, 0.05); }
    } else if (mode === 'dragon') {
      // between a dragon's wings: knees against its sides, both hands deep in the mane, down low in a dive, sitting
      // back when it climbs, leaning into a bank, bouncing with its run; and arms in the air on a long fast flight
      const R = s.ride || {}, ln = R.lean || 0, joy = R.joy || 0, jo = Math.abs(Math.sin(t * 8)) * 0.05 * (R.gait || 0);
      leanX = 0.1 + ln * 0.62 - (R.rear || 0) * 0.12 - joy * 0.3; rollZ = (R.bank || 0) * -0.22; bob = jo - (R.flap || 0) * 0.03;
      for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1; F[i].set(sd * 0.44, 0.14 - ln * 0.02, 0.08 - ln * 0.16); H[i].set(sd * lerp(0.2, 0.6, joy), lerp(0.46 - ln * 0.08, 1.16 + Math.sin(t * 7 + i * 2) * 0.05, joy), lerp(0.5, 0.0, joy)); }
      if (R.hop) { H[0].set(-0.5, 0.95, 0.1); H[1].set(0.5, 0.95, 0.1); }
    } else if (mode === 'pet') {
      // a hand on a dragon's nose, stroking up and down
      leanX = 0.14; H[1].set(0.2, 0.86 + Math.sin(t * 5) * 0.1, 0.56); H[0].set(-0.34, 0.42, 0.22);
    } else if (mode === 'ko') {
      for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1; H[i].set(sd * 0.5, 0.3, 0.1); F[i].set(sd * 0.16, 0.06, 0.1); }
    }
    // an attack (or any action) can move the hands and turn the body
    let twist = mode === 'board' && s.ride ? (s.ride.twist || 0) : 0;
    if (P) {
      if (P.h0) H[0].copy(P.h0); if (P.h1) H[1].copy(P.h1);
      twist = P.twist || 0; leanX += P.lean || 0; bob += P.bob || 0;
      if (P.f0) F[0].copy(P.f0); if (P.f1) F[1].copy(P.f1);
    }
    const kh = P && P.snap ? 40 : 16;
    for (let i = 0; i < 2; i++) { hp[i].lerp(H[i], 1 - Math.exp(-kh * dt)); fp[i].lerp(F[i], 1 - Math.exp(-22 * dt)); }
    // the body
    this.lean = damp(this.lean, leanX, 10, dt); this.side = damp(this.side, rollZ + clamp(-(s.turn || 0) * 0.12, -0.2, 0.2), 8, dt);
    const ko = mode === 'ko';
    this.pivot.position.y = (mode === 'board' ? bob : Math.max(0, bob)) + (mode === 'swim' ? -0.55 : 0);
    // a front flip (double jump)
    if (this.flip > 0) this.flip = Math.max(0, this.flip - dt * 2.6);
    const flipA = this.flip > 0 ? (1 - this.flip) * TAU : 0;
    this.pivot.rotation.set(this.lean * 0.6 + flipA, damp(this.pivot.rotation.y, twist, P && P.snap ? 30 : 12, dt), ko ? damp(this.pivot.rotation.z, 1.45, 6, dt) : this.side);
    if (flipA) this.pivot.position.y += 0.4 * Math.sin(flipA / 2);
    // (under water the body turns round its middle, not round its feet)
    this.dv = damp(this.dv || 0, mode === 'dive' ? 1 : 0, 9, dt); if (this.dv > 0.002) { const q = this.lean * 0.6; this.pivot.position.y += this.dv * 0.55 * (1 - Math.cos(q)); this.pivot.position.z = -this.dv * 0.55 * Math.sin(q); } else if (this.dv) { this.dv = 0; this.pivot.position.z = 0; }
    this.body.position.y = 0;
    for (let i = 0; i < 2; i++) { this.hands[i].position.copy(hp[i]); this.feet[i].position.copy(fp[i]); this.feet[i].rotation.x = (fp[i].y - 0.065) * -2; }
    // the glider leaf opens and closes
    this.gl = damp(this.gl, mode === 'glide' ? 1 : 0, mode === 'glide' ? 14 : 10, dt);
    this.glider.visible = this.gl > 0.02; this.glider.scale.setScalar(Math.max(0.01, this.gl)); this.glider.rotation.z = Math.sin(t * 3) * 0.05;
    // the sprout sways (more when moving)
    this.sprout.rotation.set(-this.lean * 0.8 + Math.sin(t * 2.3) * 0.08 - run * 0.2, 0, Math.sin(t * 1.7) * 0.1 + this.side * -0.6);
    // blinking, eyes looking around
    this.blinkT -= dt;
    if (this.blinkT <= 0) { this.blink = 0.14; this.blinkT = 1.8 + Math.random() * 3.5; if (Math.random() < 0.15) this.blinkT = 0.25; }
    const closed = ko || this.blink > 0 || mode === 'cheer' && Math.sin(t * 7) > 0.7;
    if (this.blink > 0) this.blink -= dt;
    for (const e of this.eyes) {
      e.lid.visible = closed; e.pupil.visible = !closed;   // (or the light in his eye would shine through the lid)
      e.pupil.position.x = damp(e.pupil.position.x, clamp(this.look.x, -1, 1) * 0.03, 6, dt);
      e.pupil.position.y = damp(e.pupil.position.y, clamp(this.look.y, -1, 1) * 0.03 - 0.005, 6, dt);
    }
    // (talk: 0 .. 1, somebody who is saying something right now: the mouth goes, and the whole bean with it)
    const tk = this.talk > 0 ? this.talk * (0.35 + 0.65 * Math.abs(Math.sin(t * 10.3) * Math.sin(t * 6.1 + 1))) : 0;
    this.mouth.scale.y = mode === 'cheer' ? 1.8 : (mode === 'dash' || this.flash > 0) ? -0.6 : 1 + tk * 1.7; this.mouth.scale.x = 1 - tk * 0.22;
    // (laugh: 0 .. 1. Whoever talks, laughs or cheers really opens it)
    const op = Math.max(tk > 0.12 ? tk : 0, this.laugh, mode === 'cheer' ? 0.7 + 0.2 * Math.sin(t * 9) : 0); this.gape.visible = op > 0.05; this.mouth.visible = op <= 0.05; if (this.gape.visible) this.gape.scale.set(0.05 + 0.024 * op, 0.022 + 0.082 * op, 1);
    // a red flash when hurt
    if (this.flash > 0) { this.flash -= dt; this.bodyMat.emissive.setRGB(1.2 * this.flash / 0.3, 0.1, 0.1); } else this.bodyMat.emissive.setRGB(0, 0, 0);
    this.root.updateMatrixWorld(true);
    if (!this.o.noScarf) this.updateScarf(dt, s);
  }
  // the scarf's tail: a chain of points hanging from the back of the scarf, swung by gravity, wind and movement
  updateScarf(dt, s) {
    const T = this.tail, n = this.tailN, seg = 0.085 * (this.o.scale || 1);
    const anchor = new V(0, 0.52, -0.44).applyMatrix4(this.body.matrixWorld);
    const side = new V(1, 0, 0).transformDirection(this.body.matrixWorld);
    if (!this.tailInit) { for (let i = 0; i < n; i++) { T[i].p.copy(anchor).y -= i * seg; T[i].o.copy(T[i].p); } this.tailInit = true; }
    const g = s.mode === 'glide' ? 2 : 9.8, h = Math.min(dt, 1 / 30);
    const wind = new V(Math.sin(this.t * 1.3) * 0.8 + 0.6, 0, Math.cos(this.t * 0.9) * 0.6);
    T[0].p.copy(anchor); T[0].o.copy(anchor);
    for (let i = 1; i < n; i++) {
      const q = T[i], vx = (q.p.x - q.o.x) * 0.96, vy = (q.p.y - q.o.y) * 0.96, vz = (q.p.z - q.o.z) * 0.96;
      q.o.copy(q.p);
      q.p.x += vx + wind.x * h * h * 3; q.p.y += vy - g * h * h; q.p.z += vz + wind.z * h * h * 3;
    }
    for (let it = 0; it < 3; it++) for (let i = 1; i < n; i++) {
      const a = T[i - 1].p, b = T[i].p, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-5, f = (d - seg) / d;
      if (i === 1) { b.x -= dx * f; b.y -= dy * f; b.z -= dz * f; } else { a.x += dx * f * 0.5; a.y += dy * f * 0.5; a.z += dz * f * 0.5; b.x -= dx * f * 0.5; b.y -= dy * f * 0.5; b.z -= dz * f * 0.5; }
    }
    // keep it out of the body
    const c = new V(0, 0.5, 0).applyMatrix4(this.body.matrixWorld);
    for (let i = 1; i < n; i++) { const p = T[i].p, dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), r = 0.47 * (this.o.scale || 1); if (d < r && p.y > c.y - 0.5) { p.x = c.x + dx / (d || 1) * r; p.z = c.z + dz / (d || 1) * r; } }
    const P = this.tailMesh.geometry.attributes.position, w = 0.075 * (this.o.scale || 1);
    for (let i = 0; i < n; i++) { const p = T[i].p, ww = w * (1 - i / n * 0.3); P.setXYZ(i * 2, p.x - side.x * ww, p.y - side.y * ww, p.z - side.z * ww); P.setXYZ(i * 2 + 1, p.x + side.x * ww, p.y + side.y * ww, p.z + side.z * ww); }
    P.needsUpdate = true; this.tailMesh.geometry.computeVertexNormals(); this.tailMesh.geometry.computeBoundingSphere();
  }
}
