// Sprig walks over every rope bridge of the Sky Isles, both ways, with W alone (no jump): node t42_bridges.js [ticks a second = 60]
const { open, ticks, close } = require('./lib');
(async () => {
  const fps = +(process.argv[2] || 60), save = JSON.parse(require('fs').readFileSync('live_door.json', 'utf8')); save.flags.skyVisited = 1; save.flags.doorOpen = 1;
  const { b, p, errs, loadMs } = await open({ query: '?q=low', w: 640, h: 360, init: s => { localStorage.setItem('tt_save_v1', s); }, initArg: JSON.stringify(save), noLoop: true });
  const H = require('./help')(p, { pre: 'br_' }); await H.settle(0.3); await H.goEra('sky'); console.log('loaded in', loadMs, 'ms, era', await p.evaluate(() => __app.era.id), fps, 'ticks a second');
  const n = await p.evaluate(() => { const A = __app; A.state = 'play'; A.setTime(12, true); if (A.combat) A.combat.clear(); return A.era.T.BRIDGES.length; }); let bad = 0;
  for (let i = 0; i < n; i++) for (const back of [0, 1]) {
    if (process.argv[3] !== undefined && process.argv[3] !== i + (back ? 'b' : '')) continue;
    for (let k = 0; k < 40 && await p.evaluate(() => __app.player.falling); k++) await new Promise(r => setTimeout(r, 100));
    const r = await p.evaluate(([i, back, fps]) => {
      const A = __app, P = A.player, B = A.era.T.BRIDGES[i], [x0, z0, x1, z1] = back ? [B[2], B[3], B[0], B[1]] : B, L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L;
      P.place(x0 - ux * 2, z0 - uz * 2, 0); P.vel.set(0, 0, 0); P.hp = P.maxHp; const y0 = P.pos.y; let t = 0, worst = 1e9, slow = 0, air = 0, tr = [], near = []; A.key('KeyW', true);
      while (t < 40) { A.cam.yaw = Math.atan2(-(x1 - P.pos.x), -(z1 - P.pos.z)); A.tick(1 / fps, false); t += 1 / fps; const v = Math.hypot(P.vel.x, P.vel.z), d = Math.hypot(x1 - P.pos.x, z1 - P.pos.z); if (t > 1) worst = Math.min(worst, v); if (v < 2 && t > 1) slow += 1 / fps; if (!P.ground) air += 1 / fps; if (Math.round(t * fps) % Math.round(fps / 4) === 0) { const s = (P.pos.x - x0) * ux + (P.pos.z - z0) * uz, q = (P.pos.x - x0) * -uz + (P.pos.z - z0) * ux; tr.push([t.toFixed(2), s.toFixed(1), q.toFixed(2), P.pos.y.toFixed(1), v.toFixed(1), P.ground ? 1 : 0].join(' ')); } if (d < 1.5 || P.falling) break; }
      A.key('KeyW', false); A.tick(1 / 60, false); return { a: back ? B[5] : B[4], b: back ? B[4] : B[5], L: Math.round(L), rise: +(P.pos.y - y0).toFixed(1), t: +t.toFixed(1), worst: +worst.toFixed(1), slow: +slow.toFixed(1), air: +air.toFixed(2), ok: Math.hypot(x1 - P.pos.x, z1 - P.pos.z) < 1.6 && !P.falling, tr };
    }, [i, back, fps]);
    if (!r.ok || r.slow > 0.5) bad++; const tr = r.tr; delete r.tr; if (process.argv[3] !== undefined || !r.ok) console.log('   t s q y v ground: ' + tr.join(' | ')); console.log((r.ok ? 'ok ' : 'NO ') + r.a.padEnd(11), r.b.padEnd(11), JSON.stringify(r));
  }
  console.log('bad', bad, 'errors', errs().length, errs().slice(0, 3)); await close(b); process.exit(bad || errs().length ? 1 : 0);
})().catch(e => { console.log('test fault', e); process.exit(2); });
