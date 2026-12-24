const r = await ev(() => { const A = __app, E = A.era, out = []; const R = new (Object.getPrototypeOf(A.camera).constructor === Object ? Object : Object)(); 
  const T = A.town.towns ? A.town.towns[0] : A.town; const o = [];
  for (const [x, z] of [[150, 890], [149, 886], [152, 893], [146, 884], [160, 884], [150, 897], [140, 880], [155, 873]]) { const g = E.groundAt(x, z), c = E.cols.over ? E.cols.over(x, z, g + 3) : null; const tg = T.ground(x, z); A.player.place(x, z, 0); A.tick(1 / 60, false); for (let i = 0; i < 20; i++) A.tick(1 / 60, false); o.push([x, z, 'terrain', +g.toFixed(2), 'town', +tg.toFixed(2), 'hero', +A.player.pos.y.toFixed(2)]); }
  const vs = T.people.filter(v => Math.hypot(v.pos.x - 150, v.pos.z - 880) < 22).map(v => [v.id, +v.pos.x.toFixed(1), +v.pos.z.toFixed(1), +v.pos.y.toFixed(2)]);
  return { o, vs, P: E.VP || null }; });
for (const l of r.o) log(l.join(' ')); log(JSON.stringify(r.vs));
