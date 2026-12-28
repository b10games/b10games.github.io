// The scythe "Long Harvest" (SPEC 5), seven forms. Wide, flowing cuts with a rhythm; the far end of the blade hurts 1.6 times more (edge, gleam).
//   base  two long cuts, a whirl, a hook on a rope
//   a     small lights that hunt             a1  the lights are ghost beans that march and fight      a2  marks, all of them cut at once
//   b     the scythe flies as a wheel, a moon falls      b1  two wheels always circle      b2  every cut happens again 1.5 s later, time stops, time runs back
// The times in the moves belong to the clips of blender/anim_scythe.py. Things that fly do their damage themselves, so nothing is lost when a move is cut short.
import * as THREE from 'three';

const V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2, RAD = PI / 180, FWD = new V3(0, 0, 1);
const lim = u => u < 0 ? 0 : u > 1 ? 1 : u, clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, u) => a + (b - a) * u, ease = u => 1 - (1 - lim(u)) ** 3, soft = u => { u = lim(u); return u * u * (3 - 2 * u); }, near0 = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
const turned = a => ((a + PI) % TAU + TAU) % TAU - PI, yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), flat = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
/** a value that changes with time: [[time, value], ...] */
const track = (T, l) => { if (T <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (T < l[i][0]) return mix(l[i - 1][1], l[i][1], soft((T - l[i - 1][0]) / (l[i][0] - l[i - 1][0]))); return l[l.length - 1][1]; };
const mid = (f, k = .55) => new V3(f.pos.x, f.pos.y + Math.min(f.h * k, 2.4), f.pos.z);
const from = (p, yaw, m, side = 0) => new V3(p.x + Math.sin(yaw) * m + Math.cos(yaw) * side, p.y, p.z + Math.cos(yaw) * m - Math.sin(yaw) * side);
const floor = (c, p) => { const y = c.ground(p.x, p.z), h = c.me.y0 ?? c.me.pos.y; return Math.abs(y - h) > 1.6 ? h : y; };
const onGround = (c, p, up = .03) => { p.y = floor(c, p) + up; return p; };
const ZONE = { stop: 0, tag: 'zone' }, TICK = { stop: 0, tag: 'zone', soft: true, kb: 0 }, DUST = '#e6d5b2', CYAN = '#7fe6ff';

// ---------- the far end of the blade ----------
const sweet = (c, f, h) => (h.tag === 'combo' || h.tag === 'air') && !c.data.even && flat(c.me.pos, f.pos) - f.r > 1.95 * c.k;
const edge = (c, f, h) => sweet(c, f, h) ? 1.6 : 1;
/** a golden star shows that it was the far end */
function gleam(c, f, h) {
  if (!sweet(c, f, h)) return; const D = c.data, now = c.run.clock; if (now - (D.glT ?? -9) > .06) { D.glT = now; D.glN = 0; c.sfx('glint', { at: f.pos, vol: .3, pitch: 1.3 }); }
  if (++D.glN < 5) c.fx.hit({ at: mid(f), size: .7, kind: 'light', color: '#ffc93c', core: '#fffbe0' });
}
const hurt = (c, shape, o = {}) => c.hit(shape, { kind: c.form.spark, ...o });
/** without the bonus of the far end: things that fly far away from the bean */
const plain = (c, shape, o) => { const D = c.data; D.even = true; const l = hurt(c, shape, o); D.even = false; return l; };

// ---------- effects ----------
/** a long cut: a broad crescent and a thin golden line where the end of the blade runs. Angles: + = left */
function mow(c, a, b, o = {}) {
  const F = c.form, q = { at: c.pt(o.ahead ?? .15, 0, o.up ?? .72), yaw: c.me.yaw, from: a, to: b, pitch: 8, tilt: a > b ? 6 : -6, life: .27, sweep: .085, ...o }; c.fx.slash({ r: 3.65, w: 1.75, color: F.colors[0], core: F.colors[2], kind: F.cut || 'steel', ...q });
  if (o.rim !== false) c.fx.slash({ ...q, r: (o.r || 3.65) + .17, w: .36, color: '#ffc93c', core: '#fffbe6', life: .21, kind: 'steel' });
  if (o.sound !== null) { c.sfx(o.sound || 'swing_m', { pitch: (o.pitch0 || .9) * (.95 + c.rand() * .1), vol: .75 }); c.sfx('wind_s', { pitch: 1.05 + c.rand() * .2, vol: .3 }); }
}
/** a cut from the top down to the ground in front */
const chop = (c, o = {}) => { const F = c.form; c.fx.slash({ at: c.pt(.2, 0, 1), yaw: c.me.yaw, r: 3.4, w: 1.45, from: 118, to: -22, tilt: 90, color: F.colors[0], core: F.colors[2], life: .25, sweep: .06, kind: F.cut || 'steel', ...o }); if (o.sound !== null) c.sfx(o.sound || 'swing_l', { pitch: .95 + c.rand() * .1, vol: .75 }); };
/** what the blade throws up: straw, sparks, moon dust */
const bits = (c, left, n = 6) => c.fx.shards({ at: c.pt(2.3, 0, .35), n, colors: c.form.bits, speed: 4.6, up: 4.2, size: .14, life: .62, r: 1, dir: new V3(Math.cos(c.me.yaw) * (left ? 1 : -1), .2, -Math.sin(c.me.yaw) * (left ? 1 : -1)), spread: .8, glow: c.form !== c.me.weapon?.forms?.base });
const thump = (c, at, r, o = {}) => { onGround(c, at); c.fx.ring({ at, r, h: .5, color: DUST, life: .34, kind: 'dust' }); c.fx.shards({ at, n: o.n || 8, colors: c.form.bits, speed: 4.5, up: 5.5, size: .17, life: .7, r: .7 }); if (o.crack) c.fx.crack({ at, yaw: c.me.yaw, r: o.crack, w: .5, color: '#5c4636', glow: o.glow, life: 1.2 }); return at; };
const glow = (c, at, r, o = {}) => c.fx.ring({ at, r, h: .4, color: c.form.colors[0], core: c.form.colors[2], life: .4, kind: 'glow', ...o });

// ---------- little helpers for moves ----------
const land = T => (c, t, dt) => { if (t >= T || t < T - .06) return; if (c.me.air && (c.fell = (c.fell || 0) + dt) < .8) c.run_.t = T - .06; else c.run_.t = Math.max(t, T - .001); };
const dive = v => c => { if (c.local) { c.me.leap(-v); c.me.slam = true; } };
const whole = (c, dt) => { const m = c.me; m.model.anim.whole = m.air || Math.hypot(m.vel.x, m.vel.z) > 1.2 ? Math.exp(16 * dt) : 1; };
const safe = (c, s) => { if (c.local) c.me.inv = Math.max(c.me.inv, s); };
/** the scythe looks for its distance: a gliding step away from an enemy that is too near (the player's own steps come first) */
const glide = c => { const m = c.me, t = m.target; if (!c.local || !t || t.dead || m.wish !== null && m.wish !== undefined) return; const gap = flat(m.pos, t.pos) - t.r; if (gap < 2) c.push(m.pos.x - t.pos.x, m.pos.z - t.pos.z, clamp(2.3 - gap, 0, 1), .16 / c.run_.speed); };
/** a place on the ground: at the enemy the bean looks at, or m ahead */
function goal(c, m, lo, hi) { const t = c.me.target, M = c.me.pos; return onGround(c, t && !t.dead ? from(M, yawTo(M, t.pos), clamp(flat(M, t.pos), lo * c.k, hi * c.k)) : c.pt(m)); }
function wrap(c, name, m, k = 1) { const g = new THREE.Group(), o = c.prop(name); o.position.y = -m; g.add(o); g.rotation.order = 'YXZ'; g.scale.setScalar(c.k * k); return g; }   // turns around a point m above its grip
const ribbon = (c, g, a, b, o) => c.fx.trail({ base: () => g.localToWorld(new V3(0, a, 0)), tip: () => g.localToWorld(new V3(0, b, 0)), color: c.form.colors[0], core: c.form.colors[2], life: .15, ...o });
/** the time of the move for things that fly: when a hit stops the bean they wait too, and they go on alone when the move is over */
const clock = c => { const R = c.run_, sp = R.speed; let T = R.t, own = false; return dt => { own = own || R.over; return T = own ? T + dt * sp : R.t; }; };
/** many small things in one mesh: begin(), put(...) for each of them, done() */
function flock(c, name, N, streak) {
  let geo, mat, H = null, tg, tm, n = 0; const root = c.prop(name), own = new THREE.Matrix4(); root.updateMatrixWorld(true); root.traverse(m => { if (m.isMesh && !geo) { geo = m.geometry; mat = m.material; own.copy(m.matrixWorld); } });
  const g = new THREE.Group(), M = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(.2, .2, .2), mat || new THREE.MeshBasicMaterial(), N), X = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), S = new V3(), d = new V3(); M.frustumCulled = false; M.count = 0; M.castShadow = !streak; g.add(M);
  if (streak) { tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute([0, .17, 0, 0, -.17, 0, 0, 0, -1, .17, 0, 0, -.17, 0, 0, 0, 0, -1], 3)); tm = new THREE.MeshBasicMaterial({ color: streak, transparent: true, opacity: .6, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }); H = new THREE.InstancedMesh(tg, tm, N); H.frustumCulled = false; H.count = 0; g.add(H); }
  return { g, begin() { n = 0; }, done() { M.count = n; M.instanceMatrix.needsUpdate = true; if (H) { H.count = n; H.instanceMatrix.needsUpdate = true; } }, free() { M.dispose(); H?.dispose(); tg?.dispose(); tm?.dispose(); },
    put(p, yaw, pitch, roll, k, ky = 1, v = null, len = 0) { if (n >= N) return; E.set(pitch, yaw, roll); M.setMatrixAt(n, X.compose(p, Q.setFromEuler(E), S.set(k, k * ky, k)).multiply(own)); if (H) { if (v && v.lengthSq() > .01) d.copy(v).normalize(); else d.set(0, 1, 0); if (d.z < -.999) d.set(.02, 0, -1).normalize(); H.setMatrixAt(n, X.compose(p, Q.setFromUnitVectors(FWD, d), S.set(k, k, Math.max(.001, k * len)))); } n++; } };
}
/** one of these per bean, made when it is needed */
const own = (key, make) => c => { const D = c.data; return D[key] && !D[key].dead ? D[key] : D[key] = make(c); };

