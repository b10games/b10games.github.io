// Coralfist: the old champion of the court. A bell, and round the two of you a boxing ring of coral grows. Now he throws himself from rope to rope, right through it, three times. Dodge - in the end only he is dizzy. The ropes throw you back, but you can jump over them.
import * as THREE from 'three';
const R = 5, LIVE = 7.6, POSTS = 8, ROPE = 1, CORAL = ['#ff8f7c', '#ffd9c4', '#2fd6cf'], DUST = '#f3dfc0', V3 = THREE.Vector3;
const WARM = new THREE.Color('#ff8270'), DEEP = new THREE.Color('#c8486a'), TIP = new THREE.Color('#ffe6d2'), LINE = [new THREE.Color('#2fd6cf'), new THREE.Color('#fff3df')];
/** posts of coral with two ropes between them, standing on the real floor */
function ring(a, c) {
  const pos = [], col = [], P = [], put = (p, k, m, g) => { pos.push(...p); col.push(k.r * m, k.g * m, k.b * m, g); };
  const cone = (p, q, r0, r1, n, k0, k1, g = 1) => { const u = new V3().subVectors(q, p).normalize(), s = new V3(u.y, -u.x, .01).normalize(), t = new V3().crossVectors(u, s), at = (o, r, i) => { const w = i / n * Math.PI * 2; return [o.x + (s.x * Math.cos(w) + t.x * Math.sin(w)) * r, o.y + (s.y * Math.cos(w) + t.y * Math.sin(w)) * r, o.z + (s.z * Math.cos(w) + t.z * Math.sin(w)) * r]; }; for (let i = 0; i < n; i++) { const m = i % 2 ? .84 : 1; put(at(p, r0, i), k0, m, g); put(at(p, r0, i + 1), k0, m, g); put(at(q, r1, i + 1), k1, m, g); if (r1 > .012) { put(at(p, r0, i), k0, m, g); put(at(q, r1, i + 1), k1, m, g); put(at(q, r1, i), k1, m, g); } } };
  for (let i = 0; i < POSTS; i++) {
    const w = i / POSTS * Math.PI * 2, x = Math.sin(w) * R, z = Math.cos(w) * R, y = a.ground(c.x + x, c.z + z) - c.y, h = 1.35 + (i * 7 % 3) * .16, v = (dx, dy, dz) => new V3(x + dx, y + dy, z + dz), e = w + i * 1.9; P.push([x, y, z]);
    cone(v(0, -.1, 0), v(0, h, 0), .24, .13, 6, DEEP, WARM); cone(v(0, h, 0), v(.05, h + .34, 0), .13, .01, 5, WARM, TIP);
    for (const [q, t, l] of [[.55, 0, .62], [.8, 2.4, .5], [.36, 4.3, .46]]) cone(v(0, h * q, 0), v(Math.sin(e + t) * l * .7, h * q + l * .75, Math.cos(e + t) * l * .7), .11, .01, 4, WARM, TIP);
  }
  P.forEach((p, i) => { const q = P[(i + 1) % POSTS]; for (const [k, h] of [[0, .95], [1, .5]]) { const m = new V3((p[0] + q[0]) / 2 * .985, (p[1] + q[1]) / 2 + h - .07, (p[2] + q[2]) / 2 * .985); cone(new V3(p[0], p[1] + h, p[2]), m, .055, .055, 4, LINE[k], LINE[k], .9); cone(m, new V3(q[0], q[1] + h, q[2]), .055, .055, 4, LINE[k], LINE[k], .9); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.computeVertexNormals(); const o = new THREE.Mesh(g, a.run.mat); o.position.copy(c); o.castShadow = true;
  const round = fn => P.forEach(p => fn(new V3(c.x + p[0], c.y + p[1] + .5, c.z + p[2]))), f = a.f, run = a.run; let end = LIVE;
  round(at => { a.fx.puff({ at, n: 3, color: DUST, size: .26, life: .5, up: 1.2, spread: .4 }); a.fx.shards({ at, n: 3, colors: CORAL, speed: 2.5, up: 5, size: .12, life: .7 }); });
  run.ent({ obj: o, update(e, dt, t) {
    if (f.dead) end = Math.min(end, t + .01); if (t > end) return false; e.kick = Math.max(0, (e.kick || 0) - dt * 3); const u = Math.min(1, t / .22); o.scale.set(1 + e.kick * .02, u * (1 + Math.sin(u * Math.PI) * .3) * (1 + e.kick * Math.sin(t * 50) * .09), 1 + e.kick * .02);
    const me = run.me, r = Math.hypot(me.pos.x - c.x, me.pos.z - c.z); if (t > .12 && a.hurt({ ring: R - .15, w: .3 }, 4, { at: c, kb: 6.5, y1: ROPE, pull: r < R })) { e.kick = 1; a.sfx('cf_rope', { at: me.pos }); }
  }, end() { g.dispose(); if (run.over) return; round(at => a.fx.shards({ at, n: 5, colors: CORAL, speed: 3.5, up: 4, size: .15, life: .8 })); a.sfx('shatter_s', { at: c, pitch: 1.1 }); } });
}
const blow = (a, shape, dmg, o, pitch) => { a.hurt(shape, dmg, o); a.sfx('e_punch', { pitch }); }, step = a => a.dash(.5, .1);
/** k: how fast. Right through the ring, from rope to rope */
const cross = k => ({ clip: 'haymaker', dur: .97 / k + .62, aim: .1, armor: true, at: [
  [0, a => { a.once = new Set(); a.clip('haymaker', { loop: false, fade: .07, speed: k }); a.warn({ line: a.data.m + .8, w: 1.7 }, .96 / k); a.sfx('e_warn', { pitch: .7 + k * .25 }); }],
  [.97 / k, a => { a.dash(a.data.m, .36); a.sfx('e_charge'); a.sfx('swing_l', { pitch: 1.1 }); a.fx.puff({ at: a.pt(-.3, 0, .1), n: 7, color: DUST, size: .28, life: .5, up: 1, spread: .6 }); }],
  [.97 / k + .37, a => { a.sfx('cf_rope', { pitch: .8 }); a.f.sqv += 5; a.shake(.2, .15); a.fx.ring({ at: a.pt(.4), r: 1.6, color: CORAL[2], life: .35, kind: 'glow' }); }]],
  tick(a, t) { if (t > .97 / k && t < .97 / k + .4) a.hurt({ circle: 1, ahead: .5 }, 17, { kb: 9, up: 4, once: a.once }); } });
export default {
  id: 'coralfist', like: 'pricklefist', name: 'Coralfist', hp: 170, speed: 2.7,
  colors: CORAL,
  skin: [['#2b9450', '#ff7a68'], ['#4fbb58', '#ff9a86'], ['#155a3c', '#c2406a'], ['#93dc68', '#ffc9a6'], ['#d3103e', '#1398a6'], ['#f43a56', '#2fd6cf'], ['#8a0c34', '#0c5f78'], ['#ffeccb', '#fff3df'], ['#3b1d42', '#1d2f5e'], ['#ffc83d', '#ffe27a'], ['#ff2f55', '#7a4fe0'], ['#ff74b4', '#8f5cf0'], ['#ffd3e6', '#e2d2ff'], ['#fff07a', '#f4ffb0'], ['#8b45b5', '#5a6ad0'], ['#d8f4ff', '#fff3df'], ['#d9a35a', '#e0a878']],
  sounds: {
    cf_bell: [.42, S => { for (const t of [0, .17]) { S.bell(t, 1180, .7, .6); S.click(t, .5, 3000); } }, { tonal: true }],
    cf_rope: [.4, S => { S.tone({ dur: .26, f: 150, to: 300, wave: 'tri', vol: .8 }); S.pluck({ f: 180, dur: .3, vol: .6 }); }],
  },
  attacks: {
    // its spines fly off and stand as the posts of the ring
    bell: { clip: 'needles', dur: 1.45, armor: true, at: [
      [0, a => { a.sfx('cf_bell'); a.warn({ ring: R - .45, w: .9 }, .98, { at: new V3(a.data.x, 0, a.data.z) }); }],
      [.86, a => { a.sfx('e_shoot'); a.fx.shards({ at: a.pt(0, 0, 1.4), n: 14, colors: CORAL, speed: 9, up: 4, size: .15, life: .6, spread: 1 }); }],
      [.98, a => { ring(a, new V3(a.data.x, a.ground(a.data.x, a.data.z), a.data.z)); a.sfx('cf_bell', { vol: .8 }); a.sfx('quake_s', { pitch: 1.3 }); a.shake(.25, .2); }]] },
    cross: cross(1), cross2: cross(1.5),
    // left, right, hook - and the last blow goes into the floor: a hedge of coral jumps out
    combo: { clip: 'combo', dur: 3.5, range: 2.6, cd: 2.6, aim: .25, armor: true, at: [
      [0, a => { a.warn({ line: 1.95, w: .9, ahead: .5 }, .72); a.sfx('e_warn'); }], [.34, a => a.warn({ line: 1.95, w: .9, ahead: 1 }, .72)], [.78, a => a.warn({ arc: 150, r: 1.9, ahead: 1 }, .72)], [1.2, a => a.warn({ line: 6.6, w: 1.5, ahead: 1 }, .92)],
      ...[.64, .98, 1.42, 2.02].map(t => [t, step]), [.72, a => blow(a, { line: 1.95, w: .9 }, 8, { kb: 3 }, 1.15)], [1.06, a => blow(a, { line: 1.95, w: .9 }, 8, { kb: 3 }, 1.05)],
      [1.46, a => a.fx.slash({ at: a.pt(0, 0, 1.4), yaw: a.f.yaw, r: 1.9, w: .8, from: 80, to: -70, color: CORAL[2], life: .2, kind: 'blunt' })], [1.5, a => blow(a, { arc: 150, r: 1.9 }, 12, { kb: 4 }, .95)],
      [2.12, a => { a.once = new Set(); a.sfx('e_slam', { pitch: 1.3, vol: .7 }); a.shake(.25, .2); a.fx.spikes({ at: a.pt(.9), yaw: a.f.yaw, len: 5.8, n: 9, h: 1.25, w: .3, color: '#ff7a68', core: '#ffe6d2', life: .9, kind: 'crystal' }); }],
      ...[[2.13, 3], [2.24, 6.1]].map(([t, l]) => [t, a => a.hurt({ line: l, w: 1.5, ahead: .5 }, 17, { kb: 4, up: 8, once: a.once })]),
      [2.36, a => { a.f.weakT = .9; a.f.weakX = 1.5; a.sfx('land', { pitch: .7 }); }]] },
    dizzy: { clip: 'stun', loop: true, fade: .06, dur: 1.9, armor: true, at: [[0, a => { a.f.weakT = 1.9; a.f.weakX = 1.7; a.sfx('boing', { pitch: .6 }); }]] },
  },
  think(f, dt, H) {
    const d = f.d, b = H.target(f), dist = H.dist(f), now = H.run.clock; d.side ??= H.rand() < .5 ? -1 : 1; if (!b) { H.wander(f); return; }
    if (d.left > 0) {                                                                                             // in the ring
      if (now > d.till || Math.hypot(b.pos.x - d.x, b.pos.z - d.z) > R - .2) d.left = 0;
      else { if (Math.abs(H.angle(f)) > .09) { H.face(f, b, 13); return; } const x = f.pos.x - d.x, z = f.pos.z - d.z, L = R - .9, u = x * Math.sin(f.yaw) + z * Math.cos(f.yaw), m = Math.sqrt(Math.max(.5, u * u - x * x - z * z + L * L)) - u; H.attack(f, d.left === 3 ? 'cross' : 'cross2', { m: Math.round(Math.max(2.4, m) * 10) / 10 }); d.dizzy = !--d.left; return; }
    }
    if (d.dizzy) { d.dizzy = false; d.wait = .6; H.attack(f, 'dizzy'); return; }
    d.wait = (d.wait ?? .4 + H.rand() * .8) - dt; d.bell ??= now + 1.5 + H.rand() * 4; if ((d.turn = (d.turn ?? 2) - dt) <= 0) { d.turn = 1.2 + H.rand() * 2; d.side = -d.side; }
    if (d.wait <= 0) {
      if (now > d.bell && dist > 1.6 && dist < 6.5 && !H.run.boss && (H.busy.get(b) || 0) < H.run.tokens && !H.near(f, 11).some(g => g.type === 'coralfist' && g.d.till > now)) {
        H.busy.set(b, (H.busy.get(b) || 0) + 1); d.x = Math.round((f.pos.x + b.pos.x) * 5) / 10; d.z = Math.round((f.pos.z + b.pos.z) * 5) / 10; d.till = now + 1 + LIVE - 1.4; d.bell = now + 15 + H.rand() * 5; d.left = 3; H.attack(f, 'bell', { x: d.x, z: d.z }); return;
      }
      if (H.tryAttack(f, dist < 3.5 ? 'combo' : 'haymaker')) { d.wait = .7 + H.rand() * .9; return; }
    }
    H.chase(f, { stop: d.wait <= 0 ? 1.4 : 2.8, keep: d.wait > .3 ? 2 : 0, strafe: d.side * .75 });
  },
};
