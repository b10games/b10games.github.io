// The Lark: Vesper Kade's old flying car (Neon City only). It ran on the Heartlines, and when the light went out
// it dropped onto its own pad by the door of Kade Labs and went cold. Once the grid is lit again Vesper gives
// Sprig its key: E at the pad puts the key in, Byte gives it a zap, and in a little film it flickers, catches,
// spins up its four hover rings and lifts off the pad. From then on it is Sprig's.
// E gets in (the glass canopy swings up and Sprig hops into the seat) and E gets out: low over a street or a
// roof the Lark settles and Sprig steps down; high in the air Sprig jumps (and can glide) and the Lark waits
// where it was left, hovering. C on foot calls it: it comes down out of the sky beside Sprig.
// Flying: W/A/S/D fly towards where the camera looks (the nose turns after the way you want to go: tight when
// slow, wide when fast), Space climbs, C sinks, Shift boosts (the pink bar), Alt eases off, left click sounds
// its horn. It holds its height by itself, banks into turns, tips its nose as it speeds up or slows down,
// bumps off towers, and never goes below a street or a roof. While a guardian is awake it backs away out of
// the fight. Its lights glow pink and cyan, a pool of light follows it over the ground, and its engine hums
// higher the faster it goes.
import { THREE, clamp, lerp, damp, wrapAngle, rand, TAU, worldMat, glowMat } from '../core/engine.js';
import { Cinema } from '../game/cinema.js';

const V = THREE.Vector3, _a = new V();
export const LARK = {
  name: 'the Lark', title: 'Flying car', color: '#ff8adf',
  cruise: 30, boost: 58, accel: 1.5, boostAccel: 1.25, brake: 2.4, coast: 0.5, grip: 3.0,
  turnSlow: 2.5, turnFast: 1.3, climb: 13, sink: 15,
  r: 1.5, half: 0.6, low: 1.0, rest: 0.62, ceil: 430, LIM: 120,
  meter: 100, boostCost: 15, regen: 20, honkCd: 0.5
};
const PINK = new THREE.Color('#ff5fd2'), CYAN = new THREE.Color('#7ff4ff'), HEAD = new THREE.Color('#eaffff'), TAIL = new THREE.Color('#ff3b6b');

// the body: a long teardrop, round across and flattened top to bottom (r is its half width along it)
const PROFILE = [[2.25, 0], [2.18, 0.34], [2.0, 0.6], [1.6, 0.86], [1.0, 0.98], [0.3, 1.0], [-0.5, 0.95], [-1.3, 0.8], [-1.85, 0.6], [-2.1, 0.42], [-2.18, 0.2], [-2.2, 0]];
const FLAT = 0.56, SEAT = new V(0, 0.2, -0.25);
function widthAt(z) {
  for (let i = 0; i < PROFILE.length - 1; i++) { const [z0, r0] = PROFILE[i], [z1, r1] = PROFILE[i + 1]; if (z <= z0 && z >= z1) return lerp(r0, r1, (z0 - z) / (z0 - z1)); }
  return 0;
}
function bodyGeo() {
  const g = new THREE.LatheGeometry(PROFILE.map(([z, r]) => new THREE.Vector2(r, z)), 36);
  g.rotateX(Math.PI / 2); g.scale(1, -1, 1);           // (the lathe's axis along z, the nose at +z)
  g.scale(1, FLAT, 1);
  // pearl above the waist, plum below it, darker under the belly
  const p = g.attributes.position, c = new Float32Array(p.count * 3), A = new THREE.Color('#f6f1ff'), B = new THREE.Color('#4a2c66'), C = new THREE.Color('#2a1838'), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / FLAT; if (y > -0.04) t.copy(A); else t.copy(B).lerp(C, clamp((-y - 0.04) * 1.6, 0, 1)); c[i * 3] = t.r; c[i * 3 + 1] = t.g; c[i * 3 + 2] = t.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}
// a closed line round the waist (the pink neon belt)
function beltGeo() {
  const P = [];
  for (let k = 0; k <= 24; k++) { const z = lerp(-2.15, 2.15, k / 24); P.push(new V(widthAt(z) + 0.015, -0.02, z)); }
  for (let k = 24; k >= 0; k--) { const z = lerp(-2.15, 2.15, k / 24); P.push(new V(-widthAt(z) - 0.015, -0.02, z)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true), 120, 0.03, 5, true);
}
function birdShape() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.12); s.quadraticCurveTo(0.05, 0.05, 0.22, 0.06); s.lineTo(0.06, -0.01); s.lineTo(0.03, -0.14); s.lineTo(0, -0.08);
  s.lineTo(-0.03, -0.14); s.lineTo(-0.06, -0.01); s.lineTo(-0.22, 0.06); s.quadraticCurveTo(-0.05, 0.05, 0, 0.12);
  return s;
}

