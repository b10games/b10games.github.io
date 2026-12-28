// The wheel that picks a map: a short film on a stage of its own, far above every world. Your bean jumps up, hangs on a handle and pulls the giant wheel down with its whole weight; friends stand beside it and cheer.
// Interface: load() · open({ map, seed, me: look, friends: [looks], maps }) · update(dt) · skip() · close(); the app listens to onWin() (the wheel stands still, the map is known) and onEnd().
// The stage looks to +z, the axle of the wheel is H above its floor. The wheel turns by the clip `wheel_go` until the bean lets go, then by real physics: every handle that passes bends the glove on top and loses speed.
import * as THREE from 'three';
import { assets } from '../core/assets.js';
import { facet, facetUniforms } from '../core/facet.js';
import { mat, plain } from './mats.js';
import { SHOW, ROLL } from '../audio/show.js';
import { BeanModel, beanBank } from '../game/beanmodel.js';
import { clamp, damp, dampAngle, easeOut, lerp, pick, rng, smooth, Spring, RAD, TAU } from '../core/util.js';

const H = 3.55, HINGE = 7.67, UP = 900, STEP = 36 * RAD, v = new THREE.Vector3(), w = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E3 = new THREE.Euler(), col = new THREE.Color();
// ------------------------------------------------------------------ how it turns
// blender/anim_wheel.py has the same numbers: the hand catches the handle at 9 o'clock (180 degrees), pulls, and lets go at 300
const CATCH = .42, PULL = 1.80, LET = PULL + .54, pulled = t => { if (t < CATCH) return 180; const s = t - CATCH, a = 182.2 - 2.2 * Math.cos(13 * s) * Math.exp(-4 * s); return t < PULL ? a : a + (300 - a) * Math.min(1, (t - PULL) / .54) ** 2.7; };
const ARM = .97, TOP = 3.40, FAT = .15, HZ = 480;
/** how far (radians) a handle that stands `q` past the top bends the glove; null: it does not reach it */
const touch = q => { const x = Math.sin(q) * TOP, y = HINGE - H - Math.cos(q) * TOP, r = Math.hypot(x, y); return r > ARM ? null : Math.atan2(x, y) + Math.asin(Math.min(1, FAT / r)); };
// speeds (radians per second) with which the wheel just gets over one more handle at the end, with almost no speed left
const SPEEDS = [9.7737, 10.0092, 10.2441, 10.4819, 10.7136];
/** the whole turn: angles of wheel and glove, 480 per second, from the moment the hand pulls; ticks = when a handle slips past */
export function spin(speed) {
  const A = [], P = [], ticks = [], h = 1 / HZ; let q = -18 * RAD + (pulled(PULL) - 180) * RAD, a = pulled(PULL) * RAD, om = 0, p = 0, pv = 0, still = 0, last = 9; const go = LET - PULL;
  for (let i = 0; i < 16 * HZ; i++) {
    const t = i * h, free = t >= go; let f = touch(q), tq = 0; if (f === null && q > 0) { ticks.push(t); last = om; q -= STEP; f = touch(q); }
    pv += (-900 * p - 13 * pv) * h; p += pv * h; if (f !== null && p <= f) { const b = touch(q - .004), d = b === null ? 0 : Math.max(0, (f - b) / .004); p = f; pv = d * om; if (f > 0) tq = .5 * f * d; }
    if (!free) om = (pulled(PULL + t + h) * RAD - a) / h; else { if (!still && t - h < go) om = speed; if (om > 0) om = Math.max(0, om - (.12 + .36 * om + tq) * h); else if (om < 0) om = Math.min(0, om + (.12 - .36 * om - tq) * h); else if (tq > .2) om = -(tq - .12) * h; }
    a += om * h; q += om * h; A.push(a); P.push(p); if (free && om === 0 && tq <= .2) { if ((still += h) > .4) break; } else still = 0;
  }
  return { A, P, ticks, end: A.length / HZ - still, last };
}
/** ten fields for any number of maps: the maps take turns, and the same one never stands beside itself */
export const fields = n => { const l = Array.from({ length: 10 }, (_, i) => i % n); if (n > 2 && l[9] === l[0]) l[9] = 1; return l; };

// ------------------------------------------------------------------ the film: when things happen (seconds)
const RUB = 2.1, GO = 3.1, HANG = GO + CATCH, SLAM = GO + PULL, FREE = GO + LET, GONE = GO + 2.6, DROP = FREE + 1.35, JUMP = new THREE.Vector3(-3.05, 0, .95), PLACE = new THREE.Vector3(2.65, 0, 3.35), MATES = [[3.65, 2.35], [4.55, 1.3], [5.35, .2]];
const LAMPS = 10, SHREDS = 340, FANS = ['fan_a', 'fan_b', 'fan_c'], PARTY = ['#ffc83d', '#ff6b57', '#f6e8cc', '#5ff0b4', '#6fb8ff', '#c58bff'];
const BEAM_V = 'varying vec3 vP; varying float vL; void main() { vL = position.z; vec4 p = modelViewMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * p; }';
const BEAM_F = 'varying vec3 vP; varying float vL; uniform vec3 c; uniform float k, len; void main() { vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); float e = abs(dot(n, normalize(vP))), f = 1. - vL / len; gl_FragColor = vec4(c * k * (.15 + .85 * e * e) * f * f * smoothstep(3.5, 9., -vP.z), 1.); }';
const SWAY = '{ float fH = max(0., 11.4 - position.y); transformed.z += sin(kbTime * 1.1 + position.x * 1.9) * .011 * fH; transformed.x += sin(kbTime * .7 + position.y * .6) * .004 * fH; }';

