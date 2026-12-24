const { open, ticks, close } = require('./lib.js');
const SAVE = { v: 1, created: Date.now(), playTime: 600, era: 'sky', pos: null, yaw: 0, time: 10, hp: 140, maxHp: 140, amber: 50, items: { dew: 3, aria: 1 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: {}, healed: { tree: 1 }, cleared: { 'sky-dawn': 1 }, drops: {}, checkpoint: null,
  quests: { dawn: { step: 2, done: true, t: 1 }, sprout: { step: 3, done: true, t: 1 }, silent: { step: 4, done: true, t: 1 }, light: { step: 1, done: false, t: 1 } }, track: null, harps: { harpdawn: 1 },
  flags: { intro: 1, doorOpen: 1, skyVisited: 1 }, found: {}, talked: {}, opened: {}, seen: '', pin: null };
(async () => {
  const { p, errs } = await open({ query: '?q=medium', init: (s) => { localStorage.setItem('tt_save_v1', s); }, initArg: JSON.stringify(SAVE) });
  await p.evaluate(() => { __app.play(); });
  await ticks(p, 120);
  console.log(await p.evaluate(() => { const a = __app, T = a.era.T, [x, z, r, top] = T.UPDRAFTS[1], P = a.player; P.place(x, z, 0); P.pos.y = a.era.groundAt(x, z) + 30; P.mode = 'glide'; P.ground = false; P.vel.set(0, 0, 0); a.key('Space', true);
    const out = []; for (let i = 0; i < 240; i++) { a.tick(1 / 60, false); if (i % 30 === 0) out.push([i, P.mode, P.pos.y.toFixed(1), (P.lift || 0).toFixed(2), P.st.toFixed(0), a.era.liftAt(P.pos.x, P.pos.y, P.pos.z).toFixed(2), a.state].join(' ')); } a.key('Space', false); return out.join('\n') + '\nDG ' + JSON.stringify(T.DRAFT_GLOOM); }));
  // talking at the temple
  console.log(await p.evaluate(() => { const a = __app, v = a.town.find('orin'), P = a.player; const yaw = v.yaw; const x = v.pos.x + Math.sin(yaw) * 1.8, z = v.pos.z + Math.cos(yaw) * 1.8; P.place(x, z, Math.atan2(v.pos.x - x, v.pos.z - z)); for (let i = 0; i < 20; i++) a.tick(1 / 60, false);
    const t = a.town.talkTarget(P.pos, P.yaw); return JSON.stringify({ hero: [P.pos.x, P.pos.y, P.pos.z].map(n => +n.toFixed(2)), ground: P.ground, mode: P.mode, orin: [v.pos.x, v.pos.y, v.pos.z].map(n => +n.toFixed(2)), act: v.act, talkable: v.talkable, target: t && t.id, gh: P.groundHeight(x, z, 999) }); }));
  console.log('errors', errs());
  await close();
})();
