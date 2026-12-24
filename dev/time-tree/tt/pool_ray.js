// What lies between the camera and the sky's pool of night? Rays through the picture say which mesh is hit first
const { open, close, OUT } = require('./lib');
(async () => {
  const { p, errs } = await open({ query: '?q=low', w: 960, h: 540 }), H = require('./help')(p, { pre: 'ray_' });
  await p.evaluate(() => { const a = __app; a.play(); a.setTime(13, true); }); await H.goEra('sky'); await H.settle(4);
  await p.evaluate(() => { const A = __app, K = A.rests.list().find(K => K.w === 'hush'), s = K.s, t = s.face + 0.5, d = 7; A.player.place(s.x + Math.sin(t) * d, s.z + Math.cos(t) * d, t + Math.PI); A.cam.yaw = t; A.cam.pitch = 0.3; A.cam.snap(A.player.pos, t); A.spawner.reset(); A.spawner.off = true; }); await H.settle(3); await H.run(0.5);
  const r = await p.evaluate(async () => {
    const T3 = (await import('/games/time-tree/js/core/engine.js')).THREE, A = __app, E = A.era, K = A.rests.list().find(K => K.w === 'hush'), out = { nan: [], hits: [] }, rc = new T3.Raycaster(); A.camera.updateMatrixWorld(); E.scene.updateMatrixWorld(true);
    const name = (o) => { let n = '', q = o; while (q) { n = (q.name || q.type) + '>' + n; q = q.parent; } return n + ' ' + (o.material.type || '') + ' tr ' + o.material.transparent + ' ro ' + o.renderOrder + (o.isInstancedMesh ? ' inst ' + o.count : ''); };
    for (const [x, y] of [[-0.06, 0.118], [-0.06, 0.3], [0.3, 0.2], [-0.5, 0.3], [0, -0.3], [0.4, -0.5]]) {
      rc.setFromCamera(new T3.Vector2(x, y), A.camera); const list = []; let root = E.scene; while (root.parent) root = root.parent;
      root.traverseVisible(o => { if (!o.isMesh || !o.geometry.attributes.position) return; try { const h = []; o.raycast(rc, h); for (const q of h.slice(0, 1)) list.push([+q.distance.toFixed(2), name(o), q.point.toArray().map(v => +v.toFixed(1)).join(',')]); } catch (e) { list.push([1e9, 'ERR ' + e.message + ' ' + name(o)]); } });
      list.sort((a, b) => a[0] - b[0]); out.hits.push({ at: [x, y], list: list.slice(0, 5) });
    }
    out.group = K.g.matrixWorld.elements.slice(12, 15); out.inScene = (() => { let q = K.g, n = []; while (q) { n.push((q.name || q.type) + ':' + q.visible); q = q.parent; } return n; })();
    out.ground = [0, 1.5, 2.5, 3, 4, 5, 7].map(d => { const t = K.s.face + 0.5; return +E.groundAt(K.s.x + Math.sin(t) * d, K.s.z + Math.cos(t) * d).toFixed(2); });
    return out;
  });
  for (const h of r.hits) { console.log('ray', h.at.join(' ')); for (const l of h.list) console.log('   ', l.join('  ')); } console.log(JSON.stringify({ g: r.group, inScene: r.inScene, ground: r.ground }));
  await p.screenshot({ path: OUT + '/ray_pool.png' }); console.log('errors', errs().length, errs().slice(0, 3)); await close();
})();
