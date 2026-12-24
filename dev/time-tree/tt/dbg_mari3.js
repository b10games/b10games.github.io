const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { p, errs } = await open({ query: '?q=low' });
  await p.evaluate(() => { localStorage.clear(); __app.setTime(10.5, false); __app.spawner.camps = []; __app.play(); });
  for (let i = 0; i < 6; i++) { await ticks(p, 10); await sleep(50); }
  const pos = () => p.evaluate(() => { const v = __app.town.find('marigold'); return v.act + '@' + v.pos.x.toFixed(2) + ',' + v.pos.z.toFixed(2) + ' y+' + (v.pos.y - __app.era.groundAt(v.pos.x, v.pos.z)).toFixed(2) + (v.inside ? ' IN' : '') + ' path ' + (v.path ? v.path.length : '-'); });
  console.log('day', await pos());
  await p.evaluate(() => __app.setTime(19.02, false));
  for (let i = 0; i < 12; i++) { await ticks(p, 60); await sleep(30); console.log('t', i, await pos()); }
  await p.evaluate(() => __app.setTime(21.02, false));
  for (let i = 0; i < 10; i++) { await ticks(p, 60); await sleep(30); console.log('n', i, await pos()); }
  await p.evaluate(() => __app.setTime(7.02, false));
  for (let i = 0; i < 14; i++) { await ticks(p, 60); await sleep(30); }
  console.log('morning', await pos());
  const e = errs(); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 10).join('\n') : 'no errors');
  await close();
})().catch(e => { console.error(e); process.exit(1); });
