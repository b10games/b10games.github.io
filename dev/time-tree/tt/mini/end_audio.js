// every event of the Last Evening with the real sound engine: which sounds each one plays, and whether they exist
const { openArena } = require('./arena.js');
(async () => {
  const { p, errs, close } = await openArena({ w: 320, h: 200, q: 'low', shadows: false });
  const r = await p.evaluate(async () => {
    const { AudioSys } = await import('/games/time-tree/js/audio/audio.js'), K = await import('/games/time-tree/js/audio/kitchen.js'), k = await import('/games/time-tree/js/audio/end_audio.js');
    const A = window.A; A.settings = { volume: 0.5, music: 0.3 }; A.sky = { night: 0 }; const S = A.audio = new AudioSys(A); S.start(); try { await Promise.race([S.ctx.resume(), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
    const wait = ms => new Promise(r => setTimeout(r, ms)), t0 = performance.now(); while (!S.cooked && performance.now() - t0 < 60000) await wait(100); const cooked = Math.round(performance.now() - t0), before = Object.keys(S.bufs).length, t1 = performance.now();
    S.cooked = false; A.prog.flags.lastOpen = 1; A.era = Object.assign(Object.create(A.era), { id: 'end' }); S.update(1.1); while (!S.cooked && performance.now() - t1 < 60000) await wait(100); const late = Math.round(performance.now() - t1), after = Object.keys(S.bufs).length;
    let now = [], miss = new Set(); const play = S.play.bind(S); S.play = (n, o) => { now.push(n + (o && o.pitch ? (o.pitch > 0 ? '+' : '') + (+o.pitch).toFixed(1) : '') + (o && o.v !== undefined ? '#' + o.v : '')); if (!S.bufs[n]) miss.add(n); return play(n, o); };
    const P = { x: 2, y: 1, z: 198 }, out = [], go = async (ev, e) => { now = []; A.bus.emit(ev, e); await wait(12); out.push(ev + (e && (e.s || e.k !== undefined) ? ':' + (e.s ?? e.k) : '') + ' → ' + (now.length > 5 ? now.slice(0, 3).join(' ') + ' … ×' + now.length : now.join(' ') || '(nothing)')); };
    for (const s of ['dive', 'hot', 'spike', 'up', 'write', 'line', 'written', 'cut', 'shake', 'free', 'down', 'slosh', 'pour', 'splash', 'lob', 'crouch', 'stamp', 'clump', 'crack', 'emerge']) await go('ink', { s, p: P, k: 1 });
    await go('inkRise', { p: P }); await go('inkWave', { i: 1, n: 2 }); await go('inkWon', {}); await go('inkBack', { p: P }); await go('letGo', {}); await go('momentGo', {}); await go('toLight', { ...P, big: true }); await go('toLight', { ...P }); await go('pagesFly', {}); for (const k of [0, 1, 2, 3]) await go('kingSays', { k });
    await go('keptGo', { p: P }); await go('keptCount', { n: 3 }); for (const s of ['thud0', 'thud1', 'thud2', 'pop', 'blow', 'fwip', 'yay', 'chomp', 'paws', 'shake', 'tok', 'tick', 'clack', 'bark', 'bark2', 'dong0', 'dong5', 'crash', 'drops', 'plunge', 'wind', 'chimes', 'melt', 'zap', 'thunder', 'boomSoft', 'oooh', 'crackle']) await go('keptSound', { s, p: P });
    await go('birdLaid', {}); await go('birdFly', {}); await go('edge', {}); await go('wade', { x: 0, z: 200, k: 0.6 }); for (const s of ['pull', 'tug', 'turn', 'open']) await go('lastDoor', { s, i: 1, p: P });
    await go('flour', P); await go('sneeze', P); await go('laughs', { p: P, n: 9 }); await go('laughs', { p: P, n: 1 }); await go('windBack', P); await go('hatLands', P); await go('baa', P); await go('pieLands', P); await go('rainOn', {}); await go('drops', { p: P, n: 2 }); await go('flowers', P); await go('yes', P); await go('panClang', P); await go('puddle', P);
    const M = S.music, moods = []; for (const done of [0, 1]) { A.prog.end = { done }; A.combat.enemies.length = 0; M.combatT = 0; moods.push(M.pick()); } A.state = 'play'; A.spawn('gloomling', A.player.pos.x, A.player.pos.z + 3, { hp: 99 }); A.combat.enemies[0].aggro = true; moods.push(M.pick());
    const used = new Set(out.join(' ').match(/[a-zA-Z]+/g)), never = Object.keys(k.END_MIX).filter(n => !used.has(n)); return { state: S.ctx.state, cooked, late, before, after, miss: [...miss], moods, never, noMix: K.LATER.end.filter(n => !n.startsWith('i_') && !(n in k.END_MIX)), out, errs: A.errs };
  });
  console.log(r.out.join('\n')); delete r.out; console.log(JSON.stringify(r)); console.log('errors', JSON.stringify(errs).slice(0, 600)); await close();
})().catch(e => { console.log('FAILED', e.message); process.exit(1); });
