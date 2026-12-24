const { open, ticks, close, OUT } = require('./lib.js');
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/t21_people.js', 'utf8');
const SAVE = eval('(' + src.slice(src.indexOf('const SAVE = {') + 13, src.indexOf('};', src.indexOf('const SAVE = {')) + 1) + ')');
(async () => {
  const { p, errs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('pr')) { sessionStorage.setItem('pr', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  await p.evaluate(() => { __app.play(); __app.setTime(14, true); }); await ticks(p, 40);
  const r = await p.evaluate(() => {
    const out = [];
    for (const id of ['sable', 'juno', 'rook', 'kip', 'mei']) {
      const v = __app.town.find(id); if (!v) { out.push(id + ' none'); continue; }
      const g = v.goal; v.inside = false; v.goInside = false; v.path = null; if (g) v.place(g.x, g.z, g.ry ?? v.yaw); v.arrive();
      out.push(id + ' at ' + [v.pos.x, v.pos.y, v.pos.z].map(n => n.toFixed(2)).join(',') + ' act ' + v.act + ' faceYaw ' + (v.faceYaw ?? v.yaw).toFixed(2) + ' spot ' + JSON.stringify(g && { x: +g.x.toFixed(2), z: +g.z.toFixed(2), ry: g.ry, act: g.act }));
    }
    return out;
  });
  console.log(r.join('\n'));
  // walk up to Sable from the street side, like a player: start 6 m in front of her and walk towards her
  for (const id of ['sable', 'juno', 'mei', 'rook']) {
    const res = await p.evaluate((id) => {
      const v = __app.town.find(id), P = __app.player, a = v.faceYaw ?? v.yaw;
      P.place(v.pos.x + Math.sin(a) * 6, v.pos.z + Math.cos(a) * 6, a + Math.PI, 0); __app.cam.snap(P.pos, a + Math.PI + Math.PI);
      return [v.pos.x, v.pos.z, a];
    }, id);
    await ticks(p, 20);
    await p.evaluate(() => { __app.key('KeyW', true); });
    let best = null;
    for (let i = 0; i < 90; i++) {
      await ticks(p, 2);
      const s = await p.evaluate((id) => { const v = __app.town.find(id), P = __app.player; const t = __app.town.talkTarget(P.pos, P.yaw); return { d: Math.hypot(v.pos.x - P.pos.x, v.pos.z - P.pos.z), y: P.pos.y, g: P.ground, t: t && t.id }; }, id);
      if (!best || s.d < best.d) best = s;
      if (s.t === id) { best.got = true; break; }
    }
    await p.evaluate(() => { __app.key('KeyW', false); });
    console.log(id, 'walk-up closest', JSON.stringify(best));
  }
  // a picture of Sable in her tent, from the street
  await p.evaluate(() => { const v = __app.town.find('sable'), a = v.faceYaw ?? v.yaw, P = __app.player; P.place(v.pos.x + Math.sin(a) * 9 + Math.cos(a) * 3, v.pos.z + Math.cos(a) * 9 - Math.sin(a) * 3, a + Math.PI, 0);
    __app.look(v.pos.x + Math.sin(a) * 5.2 + Math.cos(a) * 1.6, v.pos.y + 2.0, v.pos.z + Math.cos(a) * 5.2 - Math.sin(a) * 1.6, v.pos.x, v.pos.y + 0.9, v.pos.z); });
  for (let i = 0; i < 8; i++) await ticks(p, 4, i === 7);
  await p.screenshot({ path: OUT + 'cpeo_12_sable_tent.png' });
  await p.evaluate(() => { __app.setTime(22, true); }); for (let i = 0; i < 8; i++) await ticks(p, 4, i === 7);
  await p.screenshot({ path: OUT + 'cpeo_13_sable_tent_night.png' });
  console.log('errors', JSON.stringify(errs()));
  await close();
})();
