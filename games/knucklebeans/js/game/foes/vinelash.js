// Vinelash: an onion that never learned to walk. Lashes all round with the whip on its head - low, so jump. Cracks it straight at you - and the end sticks in the ground: hit it then.
// If you stay away, or it gets bored, it dives and comes up under your feet.
import * as THREE from 'three';
const PINK = '#e02a78', EARTH = ['#6b4a3a', '#c9a57a', '#e02a78'], REACH = 4.8, FROM = -118, TO = 118, T0 = .85, T1 = 1.18, UNDER = 1.7, UP = 1.62, two = v => Math.round(v * 100) / 100;
export default {
  id: 'vinelash', name: 'Vinelash', hp: 145, speed: 0, r: .78, h: 1.9, mass: 14, cost: 5, xp: 7, size: 'm', max: 3,
  colors: [PINK, '#fff0c4', '#b8ee3a'],
  sfx: { hurt: 'hit_soft', die: 'shatter_m' },
  sounds: {
    vl_creak: [.3, S => { for (let k = 0; k < 6; k++) S.tone({ t: k * .06, dur: .05, f: 150 + k * 34, to: 190 + k * 40, wave: 'saw', lp: 900, vol: .5 }); S.whoosh(0, .4, 300, 700, 500, .4); }],
    vl_crack: [.5, S => { S.click(0, 1, 5200); S.noise({ dur: .05, f: 3800, q: .7, vol: 1 }); S.whoosh(0, .16, 2600, 900, 300, .5); S.thump({ t: .01, f: 180, to: 60, dur: .1, vol: .7 }); }],
    vl_dig: [.4, S => { for (let k = 0; k < 9; k++) S.noise({ t: k * .05, dur: .06, type: 'lp', f: S.rand(300, 800), vol: .5 + k * .05 }); S.thump({ f: 120, to: 40, dur: .3, vol: .6 }); }],
  },
  attacks: {
    lash: { clip: 'lash', dur: 2, range: REACH - .3, cd: 1.6, aim: .8, armor: true, at: [
      [.04, a => { a.warn({ arc: 250, r: REACH }, .84); a.sfx('vl_creak'); }],
      [.82, a => { a.sfx('swing_l', { pitch: 1.2 }); a.once = new Set(); a.fx.slash({ at: a.pt(0, 0, .4), yaw: a.f.yaw, r: REACH, w: .9, from: FROM, to: TO, color: '#d8ff4a', core: '#ffffff', life: .4 }); }],
      ...Array.from({ length: 7 }, (_, i) => [T0 + (T1 - T0) * (i + .5) / 7, a => { const w = FROM + (TO - FROM) * (i + .5) / 7; a.hurt({ arc: 46, r: REACH, yaw: a.f.yaw + w / 57.3 }, 13, { kb: 7, up: 4, y1: .75, once: a.once }); if (i % 2) a.fx.puff({ at: new THREE.Vector3(a.f.pos.x + Math.sin(a.f.yaw + w / 57.3) * 3.6, a.f.pos.y + .1, a.f.pos.z + Math.cos(a.f.yaw + w / 57.3) * 3.6), n: 2, color: '#d9c79a', size: .22, life: .4, up: .8, spread: .5 }); }])] },
    crack: { clip: 'crack', dur: 2.6, range: 5, cd: 2, aim: .2, armor: true, at: [
      [.04, a => { a.warn({ line: 5.3, w: 1.15 }, .82); a.sfx('vl_creak', { pitch: 1.3 }); }],
      [.80, a => a.sfx('swing_m', { pitch: 1.3 })],
      [.86, a => { const p = a.pt(4.6); a.hurt({ line: 5.3, w: 1.15 }, 15, { kb: 5, up: 4 }); a.sfx('vl_crack'); a.shake(.25, .2); a.fx.crack({ at: p, r: 1, color: '#3a2a30', life: 2 }); a.fx.shards({ at: p, n: 8, colors: EARTH, speed: 4, up: 5, size: .13, life: .7 }); a.fx.ring({ at: p, r: 1.3, color: '#e8ffa0', life: .35, kind: 'dust' }); a.f.weakT = 1.25; a.f.weakX = 1.5; }],
      [1.34, a => a.sfx('vl_creak', { pitch: .8, vol: .7 })], [1.74, a => a.sfx('vl_creak', { pitch: .9, vol: .7 })],
      [2.12, a => { a.sfx('boing', { pitch: .9, vol: .6 }); a.fx.shards({ at: a.pt(4.4), n: 5, colors: EARTH, speed: 3, up: 5, size: .11, life: .6 }); }]] },
    dive: { clip: 'dive', dur: 2.75, cd: 4.5, armor: true, at: [
      [0, a => { const d = a.data; if (d.x === undefined) { const p = a.pt(3); d.x = p.x; d.z = p.z; } a.to = new THREE.Vector3(d.x, a.ground(d.x, d.z), d.z); a.sfx('vl_dig'); }],
      ...[.3, .45, .6].map(t => [t, a => a.fx.shards({ at: a.f.pos, n: 5, colors: EARTH, speed: 3.4, up: 5, size: .14, life: .6 })]),
      [.56, a => { a.f.ghosted = true; }],
      [.70, a => { a.f.pos.copy(a.to); a.warn({ circle: UNDER }, UP - .70, { at: a.to }); a.sfx('vl_dig', { pitch: 1.3, vol: .7 }); }],
      ...[.75, .95, 1.15, 1.35].map(t => [t, a => a.fx.puff({ at: a.to, n: 4, color: '#c9a57a', size: .3, life: .5, up: 1, spread: 1.1 })]),
      [1.45, a => a.clip('spawn', { loop: false, fade: 0 })],
      [UP, a => { a.f.ghosted = false; a.hurt({ circle: UNDER, at: a.to }, 14, { kb: 6, up: 9 }); a.sfx('e_slam', { pitch: 1.25, vol: .8 }); a.shake(.3, .25); a.fx.ring({ at: a.to, r: UNDER * 1.3, color: '#e8d0a0', life: .45, kind: 'dust' }); a.fx.shards({ at: a.to, n: 13, colors: EARTH, speed: 5.5, up: 7, size: .17, life: .9 }); a.f.weakT = 1; a.f.weakX = 1.5; }]],
      end(a) { a.f.ghosted = false; } },
  },
  think(f, dt, H) {
    const d = f.d, b = H.target(f); if (!b) return; const dist = H.dist(f); H.face(f, b, 3.5); if ((d.wait = (d.wait ?? .7) - dt) > 0) return;
    if (dist < REACH && (d.n ?? 0) < 4) { const l = d.last === 'lash' ? ['crack', 'lash'] : ['lash', 'crack']; for (const n of l) if (H.tryAttack(f, n)) { d.last = n; d.n = (d.n ?? 0) + 1; d.wait = .5 + H.rand() * .8; return; } return; }
    if (!H.ready(f, 'dive') || (H.busy.get(b) || 0) >= H.run.tokens) return; const p = new THREE.Vector3(), v = b.vel || f.def, y = H.rand() * 6.28, r = H.rand() * 1.6; p.set(b.pos.x + (v.x || 0) * .4 + Math.sin(y) * r, 0, b.pos.z + (v.z || 0) * .4 + Math.cos(y) * r); H.run.world.push(p, f.r + .2);
    H.busy.set(b, (H.busy.get(b) || 0) + 1); d.n = 0; d.wait = .1 + H.rand() * .3; H.attack(f, 'dive', { x: two(p.x), z: two(p.z) });
  },
};
