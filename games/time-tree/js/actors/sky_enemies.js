// Creatures of the Gloom in the first days. The darkness reached back through time and got into the
// creatures of the open sky too:
//   Stormling      a little thundercloud with a temper. It hangs back, marks the ground under Sprig with a
//                  ring of light and calls down a bolt a moment later: keep moving.
//   Gale Harrier   a hawk of the high winds. It circles overhead, screeches, then dives. Sidestep the dive
//                  and it crashes into the grass, dizzy: that is the moment to strike.
//   Shardling      an armadillo with a back of crystal from the Hollows. It curls up and rolls at Sprig;
//                  while rolling it shrugs off most of a blow. After a roll it is dizzy and soft.
// Each kind plugs into the Enemy class (enemies.js) through hooks: build, keep, canAttack, windup,
// onWindup, start, attack, recover, armor, anim, cleanup. Everything else (noticing Sprig, taking turns,
// being hit, knockback, falling off an island) is shared with the forest's creatures.
import { THREE, worldMat, glowMat, blobGeo, tubeGeo, tint, merge, clamp, lerp, damp, TAU } from '../core/engine.js';

const V = THREE.Vector3, _v = new V();

function eyes(parent, y, z, sep, r, col, k = 2.6) {
  const m = glowMat(col, { k }), out = [];
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), m); e.scale.set(1, 0.6, 0.5); e.position.set(s * sep, y, z); e.rotation.z = s * -0.35; parent.add(e); out.push(e); }
  return out;
}
// a jagged line of light from a to b (a bolt, a crackle)
function zigzag(a, b, n, jag, R = Math.random) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, j = i === 0 || i === n ? 0 : jag;
    pts.push([lerp(a.x, b.x, t) + (R() - 0.5) * j, lerp(a.y, b.y, t) + (R() - 0.5) * j * 0.4, lerp(a.z, b.z, t) + (R() - 0.5) * j, 0.07 * (1 - t * 0.5)]);
  }
  return tubeGeo(pts, 4);
}

