// Thornroll: looks like a harmless bush, runs a little, stands still a little. Then it rolls through you, turns on the spot and rolls again - and where it rolled, brambles grow: do not step on them.
const LEN = 6.4, DUST = '#cbb58a', puff = (a, n = 4) => a.fx.puff({ at: a.pt(-.45, 0, .1), n, color: DUST, size: .18, life: .5, up: 1, spread: .5 });
const bramble = a => { const at = a.pt(-.4), r = .66; a.zone({ at, r, life: 2.6, dps: 6, look: false }); a.fx.decal({ at, r: r * 1.15, kind: 'scorch', color: '#4a1030', color2: '#a8264a', life: 2.6 }); a.fx.spikes({ at, r: .52, n: 4, h: .85, w: .24, color: '#8c1a3e', core: '#fff0c8', life: 2.4, kind: 'wood' }); };
const roll = next => ({ clip: 'roll', loop: true, fade: 0, dur: .86, armor: true, at: [
  [0, a => { a.once = new Set(); a.dash(LEN, .82); a.sfx('e_roll', { pitch: 1.15 }); a.sfx('tr_rustle', { vol: .7 }); }],
  ...Array.from({ length: 11 }, (_, i) => [.04 + i * .075, a => { a.hurt({ circle: .75 }, 8, { kb: 6, up: 2, once: a.once }); if (i % 2) bramble(a); }])],
  end(a) { a.f.d.next = a.run_.cutShort ? null : next; } });
export default {
  id: 'thornroll', like: 'burrgle', name: 'Thornroll', hp: 30, speed: 2.7,
  colors: ['#ff3a56', '#b3143e', '#fff0c8'],
  skin: [['#6a34a0', '#b3143e'], ['#9250dc', '#ff3a56'], ['#f8e6c8', '#fff0c8'], ['#2a1a40', '#3a0a24'], ['#f4c692', '#ffd9a0'], ['#241a3a', '#3a1028'], ['#4a2a6e', '#6a1836'], ['#ff5aa8', '#b8ee3a'], ['#d92f86', '#6fbe1e'], ['#dd8f68', '#d9704a'], ['#d8b4ff', '#ffb0a0'], ['#ffe76a', '#fff27a'], ['#ffb3a6', '#fff0a0'], ['#ff8d85', '#ffd23f']],
  sounds: { tr_rustle: [.3, S => { for (let k = 0; k < 12; k++) S.noise({ t: k * .04, dur: .035, f: S.rand(2400, 5400), q: 1.2, vol: .35 + S.rand() * .4 }); S.whoosh(0, .5, 420, 900, 380, .45); }] },
  attacks: {
    curl: { clip: 'curl', dur: .7, range: 7, cd: 3.4, aim: .12, at: [
      [0, a => a.sfx('tr_rustle', { pitch: 1.4, vol: .6 })], [.06, a => a.warn({ line: LEN + .8, w: 1.2 }, .68)], [.42, a => puff(a)], [.56, a => puff(a, 6)]],
      end(a) { a.f.d.next = a.run_.cutShort ? null : 'roll'; } },
    roll: roll('spin'),
    spin: { clip: 'roll', loop: true, fade: 0, dur: .68, armor: true, at: [
      [0, a => { a.warn({ line: LEN + .8, w: 1.2 }, .66); a.sfx('e_roll', { pitch: 1.5, vol: .7 }); }], ...[.12, .27, .42, .57].map(t => [t, a => puff(a)])],
      end(a) { a.f.d.next = a.run_.cutShort ? null : 'again'; } },
    again: roll('uncurl'),
  },
  think(f, dt, H) {
    const d = f.d, b = H.target(f), dist = H.dist(f);
    if (d.next) { if (d.next === 'spin' && b) f.yaw = Math.atan2(b.pos.x - f.pos.x, b.pos.z - f.pos.z); H.attack(f, d.next); d.next = null; return; }
    d.wait = (d.wait ?? .8 + H.rand() * 2.2) - dt;
    if (d.wait <= 0 && dist > 2.4 && H.tryAttack(f, 'curl')) { d.wait = 2.8 + H.rand() * 2; return; }
    if ((d.go = (d.go ?? H.rand()) - dt) < -.9) { d.go = .5 + H.rand() * .9; d.side = H.rand() < .5 ? -1 : 1; }
    if (dist < 3) H.flee(f, 1.25); else if (dist > 7.5) H.chase(f, { stop: 6 }); else if (d.go > 0) H.chase(f, { stop: 4.6, strafe: d.side ?? 1, speed: 1.3 }); else if (b) H.face(f, b, 6);
  },
};
