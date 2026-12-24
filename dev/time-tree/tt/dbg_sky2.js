const { open, ticks, close } = require('./lib.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SAVE = { v: 1, created: Date.now(), playTime: 600, era: 'sky', pos: null, yaw: 0, time: 10, hp: 140, maxHp: 140, amber: 50, items: { dew: 3 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: {}, healed: { tree: 1 }, cleared: { 'sky-dawn': 1 }, drops: {}, checkpoint: null,
  quests: { dawn: { step: 2, done: true, t: 1 }, sprout: { step: 3, done: true, t: 1 }, silent: { step: 4, done: true, t: 1 }, light: { step: 0, done: false, t: 1 } }, track: null, harps: { harpdawn: 1 },
  flags: { intro: 1, doorOpen: 1, skyVisited: 1 }, found: {}, talked: {}, opened: {}, seen: '', pin: null };
(async () => {
  const { p, errs } = await open({ query: '?q=medium', init: (s) => { localStorage.setItem('tt_save_v1', s); }, initArg: JSON.stringify(SAVE) });
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(40); } };
  const key = async (c) => { await p.evaluate(c => __app.key(c, true), c); await ticks(p, 1); await p.evaluate(c => __app.key(c, false), c); await ticks(p, 1); };
  await p.evaluate(() => { __app.play(); }); await settle(6);
  await p.evaluate(() => { const a = __app, T = a.era.temple, P = a.player; P.place(T.x, T.z + 13.5, Math.PI); a.cam.snap(P.pos, 0); });
  await settle(8);
  const diag = () => p.evaluate(() => { const a = __app, P = a.player, v = a.town.find('orin'), pr = document.getElementById('hPrompt'); return JSON.stringify({ st: a.state, ground: P.ground, mode: P.mode, act: !!a.combat.act, hero: [P.pos.x, P.pos.y, P.pos.z].map(n => +n.toFixed(2)), yaw: +P.yaw.toFixed(2), orin: [v.pos.x, v.pos.y, v.pos.z].map(n => +n.toFixed(2)), vact: v.act, tt: (a.town.talkTarget(P.pos, P.yaw) || {}).id, prompt: pr.className + '|' + pr.textContent, dlg: a.dialogue.on, q: a.quests.stepId('light') }); });
  console.log('at temple', await diag());
  await p.evaluate(() => { const v = __app.town.find('orin'), P = __app.player; const a = v.yaw; const x = v.pos.x + Math.sin(a) * 1.8, z = v.pos.z + Math.cos(a) * 1.8; P.place(x, z, Math.atan2(v.pos.x - x, v.pos.z - z)); __app.cam.snap(P.pos, P.yaw + Math.PI); });
  for (let i = 0; i < 4; i++) { await ticks(p, 5); console.log('t' + i, await diag()); }
  await key('KeyE'); await ticks(p, 30);
  console.log('after E', await diag());
  console.log('errors', errs());
  await close();
})();
