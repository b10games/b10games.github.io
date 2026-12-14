// The twenty-five ultimate cinematics. When anyone presses V the whole dungeon freezes, every machine plays the same
// short film from the same camera at the same moment (the leader picks the start time), and when it ends
// the damage lands and everything continues exactly where it stopped.
import { THREE, clamp, lerp, rand, TAU, damp, T, G, fxLayer } from './engine.js';
import { Bean } from './bean.js';
import { WEAPONS } from './weapons.js';
import { ULTS, EVOLVE, TIERS, rune, eqBars, notes as noteFx, ampMesh } from './abilities.js';
import { ELEM_COLS, PF } from './fx.js';
import { cardMesh, clockMesh, arrowMesh, gearMesh, SUITS, CARD as CARD_C, HUNT as HUNT_C, MAG as MAG_C, GOLD as GOLD_C } from './arsenal.js';

const sm = k => k * k * (3 - 2 * k);
const SPHG = new THREE.SphereGeometry(1, 16, 12), CONEG = new THREE.ConeGeometry(1, 1, 7), TORG = new THREE.TorusGeometry(1, 0.03, 6, 48);
// a giant venom serpent for Hydra Venom: a neck of spheres and a horned head (+Z is its snout)
const VENOM = { skin: '#2f6a2a', belly: '#8fdf4a', glow: '#1f8a2a', horn: '#1c3a18' }, SEA = { skin: '#1f4f9a', belly: '#7ae0ff', glow: '#1a7ad8', horn: '#0c2450' };
function filmSerpent(s, P = VENOM, n = 20) {
  const g = new THREE.Group(), skin = T(P.skin), belly = T(P.belly, { emissive: P.glow, ei: 0.35 }), neck = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(SPHG, i % 3 === 1 ? belly : skin); g.add(m); neck.push(m); }
  const head = new THREE.Group(); head.scale.setScalar(s); g.add(head);
  const sk = new THREE.Mesh(SPHG, skin); sk.scale.set(0.42, 0.3, 0.6); head.add(sk);
  const sn = new THREE.Mesh(SPHG, skin); sn.scale.set(0.3, 0.2, 0.42); sn.position.set(0, -0.04, 0.42); head.add(sn);
  for (const k of [-1, 1]) {
    const e = new THREE.Mesh(SPHG, G('#fff27a')); e.scale.setScalar(0.075); e.position.set(k * 0.24, 0.12, 0.26); head.add(e);
    const f = new THREE.Mesh(CONEG, T('#ffffff')); f.scale.set(0.05, 0.2, 0.05); f.rotation.x = Math.PI; f.position.set(k * 0.12, -0.2, 0.62); head.add(f);
    const h = new THREE.Mesh(CONEG, T(P.horn)); h.scale.set(0.07, 0.34, 0.07); h.rotation.set(-1.9, 0, k * 0.3); h.position.set(k * 0.2, 0.24, -0.3); head.add(h);
  }
  return { g, neck, head, s };
}
// bend the neck from the ground (bx, bz) up to the head, and point the head at (lx, ly, lz); arch (height) and ck
// (how far along the bend is) make the neck arc high over the ground when the head strikes far away
function layoutSerpent(S, hx, hy, hz, lx, ly, lz, arch = null, ck = 0.15) {
  const bx = S.bx, bz = S.bz, cx = bx + (hx - bx) * ck, cy = arch ?? Math.max(0.5, hy * 0.6 + 0.4), cz = bz + (hz - bz) * ck, N = S.neck.length;
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N * 0.96, u = 1 - t;
    S.neck[i].position.set(u * u * bx + 2 * u * t * cx + t * t * hx, 2 * u * t * cy + t * t * hy, u * u * bz + 2 * u * t * cz + t * t * hz);
    S.neck[i].scale.setScalar((0.5 - 0.22 * t) * S.s);
  }
  S.head.position.set(hx, hy, hz); S.head.lookAt(lx, ly, lz);
}
// a fiery dragon head for Dragon Rage (+Z is its snout): toon scales lit from inside, swept horns, angry brows,
// slit eyes, a long neck and a hinged jaw (userData.jaw opens with rotation.x) with fire glowing in the mouth
const UPV = new THREE.Vector3(0, 1, 0);
function dragonHead() {
  const g = new THREE.Group(); g.rotation.order = 'YXZ';
  const scl = T('#b81e16', { emissive: '#ff2a0a', ei: 0.42 }), plate = T('#e2582a', { emissive: '#ff5a1a', ei: 0.45 }), bel = T('#ffb24a', { emissive: '#ff7a1a', ei: 0.5 }),
    horn = T('#f4e2b8', { emissive: '#ff9a40', ei: 0.28 }), dark = T('#3a0806', { emissive: '#6a0c04', ei: 0.3 });
  const add = (geo, m, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, p = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); p.add(o); return o; };
  // a tapered tube through points (horns, spines), radius r0 -> r1; its geometry is freed when the film ends
  const tube = (m, pts, r0, r1, p = g) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]), d = b.clone().sub(a), L = d.length(), k0 = i / (pts.length - 1), k1 = (i + 1) / (pts.length - 1);
      const geo = new THREE.CylinderGeometry(lerp(r0, r1, k1), lerp(r0, r1, k0), L * 1.04, 8); geo.userData.film = true;
      const o = new THREE.Mesh(geo, m); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(UPV, d.normalize()); p.add(o);
    }
  };
  add(SPHG, scl, 0, 0.1, 0, 0.78, 0.62, 0.9);
  add(SPHG, scl, 0, 0, 0.9, 0.5, 0.34, 0.88);
  add(SPHG, scl, 0, 0.04, 1.62, 0.38, 0.26, 0.42);
  add(SPHG, plate, 0, 0.2, 0.95, 0.3, 0.18, 0.85);
  add(SPHG, G('#ffa030'), 0, -0.3, 0.85, 0.36, 0.09, 0.8);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.18, 0.1); g.add(jaw);
  add(SPHG, bel, 0, -0.12, 0.8, 0.46, 0.16, 0.9, 0, 0, 0, jaw);
  add(SPHG, scl, 0, -0.18, 0.7, 0.42, 0.13, 0.82, 0, 0, 0, jaw);
  tube(horn, [[0, -0.22, 1.25], [0, -0.48, 1.02]], 0.05, 0.004, jaw);
  for (const s of [-1, 1]) {
    add(SPHG, dark, s * 0.15, 0.16, 1.92, 0.07, 0.05, 0.06);
    add(SPHG, G('#fff27a'), s * 0.47, 0.3, 0.55, 0.15, 0.11, 0.16);
    add(SPHG, G('#2a0600'), s * 0.57, 0.3, 0.65, 0.035, 0.1, 0.045, 0, s * 0.8, 0);
    add(SPHG, dark, s * 0.44, 0.45, 0.6, 0.2, 0.07, 0.36, 0.45, s * 0.25, 0);
    tube(horn, [[s * 0.35, 0.5, -0.25], [s * 0.55, 0.8, -0.75], [s * 0.68, 0.95, -1.35], [s * 0.72, 0.9, -1.85]], 0.17, 0.008);
    tube(horn, [[s * 0.62, 0, -0.1], [s * 0.95, -0.05, -0.45], [s * 1.12, -0.02, -0.8]], 0.09, 0.005);
    for (let k = 0; k < 3; k++) tube(dark, [[s * 0.55, -0.2 - k * 0.12, -0.35 - k * 0.1], [s * 0.98, -0.36 - k * 0.15, -0.78 - k * 0.15]], 0.06, 0.004);
    for (const [z, y, h] of [[0.7, -0.3, 0.16], [1.0, -0.28, 0.16], [1.32, -0.24, 0.18], [1.68, -0.2, 0.26]]) add(CONEG, horn, s * (0.36 - z * 0.08), y, z, 0.045 + (h > 0.2 ? 0.02 : 0), h, 0.045 + (h > 0.2 ? 0.02 : 0), Math.PI);
    for (const z of [0.6, 0.9, 1.2]) add(CONEG, horn, s * (0.32 - z * 0.07), 0.06, z, 0.04, 0.14, 0.04, 0, 0, 0, jaw);
  }
  for (let k = 0; k < 4; k++) tube(plate, [[0, 0.66 - k * 0.05, -0.2 - k * 0.36], [0, 0.98 - k * 0.1, -0.48 - k * 0.36]], 0.075, 0.004);
  for (let k = 0; k < 6; k++) {
    add(SPHG, scl, 0, -0.45 - k * 0.3, -0.8 - k * 0.4, 0.55 - k * 0.04, 0.5 - k * 0.04, 0.55 - k * 0.04);
    add(SPHG, bel, 0, -0.68 - k * 0.3, -0.6 - k * 0.4, 0.34 - k * 0.03, 0.28, 0.3);
  }
  const aura = new THREE.Group(); g.add(aura);
  add(SPHG, G('#ff5a1a', { add: true, opacity: 0.13 }), 0, 0, 0.35, 1.05, 0.9, 1.55, 0, 0, 0, aura);
  add(SPHG, G('#ff3a0a', { add: true, opacity: 0.1 }), 0, -0.9, -1.4, 0.85, 1.1, 1.3, 0, 0, 0, aura);
  fxLayer(aura); g.userData.jaw = jaw;
  return g;
}

// ---------- props for the newer films ----------
// a folded paper crane (Thousand Cranes); the wings flap, the head points along +Z
let CRANE = null;
function craneMesh(cols) {
  if (!CRANE) {
    const tri = pts => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); g.userData.keep = true; return g; };
    CRANE = {
      body: tri([[-0.06, 0, 0.2], [0.06, 0, 0.2], [0, 0.4, 0.8], [-0.06, 0, -0.2], [0.06, 0, -0.2], [0, 0.36, -0.75], [0, 0.02, 0.32], [0, 0.02, -0.32], [0, -0.18, 0]]),
      wing: tri([[0, 0.02, 0.3], [0, 0.02, -0.3], [0.95, 0.14, -0.1]])
    };
  }
  const g = new THREE.Group(), w1 = new THREE.Mesh(CRANE.wing, G(cols[1], { double: true })), w2 = new THREE.Mesh(CRANE.wing, G(cols[1], { double: true }));
  w2.scale.x = -1; g.add(new THREE.Mesh(CRANE.body, G(cols[0], { double: true })), w1, w2); g.userData.w1 = w1; g.userData.w2 = w2;
  return g;
}
// a giant golden heater shield with a star emblem on its +Z face, standing on its tip (Aegis Phalanx)
let SHIELD = null;
function bigShield(cols) {
  if (!SHIELD) {
    const s = new THREE.Shape(); s.moveTo(-1, 1.2); s.lineTo(1, 1.2); s.lineTo(1, 0.2); s.quadraticCurveTo(1, -0.9, 0, -1.6); s.quadraticCurveTo(-1, -0.9, -1, 0.2); s.closePath();
    const body = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 10 }); body.translate(0, 1.66, -0.11);
    const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? 0.22 : 0.55; if (i) st.lineTo(Math.cos(a) * r, Math.sin(a) * r); else st.moveTo(Math.cos(a) * r, Math.sin(a) * r); } st.closePath();
    const star = new THREE.ExtrudeGeometry(st, { depth: 0.08, bevelEnabled: false }); star.translate(0, 1.95, 0.17);
    body.userData.keep = star.userData.keep = true; SHIELD = { body, star };
  }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(SHIELD.body, T('#e8b830', { emissive: '#ffb43a', ei: 0.3 })), new THREE.Mesh(SHIELD.star, T('#fff8e0', { emissive: cols[1], ei: 0.7 })));
  g.rotation.order = 'YXZ';
  return g;
}
// the giant cannon the gunblade turns into (Doomsday Cannon): the barrel points along +Z and tilts with userData.tilt
function cannonMesh() {
  const g = new THREE.Group(), steel = T('#a9b2c2'), dark = T('#2a2c36'), brass = T('#d9a441');
  const mk = (geo, mat, parent, x, y, z, rx = 0) => { geo.userData.film = true; const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; parent.add(m); return m; };
  mk(new THREE.CylinderGeometry(1.25, 1.45, 0.5, 18), dark, g, 0, 0.25, 0);
  mk(new THREE.BoxGeometry(1.5, 0.9, 1.6), steel, g, 0, 0.9, 0);
  const tilt = new THREE.Group(); tilt.position.set(0, 1.3, 0.1); g.add(tilt);
  mk(new THREE.CylinderGeometry(0.42, 0.62, 4.2, 18), steel, tilt, 0, 0, 1.6, Math.PI / 2);
  for (const z of [0.2, 1.4, 2.6]) mk(new THREE.TorusGeometry(0.64 - z * 0.06, 0.09, 8, 22), brass, tilt, 0, 0, z);
  mk(new THREE.TorusGeometry(0.46, 0.12, 8, 22), brass, tilt, 0, 0, 3.7);
  mk(new THREE.SphereGeometry(0.75, 16, 10), dark, tilt, 0, 0, -0.5);
  g.userData.tilt = tilt;
  return g;
}
// a rock stage with neon edges (Grand Finale); its front is +Z
function stageMesh(cols) {
  const g = new THREE.Group(), mk = (geo, mat, x, y, z) => { geo.userData.film = true; const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  mk(new THREE.BoxGeometry(5.2, 0.6, 3.6), T('#1c1626'), 0, 0.3, 0);
  mk(new THREE.BoxGeometry(5.3, 0.08, 0.08), G(cols[1]), 0, 0.6, 1.82);
  mk(new THREE.BoxGeometry(5.3, 0.06, 0.06), G(cols[2]), 0, 0.08, 1.82);
  for (const s of [-1, 1]) mk(new THREE.BoxGeometry(0.08, 0.08, 3.7), G(cols[1]), s * 2.62, 0.6, 0);
  return g;
}
// the stage's spotlight beams (their own materials, so the films can recolour them)
const SPOTM = [];
function spotMat(i, col) {
  if (!SPOTM[i]) SPOTM[i] = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
  SPOTM[i].color.set(col); return SPOTM[i];
}

// the giant cards of Royal Flush: a little dimmer than the ability cards, so they do not glow white in the film
const FILM_CARD = {};
function filmCard(rank, s) {
  const m = cardMesh('spades', rank, s);
  m.material = FILM_CARD[rank] || (FILM_CARD[rank] = m.material.map(x => { const k = x.clone(); k.color.multiplyScalar(0.8); return k; }));
  return m;
}
// a golden crown with red and blue gems (Royal Flush)
function crownMesh() {
  const g = new THREE.Group(), gold = T('#ffd23f', { emissive: '#ff9a1a', ei: 0.3, double: true }), gems = [G('#ff3a5a'), G('#4ad8ff')];
  const band = new THREE.CylinderGeometry(1, 1.08, 0.75, 28, 1, true); band.userData.film = true;
  g.add(new THREE.Mesh(band, gold));
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU, s = new THREE.Mesh(CONEG, gold), b = new THREE.Mesh(SPHG, gems[i % 2]), j = new THREE.Mesh(SPHG, gems[(i + 1) % 2]);
    s.scale.set(0.2, 0.7, 0.2); s.position.set(Math.sin(a) * 1.02, 0.7, Math.cos(a) * 1.02);
    b.scale.setScalar(0.13); b.position.set(Math.sin(a) * 1.02, 1.1, Math.cos(a) * 1.02);
    j.scale.setScalar(0.11); j.position.set(Math.sin(a + 0.39) * 1.08, 0, Math.cos(a + 0.39) * 1.08);
    g.add(s, b, j);
  }
  return g;
}
// a glowing X-cut that hangs frozen in the air (Zero Hour); turn it to the camera every frame
const XCUT = new THREE.PlaneGeometry(2.6, 0.12);
function xMark(col, glow) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const a = new THREE.Mesh(XCUT, G(col, { add: true, double: true })), b = new THREE.Mesh(XCUT, G(glow, { add: true, double: true, opacity: 0.3 }));
    a.rotation.z = b.rotation.z = s * Math.PI / 4; b.scale.set(1.06, 4.5, 1); g.add(a, b);
  }
  return g;
}
// water thrown up and out from (x, z)
function splashUp(c, x, z, r, n, cols) {
  for (let i = 0, m = c.fx.n(n); i < m; i++) {
    const a = rand(0, TAU), v = rand(1.5, 4) * r;
    c.fx.spawn({ x: x + Math.cos(a) * r * 0.3, y: 0.3, z: z + Math.sin(a) * r * 0.3, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(5, 11), life: rand(0.5, 0.9), s0: rand(0.14, 0.3), s1: 0.05, col: i % 3 ? cols[1] : cols[0], f: PF.dot, g: 16 });
  }
}
// the middle of all the peas a film hits (or a spot in front of the bean)
function centroid(c, d = 5) {
  if (!c.tg.length) return c.fwd(d);
  let x = 0, z = 0; for (const Tg of c.tg) { x += Tg.e.x; z += Tg.e.z; }
  return [x / c.tg.length, z / c.tg.length];
}
// the rings of the magnetic star (Magnetar)
const STAR_TOR = new THREE.TorusGeometry(1, 0.06, 8, 56);

export class Cinematics {
  constructor(game) { this.g = game; this.active = false; this.pending = false; this.c = null; this.bean = null; this.fxDt = 0; this.cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40 }; }
  // m: { pid, wid, id, x, z, yaw, seed, tg: [[id, x, z]], dmg, at }
  start(m) {
    const g = this.g;
    if (this.c) this.end();
    this.m = m; this.active = true; this.pending = false; this.c = null; this.fxDt = 0;
    this.wait = m.at && g.net && g.net.active ? clamp(m.at - g.net.now(), 0, 0.6) : 0;
    g.input.reset();
  }
  begin() {
    const g = this.g, m = this.m, pl = m.pid === g.me ? g.local : g.remotes.get(m.pid);
    const c = this.c = new Ctx(this, m, pl);
    this.bean = c.bean;
    if (c.bean) { this.save = { x: c.bean.root.position.x, y: c.bean.root.position.y, z: c.bean.root.position.z, ry: c.bean.root.rotation.y, s: c.bean.root.scale.x }; c.bean.stopAct(); c.bean.showWeapon(true); }
    (SCRIPTS[m.id] || SCRIPTS.heros_judgment)(c);
    const E = m.ev && EVOLVE[m.id]; if (E) encore(c, E);
    c.pickSide();
    const U = ULTS[m.id], who = pl ? (pl === g.local ? 'You' : pl.name) : '';
    g.ui.cine(true, { who, name: E ? E.name : U ? U.name : 'Ultimate', cols: E ? TIERS.V.cols : c.ec });
    g.sfx('ultriser', m.x, m.z, 1);
  }
  update(rdt) {
    if (!this.active) return;
    if (this.wait > 0) { this.wait -= rdt; this.fxDt = 0; return; }
    if (!this.c) this.begin();
    const c = this.c, dt = rdt * c.speed(c.t);
    c.t += dt; this.fxDt = dt;
    c.step(dt, rdt);
    if (c.t >= c.dur) this.end();
  }
  end() {
    const g = this.g, c = this.c, m = this.m;
    if (c) {
      c.cleanup();
      if (c.bean && this.save) { const r = c.bean.root; r.position.set(this.save.x, this.save.y, this.save.z); r.rotation.y = this.save.ry; r.scale.setScalar(this.save.s); r.visible = true; c.bean.stopAct(); c.bean.showWeapon(true); }
      if (c.pl && c.pl.syncBean) c.pl.syncBean();
    }
    g.stage.cineCam = null;
    const F = g.stage.post.fx; F.impact = 0; F.dark = 0; F.aberr = 0; F.flash = 0;
    g.ui.cine(false);
    this.c = null; this.bean = null; this.active = false; this.fxDt = 0;
    if (m && g.host) g.ultDamage(m);
  }
  dispose() { if (this.c) this.c.cleanup(); this.c = null; this.active = false; this.g.stage.cineCam = null; }
}

// ---------- what a film script can use ----------
class Ctx {
  constructor(sys, m, pl) {
    const g = sys.g;
    this.sys = sys; this.g = g; this.fx = g.fx; this.m = m; this.U = ULTS[m.id] || { r: 10, elem: 'normal' }; this.W = WEAPONS[m.wid]; this.cols = this.W.col;
    this.ec = ELEM_COLS[this.U.elem] || this.cols; this.x = m.x; this.z = m.z; this.yaw = m.yaw; this.r = this.U.r * (m.ev ? TIERS.V.aoe : 1);
    this.pl = pl; this.bean = pl ? pl.bean : null;
    this.B = { x: m.x, y: 0, z: m.z, yaw: m.yaw, s: 1, vis: true };
    this.t = 0; this.dur = 3; this.events = []; this.spans = []; this.keys = []; this.slows = []; this.clones = []; this.objs = [];
    this.P = { dark: 0.3, sat: 0.7, vign: 0.6, tintK: 0, tint: new THREE.Color('#ffffff'), aberr: 0 };
    this.flashK = 0; this.flashCol = new THREE.Color('#ffffff'); this.impQ = []; this.impT = 0; this.impMode = 0; this.mirror = 1; this.ax = null; this.az = null;
    // the zombies that will be hit, with exactly where they stood (they get put back there at the end)
    this.tg = [];
    for (const a of m.tg) { const e = g.findE(a[0]); if (e && e.st !== 'dead') this.tg.push({ e, x: e.x, y: e.y || 0, z: e.z, rot: e.rot, tint: e.tint ? e.tint.slice() : null, hit: e.hit || 0, d: Math.hypot(e.x - m.x, e.z - m.z), i: this.tg.length }); }
    this.tg.sort((a, b) => a.d - b.d); this.tg.forEach((T, i) => { T.i = i; });
  }
  at(t, f) { this.events.push({ t, f, done: false }); }
  span(t0, t1, f) { this.spans.push({ t0, t1, f, started: false }); }
  cam(keys) { this.keys = keys; }          // [t, angle (0 = in front of the bean), distance, height, look height, fov, look forward, cut]
  slow(t0, t1, k) { this.slows.push([t0, t1, k]); }
  speed(t) { let k = 1; for (const [a, b, s] of this.slows) if (t >= a && t < b) k = Math.min(k, lerp(1, s, clamp(Math.min(t - a, b - t) / 0.03, 0, 1))); return k; }
  fwd(d, yaw = this.yaw) { return [this.x + Math.sin(yaw) * d, this.z + Math.cos(yaw) * d]; }
  sfx(n, v = 1, x = this.x, z = this.z) { this.g.sfx(n, x, z, v); }
  shake(k) { this.g.stage.shake(k); }
  flash(col, k) { this.flashCol.set(col); this.flashK = Math.max(this.flashK, k); }
  impacts(n = 2) { this.impQ.push([1, 0.06]); if (n > 1) this.impQ.push([2, 0.05]); if (n > 2) this.impQ.push([1, 0.04]); }
  light(x, z, col, i = 8, d = 14, dur = 0.6, y = 1.5) { this.fx.light({ x, y, z, col, i, d, dur }); }
  anim(name, o = {}) { return this.bean ? this.bean.play(name, o) : 0; }
  ty(T) { return (T.e.y || 0) + 0.9 * (T.e.scale || 1); }
  hitT(T, k = 1) { T.e.hit = Math.max(T.e.hit || 0, k); }
  burstAt(T, type, o = {}) { this.fx.burst(type, T.e.x, this.ty(T), T.e.z, o); }
  elem(T, el = this.U.elem, n = 8) {
    const t = { fire: 'fire', poison: 'poison', ice: 'ice', shock: 'shock', bleed: 'bleed', void: 'magic', holy: 'magic', wind: 'sparks', sonic: 'magic', water: 'magic', time: 'magic' }[el] || 'hit';
    this.burstAt(T, t, { n, cols: ELEM_COLS[el] }); this.burstAt(T, 'hit', { cols: ELEM_COLS[el] || this.cols, scale: 1.2 });
  }
  // a dark copy of the caster for multi-hit films
  clone(color = '#1c2a18', opacity = 0.6) {
    const b = new Bean({ color }); b.setWeapon(this.m.wid); b.mat.transparent = true; b.mat.opacity = opacity; b.mat.needsUpdate = true;
    const tr = this.fx.trail(this.cols, 0.22); b.trailSink = (k, a, c) => tr.sink(k, a, c);
    b.root.position.set(this.x, 0, this.z); b.root.rotation.y = this.yaw; this.g.stage.scene.add(b.root);
    const o = { b, tr, x: this.x, y: 0, z: this.z, yaw: this.yaw, vis: true }; this.clones.push(o); return o;
  }
  // choose the camera side with more open space so the film is not hidden behind cave rocks
  pickSide() {
    const map = this.g.map; if (!map || !this.keys.length) return;
    const score = s => { let f = 0; for (const k of this.keys) { if (k[3] > 7) continue; const ax = this.ax ?? this.x, az = this.az ?? this.z, a = this.yaw + k[1] * s; f += map.ray(ax, az, ax + Math.sin(a) * k[2], az + Math.cos(a) * k[2], 0.5); } return f; };
    if (score(-1) > score(1) + 0.3) this.mirror = -1;
  }
  camera() {
    const K = this.keys, t = this.t, C = this.sys.cam; if (!K.length) return;
    let i = 0; while (i < K.length - 1 && K[i + 1][0] <= t) i++;
    const a = K[i], b = K[i + 1], blend = b && !b[7], k = blend ? sm(clamp((t - a[0]) / (b[0] - a[0]), 0, 1)) : 0;
    const L = j => blend ? lerp(a[j] ?? 0, b[j] ?? 0, k) : (a[j] ?? 0);
    const ax = this.ax ?? this.x, az = this.az ?? this.z, yaw = this.yaw + L(1) * this.mirror, dist = L(2), h = L(3);
    let px = ax + Math.sin(yaw) * dist, pz = az + Math.cos(yaw) * dist;
    const map = this.g.map;
    // a wall in the way: move the camera in, and keep the shot framed (look a bit closer, wider lens)
    let pull = 1;
    if (map && h < 7) { const f = map.ray(ax, az, px, pz, 1.3); if (f < 1) { pull = Math.max(0.3, f - 0.04); px = ax + (px - ax) * pull; pz = az + (pz - az) * pull; } }
    if (this.ki !== i && a[7]) this.pull = pull;   // hard cut: no glide
    this.ki = i; this.pull = damp(this.pull ?? pull, pull, 10, 1 / 60);
    const fw = L(6) * (0.45 + 0.55 * this.pull);
    C.pos.set(px, h, pz); C.look.set(ax + Math.sin(this.yaw) * fw, L(4), az + Math.cos(this.yaw) * fw); C.fov = (L(5) || 40) + (1 - this.pull) * 14;
    this.g.stage.cineCam = C;
  }
  step(dt, rdt) {
    const t = this.t;
    for (const e of this.events) if (!e.done && e.t <= t) { e.done = true; try { e.f(); } catch (err) { console.error(err); } }
    for (const s of this.spans) if (t >= s.t0 && (t <= s.t1 || !s.fin)) { const k = clamp((t - s.t0) / (s.t1 - s.t0), 0, 1); if (t > s.t1) s.fin = true; try { s.f(k, dt); } catch (err) { console.error(err); } }
    for (const T of this.tg) T.e.hit = Math.max(0, (T.e.hit || 0) - dt * 3);
    // the caster
    const B = this.B, b = this.bean;
    if (b) { b.root.position.set(B.x, B.y, B.z); b.root.rotation.y = B.yaw; b.root.scale.setScalar(B.s); b.root.visible = B.vis; b.update(dt, { speed: 0, grounded: B.y - (B.floor || 0) < 0.05, vy: 0, roll: -1 }); }
    for (const o of this.clones) { o.b.root.position.set(o.x, o.y, o.z); o.b.root.rotation.y = o.yaw; o.b.root.visible = o.vis; o.b.update(dt, { speed: 0, grounded: o.y < 0.05, vy: 0, roll: -1 }); }
    this.camera();
    // screen: darker, less colour, impact frames
    const F = this.g.stage.post.fx, k = Math.min(clamp(t / 0.25, 0, 1), clamp((this.dur - t) / 0.35, 0, 1)), P = this.P;
    F.dark = P.dark * k; F.sat = lerp(1, P.sat, k); F.vign = lerp(0.32, P.vign, k); F.tint.copy(P.tint); F.tintK = P.tintK * k; F.aberr = P.aberr * k;
    this.flashK = Math.max(0, this.flashK - rdt * 3); F.flash = this.flashK; F.flashCol.copy(this.flashCol);
    if (this.impT > 0) this.impT -= rdt;
    if (this.impT <= 0 && this.impQ.length) { const [md, d] = this.impQ.shift(); this.impMode = md; this.impT = d; }
    F.impact = this.impT > 0 ? this.impMode : 0;
  }
  cleanup() {
    for (const T of this.tg) { const e = T.e; e.x = T.x; e.y = T.y; e.z = T.z; e.rot = T.rot; e.hit = Math.max(T.hit, 0.6); if (T.tint && e.tint) e.tint.splice(0, 4, ...T.tint); if (e.tx !== undefined) { e.tx = T.x; e.tz = T.z; } }
    for (const o of this.clones) { o.b.dispose(); this.fx.removeTrail(o.tr); }
    for (const o of this.objs) { o.removeFromParent(); o.traverse(m => { if (m.geometry && m.geometry.userData.film) m.geometry.dispose(); }); }
    this.clones.length = 0; this.objs.length = 0;
  }
}

