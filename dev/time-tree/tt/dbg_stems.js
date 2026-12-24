// record the music alone and the land sounds alone, at a few places, to compare levels
const { open, ticks, close, OUT } = require('./lib');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let { p, errs } = await open({ query: '?q=low' });
  const run = async (sec) => { const end = Date.now() + sec * 1000; while (Date.now() < end) { await ticks(p, 3); await sleep(40); } };
  await p.waitForFunction(() => __app.audio.cooked, null, { timeout: 120000 });
  await p.keyboard.press('Shift');
  await run(0.5);
  await p.evaluate(() => {
    const A = __app.audio, ctx = A.ctx, sp = ctx.createScriptProcessor(4096, 2, 2); window.__keep = []; window.__keepOn = false;
    A.comp.connect(sp); sp.connect(ctx.destination);
    sp.onaudioprocess = (e) => { for (let c = 0; c < 2; c++) e.outputBuffer.getChannelData(c).fill(0); if (window.__keepOn) window.__keep.push(Array.from(e.inputBuffer.getChannelData(0))); };
  });
  const wav = async (name) => {
    const pcm = await p.evaluate(() => { window.__keepOn = false; const a = [].concat(...window.__keep); window.__keep = []; return { sr: __app.audio.ctx.sampleRate, a: Array.from(a, v => Math.round(Math.max(-1, Math.min(1, v)) * 32767)) }; });
    const n = pcm.a.length, buf = Buffer.alloc(44 + n * 2);
    buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(pcm.sr, 24); buf.writeUInt32LE(pcm.sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
    for (let i = 0; i < n; i++) buf.writeInt16LE(pcm.a[i], 44 + i * 2);
    fs.writeFileSync(OUT + name + '.wav', buf);
  };
  const stem = async (name, which, sec) => {
    await p.evaluate((w) => { const A = __app.audio, t = A.ctx.currentTime; const S = __app.settings; A.mus.gain.setTargetAtTime(w === 'amb' ? 0 : S.music * S.music * 1.3, t, 0.02); A.amb.gain.setTargetAtTime(w === 'mus' ? 0 : S.volume * S.volume * 0.6, t, 0.02); }, which);
    await run(0.4); await p.evaluate(() => { window.__keep = []; window.__keepOn = true; }); await run(sec); await wav(name);
  };
  await p.evaluate(() => { localStorage.clear(); __app.setTime(10.5, true); __app.play(); __app.player.place(420, 520, 0); });
  await run(5);
  console.log('meadow', JSON.stringify(await p.evaluate(() => __app.audio.ambience.lv)));
  await stem('s_meadow_mus', 'mus', 8); await stem('s_meadow_amb', 'amb', 8);
  await p.evaluate(() => { __app.player.place(-660, 560, 0); });
  await run(5);
  console.log('whisper', JSON.stringify(await p.evaluate(() => __app.audio.ambience.lv)));
  await stem('s_whisper_amb', 'amb', 8);
  await p.evaluate(() => { __app.setTime(23.5, true); __app.player.place(420, 520, 0); });
  await run(5);
  await stem('s_night_mus', 'mus', 8); await stem('s_night_amb', 'amb', 8);
  console.log(errs().join('\n') || 'no errors');
  await close();
})();
