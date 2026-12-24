// Neon City: a save in Year 12,000 loads straight into the city. Pictures by day and by night from the street,
// the plaza and the air; the grav-lift; the canal; the map; and the speed of a frame.
const { open, ticks, close, OUT } = require('./lib.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SAVE = {
  v: 1, created: Date.now(), playTime: 900, era: 'city', pos: null, yaw: 0, time: 13,
  hp: 160, maxHp: 160, level: 2, xp: 0, amber: 200, items: { dew: 3 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, hollow: 1, whisper: 1, tree: 1 }, cleared: {}, drops: {}, checkpoint: null,
  quests: { dawn: { step: 2, done: true, t: 1 }, door: { step: 9, done: true, t: 1 }, eye: { step: 3, done: true, t: 1 }, future: { step: 2, done: true, t: 1 }, neon: { step: 0, done: false, t: 1 } }, track: 'neon',
  flags: { intro: 1, doorOpen: 1, skyVisited: 1, cityOpen: 1, cityVisited: 1, bramble: 1, glimbond: 1, gloamhorn: 1 }, found: {}, talked: {}, opened: {}, seen: '', pin: null
};
const ONLY = process.argv[2] || '', has = (k) => !ONLY || ONLY.split(',').includes(k);
(async () => {
  const { p, errs, loadMs, logs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('t18')) { sessionStorage.setItem('t18', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  console.log('loaded in', loadMs, 'ms');
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(40); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'neon_' + name + '.png' }); console.log('shot', name); };
  const look = async (name, cx, cy, cz, tx, ty, tz) => {
    await p.evaluate(([cx, cy, cz, tx, ty, tz]) => { __app.look(cx, cy, cz, tx, ty, tz); }, [cx, cy, cz, tx, ty, tz]);
    for (let i = 0; i < 8; i++) { await ticks(p, 4, true); await sleep(60); }
    await snap(name);
  };
  const info = () => p.evaluate(() => { const a = __app, P = a.player.pos; return { state: a.state, era: a.era.id, pos: [P.x.toFixed(1), P.y.toFixed(1), P.z.toFixed(1)], mode: a.player.mode, region: a.regionId, q: a.quests.tracked() + ':' + a.quests.stepId(a.quests.tracked() || '') }; });
  await p.evaluate(() => { __app.play(); __app.setTime(13, true); });
  await settle(6); await sleep(1200); await settle(4);
  console.log('start', JSON.stringify(await info()));
  console.log('world', JSON.stringify(await p.evaluate(() => { const E = __app.era; return { buildings: E.city.plan.length, lamps: E.city.lamps.length, lifts: E.lifts.lifts.length, cars: E.traffic.cars.length, portal: [E.portal.x.toFixed(1), E.portal.z.toFixed(1)], spawn: E.spawn, cols: E.cols.list ? E.cols.list.length : '?' }; })));
  const perf = async (label) => {
    const r = await p.evaluate(() => { const t0 = performance.now(); for (let i = 0; i < 6; i++) __app.tick(1 / 60, true); return (performance.now() - t0) / 6; });
    const ri = await p.evaluate(() => { const i = __app.renderer.info; return { calls: i.render.calls, tris: i.render.triangles }; });
    console.log('frame', label, r.toFixed(0) + ' ms', JSON.stringify(ri));
  };
  // ---------- by day ----------
  if (has('day')) {
    await p.evaluate(() => { __app.state = 'play'; const P = __app.player; __app.cam.snap(P.pos, P.yaw + Math.PI); });
    await settle(4); await snap('01_door_day'); await perf('door');
    const T = await p.evaluate(() => { const t = __app.era.tree; return { x: t.x, z: t.z, gy: t.gy }; });
    await look('02_plaza_air', T.x + 330, 210, T.z + 300, T.x, 90, T.z);
    await look('03_overview', 900, 700, 1300, -100, 0, -200);
    await look('04_downtown_street', 213, 2.2, -300, 205, 22, -520);
    await perf('street');
    await look('05_canal', 340, 6, 140, 520, 4, 420);
    await look('06_bay_wheel', 760, 30, 470, 935, 20, 585);
    await look('07_park', -460, 40, 380, -700, 10, 640);
    await look('08_stadium', -760, 80, 120, -905, 10, 255);
    await look('09_station', 1330, 40, 470, 1410, 20, 600);
    await look('10_labs', 650, 60, -520, 820, 60, -660);
    await look('11_lowlines', -900, 30, -60, -1150, -6, -60);
    await look('12_heights', 300, 150, -800, 100, 60, -1150);
    await look('16_plaza_ground', 45, 3.2, 25, -40, 12, -60);
    const F = await p.evaluate(() => __app.era.plaza.fountains[0]);
    console.log('plaza', JSON.stringify(await p.evaluate(() => ({ trees: __app.era.plaza.trees, fountains: __app.era.plaza.fountains.map(f => f.map(v => Math.round(v))) }))));
    if (F) await look('17_plaza_fountain', F[0] + 16, 3, F[1] + 10, F[0], 2, F[1]);
    await look('13_seawall', 1560, 3, 200, 1700, 2, 400);
    await look('14_far_shores', 1200, 60, -200, 2600, 80, -900);
    await look('15_close_windows', 230, 30, -40, 175, 40, -57);
    await perf('seawall');
  }
  // ---------- by night ----------
  if (has('night')) {
    await p.evaluate(() => __app.setTime(22, true)); await settle(3);
    const T = await p.evaluate(() => { const t = __app.era.tree; return { x: t.x, z: t.z }; });
    await look('20_plaza_night', T.x + 330, 210, T.z + 300, T.x, 90, T.z);
    await look('21_overview_night', 900, 700, 1300, -100, 0, -200);
    await look('22_street_night', 213, 2.2, -300, 205, 22, -520);
    await look('26_close_windows_night', 230, 30, -40, 175, 40, -57);
    await look('27_seawall_night', 1560, 3, 200, 1700, 2, 400);
    await look('23_market_night', 150, 22, 760, 150, 4, 900);
    await look('24_bay_night', 760, 30, 470, 935, 20, 585);
    await perf('night street');
    await p.evaluate(() => __app.setTime(19.2, true)); await settle(3);
    await look('25_sunset', 900, 300, 1100, 0, 80, -300);
  }
  // ---------- the grav-lift ----------
  if (has('lift')) {
    await p.evaluate(() => __app.setTime(13, true));
    const L = await p.evaluate(() => { const L = __app.era.lifts.lifts[0]; return { x: L.x, z: L.z, roof: L.roof, top: L.top }; });
    console.log('lift', JSON.stringify(L));
    await p.evaluate(([x, z]) => { const P = __app.player; __app.state = 'play'; P.place(x, z, 0); __app.cam.snap(P.pos, P.yaw + Math.PI); }, [L.x, L.z]);
    let ys = [];
    for (let i = 0; i < 16; i++) { await ticks(p, 30); ys.push((await p.evaluate(() => __app.player.pos.y)).toFixed(1)); if (i === 3) await snap('30_lift_up'); }
    console.log('lift ride y', ys.join(' '));
    console.log('after lift', JSON.stringify(await info()), 'ground', await p.evaluate(() => __app.player.ground));
    await snap('31_on_roof');
  }
  // ---------- the canal: fall in and climb out ----------
  if (has('canal')) {
    const c = await p.evaluate(() => { const E = __app.era, C = E.T.CANAL, a = C.at(C.total * 0.45); return { x: a.x, z: a.z, w: E.waterAt(a.x, a.z), g: E.groundAt(a.x, a.z) }; });
    console.log('canal', JSON.stringify(c));
    await p.evaluate(([x, z]) => { const P = __app.player; P.place(x, z, 0, 2); }, [c.x, c.z]);
    await ticks(p, 60); console.log('in canal', JSON.stringify(await info()));
  }
  // ---------- the map ----------
  if (has('map')) {
    await p.evaluate(() => __app.journal.open('map'));
    for (let i = 0; i < 60 && await p.evaluate(() => !__app.journal.art); i++) { await ticks(p, 4); await sleep(250); }
    await ticks(p, 4, true); await sleep(300);
    console.log('markers', await p.evaluate(() => __app.journal.markers().map(m => m.kind + ':' + m.name).join(' | ')));
    await snap('40_map');
    await p.evaluate(() => { const J = __app.journal; J.view.zoom = 1.4; J.view.cx = 120; J.view.cz = 500; J.dirty = true; J.drawMap(); }); await ticks(p, 2, true);
    await snap('41_map_zoom');
    await p.evaluate(() => __app.journal.close()); await ticks(p, 4);
  }
  console.log('errors:', JSON.stringify(errs().slice(0, 12)));
  console.log('logs:', logs.filter(l => /warn|error|fail/i.test(l)).slice(-8).join('\n'));
  await close();
})().catch(async e => { console.error('FAILED', e); await close(); process.exit(1); });
