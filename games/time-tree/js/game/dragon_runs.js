// Three runs for Nimbus and Sprig in the open sky (once they have flown together):
//   The Long Splash     Lio has hung wreaths of cloud all along the waterfalls of the Cascades
//   The Morning Stair   round the Temple of First Light and up, over its spark, down the back and under it: what the
//                       seven brothers and sisters flew before breakfast, when there were seven
//   Halcyon's Round     round Stormcrown, under it and through the crown, against the storm bird herself
// Through the gold wreath and the clock starts. Every wreath plays the next note of the flight song, gives Nimbus its
// breath back and a push from behind; small white leaves on the wind show the way to the next one. Beat the time (or
// the bird) and Nimbus gets a coat in new colours. The best run is remembered, and flies along as a little star.
import { THREE, clamp, lerp, damp, smooth, rand, TAU, worldMat, glowMat, blobGeo, merge, tint, tubeGeo } from '../core/engine.js';
import { ROUTES } from './run_routes.js';
import { fmtTime } from './skyrings.js';
import { COATS } from '../actors/dragon_model.js';
import { haloTex } from '../world/hidden_isles.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), _a = new V(), _b = new V(), _c = new V(), _o = new THREE.Object3D(), GOLD = '#ffd66b', GIVE_UP = 45, AHEAD = 170, LEAVES = 40;
export const RUNS = {
  falls: { name: 'The Long Splash', who: 'Lio\'s kite', beat: 52, coat: 'dusk', amber: 80, win: 120, sub: 'Along the waterfalls of the Cascades', wet: [1, 8], beaten: 'FASTER THAN A KITE' },
  stair: { name: 'The Morning Stair', who: 'Cirrus', beat: 52, coat: 'aurora', amber: 100, win: 150, sub: 'Round the Temple of First Light, over it and under it', beaten: 'FASTER THAN CIRRUS' },
  storm: { name: 'Halcyon\'s Round', who: 'Halcyon', race: true, beat: 0, coat: 'storm', amber: 120, win: 200, sub: 'Round Stormcrown and under it, against the storm bird', beaten: 'FASTER THAN THE STORM' }
};
export const RUN_IDS = Object.keys(RUNS);

// a wreath: puffs of cloud, a thread of light wound round them, and small feathers that point the way
function wreath(r, seed) {
  let q = seed; const R = () => (q = (q * 16807) % 2147483647) / 2147483647, puffs = [], N = Math.round(r * 2.6), light = [];
  for (let k = 0; k < N; k++) { const a = (k + R() * 0.5) / N * TAU, d = r + 1.0 + (R() - 0.5) * 0.7, g = blobGeo(0.85 + R() * 0.65, seed + k, 2, 0.3, 0.9); g.translate(Math.cos(a) * d, Math.sin(a) * d, (R() - 0.5) * 0.9); puffs.push(tint(g, ['#ff9cc4', '#ffc58c', '#b79cff'][k % 3])); }
  light.push(new THREE.TorusGeometry(r, 0.2, 6, 72).toNonIndexed()); { const P = []; for (let i = 0; i <= 150; i++) { const u = i / 150 * TAU, w = u * 8; P.push([Math.cos(u) * (r + 1 + Math.cos(w) * 1.3), Math.sin(u) * (r + 1 + Math.cos(w) * 1.3), Math.sin(w) * 1.3, 0.1]); } light.push(tubeGeo(P, 4)); }
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3, g = new THREE.ConeGeometry(0.42, 1.9, 4); g.scale(1, 1, 0.3); g.rotateX(Math.PI / 2); g.rotateZ(a); g.translate(Math.cos(a) * (r - 0.8), Math.sin(a) * (r - 0.8), 0); light.push(g.toNonIndexed()); }
  for (const g of light) for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return [merge(puffs), merge(light)];
}

