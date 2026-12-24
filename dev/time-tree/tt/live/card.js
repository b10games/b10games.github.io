// pictures of the Time Tree for the front page: L.cd = [[age, name, eye[x,y,z], look[x,y,z], fov, hour, y is above the ground?, sprig [x, z, yaw] | null]…]
const names = [];
for (const [id, n, e, t, f, h, rel, s] of L.cd) {
  await ev(async ([id]) => { const A = __app; if (!A.eras[id]) await A.buildEra(id, () => {}); if (A.era !== A.eras[id]) A.switchEra(A.eras[id]); A.hud.show(false); }, [id]);
  await ev(([e, t, f, h, rel, s]) => { const A = __app, E = A.era, g = (x, z) => rel ? E.groundAt(x, z) : 0; A.setTime(h, true); if (s) A.player.place(s[0], s[1], s[2]); A.look(e[0], g(e[0], e[2]) + e[1], e[2], t[0], t[1], t[2]); A.camera.fov = f; A.camera.updateProjectionMatrix(); A.era.terrain && A.era.terrain.warm && A.era.terrain.warm(A.camera, 60); }, [e, t, f, h, rel, s]);
  await ticks(p, 60, true); await H.snap('cd_' + n); names.push('lv_f_cd_' + n);
}
await ev(() => { const A = __app; A.camera.fov = 55; A.camera.updateProjectionMatrix(); A.state = 'play'; A.hud.show(true); }); log(names.join(' '));
