// Pictures of the clock in the floor and the three black pools: node mini/giftprops.js -> out/giftprops<TAG>.png
const { openArena, sheet } = require('./arena');
(async () => {
  const W = +(process.env.VW || 640), H = Math.round(W * 0.66), only = (process.argv[2] || 'dial,forest,sky,city').split(',');
  const cells = [], all = [];
  for (const night of process.env.NIGHT ? [true] : process.env.DAY ? [false] : [false, true]) {
    const { p, errs, close } = await openArena({ w: W, h: H, q: 'medium', post: process.env.POST !== '0', shadows: true, night });
    for (const k of only) {
      const out = await p.evaluate(async ([k, W, H, night]) => {
        const M = await import('/games/time-tree/js/world/gift_props.js'), { makeWeapon } = await import('/games/time-tree/js/actors/weapons.js'), T = A.THREE, dial = k === 'dial', R = dial ? M.buildDial() : M.buildPool(k), gun = dial ? makeWeapon('secondhand') : M.buildShard();
        A.reset(); A.scene.add(R.group); const hold = new T.Group(); hold.add(gun); hold.position.set(...R.hold.p); gun.rotation.set(...R.hold.r); R.group.add(hold); if (dial && night) { hold.position.set(0, 1.72, 0); gun.rotation.set(Math.PI, 0, 0); hold.rotation.y = 0.5; } if (!dial) hold.visible = night;
        A.player.place(R.stand[0] + 0.1, R.stand[1] + 0.35, Math.PI); const ctx = { fx: A.fx, at: new T.Vector3(), near: 1, night: night ? 1 : 0, up: night ? 1 : 0, awake: night ? 1 : 0, taken: false, world: (x, y, z) => new T.Vector3(x, y, z) }, out = [];
        for (let i = 0; i < 100; i++) { R.tick(1 / 60, i / 60, ctx); gun.userData.tick && gun.userData.tick(1 / 60, i / 60, true); A.step(1); }
        const cam = new T.PerspectiveCamera(46, W / H, 0.1, 300), V = dial ? [[0.5, 3.4, 5.2, 0, 0.5, -0.2], [0, 4.6, 1.8, 0, 0, -0.1]] : [[1.5, 2.6, 6.6, 0, 0.8, 0], [0.4, 3.2, 3.1, 0, 0.2, -0.3], [-4.4, 1.5, 1.6, 0, 0.7, 0]];
        for (const v of V) { cam.position.set(v[0], v[1], v[2]); cam.lookAt(v[3], v[4], v[5]); cam.updateMatrixWorld(); const keep = A.camera; A.camera = cam; A.fx.update(0, cam); A.render(); A.camera = keep; out.push(A.renderer.domElement.toDataURL('image/jpeg', 0.92)); }
        A.scene.remove(R.group); return out;
      }, [k, W, H, night]);
      out.forEach((u, i) => cells.push({ t: k + (night ? ' night ' : ' day ') + (i + 1), u }));
    }
    all.push(...errs); if (night || process.env.DAY) await sheet(p, cells, 'giftprops' + (process.env.TAG || '') + '.png', +(process.env.COLS || 5), +(process.env.CW || 380)); else { global.keep = close; await p.evaluate(() => 0); }
    if (night || process.env.DAY) { await close(); } else { await close(); }
  }
  console.log('errors', all.length, all.slice(0, 4));
})().catch(e => { console.error(e); process.exit(1); });
