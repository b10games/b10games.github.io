// every weapon with the real sound engine: which sounds each one plays, sounds that are missing, exceptions
const { openArena } = require('./arena.js');
(async () => {
  const { p, errs, close } = await openArena({ w: 320, h: 200, q: 'low', shadows: false });
  const r = await p.evaluate(async () => {
    const { AudioSys } = await import('/games/time-tree/js/audio/audio.js'), K = await import('/games/time-tree/js/audio/kitchen.js');
    const A = window.A; A.settings = { volume: 0.5, music: 0.3 }; A.sky = { night: 0 }; const S = A.audio = new AudioSys(A); S.start(); try { await Promise.race([S.ctx.resume(), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
    const t0 = performance.now(); while (!S.cooked && performance.now() - t0 < 60000) await new Promise(r => setTimeout(r, 100)); const cooked = Math.round(performance.now() - t0);
    let now = new Map(), miss = new Set(), top = 0; const play = S.play.bind(S); S.play = (n, o) => { now.set(n, (now.get(n) || 0) + 1); if (!S.bufs[n]) miss.add(n); const x = play(n, o); top = Math.max(top, Object.values(S.live).reduce((a, L) => a + L.length, 0)); return x; };
    const out = {}, wait = (ms) => new Promise(r => setTimeout(r, ms)); const run = async (n) => { for (let i = 0; i < n; i += 10) { A.step(10); await wait(4); } };
    for (const id of A.ARM_IDS) {
      A.reset(); A.give(id, 3, []); now = new Map(); A.combat.enemies.length = 0; for (const [x, z] of [[0, 3], [-1.6, 3.4], [1.8, 4]]) A.spawn('gloomling', x, z, { hp: 5000, still: true });
      for (let i = 0; i < 6; i++) { A.click(0); await run(24); } A.hold(2, true); await run(70); A.hold(2, false); await run(70); const c = [...now]; now = new Map();
      A.combat.cds = {}; A.key('KeyQ', true); await run(10); A.key('KeyQ', false); await run(280); if (['cinderbriar', 'neonfangs', 'bassline', 'secondhand'].includes(id)) { A.key('KeyQ', true); await run(4); A.key('KeyQ', false); await run(120); }
      const f = (L) => [...L].sort((a, b) => b[1] - a[1]).map(([n, k]) => n + (k > 1 ? '×' + k : '')).join(' '); out[id] = f(c) + '\n      Q: ' + f(now);
    }
    A.combat.clear(); return { state: S.ctx.state, cooked, names: K.NAMES.length, left: Object.keys(S.raw).length, miss: [...miss], top, still: [S.stillM.gain.value], out, errs: A.errs };
  });
  for (const id in r.out) console.log(id.padEnd(13), r.out[id]); delete r.out; console.log(JSON.stringify(r)); console.log('errors', JSON.stringify(errs).slice(0, 600)); await close();
})().catch(e => { console.log('FAILED', e.message); process.exit(1); });
