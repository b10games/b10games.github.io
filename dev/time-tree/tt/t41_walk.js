// Somebody who plays the story by themselves and only follows the marker (keys and camera, no teleporting):
//   node t41_walk.js [from] [until quest] [max minutes of play]       from = new | a save file
//   Writes down for every step how long it took, how far it was, and every place where they could not get on.
const { open, ticks, close, OUT } = require('./lib.js'), fs = require('fs'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const [from = 'new', until = 'door', maxMin = '40'] = process.argv.slice(2);
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=low', w: 960, h: 540, init: s => { if (!sessionStorage.getItem('t41')) { sessionStorage.setItem('t41', 1); if (s) localStorage.setItem('tt_save_v1', s); else localStorage.removeItem('tt_save_v1'); } }, initArg: from === 'new' ? null : fs.readFileSync(from, 'utf8') });
  if (process.env.GOD) await p.evaluate(() => { window.__GOD = 1; });
  const H = require('./help')(p, { pre: 'wk_' }), ev = (f, a) => p.evaluate(f, a); console.log('loaded in', loadMs, 'ms');
  await ev(() => {
    const A = __app, W = window.__walk = { t: 0, log: [], step: '', t0: 0, d0: 0, dist: 0, last: null, stuck: [], ko: 0, mode: '', sideT: 0, side: 0, slow: 0, talkN: 0, eT: 0, hurt: 0, hp: 100, near: 1e9, nearT: 0, help: 0 };
    const key = (c, on) => { if (on) { if (!A.input.down.has(c)) A.key(c, true); } else if (A.input.down.has(c)) A.key(c, false); }, tap = c => { A.key(c, true); W.taps.push(c); };
    W.taps = []; const T = { x: 0, z: 0 };
    const prompt = () => { const e = document.getElementById('hPrompt'); return e.classList.contains('hidden') ? '' : e.textContent; };
    // eyes: how far is the way in a direction free (walls, trunks, steep slopes, water)? A step of up to 1.7 m can be jumped.
    const near = [], fl = [], solid = (x, y, z) => { const E = A.era; near.length = 0; for (const c of E.cols.near(x, z, near)) if (E.cols.push(c, x, z, 0.42, y + 0.35, y + 1.1)) return true; if (E.flora) { fl.length = 0; const F = E.flora.collidersNear(x, z, fl); for (let q = 0; q < F.length; q += 5) if (F[q + 3] > y + 0.35 && Math.hypot(F[q] - x, F[q + 1] - z) < F[q + 2] + 0.42) return true; } return false; };
    W.far = (yaw, max) => { const P = A.player, E = A.era, sx = -Math.sin(yaw), sz = -Math.cos(yaw); let y = P.pos.y; for (let d = 0.6; d <= max; d += 0.6) { const x = P.pos.x + sx * d, z = P.pos.z + sz * d, g = P.groundHeight(x, z, y + 1.75); if (g - y > 1.72 || (E.id === 'sky' ? y - g > 1.25 : y - g > 3.5 && d < 3)) return d; if (solid(x, g, z)) return d; const w = E.waterAt ? E.waterAt(x, z) : -1e9; if (w > g + 1.4 && !W.swim) return d; y = g; } return max; };
    // the direction closest to the wanted one that is free; going round something keeps to one side of it, and changes over when that leads nowhere
    W.way = (yaw, gd) => {
      const see = Math.min(5.4, gd); if (W.far(yaw, see) >= see - 0.01 && W.t > (W.keep || 0)) { W.rs = 0; return yaw; }
      if (!W.rs) { const l = [1, -1].map(s => { for (let o = 0.3; o < 2.7; o += 0.3) if (W.far(yaw + s * o, see) >= see - 0.01) return o; return 9; }); W.rs = l[0] <= l[1] ? 1 : -1; W.rT = W.t; W.rN = W.near; W.long = 12; }
      if (W.t - W.rT > W.long) { if (W.near > W.rN - 4) { W.rs = -W.rs; W.long = Math.min(60, W.long * 1.8); } W.rT = W.t; W.rN = W.near; }
      for (let o = 0; o < 3; o += 0.2) if (W.far(yaw + W.rs * o, see) >= see - 0.01) { if (o > 0.1) W.keep = W.t + 0.5; return yaw + W.rs * o; }
      for (let o = 0; o < 3.1; o += 0.3) if (W.far(yaw + W.rs * o, 1.9) > 1.7) return yaw + W.rs * o;
      return yaw;
    };
    // the Sky Isles: he goes where the marker leads him, over stones, into the rising air and down again under the leaf
    { const hm = A.hud.marker.bind(A.hud); A.hud.marker = (t, c) => { W.mark = t; hm(t, c); }; }
    // away from the middle of the isle he stands on
    W.out = (go) => { const g = A.era.guide, e = g.plan && g.plan[0]; return e ? Math.atan2(-(e.x1 - A.player.pos.x), -(e.z1 - A.player.pos.z)) : A.cam.yaw; };
    W.falls = []; W.sky = (go, gd) => {
      const P = A.player, k = go[4], dx = go[0] - P.pos.x, dz = go[1] - P.pos.z, yaw = Math.atan2(-dx, -dz), sx = -Math.sin(yaw), sz = -Math.cos(yaw);
      if (P.ground || P.mode === 'swim') {
        W.dbl = false; W.leap = false; W.drop = false; if (k === 'bridge' || k === 'walk' || k === 'land' || k === 'edge' && gd > 2.5) { if (P.ground && W.leaf) { key('Space', false); W.leaf = false; } return false; } key('Space', false); W.leaf = false;
        let edge = 9; for (let d = 0.6; d <= 4.6; d += 0.4) { const g = P.groundHeight(P.pos.x + sx * d, P.pos.z + sz * d, P.pos.y + 1.2); if (P.pos.y - g > 2.6) { edge = d; break; } }
        if (edge > 4.6 && k !== 'edge') return false; if (go[3] === 'Catch your breath') { for (const c of ['KeyW', 'ShiftLeft']) key(c, false); return true; } A.cam.yaw = k === 'edge' ? W.out(go) : yaw; key('KeyW', true); key('ShiftLeft', false); if (edge < 1.3 || k === 'edge') { key('Space', true); W.leap = true; W.off = [P.pos.x, P.pos.y, P.pos.z, k, go[3]]; } return true;
      }
      // in the air: a second jump, then the leaf (Space held); towards the marker, and straight up in the rising air (a hop over a stone in the way is no flight)
      if (!W.leap && P.mode !== 'glide' && P.pos.y - P.groundHeight(P.pos.x, P.pos.z, P.pos.y + 0.5) < 3.4) return false; W.leaf = true;
      // over the grass he is led to: he lets go of the leaf and drops
      if ((k === 'land' || k === 'glide') && P.mode === 'glide' && gd < 9 && A.era.T.height(P.pos.x, P.pos.z) > -100) W.drop = true; if (W.drop) { A.cam.yaw = yaw; for (const c of ['Space', 'KeyW', 'ShiftLeft']) key(c, false); W.dbl = true; return true; }
      A.cam.yaw = yaw; key('ShiftLeft', false); if (P.mode === 'glide') key('Space', true); else if (!W.dbl && P.vel.y < 1.5) { if (A.input.down.has('Space')) key('Space', false); else { key('Space', true); W.dbl = true; } } else if (W.dbl) key('Space', !(gd < 3.4 && k === 'jump'));
      key('KeyW', k === 'up' ? gd > 4 : k === 'air' ? gd > 1.5 : k === 'jump' || k === 'bridge' || k === 'edge' ? gd > 0.7 : gd > 1.2); return true;
    };
    W.brain = () => {
      const P = A.player, I = A.input, C = A.combat; for (const c of W.taps) A.key(c, false); W.taps.length = 0; I.mb[0] = false; W.t += 1 / 60; const all = ['KeyW', 'KeyA', 'KeyD', 'KeyS', 'ShiftLeft'], free = () => { for (const k of all) key(k, false); };
      // which step of which quest
      for (const k of (window.__track || '').split(',')) if (k && A.quests.active().includes(k)) { A.prog.track = k; break; }   // (env TRACK: this quest first)
      const q = A.quests.tracked(), st = q ? q + '/' + A.quests.stepId(q) : '-'; if (st !== W.step) { if (W.step) W.log.push([W.step, W.t - W.t0, W.dist - W.d0, P.pos.x, P.pos.z, A.sky.time, W.ko, W.hurt, A.era.id]); W.step = st; W.t0 = W.t; W.d0 = W.dist; W.near = 1e9; W.nearT = W.t; W.ko = 0; W.hurt = 0; }
      if (W.last) { const d = Math.hypot(P.pos.x - W.last[0], P.pos.z - W.last[1]); if (d < 3) W.dist += d; } W.last = [P.pos.x, P.pos.z]; if (P.hp < W.hp - 0.5) W.hurt += W.hp - P.hp; W.hp = P.hp;
      if (P.mode === 'ko') { if (W.mode !== 'ko') { W.ko++; W.mode = 'ko'; } free(); return; } W.mode = '';
      if (A.state === 'talk') { free(); W.eT -= 1 / 60; if (W.eT <= 0) { const D = A.dialogue; W.eT = 0.18; W.talkN++; if (D.typing) tap('KeyE'); else if ((D.choices || []).length) tap('Digit' + (W.talkN > 60 ? D.choices.length : 1)); else tap('KeyE'); } return; } W.talkN = 0;
      if (A.state === 'cine' || A.director) { free(); W.eT -= 1 / 60; if (A.director && A.director.t > 1.4 && W.eT <= 0) { W.eT = 0.5; tap('Escape'); } return; }
      if (A.state === 'ages') { free(); W.eT -= 1 / 60; if (W.eT <= 0) { W.eT = 0.6; const st = W.Q && W.Q[A.quests.tracked()], e = st && ((st.steps[A.prog.quests[A.quests.tracked()].step] || {}).era || st.era), F = A.prog.flags, w = A.quests.tracked() === 'lastdoor' && A.prog.quests.lastdoor && F.lastOpen && !F.endVisited ? 'end' : e && e !== 'any' && e !== A.era.id ? e : !F.skyVisited ? 'sky' : !F.cityVisited ? 'city' : 'forest', to = { sky: 1, forest: 2, city: 3, end: 4 }[w]; tap('Digit' + to); } return; }
      if (A.state === 'menu') { free(); W.eT -= 1 / 60; if (W.eT <= 0) { W.eT = 0.8; tap('Escape'); W.menus = (W.menus || 0) + 1; } return; }      // (he pressed Escape once too often after a film)
      if (A.state !== 'play') { free(); return; }
      // (at the end of time the prompt says which key: H to whistle, E to show the ribbon, to turn the page …)
      if (A.era.id === 'end') { const h = document.getElementById('hPrompt'), cp = document.getElementById('caption'), cb = cp && cp.classList.contains('on') && cp.querySelector('b'), k = h && !h.classList.contains('hidden') ? h.firstChild.textContent : cb && /^[A-Z]$/.test(cb.textContent.trim()) ? cb.textContent.trim() : ''; W.hT = (W.hT || 0) - 1 / 60; if (/^[A-Z]$/.test(k) && W.hT <= 0) { W.hT = 0.6; tap('Key' + k); if (W.lastP !== h.textContent) { W.lastP = h.textContent; W.log.push(['prompt ' + (k === 'H' && cb ? cp.textContent : h.textContent), W.t, 0, A.player.pos.x, A.player.pos.z, A.sky.time, 0, 0, 'end']); } } }
      // somebody wants to fight
      const B = A.boss, bossOn = B && B.awake && !B.free && B.hp > 0 && /^(?!free|dormant|gone)/.test(B.state || 'x'); let foe = null, fd = 1e9; for (const e of C.targets ? C.targets() : C.enemies) { if (!e.alive && e !== B) continue; const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if ((d < fd || e.prop && !(foe && foe.prop)) && !(foe && foe.prop && !e.prop) && Math.abs(e.pos.y - P.pos.y) < 7) { fd = d; foe = e; } }
      let go = A.quests.target(), gd = go ? Math.hypot(go[0] - P.pos.x, go[1] - P.pos.z) : 1e9; const gd0 = gd, mk = go && A.era.guide && W.mark && W.mark[4] ? W.mark : null; W.kind = mk ? mk[4] : '';
      if (mk) { go = mk; gd = Math.hypot(go[0] - P.pos.x, go[1] - P.pos.z); const K = W.step + '|' + (A.era.guide.plan || []).length + '|' + Math.round(mk[0]) + ',' + Math.round(mk[1]); if (K !== W.mkKey) { W.mkKey = K; W.near = 1e9; W.seen = W.seen || new Set(); if (!W.seen.has(K)) { W.seen.add(K); W.nearT = W.t; } } }
      if (go && (!W.goal0 || Math.hypot(go[0] - W.goal0[0], go[1] - W.goal0[1]) > 25)) { W.goal0 = [go[0], go[1]]; W.near = 1e9; if (!mk) W.nearT = W.t; }   // (another place to go to: the clock starts again)
      W.gd = gd0; if (gd < W.near - 1.5) { W.near = gd; W.nearT = W.t; }
      // fallen off? (he is put back on safe ground)
      if (P.falling && !W.wasF) W.falls.push([W.step, 'jumped ' + (W.off ? W.off.map(v => typeof v === 'number' ? Math.round(v) : v).join(' ') : '?'), 'last ground ' + (W.lowest || []).map(Math.round).join(','), 'marker ' + (mk ? mk.slice(0, 4).map(v => typeof v === 'number' ? Math.round(v) : v).join(' ') : '-'), 'stamina ' + Math.round(P.st)]); W.wasF = P.falling; if (P.ground) W.lowest = [P.pos.x, P.pos.y, P.pos.z];
      if (go && A.era.guide && !P.ground && P.mode !== 'swim' && (mk || W.dbl || P.mode === 'glide')) { if (W.sky(mk || [go[0], go[1], go[2], '', 'glide'], gd)) return; }
      if (foe && (P.ground || A.era.id !== 'sky') && (fd < 11 || (bossOn && foe === B))) {
        W.nearT = Math.max(W.nearT, W.t - 60); const dx = foe.pos.x - P.pos.x, dz = foe.pos.z - P.pos.z; A.cam.yaw = Math.atan2(-dx, -dz); key('KeyS', false); const wind = foe.state === 'windup' && foe.st > 0.25 || /Wind$/.test(foe.state || '') && foe.st > (foe.state === 'chargeWind' ? 0.85 : 0.45), r = (foe.r || foe.K && foe.K.r || 0.6) + 1.5;
        if (P.hp < P.maxHp * 0.45 && (A.prog.items.dew || 0) > 0) tap('KeyR');
        if (wind && fd < 9 && W.t > (W.dodge || 0)) { W.dodge = W.t + 0.7; key('KeyW', false); key(Math.random() < 0.5 ? 'KeyA' : 'KeyD', true); tap('ShiftLeft'); return; }
        if (W.t > (W.dodge || 0) - 0.4) { key('KeyA', false); key('KeyD', false); } key('ShiftLeft', false);
        if (fd > r) { key('KeyW', true); if (foe.pos.y > P.pos.y + 1.6 && P.ground && fd < 4) tap('Space'); } else { key('KeyW', false); if (C.cd && C.cd.special <= 0 && C.focusK !== 0) tap('KeyQ'); I.mb[0] = true; I.mhit[0] = !((W.fr = (W.fr || 0) + 1) % 9); }
        return;
      }
      if (!go) { free(); return; }
      if (mk && W.sky(mk, gd)) return;
      // there: do what the prompt says
      const pr = prompt(); W.eT -= 1 / 60; if (pr && gd0 < 9 && W.eT <= 0 && !/^.?Ride/.test(pr)) { W.eT = 0.7; tap('KeyE'); W.pr = pr; if (gd0 < 3.5) { free(); return; } }
      if (gd < (A.quests.wanted && pr ? 1.6 : 0.6)) { free(); if (W.t % 3 < 0.05) tap('Space'); return; }
      // walk there: turn the camera to it, run, jump over what is in the way, go round what is too high
      const dx = go[0] - P.pos.x, dz = go[1] - P.pos.z, sp = Math.hypot(P.vel.x, P.vel.z); if (W.sideT > 0) W.sideT -= 1 / 60; if ((W.wf = (W.wf || 0) + 1) % 7 === 0 || W.wy == null) W.wy = W.way(Math.atan2(-dx, -dz), gd); const yaw = W.sideT > 0 ? Math.atan2(-dx, -dz) + W.side : gd < 1.4 ? Math.atan2(-dx, -dz) : W.wy; A.cam.yaw = yaw; key('KeyW', true); key('KeyA', false); key('KeyD', false); key('KeyS', false); key('ShiftLeft', gd > 14 && P.st > (A.era.id === 'sky' ? 80 : 25) || A.input.down.has('ShiftLeft') && P.st > (A.era.id === 'sky' ? 45 : 4) && gd > 10);
      if (sp < 1.6) W.slow += 1 / 60; else W.slow = Math.max(0, W.slow - 0.05);
      if (W.slow > 0.25 && P.ground && W.t % 0.5 < 0.02) tap('Space'); else if (W.slow > 0.25 && !P.ground && P.vel.y < 1 && W.t % 0.5 < 0.02) tap('Space');
      if (W.slow > 1.3) { W.slow = 0.3; W.tries = (W.t - (W.lastStuck || 0) < 9 ? (W.tries || 0) + 1 : 1); W.lastStuck = W.t; W.side = (W.tries % 2 ? 1 : -1) * Math.min(2.6, 0.7 + W.tries * 0.35); W.sideT = 0.9 + W.tries * 0.45; const s = W.stuck.find(s => Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 6); if (s) s.n++; else W.stuck.push({ x: Math.round(P.pos.x), y: Math.round(P.pos.y), z: Math.round(P.pos.z), n: 1, step: W.step, era: A.era.id }); }
    };
    if (window.__GOD) { A.god = true; const hp = () => { A.player.hp = Math.max(A.player.hp, A.player.maxHp * 0.7); }; W.pray = hp; }
    W.run = (sec) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { W.brain(); if (W.pray) W.pray(); A.tick(1 / 60, false); } const P = A.player; return { t: W.t, step: W.step, gd: W.gd, since: W.t - W.nearT, inStep: W.t - W.t0, pos: [P.pos.x, P.pos.y, P.pos.z].map(v => Math.round(v)), hp: Math.round(P.hp), state: A.state, era: A.era.id, pr: prompt(), foes: A.combat.enemies.filter(e => e.alive && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 14).length, n: W.log.length, kind: W.kind, mk: W.kind && W.mark ? W.mark.slice(0, 4).map(v => typeof v === 'number' ? Math.round(v) : v).join(' ') : '', st: Math.round(P.st), falls: W.falls.length }; };
  });
  await ev(async () => { __walk.Q = (await import('./js/game/quests.js')).QUESTS; });
  // start: a new game with the keys a person would use, or the save
  if (from === 'new') await ev(() => { const b = [...document.querySelectorAll('#titleMenu .mbtn')].find(b => /^(Play|New Game)$/.test(b.textContent)); b.click(); }); else await ev(() => __app.play()); await H.settle(2);
  await ev(t => { window.__track = t; }, process.env.TRACK || '');
  const t00 = Date.now(); let savedStep = '', idle0 = Date.now(), shown = 0, faults = 0, last = '', stop = '';
  for (;;) {
    const s = await ev(k => __walk.run(k), +(process.env.STEP || 5)); await sleep(2); if (process.env.FROM && s.t > +process.env.FROM) console.log('   >', JSON.stringify(await ev(() => { const P = __app.player, v = P.vel; return { m: P.mode, g: P.ground, y: +P.pos.y.toFixed(1), x: +P.pos.x.toFixed(1), z: +P.pos.z.toFixed(1), v: [v.x, v.y, v.z].map(q => +q.toFixed(1)), lock: P.lock, ride: P.ride && P.ride.name, fall: P.falling, safe: [P.safe.x, P.safe.z].map(Math.round), pr: (document.getElementById('hPrompt') || {}).textContent }; })));
    const L = await ev(n => __walk.log.slice(n), shown); shown += L.length; for (const [step, t, d, x, z, h, ko, hurt, era] of L) console.log('  ' + step.padEnd(20), (t.toFixed(0) + ' s').padStart(6), (d.toFixed(0) + ' m').padStart(7), ' ' + era, 'ended at', x.toFixed(0) + ',' + z.toFixed(0), 'hour', h.toFixed(1), ko ? 'KNOCKED OUT ' + ko + '×' : '', hurt > 5 ? 'lost ' + hurt.toFixed(0) + ' hp' : '');
    // (SAVES=<name>: a saved game at the start of every step, to begin there another time)
    if (process.env.SAVES && s.step !== '-' && s.step !== savedStep && s.state === 'play') { savedStep = s.step; fs.writeFileSync(`saves/${process.env.SAVES}_${s.step.replace('/', '-')}.json`, await ev(() => { const A = __app, own = Object.prototype.hasOwnProperty.call(A, 'save') ? A.save : null; if (own) delete A.save; A.save(); const v = localStorage.getItem('tt_save_v1'); if (own) A.save = own; return v; })); }
    if (process.env.SAY) console.log('    ', s.t.toFixed(0), JSON.stringify(s));
    if (await ev(q => __app.quests.state(q) === 'done', until)) { stop = 'finished ' + until; break; } if (s.t > +maxMin * 60) { stop = 'time is up'; break; } if (errs().length > 5) { stop = 'errors'; break; }
    // no way on for two minutes: say so, take a picture, and help them there
    if (s.since > 120 && s.state === 'play' && s.step !== '-') { faults++; console.log('  !! cannot get on in', s.step, JSON.stringify(s), 'marker', JSON.stringify(await ev(() => __app.quests.target())), 'stuck', JSON.stringify(await ev(() => __walk.stuck.slice(-3)))); await H.snap('fault' + faults); await ev(() => { const A = __app, m = A.quests.target(); if (m) { A.player.place(m[0] + 3, m[1] + 3, 0); __walk.nearT = __walk.t; __walk.near = 1e9; __walk.help++; } }); if (faults > 8) { stop = 'too many faults'; break; } }
    if (s.step !== '-') idle0 = Date.now();      // (the next quest starts 2.6 real seconds after the last; this test's own clock runs much faster)
    if (s.step === '-' ? s.inStep > 60 && Date.now() - idle0 > 12000 : s.inStep > 900) { stop = 'nothing to do any more: ' + JSON.stringify(s); break; }
  }
  const W = await ev(() => ({ falls: __walk.falls, t: __walk.t, dist: __walk.dist, stuck: __walk.stuck.sort((a, b) => b.n - a.n).slice(0, 14), q: Object.keys(__app.prog.quests).filter(k => __app.prog.quests[k].done).join(' '), am: __app.prog.amber, items: __app.prog.items })); await H.snap('end');
  for (const f of W.falls) console.log('  fell off:', f.join(' | '));
  console.log(stop, '| played', (W.t / 60).toFixed(1), 'min in', ((Date.now() - t00) / 1000).toFixed(0), 's, walked', W.dist.toFixed(0), 'm, helped', faults, 'times\n quests', W.q, 'amber', W.am, JSON.stringify(W.items), '\n slowest places', W.stuck.map(s => s.era + ' ' + s.x + ',' + s.y + ',' + s.z + ' ×' + s.n + ' (' + s.step + ')').join(' | ')); if (process.env.SAVE) fs.writeFileSync(process.env.SAVE, await ev(() => { delete __app.save; __app.save(); return localStorage.getItem('tt_save_v1'); }));
  console.log('errors', errs().length, JSON.stringify(errs().slice(0, 6))); await close(); process.exit(errs().length || faults ? 1 : 0);
})().catch(async e => { console.log('FAILED', e.message, (e.stack || '').split('\n').slice(1, 4).join('\n')); try { await close(); } catch {} process.exit(1); });
