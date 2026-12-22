// Sparrow, the hoverboard. Rook the mechanic built it round the gravity core AEGIS gave Sprig, so it only
// flies in Neon City (in the other ages H still whistles for Glimmerhorn).
// H: the board drops under Sprig's feet in a flash of cyan light (on the ground, in the air, even in deep
// water). W/A/S/D carve towards where the camera looks: it turns tight when slow and wide when fast, and a hard
// turn at speed slides out sideways in a drift (sparks fly off the tail). Shift boosts (it spends the gravity
// charge, the cyan bar). Hold Space to crouch and charge, let go to pop: a tap is a little hop (over a bench),
// a full charge a Gravity Leap of about nine metres (onto kiosks, the stadium's stands, the lowest roofs). Hold Space again while falling and the core floats Sprig down slowly.
// Left click spins the board right round, knocking machines away; riding fast rams them aside. It skims
// over water as easily as over the street, climbs kerbs and steps by itself, and bumps off walls. E steps off.
// Sparrow's ways: two little gold wings at its tail (they sweep back when it boosts), a ribbon of light from
// each wingtip, a soft beam of light under the core, and a hum that rises with its speed.
import { THREE, clamp, lerp, damp, wrapAngle, rand, TAU, worldMat, glowMat } from '../core/engine.js';
import { Trail } from './weapons.js';
import { Cinema } from '../game/cinema.js';

const V = THREE.Vector3, _a = new V(), _b = new V(), _c = new V(), _s = new V();

export const BOARD = {
  name: 'Sparrow', title: 'Hoverboard', color: '#8ff0ff',
  cruise: 17, boost: 31, slow: 6.5, accel: 5.5, boostAccel: 8.5, brake: 3.4, coast: 0.85,
  turnSlow: 3.9, turnFast: 1.85, turnBoost: 0.78,
  grip: 6.5, drift: 2.2,            // how fast the board's slide lines up with its nose (lower: more drift)
  hover: 0.42, step: 1.25, r: 0.62, // deck height over the floor, what it climbs by itself, how wide it bumps
  hop: 8.2, leap: 13.5, chargeT: 0.75, grav: 26, floatGrav: 0.3,
  meter: 100, boostCost: 22, floatCost: 24, leapCost: 20, regen: 30,
  spinCd: 1.0, spinDmg: 36, ram: 14
};
const CYAN = new THREE.Color('#7ff4ff');
// the deck: a long rounded board, 1.72 m by 0.56 m, its nose and tail kicked up a little
const L = 1.72, W = 0.56, KICK = 0.36;

function capsule(w, l) {
  const s = new THREE.Shape(), r = w / 2, h = l / 2 - r;
  s.moveTo(-r, -h); s.lineTo(-r, h); s.absarc(0, h, r, Math.PI, 0, true); s.lineTo(r, -h); s.absarc(0, -h, r, 0, -Math.PI, true);
  return s;
}
// a flat shape lying on the deck (the shape's y runs along the board, +z forwards), kicked up at both ends
function deckPiece(shape, depth, y, bevel = 0) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 14 });
  g.rotateX(Math.PI / 2);       // the shape's y to +z, its depth downwards
  g.translate(0, y, 0);
  kick(g);
  g.computeVertexNormals();
  return g;
}
function kick(g) {
  const p = g.attributes.position, z0 = L / 2 - KICK;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), a = Math.abs(z); if (a > z0) { const k = (a - z0) / KICK; p.setY(i, p.getY(i) + k * k * 0.15); } }
}

