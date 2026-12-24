// What happens at the bottom of Lake Glimmer: the Mayor who wakes up and shows the way, the mill wheel that lies on the
// bell's clapper, the clapper that rides on Burdock's horn, the bell, Old Tolly's chest and his log, the shy clams, a tackle
// box in a boat, and Old Fennick, who hears a bell come up the line. The place itself: world/old_glimmer.js and
// world/glimmer_things.js. The words: lake_story.js. The two films: lake_films.js.
import { THREE, clamp, lerp, damp, smooth, rand, wrapAngle, lamp } from '../core/engine.js';
import { LG, BELL, bedAt } from '../world/old_glimmer.js';
import { LAKE_Y } from '../world/forest_terrain.js';
import { bubble } from '../world/underwater.js';
import { Mayor } from '../actors/mayor.js';
import { Clams } from '../actors/clams.js';
import { LakeFish } from '../actors/lake_fish.js';
import { MAYOR_BARKS, pearlsOf } from './lake_story.js';
import { inTheWay } from './cinema.js';
import { LINES } from './story.js';
import { halt, ringing } from './lake_films.js';

const V = THREE.Vector3, _a = new V(), _b = new V(), _q = new THREE.Quaternion(), DOWN = new V(0, -1, 0), SQ = LG.SQ, WH = LG.WHEEL, CH = LG.CHAPEL, flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const strong = (t) => t.replace(/\*(.+?)\*/g, '<b>$1</b>');
// where the Mayor sleeps, where he is at home (over the well), and where he waits while there is something to do (y: over the bed)
export const NAP = { x: 803.2, z: 629.4, yaw: -1.42 };
const SAND = { col: '#a9b48c', a: 0.2 };       // (what comes up from the bed when something heavy moves)
const PLACE = { home: { x: SQ.x, z: SQ.z, yaw: -1.35, low: 5.1 }, mill: { x: 776.8, z: 604.6, y: 4 }, chapel: { x: 806.2, z: 577.6, y: 3.6 } };
export const SHORE = { x: 601.8, z: 704.9, yaw: 1.9 };
// his hat: on his head (0) or in his left hand (1)
export function hatOff(v, on) { const r = v.rig, h = v._hat || (v._hat = r.headSlot.children[0]); if (!h) return; const to = on ? r.hands[1] : r.headSlot; if (h.parent !== to) { to.add(h); if (on) { h.position.set(-0.02, 0.02, 0.14); h.rotation.set(-1.15, 0, 0.1); } else { h.position.set(0, 0, 0); h.rotation.set(0, 0, 0); } r.sprout.visible = !!on; } }

