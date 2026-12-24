const { open, ticks, close } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let { p, errs } = await open({ query: '?q=low' });
  const run = async (sec) => { const end = Date.now() + sec * 1000; while (Date.now() < end) { await ticks(p, 3); await sleep(40); } };
  await p.waitForFunction(() => __app.audio.cooked, null, { timeout: 120000 });
  await p.keyboard.press('Shift');
  await p.evaluate(() => { localStorage.clear(); __app.setTime(10.5, true); __app.play(); __app.player.place(420, 520, 0); });
  await run(4);
  await p.evaluate(() => { __app.boss.awake = true; });
  for (let i = 0; i < 14; i++) {
    await run(0.5);
    console.log(await p.evaluate(() => { const M = __app.audio.music; return [M.want, M.mood, M.step, (M.next - M.ctx.currentTime).toFixed(2), __app.boss.awake, __app.boss.state, __app.state].join(' '); }));
  }
  console.log(errs().join('\n') || 'no errors');
  await close();
})();
