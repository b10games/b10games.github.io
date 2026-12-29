// OLD GLOOM, Keeper of the Last Lamp: an anglerfish as long as a bus, with far too many teeth. He only wants company, but nobody ever stays.
// The trick: he swallows his lamp and it is dark. He hides under the floor, only the lamp on his rod looks out, and small jellies pretend to be lamps too. His swings slowly, theirs flicker.
// Whoever hits the right one makes him jump out howling (move `howl`): four seconds on his belly, and the light is on again. Nobody dares? Then he snaps from below.
// The host decides and sends; lamps, light on the floor, walking teeth and the pull of his breath are played on every machine.
import * as THREE from 'three';
import { assets } from '../../core/assets.js';
import { RAD, TAU, angle, clamp, damp, lerp, rng, smooth } from '../../core/util.js';
import { boom, rumble } from '../../audio/sounds.js';
import { follow, hostOf, inStep, mark, r2, seeThrough, spot, surge, surges } from './doodledoom.js';

const V3 = THREE.Vector3, [A, B, C, D] = Array.from({ length: 4 }, () => new V3()), M0 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), COL = new THREE.Color();
const AMBER = '#ffc04a', HOT = '#ffe9a6', BLUE = '#8fc4ff', SILT = ['#4a5f84', '#7f98b8', '#3a4a70'], SAND = '#9fb4d0', TEETH = ['#fbf3d8', '#cdbb88', '#e9dcae'], SKIN = ['#3d8f74', '#2b6b60', '#75418c', '#a466b0', '#f0e8b8'], WAVE = ['#5f7898', '#bcd4ee', '#3a4a70'];
const RIM = 17, thing = (a, n) => assets.obj('b_oldgloom_things', n, a.run.mat), yawTo = (p, q) => Math.atan2(q.x - p.x, q.z - p.z);
const lampAt = (b, o = new V3()) => b.bones.lure.localToWorld(o.set(0, .85, 0)), mouthAt = (b, o = new V3()) => b.bones.head.localToWorld(o.set(0, 3, 0)).add(b.bones.jaw.localToWorld(D.set(0, 3, 0))).multiplyScalar(.5);
function hint(a, id, text, sub, time = 2.4) { const T = a.f.data.told; if (T[id]) return; T[id] = true; a.run.announce(text, { sub, color: HOT, color2: AMBER, time }); }

// ---------- light and dark ----------
/** light that a lamp throws: on the floor (flat) or around it, cut into three steps like everything here */
function glow(flat) {
  const n = 18, pos = [], col = [], R = flat ? [[0, .3], [.36, .3], [.68, .15], [1, .055]] : [[0, .5], [.30, .5], [.56, .2], [1, .08]], p = (i, r) => { const w = i / n * TAU, k = r * (i % 2 ? 1 : flat ? .9 : .72); return flat ? [Math.sin(w) * k, 0, Math.cos(w) * k] : [Math.sin(w) * k, Math.cos(w) * k, 0]; };
  for (let j = 1; j < 4; j++) for (let i = 0; i < n; i++) { const a = p(i, R[j - 1][0]), b = p(i + 1, R[j - 1][0]), c = p(i, R[j][0]), d = p(i + 1, R[j][0]), v = R[j][1]; for (const t of j > 1 ? [[a, c, d], [a, d, b]] : [[a, c, d]]) { pos.push(...t.flat()); col.push(...Array(9).fill(v)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }), 24); m.frustumCulled = false; m.count = 0; m.renderOrder = 6; m.setColorAt(0, COL.set('#fff')); return m;
}
function shine(d, at, floor, r, color, k) { if (k < .02) return; COL.set(color).multiplyScalar(k); let i = d.disc.count; if (i < 24) { d.disc.setMatrixAt(i, M0.compose(A.set(at.x, floor + .08, at.z), Q0.identity(), B.set(r, 1, r))); d.disc.setColorAt(i, COL); d.disc.count++; } }
function halo(d, at, r, color, k, cam) { if (k < .02) return; const i = d.halo.count; if (i > 23) return; COL.set(color).multiplyScalar(k); d.halo.setMatrixAt(i, M0.compose(at, cam.quaternion, B.set(r, r, r))); d.halo.setColorAt(i, COL); d.halo.count++; }
/** one of the four lights of the game stays ours as long as we ask for it every frame */
function keep(run, i, at, color, r, power) { const e = run.fx.lights.all[i]; e.t = 0; e.life = 1e3; e.pow = power * 26; e.l.distance = r; e.l.color.set(color); e.l.matrix.setPosition(at.x, at.y, at.z); e.l.matrixWorld.copy(e.l.matrix); }
function dark(b, on, s = .5) { const d = b.data; if (d.dark === on) return; d.dark = on; b.run.world.mood(on ? 'og_dark' : b.phase > 1 && !b.dead ? 'og_dusk' : b.run.region, s); if (!on) for (const q of d.fakes) if (!q.end) q.end = .001; }
function lightTick(b, dt, a) {
  const d = b.data, run = a.run, T = run.clock, cam = run.cam?.camera || run.engine?.camera || run.app?.engine?.camera; d.k = damp(d.k, d.dark ? 1 : 0, d.dark ? 7 : 3, dt); d.disc.count = d.halo.count = 0;
  const inside = b.move?.def === MOVES.gulp && b.move.t > .98 || d.off < -8 || d.hid && !b.move, k = inside ? 0 : d.lamp ?? 1, at = lampAt(b, C), y = a.ground(at.x, at.z);
  if (cam) { halo(d, at, 1.5 + .5 * d.k, AMBER, k * (.45 + .5 * d.k), cam); for (const q of d.fakes) if (q.lit) halo(d, q.c, (1.5 + .5 * d.k) * q.s, AMBER, .45 + .5 * d.k, cam); }
  shine(d, at, y, 4.6, AMBER, k * d.k * clamp(1.3 - (at.y - y) / 9)); for (const q of d.fakes) if (q.lit) shine(d, q.c, q.at.y, 4.2 * q.s, AMBER, d.k);
  for (const q of run.beans.values()) if (q.act !== 'out') { shine(d, q.pos, a.ground(q.pos.x, q.pos.z), 3.4, q.local ? '#ffe6c0' : '#bfe0ff', d.k * .75); }
  for (const m of [d.disc, d.halo]) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; m.visible = m.count > 0; }
  if (d.k > .03) { const p = run.me.pos; keep(run, 0, A.set(p.x, p.y + 2.3, p.z), '#ffe2bc', 9, .85 * d.k); keep(run, 1, at, AMBER, 15, 1.5 * d.k * k); d.held = true; } else if (d.held) { d.held = false; for (const i of [0, 1]) run.fx.lights.all[i].life = 0; }
}