export class WheelFilm {
  constructor(app) { this.app = app; this.on = false; this.g = new THREE.Group(); this.g.position.y = UP; this.g.visible = false; this.beans = []; this.onWin = this.onEnd = null; this.shakeS = new Spring(90, 9); }
  load() { return this.wait ||= Promise.all([assets.load('wheel'), assets.load('anim_wheel')]).then(() => { beanBank().add(assets.clips('anim_wheel')); this.app.audio.add?.(SHOW); this.#build(); this.#warm(); }).catch(e => { this.wait = null; throw e; }); }
  get ready() { return !!this.W; }
  // ------------------------------------------------------------------ the stage
  #put(n, to, m, shadow = true) { const o = assets.obj('wheel', n, m); o.traverse(q => { if (q.isMesh) q.castShadow = shadow; }); to.add(o); return o; }
  #geo(n) { let m = null; assets.find('wheel', n).traverse(o => { if (o.isMesh) m = o; }); return plain(m); }
  #build() {
    const g = this.g, m = this.mat = mat({ see: false }), put = (n, to = g, k = m, s = true) => this.#put(n, to, k, s), cloth = mat({ see: false, key: 'cloth', patch: s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float kbTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY); } });
    put('stage', g, m, false); put('stand'); this.rays = put('rays', g, m, false); this.rays.position.set(0, H + .6, -5.8); put('curtain', g, cloth); put('curtain', g, cloth).scale.x = -1; put('valance', g, cloth, false);
    const W = this.W = new THREE.Group(); W.position.y = H; g.add(W); put('wheel', W); put('hub', W); this.glove = put('pointer'); this.glove.position.y = HINGE; this.mark = put('mark', g, mat({ see: false, tints: { 1: '#fff' } })); this.mark.position.set(0, HINGE + 1.42, .02 - .72); this.mark.visible = true;
    this.fields = Array.from({ length: 10 }, (_, k) => { const fm = mat({ see: false, tints: { 1: '#fff', 2: '#fff', 3: '#fff' }, key: 'field' }), o = put('wedge', W, fm); o.rotation.z = (k + 1) * STEP; return { o, mat: fm, sign: null, a: (126 + 36 * k) * RAD }; });
    this.lamps = new THREE.InstancedMesh(this.#geo('lamp'), mat({ see: false, key: 'lamp' }), LAMPS); this.lamps.castShadow = false; this.lamps.frustumCulled = false; for (let k = 0; k < LAMPS; k++) { const a = (126 + 36 * k) * RAD; this.lamps.setMatrixAt(k, M4.compose(v.set(Math.cos(a) * 2.605, Math.sin(a) * 2.605, .33), Q4.setFromEuler(E3.set(0, 0, a - Math.PI / 2)), w.set(1, 1, 1))); this.lamps.setColorAt(k, col.set('#fff')); } W.add(this.lamps);
    // lamps and their light
    this.spots = [[-4.7, 9.5, 2.3, '#ffe2ae', 1], [4.7, 9.5, 2.3, '#ffe2ae', 1], [-3.9, .5, -2.6, '#a66bff', 0], [3.9, .5, -2.6, '#ff6bb0', 0]].map(([x, y, z, c, above], i) => { const o = put('spot'); o.position.set(x, y, z); const len = 13, cone = new THREE.ConeGeometry(above ? 2.3 : 1.5, len, 8, 1, true).translate(0, -len / 2, 0).rotateX(-Math.PI / 2), u = { c: { value: new THREE.Color(c) }, k: { value: 0 }, len: { value: len } }, b = new THREE.Mesh(cone, new THREE.ShaderMaterial({ vertexShader: BEAM_V, fragmentShader: BEAM_F, uniforms: u, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); b.position.z = .35; b.castShadow = false; o.add(b); return { o, u, above, i, aim: new THREE.Vector3(0, H, 0), to: new THREE.Vector3(0, H, 0) }; });
    for (const x of [-1, 1]) { const c = put('cannon'); c.position.set(x * 6.1, -.72, 3.9); c.rotation.set(.12, 0, x * .42); c.userData.x = x; (this.cannons ||= []).push(c); }
    // the audience
    const r = rng(5), rows = [[8.5, -1.02, 15], [9.9, -.80, 14], [11.3, -.56, 13]], per = FANS.map(() => []); for (const [z, y, n] of rows) for (let i = 0; i < n; i++) per[r() * 3 | 0].push({ x: (i - (n - 1) / 2) * 1.36 + (r() - .5) * .5, y, z: z + (r() - .5) * .5, s: .92 + r() * .34, p: r() * 6.28, f: 5.5 + r() * 2.6, t: Math.PI + (r() - .5) * .5 });
    this.fans = FANS.map((n, i) => { const o = new THREE.InstancedMesh(this.#geo(n), m, per[i].length); o.castShadow = o.receiveShadow = false; o.frustumCulled = false; g.add(o); return { o, l: per[i] }; });
    // confetti: small folded pieces
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, 0, .16, .36, .5, 0, 0, -.5, 0, 0, .5, 0, 0, 0, .16, -.36], 3)); cg.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: 6 }, () => [1, 1, 1, .9]).flat(), 4)); cg.computeVertexNormals();
    const cm = this.conf = new THREE.InstancedMesh(cg, facet({ double: true, key: 'conf' }), SHREDS); cm.frustumCulled = false; cm.castShadow = false; for (let i = 0; i < SHREDS; i++) cm.setColorAt(i, col.set('#fff')); this.bits = Array.from({ length: SHREDS }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), a: 0, w: 0, x: 0, z: 1, s: 0, on: false })); g.add(cm);
    this.prize = new THREE.Group(); this.prizeMat = mat({ see: false, key: 'prize' }); this.starMat = mat({ see: false, tints: { 1: '#fff', 2: '#fff', 3: '#fff' }, key: 'field' }); g.add(this.prize); this.app.engine.scene.add(g);
  }
  /** draws it once in a tiny hidden picture, so that the film begins without a pause */
  #warm() { const E = this.app.engine, R = E.r, rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }), old = R.getRenderTarget(), c = new THREE.PerspectiveCamera(70, 1, .1, 60); c.position.set(0, UP + 3.5, 13); c.lookAt(0, UP + 3.5, 0); c.updateMatrixWorld(); this.g.visible = true; R.setRenderTarget(rt); R.render(E.scene, c); R.setRenderTarget(old); rt.dispose(); this.g.visible = false; }
  // ------------------------------------------------------------------ begin and end
  open(o) {
    const A = this.app, E = A.engine, r = this.r = rng(o.seed || 1); this.o = o; this.on = true; this.T = 0; this.ended = false; this.won = false; this.solo = !o.friends?.length;
    const S = this.S = spin(SPEEDS[r() * SPEEDS.length | 0]), turn = S.A[S.A.length - 1] - Math.PI, mod = k => (k % 10 + 10) % 10, top = mod(Math.round((-STEP - turn) / STEP)), seq = fields(o.maps.length), at = pick(seq.map((m, i) => o.maps[m].id === o.map ? i : -1).filter(i => i >= 0), r);
    this.fields.forEach((f, k) => { const map = f.map = o.maps[seq[mod(k - top + at)]], [a, b, c] = map.colors; f.mat.userData.tint({ 1: a, 2: b, 3: c }); f.mat.userData.u.kbFlash.value = 0; f.sign?.removeFromParent(); f.sign = this.#put('em_' + map.id, this.W, this.mat); f.sign.position.set(Math.cos(f.a) * 1.42, Math.sin(f.a) * 1.42, .16); f.sign.rotation.z = f.a - Math.PI / 2; f.o.scale.setScalar(1); f.o.position.z = 0; });
    this.top = this.fields[top]; this.rest = turn + this.top.a - Math.PI / 2; this.rest -= Math.round(this.rest / TAU) * TAU; this.winAt = SLAM + S.ticks[S.ticks.length - 1] + .46; this.endAt = this.winAt + 4.7; this.prize.clear(); this.prize.visible = false; this.n = 0; this.pulse = 0; this.ex = .2;
    for (const b of this.bits) { b.on = false; b.p.y = -99; } this.#shreds(0); for (const s of this.spots) s.u.k.value = 0;
    this.me = this.#bean(o.me); this.mates = (o.friends || []).slice(0, 3).map((l, i) => { const b = this.#bean(l); b.model.obj.position.set(MATES[i][0], 0, MATES[i][1]); b.yaw = -1.25 - i * .1; b.model.play('idle', { loop: true, fade: 0 }); return b; });
    this.base = null; E.mood('wheel'); this.base = { sun: E.sun.intensity, env: E.scene.environmentIntensity, sky: facetUniforms.kbSky.value.clone(), gnd: facetUniforms.kbGnd.value.clone() }; this.lv = .1; this.g.visible = true; A.audio.music?.('wheel', { fade: .4 }); A.fx?.clear(); this.#script(); this.update(0);
  }
  #bean(look) { const model = new BeanModel(look || {}); this.g.add(model.obj); const b = { model, yaw: 0, act: 0 }; this.beans.push(b); return b; }
  close() {
    if (!this.on) return; this.on = false; this.g.visible = false; for (const b of this.beans) b.model.dispose(); this.beans = []; this.mates = []; this.me = null; const E = this.app.engine; if (this.base) { E.sun.intensity = this.base.sun; E.scene.environmentIntensity = this.base.env; facetUniforms.kbSky.value.copy(this.base.sky); facetUniforms.kbGnd.value.copy(this.base.gnd); } E.camera.up.set(0, 1, 0); this.app.fx?.clear();
  }
  /** straight to the moment when the map is known */
  skip() { if (!this.on || this.ended) return; if (this.T >= this.winAt) { this.T = Math.max(this.T, this.endAt - .45); return; } this.q = this.q.filter(e => e[0] >= this.winAt); this.T = this.winAt; this.lv = 1; this.#home(); this.app.engine.fade = 0; }
  // ------------------------------------------------------------------ what happens
  #sfx(n, o) { this.app.audio.sfx(n, o); }
  #at(x, y, z) { return new THREE.Vector3(x, UP + y, z); }
  #all(clip, o = {}, gap = .12) { this.mates.forEach((b, i) => { b.then = [clip, i * gap, o]; }); }
  #home() { const b = this.me; b.state = 'there'; b.model.obj.visible = true; b.model.obj.position.copy(PLACE); b.yaw = -1.35; b.model.play('wheel_watch', { loop: true, fade: .1 }); }
  #script() {
    const q = [], on = (t, f) => q.push([t, f]), b = this.me, m = b.model, A = this.app, fx = A.fx, T = this.winAt, last = this.S.ticks.slice(-5).map(t => t + SLAM); b.state = 'wait'; m.obj.position.copy(JUMP); b.yaw = Math.PI - .55; m.obj.rotation.y = b.yaw; m.play('idle', { loop: true, fade: 0 });
    on(.12, () => this.#sfx('wheel_lamp', { pitch: .8 })); on(.34, () => { this.spots[0].on = true; this.#sfx('wheel_lamp', { pitch: 1 }); }); on(.62, () => { this.spots[1].on = true; this.#sfx('wheel_lamp', { pitch: 1.12 }); this.#sfx('crowd_murmur'); }); for (let k = 0; k < 10; k++) on(.72 + k * .05, () => this.#sfx('wheel_tick', { pitch: .9 + k * .06, vol: .4 }));
    on(.3, () => m.play('wheel_look', { fade: .2 })); on(.9, () => this.#all('wave', {}, .3));
    on(RUB, () => { b.yaw = m.obj.rotation.y = .28; m.play('wheel_rub', { fade: 0 }); m.setMood('fight', 1.4); this.#all('wheel_pump', { loop: true }); this.#sfx('rub'); }); on(RUB + .74, () => { m.sq.v -= 3; });
    on(GO, () => { b.state = 'go'; m.obj.position.set(0, 0, 0); b.yaw = m.obj.rotation.y = 0; m.play('wheel_go', { fade: 0 }); m.setMood('strain', .6); }); on(GO + .1, () => { this.#sfx('jump'); fx.puff({ at: this.#at(JUMP.x, .05, JUMP.z), n: 8, color: '#efe6ff', size: .15, spread: .7, up: .25, life: .42 }); });
    on(HANG, () => { this.shakeS.v += 1.1; this.#sfx('wheel_creak'); fx.hit({ at: this.#at(-3.05, H, .15), size: .8, color: '#ffc83d' }); this.ex = .5; }); on(HANG + .3, () => { m.setMood('wow', .55); this.#all('laugh'); this.ex = .15; }); on(HANG + .78, () => { m.setMood('strain', 2.2); this.#sfx('wheel_strain'); this.#all('wheel_pump', { loop: true }); });
    on(SLAM + .06, () => { this.shakeS.v += 5; this.#sfx('wheel_slam'); this.#sfx('crowd_cheer', { vol: .7 }); this.#sfx('wheel_whoosh', { delay: .12 }); this.ex = 1; this.trail = fx.trail({ base: () => this.#grip(2.7), tip: () => this.#grip(3.5), color: '#ffc83d', core: '#fff6d8', life: .32 }); this.#all('wheel_cheer', { loop: true }); fx.light({ at: this.#at(-2, H, 2), color: '#ffd98a', power: 1.4, r: 12, life: .5 }); });
    on(FREE, () => { this.shakeS.v += 2.5; m.setMood('wow', 2); fx.shards({ at: this.#at(1.5, .9, .3), n: 12, colors: ['#ffc83d', '#fff3cf', '#ff6b57'], speed: 7, up: 4, size: .12, life: .9, glow: true }); }); on(FREE + .45, () => this.trail?.stop());
    on(GONE, () => { b.state = 'fly'; m.obj.visible = false; this.ex = .85; }); on(DROP - .62, () => { m.obj.visible = true; b.fall = 0; b.state = 'drop'; m.play('wheel_fly', { loop: true, fade: 0 }); this.#sfx('fall_whistle'); }); on(DROP - .5, () => this.#all('wave'));
    on(DROP, () => { b.state = 'slide'; b.slide = 0; m.sq.v -= 9; m.play('wheel_stop', { fade: 0, speed: .62 }); m.setMood('dizzy', 1.0); this.shakeS.v += 2.4; this.#sfx('land'); this.#sfx('skid'); fx.puff({ at: this.#at(PLACE.x - 2.1, .05, PLACE.z), n: 14, color: '#efe6ff', size: .11, spread: .9, up: .3, life: .45 }); this.#all('laugh', {}, .16); });
    on(DROP + .85, () => { b.state = 'there'; m.play('wheel_watch', { loop: true, fade: .16 }); m.setMood('happy', 1.4); this.ex = .6; this.#all('wheel_cheer', { loop: true }); });
    on(last[0] - .3, () => { m.play('wheel_will', { loop: true, fade: .25 }); m.setMood('strain', 9); this.ex = .3; this.#all('wheel_pump', { loop: true }); }); on(T - ROLL - .02, () => this.#sfx('drum_roll')); on(last[1] - .2, () => this.#sfx('crowd_ooh')); on(last[2] - .1, () => { this.ex = .04; this.#all('wheel_watch', { loop: true }, .05); this.mates.forEach(q => q.model.setMood('wow', 4)); });
    on(last[4], () => { this.shakeS.v += 1.6; this.#sfx('wheel_tock'); this.ex = .5; }); on(T, () => this.#win()); for (const [d, n] of [[.02, 90], [.5, 60], [1.05, 60], [1.7, 40]]) on(T + d, () => this.#shoot(n)); on(T + .7, () => { m.play('wheel_cheer', { loop: true, fade: .1 }); }); on(T + 1.75, () => { this.prize.visible = false; if (this.solo) m.play('dance1', { loop: true }); }); on(T + 1.95, () => this.#sfx('crowd_cheer', { vol: .8, pitch: 1.06 }));
    this.q = q.sort((x, y) => x[0] - y[0]);
  }
  #win() {
    const o = this.o, m = this.me.model, fx = this.app.fx, F = this.top, map = F.map; this.won = true; this.ex = 1.25; this.shakeS.v += 6; this.#sfx('wheel_win'); this.#sfx('crowd_cheer'); m.setMood('happy', 9); m.play('wheel_cheer', { loop: true, fade: .08 }); this.mates.forEach((b, i) => { b.model.setMood('happy', 9); b.then = [i === 1 ? 'dance1' : 'wheel_cheer', i * .07, { loop: true }]; });
    for (const f of this.fields) if (f !== F) { const [a, b, c] = f.map.colors.map(x => '#' + col.set(x).multiplyScalar(.22).getHexString()); f.mat.userData.tint({ 1: a, 2: b, 3: c }); }
    F.sign.visible = false; this.#put('em_' + map.id, this.prize, this.prizeMat).position.z = .14; this.star = this.#put('burst', this.prize, this.starMat); this.starMat.userData.tint({ 1: map.colors[0], 2: map.colors[1], 3: map.colors[2] }); this.prize.visible = true; fx.boom({ at: this.#at(0, H + 1.5, .7), r: 1.7, color: map.colors[0], color2: '#fff3cf', kind: 'light' }); fx.ring({ at: this.#at(0, .06, 2.2), r: 6, h: .7, color: map.colors[0], life: .8, flat: true }); fx.light({ at: this.#at(0, 4.6, 4), color: '#fff0c8', power: 2.2, r: 16, life: 1.2 }); fx.shards({ at: this.#at(0, H + 1.6, .8), n: 26, colors: [map.colors[0], '#ffffff', '#ffc83d'], speed: 8, up: 4, size: .16, life: 1.2, glow: true }); this.onWin?.(map);
  }
  /** a point on the handle that the hand holds */
  #grip(r) { const a = this.a || Math.PI; return this.#at(Math.cos(a) * r, H + Math.sin(a) * r, .1); }
  #shoot(n) {
    this.#sfx('confetti'); const r = this.r, c = [...this.top.map.colors.slice(0, 1), ...PARTY]; for (const k of this.cannons) { k.userData.kick = 1; const x = k.userData.x; for (let i = 0; i < n / 2; i++) { const b = this.bits[this.n = (this.n + 1) % SHREDS], a = .42 + (r() - .5) * .5, s = 9 + r() * 7; b.on = true; b.p.set(x * 5.7, .35, 3.9); b.v.set(-x * Math.sin(a) * s, Math.cos(a) * s, (r() - .5) * 5 - 1); b.a = r() * 6; b.w = (r() - .5) * 22; b.x = r() - .5; b.z = r() - .5; b.s = .12 + r() * .12; b.f = r() * 6; this.conf.setColorAt(this.n, col.set(c[r() * c.length | 0])); } } this.conf.instanceColor.needsUpdate = true;
  }
  #shreds(dt) {
    let i = -1; for (const b of this.bits) { i++; if (b.on) { const k = Math.exp(-1.9 * dt); b.v.x *= k; b.v.z *= k; b.v.y = b.v.y * Math.exp(-(b.v.y > 0 ? 1.7 : 2.6) * dt) - 8.5 * dt; b.f += dt * 5; b.p.addScaledVector(b.v, dt); b.p.x += Math.sin(b.f) * dt * .7; b.a += b.w * dt; if (b.p.y < .04 && b.p.x * b.p.x + b.p.z * b.p.z < 39) { b.p.y = .04; b.on = false; b.a = 0; } else if (b.p.y < -4) { b.on = false; b.s = 0; } } this.conf.setMatrixAt(i, M4.compose(b.p, Q4.setFromAxisAngle(v.set(b.x, .5, b.z).normalize(), b.a), w.setScalar(b.s || 1e-5))); } this.conf.instanceMatrix.needsUpdate = true;
  }
  // ------------------------------------------------------------------ every frame
  update(dt) {
    if (!this.on) return; dt = Math.min(dt, .05); const was = this.T, T = this.T += dt, A = this.app, E = A.engine; while (this.q.length && this.q[0][0] <= T) this.q.shift()[1]();
    this.#turn(T, was); this.#lights(dt, T); this.#bodies(dt, T); this.#shreds(dt); this.rays.rotation.z -= dt * (this.won ? .22 : .05 + Math.min(.3, this.speed * .02)); this.#camera(dt, T);
    const inn = 1 - smooth(T / .45), out = smooth((T - this.endAt + .4) / .4); if (!this.dry) E.fade = Math.max(this.T > 3 ? 0 : inn, out); if (T >= this.endAt && !this.ended) { this.ended = true; this.onEnd?.(); }
  }
  #turn(T, was) {
    const S = this.S, t = T - SLAM; let a, p = 0; if (t < 0) a = pulled(T - GO) * RAD; else { const x = Math.min(S.A.length - 1.001, t * HZ), i = x | 0, k = x - i; a = lerp(S.A[i], S.A[i + 1], k); p = lerp(S.P[i], S.P[i + 1], k); const n = S.ticks.length; let c = this.tick || 0; if (t < .02) c = 0; let hit = 0; while (c < n && S.ticks[c] <= t) { c++; hit++; } this.tick = c; if (hit && c < n) { const s = clamp(this.speed / 10); this.pulse = 1; if (T - (this.rang || 0) > .05) { this.rang = T; this.#sfx('wheel_tick', { pitch: .82 + s * .5, vol: .55 + (1 - s) * .45 }); } } }
    this.speed = t < 0 ? 0 : T > was ? Math.max(0, (a - (this.a ?? a)) / (T - was)) : 0; this.a = a; const lock = easeOut((T - this.winAt) / .34, 3); this.W.rotation.z = a - Math.PI - (this.won ? this.rest * lock : 0); this.stab = damp(this.stab || 0, 0, 7, T - was); this.glove.rotation.z = -p; this.glove.position.y = HINGE - (this.won ? Math.sin(clamp((T - this.winAt) / .3) * Math.PI) * .22 : 0);
    if (this.won) { const F = this.top, k = T - this.winAt; F.mat.userData.u.kbFlash.value = Math.max(0, .75 - k * 2) + .10 * Math.max(0, Math.sin(k * 9)); F.mat.userData.u.kbFlashCol.value.set('#fff4d0'); F.o.scale.setScalar(1 + .05 * easeOut(k / .3)); F.o.position.z = .10 * easeOut(k / .3); const e = easeOut((k - .02) / .85, 3), P = this.prize; P.position.set(0, lerp(H + 1.42, 3.55, e) + Math.sin(e * Math.PI) * .9 + Math.sin(k * 2.2) * .06 * e, lerp(.5, 4.6, e)); P.scale.setScalar(lerp(1, 2.3, e) * (1 + Math.sin(clamp(k / .85) * Math.PI) * .12)); this.prizeMat.userData.u.kbFlash.value = Math.max(.14, .8 - k * 2.2); P.rotation.set(0, (1 - e) * -TAU * 2.0 + Math.sin(k * 1.7) * .26 * e, Math.sin(k * 2.6) * .05 * e); const g = easeOut((k - .35) / .5, 3); this.star.scale.setScalar(Math.max(.01, g * (1 + Math.sin(k * 9) * .03))); this.star.rotation.z = k * .7; this.starMat.userData.u.kbFlash.value = .16 + .1 * Math.sin(k * 9); this.starMat.userData.u.kbFlashCol.value.set(this.top.map.colors[0]); }
  }
  #lights(dt, T) {
    const E = this.app.engine, B = this.base; this.lv = damp(this.lv, T < .34 ? .07 : T < .62 ? .45 : T < 1 ? .8 : T > this.winAt - 2.2 && !this.won ? .62 : this.won && T > this.winAt + .5 ? .74 : 1, this.won ? 7 : 6, dt); const k = this.lv; E.sun.intensity = B.sun * k; E.scene.environmentIntensity = B.env * (.35 + .65 * k); facetUniforms.kbSky.value.copy(B.sky).multiplyScalar(.35 + .65 * k); facetUniforms.kbGnd.value.copy(B.gnd).multiplyScalar(.35 + .65 * k); this.pulse = damp(this.pulse, 0, 9, dt);
    for (let i = 0; i < LAMPS; i++) { const start = clamp((T - .72 - i * .05) * 12), fast = this.speed > 2.4, on = this.won ? (T * 8 + (i % 2)) % 2 < 1 : fast ? (i + (T * 16 | 0)) % 3 === 0 : T > SLAM ? this.pulse > .35 : ((i - T * 5) % 5 + 5) % 5 < 1.6; this.lamps.setColorAt(i, col.set('#ffffff').multiplyScalar(start * (on ? 1.5 : .22) + .03)); } this.lamps.instanceColor.needsUpdate = true;
    const me = this.me.model.obj.position, spin = clamp(this.speed / 6); for (const s of this.spots) {
      const i = s.i, sd = i % 2 ? 1 : -1; let k2 = 0; if (s.above) { k2 = T > (i ? .62 : .34) ? .36 : 0; if (this.won) s.to.set(PLACE.x * (i ? 1.6 : 1), 0, i ? 1.6 : 3); else if (T < SLAM) s.to.set(i ? 0 : -3.0, i ? H : T < GO ? .8 : H - .8, i ? 0 : .8); else if (this.me.state === 'slide' || this.me.state === 'there') s.to.set(i ? PLACE.x : Math.sin(T * 2.1) * 2 * spin, i ? .8 : H, i ? PLACE.z : 0); else s.to.set(Math.sin(T * 2.1 + i * 2) * 2.4, H + Math.cos(T * 1.7 + i) * 1.6, 0); } else { k2 = this.won ? .62 : .34 * spin; s.to.set(sd * (4.2 + Math.sin(T * 1.8 + i * 1.7) * 3.6), 11, -1.2); }
      s.aim.x = damp(s.aim.x, s.to.x, 5, dt); s.aim.y = damp(s.aim.y, s.to.y, 5, dt); s.aim.z = damp(s.aim.z, s.to.z, 5, dt); s.o.lookAt(w.copy(s.aim).setY(s.aim.y + UP)); s.u.k.value = damp(s.u.k.value, k2, 9, dt);
    }
    this.exc = damp(this.exc ?? .2, this.ex, 4, dt); for (const F of this.fans) { F.l.forEach((f, i) => { const j = Math.max(0, Math.sin(T * f.f + f.p)) * this.exc, y = f.y + j * .42; F.o.setMatrixAt(i, M4.compose(v.set(f.x + Math.sin(T * 1.3 + f.p) * .05, y, f.z), Q4.setFromEuler(E3.set(0, f.t + Math.sin(T * .8 + f.p) * .1, Math.sin(T * f.f * .5 + f.p) * .09 * this.exc)), w.set(f.s, f.s * (1 + j * .06), f.s))); }); F.o.instanceMatrix.needsUpdate = true; }
    for (const c of this.cannons) { c.userData.kick = damp(c.userData.kick || 0, 0, 9, dt); c.scale.set(1 + c.userData.kick * .18, 1 - c.userData.kick * .3, 1 + c.userData.kick * .18); } this.glow = me;
  }
  #bodies(dt, T) {
    const b = this.me, o = b.model.obj; if (b.state === 'drop') { b.fall += dt; const k = b.fall / .62; o.position.set(lerp(-1.6, PLACE.x - 2.2, k), .2 + 6.2 * (1 - k * k), lerp(1.8, PLACE.z, k)); o.rotation.y = 0; } else if (b.state === 'slide') { b.slide += dt; o.position.set(PLACE.x - 2.2 + 2.2 * easeOut(b.slide / .8, 3), 0, PLACE.z); b.yaw = -1.35; o.rotation.y = lerp(-.9, -.5, clamp(b.slide / .8)); if (b.slide < .5 && Math.random() < dt * 22) this.app.fx.puff({ at: this.#at(o.position.x, .04, o.position.z), n: 2, color: '#efe6ff', size: .09, spread: .35, up: .3, life: .36 }); } else if (b.state !== 'go') { const to = this.won ? (this.solo ? .25 : .5) : b.yaw; o.rotation.y = dampAngle(o.rotation.y, to, 7, dt); }
    this.mates.forEach((q, i) => { if (q.then && (q.then[1] -= dt) <= 0) { const [c, , p] = q.then; q.then = null; q.model.play(c, { fade: .16, again: true, ...p }); } const watch = this.won ? .5 - i * .08 : b.state === 'slide' ? -1.2 : q.yaw; q.model.obj.rotation.y = dampAngle(q.model.obj.rotation.y, watch, 6, dt); });
    for (const q of this.beans) q.model.update(dt);
  }
  // ------------------------------------------------------------------ the camera: one picture after the other
  #shot(T) {
    const s = this.solo, W = this.winAt, last = this.S.ticks.map(t => t + SLAM), L = last.length, k = (a, b) => clamp((T - a) / (b - a)), e = (a, b) => smooth(k(a, b)), mix = (a, b, t) => a + (b - a) * t;
    if (T < RUB) { const t = e(.15, RUB + .1); return [mix(.6, -.8, t), mix(8.2, 1.15, t), mix(7.6, 14.2, t), mix(0, -.6, t), mix(8.9, 3.75, t), 0, mix(34, 39, t), 0]; }
    if (T < GO) { const t = e(RUB, GO); return [mix(-2.5, -2.75, t), .86, mix(4.5, 3.9, t), mix(-2.95, -3.0, t), mix(1.02, .98, t), .9, 34, -2]; }
    if (T < HANG + .16) { const t = e(GO + .05, HANG + .1); return [-.9, mix(.7, 1.5, t), 6.9, mix(-2.6, -2.75, t), mix(1.0, 2.9, t), .2, 46, 0]; }
    if (T < SLAM - .06) { const t = e(HANG + .16, SLAM - .06); return [mix(-1.9, -2.45, t), mix(3.05, 2.75, t), mix(4.6, 3.75, t), -3.05, mix(2.72, 2.78, t), .2, 36, mix(3, -2, t)]; }
    if (T < FREE + .42) { const t = e(SLAM + .1, FREE + .3); return [mix(-2.0, .4, t), mix(1.5, .95, t), mix(5.6, 7.4, t), mix(-2.3, 1.1, t), mix(2.6, 2.5, t), 0, mix(48, 58, t), mix(-5, 5, t)]; }
    if (T < DROP - .5) { const t = k(FREE + .42, DROP - .5); return [mix(-2.2, -1.6, t), mix(1.3, 1.7, t), mix(4.6, 4.2, t), mix(.6, .4, t), mix(4.3, 4.6, t), 0, 56, 9]; }
    const far = last[L - 8] - .1; if (T < Math.min(far, DROP + 1.7)) { const t = e(DROP - .5, DROP + 1.6); return s ? [mix(1.1, 1.9, t), mix(1.35, 1.1, t), mix(7.8, 6.8, t), mix(1.4, 2.5, t), mix(1.3, .95, t), 3.2, 36, 0] : [mix(1.4, 2.2, t), mix(1.5, 1.25, t), mix(8.6, 7.7, t), mix(2.3, 3.3, t), mix(1.3, 1.0, t), 2.2, 36, 0]; }
    if (T < last[L - 5] - .12) { const t = k(Math.min(far, DROP + 1.7), last[L - 5]); return [mix(2.5, 1.9, t), mix(6.1, 6.3, t), mix(4.6, 4.0, t), -.15, mix(6.0, 6.2, t), 0, 40, -7]; }
    if (T < last[L - 3] - .1) { const t = k(last[L - 5], last[L - 3]); return s ? [mix(.5, .75, t), 1.15, mix(4.5, 4.3, t), 2.65, .95, 3.3, 34, 2] : [mix(-.6, -.2, t), 1.3, mix(4.5, 4.1, t), mix(3.4, 3.5, t), 1.0, 2.2, 34, 2]; }
    if (T < W - .04) { const t = e(last[L - 3] - .1, last[L - 1]); return [mix(1.0, .35, t), mix(5.6, 6.0, t), mix(5.5, 4.2, t), 0, mix(6.0, 6.32, t), 0, 36, mix(-5, -1, t)]; }
    if (T < W + 1.75) { const t = easeOut(k(W - .04, W + 1.1), 3); return [mix(.2, -.2, t), mix(5.6, 1.35, t), mix(6.4, 14.3, t) - k(W, W + 1.75) * .4, 0, mix(5.4, 4.0, t), 0, mix(38, 39, t), 0]; }
    const t = e(W + 1.75, this.endAt); return s ? [mix(3.6, 4.3, t), mix(.95, 1.05, t), mix(8.6, 8.0, t), mix(1.0, 1.15, t), mix(1.6, 1.55, t), 1.6, 38, 0] : [mix(6.0, 6.7, t), mix(1.0, 1.1, t), mix(8.2, 7.6, t), mix(2.1, 2.3, t), mix(1.55, 1.5, t), 1.4, 38, 0];
  }
  #camera(dt, T) {
    const E = this.app.engine, c = E.camera, s = this.#shot(T), sh = this.shakeS.step(dt), wob = T * 1.3, a = innerWidth / innerHeight, wide = clamp(1.62 / a, 1, 1.75); c.fov = Math.atan(Math.tan(s[6] * RAD / 2) * wide) / RAD * 2; c.near = .1; c.aspect = a;
    c.position.set(s[0] + Math.sin(wob) * .03 + Math.sin(T * 71) * sh * .10, UP + s[1] + Math.sin(wob * 1.37) * .025 + sh * .16, s[2] + Math.cos(wob * .8) * .02); c.up.set(Math.sin((s[7] + sh * 2) * RAD), Math.cos(s[7] * RAD), 0); c.lookAt(s[3], UP + s[4], s[5]); c.updateProjectionMatrix(); c.updateMatrixWorld(); E.focus.set(0, UP + 3, 1);
  }
}
