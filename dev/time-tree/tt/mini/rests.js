// Pictures of the resting places by themselves: node mini/rests.js [kind,kind] -> out/rests.png (front and side of each)
const { openArena, sheet } = require('./arena');
const WHO = { stump: 'cinderbriar', ring: 'mossmother', scarecrow: 'harvestmoon', shore: 'tidebreaker', vane: 'galecaller', spire: 'skysplitter', dais: 'firstray', belfry: 'oldtoll', sign: 'neonfangs', cryo: 'frostline', stage: 'bassline' };
(async () => {
  const kinds = (process.argv[2] || Object.keys(WHO).join(',')).split(','), W = +(process.env.VW || 640), H = Math.round(W * 0.72), views = (process.env.VIEWS || '0.35,2.4').split(',').map(Number);
  const { p, errs, close } = await openArena({ w: W, h: H, q: 'medium', post: process.env.POST !== '0', shadows: true, night: !!process.env.NIGHT });
  const cells = [];
  for (const k of kinds) {
    const r = await p.evaluate(async ([kind, id, views, W, H, D]) => {
      const M = await import('/games/time-tree/js/world/rest_props.js'), { makeWeapon } = await import('/games/time-tree/js/actors/weapons.js'); const T = A.THREE, t0 = performance.now(), R = M.buildRest(kind), ms = performance.now() - t0;
      A.reset(); A.scene.add(R.group); const C = R.hold, gun = makeWeapon(id), hold = new T.Group(); hold.add(gun); gun.position.set(...C.p); gun.rotation.set(...C.r); R.group.add(hold); if (C.pair && gun.userData.pair) { const q = gun.userData.pair; q.position.set(...C.pair.p); q.rotation.set(...C.pair.r); R.group.add(q); }
      A.player.place(R.stand[0] + (kind === 'dais' ? 0.9 : 0.75), R.stand[1] + 0.35, Math.PI + 0.35); if (R.base || kind === 'dais') A.player.pos.y = R.base || 0.3;
      const ctx = { fx: A.fx, sfx: A.combat.sfx, at: new T.Vector3(), near: 1, trial: false, world: (x, y, z) => new T.Vector3(x, y, z) }, out = [];
      const y0 = A.player.pos.y; for (let i = 0; i < 110; i++) { R.tick(1 / 60, i / 60, ctx); if (gun.userData.tick) gun.userData.tick(1 / 60, i / 60, false); A.step(1); A.player.pos.y = y0; A.player.vel.y = 0; }
      const cam = new T.PerspectiveCamera(42, W / H, 0.1, 300), d = (+D || 7.4) + Math.max(0, R.top - 2.4) * 1.1;
      for (const a of views) { cam.position.set(Math.sin(a) * d, 1.5 + R.top * 0.45, Math.cos(a) * d); cam.lookAt(0, R.top * 0.42, 0); cam.updateMatrixWorld(); const keep = A.camera; A.camera = cam; A.fx.update(0, cam); A.render(); A.camera = keep; out.push(A.renderer.domElement.toDataURL('image/jpeg', 0.9)); }
      A.scene.remove(R.group); return { out, ms };
    }, [k, WHO[k], views, W, H, process.env.D]);
    r.out.forEach((u, i) => cells.push({ t: k + ' (' + WHO[k] + ')' + (i ? ' side' : ''), u })); console.log(k, 'built in', r.ms.toFixed(0), 'ms');
  }
  await sheet(p, cells, (process.env.OUT || 'rests') + '.png', +(process.env.COLS || 4), +(process.env.CW || 460)); console.log('errors', errs.length, errs.slice(0, 3)); await close();
})();
