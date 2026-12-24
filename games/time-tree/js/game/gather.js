// Things to pick up out in the world with E, and creatures that carry something a quest is looking for.
//   glowcaps         patches of blue mushrooms in Whisperwood and along Gloomfen (Hazel's lanterns are lit with
//                    them, and some weapons are improved with them). They grow back after a while.
//   golden branches  heartwood: a branch the Time Tree has let go of. One lies by every place Sprig has healed (a
//                    Root Shrine, a Windharp, a Heartline Relay), and at the foot of the Time Tree in every age a
//                    new one falls now and then.
// What has been picked, and when, is in the save (prog.picked). Only the patches near Sprig are drawn.
import { THREE, worldMat, glowMat, tint, merge, tubeGeo, blobGeo, place, U, TAU, clamp, smooth } from '../core/engine.js';
import { Enemy } from '../actors/enemies.js';

const V = THREE.Vector3;
export const PICK = {
  glowcap: { item: 'glowcap', n: [1, 2], back: 1200, prompt: 'Pick the <b>Glowcaps</b>', sound: 'pickCap', col: [0.45, 1.5, 2.3], halo: '#4fc4ff', size: 3.4, y: 0.45 },
  heartwood: { item: 'heartwood', n: [1, 1], back: 1440, prompt: 'Pick up the <b>golden branch</b>', sound: 'pickWood', col: [2.3, 1.5, 0.45], halo: '#ffc85a', size: 3.8, y: 0.4 }
};
// where new branches fall: round the Time Tree in every age [angle, distance]
const TREE_SPOTS = { forest: { r: 40, a: [0.5, 1.7, 3.0, 4.3, 5.5] }, sky: { r: 20, a: [0.6, 2.7, 4.8] }, city: { r: 74, a: [0.9, 3.0, 5.1] } };

