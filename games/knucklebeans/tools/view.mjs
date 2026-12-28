// Look at a model in the game's own look.
//   node tools/view.mjs <file without .glb> --out pic.png [options]
//   --views q,front,side,back,qb,top,low,left,game   --size 360   --zoom 1.3   --mood studio|dark|<any region: dawn, puffcap, coral, foundry, ...>   --focus x,y,z   --floor no
//   --obj hammer,hammer_a      only these objects of the file (a weapon or prop file), side by side
//   --clip run --frames 8 [--loop yes] [--times 0,.1,.2]      frames of an animation, one row per view; several clips at once: --clip run,hit,spawn --views q
//   --more anim_hammer,w_hammer --hold hammer_a       (with file = bean) clips from other files, and a weapon in its hands
//   --tints 1:#ff0000,2:#ffffff
// It prints the size, the number of triangles, the objects and the clips.
import { page, close } from './lib.mjs'; import fs from 'node:fs'; import path from 'node:path';
const a = process.argv.slice(2), o = { file: a[0].replace(/^.*\//, '').replace(/\.glb$/, '') }; let out = '/tmp/view.png';
for (let i = 1; i < a.length; i += 2) {
  const k = a[i].replace(/^--/, ''), v = a[i + 1];
  if (k === 'out') out = v; else if (['views', 'more'].includes(k)) o[k] = v.split(','); else if (['size', 'zoom', 'frames', 'cols'].includes(k)) o[k] = +v; else if (['times', 'focus'].includes(k)) o[k] = v.split(',').map(Number);
  else if (k === 'floor') o.floor = v !== 'no'; else if (k === 'loop') o.loop = v === 'yes'; else if (k === 'tints') o.tints = Object.fromEntries(v.split(',').map(x => x.split(':'))); else o[k] = v;
}
const { p, errs } = await page('games/knucklebeans/tools/viewer.html', { w: 400, h: 400 });
try {
  await p.waitForFunction(() => window.ready); const r = await p.evaluate(o => window.sheet(o), o);
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, Buffer.from(r.png.split(',')[1], 'base64')); delete r.png; console.log(out, JSON.stringify(r));
} catch (e) { console.log('ERROR', String(e.message).slice(0, 600)); process.exitCode = 1; }
if (errs().length) console.log(errs().slice(0, 5).join('\n').slice(0, 1500));
await close();
