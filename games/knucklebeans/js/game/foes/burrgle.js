// Burrgle: sneaks along behind its friends, folds up, revs and rolls through you. Afterwards the world goes on turning for a second: hit it then.
export default {
  id: 'burrgle', name: 'Burrgle', hp: 30, speed: 2.2, r: .5, h: 1.1, mass: 1.2, cost: 2, xp: 2, size: 's',
  colors: ['#6a34a0', '#9250dc', '#f8e6c8'],
  sfx: { hurt: 'hit_wood', die: 'shatter_s' },
  attacks: {
    curl: { clip: 'curl', dur: .7, range: 9, cd: 3.2, aim: .12, at: [
      [0, a => a.sfx('e_roll', { pitch: 1.3, vol: .5 })],
      [.06, a => a.warn({ line: 9, w: 1.2 }, .68)],
      [.42, a => a.fx.puff({ at: a.pt(-.4, 0, .1), n: 6, color: '#cbb58a', size: .18, life: .5, up: 1, spread: .5 })],
      [.56, a => a.fx.puff({ at: a.pt(-.5, 0, .1), n: 6, color: '#cbb58a', size: .2, life: .5, up: 1.2, spread: .6 })]],
      end(a) { a.f.d.next = a.run_.cutShort ? null : 'roll'; } },
    roll: { clip: 'roll', loop: true, fade: 0, dur: 1.08, armor: true, at: [
      [0, a => { a.once = new Set(); a.dash(8.6, 1.05); a.sfx('e_roll'); }],
      ...Array.from({ length: 13 }, (_, i) => [.04 + i * .08, a => { a.hurt({ circle: .75 }, 9, { kb: 6, up: 2, once: a.once }); if (i % 2) a.fx.puff({ at: a.pt(-.5, 0, .1), n: 3, color: '#cbb58a', size: .17, life: .4, up: .8, spread: .3 }); }])],
      end(a) { a.f.d.next = a.run_.cutShort ? null : 'uncurl'; } },
    uncurl: { clip: 'uncurl', fade: 0, dur: 1.1, armor: true, at: [[0, a => { a.f.weakT = 1.05; a.f.weakX = 1.5; }], [.2, a => a.sfx('boing', { vol: .5 })]] },
  },
  think(f, dt, H) {
    const d = f.d, dist = H.dist(f);
    if (d.next) { H.attack(f, d.next); d.next = null; return; }
    d.wait = (d.wait ?? 1 + H.rand() * 2) - dt;
    if (d.wait <= 0 && dist > 2.6 && H.tryAttack(f, 'curl')) { d.wait = 2.4 + H.rand() * 2; return; }
    // it likes to walk behind somebody bigger
    const b = H.target(f), pal = b && H.near(f, 9).find(o => o.type !== 'burrgle' && o.type !== 'beakon');
    if (pal && dist > 4) {
      const x = pal.pos.x - b.pos.x, z = pal.pos.z - b.pos.z, l = Math.hypot(x, z) || 1, gx = pal.pos.x + x / l * 1.6 - f.pos.x, gz = pal.pos.z + z / l * 1.6 - f.pos.z, g = Math.hypot(gx, gz);
      if (g > .5) { H.move(f, gx, gz, g > 4 ? 1.7 : 1.1); H.face(f, b, 5); return; }
    }
    if (dist < 3.4) H.flee(f, 1.2); else H.chase(f, { stop: 5.5, strafe: d.side ??= H.rand() < .5 ? -.7 : .7 });
  },
};