export class Lake {
  constructor(app, era) {
    this.app = app; this.era = era; this.G = era.glimmer; this.t = 0; this.at = 'home'; this.below = false; this.close = false; this.mayor = null; this.clams = null; this.heave = null; this.lid = null; this.hang = { q: new V(), v: new V(), on: false, up: null }; this.marksT = 0; this.barkT = 4; this.later = []; this.last = new V(); this.speed = 0; this.toll3 = 0;
    app.bus.on('beetleToss', (e) => this.tossed(e)); this.sync();
  }
  get f() { return this.app.prog.flags; }
  // ---------- how things stand (after loading, and in a new game) ----------
  sync() {
    const f = this.f, G = this.G; this.heave = this.lid = null; this.later.length = 0; this.fen(false); G.wheelPose(f.lakeWheel ? 1 : 0); G.wheelCol.off = !!f.lakeWheel; G.wheelCol2.off = !f.lakeWheel;
    G.clapper.visible = !f.lakeClapper; this.lay(); G.tongue.visible = !!f.lakeBell; BELL.uBell.value.set(CH.x, CH.z, f.lakeBell ? 95 : 0, 0); G.chest.open(f.breathmoss ? 1 : 0); G.population(!!f.mayorTold); G.tackle.visible = !f.lakeTackle; for (const m of G.marks) m.visible = false; G.here.visible = G.shaft.visible = false;
    this.at = this.stage(); if (this.mayor) this.settle(); if (this.clams) this.clams.sync();
  }
  stage() { const f = this.f; return !f.metMayor ? 'home' : !f.lakeClapper ? 'mill' : !f.mayorTold ? 'chapel' : 'home'; }
  // (he and the clams are made when Sprig comes near the lake for the first time)
  make() {
    const app = this.app, root = this.G.root; this.mayor = new Mayor(app, { scene: root, home: PLACE.home, nap: NAP, bed: bedAt, top: LAKE_Y }); this.mayor.cam = () => this.talkCam(); this.clams = new Clams(app, root); this.fish = new LakeFish(root);
    this.clams.got = () => { const n = pearlsOf(app); app.hud.toast(`A <b>Lake Pearl</b> · ${n} of 5`, '#ffc8dc'); app.quests.refresh(); if (n >= 5) app.hud.toast('All five! <b>The Mayor</b> is over the square.', '#ffd98a'); }; this.settle();
  }
  settle() {
    const M = this.mayor, p = PLACE[this.at], f = this.f; M.to = null; M.there = false; M.stand0 = null; M.brain = null; this.pearls();
    if (!f.mayorSeen) { M.put(NAP.x, bedAt(NAP.x, NAP.z) + 1.5, NAP.z, NAP.yaw); M.go('doze'); M.st = 9; } else { M.put(p.x, bedAt(p.x, p.z) + (p.y || p.low), p.z, p.yaw ?? -1.2); if (this.at === 'home') M.go('idle'); else { M.to = p; M.there = true; M.go('lead'); } }
  }
  pearls() { const f = this.f, n = pearlsOf(this.app); this.mayor.m.pearls.forEach((p, i) => { p.visible = i < n && !!(f.chainAsked || f.mayorTold); }); }
  // he shows the way: there he goes, and there he waits
  show(where) { const M = this.mayor; this.at = where; if (!M) return; M.to = PLACE[where]; M.there = false; M.stand0 = null; M.go('lead'); this.barkT = 1.2; this.barkN = 0; }
  // the board in the square has been put right
  board() { const G = this.G, p = G.boardAt; G.population(true); this.app.fx.burst('bubble', p.x, p.y, p.z, 18, 1.6, { r: 0.9, up: 0.5 }); this.app.bus.emit('lake', { s: 'board', p }); this.app.hud.toast('<b>Old Glimmer</b> · population: 4', '#ffd98a'); this.show('home'); }
  say(list, ms = 3800) { const M = this.mayor; if (!M || !this.app.town.bubbles) return; const t = Array.isArray(list) ? list[Math.floor(Math.random() * list.length)] : list; if (this.bub) this.bub.remove(); const el = this.bub = document.createElement('div'); el.className = 'bubble'; el.innerHTML = '<b>' + (this.f.metMayor ? 'Whiskerby' : 'Somebody very big') + '</b>' + t.replace(/\*(.+?)\*/g, '<em>$1</em>'); this.app.town.bubbles.appendChild(el); this.bubT = ms / 1000; this.app.bus.emit('lake', { s: 'talk', p: M.pos, n: t.length }); }
  after(t, fn) { this.later.push({ t, fn }); }

