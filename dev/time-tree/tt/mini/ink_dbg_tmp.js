// The ink creatures of the Last Evening, in its own light:   node mini/ink.js [view,view…]
//   view = name or name@seconds; env: TAG, COLS, CW, W, Q. Times within one name rise (the scene goes on).
const { openArena, sheet } = require('./arena');
// name: { put: [[kind, x, z, {opts}]] (relative to Sprig, who stands at (0, 200) looking north), cam: [eye, look] relative to Sprig, do: js at the start, at: where }
const V = {
  lineup: { put: [['inkling', -3.4, -6, { still: 1 }], ['scribe', 0, -6.4, { still: 1 }], ['inkwell', 4.2, -7, { still: 1 }]], cam: [[0.4, 1.9, 2.4], [0.4, 1.2, -6]], t: 0.8 },
  inkling: { put: [['inkling', 0, -3, { still: 1 }]], cam: [[0.9, 1.15, -0.4], [0, 0.72, -3]], t: 0.7 }, inkside: { put: [['inkling', 0, -3, { still: 1 }]], cam: [[3.2, 1.2, -3.4], [0, 0.8, -3]], t: 0.7 },
  dive: { put: [['inkling', 0, -7, { hp: 900 }]], cam: [[3.4, 2.4, 1.6], [0, 0.4, -2.6]], do: 'A.foes[0].cool = 0; A.foes[0].aggro = true; A.foes[0].state = "chase"', t: 0.6 },
  scribe: { put: [['scribe', 0, -4, { still: 1 }]], cam: [[0.8, 1.7, -0.6], [0, 1.65, -4]], t: 0.7 }, scribeside: { put: [['scribe', 0, -4, { still: 1 }]], cam: [[-3.4, 1.6, -3.0], [0, 1.5, -4]], t: 0.7 },
  write: { put: [['scribe', 0, -8, { hp: 900 }]], cam: [[2.6, 2.2, 2.6], [0, 1.0, -5]], do: 'A.foes[0].cool = 0; A.foes[0].aggro = true; A.foes[0].state = "chase"', t: 0.6 },
  kid: { put: [['scribe', 0, -7, { hp: 900 }]], cam: [[1.6, 2.6, 0.6], [0, 0.6, -6]], do: 'const e = A.foes[0]; e.kid = (k, x, z) => A.foes.push(A.spawn(k, x, z)); e.kidT = 0; e.cool = 99; e.aggro = true; e.state = "chase"', t: 0.7 },
  well: { put: [['inkwell', 0, -6, { still: 1 }]], cam: [[1.2, 2.2, -0.4], [0, 1.5, -6]], t: 0.7 }, wellside: { put: [['inkwell', 0, -6, { still: 1 }]], cam: [[5.4, 2.4, -5.4], [0, 1.6, -6]], t: 0.7 },
  pour: { put: [['inkwell', 0, -5, { hp: 9000 }]], cam: [[5.2, 3.6, 2.6], [0, 0.9, -3]], do: 'const e = A.foes[0]; e.last = "stamp"; const f = Math.random; Math.random = () => 0.01; e.cool = 0; e.aggro = true; e.state = "chase"; setTimeout(() => { Math.random = f; }, 0); A.god = true', t: 0.6 },
  lob: { put: [['inkwell', 0, -10, { hp: 9000 }]], cam: [[6, 4.4, 3.6], [0, 1.2, -4]], do: 'const e = A.foes[0]; e.last = "pour"; const f = Math.random; Math.random = () => 0.01; e.cool = 0; e.aggro = true; e.state = "chase"; setTimeout(() => { Math.random = f; }, 0); A.god = true', t: 0.6 },
  stamp: { put: [['inkwell', 0, -7, { hp: 9000 }]], cam: [[7, 5.4, 6], [0, 0.6, -5]], do: 'const e = A.foes[0]; const f = Math.random; Math.random = () => 0.99; e.cool = 0; e.aggro = true; e.state = "chase"; setTimeout(() => { Math.random = f; }, 0); A.god = true', t: 0.6 },
  die: { put: [['inkling', -2, -5, {}], ['scribe', 1, -5, {}]], cam: [[1.4, 2.2, 0.8], [-0.4, 0.8, -5]], do: 'for (const e of A.foes) { e.cool = 99; e.K = Object.assign({}, e.K, { speed: 0 }); } A.kill = () => { for (const e of A.foes) e.hit(9999, null, {}); }; A.kill()', t: 0.1 },
  crack: { put: [['inkwell', 0, -7, {}]], cam: [[2.4, 3, 1.4], [0, 1.2, -7]], do: 'const e = A.foes[0]; e.kid = (k, x, z) => A.foes.push(A.spawn(k, x, z)); e.hit(99999, null, {})', t: 0.1 }
};
(async () => {
  const want = (process.argv[2] || 'lineup,inkling,scribe,well').split(','), W = +(process.env.W || 900), Q = process.env.Q || 'medium';
  const { p, errs, close } = await openArena({ w: W, h: Math.round(W * 0.6), post: true, q: Q, shadows: true, pitch: 0.16 });
  const info = await p.evaluate(async ([Q]) => {
    const J = '/games/time-tree/js/', { Sky, KEYS_END } = await import(J + 'world/sky.js'), E3 = await import(J + 'core/engine.js'), { EndEra } = await import(J + 'world/end_world.js'), T = await import(J + 'world/end_terrain.js'), K = await import(J + 'actors/inkling.js'), INK = await import(J + 'world/ink.js'); A.T = T; A.E3 = E3; A.INK = INK;
    Object.assign(A.KINDS, K.END_ENEMIES); for (const o of [...A.scene.children]) if (o.isLight || (o.isMesh && o.geometry.type === 'PlaneGeometry')) A.scene.remove(o); A.scene.background = null; A.camera.far = 14000; A.camera.near = 0.2; A.camera.updateProjectionMatrix();
    A.inks = []; A.bus.on('ink', e => A.inks.push(e.s)); A.cfg = { ...E3.QUALITY[Q] }; A.settings.quality = Q; const t0 = performance.now(), E = window.E = new EndEra(A); E.scene = A.scene; await E.build(); const ms = performance.now() - t0; A.era = E;
    const sky = A.sky = new Sky(A.scene, A.cfg, KEYS_END); sky.setEra(KEYS_END, E.sky); sky.frozen = true; sky.hold = 18; sky.apply(); E.activate(); A.renderer.shadowMap.enabled = true;
    A.go = (n) => { for (let i = 0; i < n; i++) { A.step(1); E3.U.uPlayer.value.copy(A.player.pos); E.update(1 / 60, A.camera, A.player.pos); } };
    A.foes = []; return { ms: Math.round(ms) };
  }, [Q]); console.log(JSON.stringify(info));
  const cells = []; let cur = null;
  for (const w of want) {
    const [id, at] = w.split('@'), v = V[id]; const r = await p.evaluate(([v, id, at, fresh]) => {
      const P = A.player, c = A.camera, X = 0, Z = 200; if (fresh) { A.god = false; A.reset(); A.combat.clear(); A.foes = []; P.place(X, Z, Math.PI, A.era.groundAt(X, Z)); A.cam.yaw = 0; A.cam.snap(P.pos, 0); for (const [k, x, z, o] of v.put) { const e = A.spawn(k, X + x, Z + z, o); e.pos.y = A.era.groundAt(e.pos.x, e.pos.z); e.yaw = 0; A.foes.push(e); } A.clock = 0; if (v.do) (0, eval)('(() => {' + v.do + '})()'); }
      const t = at ? +at : v.t, n = Math.max(1, Math.round((t - A.clock) * 60)); A.go(n); A.clock = t; const f = (q) => new A.THREE.Vector3(P.home0 ? 0 : X + q[0], q[1], Z + q[2]); c.position.copy(f(v.cam[0])); c.lookAt(f(v.cam[1])); c.updateMatrixWorld(); A.sky.update(0, c, P.pos); c.position.copy(f(v.cam[0])); c.lookAt(f(v.cam[1])); c.updateMatrixWorld(); E.preRender(A.renderer, c); A.render();
      return { st: A.foes.map(e => e.kind + ':' + e.state + (e.alive ? '' : ' gone') + ' ' + e.st.toFixed(2)), hp: P.hp, calls: A.renderer.info.render.calls };
    }, [v, id, at || '', id !== cur]); cur = id; cells.push({ t: w + '  ' + r.st.join(', ') + '  hp ' + r.hp, u: 'data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 90 })).toString('base64') });
  }
  console.log(JSON.stringify(await p.evaluate(() => { const I = A.ink; return I ? { n: I.L.length, count: I.m.count, vis: I.m.visible, par: !!I.m.parent, off: I.off, live: A.combat.sfx.live.length, first: I.L[0] && { x: I.L[0].x, z: I.L[0].z, r: I.L[0].r, g: I.L[0].g, a: I.L[0].a, t: I.L[0].t, life: String(I.L[0].life) }, S: [...I.S.slice(0, 4)], T: [...I.T.slice(0, 3)], M: [...I.m.instanceMatrix.array.slice(0, 16)].map(v => +v.toFixed(2)), prog: A.renderer.info.programs.filter(q => q.name === 'ShaderMaterial').length } : 'no ink'; })));
  await sheet(p, cells, 'ink_' + (process.env.TAG || 'a') + '.png', +(process.env.COLS || 2), +(process.env.CW || 760)); console.log('sounds', await p.evaluate(() => A.inks.join(' '))); console.log('cells', cells.length, 'errors', errs.length, errs.slice(0, 6), await p.evaluate(() => A.errs.slice(0, 4))); await close();
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
