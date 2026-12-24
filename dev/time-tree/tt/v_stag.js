// Look at the stag model: both looks, a few poses
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let { p, errs } = await open({ query: '?q=high' });
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(40); } };
  await p.evaluate(() => { localStorage.clear(); __app.setTime(11, true); __app.play(); });
  await settle(3);
  // the arena
  const A = await p.evaluate(async () => {
    const m = await import('/games/time-tree/js/actors/stag.js');
    const r = __app.era.ring, S = new m.StagModel(3); __app.scene.add(S.root);
    S.root.position.set(r.x, __app.era.groundAt(r.x, r.z), r.z); S.root.rotation.y = 0.6; window.__stag = S;
    __app.player.place(r.x + 6, r.z + 9, Math.PI);
    return { x: r.x, z: r.z, y: S.root.position.y };
  });
  await settle(6);
  const shot = async (name, pose, pure, cam) => {
    await p.evaluate(([pose, pure]) => { const S = window.__stag; Object.assign(S.a, pose); S.setPure(pure); for (let i = 0; i < 90; i++) S.update(1 / 60); }, [pose, pure]);
    await p.evaluate(([A, c]) => __app.look(A.x + c[0], A.y + c[1], A.z + c[2], A.x + c[3], A.y + c[4], A.z + c[5]), [A, cam]); await ticks(p, 2); await ticks(p, 1, true);
    await p.screenshot({ path: OUT + 'st_' + name + '.png' });
  };
  const side = [10, 4.5, 6, 0, 3.6, 0];
  await shot('side', {}, 0, side);
  await shot('front', {}, 0, [4, 5.5, 11, 0, 4.5, 0]);
  await shot('charge', { neckPitch: 0.8, headPitch: 0.35, speed: 14, gallop: 1 }, 0, side);
  await shot('rear', { rear: 0.75, flail: 1, neckPitch: -0.3 }, 0, side);
  await shot('kneel', { kneel: 1, neckPitch: 0.4 }, 0, side);
  await shot('pure', {}, 1, [4, 5.5, 11, 0, 4.5, 0]);
  await shot('pureside', {}, 1, side);
  await shot('head', {}, 0, [3.2, 6.5, 5.5, 0.6, 5.4, 1.8]);
  const e = errs(); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 12).join('\n') : 'no errors');
  await close();
})().catch(e => { console.error(e); process.exit(1); });
