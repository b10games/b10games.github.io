// The small things of the Last Evening, close up:   node mini/kept.js apple,apple@0.3,apple@end,dog,…,chair,empty
//   name = kept, name@t = t seconds after it was let go, name@end = afterwards (times of one thing must rise). Env: TAG, COLS, CW, W, D (distance), Q
const { openArena, sheet } = require('./arena');
(async () => {
  const want = (process.argv[2] || 'apple,bubble,cake,dog,bell,chess,cup,fish,wishes,snow,bolt,rocket').split(','), W = +(process.env.W || 760), Q = process.env.Q || 'medium';
  const { p, errs, close } = await openArena({ w: W, h: Math.round(W * 0.66), post: true, q: Q, shadows: true, pitch: 0.16 });
  const info = await p.evaluate(async ([Q]) => {
    const J = '/games/time-tree/js/', { Sky, KEYS_END } = await import(J + 'world/sky.js'), E3 = await import(J + 'core/engine.js'), { EndEra } = await import(J + 'world/end_world.js'), T = await import(J + 'world/end_terrain.js'), KP = window.KP = await import(J + 'world/end_kept.js'); A.T = T; A.E3 = E3;
    for (const o of [...A.scene.children]) if (o.isLight || (o.isMesh && o.geometry.type === 'PlaneGeometry')) A.scene.remove(o); A.scene.background = null; A.camera.far = 14000; A.camera.near = 0.2; A.camera.updateProjectionMatrix(); A.bus = A.bus || E3.bus; A.hits = []; A.bus.on('keptSound', e => A.hits.push(e.s)); A.bus.on('keptGone', e => A.hits.push('(' + e.id + ' gone)'));
    A.cfg = { ...E3.QUALITY[Q] }; A.settings.quality = Q; const t0 = performance.now(), E = window.E = new EndEra(A); E.scene = A.scene; await E.build(); const ms = performance.now() - t0; A.era = E;
    const sky = A.sky = new Sky(A.scene, A.cfg, KEYS_END); sky.setEra(KEYS_END, E.sky); sky.frozen = true; sky.hold = 18; sky.apply(); E.activate(); A.renderer.shadowMap.enabled = true;
    A.go = (dt) => { A.t += dt; E3.U.uTime.value += dt; E3.U.uPlayer.value.copy(A.player.pos); E.update(dt, A.camera, A.player.pos); A.fx.update(dt, A.camera); };
    let me = 0, tr = 0; for (const id in E.kept.items) E.kept.items[id].g.traverseVisible(o => { if (o.isMesh) { me++; const g = o.geometry; tr += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } }); return { ms: Math.round(ms), keptMeshes: me, tris: Math.round(tr / 1000) + 'k' };
  }, [Q]); console.log(JSON.stringify(info));
  const cells = [], D = +(process.env.D || 0);
  for (const w of want) {
    const [id, at] = w.split('@');
    const r = await p.evaluate(([id, at, D]) => {
      const V3 = A.THREE.Vector3, c = A.camera, P = A.player, far = { mountain: [-31, 1750, 200], isle: [-68, 960, 130], city: [63, 1230, 90], whale: [104, 690, 30], ship: [203, 640, 25], comet: [-14, 5200, 3000] }[id]; let eye, look;
      if (far) { P.place(0, 270, 0, 0); const a = far[0] * Math.PI / 180; eye = new V3(0, 6, 262); look = new V3(Math.sin(a) * far[1], far[2], -Math.cos(a) * far[1]); if (id !== 'comet') look.add(new V3(0, 0, 0)); }
      else if (id === 'chair') { const a = E.kept.sit.a, q = KP.LOG, x = q.x, z = q.z; eye = new V3(x + Math.sin(a + 0.75) * 4.4, 3.2, z + Math.cos(a + 0.75) * 4.4); look = new V3(x + 0.2, 1.7, z); P.place(x + 3, z + 3, 0, P.groundHeight(x + 3, z + 3, 40)); }
      else { const q = KP.THINGS.concat(KP.EMPTY).find(o => o.id === id), T0 = E.kept.items[id], y = T0 ? T0.y : 0.62, d = D || (id === 'rocket' ? 13 : id === 'bolt' ? 15 : q.big ? 5.2 : q.wet ? 5 : 2.9), a = q.yaw + 0.32, ly = id === 'rocket' ? 24 : id === 'bolt' ? 9 : id === 'bell' ? 1.5 : id === 'snow' ? 1.2 : y + 0.35; eye = new V3(q.x + Math.sin(a) * d, id === 'rocket' ? 3 : y + (q.big ? 1.6 : 1.05), q.z + Math.cos(a) * d); look = new V3(q.x, ly, q.z);
        const pa = q.yaw - 0.75, pd = (q.big || 0.6) + 1.7; P.place(q.x + Math.sin(pa) * pd, q.z + Math.cos(pa) * pd, pa + Math.PI, Math.max(0, A.T.height(q.x + Math.sin(pa) * pd, q.z + Math.cos(pa) * pd))); P.finish(1 / 60, 0); if (at && T0) { if (T0.state === 'kept') T0.go(); const t1 = at === 'end' ? 99 : +at; let n = 0; while (T0.state === 'going' && T0.t < t1 - 1e-4 && n++ < 900) A.go(1 / 60); if (T0.state === 'gone') for (let i = 0; i < 90; i++) A.go(1 / 60); } }
      c.position.copy(eye); c.lookAt(look); c.updateMatrixWorld(); for (let i = 0; i < 3; i++) A.go(1 / 60); A.sky.update(0, c, P.pos); c.position.copy(eye); c.lookAt(look); c.updateMatrixWorld(); E.preRender(A.renderer, c); A.render(); return A.renderer.info.render.calls;
    }, [id, at || '', D]); cells.push({ t: w, u: 'data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 90 })).toString('base64') });
  }
  await sheet(p, cells, 'kp_' + (process.env.TAG || 'a') + '.png', +(process.env.COLS || 4), +(process.env.CW || 620)); console.log('sounds', await p.evaluate(() => A.hits.join(' '))); console.log('cells', cells.length, 'errors', errs.length, errs.slice(0, 6), await p.evaluate(() => A.errs.slice(0, 4))); await close();
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
