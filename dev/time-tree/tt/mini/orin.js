// old Orin by himself, in the light of the court: node mini/orin.js "hold;open;lap:lid=.6,smile=1;stand@side;…" ; TAG, COLS, CW, H (hour), DIST
const { openKing, sheet } = require('./kingpage');
(async () => {
  const R = await openKing({}), { p, errs, close } = R; console.log(JSON.stringify(R.info)); const cells = [], H = +(process.env.H || 18), D = +(process.env.DIST || 3.1);
  await p.evaluate(async (H) => { const { OldOrin } = await import('/games/time-tree/js/actors/orin_old.js'), { HeartGem } = await import('/games/time-tree/js/actors/darkking.js'), B = A.boss, C = E.court; A.sky.hold = H; A.sky.apply(); B.sync(); B.leave(); A.O = new OldOrin().addTo(E.scene); A.O.at(C.x, C.y, C.z + 8.4, 0); A.HG = new HeartGem(); E.scene.add(A.HG.root); A.HG.root.scale.setScalar(0.15); A.put(C.x + 6, C.z + 2, -2.2); }, H);
  for (const q of (process.argv[2] || 'stand;stand@side;stand@back;hold;hold@side;open;brow;wipe;show;wave;hold:lid=.9;open:brow=1,lid=0,smile=1,fresh=1').split(';')) {
    const [pose, opt] = q.split(':'), [name, view] = pose.split('@');
    await p.evaluate(([name, view, opt, D]) => {
      const O = A.O, C = E.court, w = { lid: 0.34, brow: -0.4, smile: 0, fresh: 0, up: 1 }; for (const kv of (opt || '').split(',').filter(Boolean)) { const [k, v] = kv.split('='); w[k] = +v; } O.do(name, w); const sit = ['lap', 'step', 'write', 'wipe'].includes(name); O.at(C.x, C.y + (sit ? 0.0 : 0), C.z + 8.4, 0); O.snap(); if (opt && opt.includes('tear')) { O.tear(0); O.tear(1); for (let i = 0; i < 40; i++) O.update(1 / 60); }
      const held = ['hold', 'carry', 'give', 'open', 'step'].includes(name); A.HG.root.visible = held; if (held) { A.HG.root.position.copy(O.heart); if (name === 'open') A.HG.root.position.y += 0.35; } A.HG.update(0.016); for (const m of [...document.querySelectorAll('#caption')]) m.className = '';
      const a = view === 'side' ? 1.45 : view === 'back' ? 3.0 : view === 'half' ? 0.8 : view === 'face' ? 0.12 : 0.35, d = view === 'face' ? D * 0.42 : D, y = view === 'face' ? 0.72 : 0.6; A.step(1); A.camera.position.set(C.x + Math.sin(a) * d, C.y + y + 0.35 * d / 3, C.z + 8.4 + Math.cos(a) * d); A.camera.lookAt(C.x, C.y + y - 0.02, C.z + 8.4); A.camera.fov = 34; A.camera.updateProjectionMatrix(); A.camera.updateMatrixWorld();
    }, [name, view, opt, D]); cells.push({ t: q, u: await R.page() });
  }
  await sheet(p, cells, 'orin_' + (process.env.TAG || 'a') + '.png', +(process.env.COLS || 4), +(process.env.CW || 480)); console.log('errors', errs.length, errs.slice(0, 5), await p.evaluate(() => A.errs.slice(0, 5))); await close();
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