// ---------- Stormling ----------
function buildStormling(e) {
  const body = new THREE.Group(), parts = [];
  // a cloud of five soft puffs, lighter on top, bruised violet underneath
  const puffs = [[0, 0.1, 0, 0.62], [-0.52, -0.02, 0.05, 0.44], [0.52, 0.0, -0.04, 0.46], [0.18, 0.42, -0.1, 0.42], [-0.22, 0.36, 0.12, 0.38]];
  puffs.forEach(([x, y, z, r], i) => { const g = blobGeo(r, 11 + i * 7, 2, 0.16, 0.9, 1.4); g.translate(x, y, z); parts.push(g); });
  const g = merge(parts), p = g.attributes.position, c = new Float32Array(p.count * 3), A = new THREE.Color('#8a86b8'), B = new THREE.Color('#2c2446'), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { t.copy(B).lerp(A, clamp((p.getY(i) + 0.4) / 1.1, 0, 1)); c[i * 3] = t.r; c[i * 3 + 1] = t.g; c[i * 3 + 2] = t.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const bm = worldMat({ vc: true, wrap: 0.6, rim: 2.2, emissive: '#2a1a5a', ei: 0.45 });
  const m = new THREE.Mesh(g, bm); m.castShadow = true; body.add(m);
  // electric eyes and a crooked grin
  e.eyes = eyes(body, 0.14, 0.56, 0.2, 0.09, '#fff27a', 2.8);
  const grin = []; for (let k = 0; k <= 8; k++) { const u = k / 8 - 0.5; grin.push([u * 0.32, -0.08 + (k % 2 ? 0.03 : -0.03) + u * u * 0.2, 0.58 - u * u * 0.2, 0.02]); }
  body.add(new THREE.Mesh(tubeGeo(grin, 4), glowMat('#ffe75a', { k: 1.8 })));
  // crackles of lightning around it, flickering
  e.crackles = [];
  const cm = glowMat('#cfe8ff', { k: 3.2 });
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * TAU, R = (() => { let s = k * 9.1 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const z = new THREE.Mesh(zigzag(new V(Math.cos(a) * 0.45, -0.2, Math.sin(a) * 0.45), new V(Math.cos(a) * 0.75, -0.75, Math.sin(a) * 0.75), 4, 0.25, R), cm);
    z.visible = false; body.add(z); e.crackles.push(z);
  }
  // a little curtain of rain under it
  const rain = []; for (let k = 0; k < 10; k++) { const r = new THREE.CylinderGeometry(0.008, 0.008, 0.5, 3); r.translate((k % 5 - 2) * 0.17, -0.55 - (k % 3) * 0.12, (Math.floor(k / 5) - 0.5) * 0.3); rain.push(r); }
  e.rain = new THREE.Mesh(merge(rain), glowMat('#a8c8ff', { k: 0.9, opacity: 0.55 })); body.add(e.rain);
  e.bodyMat = bm; e.top = 1.2;
  // the warning ring on the ground and the bolt (in the world, not on the cloud)
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.2, 40), glowMat('#fff27a', { k: 2.2, add: true, opacity: 0.0, double: true }));
  ring.rotation.x = -Math.PI / 2; ring.visible = false; e.ring = ring;
  const inner = new THREE.Mesh(new THREE.CircleGeometry(2.2, 40), glowMat('#ffe36a', { k: 1.2, add: true, opacity: 0.0, double: true }));
  inner.position.z = -0.01; ring.add(inner); e.ringIn = inner;
  e.g.scene.add(ring);
  return body;
}
const stormling = {
  name: 'Stormling', hp: 46, dmg: 15, speed: 3.4, r: 0.6, sight: 24, reach: 13, poise: 16, xp: 11, amber: [4, 8], fly: 2.8,
  ranged: 6, em: '#2a1a5a', drops: [['stormwool', 0.4]],
  build: buildStormling,
  keep: () => 9,
  canAttack: (e, d) => d < 15,
  windup: 1.05,
  onWindup(e, dt) {
    const P = e.g.player.pos;
    // the ring follows Sprig at first, then stays put: that is the moment to get out
    if (e.st < 0.55) e.mark.set(P.x, e.g.era.groundAt(P.x, P.z), P.z);
    const r = e.ring; r.visible = true; r.position.set(e.mark.x, e.mark.y + 0.08, e.mark.z);
    const k = e.st / 1.05; r.material.opacity = 0.25 + k * 0.65; r.scale.setScalar(1.25 - k * 0.25); e.ringIn.material.opacity = k * 0.25;
    if (Math.random() < dt * 18) e.g.fx.one('spark', e.pos.x + (Math.random() - 0.5), e.pos.y + Math.random() * 0.4, e.pos.z + (Math.random() - 0.5), 0, -1, 0, { col: [2.2, 2.6, 3.4] });
  },
  startWindup(e) { e.mark = e.mark || new V(); const P = e.g.player.pos; e.mark.set(P.x, e.g.era.groundAt(P.x, P.z), P.z); e.g.bus.emit('crackle', e); },
  start(e) {
    const g = e.g, P = g.player.pos, m = e.mark;
    // the bolt: from the cloud down to the mark, a bright flash and a ring of sparks
    const bolt = new THREE.Mesh(zigzag(new V(e.pos.x, e.pos.y - 0.3, e.pos.z), new V(m.x, m.y, m.z), 9, 0.9), glowMat('#eaf4ff', { k: 4 }));
    g.scene.add(bolt); e.bolt = bolt; e.boltT = 0.22;
    g.fx.burst('spark', m.x, m.y + 0.3, m.z, 26, 6, { up: 1.2, col: [2.6, 3, 3.6] }); g.fx.ring('star', m.x, m.y + 0.15, m.z, 0.6, 18, 6, { vy: 0.3 });
    g.fx.burst('dust', m.x, m.y + 0.2, m.z, 8, 2.2, { up: 0.4 });
    g.cam.shake(0.18); g.bus.emit('bolt', { x: m.x, z: m.z });
    const d = Math.hypot(P.x - m.x, P.z - m.z);
    if (d < 2.3 && P.y - m.y < 2.6) g.player.hurt(e.K.dmg, m, 8);
    e.ring.visible = false;
  },
  attack(e, dt) { if (e.st > 0.3) { e.state = 'recover'; e.st = 0; } },
  recover: 1.0,
  anim(e, dt) {
    const k = e.state === 'windup' ? 1 : 0.15;
    for (const c of e.crackles) c.visible = Math.random() < k * 0.5;
    e.rain.position.y = -((e.t * 1.6) % 0.25);
    if (e.boltT > 0) { e.boltT -= dt; if (e.boltT <= 0) { e.bolt.removeFromParent(); e.bolt.geometry.dispose(); e.bolt = null; } }
    if (e.state !== 'windup') e.ring.visible = false;
    // puffs up before striking
    return e.state === 'windup' ? [1 + Math.sin(e.st * 30) * 0.04 + e.st * 0.12, 0, 0] : [1, Math.sin(e.t * 1.3) * 0.08, 0];
  },
  cleanup(e) { e.ring.removeFromParent(); if (e.bolt) e.bolt.removeFromParent(); }
};