  // ---------- what one can do here (E); from the saddle too ----------
  // null, or { html, act, use }: act false = only a hint
  near(P) {
    const app = this.app; if (!this.close || app.era !== this.era || P.mode === 'ko' || app.combat.act || this.lid) return null; const R = app.riding.beetle, up = P.ride === R && R.on, f = this.f, G = this.G, M = this.mayor, p = P.pos; if (P.ride && !up || up && (R.hop || R.b.mode === 'air')) return null;
    if (p.y > LAKE_Y - 2.4) return null; const b = up ? R.b : null, d3 = (q) => p.distanceTo(q);
    if (f.lakeWheel && !f.lakeClapper && !this.heave && flat(p, G.clapperAt) < 6.4) return up ? { html: 'Hang the <b>clapper</b> on Burdock\'s horn', act: true, use: () => this.take() } : { html: 'The bell\'s <b>clapper</b> · far too heavy for a bean. <b>Burdock</b> can carry it', act: false };
    if (M && f.mayorSeen && M.awake && d3(M.face(_a)) < (up ? 9.5 : 7.8)) return { html: 'Talk to <b>' + (f.metMayor ? 'the Mayor' : 'the very big fish') + '</b>', act: true, use: () => this.talk() };
    if (flat(p, G.chestAt) < (up ? 5.4 : 2.5) && Math.abs(p.y - G.chestAt.y) < 5) return f.breathmoss ? { html: 'Read <b>Old Tolly\'s log</b>', act: true, use: () => this.log() } : { html: 'Open <b>Old Tolly\'s chest</b>', act: true, use: () => this.openChest() };
    if (!f.lakeTackle && (up ? d3(G.tackleAt) < 5.6 : flat(p, G.tackleAt) < 3.1 && Math.abs(p.y - G.tackleAt.y) < 3.6)) return { html: 'Take the old <b>tackle box</b>', act: true, use: () => this.takeBox() };
    const ch = up ? null : app.chests.near(P); if (ch) return { html: app.chests.promptFor(ch), act: true, use: () => app.chests.open(ch) };
    for (const r of G.reads) { const far = up ? r.saddle : r.r; if (far && d3(r.at) < far) return { html: 'Read ' + strong(r.words), act: true, use: () => this.read(r) }; }
    const C = this.clams; if (C && app.quests.on('chain', 'pearls')) { const c = C.near(p, up ? 5.8 : 3.6); if (c) return { html: 'Ask for the <b>Lake Pearl</b>', act: true, use: () => { P.yaw = Math.atan2(c.pos.x - p.x, c.pos.z - p.z); C.take(c); } }; if (C.shy(p, up ? 6.5 : 4.6)) return { html: 'It is shy · stand <b>still</b> for a moment, or come <b>slowly</b> (hold <b>Alt</b>)', act: false }; }
    if (up && b.mode === 'ground') {
      if (!f.lakeWheel && !this.heave && flat(b.pos, WH) < 7.5) return { html: 'Horn down, horn <b>up</b> · <b>LMB</b> Horn Toss', act: false };
      if (f.lakeClapper && !f.lakeBell && flat(b.pos, CH) < 11) return flat(b.m.hornTip(_a), CH) < 3 ? { html: 'Right under the bell! · <b>LMB</b> Horn Toss', act: false } : { html: 'Bring the clapper right <b>under the bell</b>', act: false };
    }
    return null;
  }
  // a talk: he comes a little closer, or backs away, until they are nose to nose
  talk(start) {
    const app = this.app, M = this.mayor, P = app.player, p = P.pos, up = !!P.ride, dx = M.pos.x - p.x, dz = M.pos.z - p.z, d = Math.hypot(dx, dz) || 1, r = up ? 8.4 : 6.2, x = p.x + dx / d * r, z = p.z + dz / d * r, roof = Math.hypot(x - SQ.x, z - SQ.z) < 4.6 ? 5.1 : up ? 2.4 : 1.95; M.stand0 = new V(x, Math.min(LAKE_Y - 3.2, Math.max(bedAt(x, z) + roof, p.y + (up ? 0.1 : 0.4))), z); if (this.bub) { this.bub.remove(); this.bub = null; } this.pearls(); if (app.prog.items.honeybread && !this.f.breadSmelt) this.f.breadSmelt = 1; M.go('talk'); app.dialogue.open(M, start);
  }
  // over Sprig's shoulder, and the Mayor's face in the upper part of the picture
  talkCam() {
    const app = this.app, p = app.player.pos, w = this.mayor.stand0, dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, c = app.camera.position, sd0 = Math.sign((c.x - p.x) * -uz + (c.z - p.z) * ux) || 1, up = !!app.player.ride, back = up ? 5 : 3.4, side = up ? 3.7 : 2.6;
    // (from the side where nothing stands in front of his face)
    const from = (s) => new V(p.x - ux * back - uz * s * side, up ? p.y + 2.9 : Math.max(p.y + 1.9, w.y + 0.8), p.z - uz * back + ux * s * side), face = new V(w.x, w.y + 0.6, w.z), sd = inTheWay(app, from(sd0), face, 1.6) > inTheWay(app, from(-sd0), face, 1.6) ? -sd0 : sd0;
    const eye = from(sd), look = new V(p.x + ux * d * 0.8, w.y - (up ? 1.1 : 0.8), p.z + uz * d * 0.8); eye.y = Math.min(eye.y, LAKE_Y - 1); return [eye, look, up ? 41 : 46];
  }
  // a sign, a stone, a slate: the camera comes close to it, a little from one side
  read(r) { const app = this.app, p = app.player.pos, q = r.at, d = _b.set(p.x - q.x, 0, p.z - q.z).normalize().clone(); app.dialogue.open({ id: r.id, pos: q, cam: () => [new V(q.x + d.x * 3.3 - d.z * 0.7, q.y + 0.75, q.z + d.z * 3.3 + d.x * 0.7), new V(q.x, q.y - 0.72, q.z)] }); }

