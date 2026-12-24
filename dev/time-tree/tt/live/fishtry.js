// pictures of the fish: L.ft = { hour, bell, at: [x, y, z], look: [x, y, z], n (ticks before), name }
const F = L.ft;
await ev((F) => { const a = __app; a.setTime(F.hour, true); if (F.bell !== undefined) { a.prog.flags.lakeBell = F.bell; a.lake.sync(); } }, F);
for (const [i, c] of F.cams.entries()) {
  await ev((c) => { const a = __app; a.player.place(c[0] + (c[6] || 0), c[2] + (c[7] || 0), 0, c[1] - (c[8] || 0)); a.look(...c.slice(0, 6)); }, c); await ticks(p, F.n || 90, false); await ticks(p, 2, true); await H.snap('f_' + F.name + i);
}
log(await ev(() => { const a = __app, f = a.lake.fish, r = a.renderer.info; return JSON.stringify({ st: a.state, on: f && f.on, under: a.under.on, kj: f && +f.kj.toFixed(2), shoal: f && f.shoals.map(s => [s.p.x, s.p.y, s.p.z].map(v => Math.round(v)).join(',')).join(' '), calls: r.render.calls, tri: r.render.triangles, prog: r.programs.length }); })); await ev(() => { __app.state = 'play'; });
