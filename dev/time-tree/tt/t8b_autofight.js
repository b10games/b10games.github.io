// A real fight: Sprig runs at Gloamhorn and swings (combos, sometimes a charged spin), dodges when a
// warning shows, drinks a tonic when low. Does the stag go through his moods and fall? Errors?
const { open, ticks, close, OUT } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let { p, errs } = await open({ query: '?q=med' });
  await p.evaluate(() => { localStorage.clear(); __app.setTime(11, false); __app.play(); __app.prog.items.dew = 9; });
  for (let i = 0; i < 4; i++) { await ticks(p, 10); await sleep(30); }
  const R = await p.evaluate(() => { const r = __app.era.ring; return { x: r.x, z: r.z }; });
  await p.evaluate(R => { const P = __app.player; P.place(R.x + 20, R.z + 20, Math.atan2(-1, -1)); }, R);
  for (let i = 0; i < 6; i++) { await ticks(p, 10); await sleep(30); }
  // skip the film
  await p.evaluate(() => { if (__app.director) __app.director.finish(true); });
  let t = 0, last = '', log = [], koN = 0, hitsOnHero = 0, hp0 = 100;
  const t0 = Date.now();
  for (let f = 0; f < 60 * 240; f += 6) {
    const s = await p.evaluate(() => {
      const a = __app, b = a.boss, P = a.player, I = a.input;
      if (a.state === 'talk') return { done: 'talk', st: b.state };
      if (a.state === 'cine') { for (let i = 0; i < 6; i++) a.tick(1 / 60, false); return { st: b.state, hp: b.hp, cine: 1 }; }
      const dx = b.pos.x - P.pos.x, dz = b.pos.z - P.pos.z, d = Math.hypot(dx, dz);
      // face him: the camera behind Sprig, looking at him
      a.cam.yaw = Math.atan2(-dx, -dz);
      const danger = /Wind$/.test(b.state) && b.st > (b.state === 'chargeWind' ? 0.85 : 0.45);
      const keys = ['KeyW', 'KeyA', 'KeyD', 'ShiftLeft'];
      for (const k of keys) a.input.down.delete(k);
      if (P.hp < P.maxHp * 0.4 && (a.prog.items.dew || 0) > 0 && !(P.healT > 0)) a.key('KeyR', true);
      if (danger && Math.random() < 0.7) { a.key('KeyA', true); a.key('ShiftLeft', true); }
      else if (d > 3.2) a.key('KeyW', true);
      else { I.mb[0] = true; I.mhit[0] = true; }
      for (let i = 0; i < 6; i++) { a.tick(1 / 60, false); }
      I.mb[0] = false; a.key('KeyR', false); a.key('ShiftLeft', false); a.key('KeyA', false);
      return { st: b.state, hp: b.hp, ph: b.phase, hero: Math.round(P.hp), mode: P.mode, en: a.combat.enemies.length };
    });
    if (s.done) { log.push('TALK after ' + (f / 60).toFixed(0) + 's'); break; }
    if (s.mode === 'ko') koN++;
    if (s.st !== last) { log.push((f / 60).toFixed(1) + 's ' + s.st + ' hp' + Math.round(s.hp) + ' ph' + s.ph + ' hero' + s.hero + ' en' + s.en); last = s.st; }
    if (f % 600 === 0) await sleep(5);
    if (koN > 0 && s.mode !== 'ko' && s.st === 'dormant') { log.push('KO at ' + (f / 60).toFixed(0) + 's, fight reset'); break; }
  }
  console.log(log.slice(0, 120).join('\n'));
  console.log('real time', ((Date.now() - t0) / 1000).toFixed(0), 's');
  const e = errs(); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 12).join('\n') : 'no errors');
  await close();
})().catch(e => { console.error(e); process.exit(1); });