  // ---------- the wheel, the clapper, the bell ----------
  tossed({ p }) {
    const f = this.f, app = this.app; if (!this.close || app.era !== this.era || p.y > LAKE_Y - 4) return;
    if (!f.lakeWheel && !this.heave && flat(p, WH) < 5.6) { this.heave = { t: 0, thud: false }; app.bus.emit('lake', { s: 'groan', p: this.G.wheelAt }); return; }
    if (f.lakeClapper && !f.lakeBell && !this.hang.up) { if (flat(p, CH) < 3.4) ringing(app, this); else { this.hang.up = { y: p.y, v: 9.5, t: 0 }; app.bus.emit('lake', { s: 'whoosh', p }); if (this.at === 'chapel' && flat(p, CH) < 26) this.after(0.9, () => this.say(['Not *here*! Under the *bell*!', 'Very *stylish*. A little more to the *middle*.'])); } }
  }
  heaving(dt) {
    const H = this.heave, G = this.G, app = this.app, w = G.wheelAt, t = (H.t += dt); if (t < 0.4) { G.wheelPose(0.05 * smooth(0, 0.4, t) + Math.sin(t * 60) * 0.006); if (Math.random() < 0.6) app.fx.one('mist', w.x + rand(-3, 3), w.y + 0.2, w.z + rand(-3, 3), 0, 0.6, 0, { ...SAND, life: 1.6 }); return; }
    const k = clamp((t - 0.4) / 1.75, 0, 1), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(1 - k, 2.6) * 1.52 * (1 - k * 0.2); G.wheelPose(clamp(0.05 + 0.95 * e, 0, 1)); app.cam.shake(0.03);
    for (let i = 0; i < 2; i++) { const a = rand(0, 6.28), r = rand(0.5, 3.2); app.fx.one('mist', w.x + Math.cos(a) * r, w.y + 0.3, w.z + Math.sin(a) * r, Math.cos(a) * 0.8, rand(0.6, 1.8), Math.sin(a) * 0.8, { ...SAND, life: rand(1.2, 2.4), scale: 1.6 }); if (Math.random() < 0.5) bubble(app.fx, w.x + Math.cos(a) * r, w.y + 0.3, w.z + Math.sin(a) * r, LAKE_Y, rand(0.5, 1.4)); }
    if (k >= 0.92 && !H.thud) { H.thud = true; app.cam.shake(0.55); app.bus.emit('lake', { s: 'thud', p: w }); const B = [w.x - Math.sin(WH.ry) * 3.4, w.z - Math.cos(WH.ry) * 3.4]; for (let i = 0; i < 26; i++) { const a = rand(0, 6.28); app.fx.one('mist', B[0] + Math.cos(a) * 1.5, w.y + rand(0.2, 3), B[1] + Math.sin(a) * 1.5, Math.cos(a) * 2.2, rand(0.3, 1.6), Math.sin(a) * 2.2, { ...SAND, life: rand(1.4, 2.8), scale: 1.8 }); } }
    if (k >= 1) { G.wheelPose(1); this.heave = null; this.f.lakeWheel = 1; G.wheelCol.off = true; G.wheelCol2.off = false; app.quests.refresh(); app.bus.emit('lake', { s: 'found', p: w }); this.after(0.5, () => this.say('*Look at it.* Not a spot of rust! ...Quite a *lot* of rust. Hang it on his *horn*!', 5200)); }
  }
  // the clapper lies in the hollow, half in the sand
  lay() { const G = this.G, c = G.clapper, q = G.clapperAt; c.quaternion.identity(); c.rotation.set(0.12, 0.5, 1.42); c.position.set(q.x - 0.85, q.y + 0.02, q.z + 0.45); this.hang.on = false; if (c.parent !== G.root) G.root.add(c); c.scale.setScalar(1); }
  take() { const c = this.G.clapper, R = this.app.riding.beetle; this.f.lakeClapper = 1; this.lift = { t: 0, from: c.position.clone(), q: c.quaternion.clone() }; R.b.m.a.head = 0.5; this.app.bus.emit('lake', { s: 'lift', p: c.position }); this.app.quests.refresh(); }
  // it hangs from the tip of the horn, and swings
  hanging(dt) {
    const G = this.G, c = G.clapper, f = this.f, R = this.app.riding.beetle, H = this.hang; if (!f.lakeClapper || f.lakeBell || this.held) return; const b = R._b; if (!b || !b.root.visible) { c.visible = false; H.on = false; return; }
    if (c.parent !== this.app.scene) this.app.scene.add(c); c.visible = true; const tip = b.m.hornTip(_a); tip.y -= 0.02; const L = 1.5;
    const J = this.lift; if (J) { J.t += dt; const k = smooth(0, 0.75, J.t); c.position.lerpVectors(J.from, tip, k); c.position.y += Math.sin(k * Math.PI) * 0.9; c.quaternion.copy(J.q).slerp(_q.identity(), k); if (J.t >= 0.75) { this.lift = null; H.q.copy(tip).addScaledVector(DOWN, L); H.v.set(1.4, 0, 0.6); H.on = true; this.app.bus.emit('lake', { s: 'clank', p: tip.clone() }); if (this.at === 'mill') this.after(1.1, () => { if (this.app.state === 'play' && this.mayor && flat(this.mayor.pos, this.app.player.pos) < 24) this.talk(); else this.show('chapel'); }); } return; }
    if (!H.on) { H.on = true; H.q.copy(tip).addScaledVector(DOWN, L); H.v.set(0, 0, 0); }
    if (H.up) { const U = H.up; U.t += dt; U.v -= 17 * dt; U.y += U.v * dt; if (U.y <= tip.y && U.v < 0) { H.up = null; H.q.copy(tip).addScaledVector(DOWN, L); H.v.set(rand(-2, 2), 0, rand(-2, 2)); this.app.bus.emit('lake', { s: 'clank', p: tip.clone() }); b.m.a.head = 0.3; } else { c.position.set(tip.x, U.y, tip.z); c.rotation.set(U.t * 7, 0, 0); return; } }
    // (a weight on a string: it goes on where it was going, gets pulled down, and stays on the string)
    const wet = b.deep > 2, n = 3; for (let i = 0; i < n; i++) { const h = dt / n; H.v.y -= (wet ? 9 : 15) * h; H.v.multiplyScalar(Math.exp(-(wet ? 2.6 : 0.8) * h)); H.q.addScaledVector(H.v, h); _b.subVectors(H.q, tip); const l = _b.length() || 1; _b.multiplyScalar(L / l); H.v.addScaledVector(_b, (L - l) / Math.max(h, 1e-3) / L * 0.9 * (l > L ? 1 : 1)); H.q.copy(tip).add(_b); }
    if (H.v.length() > 14) H.v.setLength(14); c.position.copy(tip); c.quaternion.setFromUnitVectors(DOWN, _b.normalize()); c.position.addScaledVector(_b, -0.1);
  }
  // everything the bell brings (the film calls this too)
  rung() { const f = this.f, G = this.G; f.lakeBell = 1; G.clapper.visible = false; G.tongue.visible = true; G.here.visible = G.shaft.visible = false; BELL.uBell.value.set(CH.x, CH.z, 95, 0); this.app.quests.refresh(); this.fen(true); }
  // one stroke of the bell
  bong(k = 1) { const G = this.G; G.swingV += 2.5 * k * (G.swing > 0 ? 1 : -1) * (Math.abs(G.swing) > 0.02 ? 1 : -1); this.app.bus.emit('lake', { s: 'bong', p: G.bellAt, k }); }

