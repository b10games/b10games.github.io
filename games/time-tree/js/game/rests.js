// The sleeping weapons: eleven resting places, each with a weapon nobody has held for a very long time. A twisted
// thread of light in the colour of its element rises over each of them, and it hums when Sprig comes close. Whoever
// takes hold of one is tested: a ring of light closes, creatures come in two waves, and in the second the weapon joins
// in itself (fire from the ground, lightning, rings of sound to jump over, gusts of wind...). Its blows hurt the
// creatures too. Win, and Sprig lifts it out in a little film of its own; lose, and Sprig wakes just outside, ready
// to try again. Where they stand: world/rest_spots.js. How they look: world/rest_props.js. (Two keep rules of their
// own: the hand of the clock and the shards of night, game/rest_gifts.js. Two more are bought or given: gift().)
import { THREE, clamp, lerp, smooth, TAU } from '../core/engine.js';
import { buildRest } from '../world/rest_props.js';
import { makeWeapon } from '../actors/weapons.js';
import { Enemy } from '../actors/enemies.js';
import { ARMS, ELEMENTS, FAMILIES, RARITY_COLOR, owns, giveArm } from './arms.js';
import { GIFTS } from './rest_gifts.js';
import { Cinema, titleCard } from './cinema.js';

const V = THREE.Vector3, $ = (id) => document.getElementById(id), rand = (a, b) => a + Math.random() * (b - a);

// call: what Sprig sees before knowing its name; waves: the creatures; own: what the weapon does in the second wave
//   strike: marked spots on the ground where something hits after `warn` seconds   pulse: a ring that runs outwards (jump!)
//   gust: wind that pushes everybody one way   sweep: a low blade of shadow going round like a clock's hand (jump!)
export const TRIALS = {
  cinderbriar: { call: 'the smouldering sword', title: 'Trial by Fire', waves: [[['gloomling', 4]], [['thornback', 1], ['gloomling', 3]]], own: { kind: 'strike', look: 'fire', every: 2.6, n: 2, r: 1.8, warn: 1.15, dmg: 14 }, tip: 'The ground glows before the fire comes up. <b>Move!</b>' },
  mossmother: { call: 'the living staff', title: 'Trial of Spores', waves: [[['gloomling', 3], ['murkwisp', 1]], [['thornback', 1], ['murkwisp', 2], ['gloomling', 1]]], own: { kind: 'pulse', look: 'spore', every: 4.8, speed: 5.5, dmg: 12 }, tip: 'Rings of spores run out from the staff. <b>Jump over them!</b>' },
  harvestmoon: { call: 'the pale scythe', title: 'Trial of the Moon', waves: [[['thornback', 2]], [['brute', 1], ['murkwisp', 2]]], own: { kind: 'strike', look: 'moon', every: 3.1, n: 1, r: 2.5, warn: 1.35, dmg: 17 }, tip: 'Moonlight gathers on the ground before it falls. <b>Stay out of it!</b>' },
  tidebreaker: { call: 'the blade in the sand', title: 'Trial of Tides', waves: [[['murkwisp', 3]], [['gloomling', 4], ['murkwisp', 2]]], own: { kind: 'pulse', look: 'tide', every: 4.4, speed: 6.5, dmg: 13 }, tip: 'The tide runs out from the blade in rings. <b>Jump over them!</b>' },
  galecaller: { call: 'the whistling staff', title: 'Trial of Winds', waves: [[['stormling', 3]], [['shardling', 1], ['stormling', 2]]], own: { kind: 'gust', look: 'wind', every: 5.0, warn: 1.1, hold: 1.7, push: 9.5 }, tip: 'The wind is turning. <b>Watch the leaves</b> to see which way it blows!' },
  skysplitter: { call: 'the floating sword', title: 'Trial of Thunder', waves: [[['stormling', 3]], [['shardling', 2], ['stormling', 2]]], own: { kind: 'strike', look: 'bolt', every: 1.8, n: 2, r: 1.5, warn: 0.95, dmg: 15 }, tip: 'Sparks gather where the lightning will strike. <b>Keep moving!</b>' },
  firstray: { call: 'the spear of light', title: 'Trial of Dawn', waves: [[['harrier', 2]], [['shardling', 2], ['harrier', 1]]], own: { kind: 'strike', look: 'ray', every: 2.5, n: 3, r: 1.5, warn: 1.2, dmg: 14 }, tip: 'Circles of light on the ground: <b>the morning falls there.</b>' },
  oldtoll: { call: 'the silent bell', title: 'Trial of the Bell', waves: [[['harrier', 2]], [['harrier', 3]]], own: { kind: 'pulse', look: 'toll', every: 4.2, speed: 8, dmg: 13 }, tip: 'Every toll runs out in a ring. <b>Jump over it!</b>' },
  neonfangs: { call: 'the flickering knives', title: 'Trial of Sparks', waves: [[['drone', 3]], [['hound', 1], ['drone', 3]]], own: { kind: 'strike', look: 'neon', every: 1.5, n: 3, r: 1.05, warn: 0.85, dmg: 10 }, tip: 'The old wires are awake. <b>Do not stand where it buzzes!</b>' },
  frostline: { call: 'the frozen blade', title: 'Trial of Frost', waves: [[['hound', 2]], [['sentinel', 1], ['drone', 2]]], own: { kind: 'strike', look: 'ice', every: 2.4, n: 3, r: 1.5, warn: 1.2, dmg: 13 }, tip: 'Frost spreads before the ice comes up. <b>Step off it!</b>' },
  bassline: { call: 'the humming gloves', title: 'Trial of the Beat', waves: [[['hound', 2], ['drone', 1]], [['sentinel', 1], ['drone', 3]]], own: { kind: 'pulse', look: 'beat', every: 2.4, speed: 9, dmg: 10 }, tip: 'A ring on every fourth beat. <b>Jump in time!</b>' }
};
const LOOK = { fire: '#ff8a3c', spore: '#a8ff6a', moon: '#ffeab8', tide: '#6fd8ff', wind: '#d6fff4', bolt: '#ffe14a', ray: '#ffd870', toll: '#ffcf6a', neon: '#5ae8ff', ice: '#a8ecff', beat: '#ff8ad8', night: '#9a5cff' };

