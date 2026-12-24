// three people on their way: talk to each, and see that they stay
await ev(() => { __app.sky.frozen = false; });
for (const [id, hr] of [['basil', 10], ['juni', 12.02], ['pip', 9]]) {
  await ev(([h]) => { const A = __app; A.sky.time = h - 0.05; A.town.hour = -1; A.player.place(150, 905, 0); }, [hr]); await ticks(p, 6, false);
  let k = 0; for (; k < 60; k++) { const w = await ev(([id, h]) => { const A = __app, v = A.town.find(id); if (A.sky.time < h && k0()) A.sky.time = h; function k0() { return true; } return !v.inside && (v.act === 'play' || !!v.path && v.path.length > 0); }, [id, hr]); if (w && k > 1) break; await ticks(p, 20, false); }
  await ev(id => { const A = __app, v = A.town.find(id), f = [Math.sin(v.yaw), Math.cos(v.yaw)]; A.player.place(v.pos.x + f[0] * 2.4, v.pos.z + f[1] * 2.4, Math.atan2(-f[0], -f[1])); A.cam.snap(A.player.pos, A.player.yaw + Math.PI); }, id); await ticks(p, 14);
  const q = () => ev(id => { const A = __app, v = A.town.find(id), P = A.player.pos; return A.state + ' d ' + Math.hypot(v.pos.x - P.x, v.pos.z - P.z).toFixed(2) + ' at ' + v.pos.x.toFixed(1) + ',' + v.pos.z.toFixed(1) + ' act ' + v.act + ' path ' + (v.path ? v.path.length : 0) + ' | ' + document.getElementById('hPrompt').textContent; }, id);
  log(id, 'before E:', await q()); await H.key('KeyE'); await ticks(p, 6, false); log('   talking:', await q(), '| with', await ev(() => __app.dialogue.who && __app.dialogue.who.id)); if (id === 'juni') await H.snap('talk_' + id); await ticks(p, 240, false); log('   4 s later:', await q()); await ev(() => __app.dialogue.close()); await ticks(p, 20, false); log('   closed:', await q()); await ticks(p, 330, false); log('   5 s after that:', await q());
}
