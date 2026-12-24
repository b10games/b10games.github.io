// Hidden chests: old chests tucked away in all three ages, each with a piece of armour inside. Fifteen in the
// Magic Forest, ten in the Sky Isles and ten in Neon City, in the places worth going out of the way for (the
// foot of Silverfall, the spring high in the peaks, the Highest Roost, the end of Arcade Pier, roofs the
// grav-lifts reach). Each age builds its chests in its own style: roots and brass in the forest, white stone
// and gold in Year 0, alloy and neon in Year 12,000. A chest glints now and then so a sharp eye can spot it;
// E opens it: the lid swings up, light pours out and the piece rises, turns and flies to Sprig.
// The Armor page keeps a riddle for each chest not yet found.
import { THREE, worldMat, glowMat, tint, merge, place, TAU, clamp } from '../core/engine.js';
import * as A from './armor.js';
import { pieceGeometry } from '../actors/armor_look.js';

const V = THREE.Vector3;
// [id, hint (for the Armor page), x, z, rarity] (or, in the sky, an island and where on it; in the city, a lift's roof)
export const CHESTS = {
  forest: [
    { id: 'f-silverfall', hint: 'where Silverfall drops into Lake Glimmer', x: 1205, z: 618, rarity: 'rare' },
    { id: 'f-mesa', hint: 'on Silverfall Heights, where the stream begins', x: 1480, z: 470, rarity: 'epic' },
    { id: 'f-isle', hint: 'on the little island in Lake Glimmer', x: 952, z: 600, rarity: 'rare' },
    { id: 'f-ruins', hint: 'in the shadow of Aldermoor\'s fallen tower', x: 815, z: -690, rarity: 'rare' },
    { id: 'f-caves', hint: 'at the mouth of the Echo Caverns', x: 240, z: -1072, rarity: 'rare' },
    { id: 'f-spring', hint: 'at the Silverthread\'s spring, high in the peaks', x: 128, z: -1312, rarity: 'epic' },
    { id: 'f-stump', hint: 'behind the Hollow Stump', x: -492, z: 954, rarity: 'uncommon' },
    { id: 'f-fen', hint: 'on a dry knoll deep in Gloomfen', x: -1240, z: 120, rarity: 'rare' },
    { id: 'f-whisper', hint: 'among the oldest trees of Whisperwood', x: -820, z: 690, rarity: 'rare' },
    { id: 'f-amber', hint: 'where the Amber Fields meet the mountains', x: -1020, z: -1060, rarity: 'rare' },
    { id: 'f-ring', hint: 'behind the standing stones of the Antler Ring', x: -962, z: 312, rarity: 'uncommon' },
    { id: 'f-farm', hint: 'in Thistledown\'s old orchard', x: -560, z: -700, rarity: 'uncommon' },
    // up in the Firstday Oak (only there once Orin's acorn has been planted in Year 0: game/threads.js)
    { id: 'f-oak', hint: 'in the Acorn Loft, high in the oldest oak of Whisperwood', oak: true, rarity: 'epic' },
    // on the step in the Keepers' hall (only there once the thirteen gems have opened its door: game/vault.js)
    { id: 'f-vault', hint: 'behind a door with thirteen gems, that opens for two other ages', keep: true, rarity: 'legendary' },
    // under the water of Lake Glimmer, in a house that a hill does not fit into (world/glimmer_things.js)
    { id: 'f-dryboot', hint: 'behind the bar of The Dry Boot, where nobody has been dry since the Year 640', sunk: 'inn', rarity: 'epic' }
  ],
  sky: [
    { id: 's-roost', hint: 'on the Highest Roost, nearest the stars', isle: 'roost', a: 2.2, f: 0.55, rarity: 'epic' },
    { id: 's-temple', hint: 'behind the Temple of First Light', isle: 'temple', a: -1.57, f: 0.6, rarity: 'rare' },
    { id: 's-storm', hint: 'on Stormcrown, once the storm is calm', isle: 'storm', a: 0.6, f: 0.5, rarity: 'epic' },
    { id: 's-orchard', hint: 'under the oldest tree in the Orchard', isle: 'orchard', a: 2.6, f: 0.45, rarity: 'rare' },
    { id: 's-hollows', hint: 'deep in the Crystal Hollows', isle: 'hollows', a: -2.4, f: 0.5, rarity: 'rare' },
    { id: 's-rookery', hint: 'in the broken walls of the Old Rookery', isle: 'rookery', a: 3.4, f: 0.45, rarity: 'rare' },
    { id: 's-cascade', hint: 'on the high cascade', isle: 'cascade3', a: 1.2, f: 0.4, rarity: 'rare' },
    { id: 's-pearl', hint: 'on the pearl-white islet by the Orchard', isle: 'pearl', a: 0.5, f: 0.35, rarity: 'uncommon' },
    { id: 's-glim', hint: 'on Glimstone, the islet of glass', isle: 'glimstone', a: 4.0, f: 0.35, rarity: 'uncommon' },
    { id: 's-windstep', hint: 'on Windstep, on the way up to the Temple', isle: 'windstep', a: 2.8, f: 0.4, rarity: 'uncommon' }
  ],
  city: [
    { id: 'c-pier', hint: 'at the far end of Arcade Pier', x: 958, z: 560, rarity: 'rare' },
    { id: 'c-park', hint: 'by Whisper Pond in Rootwood Park', x: -592, z: 440, rarity: 'rare' },
    { id: 'c-low', hint: 'down in the Lowlines, under the streets', x: -1185, z: -40, rarity: 'rare' },
    { id: 'c-yards', hint: 'among the stacks of Amber Yards', x: -820, z: -860, rarity: 'uncommon' },
    { id: 'c-station', hint: 'at Silverfall Station, over the bay', x: 1440, z: 560, rarity: 'rare' },
    { id: 'c-spring', hint: 'at the canal\'s spring in Skyline Heights', x: 136, z: -1312, rarity: 'epic' },
    { id: 'c-subway', hint: 'by the old way down to the undercity', x: 252, z: -1074, rarity: 'uncommon' },
    { id: 'c-roof1', hint: 'on a rooftop over Heartline Plaza (a grav-lift goes up)', lift: 0, rarity: 'epic' },
    { id: 'c-roof2', hint: 'on a tower roof in the north of the city', lift: 3, rarity: 'rare' },
    { id: 'c-roof3', hint: 'on a roof above Lumen Row', lift: 8, rarity: 'rare' }
  ]
};
export const chestTotal = (era) => (CHESTS[era] || []).length;
export const chestsFound = (S, era) => (CHESTS[era] || []).filter(c => S.opened && S.opened['chest-' + c.id]).length;

