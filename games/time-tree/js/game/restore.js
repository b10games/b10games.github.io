// Bringing the Magic Forest back: Timeseeds and Root Shrines.
// The Gloom lies over nine places of the forest. In each stands an old Root Shrine, where the Time Tree's
// roots come up out of the ground. While Gloom creatures still roam there, black thorns grip the shrine;
// drive them all off once and the thorns wither away. Then a Timeseed (hidden somewhere in the world, won
// in a quest or freed from a boss) can be planted in it: the seed floats into the socket, the runes light
// one by one, a sapling of light grows, and a wave of colour rolls out over the land - the plants grow
// back, the water clears, the little animals come home. Every shrine woken makes Sprig stronger
// (+10 health) and becomes the place Sprig wakes up at after being knocked out.
import { THREE, worldMat, glowMat, tubeGeo, merge, tint, clamp, lerp, smooth, damp, TAU } from '../core/engine.js';
import { rng } from '../core/noise.js';
import { leafGeo } from '../actors/bean.js';
import { CAMPS } from '../world/forest_world.js';

const V3 = THREE.Vector3;
export const ZONE_NAMES = {
  glade: 'The Wilted Glade', hollow: 'The Hollow Stump', whisper: 'Whisperwood', arena: 'The Antler Ring', fen: 'Gloomfen',
  tree: 'Heartroot Hill', amber: 'The Amber Fields', lake: 'Lake Glimmer', ruins: 'The Ruins of Aldermoor'
};
export const SHRINE_COUNT = Object.keys(ZONE_NAMES).length;
const SEED_TOTAL = 9;

// the Timeseeds lying out in the world (the glade's is carried off by its Gloomlings and the Antler Ring's
// is held by Gloamhorn). y null: on the ground there
export const SEEDS = [
  { id: 'seed-hollow', hint: 'Deep inside the Hollow Stump', at: (E, P) => [P.hollow.x, P.hollow.z, E.stump.gy + 0.25] },
  { id: 'seed-whisper', hint: 'On the highest shelf of a Skyspire in Whisperwood', at: E => { const t = E.spires[0].top; return [t.x, t.z, t.y]; } },
  { id: 'seed-lake', hint: 'On the little island in Lake Glimmer', at: (E, P) => [P.isle.x, P.isle.z, null] },
  { id: 'seed-fen', hint: 'Beside the Gloom vortex in the heart of Gloomfen', at: () => [-1152, 2, null] },
  { id: 'seed-tree', hint: 'Among the roots of the Time Tree', at: () => [-40, -95, null] },
  { id: 'seed-ruins', hint: 'In the middle of the old colonnade at Aldermoor', at: (E, P) => [P.ruins.x, P.ruins.z, null] },
  { id: 'seed-amber', hint: 'Where the Thornbacks graze in the Amber Fields', at: () => [-640, -820, null] }
];

