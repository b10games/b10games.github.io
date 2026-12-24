// what do the ink creatures' blows really do?   node mini/inkhurt.js   (Sprig stands still for 40 s in front of each)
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
  const W = 480, Q = process.env.Q || 'medium';
  const { p, errs, close } = await openArena({ w: W, h: Math.round(W * 0.6), post: false, q: Q, shadows: false, pitch: 0.16 });
  const info = await p.evaluate(async ([Q]) => {
    const J = '/games/time-tree/js/', { Sky, KEYS_END } = await import(J + 'world/sky.js'), E3 = await import(J + 'core/engine.js'), { EndEra } = await import(J + 'world/end_world.js'), T = await import(J + 'world/end_terrain.js'), K = await import(J + 'actors/inkling.js'), INK = await import(J + 'world/ink.js'); A.T = T; A.E3 = E3; A.INK = INK;
    Object.assign(A.KINDS, K.END_ENEMIES); for (const o of [...A.scene.children]) if (o.isLight || (o.isMesh && o.geometry.type === 'PlaneGeometry')) A.scene.remove(o); A.scene.background = null; A.camera.far = 14000; A.camera.near = 0.2; A.camera.updateProjectionMatrix();
    A.inks = []; A.bus.on('ink', e => A.inks.push(e.s)); A.cfg = { ...E3.QUALITY[Q] }; A.settings.quality = Q; const t0 = performance.now(), E = window.E = new EndEra(A); E.scene = A.scene; await E.build(); const ms = performance.now() - t0; A.era = E;
    const sky = A.sky = new Sky(A.scene, A.cfg, KEYS_END); sky.setEra(KEYS_END, E.sky); sky.frozen = true; sky.hold = 18; sky.apply(); E.activate(); A.renderer.shadowMap.enabled = true;
    A.go = (n) => { for (let i = 0; i < n; i++) { A.step(1); E3.U.uPlayer.value.copy(A.player.pos); E.update(1 / 60, A.camera, A.player.pos); } };
    A.foes = []; return { ms: Math.round(ms) };
  }, [Q]); console.log(JSON.stringify(info));

  for (const kind of ['inkling', 'scribe', 'inkwell']) {
    const r = await p.evaluate(([kind]) => {
      const P = A.player; A.god = false; A.reset(); A.combat.clear(); P.place(0, 200, Math.PI, A.era.groundAt(0, 200)); const e = A.spawn(kind, 0, 192, { hp: 1e6 }); e.pos.y = A.era.groundAt(e.pos.x, e.pos.z); e.aggro = true; e.state = 'chase'; e.cool = 0;
      const S = {}, n = {}; let last = null; if (!P.__h) P.__h = P.hurt; P.hurt = (d, ...a) => { P.hp = P.maxHp; P.inv = 0; const h0 = P.hp, r = P.__h.call(P, d, ...a); if (P.hp < h0) { const k = e.mv || kind, q = S[k] || (S[k] = [0, 0]); q[0]++; q[1] += Math.round(h0 - P.hp); } P.hp = P.maxHp; return r; };
      for (let i = 0; i < 60 * 40; i++) { A.go(1); if (e.state === 'windup' && last !== 'windup') n[e.mv || kind] = (n[e.mv || kind] || 0) + 1; last = e.state; if (Math.hypot(P.pos.x, P.pos.z - 200) > 6 && P.ground) P.place(0, 200, P.yaw, A.era.groundAt(0, 200)); if (P.mode === 'ko') { P.hp = P.maxHp; P.place(0, 200, 0, A.era.groundAt(0, 200)); } }
      e.dead = true; e.alive = false; P.hurt = P.__h; return { attacks: n, hits: S };
    }, [kind]); console.log(kind.padEnd(8), JSON.stringify(r));
  }
  console.log('errors', errs.length, errs.slice(0, 4), await p.evaluate(() => A.errs.slice(0, 4))); await close();
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
