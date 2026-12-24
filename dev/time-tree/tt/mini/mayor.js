// The Mayor in a row of poses: node mini/mayor.js <pose,pose|all> (COLS, CW, NIGHT=1, VIEW=front|side|back|34|low|top|face|hat, T, TAG)
const { openArena, sheet } = require('./arena');
const POSES = { rest: {}, swim: { swim: 0.55, turn: 0.5 }, stand: { stand: 1, chest: 1, fins: 0.8 }, talk: { stand: 1, jaw: 0.8, brow: 0.8, fins: 1, chest: 1 }, stern: { stand: 0.8, frown: 1, brow: -0.6, lid: 0.45 }, moved: { stand: 0.7, frown: -0.8, brow: 0.8, lid: 0.15, jaw: 0.15 }, doze: { lid: 1, fins: 0, swim: 0.03 }, wave: { stand: 1, wave: 1, fins: 0.6, jaw: 0.4, twirl: 1 }, pearls: { stand: 1, chest: 1, brow: 1, frown: -0.3 } };
const VIEWS = { front: [0, 0.6, 10.5, 0], side: [11, 1.2, -1.2, 0, -1.2], back: [-4, 3.2, -11, 0, -1], '34': [6, 1.6, 8, 0], low: [2.6, -2.6, 7, 0], top: [0.1, 13, -1, 0, -1.2], face: [1.6, 0.8, 5.6, 0.1, 1.2], hat: [-2.2, 2.2, 3.6, 1.1, 0.9], chest: [0.8, -1.2, 5.2, -0.6, 0.8] };
(async () => {
  const want = (process.argv[2] || 'all') === 'all' ? Object.keys(POSES) : process.argv[2].split(','), views = (process.env.VIEW || '34').split(',');
  const { p, errs, close } = await openArena({ w: 900, h: 620, post: !!process.env.POST, q: 'medium', shadows: true, night: !!process.env.NIGHT });
  await p.evaluate(async () => { const { MayorModel } = await import('/games/time-tree/js/actors/mayor_model.js'); const t = performance.now(); A.ma = new MayorModel(); A.built = performance.now() - t; A.scene.add(A.ma.root); A.def = Object.assign({}, A.ma.a); let n = 0; A.ma.root.traverse(o => { if (o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); A.tris = Math.round(n); A.player.rig.root.visible = false; });
  const cells = [];
  for (const id of want) for (const v of views) { const q = VIEWS[v] || VIEWS['34'];
    const u = await p.evaluate(([o, q, tm, id]) => { const N = A.ma, T = A.THREE; Object.assign(N.a, A.def, o); Object.assign(N.cur, N.a); N.t = tm; N.blinkT = 9; N.blink = 0; N.root.position.set(0, 3, 0); N.write = id === 'talk' ? 1 : 0; for (const x of N.pearls) x.visible = id === 'pearls'; for (const w of N.whisk) w.on = false; for (let i = 0; i < 30; i++) N.pose(1 / 60); N.root.updateMatrixWorld(true);
      const R = A.player.rig; R.root.visible = true; R.root.position.set(3.2, 1.6, 3.2); R.root.rotation.y = -2.4; R.update(1 / 60, { speed: 0, ground: true, vy: 0, mode: 'ground', turn: 0 });
      const c = A.cam2 || (A.cam2 = new T.PerspectiveCamera(42, 900 / 620, 0.1, 500)), was = A.camera; c.position.set(q[0], q[1] + 3, q[2]); c.lookAt(0, q[3] + 3, q[4] || 0.3); c.updateMatrixWorld(); A.camera = c; A.scene.updateMatrixWorld(true); A.render(); const u = A.renderer.domElement.toDataURL('image/jpeg', 0.9); A.camera = was; return u; }, [POSES[id] || {}, q, +(process.env.T || 1.3), id]);
    cells.push({ t: id + ' ' + v, u }); }
  await sheet(p, cells, 'mayor' + (process.env.TAG || '') + '.png', +(process.env.COLS || 3), +(process.env.CW || 420));
  console.log('cells', cells.length, 'built in', await p.evaluate(() => Math.round(A.built) + ' ms, triangles ' + A.tris), 'errors', errs.length, errs.slice(0, 4)); await close();
})();
