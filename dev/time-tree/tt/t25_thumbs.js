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
<style>html,body{margin:0;background:#16203a;color:#fff;font:12px sans-serif}#g{display:grid;grid-template-columns:repeat(8,180px);gap:8px;padding:10px}
#g div{background:radial-gradient(circle at 50% 40%,var(--c),rgba(255,255,255,.02) 70%);border-radius:12px;text-align:center;padding:4px}#g img{width:160px;height:160px;display:block;margin:auto}</style></head><body><div id="g"></div>
<script type="module">
import { ArmorStudio } from '/games/time-tree/js/ui/armor_studio.js';
import * as A from '/games/time-tree/js/game/armor.js';
const st = new ArmorStudio();
window.show = (rarity) => {
  const g = document.getElementById('g'); g.innerHTML = '';
  for (const slot of A.SLOTS) for (const set of A.SET_IDS) {
    const p = { id: set + slot, set, slot, rarity, lines: [] };
    const d = document.createElement('div'); d.style.setProperty('--c', A.RARITY[rarity].color + '55');
    d.innerHTML = '<img src="' + st.thumb(p) + '"><span>' + A.pieceName(p) + '</span>'; g.appendChild(d);
  }
  return g.children.length;
};
window.ready = true;
</script></body></html>`;
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1540, height: 820 } }); const p = await ctx.newPage(); const errs = [];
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
  for (const r of ['common', 'rare', 'legendary']) { console.log(r, await p.evaluate((r) => show(r), r)); await shot('thumbs_' + r); }
  console.log('errors:', JSON.stringify(errs.slice(0, 5)));
  await b.close();
})().catch(e => { console.log('FAILED', e.stack || e.message); process.exit(1); });
