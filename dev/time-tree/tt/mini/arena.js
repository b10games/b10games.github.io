// A light arena for trying the fighting: flat grass, Sprig, the real camera, particles, combat and creatures, but no
// world. Loads in a few seconds. window.A has: give(id, lv, tempers), spawn(kind, x, z, {hp}), step(frames), click(b),
// hold(b, on), key(code, on), shot() -> data url, log (what happened), reset().
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = process.env.TT_ROOT, THREE = path.join(__dirname, '..', '..', 'vendor', 'node_modules', 'three');
const html = (o) => `<!doctype html><html><head><link rel="stylesheet" href="/games/time-tree/css/ui.css"><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<style>html,body{margin:0;background:#20304a;overflow:hidden}#c{position:fixed;inset:0;width:100%;height:100%}</style></head><body><canvas id="c"></canvas><div id="nums"></div><script type="module">
import { THREE, QUALITY, U, bus, clamp } from '/games/time-tree/js/core/engine.js';
import { FX } from '/games/time-tree/js/world/fx.js'; import { Colliders } from '/games/time-tree/js/world/colliders.js';
import { Input } from '/games/time-tree/js/core/input.js'; import { Player } from '/games/time-tree/js/actors/player.js'; import { CamRig } from '/games/time-tree/js/actors/camera.js';
import { Combat } from '/games/time-tree/js/game/combat.js'; import { Enemy, KINDS } from '/games/time-tree/js/actors/enemies.js';
import { SKY_ENEMIES } from '/games/time-tree/js/actors/sky_enemies.js'; import { CITY_ENEMIES } from '/games/time-tree/js/actors/city_enemies.js';
import { newState } from '/games/time-tree/js/game/state.js'; import { fixArms, giveArm, ARM_IDS, ARMS, armStats } from '/games/time-tree/js/game/arms.js';
import * as Models from '/games/time-tree/js/actors/weapon_models.js';
const O = ${JSON.stringify(o)};
let Post = null; if (O.post) Post = (await import('/games/time-tree/js/core/post.js')).Post;
for (const [k, v] of Object.entries({ ...SKY_ENEMIES, ...CITY_ENEMIES })) if (!KINDS[k]) KINDS[k] = v;
const cv = document.getElementById('c'), W = O.w, H = O.h, R = new THREE.WebGLRenderer({ canvas: cv, antialias: !O.post, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H, false); R.outputColorSpace = THREE.SRGBColorSpace;
if (!O.post) { R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0; }
const scene = new THREE.Scene(); scene.background = new THREE.Color(O.night ? '#101832' : '#9cc8ea'); scene.fog = null;
scene.add(new THREE.HemisphereLight('#cfe6ff', '#4a5a3a', O.night ? 0.5 : 1.25)); const sun = new THREE.DirectionalLight('#fff0d0', O.night ? 0.5 : 2.2); sun.position.set(8, 14, 9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); for (const k of ['left', 'bottom']) sun.shadow.camera[k] = -16; for (const k of ['right', 'top']) sun.shadow.camera[k] = 16; scene.add(sun, sun.target); R.shadowMap.enabled = !!O.shadows;
const tc = document.createElement('canvas'); tc.width = tc.height = 256; const q = tc.getContext('2d'); q.fillStyle = '#5f9a4a'; q.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { q.fillStyle = ['#6aa852', '#558c42', '#74b45a'][i % 3]; q.fillRect(Math.random() * 256, Math.random() * 256, 3, 7); } q.strokeStyle = 'rgba(255,255,255,.16)'; q.lineWidth = 2; q.strokeRect(0, 0, 256, 256);
const tx = new THREE.CanvasTexture(tc); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(100, 100); tx.colorSpace = THREE.SRGBColorSpace; const gr = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: tx, roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; scene.add(gr);
const none = (x, z, out = []) => { out.length = 0; return out; }, cfg = QUALITY[O.q || 'high'];
const A = window.A = { scene, renderer: R, bus, state: 'play', t: 0, settings: {}, prog: fixArms(newState()), log: [], dmg: 0, hits: 0, errs: [] };
A.camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 500); A.fx = new FX(scene, cfg); A.fx.eraNow = 'forest'; A.input = new Input(cv); A.input.locked = true;
const cols = new Colliders(); A.era = { id: 'forest', scene, cols, flora: { collidersNear: none }, groundAt: () => 0, waterAt: () => -1e9, isSafe: () => false, liftAt: () => null, draftAt: () => null, carryAt: () => null, isHealed: () => true, spawn: { x: 0, z: 0, a: 0 }, T: { height: () => 0 } };
A.era.liftAt = undefined; A.era.draftAt = undefined; A.era.carryAt = undefined; A.era.pushSolid = undefined;
A.hud = { toast: (t) => A.log.push('toast ' + t), item() {} }; A.prog.flags.bramble = 1;
A.player = new Player(A); A.cam = new CamRig(A.camera, A); A.combat = new Combat(A); A.player.combatT = 0;
const P = A.player; P.place(0, 0, 0); A.cam.yaw = Math.PI; A.cam.pitch = O.pitch ?? 0.3; A.cam.snap(P.pos, Math.PI);
const post = Post ? new Post(R, O.q || 'high') : null; if (post && post.resize) post.resize(W, H);
const emit = bus.emit; bus.emit = (ev, d) => { if (!['foot', 'step'].includes(ev)) A.log.push(ev + (d && d.i !== undefined ? d.i : '') + (d && d.kind ? ':' + d.kind : '')); if (ev === 'hit') { A.dmg += d.dmg; A.hits++; } emit.call(bus, ev, d); };
const ce = console.error; console.error = (...a) => { A.errs.push(a.map(x => x && x.stack || String(x)).join(' ').slice(0, 700)); ce(...a); };
A.step = (n = 1, draw = false) => { for (let i = 0; i < n; i++) { const dt = 1 / 60, C = A.combat; A.t += dt; U.uTime.value += dt; const hs = C.hitstop > 0; C.hitstop = Math.max(0, C.hitstop - dt); const hdt = hs ? dt * 0.02 : dt; A.wdt = hdt * C.slow; C.heroInput(hdt); P.update(hdt); C.update(hdt, A.wdt); A.cam.update(dt, A.input); A.camera.updateMatrixWorld(); U.uPlayer.value.copy(P.pos); A.fx.update(A.wdt, A.camera); sun.target.position.copy(P.pos); sun.position.copy(P.pos).add(new THREE.Vector3(8, 14, 9)); A.input.endFrame(); if (A.each) A.each(); } if (draw) A.render(); };
A.render = () => { if (post) post.render(scene, A.camera, A.t); else R.render(scene, A.camera); };
A.click = (b = 0) => { A.input.mb[b] = true; A.input.mhit[b] = true; }; A.hold = (b, on) => { A.input.mb[b] = on; if (on) A.input.mhit[b] = true; else A.input.mup[b] = true; };
A.key = (c, d) => { if (d) { if (!A.input.down.has(c)) A.input.hit.add(c); A.input.down.add(c); } else { A.input.down.delete(c); A.input.up.add(c); } };
A.give = (id, lv = 1, t = []) => { giveArm(A.prog, id); A.prog.arms[id] = { lv, t }; A.prog.weapon = id; P.setWeapon(id, true); A.combat.cds = {}; };
A.spawn = (kind, x, z, o = {}) => { const e = new Enemy(A, kind, x, z, null); if (o.hp) e.hp = e.maxHp = o.hp; if (o.still) { e.K = Object.assign({}, e.K, { speed: 0, dmg: 0, sight: o.sight ?? 0 }); } e.pos.x = x; e.pos.z = z; e.yaw = Math.PI; A.combat.enemies.push(e); return e; };
A.reset = () => { A.combat.clear(); A.combat.cds = {}; A.combat.buffT = 0; A.combat.switchT = 0; P.place(0, 0, 0); P.hp = P.maxHp; P.st = P.maxSt; P.mode = 'ground'; P.combatT = 0; A.cam.yaw = Math.PI; A.cam.pitch = O.pitch ?? 0.3; A.cam.snap(P.pos, Math.PI); A.log.length = 0; A.dmg = 0; A.hits = 0; A.fx.flush(); };
A.shot = (w = 0, h = 0, side = 0) => { let cam = A.camera; if (side) { cam = A.side || (A.side = new THREE.PerspectiveCamera(38, W / H, 0.1, 500)); const a = side === true ? 1 : side, d = A.sideD || 7.5; cam.position.set(P.pos.x + Math.cos(P.yaw * 0 + a) * d, 2.4 + (A.sideH || 0), P.pos.z + Math.sin(a) * d + (A.sideZ ?? 1)); cam.lookAt(P.pos.x, P.pos.y + 0.8, P.pos.z + (A.sideZ ?? 1)); cam.updateMatrixWorld(); } if (post) post.render(scene, cam, A.t); else R.render(scene, cam); if (!w) return cv.toDataURL('image/jpeg', 0.9); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(cv, 0, 0, w, h); return c.toDataURL('image/jpeg', 0.88); };
A.ARMS = ARMS; A.ARM_IDS = ARM_IDS; A.armStats = armStats; A.THREE = THREE; A.KINDS = KINDS; A.Models = Models;
window.ready = true;
</script></body></html>`;
let browser = null;
module.exports.openArena = async (o = {}) => {
  o = Object.assign({ w: 960, h: 600, q: 'high' }, o);
  browser = browser || await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await browser.newPage({ viewport: { width: o.w, height: o.h } }), errs = []; p.setDefaultTimeout(120000);
  p.on('pageerror', e => errs.push(e.stack)); p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 600)));
  await p.route(/^http:\/\/localhost:8795\//, r => { const u = decodeURIComponent(r.request().url().slice(22).split('?')[0]); if (u === 'arena.html') return r.fulfill({ status: 200, contentType: 'text/html', body: html(o) });
    const f = u.startsWith('three/') ? path.join(THREE, u.slice(6)) : path.join(ROOT, u); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, contentType: f.endsWith('.css') ? 'text/css' : 'text/javascript', body: fs.readFileSync(f) }); });
  await p.route(/fonts\./, r => r.abort());
  await p.goto('http://localhost:8795/arena.html'); await p.waitForFunction(() => window.ready, null, { timeout: 90000 }).catch(() => { console.log('ARENA NOT READY', errs); throw new Error('not ready'); });
  return { p, errs, close: async () => { await browser.close(); browser = null; } };
};
// a sheet of pictures: cells [{ t: label, u: data url }]
module.exports.sheet = async (p, cells, file, cols, w) => {
  const pg = await browser.newPage({ viewport: { width: cols * (w + 6) + 6, height: 600 } });
  await pg.setContent('<body style="margin:6px;background:#15203a;font:600 13px sans-serif;color:#fff;display:grid;gap:6px;grid-template-columns:repeat(' + cols + ',' + w + 'px)">' + cells.map(c => '<div><img style="display:block;width:' + w + 'px" src="' + c.u + '">' + c.t + '</div>').join('') + '</body>');
  await pg.screenshot({ path: path.join(__dirname, '..', 'out', file), fullPage: true }); await pg.close();
};
