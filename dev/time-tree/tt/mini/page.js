// The Weapons page by itself, inside the journal's frame, with a made-up game behind it -> out/page_*.png
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = process.env.TT_ROOT, THREE = path.join(__dirname, '..', '..', 'vendor', 'node_modules', 'three'), OUT = path.join(__dirname, '..', 'out');
const html = `<!doctype html><html><head><link rel="stylesheet" href="/games/time-tree/css/ui.css"><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><style>html,body{margin:0;background:#4a7a9a}</style></head><body>
<div id="journal" class="on"><div class="jFrame"><div class="jTabs"><button class="jTab"><kbd>I</kbd>Bag</button><button class="jTab on"><kbd>T</kbd>Weapons</button><button class="jTab"><kbd>G</kbd>Armor</button><button class="jClose">Close</button></div><div class="jBody"><section class="jPage on" id="jp-arms"></section></div></div></div>
<script type="module">
import { ArmsPage } from '/games/time-tree/js/ui/armspage.js'; import { GLYPH } from '/games/time-tree/js/ui/journal.js'; import { newState } from '/games/time-tree/js/game/state.js'; import * as W from '/games/time-tree/js/game/arms.js';
const log = window.log = [], L = {}; const app = window.app = { prog: W.fixArms(Object.assign(newState(), { amber: 900, items: { gloomdust: 12, thornhide: 9, glowcap: 6, scrap: 2, gloomheart: 1, wispglass: 4, heartwood: 1 } })), bus: { on(e, f) { (L[e] = L[e] || []).push(f); }, emit(e, d) { log.push(e + (d && d.lv ? d.lv : '')); for (const f of L[e] || []) f(d); } }, input: { hit: new Set(), pressed(c) { return this.hit.has(c); } }, combat: { equip(id) { app.prog.weapon = id; log.push('equip ' + id); }, refresh() { log.push('refresh'); } }, save() { log.push('save'); }, audio: { play: () => true } };
for (const id of ['cinderbriar', 'harvestmoon', 'neonfangs']) { W.giveArm(app.prog, id); } app.prog.arms.sproutblade.lv = 2; app.W = W;
const P = window.P = new ArmsPage(app, document.getElementById('jp-arms'), GLYPH); let on = true; window.pause = (v) => { on = !v; }; let last = performance.now(); const loop = () => { requestAnimationFrame(loop); const n = performance.now(); if (on) P.update(Math.min(0.05, (n - last) / 1000)); last = n; app.input.hit.clear(); }; P.render(); loop(); window.ready = true;
</script></body></html>`;
(async () => {
  const errs = [], b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), W = +(process.env.VW || 1440), H = +(process.env.VH || 900), p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(90000);
  p.on('pageerror', e => errs.push(e.stack)); p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 500)));
  await p.route(/^http:\/\/localhost:8797\//, r => { const u = decodeURIComponent(r.request().url().slice(22).split('?')[0]); if (u === 'p.html') return r.fulfill({ status: 200, contentType: 'text/html', body: html }); const f = u.startsWith('three/') ? path.join(THREE, u.slice(6)) : path.join(ROOT, u); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, contentType: f.endsWith('.css') ? 'text/css' : 'text/javascript', body: fs.readFileSync(f) }); });
  await p.route(/fonts\./, r => r.abort());
  await p.goto('http://localhost:8797/p.html'); await p.waitForFunction(() => window.ready, null, { timeout: 60000 }).catch(() => { console.log('NOT READY', errs); process.exit(1); });
  const shot = async (n) => { await p.evaluate(() => window.pause(true)); await p.screenshot({ path: path.join(OUT, 'page_' + n + '.png') }); await p.evaluate(() => window.pause(false)); console.log('shot', n, await p.evaluate(() => window.log.splice(0).join(' '))); };
  const pick = (id) => p.evaluate(i => document.querySelector('.wpItem[data-id=' + i + ']').click(), id);
  await p.waitForTimeout(900); await shot('1_start');
  await pick('cinderbriar'); await p.waitForTimeout(200); await p.click('[data-w=q1]'); await p.waitForTimeout(2400); await shot('2_fire');
  await pick('tidebreaker'); await p.waitForTimeout(300); await shot('3_hidden');
  // at the smith's: up to level 2, a temper, up to 3
  await p.evaluate(() => { window.P.smith = 'bramble'; window.P.sel = 'cinderbriar'; window.P.render(); }); await p.waitForTimeout(300); await shot('4_smith');
  await p.evaluate(() => document.querySelector('[data-a=up]').click()); await p.waitForTimeout(500); await shot('5_level2');
  await p.evaluate(() => document.querySelector('[data-t=swift]').click()); await p.evaluate(() => { app.prog.items.scrap = 5; window.P.renderAll(); document.querySelector('[data-a=up]').click(); }); await p.waitForTimeout(2600); await shot('6_level3');
  console.log(JSON.stringify(await p.evaluate(() => [app.prog.arms.cinderbriar, app.prog.amber, app.prog.items, app.prog.slots, app.prog.weapon])));
  await p.evaluate(() => document.querySelector('[data-a=take]').click()); await p.evaluate(() => { app.input.hit.add('Digit3'); }); await p.waitForTimeout(300); console.log('slots', JSON.stringify(await p.evaluate(() => [app.prog.slots, app.prog.weapon, window.log.splice(0).join(' ')])));
  // everything found, all at different levels
  await p.evaluate(() => { app.W.ARM_IDS.forEach((id, i) => { app.W.giveArm(app.prog, id); app.prog.arms[id].lv = 1 + i % 5; }); window.P.smith = null; window.P.sel = 'hush'; window.P.render(); }); await p.waitForTimeout(700); await shot('7_all');
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close();
})();
