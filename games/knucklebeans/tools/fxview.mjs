// Look at the effects in the game's own light and glow, 8 moments from 0 to the end next to each other, one line per effect.
//   node tools/fxview.mjs <set[,set]> --out pic.png    sets: slash hit shards ring wave crack spikes boom bolt pillar puff live warn num ghost decal ...
//   --only fire  (a pattern for the names)   --n 8  --w 300 --h 230   --ground grass|sand|snow|marble|dark   --cam game|near|side|front|top|far|hit|big   --times .02,.1   --dur .4   --gray 1
//   --js "fx.boom({at:V(0,1,2)})"            anything you like
//   node tools/fxview.mjs speed               300 calls a second and 3000 shards: milliseconds per frame, draw calls
//   node tools/fxview.mjs warm                are all shaders built before the game starts?
import { page, close } from './lib.mjs'; import fs from 'node:fs'; import path from 'node:path';
const a = process.argv.slice(2), o = { set: a[0] }; let out = '/tmp/fx.png';
for (let i = 1; i < a.length; i += 2) { const k = a[i].replace(/^--/, ''), v = a[i + 1]; if (k === 'out') out = v; else if (k === 'times') o.times = v.split(',').map(Number); else o[k] = ['only', 'ground', 'cam', 'js'].includes(k) ? v : +v; }
const { p, errs } = await page('games/knucklebeans/tools/fx.html', { w: 640, h: 480 });
try {
  await p.waitForFunction(() => window.ready, null, { timeout: 60000 });
  if (a[0] === 'warm') console.log(JSON.stringify(await p.evaluate(() => window.warmTest())));
  else if (a[0] === 'speed') console.log(JSON.stringify(await p.evaluate(o => window.speed(o), o)));
  else { const r = await p.evaluate(o => window.strip(o), o); fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, Buffer.from(r.png.split(',')[1], 'base64')); delete r.png; console.log(out, JSON.stringify(r)); }
} catch (e) { console.log('ERROR', String(e.message).slice(0, 900)); process.exitCode = 1; }
if (errs().length) console.log(errs().slice(0, 6).join('\n').slice(0, 5000));
await close();
