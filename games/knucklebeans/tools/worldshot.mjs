// Pictures of the world.   node tools/worldshot.mjs --map climb --r 0 --out DIR/name.jpg [--set game|pano|top|bridge|walk|king|lobby|<file.json>] [--w 640 --h 360 --cols 3] [--q 2] [--only 0,3]
// One contact sheet with the views of a set; `game` = the usual camera at six places of the region.
import { page, close } from './lib.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const a = process.argv.slice(2), o = { map: 'climb', r: 0, set: 'game', w: 640, h: 360, cols: 3, q: 2, out: '/tmp/claude-0/s/796632787297/scratchpad/kb/world/shot.jpg' }; for (let i = 0; i < a.length; i += 2) { const k = a[i].slice(2); o[k] = ['r', 'w', 'h', 'cols', 'q', 't'].includes(k) ? +a[i + 1] : a[i + 1]; }
const GAME = [{ entry: 1, yaw: 180 }, { at: [2, 14], yaw: 180 }, { at: [-22, -6], yaw: 100 }, { at: [16, -26], yaw: 160 }, { at: [24, 6], yaw: 250 }, { at: [-14, 20], yaw: 230 }];
const SETS = { game: GAME, pano: [0, 60, 120, 180, 240, 300].map(y => ({ at: [0, 0], yaw: y, back: .1, up: 5, look: 5.4, bean: false, fov: 62 })), top: [{ eye: [0, 150, .1], aim: [0, 0, 0], fov: 46, bean: false, sun: 1 }, { eye: [70, 62, 78], aim: [0, 0, -4], fov: 50, bean: false, sun: 1 }],
  bridge: [0, 1.6, 3.2, 4.8, 6.4, 8].map(t => ({ gate: t })), walk: [0, 1, 2].flatMap(i => [.12, .5, .9].map(s => ({ walk: [i, s] }))), lobby: [{ lobby: 1 }], king: ['sleep', 'eyes', 'head', 'stand', 'gone'].map(k => ({ king: k, entry: 1, yaw: 180, fov: 40, look: 6 })) };
const list = SETS[o.set] || JSON.parse(fs.readFileSync(o.set, 'utf8')), only = o.only && o.only.split(',').map(Number), views = only ? list.filter((_, i) => only.includes(i)) : list;
const { p, errs } = await page('games/knucklebeans/tools/world.html?map=' + o.map + '&q=' + o.q, { w: o.w, h: o.h, map: o.map }), shots = [];
try {
  await p.waitForFunction(() => window.ready); console.log('load ms', await p.evaluate(() => window.loadMs));
  for (const v of views) {
    const info = await p.evaluate(({ v, r, t }) => {
      const W = window.W, R = W.regions[v.r ?? r]; let s = t ?? .5; if (v.entry) v = { ...v, at: [R.entry.x - R.center.x, R.entry.z - R.center.z] };
      if (v.gate !== undefined) {
        const b = W.bridges[Math.min(2, r)], d = b.pts[12], y = b.yaw; b.close(); if (v.gate > 0) b.start(); for (let i = 0; i < v.gate * 30; i++) b.update(1 / 30);
        v = { eye: [b.at.x - R.center.x - Math.sin(y - .5) * 15, 9, b.at.z - R.center.z - Math.cos(y - .5) * 15], aim: [d.x - R.center.x, d.y - R.center.y - 2, d.z - R.center.z], at: [b.at.x - R.center.x, b.at.z - R.center.z], yaw: y * 57.3, fov: 62 }; s = 0;
      }
      if (v.walk) {
        const [i, s1] = v.walk, b = W.bridges[i], k = Math.round(s1 * 24), c = b.pts[k], a = b.pts[Math.max(0, k - 1)], e = b.pts[Math.min(24, k + 1)]; W.setRegion(i); b.start(true); b.update(.01); W.engine.mood(W.regions[i].mood, W.regions[i + 1].mood, s1); W.sky.t = i + s1; const Q = W.regions[i].center;
        return { ...window.view({ r: i, at: [c.x - Q.x, c.z - Q.z], yaw: Math.atan2(e.x - a.x, e.z - a.z) * 57.3, back: 8, up: 5 }, .1), walk: v.walk };
      }
      if (v.lobby) { const [x, y, z, a] = W.map.lobby, k = a * Math.PI / 180, T = window.THREE, L = (u, h, d) => new T.Vector3(x + Math.cos(k) * u - Math.sin(k) * d, y + h, z + Math.sin(k) * u + Math.cos(k) * d); W.setRegion(0); W.land.lobby(true); window.bean.visible = false; const E = window.E, C = E.camera; E.focus.set(x, y + .5, z); C.fov = 34; C.updateProjectionMatrix(); C.position.copy(L(0, 1.02, 7)); C.lookAt(L(0, .9, 0)); for (let i = 0; i < 20; i++) W.update(1 / 20, C); E.render(1 / 60); return { lobby: W.map.lobby, calls: E.r.info.render.calls }; }
      if (v.king) { W.king(v.king); s = 7; }
      return { ...window.view({ r, ...v }, s), r: R.i };
    }, { v, r: o.r, t: o.t });
    shots.push(await p.screenshot({ type: 'png' })); console.log(JSON.stringify(info));
  }
  const sharp = createRequire('/tmp/claude-0/s/796632787297/scratchpad/kb/vendor/package.json')('sharp'), cols = Math.min(o.cols, shots.length), rows = Math.ceil(shots.length / cols);
  fs.mkdirSync(path.dirname(o.out), { recursive: true }); await sharp({ create: { width: cols * o.w, height: rows * o.h, channels: 3, background: '#000' } }).composite(shots.map((input, i) => ({ input, left: i % cols * o.w, top: Math.floor(i / cols) * o.h }))).jpeg({ quality: 88 }).toFile(o.out); console.log(o.out);
} catch (e) { console.log('ERROR', String(e.stack || e).slice(0, 900)); process.exitCode = 1; }
if (errs().length) console.log(errs().slice(0, 6).join('\n').slice(0, 2500));
await close();
