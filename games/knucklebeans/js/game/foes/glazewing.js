// Glazewing: a stained glass window that learned to fly. One pane of its right wing is broken, so it only ever flies in curves to its right - and that is how it swoops, too.
// After the swoop it flutters down like a leaf. Tired ones turn over, wrap themselves up and take a nap in the middle of the air: hit them then.
import { Vector3 as V3 } from 'three';
const GLASS = ['#ff3d9a', '#ffb63a', '#25c7b7', '#2a1a48'], WIDE = .62, GO = .62, FLY = .66, two = v => Math.round(v * 100) / 100;
/** its way: a piece of a circle round x, z with radius r: starts looking to y, a = how far round. Through the bean and on */
function plan(f, b) {
  const dx = b.pos.x - f.pos.x, dz = b.pos.z - f.pos.z, d = Math.max(1.2, Math.hypot(dx, dz)), r = Math.max(2.3, d * .76), h = Math.asin(Math.min(1, d / 2 / r)), y = Math.atan2(dx, dz) + h;
  return { y: two(y), r: two(r), a: two(2 * h + .3 + 1.5 / r), x: two(f.pos.x - Math.cos(y) * r), z: two(f.pos.z + Math.sin(y) * r) };
}
const tip = (a, side, up, back) => () => a.pt(-back, side, up);
export default {
  id: 'glazewing', name: 'Glazewing', hp: 25, speed: 5.2, r: .5, h: 1.85, mass: .7, cost: 2, xp: 2, size: 's',
  colors: GLASS,
  sfx: { hurt: 'hit_glass', die: 'shatter_s' },
  attacks: {
    swoop: { clip: 'swoop', dur: 2.2, range: 6.5, at: [
      [0, a => {
        const d = a.data; if (d.r === undefined) Object.assign(d, plan(a.f, a.f.target || { pos: a.pt(4) })); a.once = new Set(); a.y0 = a.f.yaw; const m = d.y - d.a / 2;
        a.warn({ arc: d.a * 57.3, r: d.r + WIDE, r0: d.r - WIDE }, GO, { at: new V3(d.x, 0, d.z), yaw: Math.atan2(Math.cos(m), -Math.sin(m)) }); a.sfx('e_warn', { vol: .35, pitch: 1.7 });
      }],
      [.56, a => { a.sfx('e_charge', { vol: .4, pitch: 1.7 }); a.sfx('wind_s', { vol: .5, pitch: 1.4 }); a.trails = [[.55, '#ff5cae', '#ffd9ee'], [-.55, '#ffb63a', '#fff0c0']].map(([s, color, core]) => a.fx.trail({ base: tip(a, s, .62, .25), tip: tip(a, s, .92, .25), color, core, life: .3, width: 1 })); }],
      [1.32, a => { a.quiet(); a.f.weakT = .85; a.f.weakX = 1.5; a.sfx('hit_glass', { vol: .3, pitch: 1.7 }); a.fx.shards({ at: a.pt(0, 0, .9), n: 4, colors: GLASS, speed: 1.6, up: 1.5, size: .08, life: .6 }); }]],
      tick(a, t, dt) {
        const d = a.data, f = a.f; a.quiet ??= () => { a.trails?.forEach(q => q.stop()); a.trails = null; };
        if (t < GO) { const u = Math.max(0, (t - .3) / (GO - .3)), q = ((d.y - a.y0 + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI; f.yaw = a.y0 + q * u * u; return; }
        if (t > GO + FLY) return; const u = Math.min(1, (t - GO) / FLY), y = d.y - d.a * u * (1.35 - .35 * u); f.yaw = y;
        const x = d.x + Math.cos(y) * d.r - f.pos.x, z = d.z - Math.sin(y) * d.r - f.pos.z, s = Math.max(dt, .001); a.dash(Math.min(Math.hypot(x, z), 22 * s), s, Math.atan2(x, z));
        a.hurt({ circle: WIDE }, 8, { kb: 4, once: a.once });
      },
      end(a) { a.quiet?.(); } },
    // not an attack: `st` goes back, so that it takes no turn away from the others
    hang: { clip: 'hang', dur: 2.9, at: [
      [0, a => { a.f.st = 'idle'; a.sfx('wind_s', { vol: .25, pitch: 1.5 }); }],
      [.36, a => { a.f.weakT = 2.2; a.f.weakX = 1.5; a.sfx('glint', { vol: .2, pitch: .8 }); }],
      [2.36, a => a.sfx('e_warn', { vol: .15, pitch: 2.2 })]] },
  },
  think(f, dt, H) {
    const d = f.d, b = H.target(f); if (!b) { H.wander(f, .6); return; }
    const x = b.pos.x - f.pos.x, z = b.pos.z - f.pos.z, r = Math.hypot(x, z) || 1; if (d.round === undefined) { d.round = 3.8 + H.rand() * 2; d.wait = .5 + H.rand() * 2; d.tired = 0; d.awake = 2 + H.rand() | 0; }
    if (r > 10) { H.chase(f, { stop: 5 }); return; }
    if ((d.wait -= dt) <= 0) {
      if (d.tired >= d.awake && r > 3.2) { d.tired = 0; d.wait = .6 + H.rand(); H.attack(f, 'hang'); return; }
      const n = H.busy.get(b) || 0; if (r > 2 && r < 6.8 && n < H.run.tokens) { H.busy.set(b, n + 1); d.tired++; d.wait = 1 + H.rand() * 2; H.attack(f, 'swoop', plan(f, b)); return; }
    }
    const k = Math.max(-1, Math.min(1, (r - d.round) * .6)); H.face(f, { x: f.pos.x + z + x * k, z: f.pos.z - x + z * k }, 5); H.move(f, Math.sin(f.yaw), Math.cos(f.yaw), .85 + f.spread * .25);
  },
};
