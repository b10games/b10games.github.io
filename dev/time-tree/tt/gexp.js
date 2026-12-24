// What makes the browser's garbage: node gexp.js <era>      each part starts clean, does one kind of thing some times, and shows how much the browser's own heap grew
const { open, ticks, close } = require('./lib.js'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const src = require('fs').readFileSync(__dirname + '/mem.js', 'utf8'), era = process.argv[2] || 'sky'; const D = step => ({ step, done: true, t: 1 });
const SAVE = eval('(() => { const era = ' + JSON.stringify(era) + ', D = step => ({ step, done: true, t: 1 }); return ' + src.slice(src.indexOf('const SAVE = ') + 13, src.indexOf('pin: null };') + 11) + '; })()');
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=medium', init: s => { if (!sessionStorage.getItem('mem')) { sessionStorage.setItem('mem', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  const cdp = await p.context().newCDPSession(p); console.log(era, 'loaded in', loadMs, 'ms'); for (let i = 0; i < 90 && !await p.evaluate(() => __app.audio.cooked); i++) await sleep(500);
  await p.evaluate(() => { __app.play(); }); await ticks(p, 120); await ticks(p, 2, true);
  const heap = async () => { const h = await cdp.send('Runtime.getHeapUsage'); return [h.usedSize / 1048576, h.embedderHeapUsedSize / 1048576]; };
  const part = async (name, n, fn, after) => { await cdp.send('HeapProfiler.collectGarbage'); const a = await heap(), t = Date.now(); await p.evaluate(async ([n, body]) => { const f = new Function('i', 'A', 'return (' + body + ')(i, A)'); for (let i = 0; i < n; i++) await f(i, __app); }, [n, fn.toString()]); const c = await heap(); console.log(name.padEnd(46), 'x' + n, 'js +' + (c[0] - a[0]).toFixed(1) + ' MB, browser +' + (c[1] - a[1]).toFixed(1) + ' MB (' + ((c[1] - a[1]) / n).toFixed(2) + ' each), ' + (Date.now() - t) + ' ms'); if (after) await p.evaluate(after); };
  const list = {
    'game steps only (no frame between)': [60, (i, A) => { A.tick(1 / 60, false); }],
    'draw only (no frame between)': [6, (i, A) => { A.render(); }],
    'only an empty frame of the page': [10, () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)))],
    'step + a frame of the page': [20, (i, A) => new Promise(r => { A.tick(1 / 60, false); requestAnimationFrame(() => setTimeout(r, 0)); })],
    'draw + a frame of the page': [6, (i, A) => new Promise(r => { A.render(); requestAnimationFrame(() => setTimeout(r, 0)); })],
    'step + draw + a frame': [6, (i, A) => new Promise(r => { A.tick(1 / 60, true); requestAnimationFrame(() => setTimeout(r, 0)); })],
    'the same without the display (hud)': [6, (i, A) => new Promise(r => { document.getElementById('hud').style.display = 'none'; A.tick(1 / 60, true); requestAnimationFrame(() => setTimeout(r, 0)); })],
    'the same without the canvas': [6, (i, A) => new Promise(r => { document.getElementById('hud').style.display = ''; document.getElementById('c').style.display = 'none'; A.tick(1 / 60, true); requestAnimationFrame(() => setTimeout(r, 0)); })]
  };
  for (const k in list) await part(k, ...list[k]);
  console.log('errors', errs().length); await close(); process.exit(0);
})().catch(async e => { console.log('FAILED', e.message); try { await close(); } catch {} process.exit(1); });
