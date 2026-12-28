// Sandclock: the king's own hourglass, always late, always in a hurry. Stays behind the others, knocks on its glass - tick, tick, tick - and lets it whirl: everybody round it moves and strikes half as fast again (golden threads show who).
// So beat it first: when it breaks, all those it has hurried have run out of time and crawl. It throws its six hours down one line and has none for a while; who comes close gets the bell - which deafens it, too.
import * as THREE from 'three';
const C = ['#ffc53a', '#ff8f2e', '#2a3a9c', '#1fa9a4'], SAND = '#ffd25a', FAST = 1.45, LONG = 5, WIDE = 8, BELL = 3.1, FIRE = [.90, 1.05, 1.20, 1.35, 1.50, 1.65]; let geo;
function tablet(a) {
  if (!geo) { geo = new THREE.BoxGeometry(.27, .36, .09).toNonIndexed(); const n = geo.attributes.position.count, k = new THREE.Color('#ffe3ad'), g = new THREE.Color('#ff9f3a'), c = []; for (let i = 0; i < n; i++) { const q = i < 24 ? g : k; c.push(q.r, q.g, q.b, .55); } geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); }
  return new THREE.Mesh(geo, a.run.mat);
}
const aim = (a, rate, dt) => {
  const f = a.f, b = f.target; if (a.host && b && !b.dead) { const q = ((Math.atan2(b.pos.x - f.pos.x, b.pos.z - f.pos.z) - f.yaw + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI; f.yaw += Math.max(-rate * dt, Math.min(rate * dt, q)); }
  a.w?.move?.(f.pos, f.yaw);
};
const back = q => { q.s?.stop?.(); if (q.g.quick0) { q.g.haste = q.g.quick0; q.g.quick0 = 0; } };
/** every machine: all others round it get faster for a while. The list stays with the clock: when it breaks, everything is taken back - and more */
function hurry(a) {
  const f = a.f, run = a.run, L = f.d.fast ??= [], at = a.pt(0, 0, 1.5); let n = 0;
  run.foes.each(f.pos.x, f.pos.z, WIDE, g => {
    if (g === f || g.dead || g.boss || g.type === f.type) return; let q = L.find(e => e.g === g); g.quickT = run.time + LONG; a.fx.beam({ from: at, to: g.pos.clone().setY(g.pos.y + g.h * .5), w: .07, color: SAND, life: .45 });
    if (q) return; q = { g }; if (!g.quick0) { g.quick0 = g.haste; g.haste *= FAST; } if (g.big || n++ < 9) q.s = a.fx.aura({ follow: () => g.pos, r: g.r * 1.25, h: g.h * .55, color: SAND, life: 60 }); L.push(q);
  });
  if (!f.d.watch) { f.d.watch = true; const look = () => { let k = 0; for (const q of L) { if (q.g.dead || q.g.quickT <= run.time) back(q); else L[k++] = q; } L.length = k; if (k) run.after(.2, look); else f.d.watch = false; }; run.after(.2, look); }
  if (f.champ) return;
  f.aura = { stop() {
    for (const q of L) { back(q); if (q.g.dead) continue; run.fx.beam({ from: f.pos.clone().setY(f.pos.y + 1.5), to: q.g.pos.clone().setY(q.g.pos.y + q.g.h * .5), w: .1, color: '#8fb8ff', life: .5 }); if (run.host) run.foes.slow(q.g, .35, 3.5); }
    L.length = 0; const p = f.pos.clone(); p.y += 1.3; run.fx.shards({ at: p, n: 18, colors: [SAND, '#ff8f2e', '#7df0d8'], speed: 5, up: 5, size: .11, life: 1, glow: true }); run.fx.ring({ at: f.pos, r: WIDE * .7, color: '#8fb8ff', life: .7, kind: 'glow' }); run.sfx('time_slow', { at: f.pos, vol: .8 });
  } };
}
export default {
  id: 'sandclock', name: 'Sandclock', hp: 130, max: 1, speed: 1.9, r: .75, h: 2.6, mass: 3, cost: 6, xp: 9, size: 'm', fly: .01,
  colors: C,
  sfx: { hurt: 'hit_glass', die: 'shatter_l' },
  attacks: {
    hurry: { clip: 'hurry', dur: 2.5, range: 99, cd: 7, aim: 3.2, armor: true, at: [
      ...[.20, .42, .64].map((t, i) => [t, a => { a.sfx('tick', { vol: .8, pitch: 1 + i * .15 }); a.fx.hit({ at: a.pt(.55, -.25, 1.75), size: .45, color: SAND, kind: 'glass' }); }]),
      [.72, a => { a.sfx('e_time', { vol: .8 }); a.fx.swirl({ at: a.f.pos, r: 1.5, h: 2.6, color: SAND, life: 1.2 }); }],
      [.95, a => { a.sfx('bell', { vol: .55, pitch: 1.5 }); a.fx.ring({ at: a.f.pos, r: WIDE, color: SAND, life: .7, kind: 'glow' }); a.fx.light({ at: a.pt(0, 0, 1.6), color: SAND, power: 4, r: 9, life: .5 }); hurry(a); }],
      ...[1.14, 1.33, 1.52, 1.71].map((t, i) => [t, a => a.sfx('tick', { vol: .45, pitch: 1.5 + i * .1 })]), [1.95, a => { a.f.weakT = .5; a.f.weakX = 1.4; }]] },
    hours: { clip: 'hours', dur: 3, range: 10.5, cd: 5, aim: .8, armor: true, at: [
      [0, a => { a.w = a.warn({ line: 11, w: .9 }, FIRE[0], { hold: .8 }); a.sfx('e_warn', { vol: .5, pitch: 1.2 }); }], [.5, a => a.sfx('e_cast', { vol: .5, pitch: 1.2 })], [.72, a => { a.w = null; }],
      ...FIRE.map((t, i) => [t, a => { const from = a.pt(1.6, 0, 1.75); a.shoot({ from, to: a.pt(11.5, 0, .55), speed: 18, r: .4, dmg: 8, kb: 3, life: .62, color: SAND, model: tablet(a), spin: 16, onEnd: p => a.fx.hit({ at: p, size: .7, color: SAND, kind: 'stone' }) }); a.fx.hit({ at: from, size: .6, color: SAND, kind: 'light' }); a.sfx('e_shoot', { vol: .5, pitch: 1 + i * .09 }); a.sfx('tick', { vol: .5, pitch: 1 + i * .1 }); }]),
      [1.85, a => { a.f.weakT = .8; a.f.weakX = 1.5; }], [2.6, a => a.sfx('glint', { vol: .4 })]],
      tick(a, t, dt) { aim(a, t < .55 ? 2.6 : 0, dt); } },
    chime: { clip: 'chime', dur: 2.6, range: 2.5, cd: 4, aim: 3.2, armor: true, at: [
      [0, a => { a.warn({ circle: BELL }, .90); a.sfx('e_warn', { vol: .6, pitch: .9 }); }], [.2, a => a.sfx('chain', { vol: .4 })],
      [.90, a => { a.hurt({ circle: BELL }, 15, { kb: 10, up: 4, slow: .5 }); a.sfx('bell', { vol: 1, pitch: .8 }); a.sfx('clang', { vol: .4, pitch: .7 }); a.shake(.28, .3); for (const [r, s] of [[1.25, 0], [.9, .12], [.6, .24]]) a.after(s, () => a.fx.ring({ at: a.f.pos, r: BELL * r, color: SAND, life: .5, kind: 'glow' })); a.fx.boom?.({ at: a.pt(0, 0, 1.5), r: 1.1, color: SAND, color2: '#1fa9a4', life: .3 }); }],
      [1.10, a => { a.f.weakT = 1; a.f.weakX = 1.5; }]] },
  },
  think(f, dt, H) {
    const d = f.d, b = H.target(f); if (!b) { H.wander(f, .5); return; } const dist = H.dist(f); d.side ??= H.rand() < .5 ? -1 : 1; d.wait = (d.wait ?? 1.2 + H.rand()) - dt; if ((d.turn = (d.turn ?? 4) - dt) <= 0) { d.turn = 3 + H.rand() * 3; d.side = -d.side; }
    if (dist < 2.5 && H.tryAttack(f, 'chime')) { d.wait = 1; return; }
    if (d.wait <= 0) {
      if (H.near(f, WIDE - .5).some(g => g !== f && !g.dead) && H.tryAttack(f, 'hurry')) { d.wait = 1.2; return; }
      if (dist > 2.8 && dist < 10 && H.tryAttack(f, 'hours')) { d.wait = 1.6 + H.rand() * 1.4; return; }
    }
    H.chase(f, { stop: 8, keep: 5.5, strafe: d.side * .5, turn: 5 });
  },
};
