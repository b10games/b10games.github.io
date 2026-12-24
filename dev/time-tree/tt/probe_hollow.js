// Look at the hollow in the Time Tree in daylight: straight on, from the side, close, from below.
const { open, ticks, close, OUT } = require('./lib');
(async () => {
  const { p, errs } = await open({ query: '?q=high' });
  await p.evaluate(() => { localStorage.clear(); __app.play(); __app.setTime(12, true); });
  await ticks(p, 30);
  const views = [['front40', 0, 40, 2, 0], ['front90', 0, 90, 4, 0], ['side', 0.9, 45, 3, 0], ['far', 0.1, 230, 30, 0], ['below', 0.2, 60, -40, 0], ['sideL', -1.0, 50, 2, 0]];
  for (const [name, ang, r, h] of views) {
    await p.evaluate(([ang, r, h]) => {
      const T = __app.era.tree, H = T.heartPos, cam = __app.camera; __app.state = 'still';
      cam.position.set(H.x + Math.sin(T.face + ang) * r, H.y + h, H.z + Math.cos(T.face + ang) * r); cam.lookAt(H.x, H.y, H.z); cam.updateMatrixWorld();
      for (let i = 0; i < 20; i++) __app.tick(1 / 60, i === 19);
    }, [ang, r, h]);
    await p.screenshot({ path: OUT + 'hol_' + name + '.png' });
  }
  console.log(await p.evaluate(() => { const T = __app.era.tree; return JSON.stringify({ x: T.x, z: T.z, gy: T.gy, heart: T.heartPos, mouth: T.mouth }); }));
  const e = errs(); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 8).join('\n') : 'no errors');
  await close();
})();
