// Bringing Neon City back: Viridian Cells and the Heartline Relays.
// Eleven thousand years on, the Time Tree still stands in Heartline Plaza, and six Heartlines still run out
// from its collar to relays in every district. They carried the Tree's light into the city: into the
// streets, the neon, the machines. When the Heart was stolen (and the Gloom crept forward through time) the
// relays went dark, the light in the Heartlines turned violet, and the Gloom got into the machines.
// A Viridian Cell is Dr. Vesper Kade's work: a spark of the Tree's green light, grown in a cell of glass at
// Kade Labs. Plug one into a dead relay (once the machines guarding it are stopped) and it wakes ring by
// ring; its crown flares, a beam of green light stands up into the sky, and a wave rolls out through the
// district: the Gloom lets go, the neon steadies, the windows come back. Every relay lit gives Sprig +10
// health, is a place to rest and to wake up after a fall, and a point to travel to. With all eight lit the
// Heartlines on the plaza run green again.
import { THREE, glowMat, merge, clamp, lerp, smooth, TAU } from '../core/engine.js';
import { RELAY_INFO, RELAY_IDS } from '../world/city_relays.js';
import { applyStrength } from './strength.js';

const V3 = THREE.Vector3;
// where the Viridian Cells are (two more come from people and machines: Vesper gives Sprig the first one at
// Kade Labs, and the Sentinel that guards Amber Yards carries one)
export const CELLS = [
  { id: 'cell-roof', hint: 'On the roof of a tower in Downtown (take a grav-lift up)', at: E => { const L = E.lifts.lifts.filter(l => l !== E.station.lift).sort((a, b) => Math.hypot(a.x - 210, a.z + 300) - Math.hypot(b.x - 210, b.z + 300))[0]; return [L.x + L.push[0] * 7, L.z + L.push[1] * 7, L.roof]; } },
  { id: 'cell-pier', hint: 'At the far end of Arcade Pier', at: E => { const p = E.bay.pier, a = p.walkA + Math.PI, r = E.T.P.pier.r - 4; return [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, p.y]; } },
  { id: 'cell-spring', hint: 'On the rim of the spring in Skyline Heights', at: E => { const s = E.T.P.spring; return [s.x + s.r + 3.2, s.z, null]; } },
  { id: 'cell-low', hint: 'Deep in the Lowlines', at: E => { const L = E.T.P.low; return [L.x + 30, L.z - 40, null]; } },
  { id: 'cell-station', hint: 'Up on the platform of Silverfall Station', at: E => { const L = E.station.lift; return [L.x + L.push[0] * 6, L.z + L.push[1] * 6 + 14, L.roof]; } },
  { id: 'cell-pond', hint: 'Floating over the pond in Rootwood Park', at: E => { const p = E.T.P.pond; return [p.x, p.z, 1.1]; } }
];
export const CELL_TOTAL = 8;
// which camp guards each relay
export const RELAY_CAMPS = { relaylow: 'city-low-a', relayyards: 'city-yards-a', relaylabs: 'city-labs-a', relaybay: 'city-bay-a', relaystation: 'city-station-a', relayheights: 'city-heights-a', relayarena: 'city-arena-a', relaypark: 'city-park-a' };

function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// a Viridian Cell: a glass capsule with a green spark in it, capped in silver
function cellGeo() {
  const glass = new THREE.CylinderGeometry(0.2, 0.2, 0.6, 12); const capA = new THREE.CylinderGeometry(0.24, 0.24, 0.12, 12); capA.translate(0, 0.36, 0);
  const capB = capA.clone(); capB.translate(0, -0.72, 0); const pin = new THREE.CylinderGeometry(0.07, 0.07, 0.12, 8); pin.translate(0, 0.48, 0);
  return { glass, caps: merge([capA, capB, pin]) };
}
// Gloom crystals over a relay while machines still guard it
function gloomShardsGeo(seed) {
  let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, parts = [];
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU + R() * 0.3, r = 1.9 + R() * 1.2, h = 1 + R() * 1.8, w = 0.18 + R() * 0.2;
    const c = new THREE.ConeGeometry(w, h, 5); c.translate(0, h / 2, 0); c.rotateZ((R() - 0.5) * 0.8); c.rotateX((R() - 0.5) * 0.8); c.translate(Math.cos(a) * r, 0.6, Math.sin(a) * r);
    const n = c.attributes.position.count, col = new Float32Array(n * 3), C = new THREE.Color(i % 3 ? '#3a1458' : '#7a2ab8');
    for (let k = 0; k < n; k++) { col[k * 3] = C.r; col[k * 3 + 1] = C.g; col[k * 3 + 2] = C.b; }
    c.setAttribute('color', new THREE.BufferAttribute(col, 3)); parts.push(c.toNonIndexed());
  }
  return merge(parts);
}