export class DragonRuns {
  constructor(app, era, R) {
    this.app = app; this.era = era; this.R = R; this.t = 0; this.run = null; this.near = {}; this.queue = []; this.last = new V(); this.hasLast = false; this.star = null; this.ready = false; this.seenRun = {};
    this.el = document.createElement('div'); this.el.id = 'hRuns'; this.el.className = 'ringsHud sky hidden'; this.el.innerHTML = '<small></small><b></b><span></span><i></i>'; app.hud.root.appendChild(this.el); this.shown = false; app.bus.on('era', () => { this.stop(''); this.hud(); });
    // the way through all the wreaths, metre by metre
    this.list = ROUTES.map(({ id, r, pts }) => {
      const P = pts.map(p => new V(...p)), n = P.length, c = new THREE.CatmullRomCurve3(P, false, 'centripetal'); c.arcLengthDivisions = (n - 1) * 80; const L = c.getLengths(), len = L[L.length - 1], m = Math.round(len), way = c.getSpacedPoints(m), at = P.map((_, i) => L[i * 80] / len * m);
      return { id, D: RUNS[id], r, P, way, m, at, rings: null };
    });
  }
  get S() { return this.app.prog.runs || (this.app.prog.runs = {}); }
  get open() { return !!this.app.prog.flags.nimFly; }
  get running() { return !!this.run; }
  won(id) { const s = this.app.prog.runs && this.app.prog.runs[id]; return !!(s && s.won); }
  best(id) { const s = this.app.prog.runs && this.app.prog.runs[id]; return s ? s.best || 0 : 0; }
  // the point s metres along, and the way it goes there
  point(r, s, out) { const i = clamp(s, 0, r.m - 0.001), k = Math.floor(i); return out.lerpVectors(r.way[k], r.way[Math.min(r.m, k + 1)], i - k); }
  dir(r, s, out) { const i = Math.floor(clamp(s, 1, r.m - 2)); return out.subVectors(r.way[i + 1], r.way[i - 1]).normalize(); }
  build() {
    this.ready = true; const G = {}, cloud = worldMat({ vc: true, wrap: 0.95, rim: 0.5, emissive: '#cfe0ff', ei: 0.08 }); this.mats = { next: glowMat('#ff9a1c', { k: 1.5, nofog: true }), after: glowMat('#2fb2ff', { k: 1.05, nofog: true }), far: glowMat('#7f8cf4', { k: 0.8 }), hit: glowMat('#a8ff70', { k: 2.2 }) };
    this.list.forEach((r, n) => { const [a, b] = G[r.r] || (G[r.r] = wreath(r.r, 31 + n * 7)); r.rings = r.P.map((p, i) => { const g = new THREE.Group(), w = new THREE.Mesh(a, cloud), l = new THREE.Mesh(b, this.mats.far), d = this.dir(r, r.at[i], new V()); g.position.copy(p); g.up.set(0, 1, 0); g.lookAt(_a.copy(p).add(d)); g.add(w, l); g.visible = false; this.era.scene.add(g); return { p, d, g, l, w, hit: 0 }; }); });
    // the next wreath seen from far away: a plain ring of light, broader the further off it is
    this.bandG = {}; for (const r of this.list) this.bandG[r.r] = this.bandG[r.r] || [0.26, 0.5, 0.95].map(w => new THREE.TorusGeometry(r.r + 0.9, w, 6, 48)); this.band = new THREE.Mesh(this.bandG[this.list[0].r][0], this.mats.next); this.band.visible = false; this.era.scene.add(this.band);
    // leaves on the wind
    const leaf = new THREE.OctahedronGeometry(1, 0); leaf.scale(0.09, 0.035, 0.62); this.leaves = new THREE.InstancedMesh(leaf, glowMat('#ffffff', { k: 1.25 }), LEAVES); this.leaves.frustumCulled = false; this.leaves.visible = false; this.era.scene.add(this.leaves);
    this.star = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: '#8fe8ff', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, toneMapped: false })); this.star.visible = false; this.era.scene.add(this.star);
  }
  enter() { this.stop(''); this.hasLast = false; this.queue = []; this.near = {}; if (!this.ready) return; for (const r of this.list) for (const q of r.rings) q.hit = 0; }

  // ---------- every frame in the Sky Isles ----------
  update(dt) {
    this.t += dt; const app = this.app, R = this.R, n = this.R.n, live = app.state === 'play' && !(R.pearls && R.pearls.filming); if (!this.open) return; if (!this.ready) this.build();
    for (let i = this.queue.length - 1; i >= 0; i--) if ((this.queue[i].t -= dt) <= 0) { const q = this.queue.splice(i, 1)[0]; q.fn(); }
    const body = _c.copy(n.pos).setY(n.pos.y + 2.6), run = this.run, cam = app.camera.position;
    if (live && R.on && n.air) {
      if (this.hasLast) {
        if (run) { const q = run.rings[this.next]; if (this.through(q, body, run.r)) this.pass(); }
        else for (const r of this.list) { if (r.id === 'storm' && !this.bird()) continue; if (this.through(r.rings[0], body, r.r)) { this.start(r); break; } const d = r.P[0].distanceTo(body); if (d < 170 && !this.near[r.id]) { this.near[r.id] = 1; const B = this.best(r.id); app.hud.toast(`<b>${r.D.name}</b>: ${B ? 'your best is ' + fmtTime(B) + '. ' : ''}through the gold wreath to start`, GOLD); } else if (d > 420) this.near[r.id] = 0; }
      }
      this.last.copy(body); this.hasLast = true;
    } else this.hasLast = false;
    if (run) {
      if (live) { this.time += dt; this.since += dt; this.follow(dt, run, body); } if (!R.on) this.stop(app.player.mode === 'ko' ? '' : 'off Nimbus\'s back, so the run is off'); else if (this.since > GIVE_UP) this.stop('too long without a wreath, so the run is off');
    }
    this.look(dt, cam); this.hud();
  }
  through(q, body, r) { const a = _a.subVectors(this.last, q.p).dot(q.d), b = _b.subVectors(body, q.p).dot(q.d); if (a >= 0 || b < 0) return false; const k = a / (a - b); return _a.lerpVectors(this.last, body, k).distanceTo(q.p) < r + 1.3; }
  start(r) {
    const app = this.app; this.run = r; this.next = 0; this.time = 0; this.since = 0; this.s = 0; this.rec = []; this.recT = 0; this.place = 1; this.ghost = (this.S[r.id] && this.S[r.id].g) || null; for (const q of r.rings) q.hit = 0;
    if (r.D.race) this.call(r); if (app.quests.state('runs') === -1) app.quests.start('runs'); app.hud.toast(r.D.race ? '<b>Halcyon</b>: "Feathers first, small one!"' : `<b>${r.D.name}</b>: go!`, GOLD); app.bus.emit('runStart', { id: r.id }); this.pass();
  }
  pass() {
    const app = this.app, R = this.R, n = R.n, r = this.run, i = this.next, q = r.rings[i], last = i === r.rings.length - 1; q.hit = 1; this.since = 0; R.breath = Math.min(100, R.breath + 34); if (R.breath > 12) R.winded = 0; if (i) { R.spd = Math.min(R.spd + 6, Math.max(R.spd, 54)); R.burst = Math.max(R.burst || 0, 0.3); } app.cam.shake(0.03);
    app.fx.ring('star', q.p.x, q.p.y, q.p.z, r.r * 0.8, 22, 7, { col: [2.6, 2.1, 1.1] }); for (let k = 0; k < 14; k++) { const a = rand(0, TAU), x = Math.cos(a), y = Math.sin(a); _a.crossVectors(UP, q.d).normalize(); _b.copy(_a).multiplyScalar(x * r.r).addScaledVector(UP, y * r.r); n.puffs.add(q.p.x + _b.x, q.p.y + _b.y, q.p.z + _b.z, { vx: _b.x * 0.5 + q.d.x * 7, vy: _b.y * 0.5 + q.d.y * 7, vz: _b.z * 0.5 + q.d.z * 7, r0: 0.7, r1: rand(1.3, 2.4), life: rand(0.8, 1.5) }); }
    if (r.D.wet && r.D.wet.includes(i)) { app.fx.burst('splash', n.pos.x, n.pos.y + 3, n.pos.z, 40, 11, { up: 2 }); app.bus.emit('runSplash', { at: n.pos }); }
    app.bus.emit('wreath', { n: i, last }); this.next = i + 1; if (last) this.finish();
  }
  // how far along, the star of the best run, the bird
  follow(dt, r, body) {
    const j = Math.max(0, this.next - 1), a = Math.floor(r.at[j]), b = Math.ceil(r.at[Math.min(this.next, r.at.length - 1)]); let bi = a, bd = 1e9; for (let i = a; i <= Math.min(b, r.m); i += 2) { const d = r.way[i].distanceToSquared(body); if (d < bd) { bd = d; bi = i; } } this.s = Math.max(this.s, Math.min(bi, b));
    this.recT -= dt; if (this.recT <= 0 && this.rec.length < 1500) { this.recT += 0.25; this.rec.push(Math.round(body.x), Math.round(body.y), Math.round(body.z)); }
    if (this.ghost) { const G = this.ghost, k = this.time * 4, i = Math.floor(k) * 3, f = k % 1; if (i + 5 < G.length) { this.star.visible = true; this.star.position.set(lerp(G[i], G[i + 3], f), lerp(G[i + 1], G[i + 4], f), lerp(G[i + 2], G[i + 5], f)); this.star.scale.setScalar(3.2 + 0.4 * Math.sin(this.t * 9)); if (Math.random() < dt * 40) this.app.fx.one('mote', this.star.position.x + rand(-0.5, 0.5), this.star.position.y + rand(-0.5, 0.5), this.star.position.z + rand(-0.5, 0.5), 0, 0, 0, { life: 1.4, col: [0.8, 2.2, 3] }); } else this.star.visible = false; }
    if (r.D.race) this.rival(dt, r);
  }
  finish() {
    const app = this.app, r = this.run, D = r.D, S = this.S[r.id] || (this.S[r.id] = {}), t = +this.time.toFixed(2), first = !S.best, better = first || t < S.best, won = D.race ? this.rs < r.m - 1 : t < D.beat, prize = won && !S.won; const old = S.best;
    if (better) { S.best = t; S.g = this.rec.slice(); } let amber = first ? D.amber : 0; if (prize) { S.won = 1; amber += D.win; } if (amber) app.bus.emit('amber', { n: amber });
    const plus = amber ? ' · +' + amber + ' amber' : ''; app.hud.questBanner(prize ? D.beaten : won && D.race ? 'FIRST PLACE' : D.race && !won ? 'SECOND PLACE' : better && !first ? 'NEW BEST' : D.name.toUpperCase(), fmtTime(t), (prize ? D.name : D.race && !won ? 'Halcyon was home first. She will wait for you' : better && !first ? 'The old best was ' + fmtTime(old) : !better ? 'Your best: ' + fmtTime(S.best) : D.beat && !S.won ? `${D.who}'s time is ${fmtTime(D.beat)}` : D.name) + plus);
    app.bus.emit('runDone', { id: r.id, t, first, better, won, prize }); this.R.n.voice(won ? 'joy' : 'chirp'); if (prize) this.queue.push({ t: 2.6, fn: () => this.wear(D.coat, true) }); if (D.race) this.letGo(); this.run = null; this.star.visible = false; if (app.quests.update) { app.quests.t = 0; app.quests.update(0); } if (app.save) app.save();
  }
  stop(why) { if (!this.run) return; if (this.run.D.race) this.letGo(); const N = this.run.D.name; this.run = null; if (this.star) this.star.visible = false; if (why) { this.app.hud.toast(`<b>${N}</b>: ${why}`, GOLD); this.app.bus.emit('ringFail'); } }
  // new colours, from the nose to the tail
  wear(id, isNew) {
    const app = this.app, C = COATS[id], n = this.R.n; if (!C || C.baby) return; const S = app.prog; (S.coats || (S.coats = {}))[id] = 1; S.coat = id; n.m.coat(id); const p = n.pos; for (let i = 0; i < 3; i++) app.fx.ring('star', p.x, p.y + 1 + i, p.z, 2 + i, 30, 8, { col: [2.2, 1.8, 2.6] }); app.fx.burst('petal', p.x, p.y + 3, p.z, 24, 8);
    app.bus.emit('coat', { id, isNew }); if (isNew) app.hud.questBanner('A NEW COAT FOR NIMBUS', C.name, C.sub + ' · change it under Steeds in the journal'); app.save && app.save();
  }

  // ---------- Halcyon ----------
  bird() { const b = this.era.sys && this.era.sys.boss; return b && b.where && b.state === 'free' && b.where !== 'stand' ? b : null; }
  call(r) {
    const b = this.bird(); this.rs = -4; this.rv = 34; if (!b) return; const p = this.point(r, 0, new V()), d = this.dir(r, 2, new V());
    if (Math.hypot(b.pos.x - p.x, b.pos.z - p.z) > 240) { b.pos.x = p.x - d.x * 80 + d.z * 16; b.pos.z = p.z - d.z * 80 - d.x * 16; b.alt = p.y - b.gy + 14; b.yaw = Math.atan2(d.x, d.z); } b.where = 'race'; b.st = 0; b.alt0h = 0; b.race = { p: p.clone(), yaw: b.yaw, pit: 0, fast: 0 }; this.app.bus.emit('rocRise', { at: b.pos }); this.rival(0, r);
  }
  // she is quick, but not unkind: she waits a little for somebody far behind, and is never quite beaten early
  rival(dt, r) {
    const b = this.era.sys.boss, gap = this.rs - this.s, end = this.rs > r.m - 220; let v = 44; if (gap > 26) v = lerp(44, 33, smooth(26, 90, gap)); else if (gap < -14) v = lerp(44, end ? 49 : 56, smooth(-14, -80, gap)); if (this.time < 1.5) v = 34; this.rv = damp(this.rv, v, 1.4, dt); this.rs = Math.min(r.m, this.rs + this.rv * dt); if (!b || !b.race) return;
    const Q = b.race, s = this.rs; this.point(r, s, Q.p); const d = this.dir(r, s, _a), d2 = this.dir(r, s + 26, _b); Q.yaw = Math.atan2(d.x, d.z); Q.pit = -Math.asin(clamp(d2.y, -1, 1)); Q.fast = this.rv > 45 ? 1 : 0; Q.p.x += d.z * 7.5; Q.p.z -= d.x * 7.5; Q.p.y += 2.5 + Math.sin(this.t * 1.3);
    const place = this.s >= this.rs ? 1 : 2; if (place !== this.place && this.time > 2) { this.place = place; this.app.bus.emit(place === 1 ? 'runLead' : 'runBehind'); }
  }
  letGo() { const b = this.era.sys && this.era.sys.boss; if (!b || b.where !== 'race') return; const s = b.nest.seat; b.where = 'home'; b.st = 0; b.from = b.pos.clone(); b.alt0h = Math.max(0.01, b.alt); b.homeT = clamp(Math.hypot(b.pos.x - s.x, b.pos.z - s.z) / 40, 3.6, 16); b.race = null; }

  // ---------- how it looks ----------
  look(dt, cam) {
    const run = this.run, pulse = 1 + 0.045 * Math.sin(this.t * 4.6);
    for (const r of this.list) r.rings.forEach((q, i) => {
      q.hit = Math.max(0, q.hit - dt * 1.7); let on = false, m = this.mats.far, s = 1; if (r === run) { on = (i >= this.next && i < this.next + 4) || q.hit > 0;   // (the next few only: a round trip ends where it began)
      m = i === this.next ? this.mats.next : i === this.next + 1 ? this.mats.after : this.mats.far; if (i === this.next) s = pulse; } else if (!run) { on = i === 0 || q.hit > 0; if (r.id === 'storm' && !this.bird()) on = q.hit > 0; m = this.mats.next; s = pulse; }
      if (q.hit > 0) { m = this.mats.hit; s = 1 + (1 - q.hit) * 0.35; q.w.visible = q.hit > 0.55; } else q.w.visible = true; if (on && q.hit <= 0) { const d = cam.distanceTo(q.p); on = d < 1300; } q.g.visible = on; if (on) { q.l.material = m; q.g.scale.setScalar(s); q.g.children[0].rotation.z = this.t * 0.12 + i; q.l.rotation.z = -this.t * 0.35; }
    });
    // (the one to fly through next, or the nearest gold one that starts a run)
    let to = null, far = 1300; if (run) { to = run.rings[this.next]; far = to ? cam.distanceTo(to.p) : 0; } else for (const r of this.list) { if (r.id === 'storm' && !this.bird()) continue; const d = cam.distanceTo(r.P[0]); if (d < far) { far = d; to = r.rings[0]; } }
    const B = this.band, k = far > 240 ? 2 : far > 110 ? 1 : 0; B.visible = !!to && far > 48; if (B.visible) { const g = this.bandG[(run || this.list.find(r => r.rings[0] === to)).r]; if (B.geometry !== g[k]) B.geometry = g[k]; B.position.copy(to.p); B.quaternion.copy(to.g.quaternion); B.scale.setScalar(pulse); }
    // leaves on the wind along the way to the next two wreaths
    const L = this.leaves; L.visible = !!run; if (!run) return; const s0 = this.s + 6, end = run.m; for (let i = 0; i < LEAVES; i++) { const u = (i / LEAVES + this.t * 0.16) % 1, s = s0 + u * AHEAD, a = i * 2.4 + this.t * 1.6, w = 1.2 + 1.5 * ((i * 0.618) % 1); if (s > end - 1) { _o.scale.setScalar(0); _o.updateMatrix(); L.setMatrixAt(i, _o.matrix); continue; } this.point(run, s, _a); this.dir(run, s, _b); _o.position.copy(_a); _o.position.x += _b.z * Math.cos(a) * w; _o.position.z -= _b.x * Math.cos(a) * w; _o.position.y += Math.sin(a) * w; _o.lookAt(_a.copy(_o.position).add(_b)); _o.rotateZ(a * 2); _o.scale.setScalar(Math.sin(u * Math.PI) * 1.15); _o.updateMatrix(); L.setMatrixAt(i, _o.matrix); } L.instanceMatrix.needsUpdate = true;
  }
  hud() {
    const app = this.app, r = this.run, show = !!r && app.state === 'play'; if (show !== this.shown) { this.shown = show; this.el.classList.toggle('hidden', !show); } if (!show) return; const D = r.D, B = this.best(r.id), [a, b, c, e] = this.el.children, set = (x, t) => { if (x.textContent !== t) x.textContent = t; }; set(a, D.name); set(b, `${this.next} / ${r.rings.length}`); set(c, fmtTime(this.time));
    if (D.race) { const g = Math.round(this.s - this.rs); set(e, g >= 0 ? `1st · ${g} m ahead` : `2nd · ${-g} m behind`); } else set(e, B ? 'best ' + fmtTime(B) : D.who + ' ' + fmtTime(D.beat));
  }
  // where the marker on the screen points during a run
  mark() { const r = this.run, p = r && r.P[this.next]; return p ? [p.x, p.z, p.y] : null; }
  mapMarks() { if (!this.open) return []; return this.list.filter(r => r.id !== 'storm' || this.bird()).map(r => { const q = r.P[this.run === r ? Math.min(this.next, r.P.length - 1) : 0], B = this.best(r.id); return { kind: 'rings', x: q.x, z: q.z, r: 10, name: r.D.name, sub: (B ? 'Best ' + fmtTime(B) + (this.won(r.id) ? '' : r.D.race ? ' · Halcyon was faster' : ` · ${r.D.who}: ${fmtTime(r.D.beat)}`) : r.D.sub) + ' · fly Nimbus through the gold wreath' }; }); }
}
