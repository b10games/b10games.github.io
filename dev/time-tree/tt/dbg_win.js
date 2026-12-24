// Where do the stripes in the lit windows come from? Close-up of one tower at night, with the building
// shader changed one thing at a time.
const { open, ticks, close, OUT } = require('./lib.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SAVE = { v: 1, created: Date.now(), playTime: 900, era: 'city', time: 22, hp: 160, maxHp: 160, level: 2, xp: 0, amber: 0, items: {}, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: {}, healed: {}, cleared: {}, drops: {}, quests: {}, flags: { intro: 1, doorOpen: 1, cityOpen: 1, cityVisited: 1 }, found: {}, talked: {}, opened: {}, seen: '' };
(async () => {
  const { p, errs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('dw')) { sessionStorage.setItem('dw', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  await p.evaluate(() => { __app.play(); __app.setTime(22, true); });
  for (let i = 0; i < 6; i++) { await ticks(p, 10); await sleep(40); }
  // a tall glass tower near the plaza
  const b = await p.evaluate(() => { const T = __app.era.city.plan.filter(q => q.style === "glass" && q.h > 80).sort((q, r) => Math.hypot(q.x, q.z) - Math.hypot(r.x, r.z))[0]; return { x: T.x, z: T.z, hx: T.hx, hz: T.hz, h: T.h, gy: T.gy, parts: T.parts.length }; });
  console.log('tower', JSON.stringify(b));
  const shot = async (name) => {
    await p.evaluate(([x, z, hz]) => { __app.look(x + 6, 40, z + hz + 22, x, 46, z + hz); }, [b.x, b.z, b.hz]);
    for (let i = 0; i < 4; i++) { await ticks(p, 3, true); await sleep(50); }
    await p.screenshot({ path: OUT + 'dw_' + name + '.png' }); console.log('shot', name);
  };
  await shot('a_as_is');
  // B: no shadows on the towers
  await p.evaluate(() => { for (const m of __app.era.city.meshes) if (m.material.customProgramCacheKey && m.material.customProgramCacheKey() === 'tt|citybld') { m.receiveShadow = false; } });
  await shot('b_noshadow');
  // C: no post effects
  await p.evaluate(() => { for (const m of __app.era.city.meshes) m.receiveShadow = true; __app.post.enabled = false; });
  await shot('c_nopost');
  console.log('post keys', await p.evaluate(() => Object.keys(__app.post).join(',')));
  // D: high precision
  console.log('precision', await p.evaluate(() => { const r = __app.renderer; return r.capabilities.precision; }));
  console.log('errors', JSON.stringify(errs().slice(0, 5)));
  await close();
})().catch(async e => { console.error('FAILED', e); await close(); process.exit(1); });
