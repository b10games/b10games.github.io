// Pictures of the real Sky Isles from anywhere: node look.js <view>[,…] (TAG, COLS, CW)
const { open, ticks, close, OUT } = require('./lib.js'); const sleep = ms => new Promise(r => setTimeout(r, ms)), D = step => ({ step, done: true, t: 1 });
const SAVE = {
  v: 1, created: Date.now(), playTime: 4000, era: 'sky', pos: null, yaw: 0, time: +(process.env.H || 14), hp: 200, maxHp: 200, level: 5, xp: 0, amber: 400, items: { dew: 6, plume: 1 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, tree: 1, hollow: 1, whisper: 1 }, cleared: { 'sky-dawn': 1 }, drops: {}, checkpoint: null, harps: { harpdawn: 1, harpsun: 1, harpglass: 1, harpstorm: 1, harpgold: 1 }, relays: {},
  quests: { dawn: D(2), door: D(9), sprout: D(3), silent: D(4), light: D(4), songs: D(2), eye: D(3), roc: D(3), nimbus: D(5), future: D(2), neon: { step: 0, done: false, t: 3 }, warmth: { step: 0, done: false, t: 4 } }, track: null,
  flags: { intro: 1, doorOpen: 1, skyVisited: 1, glimbond: 1, gloamhorn: 1, bramble: 1, lioCrystal: 1, metOrin: 1, metVela: 1, orinPromise: 1, cityOpen: 1, roc: 1, rocMet: 1, mournwing: 1, rocTalk: 1, plume: 1, lioKite: 2, wrenRoc: 1, nimStair: 1, nimMet: 1, nimTrust: 1, nimSong: 1, nimPlay: 1, nimAlarm: 1, nimWave: 3, nimEggs: 1, nimbus: 1, nimFly: 1, flewOnce: 1, lioNim: 1, skyeNim: 1, wrenNim: 1, rocNim: 1, pearls: 1 },
  found: {}, talked: {}, opened: { 'aria-temple': 1, 'aria-storm': 1 }, seen: '', pin: null
};

// eye, look, hour, and what else: n = Nimbus flying there [x, y, z, yaw, spd, pit], run = [which run, which wreath is next]
const VIEWS = {
  seahigh: { e: [150, 430, -80], l: [560, 0, 420], h: 14 }, sealow: { e: [-120, 46, 760], l: [-60, 70, -100], h: 14 }, seadown: { e: [650, 240, -100], l: [700, 0, 60], h: 11 },
  tips: { e: [560, 40, -260], l: [900, 120, -480], h: 14 }, tips2: { e: [-300, 60, 100], l: [-40, 20, 330], h: 15 }, far: { e: [980, 260, -760], l: [100, 160, 100], h: 14 },
  eve: { e: [150, 330, -80], l: [-900, 40, 260], h: 18.7 }, dawn: { e: [150, 330, -80], l: [900, 60, 360], h: 6.1 }, night: { e: [150, 330, -80], l: [560, 40, 420], h: 23 },
  w1: { e: [780, 306, -596], l: [940, 262, -704], h: 14, run: ['storm', 1], n: [800, 288, -612, 2.2, 45, -0.15] }, w2: { e: [1108, 240, -660], l: [1150, 146, -470], h: 14, run: ['storm', 3], n: [1106, 206, -615, 0.2, 50, -0.6] },
  w3: { e: [96, 196, 300], l: [-41, 118, 200], h: 14, run: ['falls', 1], n: [70, 172, 268, -2.2, 45, -0.5] }, w4: { e: [330, 150, -470], l: [225, 190, -640], h: 9, run: ['stair', 1], n: [300, 140, -520, -2.4, 40, 0.3] }, w5: { e: [820, 300, -640], l: [940, 262, -704], h: 18.7, run: ['storm', 1], n: [840, 288, -652, 2.1, 45, -0.15] },
  cloud: { e: [420, 150, 40], l: [560, 120, -160], h: 14 }
};
(async () => {
  const L = (process.argv[2] || 'seahigh,tips').split(','); const { p, errs, loadMs } = await open({ query: '?q=medium', init: s => { if (!sessionStorage.getItem('t32')) { sessionStorage.setItem('t32', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  console.log('loaded in', loadMs, 'ms'); const H = require('./help')(p, { pre: 'look_' + (process.env.TAG || '') });
  await p.evaluate(() => { const A = __app; A.play(); A.player.god = true; const up = A.cam.update.bind(A.cam); A.cam.update = (dt, i) => { up(dt, i); const v = window.__v; if (v) { A.camera.position.set(...v.e); A.camera.fov = v.fov || 62; A.camera.updateProjectionMatrix(); A.camera.lookAt(...v.l); A.camera.updateMatrixWorld(); } }; A.hud.root.style.display = 'none'; });
  await H.run(0.6); const names = [];
  for (const k of L) { const v = VIEWS[k]; if (!v) continue;
    await p.evaluate(v => { const A = __app, R = A.riding, G = R.runs, n = R.n; window.__v = v; A.setTime(v.h, true); if (v.n) { const [x, y, z, yaw, spd, pit] = v.n; n.m.root.visible = true; n.place(x, y, z, yaw); n.air = true; n.brain = (dt) => { n.place(x, y, z, yaw); n.air = true; n.flightPose(dt, { spd, pit, yawRate: 0.3 }); }; } else { n.brain = null; n.m.root.visible = false; } G.run = null; if (v.run) { const r = G.list.find(r => r.id === v.run[0]); if (!G.ready) G.build(); G.start(r); G.next = v.run[1]; G.s = r.at[v.run[1] - 1]; G.time = 3; } }, v);
    await H.run(1.1); if (v.run) await p.evaluate(v => { __app.riding.runs.next = v.run[1]; }, v); await H.snap(k); names.push('look_' + (process.env.TAG || '') + k); }
  console.log('errors', errs().length, errs().slice(0, 3)); await close();
  require('child_process').execSync(`python3 ../sheet.py look_${process.env.TAG || 'sheet'}.png ${process.env.COLS || 3} ${process.env.CW || 640} ${names.join(' ')}`, { cwd: OUT }); process.exit(0);
})().catch(e => { console.log('FAILED', e.stack || e.message); process.exit(2); });
