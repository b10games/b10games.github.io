const { open, ticks, close } = require('./lib');
(async () => {
  const { p } = await open({ query: '?q=low' });
  const r = await p.evaluate(() => { const a = __app, C = a.era.cols;
    const L = C.near(-61, -81, []).filter(c => C.over(c, -61, -81, 0.2)).map(c => ({ x: +c.x.toFixed(1), z: +c.z.toFixed(1), r: +c.r.toFixed(1), y0: +c.y0.toFixed(1), y1: +c.y1.toFixed(1), shelf: !!c.shelf, d: +Math.hypot(c.x + 61, c.z + 81).toFixed(1) }));
    // free ground around the seed spot: points within 12 m not inside any collider at ground height
    const free = []; for (let a2 = 0; a2 < 16; a2++) for (const rr of [2, 4, 6, 8, 10, 14, 18]) { const x = -61 + Math.cos(a2 / 16 * 6.283) * rr, z = -81 + Math.sin(a2 / 16 * 6.283) * rr, g = a.era.groundAt(x, z); const hit = C.near(x, z, []).some(c => C.over(c, x, z, 0.4) && c.y0 < g + 1.2 && c.y1 > g + 0.3); if (!hit) free.push([+x.toFixed(1), +z.toFixed(1), +g.toFixed(1), rr]); }
    return { L, nfree: free.length, free: free.slice(0, 12), tree: a.era.tree ? [a.era.tree.x, a.era.tree.z] : null };
  });
  console.log(JSON.stringify(r));
  await close();
})();