export class BoardModel {
  constructor() {
    const root = this.root = new THREE.Group();    // at the middle of the deck's top, facing +z
    root.rotation.order = 'YXZ';                   // (turned, then tipped nose up or down, then rolled: right whichever way it faces)
    const M = this.mats = {
      white: worldMat({ color: '#f3f1f8', wrap: 0.45, rim: 1.2 }),
      gold: worldMat({ color: '#e8c060', wrap: 0.4, rim: 1.3 }),
      grip: worldMat({ color: '#2b2f3d', wrap: 0.4, rim: 0.8 }),
      glow: glowMat('#7ff4ff', { k: 1.9 }),
      core: glowMat('#7ff4ff', { k: 2.6 }),
      beam: glowMat('#7ff4ff', { add: true, opacity: 0.35, double: true, depthWrite: false }),
      pool: glowMat('#7ff4ff', { add: true, opacity: 0.5, depthWrite: false })
    };
    const mesh = (g, m, parent = root) => { const o = new THREE.Mesh(g, m); o.castShadow = m !== M.glow && m !== M.core; parent.add(o); return o; };
    // the deck, a gold edge round the top and a dark grip pad inside it
    mesh(deckPiece(capsule(W, L), 0.05, -0.012, 0.012), M.white);
    const edge = capsule(W - 0.004, L - 0.004); edge.holes.push(capsule(W - 0.07, L - 0.07));
    mesh(deckPiece(edge, 0.008, 0.004), M.gold);
    mesh(deckPiece(capsule(W - 0.09, L - 0.3), 0.006, 0.002), M.grip);
    // glowing lines along both sides underneath, and a chevron on the nose
    for (const s of [-1, 1]) { const b = new THREE.BoxGeometry(0.022, 0.022, L * 0.62); b.translate(s * (W / 2 - 0.035), -0.07, -0.02); mesh(b, M.glow); }
    { const c = new THREE.Shape(); c.moveTo(-0.1, 0); c.lineTo(0, 0.09); c.lineTo(0.1, 0); c.lineTo(0.1, 0.035); c.lineTo(0, 0.125); c.lineTo(-0.1, 0.035);
      const g = new THREE.ShapeGeometry(c); g.rotateX(-Math.PI / 2); g.translate(0, 0.012, L / 2 - 0.42); kick(g); mesh(g, M.glow); }
    // the gravity core underneath: a gold ring and the glowing heart of AEGIS's old core
    { const t = new THREE.TorusGeometry(0.16, 0.032, 8, 26); t.rotateX(Math.PI / 2); t.translate(0, -0.075, 0); mesh(t, M.gold); }
    this.core = mesh(new THREE.SphereGeometry(0.12, 16, 12), M.core); this.core.position.set(0, -0.07, 0);
    // a soft beam of light from the core down to the floor (stretched to the floor each frame)
    { const c = new THREE.CylinderGeometry(0.13, 0.5, 1, 20, 1, true); c.translate(0, -0.5, 0); this.beam = mesh(c, M.beam); this.beam.position.y = -0.08; this.beam.renderOrder = 6; }
    // the two little wings at the tail (Sparrow!)
    this.wings = [];
    for (const s of [-1, 1]) {
      const w = new THREE.Shape(); w.moveTo(0, 0); w.quadraticCurveTo(0.16, 0.05, 0.3, 0.02); w.lineTo(0.25, -0.05); w.lineTo(0.2, -0.04); w.lineTo(0.15, -0.1); w.lineTo(0.1, -0.08); w.lineTo(0.04, -0.12); w.lineTo(0, -0.08);
      const g = new THREE.ExtrudeGeometry(w, { depth: 0.014, bevelEnabled: false }); g.translate(0, 0, -0.007); g.rotateX(-Math.PI / 2);
      if (s < 0) g.scale(-1, 1, 1);
      g.computeVertexNormals();
      const pivot = new THREE.Group(); pivot.position.set(s * (W / 2 - 0.05), -0.01, -L / 2 + 0.36); root.add(pivot);
      const m = new THREE.Mesh(g, M.gold); m.castShadow = true; pivot.add(m); m.material.side = THREE.DoubleSide;
      pivot.rotation.y = -s * 0.5;
      this.wings.push({ pivot, s });
    }
    // the glow on the floor under the board (not part of the board: it lies flat on the floor)
    const pg = new THREE.CircleGeometry(1, 28); pg.rotateX(-Math.PI / 2);
    this.pool = new THREE.Mesh(pg, M.pool); this.pool.renderOrder = 5; this.pool.frustumCulled = false;
    this.t = 0; this.a = { boost: 0, glow: 1, wing: 0, beamH: 0.4, beamK: 1 };
  }
  // the points the light ribbons stream from (the wingtips), in world space
  tips(i, out) { const w = this.wings[i]; return w.pivot.localToWorld(out.set(w.s * 0.28, 0, 0.0)); }
  update(dt) {
    const a = this.a; this.t += dt;
    const pulse = 1 + Math.sin(this.t * 6) * 0.08;
    this.core.scale.setScalar((1 + a.boost * 0.35) * pulse);
    this.mats.core.color.copy(CYAN).multiplyScalar(2.4 * a.glow * (1 + a.boost * 0.5));
    this.mats.glow.color.copy(CYAN).multiplyScalar(1.6 * a.glow + a.boost * 0.9);
    // wings: swept back when boosting, a little flap otherwise
    for (const w of this.wings) w.pivot.rotation.y = -w.s * (0.5 + a.boost * 0.55 - a.wing * 0.4 + Math.sin(this.t * 3 + w.s) * 0.04);
    this.beam.scale.set(1, Math.max(0.05, a.beamH), 1);
    this.mats.beam.opacity = clamp(a.beamK * (0.3 + a.boost * 0.2 + Math.sin(this.t * 17) * 0.03), 0, 0.7);
  }
}

