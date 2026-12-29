// Dredger: an old diving suit with a light in it and nobody else. Swings its anchor wide and slowly: go away - or go in close, the chain passes over nothing there.
// Throws it, and whoever it catches is pulled in. Brings it down with all its weight, and then the anchor is stuck in the ground: that is your turn.
const SUIT = ['#b8442c', '#e8a22c', '#fff3da'], FOAM = '#dcfff6', DUST = '#cfe0dc', NEAR = 1.45, FAR = 3.9, FROM = -112, TO = 118, T0 = 1, T1 = 1.36, LEN = 8.9, WIDE = 1.5;
const dust = (a, at, n = 6, size = .3) => a.fx.puff({ at, n, color: DUST, size, life: .6, up: 1, spread: .9 }), air = a => a.fx.puff({ at: a.pt(-.5, .25, 2.9), n: 3, color: FOAM, size: .13, life: .9, up: 2.6, spread: .25 });
export default {
  id: 'dredger', name: 'Dredger', hp: 200, speed: 1.7, r: .9, h: 2.6, mass: 8, cost: 7, xp: 9, size: 'l', max: 3,
  colors: SUIT,
  sfx: { hurt: 'hit_metal', die: 'dr_empty' },
  sounds: {
    dr_drag: [.26, S => { for (let k = 0; k < 7; k++) S.fm({ t: k * .06 + S.rand(0, .02), dur: .07, f: 300 + S.rand(0, 160), ratio: 2.7, index: 3, vol: .5 }); S.noise({ dur: .45, type: 'lp', f: 520, vol: .5, a: .08 }); }],
    dr_whirl: [.4, S => { S.whoosh(0, .42, 180, 520, 240, 1); S.ring(.05, 620, .12, .3); }],
    dr_bite: [.62, S => { S.thump({ f: 120, to: 34, dur: .3, vol: 1.2 }); S.ring(0, 310, .6, .7); S.crack(.01, 240, .9); S.noise({ dur: .25, type: 'lp', f: 700, vol: .6 }); }, { heavy: true }],
    dr_reel: [.34, S => { for (let k = 0; k < 11; k++) S.fm({ t: k * .035, dur: .05, f: 520 + (k % 3) * 90, ratio: 2.3, index: 2.5, vol: .5 }); }],
    dr_moan: [.42, S => { S.voice({ dur: .9, path: [[0, 92], [.3, 128], [.7, 104], [1, 70]], form: [[320, 6, 1], [760, 8, .5]], breath: .35, vol: 1, a: .12 }); S.echo(.16, .4, 2); }],
    dr_empty: [.6, S => { S.ring(0, 240, .6, .9); S.fm({ dur: .5, f: 180, ratio: 1.41, index: 4, vol: .6 }); S.whoosh(.05, .7, 900, 500, 160, .8); S.thump({ t: .1, f: 110, to: 40, dur: .25 }); }],
  },
  attacks: {
    swing: { clip: 'swing', dur: 2.8, range: 3.5, cd: 2.4, aim: .5, armor: true, at: [
      [.04, a => { a.warn({ arc: 230, r: FAR, r0: NEAR }, T0 - .02); a.sfx('dr_moan'); }], [.3, a => a.sfx('dr_drag')],
      [.96, a => { a.once = new Set(); a.sfx('swing_l', { pitch: .7 }); a.sfx('dr_whirl'); a.fx.slash({ at: a.pt(0, 0, 1), yaw: a.f.yaw, r: FAR, w: 1.5, from: FROM, to: TO, color: '#8fb6ff', core: '#ffffff', life: .42 }); }],
      ...Array.from({ length: 7 }, (_, i) => [T0 + (T1 - T0) * (i + .5) / 7, a => a.hurt({ arc: 46, r: FAR, r0: NEAR, yaw: a.f.yaw + (FROM + (TO - FROM) * (i + .5) / 7) / 57.3 }, 18, { kb: 10, up: 3, once: a.once })]),
      [1.62, a => { a.f.weakT = .9; a.f.weakX = 1.3; const p = a.pt(-.6, 2.1); a.sfx('dr_bite', { vol: .5, pitch: 1.2 }); dust(a, p); air(a); }]] },
    slam: { clip: 'slam', dur: 2.9, range: 3.4, min: 1.2, cd: 3, aim: .22, armor: true, at: [
      [.04, a => { a.warn({ circle: 1.75, ahead: 2.45 }, 1.01); a.sfx('e_warn', { pitch: .65 }); a.sfx('dr_drag'); }], [.92, a => a.sfx('swing_l', { pitch: .8 })],
      [1.05, a => { const p = a.pt(2.45); a.hurt({ circle: 1.75, ahead: 2.45 }, 22, { kb: 9, up: 5 }); a.sfx('dr_bite'); a.shake(.5, .3); a.fx.ring({ at: p, r: 2.5, color: DUST, life: .5, kind: 'dust' }); a.fx.crack({ at: p, r: 1.9, color: '#232a4a', life: 3 }); a.fx.shards({ at: p, n: 11, colors: ['#5f7898', '#cfe0dc', '#46558a'], speed: 5, up: 6, size: .17, life: .9 }); a.f.weakT = 1.2; a.f.weakX = 1.6; }],
      ...[1.5, 1.9].map(t => [t, a => { a.sfx('dr_reel', { pitch: .8 }); a.fx.shards({ at: a.pt(2.45), n: 4, colors: ['#5f7898', '#cfe0dc'], speed: 2.5, up: 4, size: .11, life: .6 }); air(a); }]), [2.16, a => { a.sfx('boing', { pitch: .6, vol: .7 }); dust(a, a.pt(2.45), 5); }]] },
    haul: { clip: 'haul', dur: 3.4, range: 8.4, min: 3.8, cd: 5, aim: .16, armor: true, at: [
      [.04, a => { a.warn({ line: LEN, w: WIDE }, .92); a.sfx('dr_moan', { pitch: 1.15 }); }], ...[.42, .62, .78].map((t, i) => [t, a => a.sfx('dr_whirl', { pitch: .9 + i * .15 })]),
      [.94, a => { a.once = new Set(); a.sfx('swing_l'); a.sfx('dr_reel'); }],
      // the nearer half first; whoever is caught flies back to the feet of the dredger
      ...[[1.0, LEN * .55], [1.09, LEN]].map(([t, l]) => [t, a => { const b = a.run.me, r = b ? Math.hypot(b.pos.x - a.f.pos.x, b.pos.z - a.f.pos.z) : 0; a.hurt({ line: l, w: WIDE }, 12, { kb: Math.max(7, Math.min(15, (r - 1.9) / .42)), up: 5, pull: true, once: a.once }); }]),
      [1.12, a => { const p = a.pt(LEN - .6); a.sfx('dr_bite', { at: p, vol: .8 }); a.fx.ring({ at: p, r: 1.7, color: DUST, life: .4, kind: 'dust' }); a.fx.shards({ at: p, n: 7, colors: ['#5f7898', '#cfe0dc'], speed: 4, up: 5, size: .14, life: .7 }); a.f.weakT = 1.5; a.f.weakX = 1.4; }],
      ...[1.5, 1.74, 1.98, 2.2].map((t, i) => [t, a => { a.sfx('dr_reel', { pitch: 1 + i * .06 }); dust(a, a.pt(LEN - 2.4 - i * 1.9), 4); if (i % 2) air(a); }])] },
  },
  think(f, dt, H) {
    const d = f.d, b = H.target(f); if (!b) { H.wander(f, .6); return; } const r = H.dist(f); d.wait = (d.wait ?? .8 + H.rand()) - dt;
    if ((d.step = (d.step ?? 0) - dt) < 0 && Math.hypot(f.vx, f.vz) > .5) { d.step = .68; H.run.sfx('dr_drag', { at: f.pos, vol: .35 }); }
    if (d.wait <= 0) {
      if (r < 4) for (const n of d.last === 'swing' ? ['slam', 'swing'] : ['swing', 'slam']) if (H.tryAttack(f, n)) { d.last = n; d.wait = .5 + H.rand() * .8; return; }
      if (r > 4 && H.tryAttack(f, 'haul')) { d.last = 'swing'; d.wait = .2; return; }                                        // what it has pulled in gets the slam
    }
    H.chase(f, { stop: 1.7, turn: 4.5 });
  },
};
