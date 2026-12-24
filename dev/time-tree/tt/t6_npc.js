// The villagers and talking: the village by day with everyone at work, then the first quest from start
// to end (Rowan, Bramble, Juni), Marigold's shop, Hazel's job, the notice board.
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=' + (process.argv[2] || 'high') });
  console.log('loaded in', loadMs, 'ms');
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(50); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'n_' + name + '.png' }); console.log('shot', name); };
  const key = async (c) => { await p.evaluate(c => __app.key(c, true), c); await ticks(p, 1); await p.evaluate(c => __app.key(c, false), c); await ticks(p, 1); };
  const st = () => p.evaluate(() => { const a = __app; return { state: a.state, q: JSON.stringify(a.prog.quests), flags: JSON.stringify(a.prog.flags), amber: a.prog.amber, dew: a.prog.items.dew, line: a.dialogue.on ? a.dialogue.id : null, track: document.getElementById('hTrackS').textContent }; });
  // where everyone is
  const where = () => p.evaluate(() => __app.town.people.map(v => v.id + ':' + (v.inside ? 'in' : v.act) + '@' + v.pos.x.toFixed(0) + ',' + v.pos.z.toFixed(0)).join(' '));
  await p.evaluate(() => { localStorage.clear(); __app.setTime(10.5, false); __app.spawner.camps = []; __app.play(); });
  await settle(4); await sleep(2400); await settle(4);
  console.log('after start', JSON.stringify(await st()));
  console.log('people', await where());
  await snap('start');
  // walk the villagers' day a little and look at the square
  await p.evaluate(() => { const P = __app.player; P.place(150, 905, Math.PI); __app.cam.snap(P.pos, P.yaw + Math.PI); });
  await settle(8); await snap('square');
  // talk to someone: stand in front of them, face them, press E
  const goTalk = async (id) => {
    await p.evaluate(id => { const v = __app.town.find(id), P = __app.player; const a = v.yaw; const x = v.pos.x + Math.sin(a) * 1.8, z = v.pos.z + Math.cos(a) * 1.8; P.place(x, z, Math.atan2(v.pos.x - x, v.pos.z - z)); __app.cam.snap(P.pos, P.yaw + Math.PI); }, id);
    await settle(2);
    const pr = await p.evaluate(() => document.getElementById('hPrompt').className + ' | ' + document.getElementById('hPrompt').textContent);
    await key('KeyE'); await ticks(p, 30);
    return pr;
  };
  // read through a conversation: E finishes the typing, E again goes on; pick answers with 1
  const through = async (picks = [], shotAt = -1, name = '') => {
    let k = 0, log = [];
    for (let i = 0; i < 40; i++) {
      const s = await p.evaluate(() => { const d = __app.dialogue; return { on: d.on, id: d.id, typing: d.typing, n: d.choices ? d.choices.length : 0 }; });
      if (!s.on) break;
      log.push(s.id);
      if (s.typing) { await key('KeyE'); await ticks(p, 3); }
      if (i === shotAt) { await ticks(p, 20); await snap(name); }
      const s2 = await p.evaluate(() => { const d = __app.dialogue; return { n: d.choices ? d.choices.length : 0 }; });
      if (s2.n) { const c = k < picks.length ? picks[k] : s2.n; k++; await key('Digit' + c); } else await key('KeyE');
      await ticks(p, 4);
    }
    return log.join(' > ');
  };
  console.log('prompt rowan:', await goTalk('rowan'));
  await ticks(p, 60); await snap('talk_rowan');
  console.log('rowan:', await through([2, 2], 3, 'talk_choice'));
  console.log('after rowan', JSON.stringify(await st()));
  console.log('prompt bramble:', await goTalk('bramble'));
  console.log('bramble:', await through([1]));
  console.log('after bramble', JSON.stringify(await st()));
  // Juni walks to the west gate now
  for (let i = 0; i < 20; i++) { await ticks(p, 60); }
  console.log('juni at', await p.evaluate(() => { const v = __app.town.find('juni'); return v.act + ' ' + v.pos.x.toFixed(1) + ',' + v.pos.z.toFixed(1) + ' goal ' + (v.goal && v.goal.x.toFixed(1) + ',' + v.goal.z.toFixed(1)); }));
  await p.evaluate(() => { const v = __app.town.find('juni'); if (v.path) { v.place(v.goal.x, v.goal.z, v.goal.ry); v.arrive(); } });
  console.log('prompt juni:', await goTalk('juni'));
  console.log('juni:', await through([1]));
  await sleep(2800); await ticks(p, 30);
  console.log('after juni', JSON.stringify(await st()));
  // the shop
  await p.evaluate(() => { __app.prog.amber = 50; __app.prog.items.gloomdust = 3; });
  await p.evaluate(() => { const S = __app.era.village.spots.shopFront, v = __app.town.find('marigold'), P = __app.player; P.place(S.x, S.z, Math.atan2(v.pos.x - S.x, v.pos.z - S.z)); __app.cam.snap(P.pos, P.yaw + Math.PI); });
  await settle(2); console.log('marigold dist', await p.evaluate(() => { const v = __app.town.find('marigold'), P = __app.player.pos; return Math.hypot(v.pos.x - P.x, v.pos.z - P.z).toFixed(2) + ' act ' + v.act; }));
  console.log('prompt marigold:', await p.evaluate(() => document.getElementById('hPrompt').className + ' | ' + document.getElementById('hPrompt').textContent));
  await key('KeyE'); await ticks(p, 30);
  await ticks(p, 40); await key('KeyE'); await ticks(p, 4); await key('KeyE'); await ticks(p, 20);
  await snap('shop');
  console.log('shop:', await through([1, 3, 4]));
  console.log('after shop', JSON.stringify(await st()));
  console.log('prompt hazel:', await goTalk('hazel'));
  console.log('hazel:', await through([1]));
  console.log('after hazel', JSON.stringify(await st()));
  // the notice board
  await p.evaluate(() => { const b = __app.era.village.spots.board, P = __app.player; P.place(b.door.x, b.door.z, b.ry + Math.PI); __app.cam.snap(P.pos, P.yaw + Math.PI); });
  await settle(2); console.log('board prompt', await p.evaluate(() => document.getElementById('hPrompt').textContent));
  await key('KeyE'); await ticks(p, 30); console.log('board:', await through([]));
  // the marker
  await p.evaluate(() => { const P = __app.player; P.place(150, 905, Math.PI); __app.cam.snap(P.pos, P.yaw + Math.PI); });
  await settle(3); await snap('marker');
  console.log('marker', await p.evaluate(() => document.getElementById('hMark').className + ' ' + document.getElementById('hMark').textContent + ' target ' + JSON.stringify(__app.quests.target())));
  // a close look at Rowan's hat and Marigold behind her counter
  await p.evaluate(() => { const v = __app.town.find('rowan'), a = v.yaw + 0.5; __app.look(v.pos.x + Math.sin(a) * 1.9, v.pos.y + 2.3, v.pos.z + Math.cos(a) * 1.9, v.pos.x, v.pos.y + 1.55, v.pos.z); });
  await settle(1); await snap('hat');
  await p.evaluate(() => { const v = __app.town.find('marigold'), S = __app.era.village.spots.shopFront; __app.look(S.x + (S.x - v.pos.x) * 0.6, v.pos.y + 2.4, S.z + (S.z - v.pos.z) * 0.6, v.pos.x, v.pos.y + 1.2, v.pos.z); });
  await settle(1); await snap('stall');
  await p.evaluate(() => __app.play()); await settle(1);
  // night: who is still out
  await p.evaluate(() => { __app.setTime(23.2, false); }); await settle(4);
  console.log('night people', await where());
  const e = errs(); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 10).join('\n') : 'no errors');
  await close();
})().catch(e => { console.error(e); process.exit(1); });
