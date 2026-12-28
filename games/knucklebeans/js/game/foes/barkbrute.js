// Barkbrute: the old trunk that everything grows on. Where its fist lands, a ring of toadstools shoots up and goes off, one after the other, all the way round. The only quiet place is right beside its fist - and that is stuck.
import * as THREE from 'three';
const BARK = ['#2f4a58', '#f0e6c8', '#ffb02e'], DUST = '#d8d0b0', CAP = '#ffb02e', RING = 3.35, N = 9, POP = 1, V3 = THREE.Vector3; let geo = null;
/** a small toadstool: stem, a cap with two storeys */
function toadstool(a) {
  if (!geo) {
    const pos = [], col = [], c = new THREE.Color(), n = 6, L = [[.10, 0, '#f0e6c8', 1], [.08, .34, '#f0e6c8', 1], [.38, .3, '#ffd45a', 1], [.30, .46, '#ff8a2a', .25], [.16, .58, '#ffc23a', .25], [0, .66, '#ffc23a', .25]];
    for (let k = 0; k + 1 < L.length; k++) for (let i = 0; i < n; i++) { const P = (q, j) => { const w = (j + q * .5) / n * 6.2832; return [Math.sin(w) * L[q][0], L[q][1], Math.cos(w) * L[q][0]]; }; c.set(L[k][2]).multiplyScalar(i % 2 ? .86 : 1); for (const p of [P(k, i), P(k, i + 1), P(k + 1, i), P(k, i + 1), P(k + 1, i + 1), P(k + 1, i)]) { pos.push(...p); col.push(c.r, c.g, c.b, L[k][3]); } }
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.computeVertexNormals();
  }
  return new THREE.Mesh(geo, a.run.mat);
}
const clear = a => { a.caps?.forEach(q => a.remove(q.o)); a.caps = null; };
export default {
  id: 'barkbrute', like: 'grumpstump', name: 'Barkbrute', hp: 180, speed: 1.7,
  colors: BARK,
  skin: [['#8c545c', '#2f4a58'], ['#5b3550', '#182a3a'], ['#bd7a68', '#5a8088'], ['#ffdca2', '#f0e6c8'], ['#e2a365', '#c0a880'], ['#2a1730', '#101a2a'], ['#ff7a66', '#ffb02e'], ['#d94a55', '#ff7a1e'], ['#ffc84a', '#d8f05a'], ['#d99a55', '#8a6a5a'], ['#ffe76a', '#ffd04a'], ['#5a6484', '#5a6484'], ['#c9d3e6', '#c9d3e6'], ['#f6efe2', '#f6efe2']],
  sounds: { bb_pop: [.36, S => { S.thump({ f: 260, to: 70, dur: .11 }); S.tone({ dur: .11, f: 300, to: 940, vol: .45 }); S.noise({ t: .012, dur: .2, f: 1500, to: 320, q: .5, vol: .5, a: .01 }); }] },
  attacks: {
    slam: { clip: 'slam', dur: 2.5, range: 3.4, cd: 3.4, aim: .35, armor: true, at: [
      [.10, a => { a.warn({ circle: 1.8, ahead: 1.55 }, .9); a.sfx('e_warn', { pitch: .85 }); }],
      [.62, a => a.sfx('swing_l', { pitch: .75, vol: .6 })],
      [1.0, a => {
        const p = a.mid = a.pt(1.55); a.hurt({ circle: 1.8, ahead: 1.55 }, 20, { kb: 7, up: 4 }); a.sfx('e_slam', { pitch: .9 }); a.shake(.5, .3); a.f.weakX = 1.5; a.f.weakT = 1.3; a.pops = new Set();
        a.fx.ring({ at: p, r: RING, color: DUST, life: .5, kind: 'dust' }); a.fx.crack({ at: p, r: 2, color: '#182a3a', life: 3 }); a.fx.shards({ at: p, n: 12, colors: BARK, speed: 6, up: 6, size: .18, life: .9 });
        a.caps = Array.from({ length: N }, (_, i) => { const y = a.f.yaw + i * Math.PI * 2 / N, x = p.x + Math.sin(y) * RING, z = p.z + Math.cos(y) * RING, at = new V3(x, a.ground(x, z), z), o = a.add(toadstool(a)), t = .66 + i * .085; o.position.copy(at); o.scale.setScalar(.01); a.warn({ circle: POP }, t, { at }); return { o, at, t: 1 + t }; });
      }]],
      tick(a, t) {
        if (!a.caps) return; a.caps = a.caps.filter(q => {
          const u = t - q.t, g = Math.min(1, (t - 1) * 5); if (u < 0) { const k = 1 + Math.max(0, .3 + u) * 1.6 + Math.sin(t * 40) * .06 * g; q.o.scale.set(g * k, g * (1.15 - .15 * k), g * k); return true; }
          a.remove(q.o); a.hurt({ circle: POP, at: q.at }, 10, { kb: 5, up: 4, once: a.pops }); a.sfx('bb_pop', { at: q.at, vol: .7 }); a.fx.hit({ at: new V3(q.at.x, q.at.y + .5, q.at.z), size: 1.1, color: CAP, kind: 'light' }); a.fx.puff({ at: q.at, n: 5, color: '#ffd98a', size: .32, life: .6, up: 1.6, spread: .7 }); return false;
        });
      }, end: clear },
    sweep: { clip: 'sweep', dur: 1.9, range: 3.2, cd: 4.2, aim: 1.5, armor: true, at: [
      [.06, a => { a.warn({ arc: 200, r: 3.4 }, .76); a.sfx('e_warn', { pitch: 1.05 }); }],
      [.78, a => { a.sfx('swing_l', { pitch: .9 }); a.fx.slash({ at: a.pt(0, 0, .8), yaw: a.f.yaw, r: 3.4, w: 1, from: -100, to: 100, color: '#ffd98a', life: .24, kind: 'blunt' }); }],
      [.84, a => { a.hurt({ arc: 200, r: 3.4 }, 17, { kb: 11, up: 3 }); a.fx.puff({ at: a.pt(1.6, 0, .2), n: 8, color: DUST, size: .3, life: .5, up: 1, spread: 1.6 }); }]] },
    // three roots like the toes of a bird: stand between them
    roots: { clip: 'roots', dur: 2, range: 8.5, cd: 6, aim: .3, armor: true, at: [
      [.10, a => { for (const w of [-.62, 0, .62]) a.warn({ line: 8.6, w: 1.25 }, .84, { yaw: a.f.yaw + w }); a.sfx('e_warn', { pitch: .7 }); }],
      [.90, a => { a.shake(.25, .2); a.sfx('quake_s', { pitch: .9 }); for (const w of [-.62, 0, .62]) { const y = a.f.yaw + w; a.fx.spikes({ at: new V3(a.f.pos.x + Math.sin(y) * 1.2, a.f.pos.y, a.f.pos.z + Math.cos(y) * 1.2), yaw: y, len: 7.2, n: 7, h: 1.15, color: '#5a8088', life: 1, kind: 'wood' }); } }],
      ...[0, 1].map(i => [.95 + i * .13, a => { a.once ??= new Set(); for (const w of [-.62, 0, .62]) a.hurt({ line: i ? 8.6 : 4.4, w: 1.25, yaw: a.f.yaw + w }, 15, { kb: 4, up: 6, once: a.once }); }])] },
  },
  think(f, dt, H) {
    const d = f.d, dist = H.dist(f);
    if (dist < 3.4) { const l = d.last === 'slam' && H.rand() < .5 || Math.abs(H.angle(f)) > .9 ? ['sweep', 'slam'] : ['slam', 'sweep']; for (const n of l) if (H.tryAttack(f, n)) { d.last = n; return; } }
    else if (dist > 4 && dist < 8.4 && H.rand() < dt * 1.1 && H.tryAttack(f, 'roots')) { d.last = 'roots'; return; }
    H.chase(f, { stop: 1.9 });
  },
};
