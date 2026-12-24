// Sprig's head, from the front, the back and above
await ev(() => { const A = __app, S = { x: 20, z: 40 }; A.player.rig.root.visible = A.player.rig.tailMesh.visible = true; A.player.place(S.x, S.z, 0); A.hud.show(false); A.sky.hold = 10; A.state = 'play'; });
await ticks(p, 20); const o = await ev(() => { const P = __app.player.pos; return [P.x, P.y, P.z, __app.player.yaw]; }); let i = 0;
for (const [dx, dy, dz] of [[0, 1.35, 1.6], [0, 1.35, -1.6], [1.6, 1.3, 0], [0.01, 3, 0.4]]) { await ev(([o, d]) => { const A = __app; A.camera.fov = 34; A.camera.updateProjectionMatrix(); A.look(o[0] + d[0], o[1] + d[1], o[2] + d[2], o[0], o[1] + 1.12, o[2]); }, [o, [dx, dy, dz]]); await ticks(p, 4); await H.snap('spr' + i++); }
await ev(() => { __app.state = 'play'; __app.sky.hold = null; });