// ---------- weapon level 20: the transcendent encore ----------
// After the normal film comes a hard cut to a wide shot: a giant prismatic rune opens under the caster, every pea
// is struck again in the ultimate's own style (STRIKE), and a prismatic shockwave ends it. (+50% damage: game.js)
function encore(c, E) {
  const t0 = c.dur, P = TIERS.V.cols, el = E.el || c.U.elem, N = c.tg.length;
  E = { ...E, cols: E.cols || c.ec, el };
  c.dur = t0 + 2.05;
  c.keys.push([t0, 0.85, 17.5, 12.5, 0, 42, 0, 1], [t0 + 1.3, 0.62, 14, 9.6, 0, 44], [t0 + 2.05, 0.55, 15.5, 10.6, 0, 42]);
  c.at(t0, () => {
    c.ax = c.x; c.az = c.z;
    for (const o of c.objs) o.visible = false; for (const o of c.clones) o.vis = false;
    for (const T of c.tg) { T.e.x = T.x; T.e.z = T.z; T.e.y = T.y; }
    Object.assign(c.B, { x: c.x, z: c.z, y: 0, yaw: c.yaw, s: 1, vis: true }); c.anim('raise', { dur: 0.6, hold: true });
    c.P.dark = 0.5; c.P.sat = 0.9; c.P.tint.set(P[1]); c.P.tintK = 0.12; c.P.aberr = 0;
    c.flash('#ffffff', 0.55); c.shake(0.5); c.sfx('ultriser', 1); c.sfx('evolve', 0.8);
    rune(c.fx, c.x, c.z, c.r * 1.05, P[1], 2.05, { spin: 0.55, a: 0.95, grow: 0.12 });
    rune(c.fx, c.x, c.z, c.r * 0.55, P[2], 2.05, { spin: -1.1, a: 0.8, grow: 0.12, y: 0.1 });
    c.fx.pillar({ x: c.x, z: c.z, r: 0.9, h: 18, dur: 0.9, col: P[1], rim: '#ffffff' });
    c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: 4.5, dur: 0.5, cols: P });
    c.light(c.x, c.z, P[1], 9, 14, 1.2, 3);
    c.g.ui.cine(true, { label: 'TRANSCENDENT ENCORE', name: E.name, cols: P });
  });
  c.span(t0, t0 + 1.42, k => { c.B.y = 0.7 * sm(Math.min(1, k * 3)); if (Math.random() < 0.6) c.fx.burst('magic', c.x + rand(-1.1, 1.1), rand(0.3, 2.6), c.z + rand(-1.1, 1.1), { cols: P, n: 2 }); });
  // one pea after another
  const step = N > 1 ? Math.min(0.12, 0.85 / (N - 1)) : 0;
  c.tg.forEach((T, i) => c.at(t0 + 0.3 + i * step, () => (STRIKE[E.style] || STRIKE.pillars)(c, T, E, i)));
  // the finale
  c.at(t0 + 1.42, () => {
    c.B.y = 0; c.anim('slam', { dur: 0.36 });
    c.impacts(3); c.flash(P[1], 0.85); c.shake(1.4); c.sfx('ultboom', 1.4); c.sfx('nova', 1);
    c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: c.r * 1.25, dur: 0.9, cols: P, a: 2 }); c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: c.r * 0.9, dur: 0.7, cols: E.cols, a: 1.6 });
    c.fx.dome({ x: c.x, y: 0, z: c.z, r0: 1, r1: c.r * 0.85, dur: 0.75, col: P[1], rim: '#ffffff', squash: 0.55 });
    c.fx.burst('explosion', c.x, 0.3, c.z, { cols: P, scale: 2.4 });
    c.light(c.x, c.z, P[1], 16, 30, 1.0);
    for (const T of c.tg) { c.hitT(T); c.elem(T, el, 10); c.fx.pillar({ x: T.e.x, z: T.e.z, r: 0.5, h: 7, dur: 0.5, col: P[2], rim: '#ffffff' }); }
  });
}
// how the encore strikes one pea, per ultimate (E.style)
const STRIKE = {
  // a pillar of light crashes down on it
  pillars(c, T, E, i) {
    const x = T.e.x, z = T.e.z, cols = E.cols;
    c.fx.pillar({ x, z, r: 0.85, h: 18, dur: 0.6, col: cols[1], rim: '#ffffff', a: 1.6 }); c.fx.ring({ x, z, r0: 0.3, r1: 2.4, dur: 0.4, cols });
    c.fx.burst('magic', x, 0.5, z, { cols, n: 10, scale: 1.2 }); c.hitT(T); c.light(x, z, cols[1], 7, 9, 0.4); c.shake(0.25);
    if (i % 2 === 0) c.sfx('heal', 0.7, x, z);
  },
  // a giant copy of the weapon falls from the sky and impales it
  swords(c, T, E, i) {
    const x = T.e.x, z = T.e.z, cols = E.cols, t = c.t, g = new THREE.Group(), w = c.W.build(), s = 2.8;
    w.rotation.x = Math.PI; w.traverse(m => { if (m.geometry) m.geometry.userData.film = true; });
    const bb = new THREE.Box3().setFromObject(w), land = -bb.min.y * s - 0.35;
    g.add(w); g.scale.setScalar(s); g.rotation.set(0, rand(0, TAU), rand(-0.12, 0.12)); g.position.set(x, land + 14, z);
    c.g.stage.scene.add(g); c.objs.push(g);
    c.span(t, t + 0.25, k => { g.position.y = land + 14 * (1 - k * k); });
    c.at(t + 0.25, () => {
      c.fx.burst('explosion', x, 0.3, z, { cols, scale: 1.1 }); c.fx.ring({ x, z, r0: 0.4, r1: 3, dur: 0.45, cols }); c.fx.burst('debris', x, 0, z, { n: 10 });
      if (E.el === 'shock') c.fx.bolt({ x, y: 12, z }, { x, y: Math.max(1, land), z }, { cols, w: 0.5, dur: 0.3 }); else c.fx.burst('fire', x, 0.3, z, { n: 12, scale: 1.3 });
      c.hitT(T); c.elem(T, E.el, 6); c.shake(0.35); c.light(x, z, cols[1], 8, 10, 0.4); if (i % 2 === 0) c.sfx('impact', 0.8, x, z);
    });
  },
  // a giant X-cut slices it
  slashes(c, T, E, i) {
    const x = T.e.x, z = T.e.z, y = c.ty(T), cols = E.cols;
    for (const s of [-1, 1]) { const a = c.yaw + Math.PI / 2 + s * 0.75 + rand(-0.2, 0.2), dx = Math.sin(a) * 2.3, dz = Math.cos(a) * 2.3; c.fx.streak({ x: x - dx, y: y + 0.5 * s, z: z - dz }, { x: x + dx, y: y - 0.5 * s, z: z + dz }, { w: 0.9, cols, dur: 0.4, a: 2.2 }); }
    c.burstAt(T, E.el === 'bleed' ? 'petals' : 'poison', { cols, n: 12, scale: 1.2 }); c.burstAt(T, 'hit', { cols, scale: 1.3 }); c.hitT(T);
    if (i % 2 === 0) c.sfx('slash', 0.7, x, z);
  },
  // lightning strikes it again and again
  storm(c, T, E, i) {
    const x = T.e.x, z = T.e.z, cols = E.cols;
    for (let k = 0; k < 3; k++) c.at(c.t + k * 0.07, () => { c.fx.bolt({ x: x + rand(-0.6, 0.6), y: 12, z: z + rand(-0.6, 0.6) }, { x, y: 0.5, z }, { cols, w: 0.5, dur: 0.22 }); c.burstAt(T, 'shock', { n: 6 }); c.hitT(T); });
    c.fx.ring({ x, z, r0: 0.3, r1: 2, dur: 0.35, cols }); c.light(x, z, cols[1], 8, 10, 0.3, 3);
    if (i % 2 === 0) c.sfx('thunder', 0.6, x, z);
  },
  // a meteor, dragon fireball or ice comet crashes down on it
  meteors(c, T, E, i) {
    const x = T.e.x, z = T.e.z, cols = E.cols, ice = E.el === 'ice', t = c.t, sx = x - 4 + rand(-1, 1), sz = z - 3, o = c.fx.orb({ x: sx, y: 13, z: sz, r: 0.55, col: cols[1], rim: cols[0], dur: 0.32 });
    c.span(t, t + 0.3, k => { o.position.set(lerp(sx, x, k), lerp(13, 0.5, k * k), lerp(sz, z, k)); c.fx.burst(ice ? 'snow' : 'fire', o.position.x, o.position.y, o.position.z, { n: 2 }); });
    c.at(t + 0.3, () => { c.fx.burst('explosion', x, 0.3, z, { cols, scale: 1.2 }); c.fx.ring({ x, z, r0: 0.4, r1: 3, dur: 0.45, cols }); c.fx.burst('debris', x, 0, z, { n: 8 }); c.hitT(T); c.elem(T, E.el, 8); c.shake(0.35); c.light(x, z, cols[1], 8, 10, 0.4); if (i % 2 === 0) c.sfx(ice ? 'shatter' : 'explode', 0.7, x, z); });
  },
  // a void rift opens over it and collapses on it
  rift(c, T, E, i) {
    const x = T.e.x, z = T.e.z, cols = E.cols, t = c.t, o = c.fx.orb({ x, y: 3.2, z, r: 0.2, col: '#000000', rim: cols[1], dur: 0.55, a: 1.6 });
    c.span(t, t + 0.4, k => { o.scale.setScalar(0.2 + 1.1 * sm(k)); });
    c.at(t + 0.4, () => { c.fx.pillar({ x, z, r: 0.8, h: 3.4, dur: 0.4, col: cols[1], rim: cols[0] }); c.fx.burst('magic', x, 1, z, { cols, n: 12, scale: 1.2 }); c.fx.ring({ x, z, r0: 2.4, r1: 0.3, dur: 0.35, cols }); c.hitT(T); c.light(x, z, cols[1], 7, 9, 0.35); if (i % 2 === 0) c.sfx('void', 0.6, x, z); });
  },
  // a nova of cold (crystals) or plasma bursts on it
  nova(c, T, E, i) {
    const x = T.e.x, z = T.e.z, cols = E.cols, ice = E.el === 'ice';
    c.fx.dome({ x, y: 0, z, r0: 0.3, r1: 2.2, dur: 0.45, col: cols[1], rim: cols[0], squash: 0.8 }); c.fx.ring({ x, z, r0: 0.3, r1: 2.6, dur: 0.4, cols });
    if (ice) c.fx.spikes({ pts: [[x, z], [x + 0.6, z + 0.3], [x - 0.5, z + 0.4], [x, z - 0.6]], col: '#e8fbff', glow: cols[1], h: 1.8, r: 0.3, dur: 1.2 });
    c.burstAt(T, ice ? 'ice' : 'magic', { cols, n: 12, scale: 1.2 }); c.hitT(T); c.light(x, z, cols[1], 7, 9, 0.35);
    if (i % 2 === 0) c.sfx(ice ? 'shatter' : 'nova', 0.7, x, z);
  },
  // a geyser of venom or blood bursts up under it and throws it up
  geysers(c, T, E, i) {
    const x = T.e.x, z = T.e.z, cols = E.cols, t = c.t, wet = E.el === 'water';
    c.fx.pillar({ x, z, r: 0.7, h: 6, dur: 0.6, col: cols[1], rim: cols[0], a: 1.4 });
    if (wet) { c.fx.burst('magic', x, 0.3, z, { cols, n: 14, scale: 1.4 }); splashUp(c, x, z, 1, 10, cols); for (let j = 0; j < 6; j++) c.fx.spawn({ x: x + rand(-0.5, 0.5), y: rand(0.3, 2), z: z + rand(-0.5, 0.5), vy: rand(1, 3), life: 0.7, s0: rand(0.15, 0.3), s1: 0.05, col: cols[0], f: PF.bubble }); }
    else { c.fx.burst(E.el === 'bleed' ? 'bleed' : 'poison', x, 0.3, z, { n: 14, scale: 1.4 }); c.fx.burst('goo', x, 0.4, z, { n: 8 }); }
    c.span(t, t + 0.5, k => { T.e.y = T.y + 2.6 * Math.sin(k * Math.PI); }); c.hitT(T);
    if (i % 2 === 0) c.sfx(wet ? 'splash' : 'hiss', 0.7, x, z);
  },
  // a glowing paper crane dives out of the sky onto it
  cranes(c, T, E, i) {
    const x = T.e.x, z = T.e.z, y = c.ty(T), cols = E.cols, t = c.t, m = craneMesh(cols), a = rand(0, TAU), sx = x + Math.cos(a) * 5, sz = z + Math.sin(a) * 5;
    m.scale.setScalar(1.6); c.g.stage.scene.add(m); c.objs.push(m);
    c.span(t, t + 0.3, k => { const px = lerp(sx, x, k), py = lerp(8, y, k * k), pz = lerp(sz, z, k); m.position.set(px, py, pz); m.lookAt(x, y, z); const f = Math.sin(c.t * 30) * 0.6; m.userData.w1.rotation.z = f; m.userData.w2.rotation.z = -f; if (Math.random() < 0.6) c.fx.spawn({ x: px, y: py, z: pz, life: 0.3, s0: 0.3, s1: 0.05, col: cols[1], f: PF.feather, rot: rand(0, TAU) }); });
    c.at(t + 0.3, () => {
      m.visible = false; c.fx.burst('magic', x, y, z, { cols, n: 10 }); c.fx.ring({ x, z, r0: 0.3, r1: 2.2, dur: 0.35, cols });
      for (let j = 0; j < 6; j++) c.fx.spawn({ x, y, z, vx: rand(-4, 4), vy: rand(1, 4), vz: rand(-4, 4), life: 0.6, s0: 0.35, s1: 0.1, col: cols[j % 2], f: PF.feather, rot: rand(0, TAU), vr: 6, drag: 1.5 });
      c.hitT(T); c.light(x, z, cols[1], 6, 8, 0.3); if (i % 2 === 0) c.sfx('whoosh', 0.6, x, z);
    });
  },
  // a ray from a sun high above burns it
  sunrays(c, T, E, i) {
    const x = T.e.x, z = T.e.z, y = c.ty(T), cols = E.cols;
    if (!c._encSun) c._encSun = c.fx.orb({ x: c.x, y: 9, z: c.z, r: 1.4, col: cols[1], rim: cols[0], dur: 1.6 });
    c.fx.streak({ x: c.x, y: 9, z: c.z }, { x, y, z }, { w: 0.5, cols, dur: 0.45, a: 2 });
    c.fx.spawn({ x, y: y + 0.4, z, life: 0.3, s0: 1.6, s1: 3, col: cols[0], f: PF.star, rot: rand(0, TAU), fin: 0.01 });
    c.fx.ring({ x, z, r0: 0.3, r1: 2.2, dur: 0.35, cols }); c.burstAt(T, 'magic', { cols, n: 10 }); c.hitT(T); c.light(x, z, cols[1], 7, 9, 0.3, 2);
    if (i % 2 === 0) c.sfx('beam', 0.6, x, z);
  },
  // a giant golden shield slams down on it
  shields(c, T, E, i) {
    const x = T.e.x, z = T.e.z, cols = E.cols, t = c.t, g = bigShield(cols);
    g.scale.setScalar(0.75); g.rotation.y = c.yaw + Math.PI + rand(-0.3, 0.3); g.position.set(x, 10, z); c.g.stage.scene.add(g); c.objs.push(g);
    c.span(t, t + 0.22, k => { g.position.y = 10 * (1 - k * k); });
    c.at(t + 0.22, () => { c.fx.burst('dust', x, 0, z, { n: 8 }); c.fx.ring({ x, z, r0: 0.3, r1: 2.6, dur: 0.4, cols }); c.fx.burst('magic', x, 1, z, { cols, n: 10 }); c.hitT(T); c.elem(T, E.el, 6); c.shake(0.3); c.light(x, z, cols[1], 7, 9, 0.35); if (i % 2 === 0) c.sfx('clang', 0.7, x, z); });
    c.span(t + 0.5, t + 0.8, k => { g.scale.setScalar(0.75 * (1 - k) + 0.001); });
  },
  // a red target, then a shell whistles straight down onto it
  shells(c, T, E, i) {
    const x = T.e.x, z = T.e.z, cols = E.cols, t = c.t, o = c.fx.orb({ x, y: 12, z, r: 0.3, col: cols[1], rim: cols[0], dur: 0.32 });
    c.fx.decal({ x, z, r: 1.6, dur: 0.35, col: '#ff2a1a', a: 0.9 });
    c.span(t, t + 0.3, k => { o.position.set(x + (1 - k) * 0.6, 12 - 11.6 * k * k, z); if (Math.random() < 0.7) c.fx.spawn({ x: o.position.x, y: o.position.y + 0.4, z, life: 0.3, s0: 0.3, s1: 0.6, col: '#b8b8b8', f: PF.smoke }); });
    c.at(t + 0.3, () => {
      c.fx.burst('explosion', x, 0.3, z, { cols, scale: 1.1 }); c.fx.ring({ x, z, r0: 0.4, r1: 2.8, dur: 0.4, cols });
      for (let j = 0; j < 4; j++) c.fx.spawn({ x, y: 0.6, z, vx: rand(-4, 4), vy: rand(4, 7), vz: rand(-4, 4), life: 0.7, s0: 0.2, s1: 0.2, col: '#ffd23a', f: PF.shell, g: 14, vr: 14, add: false });
      c.hitT(T); c.elem(T, 'blast', 8); c.shake(0.35); c.light(x, z, cols[1], 8, 10, 0.35); if (i % 2 === 0) c.sfx('explode', 0.7, x, z);
    });
    if (i % 3 === 0) c.sfx('whistle', 0.5, x, z);
  },
  // a giant music note drops on it and equalizer bars burst up all around
  notes(c, T, E, i) {
    const x = T.e.x, z = T.e.z, y = c.ty(T), cols = E.cols, t = c.t;
    c.fx.spawn({ x, y: y + 3.2, z, vy: -9, life: 0.3, s0: 1.6, s1: 1.3, col: cols[1 + (i % 2)], f: PF.note });
    c.at(t + 0.28, () => {
      const pts = []; for (let j = 0; j < 12; j++) { const a = j / 12 * TAU; pts.push([x + Math.cos(a) * 1.3, z + Math.sin(a) * 1.3, j * 0.01]); }
      eqBars(c, pts, { cols, h: 1.6, w: 0.26, dur: 0.5 }); c.fx.ring({ x, z, r0: 0.3, r1: 2.4, dur: 0.35, cols }); noteFx(c, x, z, 3, { y: y + 0.5, cols });
      c.hitT(T); c.burstAt(T, 'magic', { cols, n: 8 }); c.light(x, z, cols[1], 6, 9, 0.3); if (i % 2 === 0) c.sfx('chord', 0.6, x, z);
    });
  },
  // a giant playing card spins down out of the sky and slices it
  cards(c, T, E, i) {
    const x = T.e.x, z = T.e.z, y = c.ty(T), cols = E.cols, t = c.t, s = 3.2, m = cardMesh(SUITS[i % 4], ['A', 'K', 'Q', 'J'][(i >> 2) % 4], s);
    m.position.set(x, 10, z); c.g.stage.scene.add(m); c.objs.push(m);
    c.span(t, t + 0.28, k => { m.position.set(x, lerp(10, y + 0.3, k * k), z); m.rotation.set(0.3, c.t * 16, 0.25); });
    c.at(t + 0.28, () => {
      c.fx.burst('coins', x, y, z, { n: 6 }); c.burstAt(T, 'hit', { cols, scale: 1.3 }); c.fx.ring({ x, z, r0: 0.3, r1: 2.4, dur: 0.35, cols });
      c.hitT(T); c.light(x, z, cols[1], 7, 9, 0.3); if (i % 2 === 0) c.sfx('card', 0.8, x, z);
    });
    c.span(t + 0.3, t + 0.55, k => { m.scale.setScalar(s * (1 - k) + 0.001); m.rotation.y += 0.4; });
  },
  // a golden clock face opens over it, its hand races round to twelve and it rings
  clocks(c, T, E, i) {
    const x = T.e.x, z = T.e.z, y = c.ty(T), cols = E.cols, t = c.t, k0 = clockMesh(1.1), H = k0.userData, cam = c.fx.camera;
    k0.position.set(x, y + 1.9, z); k0.scale.setScalar(0.01); c.g.stage.scene.add(k0); c.objs.push(k0);
    c.span(t, t + 0.32, k => { k0.quaternion.copy(cam.quaternion); k0.scale.setScalar(Math.max(0.01, Math.min(1, k * 4))); H.min.rotation.z = -k * TAU * 2; H.hour.rotation.z = -k * TAU / 6; });
    c.at(t + 0.32, () => {
      k0.visible = false; c.fx.burst('magic', x, y + 1.6, z, { cols, n: 12 }); c.fx.pillar({ x, z, r: 0.6, h: 5, dur: 0.4, col: cols[1], rim: '#ffffff' });
      c.fx.ring({ x, z, r0: 0.3, r1: 2.4, dur: 0.35, cols }); c.hitT(T); c.elem(T, E.el, 6); c.light(x, z, cols[1], 7, 9, 0.3); if (i % 2 === 0) c.sfx('tick', 0.9, x, z);
    });
  },
  // three glowing arrows streak down onto it
  arrows(c, T, E, i) {
    const x = T.e.x, z = T.e.z, y = c.ty(T), cols = E.cols, t = c.t;
    for (let j = 0; j < 3; j++) {
      const a = rand(0, TAU), sx = x + Math.cos(a) * 3, sz = z + Math.sin(a) * 3, tx = x + rand(-0.3, 0.3), tz = z + rand(-0.3, 0.3), d = j * 0.06, m = arrowMesh(1.8, cols[1]);
      m.visible = false; m.position.set(sx, 9, sz); m.lookAt(tx, y, tz); c.g.stage.scene.add(m); c.objs.push(m);
      c.span(t + d, t + d + 0.18, k => { m.visible = true; m.position.set(lerp(sx, tx, k), lerp(9, y, k), lerp(sz, tz, k)); });
      c.at(t + d + 0.18, () => { c.burstAt(T, 'bleed', { n: 4 }); c.fx.burst('hit', tx, y, tz, { cols, scale: 0.9 }); c.hitT(T); if (j === 0 && i % 2 === 0) c.sfx('arrow', 0.8, x, z); });
    }
    c.at(t + 0.3, () => { c.fx.ring({ x, z, r0: 0.3, r1: 2.2, dur: 0.35, cols }); c.light(x, z, cols[1], 6, 8, 0.3); });
  }
};

