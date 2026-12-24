// Bringing the Sky Isles back: Aria Crystals and Windharps.
// In the first days five great harps of stone and wood stood on little islets around Heartspring. The wind
// played them, and their song held the isles in their places and kept the storms away. The Gloom has
// reached back even here: the harps' crystals are gone, their strings hang silent, the Gloom creeps over
// their islets and the storm over Stormcrown grows. An Aria Crystal is sap of the young Time Tree, hardened
// in the first light. Set one in a harp (once the creatures guarding it are gone) and it sings again:
// its strings light one by one, a wave of wind rolls out and drives the Gloom away, and a bridge of wind
// forms from its islet back to the big island it belongs to. The Dawn Harp also clears the Gloom out of the
// rising air on Windstep (the way up to the Temple). Four harps singing weaken the storm enough to fly into
// it; the fifth calms it for good. Every harp singing gives Sprig +10 health, like a Root Shrine, and a
// singing harp is a place to rest and to wake up after a fall in battle.
import { THREE, glowMat, worldMat, tubeGeo, merge, tint, clamp, lerp, smooth, damp, TAU, U } from '../core/engine.js';
import { rng } from '../core/noise.js';
import * as T from '../world/sky_terrain.js';
import { applyStrength } from './strength.js';

const V3 = THREE.Vector3;
// each harp: its name, the patches of Gloom it heals, the island its wind bridge reaches, the camp guarding it
export const HARP_INFO = {
  harpdawn: { name: 'The Dawn Harp', zones: ['dawn'], bridge: 'heart', camp: 'sky-dawn', draft: 1 },
  harpsun: { name: 'The Sun Harp', zones: ['sun'], bridge: 'sunfield', camp: 'sky-sun' },
  harpglass: { name: 'The Glass Harp', zones: ['glass', 'hollows'], bridge: 'glimstone', camp: 'sky-glass' },
  harpstorm: { name: 'The Storm Harp', zones: ['gale', 'storm'], bridge: 'aerie', camp: 'sky-gale' },
  harpgold: { name: 'The Golden Harp', zones: ['gold'], bridge: 'orchard', camp: 'sky-gold' }
};
export const HARP_IDS = Object.keys(HARP_INFO);
// the Aria Crystals lying out in the world. Two more come from people and creatures: Lio gives Sprig
// one in Aerie, and the Gloomling Brute of the Old Rookery is carrying the last
export const CRYSTALS = [
  { id: 'aria-temple', hint: 'On top of the golden dome of the Temple of First Light', at: E => [E.temple.x + 2.6, E.temple.z, E.temple.floor + 11.6 + 0.78 * Math.sqrt(11.2 * 11.2 - 2.6 * 2.6) + 0.05] },
  { id: 'aria-hollows', hint: 'At the mouth of the Crystal Hollows', at: E => { const c = E.hollows.spires.cave; return [c[0], c[1], null, 6]; } },
  { id: 'aria-storm', hint: 'In the eye of the storm over Stormcrown', at: () => [940, -470, null] }
];
export const CRYSTAL_TOTAL = 5;
const STORM = { x: 940, z: -480 };

