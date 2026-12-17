// The weapon shop: every weapon in 3D in your bean's hands, its stats, price, Buy and Equip, and its four
// abilities. Click an ability for its info and a live preview: five zombie peas stand in front of your bean,
// the bean uses the ability for real (the same code as in the dungeon), the peas get hit, numbers fly and
// some of them die. The ultimate plays its full cinematic.
import { THREE, clamp, lerp, damp, rand, TAU, T, G, fxLayer } from './engine.js';
import { Bean } from './bean.js';
import { WEAPONS, WEAPON_ORDER, wDmgK, applyWeaponLvl, EVO_AT, evoAt, evoCount, topEvo } from './weapons.js';
import { AbilitySystem, ABIL, ULTS, ELEM_NAME, EVOLVE, TIERS, tierPerks, evoDef } from './abilities.js';
import { Cinematics } from './cinematic.js';
import { newMods } from './player.js';
import { icon } from './icons.js';
import { $, esc, menuView } from './ui.js';

const OX = 70, OZ = 0;                   // the shop arena sits away from the lobby platform
const BX = OX - 3.2, BZ = OZ + 0.6;      // where the bean stands in previews
// where the five peas stand for each ability (metres in front of / beside the bean, which faces +x), worked out
// by casting every ability at a grid of peas and spreading five spots over the area it really hits
export const PV = {
  dash_slash: [[1.6, -0.4], [2.9, 0.4], [4.2, -0.4], [5.5, 0.4], [6.6, -0.3]],
  whirlwind: [[3.0, 0.0], [1.0, 3.0], [1.0, -3.0], [2.5, -2.0], [2.5, 2.0]],
  blade_wave: [[3.5, 0.0], [6.5, 1.5], [6.5, -1.5], [1.0, -1.5], [1.0, 1.5]],
  quickdraw: [[1.6, -0.4], [2.9, 0.4], [4.2, -0.4], [5.5, 0.4], [6.6, -0.3]],
  thousand_cuts: [[3.5, 0.0], [2.5, 3.5], [2.5, -3.5], [1.0, -1.5], [1.0, 1.5]],
  shadow_step: [[2.6, -2.2], [4.2, 0.3], [2.8, 2.4], [5.8, -1.6], [5.6, 2.0]],
  venom_flurry: [[2.5, 0.0], [1.5, 2.0], [1.5, -2.0], [1.5, -0.5], [2.0, 1.0]],
  fan_of_knives: [[1.5, -3.71], [3.32, -2.24], [4.0, 0.0], [3.32, 2.24], [1.5, 3.71]],
  toxic_vanish: [[3.5, 0.0], [1.0, -3.5], [1.0, 3.5], [3.0, -2.5], [1.5, 1.0]],
  ground_splitter: [[3.5, 0.0], [6.5, -1.0], [5.5, 1.0], [1.5, -1.0], [1.5, 1.0]],
  titan_sweep: [[3.5, 0.0], [1.0, -3.5], [1.0, 3.5], [3.5, 2.5], [3.5, -2.5]],
  inferno_cleave: [[3.5, 0.0], [1.0, -3.5], [1.0, 3.5], [4.5, -3.0], [4.5, 3.0]],
  piercing_thrust: [[1.6, -0.4], [2.9, 0.4], [4.2, -0.4], [5.5, 0.4], [6.6, -0.3]],
  lightning_javelin: [[3.6, 0.0], [5.2, -1.9], [5.4, 1.8], [6.6, 0.1], [3.2, 2.6]],
  storm_vault: [[3.5, 0.0], [6.5, 3.5], [2.0, 3.5], [1.0, -2.5], [6.5, -1.5]],
  hatchet_throw: [[3.5, 0.0], [6.5, -1.0], [5.5, 1.0], [1.5, -1.0], [1.5, 1.0]],
  berserker_spin: [[3.0, 0.0], [1.0, -2.5], [1.0, 2.5], [2.5, 1.5], [1.5, -1.0]],
  earthshatter_leap: [[3.5, 0.0], [6.5, 3.5], [6.5, -3.5], [2.0, -3.5], [2.0, 3.5]],
  stomp_shock: [[3.5, 0.0], [1.0, -3.5], [1.0, 3.5], [3.5, -3.0], [4.0, 2.5]],
  seismic_line: [[3.5, 0.0], [6.5, 1.5], [6.5, -1.5], [1.0, -1.5], [1.0, 1.5]],
  gravity_well: [[3.5, 0.0], [6.5, 3.5], [6.5, -3.5], [1.0, 3.5], [1.0, -3.5]],
  reap: [[3.5, 0.0], [1.0, -3.5], [1.0, 3.5], [1.5, -1.0], [2.5, 2.0]],
  soul_harvest: [[2.6, -2.4], [3.8, 0.2], [2.6, 2.5], [5.4, -1.4], [5.3, 1.8]],
  death_spiral: [[3.5, 0.0], [1.0, 3.5], [1.0, -3.5], [5.5, -3.5], [5.0, 3.5]],
  frost_slash: [[3.5, 0.0], [3.5, -3.0], [3.5, 3.0], [1.5, -1.0], [2.0, 1.5]],
  crystal_spikes: [[3.5, 0.0], [1.0, -3.5], [1.0, 3.5], [3.5, 2.5], [3.5, -2.5]],
  shatter_prison: [[3.5, 0.0], [6.0, 3.5], [6.0, -3.5], [2.0, 3.0], [2.0, -3.0]],
  plasma_slash: [[3.5, 0.0], [1.0, -3.5], [1.0, 3.5], [3.5, 2.5], [3.5, -2.5]],
  photon_dash: [[3.0, 1.0], [6.5, -0.5], [5.5, 2.5], [1.0, 1.5], [3.5, 3.0]],
  nova_burst: [[3.5, 0.0], [1.0, 3.5], [1.0, -3.5], [6.0, 3.5], [6.0, -3.5]],
  venom_lash: [[1.8, -0.3], [3.3, 0.3], [4.8, -0.3], [6.2, 0.3], [7.4, -0.2]],
  serpent_coil: [[3.0, 0.0], [1.0, 3.5], [1.0, -3.5], [3.5, 2.5], [3.5, -2.5]],
  viper_strike: [[2.5, 0.4], [4.0, -0.4], [5.5, 0.4], [7.0, -0.4], [8.2, 0.3]],
  rending_dash: [[1.8, 0.85], [3.2, 1.5], [4.8, 1.3], [6.2, 0.6], [7.2, 0.1]],
  claw_frenzy: [[2.5, 0.0], [1.5, 2.0], [1.5, -2.0], [3.0, 1.2], [3.0, -1.2]],
  dragon_pounce: [[4.5, 0.0], [6.5, 2.0], [6.5, -2.0], [3.0, 2.2], [3.0, -2.2]],
  glacial_lunge: [[1.6, -0.4], [2.9, 0.4], [4.2, -0.4], [5.5, 0.4], [6.6, -0.3]],
  frost_nova: [[3.0, 0.0], [1.0, 3.5], [1.0, -3.5], [3.5, 2.5], [3.5, -2.5]],
  avalanche: [[3.2, 0.0], [4.8, 1.4], [4.8, -1.4], [7.2, 1.6], [7.2, -1.6]],
  thunderclap: [[3.0, 0.0], [1.5, 2.8], [1.5, -2.8], [4.0, 1.8], [4.0, -1.8]],
  chain_lightning: [[2.8, 0.0], [4.6, 2.2], [5.0, -2.2], [6.8, 0.4], [2.6, 3.8]],
  storm_hammer: [[4.5, 0.0], [6.5, 2.5], [6.5, -2.5], [3.0, 2.0], [3.0, -2.0]],
  rift_step: [[4.0, 0.0], [4.8, 1.6], [4.8, -1.6], [5.6, 0.7], [5.6, -0.7]],
  void_cleave: [[2.2, 0.0], [3.0, 0.8], [3.2, -0.8], [4.2, 1.6], [4.2, -1.6]],
  singularity: [[4.5, 0.0], [6.5, 3.0], [6.5, -3.0], [2.0, 3.0], [2.0, -3.0]],
  gale_wall: [[2.8, 0.0], [4.2, 1.7], [4.2, -1.7], [6.0, 0.9], [6.0, -0.9]],
  updraft: [[2.4, 0.0], [1.2, 2.6], [1.2, -2.6], [3.4, 1.6], [3.4, -1.6]],
  eye_of_storm: [[2.4, 0.0], [0.4, 2.8], [0.4, -2.8], [3.2, 2.0], [3.2, -2.0]],
  sunbeam: [[2.5, 0.0], [4.2, 0.4], [5.8, -0.4], [7.4, 0.3], [8.8, -0.2]],
  sanctuary: [[2.2, 0.6], [3.4, -1.2], [1.0, 2.8], [1.0, -2.8], [3.8, 2.0]],
  little_sun: [[4.5, 0.0], [5.8, 2.2], [5.8, -2.2], [3.2, 2.6], [3.2, -2.6]],
  shield_rush: [[2.0, 0.3], [3.6, -0.4], [5.2, 0.4], [8.2, 0.9], [8.0, -1.0]],
  ricochet_shield: [[3.0, -1.4], [4.6, 1.8], [6.4, -0.4], [5.0, -3.2], [7.2, 2.6]],
  bastion: [[2.2, 0.0], [1.0, 2.6], [1.0, -2.6], [3.2, 1.6], [3.2, -1.6]],
  recoil_blast: [[1.8, 0.0], [3.0, 1.0], [3.0, -1.0], [4.4, 0.4], [4.4, -1.8]],
  mortar_volley: [[4.5, 0.0], [5.8, 1.8], [5.8, -1.8], [3.4, 1.9], [3.4, -1.9]],
  overdrive: [[5.4, -0.4], [5.0, 2.2], [3.4, 4.2], [7.0, -1.8], [3.0, -1.0]],
  power_chord: [[3.7, 0.0], [6.2, 0.0], [4.4, 1.4], [4.4, -1.4], [6.7, -2.4]],
  amp_stack: [[4.5, 0.6], [6.0, -2.0], [3.2, -2.4], [6.4, 2.2], [2.8, 2.6]],
  string_snare: [[4.0, 3.0], [5.5, -2.6], [7.2, 0.6], [3.0, -4.0], [6.4, 4.0]]
};
// wind lifts a pea into the air (Updraft) and the slam brings it down hard
export function floatHit(h) { const e = h.e; if (!e || e.st === 'dead') return; if (h.float) e.floatT = Math.max(e.floatT || 0, h.float); if (h.drop && e.floatT > 0) { e.floatT = 0; e.vy = -18; } }
export const PV_ULT = [[3.1, -1.9], [4.3, 0.4], [2.9, 2.3], [5.6, -1.2], [5.4, 2.0]];

