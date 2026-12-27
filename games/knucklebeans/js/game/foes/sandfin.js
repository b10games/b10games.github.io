// Sandfin: circles round you under the sand, the painted eye on its fin always open. Then it goes under, bursts out and snaps - and lies there flopping like any fish on land: hit it then.
const SAND = '#f3bd7a', EARTH = ['#f0a254', '#dd7a3d', '#f8dca6'], BITE = { circle: .8, ahead: .35 };
const splash = (a, ahead, n) => { const at = a.pt(ahead, 0, .1); a.fx.puff({ at, n, color: SAND, size: .28, life: .55, up: 2, spread: .7 }); a.fx.shards({ at, n, colors: EARTH, speed: 3.5, up: 5.5, size: .11, life: .7 }); };
export default {
  id: 'sandfin', name: 'Sandfin', hp: 28, speed: 5, r: .55, h: 1.1, mass: 1.2, cost: 2, xp: 2, size: 's', ghost: true,
  colors: ['#7a2468', '#ff5c93', '#ffe8c6'],
  sfx: { hurt: 'hit_soft', die: 'shatter_s' },
  attacks: {
    leap: { clip: 'leap', dur: 2.9, range: 4, min: 1.6, cd: 1.4, aim: .16, armor: true, at: [
      [.05, a => { a.once = new Set(); a.warn({ line: 4.5, w: 1.35 }, .5); a.sfx('e_warn', { vol: .5, pitch: .8 }); }],
      [.36, a => a.fx.puff({ at: a.pt(0, 0, .1), n: 4, color: SAND, size: .16, life: .4, up: .8, spread: .5 })],
      [.50, a => { a.jump(3.5, 1.15, .46); a.sfx('splash', { pitch: .75 }); a.sfx('e_charge', { vol: .5, pitch: 1.3 }); splash(a, .2, 9); a.fx.ring({ at: a.pt(.2), r: 1.6, color: SAND, life: .4, kind: 'dust' }); }],
      ...[.56, .66, .76, .86, .94].map(t => [t, a => a.hurt(BITE, 9, { kb: 5, up: 2, once: a.once })]),
      [.90, a => a.sfx('e_nip')],
      [.97, a => { a.f.st = 'idle'; a.f.weakT = 1.2; a.f.weakX = 1.5; a.sfx('land'); a.fx.puff({ at: a.pt(.2, 0, .1), n: 7, color: SAND, size: .22, life: .5, up: 1, spread: .8 }); }],
      ...[1.27, 1.46, 1.65, 1.84, 2.03].map((t, i) => [t, a => { a.sfx('hit_soft', { vol: .35, pitch: 1.25 + i % 2 * .2 }); a.fx.puff({ at: a.pt(0, 0, .1), n: 3, color: SAND, size: .16, life: .4, up: .7, spread: .8 }); }]),
      [2.1, a => a.clip('dive', { loop: false, fade: 0 })],
      [2.36, a => { a.sfx('splash', { vol: .6 }); splash(a, .5, 6); }]] },
  },
  // it always swims where its nose points, so every way is a curve
  think(f, dt, H) {
    const d = f.d, b = H.target(f); if (!b) { H.wander(f); return; }
    const x = b.pos.x - f.pos.x, z = b.pos.z - f.pos.z, r = Math.hypot(x, z) || 1;
    if (d.side === undefined) { d.side = H.rand() < .5 ? -1 : 1; d.round = 3.4 + H.rand() * 1.4; d.wait = .8 + H.rand() * 1.8; }
    d.wait -= dt; if (r > 9) { H.chase(f, { stop: 5 }); return; }
    let gx = x, gz = z, turn = 6;
    if (d.wait > 0 || r < 1.6) { const k = Math.max(-1, Math.min(1, (r - d.round) * .7)); gx = z * d.side + x * k; gz = -x * d.side + z * k; turn = 5; }
    else if (H.tryAttack(f, 'leap')) { d.wait = 1.4 + H.rand() * 2.2; d.side = H.rand() < .5 ? -1 : 1; return; }
    H.face(f, { x: f.pos.x + gx, z: f.pos.z + gz }, turn); H.move(f, Math.sin(f.yaw), Math.cos(f.yaw), d.wait > 0 ? .8 : 1);
  },
};
