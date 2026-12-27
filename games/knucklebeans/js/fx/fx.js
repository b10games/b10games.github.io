// All effects of the game. `new Fx(scene, { groundAt(x, z), camera })`, then once per frame, after everything has moved: fx.update(dt).
//
// at, from, to: Vector3 (copied). Colours '#rrggbb'. yaw in radians, angles of a swing in degrees, sizes in metres, times in seconds. Everything but `at` has a default.
// `delay: s` works for slash hit shards ring wave crack spikes bolt strike pillar boom puff decal: it starts that much later.
//   slash  at (middle of the swing) yaw r=2.6 w from=75 to=-75 (+ = left) tilt (+ = left side up, 90 = upright) pitch (+ = front up) color core deep life=.33 sweep=.08 kind
//   hit    at dir (Vector3 or yaw) size=1 color core kind life
//   shards at n=8 color | colors speed=5 up=3 size=.2 life=1.1 spread=1 (0 = straight along dir) r=.2 (where they start) dir grav=17 glow (true = glows) sparkle
//   ring   at r=3 w h color core life=.45 kind flat (true = lies at at.y, not on the ground)
//   wave   at yaw len=8 w=3 h=1.4 color core life (seconds until the front has run `len`, steady speed) kind
//   crack  at yaw len | r w color glow life=1.6 forks grow=.16
//   spikes at yaw len | r n h=1.6 color glow life=1.1 (how long they stand) speed=20 (m/s with which the row grows) w (radius of one) lean kind
//   bolt   from to color core w=.1 life=.22 forks=2 jag=1          strike at color core r=1.6 h=11
//   pillar at r=.8 h=9 color core life=.6                          boom at r=2.5 color color2 core life=.6 kind (fire void light water ice)
//   puff   at n=6 color size=.4 life=.7 up=1 spread=.5 dir speed
//   flame swirl orb aura  { at | follow (Object3D or function), off, r, h, color, core, life, speed } -> { pos, follow, alive, stop() }
//   beam   from to w=.3 color core life -> { set(from, to), stop() }     trail base() tip() color core life=.18 width=1 -> { stop() }
//   ghost(object, { color, life=.35 })     light at color power=1 r=9 life=.25     decal at r=1.5 yaw kind color color2 life=6 flat
//   num    at text kind=hit color size life
//   warn   circle: r | arc: degrees, r | line: length, w | ring: r, w     at yaw time=.8 color hold=0 flat -> { stop(), move(at, yaw), alive }
import * as THREE from 'three';
import { GroundMap, rgb, rand, pick } from './pool.js';
import * as F from './flat.js';
import * as S from './solid.js';
import { Live, Lights, Trails, Ghosts } from './live.js';
import { Numbers } from './num.js';

const RAD = Math.PI / 180, TAU = Math.PI * 2, X = new THREE.Vector3(), Y = new THREE.Vector3(), even = (n, a, b) => Math.max(a, Math.min(b, Math.round(n / 2) * 2)), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// look, colour, core, deep colour, teeth [size, how many, lean, core width], outer teeth [size, how many, lean, where the deep colour starts], flicker, alpha
const SLASH = {
  steel: [0, '#8fb4ee', '#ffffff', '#4468b4', [.75, .62, 2.6, .3], [0, 1, 0, .7], 0, 1],
  fire: [0, '#ff7a1c', '#ffeaa0', '#cf1f0c', [1.1, .95, 1.5, .24], [.42, 1.5, 1.4, .56], 3, 1],
  ice: [3, '#4fb2ff', '#f4fcff', '#2456cf', [.4, .9, -.4, .26], [.62, 1.05, -.8, .66], 0, 1],
  void: [2, '#b443ff', '#f6d2ff', '#140a28', [.7, 1.2, 1.1, 0], [.3, 1.5, .8, 1], 0, 1],
  wind: [1, '#6fe6c4', '#ffffff', '#3fae9e', [0, 1, 0, 0], [0, 1, 0, 1], 0, .95],
  light: [0, '#ffb81f', '#fffbe0', '#f2700e', [.35, 1.6, .6, .3], [.95, 1.9, 0, .74], 0, 1],
  water: [0, '#2f8dff', '#f2fbff', '#1b46c0', [.45, .8, -1.1, .2], [.42, 1.05, -1.7, .66], 0, .97],
  spirit: [6, '#2fd6a4', '#eafff4', '#127a80', [0, 1, 0, 0], [0, 1, 0, 1], 0, .95],
  moon: [4, '#aab8ff', '#ffffff', '#5f62d8', [0, 1, 0, 0], [0, 1, 0, 1], 0, 1],
};
// colour, core, points, short points, width, twist, when it opens, stretch, life, size, core size
const HIT = {
  steel: ['#6f8be8', '#ffffff', 8, .36, .12, 0, .22, 1, .16, 1, .66], blunt: ['#ffb84d', '#fff8e0', 14, .74, .2, 0, .3, 0, .17, .82, .7], crit: ['#ffae1a', '#fffbe0', 16, .5, .15, 0, .3, .5, .26, 1.9, .66],
  glass: ['#ff8fdc', '#f2fbff', 12, .7, .22, 0, .05, 0, .18, .85, .6], wood: ['#c98a55', '#fff1d6', 10, .5, .15, 0, .2, .3, .16, .85, .55], metal: ['#ff9a2a', '#fffbe0', 8, .3, .1, 0, .15, .4, .15, .85, .7],
  fire: ['#ff5a14', '#ffe07a', 13, .72, .2, .55, .3, .2, .2, 1, .62], ice: ['#4fb4ff', '#f4fcff', 12, .5, .13, 0, .28, 0, .19, 1, .58], bolt: ['#ffd21f', '#ffffff', 10, .35, .09, 0, .12, 0, .14, .8, .7],
  void: ['#a22fff', '#1a0c33', 14, .66, .2, -.6, .42, 0, .2, 1, .74], light: ['#ffc83d', '#fffdf0', 20, .5, .07, 0, .2, 0, .2, 1.15, .75],
};
// radius, height
const GROWN = { rock: ['#8c7d78', '#b7a58f', 1, 1, .42], ice: ['#58b2f5', '#eefaff', .6, .4, .3], crystal: ['#a24df0', '#f3c4ff', .6, .3, .3], wood: ['#7a4a32', '#e2b67c', 1, .9, .3] };

