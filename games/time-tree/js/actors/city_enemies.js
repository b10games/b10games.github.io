// The Gloom in Year 12,000 got into the machines. Glitched robots of Neon City:
//   Glitch Drone   a security drone gone wrong. It hangs back, locks a pink beam on Sprig's feet, then sweeps
//                  it across the street: jump over the beam.
//   Scrap Hound    a robot dog put together from the scrap of Amber Yards. It crouches, marks the spot and
//                  pounces; it lands with a shock and its claws stick in the ground for a moment.
//   Holo-Wisp      a hologram advert that came loose. It flickers (blows pass through it), blinks in next to
//                  Sprig and bursts into a cloud of hard pixels. Right after a burst it is solid and slow.
//   Sentinel       a heavy guard with a riot shield: hits from the front glance off it. It raises both fists
//                  and slams the ground (jump the shock), then stands venting steam: get behind it.
// Each kind plugs into the Enemy class (enemies.js) through the same hooks as the creatures of the Sky Isles.
import { THREE, worldMat, glowMat, tint, merge, clamp, damp, TAU } from '../core/engine.js';

const V = THREE.Vector3, _v = new V(), _a = new V(), _b = new V(), UP = new V(0, 1, 0);

function lens(parent, x, y, z, r, col, k = 2.8) {
  const e = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), glowMat(col, { k }));
  e.position.set(x, y, z); parent.add(e); return e;
}
// a thin beam between two points (a unit cylinder stood on its end, turned and stretched)
function beam(col, r = 0.05, k = 3) {
  const g = new THREE.CylinderGeometry(r, r, 1, 6, 1, true); g.translate(0, 0.5, 0);
  const m = new THREE.Mesh(g, glowMat(col, { k, add: true, double: true })); m.frustumCulled = false; m.visible = false; return m;
}
function aimBeam(m, a, b) {
  _v.subVectors(b, a); const L = _v.length(); if (L < 1e-3) { m.visible = false; return; }
  m.position.copy(a); m.quaternion.setFromUnitVectors(UP, _v.multiplyScalar(1 / L)); m.scale.set(1, L, 1); m.visible = true;
}
// a ring on the ground that warns where something will land
function warnRing(scene, r0, r1, col) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40), glowMat(col, { k: 2.2, add: true, opacity: 0, double: true }));
  ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring); return ring;
}
// robots die in a shower of sparks and a puff of smoke (as well as the Gloom leaving them)
function sparksOut(e, big = 1) {
  if (e.boom) return; e.boom = true;
  const g = e.g, p = e.pos;
  g.fx.burst('spark', p.x, p.y + 0.6 * big, p.z, Math.round(22 * big), 6 * big, { up: 1, col: [3, 2.4, 1.4] });
  g.fx.burst('dust', p.x, p.y + 0.5 * big, p.z, Math.round(8 * big), 2 * big, { up: 0.6 });
  g.bus.emit('robotDown', e);
}
const metal = (em, ei = 0.35) => worldMat({ vc: true, wrap: 0.45, rim: 1.4, emissive: em, ei });

