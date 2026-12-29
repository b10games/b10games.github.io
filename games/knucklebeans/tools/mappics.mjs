// The pictures of the maps for the chooser: assets/maps/<id>.webp, 800 x 520, drawn by the real engine.
//   node tools/mappics.mjs climb,tangle            makes them again (wheel = the picture of RANDOMIZE)
//   node tools/mappics.mjs climb --try '[{"r":0,"yaw":180}, ...]' --out sheet.jpg     looks for a good view
import { page, close } from './lib.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const a = process.argv.slice(2), ids = a[0].split(','), arg = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, sharp = createRequire('/tmp/claude-0/s/796632787297/scratchpad/kb/vendor/package.json')('sharp'), W = 800, H = 520, dir = new URL('../assets/maps/', import.meta.url).pathname;
// { r: region, at: [x, z], yaw, back, up, look (or eye: [x, y, z], aim: [x, y, z]), fov, t: seconds, bean, turn }
const VIEW = {
  climb: { r: 0, at: [-3, 30], yaw: 171, back: 8, up: 1.9, look: 1.5, off: 1.8, fov: 38, turn: .4, t: 3 },
  tangle: { r: 0, eye: [-9.1, 2.15, 21.7], aim: [-28.5, 5.2, 9], at: [-16.9, 19.5], yaw: 237, fov: 51, turn: -.4, t: 3 },
};
const shots = async (id, list, w, h) => { const { p, errs } = await page('games/knucklebeans/tools/world.html?q=3&map=' + id, { w, h, map: id }); await p.waitForFunction(() => window.ready, null, { timeout: 90000 }); const out = []; for (const v of list) { await p.evaluate(v => window.view(v, v.t ?? 2), v); out.push(await p.screenshot({ type: 'png' })); } if (errs().length) console.log(errs().slice(0, 3).join('\n').slice(0, 800)); return out; };
fs.mkdirSync(dir, { recursive: true });
try {
  if (arg('try')) { const l = JSON.parse(arg('try')), w = 480, h = 312, cols = 4, s = await shots(ids[0], l, w, h); await sharp({ create: { width: cols * w, height: Math.ceil(s.length / cols) * h, channels: 3, background: '#000' } }).composite(s.map((input, i) => ({ input, left: i % cols * w, top: Math.floor(i / cols) * h }))).jpeg({ quality: 86 }).toFile(arg('out')); console.log(arg('out')); }
  else await Promise.all(ids.map(async id => {
    let s; if (id === 'wheel') { const { p } = await page('games/knucklebeans/tools/wheel.html?q=3', { w: W, h: H }); await p.waitForFunction(() => window.ready, null, { timeout: 90000 }); await p.evaluate(() => { window.open2({ map: 'tangle', seed: 9 }); window.to(4.5); window.cam([-1.0, 2.6, 8.8], [-.15, 4.35, 0], 47); }); s = await p.screenshot({ type: 'png' }); } else [s] = await shots(id, [VIEW[id]], W, H);
    const f = path.join(dir, id + '.webp'); await sharp(s).webp({ quality: 84 }).toFile(f); console.log(f, (fs.statSync(f).size / 1024).toFixed(0) + ' KB');
  }));
} catch (e) { console.log('ERROR', String(e.stack || e).slice(0, 700)); process.exitCode = 1; }
await close();
