// The way home in the whole game: node t38_home.js <0|1|2|3|4|skip|reload|plain>[,…]
//   0 … 4: that part (the fall, the first morning, the Heart home, the city, Lantern Night) from its beginning to its end, without a finger on the keys
//   skip: Escape in every film, and then the evening is Sprig's   reload: the game is closed on the way and goes on with the same part
//   plain: Lantern Night for somebody who never met Nimbus and has not freed the stag, everything skipped but the picture
const { open, ticks, close } = require('./lib.js'), cp = require('child_process'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const which = (process.argv[2] || '0').split(','), EV = +(process.env.EVERY || 9);
const save = (k, era = 'forest', flags = {}) => cp.execFileSync('node', [__dirname + '/endsave.js', k === 0 ? 'end' : era, JSON.stringify({ moss: 1, kite: 1, rain: 1, king: 3, friends: 1, done: 1, ...(k ? { home: k } : {}) }), JSON.stringify(flags)]).toString();
const START = { 0: [0], 1: [1], 2: [2], 3: [3], 4: [4, 'forest', { nimbus: 1 }], skip: [0, 'end', { nimbus: 1 }], reload: [2], plain: [4, 'forest', { gloamhorn: 0, glimbond: 0 }] };
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=' + (process.env.Q || 'medium'), init: s => { if (!sessionStorage.getItem('t38')) { sessionStorage.setItem('t38', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: save(...START[which[0]]) });
  const H = require('./help')(p, { pre: 'hm_' }), ev = (f, a) => p.evaluate(f, a); console.log(which.join(','), 'loaded in', loadMs, 'ms');
  const S = () => ev(() => { const A = __app, P = A.player, D = A.director, c = document.getElementById('caption'); return { home: A.prog.end.home ?? null, homing: !!A.homing, era: A.era.id, state: A.state, film: D ? +(D.t || 0).toFixed(1) : null, total: D ? D.total || 0 : 0, mood: D ? D.mood || '' : '', cap: c.classList.contains('on') ? c.textContent : '', h: +(A.sky.hold ?? A.sky.time).toFixed(2), P: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)), lock: P.lock, vis: P.rig.root.visible, tun: !!A.tunnelView }; });
  const prep = async () => { await ev(() => __app.play()); for (let i = 0; i < 60 && !(await ev(() => !!__app.homing)); i++) await ticks(p, 2); await H.hook(['homecoming', 'photo', 'lanternsAll', 'goldWave', 'cityHeart', 'questStart', 'questDone', 'travel']); };
  // go on until this part is over
  const watch = async (name, from, max) => {
    let sec = 0, snap = 1.5, films = [], last = null, cap = '', gap = 0, words = 0, t0 = Date.now();
    for (; sec < max; sec += 0.2) {
      const s = await S(); if (!s.homing && sec > 1) { console.log('   over', JSON.stringify(s)); break; } if (s.home !== null && s.home !== from) { console.log('   next part', s.home); break; }
      const key = s.mood + ' ' + s.total; if (s.film !== null && (key !== last || (films.length && s.film < films[films.length - 1].t - 1))) { films.push({ key, t: 0, at: +sec.toFixed(1) }); last = key; } if (films.length) films[films.length - 1].t = s.film ?? films[films.length - 1].t; if (s.film === null) gap += 0.2;
      if (s.cap && s.cap !== cap) { cap = s.cap; words++; if (process.env.WORDS) console.log('    ', sec.toFixed(1), cap); } if (sec >= snap) { snap += EV; await H.snap(name + '_' + String(Math.round(sec)).padStart(3, '0')); }
      await ticks(p, 12); if (Math.round(sec * 5) % 25 === 0) await sleep(3);
    }
    console.log('   films', films.map(f => f.at + 's ' + f.key + ' (' + f.t + ')').join(' | '), '\n   length', sec.toFixed(1), 's, without a film', gap.toFixed(1), 's, captions', words, ', took', ((Date.now() - t0) / 1000).toFixed(0), 's', '\n  ', await H.evs());
  };
  const reload = async (s) => { if (s) await ev(s => { localStorage.setItem('tt_save_v1', s); }, s); await ev(() => { __app.save = () => {}; }); await p.reload(); await p.waitForFunction(() => window.__app && window.__app.ready, null, { timeout: 240000 }); await prep(); };
  const skip = async (until, max = 60) => { let n = 0; for (let i = 0; i < max * 5; i++) { const s = await S(); if (!s.homing || (until !== undefined && s.home === until)) return n; if (s.film !== null && s.film > 1.35 && s.cap !== undefined) { await H.key('Escape'); n++; } await ticks(p, 12); await sleep(4); } return -1; };
  const freeNow = async (name) => { await H.run(1.2); console.log('   free', JSON.stringify(await S())); await H.snap(name); const a = await H.where(); await H.hold('KeyW', true); await H.run(1.2); await H.hold('KeyW', false); const b = await H.where(); console.log('   walks', Math.hypot(b[0] - a[0], b[2] - a[2]).toFixed(1), 'm |', await ev(() => { const Y = __app.party; return JSON.stringify({ party: !!Y && Y.on, n: Y && Y.list.length, nim: !!(Y && Y.nim), stag: !!(Y && Y.stag), hc: __app.prog.flags.homecoming, home: __app.prog.end.home ?? null, end: __app.prog.end.morning || 0, title: document.getElementById('credits') ? 1 : 0, last: (document.getElementById('lastTitle') || { className: '-' }).className, bars: document.getElementById('bars').className, hud: __app.hud.root.className, dim: __app.eras.forest.dim }); }), '|', await H.banner()); };
  await prep(); let first = true;
  for (const w of which) {
    if (!first) await reload(save(...START[w])); first = false; console.log('==', w);
    if ('01234'.includes(w)) { await watch('p' + w, +w, 420); if (w === '4') await freeNow('p4_free'); }
    if (w === 'skip') { const t0 = Date.now(); let n = 0; for (let k = 1; k <= 5; k++) { const m = await skip(k); n += m; const s = await S(); console.log('   to part', k, 'with', m, 'times Escape', JSON.stringify(s)); if (!s.homing || m < 0) break; } console.log('   all skipped:', n, 'times,', ((Date.now() - t0) / 1000).toFixed(0), 's'); await freeNow('skip_free'); await H.run(9); console.log('   ', await H.banner(), '|', await H.track()); }
    if (w === 'reload') { await ticks(p, 60 * 5); console.log('   ', JSON.stringify(await S())); await reload(); await ticks(p, 90); console.log('    opened again', JSON.stringify(await S())); await H.snap('rel1'); await skip(3); await ticks(p, 30); console.log('    skipped', JSON.stringify(await S())); await reload(); await ticks(p, 90); console.log('    opened again', JSON.stringify(await S())); await H.snap('rel2'); }
    if (w === 'plain') { for (let i = 0; i < 400; i++) { const s = await S(); if (s.mood === 'curtain') break; if (s.film > 1.35) await H.key('Escape'); await ticks(p, 12); await sleep(4); } for (let i = 0; i < 700; i++) { const t = (await S()).film; if (t === null || t > 71.2) break; await ticks(p, 12); } await H.run(1); await H.snap('plain1'); await H.run(2.5); await H.snap('plain2'); await skip(undefined); await freeNow('plain_free'); }
  }
  console.log('errors', errs().length, JSON.stringify(errs().slice(0, 6))); await close(); process.exit(errs().length ? 1 : 0);
})().catch(async e => { console.log('FAILED', e.message, (e.stack || '').split('\n').slice(1, 4).join('\n')); try { await close(); } catch {} process.exit(1); });
