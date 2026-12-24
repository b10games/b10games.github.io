// What guards the Dark King's kept moments: his own ink. He has written for so long that it has begun to write by
// itself, and all it knows is what he taught it: hold on, and let nothing move.
//   Inkling      a drop of ink with paper-white eyes and a quill for a tail. It flattens into a puddle and glides in under
//                Sprig with only the quill showing, like a fin; the puddle glows, and the nib of a pen shoots up out of it.
//                Then it has to gather itself: hit it.
//   Scribe       a tall ghost of ink in a robe of written pages, with a folded paper hat and one golden reading lens. It
//                writes a line in the air and sends it off along the ground: jump over it, dash through it, or cut it in
//                two with a blow. Whoever it touches is written down, and can hardly move. It also writes new Inklings.
//   The Inkwell  the great pot they all came out of, on brass claws, with two eyes swimming in it. It pours, it lobs, and
//                it stamps; the ink it leaves on the ground sticks.
// None of them is evil, and when they are beaten the ink lets go: it turns to evening light. They plug into the Enemy
// class (enemies.js) through the same hooks as the creatures of the other ages.
import { THREE, worldMat, glowMat, tubeGeo, tint, merge, clamp, lerp, damp, smooth, TAU } from '../core/engine.js';
import { inkOf, Script, inkBurst, inkToGold, writeDown, runRing, surface } from '../world/ink.js';

const V = THREE.Vector3, _v = new V(), _w = new V(), rand = (a, b) => a + Math.random() * (b - a);
const PAPER = '#f6e8c8', PAPER2 = '#d9c294', EM = '#1c0d58', LILAC = '#d8ccff';
const say = (e, s, k = 1, p = e.pos) => e.g.bus.emit('ink', { s, p, k, e });
const col = (geo, f) => { const p = geo.attributes.position, c = new Float32Array(p.count * 3), t = new THREE.Color(); for (let i = 0; i < p.count; i++) { f(t, p.getX(i), p.getY(i), p.getZ(i)); c[i * 3] = t.r; c[i * 3 + 1] = t.g; c[i * 3 + 2] = t.b; } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo; };
const mixer = (...L) => { const C = L.map(([k, c]) => [k, new THREE.Color(c)]); return (t, k) => { k = clamp(k, 0, 1); for (let i = 1; i < C.length; i++) if (k <= C[i][0] || i === C.length - 1) return t.copy(C[i - 1][1]).lerp(C[i][1], clamp((k - C[i - 1][0]) / (C[i][0] - C[i - 1][0]), 0, 1)); return t; }; };
const inkMat = (see = false) => worldMat({ vc: true, wrap: 0.3, rim: 2.2, emissive: EM, ei: 0.5, see });

