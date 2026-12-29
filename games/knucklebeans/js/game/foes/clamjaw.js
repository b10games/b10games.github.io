// Clamjaw: hops about shut tight, and shut nothing gets through. But it has to open to bite, and after every bite it is out of breath: then its pearl lies on its tongue, and every blow counts double.
// Knock on the shell a few times and it loses its temper sooner.
const SHELL = ['#dd2a68', '#fff0d2', '#13b3bd'], FOAM = '#dcfff6', DUST = '#d8e8dc', BITE = { circle: 1.25, ahead: .55 };
const puff = (a, n, o) => a.fx.puff({ at: a.pt(0, 0, .1), n, color: DUST, size: .24, life: .5, up: .9, spread: .9, ...o });
/** out of breath: the pearl is free */
const gasp = (a, s = 1.95) => { a.clip('open', { loop: false, fade: .04 }); a.sfx('cj_gasp'); a.f.weakT = s; a.f.weakX = 2; a.f.d.mad = 0; a.fx.puff({ at: a.pt(.6, 0, 1), n: 6, color: FOAM, size: .17, life: .8, up: 2.4, spread: .5 }); };
const pearl = a => a.fx.ring({ at: a.pt(.5), r: 1.5, color: '#fff2fa', life: .45, kind: 'glow' });
export default {
  id: 'clamjaw', name: 'Clamjaw', hp: 140, speed: 2.1, r: .85, h: 1.4, mass: 5.5, cost: 5, xp: 6, size: 'm', max: 5,
  colors: SHELL,
  sfx: { hurt: 'hit_wood', die: 'shatter_m' },
  sounds: {
    cj_snap: [.6, S => { S.knock(0, 260, 1); S.knock(.014, 390, .8); S.click(0, 1, 3000); S.thump({ f: 170, to: 52, dur: .16, vol: 1.1 }); S.noise({ dur: .1, type: 'lp', f: 900, vol: .6 }); }],
    cj_clack: [.3, S => { S.knock(0, 480, .9); S.knock(.05, 360, .6); S.click(0, .6, 2600); }],
    cj_creak: [.34, S => { for (let k = 0; k < 9; k++) S.tone({ t: k * .055, dur: .05, f: 120 + k * 16, to: 150 + k * 20, wave: 'saw', lp: 700 + k * 60, vol: .5 }); S.whoosh(.05, .5, 260, 620, 900, .5); }],
    cj_gasp: [.36, S => { S.whoosh(0, .34, 900, 520, 300, .8); S.voice({ dur: .42, path: [[0, 300], [.25, 210], [1, 150]], form: [[620, 5, 1], [1300, 6, .4]], breath: .7, vol: .7 }); for (let k = 0; k < 4; k++) S.tone({ t: .1 + k * .07, dur: .05, f: 500 + k * 90, to: 760 + k * 120, vol: .25 }); }],
  },
  attacks: {
    // these two are not attacks: `st` goes back, so that they take no turn away from the others
    hop: { clip: 'move', fade: .04, dur: 1, armor: true, at: [
      [0, a => { a.f.st = 'idle'; a.guard(360, 1.05); }], [.2, a => { a.jump(2.1, .55, .46, a.data.y); a.sfx('step', { vol: .5, pitch: .7 }); }],
      [.68, a => { puff(a, 5); a.sfx('cj_clack', { vol: .45, pitch: .7 }); }]], end(a) { if (a.run_.cutShort) a.guard(0, 0); } },
    shut: { clip: 'shut', loop: true, fade: .05, dur: .6, turn: .5, armor: true, at: [[0, a => { a.f.st = 'idle'; a.guard(360, .65); }]], end(a) { if (a.run_.cutShort) a.guard(0, 0); } },
    snap: { clip: 'snap', dur: 3.55, range: 2.9, cd: 1.6, aim: .35, armor: true, at: [
      [.02, a => { a.warn({ line: 3.7, w: 1.9 }, .8); a.sfx('cj_creak'); }],
      ...[.3, .45, .6].map(t => [t, a => a.fx.puff({ at: a.pt(1.9, (a.rand() - .5) * 1.4, .7), n: 2, color: FOAM, size: .12, life: .4, up: .5, spread: .3, dir: a.f.yaw + Math.PI, speed: 5 })]),
      [.72, a => { a.once = new Set(); a.dash(1.95, .14); a.sfx('swing_m', { pitch: .75 }); }], [.8, a => a.hurt(BITE, 16, { kb: 7, up: 3, once: a.once })],
      [.86, a => { a.hurt(BITE, 16, { kb: 7, up: 3, once: a.once }); a.sfx('cj_snap'); a.shake(.28, .2); a.fx.hit({ at: a.pt(1.1, 0, .9), size: 1.7, color: '#fff0d2', kind: 'light' }); puff(a, 7, { at: a.pt(.8, 0, .1), size: .3 }); }],
      [1.05, a => a.sfx('cj_clack', { vol: .5, pitch: 1.3 })], [1.2, a => a.sfx('cj_clack', { vol: .4, pitch: 1.5 })],
      [1.3, a => { gasp(a); pearl(a); }], [3.4, a => a.sfx('cj_clack', { pitch: .8 })]] },
    stomp: { clip: 'stomp', dur: 3.75, range: 8.5, min: 3.2, cd: 5, aim: .5, armor: true, at: [
      [0, a => { const d = a.data, f = a.f; if (d.x === undefined) { const p = f.target?.pos || a.pt(5); d.x = p.x; d.z = p.z; } a.guard(360, 1.12); a.to = a.pt().set(d.x, a.ground(d.x, d.z), d.z); a.w = Math.atan2(d.x - f.pos.x, d.z - f.pos.z); a.warn({ circle: 1.9 }, 1.12, { at: a.to }); a.sfx('e_warn', { pitch: .75, vol: .7 }); }],
      [.52, a => { a.jump(Math.hypot(a.to.x - a.f.pos.x, a.to.z - a.f.pos.z), 3, .6, a.w); a.sfx('boing', { pitch: .6 }); puff(a, 8, { size: .3 }); }],
      [1.12, a => { a.hurt({ circle: 1.9 }, 15, { kb: 7, up: 4 }); a.sfx('e_slam', { pitch: 1.1 }); a.shake(.4, .28); a.fx.ring({ at: a.f.pos, r: 2.6, color: DUST, life: .5, kind: 'dust' }); a.fx.crack({ at: a.f.pos, r: 1.5, color: '#3a3452', life: 2.4 }); }],
      [1.46, a => { gasp(a); pearl(a); }], [3.58, a => a.sfx('cj_clack', { pitch: .8 })]], end(a) { if (a.run_.cutShort) a.guard(0, 0); } },
  },
  onBlock(f, a) { const d = f.d; d.mad = (d.mad || 0) + 1; a?.sfx('cj_clack', { pitch: 1 + d.mad * .1 }); },
  think(f, dt, H) {
    const d = f.d, b = H.target(f); if (!b) { H.wander(f, .5); return; } const r = H.dist(f), mad = (d.mad || 0) > 3; d.wait = (d.wait ?? .6 + H.rand()) - dt;
    if (r < 3.6 && (mad || d.wait <= 0) && Math.abs(H.angle(f)) > .35) { H.face(f, b, 9); return; }
    if ((mad || d.wait <= 0) && H.tryAttack(f, 'snap')) { d.wait = .9 + H.rand() * 1.2; return; }
    if (d.wait <= 0 && r > 3.8 && r < 8.5 && H.ready(f, 'stomp') && H.rand() < .5 && (H.busy.get(b) || 0) < H.run.tokens) { const v = b.vel || f.def; d.wait = 1 + H.rand() * 1.5; H.busy.set(b, (H.busy.get(b) || 0) + 1); H.attack(f, 'stomp', { x: Math.round((b.pos.x + (v.x || 0) * .45) * 100) / 100, z: Math.round((b.pos.z + (v.z || 0) * .45) * 100) / 100 }); return; }
    if (r < 2.6) { H.attack(f, 'shut'); return; }
    H.chase(f, { stop: 1.6 }); H.attack(f, 'hop', { y: Math.round(Math.atan2(f.wx, f.wz) * 100) / 100 }); f.wx = f.wz = 0;                          // the way comes from the map, the hop does the walking
  },
};
