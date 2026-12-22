// Deliveries against the clock: something that is only any good for a little while. Sprig carries it on the head, stacked
// up and wobbling, and the bar at the top shows how long is left. Everybody on the list gets theirs with E (the clock
// stands still while beans talk). When the last one has it the run is won; too late, and it has to be made again.
// What there is to carry stands in RUNS; the words are in the story files (Tansy's stew: arms_story.js).
import { THREE, worldMat, tint, merge, place, clamp, TAU } from '../core/engine.js';

const V = THREE.Vector3, rand = (a, b) => a + Math.random() * (b - a);
export const RUNS = {
  stew: { era: 'forest', quest: 'stew', flag: 'stew', name: 'TANSY\'S STEW', color: '#ff9a4a', time: 90, to: ['fennick', 'thistle', 'juni'], who: { fennick: 'Old Fennick', thistle: 'Thistle', juni: 'Juni' }, prop: 'bowl',
    give: 'Give <b>$</b> a bowl of stew', tip: 'Follow the marker, and give each of them a bowl with <b>E</b>. <b>Shift</b> to sprint!', cold: 'The stew has gone cold. <b>Ask Tansy for three fresh bowls.</b>', hands: 'Not with bowls of stew on your head! <b>On foot.</b>', far: [150, 880, 330] }
};

// ---------- a bowl on its board ----------
let BOWL = null;
function bowlGeo() {
  if (BOWL) return BOWL; const L = [], wood = '#a8713e', dark = '#7c4e28';
  const pts = [[0.0, 0.0], [0.13, 0.0], [0.2, 0.035], [0.255, 0.1], [0.275, 0.175], [0.25, 0.175], [0.225, 0.11], [0.0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y));
  L.push(tint(place(new THREE.LatheGeometry(pts, 20), 0, 0.035, 0), wood)); L.push(tint(place(new THREE.TorusGeometry(0.263, 0.018, 6, 22), 0, 0.21, 0, Math.PI / 2, 0, 0), dark));
  L.push(tint(place(new THREE.CylinderGeometry(0.31, 0.31, 0.035, 20), 0, 0.0175, 0), '#c99a5e'));                                                                       // the board it stands on
  L.push(tint(place(new THREE.CylinderGeometry(0.245, 0.245, 0.02, 20), 0, 0.178, 0), '#e8853a'));                                                                       // the stew, and what swims in it
  const bits = [['#ffb347', 0.045], ['#ff7a2a', 0.04], ['#8fd65a', 0.035], ['#fff0c8', 0.04], ['#ffb347', 0.035], ['#8fd65a', 0.03], ['#ff7a2a', 0.045]];
  bits.forEach(([c, s], i) => { const a = i / 7 * TAU + 0.4, r = i % 2 ? 0.16 : 0.09; L.push(tint(place(new THREE.SphereGeometry(s, 7, 5), Math.cos(a) * r, 0.19, Math.sin(a) * r, 0, 0, 0, 1, 0.6, 1), c)); });
  return (BOWL = merge(L));
}
let mat = null; const bowl = () => { const m = new THREE.Mesh(bowlGeo(), mat || (mat = worldMat({ vc: true, wrap: 0.5, rim: 0.5 }))); m.castShadow = true; return m; };
const STEP = 0.225;

export class Deliveries {
  constructor(app) {
    this.app = app; this.run = null; this.stack = null; this.plates = []; this.t = 0;
    this.lx = this.lz = this.vx = this.vz = 0; this.was = new V(); this._p = new V();
    app.bus.on('era', () => this.stop());
  }
  get on() { return !!this.run; }
  get given() { const R = this.run; return R ? R.D.to.length - R.todo.length : 0; }
  wants(id) { return !!this.run && this.run.todo.includes(id); }
  promptFor(v) { return v && this.wants(v.id) ? this.run.D.give.replace('$', this.run.D.who[v.id] || v.name) : null; }

