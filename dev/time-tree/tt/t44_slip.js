// One mistake in one frame must not stop the game: with the page's own loop running
const { open, close } = require('./lib'); const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { p, errs } = await open({ query: '?q=low', w: 480, h: 270, noLoop: false }); let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n, x); };
  await p.evaluate(() => { __app.play(); __app.manual = false; }); if (!(await p.evaluate(() => { const t = __app.t; return new Promise(r => setTimeout(() => r(__app.t > t), 1500)); }))) { await p.evaluate(() => { __app.last = performance.now(); requestAnimationFrame(t => __app.loop(t)); }); }
  const run = () => p.evaluate(() => { const t = __app.t; return new Promise(r => setTimeout(() => r(__app.t - t), 2500)); });
  ok('the loop runs', await run() > 0.1);
  await p.evaluate(() => { const Q = __app.quests, was = Q.update; let n = 0; Q.update = function (dt) { if (n++ === 3) { Q.update = was; throw new Error('a test mistake'); } return was.call(this, dt); }; });
  await sleep(1200); ok('after one mistake it still runs', await run() > 0.1, 'slips ' + (await p.evaluate(() => (__app.slips || 0).toFixed(2))));
  await p.evaluate(() => { __app.slips = 148; const Q = __app.quests; Q.was = Q.update; Q.update = () => { throw new Error('again and again'); }; }); await sleep(2600);
  ok('and if it goes on, it says so', /load the page again/.test(await p.evaluate(() => document.body.innerText)), 'slips ' + (await p.evaluate(() => Math.round(__app.slips)))); await p.evaluate(() => { __app.quests.update = __app.quests.was; }); ok('and goes on when it is over', await run() > 0.1);
  const E = errs().filter(e => !/a test mistake|again and again/.test(e)); ok('no other errors', !E.length, E.slice(0, 3).join(' ')); await close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAILED', e.message); process.exit(1); });
