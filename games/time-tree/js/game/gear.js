// Gear: what Sprig wears, and what it does. Keeps the save's armour tidy, works out the totals whenever
// something is put on, taken off or fused (health, stamina, attack, speed, armour and the age's resistance,
// and the sets' bonuses), dresses the bean, and hands out armour: what defeated creatures leave behind (a
// beam of light where it fell, in the colour of its rarity), the bosses' own pieces, quest rewards and the
// hidden chests. The set bonuses that need the game itself live here too: healing out of a fight (Wanderer),
// thorns (Thornguard), healing blows (Glimmerhorn), the last stand (First Light) and the shield of hard light
// (Guardian).
import { THREE, glowMat, worldMat, TAU, clamp } from '../core/engine.js';
import * as A from './armor.js';
import { strengthOf } from './strength.js';
import { dressBean, pieceGeometry } from '../actors/armor_look.js';

const V = THREE.Vector3;
// the boss pieces: what each boss gives the first time it is freed
const BOSS_GIFT = { gloamhorn: { set: 'glimmer', slot: 'chest', rarity: 'epic' }, mournwing: { set: 'halcyon', slot: 'chest', rarity: 'epic' }, aegis: { set: 'guardian', slot: 'chest', rarity: 'epic' } };
// what jobs and quests pay in armour (on top of their Amber and things)
export const QUEST_ARMOR = {
  sprout: [{ set: 'wanderer', slot: 'legs', rarity: 'common' }],
  lure: [{ set: 'wanderer', slot: 'head', rarity: 'uncommon' }],
  lanterns: [{ set: 'wanderer', slot: 'feet', rarity: 'uncommon' }],
  hides: [{ set: 'thorn', slot: 'head', rarity: 'rare' }],
  kites: [{ set: 'windwalker', slot: 'head', rarity: 'rare' }],
  wool: [{ set: 'windwalker', slot: 'chest', rarity: 'rare' }],
  glass: [{ set: 'firstlight', slot: 'head', rarity: 'rare' }],
  eye: [{ set: 'storm', slot: 'chest', rarity: 'epic' }],
  parts: [{ set: 'runner', slot: 'feet', rarity: 'rare' }],
  zippy: [{ set: 'runner', slot: 'head', rarity: 'rare' }],
  fortune: [{ set: 'runner', slot: 'chest', rarity: 'rare' }],
  patrol: [{ set: 'runner', slot: 'legs', rarity: 'rare' }],
  beneath: [{ set: 'wanderer', slot: 'feet', rarity: 'epic' }],
  guests: [{ set: 'firstlight', slot: 'chest', rarity: 'legendary' }],
  glimmer: [{ set: 'wanderer', slot: 'chest', rarity: 'epic' }],
  chain: [{ set: 'glimmer', slot: 'head', rarity: 'epic' }]
};
// beating Vesper's time over the Sky Rings
const RINGS_GIFT = { set: 'runner', slot: 'head', rarity: 'epic' };

export class Gear {
  constructor(app) {
    this.app = app; this.t = 0; this.shieldT = 0; this.shieldUp = false; this.standUsed = false; this.calmT = 0;
    this.drops = []; this.cards = [];
    this.beamGeo = new THREE.CylinderGeometry(0.35, 0.35, 1, 12, 1, true); this.beamGeo.translate(0, 0.5, 0);
    this.ringGeo = new THREE.RingGeometry(0.55, 0.8, 32); this.ringGeo.rotateX(-Math.PI / 2);
    this.mats = {};
    const b = app.bus;
    b.on('kill', (e) => this.onKill(e));
    b.on('hit', (h) => this.onHit(h));
    b.on('era', () => { this.clearDrops(); this.apply(true); });
    b.on('bossFreed', ({ id }) => this.bossGift(id));
    b.on('ringsDone', (e) => { if (e && e.beat && !this.S.flags.gift_rings) { this.S.flags.gift_rings = 1; this.give(A.rollPiece(this.S, RINGS_GIFT), this.app.player.pos.clone()); } });
  }
  get S() { return this.app.prog; }
  get T() { return this.tot || (this.tot = A.totals(this.S)); }