// ---------- Gale Harrier ----------
function wingGeo(s) {
  // a long feathered wing: a fan of feathers along the arm, the tips touched with violet
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const u = i / 6, L = 0.55 + Math.sin(u * Math.PI) * 0.35 + u * 0.25, w = 0.16;
    const f = new THREE.BoxGeometry(w, 0.03, L); f.translate(0, 0, -L / 2);
    f.rotateY(s * (0.3 + u * 0.75)); f.translate(s * (0.15 + u * 0.95), 0, 0.05 - u * 0.08);
    tint(f, i > 4 ? '#7a3ac8' : '#3a3470'); parts.push(f);
  }
  const arm = new THREE.BoxGeometry(1.1, 0.07, 0.3); arm.translate(s * 0.55, 0, 0.02); parts.push(tint(arm, '#4a4488'));
  return merge(parts);
}
function buildHarrier(e) {
  const body = new THREE.Group(), parts = [];
  const torso = blobGeo(0.42, 31, 2, 0.12, 1, 1.3); torso.scale(0.85, 0.8, 1.45); torso.translate(0, 0, 0); parts.push(tint(torso, '#34306a'));
  const belly = blobGeo(0.3, 32, 1, 0.1, 1, 1.2); belly.scale(0.8, 0.7, 1.2); belly.translate(0, -0.12, 0.08); parts.push(tint(belly, '#cfc4e8'));
  const head = blobGeo(0.27, 33, 1, 0.1, 1, 1.2); head.translate(0, 0.16, 0.6); parts.push(tint(head, '#2a2656'));
  const beak = new THREE.ConeGeometry(0.09, 0.32, 6); beak.rotateX(Math.PI / 2 + 0.35); beak.translate(0, 0.08, 0.88); parts.push(tint(beak, '#e8c86a'));
  for (let i = 0; i < 4; i++) { const f = new THREE.BoxGeometry(0.14, 0.03, 0.6); f.translate(0, 0, -0.3); f.rotateY((i - 1.5) * 0.22); f.translate(0, 0.02, -0.55); parts.push(tint(f, i % 2 ? '#7a3ac8' : '#3a3470')); }
  // a crest of Gloom feathers on the head
  for (let i = 0; i < 3; i++) { const c = new THREE.ConeGeometry(0.05, 0.36, 4); c.rotateX(-1.0 - i * 0.2); c.translate(0, 0.38 + i * 0.03, 0.48 - i * 0.12); parts.push(tint(c, '#a04ae8')); }
  const bm = worldMat({ vc: true, wrap: 0.5, rim: 2.0, emissive: '#2a0a5a', ei: 0.4 });
  const m = new THREE.Mesh(merge(parts), bm); m.castShadow = true; body.add(m);
  e.eyes = eyes(body, 0.22, 0.8, 0.12, 0.055, '#ff5ad9');
  const wm = worldMat({ vc: true, wrap: 0.5, rim: 1.6, double: true, emissive: '#2a0a5a', ei: 0.3 });
  e.wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * 0.32, 0.12, 0.05); const wm2 = new THREE.Mesh(wingGeo(s), wm); wm2.castShadow = true; w.add(wm2); body.add(w); return w; });
  // talons
  const tm = worldMat({ color: '#e8c86a', rim: 1 });
  e.talons = [-1, 1].map(s => { const t = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 5), tm); t.position.set(s * 0.16, -0.36, 0.1); t.rotation.x = Math.PI; body.add(t); return t; });
  e.bodyMat = bm; e.top = 1.0;
  return body;
}
const harrier = {
  name: 'Gale Harrier', hp: 52, dmg: 14, speed: 6.2, r: 0.7, sight: 30, reach: 16, poise: 14, xp: 13, amber: [5, 9], fly: 7.5,
  em: '#2a0a5a', drops: [['galefeather', 0.45]],
  build: buildHarrier,
  keep: () => 9,
  circle: 1.4,
  canAttack: (e, d) => d < 16 && d > 4,
  windup: 0.8,
  startWindup(e) { e.g.bus.emit('screech', e); },
  onWindup(e, dt) { e.vel.y = damp(e.vel.y, 3, 6, dt); },
  start(e) {
    const P = e.g.player.pos; e.dive = new V(P.x - e.pos.x, P.y + 0.6 - e.pos.y, P.z - e.pos.z).normalize().multiplyScalar(21);
    e.vel.copy(e.dive); e.atkFace = Math.atan2(e.dive.x, e.dive.z); e.freeFly = true;
  },
  attack(e, dt, toP, d) {
    const g = e.g, P = g.player;
    e.vel.copy(e.dive);
    if (Math.random() < dt * 30) g.fx.one('mist', e.pos.x, e.pos.y, e.pos.z, 0, 0, 0, { life: 0.5, scale: 0.25 });
    const dd = _v.set(P.pos.x - e.pos.x, P.pos.y + 0.6 - e.pos.y, P.pos.z - e.pos.z).length();
    if (!e.did && dd < e.r + 0.9) { e.did = true; P.hurt(e.K.dmg, e.pos, 10); }
    const gy = g.era.groundAt(e.pos.x, e.pos.z);
    // hit: pull up and away. Missed and hit the ground (or flew on too long): a crash, dizzy in the grass
    if (e.did && e.st > 0.15) { e.state = 'recover'; e.st = 0; e.freeFly = false; e.vel.y = 6; return; }
    if (e.pos.y < gy + 0.6 || e.st > 1.1) {
      e.freeFly = false; e.vel.set(0, 0, 0);
      if (e.pos.y < gy + 0.6 && gy > (g.era.killY ?? -1e9)) { e.pos.y = gy + 0.3; e.state = 'stunned'; e.st = 0; e.grounded = 1.7; g.fx.burst('dust', e.pos.x, gy + 0.2, e.pos.z, 12, 3, { up: 0.5 }); g.cam.shake(0.15); g.bus.emit('crash', e); }
      else { e.state = 'recover'; e.st = 0; }
    }
  },
  recover: 1.1,
  stunT: 1.7,
  // on the ground while dizzy (it can be hit there), up in the air otherwise
  hover(e, ground) { return e.grounded > 0 ? ground + 0.35 : ground + e.fly + Math.sin(e.t * 1.7 + e.bob) * 0.6; },
  anim(e, dt) {
    if (e.state !== 'attack') e.freeFly = false;   // (knocked out of a dive: fly normally again)
    if (e.grounded > 0) e.grounded -= dt;
    const st = e.state, dive = st === 'attack';
    // big slow wingbeats while gliding, quick ones climbing, folded back in a dive, splayed when dizzy
    const rate = st === 'windup' || st === 'recover' ? 11 : 5.5, amp = dive ? 0 : e.grounded > 0 ? 0.15 : st === 'windup' ? 0.9 : 0.55;
    const base = dive ? -1.1 : e.grounded > 0 ? 0.5 : 0.05;
    e.flap = (e.flap || 0) + dt * rate;
    e.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (Math.sin(e.flap) * amp + base); w.rotation.y = (i ? 1 : -1) * (dive ? 0.6 : 0); });
    for (const t of e.talons) t.rotation.x = Math.PI + (dive ? -0.9 : 0);
    const tilt = dive ? 0.9 : st === 'windup' ? -0.35 : e.grounded > 0 ? 0.25 + Math.sin(e.t * 9) * 0.08 : 0;
    if (e.grounded > 0 && Math.random() < dt * 4) e.g.fx.one('star', e.pos.x + Math.cos(e.t * 5) * 0.5, e.pos.y + 1.1, e.pos.z + Math.sin(e.t * 5) * 0.5, 0, 0.3, 0, { life: 0.5 });
    return [1, tilt, 0];
  }
};

