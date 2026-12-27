// How a bean looks and moves: skeleton, clips, face, sash, squash, and what it holds. Used in the game, in the lobby and in the menus.
import * as THREE from 'three';
import { assets } from '../core/assets.js'; import { facet } from '../core/facet.js'; import { ClipBank, Animator } from '../core/anim.js';
import { angle, clamp, damp, RAD, Spring } from '../core/util.js';

const LOW = new Set(['root', 'hips', 'sash1', 'sash2', 'legL1', 'legL2', 'footL', 'legR1', 'legR2', 'footR']);
export const LOOK = { body: '#ffb02e', belly: '#fff0cf', glove: '#ff6b57', sash: '#3a3550' };
let bank = null, mask = null; const pre = {}, q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
/** after assets.load('bean') */
export function beanBank() {
  if (bank) return bank; const r = assets.rigged('bean'); r.root.updateMatrixWorld(true); const l = []; r.root.traverse(o => { if (o.isBone) l.push(o); }); bank = new ClipBank(l).add(r.clips); mask = bank.names.map(n => LOW.has(n) ? 0 : 1);
  for (const b of l) pre[b.userData.name || b.name] = b.parent.getWorldQuaternion(new THREE.Quaternion()); return bank;
}
/** what a weapon needs: its models and its clips */
export async function loadWeapon(id) { await Promise.all([assets.load('w_' + id).catch(() => null), assets.load('anim_' + id).catch(() => null)]); beanBank().add(assets.clips('anim_' + id)); }

// face: brows (turn, height), eyes (open), mouth (wide, high, turned over)
const FACE = { calm: [-10, .02, 1, 1, 1, 0], fight: [0, -.004, .94, .85, 1, 0], strain: [6, -.012, .72, 1.25, 1.9, 0], hurt: [-20, .035, .55, .9, 1.4, 1], happy: [-22, .045, 1, 1.35, 1.5, 0], wow: [-24, .06, 1.12, .8, 3.2, 1], sad: [-34, .03, .8, .85, 1, 1], dizzy: [-14, .03, .35, .8, 1.8, 1] };

