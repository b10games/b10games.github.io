const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = '/home/user/b10games.github.io';
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/^http:\/\/localhost:8794\//, r => { const u = r.request().url().slice('http://localhost:8794/'.length).split(/[?#]/)[0] || 'index.html'; const f = path.join(ROOT, decodeURIComponent(u)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: 'nf' }); r.fulfill({ status: 200, contentType: f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : f.endsWith('.jpg') ? 'image/jpeg' : 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.route(/^https?:\/\/(?!localhost)/, r => r.abort());
  await p.goto('http://localhost:8794/index.html'); await p.waitForTimeout(1500);
  const info = await p.evaluate(() => { const a = [...document.querySelectorAll('a[href^="games/"]')].slice(0, 3).map(x => x.getAttribute('href')); const img = document.querySelector('img[src="img/time-tree.jpg"]'); const chips = [...document.querySelectorAll('#chips *')].map(x => x.textContent.trim()).filter(Boolean); return { first: a, img: img ? img.naturalWidth + 'x' + img.naturalHeight : null, chips }; });
  console.log(JSON.stringify(info));
  await p.screenshot({ path: '/tmp/claude-0/s/796632787297/scratchpad/tt/out/site.png' });
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
