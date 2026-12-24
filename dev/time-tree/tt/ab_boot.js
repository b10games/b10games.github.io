// How long the game takes to be ready, for whichever copy TT_ROOT serves: the forest (a new game) and the city.
const { open, close } = require('./lib.js');
(async () => {
  const out = [];
  for (const q of ['', '?q=medium']) {
    const save = q ? JSON.stringify({ v: 1, created: Date.now(), playTime: 10, era: 'city', pos: null, yaw: 0, time: 13, hp: 100, maxHp: 100, level: 3, xp: 0, amber: 0, items: {}, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null }, healed: {}, harps: {}, cleared: {}, drops: {}, checkpoint: null, relays: {}, quests: {}, track: null, flags: { intro: 1, doorOpen: 1, cityOpen: 1, cityVisited: 1 }, found: {}, talked: {}, opened: {}, seen: '', pin: null }) : null;
    const { p, loadMs, errs } = await open({ query: q, init: (s) => { localStorage.clear(); if (s) localStorage.setItem('tt_save_v1', s); }, initArg: save });
    const era = await p.evaluate(() => __app.era.id);
    out.push(`${era} ${loadMs} ms${errs().length ? ' (errors: ' + errs().length + ')' : ''}`);
    await p.context().close();
  }
  console.log((process.env.TT_ROOT || 'working copy') + ': ' + out.join(' · '));
  await close(); process.exit(0);
})().catch(async e => { console.log('FAILED', e && e.stack || e); try { await close(); } catch (_) {} process.exit(1); });