  // ---------- Old Tolly's chest, and what he wrote ----------
  openChest() { const p = this.G.chestAt, P = this.app.player; this.lid = { t: 0 }; P.lock = 1; if (!P.ride) P.yaw = Math.atan2(p.x - P.pos.x, p.z - P.pos.z); this.app.hud.prompt(null); this.app.bus.emit('lake', { s: 'chest', p }); }
  opening(dt) {
    const L = this.lid, G = this.G, app = this.app, p = G.chestAt, P = app.player, t = (L.t += dt); G.chest.open(smooth(0.15, 0.75, t) * (1 + Math.sin(clamp((t - 0.6) / 0.5, 0, 1) * Math.PI) * 0.06)); lamp(_a.set(p.x, p.y + 1, p.z), 7, '#c8ffb0', 1.3 * smooth(0.2, 0.7, t));
    if (t > 0.55 && !L.moss) { const m = L.moss = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 2), this.mossMat || (this.mossMat = G.tackle.children[0].children[0].material)); m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: m.geometry.attributes.position.count }, (_, i) => i % 3 === 0 ? [0.42, 0.95, 0.45] : [0.62, 1, 0.5]).flat(), 3)); app.scene.add(m); app.fx.burst('heal', p.x, p.y + 0.7, p.z, 24, 2.6, { up: 1.5 }); }
    if (L.moss) { const m = L.moss, k = clamp((t - 0.55) / 0.8, 0, 1), f = clamp((t - 1.75) / 0.5, 0, 1), br = 1 + Math.sin(t * 5) * 0.09; m.position.set(p.x, p.y + 0.6 + 1.25 * (1 - Math.pow(1 - k, 3)), p.z).lerp(_b.set(P.pos.x, P.pos.y + 0.8, P.pos.z), f * f); m.scale.set(br, 1.7 - br * 0.9, br).multiplyScalar(k * (1 - f * 0.8)); m.rotation.y = t * 1.4; lamp(m.position, 5, '#a6ffb0', 1.1); if (Math.random() < dt * 12) app.fx.one('bubble', m.position.x, m.position.y + 0.2, m.position.z, rand(-0.3, 0.3), 1.2, rand(-0.3, 0.3), { life: 1.1, scale: 0.7 }); }
    if (t > 2.25 && !L.got) { L.got = true; if (L.moss) { L.moss.removeFromParent(); L.moss.geometry.dispose(); } app.prog.items.breathmoss = 1; this.f.breathmoss = 1; app.hud.item('breathmoss', 1); app.hud.toast('It <b>breathes</b> for you: swim, and hold <b>C</b> to dive · <b>Space</b> up · <b>Alt</b> slowly', '#a6ffb0'); app.bus.emit('lake', { s: 'moss', p }); app.fx.burst('heal', P.pos.x, P.pos.y + 0.8, P.pos.z, 22, 2, { up: 1 }); app.quests.refresh(); }
    if (t > 3.3) { this.lid = null; P.lock = 0; if (app.state === 'play') this.log(); }
  }
  log() { const G = this.G, q = G.spots.marks; for (const m of G.marks) m.visible = false; this.marksT = 1; this.app.dialogue.open({ id: 'tollylog', name: 'Old Tolly\'s Log', pos: q.clone(), cam: () => [new V(q.x + 0.9, q.y + 0.75, q.z + 4.5), new V(q.x + 0.15, q.y - 0.85, q.z)] }); }
  marks(dt) {
    const G = this.G, D = this.app.dialogue, on = D.on && D.who && D.who.id === 'tollylog' && D.line, n = on ? D.line.day || 0 : 0; if (!on) { this.marksT -= dt * 0.22; if (this.marksT <= 0) { this.marksT = 0; for (const m of G.marks) m.visible = false; } } else this.marksT = 1;
    G.marks.forEach((m, i) => { if (on && i < n && !m.visible) { m.visible = true; m.userData.t = 0; this.app.bus.emit('lake', { s: 'mark', p: m.position, i }); this.app.fx.burst('gold', m.position.x, m.position.y, m.position.z + 0.1, 5, 0.7); } if (!m.visible) return; m.userData.t = (m.userData.t || 0) + dt; const k = (1 + 2 * Math.exp(-m.userData.t * 2.6)) * Math.min(1, this.marksT * 1.4); m.material.color.set('#d8ffa0').multiplyScalar(1.5 * k); }); if (this.marksT > 0) lamp(_a.copy(G.spots.marks).add(_b.set(0, 0.2, 1)), 6, '#d8ffa0', 0.9 * Math.min(1, this.marksT));
  }
  takeBox() { const app = this.app, G = this.G; this.f.lakeTackle = 1; G.tackle.visible = false; app.prog.items.tacklebox = 1; app.hud.item('tacklebox', 1); app.bus.emit('lake', { s: 'box', p: G.tackleAt }); const q = G.tackleAt, p = app.player.pos, d = _b.set(p.x - q.x, 0, p.z - q.z).normalize().clone(); app.dialogue.open({ id: 'grandadbox', pos: q, cam: () => [new V(q.x + d.x * 4.6 + d.z * 1.2, q.y + 1.5, q.z + d.z * 4.6 - d.x * 1.2), new V(q.x, q.y - 0.6, q.z)] }); }

  // ---------- Old Fennick has heard it, and has come to the shore to look ----------
  fen(on) { const T = this.app.town, v = T && T.find && T.find('fennick'); if (!v) return; if (on) { this.fenOn = { v, t: 0 }; v.film = { x: SHORE.x, z: SHORE.z, yaw: SHORE.yaw, pose: null, speed: 0, look: [0, 0] }; if (v.bobber) v.bobber.visible = v.line.visible = false; } else if (this.fenOn) { this.fenOn = null; v.film = null; if (v.bobber) v.bobber.visible = v.line.visible = true; hatOff(v, 0); v.planKey = null; v.plan(this.app.sky.time, true); } }
  fennick(dt) {
    const F = this.fenOn, v = F.v, P = this.app.player.pos, c = this.app.camera.position, d = Math.hypot(P.x - SHORE.x, P.z - SHORE.z); F.t += dt; if (!v.film) { this.fenOn = null; return; } const to = Math.atan2(P.x - SHORE.x, P.z - SHORE.z), want = v.talking || (d < 7 && !this.app.director) ? to : SHORE.yaw; v.film.yaw = v.film.yaw + wrapAngle(want - v.film.yaw) * (1 - Math.exp(-5 * dt)); if (!this.app.director) v.film.look = [Math.sin(F.t * 0.4) * 0.3, v.talking ? 0.2 : -0.12];
    if (!v.talking && Math.hypot(c.x - SHORE.x, c.z - SHORE.z) > (this.f.fenHeard ? 55 : 240) && F.t > 30) this.fen(false);
  }

  // ---------- every frame (only in the Magic Forest) ----------
  update(dt) {
    const app = this.app; if (app.era !== this.era) return; const P = app.player, p = P.pos, f = this.f, G = this.G, far = Math.hypot(p.x - 806, p.z - 620), R = app.riding.beetle; this.t += dt; this.close = far < 190; if (this.fenOn) this.fennick(dt);
    // six o'clock: it rings by itself now
    const h = app.sky.time; if (f.lakeBell && this.h0 !== undefined && this.h0 < 18 && h >= 18 && h - this.h0 < 1 && !app.director) { this.toll3 = 3; this.tollT = 0; } this.h0 = h; if (this.toll3 > 0 && (this.tollT -= dt) <= 0) { this.tollT = 3.6; this.toll3--; this.bong(0.8); this.wave = 0; }
    if (this.wave >= 0) { this.wave += dt; BELL.uToll.value.set(this.wave * 26, Math.max(0, 0.8 * (1 - this.wave / 4))); if (this.wave > 4) { this.wave = -1; BELL.uToll.value.set(0, 0); } }
    if (far > 330) { this.speed = 0; this.last.copy(p); this.hanging(dt); return; } if (!this.mayor) this.make();
    const v = dt > 1e-4 ? p.distanceTo(this.last) / dt : 0; this.last.copy(p); this.speed = damp(this.speed, Math.min(v, 30), 10, dt); this.below = p.y < LAKE_Y - 2.6 && this.era.deeps[0].has(p.x, p.z);
    for (let i = this.later.length - 1; i >= 0; i--) { const L = this.later[i]; if (app.state === 'play' && (L.t -= dt) <= 0) { this.later.splice(i, 1); L.fn(); } }
    if (this.heave) this.heaving(dt); if (this.lid) this.opening(dt); this.hanging(dt); if (this.marksT > 0 || app.dialogue.on) this.marks(dt);
    // the light under the bell, for whoever comes with the clapper; and something glints under the wheel, or where it was
    const want = f.lakeClapper && !f.lakeBell && this.close && !app.director; if (G.here.visible !== want) G.here.visible = G.shaft.visible = want; if (want) { const k = 0.7 + 0.3 * Math.sin(this.t * 2.6); G.here.material.color.setScalar(0.55 * k); G.here.rotation.y = this.t * 0.25; G.shaft.material.uniforms.uK.value = 1; }
    if (!f.lakeClapper && flat(p, WH) < 60 && Math.random() < dt * (f.lakeWheel ? 4 : 1.6)) { const q = G.clapperAt; app.fx.one('star', q.x + rand(-1, 1), q.y + rand(0.1, 0.7), q.z + rand(-1, 1), 0, 0.3, 0, { life: 0.9, scale: 0.8 }); } if (f.lakeWheel && !f.lakeClapper && this.close) lamp(_a.copy(G.clapperAt).setY(G.clapperAt.y + 1), 5, '#ffc860', 0.8);
    this.clams.update(dt, p, app.state === 'play' ? this.speed : 0, this.below);
    { const on = this.close && (app.under.on || app.under.win > 0.05), big = P.ride === R; this.fish.show(on); if (on) this.fish.update(dt, p, big ? 7.5 : 3.4, this.below || big ? this.speed : 0, app.sky.night, !!f.lakeBell); }
    this.theMayor(dt, P, far);
    // the first time anybody comes to the square
    if (!f.mayorSeen && this.below && (P.ride === R || f.breathmoss) && app.state === 'play' && !app.director && P.mode !== 'ko' && !(P.ride && R.hop) && !(app.combat.boss && app.combat.boss.awake) && flat(p, SQ) < 34) halt(app, this);
  }
  theMayor(dt, P, far) {
    const app = this.app, M = this.mayor, D = app.dialogue, mine = D.on && D.who === M, L = mine ? D.line : null, f = this.f; M.show(app.under.on || app.under.win > 0.02 || !!app.director); if (!M.seen && !this.below && !app.director) { if (this.bub) { this.bub.remove(); this.bub = null; } return; }
    if (M.mode === 'talk' && !mine && !M.brain) { M.stand0 = null; this.barkT = Math.max(this.barkT, 8); if (M.to && this.at !== 'home') M.go('lead'); else if (f.metMayor) { M.to = null; M.go('idle'); } else M.go('idle'); }
    if (M.mode === 'lead' && this.at === 'home' && Math.hypot(M.pos.x - SQ.x, M.pos.z - SQ.z) < 2.4) { M.to = null; M.go('idle'); }
    if (L && L !== this.lineWas) { this.lineWas = L; this.lineT = 0; } this.lineT = (this.lineT || 0) + dt; M.big = !!P.ride; M.update(dt, this.below || app.director ? P.pos : null, L ? { on: D.typing, feel: L.f, write: L.w && this.lineT < 3.2 } : null);
    // what he says by himself
    if (this.bub) { this.bubT -= dt; const q = _a.copy(M.pos); q.y += 2.5; q.project(app.camera); if (this.bubT <= 0 || D.on || app.director) { this.bub.remove(); this.bub = null; } else { const vis = q.z < 1 && app.state === 'play'; this.bub.style.display = vis ? '' : 'none'; if (vis) { this.bub.style.transform = `translate(${(clamp(q.x * 0.5 + 0.5, 0.12, 0.88) * innerWidth).toFixed(1)}px, ${(clamp(-q.y * 0.5 + 0.5, 0.2, 0.9) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`; this.bub.style.opacity = Math.min(1, this.bubT * 2).toFixed(2); } } }
    if (app.state !== 'play' || app.director || !this.below) return; const d = flat(P.pos, M.pos); if ((this.barkT -= dt) > 0 || d > 30) return;
    if (M.mode === 'doze') { this.barkT = 9; if (d < 24) this.say(MAYOR_BARKS.doze); return; }
    if (this.at === 'mill') { if (!M.there) { this.say(MAYOR_BARKS.mill[(this.barkN = (this.barkN || 0) + 1) % 3]); this.barkT = 5.5; } else { this.barkT = 11; if (!f.lakeWheel && !this.heave) this.say(MAYOR_BARKS.heave); } }
    else if (this.at === 'chapel' && !f.lakeBell) { if (!M.there) { this.say(MAYOR_BARKS.chapel[(this.barkN = (this.barkN || 0) + 1) % 2]); this.barkT = 7; } else { this.say(MAYOR_BARKS.up); this.barkT = 14; } } else { this.barkT = rand(18, 30); if (d < 22) this.say(f.mayorTold ? MAYOR_BARKS.after.filter(t => P.ride || !t.includes('hill')) : f.metMayor ? MAYOR_BARKS.idle : MAYOR_BARKS.idle[0]); }
  }
  // (for the map: the village, once one has been there)
  mapMarks() { return this.f.mayorSeen ? [{ kind: 'village', x: SQ.x, z: SQ.z, r: 13, name: 'Old Glimmer', sub: this.f.mayorTold ? 'Population: 4 · mind the fence' : 'A village at the bottom of the lake' }] : []; }
}
