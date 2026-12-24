// the forest's Time Tree with Sprig gliding towards it: L.cg = { e: eye, t: look, f, h, ahead, down, side, yawOff, n }
const names = [];
for (const c of L.cg) {
  await ev(async () => { const A = __app; if (A.era !== A.eras.forest) A.switchEra(A.eras.forest); A.hud.show(false); });
  await ev(([c]) => { const A = __app, P = A.player; A.setTime(c.h, true); A.look(...c.e, ...c.t); A.camera.fov = c.f; A.camera.updateProjectionMatrix(); A.era.terrain.warm(A.camera, 80); const V = A.camera.position.constructor, d = new V(c.t[0] - c.e[0], c.t[1] - c.e[1], c.t[2] - c.e[2]).normalize(), r = new V(-d.z, 0, d.x).normalize(), at = new V(...c.e).addScaledVector(d, c.ahead).addScaledVector(r, c.side); at.y -= c.down; const yaw = Math.atan2(d.x, d.z) + c.yawOff;
    if (!P.__up) P.__up = P.update; P.update = (dt) => { P.pos.copy(at); P.vel.set(Math.sin(yaw) * 9.5, -2, Math.cos(yaw) * 9.5); P.mode = 'glide'; P.ground = false; P.yaw = yaw; P.finish(dt, 0); }; }, [c]);
  await ticks(p, 90, true); await H.snap('cg_' + c.n); names.push('lv_f_cg_' + c.n);
}
await ev(() => { const A = __app, P = A.player; P.update = P.__up; delete P.__up; P.mode = 'air'; P.place(150, 900, 0); A.camera.fov = 55; A.camera.updateProjectionMatrix(); A.state = 'play'; A.hud.show(true); }); log(names.join(' '));