export class LarkModel {
  constructor() {
    const root = this.root = new THREE.Group();     // at the middle of the car, facing +z; its belly about 0.56 below
    root.rotation.order = 'YXZ';                    // (turned, then its nose tipped, then rolled)
    const M = this.mats = {
      body: worldMat({ vc: true, wrap: 0.45, rim: 1.5 }),
      chrome: worldMat({ color: '#cfd6ea', wrap: 0.5, rim: 1.9 }),
      gold: worldMat({ color: '#e8c060', wrap: 0.4, rim: 1.3 }),
      dark: worldMat({ color: '#241a30', wrap: 0.4, rim: 0.8 }),
      seat: worldMat({ color: '#7a3266', wrap: 0.4, rim: 0.9 }),
      glass: worldMat({ color: '#9ff6ff', transparent: true, opacity: 0.28, depthWrite: false, rim: 2.4, double: true }),
      pink: glowMat('#ff5fd2', { k: 1.8 }), cyan: glowMat('#7ff4ff', { k: 1.9 }), head: glowMat('#eaffff', { k: 2.2 }), tail: glowMat('#ff3b6b', { k: 1.9 }),
      disc: glowMat('#7ff4ff', { add: true, opacity: 0.6, depthWrite: false, double: true }),
      jet: glowMat('#7ff4ff', { add: true, opacity: 0.5, depthWrite: false, double: true }),
      pool: glowMat('#ff7ad9', { add: true, opacity: 0.45, depthWrite: false })
    };
    const mesh = (g, m, parent = root) => { const o = new THREE.Mesh(g, m); o.castShadow = m === M.body || m === M.chrome || m === M.dark; parent.add(o); return o; };
    mesh(bodyGeo(), M.body);
    mesh(beltGeo(), M.pink);
    // the cockpit: a dark oval in the top, a seat back, a little yoke, and the bubble of glass over it all (it
    // swings up from its front edge)
    { const g = new THREE.CylinderGeometry(0.62, 0.62, 0.14, 26); g.scale(1, 1, 1.45); g.translate(0, FLAT - 0.05, 0.02); mesh(g, M.dark); }
    { const b = new THREE.BoxGeometry(0.66, 0.6, 0.12); b.translate(0, FLAT + 0.22, -0.82); mesh(b, M.seat); const h = new THREE.BoxGeometry(0.44, 0.22, 0.14); h.translate(0, FLAT + 0.62, -0.84); mesh(h, M.seat); }
    this.yoke = new THREE.Group(); this.yoke.position.set(0, SEAT.y + 0.6, SEAT.z + 0.5); root.add(this.yoke);
    { const g = new THREE.TorusGeometry(0.17, 0.025, 6, 20); mesh(g, M.chrome, this.yoke); const s = new THREE.CylinderGeometry(0.025, 0.025, 0.5); s.rotateX(-0.5); s.translate(0, -0.22, 0.12); mesh(s, M.chrome, this.yoke); }
    this.hinge = new THREE.Group(); this.hinge.position.set(0, FLAT - 0.04, 0.95); root.add(this.hinge);
    { const g = new THREE.SphereGeometry(1, 28, 12, 0, TAU, 0, Math.PI / 2); g.scale(0.72, 1.12, 1.02); g.translate(0, 0, -0.97); const c = mesh(g, M.glass, this.hinge); c.renderOrder = 4; c.castShadow = false;
      const f = new THREE.TorusGeometry(1, 0.03, 6, 40); f.rotateX(Math.PI / 2); f.scale(0.72, 1, 1.02); f.translate(0, 0.01, -0.97); mesh(f, M.chrome, this.hinge); }
    // the nose: two headlights and a gold lark; behind, the tail lights and the jet
    for (const s of [-1, 1]) { const g = new THREE.CircleGeometry(0.15, 18); g.scale(1.5, 0.7, 1); g.rotateY(s * 0.42); g.translate(s * 0.5, 0.02, 2.02); mesh(g, M.head); }
    { const g = new THREE.ShapeGeometry(birdShape()); g.rotateX(-Math.PI / 2 + 0.35); g.translate(0, 0.34, 1.86); mesh(g, M.gold); }
    { const g = new THREE.BoxGeometry(1.0, 0.07, 0.04); g.translate(0, 0.08, -2.14); mesh(g, M.tail); }
    { const g = new THREE.ConeGeometry(0.28, 1, 16, 1, true); g.rotateX(-Math.PI / 2); g.translate(0, 0, -0.5); this.jet = mesh(g, M.jet); this.jet.position.set(0, 0, -2.12); this.jet.renderOrder = 6; this.jet.castShadow = false; }
    // two swept fins at the back, edged in pink light
    for (const s of [-1, 1]) {
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(-0.75, 0.05); sh.quadraticCurveTo(-0.95, 0.5, -1.0, 0.62); sh.lineTo(-0.7, 0.6); sh.quadraticCurveTo(-0.35, 0.2, 0, 0.1); sh.lineTo(0, 0);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(-0.025, 0, 0);
      const f = new THREE.Group(); f.position.set(s * 0.42, FLAT * 0.62, -1.15); f.rotation.z = -s * 0.42; root.add(f);
      mesh(g, M.chrome, f);
      const e = new THREE.BoxGeometry(0.06, 0.04, 0.62); e.rotateX(-0.95); e.translate(0, 0.33, -0.88); mesh(e, M.pink, f);
    }
    // four hover rings under it: a chrome hoop, a glowing disc and three spinning vanes in each
    this.rings = [];
    for (const [x, z] of [[-1.02, 1.12], [1.02, 1.12], [-0.98, -1.25], [0.98, -1.25]]) {
      const g = new THREE.Group(); g.position.set(x, -0.36, z); root.add(g);
      const hoop = new THREE.TorusGeometry(0.36, 0.07, 8, 26); hoop.rotateX(Math.PI / 2); mesh(hoop, M.chrome, g);
      const d = new THREE.CircleGeometry(0.3, 22); d.rotateX(Math.PI / 2); const disc = mesh(d, M.disc, g); disc.renderOrder = 5; disc.castShadow = false;
      const vanes = new THREE.Group(); g.add(vanes);
      for (let k = 0; k < 3; k++) { const b = new THREE.BoxGeometry(0.05, 0.03, 0.56); b.rotateY(k / 3 * Math.PI); mesh(b, M.dark, vanes); }
      const strut = new THREE.BoxGeometry(0.42, 0.08, 0.14); strut.translate(-Math.sign(x) * 0.3, 0.2, 0); strut.rotateZ(Math.sign(x) * 0.35); mesh(strut, M.chrome, g);
      this.rings.push({ g, vanes });
    }
    // the light it throws on the floor (not part of the car: it lies flat on whatever is under it)
    const pg = new THREE.CircleGeometry(1, 30); pg.rotateX(-Math.PI / 2);
    this.pool = new THREE.Mesh(pg, M.pool); this.pool.renderOrder = 5; this.pool.frustumCulled = false;
    this.t = 0; this.a = { power: 1, spin: 1, boost: 0, canopy: 0, pitch: 0, roll: 0, steer: 0 };
  }
  update(dt) {
    const a = this.a, M = this.mats; this.t += dt;
    const pw = a.power;
    M.pink.color.copy(PINK).multiplyScalar(0.12 + 1.7 * pw + a.boost * 0.6);
    M.cyan.color.copy(CYAN).multiplyScalar(0.1 + 1.8 * pw);
    M.head.color.copy(HEAD).multiplyScalar(0.08 + 2.2 * pw);
    M.tail.color.copy(TAIL).multiplyScalar(0.1 + 1.8 * pw);
    M.disc.opacity = clamp(0.04 + 0.55 * pw * (0.85 + Math.sin(this.t * 21) * 0.15) * Math.min(1, a.spin) + a.boost * 0.2, 0, 0.9);
    M.jet.opacity = clamp(pw * (0.12 + a.boost * 0.6), 0, 0.8);
    this.jet.scale.set(1 + a.boost * 0.4, 1 + a.boost * 0.4, 0.4 + a.boost * 2.6 + Math.sin(this.t * 40) * 0.08 * a.boost);
    for (const r of this.rings) {
      r.vanes.rotation.y += dt * a.spin * 26;
      // the rings tip with its moves: forwards as it speeds up, outwards in a bank
      r.g.rotation.x = damp(r.g.rotation.x, -a.pitch * 0.9, 8, dt); r.g.rotation.z = damp(r.g.rotation.z, a.roll * 0.6, 8, dt);
    }
    this.hinge.rotation.x = -a.canopy * 1.05;
    this.yoke.rotation.z = damp(this.yoke.rotation.z, -a.steer * 0.9, 10, dt);
  }
}

