// The painted map at a few zooms (everything uncovered), and how long it takes to paint.
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let { p, errs } = await open({ query: '?q=medium' });
  const run = async (sec) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i += 10) { await ticks(p, Math.min(10, n - i)); await sleep(5); } };
  const shot = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'm_' + name + '.png' }); };
  await p.evaluate(() => { localStorage.clear(); __app.setTime(10.5, false); __app.play(); });
  await run(0.5);
  await p.evaluate((all) => { const X = __app.explore; if (all) for (let x = -1600; x <= 1600; x += 200) for (let z = -1600; z <= 1600; z += 200) X.mark(x, z, 300); for (const id in __app.era.T ? {} : {}) {}; for (const id of ['village','meadow','glade','whisper','fen','arena','hill','lake','mesa','amber','ruins','peaks']) __app.prog.found[id] = 1; }, process.argv[2] !== 'fog');
  await p.waitForFunction(() => !!__app.era.mapColors, null, { timeout: 90000 });
  await p.evaluate(() => __app.journal.open('map'));
  const t0 = Date.now(); let last = '';
  for (let i = 0; i < 1200 && !(await p.evaluate(() => !!__app.journal.art)); i++) { await sleep(50); await ticks(p, 1); const b = await p.evaluate(() => document.getElementById('jmBusy').textContent); if (b !== last && i % 10 === 0) { last = b; } }
  console.log('map painted in', Date.now() - t0, 'ms; art size', await p.evaluate(() => __app.journal.art.width));
  const fogT = await p.evaluate(() => { const t = performance.now(); __app.journal.fogVer = -1; __app.journal.drawMap(); return Math.round(performance.now() - t); });
  console.log('one redraw with a new fog:', fogT, 'ms; plain redraw', await p.evaluate(() => { const t = performance.now(); __app.journal.drawMap(); return Math.round(performance.now() - t); }), 'ms');
  const view = async (cx, cz, zoom, name) => { await p.evaluate(([cx, cz, zoom]) => { const J = __app.journal; J.view.cx = cx; J.view.cz = cz; J.view.zoom = zoom === 'min' ? J.minZoom() : zoom; J.dirty = true; }, [cx, cz, zoom]); await run(0.15); await shot(name); };
  await view(0, 0, 'min', 'world');
  await view(-300, 500, 0.6, 'mid');
  await view(150, 880, 1.4, 'village');
  await view(-650, 560, 1.0, 'whisper');
  await view(-40, -60, 0.9, 'tree');
  await view(880, 620, 0.8, 'lake');
  const e = errs(); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 12).join('\n') : 'no errors');
  await close();
})();
