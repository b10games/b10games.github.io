// Leafwing: a leaf that fell off its tree and did not want to land. Sways about like one, sails up and drops down on you.
// When it has had enough of that, it rolls itself up into a bud - and bursts: eight leaves, eight directions, and gaps between them. Hit the bud before it opens.
import * as THREE from 'three';
const LEAF = ['#d2f53a', '#fff27a', '#ff5a4a', '#3a1452'], LAND = 1.5, FLY = .56, N = 8, FAR = 6.5, two = v => Math.round(v * 100) / 100, tip = (a, side, up, back) => () => a.pt(-back, side, up); let geo = null;
/** one leaf, folded along its middle, seen from both sides */
function leaf(a) {
  if (!geo) {
    const P = [[0, .52, 0], [.23, .08, .07], [.1, -.3, .03], [0, -.46, 0], [-.1, -.3, .03], [-.23, .08, .07], [0, .05, -.05]], pos = [], col = [], c = new THREE.Color();
    for (let i = 0; i < 6; i++) for (const t of [[6, i, (i + 1) % 6], [6, (i + 1) % 6, i]]) { c.set(i % 5 ? '#e4ff62' : '#ffc23a'); for (const k of t) { pos.push(...P[k]); col.push(c.r, c.g, c.b, .25); } }
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.computeVertexNormals();
  }
  return new THREE.Mesh(geo, a.run.mat);
}
const quiet = a => { a.trails?.forEach(q => q.stop()); a.trails = null; };
export default {
  id: 'leafwing', like: 'glazewing', name: 'Leafwing', hp: 26, speed: 4.6,
  colors: LEAF,
  skin: [['#2a1a48', '#3a1452'], ['#4a2f7d', '#6a2a80'], ['#ff3d9a', '#d2f53a'], ['#8f1470', '#86c21e'], ['#ff6f8b', '#f0ff9a'], ['#ffb63a', '#ff5a4a'], ['#25c7b7', '#ffd23f'], ['#ffd9ee', '#fbffd8'], ['#ffe9ff', '#ffffff'], ['#ff74d8', '#fff27a']],
  sfx: { hurt: 'hit_soft', die: 'lw_burst' },
  sounds: {
    lw_flap: [.26, S => { for (let k = 0; k < 7; k++) S.noise({ t: k * .06, dur: .04, f: 780 + k * 70, q: .9, vol: .7 }); }],
    lw_burst: [.4, S => { S.knock(0, 480, .6); S.whoosh(0, .24, 700, 2800, 900, .8); for (let k = 0; k < 5; k++) S.noise({ t: .02 + k * .035, dur: .03, f: S.rand(2600, 5200), q: 1.3, vol: .5 }); }],
  },
  attacks: {
    swoop: { clip: 'swoop', dur: 2.2, range: 7, at: [
      [0, a => { const d = a.data; if (d.x === undefined) { const p = a.f.target?.pos || a.pt(4); d.x = p.x; d.z = p.z; } a.to = new THREE.Vector3(d.x, a.ground(d.x, d.z), d.z); a.f.yaw = Math.atan2(d.x - a.f.pos.x, d.z - a.f.pos.z); a.warn({ circle: LAND }, .6 + FLY, { at: a.to }); a.sfx('lw_flap', { vol: .8, pitch: 1.3 }); }],
      [.56, a => { a.sfx('wind_s', { vol: .6, pitch: 1.5 }); a.trails = [[.55, '#d2f53a', '#fbffd8'], [-.55, '#ff5a4a', '#fff27a']].map(([s, color, core]) => a.fx.trail({ base: tip(a, s, .62, .25), tip: tip(a, s, .92, .25), color, core, life: .3, width: 1 })); }],
      [.6, a => a.jump(Math.hypot(a.to.x - a.f.pos.x, a.to.z - a.f.pos.z), 2.3, FLY, Math.atan2(a.to.x - a.f.pos.x, a.to.z - a.f.pos.z))],
      [.6 + FLY, a => { quiet(a); a.hurt({ circle: LAND, at: a.to }, 9, { kb: 5, up: 2 }); a.sfx('lw_burst', { vol: .6 }); a.fx.ring({ at: a.to, r: LAND * 1.2, color: '#e8ffa0', life: .4, kind: 'dust' }); a.fx.shards({ at: a.pt(0, 0, .4), n: 7, colors: LEAF, speed: 3.6, up: 3, size: .13, life: .9 }); a.f.weakT = .85; a.f.weakX = 1.5; }]],
      end: quiet },
    // not an attack until it opens: `st` goes back, so that it takes no turn away from the others
    hang: { clip: 'hang', dur: 2.9, at: [
      [0, a => { a.f.st = 'idle'; a.data.y ??= a.f.yaw; a.sfx('lw_flap', { vol: .6 }); }],
      [.36, a => { a.f.weakT = 2; a.f.weakX = 1.6; }],
      [1.72, a => { for (let i = 0; i < N; i++) a.warn({ line: FAR, w: .62 }, .66, { yaw: a.data.y + i * Math.PI * 2 / N }); a.sfx('e_warn', { vol: .4, pitch: 1.6 }); }],
      [2.38, a => { a.sfx('lw_burst'); a.fx.ring({ at: a.f.pos, r: 1.6, color: '#d2f53a', life: .35, kind: 'glow' }); for (let i = 0; i < N; i++) { const y = a.data.y + i * Math.PI * 2 / N, s = Math.sin(y), c = Math.cos(y), p = a.pt(0, 0, 1); a.shoot({ from: new THREE.Vector3(p.x + s * .4, p.y, p.z + c * .4), to: new THREE.Vector3(p.x + s * FAR, p.y - .45, p.z + c * FAR), speed: 13, r: .3, dmg: 8, kb: 3, life: FAR / 13, model: leaf(a), color: '#d2f53a' }); } }]] },
  },
  think(f, dt, H) {
    const d = f.d, b = H.target(f); if (!b) { H.wander(f, .6); return; } const r = H.dist(f);
    if (d.wait === undefined) { d.wait = .5 + H.rand() * 2; d.n = 0; d.t = H.rand() * 6; } d.t += dt;
    if ((d.wait -= dt) <= 0 && r < 7) {
      if (d.n > 1 && r > 2.2) { d.n = 0; d.wait = 1 + H.rand(); H.attack(f, 'hang', { y: two(f.yaw) }); return; }
      const n = H.busy.get(b) || 0, v = b.vel || f.def, k = d.n % 2 ? .95 : .3; if (n < H.run.tokens) { H.busy.set(b, n + 1); d.n++; d.wait = .9 + H.rand() * 1.8; H.attack(f, 'swoop', { x: two(b.pos.x + (v.x || 0) * k), z: two(b.pos.z + (v.z || 0) * k) }); return; }
    }
    H.chase(f, { stop: 4.4, keep: 2.8, strafe: Math.sin(d.t * 2.1) * 1.3, speed: .7 + .3 * Math.abs(Math.cos(d.t * 2.1)) }); // sways from side to side
  },
};
