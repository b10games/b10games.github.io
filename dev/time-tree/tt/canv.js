// Is it the game, or only this test browser? The same measuring on an almost empty page: a 3D canvas with one clear per frame, a second time with some text over it
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), cdp = await p.context().newCDPSession(p);
  await p.setContent('<!doctype html><style>html,body{margin:0;height:100%;overflow:hidden}canvas{position:fixed;inset:0;width:100%;height:100%}#t{position:fixed;left:20px;top:20px;color:#fff}</style><canvas id=c></canvas><div id=t>x</div>');
  await p.evaluate(() => { const c = document.getElementById('c'); c.width = 1280; c.height = 720; window.gl = c.getContext('webgl2', { antialias: false, alpha: true }); window.frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); });
  const heap = async () => { const h = await cdp.send('Runtime.getHeapUsage'); return [h.usedSize / 1048576, h.embedderHeapUsedSize / 1048576]; };
  const part = async (name, n, fn) => { await cdp.send('HeapProfiler.collectGarbage'); const a = await heap(), t = Date.now(); await p.evaluate(async ([n, body]) => { const f = eval('(' + body + ')'); for (let i = 0; i < n; i++) await f(i); }, [n, fn.toString()]); const c = await heap(); console.log(name.padEnd(40), 'x' + n, 'js +' + (c[0] - a[0]).toFixed(2), 'browser +' + (c[1] - a[1]).toFixed(2) + ' MB (' + ((c[1] - a[1]) / n).toFixed(3) + ' each)', (Date.now() - t) + ' ms'); };
  await part('empty frames', 20, () => frame()); await part('clear + frame', 20, i => { gl.clearColor(i / 20, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return frame(); }); await part('text + frame', 20, i => { document.getElementById('t').textContent = i; return frame(); });
  await part('empty frames again', 20, () => frame());
  await b.close(); process.exit(0);
})().catch(e => { console.log('FAILED', e.message); process.exit(1); });
