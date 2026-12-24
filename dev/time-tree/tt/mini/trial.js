// A whole trial on the flat arena: node mini/trial.js <id,id> -> out/trial_<id>.png and a report
//   asleep, the ring closing, wave 1, wave 2 with what the weapon itself does (warning and blow), won, the film
const { openArena, sheet } = require('./arena');
(async () => {
  const ids = process.argv[2].split(','), W = +(process.env.VW || 720), H = Math.round(W * 0.6);
  const { p, errs, close } = await openArena({ w: W, h: H, q: 'medium', post: process.env.POST !== '0', shadows: true, night: !!process.env.NIGHT, pitch: 0.32 });
  await p.evaluate(async () => {
    const { Rests, TRIALS } = await import('/games/time-tree/js/game/rests.js'); window.TR = TRIALS; const mk = (id, h) => { const d = document.createElement('div'); d.id = id; d.innerHTML = h || ''; document.body.appendChild(d); return d; };
    mk('bars', ''); mk('caption', ''); mk('titlecard', '<small></small><b></b><span></span>'); A.hud.root = mk('hudroot'); A.hud.boss = (b) => { A.bossBar = b ? { ...b } : null; }; A.hud.prompt = (h) => { A.promptNow = h; }; A.banner = (a, b) => A.log.push('banner ' + a + ' | ' + b);
    A.eras = { forest: A.era }; A.era.rests = {}; A.rests = new Rests(A); A.saves = 0; A.save = () => { A.saves++; };
    const near = (x, z) => ({ x, z, y: 0, R: 13.5, face: 0 });
    A.setup = (id) => { A.state = 'play'; A.director = null; A.reset(); if (A.K) A.K.g.removeFromParent(); A.era.cols.clear && A.era.cols.clear(); A.prog.weapons = ['sproutblade']; A.prog.slots = ['sproutblade', null, null]; A.prog.arms = {}; A.prog.weapon = 'sproutblade'; A.prog.flags = { bramble: 1 }; A.player.setWeapon('sproutblade', true); A.era.rests = { [id]: near(0, 0) }; A.rests.byEra = {}; A.rests.trial = null; A.rests.busy = false; A.rests.build('forest'); A.K = A.rests.byEra.forest[0]; const st = A.K.R.stand; A.player.place(st[0], st[1] + 0.6, Math.PI); A.cam.yaw = 0; A.cam.pitch = 0.3; A.cam.snap(A.player.pos, 0); };
    // (the game's own frame: a film moves the camera itself)
    A.go = (n) => { for (let i = 0; i < n; i++) { const dt = 1 / 60, C = A.combat, P = A.player, I = A.input; A.t += dt; const hs = C.hitstop > 0; C.hitstop = Math.max(0, C.hitstop - dt); const hdt = hs ? dt * 0.02 : dt; A.wdt = hdt * C.slow; const cine = A.state === 'cine'; if (cine) { I.enabled = true; A.director.update(dt); I.enabled = false; } else C.heroInput(hdt); P.update(hdt); I.enabled = true; C.update(hdt, A.wdt); A.rests.update(dt, A.wdt); if (A.state === 'play' && !cine) A.cam.update(dt, I); A.camera.updateMatrixWorld(); A.fx.update(A.wdt, A.camera); I.endFrame(); if (A.each) A.each(); } };
    A.pic = () => { A.render(); return A.renderer.domElement.toDataURL('image/jpeg', 0.9); };
    const h0 = A.player.hurt.bind(A.player); A.hurts = []; A.player.hurt = (d, f, k) => { A.hurts.push(d); return h0(d, f, k); };
  });
  for (const id of ids) {
    const r = await p.evaluate(async (id) => {
      const cells = [], add = (t) => cells.push({ t: id + ' · ' + t, u: A.pic() }), P = A.player, say = []; A.setup(id); A.hurts.length = 0; const T0 = TR[id];
      P.place(A.K.R.stand[0] + 3, 9.5, Math.PI - 0.25); A.cam.snap(P.pos, -0.25); A.go(70); add('asleep, from 9 m');
      const st = A.K.R.stand; P.place(st[0], st[1] + 0.5, Math.PI); A.cam.snap(P.pos, 0); A.go(30); const n = A.rests.near(P); say.push('near: ' + !!n + ' (' + (n ? A.rests.promptFor(n) : '') + ')'); if (!n) return { cells, say }; add('at it');
      const safe = () => { P.hp = P.maxHp; }; A.each = safe; A.rests.start(n); P.place(st[0], 7, Math.PI); A.cam.snap(P.pos, 0); A.go(34); add('the ring closes'); let w = 0; while (A.rests.trial.i < 0 && w++ < 400) A.go(1); A.go(75); add('wave 1: ' + A.rests.trial.foes.map(e => e.kind).join(', ')); say.push('bar ' + JSON.stringify(A.bossBar));
      // out through the ring? (walk and dash straight at it)
      P.place(0, 12.6, 0); P.vel.set(0, 0, 12); A.go(20); say.push('pushed at the ring: ' + Math.hypot(P.pos.x, P.pos.z).toFixed(2) + ' of 13.5');
      const kill = () => { for (const e of A.rests.trial.foes) if (e.alive && e.state !== 'dying') e.hit(99999, new A.THREE.Vector3(0, 0, 1), {}); }; w = 0; while (A.rests.trial.i < 1 && w++ < 900) { if (w % 20 === 0) kill(); A.go(1); }
      // wave 2: Sprig stands still, so the weapon's own danger should find it
      P.place(0.5, 6.4, Math.PI); A.cam.snap(P.pos, 0); for (const e of A.rests.trial.foes) e.K = Object.assign({}, e.K, { dmg: 0 }); const B0 = A.hurts.length; let warn = 0, hit = 0; w = 0; const L0 = A.log.length;
      const foes = () => { for (const e of A.rests.trial.foes) { e.hp = Math.max(e.hp, e.maxHp * 0.5); } };
      while (w++ < 1100 && (!warn || !hit)) { A.go(1); foes(); const T = A.rests.trial; if (!warn && ((T.marks.length && T.marks[0].t > T.marks[0].O.warn * 0.7) || (T.rings.length && T.rings[0].r > 3.6) || (T.gust && T.gust.t > 0.8))) { warn = w; add('wave 2, the weapon joins in: ' + T.foes.slice(-6).map(e => e.kind).join(', ')); }
        else if (warn && !hit && (A.log.slice(L0).some(l => l.startsWith('trialHit')) || (T.rings.length && T.rings[0].r > 8.4) || (T.gust && T.gust.t > T.T.own.warn + 0.7))) { hit = w; A.go(4); add('its blow'); } }
      A.go(300); say.push('own danger hit a Sprig that stands still: ' + (A.hurts.length - B0) + ' times ' + JSON.stringify(A.hurts.slice(B0)) + ', tip: ' + (A.log.find(l => l.startsWith('toast') && l.includes(T0.tip.slice(0, 18))) ? 'yes' : 'NO'));
      w = 0; while (!A.rests.trial.done && w++ < 900) { if (w % 20 === 0) kill(); A.go(1); } say.push('won: ' + A.rests.trial.done); A.go(24); add('won'); w = 0; while (A.state !== 'cine' && w++ < 300) A.go(1); say.push('film after ' + w + ' frames');
      let t = 0; for (const [at, n] of [[1.1, 'pull'], [1.95, 'it gives'], [2.35, 'out'], [3.2, 'up'], [5.2, 'the name']]) { while (t < at) { A.go(1); t += 1 / 60; } add('film ' + n); cells[cells.length - 1].title = document.getElementById('titlecard').className; }
      w = 0; while (A.state === 'cine' && w++ < 400) A.go(1); A.go(20); add('after'); say.push('after: state ' + A.state + ', weapon ' + A.prog.weapon + ', slots ' + A.prog.slots + ', owned ' + A.prog.weapons + ', saves ' + A.saves + ', taken ' + A.K.taken + ', trial left ' + !!A.rests.trial + ', near again ' + !!A.rests.near(P)); A.each = null; return { cells, say, ev: A.log.filter(l => /trial|arm/.test(l)).slice(0, 40).join(' ') };
    }, id);
    console.log('== ' + id); for (const s of r.say) console.log('  ' + s); if (r.ev) console.log('  ev: ' + r.ev); await sheet(p, r.cells, 'trial_' + id + (process.env.TAG || '') + '.png', +(process.env.COLS || 4), +(process.env.CW || 460));
    console.log('  page errors', (await p.evaluate(() => A.errs.splice(0))).slice(0, 3));
  }
  console.log('errors', errs.length, errs.slice(0, 3)); await close();
})();
