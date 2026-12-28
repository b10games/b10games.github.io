// Chiselguard: the royal guard, as broad as a door and terribly proud. Goose-steps up to you, sweeps with one hand - the other one stays on his hip: from the right, from the left, all the way round.
// Or he smacks the whole chisel flat on the floor, and from afar he sets it on the marble and hits its cap: tock, tock, CRACK. His hat is a size too big: after every big swing it slips over his eyes. That is the moment.
const C = ['#2a3a9c', '#ffc53a', '#cf2a48', '#fff0d2'], LIGHT = '#fff3c4', STEEL = '#cfdcff', MARBLE = ['#efe6ff', '#cbb9ee', '#ffd36a'], R = 3.1, WIDE = 190, BIG = 3.35, FLAT = { circle: 1.9, ahead: 2.6 };
/** turns to its target, slowly, and takes the red mark along */
const aim = (a, rate, dt) => {
  const f = a.f, b = f.target; if (a.host && b && !b.dead) { const q = ((Math.atan2(b.pos.x - f.pos.x, b.pos.z - f.pos.z) - f.yaw + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI; f.yaw += Math.max(-rate * dt, Math.min(rate * dt, q)); }
  a.w?.move?.(a.far ? a.pt(a.far) : f.pos, f.yaw);
};
const step = a => { const f = a.f, b = f.target; if (a.host && b) { const d = Math.hypot(b.pos.x - f.pos.x, b.pos.z - f.pos.z) - 1.7; if (d > .1) a.dash(Math.min(1.5, d), .42); } a.sfx('step', { vol: .6, pitch: .7 }); };
const sweep = (a, dir, dmg) => { a.hurt({ arc: WIDE, r: R }, dmg, { kb: 5, up: 1 }); a.fx.slash({ at: a.pt(0, 0, 1.1), yaw: a.f.yaw, r: R, w: .85, from: -100 * dir, to: 100 * dir, color: STEEL, core: '#ffffff', life: .26 }); a.sfx('clang', { vol: .25, pitch: 1.4 }); a.shake(.1, .12); };
const hat = (a, s) => { a.f.weakT = s; a.f.weakX = 1.5; a.sfx('land', { vol: .4, pitch: 1.5 }); a.fx.puff({ at: a.pt(0, 0, 2.3), n: 3, color: '#cbb9ee', size: .16, life: .4, up: .6, spread: .4 }); };
export default {
  id: 'chiselguard', name: 'Chiselguard', hp: 210, max: 3, speed: 1.9, r: .8, h: 2.75, mass: 8, cost: 7, xp: 9, size: 'l',
  colors: C,
  sfx: { hurt: 'hit_metal', die: 'shatter_l' },
  attacks: {
    combo: { clip: 'combo', dur: 4.1, range: 3.4, cd: 2, aim: .9, armor: true, at: [
      [0, a => { a.w = a.warn({ arc: WIDE, r: R }, .80); a.sfx('e_warn', { vol: .55, pitch: .8 }); }], [.14, step], [.74, a => a.sfx('swing_l')], [.80, a => sweep(a, 1, 13)],
      [.88, a => { a.w = a.warn({ arc: WIDE, r: R }, .74); }], [.98, step], [1.56, a => a.sfx('swing_l', { pitch: 1.1 })], [1.62, a => sweep(a, -1, 13)],
      [1.70, a => { a.w = a.warn({ circle: BIG }, .85); a.sfx('e_charge', { vol: .4, pitch: .8 }); }], [2.48, a => { a.w = null; a.sfx('wind_l', { vol: .6, pitch: 1.2 }); a.sfx('swing_l', { pitch: .8 }); a.once = new Set(); }],
      ...[2.55, 2.68].map((t, i) => [t, a => { a.hurt({ circle: BIG }, 17, { kb: 9, up: 4, once: a.once }); for (const y of [0, 3.14]) a.fx.slash({ at: a.pt(0, 0, 1.15 - i * .2), yaw: a.f.yaw + y + i, r: BIG, w: .9, from: -90, to: 90, color: i ? '#ffd36a' : STEEL, core: '#ffffff', life: .3 }); }]),
      [2.6, a => a.fx.ring({ at: a.f.pos, r: BIG, color: '#cbb9ee', life: .45, kind: 'dust' })], [3.02, a => { a.sfx('land', { pitch: .7 }); a.shake(.15, .15); a.fx.puff({ at: a.pt(.2, 0, .1), n: 5, color: '#cbb9ee', size: .24, life: .5, up: .8, spread: .8 }); }],
      [3.14, a => hat(a, .9)], [3.84, a => a.sfx('boing', { vol: .3, pitch: 1.5 })]],
      tick(a, t, dt) { aim(a, t < .5 || t > .9 && t < 1.3 ? 2.6 : t > 1.7 && t < 2.3 ? 1.5 : 0, dt); } },
    slam: { clip: 'slam', dur: 2.9, range: 3.7, cd: 3, aim: .8, armor: true, at: [
      [0, a => { a.w = a.warn(FLAT, .95); a.far = FLAT.ahead; a.sfx('e_warn', { vol: .6, pitch: .65 }); }], [.80, a => { a.w = null; a.sfx('swing_l', { pitch: .75 }); }],
      [.95, a => {
        const at = a.pt(FLAT.ahead, 0, .05); a.hurt(FLAT, 20, { kb: 6, up: 7, stun: .35 }); a.fx.crack({ at, yaw: a.f.yaw, r: 2.3, w: .4, color: '#4b2f7d', glow: '#ff8fc4', life: 1.6 }); a.fx.ring({ at, r: 2.4, color: '#e9dcff', life: .45, kind: 'dust' }); a.fx.shards({ at, n: 12, colors: MARBLE, speed: 5, up: 6, size: .16, life: .8 });
        a.sfx('quake_s'); a.sfx('clang', { vol: .5, pitch: .7 }); a.shake(.32, .3); }],
      [1.18, a => hat(a, 1)], [2.2, a => a.sfx('boing', { vol: .3, pitch: 1.4 })]],
      tick(a, t, dt) { aim(a, t < .62 ? 2.4 : 0, dt); } },
    crack: { clip: 'crack', dur: 2.8, range: 10, min: 4.2, cd: 8.5, aim: .6, armor: true, at: [
      [0, a => { a.w = a.warn({ line: 10.4, w: 1.5 }, 1.25); a.sfx('e_warn', { vol: .5, pitch: .9 }); }], [.44, a => { a.w = null; a.sfx('hit_stone', { vol: .7 }); a.fx.shards({ at: a.pt(1.1, -.24, .1), n: 5, colors: MARBLE, speed: 2.5, up: 3, size: .09, life: .5 }); }],
      ...[.62, .86].map((t, i) => [t, a => { a.sfx('hit_metal', { vol: .8, pitch: 1 + i * .15 }); a.fx.hit({ at: a.pt(.3, -.24, 2.45), size: .6 + i * .2, color: LIGHT, kind: 'metal' }); a.fx.crack({ at: a.pt(1.1, -.1, .05), yaw: a.f.yaw, len: 1.4 + i * 1.8, w: .3, color: '#4b2f7d', glow: '#ff8fc4', life: 1 }); }]),
      [1.25, a => { a.once = new Set(); a.sfx('clang', { pitch: .8 }); a.sfx('quake_l', { vol: .7, pitch: 1.2 }); a.shake(.3, .35); a.fx.hit({ at: a.pt(.3, -.24, 2.4), size: 1.3, color: LIGHT, kind: 'metal' }); a.fx.crack({ at: a.pt(1, 0, .05), yaw: a.f.yaw, len: 9.6, w: .8, color: '#4b2f7d', glow: '#ff5aa6', life: 1.8 }); }],
      ...[1.27, 1.34, 1.41].map((t, i) => [t, a => { const s = 3.2, h = .6 + i * 3.2; a.hurt({ line: s + .2, w: 1.5, ahead: h }, 14, { kb: 5, up: 7, once: a.once }); a.fx.spikes({ at: a.pt(h + .5, 0, 0), yaw: a.f.yaw, len: s, n: 5, h: 1.2 - i * .12, color: '#d9c6ff', glow: '#ff8fc4', life: .7, kind: 'crystal' }); a.fx.shards({ at: a.pt(h + 1.6, 0, .2), n: 5, colors: MARBLE, speed: 4, up: 5, size: .13, life: .7 }); }]),
      [1.5, a => { a.f.weakT = .85; a.f.weakX = 1.4; }], [2.1, a => a.sfx('hit_stone', { vol: .4, pitch: 1.4 })]],
      tick(a, t, dt) { aim(a, t < .42 ? 2 : 0, dt); } },
  },
  think(f, dt, H) {
    const d = f.d, dist = H.dist(f); d.wait = (d.wait ?? .6 + H.rand()) - dt; d.n ??= H.rand() * 3 | 0;
    if (d.wait <= 0 && H.target(f)) {
      let go = false; if (dist < 3.6) go = H.tryAttack(f, d.n % 3 === 1 ? 'slam' : 'combo'); else if (dist > 4.6 && dist < 9.5 && !H.near(f, 16).some(g => g !== f && g.type === f.type && g.move && g.atk === 'crack')) go = H.tryAttack(f, 'crack');
      if (go) { d.n++; d.wait = 1.2 + H.rand() * 1.4; return; }
    }
    H.chase(f, { stop: 2.1, turn: 4.5 });
  },
};