// ---------- Shardling ----------
function buildShardling(e) {
  // everything sits in a spinner turning round the middle of the shell, so the curled-up ball rolls over on itself
  const body = new THREE.Group(), spinner = new THREE.Group(), inner = new THREE.Group(), parts = [];
  spinner.position.y = 0.62; inner.position.y = -0.62; body.add(spinner); spinner.add(inner); e.spinner = spinner;
  const shell = blobGeo(0.62, 51, 2, 0.1, 1, 1.3); shell.scale(0.95, 0.72, 1.3); shell.translate(0, 0.62, 0); parts.push(tint(shell, '#4a3a62'));
  const head = blobGeo(0.3, 52, 1, 0.12, 1, 1.3); head.scale(0.9, 0.85, 1.15); head.translate(0, 0.5, 0.78); parts.push(tint(head, '#5a4872'));
  const snout = new THREE.ConeGeometry(0.12, 0.3, 7); snout.rotateX(Math.PI / 2); snout.translate(0, 0.44, 1.08); parts.push(tint(snout, '#6e5a86'));
  for (const s of [-1, 1]) { const ear = new THREE.ConeGeometry(0.08, 0.2, 5); ear.rotateZ(s * -0.6); ear.translate(s * 0.18, 0.78, 0.7); parts.push(tint(ear, '#3a2c50')); }
  // bands across the shell
  for (let i = 0; i < 4; i++) { const b = new THREE.TorusGeometry(0.6 - Math.abs(i - 1.5) * 0.06, 0.035, 5, 18, Math.PI); b.rotateY(Math.PI / 2); b.scale(1, 0.75, 1); b.translate(0, 0.62, -0.45 + i * 0.3); parts.push(tint(b, '#2e2242')); }
  const bm = worldMat({ vc: true, wrap: 0.5, rim: 1.8, emissive: '#2a1048', ei: 0.4 });
  const m = new THREE.Mesh(merge(parts), bm); m.castShadow = true; inner.add(m);
  // a ridge of crystals down the back (pale violet, glowing at the tips)
  const cr = [];
  for (let i = 0; i < 9; i++) { const u = i / 8, h = 0.32 + Math.sin(u * Math.PI) * 0.32, c = new THREE.ConeGeometry(0.1 + Math.sin(u * Math.PI) * 0.05, h, 5); c.translate(0, h / 2, 0); c.rotateZ((i % 2 ? 1 : -1) * 0.35); c.rotateX(-0.3 + u * 0.6); c.translate((i % 2 ? 1 : -1) * 0.14, 1.0 - Math.abs(u - 0.5) * 0.25, -0.72 + u * 1.3); cr.push(tint(c, i % 3 ? '#b49aff' : '#ff8ae8')); }
  e.crystalMat = worldMat({ vc: true, wrap: 0.3, rim: 2.6, emissive: '#7a4aff', ei: 0.9 });
  inner.add(new THREE.Mesh(merge(cr), e.crystalMat));
  e.eyes = eyes(inner, 0.58, 1.0, 0.13, 0.055, '#ff5ad9');
  const lm = worldMat({ color: '#2e2242', rim: 1 });
  e.legs = [[-0.35, 0.42], [0.35, 0.42], [-0.35, -0.42], [0.35, -0.42]].map(([x, z]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.36, 6), lm); l.geometry.translate(0, -0.18, 0); l.position.set(x, 0.36, z); l.castShadow = true; inner.add(l); return l; });
  e.bodyMat = bm; e.top = 1.3;
  return body;
}
const shardling = {
  name: 'Shardling', hp: 70, dmg: 13, speed: 3.6, r: 0.8, sight: 20, reach: 2, poise: 26, xp: 14, amber: [5, 10], em: '#2a1048',
  drops: [['shardscale', 0.45]],
  build: buildShardling,
  keep: () => 5,
  canAttack: (e, d) => d < 15 && d > 3,
  windup: 0.75,
  startWindup(e) { e.g.bus.emit('curl', e); },
  onWindup(e) { e.aim.copy(_v.set(e.g.player.pos.x - e.pos.x, 0, e.g.player.pos.z - e.pos.z).normalize()); },
  start(e) { e.vel.set(e.aim.x * 15, 0, e.aim.z * 15); e.atkFace = Math.atan2(e.aim.x, e.aim.z); e.rolling = true; e.g.bus.emit('roll', e); },
  attack(e, dt, toP, d) {
    const g = e.g, P = g.player;
    e.vel.x = e.aim.x * 15; e.vel.z = e.aim.z * 15;
    if (e.st % 0.1 < dt) g.fx.burst('magic', e.pos.x, e.pos.y + 0.3, e.pos.z, 2, 1.5, { up: 0.3, col: [2.2, 1.4, 3.4] });
    if (!e.did && d < e.r + 0.8 && Math.abs(P.pos.y - e.pos.y) < 1.5) { e.did = true; P.hurt(e.K.dmg, e.pos, 12); }
    if (e.st > 1.3) { e.rolling = false; e.state = 'stunned'; e.st = 0; e.vel.multiplyScalar(0.2); e.dizzy = 1.2; }
  },
  // rolling into a rock: dazed for longer
  wall(e) { e.rolling = false; e.state = 'stunned'; e.st = 0; e.dizzy = 2.2; e.vel.multiplyScalar(-0.3); e.g.cam.shake(0.2); e.g.fx.burst('magic', e.pos.x, e.pos.y + 0.6, e.pos.z, 16, 4, { up: 0.5, col: [2.2, 1.4, 3.4] }); e.g.bus.emit('stun', e); },
  recover: 0.8,
  stunT: 1.4,
  // curled up, the crystal back takes the blow
  armor(e, dmg) {
    if (!e.rolling && e.state !== 'windup') return dmg;
    e.g.fx.burst('spark', e.pos.x, e.pos.y + 0.7, e.pos.z, 8, 3, { up: 0.8, col: [2.4, 1.8, 3.4] }); e.g.bus.emit('clang', e);
    return dmg * 0.3;
  },
  anim(e, dt) {
    const st = e.state, ball = st === 'windup' || e.rolling;
    e.ball = damp(e.ball || 0, ball ? 1 : 0, 12, dt);
    e.spin = (e.spin || 0) + (e.rolling ? dt * 16 : 0); if (!e.rolling) e.spin = damp(e.spin, Math.round(e.spin / TAU) * TAU, 6, dt);
    const sp = Math.hypot(e.vel.x, e.vel.z), ph = e.t * 10;
    e.legs.forEach((l, i) => { l.rotation.x = ball ? 0 : Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 * clamp(sp / 3, 0, 1); l.scale.y = 1 - e.ball * 0.9; });
    e.crystalMat.emissiveIntensity = 0.9 + e.ball * 1.2 + (st === 'windup' ? Math.sin(e.st * 30) * 0.4 : 0);
    if (st === 'stunned' && Math.random() < dt * 4) e.g.fx.one('star', e.pos.x + Math.cos(e.t * 5) * 0.5, e.pos.y + 1.5, e.pos.z + Math.sin(e.t * 5) * 0.5, 0, 0.3, 0, { life: 0.5 });
    // curled into a ball: squashed round, turning over and over
    e.spinner.rotation.x = e.spin;
    e.model.position.y = e.ball * 0.15;
    return [1 - e.ball * 0.12, st === 'stunned' ? Math.sin(e.st * 9) * 0.1 : 0, 0];
  }
};

export const SKY_ENEMIES = { stormling, harrier, shardling };
