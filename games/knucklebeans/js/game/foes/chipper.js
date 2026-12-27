// Chipper: hops around you in groups, leaps in for a bite - and gets its nose stuck in the ground.
const DUST = '#d9c79a';
export default {
  id: 'chipper', name: 'Chipper', hp: 24, speed: 4.6, r: .42, h: 1, mass: 1, cost: 1, xp: 1, size: 's',
  colors: ['#ff6540', '#ffe0a6', '#38264f'],
  sfx: { hurt: 'hit_wood', die: 'shatter_s' },
  attacks: {
    hop: { clip: 'attack', dur: 1.3, range: 2.7, cd: 1.5, turn: .15, at: [
      [.02, a => a.warn({ circle: .85, ahead: 2.2 }, .5)],
      [.36, a => { a.jump(1.65, .5, .16); a.sfx('e_nip'); }],
      [.52, a => { a.hurt({ circle: .85, ahead: .55 }, 7, { kb: 3 }); a.fx.puff({ at: a.pt(.6, 0, .1), n: 5, color: DUST, size: .16, life: .45, up: 1.4, spread: .5 }); }],
      [.98, a => { a.fx.shards({ at: a.pt(.55, 0, .1), n: 4, color: '#8a6b4c', speed: 2.5, up: 3, size: .07, life: .5 }); a.sfx('boing', { vol: .35, pitch: 1.5 }); }]] },
  },
  // it waits for its turn a few steps away; alone it is shy and takes longer to dare
  think(f, dt, H) {
    const d = f.d; if (d.side === undefined) { d.side = H.rand() < .5 ? -1 : 1; d.wait = .3 + H.rand() * 1.4; }
    d.wait -= dt * (H.near(f, 7).length > 2 ? 1 : .55);
    if (d.wait <= 0 && H.tryAttack(f, 'hop')) { d.wait = .7 + H.rand() * 1.6; d.side = H.rand() < .5 ? -1 : 1; return; }
    if (d.wait <= 0) H.chase(f, { stop: 1.9, strafe: d.side * .2 }); else H.chase(f, { stop: 3.4, strafe: d.side * .9 });
  },
};
