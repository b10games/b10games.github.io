// The place in front of the game: a boxing ring on a small floating isle at the edge of the first region of the chosen map (its `lobby`: x, y, z, turn in degrees). The beans of the party stand in it, wait, laugh and cheer,
// react when they are clicked, and show what they wear. Interface: load(), move() (to the map that is shown now), show(on), screen(name), tryLook(cat, id), launch() -> seconds, update(dt).
import * as THREE from 'three';
import { assets } from '../core/assets.js';
import { mat } from './mats.js';
import { BeanModel } from '../game/beanmodel.js';
import { clamp, damp, dampAngle, pick, Spring } from '../core/util.js';

const FOV = 34, T = Math.tan(FOV / 2 * Math.PI / 180);
// where the beans stand: [to the right, to the camera]; the first one is always this player
const SLOTS = [[[0, .2]], [[-.80, .25], [.84, -.05]], [[0, .45], [-1.55, -.25], [1.55, -.25]], [[-.82, .45], [.86, .35], [-2.35, -.35], [2.4, -.4]]], WIDE = [1.7, 3.3, 4.9, 6.5];
const EMOTES = ['dance1', 'wave', 'flip', 'dance2', 'laugh', 'cheer'], WAITS = ['wait1', 'wait2', 'wait3'];
const RACK = { greatblade: { y: .42, s: .80 }, axes: { y: .52, s: .95 }, hammer: { y: .52, s: .80 }, scythe: { y: .60, s: .74 }, chainball: { y: .60, s: .85 }, mitts: { y: 1.02, s: 1 } };
const v = new THREE.Vector3(), w = new THREE.Vector3(), WAVE = `{ float fL = max(0., -position.y); transformed.z += sin(kbTime * 2.1 + position.y * 1.7 + PHASE) * .085 * fL + .02 * fL; transformed.x += sin(kbTime * 1.3 + position.y * .8 + PHASE) * .035 * fL; }`;

