// lanterns: some in hands (dark and lit), and the sky full of them
if (await ev(() => __app.era.id) !== 'forest') await H.goEra('forest');
await ev(async () => { const A = __app, M = await import('./js/world/lanterns.js?v=' + Date.now()); const old = window.__lan; if (old) { for (const l of old.L) l.dispose(); old.S.dispose(); }
  A.hud.show(false); A.player.place(150, 898, Math.PI); A.sky.time = 20.9; A.sky.frozen = true; if (A.town) A.town.hour = -1; A.player.rig.root.visible = A.player.rig.tailMesh.visible = false; const g = A.era.groundAt(150, 890) + 0.07, L = [];
  const mk = (o, x, y, z, on, a = 0) => { const l = new M.Lantern(o); l.root.position.set(x, g + y, z); l.root.rotation.y = a; l.light(on, true); A.era.scene.add(l.root); L.push(l); };
  mk({ color: M.PAPER[0], word: 'hello', ribbon: true }, 149.4, 1, 890, 1); mk({ color: M.PAPER[5] }, 150.1, 1, 890, 1); mk({ color: M.PAPER[8] }, 150.7, 1, 890, 1); mk({ color: M.PAPER[0], word: 'hello', ribbon: true }, 149.4, 0.35, 890, 0); mk({ color: M.PAPER[0], word: 'hello', ribbon: true, old: 1 }, 150.1, 0.35, 890, 0); mk({ color: M.PAPER[9] }, 150.7, 0.35, 890, 1);
  const S = new M.LanternSky(A.era.scene, 420); const V = A.era.village; for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, r = 3 + Math.random() * 10; S.add(150 + Math.cos(a) * r, g + 1.2, 880 + Math.sin(a) * r, Math.random() * 3); } for (const h of V.houses) for (let i = 0; i < 6; i++) S.add(h.x + Math.random() * 6 - 3, A.era.groundAt(h.x, h.z) + 2, h.z + Math.random() * 6 - 3, Math.random() * 14); while (S.count < 420) { const x = -600 + Math.random() * 1500, z = -400 + Math.random() * 1200; S.add(x, A.era.groundAt(x, z) + 2, z, Math.random() * 40); } S.go(0);
  window.__lan = { L, S }; });
await ticks(p, 3);
const cam = async (n, e, l, f, k = 6) => { await ev(([e, l, f]) => { const A = __app, g = A.era.groundAt(150, 890); A.camera.fov = f; A.camera.updateProjectionMatrix(); A.look(e[0], g + e[1], e[2], l[0], g + l[1], l[2]); if (A.era.terrain && A.era.terrain.warm) A.era.terrain.warm(A.camera, 60); }, [e, l, f]); for (let i = 0; i < k; i++) { await ev(() => { for (const l of __lan.L) l.update(1 / 60); }); await ticks(p, 1); } await H.snap('ln_' + n); };
await cam('a', [150.05, 0.75, 891.9], [150.05, 0.72, 890], 40, 20);
for (const [n, t] of [['b', 5], ['c', 16], ['d', 45], ['e', 120]]) { await ev((t) => { __lan.S.t = t; __lan.S.update(0); }, t); await cam(n, n === 'b' ? [150.6, 2.3, 902] : [163, 17, 934], n === 'b' ? [140, 14, 800] : [113, 40, 700], 50, 6); }
log('FILES lv_f_ln_a lv_f_ln_b lv_f_ln_c lv_f_ln_d lv_f_ln_e');
