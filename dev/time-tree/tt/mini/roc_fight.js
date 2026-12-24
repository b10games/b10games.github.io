// A player of flesh and blood (more or less) fights the whole fight: node mini/roc_fight.js [weapon] [level] [skill 0..1] [seed]
// prints what happened, how long it took, how much each attack hurt, and takes a few pictures; ends with the film.
const { openRoc, sheet } = require('./rocpage');
(async () => {
  const [weapon = 'sproutblade', lv = '2', skill = '0.7', runs = '1'] = process.argv.slice(2), R = await openRoc({ post: !!process.env.PICS }), { p, errs, close } = R, cells = [];
  for (let run = 0; run < +runs; run++) {
    await p.evaluate(([weapon, lv, skill]) => {
      const P = A.player, B = A.boss, I = A.input, E = A.era; A.prog.flags = { bramble: 1, rocMet: 1 }; A.give(weapon, +lv, []); P.maxHp = 210; A.fight(1, 14); P.hp = P.maxHp; B.cool = 1; B.hopT = 0.5; P.dmgK = 1.25;
      const S = A.stat = { t: 0, by: {}, hits: 0, times: {}, ko: 0, feathers: 0, phases: [], first: performance.now() }; let mind = null, think = 0, last = null;
      if (!A.hooked) { A.hooked = true; const hh = B.hurtHero.bind(B); B.hurtHero = (k, ...a) => { const h0 = P.hp, r = hh(k, ...a); if (P.hp < h0) { const q = A.stat.by[k] || (A.stat.by[k] = [0, 0]); q[0]++; q[1] += Math.round(h0 - P.hp); } return r; }; const st = B.struck.bind(B); B.struck = (s) => { if (s.state === 'stuck') A.stat.feathers++; return st(s); }; }
      A.track = () => {
        S.t += 1 / 60; S.times[B.state] = (S.times[B.state] || 0) + 1 / 60; if (B.phase !== last) { last = B.phase; S.phases.push([B.phase, +S.t.toFixed(1)]); } if (A.director || B.state === 'purify' || B.state === 'free') { for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space']) A.key(c, false); return; }
        if (P.hp <= 0 || P.mode === 'ko') { S.ko++; P.mode = 'ground'; P.hp = P.maxHp; } if (P.hp < P.maxHp * 0.3 && (S.dew = S.dew ?? 5) > 0) { S.dew--; P.hp = Math.min(P.maxHp, P.hp + 80); }
        const dx = B.pos.x - P.pos.x, dz = B.pos.z - P.pos.z, d = Math.hypot(dx, dz), want = { x: 0, z: 0 }; think -= 1 / 60; if (think <= 0) { think = 0.22 - 0.12 * skill; mind = Math.random() < 0.35 + 0.65 * skill; }
        let danger = false, jump = false, dodge = false; const away = (x, z, r, w = 1) => { const ax = P.pos.x - x, az = P.pos.z - z, l = Math.hypot(ax, az) || 1; if (l < r) { want.x += (l < 0.05 ? 1 : ax / l) * w; want.z += az / l * w; danger = true; return true; } };
        if (mind) {
          if (B.mark.visible && B.state !== 'slapWind') away(B.mark.position.x, B.mark.position.z, 5.2, 2); if (B.state === 'slapWind') { if (B.st > 0.5) dodge = true; away(B.pos.x, B.pos.z, 11.2, 2); }
          for (const q of B.tears) away(q.x, q.z, 3.2, 2); for (const s of B.spears) if (s.state === 'fly' && s.t > 0.3) away(s.to.x, s.to.z, 2.1, 1.4); for (const l of B.links) { const mx = (l.a.p.x + l.b.p.x) / 2, mz = (l.a.p.z + l.b.p.z) / 2; away(mx, mz, 2.6, 1); }
          if (B.strip.visible) { const s = B.strip, a = s.rotation.y - Math.PI, ox = P.pos.x - s.position.x, oz = P.pos.z - s.position.z, al = ox * Math.sin(a) + oz * Math.cos(a), la = ox * Math.cos(a) - oz * Math.sin(a); if (al > -1 && al < s.scale.z + 1.5 && Math.abs(la) < s.scale.x / 2 + 1.3) { const g = la >= 0 ? 1 : -1; want.x += Math.cos(a) * g * 3; want.z -= Math.sin(a) * g * 3; danger = true; } }
          for (const w of B.waves) { const r = Math.hypot(P.pos.x - w.x, P.pos.z - w.z) - w.R; if (r > 0 && r < 3.4) jump = true; }
          if (B.state === 'eye') { const cx = B.c.x + B.calm.x, cz = B.c.z + B.calm.z, l = Math.hypot(P.pos.x - cx, P.pos.z - cz); if (l > B.calm.r * 0.45) { want.x += (cx - P.pos.x) / l * 2.4; want.z += (cz - P.pos.z) / l * 2.4; danger = true; } }
        }
        // strike a standing feather, or her; run up to her when she is on the ground
        let aim = [dx, dz], hit = false; const sp = B.spears.filter(s => s.state === 'stuck').map(s => [s, Math.hypot(s.p.x - P.pos.x, s.p.z - P.pos.z)]).sort((a, b) => a[1] - b[1])[0]; if (sp && (sp[1] < 2.6 || (B.alt > 3 && sp[1] < 9))) { aim = [sp[0].p.x - P.pos.x, sp[0].p.z - P.pos.z]; if (sp[1] < 2.6) hit = true; else if (!danger) { want.x += aim[0]; want.z += aim[1]; } } else if (B.alt < 3) { if (d < 4.6) hit = true; else if (!danger) { want.x += dx; want.z += dz; } }
        A.cam.yaw = Math.atan2(aim[0], aim[1]) + Math.PI; const f = A.cam.forward2(new A.THREE.Vector3()), r = A.cam.right2(new A.THREE.Vector3()), l = Math.hypot(want.x, want.z); let iz = 0, ix = 0; if (l > 0.05) { iz = (want.x * f.x + want.z * f.z) / l; ix = (want.x * r.x + want.z * r.z) / l; }
        A.key('KeyW', iz > 0.38); A.key('KeyS', iz < -0.38); A.key('KeyD', ix > 0.38); A.key('KeyA', ix < -0.38); A.key('ShiftLeft', d > 9 && !danger); A.key('Space', jump && P.ground); if (dodge && Math.random() < 0.2) A.key('AltLeft', true); else A.key('AltLeft', false);
        if (hit && !danger && Math.random() < 0.3) A.click(0); if (hit && !danger && A.combat.cd.special <= 0 && B.alt < 1) { A.key('KeyQ', true); } else A.key('KeyQ', false);
      };
    }, [weapon, lv, +skill]);
    let done = false; for (let i = 0; i < 110 && !done; i++) { done = await p.evaluate(() => { for (let k = 0; k < 6 && !A.boss.freed && A.boss.state !== 'purify'; k++) A.step(30); return A.boss.state === 'purify' || A.boss.freed; }); if (process.env.PICS && i % 5 === 2 && cells.length < 21) { const s = await p.evaluate(() => A.boss.state + ' ph' + A.boss.phase + ' hp ' + Math.round(A.boss.hp)); cells.push({ t: s, u: await R.shot(800, 464) }); } }
    const s = await p.evaluate(() => { const S = A.stat, B = A.boss, sum = Object.values(S.times).reduce((a, b) => a + b, 0), air = ['rise', 'circle', 'dive', 'sweepOut', 'sweep', 'landIn', 'eyeUp', 'eye', 'fallDown'].reduce((a, k) => a + (S.times[k] || 0), 0); return { state: B.state, hp: Math.round(B.hp), secs: +S.t.toFixed(1), airPart: +(air / sum).toFixed(2), phases: S.phases, ko: S.ko, dewLeft: S.dew ?? 5, feathers: S.feathers, by: S.by, times: Object.fromEntries(Object.entries(S.times).map(([k, v]) => [k, +v.toFixed(1)])), errs: A.errs.length }; });
    console.log(weapon + ' lv' + lv + ' skill ' + skill + ': ' + JSON.stringify(s)); if (!done) break;
    if (run === +runs - 1) { const e = await p.evaluate(() => { for (let i = 0; i < 1500 && A.boss.state !== 'free'; i++) A.step(1); A.step(60); return { state: A.boss.state, flag: A.prog.flags.roc, name: A.boss.name, pure: A.boss.m.pure, said: A.said }; }); console.log('after the film ' + JSON.stringify(e)); await p.evaluate(() => { A.prog.flags = {}; }); }
  }
  if (cells.length) await sheet(p, cells, 'roc_fight.png', 3, 560); console.log('errors', errs.length, errs.slice(0, 3)); await close();
})();