// ---------- Glitch Drone ----------
function buildDrone(e) {
  const body = new THREE.Group(), spin = new THREE.Group(), parts = [];
  body.add(spin); e.spin = spin;
  const shell = new THREE.SphereGeometry(0.42, 20, 14); shell.scale(1, 0.72, 1); parts.push(tint(shell, '#dfe2ea'));
  const cap = new THREE.SphereGeometry(0.3, 16, 8, 0, TAU, 0, Math.PI / 2); cap.translate(0, 0.16, 0); parts.push(tint(cap, '#8a90a8'));
  const band = new THREE.TorusGeometry(0.43, 0.05, 6, 28); band.rotateX(Math.PI / 2); parts.push(tint(band, '#3a3c4a'));
  const under = new THREE.CylinderGeometry(0.16, 0.26, 0.16, 12); under.translate(0, -0.33, 0); parts.push(tint(under, '#4a4c5a'));
  for (let i = 0; i < 4; i++) { const arm = new THREE.BoxGeometry(0.46, 0.05, 0.08); arm.translate(0.6, 0.1, 0); arm.rotateY(i / 4 * TAU + TAU / 8); parts.push(tint(arm, '#5a5c6a')); }
  const bm = metal('#3a0a5a', 0.4), m = new THREE.Mesh(merge(parts), bm); m.castShadow = true; body.add(m);
  // the rotors: blurred discs that spin
  const rm = glowMat('#dff4ff', { k: 0.5, add: true, opacity: 0.32, double: true });
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * TAU + TAU / 8, r = new THREE.Mesh(new THREE.CircleGeometry(0.24, 18), rm);
    r.rotation.x = -Math.PI / 2; r.position.set(Math.cos(a) * 0.82, 0.15, -Math.sin(a) * 0.82); body.add(r);
  }
  // one lens, looking forward; a blinking light on top
  e.eyes = [lens(body, 0, 0.02, 0.4, 0.11, '#ff4ad8')];
  e.blink = lens(body, 0, 0.47, 0, 0.04, '#ff3a5a', 3);
  e.beam = beam('#ff4ad8', 0.035, 2.6); e.g.scene.add(e.beam);
  e.sweep = beam('#ff6ae0', 0.09, 4); e.g.scene.add(e.sweep);
  e.bodyMat = bm; e.top = 0.9;
  return body;
}
const drone = {
  name: 'Glitch Drone', hp: 40, dmg: 14, speed: 4.6, r: 0.6, sight: 26, reach: 12, poise: 12, xp: 12, amber: [4, 9], fly: 3.2,
  ranged: 5, circle: 0.8, em: '#3a0a5a', robot: true, drops: [['circuit', 0.45]],
  build: buildDrone,
  keep: () => 8,
  canAttack: (e, d) => d < 13,
  windup: 0.9,
  startWindup(e) { e.mark = e.mark || new V(); e.g.bus.emit('lockOn', e); },
  onWindup(e) {
    const P = e.g.player.pos;
    // the beam follows Sprig's feet, then holds still for a moment before the sweep
    if (e.st < 0.62) e.mark.set(P.x, e.g.era.groundAt(P.x, P.z) + 0.05, P.z);
    aimBeam(e.beam, _a.set(e.pos.x, e.pos.y, e.pos.z), e.mark);
    e.beam.material.opacity = 0.4 + Math.sin(e.st * 40) * 0.25;
  },
  start(e) {
    const m = e.mark, dx = m.x - e.pos.x, dz = m.z - e.pos.z, L = Math.hypot(dx, dz) || 1;
    e.n = new V(-dz / L, 0, dx / L); e.from = new V(); e.at = new V().copy(m).addScaledVector(e.n, -7); e.from.copy(e.at);
    e.beam.visible = false; e.g.bus.emit('laser', e);
  },
  attack(e, dt) {
    const g = e.g, P = g.player, m = e.mark, k = Math.min(1, e.st / 0.55);
    e.from.copy(e.at); e.at.copy(m).addScaledVector(e.n, -7 + 14 * k); e.at.y = g.era.groundAt(e.at.x, e.at.z) + 0.05;
    aimBeam(e.sweep, _a.set(e.pos.x, e.pos.y, e.pos.z), e.at);
    if (Math.random() < dt * 40) g.fx.one('spark', e.at.x, e.at.y + 0.1, e.at.z, (Math.random() - 0.5) * 3, 2.5, (Math.random() - 0.5) * 3, { col: [3, 1.2, 2.6] });
    // did the beam cross Sprig's feet (on the ground) since the last frame?
    if (!e.did) {
      const ax = e.from.x, az = e.from.z, bx = e.at.x - ax, bz = e.at.z - az, t = clamp(((P.pos.x - ax) * bx + (P.pos.z - az) * bz) / Math.max(1e-6, bx * bx + bz * bz), 0, 1);
      const d = Math.hypot(P.pos.x - ax - bx * t, P.pos.z - az - bz * t);
      if (d < 0.85 && P.pos.y - g.era.groundAt(P.pos.x, P.pos.z) < 0.75) { e.did = true; P.hurt(e.K.dmg, e.pos, 7); }
    }
    if (k >= 1) { e.state = 'recover'; e.st = 0; e.sweep.visible = false; }
  },
  recover: 0.8,
  anim(e, dt) {
    e.spin.rotation.y += dt * 2;
    e.blink.visible = (e.t % 1.2) < 0.15 || e.state === 'windup';
    if (e.state !== 'windup') e.beam.visible = false;
    if (e.state !== 'attack') e.sweep.visible = false;
    if (e.state === 'dying') sparksOut(e, 0.8);
    // leans into its flight, rocks a little when it stops
    const sp = Math.hypot(e.vel.x, e.vel.z);
    return [1, clamp(sp * 0.06, 0, 0.3) + Math.sin(e.t * 2.3 + e.bob) * 0.04, Math.sin(e.t * 3 + e.bob) * 0.06];
  },
  cleanup(e) { e.beam.removeFromParent(); e.sweep.removeFromParent(); }
};

