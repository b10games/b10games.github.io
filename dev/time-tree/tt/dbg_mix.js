const { open, ticks, close } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let { p, errs } = await open({ query: '?q=low' });
  const run = async (sec) => { const end = Date.now() + sec * 1000; while (Date.now() < end) { await ticks(p, 3); await sleep(40); } };
  await p.waitForFunction(() => __app.audio.cooked, null, { timeout: 120000 });
  await p.keyboard.press('Shift');
  await p.evaluate(() => { localStorage.clear(); __app.setTime(10.5, true); __app.play(); });
  for (let i = 0; i < 6; i++) { await run(0.5); console.log(i, await p.evaluate(() => { const P = __app.player.pos; return [__app.state, P.x.toFixed(0), P.z.toFixed(0), __app.audio.music.want].join(' '); })); }
  await p.evaluate(() => { __app.player.place(420, 520, 0); });
  for (let i = 0; i < 6; i++) { await run(0.5); console.log('placed', i, await p.evaluate(() => { const P = __app.player.pos; return [__app.state, P.x.toFixed(0), P.z.toFixed(0), __app.audio.music.want, __app.player.mode].join(' '); })); }
  await p.evaluate(() => { __app.player.place(-185, 780, 0); });
  for (let i = 0; i < 8; i++) { await run(0.7); console.log('camp', i, await p.evaluate(() => { const P = __app.player.pos, L = __app.combat.enemies.filter(e => e.alive && Math.hypot(e.pos.x - P.x, e.pos.z - P.z) < 60); return [__app.state, P.x.toFixed(0), P.z.toFixed(0), L.map(e => (e.state || '?') + ':' + (e.aggro ? 'A' : '-') + ':' + Math.hypot(e.pos.x - P.x, e.pos.z - P.z).toFixed(0)).join(','), __app.audio.music.want].join(' '); })); }
  // volume 0: which buses still carry sound
  await p.evaluate(() => { __app.settings.volume = 0; __app.settings.music = 0; __app.applySettings(); });
  await run(1);
  console.log(await p.evaluate(() => { const A = __app.audio, o = {}; for (const k of ['out', 'sfx', 'amb', 'mus', 'duckG', 'verbIn', 'verbOut', 'sfxSend', 'ambSend', 'musVerb']) o[k] = +A[k].gain.value.toFixed(3); return JSON.stringify(o); }));
  await p.evaluate(() => { const A = __app.audio, ctx = A.ctx; const an = ctx.createAnalyser(); an.fftSize = 2048; window.__an = an; A.comp.connect(an); for (const k of ['sfx', 'amb', 'mus', 'verbOut', 'sfxSend', 'ambSend', 'musVerb']) { const a = ctx.createAnalyser(); a.fftSize = 2048; A[k].connect(a); window['__an_' + k] = a; } });
  await p.evaluate(() => __app.audio.play('crash'));
  await run(0.4);
  console.log(await p.evaluate(() => { const r = (a) => { const d = new Float32Array(2048); a.getFloatTimeDomainData(d); let s = 0; for (const v of d) s += v * v; return +(10 * Math.log10(s / 2048 + 1e-12)).toFixed(1); }; const o = { comp: r(__an) }; for (const k of ['sfx', 'amb', 'mus', 'verbOut', 'sfxSend', 'ambSend', 'musVerb']) o[k] = r(window['__an_' + k]); return JSON.stringify(o); }));
  console.log(errs().join('\n') || 'no errors');
  await close();
})();