// the thread of light over a sleeping weapon: two strands turning round each other
let HELIX = null;
function helix() {
  if (HELIX) return HELIX; const parts = [];
  for (const o of [0, Math.PI]) { const p = []; for (let i = 0; i <= 130; i++) { const u = i / 130, a = o + u * 15 * TAU, r = 0.4 + u * 0.5; p.push(new V(Math.cos(a) * r, u * 120, Math.sin(a) * r)); } parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 260, 0.085, 4, false)); }
  const g = new THREE.BufferGeometry(), n = parts[0].attributes.position.count, P = new Float32Array(n * 6), W = new Float32Array(n * 2), I = [];
  parts.forEach((t, k) => { P.set(t.attributes.position.array, k * n * 3); for (let i = 0; i < n; i++) W[k * n + i] = t.attributes.position.getY(i) / 120; for (const q of t.index.array) I.push(q + k * n); });
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('up', new THREE.BufferAttribute(W, 1)); g.setIndex(I); return (HELIX = g);
}
const add = (vs, fs, uniforms) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
const threadMat = (c) => add('attribute float up; varying float u; void main(){ u = up; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  'uniform vec3 col; uniform float t, k; varying float u; void main(){ float a = pow(max(0., 1. - u), 1.7) * smoothstep(0., .012, u) * (.62 + .38 * sin(u * 90. - t * 4.)); gl_FragColor = vec4(col * a * k, 1.); }',
  { col: { value: new THREE.Color(c).multiplyScalar(1.7) }, t: { value: 0 }, k: { value: 1 } });
