// the guests in Mossbrook: build the party (once), put everybody in their places, and take pictures from the views in L.pv
await ev(async (o) => {
  const A = __app, m = await import('./js/game/lantern_party.js' + (o.v || '')), h = await import('./js/world/heart.js'), hc = await import('./js/game/homecoming.js'); if (A.era.id !== 'forest') A.switchEra(A.eras.forest);
  h.heartIn(A.eras.forest, true); if (A.party && o.fresh) { A.party.end(true); } A.homing = A.homing || { test: 1 }; hc.clock(A, o.h || 20.9); A.player.place(150, 905, Math.PI); A.player.rig.root.visible = A.player.rig.tailMesh.visible = false;
  if (!A.party) { const t0 = performance.now(), P = new m.Party(A); await P.build(); P.begin(); window.__built = (performance.now() - t0).toFixed(0) + ' ms'; }
}, { v: L.pvv || '', fresh: !!L.fresh, h: L.h }); log('built in', await ev(() => window.__built)); await ticks(p, L.wait || 90);
log(await ev(() => __app.town.people.map(v => `${v.id}:${v.act}:${v.pos.x.toFixed(0)},${v.pos.z.toFixed(0)}${v.shown ? '' : ' HIDDEN'}`).join(' ')));
for (const [n, e, l, f] of L.pv || [['wide', [150, 7, 912], [150, 2, 872], 55]]) { await ev(([e, l, f]) => { const A = __app, g = A.era.groundAt(150, 880), V = A.camera.position.constructor; A.state = 'still'; A.camera.fov = f; A.camera.updateProjectionMatrix(); A.look(e[0], g + e[1], e[2], l[0], g + l[1], l[2]); }, [e, l, f || 50]); await ticks(p, 6); await ev(([e, l]) => { const A = __app, g = A.era.groundAt(150, 880); A.camera.position.set(e[0], g + e[1], e[2]); A.camera.lookAt(l[0], g + l[1], l[2]); A.camera.updateMatrixWorld(); A.render(); }, [e, l]); await H.snap('pa_' + n); }
await ev(() => { __app.state = 'play'; });
log(await ev(() => 'draw calls ' + __app.renderer.info.render.calls + ' triangles ' + __app.renderer.info.render.triangles));