// the pad by the door of Kade Labs: a white disc, a ring of green light and a big K
function padMesh(x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y + 0.03, z);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.12, 40), worldMat({ color: '#e9edf5', wrap: 0.45 })); disc.receiveShadow = true; g.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.07, 6, 48), glowMat('#6aff9a', { k: 1.6 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.07; g.add(ring);
  const k = new THREE.Shape(); k.moveTo(-0.9, -1.2); k.lineTo(-0.5, -1.2); k.lineTo(-0.5, -0.25); k.lineTo(0.45, -1.2); k.lineTo(1.0, -1.2); k.lineTo(-0.05, 0); k.lineTo(1.0, 1.2); k.lineTo(0.45, 1.2); k.lineTo(-0.5, 0.25); k.lineTo(-0.5, 1.2); k.lineTo(-0.9, 1.2);
  const kg = new THREE.ShapeGeometry(k); kg.rotateX(-Math.PI / 2); const km = new THREE.Mesh(kg, glowMat('#6aff9a', { k: 1.2 })); km.position.y = 0.07; g.add(km);
  return g;
}

export class Lark {
  constructor(app, era) {
    this.app = app; this.era = era; this.D = LARK;
    this.on = false; this.steed = null; this.noMap = true;
    this.pos = new V(); this.vel = new V(); this.yaw = 0; this.vy = 0; this.spd = 0; this.t = 0;
    this.pitch = 0; this.roll = 0; this.turnRate = 0; this.meter = LARK.meter; this.wait = 0; this.winded = 0; this.boostK = 0; this.boosting = false;
    this.floorY = 0; this.honkCd = 0; this.bonkT = -9; this.flown = 0; this.hop = null; this.come = null; this.settle = 0; this.efT = 0;
    this._c = []; this._f = []; this._n = []; this._seen = new Set();
    this.m = new LarkModel(); era.scene.add(this.m.root); era.scene.add(this.m.pool);
    this.pad = this.findPad(); era.scene.add(padMesh(this.pad.x, this.pad.y, this.pad.z));
    const S = app.prog;
    if (S.flags.lark && S.lark) { this.pos.set(S.lark.x, S.lark.y, S.lark.z); this.yaw = S.lark.yaw || 0; this.state = 'parked'; this.settle = 1; }
    else if (S.flags.lark) { this.toPad(LARK.low); this.state = 'parked'; }
    else { this.toPad(LARK.rest); this.state = 'asleep'; }
    this.m.a.power = this.state === 'asleep' ? 0 : 1; this.m.a.spin = this.state === 'asleep' ? 0 : 0.4;
    this.floorY = this.floorAt(this.pos.x, this.pos.z, this.pos.y);
    this.place(0);
    if (app.audio) (app.audio.ticks || (app.audio.ticks = [])).push(dt => this.humTick(dt));
  }
  // ---------- what the game asks ----------
  get has() { return !!this.app.prog.flags.lark; }
  get name() { return LARK.name; }
  get verb() { return this.state === 'asleep' ? (this.app.prog.flags.larkKey ? 'Wake' : 'Look at') : 'Fly'; }
  get icon() { return 'car'; }
  get help() { return 'Shift boost · Space up · C down · LMB horn · E get out'; }
  get bar() { return this.meter / LARK.meter; }
  get tired() { return this.winded > 0; }
  get offH() { return false; }
  busy() { const B = this.app.combat.boss; return !!(B && B.awake && B.state !== 'free'); }
  // ---------- the floor under it (this age's own ground, roofs and water, so it works before Sprig is here) ----------
  floorAt(x, z, top) {
    const E = this.era; let h = E.floorAt ? E.floorAt(x, z, top) : E.groundAt(x, z);
    for (const c of E.cols.near(x, z, this._n)) if (c.y1 > h && c.y1 <= top && !c.noStand && E.cols.over(c, x, z, 0.5)) h = c.y1;
    const F = E.flora.collidersNear(x, z, this._f);
    for (let q = 0; q < F.length; q += 5) if (F[q + 4] && F[q + 3] > h && F[q + 3] <= top && Math.hypot(x - F[q], z - F[q + 1]) < F[q + 2] * 0.85) h = F[q + 3];
    return Math.max(h, E.waterAt(x, z) + 0.1);
  }
  // colliders round a circle (the car is wider than a cell's edge is forgiving)
  near(x, z, r) {
    const E = this.era, out = this._c; out.length = 0; this._seen.clear();
    for (const [ox, oz] of [[-r, -r], [r, -r], [-r, r], [r, r]]) for (const c of E.cols.near(x + ox, z + oz, this._n)) if (!this._seen.has(c)) { this._seen.add(c); out.push(c); }
    return out;
  }
  hits(x, z, r, y0, y1) { for (const c of this.near(x, z, r)) if (this.era.cols.push(c, x, z, r, y0, y1)) return true; return false; }
  // ---------- its pad: a clear, flat spot just off the yard in front of Kade Labs (the city is the same every time) ----------
  findPad() {
    const E = this.era, L = E.T.P.labs, x0 = L.x + 24, z0 = L.z + 58;
    for (let ring = 0; ring < 16; ring++) for (let k = 0, n = Math.max(1, ring * 6); k < n; k++) {
      const a = k / n * TAU, x = x0 + Math.cos(a) * ring * 3, z = z0 + Math.sin(a) * ring * 3, g = E.groundAt(x, z);
      if (E.waterAt(x, z) > g - 0.2) continue;
      let ok = true;
      for (let s = 0; s < 8 && ok; s++) { const b = s / 8 * TAU; if (Math.abs(E.groundAt(x + Math.cos(b) * 3.6, z + Math.sin(b) * 3.6) - g) > 0.25) ok = false; }
      if (ok && this.hits(x, z, 5.5, g + 0.1, g + 5)) ok = false;
      if (ok) { const F = E.flora.collidersNear(x, z, this._f); for (let q = 0; q < F.length; q += 5) if (Math.hypot(x - F[q], z - F[q + 1]) < F[q + 2] + 5.5) { ok = false; break; } }
      if (ok) return { x, y: g, z, yaw: Math.atan2(x - L.x, z - L.z) };   // (facing away from the dome, out to the street)
    }
    return { x: x0, y: E.groundAt(x0, z0), z: z0, yaw: 0 };
  }
  toPad(h) { const p = this.pad; this.pos.set(p.x, p.y + 0.12 + h, p.z); this.yaw = p.yaw; this.vel.set(0, 0, 0); this.vy = 0; }
  // as the save says, each time Sprig arrives (a new game puts it back to sleep on its pad)
  sync() {
    if (this.on) return;
    const S = this.app.prog;
    if (!S.flags.lark) { this.toPad(LARK.rest); this.state = 'asleep'; this.m.a.power = 0; this.m.a.spin = 0; this.m.a.canopy = 0; this.come = null; }
    else if (this.state === 'asleep') {
      if (S.lark) { this.pos.set(S.lark.x, S.lark.y, S.lark.z); this.yaw = S.lark.yaw || 0; } else this.toPad(LARK.low);
      this.state = 'parked'; this.settle = 1; this.m.a.power = 1; this.m.a.spin = 0.4;
    }
    this.floorY = this.floorAt(this.pos.x, this.pos.z, this.pos.y); this.place(0);
  }
  // ---------- E beside it ----------
  canUse(P) {
    if (this.on || this.busy() || (this.state !== 'parked' && this.state !== 'asleep')) return false;
    const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z;
    return Math.hypot(dx, dz) < 3.7 && P.pos.y > this.pos.y - LARK.low - 1.8 && P.pos.y < this.pos.y + 1.2;
  }
  use() { if (this.state === 'asleep') { if (this.app.prog.flags.larkKey) this.wake(); else this.look(); } else this.getIn(); }
  look() {
    this.app.hud.toast('A flying car, cold and dark, its glass dusty. A brass plate on its nose: <b>THE LARK · KADE LABS</b>', LARK.color);
    this.app.bus.emit('nope');
  }
  // ---------- the key goes in, Byte zaps its nose, and it wakes ----------
  wake() {
    const app = this.app, P = app.player, c = this.pos.clone(), f = new V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), s = new V(f.z, 0, -f.x);
    this.state = 'waking'; this.m.a.power = 0; this.m.a.spin = 0;
    // (Sprig turns to face it)
    P.yaw = Math.atan2(c.x - P.pos.x, c.z - P.pos.z); P.rig.root.rotation.set(0, P.yaw, 0);
    const nose = c.clone().addScaledVector(f, 2.15), restY = c.y, upY = this.pad.y + 0.12 + LARK.low;
    const side = s.dot(new V(P.pos.x - c.x, 0, P.pos.z - c.z)) >= 0 ? 1 : -1;
    const B = app.town && app.town.byte, byteOn = B && B.mode === 'follow';
    new Cinema(app, {
      skipAfter: 1.0,
      shots: [
        // the dark car on its pad, Sprig at its side
        { dur: 1.9, from: [c.clone().addScaledVector(s, side * 6.5).addScaledVector(f, 4.2).setY(c.y + 2.2), c.clone().setY(c.y + 0.2)], to: [c.clone().addScaledVector(s, side * 5.6).addScaledVector(f, 3.2).setY(c.y + 1.7), c.clone().setY(c.y + 0.3)] },
        // its nose: a spark, and the lights flicker and catch
        { dur: 2.1, from: [nose.clone().addScaledVector(s, side * 2.4).addScaledVector(f, 1.9).setY(c.y + 0.9), nose], to: [nose.clone().addScaledVector(s, side * 2.1).addScaledVector(f, 1.5).setY(c.y + 0.7), nose] },
        // the rings spin up and it lifts off the pad, the canopy swinging open
        { dur: 2.8, cam: (k) => { const a = lerp(0.35, 1.25, k) * side, d = new V().addScaledVector(f, Math.cos(a)).addScaledVector(s, Math.sin(a)); return [c.clone().addScaledVector(d, 7.2 - k * 0.8).setY(c.y + 1.2 + k * 1.4), c.clone().setY(this.pos.y + 0.3)]; } }
      ],
      events: [
        { at: 0.1, fn: () => app.bus.emit('larkWake') },
        { at: 0.5, fn: () => { app.fx.burst('gold', nose.x, nose.y + 0.25, nose.z, 8, 1.2, { up: 0.4 }); } },
        { at: 2.0, fn: (C) => { app.fx.burst('spark', nose.x, nose.y + 0.2, nose.z, 26, 6, { col: [2.2, 3, 3.2] }); C.shake = 0.3; if (byteOn && B.say) B.say('*BZZT!* (BYTE\'S SCREEN: ZAP!)', 2600); } },
        { at: 2.7, fn: () => { app.fx.burst('spark', nose.x, nose.y + 0.2, nose.z, 14, 4, { col: [2.2, 3, 3.2] }); } },
        { at: 4.0, fn: (C) => { app.fx.ring('star', c.x, this.pad.y + 0.2, c.z, 1.4, 28, 5, { col: [3, 1.4, 2.6] }); app.fx.burst('dust', c.x, this.pad.y + 0.15, c.z, 18, 3); C.shake = 0.25; } }
      ],
      update: (dt, t) => {
        const a = this.m.a; this.t += dt;
        if (t < 2.0) a.power = 0;
        else if (t < 4.0) a.power = (Math.sin(t * 47) > 0.1 ? 1 : 0.15) * clamp((t - 2.0) / 1.6, 0.2, 1);
        else a.power = Math.min(1, a.power + dt * 4);
        a.spin = t < 2.6 ? 0 : clamp((t - 2.6) / 1.6, 0, 1) * 1.5;
        const k = clamp((t - 4.0) / 1.8, 0, 1), e = k * k * (3 - 2 * k);
        this.pos.y = lerp(restY, upY, e);
        a.canopy = clamp((t - 5.2) / 0.8, 0, 1);
        this.place(dt);
      },
      onEnd: () => this.woke()
    }).start();
  }
  woke() {
    const app = this.app, S = app.prog;
    S.flags.lark = 1; this.state = 'parked'; this.settle = 1; this.m.a.power = 1; this.m.a.spin = 0.4;
    this.pos.y = this.pad.y + 0.12 + LARK.low; this.floorY = this.floorAt(this.pos.x, this.pos.z, this.pos.y); this.remember(); this.place(0);
    const q = app.quests; if (q && q.on('lark', 'pad')) q.advance('lark', 'pad');
    app.hud.questBanner('NEW RIDE', 'The Lark', 'E to get in · C calls it to you');
    app.bus.emit('newRide', { id: 'lark' });
    if (app.save) app.save();
  }
  // ---------- E: in ----------
  getIn() {
    const app = this.app, P = app.player; if (this.on || !this.has) return;
    this.on = true; this.state = 'flying'; P.ride = this; P.mounted = false; P.forceMode = 'drive'; P.mode = 'ground';
    if (app.combat.act) app.combat.end();
    this.vel.set(0, 0, 0); this.vy = 1.5; this.spd = 0; this.come = null; this.settle = 0;
    this.hop = { t: 0, dur: 0.45, from: P.pos.clone() };
    this.m.a.power = 1;
    app.bus.emit('larkIn');
    if (!app.prog.flags.larkTold) { app.prog.flags.larkTold = 1; app.hud.toast('<b>W A S D</b> fly · <b>Space</b> up · <b>C</b> down · <b>Shift</b> boost · <b>E</b> get out · on foot, <b>C</b> calls the Lark', LARK.color); }
  }
  // ---------- E: out (low: it settles and Sprig steps down; high: Sprig jumps and it waits in the air) ----------
  dismount(quiet) {
    const app = this.app, P = app.player; if (!this.on) return;
    const high = this.pos.y - this.floorY > LARK.low + 2.6;
    this.on = false; P.ride = null; P.mounted = false; P.forceMode = null; P.carK = 0; P.rideAnim = null; this.hop = null; this.boosting = false;
    const sx = Math.cos(this.yaw), sz = -Math.sin(this.yaw);
    let x = this.pos.x - sx * 2.3, z = this.pos.z - sz * 2.3;
    if (this.hits(x, z, 0.5, this.floorY + 0.2, this.floorY + 1.8)) { x = this.pos.x + sx * 2.3; z = this.pos.z + sz * 2.3; }
    const fl = this.floorAt(x, z, this.pos.y);
    P.pos.set(x, high ? this.pos.y + 0.4 : Math.max(fl, this.floorY) + 0.4, z);
    P.vel.set(this.vel.x * (high ? 0.5 : 0.1) - sx * 2, high ? 3 : 4.5, this.vel.z * (high ? 0.5 : 0.1) - sz * 2);
    P.ground = false; P.mode = 'air'; P.jumps = 1; P.airT = 0; P.yaw = this.yaw;
    P.rig.root.rotation.x = 0; P.rig.root.rotation.z = 0; P.tiltX = 0; P.tiltZ = 0;
    this.state = 'parked'; this.settle = high ? 0 : 1; this.vel.set(0, 0, 0); this.spd = 0; this.vy = 0; this.m.a.steer = 0;
    if (app.cam) app.cam.extraFov = 0;
    this.remember();
    if (!quiet) app.bus.emit('larkOut', { high });
  }
  thrown() { if (this.on) { this.dismount(true); this.app.player.vel.set(0, 0, 0); } }
  remember() { this.app.prog.lark = { x: +this.pos.x.toFixed(2), y: +this.pos.y.toFixed(2), z: +this.pos.z.toFixed(2), yaw: +this.yaw.toFixed(3) }; }
  // ---------- C: it comes ----------
  call(quiet) {
    const app = this.app, P = app.player;
    if (!this.has) { if (!quiet) { app.hud.toast(app.prog.flags.larkKey ? '<b>The Lark</b> is still asleep on its pad by Kade Labs' : 'Nothing comes', LARK.color); app.bus.emit('nope'); } return; }
    if (this.on || this.state === 'coming' || this.state === 'waking' || app.state !== 'play') return;
    if (this.busy()) { app.hud.toast('<b>The Lark</b> won\'t come while a guardian is awake', LARK.color); app.bus.emit('nope'); return; }
    // a spot beside Sprig, clear of walls and posts (tried on four sides)
    let to = null;
    for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI, 0]) {
      const yy = P.yaw + a, x = P.pos.x + Math.sin(yy) * 4.4, z = P.pos.z + Math.cos(yy) * 4.4, fl = this.floorAt(x, z, P.pos.y + 1);
      if (Math.abs(fl - P.pos.y) > 1.6 || this.hits(x, z, LARK.r, fl + 0.3, fl + 2.4)) continue;
      to = new V(x, fl + LARK.low, z); break;
    }
    if (!to) { if (!quiet) { app.hud.toast('No room for <b>the Lark</b> to land here', LARK.color); app.bus.emit('nope'); } return; }
    // from where it is when close; out of the sky behind Sprig when not
    const d = this.pos.distanceTo(to), from = d < 60 ? this.pos.clone() : new V(to.x - Math.sin(P.yaw) * 50, to.y + 70, to.z - Math.cos(P.yaw) * 50);
    this.come = { t: 0, dur: clamp(1.2 + d * 0.02, 1.4, 2.6), from, to, yaw0: d < 60 ? this.yaw : P.yaw, yaw1: P.yaw, mid: new V().lerpVectors(from, to, 0.5).add(new V(0, Math.min(18, 4 + d * 0.15), 0)) };
    this.state = 'coming'; this.m.a.power = 1;
    app.bus.emit('larkCall', { far: d >= 60 });
  }
  // while a guardian fights: back off out of its arena and wait up there
  leave() {
    const B = this.app.combat.boss, A = B && B.arena; if (!A) return;
    let dx = this.pos.x - A.x, dz = this.pos.z - A.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const x = A.x + dx * (A.r + 26), z = A.z + dz * (A.r + 26), to = new V(x, this.floorAt(x, z, 999) + 24, z);
    this.come = { t: 0, dur: 2.2, from: this.pos.clone(), to, yaw0: this.yaw, yaw1: Math.atan2(dx, dz), mid: new V().lerpVectors(this.pos, to, 0.5).add(new V(0, 10, 0)) };
    this.state = 'coming'; this.leaving = true;
  }
  // ---------- every frame ----------
  update(dt) {
    const app = this.app, P = app.player, a = this.m.a;
    this.honkCd = Math.max(0, this.honkCd - dt); this.winded = Math.max(0, this.winded - dt); this.wait = Math.max(0, this.wait - dt);
    if (this.wait <= 0) this.meter = Math.min(LARK.meter, this.meter + LARK.regen * dt);
    if (this.on && P.mode === 'ko') this.dismount();
    if (this.busy()) {
      if (this.on) this.dismount();
      // (parked inside the fight: off it goes)
      const A = app.combat.boss.arena;
      if (A && this.state === 'parked' && Math.hypot(this.pos.x - A.x, this.pos.z - A.z) < A.r + 8) this.leave();
    }
    if (this.on || this.state === 'waking') return;   // (flying: drive() moves it, from the hero's update; waking: the film does)
    this.t += dt;
    if (this.state === 'coming') {
      const C = this.come; C.t += dt; const k = clamp(C.t / C.dur, 0, 1), e = k * k * (3 - 2 * k), u = 1 - e;
      this.pos.set(u * u * C.from.x + 2 * u * e * C.mid.x + e * e * C.to.x, u * u * C.from.y + 2 * u * e * C.mid.y + e * e * C.to.y, u * u * C.from.z + 2 * u * e * C.mid.z + e * e * C.to.z);
      this.yaw = C.yaw0 + wrapAngle(C.yaw1 - C.yaw0) * e;
      this.pitch = damp(this.pitch, k < 0.8 ? 0.16 : -0.1, 4, dt); this.roll = damp(this.roll, Math.sin(k * Math.PI) * 0.3, 4, dt);
      a.boost = damp(a.boost, k < 0.7 ? 0.8 : 0, 5, dt); a.spin = 1.4;
      if (k >= 1) {
        this.state = 'parked'; this.come = null; this.remember();
        if (this.leaving) { this.leaving = false; this.settle = 0; }
        else { this.settle = 1; app.bus.emit('larkArrive'); app.fx.ring('star', this.pos.x, this.pos.y - LARK.low + 0.1, this.pos.z, 1.2, 22, 4, { col: [3, 1.4, 2.6] }); }
      }
    } else if (this.state === 'parked') {
      // hovering where it was left (or settled down to its floor), bobbing a little
      const fl = this.floorAt(this.pos.x, this.pos.z, this.pos.y);
      if (this.settle > 0 && this.pos.y > fl + LARK.low + 0.02) this.pos.y = Math.max(fl + LARK.low, this.pos.y - dt * 4);
      if (this.pos.y < fl + LARK.low) this.pos.y = fl + LARK.low;
      this.pitch = damp(this.pitch, 0, 3, dt); this.roll = damp(this.roll, 0, 3, dt); a.boost = damp(a.boost, 0, 4, dt); a.spin = damp(a.spin, 0.4, 2, dt);
      this.floorY = fl;
    } else if (this.state === 'asleep') { a.spin = 0; a.boost = 0; a.power = 0; }
    a.steer = damp(a.steer, 0, 6, dt); a.pitch = this.pitch; a.roll = this.roll;
    const near = app.era === this.era && Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z) < 4.5;
    a.canopy = damp(a.canopy, this.state === 'parked' && near ? 1 : 0, 5, dt);
    this.place(dt);
  }
  // ---------- flying (from the hero's update) ----------
  drive(dt, ctl, wish, wl) {
    const app = this.app, I = app.input, D = LARK, a = this.m.a;
    this.t += dt;
    if (this.hop) { this.hop.t += dt; if (this.hop.t >= this.hop.dur) this.hop = null; }
    let want = 0, wantYaw = null, boost = false, up = 0;
    if (ctl) {
      boost = I.held('ShiftLeft') && this.winded <= 0 && this.meter > 0 && wl > 0.1;
      if (wl > 0.1) { wantYaw = Math.atan2(wish.x, wish.z); want = (boost ? D.boost : I.held('AltLeft') ? D.cruise * 0.35 : D.cruise) * Math.min(1, wl); }
      up = (I.held('Space') ? 1 : 0) - (I.held('KeyC') ? 1 : 0);
      if (I.mhit[0] && this.honkCd <= 0) { this.honkCd = D.honkCd; app.bus.emit('larkHonk'); }
    }
    if (boost) {
      if (!this.boosting) { app.bus.emit('larkBoost'); app.cam.shake(0.1); }
      this.meter = Math.max(0, this.meter - D.boostCost * (app.player.rideK || 1) * dt); this.wait = 0.9;
      if (this.meter <= 0) { this.winded = 1.6; app.bus.emit('boardWinded'); }
    }
    this.boosting = boost; this.boostK = damp(this.boostK, boost ? 1 : 0, boost ? 5 : 2.5, dt);
    const sp = Math.hypot(this.vel.x, this.vel.z);
    const turn = lerp(D.turnSlow, D.turnFast, clamp(sp / D.cruise, 0, 1)) * (boost ? 0.75 : 1);
    let tr = 0;
    if (wantYaw !== null) {
      const diff = wrapAngle(wantYaw - this.yaw), st = clamp(diff, -turn * dt, turn * dt);
      this.yaw = wrapAngle(this.yaw + st); tr = st / Math.max(dt, 1e-4);
      const ad = Math.abs(diff); want *= ad > 2.2 ? 0.3 : lerp(1, 0.7, ad / 2.2);
    }
    this.turnRate = damp(this.turnRate, tr, 8, dt);
    const sp0 = this.spd;
    this.spd = damp(this.spd, want, want > this.spd ? (boost ? D.boostAccel : D.accel) : (wl > 0.1 ? D.brake : D.coast), dt);
    const acc = (this.spd - sp0) / Math.max(dt, 1e-4);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    this.vel.x = damp(this.vel.x, fx * this.spd, D.grip, dt); this.vel.z = damp(this.vel.z, fz * this.spd, D.grip, dt);
    // it holds its height unless asked to climb or sink
    this.vy = damp(this.vy, up > 0 ? D.climb : up < 0 ? -D.sink : 0, up ? 3 : 4, dt);
    if (this.hop) this.vy = Math.max(this.vy, 1.2);
    const ox = this.pos.x, oz = this.pos.z;
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.pos.y += this.vy * dt;
    this.collide();
    const lim = this.era.T.HALF + D.LIM; this.pos.x = clamp(this.pos.x, -lim, lim); this.pos.z = clamp(this.pos.z, -lim, lim);
    this.flown += Math.hypot(this.pos.x - ox, this.pos.z - oz);
    // nose down as it speeds up, up as it slows and into a climb; a bank into turns
    this.pitch = damp(this.pitch, clamp(acc * 0.012 - this.vy * 0.018, -0.3, 0.3), 5, dt);
    this.roll = damp(this.roll, clamp(-this.turnRate * Math.max(sp, 6) * 0.018, -0.6, 0.6), 4, dt);
    a.boost = this.boostK; a.spin = 0.7 + clamp(sp / D.cruise, 0, 2) * 0.6 + (up > 0 ? 0.5 : 0); a.pitch = this.pitch; a.roll = this.roll;
    a.steer = clamp(this.turnRate * 0.45, -0.7, 0.7);
    a.canopy = damp(a.canopy, this.hop ? 1 - this.hop.t / this.hop.dur : 0, 8, dt);
    this.place(dt);
    this.effects(dt, sp);
    this.seat(dt, sp);
  }
  // walls and towers push it out; it stays above the floor and below the clouds
  collide() {
    const E = this.era, D = LARK, y0 = this.pos.y - D.half, y1 = this.pos.y + D.half;
    let px = 0, pz = 0;
    for (let it = 0; it < 2; it++) {
      for (const c of this.near(this.pos.x, this.pos.z, D.r)) {
        if (c.y1 < y0 + 0.35) continue;            // (under it: a roof, a kerb; the floor sees to those)
        const d = E.cols.push(c, this.pos.x, this.pos.z, D.r, y0, y1); if (d) { this.pos.x += d[0]; this.pos.z += d[1]; px += d[0]; pz += d[1]; }
      }
      const F = E.flora.collidersNear(this.pos.x, this.pos.z, this._f);
      for (let q = 0; q < F.length; q += 5) {
        if (F[q + 3] < y0) continue;
        const dx = this.pos.x - F[q], dz = this.pos.z - F[q + 1], d = Math.hypot(dx, dz), m = F[q + 2] + D.r;
        if (d < m && d > 1e-4) { const k = (m - d) / d; this.pos.x += dx * k; this.pos.z += dz * k; px += dx * k; pz += dz * k; }
      }
    }
    if (px || pz) this.bump(px, pz);
    const fl = this.floorAt(this.pos.x, this.pos.z, this.pos.y - D.half + 0.4);
    if (this.pos.y < fl + D.low) {
      const hit = -this.vy;
      this.pos.y = fl + D.low;
      if (this.vy < 0) { if (hit > 5) { const h = clamp(hit / 15, 0, 1); this.app.bus.emit('larkLand', { hard: h }); this.app.cam.shake(0.05 + h * 0.2); this.app.fx.ring('dust', this.pos.x, fl + 0.1, this.pos.z, 1.2, 16, 4); } this.vy = 0; }
    }
    if (this.pos.y > D.ceil) { this.pos.y = D.ceil; this.vy = Math.min(0, this.vy); }
    this.floorY = fl;
  }
  bump(px, pz) {
    const l = Math.hypot(px, pz); if (l < 1e-6) return;
    const nx = px / l, nz = pz / l, vn = this.vel.x * nx + this.vel.z * nz;
    if (vn >= -0.5) return;
    this.vel.x -= vn * nx * 1.25; this.vel.z -= vn * nz * 1.25;
    this.spd = Math.min(this.spd, Math.hypot(this.vel.x, this.vel.z));
    if (vn < -8 && this.t - this.bonkT > 0.35) {
      this.bonkT = this.t; const app = this.app, x = this.pos.x - nx * LARK.r, z = this.pos.z - nz * LARK.r, h = clamp(-vn / 40, 0, 1);
      app.fx.burst('spark', x, this.pos.y, z, 18, 7, { col: [3, 2.2, 1.2] }); app.cam.shake(0.2 + h * 0.35);
      app.bus.emit('larkBonk', { hard: h }); app.player.rig.kick(-0.3);
    }
  }
  // ---------- how it looks ----------
  place(dt) {
    const M = this.m, R = M.root;
    const bob = this.on ? Math.sin(this.t * 2.1) * 0.05 * (1 - clamp(Math.hypot(this.vel.x, this.vel.z) / 20, 0, 0.8)) : this.state === 'asleep' || this.state === 'waking' ? 0 : Math.sin(this.t * 1.7) * 0.07;
    R.position.set(this.pos.x, this.pos.y + bob, this.pos.z);
    R.rotation.set(this.pitch, this.yaw, this.roll);
    M.update(dt);
    // the light on the floor: brighter the closer it is
    const h = Math.max(0, this.pos.y - this.floorY);
    M.pool.position.set(this.pos.x, this.floorY + 0.05, this.pos.z); M.pool.scale.set(2.2 + h * 0.08, 1, 3.0 + h * 0.08); M.pool.rotation.y = this.yaw;
    M.mats.pool.opacity = clamp(0.5 - h * 0.025, 0, 0.5) * M.a.power;
    M.pool.visible = M.a.power > 0.05 && h < 22;
  }
  effects(dt, sp) {
    const app = this.app; this.efT -= dt; if (this.efT > 0) return; this.efT = 0.04;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), h = this.pos.y - this.floorY;
    // spray over water, dust over a street, when it flies low
    if (h < 4 && sp > 6) {
      const water = this.era.waterAt(this.pos.x, this.pos.z) > this.floorY - 0.3;
      app.fx.one(water ? 'splash' : 'dust', this.pos.x - fx * 1.6 + rand(-1, 1), this.floorY + 0.05, this.pos.z - fz * 1.6 + rand(-1, 1), -fx * 2, water ? 1.6 : 0.4, -fz * 2, water ? {} : { scale: 0.6 });
    }
    // the jet streams sparks of light when it boosts
    if (this.boostK > 0.3) { const x = this.pos.x - fx * 2.4, z = this.pos.z - fz * 2.4; app.fx.one('star', x, this.pos.y, z, -fx * 4 + rand(-0.5, 0.5), rand(-0.3, 0.3), -fz * 4 + rand(-0.5, 0.5), { col: [1.2, 2.8, 3.2], life: 0.4, scale: 0.7 }); }
  }
  // Sprig in the seat
  seat(dt, sp) {
    const app = this.app, P = app.player, R = this.m.root;
    R.updateMatrixWorld(true);
    _a.copy(SEAT).applyMatrix4(R.matrixWorld);
    if (this.hop) {
      const k = clamp(this.hop.t / this.hop.dur, 0, 1), e = k * k * (3 - 2 * k);
      P.pos.lerpVectors(this.hop.from, _a, e); P.pos.y += Math.sin(k * Math.PI) * 1.1;
    } else P.pos.copy(_a);
    P.yaw = this.yaw; P.vel.set(this.vel.x, this.vy, this.vel.z);
    P.ground = true; P.sprinting = false; P.turnRate = this.turnRate; P.airT = 0; P.mode = 'ground';
    P.tiltX = this.pitch; P.tiltZ = this.roll;
    P.carK = damp(P.carK || 0, 1, 3, dt);
    P.rideAnim = { drive: 1, steer: this.m.a.steer, boost: this.boostK, honk: this.honkCd > LARK.honkCd - 0.25 ? 1 : 0, hop: this.hop ? 1 : 0 };
    app.cam.extraFov = damp(app.cam.extraFov || 0, this.boostK * 9 + clamp(sp / 60, 0, 1) * 3, 4, dt);
    P.finish(dt, 0);
  }
  // where it is, for the map (when Sprig is not in it)
  mapMarks() {
    if (this.on || this.state === 'waking') return [];
    if (this.state === 'asleep') return this.app.prog.flags.larkKey ? [{ kind: 'car', x: this.pos.x, z: this.pos.z, r: 10, name: 'The Lark', sub: 'Asleep on its pad: wake it with Vesper\'s key' }] : [];
    return [{ kind: 'car', x: this.pos.x, z: this.pos.z, r: 10, name: 'The Lark', sub: 'Press C to call it' }];
  }
  // ---------- the engine's hum (a loop, its pitch and loudness following the car) ----------
  humTick(dt) {
    const A = this.app.audio, ctx = A && A.ctx; if (!ctx || ctx.state !== 'running') return;
    const P = this.app.player, here = this.app.era === this.era && this.state !== 'asleep' && this.state !== 'waking';
    const d = P.pos.distanceTo(this.pos), live = here && d < 60 && (this.app.state === 'play' || this.app.state === 'still');
    if (!this.hum) {
      if (!live || !A.bufs.larkHum) return;
      const src = ctx.createBufferSource(); src.buffer = A.bufs.larkHum[0]; src.loop = true;
      const g = ctx.createGain(); g.gain.value = 0; src.connect(g); g.connect(A.sfx); src.start();
      this.hum = { src, g };
    }
    const sp = Math.hypot(this.vel.x, this.vel.z), k = clamp(sp / LARK.boost, 0, 1), t = ctx.currentTime;
    const fade = this.on ? 1 : clamp(1 - d / 50, 0, 1);
    this.hum.g.gain.setTargetAtTime(live ? (this.on ? 0.14 + k * 0.18 + this.boostK * 0.08 : this.state === 'coming' ? 0.2 : 0.05) * fade : 0, t, 0.12);
    this.hum.src.playbackRate.setTargetAtTime(this.state === 'coming' ? 1.25 : 0.7 + k * 0.7 + this.boostK * 0.25 + Math.max(0, this.vy) * 0.01, t, 0.12);
  }
}
