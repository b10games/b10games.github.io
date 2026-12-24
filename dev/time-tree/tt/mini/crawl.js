// Burdock tried out on a small made-up land (a cliff, a pool, a Skyspire, a stone wall), with real keys:
// node mini/crawl.js <scene[,scene]> (env EVERY=seconds between pictures, COLS, CW, TAG, SIDE=1 a camera of its own)
const { openArena, sheet } = require('./arena');
const SCENES = {
  walk: { at: [0, 0, 0], yaw: 0, run: [['KeyW', 0, 6]], t: 6 },
  cliff: { at: [0, 10, 0], yaw: 0, run: [['KeyW', 0, 14]], t: 14 },
  down: { at: [0, 52, Math.PI], yaw: Math.PI, run: [['KeyW', 0, 12]], t: 12 },
  tree: { at: [-34, 0, -Math.PI / 2], yaw: -Math.PI / 2, run: [['KeyW', 0, 20]], t: 20 },
  round: { at: [-34, 0, -Math.PI / 2], yaw: -Math.PI / 2, run: [['KeyW', 0, 6], ['KeyD', 6, 14], ['KeyS', 14, 22]], t: 22 },
  up: { at: [-46, 0, -Math.PI / 2], yaw: -Math.PI / 2, run: [['KeyW', 0, 21]], t: 21 },
  foot: { at: [-40, 0, -Math.PI / 2], yaw: -Math.PI / 2, run: [['KeyW', 0, 3.2], ['KeyS', 3.6, 7.5]], t: 7.5 },
  drop: { at: [-34, 0, -Math.PI / 2], yaw: -Math.PI / 2, run: [['KeyW', 0, 8], ['Space', 8, 8.1], ['KeyS', 8.2, 16]], t: 16 },
  hop: { at: [0, 0, 0], yaw: 0, run: [['KeyW', 0, 6], ['Space', 0.5, 3.2]], t: 6 },
  pool: { at: [28, 0, Math.PI / 2], yaw: Math.PI / 2, run: [['KeyW', 0, 12]], t: 12 },
  wall: { at: [0, -14, Math.PI], yaw: Math.PI, run: [['KeyW', 0, 12]], t: 12 },
  toss: { at: [0, 0, 0], yaw: 0, run: [['LMB', 0.6, 0.7]], t: 1.6, foe: 1 },
  call: { at: [0, 0, 0], yaw: 0, run: [], t: 3.2, call: 1 }
};
(async () => {
  const want = (process.argv[2] || 'walk').split(',').filter(x => SCENES[x]), every = +(process.env.EVERY || 1);
  const { p, errs, close } = await openArena({ w: 900, h: 560, q: 'medium', shadows: true, pitch: 0.12 });
  await p.evaluate(async () => {
    const T3 = A.THREE, { BeetleRiding } = await import('/games/time-tree/js/actors/beetle.js'), { buildSkyspire } = await import('/games/time-tree/js/world/landmarks.js'), { buildTreetop } = await import('/games/time-tree/js/world/treetops.js'), E = A.era, s = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    const H = (x, z) => s(22, 28, z + Math.sin(x * 0.2) * 1.5) * 20 + Math.sin(x * 0.13) * Math.cos(z * 0.11) * 0.8 - s(26, 12, Math.hypot(x - 60, z)) * 9; E.groundAt = H; E.T = { height: H, HALF: 400 }; E.waterAt = (x, z) => Math.hypot(x - 60, z) < 30 ? -1.2 : -1e9;
    const N = 220, g = new T3.PlaneGeometry(220, 220, N, N); g.rotateX(-Math.PI / 2); const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, H(q.getX(i), q.getZ(i))); g.computeVertexNormals(); const old = A.scene.children.find(o => o.isMesh && o.geometry.type === 'PlaneGeometry' && o.geometry !== g), m = new T3.Mesh(g, old.material); m.receiveShadow = true; A.scene.remove(old); old.material.map.repeat.set(55, 55); A.scene.add(m);
    const wt = new T3.Mesh(new T3.CircleGeometry(30, 40), new T3.MeshBasicMaterial({ color: '#3fb0d8', transparent: true, opacity: 0.45, side: 2 })); wt.rotation.x = -Math.PI / 2; wt.position.set(60, -1.2, 0); A.scene.add(wt);
    const sp = buildSkyspire(A.scene, E.cols, -60, 0, H(-60, 0) - 1, 60, 77, 34); if (sp.walls) sp.walls(E.cols, H); const tt = buildTreetop(A.scene, sp.stem, 0); tt.walls(E.cols, H); A.top = tt; A.stem = sp.stem; const bx = new T3.Mesh(new T3.BoxGeometry(14, 6, 3), new T3.MeshStandardMaterial({ color: '#8d8a86' })); bx.position.set(0, 3, -26); A.scene.add(bx); E.cols.box(0, -26, 7, 1.5, 0, 0, 6);
    const { U } = await import('/games/time-tree/js/core/engine.js'); U.uSee.value = 1; A.U = U; A.prog.flags.burdock = 1; A.state = 'play'; A.R = new BeetleRiding(A, E); A.each = () => { A.R.update(1 / 60); U.uPlayer.value.copy(A.player.pos); };
  });
  for (const id of want) { const S = SCENES[id], cells = [];
    await p.evaluate(([S]) => { const P = A.player, b = A.R.b; if (A.R.on) A.R.dismount(true); A.reset(); A.log.length = 0; for (const c of [...A.input.down]) A.key(c, false); A.cam.yaw = S.yaw + Math.PI; P.place(S.at[0] - 3, S.at[1], S.yaw); if (S.call) { b.root.visible = false; A.R.call(); } else { b.root.visible = true; b.place(S.at[0], S.at[1], S.at[2]); A.R.mountUp(); A.step(40); } A.cam.snap(P.pos, S.yaw + Math.PI); if (S.foe) { for (const [x, z] of [[0.5, 4.6], [-1.8, 5.2], [2, 5]]) A.spawn('gloomling', x, z, { still: 1, hp: 900 }); } }, [S]);
    let t = 0, info = []; for (let k = 0; k <= S.t / every + 1e-6; k++) {
      const r = await p.evaluate(([S, t, n, draw, side]) => { const b = A.R.b; for (let i = 0; i < n; i++) { const now = t + i / 60; for (const [c, a, z] of S.run) { if (c === 'LMB') { if (now >= a && now < a + 1 / 60) A.click(0); } else { const on = now >= a && now < z; if (on !== A.input.down.has(c)) A.key(c, on); } } A.step(1); }
        let u; if (side) { const c = A.cam3 || (A.cam3 = new A.THREE.PerspectiveCamera(45, 900 / 560, 0.1, 500)), q = b.pos, n = b.mode === 'wall' ? b.n : { x: Math.cos(b.yaw), z: -Math.sin(b.yaw) }; const w = b.mode === 'wall' ? [n.x * 9 + n.z * 9, 3, n.z * 9 - n.x * 9] : [n.x * 13, 4, n.z * 13]; c.position.set(q.x + w[0], q.y + w[1], q.z + w[2]); c.lookAt(q.x, q.y + 1.4, q.z); c.updateMatrixWorld(); const was = A.camera; A.camera = c; A.render(); u = A.renderer.domElement.toDataURL('image/jpeg', 0.88); A.camera = was; } else { A.render(); u = A.renderer.domElement.toDataURL('image/jpeg', 0.88); }
        return { u, m: b.mode, y: b.pos.y, x: b.pos.x, z: b.pos.z, v: b.speed, up: b.up.y, phi: b.phi, d: b.deep, on: A.R.on }; }, [S, t, Math.round(every * 60) * (k ? 1 : 0), true, !!process.env.SIDE]); t += k ? every : 0;
      cells.push({ t: `${id} ${t.toFixed(1)}s ${r.m} y ${r.y.toFixed(1)} v ${r.v.toFixed(1)} up ${r.up.toFixed(2)} (${r.x.toFixed(0)}, ${r.z.toFixed(0)})`, u: r.u }); }
    await sheet(p, cells, 'cr_' + id + (process.env.TAG || '') + '.png', +(process.env.COLS || 4), +(process.env.CW || 330));
    console.log(id, 'log', (await p.evaluate(() => A.log.filter(x => !/beetleStep/.test(x)).join(' '))).slice(0, 300)); }
  // FREE="x,y,z,lx,ly,lz;…" (from the middle of the cup at the top of the tree): pictures of the empty world
  if (process.env.FREE) { const cells = []; await p.evaluate(() => { if (A.R.on) A.R.dismount(true); A.R.b.root.visible = false; });
    for (const f of process.env.FREE.split(';')) { const v = f.split(',').map(Number); cells.push({ t: f, u: await p.evaluate(v => { const o = A.top, c = A.cam3 || (A.cam3 = new A.THREE.PerspectiveCamera(52, 900 / 560, 0.1, 900)); c.position.set(o.x + v[0], o.y + v[1], o.z + v[2]); c.lookAt(o.x + v[3], o.y + v[4], o.z + v[5]); c.updateMatrixWorld(); const was = A.camera; A.camera = c; A.render(); const u = A.renderer.domElement.toDataURL('image/jpeg', 0.9); A.camera = was; return u; }, v) }); }
    await sheet(p, cells, 'cr_free' + (process.env.TAG || '') + '.png', +(process.env.COLS || 3), +(process.env.CW || 480)); console.log('top', await p.evaluate(() => JSON.stringify([A.top.x, A.top.y, A.top.z, A.stem]))); }
  console.log('errors', errs.length, errs.slice(0, 3)); await close();
})();
