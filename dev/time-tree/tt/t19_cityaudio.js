// Neon City's sound: the city's own music (by day, at night, at the night market, in the Gloom), its hum,
// flying cars going over, no birds between the towers (but birds in the park). Loudness of each mood.
const { open, ticks, close, OUT } = require('./lib.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SAVE = {
  v: 1, created: Date.now(), playTime: 900, era: 'city', pos: null, yaw: 0, time: 13,
  hp: 160, maxHp: 160, level: 2, xp: 0, amber: 200, items: { dew: 3 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, hollow: 1, whisper: 1, tree: 1 }, cleared: {}, drops: {}, checkpoint: null,
  quests: { dawn: { step: 2, done: true, t: 1 }, door: { step: 9, done: true, t: 1 }, eye: { step: 3, done: true, t: 1 }, future: { step: 2, done: true, t: 1 }, neon: { step: 0, done: false, t: 1 } }, track: 'neon',
  flags: { intro: 1, doorOpen: 1, skyVisited: 1, cityOpen: 1, cityVisited: 1, bramble: 1, glimbond: 1, gloamhorn: 1 }, found: {}, talked: {}, opened: {}, seen: '', pin: null
};

(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=low', init: (s) => { if (!sessionStorage.getItem('t19')) { sessionStorage.setItem('t19', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  console.log('loaded in', loadMs, 'ms');
  const run = async (sec) => { const end = Date.now() + sec * 1000; while (Date.now() < end) { await ticks(p, 3); await sleep(40); } };
  await p.waitForFunction(() => __app.audio.cooked, null, { timeout: 120000 });
  await p.keyboard.press('Shift');
  await run(0.5);
  // a recorder on the master output: loudness per moment
  await p.evaluate(() => {
    const A = __app.audio, ctx = A.ctx, sp = ctx.createScriptProcessor(4096, 2, 2), rec = window.__rec = { on: false, L: [], tag: '' };
    A.comp.connect(sp); sp.connect(ctx.destination);
    sp.onaudioprocess = (e) => { const o = e.outputBuffer; for (let c = 0; c < 2; c++) o.getChannelData(c).fill(0); if (!rec.on) return; const l = e.inputBuffer.getChannelData(0), r = e.inputBuffer.getChannelData(1); const m = new Float32Array(l.length); for (let i = 0; i < l.length; i++) m[i] = (l[i] + r[i]) * 0.5; rec.L.push(m); };
    window.__level = () => { const L = rec.L; rec.L = []; let n = 0, s = 0, pk = 0; for (const a of L) for (const v of a) { s += v * v; n++; const q = Math.abs(v); if (q > pk) pk = q; } return { rms: n ? +(10 * Math.log10(s / n + 1e-12)).toFixed(1) : null, peak: +pk.toFixed(3), sec: +(n / 32000 * 32000 / ctx.sampleRate).toFixed(1) }; };
    window.__keep = []; window.__keepOn = false;
    const keep = sp.onaudioprocess; sp.onaudioprocess = (e) => { keep(e); if (window.__keepOn) { const l = e.inputBuffer.getChannelData(0); window.__keep.push(Array.from(l)); } };
  });
  const listen = async (tag, sec) => { await p.evaluate(() => { __rec.L = []; __rec.on = true; }); await run(sec); const L = await p.evaluate(() => { __rec.on = false; return __level(); }); return L; };
  const music = () => p.evaluate(() => ({ want: __app.audio.music.want, mood: __app.audio.music.mood, at: Math.round(__app.player.pos.x) + ',' + Math.round(__app.player.pos.z), region: __app.regionId }));
  const amb = () => p.evaluate(() => { const L = __app.audio.ambience.lv || {}; const o = {}; for (const k in L) if (L[k] > 0.005) o[k] = +L[k].toFixed(2); return o; });
  // count the sounds that play
  await p.evaluate(() => { const A = __app.audio, play = A.play.bind(A); window.__played = {}; A.play = (n, o) => { __played[n] = (__played[n] || 0) + 1; return play(n, o); }; });
  await p.evaluate(() => { __app.play(); __app.setTime(13, true); });
  await run(6);
  console.log('plaza by day:', JSON.stringify(await music()), JSON.stringify(await amb()), JSON.stringify(await listen('city', 5)));
  await p.evaluate(() => { const M = __app.era.T.P.market; __app.player.place(M.x + 20, M.z, 0); });
  await run(7);
  console.log('Lumen Row:', JSON.stringify(await music()), JSON.stringify(await listen('market', 5)));
  await p.evaluate(() => { __app.player.place(210, -400, 0); __app.setTime(23, true); });
  await run(7);
  console.log('downtown at night:', JSON.stringify(await music()), JSON.stringify(await amb()), JSON.stringify(await listen('citynight', 5)));
  await p.evaluate(() => { const L = __app.era.T.P.low; __app.player.place(L.x, L.z + 40, 0); __app.setTime(13, true); });
  await run(7);
  console.log('the Lowlines:', JSON.stringify(await music()), 'gloom', await p.evaluate(() => __app.era.corrAt(__app.player.pos.x, __app.player.pos.z).toFixed(2)), JSON.stringify(await listen('citygloom', 5)));
  await p.evaluate(() => { const K = __app.era.T.P.park; __app.player.place(K.x, K.z, 0); __app.setTime(10, true); });
  await run(8);
  console.log('Rootwood Park:', JSON.stringify(await music()), JSON.stringify(await amb()));
  console.log('sounds played:', JSON.stringify(await p.evaluate(() => __played)));
  console.log('errors:', JSON.stringify(errs()));
  await close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
