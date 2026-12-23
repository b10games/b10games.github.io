// The Keeping: the three moments the Dark King stopped one breath before they were over, and what it takes to let them go.
// On a desk at the edge of each lies the page he wrote about it. Read it, let it go, and the ink runs out of the letters:
// it was put there to hold on, and it does (waves of the creatures in actors/inkling.js). When the last of it has let go
// the moment simply goes on, and the wall of pages it held up flies off into the sun (end_films.js).
// Beside that: the twelve things on his stones, the goodbye he never sent, and the edge of the evening.
import { THREE, clamp, lerp, smooth, damp, dampAngle, worldMat, TAU } from '../core/engine.js';
import { Enemy } from '../actors/enemies.js';
import { inkOf, Script, inkBurst, surface } from '../world/ink.js';
import { writeIn } from '../actors/inkling.js';
import { MOMENTS } from '../world/end_world.js';
import { THINGS } from '../world/end_kept.js';
import { endSun } from '../world/sky.js';
import * as T from '../world/end_terrain.js';
import { momentFilm, arrivalFilm } from './end_films.js';

const V = THREE.Vector3, _v = new V(), rand = (a, b) => a + Math.random() * (b - a);
// what climbs out of the page: the first one Sprig lets go is the easiest, whichever it is
const WAVES = [
  [['inkling', 'inkling', 'inkling'], ['scribe', 'inkling', 'inkling']],
  [['inkling', 'inkling', 'inkling', 'inkling'], ['scribe', 'scribe', 'inkling', 'inkling']],
  [['scribe', 'inkling', 'inkling'], ['inkwell']]
];
const TITLE = { moss: 'THE INK OF A TUESDAY', kite: 'THE INK OF A WINDY DAY', rain: 'THE INK OF THE LAST RAIN' };
const DONE = { moss: 'Mossbrook, a Tuesday', kite: 'Aerie, a windy day', rain: 'Neon City, the last rain' };
const COL = '#b98cff', FARTHEST = 46;

