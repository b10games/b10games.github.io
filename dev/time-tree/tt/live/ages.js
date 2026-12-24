// the towns of an age: a day in each, and who is there at night   (L.era)
if (await ev(() => __app.era.id) !== L.era) await H.goEra(L.era); await ticks(p, 5);
const r = await ev(() => { const A = __app, out = []; const list = A.town.towns.filter(t => t.people.length && t.spots); const t0 = A.sky.time;
  for (const T of list) { const C = T.plan, S = {}, cam = A.camera, dt = 1 / 12, P = { x: C.CX + 2, y: 0, z: C.CZ + 6 }; P.y = T.ground(P.x, P.z); const st = T.strike, dg = T.dig, sy = T.say; T.strike = T.dig = T.say = () => {};
    const c0 = cam.position.clone(); cam.position.set(C.CX, P.y + 6, C.CZ + 20); cam.updateMatrixWorld(); A.sky.time = 0; T.hour = -1; for (const v of T.people) S[v.id] = { far: 0, tries: 0, long: 0, cur: 0, walk: 0, inside: 0, off: 0 };
    const n = 24 * 60 / dt; let night = '';
    for (let i = 0; i < n; i++) { A.sky.time = (i * dt / 60) % 24; T.update(dt, P, 0, cam, null); if (i === Math.round(1.5 * 60 / dt)) night = T.people.map(v => v.id + (v.inside ? ' (asleep)' : ' ' + v.act)).join(', ');
      for (const v of T.people) { const o = S[v.id]; o.far = Math.max(o.far, Math.hypot(v.pos.x - C.CX, v.pos.z - C.CZ)); o.tries = Math.max(o.tries, v.tries || 0); if (v.inside) o.inside += dt; if (v.path) { o.walk += dt; o.cur += dt; o.long = Math.max(o.long, o.cur); } else { o.cur = 0; if (v.goal && !v.inside && v.act !== 'play') o.off = Math.max(o.off, Math.hypot(v.goal.x - v.pos.x, v.goal.z - v.pos.z)); } } }
    T.strike = st; T.dig = dg; T.say = sy; T.hour = -1; cam.position.copy(c0);
    out.push('--- ' + C.CX.toFixed(0) + ',' + C.CZ.toFixed(0) + ' reach ' + T.reach.toFixed(0) + ' | 1:30 at night: ' + night); for (const k in S) { const o = S[k]; out.push('  ' + k.padEnd(9) + ' far ' + o.far.toFixed(0).padStart(3) + '  walks ' + (o.walk / 14.4).toFixed(0).padStart(2) + ' %  longest ' + o.long.toFixed(0).padStart(3) + ' s  stuck ' + o.tries + '  inside ' + (o.inside / 14.4).toFixed(0).padStart(2) + ' %  off ' + o.off.toFixed(1)); } }
  A.sky.time = t0; return out; }); log(r.join('\n'));
