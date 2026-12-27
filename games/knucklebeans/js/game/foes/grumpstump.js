// Grumpstump: slow, loud, one huge arm. Its slam gets the fist stuck in the ground: that is the moment to hit it (and it takes more damage then).
const DUST = '#d8c49c', WOOD = ['#8c545c', '#ffdca2', '#bd7a68'];
export default {
  id: 'grumpstump', name: 'Grumpstump', hp: 170, speed: 1.5, r: .95, h: 2.1, mass: 6, cost: 6, xp: 8, size: 'l', big: true,
  colors: WOOD,
  sfx: { hurt: 'hit_wood', die: 'shatter_l' },
  attacks: {
    slam: { clip: 'slam', dur: 2.3, range: 3.4, cd: 3.2, turn: .12, armor: true, at: [
      [.10, a => { a.warn({ circle: 2, ahead: 1.55 }, .9); a.sfx('e_warn'); }],
      [.62, a => a.sfx('swing_l', { pitch: .8, vol: .6 })],
      [1.0, a => {
        const p = a.pt(1.55); a.hurt({ circle: 2, ahead: 1.55 }, 22, { kb: 8, up: 4 }); a.sfx('e_slam'); a.shake(.5, .3);
        a.fx.ring({ at: p, r: 3.2, color: DUST, life: .5, kind: 'dust' }); a.fx.crack({ at: p, r: 2, color: '#5b3550', life: 3 }); a.fx.shards({ at: p, n: 12, colors: WOOD, speed: 6, up: 6, size: .18, life: .9 });
        a.f.weakAll = 1.5; }],
      [1.46, a => a.sfx('hit_wood', { pitch: .7, vol: .6 })], [1.64, a => a.sfx('hit_wood', { pitch: .8, vol: .7 })],
      [1.76, a => { a.f.weakAll = 1; a.fx.shards({ at: a.pt(1.4), n: 8, colors: ['#7a5a48', DUST], speed: 4, up: 6, size: .14, life: .8 }); a.sfx('boing', { pitch: .6, vol: .5 }); }]],
      end(a) { a.f.weakAll = 1; } },
    sweep: { clip: 'sweep', dur: 1.9, range: 3.1, cd: 4.5, turn: .08, armor: true, at: [
      [.06, a => { a.warn({ arc: 190, r: 3.2 }, .76); a.sfx('e_warn', { pitch: 1.2 }); }],
      [.78, a => { a.sfx('swing_l'); a.fx.slash({ at: a.pt(0, 0, .8), yaw: a.f.yaw, r: 3.2, w: 1, from: -95, to: 95, color: '#ffdca2', life: .22, kind: 'blunt' }); }],
      [.84, a => { a.hurt({ arc: 190, r: 3.2 }, 17, { kb: 11, up: 3 }); a.fx.puff({ at: a.pt(1.6, 0, .2), n: 8, color: DUST, size: .3, life: .5, up: 1, spread: 1.6 }); }]] },
    roots: { clip: 'roots', dur: 2, range: 10, cd: 7, turn: .1, armor: true, at: [
      [.10, a => { a.warn({ line: 10, w: 1.5 }, .85); a.sfx('e_warn', { pitch: .8 }); }],
      [.90, a => { a.shake(.25, .2); a.sfx('quake_s'); a.fx.spikes({ at: a.pt(1.4), yaw: a.f.yaw, len: 8.6, n: 9, h: 1.3, color: '#8c545c', life: 1, kind: 'wood' }); }],
      ...[0, 1, 2].map(i => [.93 + i * .1, a => a.hurt({ line: 3.4, w: 1.5, ahead: 1 + i * 3 }, 15, { kb: 4, up: 6, once: a.once ??= new Set() })])] },
  },
  think(f, dt, H) {
    const d = f.d, dist = H.dist(f); d.last ??= '';
    if (dist < 3.3) {                                         // never the same blow three times in a row
      const first = d.last === 'slam' && H.rand() < .7 || H.angle(f) > 1.1 ? ['sweep', 'slam'] : ['slam', 'sweep'];
      for (const n of first) if (H.tryAttack(f, n)) { d.last = n; return; }
    } else if (dist > 5 && dist < 10 && H.rand() < dt * .8 && H.tryAttack(f, 'roots')) { d.last = 'roots'; return; }
    H.chase(f, { stop: 2 });
  },
};
