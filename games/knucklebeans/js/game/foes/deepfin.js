// Deepfin: only its fin looks out, with a white bow wave. It cuts through your line twice - jump over it. Then it wants to see you, leaps out, and lies there like a fish on land: hit it then.
const FOAM = '#eafffb', DROPS = ['#ffffff', '#9fe8ea', '#d2f53a'], LEN = 9.4, GO = .62, RUN = .6;
const spray = (a, ahead, n, size = .24) => { const at = a.pt(ahead, 0, .1); a.fx.puff({ at, n, color: FOAM, size, life: .5, up: 2, spread: .6 }); };
export default {
  id: 'deepfin', like: 'sandfin', name: 'Deepfin', hp: 30, speed: 5.4,
  colors: ['#b8ee2e', '#0f5a6e', '#eafffb'],
  skin: [['#7a2468', '#a8e02a'], ['#481445', '#4f9a1e'], ['#ff5c93', '#0f6a80'], ['#d1306f', '#0a4458'], ['#ffe8c6', '#fff6d0'], ['#fff7e2', '#fff7e2'], ['#b01f55', '#a01f6a'], ['#260d2c', '#0c2434'], ['#3df0e6', '#ff7ad0'], ['#ee9d50', '#cff6f4'], ['#f9bf78', '#ffffff'], ['#d67238', '#7fd4de']],
  attacks: {
    slice: { clip: 'move', loop: true, fade: .08, dur: 1.75, range: 7.5, min: 1.8, cd: .3, aim: .14, armor: true, at: [
      [0, a => { a.once = new Set(); a.warn({ line: LEN + .6, w: 1.25 }, GO); a.sfx('e_warn', { vol: .45, pitch: 1.1 }); a.clip('move', { fade: .08, speed: .5 }); }],
      ...[.2, .42].map(t => [t, a => spray(a, -.2, 3, .16)]),
      [GO, a => { a.dash(LEN, RUN); a.clip('move', { fade: 0, speed: 2.4 }); a.sfx('splash', { pitch: 1.25, vol: .8 }); a.sfx('e_charge', { vol: .4, pitch: 1.5 }); spray(a, .3, 7); }],
      [GO + RUN, a => { a.f.st = 'idle'; a.clip('move', { fade: .1, speed: .7 }); a.sfx('splash', { vol: .4, pitch: 1.4 }); spray(a, .5, 5); a.fx.shards({ at: a.pt(.5, 0, .2), n: 6, colors: DROPS, speed: 4, up: 4, size: .09, life: .6 }); }]],
      tick(a, t, dt) { if (t < GO || t > GO + RUN) return; a.hurt({ circle: .8, ahead: .3 }, 9, { kb: 6, up: 3, y1: .5, once: a.once }); if ((a.wake = (a.wake || 0) - dt) < 0) { a.wake = .05; spray(a, -.4, 2, .26); a.fx.puff({ at: a.pt(-.3, .5, .1), n: 1, color: FOAM, size: .2, life: .4, up: .8, spread: .3 }); a.fx.puff({ at: a.pt(-.3, -.5, .1), n: 1, color: FOAM, size: .2, life: .4, up: .8, spread: .3 }); } } },
    leap: { clip: 'leap', dur: 2.9, range: 4, min: 1.6, cd: 1.4, aim: .16, armor: true, at: [
      [.05, a => { a.once = new Set(); a.warn({ line: 4.5, w: 1.35 }, .5); a.sfx('e_warn', { vol: .5, pitch: .8 }); }], [.36, a => spray(a, 0, 4, .16)],
      [.50, a => { a.jump(3.5, 1.15, .46); a.sfx('splash', { pitch: .75 }); a.sfx('e_charge', { vol: .5, pitch: 1.3 }); spray(a, .2, 9); a.fx.shards({ at: a.pt(.2, 0, .2), n: 9, colors: DROPS, speed: 3.5, up: 5.5, size: .11, life: .7 }); a.fx.ring({ at: a.pt(.2), r: 1.6, color: '#9fe8ea', life: .4, kind: 'glow' }); }],
      ...[.56, .66, .76, .86, .94].map(t => [t, a => a.hurt({ circle: .8, ahead: .35 }, 9, { kb: 5, up: 2, once: a.once })]), [.90, a => a.sfx('e_nip')],
      [.97, a => { a.f.st = 'idle'; a.f.weakT = 1.2; a.f.weakX = 1.6; a.sfx('land'); spray(a, .2, 6); }],
      ...[1.27, 1.46, 1.65, 1.84, 2.03].map((t, i) => [t, a => { a.sfx('hit_soft', { vol: .35, pitch: 1.25 + i % 2 * .2 }); spray(a, 0, 2, .14); }]),
      [2.1, a => a.clip('dive', { loop: false, fade: 0 })], [2.36, a => { a.sfx('splash', { vol: .6 }); spray(a, .5, 6); }]] },
  },
  think(f, dt, H) {
    const d = f.d, b = H.target(f); if (!b) { H.wander(f); return; } const x = b.pos.x - f.pos.x, z = b.pos.z - f.pos.z, r = Math.hypot(x, z) || 1;
    if (d.side === undefined) { d.side = H.rand() < .5 ? -1 : 1; d.round = 4.4 + H.rand() * 1.4; d.wait = .8 + H.rand() * 1.8; d.n = 0; }
    d.wait -= dt; if (r > 9) { H.chase(f, { stop: 6 }); return; } let gx = x, gz = z, turn = 7;
    if (d.wait > 0 || r < 1.9) { const k = Math.max(-1, Math.min(1, (r - d.round) * .7)); gx = z * d.side + x * k; gz = -x * d.side + z * k; turn = 5; }
    else if (H.tryAttack(f, d.n < 2 ? 'slice' : 'leap')) { d.n = (d.n + 1) % 3; d.wait = d.n ? .1 : 1.2 + H.rand() * 1.8; if (!d.n) d.side = -d.side; return; }
    H.face(f, { x: f.pos.x + gx, z: f.pos.z + gz }, turn); H.move(f, Math.sin(f.yaw), Math.cos(f.yaw), d.wait > 0 ? .85 : 1);
  },
};
