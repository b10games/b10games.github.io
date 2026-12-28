// Nutcase: throws nuts from far away; every nut lands, jumps on and lands once more. If you come near, it shuts its cap: then only a heavy blow gets through - or a little patience, because it always has to look whether you are still there.
import * as THREE from 'three';
const NUT = ['#ffc832', '#52223a', '#ffe27a'], V3 = THREE.Vector3, FLY = .72, HOP = .42, LAND = 1.15, HOPS = 2.5, two = v => Math.round(v * 100) / 100; let geo = null;
/** a small nut: light below, a dark cap */
function nut(a) {
  if (!geo) {
    const L = [[0, -.24, 0], [.15, -.10, 0], [.165, .04, 0], [.20, .05, 1], [.13, .17, 1], [0, .22, 1]], C = ['#ffc832', '#7a2a40'], n = 6, pos = [], col = [], c = new THREE.Color();
    for (let k = 0; k + 1 < L.length; k++) for (let i = 0; i < n; i++) { const P = (q, j) => { const w = j / n * 6.2832; return [Math.sin(w) * L[q][0], L[q][1], Math.cos(w) * L[q][0]]; }; c.set(C[L[k + 1][2]]).multiplyScalar(i % 2 ? .84 : 1.05); for (const p of [P(k, i), P(k, i + 1), P(k + 1, i), P(k, i + 1), P(k + 1, i + 1), P(k + 1, i)]) { pos.push(...p); col.push(c.r, c.g, c.b, 1); } }
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.computeVertexNormals();
  }
  return new THREE.Mesh(geo, a.run.mat);
}
/** the nut comes down here */
const crash = (a, at, r, dmg) => { a.hurt({ circle: r, at }, dmg, { kb: 5, up: 3, once: a.once }); a.sfx('nc_tock', { at, vol: .8 }); a.fx.puff({ at, n: 4, color: '#d9c79a', size: .2, life: .45, up: 1.2, spread: .5 }); a.fx.ring({ at, r, color: '#ffe27a', life: .3, kind: 'dust' }); };
const fly = (a, from, to, s, onEnd) => a.shoot({ from, to, arc: s < .5 ? 1.5 : 1, speed: Math.max(.5, Math.hypot(to.x - from.x, to.z - from.z)) / s, dmg: 0, model: nut(a), spin: 11, color: '#ffc832', onEnd });
export default {
  id: 'nutcase', name: 'Nutcase', hp: 30, speed: 3, r: .48, h: 1.3, mass: 1.3, cost: 2, xp: 2, size: 's',
  colors: NUT,
  sfx: { hurt: 'hit_wood', die: 'shatter_s' },
  sounds: {
    nc_tock: [.4, S => { S.knock(0, 420, .9); S.knock(.05, 610, .5); S.thump({ f: 200, to: 80, dur: .07, vol: .7 }); }],
    nc_clack: [.42, S => { S.knock(0, 250, 1); S.knock(.03, 330, .7); S.click(0, .8, 2600); S.thump({ f: 170, to: 70, dur: .09 }); }],
    nc_giggle: [.2, S => { for (let k = 0; k < 5; k++) S.tone({ t: k * .075, dur: .055, f: 760 + (k % 2) * 160 - k * 22, to: 620 + (k % 2) * 160, wave: 'tri', vol: .8 - k * .1 }); }, { tonal: true }],
  },
  attacks: {
    throw: { clip: 'throw', dur: 1.6, range: 11, min: 3.4, cd: 2.2, aim: .5, at: [
      [0, a => {
        const d = a.data, f = a.f; if (d.x === undefined) { const p = f.target?.pos || a.pt(6); d.x = p.x; d.z = p.z; } a.to = new V3(d.x, a.ground(d.x, d.z), d.z); const y = f.yaw = Math.atan2(d.x - f.pos.x, d.z - f.pos.z), x = d.x + Math.sin(y) * HOPS, z = d.z + Math.cos(y) * HOPS; a.to2 = new V3(x, a.ground(x, z), z);
        a.warn({ circle: LAND }, .66 + FLY, { at: a.to }); a.warn({ circle: LAND * .85 }, .66 + FLY + HOP, { at: a.to2 }); a.sfx('nc_giggle', { vol: .7 });
      }],
      [.56, a => a.sfx('swing_s', { pitch: .8 })],
      [.66, a => { a.once = new Set(); a.go = true; const from = a.pt(.5, -.35, 1.25), { to, to2 } = a; fly(a, from, to, FLY, () => { crash(a, to, LAND, 9); fly(a, to.clone().setY(to.y + .15), to2, HOP, () => { crash(a, to2, LAND * .85, 8); a.fx.shards({ at: to2, n: 7, colors: NUT, speed: 4, up: 4, size: .11, life: .7 }); }); }); }]],
      end(a) { if (!a.go) a.warns.forEach(w => w.stop()); } },
    // not an attack: `st` goes back, so that it takes no turn away from the others
    shut: { clip: 'shut', dur: 2.7, armor: true, at: [
      [0, a => { a.f.st = 'idle'; }], [.12, a => { a.guard(360, 1.4); a.sfx('nc_clack'); a.fx.puff({ at: a.f.pos, n: 4, color: '#d9c79a', size: .18, life: .4, up: .8, spread: .6 }); }],
      [1.5, a => { a.f.weakT = 1; a.f.weakX = 1.5; a.sfx('nc_tock', { vol: .3, pitch: 1.5 }); }], [2.14, a => a.sfx('boing', { vol: .4, pitch: 1.3 })]] },
  },
  onBlock(f, a) { a?.sfx('nc_tock', { pitch: 1.4, vol: .5 }); },
  think(f, dt, H) {
    const d = f.d, b = H.target(f); if (!b) { H.wander(f, .6); return; } const dist = H.dist(f); d.side ??= H.rand() < .5 ? -1 : 1; d.wait = (d.wait ?? .6 + H.rand() * 2) - dt;
    if (dist < 2.6 && H.ready(f, 'shut')) { H.attack(f, 'shut'); f.cds.shut += 4 + H.rand() * 3; return; }
    if (d.wait <= 0 && dist > 3.4 && dist < 11 && (H.busy.get(b) || 0) < H.run.tokens) {
      if (Math.abs(H.angle(f)) > .5) { H.face(f, b, 9); return; }
      d.wait = 2.2 + H.rand() * 2; d.n = (d.n ?? (H.rand() * 2 | 0)) + 1; H.busy.set(b, (H.busy.get(b) || 0) + 1); if (H.rand() < .4) d.side = -d.side; const v = b.vel || f.def, k = d.n % 2 ? .9 : 0; H.attack(f, 'throw', { x: two(b.pos.x + (v.x || 0) * k), z: two(b.pos.z + (v.z || 0) * k) }); return;
    }
    if (dist < 4.5) H.flee(f, 1.15); else H.chase(f, { stop: 7.5, keep: 5.5, strafe: d.side * .5 });
  },
};
