// Ink. At the end of time the Dark King writes everything down so that it cannot get away, and what he writes with has
// come alive. This file holds the two things all of it is made of: Blots (pools, splashes and drips lying on the ground
// or on the still water, with ragged edges, wet and nearly black, violet where something is about to come up out of
// them) and Script (his handwriting as a ribbon in the air: a line that flies, a ring that closes, a thread that runs).
// The Inklings (actors/inkling.js) and the Dark King's own fight use them.
import { THREE, U, GLSL_COMMON, TAU, clamp } from '../core/engine.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new V(), _s = new V(), _n = new V();
export const INKS = { dark: '#0c0722', glow: '#8a4bff', hot: '#ff5ad0', gold: '#ffcf6a' };
const rand = (a, b) => a + Math.random() * (b - a);

// how high the surface lies that a foot or a drop of ink would rest on (the water, a court's floor, the ground)
export const surface = (era, x, z) => era.floorTop ? era.floorTop(x, z) : Math.max(era.groundAt(x, z), era.waterAt(x, z));

// ---------- blots ----------
const BLOT_VS = `attribute vec4 aS; attribute vec3 aT; varying vec2 vP; varying vec4 vS; varying vec3 vT; varying vec3 vWP;
void main(){ vP = position.xz; vS = aS; vT = aT; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
// aS: seed, how far it has spread (0..1), how solid (0..1), how hot its rim is (0..1); aT: how ragged, how far gone to gold, how it lies (its turn)
const BLOT_FS = `varying vec2 vP; varying vec4 vS; varying vec3 vT; varying vec3 vWP; uniform vec3 uSkyC;
${GLSL_COMMON}
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){
  float r = length(vP), an = atan(vP.x, vP.y), s = floor(vS.x * 16. + .5) / 16., g = vS.y; if (r > 1.) discard;
  float e = .74 + vT.x * (.09 * sin(an * 3. + s) + .07 * sin(an * 5. - s * 2.3) + .055 * sin(an * 9. + s * 4.1) + .05 * (tt_noise(vP * 5. + s * 7.) - .5));
  float d = r - e * g;
  // little drops thrown out round it
  for (int i = 0; i < 7; i++) { float k = float(i), a = (h1(s + k) + k) / 7. * 6.2831853, q = (.84 + .12 * h1(s * 1.7 + k)) * smoothstep(.15, .9, g), w = (.025 + .05 * h1(s * 2.9 + k)) * smoothstep(.2, .7, g) * min(1., vT.x); d = min(d, length(vP - vec2(sin(a), cos(a)) * q) - w); }
  float a = 1. - smoothstep(-.012, .012, d); float rim = exp(-pow((d + .03) / .035, 2.)), wide = exp(-pow((d + .02) / .11, 2.));
  if (a + wide * vS.w < .01) discard;
  // wet: the sky lies in it, brighter where it curves down at the edge towards the light
  vec2 out2 = vP / max(r, .001); float cs = cos(vT.z), sn = sin(vT.z); vec2 o3 = vec2(out2.x * cs + out2.y * sn, -out2.x * sn + out2.y * cs); vec3 v = normalize(cameraPosition - vWP);
  float edge = smoothstep(-.16, -.02, d), sun = max(0., dot(normalize(vec3(o3.x, .8, o3.y)), normalize(uSunDir + v))); float fr = pow(1. - max(v.y, 0.), 4.);
  vec3 c = vec3(.016, .008, .05) + uSkyC * (.05 + .24 * fr) * (1. - edge * .5) + uSunCol * pow(sun, 26.) * edge * .5;
  c += vec3(.55, .2, 1.25) * rim * (.22 + vS.w * 2.4) + vec3(1.5, .32, 1.35) * vS.w * vS.w * (rim * .9 + wide * .35 + a * .10 * (.6 + .4 * sin(uTime * 34.)));
  c = mix(c, vec3(2.2, 1.45, .5) * (.4 + rim), vT.y);
  c = tt_fog(c, vWP); float al = clamp(max(a, wide * vS.w * .7), 0., 1.) * vS.z; if (al < .004) discard; gl_FragColor = vec4(c, al);
}`;
const NB = 72;
export class Blots {
  constructor(app) {
    this.app = app; this.L = []; this.t = 0; const g = new THREE.CircleGeometry(1, 40); g.rotateX(-Math.PI / 2); g.rotateY(0); this.sky = { value: new THREE.Color(0.8, 0.55, 0.6) };
    this.S = new Float32Array(NB * 4); this.T = new Float32Array(NB * 3); g.setAttribute('aS', this.aS = new THREE.InstancedBufferAttribute(this.S, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aT', this.aT = new THREE.InstancedBufferAttribute(this.T, 3).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({ vertexShader: BLOT_VS, fragmentShader: BLOT_FS, uniforms: Object.assign({}, U, { uSkyC: this.sky }), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    this.m = new THREE.InstancedMesh(g, this.mat, NB); this.m.count = 0; this.m.frustumCulled = false; this.m.renderOrder = 2;
  }
  // a new blot. r: how far its edge is from the middle (m); o: { grow (seconds to spread), life (seconds, or Infinity), fade (seconds), rag (0 round .. 1 ragged), a (0..1), hot, y, gold }
  add(x, z, r, o = {}) {
    if (this.m.parent !== this.app.scene) this.app.scene.add(this.m);
    if (this.L.length >= NB) { const i = this.L.findIndex(b => b.life !== Infinity); if (i < 0) return { x, z, r, dead: true, hot: 0, g: 1 }; this.L.splice(i, 1); }
    const b = { x, z, r, y: o.y, t: 0, seed: Math.random() * 60, turn: Math.random() * TAU, grow: o.grow ?? 0.25, life: o.life ?? 3, fade: o.fade ?? 0.8, rag: o.rag ?? 1, a: o.a ?? 0.96, hot: o.hot || 0, g: o.g ?? 0, sx: 1, sz: 1, stick: o.stick || 0, gold: 0, turnGold: !!o.gold, dead: false, moved: true };
    this.L.push(b); return b;
  }
  // let one go (it draws itself together and is gone); gold: it turns to light on the way
  drop(b, fade = 0.5, gold = false) { if (!b || b.dead) return; b.life = b.t; b.fade = fade; b.turnGold = gold; }
  clear() { for (const b of this.L) b.dead = true; this.L.length = 0; this.m.count = 0; this.m.removeFromParent(); }
  update(dt) {
    this.t += dt; const E = this.app.era, P = this.app.player, sky = this.app.sky; if (sky && sky.hemi) this.sky.value.copy(sky.hemi.color).multiplyScalar(sky.hemi.intensity * 0.7); let n = 0;
    for (let i = 0; i < this.L.length; i++) {
      const b = this.L[i]; b.t += dt; if (b.dead || b.t > b.life + b.fade) { b.dead = true; this.L.splice(i--, 1); continue; }
      if (b.g < 1) b.g = b.grow > 0 ? Math.min(1, b.g + dt / b.grow) : 1; const out = clamp((b.t - b.life) / b.fade, 0, 1); if (b.turnGold) { b.gold = Math.min(1, out * 2.2); if (!b.lit && b.t > b.life) { b.lit = true; inkToGold(this.app.fx, b.x, b.y ?? surface(E, b.x, b.z), b.z, Math.round(6 + b.r * 9), b.r * 0.8); this.app.bus.emit('ink', { s: 'free', p: { x: b.x, y: b.y ?? surface(E, b.x, b.z), z: b.z }, k: b.r }); } }
      // (feet stick in some of them)
      if (b.stick && out <= 0 && b.g > 0.6 && P.ground && !P.ride && P.mode === 'ground' && Math.hypot(P.pos.x - b.x, P.pos.z - b.z) < b.r * 0.82) { P.slowT = 0.12; P.slowV = b.stick; }
      const k = 1 - Math.pow(1 - b.g, 3), y = (b.y ?? surface(E, b.x, b.z)) + 0.035 + n * 0.0006;
      // (lying the way the ground does)
      if (b.y === undefined && b.r > 0.35) { if (b.moved || !b.n) { const q = b.r * 0.6, hx = surface(E, b.x + q, b.z) - surface(E, b.x - q, b.z), hz = surface(E, b.x, b.z + q) - surface(E, b.x, b.z - q); b.n = b.n || new V(); b.n.set(clamp(-hx / (2 * q), -0.5, 0.5), 1, clamp(-hz / (2 * q), -0.5, 0.5)).normalize(); b.moved = false; } _q.setFromUnitVectors(UP, b.n); } else _q.identity();
      _q.multiply(_qy(b.turn)); _m.compose(_p.set(b.x, y, b.z), _q, _s.set(b.r / 0.74 * b.sx, 1, b.r / 0.74 * b.sz)); this.m.setMatrixAt(n, _m);
      this.S.set([b.seed, k * (1 - out * 0.35), b.a * (1 - out), b.hot], n * 4); this.T.set([b.rag, b.gold, b.turn], n * 3); n++;
    }
    this.m.count = n; this.m.visible = n > 0; if (n) { this.m.instanceMatrix.needsUpdate = true; this.aS.needsUpdate = true; this.aT.needsUpdate = true; }
  }
}
const _qq = new THREE.Quaternion(), _qy = (a) => _qq.setFromAxisAngle(UP, a);
// the game's one set of blots (it lives among the spell effects, so it slows down with them and is wiped away with them)
export function inkOf(app) {
  let I = app.ink; if (I && !I.off) return I; if (!I) I = app.ink = new Blots(app); I.off = false; for (const b of I.L) b.dead = true; I.L.length = 0;
  app.combat.sfx.add({ m: I.m, life: Infinity, tick: (u, dt) => I.update(dt), free: () => { I.clear(); I.off = true; } }); return I;
}

// ---------- his handwriting ----------
// every row goes round without a seam
export const ROWS = ['stay.  stay.  stay a little longer.  ', 'not yet.  not today.  not like this.  not yet.  ', 'everything as it was.  everything as it was.  ', 'write it down and it cannot leave.  ',
  'do not go.  do not go.  please do not go.  ', 'I remember, I remember, I remember.  ', 'one more evening.  one more.  only one more.  ', 'stay.  '];
let SHEET = null; const NR = ROWS.length, REP = [];
export function scriptSheet() {
  if (SHEET) return SHEET; const W = 2048, H = 128 * NR, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; c.textBaseline = 'middle';
  let sd = 5; const R = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
  ROWS.forEach((t, i) => {
    const big = i === NR - 1, f = big ? 104 : 84; c.font = `italic 600 ${f}px Georgia, "Times New Roman", serif`; const w = c.measureText(t).width, n = Math.max(1, Math.round(W / w)), sx = W / (n * w), y = 128 * i + 62; let x = 0; REP[i] = n;
    c.save(); c.beginPath(); c.rect(0, 128 * i, W, 128); c.clip();
    // red: the letters; green: a soft halo round them (each letter a little out of line, as a pen would)
    for (let k = 0; k < n; k++) for (const ch of t) { const cw = c.measureText(ch).width * sx; if (ch !== ' ') { const dy = (R() - 0.5) * 7, rt = (R() - 0.5) * 0.08; for (const ox of [0, -W, W]) { if (x + ox < -90 || x + ox > W + 20) continue; c.save(); c.translate(x + ox, y + dy); c.rotate(rt); c.scale(sx, 1);
      c.shadowColor = '#00ff00'; c.shadowBlur = 20; c.shadowOffsetX = 6000; c.fillStyle = '#00ff00'; c.fillText(ch, -6000 / sx, 0); c.fillText(ch, -6000 / sx, 0); c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetX = 0; c.fillStyle = '#ff0000'; c.fillText(ch, 0, 0); c.restore(); } } x += cw; }
    c.restore();
  });
  SHEET = new THREE.CanvasTexture(cv); SHEET.wrapS = THREE.RepeatWrapping; SHEET.anisotropy = 8; SHEET.generateMipmaps = true; return SHEET;
}
const SC_VS = 'attribute vec2 uvw; varying vec2 vU; varying vec3 vWP; void main(){ vU = uvw; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
// u: along the ribbon in metres / height, v: 0..1 across; from..to: how much of it is written
const SC_FS = `uniform sampler2D tS; uniform float uRow, uOff, uA, uFrom, uTo, uLen, uHot; uniform vec3 uInkC, uGlowC; varying vec2 vU; varying vec3 vWP;
${GLSL_COMMON}
void main(){ if (vU.x < uFrom || vU.x > uTo) discard; vec4 s = texture2D(tS, vec2((vU.x + uOff) / 16., (${NR}. - 1. - uRow + clamp(vU.y, .02, .98)) / ${NR}.));
  float ink = smoothstep(.32, .6, s.r), halo = s.g; float tip = exp(-pow((uTo - vU.x) / .35, 2.)) * step(uTo, uLen - .001);
  vec3 gl = mix(uGlowC, vec3(1.25, .3, 1.), uHot * .6) * (.75 + uHot * 1.9 + tip * 2.); vec3 c = mix(gl, uInkC, ink * (1. - uHot * .12)); float a = max(ink * .97, min(1., halo * (.62 + .9 * uHot))); float ends = smoothstep(0., .5, vU.x - uFrom) * smoothstep(0., .25, uTo - vU.x);
  a *= uA * ends; if (a < .012) discard; gl_FragColor = vec4(tt_fog(c, vWP), a); }`;
// a ribbon of handwriting. n: how many pieces it is made of; h: how tall the line is (m). path(k, out, up): where the middle of the line is
// at k (0..1), and which way is up for the letters there
export class Script {
  constructor(scene, o = {}) {
    const n = this.n = o.n || 24; this.h = o.h || 0.5; this.scene = scene; const g = this.g = new THREE.BufferGeometry(), id = []; this.P = new Float32Array((n + 1) * 6); this.W = new Float32Array((n + 1) * 4);
    for (let i = 0; i < n; i++) id.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uvw', new THREE.BufferAttribute(this.W, 2).setUsage(THREE.DynamicDrawUsage)); g.setIndex(id);
    this.u = { tS: { value: scriptSheet() }, uRow: { value: o.row ?? 0 }, uOff: { value: o.off ?? Math.random() * 16 }, uA: { value: o.a ?? 1 }, uFrom: { value: 0 }, uTo: { value: 999 }, uLen: { value: 1 }, uHot: { value: o.hot || 0 }, uInkC: { value: new THREE.Color(o.ink || INKS.dark) }, uGlowC: { value: new THREE.Color(o.glow || INKS.glow) } };
    this.mat = new THREE.ShaderMaterial({ vertexShader: SC_VS, fragmentShader: SC_FS, uniforms: Object.assign({}, U, this.u), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    this.m = new THREE.Mesh(g, this.mat); this.m.frustumCulled = false; this.m.renderOrder = o.order ?? 5; scene.add(this.m); this._a = new V(); this._u = new V(); this.len = 1;
  }
  // lay it along a path; k: 0..1 how much of it is written so far
  lay(path, k = 1) {
    const n = this.n, P = this.P, W = this.W, a = this._a, u = this._u, h = this.h / 2; let L = 0, px, py, pz;
    for (let i = 0; i <= n; i++) { u.set(0, 1, 0); path(i / n, a, u); if (i) L += Math.hypot(a.x - px, a.y - py, a.z - pz); px = a.x; py = a.y; pz = a.z; const q = i * 6; P[q] = a.x - u.x * h; P[q + 1] = a.y - u.y * h; P[q + 2] = a.z - u.z * h; P[q + 3] = a.x + u.x * h; P[q + 4] = a.y + u.y * h; P[q + 5] = a.z + u.z * h; W[i * 4] = W[i * 4 + 2] = L / this.h; W[i * 4 + 1] = 0; W[i * 4 + 3] = 1; }
    this.len = L; this.u.uLen.value = L / this.h; this.u.uTo.value = k >= 1 ? 9999 : L / this.h * k; this.g.attributes.position.needsUpdate = true; this.g.attributes.uvw.needsUpdate = true;
  }
  // a ring: middle, radius, height above it; the letters face outwards (or inwards) and go round
  ring(x, y, z, r, o = {}) { const t = o.turn || 0, w = o.wave || 0, tx = o.tiltX || 0, tz = o.tiltZ || 0, s = o.inward ? -1 : 1; this.lay((k, p, u) => { const a = t + s * k * TAU, c = Math.cos(a), q = Math.sin(a); p.set(x + q * r, y + Math.sin(a * 3 + t * 2) * w + q * tx + c * tz, z + c * r); if (o.lean) u.set(q * o.lean, 1, c * o.lean).normalize(); }, o.k ?? 1); }
  // (a ring only closes without a seam if its words go round a whole number of times: how tall the letters must be for that)
  static fit(r, h, row = 0) { scriptSheet(); const w = 16 / REP[row], L = TAU * r; return L / (w * Math.max(1, Math.round(L / h / w))); }
  set(o) { for (const k in o) { const q = this.u['u' + k[0].toUpperCase() + k.slice(1)]; if (q.value && q.value.isColor) q.value.set(o[k]); else q.value = o[k]; } return this; }
  dispose() { this.m.removeFromParent(); this.g.dispose(); this.mat.dispose(); }
}

// ---------- drops ----------
// ink thrown into the air: dark drops that fall, with a few violet sparks among them
export function inkBurst(fx, x, y, z, n = 14, v = 4, o = {}) {
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = v * rand(0.25, 1), up = v * rand(0.25, 1) * (o.up ?? 1); fx.one('splash', x + Math.cos(a) * 0.12, y, z + Math.sin(a) * 0.12, Math.cos(a) * s, up, Math.sin(a) * s, { col: Math.random() < 0.3 ? [0.16, 0.07, 0.42] : [0.03, 0.015, 0.1], a: 1, life: rand(0.5, 1), scale: rand(0.8, 2.2) * (o.scale || 1) }); }
  if (!o.dull) for (let i = 0; i < n * 0.4; i++) { const a = Math.random() * TAU, s = v * rand(0.2, 0.9); fx.one('magic', x, y, z, Math.cos(a) * s, v * rand(0.2, 0.8), Math.sin(a) * s, { col: Math.random() < 0.5 ? [1.4, 0.5, 2.8] : [2.6, 0.6, 2], life: rand(0.35, 0.8), scale: 0.8 }); }
}
// and what becomes of it when it is let go: it turns to evening light and rises
export function inkToGold(fx, x, y, z, n = 14, r = 0.8) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * r; fx.one('gold', x + Math.cos(a) * d, y + Math.random() * 0.3, z + Math.sin(a) * d, (Math.random() - 0.5) * 0.5, rand(0.6, 2.4), (Math.random() - 0.5) * 0.5, { life: rand(1.1, 2.6), scale: rand(0.7, 1.5) }); } }

// ---------- what the ink does ----------
// written down: lines of his handwriting close round Sprig, who can hardly lift a foot until they fade, or until a dash
// shakes them off
export function writeDown(app, sec = 2.6, slow = 0.5) {
  const P = app.player, W0 = P.scrib; if (W0 && !W0.L.dead) { W0.T = W0.t + sec; return W0; }
  const R = [[0.72, 0.42, 0, 1.9, 0.16], [0.8, 0.86, 4, -1.5, -0.12]].map(([r, y, row, sp, tilt]) => { const h = Script.fit(r, 0.3, row); return { s: new Script(app.scene, { row, h, n: 44, glow: '#b06bff', order: 7 }), r, y, sp, tilt, a: Math.random() * TAU }; }), W = P.scrib = { t: 0, T: sec };
  W.L = app.combat.sfx.add({ life: Infinity, free: () => { W.L.dead = true; for (const q of R) q.s.dispose(); }, tick: (u, dt) => {
    W.t += dt; const left = W.T - W.t, p = P.pos, a = Math.min(1, W.t * 6, left * 3), close = 1 + Math.pow(1 - Math.min(1, W.t * 4), 2) * 1.6;
    if (P.mode === 'dash' || P.mode === 'ko' || P.ride || left <= 0) { W.L.dead = true; P.slowT = 0; if (P.mode === 'dash') { inkBurst(app.fx, p.x, p.y + 0.6, p.z, 16, 4.5); app.bus.emit('ink', { s: 'shake', p }); } return; }
    P.slowT = 0.1; P.slowV = slow; for (const q of R) { q.a += dt * q.sp; q.s.ring(p.x, p.y + q.y, p.z, q.r * close, { turn: q.a, tiltX: q.tilt, tiltZ: q.tilt * 0.6, wave: 0.02 }); q.s.set({ a, hot: Math.max(0, 1 - W.t * 3) }); }
  } });
  app.bus.emit('ink', { s: 'written', p: P.pos }); return W;
}
// a ring that runs out along the ground from (x, z): jump over it
export function runRing(app, x, z, o = {}) {
  const R = o.R || 10, sp = o.speed || 8.5, y = surface(app.era, x, z), F = app.combat.sfx.wavefront(x, y, z, R, o.color || INKS.glow, o.h || 0.6), P = app.player, L = app.combat.sfx.add({ life: Infinity, r: 0.4, tick: (u, dt) => {
    L.r += sp * dt; if (L.r >= R) { F.fade(); L.dead = true; return; } F.set(L.r); if (L.did) return; const d = Math.hypot(P.pos.x - x, P.pos.z - z), low = P.pos.y - surface(app.era, P.pos.x, P.pos.z) < (o.h || 0.6) + 0.02;
    if (Math.abs(d - L.r) < 0.42 && low) { L.did = true; const hit = P.hurt(o.dmg || 14, { x, y, z }, o.knock ?? 8); if (hit && o.onHit) o.onHit(); }
  } }); return L;
}
