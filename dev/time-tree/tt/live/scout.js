// pictures from anywhere in any age: views/<L.v>.json = [{ n: name, era, h: hour, hero: [x, z], e: [x, y above the ground, z], l: [x, y (metres above the ground at e, or abs: true), z], f: fov, js: 'code run before' }]
const list = JSON.parse(require('fs').readFileSync('views/' + (L.v || 'a') + '.json', 'utf8')), files = [];
for (const v of list) {
  if (await ev(() => __app.era.id) !== v.era) { await H.goEra(v.era); }
  await ev((v) => { const A = __app; A.hud.show(false); if (v.hero) { A.player.place(v.hero[0], v.hero[1], v.hero[2] || 0); } A.sky.time = v.h; A.sky.frozen = true; if (A.town) A.town.hour = -1; A.state = 'play'; A.player.rig.root.visible = A.player.rig.tailMesh.visible = !!v.show; }, v);
  await ticks(p, 3);
  const r = await ev((v) => { const A = __app, g = v.abs ? 0 : A.era.groundAt(v.e[0], v.e[2]), e = [v.e[0], v.e[1] + g, v.e[2]], l = [v.l[0], v.l[1] + (v.abs ? 0 : g), v.l[2]]; if (v.js) (0, eval)('(' + v.js + ')')(A); A.camera.fov = v.f || 50; A.camera.updateProjectionMatrix(); A.look(...e, ...l); if (A.era.terrain && A.era.terrain.warm) A.era.terrain.warm(A.camera, 60); return { g, y: A.player.pos.y }; }, v);
  await ticks(p, v.k || 24); await H.snap('sc_' + v.n); files.push('lv_f_sc_' + v.n);
}
await ev(() => { __app.state = 'play'; __app.sky.frozen = false; __app.player.rig.root.visible = __app.player.rig.tailMesh.visible = true; }); log('FILES ' + files.join(' '));
