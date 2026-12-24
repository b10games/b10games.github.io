// the film bars: out of sight in play, at the top and the bottom in a film (index.html and the css alone)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), ROOT = process.env.TT_ROOT || '/home/user/b10games.github.io';
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.route('**/*', r => { const u = new URL(r.request().url()), f = path.join(ROOT, u.pathname); if (u.hostname !== 'localhost' || /\.js$/.test(f) || !fs.existsSync(f)) return r.abort(); r.fulfill({ status: 200, contentType: /css$/.test(f) ? 'text/css' : 'text/html', body: fs.readFileSync(f) }); });
  await p.goto('http://localhost:8793/games/time-tree/index.html', { waitUntil: 'domcontentloaded' });
  const rects = () => p.evaluate(() => [...document.querySelectorAll('#bars i')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; }));
  console.log('in play', JSON.stringify(await rects())); await p.evaluate(() => document.getElementById('bars').classList.add('on')); await p.waitForTimeout(900); console.log('in a film', JSON.stringify(await rects()));
  await p.evaluate(() => document.getElementById('bars').classList.remove('on')); await p.waitForTimeout(900); console.log('after it', JSON.stringify(await rects())); await b.close(); })();
