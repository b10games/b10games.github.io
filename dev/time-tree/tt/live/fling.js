// does anything ever throw Sprig through the ground or far to the side? Random runs, dashes and jumps on every isle, at L.fps ticks a second
const res = await ev(([fps, runs, seed]) => {
  const A = __app, P = A.player, T = A.era.T, out = []; A.state = 'play'; let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, dt = 1 / fps; const keys = ['KeyW', 'Space', 'ShiftLeft'], up = () => keys.forEach(k => A.key(k, false));
  const big = T.ISLANDS.filter(I => !I.small); let n = 0, bad = 0, worst = 0; const t0 = performance.now(), L = {};
  for (let r = 0; r < runs && performance.now() - t0 < 24000; r++) {
    const I = big[r % big.length], a = R() * 6.283, d = Math.sqrt(R()) * I.r * 0.85, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (A.era.cols.near(x, z, []).some(c => A.era.cols.over(c, x, z, 0.8)) || A.era.flora.collidersNear(x, z, []).some((v, q, F) => q % 5 === 0 && Math.hypot(x - F[q], z - F[q + 1]) < F[q + 2] + 0.8)) continue; up(); P.falling = false; P.mode = 'ground'; P.place(x, z, 0, T.height(x, z)); P.vel.set(0, 0, 0); P.st = P.maxSt; P.hp = P.maxHp; const yaw = R() * 6.283; let shift = false; n++;
    for (let k = 0; k < 2.5 * fps; k++) {
      A.cam.yaw = yaw; A.key('KeyW', true); if (k % Math.round(fps * 0.6) === 0) { A.key('ShiftLeft', false); } else if (k % Math.round(fps * 0.6) === 1) A.key('ShiftLeft', true); A.key('Space', R() < 0.04); const ox = P.pos.x, oy = P.pos.y, oz = P.pos.z, h0 = T.islandAt(ox, oz), I0 = h0 && h0.I.id; P.st = P.maxSt; P.hp = P.maxHp; A.combat.clear(); A.tick(dt, false); if (P.falling || P.mode === 'ko') break;
      const m = Math.hypot(P.pos.x - ox, P.pos.z - oz), h = T.islandAt(P.pos.x, P.pos.z), under = h && h.I.id === I0 && I0 ? T.topOf(h.I, P.pos.x, P.pos.z, h.u) - P.pos.y : 0; worst = Math.max(worst, m / dt);
      if (m > 23 * dt + 0.45 || (under > 1.3 && P.pos.y > I.y - 12)) { bad++; L[I.id] = (L[I.id] || 0) + 1; if (out.length < 14) out.push(`${I.id}: at ${ox.toFixed(1)}, ${oy.toFixed(1)}, ${oz.toFixed(1)} -> ${P.pos.x.toFixed(1)}, ${P.pos.y.toFixed(1)}, ${P.pos.z.toFixed(1)}: ${m.toFixed(1)} m in one step, ${under.toFixed(1)} m under the ground, mode ${P.mode}`); break; }
    }
  }
  up(); P.falling = false; P.place(5, 5, 0); return { n, bad, L, worst: worst.toFixed(0) + ' m/s', ms: Math.round(performance.now() - t0), out };
}, [L.fps || 30, L.runs || 600, L.seed || 7]);
log(JSON.stringify({ ...res, out: undefined })); for (const l of res.out) log(l);
