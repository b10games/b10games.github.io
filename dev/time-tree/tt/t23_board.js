// Sparrow, the hoverboard: H before Rook has built it (Glimmerhorn's polite no), the quest starting in the city,
// Rook seeing the gravity core and the film of the build, the HUD, riding (cruise, boost, the meter running out,
// a drift), the hop and the Gravity Leap, floating down, a roof, the canal, a wall, the spin and a ram, stepping
// off with E and H, the guardian refusal, another age, the save loaded again.
const { open, ticks, close, OUT } = require('./lib.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ALL = ['relaylow', 'relayyards', 'relaylabs', 'relaybay', 'relaystation', 'relayheights', 'relayarena', 'relaypark'];
const DONE = (step) => ({ step, done: true, t: 1 });
const SAVE = {
  v: 1, created: Date.now(), playTime: 5400, era: 'city', pos: null, yaw: 0, time: 13,
  hp: 180, maxHp: 180, level: 5, xp: 0, amber: 900, items: { dew: 6, gravcore: 1 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, hollow: 1, whisper: 1, tree: 1 }, harps: {}, cleared: {}, drops: {}, checkpoint: null, relays: Object.fromEntries(ALL.map(id => [id, 1])),
  quests: { dawn: DONE(2), door: DONE(9), eye: DONE(3), future: DONE(2), neon: DONE(3), cells: DONE(4), heartlines: DONE(3), aegis: DONE(3), parts: DONE(2) }, track: null,
  flags: { intro: 1, doorOpen: 1, skyVisited: 1, cityOpen: 1, cityVisited: 1, bramble: 1, glimbond: 1, gloamhorn: 1, metOrin: 1, byteJoined: 1, vesperCell: 1, aegisAwake: 1, sableVision: 1,
    aegis: 1, aegisMemory: 1, gravcore: 1, rookBoard: 1 },
  found: {}, talked: {}, opened: {}, seen: '', pin: null
};
const ONLY = process.argv[2] || '', has = (k) => !ONLY || ONLY.split(',').includes(k);
const EVS = ['boardOn', 'boardOff', 'boardCrouch', 'boardHop', 'boardLeap', 'boardLand', 'boardBoost', 'boardWinded', 'boardSkid', 'boardFloat', 'boardSpin', 'boardBonk', 'boardRam', 'boardBuild', 'newRide', 'nope'];
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('t23')) { sessionStorage.setItem('t23', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  console.log('loaded in', loadMs, 'ms');
  const run = async (sec, draw = false) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i += 10) { await ticks(p, Math.min(10, n - i), draw && i + 10 >= n); await sleep(10); } };
  const settle = async (n = 6) => { for (let i = 0; i < n; i++) { await ticks(p, 10); await sleep(40); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'brd_' + name + '.png', timeout: 150000 }); console.log('shot', name); };
  const key = async (c) => { await p.evaluate(c => __app.key(c, true), c); await ticks(p, 1); await p.evaluate(c => __app.key(c, false), c); await ticks(p, 1); };
  const hold = (c, d) => p.evaluate(([c, d]) => __app.key(c, d), [c, d]);
  const hook = () => p.evaluate((names) => { window.__ev = []; for (const n of names) __app.bus.on(n, () => __ev.push(n)); }, EVS);
  const evs = async () => { const e = await p.evaluate(() => { const c = {}; for (const n of __ev) c[n] = (c[n] || 0) + 1; __ev.length = 0; return c; }); return JSON.stringify(e); };
  const R = () => p.evaluate(() => { const a = __app, P = a.player, B = (a.riding.lark ? a.riding.board : a.riding); return { on: !!B.on, ride: !!P.ride, fm: P.forceMode, mode: P.mode, spd: +Math.hypot(B.vel.x, B.vel.z).toFixed(1), y: +B.pos.y.toFixed(2), floor: +B.floorY.toFixed(2), air: B.air, meter: Math.round(B.meter),
    winded: +B.winded.toFixed(2), drift: B.drifting, fov: +(a.cam.extraFov || 0).toFixed(1), boardK: +(P.boardK || 0).toFixed(2), py: +P.pos.y.toFixed(2), state: a.state }; });
  const st = () => p.evaluate(() => { const a = __app; return { board: a.quests.state('board'), step: a.quests.state('board') !== -1 && a.quests.state('board') !== 'done' ? a.quests.stepId('board') : '-', flags: ['hoverboard', 'boardLeapt', 'boardTold'].map(f => f + ':' + (a.prog.flags[f] || 0)).join(' '), core: a.prog.items.gravcore || 0, amber: a.prog.amber }; });
  const hud = () => p.evaluate(() => { const $ = (id) => document.getElementById(id); return { ride: !$('hRide').classList.contains('hidden'), name: $('hRideN').textContent, help: $('hRideH') ? $('hRideH').textContent : '(no id)', bar: $('hSpirit').style.width, tired: $('hSpirit').classList.contains('tired'),
    hHboard: $('hH').classList.contains('board'), hHsvg: $('hH').innerHTML.slice(0, 40), panelBoard: $('hRide').classList.contains('board'), stam: !$('hStRow').classList.contains('hidden') }; });
  const place = (x, z, yaw) => p.evaluate(([x, z, yaw]) => { const P = __app.player; P.place(x, z, yaw); __app.cam.snap(P.pos, P.yaw + Math.PI); }, [x, z, yaw]);
  const aim = (yaw) => p.evaluate((yaw) => { __app.cam.yaw = yaw + Math.PI; }, yaw);
  const ready = (id) => p.evaluate(id => {
    const v = __app.town.find(id); if (!v) return 'none';
    if (v.inside || (v.path && v.path.length)) { const g = v.goal; v.inside = false; v.goInside = false; v.path = null; if (g) v.place(g.x, g.z, g.ry ?? v.yaw); v.arrive(); }
    return `${v.pos.x.toFixed(1)},${v.pos.y.toFixed(1)},${v.pos.z.toFixed(1)} ${v.act}`;
  }, id);
  const goTalk = async (id) => {
    const r = await ready(id); let prompt = '';
    for (const dist of [1.8, 2.4, 3.0]) {
      await p.evaluate(([id, dist]) => { const v = __app.town.find(id), P = __app.player; const a = v.faceYaw ?? v.yaw; const x = v.pos.x + Math.sin(a) * dist, z = v.pos.z + Math.cos(a) * dist; P.place(x, z, Math.atan2(v.pos.x - x, v.pos.z - z), v.pos.y); __app.cam.snap(P.pos, P.yaw + Math.PI); }, [id, dist]);
      await settle(2);
      const ok = await p.evaluate((id) => { const P = __app.player, t = __app.town.talkTarget(P.pos, P.yaw); return !!t && t.id === id; }, id);
      prompt = await p.evaluate(() => document.getElementById('hPrompt').textContent);
      if (ok) break;
    }
    await key('KeyE'); await ticks(p, 30);
    return r + ' | ' + prompt;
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
  // a long clear stretch of street: no walls, posts or trees within 1.6 m of the line, flat, dry
  const findRun = (len, avoid) => p.evaluate(([len, avoid]) => {
    const E = __app.era, P = __app.player, T = E.T, out = [];
    const clear = (x0, z0, dx, dz) => {
      const g0 = P.groundHeight(x0, z0, 999);
      if (Math.abs(g0 - E.groundAt(x0, z0)) > 0.2) return false;
      for (let s = -6; s <= len; s += 1.5) {
        const x = x0 + dx * s, z = z0 + dz * s;
        if (Math.abs(E.groundAt(x, z) - g0) > 0.25 || E.waterAt(x, z) > g0 - 0.2) return false;
        for (const c of E.cols.near(x, z, [])) if (c.y1 > g0 + 1.0 && c.y0 < g0 + 3.2 && E.cols.push(c, x, z, 1.6, g0 + 1.0, g0 + 3.2)) return false;
        const F = E.flora.collidersNear(x, z, []); for (let q = 0; q < F.length; q += 5) if (Math.hypot(x - F[q], z - F[q + 1]) < F[q + 2] + 1.6) return false;
      }
      return true;
    };
    for (let k = -5; k <= 5; k++) {
      const L = T.GX0 + T.GRID * 3 * k, M = T.GZ0 + T.GRID * 3 * k;
      for (let s = -1400; s <= 1400 - len; s += 40) {
        if (clear(L, s, 0, 1)) out.push({ x: L, z: s, dx: 0, dz: 1 });
        if (clear(s, M, 1, 0)) out.push({ x: s, z: M, dx: 1, dz: 0 });
      }
    }
    // the nearest to the middle of the city, not the one to avoid
    out.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
    return out.filter(o => !avoid || Math.hypot(o.x - avoid.x, o.z - avoid.z) > 300).slice(0, 3);
  }, [len, avoid || null]);
  await p.evaluate(() => { __app.play(); __app.setTime(13, true); }); await settle(4);
  await hook();
  const C0 = await p.evaluate(() => ({ era: __app.era.id, riding: __app.riding && __app.riding.constructor.name, ready: __app.riding.ready, has: __app.riding.has, icon: __app.riding.icon }));
  console.log('start', JSON.stringify(C0), JSON.stringify(await st()));

  // ---------- before the board: H is Glimmerhorn's polite no ----------
  if (has('pre')) {
    await key('KeyH'); await ticks(p, 10);
    console.log('H with no board:', JSON.stringify({ ride: (await R()).ride, toast: await p.evaluate(() => { const t = document.querySelector('#hToasts .toast:last-child'); return t ? t.textContent.slice(0, 90) : '(none)'; }) }), await evs());
  }

  // ---------- Rook builds Sparrow ----------
  let rook = null;
  if (has('build')) {
    console.log('rook:', await goTalk('rook'));
    rook = await p.evaluate(() => { const v = __app.town.find('rook'); return [v.pos.x, v.pos.y, v.pos.z]; });
    const first = [];
    for (let i = 0; i < 3; i++) { const s = await p.evaluate(() => ({ on: __app.dialogue.on, id: __app.dialogue.id })); if (!s.on) break; first.push(s.id); await key('KeyE'); await ticks(p, 3); await key('KeyE'); await ticks(p, 4); }
    console.log('  lines', first.join(' > '));
    // the talk closes, the film starts the next frame
    await ticks(p, 3);
    const f0 = await p.evaluate(() => ({ state: __app.state, film: !!__app.director, cine: __app.director && __app.director.total }));
    console.log('  film', JSON.stringify(f0), await evs());
    if (f0.film) {
      for (const [t, n] of [[1.0, '00_hammer'], [1.7, '01_core'], [1.5, '02_rise'], [1.9, '03_float']]) { await run(t); await snap(n); }
      for (let i = 0; i < 40 && await p.evaluate(() => !!__app.director); i++) await run(0.25);
    }
    await ticks(p, 4);
    console.log('  after the film', JSON.stringify({ state: await p.evaluate(() => __app.state), talk: await p.evaluate(() => __app.dialogue.id) }), JSON.stringify(await st()), await evs());
    await snap('04_rook_core3');
    console.log('  then', await through());
    console.log('  hud', JSON.stringify(await hud()), JSON.stringify(await st()));
    // talking to Rook again
    console.log('rook again:', await goTalk('rook'), '|', await through());
  } else await p.evaluate(() => { __app.prog.flags.hoverboard = 1; __app.prog.items.gravcore = 0; });

  // ---------- riding ----------
  await p.evaluate(() => { const C = __app.combat; for (const e of C.enemies) e.remove(); C.enemies = []; if (__app.spawner) __app.spawner.camps.forEach(c => { c.on = true; c.alive = []; }); __app.setTime(21, true); });
  const runs = await findRun(260);
  console.log('clear runs', JSON.stringify(runs));
  const A = runs[0];
  if (has('ride') && A) {
    const yaw = Math.atan2(A.dx, A.dz);
    await place(A.x, A.z, yaw); await settle(2);
    await key('KeyH'); await ticks(p, 30);
    console.log('mounted', JSON.stringify(await R()), JSON.stringify(await hud()), await evs());
    await snap('10_mounted');
    await aim(yaw); await hold('KeyW', true);
    const sp = []; for (let i = 0; i < 6; i++) { await run(0.5); sp.push((await R()).spd); }
    console.log('cruise speeds', sp.join(' '), JSON.stringify(await R()));
    await snap('11_cruise');
    await hold('ShiftLeft', true);
    const bs = []; for (let i = 0; i < 4; i++) { await run(0.5); bs.push((await R()).spd); }
    console.log('boost speeds', bs.join(' '), JSON.stringify(await R()), 'hud', JSON.stringify(await hud()));
    await snap('12_boost');
    for (let i = 0; i < 10 && !(await R()).winded; i++) await run(0.5);
    console.log('meter out', JSON.stringify(await R()), JSON.stringify(await hud()), await evs());
    await hold('ShiftLeft', false); await hold('KeyW', false); await run(1.5);
    console.log('coasting', JSON.stringify(await R()));
    // a drift: back up to speed, then turn hard
    await place(A.x, A.z, yaw); await settle(1); await key('KeyH'); await ticks(p, 30); await aim(yaw); await hold('KeyW', true); await run(2.6);
    await aim(yaw + 1.4); let dr = false;
    for (let i = 0; i < 12; i++) { await ticks(p, 5); const r = await R(); if (r.drift) dr = true; if (i === 4) await snap('13_drift'); }
    console.log('drift seen', dr, JSON.stringify(await R()), await evs());
    await hold('KeyW', false); await run(2);
    // the hum (the audio may not run in a headless page)
    console.log('hum', JSON.stringify(await p.evaluate(() => { const A = __app.audio, B = (__app.riding.lark ? __app.riding.board : __app.riding); return { ctx: A.ctx ? A.ctx.state : 'none', buf: !!(A.bufs && A.bufs.boardHum), hum: !!B.hum, gain: B.hum ? +B.hum.g.gain.value.toFixed(3) : null, rate: B.hum ? +B.hum.src.playbackRate.value.toFixed(2) : null }; })));
  }

  // ---------- the hop, the Gravity Leap, floating down ----------
  if (has('jump') && A) {
    const yaw = Math.atan2(A.dx, A.dz);
    const air = async (holdT, floatIt) => {
      await place(A.x, A.z, yaw); await settle(1); await key('KeyH'); await ticks(p, 40);
      const g = (await R()).floor; await hold('Space', true);
      await ticks(p, Math.max(1, Math.round(holdT * 60))); await hold('Space', false);
      let top = 0, t = 0, minVy = 0, landed = false; const shotAt = floatIt ? 40 : 20;
      for (let i = 0; i < 300; i++) {
        await ticks(p, 1);
        if (floatIt && i === 30) await hold('Space', true);
        const r = await p.evaluate(() => { const B = (__app.riding.lark ? __app.riding.board : __app.riding); return { y: B.pos.y, air: B.air, vy: B.vy, fl: B.floating }; });
        top = Math.max(top, r.y - g - 0.42); t = i / 60; if (r.vy < minVy) minVy = r.vy;
        if (i === shotAt && holdT > 0.5) await snap(floatIt ? '21_float' : '20_leap');
        if (!r.air && i > 5) { landed = true; break; }
      }
      await hold('Space', false);
      const s = await R(); await key('KeyE'); await ticks(p, 30);
      return { rise: +top.toFixed(2), air: +t.toFixed(2), minVy: +minVy.toFixed(1), landed, meter: s.meter };
    };
    console.log('hop (tap)', JSON.stringify(await air(0.05, false)), await evs());
    console.log('leap (full)', JSON.stringify(await air(0.85, false)), await evs(), JSON.stringify(await st()));
    console.log('leap + float', JSON.stringify(await air(0.85, true)), await evs());
  }

  // ---------- a roof: Gravity Leap onto the lowest one we can find next to a clear street ----------
  if (has('roof')) {
    const roof = await p.evaluate(() => {
      const E = __app.era, P = __app.player, found = [];
      for (const c of E.cols.all) {
        if (!c.bld || c.kind !== 'box') continue;
        const g = E.groundAt(c.x, c.z), R = c.y1 - g; if (R < 4 || R > 8.7) continue;
        // each face: a clear run 34 m out from it, square to the face
        for (const [nx, nz, h] of [[1, 0, c.hx], [-1, 0, c.hx], [0, 1, c.hz], [0, -1, c.hz]]) {
          const fx = c.x + nx * h, fz = c.z + nz * h; let ok = true;
          for (let s = 1.5; s <= 34 && ok; s += 1.5) {
            const x = fx + nx * s, z = fz + nz * s;
            if (Math.abs(P.groundHeight(x, z, 999) - g) > 0.3 || E.waterAt(x, z) > g - 0.2) ok = false;
            for (const d of E.cols.near(x, z, [])) if (d !== c && d.y1 > g + 1.0 && E.cols.push(d, x, z, 1.4, g + 1.0, g + 3)) ok = false;
            const F = E.flora.collidersNear(x, z, []); for (let q = 0; q < F.length; q += 5) if (Math.hypot(x - F[q], z - F[q + 1]) < F[q + 2] + 1.4) ok = false;
          }
          if (ok) found.push({ fx, fz, nx, nz, R: +R.toFixed(2), g, w: nx ? c.hz : c.hx, top: c.y1, dist: Math.hypot(c.x, c.z) });
        }
      }
      found.sort((a, b) => a.R - b.R || a.dist - b.dist);
      return { n: found.length, best: found.slice(0, 3) };
    });
    console.log('low roofs', JSON.stringify(roof));
    const F = roof.best[0];
    if (F) {
      const yaw = Math.atan2(-F.nx, -F.nz);
      await place(F.fx + F.nx * 32, F.fz + F.nz * 32, yaw); await settle(1); await key('KeyH'); await ticks(p, 40); await aim(yaw); await hold('KeyW', true);
      let charged = false, released = false, best = -99, onRoof = false, shot = false;
      for (let i = 0; i < 260; i++) {
        await ticks(p, 1);
        const r = await p.evaluate(([fx, fz, nx, nz]) => { const B = (__app.riding.lark ? __app.riding.board : __app.riding); return { d: (B.pos.x - fx) * nx + (B.pos.z - fz) * nz, fl: B.floorY, air: B.air, y: B.pos.y }; }, [F.fx, F.fz, F.nx, F.nz]);
        if (!charged && r.d < 25) { charged = true; await hold('Space', true); }
        if (charged && !released && r.d < 12.5) { released = true; await hold('Space', false); }
        if (released) best = Math.max(best, r.fl);
        if (released && !r.air && r.fl > F.top - 0.3) { onRoof = true; if (!shot) { shot = true; await run(0.4); await snap('30_roof'); } break; }
      }
      await hold('KeyW', false); await hold('Space', false);
      console.log('roof leap', JSON.stringify({ R: F.R, top: F.top, best: +best.toFixed(2), onRoof }), JSON.stringify(await R()), await evs());
      // ride off the far edge and land in the street
      if (onRoof) { await hold('KeyW', true); let fell = false; for (let i = 0; i < 40; i++) { await run(0.25); const r = await R(); if (r.floor < F.top - 2) fell = true; if (fell && !r.air) break; } await hold('KeyW', false); console.log('off the roof', JSON.stringify(await R()), await evs()); }
      await key('KeyE'); await ticks(p, 30);
    }
  }

  // ---------- the canal: mount in the water, skim along it ----------
  if (has('water')) {
    const c = await p.evaluate(() => { const E = __app.era, C = E.T.CANAL, k = C.total * 0.45, a = C.at(k), b = C.at(k + 2); return { x: a.x, z: a.z, yaw: Math.atan2(b.x - a.x, b.z - a.z), w: E.waterAt(a.x, a.z), g: E.groundAt(a.x, a.z) }; });
    console.log('canal', JSON.stringify(c));
    await place(c.x, c.z, c.yaw); await settle(2);
    console.log('  in the water', JSON.stringify(await p.evaluate(() => ({ mode: __app.player.mode, y: +__app.player.pos.y.toFixed(2) }))));
    await key('KeyH'); await ticks(p, 40);
    console.log('  mounted', JSON.stringify(await R()));
    await aim(c.yaw); await hold('KeyW', true);
    let lo = 99, hi = -99; for (let i = 0; i < 10; i++) { await run(0.3); const r = await R(); if (!r.air) { lo = Math.min(lo, r.y); hi = Math.max(hi, r.y); } if (i === 6) await snap('40_canal'); }
    await hold('KeyW', false);
    console.log('  skimming', JSON.stringify({ lo, hi, water: c.w }), JSON.stringify(await R()), await evs());
    await key('KeyE'); await run(1.5);
    console.log('  stepped off in the water', JSON.stringify(await p.evaluate(() => ({ mode: __app.player.mode, ride: !!__app.player.ride }))));
  }

  // ---------- a wall at full boost ----------
  if (has('wall')) {
    const w = await p.evaluate(() => {
      const E = __app.era, P = __app.player;
      for (const c of E.cols.all) {
        if (!c.bld || c.kind !== 'box' || c.y1 - E.groundAt(c.x, c.z) < 15) continue;
        const g = E.groundAt(c.x, c.z);
        for (const [nx, nz, h] of [[1, 0, c.hx], [-1, 0, c.hx], [0, 1, c.hz], [0, -1, c.hz]]) {
          const fx = c.x + nx * h, fz = c.z + nz * h; let ok = true;
          for (let s = 1.5; s <= 40 && ok; s += 1.5) {
            const x = fx + nx * s, z = fz + nz * s;
            if (Math.abs(P.groundHeight(x, z, 999) - g) > 0.3 || E.waterAt(x, z) > g - 0.2) ok = false;
            for (const d of E.cols.near(x, z, [])) if (d !== c && d.y1 > g + 1.0 && E.cols.push(d, x, z, 1.4, g + 1.0, g + 3)) ok = false;
            const F = E.flora.collidersNear(x, z, []); for (let q = 0; q < F.length; q += 5) if (Math.hypot(x - F[q], z - F[q + 1]) < F[q + 2] + 1.4) ok = false;
          }
          if (ok) return { fx, fz, nx, nz, c: [c.x, c.z, c.hx, c.hz] };
        }
      }
      return null;
    });
    console.log('wall', JSON.stringify(w));
    if (w) {
      const yaw = Math.atan2(-w.nx, -w.nz);
      await place(w.fx + w.nx * 38, w.fz + w.nz * 38, yaw); await settle(1); await key('KeyH'); await ticks(p, 40); await aim(yaw);
      await hold('KeyW', true); await hold('ShiftLeft', true);
      let minD = 99, sp0 = 0;
      for (let i = 0; i < 30; i++) { await ticks(p, 6); const r = await p.evaluate(([fx, fz, nx, nz]) => { const B = (__app.riding.lark ? __app.riding.board : __app.riding); return { d: (B.pos.x - fx) * nx + (B.pos.z - fz) * nz, s: Math.hypot(B.vel.x, B.vel.z) }; }, [w.fx, w.fz, w.nx, w.nz]); if (r.d < 4 && !sp0) sp0 = r.s; minD = Math.min(minD, r.d); if (i === 18) await snap('50_wall'); }
      await hold('KeyW', false); await hold('ShiftLeft', false);
      console.log('  bonk', JSON.stringify({ speedBefore: +sp0.toFixed(1), closest: +minD.toFixed(2), r: 0.62 }), JSON.stringify(await R()), await evs());
      await key('KeyE'); await ticks(p, 30);
    }
  }

  // ---------- the spin and a ram ----------
  if (has('spin') && A) {
    const yaw = Math.atan2(A.dx, A.dz);
    await place(A.x, A.z, yaw); await settle(1); await key('KeyH'); await ticks(p, 40);
    const mk = (d) => p.evaluate(async (d) => { const m = await import('./js/actors/enemies.js'); const P = __app.player, C = __app.combat; const e = new m.Enemy(__app, 'hound', P.pos.x + Math.sin(P.yaw) * d, P.pos.z + Math.cos(P.yaw) * d, null); C.enemies.push(e); e.aggro = false; return C.enemies.length; }, d);
    await mk(1.8); await ticks(p, 4);
    const hp0 = await p.evaluate(() => __app.combat.enemies.map(e => Math.round(e.hp)));
    await p.evaluate(() => { __app.input.mhit[0] = true; }); await ticks(p, 1); await ticks(p, 20);
    await snap('60_spin'); await ticks(p, 20);
    const hp1 = await p.evaluate(() => __app.combat.enemies.map(e => Math.round(e.hp) + (e.alive ? '' : ' dead')));
    console.log('spin', JSON.stringify({ hp0, hp1 }), await evs());
    // a ram: a hound 30 m up the street, ride through it at speed
    await p.evaluate(() => { const C = __app.combat; for (const e of C.enemies) e.remove(); C.enemies = []; });
    await key('KeyE'); await ticks(p, 30);
    await place(A.x, A.z, yaw); await settle(1); await key('KeyH'); await ticks(p, 40); await mk(32); await aim(yaw);
    const h0 = await p.evaluate(() => __app.combat.enemies.map(e => Math.round(e.hp)));
    await hold('KeyW', true); await run(2.6); await hold('KeyW', false);
    const h1 = await p.evaluate(() => __app.combat.enemies.map(e => Math.round(e.hp) + (e.alive ? '' : ' dead')));
    console.log('ram', JSON.stringify({ h0, h1 }), JSON.stringify(await R()), await evs());
    await p.evaluate(() => { const C = __app.combat; for (const e of C.enemies) e.remove(); C.enemies = []; });
    await key('KeyE'); await ticks(p, 30);
  }

  // ---------- stepping off with E and with H; the guardian refusal ----------
  if (has('off') && A) {
    const yaw = Math.atan2(A.dx, A.dz);
    await place(A.x, A.z, yaw); await settle(1);
    await key('KeyH'); await ticks(p, 30); const a = (await R()).on;
    await key('KeyE'); await ticks(p, 30); const b = (await R()).on;
    await key('KeyH'); await ticks(p, 30); const c = (await R()).on;
    await key('KeyH'); await ticks(p, 30); const d = (await R()).on;
    console.log('H on', a, '| E off', !b, '| H on', c, '| H off', !d, JSON.stringify(await hud()), await evs());
    const g = await p.evaluate(() => {
      const A = __app, B = A.boss, C = A.combat, s0 = B.state, a0 = B.awake, c0 = C.boss;
      C.boss = B; B.awake = true; B.state = 'stalk';
      A.riding.call(); const refused = !A.riding.on;
      B.awake = a0; B.state = s0; A.riding.call(); const after = A.riding.on;
      B.awake = true; B.state = 'stalk'; A.riding.update(1 / 60); const thrown = !A.riding.on;
      B.awake = a0; B.state = s0; C.boss = c0;
      return { refused, after, thrown };
    });
    console.log('guardian awake: refused', g.refused, '| allowed after', g.after, '| stepped off when it woke', g.thrown, await evs());
  }

  // ---------- another age: stepping off, and H calling Glimmerhorn in the forest ----------
  if (has('era') && A) {
    const yaw = Math.atan2(A.dx, A.dz);
    await place(A.x, A.z, yaw); await settle(1); await key('KeyH'); await ticks(p, 30);
    const r = await p.evaluate(() => { const A = __app, P = A.player, city = A.era; A.switchEra(A.eras.forest); const o = { era: A.era.id, ride: !!P.ride, fm: P.forceMode, riding: A.riding.constructor.name }; A.cityBack = city; return o; });
    await settle(3);
    console.log('in the forest', JSON.stringify(r), JSON.stringify(await hud()));
    await p.evaluate(() => { const A = __app; A.switchEra(A.cityBack); delete A.cityBack; }); await settle(3);
    console.log('back in the city', JSON.stringify(await p.evaluate(() => ({ era: __app.era.id, riding: __app.riding.constructor.name, ride: !!__app.player.ride }))), JSON.stringify(await hud()));
  }

  // ---------- the save ----------
  if (has('save')) {
    await p.evaluate(() => __app.save()); await sleep(200);
    await p.reload(); await p.waitForFunction(() => window.__app && window.__app.ready, null, { timeout: 240000 });
    await p.evaluate(() => { __app.play(); }); await settle(4);
    console.log('after reload', JSON.stringify(await st()), JSON.stringify(await p.evaluate(() => ({ era: __app.era.id, ride: !!__app.player.ride, icon: __app.riding.icon }))));
    await key('KeyH'); await ticks(p, 30);
    console.log('  H', JSON.stringify(await R()));
    await key('KeyE'); await ticks(p, 30);
  }
  const E = errs(); console.log('errors:', E.length ? E.join('\n') : 'none');
  await close(); process.exit(0);
})().catch(async e => { console.log('FAILED', e && e.stack || e); try { await close(); } catch (_) {} process.exit(1); });
