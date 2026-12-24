// some whole days in a village, quickly: who goes how far, who gets stuck, who cannot be found   (L.hours, L.hero = [x, z] | 'far', L.from)
const r = await ev(({ hours, hero, from }) => {
  const A = __app, T = A.town.towns ? A.town.towns[0] : A.town, C = T.plan, t0 = A.sky.time, dt = 1 / 20, len = 1440, out = {}, P = hero === 'far' ? { x: C.CX + 900, y: 30, z: C.CZ + 900 } : { x: hero ? hero[0] : C.CX, y: 28, z: hero ? hero[1] : C.CZ + 9 };
  const cam = A.camera, strike = T.strike, dig = T.dig, say = T.say; T.strike = T.dig = T.say = () => {};
  A.sky.time = from ?? 6; T.hour = -1; const n = Math.round(hours * 60 / dt);
  for (const v of T.people) out[v.id] = { far: 0, at: '', inside: 0, walk: 0, long: 0, cur: 0, tries: 0, tp: 0, off: 0, wet: 0 };
  for (let i = 0; i < n; i++) {
    A.sky.time = (A.sky.time + dt / len * 24) % 24; const before = T.people.map(v => [v.pos.x, v.pos.z, v.inside]); T.update(dt, P, 0, cam, null);
    T.people.forEach((v, k) => { const o = out[v.id], d = Math.hypot(v.pos.x - C.CX, v.pos.z - C.CZ), m = Math.hypot(v.pos.x - before[k][0], v.pos.z - before[k][1]); if (d > o.far) { o.far = d; o.at = v.pos.x.toFixed(0) + ',' + v.pos.z.toFixed(0) + ' h' + A.sky.time.toFixed(1); } if (v.inside) o.inside += dt; if (v.path) { o.walk += dt; o.cur += dt; o.long = Math.max(o.long, o.cur); } else { o.cur = 0; if (v.goal && !v.inside && v.act !== 'play') o.off = Math.max(o.off, Math.hypot(v.goal.x - v.pos.x, v.goal.z - v.pos.z)); } if (v.tries > o.tries) o.tries = v.tries; if (m > 1.2 && !before[k][2] && i) o.tp++; });
  }
  A.sky.time = t0; T.strike = strike; T.dig = dig; T.say = say; T.hour = -1; const tot = hours * 60;
  return Object.entries(out).map(([k, o]) => k.padEnd(9) + ' farthest ' + o.far.toFixed(0) + ' m at ' + o.at.padEnd(16) + ' inside ' + Math.round(o.inside / tot * 100) + ' %  walking ' + Math.round(o.walk / tot * 100) + ' %  longest walk ' + o.long.toFixed(0) + ' s  stuck ' + o.tries + '  jumps ' + o.tp + '  off its place ' + o.off.toFixed(1) + ' m');
}, { hours: L.hours || 24, hero: L.hero, from: L.from });
log(r.join('\n'));
