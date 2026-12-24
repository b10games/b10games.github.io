// The Lark, Vesper's flying car, and her Sky Rings: asleep on its pad (Look at, C before the key), Vesper's talk
// and the key, the wake film, getting in, cruising and holding height, boost and the meter running out, climb
// and sink, banking, a wall, a roof (land, step out low, jump out high), C calling it from far and near, the
// rings (a real pass through the first, a fast run, a slow run, a run called off), the quest's end with Vesper,
// the map, the guardian (refused, thrown out, the car backing out of the stadium), another age, the save.
const { open, ticks, close, OUT } = require('./lib.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ALL = ['relaylow', 'relayyards', 'relaylabs', 'relaybay', 'relaystation', 'relayheights', 'relayarena', 'relaypark'];
const DONE = (step) => ({ step, done: true, t: 1 });
const SAVE = {
  v: 1, created: Date.now(), playTime: 7200, era: 'city', pos: null, yaw: 0, time: 20.5,
  hp: 180, maxHp: 180, level: 6, xp: 0, amber: 900, items: { dew: 6 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, hollow: 1, whisper: 1, tree: 1 }, harps: {}, cleared: {}, drops: {}, checkpoint: null, relays: Object.fromEntries(ALL.map(id => [id, 1])),
  quests: { dawn: DONE(2), door: DONE(9), eye: DONE(3), future: DONE(2), neon: DONE(3), cells: DONE(4), heartlines: DONE(3), aegis: DONE(3), parts: DONE(2), board: DONE(3) }, track: null,
  flags: { intro: 1, doorOpen: 1, skyVisited: 1, cityOpen: 1, cityVisited: 1, bramble: 1, glimbond: 1, gloamhorn: 1, metOrin: 1, byteJoined: 1, vesperCell: 1, aegisAwake: 1, sableVision: 1,
    aegis: 1, aegisMemory: 1, gravcore: 1, rookBoard: 1, hoverboard: 1, boardTold: 1 },
  found: {}, talked: {}, opened: {}, seen: '', pin: null
};
const ONLY = process.argv[2] || '', has = (k) => !ONLY || ONLY.split(',').includes(k);
const EVS = ['larkWake', 'larkIn', 'larkOut', 'larkBoost', 'larkHonk', 'larkLand', 'larkBonk', 'larkCall', 'larkArrive', 'ringPass', 'ringsDone', 'ringFail', 'boardWinded', 'newRide', 'nope', 'amber'];
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('t24')) { sessionStorage.setItem('t24', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  console.log('loaded in', loadMs, 'ms');
  const run = async (sec, draw = false) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i += 10) { await ticks(p, Math.min(10, n - i), draw && i + 10 >= n); await sleep(10); } };
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(40); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'lark_' + name + '.png', timeout: 150000 }); console.log('shot', name); };
  const key = async (c) => { await p.evaluate(c => __app.key(c, true), c); await ticks(p, 1); await p.evaluate(c => __app.key(c, false), c); await ticks(p, 1); };
  const hold = (c, d) => p.evaluate(([c, d]) => __app.key(c, d), [c, d]);
  const hook = () => p.evaluate((names) => { window.__ev = []; for (const n of names) __app.bus.on(n, (e) => __ev.push(n + (e && e.i !== undefined ? e.i : '') + (e && e.hard !== undefined ? '(' + (+e.hard).toFixed(2) + ')' : '') + (e && e.high ? '(high)' : '') + (e && e.far ? '(far)' : ''))); }, EVS);
  const evs = async () => { const e = await p.evaluate(() => { const c = {}; for (const n of __ev) c[n] = (c[n] || 0) + 1; __ev.length = 0; return c; }); return JSON.stringify(e); };
  const L = () => p.evaluate(() => { const a = __app, P = a.player, K = a.riding.lark; return { st: K.state, on: K.on, ride: !!P.ride, fm: P.forceMode, x: +K.pos.x.toFixed(1), y: +K.pos.y.toFixed(2), z: +K.pos.z.toFixed(1), yaw: +K.yaw.toFixed(2), spd: +Math.hypot(K.vel.x, K.vel.z).toFixed(1), vy: +K.vy.toFixed(1), floor: +K.floorY.toFixed(2), meter: +K.meter.toFixed(0), winded: +K.winded.toFixed(2), pitch: +K.pitch.toFixed(2), roll: +K.roll.toFixed(2), canopy: +K.m.a.canopy.toFixed(2), carK: +(P.carK || 0).toFixed(2), px: +P.pos.x.toFixed(1), py: +P.pos.y.toFixed(2), pz: +P.pos.z.toFixed(1), pmode: P.mode, fov: +(a.cam.extraFov || 0).toFixed(1), state: a.state }; });
  const st = () => p.evaluate(() => { const a = __app, q = a.quests, s = q.state('lark'); return { lark: s, step: s !== -1 && s !== 'done' ? q.stepId('lark') : '-', flags: ['larkKey', 'lark', 'larkTold', 'ringsDone', 'ringsVesper'].filter(f => a.prog.flags[f]).join(','), key: a.prog.items.larkkey || 0, amber: a.prog.amber, best: a.prog.ringBest || 0, saved: a.prog.lark ? [a.prog.lark.x, a.prog.lark.y, a.prog.lark.z].join(',') : '-' }; });
  const hud = () => p.evaluate(() => { const $ = (id) => document.getElementById(id); return { ride: !$('hRide').classList.contains('hidden'), car: $('hRide').classList.contains('car'), name: $('hRideN').textContent, help: $('hRideH') ? $('hRideH').textContent : '(no id)', bar: $('hSpirit').style.width, hC: !$('hC').classList.contains('hidden'), hH: !$('hH').classList.contains('hidden'), rings: !$('hRings').classList.contains('hidden'), ringsText: $('hRings').textContent }; });
  const prompt = () => p.evaluate(() => { const e = document.getElementById('hPrompt'); return e.classList.contains('hidden') ? '(none)' : e.textContent; });
  const toast = () => p.evaluate(() => { const t = document.querySelector('#hToasts .toast:last-child'); return t ? t.textContent.slice(0, 110) : '(none)'; });
  const banner = () => p.evaluate(() => { const e = document.getElementById('hQB'); return [e.querySelector('small').textContent, e.querySelector('b').textContent, e.querySelector('span').textContent].join(' | '); });
  const place = (x, z, yaw) => p.evaluate(([x, z, yaw]) => { const P = __app.player; P.place(x, z, yaw); __app.cam.snap(P.pos, P.yaw + Math.PI); }, [x, z, yaw]);
  const aim = (yaw) => p.evaluate((yaw) => { __app.cam.yaw = yaw + Math.PI; }, yaw);
  // the car (with Sprig in it) put somewhere, facing a way, standing still
  const putCar = (x, y, z, yaw) => p.evaluate(([x, y, z, yaw]) => { const K = __app.riding.lark; K.pos.set(x, y, z); K.yaw = yaw; K.vel.set(0, 0, 0); K.spd = 0; K.vy = 0; K.hop = null; __app.cam.snap(K.pos, yaw + Math.PI); }, [x, y, z, yaw]);
  // Sprig beside the car (on its left), facing it
  const besideCar = (d = 2.6) => p.evaluate((d) => { const K = __app.riding.lark, P = __app.player, sx = Math.cos(K.yaw), sz = -Math.sin(K.yaw), x = K.pos.x - sx * d, z = K.pos.z - sz * d; P.place(x, z, Math.atan2(K.pos.x - x, K.pos.z - z), K.floorY); __app.cam.snap(P.pos, P.yaw + Math.PI); return [x, z]; }, d);
  const ready = (id) => p.evaluate(id => {
    const v = __app.town.find(id); if (!v) return 'none';
    if (v.inside || (v.path && v.path.length)) { const g = v.goal; v.inside = false; v.goInside = false; v.path = null; if (g) v.place(g.x, g.z, g.ry ?? v.yaw); v.arrive(); }
    return `${v.pos.x.toFixed(1)},${v.pos.y.toFixed(1)},${v.pos.z.toFixed(1)} ${v.act}`;
  }, id);
  const goTalk = async (id) => {
    const r = await ready(id); let pr = '';
    for (const dist of [1.8, 2.4, 3.0]) {
      await p.evaluate(([id, dist]) => { const v = __app.town.find(id), P = __app.player; const a = v.faceYaw ?? v.yaw; const x = v.pos.x + Math.sin(a) * dist, z = v.pos.z + Math.cos(a) * dist; P.place(x, z, Math.atan2(v.pos.x - x, v.pos.z - z), v.pos.y); __app.cam.snap(P.pos, P.yaw + Math.PI); }, [id, dist]);
      await settle(2);
      const ok = await p.evaluate((id) => { const P = __app.player, t = __app.town.talkTarget(P.pos, P.yaw); return !!t && t.id === id; }, id);
      pr = await prompt();
      if (ok) break;
    }
    await key('KeyE'); await ticks(p, 30);
    return r + ' | ' + pr;
  };
  const through = async () => {
    const log = [];
    for (let i = 0; i < 40; i++) {
      const s = await p.evaluate(() => { const d = __app.dialogue; return { on: d.on, id: d.id, typing: d.typing }; });
      if (!s.on) break; log.push(s.id);
      if (s.typing) { await key('KeyE'); await ticks(p, 3); }
      await key('KeyE'); await ticks(p, 4);
    }
    return log.join(' > ');
  };
  // a box with a flat, clear roof (nothing standing on its middle) of about this height above the street
  const findRoof = (cx, cz, minH, maxH, minHalf) => p.evaluate(([cx, cz, minH, maxH, minHalf]) => {
    const E = __app.era, out = [];
    for (const c of E.cols.all) {
      if (c.kind !== 'box' || c.noStand || c.off) continue;
      const h = c.y1 - E.groundAt(c.x, c.z);
      if (h < minH || h > maxH || Math.min(c.hx, c.hz) < minHalf) continue;
      let clear = true;
      for (const o of E.cols.near(c.x, c.z, [])) if (o !== c && o.y1 > c.y1 + 0.3 && o.y0 < c.y1 + 8 && E.cols.over(o, c.x, c.z, 5)) { clear = false; break; }
      if (!clear) continue;
      out.push({ x: +c.x.toFixed(1), z: +c.z.toFixed(1), hx: +c.hx.toFixed(1), hz: +c.hz.toFixed(1), rot: +(c.rot || 0).toFixed(3), y0: +c.y0.toFixed(1), y1: +c.y1.toFixed(1), d: Math.round(Math.hypot(c.x - cx, c.z - cz)) });
    }
    out.sort((a, b) => a.d - b.d); return out.slice(0, 3);
  }, [cx, cz, minH, maxH, minHalf]);

  await p.evaluate(() => { __app.play(); __app.setTime(20.5, true); }); await settle(4);
  await p.evaluate(() => { const C = __app.combat; for (const e of C.enemies) e.remove(); C.enemies = []; if (__app.spawner) __app.spawner.camps.forEach(c => { c.on = true; c.alive = []; }); });
  await hook();
  const pad = await p.evaluate(() => { const K = __app.riding.lark; return { x: +K.pad.x.toFixed(1), y: +K.pad.y.toFixed(2), z: +K.pad.z.toFixed(1), yaw: +K.pad.yaw.toFixed(2) }; });
  console.log('start', JSON.stringify(await p.evaluate(() => ({ era: __app.era.id, riding: __app.riding.constructor.name, carReady: __app.riding.carReady, boardReady: __app.riding.ready }))), JSON.stringify(await st()));
  console.log('  pad', JSON.stringify(pad), '| car', JSON.stringify(await L()));
  console.log('  sounds', await p.evaluate(() => { const A = __app.audio; return Object.keys(A.bufs || {}).filter(k => /^lark|^ring/.test(k)).join(' ') || '(none yet)'; }));

  // ---------- before the key ----------
  if (has('pre')) {
    await besideCar(2.6); await settle(2);
    console.log('beside the sleeping car: prompt', JSON.stringify(await prompt()));
    await key('KeyE'); await ticks(p, 10);
    console.log('  E:', await toast(), '|', JSON.stringify(await L()).slice(0, 60), await evs());
    await place(pad.x + 20, pad.z + 20, 0); await settle(1);
    await key('KeyC'); await ticks(p, 10);
    console.log('  C with no car:', await toast(), JSON.stringify(await hud()), await evs());
    await snap('00_asleep');
  }

  // ---------- Vesper and the key ----------
  if (has('key')) {
    console.log('vesper:', await goTalk('vesper'));
    console.log('  lines', await through());
    console.log('  after', JSON.stringify(await st()), await evs());
    console.log('  quest marker', JSON.stringify(await p.evaluate(() => { const Q = __app.quests, t = Q.target(); return { tracked: Q.tracked(), at: t && t.map(v => +(+v).toFixed(1)) }; })));
  } else await p.evaluate(() => { __app.prog.flags.larkKey = 1; __app.prog.items.larkkey = 1; if (__app.quests.on('lark', 'talk')) __app.quests.advance('lark', 'talk'); });

  // ---------- the wake film ----------
  if (has('wake')) {
    await besideCar(2.6); await settle(2);
    console.log('beside it with the key: prompt', JSON.stringify(await prompt()));
    await key('KeyE'); await ticks(p, 3);
    const f0 = await p.evaluate(() => ({ state: __app.state, film: !!__app.director, total: __app.director && __app.director.total }));
    console.log('  film', JSON.stringify(f0), await evs());
    if (f0.film) {
      const lights = [];
      for (const [t, n] of [[1.0, '01_dark'], [1.3, '02_zap'], [2.2, '03_lift'], [1.6, '04_open']]) { await run(t); lights.push(await p.evaluate(() => { const a = __app.riding.lark.m.a; return [a.power.toFixed(2), a.spin.toFixed(2), a.canopy.toFixed(2), __app.riding.lark.pos.y.toFixed(2)].join('/'); })); await snap(n); }
      console.log('  power/spin/canopy/y through the film', lights.join(' · '));
      for (let i = 0; i < 40 && await p.evaluate(() => !!__app.director); i++) await run(0.25);
    }
    await ticks(p, 4);
    console.log('  after the film', JSON.stringify(await L()), JSON.stringify(await st()), '| banner', await banner(), await evs());
    await run(1.0);
    await p.evaluate(() => { const K = __app.riding.lark, P = __app.player, a = K.yaw + 0.7, x = K.pos.x + Math.sin(a) * 6.5, z = K.pos.z + Math.cos(a) * 6.5; P.place(x, z, Math.atan2(K.pos.x - x, K.pos.z - z), K.floorY); __app.cam.snap(P.pos, P.yaw + Math.PI); });
    await run(1.0); await snap('05_awake');
  } else await p.evaluate(() => { const K = __app.riding.lark; K.woke(); });

  // ---------- in ----------
  if (has('in')) {
    await besideCar(2.6); await settle(2);
    console.log('beside it awake: prompt', JSON.stringify(await prompt()), '| hC', JSON.stringify((await hud()).hC));
    await key('KeyE'); await ticks(p, 10);
    const mid = await L();
    await ticks(p, 40);
    console.log('  E: in (mid-hop y ' + mid.py + ')', JSON.stringify(await L()), await evs());
    console.log('  hud', JSON.stringify(await hud()), '| toast', await toast());
    await run(1.5); await snap('06_seat');
    // the bean sat in it: its pose
    console.log('  pose', JSON.stringify(await p.evaluate(() => { const P = __app.player, r = P.rig; return { mode: r.mode || r.lastMode || '?', ride: P.rideAnim, sitY: +(P.pos.y - __app.riding.lark.pos.y).toFixed(2) }; })));
  }

  // ---------- flying over the bay: cruise, height, boost, the meter, climb, sink, a bank ----------
  if (has('fly')) {
    if (!(await L()).on) { await besideCar(2.6); await settle(1); await key('KeyE'); await ticks(p, 50); }
    const yaw0 = Math.PI / 2;            // (east, along the bay)
    await putCar(600, 30, 660, yaw0); await aim(yaw0); await ticks(p, 4);
    await hold('KeyW', true); await run(3.0); const c1 = await L();
    await snap('07_cruise');
    console.log('cruise 3 s:', JSON.stringify(c1));
    await hold('ShiftLeft', true); await run(2.0); const b1 = await L();
    await snap('08_boost');
    console.log('  boost 2 s:', JSON.stringify(b1), await evs());
    await p.evaluate(() => { __app.riding.lark.meter = 8; }); await run(1.0); const b2 = await L();
    console.log('  the meter runs out:', JSON.stringify(b2), await evs());
    await hold('ShiftLeft', false); await run(2.0); const b3 = await L();
    console.log('  after:', JSON.stringify(b3));
    // a turn: the camera swung to the left, the nose follows and the car banks
    await aim(yaw0 + 1.2); await run(0.6); const t1 = await L(); await run(0.6); const t2 = await L();
    console.log('  turning left: yaw', c1.yaw, '>', t1.yaw, '>', t2.yaw, '| roll', t1.roll, t2.roll, '| pitch', t1.pitch);
    await hold('KeyW', false); await run(2.5);
    const s0 = await L();
    await hold('Space', true); await run(2.0); const u1 = await L(); await hold('Space', false);
    await hold('KeyC', true); await run(1.0); const d1 = await L(); await hold('KeyC', false); await run(1.0); const h1 = await L(); await run(1.0); const h2 = await L();
    console.log('  climb 2 s: y', s0.y, '>', u1.y, '(vy ' + u1.vy + ') | sink 1 s: >', d1.y, '(vy ' + d1.vy + ') | holds:', h1.y, h2.y);
    // the horn
    await p.evaluate(() => { __app.input.mhit[0] = true; }); await ticks(p, 2); await ticks(p, 8);
    console.log('  horn', await evs(), JSON.stringify(await p.evaluate(() => __app.player.rideAnim)));
    console.log('  hum', JSON.stringify(await p.evaluate(() => { const A = __app.audio, K = __app.riding.lark; return { ctx: A.ctx ? A.ctx.state : 'none', buf: !!(A.bufs && A.bufs.larkHum), hum: !!K.hum, rate: K.hum ? +K.hum.src.playbackRate.value.toFixed(2) : 0 }; })));
    // down to the water: it skims, it never sinks into it
    await hold('KeyC', true); await run(3.5); await hold('KeyC', false); const w1 = await L();
    console.log('  down to the bay:', JSON.stringify({ y: w1.y, floor: w1.floor, over: +(w1.y - w1.floor).toFixed(2) }), await evs());
  }

  // ---------- a wall, a roof ----------
  let roof = null;
  if (has('roof')) {
    if (!(await L()).on) { await besideCar(2.6); await settle(1); await key('KeyE'); await ticks(p, 50); }
    const tall = await findRoof(pad.x, pad.z, 50, 200, 9);
    console.log('tall towers', JSON.stringify(tall));
    const T = tall[0];
    if (T) {
      // straight at its side, 40 m/s, from 9 m off its wall
      const r = await p.evaluate((T) => {
        const K = __app.riding.lark, E = __app.era, cs = Math.cos(T.rot), sn = Math.sin(T.rot), gy = E.groundAt(T.x, T.z);
        for (const [dx, dz, half] of [[cs, sn, T.hx], [-cs, -sn, T.hx], [-sn, cs, T.hz], [sn, -cs, T.hz]]) {
          const x = T.x - dx * (half + 9), z = T.z - dz * (half + 9), y = gy + 22;
          if (K.hits(x, z, 2.2, y - 1.5, y + 1.5)) continue;
          K.pos.set(x, y, z); K.yaw = Math.atan2(dx, dz); K.spd = 40; K.vel.set(dx * 40, 0, dz * 40); K.vy = 0; __app.cam.snap(K.pos, K.yaw + Math.PI);
          return { from: [x.toFixed(1), y.toFixed(1), z.toFixed(1)], yaw: K.yaw.toFixed(2) };
        }
        return null;
      }, T);
      if (r) { await aim(+r.yaw); await hold('KeyW', true); await ticks(p, 40); await hold('KeyW', false); }
      console.log('  at its wall', JSON.stringify(r), JSON.stringify(await L()), await evs());
    }
    const low = await findRoof(pad.x, pad.z, 14, 45, 11);
    console.log('roofs', JSON.stringify(low));
    roof = low[0];
    if (roof) {
      await putCar(roof.x, roof.y1 + 9, roof.z, pad.yaw); await ticks(p, 2);
      await hold('KeyC', true); await run(1.6); await hold('KeyC', false); await run(0.8);
      const r1 = await L();
      console.log('  down onto the roof:', JSON.stringify({ y: r1.y, floor: r1.floor, roof: roof.y1, over: +(r1.y - r1.floor).toFixed(2) }), await evs());
      await snap('09_roof');
      await key('KeyE'); await run(1.5); const o1 = await L();
      console.log('  E (low): out on the roof', JSON.stringify({ on: o1.on, st: o1.st, py: o1.py, pmode: o1.pmode, car: o1.y, carFloor: o1.floor }), await evs());
      await run(1.0); await snap('10_out_roof');
      // in again, up 20 m, and out: Sprig jumps, the car waits up there
      await besideCar(2.6); await settle(1); await key('KeyE'); await ticks(p, 50);
      await hold('Space', true); await run(2.0); await hold('Space', false); await run(0.5);
      const hi = await L(); await key('KeyE'); await ticks(p, 6); const o2 = await L();
      await run(3.0); const o3 = await L();
      console.log('  E (high): jumped out at', hi.y, JSON.stringify({ pmode: o2.pmode, on: o2.on }), '| 3 s later the car', o3.y, o3.st, '| Sprig', o3.py, o3.pmode, await evs());
      await snap('11_waiting');
      // C on the roof: it comes down beside Sprig (from close by)
      await key('KeyC'); await ticks(p, 4); const c0 = await L(); await run(3.0); const c1 = await L();
      console.log('  C on the roof:', c0.st, '>', c1.st, JSON.stringify({ d: +Math.hypot(c1.x - c1.px, c1.z - c1.pz).toFixed(1), y: c1.y, py: c1.py }), '|', await toast(), await evs());
    }
  }

  // ---------- C from far away ----------
  if (has('call')) {
    if ((await L()).on) { await key('KeyE'); await run(1.5); }
    const far = { x: pad.x + 12, z: pad.z - 30 };
    await p.evaluate(() => { const K = __app.riding.lark; K.pos.set(K.pos.x + 600, Math.max(K.pos.y, 60), K.pos.z + 400); K.state = 'parked'; K.settle = 0; });
    await place(pad.x, pad.z, pad.yaw); await settle(1);
    console.log('far call: hud', JSON.stringify(await hud()));
    await key('KeyC'); await ticks(p, 4); const a0 = await L(); await run(1.2); await snap('12_coming'); await run(2.0); const a1 = await L();
    console.log('  from', a0.st, 'to', a1.st, JSON.stringify({ d: +Math.hypot(a1.x - a1.px, a1.z - a1.pz).toFixed(1), over: +(a1.y - a1.floor).toFixed(2) }), await evs());
    // C while it is already here and parked close by: it just comes over
    await place(pad.x + 30 * Math.sin(pad.yaw), pad.z + 30 * Math.cos(pad.yaw), pad.yaw); await settle(1);
    await key('KeyC'); await ticks(p, 4); const n0 = await L(); await run(2.5); const n1 = await L();
    console.log('  near call', n0.st, '>', n1.st, JSON.stringify({ d: +Math.hypot(n1.x - n1.px, n1.z - n1.pz).toFixed(1) }), await evs());
    await snap('13_arrived');
  }

  // ---------- the Sky Rings ----------
  if (has('rings')) {
    if (!(await L()).on) { await besideCar(2.6); await settle(1); await key('KeyE'); await ticks(p, 50); }
    const RG = await p.evaluate(() => __app.riding.rings.rings.map(r => ({ c: [r.c.x, r.c.y, r.c.z], n: [r.n.x, r.n.y, r.n.z] })));
    console.log('rings', JSON.stringify(RG.map(r => r.c.map(v => Math.round(v)))), '| map', await p.evaluate(() => __app.journal.markers().filter(m => /car|rings|hero/.test(m.kind)).map(m => m.kind + ':' + m.name + ' (' + m.sub + ')').join(' | ')));
    // a real pass through the first: 45 m back along its way, straight at it
    const r0 = RG[0], yaw0 = Math.atan2(r0.n[0], r0.n[2]);
    await putCar(r0.c[0] - r0.n[0] * 45, r0.c[1] - 1.5, r0.c[2] - r0.n[2] * 45, yaw0); await aim(yaw0); await ticks(p, 2);
    await hold('KeyW', true); await run(1.6); await snap('14_ring_ahead');
    let passed = false; for (let i = 0; i < 30 && !passed; i++) { await ticks(p, 6); passed = await p.evaluate(() => __app.riding.rings.running); }
    await hold('KeyW', false);
    console.log('  through the first:', passed, JSON.stringify(await hud()), await evs());
    // the rest in turn (each a few seconds apart): 3.4 s each, about 20 s in all
    const hop = async (i, wait) => {
      await run(wait);
      await p.evaluate(([c, n]) => { const K = __app.riding.lark; K.vel.set(0, 0, 0); K.spd = 0; K.vy = 0; K.pos.set(c[0] - n[0] * 3, c[1] - n[1] * 3, c[2] - n[2] * 3); }, [RG[i].c, RG[i].n]);
      await ticks(p, 1);
      await p.evaluate(([c, n]) => { const K = __app.riding.lark; K.pos.set(c[0] + n[0] * 3, c[1] + n[1] * 3, c[2] + n[2] * 3); }, [RG[i].c, RG[i].n]);
      await ticks(p, 2);
    };
    await hop(1, 3.4); await snap('15_rings_hud');
    console.log('  marker after 2 rings', JSON.stringify(await p.evaluate(() => { const t = __app.quests.target(); return t && t.map(v => Math.round(v)); })), '(ring 3 at ' + RG[2].c.map(v => Math.round(v)).join(',') + ')');
    for (let i = 2; i < 6; i++) await hop(i, 3.4);
    await ticks(p, 10);
    console.log('  fast run:', JSON.stringify(await st()), '| banner', await banner(), JSON.stringify(await hud()), await evs());
    await snap('16_rings_done');
    // a slow one: no new best
    await p.evaluate(([c, n]) => { const K = __app.riding.lark; K.pos.set(c[0] - n[0] * 3, c[1] - n[1] * 3, c[2] - n[2] * 3); }, [RG[0].c, RG[0].n]); await ticks(p, 1);
    await p.evaluate(([c, n]) => { const K = __app.riding.lark; K.pos.set(c[0] + n[0] * 3, c[1] + n[1] * 3, c[2] + n[2] * 3); }, [RG[0].c, RG[0].n]); await ticks(p, 2);
    for (let i = 1; i < 6; i++) await hop(i, 7.5);
    await ticks(p, 10);
    console.log('  slow run:', JSON.stringify(await st()), '| banner', await banner(), await evs());
    // one called off: out of the car after the first ring
    await p.evaluate(([c, n]) => { const K = __app.riding.lark; K.pos.set(c[0] - n[0] * 3, c[1] - n[1] * 3, c[2] - n[2] * 3); }, [RG[0].c, RG[0].n]); await ticks(p, 1);
    await p.evaluate(([c, n]) => { const K = __app.riding.lark; K.pos.set(c[0] + n[0] * 3, c[1] + n[1] * 3, c[2] + n[2] * 3); }, [RG[0].c, RG[0].n]); await ticks(p, 2);
    const run1 = await p.evaluate(() => __app.riding.rings.running);
    await key('KeyE'); await ticks(p, 10);
    console.log('  out mid-run: running', run1, '>', await p.evaluate(() => __app.riding.rings.running), '|', await toast(), await evs());
    await run(4);    // (Sprig falls into the bay and swims)
  }

  // ---------- back to Vesper ----------
  if (has('end')) {
    console.log('vesper again:', await goTalk('vesper'));
    console.log('  lines', await through());
    console.log('  after', JSON.stringify(await st()), JSON.stringify(await hud()), await evs());
    console.log('  vesper idle:', await goTalk('vesper'), '|', await through());
  }

  // ---------- the map ----------
  if (has('map')) {
    await p.evaluate(() => __app.journal.open('map'));
    for (let i = 0; i < 60 && await p.evaluate(() => !__app.journal.art); i++) { await ticks(p, 4); await sleep(250); }
    await p.evaluate(() => { const J = __app.journal; J.view.zoom = 1.2; J.view.cx = 820; J.view.cz = 0; J.dirty = true; J.drawMap(); }); await ticks(p, 2, true); await sleep(300);
    console.log('markers', await p.evaluate(() => __app.journal.markers().filter(m => /car|rings|hero|steed/.test(m.kind)).map(m => m.kind + ':' + m.name + ' (' + m.sub + ')').join(' | ')));
    console.log('legend', await p.evaluate(() => { const e = document.getElementById('jmLegend'); return e ? e.textContent.replace(/\s+/g, ' ').slice(0, 300) : '(none)'; }));
    await snap('17_map');
    await p.evaluate(() => __app.journal.close()); await ticks(p, 4);
  }

  // ---------- the guardian ----------
  if (has('boss')) {
    await place(pad.x, pad.z, pad.yaw); await settle(1);
    await key('KeyC'); await run(3.0);
    const g = await p.evaluate(() => {
      const A = __app, B = A.boss, C = A.combat, K = A.riding.lark, P = A.player, s0 = B.state, a0 = B.awake, c0 = C.boss, w0 = B.wallK;
      const o = {};
      C.boss = B; B.awake = true; B.state = 'stalk';
      o.callRefused = (K.call(), K.state !== 'coming');
      o.canUse = K.canUse(P);
      B.awake = a0; B.state = s0;
      K.getIn(); o.inBefore = K.on;
      B.awake = true; B.state = 'stalk'; A.riding.update(1 / 60); o.thrown = !K.on && !P.ride;
      // parked inside the stadium's walls: off it goes, out over them
      B.wallK = 1; const Ar = B.arena;
      K.pos.set(Ar.x + 6, K.floorAt(Ar.x + 6, Ar.z, 999) + 1, Ar.z); K.state = 'parked'; K.come = null;
      A.riding.update(1 / 60); o.leaving = K.state + (K.leaving ? '/leaving' : '');
      for (let i = 0; i < 200; i++) K.update(1 / 60);
      o.after = { st: K.state, d: +Math.hypot(K.pos.x - Ar.x, K.pos.z - Ar.z).toFixed(1), r: Ar.r, up: +(K.pos.y - K.floorAt(K.pos.x, K.pos.z, 999)).toFixed(1) };
      B.awake = a0; B.state = s0; C.boss = c0; B.wallK = w0;
      return o;
    });
    console.log('guardian awake:', JSON.stringify(g), await evs());
  }

  // ---------- another age ----------
  if (has('era')) {
    await place(pad.x, pad.z, pad.yaw); await settle(1);
    await key('KeyC'); await run(3.0); await besideCar(2.6); await settle(1); await key('KeyE'); await ticks(p, 50);
    const before = await L();
    const r = await p.evaluate(() => { const A = __app, P = A.player, city = A.era; A.switchEra(A.eras.forest); const o = { era: A.era.id, ride: !!P.ride, fm: P.forceMode, riding: A.riding.constructor.name, carK: P.carK || 0 }; A.cityBack = city; return o; });
    await settle(3);
    console.log('in the car, to the forest:', JSON.stringify(r), JSON.stringify(await hud()), '| map', await p.evaluate(() => __app.journal.markers().filter(m => /car|rings|steed/.test(m.kind)).map(m => m.kind).join(',') || '(no car marks)'));
    await key('KeyC'); await ticks(p, 6);
    console.log('  C in the forest:', await toast(), await evs());
    await p.evaluate(() => { const A = __app; A.switchEra(A.cityBack); delete A.cityBack; }); await settle(3);
    const after = await L();
    console.log('  back in the city', JSON.stringify({ st: after.st, on: after.on, moved: +Math.hypot(after.x - before.x, after.z - before.z).toFixed(1) }), JSON.stringify(await hud()));
  }

  // ---------- the save ----------
  if (has('save')) {
    const b = await L();
    await p.evaluate(() => __app.save()); await sleep(200);
    await p.reload(); await p.waitForFunction(() => window.__app && window.__app.ready, null, { timeout: 240000 });
    await p.evaluate(() => { __app.play(); }); await settle(4);
    const a = await L();
    console.log('after reload', JSON.stringify(await st()), JSON.stringify({ st: a.st, same: Math.hypot(a.x - b.x, a.z - b.z) < 1, ride: a.ride }), JSON.stringify(await hud()));
    await hook();
    await key('KeyC'); await ticks(p, 4); const c = await L(); await run(3.0);
    console.log('  C', c.st, '>', (await L()).st, await evs());
  }
  const E = errs(); console.log('errors:', E.length ? E.join('\n') : 'none');
  await close(); process.exit(0);
})().catch(async e => { console.log('FAILED', e && e.stack || e); try { await close(); } catch (_) {} process.exit(1); });
