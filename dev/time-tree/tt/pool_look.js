// Why can the sky's pool of night not be seen? Pictures from 15, 7 and 3 m, with the numbers behind them
const { open, close, OUT } = require('./lib');
(async () => {
  const era = process.argv[2] || 'sky', w = process.argv[3] || 'hush', { p, errs } = await open({ query: '?q=medium' }), H = require('./help')(p, { pre: 'pool_' });
  await p.evaluate(() => { const a = __app; a.play(); a.setTime(13, true); }); if (era !== 'forest') await H.goEra(era); await H.settle(4);
  console.log(JSON.stringify(await p.evaluate((w) => { const A = __app, K = A.rests.list().find(K => K.w === w), out = { s: K.s, visible: K.g.visible, parent: !!K.g.parent, pos: K.g.position.toArray(), taken: K.taken, kids: [] }; K.g.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; out.kids.push([o.visible, o.material.type, o.material.transparent, +o.position.y.toFixed(2), 'y ' + b.min.y.toFixed(2) + '..' + b.max.y.toFixed(2), 'x ' + b.min.x.toFixed(1) + '..' + b.max.x.toFixed(1)].join(' ')); } }); out.ground = [0, 2, 4, 6, 8].map(d => A.era.groundAt(K.s.x + d, K.s.z).toFixed(2)); return out; }, w)));
  for (const [d, a, pitch] of [[15, 0, 0.26], [7, 0.5, 0.3], [4, 0, 0.6]]) {
    await p.evaluate(([w, d, a, pitch]) => { const A = __app, K = A.rests.list().find(K => K.w === w), s = K.s, t = s.face + a; A.player.place(s.x + Math.sin(t) * d, s.z + Math.cos(t) * d, t + Math.PI); A.cam.yaw = t; A.cam.pitch = pitch; A.cam.snap(A.player.pos, t); A.spawner.reset(); A.spawner.off = true; }, [w, d, a, pitch]); await H.settle(3); await H.run(0.8);
    console.log(d, JSON.stringify(await p.evaluate((w) => { const A = __app, K = A.rests.list().find(K => K.w === w), q = K.g.position.clone().project(A.camera); return { cam: A.camera.position.toArray().map(v => +v.toFixed(1)), P: A.player.pos.toArray().map(v => +v.toFixed(1)), screen: q.toArray().map(v => +v.toFixed(3)), visible: K.g.visible }; }, w))); await H.snap(era + '_' + w + '_' + d);
  }
  console.log('errors', errs().length, errs().slice(0, 3)); await close();
})();
