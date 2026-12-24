// up on the golden dome: walk to its top from the edge on every side, with W alone
const r = await ev(() => {
  const A = __app, P = A.player, T = A.era.T, [X, Z, R, Y] = T.DOME, out = []; A.setTime(10, true); A.state = 'play';
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; P.falling = false; P.place(X + Math.cos(a) * 11.8, Z + Math.sin(a) * 11.8, 0); const y0 = P.pos.y; let t = 0, jumps = 0, d = 99; A.key('KeyW', true); for (; t < 10; t += 1 / 60) { const dx = X - P.pos.x, dz = Z - P.pos.z; d = Math.hypot(dx, dz); if (d < 2.9) break; A.cam.yaw = Math.atan2(-dx, -dz); if (Math.hypot(P.vel.x, P.vel.z) < 1.5 && P.ground && t % 0.5 < 0.02) { A.key('Space', true); jumps++; } else A.key('Space', false); A.tick(1 / 60, false); } A.key('KeyW', false); A.key('Space', false); out.push(`${(a * 57.3).toFixed(0)}°: edge y ${y0.toFixed(1)} -> ${d.toFixed(1)} m from the middle after ${t.toFixed(1)} s, y ${P.pos.y.toFixed(1)}, jumps ${jumps}`); }
  return out;
}); for (const l of r) log(l);
