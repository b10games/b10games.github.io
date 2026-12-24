const { open, ticks, close, OUT } = require('./lib.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SAVE = { v: 1, created: Date.now(), playTime: 600, era: 'sky', pos: null, yaw: 0, time: 10, hp: 140, maxHp: 140, amber: 50, items: { dew: 3 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: {}, healed: { tree: 1 }, cleared: { 'sky-dawn': 1 }, drops: {}, checkpoint: null,
  quests: { dawn: { step: 2, done: true, t: 1 }, sprout: { step: 3, done: true, t: 1 }, silent: { step: 4, done: true, t: 1 }, light: { step: 1, done: false, t: 1 } }, track: null, harps: { harpdawn: 1 },
  flags: { intro: 1, doorOpen: 1, skyVisited: 1 }, found: {}, talked: {}, opened: {}, seen: '', pin: null };
(async () => {
  const { p, errs } = await open({ query: '?q=' + (process.argv[2] || 'medium'), init: (s) => { localStorage.setItem('tt_save_v1', s); }, initArg: JSON.stringify(SAVE) });
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(40); } };
  await p.evaluate(() => { __app.play(); __app.setTime(10.5, true); }); await settle(6);
  console.log(await p.evaluate(() => { const a = __app, h = a.sky.hemi; return JSON.stringify({ hemi: [h.intensity, h.color.getHexString(), h.groundColor.getHexString()], sun: [a.sky.sun.intensity, a.sky.sun.color.getHexString()], tone: a.renderer.toneMappingExposure }); }));
  await p.evaluate(() => { const a = __app, T = a.era.temple, P = a.player; P.place(T.x + 4, T.z + 6, Math.PI, T.floor); a.cam.snap(P.pos, 0.3); });
  await settle(6);
  await ticks(p, 1, true); await p.screenshot({ path: OUT + 'tmpl_a.png' });
  // which meshes sit over the floor
  console.log(await p.evaluate(() => { const a = __app, T = a.era.temple, out = []; a.era.scene.traverse(o => { if (o.isMesh && Math.hypot(o.position.x - T.x, o.position.z - T.z) < 1 && o.geometry) { o.geometry.computeBoundingBox && o.geometry.computeBoundingBox(); out.push([o.name || o.type, o.castShadow, o.receiveShadow, o.material.type, o.geometry.attributes.position.count].join(',')); } }); return out.join(' | '); }));
  await p.evaluate(() => { const a = __app, T = a.era.temple; a.era.scene.traverse(o => { if (o.isMesh && Math.hypot(o.position.x - T.x, o.position.z - T.z) < 1 && o.material.emissive && o.material.emissive.getHex() !== 0) o.castShadow = false; }); });
  await ticks(p, 1, true); await p.screenshot({ path: OUT + 'tmpl_b.png' });
  console.log('errors', errs());
  await close();
})();
