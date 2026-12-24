// the last page of the book: node mini/lastpage.js "0,0.1,0.2,…" ; TAG, COLS, CW
const { openKing, sheet } = require('./kingpage');
(async () => {
  const R = await openKing({}), { p, errs, close } = R; const cells = [];
  await p.evaluate(async () => { const { LastPage } = await import('/games/time-tree/js/actors/last_page.js'), B = A.boss, C = E.court; A.prog.flags.kingDown = 1; B.sync(); const t0 = performance.now(); A.L = new LastPage(B.book); A.ms = performance.now() - t0; A.L.show(1, 1); A.put(C.x + 5.6, C.z + 6.4, Math.PI); A.step(30); });
  console.log('made in ms', await p.evaluate(() => Math.round(A.ms)));
  for (const T of (process.argv[2] || '0,0.12,0.25,0.4,0.55,0.75,0.9,1').split(',').map(Number)) { await p.evaluate((T) => { A.L.set(T, 0.8); A.step(2); const b = A.boss.book.root; b.updateMatrixWorld(true); const V = b.position.constructor, at = (x, y, z) => b.localToWorld(new V(x, y, z)); A.camera.position.copy(at(0.1, 2.5, 1.75)); A.camera.lookAt(at(0.05, 0, 0.06)); A.camera.fov = 36; A.camera.updateProjectionMatrix(); A.camera.updateMatrixWorld(); }, T); cells.push({ t: 'k ' + T, u: await R.page() }); }
  await sheet(p, cells, 'lastpage_' + (process.env.TAG || 'a') + '.png', +(process.env.COLS || 4), +(process.env.CW || 480)); console.log('errors', errs.length, errs.slice(0, 5), await p.evaluate(() => A.errs.slice(0, 5))); await close();
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