export class Keeping {
  constructor(app, E) {
    this.app = app; this.E = E; this.run = null; this.want = null; this.throwBird = false; this.t = 0; this.bird = null; this.wrap = null; this.first = 0;
    this.desks = MOMENTS.map(id => { const M = E.moments[id], d = M.desk, [x, z] = M.toW(d.x, d.z); return { id, M, x, z, y: M.gy(d.x, d.z) }; });
    app.bus.on('keptGone', ({ id }) => { if (app.era === E) this.over(id); });
  }
  get S() { const p = this.app.prog; const E = p.end || (p.end = {}); if (!E.kept) E.kept = {}; return E; }
  get on() { return !!this.run; }
  count() { const S = this.S; return MOMENTS.filter(id => S[id]).length; }
  // ---------- where to go ----------
  nextDesk() { const p = this.app.player.pos, S = this.S; let b = null, d0 = 1e9; for (const q of this.desks) { if (S[q.id]) continue; const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < d0) { d0 = d; b = q; } } return b && !this.run ? [b.x, b.z, b.y + 3] : null; }
  nextThing() { const p = this.app.player.pos, K = this.S.kept; let b = null, d0 = 1e9; for (const q of THINGS) { if (K[q.id]) continue; const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < d0) { d0 = d; b = q; } } return b ? [b.x, b.z, b.gy + 3.4] : null; }
  emptyAt() { const Q = this.E.kept.empty; return [Q.x, Q.z, Q.top + 1.8]; }
  marks() {
    const S = this.S, X = this.app.explore, out = []; for (const q of this.desks) out.push({ kind: 'page', done: !!S[q.id], x: q.M.x, z: q.M.z, r: 12, name: DONE[q.id], sub: S[q.id] ? 'Let go' : 'A moment he will not let go' });
    for (const q of THINGS) if (S.kept[q.id] || X.seen(q.x, q.z)) out.push({ kind: 'keep', done: !!S.kept[q.id], x: q.x, z: q.z, r: 8, name: q.name[0].toUpperCase() + q.name.slice(1), sub: S.kept[q.id] ? 'It is over, and that was fine' : 'One of everything' });
    if (this.bird) { const [x, z] = this.emptyAt(); out.push({ kind: 'keep', x, z, r: 9, name: 'The empty stone', sub: 'Something lies on it' }); } return out;
  }
  // ---------- what is close enough to touch ----------
  near(p) {
    if (this.run || this.wrap) return null; let b = null, d0 = 2.7;
    for (const q of this.desks) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < d0 && q.M.state !== 'playing') { d0 = d; b = q; } }
    if (b) return b.who || (b.who = { id: 'page_' + b.id, name: 'his page', verb: 'Read', pos: new V(b.x, b.y + 0.4, b.z), cam: () => { const M = b.M, d = M.desk; return [M.w(d.x + 2.5, b.y - M.y + 2.5, d.z + 3.4), M.w(d.x - 2.6, b.y - M.y + 0.75, d.z - 3.2)]; } });
    const k = this.E.kept.near(p); if (!k) return null;
    if (k.id === 'log' || k.id === 'empty') { const bird = k.id === 'empty' && this.bird && !this.bird.fly; const id = bird ? 'endbird' : 'end' + k.id, w = this.whos || (this.whos = {}); return w[id] || (w[id] = { id, name: bird ? 'the paper bird' : k.name, verb: bird ? 'Pick up' : k.verb, pos: new V(k.x, k.y - 0.5, k.z) }); }
    return { id: 'keep_' + k.id, name: k.name, verb: k.verb, pos: new V(k.x, k.y, k.z), use: () => this.release(k.id) };
  }
  // ---------- one of everything ----------
  release(id) {
    const app = this.app, S = this.S, P = app.player; if (S.kept[id] || !this.E.kept.go(id)) return; S.kept[id] = 1; const q = THINGS.find(q => q.id === id); P.yaw = Math.atan2(q.x - P.pos.x, q.z - P.pos.z); P.cheerT = 0.5; app.hud.prompt(null);
    if (app.quests.state('everything') === -1) setTimeout(() => app.quests.start('everything'), 5200); app.save();
  }
  over(id) {
    const app = this.app, q = THINGS.find(q => q.id === id), n = THINGS.filter(q => this.S.kept[q.id]).length; if (q && q.line) app.hud.toast(q.line, '#ffd9a0'); app.prog.amber += 20; app.hud.item && app.hud.item('amber', 20); app.bus.emit('keptCount', { n });
    if (n >= THINGS.length) this.lay(true);
  }
  // when all twelve are gone, something lies on the thirteenth stone
  lay(fresh) { const S = this.S; if (this.bird || S.bird || THINGS.some(q => !S.kept[q.id])) return; const Q = this.E.kept.empty; this.bird = new PaperBird(this.E.scene, Q.x, Q.top, Q.z, Math.atan2(T.DOOR.x - Q.x, T.DOOR.z - Q.z)); if (fresh) { this.app.bus.emit('birdLaid', { p: { x: Q.x, y: Q.top, z: Q.z } }); setTimeout(() => this.app.hud.toast('Far away, on the <b>empty stone</b> beside the Door, something has been laid down.', '#fff0c8'), 3800); } }
  // ---------- letting a moment go ----------
  start(id) {
    const app = this.app, q = this.desks.find(d => d.id === id), n = this.count(); if (this.run || this.S[id] || q.M.state !== 'kept') return; const I = inkOf(app), sc = app.scene;
    const R = this.run = { q, id, n, waves: WAVES[Math.min(2, n)], i: -1, next: 2.3, foes: [], coming: 0, queue: [], total: 1, t: 0, away: 0, over: 0, won: false, rings: [], pool: I.add(q.x, q.z, 3.1, { grow: 2.0, life: Infinity, rag: 1, stick: 0.72 }) };
    // the words run out of the page, round and round the desk
    R.rings = [0, 1, 2].map(i => ({ s: new Script(sc, { row: [3, 1, 4][i], h: Script.fit(1.1 + i * 0.5, 0.42, [3, 1, 4][i]), n: 46, glow: '#a066ff' }), r: 1.1 + i * 0.5, y: 1.5 - i * 0.42, v: (i % 2 ? -1 : 1) * (0.9 - i * 0.16) }));
    q.M.desk.empty(true); app.hud.toast('The ink <b>will not let go!</b>', COL); app.cam.shake(0.45); app.bus.emit('inkRise', { p: { x: q.x, y: q.y + 1, z: q.z }, id }); inkBurst(app.fx, q.x, q.y + 1.3, q.z, 26, 5, { up: 1.5 });
  }
  wave() { const R = this.run, L = R.waves[++R.i]; R.total = 0; L.forEach((kind, i) => R.queue.push({ kind, t: i * 0.42, i, n: L.length })); this.app.bus.emit('inkWave', { i: R.i, n: R.waves.length }); }
  // a free place in front of Sprig, out of everybody's way
  spot(i, n, r0, ahead) { const P = this.app.player, q = this.run.q, C = this.app.camera.position, a0 = ahead ? Math.atan2(P.pos.x - C.x, P.pos.z - C.z) : Math.atan2(P.pos.x - q.x, P.pos.z - q.z); for (let k = 0; k < 24; k++) { const a = a0 + (i - (n - 1) / 2) * 0.95 + (k ? rand(-0.6, 0.6) * (1 + k * 0.1) : 0), r = r0 + (k ? rand(-1.5, 4) : 0), x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r; if (this.E.isSafe(x, z) && Math.hypot(x - P.pos.x, z - P.pos.z) > 2.6) return [x, z]; } return [q.x + Math.sin(a0) * r0, q.z + Math.cos(a0) * r0]; }
  spawn(kind, x, z, o = {}) {
    const app = this.app, R = this.run; if (!R) return; const e = new Enemy(app, kind, x, z, null); e.K = Object.assign({}, e.K, { sight: 90 }); e.pos.y = surface(app.era, x, z) + (e.K.fly || 0); e.aggro = true; e.state = 'chase'; e.st = 0; e.cool = 1.1 + Math.random() * 1.2; e.home.set(R.q.x, 0, R.q.z); e.grow = 0.08; e.root.scale.setScalar(0.08); if (o.jump) e.vel.y = 6.5;
    e.kid = (k, a, b, oo) => { if (this.run === R && !R.won) this.spawn(k, a, b, oo); }; app.combat.enemies.push(e); R.foes.push(e); R.total += e.maxHp; app.bus.emit('ink', { s: 'emerge', p: e.pos, k: e.r }); return e;
  }
  update(dt, wdt) {
    const app = this.app, P = app.player, play = app.state === 'play'; this.t += dt; if (this.bird) this.bird.update(dt, app.fx); this.edge(dt);
    if (play && this.throwBird && this.bird) { this.throwBird = false; this.bird.go(app); this.S.bird = 1; P.cheerT = 1.4; app.bus.emit('birdFly', { p: this.bird.g.position }); app.save(); }
    if (this.bird && this.bird.done) { this.bird.dispose(); this.bird = null; app.hud.toast('It flew straight into the sun, and did not come back. <b>That was what it was for.</b>', '#fff0c8'); }
    if (play && this.want) { const id = this.want; this.want = null; this.start(id); }
    const R = this.run; if (!R) return; R.t += dt; const q = R.q;
    for (const g of R.rings) { const k = clamp(R.t / 1.4, 0, 1), gr = 1 + smooth(0.8, 3, R.t) * 1.3; g.s.ring(q.x, q.y + g.y - smooth(0.8, 3, R.t) * g.y * 0.72, q.z, g.r * gr, { turn: R.t * g.v, wave: 0.05, k }); g.s.set({ a: R.won ? clamp(1 - R.over * 1.4, 0, 1) : 1, hot: R.t < 2.4 ? 0.7 : 0.12 }); }
    if (R.won) { R.over += dt; if (R.over > 1.3 && P.ground && !app.combat.act && play && P.mode !== 'ko') this.film(); return; }
    if (P.mode === 'ko') { app.koSpot = this.back(q); this.stop(false); return; }
    if (R.next > 0 && (R.next -= wdt) <= 0) this.wave();
    for (const w of R.queue) { if ((w.t -= wdt) > 0) continue; w.gone = true; R.coming++; const [x, z] = this.spot(w.i, w.n, w.kind === 'inkwell' ? 7.5 : 5.2, w.kind === 'inkwell'); writeIn(app, x, z, () => { if (this.run !== R) return; R.coming--; this.spawn(w.kind, x, z); }); app.bus.emit('ink', { s: 'write', p: { x, y: q.y, z }, k: 0.7 }); } R.queue = R.queue.filter(w => !w.gone);
    for (const e of R.foes) if (e.grow < 1 && e.alive) { e.grow = Math.min(1, e.grow + wdt * 3); e.root.scale.setScalar(e.grow * (1 + Math.sin(e.grow * Math.PI) * 0.22)); }
    const alive = R.foes.filter(e => e.alive && e.state !== 'dying'), left = alive.length + R.coming + R.queue.length; let hp = 0; for (const e of alive) hp += Math.max(0, e.hp);
    if (R.i >= 0 && R.next <= 0 && !left) { if (R.i >= R.waves.length - 1) { this.win(); return; } R.next = 1.9; }
    app.hud.boss({ name: TITLE[R.id], title: R.i < 0 || R.next > 0 ? 'It is coming out of the page' : 'Wave ' + (R.i + 1) + ' of ' + R.waves.length + '  ·  ' + left + ' left', hp: R.i < 0 || R.next > 0 ? R.total : hp + (R.coming + R.queue.length) * 60, maxHp: Math.max(R.total, hp + (R.coming + R.queue.length) * 60, 1), color: COL });
    // (whoever walks away from it leaves it as it was)
    const d = Math.hypot(P.pos.x - q.x, P.pos.z - q.z); if (d > FARTHEST) { if (!R.away) app.hud.toast('The ink is running back into the page...', COL); R.away += dt; if (R.away > 3.2) this.stop(false); } else R.away = 0;
  }
  back(q) { const M = q.M, d = M.desk, [x, z] = M.toW(d.x + 1.4, d.z + 6); return { x, z, a: Math.atan2(q.x - x, q.z - z), text: 'The ink ran back into the page. <b>Read it again</b> when you are ready.' }; }
  win() { const R = this.run, app = this.app, q = R.q; R.won = true; app.hud.boss(null); inkOf(app).drop(R.pool, 1.6, true); R.pool = null; app.bus.emit('inkWon', { p: { x: q.x, y: q.y + 1, z: q.z } }); app.fx.ring('gold', q.x, q.y + 0.2, q.z, 2.2, 26, 1.2, { vy: 1.4 }); app.player.cheerT = 1.0; for (const c of [...app.combat.enemies]) if (c.alive && Math.hypot(c.pos.x - q.x, c.pos.z - q.z) < 60 && !R.foes.includes(c)) c.remove(); }
  // it stops (won: the film comes next; otherwise everything runs back into the page)
  stop(won) {
    const R = this.run; if (!R) return; this.run = null; for (const g of R.rings) g.s.dispose(); if (R.pool) inkOf(this.app).drop(R.pool, 0.7); this.app.hud.boss(null);
    if (!won) { for (const e of R.foes) if (e.alive) e.remove(); R.q.M.desk.empty(false); this.app.bus.emit('inkBack', { p: { x: R.q.x, y: R.q.y + 1, z: R.q.z } }); }
  }
  film() {
    const R = this.run, { id, n, q } = R, app = this.app; this.stop(true); app.combat.clear();
    momentFilm(app, this.E, id, n, () => {
      const S = this.S; S[id] = 1; app.prog.checkpoint = { era: 'end', harp: 1, x: q.x + 2, z: q.z + 2, a: Math.PI, name: 'an empty page' };
      app.prog.amber += 80; app.prog.items.keptpage = (app.prog.items.keptpage || 0) + 3; app.hud.item('keptpage', 3); const m = this.count(); app.hud.toast(m >= 3 ? 'The last wall of pages is gone. <b>Nothing stands between Sprig and the Tree.</b>' : '<b>' + DONE[id] + '</b> is over. ' + (3 - m) + (m === 2 ? ' wall of pages is' : ' walls of pages are') + ' left.', '#ffd9a0');
      app.bus.emit('momentOver', { id, n: m }); this.E.sync(); app.quests.refresh(); app.save();
    });
  }
  // ---------- however far you walk ----------
  edge(dt) {
    const app = this.app, P = app.player, w = this.wrap, fade = document.getElementById('fade');
    if (w) {
      w.t += dt; if (!w.moved && w.t > 0.6) { w.moved = true; const a = Math.atan2(P.pos.x, P.pos.z) + Math.PI, r = T.FAR - 6, yaw = P.yaw, cy = app.cam.yaw; P.place(Math.sin(a) * r, Math.cos(a) * r, yaw); app.cam.snap(P.pos, cy); }
      if (w.moved && !w.lit) { w.lit = true; fade.style.opacity = 0; } if (w.t > 1.5) { this.wrap = null; fade.style.background = ''; fade.style.transition = ''; if (!this.S.edge) { this.S.edge = 1; app.hud.toast('However far you walk, <b>this evening brings you back.</b>', '#ffd9a0'); } } return;
    }
    if (app.state === 'play' && P.mode !== 'ko' && Math.hypot(P.pos.x, P.pos.z) > T.FAR && !this.run) { this.wrap = { t: 0 }; fade.style.transition = 'opacity .55s'; fade.style.background = '#ffe2b0'; fade.style.opacity = 1; app.bus.emit('edge', { p: P.pos }); }
  }
  // a new game, or this age for the first time in this session
  sync() { this.stop(false); this.want = null; if (this.bird) { this.bird.dispose(); this.bird = null; } this.lay(false); }
}

