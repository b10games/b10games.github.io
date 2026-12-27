// Bare fists: what every run starts with.
const DUST = '#efe0bd', C = ['#ff6b57', '#ffd9a0', '#fff2d0'];
const punch = (c, hand, x, shape, o) => { const at = c.pt(.95, hand === 'L' ? .18 : -.18, .85), l = c.hit(shape, { x, kind: 'blunt', ...o }); c.fx.slash({ at, yaw: c.me.yaw, r: 1.05, w: .5, from: hand === 'L' ? 70 : -70, to: hand === 'L' ? -55 : 55, color: C[1], core: '#ffffff', life: .13, kind: 'steel' }); c.sfx('swing_s', { pitch: .95 + c.rand() * .2, vol: .6 }); return l; };
export const FISTS = {
  id: 'fists', name: 'Bare Fists', text: 'All you were born with.', kind: 'Fists', stats: { power: 1, speed: 4, reach: 1 },
  forms: { base: {
    name: 'Bare Fists', model: null, hands: 'LR', dmg: 11, near: .95, range: 4.6, colors: C, run: 'run',
    combo: [
      { clip: 'fist_1', dur: .30, cut: .20, walk: .45, turn: .5, lunge: [[.02, .10, .5]], at: [[.10, c => punch(c, 'L', 1, { arc: 90, r: 1.75 }, { kb: 2.2, stop: .035 })]] },
      { clip: 'fist_2', dur: .32, cut: .22, walk: .45, turn: .5, lunge: [[.02, .11, .6]], at: [[.11, c => punch(c, 'R', 1, { arc: 90, r: 1.8 }, { kb: 2.6, stop: .035 })]] },
      { clip: 'fist_3', dur: .36, cut: .26, walk: .35, turn: .4, lunge: [[.03, .14, .7]], at: [[.14, c => punch(c, 'L', 1.35, { arc: 130, r: 1.9 }, { kb: 4, stop: .05 })]] },
      { clip: 'fist_4', dur: .56, cut: .44, walk: .2, turn: .3, lunge: [[.06, .17, .9]], at: [[.17, c => { c.hit({ circle: 1.5, ahead: 1 }, { x: 2.2, kb: 3, up: 7.5, stop: .09, kind: 'blunt', big: true }); c.fx.slash({ at: c.pt(.8, 0, .9), yaw: c.me.yaw, r: 1.5, w: .8, from: -60, to: 80, tilt: 90, color: C[0], core: '#fff', life: .18, kind: 'steel' }); c.fx.ring({ at: c.pt(.8), r: 1.7, color: DUST, life: .35, kind: 'dust' }); c.sfx('swing_m'); c.shake(.16, .15); }]] },
    ],
    air: { clip: 'fist_air', dur: .62, cut: .45, walk: .5, air: true, armor: true, at: [[.05, c => { if (c.local) { c.me.leap(-14); c.me.slam = true; } }], [.27, c => { c.hit({ circle: 2.5 }, { x: 1.8, kb: 6, up: 4, stop: .07, kind: 'blunt', big: true }); c.fx.ring({ at: c.pt(), r: 2.8, color: DUST, life: .4, kind: 'dust' }); c.fx.crack({ at: c.pt(), yaw: c.me.yaw, r: 1.9, color: '#5c4a3a', life: 2 }); c.sfx('hit_heavy'); c.shake(.25, .2); }]] },
    power: { clip: 'fist_power', dur: .80, cut: .60, cd: 4, walk: .1, turn: .35, armor: true, lunge: [[.30, .39, 2.4]], at: [[.05, c => c.sfx('swing_m', { pitch: .7 })], [.38, c => { c.hit({ line: 3.2, w: 1.9 }, { x: 3.4, kb: 13, up: 3, stop: .12, kind: 'blunt', big: true, stun: .5, tag: 'power' }); const at = c.pt(1.5, 0, .9); c.fx.boom({ at, r: 1.3, color: C[0], color2: C[1], life: .3 }); c.fx.shards({ at, n: 8, colors: [C[1], '#fff', C[0]], speed: 8, up: 2, size: .12, life: .5, dir: c.me.yaw, spread: .5 }); c.sfx('swing_l'); c.shake(.3, .2); c.punch(-1.6); }]] },
    lines: [['LMB', 'Jab, cross, hook, uppercut'], ['RMB', 'Haymaker: sends them flying'], ['LMB in the air', 'Knuckle Drop']],
  } },
};