  // ---------- after a load (or a new game) ----------
  load() {
    const S = this.S; A.fixSave(S);
    this.standUsed = false; this.shieldT = 0; this.shieldUp = false; this.showShield(false);
    this.catchUp();
    this.apply(true);
  }
  // a new game: what lies about is swept away (not given to the new save), and the bean undressed
  reset() {
    for (const D of this.drops) D.g.removeFromParent();
    this.drops = []; this.tot = null;
    const H = document.getElementById('hLoot'); if (H) H.innerHTML = '';
    this.load();
  }
  // rewards that were won before armour came to the game (bosses freed, jobs done): waiting in the Armor page
  catchUp() {
    const S = this.S, F = S.flags, got = [];
    for (const id in BOSS_GIFT) if (F[id] && !F['gift_' + id]) { F['gift_' + id] = 1; got.push(A.give(S, A.rollPiece(S, BOSS_GIFT[id]))); }
    for (const id in QUEST_ARMOR) {
      const q = S.quests && S.quests[id];
      if (q && q.done && !F['armorQ_' + id]) { F['armorQ_' + id] = 1; for (const o of QUEST_ARMOR[id]) got.push(A.give(S, A.rollPiece(S, o))); }
    }
    if (F.ringsVesper && !F.gift_rings) { F.gift_rings = 1; got.push(A.give(S, A.rollPiece(S, RINGS_GIFT))); }
    if (got.length) setTimeout(() => this.app.hud && this.app.hud.toast(`${got.length === 1 ? 'A piece of armour is' : got.length + ' pieces of armour are'} waiting for you: rewards you have already won. Press <b>G</b> to see them.`, '#ffd66b'), 2500);
    return got;
  }

  // a quest just done: its armour (once), for the banner ('Rare Thornguard Helm')
  questReward(id) {
    const S = this.S, F = S.flags, L = QUEST_ARMOR[id]; if (!L || F['armorQ_' + id]) return [];
    F['armorQ_' + id] = 1;
    return L.map(o => { const p = this.give(A.rollPiece(S, o)); return A.RARITY[p.rarity].name + ' ' + A.pieceName(p); });
  }
  // what a quest will pay in armour (for the quest log)
  questArmor(id) { return (QUEST_ARMOR[id] || []).map(o => ({ rarity: o.rarity, name: A.SETS[o.set].pieces[o.slot], color: A.RARITY[o.rarity].color })); }

  // ---------- wearing ----------
  equip(id) { if (!A.equip(this.S, id)) return false; this.app.bus.emit('armorOn', { id }); this.apply(); return true; }
  unequip(slot) { A.unequip(this.S, slot); this.app.bus.emit('armorOff', { slot }); this.apply(); }
  lock(id) { const p = A.find(this.S, id); if (p) { p.lock = !p.lock; this.app.bus.emit('armorLock', { lock: p.lock }); } return p && p.lock; }
  fuse(ids, seed) {
    const out = A.fuse(this.S, ids, seed); if (!out) return null;
    this.apply(); this.app.bus.emit('armorFused', { piece: out }); this.app.save && this.app.save();
    return out;
  }
  // everything worn, worked out again, and put on the bean
  apply(quiet = false) {
    const app = this.app, P = app.player, S = this.S; if (!P || !S) return;
    A.fixSave(S);
    const t = this.tot = A.totals(S), era = app.era ? app.era.id : 'forest', B = t.bonus;
    // health and stamina (the shrines' strength plus the armour's)
    const max = strengthOf(S) + t.hp, wasHp = P.maxHp; P.maxHp = max;
    if (max > wasHp && !quiet) P.hp += max - wasHp;
    P.hp = Math.min(P.hp, max);
    const maxSt = 100 + t.st; P.maxSt = maxSt; P.st = Math.min(P.st, maxSt);
    P.dmgK = 1 + t.atk / 100; P.spdK = 1 + t.spd / 100;
    P.armorK = A.damageK(t, era);
    // (Halcyon's Plume: half the stamina, sinking slower; her set of four: a wing beat in mid-glide)
    P.plume = !!S.flags.plume; P.wingBeat = !!B.beat;
    P.glideK = (B.glide ? 1 - Math.min(0.75, B.glide) : 1) * (P.plume ? 0.5 : 1);
    P.extraJumps = B.jumps || 0;
    P.spinK = B.spin || 0;
    P.rideK = B.ride ? 1 - Math.min(0.75, B.ride) : 1;
    this.shieldOn = !!B.shield; if (!this.shieldOn) { this.shieldUp = false; this.showShield(false); }
    this.dress();
    if (!quiet) app.bus.emit('gear', { t });
    return t;
  }
  dress() { const P = this.app.player; if (P && P.rig) dressBean(P.rig, A.worn(this.S)); }
  // the health armour adds (for the strength rules)
  hpBonus() { return this.T.hp || 0; }