// ---------- the goodbye he never sent ----------
let BG = null;
function birdParts() {
  if (BG) return BG; const m = worldMat({ color: '#fbf0d6', double: true, wrap: 0.9, rim: 1.2, emissive: '#c8a878', ei: 0.35 }), g = (P) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); q.computeVertexNormals(); return q; };
  // (a folded crane: body and tail, neck and head, and two wings that hinge at the back)
  const body = [[0, 0.02, 0.13], [0.05, 0.1, 0], [0, 0, -0.13], [0, 0.02, 0.13], [0, 0, -0.13], [-0.05, 0.1, 0], [0, 0.02, -0.08], [0.018, 0.05, -0.12], [0, 0.23, -0.34], [0, 0.02, -0.08], [0, 0.23, -0.34], [-0.018, 0.05, -0.12]], neck = [[0, 0.02, 0.08], [0.02, 0.05, 0.12], [0, 0.26, 0.27], [0, 0.02, 0.08], [0, 0.26, 0.27], [-0.02, 0.05, 0.12], [0, 0.26, 0.27], [0.012, 0.235, 0.27], [0, 0.2, 0.37], [0, 0.26, 0.27], [0, 0.2, 0.37], [-0.012, 0.235, 0.27]], wing = (s) => [[0, 0, 0.09], [s * 0.38, 0.05, -0.03], [0, 0, -0.1], [0, 0, 0.09], [s * 0.2, 0.045, 0.07], [s * 0.38, 0.05, -0.03]];
  return (BG = { m, body: g([...body, ...neck]), l: g(wing(-1)), r: g(wing(1)) });
}
export class PaperBird {
  constructor(scene, x, y, z, a) { const B = birdParts(), g = this.g = new THREE.Group(); g.position.set(x, y + 0.02, z); g.rotation.y = a + 0.4; const b = new THREE.Mesh(B.body, B.m); b.castShadow = true; g.add(b); this.w = [-1, 1].map(s => { const h = new THREE.Group(); h.position.set(s * 0.045, 0.095, 0); const m = new THREE.Mesh(s < 0 ? B.l : B.r, B.m); m.castShadow = true; h.add(m); g.add(h); return h; }); g.scale.setScalar(1.25); scene.add(g); this.t = 0; this.fly = null; this.pose(0.55); }
  pose(a) { this.w[0].rotation.z = -a; this.w[1].rotation.z = a; }
  go(app) { const s = new V(); endSun(18, s); this.fly = { t: 0, v: new V(Math.sin(this.g.rotation.y) * 1.5, 1.6, Math.cos(this.g.rotation.y) * 1.5), s }; }
  update(dt, fx) {
    this.t += dt; const g = this.g, F = this.fly; if (!F) { this.pose(0.55 + Math.sin(this.t * 1.7) * 0.04); if (Math.random() < dt * 3) fx.one('gold', g.position.x + rand(-0.3, 0.3), g.position.y + rand(0, 0.4), g.position.z + rand(-0.3, 0.3), 0, 0.3, 0, { life: 1.4, scale: 0.7 }); return; }
    // round once over the Door, and off into the sun
    const t = F.t += dt, sp = lerp(2.4, 26, smooth(1.5, 7, t)), a = t < 3.4 ? this.g.rotation.y + dt * 1.9 : dampAngle(g.rotation.y, Math.atan2(F.s.x, F.s.z), 2, dt); g.rotation.y = a; F.v.set(Math.sin(a) * sp, lerp(1.7, sp * 0.17, smooth(3, 5, t)), Math.cos(a) * sp); g.position.addScaledVector(F.v, dt); g.rotation.z = damp(g.rotation.z, t < 3.4 ? -0.45 : 0, 3, dt); this.pose(0.25 + Math.sin(t * (t < 3 ? 15 : 9)) * 0.75); if (Math.random() < dt * 30) fx.one('gold', g.position.x, g.position.y, g.position.z, 0, -0.2, 0, { life: 1.5, scale: 0.8, range: 400 }); if (t > 11) this.done = true;
  }
  dispose() { this.g.removeFromParent(); }
}
