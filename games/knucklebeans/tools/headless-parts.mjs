// Stand-ins for everything that draws, sounds or needs a page. The rest of the game runs as it is (see headless.mjs).
import * as THREE from 'three';
const nothing = name => new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : k === Symbol.toPrimitive ? () => 0 : nothing(name + '.' + String(k)), apply: () => undefined, set: () => true });
export const QUALITY = [{}, {}, {}, {}].map((q, i) => ({ name: 'Q' + i, res: 1, reach: 40, shadow: 1024, bloom: 0, msaa: 0 }));
export class Engine {
  constructor(canvas) { this.canvas = canvas; this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(58, 16 / 9, .1, 1600); this.scene.add(this.camera); this.scene.fog = new THREE.Fog('#fff', 1, 2); this.focus = new THREE.Vector3(); this.sunDir = new THREE.Vector3(0, 1, 0); this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.target = new THREE.Object3D(); this.exposure = 1; this.skyU = nothing('skyU'); this.scale = 1; this.fade = 0; this.w = 1280; this.h = 720; this.saturation = 1; this.vignette = 0; this.tint = new THREE.Color(); this.tintPow = 0; this.fadeCol = new THREE.Color(); this.Q = QUALITY[1]; this.r = nothing('renderer'); this.frames = 0; }
  mood() {} setQuality() {} resize() {} render() { this.frames++; }
}
export class Stage { mount() {} clear() {} update() {} }
/** the film of the wheel (js/world/wheel.js): only its times */
export class WheelFilm { constructor(app) { this.app = app; } async load() {} open(o) { this.o = o; this.on = true; this.T = 0; this.won = this.ended = false; } close() { this.on = false; } skip() { this.T = Math.max(this.T, this.T < 11.5 ? 11.5 : 15.1); }
  update(dt) { if (!this.on) return; this.T += dt; if (this.T >= 11.5 && !this.won) { this.won = true; this.onWin?.(this.o.map); } if (this.T >= 15.5 && !this.ended) { this.ended = true; this.onEnd?.(); } } }
export class Fx { constructor() { return new Proxy(this, { get: (t, k) => k in t ? t[k] : k === 'then' ? undefined : () => nothing('fx'), set: (t, k, v) => (t[k] = v, true) }); } }
export const audio = new Proxy({}, { get: (t, k) => k === 'then' ? undefined : () => undefined });
/** answers cards after a moment, like a player. ui.pick(kind, cards) may choose; ui.wait = seconds */
export class UI {
  constructor(app) {
    this.app = app; this.state = {}; this.screen = null; this.log = []; this.wait = 1.2; this.hud = nothing('hud'); this.build = nothing('build'); this.paused = false; const U = this, sleep = s => new Promise(r => { const t = setTimeout(r, s * 1000); U.hurry = s2 => { clearTimeout(t); setTimeout(r, s2 * 1000); }; });
    this.lobby = { count(n) { U.count = n; }, plates(l) { U.plates = l; }, room: () => ({ x: 0, y: 0, w: 1, h: 1 }) }; this.pause = { show() { U.paused = true; }, hide() { U.paused = false; } };
    this.cards = { show: async o => { U.asks = (U.asks || 0) + 1; U.now = o; await sleep(U.wait); const i = U.pick ? U.pick(o.kind, o.cards, o) : Math.random() * o.cards.length | 0, c = o.cards[i]; return { i, id: typeof c === 'string' ? c : c.id }; }, hide() { U.now = null; }, set(o) { if (o.time !== undefined) U.hurry?.(o.time); } };
    this.evolve = { show: async o => { U.asks = (U.asks || 0) + 1; U.now = o; await sleep(U.wait * 1.5); const l = o.form === 'base' ? ['a', 'b'] : [o.form + '1', o.form + '2']; return U.pick ? l[U.pick('evolve', l, o)] : l[Math.random() * 2 | 0]; }, hide: async () => { await sleep(1); U.now = null; }, set(o) { if (o.time !== undefined) U.hurry?.(o.time); } };
    this.maps = { show() { U.act?.maps?.(); }, draw() {} }; this.wheel = { name: '', win(id) { U.wheelWon = id; } }; this.results = { show: async o => { U.result = o; U.screen = 'results'; await sleep(U.after ?? 2); return U.again ? 'again' : 'lobby'; } };
  }
  get open() { return this.paused || !!this.now; }
  show(n) { this.screen = n; } set(o) { Object.assign(this.state, o); } load() {} toast(t) { this.log.push(t); } note(o) { this.noted = o; } invite() { return Promise.resolve(true); } sfx() {} raise() {} shut() {}
}