// ---------- moves that several forms use ----------
/** one long cut. T = when the blade passes the front, left = it runs to the left */
const reap = (clip, dur, cut, T, left, o = {}) => ({ clip, dur, cut, walk: .5, turn: .3, lunge: [[Math.max(.02, T - .17), T, o.step ?? 1.1]], at: [[.01, glide], [Math.max(.02, T - .11), c => c.trail(true, { life: .19 })], [T - .045, c => mow(c, left ? -114 : 114, left ? 104 : -104, o.mow)],
  [T, c => { const l = hurt(c, { arc: 210, r: 3.8 }, { x: o.x ?? 1, kb: 3, stop: .05 }); bits(c, left, 5); o.then?.(c, l); }], [T + .13, c => c.trail(false)], ...(o.at || [])] });
/** twice around the bean, the second round throws everybody back */
const whirl = (clip, dur, cut, A, B, x, y, o = {}) => ({ clip, dur, cut, walk: .4, turn: .25, lunge: [[.06, B, o.step ?? 1.4]], tick: (c, t, dt) => whole(c, dt), at: [[A - .1, c => c.trail(true, { life: .2 })], [A - .055, c => mow(c, -155, 120, { sweep: (B - A) * .75, up: o.up })], [A, c => hurt(c, { circle: 3.7 }, { x, kb: 1, stop: .035 })],
  [B - (B - A) * .5, c => mow(c, -180, 180, { sweep: (B - A) * .95, life: .31, up: o.up, sound: 'swing_l' })], [B, c => { hurt(c, { circle: 3.9 }, { x: y, kb: o.kb ?? 8, up: o.lift ?? 3, stop: .08, big: true }); c.fx.ring({ at: onGround(c, c.pt(0)), r: 4, h: .2, color: DUST, life: .28, kind: 'dust' }); bits(c, true, 7); bits(c, false, 7); c.shake(.2, .16); }], [B + .14, c => c.trail(false)]] });
/** the attack in the air: a roll around the scythe, then the blade comes down in front */
const roll = then => ({ clip: 'scythe_air', dur: .86, cut: .62, walk: .5, air: true, armor: true, tick: land(.36), at: [[.02, c => { c.jump(4.5); c.trail(true, { life: .2 }); }], [.09, c => { chop(c, { from: 200, to: -60, sweep: .12, sound: 'swing_m' }); hurt(c, { circle: 2.6 }, { x: .6, up: 2, kb: 1, stop: .03 }); }], [.23, dive(17)], [.31, c => chop(c)],
  [.36, c => { c.trail(false); const at = thump(c, c.pt(2.3), 2.6, { crack: 1.6 }); hurt(c, { line: 4.6, w: 2.9 }, { x: 2.6, kb: 4, up: 5, stop: .09, big: true }); c.sfx('quake_s', { pitch: 1.25 }); c.shake(.3, .2); then?.(c, at); }]] });
/** a flying scythe with three angles: a around the bean (radians), e from standing up (0) to lying away from the bean (90), r where the blade looks (90 = left, 0 = down) */
function steer(c, k, m = 0) { const A = new THREE.Group(), E = new THREE.Group(), I = new THREE.Group(), o = c.prop(c.form.model); o.position.y = -m; I.add(o); E.add(I); A.add(E); A.scale.setScalar(k * c.k); return { A, o, set(a, e, r) { A.rotation.y = a; E.rotation.x = e * RAD; I.rotation.y = r * RAD; } }; }
/** the scythe on its rope: it mows a very wide half circle far away, digs in and is pulled back (made at .17 of the clip) */
function reel(c) {
  const F = c.form, time = clock(c), yaw = c.me.yaw, G = steer(c, 1.45, .7), A = c.pt(.9, 0, 1.25), L = 7.2 * c.k, rope = c.fx.beam({ from: A, to: A, w: .12, color: F.colors[0], core: F.colors[2], life: 1.2 }), at = (y, v = new V3()) => G.o.localToWorld(v.set(0, y, 0)), tr = c.fx.trail({ base: () => at(.5), tip: () => at(1.45), color: F.colors[0], core: F.colors[2], life: .15 }), end = new V3(); let puff = 0; G.A.position.copy(A); G.set(yaw, 70, 90);
  c.ent({ obj: G.A, update(e, dt) {
    const T = time(dt) - .17, back = lim((T - .2) / .17), a = yaw + RAD * track(T, [[.01, -64], [.17, 52], [.21, 50], [.33, 0]]); G.A.position.copy(from(A, a, L * ease(T / .07) * (1 - back * back))); G.A.position.y = A.y - .3 * lim(T / .1); G.set(a, track(T, [[0, 74], [.05, 90], [.17, 92], [.24, 56], [.37, 46]]), track(T, [[.16, 90], [.23, 0]])); G.A.updateMatrixWorld(true); rope.set(c.grip('R'), at(-.4, end));
    if (T > .2 && (puff -= dt) <= 0) { puff = .05; c.fx.puff({ at: onGround(c, G.A.position.clone()), n: 2, color: DUST, size: .45, life: .4 }); } if (T > .37) return false;
  }, end() { rope.stop(); tr.stop(); } });
}
const hook = then => ({ clip: 'scythe_power', dur: .92, cut: .60, cd: 4.5, walk: .15, turn: .1, range: 10, at: [[.06, c => c.trail(true)], [.17, c => { c.sfx('chain', { vol: .6 }); c.trail(false); c.setLook('none'); reel(c); }], [.20, c => mow(c, -64, 58, { r: 8.7, w: 2, up: 1, sweep: .13, life: .3, sound: 'swing_l', rim: false })],
  [.27, c => { c.H = hurt(c, { arc: 112, r: 8.9 }, { x: 4.6, kb: 0, stun: .7, stop: .07 }); c.shake(.16, .12); then?.(c, c.H); }], [.36, c => c.sfx('wind_l', { pitch: 1.4, vol: .5 })],
  ...[.37, .44, .51].map(t => [t, c => { const l = (c.H || []).filter(f => !f.dead); if (l.length) c.hit({ list: l, at: c.pt(2.6) }, { x: .4, pull: 60, stun: .3, stop: 0, soft: true, tag: 'power' }); }]),
  [.55, c => { c.setLook(null); const at = thump(c, c.pt(2.6), 2.6); glow(c, at, 2.4, { life: .25 }); hurt(c, { circle: 2.7, at }, { x: 6.4, kb: 1, up: 3, stop: .08, big: true }); c.shake(.22, .16); }]] });