// ---------- parts they share ----------
// a quill: the bare end is at the foot, the vane has a few splits in it, the whole of it bends back
let QM = null; const quillMat = () => QM || (QM = worldMat({ vc: true, double: true, wrap: 0.75, rim: 0.8, emissive: '#6a4a3a', ei: 0.22 }));
export function quillGeo(L = 1, W = 0.16, o = {}) {
  const N = 22, P = [], C = [], I = [], bend = o.bend ?? 0.3, c = new THREE.Color(), ink = mixer([0, '#1a0f3c'], [0.2, '#5a3f7a'], [0.42, o.a || PAPER], [0.8, o.b || '#f2c9b4'], [1, o.c || '#d9688a']);
  for (let i = 0; i <= N; i++) {
    const t = i / N, z = -bend * L * t * t, y = L * (t - 0.08 * t * t), v = clamp((t - 0.24) / 0.76, 0, 1), w = W * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.72)), 0.75) * ([7, 12, 17].includes(i) ? 0.5 : 1) * (t < 0.24 ? 0 : 1) + 0.012 * L * (1 - t * 0.7);
    for (const s of [-1, 0, 1]) { const up = s ? w * 0.62 : 0; P.push(s * w * (s > 0 ? 1.1 : 0.85), y + up, z - Math.abs(s) * w * 0.35 - up * bend * t); ink(c, t * 0.9 + (s ? 0.06 : -0.02)); if (!s) c.multiplyScalar(0.72); C.push(c.r, c.g, c.b); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const quill = (L, W, o) => { const m = new THREE.Mesh(quillGeo(L, W, o), quillMat()); m.castShadow = true; return m; };
// a paper-white eye with a black pupil that can look about and a lid that can come down
let EYE = null;
function paperEye(parent, x, y, z, r, s) {
  if (!EYE) EYE = { ball: new THREE.SphereGeometry(1, 16, 12), pup: new THREE.SphereGeometry(1, 12, 8), lid: new THREE.SphereGeometry(1.06, 16, 7, 0, TAU, 0, Math.PI * 0.5), white: worldMat({ color: '#fff8ea', wrap: 0.9, emissive: '#e6d6b8', ei: 0.5 }), black: glowMat('#0a0518', { k: 1 }), shine: glowMat('#ffffff', { k: 0.95 }), skin: worldMat({ color: '#21144e', wrap: 0.4, rim: 2, emissive: EM, ei: 0.3 }) };
  const G = new THREE.Group(); G.position.set(x, y, z); parent.add(G); const b = new THREE.Mesh(EYE.ball, EYE.white); b.scale.set(r, r * 1.22, r * 0.55); G.add(b);
  const p = new THREE.Mesh(EYE.pup, EYE.black); p.scale.set(r * 0.5, r * 0.62, r * 0.25); p.position.z = r * 0.46; G.add(p); const g = new THREE.Mesh(EYE.pup, EYE.shine); g.scale.setScalar(r * 0.15); g.position.set(-r * 0.17, r * 0.22, r * 0.68); G.add(g);
  const lid = new THREE.Mesh(EYE.lid, EYE.skin); lid.scale.set(r * 1.05, r * 1.28, r * 0.62); G.add(lid); return { G, b, p, g, lid, r, s, x: 0, y: 0 };
}
// where they look (yaw, pitch as seen from the face), how wide (0 shut .. 1 open), how cross (the lids slant)
export function setEyes(E, dt, lx, ly, open, cross = 0) { for (const e of E) { e.x = damp(e.x, clamp(lx, -1, 1), 9, dt); e.y = damp(e.y, clamp(ly, -1, 1), 9, dt); e.p.position.set(e.x * e.r * 0.42, e.y * e.r * 0.5, e.r * 0.46); e.g.position.set(e.x * e.r * 0.42 - e.r * 0.17, e.y * e.r * 0.5 + e.r * 0.22, e.r * 0.7); const c = 1 - clamp(open, 0, 1); e.lid.rotation.set(lerp(-0.75, 1.5, c), 0, -e.s * cross * 0.5); } }
const lookAt = (e, up = 0) => { const P = e.foe.pos, a = Math.atan2(P.x - e.pos.x, P.z - e.pos.z) - e.yaw, d = Math.max(1, e.dist); return [Math.sin(a) * 1.1, clamp((P.y + 0.7 - e.pos.y - up) / d * 1.6, -1, 1)]; };
export const blinkOf = (e) => { const q = (e.t + e.bob) % 3.7; return q < 0.14 ? Math.abs(q - 0.07) / 0.07 : 1; };
// how all of them end: a dark splash that stays for a breath, and then turns to light
function letGo(e, k = 1) { const g = e.g, p = e.pos, y = surface(g.era, p.x, p.z); inkBurst(g.fx, p.x, p.y + 0.55 * k, p.z, Math.round(20 * k), 4.6 * Math.sqrt(k)); inkOf(g).add(p.x, p.z, 1.25 * k, { grow: 0.16, life: 1.1, fade: 1.5, gold: true, y: g.era.floorTop ? undefined : y }); say(e, 'down', k); }
const ENDS = { em: EM, ink: true, puff() {}, xp: 0 };

// ---------- the Inkling ----------
function dropGeo() {
  const g = new THREE.LatheGeometry([[0, 0], [0.4, 0], [0.54, 0.1], [0.585, 0.27], [0.55, 0.46], [0.46, 0.64], [0.33, 0.81], [0.21, 0.96], [0.115, 1.08], [0.045, 1.18], [0.0, 1.24]].map(p => new THREE.Vector2(p[0], p[1])), 26), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = Math.max(0, y - 0.55); p.setXYZ(i, p.getX(i) + k * k * 0.3, y - k * k * 0.42, p.getZ(i) - k * k * 1.25); } g.computeVertexNormals(); return g;
}
// the nib of a pen, tip up: a bent plate with a round hole and a slit
let NIB = null;
export function nibGeo() {
  if (NIB) return NIB; const s = new THREE.Shape(); s.moveTo(-0.24, -0.5); s.lineTo(-0.3, 0.05); s.quadraticCurveTo(-0.46, 0.5, -0.34, 0.95); s.quadraticCurveTo(-0.14, 1.5, -0.028, 2.2); s.lineTo(0.028, 2.2); s.quadraticCurveTo(0.14, 1.5, 0.34, 0.95); s.quadraticCurveTo(0.46, 0.5, 0.3, 0.05); s.lineTo(0.24, -0.5); s.closePath();
  const h = new THREE.Path(); h.moveTo(-0.014, 2.0); for (let i = 0; i <= 14; i++) { const a = Math.PI / 2 + 0.16 + i / 14 * (TAU - 0.32); h.lineTo(Math.cos(a) * 0.085, 0.78 + Math.sin(a) * 0.085); } h.lineTo(0.014, 2.0); h.closePath(); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 1, curveSegments: 10, steps: 1 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - p.getX(i) * p.getX(i) * 1.15); g.computeVertexNormals();
  const ramp = mixer([0, '#0d0726'], [0.45, '#3a2a8a'], [0.8, '#7a63d8'], [1, '#cbb8ff']); col(g, (t, x, y) => { ramp(t, (y + 0.4) / 2.6); if (Math.abs(x) < 0.03 && y > 0.7) t.multiplyScalar(0.5); }); return (NIB = g);
}
export function buildInkling(e) {
  const B = new THREE.Group(), skin = e.skin = new THREE.Group(); B.add(skin); const bm = inkMat(), ramp = mixer([0, '#04020c'], [0.4, '#0d0728'], [0.8, '#1f1254'], [1, '#4a2fa8']);
  const m = new THREE.Mesh(col(dropGeo(), (t, x, y, z) => { ramp(t, y / 1.05 + z * 0.12); }), bm); m.castShadow = true; skin.add(m);
  // two places where the evening shines in it
  const sh = glowMat(LILAC, { k: 0.8 }); for (const [x, y, z, a, b, r] of [[-0.215, 0.79, 0.215, 0.05, 0.1, 0.42], [-0.33, 0.64, 0.275, 0.026, 0.036, 0.5]]) { const q = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), sh); q.scale.set(a, b, 0.024); q.position.set(x, y, z); q.rotation.set(-0.62, -0.72, r); skin.add(q); }
  const F = e.face = new THREE.Group(); B.add(F); e.look2 = [paperEye(F, -0.185, 0.47, 0.44, 0.145, -1), paperEye(F, 0.185, 0.47, 0.44, 0.145, 1)]; e.look2[0].G.rotation.y = -0.34; e.look2[1].G.rotation.y = 0.34;
  const T = e.tail = new THREE.Group(); T.position.set(0.07, 0.86, -0.3); const q = quill(1.15, 0.17); T.add(q); T.rotation.x = -0.35; B.add(T);
  e.nib = new THREE.Mesh(nibGeo(), worldMat({ vc: true, wrap: 0.4, rim: 2.6, emissive: '#3a1aa0', ei: 0.35 })); e.nib.castShadow = true; e.nib.visible = false; e.g.scene.add(e.nib);
  e.flat = 0; e.want = 0; e.nibT = -1; e.eyes = []; e.bodyMat = bm; e.top = 1.75; return B;
}
const inkling = {
  ...ENDS, name: 'Inkling', hp: 64, dmg: 17, speed: 4.9, r: 0.58, sight: 21, reach: 7, poise: 16, xp: 18, amber: [6, 12], drops: [['eveink', 0.4]], top: 1.75,
  build: buildInkling, keep: () => 4.6, canAttack: (e, d) => d < 9.5, circle: 0.7,
  // (flat on the ground there is not much of it to hit)
  armor: (e, dmg) => e.flat > 0.6 ? dmg * 0.4 : dmg,
  windup: 0.5, startWindup(e) { e.want = 1; e.lock = 0; say(e, 'dive'); },
  onWindup(e, dt) { e.want = e.st > 0.16 ? 1 : 0; },
  start(e) { e.lock = 0; },
  attack(e, dt, toP, d) {
    const g = e.g, P = e.foe, B = e.blot;
    if (!e.lock) {
      // gliding in under whoever it is after
      const sp = Math.min(12.5, 3.5 + d * 5); e.vel.x = damp(e.vel.x, toP.x * sp, 10, dt); e.vel.z = damp(e.vel.z, toP.z * sp, 10, dt); e.atkFace = Math.atan2(e.vel.x, e.vel.z);
      e.wake = (e.wake || 0) - dt; if (e.wake <= 0) { e.wake = 0.09; inkOf(g).add(e.pos.x, e.pos.z, rand(0.25, 0.42), { grow: 0.08, life: 0.35, fade: 0.7, a: 0.7 }); }
      if (d < 0.7 || e.st > 1.15) { e.lock = e.st; e.vel.set(0, e.vel.y, 0); say(e, 'hot'); }
      return;
    }
    const t = e.st - e.lock; e.vel.x = e.vel.z = 0; e.hot = Math.min(1, t / 0.44); if (B) B.hot = e.hot;
    if (t >= 0.46 && !e.did) {
      e.did = true; e.nibT = 0; e.nib.position.set(e.pos.x, e.pos.y - 2.4, e.pos.z); e.nib.rotation.y = g.cam ? Math.atan2(g.camera.position.x - e.pos.x, g.camera.position.z - e.pos.z) : 0; e.nib.visible = true; say(e, 'spike');
      inkBurst(g.fx, e.pos.x, e.pos.y + 0.2, e.pos.z, 16, 5.5, { up: 1.7 }); g.cam.shake(0.18); const dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z; if (Math.hypot(dx, dz) < 1.35 && P.pos.y - e.pos.y < 1.75) P.hurt(e.K.dmg, e.pos, 7);
    }
    if (t > 0.95) { e.state = 'recover'; e.st = 0; e.hot = 0; e.want = 0; say(e, 'up'); }
  },
  recover: 1.25,
  die(e) { letGo(e, 1); },
  anim(e, dt) {
    const g = e.g, st = e.state, sp = Math.hypot(e.vel.x, e.vel.z), I = inkOf(g); if (st !== 'windup' && st !== 'attack') { e.want = 0; e.hot = 0; }
    e.flat = damp(e.flat, e.want, e.want ? 13 : 8, dt); const f = e.flat, hop = f < 0.4 && sp > 0.5 && e.onGround ? Math.abs(Math.sin(e.t * 8 + e.bob)) : 0;
    // the pool it stands in
    if (!e.blot || e.blot.dead) e.blot = I.add(e.pos.x, e.pos.z, 0.8, { life: Infinity, grow: 0.4, rag: 0.8 }); const B = e.blot; B.x = e.pos.x; B.z = e.pos.z; B.moved = true; B.r = lerp(0.82, 1.02, f) * (1 + (e.hot || 0) * 0.26) * (st === 'dying' ? Math.max(0.01, 1 - e.st * 2) : 1); B.a = e.onGround || f > 0.5 ? 0.96 : 0.5; if (st !== 'attack') B.hot = damp(B.hot, 0, 6, dt);
    if (sp > 1 && f < 0.3 && (e.drip = (e.drip || 0) - dt * sp) < 0) { e.drip = rand(1.6, 3.4); I.add(e.pos.x + rand(-0.3, 0.3), e.pos.z + rand(-0.3, 0.3), rand(0.09, 0.22), { grow: 0.1, life: 1.2, fade: 1 }); }
    const q = 1 + 0.03 * Math.sin(e.t * 5 + e.bob) - hop * 0.1; e.skin.scale.set((1 + 0.75 * f) / Math.sqrt(q), lerp(q, 0.05, f), (1 + 0.75 * f) / Math.sqrt(q)); e.skin.position.y = lerp(0, 0.02, f);
    e.face.position.y = lerp(0, -0.4, f); e.face.position.z = lerp(0, 0.12, f); e.face.rotation.x = 0; const [lx, ly] = e.aggro ? lookAt(e, 0.5) : [Math.sin(e.t * 0.7 + e.bob) * 0.8, Math.sin(e.t * 0.43) * 0.3];
    setEyes(e.look2, dt, lx, ly, st === 'stagger' ? 0.15 : st === 'recover' ? 0.55 + 0.25 * Math.sin(e.t * 9) : f > 0.5 ? 0.62 : blinkOf(e), e.aggro ? 1 : 0.1);
    // the quill: lies back, writes in the air as it hops, stands straight up like a fin when it dives
    const T = e.tail; T.position.y = lerp(0.86, -0.12, f); T.position.z = lerp(-0.3, -0.1, f); T.rotation.x = damp(T.rotation.x, f > 0.5 ? -0.12 - clamp(sp * 0.035, 0, 0.45) : st === 'recover' ? -1.0 + Math.sin(e.t * 14) * 0.08 : -0.38 - clamp(sp * 0.05, 0, 0.35), 9, dt); T.rotation.z = Math.sin(e.t * (sp > 0.5 ? 11 : 2.6) + e.bob) * (sp > 0.5 ? 0.2 : 0.1) * (1 - f * 0.6) + (e.hot || 0) * Math.sin(e.t * 60) * 0.1; T.visible = !(e.nibT >= 0 && e.nibT < 0.4);
    if (e.nibT >= 0) { e.nibT += dt; const t = e.nibT, up = t < 0.07 ? t / 0.07 : t < 0.36 ? 1 + 0.1 * Math.exp(-(t - 0.07) * 14) * Math.cos((t - 0.07) * 50) : 1 - smooth(0.36, 0.56, t); e.nib.position.y = e.pos.y - 2.4 + up * 2.3; if (t > 0.6) { e.nibT = -1; e.nib.visible = false; } }
    return [1, 0, hop * 0.3];
  },
  cleanup(e) { e.nib.removeFromParent(); if (e.blot) inkOf(e.g).drop(e.blot, 0.35); }
};