export class BeanModel {
  constructor(look) {
    const B = beanBank(); this.mat = facet({ tints: { 1: '#fff', 2: '#fff', 3: '#fff', 4: '#fff' } }); this.rig = assets.rigged('bean', this.mat); this.b = this.rig.bones; this.obj = new THREE.Group(); this.body = new THREE.Group(); this.obj.add(this.body); this.body.add(this.rig.root);
    this.anim = new Animator(B.names.map(n => this.b[n]), B, mask); this.held = []; this.parts = {}; this.sq = new Spring(260, 15, 0); this.sx = new Spring(60, 6); this.sz = new Spring(60, 6); this.roll = 0; this.lean = 0; this.legs = 0; this.blink = 2; this.mood = 'calm'; this.moodT = 0; this.f = FACE.calm.slice(); this.lookYaw = this.lookPitch = 0; this.t = Math.random() * 9; this.now = '';
    this.setLook(look || {});
  }
  setLook(l) { const c = this.look = { ...LOOK, ...l }; this.mat.userData.tint({ 1: c.body, 2: c.belly, 3: c.glove, 4: c.sash }); this.#dress(c.parts || []); }
  /** hat, face and back: [{ file, name, bone, at, spin, sway }] */
  #dress(list) {
    const key = JSON.stringify(list); if (key === this.dressed) return; this.dressed = key; for (const q of this.worn || []) q.obj.removeFromParent(); this.worn = []; if (!list.length) return; if (!this.mat2) { this.mat2 = facet(); this.mat2.userData.u.kbFlash = this.mat.userData.u.kbFlash; this.mat2.userData.u.kbFlashCol = this.mat.userData.u.kbFlashCol; }
    for (const p of list) { const o = this.b[p.bone] && assets.has(p.file) && assets.obj(p.file, p.name, this.mat2); if (!o) continue; if (p.at) o.position.set(...p.at); this.b[p.bone].add(o); this.worn.push({ obj: o, spin: p.spin || 0, sway: p.sway || 0 }); }
  }
  /** turns a bone further, in degrees around the model's axes (x: forward / back, y: turn left +, z: tilt) */
  turn(name, x, y, z) { const b = this.b[name], p = pre[name]; if (!b) return; q.setFromEuler(e.set(x * RAD, y * RAD, z * RAD)); v.set(q.x, q.y, q.z).applyQuaternion(PI.copy(p).invert()); b.quaternion.premultiply(q.set(v.x, v.y, v.z, q.w)); }
  /** list of { file, name, bone }; the first one that has a tip is the weapon's edge */
  hold(list) {
    for (const h of this.held) h.obj.removeFromParent(); this.held = []; this.edge = {};
    for (const l of list || []) { const o = l.make ? l.make() : assets.obj(l.file, l.name, l.mat); if (!o || !this.b[l.bone]) continue; this.b[l.bone].add(o); const h = { obj: o, bone: l.bone, tip: assets.point(l.file, l.name + '_tip'), base: assets.point(l.file, l.name + '_base') }; this.held.push(h); const s = l.bone.slice(-1); if (!this.edge[s]) this.edge[s] = h; }
  }
  /** world position of the end (or the start) of the blade */
  tip(s = 'R', o = new THREE.Vector3()) { const h = this.edge?.[s]; return h?.tip ? h.obj.localToWorld(o.copy(h.tip)) : this.grip(s, o); }
  base(s = 'R', o = new THREE.Vector3()) { const h = this.edge?.[s]; return h?.base ? h.obj.localToWorld(o.copy(h.base)) : this.grip(s, o); }
  grip(s = 'R', o = new THREE.Vector3()) { return this.b['grip' + s].getWorldPosition(o); }
  setMood(m, sec = 0) { this.mood = m; this.moodT = sec; }
  clip(n) { return bank.clips[n]; }
  /** plays one clip with the whole body (lobby, emotes, films) */
  play(n, o = {}) { const c = bank.clips[n]; if (!c) return 0; this.anim.up.list = o.fade === 0 ? [] : this.anim.up.list; const a = this.anim.low.play(c, { fade: .18, ...o }); this.anim.up.play(c, { fade: .18, ...o }); this.now = n; return a.clip.dur; }
  /** s: { legs: angle of the legs against the body, side: speed to its left, ahead: speed forward, spin: turning speed, rise } */
  update(dt, s = ZERO) {
    this.t += dt; this.anim.update(dt); this.anim.apply(); this.legs += angle(s.legs - this.legs) * (1 - Math.exp(-14 * dt)); if (Math.abs(this.legs) > .02) { const d = this.legs / RAD; this.turn('hips', 0, d, 0); this.turn('body1', 0, -d, 0); }
    if (Math.abs(this.lookYaw) + Math.abs(this.lookPitch) > .01) this.turn('body3', this.lookPitch / RAD * .6, this.lookYaw / RAD * .6, 0);
    this.sx.to = clamp(s.ahead * 7 - s.rise * 1.5, -40, 74); this.sz.to = clamp(s.side * -6 + s.spin * 5, -50, 50); const a = this.sx.step(dt), b = this.sz.step(dt), w = Math.sin(this.t * 9) * Math.min(9, Math.abs(s.ahead) * 1.4); this.turn('sash1', a * .55 + w, 0, b * .5); this.turn('sash2', a * .5 - w * 1.4, 0, b * .5);
    for (const p of this.worn) { if (p.spin) p.obj.rotation.y += p.spin * (1 + Math.abs(s.ahead) * .5) * dt; if (p.sway) p.obj.rotation.set((a * .8 + w * .5 + Math.sin(this.t * 1.7) * 1.5) * p.sway * RAD, 0, b * .3 * p.sway * RAD); }
    const k = 1 - Math.exp(-13 * dt); this.roll += (clamp(s.spin * -.035 * s.ahead, -.26, .26) - this.roll) * k; const u = this.sq.step(dt); this.body.scale.set(1 - u * .55, 1 + u, 1 - u * .55); this.body.rotation.set(0, 0, this.roll);
    this.#face(dt);
  }
  #face(dt) {
    if (this.moodT > 0 && (this.moodT -= dt) <= 0) this.mood = 'calm'; const F = FACE[this.mood] || FACE.calm, f = this.f; for (let i = 0; i < 6; i++) f[i] = damp(f[i], F[i], 22, dt);
    this.blink -= dt; if (this.blink < -.13) this.blink = 1.4 + Math.random() * 3.6; const open = Math.max(.08, f[2] * (this.blink < 0 ? Math.abs(this.blink + .065) / .065 : 1)), b = this.b;
    b.eyeL.scale.set(1, open, 1); b.eyeR.scale.set(1, open, 1); this.turn('browL', 0, 0, f[0]); this.turn('browR', 0, 0, -f[0]); b.browL.position.y += f[1]; b.browR.position.y += f[1]; b.mouth.scale.set(f[3], f[4] * (1 - 2 * f[5]) || .01, 1);
  }
  dispose() { this.hold([]); this.obj.removeFromParent(); this.mat.dispose(); this.mat2?.dispose(); }
}
const ZERO = { legs: 0, side: 0, ahead: 0, spin: 0, rise: 0 }, PI = new THREE.Quaternion();
