// The crown of Stormcrown on its own patch of ground, with the bird: VIEWS=gate,high,nest,seat,wall,pure CW, COLS, NIGHT=1
const { openArena, sheet } = require('./arena');
(async () => {
  const { p, errs, close } = await openArena({ w: 1100, h: 640, post: !process.env.NOPOST, q: process.env.Q || 'medium', shadows: true, night: !!process.env.NIGHT });
  const info = await p.evaluate(async () => {
    const T3 = A.THREE, T = await import('/games/time-tree/js/world/sky_terrain.js'), { buildStormnest, CROWN } = await import('/games/time-tree/js/world/stormnest.js'), { RocModel } = await import('/games/time-tree/js/actors/roc_model.js'), { U } = await import('/games/time-tree/js/core/engine.js'), { Colliders } = await import('/games/time-tree/js/world/colliders.js');
    window.U = U; U.uFog && (U.uFog.value.set ? U.uFog.value.set(0.00016, 0.0034, -40, 0.7) : 0);
    A.scene.traverse(o => { if (o.isMesh && o.geometry.type === 'PlaneGeometry') o.visible = false; });
    const n = 150, S = 240, g = new T3.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const h = T.height(P.getX(i) + CROWN.x, P.getZ(i) + CROWN.z); P.setY(i, h < -50 ? -60 : h); } g.computeVertexNormals();
    const gm = new T3.Mesh(g, new T3.MeshLambertMaterial({ color: '#6a5f86' })); gm.position.set(CROWN.x, 0, CROWN.z); gm.receiveShadow = true; A.scene.add(gm);
    const t0 = performance.now(), cols = new Colliders(), N = A.N = buildStormnest(A.scene, cols, { fx: 1 }); const ms = performance.now() - t0;
    A.roc = new RocModel(); A.scene.add(A.roc.root); A.T = T; A.CROWN = CROWN; A.scene.children.forEach(o => { if (o.isDirectionalLight) { o.position.set(CROWN.x + 40, 330, CROWN.z + 60); o.target.position.set(CROWN.x, 250, CROWN.z); const c = o.shadow.camera; c.left = c.bottom = -60; c.right = c.top = 60; c.far = 300; c.updateProjectionMatrix(); o.shadow.mapSize.set(2048, 2048); } });
    let tris = 0; N.group.traverse(o => { if (o.geometry && o.geometry.attributes.position) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.count || 1); }); const hs = []; for (let r = 0; r <= 60; r += 6) { let lo = 1e9, hi = -1e9; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, h = T.height(CROWN.x + Math.sin(a) * r, CROWN.z + Math.cos(a) * r); lo = Math.min(lo, h); hi = Math.max(hi, h); } hs.push(r + ': ' + (lo - N.gy).toFixed(1) + '..' + (hi - N.gy).toFixed(1)); }
    return { ms: Math.round(ms), tris: Math.round(tris), gy: N.gy, seat: N.seat, cols: cols.all.length, hs };
  });
  console.log(JSON.stringify(info));
  const cells = [], V = (process.env.VIEWS || 'gate,high,nest,seat,wall,pure').split(',');
  for (const v of V) { const u = await p.evaluate(([v, night]) => {
      const T3 = A.THREE, N = A.N, C = A.CROWN, R = A.roc, s = N.seat, f = s.face, F = [Math.sin(f), Math.cos(f)], S = [F[1], -F[0]]; if (night) U.uNight.value = 1;
      const at = (d, o, y) => [C.nest.x + F[0] * d + S[0] * o, N.gy + y, C.nest.z + F[1] * d + S[1] * o]; let from, look;
      const pure = v === 'pure' || v === 'purenest'; N.setPure(pure ? 1 : 0); N.setWall(v === 'wall' || v === 'walleye', true); N.rainWant = N.rainK = v === 'wall' || v === 'walleye' || v === 'rain' ? 1 : 0; R.setPure(pure ? 1 : 0); R.a.thorn = pure ? 0 : 1;
      R.root.position.set(s.x, s.y, s.z); R.root.rotation.y = f; Object.assign(R.a, { lie: pure ? 0 : 0.8, pitch: pure ? -0.3 : -0.05, neckP: pure ? 0 : 0.3 });
      if (v === 'wall' || v === 'walleye') { R.root.position.set(C.x, N.gy, C.z); Object.assign(R.a, { lie: 0, spreadL: 1, spreadR: 1, liftL: 0.4, liftR: 0.4, pitch: -0.45, mane: 1, crest: 1, jaw: 0.8, zap: 0.8 }); } else Object.assign(R.a, { spreadL: 0, spreadR: 0, mane: 0.35, crest: 0.2, jaw: 0, zap: 0 });
      if (v === 'gate' || v === 'rain') { from = at(98, 6, 7); look = at(0, 0, 4); } else if (v === 'high') { from = at(105, 40, 55); look = at(38, 0, 0); } else if (v === 'nest' || v === 'purenest') { from = at(17, 9, 4.6); look = at(0, 0, 3.2); } else if (v === 'seat') { from = at(-3, 14, 9); look = at(0, 0, 3); } else if (v === 'wall') { from = at(100, 14, 16); look = at(40, 0, 5); } else if (v === 'walleye') { from = at(68, 3, 2.4); look = at(45, 0, 4); } else { from = at(75, 20, 10); look = at(10, 0, 3); }
      for (let i = 0; i < 40; i++) { U.uTime.value += 1 / 30; A.t += 1 / 30; N.update(A.t, 1 / 30, { position: { x: from[0], z: from[2] } }); } R.t = 2; R.update(0.016);
      const c = A.cam3 || (A.cam3 = new T3.PerspectiveCamera(50, 1100 / 640, 0.2, 900)), was = A.camera; c.position.set(...from); c.lookAt(...look); c.updateMatrixWorld(); A.camera = c; A.render(); A.camera = was; return A.renderer.domElement.toDataURL('image/jpeg', 0.9); }, [v, !!process.env.NIGHT]);
    cells.push({ t: v, u }); }
  await sheet(p, cells, 'crown' + (process.env.TAG || '') + '.png', +(process.env.COLS || 2), +(process.env.CW || 820)); console.log('cells', cells.length, 'errors', errs.length, errs.slice(0, 3)); await close();
})();