// ---------- the lamps that are not his ----------
/** all lamps, the right one too, wander on the same kind of way through the arena */
const way = (d, i, t, o = new V3()) => { const s = d.seed + i * 2.399, w = s + (i % 2 ? .26 : -.26) * t, r = 8.6 + 3.6 * Math.sin(t * .42 + s * 3); return o.set(d.home.x + Math.sin(w) * r, d.home.y, d.home.z + Math.cos(w) * r); };
function lure(b, a, m) {
  const d = b.data; for (const q of d.fakes) drop(b, a, q); d.fakes = []; d.seed = m.s; d.slot = m.k; d.since = 0;
  for (let i = 0; i <= m.n; i++) if (i !== m.k) { const q = { i, o: a.add(thing(a, 'jelly')), at: new V3(), c: new V3(), p: i * 1.7 + m.s, t: 0, s: 1, lit: false }; q.T = { id: 'jelly' + i, pos: q.at, r: .8, h: 3, hit: () => { if (!q.pop && !q.end) a.send('swell', i); } }; b.targets.push(q.T); d.fakes.push(q); }
}
function drop(b, a, q) { a.remove(q.o); const i = b.targets.indexOf(q.T); if (i >= 0) b.targets.splice(i, 1); q.lit = false; q.gone = true; }
function fakeTick(b, dt, a) {
  const d = b.data, T = a.run.clock, me = a.run.me; d.since += dt;
  d.fakes = d.fakes.filter(q => {
    if (q.gone) return false; q.t += dt; if (q.end) { q.end += dt; if (q.end > .5) { drop(b, a, q); return false; } } if (!q.pop) way(d, q.i, d.since, q.at);
    const up = smooth(q.t / .9), beat = Math.sin(T * 3.1 + q.p); q.s = (q.pop ? 1 + .75 * smooth((q.t - q.pop) / .7) + .06 * Math.sin(T * 60) : 1 + .05 * beat) * (q.end ? 1 - q.end / .5 : 1); q.o.position.set(q.at.x, q.at.y + lerp(-1, 2.35, up) + .22 * beat, q.at.z); q.o.scale.set(q.s * (1 + .07 * beat), q.s * (1 - .09 * beat), q.s * (1 + .07 * beat)); q.o.rotation.y = q.p + T * .5; q.c.copy(q.o.position).y -= .75 * q.s;
    const h = Math.sin(Math.floor(T * 11 + q.p * 7) * 91.7) * 43758.5; q.lit = q.pop ? Math.sin(T * 50) > -.4 : up > .3 && h - Math.floor(h) > .24; q.o.visible = q.lit || !d.dark;
    if (!q.pop && !q.end && q.t > 1 && me && !me.dead && !q.sent && Math.hypot(me.pos.x - q.at.x, me.pos.z - q.at.z) < 1.9) { q.sent = true; a.send('swell', q.i); }
    if (q.pop && q.t > q.pop + .8) { a.sfx('og_pop', { at: q.at }); a.hurt({ circle: 2.6 }, 12, { at: q.at, kb: 6, up: 4, slow: .6 }); a.fx.ring({ at: q.at, r: 3, color: AMBER, kind: 'glow', life: .4 }); a.fx.shards({ at: q.c, n: 10, colors: [AMBER, HOT, SKIN[3]], speed: 7, up: 4, size: .16, life: .7, glow: true }); a.fx.boom({ at: q.c, r: 1.5, kind: 'light', color: AMBER, color2: HOT, life: .35 }); drop(b, a, q); return false; } return true;
  });
}

// ---------- the floor, the mouth ----------
function under(b, on) { b.ghosted = on; b.solid = !on; b.free = on; if (!on) { b.run.world.push(b.pos, 1.6); b.pos.y = b.run.world.groundY(b.pos.x, b.pos.z); } }
function splash(a, at, r, n = 1) { a.fx.ring({ at, r: r * 1.5, color: SAND, kind: 'dust', life: .55 }); a.fx.puff({ at, n: 14 * n, color: SAND, size: .7, up: 2.4, spread: r * .7, life: .9 }); a.fx.shards({ at, n: 16 * n, colors: SILT, speed: 6 + r, up: 9, size: .24, life: 1.1, r: r * .6 }); a.fx.crack({ at, r: r * 1.1, color: '#24344f', life: 1.8 }); }
/** caught! the bean rides in his mouth, until he has tasted it */
function eat(a, o) { if (!a.hurt(...o)) return; a.my.got = a.run.me; a.my.got.stopMove(true); a.send('ate', a.my.got.id); }
function hold(a, dt) { const q = a.my.got; if (!q) return; if (q.dead || q.act === 'down') { a.my.got = null; return; } const p = mouthAt(a.f, A); q.pos.set(p.x, Math.max(a.ground(p.x, p.z), p.y - .7), p.z); q.air = true; q.vy = 0; q.inv = Math.max(q.inv, .6); if (q.act === 'knock') q.actT = Math.max(q.actT, .2); }
function spit(a, m = 9) { const q = a.my?.got; if (!q) return; a.my.got = null; const s = Math.sin(a.f.yaw), c = Math.cos(a.f.yaw), y = a.ground(q.pos.x, q.pos.z); q.pos.y = Math.max(y + .3, q.pos.y); a.run.world.push(q.pos, .5); q.shove(s, c, m, .6); q.leap(6.5); q.inv = Math.max(q.inv, 1.2); }
/** the way from one side of the arena through a point to the other side */
function lane(b, x, z, w) { const h = b.data.home, dx = Math.sin(w), dz = Math.cos(w), px = x - h.x, pz = z - h.z, k = px * dx + pz * dz, s = Math.sqrt(Math.max(9, RIM * RIM - (px * px + pz * pz - k * k))); return { x: r2(x + dx * (-k - s)), z: r2(z + dz * (-k - s)), w: r2(w), l: r2(2 * s) }; }
const tired = (from, to, k = 1.4) => [[from, a => { a.f.weakAll = k; }], [to, a => { a.f.weakAll = 1; }]], rested = a => { a.f.weakAll = 1; };
/** a set of teeth hops over the floor */
function denture(a, yaw, v) { const g = new THREE.Group(), u = thing(a, 'jaw_up'), l = thing(a, 'jaw_low'); g.add(u, l); g.rotation.y = yaw; const p = a.pt(4.6); g.position.copy(p); a.add(g); a.f.data.bites.push({ g, u, l, p, x: Math.sin(yaw), z: Math.cos(yaw), v, t: 0, q: a.rand() * 3, once: new Set() }); }
function biteTick(b, dt, a) {
  const d = b.data; d.bites = d.bites.filter(q => {
    q.t += dt; const j = Math.abs(Math.sin(q.t * 9 + q.q)), end = q.t - 2.05; q.p.x += q.x * q.v * dt; q.p.z += q.z * q.v * dt; q.p.y = a.ground(q.p.x, q.p.z); q.g.position.set(q.p.x, q.p.y + .52 + .75 * j, q.p.z); q.u.rotation.x = -.55 * j; q.l.rotation.x = .55 * j; if (j < .16 && !q.shut) { q.shut = true; a.sfx('og_clack', { at: q.p, vol: .35, pitch: .9 + .1 * q.q }); a.fx.puff({ at: q.p, n: 2, color: SAND, size: .25, up: .6, spread: .4, life: .4 }); } else if (j > .5) q.shut = false;
    a.hurt({ circle: .72 }, 13, { at: q.p, kb: 4, y1: 1.15, once: q.once }); if (end < 0 && !b.dead) return true; a.fx.shards({ at: q.g.position, n: 7, colors: [...TEETH, '#b04a7c'], speed: 5, up: 4, size: .16, life: .7 }); a.sfx('og_clack', { at: q.p, vol: .5, pitch: .7 }); a.remove(q.g); return false;
  });
}

