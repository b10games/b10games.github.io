// close looks at the forest oak after the light and bark fixes (real folder)
const { open, ticks, close, OUT } = require('./lib');
const SAVE = { v: 1, playTime: 900, era: 'forest', pos: [-900, 700], yaw: 0, time: 11, hp: 100, maxHp: 100, amber: 200, items: { dew: 3 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: {}, healed: { glade: 1, timetree: 1, ring: 1 }, cleared: {}, drops: {}, quests: { sprout: { step: 0, done: true, t: 1 }, seeds: { step: 0, done: true, t: 1 }, guardian: { step: 0, done: true, t: 1 }, door: { step: 0, done: true, t: 1 }, acorn: { step: 3, done: false, t: 3 } }, flags: { bramble: 1, oakPlanted: 1, oakSeenForest: 1, orinOakAsked: 1, orinOakTold: 1 }, found: {}, talked: {}, opened: {} };
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=high', init: (s) => localStorage.setItem('tt_save_v1', s), initArg: JSON.stringify(SAVE) }); console.log('loaded', loadMs);
  await p.evaluate(() => __app.play()); for (let i = 0; i < 6; i++) await ticks(p, 10);
  const S = await p.evaluate(() => { const s = __app.threads.sites.forest; return { x: s.x, z: s.z, door: s.door }; });
  for (const [n, a, d, t, pitch] of [['sun', 0.4, 26, 11, 0.05], ['shade', 3.4, 24, 11, 0.05], ['close', 1.9, 13, 16, 0.12], ['eve', 0.1, 40, 18.6, -0.05]]) {
    await p.evaluate(([x, z, yaw, t, pitch]) => { __app.setTime(t, true); __app.player.place(x, z, yaw); __app.cam.yaw = yaw + Math.PI; __app.cam.pitch = pitch; __app.cam.snap(__app.player.pos, yaw + Math.PI); }, [S.x + Math.cos(S.door + a) * d, S.z + Math.sin(S.door + a) * d, Math.atan2(-Math.cos(S.door + a), -Math.sin(S.door + a)), t, pitch]);
    for (let i = 0; i < 5; i++) await ticks(p, 8); await ticks(p, 1, true); await p.screenshot({ path: OUT + 'oaklook_' + n + '.png', timeout: 150000 }); console.log('shot', n, new Date().toISOString().slice(11, 19));
  }
  console.log('errors:', errs.length ? errs : 'none'); await close();
})();