// a stand-in for the player while previewing (dashes, leaps, teleports work like in the dungeon)
export class Caster {
  constructor(bean) { this.id = 'shop'; this.name = 'You'; this.bean = bean; this.wid = 'basic'; this.x = BX; this.z = BZ; this.y = 0; this.yaw = Math.PI / 2; this.mv = null; this.critNext = false; this.busyWeapon = 0; this.vanishT = 0; this.alive = true; this.hp = 200; this.maxHp = 200; }
  dash(tx, tz, dur) { this.mv = { x0: this.x, z0: this.z, x1: tx, z1: tz, t: 0, dur, h: 0, ease: 1 }; }
  leap(tx, tz, dur, h) { this.mv = { x0: this.x, z0: this.z, x1: tx, z1: tz, t: 0, dur, h, ease: 0 }; }
  lock() {} iframes() {} heal() {}
  teleport(x, z, yaw) { this.x = x; this.z = z; this.mv = null; if (yaw !== undefined) this.yaw = yaw; }
  face(yaw) { this.yaw = yaw; }
  vanish(t) { this.vanishT = t; }
  syncBean() { const b = this.bean; b.root.position.set(this.x, this.y, this.z); b.root.rotation.y = this.yaw; }
  update(dt) {
    if (this.mv) { const M = this.mv; M.t += dt; const u = Math.min(1, M.t / M.dur), e = M.ease ? 1 - Math.pow(1 - u, 2.2) : u; this.x = lerp(M.x0, M.x1, e); this.z = lerp(M.z0, M.z1, e); this.y = M.h * 4 * u * (1 - u); if (u >= 1) { this.mv = null; this.y = 0; } }
    if (this.vanishT > 0) this.vanishT -= dt;
    const m = this.bean.mat, ghost = this.vanishT > 0; if (m.transparent !== ghost) { m.transparent = ghost; m.opacity = ghost ? 0.35 : 1; m.needsUpdate = true; }
    this.syncBean(); this.bean.update(dt, { speed: 0, grounded: this.y < 0.05, vy: 0, roll: -1 });
  }
}