export class LobbyPlace {
  constructor(app) { this.app = app; this.at = new THREE.Vector3(); this.g = new THREE.Group(); this.g.visible = false; this.beans = new Map(); this.t = 0; this.ask = 0; this.name = 'lobby'; this.bag = new Spring(9, .55); this.bagX = new Spring(9, .55); this.bell = new Spring(60, 2.2); this.view = null; this.mx = this.my = 0; }
  async load() {
    await assets.load('lobby'); const m = this.mat = mat({ see: false }), g = this.g, put = (n, p) => { const o = assets.obj('lobby', n, m); if (p) { const at = assets.find('lobby', p); o.children[0].position.set(0, 0, 0); o.position.copy(at.position); } g.add(o); return o; };
    put('isle').traverse(o => { o.castShadow = false; }); put('ring'); put('poles'); this.bagO = put('bag', 'bag_at'); this.bellO = put('bell', 'bell_at');
    for (const [n, p, k] of [['cloth_L', 'flagL', 0], ['cloth_R', 'flagR', 1.7]]) { const f = assets.obj('lobby', n, mat({ see: false, key: 'fl' + n, patch: s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float kbTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + WAVE.replaceAll('PHASE', k.toFixed(1))); } })); f.position.copy(assets.find('lobby', p).position); f.position.x += p === 'flagL' ? .72 : -.72; g.add(f); }
    this.#rack(); this.#plants(); this.app.engine.scene.add(g); const c = this.app.engine.canvas;
    addEventListener('pointermove', e => { this.mx = e.clientX / innerWidth * 2 - 1; this.my = e.clientY / innerHeight * 2 - 1; if (this.g.visible && e.target === c) c.style.cursor = this.#under(e.clientX, e.clientY) ? 'pointer' : ''; });
    c.addEventListener('pointerdown', e => { if (this.g.visible) this.#poke(this.#under(e.clientX, e.clientY)); });
  }
  /** the weapons of the game wait in the rack behind the ring */
  #rack() { ['greatblade', 'hammer', 'axes', 'scythe', 'chainball', 'mitts'].forEach((id, i) => { const at = assets.find('lobby', 'rack' + i), R = RACK[id]; if (!at || !assets.has('w_' + id)) return; const o = assets.obj('w_' + id, id); if (!o) return; o.scale.setScalar(R.s); o.position.copy(at.position); o.position.y += R.y - .3; o.rotation.set(-.10, Math.PI / 2 * (id === 'mitts' ? 0 : 1), 0); this.g.add(o); }); }
  /** grass, flowers and stones of Dawnfield on the isle */
  #plants() {
    const m = mat({ see: false, sway: .05 }), hard = mat({ see: false }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const [n, count, size, soft] of [['grass_a', 26, 1, 1], ['grass_b', 22, 1, 1], ['flower_a', 9, 1, 1], ['flower_b', 8, 1, 1], ['rock_a', 4, .55, 0], ['bush_a', 3, .7, 0], ['blossom_a', 1, .62, 0]]) {
      const geo = assets.geometry('world_props', n); if (!geo) continue; const o = new THREE.InstancedMesh(geo, soft ? m : hard, count); o.castShadow = !soft; o.receiveShadow = true;
      for (let i = 0; i < count; i++) { let a = r() * 6.283, d = 5.5 + r() * 1.2; if (n === 'blossom_a') { a = .95; d = 6.1; } else if (Math.sin(a) < -.25) a = -a; if (n === 'bush_a') a = [2.55, .62, .1][i]; const k = size * (.8 + r() * .5); M.compose(v.set(Math.cos(a) * d, -.96, -Math.sin(a) * d), Q.setFromAxisAngle(up, r() * 6.283), w.setScalar(k)); o.setMatrixAt(i, M); }
      this.g.add(o);
    }
  }
  move() { const W = this.app.world, [x, y, z, a] = W.map.lobby; this.at.set(x, y, z); this.g.position.copy(this.at); this.g.rotation.y = -a * Math.PI / 180; W.land.lobby(this.g.visible); if (this.g.visible) this.app.fx?.clear(); }
  show(on) {
    const c = this.app.engine.camera; this.g.visible = on; this.app.world.land.lobby(on); if (this.app.fx) this.app.fx.clear(); if (on) { this.going = 0; this.view = null; this.ask = 0; this.name = 'lobby'; for (const b of this.beans.values()) this.#enter(b, b.i * .16 + .15); return; }
    c.clearViewOffset(); this.app.engine.canvas.style.cursor = ''; this.app.ui.lobby.plates([]);
  }
  screen(n) { this.name = n; }
  /** shows a hat (or a colour ...) on this player's bean without buying it; id null: back to what it wears */
  tryLook(cat, id) {
    const b = this.me, A = this.app; if (!b) return; if (cat === 'emote' && id) { b.act = 0; this.#do(b, id); return; } b.tried = id === null ? null : { ...A.look, [cat]: id }; const l = A.wear(b.tried || A.look); b.raw = null; b.model.setLook(l); b.top = l.top || 0; if (id !== null) { b.spin = 1; b.model.sq.v += 2.4; b.model.setMood('happy', 1.4); A.fx.puff({ at: this.#at(b, .9), n: 6, color: l.body || '#ffb02e', size: .22, spread: .7, up: .6, life: .5 }); }
  }
  // ------------------------------------------------------------------ beans
  #members() {
    const L = this.app.members(), mine = L.filter(m => m.you), rest = L.filter(m => !m.you), seen = new Set(), S = SLOTS[clamp(L.length, 1, 4) - 1];
    [...mine, ...rest].slice(0, 4).forEach((m, i) => {
      seen.add(m.id); let b = this.beans.get(m.id); const raw = JSON.stringify(m.look || {}) + m.color;
      if (!b) { const l = this.app.wear(m.look); if (!l.body && m.color) l.body = m.color; b = { id: m.id, model: new BeanModel(l), pos: new THREE.Vector3(S[i][0], 0, S[i][1]), y: 0, v: 0, act: 0, next: 3 + Math.random() * 5, raw, top: l.top || 0, em: m.em, spin: 0, yaw: 0 }; b.model.obj.position.copy(b.pos); this.g.add(b.model.obj); this.beans.set(m.id, b); const first = !this.full; this.#enter(b, first ? .2 : 0); if (!first && !m.you) { this.app.audio.sfx('ui_join'); for (const o of this.beans.values()) if (o !== b) this.#do(o, 'wave', .5 + Math.random() * .4); } }
      b.i = i; b.m = m; b.slot = S[i]; if (m.you) this.me = b; if (b.raw !== null && b.raw !== raw) { const l = this.app.wear(m.look); if (!l.body && m.color) l.body = m.color; b.model.setLook(l); b.top = l.top || 0; b.model.sq.v += 2; } if (!b.tried) b.raw = raw;
      if (b.ready !== undefined && !b.ready && m.ready && !m.leader) { this.#do(b, 'cheer'); this.app.fx.ring({ at: this.#at(b, .06), r: 1.5, h: .5, color: '#7fe07a', life: .5, flat: true }); } b.ready = !!m.ready;
      if (b.em !== m.em && m.em && !m.you) this.#do(b, String(m.em).split(':')[0]); b.em = m.em;
    });
    this.full = true; for (const [id, b] of this.beans) if (!seen.has(id)) { this.app.fx.puff({ at: this.#at(b, .8), n: 10, color: '#fff3dc', size: .36, spread: .7, up: .8 }); b.model.dispose(); this.beans.delete(id); if (this.me === b) this.me = null; }
  }
  /** falls out of the sky into the ring */
  #enter(b, delay = 0) { b.wait = delay; b.y = 7.5; b.v = -4; b.state = 'fall'; b.model.obj.visible = false; b.model.play('fall', { fade: 0, loop: true }); }
  #do(b, clip, delay = 0) { if (!b || b.state !== 'stand') return; if (delay) { b.then = [clip, delay]; return; } const s = b.model.play(clip, { again: true, loop: false }); if (!s) return; b.act = s - .15; b.next = 5 + Math.random() * 7; if (clip === 'cheer' || clip === 'laugh' || /dance|win/.test(clip)) b.model.setMood('happy', s); if (clip === 'cheer') this.app.audio.sfx('cheer', { vol: .5 }); }
  #at(b, y = 0) { return this.g.localToWorld(new THREE.Vector3(b.pos.x, b.y + y, b.pos.z)); }
  #live(b, dt) {
    const m = b.model, o = m.obj; if (b.wait > 0) { b.wait -= dt; return; } o.visible = true;
    b.pos.x = damp(b.pos.x, b.slot[0], 6, dt); b.pos.z = damp(b.pos.z, b.slot[1], 6, dt); let face = Math.atan2((this.camX || 0) - b.pos.x, (this.dist || 5) - b.pos.z) * .75;
    if (b.state === 'fall') { b.v -= 26 * dt; b.y += b.v * dt; if (b.y <= 0) { b.y = 0; b.state = 'stand'; b.act = m.play('land', { fade: .04, again: true }) - .1; m.sq.v -= 5; this.app.audio.sfx('land', { vol: .6 }); this.app.fx.puff({ at: this.#at(b, .05), n: 9, color: '#f4e6ca', size: .3, spread: 1, up: .3, life: .5 }); this.shake = .05; } }
    else if (b.state === 'go') { face = Math.PI; b.go -= dt; if (b.go < 0) { if (!b.off) { b.off = true; b.v = 9.6; m.play('jump', { fade: .06, again: true }); this.app.audio.sfx('jump', { vol: .5 }); this.app.fx.puff({ at: this.#at(b, .05), n: 7, color: '#f4e6ca', size: .28, spread: .8, up: .3, life: .45 }); } b.v -= 17 * dt; b.y += b.v * dt; b.pos.z -= 8.5 * dt; b.slot = [b.pos.x, b.pos.z]; } }
    else {
      if (b.then && (b.then[1] -= dt) <= 0) { const c = b.then[0]; b.then = null; this.#do(b, c); }
      if ((b.act -= dt) <= 0) { const c = b.ready && !b.m.leader ? 'fist_idle' : 'idle'; if (m.now !== c) m.play(c, { loop: true, fade: .25 }); if ((b.next -= dt) < 0) { b.next = 5 + Math.random() * 8; const o2 = [...this.beans.values()].filter(q => q !== b && q.act <= 0); if (o2.length && Math.random() < .35) { const q = pick(o2), s = Math.sign(q.pos.x - b.pos.x); b.glance = [s, 2.6]; q.glance = [-s, 2.6]; this.#do(b, 'laugh'); this.#do(q, pick(['laugh', 'wait2']), .5); } else this.#do(b, pick(WAITS)); } }
    }
    let look = 0; if (b.glance && (b.glance[1] -= dt) > 0) look = b.glance[0] * .95; else b.glance = null; const near = b === this.me && b.act <= 0; m.lookYaw = damp(m.lookYaw || 0, look || (near ? clamp(this.mx * .9 - .2, -.7, .7) * .6 : 0), 6, dt); m.lookPitch = damp(m.lookPitch || 0, near ? clamp(this.my, -.8, .8) * .28 : 0, 6, dt);
    if (b.spin > 0) b.spin = Math.max(0, b.spin - dt * 1.9); const e = b.spin; b.yaw = dampAngle(b.yaw, face, b.state === 'go' ? 12 : 5, dt); o.position.set(b.pos.x, b.y + .03, b.pos.z); o.rotation.y = b.yaw + e * e * e * 6.283; m.update(dt);
  }
  // ------------------------------------------------------------------ the mouse
  #screen(p) { p.project(this.app.engine.camera); return [(p.x * .5 + .5) * innerWidth, (.5 - p.y * .5) * innerHeight]; }
  #under(x, y) { let best = null, bd = 1; for (const b of this.beans.values()) { if (b.state !== 'stand') continue; const [a, c] = this.#screen(this.#at(b, .78)), h = innerHeight * .75 / (2 * T * Math.max(2, this.dist - b.pos.z)) * 1.05, d = Math.hypot((x - a) / (h * .78), (y - c) / h); if (d < bd) { bd = d; best = b; } } if (best) return best; const [a, c] = this.#screen(this.bagO.getWorldPosition(new THREE.Vector3()).add(v.set(0, -1.3, 0))), k = innerHeight / (2 * T * (this.dist + 5)); return Math.hypot((x - a) / (k * .5), (y - c) / (k * .9)) < 1 ? 'bag' : null; }
  #poke(b) {
    if (!b || this.going) return; const A = this.app; A.audio.start?.(); if (b === 'bag') { this.bag.v += 2.6 * (Math.random() < .5 ? -1 : 1); this.bagX.v -= 2.2; A.audio.sfx('hit_soft'); A.fx.hit({ at: this.bagO.getWorldPosition(new THREE.Vector3()).add(v.set(0, -1.25, .35)), size: .7, color: '#ffc83d' }); return; }
    b.model.sq.v -= 6; const n = performance.now(); if (n - (b.poked || 0) < 420) { b.fast = (b.fast || 0) + 1; if (b.fast > 3) { b.fast = 0; b.model.setMood('dizzy', 1.6); A.audio.sfx('boing'); this.#do(b, 'hurt'); b.poked = n; return; } } else b.fast = 0; b.poked = n;
    if (b === this.me) { this.emote = ((this.emote ?? -1) + 1) % EMOTES.length; const mine = A.wear(A.look).emote, e = this.emote % 2 === 0 && mine ? mine : EMOTES[this.emote]; A.audio.sfx('boing', { vol: .6 }); this.#do(b, e); this.em = e + ':' + (this.emN = (this.emN || 0) + 1); if (A.team.on) A.team.party.update(); } else { b.model.setMood('wow', .8); A.audio.sfx('boing', { vol: .6 }); this.#do(b, 'wave', .1); }
  }
  /** the bell rings and everybody leaps over the ropes into the field; returns how long that takes to see */
  launch() { if (!this.g.visible || this.going) return 0; this.going = 1; this.bell.v += 16; this.app.audio.sfx('bell'); for (const b of this.beans.values()) { b.state = 'go'; b.go = .16 + b.i * .09; b.off = false; b.model.sq.v -= 3; b.model.setMood('fight', 3); } return .95; }
  // ------------------------------------------------------------------ the camera
  /** the free part of the screen and how much of the scene has to fit into it */
  #room() { const k = parseFloat(document.documentElement.style.fontSize) || 100, W = innerWidth, H = innerHeight; if (this.name === 'locker') return { x: 11.2 * k, y: 1.1 * k, w: Math.max(3 * k, W - 11.4 * k), h: H - 4.55 * k, tall: 2.1, wide: 1.9, only: true }; const n = clamp(this.beans.size, 1, 4), r = this.app.ui.lobby.room(); return { ...r, tall: 2.12, wide: WIDE[n - 1] }; }
  #camera(dt) {
    const E = this.app.engine, c = E.camera, R = this.#room(), W = innerWidth, H = innerHeight, dist = clamp(Math.max(R.tall / (2 * T * R.h / H), R.wide / (2 * T * (W / H) * R.w / W)), 3.6, 13), only = R.only && this.me, to = { d: dist, x: only ? this.me.pos.x : 0, z: only ? this.me.pos.z : 0, sx: R.x + R.w / 2 - W / 2, sy: R.y + R.h / 2 - H / 2 };
    const s = this.view = this.view || { ...to, d: dist + 2.2 }; for (const k in to) s[k] = damp(s[k], to[k], k === 'sx' || k === 'sy' ? 6 : 4, dt); this.dist = s.d + s.z; this.px = damp(this.px || 0, this.mx, 2.5, dt); this.py = damp(this.py || 0, this.my, 2.5, dt); this.shake = damp(this.shake || 0, 0, 8, dt); this.camX = s.x;
    const up = this.going ? (this.lift = damp(this.lift || 0, 1.1, 2.2, dt)) : (this.lift = 0), t = this.t; w.set(s.x + this.px * .28 + Math.sin(t * .23) * .07, 1.02 - this.py * .10 + Math.sin(t * .31) * .03 + up * .5 + Math.sin(t * 60) * this.shake, s.z + s.d - up * .8);
    v.set(s.x + this.px * .05, .90 + up, s.z); c.fov = FOV; c.near = .1; c.position.copy(this.g.localToWorld(w)); c.up.set(0, 1, 0); c.lookAt(this.g.localToWorld(v)); c.aspect = W / H; c.setViewOffset(W, H, -s.sx, -s.sy, W, H); c.updateMatrixWorld(); E.focus.set(this.at.x, this.at.y + .5, this.at.z);
  }
  update(dt) {
    dt = Math.min(dt, .06); this.t += dt; const A = this.app; if (!this.g.visible) { A.world.update(dt, A.engine.camera); return; } if ((this.ask -= dt) <= 0) { this.ask = .2; this.#members(); }
    for (const b of this.beans.values()) this.#live(b, dt); this.g.position.y = this.at.y + Math.sin(this.t * .55) * .035; this.bagO.rotation.set(this.bagX.step(dt), Math.sin(this.t * .4) * .3, this.bag.step(dt) + Math.sin(this.t * .9) * .025); this.bellO.rotation.x = this.bell.step(dt); this.g.updateMatrixWorld(true); this.#camera(dt); A.world.update(dt, A.engine.camera);
    const L = []; if (this.name === 'lobby' && !this.going) for (const b of this.beans.values()) if (b.state === 'stand' && b.m) { const [x, y] = this.#screen(this.#at(b, 1.62 + b.top)); L.push({ id: b.id, x, y, name: b.m.name, level: b.m.level, ready: b.m.ready, leader: b.m.leader && this.beans.size > 1, you: b.m.you }); } A.ui.lobby.plates(L);
  }
}
