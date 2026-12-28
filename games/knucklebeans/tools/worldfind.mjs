// Finds the places behind the numbers of worldtest.mjs: high steps, points that push cannot free, pockets without a way out.   node tools/worldfind.mjs [region] [map]
import { page, close } from './lib.mjs';
const { p, errs } = await page('games/knucklebeans/tools/world.html?q=1&map=' + (process.argv[3] || 'climb'), { w: 320, h: 180, map: process.argv[3] }); await p.waitForFunction(() => window.ready);
for (const r of process.argv[2] ? [+process.argv[2]] : [0, 1, 2, 3]) console.log(JSON.stringify(await p.evaluate(r => {
  const W = window.W, R = W.regions[r], G = W.ground, V = window.THREE.Vector3, out = { name: R.name, steps: [], stuck: [], pockets: [] }, near = (l, x, z, d) => l.some(q => Math.hypot(q[0] - x, q[1] - z) < d), f = v => +v.toFixed(1); W.setRegion(r);
  const S = []; for (let x = -52; x < 52; x += .4) for (let z = -52; z < 52; z += .4) { const a = R.center.x + x, b = R.center.z + z; if (!W.free(a, b, .5)) continue; const y = W.groundY(a, b); for (const [u, v] of [[.5, 0], [0, .5]]) if (W.free(a + u, b + v, .5)) { const d = Math.abs(W.groundY(a + u, b + v) - y); if (d > .43) S.push([f(x), f(-z), +d.toFixed(2)]); } }
  S.sort((a, b) => b[2] - a[2]); for (const s of S) if (!near(out.steps, s[0], s[1], 3)) out.steps.push(s);
  for (let k = 0; k < 6000; k++) { const x = (Math.random() - .5) * 120, z = (Math.random() - .5) * 120, q = new V(R.center.x + x, 0, R.center.z + z), rad = .3 + Math.random() * .9; for (let j = 0; j < 40; j++) W.push(q, rad); if (G.at(q.x, q.z) < rad - .25) { const a = f(q.x - R.center.x), b = f(R.center.z - q.z); if (!near(out.stuck, a, b, 3)) out.stuck.push([a, b, f(rad), +G.at(q.x, q.z).toFixed(2), f(x), f(-z)]); } }
  W.flow.time = -1e9; W.flow.left = 0; W.flow.busy = false; for (let i = 0; i < 400; i++) { W.flow.update([R.bossSpot]); if (!W.flow.busy) break; } const d = {};
  for (let x = -52; x < 52; x += .7) for (let z = -52; z < 52; z += .7) { const a = R.center.x + x, b = R.center.z + z; if (W.free(a, b, .8) && !isFinite(W.flow.dir(a, b, d, .5)) && !near(out.pockets, f(x), f(-z), 3)) out.pockets.push([f(x), f(-z)]); }
  out.steps.length = Math.min(out.steps.length, 14); out.stuck.length = Math.min(out.stuck.length, 14); return out;
}, r)));
if (errs().length) console.log(errs().slice(0, 5).join('\n').slice(0, 1500)); await close();
