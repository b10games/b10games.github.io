// The Crystal Hollows without the clouds that swallowed them: from above, from the grass, and the islands next to them
const { open, close, OUT } = require('./lib');
(async () => {
  const { p, errs } = await open({ query: '?q=medium' }), H = require('./help')(p, { pre: 'hol_' });
  await p.evaluate(() => { const a = __app; a.play(); a.setTime(11, true); }); await H.goEra('sky'); await H.settle(3);
  for (const [name, x, z, yaw, pitch, y] of [['pool', -574, -404, 0.9, 0.3], ['west', -700, -420, 2.2, 0.25], ['cave', -650, -400, 3.4, 0.2], ['high', -560, -240, 0.45, 0.35, 190]]) {
    await p.evaluate(([x, z, yaw, pitch, y]) => { const A = __app; A.spawner.reset(); A.spawner.off = true; A.player.place(x, z, yaw + Math.PI, y); if (y) { A.player.pos.y = y; A.player.vel.set(0, 0, 0); } A.cam.yaw = yaw; A.cam.pitch = pitch; A.cam.snap(A.player.pos, yaw); A.cam.pitch = pitch; }, [x, z, yaw, pitch, y]); if (!y) await H.settle(3); await H.run(y ? 0.15 : 0.6); await H.snap(name);
  }
  console.log('errors', errs().length, errs().slice(0, 3)); await close();
})();