// ---------- Scrap Hound ----------
function buildHound(e) {
  // a guard dog built from scrap: a rounded chassis of rusty orange plates on a dark frame, a long snout
  // with a glowing visor, piston legs with knees, an antenna for a tail
  const body = new THREE.Group(), parts = [];
  const torso = new THREE.CapsuleGeometry(0.3, 0.62, 6, 14); torso.rotateX(Math.PI / 2); torso.scale(1.05, 0.9, 1); torso.translate(0, 0.8, -0.02); parts.push(tint(torso, '#c8873e'));
  // dark bands round the chassis and a spine of plates
  for (const z of [-0.36, 0, 0.34]) { const b = new THREE.TorusGeometry(0.3, 0.045, 6, 18); b.scale(1.08, 0.94, 1); b.translate(0, 0.8, z); parts.push(tint(b, '#3c3c46')); }
  for (let k = 0; k < 4; k++) { const sp = new THREE.BoxGeometry(0.12, 0.08, 0.2); sp.rotateX(0.25); sp.translate(0, 1.08 - k * 0.01, 0.3 - k * 0.24); parts.push(tint(sp, '#4a4a56')); }
  const rust = new THREE.BoxGeometry(0.24, 0.05, 0.3); rust.rotateZ(0.5); rust.translate(0.22, 0.98, -0.2); parts.push(tint(rust, '#8e4a26'));
  // the neck and the head: a cranium with a long snout, the jaw a separate dark piece
  const neck = new THREE.CylinderGeometry(0.11, 0.14, 0.34, 8); neck.rotateX(0.9); neck.translate(0, 0.98, 0.5); parts.push(tint(neck, '#4a4a56'));
  const skull = new THREE.SphereGeometry(0.24, 14, 10); skull.scale(1, 0.85, 1.05); skull.translate(0, 1.13, 0.72); parts.push(tint(skull, '#d4954a'));
  const snout = new THREE.CapsuleGeometry(0.13, 0.26, 4, 10); snout.rotateX(Math.PI / 2); snout.scale(1.15, 0.85, 1); snout.translate(0, 1.07, 0.98); parts.push(tint(snout, '#c8873e'));
  const nose = new THREE.SphereGeometry(0.06, 8, 6); nose.translate(0, 1.1, 1.17); parts.push(tint(nose, '#24242c'));
  for (const sd of [-1, 1]) { const ear = new THREE.ConeGeometry(0.07, 0.24, 4); ear.rotateZ(sd * -0.35); ear.rotateX(-0.2); ear.translate(sd * 0.15, 1.38, 0.66); parts.push(tint(ear, '#3c3c46')); }
  // an antenna for a tail, with a light on the end
  const tail = new THREE.CylinderGeometry(0.022, 0.034, 0.62, 5); tail.rotateX(-0.75); tail.translate(0, 1.1, -0.72); parts.push(tint(tail, '#3c3c46'));
  const bm = metal('#3a0a5a', 0.35), m = new THREE.Mesh(merge(parts), bm); m.castShadow = true; body.add(m);
  const jawM = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.34), worldMat({ color: '#2e2e36', rim: 1.2 })); jawM.position.set(0, 0.97, 0.98); body.add(jawM); e.jaw = jawM;
  // a visor across the eyes
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.05), glowMat('#ff4ad8', { k: 2.8 })); visor.position.set(0, 1.19, 0.92); visor.rotation.x = -0.25; body.add(visor);
  e.eyes = [visor];
  e.tailLight = lens(body, 0, 1.33, -0.95, 0.05, '#ff3a5a', 3);
  // piston legs: a thigh and a shin with a knee joint, a pad for a foot
  const lm = worldMat({ color: '#4a4a56', rim: 1.1 }), jm = worldMat({ color: '#b07a3e', rim: 1 });
  e.legs = [[-0.22, 0.36, 1], [0.22, 0.36, 1], [-0.22, -0.4, -1], [0.22, -0.4, -1]].map(([x, z, fr]) => {
    const l = new THREE.Group(); l.position.set(x, 0.7, z);
    const hip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), jm); l.add(hip);
    const u = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.36, 6), lm); u.position.set(0, -0.17, fr * -0.06); u.rotation.x = fr * 0.35; u.castShadow = true; l.add(u);
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), jm); knee.position.set(0, -0.34, fr * -0.12); l.add(knee);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.36, 6), lm); sh.position.set(0, -0.51, fr * -0.06); sh.rotation.x = fr * -0.35; sh.castShadow = true; l.add(sh);
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.2), lm); f.position.set(0, -0.68, 0.03); l.add(f);
    body.add(l); return l;
  });
  e.ring = warnRing(e.g.scene, 1.6, 2.2, '#ff7ad8');
  e.bodyMat = bm; e.top = 1.5;
  return body;
}
const hound = {
  name: 'Scrap Hound', hp: 58, dmg: 16, speed: 6.6, r: 0.7, sight: 24, reach: 9, poise: 18, xp: 14, amber: [5, 10],
  em: '#3a0a5a', robot: true, drops: [['scrap', 0.45]],
  build: buildHound,
  keep: () => 6,
  canAttack: (e, d) => d < 10 && d > 3,
  windup: 0.6,
  startWindup(e) { e.mark = e.mark || new V(); e.g.bus.emit('growl', e); },
  onWindup(e) {
    const P = e.g.player.pos;
    if (e.st < 0.42) e.mark.set(P.x + e.g.player.vel.x * 0.25, 0, P.z + e.g.player.vel.z * 0.25);
    e.mark.y = e.g.era.groundAt(e.mark.x, e.mark.z);
    const r = e.ring; r.visible = true; r.position.set(e.mark.x, e.mark.y + 0.08, e.mark.z); r.material.opacity = 0.3 + e.st;
  },
  start(e) {
    const T = 0.6, m = e.mark;
    e.vel.set((m.x - e.pos.x) / T, 28 * T / 2 + (m.y - e.pos.y) / T, (m.z - e.pos.z) / T);
    e.atkFace = Math.atan2(m.x - e.pos.x, m.z - e.pos.z); e.g.bus.emit('pounce', e);
  },
  attack(e, dt) {
    const g = e.g;
    if (e.st > 0.15 && e.onGround && !e.did) {
      e.did = true; e.vel.set(0, 0, 0); e.ring.visible = false;
      g.cam.shake(0.22); g.fx.ring('dust', e.pos.x, e.pos.y + 0.2, e.pos.z, 1, 18, 7, { vy: 0.8 });
      g.fx.burst('spark', e.pos.x, e.pos.y + 0.3, e.pos.z, 10, 4, { up: 0.6, col: [3, 2.2, 1.2] });
      g.combat.shock(e.pos, 2.3, e.K.dmg, e); g.bus.emit('thud', e);
      // the claws stick in the ground: a moment to strike
      e.state = 'stunned'; e.st = 0; e.dizzy = 0.9;
    }
    if (e.st > 1.4) { e.state = 'recover'; e.st = 0; e.ring.visible = false; }
  },
  recover: 0.5,
  anim(e, dt) {
    const st = e.state, sp = Math.hypot(e.vel.x, e.vel.z), run = clamp(sp / 4, 0, 1.4), ph = e.t * (8 + run * 5);
    const air = st === 'attack' && !e.onGround;
    e.legs.forEach((l, i) => { l.rotation.x = air ? (i < 2 ? -0.9 : 0.9) : Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.7 * run; });
    if (st !== 'windup' && st !== 'attack') e.ring.visible = false;
    e.tailLight.visible = (e.t % 0.8) < 0.4;
    // the jaw: snapping while it growls before a pounce, wide open in the air, chattering when stunned
    e.jaw.rotation.x = st === 'windup' ? 0.25 + Math.abs(Math.sin(e.st * 26)) * 0.3 : air ? 0.6 : st === 'stunned' ? Math.abs(Math.sin(e.t * 30)) * 0.2 : 0.05;
    e.jaw.position.y = 0.97 - e.jaw.rotation.x * 0.08;
    if (st === 'stunned' && Math.random() < dt * 10) e.g.fx.one('spark', e.pos.x + (Math.random() - 0.5) * 0.6, e.pos.y + 0.4, e.pos.z + 0.6, 0, 1.5, 0, { col: [3, 2.2, 1.2] });
    if (st === 'dying') sparksOut(e, 1);
    // crouches before it springs, stretches out in the air
    return [st === 'windup' ? 0.82 : air ? 1.08 : 1, st === 'windup' ? 0.12 : air ? -0.2 : st === 'stunned' ? 0.25 : 0, Math.abs(Math.sin(ph)) * 0.05 * run];
  },
  cleanup(e) { e.ring.removeFromParent(); }
};

