// The things to pick up and the wisp with the lure, on the light page (no world)
const { openArena, sheet } = require('./arena.js');
(async () => {
  const cells = [];
  for (const night of [false, true]) {
    const { p, errs, close } = await openArena({ w: 760, h: 480, post: true, q: 'medium', night });
    const r = await p.evaluate(async (night) => {
      const A = window.A, { Gather, Carriers } = await import('/games/time-tree/js/game/gather.js'), { U } = await import('/games/time-tree/js/core/engine.js');
      U.uNight.value = night ? 1 : 0;
      const E = A.era; E.shrines = { glade: { x: 7, z: -4 } }; E.tree = null; E.glowcaps = [{ id: 'gc0', kind: 'glowcap', x: -1.4, z: -2.2, y: 0, ry: 0.4, s: 1 }, { id: 'gc1', kind: 'glowcap', x: -4.4, z: -5.2, y: 0, ry: 2.4, s: 1.2 }];
      A.eras = { forest: E }; A.chests = { spot: (e, c) => ({ x: 1.5, y: 0, z: -2.4, face: 0 }) }; A.prog.healed = { glade: 1 }; A.prog.playTime = 50; A.quests = { on: () => true }; A.spawner = { camps: [{ id: 'lake', cleared: true }] }; A.boss = null;
      A.gather = new Gather(A); A.gather.build('forest'); const out = {}, P = A.player;
      A.go = (n) => { for (let i = 0; i < n; i++) { A.step(1); A.gather.update(1 / 60); if (A.carriers) A.carriers.update(1 / 60); A.prog.playTime += 1 / 60; } };
      A.pic = (d, h, x = 0, z = -2.3, ang = 0, ly = 0.35) => { const c = A.side2 || (A.side2 = new A.THREE.PerspectiveCamera(38, 760 / 480, 0.1, 500)); c.position.set(x + Math.sin(ang) * d, h, z + Math.cos(ang) * d); c.lookAt(x, ly, z); c.updateMatrixWorld(); const k = A.camera; A.camera = c; A.render(); A.camera = k; return A.renderer.domElement.toDataURL('image/jpeg', 0.92); };
      P.place(0, -1.2, Math.PI); A.go(80); return out;
    }, night);
    cells.push({ t: (night ? 'night' : 'day') + ' both', u: await p.evaluate(() => A.pic(5.2, 2.2)) });
    cells.push({ t: 'glowcaps close', u: await p.evaluate(() => A.pic(2.6, 1.1, -1.4, -2.2, 0.5)) });
    cells.push({ t: 'golden branch close', u: await p.evaluate(() => A.pic(3.0, 1.4, 1.5, -2.4, -0.3)) });
    // pick them
    const t = await p.evaluate(() => { const P = A.player, out = {}; P.place(-1.2, -1.0, Math.PI); A.go(20); const K = A.gather.near(P); out.near = K && K.id; out.prompt = K && A.gather.promptFor(K); A.gather.use(K); A.go(12); return out; });
    cells.push({ t: 'picking', u: await p.evaluate(() => A.pic(3.8, 1.5, -1.3, -1.7, 1.1)) }); await p.evaluate(() => A.go(18)); cells.push({ t: 'flying to Sprig', u: await p.evaluate(() => A.pic(3.8, 1.5, -1.3, -1.7, 1.1)) });
    const t2 = await p.evaluate(() => { A.go(60); const P = A.player, out = { log: A.log.filter(x => /gather|loot|toast/.test(x)), gone: !A.gather.there(A.gather.list()[0]), near: (A.gather.near(P) || {}).id || null, mode: P.forceMode || null }; A.prog.playTime += 1300; A.go(30); return out; });
    cells.push({ t: 'growing back', u: await p.evaluate(() => A.pic(3.8, 1.5, -1.3, -1.7, 1.1)) });
    const t3 = await p.evaluate(async () => { const { Carriers } = await import('/games/time-tree/js/game/gather.js'); const out = {}; A.go(120); out.back = A.gather.there(A.gather.list()[0]) && A.gather.list()[0].grow; A.prog.items.lure = 0; A.hud.toast = t => A.log.push('toast ' + t);
      const { CARRY } = await import('/games/time-tree/js/game/gather.js'); CARRY.lure.x = 0; CARRY.lure.z = -7; A.carriers = new Carriers(A); A.player.place(0, 1, Math.PI); A.player.iframes = 1e9; A.go(60); const e = A.combat.enemies[0]; out.carry = e && e.carry; out.where = A.carriers.where('lure').map(x => +x.toFixed(1)); return out; });
    cells.push({ t: 'the wisp with the lure', u: await p.evaluate(() => { const e = A.combat.enemies[0]; A.go(30); return A.pic(3.4, e.pos.y + 0.3, e.pos.x, e.pos.z, 0.9, e.pos.y - 0.2); }) });
    const t4 = await p.evaluate(() => { const e = A.combat.enemies[0]; const at = e.pos.clone(); e.hit(999, null, {}); A.go(40); return { alive: e.alive, state: e.state, carry: e.carry, log: A.log.filter(x => /loot|toast/.test(x)).slice(-3), where: A.carriers.where('lure') }; });
    console.log(night ? 'NIGHT' : 'DAY', JSON.stringify({ t, t2, t3, t4 }), 'errors', errs.length, errs.slice(0, 3));
    if (night) await sheet(p, cells, 'gather.png', 4, 380);
    if (night) await close(); else await p.close();
  }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
