// A real fight against AEGIS: Sprig plays it the way a player would. Gets round its shield in phase 1 and strikes
// when it is open, side-steps the thrust and the rush (keeping the relay behind, to bait the rush into it), jumps
// the beam and the sweep, runs from the slam, slips in through the fence in phase 2, strikes the core in phase 3,
// drinks a tonic when low. How long does it take, how often is Sprig knocked out, which moves hurt? Errors?
const { open, ticks, close, OUT } = require('./lib.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ALL = ['relaylow', 'relayyards', 'relaylabs', 'relaybay', 'relaystation', 'relayheights', 'relayarena', 'relaypark'];
const SAVE = {
  v: 1, created: Date.now(), playTime: 3600, era: 'city', pos: null, yaw: 0, time: 13,
  hp: 160, maxHp: 160, level: 4, xp: 0, amber: 400, items: { dew: 5 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, hollow: 1, whisper: 1, tree: 1 }, harps: {}, cleared: {}, drops: {}, checkpoint: null, relays: Object.fromEntries(ALL.map(id => [id, 1])),
  quests: { dawn: { step: 2, done: true, t: 1 }, door: { step: 9, done: true, t: 1 }, eye: { step: 3, done: true, t: 1 }, future: { step: 2, done: true, t: 1 }, neon: { step: 3, done: true, t: 1 },
    cells: { step: 4, done: true, t: 1 }, heartlines: { step: 3, done: true, t: 1 }, aegis: { step: 0, done: false, t: 1 } }, track: 'aegis',
  flags: { intro: 1, doorOpen: 1, skyVisited: 1, cityOpen: 1, cityVisited: 1, bramble: 1, glimbond: 1, gloamhorn: 1, metOrin: 1, byteJoined: 1, vesperCell: 1, aegisAwake: 1, sableVision: 1 },
  found: {}, talked: {}, opened: {}, seen: '', pin: null
};
const SKILL = +(process.argv[2] || 0.8);   // how often Sprig reacts to a warning in time
(async () => {
  const { p, errs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('t22b')) { sessionStorage.setItem('t22b', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  await p.evaluate(() => { __app.play(); __app.setTime(15, true); window.__hurt = {}; __app.bus.on('aegisWind', e => { window.__lastMove = e.kind; }); });
  for (let i = 0; i < 6; i++) { await ticks(p, 10); await sleep(30); }
  const S = await p.evaluate(() => { const s = __app.era.stadium; return { x: s.x, z: s.z }; });
  // onto the field (it wakes), skip the film
  await p.evaluate(S => { const P = __app.player; P.place(S.x - 30, S.z, Math.PI / 2); __app.cam.snap(P.pos, Math.PI / 2 + Math.PI); }, S);
  for (let i = 0; i < 6; i++) { await ticks(p, 10); await sleep(30); }
  await p.evaluate(() => { if (__app.director) __app.director.finish(true); });
  // who hurts Sprig: wrap the hurt to log the boss state at that moment
  await p.evaluate(() => { const P = __app.player, h = P.hurt.bind(P); P.hurt = (d, f, k) => { if (P.iframes > 0 || P.mode === 'ko') return h(d, f, k); const b = __app.boss; const key = b.state + (__app.combat.enemies.some(e => e.alive && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) < 4) ? '' : ''); __hurt[key] = (__hurt[key] || 0) + 1; return h(d, f, k); }; });
  let last = '', log = [], koN = 0, phaseT = {}, t0 = Date.now(), won = false;
  for (let f = 0; f < 60 * 420; f += 4) {
    const s = await p.evaluate((SK) => {
      const a = __app, b = a.boss, P = a.player, I = a.input, wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
      if (a.state === 'talk') return { done: 'talk', st: b.state };
      if (a.state === 'cine') { for (let i = 0; i < 4; i++) a.tick(1 / 60, false); return { st: b.state, hp: b.hp, ph: b.phase, cine: 1 }; }
      for (const k of ['KeyW', 'KeyA', 'KeyD', 'KeyS', 'ShiftLeft', 'Space', 'KeyR', 'KeyQ']) { I.down.delete(k); }
      const dx = b.pos.x - P.pos.x, dz = b.pos.z - P.pos.z, d = Math.hypot(dx, dz);
      const toB = Math.atan2(dx, dz), fromB = Math.atan2(-dx, -dz), off = wrap(fromB - b.yaw), sg = off >= 0 ? 1 : -1;
      const st = b.state, t = b.st, C = b.c;
      if (!window.__react || window.__reactFor !== st + b.t.toFixed(0)) { window.__reactFor = st + b.t.toFixed(0); window.__react = Math.random() < SK; }
      const R = window.__react;
      let move = null, attack = false, jump = false, dodge = false;
      // the warnings
      if (R && st === 'thrustWind' && t > 0.3 && Math.abs(off) < 0.5 && d < 13.5) { move = fromB + sg * Math.PI / 2; dodge = t > 0.5; }
      else if (R && st === 'rushWind' && t > 0.45) {
        // side-step out of the strip, onto the far side from the relay if it can
        const toC = Math.atan2(C.x - b.pos.x, C.z - b.pos.z), relayOff = wrap(toC - b.yaw);
        move = fromB + sg * Math.PI / 2; dodge = t > 0.75;
        if (Math.abs(relayOff) < 0.35) move = fromB + sg * Math.PI / 2;
      }
      else if (st === 'beam' && R) { const ang = wrap(fromB - b.beamA) * b.beamDir; if (ang > -0.05 && ang < 0.5 && d > 2.4) jump = true; }
      else if (R && (st === 'sweepWind' && t > 0.45 || st === 'sweep') && d > 3.4 && d < 7.6) jump = true;
      else if (R && (st === 'hang' || st === 'fall')) { const mx = b.slamAt.x - P.pos.x, mz = b.slamAt.z - P.pos.z, md = Math.hypot(mx, mz); if (md < 6.5) { move = Math.atan2(-mx, -mz); dodge = md < 5 && (st === 'fall' || t > 0.4); } }
      else if (st === 'volley' || st === 'volleyWind') move = fromB + Math.PI / 2 * (Math.floor(b.t / 2) % 2 ? 1 : -1);
      // waves on the ground: jump them
      for (const w of b.waves) { const wd = Math.hypot(P.pos.x - w.x, P.pos.z - w.z); if (R && wd - w.R > 0 && wd - w.R < 2.2) jump = true; }
      // the wall of light: don't run into it
      if (move !== null) { const nx = P.pos.x + Math.sin(move) * 3 - C.x, nz = P.pos.z + Math.cos(move) * 3 - C.z; if (Math.hypot(nx, nz) > 38) move = Math.atan2(C.x - P.pos.x, C.z - P.pos.z); }
      if (move === null && !jump) {
        const OPEN = ['recover', 'shocked', 'stagger', 'grounded', 'skid'].includes(st);
        if (b.alt > 2.5) move = fromB;
        else if (b.phase === 1 && !OPEN && Math.abs(off) < 1.35 && d < 7) {
          // round its shield: aim for a spot beside it, away from the front
          const ta = fromB + sg * 0.9, tx = b.pos.x + Math.sin(ta) * 3.2, tz = b.pos.z + Math.cos(ta) * 3.2; move = Math.atan2(tx - P.pos.x, tz - P.pos.z);
        } else if (b.phase === 2 && d > 4.4 && a.player.iframes <= 0) {
          // the fence: wait for a gap in front of Sprig, then run in
          const m = b.m, gap = [...Array(7).keys()].every(i => { const an = b.yaw + m.a.spin + i / 7 * Math.PI * 2; const ahead = wrap(fromB - an); return !(ahead > -0.35 && ahead < 0.75); });
          move = gap || d > 7.5 ? toB : null; if (!gap && d < 7.5) move = toB + Math.PI;
        } else if (d > 2.7 + b.r) move = toB;
        else attack = true;
      }
      if (P.hp < P.maxHp * 0.42 && (a.prog.items.dew || 0) > 0 && !(P.healT > 0) && !jump && !dodge) a.key('KeyR', true);
      if (move !== null) { a.cam.yaw = Math.atan2(-Math.sin(move), -Math.cos(move)); a.key('KeyW', true); if (d > 12) a.key('ShiftLeft', false); }
      else a.cam.yaw = Math.atan2(-dx, -dz);
      if (jump && P.ground) a.key('Space', true);
      if (dodge) a.key('ShiftLeft', true);
      if (attack) { I.mb[0] = true; I.mhit[0] = true; if (a.combat.cd && a.combat.cd.special <= 0 && Math.random() < 0.08) a.key('KeyQ', true); }
      for (let i = 0; i < 4; i++) a.tick(1 / 60, false);
      I.mb[0] = false; for (const k of ['KeyR', 'ShiftLeft', 'Space', 'KeyQ']) a.key(k, false);
      return { st, hp: b.hp, ph: b.phase, hero: Math.round(P.hp), mode: P.mode, en: a.combat.enemies.filter(e => e.alive).length, dew: a.prog.items.dew || 0, d: +d.toFixed(1) };
    }, SKILL);
    if (s.done) { won = true; log.push('TALK after ' + (f / 60).toFixed(0) + 's'); break; }
    if (s.mode === 'ko' && last !== 'KO') { koN++; log.push((f / 60).toFixed(1) + 's KO (boss hp ' + Math.round(s.hp) + ' ph' + s.ph + ')'); last = 'KO'; }
    if (s.ph && !phaseT[s.ph]) phaseT[s.ph] = (f / 60).toFixed(0);
    if (s.st !== last && s.mode !== 'ko' && /overload|breach|shocked|stagger|purify|dormant/.test(s.st)) { log.push((f / 60).toFixed(1) + 's ' + s.st + ' hp' + Math.round(s.hp) + ' ph' + s.ph + ' hero' + s.hero + ' en' + s.en + ' dew' + s.dew); }
    if (s.mode !== 'ko') last = s.st;
    if (f % 400 === 0) await sleep(5);
    if (koN > 0 && s.st === 'dormant') { log.push('fight reset after KO at ' + (f / 60).toFixed(0) + 's'); break; }
  }
  console.log(log.slice(0, 80).join('\n'));
  console.log('won:', won, 'KOs:', koN, 'phase start times (s):', JSON.stringify(phaseT));
  console.log('hurt by:', JSON.stringify(await p.evaluate(() => __hurt)));
  console.log('real time', ((Date.now() - t0) / 1000).toFixed(0), 's');
  const e = errs(); console.log(e.length ? 'ERRORS:\n' + e.slice(0, 12).join('\n') : 'no errors');
  await close();
})().catch(e => { console.error(e); process.exit(1); });