  // ---------- in a fight ----------
  // before a blow lands: the shield takes it (returns 0), or it comes through
  beforeHurt(dmg) {
    if (this.shieldOn && this.shieldUp) {
      this.shieldUp = false; this.shieldT = 0; this.showShield(false);
      const P = this.app.player; this.app.fx.ring('magic', P.pos.x, P.pos.y + 0.8, P.pos.z, 0.6, 22, 5, { vy: 0 });
      this.app.bus.emit('gearShield'); return 0;
    }
    return dmg;
  }
  // after: thorns hit back at the creature that struck
  afterHurt(dmg, from) {
    const k = this.T.bonus.thorns; this.calmT = 0;
    if (!k || !from) return;
    const C = this.app.combat; if (!C) return;
    const e = C.enemies.find(e => e.pos === from || (e.alive !== false && e.pos && from.distanceTo && e.pos.distanceTo(from) < 0.01));
    if (e && e.hit && e.hp > 0) { const n = Math.max(1, Math.round(dmg * k)); const dir = new V(e.pos.x - this.app.player.pos.x, 0, e.pos.z - this.app.player.pos.z).normalize(); e.hit(n, dir, { knock: 2, stagger: 10 }); C.num && C.num(new V(e.pos.x, e.pos.y + 1.6, e.pos.z), String(n), 'thorn'); this.app.bus.emit('gearThorns'); }
  }
  // a blow that would knock Sprig out: once a fight, First Light keeps 1 health
  lastStand() {
    if (!this.T.bonus.lastStand || this.standUsed) return false;
    this.standUsed = true; const P = this.app.player;
    this.app.fx.burst('heal', P.pos.x, P.pos.y + 0.8, P.pos.z, 26, 3, { up: 2 }); this.app.bus.emit('gearStand');
    this.app.hud && this.app.hud.toast('<b>First Light</b> keeps you on your feet!', '#ffe9a0');
    return true;
  }
  onHit(h) { const L = this.T.bonus.leech; if (L) { const P = this.app.player; P.hp = Math.min(P.maxHp, P.hp + L); } }

  // ---------- every frame ----------
  update(dt) {
    const app = this.app, P = app.player; if (!P) return;
    this.t += dt;
    // (the last stand comes back once a fight is over)
    if (!P.inCombat) this.standUsed = false;
    // Wanderer: heal out of a fight
    const R = this.T.bonus.regen;
    if (R && !P.inCombat && P.mode !== 'ko' && P.hp < P.maxHp) { this.calmT += dt; if (this.calmT > 2) P.hp = Math.min(P.maxHp, P.hp + R * dt); }
    // Guardian: the shield of hard light comes back every 20 seconds
    if (this.shieldOn && !this.shieldUp) { this.shieldT += dt; if (this.shieldT >= this.T.bonus.shield) { this.shieldUp = true; this.showShield(true); app.bus.emit('gearShieldUp'); } }
    if (this.shieldMesh && this.shieldMesh.visible) {
      const m = this.shieldMesh; m.position.set(P.pos.x, P.pos.y + 0.62, P.pos.z); m.rotation.y += dt * 0.8;
      m.material.opacity = 0.16 + Math.sin(this.t * 3) * 0.05;
    }
    this.updateDrops(dt);
  }
  showShield(on) {
    const app = this.app;
    if (on && !this.shieldMesh) {
      const g = new THREE.IcosahedronGeometry(0.95, 1);
      this.shieldMesh = new THREE.Mesh(g, glowMat('#8ff0ff', { add: true, opacity: 0.18, double: true }));
      this.shieldMesh.material.wireframe = true; this.shieldMesh.renderOrder = 5;
    }
    if (this.shieldMesh) { if (on) app.scene.add(this.shieldMesh); this.shieldMesh.visible = on; }
  }

