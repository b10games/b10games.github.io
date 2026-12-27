// Scuttler: a timid crab behind a plate with a fierce face painted on it. Small hits on the plate only ring: go round it, hit it hard, or hammer on until the plate flies out of its claw.
const SAND = '#f3cf95', PLATE = ['#fbf1dc', '#5b2a6e', '#c2185b'];
const dust = (a, ahead, side = 0, n = 6) => a.fx.puff({ at: a.pt(ahead, side, .1), n, color: SAND, size: .2, life: .5, up: 1, spread: .6 });
export default {
  id: 'scuttler', name: 'Scuttler', hp: 34, speed: 3.2, r: .7, h: 1.15, mass: 1.7, cost: 2, xp: 2, size: 's',
  colors: ['#4257d6', '#3cc3cf', '#ffeccb', '#5b2a6e'],
  sfx: { hurt: 'hit_stone', die: 'shatter_s' },
  attacks: {
    // three rounds of creeping behind the plate. Not an attack: `st` goes back so that it takes no attack turn away from the others
    guard: { clip: 'guard', loop: true, fade: 0, dur: 2.52, turn: .25, armor: true,
      at: [[0, a => { a.guard(140, 2.52); a.f.st = 'idle'; a.hp = a.f.hp; }]],
      tick(a) {
        const f = a.f, b = f.target; if (!a.host || !b) return;
        if (a.hp - f.hp > f.max * .12) { f.d.open = true; a.run_.stop(true); return; }        // something got past the plate
        a.hp = f.hp; const far = Math.hypot(b.pos.x - f.pos.x, b.pos.z - f.pos.z) > 3.4;
        a.dash(.24, .1, f.yaw + f.d.side * (far ? .7 : 1.6));
      },
      end(a) { a.guard(0, 0); } },
    bash: { clip: 'bash', fade: 0, dur: 1.3, range: 3, cd: 1.6, aim: .25, at: [
      [.04, a => { a.warn({ line: 3.2, w: 1.7 }, .44); a.sfx('e_warn', { vol: .4, pitch: 1.3 }); }],
      [.44, a => { a.once = new Set(); a.dash(2.1, .15); a.sfx('e_charge', { vol: .6 }); dust(a, -.4); }],
      [.50, a => a.hurt({ circle: .95, ahead: .5 }, 9, { kb: 8, up: 2, once: a.once })],
      [.59, a => { a.hurt({ circle: .95, ahead: .5 }, 9, { kb: 8, up: 2, once: a.once }); dust(a, .7); }]] },
    snip: { clip: 'snip', fade: 0, dur: 1.2, range: 1.9, cd: 1.4, aim: .4, at: [
      [.02, a => a.warn({ arc: 130, r: 2.2 }, .4)],
      [.38, a => a.warn({ arc: 130, r: 2.2 }, .36)],
      ...[.42, .74].map(t => [t, a => { a.hurt({ arc: 130, r: 2.2 }, 6, { kb: 2.5 }); a.sfx('e_nip'); a.fx.slash({ at: a.pt(0, 0, .6), yaw: a.f.yaw, r: 2.1, w: .5, from: 75, to: -35, color: '#7ff0ea', life: .16, kind: 'cut' }); }])] },
    break: { clip: 'break', fade: 0, dur: 1.9, armor: true, at: [
      [0, a => { a.f.weakT = 1.5; a.f.weakX = 1.5; const at = a.pt(.6, 0, .7); a.sfx('hit_metal'); a.fx.hit({ at, size: 1.3, kind: 'metal' }); a.fx.shards({ at, n: 7, colors: PLATE, speed: 5, up: 4, size: .1, life: .7 }); }],
      [.36, a => { a.sfx('hit_stone', { vol: .5, pitch: 1.2 }); dust(a, 0, -.9); }],
      [1.66, a => a.sfx('e_shield', { vol: .35 })]] },
  },
  onBlock(f, a) { f.d.blocks = (f.d.blocks || 0) + 1; if (f.d.blocks >= 4 && a) { f.d.blocks = 0; a.run.foes.attack(f, 'break'); } },
  // creeps round behind the plate, dares to attack, runs away for a moment
  think(f, dt, H) {
    const d = f.d, dist = H.dist(f); d.side ??= H.rand() < .5 ? -1 : 1;
    if (d.open) { d.open = false; d.blocks = 0; H.attack(f, 'break'); return; }
    if ((d.rest = (d.rest || 0) - dt) > 0) { H.chase(f, { keep: 4, stop: 4, strafe: d.side * .8 }); return; }
    if ((d.dare = (d.dare || 0) - dt) > 0 && dist < 4) {
      if (H.tryAttack(f, d.pick)) { d.dare = 0; d.rest = .5 + H.rand() * .8; } else H.chase(f, { stop: 1.4, turn: 11 });
      return;
    }
    if (dist < 7) { H.attack(f, 'guard'); d.dare = .5; d.pick = H.rand() < .55 ? 'bash' : 'snip'; if (H.rand() < .3) d.side = -d.side; return; }
    H.chase(f, { stop: 3 });
  },
};