export class BoardRiding {
  constructor(app, era) {
    this.app = app; this.era = era; this.D = BOARD;
    this.on = false; this.steed = null;
    this.pos = new V(); this.vel = new V(); this.yaw = 0; this.spd = 0; this.vy = 0; this.air = false; this.airT = 0;
    this.floorY = 0; this.floorVy = 0; this.turnRate = 0; this.roll = 0; this.pitch = 0; this.slip = 0; this.t = 0;
    this.meter = BOARD.meter; this.wait = 0; this.winded = 0; this.boosting = false; this.boostK = 0; this.floating = false;
    this.charge = -1; this.spinT = -1; this.spinCd = 0; this.spinA = 0; this.hop = null; this.squash = 0; this.drifting = false; this.ridden = 0;
    this.m = new BoardModel(); this.m.root.visible = false; this.m.pool.visible = false;
    era.scene.add(this.m.root); era.scene.add(this.m.pool);
    this.trails = [new Trail(era.scene, '#7ff4ff', 22), new Trail(era.scene, '#7ff4ff', 22)];
    this._c = []; this._f = []; this.fxT = 0;
    // the hum rises and falls with the board (it is played from here, not as a one-off sound)
    if (app.audio) (app.audio.ticks || (app.audio.ticks = [])).push(dt => this.humTick(dt));
  }
  // ---------- what the game asks every ride ----------
  get has() { return !!this.app.prog.flags.hoverboard; }
  get ready() { return this.has || !!this.app.prog.flags.glimbond; }
  get mount() { return null; }           // (nothing to walk up to: the board comes when called)
  get offH() { return true; }            // (H, which brings it, puts it away again too)
  get name() { return BOARD.name; }
  get icon() { return this.has ? 'board' : 'stag'; }
  get help() { return 'Shift boost · hold Space leap · LMB spin · E step off'; }
  get bar() { return this.meter / BOARD.meter; }
  get tired() { return this.winded > 0; }
  busy() { const B = this.app.combat.boss; return !!(B && B.awake && B.state !== 'free'); }
  canMount() { return false; }
  mountUp() { this.call(); }
  // ---------- H ----------
  call() {
    const app = this.app, P = app.player;
    if (!this.has) { app.hud.toast('Glimmerhorn can\'t hear you here. He is in the <b>Magic Forest</b>, eleven thousand years ago.', '#ffe6a0'); app.bus.emit('nope'); return; }
    if (this.on || app.state !== 'play') return;
    if (this.busy()) { app.hud.toast('<b>Sparrow</b> stays folded while a guardian is awake', BOARD.color); app.bus.emit('nope'); return; }
    if (P.mode === 'ko' || P.mode === 'glide' || P.mode === 'dash' || P.lock || app.combat.act || P.carried) { app.bus.emit('nope'); return; }
    this.board(P);
  }
  // the board drops under Sprig's feet and Sprig hops on
  board(P) {
    const app = this.app, E = this.era;
    this.on = true; P.ride = this; P.mounted = false; P.forceMode = 'board'; P.mode = 'ground';
    if (app.combat.act) app.combat.end();
    this.yaw = P.yaw; this.vel.set(P.vel.x, 0, P.vel.z); this.spd = Math.hypot(P.vel.x, P.vel.z);
    this.pos.copy(P.pos);
    const fl = this.floorAt(P.pos.x, P.pos.z, P.pos.y + 0.6);
    this.floorY = fl; this.floorVy = 0;
    this.air = P.pos.y > fl + 0.9; this.vy = this.air ? Math.min(P.vel.y, 2) : 0; this.airT = 0;
    if (!this.air) this.pos.y = fl + BOARD.hover;
    this.charge = -1; this.spinT = -1; this.squash = 0; this.floating = false; this.boosting = false;
    this.hop = { t: 0, dur: 0.3, from: P.pos.clone() };
    this.m.root.visible = true; this.m.pool.visible = true;
    this.m.root.position.copy(this.pos); this.m.root.rotation.set(0, this.yaw, 0); this.m.root.scale.setScalar(0.2);
    P.rig.kick(0.3);
    app.fx.burst('star', this.pos.x, this.pos.y + 0.1, this.pos.z, 26, 3.4, { col: [1.2, 2.8, 3.2] });
    app.fx.ring('star', this.pos.x, Math.max(fl, this.pos.y - 0.4), this.pos.z, 0.5, 18, 4, { vy: 0.4, col: [1, 2.6, 3] });
    app.bus.emit('boardOn');
    if (!app.prog.flags.boardTold) { app.prog.flags.boardTold = 1; app.hud.toast('<b>Shift</b> boost · hold <b>Space</b> and let go to leap · <b>Space</b> while falling floats · <b>LMB</b> spin · <b>E</b> step off', BOARD.color); }
  }
  // stepping off: Sprig hops forwards and Sparrow folds away in a flash
  dismount(quiet) {
    const app = this.app, P = app.player; if (!this.on) return;
    this.on = false; P.ride = null; P.mounted = false; P.forceMode = null; P.boardK = 0; P.rideAnim = null;
    this.hop = null; this.charge = -1; this.spinT = -1; this.floating = false; this.boosting = false;
    P.vel.set(this.vel.x * 0.45, quiet ? Math.min(0, this.vy) : 5.2, this.vel.z * 0.45);
    P.ground = false; P.mode = 'air'; P.jumps = 1; P.airT = 0; P.yaw = this.yaw;
    P.rig.root.rotation.x = 0; P.rig.root.rotation.z = 0; P.tiltX = 0; P.tiltZ = 0;
    this.m.root.visible = false; this.m.pool.visible = false;
    app.fx.burst('star', this.pos.x, this.pos.y, this.pos.z, 18, 2.6, { col: [1.2, 2.8, 3.2] });
    this.spd = 0; this.vel.set(0, 0, 0); this.vy = 0; this.air = false;
    if (app.cam) app.cam.extraFov = 0;
    if (!quiet) app.bus.emit('boardOff');
  }
  // knocked out on the board
  thrown() { if (this.on) { this.dismount(true); const P = this.app.player; P.vel.set(0, 0, 0); } }
  // ---------- every frame (from the main loop) ----------
  update(dt) {
    const app = this.app, P = app.player;
    this.spinCd = Math.max(0, this.spinCd - dt); this.winded = Math.max(0, this.winded - dt); this.wait = Math.max(0, this.wait - dt);
    if (this.wait <= 0) this.meter = Math.min(BOARD.meter, this.meter + BOARD.regen * dt * (this.air ? 0.4 : 1));
    if (this.on && (this.busy() || P.mode === 'ko' || !this.has)) this.dismount();
    if (!this.on) { this.trailTick(dt, false); this.boostK = 0; }
    if (this.wantBuild && app.state === 'play' && !app.director) { const r = this.wantBuild; this.wantBuild = null; this.buildFilm(r); }
  }
  // the highest thing to ride on under (x, z): the street, roofs and steps, or the water's skin
  floorAt(x, z, top) { return Math.max(this.app.player.groundHeight(x, z, top), this.era.waterAt(x, z) + 0.12); }
  // ---------- riding (from the hero's update) ----------
  drive(dt, ctl, wish, wl) {
    const app = this.app, P = app.player, I = app.input, D = BOARD, E = this.era;
    this.t += dt;
    let wantYaw = null, want = 0, boost = false;
    if (this.hop) { this.hop.t += dt; if (this.hop.t >= this.hop.dur) this.hop = null; }
    const sp = Math.hypot(this.vel.x, this.vel.z);
    if (ctl) {
      boost = I.held('ShiftLeft') && this.winded <= 0 && this.meter > 0 && (wl > 0.1 || sp > 4);
      if (wl > 0.1) { wantYaw = Math.atan2(wish.x, wish.z); want = (boost ? D.boost : I.held('AltLeft') ? D.slow : D.cruise) * Math.min(1, wl); }
      else if (boost) want = D.boost;
      // Space: crouch and charge on the floor, pop on letting go; while falling, the core floats Sprig down
      if (!this.air || this.airT < 0.12) {
        if (I.pressed('Space') && this.charge < 0) { this.charge = 0; app.bus.emit('boardCrouch'); }
        if (this.charge >= 0) { if (I.held('Space')) this.charge = Math.min(1, this.charge + dt / D.chargeT); else this.pop(); }
      } else this.charge = -1;
      const fl = this.air && I.held('Space') && this.vy < 1.5 && this.airT > 0.18 && this.meter > 0 && this.winded <= 0;
      if (fl && !this.floating) app.bus.emit('boardFloat');
      this.floating = fl;
      if (I.mhit[0] && this.spinCd <= 0 && this.spinT < 0) this.spin();
    } else { this.charge = -1; this.floating = false; }
    // the gravity charge
    if (boost) {
      if (!this.boosting) { app.bus.emit('boardBoost'); app.fx.ring('star', this.pos.x, this.pos.y + 0.1, this.pos.z, 0.6, 22, 7, { col: [1.2, 2.8, 3.2] }); app.cam.shake(0.08); }
      this.meter = Math.max(0, this.meter - D.boostCost * (app.player.rideK || 1) * dt); this.wait = 0.8;
      if (this.meter <= 0) { this.winded = 1.4; app.bus.emit('boardWinded'); }
    }
    if (this.floating) { this.meter = Math.max(0, this.meter - D.floatCost * dt); this.wait = 0.8; if (this.meter <= 0) this.winded = 1.4; }
    this.boosting = boost; this.boostK = damp(this.boostK, boost ? 1 : 0, boost ? 6 : 3, dt);
    // turning: tight when slow, wide when fast (and wider still when boosting)
    const turn = lerp(D.turnSlow, D.turnFast, clamp(sp / D.cruise, 0, 1)) * (boost ? D.turnBoost : 1) * (this.air ? 0.6 : 1);
    let tr = 0;
    if (wantYaw !== null) {
      const diff = wrapAngle(wantYaw - this.yaw), st = clamp(diff, -turn * dt, turn * dt);
      this.yaw = wrapAngle(this.yaw + st); tr = st / Math.max(dt, 1e-4);
      const ad = Math.abs(diff); want *= ad > 2.1 ? 0.35 : lerp(1, 0.75, ad / 2.1);
    }
    this.turnRate = damp(this.turnRate, tr, 10, dt);
    // speed along the nose, and the slide: the board's way lines up with its nose (slowly in a drift)
    if (!this.air) this.spd = damp(this.spd, want, want > this.spd ? (boost ? D.boostAccel : D.accel) : (wl > 0.1 ? D.brake : D.coast), dt);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const drift = !this.air && sp > 12 && Math.abs(this.turnRate) > 1.05;
    const grip = this.air ? 0.7 : drift ? D.drift : D.grip;
    this.vel.x = damp(this.vel.x, fx * this.spd, grip, dt); this.vel.z = damp(this.vel.z, fz * this.spd, grip, dt);
    this.slip = sp > 2 ? wrapAngle(Math.atan2(this.vel.x, this.vel.z) - this.yaw) : 0;
    const sliding = !this.air && Math.abs(this.slip) > 0.26 && sp > 10;
    if (sliding && !this.drifting) app.bus.emit('boardSkid');
    this.drifting = sliding;
    // forwards, bumping off walls (anything taller than a step)
    const ox = this.pos.x, oz = this.pos.z, base = this.pos.y - D.hover;
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    const top = (this.air ? this.pos.y - D.hover + 0.35 : base + D.step);
    // a cliff of land (not a wall): stop at its foot
    if (E.groundAt(this.pos.x, this.pos.z) > top + 0.01) { this.pos.x = ox; this.pos.z = oz; this.bump(-this.vel.x, -this.vel.z, true); }
    this.pushOut(top);
    const LIM = E.T.HALF + 120; this.pos.x = clamp(this.pos.x, -LIM, LIM); this.pos.z = clamp(this.pos.z, -LIM, LIM);
    this.ridden += Math.hypot(this.pos.x - ox, this.pos.z - oz);
    // up and down: hovering over the floor, flying off edges and ramps, landing
    const fl = this.floorAt(this.pos.x, this.pos.z, top);
    if (this.air) {
      this.vy -= D.grav * dt * (this.floating && this.vy < 0 ? D.floatGrav : this.vy < 0 ? 1.12 : 1);
      if (this.floating) this.vy = Math.max(this.vy, -3.2);
      this.pos.y += this.vy * dt; this.airT += dt;
      if (this.pos.y <= fl + D.hover && this.vy <= 0) this.land(fl);
    } else {
      if (fl < this.floorY - 0.85) { this.air = true; this.airT = 0; this.vy = Math.max(0, this.floorVy) * 0.85; }
      else {
        const bob = Math.sin(this.t * 2.3) * 0.035 * (1 - clamp(sp / 12, 0, 0.7));
        const y = fl + D.hover + bob; this.pos.y = damp(this.pos.y, y, y > this.pos.y ? 20 : 12, dt);
        this.floorVy = damp(this.floorVy, (fl - this.floorY) / Math.max(dt, 1e-4), 10, dt);
      }
    }
    this.floorY = fl;
    // lean into carves, tip with the slope and the flight
    const hf = this.floorAt(this.pos.x + fx * 0.9, this.pos.z + fz * 0.9, top), hb = this.floorAt(this.pos.x - fx * 0.9, this.pos.z - fz * 0.9, top);
    const wantPitch = this.air ? clamp(-this.vy * 0.022, -0.35, 0.35) : clamp(-Math.atan2(hf - hb, 1.8), -0.45, 0.45);
    this.pitch = damp(this.pitch, wantPitch, 8, dt);
    this.roll = damp(this.roll, clamp(-this.turnRate * sp * 0.022 - this.slip * 0.4, -0.55, 0.55), 6, dt);
    // the spin and ramming
    if (this.spinT >= 0) this.updateSpin(dt);
    if (sp > D.ram && !this.air) this.rams(sp);
    this.squash = Math.max(0, this.squash - dt * 4);
    this.place(dt, sp);
    this.effects(dt, sp);
    this.seat(dt, sp);
  }
  pop() {
    const app = this.app, D = BOARD, c = clamp(this.charge, 0, 1); this.charge = -1;
    let k = c > 0.22 ? c : 0;
    if (k > 0) { const cost = D.leapCost * k; if (this.meter < cost) k *= this.meter / cost; this.meter = Math.max(0, this.meter - cost); this.wait = 0.8; }
    this.vy = D.hop + D.leap * k; this.air = true; this.airT = 0;
    app.fx.ring('star', this.pos.x, this.floorY + 0.1, this.pos.z, 0.6, 12 + Math.round(k * 16), 3 + k * 5, { vy: 0.5, col: [1.2, 2.8, 3.2] });
    if (this.era.waterAt(this.pos.x, this.pos.z) > this.floorY - 0.3) app.fx.burst('splash', this.pos.x, this.floorY, this.pos.z, 10 + Math.round(k * 14), 3 + k * 3, { up: 1 });
    app.bus.emit(k > 0 ? 'boardLeap' : 'boardHop', { power: k }); if (k > 0.5) app.cam.shake(0.12);
    app.player.rig.kick(0.25 + k * 0.2);
    if (k > 0.5) app.prog.flags.boardLeapt = 1;
  }
  land(fl) {
    const app = this.app, hard = clamp(-this.vy / 16, 0, 1), water = this.era.waterAt(this.pos.x, this.pos.z) > fl - 0.3;
    this.pos.y = fl + BOARD.hover; this.air = false; this.floorVy = 0;
    if (this.airT > 0.25) {
      if (water) { app.fx.ring('splash', this.pos.x, fl, this.pos.z, 1.1, 14 + Math.round(hard * 14), 3 + hard * 4, { vy: 1.4 }); app.fx.burst('splash', this.pos.x, fl, this.pos.z, 8 + Math.round(hard * 10), 3, { up: 1.2 }); }
      else { app.fx.ring('star', this.pos.x, fl + 0.06, this.pos.z, 0.8, 12 + Math.round(hard * 10), 3 + hard * 4, { vy: 0.3, col: [1, 2.6, 3] }); app.fx.burst('spark', this.pos.x, fl + 0.1, this.pos.z, 4 + Math.round(hard * 8), 4, { col: [1.4, 2.8, 3.2] }); }
      app.cam.shake(0.06 + hard * 0.25); app.bus.emit('boardLand', { hard, water });
      app.player.rig.kick(-0.18 - hard * 0.35); this.squash = 0.4 + hard * 0.6;
    }
    this.vy = 0; this.airT = 0;
  }
  // bump out of walls, trunks and posts (anything above 'top'); a hard knock bounces the board back
  pushOut(top) {
    const E = this.era, D = BOARD, y0 = top, y1 = this.pos.y + 1.6;
    let px = 0, pz = 0;
    for (let it = 0; it < 2; it++) {
      for (const c of E.cols.near(this.pos.x, this.pos.z, this._c)) { const d = E.cols.push(c, this.pos.x, this.pos.z, D.r, y0, y1); if (d) { this.pos.x += d[0]; this.pos.z += d[1]; px += d[0]; pz += d[1]; } }
      const F = E.flora.collidersNear(this.pos.x, this.pos.z, this._f);
      for (let q = 0; q < F.length; q += 5) {
        if (F[q + 3] < y0) continue;
        const dx = this.pos.x - F[q], dz = this.pos.z - F[q + 1], d = Math.hypot(dx, dz), m = F[q + 2] + D.r;
        if (d < m && d > 1e-4) { const k = (m - d) / d; this.pos.x += dx * k; this.pos.z += dz * k; px += dx * k; pz += dz * k; }
      }
    }
    if (px || pz) this.bump(px, pz);
  }
  // the board ran into something: lose the speed going into it (and bounce, if it was fast)
  bump(px, pz, cliff) {
    const l = Math.hypot(px, pz); if (l < 1e-6) return;
    const nx = px / l, nz = pz / l, vn = this.vel.x * nx + this.vel.z * nz;
    if (vn >= -0.5) return;
    const hard = vn < -9, b = hard ? 1.35 : 1;
    this.vel.x -= vn * nx * b; this.vel.z -= vn * nz * b;
    this.spd = Math.min(this.spd, Math.hypot(this.vel.x, this.vel.z));
    if (hard && this.t - (this.bonkT || -9) > 0.3) {
      this.bonkT = this.t;
      const app = this.app, x = this.pos.x - nx * BOARD.r, z = this.pos.z - nz * BOARD.r;
      app.fx.burst('spark', x, this.pos.y + 0.3, z, 14, 6, { col: [3, 2.4, 1.2] });
      app.cam.shake(0.18 + clamp(-vn / 30, 0, 0.3)); app.bus.emit('boardBonk', { hard: clamp(-vn / 30, 0, 1), cliff: !!cliff });
      app.player.rig.kick(-0.3);
    }
  }
  // ---------- the moves ----------
  spin() {
    this.spinT = 0; this.spinCd = BOARD.spinCd; this.spinHit = new Set();
    if (!this.air) { this.vy = 4.2; this.air = true; this.airT = 0; }
    this.app.bus.emit('boardSpin');
  }
  updateSpin(dt) {
    const app = this.app, t = (this.spinT += dt), dur = 0.42;
    this.spinA = (t < dur ? (t / dur) * (2 - t / dur) : 1) * TAU;     // fast, then easing out
    if (t > 0.06 && t < 0.34) {
      for (const e of app.combat.enemies) {
        if (!e.alive || e.state === 'dying' || this.spinHit.has(e)) continue;
        const dx = e.pos.x - this.pos.x, dz = e.pos.z - this.pos.z, d = Math.hypot(dx, dz);
        if (d > 2.6 + (e.r || 0.6) || Math.abs(e.pos.y - this.pos.y) > 2.6) continue;
        this.spinHit.add(e);
        this.hitFoe(e, BOARD.spinDmg, dx / (d || 1), dz / (d || 1), { knock: 13, launch: 6.5, stagger: 1, big: true });
      }
      this.fxT -= dt;
      if (this.fxT <= 0) { this.fxT = 0.02; const a = this.yaw + this.spinA; for (const s of [-1, 1]) { const x = this.pos.x + Math.sin(a) * s * 0.9, z = this.pos.z + Math.cos(a) * s * 0.9; app.fx.one('star', x, this.pos.y + 0.05, z, Math.cos(a) * s * 3, 0.6, -Math.sin(a) * s * 3, { col: [1.2, 2.8, 3.2], life: 0.4 }); } }
    }
    if (t >= dur) { this.spinT = -1; this.spinA = 0; if (this.spinHit.size) app.cam.shake(0.25); }
  }
  rams(sp) {
    const app = this.app, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), cx = this.pos.x + fx * 0.9, cz = this.pos.z + fz * 0.9;
    for (const e of app.combat.enemies) {
      if (!e.alive || e.state === 'dying' || (e._rammed && app.t - e._rammed < 0.8)) continue;
      const dx = e.pos.x - cx, dz = e.pos.z - cz, d = Math.hypot(dx, dz);
      if (d > 1.2 + (e.r || 0.6) || Math.abs(e.pos.y - this.pos.y) > 2.4) continue;
      e._rammed = app.t;
      const side = Math.sign(dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw)) || 1, kx = fx * 0.7 + Math.cos(this.yaw) * side * 0.7, kz = fz * 0.7 - Math.sin(this.yaw) * side * 0.7;
      this.hitFoe(e, Math.round(10 + sp * 1.1), kx, kz, { knock: 13, launch: 7.5, stagger: 1 });
      this.spd *= 0.86; app.bus.emit('boardRam');
    }
  }
  hitFoe(e, dmg, dx, dz, o) {
    const app = this.app, C = app.combat, dir = _c.set(dx, 0, dz).normalize();
    dmg = Math.max(1, Math.round(dmg * rand(0.92, 1.08)));
    if (!e.hit(dmg, dir, { knock: o.knock, launch: o.launch, stagger: o.stagger })) return;
    const top = e.top || 2, hx = e.pos.x, hy = e.pos.y + top * 0.5, hz = e.pos.z;
    C.hitstop = Math.max(C.hitstop, 0.05); app.cam.shake(0.12);
    app.fx.burst('spark', hx, hy, hz, 12, 6, { col: [1.4, 2.8, 3.2] }); app.fx.burst('star', hx, hy, hz, 6, 3, { col: [1.2, 2.8, 3.2] });
    if (C.num) C.num(_b.set(hx, hy + 0.5, hz), String(dmg), o.big ? 'big' : '');
    app.player.combatT = Math.max(app.player.combatT, 4);
    app.bus.emit('hit', { dmg, big: !!o.big, kind: e.kind, steed: true });
  }
  // ---------- how it looks ----------
  place(dt, sp) {
    const M = this.m, R = M.root, a = M.a;
    R.position.set(this.pos.x, this.pos.y - this.squash * 0.06, this.pos.z);
    R.rotation.set(this.pitch, this.yaw + this.spinA, this.roll);
    const grow = this.hop ? clamp(this.hop.t / this.hop.dur, 0, 1) : 1, gk = grow < 1 ? 1 - Math.pow(1 - grow, 3) : 1;
    R.scale.set(gk, gk * (1 - this.squash * 0.25), gk);
    const h = Math.max(0.05, this.pos.y - this.floorY - 0.08);
    a.boost = this.boostK; a.glow = 1 + (this.charge > 0 ? this.charge * 0.8 : 0) + (this.floating ? 0.5 : 0);
    a.wing = this.air ? clamp(this.vy * 0.06, -0.3, 0.6) : this.charge > 0 ? -this.charge * 0.3 : 0;
    a.beamH = h; a.beamK = clamp(1.6 - h / 2.2, 0, 1) * (this.floating ? 1.6 : 1);
    M.update(dt);
    // the glow on the floor: brighter close to it, wider and fainter higher up
    const P = M.pool, pr = 0.85 + h * 0.25 + this.boostK * 0.3;
    P.position.set(this.pos.x, this.floorY + 0.04, this.pos.z); P.scale.setScalar(pr);
    M.mats.pool.opacity = clamp(0.55 - h * 0.09, 0, 0.55) * (0.9 + Math.sin(this.t * 13) * 0.1);
    this.trailTick(dt, sp > 6 || this.air);
  }
  trailTick(dt, on) {
    const M = this.m;
    for (let i = 0; i < 2; i++) {
      const T = this.trails[i]; T.on = on && this.on;
      if (T.on) { M.root.updateMatrixWorld(true); M.tips(i, _a); _s.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).multiplyScalar(0.05); _b.copy(_a).sub(_s); _c.copy(_a).add(_s); T.push(_b, _c, dt, 0.3 + this.boostK * 0.3); }
      else T.push(_a, _a, dt);
    }
  }
  effects(dt, sp) {
    const app = this.app, E = this.era, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    this.efT = (this.efT || 0) - dt;
    if (this.efT > 0) return;
    this.efT = 0.035;
    const tx = this.pos.x - fx * 0.85, tz = this.pos.z - fz * 0.85;
    // a wake over water
    if (!this.air && sp > 3 && E.waterAt(this.pos.x, this.pos.z) > this.floorY - 0.3) {
      const w = this.floorY - 0.1, rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
      for (const s of [-1, 1]) app.fx.one('splash', tx + rx * s * 0.3, w, tz + rz * s * 0.3, rx * s * (1 + sp * 0.06) - fx * 0.5, 1.2 + sp * 0.07, rz * s * (1 + sp * 0.06) - fz * 0.5);
      if (sp > 14) app.fx.one('mist', tx, w + 0.2, tz, -fx, 0.3, -fz, { scale: 0.35 });
    }
    // sparks off the tail in a drift
    if (this.drifting) { const s = Math.sign(this.slip) || 1, rx = Math.cos(this.yaw) * s, rz = -Math.sin(this.yaw) * s; app.fx.one('spark', tx + rx * 0.3, this.floorY + 0.08, tz + rz * 0.3, rx * 3 - fx * 2, 1.5, rz * 3 - fz * 2, { col: [3, 2.2, 1] }); }
    // little stars streaming off the wings when boosting
    if (this.boostK > 0.3) for (let i = 0; i < 2; i++) { this.m.tips(i, _a); app.fx.one('star', _a.x, _a.y, _a.z, -fx * 2 + rand(-0.4, 0.4), rand(-0.2, 0.4), -fz * 2 + rand(-0.4, 0.4), { col: [1.2, 2.8, 3.2], life: 0.35, scale: 0.6 }); }
    // the core floating Sprig down
    if (this.floating) app.fx.one('star', this.pos.x + rand(-0.3, 0.3), this.pos.y - 0.2, this.pos.z + rand(-0.3, 0.3), 0, -2.5, 0, { col: [1, 2.6, 3], life: 0.5 });
  }
  // Sprig stands on the deck
  seat(dt, sp) {
    const app = this.app, P = app.player;
    if (this.hop) {
      const k = clamp(this.hop.t / this.hop.dur, 0, 1), e = k * k * (3 - 2 * k);
      P.pos.lerpVectors(this.hop.from, this.pos, e); P.pos.y += Math.sin(k * Math.PI) * 0.7;
    } else P.pos.set(this.pos.x, this.pos.y - this.squash * 0.06, this.pos.z);
    P.yaw = this.yaw + this.spinA;
    P.vel.set(this.vel.x, this.air ? this.vy : 0, this.vel.z);
    P.ground = !this.air; P.sprinting = sp > 15; P.turnRate = this.turnRate; P.airT = 0; P.mode = 'ground';
    P.tiltX = this.pitch * 0.85; P.tiltZ = this.roll * 0.55;
    P.boardK = clamp(sp / BOARD.boost, 0, 1);
    P.rideAnim = { board: 1, crouch: this.charge > 0 ? this.charge : this.squash * 0.6, boost: this.boostK, air: this.air ? 1 : 0, carve: clamp(this.roll * 1.4, -0.6, 0.6), spin: this.spinT >= 0 ? 1 : 0, float: this.floating ? 1 : 0, twist: 0.5 };
    app.cam.extraFov = damp(app.cam.extraFov || 0, this.boostK * 7, 5, dt);
    P.finish(dt, 0);
  }
  // ---------- Rook builds Sparrow (city_talk.js asks, when the talk about the gravity core ends) ----------
  build(rook) { this.wantBuild = rook; }
  buildFilm(rook) {
    const app = this.app, P = app.player, R = rook.pos, E = this.era;
    let ux = P.pos.x - R.x, uz = P.pos.z - R.z; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
    const sx = -uz, sz = ux, up = (v, y) => v.clone().setY(v.y + y);
    const bench = new V(R.x + ux * 0.95, R.y + 1.05, R.z + uz * 0.95), lie = Math.atan2(sx, sz);
    const side = new V(P.pos.x + sx * 1.1, 0, P.pos.z + sz * 1.1); side.y = this.floorAt(side.x, side.z, P.pos.y + 0.6) + BOARD.hover;
    const fb = new BoardModel(); fb.root.position.copy(bench); fb.root.rotation.set(0, lie, 0); fb.a.glow = 0.08; fb.a.beamK = 0;
    E.scene.add(fb.root);
    const hover = new V(), clang = [0.3, 0.75, 1.2, 1.65];
    let jolt = 0, spin = lie;
    const at = (k, a, r, y) => new V(bench.x + (ux * Math.cos(a) + sx * Math.sin(a)) * r, bench.y + y, bench.z + (uz * Math.cos(a) + sz * Math.sin(a)) * r);
    new Cinema(app, {
      skipAfter: 1.0,
      shots: [
        // Rook's bench: the hammer comes down, sparks fly
        { dur: 2.3, from: [up(P.pos, 1.65).addScaledVector(new V(ux, 0, uz), 1.4).addScaledVector(new V(sx, 0, sz), 1.1), bench], to: [up(P.pos, 1.45).addScaledVector(new V(ux, 0, uz), 0.5).addScaledVector(new V(sx, 0, sz), 0.95), bench] },
        // the core wakes and the board lifts off the bench
        { dur: 2.2, cam: (k) => [at(k, lerp(-0.9, 0.7, k), 2.4, 0.5 + k * 0.5), fb.root.position.clone()] },
        // and floats down beside Sprig
        { dur: 2.0, cam: (k) => [new V(P.pos.x + sx * 3.4 + ux * 1.4, P.pos.y + 1.4 - k * 0.2, P.pos.z + sz * 3.4 + uz * 1.4), new V(P.pos.x + sx * 0.6, P.pos.y + 0.7, P.pos.z + sz * 0.6)] }
      ],
      events: [
        { at: 0.15, fn: () => app.bus.emit('boardBuild') },
        ...clang.map(t => ({ at: t, fn: (C) => { jolt = 1; app.fx.burst('spark', bench.x, bench.y + 0.1, bench.z, 16, 5, { col: [3, 2.4, 1.2] }); C.shake = 0.25; } })),
        { at: 2.3, fn: (C) => { app.fx.ring('star', bench.x, bench.y, bench.z, 0.4, 26, 5, { col: [1.2, 2.8, 3.2] }); app.fx.burst('star', bench.x, bench.y + 0.1, bench.z, 30, 4, { col: [1.2, 2.8, 3.2] }); C.shake = 0.4; app.bus.emit('boardOn'); } },
        { at: 6.2, fn: () => { app.fx.burst('star', side.x, side.y, side.z, 24, 3, { col: [1.2, 2.8, 3.2] }); } }
      ],
      update: (dt, t) => {
        jolt = Math.max(0, jolt - dt * 6);
        if (t < 2.3) { fb.root.position.copy(bench); fb.root.position.y += jolt * 0.04; fb.a.glow = 0.08 + (t > 1.7 ? (t - 1.7) * 0.6 : 0); }
        else if (t < 4.5) {
          const k = (t - 2.3) / 2.2, e = 1 - Math.pow(1 - k, 3);
          hover.copy(bench); hover.y += e * 1.25 + Math.sin(t * 3) * 0.04; fb.root.position.copy(hover);
          spin += dt * lerp(5, 1.2, k); fb.root.rotation.set(Math.sin(t * 2) * 0.12, spin, Math.cos(t * 2.3) * 0.1);
          fb.a.glow = Math.min(1, fb.a.glow + dt * 3); fb.a.wing = Math.sin(t * 9) * 0.5 * (1 - k); fb.a.beamK = 0;
        } else {
          const k = clamp((t - 4.5) / 1.6, 0, 1), e = k * k * (3 - 2 * k);
          hover.copy(bench); hover.y += 1.25;
          fb.root.position.lerpVectors(hover, side, e); fb.root.position.y += Math.sin(e * Math.PI) * 0.8;
          spin = spin + wrapAngle(P.yaw - spin) * (1 - Math.exp(-4 * dt)); fb.root.rotation.set(0, spin, Math.sin(e * Math.PI) * 0.3);
          fb.a.wing = 0; fb.a.beamH = Math.max(0.05, fb.root.position.y - side.y + BOARD.hover - 0.08); fb.a.beamK = e;
        }
        fb.update(dt);
      },
      onEnd: () => this.built(rook, fb)
    }).start();
  }
  built(rook, fb) {
    const app = this.app, S = app.prog;
    if (fb) fb.root.removeFromParent();
    S.flags.hoverboard = 1; S.items.gravcore = Math.max(0, (S.items.gravcore || 0) - 1);
    const q = app.quests; if (q && q.on && q.on('board', 'core')) q.advance('board', 'core');
    app.hud.questBanner('NEW RIDE', 'Sparrow', 'Press H to ride · E to step off');
    app.bus.emit('newRide', { id: 'sparrow' });
    if (app.save) app.save();
    if (rook) app.dialogue.open(rook, 'rook_core3');
  }
  // ---------- the hum ----------
  humTick(dt) {
    const A = this.app.audio, ctx = A && A.ctx; if (!ctx || ctx.state !== 'running') return;
    const live = this.on && this.app.era === this.era && this.app.state === 'play';
    if (!this.hum) {
      if (!live || !A.bufs.boardHum) return;
      const src = ctx.createBufferSource(); src.buffer = A.bufs.boardHum[0]; src.loop = true;
      const g = ctx.createGain(); g.gain.value = 0; src.connect(g); g.connect(A.sfx); src.start();
      this.hum = { src, g };
    }
    const sp = Math.hypot(this.vel.x, this.vel.z), k = clamp(sp / BOARD.boost, 0, 1), t = ctx.currentTime;
    this.hum.g.gain.setTargetAtTime(live ? 0.12 + k * 0.2 + this.boostK * 0.1 + (this.floating ? 0.06 : 0) : 0, t, live ? 0.08 : 0.15);
    this.hum.src.playbackRate.setTargetAtTime(0.75 + k * 0.75 + this.boostK * 0.2 + (this.air ? 0.08 : 0) + (this.charge > 0 ? this.charge * 0.25 : 0), t, 0.1);
  }
}