// ---------- the Scribe ----------
let PAGE = null;
function pageTex() {
  if (PAGE) return PAGE; const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512; const c = cv.getContext('2d'); let sd = 11; const R = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
  c.fillStyle = '#f3e2bb'; c.fillRect(0, 0, 256, 512); for (let i = 0; i < 60; i++) { c.fillStyle = R() < 0.5 ? 'rgba(255,248,226,.3)' : 'rgba(160,110,60,.1)'; c.beginPath(); c.ellipse(R() * 256, R() * 512, 10 + R() * 50, 8 + R() * 30, R() * 3, 0, TAU); c.fill(); }
  c.font = 'italic 600 23px Georgia, "Times New Roman", serif'; const W = ['the rain stopped at four', 'he laughed at the kite', 'bread and blue honey', 'nobody is to go home yet', 'she had the red scarf on', 'it was a Tuesday', 'the light on the water', 'do not turn the page', 'they said see you soon', 'I counted the lanterns', 'the third step creaks', 'all of it, all of it'];
  for (let y = 26, i = 0; y < 505; y += 27, i++) { let x = 10 + R() * 14; c.fillStyle = ['#2a1a5a', '#3a2a7a', '#241650'][i % 3]; for (const ch of W[(i * 5) % W.length]) { c.save(); c.translate(x, y + (R() - 0.5) * 2.4); c.rotate((R() - 0.5) * 0.1); c.fillText(ch, 0, 0); c.restore(); x += c.measureText(ch).width * 0.93; } if (R() < 0.2) { c.strokeStyle = '#3a2a7a'; c.lineWidth = 2; c.beginPath(); c.moveTo(14, y - 6); c.lineTo(180 + R() * 60, y - 8 + R() * 5); c.stroke(); } }
  PAGE = new THREE.CanvasTexture(cv); PAGE.colorSpace = THREE.SRGBColorSpace; PAGE.anisotropy = 8; return PAGE;
}
let PM = null; const pageMat = () => PM || (PM = worldMat({ map: pageTex(), double: true, wrap: 0.85, rim: 0.5, emissive: '#8a7048', ei: 0.42 }));
// a robe of strips cut from pages: two layers, every strip as long as it likes. sway() moves them
class Robe {
  constructor(o = {}) {
    const R = (() => { let s = o.seed || 7; return () => (s = (s * 9301 + 49297) % 233280) / 233280; })(), n = o.n || 21, NR = this.NR = 7, L = this.L = [], I = [], uv = []; this.top = o.top || 1.56; this.r0 = o.r0 || 0.25; this.flare = o.flare || 0.24;
    for (let i = 0; i < n; i++) { const inner = i >= n * 0.55, k = inner ? n - Math.ceil(n * 0.55) : Math.ceil(n * 0.55), a = (inner ? i - Math.ceil(n * 0.55) : i) / k * TAU + (inner ? 0.35 : 0) + (R() - 0.5) * 0.18; L.push({ a, w: 0.13 + R() * 0.05, len: this.top - (inner ? 0.02 : 0.16) - R() * 0.34, in: inner ? 0.05 : 0, ph: R() * 9, u: R() * 0.55, v: R() * 0.3, tw: (R() - 0.5) * 0.5 }); }
    L.forEach((s, q) => { const b = q * (NR + 1) * 2; for (let i = 0; i <= NR; i++) { uv.push(s.u, 1 - s.v - i / NR * 0.7, s.u + 0.42, 1 - s.v - i / NR * 0.7); if (i < NR) { const k = b + i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } });
    this.P = new Float32Array(n * (NR + 1) * 6); const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(this.P.length), 3)); g.setIndex(I);
    this.m = new THREE.Mesh(g, pageMat()); this.m.castShadow = true; this.m.frustumCulled = false; this.sway(0, 0, 0, 0); g.computeVertexNormals();
  }
  // t: the time; lx, lz: which way the robe trails (in its own space); up: how much it billows
  sway(t, lx, lz, up = 0) {
    const P = this.P, NR = this.NR; let q = 0; for (const s of this.L) for (let i = 0; i <= NR; i++) {
      const k = i / NR, y = this.top - s.len * k, k2 = k * k, r = this.r0 - s.in + this.flare * Math.pow(k, 0.8) * (1 + up * 0.8) + Math.sin(t * 2.1 + s.ph + k * 4) * 0.05 * k, a = s.a + s.tw * k2 * 0.5 + Math.sin(t * 1.4 + s.ph) * 0.09 * k2, w = s.w * (0.8 + 0.55 * k) * (i === NR ? 0.72 : 1) / Math.max(0.2, r), jag = i === NR ? 0.07 : 0;
      for (const sd of [-1, 1]) { const b = a + sd * w * 0.5 * 1.9; P[q++] = Math.sin(b) * r + lx * k2; P[q++] = y + (sd > 0 ? jag : 0) + up * 0.25 * k2; P[q++] = Math.cos(b) * r + lz * k2; }
    }
    this.g.attributes.position.needsUpdate = true;
  }
}
// a hat folded out of a page
function hatGeo() { const w = 0.46, h = 0.5, d = 0.29, b = 0.17, F = (...p) => p, T = [F([-w, 0, d], [w, 0, d], [0, h, 0.02]), F([w, 0, -d], [-w, 0, -d], [0, h, -0.02]), F([w, 0, d], [w, 0, -d], [0, h, 0]), F([-w, 0, -d], [-w, 0, d], [0, h, 0])], P = [], U2 = []; for (const f of T) { P.push(...f.flat()); U2.push(0.05, 0.1, 0.95, 0.1, 0.5, 0.5); } const o = 1.13; for (const s of [1, -1]) { const A = [-w * 1.02, 0, d * s], B = [w * 1.02, 0, d * s], C = [w * o, b, d * s * 1.42], D = [-w * o, b, d * s * 1.42]; for (const f of [[A, B, C], [A, C, D]]) { P.push(...f.flat()); } U2.push(0.05, 0.6, 0.95, 0.6, 0.95, 0.72, 0.05, 0.6, 0.95, 0.72, 0.05, 0.72); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); g.computeVertexNormals(); return g; }
let BRASS = null; const brass = () => BRASS || (BRASS = worldMat({ color: '#c8923e', wrap: 0.5, rim: 1.8, emissive: '#5a3208', ei: 0.4, see: true }));
function buildScribe(e) {
  const B = new THREE.Group(), bm = inkMat(), ramp = mixer([0, '#0a051c'], [0.6, '#1c1048'], [1, '#38229a']);
  // the ink inside, ending in a curl that never touches the ground
  const core = new THREE.LatheGeometry([[0.05, 0.12], [0.15, 0.3], [0.21, 0.62], [0.23, 1.0], [0.27, 1.34], [0.22, 1.52], [0.11, 1.64], [0, 1.66]].map(p => new THREE.Vector2(p[0], p[1])), 18), curl = tubeGeo([[0, 0.3, 0, 0.13], [0.02, 0.12, -0.04, 0.09], [0.1, -0.03, -0.09, 0.055], [0.2, -0.05, -0.05, 0.03], [0.22, 0.03, 0.01, 0.008]], 8), hd = new THREE.SphereGeometry(0.27, 18, 14); hd.scale(1, 1.06, 0.98); hd.translate(0, 1.87, 0.02);
  const body = new THREE.Mesh(merge([core.toNonIndexed(), curl.toNonIndexed(), hd.toNonIndexed()].map(g => { g.deleteAttribute('uv'); return col(g, (t, x, y) => ramp(t, y / 2)); })), bm); body.castShadow = true; B.add(body);
  e.robe = new Robe({ seed: Math.floor(Math.random() * 90) + 3 }); B.add(e.robe.m);
  // a ruff of cut paper, the folded hat
  const ruff = []; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, g = new THREE.ConeGeometry(0.1, 0.24, 4); g.scale(1, 1, 0.3); g.rotateX(1.25); g.translate(0, 0, 0.24); g.rotateY(a); g.translate(0, 1.6, 0); ruff.push(g); } B.add(new THREE.Mesh(merge(ruff.map((g, i) => tint(g, i % 2 ? PAPER : PAPER2))), worldMat({ vc: true, wrap: 0.8, double: true, emissive: '#6a5030', ei: 0.25 })));
  const H = e.head = new THREE.Group(); H.position.set(0, 1.87, 0.02); B.add(H); const hat = new THREE.Mesh(hatGeo(), pageMat()); hat.position.set(0, 0.12, -0.03); hat.rotation.set(-0.1, 0.12, 0.09); hat.scale.setScalar(0.92); hat.castShadow = true; H.add(hat);
  // the reading lens, on a chain, and one pale eye beside it
  const L = e.lens = new THREE.Group(); L.position.set(-0.115, 0.0, 0.25); H.add(L); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.02, 8, 26), brass()); L.add(ring); e.glass = new THREE.Mesh(new THREE.CircleGeometry(0.105, 24), glowMat('#ffd27a', { k: 1.25 })); e.glass.position.z = -0.004; L.add(e.glass); e.pup = new THREE.Mesh(new THREE.CircleGeometry(0.04, 16), glowMat('#1a0a30')); e.pup.position.z = 0.006; L.add(e.pup);
  const chain = new THREE.Mesh(tubeGeo([[-0.22, 1.86, 0.27, 0.009], [-0.3, 1.74, 0.25, 0.009], [-0.28, 1.62, 0.22, 0.009], [-0.16, 1.55, 0.27, 0.009]], 5), brass()); B.add(chain); e.eye2 = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), glowMat('#fff0d0', { k: 1.5 })); e.eye2.scale.set(1, 0.7, 0.5); e.eye2.position.set(0.115, 0.01, 0.262); H.add(e.eye2);
  // the arm that writes, the arm that holds the book
  const arm = (pts) => col(tubeGeo(pts, 8), (t) => t.set('#1a1046')), R = e.armR = new THREE.Group(); R.position.set(-0.24, 1.4, 0.06); R.add(new THREE.Mesh(arm([[0, 0, 0, 0.075], [-0.1, -0.16, 0.14, 0.065], [-0.05, -0.12, 0.36, 0.05], [0, -0.02, 0.52, 0.055]]), bm)); const hand = new THREE.Mesh(col(new THREE.SphereGeometry(0.085, 10, 8), t => t.set('#2a1a6a')), bm); hand.position.set(0, 0, 0.55); R.add(hand); B.add(R);
  const Q = e.quill = quill(1.35, 0.2, { bend: 0.22, b: '#cfd8ff', c: '#7a8ae8' }); Q.position.set(0.02, -0.22, 0.72); Q.rotation.set(-0.55, 0, 0.25); R.add(Q); e.tip = new THREE.Object3D(); e.tip.position.set(0.02, -0.24, 0.74); R.add(e.tip);
  const LA = e.armL = new THREE.Group(); LA.position.set(0.24, 1.38, 0.06); LA.add(new THREE.Mesh(arm([[0, 0, 0, 0.075], [0.12, -0.2, 0.1, 0.065], [0.1, -0.24, 0.28, 0.05]]), bm)); const bk = [], pg = (s) => { const g = new THREE.PlaneGeometry(0.24, 0.32, 5, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.sin((p.getX(i) / 0.24 + 0.5) * Math.PI)); g.rotateX(-Math.PI / 2 + 0.55); g.rotateZ(s * -0.16); g.translate(s * 0.125, 0.02, 0); return g; }; const book = new THREE.Group(); book.position.set(0.08, -0.18, 0.36); for (const s of [-1, 1]) book.add(new THREE.Mesh(pg(s), pageMat())); const cv = new THREE.BoxGeometry(0.54, 0.02, 0.36); cv.rotateX(0.55); bk.push(tint(cv, '#4a1f3a')); book.add(new THREE.Mesh(merge(bk), worldMat({ vc: true, rim: 1 }))); LA.add(book); B.add(LA);
  e.eyes = []; e.bodyMat = bm; e.top = 2.7; e.lx = e.lz = 0; e.kids = 0; e.kidT = rand(3, 5); return B;
}
const LEN = 5.2;     // how long a line it writes (m)
function dropLine(e, cut = false) { const L = e.line; if (!L) return; e.line = null; L.S.dispose(); if (L.fly) L.fly.dead = true; const g = e.g; if (cut !== null) for (let i = 0; i < 7; i++) { const k = (i / 6 - 0.5) * LEN * L.k; inkBurst(g.fx, L.c.x + L.r.x * k, L.c.y, L.c.z + L.r.z * k, 4, 2.6); } }
const scribe = {
  ...ENDS, name: 'Scribe', hp: 88, dmg: 18, speed: 3.9, r: 0.62, sight: 27, reach: 15, poise: 22, xp: 26, amber: [9, 16], drops: [['keptpage', 0.45], ['eveink', 0.35]], fly: 0.42, ranged: 5, circle: 0.6, floats: true, top: 2.7,
  build: buildScribe, keep: () => 9.5, canAttack: (e, d) => d < 15.5,
  hover: (e, g) => Math.max(g, surface(e.g.era, e.pos.x, e.pos.z)) + 0.42 + Math.sin(e.t * 1.7 + e.bob) * 0.12,
  // (it writes: a line across Sprig's way, from left to right)
  windup: 1.18, startWindup(e) { const g = e.g; dropLine(e, null); e.line = { S: new Script(g.scene, { row: [0, 1, 2, 4, 5, 6][Math.floor(Math.random() * 6)], h: 0.62, n: 26, glow: '#9a5cff' }), k: 0, c: new V(), d: new V(), r: new V(), fly: null, t: 0 }; say(e, 'write'); },
  onWindup(e, dt, toP) {
    const L = e.line; if (!L) return; const k = L.k = clamp((e.st - 0.08) / 0.92, 0, 1); if (e.st < 0.86) L.d.copy(toP); L.r.set(L.d.z, 0, -L.d.x); L.c.copy(e.pos).addScaledVector(L.d, 1.5); L.c.y = surface(e.g.era, L.c.x, L.c.z) + 0.46; scribeLine(e, L, k); L.S.set({ hot: e.st > 0.94 ? (e.st - 0.94) * 4 : 0.1 });
    // the pen runs along it
    if (k < 1) { const x = (k - 0.5) * LEN; e.g.fx.one('magic', L.c.x + L.r.x * x, L.c.y, L.c.z + L.r.z * x, rand(-0.4, 0.4), rand(0.2, 1), rand(-0.4, 0.4), { col: [1.6, 0.6, 2.8], life: 0.4, scale: 0.8 }); }
  },
  start(e) { const L = e.line; if (!L) return; sendLine(e, L); say(e, 'line'); },
  attack(e, dt) { e.vel.x = damp(e.vel.x, 0, 6, dt); e.vel.z = damp(e.vel.z, 0, 6, dt); if (e.st > 0.45) { e.state = 'recover'; e.st = 0; } },
  recover: 0.9,
  die(e) { dropLine(e); letGo(e, 1.35); for (let i = 0; i < 8; i++) e.g.fx.one('petal', e.pos.x + rand(-0.4, 0.4), e.pos.y + rand(0.4, 1.7), e.pos.z + rand(-0.4, 0.4), rand(-1.6, 1.6), rand(1, 3), rand(-1.6, 1.6), { col: [0.95, 0.86, 0.66], scale: 1.7 }); },
  anim(e, dt) {
    const st = e.state, g = e.g; if (e.line && !e.line.fly && st !== 'windup' && st !== 'attack') dropLine(e);
    // new Inklings: a round word on the ground, and out of it one climbs (never more than two for each Scribe)
    if (e.aggro && e.kid && e.kids < 2 && st === 'chase' && (e.kidT -= dt) <= 0) { if (g.combat.enemies.filter(o => o.alive && o.kind === 'inkling').length < 3) { e.kids++; e.kidT = rand(8, 10.5); const a = Math.random() * TAU, x = e.pos.x + Math.sin(a) * 2.4, z = e.pos.z + Math.cos(a) * 2.4; writeIn(g, x, z, () => e.kid && e.kid('inkling', x, z)); say(e, 'write', 0.7); } else e.kidT = 2; }
    // how the robe trails: against the way it is going, seen from its own side
    const c = Math.cos(e.yaw), s = Math.sin(e.yaw), vx = e.vel.x * c - e.vel.z * s, vz = e.vel.x * s + e.vel.z * c; e.lx = damp(e.lx, clamp(-vx * 0.09, -0.5, 0.5), 5, dt); e.lz = damp(e.lz, clamp(-vz * 0.09, -0.5, 0.5), 5, dt); e.robe.sway(e.t, e.lx, e.lz, st === 'dying' ? e.st * 3 : st === 'stagger' ? 0.7 : 0.08 + 0.06 * Math.sin(e.t * 1.3));
    const [lx, ly] = e.aggro ? lookAt(e, 1.8) : [Math.sin(e.t * 0.6) * 0.7, -0.4]; e.head.rotation.set(damp(e.head.rotation.x, -ly * 0.35 + (st === 'idle' ? 0.3 : 0), 6, dt), damp(e.head.rotation.y, lx * 0.6, 6, dt), Math.sin(e.t * 0.9 + e.bob) * 0.06 + (st === 'stagger' ? 0.4 : 0)); e.pup.position.x = clamp(lx, -1, 1) * 0.04; e.pup.position.y = ly * 0.03; e.glass.material.color.set('#ffd27a').multiplyScalar(st === 'windup' ? 1.5 + Math.sin(e.st * 26) * 0.5 : 1.1); e.eye2.scale.y = 0.7 * blinkOf(e) + 0.02;
    // writing: from its right hand (Sprig's left) across to the other side; otherwise it scratches away in its book
    const w = st === 'windup' ? 1 : 0, k = e.line ? e.line.k : 0; e.armR.rotation.y = damp(e.armR.rotation.y, w ? lerp(-0.75, 0.95, k) : st === 'attack' ? 1.2 : 0.62, w ? 16 : 7, dt); e.armR.rotation.x = damp(e.armR.rotation.x, w ? 0.42 + Math.sin(e.st * 34) * 0.07 : st === 'attack' ? -0.5 : 0.08 + Math.sin(e.t * 9) * 0.05, 12, dt); e.quill.rotation.z = 0.25 + Math.sin(e.t * (w ? 30 : 9)) * 0.12;
    return [1, st === 'attack' ? 0.22 : clamp(vz * 0.04, -0.2, 0.25), 0];
  },
  cleanup(e) { dropLine(e, null); e.robe.g.dispose(); }
};
function scribeLine(e, L, k) { const E = e.g.era, t = e.t; L.S.lay((q, p, u) => { const x = (q - 0.5) * LEN; p.set(L.c.x + L.r.x * x, 0, L.c.z + L.r.z * x); p.y = L.c.y + Math.sin(q * 9 + t * 5) * 0.045; p.addScaledVector(L.d, Math.sin(q * 6 + t * 3) * 0.12 - Math.pow(q - 0.5, 2) * 1.3); }, k); }
function sendLine(e, L) {
  const g = e.g, C = g.combat, P = g.player; let gone = 0; L.k = 1; L.did = false;
  L.fly = C.sfx.add({ life: Infinity, free: () => { if (e.line === L) e.line = null; L.S.dispose(); }, tick: (u, dt) => {
    if (L.fly.dead) return; const v = 11.5 * dt; gone += v; L.c.addScaledVector(L.d, v); L.c.y = damp(L.c.y, surface(g.era, L.c.x, L.c.z) + 0.42, 9, dt); L.t += dt; scribeLine({ g, t: L.t * 2.2 }, L, 1); const a = Math.min(1, (24 - gone) / 5); L.S.set({ a, hot: 0.55 + 0.2 * Math.sin(L.t * 24) });
    if (Math.random() < dt * 26) { const x = rand(-0.5, 0.5) * LEN; g.fx.one('splash', L.c.x + L.r.x * x, L.c.y - 0.2, L.c.z + L.r.z * x, 0, 0.6, 0, { col: [0.05, 0.02, 0.16], life: 0.5, scale: 1.4 }); }
    const dx = P.pos.x - L.c.x, dz = P.pos.z - L.c.z, s = dx * L.d.x + dz * L.d.z, w = Math.abs(dx * L.r.x + dz * L.r.z), low = P.pos.y - surface(g.era, P.pos.x, P.pos.z) < 0.66;
    // a blow at the right moment cuts the sentence in two
    if (s > 0 && s < 2.5 && w < LEN / 2 && P.action && P.action.swinging) { C.num(_v.set(P.pos.x + L.d.x * -1.2, P.pos.y + 1.7, P.pos.z + L.d.z * -1.2), 'CUT!', 'parry', '#d8b8ff'); for (let i = 0; i < 9; i++) { const k = (i / 8 - 0.5) * LEN; inkToGold(g.fx, L.c.x + L.r.x * k, L.c.y, L.c.z + L.r.z * k, 3, 0.3); inkBurst(g.fx, L.c.x + L.r.x * k, L.c.y, L.c.z + L.r.z * k, 3, 3); } g.cam.shake(0.2); say(e, 'cut', 1, P.pos); if (e.alive && e.state !== 'dying') C.daze(e, 1.6); L.fly.dead = true; return; }
    if (!L.did && Math.abs(s) < 0.42 && w < LEN / 2 + 0.1 && low) { L.did = true; if (P.hurt(e.K.dmg, _w.copy(L.c).addScaledVector(L.d, -1), 4)) { writeDown(g); if (!g.prog.flags.inkTip) { g.prog.flags.inkTip = 1; g.hud.toast('Written down! <b>Dash to shake the words off.</b> Jump over the next line, or cut it with a blow.', '#c9a8ff'); } } }
    if (gone > 24) L.fly.dead = true;
  } });
}
// a round word on the ground, out of which something climbs after a moment
export function writeIn(g, x, z, then) {
  const b = inkOf(g).add(x, z, 0.95, { grow: 0.9, life: 1.05, fade: 0.8, rag: 0.7 }), R = new Script(g.scene, { row: 7, h: Script.fit(0.9, 0.3, 7), n: 40, glow: '#b06bff' }); let done = false;
  const L = g.combat.sfx.add({ life: 1.5, free: () => R.dispose(), tick: (u, dt) => { const t = L.t, y = surface(g.era, x, z); R.ring(x, y + 0.2 + t * 0.35, z, 0.9 - t * 0.2, { turn: t * 1.6, k: Math.min(1, t / 0.8) }); R.set({ a: Math.min(1, (1.5 - t) * 3) }); b.hot = Math.min(0.7, t * 0.7) * (t < 1.05 ? 1 : 0); if (!done && t > 1) { done = true; inkBurst(g.fx, x, y + 0.2, z, 14, 4, { up: 1.5 }); then(); } } });
}

