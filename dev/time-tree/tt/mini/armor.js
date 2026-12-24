// A set of armour on Sprig, by itself: node mini/armor.js <set> [rarity,rarity] -> out/armor_<set>.png (env VIEWS=front,side,back,q)
const { openArena, sheet } = require('./arena.js');
(async () => {
  const set = process.argv[2] || 'halcyon', rars = (process.argv[3] || 'common,rare,legendary').split(','), views = (process.env.VIEWS || 'front,q,side,back').split(',');
  const { p, errs, close } = await openArena({ w: 520, h: 560, q: 'high', post: true, pitch: 0.2, night: !!process.env.NIGHT });
  const cells = await p.evaluate(async ([set, rars, views]) => {
    const L = await import('/games/time-tree/js/actors/armor_look.js'), AR = await import('/games/time-tree/js/game/armor.js'); const out = [], P = A.player, T = A.THREE;
    A.step(30);
    for (const r of rars) {
      const W = {}; for (const slot of AR.SLOTS) W[slot] = { id: set + slot + r, set, slot, rarity: r, lines: [] }; L.dressBean(P.rig, W); A.step(20);
      let tri = 0; P.rig.root.traverse(o => { if (o.isMesh && o.visible && o.geometry.index) tri += o.geometry.index.count / 3; });
      for (const v of views) {
        const cam = new T.PerspectiveCamera(30, 520 / 560, 0.1, 100), a = { front: 0, q: 0.75, side: 1.57, back: 3.14, bq: 2.4, top: 2.6 }[v] + P.yaw, d = 3.7; cam.position.set(P.pos.x + Math.sin(a) * d, P.pos.y + (v === 'top' ? 2.9 : 1.05), P.pos.z + Math.cos(a) * d); cam.lookAt(P.pos.x, P.pos.y + 0.68, P.pos.z);
        const k = A.camera; A.camera = cam; A.render(); A.camera = k; out.push({ t: set + ' ' + r + ' ' + v + ' · ' + Math.round(tri) + ' tris', u: A.renderer.domElement.toDataURL('image/jpeg', 0.9) });
      }
    } return out;
  }, [set, rars, views]);
  await sheet(p, cells, 'armor_' + set + (process.env.TAG || '') + '.png', views.length, 300); console.log('errors', errs.length, errs.slice(0, 3)); await close();
})();