// ---------- a: small lights, a1: ghost beans ----------
/** Wisplight: they float around the bean and dart at enemies, each of them four times */
const wisps = own('wisps', c => {
  const F = c.form, L = [], B = flock(c, 'wisp', 16, F.colors[0]), v = new V3(), q = new V3(); let clock = 0, home = 0, hT = 0, grow = 0;
  return c.ent({ obj: B.g, L,
    add(p, n = 1, still) { for (let i = 0; i < n; i++) { if (L.length >= 12) { const s = L.reduce((a, b) => a.hits <= b.hits ? a : b); s.hits = 4; s.t = 0; continue; } const a = c.rand() * TAU; L.push({ p: p.clone(), v: still ? new V3(0, 3, 0) : new V3(Math.sin(a) * 4, 7 + 3 * c.rand(), Math.cos(a) * 4), t: 0, hits: 4, rest: .35 + .25 * c.rand(), f: null, k: 0, q: new V3() }); } },
    call(s) { home = s; hT = 0; for (const s of L) s.q.copy(s.p); },
    scatter() { home = 0; L.forEach((s, i) => { const a = i / L.length * TAU; s.p.copy(c.pt(0, 0, 1.2)); s.v.set(Math.sin(a) * 15, 5, Math.cos(a) * 15); s.rest = .5; s.hits = Math.max(2, s.hits); s.f = null; }); },
    update(e, dt) {
      const m = c.me; if (m.form !== F || m.gone) return false; clock += dt; hT += dt; if (home && hT > home + 1) home = 0; if (L.length < 2 && (grow += dt) > 1.5) { grow = 0; e.add(c.pt(-.7, 0, 1.2)); }
      const foes = c.foes(m.pos, 8.5 * c.k).filter(f => !f.dead); B.begin(); let n = 0;
      for (let i = 0; i < L.length; i++) {
        const s = L[i]; s.t += dt; s.rest -= dt; s.k = Math.min(1, s.k + dt * 6); let yaw, pitch = 0, len = 0;
        if (home) { const u = lim(hT / home), a = i / L.length * TAU + u * 8, r = mix(2.8, .35, u * u) * c.k; q.set(m.pos.x + Math.sin(a) * r, m.pos.y + mix(.6, 2.75, u) * c.k, m.pos.z + Math.cos(a) * r); v.copy(s.p); s.p.lerpVectors(s.q, q, soft(u * 1.6)); s.v.copy(s.p).sub(v).divideScalar(Math.max(dt, .001)); yaw = Math.atan2(s.v.x, s.v.z); len = 1.4; }
        else if (s.rest <= 0 && s.hits > 0 && foes.length) {
          if (!s.f || s.f.dead) { s.f = foes[(i * 5 + s.hits) % Math.min(foes.length, 7)]; s.go = 0; } s.go += dt; v.copy(mid(s.f)).sub(s.p); const d = v.length();
          if (d < s.f.r * .85 + .5) { plain(c, { list: [s.f] }, { ...TICK, x: .3, kb: .5 }); c.fx.hit({ at: s.p, size: .75, kind: 'light', color: F.colors[0], core: F.colors[2] }); c.sfx('magic_s', { at: s.p, vol: .17, pitch: 1.5 + .4 * c.rand() }); s.hits--; s.rest = .5 + .3 * c.rand(); s.v.multiplyScalar(-.3).setY(6); s.f = null; }
          else { v.multiplyScalar(16 / (d || 1)); s.v.lerp(v, 1 - Math.exp(-(4 + 26 * s.go) * dt)); if (s.go > 1.5) { s.f = null; s.rest = .4; } }
          s.p.addScaledVector(s.v, dt); yaw = Math.atan2(s.v.x, s.v.z); pitch = .5; len = Math.min(2.4, s.go * 12);
        } else { const a = i / L.length * TAU + clock * 1.1, r = (1.45 + .25 * Math.sin(clock * 1.7 + i * 2)) * c.k; q.set(m.pos.x + Math.sin(a) * r, m.pos.y + (1.55 + .3 * Math.sin(clock * 2.3 + i * 1.9)) * c.k, m.pos.z + Math.cos(a) * r); v.copy(q).sub(s.p).multiplyScalar(5); if (v.length() > 13) v.setLength(13); s.v.lerp(v, 1 - Math.exp(-6 * dt)); s.p.addScaledVector(s.v, dt); yaw = a; }
        if (s.t > 11 || s.hits <= 0 && s.rest < .3) { c.fx.puff({ at: s.p, n: 2, color: F.colors[0], size: .22, life: .3 }); continue; } L[n++] = s; B.put(s.p, yaw, pitch, 0, s.k * .85 * c.k, 1 + .1 * Math.sin(clock * 9 + i * 2), s.v, len);
      }
      L.length = n; B.done();
    }, end() { B.free(); } });
});
/** Ghost Parade: they march behind the bean in two rows, run at enemies and headbutt them */
const parade = own('parade', c => {
  const F = c.form, L = [], B = flock(c, 'ghost', 14), v = new V3(), q = new V3(); let clock = 0, hurry = 0, home = 0, hT = 0, grow = 1.2;
  return c.ent({ obj: B.g, L,
    add(p, n = 1) { for (let i = 0; i < n; i++) { if (L.length >= 12) { const s = L.reduce((a, b) => a.hits <= b.hits ? a : b); s.hits = 7; s.t = 0; continue; } const at = onGround(c, p.clone().add(v.set(c.rand() - .5, 0, c.rand() - .5)), 0); L.push({ p: at, yaw: c.me.yaw, y: 0, v: new V3(), t: 0, hits: 7, rest: .3 + .3 * c.rand(), f: null, fly: 0, w: c.rand() * 6, q: new V3() }); c.fx.puff({ at, n: 3, color: F.colors[0], size: .32, life: .35 }); } },
    rush(s) { hurry = s; for (const s of L) s.rest = Math.min(s.rest, .1); },
    call(s) { home = s; hT = 0; for (const s of L) s.q.copy(s.p); },
    scatter() { home = 0; L.forEach((s, i) => { const a = i / L.length * TAU; s.p.copy(c.pt(0)); s.v.set(Math.sin(a) * 9, 0, Math.cos(a) * 9); s.fly = .42; s.rest = .5; s.hits = Math.max(4, s.hits); s.f = null; }); if (L.length > 8) L.length = 8; },
    update(e, dt) {
      const m = c.me; if (m.form !== F || m.gone) return false; clock += dt; hT += dt; hurry -= dt; if (home && hT > home + 1) home = 0; if (L.length < 3 && (grow += dt) > 1.4) { grow = 0; e.add(c.pt(-1.7, L.length % 2 ? .8 : -.8)); }
      const foes = c.foes(m.pos, 9 * c.k).filter(f => !f.dead); B.begin(); let n = 0;
      for (let i = 0; i < L.length; i++) {
        const s = L[i]; s.t += dt; s.rest -= dt * (hurry > 0 ? 2.5 : 1); let pitch = 0, rollA = 0, ky = 1, pace = 0;
        if (home) { const u = lim(hT / home), a = i / L.length * TAU, r = .95 * c.k; q.set(m.pos.x + Math.sin(a) * r, m.pos.y, m.pos.z + Math.cos(a) * r); s.p.lerpVectors(s.q, q, soft(u)); s.y = Math.sin(PI * u) * 2.6 + u * .5; s.yaw = a + PI; pitch = -TAU * soft(u); }
        else if (s.fly > 0) { s.fly -= dt; s.p.addScaledVector(s.v, dt); s.y = Math.max(0, Math.sin(PI * lim(s.fly / .42))) * .8; pitch = -.5; }
        else {
          let to = null; if (s.rest <= 0 && s.hits > 0 && foes.length) { if (!s.f || s.f.dead) { s.f = foes[(i * 5 + s.hits) % Math.min(foes.length, 7)]; s.go = 0; } to = s.f; s.go += dt; if (s.go > 2) { s.f = null; s.rest = .5; } }
          if (to) { v.set(to.pos.x - s.p.x, 0, to.pos.z - s.p.z); const d = v.length() || 1; v.divideScalar(d); s.yaw += turned(Math.atan2(v.x, v.z) - s.yaw) * (1 - Math.exp(-14 * dt)); pace = hurry > 0 ? 12.5 : 9; pitch = .3;
            if (d < to.r + .75 * c.k) { plain(c, { circle: .8, at: s.p.clone().addScaledVector(v, .7) }, { ...TICK, x: .38, kb: 2 }); c.fx.hit({ at: s.p.clone().addScaledVector(v, .6).setY(s.p.y + .8), size: .75, kind: 'blunt', color: F.colors[2], core: '#ffffff' }); c.sfx(i % 3 ? 'hit_soft' : 'boing', { at: s.p, vol: .22, pitch: 1.4 + .3 * c.rand() }); s.hits--; s.v.copy(v).multiplyScalar(-4.5); s.fly = .3; s.rest = .62; s.f = null; } else s.p.addScaledVector(v, pace * dt); }
          else { q.copy(c.pt(-1.45 - .95 * (i >> 1), i % 2 ? .78 : -.78)); v.set(q.x - s.p.x, 0, q.z - s.p.z); const d = v.length(); pace = Math.min(9, d * 5); if (d > .06) s.p.addScaledVector(v, pace / d * dt); s.yaw += turned((pace > 1.5 ? Math.atan2(v.x, v.z) : m.yaw) - s.yaw) * (1 - Math.exp(-10 * dt)); pitch = pace * .03; }
          const b = Math.sin(s.w + clock * (pace > 1 ? 15 : 5) + (pace > 1 ? 0 : i * .4)); s.y = near0(s.y, Math.abs(b) * (pace > 1 ? .26 : .1), 20, dt); rollA = b * (pace > 1 ? .16 : .07); ky = 1 + .06 * b;
        }
        s.p.y = floor(c, s.p); const end = s.t > 14 ? s.t - 14 : s.hits <= 0 && s.fly <= 0 ? s.bye = (s.bye || 0) + dt : 0; if (end > .3) { c.fx.puff({ at: q.copy(s.p).setY(s.p.y + .5), n: 3, color: F.colors[0], size: .3, life: .35 }); continue; }
        L[n++] = s; B.put(q.set(s.p.x, s.p.y + s.y * c.k, s.p.z), s.yaw, pitch, rollA, .85 * c.k * Math.min(1, s.t * 6) * (1 - end * 2.5), ky);
      }
      L.length = n; B.done();
    }, end() { B.free(); } });
});
/** Q of both: all of them come to the lantern and burst together */
const callHome = (of, x, y, o) => ({ clip: 'scythe_a_sig', dur: 1.5, cut: 1.10, cd: 11, walk: .2, turn: .1, armor: true, at: [[.05, c => c.sfx('magic_s', { pitch: .8 })],
  [.30, c => { const W = of(c); for (let i = 0; i < 4; i++) W.add(from(c.me.pos, c.me.yaw + PI / 4 + i * PI / 2, 3.4 * c.k), 1, true); W.call(.5 / c.run_.speed); c.sfx('bell', { pitch: o.bell, vol: .6 }); c.sfx('wind_l', { vol: .5 }); c.fx.swirl({ at: c.pt(0), r: 2.4, h: 3, color: c.form.colors[0], core: c.form.colors[2], life: .6, speed: 1.6 }); }],
  [.86, c => { const W = of(c), at = onGround(c, c.pt(0)); c.n = W.L.length; W.scatter(); hurt(c, { circle: 5.4 }, { x: (x + y * c.n) * .6, kb: 7, up: 5, stop: .11, big: true }); glow(c, at, 5.8, { life: .42 }); c.fx.boom({ at: c.pt(0, 0, .9), r: 2.3, color: c.form.colors[0], color2: '#f1ecff', core: '#ffffff', kind: 'light', life: .34 }); c.fx.shards({ at: c.pt(0, 0, 1), n: 16, colors: c.form.bits, speed: 11, up: 5, size: .2, life: .7, glow: true }); c.sfx('magic_l'); c.sfx('e_boom', { vol: .5, pitch: 1.3 }); c.shake(.42, .3); c.punch(5); }],
  [.97, c => { hurt(c, { circle: 5.8 }, { x: (x + y * c.n) * .4, kb: 5, stop: .04, big: true }); glow(c, onGround(c, c.pt(0)), 3.6, { life: .3 }); }]] });
/** the ultimate of a1: rows of ghosts run through everything (row() starts one) */
function stampede(c) {
  const B = flock(c, 'ghost', 40), yaw = c.me.yaw, P = c.me.pos.clone(), rows = [];
  return c.ent({ obj: B.g, row(x) { rows.push({ d: -4.4, t: 0, x, once: new Set(), g: Array.from({ length: 8 }, () => [(c.rand() - .5) * 1.1, c.rand() * 6]) }); }, update(e, dt, t) {
    B.begin(); let on = 0; for (const r of rows) {
      if (r.d > 21) continue; on++; r.t += dt; r.d += 13.5 * dt * lim(.25 + r.t * 3); const at = from(P, yaw, (r.d - .8) * c.k); at.y = floor(c, at);
      if (r.d > -1) hurt(c, { line: 1.9, w: 11, at, yaw }, { x: r.x, kb: 7, up: 2.5, stop: .025, once: r.once, tag: 'ult' });
      r.g.forEach(([j, w], i) => { const p = from(P, yaw, (r.d + j) * c.k, (i - 3.5) * 1.42 * c.k), b = Math.sin(r.t * 14 + w); p.y = floor(c, p) + Math.abs(b) * .34; B.put(p, yaw, .3, b * .14, 1.2 * c.k * Math.min(1, r.t * 6) * lim((21 - r.d) / 3), 1 + .08 * b); if (i % 3 === 1 && Math.floor(r.t * 8) !== Math.floor((r.t - dt) * 8)) c.fx.puff({ at: p, n: 1, color: DUST, size: .5, life: .4 }); });
    } B.done(); if (!on && t > 3.4) return false;
  }, end() { B.free(); } });
}
/** ...and a very big one falls out of the sky at 2.92 */
function giant(c, P) {
  const time = clock(c), w = wrap(c, 'ghost', 0, 3.6), k = w.scale.x; w.position.copy(P).setY(P.y + 30); w.rotation.y = c.me.yaw + PI; c.fx.ring({ at: P, r: 5.5, h: .05, color: '#2b6f78', core: '#5fcfc4', life: .55, kind: 'glow', flat: true });
  c.ent({ obj: w, update(e, dt) { const T = time(dt), a = T - 2.92, u = lim((T - 2.42) / .5); w.position.y = P.y + (a < 0 ? 11 * (1 - u ** 3) : 0); w.rotation.x = a < 0 ? -.5 * (1 - u) : 0; const s = a < 0 ? 1.12 : 1 - .52 * Math.exp(-7 * a) * Math.cos(15 * a), o = a > .8 ? 1 - soft((a - .8) / .25) : 1; w.scale.set(k * (2 - s) * o, k * s * o, k * (2 - s) * o); if (a > 1.05) { c.fx.puff({ at: from(P, 0, 0).setY(P.y + 1), n: 8, color: c.form.colors[0], size: .7, life: .5, spread: 2 }); return false; } } });
}

