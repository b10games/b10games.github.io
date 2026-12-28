// Sporeling: dances round you in a ring with its friends, pulls its cap down and rams you - and then it is stuck in its own hat. Breaks into a cloud that makes everybody slow.
const CLOUD = '#c98bff', DUST = '#fff1d8';
export default {
  id: 'sporeling', name: 'Sporeling', hp: 24, speed: 4.6, r: .42, h: 1.05, mass: 1, cost: 1, xp: 1, size: 's',
  colors: ['#b13cf5', '#fff1d8', '#4b1766'],
  sfx: { hurt: 'hit_soft', die: 'sp_puff' },
  sounds: {
    sp_puff: [.42, S => { S.thump({ f: 320, to: 90, dur: .08 }); S.noise({ t: .012, dur: .3, f: 1900, to: 420, q: .6, vol: .7, a: .012 }); S.tone({ dur: .1, f: 420, to: 860, vol: .35 }); }],
    sp_pop: [.24, S => { S.tone({ dur: .17, f: 280, to: 760, wave: 'tri', vib: .12, rate: 26 }); S.click(.02, .5, 2200); }],
  },
  attacks: {
    butt: { clip: 'butt', dur: 1.42, range: 2.8, cd: 1.5, aim: .3, at: [
      [.02, a => a.warn({ line: 3.1, w: 1.15 }, .5)],
      [.46, a => { a.data.hit = new Set(); a.dash(2.4, .14); a.sfx('e_nip'); }],
      [.62, a => { a.f.weakT = .45; a.f.weakX = 1.5; a.fx.puff({ at: a.pt(.4, 0, .1), n: 5, color: DUST, size: .16, life: .45, up: 1.2, spread: .5 }); }],
      [1.07, a => a.sfx('sp_pop', { vol: .6 })]],
      tick(a, t) { if (t > .48 && t < .63) a.hurt({ circle: .64, ahead: .2 }, 7, { kb: 3.5, once: a.data.hit }); } },
  },
  /** every machine: a small cloud stays where it stood. Six at the most: a new one takes the place of the oldest */
  onFall(f, run) {
    if (run.killsNow > 6) return; const old = run.zones.filter(z => z.spores && !z.off), r = 1.15 * f.scale; if (old.length > 5) old[0].stop();
    const z = run.zone(f, { at: f.pos, r, life: 2, slow: .5, look: false }); z.spores = true; run.fx.decal({ at: z.at, r, kind: 'puddle', color: '#8a3fd0', color2: '#e6c2ff', life: 2 });
    for (const t of [0, .5, 1, 1.5]) run.after(t, () => { if (!z.off) run.fx.puff({ at: z.at, n: t ? 3 : 7, color: CLOUD, size: .32, life: .8, up: .7, spread: r * .8 }); });
  },
  think(f, dt, H) {
    const d = f.d; d.wait = (d.wait ?? .3 + H.rand() * 1.4) - dt * (H.near(f, 6).length > 2 ? 1 : .55);
    if (d.wait <= 0 && H.tryAttack(f, 'butt')) { d.wait = .8 + H.rand() * 1.6; return; }
    if (d.wait <= 0) H.chase(f, { stop: 1.9, strafe: .15 }); else H.chase(f, { stop: 3.5, keep: 2.4, strafe: Math.floor(H.run.time / 7) % 2 ? .95 : -.95 });
  },
};
