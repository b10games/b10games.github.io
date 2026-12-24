// The kept moments of the Last Evening, close up:
//   node mini/moments.js <moss|kite|rain> <what,what…>      what: a view's name (kept), a time in seconds (seen from CAM), or name@time
//   environment: TAG, COLS, CW, W, CAM = the view the times are seen from, Q, H (hour)
const { openArena, sheet } = require('./arena');
const VIEW = {     // eye, look (in the moment's own space; y over the isle)
  moss: { shore: [[2, 3.2, 27], [0, 1.6, 0]], front: [[1.6, 2.6, 14.5], [-0.3, 1.5, 2]], close: [[1.9, 1.7, 8.6], [-0.7, 1.6, 4.2]], flour: [[0.9, 1.6, 7.4], [-0.6, 1.7, 4.3]], stall: [[-5.4, 1.9, 3.2], [-9.2, 1.0, -0.6]], tea: [[4.6, 1.7, 4.4], [7.4, 0.8, 1.8]], kids: [[2.4, 1.5, 9.4], [3.2, 1.0, 5.8]], cat: [[3.8, 1.3, 3.4], [0.9, 1.1, 0.4]], well: [[-6, 2.2, 1.2], [-1.5, 1.6, -4.4]], top: [[0, 15, 13], [0, 0, 0]], back: [[-1, 3.4, -14], [0, 1.2, 2]] },
  kite: { shore: [[2, 3.2, 26], [0, 3, 0]], front: [[1.2, 2.4, 13], [1.2, 1.9, 1.5]], close: [[2.2, 1.8, 8.4], [2.0, 1.5, 2]], orin: [[4.2, 1.4, 5.2], [5.9, 1.0, 1.6]], lio: [[0.6, 1.6, 4.4], [-1.6, 1.3, 1.0]], sheep: [[2.2, 1.2, 6.2], [3.6, 0.8, 3.4]], mill: [[3, 3, 5], [-8, 4, -8]], top: [[0, 16, 13], [0, 0, 0]], up: [[-4, 1.8, 7], [4, 6.5, 1]] },
  rain: { shore: [[2, 3.2, 26], [0, 3, 0]], front: [[1.2, 2.2, 12.5], [0, 1.9, 0]], close: [[1.3, 1.5, 6.3], [1.2, 1.15, 2.6]], behind: [[4.6, 1.5, 3.8], [1.7, 0.9, 2.6]], cook: [[-1.8, 1.7, 2.6], [-5.6, 1.4, -2.2]], kid: [[3.2, 1.3, 8.2], [5.2, 0.7, 5.0]], wall: [[2, 2.6, 5], [-2, 4, -9]], top: [[0, 16, 13], [0, 0, 0]], puddle: [[-1.5, 1.4, 7.5], [-1.2, 0, 2.5]] }
};
(async () => {
  const id = process.argv[2] || 'moss', want = (process.argv[3] || 'shore,front').split(','), W = +(process.env.W || 960), Q = process.env.Q || 'medium', cam = process.env.CAM || 'front';
  const { p, errs, close } = await openArena({ w: W, h: Math.round(W * 0.58), post: true, q: Q, shadows: true, pitch: 0.16 });
  const info = await p.evaluate(async ([Q, id]) => {
    const J = '/games/time-tree/js/', { Sky, KEYS_END } = await import(J + 'world/sky.js'), E3 = await import(J + 'core/engine.js'), { EndEra } = await import(J + 'world/end_world.js'), T = await import(J + 'world/end_terrain.js');
    for (const o of [...A.scene.children]) if (o.isLight || (o.isMesh && o.geometry.type === 'PlaneGeometry')) A.scene.remove(o); A.scene.background = null; A.camera.far = 12000; A.camera.near = 0.2; A.camera.updateProjectionMatrix(); A.bus = A.bus || E3.bus; A.hits = []; for (const n of ['flour', 'sneeze', 'laughs', 'toLight', 'momentGo', 'momentGone', 'drip', 'clang', 'splat', 'baa', 'yes', 'crownFalls']) A.bus.on(n, () => A.hits.push(n));
    A.cfg = { ...E3.QUALITY[Q] }; A.settings.quality = Q; const t0 = performance.now(), E = window.E = new EndEra(A); E.scene = A.scene; await E.build(); const ms = performance.now() - t0; A.era = E; const M = window.M = E.moments[id];
    const sky = A.sky = new Sky(A.scene, A.cfg, KEYS_END); sky.setEra(KEYS_END, E.sky); sky.frozen = true; sky.hold = 18; sky.apply(); E.activate(); A.renderer.shadowMap.enabled = true;
    A.go = (dt) => { A.t += dt; E3.U.uTime.value += dt; E3.U.uPlayer.value.copy(A.player.pos); E.update(dt, A.camera, A.player.pos); A.fx.update(dt, A.camera); };
    const cnt = g => { let tr = 0, me = 0; g.traverseVisible(o => { if (o.isMesh) { me++; const q = o.geometry; tr += (q.index ? q.index.count : q.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } }); return me + ' meshes, ' + Math.round(tr / 1000) + 'k triangles'; }, k = cnt(M.g); M.set('playing'); const pl = cnt(M.g); M.set('kept');
    return { buildMs: Math.round(ms), kept: k, playing: pl, people: M.people.length };
  }, [Q, id]); console.log(JSON.stringify(info));
  const cells = []; let now = 0, on = false;
  for (const w of want) {
    const [name, at] = /^[\d.]+$/.test(w) ? [cam, +w] : w.includes('@') ? [w.split('@')[0], +w.split('@')[1]] : [w, null], [eye, look] = VIEW[id][name] || VIEW[id].front;
    const r = await p.evaluate(([eye, look, at, on, HR]) => {
      const P = A.player, c = A.camera, e = M.w(...eye), l = M.w(...look), t0 = performance.now(); if (!on) { const s = M.w(1.2, 0, 13.2); P.place(s.x, s.z, M.yaw + Math.PI, P.groundHeight(s.x, s.z, 40)); P.finish(1 / 60, 0); } if (HR) { A.sky.hold = HR; A.sky.apply(); }
      c.position.copy(e); c.lookAt(l); c.updateMatrixWorld(); if (at !== null) { if (!on) M.go(); let n = 0; while (M.t < at - 1e-4 && M.state === 'playing' && n++ < 2000) A.go(1 / 60); if (M.state !== 'playing') for (let i = 0; i < 40; i++) A.go(1 / 60); } else for (let i = 0; i < 12; i++) A.go(1 / 60);
      A.sky.update(0, c, M.w(0, 0, 3)); c.position.copy(e); c.lookAt(l); c.updateMatrixWorld(); E.preRender(A.renderer, c); A.render(); return [Math.round(performance.now() - t0), +M.t.toFixed(2), M.state];
    }, [eye, look, at, on, process.env.H ? +process.env.H : 0]); if (at !== null) on = true;
    cells.push({ t: name + (at !== null ? '  t = ' + at + ' s' : ''), u: 'data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 90 })).toString('base64') }); console.log(w, r.join(' '));
  }
  await sheet(p, cells, 'mo_' + (process.env.TAG || id) + '.png', +(process.env.COLS || 2), +(process.env.CW || 900)); console.log('events', await p.evaluate(() => A.hits.join(' '))); console.log('cells', cells.length, 'errors', errs.length, errs.slice(0, 6), await p.evaluate(() => A.errs.slice(0, 4))); await close();
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
