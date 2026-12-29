// Dewweaver: a lady in white silk. Her thread catches you from far away and pulls you to her - and there the big twirl is waiting. One thread straight ahead, then two to the left and right of it: a step aside and a step back.
// Her nets do not hurt much, but they stick to the ground for a long time. After the threads her hands are empty: hit her then.
import * as THREE from 'three';
const SILK = ['#f4f0ff', '#ff8fbf', '#e84a90', '#58e6f0'], DEW = '#a8f4ff', PINK = '#ff8fbf', FAR = 9.5, NET = 2.6, SKIRT = 2.75, FAN = .36, V3 = THREE.Vector3; let geo = null;
/** a net of silk, flat: spokes and rings, seen from both sides */
function net(a) {
  if (!geo) {
    const pos = [], col = [], P = (r, i) => [Math.sin(i * Math.PI / 4) * r, 0, Math.cos(i * Math.PI / 4) * r], c = new THREE.Color(), strip = (A, B, C, D, hex) => { c.set(hex); for (const p of [A, B, C, C, B, D, A, C, B, C, D, B]) { pos.push(...p); col.push(c.r, c.g, c.b, .25); } };
    for (let i = 0; i < 8; i++) { const k = .022, q = [Math.cos(i * Math.PI / 4) * k, 0, -Math.sin(i * Math.PI / 4) * k], e = P(1, i); strip([q[0], 0, q[2]], [e[0] + q[0], 0, e[2] + q[2]], [-q[0], 0, -q[2]], [e[0] - q[0], 0, e[2] - q[2]], '#ffffff'); for (const r of [.34, .62, .9]) { const m = r - .05, s = (i + .5) * Math.PI / 4, u = [Math.sin(s) * r * .8, 0, Math.cos(s) * r * .8], v = [Math.sin(s) * m * .78, 0, Math.cos(s) * m * .78]; strip(P(r, i), u, P(m, i), v, r > .8 ? '#ffc2dc' : '#f4f0ff'); strip(u, P(r, i + 1), v, P(m, i + 1), r > .8 ? '#ffc2dc' : '#f4f0ff'); } }
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.computeVertexNormals();
  }
  return new THREE.Mesh(geo, a.run.mat);
}
function threads(a, dirs) {
  a.sfx('dw_thread'); a.once = new Set();
  for (const w of dirs) {
    const y = a.data.y + w, s = Math.sin(y), c = Math.cos(y), from = a.pt(.9, w, 1.5), to = new V3(a.f.pos.x + s * FAR, a.f.pos.y + .7, a.f.pos.z + c * FAR); a.hurt({ line: FAR, w: .95, yaw: y }, 8, { pull: true, kb: 13, up: 3, slow: .5, once: a.once });
    a.fx.beam({ from, to, w: .09, color: '#ffffff', core: '#ffffff', life: .34 }); for (let k = 2; k < FAR; k += 1.7) a.fx.hit({ at: new V3(from.x + s * k, from.y - .08 * k, from.z + c * k), size: .34, color: DEW, kind: 'light' });
  }
}
const cut = a => { if (a.net) { a.remove(a.net); a.net = null; } };
export default {
  id: 'dewweaver', like: 'frostweaver', name: 'Dewweaver', hp: 150,
  colors: SILK,
  skin: [['#2c3390', '#e8e2fa'], ['#4a5bd0', '#ffffff'], ['#171a4e', '#8a7cc8'], ['#eafff4', '#ff8fbf'], ['#2fc4bd', '#e84a90'], ['#1b5fa8', '#b02a78'], ['#fff0e4', '#ffe0ea'], ['#ffcb45', '#58e6f0'], ['#b9702a', '#1f90b0'], ['#d8fff6', '#d8fbff'], ['#b8fff2', '#a8f4ff'], ['#ff3f8e', '#ffd23f'], ['#c8fffa', '#a8f8ff'], ['#c02a63', '#c02a63']],
  sfx: { hurt: 'hit_soft', die: 'shatter_l' },
  sounds: {
    dw_thread: [.36, S => { S.pluck({ f: 880, dur: .5, vol: .7, bright: .8 }); S.pluck({ t: .05, f: 1318, dur: .5, vol: .5, bright: .7 }); S.whoosh(0, .18, 1500, 3400, 1200, .5); }, { tonal: true }],
    dw_drop: [.3, S => { S.tone({ dur: .09, f: 880, to: 1900 }); S.tone({ t: .09, dur: .08, f: 1400, to: 2600, vol: .5 }); }, { tonal: true }],
  },
  attacks: {
    needles: { clip: 'needles', dur: 3, range: 9, cd: 5.5, aim: .5, at: [
      [0, a => { a.data.y ??= a.f.yaw; a.f.yaw = a.data.y; a.warn({ line: FAR, w: .95 }, .84, { yaw: a.data.y }); a.sfx('dw_drop', { vol: .8 }); }],
      [.30, a => { a.sfx('dw_drop', { vol: .5, pitch: 1.3 }); a.fx.hit({ at: a.pt(0, 0, 2.9), size: .7, color: DEW, kind: 'light' }); }],
      [.70, a => { for (const w of [-FAN, FAN]) a.warn({ line: FAR, w: .95 }, .74, { yaw: a.data.y + w }); }],
      [.84, a => threads(a, [0])], [1.44, a => threads(a, [-FAN, FAN])],
      [1.62, a => { a.f.weakT = 1.1; a.f.weakX = 1.5; }]] },
    weave: { clip: 'weave', dur: 2.5, range: 11, cd: 6, aim: .5, at: [
      [0, a => { const d = a.data; if (d.x === undefined) { const p = a.f.target?.pos || a.pt(5); d.x = p.x; d.z = p.z; } a.to = new V3(d.x, a.ground(d.x, d.z), d.z); a.warn({ circle: NET }, 1.5, { at: a.to }); a.sfx('dw_drop', { vol: .8, pitch: .8 }); }],
      [1.10, a => { a.from = a.pt(1, 0, 1.2); a.net = a.add(net(a)); a.net.position.copy(a.from); a.sfx('swing_m', { pitch: 1.3 }); }],
      [1.5, a => {
        const at = a.to; cut(a); a.hurt({ circle: NET, at }, 10, { kb: 0, slow: .4 }); a.zone({ at, r: NET, life: 5.5, slow: .42, look: false }); a.fx.decal({ at, r: NET, kind: 'frost', color: '#ffffff', color2: '#ffb8d8', life: 5.5 }); a.fx.ring({ at, r: NET * 1.15, color: PINK, life: .4, kind: 'glow' });
        a.fx.shards({ at, n: 8, colors: ['#ffffff', DEW, PINK], speed: 3.4, up: 4, size: .1, life: .7 }); a.sfx('splash', { at, vol: .6, pitch: 1.3 }); a.f.weakT = .8; a.f.weakX = 1.5; }]],
      tick(a, t) { if (!a.net) return; const u = Math.min(1, (t - 1.10) / .4); a.net.position.lerpVectors(a.from, a.to, u); a.net.position.y += Math.sin(u * Math.PI) * 1.3 + .12; a.net.scale.setScalar(.5 + (NET - .5) * u); a.net.rotation.y = t * 7; }, end: cut },
    twirl: { clip: 'twirl', dur: 2.4, range: 2.6, cd: 3.4, aim: 3.2, armor: true, at: [
      [0, a => { a.warn({ circle: SKIRT }, .80); a.sfx('e_warn', { vol: .6, pitch: 1.4 }); }],
      [.76, a => { a.sfx('wind_s', { pitch: 1.3 }); a.sfx('swing_l', { pitch: 1.4 }); }],
      [.80, a => { a.hurt({ circle: SKIRT }, 14, { kb: 10, up: 4 }); for (const y of [0, 2.1, 4.2]) a.fx.slash({ at: a.pt(0, 0, .75), yaw: a.f.yaw + y, r: SKIRT, w: .8, from: 80, to: -80, color: PINK, core: '#ffffff', life: .4 }); a.fx.ring({ at: a.f.pos, r: SKIRT * 1.1, color: '#ffffff', life: .4, kind: 'glow' }); }],
      [1.0, a => a.fx.shards({ at: a.pt(0, 0, .8), n: 8, colors: SILK, speed: 5, up: 2, size: .1, life: .5 })],
      [1.46, a => { a.f.weakT = .95; a.f.weakX = 1.5; }]] },
  },
};
