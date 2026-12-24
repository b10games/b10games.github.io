// the way on the map and the marker in the sky: L.wm = [[x, z, name]…]
for (const [x, z, n] of L.wm) {
  await ev(([x, z]) => { const A = __app, P = A.player; A.journal.close && A.journal.close(); A.state = 'play'; P.place(x, z, 0); }, [x, z]); await ticks(p, 40);
  // look towards the marker
  await ev(() => { const A = __app, P = A.player, m = A.era.guide.lead(A.quests.target(), 0.016); if (m) { A.cam.yaw = Math.atan2(-(m[0] - P.pos.x), -(m[1] - P.pos.z)); A.cam.pitch = 0.1; } }); await ticks(p, 60, true);
  log(n, await ev(() => { const A = __app, m = A.era.guide.lead(A.quests.target(), 0.016), e = document.getElementById('hMark'); return JSON.stringify({ m, text: e && e.textContent, cls: e && e.className, quest: A.quests.tracked() + '/' + A.quests.stepId(A.quests.tracked()) }); }));
  await H.snap('wm_' + n);
  await ev(() => { __app.journal.open('map'); }); await ticks(p, 20, true); await sleep(400); await p.screenshot({ path: 'out/lv_v_wm_' + n + '_map.png' }); await ev(() => __app.journal.close()); await ticks(p, 5);
}
