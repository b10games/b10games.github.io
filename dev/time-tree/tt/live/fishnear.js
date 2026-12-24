// L.fn = { hour, list: [['s', i, dx, dy, dz] | ['c', i, dx, dy, dz]], name }: a shoal or a carp from close by
const F = L.fn; const nm = [];
await ev((F) => { const a = __app; a.setTime(F.hour, true); if (!a.lake.mayor) a.lake.make(); }, F);
for (const [i, c] of F.list.entries()) {
  const aim = () => ev((c) => { const a = __app, f = a.lake.fish, q = c[0] === 's' ? f.shoals[c[1]].p : (() => { const C = f.carp[c[1]]; return { x: C.x + Math.cos(C.a) * C.r, y: C.y ?? 0, z: C.z + Math.sin(C.a) * C.r * 0.8 }; })(); a.player.place(q.x + c[2] * 3, q.z + c[4] * 3, 0, q.y - 3); a.look(q.x + c[2], q.y + c[3], q.z + c[4], q.x, q.y, q.z); return [q.x, q.y, q.z].map(v => +v.toFixed(1)); }, c);
  await aim(); await ticks(p, 60, false); await aim(); await ticks(p, 1, true); await aim(); await ticks(p, 1, true); log(JSON.stringify(await aim())); await H.snap(F.name + i); nm.push('lv_f_' + F.name + i);
}
log(nm.join(' ')); await ev(() => { __app.state = 'play'; });