// ---------- Holo-Wisp ----------
function buildHolo(e) {
  const body = new THREE.Group(), inner = new THREE.Group();
  body.add(inner); e.inner = inner;
  // a floating advert: a rounded screen with a grinning face on it, and a little projector cone underneath
  const bm = worldMat({ color: '#8ae8ff', transparent: true, opacity: 0.5, emissive: '#2a6aff', ei: 0.9, double: true });
  const screen = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 0.12), bm); screen.position.y = 0.4; inner.add(screen);
  const face = glowMat('#ff7ae6', { k: 2.4 }), eyesL = [];
  for (const s of [-1, 1]) { const ey = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.02), face); ey.position.set(s * 0.22, 0.5, 0.08); inner.add(ey); eyesL.push(ey); }
  const grin = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 4, 16, Math.PI), face); grin.rotation.z = Math.PI; grin.position.set(0, 0.32, 0.08); inner.add(grin);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.9, 16, 1, true), glowMat('#7ad8ff', { k: 0.8, add: true, opacity: 0.25, double: true })); cone.position.y = -0.4; inner.add(cone);
  e.eyes = eyesL;
  // the pixel cube that grows before it bursts
  e.cube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), glowMat('#ff7ae6', { k: 1.6, add: true, opacity: 0.35, double: true })); e.cube.visible = false; body.add(e.cube);
  e.bodyMat = bm; e.top = 1.2;
  return body;
}
const holo = {
  name: 'Holo-Wisp', hp: 36, dmg: 18, speed: 3.8, r: 0.6, sight: 22, reach: 3, poise: 10, xp: 15, amber: [6, 11], fly: 1.4,
  circle: 1.1, em: '#2a6aff', robot: true, drops: [['holoshard', 0.5]],
  build: buildHolo,
  keep: () => 7,
  canAttack: (e, d) => d < 12,
  windup: 0.85,
  // it blinks in right next to Sprig
  startWindup(e) {
    const g = e.g, P = g.player.pos, era = g.era;
    g.fx.burst('magic', e.pos.x, e.pos.y + 0.4, e.pos.z, 12, 2, { up: 0.4, col: [1.2, 2.6, 3.4] });
    for (let k = 0; k < 10; k++) {
      const a = Math.random() * TAU, x = P.x + Math.cos(a) * 2.2, z = P.z + Math.sin(a) * 2.2, gy = era.groundAt(x, z);
      if (era.solidAt && era.solidAt(x, gy + 1, z)) continue;
      if (era.waterAt(x, z) > gy + 0.2) continue;
      e.pos.set(x, gy + e.fly, z); e.vel.set(0, 0, 0); break;
    }
    g.fx.burst('magic', e.pos.x, e.pos.y + 0.4, e.pos.z, 14, 2.4, { up: 0.4, col: [3.4, 1.2, 3] });
    g.bus.emit('blink', e);
  },
  onWindup(e) { e.cube.visible = true; const k = e.st / 0.85; e.cube.scale.setScalar(0.3 + k * 2.2); e.cube.rotation.set(e.st * 3, e.st * 4, 0); e.cube.material.opacity = 0.15 + k * 0.35; },
  start(e) {
    const g = e.g;
    e.cube.visible = false;
    g.fx.burst('magic', e.pos.x, e.pos.y + 0.4, e.pos.z, 30, 6, { up: 0.5, col: [3.4, 1.2, 3] });
    g.fx.ring('star', e.pos.x, e.g.era.groundAt(e.pos.x, e.pos.z) + 0.2, e.pos.z, 0.6, 18, 7, { vy: 0.3 });
    g.cam.shake(0.18); g.bus.emit('pixelBurst', e);
    const P = g.player.pos; if (Math.hypot(P.x - e.pos.x, P.z - e.pos.z) < 2.9 && Math.abs(P.y - e.pos.y) < 2.6) g.player.hurt(e.K.dmg, e.pos, 9);
    e.solid = 1.4;
  },
  attack(e) { if (e.st > 0.2) { e.state = 'recover'; e.st = 0; } },
  recover: 1.3,
  // a flicker: blows pass through it, except while it is solid after a burst (or dizzy)
  armor(e, dmg) {
    if (e.solid > 0 || e.state === 'stunned' || e.state === 'stagger') return dmg;
    e.g.fx.burst('magic', e.pos.x, e.pos.y + 0.4, e.pos.z, 6, 2, { up: 0.3, col: [1.2, 2.6, 3.4] }); e.g.bus.emit('glitch', e);
    return dmg * 0.35;
  },
  anim(e, dt) {
    if (e.solid > 0) e.solid -= dt;
    const solid = e.solid > 0;
    // flicker: jumps sideways and blinks out for a frame now and then; solid, it holds still and dims
    e.inner.visible = solid || Math.random() > 0.06;
    e.inner.position.x = solid ? 0 : (Math.random() < 0.08 ? (Math.random() - 0.5) * 0.3 : 0);
    e.bodyMat.opacity = solid ? 0.85 : 0.45 + Math.random() * 0.1;
    if (e.state !== 'windup') e.cube.visible = false;
    if (e.state === 'dying') { if (!e.boom) { e.boom = true; e.g.fx.burst('magic', e.pos.x, e.pos.y + 0.4, e.pos.z, 26, 5, { up: 0.6, col: [1.2, 2.6, 3.4] }); e.g.bus.emit('robotDown', e); } }
    return [1, 0, Math.sin(e.t * 2 + e.bob) * 0.1];
  }
};

