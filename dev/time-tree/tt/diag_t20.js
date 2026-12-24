// where does the t20 save's boot stop? the loading text every few seconds, console messages, errors
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = '/home/user/b10games.github.io', BASE = 'http://localhost:8793/';
const THREE = path.join(__dirname, '..', 'vendor', 'node_modules', 'three');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
const src = fs.readFileSync(path.join(__dirname, 't20_citysys.js'), 'utf8');
const SAVE = eval('(' + src.slice(src.indexOf('const SAVE = ') + 13, src.indexOf('};', src.indexOf('const SAVE = ')) + 1) + ')');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  p.on('pageerror', e => console.log('PAGEERROR', e.message)); p.on('console', m => console.log('console.' + m.type(), m.text().slice(0, 200)));
  await p.addInitScript(() => { window.__noLoop = true; });
  await p.addInitScript((s) => { localStorage.setItem('tt_save_v1', s); }, JSON.stringify(SAVE));
  await p.route(/^http:\/\/localhost:8793\//, r => { const u = r.request().url().slice(BASE.length).split(/[?#]/)[0]; const f = path.join(ROOT, decodeURIComponent(u)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: 'nf' }); r.fulfill({ status: 200, contentType: MIME[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\//, r => { const u = r.request().url().replace(/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\//, '').split(/[?#]/)[0]; r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(THREE, u)), headers: { 'access-control-allow-origin': '*' } }); });
  await p.route(/fonts\.googleapis|fonts\.gstatic|googletagmanager|google-analytics/, r => r.abort());
  const t0 = Date.now();
  p.goto(BASE + 'games/time-tree/index.html?q=medium').catch(e => console.log('goto', e.message));
  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r, 4000));
    const s = await Promise.race([p.evaluate(() => ({ t: (document.getElementById('loadText') || {}).textContent, ready: !!(window.__app && window.__app.ready), err: (document.getElementById('err') || {}).textContent })), new Promise(r => setTimeout(() => r('(page busy: no answer in 5 s)'), 5000))]);
    console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', JSON.stringify(s));
    if (s && s.ready) break;
  }
  await b.close(); process.exit(0);
})();