export class Fx {
  constructor(scene, { groundAt = () => 0, camera = null } = {}) {
    this.scene = scene; this.camera = camera; this.t = 1; this.k = 1; this.lives = []; this.groundAt = groundAt; this.ground = new GroundMap(groundAt); this.u = { uT: { value: 1 }, uG: { value: this.ground.tex } };
    this.root = new THREE.Group(); this.root.name = 'fx'; this.root.matrixAutoUpdate = false; scene.add(this.root); this.p = {};
    for (const n of ['decal', 'crack', 'ridge', 'warn', 'aura', 'flame', 'orb', 'swirl', 'column', 'slash', 'spark', 'star', 'bolt']) this.p[n] = F[n](this);
    for (const n of ['shard', 'lump', 'rock', 'ice', 'wood']) this.p[n] = S[n](this);
    this.nums = new Numbers(this); this.p.num = this.nums.pool; this.trails = new Trails(this); this.lights = new Lights(this); this.ghosts = new Ghosts(this); this.pools = Object.values(this.p); this.q = 2;
    this.root.updateMatrixWorld = () => { for (const p of this.pools) p.flush(); };        // three.js calls this at the start of every picture: everything started in this frame is in it
  }
  get quality() { return this.q; }
  set quality(q) { this.q = clamp(q, 0, 3); this.k = [.4, .7, 1, 1.35][this.q]; }
  count(n) { return this.p[n].count(); }
  update(dt) {
    this.t += dt; this.u.uT.value = this.t; if (this.camera) { const e = this.camera.matrixWorld.elements; this.ground.update(e[12] - e[8] * 9, e[14] - e[10] * 9); } else this.ground.update(0, 0);
    const L = this.lives; let n = 0; for (let i = 0; i < L.length; i++) { const l = L[i]; if (l.alive) { l.update(); L[n++] = l; } } L.length = n;
    this.trails.update(); this.lights.update(dt); this.ghosts.update(dt);
  }
  clear() { for (const p of this.pools) p.clear(); this.lives.length = 0; this.trails.clear(); this.lights.clear(); this.ghosts.clear(); this.nums.clear(); }