// ---------- a2: marks ----------
/** little glowing sickles over the heads of the marked */
const seals = own('seals', c => {
  const F = c.form, B = flock(c, 'seal', 40), K = c.data.marks = c.data.marks || new Map(), p = new V3(); let clock = 0;
  return c.ent({ obj: B.g, K, update(e, dt) { if (c.me.form !== F || c.me.gone) return false; clock += dt; B.begin(); for (const [f, s] of K) { s.t += dt; if (f.dead || s.t > 10) { K.delete(f); continue; } s.pop = Math.max(0, s.pop - dt * 5); for (let i = 0; i < s.n; i++) { const a = clock * 2.2 + i / s.n * TAU, r = s.n > 1 ? .2 + .07 * s.n : 0; B.put(p.set(f.pos.x + Math.sin(a) * r, f.pos.y + Math.min(f.h, 4.6) + .55 + .06 * Math.sin(clock * 4 + i), f.pos.z + Math.cos(a) * r), a + PI / 2, 0, 0, .85 + .6 * s.pop); } } B.done(); }, end() { B.free(); } });
});
const mark = (c, f, n) => { const K = seals(c).K, s = K.get(f); if (s) { s.n = Math.min(5, s.n + n); s.t = 0; s.pop = 1; } else K.set(f, { n: Math.min(5, n), t: 0, pop: 1 }); };
/** one bright line through an enemy */
const line = (c, f, tilt, delay = 0, r = 2.9) => { const F = c.form, y = c.me.yaw; r += f.r * 1.1; c.fx.slash({ at: from(mid(f), y, -r * .82), yaw: y, r, w: .6, from: 66, to: -66, tilt, pitch: 0, color: F.colors[0], core: '#ffffff', kind: 'steel', life: .34, sweep: .05, delay }); };
/** everybody with a mark is cut, wherever they are */
function harvest(c, x, o = {}) {
  const K = seals(c).K, by = [[], [], [], [], [], []]; let n = 0; for (const [f, s] of K) if (!f.dead) { by[s.n].push(f); if (n++ < 9) { line(c, f, o.tilt ?? 38); if (!o.one) line(c, f, -38, .04); } }
  const D = c.data; D.even = true; by.forEach((l, i) => { if (l.length) hurt(c, { list: l }, { x: x * i, kb: 2, up: 2, stop: .08, big: true, tag: o.tag || 'combo' }); }); D.even = false; if (!o.keep) K.clear(); if (n) c.sfx('swing_l', { pitch: 1.5 }); return n;
}
/** Q: the lantern is replaced by three hungry claws: everybody near gets marks, then the stamp cuts them */
const soulCall = { clip: 'scythe_a_sig', dur: 1.5, cut: 1.10, cd: 11, walk: .2, turn: .1, armor: true, at: [[.05, c => c.sfx('dark', { pitch: 1.1 })], [.30, c => { c.fx.swirl({ at: c.pt(0), r: 3, h: 3, color: c.form.colors[0], core: c.form.colors[2], life: .6, speed: 1.4 }); c.sfx('wind_l', { vol: .6, pitch: .9 }); }],
  ...[.36, .45, .54, .63, .72].map((t, i) => [t, c => { hurt(c, { circle: 7.5 }, { x: .5, kb: 0, pull: 3, stop: 0, soft: true }); c.sfx('tick', { pitch: .8 + i * .15, vol: .7 }); const at = c.pt(.2, 0, 2.7); c.foes(c.me.pos, 7.5 * c.k).slice(0, 7).forEach((f, j) => { if (!f.dead && (i + j) % 2) c.fx.beam({ from: mid(f, .9), to: at, w: .07, color: c.form.colors[0], core: c.form.colors[2], life: .12 }); }); }]),
  [.86, c => { const at = onGround(c, c.pt(0)); hurt(c, { circle: 6 }, { x: 15, kb: 3, up: 3, stop: .09, big: true }); glow(c, at, 6.2); thump(c, at, 3, { crack: 2.6, glow: c.form.colors[0] }); c.sfx('quake_s'); c.shake(.36, .25); }], [.97, c => { harvest(c, 2.6, { tag: 'sig', keep: true, one: true }); }], [1.07, c => { if (harvest(c, 2.6, { tag: 'sig', one: true, tilt: -38 })) c.shake(.3, .2); }]] };
/** Reaping Day: a scythe as big as a house. It mows from right to left, turns over, mows back, rises and comes down */
function reaper(c) {
  const F = c.form, time = clock(c), k = 3.8 * c.k, G = steer(c, 3.8), at = y => G.o.localToWorld(new V3(0, y, .1)), tr = c.fx.trail({ base: () => at(.75), tip: () => at(1.5), color: F.colors[0], core: F.colors[2], life: .2 }); G.A.scale.setScalar(.001);
  c.ent({ obj: G.A, update(e, dt) {
    const T = time(dt); G.A.position.copy(c.pt(.5, 0, 1.9)); G.A.scale.setScalar(k * track(T, [[.5, .001], [.95, 1], [3.05, 1], [3.35, .001]])); if (T > 3.35) return false;
    G.set(c.me.yaw + RAD * track(T, [[.95, -112], [1.08, -124], [1.32, 116], [1.75, 124], [1.85, 126], [2.09, -114], [2.45, 0]]), track(T, [[.5, 20], [1.0, 80], [1.08, 84], [1.32, 90], [1.6, 60], [1.85, 84], [2.09, 90], [2.45, -14], [2.58, -20], [2.68, 94]]), track(T, [[1.32, 90], [1.75, -90], [2.09, -90], [2.45, 0]]));
  }, end() { tr.stop(); } });
}

