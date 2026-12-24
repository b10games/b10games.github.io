// the same view at many hours. L.dh = [hours], L.dn tag, L.dp = [x, z, look x, look z]
const q = L.dp || [60, 830, 0, 780];
await ev(([q]) => { const A = __app, P = A.player; P.place(q[0], q[1], Math.atan2(q[2] - q[0], q[3] - q[1])); A.cam.yaw = Math.atan2(-(q[2] - q[0]), -(q[3] - q[1])); A.cam.pitch = 0.12; A.cam.snap(P.pos, P.yaw + Math.PI); A.state = 'play'; A.setTime(12, true); }, [q]); await H.settle(1);
for (const h of L.dh) { await ev(([h]) => { __app.setTime(h, true); __app.leafK = __app.sky.night; }, [h]); await ticks(p, 3); await H.snap('dk_' + (L.dn || 'f') + '_' + String(Math.round(h * 100)).padStart(4, '0')); }
