// the whole village straight from above, with everybody's place written on it   (L.box = [x0, x1, z0, z1])
const b = L.box || [40, 270, 780, 1000], cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2, hgt = (b[3] - b[2]) / 2 / Math.tan(25 * Math.PI / 180);
await ev(([cx, cz, hgt, h]) => { const A = __app; A.sky.time = h; A.state = 'still'; A.camera.fov = 50; A.camera.updateProjectionMatrix(); A.look(cx, 30 + hgt, cz + 0.5, cx, 30, cz); A.hud.root.style.display = 'none'; }, [cx, cz, hgt, L.h || 12]);
await ticks(p, 30); await H.snap('above');
const pts = await ev(() => { const A = __app, T = A.town, S = T.spots, V = A.camera.position.constructor, o = []; for (const k in S) { const s = S[k].door || S[k], q = new V(S[k].x, A.era.groundAt(S[k].x, S[k].z) + 1, S[k].z).project(A.camera); o.push([k, (q.x + 1) / 2, (1 - q.y) / 2, S[k].x, S[k].z]); } return o; });
require('fs').writeFileSync('/tmp/claude-0/s/796632787297/scratchpad/tt/out/above.json', JSON.stringify(pts)); log(pts.map(q => q[0] + ' ' + q[3].toFixed(0) + ',' + q[4].toFixed(0)).join(' | '));
await ev(() => { const A = __app; A.state = 'play'; A.camera.fov = 55; A.camera.updateProjectionMatrix(); A.hud.root.style.display = ''; A.cam.snap(A.player.pos, A.player.yaw + Math.PI); });