// ---------- b: wheels and moons ----------
/** the third hit: the scythe flies out as a wheel and comes back into the hand (made at .30, caught at .86) */
function wheelOut(c) {
  const F = c.form, time = clock(c), yaw = c.me.yaw, g = new THREE.Group(), w = wrap(c, F.model, .8, 1.15), A = c.pt(.9, 0, 1), once = new Set(), p = A.clone(), t = c.me.target, L = t && !t.dead ? clamp(flat(c.me.pos, t.pos) / c.k + .8, 5, 9) : 7.5, D = .56; let back = false, beat = 0; g.add(w); g.rotation.order = 'YXZ'; g.position.copy(A);
  const tr = ribbon(c, w, .1, 1.1, { life: .1 }); c.ent({ obj: g, update(e, dt) {
    const T = time(dt) - .30, u = lim(T / D), H = u < .5 ? A : c.pt(.6, 0, 1).lerp(A, 2 - 2 * u); p.copy(from(H, yaw, L * (1 - Math.abs(2 * u - 1) ** 2.4) * c.k, -1.5 * Math.sin(TAU * u) * c.k)); g.position.copy(p); g.rotation.set(-.28, yaw, .16 * Math.cos(TAU * u)); w.rotation.set(0, -T * 30, PI / 2);
    if (u >= .5 && !back) { back = true; once.clear(); } plain(c, { circle: 2, at: p }, { x: 1.6, kb: back ? 1 : 3, stop: .035, once, tag: 'combo' });
    if ((beat -= dt) <= 0) { beat = .1; c.fx.slash({ at: p.clone(), yaw: yaw - T * 30, r: 2, w: .8, from: 172, to: -172, color: F.colors[0], core: F.colors[2], kind: 'moon', life: .17, sweep: .07 }); c.sfx('swing_s', { at: p, pitch: 1.4, vol: .35 }); } if (u >= 1) return false;
  }, end() { tr.stop(); } });
}
/** the right mouse button: the wheel stays on the spot and saws */
function saw(c, P) {
  const F = c.form, sp = c.run_.speed, yaw = c.me.yaw, g = new THREE.Group(), w = wrap(c, F.model, .8, 1.6), A = c.pt(.9, 0, 1.1), Q = P.clone().setY(P.y + 1.15 * c.k), IN = .16, LEN = 2.35; let T = 0, beat = 0, n = 0, sw = null; g.add(w); g.rotation.order = 'YXZ'; g.position.copy(A); const tr = ribbon(c, w, .1, 1.1, { life: .1 });
  c.ent({ obj: g, update(e, dt) {
    T += dt * (T < IN ? sp : 1); const u = lim(T / IN), o = lim((T - IN - LEN) / .14); g.position.lerpVectors(A, Q, u); g.position.y += Math.sin(PI * u) * .5; g.rotation.set(-.36 + .1 * Math.sin(T * 5), yaw, .1 * Math.cos(T * 5)); w.rotation.set(0, -T * 27, PI / 2); w.scale.setScalar(1.6 * c.k * (1 + .18 * soft((T - IN - LEN + .3) / .3)) * (1 - o)); if (u < 1) return;
    if (!sw) { sw = c.fx.swirl({ at: P, r: 2.9, h: 1.6, color: F.colors[0], core: F.colors[2], life: LEN, speed: 1.5 }); thump(c, P.clone(), 2); }
    if (o === 0 && (beat -= dt) <= 0) { beat = .2; n++; plain(c, { circle: 2.7, at: Q }, { ...TICK, x: .85, pull: 4, soft: n % 2 === 0 }); c.fx.slash({ at: Q.clone(), yaw: n * 2, r: 2.7, w: 1, from: 175, to: -175, color: F.colors[0], core: F.colors[2], kind: 'moon', life: .2, sweep: .08 }); c.sfx('swing_m', { at: Q, pitch: 1.3, vol: .4 }); }
    if (o > 0 && !e.burst) { e.burst = true; plain(c, { circle: 3.1, at: P }, { ...ZONE, x: 4, kb: 6, up: 4, stop: .05, big: true }); glow(c, P, 3.3, { life: .3 }); c.fx.shards({ at: Q, n: 12, colors: F.bits, speed: 8, up: 5, size: .2, life: .6, glow: true }); c.sfx('shatter_s', { at: P }); c.shake(.2, .15); } if (o >= 1) return false;
  }, end() { tr.stop(); sw?.stop(); } });
}
/** a moon comes out of the ground, stands in the air and falls. t = [comes, is up, begins to fall, hits the ground] in clip times, beats = [[time, what happens], ...] */
function moon(c, P, o) {
  const time = o.from === undefined ? clock(c) : null, R = o.k * c.k, w = new THREE.Group(), [u0, u1, f0, f1] = o.t, top = o.top * c.k, beats = (o.beats || []).slice(); let T = o.from ?? 0, pop = o.from !== undefined ? 0 : 1; w.add(c.prop('moon')); w.rotation.order = 'YXZ'; w.rotation.y = c.me.yaw + PI; w.position.copy(P).setY(P.y - 1.3 * R); w.scale.setScalar(R);
  return c.ent({ obj: w, update(e, dt) {
    T = time ? time(dt) : T + dt; pop = Math.min(1, pop + dt * 9); let y, sx = 1, sy = 1; if (T < f0) { const u = lim((T - u0) / (u1 - u0)); y = mix(-1.3 * R, top, ease(u)) + .5 * soft((T - f0 + .16) / .16); w.rotation.z = .09 * Math.sin(T * 3.4); sy = 1 + .1 * Math.sin(PI * u); }
    else if (T < f1) { y = mix(top + .5, .3 * R, ((T - f0) / (f1 - f0)) ** 2); sy = 1.16; sx = .92; w.rotation.z = 0; } else { const u = (T - f1) / .45; if (u >= 1) return false; const s = 1 - .45 * Math.exp(-9 * u) * Math.cos(12 * u), k = 1 - soft((u - .3) / .7); y = .3 * R * k; sy = s * k; sx = (2 - s) * k; }
    w.position.y = P.y + y; w.scale.set(R * sx * pop, R * sy * pop, R * sx * pop); while (beats.length && T >= beats[0][0]) beats.shift()[1]();
  } });
}
/** the moon is down: two or three waves, so that a boss feels all of it */
function crash(c, P, r, l, tag, calm) {
  const F = c.form; l.forEach((x, i) => { const go = () => { if (c.me.gone) return; plain(c, { circle: r * (1 + .12 * i), at: P }, { x, kb: i ? 3 : 7, up: i ? 0 : 6, stop: i ? .04 : .12, big: true, tag }); glow(c, P, r * (1.1 - .25 * i), { life: .42 - .06 * i }); }; if (i) c.after(.1 * i, go); else go(); });
  thump(c, P.clone(), r * .8, { n: 9, crack: r * .5, glow: F.colors[0] }); c.fx.shards({ at: P.clone().setY(P.y + .8), n: 16, colors: F.bits, speed: 9, up: 7, size: .28, life: .8, glow: true }); if (!calm) c.fx.boom({ at: P.clone().setY(P.y + .7), r: Math.min(3, r * .5), color: F.colors[0], color2: '#f2f0ff', core: '#ffffff', kind: 'light', life: .34 }); c.sfx('quake_l', { at: P }); c.sfx('shatter_m', { at: P, pitch: .8, vol: .7 }); c.shake(.55, .4); c.punch(6);
}
/** Q of all moon forms */
const moonrise = o => ({ clip: 'scythe_b_sig', dur: 1.9, cut: 1.62, cd: 12, walk: 0, turn: .1, armor: true, range: 10, at: [[.02, c => { const P = c.P = goal(c, 5.6, 4.6, 8); glow(c, P, o.r * .9, { h: .06, flat: true, life: .5, color: c.form.colors[1], core: c.form.colors[0] }); c.sfx('magic_l', { pitch: .8 });
  const lift = (x, up) => () => { plain(c, { circle: o.k * 1.75, at: P }, { x, kb: 1, up, stop: .03, tag: 'sig' }); c.sfx('quake_s', { at: P, pitch: .9 }); c.shake(.2, .2); }; moon(c, P, { k: o.k, top: o.k * 1.75, t: [.36, 1.02, 1.19, 1.32], beats: [[.46, () => { lift(3, 9)(); thump(c, P.clone(), o.k * 1.5, { crack: o.k * 1.2, n: 12 }); }], [1.0, lift(2, 7)], [1.32, () => crash(c, P, o.r, o.x, 'sig')]] }); o.more?.(c, P); }], [1.20, c => c.sfx('wind_l', { pitch: .8, vol: .7 })]] });

// ---------- b1: two wheels that are always there ----------
const twins = own('twins', c => {
  const F = c.form, g = new THREE.Group(), v = new V3(), q = new V3(), was = new V3(); let clock = 0;
  const W = [0, 1].map(i => { const w = new THREE.Group(), r = new THREE.Group(); w.rotation.order = r.rotation.order = 'YXZ'; r.add(c.prop('wheel')); w.add(r); g.add(w); return { i, w, r, p: c.pt(0, i ? 1 : -1, 1), st: 'orbit', t: 0, cool: i * .15, once: new Set(), a: new V3(), b: new V3(), A: new V3(), G: new V3(), h: 0 }; });
  const orbit = s => { const a = clock * 3.4 + s.i * PI, R = 2.45 * c.k; return q.set(c.me.pos.x + Math.sin(a) * R, c.me.pos.y + (.95 + .16 * Math.sin(clock * 2.1 + s.i * 2)) * c.k, c.me.pos.z + Math.cos(a) * R); };
  const lit = (s, on) => { if (on && !s.tr) { s.a.copy(s.p); s.b.copy(s.p); s.tr = c.fx.trail({ base: () => s.a, tip: () => s.b, color: F.colors[0], core: F.colors[2], life: .16 }); } else if (!on && s.tr) { s.tr.stop(); s.tr = null; } };
  return c.ent({ obj: g, W,
    send(i, G, o) { const s = W[i]; if (s.st === 'spin') return; Object.assign(s, { st: 'out', t: 0, ...o }); s.A.copy(s.p); s.G.copy(G); s.once.clear(); lit(s, true); c.sfx('swing_l', { at: s.p, pitch: 1.35, vol: .5 }); },
    spin(G, len, o) { for (const s of W) { Object.assign(s, { st: 'spin', t: 0, len, beat: 0, ...o }); s.G.copy(G); lit(s, true); } },
    update(e, dt) {
      const m = c.me; if (m.form !== F || m.gone) return false; clock += dt; for (const s of W) {
        s.t += dt; was.copy(s.p); let tilt = 0; if (s.st === 'out' || s.st === 'back') {
          const out = s.st === 'out', u = lim(s.t / (out ? s.d : .3)), G = out ? s.G : orbit(s); v.set(s.G.x - s.A.x, 0, s.G.z - s.A.z); if (!out) v.set(s.A.x - G.x, 0, s.A.z - G.z); v.normalize(); const b = Math.sin(PI * u) * s.bow * c.k * (out ? 1 : -1); s.p.lerpVectors(s.A, G, out ? Math.sin(u * PI / 2) : soft(u)); s.p.x += v.z * b; s.p.z -= v.x * b; tilt = out ? -.3 : .3;
          plain(c, { circle: 1.4, at: s.p }, { x: s.x, kb: out ? 2.5 : 1, stop: .03, once: s.once, tag: 'combo' }); if (u >= 1) { if (out) { s.st = 'back'; s.A.copy(s.p); s.once.clear(); } else { s.st = 'orbit'; lit(s, false); } s.t = 0; }
        } else if (s.st === 'spin') {
          const a = clock * (s.R > 2 ? 4.2 : 9) + s.i * PI, k = 1 - Math.exp(-13 * dt); s.p.x += (s.G.x + Math.sin(a) * s.R * c.k - s.p.x) * k; s.p.z += (s.G.z + Math.cos(a) * s.R * c.k - s.p.z) * k; s.p.y += (s.G.y + .9 * c.k - s.p.y) * k; tilt = -.3;
          if (s.t > .15 && s.x && s.i === 0 && (s.beat -= dt) <= 0) { s.beat = .2; s.n = (s.n || 0) + 1; plain(c, { circle: 2.5, at: s.G }, { ...TICK, x: s.x, pull: 4, soft: s.n % 2 === 0 }); c.sfx('swing_m', { at: s.G, pitch: 1.4, vol: .4 }); }
          if (s.t > s.len) { if (s.x && s.i === 0) { plain(c, { circle: 3.2, at: s.G }, { ...ZONE, x: s.x * 5, kb: 6, up: 4, stop: .05, big: true }); glow(c, s.G, 3.4, { life: .3 }); c.sfx('clang', { at: s.G, pitch: 1.2, vol: .6 }); c.shake(.2, .15); } s.st = 'back'; s.A.copy(s.p); s.bow = 1; s.x = s.x || .4; s.once.clear(); s.t = 0; }
        } else { const G = orbit(s); s.p.lerp(G, 1 - Math.exp(-16 * dt)); if ((s.cool -= dt) <= 0) { s.cool = .3; plain(c, { circle: 1.2, at: s.p }, { ...TICK, x: .3, kb: 1.5 }); } }
        v.copy(s.p).sub(was).setY(0); const d = v.length(); if (d > .001) { v.divideScalar(d); s.h += turned(Math.atan2(v.x, v.z) - s.h) * (1 - Math.exp(-20 * dt)); s.a.set(s.p.x + v.z * .4 * c.k, s.p.y, s.p.z - v.x * .4 * c.k); s.b.set(s.p.x - v.z * .4 * c.k, s.p.y, s.p.z + v.x * .4 * c.k); }
        s.w.position.copy(s.p); s.w.rotation.set(tilt, s.h, s.st === 'orbit' ? -.25 : 0); s.r.rotation.set(0, clock * (s.st === 'orbit' ? 11 : 26) * (s.i ? 1 : -1), PI / 2); s.w.scale.setScalar(c.k * (s.st === 'orbit' ? .95 : 1.25));
      }
    }, end() { for (const s of W) lit(s, false); } });
});
/** where a wheel is sent: a little past the enemy */
const aimAt = (c, more = 1.4) => { const P = goal(c, 7, 3.4, 8.4), y = yawTo(c.me.pos, P); P.y += .9 * c.k; return from(P, y, more * c.k); };

