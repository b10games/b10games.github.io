// ground heights and walls round L.w = [x, z], half width L.wr
const [x, z] = L.w, r = L.wr || 14;
log(await ev(([x, z, r]) => { const A = __app, E = A.era, T = E.T, rows = []; for (let j = -r; j <= r; j += 2) { const row = []; for (let i = -r; i <= r; i += 2) { const h = E.groundAt(x + i, z + j); row.push(h < -100 ? '  .  ' : h.toFixed(1).padStart(5)); } rows.push(String(Math.round(z + j)).padStart(5) + ' ' + row.join(' ')); }
  const c = E.cols.near(x, z, []).filter(c => Math.hypot(c.x - x, c.z - z) < r + 6).map(c => [c.r ? 'cyl' : 'box', +c.x.toFixed(1), +c.z.toFixed(1), c.r ? +c.r.toFixed(2) : [c.hx, c.hz, c.rot].map(v => +v.toFixed(2)).join('/'), +c.y0?.toFixed(1), +c.y1.toFixed(1), c.bridge ? 'bridge' : '', c.shelf ? 'shelf' : ''].join(' '));
  const pl = E.flora && E.flora.collidersNear ? E.flora.collidersNear(x, z, []).length / 5 : 0; return rows.join('\n') + '\n' + c.slice(0, 40).join('\n') + '\nplants ' + pl; }, [x, z, r]));
