// Sprig walks up the Keepers' Stair with W alone (a helper turns him towards the marker), and down again; every 0.5 s: place, height over the ground, stuck?
const r = await ev(() => {
  const A = __app, P = A.player, G = A.era.guide, T = A.era.T; A.setTime(10, true); A.state = 'play'; const K = T.KEEPERS, out = [], key = (c, d) => A.key(c, d);
  const run = (name, s0, s1, dir) => {
    const a = T.stairAt(s0); P.falling = false; P.place(a[0], a[1], 0); P.st = P.maxSt; let t = 0, s = s0, best = s0, slow = 0, off = 0, air = 0, wmax = 0; key('KeyW', true);
    for (; t < 60; t += 1 / 60) {
      const M = T.stairNear(P.pos.x, P.pos.z), N = M && { ...M }, py = P.pos.y; s = N ? N.s : s; const g = T.stairAt(Math.max(0, Math.min(K.total, s + dir * 4))); A.cam.yaw = Math.atan2(-(g[0] - P.pos.x), -(g[1] - P.pos.z)); A.tick(1 / 60, false);
      if (dir > 0 ? s > best : s < best) best = s; const v = Math.hypot(P.vel.x, P.vel.z); if (v < 2) slow++; if (!P.ground) air++; if (N) { wmax = Math.max(wmax, N.d); const f = py - N.y; off = Math.max(off, Math.abs(f)); }
      if (dir > 0 ? s >= s1 - 0.6 : s <= s1 + 0.6) break;
    }
    key('KeyW', false); out.push(`${name}: from ${s0.toFixed(0)} to ${s.toFixed(1)} of ${s1.toFixed(0)} m in ${t.toFixed(1)} s, slow ${(slow / 60).toFixed(1)} s, in the air ${(air / 60).toFixed(1)} s, at most ${wmax.toFixed(2)} m from the middle, ${off.toFixed(2)} m over or under the steps, now at ${P.pos.x.toFixed(1)}, ${P.pos.y.toFixed(1)}, ${P.pos.z.toFixed(1)}`);
  };
  run('up', 0, K.total, 1); run('down', K.total, 0, -1);
  // the last flight, and into the temple
  for (const [n, r0, r1] of [['up into the temple', 20.9, 9], ['out of the temple', 11.6, 20]]) {
    const c = Math.cos(K.end), z = Math.sin(K.end); P.place(K.x + c * r0, K.z + z * r0, 0); let t = 0, r = r0; key('KeyW', true); for (; t < 12; t += 1 / 60) { r = Math.hypot(P.pos.x - K.x, P.pos.z - K.z); const d = r1 < r0 ? -1 : 1; if (d < 0 ? r <= r1 + 0.3 : r >= r1 - 0.3) break; A.cam.yaw = Math.atan2(-(c * d), -(z * d)); A.tick(1 / 60, false); }
    key('KeyW', false); out.push(`${n}: r ${r.toFixed(1)} after ${t.toFixed(1)} s, y ${P.pos.y.toFixed(1)}`);
  }
  return out;
});
for (const l of r) log(l);
