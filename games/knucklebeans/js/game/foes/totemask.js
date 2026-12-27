// Totemask: a block of a broken totemite. Every hop it shows another face; when the red one stays in front it jumps and lands flat on it.
const DUST = '#f3cf95';
export default {
  id: 'totemask', name: 'Totemask', hp: 18, speed: 3.6, r: .45, h: .95, mass: 1, cost: 1, xp: 1, size: 's',
  colors: ['#ffc52e', '#e3264c', '#2f6be6', '#3d1d42'],
  sfx: { hurt: 'hit_wood', die: 'shatter_s' },
  attacks: {
    flop: { clip: 'attack', dur: 1.3, range: 2.2, cd: 1.3, aim: .3, at: [
      [.03, a => { a.warn({ circle: .8, ahead: 1.9 }, .5); a.sfx('hit_wood', { vol: .5, pitch: 1.3 }); }],
      [.38, a => { a.jump(1.4, .35, .16); a.sfx('e_nip', { pitch: .8 }); }],
      [.54, a => { a.hurt({ circle: .8, ahead: .5 }, 7, { kb: 3, up: 2 }); a.sfx('land', { pitch: 1.2 }); a.fx.puff({ at: a.pt(.4, 0, .1), n: 5, color: DUST, size: .2, life: .45, up: 1, spread: .6 }); }],
      [1.0, a => a.sfx('boing', { vol: .3, pitch: 1.4 })]] },
  },
  think(f, dt, H) {
    const d = f.d; d.t = (d.t ?? H.rand() * 6) + dt; d.wait = (d.wait ?? .2 + H.rand() * 1.2) - dt;
    if (d.wait <= 0 && H.tryAttack(f, 'flop')) { d.wait = .6 + H.rand() * 1.4; return; }
    H.chase(f, { stop: d.wait <= 0 ? 1.3 : 2.6, strafe: Math.sin(d.t * 2.4) });
  },
};