// ---------- shapes, made once ----------
function seedShape() {
  // a fat golden drop with a curl at the top and two tiny leaves
  const prof = []; for (let i = 0; i <= 14; i++) { const t = i / 14, a = t * Math.PI; prof.push(new THREE.Vector2(Math.sin(a) * 0.26 * (1 - t * 0.35) * (0.75 + 0.25 * Math.sin(a)), -Math.cos(a) * 0.32 + 0.02)); }
  const core = new THREE.LatheGeometry(prof, 18);
  const shell = core.clone(); shell.scale(1.35, 1.25, 1.35);
  const leaves = [];
  for (const s of [-1, 1]) { const l = leafGeo(0.22, 0.09, 0.3, 0.3, 6); l.rotateZ(s * 0.9); l.translate(0, 0.3, 0); leaves.push(l); }
  const stem = tubeGeo([[0, 0.26, 0, 0.025], [0.02, 0.34, 0, 0.02], [0.06, 0.38, 0, 0.012]], 5);
  return { core, shell, sprout: merge([...leaves.map(l => l.index ? l.toNonIndexed() : l), stem.index ? stem.toNonIndexed() : stem]) };
}
// a soft round spot of light for sprites
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// a tall beam of light, brightest at the bottom, fading to nothing at the top and at its edges
function beamMat(color) {
  return new THREE.ShaderMaterial({
    uniforms: { col: { value: new THREE.Color(color) }, t: { value: 0 }, k: { value: 1 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 col; uniform float t; uniform float k; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(abs(dot(vN, vV)), 1.6); float up = pow(1. - vUv.y, 1.8); float flick = 0.85 + 0.15 * sin(t * 3. + vUv.y * 18.); gl_FragColor = vec4(col * edge * up * flick * k, 1.); }',
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false
  });
}
// black thorns gripping a shrine: vines winding up the plinth and out to the standing stones
function thornGeo(seed) {
  const R = rng(seed), parts = [], up = new V3(0, 1, 0), q = new THREE.Quaternion(), d = new V3();
  const spikes = (pts, every) => {
    for (let k = 1; k < pts.length - 1; k += every) {
      const p = pts[k], a = Math.atan2(p[2], p[0]) + (R() - 0.5) * 1.2;
      d.set(Math.cos(a), (R() - 0.3) * 0.8, Math.sin(a)).normalize(); q.setFromUnitVectors(up, d);
      const c = new THREE.ConeGeometry(0.05 + p[3] * 0.3, 0.3 + R() * 0.18, 4); c.translate(0, 0.14, 0); c.applyQuaternion(q); c.translate(p[0], p[1], p[2]);
      parts.push(tint(c.toNonIndexed(), '#4b1d63'));
    }
  };
  for (let i = 0; i < 10; i++) {
    const a0 = i / 10 * TAU + R() * 0.4, turns = 0.6 + R() * 0.55, pts = [];
    for (let k = 0; k <= 14; k++) { const t = k / 14, a = a0 + t * turns * TAU, r = 1.36 - t * 0.3 + Math.sin(t * 9 + i) * 0.07; pts.push([Math.cos(a) * r, 0.72 + t * (1.6 + R() * 0.25), Math.sin(a) * r, 0.17 * (1 - t * 0.75)]); }
    parts.push(tint(tubeGeo(pts, 6).toNonIndexed(), '#2b0e3a')); spikes(pts, 2);
  }
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + 0.52, pts = [];
    for (let k = 0; k <= 8; k++) { const t = k / 8, w = Math.sin(t * 7 + i * 2) * 0.35; pts.push([Math.cos(a + w * 0.12) * (1.25 + t * 3.1), 0.86 + Math.sin(t * Math.PI) * 0.45, Math.sin(a + w * 0.12) * (1.25 + t * 3.1), 0.13 * (1 - t * 0.5)]); }
    parts.push(tint(tubeGeo(pts, 5).toNonIndexed(), '#2b0e3a')); spikes(pts, 2);
  }
  return merge(parts);
}
// the little tree of light that grows from a woken shrine
function saplingGeo() {
  const parts = [], R = rng(7);
  parts.push(tubeGeo([[0, 0, 0, 0.09], [0.03, 0.5, 0, 0.07], [-0.02, 1.0, 0.02, 0.05], [0.02, 1.5, 0, 0.03]], 6).toNonIndexed());
  for (const [y, a, l] of [[0.7, 0.4, 0.55], [1.0, 2.6, 0.5], [1.25, 4.4, 0.42], [0.85, 5.6, 0.36]]) {
    parts.push(tubeGeo([[0, y, 0, 0.04], [Math.cos(a) * l * 0.5, y + 0.18, Math.sin(a) * l * 0.5, 0.03], [Math.cos(a) * l, y + 0.38, Math.sin(a) * l, 0.015]], 5).toNonIndexed());
  }
  const leaves = [];
  for (let i = 0; i < 16; i++) { const a = R() * TAU, y = 0.75 + R() * 0.95, r = 0.15 + R() * 0.45; const g = leafGeo(0.2, 0.09, 0.3, 0.2, 5); g.rotateX(-0.6 - R() * 0.6); g.rotateY(a); g.translate(Math.cos(a) * r, y, Math.sin(a) * r); leaves.push(g.index ? g.toNonIndexed() : g); }
  return { wood: merge(parts), leaves: merge(leaves) };
}

const angLerp = (a, b, k) => { const d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * k; };

