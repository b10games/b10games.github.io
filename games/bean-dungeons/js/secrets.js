// The secret cave. One arena in every dungeon (and the Infinity arena) has a cracked wall with faintly glowing
// cracks: hit it four times and it breaks, opening a short tunnel to a hidden cave with three treasure chests.
// The two small chests open when you walk up to them; the big one is locked and needs a key. Once the cave is
// found, elite peas, golden peas and bosses can drop the key (and if none comes, the last pea of a wave will).
// The leader decides everything (hits, chests, keys); every player draws the same wall, cave and chests.
import { THREE, T, G, clamp, rand, TAU, rng, rockGeo, tint, place, merge, fxLayer, toonGradient, wrapAngle } from './engine.js';
import { colorRock } from './maps.js';
import { $ } from './ui.js';

export const WALL_HITS = 4;
const GOLDC = ['#fff6c0', '#ffd23f', '#ff9a1a'];
const OPEN_R = 1.15;       // how close you walk to a chest (from its edge) to open it
const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? clamp(((px - ax) * dx + (pz - az) * dz) / L, 0, 1) : 0; return [Math.hypot(px - ax - dx * t, pz - az - dz * t), ax + dx * t, az + dz * t]; };

// rock with glowing cracks (cell edges of a 3D pattern) that glow brighter with every hit
function crackMat(col) {
  const m = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: toonGradient() });
  const U = { uCrack: { value: 0 }, uGlow: { value: new THREE.Color(col) }, uT: { value: 0 } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vCP; uniform float uCrack; uniform vec3 uGlow; uniform float uT;
vec3 crH(vec3 p) { p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
float crE(vec3 x) {
  vec3 n = floor(x), f = fract(x); float d1 = 8.0, d2 = 8.0;
  for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec3 g = vec3(float(i), float(j), float(k)); vec3 r = g + crH(n + g) - f; float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return sqrt(d2) - sqrt(d1);
}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float e = crE(vCP * 1.7); float w = 0.05 + 0.08 * uCrack; float c = 1.0 - smoothstep(w * 0.35, w, e);
    totalEmissiveRadiance += uGlow * c * (0.7 + 2.2 * uCrack) * (0.78 + 0.22 * sin(uT * 4.0 + vCP.y * 3.0));
    diffuseColor.rgb *= 1.0 - c * 0.55; }`);
  };
  m.customProgramCacheKey = () => 'crackwall';
  m.userData.U = U;
  return m;
}

// a treasure chest: a box with metal bands and a lock plate, and a rounded lid on a hinge at the back.
// big: purple and gold, bigger, with gems and a padlock that hangs on it until somebody brings a key
function chestMesh(big) {
  const s = big ? 1.25 : 0.82, w = 1.3 * s, h = 0.62 * s, d = 0.85 * s;
  const wood = big ? '#7a3aa0' : '#9a6332', dark = big ? '#3e1752' : '#5a3418', trim = big ? '#ffd23f' : '#aab2be';
  const ni = g => g.index ? g.toNonIndexed() : g;
  const root = new THREE.Group();
  const body = [tint(place(ni(new THREE.BoxGeometry(w, h, d)), 0, h / 2, 0), wood), tint(place(ni(new THREE.BoxGeometry(w * 1.04, h * 0.1, d * 1.04)), 0, h * 0.05, 0), dark)];
  for (const x of [-w * 0.32, w * 0.32]) body.push(tint(place(ni(new THREE.BoxGeometry(w * 0.08, h * 1.02, d * 1.05)), x, h / 2, 0), trim));
  for (const x of [-w * 0.5, w * 0.5]) body.push(tint(place(ni(new THREE.BoxGeometry(0.07 * s, h * 1.04, d * 1.06)), x, h / 2, 0), trim));
  body.push(tint(place(ni(new THREE.BoxGeometry(w * 0.18, h * 0.34, 0.06)), 0, h * 0.76, d / 2 + 0.03), trim));
  body.push(tint(place(ni(new THREE.BoxGeometry(w * 0.045, h * 0.14, 0.03)), 0, h * 0.71, d / 2 + 0.065), '#1a1208'));
  const bm = new THREE.Mesh(merge(body), T('#ffffff', { vc: true })); bm.castShadow = true; bm.receiveShadow = true; root.add(bm);
  // inside: dark, with a heap of gold that shows when the lid opens
  const gold = new THREE.Mesh(merge([tint(place(ni(new THREE.SphereGeometry(w * 0.42, 10, 5, 0, TAU, 0, Math.PI / 2)), 0, h * 0.86, 0, 0, 0, 0, 1, 0.32, d / w * 1.05), '#ffcf3a')]), T('#ffffff', { vc: true, emissive: '#ff9a10', emissiveIntensity: 0.45 }));
  root.add(gold);
  const hinge = new THREE.Group(); hinge.position.set(0, h, -d / 2); root.add(hinge);
  const lid = [tint(place(ni(new THREE.CylinderGeometry(d / 2, d / 2, w, 14, 1, false, 0, Math.PI)), 0, 0, d / 2, 0, 0, Math.PI / 2), wood),
    tint(place(ni(new THREE.BoxGeometry(w, 0.03, d)), 0, 0.015, d / 2), dark)];
  for (const x of [-w * 0.32, w * 0.32]) lid.push(tint(place(ni(new THREE.CylinderGeometry(d / 2 * 1.05, d / 2 * 1.05, w * 0.08, 14, 1, false, 0, Math.PI)), x, 0, d / 2, 0, 0, Math.PI / 2), trim));
  if (big) {
    lid.push(tint(place(ni(new THREE.BoxGeometry(w * 0.22, 0.1, 0.12)), 0, d * 0.5, d / 2), trim));
    lid.push(tint(place(ni(new THREE.ConeGeometry(0.1 * s, 0.22 * s, 4)), 0, d * 0.5 + 0.16 * s, d / 2, 0, Math.PI / 4, 0), trim));
  }
  const lm = new THREE.Mesh(merge(lid), T('#ffffff', { vc: true })); lm.castShadow = true; hinge.add(lm);
  let gems = null, lock = null;
  if (big) {
    gems = new THREE.Mesh(merge([-0.28, 0, 0.28].map((x, i) => tint(place(ni(new THREE.OctahedronGeometry(0.075 * s)), x * w, d * 0.36, d * 0.95, 0, 0, 0, 1, 1.3, 0.6), ['#4ae8ff', '#ff4ad8', '#7dff8a'][i]))), G('#ffffff', { vc: true }));
    hinge.add(gems);
    // the padlock: a gold body with a shackle, hanging in front
    lock = new THREE.Group(); lock.position.set(0, h * 0.62, d / 2 + 0.1);
    const lb = new THREE.Mesh(merge([tint(place(ni(new THREE.BoxGeometry(0.26 * s, 0.22 * s, 0.1 * s)), 0, -0.1 * s, 0), '#ffd23f'), tint(place(ni(new THREE.BoxGeometry(0.05 * s, 0.09 * s, 0.02)), 0, -0.12 * s, 0.06 * s), '#3a2200')]), G('#ffffff', { vc: true }));
    const sh = new THREE.Mesh(tint(ni(new THREE.TorusGeometry(0.09 * s, 0.025 * s, 6, 14, Math.PI)), '#ffe07a'), G('#ffffff', { vc: true }));
    lock.add(lb, sh); root.add(lock);
  }
  return { root, hinge, gold, gems, lock, w, h, d };
}

// a gold key that glows
function keyMesh() {
  const ni = g => g.index ? g.toNonIndexed() : g, c = '#ffd23f';
  const g = merge([tint(ni(new THREE.TorusGeometry(0.16, 0.05, 6, 16)), c), tint(place(ni(new THREE.BoxGeometry(0.06, 0.48, 0.06)), 0, -0.38, 0), c),
    tint(place(ni(new THREE.BoxGeometry(0.14, 0.05, 0.06)), 0.07, -0.52, 0), c), tint(place(ni(new THREE.BoxGeometry(0.1, 0.05, 0.06)), 0.05, -0.42, 0), c),
    tint(place(ni(new THREE.OctahedronGeometry(0.07)), 0, 0, 0), '#4ae8ff')]);
  const m = new THREE.Mesh(g, G('#ffffff', { vc: true })); m.scale.setScalar(2.4); fxLayer(m);
  return m;
}

export class Secrets {
  constructor(g) {
    this.g = g; this.S = g.map.secret || null; this.view = (g.stage.mapView && g.stage.mapView.secret) || null;
    this.open = false; this.hits = 0; this.keys = 0; this.keyP = 0; this.lastKill = null; this.t = 0; this.cool = 0; this.lockT = 0; this.shakeL = 0; this.hinted = false; this.sparkT = 0;
    this.pc = new Map(); this.chests = []; this.rocks = []; this.flying = []; this.breakT = 0;
    if (!this.S) return;
    this.gate = g.map.gates[this.S.gate];
    this.grp = new THREE.Group(); g.stage.scene.add(this.grp);
    this.buildWall(); this.buildChests();
  }
  // ---------- the wall and the chests ----------
  buildWall() {
    const S = this.S, Gt = this.gate, th = this.g.map.th, R = rng(this.g.map.seed * 97 + 3), ux = -S.dz, uz = S.dx, half = Gt.half + 0.2;
    this.mat = crackMat(th.glow[0]); this.wall = new THREE.Group(); this.grp.add(this.wall);
    const put = (o, back, r, sq) => {
      const geo = rockGeo(r, (R() * 99999) | 0, 1, sq); colorRock(geo, th.rock[0], th.rock[1], th.rock[2], R, !!th.snow);
      const m = new THREE.Mesh(geo, this.mat); m.position.set(Gt.x + ux * o + S.dx * back, r * sq * 0.42, Gt.z + uz * o + S.dz * back); m.rotation.y = R() * TAU;
      m.castShadow = true; m.receiveShadow = true; this.wall.add(m);
      this.rocks.push({ m, x: m.position.x, y: m.position.y, z: m.position.z, vx: 0, vy: 0, vz: 0, sp: 0, r, j: 0 });
    };
    for (let k = 0; k < 5; k++) put(-half + (k + 0.5) * (2 * half / 5) + (R() - 0.5) * 0.3, (R() - 0.5) * 0.4, 0.95 + R() * 0.35, 1.1 + R() * 0.45);
    for (let k = 0; k < 3; k++) put(-half * 0.62 + k * half * 0.62 + (R() - 0.5) * 0.4, 1.05, 0.95 + R() * 0.3, 1.25 + R() * 0.4);
    this.mat.userData.U.uCrack.value = 0;
  }
  buildChests() {
    for (const c of this.S.chests) {
      const v = chestMesh(c.big); v.root.position.set(c.x, 0, c.z); v.root.rotation.y = c.yaw; v.root.visible = false; this.grp.add(v.root);
      v.gold.visible = false;
      this.chests.push({ ...c, v, open: false, k: 0, shown: false });
    }
  }
  get locked() { return this.chests.some(c => c.big && !c.open); }
  needKey() { return !!this.S && this.open && this.keys === 0 && this.locked; }
  // ---------- your own swings (every machine): close enough and facing the wall? ----------
  swing(P) {
    if (!this.S || this.open || this.cool > 0 || !P.alive || this.g.spec) return;
    const Gt = this.gate, [d, qx, qz] = segDist(P.x, P.z, Gt.ax, Gt.az, Gt.bx, Gt.bz), W = P.W || {};
    if (d > (W.ranged ? 8 : (W.range || 2) + 1.3)) return;
    if (d > 1.3 && Math.abs(wrapAngle(Math.atan2(qx - P.x, qz - P.z) - P.yaw)) > 1.2) return;
    this.cool = 0.2;
    this.hitFx(qx, qz, true);
    if (this.g.host) this.hostHit(this.g.me); else if (this.g.net && this.g.net.active) this.g.net.send({ t: 'crack' });
  }
  // ---------- leader ----------
  hostHit(pid) {
    if (!this.S || this.open || !this.g.sim) return;
    const P = this.g.sim.P.get(pid), Gt = this.gate; if (!P || !P.alive) return;
    if (segDist(P.x, P.z, Gt.ax, Gt.az, Gt.bx, Gt.bz)[0] > 9.5) return;
    const now = performance.now() / 1000; if (now - (this.pc.get(pid) ?? -9) < 0.18) return; this.pc.set(pid, now);
    this.hits++;
    if (this.hits >= WALL_HITS) this.g.emit('secret', { pid }); else this.g.emit('crack', { n: this.hits, pid });
  }
  // a pea died (leader): keys only drop while one is needed
  onKill(d) {
    if (!this.S) return;
    this.lastKill = { x: d.x, z: d.z, pid: d.pid };
    if (!this.needKey()) return;
    const p = d.boss || d.gold ? 1 : d.elite ? 0.4 : 0;
    if (p > 0 && Math.random() < p) this.dropKey(d.x, d.z, d.pid);
  }
  // a wave is done (leader): no key for a while? the wave's last pea had one
  onWave() {
    if (!this.needKey()) { this.keyP = 0; return; }
    this.keyP += 0.34;
    if (this.lastKill && Math.random() < this.keyP) this.dropKey(this.lastKill.x, this.lastKill.z, this.lastKill.pid);
  }
  dropKey(x, z, pid) { this.keyP = 0; this.g.emit('key', { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, n: this.keys + 1, pid: pid || this.g.me }); }
  // chests open when somebody walks up to them (the big one only with a key)
  hostStep() {
    if (!this.S || !this.open || !this.g.sim) return;
    const sim = this.g.sim;
    for (let i = 0; i < this.chests.length; i++) {
      const c = this.chests[i]; if (c.open) continue;
      let who = null; for (const p of sim.P.values()) if (p.alive && Math.hypot(p.x - c.x, p.z - c.z) < c.r + OPEN_R) { who = p; break; }
      if (!who || (c.big && this.keys <= 0)) continue;
      c.open = true; if (c.big) this.keys--;
      this.g.emit('chest', { i, keys: this.keys, pid: who.id });
      const w = Math.max(1, sim.wave), k = (sim.mode === 'infinity' ? 1.2 : sim.D.coin) * sim.S.coin * sim.S.reward;
      sim.giveCoins(Math.round((c.big ? 90 + 10 * w : 30 + 4 * w) * k));
      sim.dropLoot({ chest: c.big ? 2 : 1 });
    }
  }
  // ---------- what happened (every machine) ----------
  onEvent(t, d) {
    if (!this.S) return;
    const me = this.g.me;
    if (t === 'crack') {
      this.hits = Math.max(this.hits, d.n | 0);
      if (d.pid !== me) { const P = d.pid === me ? this.g.local : this.g.remotes.get(d.pid), Gt = this.gate; const q = P ? segDist(P.x, P.z, Gt.ax, Gt.az, Gt.bx, Gt.bz) : [0, Gt.x, Gt.z]; this.hitFx(q[1], q[2], false); }
    } else if (t === 'secret') this.reveal(d.pid);
    else if (t === 'chest') this.openChest(d.i | 0, d);
    else if (t === 'key') this.gotKey(d);
  }
  hitFx(x, z, mine) {
    const g = this.g, fx = g.fx, th = g.map.th, n = this.hits + (mine ? 1 : 0);
    fx.burst('dust', x, 0.4, z, { n: 10, scale: 1.4 }); fx.burst('debris', x, 0.6, z, { n: 7 }); fx.burst('sparks', x, 1, z, { n: 10, cols: [th.glow[0], '#ffffff', th.glow[1] || th.glow[0]] });
    fx.light({ x, z, col: th.glow[0], i: 3 + n, d: 7, dur: 0.25 });
    fx.num(x, 2.6, z, n >= WALL_HITS - 1 ? 'CRACK!!' : 'CRACK!', 'block');
    g.sfx('wallhit', x, z, 0.9);
    if (mine) { g.shake(0.25, x, z, true); g.hitstop(0.05); }
    for (const k of this.rocks) k.j = 1;      // the whole pile shudders
  }
  // the wall breaks: the rocks tumble into the tunnel and sink away, and the cave appears behind the dust
  reveal(pid, quiet) {
    if (this.open) return;
    const g = this.g, S = this.S, Gt = this.gate; this.open = true; this.hits = WALL_HITS;
    Gt.closed = false; Gt.k = 0;
    if (this.view) { this.view.grp.visible = true; g.stage.anchors.push(...this.view.anchors); }
    for (const c of this.chests) c.v.root.visible = true;
    if (!g.spec) g.tally.secrets = (g.tally.secrets || 0) + 1;
    if (quiet) { this.wall.visible = false; return; }
    const ux = -S.dz, uz = S.dx;
    for (const k of this.rocks) { const a = rand(-0.7, 0.7); k.vx = S.dx * rand(3, 7) + ux * a * 4; k.vz = S.dz * rand(3, 7) + uz * a * 4; k.vy = rand(3, 7); k.sp = rand(-7, 7); }
    this.breakT = 1.7;
    const fx = g.fx, th = g.map.th, x = Gt.x, z = Gt.z;
    fx.burst('dust', x, 0.5, z, { n: 36, scale: 2.4 }); fx.burst('debris', x, 0.8, z, { n: 26, scale: 1.4 });
    fx.burst('magic', x, 1, z, { cols: [th.glow[0], '#ffffff', ...GOLDC], n: 30 });
    fx.ring({ x, z, r0: 0.5, r1: 5, dur: 0.55, cols: [th.glow[0], '#ffffff', th.glow[0]] });
    fx.light({ x, z, col: th.glow[0], i: 9, d: 12, dur: 0.7 });
    g.sfx('wallbreak', x, z, 1); g.shake(0.6, x, z, pid === g.me); if (pid === g.me) g.hitstop(0.09);
    g.ui.announce('SECRET ROOM!', 'A hidden cave with treasure chests', 'clear');
    const who = pid === g.me ? null : (g.remotes.get(pid) || {}).name;
    if (who) g.ui.toast(`${who} found a secret room!`);
  }
  openChest(i, d, quiet) {
    const c = this.chests[i]; if (!c) return;
    c.open = true; if (d && typeof d.keys === 'number') this.keys = Math.max(0, d.keys | 0);
    if (c.shown) return; c.shown = true; c.k = quiet ? 1 : 0.0001; c.v.gold.visible = true;
    if (c.v.lock) c.v.lock.visible = false;
    if (quiet) { c.v.hinge.rotation.x = -1.95; return; }
    const g = this.g, fx = g.fx, x = c.x, z = c.z;
    if (!g.spec) { g.tally.chests = (g.tally.chests || 0) + 1; if (c.big) g.tally.big = (g.tally.big || 0) + 1; }
    fx.burst('coins', x, 0.9, z, { n: c.big ? 34 : 16, home: true }); fx.burst('magic', x, 1, z, { cols: GOLDC, n: c.big ? 34 : 16 });
    fx.ring({ x, z, r0: 0.3, r1: c.big ? 3.6 : 2.2, dur: 0.5, cols: GOLDC });
    fx.light({ x, z, col: '#ffd23f', i: c.big ? 9 : 6, d: c.big ? 11 : 8, dur: 0.8 });
    if (c.big) { fx.pillar({ x, z, r: 0.9, h: 9, dur: 1.2, col: '#ffd23f', rim: '#fff6c0' }); g.stage.punch(2); }
    fx.num(x, 2.4, z, c.big ? 'BIG TREASURE!' : 'TREASURE!', 'jackpot');
    g.sfx(c.big ? 'bigchest' : 'chest', x, z, 1);
    const who = d && d.pid !== g.me ? (g.remotes.get(d.pid) || {}).name : null;
    g.ui.toast(c.big ? (who ? `${who} opened the big chest!` : 'You opened the big chest!') : (who ? `${who} opened a chest!` : 'You opened a chest!'));
    this.keyHud();
  }
  gotKey(d) {
    this.keys = Math.max(0, d.n | 0);
    const g = this.g, m = keyMesh(); m.position.set(d.x, 0.8, d.z); g.stage.scene.add(m);
    const to = d.pid === g.me ? g.local : g.remotes.get(d.pid) || g.local;
    this.flying.push({ m, t: 0, x0: d.x, z0: d.z, to });
    g.fx.burst('magic', d.x, 0.9, d.z, { cols: GOLDC, n: 22 }); g.fx.ring({ x: d.x, z: d.z, r0: 0.3, r1: 2.4, dur: 0.45, cols: GOLDC });
    g.fx.light({ x: d.x, z: d.z, col: '#ffd23f', i: 6, d: 8, dur: 0.6 });
    g.sfx('key', d.x, d.z, 1);
    g.ui.announce('A KEY!', 'It opens the big chest in the secret room', 'clear');
    this.keyHud();
  }
  keyHud() {
    const el = $('runKeys'); if (!el) return;
    el.classList.toggle('on', this.keys > 0 && !!this.S); const n = $('runKeyN'); if (n) n.textContent = this.keys;
  }
  // ---------- every frame ----------
  update(dt, frozen) {
    if (!this.S) return;
    const g = this.g, U = this.mat.userData.U, me = g.local; this.t += dt; this.cool -= dt; this.lockT -= dt;
    U.uT.value = this.t; U.uCrack.value += ((this.open ? 1 : this.hits / (WALL_HITS - 1)) - U.uCrack.value) * Math.min(1, dt * 8);
    // the pile shudders when hit; after the break the rocks fly, tumble and sink into the floor
    for (const k of this.rocks) {
      if (this.breakT > 0) {
        k.vy -= 18 * dt; k.x += k.vx * dt; k.z += k.vz * dt; k.y += k.vy * dt; k.vx *= Math.exp(-1.2 * dt); k.vz *= Math.exp(-1.2 * dt);
        const fl = this.breakT < 0.8 ? -(0.8 - this.breakT) * 3 : 0; if (k.y < k.r * 0.4 + fl) { k.y = k.r * 0.4 + fl; k.vy = Math.abs(k.vy) * 0.3; k.sp *= 0.6; }
        k.m.position.set(k.x, k.y, k.z); k.m.rotation.x += k.sp * dt; k.m.rotation.z += k.sp * 0.7 * dt;
      } else if (k.j > 0) { k.j = Math.max(0, k.j - dt * 5); k.m.position.set(k.x + Math.sin(this.t * 70 + k.r * 9) * 0.07 * k.j, k.y, k.z + Math.cos(this.t * 63 + k.r * 7) * 0.07 * k.j); }
    }
    if (this.breakT > 0) { this.breakT -= dt; if (this.breakT <= 0) this.wall.visible = false; }
    // a few sparkles rise from the cracks while the wall stands (only when you are near)
    if (!this.open && !frozen && dt > 0) {
      const Gt = this.gate, near = Math.hypot(me.x - Gt.x, me.z - Gt.z);
      this.sparkT -= dt;
      if (near < 26 && this.sparkT <= 0) { this.sparkT = 0.35; const o = rand(-Gt.half, Gt.half); g.fx.burst('magic', Gt.x - this.S.dz * o, 0.4 + rand(0, 1.4), Gt.z + this.S.dx * o, { cols: [g.map.th.glow[0], '#ffffff'], n: 1 }); }
      // the first time you come close: what to do with it
      if (!this.hinted && near < 7.5 && !g.spec && g.state === 'play') { this.hinted = true; if ((g.app.save.d.stats.secrets | 0) < 3) g.ui.toast('A cracked wall! Hit it a few times to break it.'); }
    }
    // chests: the lid swings open; the big one's padlock bobs, and tells you when it is locked
    for (const c of this.chests) {
      const v = c.v;
      if (c.k > 0 && c.k < 1) { c.k = Math.min(1, c.k + dt * 1.8); const e = 1 - Math.pow(1 - c.k, 3); v.hinge.rotation.x = -1.95 * e - Math.sin(c.k * Math.PI) * 0.25; }
      if (v.lock && v.lock.visible) {
        v.lock.rotation.z = Math.sin(this.t * 2.2) * 0.12 + (this.shakeL > 0 ? Math.sin(this.t * 60) * 0.4 * this.shakeL : 0);
        const s = 1 + (this.keys > 0 ? 0.15 + 0.12 * Math.sin(this.t * 8) : 0.04 * Math.sin(this.t * 3)); v.lock.scale.setScalar(s);
      }
      if (c.big && !c.open && this.open && me.alive && !g.spec && this.keys <= 0 && this.lockT <= 0 && Math.hypot(me.x - c.x, me.z - c.z) < c.r + 1.6) {
        this.lockT = 5; this.shakeL = 1; g.sfx('locked', c.x, c.z, 0.9);
        g.ui.toast('Locked! You need a key. Elite peas, golden peas and bosses can drop one.');
      }
    }
    if (this.shakeL > 0) this.shakeL = Math.max(0, this.shakeL - dt * 2.5);
    // keys fly to whoever earned them
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const f = this.flying[i]; f.t += dt; const m = f.m;
      if (f.t < 0.7) { const e = f.t / 0.7; m.position.set(f.x0, 0.8 + Math.sin(e * Math.PI * 0.5) * 1.6, f.z0); m.rotation.y += dt * 9; }
      else { const e = clamp((f.t - 0.7) / 0.45, 0, 1), to = f.to || me; m.position.set(f.x0 + (to.x - f.x0) * e, 2.4 - e * 1.2, f.z0 + (to.z - f.z0) * e); m.rotation.y += dt * 14; m.scale.setScalar(2.4 * (1 - e * 0.6)); }
      if (f.t >= 1.15) { const to = f.to || me; g.fx.burst('magic', to.x, 1.2, to.z, { cols: GOLDC, n: 12 }); m.removeFromParent(); m.geometry.dispose(); this.flying.splice(i, 1); }
    }
  }
  // ---------- watching: catch up ----------
  state() { return this.S ? { o: this.open ? 1 : 0, h: this.hits, k: this.keys, c: this.chests.map(c => c.open ? 1 : 0) } : null; }
  restore(s) {
    if (!this.S || !s || typeof s !== 'object') return;
    this.hits = clamp(s.h | 0, 0, WALL_HITS); this.keys = clamp(s.k | 0, 0, 9);
    if (s.o) this.reveal(null, true);
    if (Array.isArray(s.c)) s.c.forEach((o, i) => { if (o) this.openChest(i, null, true); });
    this.keyHud();
  }
  dispose() {
    for (const f of this.flying) { f.m.removeFromParent(); f.m.geometry.dispose(); } this.flying = [];
    if (this.grp) { this.grp.removeFromParent(); this.grp.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    if (this.mat) this.mat.dispose();
    const el = $('runKeys'); if (el) el.classList.remove('on');
  }
}
