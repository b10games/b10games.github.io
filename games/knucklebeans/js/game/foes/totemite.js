// Totemite: a stack of three-sided blocks with a lever. Before it attacks it plays its own slot machine: three reds = it throws itself flat on its faces, three suns = it whirls straight ahead, three blues = it cries. When it breaks, every block hops on by itself.
const DUST = '#f3cf95', WOOD = ['#ffc52e', '#e3264c', '#2f6be6', '#3d1d42'], WET = '#6fd8ff';
const slot = [[.02, a => a.sfx('e_shield', { vol: .4, pitch: .7 })], ...[.30, .44, .58].map((t, i) => [t, a => a.sfx('hit_wood', { vol: .55, pitch: .9 + i * .22 })])];
export default {
  id: 'totemite', name: 'Totemite', hp: 130, speed: 2.2, r: .6, h: 2, mass: 3.4, cost: 4, xp: 5, size: 'm',
  colors: WOOD,
  sfx: { hurt: 'hit_wood', die: 'shatter_m' },
  attacks: {
    slam: { clip: 'slam', dur: 2.4, range: 2.3, cd: 2.6, aim: .3, armor: true, at: [...slot,
      [.24, a => { a.warn({ line: 2.75, w: 1.35 }, .78); a.sfx('e_warn'); }],
      [.90, a => a.sfx('swing_l', { vol: .6 })],
      [1.02, a => {
        const p = a.pt(1.4); a.hurt({ line: 2.75, w: 1.35 }, 19, { kb: 6, up: 4 }); a.sfx('e_slam'); a.shake(.35, .25); a.f.weakT = .85; a.f.weakX = 1.5;
        a.fx.ring({ at: p, r: 2.2, color: DUST, life: .45, kind: 'dust' }); a.fx.crack({ at: a.pt(.4), yaw: a.f.yaw, len: 2.4, color: '#7a2e3b', life: 2.5 }); a.fx.puff({ at: a.pt(1.4, 0, .1), n: 9, color: DUST, size: .28, life: .55, up: 1.2, spread: 1.3 }); }],
      [1.94, a => a.sfx('boing', { vol: .45, pitch: .8 })]] },
    whirl: { clip: 'whirl', dur: 3.2, range: 6.6, min: 1.8, cd: 6, aim: .12, armor: true, at: [...slot,
      [.06, a => { a.once = new Set(); a.warn({ line: 7.2, w: 1.9 }, .78); a.sfx('e_warn', { pitch: 1.25 }); }],
      [.84, a => { a.dash(6.6, 1.24); a.sfx('e_roll', { pitch: 1.2 }); }],
      ...Array.from({ length: 13 }, (_, i) => [.86 + i * .1, a => { a.hurt({ circle: .95 }, 15, { kb: 8, up: 2, once: a.once }); a.fx.puff({ at: a.pt(-.3, i % 2 ? .3 : -.3, .1), n: 2, color: DUST, size: .2, life: .45, up: .8, spread: .4 }); if (i % 3 === 0) a.fx.slash({ at: a.pt(0, 0, 1.1), yaw: i, r: 1.2, w: .35, from: 0, to: 250, color: '#ffd76a', life: .22, kind: 'cut' }); }]),
      [2.14, a => { a.f.weakT = 1; a.f.weakX = 1.5; a.sfx('boing', { vol: .4, pitch: .7 }); }]] },
    tears: { clip: 'tears', dur: 2.3, range: 9, min: 2.6, cd: 5, aim: .3, armor: true, at: [...slot,
      ...[.72, .92].map(t => [t, a => a.sfx('e_cast', { vol: .35, pitch: 1.5 })]),
      ...[.98, 1.14, 1.30].map(t => [t, a => {
        a.sfx('e_shoot', { vol: .5, pitch: .8 });
        for (let i = 0; i < 3; i++) {
          const q = (i - 1) * .4 + (a.rand() - .5) * .36, m = 2.2 + ((i + a.rand()) / 3 + a.rand()) % 1 * 5.4, at = a.pt(m * Math.cos(q), m * Math.sin(q)); at.y = a.ground(at.x, at.z);
          a.warn({ circle: .85 }, .86, { at });
          a.shoot({ from: a.pt(.2, (i - 1) * .3, 2.1), to: at, arc: 1, speed: Math.hypot(at.x - a.f.pos.x, at.z - a.f.pos.z) / .85, size: .26, color: WET, onEnd: () => { a.hurt({ circle: .85, at }, 9, { slow: .8 }); a.fx.ring({ at, r: 1.1, color: WET, life: .35, kind: 'wave' }); a.fx.puff({ at, n: 5, color: '#c9f3ff', size: .16, life: .4, up: 2, spread: .4 }); a.sfx('splash', { at, vol: .35 }); a.zone({ at, r: .85, life: 2.5, slow: .55, color: WET }); } });
        }
      }]),
      [1.76, a => a.sfx('e_cast', { vol: .3, pitch: 1.7 })]] },
  },
  onDeath(f, H) { if (!f.small) for (let i = 0; i < 3; i++) { const q = f.yaw + i * 2.094; H.spawn('totemask', f.pos.x + Math.sin(q) * .95, f.pos.z + Math.cos(q) * .95); } },
  think(f, dt, H) {
    const d = f.d, dist = H.dist(f); d.wait = (d.wait ?? .4 + H.rand()) - dt;
    if (d.wait <= 0) {
      if (!d.pick || (d.look -= dt) <= 0) { d.look = 1.2; d.pick = dist < 3.2 ? H.rand() < .72 ? 'slam' : 'whirl' : d.pick === 'tears' || H.rand() < .5 ? 'whirl' : 'tears'; }
      if (H.tryAttack(f, d.pick)) { d.pick = d.pick === 'tears' ? 'slam' : null; d.wait = .8 + H.rand() * 1.2; return; }
    }
    H.chase(f, { stop: 1.5 });
  },
};
