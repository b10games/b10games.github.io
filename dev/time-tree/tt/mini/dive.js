// Burdock and Sprig under water with real keys: node mini/dive.js <scene[,scene]> (env EVERY, COLS, CW, TAG, HOUR, Q)
const { openLake } = require('./lakeworld');
const W = 'KeyW', S = 'ShiftLeft';
const SCENES = {
  in: { at: [668, 640, 1.75], bug: 1, run: [[W, 0, 14]], t: 14 },
  walk: { at: [820, 640, -1.2], bug: 1, run: [[W, 0, 12], ['KeyD', 4, 7], [S, 8, 12]], t: 12 },
  off: { at: [800, 640, -1.2], bug: 1, run: [[W, 0, 2], ['KeyE', 3, 3.1]], t: 10 },
  swim: { at: [800, 640, -1.2], moss: 1, run: [['KeyC', 1, 1.1], [W, 1.2, 12], [S, 5, 8], ['Space', 10, 13]], look: [[1.2, 0.55], [4, -0.05], [7, -0.35], [9, 0.2]], t: 13 },
  hang: { at: [800, 640, -1.2], moss: 1, run: [['KeyC', 0.5, 3]], look: [[0, 0.2]], t: 7 },
  out: { at: [760, 640, -1.75], bug: 1, run: [[W, 0, 16]], t: 16 }
};
(async () => {
  const want = (process.argv[2] || 'in').split(',').filter(x => SCENES[x]), every = +(process.env.EVERY || 1), t0 = Date.now(), { p, errs, close, sheet } = await openLake({ w: 900, h: 540, q: process.env.Q || 'high' });
  await p.evaluate(async (hour) => {
    const { BeetleRiding } = await import('/games/time-tree/js/actors/beetle.js'); A.prog.flags.burdock = 1; A.state = 'play'; A.sky.time = hour; A.R = new BeetleRiding(A, A.era); A.hud.steeds = A.hud.steeds || (() => {});
    A.each = () => { const P = A.player; A.R.update(1 / 60); A.UU.uTime.value -= 1 / 60; A.UU.uPlayer.value.copy(P.pos); A.world(1 / 60); A.under.window(1 / 60, P.pos, P.ride || P.below ? 1 : 0); };
  }, +(process.env.HOUR || 11));
  for (const id of want) { const S = SCENES[id], cells = [];
    await p.evaluate(([S]) => { const P = A.player, b = A.R.b; if (A.R.on) A.R.dismount(true); A.reset(); A.log.length = 0; for (const c of [...A.input.down]) A.key(c, false); A.prog.flags.breathmoss = S.moss || 0; const [x, z, yaw] = S.at; A.cam.yaw = yaw + Math.PI; P.place(x, z, yaw, S.bug ? undefined : A.TT.LAKE_Y - 0.72); if (!S.bug) P.mode = 'swim';
      b.root.visible = !!S.bug; if (S.bug) { b.place ? b.place(x, z, yaw) : (b.pos.set(x, A.era.groundAt(x, z), z), b.yaw = yaw); A.R.mountUp(); A.R.hop = null; } A.cam.pitch = 0.14; A.cam.snap(P.pos, yaw + Math.PI); }, [S]);
    let t = 0; for (let k = 0; k <= S.t / every + 1e-6; k++) {
      const r = await p.evaluate(([S, t, n]) => { const b = A.R.b, P = A.player; for (let i = 0; i < n; i++) { const now = t + i / 60; for (const [c, a, z] of S.run) { const on = now >= a && now < z; if (c === 'KeyE') { if (now >= a && now < a + 1 / 60 && A.R.on) A.R.dismount(); } else if (on !== A.input.down.has(c)) A.key(c, on); } if (S.look) for (const [a, v] of S.look) if (now >= a) A.wantP = v; if (S.look && A.wantP !== undefined) A.cam.pitch += (A.wantP - A.cam.pitch) * 0.05; A.step(1); }
        A.render(); return { u: A.renderer.domElement.toDataURL('image/jpeg', 0.86), m: P.mode + (P.below ? ' below' : '') + (P.diving ? ' diving' : ''), y: P.pos.y, x: P.pos.x, z: P.pos.z, v: P.vel.length(), on: A.R.on, un: A.under.on, d: b.deep }; }, [S, t, Math.round(every * 60) * (k ? 1 : 0)]); t += k ? every : 0;
      cells.push({ t: `${id} ${t.toFixed(1)}s ${r.on ? 'riding' : r.m} y ${r.y.toFixed(1)} v ${r.v.toFixed(1)} (${r.x.toFixed(0)}, ${r.z.toFixed(0)}) ${r.un ? 'UNDER' : ''}`, u: r.u }); }
    await sheet(p, cells, 'dv_' + id + (process.env.TAG || '') + '.png', +(process.env.COLS || 5), +(process.env.CW || 360)); console.log(id, 'log', (await p.evaluate(() => A.log.filter(x => !/beetleStep/.test(x)).join(' '))).slice(0, 300)); }
  console.log('errors', errs.length, errs.slice(0, 3).join('\n').slice(0, 1800), Date.now() - t0, 'ms'); await close();
})();
