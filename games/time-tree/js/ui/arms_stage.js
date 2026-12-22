// The Weapons page's stage: a little round lawn where Sprig shows what a weapon does. It is no film: the game's own hero,
// creatures and fighting (game/combat.js, specials.js) run here in a small world of their own, so what is seen is exactly
// what the weapon does out there. Drag to turn while Sprig just stands; "Combo", "Charged", "Special" and the special of
// level 3 play over and over, seen from the side, against a few Gloomlings that never hit back.
import { THREE, U, QUALITY, clamp, lerp } from '../core/engine.js';
import { FX } from '../world/fx.js';
import { Colliders } from '../world/colliders.js';
import { Player } from '../actors/player.js';
import { Enemy } from '../actors/enemies.js';
import { Combat } from '../game/combat.js';
import { newState } from '../game/state.js';
import { ARMS, ARM_IDS, ELEMENTS, fixArms } from '../game/arms.js';
import { hookArms } from '../audio/arms_audio.js';
import { dressBean } from '../actors/armor_look.js';
import { worn } from '../game/armor.js';

const V = THREE.Vector3;
// how long a special goes on (seconds), how far away it is best seen from, and which ones are shown by the blows after them
const LONG = { galecaller: 5.2, mossmother: 4.8, hush: 5, secondhand: 6.4, harvestmoon: 3.2, tidebreaker: 3.4, oldtoll: 4, cinderbriar: 3.4, neonfangs: 3, bassline: 3.4, frostline: 3.4 };
const FAR = { tidebreaker: 13, harvestmoon: 13, galecaller: 11, bassline: 11, oldtoll: 11, firstray: 11, skysplitter: 11, cinderbriar: 10.5, mossmother: 10, oldfaithful: 10 };
const THEN = { hush: 1, secondhand: 1 };
const LAWN = { forest: ['#5f9a4a', '#6fae52', '#4f8640'], sky: ['#dfe9f4', '#f4f8ff', '#c4d6ea'], city: ['#2c2f42', '#363a52', '#1e2030'] };

function makeBus() { const L = {}; return { on(e, f) { (L[e] = L[e] || []).push(f); }, off() {}, emit(e, d) { for (const f of L[e] || []) f(d); } }; }

