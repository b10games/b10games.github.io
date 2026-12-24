// every jump between the stepping stones, both ways, in four styles: run + two jumps, run + one, sprint + one, a short start + two
const res = await ev(() => {
  const A = __app, P = A.player, T = A.era.T, out = []; A.setTime(10, true); A.state = 'play'; const key = (c, d) => A.key(c, d);
  const spot = (I, from) => { if (I.small) return [I.x, I.z]; const w = Math.atan2(from.z - I.z, from.x - I.x), r = T.rimAt(I, w) - 4; return [I.x + Math.cos(w) * r, I.z + Math.sin(w) * r]; };
  const jump = (I, J, style) => {
    const s = spot(J, I), o = spot(I, J), L = Math.hypot(s[0] - o[0], s[1] - o[1]), ux = (s[0] - o[0]) / L, uz = (s[1] - o[1]) / L, back = I.small ? (style === 3 ? 0 : I.r * 0.6) : (style === 3 ? 0 : 6);
    for (const c of ['KeyW', 'Space', 'ShiftLeft']) key(c, false); P.falling = false; P.place(o[0] - ux * back, o[1] - uz * back, Math.atan2(ux, uz)); P.st = P.maxSt; P.vel.set(0, 0, 0); A.tick(1 / 60, false); A.tick(1 / 60, false); const y0 = P.pos.y; let t = 0, n = 0, low = 0, tj = 0; key('KeyW', true); if (style === 2) key('ShiftLeft', true);
    for (; t < 6; t += 1 / 60) {
      A.cam.yaw = Math.atan2(-(s[0] - P.pos.x), -(s[1] - P.pos.z)); key('Space', false);
      const h = T.islandAt(P.pos.x + ux * 0.55, P.pos.z + uz * 0.55), under = T.islandAt(P.pos.x, P.pos.z);
      if (P.ground && under && under.I === J) return { ok: 1, t, n, y0 };
      if (P.ground && n === 0 && (!h || h.I !== I)) { key('Space', true); n = 1; tj = t; } else if (n === 1 && style !== 1 && style !== 2 && !P.ground && P.vel.y < 1.5 && t - tj > 0.1) { key('Space', true); n = 2; }
      A.tick(1 / 60, false); if (P.pos.y < T.height(J.x, J.z) - 9 && !P.ground) return { ok: 0, t, n, y0, at: [P.pos.x, P.pos.y, P.pos.z], gap: Math.hypot(P.pos.x - J.x, P.pos.z - J.z) - T.rimAt(J, Math.atan2(P.pos.z - J.z, P.pos.x - J.x)) };
    }
    return { ok: 0, t, n, stay: 1, at: [P.pos.x, P.pos.y, P.pos.z] };
  };
  for (const [a, b] of T.HOPS) {
    const L = [T.BYID[a], ...T.ISLANDS.filter(I => I.small && I.id.startsWith('stone' + a)), T.BYID[b]];
    for (let i = 0; i + 1 < L.length; i++) for (const [I, J] of [[L[i], L[i + 1]], [L[i + 1], L[i]]]) {
      const s = spot(J, I), o = spot(I, J), rise = T.height(...s) - T.height(...o); if (rise > 2.3) continue;
      const R = [0, 1, 2, 3].map(k => jump(I, J, k)); out.push(`${(I.id + ' > ' + J.id).padEnd(34)} rise ${rise.toFixed(1).padStart(5)}  run+2 ${R[0].ok ? 'ok' : 'NO'}  run+1 ${R[1].ok ? 'ok' : 'no'}  sprint+1 ${R[2].ok ? 'ok' : 'no'}  short+2 ${R[3].ok ? 'ok' : 'NO'}` + (R[0].ok && R[3].ok ? '' : '   ' + JSON.stringify(R[0].ok ? R[3] : R[0]).slice(0, 160)));
    }
  }
  for (const c of ['KeyW', 'Space', 'ShiftLeft']) key(c, false); P.falling = false; P.place(-560, 280, 0); return out;
});
for (const l of res) log(l);
