// The Last Evening on its own, with the real sky, the mirror and the picture pipeline but nothing else of the game:
//   node mini/end.js [view,view…]   (environment: TAG, COLS, CW, W (width), H (hour), Q (quality), DO="js run on the page (E = the age)", RUN = seconds)
const { openArena, sheet } = require('./arena');
const V = {      // name: [eye, look, { me: [x, z, yaw], h (hour), do, run }]
  arrive: [[5, 6.2, 322], [0, 34, -60], { me: [0, 298, Math.PI] }], step: [[2.4, 2.9, 292], [0, 7, 200], { me: [0, 286, Math.PI] }], walk: [[2, 2.2, 206], [-6, 16, 60], { me: [0, 200, Math.PI] }],
  wall: [[6, 3.2, 40], [0, 16, -20], { me: [3, 30, Math.PI] }], wallfar: [[60, 24, 150], [0, 30, -60]], court: [[0, 9, -8], [0, 9, -100], { me: [0, -22, Math.PI], open: 1 }], floor: [[0, 62, -40], [0, 0, -68], { open: 1 }], seats: [[14, 4.5, -48], [-10, 5, -100], { me: [8, -58, 2.6], open: 1 }],
  tree: [[70, 40, 60], [0, 90, -158], { open: 1 }], under: [[10, 3, -92], [0, 60, -150], { open: 1, me: [6, -98, 2.9] }], hollow: [[8, 22, -100], [0, 27, -150], { open: 1 }], above: [[210, 190, 330], [0, 0, -30]], back: [[0, 5, -30], [0, 14, 306], { open: 1, me: [0, -40, 0] }], side: [[-260, 16, 60], [0, 40, -80]],
  go: [[70, 14, 96], [0, 30, -60], { do: 'E.pages.moss.go(-152,168)', run: 3.2 }], go2: [[70, 14, 96], [0, 34, -60], { run: 2.2 }], moss: [[-128, 6, 196], [-152, 2, 166]], kite: [[196, 8, 122], [168, 5, 90]], rain: [[-146, 5, 14], [-172, 2, -16]],
  set: [[5, 6.2, 322], [0, 34, -60], { me: [0, 298, Math.PI], h: 18.8 }], dusk: [[5, 6.2, 322], [0, 34, -60], { me: [0, 298, Math.PI], h: 19.8 }], stars: [[5, 6.2, 322], [0, 34, -60], { me: [0, 298, Math.PI], h: 23 }], dawn: [[5, 6.2, 322], [0, 34, -60], { me: [0, 298, Math.PI], h: 5.4 }], morn: [[5, 6.2, 322], [0, 34, -60], { me: [0, 298, Math.PI], h: 7 }]
};
(async () => {
  const want = (process.argv[2] || 'arrive,step,wall,court,tree,above').split(','), W = +(process.env.W || 960), H = Math.round(W * 0.58), Q = process.env.Q || 'medium';
  const { p, errs, close } = await openArena({ w: W, h: H, post: true, q: Q, shadows: true, pitch: 0.16 });
  const info = await p.evaluate(async ([Q]) => {
    const J = '/games/time-tree/js/', { Sky, KEYS_END } = await import(J + 'world/sky.js'), E3 = await import(J + 'core/engine.js'), { EndEra } = await import(J + 'world/end_world.js'), T = await import(J + 'world/end_terrain.js');
    for (const o of [...A.scene.children]) if (o.isLight || (o.isMesh && o.geometry.type === 'PlaneGeometry')) A.scene.remove(o); A.scene.background = null; A.camera.far = 12000; A.camera.near = 0.2; A.camera.updateProjectionMatrix();
    A.cfg = { ...E3.QUALITY[Q] }; A.settings.quality = Q; const t0 = performance.now(), E = window.E = new EndEra(A); const kids = [...A.scene.children]; E.scene = A.scene; await E.build(); const ms = performance.now() - t0; A.era = E;
    const sky = A.sky = new Sky(A.scene, A.cfg, KEYS_END); sky.setEra(KEYS_END, E.sky); sky.frozen = true; sky.apply(); E.activate(); A.renderer.shadowMap.enabled = true; A.E3 = E3; A.T = T;
    A.go = (n) => { for (let i = 0; i < n; i++) { const dt = 1 / 60; A.t += dt; E3.U.uTime.value += dt; E3.U.uPlayer.value.copy(A.player.pos); E.update(dt, A.camera, A.player.pos); A.fx.update(dt, A.camera); } };
    let tr = 0, me = 0; A.scene.traverse(o => { if (o.isMesh && o.visible) { me++; const g = o.geometry; tr += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } });
    return { ms: Math.round(ms), tree: E.tree.ms, tris: Math.round(tr / 1000) + 'k', meshes: me, tips: E.tree.tips.length, pages: Object.values(E.pages).map(q => q.list.length) };
  }, [Q]);
  console.log(JSON.stringify(info)); if (process.env.DO) await p.evaluate(s => (0, eval)(s), process.env.DO);
  const cells = [];
  for (const name of want) {
    const [eye, look, o = {}] = V[name], t0 = Date.now();
    const r = await p.evaluate(([eye, look, o, HR]) => {
      const P = A.player, c = A.camera; if (o.open) for (const k in E.pages) E.pages[k].set(false); if (o.do) (0, eval)(o.do); A.sky.hold = o.h ?? HR; A.sky.apply();
      if (o.me) { const y = P.groundHeight(o.me[0], o.me[1], 40); P.place(o.me[0], o.me[1], o.me[2], y); P.finish(1 / 60, 0); } else P.place(0, 0, 0, -900);
      c.position.set(...eye); c.lookAt(...look); c.updateMatrixWorld(); A.go(Math.round((o.run || 0.6) * 60)); A.sky.update(0, c, o.me ? P.pos : new A.THREE.Vector3(...look)); c.position.set(...eye); c.lookAt(...look); c.updateMatrixWorld();
      E.preRender(A.renderer, c); A.render(); const i = A.renderer.info.render; return { calls: i.calls };
    }, [eye, look, o, process.env.H ? +process.env.H : 18]);
    cells.push({ t: name + (o.h ? ' h' + o.h : ''), u: 'data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 88 })).toString('base64') }); console.log(name, Date.now() - t0 + ' ms');
  }
  await sheet(p, cells, 'end_' + (process.env.TAG || want[0]) + '.png', +(process.env.COLS || 2), +(process.env.CW || 900)); console.log('cells', cells.length, 'errors', errs.length, errs.slice(0, 6), await p.evaluate(() => A.errs.slice(0, 4))); await close();
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
