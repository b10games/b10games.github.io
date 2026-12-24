// the wooden flowers on the giant trees: L.tq = [[tree, 'near'|'far'|'on'|'foot', hour]…]
const names = [];
for (const [i, v, h] of L.tq) {
  await ev(([i, v, h]) => { const a = window.__app, P = a.player, S = a.era.treetops[i]; if (P.ride) P.ride.dismount(true); a.setTime(h, true); a.state = 'play';
    const E = { near: [S.x + 17, S.y + 10, S.z + 15], far: [S.x + 120, S.y - 60, S.z + 90], foot: [S.x + 60, a.era.groundAt(S.x + 60, S.z + 40) + 2, S.z + 40], low: [S.x + 19, S.y - 7, S.z + 14], in: [S.x + 4.4, S.y + 2.2, S.z + 3.2] }[v];
    if (v === 'on') { P.place(S.x, S.z, 2.2, S.y + 0.1); a.cam.yaw = 2.2 + Math.PI; a.cam.pitch = 0.2; a.cam.snap(P.pos, a.cam.yaw); return; }
    P.place(S.x + 0.6, S.z, 0, S.y + 0.1); a.look(E[0], E[1], E[2], S.x, S.y + (v === 'far' ? -14 : v === 'foot' ? -10 : v === 'in' ? 1.2 : 1), S.z); }, [i, v, h]);
  await H.settle(v === 'far' || v === 'foot' ? 1.2 : 0.8); const n = `tp_${i}${v}`; await H.snap(n); names.push('lv_f_' + n);
}
log(names.join(' '));