// ---------- b2: time ----------
/** what was hit now is hit once more 1.5 seconds later, and a blue cut runs over the same place */
function later(c, list, x, shape, draw, o = {}) {
  const F = c.form, at = c.me.pos.clone(), yaw = c.me.yaw, l = list.slice(); c.after(1.5, () => {
    if (c.me.gone || c.me.form !== F) return; draw(at, yaw); c.sfx('tick', { at, pitch: .75, vol: .7 }); const once = new Set(), q = l.filter(f => !f.dead); if (q.length) c.hit({ list: q, at }, { ...ZONE, x, kb: 1, once, kind: 'glass', ...o }); if (shape) c.hit({ ...shape, at, yaw }, { ...ZONE, x, kb: 1, once, kind: 'glass', ...o }); });
}
const blue = (c, o) => c.fx.slash({ r: 3.6, w: 1.3, color: CYAN, core: '#ffffff', kind: 'steel', life: .3, sweep: .1, ...o });
/** the blade moves like the hand of a clock: four ticks, each cuts its own piece of the circle */
const ratchet = (clip, left) => ({ clip, dur: .60, cut: .36, walk: .5, turn: .3, lunge: [[.02, .15, 1.1]], at: [[.01, glide], [.04, c => c.trail(true, { life: .14 })], ...[0, 1, 2, 3].map(i => [.092 + i * .042, c => {
  const s = left ? 1 : -1, a = s * (-108 + i * 54), b = a + s * 54, F = c.form; if (!i) { c.S = new Set(); c.L = []; } const q = { at: c.pt(.15, 0, .74), yaw: c.me.yaw, from: a - s * 3, to: b, tilt: -6 * s, pitch: 8, sweep: .03, life: .34 - i * .03 }; c.fx.slash({ ...q, r: 3.65, w: 1.7, color: F.colors[0], core: F.colors[2], kind: 'steel' }); c.sfx('tick', { pitch: 1 + i * .14, vol: .55 }); if (i === 1) c.sfx('swing_m', { pitch: 1.1, vol: .7 });
  c.L.push(...hurt(c, { arc: 58, r: 3.85, yaw: c.me.yaw + (a + b) / 2 * RAD }, { x: 1, kb: 2.5, stop: .03, once: c.S }));
}]), [.23, c => { const s = left ? 1 : -1; later(c, c.L, .8, { arc: 210, r: 3.8 }, (at, yaw) => blue(c, { at: at.clone().setY(at.y + .74 * c.k), yaw, from: -108 * s, to: 108 * s, tilt: -6 * s, pitch: 8 })); bits(c, left, 4); }], [.30, c => c.trail(false)]] });
/** a place where time stands still: a glass dome over a clock */
function bubble(c, P) {
  const g = new THREE.Group(), R = 4.5 * c.k, geo = new THREE.SphereGeometry(1, 22, 9, 0, TAU, 0, PI / 2), mat = new THREE.MeshBasicMaterial({ color: '#8fe0ff', transparent: true, opacity: .15, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), dome = new THREE.Mesh(geo, mat), dial = new THREE.Group(), H = c.prop('hour'), M = c.prop('minute'); dial.add(c.prop('clock'), H, M); g.add(dome, dial); g.position.copy(P); g.rotation.y = c.me.yaw; H.position.y = .05; M.position.y = .07; H.rotation.y = 1.1; M.rotation.y = -.5; const LEN = 2.6; let T = 0, beat = 0, out = false; g.scale.setScalar(.001);
  c.ent({ obj: g, update(e, dt) {
    T += dt; const u = ease(T / .16), o = lim((T - LEN) / .16), s = R * u * (1 + .12 * o); g.scale.set(s, s, s); mat.opacity = (.15 + .1 * Math.exp(-6 * T)) * (1 - o); const go = soft((T - LEN + .55) / .55); M.rotation.y = -.5 + (go ? 0 : .03 * Math.sin(T * 40)) - go * (TAU - .5); H.rotation.y = 1.1 - go * 1.1; dial.scale.setScalar(1 - o * .99);
    if (T < LEN && (beat -= dt) <= 0) { beat = .25; plain(c, { circle: 4.5, at: P }, { ...TICK, x: .3, stun: .5 }); c.sfx('tick', { at: P, pitch: .6, vol: .35 }); }
    if (T >= LEN && !out) { out = true; plain(c, { circle: 4.8, at: P }, { ...ZONE, x: 12, kb: 6, up: 5, stop: .08, big: true, kind: 'glass' }); glow(c, P, 5, { color: CYAN, life: .34 }); c.fx.shards({ at: P.clone().setY(P.y + 1.6), n: 14, colors: ['#bff2ff', '#ffffff', '#7fd4ff'], speed: 9, up: 5, size: .3, life: .7, r: 2, glow: true }); c.sfx('shatter_m', { at: P }); c.sfx('bell', { at: P, pitch: 1.2, vol: .6 }); c.shake(.32, .22); } if (o >= 1) return false;
  }, end() { geo.dispose(); mat.dispose(); } });
}
/** Rewind: a clock as big as a house, the hands run backwards until they strike twelve */
function dial(c, P) {
  const time = clock(c), g = new THREE.Group(), H = c.prop('hour'), M = c.prop('minute'), R = 7.6 * c.k; g.add(c.prop('clock'), H, M); g.position.copy(P); g.rotation.y = c.me.yaw; H.position.y = .06; M.position.y = .1; g.scale.setScalar(.001);
  c.ent({ obj: g, update(e, dt) { const T = time(dt), s = R * ease((T - .1) / .3) * (1 - soft((T - 2.95) / .3) * .999), u = lim((T - .46) / 1.6), a = TAU * 5 * (1 - soft(u)); g.scale.set(s, s * .5, s); M.rotation.y = -a; H.rotation.y = -a / 5; if (T > 3.25) return false; } });
}

// ---------- the seven forms ----------
const LIGHTS = { on: { hit: gleam, kill(c, f) { wisps(c).add(mid(f)); } }, off(c) { if (c.data.wisps) c.data.wisps.dead = true; } };
const TIP = ['Golden edge', 'The far end of the blade hurts 60 % more. Keep your distance'];
export default {
  id: 'scythe', name: 'Long Harvest', text: 'Wide half circles with a rhythm. The far end of the blade hurts the most.', kind: 'Reach', stats: { power: 3, speed: 3, reach: 5 },
  forms: {
    base: {
      name: 'Long Harvest', model: 'scythe', hands: 'R', dmg: 13.5, near: 2.25, range: 6.5, spark: 'steel', colors: ['#ffd05a', '#7a4a58', '#fff6da'], bits: ['#f4d67c', '#dcb257', '#9cc46a'], hold: 'scythe_idle', run: 'scythe_run', text: 'Wide half circles with a rhythm. The far end of the blade hurts the most.', mul: edge, on: { hit: gleam },
      lines: [['LMB', 'Two long cuts, then a whirl all around you'], ['RMB', 'Your scythe on a rope: it hooks everybody in front and pulls them in'], ['LMB in the air', 'A roll first, then the blade comes down'], TIP],
      combo: [reap('scythe_1', .68, .42, .24, true), reap('scythe_2', .68, .42, .24, false), whirl('scythe_3', .98, .68, .28, .42, .8, 1.5)], air: roll(), power: hook(),
    },
    a: {
      name: 'Wisplight', model: 'scythe_a', path: 'SPIRIT', hands: 'R', dmg: 17.5, near: 2.25, range: 7, spark: 'light', cut: 'spirit', colors: ['#bba8ff', '#5636b8', '#eff4ff'], bits: ['#cdbcff', '#8f7bff', '#f1ecff'], hold: 'scythe_a_idle', run: 'scythe_a_run', text: 'Beaten enemies free small lights. The lights hunt for you.', mul: edge, tick(c) { wisps(c); }, ...LIGHTS,
      lines: [['LMB', 'Two long cuts, then a scoop that throws enemies up and frees two lights'], ['Lights', 'They float around you and dart at enemies. Beaten enemies free more'], ['RMB', 'The hook on the rope. Everybody it catches gives you a light'], ['Q', 'Call Home: all lights rush into your lantern and burst'], TIP],
      combo: [reap('scythe_a_1', .66, .40, .23, true), reap('scythe_a_2', .66, .40, .23, false),
        { clip: 'scythe_a_3', dur: .96, cut: .66, walk: .3, turn: .25, lunge: [[.08, .28, 1.2]], tick: (c, t, dt) => whole(c, dt), at: [[.02, glide], [.15, c => c.trail(true, { life: .2 })], [.24, c => { chop(c, { from: -46, to: 132, r: 3.7, w: 1.8, life: .33, sweep: .08 }); c.sfx('magic_s', { pitch: 1.1, vol: .6 }); }], [.29, c => { const l = hurt(c, { arc: 125, r: 4 }, { x: 1.8, kb: 2, up: 7, stop: .08, big: true }); wisps(c).add(c.pt(2.4, 0, .6), 2 + Math.min(2, l.length >> 1)); thump(c, c.pt(2.4), 1.9); c.shake(.18, .15); }], [.44, c => c.trail(false)]] }],
      air: roll((c, at) => wisps(c).add(at.clone().setY(at.y + .5))), power: hook((c, l) => wisps(c).add(c.pt(4.5, 0, .8), clamp(l.length, 1, 3))), sig: callHome(wisps, 9, 1.4, { bell: 1.3 }),
    },
    a1: {
      name: 'Ghost Parade', model: 'scythe_a1', path: 'SPIRIT', hands: 'R', dmg: 19, near: 2.25, range: 7.5, spark: 'light', cut: 'spirit', colors: ['#8ff5e4', '#5636b8', '#fff3c8'], bits: ['#b9fff2', '#fff3c8', '#7be0d4'], hold: 'scythe_a1_idle', run: 'scythe_a1_run', text: 'The lights are little ghost beans now. They march behind you and fight.', mul: edge, tick(c) { parade(c); }, on: { hit: gleam, kill(c, f) { parade(c).add(f.pos); } }, off(c) { if (c.data.parade) c.data.parade.dead = true; },
      lines: [['LMB', 'Two cuts and a stamp: two more ghosts come and all of them charge'], ['Ghosts', 'They march behind you and headbutt. Beaten enemies join them'], ['RMB', 'The hook on the rope, and your ghosts jump on everybody it brings'], ['Q', 'Call Home: all ghosts leap to you and burst'], ['R', 'Parade: rows of ghosts trample everything, then a giant one falls down']],
      combo: [reap('scythe_a1_1', .66, .46, .325, true, { at: [[.04, c => { c.fx.slash({ at: c.pt(0, 0, 2.15), yaw: c.me.yaw, r: 1.9, w: .5, from: 180, to: -180, color: c.form.colors[2], core: '#ffffff', kind: 'steel', life: .22, sweep: .14 }); c.sfx('swing_s', { pitch: 1.3, vol: .5 }); }]] }), reap('scythe_a1_2', .64, .42, .23, false),
        { clip: 'scythe_a1_3', dur: .96, cut: .66, walk: .25, turn: .25, lunge: [[.08, .36, 1.3]], tick: (c, t, dt) => whole(c, dt), at: [[.14, c => c.trail(true)], [.28, c => c.sfx('bell', { pitch: 1.5, vol: .4 })], [.40, c => { c.trail(false); const at = thump(c, c.pt(.8), 3.2, { crack: 1.8, glow: c.form.colors[0] }); hurt(c, { circle: 4.3 }, { x: 2.2, kb: 4, up: 4, stop: .09, big: true }); glow(c, at, 4.5); const G = parade(c); G.add(c.pt(-1.2, .9)); G.add(c.pt(-1.2, -.9)); G.rush(1.3); c.sfx('bass', { vol: .9 }); c.shake(.28, .2); }]] }],
      air: roll(c => parade(c).add(c.pt(1))), power: hook(c => { const G = parade(c); G.add(c.pt(-1)); G.rush(1.8); }), sig: callHome(parade, 20, 2.9, { bell: 1 }),
      ult: { clip: 'scythe_a1_ult', dur: 3.3, cut: 2.95, charge: 45, walk: 0, turn: 0, lock: true, armor: true, range: 12, at: [[0, c => { safe(c, 3.2); c.sfx('bass', { pitch: .8 }); }], [.36, c => { c.fx.pillar({ at: onGround(c, c.pt(0)), r: .5, h: 8, color: c.form.colors[0], core: c.form.colors[2], life: .4 }); c.sfx('bell', { pitch: .8 }); c.R = stampede(c); }],
        ...[.62, 1.12, 1.52, 1.92].map((t, i) => [t, c => { c.R.row(13); c.sfx('bass', { pitch: .9 + i * .07 }); c.sfx('quake_s', { vol: .5, pitch: 1.1 }); glow(c, onGround(c, c.pt(0)), 2.6, { life: .3 }); c.shake(.2, .3); }]), [2.35, c => { c.P = onGround(c, c.pt(5.6)); giant(c, c.P); c.sfx('boing', { pitch: .5 }); }], [2.92, c => crash(c, c.P, 6.2, [26, 18], 'ult', true)]] },
    },
    a2: {
      name: 'Last Harvest', model: 'scythe_a2', path: 'SPIRIT', hands: 'R', dmg: 19.5, near: 2.25, range: 7.5, spark: 'void', colors: ['#ff5fa8', '#2b1747', '#ffe3f4'], bits: ['#ff9ccb', '#6b3a8f', '#ffe3f4'], hold: 'scythe_a2_idle', run: 'scythe_a2_run', text: 'Your hits leave marks. The last cut hits every mark at once, wherever it is.', mul: edge, tick(c) { seals(c); },
      on: { hit(c, f, h) { gleam(c, f, h); if (!c.data.even && (h.tag === 'combo' || h.tag === 'air' || h.tag === 'power' && h.x > 1 || h.tag === 'sig' && h.x < 1 || h.tag === 'ult')) mark(c, f, h.tag === 'combo' || h.tag === 'sig' ? 1 : 2); } }, off(c) { if (c.data.seals) c.data.seals.dead = true; },
      lines: [['LMB', 'Quick cuts, a low whirl, silence ... then one cut through all marks'], ['Marks', 'Every hit leaves a small sickle, up to five. More sickles, deeper cut'], ['RMB', 'The hook on the rope leaves two marks at once'], ['Q', 'Soul Call: five marks for everybody near you, then your stamp cuts them'], ['R', 'Reaping Day: a scythe as big as a house mows down everything']],
      combo: [reap('scythe_a2_1', .48, .28, .16, true, { x: .85 }), reap('scythe_a2_2', .48, .28, .16, false, { x: .85 }), whirl('scythe_a2_3', .64, .42, .18, .28, .5, .6, { up: .42, kb: 1, lift: 0, step: 1 }),
        { clip: 'scythe_a2_4', dur: 1.10, cut: .80, walk: .12, turn: .3, lunge: [[.33, .41, 1.4]], at: [[.10, c => { c.sfx('glint', { pitch: .7, vol: .8 }); c.fx.hit({ at: c.tip('R'), size: .8, kind: 'light', color: c.form.colors[0], core: '#ffffff' }); }], [.30, c => c.trail(true, { life: .24 })], [.375, c => mow(c, 122, -118, { r: 4.3, w: 2.1, sweep: .06, life: .34, sound: 'swing_l', pitch0: 1.15 })], [.41, c => { hurt(c, { arc: 235, r: 4.4 }, { x: 1.2, kb: 0, stop: .07 }); }], [.47, c => { c.trail(false); c.sfx('time_slow', { vol: .4 }); }],
          [.58, c => { if (harvest(c, 1.1)) { c.shake(.34, .22); c.punch(4); } }]] }],
      air: roll(), power: hook(), sig: soulCall,
      ult: { clip: 'scythe_a2_ult', dur: 3.5, cut: 3.04, charge: 45, walk: 0, turn: 0, lock: true, armor: true, range: 11, at: [[0, c => { safe(c, 3.4); c.sfx('dark', { pitch: .8 }); }], [.46, c => { c.fx.pillar({ at: onGround(c, c.pt(0)), r: .5, h: 9, color: c.form.colors[0], core: c.form.colors[2], life: .4 }); c.sfx('roar_s', { pitch: .7, vol: .6 }); reaper(c); }],
        ...[[1.12, 1.20, 1], [1.89, 1.97, -1]].flatMap(([a, t, s]) => [[a, c => { mow(c, -116 * s, 112 * s, { r: 10, w: 4.4, up: 1.3, sweep: .13, life: .4, sound: 'swing_l', pitch0: .7, rim: false }); c.sfx('wind_l', { pitch: .7 }); }], [t, c => { hurt(c, { arc: 230, r: 10.5 }, { x: 18, kb: 3, stop: .12, big: true }); c.fx.ring({ at: onGround(c, c.pt(3)), r: 7, h: .3, color: DUST, life: .34, kind: 'dust' }); c.sfx('hit_heavy'); c.shake(.5, .35); c.punch(-5); }]]),
        [2.46, c => c.sfx('glint', { pitch: .6 })], [2.60, c => chop(c, { at: c.pt(1, 0, 1.6), r: 9.5, w: 3.6, sweep: .08, life: .36 })], [2.67, c => { hurt(c, { line: 12.5, w: 4 }, { x: 13, kb: 3, up: 3, stop: .12, big: true }); c.fx.crack({ at: onGround(c, c.pt(1.5)), yaw: c.me.yaw, len: 10, w: .9, color: '#3a2146', glow: c.form.colors[0], life: 1.4 }); c.sfx('quake_l'); c.shake(.6, .4); c.punch(7); }],
        [2.78, c => harvest(c, 4, { tag: 'ult', keep: true, one: true })], [2.90, c => harvest(c, 4, { tag: 'ult', keep: true, one: true, tilt: -38 })], [3.02, c => { if (harvest(c, 4, { tag: 'ult', one: true, tilt: 80 })) c.shake(.4, .25); }]] },
    },
    b: {
      name: 'Moonwheel', model: 'scythe_b', path: 'MOON', hands: 'R', dmg: 20.5, near: 2.25, range: 8, spark: 'glass', cut: 'moon', colors: ['#dfe4ff', '#4152b4', '#fff6d0'], bits: ['#e8ecff', '#9fb0ff', '#fff6d0'], hold: 'scythe_b_idle', run: 'scythe_b_run', text: 'The third hit throws the scythe. It flies like a wheel and comes back.', mul: edge, on: { hit: gleam },
      lines: [['LMB', 'Two long cuts, then the scythe flies out as a wheel and comes back'], ['RMB', 'The wheel stays on one spot, pulls enemies in and saws'], ['Q', 'Moonrise: a moon throws everybody up and falls on them'], TIP],
      combo: [reap('scythe_b_1', .66, .40, .23, true), reap('scythe_b_2', .66, .40, .23, false),
        { clip: 'scythe_b_3', dur: 1.20, cut: .95, walk: .5, turn: .2, range: 9, at: [[.12, c => c.trail(true)], [.255, c => mow(c, 110, -95, { r: 2.7, w: 1.2, rim: false, sound: 'swing_l' })], [.30, c => { c.trail(false); c.setLook('none'); wheelOut(c); }], [.86, c => { c.setLook(null); c.fx.hit({ at: c.grip('R'), size: .7, kind: 'metal', color: c.form.colors[2] }); c.sfx('clang', { vol: .35, pitch: 1.4 }); }]] }],
      air: roll(), sig: moonrise({ k: 1.9, r: 5.4, x: [21, 13] }),
      power: { clip: 'scythe_b_power', dur: .92, cut: .60, cd: 5, walk: .4, turn: .15, range: 9, at: [[.10, c => c.trail(true)], [.235, c => mow(c, 110, -95, { r: 2.7, w: 1.2, rim: false, sound: 'swing_l' })], [.27, c => { c.trail(false); c.setLook('none'); saw(c, goal(c, 6, 2.6, 8.5)); }], [.60, c => { c.setLook(null); c.fx.hit({ at: c.grip('R'), size: .8, kind: 'light', color: c.form.colors[0], core: c.form.colors[2] }); c.sfx('glint', { vol: .6 }); }]] },
    },
    b1: {
      name: 'Twin Crescents', model: 'scythe_b1', path: 'MOON', hands: 'R', dmg: 18, near: 2.25, range: 8, spark: 'glass', cut: 'moon', colors: ['#ffe29a', '#3a4bb8', '#ffffff'], bits: ['#fff0b8', '#ffd36a', '#ffffff'], hold: 'scythe_b1_idle', run: 'scythe_b1_run', text: 'Two moon wheels always circle around you. Your cuts send them out.', mul: edge, on: { hit: gleam }, tick(c) { twins(c); }, off(c) { if (c.data.twins) c.data.twins.dead = true; },
      lines: [['LMB', 'Every cut sends out a wheel, the third one sends both in a big curve'], ['Wheels', 'They always circle around you and hurt everybody they touch'], ['RMB', 'Both wheels stay on one spot, pull enemies in and saw'], ['Q', 'Moonrise: a bigger moon, and the wheels hold everybody under it'], ['R', 'Full Moon: its light hits everybody again and again, then it falls']],
      combo: [[true, 0], [false, 1]].map(([left, w], i) => reap('scythe_b1_' + (i + 1), .58, .34, .20, left, { x: .9, then: c => twins(c).send(w, aimAt(c), { d: .22, x: .6, bow: w ? -1.3 : 1.3 }) })).concat([{ clip: 'scythe_b1_3', dur: .92, cut: .62, walk: .4, turn: .25, lunge: [[.06, .34, 1.2]], tick: (c, t, dt) => whole(c, dt), at: [[.04, c => { c.trail(true, { life: .18 }); c.fx.slash({ at: c.pt(0, 0, 1.9), yaw: c.me.yaw, r: 2.5, w: .8, from: -190, to: 190, color: c.form.colors[0], core: '#ffffff', kind: 'moon', life: .28, sweep: .22 }); c.sfx('swing_m', { pitch: 1.2 }); }],
        [.33, c => { mow(c, -160, 160, { sweep: .1, life: .3, sound: 'swing_l' }); }], [.36, c => { hurt(c, { circle: 3.8 }, { x: 1.3, kb: 5, up: 3, stop: .07, big: true }); const G = aimAt(c, 2); twins(c).send(0, G, { d: .3, x: 1, bow: 3 }); twins(c).send(1, G, { d: .3, x: 1, bow: -3 }); bits(c, true, 8); c.shake(.2, .16); }], [.48, c => c.trail(false)]] }]),
      air: roll((c, at) => twins(c).spin(at, .5, { x: .4, R: .9 })), power: { clip: 'scythe_b1_power', dur: .82, cut: .48, cd: 5, walk: .5, turn: .2, range: 9, at: [[.10, c => c.trail(true)], [.18, c => chop(c, { r: 3 })], [.22, c => { const P = goal(c, 6, 2.6, 8.5); c.trail(false); twins(c).spin(P, 2.1, { x: .95, R: .95 }); c.fx.swirl({ at: P, r: 2.6, h: 1.7, color: c.form.colors[0], core: c.form.colors[2], life: 2.1, speed: 1.6 }); c.sfx('wind_l', { pitch: 1.2 }); }]] },
      sig: moonrise({ k: 2.3, r: 6, x: [24, 15], more: (c, P) => c.after(.3, () => twins(c).spin(P, 1.25, { x: .6, R: 3 })) }),
      ult: { clip: 'scythe_b1_ult', dur: 3.7, cut: 3.32, charge: 45, walk: 0, turn: 0, lock: true, armor: true, range: 11, at: [[0, c => { safe(c, 3.6); c.sfx('magic_l', { pitch: .7 }); }], [.40, c => {
        const P = c.P = goal(c, 8.4, 7.4, 9.5), beat = i => () => { plain(c, { circle: 8.6, at: P }, { x: 5, pull: 5, stop: .04, tag: 'ult' }); glow(c, P, 8.8, { life: .46 }); c.fx.light({ at: P.clone().setY(P.y + 5), color: c.form.colors[0], power: 3, r: 16, life: .35 }); c.sfx('bell', { at: P, pitch: .7 + i * .09 }); c.shake(.16, .2); };
        thump(c, P.clone(), 4, { n: 12, crack: 3 }); c.sfx('quake_l', { pitch: 1.2, vol: .7 }); twins(c).spin(P, 2.4, { x: 0, R: 4.6 }); moon(c, P, { k: 3.2, top: 4.9, t: [.46, 1.45, 2.78, 2.95], beats: [[.95, beat(0)], [1.33, beat(1)], [1.71, beat(2)], [2.09, beat(3)], [2.47, beat(4)], [2.95, () => { crash(c, P, 8, [36, 23, 15], 'ult'); c.fx.pillar({ at: P, r: 3, h: 12, color: c.form.colors[0], core: '#ffffff', life: .5 }); }]] }); }], [2.72, c => c.sfx('wind_l', { pitch: .6 })]] },
    },
    b2: {
      name: 'Hourcutter', model: 'scythe_b2', path: 'MOON', hands: 'R', dmg: 17, near: 2.25, range: 7.5, spark: 'metal', colors: ['#ffc94f', '#20306e', '#d6f8ff'], bits: ['#ffe08a', '#8fe9ff', '#ffffff'], hold: 'scythe_b2_idle', run: 'scythe_b2_run', text: 'The blade is the hand of a clock. Every cut happens again a moment later.', mul: edge,
      on: { hit(c, f, h) { gleam(c, f, h); if (h.tag === 'ult' || h.tag === 'up') return; const D = c.data, l = D.log = D.log || [], t = c.run.clock; l.push({ t, f, x: h.x }); while (l.length && (l[0].t < t - 5 || l.length > 600)) l.shift(); } },
      lines: [['LMB', 'Two ticking cuts and a stroke of twelve'], ['Again', 'A moment later the same cut hits the same enemies once more'], ['RMB', 'Time stops in a big bubble until it bursts'], ['Q', 'Moonrise, and the same moon falls a second time'], ['R', 'Rewind: all damage of the last five seconds happens again']],
      combo: [ratchet('scythe_b2_1', true), ratchet('scythe_b2_2', false), { clip: 'scythe_b2_3', dur: .90, cut: .60, walk: .25, turn: .25, lunge: [[.12, .32, 1.3]], at: [[.02, glide], [.22, c => c.trail(true, { life: .18 })], [.29, c => chop(c, { r: 3.9, w: 1.7, life: .3 })],
        [.34, c => { const at = thump(c, c.pt(2.6), 2.5, { crack: 1.3 }), l = hurt(c, { line: 4.9, w: 3 }, { x: 2.2, kb: 5, up: 4, stop: .09, big: true }); c.sfx('bell', { pitch: .8 }); c.shake(.3, .2); later(c, l, 1.75, { line: 4.9, w: 3 }, (p, yaw) => { blue(c, { at: from(p, yaw, .2 * c.k).setY(p.y + c.k), yaw, r: 3.9, w: 1.6, from: 118, to: -22, tilt: 90, sweep: .07 }); glow(c, at, 2.4, { color: CYAN, life: .3 }); c.sfx('bell', { at, pitch: 1.2, vol: .6 }); }, { big: true, up: 2 }); }], [.46, c => c.trail(false)]] }],
      air: roll((c, at) => later(c, [], 2, { line: 4.6, w: 2.9 }, (p, yaw) => { blue(c, { at: from(p, yaw, .2 * c.k).setY(p.y + c.k), yaw, r: 3.4, from: 118, to: -22, tilt: 90, sweep: .07 }); glow(c, at, 2.4, { color: CYAN, life: .3 }); })),
      power: { clip: 'scythe_b2_power', dur: .92, cut: .60, cd: 6, walk: .3, turn: .1, range: 9, at: [[.12, c => c.sfx('magic_s', { pitch: .7 })], [.27, c => { const P = goal(c, 5, 3.6, 7); bubble(c, P); glow(c, P, 4.8, { color: CYAN, life: .3 }); c.sfx('time_slow'); c.shake(.18, .15); }]] },
      sig: moonrise({ k: 1.95, r: 5.4, x: [15, 9], more: (c, P) => { const F = c.form; c.after(3 / c.run_.speed, () => { if (!c.me.gone && c.me.form === F) moon(c, P, { k: 1.95, top: 3.6, from: 1.02, t: [.1, .2, 1.19, 1.32], beats: [[1.02, () => c.sfx('time_slow', { at: P, vol: .6 })], [1.32, () => crash(c, P, 5.4, [12, 7], 'zone')]] }); }); } }),
      ult: { clip: 'scythe_b2_ult', dur: 3.3, cut: 2.70, charge: 45, walk: 0, turn: 0, lock: true, armor: true, at: [[0, c => { safe(c, 3.0); c.sfx('time_slow'); }], [.08, c => { c.P = onGround(c, c.pt(0), .05); dial(c, c.P); glow(c, c.P, 8, { life: .5 }); c.sfx('magic_l', { pitch: .7 }); }],
        ...[.50, .66, .81, .95, 1.08, 1.20, 1.31, 1.41, 1.50, 1.58, 1.65].map((t, i) => [t, c => { c.sfx('tick', { pitch: 1.5 - i * .07, vol: .9 }); if (i % 2 === 0) { plain(c, { circle: 8.2, at: c.P }, { x: 1.4, pull: 2.5, stun: .4, stop: 0, soft: true, tag: 'ult' }); c.fx.slash({ at: c.pt(0, 0, .5), yaw: c.me.yaw + i * 1.9, r: 7.4, w: 1.1, from: -60, to: 60, color: CYAN, core: '#ffffff', kind: 'steel', life: .24, sweep: .1 }); } }]),
        ...[[2.16, 31], [2.36, 26], [2.56, 22]].map(([t, x], i) => [t, c => {
          if (!i) { const D = c.data, now = c.run.clock, m = c.M = new Map(); for (const q of D.log || []) if (now - q.t < 5 + 2.16 && !q.f.dead) m.set(q.f, Math.min(75, (m.get(q.f) || 0) + q.x)); if (D.log) D.log.length = 0; }
          const S = new Set(); for (const [f, y] of c.M) if (!f.dead && S.size < 40) { S.add(f); const near = flat(f.pos, c.P) < 8.4 * c.k; plain(c, { list: [f], at: c.P }, { x: (near ? x : 0) + y / 3, kb: 3, up: i === 2 ? 5 : 1, stop: .06, big: true, tag: 'ult' }); }
          plain(c, { circle: 8.2, at: c.P }, { x, kb: 3, up: i === 2 ? 5 : 1, stop: .1, big: true, tag: 'ult', once: S }); c.fx.slash({ at: c.pt(0, 0, .55), yaw: c.me.yaw, r: 8, w: 3.2, from: 182, to: -182, color: i % 2 ? CYAN : c.form.colors[0], core: '#ffffff', kind: 'steel', life: .32, sweep: .13 }); glow(c, c.P, 8.4, { life: .36 }); c.sfx('bell', { pitch: .62 + i * .1 }); if (i === 2) { c.sfx('quake_l'); c.fx.shards({ at: c.pt(0, 0, .5), n: 18, colors: c.form.bits, speed: 13, up: 7, size: .26, life: .8, glow: true }); } c.shake(.42 + i * .08, .28); c.punch(i === 2 ? 7 : 4);
        }])] },
    },
  },
};