// ---------- shapes ----------
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function beamMat(color) {
  return new THREE.ShaderMaterial({
    uniforms: { col: { value: new THREE.Color(color) }, t: { value: 0 }, k: { value: 1 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 col; uniform float t; uniform float k; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(abs(dot(vN, vV)), 1.6); float up = pow(1. - vUv.y, 1.8); float flick = 0.85 + 0.15 * sin(t * 3. + vUv.y * 20.); gl_FragColor = vec4(col * 2.2, edge * up * flick * 0.55 * k); }',
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false
  });
}
// an Aria Crystal: a long six-sided gem with a bright heart, and a ring of little shards turning round it
function crystalGeo() {
  const g = new THREE.CylinderGeometry(0.2, 0.2, 0.5, 6, 1); const top = new THREE.ConeGeometry(0.2, 0.32, 6); top.translate(0, 0.41, 0); const bot = new THREE.ConeGeometry(0.2, 0.26, 6); bot.rotateX(Math.PI); bot.translate(0, -0.38, 0);
  return merge([g, top, bot]);
}
// Gloom crystals choking a harp while creatures still guard it
function gloomShardsGeo(seed) {
  const R = rng(seed), parts = [];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU + R() * 0.3, r = 2.3 + R() * 1.3, h = 0.9 + R() * 1.6, w = 0.18 + R() * 0.2;
    const c = new THREE.ConeGeometry(w, h, 5); c.translate(0, h / 2, 0); c.rotateZ((R() - 0.5) * 0.8); c.rotateX((R() - 0.5) * 0.8); c.translate(Math.cos(a) * r, 0.7, Math.sin(a) * r);
    parts.push(tint(c, i % 3 ? '#3a1458' : '#7a2ab8'));
  }
  return merge(parts);
}
// a bridge of wind: a ribbon of streaming light that grows from one end to the other
const WIND_VS = 'varying vec2 vUv; varying vec3 vWP; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const WIND_FS = `uniform float uGrow; uniform float uT; uniform float uL; varying vec2 vUv; varying vec3 vWP;
void main(){
  float s = vUv.x * uL;
  if (vUv.x > uGrow) discard;
  float side = abs(vUv.y - 0.5) * 2.;
  float edge = smoothstep(1., 0.7, side);
  // chevrons of wind streaming along, a bright rim at both sides and a glowing tip where it grows
  float chev = fract((s - uT * 6.) * 0.22 + side * 0.35);
  float band = smoothstep(0., 0.12, chev) * smoothstep(0.45, 0.12, chev);
  float rim = smoothstep(0.75, 0.95, side) * smoothstep(1.02, 0.95, side);
  float tip = smoothstep(uGrow - 0.03, uGrow, vUv.x) * step(uGrow, 0.999);
  vec3 c = mix(vec3(0.75, 0.97, 1.0), vec3(1.0, 0.98, 0.8), band);
  float a = edge * (0.22 + band * 0.32) + rim * 0.55 + tip * 1.2;
  gl_FragColor = vec4(c * (1.3 + tip * 2.), clamp(a, 0., 1.));
}`;

class Crystal {
  constructor(H, def, x, y, z) {
    this.H = H; this.id = def.id; this.def = def; this.pos = new V3(x, y, z); this.t = Math.random() * 10; this.got = false;
    const g = this.group = new THREE.Group(); g.position.set(x, y, z);
    this.body = new THREE.Group(); this.body.position.y = 1.25; g.add(this.body);
    const gem = new THREE.Mesh(H.geo.gem, H.mat.gem); gem.scale.set(1.1, 1.3, 1.1); this.body.add(gem);
    const core = new THREE.Mesh(H.geo.gem, H.mat.core); core.scale.setScalar(0.55); this.body.add(core);
    this.shards = new THREE.Group(); this.body.add(this.shards);
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(H.geo.gem, H.mat.gem); s.scale.setScalar(0.28); const a = i / 4 * TAU; s.position.set(Math.cos(a) * 0.62, Math.sin(a * 2) * 0.12, Math.sin(a) * 0.62); this.shards.add(s); }
    const halo = new THREE.Sprite(H.mat.halo); halo.scale.setScalar(1.9); this.body.add(halo); this.halo = halo;
    this.beamMat = H.mat.beam.clone(); this.beam = new THREE.Mesh(H.geo.beam, this.beamMat); g.add(this.beam);
    this.ring = new THREE.Mesh(H.geo.ring, H.mat.ring); this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.06; g.add(this.ring);
    H.era.scene.add(g);
    this.em = H.app.fx.emitter({ kind: 'magic', x, y: y + 1.1, z, rate: 5, r: 0.5, speed: 0.4, up: 1.2, out: 0.2, range: 80, era: 'sky', o: { col: [1.4, 2.8, 3.4] } });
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
    this.body.position.y = 1.25 + Math.sin(this.t * 1.6) * 0.15; this.body.rotation.y += dt * 0.9; this.shards.rotation.y -= dt * 2.2;
    const cam = this.H.app.camera.position, dc = Math.hypot(cam.x - this.pos.x, cam.z - this.pos.z);
    this.beamMat.uniforms.t.value = this.t; this.beamMat.uniforms.k.value = 0.15 + 0.85 * smooth(6, 40, dc);
    const w = 1 + Math.max(0, dc - 40) / 45; this.beam.scale.set(w, 1, w);
    this.halo.scale.setScalar(lerp(1.2, 2.1, smooth(3, 14, dc)));
    this.ring.scale.setScalar(1 + Math.sin(this.t * 2.2) * 0.08);
    return false;
  }
  take() { this.got = true; this.flyT = 0; this.from = this.group.position.clone(); if (this.em) { this.H.app.fx.removeEmitter(this.em); this.em = null; } }
  remove() { this.group.removeFromParent(); this.beamMat.dispose(); if (this.em) this.H.app.fx.removeEmitter(this.em); this.em = null; this.gone = true; }
}

export class Harps {
  constructor(app, era) {
    this.app = app; this.era = era; this.crystals = []; this.cine = null; this.seeds = this.crystals;
    this.geo = { gem: crystalGeo(), beam: (() => { const g = new THREE.CylinderGeometry(0.45, 0.85, 170, 14, 1, true); g.translate(0, 85, 0); return g; })(), ring: new THREE.RingGeometry(0.8, 1.05, 40) };
    this.mat = {
      gem: glowMat('#8ff6ff', { k: 1.9 }), core: glowMat('#ffffff', { k: 2.6 }), beam: beamMat('#7feaff'),
      ring: glowMat('#9ff4ff', { k: 1.3, add: true, opacity: 0.55, double: true }),
      halo: new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color('#8ff0ff').multiplyScalar(1.6), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }),
      shards: worldMat({ vc: true, wrap: 0.4, rim: 1.6, emissive: '#5a1a8a', ei: 0.6 }),
      lit: glowMat('#c8fbff', { k: 2.4 })
    };
    // every harp: its stones and strings (from the world), its Gloom shards while guarded, its wind bridge
    this.shrines = {};
    for (const id of HARP_IDS) {
      const h = era.harps[id], I = T.BYID[id], info = HARP_INFO[id];
      const S = { id, h, name: info.name, info, s: { x: h.x, z: h.z, gy: h.gy, top: h.gy + 1.25 }, camps: [info.camp], shards: null, bridge: this.buildBridge(I, T.BYID[info.bridge]) };
      // the seven strings, each lit on its own when the harp wakes
      S.strings = [];
      for (let i = 0; i < 7; i++) { const u = (i - 3) / 3.6, top = 11.5 + 1.25 - Math.abs(u) * 0.5; const m = new THREE.Mesh(tubeGeo([[u * 1.75, 1.6, 0, 0.05], [u * 1.6, top, 0, 0.05]], 4), this.mat.lit); m.visible = false; h.group.add(m); S.strings.push(m); }
      this.shrines[id] = S;
    }
    this.stormCalm = 0;
    app.bus.on('campCleared', c => this.onCampCleared(c));
    this.sync(true);
  }
  get prog() { return this.app.prog; }
  // ---------- what the save says ----------
  healed(id) { return !!(this.prog.harps && this.prog.harps[id]); }
  count() { return HARP_IDS.filter(id => this.healed(id)).length; }
  sealed(id) { const S = this.shrines[id]; return !!S && !this.healed(id) && S.camps.some(c => !(this.prog.cleared && this.prog.cleared[c])); }
  found() { return Object.keys(this.prog.opened || {}).filter(k => k.startsWith('aria-')).length; }
  sync(first) {
    const P = this.prog; P.harps = P.harps || {}; P.cleared = P.cleared || {}; P.opened = P.opened || {};
    const E = this.era;
    if (!first) { E.healed = {}; E.applyHeal(); }
    for (const id of HARP_IDS) {
      const S = this.shrines[id], on = this.healed(id);
      S.h.set(on); for (const m of S.strings) m.visible = on;
      if (on) { for (const z of S.info.zones) E.heal(z, S.s.x, S.s.z, true); }
      this.setBridge(S, on ? 1 : 0);
      this.setShards(S, this.sealed(id));
      if (S.info.draft) E.setDraftGloom && E.setDraftGloom(S.info.draft, on ? 0 : 1);
    }
    if (this.count() >= HARP_IDS.length) E.heal('rookery', T.BYID.rookery.x, T.BYID.rookery.z, true);
    this.stormCalm = this.stormTarget(); E.storm.calm = this.stormCalm; this.stormAir();
    for (const c of this.crystals) c.remove(); this.crystals = []; this.seeds = this.crystals;
    for (const def of CRYSTALS) if (!P.opened[def.id]) { let [x, z, y, back] = def.at(E); if (back) { const a = Math.atan2(E.hollows.x - x, E.hollows.z - z); x += Math.sin(a) * back; z += Math.cos(a) * back; } if (y === null || y === undefined) y = E.groundAt(x, z); this.crystals.push(new Crystal(this, def, x, y, z)); }
    for (const k in (P.drops || {})) if (k.startsWith('aria-') && !P.opened[k]) { const [x, y, z] = P.drops[k]; this.crystals.push(new Crystal(this, { id: k, hint: '' }, x, y, z)); }
    this.seeds = this.crystals;
    this.applyStrength();
  }
  // health: +10 for every Root Shrine woken in the forest, every harp singing here and every relay lit in Neon City
  applyStrength() { applyStrength(this.app); }
  // (while Mournwing fights, the storm comes back over her island: `grief`; it does not throw Sprig out then)
  stormTarget() { if (this.grief) return 0.2; const others = HARP_IDS.filter(id => id !== 'harpstorm' && this.healed(id)).length; return this.healed('harpstorm') ? 1 : others >= 4 ? 0.5 : others * 0.06; }
  // ---------- the Gloom shards round a guarded harp ----------
  setShards(S, on) {
    if (on && !S.shards) {
      const m = new THREE.Mesh(gloomShardsGeo(S.id.length * 17 + 3), this.mat.shards); m.position.set(S.s.x, S.s.gy, S.s.z); m.castShadow = true; this.era.scene.add(m); S.shards = m;
      S.gloomEm = this.app.fx.emitter({ kind: 'gloommote', x: S.s.x, y: S.s.gy + 1.6, z: S.s.z, rate: 3, r: 2.5, speed: 0.3, up: 0.8, out: 0.3, range: 70, era: 'sky' });
    } else if (!on && S.shards) { S.shards.removeFromParent(); S.shards = null; if (S.gloomEm) this.app.fx.removeEmitter(S.gloomEm); S.gloomEm = null; }
  }
  onCampCleared(c) {
    if (this.app.era !== this.era) return;
    const P = this.prog; P.cleared = P.cleared || {}; const first = !P.cleared[c.id]; P.cleared[c.id] = 1;
    if (!first) return;
    for (const id of HARP_IDS) {
      const S = this.shrines[id];
      if (S.camps.includes(c.id) && S.shards && !this.sealed(id)) { S.crack = 0; this.app.bus.emit('shardsBreak', { id }); setTimeout(() => this.app.hud.toast(`The Gloom crystals round <b>${S.name.replace(/^The /, 'the ')}</b> crack and fall away`, '#9ff4ff'), 900); }
    }
    // the Brute of the Old Rookery was carrying an Aria Crystal
    if (c.id === 'sky-rook-b' && !P.opened['aria-rookery'] && !(P.drops && P.drops['aria-rookery'])) this.drop('aria-rookery', c.x, c.z);
  }
  drop(id, x, z) {
    const E = this.era, y = E.groundAt(x, z);
    this.prog.drops = this.prog.drops || {}; this.prog.drops[id] = [x, y, z];
    const c = new Crystal(this, { id, hint: '' }, x, y, z); c.body.position.y = 9; c.falling = true; this.crystals.push(c);
    this.app.fx.burst('magic', x, y + 9, z, 20, 3, { up: 0.6, col: [1.4, 2.8, 3.4] });
    this.app.bus.emit('seedDrop', { id });
    this.app.save();
  }
  // ---------- wind bridges ----------
  buildBridge(A, B) {
    const edge = (I, x, z, inset) => { const a = Math.atan2(z - I.z, x - I.x), r = T.rimAt(I, a) - inset; return [I.x + Math.cos(a) * r, I.z + Math.sin(a) * r]; };
    const [ax, az] = edge(A, B.x, B.z, 4), [bx, bz] = edge(B, A.x, A.z, 4), E = this.era;
    const ya = E.groundAt(ax, az) + 0.15, yb = E.groundAt(bx, bz) + 0.15, L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, px = -dz, pz = dx;
    const arch = Math.min(10, L * 0.05), yAt = t => lerp(ya, yb, t) + Math.sin(t * Math.PI) * arch;
    const N = Math.max(24, Math.round(L / 2)), W = 1.7, pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, x = ax + dx * L * t, z = az + dz * L * t, y = yAt(t);
      pos.push(x - px * W, y, z - pz * W, x + px * W, y, z + pz * W); uv.push(t, 0, t, 1);
      if (i < N) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const mat = new THREE.ShaderMaterial({ vertexShader: WIND_VS, fragmentShader: WIND_FS, uniforms: { uGrow: { value: 0 }, uT: U.uTime, uL: { value: L } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.AdditiveBlending });
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false; E.scene.add(mesh);
    // walkable boxes along it (switched on as it grows), with low invisible sides
    const cols = [], seg = Math.max(3, Math.round(L / 3)), rot = Math.atan2(dx, dz);
    for (let i = 0; i < seg; i++) {
      const t0 = i / seg, t1 = (i + 1) / seg, tm = (t0 + t1) / 2, x = ax + dx * L * tm, z = az + dz * L * tm, h0 = yAt(t0), h1 = yAt(t1), y = (h0 + h1) / 2, k = (h1 - h0) / (L / seg);
      const deck = E.cols.box(x, z, W * 0.85, L / seg * 0.5 + 0.08, -rot, Math.min(h0, h1) - 0.7, y, { bridge: true, off: true, sx: k * dx, sz: k * dz });
      const sides = [-1, 1].map(sd => E.cols.box(x + px * sd * (W + 0.1), z + pz * sd * (W + 0.1), 0.1, L / seg * 0.5 + 0.08, -rot, y - 0.8, y + 1.2, { noStand: true, noCam: true, off: true }));
      cols.push({ t: tm, list: [deck, ...sides] });
    }
    const ems = [0.2, 0.5, 0.8].map(t => this.app.fx.emitter({ kind: 'mote', x: ax + dx * L * t, y: yAt(t) + 0.6, z: az + dz * L * t, rate: 3, r: 1.4, speed: 1.2, up: 0.6, out: 0.4, range: 200, on: false, era: 'sky' }));
    return { mesh, mat, cols, ems, grow: 0, ax, az, bx, bz, ya, yb, L, mid: [ax + dx * L * 0.5, yAt(0.5), az + dz * L * 0.5] };
  }
  setBridge(S, k) {
    const B = S.bridge; B.grow = k; B.mat.uniforms.uGrow.value = k; B.mesh.visible = k > 0.001;
    for (const c of B.cols) for (const col of c.list) col.off = c.t > k;
    for (const e of B.ems) e.on = k >= 1;
  }
  // ---------- each frame ----------
  update(dt) {
    const app = this.app, Pl = app.player, hero = Pl.pos;
    for (const c of this.crystals) {
      if (c.falling) { c.body.position.y = Math.max(1.25, c.body.position.y - dt * 7); c.t += dt; if (c.body.position.y <= 1.26) { c.falling = false; app.fx.ring('magic', c.pos.x, c.pos.y + 0.2, c.pos.z, 0.6, 14, 3, { vy: 0.6, col: [1.4, 2.8, 3.4] }); app.bus.emit('seedLand'); } continue; }
      if (c.update(dt, hero)) continue;
      if (!c.got && app.state === 'play' && Pl.mode !== 'ko') {
        const dx = hero.x - c.pos.x, dz = hero.z - c.pos.z, dy = hero.y - c.pos.y;
        if (dx * dx + dz * dz < 1.9 * 1.9 && dy > -1.2 && dy < 2.8) this.collect(c);
      }
    }
    this.crystals = this.crystals.filter(c => !c.gone); this.seeds = this.crystals;
    for (const id of HARP_IDS) {
      const S = this.shrines[id];
      // shards cracking and falling away
      if (S.shards && S.crack !== undefined) {
        S.crack += dt; const k = clamp(S.crack / 1.4, 0, 1), e = k * k;
        S.shards.scale.set(1 + e * 0.3, Math.max(0.001, 1 - e), 1 + e * 0.3);
        if (Math.random() < dt * 30) app.fx.one('gloom', S.s.x + (Math.random() - 0.5) * 7, S.s.gy + 1 + Math.random() * 1.5, S.s.z + (Math.random() - 0.5) * 7, 0, 0.8, 0);
        if (k >= 1) { this.setShards(S, false); S.crack = undefined; }
      } else if (S.shards) S.shards.rotation.y = Math.sin(app.t * 0.4 + S.id.length) * 0.03;
      // a singing harp: the strings shiver, notes of light drift up from them
      if (this.healed(id) && !(this.cine && this.cine.S === S)) {
        S.noteT = (S.noteT || Math.random()) - dt;
        const near = Math.hypot(hero.x - S.s.x, hero.z - S.s.z) < 140;
        for (let i = 0; i < 7; i++) S.strings[i].scale.x = 1 + Math.sin(app.t * (30 + i * 3)) * 0.6;
        if (near && S.noteT <= 0) { S.noteT = 0.35 + Math.random() * 0.5; const h = S.h, a = h.group.rotation.y, u = (Math.floor(Math.random() * 7) - 3) / 3.6; app.fx.one('magic', S.s.x + Math.cos(a) * u * 1.7, S.s.gy + 3 + Math.random() * 8, S.s.z - Math.sin(a) * u * 1.7, 0, 0.8, 0, { col: [1.4, 2.8, 3.4] }); }
      }
      // a wind bridge growing out over the gap
      const B = S.bridge;
      if (B.want !== undefined && B.grow < B.want) { this.setBridge(S, Math.min(B.want, B.grow + dt / Math.max(1.6, B.L / 45))); if (Math.random() < dt * 40) { const t = B.grow, x = lerp(B.ax, B.bx, t), z = lerp(B.az, B.bz, t); app.fx.burst('mote', x, this.era.groundAt(x, z) > -100 ? Math.max(this.era.groundAt(x, z), lerp(B.ya, B.yb, t)) + 0.5 : lerp(B.ya, B.yb, t) + 0.5, z, 2, 1.5, { up: 0.6 }); } }
    }
    // the storm grows quieter as the harps wake
    const want = this.stormTarget(); this.stormCalm = damp(this.stormCalm, want, 0.35, dt); this.era.storm.calm = this.stormCalm; if (this.raging !== this.airShut) this.stormAir();
    this.stormWind(dt);
    if (this.cine) this.updateCine(dt);
  }
  // does the storm still throw everybody back? (then the rising air behind the Storm Harp is choked too)
  get raging() { return this.stormCalm < 0.45 && !this.healed('harpstorm'); }
  stormAir() { this.airShut = this.raging; for (const i of T.STORMY) this.era.setDraftGloom && this.era.setDraftGloom(i, this.airShut ? 1 : 0); }
  // while the storm rages its winds throw Sprig back
  stormWind(dt) {
    const app = this.app, P = app.player; if (app.state !== 'play' || !this.raging) return;
    const dx = P.pos.x - STORM.x, dz = P.pos.z - STORM.z, d = Math.hypot(dx, dz); if (d > 245) return;
    const k = smooth(245, 170, d), f = 26 + k * 40;
    P.vel.x += dx / d * f * dt; P.vel.z += dz / d * f * dt; if (P.mode === 'glide' || !P.ground) P.vel.y = Math.min(P.vel.y, -2 * k);
    if (Math.random() < dt * 30) app.fx.one('mist', P.pos.x - dx / d * 6, P.pos.y + 1, P.pos.z - dz / d * 6, dx / d * 10, 0, dz / d * 10, { life: 0.8, scale: 0.6 });
    this.windT = (this.windT || 0) - dt;
    if (this.windT <= 0) { this.windT = 7; app.hud.toast('The storm\'s winds throw you back. <b>More Windharps must sing</b> before you can get through.', '#c9b8ff'); app.bus.emit('gust'); }
  }
  collect(c) {
    const P = this.prog; c.take();
    P.opened[c.id] = 1; P.items.aria = (P.items.aria || 0) + 1; if (P.drops) delete P.drops[c.id];
    const app = this.app;
    app.fx.burst('magic', c.pos.x, c.pos.y + 1.2, c.pos.z, 34, 4.5, { up: 0.9, col: [1.4, 2.8, 3.4] }); app.fx.ring('star', c.pos.x, c.pos.y + 0.3, c.pos.z, 0.5, 18, 5, { vy: 0.3 });
    app.player.cheerT = 1.4; app.bus.emit('seedFound', { id: c.id, aria: true });
    app.hud.questBanner('ARIA CRYSTAL FOUND', 'Sap of the young Time Tree', `${this.found() + (P.flags.lioCrystal ? 1 : 0)} of ${CRYSTAL_TOTAL} found · set it in a Windharp`);
    app.save();
  }
  // Lio's gift (no crystal in the world for it)
  give() { const P = this.prog; P.flags.lioCrystal = 1; P.items.aria = (P.items.aria || 0) + 1; this.app.hud.item('aria', 1); this.app.save(); }
  // ---------- at a harp (E) ----------
  near(P) {
    for (const id of HARP_IDS) { const s = this.shrines[id].s, d = Math.hypot(P.x - s.x, P.z - s.z); if (d < 4.4 && Math.abs(P.y - (s.gy + 0.9)) < 1.8) return this.shrines[id]; }
    return null;
  }
  promptFor(S) {
    if (this.healed(S.id)) return { html: `Rest by <b>${S.name.replace(/^The /, 'the ')}</b>`, act: true, rest: true };
    if (this.sealed(S.id)) return { html: `Gloom crystals choke the harp · <b>drive out the creatures here</b>`, act: false, locked: true };
    if (!(this.prog.items.aria > 0)) return { html: `The harp needs an <b>Aria Crystal</b>`, act: false, locked: true };
    return { html: `Set an <b>Aria Crystal</b> in the harp`, act: true };
  }
  // how a harp looks on the journal's map
  mapMark(id, healed, sealed) {
    const S = this.shrines[id];
    return { kind: healed ? 'harpOn' : 'harp', name: S.name,
      sub: healed ? 'Singing · click to travel here' : sealed ? 'Gloom crystals: drive the creatures away first' : 'Silent · set an Aria Crystal in it' };
  }
  rest(S) {
    const app = this.app, Pl = app.player, s = S.s, a = S.h.group.rotation.y;
    Pl.hp = Pl.maxHp; Pl.st = Pl.maxSt; Pl.cheerT = 1.2;
    this.prog.checkpoint = { era: 'sky', harp: 1, x: s.x + Math.sin(a) * 6.5, z: s.z + Math.cos(a) * 6.5, a, name: S.name };
    app.fx.burst('magic', Pl.pos.x, Pl.pos.y + 0.9, Pl.pos.z, 24, 2.2, { up: 1.2, col: [1.4, 2.8, 3.4] });
    app.bus.emit('rest'); app.hud.toast(`Sprig listens to the harp a while. <b>Health restored</b> · you'll wake up here`, '#9ff4ff');
    app.save();
  }
  // ---------- setting the crystal: a short scene ----------
  plant(S) {
    const app = this.app, P = this.prog, Pl = app.player, s = S.s, face = S.h.group.rotation.y;
    P.items.aria--; if (P.items.aria <= 0) delete P.items.aria;
    const fx = Math.sin(face), fz = Math.cos(face);
    this.cine = { S, t: 0, face, from: Pl.pos.clone(), to: new V3(s.x + fx * 2.1, s.gy + 0.9, s.z + fz * 2.1), yaw: face + Math.PI, camFrom: app.camera.position.clone(), lookFrom: app.camera.position.clone().add(app.camera.getWorldDirection(new V3()).multiplyScalar(6)), lit: 0, stage: 0 };
    const gem = new THREE.Group(); gem.add(new THREE.Mesh(this.geo.gem, this.mat.gem), new THREE.Mesh(this.geo.gem, this.mat.core)); gem.children[1].scale.setScalar(0.55);
    const halo = new THREE.Sprite(this.mat.halo); halo.scale.setScalar(1.8); gem.add(halo); gem.visible = false; this.era.scene.add(gem); this.cine.gem = gem;
    app.state = 'cine'; app.hud.prompt(null); app.hud.root.classList.add('talking'); document.getElementById('bars').classList.add('on');
    app.bus.emit('ariaStart', { id: S.id });
  }
  updateCine(dt) {
    const C = this.cine, app = this.app, Pl = app.player, S = C.S, s = S.s, cam = app.camera, E = this.era;
    C.t += dt; const t = C.t, fx = Math.sin(C.face), fz = Math.cos(C.face);
    const wk = clamp(t / 0.7, 0, 1);
    Pl.pos.lerpVectors(C.from, C.to, wk * wk * (3 - 2 * wk)); Pl.vel && Pl.vel.set(0, 0, 0); Pl.yaw = C.yaw;
    Pl.forceMode = t > 0.7 && t < 2.3 ? 'plant' : t >= 4.2 && t < 6.4 ? 'cheer' : null;
    Pl.pose = t > 0.7 && t < 1.6 ? { h0: new V3(-0.14, 1.15, 0.3), h1: new V3(0.14, 1.15, 0.3), lean: -0.15 } : null;
    // the crystal: held up high, then it floats into the socket
    const gem = C.gem, sock = new V3(s.x, s.gy + 2.1, s.z), hand = new V3(Pl.pos.x + Math.sin(C.yaw) * 0.4, Pl.pos.y + 1.35, Pl.pos.z + Math.cos(C.yaw) * 0.4);
    if (t > 0.75 && t < 2.5) {
      gem.visible = true; gem.rotation.y += dt * 3;
      const k = clamp((t - 1.35) / 0.95, 0, 1), e = k * k * (3 - 2 * k);
      gem.position.lerpVectors(hand, sock, e); gem.position.y += Math.sin(e * Math.PI) * 1.1; gem.scale.setScalar(0.85);
      if (Math.random() < dt * 40) app.fx.one('magic', gem.position.x, gem.position.y, gem.position.z, (Math.random() - 0.5) * 0.4, 0.3, (Math.random() - 0.5) * 0.4, { col: [1.4, 2.8, 3.4] });
    }
    if (t >= 2.3 && C.stage === 0) {
      C.stage = 1; gem.visible = false; S.h.set(true);
      app.fx.burst('magic', s.x, s.gy + 2.1, s.z, 36, 5, { up: 1, col: [1.4, 2.8, 3.4] }); app.fx.ring('star', s.x, s.gy + 1.3, s.z, 0.4, 20, 6, { vy: 0.2 });
      app.combat && (app.combat.hitstop = 0.06); app.bus.emit('ariaSet', { id: S.id });
    }
    // the strings light one after another, each with its own note
    if (C.stage >= 1) {
      const n = Math.min(7, Math.floor(clamp((t - 2.45) / 1.5, 0, 1) * 7.99));
      while (C.lit < n) { const i = C.lit++; S.strings[i].visible = true; app.bus.emit('harpNote', { i }); const a = S.h.group.rotation.y, u = (i - 3) / 3.6; app.fx.burst('magic', s.x + Math.cos(a) * u * 1.7, s.gy + 7, s.z - Math.sin(a) * u * 1.7, 8, 2, { up: 0.6, col: [1.4, 2.8, 3.4] }); }
      for (let i = 0; i < C.lit; i++) S.strings[i].scale.x = 1 + Math.sin(t * (30 + i * 3)) * 0.8;
    }
    // the harp sings: a wave of wind and light rolls out, the Gloom lets go, the bridge of wind grows
    if (t >= 4.1 && C.stage === 1) {
      C.stage = 2; this.prog.harps[S.id] = 1;
      for (const z of S.info.zones) E.heal(z, s.x, s.z);
      app.fx.ring('magic', s.x, s.gy + 1.5, s.z, 2, 60, 22, { vy: 0.4, col: [1.4, 2.8, 3.4] }); app.fx.ring('mist', s.x, s.gy + 1, s.z, 3, 30, 16, { vy: 0.5 });
      app.fx.burst('petal', s.x, s.gy + 4, s.z, 50, 7, { up: 1.2 });
      app.bus.emit('restore', { id: S.id, harp: true }); app.bus.emit('harpSing', { id: S.id }); C.shake = 0.5;
      S.bridge.want = 1;
      if (S.info.draft && E.setDraftGloom) E.setDraftGloom(S.info.draft, 0);
      this.applyStrength(); Pl.hp = Pl.maxHp;
      this.prog.checkpoint = { era: 'sky', harp: 1, x: s.x + fx * 6.5, z: s.z + fz * 6.5, a: C.face, name: S.name };
      if (this.count() >= HARP_IDS.length) { C.finale = true; E.heal('rookery', s.x, s.z); }
    }
    if (C.stage === 2 && Math.random() < dt * 25) { const a = Math.random() * TAU, r = 3 + Math.random() * 10; app.fx.one('petal', s.x + Math.cos(a) * r, s.gy + 2 + Math.random() * 3, s.z + Math.sin(a) * r, 0, 0.5, 0); }
    // the camera: in close at the side of the harp, round to watch the strings, then up and back to see the
    // bridge of wind reach across
    const side = new V3(Math.cos(C.face), 0, -Math.sin(C.face));
    const c1 = new V3(s.x + fx * 6.5 + side.x * 3.5, s.gy + 3.2, s.z + fz * 6.5 + side.z * 3.5);
    const orb = t - 1.2, oa = C.face + 0.45 - orb * 0.12, c2 = new V3(s.x + Math.sin(oa) * 9, s.gy + 4 + orb * 0.6, s.z + Math.cos(oa) * 9);
    const B = S.bridge, mid = new V3(...B.mid), away = new V3(s.x - mid.x, 0, s.z - mid.z).normalize();
    const c3 = new V3(s.x + away.x * 26 + side.x * 12, s.gy + 20, s.z + away.z * 26 + side.z * 12);
    const kA = smooth(0, 1.2, t), kB = smooth(1.2, 2.2, t), kC = smooth(4.2, 7.2, t);
    const p = new V3().lerpVectors(C.camFrom, c1, kA); p.lerp(c2, kB); p.lerp(c3, kC); cam.position.copy(p);
    const lookStr = new V3(s.x, s.gy + 5.5, s.z), lookBr = new V3().lerpVectors(new V3(s.x, s.gy + 4, s.z), mid, 0.55);
    const look = new V3().lerpVectors(C.lookFrom, new V3(s.x, s.gy + 2.2, s.z), smooth(0, 0.9, t)); look.lerp(lookStr, kB); look.lerp(lookBr, kC);
    if (C.shake > 0) { C.shake = Math.max(0, C.shake - dt * 0.7); const q = C.shake * C.shake * 0.7; cam.position.x += (Math.random() - 0.5) * q; cam.position.y += (Math.random() - 0.5) * q; cam.position.z += (Math.random() - 0.5) * q; }
    cam.lookAt(look);
    if (t >= 7.0 && C.stage === 2) {
      C.stage = 3; const n = this.count();
      app.hud.questBanner(`${S.name.toUpperCase()} SINGS AGAIN`, n >= HARP_IDS.length ? 'The Song of the Isles' : 'The wind remembers its song', `Windharps singing: ${n} of ${HARP_IDS.length}  ·  Max health +10`);
    }
    const skip = t > 2.6 && app.input.pressed('Escape');
    if (t >= 8.6 || skip) this.endCine();
  }
  endCine() {
    const C = this.cine, app = this.app, Pl = app.player;
    if (C.stage < 2) { C.t = 4.1; this.updateCine(0); }
    C.S.h.set(true); for (const m of C.S.strings) { m.visible = true; m.scale.x = 1; }
    C.gem.removeFromParent(); this.setBridge(C.S, Math.max(C.S.bridge.grow, C.stage >= 3 ? 1 : C.S.bridge.grow));
    Pl.forceMode = null; Pl.pose = null; this.cine = null;
    app.state = 'play'; app.hud.root.classList.remove('talking'); document.getElementById('bars').classList.remove('on');
    app.cam.snap(Pl.pos, Pl.yaw + Math.PI);
    if (C.finale) app.bus.emit('songOfIsles');
    app.save();
  }
}
