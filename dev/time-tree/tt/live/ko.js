// lose on purpose: where does Sprig wake up, and what is said? L.kb = 'gloamhorn' | 'aegis' | 'mournwing' | null (an ordinary knock-out), L.kp = [x, z] where to walk in from
const b = L.kb, r = await ev(async ([b, kp]) => {
  const A = __app, P = A.player, B = A.boss, E = A.era; window.__ko = { toasts: [] }; const ot = A.hud.toast; if (!A.__t0) { A.__t0 = ot; A.hud.toast = function (h, c) { (window.__ko.toasts || []).push([+(A.t).toFixed(1), h]); return ot.call(this, h, c); }; }
  A.prog.items.dew = 1; P.place(kp[0], kp[1], 0); A.cam.snap(P.pos, P.yaw + Math.PI); A.state = 'play'; return { era: E.id, boss: B && B.id, state: B && B.state, from: kp };
}, [b, L.kp]); log(JSON.stringify(r));
if (b) { // walk in along a straight line towards the middle until it wakes
  const c = await ev(() => { const c = __app.boss.c; return [c.x, c.z]; });
  for (let i = 0; i < 12; i++) { const d = await ev(([c]) => { const A = __app, P = A.player, d = Math.hypot(c[0] - P.pos.x, c[1] - P.pos.z); A.cam.yaw = Math.atan2(-(c[0] - P.pos.x), -(c[1] - P.pos.z)); return [d, !!A.boss.awake, A.state]; }, [c]); if (d[1]) { log('awake at', d[0].toFixed(1)); break; } await H.hold('KeyW', 1); await ticks(p, 20); }
  await H.hold('KeyW', 0);
  if (!(await ev(() => !!__app.boss.awake))) { log('woken by hand'); await ev(() => __app.boss.wake()); await ticks(p, 10); }
  for (let i = 0; i < 60; i++) { const s = await ev(() => __app.state); if (s === 'play' && i > 1) break; if (s === 'cine') await ev(() => { const d = __app.director; d && d.finish && d.finish(false); }); if (s === 'talk') await H.key('Escape'); await ticks(p, 30); }
}
log('before', JSON.stringify(await ev(() => ({ at: [__app.player.pos.x, __app.player.pos.y, __app.player.pos.z].map(v => +v.toFixed(1)), st: __app.state, boss: __app.combat.boss && __app.combat.boss.id, awake: __app.boss && __app.boss.awake }))));
await ev(() => { const P = __app.player; P.inv = 0; P.safe = 0; P.hp = 1; P.hurt(999, null, 0); });
for (let i = 0; i < 30; i++) { await ticks(p, 30); if (await ev(() => __app.player.mode !== 'ko' && __app.state === 'play')) break; }
await ticks(p, 200);
log('after', JSON.stringify(await ev(([b]) => { const A = __app, P = A.player, c = b && A.boss.c; return { at: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)), ground: +A.era.groundAt(P.pos.x, P.pos.z).toFixed(1), hp: P.hp, dew: A.prog.items.dew, awake: A.boss && A.boss.awake, dist: c ? +Math.hypot(P.pos.x - c.x, P.pos.z - c.z).toFixed(1) : null, facing: c ? +((Math.atan2(c.x - P.pos.x, c.z - P.pos.z) - P.yaw) % 6.283).toFixed(2) : null, toasts: window.__ko.toasts }; }, [b])));
await H.snap('ko_' + (b || 'plain'));
