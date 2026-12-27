// Beakon: keeps its distance and looks down on everybody. Spits light, now and then sweeps a beam like a lighthouse, and flaps away in panic when somebody gets close.
const LIGHT = '#ff9a3c', CORE = '#ffe76a';
export default {
  id: 'beakon', name: 'Beakon', hp: 26, speed: 2.4, r: .42, h: 2.1, mass: .9, cost: 2, xp: 2, size: 's',
  colors: ['#2f4fb5', '#ff7f66', '#fdf0d5', '#ffb42a'],
  sfx: { hurt: 'hit_soft', die: 'shatter_s' },
  attacks: {
    spit: { clip: 'attack', dur: 1.15, range: 11, cd: 2.8, turn: .5, at: [
      [.10, a => { a.sfx('e_cast', { vol: .5 }); for (const s of [-1, 0, 1]) a.warn({ line: 9, w: .5 }, .46, { yaw: a.f.yaw + s * .24 }); }],
      [.56, a => { a.sfx('e_shoot'); a.fx.hit({ at: a.pt(.95, 0, 1.2), size: .5, color: CORE, kind: 'light' }); for (const s of [-1, 0, 1]) a.shoot({ from: a.pt(.95, s * .12, 1.2), to: a.pt(9, s * 2.2, .7), speed: 9.5, r: .3, dmg: 7, life: 1.1, color: LIGHT, size: .3 }); }]] },
    beam: { clip: 'beam', dur: 2.1, range: 9, cd: 11, turn: .1, at: [
      [.05, a => { a.once = new Set(); a.warn({ arc: 74, r: 8.5 }, .75); a.sfx('e_warn'); }],
      [.80, a => { a.sfx('light'); a.ray = a.fx.beam({ from: a.pt(.8, 0, 1.75), to: a.pt(8.5, 0, .1), w: .5, color: CORE, life: .82 }); }]],
      tick(a, t) {                                               // from its right to its left, one hit for each bean
        if (t < .8 || t > 1.6 || !a.ray) return;
        const q = (-32 + 64 * (t - .8) / .8) * Math.PI / 180, s = Math.sin(q), c = Math.cos(q); a.ray.set(a.pt(.8 * c, .8 * s, 1.75), a.pt(8.5 * c, 8.5 * s, .1));
        a.hurt({ line: 8.5, w: .7, yaw: a.f.yaw + q }, 9, { kb: 4, once: a.once });
      },
      end(a) { a.ray?.stop(); } },
    flap: { clip: 'flap', dur: .8, range: 3, cd: 3.4, turn: .2, at: [
      [.16, a => { a.jump(-4.6, .9, .42); a.sfx('wind_s'); a.fx.puff({ at: a.pt(0, 0, .1), n: 6, color: '#e6dcc0', size: .18, life: .45, up: .8, spread: .8 }); }],
      [.26, a => a.fx.shards({ at: a.pt(0, 0, 1.2), n: 4, colors: ['#2f4fb5', '#fdf0d5'], speed: 2, up: 2, size: .1, life: .8, grav: .3 })]] },
  },
  think(f, dt, H) {
    const d = f.d, dist = H.dist(f); d.side ??= H.rand() < .5 ? -1 : 1; d.wait = (d.wait ?? .8 + H.rand() * 1.6) - dt; d.swap = (d.swap ?? 3) - dt;
    if (d.swap <= 0) { d.swap = 2.5 + H.rand() * 3; d.side = -d.side; }
    if (dist < 2.8 && H.tryAttack(f, 'flap')) return;
    if (d.wait <= 0 && dist > 3) {
      if (dist < 7.5 && H.rand() < .35 && H.tryAttack(f, 'beam')) { d.wait = 2.6; return; }
      if (H.tryAttack(f, 'spit')) { d.wait = 1.6 + H.rand() * 1.8; return; }
    }
    H.chase(f, { keep: 7, strafe: d.side * .7 });
  },
};