export class ArmsStage {
  constructor(app) { this.app = app; this.yaw = 0.6; this.spin = 0; this.what = null; this.k = 0; this.shakeK = 0; this.lawns = {}; }
  attach(canvas) {
    if (this.canvas === canvas && this.r) return;
    this.canvas = canvas; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    r.outputColorSpace = THREE.SRGBColorSpace; r.setClearColor(0x000000, 0); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
    const scene = this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 120);
    scene.add(new THREE.HemisphereLight('#d6e8ff', '#5a5a4a', 1.5)); const key = new THREE.DirectionalLight('#fff0d0', 2.3); key.position.set(-5, 8, 5); scene.add(key); const rim = new THREE.DirectionalLight('#9fd8ff', 1.2); rim.position.set(6, 4, -5); scene.add(rim);
    this.lawn = new THREE.Mesh(new THREE.CircleGeometry(15, 64), new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false })); this.lawn.rotation.x = -Math.PI / 2; this.lawn.position.y = -0.01; scene.add(this.lawn);
    // the small world: everything the fighting asks its game for
    const none = (x, z, out = []) => { out.length = 0; return out; }, self = this;
    const A = this.A = { scene, bus: makeBus(), state: 'play', t: 0, settings: {}, layer: null, camera: this.cam, god: true, hud: { toast() {}, item() {} },
      prog: fixArms(Object.assign(newState(), { weapons: ARM_IDS.slice(), flags: { bramble: 1 } })),
      input: { down: new Set(), hit: new Set(), up: new Set(), mb: [false, false, false], mhit: [false, false, false], mup: [false, false, false], wheel: 0, locked: true, held(c) { return this.down.has(c); }, pressed(c) { return this.hit.has(c); }, released(c) { return this.up.has(c); }, look() { return [0, 0]; }, endFrame() { this.hit.clear(); this.up.clear(); this.mhit = [false, false, false]; this.mup = [false, false, false]; this.wheel = 0; } },
      era: { id: 'forest', scene, cols: new Colliders(), flora: { collidersNear: none }, groundAt: () => 0, waterAt: () => -1e9, isSafe: () => true, isHealed: () => true, spawn: { x: 0, z: 0, a: 0 }, T: { HALF: 1e4, height: () => 0 } },
      cam: { cam: this.cam, forward2: (v) => v.set(0, 0, 1), right2: (v) => v.set(-1, 0, 0), shake(k) { self.shakeK = Math.min(0.5, self.shakeK + k); }, snap() {}, update() {} } };
    A.fx = new FX(scene, QUALITY.medium); A.fx.eraNow = 'forest'; const burst = A.fx.burst.bind(A.fx); A.fx.burst = (k, x, y, z, n, ...o) => burst(k, x, y, z, k === 'gloom' || k === 'smoke' ? Math.ceil(n * 0.2) : n, ...o); A.player = new Player(A); A.combat = new Combat(A); this.foes = [];
    for (let i = 0; i < 5; i++) { const e = new Enemy(A, 'gloomling', 0, 40 + i * 3, null); e.K = Object.assign({}, e.K, { speed: 0, dmg: 0, sight: 0 }); e.hp = e.maxHp = 1e7; e.root.visible = false; this.foes.push(e); }
    // (it is heard too, quietly, the first time round)
    hookArms({ play: (n, o = {}) => this.loud && this.app.audio && this.app.audio.play(n, { ...o, at: undefined, vol: (o.vol ?? 1) * 0.55 }), still() {} }, (ev, f) => A.bus.on(ev, e => f(e || {})));
    // drag to turn
    let down = null;
    canvas.onpointerdown = (e) => { down = { x: e.clientX, yaw: this.yaw }; canvas.setPointerCapture(e.pointerId); this.spin = 0; };
    canvas.onpointermove = (e) => { if (down) this.yaw = down.yaw + (e.clientX - down.x) * 0.012; };
    canvas.onpointerup = canvas.onpointercancel = () => { down = null; this.spin = 2.5; };
    this.scale = 1; this.reset();
  }
  dress(S) { if (this.A) dressBean(this.A.player.rig, worn(S)); }
  // the ground of the weapon's own age, fading away at the edge
  ground(era) {
    let t = this.lawns[era];
    if (!t) {
      const [a, b, c] = LAWN[era] || LAWN.forest, cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, 512, 512);
      if (era === 'city') { x.strokeStyle = 'rgba(120, 230, 255, .35)'; x.lineWidth = 1.5; for (let i = 0; i <= 512; i += 34) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); } }
      else for (let i = 0; i < 2600; i++) { x.fillStyle = i % 2 ? b : c; const s = era === 'sky' ? 5 + (i % 7) : 2; x.globalAlpha = era === 'sky' ? 0.35 : 0.8; x.fillRect((i * 97.3) % 512, (i * 57.7 + i * i * 0.13) % 512, s, era === 'sky' ? s * 0.6 : 5); }
      x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; const g = x.createRadialGradient(256, 256, 60, 256, 256, 256); g.addColorStop(0, '#000'); g.addColorStop(0.45, '#000'); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
      t = this.lawns[era] = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    }
    this.lawn.material.map = t; this.lawn.material.needsUpdate = true;
  }
  // a weapon on the stage, as good as it is now
  show(id, lv, tempers) {
    const A = this.A; if (!A) return; this.id = id; this.lv = lv || 1; this.tempers = (tempers || []).slice(); this.ground(ARMS[id].era);
    this.level(this.lv); A.player.setWeapon(id, true); if (this.what) this.play(this.what); else { this.reset(); A.player.wield.flourish(0.4); }
  }
  level(lv) { const S = this.A.prog; S.weapon = this.id; S.arms[this.id] = { lv, t: this.tempers }; this.A.combat.refresh(); }
  // null: just standing there; 'combo', 'heavy', 'q1' (the special), 'q3' (what level 3 makes of it)
  play(what) { this.what = what; this.loud = true; this.level(what === 'q1' ? Math.min(2, this.lv) : what === 'q3' ? Math.max(3, this.lv) : this.lv); this.reset(); }
  rest() { this.what = null; this.loud = false; if (this.A) { this.level(this.lv); this.reset(); } }
  reset() {
    const A = this.A, C = A.combat, P = A.player; C.enemies = []; C.clear(); C.cds = {}; C.buffT = 0; C.switchT = 0; C.comboT = 0; C.hitstop = 0; C.buffer = 0; C.rbuf = 0; P.place(0, 0, 0); P.hp = P.maxHp; P.st = P.maxSt; P.rig.snap && P.rig.snap(); A.fx.flush();
    A.input.mb = [false, false, false]; A.input.down.clear(); this.ct = 0; this.end = 0; this.did = false; this.after = 0;
    const q = this.what && this.what[0] === 'q', at = q ? [[0, 2.6], [-1.3, 3.3], [1.4, 3.5], [0.5, 4.9], [-1.1, 5.4]] : [[0, 2.5], [-1.1, 3.1], [1.2, 3.3]];
    this.foes.forEach((e, i) => { const p = this.what && at[i]; e.root.visible = !!p; if (!p) return; e.pos.set(p[0], 0, p[1]); e.vel.set(0, 0, 0); e.yaw = Math.PI; e.home.set(p[0], 0, p[1]); e.wander.set(p[0], 0, p[1]); e.wanderT = 99; e.state = 'idle'; e.st = 0; e.aggro = false; e.hp = e.maxHp; e.poise = e.K.poise; e.flash = 0; e.alive = true; e.danceT = 0; e.dizzy = undefined; C.enemies.push(e); });
  }
  // presses the buttons
  script(dt) {
    const C = this.A.combat, I = this.A.input, w = this.what, L = C.style.combo.length, t = this.ct += dt, press = (b) => { I.mb[b] = true; I.mhit[b] = true; };
    const combo = () => { if (!C.act && !this.did2) { press(0); I.mb[0] = false; this.did2 = true; } else if (C.act && C.act.M && !C.act.M.heavy && C.act.ci < L - 1 && C.act.u > 0.35 && C.buffer <= 0) { press(0); I.mb[0] = false; } return this.did2 && !C.act; };
    if (t < 0.55) { this.did2 = false; return; }
    let done = false;
    if (w === 'combo') done = combo();
    else if (w === 'heavy') { if (!this.did) { press(2); this.did = true; } else if (C.act && C.act.kind === 'charge' && C.act.charge >= 1 && C.act.t > 1) { I.mb[2] = false; I.mup[2] = true; } done = !C.act && t > 1; }
    else {
      if (!this.did) { I.hit.add('KeyQ'); this.did = true; } else if (THEN[this.id] && !C.act && t > 1.2) combo();
      done = !C.act && t > 0.8 + (LONG[this.id] || 2.6);
    }
    if (done) { this.end += dt; if (this.end > 1.15) { this.loud = false; this.reset(); } } else if (!THEN[this.id]) this.end = 0;
  }
  sim(dt) {
    const A = this.A, C = A.combat, P = A.player; A.t += dt; const hs = C.hitstop > 0; C.hitstop = Math.max(0, C.hitstop - dt); const hdt = hs ? dt * 0.02 : dt; A.wdt = hdt * C.slow;
    P.combatT = 5; P.inCombat = true; if (this.what) this.script(hdt); C.heroInput(hdt); P.update(hdt); C.update(hdt, A.wdt); A.fx.update(A.wdt, this.cam); A.input.endFrame();
  }
  draw(dt) {
    if (!this.r || !this.id) return; const cv = this.canvas, w = cv.clientWidth | 0, h = cv.clientHeight | 0; if (w < 2 || h < 2) return;
    const pr = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(w * pr) || cv.height !== Math.round(h * pr)) { this.r.setPixelRatio(pr); this.r.setSize(w, h, false); }
    // the camera: round Sprig while it stands there, out to the side for the moves
    if (this.spin > 0) this.spin -= dt; else if (!this.what) this.yaw += dt * 0.35;
    this.k = clamp(this.k + (this.what ? dt : -dt) * 1.8, 0, 1); const k = this.k * this.k * (3 - 2 * this.k), q = this.what && this.what[0] === 'q';
    this.far = lerp(this.far ?? 8, (q ? FAR[this.id] || 9.5 : 7.4) * 0.9, 1 - Math.exp(-4 * dt)); const d = this.far, cam = this.cam, c0 = this._a || (this._a = new V()), c1 = this._b || (this._b = new V()), l0 = this._c || (this._c = new V());
    c0.set(Math.sin(this.yaw) * 3.6, 1.15, Math.cos(this.yaw) * 3.6); c1.set(-d * 0.9, d * 0.27, 1.6 - d * 0.36); cam.aspect = w / h; cam.updateProjectionMatrix();
    cam.position.lerpVectors(c0, c1, k); if (k > 0 && k < 1) { const r = lerp(3.6, d, k), m = Math.hypot(cam.position.x, cam.position.z) || 1; cam.position.x *= r / m; cam.position.z *= r / m; }
    this.shakeK = Math.max(0, this.shakeK - dt * 1.6); const s = this.shakeK * this.shakeK * 0.5; cam.position.x += (Math.random() - 0.5) * s; cam.position.y += (Math.random() - 0.5) * s;
    l0.set(0, 0.74, 0).lerp(this._t || (this._t = new V(0, 0.75, 1.9)), k); cam.lookAt(l0); cam.updateMatrixWorld();
    // the world outside keeps its own light and its Gloom: they are put back afterwards
    const N = U.uNight.value, fog = U.uFog.value.x, cz = U.uCorr.value.map(v => v.clone()), sun = U.uSunCol.value.clone(); U.uSunCol.value.setRGB(1.5, 1.42, 1.25); U.uNight.value = 0; U.uFog.value.x = 0; for (const v of U.uCorr.value) v.set(0, 0, 0, 0);
    try { this.sim(Math.min(dt, 1 / 30)); this.r.render(this.scene, cam); } finally { U.uSunCol.value.copy(sun); U.uNight.value = N; U.uFog.value.x = fog; U.uCorr.value.forEach((v, i) => v.copy(cz[i])); }
    const dim = this.A.combat.dim, on = dim && dim.className === 'chush' && +dim.style.opacity > 0.05, f = on ? 'brightness(.62) saturate(.55)' : ''; if (cv.style.filter !== f) cv.style.filter = f;
  }
}
