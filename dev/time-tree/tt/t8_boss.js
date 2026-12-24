// The Gloamhorn fight: waking him (the film), each attack and its warning on the ground, the moods,
// a knocked-back orb, stunning him on a stone, beating him (the film, the seed, his words), a knock-out
// starting the fight over, and the save.
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let { p, errs } = await open({ query: '?q=high' });
  const run = async (sec, draw = false) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i += 10) { await ticks(p, Math.min(10, n - i), draw && i + 10 >= n); await sleep(15); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'b_' + name + '.png' }); console.log('shot', name); };
  const B = () => p.evaluate(() => { const b = __app.boss; return { state: b.state, hp: b.hp, phase: b.phase, awake: b.awake, wall: +b.wallK.toFixed(2), app: __app.state, hero: Math.round(__app.player.hp), enemies: __app.combat.enemies.length, pos: [Math.round(b.pos.x), Math.round(b.pos.z)] }; });
  await p.evaluate(() => { localStorage.clear(); __app.setTime(11, false); __app.play(); __app.quests.start('guardian'); });
  await run(0.5);
  const R = await p.evaluate(() => { const r = __app.era.ring; return { x: r.x, z: r.z, gy: r.gy }; });
  // walk up to the ring from the north-east
  await p.evaluate(R => { const P = __app.player; P.place(R.x + 30, R.z + 30, Math.atan2(-1, -1)); __app.cam.snap(P.pos, Math.atan2(1, 1)); }, R);
  await run(1.5);
  console.log('before', JSON.stringify(await B()));
  await snap('dormant');
  await p.evaluate(R => { const P = __app.player; P.place(R.x + 21, R.z + 21, Math.atan2(-1, -1)); }, R);
  await run(0.1);
  console.log('woke', JSON.stringify(await B()));
  for (const t of [0.8, 2.2, 3.6, 5.0]) { await run(t === 0.8 ? 0.7 : 1.4); await snap('intro_' + t); }
  await run(1.6);
  console.log('after intro', JSON.stringify(await B()));
  await snap('fight_start');
  await p.evaluate(() => { __app.god = true; });
  // each attack, forced, with a picture of its warning and of the hit
  const force = async (st, wait, name, wait2, name2) => {
    await p.evaluate(st => { const b = __app.boss; b.clearAttack(); b.state = st; b.st = 0; if (st === 'sweepWind') { b.sweepSide = 1; b.sweepFace = Math.atan2(__app.player.pos.x - b.pos.x, __app.player.pos.z - b.pos.z); } if (st === 'chargeWind') b.chain = 0; }, st);
    await run(wait); await snap(name); if (wait2) { await run(wait2); await snap(name2); }
    await run(1.5);
  };
  // stand 10 m in front of him
  const stand = async (dist, side = 0) => p.evaluate(([R, dist, side]) => { const b = __app.boss, P = __app.player, f = { x: Math.sin(b.yaw), z: Math.cos(b.yaw) }; P.place(b.pos.x + f.x * dist + f.z * side, b.pos.z + f.z * dist - f.x * side, Math.atan2(-f.x, -f.z)); __app.cam.yaw = Math.atan2(f.x, f.z) + 0.5; __app.cam.snap(P.pos); }, [R, dist, side]);
  await stand(14, 4); await force('chargeWind', 0.8, 'charge_warn', 0.5, 'charge_run');
  console.log('after charge', JSON.stringify(await B()));
  await stand(5, 1); await force('sweepWind', 0.5, 'sweep_warn', 0.5, 'sweep_hit');
  await stand(6, 3); await force('stompWind', 0.7, 'stomp_warn', 0.55, 'stomp_wave');
  // to the second mood
  await p.evaluate(() => { const b = __app.boss; b.clearAttack(); b.state = 'stalk'; b.hit(b.hp - b.maxHp * 0.6, null, { stagger: 0 }); });
  await run(0.6); await snap('roar2'); await run(2);
  console.log('mood 2', JSON.stringify(await B()));
  await stand(12, 3); await force('thornWind', 1.05, 'thorns', 0.3, 'thorns2');
  await stand(13, 2); await force('orbWind', 0.9, 'orbs');
  // knock an orb back at him
  const before = await p.evaluate(() => __app.boss.hp);
  await p.evaluate(() => { const C = __app.combat, o = C.orbs.find(o => o.owner === __app.boss); if (o) { o.friendly = true; o.m.material = C.orbFriend; const t = __app.boss.aimAt; o.v.set(t.x - o.p.x, t.y - o.p.y, t.z - o.p.z).setLength(20); } });
  await run(1.2);
  console.log('parried orb: hp', before, '->', await p.evaluate(() => __app.boss.hp));
  // a charge into a standing stone: aim him at the nearest one
  await p.evaluate(() => { const b = __app.boss, r = __app.era.ring; let best = null, bd = 1e9; for (const s of r.stones) { const d = Math.hypot(s.x - b.pos.x, s.z - b.pos.z); if (d < bd) { bd = d; best = s; } } const dx = best.x - b.pos.x, dz = best.z - b.pos.z, l = Math.hypot(dx, dz); b.clearAttack(); b.dir.set(dx / l, 0, dz / l); b.yaw = Math.atan2(dx, dz); b.state = 'charge'; b.st = 0; b.hitDone = true; });
  for (let i = 0; i < 30; i++) { await run(0.1); const s = await p.evaluate(() => __app.boss.state); if (s !== 'charge') break; }
  console.log('into the stone', JSON.stringify(await B()));
  await p.evaluate(() => { const b = __app.boss, P = __app.player, h = b.stag.headWorld(new (P.pos.constructor)()); __app.look(h.x + 6, h.y + 1.5, h.z + 6, h.x, h.y - 1.5, h.z); }); await run(0.1); await snap('stunned');
  await p.evaluate(() => __app.play()); await run(0.2);
  // to the third mood
  await p.evaluate(() => { const b = __app.boss; b.clearAttack(); b.state = 'stalk'; b.hit(b.hp - b.maxHp * 0.3, null, { stagger: 0 }); });
  await run(2.6);
  console.log('mood 3', JSON.stringify(await B()));
  await stand(11, 2); await force('thornWind', 0.95, 'thorns3', 0.3, 'thorns3b');
  // beaten
  await p.evaluate(() => { const b = __app.boss; b.clearAttack(); b.state = 'stalk'; b.hit(b.hp + 10, null, {}); });
  console.log('beaten', JSON.stringify(await B()));
  for (const t of [1.2, 3.0, 5.2, 6.6, 9.8]) { await run(t === 1.2 ? 1.2 : t - [1.2, 3.0, 5.2, 6.6, 9.8][[1.2, 3.0, 5.2, 6.6, 9.8].indexOf(t) - 1]); await snap('purify_' + t); }
  await run(2.5);
  console.log('after film', JSON.stringify(await B()), 'flags', await p.evaluate(() => JSON.stringify(__app.prog.flags)), 'seed', await p.evaluate(() => { const s = __app.restore.seeds.find(s => s.id === 'seed-arena'); return s ? [Math.round(s.pos.x), Math.round(s.pos.z)] : null; }));
  console.log('enemies after film', await p.evaluate(() => __app.combat.enemies.map(e => e.kind + ':' + e.state + ':' + (e.camp ? e.camp.id : '-') + ':' + Math.round(e.hp)).join(' ')));
  await snap('talk');
  for (let i = 0; i < 14; i++) { const st = await p.evaluate(() => __app.state); if (st !== 'talk') break; await p.evaluate(() => { __app.key('Digit1', true); __app.key('KeyE', true); }); await ticks(p, 2); await p.evaluate(() => { __app.key('Digit1', false); __app.key('KeyE', false); }); await run(0.6); }
  console.log('after talk', await p.evaluate(() => __app.state), 'quest', await p.evaluate(() => JSON.stringify(__app.prog.quests.guardian)), 'track', await p.evaluate(() => document.querySelector('.qtrack, #hQuest') ? document.querySelector('.qtrack, #hQuest').textContent : ''));
  await p.evaluate(() => { const b = __app.boss; __app.look(b.pos.x + 9, b.pos.y + 4, b.pos.z + 7, b.pos.x, b.pos.y + 3.5, b.pos.z); }); await run(0.1); await snap('glimmerhorn');
  await p.evaluate(() => __app.play()); await run(0.2);
  // save + reload: he stays free
  await p.evaluate(() => __app.save());
  let e1 = errs(); await p.reload();
  await p.waitForFunction(() => window.__app && window.__app.ready, null, { timeout: 240000 });
  await p.evaluate(() => __app.play()); await run(1);
  console.log('after reload', JSON.stringify(await B()), 'pure', await p.evaluate(() => __app.boss.stag.pure));
  // a fresh game: knocked out in the fight starts it over
  await p.evaluate(() => { localStorage.clear(); __app.prog.flags = {}; __app.boss.sync(); __app.god = false; });
  await p.evaluate(R => { const P = __app.player; P.place(R.x + 18, R.z + 18, 0); }, R); await run(0.3);
  await p.evaluate(() => { const b = __app.boss; if (__app.director) __app.director.finish(true); });
  await run(0.5);
  console.log('second fight start', JSON.stringify(await B()));
  await p.evaluate(() => { const P = __app.player; P.iframes = 0; P.hp = 5; P.hurt(50, P.pos.clone(), 5); });
  await run(3.2);
  console.log('after KO', JSON.stringify(await B()));
  const e = e1.concat(errs()); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 12).join('\n') : 'no errors');
  await close();
})().catch(e => { console.error(e); process.exit(1); });
