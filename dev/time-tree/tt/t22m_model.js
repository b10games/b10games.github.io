// A look at the AEGIS model in its poses (the boss standing free on the field, posed by hand): at rest, the
// guard, the lance drawn and thrust, the shield rush, the low sweep, the fence of hexagons, the open core, up on
// its thrusters, beaten, and its colours (violet with the Gloom in it, cyan freed). Day and night.
const { open, ticks, close, OUT } = require('./lib.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ALL = ['relaylow', 'relayyards', 'relaylabs', 'relaybay', 'relaystation', 'relayheights', 'relayarena', 'relaypark'];
const SAVE = {
  v: 1, created: Date.now(), playTime: 3600, era: 'city', pos: null, yaw: 0, time: 13,
  hp: 160, maxHp: 160, level: 4, xp: 0, amber: 400, items: { dew: 6 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, hollow: 1, whisper: 1, tree: 1 }, harps: {}, cleared: {}, drops: {}, checkpoint: null, relays: Object.fromEntries(ALL.map(id => [id, 1])),
  quests: { dawn: { step: 2, done: true, t: 1 }, door: { step: 9, done: true, t: 1 }, eye: { step: 3, done: true, t: 1 }, future: { step: 2, done: true, t: 1 }, neon: { step: 3, done: true, t: 1 }, cells: { step: 4, done: true, t: 1 }, heartlines: { step: 3, done: true, t: 1 } }, track: null,
  flags: { intro: 1, doorOpen: 1, skyVisited: 1, cityOpen: 1, cityVisited: 1, bramble: 1, glimbond: 1, gloamhorn: 1, metOrin: 1, byteJoined: 1, vesperCell: 1, aegis: 1 },
  found: {}, talked: {}, opened: {}, seen: '', pin: null
};
const POSES = {
  rest: {},
  guard: { shieldUp: 1 },
  draw: { shieldUp: 1, lance: -1, eye: 1.6, lean: 0.05 },
  thrust: { shieldUp: 1, lance: 1, lean: 0.18 },
  rush: { shieldUp: 1, bash: 1, lean: 0.32, thrust: 0.6 },
  sweep: { shieldUp: 0, sweep: 1, sink: 0.85 },
  brace: { shieldUp: 1, brace: 1, lean: 0.06 },
  fence: { split: 1, shieldUp: 0 },
  core: { split: 1, gone: 1, chest: 1, shieldUp: 0, lean: -0.2, glow: 2 },
  lift: { split: 1, gone: 1, chest: 1, thrust: 1, lean: -0.1 },
  beaten: { split: 1, gone: 1, chest: 1, sink: 1, lean: 0.35, headPitch: 0.4, jet: 0.3 }
};
(async () => {
  const { p, errs } = await open({ query: '?q=high', init: (s) => { if (!sessionStorage.getItem('t22m')) { sessionStorage.setItem('t22m', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  const run = async (n) => { for (let i = 0; i < n; i += 10) { await ticks(p, 10); await sleep(10); } };
  await p.evaluate(() => { __app.play(); __app.setTime(16, true); });
  await run(90); await sleep(600);
  const info = await p.evaluate(() => { const b = __app.boss; return { name: b.name, state: b.state, pos: [b.pos.x, b.gy, b.pos.z], yaw: b.yaw }; });
  console.log('boss', JSON.stringify(info));
  const ONLY = (process.argv[2] || '').split(',').filter(Boolean);
  const shot = async (name, pose, corrupt, view) => {
    if (ONLY.length && !ONLY.some(o => name.startsWith(o))) return;
    await p.evaluate(([pose, corrupt, view]) => {
      const b = __app.boss, M = b.m, a = M.a, P = __app.player;
      b.state = 'pose'; b.awake = false;
      Object.assign(a, { bob: 1, sink: 0, lean: 0, twist: 0, shieldUp: 0.35, bash: 0, split: 0, gone: 0, spin: 0.3, lance: 0, sweep: 0, chest: 0, headPitch: 0, headYaw: 0, thrust: 0, jet: 1, eye: 1, glow: 1 }, pose);
      M.setCorrupt(corrupt); b.alt = pose.thrust === 1 && pose.gone ? 6 : 0;
      for (let i = 0; i < 40; i++) M.update(1 / 60);
      b.place(0);
      // keep Sprig out of the way, a little to the side for scale
      const f = { x: Math.sin(b.yaw), z: Math.cos(b.yaw) }, s = { x: f.z, z: -f.x };
      P.place(b.pos.x + f.x * 6 + s.x * 3.5, b.pos.z + f.z * 6 + s.z * 3.5, b.yaw + Math.PI);
      const [dist, side, up, ty] = view, c = { x: b.pos.x + f.x * dist + s.x * side, z: b.pos.z + f.z * dist + s.z * side };
      __app.look(c.x, b.gy + up, c.z, b.pos.x, b.gy + ty + b.alt, b.pos.z);
    }, [pose, corrupt, view]);
    for (let i = 0; i < 6; i++) { await ticks(p, 3, true); await sleep(50); }
    await p.screenshot({ path: OUT + 'aegm_' + name + '.png', timeout: 150000 }); console.log('shot', name);
  };
  if (process.argv[3] === 'probe') {
    const out = await p.evaluate((POSES) => {
      const b = __app.boss, M = b.m, res = {};
      for (const [name, pose] of Object.entries(POSES)) {
        b.state = 'pose'; b.awake = false; b.alt = 0;
        Object.assign(M.a, { bob: 1, sink: 0, lean: 0, twist: 0, shieldUp: 0.35, brace: 0, bash: 0, split: 0, gone: 0, spin: 0.3, lance: 0, sweep: 0, chest: 0, headPitch: 0, headYaw: 0, thrust: 0, jet: 1, eye: 1, glow: 1 }, pose);
        for (let i = 0; i < 60; i++) M.update(1 / 60); b.place(0);
        const g = b.gy, R = M.root, loc = (v) => { const l = v.clone(); R.worldToLocal(l); return l; };
        const V3 = R.position.constructor, tip = loc(M.lanceAt(1, new V3())), mid = loc(M.lanceAt(0.5, new V3())), hand = loc(M.lanceAt(0, new V3()));
        const pan = [...Array(7).keys()].map(i => loc(M.panelWorld(i, new V3())));
        const f = (v) => [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2), 'r' + Math.hypot(v.x, v.z).toFixed(2)];
        res[name] = { tip: f(tip), mid: f(mid), hand: f(hand), panY: [Math.min(...pan.map(q => q.y)).toFixed(2), Math.max(...pan.map(q => q.y)).toFixed(2)], panZ: [Math.min(...pan.map(q => q.z)).toFixed(2), Math.max(...pan.map(q => q.z)).toFixed(2)], core: f(loc(M.coreWorld(new V3()))) };
      }
      return res;
    }, POSES);
    for (const [k, v] of Object.entries(out)) console.log(k.padEnd(7), JSON.stringify(v));
    await close(); return;
  }
  const V = [16, 6, 4.5, 3.6], SIDE = [3, 16, 4, 3.6], BACK = [-14, 7, 5, 3.6], CLOSE = [7, 2, 5.5, 4.6];
  await shot('01_rest_front', POSES.rest, 0, V);
  await shot('02_rest_side', POSES.rest, 0, SIDE);
  await shot('03_rest_back', POSES.rest, 0, BACK);
  await shot('04_guard_gloom', POSES.guard, 1, V);
  await shot('05_draw', POSES.draw, 1, SIDE);
  await shot('06_thrust', POSES.thrust, 1, SIDE);
  await shot('07_rush', POSES.rush, 1, [14, 8, 3.5, 3]);
  await shot('08_sweep', POSES.sweep, 1, [12, -9, 6, 2.5]);
  await shot('09_fence', POSES.fence, 1, [15, 7, 7, 2]);
  await shot('10_core', POSES.core, 1, CLOSE);
  await shot('11_lift', POSES.lift, 1, [16, 5, 3, 5]);
  await shot('12_beaten', POSES.beaten, 1, [11, 5, 3.5, 2.5]);
  await shot('13_face', POSES.guard, 1, [5.5, 0.6, 6.4, 5.9]);
  await shot('14_brace', POSES.brace, 1, SIDE);
  await shot('15_brace_front', POSES.brace, 1, [9, 3, 2.2, 2.4]);
  await p.evaluate(() => __app.setTime(22, true)); await run(30);
  await shot('20_night_gloom', POSES.guard, 1, V);
  await shot('21_night_free', POSES.rest, 0, V);
  await shot('22_night_fence', POSES.fence, 1, [15, 7, 7, 2]);
  const e = errs(); console.log('errors:', e.length ? '\n' + e.slice(0, 12).join('\n') : 'none');
  await close();
})().catch(e => { console.error(e); process.exit(1); });
