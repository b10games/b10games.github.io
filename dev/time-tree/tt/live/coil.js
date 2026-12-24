await ev(() => { const A = __app, S = A.era.portal.stand; A.player.place(S.x, S.z, 0); A.hud.show(false); A.sky.hold = 6; const T = A.era.T; const W = A.era.waters.map(w => w); window.__falls = T.STREAMS.filter(s => s.fall).map(s => [Math.round(s.fall.x), Math.round(s.fall.y), Math.round(s.fall.z)]); });
log(await ev(() => __falls));
const V = [[-2, 175, -22, 60, 260, -178, 40], [-2, 175, -22, 60, 260, -178, 12]]; let i = 0;
for (const v of V) { await ev(v => { const A = __app; A.camera.fov = v[6]; A.camera.updateProjectionMatrix(); A.look(...v.slice(0, 6)); }, v); await ticks(p, 6); await H.snap('coil' + i++); }
await ev(() => { __app.state = 'play'; __app.sky.hold = null; });
