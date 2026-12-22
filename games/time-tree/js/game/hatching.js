// Two films in the nest on the Roost (started by sunpearls.js): the morning the last two dragon eggs hatch, and what
// happens when all seven Sunpearls lie together.
import { THREE, clamp, lerp, damp, smooth, rand, TAU, glowMat } from '../core/engine.js';
import { NEST, OUT, eggGeo, edgeAt, wallAt } from '../world/roost_nest.js';
import { Cinema, titleCard } from './cinema.js';

const V = THREE.Vector3, _a = new V(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), UP = new V(0, 1, 0), O = new V(OUT[0], 0, OUT[1]), S = new V(OUT[1], 0, -OUT[0]), YO = Math.atan2(OUT[0], OUT[1]), sm = k => k * k * (3 - 2 * k);
// the lid of an egg (what eggGeo's broken half has lost)
function lidGeo(s) {
  const g = eggGeo(s), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = (i % 57) / 56 * TAU, cx = -Math.cos(f), cz = Math.sin(f), e = edgeAt(Math.atan2(cz, cx), s); if (p.getY(i) < e) { const r = wallAt(e, s); p.setXYZ(i, cx * r, e, cz * r); } }
  g.computeVertexNormals(); return g;
}
// Cracks that run over the shell from many places at once, dark at the edges, with the light from inside in the middle.
function cracks(s, seed) {
  let r = seed; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, L = [], N = 15, n = 8, at = (a, y) => { const q = wallAt(y, s); return new V(Math.cos(a) * q, y, Math.sin(a) * q); };
  for (let k = 0; k < N; k++) { let a = (k + R() * 0.7) / N * TAU, y = edgeAt(a, s) + (R() - 0.5) * 0.3 * s; const da = R() < 0.5 ? -1 : 1, up = R() < 0.65 ? 1 : -1, P = [at(a, y)]; for (let i = 0; i < n; i++) { a += da * (0.05 + R() * 0.12); y += up * (R() - 0.25) * 0.26 * s; P.push(at(a, y)); } L.push(P); }
  const make = (w, lift, mat) => { const pos = [], idx = []; for (const P of L) P.forEach((p, i) => { const t = P[Math.min(n, i + 1)].clone().sub(P[Math.max(0, i - 1)]), nn = new V(p.x, p.y * 0.5, p.z).normalize(), d = t.cross(nn).normalize().multiplyScalar(w * s * 0.5 * (1 - i / n * 0.75)); for (const q of [1, -1]) pos.push(p.x + d.x * q + nn.x * lift, p.y + d.y * q + nn.y * lift, p.z + d.z * q + nn.z * lift); });
    for (let i = 0; i < n; i++) for (let k = 0; k < N; k++) { const v = (k * (n + 1) + i) * 2; idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.setDrawRange(0, 0); const o = new THREE.Mesh(g, mat); o.frustumCulled = false; return o; };
  const G = new THREE.Group(); G.add(make(0.11, 0.012, new THREE.MeshBasicMaterial({ color: '#5b3a4c', side: THREE.DoubleSide, fog: false })), make(0.05, 0.024, glowMat('#ffc46a', { k: 1.7, double: true })));
  G.n = N * n * 6; G.set = c => { for (const o of G.children) o.geometry.setDrawRange(0, c); }; G.free = () => { G.removeFromParent(); for (const o of G.children) { o.geometry.dispose(); o.material.dispose(); } }; return G;
}

// ---------- the last two eggs in the sky ----------
export function hatchFilm(H) {
  const app = H.app, P = app.player, N = H.nest, n = H.n, m = H.mid, gy = N.gy, [A, B] = N.eggs, era = H.era; H.filming = true; const at = (o, s = 0, y = 0) => new V(m.x + O.x * o + S.x * s, gy + y, m.z + O.z * o + S.z * s), by = (e, o, s = 0, y = 0) => new V(e.x + O.x * o + S.x * s, gy + y, e.z + O.z * o + S.z * s);
  // Sprig at the edge of the picture, Nimbus curled up behind the eggs
  { const p = at(3.4, -6.2); P.vel.set(0, 0, 0); P.place(p.x, p.z, Math.atan2(m.x - p.x, m.z - p.z)); P.pose = { h0: new V(-0.32, 0.5, 0.2), h1: new V(0.32, 0.5, 0.2), lean: 0.05 }; }
  H.R.on && H.R.dismount(true); n.path = null; n.g = null; n.air = false; const den = at(-6.7, 0.2), near = at(-2.7, 0.1); n.place(den.x, gy + 0.2, den.z, YO); n.mood = 'lie'; n.look = null; let t = 0; const eye = new V();
  H.family(); const [C, U] = H.kids; for (const k of H.kids) { k.hid = true; k.m.root.visible = false; k.path = null; k.g = null; k.air = false; }
  n.brain = dt => {
    const up = t > 17.6; n.mood = up ? 'sit' : 'lie'; eye.copy(t < 7.2 ? at(0, 0, 1.8) : t < 13.2 ? C.pos : t < 17.8 ? U.pos : C.pos.clone().lerp(U.pos, 0.5)); eye.y += 1; n.look = eye; n.move(dt, null, 0); n.groundPose(dt); n.k.smile = 1; n.k.wag = t > 13 ? 1.4 : 0.3; if (t > 7 && t < 13.4) { n.k.ears = 1; n.k.lid = 0; }
    if (up) { const e = smooth(17.8, 19.2, t); n.k.neckP += 0.95 * e; n.k.headP += 0.1 * e; n.k.lid = 0.75 * e; n.k.shine = lerp(0.4, 1.3, e); }
  };
  // the pieces of shell
  const mat = A.m.material, lids = [A, B].map(e => { const o = new THREE.Mesh(lidGeo(e.s), e.m.material); o.visible = false; o.castShadow = true; era.scene.add(o); return o; }), cr = [A, B].map((e, i) => { const c = cracks(e.s, 77 + i * 991); e.m.add(c); return c; }), crack = [0, 0], shown = [0, 0];
  const knock = (e, k = 1, pitch = 0) => { e.rock = 0.9 * k; e.glow = 1.2 * k; app.bus.emit('eggKnock', { at: app.camera.position, pitch }); }, split = (i, to) => { crack[i] = to; app.bus.emit('eggCrack', { at: app.camera.position }); [A, B][i].rock = 1; [A, B][i].glow = 1.8; const e = [A, B][i]; app.fx.burst('dust', e.x, gy + 2.6 * e.s, e.z, 8, 2, { up: 1 }); };
  // Cirra opens the door a hand's breadth and looks out
  const cy = gy + 1.75 * A.s, lid = { y: 0, v: null, r: 0 }, inA = new V(A.x, gy, A.z), jump = { on: false }; let open = false, bT = -1, tumble = -1; const b0 = new V(B.x, gy + 1.75 * B.s, B.z), axis = new V().crossVectors(UP, O).normalize();
  const openA = () => { open = true; A.open = true; A.m.geometry.dispose(); A.m.geometry = eggGeo(A.s, true); cr[0].visible = false; lids[0].visible = true; C.hid = false; C.m.root.visible = true; C.place(A.x, gy + 0.9, A.z, YO); C.look = null; C.mood = 'stand'; app.bus.emit('eggHatch', { at: app.camera.position }); app.fx.ring('gold', A.x, gy + 2.5, A.z, 1.4, 34, 5, { vy: 1 }); };
  C.brain = dt => { if (jump.on) { C.live(dt); return; } const e = smooth(7.35, 7.9, t); C.pos.y = gy + lerp(0.75, 1.42, e) + (t > 9.75 ? smooth(9.75, 10.2, t) * 0.42 : 0); C.pos.x = A.x; C.pos.z = A.z; C.yaw = YO + (t < 9.4 ? Math.sin((t - 7.9) * 2.6) * 0.55 * smooth(7.9, 8.3, t) : 0); C.spd = 0; C.groundPose(dt); C.k.lid = t < 8.0 ? 0.5 : 0; C.k.ears = -0.6; C.k.neckP = t > 9.2 && t < 9.75 ? -0.7 * smooth(9.2, 9.7, t) : 0.1; C.look = null; };
  // Tuft's way out: over, round and splat
  const roll = [YO + 0.25, 0]; U.brain = dt => { if (tumble < 0) { U.groundPose(dt); return; } tumble += dt; const k = clamp(tumble / 0.95, 0, 1), f = by(B, 2.9, 0), g = by(B, 6.0, 0.5); U.pos.set(lerp(f.x, g.x, k), gy + 0.35 + Math.sin(k * Math.PI) * 0.8 - 0.1 * k, lerp(f.z, g.z, k)); U.yaw = roll[0]; U.spd = 0; U.groundPose(dt); const e = 1 - smooth(1.5, 2.0, tumble); U.k.lie = e; U.k.lid = tumble < 1.5 ? 0.7 : 0; U.s.pitch = U.k.pitch = k < 1 ? k * TAU : 0; if (k >= 1) { U.s.pitch = 0; } U.k.ears = -0.5; if (tumble > 1.9 && !U.did) { U.did = 1; U.gesture('shake'); } if (tumble > 3.1 && U.did === 1) { U.did = 2; U.gesture('sneeze'); } };
  const cuddle = (k, s) => { k.did = 0; k.g = null; jump.on = true; k.brain = dt => { const h = n.fwd.clone().multiplyScalar(4.5).add(n.pos), q = [h.x + S.x * s, h.z + S.z * s]; const there = k.runTo(dt, q[0], q[1], 4.6, 0.5); k.look = n.m.headWorld(_a).clone(); if (there) k.move(dt, Math.atan2(n.pos.x - k.pos.x, n.pos.z - k.pos.z), 0); k.groundPose(dt); k.k.wag = 3; if (there) { k.mood = 'sit'; if (!k.g && Math.random() < dt * 0.8) k.gesture(Math.random() < 0.5 ? 'sing' : 'hop'); } }; };
  const T1 = 3.6, T2 = 7.3, T3 = 10.9, T4 = 13.3, T5 = 17.8, T6 = 26.8;
  new Cinema(app, {
    mood: 'quiet', skipAfter: 2,
    shots: [
      { dur: T1, cam: k => { const e = sm(k); return [at(11.4 - e * 1.9, 2.4 - e * 2.0, 5.6 - e * 2.2), at(-1.2, 0, 1.5)]; }, fov: 50 },
      { dur: T2 - T1, cam: k => [by(A, 7.6 - k * 1.9, 1.9 - k * 1.0, 2.5 + k * 0.35), by(A, 0, 0.1, 2.15 + k * 0.25)], fov: 42 },
      { dur: T3 - T2, cam: k => [by(A, 5.4 - k * 0.7, 1.3 - k * 0.6, 3.0), by(A, 0, 0, 2.95 + k * 0.1)], fov: 36 },
      { dur: T4 - T3, cam: k => { const h = n.m.headWorld(new V()); return [h.clone().addScaledVector(O, 4.3 - k * 0.7).addScaledVector(S, 0.5).add(new V(0, 0.45, 0)), h]; }, fov: 44 },
      { dur: T5 - T4, cam: k => { const e = sm(clamp(k * 1.2, 0, 1)); return [by(B, 9.4 + e * 1.0, -4.2 + e * 1.4, 2.7 - e * 0.9), by(B, 0.6 + e * 4.3, 0.2, 1.8 - e * 1.0)]; }, fov: 46 },
      { dur: T6 - T5, cam: k => { const e = sm(clamp(k * 1.25, 0, 1)); return [at(lerp(7.4, 10.8, e), lerp(-1.5, 0.4, e), lerp(1.2, 3.8, e)), at(0.4, 0, lerp(1.5, 2.5, e))]; }, fov: 50 }
    ],
    update: (dt, ft) => {
      t = ft; for (const id in H.P) H.P[id].k = damp(H.P[id].k, t > 3 && t < 8 ? 1.7 : 1, 1.6, dt); [0, 1].forEach(i => { const w = cr[i].n * crack[i]; if (shown[i] < w) { shown[i] = Math.min(w, shown[i] + dt * 900); cr[i].set(Math.floor(shown[i] / 6) * 6); } });
      // the lid on Cirra's head, and off it
      if (open) { const L = lids[0]; if (!lid.v) { lid.y = damp(lid.y, t > 7.35 ? 0.62 + Math.sin(t * 9) * 0.02 : 0, 7, dt); L.position.set(A.x, cy + lid.y, A.z); L.rotation.set(Math.sin(t * 2.6) * 0.07, A.g.rotation.y, 0.1 * smooth(7.4, 7.9, t)); } else { lid.v.y -= 15 * dt; L.position.addScaledVector(lid.v, dt); L.rotation.x -= dt * 5; L.rotation.z += dt * 2; if (L.position.y < gy - 2.4) L.visible = false; } }
      // the other egg goes over, rolls, and that was that
      if (bT >= 0 && tumble < 0) { bT += dt; const k = clamp(bT / 1.15, 0, 1), e = k * k, th = e * Math.PI / 2; const c = b0.clone().addScaledVector(O, e * 2.7); c.y = gy + lerp(1.75, 1.55, e) * B.s; _q.setFromAxisAngle(axis, th); B.g.quaternion.copy(_q).multiply(_q2.setFromAxisAngle(UP, 2)); B.g.position.copy(c).sub(_a.set(0, 1.75 * B.s, 0).applyQuaternion(B.g.quaternion));
        if (k >= 1) { tumble = 0; B.m.geometry.dispose(); B.m.geometry = eggGeo(B.s, true); cr[1].visible = false; U.hid = false; U.m.root.visible = true; app.bus.emit('eggHatch', { at: app.camera.position }); app.cam.shake(0.2); const L = lids[1]; L.visible = true; L.quaternion.copy(B.g.quaternion); L.position.copy(c); L.v = O.clone().multiplyScalar(4.5).addScaledVector(S, -3).setY(6); app.fx.ring('gold', c.x, gy + 1.4, c.z, 1.4, 34, 6); app.fx.burst('dust', c.x, gy + 0.6, c.z, 20, 4); } }
      const L = lids[1]; if (L.v) { L.v.y -= 15 * dt; L.position.addScaledVector(L.v, dt); L.rotation.y += dt * 4; L.rotation.x += dt * 3; if (L.position.y < gy - 2.4) L.visible = false; }
    },
    events: [
      { at: 0.9, fn: () => knock(A, 0.8, 0) }, { at: 1.4, fn: () => knock(B, 0.8, 3) }, { at: 2.2, fn: () => { knock(A, 1, 1); n.gesture('tilt'); } }, { at: T1 + 0.3, fn: () => knock(A, 1.1, 3) }, { at: T1 + 1.0, fn: () => split(0, 0.3) }, { at: T1 + 1.9, fn: () => split(0, 0.62) }, { at: T1 + 2.7, fn: () => knock(A, 1.3, 5) }, { at: T1 + 3.1, fn: () => split(0, 1) },
      { at: 7.32, fn: openA, must: true }, { at: 8.2, fn: () => C.voice('chirp') }, { at: 9.75, fn: () => C.gesture('sneeze') }, { at: 10.15, fn: () => { lid.v = new V(O.x * -1.6 + S.x * 1.6, 9.5, O.z * -1.6 + S.z * 1.6); } },
      { at: T3 + 0.2, fn: () => { n.voice('coo', { pitch: 2 }); } }, { at: T3 + 1.0, fn: () => n.gesture('tilt') }, { at: T3 + 1.7, fn: () => { const q = by(A, 3.1, 0.4); C.flutterTo(q.x, q.z, { y: gy, h: 1.2, dur: 1.0 }); } },
      { at: T4 + 0.1, fn: () => { split(1, 0.5); knock(B, 1.4, 4); } }, { at: T4 + 0.55, fn: () => knock(B, 1.6, 6) }, { at: T4 + 0.8, fn: () => { split(1, 1); B.open = true; bT = 0; app.bus.emit('dragonStep', { at: app.camera.position, run: true }); }, must: true },
      { at: T5, fn: () => { C.path = null; C.air = false; U.path = null; if (!U.did) U.did = 0; U.pos.y = gy; n.place(near.x, gy + 0.2, near.z, YO); n.finish(0.016); cuddle(C, -1.1); cuddle(U, 1.1); }, must: true }, { at: T5 + 0.1, fn: F => { F.mood = 'flight'; } }, { at: T5 + 1.7, fn: () => { n.gesture('sing'); } }, { at: T5 + 2.6, fn: () => { C.voice('joy', { pitch: 0 }); } }, { at: T5 + 3.1, fn: () => U.voice('joy', { pitch: 0 }) },
      { at: T5 + 5.2, fn: () => titleCard('HELLO, WORLD', 'CIRRA & TUFT', 'the newest dragons in the sky', 3300, 'gold low') }, { at: T5 + 4.1, fn: () => { for (let i = 0; i < 5; i++) { const q = at(rand(-3, 3), rand(-4, 4)); app.fx.burst('petal', q.x, gy + 5, q.z, 10, 5); app.fx.burst('star', q.x, gy + 3.4, q.z, 10, 4, { col: [3, 2.2, 1.2] }); } } }
    ],
    captions: [{ at: 0.5, until: 3.4, text: 'Five small suns in one nest. It is as warm as the first morning in here.' }, { at: 8.0, until: 9.6, text: 'Somebody looks out, to see if it is worth it.' }, { at: T3 + 0.3, until: T4 - 0.1, text: 'Nimbus forgets to breathe.' }, { at: T4 + 2.3, until: T5 - 0.1, text: 'The other one was never going to use the door.' }, { at: T5 + 0.6, until: T5 + 3.5, text: 'Nimbus was the last cloud dragon in the world.' }, { at: T5 + 3.8, until: T5 + 5.1, text: '<b>Was.</b>' }],
    onEnd: () => {
      for (const L of lids) { L.removeFromParent(); L.geometry.dispose(); } cr.forEach(c => c.free()); P.pose = null; n.brain = null; n.look = null; n.mood = 'sit'; n.idleT = 14; H.F.hatched = 1; H.filming = false; H.eggs(); for (const id in H.P) H.P[id].k = 1;
      [C, U].forEach((k, i) => { k.g = null; k.path = null; k.air = false; k.did = 0; k.hid = false; k.m.root.visible = true; k.brain = dt => k.live(dt); if (k.pos.y > gy + 1 || Math.hypot(k.pos.x - NEST.x, k.pos.z - NEST.z) > 11) { const q = at(1.5, i ? 1.4 : -1.4); k.place(q.x, gy, q.z, YO); } k.set('greet', 14); }); app.cam.yaw = P.yaw + Math.PI; app.cam.snap(P.pos, app.cam.yaw); H.mornT = 8;
      app.bus.emit('hatched'); H.say('<b>Cirra</b> and <b>Tuft</b> live here now. <b>E</b> to tickle them.', '#ffb3d6'); H.tidy();
    }
  }).start();
}

// ---------- all seven: for one breath it is the first morning again ----------
export function morningFilm(H) {
  const app = H.app, P = app.player, n = H.n, gy = H.nest.gy, IDS = Object.keys(H.P), sky = app.sky; H.filming = true; if (H.R.on) H.R.dismount(true); const at = (o, s = 0, y = 0) => new V(NEST.x + O.x * o + S.x * s, gy + y, NEST.z + O.z * o + S.z * s), stand = at(20), t0 = sky.time, home = {}; for (const id of IDS) home[id] = H.P[id].p.clone();
  { const p = at(28.5, -5.5); P.vel.set(0, 0, 0); P.place(p.x, p.z, Math.atan2(stand.x - p.x, stand.z - p.z)); } n.path = null; n.air = false; n.g = null; n.place(stand.x, n.floor(stand.x, stand.z, gy + 3), stand.z, YO); n.mood = 'stand'; n.look = null; let t = 0, coat = false;
  n.brain = dt => { n.look = null; n.move(dt, null, 0); n.groundPose(dt); const e = smooth(1.6, 4.4, t); n.k.neckP -= 0.5 * e; n.k.headP -= 0.35 * e; n.k.lid = 0.7 * e * (1 - smooth(6.6, 7.2, t)); n.k.shine = lerp(0.4, 1.5, e); n.k.smile = 1; if (t > 6.4) { const w = smooth(6.4, 7.2, t); n.k.spreadL = n.k.spreadR = w; n.k.liftL = n.k.liftR = 0.4 * w; } };
  if (H.kids) H.kids.forEach((k, i) => { const q = at(24.5, i ? 4.4 : -3.4); k.path = null; k.air = false; k.g = null; k.place(q.x, k.floor(q.x, q.z, gy + 3), q.z, YO + Math.PI); k.set('rest', 30); k.brain = dt => { k.look = n.m.headWorld(_a).clone(); k.mood = 'sit'; k.move(dt, null, 0); k.groundPose(dt); k.k.wag = 1.5; }; });
  new Cinema(app, {
    mood: 'quiet', skipAfter: 1.5,
    shots: [{ dur: 4.4, cam: k => { const e = sm(k); return [at(33 - e * 2, 8 - e * 3, 3.4 + e * 1.4), at(18, 0, 4.4 + e * 1.4)]; }, fov: 54 }, { dur: 4.0, cam: k => { const e = sm(k), a = -0.9 + e * 1.5; return [at(20 + Math.cos(a) * 9.4, Math.sin(a) * 9.4, 2.4 + e * 0.6), at(20, 0, 3.0)]; }, fov: 50 }, { dur: 4.6, cam: k => { const e = sm(k); return [at(54 + e * 12, -20 - e * 4, 7 + e * 6), at(16, 0, 6 + e * 2)]; }, fov: 48 }],
    update: (dt, ft) => {
      t = ft; const e = smooth(0, 6.6, t); sky.time = ((6.9 - 24 * 0 - 2.1 * (1 - e)) + 24) % 24; const up = smooth(0.4, 3.4, t), dn = 1 - smooth(9.6, 12.2, t), w = Math.min(up, dn);
      IDS.forEach((id, i) => { const p = H.P[id], a = i / 7 * TAU + t * 0.9 + t * t * 0.03, r = 5.4 - 1.2 * smooth(4, 7, t); _a.set(stand.x + Math.sin(a) * r, gy + 5.4 + Math.sin(a * 2 + t) * 0.7, stand.z + Math.cos(a) * r); p.p.lerpVectors(home[id], _a, w); p.p.y += Math.sin(w * Math.PI) * 2.5; p.g.position.copy(p.p); p.k = 1 + 2.2 * w; if (Math.random() < dt * 14) app.fx.one('gold', p.p.x, p.p.y, p.p.z, 0, -0.3, 0, { life: 1.1 }); });
      if (t > 6.45 && !coat) { coat = true; n.m.coat('sunrise'); app.cam.shake(0.1); const h = n.pos; for (let i = 0; i < 4; i++) app.fx.ring('gold', h.x, h.y + 1 + i, h.z, 2, 36, 7 + i, { vy: 1.5 }); app.fx.burst('star', h.x, h.y + 3, h.z, 40, 9, { col: [3, 1.8, 1.2] }); }
    },
    events: [{ at: 0.4, fn: () => app.bus.emit('morning') }, { at: 3.0, fn: () => n.voice('purr') }, { at: 6.5, fn: () => { n.voice('joy', { vol: 0.9 }); app.bus.emit('sunpearl', { all: 1 }); } }, { at: 7.6, fn: F => { F.mood = 'flight'; } }, { at: 8.9, fn: () => titleCard('A NEW COAT FOR NIMBUS', 'FIRST MORNING', 'the colours the world began with', 3300, 'gold low') }],
    captions: [{ at: 0.5, until: 3.8, text: 'All seven of them. And for as long as it takes to breathe in...' }, { at: 4.6, until: 8.0, text: '...it is the <b>first morning of the world</b> again.' }],
    onEnd: () => { for (const id of IDS) { H.P[id].k = 1; H.P[id].set(home[id]); } const S0 = app.prog; (S0.coats || (S0.coats = {})).sunrise = 1; S0.coat = 'sunrise'; n.m.coat('sunrise'); n.brain = null; n.mood = 'stand'; n.idleT = 0; sky.time = 6.9; if (H.kids) for (const k of H.kids) { k.brain = dt => k.live(dt); k.set('greet', 10); } H.filming = false; app.cam.yaw = P.yaw + Math.PI; app.cam.snap(P.pos, app.cam.yaw); H.F.morning = 1; H.tidy(); }
  }).start();
}