// ---------- the chests' looks ----------
const STYLE = {
  forest: { wood: '#8a5732', dark: '#5a3620', band: '#d6a542', gem: '#9dff7a', moss: '#6fae46', inner: '#ffd98a' },
  sky: { wood: '#f3ecdc', dark: '#c9bda4', band: '#ffd66b', gem: '#8fd8ff', moss: '#ffffff', inner: '#fff4c8' },
  city: { wood: '#2b2d3c', dark: '#1a1b26', band: '#9aa4bc', gem: '#ff6ad8', moss: '#7ff4ff', inner: '#bff8ff' }
};
const W = 1.1, D = 0.66, H = 0.52, LR = D / 2;   // the box, and the lid's curve
function chestGeo(era) {
  const S = STYLE[era], body = [], glow = [], lid = [], lidGlow = [];
  const box = (w, h, d, x, y, z, c, list = body) => list.push(tint(place(new THREE.BoxGeometry(w, h, d), x, y, z), c));
  // the box: planks (forest), stone blocks (sky) or panels (city), and the bands round it
  box(W, H, D, 0, H / 2, 0, S.wood);
  for (const s of [-1, 1]) box(0.09, H + 0.02, D + 0.04, s * (W / 2 - 0.08), H / 2, 0, S.band);
  box(W + 0.04, 0.07, D + 0.04, 0, 0.04, 0, S.dark);
  if (era === 'forest') { for (let i = 1; i < 4; i++) box(W + 0.005, 0.012, D + 0.005, 0, i * H / 4, 0, S.dark); }
  if (era === 'sky') { box(W + 0.03, 0.06, D + 0.03, 0, H - 0.03, 0, S.band); }
  if (era === 'city') { for (const s of [-1, 1]) box(W - 0.3, 0.025, 0.01, 0, H * 0.5 + s * 0.12, D / 2 + 0.006, S.moss, glow); }
  // the lock on the front
  box(0.16, 0.2, 0.06, 0, H - 0.06, D / 2 + 0.03, S.band);
  glow.push(tint(place(new THREE.OctahedronGeometry(0.045, 0), 0, H - 0.06, D / 2 + 0.07, 0, 0, 0, 1, 1.3, 0.6), S.gem));
  // the lid: half a cylinder along x, built round its hinge at the back top edge (so it swings open)
  // (a half cylinder round its y axis is the x >= 0 half; turned a quarter round z, its axis runs along x and
  //  its round side is up, its flat side at y = 0 from z = -LR to LR: moved back by LR it starts at the hinge)
  const lg = new THREE.CylinderGeometry(LR, LR, W, 18, 1, false, 0, Math.PI); lg.rotateZ(Math.PI / 2); lg.translate(0, 0, LR); lid.push(tint(lg, S.wood));
  for (const s of [-1, 1]) { const b = new THREE.CylinderGeometry(LR + 0.025, LR + 0.025, 0.09, 18, 1, false, 0, Math.PI); b.rotateZ(Math.PI / 2); b.translate(s * (W / 2 - 0.08), 0, LR); lid.push(tint(b, S.band)); }
  if (era === 'forest') for (let i = 0; i < 5; i++) { const m = new THREE.IcosahedronGeometry(0.07 + (i % 3) * 0.025, 0); m.scale(1.4, 0.5, 1.2); m.translate(-0.35 + i * 0.17, LR * 0.98, LR + (i % 2 ? 0.08 : -0.06)); lid.push(tint(m, S.moss)); }
  if (era === 'sky') { const sun = new THREE.CircleGeometry(0.09, 16); sun.rotateX(-0.5); sun.translate(0, LR * 0.92, LR * 1.55); lidGlow.push(tint(sun, S.band)); }
  if (era === 'city') { const hx = new THREE.RingGeometry(0.06, 0.09, 6); hx.rotateX(-Math.PI / 2); hx.translate(0, LR + 0.005, LR); lidGlow.push(tint(hx, S.moss)); }
  const fix = (l) => l.map(g => { if (g.index) g = g.toNonIndexed(); if (g.attributes.uv) g.deleteAttribute('uv'); return g; });
  return { body: merge(fix(body)), glow: merge(fix(glow)), lid: merge(fix(lid)), lidGlow: lidGlow.length ? merge(fix(lidGlow)) : null };
}