// ---------- a Timeseed lying in the world ----------
class Seed {
  constructor(R, def, x, y, z) {
    this.R = R; this.id = def.id; this.def = def; this.pos = new V3(x, y, z); this.t = Math.random() * 10; this.got = false;
    const g = this.group = new THREE.Group(); g.position.set(x, y, z);
    this.body = new THREE.Group(); this.body.position.y = 1.15; g.add(this.body);
    this.body.add(new THREE.Mesh(R.geo.core, R.mat.core), new THREE.Mesh(R.geo.shell, R.mat.shell), new THREE.Mesh(R.geo.sprout, R.mat.sprout));
    const halo = new THREE.Sprite(R.mat.halo); halo.scale.setScalar(1.7); this.body.add(halo); this.halo = halo;
    this.beamMat = R.mat.beam.clone(); this.beam = new THREE.Mesh(R.geo.beam, this.beamMat); g.add(this.beam);
    this.ring = new THREE.Mesh(R.geo.ring, R.mat.ring); this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.06; g.add(this.ring);
    R.app.scene.add(g);
    this.em = R.app.fx.emitter({ kind: 'gold', x, y: y + 1.0, z, rate: 5, r: 0.5, speed: 0.4, up: 1.2, out: 0.2, range: 70 });
  }
  update(dt, hero) {
    this.t += dt;
    if (this.flyT !== undefined) {
      // flying into Sprig's hands
      this.flyT += dt; const k = Math.min(1, this.flyT / 0.45), e = k * k * (3 - 2 * k);
      this.group.position.lerpVectors(this.from, new V3(hero.x, hero.y + 0.2, hero.z), e); this.body.scale.setScalar(1 - e * 0.7);
      this.beam.scale.y = 1 - e; this.ring.scale.setScalar(1 - e);
      if (k >= 1) { this.remove(); return true; }
      return false;
    }
    this.body.position.y = 1.15 + Math.sin(this.t * 1.8) * 0.12; this.body.rotation.y += dt * 1.4;
    // the beam fades when Sprig is close (so it doesn't fill the screen) and is strongest from far away
    const cam = this.R.app.camera.position, dc = Math.hypot(cam.x - this.pos.x, cam.z - this.pos.z);
    this.beamMat.uniforms.t.value = this.t; this.beamMat.uniforms.k.value = 0.15 + 0.85 * smooth(6, 40, dc);
    // and gets wider far away, so a thread of light still shows above the treetops from a long way off
    const w = 1 + Math.max(0, dc - 40) / 45; this.beam.scale.set(w, 1, w);
    // the glow round the seed is softer up close
    this.halo.scale.setScalar(lerp(1.15, 1.9, smooth(3, 14, dc)));
    const pulse = 1 + Math.sin(this.t * 2.2) * 0.08; this.ring.scale.setScalar(pulse);
    return false;
  }
  take() { this.got = true; this.flyT = 0; this.from = this.group.position.clone(); if (this.em) { this.R.app.fx.removeEmitter(this.em); this.em = null; } }
  remove() { this.group.removeFromParent(); this.beamMat.dispose(); if (this.em) this.R.app.fx.removeEmitter(this.em); this.em = null; this.gone = true; }
}