  // ---- the small parts everything is made of
  #n(x) { return Math.max(1, Math.round(x * this.k)); }
  /** a random direction in X: around dir (spread 0 = straight, 1 = everywhere) */
  #dir(dir, spread) {
    const a = Math.random() * TAU, y = rand(-.35, 1), q = Math.sqrt(Math.max(0, 1 - y * y)); X.set(Math.sin(a) * q, y, Math.cos(a) * q); if (!dir) return X;
    if (typeof dir === 'number') Y.set(Math.sin(dir), 0, Math.cos(dir)); else Y.copy(dir).normalize(); return X.multiplyScalar(spread).addScaledVector(Y, 1.15 - spread * .75).normalize();
  }
  #spark(x, y, z, vx, vy, vz, life, C, w, K, len, grav, drag, way, delay = 0, g = 1.3) {
    const P = this.p.spark, d = P.d; let i = P.take(delay, life); d[i++] = x; d[i++] = y; d[i++] = z; d[i++] = this.t + delay; d[i++] = vx; d[i++] = vy; d[i++] = vz; d[i++] = life; d[i++] = C[0] * g; d[i++] = C[1] * g; d[i++] = C[2] * g; d[i++] = w; d[i++] = K[0] * 2.2; d[i++] = K[1] * 2.2; d[i++] = K[2] * 2.2; d[i++] = len; d[i++] = grav; d[i++] = drag; d[i++] = way; d[i] = Math.random() * 1000;
  }
  #sparks(at, n, { dir = null, spread = 1, speed = 7, life = .3, color = '#ffd36a', core = '#ffffff', w = .05, len = .5, grav = 9, drag = 3, way = 0, r = 0, delay = 0, up = 0 }) {
    const C = rgb(color), K = rgb(core); n = this.#n(n); for (let i = 0; i < n; i++) { const v = this.#dir(dir, spread), s = speed * rand(.45, 1.1), q = r * Math.sqrt(Math.random()), a = Math.random() * TAU; this.#spark(at.x + v.x * r * .3 + Math.sin(a) * q, at.y + v.y * r * .3, at.z + v.z * r * .3 + Math.cos(a) * q, v.x * s, v.y * s + up, v.z * s, life * rand(.6, 1.15), C, w * rand(.7, 1.3), K, len * rand(.6, 1.25), grav, drag, way, delay); }
  }
  #lump(x, y, z, vx, vy, vz, life, c1, m1, c2, m2, size, rise, cool, delay = 0, g = 1) {
    const P = this.p.lump, d = P.d; let i = P.take(delay, life); d[i++] = x; d[i++] = y; d[i++] = z; d[i++] = this.t + delay; d[i++] = vx; d[i++] = vy; d[i++] = vz; d[i++] = life; d[i++] = c1[0] * g; d[i++] = c1[1] * g; d[i++] = c1[2] * g; d[i++] = m1; d[i++] = c2[0]; d[i++] = c2[1]; d[i++] = c2[2]; d[i++] = m2; d[i++] = size; d[i++] = rise; d[i++] = cool; d[i] = Math.random() * 1000;
  }
  #grown(kind, x, y, z, delay, stand, h, r, yaw, lean, c, m, c2, m2, grow = .11, sink = .32) {
    const P = this.p[kind === 'crystal' ? 'ice' : kind] || this.p.rock, d = P.d, life = grow + stand + sink; let i = P.take(delay, life); d[i++] = x; d[i++] = y; d[i++] = z; d[i++] = this.t + delay; d[i++] = life; d[i++] = h; d[i++] = r; d[i++] = Math.random() * 1000; d[i++] = yaw; d[i++] = lean; d[i++] = grow; d[i++] = sink; d[i++] = c[0]; d[i++] = c[1]; d[i++] = c[2]; d[i++] = m; d[i++] = c2[0]; d[i++] = c2[1]; d[i++] = c2[2]; d[i++] = m2;
  }
  #star(at, { color, core, n, short, wide, twist = 0, open = .25, stretch = 0, life, size, inner = .62, dir = null, roll = Math.random() * TAU, delay = 0, gain = 1.35 }) {
    const P = this.p.star, d = P.d, C = rgb(color), K = rgb(core); let i = P.take(delay, life); d[i++] = at.x; d[i++] = at.y; d[i++] = at.z; d[i++] = this.t + delay; d[i++] = life; d[i++] = size; d[i++] = Math.random() * 1000; d[i++] = roll; d[i++] = C[0] * gain; d[i++] = C[1] * gain; d[i++] = C[2] * gain; d[i++] = n; d[i++] = K[0] * 2.6; d[i++] = K[1] * 2.6; d[i++] = K[2] * 2.6; d[i++] = inner; d[i++] = short; d[i++] = wide; d[i++] = twist; d[i++] = open;
    if (typeof dir === 'number') { d[i++] = Math.sin(dir); d[i++] = 0; d[i++] = Math.cos(dir); } else { d[i++] = dir ? dir.x : 0; d[i++] = dir ? dir.y : 0; d[i++] = dir ? dir.z : 0; } d[i] = stretch;
  }
  #ridge(at, { wall = 0, r, w, yaw = 0, h, n, life, color, crest, foot, first, flick = 0, flat = 0, delay = 0, g = [1.2, 1.2, 1.2] }) {
    const P = this.p.ridge, d = P.d; let i = P.take(delay, life); d[i++] = at.x; d[i++] = at.y; d[i++] = at.z; d[i++] = this.t + delay; d[i++] = life; d[i++] = wall; d[i++] = r; d[i++] = w; d[i++] = yaw; d[i++] = h; d[i++] = Math.random() * 1000 | 0; d[i++] = n; let q = 0; for (const [c, e] of [[color, flick], [crest, flat ? 1 : 0], [foot, first]]) { const C = rgb(c), k = g[q++]; d[i++] = C[0] * k; d[i++] = C[1] * k; d[i++] = C[2] * k; d[i++] = e; }
  }

  // ---- fighting
  slash(o) {
    const kind = SLASH[o.kind] ? o.kind : 'steel', K = SLASH[kind], r = o.r ?? 2.6, w = o.w ?? r * .55, life = o.life ?? .33, sweep = o.sweep ?? Math.min(.09, life * .28), delay = o.delay || 0, a = (o.from ?? 75) * RAD, b = (o.to ?? -75) * RAD, yaw = o.yaw || 0, tilt = (o.tilt || 0) * RAD, pitch = (o.pitch || 0) * RAD;
    const C = rgb(o.color || K[1]), W = rgb(o.core || K[2]), D = o.deep ? rgb(o.deep) : o.color ? [C[0] * (kind === 'void' ? .06 : .5), C[1] * (kind === 'void' ? .03 : .34), C[2] * (kind === 'void' ? .14 : .55)] : rgb(K[3]), P = this.p.slash, d = P.d; let i = P.take(delay, life);
    d[i++] = o.at.x; d[i++] = o.at.y; d[i++] = o.at.z; d[i++] = this.t + delay; d[i++] = life; d[i++] = K[0]; d[i++] = r; d[i++] = w; d[i++] = yaw; d[i++] = pitch; d[i++] = tilt; d[i++] = Math.random() * 1000 | 0; d[i++] = a; d[i++] = b; d[i++] = sweep; d[i++] = K[6];
    for (const [c, g, e] of [[C, 1.15, 0], [W, 2.2, 0], [D, 1, K[7]]]) { d[i++] = c[0] * g; d[i++] = c[1] * g; d[i++] = c[2] * g; d[i++] = e; } for (const e of [K[4], K[5]]) for (const v of e) d[i++] = v;
    // what flies off the edge
    const ct = Math.cos(tilt), st = Math.sin(tilt), cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw), sg = Math.sign(b - a);
    const put = (x, z, out) => { const x1 = x * ct, y1 = x * st, z1 = z * cp, y2 = y1 * cp + z * sp, z2 = z1 - y1 * sp; return out.set(x1 * cy + z2 * sy, y2, z2 * cy - x1 * sy); };
    const fly = (n, f) => { n = this.#n(n * clamp(r / 2.6, .5, 2.5)); for (let k = 0; k < n; k++) { const u = (k + Math.random()) / n, g = a + (b - a) * u, q = r - w * Math.random() * .5; put(Math.sin(g) * q, Math.cos(g) * q, X).add(o.at); put(Math.cos(g) * sg, -Math.sin(g) * sg, Y); f(X, Y, delay + sweep * u * .9, u); } };
    if (kind === 'fire') fly(9, (p, v, t) => this.#spark(p.x, p.y, p.z, v.x * 2.5 + rand(-.6, .6), v.y * 2 + rand(.6, 2.2), v.z * 2.5 + rand(-.6, .6), rand(.3, .6), rgb('#ff8a1f'), rand(.05, .1), rgb('#ffe89a'), rand(.16, .3), -1.5, 2, 1, t));
    else if (kind === 'ice') fly(8, (p, v, t) => this.#shard(p.x, p.y, p.z, v.x * 3 + rand(-1, 1), v.y * 2 + rand(.3, 2), v.z * 3 + rand(-1, 1), rand(.35, .6), rgb(pick(['#dff5ff', '#8fd6ff'])), .4, rand(.1, .24), 14, t + .05));
    else if (kind === 'water') fly(9, (p, v, t) => this.#spark(p.x, p.y, p.z, v.x * 5 + rand(-1, 1), v.y * 3 + rand(1, 3), v.z * 5 + rand(-1, 1), rand(.3, .5), rgb('#4fb0ff'), rand(.05, .1), rgb('#f2fbff'), .22, 14, 1.4, 4, t));
    else if (kind === 'void') fly(8, (p, v, t) => this.#spark(p.x, p.y, p.z, -v.x * 1.2 + rand(-.9, .9), rand(-.6, 1), -v.z * 1.2 + rand(-.9, .9), rand(.2, .34), C, rand(.05, .1), rgb('#2a1250'), rand(.24, .5), 0, 2, 2, t));
    else if (kind === 'light' || kind === 'moon') fly(kind === 'moon' ? 5 : 7, (p, v, t) => { const s = rand(.12, .26), l = rand(.22, .4), g = Math.random(); for (let c = 0; c < 2; c++) { this.#spark(p.x, p.y, p.z, v.x * .4, .3, v.z * .4, l, C, s * .24, W, s * 1.8, 0, 1, 3, t + g * .08); this.p.spark.d[(this.p.spark.head + this.p.spark.cap - 1) % this.p.spark.cap * this.p.spark.s + 19] = c * 1.5708; } });
    else if (kind === 'steel') fly(4, (p, v, t) => this.#spark(p.x, p.y, p.z, v.x * 7, v.y * 7, v.z * 7, rand(.14, .22), C, .035, W, rand(.4, .8), 0, 4, 0, t));
    else if (kind === 'spirit') fly(5, (p, v, t) => this.#spark(p.x, p.y, p.z, v.x * 1.5, rand(.4, 1.2), v.z * 1.5, rand(.3, .55), C, .07, W, .26, -1, 2, 1, t));
  }
  hit(o) {
    const k = HIT[o.kind] ? o.kind : 'steel', K = HIT[k], s = (o.size ?? 1) * K[9], at = o.at, dir = o.dir ?? null, delay = o.delay || 0, color = o.color || K[0], core = o.core || K[1], life = o.life || K[8];
    this.#star(at, { color, core, n: K[2], short: K[3], wide: K[4], twist: K[5], open: K[6], stretch: dir === null ? 0 : K[7], life, size: s, inner: K[10], dir, delay, roll: k === 'crit' ? .4 : undefined, gain: k === 'void' ? 1.6 : 1.3 });
    const sp = (n, q) => this.#sparks(at, n, { dir, spread: dir === null ? 1 : .55, color, core, delay, ...q }), sh = (n, q) => this.shards({ at, n, dir, spread: .75, size: .16 * s, speed: 6, up: 2.5, life: .7, delay, ...q });
    if (k === 'steel') sp(6, { speed: 11, len: .7, w: .04, life: .22 });
    else if (k === 'blunt') { sp(5, { speed: 7, len: .32, w: .07, life: .22 }); this.puff({ at, n: 3, size: .22 * s, color: '#f6e6cf', life: .35, spread: .3, up: .6, delay }); }
    else if (k === 'crit') {
      this.#star(at, { color: '#ff6a1a', core: '#ffe07a', n: 8, short: .16, wide: .055, open: .16, life: life * 1.15, size: s * 1.55, inner: .7, roll: .4 + TAU / 16, delay }); sp(12, { speed: 13, len: .9, w: .06, life: .34 }); sh(6, { colors: ['#ffc83d', '#fff1b0'], glow: true, size: .2 }); this.light({ at, color: '#ffc04a', power: 1.2, r: 7, life: .2 });
    } else if (k === 'glass') sh(9, { colors: ['#f2fbff', '#ffb0e6', '#9fe0ff'], gem: true, size: .2 * s, speed: 7 });
    else if (k === 'wood') { sh(7, { colors: ['#c98a55', '#6e4030', '#f1d3a4'], size: .15 * s, long: true }); sp(3, { speed: 6, len: .4, life: .2 }); }
    else if (k === 'metal') { sp(13, { speed: 13, len: .75, w: .035, life: .34, grav: 16 }); }
    else if (k === 'fire') { sp(8, { speed: 3.4, len: .26, w: .08, life: .5, grav: -2, way: 1, up: 1.4 }); this.puff({ at, n: 2, size: .24 * s, color: '#4a3040', life: .45, spread: .25, up: 1.6, delay: delay + .06 }); }
    else if (k === 'ice') { sh(7, { colors: ['#eefaff', '#8fd6ff', '#4f9ff0'], gem: true, size: .19 * s }); this.#star(at, { color: '#bfeaff', core: '#ffffff', n: 6, short: 1, wide: .05, open: .4, life: life * 1.2, size: s * 1.25, inner: .8, roll: .26, delay }); }
    else if (k === 'bolt') { for (let i = 0; i < 5; i++) { this.#dir(dir, .9); Y.copy(X).multiplyScalar(s * rand(.9, 1.7)).add(at); this.bolt({ from: at, to: Y.clone(), color, core, w: .055, life: .16, forks: 0, jag: 1.6, n: 5, delay: delay + (i > 2 ? .04 : 0) }); } sp(5, { speed: 9, len: .3, w: .04, life: .2 }); }
    else if (k === 'void') { this.#sparks(at, 9, { speed: 5, way: 2, life: .24, color, core: '#f3c8ff', w: .07, len: .5, drag: 1, delay }); }
    else if (k === 'light') { sp(7, { speed: 5, len: .5, w: .045, life: .3, grav: 0 }); this.#star(at, { color: '#fff2b8', core: '#ffffff', n: 4, short: .5, wide: .06, open: .5, life: life * 1.3, size: s * 1.35, inner: .8, roll: 0, delay }); }
  }
  #shard(x, y, z, vx, vy, vz, life, C, m, size, grav, delay = 0, spin = rand(6, 16)) {
    const P = this.p.shard, d = P.d; let i = P.take(delay, life); d[i++] = x; d[i++] = y; d[i++] = z; d[i++] = this.t + delay; d[i++] = vx; d[i++] = vy; d[i++] = vz; d[i++] = life; d[i++] = C[0]; d[i++] = C[1]; d[i++] = C[2]; d[i++] = m; d[i++] = size; d[i++] = grav; d[i++] = spin; d[i] = Math.random() * 1000;
  }
  shards(o) {
    const at = o.at, n = this.#n(o.n ?? 8), cs = o.colors, c0 = o.color || '#cfd6e6', sp = o.speed ?? 5, up = o.up ?? 3, sz = o.size ?? .2, life = o.life ?? 1.1, spread = o.spread ?? 1, r = o.r ?? .2, dir = o.dir ?? null, grav = o.grav ?? 17, m = o.glow ? .3 : o.gem ? .6 : 1, delay = o.delay || 0;
    for (let i = 0; i < n; i++) { const v = this.#dir(dir, spread), s = sp * rand(.4, 1.1); this.#shard(at.x + v.x * r + rand(-r, r) * .5, at.y + v.y * r, at.z + v.z * r + rand(-r, r) * .5, v.x * s, v.y * s * .6 + up * rand(.4, 1.1), v.z * s, life * rand(.65, 1.1), rgb(cs ? pick(cs) : c0), m, sz * rand(.5, 1.35), grav, delay); }
  }

  // ---- on the ground
  ring(o) {
    const k = o.kind || 'glow', r = o.r ?? 3, life = o.life ?? .45, at = o.at, flat = o.flat, delay = o.delay || 0, n = even(r * TAU / .62, 14, 62), h = o.h, w = o.w;
    if (k === 'glow') { const c = o.color || '#ffd36a'; this.#ridge(at, { r, w: w ?? .34 + .13 * r, h: h ?? .2 + .09 * r, n, life, color: c, crest: c, foot: o.core || '#ffffff', first: r * .2, flat, delay, g: [1.35, .95, 2.1] }); }
    else if (k === 'water') { const c = o.color || '#2f8dff'; this.#ridge(at, { r, w: w ?? .6 + .16 * r, h: h ?? .5 + .16 * r, n: even(r * TAU / .8, 12, 56), life: life * 1.2, color: c, crest: o.core || '#f2fbff', foot: '#1b46c0', first: r * .15, flat, delay, g: [1.1, 1.25, 1] }); this.#sparks(at, r * 4, { speed: r * 1.7, up: 2.6, life: .55, color: '#4fb0ff', core: '#f2fbff', w: .08, len: .24, grav: 13, drag: 1.4, way: 4, r: r * .4, delay }); }
    else {
      const c = o.color || (k === 'ice' ? '#58b2f5' : '#d9c3a0');
      if (k !== 'ice') { this.#ridge(at, { r, w: w ?? .3 + .1 * r, h: h ?? .14 + .05 * r, n, life: life * .9, color: c, crest: '#fff6e6', foot: c, first: r * .2, flat, delay, g: [1, 1, .8] }); const m = this.#n(clamp(r * 5, 9, 30)), C = rgb(c), D = [C[0] * .7, C[1] * .66, C[2] * .7], y = flat ? at.y : this.groundAt(at.x, at.z); for (let i = 0; i < m; i++) { const a = (i + Math.random() * .7) / m * TAU, s = r * rand(2.6, 3.8), z = (.2 + .07 * r) * rand(.6, 1.25); this.#lump(at.x + Math.sin(a) * r * .22, y + z * .5, at.z + Math.cos(a) * r * .22, Math.sin(a) * s, rand(.2, .9), Math.cos(a) * s, life * rand(1, 1.6), C, 1, D, 1, z, .35, 1.7, delay); } }
      if (k === 'rock' || k === 'ice') {
        const K = GROWN[k], A = rgb(o.color || K[0]), B = rgb(o.core || K[1]);
        for (const f of [.5, .95]) { const m = Math.max(5, Math.round(r * f * TAU / (k === 'ice' ? .8 : 1.05))), hh = (h ?? .35 + .17 * r) * (f < .6 ? .7 : 1); for (let i = 0; i < m; i++) { const a = (i + rand(-.3, .3)) / m * TAU, q = r * f * rand(.9, 1.08); this.#grown(k, at.x + Math.sin(a) * q, 0, at.z + Math.cos(a) * q, delay + f * .13 + Math.random() * .03, life * .55, hh * rand(.7, 1.3), hh * (k === 'ice' ? .42 : .52), a, rand(.35, .75), A, K[2], B, K[3], .08, .24); } }
        this.shards({ at, n: r * 4, colors: k === 'ice' ? ['#eefaff', '#8fd6ff'] : [c, '#8c7d78'], gem: k === 'ice', speed: r * 2, up: 4, size: .18, life: .8, r: r * .4, delay: delay + .05 });
      }
    }
  }
  wave(o) {
    const k = o.kind || 'rock', at = o.at, yaw = o.yaw || 0, len = o.len ?? 8, w = o.w ?? 3, h = o.h ?? 1.4, run = o.life ?? len / 14, delay = o.delay || 0, s = Math.sin(yaw), c = Math.cos(yaw), put = (x, z, v) => v.set(at.x + s * z + c * x, 0, at.z + c * z - s * x);
    if (k === 'rock' || k === 'ice') {
      const K = GROWN[k], A = rgb(o.color || K[0]), B = rgb(o.core || K[1]), rows = Math.max(2, Math.round(len / (h * .62))), m = Math.max(1, Math.round(w / (h * .55)));
      for (let j = 0; j < rows; j++) { const f = (j + .7) / rows, z = f * len, t = delay + f * run; for (let i = 0; i < m; i++) { put((m > 1 ? i / (m - 1) - .5 : 0) * w * .86 + rand(-.12, .12) * h, z + rand(-.2, .2) * h - (m > 1 ? (i / (m - 1) * 2 - 1) ** 2 * .3 * h : 0), Y); this.#grown(k, Y.x, 0, Y.z, t + Math.random() * .02, .1 + .1 * Math.random(), h * rand(.7, 1.15), h * .36, yaw + rand(-.3, .3), rand(.3, .6), A, K[2], B, K[3], .07, .22); } put(rand(-.4, .4) * w, z, Y); Y.y = this.groundAt(Y.x, Y.z) + .1; if (j % 2) this.puff({ at: Y, n: 2, color: k === 'ice' ? '#e6f6ff' : o.dust || '#d9c3a0', size: h * .26, up: .8, spread: w * .3, life: .5, delay: t }); else this.shards({ at: Y, n: 3, colors: k === 'ice' ? ['#eefaff', '#8fd6ff'] : [o.color || K[0], '#d9c3a0'], gem: k === 'ice', speed: 3, up: 5, size: h * .12, r: w * .3, life: .7, delay: t }); }
      return;
    }
    const C = { water: [o.color || '#2f8dff', o.core || '#f2fbff', '#1b46c0', [1.1, 1.25, 1], 0], fire: [o.color || '#ff7a1c', '#e02a12', o.core || '#ffe07a', [1.4, 1.3, 2], .8], light: [o.color || '#ffc83d', o.core || '#fffbe0', '#fffbe0', [1.5, 2, 2.2], .15] }[k] || [o.color || '#ffd36a', '#ffffff', '#ffffff', [1.3, 1.6, 2], 0];
    this.#ridge(at, { wall: 1, r: len, w, yaw, h: h * (k === 'fire' ? 1.2 : 1), n: even(w / (h * .19), 10, 60), life: run + .3, color: C[0], crest: C[1], foot: C[2], first: run, flick: C[4], delay, g: C[3] });
    if (k !== 'water') this.#ridge(at, { wall: 1, r: len - h * .5, w: w * .72, yaw, h: h * .66, n: even(w * .72 / (h * .17), 8, 50), life: run + .3, color: C[0], crest: C[1], foot: C[2], first: run, flick: C[4], delay: delay + .05, g: C[3] });
    const m = this.#n(len * w * .55), D = rgb(C[0]), E = rgb(k === 'fire' ? '#ffe07a' : C[1]); for (let i = 0; i < m; i++) { const z = Math.random() * len; put(rand(-.5, .5) * w, z, Y); const y = this.groundAt(Y.x, Y.z) + h * rand(.2, .8), t = delay + z / len * run; if (k === 'water') this.#spark(Y.x, y, Y.z, s * 4 + rand(-1.5, 1.5), rand(1.5, 4), c * 4 + rand(-1.5, 1.5), rand(.35, .6), D, .08, E, .24, 13, 1.2, 4, t); else if (k === 'fire') this.#spark(Y.x, y, Y.z, s * 2 + rand(-.5, .5), rand(.8, 2.4), c * 2 + rand(-.5, .5), rand(.35, .7), D, .09, E, .26, -1.5, 1.6, 1, t); else this.#spark(Y.x, y, Y.z, s * 8, rand(0, 1.5), c * 8, rand(.2, .32), D, .05, E, .7, 0, 4, 0, t); }
    if (k === 'fire') for (let z = h; z < len; z += h * 1.7) { put(rand(-.2, .2) * w, z, Y); this.decal({ at: Y, r: w * .42, kind: 'scorch', life: 2.4, yaw: Math.random() * 6, delay: delay + z / len * run }); }
  }
  #crack(a, b, life, C, G, w, jag, seed, n, fork, side, grow, late, delay) {
    const P = this.p.crack, d = P.d; let i = P.take(delay, life + late); d[i++] = a.x; d[i++] = 0; d[i++] = a.z; d[i++] = this.t + delay; d[i++] = b.x; d[i++] = 0; d[i++] = b.z; d[i++] = life; d[i++] = C[0]; d[i++] = C[1]; d[i++] = C[2]; d[i++] = w; d[i++] = G ? G[0] * 2.4 : 0; d[i++] = G ? G[1] * 2.4 : 0; d[i++] = G ? G[2] * 2.4 : 0; d[i++] = jag; d[i++] = seed; d[i++] = n; d[i++] = fork; d[i++] = side; d[i++] = grow; d[i++] = G ? 1 : 0; d[i++] = late; d[i] = 0;
  }
  crack(o) {
    const at = o.at, C = rgb(o.color || '#3a2a33'), G = o.glow ? rgb(o.glow === true ? '#ffb02e' : o.glow) : null, life = o.life ?? 1.6, delay = o.delay || 0, many = o.r > 0, len = many ? o.r : o.len ?? 5, w = o.w ?? .1 + len * .022, grow = o.grow ?? clamp(len / 32, .1, .4), m = many ? Math.max(4, Math.round(5 + len * .4)) : 1, a0 = many ? Math.random() * TAU : o.yaw || 0;
    for (let k = 0; k < m; k++) { const a = a0 + (k + (many ? rand(-.25, .25) : 0)) / m * TAU, l = len * (many ? rand(.65, 1.05) : 1), seed = Math.random() * 1e4 | 0, n = 14, forks = o.forks ?? Math.min(6, Math.max(many ? 1 : 2, Math.round(l * .55))); X.set(at.x, 0, at.z); Y.set(at.x + Math.sin(a) * l, 0, at.z + Math.cos(a) * l); this.#crack(X, Y, life, C, G, w, 1.5, seed, n, 0, 0, grow, 0, delay); for (let i = 0; i < forks; i++) { const j = clamp(Math.round((i + 1) / (forks + 1) * 13 + rand(-1, 1)), 2, 12); this.#crack(X, Y, life - grow * j / 14, C, G, w, 1.5, seed, 5 + (Math.random() * 3 | 0), j, i % 2 ? 1 : -1, grow * .7, grow * j / 15, delay); } }
  }
  spikes(o) {
    const k = GROWN[o.kind] ? o.kind : 'rock', K = GROWN[k], at = o.at, yaw = o.yaw || 0, h = o.h ?? 1.6, stand = o.life ?? 1.1, delay = o.delay || 0, v = o.speed ?? 20, A = rgb(o.color || K[0]), B = rgb(o.glow || o.core || K[1]), mb = o.glow ? .3 : K[3], R = o.w ?? h * K[4], area = o.r > 0, len = o.len ?? 6, n = o.n ?? (area ? clamp(Math.round(o.r * o.r * 1.5 / Math.max(.35, R)) , 5, 40) : clamp(Math.round(len / (R * 1.5)), 3, 26));
    for (let i = 0; i < n; i++) {
      let x, z, t, y2, le, f; if (area) { const q = Math.sqrt((i + .4) / n) * o.r, a = i * 2.39996 + yaw; x = at.x + Math.sin(a) * q; z = at.z + Math.cos(a) * q; t = q / v; y2 = a; le = .12 + .42 * q / o.r; f = 1.12 - .5 * q / o.r; } else { f = (i + .6) / n; const s = (i % 2 ? 1 : -1) * R * rand(.15, .65), q = f * len; x = at.x + Math.sin(yaw) * q + Math.cos(yaw) * s; z = at.z + Math.cos(yaw) * q - Math.sin(yaw) * s; t = q / v; y2 = yaw + (i % 2 ? .5 : -.5) * Math.random(); le = rand(.15, .4); f = .62 + .5 * f; }
      if (o.lean !== undefined) le = o.lean; const hh = h * f * rand(.82, 1.14); this.#grown(k, x, 0, z, delay + t, stand + Math.random() * .12, hh, R * rand(.85, 1.2) * (.6 + .4 * f), y2, le, A, K[2], B, mb);
      if (i % 2 === 0 || this.q > 2) { Y.set(x, this.groundAt(x, z) + .1, z); if (k === 'rock' || k === 'wood') this.puff({ at: Y, n: 2, color: o.dust || '#d9c3a0', size: h * .17, up: .9, spread: R, life: .5, delay: delay + t }); this.shards({ at: Y, n: 3, colors: k === 'rock' ? [o.color || K[0], '#d9c3a0'] : k === 'wood' ? ['#6e4030', '#e2b67c'] : [K[1], o.color || K[0]], gem: k === 'ice' || k === 'crystal', speed: 3, up: 4.5, size: h * .09, r: R, life: .7, delay: delay + t }); }
    }
  }
  decal(o) {
    const k = { scorch: 0, frost: 1, crater: 2, puddle: 3, glyph: 4 }[o.kind] ?? 0, def = [['#1c1420', '#3d2a2c'], ['#cdeaff', '#8cc8fb'], ['#2a2030', '#4b3b48'], ['#2f8dff', '#bfe6ff'], ['#ffd36a', '#fff6d0']][k], C = rgb(o.color || def[0]), D = rgb(o.color2 || def[1]), P = this.p.decal, d = P.d, life = o.life ?? 6, delay = o.delay || 0, g = k === 4 ? 1.8 : 1, r = o.r ?? 1.5;
    let i = P.take(delay, life); d[i++] = o.at.x; d[i++] = o.at.y; d[i++] = o.at.z; d[i++] = this.t + delay; d[i++] = r; d[i++] = o.yaw ?? Math.random() * TAU; d[i++] = life; d[i++] = k; d[i++] = C[0] * g; d[i++] = C[1] * g; d[i++] = C[2] * g; d[i++] = Math.random() * 1000 | 0; d[i++] = D[0] * g; d[i++] = D[1] * g; d[i++] = D[2] * g; d[i++] = o.flat ? 1 : 0;
    if (k === 2) { const A = rgb(o.rock || '#8c7d78'), B = rgb('#b7a58f'), m = Math.round(clamp(r * 5, 7, 16)); for (let j = 0; j < m; j++) { const a = (j + rand(-.3, .3)) / m * TAU, q = r * rand(.72, .92), h = r * rand(.2, .36); this.#grown('rock', o.at.x + Math.sin(a) * q, 0, o.at.z + Math.cos(a) * q, delay, life - .5, h, h * .95, a, rand(.7, 1.05), A, 1, B, 1, .09, .4); } }
  }
  warn(o) {
    const k = o.circle !== undefined ? 0 : o.arc !== undefined ? 1 : o.line !== undefined ? 2 : 3, num = (v, d) => typeof v === 'number' ? v : d, r = k === 0 ? num(o.circle, o.r ?? 2) : k === 1 ? o.r ?? 3 : k === 2 ? num(o.line, o.r ?? o.len ?? 6) : num(o.ring, o.r ?? 3), w = k === 1 ? num(o.arc, 90) * RAD / 2 : o.w ?? 1.6, time = o.time ?? .8, hold = o.hold || 0, all = time + (hold ? hold : .14), P = this.p.warn, d = P.d, h = { i: -1 }, C = rgb(o.color || '#ff3b30'), t = this.t;
    let i = P.take(0, all, h); const s = i; d[i++] = o.at.x; d[i++] = o.at.y; d[i++] = o.at.z; d[i++] = t; d[i++] = k; d[i++] = r; d[i++] = w; d[i++] = time; d[i++] = o.yaw || 0; d[i++] = hold; d[i++] = t + all; d[i++] = k === 1 ? o.r0 || 0 : 0; d[i++] = C[0] * 1.1; d[i++] = C[1] * 1.1; d[i++] = C[2] * 1.1; d[i++] = o.flat ? 1 : 0;
    return { get alive() { return h.i >= 0; }, stop: () => { if (h.i < 0) return; const e = Math.min(P.end[h.i], this.t + .08); P.end[h.i] = e; d[s + 10] = e; P.touch(h.i); }, move: (at, yaw) => { if (h.i < 0) return; if (at) { d[s] = at.x; d[s + 1] = at.y; d[s + 2] = at.z; } if (yaw !== undefined) d[s + 8] = yaw; P.touch(h.i); } };
  }

  // ---- light and force
  bolt(o) {
    const C = rgb(o.color || '#ffd21f'), K = rgb(o.core || '#ffffff'), P = this.p.bolt, d = P.d, life = o.life ?? .22, delay = o.delay || 0, a = o.from, b = o.to, seed = Math.random() * 1e4 | 0, len = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), n = o.n || clamp(Math.round(len / .55), 4, 14), forks = n < 14 ? 0 : o.forks ?? 2, w = o.w ?? .1;
    for (let f = 0; f <= (n < 14 ? 0 : forks); f++) { let i = P.take(delay, life); d[i++] = a.x; d[i++] = a.y; d[i++] = a.z; d[i++] = this.t + delay; d[i++] = b.x; d[i++] = b.y; d[i++] = b.z; d[i++] = life; d[i++] = C[0] * 1.5; d[i++] = C[1] * 1.5; d[i++] = C[2] * 1.5; d[i++] = w; d[i++] = K[0] * 3; d[i++] = K[1] * 3; d[i++] = K[2] * 3; d[i++] = o.jag ?? 1; d[i++] = seed; d[i++] = f ? 5 : n; d[i++] = f ? clamp(Math.round(f / (forks + 1) * 13 + rand(-1.5, 1.5)), 2, 12) : 0; d[i] = f % 2 ? 1 : -1; }
  }
  strike(o) {
    const at = o.at, r = o.r ?? 1.6, h = o.h ?? 11, color = o.color || '#ffd21f', core = o.core, delay = o.delay || 0, up = at.clone(); up.x += rand(-.14, .14) * h; up.y += h; up.z += rand(-.14, .14) * h; this.bolt({ from: up, to: at, color, core, w: .1 + r * .1, life: .3, forks: 4, jag: 1.15, delay });
    const p = at.clone(); p.y += .25; this.#star(p, { color, core: core || '#ffffff', n: 16, short: .5, wide: .1, open: .2, life: .22, size: r * 1.15, inner: .7, delay }); this.ring({ at, r: r * 1.35, color, life: .34, kind: 'glow', delay }); this.decal({ at, r: r * .8, kind: 'scorch', life: 3, delay }); this.shards({ at: p, n: 9, colors: ['#3d2a2c', '#6a5548', color], speed: 5, up: 5, size: .16, delay });
    for (let i = 0; i < 4; i++) { const a = (i + Math.random() * .7) / 4 * TAU, q = r * rand(1, 1.6); Y.set(at.x + Math.sin(a) * q, 0, at.z + Math.cos(a) * q); Y.y = this.groundAt(Y.x, Y.z) + .12; this.bolt({ from: p, to: Y, color, core, w: .055, life: .2, n: 6, jag: 1.5, delay: delay + .03 }); } if (!delay) this.light({ at: p, color, power: 2.4, r: r * 6, life: .25 });
  }
  #column(at, ax, ay, az, end, C, r, K, beam, grow, fade, alpha, delay, own) {
    const P = this.p.column, d = P.d; let i = P.take(delay, end, own); const s = i; d[i++] = at.x; d[i++] = at.y; d[i++] = at.z; d[i++] = this.t + delay; d[i++] = ax; d[i++] = ay; d[i++] = az; d[i++] = this.t + delay + end; d[i++] = C[0] * 1.35; d[i++] = C[1] * 1.35; d[i++] = C[2] * 1.35; d[i++] = r; d[i++] = K[0] * 2.4; d[i++] = K[1] * 2.4; d[i++] = K[2] * 2.4; d[i++] = beam; d[i++] = Math.random() * 1000 | 0; d[i++] = grow; d[i++] = fade; d[i++] = alpha; return s;
  }
  pillar(o) {
    const at = o.at, r = o.r ?? .8, h = o.h ?? 9, life = o.life ?? .6, color = o.color || '#ffc83d', core = o.core || '#fffbe0', delay = o.delay || 0; this.#column(at, 0, h, 0, life, rgb(color), r, rgb(core), 0, .07, life * .42, .5, delay);
    this.ring({ at, r: r * 2.1, color, core, life: Math.min(.5, life), kind: 'glow', delay }); this.#sparks(at, 8 + r * 4, { speed: 3, up: 5, life: life * .9, color, core, w: .06, len: .5, grav: 2, drag: 1.5, r: r * .8, delay }); if (!delay) this.light({ at, color, power: 1.6, r: r * 9 + 3, life: Math.min(.5, life) });
  }
  boom(o) {
    const at = o.at, r = o.r ?? 2.5, life = o.life ?? .6, delay = o.delay || 0, k = o.kind || 'fire', T = { fire: ['#ff8a1f', '#3a2838', '#ffe89a', .3, 1], void: ['#a22fff', '#160b2b', '#f3c8ff', .3, 1], light: ['#ffc83d', '#fff1c4', '#fffbe0', .3, 1], water: ['#2f8dff', '#bfe6ff', '#f2fbff', .6, .6], ice: ['#6fc4ff', '#dff3ff', '#f4fcff', .4, .6] }[k] || ['#ff8a1f', '#3a2838', '#ffe89a', .3, 1];
    const color = o.color || T[0], c2 = o.color2 || T[1], core = o.core || T[2], C = rgb(color), D = rgb(c2), K = rgb(core), n = this.#n(clamp(8 + r * 3.4, 9, 26)), y = this.groundAt(at.x, at.z), low = at.y - y < r;
    this.#star(at, { color, core, n: 18, short: .66, wide: .16, open: .18, life: .2, size: r * 1.35, inner: .74, delay });
    for (let i = 0; i < n; i++) { const v = this.#dir(null, 1), f = i / n, s = r * rand(1.6, 4.4) * (.5 + f), q = r * (.5 - .26 * f) * rand(.75, 1.2), hot = i % 3 === 0; this.#lump(at.x + v.x * r * .16, at.y + v.y * r * .14, at.z + v.z * r * .16, v.x * s, v.y * s * .9 + .4, v.z * s, life * rand(.7, 1.2), hot ? K : C, hot ? .2 : T[3], D, T[4], q, r * .35, hot ? 1.9 : 1.55, delay + f * .035); }
    this.shards({ at, n: 8 + r * 4, colors: [color, c2, core], speed: r * 3.6, up: 4 + r, size: .1 + r * .05, life: life * 1.7, r: r * .2, delay }); this.#sparks(at, 8 + r * 3, { speed: r * 6, life: .34, color, core, w: .035 + r * .012, len: .4 + r * .22, grav: 8, delay });
    if (low) { this.ring({ at, r: r * 1.45, color, core, life: .4, kind: k === 'water' ? 'water' : 'glow', delay }); if (k === 'fire' || k === 'void') this.decal({ at, r: r * .85, kind: 'scorch', life: 3.5, color: k === 'void' ? '#12081f' : undefined, color2: k === 'void' ? '#3a1a5c' : undefined, delay }); } if (!delay) this.light({ at, color, power: 1 + r * .7, r: r * 5, life: .32 });
  }
  puff(o) {
    const at = o.at, n = this.#n(o.n ?? 6), C = rgb(o.color || '#e8d8bd'), D = [C[0] * .72, C[1] * .7, C[2] * .76], s = o.size ?? .4, life = o.life ?? .7, up = o.up ?? 1, sp = o.spread ?? .5, dir = o.dir ?? null, v = o.speed ?? sp * 3.2;
    for (let i = 0; i < n; i++) { const q = this.#dir(dir, dir === null ? 1 : .6); this.#lump(at.x + q.x * sp * .4, at.y + Math.max(0, q.y) * sp * .3, at.z + q.z * sp * .4, q.x * v, q.y * v * .4, q.z * v, life * rand(.7, 1.2), C, 1, D, 1, s * rand(.6, 1.25), up * rand(.6, 1.1), 1.8, (o.delay || 0) + Math.random() * .03); }
  }
  light(o) { this.lights.add(o); }
  num(o) { this.nums.show(o); }
  trail(o) { return this.trails.add(o); }
  ghost(obj, o) { this.ghosts.add(obj, o); }

  // ---- things that stay
  #live(name, o, r, h, color, core, e1, e2, g1, g2) {
    const P = this.p[name], d = P.d, l = new Live(this, P, o, 6, .28), s = P.take(0, l.life, l), C = rgb(o.color || color), K = rgb(o.core || core); let i = s;
    d[i++] = l.pos.x; d[i++] = l.pos.y; d[i++] = l.pos.z; d[i++] = this.t; d[i++] = o.r ?? r; d[i++] = o.h ?? h; d[i++] = this.t + l.life; d[i++] = Math.random() * 1000 | 0; d[i++] = C[0] * g1; d[i++] = C[1] * g1; d[i++] = C[2] * g1; d[i++] = o.speed ?? e1; d[i++] = K[0] * g2; d[i++] = K[1] * g2; d[i++] = K[2] * g2; d[i++] = o.alpha ?? e2; return l;
  }
  flame(o) { return this.#live('flame', o, .45, 1.3, '#ff7a1c', '#ffe07a', 1, 1, 1.35, 1.9); }
  swirl(o) { return this.#live('swirl', o, 1.3, 3, '#7fe8c8', '#ffffff', 1, .8, 1, 1.35); }
  orb(o) { return this.#live('orb', o, .35, 0, '#ffc83d', '#fffbe0', 1, 1, 1.4, 2.4); }
  aura(o) { return this.#live('aura', o, 1, 1.6, '#ffc83d', '#fffbe0', 1, 1, 1.35, 1.9); }
  beam(o) {
    const a = o.from, b = o.to, l = new Live(this, this.p.column, { at: a, life: o.life }, 7, .16), P = this.p.column, d = P.d; this.#column(a, b.x - a.x, b.y - a.y, b.z - a.z, l.life, rgb(o.color || '#ff4d8d'), o.w ?? .3, rgb(o.core || '#fff4fa'), 1, .06, .16, .5, 0, l);
    l.set = (from, to) => { if (l.i < 0) return; const s = l.i * P.s; if (from) l.pos.copy(from); d[s + 4] = to.x - l.pos.x; d[s + 5] = to.y - l.pos.y; d[s + 6] = to.z - l.pos.z; P.touch(l.i); }; return l;
  }

  /** shows everything once in a tiny hidden picture, so that no shader has to be built while playing */
  warm(renderer, camera = this.camera) {
    const at = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld), rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }), old = renderer.getRenderTarget(), to = at.clone(); at.y -= 300; to.set(at.x, at.y + 2, at.z);
    this.slash({ at }); this.hit({ at }); this.shards({ at }); this.ring({ at }); this.crack({ at, len: 3 }); for (const kind of ['rock', 'ice', 'wood']) this.spikes({ at, len: 1, kind }); this.bolt({ from: at, to }); this.pillar({ at }); this.puff({ at }); const live = [this.flame({ at }), this.swirl({ at }), this.orb({ at }), this.aura({ at }), this.beam({ from: at, to })]; this.trail({ base: () => at, tip: () => to }); this.decal({ at }); this.num({ at, text: '1' }); this.warn({ circle: 1, at });
    const bone = new THREE.Bone(), g = new THREE.BoxGeometry(), n = g.attributes.position.count, sk = new THREE.SkinnedMesh(g); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Array(n * 4).fill(0), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Array(n).fill([1, 0, 0, 0]).flat(), 4)); sk.add(bone); sk.bind(new THREE.Skeleton([bone])); sk.position.copy(at); this.ghost(sk); this.ghost(new THREE.Mesh(g));
    this.update(.01); renderer.setRenderTarget(rt); renderer.render(this.scene, camera); renderer.setRenderTarget(old); rt.dispose(); for (const l of live) l.stop(); this.clear();
  }
}
