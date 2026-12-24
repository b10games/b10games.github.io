// a sheet with every weapon model, seen from the front and a little from the side (no game, just the models)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = process.env.TT_ROOT, THREE = path.join(__dirname, '..', '..', 'vendor', 'node_modules', 'three'); const only = (process.argv[2] || '').split(',').filter(Boolean), out = process.argv[3] || 'mini_weapons.png', view = process.argv[4] || 'front';
const html = (only, view) => `<!doctype html><html><head><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><style>body{margin:0;background:#20304a;font:600 15px sans-serif;color:#fff}#g{display:grid;grid-template-columns:repeat(${only.length > 4 || !only.length ? 6 : only.length},1fr)}#g div{position:relative}#g b{position:absolute;left:8px;top:6px;text-shadow:0 1px 3px #000}#g img{display:block;width:100%}</style></head><body><div id="g"></div><script type="module">
import * as THREE from 'three'; import { makeWeapon } from '/games/time-tree/js/actors/weapons.js'; import * as W from '/games/time-tree/js/actors/weapon_models.js'; import { ARM_IDS, ARMS } from '/games/time-tree/js/game/arms.js'; import { U } from '/games/time-tree/js/core/engine.js';
const only = ${JSON.stringify(only)}, ids = only.length ? only : ARM_IDS, w = ${only.length && only.length <= 4 ? 520 : 300}, h = ${only.length && only.length <= 4 ? 760 : 420};
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(w, h, false); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
const S = new THREE.Scene(); S.background = new THREE.Color('#6f93b8'); S.add(new THREE.HemisphereLight('#cfe6ff', '#5a4a6a', 1.3)); const k = new THREE.DirectionalLight('#fff4e0', 2.0); k.position.set(2, 3, 3); S.add(k); const m = new THREE.DirectionalLight('#9fd8ff', 1.1); m.position.set(-2.5, 2, -3); S.add(m);
const C = new THREE.PerspectiveCamera(26, w / h, 0.05, 60); const B = new THREE.Box3(), c = new THREE.Vector3(), s = new THREE.Vector3();
for (const id of ids) { const g = W.buildWeapon(id) || makeWeapon(id), H = new THREE.Group(); H.add(g); if (g.userData.pair) { g.userData.pair.position.x = 0.42; H.add(g.userData.pair); } S.add(H);
  if (g.userData.pose) g.userData.pose(); for (let i = 0; i < 40; i++) g.userData.tick && g.userData.tick(1 / 60, 1 + i / 60, true); H.updateMatrixWorld(true); B.setFromObject(H); B.getCenter(c); B.getSize(s);
  const d = Math.max(s.y, s.x * h / w) * 0.5 / Math.tan(13 * Math.PI / 180) * 1.12 + 0.2, a = ${view === 'side' ? 1.25 : view === 'back' ? 3.6 : 0.45}; C.position.set(c.x + Math.sin(a) * d, c.y + d * 0.12, c.z + Math.cos(a) * d); C.lookAt(c); r.render(S, C);
  const e = document.createElement('div'); e.innerHTML = '<b>' + (ARMS[id] ? ARMS[id].name : id) + '</b>'; const i = new Image(); i.src = r.domElement.toDataURL(); e.append(i); document.getElementById('g').append(e); S.remove(H); }
window.done = true;
</script></body></html>`;
(async () => {
  const b = await chromium.launch(); const n = only.length && only.length <= 4 ? only.length : 6; const p = await b.newPage({ viewport: { width: n === 6 ? 1500 : 420 * n, height: 900 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.stack)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.route(/^http:\/\/localhost:8794\//, r => { const u = decodeURIComponent(r.request().url().slice(22).split('?')[0]); if (u === 'mini.html') return r.fulfill({ status: 200, contentType: 'text/html', body: html(only, view) });
    const f = u.startsWith('three/') ? path.join(THREE, u.slice(6)) : path.join(ROOT, u); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(f) }); });
  await p.goto('http://localhost:8794/mini.html'); await p.waitForFunction(() => window.done, null, { timeout: 90000 }).catch(e => errs.push('never done'));
  console.log('errors', errs); await p.screenshot({ path: path.join('/tmp/claude-0/s/796632787297/scratchpad/tt/out', out), fullPage: true }); await b.close();
})();
