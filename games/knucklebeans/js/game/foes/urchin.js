// Urchin: a mine that can walk. Rolls up to your feet, stays there and swells - run! Then all its spines go off at once, and it stands there without any and is ashamed: hit it now.
import * as THREE from 'three';
const TIP = '#ffd23f', DUST = '#d8e8e4', BANG = 2.6, WAIT = 1.0, ROLL = .6; let geo = null;
/** one spine, dark at its foot, bright at its tip */
function spine(a) {
  if (!geo) { const P = [[.07, 0], [-.035, .06], [-.035, -.06]], pos = [], col = [], c = new THREE.Color(); for (let i = 0; i < 3; i++) { const [p, q] = [P[i], P[(i + 1) % 3]], f = (r, z, hex) => { pos.push(r[0] * (1 - z), r[1] * (1 - z), z * .8); c.set(hex); col.push(c.r, c.g, c.b, 1); }; f(p, 0, '#2a2f7a'); f(q, 0, '#2a2f7a'); f(p, .5, '#2a2f7a'); f(q, 0, '#2a2f7a'); f(q, .5, '#2a2f7a'); f(p, .5, '#2a2f7a'); f(p, .5, TIP); f(q, .5, TIP); f(q, 1, TIP); } geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.computeVertexNormals(); }
  return new THREE.Mesh(geo, a.run.mat);
}
const next = n => a => { a.f.d.next = a.run_.cutShort ? null : n; }, dust = (a, n) => a.fx.puff({ at: a.pt(-.4, 0, .1), n, color: DUST, size: .18, life: .45, up: 1, spread: .5 });
export default {
  id: 'urchin', like: 'burrgle', name: 'Urchin', hp: 28, speed: 2.7,
  colors: ['#2a2f7a', '#ffd23f', '#ff6a4a'],
  skin: [['#6a34a0', '#23286e'], ['#9250dc', '#3f4cc0'], ['#f8e6c8', '#ffd23f'], ['#2a1a40', '#12143a'], ['#f4c692', '#ffd0a8'], ['#241a3a', '#161a44'], ['#4a2a6e', '#3a2a6a'], ['#ff5aa8', '#ff6a4a'], ['#d92f86', '#d9402e'], ['#dd8f68', '#e07a5a'], ['#d8b4ff', '#8fb0ff'], ['#ffe76a', '#fff27a'], ['#ffb3a6', '#ffe9a0'], ['#ff8d85', '#ffb84a']],
  sounds: {
    ur_swell: [.3, S => { S.tone({ dur: .16, f: 190, to: 330, wave: 'saw', lp: 1100, vol: .7 }); S.noise({ dur: .12, f: 900, to: 1800, q: 1, vol: .3 }); }],
    ur_bang: [.52, S => { S.thump({ f: 240, to: 60, dur: .14 }); S.click(0, .9, 3400); for (let k = 0; k < 9; k++) S.tone({ t: .01 + k * .012, dur: .07, f: S.rand(1500, 3200), to: S.rand(700, 1300), wave: 'tri', vol: .28 }); }],
  },
  attacks: {
    curl: { clip: 'curl', dur: .7, cd: 2.6, at: [[0, a => { a.sfx('e_roll', { pitch: 1.4, vol: .5 }); a.warn({ line: a.data.m + .5, w: 1.1 }, .68); }], [.45, a => dust(a, 5)]], end: next('roll') },
    roll: { clip: 'roll', loop: true, fade: 0, dur: ROLL + .02, armor: true, at: [[0, a => { a.once = new Set(); a.dash(a.data.m, ROLL); a.sfx('e_roll', { pitch: 1.2 }); }], ...[.05, .13, .21, .29, .37, .45, .53].map((t, i) => [t, a => { a.hurt({ circle: .72 }, 6, { kb: 3, once: a.once }); if (i % 2) dust(a, 2); }])], end: next('swell') },
    swell: { clip: 'roll', loop: true, fade: 0, dur: WAIT + .06, armor: true, at: [
      [0, a => { a.clip('roll', { fade: 0, speed: 0 }); a.warn({ circle: BANG }, WAIT); }],
      ...[.08, .3, .5, .66, .79, .9].map((t, i) => [t, a => { a.f.sqv += 2.6 + i * .35; a.sfx('ur_swell', { pitch: .8 + i * .16, vol: .6 + i * .07 }); a.fx.ring({ at: a.f.pos, r: .8 + i * .1, color: TIP, life: .2, kind: 'glow' }); }]),
      [WAIT, a => {
        a.hurt({ circle: BANG }, 12, { kb: 8, up: 3 }); a.sfx('ur_bang'); a.shake(.2, .18); a.fx.ring({ at: a.f.pos, r: BANG, color: TIP, life: .35, kind: 'glow' }); a.fx.hit({ at: a.pt(0, 0, .6), size: 1.5, color: TIP, kind: 'light' });
        for (let i = 0; i < 12; i++) { const y = i * Math.PI / 6 + .2, k = i % 2 ? .1 : .5; a.shoot({ from: a.pt(0, 0, .55), dir: new THREE.Vector3(Math.sin(y), k, Math.cos(y)), speed: 10, dmg: 0, life: .24, model: spine(a), color: TIP, through: true, onEnd() {} }); }
      }]], end: next('uncurl') },
    uncurl: { clip: 'uncurl', fade: 0, dur: 1.5, armor: true, at: [[0, a => { a.f.weakT = 1.5; a.f.weakX = 1.7; }], [.2, a => a.sfx('boing', { vol: .5, pitch: .8 })]] },
  },
  think(f, dt, H) {
    const d = f.d, b = H.target(f), dist = H.dist(f); if (!b) { H.wander(f); return; }
    if (d.next) { const n = d.next; d.next = null; H.attack(f, n, { m: d.m }); return; }
    d.wait = (d.wait ?? .8 + H.rand() * 2.2) - dt;
    if (d.wait <= 0 && dist < 7.5 && dist > 1.6 && (H.busy.get(b) || 0) < H.run.tokens) {
      if (Math.abs(H.angle(f)) > .12) { H.face(f, b, 11); return; }
      H.busy.set(b, (H.busy.get(b) || 0) + 1); d.wait = 2.2 + H.rand() * 2.4; d.m = Math.round(Math.max(1, dist - .9) * 10) / 10; H.attack(f, 'curl', { m: d.m }); return;
    }
    H.chase(f, { stop: 4.6, keep: 2.8, strafe: (d.side ??= H.rand() < .5 ? -1 : 1) * .45 });
  },
};