// ---------- Sentinel ----------
function buildSentinel(e) {
  const body = new THREE.Group(), parts = [];
  const hips = new THREE.BoxGeometry(1.1, 0.4, 0.7); hips.translate(0, 1.2, 0); parts.push(tint(hips, '#4a4e5e'));
  const torso = new THREE.BoxGeometry(1.5, 1.2, 1.0); torso.translate(0, 2.0, 0); parts.push(tint(torso, '#e2e4ec'));
  const chest = new THREE.BoxGeometry(1.0, 0.5, 0.1); chest.translate(0, 2.1, 0.52); parts.push(tint(chest, '#3a3c4a'));
  const head = new THREE.SphereGeometry(0.42, 16, 10, 0, TAU, 0, Math.PI / 2); head.scale(1, 0.9, 1); head.translate(0, 2.6, 0); parts.push(tint(head, '#c8ccd8'));
  for (const s of [-1, 1]) { const pad = new THREE.BoxGeometry(0.5, 0.36, 0.8); pad.translate(s * 0.98, 2.45, 0); parts.push(tint(pad, '#5a5e70')); }
  // vents on the back (they glow when it is spent)
  const bm = metal('#3a0a5a', 0.3), m = new THREE.Mesh(merge(parts), bm); m.castShadow = true; body.add(m);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.05), glowMat('#ff4ad8', { k: 2.8 })); visor.position.set(0, 2.78, 0.38); body.add(visor);
  e.eyes = [visor];
  e.vents = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.05), glowMat('#ff9a4a', { k: 2 })); e.vents.position.set(0, 2.1, -0.52); body.add(e.vents);
  const am = worldMat({ color: '#6a6e80', rim: 1.2 }), lm = worldMat({ color: '#3a3c4a', rim: 1 });
  // arms (the left one carries the shield), legs
  e.arms = [-1, 1].map(s => {
    const a = new THREE.Group(); a.position.set(s * 0.98, 2.35, 0);
    const up = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.9, 0.4), am); up.position.y = -0.45; up.castShadow = true; a.add(up);
    const fist = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.52), am); fist.position.y = -1.05; fist.castShadow = true; a.add(fist);
    body.add(a); return a;
  });
  const shield = new THREE.Group(); shield.position.set(-0.05, -0.8, 0.42); e.arms[0].add(shield);
  const sg = new THREE.BoxGeometry(1.1, 1.5, 0.08); tint(sg, '#8a94b0');
  shield.add(Object.assign(new THREE.Mesh(sg, worldMat({ vc: true, rim: 1.6 })), { castShadow: true }));
  const edge = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.06, 0.1), glowMat('#5ef0ff', { k: 2.2 })); edge.position.y = 0.76; shield.add(edge);
  e.legs = [-1, 1].map(s => {
    const l = new THREE.Group(); l.position.set(s * 0.36, 1.1, 0);
    const u = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.1, 0.5), lm); u.position.y = -0.55; u.castShadow = true; l.add(u);
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.75), lm); f.position.set(0, -1.05, 0.1); l.add(f);
    body.add(l); return l;
  });
  e.bodyMat = bm; e.top = 3.1;
  return body;
}
const sentinel = {
  name: 'Sentinel', hp: 170, dmg: 22, speed: 2.4, r: 1.2, sight: 22, reach: 3.2, poise: 60, xp: 40, amber: [14, 24],
  em: '#3a0a5a', robot: true, drops: [['circuit', 0.6], ['scrap', 0.6], ['gravcoreshard', 0.4]],
  build: buildSentinel,
  keep: () => 2.6,
  canAttack: (e, d) => d < 4.6,
  windup: 1.1,
  startWindup(e) { e.g.bus.emit('servo', e); },
  onWindup(e, dt) { if (Math.random() < dt * 20) e.g.fx.one('spark', e.pos.x + (Math.random() - 0.5) * 2, e.pos.y + 3.2, e.pos.z + (Math.random() - 0.5), 0, 1, 0, { col: [3, 1.4, 2.6] }); },
  start(e) {
    const g = e.g, p = e.pos;
    g.cam.shake(0.45); g.fx.ring('dust', p.x, p.y + 0.2, p.z, 1.5, 26, 9, { vy: 1 }); g.fx.ring('spark', p.x, p.y + 0.3, p.z, 1.2, 20, 8, { vy: 1.5, col: [3, 1.4, 2.6] });
    g.combat.shock(p, 6.5, e.K.dmg, e); g.bus.emit('slam', e);
  },
  attack(e) { if (e.st > 0.4) { e.state = 'recover'; e.st = 0; } },
  // spent after a slam: it stands still, its back vents glowing
  recover: 1.7,
  // the shield takes blows from the front (unless it is spent or dizzy)
  armor(e, dmg) {
    if (e.state === 'recover' || e.state === 'stunned' || e.state === 'stagger') return dmg;
    const P = e.g.player.pos, a = Math.atan2(P.x - e.pos.x, P.z - e.pos.z);
    let da = a - e.yaw; da = Math.atan2(Math.sin(da), Math.cos(da));
    if (Math.abs(da) > 1.25) return dmg * 1.25;   // (from behind: a soft spot)
    e.g.fx.burst('spark', e.pos.x + Math.sin(e.yaw) * 1.1, e.pos.y + 1.8, e.pos.z + Math.cos(e.yaw) * 1.1, 10, 4, { up: 0.6, col: [1.8, 3, 3.4] }); e.g.bus.emit('clang', e);
    return dmg * 0.25;
  },
  anim(e, dt) {
    const st = e.state, sp = Math.hypot(e.vel.x, e.vel.z), ph = e.t * 5, walk = clamp(sp / 2, 0, 1);
    e.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + i * Math.PI) * 0.45 * walk; });
    const up = st === 'windup' ? clamp(e.st / 0.5, 0, 1) : 0, down = st === 'attack' ? 1 : 0;
    e.arms.forEach((a, i) => { a.rotation.x = -up * 2.6 + down * 0.4 + (st === 'chase' ? Math.sin(ph + i * Math.PI) * 0.2 * walk : 0); a.rotation.z = (i ? -1 : 1) * (0.1 + up * 0.25); });
    const spent = st === 'recover';
    e.vents.material.color.setRGB(spent ? 3 : 0.6, spent ? 1.6 : 0.3, spent ? 0.6 : 0.2);
    if (spent && Math.random() < dt * 14) e.g.fx.one('mist', e.pos.x - Math.sin(e.yaw) * 0.7, e.pos.y + 2.3, e.pos.z - Math.cos(e.yaw) * 0.7, -Math.sin(e.yaw) * 0.8, 1.6, -Math.cos(e.yaw) * 0.8, { life: 0.9, scale: 0.5 });
    if (st === 'dying') sparksOut(e, 2);
    return [st === 'attack' ? 0.9 : 1, st === 'windup' ? -0.12 * up : st === 'attack' ? 0.18 : 0, 0];
  }
};

export const CITY_ENEMIES = { drone, hound, holo, sentinel };
