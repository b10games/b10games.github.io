// Glassknight: a very thin, very vain knight of bottle glass with a lance that is much too long for him. Takes aim behind his mirror, flies off on one leg - and at the end the tip gets stuck in the ground,
// he goes over it, sits down hard and has to tug it out again: that is the moment to hit him. Between two attacks he likes to look at himself.
const GLASS = ['#15a06c', '#63e79a', '#ffc83d', '#ff5548'], ICE = '#d9ecff', LIGHT = '#fff6d0', JAB = { line: 4.1, w: .85 };
const ice = (a, ahead, n, side = 0) => { a.fx.puff({ at: a.pt(ahead, side, .1), n, color: ICE, size: .2, life: .45, up: .9, spread: .5 }); };
const jab = (a, yaw, shape, dmg, o) => {
  a.hurt({ ...shape, yaw: a.f.yaw + yaw }, dmg, o); a.sfx('e_shoot', { vol: .5, pitch: .7 }); a.sfx('swing_m', { pitch: 1.3 });
  const s = Math.sin(yaw), c = Math.cos(yaw), L = shape.line; a.fx.beam({ from: a.pt(1.2 * c, 1.2 * s - .2, 1.35), to: a.pt(L * c, L * s, 1.3), w: .16, color: LIGHT, life: .12 }); a.fx.hit({ at: a.pt(L * c * .92, L * s * .92, 1.3), size: .8, kind: 'glass' });
};
export default {
  id: 'glassknight', name: 'Glassknight', hp: 165, max: 2, speed: 2.5, r: .55, h: 2.75, mass: 5, cost: 6, xp: 8, size: 'l',
  colors: GLASS,
  sfx: { hurt: 'hit_glass', die: 'shatter_l' },
  attacks: {
    charge: { clip: 'charge', dur: 4.4, range: 11, min: 3.4, cd: 9, aim: .1, armor: true, at: [
      [0, a => { a.once = new Set(); a.warn({ line: 10.6, w: 1.1 }, 1.29); a.sfx('e_warn', { pitch: .9 }); a.guard(110, 1.28); }],
      [.30, a => a.sfx('e_shield', { vol: .35, pitch: 1.5 })], [.55, a => { a.sfx('glint', { vol: .5, pitch: .8 }); a.fx.hit({ at: a.pt(2.2, -.4, 1.45), size: .55, color: LIGHT, kind: 'light' }); }],
      ...[.86, 1.12].map(t => [t, a => { a.sfx('step', { vol: .8, pitch: .6 }); a.fx.shards({ at: a.pt(-.8, -.15, .1), n: 5, colors: [ICE, '#a9b8f0'], speed: 3, up: 2.5, size: .09, life: .5, dir: a.f.yaw + Math.PI, spread: .5 }); ice(a, -.8, 2, -.15); }]),
      [1.24, a => a.fx.hit({ at: a.pt(2.2, -.4, 1.45), size: .9, color: LIGHT, kind: 'light' })],
      [1.30, a => { a.dash(8.2, .48); a.sfx('e_charge'); a.sfx('swing_l', { pitch: 1.2 }); a.tr = a.fx.trail({ base: () => a.pt(1.9, -.38, 1.36), tip: () => a.pt(1.9, -.38, 1.58), color: '#63e79a', core: LIGHT, life: .22, width: 1 }); a.tr2 = a.fx.trail({ base: () => a.pt(0, .1, .03), tip: () => a.pt(0, .22, .06), color: ICE, core: '#ffffff', life: .9, width: 1 }); }],
      ...Array.from({ length: 13 }, (_, i) => [1.31 + i * .04, a => { a.hurt({ line: 2.5, w: .9 }, 15, { kb: 11, up: 5, once: a.once }); if (i % 2) ice(a, -.3, 2, .15); }]),
      [1.80, a => { a.tr?.stop(); a.tr2?.stop(); a.sfx('hit_glass', { pitch: .7 }); a.sfx('clang', { vol: .7, pitch: .8 }); a.shake(.3, .2); const at = a.pt(2.4, -.4, .1); a.fx.hit({ at, size: 1.3, kind: 'steel' }); a.fx.shards({ at, n: 9, colors: [ICE, '#8f9be6'], speed: 3.5, up: 5, size: .12, life: .7 }); a.fx.crack({ at, r: 1.1, color: '#4a4f8f', life: 4 }); }],
      [1.84, a => a.sfx('boing', { vol: .6, pitch: .8 })],
      [2.14, a => { a.f.weakT = 1.65; a.f.weakX = 1.6; a.sfx('land', { pitch: .8 }); a.sfx('hit_glass', { vol: .5, pitch: 1.1 }); ice(a, 0, 6); }],
      ...[3.26, 3.58].map(t => [t, a => a.sfx('e_shield', { vol: .4, pitch: 1.9 })]),
      [3.72, a => { a.sfx('boing', { vol: .5, pitch: 1.3 }); const at = a.pt(2.2, -.4, .1); a.fx.shards({ at, n: 6, colors: [ICE, '#8f9be6'], speed: 2.5, up: 5, size: .11, life: .6 }); }]],
      end(a) { a.tr?.stop(); a.tr2?.stop(); a.guard(0, 0); } },
    // left, right, and one long step straight ahead
    poke: { clip: 'poke', dur: 3, range: 3.6, cd: 2.6, aim: .2, armor: true, at: [
      [0, a => { a.warn(JAB, .72, { yaw: a.f.yaw + .31 }); a.sfx('e_warn'); }],
      [.42, a => a.warn(JAB, .72, { yaw: a.f.yaw - .31 })],
      [1.06, a => { a.warn({ line: 5.2, w: 1.05 }, .74); a.sfx('e_warn', { pitch: 1.2, vol: .6 }); }],
      [.72, a => jab(a, .31, JAB, 9, { kb: 4 })],
      [1.14, a => jab(a, -.31, JAB, 9, { kb: 4 })],
      [1.80, a => { jab(a, 0, { line: 5.2, w: 1.05 }, 16, { kb: 9, up: 3 }); a.shake(.2, .15); ice(a, .8, 5, .2); }],
      [1.98, a => { a.f.weakT = .9; a.f.weakX = 1.5; }],
      ...[2.10, 2.40].map((t, i) => [t, a => a.sfx('boing', { vol: .25, pitch: 1.4 + i * .3 })])] },
    // for those who get too close: a mirror full of sun
    dazzle: { clip: 'dazzle', dur: 2.4, range: 2.6, cd: 6, aim: .5, armor: true, at: [
      [.02, a => { a.warn({ arc: 105, r: 3.7 }, .77); a.sfx('e_cast', { pitch: 1.5 }); }],
      ...[.34, .54, .70].map((t, i) => [t, a => a.fx.hit({ at: a.pt(.35, .5, 2.0), size: .35 + i * .2, color: LIGHT, kind: 'light' })]),
      [.79, a => {
        a.sfx('light'); a.sfx('hit_glass', { vol: .5, pitch: 1.6 }); a.hurt({ arc: 105, r: 3.7 }, 10, { kb: 6, stun: .4 }); a.shake(.2, .15); const from = a.pt(.75, .15, 1.55); a.fx.light({ at: from, color: LIGHT, power: 5, r: 8, life: .35 }); a.fx.hit({ at: from, size: 2, color: LIGHT, kind: 'light' });
        for (let i = -2; i < 3; i++) { const q = i * .38; a.fx.beam({ from, to: a.pt(3.7 * Math.cos(q), 3.7 * Math.sin(q), .5), w: .34, color: i % 2 ? '#ffd9f2' : LIGHT, life: .26 }); } }],
      [1.2, a => { a.f.weakT = .9; a.f.weakX = 1.5; }]] },
    // not an attack: he only has eyes for himself
    admire: { clip: 'admire', dur: 2.5, at: [
      [0, a => { a.f.st = 'idle'; }],
      [.36, a => { a.f.weakT = 1.35; a.f.weakX = 1.6; a.sfx('glint', { vol: .5 }); a.fx.hit({ at: a.pt(.5, .5, 2.4), size: .5, color: LIGHT, kind: 'light' }); }],
      [1.42, a => a.sfx('glint', { vol: .4, pitch: 1.3 })],
      [1.76, a => a.sfx('e_warn', { vol: .3, pitch: 1.6 })]] },
  },
  onBlock(f, a) { a?.sfx('glint', { vol: .3, pitch: .7 }); },
  // likes to be five or six metres away and walks round his man in a wide circle until the line is right. Knights are polite: only one of them charges at a time
  think(f, dt, H) {
    const d = f.d, dist = H.dist(f); d.side ??= H.rand() < .5 ? -1 : 1; d.wait = (d.wait ?? .5 + H.rand()) - dt; if ((d.turn = (d.turn ?? 3) - dt) <= 0) { d.turn = 2 + H.rand() * 3; d.side = -d.side; }
    if (d.vain && dist > 2.2) { d.vain = false; H.attack(f, 'admire'); return; }
    if (d.wait <= 0) {
      const go = dist < 2.7 && H.ready(f, 'dazzle') && H.rand() < .6 ? 'dazzle' : dist < 3.9 ? 'poke' : dist < 10 ? 'charge' : null;
      if (go === 'charge' && H.near(f, 16).some(g => g.type === f.type && g.move && g.atk === 'charge' && g.move.t < 1.9)) d.wait = .5 + H.rand();
      else if (go && H.tryAttack(f, go)) { d.wait = (go === 'charge' ? 2.4 : 1.4) + H.rand() * 1.8; d.vain = go !== 'charge' && H.rand() < .4; return; }
    }
    H.chase(f, { stop: 6, keep: d.wait > 0 ? 3.6 : 0, strafe: d.side * .7 });
  },
};
