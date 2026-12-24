// draws the four Keeper paintings (and the names) on a plain page, for a quick look
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = process.env.TT_ROOT, THREE = path.join(__dirname, '..', '..', 'vendor', 'node_modules', 'three');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1180, height: 2100 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.stack)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.route(/^http:\/\/localhost:8793\//, r => { const u = decodeURIComponent(r.request().url().slice(22).split('?')[0]); if (u === 'mini.html') return r.fulfill({ status: 200, contentType: 'text/html', body: `<script type="importmap">{"imports":{"three":"http://localhost:8793/three/build/three.module.js","three/addons/":"http://localhost:8793/three/examples/jsm/"}}</script><body style="margin:8px;background:#222"><script type="module">import { muralTex, namesTex } from './games/time-tree/js/world/murals.js'; const t0=performance.now(); for (const [k,q] of [[0,false],[0,true],[1],[2],[3]]) { const c = muralTex(k,q).image; c.style.cssText='display:block;margin-bottom:8px;width:1024px'; document.body.append(c); } window.ms=performance.now()-t0; document.body.append(namesTex().image); window.done=1;</script>` });
    const f = u.startsWith('three/') ? path.join(THREE, u.slice(6)) : path.join(ROOT, u); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(f) }); });
  await p.goto('http://localhost:8793/mini.html'); await p.waitForFunction(() => window.done, null, { timeout: 60000 }).catch(() => {});
  console.log('ms for five paintings', await p.evaluate(() => window.ms), errs);
  await p.screenshot({ path: '/tmp/claude-0/s/796632787297/scratchpad/tt/out/mini_murals.png', fullPage: true }); await b.close();
})();