const MOVES = {
  // ---------- with the light on ----------
  // he leans back, and SNAP. Step aside. Afterwards he chews on nothing
  bite: { clip: 'bite', dur: 2.9, cd: 2.5, at: [[.02, a => { a.sfx('og_creak'); mark(a, { circle: 3.3, ahead: 6.8 }, .98, { lock: .3 }); }], [.92, a => a.dash(2.2, .13, a.f.yaw)], [1.03, a => { const p = a.pt(4.6); a.sfx('og_snap'); a.shake(.45, .25); a.hurt({ circle: 3.3, ahead: 4.6 }, 21, { kb: 9, up: 5 }); splash(a, p, 2.6, .6); a.fx.hit({ at: a.pt(4.8, 0, 1.6), size: 2.2, kind: 'blunt' }); }], ...[1.5, 1.82, 2.14].map(t => [t, a => a.sfx('og_chew', { vol: .7 })]), ...tired(1.2, 2.7, 1.25)], tick: (a, t, dt) => follow(a, dt, [[0, .66]], 5), end: rested },
  // once around, the tail low over the floor: jump!
  sweep: { clip: 'sweep', dur: 2.8, cd: 6, at: [[.02, a => { a.my = { once: new Set() }; a.sfx('og_creak', { pitch: 1.2 }); a.warn({ circle: 8.8, r: 8.8 }, .84); hint(a, 'tail', 'JUMP!', 'over his tail'); }], [.8, a => { a.sfx('og_tail'); a.my.on = true; }], [1.5, a => { a.my.on = false; if (a.host && a.data.n > 1) a.f.data.then = ['sweep', { n: a.data.n - 1 }]; }], ...tired(1.7, 2.7)],
    tick(a, t, dt) { const m = a.my; if (!m?.on) return; const b = a.f, w = yawTo(b.pos, b.bones.tail3.getWorldPosition(A)); if (m.w !== undefined) { const x = angle(w - m.w), n = Math.ceil(Math.abs(x) / .14); for (let i = 1; i <= n; i++) a.hurt({ arc: 12, r: 8.8, r0: 2.4 }, 17, { yaw: m.w + x * i / n, y1: 1, kb: 8, up: 5, once: m.once }); const p = b.bones.tail3.localToWorld(A.set(0, 1.4, 0)).clone(); p.y = a.ground(p.x, p.z) + .1; a.fx.puff({ at: p, n: 3, color: SAND, size: .5, up: 1.2, spread: .7, life: .6 }); if (n > 1) a.fx.shards({ at: p, n: 2, colors: SILT, speed: 6, up: 4, size: .18, life: .7 }); } m.w = w; }, end: rested },
  // a deep breath: everything flies into his mouth. Run away from it, or be behind him
  suck: { clip: 'suck', dur: 5.2, cd: 13, at: [[.02, a => { a.my = {}; a.sfx('og_creak', { pitch: .8 }); mark(a, { arc: 110, r: 15 }, .9, { color: BLUE, lock: .1 }); hint(a, 'suck', 'RUN AWAY!', 'or get behind him'); }], [.9, a => { a.my.on = true; a.sfx('og_suck'); a.warn({ circle: 2.9, ahead: 5 }, 2.2); }], [3.06, a => { a.my.on = false; a.sfx('og_snap'); a.shake(.4, .25); eat(a, [{ circle: 2.9, ahead: 5 }, 19, { stun: 1.4, kb: 0 }]); }], ...[3.3, 3.6, 3.9].map(t => [t, a => a.sfx('og_chew')]),
    [4.28, a => { a.sfx('og_spit'); if (a.my.got || a.f.data.ate) a.fx.num({ at: a.pt(4, 0, 4.6), text: 'YUCK!', kind: 'info' }); a.f.data.ate = null; spit(a); a.fx.puff({ at: mouthAt(a.f, A), n: 12, color: '#bfe0ff', size: .4, spread: .6, dir: B.set(Math.sin(a.f.yaw), .1, Math.cos(a.f.yaw)), speed: 9, life: .6 }); }], ...tired(3.2, 5.0)],
    tick(a, t, dt) {
      const m = a.my, b = a.f; follow(a, dt, [[0, .8], [.9, 2.9]], t < .9 ? 4 : .55); if (!m?.on) return; const p = a.pt(4.4), q = a.run.me, x = p.x - q.pos.x, z = p.z - q.pos.z, l = Math.hypot(x, z), w = Math.abs(angle(Math.atan2(-x, -z) - b.yaw)); if (l < 15 && l > .6 && (w < 62 * RAD || l < 2) && !q.dead) { const v = lerp(5.3, 3.3, l / 15); q.pull = { x: x / l * v, z: z / l * v }; }
      if ((m.dT = (m.dT || 0) - dt) < 0) { m.dT = .035; const e = b.yaw + (Math.random() - .5) * 1.9, r = 6 + Math.random() * 8, at = new V3(p.x + Math.sin(e) * r, p.y + .2 + Math.random() * 2.4, p.z + Math.cos(e) * r), dir = mouthAt(b, new V3()).sub(at); a.fx.puff({ at, n: 1, color: Math.random() < .5 ? SAND : BLUE, size: .22, spread: .1, dir, speed: 15, up: 0, life: .55 }); if (Math.random() < .35) a.fx.shards({ at, n: 1, colors: SILT, dir, spread: .05, speed: 14, up: 1, size: .16, life: .55, grav: 1 }); }
    }, end(a) { spit(a); rested(a); } },
  // the lamp burns white. Turn your back! He himself peeps, every single time
  flash: { clip: 'flash', dur: 3.7, cd: 12, at: [[.02, a => { a.sfx('og_charge'); a.warn({ circle: 12, r: 12 }, 1.46, { color: '#ffb52e' }); hint(a, 'flash', 'LOOK AWAY!', 'Turn your back to the lamp'); a.fx.num({ at: a.pt(3, 0, 7), text: 'LOOK AWAY!', kind: 'info' }); }], [1.5, a => {
    const b = a.f, q = a.run.me, at = lampAt(b), x = at.x - q.pos.x, z = at.z - q.pos.z, l = Math.hypot(x, z) || 1; b.data.lamp = 1.6; a.sfx('og_flash'); a.shake(.35, .3); a.fx.light({ at, color: '#fff6da', r: 32, power: 6, life: .8 }); a.fx.boom({ at, r: 4, kind: 'light', color: HOT, color2: '#ffffff', life: .45 }); a.fx.ring({ at: a.pt(), r: 12, color: HOT, kind: 'glow', life: .5 }); if (q.dead) return;
    if ((x * Math.sin(q.yaw) + z * Math.cos(q.yaw)) / l > .15) a.hurt({ circle: 12 }, 11, { stun: 1.5, kb: 2, up: 2, y1: 5 }); else if (l < 14) a.fx.num({ at: A.copy(q.pos).setY(q.pos.y + 2.2), text: 'phew!', kind: 'info' }); }], [1.9, a => { a.sfx('og_dizzy'); a.f.data.lamp = 1; }], ...tired(1.7, 3.4, 1.5)], tick(a, t, dt) { follow(a, dt, [[0, 1.2]], 3); if (t < 1.5) a.f.data.lamp = 1 + .8 * smooth(t / 1.5) * (.8 + .2 * Math.sin(t * 40)); }, end(a) { a.f.data.lamp = 1; rested(a); } },
  // three coughs, and his spare teeth walk off on their own. Stand between them, or jump
  teeth: { clip: 'teeth', dur: 3.9, cd: 10, at: [[.1, a => a.sfx('og_chew')], ...[1.0, 1.8, 2.6].flatMap((T, k) => [[T - .55, a => { a.sfx('og_cough', { pitch: 1.15 + k * .05, vol: .6 }); for (const y of teethOf(a, k)) a.warn({ line: 15, w: 1.35, ahead: 4 }, .55, { yaw: y }); }], [T, a => { a.sfx('og_cough', { pitch: 1 + k * .05 }); a.shake(.2, .15); a.fx.puff({ at: mouthAt(a.f, A), n: 6, color: '#bfe0ff', size: .35, spread: .7, life: .5 }); for (const y of teethOf(a, k)) denture(a, y, 7.6); }]]), ...tired(2.8, 3.8)], tick(a, t, dt) { if (a.host && t < 2.6) a.f.yaw += angle(a.data.y - a.f.yaw) * (1 - Math.exp(-9 * dt)); }, end: rested },
  // down the throat: from one side to the other, mouth open. He starts where the line starts
  charge: { clip: 'charge', loop: true, dur: 3.5, cd: 7, at: [[0, a => { const b = a.f; a.my = { hid: b.data.hid, once: new Set() }; b.data.hid = false; under(b, true); if (!a.my.hid) { a.sfx('og_dive'); splash(a, a.pt(), 3); } hint(a, 'charge', 'HERE HE COMES!', 'Off the line!'); }],
    [.55, a => { const b = a.f, q = a.data; b.pos.set(q.x, a.ground(q.x, q.z), q.z); b.yaw = q.w; a.my.here = true; splash(a, a.pt(), 3); a.sfx('og_burst', { vol: .8 }); a.warn({ line: q.l + 3, w: 5.6 }, 1.25, { at: a.pt(), yaw: q.w }); }], [.9, a => a.sfx('og_creak', { pitch: .7 })], [1.8, a => { b0(a, false); a.f.free = true; a.f.solid = false; a.sfx('og_rush'); a.shake(.4, 1); a.dash(a.data.l, 1.25, a.data.w); a.my.on = true; }],
    [3.08, a => { a.my.on = false; a.sfx('og_snap'); a.shake(.5, .3); splash(a, a.pt(3), 2.5, .7); }], [3.3, a => { spit(a, 7); under(a.f, false); if (a.host) a.f.data.then = a.data.n > 1 && a.f.data.beans?.length ? ['charge', { ...lane(a.f, ...a.f.data.next(), a.data.w + Math.PI + (a.rand() - .5) * 1.6), n: a.data.n - 1 }] : ['choke']; }]],
    tick(a, t, dt) { const m = a.my, b = a.f; if (!m) return; b.data.off = t < .55 ? (m.hid ? -9.6 : -9.6 * smooth(t / .5)) : -9.6 * (1 - smooth((t - .55) / .55)); if (!m.on) return; if (!m.got) eat(a, [{ circle: 2.5, ahead: 2.2 }, 23, { stun: 1.2, kb: 0, once: m.once }]); if ((m.dT = (m.dT || 0) - dt) < 0) { m.dT = .05; const p = a.pt(2.5); a.fx.puff({ at: p, n: 4, color: SAND, size: .7, up: 1.6, spread: 2, life: .7 }); a.fx.shards({ at: p, n: 4, colors: SILT, speed: 8, up: 6, size: .2, life: .8, r: 1.6 }); } }, end(a) { spit(a); a.f.data.off = 0; under(a.f, false); } },
  choke: { clip: 'choke', dur: 2.9, cd: 0, at: [...[.42, 1.12, 1.82].map((t, i) => [t, a => { a.sfx('og_cough', { pitch: .95 + i * .06 }); a.fx.puff({ at: mouthAt(a.f, A), n: 6, color: '#bfe0ff', size: .35, spread: .7, life: .6 }); }]), ...tired(.02, 2.7, 1.45)], end: rested },

  // ---------- lights out ----------
  gulp: { clip: 'gulp', dur: 2.5, cd: 0, at: [[.05, a => a.sfx('og_creak')], [1.02, a => { a.sfx('og_gulp'); a.sfx('og_dark'); dark(a.f, true, .3); }], [1.2, a => hint(a, 'dark', 'LIGHTS OUT!', 'Hit the lamp that swings. The others flicker', 3.4)], [1.72, a => { a.sfx('og_dive'); splash(a, a.pt(), 3.2); a.f.ghosted = true; a.f.solid = false; }], [2.46, a => { under(a.f, true); a.f.data.hid = true; }]] },
  dive: { clip: 'dive', dur: 1.3, cd: 0, at: [[.1, a => a.sfx('og_creak', { vol: .5 })], [.62, a => { a.sfx('og_dive'); splash(a, a.pt(), 3.2); a.f.ghosted = true; a.f.solid = false; }], [1.26, a => { under(a.f, true); a.f.data.hid = true; }]] },
  // only the lamp looks out of the floor; it wanders with the others, then it comes to you
  lurk: { clip: 'under', loop: true, dur: 9, cd: 0, at: [[0, a => { a.my = {}; if (a.data.n !== undefined) lure(a.f, a, a.data); a.f.data.hunt = false; }], [.5, a => a.sfx('og_lull')], [3.6, a => a.sfx('og_lull', { pitch: .94 })], [6.7, a => a.sfx('og_lull', { pitch: .88 })]],
    tick(a, t, dt) {
      const b = a.f, d = b.data; d.off = -3.4 * (1 - smooth(t / .9)); d.found = d.found || { id: 'lamp', pos: new V3(), r: .85, h: 3, hit: () => { if (d.hid && t > .5) a.send('lamp', 0); } }; if (!b.targets.includes(d.found)) b.targets.push(d.found); d.found.pos.copy(b.pos); if (!a.host) return;
      const q = b.target && !b.target.dead ? b.target : d.beans[0], T = a.data.hunt; if (t < T) { way(d, d.slot, d.since, A); if (t < dt * 2) b.pos.set(A.x, d.home.y, A.z); else { b.pos.x = damp(b.pos.x, A.x, 5, dt); b.pos.z = damp(b.pos.z, A.z, 5, dt); } }
      else if (q) { const x = q.pos.x - b.pos.x, z = q.pos.z - b.pos.z, l = Math.hypot(x, z) || 1, v = Math.min(l, (3.1 + b.phase * .4) * dt); b.pos.x += x / l * v; b.pos.z += z / l * v; if (l < 1.5 || t > T + 4.2) { d.then = ['snap', { last: a.data.last }]; hostOf(a).attack(b, ...d.then); d.then = null; } } b.pos.y = d.home.y;
    }, end: a => unhook(a.f) },
  // SNAP, from below
  snap: { clip: 'snap', dur: 4.9, cd: 0, fade: .05, at: [[0, a => { a.sfx('og_creak', { pitch: 1.3 }); a.sfx('boss_warn', { vol: .6 }); a.warn({ circle: 3.8 }, 1.06, { at: a.pt() }); }], [1.04, a => { a.sfx('og_burst'); under(a.f, false); a.f.data.hid = false; splash(a, a.pt(), 3.6); a.shake(.6, .35); a.hurt({ circle: 3.8 }, 24, { kb: 9, up: 9, y1: 4 }); }], [1.18, a => a.sfx('og_snap')], [2.2, a => { a.sfx('og_thud'); a.shake(.45, .3); splash(a, a.pt(0), 3.4, .6); if (a.f.phase > 0) surge(a, a.pt(), { r: 3, max: 14, v: 10, h: 1.05, dmg: 13, cols: WAVE }); }], ...tired(1.2, 4.2, 1.35), [2.9, a => a.sfx('og_dizzy', { vol: .7 })], [4.1, a => { if (a.data.last) { a.sfx('og_sigh'); a.sfx('og_light'); dark(a.f, false, .8); } }]], end: rested },
  // found! out he comes
  howl: { clip: 'howl', dur: 2.2, cd: 0, fade: .04, at: [[0, a => { const b = a.f; under(b, false); b.data.hid = false; b.weakAll = 1.5; a.sfx('og_howl'); a.sfx('og_burst'); splash(a, a.pt(), 3.4); a.shake(.6, .5); a.fx.num({ at: a.pt(0, 0, 5.5), text: 'OWWW!', kind: 'info' }); }], [.3, a => { a.sfx('og_light'); dark(a.f, false, .5); a.fx.light({ at: a.pt(0, 0, 4), color: HOT, r: 30, power: 4, life: 1 }); a.fx.ring({ at: a.pt(), r: 14, color: AMBER, kind: 'glow', life: .7 }); }], [1.22, a => { a.sfx('og_thud'); a.shake(.5, .3); splash(a, a.pt(), 3.4, .7); }], [2.05, a => { if (a.host) { a.f.data.plan = []; hostOf(a).stun(a.f, 4); } }]], end: rested },

  // ---------- new phases ----------
  rage: { clip: 'rage', dur: 2.6, cd: 99, at: [[.1, a => a.sfx('og_creak')], [.8, a => { const b = a.f; a.sfx('og_roar'); a.shake(.7, .8); a.fx.ring({ at: a.pt(), r: 10, color: BLUE, kind: 'glow', life: .7 }); a.fx.puff({ at: mouthAt(b, A), n: 16, color: '#bfe0ff', size: .6, spread: 1, dir: B.set(Math.sin(b.yaw), .1, Math.cos(b.yaw)), speed: 12, life: .8 }); }], [1.0, a => { const b = a.f, d = b.data; if (d.mast) return; d.mast = true; const p = b.bones.mast.localToWorld(new V3(0, 1.4, 0)); a.sfx('og_mast'); a.fx.shards({ at: p, n: 20, colors: ['#9a6d4c', '#5f4034', '#efe6cf', '#4fb3a4'], speed: 8, up: 7, size: .3, life: 1.6 }); }], [1.3, a => { if (a.f.phase > 1) { a.run.world.mood('og_dusk', 1); a.sfx('og_dark', { vol: .6 }); a.fx.num({ at: a.pt(0, 0, 6.5), text: 'MY LAMP!', kind: 'info' }); } }]], tick: (a, t, dt) => follow(a, dt, [[0, 2]], 4) },
};
/** the lamp cannot be hit any more */
function unhook(b) { const d = b.data, i = b.targets.indexOf(d.found); if (i >= 0) b.targets.splice(i, 1); }
const b0 = (a, on) => { a.f.ghosted = on; }, teethOf = (a, k) => { const n = 5 + (a.f.phase > 1 && k === 1 ? 1 : 0), g = 17; return Array.from({ length: n }, (_, i) => a.data.y + (i - (n - 1) / 2 + (k % 2 && n % 2 ? .5 : 0)) * g * RAD); };