class Cell {
  constructor(H, def, x, y, z) {
    this.H = H; this.id = def.id; this.def = def; this.pos = new V3(x, y, z); this.t = Math.random() * 10;
    const g = this.group = new THREE.Group(); g.position.set(x, y, z);
    this.body = new THREE.Group(); this.body.position.y = 1.2; g.add(this.body);
    this.body.add(new THREE.Mesh(H.geo.cell.glass, H.mat.glass), new THREE.Mesh(H.geo.cell.caps, H.mat.caps));
    const spark = new THREE.Mesh(H.geo.spark, H.mat.spark); this.body.add(spark); this.spark = spark;
    const halo = new THREE.Sprite(H.mat.halo); halo.scale.setScalar(1.8); this.body.add(halo); this.halo = halo;
    this.beam = new THREE.Mesh(H.geo.beam, H.mat.beam); g.add(this.beam);
    this.ring = new THREE.Mesh(H.geo.ring, H.mat.ring); this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.06; g.add(this.ring);
    H.era.scene.add(g);
    this.em = H.app.fx.emitter({ kind: 'magic', x, y: y + 1.1, z, rate: 4, r: 0.4, speed: 0.4, up: 1.2, out: 0.2, range: 80, era: 'city', o: { col: [1.2, 3.2, 1.8] } });
  }
  update(dt, hero) {
    this.t += dt;
    if (this.flyT !== undefined) {
      this.flyT += dt; const k = Math.min(1, this.flyT / 0.45), e = k * k * (3 - 2 * k);
      this.group.position.lerpVectors(this.from, new V3(hero.x, hero.y + 0.2, hero.z), e); this.body.scale.setScalar(1 - e * 0.7);
      this.beam.scale.y = 1 - e; this.ring.scale.setScalar(1 - e);
      if (k >= 1) { this.remove(); return true; }
      return false;
    }
    this.body.position.y = 1.2 + Math.sin(this.t * 1.6) * 0.15; this.body.rotation.y += dt * 0.9; this.body.rotation.z = Math.sin(this.t * 0.9) * 0.15;
    this.spark.scale.setScalar(0.8 + Math.sin(this.t * 9) * 0.15 + Math.random() * 0.1);
    const cam = this.H.app.camera.position, dc = Math.hypot(cam.x - this.pos.x, cam.z - this.pos.z);
    const w = 1 + Math.max(0, dc - 40) / 45; this.beam.scale.set(w, 1, w);
    this.halo.scale.setScalar(lerp(1.2, 2.1, smooth(3, 14, dc)));
    this.ring.scale.setScalar(1 + Math.sin(this.t * 2.2) * 0.08);
    return false;
  }
  take() { this.flyT = 0; this.from = this.group.position.clone(); if (this.em) { this.H.app.fx.removeEmitter(this.em); this.em = null; } }
  remove() { this.group.removeFromParent(); if (this.em) this.H.app.fx.removeEmitter(this.em); this.em = null; this.gone = true; }
}

