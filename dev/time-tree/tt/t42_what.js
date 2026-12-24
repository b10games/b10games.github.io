// what stands at a place of the Sky Isles: node t42_what.js x z [y]
const { open, close } = require('./lib');
(async () => {
  const save = JSON.parse(require('fs').readFileSync('live_door.json', 'utf8')); save.flags.skyVisited = 1; save.flags.doorOpen = 1;
  const { b, p } = await open({ query: '?q=low', w: 640, h: 360, init: s => { localStorage.setItem('tt_save_v1', s); }, initArg: JSON.stringify(save), noLoop: true });
  const H = require('./help')(p, { pre: 'br_' }); await H.settle(0.3); await H.goEra('sky');
  for (let i = 2; i + 1 < process.argv.length; i += 2) console.log(await p.evaluate(([x, z]) => {
    const E = __app.era, g = E.groundAt(x, z), L = [], out = []; E.cols.near(x, z, L); const f = v => typeof v === 'number' ? +v.toFixed(2) : v;
    for (const c of L) { const d = E.cols.push(c, x, z, 0.36, g + 0.25, g + 1.15); if (d || E.cols.over(c, x, z, 1)) out.push(JSON.stringify(Object.fromEntries(Object.entries(c).filter(([k]) => !['cs', 'sn', 'rim'].includes(k)).map(([k, v]) => [k, f(v)]))) + (d ? ' PUSHES ' + d.map(f) : '')); }
    const F = E.flora.collidersNear(x, z, []); for (let q = 0; q < F.length; q += 5) if (Math.hypot(F[q] - x, F[q + 1] - z) < F[q + 2] + 1.5) out.push('plant ' + F.slice(q, q + 5).map(f)); const v = { x: 0, y: 0, z: 0 }, pp = { x, y: g, z }; E.pushSolid && E.pushSolid(pp, 1.15, v); out.push('rock pushes to ' + f(pp.x - x) + ',' + f(pp.y - g) + ',' + f(pp.z - z));
    return [x, z].map(f) + ' ground ' + f(g) + '\n  ' + out.join('\n  ');
  }, [+process.argv[i], +process.argv[i + 1]]));
  await close(b); process.exit(0);
})().catch(e => { console.log('test fault', e); process.exit(2); });
