// Fusewick: a candle in a lantern, always in a panic. When it sees you it comes running with open arms - and while it hugs, its candle burns down: 1.8 seconds, then it bursts.
// The burst hurts everybody, its own friends too. Who beats it while the fuse is lit gets the burst for nothing: then it only hurts the Carvings round it. Other Fusewicks nearby catch fire: boom, boom, boom.
const COLORS = ['#e8662c', '#fff2d6', '#3d1f45', '#ffc02e'], FIRE = '#ff9336', R = 2.3, size = f => R * (f.champ ? 1.4 : 1);
/** every machine shows it, the host hurts the Carvings */
function burst(a, soft) {
  const f = a.f, r = size(f), at = a.pt(0, 0, .8), F = a.run.foes; f.d.lit = false;
  a.fx.boom({ at, r: r * .8, color: '#ffd45a', color2: '#ff5a2a', life: .5 }); a.fx.ring({ at: f.pos, r: r * 1.15, color: FIRE, life: .45, kind: 'glow' }); a.fx.light({ at, color: FIRE, power: 5, r: 9, life: .35 }); a.fx.decal({ at: f.pos, r: r * .7, kind: 'scorch', life: 5 });
  a.fx.shards({ at, n: 12, colors: COLORS, speed: 7, up: 6, size: .13, life: .9 }); a.fx.puff({ at, n: 7, color: '#4a3a5e', size: .34, life: .8, up: 1.8, spread: r * .4 }); a.sfx('e_boom', { vol: soft ? .7 : .9, pitch: soft ? 1.2 : 1 }); a.shake(.35, .25);
  if (!a.host) return; const hurt = 42 * a.run.hpK, l = []; F.each(f.pos.x, f.pos.z, r + 1, g => { if (g !== f && Math.hypot(g.pos.x - f.pos.x, g.pos.z - f.pos.z) < r + g.r) l.push(g); });
  for (const g of l) {
    if (g.type === f.type && !g.d.lit) { F.attack(g, 'chain'); continue; }
    const x = g.pos.x - f.pos.x, z = g.pos.z - f.pos.z, d = Math.hypot(x, z) || 1; F.apply(g, { dmg: g.boss ? hurt : Math.min(g.max * .7, hurt), by: f.lastBy, kx: x / d * 9, kz: z / d * 9, up: 6, stun: .5, burn: .4, num: true });
  }
}
const lit = a => { a.f.d.lit = true; a.fl = a.fx.flame({ follow: () => a.pt(0, 0, 1.25), r: .22, h: .5, color: FIRE, life: 3 }); a.sfx('e_fuse', { vol: .6 }); };
const spark = (a, n) => a.fx.shards({ at: a.pt(0, 0, 1.4), n, colors: ['#ffe76a', FIRE], speed: 2.5, up: 3, size: .06, life: .45, glow: true });
const boom = (a, dmg) => { a.done_ = true; a.hurt({ circle: size(a.f) }, dmg, { kb: 9, up: 5 }); if (a.f.champ) burst(a); else if (a.host) a.run.foes.kill(a.f, {}); };
// beaten with a burning fuse (or burst by itself): this runs on every machine
const end = a => { a.fl?.stop(); if (a.f.dead && a.f.d.lit) burst(a, !a.done_); a.f.d.lit = false; };
export default {
  id: 'fusewick', name: 'Fusewick', hp: 21, max: 9, speed: 4.3, r: .45, h: 1.55, mass: .9, cost: 2, xp: 2, size: 's',
  colors: COLORS,
  sfx: { hurt: 'hit_metal', die: 'shatter_s' },
  attacks: {
    fuse: { clip: 'fuse', dur: 2.9, range: 5.5, cd: 1, aim: 3.2, armor: true, at: [
      [0, a => { lit(a); a.w = a.warn({ circle: size(a.f) }, 1.8); a.sfx('e_warn', { vol: .45, pitch: 1.5 }); }],
      [.10, a => a.sfx('jump', { vol: .4, pitch: 1.4 })],
      ...[.5, .8, 1.1, 1.4, 1.52, 1.62, 1.7].map((t, i) => [t, a => { spark(a, 2 + i); a.sfx('tick', { vol: .35 + i * .06, pitch: 1.1 + i * .12 }); }]),
      [1.80, a => boom(a, 13)],
      [1.88, a => { a.f.weakT = .9; a.f.weakX = 1.5; }], [2.5, a => a.sfx('fire_on', { vol: .4 })]],
      tick(a, t) {                                                 // runs after its friend until it closes its arms; the red circle comes along
        const f = a.f, b = f.target; if (t < 1.8) a.w?.move?.(f.pos, f.yaw); if (!a.host || !b || t < .36 || t > 1.4) return;
        const x = b.pos.x - f.pos.x, z = b.pos.z - f.pos.z, d = Math.hypot(x, z); f.yaw = Math.atan2(x, z); const m = Math.min(5.6 / 30, Math.max(0, d - .75)); if (m > .01) a.dash(m, 1 / 30, f.yaw);
      }, end },
    chain: { clip: 'chain', dur: .62, armor: true, at: [
      [0, a => { lit(a); a.warn({ circle: size(a.f) }, .55); a.sfx('e_warn', { vol: .3, pitch: 2 }); }], [.2, a => spark(a, 5)], [.4, a => spark(a, 7)], [.55, a => boom(a, 13)]], end },
  },
  // cannot stand still: runs round you in a ring until it dares to
  think(f, dt, H) {
    const d = f.d, dist = H.dist(f); d.side ??= H.rand() < .5 ? -1 : 1; d.wait = (d.wait ?? .3 + H.rand() * 1.2) - dt; if ((d.turn = (d.turn ?? 1) - dt) <= 0) { d.turn = .5 + H.rand() * 1.6; d.side = -d.side; }
    if (d.wait <= 0 && dist < 5.5 && H.tryAttack(f, 'fuse')) return;
    H.chase(f, { stop: d.wait <= 0 ? 2.5 : 4.5, keep: d.wait > 0 ? 3 : 0, strafe: d.side * 1.1, turn: 11 });
  },
};
