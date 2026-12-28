// Pictures of the film of the wheel.   node tools/wheelshot.mjs --out DIR/name.jpg [--times 0,.5,1 | --from 0 --to 14 --every .5] [--friends 2] [--map court] [--seed 3] [--w 480 --h 270 --cols 5] [--q 2] [--maps climb,tangle]
import { page, close } from './lib.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const a = process.argv.slice(2), o = { w: 480, h: 270, cols: 5, q: 2, from: 0, to: 0, every: .5, friends: 0, seed: 3, map: '', maps: '', out: '/tmp/claude-0/s/796632787297/scratchpad/kb/wheel/film.jpg' }; for (let i = 0; i < a.length; i += 2) { const k = a[i].slice(2); o[k] = ['out', 'times', 'map', 'maps'].includes(k) ? a[i + 1] : +a[i + 1]; }
const L = [{ color: 'mint', hat: 'top' }, { color: 'sky', glove: 'sun' }, { color: 'gum', hat: 'party' }], { p, errs } = await page('games/knucklebeans/tools/wheel.html?q=' + o.q + (o.maps ? '&maps=' + o.maps : ''), { w: o.w, h: o.h });
try {
  await p.waitForFunction(() => window.ready); const info = await p.evaluate(o => window.open2(o), { map: o.map, seed: o.seed, friends: L.slice(0, o.friends) }); console.log(JSON.stringify(info));
  const end = o.to || info.end, times = o.times ? o.times.split(',').map(x => x[0] === 'w' ? info.win + +x.slice(1) : +x) : Array.from({ length: Math.floor((end - o.from) / o.every + 1e-6) + 1 }, (_, i) => o.from + i * o.every), shots = [];
  let r = null; for (const t of times) { r = await p.evaluate(t => window.to(t), t); shots.push(await p.screenshot({ type: 'png' })); } console.log(JSON.stringify(r)); if (o.log) console.log(JSON.stringify(await p.evaluate(() => window.LOG)));
  const sharp = createRequire('/tmp/claude-0/s/796632787297/scratchpad/kb/vendor/package.json')('sharp'), cols = Math.min(o.cols, shots.length), rows = Math.ceil(shots.length / cols);
  fs.mkdirSync(path.dirname(o.out), { recursive: true }); await sharp({ create: { width: cols * o.w, height: rows * o.h, channels: 3, background: '#000' } }).composite(shots.map((input, i) => ({ input, left: i % cols * o.w, top: Math.floor(i / cols) * o.h }))).jpeg({ quality: 86 }).toFile(o.out); console.log(o.out);
} catch (e) { console.log('ERROR', String(e.stack || e).slice(0, 900)); process.exitCode = 1; }
if (errs().length) console.log(errs().slice(0, 6).join('\n').slice(0, 2500));
await close();
