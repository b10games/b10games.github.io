// Sound: the sounds cook in the worker, sound starts after a key, every game event plays its sound, the music
// follows the game (title, village, night, gloom, combat, boss, films), the land sounds follow the place,
// the volume settings work, a hidden tab is quiet. Also records the real output to check loudness.
const { open, ticks, close, OUT } = require('./lib');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const t0 = Date.now();
  let { p, errs, loadMs } = await open({ query: '?q=low' });
  console.log('load', loadMs, 'ms');
  // real time passes (the music is timed by the sound clock)
  const run = async (sec) => { const end = Date.now() + sec * 1000; while (Date.now() < end) { await ticks(p, 3); await sleep(40); } };
  const cookT = Date.now();
  await p.waitForFunction(() => __app.audio.cooked, null, { timeout: 120000 });
  console.log('all sounds cooked', Date.now() - cookT, 'ms after load;', await p.evaluate(() => Object.keys(__app.audio.raw).length), 'sounds');
  console.log('before a key: ctx', await p.evaluate(() => __app.audio.ctx ? __app.audio.ctx.state : null));
  await p.keyboard.press('Shift');
  await run(0.5);
  console.log('after a key:', await p.evaluate(() => { const A = __app.audio; return { ctx: A.ctx.state, rate: A.ctx.sampleRate, bufs: Object.keys(A.bufs).length, music: !!A.music, amb: Object.keys(A.ambience.loops).filter(k => !k.endsWith('_pan')).length }; }));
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
  const music = () => p.evaluate(() => ({ want: __app.audio.music.want, mood: __app.audio.music.mood, st: __app.state, at: Math.round(__app.player.pos.x) + ',' + Math.round(__app.player.pos.z) }));
  // the title
  await run(3);
  console.log('title:', await music(), await listen('title', 4));
  // play: Sprig's doorstep in Mossbrook by day
  await p.evaluate(() => { localStorage.clear(); __app.setTime(10.5, true); __app.play(); });
  await run(5);
  console.log('Mossbrook by day:', await music(), await listen('village', 4));
  // the meadow by day (away from the village)
  await p.evaluate(() => { __app.player.place(420, 520, 0); });
  await run(5);
  console.log('meadow by day:', await music(), await listen('day', 4));
  // night
  await p.evaluate(() => { __app.setTime(23.5, true); });
  await run(5);
  console.log('meadow at night:', await music(), JSON.stringify(await p.evaluate(() => __app.audio.ambience.lv)));
  // the Gloom (the Wilted Glade, not healed)
  await p.evaluate(() => { __app.setTime(11, true); __app.player.place(-215, 745, 0); });
  await run(5);
  console.log('in the Gloom: corr', await p.evaluate(() => __app.era.corrAt(-215, 745).toFixed(2)), await music(), 'amb_gloom', await p.evaluate(() => __app.audio.ambience.lv.amb_gloom.toFixed(2)));
  // by the waterfall, by the lake
  await p.evaluate(() => { const F = __app.era.T.FALL; __app.player.place(F.x - 40, F.z + 10, 0); });
  await run(3);
  console.log('by the waterfall: fall', await p.evaluate(() => __app.audio.ambience.lv.amb_fall.toFixed(2)), 'water', await p.evaluate(() => __app.audio.ambience.lv.amb_water.toFixed(2)));
  // a fight: a Gloom creature after Sprig
  // (the camp in the Wilted Glade: its Gloomlings wake up and come for Sprig)
  await p.evaluate(() => { __app.player.place(-185, 780, 0); });
  await run(5);
  const fight = await p.evaluate(() => { const P = __app.player.pos, L = __app.combat.enemies.filter(e => e.alive && Math.hypot(e.pos.x - P.x, e.pos.z - P.z) < 45); return L.length + ' near, ' + L.filter(e => e.aggro).length + ' after Sprig'; });
  await run(1);
  console.log('a fight (' + fight + '):', await music(), await listen('combat', 4));
  await p.evaluate(() => { __app.player.place(420, 520, 0); __app.player.hp = __app.player.maxHp; });
  await run(7);
  console.log('away from the fight (6 s later):', await music());
  // the boss
  await p.evaluate(() => { __app.boss.awake = true; __app.audio.music.combatT = 0; });
  await run(5);
  console.log('the boss:', await music(), await listen('boss', 4));
  await p.evaluate(() => { __app.boss.awake = false; });
  // a film
  await p.evaluate(() => { __app.director = { film: true, mood: 'dark', update() {} }; __app.state = 'cine'; });
  await run(5);
  console.log('a dark film:', await music());
  await p.evaluate(() => { __app.director = null; __app.state = 'play'; });
  await run(4);
  console.log('after the film:', await music());
  // every event: which sounds it plays
  const ev = await p.evaluate(async () => {
    const A = __app.audio, B = __app.boss.pos; __app.player.place(B.x + 16, B.z, 0); for (let i = 0; i < 40; i++) __app.tick(1 / 60, false); const P = __app.player.pos, at = { x: P.x + 3, y: P.y, z: P.z };
    const calls = []; const orig = A.play.bind(A); A.play = (n, o) => { const r = orig(n, o); calls.push(n + (r ? '' : '(-)')); return r; };
    const E = [['swing', { kind: 'spin', power: 1 }], ['swing', { kind: 'air' }], ['whoosh', { kind: 'l1' }], ['whoosh', { kind: 'l3' }], ['hit', { crit: false }], ['hit', { crit: true, big: true }], ['kill', { pos: at }],
      ['step', { sprint: true }], ['jump'], ['land', { hard: true }], ['land'], ['dash'], ['glide'], ['slam', { hero: true }], ['slam', { pos: at }], ['special'], ['root', { i: 2 }], ['charge', { pos: at }], ['charged'], ['parry'], ['hurt'],
      ['drink'], ['amber', { n: 3 }], ['orb'], ['loot', { at }], ['seedFound'], ['seedDrop'], ['seedLand'], ['plantStart'], ['seedPlant'], ['rune', { i: 1 }], ['restore'], ['thornsWither'], ['rest'],
      ['questStart', { id: 'x' }], ['questDone', { id: 'x' }], ['questStep'], ['discover'], ['blip', { who: 'Rowan' }], ['uiClick'], ['uiTab'], ['journal', { open: true }], ['buy'], ['nope'], ['notReady'], ['splash'],
      ['steedStep', { gallop: true }], ['trample'], ['steedLeap'], ['steedLand', { hard: true }], ['steedSnort'], ['steedWinded'], ['steedCall'], ['steedArrive'], ['steedAppear'], ['mount'], ['dismount'], ['antlerSweepWind'], ['antlerSweep'],
      ['bossStir'], ['bossWake'], ['bossRoar', { phase: 3 }], ['bossWind'], ['bossCharge'], ['bossCrash'], ['bossSweep'], ['bossThorns'], ['thornBurst'], ['bossSkid'], ['bossBreak'], ['bossDown'], ['bossFreed'], ['purify'], ['crystalsBreak'],
      ['kingAppear'], ['heartTaken'], ['gloomBurst'], ['rift'], ['timeslip'], ['bladeWake'], ['anvil', { x: P.x + 4, z: P.z }], ['aggro', { pos: at }], ['pounce', { pos: at }], ['stun'], ['wake'], ['travel', { phase: 'go' }], ['travel', { phase: 'arrive' }], ['campCleared', { id: 'test-camp' }], ['pop'], ['thud']];
    const out = {};
    for (const [n, e] of E) { calls.length = 0; __app.bus.emit(n, e); out[n + (e ? JSON.stringify(e).slice(0, 14) : '')] = calls.join('+') || 'NONE'; await new Promise(r => setTimeout(r, 25)); }
    A.play = orig;
    return out;
  });
  const none = Object.entries(ev).filter(([k, v]) => v === 'NONE' || v.includes('(-)'));
  console.log('events:', Object.keys(ev).length, '; silent or not played:', JSON.stringify(none));
  // a big sound and the music stepping back
  await run(0.5);
  await p.evaluate(() => __app.audio.play('restore'));
  await run(0.4);
  console.log('music ducked under the restore:', await p.evaluate(() => __app.audio.duckG.gain.value.toFixed(2)));
  await run(5);
  console.log('and back:', await p.evaluate(() => __app.audio.duckG.gain.value.toFixed(2)));
  // the loudest sounds, one by one, on their own (music off)
  await p.evaluate(() => { __app.settings.music = 0; __app.applySettings(); const A = __app.audio; A.amb.gain.setTargetAtTime(0, A.ctx.currentTime, 0.05); A.ambSend.gain.setTargetAtTime(0, A.ctx.currentTime, 0.05); });
  await run(3.5);
  const loud = {};
  for (const n of ['hit', 'crit', 'slam', 'restore', 'roar', 'crash', 'gloomBurst', 'questDone', 'seedFound', 'click', 'step', 'swing']) {
    await p.evaluate(() => { __rec.L = []; __rec.on = true; });
    await p.evaluate((n) => __app.audio.play(n), n);
    await run(n === 'restore' || n === 'gloomBurst' ? 3 : 1.2);
    loud[n] = await p.evaluate(() => { __rec.on = false; return __level(); });
  }
  console.log('single sounds (rms dB / peak):', Object.entries(loud).map(([k, v]) => k + ' ' + v.rms + '/' + v.peak).join(', '));
  // the volume settings
  await p.evaluate(() => { __app.settings.volume = 0; __app.applySettings(); });
  await run(3.5);
  // (peak meters on the channels: they show what plays right now)
  await p.evaluate(() => {
    const A = __app.audio, ctx = A.ctx; window.__mx = {};
    for (const k of ['comp', 'sfx', 'amb', 'duckG', 'verbOut']) { const a = ctx.createAnalyser(); a.fftSize = 2048; A[k].connect(a); __mx[k] = a; }
    window.__watch = (ms) => new Promise(res => { const best = {}; const t0 = performance.now(); const f = () => { for (const k in __mx) { const d = new Float32Array(2048); __mx[k].getFloatTimeDomainData(d); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); best[k] = Math.max(best[k] || 0, +m.toFixed(4)); } if (performance.now() - t0 < ms) setTimeout(f, 20); else res(best); }; f(); });
  });
  const w0 = p.evaluate(() => __watch(1200)); await p.evaluate(() => __app.audio.play('crash')); await run(1.3);
  console.log('sound volume 0 -> crash (peaks):', JSON.stringify(await w0));
  await p.evaluate(() => { __app.settings.volume = 0.8; __app.settings.music = 0.6; __app.applySettings(); });
  // a hidden tab is quiet
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await sleep(300);
  const hid = await p.evaluate(() => __app.audio.ctx.state);
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  await sleep(300);
  console.log('hidden tab:', hid, '-> back:', await p.evaluate(() => __app.audio.ctx.state));
  // the opening film: its music (film, dark when the King comes, the title theme at the end)
  await p.evaluate(() => { localStorage.clear(); __app.prog.flags.intro = 0; __app.quests.prog = __app.quests.prog || {}; });
  const op = await p.evaluate(async () => { const m = await import('/games/time-tree/js/game/opening.js'); m.playOpening(__app, () => {}); return __app.director ? __app.director.mood : 'no film'; });
  await run(4);
  const m1 = await music();
  await p.evaluate(() => { const D = __app.director; for (let i = 0; i < 60 * 14; i++) __app.tick(1 / 60, false); return D.t; });
  await run(5);
  const m2 = await music();
  await p.evaluate(() => { for (let i = 0; i < 60 * 15; i++) __app.tick(1 / 60, false); });
  await run(4.5);
  const m3 = await music();
  console.log('opening film: starts', op, '->', JSON.stringify(m1), '; at the King', JSON.stringify(m2), '; at the end', JSON.stringify(m3));
  // a recording of the day music for a closer look (written to a .wav)
  await p.evaluate(() => { const D = __app.director; if (D) D.finish(true); __app.setTime(10.5, true); __app.player.place(420, 520, 0); });
  await run(6);
  await p.evaluate(() => { window.__keep = []; window.__keepOn = true; });
  await run(12);
  const pcm = await p.evaluate(() => { window.__keepOn = false; const a = [].concat(...window.__keep); return { sr: __app.audio.ctx.sampleRate, a: Array.from(a, v => Math.round(Math.max(-1, Math.min(1, v)) * 32767)) }; });
  const n = pcm.a.length, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(pcm.sr, 24); buf.writeUInt32LE(pcm.sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(pcm.a[i], 44 + i * 2);
  fs.writeFileSync(OUT + 'a_day.wav', buf);
  console.log('wrote a_day.wav', (n / pcm.sr).toFixed(1), 's');
  const E = errs();
  console.log(E.length ? 'ERRORS:\n' + E.join('\n') : 'no errors', '; total', ((Date.now() - t0) / 1000).toFixed(0), 's');
  await close();
})().catch(async e => { console.log('FAILED', e); await close(); process.exit(1); });