  // ---------- off and away ----------
  start(id) {
    const D = RUNS[id], app = this.app; if (!D || app.era.id !== D.era) return false; this.stop();
    this.run = { id, D, left: D.time, todo: D.to.slice(), beep: 11, t: 0 }; app.prog.flags[D.flag + 'Cold'] = 0;
    // the stack on Sprig's head (the leaves are folded away under it)
    const rig = app.player.rig; this.stack = new THREE.Group(); this.stack.position.y = 0.06; this.bowls = D.to.map(() => { const b = bowl(); this.stack.add(b); return b; }); rig.headSlot.add(this.stack);
    this.sprout = rig.sprout.visible; rig.sprout.visible = false; this.lx = this.lz = this.vx = this.vz = 0; this.was.copy(app.player.vel); this.lay();
    app.bus.emit('runStart', { id }); app.hud.toast(D.tip, D.color); if (app.quests) app.quests.refresh();
    return true;
  }
  // somebody gets theirs
  give(id, v) {
    const R = this.run; if (!R || !R.todo.includes(id)) return; R.todo = R.todo.filter(k => k !== id); const app = this.app, b = this.bowls.pop();
    if (b) { b.removeFromParent(); b.rotation.set(0, 0, 0);
      // (they hold it for a while)
      if (v && v.rig) { b.position.set(v.rig.hands[1] ? 0.02 : 0, 0.05, 0.12); b.scale.setScalar(0.9); v.rig.hands[1].add(b); this.plates.push({ b, t: 75 }); } }
    if (v && v.pos) app.fx.burst('heal', v.pos.x, v.pos.y + 1.2, v.pos.z, 10, 1.4, { up: 0.8 }); app.bus.emit('runGive', { id, n: this.given }); if (app.quests) app.quests.refresh();
    if (!R.todo.length) this.won();
  }
  won() {
    const R = this.run, D = R.D, F = this.app.prog.flags, app = this.app, left = Math.floor(R.left), best = F[D.flag + 'Best'] || 0, again = !!F[D.flag + 'Done'];
    F[D.flag + 'Done'] = 1; F[D.flag + 'Last'] = left; if (left > best) F[D.flag + 'Best'] = left; this.stop(true); app.bus.emit('runWon', { id: R.id, left });
    const pay = again ? 15 + left : 0; if (pay) app.prog.amber += pay;
    app.banner('Delivered!', left + (left === 1 ? ' second' : ' seconds') + ' to spare' + (again && left > best ? '  ·  a new best' : '') + (pay ? '  ·  +' + pay + ' Amber' : ''), 2800); if (app.save) app.save();
  }
  cold() { const R = this.run, app = this.app; app.prog.flags[R.D.flag + 'Cold'] = 1; this.stop(); app.bus.emit('runCold', { id: R.id }); app.hud.toast(R.D.cold, '#9fc4d8'); if (app.quests) app.quests.refresh(); }
  stop() {
    if (!this.run) return; this.run = null; this.app.hud.boss(null); const rig = this.app.player.rig; if (this.stack) { this.stack.removeFromParent(); this.stack = null; } this.bowls = []; rig.sprout.visible = this.sprout !== false;
  }

  // ---------- where to ----------
  target() {
    const R = this.run; if (!R) return null; const p = this.app.player.pos; let best = null, bd = 1e9;
    for (const id of R.todo) { const v = this.app.town.find(id); if (!v) continue; const d = Math.hypot(v.pos.x - p.x, v.pos.z - p.z); if (d < bd) { bd = d; best = [v.pos.x, v.pos.z, v.pos.y + 2.3]; } }
    return best;
  }
  // H, or E on a steed: not with this on your head
  noRide() { const R = this.run; if (!R) return false; if (this.t - (this.said || -9) > 2) { this.said = this.t; this.app.hud.toast(R.D.hands, R.D.color); this.app.bus.emit('nope'); } return true; }

  update(dt) {
    this.t += dt; for (const q of this.plates) if ((q.t -= dt) <= 0) { q.b.removeFromParent(); q.gone = true; } if (this.plates.length) this.plates = this.plates.filter(q => !q.gone);
    const R = this.run; if (!R) return; const app = this.app, P = app.player, D = R.D; this.wobble(dt);
    if (app.state === 'play' && !app.director) {
      R.t += dt; R.left -= dt; const f = D.far; if (P.mode === 'ko' || P.ride || R.left <= 0 || Math.hypot(P.pos.x - f[0], P.pos.z - f[1]) > f[2]) { this.cold(); return; }
      const s = Math.ceil(R.left); if (s < R.beep) { R.beep = s; app.bus.emit('runTick', { left: s }); }
    }
    const s = Math.max(0, Math.ceil(R.left)); app.hud.boss({ name: D.name, title: Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + '  ·  ' + R.todo.map(id => D.who[id]).join(', '), hp: R.left, maxHp: D.time, color: R.left < 15 ? '#ff5a4a' : D.color });
  }
  // the stack leans against every start, stop and turn, and springs back (much too far)
  wobble(dt) {
    const P = this.app.player, k = Math.min(dt, 0.033); if (!this.stack || k <= 0) return; const ax = clamp((P.vel.x - this.was.x) / k, -60, 60), az = clamp((P.vel.z - this.was.z) / k, -60, 60); this.was.copy(P.vel);
    const c = Math.cos(P.yaw), n = Math.sin(P.yaw), fx = ax * c - az * n, fz = ax * n + az * c;                       // (sideways and forwards, as Sprig sees it)
    this.vx += (-this.lx * 70 - this.vx * 4.2 - fx * 0.16) * k; this.vz += (-this.lz * 70 - this.vz * 4.2 - fz * 0.16) * k; this.lx = clamp(this.lx + this.vx * k, -0.3, 0.3); this.lz = clamp(this.lz + this.vz * k, -0.3, 0.3); this.lay();
    if (Math.random() < dt * 7 && this.bowls.length) { const b = this.bowls[this.bowls.length - 1]; b.getWorldPosition(this._p); this.app.fx.one('mist', this._p.x + rand(-0.12, 0.12), this._p.y + 0.3, this._p.z + rand(-0.12, 0.12), 0, 0.7, 0, { scale: 0.12, a: 0.28, life: 0.8, col: [1, 0.96, 0.9] }); }
  }
  lay() { let x = 0, z = 0; const t = this.t; (this.bowls || []).forEach((b, i) => { const u = (i + 1) * 0.62, sx = this.lx * u + Math.sin(t * 7 + i) * 0.006 * i, sz = this.lz * u + Math.cos(t * 6 + i) * 0.006 * i; b.position.set(x, i * STEP, z); b.rotation.set(sz * 0.9, i * 0.7, -sx * 0.9); x += sx * 0.5; z += sz * 0.5; }); }
}