  // ---------- armour lying in the world ----------
  onKill(e) {
    const K = e.K || {}, tier = K.elite || K.hp >= 150 ? 2 : K.hp >= 65 ? 1 : 0, era = this.app.era.id === 'end' ? ['forest', 'sky', 'city'][Math.floor(Math.random() * 3)] : this.app.era.id;      // (at the end of time things from every age have washed up)
    const boss = tier >= 2 && Math.random() < 0.2 && this.bossSetFreed(era);
    const p = A.enemyDrop(this.S, era, tier, Math.random, boss ? this.bossSetFreed(era) : null);
    if (p) this.spawnDrop(p, e.pos.x, e.pos.z, e.pos.y);
  }
  // the boss set of an age, once its boss is free (big creatures there may then leave a piece of it)
  bossSetFreed(era) { for (const id in BOSS_GIFT) { const s = BOSS_GIFT[id].set; if (A.SETS[s].era === era && this.S.flags[id]) return s; } return null; }
  bossGift(id) {
    const o = BOSS_GIFT[id]; if (!o || this.S.flags['gift_' + id]) return;
    this.S.flags['gift_' + id] = 1;
    const p = A.rollPiece(this.S, o), B = this.app.combat && this.app.combat.boss, P = this.app.player;
    const at = B && B.pos ? B.pos : P.pos, a = Math.atan2(P.pos.x - at.x, P.pos.z - at.z);
    // (it falls a little way out from the boss, towards Sprig)
    setTimeout(() => this.spawnDrop(p, at.x + Math.sin(a) * 5, at.z + Math.cos(a) * 5, at.y + 3, true), 1500);
  }
  mat(r) {
    if (this.mats[r]) return this.mats[r];
    const c = A.RARITY[r].color;
    return (this.mats[r] = { beam: glowMat(c, { add: true, opacity: 0.32, double: true }), ring: glowMat(c, { add: true, opacity: 0.55, double: true }), body: worldMat({ vc: true, wrap: 0.5, rim: 1.6, double: true }), glow: glowMat('#ffffff', { vc: true, k: 1.8 }) });
  }
  spawnDrop(p, x, z, y0, big = false) {
    const app = this.app, E = app.era, r = p.rarity, M = this.mat(r), k = A.rarityIndex(r);
    const gy = (E.floorAt ? E.floorAt(x, z, (y0 ?? E.groundAt(x, z)) + 2) : E.groundAt(x, z));
    const g = new THREE.Group(); g.position.set(x, gy, z);
    const beam = new THREE.Mesh(this.beamGeo, M.beam); beam.scale.set(0.6 + k * 0.15, 3 + k * 1.8 + (big ? 4 : 0), 0.6 + k * 0.15); beam.renderOrder = 4; g.add(beam);
    const ring = new THREE.Mesh(this.ringGeo, M.ring); ring.position.y = 0.06; ring.renderOrder = 4; g.add(ring);
    // the piece itself, turning over the light (the feet show as one boot)
    const G = pieceGeometry(p), hold = new THREE.Group(); hold.position.y = 1.1; g.add(hold);
    const piece = new THREE.Group(); hold.add(piece);
    if (G.body) piece.add(new THREE.Mesh(G.body, M.body)); if (G.glow) piece.add(new THREE.Mesh(G.glow, M.glow));
    if (G.feet) piece.scale.set(1.9, 1.9 * 0.62, 1.9 * 1.38); else { piece.scale.setScalar(1.25); piece.position.y = { head: -1.0, chest: -0.33, legs: -0.16 }[p.slot] * 1.25; }
    app.scene.add(g);
    this.drops.push({ p, g, beam, ring, hold, t: 0, y: gy, big });
    app.fx.burst('magic', x, gy + 0.5, z, 10 + k * 6, 2 + k, { up: 2 });
    app.bus.emit('armorDrop', { rarity: r, at: g.position.clone(), big });
  }
  updateDrops(dt) {
    const P = this.app.player;
    for (const D of this.drops) {
      D.t += dt;
      D.hold.rotation.y += dt * 1.6; D.hold.position.y = 1.1 + Math.sin(D.t * 2.2) * 0.12;
      const k = clamp(D.t / 0.4, 0, 1); D.beam.scale.y = (3 + A.rarityIndex(D.p.rarity) * 1.8 + (D.big ? 4 : 0)) * k; D.ring.rotation.y += dt * 0.6; D.ring.scale.setScalar(1 + Math.sin(D.t * 3) * 0.06);
      // walk to it (or it comes to Sprig once it has settled and Sprig is close)
      const dx = P.pos.x - D.g.position.x, dz = P.pos.z - D.g.position.z, d = Math.hypot(dx, dz), dy = Math.abs(P.pos.y - D.y);
      if (D.t > 0.8 && d < 2.2 && dy < 3 && P.mode !== 'ko') this.pickUp(D);
      if (D.t > 240) { D.dead = true; D.g.removeFromParent(); }
    }
    if (this.drops.some(D => D.dead)) this.drops = this.drops.filter(D => !D.dead);
  }
  pickUp(D) {
    const app = this.app; D.dead = true; D.g.removeFromParent();
    this.give(D.p, D.g.position);
  }
  // a new piece for the bag (from anywhere): kept, shown, heard
  give(p, at) {
    const app = this.app; A.give(this.S, p);
    if (at) app.fx.burst('magic', at.x, at.y + 1, at.z, 18, 3, { up: 3 });
    app.bus.emit('armorGet', { piece: p, rarity: p.rarity, at: at ? at.clone() : app.player.pos.clone() });
    this.card(p);
    app.save && app.save();
    return p;
  }
  clearDrops() {
    // (pieces left lying when Sprig leaves an age are picked up all the same: nothing is lost)
    for (const D of this.drops) { D.g.removeFromParent(); if (!D.dead) { A.give(this.S, D.p); } }
    this.drops = [];
  }
  // the little card at the side of the screen
  card(p) {
    let H = document.getElementById('hLoot');
    if (!H) { const hud = this.app.hud; if (!hud || !hud.root) return; H = document.createElement('div'); H.id = 'hLoot'; H.className = 'lootStack'; hud.root.appendChild(H); }
    const R = A.RARITY[p.rarity], el = document.createElement('div');
    el.className = 'lootCard r-' + p.rarity; el.style.setProperty('--c', R.color);
    el.innerHTML = `<i class="lcPic">${slotGlyph(p.slot)}</i><div><small>${R.name} · ${A.SLOT_NAMES[p.slot]}</small><b>${A.pieceName(p)}</b><span>${A.SETS[p.set].name} set</span></div>`;
    H.prepend(el); requestAnimationFrame(() => el.classList.add('on'));
    while (H.children.length > 4) H.lastChild.remove();
    setTimeout(() => { el.classList.remove('on'); el.classList.add('off'); setTimeout(() => el.remove(), 600); }, 4200);
  }
  // for the map: armour lying about
  mapMarks() { return this.drops.map(D => ({ kind: 'armor', x: D.g.position.x, z: D.g.position.z, r: 9, color: A.RARITY[D.p.rarity].color, name: A.RARITY[D.p.rarity].name + ' ' + A.pieceName(D.p), sub: 'Armour on the ground: walk over it to pick it up' })); }
}

