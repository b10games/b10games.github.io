const { open, close } = require('./lib');
(async () => {
  const { p } = await open({ query: '?q=low' });
  const r = await p.evaluate(() => { const a = __app, C = a.era.cols, E = a.era, out = [];
    for (let k = 0; k < 64; k++) { const an = k / 64 * 6.2832; for (const rr of [32, 35, 38, 42, 46]) {
      const x = -40 + Math.sin(an) * rr, z = -60 + Math.cos(an) * rr, g = E.groundAt(x, z);
      const blocked = C.near(x, z, []).some(c => C.over(c, x, z, 2.5) && c.y1 > g - 0.5);
      if (blocked) continue;
      const sl = Math.max(Math.abs(E.groundAt(x + 1.5, z) - E.groundAt(x - 1.5, z)), Math.abs(E.groundAt(x, z + 1.5) - E.groundAt(x, z - 1.5))) / 3;
      const dp = Math.hypot(x - E.portal.x, z - E.portal.z), ds = Math.hypot(x + 207, z + 71), dc = Math.hypot(x + 182, z + 18);
      if (sl < 0.45 && dp > 22) out.push([+an.toFixed(2), rr, +x.toFixed(1), +z.toFixed(1), +g.toFixed(1), +sl.toFixed(2), +dp.toFixed(0), +ds.toFixed(0), +dc.toFixed(0)]); } }
    return out; });
  console.log(r.length); for (const q of r) console.log(JSON.stringify(q));
  await close();
})();