export class Shop {
  constructor(app) {
    this.app = app; this.stage = app.stage; this.on = false; this.sel = 'basic'; this.abil = null; this.t = 0; this.loopT = 0; this.nextId = 1;
    this.grp = new THREE.Group(); this.stage.scene.add(this.grp); this.grp.visible = false;
    this.cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 36 }; this.camK = 0;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(11, 56), T('#3a3358')); floor.rotation.x = -Math.PI / 2; floor.position.set(OX, 0, OZ); floor.receiveShadow = true; this.grp.add(floor);
    const ring = new THREE.Mesh(new THREE.RingGeometry(10.6, 11, 64), G('#a77bff', { add: true, opacity: 0.8 })); ring.rotation.x = -Math.PI / 2; ring.position.set(OX, 0.02, OZ); fxLayer(ring); this.grp.add(ring);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 0.3, 32), T('#5a5088')); ped.position.set(BX, -0.13, BZ); ped.receiveShadow = true; this.grp.add(ped);
    const glow = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.22, 40), G('#3ff0ff', { add: true, opacity: 0.8 })); glow.rotation.x = -Math.PI / 2; glow.position.set(BX, 0.03, BZ); fxLayer(glow); this.grp.add(glow);
    const back = new THREE.Mesh(new THREE.CircleGeometry(40, 32), T('#15112a')); back.position.set(OX, 6, OZ - 16); this.grp.add(back);
    this.bean = new Bean({ color: '#5cc94a', ring: false }); this.grp.add(this.bean.root);
    const tr = this.stage.fx.trail(WEAPONS.basic.col, 0.2); this.bean.trailSink = (k, a, c) => tr.sink(k, a, c); this.trail = tr;
    this.caster = new Caster(this.bean);
    this.enemies = []; this.abilSys = new AbilitySystem(this); this.cine = new Cinematics(this);
    this.anchors = [{ x: OX, y: 4, z: OZ + 3, col: new THREE.Color('#d8d0ff'), i: 2.6, d: 18 }, { x: OX + 4, y: 2, z: OZ - 2, col: new THREE.Color('#a77bff'), i: 4, d: 12 }];
    this.bind();
  }
  // ---------- the world interface the ability scripts and films use ----------
  get map() { return null; }
  get fx() { return this.stage.fx; }
  get time() { return this.t; }
  get me() { return 'shop'; }
  get local() { return this.caster; }
  get remotes() { return EMPTY; }
  get host() { return true; }
  get net() { return null; }
  get input() { return this.app.input; }
  get ui() { return this.app.ui; }
  findE(id) { return this.enemies.find(e => e.id === id); }
  sfx(n, x, z, v = 1, variant) { this.app.audio.play(n, x, z, v * 0.8, variant); }
  shake(k, x, z, own) { this.stage.shake(k * 0.6); }
  hitstop(t) { this.hitT = Math.max(this.hitT || 0, t * 0.8); }
  flash(col, k) { const F = this.stage.post.fx; F.flashCol.set(col); this.flashK = Math.max(this.flashK || 0, k * 0.6); }
  hit(pid, hits, o = {}) {
    for (const h of hits) { this.damage(h.e, h.dmg, h.elem, h.crit, h.kb, h.kx, h.kz, h.up, o); floatHit(h); }
    if (hits.length) this.sfx(o.heavy ? 'heavyhit' : 'hit', hits[0].e.x, hits[0].e.z, 0.8);
  }
  damage(e, dmg, elem = 'normal', crit, kb = 3, kx = 0, kz = 0, up = 0, o = {}) {
    if (!e || e.st === 'dead') return;
    const fx = this.fx, y = 0.9 + (e.y || 0);
    e.hp -= dmg; e.hit = 1; e.hits = (e.hits || 0) + 1; fx.num(e.x, y + 0.7, e.z, dmg, elem + (o.ult ? ' ult' : ''), crit);
    fx.burst('hit', e.x, y, e.z, { cols: o.cols, scale: 0.9 }); if (Math.random() < 0.5) fx.burst('goo', e.x, y, e.z, { n: 3 });
    const t = { fire: 'fire', poison: 'poison', ice: 'ice', shock: 'shock', bleed: 'bleed' }[elem]; if (t) fx.burst(t, e.x, y - 0.3, e.z, { n: 4 });
    if (elem !== 'normal') e.status = { el: elem, t: 2.2 };
    e.kvx += kx * Math.min(8, kb) * 0.9; e.kvz += kz * Math.min(8, kb) * 0.9; if (up && e.y <= 0) e.vy = up * 0.8;
    if (e.hp <= 0) { e.hp = 0; e.st = 'dead'; e.dead = 0.001; e.hpf = 0; e.kvx = kx * 7; e.kvz = kz * 7; if (e.y <= 0) e.vy = 3; fx.burst('goo', e.x, 0.6, e.z, { n: 14, scale: 1.3 }); this.sfx('zdie', e.x, e.z, 0.8); }
    e.hpf = Math.max(0, e.hp / e.max);
  }
  // films: when the ultimate ends the damage lands
  ultDamage(m) {
    const U = ULTS[m.id];
    for (const [id] of m.tg) { const e = this.findE(id); if (!e || e.st === 'dead') continue; const dx = e.x - m.x, dz = e.z - m.z, d = Math.hypot(dx, dz) || 1; this.damage(e, m.dmg * (0.92 + Math.random() * 0.16), U.elem, Math.random() < 0.3, 12, dx / d, dz / d, 7, { ult: true }); }
    this.loopT = 2.2;
  }
  // ---------- open / close ----------
  // wid/slot: open straight on a weapon (and one of its abilities), e.g. "See it in action" in the inventory
  open(wid, slot) {
    const S = this.stage, a = this.app; this.on = true; this.grp.visible = true;
    S.scene.background = new THREE.Color('#0d0a1c'); S.scene.fog = new THREE.Fog('#0d0a1c', 22, 60);
    S.hemi.color.set('#9aa0ff'); S.hemi.groundColor.set('#2a1838'); S.hemi.intensity = 0.9; S.sun.color.set('#e0dcff'); S.sun.intensity = 1.05;
    S.anchors = this.anchors; S.anchorT = 0; S.fx.clear(); S.cineCam = this.cam;
    this.bean.setColor(a.me.color); this.sel = WEAPONS[wid] ? wid : a.me.wid; this.abil = null; this.clearPeas();
    $('shopBack').textContent = this.backTo === 'inv' ? '← Inventory' : '← Lobby';
    $('shop').classList.remove('hidden'); this.renderList(); this.select(this.sel, true);
    const i = 'ERTV'.indexOf(slot); if (wid && i >= 0) this.showAbility(WEAPONS[this.sel].abil[i], slot);
  }
  // weapon levels (upgraded in the inventory) count in the shop too
  lvl(id) { return this.app.save.owns(id) ? this.app.save.wlvl(id) : 0; }
  evoOn(id, slot) { return evoAt(this.lvl(id), slot); }
  close() {
    this.on = false; this.grp.visible = false; this.abil = null; this.clearPeas(); this.abilSys.clear(); this.caster.busyWeapon = 0; this.bean.showWeapon(true); if (this.cine.active) this.cine.end(); this.cine.m = null;
    this.stage.cam.clearViewOffset(); this.stage.cineCam = null; $('shop').classList.add('hidden'); this.app.ui.cine(false); this.app.audio.ui('back');
  }
  bind() {
    $('shopBack').addEventListener('click', () => { const inv = this.backTo === 'inv'; this.close(); if (inv) this.app.openInventory('weapon', this.sel); else this.app.toLobby(); });
    $('sBuy').addEventListener('click', () => this.buy());
    $('sEquip').addEventListener('click', () => this.equip());
    $('sAbilBack').addEventListener('click', () => { this.abil = null; this.clearPeas(); this.abilSys.clear(); this.caster.busyWeapon = 0; this.bean.showWeapon(true); $('sAbil').classList.add('hidden'); $('sInfo').classList.remove('hidden'); this.app.audio.ui('back'); this.showcase(); });
    addEventListener('keydown', e => { if (this.on && e.code === 'Escape') { if (this.abil) $('sAbilBack').click(); else $('shopBack').click(); } });
  }
  renderList() {
    const box = $('sList'), s = this.app.save; box.innerHTML = '';
    for (const id of WEAPON_ORDER) {
      const W = WEAPONS[id], own = s.owns(id), eq = this.app.me.wid === id, b = document.createElement('button');
      b.className = 'wcard' + (this.sel === id ? ' on' : '') + (own ? ' own' : ''); b.dataset.id = id; b.style.setProperty('--c1', W.col[1]); b.style.setProperty('--c2', W.col[2]);
      const lv = this.lvl(id);
      b.innerHTML = `<i class="sw"></i><b>${esc(W.name)}</b><small>${esc(W.tier)}</small><span class="price">${eq ? 'EQUIPPED' : own ? 'OWNED' : '<em class="coin"></em>' + W.price.toLocaleString()}</span>${lv ? `<span class="lv${evoCount(lv) ? ' evo ev' + topEvo(lv) : ''}">Lv ${lv}</span>` : ''}`;
      b.addEventListener('click', () => { this.app.audio.ui('click'); this.select(id); });
      box.appendChild(b);
    }
    $('sCoins').textContent = s.coins.toLocaleString();
  }
  select(id, quiet) {
    const W = WEAPONS[id], s = this.app.save; this.sel = id; this.abil = null; this.clearPeas(); this.abilSys.clear(); this.caster.busyWeapon = 0; this.bean.showWeapon(true);
    this.caster.wid = id; this.bean.setWeapon(id); this.trail.setCols(W.col);
    for (const b of $('sList').children) b.classList.toggle('on', b.querySelector('b').textContent === W.name);
    $('sAbil').classList.add('hidden'); $('sInfo').classList.remove('hidden');
    const lv = this.lvl(id), nev = evoCount(lv);
    $('sName').textContent = W.name; $('sTier').textContent = W.tier + (lv ? ` · Level ${lv}` + (nev ? ` · ${'ERTV'.slice(0, nev).split('').join(' ')} evolved` : '') : ''); $('sDesc').textContent = W.desc;
    $('sName').style.setProperty('--c1', W.col[1]);
    const spd = W.combo.reduce((a, c) => a + c[1], 0) / W.combo.length;
    const bars = [['Damage', W.dmg * wDmgK(lv), 52], ['Attack speed', 1 / spd, 1 / 0.3], ['Range', W.range, 4]];
    $('sStats').innerHTML = bars.map(([n, v, mx]) => `<div><span>${n}</span><i><u style="width:${clamp(v / mx, 0.08, 1) * 100}%;background:${W.col[1]}"></u></i><b>${n === 'Damage' ? Math.round(v) : n === 'Range' ? v.toFixed(1) + ' m' : (1 / spd).toFixed(1) + '/s'}</b></div>`).join('');
    const ab = $('sAbils'); ab.innerHTML = '';
    W.abil.forEach((aid, i) => {
      const slot = 'ERTV'[i], def = slot === 'V' ? ULTS[aid] : ABIL[aid], b = document.createElement('button'), ev = this.evoOn(id, slot) && EVOLVE[aid], Tr = TIERS[slot], D = (ev && slot !== 'V' && evoDef(aid)) || def;
      b.className = 'atile' + (slot === 'V' ? ' ult' : '') + (ev ? ' evo ev' + slot : '');
      b.innerHTML = `<img src="${icon(D.icon[0], D.icon[1] || D.elem, 96)}" alt=""><span class="k">${slot}</span><b>${esc(ev ? ev.name : def.name)}</b><small>${slot === 'V' ? (ev ? Tr.name + ' ultimate' : 'Ultimate') : ev ? Tr.name + ' · ' + +(def.cd * Tr.cd).toFixed(2) + 's' : def.cd + 's · ' + (ELEM_NAME[def.elem] || 'Physical')}</small>`;
      b.addEventListener('click', () => { this.app.audio.ui('click'); this.showAbility(aid, slot); });
      ab.appendChild(b);
    });
    this.renderBuy();
    if (!quiet) this.bean.play('twirl', { dur: 0.7 });
    this.showcase();
  }
  renderBuy() {
    const W = WEAPONS[this.sel], s = this.app.save, own = s.owns(this.sel), eq = this.app.me.wid === this.sel;
    $('sBuy').classList.toggle('hidden', own); $('sEquip').classList.toggle('hidden', !own);
    $('sBuy').innerHTML = `BUY <em class="coin"></em>${W.price.toLocaleString()}`; $('sBuy').disabled = s.coins < W.price;
    $('sEquip').textContent = eq ? 'EQUIPPED' : 'EQUIP'; $('sEquip').disabled = eq;
    $('sNeed').textContent = !own && s.coins < W.price ? `You need ${(W.price - s.coins).toLocaleString()} more coins. Kill peas and clear rooms to earn them!` : '';
  }
  buy() {
    const s = this.app.save, W = WEAPONS[this.sel];
    if (!s.buy(this.sel)) { this.app.audio.ui('deny'); return; }
    this.app.audio.ui('buy'); this.fx.burst('coins', this.caster.x, 1.5, this.caster.z, { n: 30, scale: 1.4 }); this.fx.burst('magic', this.caster.x, 1.2, this.caster.z, { cols: W.col, n: 20 });
    this.bean.play('cheer', { dur: 0.9 }); this.equip(); this.renderList();
  }
  equip() {
    const a = this.app; if (!a.save.equip(this.sel)) return;
    a.me.wid = this.sel; a.gearChanged(); this.renderList(); this.renderBuy(); a.audio.ui('ready');
    this.fx.ring({ x: this.caster.x, z: this.caster.z, r0: 0.4, r1: 2.6, dur: 0.5, cols: WEAPONS[this.sel].col });
  }
  // ---------- previews ----------
  showcase() { this.mode = 'show'; this.loopT = 1.2; this.caster.teleport(BX, BZ, 0.5); }
  // up: show the upgraded (evolved) version, or the normal one; left out, the version your weapon has now
  showAbility(aid, slot, up) {
    const has = this.evoOn(this.sel, slot), E = EVOLVE[aid];
    const def = slot === 'V' ? ULTS[aid] : ABIL[aid], W = WEAPONS[this.sel], ev = (up === undefined ? has : !!up) && E, Tr = TIERS[slot], dk = wDmgK(this.lvl(this.sel)) * (ev ? Tr.dmg : 1);
    const D = (ev && slot !== 'V' && evoDef(aid)) || def;   // an evolved E R T is a brand-new ability
    this.abil = { id: aid, slot, def: D, ev: !!ev }; this.mode = 'abil';
    // NORMAL | UPGRADED: watch either version, whether you have it yet or not
    const box = $('aEvo'); box.classList.toggle('hidden', !E);
    if (E) {
      box.style.setProperty('--e1', Tr.cols[1]); box.style.setProperty('--e2', Tr.cols[2] || Tr.cols[0]);
      box.innerHTML = `<button data-e="0" class="${ev ? '' : 'on'}">NORMAL</button><button data-e="1" class="up${ev ? ' on' : ''}">UPGRADED<small>${has ? 'YOU HAVE IT' : 'LV ' + EVO_AT[slot]}</small></button>`;
      for (const b of box.children) b.addEventListener('click', () => { const want = b.dataset.e === '1'; if (want === !!ev) return; this.app.audio.ui(want ? 'equip' : 'click', want ? 3 : undefined); this.showAbility(aid, slot, want); });
    }
    $('sInfo').classList.add('hidden'); $('sAbil').classList.remove('hidden');
    $('aIcon').src = icon(D.icon[0], D.icon[1] || D.elem, 160); $('aKey').textContent = slot;
    $('aName').textContent = ev ? ev.name : def.name; $('aName').style.setProperty('--c1', ev ? Tr.cols[1] : W.col[1]); $('sAbil').classList.toggle('evo', !!ev); for (const k of 'ERTV') $('sAbil').classList.toggle('ev' + k, !!ev && k === slot);
    const get = has ? '' : ` You get it at weapon level ${EVO_AT[slot]} (level up the weapon in the Inventory).`;
    $('aDesc').textContent = ev ? (slot === 'V' ? `${def.desc} ${Tr.name.toUpperCase()}: ${ev.desc} Also ${tierPerks(slot)}.${get}` : `${Tr.name.toUpperCase()}: a brand-new ability that replaces ${def.name}. ${D.desc} Also ${tierPerks(slot)}.${get}`)
      : def.desc + (E ? ` At weapon level ${EVO_AT[slot]} it evolves into ${E.name}${slot === 'V' ? '' : ', a brand-new ability'}: tap UPGRADED to watch it.` : '');
    const facts = slot === 'V'
      ? [['Damage', Math.round(W.dmg * def.mul * dk) + ' to every pea'], ['Area', +(def.r * (ev ? Tr.aoe : 1)).toFixed(1) + ' m'], ['Element', ELEM_NAME[def.elem] || 'Physical'], ['Charge', 'Fills as you deal damage']]
      : [['Cooldown', +(def.cd * (ev ? Tr.cd : 1)).toFixed(2) + ' s'], ['Damage', Math.round(W.dmg * D.mul * dk) + (D.type ? ' · ' + D.type : '')], ['Element', ELEM_NAME[D.elem] || 'Physical'], ['Hits', D.aoe || 'Single target']];
    $('aFacts').innerHTML = facts.map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('');
    this.abilSys.clear(); this.caster.busyWeapon = 0; this.bean.showWeapon(true); if (this.cine.active) this.cine.end();
    this.spawnPeas(D); this.loopT = 1.1;
  }
  // the weapon's level, with the shown ability's upgrade switched on or off
  demoMods() { const A = this.abil, m = applyWeaponLvl(newMods(), this.lvl(this.sel)); if (A) m[FLAG[A.slot]] = !!A.ev; return m; }
  clearPeas() { this.enemies.length = 0; this.stage.drawEnemies(this.enemies); }
  // five peas in front of the bean; their health is set so the strongest hits kill some of them
  spawnPeas(def) {
    this.enemies.length = 0; const W = WEAPONS[this.sel], base = W.dmg * (def.evolved ? Math.max(2, def.mul) : def.mul || 2);
    const k = [0.45, 0.8, 1.4, 2.2, 3.4].sort(() => Math.random() - 0.5), models = [0, 1, 3, 4, 7, 9, 2, 5].sort(() => Math.random() - 0.5);
    const pts = (this.abil && PV[this.abil.id]) || PV_ULT; this.casts = 0;
    pts.forEach(([dx, dz], i) => {
      const hp = Math.max(6, Math.round(base * k[i]));
      this.enemies.push({ id: this.nextId++, v: models[i], x: BX + dx, y: 0, z: BZ + dz, rot: -Math.PI / 2 + rand(-0.3, 0.3), scale: 1, phase: rand(0, 9), walk: 0, atk: 0, hit: 0, dead: 0, wob: 0, seed: Math.random(), spawn: 0, tint: [0, 0, 0, 0], hpf: 1, bar: true, st: 'rise', r: 0.55, hp, max: hp, kvx: 0, kvz: 0, vy: 0, elite: false, kind: 'walker', K: { heavy: false } });
    });
    this.caster.teleport(BX, BZ, Math.PI / 2);
  }
  cast() {
    const A = this.abil, c = this.caster; if (!A) return;
    const live = this.enemies.filter(e => e.st !== 'dead'); if (!live.length) return;
    let ax = 0, az = 0; for (const e of live) { ax += e.x; az += e.z; } ax /= live.length; az /= live.length;
    // the first cast aims straight ahead (the peas stand where it hits); a second or third cast goes after
    // any pea that was missed, so every pea gets hit
    const missed = live.filter(e => !e.hits);
    let tx = c.x + 4.5, tz = c.z;
    if (this.casts > 0 && missed.length) { tx = 0; tz = 0; for (const e of missed) { tx += e.x; tz += e.z; } tx /= missed.length; tz /= missed.length; }
    const yaw = Math.atan2(tx - c.x, tz - c.z); this.casts++;
    c.yaw = yaw;
    if (A.slot === 'V') {
      const U = ULTS[A.id], tg = live.map(e => [e.id, e.x, e.z]);
      const ev = !!A.ev;
      this.cine.start({ pid: 'shop', wid: this.sel, id: A.id, x: c.x, z: c.z, yaw, seed: 1, tg, dmg: WEAPONS[this.sel].dmg * U.mul * wDmgK(this.lvl(this.sel)) * (ev ? TIERS.V.dmg : 1), ev: ev ? 1 : 0, at: 0 });
      this.loopT = 99;
    } else {
      this.abilSys.cast(c, A.id, { x: c.x, z: c.z, yaw, ax: tx, az: tz, seed: (Math.random() * 1e9) | 0, own: true, mods: this.demoMods() });
      this.loopT = Math.max(2.6, A.def.cd > 10 ? 3.6 : 3.0);
    }
  }
  stepPeas(dt) {
    let alive = 0;
    for (const e of this.enemies) {
      e.hit = Math.max(0, e.hit - dt * 5); e.phase += dt * 2;
      if (e.floatT > 0 && e.st !== 'dead') { e.floatT -= dt; e.y += (2.2 + Math.sin(e.phase + e.floatT * 3) * 0.18 - e.y) * Math.min(1, dt * 5); e.vy = 0; }
      else if (e.y > 0 || e.vy > 0) { e.vy -= 30 * dt; e.y += e.vy * dt; if (e.y <= 0) { e.y = 0; e.vy = 0; } }
      e.x += e.kvx * dt; e.z += e.kvz * dt; const kd = Math.exp(-(e.y > 0 ? 1.5 : 6) * dt); e.kvx *= kd; e.kvz *= kd;
      if (e.st === 'rise') { e.spawn = Math.min(1, e.spawn + dt / 0.7); if (e.spawn >= 1) e.st = 'move'; }
      else if (e.st === 'dead') e.dead = Math.min(1.25, e.dead + dt / 0.8);
      else alive++;
      const t = e.tint; if (e.status && e.status.t > 0 && e.st !== 'dead') { e.status.t -= dt; const C = { fire: [1, 0.45, 0.1], poison: [0.45, 1, 0.25], ice: [0.75, 0.93, 1], shock: [1, 1, 0.55], bleed: [1, 0.12, 0.2], void: [0.7, 0.3, 1], holy: [1, 0.9, 0.5], blast: [1, 0.6, 0.2], wind: [0.55, 1, 0.8], sonic: [1, 0.4, 0.8], water: [0.4, 0.85, 1], time: [1, 0.9, 0.55], paint: [1, 0.3, 0.85] }[e.status.el] || [1, 1, 1]; t[0] = C[0]; t[1] = C[1]; t[2] = C[2]; t[3] = 0.35 * Math.min(1, e.status.t); } else t[3] = 0;
    }
    return alive;
  }
  update(rdt) {
    if (!this.on) return;
    const S = this.stage, a = this.app, cine = this.cine.active;
    let dt = rdt; if (this.hitT > 0) { this.hitT -= rdt; dt *= 0.08; }
    this.t += dt;
    // camera: the bean and peas sit left of the panel
    const far = menuView(S);
    const target = this.mode === 'abil' ? 1 : 0; this.camK = damp(this.camK, target, 4, rdt); const k = this.camK;
    this.cam.pos.set(lerp(BX + 0.2, BX + 3, k), lerp(2.0, 8.4, k), lerp(BZ + 6.4, BZ + 14, k)); this.cam.look.set(lerp(BX + 0.2, BX + 3, k), lerp(1.2, 0.5, k), lerp(BZ, BZ + 0.3, k)); this.cam.fov = lerp(34, 38, k);
    if (far !== 1) this.cam.pos.sub(this.cam.look).multiplyScalar(far).add(this.cam.look);
    if (!cine) S.cineCam = this.cam;
    if (cine) this.cine.update(rdt);
    else {
      this.abilSys.update(dt); this.caster.update(dt);
      const alive = this.stepPeas(dt);
      this.loopT -= dt;
      if (this.mode === 'abil' && this.loopT <= 0 && !(this.loopT > -5 && this.abilSys.ctxs.some(x => x.busy))) {   // let a long ability finish first
        const missed = this.enemies.some(e => e.st !== 'dead' && !e.hits);
        if (!alive || this.cine.m || this.casts >= 3 || (this.casts > 0 && !missed)) { this.cine.m = null; this.spawnPeas(this.abil.def); this.loopT = 1.0; }
        else this.cast();
      } else if (this.mode === 'show' && this.loopT <= 0 && !this.bean.acting) {
        const Wp = WEAPONS[this.sel], c = Wp.combo[(Math.random() * Wp.combo.length) | 0]; this.bean.play(c[0], { dur: c[1] * 1.15, mirror: !!c[2] }); this.sfx('swing', this.caster.x, this.caster.z, 0.6, Wp.sound); this.loopT = rand(1.4, 2.4);
      }
    }
    if (this.flashK > 0) { this.flashK = Math.max(0, this.flashK - rdt * 2.5); if (!cine) S.post.fx.flash = this.flashK; }
    if (!cine) { const F = S.post.fx; F.dark = damp(F.dark, 0, 5, rdt); F.sat = damp(F.sat, 1, 5, rdt); F.vign = damp(F.vign, 0.32, 5, rdt); F.tintK = damp(F.tintK, 0, 5, rdt); F.aberr = 0; F.impact = 0; }
    S.update(rdt, cine ? this.cine.fxDt : dt, OX, OZ);
    S.drawEnemies(this.mode === 'abil' ? this.enemies : EMPTY_LIST);
    if (Math.random() < 0.3) S.fx.spawn({ x: OX + rand(-9, 9), y: rand(0.2, 4), z: OZ + rand(-8, 6), vx: rand(-0.2, 0.2), vy: rand(0.1, 0.4), vz: 0, life: 3, s0: 0.08, s1: 0.02, col: '#b98bff', a: 0.8, f: 0, fin: 0.3, fpow: 1, drag: 0.2 });
  }
}
const EMPTY = new Map(), EMPTY_LIST = [];
const FLAG = { E: 'evo', R: 'evoR', T: 'evoT', V: 'evoV' };   // the upgrade flag of each ability slot
