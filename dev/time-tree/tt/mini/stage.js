// The Weapons page's stage by itself: node mini/stage.js <ids,comma> [combo q1 q3 heavy stand] -> out/stage_<id>.png
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = process.env.TT_ROOT, THREE = path.join(__dirname, '..', '..', 'vendor', 'node_modules', 'three');
const html = `<!doctype html><html><head><link rel="stylesheet" href="/games/time-tree/css/ui.css"><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<style>html,body{margin:0;background:#14203c}canvas{display:block;width:520px;height:330px}#box{width:520px;height:330px;background:radial-gradient(ellipse at 50% 20%, #7fb4e8, #2b4a7a 70%)}</style></head><body><div id="box"><canvas id="c"></canvas></div><img id="i"><script type="module">
import { ArmsStage } from '/games/time-tree/js/ui/arms_stage.js'; import { armPic } from '/games/time-tree/js/ui/photo.js'; import { ARM_IDS } from '/games/time-tree/js/game/arms.js';
const heard = []; window.heard = heard; const S = window.S = new ArmsStage({ audio: { play: (n) => { heard.push(n); return true; } } }); S.attach(document.getElementById('c')); window.armPic = armPic; window.IDS = ARM_IDS; window.ready = true;
</script></body></html>`;
(async () => {
  const ids = (process.argv[2] || 'sproutblade').split(','), whats = process.argv.slice(3).length ? process.argv.slice(3) : ['stand', 'combo', 'q1', 'q3'], errs = [];
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 700, height: 420 } }); p.setDefaultTimeout(120000);
  p.on('pageerror', e => errs.push(e.stack)); p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 500)));
  await p.route(/^http:\/\/localhost:8796\//, r => { const u = decodeURIComponent(r.request().url().slice(22).split('?')[0]); if (u === 'p.html') return r.fulfill({ status: 200, contentType: 'text/html', body: html }); const f = u.startsWith('three/') ? path.join(THREE, u.slice(6)) : path.join(ROOT, u); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, contentType: f.endsWith('.css') ? 'text/css' : 'text/javascript', body: fs.readFileSync(f) }); });
  await p.route(/fonts\./, r => r.abort());
  await p.goto('http://localhost:8796/p.html'); await p.waitForFunction(() => window.ready, null, { timeout: 60000 }).catch(() => { console.log('NOT READY', errs); process.exit(1); });
  for (const id of ids) {
    const cells = await p.evaluate(async ([id, whats]) => {
      const S = window.S, c = S.canvas, out = [], grab = (t) => { const k = document.createElement('canvas'); k.width = 390; k.height = 248; const x = k.getContext('2d'), g = x.createRadialGradient(195, 60, 10, 195, 60, 300); g.addColorStop(0, '#7fb4e8'); g.addColorStop(1, '#2b4a7a'); x.fillStyle = g; x.fillRect(0, 0, 390, 248); x.drawImage(c, 0, 0, 390, 248); out.push({ t, u: k.toDataURL('image/jpeg', 0.88) }); };
      for (const w of whats) {
        window.heard.length = 0; S.rest(); S.show(id, 2, []); if (w !== 'stand') S.play(w); const t0 = performance.now(); let loops = 0, frames = 0; const rs = S.reset.bind(S); S.reset = () => { loops++; rs(); };
        const n = w === 'stand' ? 90 : w === 'combo' ? 170 : w === 'heavy' ? 170 : 330, at = w === 'stand' ? [40, 88] : w === 'q1' || w === 'q3' ? [48, 66, 90, 120, 165, 225] : [46, 66, 88, 110];
        for (let i = 0; i < n; i++) { S.draw(1 / 60); frames++; if (at.includes(i)) grab(w + ' ' + (i / 60).toFixed(1)); }
        S.reset = rs; out.push({ log: w + ': loops ' + loops + ', ms/frame ' + ((performance.now() - t0) / frames).toFixed(1) + ', heard ' + [...new Set(window.heard)].join(' ') + ', far ' + S.far.toFixed(1) });
      } return out;
    }, [id, whats]);
    for (const c of cells) if (c.log) console.log(id, c.log);
    const L = cells.filter(c => c.u), pg = await b.newPage({ viewport: { width: 4 * 396 + 6, height: 600 } });
    await pg.setContent('<body style="margin:6px;background:#15203a;font:600 13px sans-serif;color:#fff;display:grid;gap:6px;grid-template-columns:repeat(4,390px)">' + L.map(c => '<div><img style="display:block" src="' + c.u + '">' + id + ' ' + c.t + '</div>').join('') + '</body>');
    await pg.waitForTimeout(150); await pg.screenshot({ path: path.join(__dirname, '..', 'out', 'stage_' + id + '.png'), fullPage: true }); await pg.close();
  }
  if (process.env.PICS) { const u = await p.evaluate(() => window.IDS.map(i => [i, window.armPic(i)])); const pg = await b.newPage({ viewport: { width: 8 * 166 + 6, height: 400 } }); await pg.setContent('<body style="margin:6px;background:#1a2747;font:600 12px sans-serif;color:#fff;display:grid;gap:6px;grid-template-columns:repeat(8,160px)">' + u.map(([i, s]) => '<div><img style="display:block;background:#24345c;border-radius:12px" src="' + s + '">' + i + '</div>').join('') + '</body>'); await pg.waitForTimeout(150); await pg.screenshot({ path: path.join(__dirname, '..', 'out', 'stage_pics.png'), fullPage: true }); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close();
})();
