// Armour on the bean: every set at Common and at Legendary, from the front and from the back, plus close-ups
// of each rarity of one set, and the chests of the three ages (closed and open).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.env.TT_ROOT || '/home/user/b10games.github.io', BASE = 'http://localhost:8793/';
const OUT = path.join(__dirname, 'out') + '/';
const THREE = path.join(__dirname, '..', 'vendor', 'node_modules', 'three');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const PAGE = `<!doctype html><html><head><meta charset="utf-8">
<script type="importmap">{ "imports": { "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js", "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/" } }</script>
<style>html,body{margin:0;background:#1a2440}canvas{display:block}</style></head><body><canvas id="c" width="1600" height="900"></canvas>
<script type="module">
import * as THREE from 'three';
import { BeanRig } from '/games/time-tree/js/actors/bean.js';
import { dressBean, pieceGeometry } from '/games/time-tree/js/actors/armor_look.js';
import * as A from '/games/time-tree/js/game/armor.js';
import { makeWeapon } from '/games/time-tree/js/actors/weapons.js';
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true }); r.outputColorSpace = THREE.SRGBColorSpace; r.setClearColor('#2a3a5c');
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight('#cfe6ff', '#5a4a6a', 1.15)); const k = new THREE.DirectionalLight('#fff4e0', 1.6); k.position.set(2, 3, 3); scene.add(k); const rim = new THREE.DirectionalLight('#9fd8ff', 1.1); rim.position.set(-2.5, 2, -3); scene.add(rim);
const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 100);
const rigs = [];
function piece(set, slot, rarity) { return { id: set + slot + rarity, set, slot, rarity, lines: [] }; }
window.grid = (rarities, cols) => {
  for (const g of rigs) { scene.remove(g.root); scene.remove(g.tailMesh); } rigs.length = 0;
  let i = 0;
  for (const set of A.SET_IDS) for (const rr of rarities) {
    const R = new BeanRig({ hero: true }); scene.add(R.root); scene.add(R.tailMesh);
    try { R.backSlot.add(makeWeapon('sproutblade')); } catch (e) {}
    const W = {}; for (const s of A.SLOTS) W[s] = piece(set, s, rr);
    dressBean(R, W);
    const c = i % cols, row = Math.floor(i / cols);
    R.root.position.set((c - (cols - 1) / 2) * 1.25, 0, -row * 1.6); i++;
    for (let t = 0; t < 30; t++) R.update(1 / 60, { speed: 0, ground: true, vy: 0, mode: 'ground', turn: 0 });
    rigs.push(R);
  }
  return i;
};
window.view = (yaw, cx, cy, cz, tx, ty, tz, fov = 30) => {
  for (const R of rigs) { R.root.rotation.y = yaw; R.update(1 / 60, { speed: 0, ground: true, vy: 0, mode: 'ground', turn: 0 }); }
  cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(cx, cy, cz); cam.lookAt(tx, ty, tz); r.render(scene, cam); return true;
};
window.ready = true;
</script></body></html>`;
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }); const p = await ctx.newPage(); const errs = [];
  p.setDefaultTimeout(150000);
  p.on('pageerror', e => errs.push(e.stack || e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.route(/^http:\/\/localhost:8793\//, r => {
    const u = r.request().url().slice(BASE.length).split(/[?#]/)[0];
    if (u === '__armor') return r.fulfill({ status: 200, contentType: 'text/html', body: PAGE });
    const f = path.join(ROOT, decodeURIComponent(u));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: 'nf' });
    r.fulfill({ status: 200, contentType: MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await p.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\//, r => {
    const u = r.request().url().replace(/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\//, '').split(/[?#]/)[0];
    const f = path.join(THREE, u); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: 'nf' });
    r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(f), headers: { 'access-control-allow-origin': '*' } });
  });
  await p.goto(BASE + '__armor'); await p.waitForFunction(() => window.ready || false, null, { timeout: 120000 }).catch(() => {});
  if (errs.length) { console.log('errors', errs.join('\n')); }
  const shot = async (n) => { await p.screenshot({ path: OUT + 'arm_' + n + '.png' }); console.log('shot', n); };
  // 8 sets, Common and Legendary side by side: 4 columns, 4 rows
  console.log('beans', await p.evaluate(() => grid(['common', 'legendary'], 4)));
  await p.evaluate(() => view(0, 0, 2.3, 7.8, 0, 0.3, -2.4, 34)); await shot('01_front');
  await p.evaluate(() => view(Math.PI, 0, 2.3, 7.8, 0, 0.3, -2.4, 34)); await shot('02_back');
  await p.evaluate(() => view(0.9, 0, 2.3, 7.8, 0, 0.3, -2.4, 34)); await shot('03_side');
  // close-up of the first row (wanderer common + legendary, thorn common + legendary)
  await p.evaluate(() => view(0.35, -0.6, 1.1, 3.0, -0.6, 0.6, 0, 30)); await shot('04_close');
  // every rarity of two sets
  console.log('beans', await p.evaluate(() => grid(['common', 'uncommon', 'rare', 'epic', 'legendary'], 5)));
  await p.evaluate(() => view(0.3, 0, 1.6, 5.4, 0, 0.55, -0.8, 34)); await shot('05_rarities');
  console.log('errors:', JSON.stringify(errs.slice(0, 5)));
  await b.close();
})().catch(e => { console.log('FAILED', e.stack || e.message); process.exit(1); });
