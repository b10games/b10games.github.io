// Galewatch by itself, on its real islet with the real sky:  node mini/gale.js [view,view…|all]   (env TAG, COLS, CW, W, H (hour), CALM=0..1)
const { openArena, sheet } = require('./arena');
const V = {      // [name, eye (world, y above the lookout's foot), look, options]
  far: [[628, 34, -78], [676, 2, -140]], land: [[664, 3.4, -112], [678, 2, -136], { me: [667, -120, 0.3] }], look: [[680.5, 2.9, -140.5], [688.4, 1.5, -145.4], { me: [684.6, -142.4, 2.6] }], scope: [[690.6, 2.4, -142.0], [687.3, 1.2, -145.6]],
  board: [[672.5, 2.6, -124.6], [678.5, 1.7, -131.5], { me: [675.4, -128.6, 2.4] }], page: [[676.9, 2.0, -129.6], [679.2, 1.5, -132.0]], house: [[667.5, 3.2, -138.6], [657.5, 2.1, -133], { me: [662.6, -134.0, -1.6] }], tree: [[667, 3.4, -152.5], [659, 2.4, -145.5]], sock: [[676, 4, -128], [686.5, 7.6, -145]], out: [[683.6, 2.5, -140.2], [720, 9, -188]], back: [[700, 8, -166], [676, 2, -138]], top: [[676, 46, -118], [674, 0, -139]]
};
(async () => {
  const want = !process.argv[2] || process.argv[2] === 'all' ? Object.keys(V) : process.argv[2].split(','), W = +(process.env.W || 960), HH = Math.round(W * 0.58), HR = +(process.env.H || 10), calm = +(process.env.CALM || 0);
  const { p, errs, close } = await openArena({ w: W, h: HH, post: true, q: 'medium', shadows: true, pitch: 0.16 });
  const info = await p.evaluate(async ([HR, calm]) => {
    const J = '/games/time-tree/js/', G3 = A.THREE, T = await import(J + 'world/sky_terrain.js'), { Islands } = await import(J + 'world/islands.js'), { Sky, KEYS_SKY } = await import(J + 'world/sky.js'), E3 = await import(J + 'core/engine.js'), { Colliders } = await import(J + 'world/colliders.js'), GW = await import(J + 'world/galewatch.js');
    for (const o of [...A.scene.children]) if (o.isLight || (o.isMesh && o.geometry.type === 'PlaneGeometry')) A.scene.remove(o); A.scene.background = null; A.camera.far = 12000; A.camera.near = 0.2; A.camera.updateProjectionMatrix(); E3.U.uSee.value = 1;
    const cfg = { ...E3.QUALITY.medium }, sky = A.sky = new Sky(A.scene, cfg, KEYS_SKY); sky.setEra(KEYS_SKY, { lift: 520, fog: [0.00016, 0.0034, -40, 0.7] }); sky.time = HR; sky.frozen = true; sky.apply(); A.renderer.shadowMap.enabled = true;
    A.scene.add(new G3.Mesh(new G3.PlaneGeometry(26000, 26000).rotateX(-Math.PI / 2), E3.worldMat({ color: '#f4f8ff', wrap: 0.8 })));
    const all = T.ISLANDS.slice(), ids = new Set(['galewatch', 'harpstorm']); T.ISLANDS.length = 0; T.ISLANDS.push(...all.filter(I => ids.has(I.id))); const isl = new Islands(A.scene, cfg); await isl.build(); for (const L of isl.list) { L.near.visible = true; L.far.visible = false; L.near.castShadow = true; } T.ISLANDS.length = 0; T.ISLANDS.push(...all);
    const E = A.era; E.id = 'sky'; E.cols = new Colliders(); E.T = T; E.scene = A.scene; E.seaY = 0; E.floorAt = (x, z) => T.height(x, z); E.groundAt = E.floorAt; E.camFloor = (x, y, z) => { const h = T.height(x, z); return h > y - 40 ? h : -1e9; }; E.solidAt = () => false; E.liftAt = T.liftAt; E.draftAt = T.draftAt; E.isSafe = () => true; A.fx.eraNow = 'sky';
    const n0 = A.scene.children.length, t0 = performance.now(), G = A.G = GW.buildGalewatch(A.scene, E.cols, { emitter: e => A.fx.emitter(Object.assign(e, { era: 'sky' })) }), ms = performance.now() - t0; let tr = 0, me = 0;
    for (const o of A.scene.children.slice(n0)) o.traverse(q => { if (q.isMesh) { me++; const g = q.geometry; tr += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
    A.calm = calm; A.tick = (n) => { for (let i = 0; i < n; i++) { const dt = 1 / 60; A.t += dt; E3.U.uTime.value += dt; G.update(A.t, dt, A.camera, A.calm); } A.fx.update(n / 60, A.camera); };
    return { ms: Math.round(ms), meshes: me, tris: Math.round(tr), cols: E.cols.all.length, gy: +G.gy.toFixed(2), floor: +G.floor.toFixed(2), sight: G.sight.toArray().map(v => +v.toFixed(2)) };
  }, [HR, calm]);
  console.log(JSON.stringify(info)); const cells = [];
  for (const w of want) {
    const [eye, look, o = {}] = V[w];
    const r = await p.evaluate(([eye, look, o, HR]) => {
      const P = A.player, c = A.camera, G = A.G, e = new A.THREE.Vector3(eye[0], G.gy + eye[1], eye[2]), l = new A.THREE.Vector3(look[0], G.gy + look[1], look[2]); A.sky.time = HR; A.sky.apply(); c.position.copy(e); c.lookAt(l); c.updateMatrixWorld(); A.tick(60);
      if (o.me) { const y = P.groundHeight(o.me[0], o.me[1], G.gy + 3); P.place(o.me[0], o.me[1], o.me[2], y); P.vel.set(0, 0, 0); P.root && (P.root.visible = true); } else P.place(0, 0, 0, -900);
      A.sky.update(0, c, l); c.position.copy(e); c.lookAt(l); c.updateMatrixWorld(); P.bean && P.bean.root && P.bean.root.position.copy(P.pos); A.render(); return { me: o.me ? P.pos.toArray().map(v => +v.toFixed(2)) : 0, calls: A.renderer.info.render.calls };
    }, [eye, look, o, HR]);
    cells.push({ t: w, u: 'data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 88 })).toString('base64') }); if (r.me) console.log(w, JSON.stringify(r));
  }
  await sheet(p, cells, 'gale_' + (process.env.TAG || 'a') + '.png', +(process.env.COLS || 3), +(process.env.CW || 620)); console.log('cells', cells.length, 'errors', errs.length, errs.slice(0, 5), await p.evaluate(() => A.errs.slice(0, 3))); await close();
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