// ---------- the looks ----------
const G = (geo, color, glow) => tint(geo, color, { glow });
// one mushroom: a pale stem and a glowing blue cap with light spots
function shroom(list, x, z, h, r, lean, ry, small) {
  const c = Math.cos(ry), s = Math.sin(ry), tx = x + c * lean, tz = z + s * lean;
  list.push(G(tubeGeo([[x, -0.05, z, r * 0.36], [x + c * lean * 0.35, h * 0.55, z + s * lean * 0.35, r * 0.25], [tx, h, tz, r * 0.22]], small ? 5 : 7), '#b4d3de', 0.05));
  const cap = new THREE.SphereGeometry(r, small ? 10 : 14, small ? 5 : 7, 0, TAU, 0, Math.PI * 0.56); cap.scale(1, 0.82, 1); cap.rotateZ(-lean * 0.8 * c); cap.rotateX(lean * 0.8 * s); cap.translate(tx, h - r * 0.12, tz);
  const g = G(cap, '#3fb4ee', 0.3), p = g.attributes.position, q = g.attributes.color, A = new THREE.Color('#1f74d8'), B = new THREE.Color('#5fdcff'), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const k = clamp((p.getY(i) - (h - r * 0.3)) / r, 0, 1); t.copy(B).lerp(A, smooth(0, 0.75, k)); q.setXYZ(i, t.r, t.g, t.b); }
  list.push(g);
  const under = new THREE.CircleGeometry(r * 0.94, small ? 10 : 14); under.rotateX(Math.PI / 2); under.translate(tx, h - r * 0.2, tz); list.push(G(under, '#8feaff', 0.6));
  if (!small) for (let i = 0; i < 4; i++) { const a = ry + i * 1.7, e = 0.5 + (i % 2) * 0.45, d = new THREE.SphereGeometry(r * 0.13, 6, 4); d.translate(tx + Math.cos(a) * Math.cos(e) * r * 0.97, h - r * 0.12 + Math.sin(e) * r * 0.8, tz + Math.sin(a) * Math.cos(e) * r * 0.97); list.push(G(d, '#d8fbff', 0.55)); }
}
function patchGeo() {
  const L = [], moss = blobGeo(0.66, 5, 2, 0.45, 0.16, 2.2); L.push(G(moss, '#4c8a40', 0));
  shroom(L, 0.02, 0.0, 0.66, 0.27, 0.09, 0.6); shroom(L, 0.36, 0.2, 0.46, 0.21, 0.1, 0.4); shroom(L, -0.34, 0.16, 0.5, 0.22, 0.11, 2.7); shroom(L, 0.12, -0.38, 0.38, 0.18, 0.08, 4.9);
  shroom(L, -0.2, -0.3, 0.26, 0.13, 0.05, 4.0, true); shroom(L, 0.56, -0.12, 0.22, 0.11, 0.05, 5.9, true); shroom(L, -0.56, -0.06, 0.24, 0.12, 0.05, 3.3, true); shroom(L, 0.1, 0.5, 0.2, 0.1, 0.04, 1.4, true);
  return merge(L);
}
const oneShroom = () => { const L = []; shroom(L, 0, 0, 0.34, 0.2, 0.05, 1); return merge(L); };
// a fallen branch of the Time Tree: warm golden wood, leaves that still shine, and light in its cut end
function branchGeo() {
  const L = [], bark = '#a06a34', leaf = (x, y, z, ry, rz, s) => { const g = new THREE.SphereGeometry(0.13 * s, 7, 5); g.scale(1, 0.16, 0.5); g.translate(0.12 * s, 0, 0); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); L.push(G(g, s > 1 ? '#f2b63a' : '#ffd062', 0.34)); };
  L.push(G(tubeGeo([[-1.15, 0.1, 0.05, 0.12], [-0.55, 0.2, -0.05, 0.105], [0.1, 0.17, 0.04, 0.085], [0.7, 0.27, 0.14, 0.055], [1.2, 0.46, 0.12, 0.018]], 8), bark, 0.1));
  const twigs = [[-0.3, 0.2, -0.02, -0.15, 0.55, 0.55], [0.25, 0.19, 0.06, 0.75, 0.5, -0.45], [0.55, 0.24, 0.1, 0.95, 0.62, 0.55]];
  for (const [x, y, z, x2, y2, z2] of twigs) { L.push(G(tubeGeo([[x, y, z, 0.045], [(x + x2) / 2 + 0.05, (y + y2) / 2 + 0.06, (z + z2) / 2, 0.03], [x2, y2, z2, 0.01]], 5), '#b57a3c', 0.12));
    for (let i = 0; i < 4; i++) { const k = 0.45 + i * 0.18; leaf(x + (x2 - x) * k, y + (y2 - y) * k + 0.03, z + (z2 - z) * k, i * 2.1 + x, 0.35 + (i % 2) * 0.4, 0.9 + (i % 3) * 0.2); } }
  for (let i = 0; i < 6; i++) leaf(0.55 + i * 0.12, 0.26 + i * 0.035, 0.13, i * 1.9, 0.5, 1.1);
  const cut = new THREE.CircleGeometry(0.115, 12); cut.rotateY(-Math.PI / 2 - 0.08); cut.translate(-1.155, 0.1, 0.05); L.push(G(cut, '#ffe9b0', 1.0));
  const ring = new THREE.RingGeometry(0.045, 0.062, 12); ring.rotateY(-Math.PI / 2 - 0.08); ring.translate(-1.162, 0.1, 0.05); L.push(G(ring, '#d08a3a', 0.4));
  return merge(L);
}
let softTex = null;
function soft() {
  if (softTex) return softTex; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [k, a] of [[0, 0.55], [0.15, 0.4], [0.3, 0.24], [0.5, 0.1], [0.7, 0.032], [0.86, 0.008], [1, 0]]) g.addColorStop(k, 'rgba(255,255,255,' + a + ')'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return softTex = new THREE.CanvasTexture(c);
}