// a small drawing of each slot (for cards and lists; the Armor page draws the real pieces)
export function slotGlyph(slot, c = 'currentColor') {
  const P = {
    head: '<path d="M6 21 C 6 11 10 5 16 5 C 22 5 26 11 26 21 Z" fill="' + c + '" fill-opacity=".9"/><rect x="4" y="19.5" width="24" height="5" rx="2.5" fill="' + c + '"/><path d="M10 15 L 22 15" stroke="#10131c" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>',
    chest: '<path d="M8 6 L 13 7.5 C 14 10 18 10 19 7.5 L 24 6 L 28.5 12 L 24.5 15 L 24 27 L 8 27 L 7.5 15 L 3.5 12 Z" fill="' + c + '" fill-opacity=".9"/><path d="M16 11 L 16 26" stroke="#10131c" stroke-width="1.6" opacity=".45"/>',
    legs: '<rect x="5.5" y="6" width="21" height="5.5" rx="2.4" fill="' + c + '"/><path d="M7 12.5 L 15 12.5 L 14 26 L 8 26 Z M17 12.5 L 25 12.5 L 24 26 L 18 26 Z" fill="' + c + '" fill-opacity=".82"/><rect x="14" y="7" width="4" height="3.5" rx="1" fill="#10131c" opacity=".45"/>',
    feet: '<path d="M10 4 L 19 4 L 19 17 C 24 17 28.5 20 28.5 24.5 L 28.5 27 L 7.5 27 L 7.5 21.5 L 10 17 Z" fill="' + c + '" fill-opacity=".9"/><path d="M7.5 24 L 28.5 24" stroke="#10131c" stroke-width="1.6" opacity=".45"/>'
  };
  return '<svg viewBox="0 0 32 32">' + (P[slot] || '') + '</svg>';
}