// ---------- the twenty-five films ----------
const SCRIPTS = {
  // Basic Sword: a pillar of holy light, a leap and a giant judgment strike
  heros_judgment(c) {
    const H = ELEM_COLS.holy; c.dur = 3.0; c.P.dark = 0.42; c.P.sat = 0.55;
    c.cam([[0, 0.55, 4.8, 1.0, 1.3, 40], [0.95, 0.3, 3.9, 0.45, 2.4, 47], [1.0, 0.85, 14, 10.5, 0, 40, 0, 1], [1.7, 0.7, 13, 9, 0, 42], [3.0, 0.6, 15, 10.5, 0, 40]]);
    c.slow(1.4, 1.55, 0.18);
    c.anim('raise', { dur: 1.0 }); c.sfx('ultcharge', 1);
    c.at(0.2, () => { c.fx.pillar({ x: c.x, z: c.z, r: 0.95, h: 18, dur: 1.0, col: H[1], rim: H[0] }); c.sfx('heal', 0.9); c.light(c.x, c.z, H[1], 9, 12, 1.0, 3); });
    c.span(0.2, 0.95, () => { if (Math.random() < 0.7) c.fx.burst('magic', c.x + rand(-1.2, 1.2), rand(0.2, 2.6), c.z + rand(-1.2, 1.2), { cols: H, n: 2 }); });
    c.at(0.95, () => { c.anim('jump', { dur: 0.5 }); c.sfx('whoosh', 1); c.fx.ring({ x: c.x, z: c.z, r0: 0.4, r1: 3, dur: 0.4, cols: H }); });
    c.span(0.95, 1.22, k => { c.B.y = 5.5 * (1 - (1 - k) * (1 - k)); });
    c.span(1.22, 1.4, k => { c.B.y = 5.5 * (1 - k * k); });
    c.at(1.2, () => { c.anim('slam', { dur: 0.36 }); c.fx.pillar({ x: c.x, z: c.z, r: 2.4, h: 22, dur: 0.45, col: H[1], rim: '#ffffff', a: 1.6 }); });
    c.at(1.4, () => {
      c.B.y = 0; c.impacts(3); c.flash(H[1], 0.75); c.shake(1.3); c.sfx('ultboom', 1.3); c.sfx('impact', 1);
      c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: c.r * 1.15, dur: 0.9, cols: H, a: 1.8 });
      c.fx.dome({ x: c.x, y: 0, z: c.z, r0: 1, r1: c.r * 0.8, dur: 0.7, col: H[1], rim: '#ffffff', squash: 0.5 });
      c.fx.burst('explosion', c.x, 0.3, c.z, { cols: H, scale: 2.2 }); c.fx.burst('dust', c.x, 0, c.z, { n: 20, scale: 2 });
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; c.fx.streak({ x: c.x, y: 0.35, z: c.z }, { x: c.x + Math.sin(a) * c.r, y: 0.35, z: c.z + Math.cos(a) * c.r }, { w: 0.8, cols: H, dur: 0.6 }); }
      c.light(c.x, c.z, H[1], 14, 26, 1.0);
      for (const T of c.tg) { c.hitT(T); c.elem(T, 'holy', 10); }
    });
    c.at(1.62, () => { for (const T of c.tg) c.fx.pillar({ x: T.e.x, z: T.e.z, r: 0.55, h: 9, dur: 0.7, col: H[1], rim: '#ffffff' }); c.sfx('nova', 0.8); for (const T of c.tg) c.hitT(T); });
    c.at(2.1, () => c.anim('cheer', { dur: 0.8 }));
  },
  // Greatsword: the bean grows into a burning giant and smashes the whole room
  colossus_strike(c) {
    const F = ELEM_COLS.fire; c.dur = 3.1; c.P.dark = 0.38; c.P.sat = 0.65; c.P.tint.set('#ffb070'); c.P.tintK = 0.2;
    const [ix, iz] = c.fwd(3.2);
    c.cam([[0, 1.25, 7, 1.1, 1.8, 40], [0.95, 1.4, 10.5, 2.0, 3.4, 45], [1.0, 2.45, 12, 3.8, 2.2, 40, 3, 1], [1.5, 2.6, 13, 4.5, 1.8, 42, 4], [1.6, 0.9, 16, 11, 0, 42, 3, 1], [3.1, 0.75, 18, 12.5, 0, 40, 3]]);
    c.slow(1.45, 1.6, 0.18);
    c.anim('charge', { dur: 0.95 }); c.sfx('ultcharge', 1); c.sfx('charge', 0.8);
    c.span(0, 0.95, k => { c.B.s = 1 + 1.3 * sm(k); if (Math.random() < 0.8) c.fx.burst('fire', c.x + rand(-1, 1) * c.B.s * 0.6, rand(0, 1.4) * c.B.s, c.z + rand(-1, 1) * c.B.s * 0.6, { n: 2 }); });
    c.at(0.3, () => { c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: 4, dur: 0.5, cols: F }); c.shake(0.4); c.sfx('slam', 0.5); });
    c.at(0.7, () => { c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: 5, dur: 0.5, cols: F }); c.shake(0.5); c.sfx('slam', 0.6); });
    c.at(0.95, () => { c.anim('heavy', { dur: 0.75 }); c.sfx('heavyslash', 1.2); });
    c.at(1.42, () => {
      c.impacts(3); c.flash('#ffb050', 0.8); c.shake(1.5); c.sfx('ultboom', 1.4); c.sfx('explode', 1.2, ix, iz);
      c.fx.ring({ x: ix, z: iz, r0: 0.8, r1: c.r * 1.1, dur: 1.0, cols: F, a: 1.8 }); c.fx.dome({ x: ix, y: 0, z: iz, r0: 1, r1: c.r * 0.75, dur: 0.8, col: F[1], rim: F[0], squash: 0.55 });
      c.fx.burst('explosion', ix, 0.4, iz, { cols: F, scale: 2.6 }); c.fx.burst('fire', ix, 0.4, iz, { n: 40, scale: 1.8 }); c.fx.burst('debris', ix, 0, iz, { n: 24, scale: 1.8 });
      for (let i = 0; i < 9; i++) { const a = c.yaw + (i - 4) * 0.34, pts = []; for (let s = 1.5; s < c.r; s += 1.1) pts.push([ix + Math.sin(a) * s, iz + Math.cos(a) * s]); c.fx.spikes({ pts, col: '#3a1a10', glow: '#ff6a1a', h: 1.5, r: 0.32, dur: 1.4, stagger: 0.02 }); }
      c.light(ix, iz, F[1], 16, 28, 1.2);
      for (const T of c.tg) { c.hitT(T); c.elem(T, 'fire', 12); }
    });
    c.span(1.7, 2.6, k => { c.B.s = 2.3 - 1.3 * sm(k); });
    c.span(1.45, 2.6, () => { if (Math.random() < 0.5) { const T = c.tg[(Math.random() * c.tg.length) | 0]; if (T) c.burstAt(T, 'fire', { n: 3 }); } });
  },
  // Katana: sheathe, vanish, the room fills with pink cuts, then one click and everything bursts
  blossom_storm(c) {
    const P = ['#ffffff', '#ff6fae', '#c2185b']; c.dur = 3.0; c.P.dark = 0.3; c.P.sat = 0.7;
    c.cam([[0, 0.65, 3.6, 1.1, 1.0, 38], [0.58, 0.45, 3.0, 0.9, 1.0, 33], [0.6, 0.35, 16, 11, 0, 42, 0, 1], [1.72, 0.6, 14.5, 9.5, 0, 42], [1.74, 2.65, 4.2, 1.4, 1.2, 40, 0, 1], [2.3, 2.5, 4.8, 1.6, 1.2, 42], [2.32, 0.7, 15, 10, 0, 42, 0, 1], [3.0, 0.75, 16, 10.5, 0, 40]]);
    c.slow(2.02, 2.16, 0.18);
    c.anim('iaido', { dur: 0.6, hold: true }); c.sfx('katana', 1);
    c.span(0, 0.6, () => { if (Math.random() < 0.8) c.fx.burst('petals', c.x + rand(-1.5, 1.5), rand(0.3, 2), c.z + rand(-1.5, 1.5), { n: 2 }); });
    c.at(0.6, () => { c.B.vis = false; c.flash('#ffffff', 0.4); c.sfx('dash', 1); c.fx.burst('petals', c.x, 1, c.z, { n: 30, scale: 1.4 }); c.P.sat = 0.06; c.P.dark = 0.45; });
    const n = Math.max(10, c.tg.length * 2), cuts = [];
    for (let i = 0; i < n; i++) { const T = c.tg[i % Math.max(1, c.tg.length)]; const cx = T ? T.e.x : c.x + rand(-c.r, c.r) * 0.6, cz = T ? T.e.z : c.z + rand(-c.r, c.r) * 0.6; cuts.push([cx, cz, rand(0, TAU), T]); }
    cuts.forEach(([x, z, a, T], i) => c.at(0.66 + i * (1.0 / n), () => {
      const L = 2.6 + Math.random() * 1.6;
      c.fx.streak({ x: x - Math.sin(a) * L, y: 0.9, z: z - Math.cos(a) * L }, { x: x + Math.sin(a) * L, y: 1.1, z: z + Math.cos(a) * L }, { w: 0.7, cols: P, dur: 0.45, a: 1.6 });
      if (T) { c.hitT(T, 0.8); c.burstAt(T, 'bleed', { n: 3 }); } if (i % 2 === 0) c.sfx('slash', 0.7, x, z);
    }));
    c.at(1.74, () => { c.B.vis = true; c.anim('cross', { dur: 0.5, hold: true }); c.sfx('katana', 1.2); c.P.sat = 0.45; c.P.dark = 0.35; });
    c.at(2.02, () => {
      c.impacts(3); c.flash(P[1], 0.7); c.shake(1.2); c.sfx('ultboom', 1.2); c.sfx('heavyslash', 1);
      for (const T of c.tg) { c.hitT(T); c.elem(T, 'bleed', 10); c.burstAt(T, 'petals', { n: 10 }); const a = rand(0, TAU); for (const s of [0, Math.PI / 2]) c.fx.streak({ x: T.e.x - Math.sin(a + s) * 2, y: 1, z: T.e.z - Math.cos(a + s) * 2 }, { x: T.e.x + Math.sin(a + s) * 2, y: 1, z: T.e.z + Math.cos(a + s) * 2 }, { w: 1, cols: P, dur: 0.5, a: 2 }); }
      c.fx.ring({ x: c.x, z: c.z, r0: 1, r1: c.r, dur: 0.8, cols: P }); c.light(c.x, c.z, P[1], 12, 24, 0.8);
    });
    c.span(2.05, 3.0, () => { if (Math.random() < 0.6) c.fx.burst('petals', c.x + rand(-c.r, c.r) * 0.7, rand(1, 4), c.z + rand(-c.r, c.r) * 0.7, { n: 2 }); });
  },
  // Dual Daggers: shadow clones dance through every pea, then a poison explosion
  assassins_dance(c) {
    const Pn = ELEM_COLS.poison; c.dur = 3.0; c.P.dark = 0.4; c.P.sat = 0.55; c.P.tint.set('#b0ffa0'); c.P.tintK = 0.15;
    c.cam([[0, 0.8, 6.5, 2.6, 1.0, 42], [1.0, 1.6, 8, 3.5, 0.9, 44], [2.0, 2.5, 9, 4.5, 0.8, 44], [3.0, 2.9, 11, 6, 0.6, 42]]);
    c.slow(2.06, 2.2, 0.2);
    c.anim('cross', { dur: 0.45 }); c.sfx('poof', 1); c.fx.burst('smoke', c.x, 0.6, c.z, { n: 16, scale: 1.4 }); c.fx.burst('poison', c.x, 0.6, c.z, { n: 14 });
    const dancers = [];
    c.at(0.25, () => { for (let i = 0; i < 4; i++) { const o = c.clone('#16240f', 0.55), a = c.yaw + i / 4 * TAU + 0.6; o.x = c.x + Math.sin(a) * 1.6; o.z = c.z + Math.cos(a) * 1.6; o.yaw = a; dancers.push(o); c.fx.burst('smoke', o.x, 0.5, o.z, { n: 6 }); } c.sfx('poof', 0.8); });
    // every target gets visited by a dancer: a dash, a flurry of cuts, next one
    const order = c.tg.length ? c.tg : [];
    c.at(0.35, () => {
      const all = [{ me: true }, ...dancers];
      order.forEach((T, i) => {
        const d = all[i % all.length], t0 = 0.35 + Math.floor(i / all.length) * 0.3 + (i % all.length) * 0.04;
        c.at(t0, () => {
          const o = d.me ? null : d, sx = d.me ? c.B.x : o.x, sz = d.me ? c.B.z : o.z, a = Math.atan2(T.e.x - sx, T.e.z - sz), tx = T.e.x - Math.sin(a) * 0.9, tz = T.e.z - Math.cos(a) * 0.9;
          c.fx.streak({ x: sx, y: 0.8, z: sz }, { x: tx, y: 0.8, z: tz }, { w: 0.6, cols: Pn, dur: 0.3 });
          if (d.me) { c.B.x = tx; c.B.z = tz; c.B.yaw = a; c.anim('flurry', { dur: 0.26 }); } else { o.x = tx; o.z = tz; o.yaw = a; o.b.play('flurry', { dur: 0.26 }); }
          c.hitT(T); c.burstAt(T, 'poison', { n: 5 }); c.burstAt(T, 'hit', { cols: Pn }); c.sfx('dagger', 0.6, T.e.x, T.e.z);
        });
      });
    });
    c.at(1.85, () => { c.B.x = c.x; c.B.z = c.z; c.B.yaw = c.yaw; for (const [i, o] of dancers.entries()) { const a = c.yaw + i / 4 * TAU + 0.6; o.x = c.x + Math.sin(a) * 1.4; o.z = c.z + Math.cos(a) * 1.4; o.yaw = a + Math.PI; o.b.play('cross', { dur: 0.3 }); } c.anim('cross', { dur: 0.3 }); c.sfx('dash', 1); });
    c.at(2.05, () => {
      c.impacts(2); c.flash(Pn[1], 0.6); c.shake(1.2); c.sfx('ultboom', 1.2); c.sfx('explode', 1);
      c.fx.dome({ x: c.x, y: 0, z: c.z, r0: 1, r1: c.r * 0.9, dur: 0.9, col: Pn[1], rim: Pn[0], squash: 0.6 }); c.fx.ring({ x: c.x, z: c.z, r0: 1, r1: c.r * 1.1, dur: 0.8, cols: Pn });
      c.fx.burst('poison', c.x, 0.5, c.z, { n: 40, scale: 2 }); c.fx.burst('smoke', c.x, 0.5, c.z, { n: 20, scale: 2 });
      for (const T of c.tg) { c.hitT(T); c.elem(T, 'poison', 10); }
      for (const o of dancers) { c.fx.burst('smoke', o.x, 0.6, o.z, { n: 8 }); o.vis = false; }
      c.light(c.x, c.z, Pn[1], 12, 24, 0.9);
    });
  },
  // Battle Axe: a blood-red tornado lifts every pea into the air, then slams them all down
  blood_tornado(c) {
    const Bl = ELEM_COLS.bleed; c.dur = 3.1; c.P.dark = 0.35; c.P.sat = 0.6; c.P.tint.set('#ffb0b0'); c.P.tintK = 0.15;
    c.cam([[0, 0.3, 9, 2.6, 1.6, 44], [1.0, 1.6, 10, 3.6, 2.2, 46], [2.0, 3.0, 10.5, 4.8, 2.0, 46], [2.05, 0.8, 15, 10, 0, 42, 0, 1], [3.1, 0.7, 16, 11, 0, 40]]);
    c.slow(2.22, 2.36, 0.2);
    for (let i = 0; i < 6; i++) c.at(i * 0.33, () => { c.anim('spin', { dur: 0.33 }); c.sfx('whirr', 0.8); });
    c.span(0.1, 2.05, (k, dt) => {
      c.B.yaw += dt * 14;
      if (Math.random() < 0.9) { const h = rand(0.3, 6), a = rand(0, TAU), r = 1 + h * 0.5; c.fx.spawn({ x: c.x + Math.cos(a) * r, y: h, z: c.z + Math.sin(a) * r, vx: -Math.sin(a) * 6, vy: 2, vz: Math.cos(a) * 6, life: 0.5, s0: 0.35, s1: 0.05, col: Math.random() < 0.5 ? Bl[1] : Bl[2], add: true }); }
    });
    for (let i = 0; i < 16; i++) c.at(0.12 + i * 0.12, () => { const h = 0.5 + (i % 5) * 1.1; const m = c.fx.arc({ x: c.x, y: h, z: c.z, yaw: c.yaw + i * 1.3, span: Math.PI * 1.3, r0: 0.6 + h * 0.35, r1: 1.4 + h * 0.5, dur: 0.35, cols: Bl, a: 1.4 }); m.rotation.x = 0; });
    // peas get pulled into an orbit around the bean
    c.span(0.3, 2.0, (k) => {
      const t = c.t;
      for (const T of c.tg) { const ang = T.i * 2.4 + t * (5 + (T.i % 3)), r = 2.4 + (T.i % 3) * 0.8, kk = sm(clamp(k * 3, 0, 1)); T.e.x = lerp(T.x, c.x + Math.cos(ang) * r, kk); T.e.z = lerp(T.z, c.z + Math.sin(ang) * r, kk); T.e.y = lerp(T.y, 1.5 + (T.i % 4) * 0.7, kk); T.e.rot += 0.3; if (Math.random() < 0.06) { c.hitT(T, 0.7); c.burstAt(T, 'bleed', { n: 2 }); } }
    });
    c.at(2.05, () => { c.anim('slam', { dur: 0.4 }); c.sfx('whoosh', 1); });
    c.span(2.05, 2.22, (k) => { c.B.y = 2.5 * Math.sin(k * Math.PI); for (const T of c.tg) { T.e.y = lerp(T.e.y, T.y, k); T.e.x = lerp(T.e.x, T.x, k); T.e.z = lerp(T.e.z, T.z, k); } });
    c.at(2.22, () => {
      c.B.y = 0; c.impacts(3); c.flash(Bl[1], 0.7); c.shake(1.4); c.sfx('ultboom', 1.3); c.sfx('bslam', 1);
      c.fx.ring({ x: c.x, z: c.z, r0: 1, r1: c.r * 1.1, dur: 0.9, cols: Bl, a: 1.8 }); c.fx.dome({ x: c.x, y: 0, z: c.z, r0: 1, r1: c.r * 0.7, dur: 0.7, col: Bl[1], rim: Bl[0], squash: 0.5 });
      c.fx.burst('debris', c.x, 0, c.z, { n: 20, scale: 1.6 }); c.fx.burst('dust', c.x, 0, c.z, { n: 20, scale: 2 });
      for (const T of c.tg) { T.e.x = T.x; T.e.z = T.z; T.e.y = T.y; c.hitT(T); c.elem(T, 'bleed', 12); c.fx.burst('dust', T.x, 0, T.z, { n: 5 }); }
      c.light(c.x, c.z, Bl[1], 12, 24, 0.9);
    });
  },
  // Spear: a leap into the storm and a descent like a lightning bolt, chaining to every pea
  thunder_descent(c) {
    const S = ELEM_COLS.shock; c.dur = 3.0; c.P.dark = 0.5; c.P.sat = 0.5; c.P.tint.set('#a8c8ff'); c.P.tintK = 0.25;
    c.cam([[0, 0.7, 7, 1.2, 1.6, 44], [0.62, 0.7, 7, 0.8, 4.5, 48], [1.12, 0.8, 9, 1.0, 9.5, 50], [1.14, 0.45, 13, 12.5, 0, 46, 0, 1], [3.0, 0.55, 14, 12, 0, 44]]);
    c.slow(1.4, 1.55, 0.18);
    c.anim('raise', { dur: 0.6 }); c.sfx('thunder', 0.8);
    c.span(0, 1.35, () => { if (Math.random() < 0.12) { const x = c.x + rand(-c.r, c.r), z = c.z + rand(-c.r, c.r); c.fx.bolt({ x: x + rand(-2, 2), y: 18, z: z + rand(-2, 2) }, { x, y: 0, z }, { cols: S, w: 0.5, dur: 0.18 }); c.flash('#ffffff', 0.25); c.sfx('zap', 0.5, x, z); c.light(x, z, S[1], 8, 14, 0.2); } if (Math.random() < 0.6) c.fx.burst('shock', c.B.x + rand(-0.7, 0.7), c.B.y + rand(0.5, 2), c.B.z + rand(-0.7, 0.7), { n: 1 }); });
    c.at(0.62, () => { c.anim('jump', { dur: 0.6 }); c.sfx('whoosh', 1); c.fx.ring({ x: c.x, z: c.z, r0: 0.4, r1: 3, dur: 0.4, cols: S }); });
    c.span(0.62, 1.12, k => { c.B.y = 10 * (1 - (1 - k) * (1 - k)); });
    c.at(1.25, () => { c.anim('thrust', { dur: 0.3 }); c.fx.bolt({ x: c.x, y: 26, z: c.z }, { x: c.x, y: 0, z: c.z }, { cols: S, w: 1.4, dur: 0.4 }); c.fx.pillar({ x: c.x, z: c.z, r: 1.4, h: 24, dur: 0.5, col: S[1], rim: '#ffffff', a: 1.5 }); c.sfx('thunder', 1.2); });
    c.span(1.25, 1.4, k => { c.B.y = 10 * (1 - k); });
    c.at(1.4, () => {
      c.B.y = 0; c.impacts(3); c.flash('#e8f4ff', 0.85); c.shake(1.4); c.sfx('ultboom', 1.3); c.sfx('zap', 1);
      c.fx.dome({ x: c.x, y: 0, z: c.z, r0: 1, r1: c.r * 0.7, dur: 0.6, col: S[1], rim: '#ffffff', squash: 0.6 }); c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: c.r * 1.1, dur: 0.8, cols: S, a: 1.8 });
      c.fx.burst('shock', c.x, 0.5, c.z, { n: 30, scale: 2 }); c.fx.burst('debris', c.x, 0, c.z, { n: 16 });
      for (const T of c.tg) { c.fx.bolt({ x: c.x, y: 1, z: c.z }, { x: T.e.x, y: c.ty(T), z: T.e.z }, { cols: S, w: 0.4, dur: 0.35 }); c.hitT(T); c.elem(T, 'shock', 8); }
      c.light(c.x, c.z, S[1], 16, 28, 1.0);
    });
    c.span(1.6, 2.8, () => { if (Math.random() < 0.25 && c.tg.length > 1) { const a = c.tg[(Math.random() * c.tg.length) | 0], b = c.tg[(Math.random() * c.tg.length) | 0]; if (a !== b) { c.fx.bolt({ x: a.e.x, y: 1, z: a.e.z }, { x: b.e.x, y: 1, z: b.e.z }, { cols: S, w: 0.25, dur: 0.15 }); c.hitT(a, 0.5); c.hitT(b, 0.5); } } });
  },
  // War Hammer: a spinning leap and a slam that breaks the floor in three shockwaves and throws peas into the air
  worldbreaker(c) {
    const E = ['#ffffff', '#ffd23a', '#ff7a1a']; c.dur = 3.1; c.P.dark = 0.35; c.P.sat = 0.6;
    c.cam([[0, 1.0, 8, 0.8, 1.5, 44], [0.55, 1.05, 8.5, 0.9, 2.2, 46], [1.05, 1.15, 9.5, 1.0, 5.0, 48], [1.08, 0.5, 14, 13, 0, 44, 0, 1], [3.1, 0.65, 16, 13.5, 0, 42]]);
    c.slow(1.3, 1.45, 0.2);
    c.anim('twirl', { dur: 0.55 }); c.sfx('whirr', 1);
    c.span(0, 0.55, () => { if (Math.random() < 0.7) c.fx.burst('dust', c.x + rand(-1.5, 1.5), 0, c.z + rand(-1.5, 1.5), { n: 2 }); });
    c.at(0.55, () => { c.anim('jump', { dur: 0.75 }); c.sfx('whoosh', 1); c.fx.ring({ x: c.x, z: c.z, r0: 0.4, r1: 3.5, dur: 0.4, cols: E }); });
    c.span(0.55, 1.05, (k, dt) => { c.B.y = 6 * (1 - (1 - k) * (1 - k)); c.B.yaw += dt * 16; });
    c.at(1.1, () => { c.anim('slam', { dur: 0.3 }); c.B.yaw = c.yaw; });
    c.span(1.1, 1.3, k => { c.B.y = 6 * (1 - k * k); });
    const wave = (i, r) => c.at(1.3 + i * 0.16, () => {
      if (i === 0) { c.impacts(3); c.flash('#fff0c0', 0.8); c.sfx('ultboom', 1.4); }
      c.shake(1.3 - i * 0.2); c.sfx('bslam', 1.1 - i * 0.2);
      c.fx.ring({ x: c.x, z: c.z, r0: r * 0.3, r1: r, dur: 0.6, cols: E, a: 1.8 }); c.fx.burst('debris', c.x, 0, c.z, { n: 14, scale: 1.6 }); c.fx.burst('dust', c.x, 0, c.z, { n: 16, scale: 2 });
      const pts = []; for (let j = 0; j < 10 + i * 6; j++) { const a = j / (10 + i * 6) * TAU + i; pts.push([c.x + Math.cos(a) * r * 0.85, c.z + Math.sin(a) * r * 0.85]); }
      c.fx.spikes({ pts, col: '#6a5a4a', glow: i === 2 ? '#ff7a1a' : undefined, h: 1.4 + i * 0.3, r: 0.4, dur: 1.4, stagger: 0.01 });
      c.light(c.x, c.z, E[1], 12 - i * 2, 20 + i * 4, 0.6);
      for (const T of c.tg) if (T.d < r && T.d >= (i ? [0, 4, 8][i] : 0)) { c.hitT(T); c.elem(T, 'fire', 6); T.vy = 9 + Math.random() * 3; }
    });
    wave(0, 4.5); wave(1, 8.5); wave(2, c.r * 1.05);
    // launched peas fly up and fall back to where they stood
    c.span(1.3, 2.7, (k, dt) => { for (const T of c.tg) if (T.vy !== undefined) { T.vy -= 22 * dt; T.e.y = Math.max(T.y, (T.e.y || 0) + T.vy * dt); T.e.rot += dt * 4; if (T.e.y <= T.y && T.vy < 0) { T.vy = undefined; c.fx.burst('dust', T.e.x, 0, T.e.z, { n: 4 }); } } });
  },
  // Scythe: an eclipse rises, souls are torn out of the peas and one huge reap cuts the whole room
  grim_eclipse(c) {
    const V = ELEM_COLS.void; c.dur = 3.0; c.P.dark = 0.6; c.P.sat = 0.4; c.P.tint.set('#c8a0ff'); c.P.tintK = 0.3;
    const [ex, ez] = c.fwd(-6); let moon = null;
    c.cam([[0, 2.7, 6, 0.6, 3.0, 46], [1.25, 2.85, 7, 0.5, 4.6, 50], [1.3, 0.6, 15, 10, 0, 42, 0, 1], [3.0, 0.75, 16, 10.5, 0, 40]]);
    c.slow(1.55, 1.7, 0.18);
    c.anim('raise', { dur: 0.8 }); c.sfx('void', 1); c.sfx('ultcharge', 0.8);
    c.at(0.05, () => { moon = c.fx.orb({ x: ex, y: 2, z: ez, r: 2.6, col: '#0a0012', rim: V[1], dur: 1.7, a: 1.4 }); });
    c.span(0.05, 1.5, k => { if (moon) moon.position.set(ex, 2 + 6 * sm(Math.min(1, k * 1.4)), ez); if (Math.random() < 0.5) c.fx.burst('magic', ex + rand(-3, 3), 8 + rand(-2, 2), ez + rand(-3, 3), { cols: V, n: 2 }); });
    for (const T of c.tg) c.at(0.4 + T.i * (0.8 / Math.max(1, c.tg.length)), () => { c.burstAt(T, 'souls', { n: 6 }); c.hitT(T, 0.8); c.fx.streak({ x: T.e.x, y: c.ty(T), z: T.e.z }, { x: ex, y: 8, z: ez }, { w: 0.5, cols: V, dur: 0.5 }); c.sfx('souls', 0.5, T.e.x, T.e.z); });
    c.at(1.4, () => { c.anim('reap', { dur: 0.5 }); c.sfx('scythe', 1.2); c.sfx('heavyslash', 1); });
    c.at(1.52, () => {
      const m = c.fx.arc({ x: c.x, y: 0.9, z: c.z, yaw: c.yaw, span: TAU * 0.98, r0: 1, r1: c.r * 1.05, dur: 0.6, cols: V, a: 1.8 }); m.rotation.x = 0;
    });
    c.at(1.56, () => {
      c.impacts(3); c.flash(V[1], 0.6); c.shake(1.2); c.sfx('ultboom', 1.3);
      c.fx.dome({ x: ex, y: 8, z: ez, r0: 2.6, r1: 7, dur: 0.6, col: V[1], rim: '#ffffff' }); c.fx.ring({ x: c.x, z: c.z, r0: 1, r1: c.r * 1.1, dur: 0.8, cols: V });
      for (const T of c.tg) { c.hitT(T); c.elem(T, 'void', 10); c.burstAt(T, 'souls', { n: 6 }); }
      c.light(c.x, c.z, V[1], 14, 26, 1.0);
    });
  },
  // Crystal Sword: the cave freezes solid, every pea is locked in ice, one cut shatters it all
  absolute_zero(c) {
    const I = ELEM_COLS.ice; c.dur = 3.1; c.P.dark = 0.25; c.P.sat = 0.55; c.P.tint.set('#b8e8ff'); c.P.tintK = 0.3;
    c.cam([[0, 0.45, 9, 3.4, 1.0, 42], [1.6, 1.35, 11, 5, 0.8, 42], [1.62, 0.5, 3.9, 1.2, 1.3, 40, 0, 1], [2.1, 0.4, 3.6, 1.1, 1.4, 38], [2.12, 0.9, 14, 9.5, 0, 42, 0, 1], [3.1, 0.8, 15, 10, 0, 40]]);
    c.slow(2.14, 2.28, 0.2);
    c.anim('plant', { dur: 0.6 }); c.sfx('freeze', 1);
    c.at(0.1, () => { c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: c.r * 1.1, dur: 1.0, cols: I, a: 1.2 }); c.fx.disc({ x: c.x, z: c.z, r: c.r, dur: 1.6, col: I[1], a: 0.35 }); });
    for (const T of c.tg) c.at(0.15 + (T.d / c.r) * 0.9, () => {
      c.hitT(T, 0.6); if (T.e.tint) T.e.tint.splice(0, 4, 0.78, 0.95, 1, 0.85);
      const pts = []; for (let j = 0; j < 5; j++) { const a = j / 5 * TAU + T.i; pts.push([T.e.x + Math.cos(a) * 0.55 * (T.e.scale || 1), T.e.z + Math.sin(a) * 0.55 * (T.e.scale || 1)]); }
      c.fx.spikes({ pts, col: '#cfefff', glow: '#7ad8ff', h: 1.6 * (T.e.scale || 1), r: 0.3, dur: 2.6 - T.d / c.r, stagger: 0.02 }); c.burstAt(T, 'ice', { n: 6 }); c.sfx('ice', 0.5, T.e.x, T.e.z);
    });
    c.span(0, 1.6, () => { if (Math.random() < 0.6) c.fx.burst('ice', c.x + rand(-c.r, c.r) * 0.8, rand(0.2, 3), c.z + rand(-c.r, c.r) * 0.8, { n: 1 }); });
    c.at(1.62, () => { c.anim('raise', { dur: 0.45, hold: true }); c.sfx('charge', 0.8); c.fx.burst('ice', c.x, 2.2, c.z, { n: 12 }); });
    c.at(2.05, () => { c.anim('slashV', { dur: 0.3 }); c.sfx('heavyslash', 1); });
    c.at(2.14, () => {
      c.impacts(3); c.flash('#ffffff', 0.85); c.shake(1.3); c.sfx('shatter', 1.4); c.sfx('ultboom', 1.2);
      c.fx.ring({ x: c.x, z: c.z, r0: 1, r1: c.r * 1.1, dur: 0.8, cols: I, a: 1.6 });
      for (const T of c.tg) { c.hitT(T); c.elem(T, 'ice', 16); if (T.e.tint) T.e.tint.splice(0, 4, 0.78, 0.95, 1, 0.5); }
      c.light(c.x, c.z, I[1], 14, 26, 1.0);
    });
  },
  // Energy Blade: a black hole drags the peas into a line, and one slash splits the cave in two
  event_horizon(c) {
    const E = c.cols, C2 = ['#ffffff', '#3ff0ff', '#2a5bff']; c.dur = 3.0; c.P.dark = 0.5; c.P.sat = 0.5;
    const [hx, hz] = c.fwd(10); let hole = null, core = null;
    c.cam([[0, 3.0, 5, 2, 1.2, 44, 6], [1.25, 2.9, 4.6, 1.7, 1.2, 46, 8], [1.3, 1.57, 14, 4, 1, 46, 7, 1], [3.0, 1.5, 15.5, 4.6, 1, 44, 7]]);
    c.slow(1.55, 1.7, 0.18);
    c.anim('charge', { dur: 1.2 }); c.sfx('energy', 1); c.sfx('ultcharge', 0.8);
    c.at(0.05, () => { core = c.fx.orb({ x: c.x, y: 1.2, z: c.z, r: 0.2, col: E[1], rim: C2[1], dur: 1.45, a: 1.5 }); });
    c.span(0.05, 1.45, k => { if (core) { const [px, pz] = c.fwd(0.9); core.position.set(px, 1.3, pz); core.scale.setScalar(0.2 + k * 1.0); } if (Math.random() < 0.7) { const a = rand(0, TAU), r = rand(1.5, 3); c.fx.spawn({ x: c.x + Math.cos(a) * r, y: rand(0.5, 2.2), z: c.z + Math.sin(a) * r, vx: -Math.cos(a) * 5, vy: 0, vz: -Math.sin(a) * 5, life: 0.4, s0: 0.2, s1: 0.04, col: Math.random() < 0.5 ? E[1] : C2[1], add: true }); } });
    c.at(0.55, () => { hole = c.fx.orb({ x: hx, y: 1.6, z: hz, r: 0.2, col: '#05000a', rim: E[1], dur: 1.2, a: 1.6 }); c.sfx('vortex', 1, hx, hz); });
    c.span(0.55, 1.5, k => {
      if (hole) hole.scale.setScalar(0.2 + 1.7 * sm(k));
      if (Math.random() < 0.3) c.fx.ring({ x: hx, z: hz, y: 1.6, r0: 4, r1: 0.5, dur: 0.4, cols: [E[0], E[1], '#20002a'], flash: false });
      for (const T of c.tg) { const dx = T.x - c.x, dz = T.z - c.z, f = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw), s = dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw), kk = sm(k) * 0.75; const s2 = s * (1 - kk); T.e.x = c.x + Math.sin(c.yaw) * f + Math.cos(c.yaw) * s2; T.e.z = c.z + Math.cos(c.yaw) * f - Math.sin(c.yaw) * s2; if (Math.random() < 0.05) c.hitT(T, 0.5); }
    });
    c.at(1.42, () => { c.anim('slashH', { dur: 0.3 }); c.sfx('heavyslash', 1.2); });
    c.at(1.55, () => {
      c.impacts(3); c.flash('#ffffff', 0.9); c.shake(1.4); c.sfx('ultboom', 1.4); c.sfx('energy', 1); c.P.aberr = 0.012;
      const [ax, az] = c.fwd(0.5), [bx, bz] = c.fwd(c.r + 2);
      c.fx.streak({ x: ax, y: 1, z: az }, { x: bx, y: 1, z: bz }, { w: 3.4, cols: E, dur: 0.7, a: 2 }); c.fx.streak({ x: ax, y: 1.05, z: az }, { x: bx, y: 1.05, z: bz }, { w: 1.4, cols: C2, dur: 0.6, a: 2 });
      c.fx.dome({ x: hx, y: 1.6, z: hz, r0: 1, r1: 7, dur: 0.7, col: E[1], rim: '#ffffff' }); c.fx.ring({ x: hx, z: hz, r0: 1, r1: 10, dur: 0.8, cols: E });
      for (const T of c.tg) { c.hitT(T); c.elem(T, 'void', 10); }
      c.light(hx, hz, E[1], 16, 28, 1.0);
    });
    c.span(1.58, 2.1, k => { c.P.aberr = 0.012 * (1 - k); for (const T of c.tg) { T.e.x = lerp(T.e.x, T.x, k); T.e.z = lerp(T.e.z, T.z, k); } });
  },
  // Frostblade: a blizzard swallows the room, giant icicles crash down on every pea, one cut shatters them all
  eternal_winter(c) {
    const I = ['#ffffff', '#9fe8ff', '#3a7bd8']; c.dur = 3.2; c.P.dark = 0.3; c.P.sat = 0.5; c.P.tint.set('#bfe4ff'); c.P.tintK = 0.32;
    c.cam([[0, 0.6, 4.4, 1.0, 1.5, 40], [0.7, 0.5, 4.0, 0.8, 2.4, 46], [0.72, 0.8, 15, 11, 0, 44, 0, 1], [1.95, 1.1, 14, 10, 0, 42], [1.97, 0.9, 4.2, 1.2, 1.2, 40, 0, 1], [2.36, 0.75, 4.6, 1.4, 1.2, 42], [2.38, 0.75, 15, 10.5, 0, 42, 0, 1], [3.2, 0.7, 16, 11, 0, 40]]);
    c.slow(2.38, 2.52, 0.18);
    c.anim('raise', { dur: 0.7, hold: true }); c.sfx('freeze', 1); c.sfx('ultcharge', 0.8);
    // frost swirls up around the bean, then the blizzard blows across the whole area
    c.span(0, 0.7, k => { for (let i = 0; i < 2; i++) { const a = c.t * 9 + i * Math.PI, r = 1.4 - k * 0.6; c.fx.spawn({ x: c.x + Math.cos(a) * r, y: 0.2 + k * 2.6 + rand(0, 0.4), z: c.z + Math.sin(a) * r, vx: -Math.sin(a) * 2, vy: 2, vz: Math.cos(a) * 2, life: 0.5, s0: 0.22, s1: 0.04, col: i ? I[1] : '#ffffff', f: PF.snow }); } });
    const wx = Math.cos(c.yaw) * 9, wz = -Math.sin(c.yaw) * 9;
    c.span(0.35, 3.2, () => { for (let i = 0; i < 3; i++) c.fx.spawn({ x: c.x + rand(-c.r, c.r) - wx * 0.4, y: rand(0.3, 6), z: c.z + rand(-c.r, c.r) - wz * 0.4, vx: wx + rand(-2, 2), vy: rand(-2.5, -0.5), vz: wz + rand(-2, 2), life: rand(0.7, 1.1), s0: rand(0.1, 0.2), s1: 0.06, col: '#ffffff', a: 0.9, f: PF.snow, add: false, vr: rand(-4, 4) }); });
    c.at(0.72, () => { c.fx.disc({ x: c.x, z: c.z, r: c.r, dur: 2.4, col: I[1], a: 0.25 }); c.sfx('whoosh', 1); });
    // one giant icicle falls on every pea
    const icicles = [], mat = T('#d6f4ff', { emissive: '#3a8aff', ei: 0.45 }), n = Math.max(1, c.tg.length);
    for (const Tg of c.tg) {
      const t0 = 0.8 + (Tg.i / n) * 1.0, s = 0.9 * (Tg.e.scale || 1);
      c.at(t0, () => {
        const g = new THREE.Group(), main = new THREE.Mesh(CONEG, mat); main.scale.set(0.42 * s, 3.0 * s, 0.42 * s); main.rotation.x = Math.PI; g.add(main);
        for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(CONEG, mat), a = k / 3 * TAU; m.scale.set(0.2 * s, 1.5 * s, 0.2 * s); m.rotation.set(Math.PI + 0.25 * Math.cos(a), 0, 0.25 * Math.sin(a)); m.position.set(Math.cos(a) * 0.3 * s, 0.4 * s, Math.sin(a) * 0.3 * s); g.add(m); }
        g.position.set(Tg.e.x, 14, Tg.e.z); c.g.stage.scene.add(g); c.objs.push(g); icicles.push(g);
        const land = c.ty(Tg) + 0.6 * s;
        c.span(t0, t0 + 0.2, k => { g.position.y = lerp(14, land, k * k); });
        c.at(t0 + 0.2, () => { c.hitT(Tg); c.elem(Tg, 'ice', 6); c.fx.ring({ x: Tg.e.x, z: Tg.e.z, r0: 0.3, r1: 2.2, dur: 0.4, cols: I }); c.burstAt(Tg, 'dust', { n: 4, col: '#e8f6ff' }); if (Tg.i % 2 === 0) c.sfx('ice', 0.6, Tg.e.x, Tg.e.z); c.shake(0.25); if (Tg.e.tint) Tg.e.tint.splice(0, 4, 0.78, 0.95, 1, 0.7); });
      });
    }
    if (!c.tg.length) for (let k = 0; k < 5; k++) c.at(0.9 + k * 0.18, () => { const x = c.x + rand(-c.r, c.r) * 0.6, z = c.z + rand(-c.r, c.r) * 0.6; c.fx.spikes({ pts: [[x, z]], col: '#d6f4ff', glow: '#6ad8ff', h: 2.4, r: 0.5, dur: 1.6 }); c.fx.burst('ice', x, 0.5, z, { n: 8 }); });
    // a freezing cut shatters everything
    c.at(1.97, () => { c.anim('charge', { dur: 0.35, hold: true }); c.sfx('charge', 0.8); c.fx.burst('ice', c.x, 1, c.z, { n: 10 }); });
    c.at(2.28, () => { c.anim('slashH', { dur: 0.3 }); c.sfx('heavyslash', 1.1); });
    c.at(2.38, () => {
      c.impacts(3); c.flash('#ffffff', 0.85); c.shake(1.3); c.sfx('shatter', 1.4); c.sfx('ultboom', 1.2);
      c.fx.ring({ x: c.x, z: c.z, r0: 1, r1: c.r * 1.1, dur: 0.8, cols: I, a: 1.6 }); c.fx.dome({ x: c.x, y: 0, z: c.z, r0: 1, r1: c.r * 0.8, dur: 0.6, col: I[1], rim: '#ffffff', squash: 0.4 });
      const m = c.fx.arc({ x: c.x, y: 0.9, z: c.z, yaw: c.yaw, span: TAU * 0.98, r0: 1, r1: c.r, dur: 0.5, cols: I, a: 1.6 }); m.rotation.x = 0;
      for (const g of icicles) { c.fx.burst('ice', g.position.x, 1, g.position.z, { n: 14, scale: 1.4 }); g.visible = false; }
      for (const Tg of c.tg) { c.hitT(Tg); c.elem(Tg, 'ice', 12); }
      c.light(c.x, c.z, I[1], 14, 26, 1.0);
    });
  },
  // Thunder Maul: a storm cloud swells over the room, lightning hits every pea again and again, then a thunder slam
  raging_storm(c) {
    const S = ELEM_COLS.shock, cy = 10; c.dur = 3.2; c.P.dark = 0.55; c.P.sat = 0.45; c.P.tint.set('#a8b8ff'); c.P.tintK = 0.28;
    c.cam([[0, 0.72, 4.6, 1.1, 1.5, 44], [0.85, 0.6, 5.6, 0.5, 4.2, 54], [0.88, 0.6, 16, 11.5, 0, 46, 0, 1], [2.0, 1.0, 15, 10.5, 0, 44], [2.02, 1.2, 8.5, 1.2, 3.3, 54, 0, 1], [2.46, 1.1, 9, 1.5, 2.3, 50], [2.48, 0.6, 15, 10.5, 0, 42, 0, 1], [3.2, 0.55, 16, 11, 0, 40]]);
    c.slow(2.48, 2.62, 0.2);
    c.anim('twirl', { dur: 0.55, onEnd: () => c.anim('raise', { dur: 0.4, hold: true }) }); c.sfx('whirr', 1); c.sfx('ultcharge', 0.8);
    // the storm cloud: dark puffs that swell over the area
    const cloud = new THREE.Group(), cm = T('#3c4262', { emissive: '#141a3a', ei: 1 }), flick = G('#c4d2ff'), puffs = [];
    for (let i = 0; i < 10; i++) { const a = i / 9 * TAU, r = i ? c.r * 0.42 : 0, m = new THREE.Mesh(SPHG, cm); m.position.set(Math.cos(a) * r, rand(-0.4, 0.4), Math.sin(a) * r); m.userData.s = i ? rand(2.6, 3.6) : 4.2; m.scale.setScalar(0.01); cloud.add(m); puffs.push(m); }
    cloud.position.set(c.x, cy, c.z); c.g.stage.scene.add(cloud); c.objs.push(cloud);
    c.span(0.1, 0.9, k => { for (const m of puffs) m.scale.set(m.userData.s * sm(k), m.userData.s * 0.45 * sm(k), m.userData.s * sm(k)); });
    // lightning flickers inside the cloud
    c.span(0.1, 3.2, (k, dt) => {
      cloud.rotation.y += dt * 0.3;
      for (const m of puffs) if (m.userData.ft > 0 && (m.userData.ft -= dt) <= 0) m.material = cm;
      if (c.t > 0.4 && c.t < 2.6 && Math.random() < 0.2) { const m = puffs[(Math.random() * puffs.length) | 0]; m.material = flick; m.userData.ft = rand(0.04, 0.09); }
    });
    c.span(0.3, 2.4, () => { if (Math.random() < 0.15) { const a = rand(0, TAU), r = rand(0, c.r * 0.5); c.light(c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, '#bfd0ff', 6, 14, 0.12, cy - 1); } });
    // lightning hits every pea, twice
    const n = Math.max(1, c.tg.length);
    for (let rep = 0; rep < 2; rep++) for (const Tg of c.tg) c.at(0.95 + rep * 0.5 + (Tg.i / n) * 0.45, () => {
      c.fx.bolt({ x: c.x + rand(-3, 3), y: cy - 0.5, z: c.z + rand(-3, 3) }, { x: Tg.e.x, y: c.ty(Tg), z: Tg.e.z }, { cols: S, w: 0.45, dur: 0.22 });
      c.hitT(Tg); c.elem(Tg, 'shock', 4); if (Tg.i % 3 === 0) c.sfx('thunder', 0.5, Tg.e.x, Tg.e.z); c.flash('#e8f0ff', 0.12);
    });
    if (!c.tg.length) for (let k = 0; k < 6; k++) c.at(0.95 + k * 0.15, () => { const x = c.x + rand(-c.r, c.r) * 0.6, z = c.z + rand(-c.r, c.r) * 0.6; c.fx.bolt({ x, y: cy, z }, { x, y: 0, z }, { cols: S, w: 0.45, dur: 0.22 }); c.sfx('thunder', 0.5, x, z); });
    // a leap and a thunder slam
    c.at(2.02, () => { c.anim('jump', { dur: 0.55 }); c.sfx('whoosh', 1); });
    c.span(2.02, 2.3, k => { c.B.y = 3.5 * Math.sin(k * Math.PI / 2); });
    c.span(2.3, 2.48, k => { c.B.y = 3.5 * (1 - k * k); });
    c.at(2.3, () => { c.fx.bolt({ x: c.x, y: cy, z: c.z }, { x: c.x, y: 3.6, z: c.z }, { cols: S, w: 1.0, dur: 0.3 }); c.sfx('thunder', 1.1); });
    c.at(2.48, () => {
      c.B.y = 0; c.impacts(3); c.flash('#ffffff', 0.85); c.shake(1.4); c.sfx('ultboom', 1.3); c.sfx('bslam', 1);
      c.fx.bolt({ x: c.x, y: cy, z: c.z }, { x: c.x, y: 0, z: c.z }, { cols: S, w: 1.8, dur: 0.45 }); c.fx.pillar({ x: c.x, z: c.z, r: 1.6, h: cy, dur: 0.5, col: S[1], rim: '#ffffff', a: 1.4 });
      c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: c.r * 1.1, dur: 0.85, cols: S, a: 1.8 }); c.fx.dome({ x: c.x, y: 0, z: c.z, r0: 1, r1: c.r * 0.7, dur: 0.6, col: S[1], rim: '#ffffff', squash: 0.55 });
      c.fx.burst('shock', c.x, 0.5, c.z, { n: 30, scale: 2 }); c.fx.burst('debris', c.x, 0, c.z, { n: 16 });
      for (const Tg of c.tg) { c.fx.bolt({ x: Tg.e.x, y: cy, z: Tg.e.z }, { x: Tg.e.x, y: 0, z: Tg.e.z }, { cols: S, w: 0.5, dur: 0.3 }); c.hitT(Tg); c.elem(Tg, 'shock', 8); }
      c.light(c.x, c.z, S[1], 16, 28, 1.0);
    });
  },
  // Venom Whip: three giant serpents burst out of the ground behind the bean, strike every pea, then spit poison
  hydra_venom(c) {
    const Pn = ELEM_COLS.poison; c.dur = 3.3; c.P.dark = 0.42; c.P.sat = 0.55; c.P.tint.set('#c0ffa0'); c.P.tintK = 0.2;
    c.cam([[0, 0.7, 5, 1.0, 1.4, 42], [0.42, 0.6, 5.6, 0.9, 1.8, 44], [0.44, 0.35, 11, 1.4, 3.6, 50, 0, 1], [1.12, 0.5, 12, 2.0, 3.4, 50], [1.14, 0.75, 15, 10.5, 0, 44, 0, 1], [2.3, 1.0, 14.5, 10, 0, 42], [3.3, 0.9, 16, 10.5, 0, 40]]);
    c.slow(2.36, 2.5, 0.2);
    c.anim('slashV', { dur: 0.5 }); c.sfx('crack', 1); c.sfx('hiss', 0.8);
    let ax = 0, az = 0; for (const Tg of c.tg) { ax += Tg.e.x; az += Tg.e.z; } if (c.tg.length) { ax /= c.tg.length; az /= c.tg.length; } else [ax, az] = c.fwd(5);
    const fx0 = Math.sin(c.yaw), fz0 = Math.cos(c.yaw), sx0 = Math.cos(c.yaw), sz0 = -Math.sin(c.yaw);
    const snakes = [0, 1, 2].map(k => {
      const a = c.yaw + Math.PI + (k - 1) * 1.0, bx = c.x + Math.sin(a) * 2.8, bz = c.z + Math.cos(a) * 2.8;
      const S = filmSerpent(1.15); c.g.stage.scene.add(S.g); c.objs.push(S.g);
      Object.assign(S, { k, bx, bz, rx: bx + fx0 * 1.4 + sx0 * (k - 1) * 0.8, ry: 4.6 + (k === 1 ? 0.7 : 0), rz: bz + fz0 * 1.4 + sz0 * (k - 1) * 0.8, strikes: [] });
      return S;
    });
    // who strikes whom: every third pea, one after another
    for (const S of snakes) {
      const mine = c.tg.filter(Tg => Tg.i % 3 === S.k), step = Math.min(0.32, 1.0 / Math.max(1, mine.length)), d = Math.min(0.3, step * 0.95);
      mine.forEach((Tg, j) => { const st = { t0: 1.15 + j * step + S.k * 0.07, d, x: Tg.e.x, y: c.ty(Tg), z: Tg.e.z }; S.strikes.push(st); c.at(st.t0 + d * 0.4, () => { c.hitT(Tg); c.elem(Tg, 'poison', 5); c.burstAt(Tg, 'goo', { n: 4 }); if (j % 2 === 0) c.sfx('bite', 0.7, Tg.e.x, Tg.e.z); }); });
    }
    c.at(0.28, () => { for (const S of snakes) { c.fx.burst('poison', S.bx, 0.2, S.bz, { n: 14, scale: 1.3 }); c.fx.burst('debris', S.bx, 0, S.bz, { n: 10 }); c.fx.spikes({ pts: [0, 1, 2, 3, 4].map(i => [S.bx + Math.cos(i * 1.26) * 0.9, S.bz + Math.sin(i * 1.26) * 0.9]), col: '#3a3a2a', glow: '#7dff4a', h: 0.9, r: 0.3, dur: 2.9, stagger: 0.02 }); } c.shake(0.5); c.sfx('slam', 0.7); });
    c.at(0.5, () => c.sfx('hiss', 1.1));
    const pose = (S, t) => {
      const rise = sm(clamp((t - 0.45 - S.k * 0.1) / 0.6, 0, 1)), sink = sm(clamp((t - 2.7) / 0.5, 0, 1)), up = rise * (1 - sink), sw = Math.sin(t * 3 + S.k * 2) * 0.25 * up;
      let hx = S.bx + (S.rx - S.bx) * up + sx0 * sw, hy = S.ry * up, hz = S.bz + (S.rz - S.bz) * up + sz0 * sw, lx = hx + fx0 * 3, ly = hy - 1.2, lz = hz + fz0 * 3;
      for (const st of S.strikes) { const u = (t - st.t0) / st.d; if (u >= 0 && u < 1) { const f = u < 0.4 ? sm(u / 0.4) : 1 - sm((u - 0.4) / 0.6); hx = lerp(hx, st.x, f); hy = lerp(hy, st.y + 0.3, f); hz = lerp(hz, st.z, f); lx = st.x; ly = st.y - 0.5; lz = st.z; } }
      if (t > 2.15 && t < 2.62) { hy += Math.sin(clamp((t - 2.15) / 0.47, 0, 1) * Math.PI) * 0.9; lx = ax; ly = 0; lz = az; }
      S.g.visible = up > 0.02;
      layoutSerpent(S, hx, hy, hz, lx, ly, lz);
    };
    c.span(0.4, 3.3, () => { for (const S of snakes) pose(S, c.t); });
    for (const S of snakes) S.g.visible = false;
    // they all spit a cloud of poison over the area
    c.span(2.22, 2.45, () => { for (const S of snakes) { const h = S.head.position, dx = ax - h.x, dy = -h.y, dz = az - h.z, L = Math.hypot(dx, dy, dz) || 1; for (let i = 0; i < 2; i++) { const v = rand(14, 20); c.fx.spawn({ x: h.x, y: h.y, z: h.z, vx: dx / L * v + rand(-2, 2), vy: dy / L * v + rand(-1, 2), vz: dz / L * v + rand(-2, 2), life: L / v, s0: 0.4, s1: 0.9, col: i ? Pn[1] : '#c8ff6a', f: PF.bubble, drag: 0.3 }); } } });
    c.at(2.36, () => {
      c.impacts(3); c.flash(Pn[1], 0.6); c.shake(1.2); c.sfx('ultboom', 1.2); c.sfx('splat', 1.2);
      c.fx.dome({ x: ax, y: 0, z: az, r0: 1, r1: c.r * 0.85, dur: 0.9, col: Pn[1], rim: Pn[0], squash: 0.55 }); c.fx.ring({ x: ax, z: az, r0: 1, r1: c.r * 1.05, dur: 0.8, cols: Pn, a: 1.6 });
      c.fx.burst('poison', ax, 0.5, az, { n: 40, scale: 2.2 }); c.fx.burst('smoke', ax, 0.5, az, { n: 14, scale: 2, col: '#2f5a24' });
      for (const Tg of c.tg) { c.hitT(Tg); c.elem(Tg, 'poison', 10); }
      c.light(ax, az, Pn[1], 12, 24, 0.9);
    });
  },
  // Dragon Claws: a spectral dragon rises and roars, the bean blazes from pea to pea, then the dragon breathes fire
  dragon_rage(c) {
    const F = ['#fff4d8', '#ff8a2a', '#c21a1a']; c.dur = 3.1; c.P.dark = 0.42; c.P.sat = 0.7; c.P.tint.set('#ffb080'); c.P.tintK = 0.22;
    const [dx, dz] = c.fwd(-2.6), dr = dragonHead(), jaw = dr.userData.jaw; dr.position.set(dx, 2.0, dz); dr.rotation.y = c.yaw; dr.scale.setScalar(0.01); c.g.stage.scene.add(dr); c.objs.push(dr);
    c.cam([[0, 0.45, 5.6, 1.2, 2.2, 44], [0.78, 0.35, 6.6, 1.1, 2.8, 50], [0.8, 0.8, 15, 10.5, 0, 44, 0, 1], [1.9, 1.05, 14.5, 10, 0, 42], [1.92, 0.4, 9.5, 3.0, 2.4, 50, 0, 1], [2.3, 0.45, 10, 3.2, 2.2, 50], [2.32, 0.8, 15, 10.5, 0, 44, 2.5, 1], [3.1, 0.9, 16, 11, 0, 42, 2.5]]);
    c.slow(2.32, 2.46, 0.2);
    c.anim('charge', { dur: 0.6, hold: true }); c.sfx('ultcharge', 0.9);
    c.span(0, 0.75, k => { dr.scale.setScalar(0.01 + 2.0 * sm(k)); dr.position.y = 2.0 + 0.8 * sm(k); for (let i = 0; i < 2; i++) c.fx.spawn({ x: c.x + rand(-0.8, 0.8), y: rand(0, 1.4), z: c.z + rand(-0.8, 0.8), vy: rand(2, 4), life: 0.5, s0: 0.45, s1: 0.08, col: i ? F[1] : '#ffe08a', f: PF.flame, drag: 1 }); });
    c.span(0.75, 3.1, () => { dr.position.y = 2.8 + Math.sin(c.t * 2) * 0.12; });
    c.at(0.5, () => { c.sfx('dragon', 1.2); c.sfx('roar', 0.7); c.shake(0.7); c.flash('#ffb060', 0.3); c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: 5, dur: 0.5, cols: F }); });
    c.span(0.5, 0.8, k => { jaw.rotation.x = 0.55 * Math.sin(k * Math.PI); dr.rotation.x = -0.32 * Math.sin(k * Math.PI); });
    // blaze from pea to pea
    const n = c.tg.length, step = n ? Math.min(0.13, 1.0 / n) : 0;
    c.at(0.8, () => { c.anim('dash', { dur: 0.2 }); c.sfx('dash', 1); });
    c.tg.forEach((Tg, i) => c.at(0.84 + i * step, () => {
      const sx = c.B.x, sz = c.B.z, a = Math.atan2(Tg.e.x - sx, Tg.e.z - sz), tx = Tg.e.x - Math.sin(a) * 0.8, tz = Tg.e.z - Math.cos(a) * 0.8;
      c.fx.streak({ x: sx, y: 0.8, z: sz }, { x: tx, y: 0.8, z: tz }, { w: 0.9, cols: F, dur: 0.35, a: 2 });
      c.B.x = tx; c.B.z = tz; c.B.yaw = a; c.anim('double', { dur: Math.max(0.12, step * 1.2), mirror: i % 2 === 1 });
      for (const k of [-1, 0, 1]) { const px = Math.cos(a) * k * 0.3, pz = -Math.sin(a) * k * 0.3; c.fx.streak({ x: Tg.e.x + px - Math.sin(a + 0.7) * 0.9, y: 1.3, z: Tg.e.z + pz - Math.cos(a + 0.7) * 0.9 }, { x: Tg.e.x + px + Math.sin(a + 0.7) * 0.9, y: 0.5, z: Tg.e.z + pz + Math.cos(a + 0.7) * 0.9 }, { w: 0.25, cols: F, dur: 0.4, a: 2 }); }
      c.hitT(Tg); c.burstAt(Tg, 'fire', { n: 4 }); c.burstAt(Tg, 'bleed', { n: 2 }); if (i % 2 === 0) c.sfx('slash', 0.6, Tg.e.x, Tg.e.z);
    }));
    c.at(1.9, () => { c.B.x = c.x; c.B.z = c.z; c.B.yaw = c.yaw; c.anim('cross', { dur: 0.4 }); c.fx.burst('fire', c.x, 0.5, c.z, { n: 14 }); c.sfx('dash', 0.8); });
    // the dragon breathes fire over everything
    c.span(1.95, 2.35, k => { jaw.rotation.x = 0.7 * sm(k); dr.rotation.x = 0.18 * sm(k); });
    c.at(2.0, () => { c.sfx('dragon', 1.3); c.sfx('explode', 0.8); });
    c.span(2.05, 2.8, () => { const mx = dr.position.x + Math.sin(c.yaw) * 3.4, mz = dr.position.z + Math.cos(c.yaw) * 3.4; for (let i = 0; i < 4; i++) { const a = c.yaw + rand(-0.5, 0.5), v = rand(14, 22); c.fx.spawn({ x: mx, y: dr.position.y - 0.4, z: mz, vx: Math.sin(a) * v, vy: rand(-4, -1), vz: Math.cos(a) * v, life: rand(0.5, 0.8), s0: rand(0.6, 1.0), s1: 1.6, col: i % 3 === 0 ? '#fff0a0' : i % 3 === 1 ? F[1] : '#ff4a1a', f: PF.flame, drag: 1.2 }); } });
    c.at(2.32, () => {
      c.impacts(3); c.flash('#ffb050', 0.8); c.shake(1.4); c.sfx('ultboom', 1.3);
      const [fx, fz] = c.fwd(c.r * 0.45);
      c.fx.ring({ x: fx, z: fz, r0: 1, r1: c.r * 1.05, dur: 0.9, cols: F, a: 1.8 }); c.fx.dome({ x: fx, y: 0, z: fz, r0: 1, r1: c.r * 0.7, dur: 0.7, col: F[1], rim: F[0], squash: 0.5 });
      c.fx.burst('explosion', fx, 0.4, fz, { cols: F, scale: 2.4 });
      for (const Tg of c.tg) { c.hitT(Tg); c.elem(Tg, 'fire', 12); }
      c.light(fx, fz, F[1], 16, 28, 1.0);
    });
  },
  // Void Reaper: the world turns black and white, void echoes cut every pea, and a rift in the sky collapses on them
  oblivion(c) {
    const V = ['#f4e8ff', '#a44aff', '#1a0640'], oy = 8.5; c.dur = 3.3; c.P.dark = 0.5; c.P.sat = 0.06; c.P.vign = 0.85;
    let orb = null; const rings = [], echoes = [];
    c.cam([[0, 2.75, 6, 0.7, 3.4, 48], [0.58, 2.9, 6.6, 0.5, 5.0, 52], [0.6, 0.7, 15, 10.5, 0, 44, 0, 1], [1.75, 0.95, 14, 10, 0, 42], [1.77, 0.3, 6.5, 0.8, 3.8, 52, 0, 1], [2.16, 0.25, 7, 0.7, 4.6, 54], [2.18, 0.8, 16, 11, 0, 44, 0, 1], [3.3, 0.75, 17, 11.5, 0, 42]]);
    c.slow(2.18, 2.34, 0.18);
    c.anim('raise', { dur: 0.6, hold: true }); c.sfx('void', 1); c.sfx('ultcharge', 0.8);
    c.at(0.05, () => {
      orb = c.fx.orb({ x: c.x, y: oy, z: c.z, r: 0.2, col: '#000000', rim: V[1], dur: 2.3, a: 1.7 });
      for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(TORG, G(i ? V[1] : V[0], { add: true })); m.position.set(c.x, oy, c.z); m.scale.setScalar(0.01); fxLayer(m); c.g.stage.scene.add(m); c.objs.push(m); rings.push(m); }
    });
    c.span(0.05, 1.85, k => { const s = 0.2 + 3.2 * sm(Math.min(1, k * 1.6)); if (orb) orb.scale.setScalar(s); rings.forEach((m, i) => { m.scale.setScalar(s * (1.35 + i * 0.3)); m.rotation.set(1.2 + i * 0.5 + c.t * (0.6 + i * 0.3), c.t * (1 + i), 0); }); if (Math.random() < 0.6) c.fx.burst('magic', c.x + rand(-4, 4), oy + rand(-2, 2), c.z + rand(-4, 4), { cols: V, n: 2 }); });
    // void echoes of the bean cut every pea
    c.at(0.6, () => { for (let i = 0; i < 4; i++) { const o = c.clone('#0a0012', 0.55), a = c.yaw + i / 4 * TAU + 0.4; o.x = c.x + Math.sin(a) * 2; o.z = c.z + Math.cos(a) * 2; o.yaw = a; echoes.push(o); c.fx.burst('magic', o.x, 0.8, o.z, { cols: V, n: 8 }); } c.sfx('rift', 1); });
    const step = c.tg.length ? Math.min(0.2, 1.0 / Math.ceil(c.tg.length / 5)) : 0;
    c.tg.forEach((Tg, i) => c.at(0.66 + Math.floor(i / 5) * step + (i % 5) * 0.03, () => {
      const o = i % 5 ? echoes[(i % 5) - 1] : null, a = Math.atan2(Tg.e.x - c.x, Tg.e.z - c.z), bx = Tg.e.x + Math.sin(a) * 1.0, bz = Tg.e.z + Math.cos(a) * 1.0, face = a + Math.PI;
      c.fx.burst('smoke', o ? o.x : c.B.x, 0.5, o ? o.z : c.B.z, { n: 3, col: '#1a0630' });
      if (o) { o.x = bx; o.z = bz; o.yaw = face; o.b.play(i % 2 ? 'reapBack' : 'reap', { dur: 0.3 }); } else { c.B.x = bx; c.B.z = bz; c.B.yaw = face; c.anim(i % 2 ? 'reapBack' : 'reap', { dur: 0.3 }); }
      c.fx.burst('magic', bx, 0.8, bz, { cols: V, n: 5 });
      c.fx.streak({ x: Tg.e.x - Math.cos(a) * 1.4, y: 1.1, z: Tg.e.z + Math.sin(a) * 1.4 }, { x: Tg.e.x + Math.cos(a) * 1.4, y: 0.7, z: Tg.e.z - Math.sin(a) * 1.4 }, { w: 0.7, cols: V, dur: 0.4, a: 2 });
      c.hitT(Tg); c.burstAt(Tg, 'magic', { cols: V, n: 4 }); if (i % 2 === 0) c.sfx('slash', 0.6, Tg.e.x, Tg.e.z);
    }));
    // everyone comes back and raises their weapon at the rift, which collapses onto the peas
    c.at(1.77, () => { c.B.x = c.x; c.B.z = c.z; c.B.yaw = c.yaw; c.anim('raise', { dur: 0.35, hold: true }); echoes.forEach((o, i) => { const a = c.yaw + i / 4 * TAU + 0.4; o.x = c.x + Math.sin(a) * 2.2; o.z = c.z + Math.cos(a) * 2.2; o.yaw = a + Math.PI; o.b.play('raise', { dur: 0.35, hold: true }); }); c.sfx('void', 1.1); });
    c.span(1.85, 2.18, k => { const s = 3.4 * (1 - sm(k) * 0.85), y = oy - k * 3; if (orb) { orb.scale.setScalar(s); orb.position.y = y; } rings.forEach((m, i) => { m.scale.setScalar(s * (1.35 + i * 0.3)); m.position.y = y; }); });
    c.at(2.18, () => {
      c.impacts(3); c.flash('#ffffff', 0.9); c.shake(1.4); c.sfx('ultboom', 1.4); c.sfx('explode', 1); c.P.sat = 0.75;
      if (orb) orb.visible = false; for (const m of rings) m.visible = false;
      c.fx.pillar({ x: c.x, z: c.z, r: 2.4, h: 14, dur: 0.6, col: V[1], rim: '#ffffff', a: 1.6 });
      c.fx.ring({ x: c.x, z: c.z, r0: 1, r1: c.r * 1.1, dur: 0.9, cols: V, a: 1.8 }); c.fx.dome({ x: c.x, y: 0, z: c.z, r0: 1, r1: c.r * 0.8, dur: 0.7, col: V[1], rim: '#ffffff', squash: 0.6 });
      for (const Tg of c.tg) { c.hitT(Tg); c.elem(Tg, 'void', 12); }
      for (const o of echoes) { c.fx.burst('magic', o.x, 0.8, o.z, { cols: V, n: 8 }); o.vis = false; }
      c.light(c.x, c.z, V[1], 16, 28, 1.0);
    });
  },
  // Gale Fans: both fans fly up and burst into a flock of paper cranes that dive through every pea twice, then fly home in a hurricane
  thousand_cranes(c) {
    const Wc = ELEM_COLS.wind; c.dur = 3.3; c.P.dark = 0.38; c.P.sat = 0.6; c.P.tint.set('#b8ffe0'); c.P.tintK = 0.2;
    c.cam([[0, 0.55, 4.8, 0.9, 1.6, 44], [0.56, 0.45, 5.6, 0.6, 3.8, 54], [0.58, 0.8, 16, 11, 0, 46, 0, 1], [2.05, 1.05, 15, 10.5, 0, 44], [2.08, 0.35, 8, 1.0, 3.0, 52, 0, 1], [2.58, 0.3, 8.8, 1.2, 2.4, 50], [2.6, 0.8, 16, 11, 0, 42, 0, 1], [3.3, 0.85, 17, 11.5, 0, 40]]);
    c.slow(2.6, 2.74, 0.2);
    c.anim('fanRise', { dur: 0.5, onEnd: () => c.anim('raise', { dur: 0.4, hold: true }) }); c.sfx('gust', 1); c.sfx('ultcharge', 0.8);
    const n = c.tg.length, NC = clamp(n * 2, 12, 26), bx = c.x, bz = c.z, R0 = 6.5;
    let ax = 0, az = 0; for (const Tg of c.tg) { ax += Tg.e.x; az += Tg.e.z; } if (n) { ax /= n; az /= n; } else [ax, az] = c.fwd(5);
    // the two fans fly up, spinning
    const fans = [c.W.build(), c.W.dual ? c.W.build(true) : c.W.build()];
    for (const f of fans) { f.traverse(o => { o.castShadow = false; if (o.geometry) o.geometry.userData.film = true; }); f.scale.setScalar(1.6); f.visible = false; c.g.stage.scene.add(f); c.objs.push(f); }
    const fanAt = (k, y0, y1) => fans.forEach((f, i) => { const s = i ? 1 : -1; f.position.set(bx + Math.cos(c.yaw) * 0.6 * s, lerp(y0, y1, k), bz - Math.sin(c.yaw) * 0.6 * s); f.rotation.set(-Math.PI / 2, k * 16 + i * 2, 0, 'YXZ'); });
    c.at(0.28, () => { if (c.bean) c.bean.showWeapon(false); for (const f of fans) f.visible = true; c.sfx('whoosh', 1); });
    c.span(0.28, 2.6, () => { if (c.bean && c.t < 2.6) c.bean.showWeapon(false); });   // bean.play() would bring the fans back
    c.span(0.28, 0.62, k => fanAt(k, 1.6, 8.2));
    // ...and burst into paper cranes; every crane dives at two peas
    const cranes = [];
    for (let i = 0; i < NC; i++) {
      const m = craneMesh(Wc); m.visible = false; c.g.stage.scene.add(m); c.objs.push(m);
      const d = []; if (n) for (let p = 0; p < 2; p++) d.push({ t: 1.0 + p * 0.55 + (i / NC) * 0.45, T: c.tg[(i + p * 3) % n] });
      cranes.push({ m, a0: i / NC * TAU, ph: rand(0, TAU), h: rand(-0.6, 0.6), d, last: null });
    }
    c.at(0.62, () => {
      for (const f of fans) f.visible = false;
      c.flash('#e8fff4', 0.4); c.sfx('gust', 1.1); c.sfx('chime', 0.7);
      c.fx.burst('sparks', bx, 8.2, bz, { cols: Wc, n: 20, scale: 1.4 });
      for (let j = 0; j < 16; j++) c.fx.spawn({ x: bx, y: 8.2, z: bz, vx: rand(-6, 6), vy: rand(-3, 4), vz: rand(-6, 6), life: 0.7, s0: 0.45, s1: 0.1, col: Wc[j % 2], f: PF.feather, rot: rand(0, TAU), vr: 8, drag: 1.5 });
    });
    for (const C of cranes) for (const D of C.d) c.at(D.t + 0.28, () => {
      const Tg = D.T; c.hitT(Tg); c.burstAt(Tg, 'hit', { cols: Wc, scale: 1.0 });
      for (let j = 0; j < 3; j++) c.fx.spawn({ x: Tg.e.x, y: c.ty(Tg), z: Tg.e.z, vx: rand(-3, 3), vy: rand(1, 3), vz: rand(-3, 3), life: 0.5, s0: 0.3, s1: 0.08, col: Wc[j % 2], f: PF.feather, rot: rand(0, TAU), vr: 6, drag: 1.5 });
      if (Math.random() < 0.3) c.sfx('slash', 0.5, Tg.e.x, Tg.e.z);
    });
    const P = new THREE.Vector3();
    c.span(0.62, 2.62, () => {
      const t = c.t;
      for (const C of cranes) {
        const m = C.m, a = C.a0 + t * 1.5; m.visible = true;
        let px = ax + Math.cos(a) * R0, py = 6.5 + C.h + Math.sin(t * 3 + C.ph) * 0.4, pz = az + Math.sin(a) * R0, s = 1;
        if (t < 1.0) { const u = sm(clamp((t - 0.62) / 0.38, 0, 1)); px = lerp(bx, px, u); py = lerp(8.2, py, u); pz = lerp(bz, pz, u); s = 0.3 + u * 0.7; }
        for (const D of C.d) { const u = (t - D.t) / 0.56; if (u <= 0 || u >= 1) continue; const w = u < 0.5 ? (u / 0.5) ** 2 : 1 - sm((u - 0.5) / 0.5); px = lerp(px, D.T.e.x, w); py = lerp(py, c.ty(D.T), w); pz = lerp(pz, D.T.e.z, w); }
        // at the end they spiral in over the bean like a hurricane
        if (t > 2.05) { const u = sm(clamp((t - 2.05) / 0.5, 0, 1)), b = C.a0 + t * (1.5 + u * 9), rr = lerp(R0, 0.6 + C.a0 / TAU * 2.2, u); px = lerp(px, lerp(ax, bx, u) + Math.cos(b) * rr, u); py = lerp(py, 1 + C.a0 / TAU * 7, u); pz = lerp(pz, lerp(az, bz, u) + Math.sin(b) * rr, u); }
        m.position.set(px, py, pz); m.scale.setScalar(1.25 * s);
        if (C.last) { P.set(px * 2 - C.last.x, py * 2 - C.last.y, pz * 2 - C.last.z); if (P.distanceToSquared(m.position) > 1e-6) m.lookAt(P); } else C.last = new THREE.Vector3();
        C.last.set(px, py, pz);
        const f = Math.sin(t * 22 + C.ph) * 0.6; m.userData.w1.rotation.z = f; m.userData.w2.rotation.z = -f;
        if (Math.random() < 0.12 * c.fx.q) c.fx.spawn({ x: px, y: py, z: pz, life: 0.35, s0: 0.22, s1: 0.03, col: Wc[1], f: PF.spark });
      }
    });
    // the fans fall back into the hands and a hurricane blows out
    c.at(2.42, () => { for (const f of fans) f.visible = true; c.sfx('whoosh', 0.9); });
    c.span(2.42, 2.6, k => fanAt(k, 7, 1.4));
    c.at(2.6, () => { for (const f of fans) f.visible = false; if (c.bean) c.bean.showWeapon(true); c.anim('fanSweep', { dur: 0.4 }); });
    c.at(2.62, () => {
      for (const C of cranes) { C.m.visible = false; c.fx.spawn({ x: C.m.position.x, y: C.m.position.y, z: C.m.position.z, vx: rand(-6, 6), vy: rand(-1, 3), vz: rand(-6, 6), life: 0.7, s0: 0.5, s1: 0.1, col: Wc[0], f: PF.crane, rot: rand(0, TAU), vr: 6, drag: 1 }); }
      c.impacts(3); c.flash('#e8fff4', 0.7); c.shake(1.3); c.sfx('ultboom', 1.3); c.sfx('gust', 1.2);
      c.fx.ring({ x: bx, z: bz, r0: 0.5, r1: c.r * 1.1, dur: 0.9, cols: Wc, a: 1.8 }); c.fx.dome({ x: bx, y: 0, z: bz, r0: 1, r1: c.r * 0.75, dur: 0.7, col: Wc[1], rim: '#ffffff', squash: 0.5 });
      c.fx.pillar({ x: bx, z: bz, r: 1.8, h: 12, dur: 0.6, col: Wc[1], rim: '#ffffff', a: 1.2 });
      for (let j = 0; j < 30; j++) { const a = rand(0, TAU), v = rand(10, 18); c.fx.spawn({ x: bx, y: rand(0.3, 2.5), z: bz, vx: Math.cos(a) * v, vy: rand(0, 3), vz: Math.sin(a) * v, life: rand(0.5, 0.8), s0: 0.4, s1: 0.1, col: Wc[j % 3], f: j % 2 ? PF.feather : PF.spark, rot: a, drag: 1.2 }); }
      for (const Tg of c.tg) { c.hitT(Tg); c.elem(Tg, 'wind', 10); }
      c.light(bx, bz, Wc[1], 14, 26, 1.0);
    });
  },
  // Sun Staff: night falls, a second sun rises behind the bean, rays of dawn lock onto every pea, then the sun crashes down
  dawnbreaker(c) {
    const H = ['#ffffff', '#ffe98a', '#ffb43a'], NIGHT = new THREE.Color('#34408a'), DAWN = new THREE.Color('#ffc890');
    c.dur = 3.3; c.P.dark = 0.72; c.P.sat = 0.35; c.P.tint.copy(NIGHT); c.P.tintK = 0.35; c.P.vign = 0.8;
    c.cam([[0, 0.35, 5.2, 0.9, 1.8, 44], [0.95, 0.25, 6.4, 0.5, 4.6, 56], [0.97, 0.75, 16, 11, 0, 46, 0, 1], [2.05, 0.95, 15, 10.5, 0, 44], [2.08, -0.55, 9, 1.4, 3.4, 54, 0, 1], [2.5, -0.6, 10, 1.7, 2.4, 52], [2.52, 0.8, 16, 11, 0, 42, 0, 1], [3.3, 0.85, 17, 11.5, 0, 40]]);
    c.slow(2.52, 2.66, 0.2);
    const n = c.tg.length; let ax = 0, az = 0; for (const Tg of c.tg) { ax += Tg.e.x; az += Tg.e.z; } if (n) { ax /= n; az /= n; } else [ax, az] = c.fwd(5);
    const [sx, sz] = c.fwd(-7);
    // the second sun: a white-hot core, two glows and a crown of rays
    const sun = new THREE.Group(), glow = new THREE.Mesh(SPHG, G(H[1], { add: true, opacity: 0.35 })), halo = new THREE.Mesh(SPHG, G(H[2], { add: true, opacity: 0.16 }));
    glow.scale.setScalar(1.45); halo.scale.setScalar(2.2); sun.add(new THREE.Mesh(SPHG, G('#fffbe8')), glow, halo);
    for (let i = 0; i < 16; i++) { const y = 1 - (i + 0.5) / 8, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), sp = new THREE.Mesh(CONEG, G(i % 2 ? H[1] : H[2], { add: true, opacity: 0.75 })); sp.scale.set(0.3, 1.3, 0.3); sp.position.copy(d).multiplyScalar(1.55); sp.quaternion.setFromUnitVectors(UPV, d); sun.add(sp); }
    sun.position.set(sx, -3.5, sz); sun.scale.setScalar(1.7); fxLayer(sun); c.g.stage.scene.add(sun); c.objs.push(sun);
    c.anim('plant', { dur: 0.5, onEnd: () => c.anim('raise', { dur: 0.5, hold: true }) }); c.sfx('ultcharge', 0.8);
    c.at(0.15, () => { c.fx.burst('magic', c.x, 1.5, c.z, { cols: H, n: 12 }); c.light(c.x, c.z, H[1], 4, 8, 0.6, 2.2); });
    c.at(0.45, () => { c.sfx('chime', 1); c.sfx('heal', 0.8); });
    // dawn: the sun rises and the night lifts
    c.span(0.2, 1.0, k => { const u = sm(k); sun.position.y = -3.5 + u * 11.5; c.P.dark = lerp(0.72, 0.3, u); c.P.tintK = lerp(0.35, 0.22, u); c.P.tint.lerpColors(NIGHT, DAWN, u); c.P.sat = lerp(0.35, 0.75, u); });
    c.at(1.0, () => { c.light(sx, sz, H[1], 10, 34, 1.5, 8); c.flash('#fff2c0', 0.25); });
    c.span(0, 3.3, (k, dt) => { sun.rotation.y += dt * 0.5; sun.rotation.x += dt * 0.2; });
    // rays of dawn lock onto every pea, one after another
    const step = n ? Math.min(0.11, 0.9 / n) : 0;
    c.tg.forEach((Tg, i) => c.at(1.02 + i * step, () => {
      const p = sun.position;
      c.fx.streak({ x: p.x, y: p.y, z: p.z }, { x: Tg.e.x, y: c.ty(Tg), z: Tg.e.z }, { w: 0.4, cols: H, dur: 0.9, a: 1.7 });
      c.fx.ring({ x: Tg.e.x, z: Tg.e.z, r0: 0.2, r1: 1.5, dur: 0.4, cols: H });
      c.hitT(Tg); c.elem(Tg, 'holy', 5); if (i % 3 === 0) c.sfx('beam', 0.5, Tg.e.x, Tg.e.z);
    }));
    if (!n) for (let k = 0; k < 5; k++) c.at(1.05 + k * 0.15, () => { const p = sun.position, a = rand(0, TAU), x = ax + Math.cos(a) * 3, z = az + Math.sin(a) * 3; c.fx.streak({ x: p.x, y: p.y, z: p.z }, { x, y: 0.2, z }, { w: 0.4, cols: H, dur: 0.6, a: 1.7 }); });
    // the sun comes crashing down onto the peas
    const S0 = new THREE.Vector3();
    c.at(2.08, () => { S0.copy(sun.position); c.anim('cast', { dur: 0.45 }); c.sfx('whoosh', 1.1); c.sfx('charge', 0.8); });
    c.span(2.08, 2.52, k => { const u = k * k; sun.position.set(lerp(S0.x, ax, u), lerp(S0.y, 0.6, u) + Math.sin(k * Math.PI) * 1.5, lerp(S0.z, az, u)); for (let j = 0; j < 3; j++) c.fx.spawn({ x: sun.position.x + rand(-1.2, 1.2), y: sun.position.y + rand(-1.2, 1.2), z: sun.position.z + rand(-1.2, 1.2), vy: rand(-1, 1), life: 0.5, s0: 0.9, s1: 0.1, col: H[j], f: PF.flame }); });
    c.at(2.52, () => {
      sun.visible = false; c.P.dark = 0.12; c.P.tint.set('#fff0c0'); c.P.tintK = 0.25; c.P.sat = 0.95;
      c.impacts(3); c.flash('#fff6d0', 0.95); c.shake(1.4); c.sfx('ultboom', 1.4); c.sfx('nova', 1);
      c.fx.pillar({ x: ax, z: az, r: 2.6, h: 16, dur: 0.6, col: H[1], rim: '#ffffff', a: 1.6 });
      c.fx.ring({ x: ax, z: az, r0: 0.5, r1: c.r * 1.1, dur: 0.9, cols: H, a: 1.8 }); c.fx.dome({ x: ax, y: 0, z: az, r0: 1, r1: c.r * 0.7, dur: 0.7, col: H[1], rim: '#ffffff', squash: 0.55 });
      c.fx.burst('explosion', ax, 0.5, az, { cols: H, scale: 2.4 });
      for (let j = 0; j < 10; j++) { const a = j / 10 * TAU; c.fx.streak({ x: ax, y: 0.4, z: az }, { x: ax + Math.cos(a) * c.r, y: 0.3, z: az + Math.sin(a) * c.r }, { w: 1.1, cols: H, dur: 0.5, a: 1.6 }); }
      for (const Tg of c.tg) { c.hitT(Tg); c.elem(Tg, 'holy', 12); }
      c.light(ax, az, H[1], 18, 30, 1.0);
    });
  },
  // Aegis: giant golden shields slam down in a ring around the peas and close in, then a leaping shield smash in the middle
  aegis_phalanx(c) {
    const H = ['#ffffff', '#ffe98a', '#ffb43a']; c.dur = 3.3; c.P.dark = 0.4; c.P.sat = 0.6; c.P.tint.set('#ffe0a0'); c.P.tintK = 0.18;
    const n = c.tg.length; let ax = 0, az = 0; for (const Tg of c.tg) { ax += Tg.e.x; az += Tg.e.z; } if (n) { ax /= n; az /= n; } else [ax, az] = c.fwd(5);
    let R = 3; for (const Tg of c.tg) R = Math.max(R, Math.hypot(Tg.e.x - ax, Tg.e.z - az) + 1.5); R = Math.min(R, c.r * 0.8);
    c.cam([[0, 0.5, 5, 1.1, 1.4, 44], [0.48, 0.4, 5.6, 0.9, 1.6, 46], [0.5, 0.75, 17, 12, 0, 46, 0, 1], [1.72, 0.95, 15, 10, 0, 44], [1.78, 0.35, 9.5, 1.8, 2.6, 52, 0, 1], [2.3, 0.25, 10, 2.4, 3.6, 54], [2.35, 0.8, 16, 11, 0, 42, 0, 1], [3.3, 0.85, 17, 11.5, 0, 40]]);
    c.slow(2.35, 2.5, 0.2);
    c.anim('bash', { dur: 0.45 }); c.sfx('clang', 1);
    c.at(0.22, () => { c.sfx('clang', 1.1); c.flash(H[1], 0.25); c.fx.ring({ x: c.x, z: c.z, r0: 0.4, r1: 4, dur: 0.45, cols: H }); c.fx.burst('magic', c.x, 1.2, c.z, { cols: H, n: 14 }); c.light(c.x, c.z, H[1], 8, 10, 0.5); });
    c.at(0.3, () => c.anim('raise', { dur: 0.4, hold: true }));
    c.at(0.5, () => { c.ax = ax; c.az = az; });
    // eight giant shields fall around the peas, emblems out
    const NS = 8, shields = [];
    for (let i = 0; i < NS; i++) { const g = bigShield(H), a = i / NS * TAU; g.userData.a = a; g.rotation.y = Math.atan2(Math.cos(a), Math.sin(a)); g.scale.setScalar(1.35); g.visible = false; c.g.stage.scene.add(g); c.objs.push(g); shields.push(g); }
    shields.forEach((g, i) => {
      const a = g.userData.a, t0 = 0.55 + i * 0.07, px = ax + Math.cos(a) * R, pz = az + Math.sin(a) * R;
      c.at(t0, () => { g.visible = true; });
      c.span(t0, t0 + 0.2, k => g.position.set(px, 14 * (1 - k * k), pz));
      c.at(t0 + 0.2, () => { c.fx.burst('dust', px, 0, pz, { n: 10, scale: 1.2 }); c.fx.ring({ x: px, z: pz, r0: 0.3, r1: 2.2, dur: 0.35, cols: H }); c.shake(0.3); if (i % 2 === 0) c.sfx('slam', 0.6, px, pz); });
    });
    // they close in and crush the peas together
    const Rmin = 1.5;
    c.at(1.15, () => c.sfx('whirr', 0.7));
    c.span(1.15, 1.75, k => {
      const rr = lerp(R, Rmin, k * k);
      for (const g of shields) { const a = g.userData.a; g.position.set(ax + Math.cos(a) * rr, 0, az + Math.sin(a) * rr); }
      for (const Tg of c.tg) { const e = Tg.e, dx = e.x - ax, dz = e.z - az, d = Math.hypot(dx, dz), lim = Math.max(0.3, rr - 1.0); if (d > lim) { e.x = ax + dx / d * lim; e.z = az + dz / d * lim; if (e.tx !== undefined) { e.tx = e.x; e.tz = e.z; } } }
      if (Math.random() < 0.6) { const g = shields[(Math.random() * NS) | 0]; c.fx.burst('dust', g.position.x, 0, g.position.z, { n: 2 }); }
    });
    c.at(1.75, () => {
      c.impacts(2); c.flash('#fff6d0', 0.5); c.shake(0.9); c.sfx('clang', 1.2); c.sfx('slam', 1);
      c.fx.ring({ x: ax, z: az, r0: 0.5, r1: 4, dur: 0.4, cols: H }); c.fx.burst('magic', ax, 1, az, { cols: H, n: 20, scale: 1.4 });
      for (const Tg of c.tg) { c.hitT(Tg); c.elem(Tg, 'holy', 6); }
    });
    // the leap and the shield smash
    const ly = Math.atan2(ax - c.x, az - c.z);
    c.at(1.78, () => { c.anim('jump', { dur: 0.55 }); c.sfx('whoosh', 1); });
    c.span(1.8, 2.35, k => { c.B.x = lerp(c.x, ax, k); c.B.z = lerp(c.z, az, k); c.B.y = Math.sin(k * Math.PI) * 5.5; c.B.yaw = ly; });
    c.at(2.2, () => c.anim('bash', { dur: 0.3 }));
    c.at(2.35, () => {
      c.B.y = 0; c.impacts(3); c.flash('#ffffff', 0.9); c.shake(1.5); c.sfx('ultboom', 1.4); c.sfx('clang', 1.2);
      c.fx.pillar({ x: ax, z: az, r: 2.2, h: 14, dur: 0.6, col: H[1], rim: '#ffffff', a: 1.6 });
      c.fx.ring({ x: ax, z: az, r0: 0.5, r1: c.r * 1.05, dur: 0.9, cols: H, a: 1.8 }); c.fx.dome({ x: ax, y: 0, z: az, r0: 1, r1: c.r * 0.6, dur: 0.6, col: H[1], rim: '#ffffff', squash: 0.55 });
      c.fx.burst('explosion', ax, 0.4, az, { cols: H, scale: 2.2 }); c.fx.burst('debris', ax, 0, az, { n: 16 });
      for (const Tg of c.tg) { c.hitT(Tg); c.elem(Tg, 'holy', 12); }
      c.light(ax, az, H[1], 16, 28, 1.0);
    });
    c.span(2.35, 2.95, k => { for (const g of shields) { const a = g.userData.a, rr = Rmin + k * 9; g.position.set(ax + Math.cos(a) * rr, Math.sin(k * Math.PI) * 3, az + Math.sin(a) * rr); g.rotation.x = k * 1.6; g.scale.setScalar(Math.max(0.01, 1.35 * (1 - k))); } });
  },
  // Blast Gunblade: the gunblade turns into a giant cannon, every pea is marked, and one huge shell splits into a carpet of bombs
  doomsday_cannon(c) {
    const B = ELEM_COLS.blast, red = ['#ffffff', '#ff5a3a', '#ff1a0a']; c.dur = 3.4; c.P.dark = 0.45; c.P.sat = 0.6; c.P.tint.set('#ffc890'); c.P.tintK = 0.18;
    const n = c.tg.length; let ax = 0, az = 0; for (const Tg of c.tg) { ax += Tg.e.x; az += Tg.e.z; } if (n) { ax /= n; az /= n; } else [ax, az] = c.fwd(6);
    const [cx, cz] = c.fwd(1.6), cyaw = Math.atan2(ax - cx, az - cz), dist = Math.hypot(ax - cx, az - cz), elev = clamp(0.3 + dist * 0.02, 0.3, 0.55);
    c.cam([[0, 0.6, 5, 1.0, 1.4, 44], [0.7, 0.9, 6.5, 1.6, 1.4, 46], [0.72, 0.8, 16, 11, 0, 46, 0, 1], [1.33, 0.95, 15, 10.5, 0, 44], [1.35, 2.6, 6.2, 2.3, 1.7, 50, 2, 1], [1.8, 2.75, 7.2, 2.7, 2.2, 52, 2], [1.82, 0.8, 17, 12, 0, 44, 0, 1], [3.4, 0.85, 17.5, 12, 0, 40]]);
    c.slow(2.55, 2.7, 0.3);
    c.anim('plant', { dur: 0.5 }); c.sfx('ultcharge', 0.8);
    const can = cannonMesh(), tilt = can.userData.tilt; can.position.set(cx, 0, cz); can.rotation.y = cyaw; can.scale.setScalar(0.01); c.g.stage.scene.add(can); c.objs.push(can);
    c.at(0.3, () => { if (c.bean) c.bean.showWeapon(false); c.flash(B[1], 0.3); c.sfx('clang', 1); c.sfx('slam', 0.8); c.fx.burst('sparks', cx, 0.8, cz, { cols: B, n: 20, scale: 1.3 }); c.fx.burst('dust', cx, 0, cz, { n: 12, scale: 1.3 }); c.fx.ring({ x: cx, z: cz, r0: 0.3, r1: 3, dur: 0.4, cols: B }); });
    c.span(0.3, 0.75, k => { const u = sm(k); can.scale.setScalar(0.01 + u * 0.99); tilt.rotation.x = -elev * u; });
    c.span(0.3, 3.4, () => { if (c.bean && c.t < 3.4) c.bean.showWeapon(false); });   // the gunblade became the cannon
    c.at(0.52, () => c.sfx('clang', 0.8)); c.at(0.68, () => c.sfx('clang', 0.7));
    const muzzle = () => { can.updateMatrixWorld(true); return tilt.localToWorld(new THREE.Vector3(0, 0, 3.8)); };
    // every pea gets a red target
    const step = n ? Math.min(0.1, 0.55 / n) : 0;
    c.tg.forEach((Tg, i) => c.at(0.75 + i * step, () => {
      const x = Tg.e.x, z = Tg.e.z, m = muzzle();
      c.fx.decal({ x, z, r: 1.3, dur: 1.95 - i * step, col: red[2], a: 0.95 });
      c.fx.ring({ x, z, r0: 2.6, r1: 1.1, dur: 0.3, cols: red });
      c.fx.streak({ x: m.x, y: m.y, z: m.z }, { x, y: 0.2, z }, { w: 0.08, cols: red, dur: 0.35, a: 2 });
      c.hitT(Tg, 0.4); if (i % 2 === 0) c.sfx('click', 0.8, x, z);
    }));
    // load one huge shell
    const shell = new THREE.Group(), sg1 = new THREE.CylinderGeometry(0.36, 0.36, 0.9, 14), sg2 = new THREE.SphereGeometry(0.36, 14, 8, 0, TAU, 0, Math.PI / 2);
    sg1.userData.film = sg2.userData.film = true; const tip = new THREE.Mesh(sg2, T('#5a5e6a')); tip.position.y = 0.45; shell.add(new THREE.Mesh(sg1, T('#d9a441')), tip);
    shell.visible = false; c.g.stage.scene.add(shell); c.objs.push(shell);
    const M = new THREE.Vector3(), D = new THREE.Vector3(), BR = new THREE.Vector3();
    c.at(1.36, () => { M.copy(muzzle()); BR.copy(tilt.localToWorld(new THREE.Vector3(0, 0, -0.5))); D.copy(M).sub(BR).normalize(); shell.visible = true; shell.quaternion.setFromUnitVectors(UPV, D); c.anim('throw', { dur: 0.35 }); c.sfx('charge', 1); });
    c.span(1.36, 1.62, k => { shell.position.copy(BR).addScaledVector(D, -1.8 * (1 - k)); });
    c.at(1.62, () => { shell.visible = false; c.sfx('clang', 1); });
    c.span(1.62, 1.75, () => { for (let j = 0; j < 3; j++) c.fx.spawn({ x: M.x + rand(-0.4, 0.4), y: M.y + rand(-0.4, 0.4), z: M.z + rand(-0.4, 0.4), vx: rand(-1, 1), vy: rand(0, 1), vz: rand(-1, 1), life: 0.25, s0: 0.3, s1: 0.05, col: B[j], f: PF.spark }); });
    // FIRE: the shell flies high over the peas
    let orb = null;
    c.at(1.75, () => {
      c.impacts(2); c.flash('#fff0c0', 0.6); c.shake(1.0); c.sfx('gunshot', 1.4); c.sfx('explode', 1.1);
      c.fx.burst('explosion', M.x, M.y, M.z, { cols: B, scale: 1.4 }); c.fx.burst('smoke', M.x, M.y, M.z, { n: 14, scale: 1.6 }); c.light(M.x, M.z, B[1], 12, 16, 0.5, M.y);
      for (let j = 0; j < 12; j++) { const a = j / 12 * TAU; c.fx.spawn({ x: M.x, y: M.y, z: M.z, vx: D.x * 6 + Math.cos(a) * 3, vy: D.y * 6 + Math.sin(a) * 3, vz: D.z * 6 + Math.sin(a) * 3, life: 0.6, s0: 0.6, s1: 1.4, col: '#8a8a8a', f: PF.smoke }); }
      orb = c.fx.orb({ x: M.x, y: M.y, z: M.z, r: 0.5, col: B[1], rim: B[0], dur: 0.47 });
    });
    c.span(1.75, 2.05, k => { tilt.position.z = 0.1 - 0.6 * (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8); });
    c.span(1.75, 2.2, k => { if (!orb) return; orb.position.set(lerp(M.x, ax, k), lerp(M.y, 8, k) + Math.sin(k * Math.PI) * 3, lerp(M.z, az, k)); c.fx.spawn({ x: orb.position.x, y: orb.position.y, z: orb.position.z, life: 0.4, s0: 0.5, s1: 0.1, col: B[1], f: PF.flame }); });
    // it splits into a carpet of bombs: one for every pea and a few more
    const bombs = c.tg.map(Tg => ({ Tg, x: Tg.e.x, z: Tg.e.z }));
    for (let j = 0; j < 8; j++) { const a = rand(0, TAU), r = rand(1.5, c.r * 0.6); bombs.push({ x: ax + Math.cos(a) * r, z: az + Math.sin(a) * r }); }
    c.at(2.2, () => { c.flash('#ffe0a0', 0.35); c.sfx('explode', 0.9); c.sfx('whistle', 1); c.fx.burst('explosion', ax, 8, az, { cols: B, scale: 1.2 }); c.fx.burst('sparks', ax, 8, az, { cols: B, n: 20, scale: 1.5 }); });
    bombs.forEach((b, i) => {
      const t1 = 2.48 + (i / bombs.length) * 0.3; let o = null;
      c.at(2.2, () => { o = c.fx.orb({ x: ax, y: 8, z: az, r: 0.22, col: B[1], rim: B[0], dur: t1 - 2.2 + 0.02 }); });
      c.span(2.2, t1, k => { if (o) o.position.set(lerp(ax, b.x, k), lerp(8, 0.3, k * k) + Math.sin(k * Math.PI) * 1.2, lerp(az, b.z, k)); });
      c.at(t1, () => {
        c.fx.burst('explosion', b.x, 0.3, b.z, { cols: B, scale: 1.0 }); c.fx.ring({ x: b.x, z: b.z, r0: 0.3, r1: 2.6, dur: 0.4, cols: B }); c.fx.burst('debris', b.x, 0, b.z, { n: 6 });
        if (b.Tg) { c.hitT(b.Tg); c.elem(b.Tg, 'blast', 8); }
        if (i % 3 === 0) { c.sfx('explode', 0.7, b.x, b.z); c.shake(0.4); } c.light(b.x, b.z, B[1], 7, 9, 0.35);
      });
    });
    c.at(2.82, () => {
      c.impacts(3); c.flash('#fff0c0', 0.8); c.shake(1.4); c.sfx('ultboom', 1.4);
      c.fx.ring({ x: ax, z: az, r0: 0.5, r1: c.r * 1.1, dur: 0.9, cols: B, a: 1.8 }); c.fx.dome({ x: ax, y: 0, z: az, r0: 1, r1: c.r * 0.75, dur: 0.7, col: B[1], rim: B[0], squash: 0.5 });
      c.fx.burst('explosion', ax, 0.5, az, { cols: B, scale: 2.4 }); c.fx.burst('smoke', ax, 0.5, az, { n: 16, scale: 2.2 });
      for (const Tg of c.tg) { c.hitT(Tg); c.elem(Tg, 'blast', 10); }
      c.light(ax, az, B[1], 16, 28, 1.0);
    });
  },
  // Rock Guitar: a stage rises with speakers and spotlights, a solo hits every pea on the beat, then a power slide and a final chord
  grand_finale(c) {
    const S = ELEM_COLS.sonic; c.dur = 3.4; c.P.dark = 0.6; c.P.sat = 0.75; c.P.tint.set('#d8a0ff'); c.P.tintK = 0.15; c.P.vign = 0.75;
    c.cam([[0, 0.35, 6, 1.4, 1.6, 44], [0.62, 0.5, 7, 2.0, 2.1, 48], [0.64, 0.8, 15, 9.5, 0.5, 46, 0, 1], [1.95, 1.0, 14.5, 9, 0.5, 44], [1.98, -0.3, 6.5, 1.5, 1.9, 52, 0, 1], [2.48, -0.35, 7.5, 1.8, 2.3, 50], [2.5, 0.8, 16, 11, 0, 42, 0, 1], [3.4, 0.85, 17, 11.5, 0, 40]]);
    c.slow(2.5, 2.64, 0.2);
    const st = stageMesh(S); st.position.set(c.x, -0.7, c.z); st.rotation.y = c.yaw; c.g.stage.scene.add(st); c.objs.push(st);
    const amps = [-1, 1].map(s => { const a = ampMesh(S); a.position.set(s * 2.0, 0.6, -1.0); a.rotation.y = -s * 0.25; st.add(a); return a; });
    const side = c.yaw + Math.PI / 2;
    const spots = [S[1], S[2], '#ffffff'].map((col, i) => { const p = new THREE.Group(), m = new THREE.Mesh(CONEG, spotMat(i, col)); m.scale.set(1.5, 9, 1.5); m.position.y = -4.5; p.add(m); p.position.set(c.x + Math.sin(side) * (i - 1) * 3, 9.2, c.z + Math.cos(side) * (i - 1) * 3); fxLayer(p); c.g.stage.scene.add(p); c.objs.push(p); return p; });
    c.anim('raise', { dur: 0.5, hold: true }); c.sfx('thump', 1); c.sfx('ultcharge', 0.7);
    c.at(0.05, () => { c.fx.burst('smoke', c.x, 0.3, c.z, { n: 16, scale: 2, col: '#3a2a4a' }); c.shake(0.4); });
    c.span(0.05, 0.6, k => { const u = sm(k); st.position.y = -0.7 + u * 0.7; c.B.y = c.B.floor = 0.6 * u; });
    c.span(0, 3.4, () => spots.forEach((p, i) => { p.rotation.z = Math.sin(c.t * (1.3 + i * 0.4) + i * 2) * 0.35; p.rotation.x = Math.cos(c.t * (1.1 + i * 0.3) + i) * 0.3; }));
    // the solo: six beats, every pea is hit on two of them
    let pulse = 0;
    c.span(0.6, 3.4, (k, dt) => { pulse = Math.max(0, pulse - dt * 5); for (const a of amps) for (const cone of a.userData.cones) cone.scale.set(1 + pulse * 0.25, 1 + pulse * 0.25, 1 + pulse * 1.2); });
    for (let b = 0; b < 6; b++) c.at(0.7 + b * 0.22, () => {
      c.anim('strum', { dur: 0.22, mirror: b % 2 === 1 }); pulse = 1; c.flash(b % 2 ? S[2] : S[1], 0.12); c.sfx(b === 5 ? 'chord' : 'thump', 0.8);
      const gx = c.B.x, gz = c.B.z, gy = c.B.y + 1.3, cl = b % 2 ? ['#ffffff', S[2], S[1]] : S;
      for (const Tg of c.tg) {
        if (Tg.i % 3 !== b % 3) continue;
        c.fx.streak({ x: gx, y: gy, z: gz }, { x: Tg.e.x, y: c.ty(Tg), z: Tg.e.z }, { w: 0.45, cols: cl, dur: 0.3, a: 2 });
        const pts = []; for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; pts.push([Tg.e.x + Math.cos(a), Tg.e.z + Math.sin(a), j * 0.01]); }
        eqBars(c, pts, { cols: cl, h: 1.1, w: 0.2, dur: 0.35 }); noteFx(c, Tg.e.x, Tg.e.z, 2, { y: 1.6, cols: cl }); c.hitT(Tg);
      }
      for (const a of amps) { a.updateMatrixWorld(true); const p = a.localToWorld(new THREE.Vector3(0, 1, 0.6)); c.fx.ring({ x: p.x, z: p.z, r0: 0.4, r1: 2.4, dur: 0.3, cols: cl }); noteFx(c, p.x, p.z, 1, { y: 2, cols: cl }); }
    });
    // a power slide to the front of the stage, a jump and the last chord
    const [fx1, fz1] = c.fwd(1.5);
    c.at(1.98, () => { c.anim('dash', { dur: 0.4 }); c.sfx('dash', 1); });
    c.span(1.98, 2.34, k => { const u = sm(k); c.B.x = lerp(c.x, fx1, u); c.B.z = lerp(c.z, fz1, u); if (Math.random() < 0.8) c.fx.spawn({ x: c.B.x, y: 0.62, z: c.B.z, vx: rand(-2, 2) - Math.sin(c.yaw) * 3, vy: rand(1, 3), vz: rand(-2, 2) - Math.cos(c.yaw) * 3, life: 0.3, s0: 0.2, s1: 0.03, col: '#ffe08a', f: PF.spark }); });
    c.at(2.34, () => c.anim('jump', { dur: 0.3 }));
    c.span(2.34, 2.5, k => { c.B.y = 0.6 + Math.sin(k * Math.PI) * 1.4; });
    c.at(2.44, () => c.anim('strum', { dur: 0.3 }));
    c.at(2.5, () => {
      c.B.y = 0.6; c.impacts(3); c.flash('#ffffff', 0.85); c.shake(1.4); c.sfx('ultboom', 1.3); c.sfx('chord', 1.3); pulse = 2;
      const pts = []; for (const r of [3.5, 6.5, 9.5]) { const N = Math.round(r * 5); for (let j = 0; j < N; j++) { const a = j / N * TAU; pts.push([c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, r * 0.02]); } }
      eqBars(c, pts, { cols: S, h: 2.4, w: 0.34, dur: 0.8 });
      c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: c.r * 1.1, dur: 0.9, cols: S, a: 1.8 }); c.fx.dome({ x: c.x, y: 0, z: c.z, r0: 1, r1: c.r * 0.7, dur: 0.7, col: S[1], rim: S[0], squash: 0.5 });
      c.fx.burst('magic', c.x, 1.2, c.z, { cols: S, n: 30, scale: 2 }); noteFx(c, c.x, c.z, 10, { y: 2, cols: S });
      for (const Tg of c.tg) { c.hitT(Tg); c.elem(Tg, 'sonic', 10); }
      c.light(c.x, c.z, S[1], 16, 28, 1.0);
    });
  },
  // Bubble Wand: a whirlpool opens behind the bean, a giant sea serpent rises and roars, geysers throw every pea into
  // the air, then the serpent crashes down on all of them
  leviathan(c) {
    const W = ELEM_COLS.water; c.dur = 3.2; c.P.dark = 0.42; c.P.sat = 0.7; c.P.tint.set('#a8ecff'); c.P.tintK = 0.22;
    const [ax, az] = centroid(c), fx0 = Math.sin(c.yaw), fz0 = Math.cos(c.yaw), sx0 = Math.cos(c.yaw), sz0 = -Math.sin(c.yaw), [bx, bz] = c.fwd(-3.6);
    const S = filmSerpent(1.8, SEA, 30), rx = bx + fx0 * 2.4, ry = 7.8, rz = bz + fz0 * 2.4;
    S.bx = bx; S.bz = bz; S.g.visible = false; c.g.stage.scene.add(S.g); c.objs.push(S.g);
    c.cam([[0, 0.35, 5.5, 1.2, 1.6, 44], [0.45, 0.3, 8.5, 1.6, 3.6, 52], [1.15, 0.42, 11, 2.0, 5.4, 56], [1.17, 0.75, 15, 10.5, 0, 44, 0, 1], [2.22, 1.0, 14.5, 10, 0, 42],
      [2.24, 1.45, 13.5, 4.6, 2.8, 52, 4, 1], [2.58, 1.5, 14, 5, 1.6, 52, 5], [2.6, 0.8, 16, 11, 0, 42, 0, 1], [3.2, 0.9, 17, 11.5, 0, 40]]);
    c.slow(2.48, 2.64, 0.25);
    c.anim('raise', { dur: 0.5, hold: true }); c.sfx('bubbles', 1); c.sfx('charge', 0.7);
    // the whirlpool
    c.at(0.12, () => { rune(c.fx, bx, bz, 3.6, W[1], 3.0, { spin: 2.6, a: 0.95 }); c.fx.ring({ x: bx, z: bz, r0: 4.2, r1: 0.5, dur: 0.6, cols: W }); c.sfx('splash', 0.8, bx, bz); });
    c.span(0.12, 2.9, () => {
      for (let i = 0; i < 2; i++) { const a = rand(0, TAU), r = rand(1.2, 3.4); c.fx.spawn({ x: bx + Math.cos(a) * r, y: 0.15, z: bz + Math.sin(a) * r, vx: -Math.sin(a) * 4 - Math.cos(a) * 1.2, vz: Math.cos(a) * 4 - Math.sin(a) * 1.2, vy: rand(0, 0.6), life: 0.5, s0: rand(0.12, 0.24), s1: 0.04, col: W[i], f: PF.bubble, drag: 1 }); }
    });
    // the serpent breaks the surface, rises over the bean and roars
    c.at(0.45, () => { c.sfx('splash', 1.2, bx, bz); c.sfx('surge', 0.8); c.shake(0.6); c.fx.burst('magic', bx, 0.5, bz, { cols: W, n: 26, scale: 1.8 }); splashUp(c, bx, bz, 2.5, 30, W); });
    c.at(1.1, () => { c.sfx('dragon', 1); c.shake(0.9); c.flash(W[1], 0.25); });
    const pose = t => {
      const up = sm(clamp((t - 0.45) / 0.65, 0, 1)), sw = Math.sin(t * 2.4) * 0.4 * up;
      let hx = lerp(bx, rx, up) + sx0 * sw, hy = lerp(-1.2, ry, up), hz = lerp(bz, rz, up) + sz0 * sw, lx = hx + fx0 * 4, ly = hy - 2.4, lz = hz + fz0 * 4, arch = null, ck = 0.15;
      const roar = t > 1.08 && t < 1.55 ? Math.sin((t - 1.08) / 0.47 * Math.PI) : 0; hy += roar * 0.9; ly += roar * 5;
      const rear = sm(clamp((t - 1.95) / 0.3, 0, 1)); hx -= fx0 * rear * 1.6; hz -= fz0 * rear * 1.6; hy += rear * 1.6; lx = lerp(lx, ax, rear); ly = lerp(ly, 0, rear); lz = lerp(lz, az, rear);
      if (t > 2.25) {   // the crash: the head dives onto the peas and the neck arcs high over the bean
        const k = clamp((t - 2.25) / 0.3, 0, 1), d = k * k, a0 = hy * 0.6 + 0.4;
        hx = lerp(hx, ax, d); hy = lerp(hy, 1.1, d); hz = lerp(hz, az, d); arch = lerp(a0, 11, sm(k)); ck = lerp(0.15, 0.42, sm(k)); lx = ax + fx0 * 3; ly = -2; lz = az + fz0 * 3;
      }
      S.g.visible = up > 0.02;
      layoutSerpent(S, hx, hy, hz, lx, ly, lz, arch, ck);
    };
    c.span(0.4, 3.2, () => {
      pose(c.t);
      if (c.t > 0.6 && c.t < 2.3 && Math.random() < 0.4) { const h = S.head.position; c.fx.spawn({ x: h.x + rand(-0.6, 0.6), y: h.y - 0.4, z: h.z + rand(-0.6, 0.6), vy: -1, life: 0.8, s0: 0.16, s1: 0.06, col: W[1], f: PF.dot, g: 14 }); }
    });
    c.span(2.78, 3.2, k => { S.g.position.y = -8 * sm(k); });
    // geysers throw the peas up, one after another
    const N = c.tg.length, gs = N > 1 ? Math.min(0.13, 0.7 / (N - 1)) : 0;
    c.tg.forEach((Tg, i) => {
      const t0 = 1.22 + i * gs;
      c.at(t0, () => {
        const x = Tg.e.x, z = Tg.e.z;
        c.fx.pillar({ x, z, r: 0.75, h: 6.5, dur: 0.6, col: W[1], rim: W[0], a: 1.4 }); c.fx.burst('magic', x, 0.3, z, { cols: W, n: 12, scale: 1.3 }); splashUp(c, x, z, 1.2, 12, W);
        c.hitT(Tg); c.elem(Tg, 'water', 5); if (i % 2 === 0) c.sfx('splash', 0.8, x, z);
      });
      c.span(t0, t0 + 0.6, k => { Tg.e.y = Tg.y + 2.8 * Math.sin(k * Math.PI); });
    });
    c.at(2.2, () => { c.anim('cast', { dur: 0.45 }); c.sfx('dragon', 0.8); c.sfx('whoosh', 1); });
    c.at(2.55, () => {
      c.impacts(3); c.flash(W[1], 0.7); c.shake(1.5); c.sfx('ultboom', 1.3); c.sfx('splash', 1.4, ax, az); c.sfx('explode', 0.8, ax, az);
      c.fx.dome({ x: ax, y: 0, z: az, r0: 1, r1: c.r * 0.85, dur: 0.9, col: W[1], rim: W[0], squash: 0.5 });
      c.fx.ring({ x: ax, z: az, r0: 1, r1: c.r * 1.1, dur: 0.85, cols: W, a: 1.8 }); c.fx.ring({ x: ax, z: az, r0: 0.5, r1: c.r * 0.7, dur: 0.6, cols: W });
      c.fx.burst('magic', ax, 0.5, az, { cols: W, n: 40, scale: 2.4 }); c.fx.burst('debris', ax, 0, az, { n: 16 }); splashUp(c, ax, az, 3.5, 44, W);
      for (const Tg of c.tg) { c.hitT(Tg); c.elem(Tg, 'water', 10); }
      c.light(ax, az, W[1], 14, 26, 0.9);
    });
  },
  // Joker's Deck: five giant cards fly out and slam down, flip one by one into a royal flush, spin through the peas like
  // saw blades and crash together under a golden crown
  royal_flush(c) {
    const GD = GOLD_C, CD = CARD_C; c.dur = 3.25; c.P.dark = 0.45; c.P.sat = 0.75; c.P.tint.set('#ffe6a0'); c.P.tintK = 0.18;
    const [ax, az] = centroid(c), far = Math.hypot(ax - c.x, az - c.z);
    if (c.tg.length && far > 1.5) c.yaw = Math.atan2(ax - c.x, az - c.z);
    c.B.yaw = c.yaw;
    const D = clamp(far * 0.5, 3.5, 5.5), R = clamp(c.r * 0.42, 3.2, 5.5), s = 4.6;
    const cards = ['10', 'J', 'Q', 'K', 'A'].map((rk, i) => {
      const a = c.yaw + (i - 2) * 0.34, m = filmCard(rk, s);
      m.rotation.order = 'YXZ'; m.visible = false; c.g.stage.scene.add(m); c.objs.push(m);
      return { m, a, x: c.x + Math.sin(a) * D, z: c.z + Math.cos(a) * D, t0: 0.6 + i * 0.07, flip: 0.98 + i * 0.17 };
    });
    c.cam([[0, 0.55, 5.2, 1.3, 1.5, 44], [0.5, 0.7, 6, 1.6, 1.7, 46], [0.56, 2.9, 6.5, 5.5, 2.0, 54, 4, 1], [1.9, 2.75, 8, 6.2, 2.2, 54, 4],
      [1.93, 0.8, 15, 11, 0, 44, 0, 1], [2.46, 0.95, 14.5, 10.5, 0, 42], [2.5, 0.5, 12, 5.5, 3.8, 46, 0, 1], [3.25, 0.7, 13.5, 6.5, 4.0, 44]]);
    c.slow(2.42, 2.56, 0.25);
    c.anim('twirl', { dur: 0.5 }); c.sfx('card', 1); c.sfx('trick', 0.7);
    c.span(0, 0.55, () => { if (Math.random() < 0.6) c.fx.burst('sparks', c.x + rand(-0.8, 0.8), rand(0.6, 1.8), c.z + rand(-0.8, 0.8), { cols: CD, n: 2 }); });
    c.at(0.55, () => { c.anim('throw', { dur: 0.3 }); c.sfx('whoosh', 1); });
    for (const C of cards) {
      c.at(C.t0, () => { C.m.visible = true; });
      c.span(C.t0, C.t0 + 0.26, k => { const u = sm(k); C.m.position.set(lerp(c.x, C.x, u), lerp(1.4, 2.45, u) + Math.sin(k * Math.PI) * 2.5, lerp(c.z, C.z, u)); C.m.scale.setScalar(s * (0.15 + 0.85 * u)); C.m.rotation.set(0, C.a + (1 - u) * 6, 0); });
      c.at(C.t0 + 0.26, () => { c.fx.burst('dust', C.x, 0.1, C.z, { n: 8 }); c.fx.ring({ x: C.x, z: C.z, r0: 0.3, r1: 2.2, dur: 0.35, cols: GD }); c.sfx('card', 0.9, C.x, C.z); c.shake(0.25); });
      // flipped face up, one after another, each with a golden beam
      c.span(C.flip, C.flip + 0.2, k => { C.m.rotation.y = C.a + Math.PI * sm(k); });
      c.at(C.flip + 0.2, () => { c.fx.pillar({ x: C.x, z: C.z, r: 1.2, h: 14, dur: 0.6, col: GD[1], rim: '#ffffff', a: 1.4 }); c.fx.burst('magic', C.x, 2.4, C.z, { cols: GD, n: 12 }); c.flash(GD[1], 0.2); c.light(C.x, C.z, GD[1], 8, 12, 0.5, 3); c.sfx('chime', 0.6 + 0.12 * cards.indexOf(C), C.x, C.z); });
    }
    c.at(1.0, () => c.anim('raise', { dur: 0.4, hold: true }));
    c.at(1.86, () => { c.sfx('trick', 1); c.flash(GD[0], 0.4); c.anim('cheer', { dur: 0.5 }); });
    // the cards spin round the peas like saw blades and close in
    c.at(1.93, () => { c.ax = ax; c.az = az; c.sfx('whirr', 1, ax, az); c.sfx('whoosh', 0.9, ax, az); });
    c.span(1.95, 2.48, () => {
      const t = c.t, u = sm(clamp((t - 1.95) / 0.2, 0, 1)), shrink = 1 - sm(clamp((t - 2.3) / 0.18, 0, 1));
      cards.forEach((C, i) => {
        const a = i / 5 * TAU + (t - 1.95) * 7, tx = ax + Math.sin(a) * R * shrink, tz = az + Math.cos(a) * R * shrink;
        C.m.position.set(lerp(C.x, tx, u), 2.45, lerp(C.z, tz, u)); C.m.rotation.y = lerp(C.a + Math.PI, a + Math.PI / 2, u);
      });
      if (Math.random() < 0.7) { const C = cards[(Math.random() * 5) | 0], p = C.m.position; c.fx.burst('sparks', p.x, rand(0.4, 4), p.z, { cols: GD, n: 2 }); }
    });
    const N = c.tg.length, st = N > 1 ? Math.min(0.05, 0.4 / (N - 1)) : 0;
    c.tg.forEach((Tg, i) => c.at(2.0 + i * st, () => { c.hitT(Tg, 0.7); c.burstAt(Tg, 'hit', { cols: GD, scale: 1.1 }); c.burstAt(Tg, 'sparks', { cols: CD, n: 5 }); if (i % 3 === 0) c.sfx('card', 0.6, Tg.e.x, Tg.e.z); }));
    // they crash together and a golden crown appears
    let crown = null;
    c.at(2.48, () => {
      for (const C of cards) C.m.visible = false;
      c.impacts(3); c.flash(GD[1], 0.85); c.shake(1.5); c.sfx('ultboom', 1.3); c.sfx('trick', 1.1, ax, az); c.sfx('chime', 1, ax, az);
      c.fx.dome({ x: ax, y: 0, z: az, r0: 1, r1: c.r * 0.85, dur: 0.9, col: GD[1], rim: '#ffffff', squash: 0.55 });
      c.fx.ring({ x: ax, z: az, r0: 1, r1: c.r * 1.1, dur: 0.85, cols: GD, a: 1.8 }); c.fx.ring({ x: ax, z: az, r0: 0.5, r1: c.r * 0.7, dur: 0.6, cols: CD });
      c.fx.burst('coins', ax, 1.5, az, { n: 40 }); c.fx.burst('magic', ax, 1, az, { cols: GD, n: 40, scale: 2.2 });
      for (const Tg of c.tg) { c.hitT(Tg); c.burstAt(Tg, 'coins', { n: 5 }); c.burstAt(Tg, 'hit', { cols: GD, scale: 1.3 }); }
      crown = crownMesh(); crown.position.set(ax, 4.5, az); crown.scale.setScalar(0.01); c.g.stage.scene.add(crown); c.objs.push(crown);
      c.light(ax, az, GD[1], 14, 26, 1.0, 4);
    });
    c.span(2.48, 3.25, (k, dt) => {
      if (!crown) return;
      const u = Math.min(1, (c.t - 2.48) / 0.25);
      crown.scale.setScalar(Math.max(0.01, 1.2 * sm(u) * (1 + 0.25 * Math.sin(u * Math.PI)))); crown.rotation.y += dt * 1.6; crown.position.y = 4.5 + Math.sin(c.t * 3) * 0.15;
      if (Math.random() < 0.35) c.fx.burst('coins', ax + rand(-1, 1), 4.2, az + rand(-1, 1), { n: 1 });
    });
  },
  // Chrono Staff: time stops, a giant clock rises behind the bean, the bean blinks from pea to pea leaving golden cuts
  // frozen in the air, and when the clock strikes twelve every cut lands at once
  zero_hour(c) {
    const TM = ELEM_COLS.time; c.dur = 3.2; c.P.dark = 0.36; c.P.sat = 0.75; c.P.tint.set('#ffe9a8'); c.P.tintK = 0.12;
    const [kx, kz] = c.fwd(-4.6), fx0 = Math.sin(c.yaw), fz0 = Math.cos(c.yaw), sx0 = Math.cos(c.yaw), sz0 = -Math.sin(c.yaw), ky = 5.3;
    const clock = clockMesh(4.2), H = clock.userData, N = c.tg.length;
    clock.rotation.y = c.yaw; clock.position.set(kx, -5, kz); c.g.stage.scene.add(clock); c.objs.push(clock);
    c.cam([[0, 0.25, 7.5, 2.2, 3.4, 48], [0.6, 0.3, 9.5, 2.8, 4.4, 52], [0.62, 0.8, 15, 10.5, 0, 44, 0, 1], [2.0, 1.05, 14.5, 10, 0, 42],
      [2.02, 0.1, 13, 2.4, 4.4, 50, 0, 1], [2.62, 0.06, 11, 2.8, 4.8, 48], [2.64, 0.8, 16, 11, 0, 42, 0, 1], [3.2, 0.9, 17, 11.5, 0, 40]]);
    c.slow(2.48, 2.66, 0.3);
    c.anim('raise', { dur: 0.45, hold: true }); c.sfx('clock', 1); c.sfx('charge', 0.6);
    rune(c.fx, kx, kz, 4, TM[1], 2.7, { spin: 0.8, a: 0.8 });
    c.span(0.05, 0.5, k => { clock.position.y = lerp(-5, ky, sm(k)); });
    // the hands tick round toward twelve
    const H0 = -(11 + 15 / 60) / 12 * TAU, M0 = -0.25 * TAU; let tick = -1;
    c.span(0, 2.62, () => {
      const p = clamp((c.t - 0.4) / 2.22, 0, 1), n = Math.floor(p * 18), q = Math.min(1, (n + sm(clamp((p * 18 - n) * 4, 0, 1))) / 18);
      H.min.rotation.z = lerp(M0, -2 * TAU, q); H.hour.rotation.z = lerp(H0, -TAU, q);
      if (p > 0 && n !== tick) { tick = n; c.sfx('tick', 0.45); }
    });
    // time stops: the colour drains away and the dust hangs in the air
    c.at(0.4, () => {
      c.P.sat = 0.22; c.P.tintK = 0.38; c.flash(TM[1], 0.55); c.shake(0.4); c.sfx('rewind', 1); c.sfx('freeze', 0.6);
      c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: c.r * 1.4, dur: 0.7, cols: TM, a: 2 }); c.fx.dome({ x: c.x, y: 0, z: c.z, r0: 1, r1: c.r * 1.1, dur: 0.6, col: TM[1], rim: '#ffffff', squash: 0.6, a: 0.5 });
      for (let i = 0, n = c.fx.n(50); i < n; i++) { const a = rand(0, TAU), r = rand(1, c.r); c.fx.spawn({ x: c.x + Math.cos(a) * r, y: rand(0.3, 4), z: c.z + Math.sin(a) * r, life: 2.3, s0: rand(0.06, 0.14), s1: 0.05, col: TM[i % 2], f: PF.dot }); }
    });
    // the bean blinks from pea to pea; each cut hangs frozen
    const marks = [], step = N > 1 ? Math.min(0.16, 1.28 / (N - 1)) : 0;
    c.tg.forEach((Tg, i) => c.at(0.66 + i * step, () => {
      const x = Tg.e.x, z = Tg.e.z, y = c.ty(Tg), a = Math.atan2(x - c.B.x, z - c.B.z);
      c.fx.burst('magic', c.B.x, 1, c.B.z, { cols: TM, n: 6 });
      Object.assign(c.B, { x: x - Math.sin(a) * 1.1, z: z - Math.cos(a) * 1.1, yaw: a }); c.anim(['slashD', 'slashH', 'slashBack', 'slashV'][i % 4], { dur: 0.22 });
      const m = xMark(TM[1], TM[0]); m.position.set(x, y + 0.1, z); m.userData.s = 0; m.scale.setScalar(0.01); c.g.stage.scene.add(m); c.objs.push(m); marks.push(m);
      c.hitT(Tg, 0.5); c.burstAt(Tg, 'hit', { cols: TM, scale: 0.8 }); if (i % 2 === 0) c.sfx('katana', 0.45, x, z);
    }));
    c.span(0.66, 2.64, () => { const q = c.fx.camera.quaternion; for (const m of marks) { m.userData.s = Math.min(1, m.userData.s + 0.2); m.quaternion.copy(q); m.scale.setScalar(Math.max(0.01, m.userData.s * (0.94 + 0.06 * Math.sin(c.t * 30)))); } });
    c.at(2.04, () => { Object.assign(c.B, { x: c.x, z: c.z, yaw: c.yaw }); c.fx.burst('magic', c.x, 1, c.z, { cols: TM, n: 10 }); c.anim('staffSpin', { dur: 0.45 }); c.sfx('whoosh', 0.7); });
    c.at(2.45, () => c.anim('raise', { dur: 0.3, hold: true }));
    // twelve o'clock: every cut lands, the clock shatters, the colour comes back
    c.at(2.62, () => {
      c.P.sat = 0.9; c.P.tintK = 0.1; c.impacts(3); c.flash(TM[0], 0.9); c.shake(1.5); c.sfx('clock', 1.3); c.sfx('ultboom', 1.3); c.sfx('shatter', 0.9);
      for (const m of marks) m.visible = false;
      clock.visible = false; c.fx.burst('magic', kx, ky, kz, { cols: TM, n: 40, scale: 2.4 });
      for (let i = 0, n = c.fx.n(36); i < n; i++) { const a = rand(0, TAU), v = rand(4, 10); c.fx.spawn({ x: kx + sx0 * Math.cos(a) * 2, y: ky + Math.sin(a) * 2, z: kz + sz0 * Math.cos(a) * 2, vx: sx0 * Math.cos(a) * v + fx0 * 3, vy: Math.sin(a) * v + 3, vz: sz0 * Math.cos(a) * v + fz0 * 3, life: rand(0.6, 1.1), s0: rand(0.2, 0.4), s1: 0.1, col: i % 2 ? TM[1] : '#fff4c8', f: PF.shard, rot: rand(0, TAU), vr: rand(-10, 10), g: 12 }); }
      const gold = T('#e8b830', { emissive: '#ffb43a', ei: 0.4 });
      for (let i = 0; i < 7; i++) {
        const gr = gearMesh(rand(0.35, 0.7), gold), a = rand(0, TAU), v = rand(5, 9), vx = sx0 * Math.cos(a) * v + fx0 * rand(2, 5), vz = sz0 * Math.cos(a) * v + fz0 * rand(2, 5), sp = rand(-12, 12); let vy = Math.sin(a) * v + 4;
        gr.position.set(kx, ky, kz); c.g.stage.scene.add(gr); c.objs.push(gr);
        c.span(2.62, 3.2, (k, dt) => { gr.position.x += vx * dt; gr.position.z += vz * dt; vy -= 14 * dt; gr.position.y = Math.max(0.1, gr.position.y + vy * dt); gr.rotation.x += sp * dt; gr.rotation.z += sp * 0.7 * dt; });
      }
      c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: c.r * 1.2, dur: 0.85, cols: TM, a: 1.8 });
      for (const Tg of c.tg) { c.hitT(Tg); c.elem(Tg, 'time', 10); c.fx.pillar({ x: Tg.e.x, z: Tg.e.z, r: 0.5, h: 6, dur: 0.45, col: TM[1], rim: '#ffffff' }); }
      c.light(c.x, c.z, TM[1], 14, 28, 0.9);
    });
  },
  // Hunter's Bow: the bean leaps high and fires into the sky, a storm of arrows rains down and pins every pea, then one
  // giant arrow finishes them
  arrow_storm(c) {
    const HU = HUNT_C; c.dur = 3.2; c.P.dark = 0.4; c.P.sat = 0.65; c.P.tint.set('#e4ffc8'); c.P.tintK = 0.14;
    const [ax, az] = centroid(c), N = c.tg.length;
    c.cam([[0, 0.6, 5.5, 1.0, 1.3, 46], [0.3, 0.5, 6.5, 0.7, 2.6, 52], [0.62, 0.4, 7.5, 0.8, 6.6, 58], [0.64, 2.75, 6.5, 5.6, 8.8, 54, 0, 1], [1.15, 2.6, 7, 6.2, 9.4, 56],
      [1.17, 0.8, 15, 11, 0, 46, 0, 1], [2.0, 1.0, 14.5, 10.5, 0, 44], [2.02, 2.45, 5.2, 2.4, 1.4, 50, 4, 1], [2.58, 2.55, 5.8, 2.6, 1.2, 50, 6], [2.6, 0.8, 16, 11, 0, 42, 0, 1], [3.2, 0.9, 17, 11.5, 0, 40]]);
    c.slow(2.56, 2.7, 0.25);
    // the leap
    c.anim('charge', { dur: 0.3 }); c.sfx('charge', 0.6);
    c.at(0.28, () => { c.anim('jump', { dur: 0.4 }); c.sfx('jump', 1); c.sfx('whoosh', 0.8); c.fx.burst('dust', c.x, 0.1, c.z, { n: 12 }); c.fx.ring({ x: c.x, z: c.z, r0: 0.3, r1: 2.6, dur: 0.4, cols: HU }); });
    c.span(0.28, 0.62, k => { c.B.y = 7 * Math.sin(k * Math.PI / 2); });
    c.span(0.62, 1.32, () => { c.B.y = 7 + 0.15 * Math.sin((c.t - 0.62) * 6); });
    c.span(1.32, 1.6, k => { c.B.y = 7 * (1 - k * k); });
    c.at(1.6, () => { c.B.y = 0; c.anim('slam', { dur: 0.3 }); c.sfx('land', 1); c.fx.burst('dust', c.x, 0.1, c.z, { n: 14 }); c.fx.ring({ x: c.x, z: c.z, r0: 0.3, r1: 3, dur: 0.4, cols: HU }); c.shake(0.4); });
    // three volleys into the sky
    for (let v = 0; v < 3; v++) c.at(0.7 + v * 0.15, () => {
      c.anim('shoot', { dur: 0.16 }); c.sfx('twang', 0.8); c.sfx('arrow', 0.5);
      for (let j = 0; j < 5; j++) {
        const m = arrowMesh(1.4, HU[1]), x0 = c.B.x + rand(-0.4, 0.4), z0 = c.B.z + rand(-0.4, 0.4), dx = rand(-2, 2), dz = rand(-2, 2), t0 = c.t;
        m.position.set(x0, 7.8, z0); m.lookAt(x0 + dx, 20, z0 + dz); c.g.stage.scene.add(m); c.objs.push(m);
        c.span(t0, t0 + 0.4, k => { m.position.set(x0 + dx * k, 7.8 + 12 * k, z0 + dz * k); m.visible = k < 1; });
      }
    });
    c.at(1.0, () => { rune(c.fx, ax, az, Math.min(c.r, 9), HU[1], 1.4, { y: 12, spin: 1.6, a: 0.9 }); c.light(ax, az, HU[1], 10, 30, 1.0, 11); c.sfx('surge', 0.8); });
    // the rain: three arrows pin every pea, the rest stick in the ground
    const fall = (tx, ty, tz, t0, onHit) => {
      const sx = tx + rand(-1.6, 1.6), sz = tz + rand(-1.6, 1.6), m = arrowMesh(1.6, HU[1]);
      m.visible = false; m.position.set(sx, 14, sz); m.lookAt(tx, ty, tz); c.g.stage.scene.add(m); c.objs.push(m);
      c.span(t0, t0 + 0.24, k => { m.visible = true; m.position.set(lerp(sx, tx, k), lerp(14, ty, k), lerp(sz, tz, k)); });
      c.at(t0 + 0.24, onHit);
    };
    const step = N > 1 ? Math.min(0.1, 0.6 / (N - 1)) : 0;
    c.tg.forEach((Tg, i) => { for (let j = 0; j < 3; j++) fall(Tg.e.x + rand(-0.25, 0.25), c.ty(Tg) + 0.3, Tg.e.z + rand(-0.25, 0.25), 1.2 + i * step + j * 0.09, () => { c.hitT(Tg); c.burstAt(Tg, 'bleed', { n: 4 }); c.burstAt(Tg, 'hit', { cols: HU, scale: 0.8 }); if (j === 0 && i % 2 === 0) c.sfx('arrow', 0.7, Tg.e.x, Tg.e.z); }); });
    for (let i = 0; i < 26; i++) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * Math.min(c.r, 10), x = ax + Math.cos(a) * r, z = az + Math.sin(a) * r; fall(x, 0.45, z, 1.2 + rand(0, 0.75), () => { if (Math.random() < 0.5) c.fx.burst('dust', x, 0.1, z, { n: 3 }); }); }
    // one giant arrow
    let big = null, bx = 0, bz = 0;
    c.at(2.02, () => {
      if (N && Math.hypot(ax - c.x, az - c.z) > 1.5) c.yaw = Math.atan2(ax - c.x, az - c.z);
      c.B.yaw = c.yaw; c.anim('charge', { dur: 0.5, hold: true }); c.sfx('ultcharge', 0.8); c.sfx('charge', 0.8);
      [bx, bz] = c.fwd(2.6); big = arrowMesh(4.2, HU[1]); big.position.set(bx, 1.3, bz); big.lookAt(ax, 1.0, az); big.scale.setScalar(0.01); c.g.stage.scene.add(big); c.objs.push(big);
    });
    c.span(2.02, 2.4, k => {
      if (!big) return; big.scale.setScalar(Math.max(0.01, sm(k)));
      for (let i = 0; i < 2; i++) { const a = rand(0, TAU), r = rand(1.5, 3); c.fx.spawn({ x: bx + Math.cos(a) * r, y: 1.3 + rand(-1, 1.5), z: bz + Math.sin(a) * r, vx: -Math.cos(a) * r * 3, vz: -Math.sin(a) * r * 3, life: 0.3, s0: 0.16, s1: 0.04, col: HU[i % 2], f: PF.spark }); }
    });
    c.at(2.4, () => {
      c.anim('shoot', { dur: 0.25 }); c.sfx('twang', 1.2); c.sfx('whoosh', 1); c.shake(0.4);
      c.fx.streak({ x: bx, y: 1.3, z: bz }, { x: ax, y: 1.0, z: az }, { w: 1.3, cols: HU, dur: 0.5, a: 2 });
    });
    c.span(2.4, 2.6, k => { if (big) big.position.set(lerp(bx, ax, k), lerp(1.3, 1.0, k), lerp(bz, az, k)); });
    c.at(2.6, () => {
      if (big) big.visible = false;
      c.impacts(3); c.flash(HU[1], 0.7); c.shake(1.5); c.sfx('ultboom', 1.3); c.sfx('explode', 1, ax, az);
      c.fx.dome({ x: ax, y: 0, z: az, r0: 1, r1: c.r * 0.8, dur: 0.85, col: HU[1], rim: '#ffffff', squash: 0.55 });
      c.fx.ring({ x: ax, z: az, r0: 1, r1: c.r * 1.05, dur: 0.8, cols: HU, a: 1.8 }); c.fx.ring({ x: ax, z: az, r0: 0.5, r1: c.r * 0.7, dur: 0.6, cols: ELEM_COLS.bleed });
      c.fx.burst('explosion', ax, 0.4, az, { cols: HU, scale: 2.0 }); c.fx.burst('debris', ax, 0, az, { n: 18 });
      for (const Tg of c.tg) { c.hitT(Tg); c.elem(Tg, 'bleed', 10); }
      c.light(ax, az, HU[1], 14, 26, 0.9);
    });
  },
  // Magnet Gauntlets: the bean rises inside a spinning magnetic star, pulls every pea into orbit around it, then the star
  // collapses and blasts them all away
  magnetar(c) {
    const SH = ELEM_COLS.shock, RED = ['#ffffff', '#ff4a4a', '#a01a1a'], BLUE = ['#ffffff', '#4a7aff', '#1a2aa0']; c.dur = 3.1; c.P.dark = 0.5; c.P.sat = 0.6; c.P.tint.set('#c8d2ff'); c.P.tintK = 0.2; c.P.aberr = 0.012;
    c.cam([[0, 0.5, 5, 1.2, 1.3, 44], [0.3, 0.55, 6, 1.6, 2.2, 46], [0.88, 0.7, 8, 2.6, 3.6, 50], [0.9, 1.0, 13, 7.5, 2.4, 48, 0, 1], [1.9, 1.6, 12, 7, 2.6, 48],
      [1.92, 0.3, 7.5, 3.4, 3.8, 50, 0, 1], [2.33, 0.25, 6.2, 3.6, 4.0, 54], [2.35, 0.8, 16, 11, 0, 42, 0, 1], [3.1, 0.9, 17, 11.5, 0, 40]]);
    c.slow(2.2, 2.38, 0.22);
    c.anim('cross', { dur: 0.4 }); c.sfx('clang', 1); c.sfx('magnet', 0.8);
    c.at(0.12, () => { c.fx.burst('sparks', c.x, 1.1, c.z, { cols: RED, n: 14 }); c.fx.burst('sparks', c.x, 1.1, c.z, { cols: BLUE, n: 14 }); c.flash('#ffffff', 0.3); c.shake(0.3); });
    // the star: a halo and three spinning rings round the bean
    const star = new THREE.Group(), halo = new THREE.Mesh(SPHG, G('#8aa8ff', { add: true, opacity: 0.22 }));
    const rings = [G('#ff4a4a'), G('#4a7aff'), G('#ffffff')].map((m, i) => { const r = new THREE.Mesh(STAR_TOR, m); r.scale.setScalar(2.4 + i * 0.45); r.rotation.set(i, i * 2, 0); star.add(r); return r; });
    halo.scale.setScalar(1.6); star.add(halo); star.scale.setScalar(0.01); c.g.stage.scene.add(star); c.objs.push(star);
    c.at(0.3, () => { c.anim('raise', { dur: 0.5, hold: true }); c.sfx('charge', 0.9); c.sfx('whirr', 0.8); });
    c.span(0.3, 0.9, k => { c.B.y = 3.2 * sm(k); });
    c.span(0.3, 2.35, (k, dt) => {
      const grow = sm(clamp((c.t - 0.3) / 0.5, 0, 1)), col = sm(clamp((c.t - 1.9) / 0.45, 0, 1)), sp = 1 + 5 * col;
      star.position.set(c.x, c.B.y + 0.9, c.z); star.scale.setScalar(Math.max(0.01, grow * (1 - 0.75 * col))); halo.scale.setScalar(1.6 + col * 1.2);
      rings[0].rotation.x += dt * 2.2 * sp; rings[0].rotation.y += dt * 1.1 * sp;
      rings[1].rotation.y += dt * 2.6 * sp; rings[1].rotation.z += dt * 1.3 * sp;
      rings[2].rotation.z += dt * 3.0 * sp; rings[2].rotation.x += dt * 0.9 * sp;
      if (Math.random() < 0.5) { const a = rand(0, TAU), r = 2.6 * star.scale.x; c.fx.burst('sparks', c.x + Math.cos(a) * r, c.B.y + 0.9 + rand(-r, r) * 0.6, c.z + Math.sin(a) * r, { cols: Math.random() < 0.5 ? RED : BLUE, n: 2 }); }
    });
    // every pea is pulled into orbit, faster and tighter as the star collapses
    const orb = c.tg.map((Tg, i) => ({ Tg, a0: Math.atan2(Tg.x - c.x, Tg.z - c.z), R: 3.4 + (i % 3) * 0.75, h: 1.6 + (i % 4) * 0.55, d: Math.min(0.5, i * 0.03), px: Tg.x, py: Tg.y, pz: Tg.z }));
    c.at(0.9, () => { c.sfx('magnet', 1); c.sfx('vortex', 0.7); });
    c.span(0.9, 2.35, () => {
      const t = c.t, shrink = 1 - 0.5 * sm(clamp((t - 1.9) / 0.45, 0, 1));
      for (const o of orb) {
        const e = o.Tg.e, k = sm(clamp((t - 0.9 - o.d) / 0.5, 0, 1)), a = o.a0 + 2.2 * (t - 0.9) + 5 * Math.max(0, t - 1.9) ** 2, R = o.R * shrink;
        e.x = lerp(o.Tg.x, c.x + Math.sin(a) * R, k); e.z = lerp(o.Tg.z, c.z + Math.cos(a) * R, k); e.y = lerp(o.Tg.y, c.B.y + o.h - 1.2 + Math.sin(t * 3 + o.a0) * 0.2, k) + Math.sin(k * Math.PI) * 1.2; e.rot = a + Math.PI / 2;
        o.px = e.x; o.py = e.y; o.pz = e.z;
      }
      if (orb.length && Math.random() < 0.3) { const o = orb[(Math.random() * orb.length) | 0]; c.fx.bolt({ x: c.x, y: c.B.y + 1, z: c.z }, { x: o.px, y: o.py + 0.7, z: o.pz }, { cols: Math.random() < 0.5 ? RED : BLUE, w: 0.16, dur: 0.12 }); o.Tg.e.hit = Math.max(o.Tg.e.hit || 0, 0.4); }
    });
    c.at(1.95, () => { c.sfx('ultcharge', 0.9); c.sfx('zap', 0.8); });
    // the star collapses and blasts them all away
    c.at(2.35, () => {
      star.visible = false; c.impacts(3); c.flash('#ffffff', 0.9); c.shake(1.6); c.sfx('ultboom', 1.4); c.sfx('thunder', 1); c.sfx('clang', 0.8);
      const y = c.B.y + 0.9;
      c.fx.dome({ x: c.x, y: 0, z: c.z, r0: 1, r1: c.r * 0.9, dur: 0.85, col: BLUE[1], rim: '#ffffff', squash: 0.6 });
      c.fx.ring({ x: c.x, z: c.z, r0: 1, r1: c.r * 1.15, dur: 0.8, cols: RED, a: 1.8 }); c.fx.ring({ x: c.x, z: c.z, r0: 0.5, r1: c.r * 0.85, dur: 0.65, cols: BLUE, a: 1.8 });
      c.fx.burst('shock', c.x, y, c.z, { n: 30, scale: 2 }); c.fx.burst('sparks', c.x, y, c.z, { cols: RED, n: 24, scale: 1.6 }); c.fx.burst('sparks', c.x, y, c.z, { cols: BLUE, n: 24, scale: 1.6 });
      for (const o of orb) { c.fx.bolt({ x: c.x, y, z: c.z }, { x: o.px, y: o.py + 0.7, z: o.pz }, { cols: SH, w: 0.3, dur: 0.25 }); c.hitT(o.Tg); c.elem(o.Tg, 'shock', 10); }
      c.light(c.x, c.z, '#9ab0ff', 16, 30, 0.9, 3);
    });
    c.span(2.35, 2.95, k => { const u = sm(k); for (const o of orb) { const e = o.Tg.e; e.x = lerp(o.px, o.Tg.x, u); e.z = lerp(o.pz, o.Tg.z, u); e.y = lerp(o.py, o.Tg.y, u) + Math.sin(k * Math.PI) * 2.2; e.rot += 0.3; } });
    c.span(2.4, 2.75, k => { c.B.y = 3.2 * (1 - k * k); });
    c.at(2.75, () => { c.B.y = 0; c.anim('slam', { dur: 0.3 }); c.fx.burst('dust', c.x, 0.1, c.z, { n: 12 }); c.fx.ring({ x: c.x, z: c.z, r0: 0.3, r1: 3, dur: 0.4, cols: BLUE }); c.sfx('land', 0.8); });
  }
};