export class Gather {
  constructor(app) {
    this.app = app; this.byEra = {}; this.t = 0; this.scan = 0; this.bend = 0; this.flying = []; this.drawn = [];
    this.mat = worldMat({ vc: true, glow: true, wrap: 0.5, rim: 0.7 });
    this.geo = { glowcap: patchGeo(), heartwood: branchGeo() }; this.bit = { glowcap: oneShroom(), heartwood: this.geo.heartwood };
    app.bus.on('era', ({ id }) => this.build(id));
    app.bus.on('restore', () => { this.scan = 0; });
  }
  get S() { return this.app.prog; }
  list() { return this.byEra[this.app.era.id] || []; }
  // an age's things to pick up, the first time it is played (its world is ready by then)
  build(id) {
    this.settle(); this.scan = 0; if (this.byEra[id]) return;
    const E = this.app.eras[id]; if (!E) return; const L = this.byEra[id] = (E.glowcaps || []).map(s => Object.assign({ grow: -1 }, s));
    // a branch beside every healed place…
    if (id === 'end') return;      // (nothing grows there)
    const healed = id === 'forest' ? k => this.S.healed[k] : id === 'sky' ? k => this.S.harps && this.S.harps[k] : k => this.S.relays && this.S.relays[k];
    const places = id === 'forest' ? E.shrines : id === 'sky' ? E.harps : E.relays; let n = 0;
    const put = (key, x, z, o) => { const s = this.app.chests.spot(E, { x, z, top: E.groundAt(x, z) + 1.2 }); if (s) L.push(Object.assign({ id: 'hw-' + key, kind: 'heartwood', x: s.x, y: s.y, z: s.z, ry: (n * 2.4) % TAU, s: 1, grow: -1 }, o)); n++; };
    for (const k in places || {}) { const s = places[k], a = 0.9 + n * 1.9; put(id + '-' + k, s.x + Math.cos(a) * 5.6, s.z + Math.sin(a) * 5.6, { once: true, when: () => !!healed(k) }); }
    // …and where they fall from the Time Tree itself (in the Magic Forest once its roots are healed)
    const W = TREE_SPOTS[id], tr = E.tree; if (W && tr) W.a.forEach((a, i) => put(id + '-tree' + i, tr.x + Math.cos(a) * W.r, tr.z + Math.sin(a) * W.r, { when: id === 'forest' ? () => !!this.S.healed.tree : null }));
    // the instances that draw what is near
    const sets = E.gatherSets = {}; for (const kind in this.geo) { const c = L.filter(K => K.kind === kind).length; if (!c) continue; const m = new THREE.InstancedMesh(this.geo[kind], this.mat, Math.min(c, 24)); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; E.scene.add(m); sets[kind] = m; }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(new Float32Array(48 * 3), 3)); h.setAttribute('color', new THREE.BufferAttribute(new Float32Array(48 * 3), 3)); h.setDrawRange(0, 0);
    const pt = sets.halo = new THREE.Points(h, new THREE.PointsMaterial({ size: 3.4, map: soft(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); pt.frustumCulled = false; pt.renderOrder = 3; E.scene.add(pt);
  }
  // is it there to be picked? (healed places' branches only once; the others come back after a while)
  there(K) { if (K.when && !K.when()) return false; const t = this.S.picked && this.S.picked[K.id]; if (t === undefined) return true; return !K.once && this.S.playTime - t > PICK[K.kind].back; }
  near(P) {
    if (this.bend > 0) return null; let best = null, bd = 2.3;
    for (const K of this.list()) { if (K.grow < 0.8) continue; const d = Math.hypot(P.pos.x - K.x, P.pos.z - K.z); if (d < bd && Math.abs(P.pos.y - K.y) < 1.8) { bd = d; best = K; } }
    return best;
  }
  promptFor(K) { return PICK[K.kind].prompt; }
  // the closest one of a kind still there [x, z, y] (for the quest's marker)
  nearest(kind) {
    const p = this.app.player.pos; let best = null, bd = 1e9;
    for (const K of this.list()) { if (K.kind !== kind || !this.there(K)) continue; const d = Math.hypot(K.x - p.x, K.z - p.z); if (d < bd) { bd = d; best = K; } }
    return best ? [best.x, best.z, best.y + 1.7] : null;
  }
  use(K) {
    const app = this.app, P = app.player, S = this.S, D = PICK[K.kind], n = D.n[0] + Math.floor(Math.random() * (D.n[1] - D.n[0] + 1));
    (S.picked = S.picked || {})[K.id] = S.playTime || 0; K.grow = -1; this.scan = 0; this.bend = 0.75;
    P.yaw = Math.atan2(K.x - P.pos.x, K.z - P.pos.z);
    app.bus.emit('gather', { kind: K.kind, sound: D.sound, at: new V(K.x, K.y + 0.4, K.z) });
    app.fx.burst('magic', K.x, K.y + D.y, K.z, 14, 1.8, { up: 1.2, col: D.col, r: 0.4 }); app.fx.burst('leaf', K.x, K.y + 0.2, K.z, 5, 1.4, { up: 1.2, r: 0.3 });
    // the pieces hop up and fly to Sprig
    const c = K.kind === 'glowcap' ? 3 : 1;
    for (let i = 0; i < c; i++) { const m = new THREE.Mesh(this.bit[K.kind], this.mat), a = i / c * TAU + K.ry; m.position.set(K.x + Math.cos(a) * 0.3 * (c > 1), K.y + 0.25, K.z + Math.sin(a) * 0.3 * (c > 1)); app.scene.add(m); this.flying.push({ m, from: m.position.clone(), a, t: -0.3 - i * 0.09, item: D.item, n: i === c - 1 ? n : 0, k: K.kind === 'glowcap' ? 1 : 0.62 }); }
  }
  arrive(F) { F.m.removeFromParent(); if (F.n) this.app.bus.emit('loot', { item: F.item, n: F.n, at: this.app.player.pos.clone() }); }
  // whatever is still in the air is Sprig's at once (another age, a new game)
  settle(give = true) { for (const F of this.flying) { F.m.removeFromParent(); if (give && F.n) this.S.items[F.item] = (this.S.items[F.item] || 0) + F.n; } this.flying = []; if (this.bend > 0) { this.bend = 0; this.app.player && (this.app.player.forceMode = null); } }
  update(dt) {
    this.t += dt; const app = this.app, P = app.player, E = app.era, sets = E.gatherSets;
    // Sprig bends down for a moment (and straightens up at once if there is something else to do)
    if (this.bend > 0) { this.bend -= dt; const on = this.bend > 0 && P.mode === 'ground' && P.speed < 2.2 && !app.combat.act && app.state === 'play'; if (on) P.forceMode = 'plant'; else { this.bend = 0; if (P.forceMode === 'plant') P.forceMode = null; } }
    for (const F of this.flying) {
      F.t += dt; const u = clamp(F.t / 0.5, 0, 1); if (F.t < 0) { F.m.position.y = F.from.y + 0.12 * Math.max(0, Math.sin((F.t + 0.5) * 9)); continue; }
      const e = u * u * (3 - 2 * u); F.m.position.set(F.from.x + (P.pos.x - F.from.x) * e, F.from.y + (P.pos.y + 0.75 - F.from.y) * e + Math.sin(u * Math.PI) * 1.0, F.from.z + (P.pos.z - F.from.z) * e);
      F.m.rotation.set(u * 3, F.a + u * 5, 0); F.m.scale.setScalar(F.k * (1.15 - u * 0.75)); if (u >= 1) { F.done = true; this.arrive(F); }
    }
    this.flying = this.flying.filter(F => !F.done);
    if (!sets) return;
    // who is near enough to be drawn (looked at a few times a second), growing back in when it is time
    this.scan -= dt; if (this.scan <= 0) { this.scan = 0.5; const p = P.pos; this.drawn = [];
      for (const K of this.list()) { const d = Math.hypot(K.x - p.x, K.z - p.z); if (d > 170 || !this.there(K)) { K.grow = -1; continue; } K.d = d; if (K.grow < 0) K.grow = d < 40 && this.S.picked && this.S.picked[K.id] !== undefined ? 0.01 : K.once && d < 60 && this.t > 3 && !K.seen ? 0.01 : 1; K.seen = true; const y = E.groundAt(K.x, K.z); if (K.kind === 'glowcap' && Math.abs(y - K.y) < 3) K.y = y; this.drawn.push(K); }
      this.drawn.sort((a, b) => a.d - b.d); }
    const n = {}, m4 = this._m || (this._m = new THREE.Matrix4()), q = this._q || (this._q = new THREE.Quaternion()), v = this._v || (this._v = new V()), sc = this._s || (this._s = new V()), up = this._u || (this._u = new V(0, 1, 0)), night = U.uNight.value;
    let h = 0; const hp = sets.halo.geometry.attributes.position, hc = sets.halo.geometry.attributes.color, C = this._c || (this._c = new THREE.Color());
    for (const K of this.drawn) {
      if (K.grow < 0) continue; if (K.grow < 1) K.grow = Math.min(1, K.grow + dt * 0.9); const M = sets[K.kind], i = n[K.kind] || 0; if (!M || i >= M.instanceMatrix.count) continue; n[K.kind] = i + 1;
      const D = PICK[K.kind], g = K.grow, s = K.s * (g < 1 ? 1 + 1.7 * Math.pow(g - 1, 3) + 0.7 * Math.pow(g - 1, 2) : 1);
      M.setMatrixAt(i, m4.compose(v.set(K.x, K.y, K.z), q.setFromAxisAngle(up, K.ry), sc.setScalar(Math.max(0.01, s))));
      if (h < 48) { const k = g * (0.14 + night * 0.5) * (0.85 + Math.sin(this.t * 1.6 + K.ry * 5) * 0.15) * (1 - smooth(110, 168, K.d)); C.set(D.halo); hp.setXYZ(h, K.x, K.y + D.y, K.z); hc.setXYZ(h, C.r * k, C.g * k, C.b * k); h++; }
      if (K.d < 45 && Math.random() < dt * (0.5 + night * 0.7)) app.fx.one('magic', K.x + (Math.random() - 0.5) * 0.9, K.y + 0.3, K.z + (Math.random() - 0.5) * 0.9, 0, 0.35 + Math.random() * 0.3, 0, { life: 2.2, scale: 0.55, col: D.col });
    }
    for (const kind in this.geo) { const M = sets[kind]; if (M) { M.count = n[kind] || 0; M.instanceMatrix.needsUpdate = true; } }
    sets.halo.geometry.setDrawRange(0, h); hp.needsUpdate = hc.needsUpdate = true;
  }
}

// ---------- creatures that carry something ----------
// Old Fennick's lucky lure: a little copper fish with one glass eye, on a bit of line
function lureModel() {
  const g = new THREE.Group(), L = [], cu = '#e08a4a';
  const body = new THREE.SphereGeometry(0.17, 14, 10); body.scale(0.5, 0.75, 1.35); L.push(tint(body, cu));
  const tail = new THREE.ConeGeometry(0.14, 0.2, 4); tail.scale(0.3, 1, 1); tail.rotateX(Math.PI / 2); tail.translate(0, 0, -0.28); L.push(tint(tail, '#c06a34'));
  const fin = new THREE.ConeGeometry(0.07, 0.13, 4); fin.scale(0.3, 1, 1); fin.translate(0, 0.16, -0.02); L.push(tint(fin, '#c06a34'));
  for (let i = 0; i < 3; i++) { const b = new THREE.TorusGeometry(0.1 - i * 0.012, 0.009, 5, 14); b.scale(0.62, 1, 1); b.translate(0, 0, 0.02 - i * 0.075); L.push(tint(b, '#ffc07a')); }
  const hook = new THREE.TorusGeometry(0.06, 0.012, 5, 10, Math.PI * 1.3); hook.rotateY(Math.PI / 2); hook.translate(0, -0.19, -0.02); L.push(tint(hook, '#d8dce6'));
  const m = new THREE.Mesh(merge(L), worldMat({ vc: true, rim: 1.8, wrap: 0.5, emissive: '#b05a20', ei: 0.35 })); g.add(m);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), glowMat('#bff4ff', { k: 1.8 })); eye.position.set(0.075, 0.03, 0.13); g.add(eye); const e2 = eye.clone(); e2.position.x = -0.075; g.add(e2);
  const line = new THREE.Mesh(place(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4), 0, 0.42, 0), worldMat({ color: '#e8e0d0' })); g.add(line);
  g.scale.setScalar(1.35); const pivot = new THREE.Group(); g.position.y = -0.9; pivot.add(g); return pivot;
}
export const CARRY = {
  lure: { era: 'forest', quest: 'lure', step: 'find', item: 'lure', kind: 'murkwisp', camp: 'lake', x: 600, z: 430, hint: 'One of the wisps has something <b>copper</b> dangling under it!', col: '#ff9a5a', model: lureModel }
};
export class Carriers {
  constructor(app) {
    this.app = app; this.by = {}; this.t = 0; this.wait = 0;
    app.bus.on('enemyDown', e => { const c = e && e.carry && CARRY[e.carry]; if (!c) return; app.fx.burst('gold', e.pos.x, e.pos.y + 1, e.pos.z, 16, 2.5, { up: 2 }); app.bus.emit('loot', { item: c.item, n: 1, at: e.pos.clone() }); if (e.carryM) e.carryM.removeFromParent(); e.carry = null; delete this.by[c.quest]; });
  }
  // where the creature that carries it is now [x, z, y]
  where(id) { const e = this.by[id]; return e && e.alive && e.carry === id ? [e.pos.x, e.pos.z, e.pos.y + 1.4] : null; }
  give(id, e) { const c = CARRY[id]; e.carry = id; e.carryM = c.model(); e.model.add(e.carryM); this.by[id] = e; }
  update(dt) {
    this.t += dt; const app = this.app, P = app.player;
    for (const id in this.by) { const e = this.by[id]; if (e.carryM) { e.carryM.rotation.set(Math.sin(this.t * 1.9) * 0.22, 0, Math.sin(this.t * 2.7) * 0.32); if (Math.random() < dt * 2.2) app.fx.one('gold', e.pos.x + (Math.random() - 0.5) * 0.4, e.pos.y + 1.2, e.pos.z + (Math.random() - 0.5) * 0.4, 0, -0.3, 0, { life: 0.9, scale: 0.7 }); } }
    this.wait -= dt; if (this.wait > 0) return; this.wait = 0.5;
    for (const id in CARRY) {
      const c = CARRY[id], want = app.era.id === c.era && app.quests.on(c.quest, c.step) && !(app.prog.items[c.item] > 0); let e = this.by[id];
      if (e && (!e.alive || !want)) { if (e.carryM) e.carryM.removeFromParent(); e.carry = null; delete this.by[id]; e = null; }
      if (!want) continue; const d = Math.hypot(P.pos.x - c.x, P.pos.z - c.z);
      if (!e && d < 150) {
        // one of the camp's own, or (once the camp is gone for good) one that has come back alone
        e = app.combat.enemies.find(q => q.alive && q.state !== 'dying' && q.kind === c.kind && q.camp && q.camp.id === c.camp);
        const camp = app.spawner.camps.find(q => q.id === c.camp);
        if (!e && d < 80 && (!camp || camp.cleared)) { e = new Enemy(app, c.kind, c.x, c.z, null); app.combat.enemies.push(e); app.fx.burst('gloom', c.x, e.pos.y + 1.5, c.z, 18, 2.4, { up: 1 }); }
        if (e) this.give(id, e);
      }
      if (e && c.hint && !app.prog.flags['hint_' + id] && Math.hypot(P.pos.x - e.pos.x, P.pos.z - e.pos.z) < 34) { app.prog.flags['hint_' + id] = 1; app.hud.toast(c.hint, c.col); }
    }
  }
}