// the ring of a trial: a low curtain of light that follows the ground
const WALL_VS = 'attribute float ang; varying vec2 vU; varying float vA; void main(){ vU = uv; vA = ang; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const WALL_FS = `uniform vec3 col; uniform float a, t, hit, ha; varying vec2 vU; varying float vA; void main(){ float v = vU.y; float s = sin(vA * 40. + t * 1.3) * .5 + .5, q = sin(vA * 23. - t * .8 + v * 6.) * .5 + .5;
  float k = pow(1. - v, 2.4) * .62 * (.45 + .8 * pow(s * q, 1.4)) + exp(-pow(v / .028, 2.)) * 1.5; float r = fract(v * 3. - t * .22 + sin(vA * 9.) * .07); k += exp(-pow((r - .5) / .05, 2.)) * .24 * (1. - v);
  float d = abs(mod(vA - ha + 3.14159, 6.28318) - 3.14159); k += hit * exp(-d * d * 12.) * (1. - v) * 1.7; gl_FragColor = vec4(col * k * a, 1.); }`;

// hands and weapon while Sprig holds something new up in the air, and the card that names it
const holdPose = () => ({ h0: new V(), h1: new V(), twist: 0, lean: 0, bob: 0, snap: false, trail: 0, wq: new THREE.Quaternion(), wq2: new THREE.Quaternion(), tan: new V(0, 0, 1), tan2: new V(0, 0, 1) });
function armCard(id) { const D = ARMS[id], E = ELEMENTS[D.element], cap = (t) => t[0].toUpperCase() + t.slice(1), kind = (D.element === 'none' ? '' : E.name + ' ') + ((FAMILIES[D.family] && FAMILIES[D.family].name) || D.family); titleCard(cap(D.rarity) + '  ·  ' + cap(kind.toLowerCase()), D.name, D.desc || '', 3600, 'arm'); $('titlecard').style.setProperty('--tc', E.color); }

export class Rests {
  constructor(app) {
    this.app = app; this.byEra = {}; this.t = 0; this.trial = null; this.busy = false;
    app.bus.on('era', ({ id }) => { this.cancel(); this.build(id); });
  }
  get S() { return this.app.prog; }
  list() { return this.byEra[this.app.era.id] || []; }

  // ---------- setting them up ----------
  build(id) {
    if (!this.byEra[id]) { const E = this.app.eras[id]; if (!E || !E.rests) return; if (E.keep) E.rests.secondhand = E.keep.handAt; this.byEra[id] = Object.keys(E.rests).filter(w => TRIALS[w] || GIFTS[w]).map(w => this.make(E, w, E.rests[w])); }
    this.sync(id);
  }
  make(E, w, s) {
    const D = ARMS[w], Own = GIFTS[w], R = Own ? Own.scene(E) : buildRest(D.rest.prop), solid = [], g = R.group, c = Math.cos(s.face), n = Math.sin(s.face), H = R.hold;
    g.position.set(s.x, s.y, s.z); g.rotation.y = s.face; E.scene.add(g);
    // from the scene's own space to the world's
    const world = (x, y, z) => new V(s.x + x * c + z * n, s.y + y, s.z - x * n + z * c);
    for (const q of R.cols) { const p = world(q.x, 0, q.z), o = { rest: w }; if (q.noStand) o.noStand = true; solid.push(q.r ? E.cols.cyl(p.x, p.z, q.r, s.y + q.y0, s.y + q.y1, o) : E.cols.box(p.x, p.z, q.hw, q.hd, q.rot - s.face, s.y + q.y0, s.y + q.y1, o)); }
    // the weapon where it sleeps (it can float, sway from its hook or jump to the beat)
    const col = ELEMENTS[D.element].color, m = Own && Own.token ? Own.token() : makeWeapon(w), hold = new THREE.Group(), pair = m.userData.pair && H.pair ? new THREE.Group() : null;
    hold.position.set(...H.p); m.rotation.set(...H.r); hold.add(m); g.add(hold); if (pair) { pair.position.set(...H.pair.p); m.userData.pair.rotation.set(...H.pair.r); pair.add(m.userData.pair); g.add(pair); }
    const mat = threadMat(col), beam = new THREE.Mesh(helix(), mat); beam.position.set(0, Math.min(R.top, H.p[1] + 0.6), 0); beam.frustumCulled = false; beam.renderOrder = 4; g.add(beam);
    const at = new V(s.x, s.y, s.z), K = { w, D, R, s, g, m, solid, era: E.id, flag: 'rest_' + w + (w === 'hush' ? '_' + E.id : ''), hold, pair, H, beam, mat, col, at, world, taken: false, hum: 1, mid: world(H.p[0], H.p[1], H.p[2]) };
    K.ctx = { fx: this.app.fx, sfx: this.app.combat && this.app.combat.sfx, at, near: 0, trial: false, taken: false, world, zap: () => { if (this.app.state === 'play') this.app.bus.emit('zap', { at }); }, beat: () => { if (this.app.state === 'play') this.app.bus.emit('restBeat', { at }); } };
    if (Own) K.gift = new Own(this, K);
    return K;
  }
  sync(id) { for (const K of this.byEra[id] || []) { K.taken = K.gift ? K.gift.taken : owns(this.S, K.w); K.hold.visible = !K.taken; if (K.pair) K.pair.visible = !K.taken; K.beam.visible = !K.taken; K.ctx.taken = K.taken; if (K.gift) K.gift.sync(); } }

  // ---------- every frame ----------
  update(dt, wdt = dt) {
    this.t += dt; const app = this.app, p = app.player.pos, cam = app.camera.position, F = this.S.flags;
    for (const K of this.list()) {
      const s = K.s, d = Math.hypot(p.x - s.x, p.z - s.z), dc = Math.hypot(cam.x - s.x, cam.z - s.z); K.d = d;
      const vis = dc < 460; if (K.g.visible !== vis) K.g.visible = vis; if (!vis) continue;
      if (K.beam.visible) { const w = 1 + Math.max(0, dc - 30) / 38; K.beam.scale.set(w, 1, w); K.beam.rotation.y = -this.t * 0.7; K.mat.uniforms.t.value = this.t; K.mat.uniforms.k.value = (0.12 + 0.88 * smooth(7, 42, dc)) * (this.trial ? 0 : 1); }
      if (dc > 140) continue;
      K.ctx.near = d < 70 ? 1 : 0; K.ctx.trial = !!this.trial && this.trial.K === K && !this.trial.done; K.R.tick(dt, this.t, K.ctx);
      if (K.taken) { if (K.gift) K.gift.update(dt, d); continue; }
      this.sleep(K, dt, d); if (K.gift) K.gift.update(dt, d);
      if (app.state !== 'play' || this.trial || (K.gift && K.gift.quiet)) continue;
      if (d < 58 && !F[K.flag]) { F[K.flag] = 1; app.hud.toast('Something hums close by. <b>A weapon sleeps here.</b> (It is on your map now.)', K.col); }
      K.hum -= dt; if (K.hum <= 0) { K.hum = 4.4 + Math.random() * 1.8; if (d < 46) app.bus.emit('armHum', { at: K.mid, id: K.w }); }
    }
    if (this.trial) this.run(dt, wdt);
  }
  // how the weapon rests
  sleep(K, dt, d) {
    const H = K.H, t = this.t, set = (g, p, o) => { g.position.set(p[0], p[1] + (H.float ? Math.sin(t * 1.25 + o) * H.float : 0) + (H.beat ? Math.pow(1 - t % 0.6 / 0.6, 3) * H.beat : 0), p[2]); if (H.turn) g.rotation.y = t * H.turn; if (H.sway) { g.rotation.z = Math.sin(t * 1.05) * H.sway; g.rotation.x = Math.sin(t * 0.8 + 1) * H.sway * 0.5; } };
    set(K.hold, H.p, 0); if (K.pair) set(K.pair, H.pair.p, 1.4);
    // (it trembles when somebody stands right in front of it)
    if (d < 3.6 && !H.sway) { const k = (1 - d / 3.6) * 0.012; K.hold.position.x += Math.sin(t * 61) * k; K.hold.position.z += Math.cos(t * 53) * k; }
    if (K.m.userData.tick) K.m.userData.tick(dt, t, d < 14);
  }

  // ---------- taking hold of one ----------
  near(P) { if (this.trial || this.busy || P.ride) return null; for (const K of this.list()) if ((K.gift ? K.gift.near(P) : !K.taken && K.d < 3.1) && Math.abs(P.pos.y - K.s.y) < 2.2) return K; return null; }
  promptFor(K) { return K.gift ? K.gift.prompt() : 'Take hold of <b>' + TRIALS[K.w].call + '</b>'; }
  use(K) { if (!(K.gift && K.gift.use())) this.start(K); }
  get on() { return !!this.trial && !this.trial.done; }
  start(K) {
    const app = this.app, P = app.player, s = K.s, T = K.gift ? K.gift.trial : TRIALS[K.w];
    P.yaw = Math.atan2(s.x - P.pos.x, s.z - P.pos.z);
    // the curtain, laid along the ground
    const N = 96, R = s.R, h = 3.4, p = [], uv = [], an = [], I = [], E = app.era;
    for (let i = 0; i <= N; i++) { const a = i / N * TAU, x = Math.cos(a) * R, z = Math.sin(a) * R; let y = E.groundAt(s.x + x, s.z + z); const w = E.waterAt(s.x + x, s.z + z); if (w > y) y = w; if (y < s.y - 4) y = s.y - 1; y -= s.y; p.push(x, y, z, x, y + h, z); uv.push(0, 0, 0, 1); an.push(a, a); if (i < N) { const q = i * 2; I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('ang', new THREE.Float32BufferAttribute(an, 1)); g.setIndex(I);
    const mat = add(WALL_VS, WALL_FS, { col: { value: new THREE.Color(K.col).multiplyScalar(1.5) }, a: { value: 0 }, t: { value: 0 }, hit: { value: 0 }, ha: { value: 0 } }), wall = new THREE.Mesh(g, mat); wall.position.set(s.x, s.y, s.z); wall.frustumCulled = false; wall.renderOrder = 5; app.scene.add(wall);
    this.trial = { K, T, t: 0, i: -1, next: 1.7, foes: [], coming: [], total: 1, R, wall, U: mat.uniforms, a: 0, hz: 0, marks: [], rings: [], gust: null, sweep: null, done: null };
    app.combat.sfx.ring(s.x, s.y + 0.1, s.z, { r: R, color: K.col, life: 0.9, k: 2.2, width: 1.1 }); app.fx.burst('magic', s.x, s.y + 1.2, s.z, 26, 6, { up: 1.4 }); app.cam.shake(0.45);
    app.bus.emit('trialStart', { id: K.w, at: K.mid }); app.hud.prompt(null); app.banner(T.title, ARMS[K.w].rarity[0].toUpperCase() + ARMS[K.w].rarity.slice(1) + ' weapon', 2300);
    if (T.first) app.hud.toast(T.first, K.col); else if (!this.S.flags.trialTip) { this.S.flags.trialTip = 1; app.hud.toast('It will not let go: <b>it wants to know who is holding it.</b> Beat every creature inside the ring.', K.col); }
  }

  // ---------- the trial ----------
  run(dt, wdt) {
    const T = this.trial, K = T.K, s = K.s, app = this.app, P = app.player, C = app.combat; T.t += dt;
    T.a = T.done ? Math.max(0, T.a - dt * 1.3) : Math.min(1, T.a + dt * 1.8); T.U.a.value = T.a; T.U.t.value = T.t; T.U.hit.value = Math.max(0, T.U.hit.value - dt * 3); if (T.T.own.look === 'night') C.vig('hush', 0.5 * T.a);
    if (T.done) { T.end += dt; if (T.done === 'won' && !T.filmed && T.end > 1.25 && P.ground && !C.act && app.state === 'play' && P.mode !== 'ko') { T.filmed = true; this.tidy(); this.film(K); } else if (T.done !== 'won' && T.a <= 0) this.tidy(); return; }
    if (P.mode === 'ko') { this.lose(); return; }
    // nobody leaves the ring
    const keep = (o, r, vel, me) => { const dx = o.x - s.x, dz = o.z - s.z, d = Math.hypot(dx, dz), m = T.R - r; if (d <= m) return; const nx = dx / d, nz = dz / d; o.x = s.x + nx * m; o.z = s.z + nz * m; const v = vel.x * nx + vel.z * nz; if (v > 0) { vel.x -= v * nx * (me ? 1 : 1.5); vel.z -= v * nz * (me ? 1 : 1.5); } if (me || v > 5) { T.U.hit.value = Math.max(T.U.hit.value, me ? 0.55 : 1); T.U.ha.value = Math.atan2(nz, nx); } };
    keep(P.pos, 0.6, P.vel, true); for (const e of T.foes) if (e.alive && e.state !== 'dying') keep(e.pos, e.r + 0.2, e.vel, false);
    // the waves
    if (T.next > 0) { T.next -= wdt; if (T.next <= 0) this.wave(); }
    for (const q of T.coming) { q.t -= wdt; if (q.t <= 0) this.arrive(q); } T.coming = T.coming.filter(q => q.t > 0);
    for (const e of T.foes) if (e.grow < 1 && e.alive) { e.grow = Math.min(1, e.grow + wdt * 3.2); const k = e.grow; e.root.scale.setScalar(k * (1 + Math.sin(k * Math.PI) * 0.25)); }
    const alive = T.foes.filter(e => e.alive && e.state !== 'dying'), left = alive.length + T.coming.length;
    if (T.i >= 0 && T.next <= 0 && !left) { if (T.i >= T.T.waves.length - 1) { this.win(); return; } T.next = 1.7; }
    if (T.i > 0 && T.next <= 0) this.own(wdt);
    this.marks(wdt); this.pulses(wdt);
    // the bar at the top
    let hp = 0; for (const e of alive) hp += Math.max(0, e.hp); for (const q of T.coming) hp += q.hp;
    app.hud.boss({ name: T.T.title.toUpperCase(), title: T.i < 0 || T.next > 0 ? 'Get ready' : 'Wave ' + (T.i + 1) + ' of ' + T.T.waves.length + '  ·  ' + left + ' left', hp: T.i < 0 || T.next > 0 ? T.total : hp, maxHp: T.total, color: K.col });
  }
  wave() {
    const T = this.trial, s = T.K.s, app = this.app, P = app.player, E = app.era; T.i++; const L = []; for (const [k, n] of T.T.waves[T.i]) for (let i = 0; i < n; i++) L.push(k);
    const a0 = Math.atan2(P.pos.z - s.z, P.pos.x - s.x) + Math.PI, near = []; T.total = 0;
    L.forEach((kind, i) => {
      let x = 0, z = 0; for (let k = 0; k < 12; k++) { const a = a0 + (i - (L.length - 1) / 2) * Math.min(0.85, 4.6 / L.length) + (k ? rand(-0.5, 0.5) : 0), r = T.R * (k ? rand(0.5, 0.85) : 0.74); x = s.x + Math.cos(a) * r; z = s.z + Math.sin(a) * r; const y = E.groundAt(x, z); if (E.waterAt(x, z) > y + 0.5) continue; if (E.cols.near(x, z, near).some(c => c.y1 > y + 0.4 && c.y0 < y + 2 && E.cols.push(c, x, z, 1.1, y + 0.3, y + 1.6))) continue; break; }
      const y = E.groundAt(x, z), hp = this.hpOf(kind); T.total += hp; T.coming.push({ kind, x, y, z, hp, t: 0.55 + i * 0.2 });
      app.combat.sfx.ring(x, y + 0.08, z, { r: 1.5, color: '#a24bff', life: 0.6 + i * 0.2, k: 1.4, width: 0.3 }); app.fx.ring('gloom', x, y + 0.2, z, 0.9, 8, 0.8, { vy: 1.6 });
    });
    app.bus.emit('trialWave', { i: T.i }); if (T.i > 0) { T.hz = 1.8; app.hud.toast(T.T.tip, T.K.col); app.cam.shake(0.3); }
  }
  hpOf(kind) { const e = this._hp || (this._hp = {}); return e[kind] || 60; }
  arrive(q) {
    const app = this.app, T = this.trial, e = new Enemy(app, q.kind, q.x, q.z, null); (this._hp || (this._hp = {}))[q.kind] = e.maxHp; T.total += e.maxHp - q.hp;
    e.K = Object.assign({}, e.K, { sight: 90 }); e.aggro = true; e.state = 'chase'; e.st = 0; e.cool = 1.3 + Math.random() * 1.3; e.grow = 0.05; e.root.scale.setScalar(0.05); e.trial = true; e.home.set(T.K.s.x, 0, T.K.s.z); app.combat.enemies.push(e); T.foes.push(e);
    app.fx.burst('gloom', q.x, q.y + 0.6, q.z, 14, 3, { up: 1 }); app.bus.emit('trialFoe', { at: e.pos });
  }

  // ---------- what the weapon itself does (from the second wave on) ----------
  own(dt) {
    const T = this.trial, O = T.T.own, s = T.K.s, app = this.app, P = app.player, C = app.combat, E = app.era;
    if (T.gust) { this.blow(dt); return; } if (T.sweep) { this.goRound(dt); return; }
    T.hz -= dt; if (T.hz > 0) return; T.hz = O.every;
    if (O.kind === 'strike') for (let i = 0; i < O.n; i++) {
      // the first where Sprig is going, the others anywhere in the ring
      let x = P.pos.x + P.vel.x * 0.35, z = P.pos.z + P.vel.z * 0.35; if (i) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * (T.R - O.r); x = s.x + Math.cos(a) * r; z = s.z + Math.sin(a) * r; } const d = Math.hypot(x - s.x, z - s.z), m = T.R - O.r * 0.6; if (d > m) { x = s.x + (x - s.x) / d * m; z = s.z + (z - s.z) / d * m; }
      const y = E.groundAt(x, z), D = C.sfx.circle('warn', O.r, LOOK[O.look], { k: 1.7 }); D.at(x, y, z); T.marks.push({ x, y, z, D, t: -i * 0.13, O }); app.bus.emit('trialWarn', { at: new V(x, y, z), look: O.look });
    }
    else if (O.kind === 'pulse') { T.rings.push({ D: C.sfx.wavefront(s.x, s.y, s.z, T.R, LOOK[O.look]), r: 0.6, O, hit: false, foes: new Set() }); app.bus.emit('trialPulse', { look: O.look, at: T.K.mid }); if (O.look !== 'beat') app.cam.shake(0.12); }
    else if (O.kind === 'sweep') {
      // (it starts on the far side from Sprig; in the last wave there are two of them)
      const n = T.i >= T.T.waves.length - 1 && T.i > 1 ? 2 : 1, a = Math.atan2(P.pos.x - s.x, P.pos.z - s.z) + (n > 1 ? TAU / 4 : TAU / 2), dir = (T.turn = -(T.turn || -1)); T.sweep = { D: C.sfx.sweep(s.x, s.y, s.z, T.R, LOOK[O.look], n), n, a, dir, t: 0, gone: 0, me: [], foes: new Map() }; app.bus.emit('trialSweep', { at: T.K.mid });
    }
    else { const a = Math.random() * TAU; T.gust = { x: Math.cos(a), z: Math.sin(a), t: 0 }; app.bus.emit('trialGust', { at: T.K.mid }); }
  }
  // marked spots: fill up, then hit whoever stands there
  marks(dt) {
    const T = this.trial, app = this.app, P = app.player, C = app.combat;
    for (const M of T.marks) {
      M.t += dt; const O = M.O, u = clamp(M.t / O.warn, 0, 1); M.D.D.uni.w.value = u;
      if (u > 0.45 && Math.random() < dt * 14) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * O.r; app.fx.one({ fire: 'ember', bolt: 'spark', neon: 'spark', ice: 'star', moon: 'gold', ray: 'gold' }[O.look], M.x + Math.cos(a) * r, M.y + 0.1, M.z + Math.sin(a) * r, 0, 1.6, 0, { scale: 0.7 }); }
      if (u < 1) continue; M.gone = true; M.D.fade(); this.strike(M);
      if (P.mode !== 'ko' && Math.hypot(P.pos.x - M.x, P.pos.z - M.z) < O.r + 0.25 && P.pos.y - M.y < 2.6) P.hurt(O.dmg, new V(M.x, P.pos.y, M.z), 8);
      for (const e of T.foes) if (e.alive && e.state !== 'dying' && Math.hypot(e.pos.x - M.x, e.pos.z - M.z) < O.r + e.r * 0.6) this.sting(e, O.dmg * 1.6, M.x, M.z);
    }
    T.marks = T.marks.filter(M => !M.gone);
  }
  sting(e, dmg, x, z) { const dx = e.pos.x - x, dz = e.pos.z - z, l = Math.hypot(dx, dz) || 1; e.hit(Math.round(dmg), new V(dx / l, 0, dz / l), { knock: 4, stagger: 12, element: this.trial.K.D.element, soft: true }); }
  strike(M) {
    const O = M.O, app = this.app, fx = app.fx, S = app.combat.sfx, c = LOOK[O.look], { x, y, z } = M, at = new V(x, y, z);
    S.ring(x, y + 0.1, z, { r: O.r * 1.3, color: c, life: 0.4, k: 2, width: 0.5 });
    if (O.look === 'fire') { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = i % 2 ? O.r * 0.75 : O.r * 0.35; S.flame(x + Math.cos(a) * r, y, z + Math.sin(a) * r, { s: rand(1.1, 1.9), life: rand(0.45, 0.8), wait: Math.random() * 0.08 }); } fx.burst('ember', x, y + 0.4, z, 22, 5, { up: 1.6 }); }
    else if (O.look === 'bolt') { S.bolt(new V(x + rand(-2, 2), y + 16, z + rand(-2, 2)), at, { color: c, width: 0.16, life: 0.28, forks: 4 }); S.flash(x, y + 0.5, z, c, 2.4); fx.burst('spark', x, y + 0.3, z, 18, 6, { up: 1 }); }
    else if (O.look === 'neon') { S.bolt(new V(x, y + 3.2, z), at, { color: Math.random() < 0.5 ? c : '#ff5ad0', width: 0.07, life: 0.2, forks: 3 }); fx.burst('spark', x, y + 0.3, z, 10, 4, { up: 1, col: [1, 2.4, 3] }); }
    else if (O.look === 'ice') { S.iceField([0, 1, 2, 3, 4, 5].map(i => { const a = i * 1.1 + 0.4, r = i ? O.r * rand(0.35, 0.8) : 0; return [x + Math.cos(a) * r, z + Math.sin(a) * r, i ? rand(0.9, 1.4) : 2.1, i * 0.02]; }), 1.1); fx.burst('star', x, y + 0.6, z, 12, 3.5, { up: 1, col: [1.4, 2.4, 3] }); }
    else { const b = S.beam(11, O.r * 0.62, c); b.m.position.set(x, y + 11, z); b.m.lookAt(x, y, z); b.life = 0.45; b.tick = (u) => { b.set(Math.pow(1 - u, 1.3)); b.mat.uniforms.t.value += 0.016; b.m.scale.set(1 - u * 0.6, 1 - u * 0.6, 1); }; S.flash(x, y + 0.4, z, c, 2.2); fx.burst('gold', x, y + 0.4, z, 18, 4, { up: 1.4 }); }
    app.cam.shake(0.14); app.bus.emit('trialHit', { at, look: O.look });
  }
  // rings that run out along the ground
  pulses(dt) {
    const T = this.trial, app = this.app, P = app.player, s = T.K.s, d = Math.hypot(P.pos.x - s.x, P.pos.z - s.z), air = P.pos.y - app.era.groundAt(P.pos.x, P.pos.z);
    for (const W of T.rings) {
      W.r += W.O.speed * dt; W.D.set(W.r); if (W.r >= T.R * 0.96) { W.gone = true; W.D.fade(); }
      if (!W.hit && Math.abs(d - W.r) < 0.55) { W.hit = true; if (air < 0.55 && P.mode !== 'ko') P.hurt(W.O.dmg, new V(s.x, P.pos.y, s.z), 7); }
      for (const e of T.foes) if (e.alive && !e.fly && !W.foes.has(e) && Math.abs(Math.hypot(e.pos.x - s.x, e.pos.z - s.z) - W.r) < 0.6) { W.foes.add(e); this.sting(e, W.O.dmg * 0.8, s.x, s.z); }
    }
    T.rings = T.rings.filter(W => !W.gone);
  }
  // a blade of shadow: it rises, and goes round. It hits whoever it passes with their feet on the ground
  goRound(dt) {
    const T = this.trial, W = T.sweep, O = T.T.own, app = this.app, P = app.player, s = T.K.s; W.t += dt; const u = W.t - O.warn, all = O.turns * TAU;
    if (u < 0) { W.D.set(W.a, smooth(0, O.warn, W.t), W.dir); return; }
    const da = O.speed * dt * smooth(-0.1, 0.5, u) * (T.i > 1 ? 1.12 : 1); W.a += W.dir * da; W.gone += da; W.D.set(W.a, 1 - smooth(all - 0.35, all, W.gone), W.dir); app.cam.shake(0.02);
    // how far ahead of each blade somebody is; when that changes sign, it has gone by
    const ahead = (x, z, i) => { const d = (Math.atan2(x - s.x, z - s.z) - W.a - i * TAU / W.n) * W.dir; return Math.atan2(Math.sin(d), Math.cos(d)); };
    const by = (was, now) => was !== undefined && was * now <= 0 && Math.abs(was) < 1 && Math.abs(now) < 1;
    for (let i = 0; i < W.n; i++) {
      const a = W.a + i * TAU / W.n, px = Math.cos(a) * W.dir, pz = -Math.sin(a) * W.dir, now = ahead(P.pos.x, P.pos.z, i), was = W.me[i]; W.me[i] = now;     // (px, pz: the way it is going)
      if (by(was, now)) {
        const air = P.pos.y - app.era.groundAt(P.pos.x, P.pos.z), r = Math.hypot(P.pos.x - s.x, P.pos.z - s.z); app.bus.emit('sweepPass', { at: P.pos });
        if (air < 0.55 && r > 0.8 && r < T.R && P.mode !== 'ko') P.hurt(O.dmg, new V(P.pos.x - px, P.pos.y, P.pos.z - pz), 7);
      }
      for (const e of T.foes) if (e.alive && !e.fly && e.state !== 'dying') { let L = W.foes.get(e); if (!L) W.foes.set(e, L = []); const n1 = ahead(e.pos.x, e.pos.z, i), n0 = L[i]; L[i] = n1; if (by(n0, n1)) this.sting(e, O.dmg * 1.1, e.pos.x - px, e.pos.z - pz); }
    }
    if (W.gone >= all) { W.D.fade(); T.sweep = null; T.hz = O.rest; }
  }
  // wind: leaves show the way first, then it blows
  blow(dt) {
    const T = this.trial, G = T.gust, O = T.T.own, app = this.app, P = app.player, s = T.K.s; G.t += dt; const on = G.t > O.warn, k = on ? Math.sin(clamp((G.t - O.warn) / O.hold, 0, 1) * Math.PI) : 0;
    for (let i = 0; i < (on ? 3 : 1); i++) if (Math.random() < dt * 40) { const u = rand(-1, 1) * T.R, v = rand(-1, 0.2) * T.R; app.fx.one(Math.random() < 0.5 ? 'leaf' : 'mote', s.x + G.x * v - G.z * u, s.y + rand(0.3, 2.6), s.z + G.z * v + G.x * u, G.x * (on ? 13 : 4.5), 0.2, G.z * (on ? 13 : 4.5), { life: on ? 1.1 : 1.6, col: [0.75, 0.98, 0.85] }); }
    if (k > 0) { if (P.mode !== 'ko') { P.pos.x += G.x * O.push * k * dt; P.pos.z += G.z * O.push * k * dt; P.pushOut && P.pushOut(); } for (const e of T.foes) if (e.alive) { e.vel.x += G.x * O.push * k * dt * 5; e.vel.z += G.z * O.push * k * dt * 5; } }
    if (G.t > O.warn + O.hold) { T.gust = null; T.hz = O.every - O.warn - O.hold; }
  }

  // ---------- how it ends ----------
  finish(how) { const T = this.trial; T.done = how; T.end = 0; for (const M of T.marks) M.D.fade(); for (const W of T.rings) W.D.fade(); if (T.sweep) T.sweep.D.fade(); T.marks = []; T.rings = []; T.gust = T.sweep = null; this.app.hud.boss(null); }
  win() {
    const app = this.app, s = this.trial.K.s; this.finish('won'); app.bus.emit('trialWin', { id: this.trial.K.w }); app.cam.shake(0.25);
    app.combat.sfx.ring(s.x, s.y + 0.1, s.z, { r: this.trial.R, color: this.trial.K.col, life: 1.1, k: 2.2, width: 1.4 }); app.fx.burst('heal', app.player.pos.x, app.player.pos.y + 0.8, app.player.pos.z, 24, 2, { up: 1.2 }); const P = app.player; P.hp = Math.min(P.maxHp, P.hp + P.maxHp * 0.35);
  }
  lose() {
    const T = this.trial, K = T.K, app = this.app, p = K.world(K.R.stand[0], 0, Math.min(T.R - 2, K.R.stand[1] + 4.5)); this.finish('lost'); app.bus.emit('trialLose', { id: K.w });
    for (const e of T.foes) if (e.alive) { app.fx.burst('gloom', e.pos.x, e.pos.y + 0.6, e.pos.z, 10, 2.4, { up: 1 }); e.remove(); } T.coming = [];
    // (Sprig wakes up right here: main.js)
    app.koSpot = { x: p.x, z: p.z, a: Math.atan2(K.s.x - p.x, K.s.z - p.z), text: 'The weapon let go. <b>Catch your breath and try again.</b>' };
  }
  // take the ring away
  tidy() { const T = this.trial; if (!T) return; T.wall.removeFromParent(); T.wall.geometry.dispose(); T.wall.material.dispose(); if (T.T.own.look === 'night') this.app.combat.vig('hush', 0); this.trial = null; this.app.hud.boss(null); }
  cancel() { const T = this.trial; if (T) { if (!T.done) this.finish('off'); for (const e of T.foes) if (e.alive) e.remove(); this.tidy(); } this.busy = false; this.app.koSpot = null; }

  // ---------- Sprig lifts it out ----------
  film(K) {
    const app = this.app, S = this.S, P = app.player, D = K.D, R = K.R, st = R.stand, w = K.world, FT = K.gift ? 3.1 : 2.05, E = ELEMENTS[D.element], away = K.w === 'hush';
    this.busy = true; const p = w(st[0], 0, st[1]), toIt = Math.atan2(K.mid.x - p.x, K.mid.z - p.z), out = K.s.face, was = S.weapon; P.place(p.x, p.z, toIt); P.rig.root.rotation.set(0, toIt, 0);
    const y = P.pos.y - K.s.y, head = y + 1.05, c = new THREE.Color(E.color), pop = [c.r * 2.4, c.g * 2.4, c.b * 2.4], seen = K.mid.clone(), pull = { h0: new V(), h1: new V(), lean: 0, twist: 0, bob: 0 };
    const hold = holdPose(); let took = false;
    const take = () => {
      if (took) return; took = true; K.hold.visible = false; if (K.pair) K.pair.visible = false; giveArm(S, K.w); K.taken = K.ctx.taken = true; K.beam.visible = false; if (K.gift && K.gift.pulled) K.gift.pulled(); for (const c of K.w === 'secondhand' ? K.solid : []) c.off = true;
      P.setWeapon(K.w, true); P.wield.put('hand'); P.wield.flourish(0.7); app.bus.emit('armLift', { id: K.w }); app.bus.emit('armGet', { id: K.w });
      app.combat.sfx.ring(p.x, P.pos.y + 0.1, p.z, { r: 7, color: E.color, life: 0.8, k: 2.4, width: 0.9 }); app.fx.burst('magic', K.mid.x, K.mid.y, K.mid.z, 40, 6, { up: 1.2, col: pop }); app.fx.burst('star', K.mid.x, K.mid.y, K.mid.z, 14, 4, { up: 1, col: pop }); app.combat.sfx.flash(K.mid.x, K.mid.y, K.mid.z, E.color, 5, 0.3);
    };
    new Cinema(app, {
      skipAfter: 0.8, mood: 'film',
      shots: [
        { dur: FT, from: [w(st[0] + 2.7, y + 1.5, st[1] + 2.9), w(st[0] * 0.5, y + 1.0, st[1] * 0.4)], to: [w(st[0] + 2.1, y + 1.25, st[1] + 2.3), w(st[0] * 0.5, y + 1.05, st[1] * 0.4)] },
        { dur: 4.7, cam: (k) => { const e = 1 - Math.pow(1 - k, 2), a = lerp(0.62, -0.42, e), d = lerp(3.1, 4.3, e); return [w(st[0] + Math.sin(a) * d, y + lerp(0.55, 1.15, e), st[1] + Math.cos(a) * d), w(st[0], y + lerp(1.35, 1.2, e), st[1])]; } }
      ],
      events: [{ at: FT, fn: take, must: true }, { at: FT + 0.75, fn: () => armCard(K.w) }],
      update: (dt, t) => {
        P.vel.set(0, 0, 0); this.sleepFilm(K, t, FT);
        if (t < FT && away) {
          // (the three shards come to Sprig by themselves: only hold out both hands)
          const k = smooth(0.2, 1.1, t), sh = smooth(1.6, FT, t) * Math.sin(t * 40) * 0.012; P.yaw = toIt; P.combatT = 0; pull.h0.set(-0.2 + sh, lerp(0.7, 0.88, k), lerp(0.2, 0.5, k)); pull.h1.set(0.2 + sh, lerp(0.7, 0.88, k), lerp(0.2, 0.5, k)); pull.lean = 0.1 * k; P.pose = pull;
        } else if (t < FT) {
          // both hands on it, and pull (it gives a little at a time)
          const k = smooth(0.25, 0.7, t), q = smooth(0.7, FT, t), sh = q * Math.sin(t * 46) * 0.018; P.yaw = toIt; P.combatT = 0; pull.h0.set(-0.13 + sh, lerp(0.72, 0.92 + q * 0.12, k), lerp(0.2, 0.5, k)); pull.h1.set(0.13 + sh, lerp(0.72, 0.84 + q * 0.12, k), lerp(0.2, 0.5, k)); pull.lean = 0.16 * k - 0.42 * q; pull.bob = -0.07 * q; P.pose = pull; if (Math.random() < dt * 22 * q) app.fx.one('magic', K.mid.x + rand(-0.4, 0.4), K.mid.y + rand(-0.6, 0.4), K.mid.z + rand(-0.4, 0.4), 0, 1.4, 0, { col: pop });
        } else {
          // round to the front, and up with it
          this.raise(K.w, hold, t - FT, toIt, out, dt, pop);
        }
        P.rig.root.rotation.set(0, P.yaw, 0);
      },
      onEnd: () => this.keep(K.w, was)
    }).start();
  }
  // round to the front, and up with it (u: seconds since Sprig got it)
  raise(id, hold, u, toIt, out, dt, pop) {
    const P = this.app.player, D = ARMS[id], two = D.family === 'twin' || D.family === 'fists', k = smooth(0, 0.42, u), r = smooth(0.12, 0.62, u); P.yaw = toIt + Math.atan2(Math.sin(out - toIt), Math.cos(out - toIt)) * k; P.combatT = 2; P.inCombat = true;
    const tw = lerp(-60, D.family === 'fists' ? -16 : -12, r), up = lerp(10, 80, r) + Math.sin(u * 2.2) * 1.5; P.wield.pose(hold, [0, tw, up, 1.05, 0, 0, 0.72, 0.5, two ? -tw : 62, two ? up : -34, two ? 1.05 : 0.9, 0, -0.1 * r, 0.03 + Math.max(0, Math.sin(u * 9) * 0.1 * (1 - smooth(0.5, 0.9, u)))], null); P.pose = hold; P.forceMode = null;
    if (Math.random() < dt * 26) this.app.fx.one('magic', P.pos.x + rand(-0.7, 0.7), P.pos.y + rand(0.2, 2.2), P.pos.z + rand(-0.7, 0.7), 0, 1.1, 0, { col: pop, life: 1.2 });
  }
  // the film is over: into a free key (or not), and saved
  keep(id, was) {
    const app = this.app, S = this.S, P = app.player, D = ARMS[id], slot = S.slots.indexOf(id); P.pose = null; P.forceMode = null; this.busy = false; titleCard(null);
    if (slot >= 0) { S.weapon = id; app.combat.equip(id); } else app.combat.equip(was); P.combatT = 1.5;
    app.hud.toast(slot >= 0 ? '<b>' + D.name + '</b> is on key <b>' + (slot + 1) + '</b>. Press <b>T</b> to see everything it can do.' : '<b>' + D.name + '</b> is yours, but keys 1–3 are full. Press <b>T</b> to choose which three to carry.', RARITY_COLOR[D.rarity]);
    if (app.quests) app.quests.refresh(); if (app.save) app.save();
  }
  // a weapon somebody sold or gave: Sprig turns to where there is room, and lifts it up
  gift(id) {
    const app = this.app, S = this.S, P = app.player, D = ARMS[id]; if (!D || owns(S, id) || this.busy) return; const was = S.weapon, E = app.era, c0 = new THREE.Color(ELEMENTS[D.element].color), pop = [c0.r * 2.4, c0.g * 2.4, c0.b * 2.4], hold = holdPose(), p = P.pos.clone(), near = [];
    // (sixteen ways to look, and how far the camera can stand back in each)
    const room = (a) => { let m = 9; for (const o of [-0.45, 0, 0.6]) { let d = 1.2; for (; d < 4.8; d += 0.4) { const x = p.x + Math.sin(a + o) * d, z = p.z + Math.cos(a + o) * d, y = p.y + 0.9; if (E.groundAt(x, z) > p.y + 0.8 || E.cols.near(x, z, near).some(c => c.y1 > y && c.y0 < y + 1.1 && E.cols.push(c, x, z, 0.35, y, y + 1.1)) || (app.town && app.town.people || []).some(v => v.pos && Math.hypot(v.pos.x - x, v.pos.z - z) < 0.8)) break; } m = Math.min(m, d); } return m; };
    let out = P.yaw, best = -1; for (let i = 0; i < 16; i++) { const a = P.yaw + i / 16 * TAU, v = room(a) - Math.abs(i > 8 ? i - 16 : i) * 0.03; if (v > best) { best = v; out = a; } } const far = clamp(best - 0.3, 2.2, 4.3), c = Math.cos(out), n = Math.sin(out), w = (x, y, z) => new V(p.x + x * c + z * n, p.y + y, p.z - x * n + z * c), yaw = P.yaw;
    this.busy = true; let got = false; const take = () => { if (got) return; got = true; giveArm(S, id); P.setWeapon(id, true); P.wield.put('hand'); P.wield.flourish(0.7); app.bus.emit('armLift', { id }); app.bus.emit('armGet', { id }); app.combat.sfx.ring(p.x, p.y + 0.1, p.z, { r: 5, color: ELEMENTS[D.element].color, life: 0.8, k: 2.2, width: 0.8 }); app.fx.burst('star', p.x, p.y + 1.3, p.z, 16, 4, { up: 1, col: pop }); };
    new Cinema(app, {
      skipAfter: 0.8, mood: 'film', shots: [{ dur: 4.9, blendIn: 0.5, cam: (k) => { const e = 1 - Math.pow(1 - k, 2), a = lerp(0.55, -0.4, e), d = lerp(far * 0.76, far, e); return [w(Math.sin(a) * d, lerp(0.7, 1.2, e), Math.cos(a) * d), w(0, lerp(1.3, 1.2, e), 0)]; } }],
      events: [{ at: 0.1, fn: take, must: true }, { at: 0.85, fn: () => armCard(id) }],
      update: (dt, t) => { P.vel.set(0, 0, 0); if (t >= 0.1) this.raise(id, hold, t - 0.1, yaw, out, dt, pop); P.rig.root.rotation.set(0, P.yaw, 0); },
      onEnd: () => this.keep(id, was)
    }).start();
  }
  // sit down (or lie down, in one of Hazel's beds) until it is dark
  dusk(bed) {
    const app = this.app, f = $('fade'); f.style.opacity = 1; app.bus.emit('waitDark'); setTimeout(() => { if (app.sky.time % 24 > 4.5 && app.sky.time % 24 < 21) app.sky.time = 21.2; const P = app.player; P.hp = Math.min(P.maxHp, P.hp + P.maxHp * (bed ? 1 : 0.5)); P.st = P.maxSt; f.style.opacity = 0; }, 1000);
  }
  // (in the film it comes loose bit by bit)
  sleepFilm(K, t, FT) { if (K.taken) return; if (K.gift) { K.gift.pull(t, FT); if (K.m.userData.tick) K.m.userData.tick(1 / 60, this.t, true); return; } const q = smooth(0.7, FT, t); K.hold.position.y = K.H.p[1] + q * 0.22; K.hold.position.x = K.H.p[0] + Math.sin(t * 50) * 0.015 * q; if (K.pair) K.pair.position.y = K.H.pair.p[1] + q * 0.22; if (K.m.userData.tick) K.m.userData.tick(1 / 60, this.t, true); }

  // ---------- the map ----------
  mapMarks() { const F = this.S.flags; return this.list().filter(K => F[K.flag] || (K.w === 'hush' && F['pool_' + K.era])).map(K => ({ kind: K.taken ? 'armOff' : 'arm', x: K.s.x, z: K.s.z, r: 10, color: K.col, name: K.w === 'hush' ? 'A pool of black water' : K.taken ? 'Where ' + K.D.name + ' slept' : 'A sleeping weapon', sub: K.taken ? 'Empty now' : K.gift ? K.gift.mark : TRIALS[K.w].title })); }
}
