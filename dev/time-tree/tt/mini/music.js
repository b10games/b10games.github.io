// the music as a picture: node mini/music.js <mood>[,…] [bars]   (rendered with the real engine, faster than it plays; how loud each bar is, and out/mus_<TAG>.png)
//   TT_ROOT=… TAG=a   PASS=1: from the second time round (bar 16)
const { openArena } = require('./arena.js'); const fs = require('fs'); const { execSync } = require('child_process');
(async () => {
  const moods = (process.argv[2] || 'evening').split(','), bars = +(process.argv[3] || 8), TAG = process.env.TAG || 'a', from = +(process.env.PASS || 0) * 16;
  const { p, errs, close } = await openArena({ w: 200, h: 120, q: 'low', shadows: false });
  await p.evaluate(async () => {
    const O = window.OfflineAudioContext; window.__sec = 5; window.AudioContext = function () { return new O(1, 32000 * window.__sec, 32000); };
    const { AudioSys } = await import('/games/time-tree/js/audio/audio.js'); const A = window.A; A.settings = { volume: 0.8, music: 0.6 }; A.sky = { night: 0 }; const S = window.S = new AudioSys(A), t0 = performance.now(); while (!S.cooked && performance.now() - t0 < 90000) await new Promise(r => setTimeout(r, 100)); S.cooked = false; S.need('end'); while (!S.cooked && performance.now() - t0 < 120000) await new Promise(r => setTimeout(r, 100)); window.__raw = Object.assign({}, S.raw);
  });
  const names = [];
  for (const m of moods) {
    const r = await p.evaluate(async ([m, bars, from]) => {
      const S = window.S; window.__sec = 90; S.ctx = null; S.bufs = {}; S.raw = {}; for (const n in window.__raw) if (n.startsWith('i_')) S.raw[n] = window.__raw[n]; S.start(); const M = S.music; M.mood = null; M.setMood(m, 0.03); M.want = m; let t = 0.1; const bpm = M.bpm; let b0 = null; const src = (await import('/games/time-tree/js/audio/audio.js')).MOODS; if (src) M.bpm = src[m].bpm;
      for (let b = from; b < from + bars; b++) for (let s = 0; s < 16; s++) { if (s === 0 && M.level) for (const p in M.parts) M.parts[p].gain.setTargetAtTime(M.level(p, b), t, b === from ? 0.03 : 60 / M.bpm * 1.3); M.tick(t, s, b); t += 60 / M.bpm / 4; if (t > 88) break; }
      const buf = await S.ctx.startRendering(), x = buf.getChannelData(0).slice(0, Math.min(buf.length, Math.round((t + 1) * 32000))), bl = Math.round(32000 * 240 / M.bpm), L = []; let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i + bl <= x.length; i += bl) { let e = 0; for (let j = i; j < i + bl; j++) e += x[j] * x[j]; L.push(+Math.sqrt(e / bl).toFixed(3)); }
      let s = ''; const u = new Uint8Array(x.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return { bpm: M.bpm, pk: +pk.toFixed(2), L, d: btoa(s) };
    }, [m, bars, from]);
    fs.writeFileSync(__dirname + '/../out/snd_mus_' + m + '.f32', Buffer.from(r.d, 'base64')); names.push('mus_' + m); console.log(m.padEnd(13), 'bpm', r.bpm, 'peak', r.pk, 'loud per bar', r.L.join(' '));
  }
  console.log('errors', JSON.stringify(errs).slice(0, 500)); await close(); execSync(`python3 spec.py mus_${TAG}.png ${names.join(' ')}`, { cwd: __dirname + '/..' });
})().catch(e => { console.log('FAILED', e.message, e.stack); process.exit(1); });
