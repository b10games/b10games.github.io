// Frostweaver: a lady in a hoop skirt - and the hoops are her legs. Never comes near on her own: glides round you, weaves stars of frost under your feet and throws the needles out of her bun, three and then two into the gaps.
// All on golden thread. After that her bun is bare and she looks for her needles everywhere: hit her then. Who comes too close gets a pirouette with all six hoops - and then a deep curtsy, which is just as good a moment.
import * as THREE from 'three';
const COLORS = ['#2c3390', '#eafff4', '#2fc4bd', '#ffcb45'], ICE = '#b8fff2', THREAD = '#ffd45a', FAR = 10, STAR = 2.2, SKIRT = 2.75, FAN = .36, V3 = THREE.Vector3, geos = {};
/** small shapes of light: corners [x, y, z] of triangles */
function shape(a, name, make, color) {
  if (!geos[name]) { const t = make(), g = geos[name] = new THREE.BufferGeometry(), c = new THREE.Color(color), n = t.length; g.setAttribute('position', new THREE.Float32BufferAttribute(t.flat(), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(t.flatMap((p, i) => { const k = i / 3 % 2 < 1 ? 1 : .72; return [c.r * k, c.g * k, c.b * k, .25]; }), 4)); g.computeVertexNormals(); }
  return new THREE.Mesh(geos[name], a.run.mat);
}
const pin = a => shape(a, 'pin', () => { const t = [], r = .075, q = [[r, 0, 0], [0, 0, r], [-r, 0, 0], [0, 0, -r]]; for (let i = 0; i < 4; i++) { const u = q[i], v = q[(i + 1) % 4]; t.push([0, .55, 0], v, u, [0, -.5, 0], u, v); } return t; }, '#d8fff6');
const star = a => shape(a, 'star', () => { const o = [], t = []; for (let k = 0; k < 6; k++) for (const [w, r] of [[-30, .22], [-18, .66], [-13, .4], [-4, .5], [0, 1], [4, .5], [13, .4], [18, .66]]) { const y = (k * 60 + w) / 57.3; o.push([Math.sin(y) * r, 0, Math.cos(y) * r]); } o.forEach((p, i) => { const q = o[(i + 1) % 48]; t.push([0, .1, 0], p, q, [0, -.1, 0], q, p); }); return t; }, ICE);
/** needles on golden thread, one for every direction */
function volley(a, dirs) {
  const y = a.data.y; a.sfx('e_shoot', { pitch: 1.35 }); a.sfx('swing_s', { pitch: 1.5 }); a.lines ??= [];
  for (const w of dirs) {
    const from = a.pt(1, w * 1.4, 1.75), to = new V3(a.f.pos.x + Math.sin(y + w) * FAR, a.f.pos.y + .55, a.f.pos.z + Math.cos(y + w) * FAR);
    const s = a.shoot({ from, to, speed: 19, r: .34, dmg: 9, slow: .55, kb: 3, life: FAR / 19, model: pin(a), color: ICE, onEnd: p => a.fx.hit({ at: p, size: .6, color: ICE, kind: 'glass' }) });
    a.lines.push({ s, t: 0, b: a.fx.beam({ from, to: from, w: .035, color: THREAD, life: 1.2 }) });
  }
  a.fx.hit({ at: a.pt(1, 0, 1.75), size: .8, color: ICE, kind: 'light' });
}
const cut = a => { a.lines?.forEach(q => q.b?.stop?.()); a.lines = null; if (a.star) { a.remove(a.star); a.star = null; } };
export default {
  id: 'frostweaver', name: 'Frostweaver', hp: 150, max: 2, speed: 2.2, r: .6, h: 2.6, mass: 3.4, cost: 6, xp: 8, size: 'm',
  colors: COLORS,
  sfx: { hurt: 'hit_glass', die: 'shatter_l' },
  attacks: {
    needles: { clip: 'needles', dur: 3, range: 9.5, cd: 5.5, aim: .5, at: [
      [0, a => { a.data.y ??= a.f.yaw; a.f.yaw = a.data.y; for (const w of [-FAN, 0, FAN]) a.warn({ line: FAR, w: .6 }, .84, { yaw: a.data.y + w }); a.sfx('e_cast', { vol: .6, pitch: 1.4 }); }],
      [.30, a => { a.sfx('glint', { vol: .5, pitch: 1.2 }); a.fx.hit({ at: a.pt(0, 0, 2.9), size: .7, color: ICE, kind: 'light' }); }],
      [.70, a => { for (const w of [-FAN / 2, FAN / 2]) a.warn({ line: FAR, w: .6 }, .74, { yaw: a.data.y + w }); }],
      [.84, a => volley(a, [-FAN, 0, FAN])], [1.06, a => a.sfx('glint', { vol: .4, pitch: 1.5 })], [1.44, a => volley(a, [-FAN / 2, FAN / 2])],
      [1.62, a => { a.f.weakT = 1.1; a.f.weakX = 1.5; }], [2.62, a => a.sfx('glint', { vol: .3, pitch: 1.8 })]],
      tick(a, t, dt) { const L = a.lines; if (!L) return; let n = 0; for (const q of L) { if (q.s.t >= q.s.life || q.s.dead) q.t += dt; if (q.t > .16) { q.b?.stop?.(); continue; } q.b?.set?.(a.pt(.55, 0, 1.6), q.s.pos); L[n++] = q; } L.length = n; }, end: cut },
    weave: { clip: 'weave', dur: 2.5, range: 11, cd: 6, aim: .5, at: [
      [0, a => { const d = a.data; if (d.x === undefined) { const p = a.f.target?.pos || a.pt(5); d.x = p.x; d.z = p.z; } a.to = new V3(d.x, a.ground(d.x, d.z), d.z); a.warn({ circle: STAR }, 1.5, { at: a.to }); a.sfx('e_cast', { vol: .7 }); }],
      [.5, a => a.sfx('magic_s', { vol: .35, pitch: 1.5 })],
      [1.10, a => { a.from = a.pt(1, 0, 1.2); a.star = a.add(star(a)); a.star.position.copy(a.from); a.sfx('swing_m', { pitch: 1.3 }); }],
      [1.5, a => {
        const at = a.to; cut(a); a.hurt({ circle: STAR, at }, 16, { kb: 3, up: 5, slow: .45 }); a.zone({ at, r: STAR, life: 4.5, slow: .5, color: ICE }); a.fx.spikes({ at, r: STAR * .8, n: 9, h: 1.15, kind: 'ice', color: '#8ff0e6', glow: ICE, life: .8 }); a.fx.ring({ at, r: STAR * 1.2, color: ICE, life: .4, kind: 'ice' });
        a.fx.shards({ at, n: 9, colors: ['#eafff4', '#2fc4bd', '#8fb8ff'], speed: 4, up: 5, size: .12, life: .7 }); a.sfx('ice_burst', { at, vol: .8 }); a.shake(.12, .15); a.f.weakT = .8; a.f.weakX = 1.5; }]],
      tick(a, t) { if (!a.star) return; const u = Math.min(1, (t - 1.10) / .4); a.star.position.lerpVectors(a.from, a.to, u); a.star.position.y += Math.sin(u * Math.PI) * 1.1 + .1; a.star.scale.setScalar(.6 + (STAR - .6) * u * u); a.star.rotation.y = t * 11; }, end: cut },
    twirl: { clip: 'twirl', dur: 2.4, range: 2.4, cd: 4, aim: 3.2, armor: true, at: [
      [0, a => { a.warn({ circle: SKIRT }, .80); a.sfx('e_warn', { vol: .6, pitch: 1.3 }); }],
      [.76, a => { a.sfx('wind_s', { pitch: 1.2 }); a.sfx('swing_l', { pitch: 1.3 }); }],
      [.80, a => { a.hurt({ circle: SKIRT }, 16, { kb: 10, up: 4 }); for (const y of [0, 2.1, 4.2]) a.fx.slash({ at: a.pt(0, 0, .75), yaw: a.f.yaw + y, r: SKIRT, w: .8, from: 80, to: -80, color: '#2fc4bd', core: '#eafff4', life: .4 }); a.fx.ring({ at: a.f.pos, r: SKIRT * 1.1, color: ICE, life: .4, kind: 'ice' }); }],
      [1.0, a => a.fx.shards({ at: a.pt(0, 0, .8), n: 8, colors: COLORS, speed: 5, up: 2, size: .1, life: .5 })],
      [1.46, a => { a.f.weakT = .95; a.f.weakX = 1.5; a.sfx('glint', { vol: .3, pitch: .9 }); }]] },
  },
  think(f, dt, H) {
    const d = f.d, b = H.target(f); if (!b) { H.wander(f, .5); return; } const dist = H.dist(f), busy = H.near(f, 14).some(g => g !== f && g.type === f.type && g.move);
    d.side ??= H.rand() < .5 ? -1 : 1; d.wait = (d.wait ?? 1 + H.rand()) - dt; if ((d.turn = (d.turn ?? 3) - dt) <= 0) { d.turn = 2.5 + H.rand() * 3; d.side = -d.side; }
    if (dist < 2.4 && H.tryAttack(f, 'twirl')) { d.wait = 1.2; return; }
    if (d.wait <= 0 && dist > 3 && dist < 9.5 && !busy) {
      if (Math.abs(H.angle(f)) > .3) { H.face(f, b, 7); return; }
      d.n = (d.n ?? (H.rand() * 2 | 0)) + 1; d.wait = 1.6 + H.rand() * 1.8; const v = b.vel || { x: 0, z: 0 }, two = q => Math.round(q * 100) / 100;
      if (d.n % 2) H.attack(f, 'weave', { x: two(b.pos.x + (v.x || 0) * .5), z: two(b.pos.z + (v.z || 0) * .5) }); else H.attack(f, 'needles', { y: two(Math.atan2(b.pos.x - f.pos.x, b.pos.z - f.pos.z)) }); return;
    }
    H.chase(f, { stop: 7.5, keep: 5.2, strafe: d.side * .7, turn: 5 });
  },
};
