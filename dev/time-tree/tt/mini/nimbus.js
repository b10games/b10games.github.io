// Nimbus in a row of poses: node mini/nimbus.js <pose,pose|all> (COLS, CW, NIGHT=1, COAT=dawn, BABY=1, VIEW=front|side|back|34|low|top|face, T=time)
const { openArena, sheet } = require('./arena');
const F = { air: 1, neckS: 0.25, spreadL: 1, spreadR: 1, wind: 1, y: 4, ears: -0.4 };
const POSES = {
  stand: {}, alert: { neckP: -0.5, ears: 1, headP: 0.05 }, walk: { speed: 3, step: 0.2 }, run: { speed: 9, step: 0.3, neckS: 0.6 }, sit: { sit: 1, tailC: 1, headP: 0.05 }, sleep: { lie: 1, coil: 1, neckS: 0.1, lid: 1, headP: 0.1, ears: -0.6, neckP: 0.35 },
  lie: { lie: 1, tailC: 0.6, headP: 0.05 }, bow: { pitch: 0.42, h: -0.55, spreadL: 0.5, spreadR: 0.5, liftL: 0.5, liftR: 0.5, tailP: 2.4, neckP: -0.9, jaw: 0.6, smile: 1, ears: 0.8 }, wide: { spreadL: 1, spreadR: 1, liftL: 0.35, liftR: 0.35, neckP: -0.4, jaw: 0.7, ears: 0.6 },
  glide: { ...F, liftL: 0.12, liftR: 0.12, curlL: 0.2, curlR: 0.2 }, up: { ...F, flap: 1, ph: 1.5 }, down: { ...F, flap: 1, ph: 4.4 }, mid: { ...F, flap: 1, ph: 3.1 }, rise: { ...F, flap: 1, ph: 0.2 }, bank: { ...F, roll: 0.75, turn: 1.2, liftL: 0.1, liftR: 0.2, headR: -0.2 },
  dive: { ...F, pitch: 0.7, sweepL: 0.9, sweepR: 0.9, neckS: 0, liftL: 0.1, liftR: 0.1 }, land: { ...F, wind: 0.3, pitch: -0.65, reach: 1, flap: 0.8, ph: 1.1, liftL: 0.35, liftR: 0.35, neckS: 1, y: 1.4 }, breath: { ...F, flap: 0.4, ph: 2.4, jaw: 1, neckP: 0.2, shine: 1 },
  low: { neckS: 0.7, neckP: 1.0, headP: 0.1, smile: 0.8, ears: 0.5 }, angry: { neckP: 0.3, headP: 0.1, jaw: 0.6, ears: -1, brow: 1, spreadL: 0.7, spreadR: 0.7, liftL: 0.75, liftR: 0.75, h: -0.25, puff: 1.12 }
};
const VIEWS = { front: [0, 3.2, 14, 2.6], side: [15, 3.6, 0.5, 2.4], back: [0, 6.6, -14, 2.6], '34': [9.5, 4.2, 11, 2.5], low: [4, 1.0, 9, 3], top: [0.1, 20, 3, 2], face: [3.2, 4.4, 7.4, 3.9], face2: [0.6, 4.2, 8.2, 3.9], b34: [-9, 6, -11, 2.4], close: [1.6, 4.4, 5.2, 4.0] };
(async () => {
  const want = (process.argv[2] || 'all') === 'all' ? Object.keys(POSES) : process.argv[2].split(','), views = (process.env.VIEW || '34').split(','), coats = (process.env.COAT || 'dawn').split(',');
  const { p, errs, close } = await openArena({ w: 900, h: 620, post: !!process.env.POST, q: process.env.Q || 'medium', shadows: true, night: !!process.env.NIGHT });
  await p.evaluate(async (baby) => { const { DragonModel } = await import('/games/time-tree/js/actors/dragon_model.js'); const { U } = await import('/games/time-tree/js/core/engine.js'); window.U = U; A.nim = new DragonModel({ baby }); A.scene.add(A.nim.root); if (baby) A.nim.root.scale.setScalar(0.22); A.def = { ...A.nim.a }; if (A.player && A.player.rig) A.player.rig.root.position.set(baby ? 1.4 : 3.4, 0, baby ? 0.4 : 2.2); }, !!process.env.BABY);
  const cells = [];
  for (const coat of coats) for (const id of want) for (const v of views) { const q = VIEWS[v] || VIEWS['34'];
    const u = await p.evaluate(([o, q, coat, night, baby, tm]) => { const N = A.nim, T = A.THREE; if (night) U.uNight.value = 1; N.coat(coat); Object.assign(N.a, A.def, o); N.step = o.step || 0; N.t = tm; N.ph = o.ph || 0; N.a.speed = o.speed || 0; N.root.position.y = o.y || 0; const r = N.a.rate; N.a.rate = 0; N.whisk.forEach(w => { w.started = false; }); N.update(0); N.update(0); N.a.rate = r;
      const k = baby ? 0.24 : 1, c = A.cam2 || (A.cam2 = new T.PerspectiveCamera(45, 900 / 620, 0.1, 500)), was = A.camera; c.position.set(q[0] * k, q[1] * k + (o.y || 0), q[2] * k); c.lookAt(0, q[3] * k + (o.y || 0), 0.6 * k); c.updateMatrixWorld(); A.camera = c; A.render(); A.camera = was; return A.renderer.domElement.toDataURL('image/jpeg', 0.9); }, [POSES[id], q, coat, !!process.env.NIGHT, !!process.env.BABY, +(process.env.T || 1.2)]);
    cells.push({ t: id + ' ' + v + (coats.length > 1 ? ' ' + coat : ''), u }); }
  await sheet(p, cells, 'nim' + (process.env.TAG || '') + '.png', +(process.env.COLS || 3), +(process.env.CW || 420));
  console.log('cells', cells.length, 'errors', errs.length, errs.slice(0, 4)); await close();
})();
