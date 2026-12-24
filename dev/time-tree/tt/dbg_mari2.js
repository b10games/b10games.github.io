const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { p, errs } = await open({ query: '?q=low' });
  await p.evaluate(() => { localStorage.clear(); __app.setTime(10.5, false); __app.spawner.camps = []; __app.play(); });
  for (let i = 0; i < 6; i++) { await ticks(p, 10); await sleep(50); }
  await p.evaluate(() => { const S = __app.era.village.spots.shopFront, P = __app.player, v = __app.town.find('marigold'); P.place(S.x, S.z, S.ry); __app.cam.snap(P.pos, P.yaw + Math.PI); });
  for (let i = 0; i < 3; i++) { await ticks(p, 10); await sleep(50); }
  const r = await p.evaluate(() => { const v = __app.town.find('marigold'), c = __app.camera; const q = v.pos.clone(); q.y += 0.8; q.project(c); const root = v.rig.root; let meshes = 0, vis = 0; root.traverse(o => { if (o.isMesh) { meshes++; let ok = true, x = o; while (x) { if (!x.visible) ok = false; x = x.parent; } if (ok) vis++; } });
    return { scr: [q.x.toFixed(2), q.y.toFixed(2), q.z.toFixed(3)], shown: v.shown, rootVis: root.visible, meshes, vis, scale: root.scale.x, cam: c.position.toArray().map(n => n.toFixed(1)), ppos: __app.player.pos.toArray().map(n => n.toFixed(1)) }; });
  console.log(JSON.stringify(r));
  await ticks(p, 1, true); await p.screenshot({ path: OUT + 'd_mari_play.png' });
  await p.evaluate(() => { const v = __app.town.find('marigold'); __app.look(v.pos.x + 3, v.pos.y + 3, v.pos.z + 3, v.pos.x, v.pos.y + 0.8, v.pos.z); });
  await ticks(p, 1, true); await p.screenshot({ path: OUT + 'd_mari_top.png' });
  console.log(JSON.stringify(await p.evaluate(() => { const v = __app.town.find('marigold'); return { shown: v.shown, rootVis: v.rig.root.visible, state: __app.state }; })));
  await close();
})().catch(e => { console.error(e); process.exit(1); });
