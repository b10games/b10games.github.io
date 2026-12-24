// Mournwing / Halcyon in a row of poses: node mini/roc.js <pose,pose|all> (COLS, CW, NIGHT=1, PURE=1, VIEW=front|side|back|34|low|top)
const { openArena, sheet } = require('./arena');
const POSES = {
  stand: {}, walk: { speed: 4, step: 0.2 }, spread: { spreadL: 1, spreadR: 1, liftL: 0.25, liftR: 0.25, crest: 1, mane: 1, pitch: -0.45, fan: 0.8, jaw: 0.8, zap: 0.6 }, half: { spreadL: 0.45, spreadR: 0.45, liftL: 0.1, liftR: 0.1 },
  up: { spreadL: 1, spreadR: 1, liftL: 0.95, liftR: 0.95, curlL: -0.35, curlR: -0.35, pitch: -0.5, fan: 0.9 }, down: { spreadL: 1, spreadR: 1, liftL: -0.45, liftR: -0.45, curlL: 0.5, curlR: 0.5, pitch: 0 , y: 3, air: 1 },
  glide: { spreadL: 1, spreadR: 1, liftL: 0.1, liftR: 0.1, pitch: 0.02, air: 1, y: 4, fan: 0.4, neckP: 0.15, headP: -0.1 }, dive: { spreadL: 0.95, spreadR: 0.95, sweepL: 0.85, sweepR: 0.85, pitch: 0.95, air: 1, talon: 0, y: 5, liftL: 0.15, liftR: 0.15 },
  talon: { spreadL: 1, spreadR: 1, liftL: 0.75, liftR: 0.75, pitch: -0.75, air: 1, talon: 1, y: 2.4, fan: 1, jaw: 1, crest: 1, zap: 1 }, peck: { pitch: 0.5, neckP: 0.6, headP: 0.35, crouch: 0.3, jaw: 0.1 }, lie: { lie: 1, pitch: -0.05, spreadL: 0.42, spreadR: 0.42, liftL: -0.25, liftR: -0.25, neckP: 0.6, headP: 0.2, brow: -1, crest: 0 },
  slap: { spreadL: 1, spreadR: 0, liftL: -0.2, sweepL: 0.35, yaw: -0.5, crouch: 0.5, pitch: -0.05 }
};
const VIEWS = { front: [0, 4.5, 21, 4.2], side: [21, 4.5, 0, 4.0], back: [0, 6, -21, 4.0], '34': [14, 5.5, 15, 4.0], low: [5, 1.3, 13, 4.6], top: [0.1, 26, 6, 3], face: [5.5, 6.6, 8.5, 6.2], b34: [-14, 8, -14, 3.6], wide: [17, 6, 21, 4.4], breast: [3.2, 2.6, 7.4, 4.0] };
(async () => {
  const want = (process.argv[2] || 'all') === 'all' ? Object.keys(POSES) : process.argv[2].split(','), views = (process.env.VIEW || '34').split(','), pures = (process.env.PURE || '0').split(',').map(Number);
  const { p, errs, close } = await openArena({ w: 900, h: 620, post: !!process.env.POST, q: process.env.Q || 'medium', shadows: true, night: !!process.env.NIGHT });
  await p.evaluate(async () => { const { RocModel } = await import('/games/time-tree/js/actors/roc_model.js'); const { U } = await import('/games/time-tree/js/core/engine.js'); window.U = U; A.roc = new RocModel(); A.scene.add(A.roc.root); A.player.root ? A.player.root.position.set(0, 0, 0) : 0; A.def = Object.assign({}, A.roc.a); });
  const cells = [];
  for (const pure of pures) for (const id of want) for (const v of views) { const q = VIEWS[v] || VIEWS['34'];
    const u = await p.evaluate(([o, q, pure, night]) => { const R = A.roc, T = A.THREE; if (night) U.uNight.value = 1; Object.assign(R.a, A.def, o); R.step = o.step || 0; R.a.speed = o.speed || 0; R.t = 1.2; R.ph = 0; R.setPure(pure); if (pure > 0.9) R.a.thorn = 0; R.root.position.set(0, o.y || 0, 0); R.update(0); R.root.updateMatrixWorld(true); A.player.place(3.4, 5.2, Math.PI); A.step(1); R.update(0);
      const c = A.cam2 || (A.cam2 = new T.PerspectiveCamera(45, 900 / 620, 0.1, 500)), was = A.camera; c.position.set(q[0], q[1] + (o.y || 0) * 0.6, q[2]); c.lookAt(0, q[3] + (o.y || 0) * 0.8, 0.6); c.updateMatrixWorld(); A.camera = c; A.render(); A.camera = was; return A.renderer.domElement.toDataURL('image/jpeg', 0.9); }, [POSES[id], q, pure, !!process.env.NIGHT]);
    cells.push({ t: id + ' ' + v + (pures.length > 1 || pure ? ' pure ' + pure : ''), u }); }
  await sheet(p, cells, 'roc' + (process.env.TAG || '') + '.png', +(process.env.COLS || 3), +(process.env.CW || 420));
  console.log('cells', cells.length, 'errors', errs.length, errs.slice(0, 4)); await close();
})();
