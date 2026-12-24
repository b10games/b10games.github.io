// the cloak falls, and who was in it: node mini/orinfall.js "0.05,0.3,0.6,…" [view front|side|wide|low] ; TAG, COLS, CW
const { openKing, sheet } = require('./kingpage');
(async () => {
  const R = await openKing({}), { p, errs, close } = R; console.log(JSON.stringify(R.info)); const cells = [];
  for (const view of (process.argv[3] || 'front').split(',')) {
    await p.evaluate(async () => {
      const { OldOrin } = await import('/games/time-tree/js/actors/orin_old.js'), { Fall } = await import('/games/time-tree/js/actors/king_fall.js'), B = A.boss, C = E.court; if (A.F) { A.F.reset(); A.O.remove(); } B.m.fallen = null; A.prog.flags.kingDown = 1; B.sync(); B.w && Object.assign(B.w, { lx: 1.0, lz: -0.42, lh: 0.9, rx: 1.0, rz: -0.42, rh: 0.9, lean: 0.42, headP: 0.6, sink: 1.5, flare: 0.4, lid: 0.4 }); A.put(C.x + 0.7, C.z + 7.2 + 4.4, Math.PI); A.step(60);
      A.F = new Fall(B.m); A.O = new OldOrin().addTo(E.scene); A.O.do('hold', { up: 0 }); A.F.begin(); B.heartAt = 'free'; const w = B.pos.clone(); A.O.snap(); const h0 = B.heart.root.position.clone(), V = B.pos.constructor, n = new V();
      A.follow = () => { const F = A.F, O = A.O; B.m.root.updateMatrixWorld(true); B.m.root.localToWorld(n.copy(F.neck)); const y0 = n.y - 0.28; O.at(n.x, B.gy + Math.max(0, (n.y - B.gy) - 0.28 * (1 - F.drop)), n.z, 0); O.w.up = F.t > 0.9 ? 1 : 0; O.update(1 / 60); const k = Math.min(1, Math.max(0, (F.t - 1.2) / 1.6)), e = k * k * (3 - 2 * k); B.heart.root.position.lerpVectors(h0, O.heart, e); B.heart.root.scale.setScalar(0.3 - 0.15 * e); };
      A.track = A.follow;
    });
    for (const T of (process.argv[2] || '0.05,0.3,0.6,0.9,1.2,1.6,2,2.6,3.4,5').split(',').map(Number)) {
      const s = await p.evaluate(([T, view]) => { let n = 0; while (A.F.t < T && n++ < 999) A.step(1); const C = E.court, B = A.boss, z = C.z + 7.2; const V = { front: [[C.x - 2.4, 2.9, z + 6.4], [C.x, 2.5, z + 1.2], 40], side: [[C.x + 6.2, 2.4, z + 2.4], [C.x, 2.2, z + 1], 42], wide: [[C.x - 5, 5.2, z + 8], [C.x, 1.8, z + 1], 42], low: [[C.x - 0.6, 2.35, z + 4.0], [C.x, 2.1, z + 1.2], 40] }[view]; A.camera.position.set(...V[0]); A.camera.lookAt(...V[1]); A.camera.fov = V[2]; A.camera.updateProjectionMatrix(); A.camera.updateMatrixWorld(); return A.F.t.toFixed(2) + ' drop ' + A.F.drop.toFixed(2); }, [T, view]); cells.push({ t: view + ' ' + s, u: await R.page() });
    }
    await p.evaluate(() => { A.track = null; });
  }
  await sheet(p, cells, 'orinfall_' + (process.env.TAG || 'a') + '.png', +(process.env.COLS || 4), +(process.env.CW || 480)); console.log('errors', errs.length, errs.slice(0, 5), await p.evaluate(() => A.errs.slice(0, 5))); await close();
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
