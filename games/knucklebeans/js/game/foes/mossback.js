// Mossback: a very old beetle. Charges in a straight line and cannot stop - stand in front of a wall or a tree, step aside at the last moment, and it lies on its back with its legs in the air.
const LEN = 11, WIDE = 2, RUN = 1.05, EARTH = ['#6b4a3a', '#c9a57a', '#b4e63a'], DUST = '#d9c79a';
export default {
  id: 'mossback', name: 'Mossback', hp: 195, speed: 1.9, r: 1, h: 1.6, mass: 7, cost: 7, xp: 9, size: 'l',
  colors: ['#2f62f0', '#b4e63a', '#ff7d5e'],
  sfx: { hurt: 'hit_wood', die: 'shatter_l' },
  sounds: {
    mb_scrape: [.36, S => { S.noise({ dur: .2, f: 700, to: 1500, q: .7, vol: .8, a: .03 }); S.noise({ dur: .18, type: 'lp', f: 260, vol: .6, a: .02 }); }],
    mb_snap: [.5, S => { S.knock(0, 520, 1); S.knock(.012, 300, .9); S.click(0, .9, 3600); S.thump({ f: 190, to: 60, dur: .1 }); }],
    mb_topple: [.6, S => { S.thump({ f: 130, to: 36, dur: .32, vol: 1.2 }); S.knock(0, 190, 1); S.knock(.12, 150, .8); S.noise({ dur: .3, type: 'lp', f: 600, vol: .7 }); for (let k = 0; k < 5; k++) S.noise({ t: .1 + k * .05, dur: .04, f: S.rand(1800, 4200), vol: .3 }); }, { heavy: true }],
  },
  attacks: {
    charge: { clip: 'charge', dur: 1, range: 12, min: 3.6, cd: 4.5, aim: .15, armor: true, at: [
      [.04, a => { a.warn({ line: LEN + 1, w: WIDE }, .96); a.sfx('e_warn', { pitch: .7 }); }],
      ...[.2, .5].map(t => [t, a => { a.sfx('mb_scrape', { vol: .8 }); a.fx.puff({ at: a.pt(-.2, t < .3 ? .9 : -.9, .1), n: 5, color: DUST, size: .26, life: .5, up: 1.1, spread: .6 }); }])],
      end(a) { a.f.d.next = a.run_.cutShort ? null : 'run'; } },
    run: { clip: 'run', loop: true, fade: .06, dur: RUN, armor: true, at: [[0, a => { a.once = new Set(); a.dash(LEN, RUN); a.sfx('e_charge', { pitch: .8 }); a.dust = 0; }]],
      tick(a, t, dt) {
        a.hurt({ circle: 1.05, ahead: .5 }, 17, { kb: 9, up: 5, once: a.once }); if ((a.dust -= dt) <= 0) { a.dust = .09; a.fx.puff({ at: a.pt(-.8, 0, .1), n: 4, color: DUST, size: .32, life: .5, up: 1, spread: 1 }); }
        const f = a.f, p = a.pt(f.r + .45); if (!a.host || a.bump || t < .1 || a.run.world.free(p.x, p.z, .3)) return; a.bump = true; a.after(0, () => { if (!f.dead && f.move?.c === a) { f.d.next = null; a.run.foes.attack(f, 'flip'); } });
      },
      end(a) { a.f.d.next = a.run_.cutShort ? null : 'skid'; } },
    skid: { clip: 'skid', fade: .04, dur: 1.1, armor: true, at: [[0, a => { a.f.weakT = 1; a.f.weakX = 1.3; a.sfx('mb_scrape', { pitch: .8 }); a.fx.puff({ at: a.pt(.8, 0, .1), n: 8, color: DUST, size: .34, life: .6, up: 1, spread: 1.2 }); }]] },
    flip: { clip: 'flip', fade: .03, dur: 3.7, armor: true, at: [
      [0, a => { const p = a.pt(1.3, 0, .8); a.sfx('mb_topple'); a.shake(.55, .35); a.fx.hit({ at: p, size: 2, color: '#fff0c8', kind: 'light' }); a.fx.shards({ at: p, n: 12, colors: ['#b4e63a', '#74b422', '#ff7d5e'], speed: 5, up: 5, size: .16, life: .9 }); a.f.weakT = 3.2; a.f.weakX = 2; }],
      [.42, a => { a.sfx('e_slam', { vol: .6, pitch: 1.2 }); a.fx.ring({ at: a.f.pos, r: 2.4, color: DUST, life: .5, kind: 'dust' }); a.fx.shards({ at: a.f.pos, n: 8, colors: EARTH, speed: 4, up: 4, size: .15, life: .7 }); }],
      ...[.9, 1.5, 2.1, 2.7].map(t => [t, a => a.sfx('mb_scrape', { vol: .35, pitch: 1.5 })]), [3.42, a => { a.sfx('land', { pitch: .8 }); a.fx.puff({ at: a.f.pos, n: 7, color: DUST, size: .3, life: .5, up: 1, spread: 1.4 }); }]] },
    snap: { clip: 'snap', dur: 1.6, range: 2.7, cd: 2.2, aim: .5, armor: true, at: [
      [.04, a => { a.warn({ arc: 120, r: 3.3 }, .70); a.sfx('e_warn', { pitch: .85, vol: .8 }); }],
      [.66, a => { a.dash(.7, .1); a.sfx('swing_m', { pitch: .8 }); }],
      [.74, a => { a.hurt({ arc: 120, r: 3.3, ahead: -.4 }, 15, { kb: 8, up: 3 }); a.sfx('mb_snap'); a.shake(.2, .15); a.fx.hit({ at: a.pt(2, 0, .5), size: 1.4, color: '#ffe2a0', kind: 'light' }); a.f.weakT = .7; a.f.weakX = 1.3; }]] },
  },
  think(f, dt, H) {
    const d = f.d, dist = H.dist(f); if (d.next) { H.attack(f, d.next); d.next = null; return; }
    d.wait = (d.wait ?? 1) - dt;
    if (d.wait <= 0 && dist < 2.9 && H.tryAttack(f, 'snap')) { d.wait = .7 + H.rand(); return; }
    if (d.wait <= 0 && dist > 3.6 && dist < 11 && H.tryAttack(f, 'charge')) { d.wait = 1.4 + H.rand() * 1.5; return; }
    H.chase(f, { stop: 1.9, speed: dist > 11 ? 1.5 : 1, turn: 5 });
  },
};
