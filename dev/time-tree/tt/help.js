// the little helpers every play test needs (walking, pressing keys, films, talking, pictures)
const { ticks } = require('./lib'), sleep = (ms) => new Promise(r => setTimeout(r, ms));
module.exports = (p, { OUT = __dirname + '/out/', pre = '' } = {}) => {
  const H = {};
  H.settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(30); } };
  H.run = async (sec, draw = false) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i += 10) { await ticks(p, Math.min(10, n - i), draw && i + 10 >= n); await sleep(5); } };
  // (bars, banners and captions slide with real time: wait for them before a picture)
  H.snap = async (name, wait = 0) => { if (wait) await sleep(wait); await ticks(p, 1, true); await p.screenshot({ path: OUT + pre + name + '.png', timeout: 150000 }); console.log('shot', name); };
  H.key = async (c) => { await p.evaluate(c => __app.key(c, true), c); await ticks(p, 1); await p.evaluate(c => __app.key(c, false), c); await ticks(p, 1); };
  H.hold = (c, d) => p.evaluate(([c, d]) => __app.key(c, d), [c, d]);
  H.hook = (names) => p.evaluate((names) => { window.__ev = []; for (const n of names) __app.bus.on(n, (e) => __ev.push(n + (e && e.i !== undefined ? e.i : e && e.id ? ':' + e.id : ''))); }, names);
  H.evs = async () => p.evaluate(() => { const o = __ev.join(' '); __ev.length = 0; return o; });
  H.prompt = () => p.evaluate(() => { const e = document.getElementById('hPrompt'); return e.classList.contains('hidden') ? '(none)' : e.textContent; });
  H.toast = () => p.evaluate(() => { const t = document.querySelector('#hToasts .toast:last-child'); return t ? t.textContent.slice(0, 120) : '(none)'; });
  H.banner = () => p.evaluate(() => { const e = document.getElementById('hQB'); return [e.className, e.querySelector('small').textContent, e.querySelector('b').textContent, e.querySelector('span').textContent].join(' | '); });
  H.track = () => p.evaluate(() => document.getElementById('hTrack').textContent.trim());
  H.caption = () => p.evaluate(() => { const e = document.getElementById('caption'); return e.className + ': ' + e.textContent; });
  H.place = (x, z, yaw, y) => p.evaluate(([x, z, yaw, y]) => { const P = __app.player; P.place(x, z, yaw, y ?? undefined); __app.cam.yaw = yaw + Math.PI; __app.cam.snap(P.pos, P.yaw + Math.PI); }, [x, z, yaw, y]);
  H.where = () => p.evaluate(() => { const P = __app.player.pos; return [+P.x.toFixed(2), +P.y.toFixed(2), +P.z.toFixed(2), __app.player.ground]; });
  H.textOf = () => p.evaluate(() => __app.dialogue.plain || '');
  // go through a whole conversation (pick: which answers to give, in order; seen: collects the words)
  H.through = async (pick = [], seen = null) => {
    const log = [];
    for (let i = 0; i < 60; i++) {
      const s = await p.evaluate(() => { const d = __app.dialogue; return { on: d.on, id: d.id, typing: d.typing, ch: (d.choices || []).length, t: d.plain }; });
      if (!s.on) break; if (log[log.length - 1] !== s.id) { log.push(s.id); if (seen) seen.push(s.t); }
      if (s.typing) { await H.key('KeyE'); await ticks(p, 3); }
      if (s.ch) { const k = pick.length ? pick.shift() : 0; await p.evaluate(k => __app.dialogue.pick(k), k); await ticks(p, 4); continue; }
      await H.key('KeyE'); await ticks(p, 4);
    }
    return log.join(' > ');
  };
  H.goEra = async (id) => { await p.evaluate(async (id) => { const A = __app; const E = await A.buildEra(id); A.switchEra(E); }, id); await H.settle(4); };
  H.filmTo = async (t, max = 40) => { for (let i = 0; i < max * 6; i++) { const r = await p.evaluate(() => __app.director ? __app.director.t : -1); if (r < 0 || r >= t) return r; await ticks(p, Math.max(1, Math.min(10, Math.ceil((t - r) * 60)))); } return -2; };
  H.filmEnd = async () => { for (let i = 0; i < 400; i++) { const on = await p.evaluate(() => !!__app.director); if (!on) return i; await ticks(p, 10); await sleep(2); } return -1; };
  H.reload = async () => { await p.evaluate(() => __app.save()); await ticks(p, 2); await p.reload(); await p.waitForFunction(() => window.__app && window.__app.ready, null, { timeout: 240000 }); await H.settle(4); };
  return H;
};
