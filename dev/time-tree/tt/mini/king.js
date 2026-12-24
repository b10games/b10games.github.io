// The Dark King by himself in the Court of the Clock (real sky, sea, Tree and picture pipeline; no game round him):
//   node mini/king.js pose[@seconds],…     environment: TAG, COLS, CW, W, H (hour)
const { openArena, sheet } = require('./arena');
// name: { f: pose, a: base pose, book: how the book hangs, at: [x, z, yaw] from the court's middle, eye, look, run }
const V = {
  stand: { eye: [5, 3.4, 9], look: [0, 3.4, 0] }, front: { eye: [0.4, 2.2, 8.5], look: [0, 3.2, 0], book: 'read' }, read: { eye: [-4.6, 5.2, 5.2], look: [0.2, 2.9, 0.4], book: 'read', f: { on: 1, lx: 1.15, lz: 0.05, lh: 0.5, rx: 1.2, rz: 0.12, rh: 0.3, headP: 0.32 } },
  back: { eye: [2.4, 6.4, -5.0], look: [0, 2.6, 1.4], book: 'read', f: { on: 1, lx: 1.15, lz: 0.05, lh: 0.5, rx: 1.2, rz: 0.12, rh: 0.3, headP: 0.32 } },
  whirl: { eye: [5, 4.0, 9], look: [0, 2.6, 0], f: { on: 1, lx: 0, lz: 1.35, rx: 0, rz: 1.35, flare: 1, twist: 1.2, spin: 0.6 } }, spread: { eye: [0, 1.6, 10], look: [0, 3.4, 0], f: { on: 1, lx: 0.3, lz: 1.5, rx: 0.3, rz: 1.5, lh: -0.4, rh: -0.4, headP: -0.25, ruffle: 0.6 } },
  point: { eye: [-5.5, 3, 6.5], look: [0, 3.2, 1], f: { on: 1, rx: 1.55, rz: -0.05, rh: 0, lx: 0.2, lz: 0.2, lean: 0.12, headP: 0.1 } }, up: { eye: [4, 2, 9], look: [0, 4, 0], f: { on: 1, rx: 2.7, rz: 0.2, rh: -0.3, lx: 0.3, lz: 0.2, lean: -0.1, headP: -0.3 } },
  kneel: { eye: [4.6, 2.6, 6], look: [0, 1.8, 0.4], f: { on: 1, sink: 1.45, flare: 0.42, lean: 0.35, lx: 0.9, lz: 0.05, rx: 1.0, rz: 0.1, rh: 0.2, headP: 0.35 } }, move: { eye: [7, 3, 3], look: [0, 2.8, 0], f: { on: 1, lean: 0.25, lx: -0.3, lz: 0.35, rx: -0.3, rz: 0.35 }, drag: [0, -1.1] },
  sit: { eye: [4.2, 4.4, 9.5], look: [0, 4.0, 0], seat: 1, book: 'lap', f: { on: 1, sit: 1, lx: 0.95, lz: 0.08, lh: 0.4, rx: 1.0, rz: 0.12, rh: 0.3, headP: 0.38, lean: 0.06 } }, seatfar: { eye: [6, 3.2, 40], look: [0, 6, 0], seat: 1, book: 'lap', f: { on: 1, sit: 1, lx: 0.95, lz: 0.08, lh: 0.4, rx: 1.0, rz: 0.12, rh: 0.3, headP: 0.38, lean: 0.06 } }
};
(async () => {
  const want = (process.argv[2] || 'stand,front,read,back,whirl,spread').split(','), W = +(process.env.W || 900), H = Math.round(W * 0.62);
  const { p, errs, close } = await openArena({ w: W, h: H, post: true, q: 'medium', shadows: true, pitch: 0.16 });
  await p.evaluate(async () => {
    const J = '/games/time-tree/js/', { Sky, KEYS_END } = await import(J + 'world/sky.js'), E3 = await import(J + 'core/engine.js'), { EndEra } = await import(J + 'world/end_world.js'), { DarkKing, HeartGem } = await import(J + 'actors/darkking.js'), B = await import(J + 'actors/king_book.js');
    for (const o of [...A.scene.children]) if (o.isLight || (o.isMesh && o.geometry.type === 'PlaneGeometry')) A.scene.remove(o); A.scene.background = null; A.camera.far = 12000; A.camera.near = 0.2; A.camera.updateProjectionMatrix(); A.cfg = { ...E3.QUALITY.medium }; A.settings.quality = 'medium';
    const E = window.E = new EndEra(A); E.scene = A.scene; await E.build(); A.era = E; const sky = A.sky = new Sky(A.scene, A.cfg, KEYS_END); sky.setEra(KEYS_END, E.sky); sky.frozen = true; sky.hold = 18; sky.apply(); E.activate(); A.renderer.shadowMap.enabled = true; for (const k in E.pages) E.pages[k].set(false);
    const K = A.K = new DarkKing(); K.root.scale.setScalar(1.1); A.scene.add(K.root); K.written(0.8); const bk = A.bk = new B.KingBook(); K.root.add(bk.root); const q = A.q = new B.KingQuill(A.scene); const sh = A.sh = new B.Sheets(A.scene); const gem = A.gem = new HeartGem(); A.scene.add(gem.root); A.E3 = E3;
    A.set = (o) => {
      const C = E.court, s = C.seats[3]; let x = C.x, z = C.z, y = C.y, yaw = 0; if (o.seat) { x = s.x; z = s.z + 0.25; y = s.y - 0.36; yaw = 0; } K.root.position.set(x, y, z); K.root.rotation.y = yaw; Object.assign(K.f, { on: 0, lx: 0, lz: 0.12, lh: 0, rx: 0, rz: 0.12, rh: 0, lean: 0, roll: 0, spin: 0, sink: 0, flare: 0, twist: 0, sit: 0, headP: 0, headY: 0, lid: 0, ruffle: 0 }, o.f || {}); K.rate = 60; K.drag.set(o.drag ? o.drag[0] : 0, 0, o.drag ? o.drag[1] : 0);
      bk.root.visible = !!o.book; bk.open = bk.want = 1; bk.root.position.set(0, o.book === 'lap' ? 2.42 : 2.62, o.book === 'lap' ? 1.15 : 1.2); bk.root.rotation.set(o.book === 'lap' ? 0.55 : 0.72, 0, 0); if (o.book) bk.flip(3, 0.22, 0.9); q.root.visible = !!o.book; gem.root.visible = !!o.seat; gem.root.scale.setScalar(0.34); gem.root.position.set(x - 1.9, y + 5.6, z + 0.9);
      sh.clear(); if (o.book) sh.burst(x, y + 3, z + 1.6, 10, 5); A.org = [x, C.y, z];
    };
    A.go = (n) => { for (let i = 0; i < n; i++) { const dt = 1 / 60; A.t += dt; E3.U.uTime.value += dt; E3.U.uPlayer.value.copy(A.player.pos); E.update(dt, A.camera, A.player.pos); K.update(dt); bk.update(dt); K.root.updateMatrixWorld(true); const t = bk.root.localToWorld(new A.THREE.Vector3(0.62 + Math.sin(A.t * 2) * 0.35, 0.24, -0.3 + Math.sin(A.t * 9) * 0.03)); q.to(t, new A.THREE.Vector3(0.25, 1, 0.25), 20); if (A.first) { q.snap(); A.first = 0; } q.update(dt); sh.update(dt, E.court.y); gem.update(dt); A.fx.update(dt, A.camera); } };
  });
  const cells = [];
  for (const it of want) {
    const [name, at] = it.split('@'), o = V[name], t0 = Date.now();
    await p.evaluate(([o, at]) => { A.set(o); A.first = 1; const P = A.player, c = A.camera, g = A.org; P.place(g[0] + 3.4, g[2] + 3.2, -2.3, E.court.y); P.finish(1 / 60, 0); c.position.set(g[0] + o.eye[0], g[1] + o.eye[1], g[2] + o.eye[2]); c.lookAt(g[0] + o.look[0], g[1] + o.look[1], g[2] + o.look[2]); c.updateMatrixWorld(); A.go(Math.round(at * 60)); A.sky.update(0, c, P.pos); c.updateMatrixWorld(); E.preRender(A.renderer, c); A.render(); }, [o, +(at || 0.7)]);
    cells.push({ t: it, u: 'data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 88 })).toString('base64') }); console.log(it, Date.now() - t0 + ' ms');
  }
  await sheet(p, cells, 'king_' + (process.env.TAG || 'a') + '.png', +(process.env.COLS || 3), +(process.env.CW || 640)); console.log('errors', errs.length, errs.slice(0, 5), await p.evaluate(() => A.errs.slice(0, 4))); await close();
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
