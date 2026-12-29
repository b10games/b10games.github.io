// Reefcrab: the brave cousin of the scuttler. Runs round you sideways, the plate always towards you. Then it stops and snaps its claw, and every snap sends bubbles - as long as it snaps, the plate is down.
import * as THREE from 'three';
const BUB = '#c8fbff', LEN = 7.4, SNAPS = [[.42, [-.44, 0, .44]], [.76, [-.22, .22]]]; let geo = null;
/** a bubble with eight flat sides, bright on one of them */
function bubble(a) {
  if (!geo) { geo = new THREE.OctahedronGeometry(.27, 1).toNonIndexed(); const n = geo.attributes.position.count, col = new Float32Array(n * 4), c = new THREE.Color(); for (let i = 0; i < n; i += 3) { const y = geo.attributes.position.getY(i); c.set(y > .14 ? '#ffffff' : y > -.05 ? '#9df2ff' : '#4fc4ee'); for (let j = 0; j < 3; j++) col.set([c.r, c.g, c.b, .4], (i + j) * 4); } geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.computeVertexNormals(); }
  return new THREE.Mesh(geo, a.run.mat);
}
const pop = p => at => p.fx.puff({ at, n: 4, color: BUB, size: .11, life: .3, up: .8, spread: .35 });
export default {
  id: 'reefcrab', like: 'scuttler', name: 'Reefcrab', hp: 32, speed: 4.2,
  colors: ['#f0368a', '#ffd93d', '#5a1f8a'],
  skin: [['#4257d6', '#f0368a'], ['#28318c', '#a01f6e'], ['#3cc3cf', '#ffd23f'], ['#22899f', '#d98a1f'], ['#ffeccb', '#fff3d6'], ['#fbf1dc', '#ffe04a'], ['#d8c6b4', '#e0a82e'], ['#5b2f7a', '#5a1f8a'], ['#b0286a', '#6a1fa0'], ['#d9b58c', '#ffd9a0'], ['#fffaf0', '#fffaf0'], ['#1f1a3a', '#2a1040'], ['#3df0e6', '#9dfff0']],
  sounds: {
    rc_snap: [.4, S => { S.click(0, 1, 4200); S.knock(0, 760, .8); S.tone({ t: .02, dur: .12, f: 320, to: 980, vol: .5 }); }],
    rc_run: [.18, S => { for (let k = 0; k < 6; k++) S.knock(k * .055, 520 + (k % 2) * 180, .6); }],
  },
  attacks: {
    // not an attack: `st` goes back, so that it takes no turn away from the others
    skitter: { clip: 'move', loop: true, fade: .06, dur: 1.15, turn: 1.4, armor: true, at: [[0, a => { a.clip('move', { fade: .06, speed: 1.5 }); a.guard(150, 1.15); a.f.st = 'idle'; a.hp = a.f.hp; a.sfx('rc_run'); }]],
      tick(a, t, dt) {
        const f = a.f, b = f.target; if (!a.host || !b) return; if (a.hp - f.hp > f.max * .12) { f.d.open = true; a.run_.stop(true); return; } a.hp = f.hp;
        const r = Math.hypot(b.pos.x - f.pos.x, b.pos.z - f.pos.z); a.dash(f.def.speed * 1.45 * dt, dt, f.yaw + f.d.side * (1.57 - Math.max(-.7, Math.min(1, (r - 4.4) * .4))));
      },
      end(a) { a.guard(0, 0); } },
    snap: { clip: 'snip', fade: .05, dur: 1.55, range: 7, min: 1.6, cd: .8, aim: .3, at: [
      ...SNAPS.map(([t, l], i) => [i ? .4 : .02, a => l.forEach(w => a.warn({ line: LEN, w: .62 }, t - (i ? .4 : .02), { yaw: a.f.yaw + w }))]),
      ...SNAPS.map(([t, l]) => [t, a => { a.sfx('rc_snap'); a.fx.puff({ at: a.pt(.9, 0, .6), n: 4, color: BUB, size: .13, life: .35, up: .6, spread: .4 }); for (const w of l) a.shoot({ from: a.pt(.6, 0, .62), yaw: a.f.yaw + w, speed: 8.2, r: .3, dmg: 6, kb: 3, life: LEN / 8.2, model: bubble(a), color: BUB, spin: 3, onEnd: pop(a) }); }])] },
  },
  think(f, dt, H) {
    const d = f.d, b = H.target(f), dist = H.dist(f); d.side ??= H.rand() < .5 ? -1 : 1; d.runs ??= 1 + H.rand() * 2 | 0;
    if (d.open) { d.open = false; d.blocks = 0; H.attack(f, 'break'); return; }
    if (!b || dist > 8) { H.chase(f, { stop: 5 }); return; }
    if (Math.abs(H.angle(f)) > .8) { H.face(f, b, 12); return; }
    if (d.runs <= 0 && H.tryAttack(f, dist < 2 ? 'snip' : dist < 3.2 && H.rand() < .4 ? 'bash' : 'snap')) { d.runs = 1 + H.rand() * 2.4 | 0; if (H.rand() < .5) d.side = -d.side; return; }
    d.runs--; H.attack(f, 'skitter');
  },
};
