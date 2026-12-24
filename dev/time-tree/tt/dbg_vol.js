const { open, ticks, close } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let { p, errs } = await open({ query: '?q=low' });
  const run = async (sec) => { const end = Date.now() + sec * 1000; while (Date.now() < end) { await ticks(p, 3); await sleep(40); } };
  await p.waitForFunction(() => __app.audio.cooked, null, { timeout: 120000 });
  await p.keyboard.press('Shift');
  await p.evaluate(() => { localStorage.clear(); __app.setTime(10.5, true); __app.play(); });
  await run(2);
  await p.evaluate(() => {
    const A = __app.audio, ctx = A.ctx; window.__mx = {};
    for (const k of ['comp', 'sfx', 'amb', 'duckG', 'verbOut']) { const a = ctx.createAnalyser(); a.fftSize = 2048; A[k].connect(a); __mx[k] = a; }
    window.__peak = () => { const o = {}; for (const k in __mx) { const d = new Float32Array(2048); __mx[k].getFloatTimeDomainData(d); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); o[k] = +m.toFixed(4); } return o; };
    window.__watch = (ms) => new Promise(res => { const best = {}; const t0 = performance.now(); const f = () => { const o = __peak(); for (const k in o) best[k] = Math.max(best[k] || 0, o[k]); if (performance.now() - t0 < ms) setTimeout(f, 20); else res(best); }; f(); });
  });
  const test = async (label) => { const w = p.evaluate(() => __watch(1200)); await p.evaluate(() => __app.audio.play('crash')); await run(1.3); console.log(label, JSON.stringify(await w)); };
  await test('volume 0.8 crash:');
  await p.evaluate(() => { __app.settings.volume = 0; __app.settings.music = 0; __app.applySettings(); });
  await run(3.5);
  console.log('vol', await p.evaluate(() => JSON.stringify(__app.audio.vol)));
  await test('volume 0 crash:');
  await p.evaluate(() => { __app.settings.volume = 0.8; __app.settings.music = 0.6; __app.applySettings(); });
  await run(1);
  await test('volume back crash:');
  console.log(errs().join('\n') || 'no errors');
  await close();
})();
