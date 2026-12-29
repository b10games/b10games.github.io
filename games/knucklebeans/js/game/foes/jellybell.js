// Jellybell: a lady of the court in a gown of glass, always behind the others. She rings, and up to four of them get a bubble: hardly anything gets through that. Break the bell and all her bubbles burst.
// If you come close she pulls herself together and lets go: a ring runs over the floor, jump over it.
const BUB = '#9ff6ff', FOAM = '#dcfff6', R0 = .9, R1 = 5.2, OUT = .9, RUN = .62;
/** `g` gets a bubble of jellybell `f` */
function bubble(a, f, g) {
  if (!g || g.dead || f.dead || g.champ || f.d.kept?.has(g)) return; if (a.host) { if (g.shieldHp > 0) return; g.shieldHp = 10 + g.max * .6; a.run.show('shieldOn', g.id); } else g.shieldHp = Math.max(g.shieldHp, 1);
  let q = null; q = a.fx.aura({ follow: () => { if (g.dead || !(g.shieldHp > 0)) q?.stop(); return g.pos; }, r: g.r * 1.5 + .15, h: g.h * 1.25, color: BUB, core: '#ffffff', life: 1e6 }); (f.d.kept ??= new Map()).set(g, q); a.fx.puff({ at: g.pos, n: 4, color: FOAM, size: .16, life: .7, up: 2, spread: g.r });
}
export default {
  id: 'jellybell', name: 'Jellybell', hp: 130, speed: 2.3, r: .7, h: 2.3, mass: 3, cost: 5, xp: 7, size: 'm', max: 3, fly: .01, accel: 3,
  colors: ['#ff3fae', '#ffc63a', '#fff0c8'],
  sfx: { hurt: 'hit_glass', die: 'jb_break' },
  sounds: {
    jb_ding: [.42, S => { S.bell(0, 1046, .9, 1.1); S.bell(.02, 1568, .4, .8); S.ping(0, 3136, .25, .3); }, { tonal: true }],
    jb_dong: [.42, S => { S.bell(0, 784, .9, 1.2); S.bell(.02, 1175, .4, .9); S.ping(0, 2352, .25, .3); }, { tonal: true }],
    jb_draw: [.3, S => { S.whoosh(0, .8, 240, 700, 1500, .7); for (let k = 0; k < 6; k++) S.tone({ t: .1 + k * .1, dur: .09, f: 420 + k * 90, to: 520 + k * 120, wave: 'tri', vol: .3 }); }],
    jb_break: [.55, S => { S.grains({ dur: .5, n: 22, lo: 1500, hi: 5200, kind: 'glass', vol: .9 }); S.bell(0, 523, .8, 1.3); S.bell(.05, 494, .5, 1.1); S.thump({ f: 160, to: 50, dur: .2 }); }],
  },
  attacks: {
    pulse: { clip: 'pulse', dur: 2, range: 4.2, cd: 2.4, aim: 3.2, armor: true, at: [
      [.02, a => { a.warn({ circle: R1 }, OUT - .02); a.sfx('jb_draw'); }],
      ...[.25, .45, .65].map(t => [t, a => a.fx.ring({ at: a.f.pos, r: 1.1, color: '#ff9ad6', life: .22, kind: 'glow' })]),
      [OUT, a => { a.once = new Set(); a.sfx('jb_dong', { pitch: .6 }); a.sfx('e_zap', { vol: .5 }); a.fx.ring({ at: a.f.pos, r: R1 + .3, color: '#ff5fc0', core: '#fff0c8', life: RUN * 1.15, kind: 'glow', h: .75 }); a.fx.puff({ at: a.pt(0, 0, .6), n: 8, color: FOAM, size: .2, life: .8, up: 1.6, spread: 1.2 }); }]],
      tick(a, t) { if (t < OUT || t > OUT + RUN) return; const r = R0 + (R1 - R0) * (t - OUT) / RUN; a.hurt({ ring: Math.max(0, r - .7), w: .8 }, 12, { kb: 6, y1: .7, once: a.once }); } },
    // not an attack: `st` goes back, so that it takes no turn away from the others
    bubble: { clip: 'bubble', dur: 2.1, armor: true, at: [
      [0, a => { a.f.st = 'idle'; a.sfx('jb_ding', { vol: .5 }); }],
      ...[.55, .85, 1.15, 1.45].map((t, i) => [t, a => { a.sfx(i % 2 ? 'jb_dong' : 'jb_ding'); a.fx.ring({ at: a.pt(0, 0, 1.4), r: 1.5, color: BUB, life: .35, kind: 'glow', flat: true }); const g = a.run.foes.get(a.data.to?.[i]); if (!g || g.dead) return; const p = a.pt(0, 0, 1.3), to = g.pos.clone(); to.y += g.h * .5; const d = Math.max(1, p.distanceTo(to)); a.shoot({ from: p, to, speed: d / .32, life: .32, dmg: 0, size: .3, color: BUB, through: true, onEnd: () => bubble(a, a.f, g) }); }])] },
  },
  onFall(f, run) { for (const [g, q] of f.d.kept || []) { q.stop(); if (g.dead || !(g.shieldHp > 0)) continue; if (run.host) run.show('shieldOff', g.id); g.shieldHp = 0; } },
  think(f, dt, H) {
    const d = f.d, b = H.target(f); if (!b) { H.wander(f, .6); return; } const r = H.dist(f); d.side ??= H.rand() < .5 ? -1 : 1; d.wait = (d.wait ?? 1 + H.rand()) - dt;
    if (d.wait <= 0 && r < 13 && H.ready(f, 'bubble')) {
      const L = H.near(f, 9).filter(g => g.type !== f.type && !g.champ && !(g.shieldHp > 0) && g.st !== 'spawn').sort((p, q) => q.def.cost - p.def.cost).slice(0, 4);
      if (L.length > 1 || L[0]?.def.cost > 3) { H.attack(f, 'bubble', { to: L.map(g => g.id) }); f.cds.bubble += 6 + H.rand() * 3; d.wait = 1 + H.rand(); return; } d.wait = .5;
    }
    if (d.wait <= 0 && H.tryAttack(f, 'pulse')) { d.wait = 1.2 + H.rand() * 1.4; d.side = -d.side; return; }
    H.chase(f, { stop: H.near(f, 8).length ? 4.6 : 2.4, keep: H.near(f, 8).length ? 3.4 : 0, strafe: d.side * .45, turn: 5 });
  },
};
