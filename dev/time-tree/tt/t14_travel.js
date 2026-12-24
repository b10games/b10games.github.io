// Time travel: the Green Door in the forest, the ages menu, the tunnel, arriving in the Sky Isles, walking,
// gliding, falling into the clouds, travelling back, and a save made in the sky loading there.
const { open, ticks, close, OUT } = require('./lib.js');
(async () => {
  const shot = async (p, name) => { await p.screenshot({ path: OUT + 'tr_' + name + '.png' }); console.log('shot', name); };
  const { p, errs, loadMs, ctx } = await open({ query: '?q=medium' });
  console.log('loaded in', loadMs, 'ms');
  const info = await p.evaluate(() => { const a = __app, D = a.era.portal; return { door: [D.x, D.z, D.gy, D.face], open: D.want, tree: [a.era.tree.x, a.era.tree.z] }; });
  console.log('forest door', JSON.stringify(info));
  // the door asleep, from the front
  await p.evaluate(() => { const a = __app; a.play(); a.setTime(10.5); const D = a.era.portal; a.player.place(D.x + D.front.x * 16, D.z + D.front.z * 16, D.face + Math.PI); a.cam.snap(a.player.pos, D.face); });
  await ticks(p, 30, true); await shot(p, '01_door_asleep');
  // heal the roots: the door wakes (its film)
  await p.evaluate(() => { const a = __app; a.prog.healed.tree = 1; a.bus.emit('restore', { id: 'tree' }); });
  for (let i = 0; i < 6; i++) { await ticks(p, 30, i % 2 === 1); if (i === 3) await shot(p, '02_door_waking'); }
  for (let i = 0; i < 20 && await p.evaluate(() => __app.state) !== 'play'; i++) await ticks(p, 30);
  console.log('after wake film:', await p.evaluate(() => ({ st: __app.state, open: __app.era.portal.open, flag: __app.prog.flags.doorOpen })));
  // walk onto the stones: the prompt, then the ages menu
  await p.evaluate(() => { const a = __app, D = a.era.portal; a.player.place(D.stand.x, D.stand.z, D.face + Math.PI); a.cam.snap(a.player.pos, D.face); });
  await ticks(p, 20, true);
  console.log('prompt:', await p.evaluate(() => document.querySelector('#hud .prompt') ? document.querySelector('#hud .prompt').textContent : '(none)'));
  await shot(p, '03_door_open');
  await p.evaluate(() => __app.key('KeyE', true)); await ticks(p, 1); await p.evaluate(() => __app.key('KeyE', false)); await ticks(p, 20, true);
  console.log('state after E:', await p.evaluate(() => __app.state), 'buttons:', await p.evaluate(() => [...document.querySelectorAll('#agesList .age')].map(b => b.textContent + (b.disabled ? ' [off]' : ''))));
  await shot(p, '04_ages_menu');
  await p.click('#agesList .age:nth-child(1)');
  // the pull and the tunnel (the Sky Isles are built while it plays)
  const t0 = Date.now(); let n = 0, saw = {};
  while (Date.now() - t0 < 300000) {
    await ticks(p, 6, true); n += 6;
    const st = await p.evaluate(() => ({ st: __app.state, era: __app.era.id, tv: !!__app.tunnelView, year: document.querySelector('#tunnelYear b').textContent, load: document.getElementById('tunnelLoad').textContent, card: document.getElementById('titlecard').className }));
    if (n === 48 && !saw.pull) { saw.pull = 1; await shot(p, '05_pull'); }
    if (st.tv && !saw.tun) { saw.tun = 1; console.log('tunnel at frame', n); }
    if (st.tv && n > 180 && !saw.tun2) { saw.tun2 = 1; await shot(p, '06_tunnel'); console.log('tunnel', JSON.stringify(st)); }
    if (st.tv && st.era === 'sky' && !saw.tun3) { saw.tun3 = 1; await shot(p, '07_tunnel_end'); console.log('switched at frame', n, JSON.stringify(st)); }
    if (!st.tv && st.era === 'sky' && st.card.includes('on') && !saw.arr) { saw.arr = 1; await shot(p, '08a_arrive0'); await ticks(p, 40, true); await shot(p, '08_arrive'); await ticks(p, 70, true); await shot(p, '08b_arrive_mid'); await ticks(p, 90, true); await shot(p, '08c_arrive_end'); }
    if (st.st === 'play' && st.era === 'sky') break;
    await p.waitForTimeout(40);
  }
  console.log('travel took', Date.now() - t0, 'ms;', n, 'frames');
  const s1 = await p.evaluate(() => { const a = __app, P = a.player; return { st: a.state, era: a.era.id, pos: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)), ground: P.ground, flags: a.prog.flags, door: a.quests.state('door'), track: a.prog.track, hud: document.getElementById('hEra').textContent + ' ' + document.getElementById('hYear').textContent }; });
  console.log('arrived', JSON.stringify(s1));
  await ticks(p, 60, true); await shot(p, '09_sky_play');
  // walk forward a few seconds
  await p.evaluate(() => __app.key('KeyW', true)); await ticks(p, 180, true); await p.evaluate(() => __app.key('KeyW', false));
  await shot(p, '10_sky_walk');
  console.log('after walk', await p.evaluate(() => { const P = __app.player; return [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)).concat([P.ground, P.mode, __app.regionId]); }));
  // wide views of the isles
  await p.evaluate(() => { const a = __app, D = a.era.portal; a.look(D.x + 140, D.gy + 70, D.z + 160, D.x - 40, D.gy + 10, D.z - 80); });
  await ticks(p, 20, true); await shot(p, '11_sky_wide');
  await p.evaluate(() => { const a = __app; a.look(380, 260, 330, 500, 200, 150); });
  await ticks(p, 30, true); await shot(p, '12_sky_aerie');
  // off the edge: fall into the clouds and come back
  await p.evaluate(() => { const a = __app; a.state = 'play'; const P = a.player; P.place(P.safe.x, P.safe.z, 0); P.pos.y -= 150; P.ground = false; P.mode = 'air'; });
  for (let i = 0; i < 8; i++) { await ticks(p, 20); await p.waitForTimeout(120); }
  console.log('after fall', await p.evaluate(() => { const P = __app.player; return { pos: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)), hp: P.hp, ground: P.ground, falling: !!P.falling }; }));
  // an updraft lifts a glide
  const lift = await p.evaluate(() => { const a = __app, T = a.era.T, [x, z, r, top] = T.UPDRAFTS[0], P = a.player; P.place(x, z, 0); P.pos.y = top - 120; P.mode = 'glide'; P.ground = false; P.vel.set(0, 0, 0); a.key('Space', true); const y0 = P.pos.y; for (let i = 0; i < 120; i++) a.tick(1 / 60); a.key('Space', false); return { y0, y1: P.pos.y, mode: P.mode, lift: P.lift }; });
  console.log('updraft', JSON.stringify(lift));
  // the map of the Sky Isles
  await p.evaluate(() => { const a = __app, D = a.era.portal; a.player.place(D.stand.x, D.stand.z, D.face); a.state = 'play'; a.journal.open('map'); });
  for (let i = 0; i < 40 && await p.evaluate(() => !__app.journal.art); i++) { await ticks(p, 4); await p.waitForTimeout(200); }
  await ticks(p, 4, true); await shot(p, '13_sky_map');
  await p.evaluate(() => __app.journal.close()); await ticks(p, 4);
  // save here, then back to the forest
  await p.evaluate(() => __app.save());
  await p.evaluate(() => { const a = __app, D = a.era.portal; a.player.place(D.stand.x, D.stand.z, D.face + Math.PI); a.timeTravel('forest'); });
  const t1 = Date.now();
  while (Date.now() - t1 < 120000) { await ticks(p, 10); const st = await p.evaluate(() => [__app.state, __app.era.id]); if (st[0] === 'play' && st[1] === 'forest') break; await p.waitForTimeout(20); }
  await ticks(p, 30, true); await shot(p, '14_back_forest');
  console.log('back', await p.evaluate(() => { const a = __app, P = a.player; return { era: a.era.id, pos: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)), ground: P.ground, hud: document.getElementById('hEra').textContent, door: a.quests.state('door') }; }));
  // a save in the sky loads there
  await p.evaluate(() => { const a = __app; a.timeTravel('sky'); });
  const t2 = Date.now();
  while (Date.now() - t2 < 120000) { await ticks(p, 10); const st = await p.evaluate(() => [__app.state, __app.era.id]); if (st[0] === 'play' && st[1] === 'sky') break; await p.waitForTimeout(20); }
  await p.evaluate(() => __app.save());
  console.log('errors so far:', errs().length ? errs().slice(0, 6) : 'none');
  const p2 = p, errs2 = [];
  await p.reload();
  await p2.waitForFunction(() => window.__app && window.__app.ready, null, { timeout: 300000 });
  console.log('reloaded:', await p2.evaluate(() => ({ era: __app.era.id, state: __app.state, hud: document.getElementById('hEra').textContent })));
  await p2.evaluate(() => { __app.tick(1 / 60, true); });
  await p2.screenshot({ path: OUT + 'tr_15_title_sky.png' });
  await p2.evaluate(() => __app.play()); await p2.evaluate(() => { for (let i = 0; i < 30; i++) __app.tick(1 / 60, i === 29); });
  await p2.screenshot({ path: OUT + 'tr_16_continue_sky.png' });
  console.log('continued:', await p2.evaluate(() => { const P = __app.player; return { era: __app.era.id, pos: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)), ground: P.ground }; }));
  console.log('errors:', errs().concat(errs2).length ? errs().concat(errs2).slice(0, 10) : 'none');
  await close();
})().catch(async e => { console.error('FAILED', e); await close(); process.exit(1); });
