// Pricklefist: dances round you like a boxer. Four blows straight ahead, then it hangs over its knees and pants. A huge right that nearly throws it over. And when somebody stands behind it, all its spines fly off - and it covers itself until they have grown again.
// Beaten too much it hides behind its mitts: three punches on them, and it shoves back. A heavy blow or a visit from behind leaves it dizzy.
const DUST = '#f3cf95', SPINE = '#ffb27a';
const JAB = { line: 1.95, w: .9 }, HOOK = { arc: 150, r: 1.9 }, UPPER = { circle: 1, ahead: 1 };
const step = a => { a.dash(.5, .1); a.fx.puff({ at: a.pt(-.2, 0, .1), n: 3, color: DUST, size: .18, life: .4, up: .7, spread: .4 }); };
const blow = (a, shape, dmg, o, pitch) => { a.hurt(shape, dmg, o); a.sfx('e_punch', { pitch }); };
export default {
  id: 'pricklefist', name: 'Pricklefist', hp: 175, speed: 2.6, r: .8, h: 2.3, mass: 6, cost: 6, xp: 8, size: 'l',
  colors: ['#2b9450', '#4fbb58', '#d3103e', '#ffeccb'],
  sfx: { hurt: 'hit_soft', die: 'shatter_l' },
  attacks: {
    // left, right, hook, uppercut: each half a metre further on. `ahead` = the steps that are still to come before that blow
    combo: { clip: 'combo', dur: 3.5, range: 2.6, cd: 2.4, aim: .25, armor: true, at: [
      [0, a => { a.warn({ ...JAB, ahead: .5 }, .72); a.sfx('e_warn'); }],
      [.34, a => a.warn({ ...JAB, ahead: 1 }, .72)],
      [.78, a => a.warn({ ...HOOK, ahead: 1 }, .72)],
      [1.38, a => a.warn({ circle: 1, ahead: 2 }, .74)],
      ...[.64, .98, 1.42, 2.02].map(t => [t, step]),
      [.72, a => blow(a, JAB, 9, { kb: 3 }, 1.15)],
      [1.06, a => blow(a, JAB, 9, { kb: 3 }, 1.05)],
      [1.46, a => a.fx.slash({ at: a.pt(0, 0, 1.4), yaw: a.f.yaw, r: 1.9, w: .8, from: 80, to: -70, color: '#ffd9a0', life: .2, kind: 'blunt' })],
      [1.50, a => blow(a, HOOK, 13, { kb: 5 }, .95)],
      [2.12, a => { blow(a, UPPER, 20, { kb: 3, up: 9 }, .75); a.shake(.25, .2); a.fx.ring({ at: a.pt(1), r: 1.6, color: DUST, life: .4, kind: 'dust' }); a.fx.shards({ at: a.pt(1, 0, .2), n: 7, colors: [DUST, '#dd7a3d'], speed: 2.5, up: 8, size: .13, life: .8 }); }],
      [2.36, a => { a.f.weakT = .9; a.f.weakX = 1.5; a.sfx('land', { pitch: .7 }); a.fx.puff({ at: a.pt(0, 0, .1), n: 6, color: DUST, size: .24, life: .5, up: .8, spread: .9 }); }]] },
    haymaker: { clip: 'haymaker', dur: 2.8, range: 4.9, min: 2.2, cd: 5, aim: .12, armor: true, at: [
      [.08, a => { a.once = new Set(); a.warn({ line: 4.8, w: 1.5 }, .92); a.sfx('e_warn', { pitch: .8 }); }],
      ...[.34, .52, .66, .78].map((t, i) => [t, a => a.sfx('wind_s', { vol: .4, pitch: .8 + i * .18 })]),
      [.97, a => { a.dash(2.8, .13); a.sfx('e_charge'); a.sfx('swing_l'); a.fx.puff({ at: a.pt(-.3, 0, .1), n: 8, color: DUST, size: .28, life: .5, up: 1, spread: .6 }); }],
      ...[1.0, 1.04, 1.08, 1.11].map(t => [t, a => a.hurt({ line: 2, w: 1.5 }, 24, { kb: 12, up: 4, once: a.once })]),
      [1.10, a => { a.sfx('e_punch', { pitch: .6 }); a.shake(.35, .22); a.fx.ring({ at: a.pt(1.7), r: 2, color: DUST, life: .4, kind: 'dust' }); }],
      [1.26, a => { a.f.weakT = 1; a.f.weakX = 1.5; a.sfx('boing', { vol: .4, pitch: .6 }); }]] },
    needles: { clip: 'needles', dur: 2.6, range: 5, cd: 6, aim: 3.2, armor: true, at: [
      [.03, a => { a.warn({ circle: 2.2 }, .83); for (let i = 0; i < 10; i++) a.warn({ line: 6.4, w: .5 }, .83, { yaw: a.f.yaw + i * .6283 }); a.sfx('e_cast', { pitch: .7 }); }],
      [.86, a => {
        a.sfx('shatter_s', { pitch: 1.2 }); a.sfx('e_shoot'); a.hurt({ circle: 2.2 }, 14, { kb: 8, up: 2 }); a.fx.shards({ at: a.pt(0, 0, 1.4), n: 12, color: '#ffeccb', speed: 7, up: 3, size: .1, life: .5, spread: 1 });
        for (let i = 0; i < 10; i++) { const y = a.f.yaw + i * .6283, from = a.f.pos.clone(); from.x += Math.sin(y) * .6; from.z += Math.cos(y) * .6; from.y += .95; a.shoot({ from, yaw: y, speed: 9.5, r: .28, dmg: 9, life: .62, color: SPINE, size: .24 }); } }],
      [.98, a => { a.f.weakT = 1.15; a.f.weakX = 1.6; a.sfx('land'); }],
      ...[2.18, 2.26, 2.34].map((t, i) => [t, a => a.sfx('boing', { vol: .25, pitch: 1.5 + i * .2 })])] },
    block: { clip: 'block', loop: true, fade: .08, dur: 1.8, turn: .15, armor: true,
      at: [[0, a => { a.guard(130, 1.8); a.hp = a.f.hp; a.f.d.blocks = 0; a.f.st = 'idle'; a.sfx('e_shield', { vol: .5, pitch: .9 }); }]],
      tick(a) { if (a.host && a.hp - a.f.hp > a.f.max * .06) { a.f.d.open = true; a.run_.stop(true); } },
      end(a) { a.guard(0, 0); } },
    counter: { clip: 'counter', fade: .05, dur: 1.7, armor: true, at: [
      [.02, a => { a.warn({ line: 2.6, w: 1.8, ahead: .3 }, .74); a.sfx('e_warn', { pitch: 1.2 }); }],
      [.66, step],
      [.76, a => { blow(a, { line: 2.4, w: 1.8 }, 16, { kb: 13, up: 3 }, .8); a.shake(.2, .15); a.fx.puff({ at: a.pt(1.3, 0, 1), n: 8, color: '#ffeccb', size: .24, life: .35, up: .4, spread: .8 }); }],
      [.96, a => { a.f.weakT = .6; a.f.weakX = 1.5; }]] },
    dizzy: { clip: 'stun', loop: true, fade: .06, dur: 1.2, armor: true, at: [
      [0, a => { a.f.weakT = 1.2; a.f.weakX = 1.5; const at = a.pt(.5, 0, 1.5); a.sfx('hit_heavy', { pitch: 1.1 }); a.fx.hit({ at, size: 1.5, kind: 'blunt' }); a.fx.shards({ at, n: 8, colors: ['#d3103e', '#ffeccb'], speed: 5, up: 4, size: .1, life: .6 }); }]] },
  },
  onBlock(f, a) { if (++f.d.blocks >= 3 && f.atk === 'block') { f.d.blocks = 0; a?.run.foes.attack(f, 'counter'); } },
  think(f, dt, H) {
    const d = f.d, dist = H.dist(f); d.side ??= H.rand() < .5 ? -1 : 1;
    if (d.open) { d.open = false; H.attack(f, 'dizzy'); return; }
    d.sore = Math.max(0, (d.sore || 0) - f.max * .04 * dt) + Math.max(0, (d.hp ?? f.hp) - f.hp); d.hp = f.hp;       // how much it has been beaten lately
    if ((d.cover = (d.cover || 0) - dt) <= 0 && d.sore > f.max * .15 && dist < 3.6) { d.cover = 6.5; d.sore = 0; d.wait = .2; H.attack(f, 'block'); return; }
    d.wait = (d.wait ?? .4 + H.rand() * .8) - dt;
    if ((d.turn = (d.turn ?? 2) - dt) <= 0) { d.turn = 1.2 + H.rand() * 2; d.side = -d.side; }
    if (d.wait <= 0) {
      const go = dist < 2.8 && Math.abs(H.angle(f)) > 1.7 || dist < 3.4 && d.last === 'combo' && H.rand() < .5 ? 'needles' : dist < 3.5 ? 'combo' : 'haymaker';
      if (H.tryAttack(f, go)) { d.last = go; d.wait = .7 + H.rand() * .9; return; }
    }
    H.chase(f, { stop: d.wait <= 0 ? 1.4 : 2.6, keep: d.wait > .3 ? 1.9 : 0, strafe: d.side * .6 });
  },
};
