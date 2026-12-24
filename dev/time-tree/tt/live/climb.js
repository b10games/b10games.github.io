// can somebody climb the shelves of a Skyspire? L.spire (0..3): runs and jumps with the keys from shelf to shelf
const r = await ev(([n]) => {
  const A = __app, E = A.era, P = A.player, T = [[-520, 520], [-735, 690], [-850, 470], [-615, 355]][n], L = E.cols.all.filter(c => c.shelf && !c.off && Math.hypot(c.x - T[0], c.z - T[1]) < 26 && c.y1 - c.y0 < 1.3).sort((a, b) => a.y1 - b.y1);
  const key = (c, on) => { if (on !== A.input.down.has(c)) A.key(c, on); }, log = []; const f = L[0], roots = E.cols.all.filter(c => c.bark && !c.rim && !c.off && Math.hypot(c.x - T[0], c.z - T[1]) < 34);
  const W = E.spires[n].way, lane = [W.end[0], W.end[2], W.end[1]], fd = Math.hypot(W.foot[0] - T[0], W.foot[1] - T[1]) + 3, fa = Math.atan2(W.foot[0] - T[0], W.foot[1] - T[1]);
    { const sx = T[0] + Math.sin(fa) * fd, sz = T[1] + Math.cos(fa) * fd; P.place(sx, sz, fa + Math.PI, E.groundAt(sx, sz)); } A.setTime(11, true); let up = false; A.cam.snap(P.pos, P.yaw + Math.PI); A.state = 'play'; let at = -1, t = 0, tries = 0, best = -1, fell = 0, slow = [], t0 = 0, jp = 0, sp = 0;
  while (at < L.length - 1 && t < 900) {
    const on = P.ground ? L.findIndex(c => Math.abs(P.pos.y - c.y1) < 0.2 && Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < c.r + 0.3) : -2; if (on !== -2 && on !== at) { if (on < at) fell++; else if (t - t0 > 12) slow.push([on, +(t - t0).toFixed(0)]); at = on; t0 = t; best = Math.max(best, at); } if (P.ground && at >= 0 && on < 0 && P.pos.y < L[at].y1 - 1) at = -1;
    if (t - t0 > 25 || at >= L.length - 1) break; if (at < 0 && P.ground && P.pos.y > lane[2] - 0.7) up = true; if (at < 0 && P.pos.y < lane[2] - 3) up = false; const LX = lane[0] - W.foot[0], LZ = lane[1] - W.foot[1], LL = Math.hypot(LX, LZ), pr = Math.min(LL, Math.max(0, ((P.pos.x - W.foot[0]) * LX + (P.pos.z - W.foot[1]) * LZ) / LL) + 2.2) / LL, N = at < 0 && !up ? { x: W.foot[0] + LX * pr, z: W.foot[1] + LZ * pr, y1: lane[2], r: 0.5 } : L[at + 1], dx = N.x - P.pos.x, dz = N.z - P.pos.z, d = Math.hypot(dx, dz);
    // round the trunk rather than through it
    const px = P.pos.x - T[0], pz = P.pos.z - T[1], out = Math.hypot(px, pz); let wx = dx / d, wz = dz / d; const cross = wx * px / out + wz * pz / out; if (cross < -0.05 && d > 2.6 && (at >= 0 || up)) { wx += px / out * 0.5; wz += pz / out * 0.5; }
    A.cam.yaw = Math.atan2(-wx, -wz); key('KeyW', d > 0.5); key('ShiftLeft', false); const edge = at < 0 ? false : Math.hypot(P.pos.x - L[at].x, P.pos.z - L[at].z) > L[at].r - 0.5;
    if (Math.hypot(P.pos.x - (L.px || 0), P.pos.z - (L.pz || 0)) > 0.25) { L.px = P.pos.x; L.pz = P.pos.z; L.pt = t; } const stuck = t - (L.pt || 0) > 0.35;
    let sph = false; if (P.ground && (stuck || (at < 0 ? up : edge))) { sph = true; } else if (!P.ground && P.jumps === 1 && P.vel.y < 1.2 && (P.pos.y < N.y1 + 0.5 || d > N.r + 1)) sph = true; else if (!P.ground && P.jumps >= 2 && P.vel.y < -1 && d > N.r * 0.8 && P.pos.y > N.y1 - 0.2) sph = 'hold';
    if (sph === true) { if (!A.input.down.has('Space')) A.key('Space', true); else A.key('Space', false); } else if (sph === 'hold') key('Space', true); else key('Space', false);
    A.tick(1 / 60, false); t += 1 / 60;
  }
  for (const c of ['KeyW', 'Space', 'ShiftLeft']) key(c, false); return { shelves: L.length, reached: at, best, seconds: +t.toFixed(0), fell, slow, at: P.pos.toArray().map(v => +v.toFixed(1)), lane, y: +(P.pos.y - (L[0].y1 - 2.8)).toFixed(1), top: L.length ? +(L[L.length - 1].y1 - L[0].y1).toFixed(1) : 0 };
}, [L.spire || 0]); log('spire ' + (L.spire || 0) + ' ' + JSON.stringify(r)); await ticks(p, 20); await H.snap('climb' + (L.spire || 0));
