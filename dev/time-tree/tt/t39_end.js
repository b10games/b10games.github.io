// The end of the story in the whole game: node t39_end.js <ribbon|page|skip>[,…]
//   ribbon: he is on his knees, E, the film, somebody small, a talk with him, the game closed and opened again
//   page: the last page is turned, goodbye, the first sunset, and on the way home (all of it without a key)
//   skip: Escape in every film, and closed and opened again in the middle of it
const { open, ticks, close } = require('./lib.js'), cp = require('child_process'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const which = (process.argv[2] || 'ribbon').split(','), EV = +(process.env.EVERY || 6);
const save = (small) => { const s = JSON.parse(cp.execFileSync('node', [__dirname + '/endsave.js', 'end', JSON.stringify({ moss: 1, kite: 1, rain: 1, king: 3, friends: 1, ...(small ? { small: 1 } : {}) }), '{}']).toString()); s.quests.evening = { step: 2, done: false, t: 5 }; s.track = 'evening'; delete s.end.done; s.flags.kingDown = 1; delete s.flags.homecoming; return JSON.stringify(s); };
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=' + (process.env.Q || 'medium'), init: s => { if (!sessionStorage.getItem('t39')) { sessionStorage.setItem('t39', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: save(which[0] === 'page') });
  const H = require('./help')(p, { pre: 'ed_' }), ev = (f, a) => p.evaluate(f, a); console.log(which.join(','), 'loaded in', loadMs, 'ms');
  const S = () => ev(() => { const A = __app, P = A.player, B = A.eras.end && A.eras.end.sys && A.eras.end.sys.boss, D = A.director, c = document.getElementById('caption'); return { era: A.era.id, state: A.state, king: B && B.state, film: D ? +(D.t || 0).toFixed(1) : null, total: D ? D.total || 0 : 0, mood: D ? D.mood || '' : '', cap: c.classList.contains('on') ? c.textContent : '', end: JSON.stringify(A.prog.end), homing: !!A.homing, P: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)), lock: P.lock, vis: P.rig.root.visible, h: +(A.sky.hold ?? A.sky.time).toFixed(2), orin: B && B.end && B.end.O ? B.end.O.rig.root.visible : null }; });
  const say = async t => console.log('  ', t, JSON.stringify(await S()));
  const prep = async () => { await ev(() => __app.play()); await H.hook(['questStart', 'questStep', 'questDone', 'homecoming', 'kingOver']); await H.settle(3); };
  const stage = async (s) => { if (s) await ev(s => { localStorage.setItem('tt_save_v1', s); }, s); await ev(() => { __app.save = () => {}; }); await p.reload(); await p.waitForFunction(() => window.__app && window.__app.ready, null, { timeout: 240000 }); await prep(); };
  // look on until "over" says so, a picture every EV seconds
  const watch = async (name, over, max) => {
    let sec = 0, snap = 1.2, films = [], last = null, cap = '', words = 0, gap = 0; const t0 = Date.now();
    for (; sec < max; sec += 0.2) {
      const s = await S(); if (over(s, sec)) break; const key = s.mood + ' ' + s.total; if (s.film !== null) { if (key !== last || s.film < films[films.length - 1].t - 1) { films.push({ key, t: 0, at: +sec.toFixed(1) }); last = key; } films[films.length - 1].t = s.film; } else gap += 0.2;
      if (s.cap && s.cap !== cap) { cap = s.cap; words++; if (process.env.WORDS) console.log('    ', sec.toFixed(1), cap); } if (sec >= snap) { snap += EV; await H.snap(name + '_' + String(Math.round(sec)).padStart(3, '0')); }
      await ticks(p, 12); if (Math.round(sec * 5) % 25 === 0) await sleep(3);
    }
    console.log('   films', films.map(f => f.at + 's ' + f.key + ' (' + f.t + ')').join(' | '), '\n   length', sec.toFixed(1), 's, without a film', gap.toFixed(1), 's, captions', words, ', took', ((Date.now() - t0) / 1000).toFixed(0), 's |', await H.evs());
  };
  const near = async (f, d = 2.2) => { const q = await ev(f); await H.place(q[0], q[1], q[2]); await H.run(0.5); };
  const toKing = () => near(() => { const b = __app.boss.pos; return [b.x + 0.4, b.z + 3.4, Math.PI]; }), toOrin = () => near(() => { const o = __app.boss.end.O.pos; return [o.x + 0.3, o.z + 2, Math.PI]; }), toBook = () => near(() => { const E = __app.boss.end, a = E.bk(0, 0, 1.0), b = E.bk(0, 0, 0); return [a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z)]; });
  const skip = async (over, max = 40) => { let n = 0; for (let i = 0; i < max * 5; i++) { const s = await S(); if (over(s)) return n; if (s.film !== null && s.film > 1.35) { await H.key('Escape'); n++; } await ticks(p, 12); await sleep(4); } return -1; };
  await prep(); let first = true;
  for (const w of which) {
    if (!first) await stage(save(w === 'page')); first = false; console.log('==', w); console.log('   track', await H.track(), '| marker', JSON.stringify(await ev(() => __app.quests.target())));
    if (w === 'ribbon') {
      await toKing(); await say('in front of him'); console.log('   prompt', await H.prompt()); await H.snap('knees', 80); await H.key('KeyE'); await ticks(p, 6); await watch('rib', (s, t) => t > 1 && s.film === null, 90); await say('somebody small'); console.log('   track', await H.track(), '| marker', JSON.stringify(await ev(() => __app.quests.target()))); await H.run(1); await H.snap('small', 80);
      const a = await H.where(); await H.hold('KeyW', true); await H.run(0.6); await H.hold('KeyW', false); const b = await H.where(); console.log('   walks', Math.hypot(b[0] - a[0], b[2] - a[2]).toFixed(1), 'm'); for (let k = 0; k < 4; k++) { await toOrin(); if (!k) { console.log('   prompt', await H.prompt()); } await H.key('KeyE'); await ticks(p, 30); if (!k) await H.snap('talk', 80); const seen = []; console.log('  ', await H.through([k], seen), '|', seen.join(' / ').slice(0, 260)); await H.run(0.3); }
      await H.key('KeyM'); await H.run(0.4); await H.snap('map', 300); await H.key('KeyM'); await H.run(0.3); await ev(() => __app.save()); await stage(); await say('opened again'); await toOrin(); console.log('   prompt', await H.prompt(), '| track', await H.track()); await H.snap('small2', 80); await toBook(); console.log('   prompt', await H.prompt()); await H.snap('book', 80);
    }
    if (w === 'page') {
      await toBook(); console.log('   prompt', await H.prompt()); await H.key('KeyE'); await ticks(p, 6); await watch('page', (s, t) => s.homing || (t > 3 && s.film === null), 260); await say('on the way home'); await H.run(1.5, true); await H.snap('home', 60); await say('falling'); console.log('   saved', await ev(() => { const s = JSON.parse(localStorage.getItem('tt_save_v1')); return JSON.stringify({ end: s.end, era: s.era, evening: s.quests.evening, hc: s.flags.homecoming || 0 }); }));
    }
    if (w === 'skip') {
      await toKing(); await H.key('KeyE'); await ticks(p, 10); console.log('   ribbon: Escape', await skip(s => s.king === 'small'), 'times'); await say('small'); await H.run(1); await H.snap('sk_small', 60); await toBook(); await H.key('KeyE'); await ticks(p, 10); await H.run(4); await stage(); await say('closed in the middle of the last page, opened again'); await H.snap('sk_again', 60);
      await toBook(); await H.key('KeyE'); await ticks(p, 10); console.log('   page, goodbye, sunset: Escape', await skip(s => s.homing), 'times'); await say('home'); await H.run(1); await H.snap('sk_home', 60); await stage(); await H.run(1.5); await say('closed on the way home, opened again'); await H.snap('sk_home2', 60);
    }
  }
  console.log('errors', errs().length, JSON.stringify(errs().slice(0, 6))); await close(); process.exit(errs().length ? 1 : 0);
})().catch(async e => { console.log('FAILED', e.message, (e.stack || '').split('\n').slice(1, 4).join('\n')); try { await close(); } catch {} process.exit(1); });
