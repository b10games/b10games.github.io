// The picture atlas of upgrades and weapon forms -> assets/icons.webp + js/ui/icons.js.
//   tools/slot.sh node tools/icons.mjs            (--build: build blender/icons.py again even if nothing changed)
// Weapon files or forms that do not exist yet are skipped: just run it again when they arrive. Contact sheets for the eye go to the scratch folder.
import { page, close } from './lib.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const game = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = f => path.join(game, f);
const SCRATCH = process.env.KB_ICONS || '/tmp/claude-0/s/796632787297/scratchpad/kb/icons', glb = path.join(SCRATCH, 'icons.glb'), src = at('blender/icons.py');
if (process.argv.includes('--build') || !fs.existsSync(glb) || fs.statSync(glb).mtimeMs < fs.statSync(src).mtimeMs) execFileSync(at('blender/build.sh'), ['icons.py'], { stdio: 'inherit', env: { ...process.env, KB_ICONS: SCRATCH } });
const names = [...fs.readFileSync(at('js/game/upgrades.js'), 'utf8').matchAll(/^\s+([a-z0-9]+): \{ name: /gm)].map(m => m[1]);
const weapons = ['greatblade', 'axes', 'hammer', 'scythe', 'chainball', 'mitts'].filter(id => fs.existsSync(at(`assets/w_${id}.glb`)));
const { p, errs } = await page('games/knucklebeans/tools/icons.html', { w: 512, h: 512 });
try {
  await p.route('**/assets/__icons.glb*', r => r.fulfill({ status: 200, contentType: 'model/gltf-binary', body: fs.readFileSync(glb), headers: { 'access-control-allow-origin': '*' } }));
  await p.waitForFunction(() => window.ready);
  const r = await p.evaluate(o => window.draw(o), { names, weapons, forms: ['', '_a', '_b', '_a1', '_a2', '_b1', '_b2'] });
  const save = (f, d) => fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64'));
  save(at('assets/icons.webp'), r.webp); save(path.join(SCRATCH, 'sheet.png'), r.sheet); save(path.join(SCRATCH, 'small.png'), r.small);
  fs.writeFileSync(at('js/ui/icons.js'), `// made by tools/icons.mjs: do not edit by hand\nexport const ICONS = { src: 'icons.webp', cols: ${r.cols}, rows: ${r.rows}, names: [${r.names.map(n => `'${n}'`).join(', ')}] };\n`);
  const missing = names.filter(n => !r.names.includes(n));
  console.log(`${r.names.length} icons (${r.cols} x ${r.rows}), ${(fs.statSync(at('assets/icons.webp')).size / 1024).toFixed(0)} KB, q ${r.q.toFixed(2)}, weapons: ${weapons.join(' ')}${missing.length ? ', MISSING: ' + missing.join(' ') : ''}`);
} catch (e) { console.log('ERROR', String(e.message).slice(0, 800)); process.exitCode = 1; }
if (errs().length) console.log(errs().slice(0, 5).join('\n').slice(0, 1500));
await close();