// ---------- the Inkwell ----------
const POT = [[0, 0.42], [0.62, 0.42], [0.98, 0.55], [1.16, 0.86], [1.18, 1.24], [1.06, 1.6], [0.84, 1.86], [0.72, 2.02], [0.72, 2.16]];
function buildInkwell(e) {
  const B = new THREE.Group(), lathe = (P, k = 1, n = 30) => new THREE.LatheGeometry(P.map(p => new THREE.Vector2(p[0] * k, p[1])), n), bm = inkMat(true);
  // the ink: up to a hand under the neck, with a surface that slops about
  const cut = POT.filter(p => p[1] <= 1.6), IP = cut.map(([r, y]) => [Math.max(0, r - 0.07), y + (y < 0.5 ? 0.06 : 0)]), ramp = mixer([0, '#0a051c'], [0.6, '#1c1050'], [1, '#3a22a0']); const ink = new THREE.Mesh(col(lathe(IP), (t, x, y) => ramp(t, (y - 0.4) / 1.25)), bm); ink.castShadow = true; B.add(ink);
  const sg = new THREE.CircleGeometry(0.99, 30); sg.rotateX(-Math.PI / 2); e.top0 = new THREE.Mesh(sg, worldMat({ color: '#241458', wrap: 0.6, rim: 1.4, emissive: '#5a2ad0', ei: 0.5, see: true })); e.top0.position.y = 1.585; B.add(e.top0);
  // two eyes swimming in it, pressed against the glass
  const F = e.face = new THREE.Group(); B.add(F); e.look2 = [-1, 1].map(s => { const q = paperEye(F, 0, 0, 0, 0.27, s); return q; });
  // the glass, thick at the foot
  const gm = worldMat({ color: '#cfd8ff', transparent: true, opacity: 0.17, rim: 3.4, wrap: 0.8, depthWrite: false }), gl = new THREE.Mesh(lathe(POT), gm); gl.renderOrder = 4; B.add(gl); const sh = glowMat('#fff2e0', { k: 0.85, opacity: 0.5 }); for (const [x, y, z, a, b, r] of [[-0.86, 1.34, 0.72, 0.07, 0.24, 0.35], [-0.95, 0.94, 0.7, 0.045, 0.1, 0.1]]) { const q = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), sh); q.scale.set(a, b, 0.03); q.position.set(x, y, z); q.rotation.set(-0.25, -0.86, r); q.renderOrder = 5; B.add(q); }
  // collar, lid on a hinge, feet
  const br = brass(), bp = []; const tor = (r, t, y) => { const g = new THREE.TorusGeometry(r, t, 10, 34); g.rotateX(Math.PI / 2); g.translate(0, y, 0); bp.push(g); }; tor(0.78, 0.1, 2.0); tor(0.76, 0.07, 2.18); tor(1.13, 0.05, 0.72); { const g = new THREE.CylinderGeometry(0.75, 0.75, 0.2, 30, 1, true); g.translate(0, 2.08, 0); bp.push(g); } const collar = new THREE.Mesh(merge(bp.map(g => g.toNonIndexed())), br); collar.castShadow = true; B.add(collar);
  const L = e.lid = new THREE.Group(); L.position.set(0, 2.24, -0.74); B.add(L); const lp = [new THREE.SphereGeometry(0.82, 28, 8, 0, TAU, 0, Math.PI / 2).scale(1, 0.34, 1).translate(0, 0, 0.74), new THREE.SphereGeometry(0.12, 12, 9).translate(0, 0.34, 0.74), new THREE.TorusGeometry(0.8, 0.055, 8, 30).rotateX(Math.PI / 2).translate(0, 0.0, 0.74), new THREE.CylinderGeometry(0.07, 0.07, 0.4, 8).rotateZ(Math.PI / 2)]; const lid = new THREE.Mesh(merge(lp.map(g => g.toNonIndexed())), br); lid.castShadow = true; L.add(lid);
  e.feet = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const G = new THREE.Group(); G.position.set(x * 0.72, 0.62, z * 0.72); const a = Math.atan2(x, z), p = [tubeGeo([[0, 0.05, 0, 0.13], [0, -0.06, 0.2, 0.12], [0, -0.26, 0.32, 0.09], [0, -0.42, 0.26, 0.08], [0, -0.52, 0.32, 0.11]], 9).toNonIndexed()]; for (const t of [-0.45, 0, 0.45]) p.push(tubeGeo([[0, -0.52, 0.3, 0.08], [Math.sin(t) * 0.16, -0.54, 0.3 + Math.cos(t) * 0.16, 0.075], [Math.sin(t) * 0.24, -0.6, 0.3 + Math.cos(t) * 0.24, 0.02]], 6).toNonIndexed()); const m = new THREE.Mesh(merge(p), br); m.rotation.y = a; m.castShadow = true; G.add(m); B.add(G); return G; });
  // a label, and the great quill it came with
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#f0ddb6'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#8a5a3a'; c.lineWidth = 5; c.strokeRect(9, 9, 238, 110); c.fillStyle = '#2a1a5a'; c.font = 'italic 600 45px Georgia, "Times New Roman", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('everything', 128, 66); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; e.tex = tx; const lb = new THREE.CylinderGeometry(1.2, 1.17, 0.42, 14, 1, true, -0.42, 0.84); const lm = new THREE.Mesh(lb, worldMat({ map: tx, wrap: 0.8, emissive: '#6a5030', ei: 0.25, see: true })); lm.position.y = 0.8; lm.rotation.y = 0.12; B.add(lm);
  const Q = e.quill = quill(3.0, 0.42, { bend: 0.3, b: '#f2b8c8', c: '#c04a8a' }); Q.position.set(0.3, 1.5, -0.25); Q.rotation.set(-0.35, 0.3, -0.25); B.add(Q);
  e.eyes = []; e.bodyMat = bm; e.top = 3.2; e.lidA = 0.1; e.slop = new V(); e.slopV = new V(); e.last = ''; e.open = 0; return B;
}
const FAN = [[2.3, 0], [3.7, -0.4], [3.7, 0.4], [5.3, -0.56], [5.4, 0], [5.3, 0.56]];
const pool = (g, x, z, r, life) => inkOf(g).add(x, z, r, { grow: 0.12, life, fade: 1.2, stick: 0.5 });
const inkwell = {
  ...ENDS, name: 'The Inkwell', hp: 360, dmg: 22, speed: 2.8, r: 1.2, sight: 34, reach: 6, poise: 95, xp: 90, amber: [42, 60], elite: true, heavy: true, mass: 5, drops: [['eveink', 1], ['keptpage', 1], ['dew', 0.5]], top: 3.2,
  build: buildInkwell, keep: () => 4.4, canAttack: (e, d) => d < 17,
  windup: 90,
  startWindup(e) { const d = e.dist, M = d < 6.4 ? ['pour', 'pour', 'stamp'] : ['lob', 'lob', d < 10 ? 'stamp' : 'lob']; let m = M[Math.floor(Math.random() * M.length)]; if (m === e.last) m = M.find(q => q !== e.last) || m; e.mv = e.last = m; e.windT = { pour: 1.0, lob: 0.75, stamp: 0.8 }[m]; e.marks = null; say(e, m === 'stamp' ? 'crouch' : 'slosh'); },
  onWindup(e, dt, toP) {
    const g = e.g; if (e.mv === 'pour') { if (e.st < 0.45) e.aim.copy(toP); else if (!e.marks) { const a = Math.atan2(e.aim.x, e.aim.z); e.marks = FAN.map(([r, o]) => { const x = e.pos.x + Math.sin(a + o) * r, z = e.pos.z + Math.cos(a + o) * r; return inkOf(g).add(x, z, 1.32, { grow: e.windT - 0.45, life: 9, fade: 0.4, a: 0.5, hot: 0.9, rag: 0.5 }); }); } }
    if (e.st >= e.windT) e.st = 99;
  },
  start(e) {
    const g = e.g, P = g.player; if (e.mv === 'lob') { const y0 = e.pos.y + 2.5; for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, q = i ? rand(3, 4.6) : 0, x = P.pos.x + P.vel.x * 0.4 + Math.sin(a) * q, z = P.pos.z + P.vel.z * 0.4 + Math.cos(a) * q; lob(e, e.pos.x, y0, e.pos.z, x, z, 1.05 + i * 0.16); } say(e, 'lob'); }
    if (e.mv === 'stamp') { e.vel.set(e.aim.x * 2.5, 10.5, e.aim.z * 2.5); }
    if (e.mv === 'pour') say(e, 'pour');
  },
  attack(e, dt) {
    const g = e.g, P = g.player; if (e.mv !== 'stamp') { e.vel.x = damp(e.vel.x, 0, 6, dt); e.vel.z = damp(e.vel.z, 0, 6, dt); }
    if (e.mv === 'pour') { if (!e.did && e.st > 0.16) { e.did = true; g.cam.shake(0.35); let hit = false; for (const b of e.marks || []) { inkOf(g).drop(b, 0.15); pool(g, b.x, b.z, 1.5, 5); inkBurst(g.fx, b.x, surface(g.era, b.x, b.z) + 0.2, b.z, 9, 4.4, { up: 1.3 }); if (Math.hypot(P.pos.x - b.x, P.pos.z - b.z) < 1.45 && P.pos.y - surface(g.era, P.pos.x, P.pos.z) < 1.3) hit = true; } if (hit) P.hurt(e.K.dmg, e.pos, 9); e.marks = null; say(e, 'splash', 1.6); } if (e.st > 0.7) { e.state = 'stunned'; e.st = 0; e.dizzy = 1.5; } }
    else if (e.mv === 'lob') { if (e.st > 0.5) { e.state = 'recover'; e.st = 0; } }
    else if (!e.did && e.st > 0.2 && e.onGround) { e.did = true; e.vel.set(0, 0, 0); g.cam.shake(0.55); g.fx.ring(surface(g.era, e.pos.x, e.pos.z) < 0.02 ? 'splash' : 'dust', e.pos.x, e.pos.y + 0.2, e.pos.z, 1.3, 26, 8, { vy: 1.4 }); g.combat.shock(e.pos, 2.6, e.K.dmg, e); runRing(g, e.pos.x, e.pos.z, { R: 11, speed: 8.5, dmg: 16 }); say(e, 'stamp', 1.6); }
    else if (e.did && e.st > 0.75 || e.st > 2) { e.state = 'recover'; e.st = 0; }
  },
  recover: 0.95,
  die(e) { const g = e.g, p = e.pos; for (const b of e.marks || []) inkOf(g).drop(b, 0.2); letGo(e, 2.5); g.combat.sfx.shatter(p.x, p.y + 1.2, p.z, 2); inkBurst(g.fx, p.x, p.y + 1.4, p.z, 34, 8, { up: 1.2, scale: 1.4 }); g.cam.shake(0.7); say(e, 'crack', 1.5); if (e.kid) for (const s of [-1, 1]) { const x = p.x + Math.cos(e.yaw) * s * 1.9, z = p.z - Math.sin(e.yaw) * s * 1.9; e.kid('inkling', x, z, { jump: true }); } },
  anim(e, dt) {
    const st = e.state, sp = Math.hypot(e.vel.x, e.vel.z), wk = clamp(sp / 2, 0, 1) * (e.onGround ? 1 : 0), ph = e.t * 7.5; e.walk = damp(e.walk || 0, wk, 7, dt); const w = e.walk;
    // clumping along on its claws, rocking from side to side
    e.feet.forEach((f, i) => { const q = Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)); f.position.y = 0.62 + Math.max(0, q) * 0.22 * w; f.rotation.x = q * 0.35 * w; }); if (w > 0.4 && (e.stepT = (e.stepT || 0) - dt) < 0) { e.stepT = Math.PI / 7.5; say(e, 'clump', 0.7); }
    let tilt = Math.sin(ph) * 0.03 * w, lid = 0.12 + Math.abs(Math.sin(ph)) * 0.35 * w, sq = 1, roll = Math.sin(ph) * 0.09 * w; const u = e.st / (e.windT || 1);
    if (st === 'windup') { if (e.mv === 'pour') { tilt = -0.3 * smooth(0, 0.6, u) + 0.1 * Math.max(0, u - 0.8) * 5; lid = 0.3 + u * 1.3; } else if (e.mv === 'lob') { sq = 1 - 0.16 * Math.sin(Math.min(1, u) * Math.PI * 0.5) + Math.sin(e.st * 40) * 0.012; lid = 0.05; } else sq = 1 - 0.24 * smooth(0, 0.7, u); }
    else if (st === 'attack') { if (e.mv === 'pour') { tilt = e.st < 0.16 ? lerp(-0.2, 0.62, e.st / 0.16) : 0.62 * (1 - smooth(0.4, 0.7, e.st)); lid = 1.9; } else if (e.mv === 'lob') { sq = 1 + 0.16 * Math.exp(-e.st * 7) * Math.cos(e.st * 22); lid = 1.5 * (1 - smooth(0.2, 0.5, e.st)); } else { sq = e.onGround ? 1 - 0.2 * Math.exp(-(e.st % 1) * 3) : 1.08; lid = e.onGround ? 0.8 : 0.3; } }
    else if (st === 'stunned') { roll = Math.sin(e.t * 5) * 0.12; tilt = Math.cos(e.t * 4.3) * 0.08; lid = 0.7 + Math.sin(e.t * 9) * 0.2; }
    e.lidA = damp(e.lidA, lid, 14, dt); e.lid.rotation.x = -e.lidA; e.pivot.rotation.z = damp(e.pivot.rotation.z, roll, 10, dt);
    // the ink inside lags behind, and the eyes swim in it
    const c = Math.cos(e.yaw), s = Math.sin(e.yaw), ax = clamp(-(e.vel.x * c - e.vel.z * s) * 0.05 + roll * 1.4, -0.4, 0.4), az = clamp((e.vel.x * s + e.vel.z * c) * 0.05 - tilt * 0.7, -0.4, 0.4); e.slopV.x += ((ax - e.slop.x) * 60 - e.slopV.x * 3) * dt; e.slopV.z += ((az - e.slop.z) * 60 - e.slopV.z * 3) * dt; e.slop.addScaledVector(e.slopV, dt); e.top0.rotation.set(clamp(e.slop.z, -0.3, 0.3), 0, clamp(e.slop.x, -0.3, 0.3));
    const [lx, ly] = lookAt(e, 1.3); e.look2.forEach((q, i) => { const a = q.s * 0.4 + e.slop.x * 0.5 + Math.sin(e.t * 0.9 + i * 2) * 0.05, y = 1.2 + Math.sin(e.t * 1.3 + i * 1.9) * 0.07 + q.s * e.slop.x * 0.35, r = y > 1.25 ? 0.99 : 1.03; q.G.position.set(Math.sin(a) * r, y, Math.cos(a) * r); q.G.rotation.set(0, a, st === 'stunned' ? e.t * 5 * q.s : 0); }); setEyes(e.look2, dt, lx, ly, st === 'stagger' ? 0.1 : blinkOf(e), e.aggro ? 0.9 : 0);
    e.quill.rotation.z = -0.25 - e.slop.x * 0.8 + Math.sin(e.t * 1.6) * 0.05; e.quill.rotation.x = -0.35 + e.slop.z * 0.6;
    return [sq, tilt, 0];
  },
  cleanup(e) { for (const b of e.marks || []) inkOf(e.g).drop(b, 0.2); e.tex.dispose(); }
};
// a ball of ink thrown in an arc onto a marked place
let BALL = null;
export function lob(e, x0, y0, z0, x1, z1, T, o = {}) {
  const g = e.g, C = g.combat, y1 = surface(g.era, x1, z1), R = o.r || 1.75; BALL = BALL || { g: new THREE.SphereGeometry(0.34, 14, 10), m: worldMat({ color: '#170d3c', wrap: 0.4, rim: 3, emissive: EM, ei: 0.5 }) }; const m = new THREE.Mesh(BALL.g, BALL.m), D = C.sfx.circle('warn', R, '#c46bff', { k: 1.5 }); m.castShadow = true; D.at(x1, y1, z1);
  const vy = (y1 - y0) / T + 11 * T; const L = C.sfx.add({ m, life: Infinity, free: () => { D.fade(); }, tick: (u, dt) => { const t = L.t; D.D.uni.w.value = Math.min(1, t / T); const k = Math.min(1, t / T); m.position.set(lerp(x0, x1, k), y0 + vy * t - 11 * t * t, lerp(z0, z1, k)); m.scale.set(1 - 0.12 * Math.sin(t * 20), 1 + 0.12 * Math.sin(t * 20), 1); if (Math.random() < dt * 40) g.fx.one('splash', m.position.x, m.position.y, m.position.z, 0, 0, 0, { col: [0.04, 0.02, 0.14], life: 0.4, scale: 1.3 });
    if (t >= T) { L.dead = true; const P = g.player; inkBurst(g.fx, x1, y1 + 0.2, z1, 16, 5, { up: 1.2 }); pool(g, x1, z1, R * 0.86, o.stay ?? 3.6); g.cam.shake(0.14); g.bus.emit('ink', { s: 'splash', p: { x: x1, y: y1, z: z1 }, k: 1 }); if (Math.hypot(P.pos.x - x1, P.pos.z - z1) < R && P.pos.y - y1 < 1.4) P.hurt(o.dmg || Math.round(e.K.dmg * 0.8), { x: x1, y: y1, z: z1 }, 7); } } });
}

export const END_ENEMIES = { inkling, scribe, inkwell };
