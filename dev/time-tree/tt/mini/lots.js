// The dressed lots round the city's sleeping weapons: node mini/lots.js [id,id]  (environment NIGHT=0|1|2 (both), VIEWS=high,eye,ring, OUT, CW, COLS)
const { openArena, sheet } = require('./arena');
const WHO = { neonfangs: 'sign', frostline: 'cryo', bassline: 'stage', hush: null };
(async () => {
  const ids = (process.argv[2] || Object.keys(WHO).join(',')).split(','), W = +(process.env.VW || 900), H = Math.round(W * 0.58), views = (process.env.VIEWS || 'high,eye').split(','), nights = (process.env.NIGHT || '0,1').split(',').map(Number);
  const cells = [];
  for (const night of nights) {
    const { p, errs, close } = await openArena({ w: W, h: H, q: 'medium', post: process.env.POST !== '0', shadows: true, night: !!night });
    for (const id of ids) {
      const r = await p.evaluate(async ([id, kind, views, W, H, night]) => {
        const L = await import('/games/time-tree/js/world/rest_lots.js'), M = await import('/games/time-tree/js/world/rest_props.js'), { Colliders } = await import('/games/time-tree/js/world/colliders.js'), T = A.THREE;
        const { U } = await import('/games/time-tree/js/core/engine.js'); U.uNight.value = night; A.reset(); const root = new T.Group(); A.scene.add(root); const cols = new Colliders(), t0 = performance.now(), B = L.buildRestLots(null, root, cols, { [id]: { x: 0, y: 0, z: 0, face: 0 } }), ms = performance.now() - t0; const S = kind ? M.buildRest(kind) : null; if (S) root.add(S.group);
        A.player.place(0.9, 9, Math.PI); const ctx = { fx: A.fx, sfx: A.combat.sfx, at: new T.Vector3(), near: 1, trial: false, world: (x, y, z) => new T.Vector3(x, y, z) }, out = [], cam = new T.PerspectiveCamera(58, W / H, 0.1, 500);
        for (let i = 0; i < 40; i++) { B.update(3 + i / 60, 1 / 60, cam); if (S) S.tick(1 / 60, 3 + i / 60, ctx); A.step(1); }
        // (the test page's flat ground shows through in the distance: that is only this page)
        const V = { high: [[26, 24, 46], [0, 0, 0]], eye: [[3, 3.2, 17.5], [0, 2.4, -14]], ring: [[-12, 5, 12], [6, 1.5, -10]], left: [[6, 3.4, 8], [-24, 2, -8]], right: [[-6, 3.4, 8], [24, 2, -6]], gate: [[1.5, 3.2, 38], [0, 3, 10]], back: [[4, 4, -6], [-3, 2, -27]], floor: [[0.01, 58, 0], [0, 0, 0]] };
        for (const v of views) { cam.position.set(...V[v][0]); cam.lookAt(...V[v][1]); cam.updateMatrixWorld(); const keep = A.camera; A.camera = cam; B.update(4.02, 1 / 60, cam); A.fx.update(0, cam); A.render(); A.camera = keep; out.push(A.renderer.domElement.toDataURL('image/jpeg', 0.9)); }
        const info = { calls: A.renderer.info.render.calls, tris: 0, cols: cols.all ? cols.all.length : 0 }; root.traverse(o => { if (o.isMesh) { const g = o.geometry; info.tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } });
        A.scene.remove(root); return { out, ms, info };
      }, [id, WHO[id], views, W, H, night]);
      r.out.forEach((u, i) => cells.push({ t: id + ' ' + views[i] + (night ? ' night' : ' day'), u })); console.log(id, night ? 'night' : 'day', 'built in', r.ms.toFixed(0), 'ms', JSON.stringify(r.info));
    }
    if (night === nights[nights.length - 1]) { await sheet(p, cells, (process.env.OUT || 'lots') + '.png', +(process.env.COLS || 2), +(process.env.CW || 900)); }
    console.log('errors', errs.length, errs.slice(0, 4)); await close();
  }
})();
