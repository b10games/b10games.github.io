// AEGIS, the guardian of Neon City: asleep before the city is lit, rising when Sprig steps onto the field (the
// film, the walls of light), each attack and its warning, the shield turning blows from in front, the relay
// shocking it, the second phase (the fence of hexagons) and the third (the open core, the slam), a knock-out
// starting it over, beating it (the film, its memory of the Dark King, the Gravity Core), Vesper, the save.
const { open, ticks, close, OUT } = require('./lib.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ALL = ['relaylow', 'relayyards', 'relaylabs', 'relaybay', 'relaystation', 'relayheights', 'relayarena', 'relaypark'];
const SAVE = {
  v: 1, created: Date.now(), playTime: 3600, era: 'city', pos: null, yaw: 0, time: 13,
  hp: 160, maxHp: 160, level: 4, xp: 0, amber: 400, items: { dew: 6 }, weapons: ['sproutblade'], weapon: 'sproutblade', armor: [], equip: { head: null, chest: null, legs: null, feet: null },
  healed: { glade: 1, hollow: 1, whisper: 1, tree: 1 }, harps: {}, cleared: {}, drops: {}, checkpoint: null, relays: Object.fromEntries(ALL.map(id => [id, 1])),
  quests: { dawn: { step: 2, done: true, t: 1 }, door: { step: 9, done: true, t: 1 }, eye: { step: 3, done: true, t: 1 }, future: { step: 2, done: true, t: 1 }, neon: { step: 3, done: true, t: 1 },
    cells: { step: 4, done: true, t: 1 }, heartlines: { step: 3, done: true, t: 1 }, aegis: { step: 0, done: false, t: 1 } }, track: 'aegis',
  flags: { intro: 1, doorOpen: 1, skyVisited: 1, cityOpen: 1, cityVisited: 1, bramble: 1, glimbond: 1, gloamhorn: 1, metOrin: 1, byteJoined: 1, vesperCell: 1, aegisAwake: 1, sableVision: 1 },
  found: {}, talked: {}, opened: {}, seen: '', pin: null
};
const ONLY = process.argv[2] || '', has = (k) => !ONLY || ONLY.split(',').includes(k);
(async () => {
  const { p, errs, loadMs } = await open({ query: '?q=medium', init: (s) => { if (!sessionStorage.getItem('t22')) { sessionStorage.setItem('t22', 1); localStorage.setItem('tt_save_v1', s); } }, initArg: JSON.stringify(SAVE) });
  console.log('loaded in', loadMs, 'ms');
  const run = async (sec, draw = false) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i += 10) { await ticks(p, Math.min(10, n - i), draw && i + 10 >= n); await sleep(12); } };
  const snap = async (name) => { await ticks(p, 1, true); await p.screenshot({ path: OUT + 'aeg_' + name + '.png', timeout: 150000 }); console.log('shot', name); };
  const key = async (c) => { await p.evaluate(c => __app.key(c, true), c); await ticks(p, 1); await p.evaluate(c => __app.key(c, false), c); await ticks(p, 1); };
  const B = () => p.evaluate(() => { const b = __app.boss, a = b.m.a; return { name: b.name, state: b.state, hp: Math.round(b.hp), phase: b.phase, awake: b.awake, vis: b.m.root.visible, wall: +b.wallK.toFixed(2), app: __app.state,
    hero: Math.round(__app.player.hp), mode: __app.player.mode, en: __app.combat.enemies.filter(e => e.alive).length, split: +a.split.toFixed(2), gone: +a.gone.toFixed(2), chest: +a.chest.toFixed(2),
    pos: [Math.round(b.pos.x), Math.round(b.pos.z)], alt: +b.alt.toFixed(1), bar: !document.getElementById('hBoss').classList.contains('hidden') }; });
  const st = () => p.evaluate(() => { const a = __app; return { q: Object.fromEntries(Object.entries(a.prog.quests).filter(([k, v]) => !v.done).map(([k, v]) => [k, a.quests.stepId(k)])), done: Object.keys(a.prog.quests).filter(k => a.prog.quests[k].done).join(','),
    flags: ['aegis', 'aegisMemory', 'gravcore'].map(f => f + ':' + (a.prog.flags[f] || 0)).join(' '), core: a.prog.items.gravcore || 0, amber: a.prog.amber }; });
  const through = async (picks = [], shotAt = {}) => {
    let k = 0; const log = [];
    for (let i = 0; i < 80; i++) {
      const s = await p.evaluate(() => { const d = __app.dialogue; return { on: d.on, id: d.id, typing: d.typing }; });
      if (!s.on) break; log.push(s.id);
      if (shotAt[s.id]) { for (let j = 0; j < 30; j++) await ticks(p, 4, j > 26); await snap(shotAt[s.id]); delete shotAt[s.id]; }
      if (s.typing) { await key('KeyE'); await ticks(p, 3); }
      const n = await p.evaluate(() => __app.dialogue.choices ? __app.dialogue.choices.length : 0);
      if (n) { const c = k < picks.length ? picks[k] : n; k++; await key('Digit' + c); } else await key('KeyE');
      await ticks(p, 4);
    }
    return log.join(' > ');
  };
  await p.evaluate(() => { __app.play(); __app.setTime(20, true); window.__ev = []; for (const n of ['aegisRumble', 'aegisRise', 'aegisEye', 'aegisWall', 'aegisThrust', 'aegisRush', 'aegisWind', 'aegisBlock', 'aegisShock', 'aegisHex', 'aegisBurst', 'aegisBeam', 'aegisSweep', 'aegisLift', 'aegisOverload', 'aegisBreach', 'aegisZap', 'aegisHolo', 'bossDown', 'bossFreed', 'bossStart', 'slam', 'hurt', 'pickup', 'questDone', 'questStep']) __app.bus.on(n, () => __ev.push(n)); });
  await run(1); await sleep(800); await run(0.5);
  const evs = async () => { const e = await p.evaluate(() => { const c = {}; for (const n of __ev) c[n] = (c[n] || 0) + 1; __ev.length = 0; return c; }); return JSON.stringify(e); };
  const S = await p.evaluate(() => { const s = __app.era.stadium, b = __app.boss; return { x: s.x, z: s.z, r: s.r, gy: __app.era.groundAt(s.x, s.z), home: [b.home.x, b.home.z] }; });
  console.log('stadium', JSON.stringify(S), 'start', JSON.stringify(await st()));
  console.log('boss', JSON.stringify(await B()));
  // walk in through the north gate (towards the middle), stop at the edge of the field
  const place = (x, z, tx, tz) => p.evaluate(([x, z, tx, tz]) => { const P = __app.player; P.place(x, z, Math.atan2(tx - x, tz - z)); __app.cam.snap(P.pos, P.yaw + Math.PI); }, [x, z, tx, tz]);
  await place(S.x, S.z - 75, S.x, S.z); await run(1);
  console.log('outside (75 m):', JSON.stringify(await B()));
  await snap('00_gate');
  await place(S.x + 6, S.z - 34, S.x, S.z); await run(0.2);
  console.log('stepped on:', JSON.stringify(await B()));
  // the film
  for (const [t, n] of [[1.2, '01_tremble'], [2.2, '02_rise'], [2.0, '03_rise2'], [1.6, '04_eye'], [1.6, '05_walls']]) { await run(t); await snap(n); }
  await run(2.5);
  console.log('after the film', JSON.stringify(await B()), await evs());
  await snap('06_fight');
  await p.evaluate(() => { __app.god = true; });
  // ---------- each attack: the warning, then the blow ----------
  const stand = (dist, side = 0) => p.evaluate(([dist, side]) => { const b = __app.boss, P = __app.player, f = { x: Math.sin(b.yaw), z: Math.cos(b.yaw) }; const x = b.pos.x + f.x * dist + f.z * side, z = b.pos.z + f.z * dist - f.x * side; P.place(x, z, Math.atan2(b.pos.x - x, b.pos.z - z)); __app.cam.snap(P.pos, P.yaw + Math.PI); }, [dist, side]);
  const force = async (pick, wait, name, wait2, name2) => {
    await p.evaluate(pick => { const b = __app.boss; b.clearAttack(); b.start(pick); }, pick);
    await run(wait, true); await snap(name); if (wait2) { await run(wait2, true); await snap(name2); }
    await run(1.6);
    console.log('  after', pick, JSON.stringify(await B()));
  };
  // move it away from the relay first, so the thrust and the rush have room
  await p.evaluate(S => { const b = __app.boss; b.pos.set(S.x + 18, b.pos.y, S.z + 10); b.yaw = Math.atan2(-1, 0); b.state = 'stalk'; b.cool = 9; }, S);
  await run(0.3);
  await stand(8, 1.5); await force('thrust', 0.55, '10_thrust_warn', 0.35, '11_thrust');
  await stand(12, 2); await force('volley', 0.55, '12_volley', 0.75, '13_volley_land');
  // ---------- the shield: from in front blocked, from behind it lands ----------
  const swing = async () => { await p.evaluate(() => { const I = __app.input; I.mb[0] = true; I.mhit[0] = true; }); await ticks(p, 2); await p.evaluate(() => { __app.input.mb[0] = false; }); await run(0.6); };
  await p.evaluate(() => { const b = __app.boss; b.clearAttack(); b.state = 'stalk'; b.cool = 99; });
  let hp0 = (await B()).hp; await stand(3.4, 0); await run(0.2); await swing(); await swing();
  const front = (await B()).hp; await run(0.1, true); await snap('14_blocked');
  // from behind (hit at once, before it turns round)
  const [hpB, back] = await p.evaluate(() => { const b = __app.boss, P = __app.player, f = { x: Math.sin(b.yaw), z: Math.cos(b.yaw) }; P.place(b.pos.x - f.x * 3.6, b.pos.z - f.z * 3.6, b.yaw); const was = b.hp; b.hit(30, null, {}); return [Math.round(was), Math.round(b.hp)]; });
  console.log('shield: front', hp0, '->', front, '(blocked if equal) | from behind', hpB, '->', back, await evs());
  // ---------- the rush into the relay: shocked ----------
  await p.evaluate(S => { const b = __app.boss, P = __app.player; b.clearAttack(); b.pos.set(S.x + 22, b.pos.y, S.z); b.yaw = Math.atan2(-1, 0); P.place(S.x - 6, S.z + 0.5, Math.atan2(1, 0)); __app.cam.snap(P.pos, P.yaw + Math.PI); b.start('rush'); }, S);
  await run(0.8, true); await snap('15_rush_warn'); await run(0.6, true); await snap('16_rush');
  for (let i = 0; i < 20; i++) { await run(0.1); if ((await B()).state !== 'rush') break; }
  console.log('rush ended in', JSON.stringify(await B()));
  await run(0.4, true); await snap('17_shocked');
  const shocked = await p.evaluate(() => __app.boss.state);
  const hpS = (await B()).hp; await p.evaluate(() => __app.boss.hit(40, null, {})); console.log('shocked:', shocked, 'hit 40 ->', hpS, '->', (await B()).hp, await evs());
  await run(3.5);
  // a rush that misses: it skids at the wall
  await p.evaluate(S => { const b = __app.boss, P = __app.player; b.clearAttack(); b.state = 'stalk'; b.pos.set(S.x - 20, b.pos.y, S.z + 15); b.yaw = Math.atan2(0, 1); P.place(S.x - 20, S.z + 30, Math.PI); b.start('rush'); }, S);
  for (let i = 0; i < 40; i++) { await run(0.1); const s = (await B()).state; if (s !== 'rush' && s !== 'rushWind') break; }
  console.log('missed rush:', JSON.stringify(await B()));
  await run(1.5);
  // ---------- phase 2: overload, the fence ----------
  await p.evaluate(() => { const b = __app.boss; b.clearAttack(); b.state = 'recover'; b.st = 0; b.recoverFor = 0.1; b.cool = 99; b.hit(b.hp - b.maxHp * 0.64, null, { stagger: 0 }); });
  await run(0.5); console.log('phase 2:', JSON.stringify(await B()));
  await stand(13, 3); await run(1.2, true); await snap('20_overload');
  await run(2); console.log('  fence:', JSON.stringify(await B()), await evs());
  await p.evaluate(() => { __app.boss.cool = 99; });
  await stand(9, 0); await run(0.6, true); await snap('21_fence');
  // from outside the fence: blocked if a hexagon is in the way; from inside it lands
  const out = await p.evaluate(() => { const b = __app.boss, P = __app.player, h0 = b.hp; let blocked = 0, landed = 0;
    for (let k = 0; k < 14; k++) { b.m.a.spin += 0.45; b.m.update(0); const a = Math.atan2(P.pos.x - b.pos.x, P.pos.z - b.pos.z); const was = b.hp; b.hit(10, null, {}); if (b.hp < was) landed++; else blocked++; }
    return { blocked, landed, h0, h1: b.hp }; });
  await stand(3.0, 0); await run(0.2);
  const inside = await p.evaluate(() => { const b = __app.boss, was = b.hp; b.hit(10, null, {}); return was - b.hp; });
  console.log('  fence from 9 m: blocked', out.blocked, 'landed', out.landed, '| from inside (3 m): took', inside);
  // the fence throws Sprig back: walk out through it
  await p.evaluate(() => { __app.god = false; __app.player.hp = __app.player.maxHp; });
  const fenceHit = await p.evaluate(() => { const b = __app.boss, P = __app.player; let hits = 0; const hp = P.hp; for (let i = 0; i < 180; i++) { const d = Math.hypot(P.pos.x - b.pos.x, P.pos.z - b.pos.z); b.fence(P); __app.tick(1 / 60, false); } return { lost: hp - P.hp }; });
  console.log('  standing in the fence ring for 3 s: hero lost', fenceHit.lost);
  await p.evaluate(() => { __app.god = true; });
  await stand(16, 4); await force('beam', 1.0, '22_beam_warn', 0.9, '23_beam');
  await stand(5.2, 0); await force('sweep', 0.45, '24_sweep_warn', 0.25, '25_sweep');
  // ---------- phase 3: the core ----------
  await p.evaluate(() => { const b = __app.boss; b.clearAttack(); b.state = 'recover'; b.st = 0; b.recoverFor = 0.1; b.cool = 99; b.hit(b.hp - b.maxHp * 0.3, null, { stagger: 0 }); });
  await run(0.5); console.log('phase 3:', JSON.stringify(await B()));
  await stand(11, 2); await run(1.0, true); await snap('30_breach'); await run(2.5);
  console.log('  breach done', JSON.stringify(await B()), await evs());
  await stand(7, 0); await run(0.4, true); await snap('31_core');
  const core = await p.evaluate(() => { const b = __app.boss, P = __app.player, f = { x: Math.sin(b.yaw), z: Math.cos(b.yaw) }; P.place(b.pos.x + f.x * 3.2, b.pos.z + f.z * 3.2, b.yaw + Math.PI); let was = b.hp; b.hit(20, null, {}); const front = was - b.hp; P.place(b.pos.x - f.x * 3.2, b.pos.z - f.z * 3.2, b.yaw); was = b.hp; b.hit(20, null, {}); return { front, back: was - b.hp }; });
  console.log('  core from the front takes', core.front, 'from behind', core.back);
  await stand(10, 3); await force('slam', 0.9, '32_lift', 0.65, '33_hang');
  await run(0.3, true); await snap('34_slam_wave');
  // ---------- a knock-out starts it over ----------
  if (has('ko')) {
    await p.evaluate(() => { __app.god = false; const P = __app.player; P.hurt(P.hp + 50, __app.boss.pos, 5); });
    await run(6);
    console.log('after KO:', JSON.stringify(await B()), 'hero at', await p.evaluate(() => { const P = __app.player.pos; return P.x.toFixed(0) + ',' + P.z.toFixed(0); }));
    // back onto the field: no film the second time
    await p.evaluate(() => { __app.player.hp = __app.player.maxHp; });
    await place(S.x + 4, S.z - 34, S.x, S.z); await run(0.4);
    console.log('again:', JSON.stringify(await B()));
    await run(1.5); await snap('40_again');
    await p.evaluate(() => { __app.god = true; });
  }
  // ---------- beaten ----------
  await p.evaluate(() => { const b = __app.boss; b.clearAttack(); b.state = 'stalk'; b.cool = 99; if (b.phase < 3) { b.phase = 3; } b.hp = 30; });
  await stand(4, 1);
  await p.evaluate(() => { const b = __app.boss; b.state = 'stagger'; b.st = 0; b.hit(60, null, {}); });
  console.log('beaten:', JSON.stringify(await B()), await evs());
  for (const [t, n] of [[1.2, '50_fall'], [2.0, '51_core'], [2.0, '52_eye'], [2.2, '53_pure'], [2.4, '54_free']]) { await run(t); await snap(n); }
  for (let i = 0; i < 30; i++) { await run(0.3); if (await p.evaluate(() => __app.dialogue.on || __app.state === 'play')) break; }
  await run(0.8);
  console.log('after the film', JSON.stringify(await B()), JSON.stringify(await st()), await evs());
  const talk1 = await through([1], { aegis_3: '55_memory', aegis_5: '56_words' });
  console.log('AEGIS speaks:', talk1);
  console.log('  then', JSON.stringify(await st()), await evs(), 'holo left', await p.evaluate(() => !!__app.boss.holo));
  await run(2.5);
  console.log('  holo gone', await p.evaluate(() => !__app.boss.holo));
  // talking to it again (E), standing by its skirt
  await p.evaluate(() => { const b = __app.boss, P = __app.player, f = { x: Math.sin(b.yaw), z: Math.cos(b.yaw) }; P.place(b.pos.x + f.x * 4, b.pos.z + f.z * 4, b.yaw + Math.PI); __app.cam.snap(P.pos, P.yaw + Math.PI); });
  await run(0.6);
  console.log('prompt by AEGIS:', await p.evaluate(() => document.getElementById('hPrompt').textContent), '| target', await p.evaluate(() => { const t = __app.town.talkTarget(__app.player.pos, __app.player.yaw); return t ? t.id : null; }));
  await key('KeyE'); await run(0.5);
  await snap('57_talk_again');
  console.log('again:', await through());
  // ---------- Vesper ----------
  const toVes = await p.evaluate(() => { const v = __app.town.find('vesper'); if (!v) return 'no vesper'; const g = v.goal; v.inside = false; v.goInside = false; v.path = null; if (g) v.place(g.x, g.z, g.ry ?? v.yaw); v.arrive && v.arrive(); const a = v.faceYaw ?? v.yaw, P = __app.player, x = v.pos.x + Math.sin(a) * 2.0, z = v.pos.z + Math.cos(a) * 2.0; P.place(x, z, Math.atan2(v.pos.x - x, v.pos.z - z), v.pos.y); __app.cam.snap(P.pos, P.yaw + Math.PI); return 'ok'; });
  await run(1);
  await key('KeyE'); await run(0.5);
  console.log('Vesper:', toVes, await through());
  console.log('  then', JSON.stringify(await st()), await evs());
  // ---------- the save ----------
  await p.evaluate(() => __app.save());
  await p.reload(); await p.waitForFunction(() => window.__app && __app.ready, null, { timeout: 120000 });
  await p.evaluate(() => { __app.play(); }); await run(1.5);
  console.log('after reload', JSON.stringify(await B()), JSON.stringify(await st()));
  await place(S.x + 8, S.z - 30, S.x, S.z); await run(1, true); await snap('60_reload');
  const e = errs(); console.log('errors:', e.length ? '\n' + e.slice(0, 15).join('\n') : 'none');
  await close();
})().catch(e => { console.error(e); process.exit(1); });