export class Chests {
  constructor(app) {
    this.app = app; this.byEra = {}; this.t = 0; this.opening = null;
    this.mat = { body: worldMat({ vc: true, wrap: 0.5, rim: 0.9 }), glow: glowMat('#ffffff', { vc: true, k: 1.6 }), beam: null };
    this.beamGeo = new THREE.CylinderGeometry(0.42, 0.6, 1, 14, 1, true); this.beamGeo.translate(0, 0.5, 0);
    this.geo = {};
    app.bus.on('era', ({ id }) => this.build(id));
  }
  get S() { return this.app.prog; }
  // build an age's chests the first time it is played (its world is ready by then)
  build(id) {
    if (this.byEra[id]) { this.sync(id); return; }
    const E = this.app.eras[id]; if (!E || !CHESTS[id]) return;
    const G = this.geo[id] || (this.geo[id] = chestGeo(id)), list = [];
    for (const c of CHESTS[id]) {
      const s = this.spot(E, c); if (!s) continue;
      const g = new THREE.Group(); g.position.set(s.x, s.y, s.z); g.rotation.y = s.face;
      const body = new THREE.Mesh(G.body, this.mat.body); body.castShadow = true; body.receiveShadow = true; g.add(body);
      const gl = new THREE.Mesh(G.glow, this.mat.glow); g.add(gl);
      const hinge = new THREE.Group(); hinge.position.set(0, H, -D / 2); g.add(hinge);
      const lid = new THREE.Mesh(G.lid, this.mat.body); lid.castShadow = true; hinge.add(lid);
      if (G.lidGlow) hinge.add(new THREE.Mesh(G.lidGlow, this.mat.glow));
      // the light inside (seen when it is open)
      const inner = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.12, D - 0.1), glowMat(STYLE[id].inner, { k: 1.4 })); inner.rotation.x = -Math.PI / 2; inner.position.y = H - 0.02; g.add(inner);
      E.scene.add(g);
      const col = E.cols.box(s.x, s.z, W / 2 + 0.05, D / 2 + 0.05, -s.face, s.y - 0.2, s.y + H + LR * 0.9, { chest: c.id });
      list.push({ c, s, g, hinge, inner, gl, col, open: 0, glintT: Math.random() * 6 });
    }
    this.byEra[id] = list;
    this.sync(id);
  }
  sync(id) {
    for (const K of this.byEra[id] || []) {
      // the oak's chest is only there once the oak has grown
      // (and the Keepers' once their door is open)
      if (K.c.oak || K.c.keep) { const on = !!this.app.prog.flags[K.c.oak ? 'oakPlanted' : 'vaultOpen']; K.hidden = !on; K.g.visible = on; if (K.col) K.col.off = !on; }
      const o = !!(this.S.opened && this.S.opened['chest-' + K.c.id]); K.open = o ? 1 : 0; K.hinge.rotation.x = o ? -1.95 : 0; K.inner.visible = o; K.gl.visible = !o; }
  }
  // where a chest stands: a flat, dry spot near the one asked for, clear of walls, trees and rocks
  spot(E, c) {
    // the Acorn Loft: on the platform, against the trunk, facing out
    if (c.oak) { const L = E.oak && E.oak.loft; if (!L) return null; const ox = Math.cos(L.a), oz = Math.sin(L.a); return { x: L.x - ox * 2.2, y: L.y, z: L.z - oz * 2.2, face: Math.atan2(ox, oz) }; }
    if (c.keep) return E.keep ? Object.assign({}, E.keep.chestAt) : null;
    if (c.sunk) return E.glimmer ? Object.assign({}, E.glimmer.chests[c.sunk]) : null;
    let x0 = c.x, z0 = c.z, top = c.top ?? 9999, want = null;
    if (c.isle) { const I = E.T.ISLANDS.find(I => I.id === c.isle); if (!I) return null; x0 = I.x + Math.cos(c.a) * I.r * c.f; z0 = I.z + Math.sin(c.a) * I.r * c.f; }
    if (c.lift !== undefined) {
      const L = E.lifts && E.lifts.lifts ? E.lifts.lifts.filter(L => !E.station || L !== E.station.lift)[c.lift] : null; if (!L) return null;
      x0 = L.x + L.push[0] * (L.r + 7); z0 = L.z + L.push[1] * (L.r + 7); top = L.roof + 0.5; want = L.roof;
    }
    const near = [], F = [];
    for (let ring = 0; ring < 22; ring++) for (let k = 0, n = Math.max(1, ring * 7); k < n; k++) {
      const a = k / n * TAU + ring * 0.37, x = x0 + Math.cos(a) * ring * 1.6, z = z0 + Math.sin(a) * ring * 1.6;
      const y = floorAt(E, x, z, top, near, F); if (y < -200) continue;
      if (want !== null && Math.abs(y - want) > 0.3) continue;
      if (E.waterAt(x, z) > y - 0.35) continue;
      // flat enough, and nothing in the way
      let ok = true;
      for (const [dx, dz] of [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9], [0.7, 0.7], [-0.7, -0.7]]) { const y2 = floorAt(E, x + dx, z + dz, top, near, F); if (Math.abs(y2 - y) > 0.35) { ok = false; break; } }
      if (!ok) continue;
      for (const C of E.cols.near(x, z, near)) if (C.y1 > y + 0.25 && C.y0 < y + 1.6 && E.cols.push(C, x, z, 1.0, y + 0.1, y + 1.5)) { ok = false; break; }
      if (!ok) continue;
      const Fl = E.flora && E.flora.collidersNear ? E.flora.collidersNear(x, z, F) : [];
      for (let q = 0; q < Fl.length; q += 5) if (Fl[q + 3] > y + 0.3 && Math.hypot(x - Fl[q], z - Fl[q + 1]) < Fl[q + 2] + 1.1) { ok = false; break; }
      if (!ok) continue;
      // it faces away from the place it was asked for (so its front looks out at whoever comes)
      const face = ring ? Math.atan2(x - x0, z - z0) : (c.face ?? 0);
      return { x, y, z, face };
    }
    return null;
  }
  list() { return this.byEra[this.app.era.id] || []; }
  // the chest Sprig can open (close, in front, not open yet)
  near(P) {
    if (this.opening) return null;
    let best = null, bd = 2.4;
    for (const K of this.list()) {
      if (K.open || K.hidden) continue;
      const d = Math.hypot(P.pos.x - K.s.x, P.pos.z - K.s.z); if (d < bd && Math.abs(P.pos.y - K.s.y) < 1.6) { bd = d; best = K; }
    }
    return best;
  }
  promptFor(K) { return 'Open the <b>' + (this.app.era.id === 'city' ? 'Old Case' : 'Old Chest') + '</b>'; }
  open(K) {
    const app = this.app, S = this.S, era = app.era.id;
    S.opened = S.opened || {}; if (S.opened['chest-' + K.c.id]) return;
    S.opened['chest-' + K.c.id] = 1;
    const p = A.chestPiece(S, era, { rarity: K.c.rarity });
    this.opening = { K, p, t: 0, piece: null, gave: false };
    app.bus.emit('chestOpen', { era, rarity: p.rarity, at: K.g.position.clone() });
    // Sprig turns to it
    const P = app.player; P.yaw = Math.atan2(K.s.x - P.pos.x, K.s.z - P.pos.z);
  }
  update(dt) {
    this.t += dt;
    const app = this.app, P = app.player;
    // the chests not yet found glint now and then (more often up close)
    for (const K of this.list()) {
      if (K.open || K.hidden) continue;
      const d = Math.hypot(P.pos.x - K.s.x, P.pos.z - K.s.z); if (d > 90) continue;
      K.glintT -= dt * (d < 25 ? 2 : 1);
      if (K.glintT <= 0) { K.glintT = 2.5 + Math.random() * 3; const f = new V(Math.sin(K.s.face), 0, Math.cos(K.s.face)); app.fx.burst('magic', K.s.x + f.x * 0.4, K.s.y + H + 0.1, K.s.z + f.z * 0.4, 3, 0.6, { up: 0.6 }); }
    }
    // a chest being opened
    const O = this.opening; if (!O) return;
    O.t += dt; const K = O.K, t = O.t, R = A.RARITY[O.p.rarity];
    // a little shake, the lid flies up, light pours out, the piece rises and turns, then flies to Sprig
    K.g.position.x = K.s.x + (t < 0.3 ? Math.sin(t * 70) * 0.025 * (1 - t / 0.3) : 0);
    const u = clamp((t - 0.3) / 0.45, 0, 1), back = 1 + 2.4 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2);   // (overshoots a little)
    K.hinge.rotation.x = -1.95 * (u > 0 ? back : 0); K.inner.visible = u > 0;
    if (t > 0.3 && !O.burst) { O.burst = true; K.gl.visible = false; app.fx.burst('magic', K.s.x, K.s.y + H + 0.2, K.s.z, 30, 4, { up: 4 }); app.fx.burst('ember', K.s.x, K.s.y + H, K.s.z, 16, 3, { up: 3 });
      const b = new THREE.Mesh(this.beamGeo, glowMat(R.color, { add: true, opacity: 0.3, double: true })); b.position.set(K.s.x, K.s.y + H * 0.6, K.s.z); b.renderOrder = 4; app.scene.add(b); O.beam = b;
      const G = pieceGeometry(O.p), hold = new THREE.Group(), pc = new THREE.Group(); hold.add(pc);
      if (G.body) pc.add(new THREE.Mesh(G.body, this.mat.body)); if (G.glow) pc.add(new THREE.Mesh(G.glow, this.mat.glow));
      if (G.feet) pc.scale.set(1.9, 1.9 * 0.62, 1.9 * 1.38); else { pc.scale.setScalar(1.2); pc.position.y = { head: -1.0, chest: -0.33, legs: -0.16 }[O.p.slot] * 1.2; }
      hold.position.set(K.s.x, K.s.y + H, K.s.z); hold.scale.setScalar(0.01); app.scene.add(hold); O.piece = hold;
    }
    if (O.beam) { const k = clamp((t - 0.3) / 0.3, 0, 1) * (1 - clamp((t - 2.2) / 0.5, 0, 1)); O.beam.scale.set(1, 0.1 + k * (6 + A.rarityIndex(O.p.rarity) * 2), 1); O.beam.material.opacity = 0.3 * k; }
    if (O.piece) {
      const h = O.piece, r = clamp((t - 0.45) / 0.9, 0, 1), e = 1 - Math.pow(1 - r, 3);
      h.rotation.y += dt * (2 + (1 - r) * 6);
      if (t < 1.75) { h.position.set(K.s.x, K.s.y + H + e * 1.35, K.s.z); h.scale.setScalar(0.01 + e); }
      else {
        const f = clamp((t - 1.75) / 0.4, 0, 1), to = new V(P.pos.x, P.pos.y + 0.9, P.pos.z), from = new V(K.s.x, K.s.y + H + 1.35, K.s.z);
        h.position.lerpVectors(from, to, f * f); h.position.y += Math.sin(f * Math.PI) * 0.8; h.scale.setScalar(1 - f * 0.85);
        if (f >= 1 && !O.gave) { O.gave = true; h.removeFromParent(); app.gear.give(O.p, to); }
      }
    }
    if (t > 2.8) { if (O.beam) O.beam.removeFromParent(); if (O.piece) O.piece.removeFromParent(); if (!O.gave) app.gear.give(O.p); K.open = 1; K.g.position.x = K.s.x; this.opening = null; }
  }
  // for the map: chests already opened (the others stay hidden)
  mapMarks() { return this.list().filter(K => K.open).map(K => ({ kind: 'chest', x: K.s.x, z: K.s.z, r: 8, name: 'Opened chest', sub: 'Found and opened' })); }
  // for the Armor page: the riddles
  hints(era) { return (CHESTS[era] || []).map(c => ({ id: c.id, hint: c.hint, found: !!(this.S.opened && this.S.opened['chest-' + c.id]), rarity: c.rarity })); }
}
// the ground (or roof, or ledge) under a point, no higher than `top`
function floorAt(E, x, z, top, near, F) {
  let h = E.floorAt ? E.floorAt(x, z, top) : E.groundAt(x, z);
  for (const c of E.cols.near(x, z, near)) if (c.y1 > h && c.y1 <= top && !c.noStand && !c.chest && E.cols.over(c, x, z, 0.3)) h = c.y1;
  return h;
}