function setup(b, a) {
  const c = a.run.world.regions[a.run.region].bossSpot, d = Object.assign(b.data, { surges: [], fakes: [], bites: [], told: {}, plan: [], beans: [], home: spot(a, c.x, c.z), k: 0, off: 0, since: 0, seed: 0, slot: 0, wait: .8, lightT: 9, dark: d0(b), disc: glow(true), halo: glow(false) }); a.run.scene.add(d.disc, d.halo); d.next = () => { const q = d.beans[hostOf(a).rand() * d.beans.length | 0]; return [q.pos.x, q.pos.z]; };
}
const d0 = b => !!b.data.dark;
function choose(b, H, list) {
  const d = b.data, L = list.filter(q => q[1] > 0 && q[0] !== d.last && H.ready(b, q[0])); let s = L.reduce((n, q) => n + q[1], 0) * H.rand();
  for (const q of L) if ((s -= q[1]) <= 0) { d.last = q[0]; d.wait = lerp(.25, .8, b.hp / b.max) + H.rand() * .35; return H.attack(b, q[0], typeof q[2] === 'function' ? q[2]() : q[2]); } return false;
}

export default {
  id: 'oldgloom', name: 'OLD GLOOM', title: 'Keeper of the Last Lamp', files: ['b_oldgloom_things'], hp: 7000, r: 2.5, h: 5.6, yaw: 0, speed: 4.4, accel: 3, colors: SKIN, music: 'court_boss3', camera: .45, sfx: { hurt: 'hit_mid' }, phases: [.66, .33], moves: MOVES,
  parts: [{ id: 'face', bone: 'jaw', at: [0, 2.8, .2], r: 1.5, weak: 1.1 }, { id: 'tail', bone: 'tail1', at: [0, .8, 0], r: 1.5, weak: .85 }, { id: 'lure', bone: 'lure', at: [0, .85, 0], r: .8, weak: 1.6, on: b => b.stunT > 0 }],
  moods: {
    og_dark: { sun: [-.40, .82, -.30], sunCol: '#5f8fe0', sunPow: .22, top: '#01030a', mid: '#030a1a', low: '#05122a', ground: '#0a1a34', fog: '#030a1c', fogNear: 9, fogFar: 52, amb: .30, rim: '#7fb8ff', rimPow: .95, exposure: 1.1 },
    og_dusk: { sun: [-.40, .82, -.30], sunCol: '#8fb4ff', sunPow: 1.0, top: '#0a1f40', mid: '#0b2350', low: '#0b1d44', ground: '#24386a', fog: '#0c2148', fogNear: 18, fogFar: 110, amb: .72, rim: '#8fc4ff', rimPow: .8, exposure: 1.1 },
  },
  on: {
    lamp(b, _, a) { const d = b.data; if (!d.hid || b.move?.def !== MOVES.lurk && b.move?.def !== MOVES.snap) return; a.sfx('og_lamp'); a.fx.shards({ at: lampAt(b, A), n: 14, colors: [AMBER, HOT], speed: 7, up: 4, size: .15, life: .7, glow: true }); d.known = true; if (a.host) { a.run.foes.apply(b, { dmg: b.max * .012, by: a.run.me.id }); hostOf(a).attack(b, 'howl'); } },
    swell(b, i, a) { const q = b.data.fakes.find(q => q.i === i); if (!q || q.pop || q.end) return; q.pop = q.t; a.sfx('og_fizz', { at: q.at }); a.warn({ circle: 2.6 }, .8, { at: q.at.clone() }); },
    ate(b) { b.data.ate = true; },
  },
  think(b, dt, H) {
    const d = b.data, t = H.target(b), T = b.run.clock; if (!t || !d.home) return; d.born = d.born ?? T; const n = b.phase, g = H.dist(b), far = Math.abs(H.angle(b));
    if (d.then) { const q = d.then; d.then = null; H.attack(b, ...q); return; } if (d.plan.length) { const q = d.plan.shift(); H.attack(b, q[0], typeof q[1] === 'function' ? q[1]() : q[1]); return; } if (d.wish && !d.dark) { d.wish = false; H.attack(b, 'rage'); return; }
    if (T - d.born > d.lightT && !d.dark) {       // time for the dark: one round, later two
      const many = Math.min(5, [2, 3, 4][n] + (H.beans().length > 2 ? 1 : 0)), lurk = (first, last) => ['lurk', () => ({ hunt: r2(2.6 + H.rand() * 1.6), last, ...first && { n: many, s: r2(H.rand() * TAU), k: H.rand() * (many + 1) | 0 } })], away = () => ({ ...lane(b, t.pos.x, t.pos.z, H.rand() * TAU), n: 1 });
      d.lightT = T - d.born + [24, 27, 25][n]; d.plan = n ? [lurk(true, false), ['dive'], ...(n > 1 ? [['charge', away], ['dive']] : []), lurk(true, true)] : [lurk(true, true)]; H.attack(b, 'gulp'); return;
    }
    if ((d.wait -= dt) > 0) { H.chase(b, { stop: 4.2, turn: 2.6 }); return; }
    if (!choose(b, H, [['bite', g < 11 && far < 1.2 ? 2.4 : 0], ['sweep', g < 8.5 ? (far > 1.4 ? 3.4 : 1.6) : 0, () => ({ n: n > 1 ? 2 : 1 })], ['suck', g < 13 ? 1.6 : .8], ['flash', 1.5], ['teeth', n ? 2 : 0, () => ({ y: r2(yawTo(b.pos, t.pos)) })], ['charge', g > 6 || n ? 1.5 : .5, () => ({ ...lane(b, t.pos.x, t.pos.z, H.rand() * TAU), n: 1 + n })]])) H.chase(b, { stop: 4.2, turn: 2.6 });
  },
  onPhase(b, n, a) { if (a.host) b.data.wish = true; },
  tick(b, dt, a) {
    const d = b.data; if (!d.home) setup(b, a); d.beans = [...b.run.beans.values()].filter(q => q.hp > 0 && q.act !== 'down' && q.act !== 'out'); if (b.move?.def !== MOVES.lurk && b.move?.def !== MOVES.charge) d.off = d.hid && !b.move ? -9.6 : 0; b.rig.root.position.y = d.off;
    if (d.mast) b.bones.mast.scale.setScalar(.001); const L = b.bones.lure; if (d.lamp !== undefined && d.lamp !== 1) L.scale.multiplyScalar(Math.max(.2, .4 + .6 * d.lamp)); b.obj.updateMatrixWorld(true); if (b.move?.c.my?.got) hold(b.move.c, dt); surges(b, dt, a); fakeTick(b, dt, a); biteTick(b, dt, a); lightTick(b, dt, a); seeThrough(b, !!b.film);
  },
  gone(b, a) { const d = b.data; seeThrough(b, false); if (!d.disc) return; for (const m of [d.disc, d.halo]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); m.dispose(); } if (d.held) for (const i of [0, 1]) a.run.fx.lights.all[i].life = 0; b.targets.length = 0; if (d.dark || b.phase > 1) a.run.world.mood(a.run.region, 1); },

  intro: { clip: 'intro', dur: 5.6, cam: [[0, { at: [1.6, 1.5, 13.4], look: [0, 3.0, 6.4], fov: 38 }], [1.9, { at: [.7, 1.9, 11.4], look: [0, 3.3, 5.6], fov: 38 }], [2.9, { at: [.5, 2.3, 10.9], look: [0, 3.6, 3], fov: 44 }], [3.6, { at: [.4, 1.5, 11.4], look: [0, 3.5, 2], fov: 50 }], [3.9, { at: [.2, 1.2, 13.4], look: [0, 3.8, 1], fov: 58 }], [4.6, { at: [0, 1.4, 14], look: [0, 3.8, 1], fov: 58 }], [4.62, { at: [8.5, 4.4, 12.5], look: [0, 3.4, 0], fov: 46 }, 'cut'], [5.6, { at: [9.6, 4.6, 11.2], look: [0, 3.4, 0], fov: 46 }]],
    at: [[0, a => { a.f.data.dark = true; a.run.world.mood('og_dark'); }], [.05, a => a.sfx('og_lull')], [2.0, a => a.sfx('og_blink')], [2.55, a => a.sfx('og_creak')], [3.72, a => { a.sfx('og_roar'); a.shake(.8, .9); dark(a.f, false, .6); a.sfx('og_light', { vol: .6 }); a.fx.ring({ at: a.pt(), r: 12, color: BLUE, kind: 'glow', life: .7 }); splash(a, a.pt(), 3.6); }], [4.78, a => a.sfx('og_snap', { vol: .8 })], [5.1, a => a.sfx('og_lamp', { vol: .5, pitch: 1.2 })]] },
  // his lamp goes out. He is afraid of the dark, you know. He blows on it very carefully - and look, there is company after all
  outro: { clip: 'die', dur: 6.2, cam: [[0, { at: [6.5, 2.6, 13], look: [0, 3, 2], fov: 50 }], [1.2, { at: [4.6, 2.0, 11.6], look: [0, 2.8, 3.6], fov: 44 }], [3.0, { at: [3.4, 1.9, 10.6], look: [0, 2.6, 4], fov: 40 }], [3.9, { at: [4.4, 2.6, 12.4], look: [0, 3, 3], fov: 48 }], [5.0, { at: [5.2, 3.4, 13.6], look: [0, 3.2, 1.6], fov: 50 }], [6.2, { at: [5.0, 4.6, 13.8], look: [0, 4.8, 1.6], fov: 50 }]],
    at: [[0, a => { const d = a.f.data; a.sfx('og_howl', { vol: .7, pitch: .85 }); a.my = {}; d.off = 0; d.plan = []; d.hid = false; for (const q of d.fakes) q.end = q.end || .001; }], [.86, a => { a.sfx('og_thud'); a.shake(.5, .3); splash(a, a.pt(), 3.4, .8); }], [1.25, a => { a.sfx('og_dark', { vol: .7 }); a.f.data.dark = true; a.run.world.mood('og_dark', 1.1); }], [2.0, a => a.sfx('og_sigh')], [3.08, a => a.sfx('og_blow')], [3.26, a => { a.sfx('og_light'); a.sfx('og_lull', { pitch: 1.12 }); a.fx.shards({ at: lampAt(a.f, A), n: 16, colors: [AMBER, HOT], speed: 5, up: 4, size: .13, life: 1, glow: true }); }],
      [3.55, a => { a.my.pals = Array.from({ length: 7 }, (_, i) => { const o = a.run.scene.add(thing(a, 'jelly')) && a.run.scene.children[a.run.scene.children.length - 1], w = i * 2.4 + .6, r = 4.6 + (i % 3) * 1.1; return { o, x: Math.sin(w) * r, z: Math.cos(w) * r, p: i * 1.3, h: 2 + (i % 4) * .8 }; }); a.sfx('og_blink'); }], [4.2, a => a.sfx('og_purr')], [4.9, a => { a.f.data.dark = false; a.run.world.mood(a.run.region, 2.2); }],
      [5.45, a => { const b = a.f, c = a.pt(0, 0, 2.4), run = a.run, T0 = run.clock, L = a.my.pals, from = lampAt(b), mine = thing(a, 'jelly'); a.my.bye = true; a.sfx('og_farewell'); a.shake(.3, .4); b.obj.visible = false; b.data.lamp = 0; for (const z of [-4, -1.6, .8, 3]) a.fx.shards({ at: a.pt(z, 0, 2.6), n: 13, colors: [...SKIN, ...TEETH], speed: 6, up: 6, size: .34, life: 1.8, grav: 6, r: 1.6 }); a.fx.ring({ at: c, r: 9, color: HOT, kind: 'glow', life: .8 }); a.fx.light({ at: c, color: AMBER, r: 24, power: 2.6, life: 1.4 }); run.scene.add(mine); L.unshift({ o: mine, me: true, p: 0 });
        const base = a.pt(); const step = () => { const u = run.clock - T0, out = clamp((14 - u) / 2); for (const q of L) { const k = smooth(u / 3); if (q.me) q.o.position.set(from.x + Math.sin(u * .8) * .5 * k, from.y + .7 + .55 * u + .03 * u * u, from.z + Math.cos(u * .7) * .5 * k); else { const w = u * .35 + q.p; q.o.position.set(base.x + q.x * (1 - .35 * k) + Math.sin(w) * .8 * k, base.y + q.h + .5 * u + .02 * u * u + .2 * Math.sin(u * 3 + q.p), base.z + q.z * (1 - .35 * k) + Math.cos(w) * .8 * k); } q.o.rotation.y = u * .5 + q.p; q.o.scale.setScalar(Math.max(.01, (q.me ? 1.15 : .8) * out)); } if (out > 0) run.after(.001, step); else for (const q of L) q.o.removeFromParent(); }; step(); }]],
    tick(a, t) {
      inStep(a, t); const d = a.f.data, T = a.run.clock; if (t < 5.4) d.lamp = t < 1.2 ? 1 : t < 3.24 ? Math.max(.12, 1 - (t - 1.2) / 1.7) * (Math.sin(T * 23) + Math.sin(T * 37) > -.6 ? 1 : .3) : 1.35 - .35 * smooth((t - 3.3) / .6);
      if (a.my?.pals && !a.my.bye) for (const q of a.my.pals) { const u = smooth((t - 3.55 - q.p * .06) / 1.1), p = a.pt(q.z, q.x); q.o.position.set(p.x, p.y + lerp(-1.5, q.h, u) + .2 * Math.sin((t - 5.45) * 3 + q.p), p.z); if (q.bx === undefined) { q.bx = q.x; q.bz = q.z; } q.o.rotation.y = q.p; q.o.scale.setScalar(.8); }
    } },

  sounds: {
    og_lull: [.5, S => { [[0, 659], [.34, 784], [.68, 740], [1.02, 587], [1.36, 659], [1.7, 494]].forEach(([t, f], i) => { S.bell(t, f, i % 2 ? .35 : .5, 1.1); S.pluck({ t, f: f / 2, dur: .7, vol: .3, bright: .4 }); }); }, { tonal: true }],
    og_blink: [.5, S => { for (const [t, f] of [[0, 1320], [.09, 990]]) S.tone({ t, dur: .08, f, to: f * 1.2, wave: 'tri', vol: .8, a: .005 }); }],
    og_creak: [.6, S => { for (let k = 0; k < 11; k++) S.knock(k * .055 + S.rand(0, .02), 170 + k * 17, .5 + .04 * k); S.voice({ dur: .75, path: [[0, 58], [.6, 84], [1, 96]], form: [[290, 4, 1], [620, 6, .5]], rough: .6, rate: 17, breath: .2, vol: .8, a: .1, hold: .5 }); }],
    og_snap: [1, S => { S.knock(0, 420, 1); S.knock(.008, 760, .9); S.knock(.02, 1240, .7); S.noise({ dur: .07, f: 2400, to: 900, q: .8, vol: 1 }); S.thump({ f: 130, to: 48, dur: .24, vol: 1 }); for (let k = 0; k < 5; k++) S.click(.03 + k * .021, .5, 2600 + k * 300); }, { heavy: true }],
    og_chew: [.45, S => { for (const t of [0, .07]) { S.knock(t, 330 + t * 900, .8); S.noise({ t, dur: .05, f: 1300, to: 600, q: 1, vol: .7 }); } S.noise({ t: .02, dur: .12, f: 480, to: 260, q: 1.5, vol: .5 }); }],
    og_tail: [.95, S => { S.whoosh(0, .62, 180, 900, 200, 1, .8); S.whoosh(.05, .5, 90, 420, 100, .9, .7); S.noise({ t: .1, dur: .5, f: 900, to: 400, q: .5, vol: .4, a: .1 }); }],
    og_suck: [.8, S => { S.noise({ dur: 2.2, f: 260, to: 1700, q: 1.1, vol: 1, a: .25, hold: 1.5 }); S.noise({ dur: 2.2, f: 700, to: 3600, q: 2, vol: .35, a: .4, hold: 1.3 }); S.tone({ dur: 2.2, f: 70, to: 190, wave: 'saw', lp: 500, vol: .5, a: .3, hold: 1.5, vib: .06, rate: 9 }); }, { heavy: true }],
    og_spit: [.8, S => { S.noise({ dur: .22, f: 1900, to: 500, q: .7, vol: 1, a: .004 }); S.voice({ dur: .2, path: [[0, 190], [1, 90]], form: [[520, 5, 1], [980, 7, .5]], rough: .5, rate: 28, breath: .5, vol: 1, a: .006, hold: .3 }); S.tone({ t: .03, dur: .16, f: 640, to: 190, vol: .5 }); }],
    og_charge: [.7, S => { S.tone({ dur: 1.45, f: 330, to: 1760, wave: 'tri', vol: .5, a: .3, hold: 1, vib: .03, rate: 14 }); S.noise({ dur: 1.45, f: 2200, to: 7000, q: 1.6, vol: .3, a: .6, hold: .8 }); for (let k = 0; k < 8; k++) S.bell(.1 + k * .16, 880 * (1 + k * .12), .16 + k * .02, .3); }],
    og_flash: [1, S => { S.noise({ dur: .5, f: 6000, to: 900, q: .5, vol: 1, a: .002 }); boom(S, 0, 160, .4, .8); for (const f of [1568, 2093, 3136]) S.bell(.01, f, .5, 1.2); }, { heavy: true }],
    og_dizzy: [.4, S => { for (let k = 0; k < 6; k++) S.tone({ t: k * .16, dur: .15, f: k % 2 ? 494 : 622, to: k % 2 ? 587 : 523, wave: 'tri', vib: .05, rate: 20, vol: .7, a: .02 }); }],
    og_cough: [.8, S => { S.voice({ dur: .24, path: [[0, 120], [.2, 210], [1, 80]], form: [[430, 4, 1], [900, 6, .6]], rough: .7, rate: 32, breath: .6, vol: 1, a: .006, hold: .3 }); S.noise({ dur: .16, f: 1500, to: 480, q: .8, vol: .8, a: .004 }); S.thump({ f: 110, to: 55, dur: .14, vol: .7 }); }],
    og_clack: [.6, S => { S.knock(0, 900, 1); S.knock(.012, 1420, .8); S.click(.018, .7, 3400); }],
    og_dive: [.9, S => { S.noise({ dur: .9, f: 1100, to: 180, q: .5, vol: 1, a: .02, hold: .25 }); S.thump({ f: 90, to: 34, dur: .45, vol: .9 }); S.grains({ t: .1, dur: .8, n: 16, lo: 300, hi: 1100, kind: 'rock', vol: .3 }); }, { heavy: true }],
    og_burst: [1, S => { boom(S, 0, 120, .5); S.noise({ dur: .7, f: 700, to: 1900, q: .5, vol: .9, a: .01 }); rumble(S, 0, .6, 200, .8); S.grains({ t: .05, dur: .7, n: 18, lo: 300, hi: 1400, kind: 'rock', vol: .4 }); }, { heavy: true }],
    og_rush: [1, S => { S.noise({ dur: 1.4, f: 240, to: 1100, q: .7, vol: 1, a: .12, hold: .8 }); rumble(S, 0, 1.4, 170, 1); S.voice({ dur: 1.3, path: [[0, 70], [.3, 110], [1, 82]], form: [[480, 4, 1], [860, 6, .6]], rough: .7, rate: 26, breath: .3, vol: 1, a: .08, hold: .8 }); }, { heavy: true }],
    og_thud: [1, S => { S.thump({ f: 84, to: 30, dur: .42, vol: 1 }); S.noise({ dur: .3, f: 600, to: 160, q: .6, vol: .8 }); S.voice({ t: .03, dur: .2, path: [[0, 140], [1, 70]], form: [[420, 5, 1]], rough: .5, rate: 22, breath: .5, vol: .6, a: .01, hold: .2 }); }, { heavy: true }],
    og_gulp: [.9, S => { S.tone({ dur: .2, f: 190, to: 430, vol: 1, a: .02 }); S.tone({ t: .2, dur: .16, f: 330, to: 95, vol: 1, a: .01 }); S.noise({ t: .17, dur: .08, f: 500, q: 2, vol: .6 }); }],
    og_dark: [.9, S => { S.tone({ dur: 1.5, f: 220, to: 41, wave: 'tri', vol: 1, a: .01 }); S.noise({ dur: 1.2, f: 1400, to: 90, q: .6, vol: .7, a: .01 }); S.tone({ t: .2, dur: 1.6, f: 55, vol: .7, a: .3, vib: .03, rate: 3 }); }, { heavy: true }],
    og_light: [.8, S => { [294, 440, 587, 740, 880, 1175].forEach((f, k) => { S.bell(k * .05, f, .42, 1.2); S.tone({ t: k * .05, dur: 1, f, wave: 'tri', vol: .16, a: .04 }); }); S.whoosh(0, .7, 300, 2600, 900, .5, .8); }, { tonal: true }],
    og_lamp: [.9, S => { S.bell(0, 1175, 1, .7); S.ring(0, 2350, .6, .5); S.knock(0, 620, .8); S.noise({ dur: .08, f: 4400, to: 2200, q: 1.4, vol: .5 }); }],
    og_howl: [1, S => { S.voice({ dur: 1.35, path: [[0, 180], [.12, 420], [.5, 380], [.8, 300], [1, 150]], form: [[620, 4, 1], [1080, 6, .7], [2400, 8, .3]], rough: .4, rate: 9, breath: .2, vol: 1, a: .015, hold: .9 }); S.voice({ dur: 1.2, path: [[0, 90], [.2, 200], [1, 74]], form: [[400, 4, 1]], rough: .6, rate: 22, breath: .3, vol: .7, a: .02, hold: .7 }); }, { heavy: true }],
    og_roar: [1, S => { S.voice({ dur: 1.4, path: [[0, 60], [.15, 118], [.6, 104], [1, 48]], form: [[420, 3, 1], [780, 5, .7], [1900, 7, .25]], rough: .85, rate: 29, breath: .35, vol: 1, a: .03, hold: 1 }); S.noise({ dur: 1.3, f: 900, to: 260, q: .5, vol: .6, a: .04, hold: .7 }); rumble(S, 0, 1.4, 130, .9); for (let k = 0; k < 9; k++) S.tone({ t: .15 + k * .12, dur: .09, f: 200 + S.rand(0, 260), to: 500, vol: .22 }); }, { heavy: true }],
    og_fizz: [.6, S => { S.tone({ dur: .78, f: 300, to: 1250, wave: 'saw', lp: 2600, vol: .5, a: .05, hold: .6, vib: .09, rate: 30 }); S.noise({ dur: .78, f: 2600, to: 6000, q: 1.2, vol: .5, a: .2, hold: .5 }); }],
    og_pop: [.9, S => { boom(S, 0, 260, .3, .7); S.tone({ dur: .12, f: 900, to: 200, vol: .8 }); for (let k = 0; k < 4; k++) S.bell(.02 + k * .03, 1200 + k * 260, .2, .3); }],
    og_mast: [.9, S => { S.crack(0, 500, 1); S.crack(.09, 340, .9); S.knock(.02, 210, 1); S.grains({ t: .05, dur: .5, n: 10, lo: 300, hi: 1200, kind: 'wood', vol: .5 }); }, { heavy: true }],
    og_sigh: [.6, S => { S.voice({ dur: 1.1, path: [[0, 150], [.2, 190], [1, 78]], form: [[440, 5, 1], [860, 7, .5]], rough: .2, rate: 8, breath: .55, vol: 1, a: .08, hold: .5 }); }],
    og_blow: [.6, S => { S.noise({ dur: .4, f: 900, to: 1700, q: 1.1, vol: 1, a: .12, hold: .15 }); }],
    og_purr: [.6, S => { S.voice({ dur: 1.3, path: [[0, 74], [.4, 88], [1, 66]], form: [[360, 5, 1], [700, 7, .5]], rough: .75, rate: 21, breath: .25, vol: 1, a: .15, hold: .9 }); }],
    og_farewell: [.8, S => { [392, 494, 587, 784, 740, 587, 784, 988].forEach((f, k) => { S.bell(k * .17, f, .45, 1.5); S.pluck({ t: k * .17, f: f / 2, dur: .9, vol: .35, bright: .5 }); }); S.whoosh(0, 1.1, 300, 1800, 600, .5, .7); }, { tonal: true }],
  },
};
