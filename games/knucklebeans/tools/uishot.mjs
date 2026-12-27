// Pictures of the interface.   node tools/uishot.mjs --size 1600x900 --only lobby,hud,cards --cols 2 --tile 800 --out sheet.jpg      (no --only: all scenes of tools/uimock.mjs)
import { page, close } from './lib.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const a = process.argv.slice(2), o = { size: '1600x900', cols: 2, tile: 800, out: '/tmp/claude-0/s/796632787297/scratchpad/kb/interface/sheet.jpg' }; for (let i = 0; i < a.length; i += 2) o[a[i].slice(2)] = a[i + 1];
const [w, h] = o.size.split('x').map(Number), dir = '/tmp/claude-0/s/796632787297/scratchpad/kb/interface/bg'; fs.mkdirSync(dir, { recursive: true });
const sharp = createRequire('/tmp/claude-0/s/796632787297/scratchpad/kb/vendor/package.json')('sharp'), BG = {}, names = ['lobby1', 'lobby', 'locker', 'game', 'glass'];
if (names.some(n => !fs.existsSync(`${dir}/${n}.jpg`))) {                     // backgrounds: the real world with a few beans, made once
  const { p } = await page('games/knucklebeans/tools/world.html?q=2', { w: 1600, h: 900 }); await p.waitForFunction(() => window.ready);
  await p.evaluate(async () => { const { assets } = await import('../js/core/assets.js'), { facet } = await import('../js/core/facet.js'), T = window.THREE; window.crew = [['#ffb02e', '#fff0cf', '#ff6b57'], ['#6fdcae', '#eafff2', '#ffb02e'], ['#a46bff', '#f0dcff', '#5fd6da']].map(([a, b, c], i) => { const r = assets.rigged('bean', facet({ tints: { 1: a, 2: b, 3: c, 4: '#3a3550' } })), m = new T.AnimationMixer(r.root); if (r.clips.idle) m.clipAction(r.clips.idle).play(); m.update(i * .5 + .2); window.E.scene.add(r.root); return r.root; }); });
  for (const n of names) {
    await p.evaluate(n => { const E = window.E, W = window.W, R = W.regions[0], T = window.THREE, c = window.crew; if (n === 'game') { c.forEach(b => b.visible = false); window.view({ r: 0, at: [2, 14], yaw: 180 }); return; } if (n === 'glass') { c.forEach(b => b.visible = false); E.mood('glass'); E.render(); return; }
      const k = n === 'lobby' ? 3 : 1, x = R.center.x + 2, z = R.center.z + 10; window.view({ r: 0, at: [2, 14], yaw: 180, bean: false }); c.forEach((b, i) => { b.visible = i < k; const px = x + [0, -1.9, 1.9][i], pz = z + (i ? -1 : 0); b.position.set(px, W.groundY(px, pz), pz); b.rotation.y = [0, .25, -.25][i]; }); const y = c[0].position.y, cx = x - (n === 'locker' ? 1.7 : .9); E.focus.set(x, y, z); E.camera.fov = 34; E.camera.position.set(cx, y + 1.35, z + 6.6); E.camera.lookAt(cx, y + 1.02, z); E.camera.updateProjectionMatrix(); E.render(); }, n);
    fs.writeFileSync(`${dir}/${n}.jpg`, await p.screenshot({ type: 'jpeg', quality: 90 }));
  }
}
for (const n of names) BG[n] = 'data:image/jpeg;base64,' + fs.readFileSync(`${dir}/${n}.jpg`).toString('base64');
const { p, errs } = await page('games/knucklebeans/tools/ui.html', { w, h, init: x => { [window.KB_BG, window.KB_FILES] = x; }, initArg: [BG, fs.readdirSync(new URL('../assets', import.meta.url))] }); await p.waitForFunction(() => window.ready);
const { SCENES } = { SCENES: await p.evaluate(async () => Object.keys((await import('./uimock.mjs')).SCENES)) }, list = o.only ? o.only.split(',') : SCENES, shots = [];
for (const n of list) { const t = await p.evaluate(n => window.scene(n), n); await p.waitForTimeout(t); shots.push(await p.screenshot()); }
if (o.single) list.forEach((n, i) => fs.writeFileSync(`${o.single}/${n}.png`, shots[i]));
const tw = Math.min(+o.tile, w), th = Math.round(tw * h / w), cols = Math.min(+o.cols, shots.length), rows = Math.ceil(shots.length / cols), tiles = await Promise.all(shots.map(async (s, i) => ({ input: await sharp(s).resize(tw, th).toBuffer(), left: i % cols * (tw + 6), top: (i / cols | 0) * (th + 6) })));
fs.mkdirSync(path.dirname(o.out), { recursive: true }); await sharp({ create: { width: cols * (tw + 6) - 6, height: rows * (th + 6) - 6, channels: 3, background: '#ff00ff' } }).composite(tiles).jpeg({ quality: 90 }).toFile(o.out); console.log(o.out, list.join(' '));
if (errs().length) console.log([...new Set(errs())].slice(0, 8).join('\n').slice(0, 3000));
await close();
