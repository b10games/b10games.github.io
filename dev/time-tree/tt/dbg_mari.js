const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { p, errs } = await open({ query: '?q=low' });
  await p.evaluate(() => { localStorage.clear(); __app.setTime(10.5, false); __app.spawner.camps = []; __app.play(); });
  for (let i = 0; i < 6; i++) { await ticks(p, 10); await sleep(50); }
  const info = () => p.evaluate(() => { const v = __app.town.find('marigold'); const o = v.rig ? v.rig.root || v.rig.group : v.group; let vis = []; const g = v.obj || v.root || v.group || (v.rig && v.rig.root);
    return { pos: [v.pos.x.toFixed(2), v.pos.y.toFixed(2), v.pos.z.toFixed(2)], act: v.act, inside: v.inside, hidden: v.hidden, keys: Object.keys(v).join(','), gvis: g && g.visible, gpos: g && [g.position.x.toFixed(2), g.position.y.toFixed(2), g.position.z.toFixed(2)], gparent: g && g.parent && g.parent.type, ground: __app.era.groundAt(v.pos.x, v.pos.z).toFixed(2) }; });
  console.log(JSON.stringify(await info()));
  const P = await p.evaluate(() => { const S = __app.era.village.spots; return JSON.stringify({ stall: S.stall, front: S.shopFront, market: S.market }); }); console.log(P);
  await close();
})().catch(e => { console.error(e); process.exit(1); });