// ---------- the restoration of the forest ----------
export class Restoration {
  constructor(app) {
    this.app = app; this.era = app.era; this.seeds = []; this.cine = null;
    const sh = seedShape();
    this.geo = {
      core: sh.core, shell: sh.shell, sprout: sh.sprout,
      beam: (() => { const g = new THREE.CylinderGeometry(0.45, 0.85, 170, 14, 1, true); g.translate(0, 85, 0); return g; })(),
      ring: new THREE.RingGeometry(0.75, 1.0, 40)
    };
    const halo = glowTex();
    this.mat = {
      core: glowMat('#ffcf4a', { k: 1.9 }), shell: glowMat('#fff0a8', { k: 0.8, add: true, opacity: 0.4 }),
      sprout: glowMat('#9dff6a', { k: 1.4 }), beam: beamMat('#ffcf6a'),
      ring: glowMat('#ffe08a', { k: 1.3, add: true, opacity: 0.55, double: true }),
      halo: new THREE.SpriteMaterial({ map: halo, color: new THREE.Color('#ffd66b').multiplyScalar(1.6), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }),
      thorn: worldMat({ vc: true, wrap: 0.45, rim: 0.7 }),
      bud: glowMat('#c14dff', { k: 1.8 }),
      sapWood: glowMat('#ffe7a0', { k: 1.25 }), sapLeaf: glowMat('#b6ff7a', { k: 1.5, double: true })
    };
    const sap = saplingGeo(); this.geo.sapWood = sap.wood; this.geo.sapLeaf = sap.leaves;
    // every shrine: its thorns while it is sealed, its sapling once woken
    this.shrines = {};
    for (const id in this.era.shrines) this.shrines[id] = { id, s: this.era.shrines[id], name: ZONE_NAMES[id] || id, thorns: null, sapling: null, camps: CAMPS.filter(c => c.zone === id).map(c => c.id) };
    const bus = app.bus;
    bus.on('campCleared', c => this.onCampCleared(c));
    this.sync(true);
  }
  get prog() { return this.app.prog; }
  // ---------- what the save says ----------
  healed(id) { return !!(this.prog.healed && this.prog.healed[id]); }
  count() { return Object.keys(ZONE_NAMES).filter(id => this.healed(id)).length; }
  sealed(id) { const S = this.shrines[id]; return !!S && !this.healed(id) && S.camps.some(c => !(this.prog.cleared && this.prog.cleared[c])); }
  found() { return Object.keys(this.prog.opened || {}).filter(k => k.startsWith('seed-')).length; }
  // make the world match the save: healed land, thorns, saplings, seeds still lying about. (At the start,
  // and again after "New Game".)
  sync(first) {
    const P = this.prog; P.healed = P.healed || {}; P.cleared = P.cleared || {}; P.opened = P.opened || {};
    const E = this.era;
    if (!first) { E.healed = {}; E.applyHeal(); }
    for (const id in this.shrines) {
      const S = this.shrines[id];
      if (this.healed(id)) { E.heal(id, S.s.x, S.s.z, true); this.setWoken(S, 1); }
      else this.setWoken(S, 0);
      this.setThorns(S, this.sealed(id));
    }
    for (const sd of this.seeds) sd.remove(); this.seeds = [];
    const T = E.T, PL = T.P;
    for (const def of SEEDS) if (!P.opened[def.id]) { let [x, z, y] = def.at(E, PL); if (y === null || y === undefined) y = E.groundAt(x, z); this.seeds.push(new Seed(this, def, x, y, z)); }
    // a seed that was dropped but not picked up yet (the glade's, Gloamhorn's)
    for (const k in (P.drops || {})) if (!P.opened[k]) { const [x, y, z] = P.drops[k]; this.seeds.push(new Seed(this, { id: k, hint: '' }, x, y, z)); }
    this.applyStrength();
  }
  // more health for every woken shrine
  applyStrength() {
    const Pl = this.app.player; if (!Pl) return;
    const max = 100 + this.count() * 10, was = Pl.maxHp; Pl.maxHp = max; if (max > was) Pl.hp += max - was; Pl.hp = Math.min(Pl.hp, max);
  }
  // ---------- thorns and saplings ----------
  setThorns(S, on) {
    if (on && !S.thorns) {
      const m = new THREE.Mesh(thornGeo(S.id.length * 13 + 5), this.mat.thorn); m.position.set(S.s.x, S.s.gy, S.s.z); m.castShadow = true;
      // violet buds on the vines
      const R = rng(S.id.length * 31), bud = new THREE.SphereGeometry(0.09, 8, 6), bs = [];
      for (let i = 0; i < 14; i++) { const a = R() * TAU, r = 1.1 + R() * 0.3, y = 0.9 + R() * 1.3; const g = bud.clone(); g.translate(Math.cos(a) * r, y, Math.sin(a) * r); bs.push(g.toNonIndexed()); }
      m.add(new THREE.Mesh(merge(bs), this.mat.bud));
      this.app.scene.add(m); S.thorns = m; S.thornK = 1;
      S.gloomEm = this.app.fx.emitter({ kind: 'gloommote', x: S.s.x, y: S.s.gy + 1.4, z: S.s.z, rate: 3, r: 1.6, speed: 0.3, up: 0.8, out: 0.3, range: 60 });
    } else if (!on && S.thorns) { S.thorns.removeFromParent(); S.thorns = null; if (S.gloomEm) this.app.fx.removeEmitter(S.gloomEm); S.gloomEm = null; }
  }
  setWoken(S, k) {
    const s = S.s;
    // the runes and the socket: violet while sick, gold once woken
    const c = new THREE.Color('#b04dff').lerp(new THREE.Color('#ffd25a'), k);
    s.runeMat.color.copy(c).multiplyScalar(1.6); s.socket.material.color.copy(c).multiplyScalar(1.2);
    if (k > 0 && !S.sapling) {
      const g = new THREE.Group(); g.position.set(s.x, s.top - 0.02, s.z);
      g.add(new THREE.Mesh(this.geo.sapWood, this.mat.sapWood), new THREE.Mesh(this.geo.sapLeaf, this.mat.sapLeaf));
      this.app.scene.add(g); S.sapling = g;
      S.goldEm = this.app.fx.emitter({ kind: 'gold', x: s.x, y: s.top + 0.6, z: s.z, rate: 2.2, r: 0.9, speed: 0.25, up: 1, out: 0.2, range: 70 });
    }
    if (S.sapling) S.sapling.scale.setScalar(Math.max(0.001, k));
    if (k <= 0 && S.sapling) { S.sapling.removeFromParent(); S.sapling = null; if (S.goldEm) this.app.fx.removeEmitter(S.goldEm); S.goldEm = null; }
  }
  // the last Gloom creatures of a place are gone: its shrine's thorns wither; in the glade they drop the
  // Timeseed they had been hoarding
  onCampCleared(c) {
    if (this.app.era !== this.era) return;
    const P = this.prog; P.cleared = P.cleared || {}; const first = !P.cleared[c.id]; P.cleared[c.id] = 1;
    if (!first || !c.zone) return;
    const S = this.shrines[c.zone];
    if (S && S.thorns && !this.sealed(c.zone)) { S.wither = 0; this.app.bus.emit('thornsWither', { id: c.zone }); setTimeout(() => this.app.hud.toast(`The thorns around the <b>Root Shrine</b> wither away`, '#c9a0ff'), 900); }
    if (c.zone === 'glade' && !this.sealed('glade') && !P.opened['seed-glade'] && !(P.drops && P.drops['seed-glade'])) this.drop('seed-glade', c.x, c.z);
  }
  // a Timeseed falls out of the air at a place (and stays there in the save until it is picked up)
  drop(id, x, z) {
    const E = this.era, y = E.groundAt(x, z);
    this.prog.drops = this.prog.drops || {}; this.prog.drops[id] = [x, y, z];
    const sd = new Seed(this, { id, hint: '' }, x, y, z); sd.body.position.y = 9; sd.falling = true; this.seeds.push(sd);
    this.app.fx.burst('gold', x, y + 9, z, 20, 3, { up: 0.6 });
    this.app.bus.emit('seedDrop', { id });
    this.app.save();
  }
  // ---------- each frame ----------
  update(dt) {
    const app = this.app, Pl = app.player, hero = Pl.pos;
    for (const sd of this.seeds) {
      if (sd.falling) { sd.body.position.y = Math.max(1.15, sd.body.position.y - dt * 7); sd.t += dt; if (sd.body.position.y <= 1.16) { sd.falling = false; app.fx.ring('gold', sd.pos.x, sd.pos.y + 0.2, sd.pos.z, 0.6, 14, 3, { vy: 0.6 }); app.bus.emit('seedLand'); } continue; }
      if (sd.update(dt, hero)) continue;
      if (!sd.got && app.state === 'play' && Pl.mode !== 'ko') {
        const dx = hero.x - sd.pos.x, dz = hero.z - sd.pos.z, dy = hero.y - sd.pos.y;
        const rr = Pl.ride ? 3.4 : 1.9, dyy = Pl.ride ? dy - 3.9 : dy;
        if (dx * dx + dz * dz < rr * rr && dyy > -1.2 && dyy < 2.6) this.collect(sd);
      }
    }
    this.seeds = this.seeds.filter(sd => !sd.gone);
    // thorns withering after the last creature of a place falls
    for (const id in this.shrines) {
      const S = this.shrines[id];
      if (S.thorns && S.wither !== undefined) {
        S.wither += dt; const k = clamp(S.wither / 1.6, 0, 1), e = k * k;
        S.thorns.scale.set(1 + e * 0.2, Math.max(0.001, 1 - e), 1 + e * 0.2);
        if (Math.random() < dt * 30) app.fx.one('gloom', S.s.x + (Math.random() - 0.5) * 6, S.s.gy + 0.8 + Math.random() * 1.2, S.s.z + (Math.random() - 0.5) * 6, 0, 0.8, 0);
        if (k >= 1) { this.setThorns(S, false); S.wither = undefined; }
      } else if (S.thorns) { S.thorns.children[0].material.color.setScalar(1).multiplyScalar(1.4 + Math.sin(app.t * 2.4 + S.id.length) * 0.4).multiply(new THREE.Color('#c14dff')); }
      if (S.sapling && !this.cine) S.sapling.rotation.y += dt * 0.15;
    }
    if (this.cine) this.updateCine(dt);
  }
  collect(sd) {
    const P = this.prog; sd.take();
    P.opened[sd.id] = 1; P.items.timeseed = (P.items.timeseed || 0) + 1; if (P.drops) delete P.drops[sd.id];
    const app = this.app, h = app.player.pos;
    app.fx.burst('gold', sd.pos.x, sd.pos.y + 1.2, sd.pos.z, 34, 4.5, { up: 0.9 }); app.fx.ring('star', sd.pos.x, sd.pos.y + 0.3, sd.pos.z, 0.5, 18, 5, { vy: 0.3 });
    app.player.cheerT = 1.4; app.bus.emit('seedFound', { id: sd.id });
    const n = this.found();
    app.hud.questBanner('TIMESEED FOUND', 'A Seed of the Time Tree', `${n} of ${SEED_TOTAL} found · plant it in a Root Shrine`);
    app.save();
  }
  // ---------- talking to a shrine (E) ----------
  // the shrine Sprig stands at (on the stone ring, close to the plinth)
  near(P) {
    for (const id in this.shrines) { const s = this.shrines[id].s, d = Math.hypot(P.x - s.x, P.z - s.z); if (d < 3.4 && Math.abs(P.y - (s.gy + 0.85)) < 1.6) return this.shrines[id]; }
    return null;
  }
  // what the prompt says there, and whether E does anything
  promptFor(S) {
    if (this.healed(S.id)) return { html: `Rest at the <b>Root Shrine</b>`, act: true, rest: true };
    if (this.sealed(S.id)) { const left = S.camps.filter(c => !this.prog.cleared[c]).length; return { html: `Black thorns grip the shrine · <b>drive out the Gloom creatures here</b>${left > 1 ? ' (' + left + ' groups)' : ''}`, act: false, locked: true }; }
    if (!(this.prog.items.timeseed > 0)) return { html: `The shrine needs a <b>Timeseed</b>`, act: false, locked: true };
    return { html: `Plant a <b>Timeseed</b>`, act: true };
  }
  // resting at an awake shrine: full health, and this is where Sprig wakes up after a knock-out
  rest(S) {
    const app = this.app, Pl = app.player, s = S.s, a = Math.atan2(Pl.pos.x - s.x, Pl.pos.z - s.z);
    Pl.hp = Pl.maxHp; Pl.st = Pl.maxSt; Pl.cheerT = 1.2;
    this.prog.checkpoint = { x: s.x + Math.sin(a) * 7.5, z: s.z + Math.cos(a) * 7.5, a, name: S.name };
    app.fx.burst('gold', Pl.pos.x, Pl.pos.y + 0.9, Pl.pos.z, 24, 2.2, { up: 1.2 }); app.fx.ring('heal', s.x, s.top, s.z, 0.6, 16, 2.5, { vy: 0.8 });
    app.bus.emit('rest'); app.hud.toast(`Sprig rests a moment. <b>Health restored</b> · you'll wake up here`, '#ffd66b');
    app.save();
  }
  // ---------- planting: a short scene ----------
  plant(S) {
    const app = this.app, P = this.prog, Pl = app.player, s = S.s;
    P.items.timeseed--; if (P.items.timeseed <= 0) delete P.items.timeseed;
    // Sprig stands at the plinth's edge, on the side Sprig came from, facing it
    const a = Math.atan2(Pl.pos.x - s.x, Pl.pos.z - s.z), sx = s.x + Math.sin(a) * 1.9, sz = s.z + Math.cos(a) * 1.9;
    this.cine = { S, t: 0, a, from: Pl.pos.clone(), to: new V3(sx, s.gy + 0.85, sz), yaw: a + Math.PI, camFrom: app.camera.position.clone(), lookFrom: app.camera.position.clone().add(app.camera.getWorldDirection(new V3()).multiplyScalar(6)), runes: 0, stage: 0 };
    const sd = new THREE.Group(); sd.add(new THREE.Mesh(this.geo.core, this.mat.core), new THREE.Mesh(this.geo.shell, this.mat.shell), new THREE.Mesh(this.geo.sprout, this.mat.sprout));
    const halo = new THREE.Sprite(this.mat.halo); halo.scale.setScalar(1.8); sd.add(halo); sd.visible = false; app.scene.add(sd); this.cine.seed = sd;
    app.state = 'cine'; app.hud.prompt(null); app.hud.root.classList.add('talking'); document.getElementById('bars').classList.add('on');
    app.bus.emit('plantStart', { id: S.id });
  }
  updateCine(dt) {
    const C = this.cine, app = this.app, Pl = app.player, S = C.S, s = S.s, cam = app.camera;
    C.t += dt; const t = C.t;
    // Sprig walks to the plinth, then kneels and lifts the seed
    const wk = clamp(t / 0.7, 0, 1);
    Pl.pos.lerpVectors(C.from, C.to, wk * wk * (3 - 2 * wk)); Pl.vel && Pl.vel.set(0, 0, 0); Pl.yaw = C.yaw;
    Pl.forceMode = t > 0.7 && t < 2.3 ? 'plant' : t >= 4.2 && t < 6.2 ? 'cheer' : null;
    Pl.pose = t > 0.7 && t < 1.5 ? { h0: new V3(-0.14, 0.95, 0.34), h1: new V3(0.14, 0.95, 0.34), lean: -0.1 } : null;
    // the seed: lifted up in Sprig's hands, then it floats over into the socket
    const sd = C.seed, top = new V3(s.x, s.top + 0.25, s.z), hand = new V3(Pl.pos.x + Math.sin(C.yaw) * 0.45, Pl.pos.y + 1.15, Pl.pos.z + Math.cos(C.yaw) * 0.45);
    if (t > 0.75 && t < 2.6) {
      sd.visible = true; sd.rotation.y += dt * 3;
      const k = clamp((t - 1.3) / 1.0, 0, 1), e = k * k * (3 - 2 * k);
      sd.position.lerpVectors(hand, top, e); sd.position.y += Math.sin(e * Math.PI) * 0.9; sd.scale.setScalar(0.8 - e * 0.25);
      if (Math.random() < dt * 40) app.fx.one('gold', sd.position.x, sd.position.y, sd.position.z, (Math.random() - 0.5) * 0.4, 0.3, (Math.random() - 0.5) * 0.4);
    }
    if (t >= 2.3 && C.stage === 0) {
      C.stage = 1; sd.visible = false;
      app.fx.burst('gold', s.x, s.top + 0.3, s.z, 36, 5, { up: 1 }); app.fx.ring('star', s.x, s.top + 0.1, s.z, 0.4, 20, 6, { vy: 0.2 });
      app.combat && (app.combat.hitstop = 0.06); app.bus.emit('seedPlant', { id: S.id });
    }
    // the runes light up one after another, the sapling grows
    if (C.stage >= 1) {
      const k = clamp((t - 2.4) / 1.6, 0, 1); this.setWoken(S, k);
      const n = Math.floor(k * 6); while (C.runes < n) { C.runes++; app.bus.emit('rune', { i: C.runes }); const a = (C.runes - 1) / 6 * TAU; app.fx.burst('gold', s.x + Math.cos(a) * 4.3, s.gy + 2.4, s.z + Math.sin(a) * 4.3, 10, 2, { up: 0.6 }); }
      if (S.sapling) S.sapling.scale.setScalar(Math.max(0.001, k < 1 ? k * (1 + Math.sin(k * Math.PI) * 0.25) : 1));
    }
    // the wave of colour
    if (t >= 4.1 && C.stage === 1) {
      C.stage = 2; this.prog.healed[S.id] = 1;
      this.era.heal(S.id, s.x, s.z);
      app.fx.ring('gold', s.x, s.gy + 1.0, s.z, 2, 60, 22, { vy: 0.4 }); app.fx.ring('heal', s.x, s.gy + 0.6, s.z, 3, 40, 14, { vy: 1 });
      app.fx.burst('petal', s.x, s.gy + 3, s.z, 60, 7, { up: 1.2 });
      app.bus.emit('restore', { id: S.id }); C.shake = 0.55;
      this.applyStrength(); app.player.hp = app.player.maxHp;
      this.prog.checkpoint = { x: s.x + Math.sin(C.a) * 7.5, z: s.z + Math.cos(C.a) * 7.5, a: C.a, name: S.name };
      app.critters && app.critters.welcome(S.id, s.x, s.z);
    }
    if (C.stage === 2 && Math.random() < dt * 25) { const a = Math.random() * TAU, r = 3 + Math.random() * 10; app.fx.one('petal', s.x + Math.cos(a) * r, s.gy + 2 + Math.random() * 3, s.z + Math.sin(a) * r, 0, 0.5, 0); }
    // the camera: close and low at first, then rising up and back to watch the colour roll out
    // It swings round the shrine (outside the ring of stones if it started outside), comes in through
    // the gap between two stones to sit inside the ring, then rises out through the same gap.
    if (C.fromA === undefined) { const d = C.camFrom; C.fromA = Math.atan2(d.x - s.x, d.z - s.z); C.fromR = Math.hypot(d.x - s.x, d.z - s.z); C.fromH = d.y - s.gy; }
    const gap = Math.PI / 3, lowA = Math.round((C.a + 0.9) / gap) * gap, rise = smooth(3.9, 7.5, t);
    const outside = C.fromR > 4.3, kA = smooth(0, 0.8, t), kIn = smooth(outside ? 0.55 : 0, outside ? 1.35 : 0.8, t);
    const ca = angLerp(C.fromA, lowA, kA) + Math.max(0, t - 1.35) * 0.03;
    let camR = outside ? lerp(C.fromR, Math.max(C.fromR, 6.2), smooth(0, 0.35, t)) : C.fromR;
    camR = lerp(lerp(camR, 3.5, kIn), 22, rise);
    const camH = lerp(lerp(C.fromH, 2.2, kA), 16, rise);
    cam.position.set(s.x + Math.sin(ca) * camR, s.gy + camH, s.z + Math.cos(ca) * camR);
    const look = new V3(s.x, s.top - 0.35 + rise * -0.8, s.z), k0 = clamp(t / 0.9, 0, 1), e0 = k0 * k0 * (3 - 2 * k0);
    const lk = new V3().lerpVectors(C.lookFrom, look, e0);
    if (C.shake > 0) { C.shake = Math.max(0, C.shake - dt * 0.7); const q = C.shake * C.shake * 0.7; cam.position.x += (Math.random() - 0.5) * q; cam.position.y += (Math.random() - 0.5) * q; cam.position.z += (Math.random() - 0.5) * q; }
    cam.lookAt(lk);
    // the end: a banner with how many places are healed, back to playing
    if (t >= 6.4 && C.stage === 2) {
      C.stage = 3; const n = this.count();
      app.hud.questBanner(`${S.name.toUpperCase()} IS RESTORED`, 'The Gloom lets go', `Root Shrines awake: ${n} of ${SHRINE_COUNT}  ·  Max health +10`);
    }
    const skip = t > 2.6 && app.input.pressed('Escape');
    if (t >= 8.2 || skip) this.endCine();
  }
  endCine() {
    const C = this.cine, app = this.app, Pl = app.player;
    if (C.stage < 2) { C.t = 4.1; this.updateCine(0); }
    this.setWoken(C.S, 1); C.seed.removeFromParent();
    Pl.forceMode = null; Pl.pose = null; this.cine = null;
    app.state = 'play'; app.hud.root.classList.remove('talking'); document.getElementById('bars').classList.remove('on');
    app.cam.snap(Pl.pos, Pl.yaw + Math.PI);
    app.save();
  }
}
