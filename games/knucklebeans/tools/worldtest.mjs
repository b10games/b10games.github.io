// Checks the world with numbers: ways, walls, edges, heights, bridges, speed.   node tools/worldtest.mjs [--map climb] [--only 1,2] (regions)
import { page, close } from './lib.mjs';
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; }, map = arg('map') || 'climb', only = arg('only')?.split(',').map(Number);
const { p, errs } = await page('games/knucklebeans/tools/world.html?q=1&map=' + map, { w: 320, h: 180, map }); let bad = 0;
const say = (ok, ...t) => { if (!ok) bad++; console.log(ok ? '  ok ' : ' BAD ', ...t); };
await p.waitForFunction(() => window.ready); console.log('load ms', await p.evaluate(() => window.loadMs));
for (let r = 0; r < 4; r++) {
  if (only && !only.includes(r)) continue;
  const o = await p.evaluate(async r => {
    const W = window.W, R = W.regions[r], G = W.ground, T = window.THREE, V = T.Vector3; W.setRegion(r); W.land.stand(false); const out = { name: R.name }, rnd = n => (Math.random() - .5) * 2 * n, spot = (rad = .6) => { for (;;) { const x = R.center.x + rnd(R.radius + 4), z = R.center.z + rnd(R.radius + 4); if (W.free(x, z, rad)) return new V(x, 0, z); } };
    // ways: 500 walkers per target, small and big ones
    const wait = async b => { W.flow.time = -1e9; W.flow.left = 0; W.flow.busy = false; for (let i = 0; i < 400; i++) { W.flow.update(b); if (!W.flow.busy) break; } W.flow.time = 1e12; };
    out.lost = []; out.slow = 0; for (const rad of [.4, .4, .8, 1.3, 2.4]) {
      const target = rad === .4 ? spot() : R.bossSpot.clone(); await wait([target]); let n = 0;
      for (let k = 0; k < (rad === .4 ? 500 : 200); k++) { const q = spot(rad), s = q.clone(), d = {}; let t = 0, L = q.distanceTo(target); W.push(q, rad); for (; t < 60; t += 1 / 30) { if (Math.hypot(q.x - target.x, q.z - target.z) < rad + 1) break; W.flow.dir(q.x, q.z, d, rad); W.move(q, d.x * 5 / 30, d.z * 5 / 30, rad); } if (t >= 60) { n++; if (out.lost.length < 12) out.lost.push([rad, +(s.x - R.center.x).toFixed(1), +(s.z - R.center.z).toFixed(1), +(q.x - R.center.x).toFixed(1), +(q.z - R.center.z).toFixed(1)]); } else out.slow = Math.max(out.slow, t * 5 / (L + 2)); } out['lost' + rad] = n; }
    // the figure that sleeps in the last region stands in the way until its fight begins: everybody has to find the way round it
    out.figure = 0; if (r === 3 && W.map.sky.figure?.solid) { W.land.stand(true); const target = R.entry.clone(); await wait([target]); for (let k = 0; k < 200; k++) { const rad = k % 2 ? .5 : 1.3, q = spot(rad), d = {}; let t = 0; for (; t < 60; t += 1 / 30) { if (Math.hypot(q.x - target.x, q.z - target.z) < rad + 1) break; W.flow.dir(q.x, q.z, d, rad); W.move(q, d.x * 5 / 30, d.z * 5 / 30, rad); } if (t >= 60) out.figure++; } W.land.stand(false); }
    W.flow.time = -1e9;
    // walls: thrown anywhere, pushed back to free ground
    out.stuck = 0; out.far = 0; for (let k = 0; k < 6000; k++) { const q = new V(R.center.x + rnd(60), 0, R.center.z + rnd(60)), a = q.clone(), rad = .3 + Math.random() * .9; for (let j = 0; j < 40; j++) W.push(q, rad); const d = G.at(q.x, q.z); if (d < rad - .25) out.stuck++; if (Math.hypot(q.x - a.x, q.z - a.z) > 30) out.far++; }
    // fast things never leave
    out.escaped = 0; for (let k = 0; k < 300; k++) { const q = spot(), a = Math.random() * 6.283; for (let i = 0; i < 40; i++) W.move(q, Math.sin(a) * 2.5, Math.cos(a) * 2.5, .5); if (Math.hypot(q.x - R.center.x, q.z - R.center.z) > R.radius + 8 || G.at(q.x, q.z) < .3) out.escaped++; }
    // heights against the model itself, steepness, steps
    const ground = []; R.group.traverse(m => { if (m.isMesh && m.userData.floor) ground.push(m); }); const ray = new T.Raycaster(), hits = []; out.err = 0; out.none = 0; let n = 0, steep = 0, step = 0, freeN = 0, all = 0;
    if (ground.length) { W.group.updateMatrixWorld(true); for (let k = 0; k < 400; k++) { const q = spot(.3), y = W.groundY(q.x, q.z); ray.set(new V(q.x, R.center.y + 60, q.z), new V(0, -1, 0)); const h = ray.intersectObjects(ground, false); if (!h.length) { out.none++; continue; } out.err = Math.max(out.err, Math.abs(h[0].point.y - y)); n++; } }
    for (let k = 0; k < 20000; k++) { const x = R.center.x + rnd(R.radius), z = R.center.z + rnd(R.radius); if (Math.hypot(x - R.center.x, z - R.center.z) > R.radius) continue; all++; if (!W.free(x, z, .5)) continue; freeN++; const y = W.groundY(x, z), a = Math.random() * 6.283, y2 = W.groundY(x + Math.sin(a), z + Math.cos(a)); if (!W.free(x + Math.sin(a), z + Math.cos(a), .1)) continue; const s = Math.abs(y2 - y); if (s > .364) steep++; step = Math.max(step, s); }
    out.free = Math.round(freeN / all * 100); out.steep = +(steep / freeN * 100).toFixed(1); out.step = +step.toFixed(2); out.boss = W.free(R.bossSpot.x, R.bossSpot.z, 16); out.entry = W.free(R.entry.x, R.entry.z, 2);
    const s = W.spots(40, R.entry, 10, 24); out.spots = s.length === 40 && s.every(q => W.free(q.x, q.z, .5)); return out;
  }, r);
  console.log(o.name); say(!(o['lost0.4'] + o['lost0.8'] + o['lost1.3']), 'walkers that did not arrive: small', o['lost0.4'], 'middle', o['lost0.8'], o['lost1.3'], 'boss', o['lost2.4'], '| longest way', o.slow.toFixed(1), 'x the straight line', o.lost.length ? JSON.stringify(o.lost) : '');
  if (o.figure) say(false, 'do not find the way round the sleeping figure:', o.figure); say(!o.stuck, 'thrown anywhere, not free after 40 frames of push:', o.stuck, 'moved more than 30 m:', o.far); say(!o.escaped, 'escaped with 75 m/s:', o.escaped); say(o.err < .03 && !o.none, 'height error', (o.err || 0).toFixed(4), 'no floor', o.none);
  say(o.free >= 65, 'free ground', o.free + ' %', '| over 20 degrees:', o.steep + ' %', '| highest step per metre', o.step); say(o.boss && o.entry && o.spots, 'boss spot 16 m free', o.boss, 'entry free', o.entry, 'spots', o.spots);
}
const o = await p.evaluate(async () => {
  const W = window.W, V = window.THREE.Vector3, G = W.ground, out = { cross: [], open: [], jump: [] };
  const wait = b => { W.flow.time = -1e9; W.flow.left = 0; W.flow.busy = false; for (let i = 0; i < 400; i++) { W.flow.update(b); if (!W.flow.busy) break; } W.flow.time = 1e12; };
  for (let i = 0; i < 3; i++) {
    const b = W.bridges[i], A = W.regions[i], B = W.regions[i + 1], go = () => { const q = A.bossSpot.clone(), d = {}; W.land.stand(false); let y = W.groundY(q.x, q.z), j = 0, t = 0; for (; t < 60; t += 1 / 30) { if (Math.hypot(q.x - B.bossSpot.x, q.z - B.bossSpot.z) < 2) return [true, j]; W.flow.dir(q.x, q.z, d, .5); W.move(q, d.x * 6 / 30, d.z * 6 / 30, .5); const n = W.groundY(q.x, q.z); j = Math.max(j, Math.abs(n - y)); y = n; } return [false, j]; };
    wait([B.bossSpot]); out.cross.push(go()[0]); b.start(); for (let k = 0; k < 400 && !b.done; k++) b.update(.05); wait([B.bossSpot]); const r = go(); out.open.push(r[0]); out.jump.push(+r[1].toFixed(2)); out.on = (out.on ?? true) && W.onBridge(b.pts[12].x, b.pts[12].z) && !W.onBridge(A.center.x, A.center.z);
  }
  W.flow.time = -1e9; const time = (n, f) => { const t = performance.now(); for (let i = 0; i < n; i++) f(i); return (performance.now() - t) / n * 1000; }, R = W.regions[0], px = Float32Array.from({ length: 4096 }, () => R.center.x + (Math.random() - .5) * 80), pz = Float32Array.from({ length: 4096 }, () => R.center.z + (Math.random() - .5) * 80), q = new V(), d = {};
  for (let k = 0; k < 3; k++) { out.usHeight = time(200000, i => W.groundY(px[i & 4095], pz[i & 4095])); out.usPush = time(100000, i => { q.set(px[i & 4095], 0, pz[i & 4095]); W.push(q, .5); }); }
  let most = 0, sum = 0; const beans = [R.entry, R.bossSpot]; for (let i = 0; i < 600; i++) { if (!W.flow.busy) W.flow.time = -1e9; const t = performance.now(); W.flow.update(beans); const e = performance.now() - t; if (i > 60) { most = Math.max(most, e); sum += e; } } out.flowMost = most; out.flowMean = sum / 540;
  out.usDir = time(20000, i => W.flow.dir(px[i & 4095], pz[i & 4095], d)); W.reset(); out.closed = !W.gateOpen(0) && !W.free(W.bridges[0].pts[12].x, W.bridges[0].pts[12].z); return out;
});
console.log('Bridges'); say(o.cross.every(v => !v), 'closed gates hold', JSON.stringify(o.cross)); say(o.open.every(v => v), 'open bridges can be crossed', JSON.stringify(o.open), 'highest step per frame', JSON.stringify(o.jump)); say(o.on && o.closed, 'onBridge', o.on, 'closed again by reset', o.closed);
console.log('Speed (this machine)'); say(o.flowMost < 2.5, `groundY ${o.usHeight.toFixed(3)} us, push ${o.usPush.toFixed(3)} us, flow.dir ${o.usDir.toFixed(2)} us, flow.update mean ${o.flowMean.toFixed(3)} ms, most ${o.flowMost.toFixed(2)} ms`);
if (errs().length) { bad++; console.log(errs().slice(0, 5).join('\n').slice(0, 2000)); } console.log(bad ? bad + ' problems' : 'all fine'); await close();
