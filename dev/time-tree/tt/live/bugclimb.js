// can Burdock climb Skyspire L.sp from L.dirs directions, all the way into the flower at its top? (no pictures)
const t0 = Date.now(), out = await ev(([sp, n]) => {
  const a = window.__app, P = a.player, R = a.riding, B = R.beetle, b = B.b, E = a.era, S = E.treetops[sp], out = []; a.state = 'play'; a.prog.flags.burdock = a.prog.flags.rodeBurdock = 1; a.god = true;
  for (let i = 0; i < n; i++) {
    const an = i / n * Math.PI * 2, x = S.x + Math.cos(an) * 30, z = S.z + Math.sin(an) * 30, yaw = Math.atan2(S.x - x, S.z - z); for (const c of [...a.input.down]) a.key(c, false); if (P.ride) P.ride.dismount(true); P.place(x, z, yaw); a.cam.yaw = yaw + Math.PI; b.root.visible = true; b.brain = null; B.riseT = -1; b.place(x, z, yaw, E.groundAt(x, z)); R.near = R.all[1]; R.mountUp(); for (let k = 0; k < 20; k++) a.tick(1 / 30, false);
    a.key('KeyW', true); a.key('ShiftLeft', true); let best = -1e9, t = 20, stuck = 0, res = null, hi = 0, wall = 0, falls = 0, was = 'ground';
    for (let k = 0; k < 1500; k++) { t++; a.cam.yaw = a.cam.yaw; const d = Math.hypot(S.x - b.pos.x, S.z - b.pos.z); if (b.mode === 'ground' && b.pos.y < S.y - 5 && d > 1) { const w = Math.atan2(S.x - b.pos.x, S.z - b.pos.z) + Math.PI; a.cam.yaw = w; } a.tick(1 / 30, false); if (b.mode === 'air' && was !== 'air') falls++; was = b.mode; hi = Math.max(hi, b.pos.y); if (b.mode === 'ground' && Math.abs(b.pos.y - S.y) < 0.4 && Math.hypot(S.x - b.pos.x, S.z - b.pos.z) < 6) { res = 'top'; break; } if (b.pos.y > best + 0.2) { best = b.pos.y; stuck = 0; } else if (++stuck > 300) { res = 'stuck'; break; } }
    out.push([(an * 180 / Math.PI).toFixed(0), res || 'time', (t / 30).toFixed(1) + ' s', 'y ' + b.pos.y.toFixed(1) + ' of ' + S.y.toFixed(1), b.mode, 'at', (b.pos.x - S.x).toFixed(1), (b.pos.z - S.z).toFixed(1), 'falls', falls].join(' '));
  } for (const c of [...a.input.down]) a.key(c, false); return out;
}, [L.sp, L.dirs]); log(out.join('\n')); log(((Date.now() - t0) / 1000).toFixed(1), 's');