export class Relays {
  constructor(app, era) {
    this.app = app; this.era = era; this.cells = []; this.seeds = this.cells; this.cine = null;
    const cg = cellGeo();
    this.geo = { cell: cg, spark: new THREE.IcosahedronGeometry(0.12, 1), beam: (() => { const g = new THREE.CylinderGeometry(0.4, 0.8, 150, 12, 1, true); g.translate(0, 75, 0); return g; })(), ring: new THREE.RingGeometry(0.8, 1.05, 40) };
    this.mat = {
      glass: glowMat('#9effc8', { k: 0.7, add: true, opacity: 0.55 }), caps: glowMat('#dfe4f0', { k: 1.0 }), spark: glowMat('#d8ffe4', { k: 3.2 }),
      beam: glowMat('#7dffb0', { k: 0.5, add: true, opacity: 0.22, double: true }), ring: glowMat('#9fffc8', { k: 1.3, add: true, opacity: 0.55, double: true }),
      halo: new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color('#8fffbc').multiplyScalar(1.6), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }),
      shards: null
    };
    this.mat.beam.depthWrite = false;
    // every relay: the pylon (from the world), its Gloom crystals while guarded
    this.shrines = {};
    for (const id of RELAY_IDS) {
      const R = era.relays[id], info = RELAY_INFO[id];
      this.shrines[id] = { id, R, name: info.name, info, s: { x: R.x, z: R.z, gy: R.gy, top: R.gy + 0.82 }, camps: [RELAY_CAMPS[id]], shards: null };
    }
    app.bus.on('campCleared', c => this.onCampCleared(c));
    this.sync(true);
  }
  get prog() { return this.app.prog; }
  // ---------- what the save says ----------
  healed(id) { return !!(this.prog.relays && this.prog.relays[id]); }
  count() { return RELAY_IDS.filter(id => this.healed(id)).length; }
  sealed(id) { const S = this.shrines[id]; return !!S && !this.healed(id) && S.camps.some(c => !(this.prog.cleared && this.prog.cleared[c])); }
  found() { return Object.keys(this.prog.opened || {}).filter(k => k.startsWith('cell-')).length + (this.prog.flags.vesperCell ? 1 : 0); }
  sync(first) {
    const P = this.prog; P.relays = P.relays || {}; P.cleared = P.cleared || {}; P.opened = P.opened || {};
    const E = this.era;
    if (!first) { E.healed = {}; E.applyHeal(); }
    for (const id of RELAY_IDS) {
      const S = this.shrines[id], on = this.healed(id);
      S.R.set(on);
      if (on) E.heal(S.info.zone, S.s.x, S.s.z, true);
      this.setShards(S, this.sealed(id));
    }
    if (this.count() >= RELAY_IDS.length) E.heal('plaza', E.T.P.plaza.x, E.T.P.plaza.z, true);
    E.tree.heartline.setPower(this.count() / RELAY_IDS.length); if (E.labYard) E.labYard.setPower(this.count());
    for (const c of this.cells) c.remove(); this.cells = [];
    for (const def of CELLS) if (!P.opened[def.id]) { const [x, z, y] = def.at(E); this.cells.push(new Cell(this, def, x, y === null || y === undefined ? E.groundAt(x, z) : y, z)); }
    for (const k in (P.drops || {})) if (k.startsWith('cell-') && !P.opened[k]) { const [x, y, z] = P.drops[k]; this.cells.push(new Cell(this, { id: k, hint: '' }, x, y, z)); }
    this.seeds = this.cells;
    applyStrength(this.app);
  }
  // ---------- the Gloom crystals over a guarded relay ----------
  setShards(S, on) {
    if (on && !S.shards) {
      if (!this.mat.shards) { this.mat.shards = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: new THREE.Color('#5a1a8a'), emissiveIntensity: 0.6 }); }
      const m = new THREE.Mesh(gloomShardsGeo(S.id.length * 17 + 3), this.mat.shards); m.position.set(S.s.x, S.s.gy, S.s.z); m.castShadow = true; this.era.scene.add(m); S.shards = m;
      S.gloomEm = this.app.fx.emitter({ kind: 'gloommote', x: S.s.x, y: S.s.gy + 1.6, z: S.s.z, rate: 3, r: 2.5, speed: 0.3, up: 0.8, out: 0.3, range: 70, era: 'city' });
    } else if (!on && S.shards) { S.shards.removeFromParent(); S.shards = null; if (S.gloomEm) this.app.fx.removeEmitter(S.gloomEm); S.gloomEm = null; }
  }
  onCampCleared(c) {
    if (this.app.era !== this.era) return;
    const P = this.prog; P.cleared = P.cleared || {}; const first = !P.cleared[c.id]; P.cleared[c.id] = 1;
    // the Sentinel of Amber Yards was carrying a Viridian Cell
    if (c.id === 'city-yards-b' && !P.opened['cell-yards'] && !(P.drops && P.drops['cell-yards'])) this.drop('cell-yards', c.x, c.z);
    if (!first) return;
    for (const id of RELAY_IDS) {
      const S = this.shrines[id];
      if (S.camps.includes(c.id) && S.shards && !this.sealed(id)) { S.crack = 0; this.app.bus.emit('shardsBreak', { id }); setTimeout(() => this.app.hud.toast(`The Gloom crystals on <b>${S.name.replace(/^The /, 'the ')}</b> crack and fall away`, '#c9ffd8'), 600); }
    }
  }
  // where the Sentinel of Amber Yards walks about with its Viridian Cell (null once somebody has stopped it)
  carried() {
    const P = this.prog, c = this.app.spawner && this.app.spawner.camps && this.app.spawner.camps.find(c => c.keeps === 'cell-yards'); if (!c || (P.opened && P.opened['cell-yards']) || (P.drops && P.drops['cell-yards'])) return null;
    const e = c.alive.find(e => e.alive && e.kind === 'sentinel'), q = e ? e.pos : c; return { x: q.x, z: q.z, y: this.era.groundAt(q.x, q.z) };
  }
  drop(id, x, z) {
    const E = this.era, y = E.groundAt(x, z);
    this.prog.drops = this.prog.drops || {}; this.prog.drops[id] = [x, y, z];
    const c = new Cell(this, { id, hint: '' }, x, y, z); c.body.position.y = 9; c.falling = true; this.cells.push(c);
    this.app.fx.burst('magic', x, y + 9, z, 20, 3, { up: 0.6, col: [1.2, 3.2, 1.8] });
    this.app.bus.emit('seedDrop', { id });
    this.app.save();
  }
  // ---------- each frame ----------
  update(dt) {
    const app = this.app, Pl = app.player, hero = Pl.pos, t = app.t;
    for (const c of this.cells) {
      if (c.falling) { c.body.position.y = Math.max(1.2, c.body.position.y - dt * 7); c.t += dt; if (c.body.position.y <= 1.21) { c.falling = false; app.fx.ring('magic', c.pos.x, c.pos.y + 0.2, c.pos.z, 0.6, 14, 3, { vy: 0.6, col: [1.2, 3.2, 1.8] }); } continue; }
      if (c.update(dt, hero)) continue;
      if (c.flyT === undefined && app.state === 'play' && Pl.mode !== 'ko') {
        const dx = hero.x - c.pos.x, dz = hero.z - c.pos.z, dy = hero.y - c.pos.y;
        if (dx * dx + dz * dz < 1.9 * 1.9 && dy > -1.6 && dy < 2.8) this.collect(c);
      }
    }
    this.cells = this.cells.filter(c => !c.gone); this.seeds = this.cells;
    for (const id of RELAY_IDS) {
      const S = this.shrines[id], R = S.R;
      if (S.shards && S.crack !== undefined) {
        S.crack += dt; const k = clamp(S.crack / 1.4, 0, 1), e = k * k;
        S.shards.scale.set(1 + e * 0.3, Math.max(0.001, 1 - e), 1 + e * 0.3);
        if (Math.random() < dt * 30) app.fx.one('gloom', S.s.x + (Math.random() - 0.5) * 6, S.s.gy + 1 + Math.random() * 1.5, S.s.z + (Math.random() - 0.5) * 6, 0, 0.8, 0);
        if (k >= 1) { this.setShards(S, false); S.crack = undefined; }
      }
      // a dead relay's crown stutters violet; a lit one breathes green, its beam pulsing up into the sky
      if (this.cine && this.cine.S === S) continue;
      if (R.lit) { R.orbMat.color.setRGB(0.5, 2.6, 1.2).multiplyScalar(0.85 + 0.15 * Math.sin(t * 2.4 + id.length)); R.beam.material.uniforms.t.value = t; R.orb.rotation.y += dt * 0.6; }
      else { const on = Math.sin(t * 23 + id.length * 3) > -0.2 && Math.random() > 0.04; R.orbMat.color.setRGB(0.9, 0.3, 1.8).multiplyScalar(on ? 1 : 0.25); }
    }
    if (this.cine) this.updateCine(dt);
  }
  collect(c) {
    const P = this.prog; c.take();
    P.opened[c.id] = 1; P.items.cell = (P.items.cell || 0) + 1; if (P.drops) delete P.drops[c.id];
    const app = this.app;
    app.fx.burst('magic', c.pos.x, c.pos.y + 1.2, c.pos.z, 34, 4.5, { up: 0.9, col: [1.2, 3.2, 1.8] }); app.fx.ring('star', c.pos.x, c.pos.y + 0.3, c.pos.z, 0.5, 18, 5, { vy: 0.3 });
    app.player.cheerT = 1.4; app.bus.emit('seedFound', { id: c.id, cell: true });
    app.hud.questBanner('VIRIDIAN CELL FOUND', 'A spark of the Tree\'s green light', `${this.found()} of ${CELL_TOTAL} found · plug it into a Heartline Relay`);
    app.save();
  }
  // Vesper's gift (no cell in the world for it)
  give() { const P = this.prog; P.flags.vesperCell = 1; P.items.cell = (P.items.cell || 0) + 1; this.app.hud.item('cell', 1); this.app.save(); }
  // ---------- at a relay (E) ----------
  near(P) {
    for (const id of RELAY_IDS) { const s = this.shrines[id].s, d = Math.hypot(P.x - s.x, P.z - s.z); if (d < 4.6 && Math.abs(P.y - (s.gy + 0.6)) < 1.9) return this.shrines[id]; }
    return null;
  }
  promptFor(S) {
    if (this.healed(S.id)) return { html: `Rest by <b>${S.name.replace(/^The /, 'the ')}</b>`, act: true, rest: true };
    if (this.sealed(S.id)) return { html: `Gloom crystals cover the relay · <b>stop the machines here</b>`, act: false, locked: true };
    if (!(this.prog.items.cell > 0)) return { html: `The relay needs a <b>Viridian Cell</b>`, act: false, locked: true };
    return { html: `Plug a <b>Viridian Cell</b> into the relay`, act: true };
  }
  mapMark(id, healed, sealed) {
    const S = this.shrines[id];
    return { kind: healed ? 'relayOn' : 'relay', name: S.name,
      sub: healed ? 'Lit · click to travel here' : sealed ? 'Gloom crystals: stop the machines first' : 'Dead · plug in a Viridian Cell' };
  }
  rest(S) {
    const app = this.app, Pl = app.player, s = S.s, a = S.R.face;
    Pl.hp = Pl.maxHp; Pl.st = Pl.maxSt; Pl.cheerT = 1.2;
    this.prog.checkpoint = { era: 'city', x: s.x + Math.sin(a) * 6.5, z: s.z + Math.cos(a) * 6.5, a, name: S.name };
    app.fx.burst('magic', Pl.pos.x, Pl.pos.y + 0.9, Pl.pos.z, 24, 2.2, { up: 1.2, col: [1.2, 3.2, 1.8] });
    app.bus.emit('rest'); app.hud.toast(`Sprig sits in the relay's warm hum. <b>Health restored</b> · you'll wake up here`, '#9fffc8');
    app.save();
  }
  // ---------- plugging in a cell: a short scene ----------
  plant(S) {
    const app = this.app, P = this.prog, Pl = app.player, s = S.s, face = S.R.face;
    P.items.cell--; if (P.items.cell <= 0) delete P.items.cell;
    const fx = Math.sin(face), fz = Math.cos(face);
    this.cine = { S, t: 0, face, from: Pl.pos.clone(), to: new V3(s.x + fx * 1.9, s.gy + 0.82, s.z + fz * 1.9), yaw: face + Math.PI, camFrom: app.camera.position.clone(), lookFrom: app.camera.position.clone().add(app.camera.getWorldDirection(new V3()).multiplyScalar(10)), stage: 0, lit: 0 };
    const gem = new THREE.Group(); gem.add(new THREE.Mesh(this.geo.cell.glass, this.mat.glass), new THREE.Mesh(this.geo.cell.caps, this.mat.caps), new THREE.Mesh(this.geo.spark, this.mat.spark));
    const halo = new THREE.Sprite(this.mat.halo); halo.scale.setScalar(1.6); gem.add(halo); gem.visible = false; this.era.scene.add(gem); this.cine.gem = gem;
    app.state = 'cine'; app.hud.prompt(null); app.hud.root.classList.add('talking'); document.getElementById('bars').classList.add('on');
    app.bus.emit('cellStart', { id: S.id });
  }
  updateCine(dt) {
    const C = this.cine, app = this.app, Pl = app.player, S = C.S, s = S.s, R = S.R, cam = app.camera, E = this.era;
    C.t += dt; const t = C.t, fx = Math.sin(C.face), fz = Math.cos(C.face);
    const wk = clamp(t / 0.7, 0, 1);
    Pl.pos.lerpVectors(C.from, C.to, wk * wk * (3 - 2 * wk)); Pl.vel && Pl.vel.set(0, 0, 0); Pl.yaw = C.yaw;
    Pl.forceMode = t > 0.7 && t < 2.2 ? 'plant' : t >= 4.6 && t < 6.6 ? 'cheer' : null;
    Pl.pose = t > 0.7 && t < 1.7 ? { h0: new V3(-0.14, 1.15, 0.3), h1: new V3(0.14, 1.15, 0.3), lean: -0.1 } : null;
    // the cell: held up, then it slides into the socket
    const gem = C.gem, sock = new V3(s.x + fx * 0.86, s.gy + 1.55, s.z + fz * 0.86), hand = new V3(Pl.pos.x + Math.sin(C.yaw) * 0.4, Pl.pos.y + 1.3, Pl.pos.z + Math.cos(C.yaw) * 0.4);
    if (t > 0.75 && t < 2.3) {
      gem.visible = true;
      const k = clamp((t - 1.3) / 0.8, 0, 1), e = k * k * (3 - 2 * k);
      gem.position.lerpVectors(hand, sock, e); gem.rotation.set(e * Math.PI / 2, C.face, 0); gem.scale.setScalar(0.9 - e * 0.3);
      if (Math.random() < dt * 40) app.fx.one('magic', gem.position.x, gem.position.y, gem.position.z, (Math.random() - 0.5) * 0.4, 0.3, (Math.random() - 0.5) * 0.4, { col: [1.2, 3.2, 1.8] });
    }
    if (t >= 2.15 && C.stage === 0) {
      C.stage = 1; gem.visible = false;
      R.slitMat.color.set('#7dffb0').multiplyScalar(2.6);
      app.fx.burst('spark', sock.x, sock.y, sock.z, 26, 4, { up: 0.8, col: [1.6, 3.4, 2] });
      app.combat && (app.combat.hitstop = 0.06); app.bus.emit('cellSet', { id: S.id });
    }
    // the rings light one after another, bottom to top, each with a rising note
    if (C.stage >= 1) {
      const n = Math.min(R.rings.length, Math.floor(clamp((t - 2.35) / 1.7, 0, 1) * (R.rings.length + 0.99)));
      while (C.lit < n) { const i = C.lit++; R.ring(i, true); app.bus.emit('relayRing', { i }); app.fx.ring('spark', s.x, s.gy + R.rings[i].y, s.z, 0.9, 14, 3, { vy: 0.2, col: [1.2, 3.2, 1.8] }); }
      for (let i = 0; i < C.lit; i++) R.rings[i].on.scale.setScalar(1.02 + Math.max(0, 0.25 - (t - 2.35 - i * 0.3)) * 1.5);
    }
    // the crown flares, the beam stands up into the sky, a wave of green rolls out through the district
    if (t >= 4.3 && C.stage === 1) {
      C.stage = 2; this.prog.relays[S.id] = 1;
      R.set(true); R.beam.material.uniforms.k.value = 0;
      E.heal(S.info.zone, s.x, s.z);
      const top = s.gy + 9.5;
      app.fx.burst('magic', s.x, top, s.z, 50, 8, { up: 1, col: [1.2, 3.2, 1.8] }); app.fx.ring('magic', s.x, s.gy + 1.5, s.z, 2, 60, 24, { vy: 0.4, col: [1.2, 3.2, 1.8] });
      app.fx.ring('spark', s.x, s.gy + 0.6, s.z, 2.5, 40, 18, { vy: 0.6, col: [1.6, 3.4, 2] });
      app.bus.emit('restore', { id: S.id, relay: true }); app.bus.emit('relayOn', { id: S.id }); C.shake = 0.5;
      applyStrength(this.app); Pl.hp = Pl.maxHp;
      this.prog.checkpoint = { era: 'city', x: s.x + fx * 6.5, z: s.z + fz * 6.5, a: C.face, name: S.name };
      E.tree.heartline.setPower(this.count() / RELAY_IDS.length); if (E.labYard) E.labYard.setPower(this.count());
      if (this.count() >= RELAY_IDS.length) { C.finale = true; E.heal('plaza', E.T.P.plaza.x, E.T.P.plaza.z); }
    }
    if (C.stage >= 2) { R.beam.material.uniforms.k.value = clamp((t - 4.3) / 1.2, 0, 1); R.beam.material.uniforms.t.value = app.t; R.orbMat.color.setRGB(0.5, 2.6, 1.2).multiplyScalar(1 + Math.max(0, 1 - (t - 4.3)) * 2); }
    // the camera: in close at the socket, round and up the column with the rings, then back to see the beam
    const side = new V3(Math.cos(C.face), 0, -Math.sin(C.face));
    const c1 = new V3(s.x + fx * 5.5 + side.x * 3, s.gy + 2.4, s.z + fz * 5.5 + side.z * 3);
    const orb = t - 1.2, oa = C.face + 0.5 - orb * 0.1, c2 = new V3(s.x + Math.sin(oa) * 8, s.gy + 2.5 + orb * 1.1, s.z + Math.cos(oa) * 8);
    const c3 = new V3(s.x + fx * 30 + side.x * 14, s.gy + 16, s.z + fz * 30 + side.z * 14);
    const kA = smooth(0, 1.2, t), kB = smooth(1.2, 2.3, t), kC = smooth(4.4, 7.4, t);
    const p = new V3().lerpVectors(C.camFrom, c1, kA); p.lerp(c2, kB); p.lerp(c3, kC); cam.position.copy(p);
    const lookA = new V3(s.x, s.gy + 1.6, s.z), lookB = new V3(s.x, s.gy + 2.4 + clamp(t - 2.3, 0, 2) * 2.6, s.z), lookC = new V3(s.x, s.gy + 22, s.z);
    const look = new V3().lerpVectors(C.lookFrom, lookA, smooth(0, 0.9, t)); look.lerp(lookB, kB); look.lerp(lookC, kC);
    // (the camera stays out of the buildings)
    if (E.solidAt && E.solidAt(cam.position.x, cam.position.y, cam.position.z)) cam.position.lerp(new V3(s.x, cam.position.y, s.z), 0.6);
    if (C.shake > 0) { C.shake = Math.max(0, C.shake - dt * 0.7); const q = C.shake * C.shake * 0.7; cam.position.x += (Math.random() - 0.5) * q; cam.position.y += (Math.random() - 0.5) * q; cam.position.z += (Math.random() - 0.5) * q; }
    cam.lookAt(look);
    if (t >= 7.2 && C.stage === 2) {
      C.stage = 3; const n = this.count(), district = E.T.REGION_NAMES[S.info.zone] ? E.T.REGION_NAMES[S.info.zone][0] : S.name;
      app.hud.questBanner('HEARTLINE RELAY ONLINE', n >= RELAY_IDS.length ? 'The Heartlines run green again' : `${district} has its light back`, `Relays lit: ${n} of ${RELAY_IDS.length}  ·  Max health +10`);
    }
    const skip = t > 2.6 && app.input.pressed('Escape');
    if (t >= 8.8 || skip) this.endCine();
  }
  endCine() {
    const C = this.cine, app = this.app, Pl = app.player;
    if (C.stage < 2) { C.t = 4.3; this.updateCine(0); }
    C.S.R.set(true);
    C.gem.removeFromParent();
    Pl.forceMode = null; Pl.pose = null; this.cine = null;
    app.state = 'play'; app.hud.root.classList.remove('talking'); document.getElementById('bars').classList.remove('on');
    app.cam.snap(Pl.pos, Pl.yaw + Math.PI);
    if (C.finale) app.bus.emit('cityLit');
    app.save();
  }
}
