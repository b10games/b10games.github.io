// Nibblet: a mouth with a fish behind it. The whole shoal streams round you the same way; one after the other darts in and bites - and then its own teeth are stuck. When they all stop, turn and open their mouths, step off that line.
import { turnTo } from '../../core/util.js';
const FOAM = '#dcfff6'; let last = 0;                       // when a shoal charged the last time
const foam = (a, ahead, n, o) => a.fx.puff({ at: a.pt(ahead, 0, .5), n, color: FOAM, size: .13, life: .45, up: 1.3, spread: .3, ...o });
export default {
  id: 'nibblet', name: 'Nibblet', hp: 24, speed: 4.6, r: .42, h: .95, mass: 1, cost: 1, xp: 1, size: 's', accel: 6,
  colors: ['#ff6518', '#12bfc4', '#ffe7bd'],
  sfx: { hurt: 'hit_soft', die: 'shatter_s' },
  sounds: {
    nb_snap: [.34, S => { S.knock(0, 900, .8); S.click(.0, .7, 3400); S.knock(.055, 620, .5); }],
    nb_chew: [.13, S => { for (let i = 0; i < 4; i++) S.knock(i * .09 + S.rand(0, .015), 520 + 160 * (i % 2), .7); }],
    nb_call: [.4, S => { S.voice({ dur: .34, path: [[0, 420], [.3, 760], [1, 1150]], form: [[1500, 5, 1], [2900, 6, .6]], rough: .5, rate: 34, vol: 1 }); S.voice({ t: .05, dur: .32, path: [[0, 470], [.4, 700], [1, 1010]], form: [[1300, 5, 1]], rough: .6, rate: 41, vol: .7 }); }],
  },
  attacks: {
    nip: { clip: 'nip', dur: 1.25, range: 2.5, cd: 1.4, aim: .3, at: [
      [.02, a => { a.once = new Set(); a.warn({ line: 2.5, w: .85 }, .44); }],
      [.38, a => { a.dash(1.75, .13); a.sfx('nb_snap', { pitch: .95 + a.rand() * .2 }); foam(a, -.3, 3); }],
      ...[.43, .5].map(t => [t, a => a.hurt({ circle: .7, ahead: .4 }, 7, { kb: 3, once: a.once })]),
      [.6, a => a.sfx('nb_chew')],
      [.99, a => { a.sfx('boing', { vol: .3, pitch: 1.7 }); foam(a, .5, 3); }]] },
    // the whole shoal: the first one shows the line, the others swim in it
    rush: { clip: 'ready', dur: 1.8, cd: 9, at: [
      [0, a => { a.once = new Set(); if (a.data.lead) { a.warn({ line: 9, w: 2.7 }, .72, { yaw: a.data.yaw, at: a.pt(-.6) }); a.sfx('nb_call'); } }],
      [.72, a => { a.clip('rush', { fade: .05 }); a.dash(8.2, .66, a.data.yaw); a.sfx('e_charge', { vol: .22, pitch: 1.9 }); foam(a, 0, 4, { size: .2 }); }],
      [1.4, a => { a.f.st = 'idle'; a.clip('idle', { fade: .2 }); foam(a, .4, 2); }]],
      tick(a, t, dt) { if (t < .72) a.f.yaw = turnTo(a.f.yaw, a.data.yaw, 9 * dt); else if (t < 1.4) { a.hurt({ circle: .55, ahead: .2 }, 8, { kb: 5, up: 1.5, once: a.once }); if ((a.n = (a.n || 0) + dt) > .11) { a.n = 0; foam(a, -.4, 1); } } },
      // without the one that calls, nobody dares
      end(a) { if (a.host && a.data.lead && a.run_.cutShort && a.t < .72) for (const i of a.data.mates) { const g = a.run.foes.get(i); if (g?.atk === 'rush' && g.move) a.run.foes.halt(g); } } },
  },
  think(f, dt, H) {
    const d = f.d, b = H.target(f); if (!b) { H.wander(f); return; }
    const x = b.pos.x - f.pos.x, z = b.pos.z - f.pos.z, r = Math.hypot(x, z) || 1, now = H.run.time;
    if (d.side === undefined) { d.side = H.rand() < .5 ? -1 : 1; d.round = 2.7 + H.rand() * 2; d.wait = .5 + H.rand() * 1.6; d.look = f.spread * .3; d.ax = d.az = 0; }
    // it does what its neighbours do
    if ((d.look -= dt) < 0) {
      const L = H.near(f, 3.6).filter(g => g.type === f.type && g.st === 'idle'); let s = d.side * .9, ax = 0, az = 0; d.look = .22 + H.rand() * .12;
      for (const g of L) { s += g.d.side || 0; ax += Math.sin(g.yaw); az += Math.cos(g.yaw); } d.side = s < 0 ? -1 : 1; d.ax = ax / (L.length + 1); d.az = az / (L.length + 1);
      if (now < last) last = 0;
      if (L.length > 3 && !f.champ && r > 3 && r < 7 && now - last > 5 && H.ready(f, 'rush') && H.rand() < .12) { last = now; const M = L.filter(g => !g.champ).slice(0, 6), yaw = Math.atan2(x, z); for (const g of M) H.attack(g, 'rush', { yaw }); H.attack(f, 'rush', { yaw, lead: true, mates: M.map(g => g.id) }); return; }
    }
    d.wait -= dt; if (r > 9) { H.chase(f, { stop: 5 }); return; }
    let gx = x / r, gz = z / r, turn = 7;
    if (d.wait > 0 || r < 1.5) { const k = Math.max(-1, Math.min(1, (r - d.round) * .8)), w = Math.sin(now * 2.3 + f.spread * 6) * .35; gx = z / r * d.side + x / r * (k + w) + d.ax * .7; gz = -x / r * d.side + z / r * (k + w) + d.az * .7; turn = 4.5; }
    else if (H.tryAttack(f, 'nip')) { d.wait = 1 + H.rand() * 2; return; }
    else if ((H.busy.get(b) || 0) >= H.run.tokens) d.wait = .3 + H.rand() * .8;            // somebody else's turn
    H.face(f, { x: f.pos.x + gx, z: f.pos.z + gz }, turn); H.move(f, Math.sin(f.yaw), Math.cos(f.yaw), d.wait > 0 ? .85 : 1.1);
  },
};
