// the hero is far away all night and comes back in the morning: is everybody there to be seen?   (this was the bug: they stood on their places, invisible)
const run = (h0, h1, back) => ev(async ([h0, h1, back]) => {
  const A = __app, T = A.town.towns ? A.town.towns[0] : A.town, C = T.plan, dt = 0.25; A.sky.time = h0; T.hour = -1; const P = { x: C.CX + 3, y: 28, z: C.CZ + 20 }, F = { x: C.CX + 900, y: 30, z: C.CZ + 900 }, c0 = A.camera.position.clone();
  const st = T.strike, dg = T.dig; T.strike = T.dig = () => {}; for (let i = 0; i < 40; i++) T.update(dt, P, 0, A.camera, null);
  // away: hero and camera far off, the hours go by
  A.camera.position.set(F.x, 40, F.z); A.camera.updateMatrixWorld(); const n = ((h1 - h0 + 24) % 24) * 60 / dt; for (let i = 0; i < n; i++) { A.sky.time = (A.sky.time + dt / 60) % 24; T.update(dt, F, 0, A.camera, null); }
  // back again
  A.camera.position.copy(c0); A.camera.position.set(C.CX, 34, C.CZ + 30); A.camera.updateMatrixWorld(); for (let i = 0; i < 8; i++) T.update(0.05, P, 0, A.camera, null); T.strike = st; T.dig = dg;
  const o = T.people.map(v => v.id + ':' + (v.inside ? (v.act === 'in' ? 'asleep' : 'INVISIBLE(' + v.act + ')') : 'ok')); return A.sky.time.toFixed(1) + ' h: ' + o.join(' ');
}, [h0, h1, back]);
log('night away, back in the morning:', await run(22.5, 8.5)); log('away from noon to midnight:', await run(12.2, 0.5)); log('away from 3 to 10:', await run(3, 10));
