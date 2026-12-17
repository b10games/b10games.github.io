// The inventory: your bean big in 3D wearing your armor, the five armor slots, your bag (try on, equip, compare,
// upgrade, salvage, fuse; "equip best" puts on your strongest pieces) and your weapons (upgrade them with coins up to
// level 20; at levels 5, 10, 15 and 20 the E, R, T and V abilities evolve, each with a ceremony, and the weapon card
// plays a live video of the next evolution). Drag to turn the bean or the weapon, scroll to zoom, pick a slot to zoom in on it.
import { THREE, clamp, lerp, damp, dampAngle, rand, TAU, T, G, fxLayer, TOUCH } from './engine.js';
import { Bean } from './bean.js';
import { WEAPONS, WEAPON_ORDER, WMAX, EVO_AT, wDmgK, wUpCost, nextEvo, evoAt, evoCount, topEvo } from './weapons.js';
import { ABIL, ULTS, EVOLVE, TIERS, tierPerks, rune, evoDef } from './abilities.js';
import { AbilityPreview } from './preview.js';
import { SLOTS, SLOT_NAME, SETS, RARITY, SET_INFO, MAX_LVL, STAT_LABEL, STAT_ORDER, fmtStat, itemName, itemStats, effectText, upCost, salvageValue,
  armorTotals, dressBean, looksOf, armorThumb, hasThumb, score, EFF_U, FUSE_N } from './armor.js';
import { BAG } from './save.js';
import { weaponAura } from './player.js';
import { icon } from './icons.js';
import { $, esc, rarStyle, menuView } from './ui.js';

const OX = -70, OZ = 0;                               // the inventory room sits away from the lobby (the shop is at +70)
const BX = OX, BZ = OZ;                               // your bean
const WX = OX + 2.7, WY = 1.3, WZ = OZ - 0.3;         // the floating weapon
// camera views: look-at point (from the bean), distance, height above the look-at point, and which way the bean faces
const VIEWS = {
  full:   { x: 0.35, y: 0.78, d: 5.6, h: 0.7, yaw: 0.35 },
  helmet: { x: 0, y: 1.15, d: 3.2, h: 0.42, yaw: 0.45 },
  chest:  { x: 0, y: 0.74, d: 3.3, h: 0.3, yaw: 0.3 },
  gloves: { x: 0, y: 0.56, d: 3.5, h: 0.3, yaw: 0 },
  legs:   { x: 0, y: 0.36, d: 3.1, h: 0.34, yaw: 0.35 },
  boots:  { x: 0, y: 0.2, d: 3.0, h: 0.55, yaw: 0.55 },
  weapon: { x: WX - BX - 0.35, y: 1.05, d: 5, h: 0.5, yaw: 0.65 },
  evolve: { x: (WX - BX) * 0.55, y: 1.05, d: 4.2, h: 0.3, yaw: 0.9 },
  fuse: { x: 0, y: 0.95, d: 5.4, h: 0.5, yaw: 0.2 }
};
const FZ_AT = new THREE.Vector3(BX, 0.95, BZ + 0.45);   // where fusing pieces meet, in front of the bean
const SET_COL = { crystal: '#c9b8ff', forest: '#a6d65a', frost: '#8ccdf2', grave: '#7dffb0', lava: '#ff8a2a', temple: '#3ae0d8', foundry: '#e0a060', tomb: '#ffe066', spire: '#6aa8ff', void: '#e070ff' };
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const _p = new THREE.Vector3(), _l = new THREE.Vector3();
// an armor picture; the ones not made yet are filled in a few per frame (fillThumbs)
function thumbTag(set, slot, rar) {
  const ok = hasThumb(set, slot, rar, 128);
  return `<img src="${ok ? armorThumb(set, slot, rar, 128) : BLANK}"${ok ? '' : ` data-k="${set}|${slot}|${rar}"`} alt="">`;
}
const absStat = (k, v) => k === 'hp' ? String(Math.round(Math.abs(v))) : (Math.round(Math.abs(v) * 10) / 10) + '%';
// the four evolutions: what they are called on the card, the banner and the toggle
const SLOTS4 = ['E', 'R', 'T', 'V'], MS = { 5: 'E', 10: 'R', 15: 'T', 20: 'V' };
const VERB = { E: 'evolves', R: 'ascends', T: 'turns mythic', V: 'transcends' };
const SHOUT = { E: 'EVOLVED', R: 'ASCENDED', T: 'MYTHIC', V: 'TRANSCENDENT' };
const PRISM = ['#ffffff', '#ff9ad5', '#ffe27a', '#8affc8', '#7ae8ff', '#c79bff'];
const abilOf = (wid, slot) => { const aid = WEAPONS[wid].abil[SLOTS4.indexOf(slot)]; return { aid, def: slot === 'V' ? ULTS[aid] : ABIL[aid], ev: EVOLVE[aid] }; };
// the aura bits of a weapon level: gold, azure, crimson and prismatic sparkles (as in the dungeon)
const tierBits = lv => SLOTS4.reduce((b, x, i) => evoAt(lv, x) ? b | (256 << i) : b, 0);
const SVG = {
  on: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  off: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  re: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>'
};

export class Inventory {
  constructor(app) {
    this.app = app; this.stage = app.stage; this.on = false; this.t = 0; this.busy = false; this.evoT = -1; this.flashK = 0; this.idleT = 4;
    this.tab = 'armor'; this.view = 'full'; this.sel = 0; this.sm = null; this.am = false; this.slotF = null; this.filter = 'all'; this.sort = 'rarity'; this.wsel = 'basic'; this.trying = null;
    this.yaw = VIEWS.full.yaw; this.yawV = 0; this.yawGoal = this.yaw; this.goal = true; this.wyaw = 0; this.wyawV = 0; this.zoom = 1; this.drag = null; this.snap = true;
    this.cam = { pos: new THREE.Vector3(BX, 1.5, BZ + 6), look: new THREE.Vector3(BX, 0.8, BZ), fov: 30 };
    this.cpos = this.cam.pos.clone(); this.clook = this.cam.look.clone(); this.auraSt = {};
    this.fz = null; this.fzPlan = null; this.fzT = -1; this.fzS = []; this.fzOut = null; this.texs = new Map(); this.popSlots = null;
    this.pv = null; this.evPick = null; this.pvEvo = true; this.pvSound = false; this.evoS = 'E';   // the live video: which evolution, evolved or normal, sound
    this.grp = new THREE.Group(); this.stage.scene.add(this.grp); this.grp.visible = false;
    this.build(); this.bind();
  }
  // ---------- the 3D room ----------
  build() {
    const g = this.grp;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 56), T('#2b2447')); floor.rotation.x = -Math.PI / 2; floor.position.set(OX, 0, OZ); floor.receiveShadow = true; g.add(floor);
    const edge = new THREE.Mesh(new THREE.RingGeometry(11.6, 12, 64), G('#ffd23f', { add: true, opacity: 0.45 })); edge.rotation.x = -Math.PI / 2; edge.position.set(OX, 0.02, OZ); fxLayer(edge); g.add(edge);
    const back = new THREE.Mesh(new THREE.CircleGeometry(40, 32), T('#141027')); back.position.set(OX, 6, OZ - 13); g.add(back);
    // your bean's round stand with a gold rim and a turning rune
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.38, 0.28, 40), T('#4a4078')); ped.position.set(BX, -0.12, BZ); ped.receiveShadow = true; ped.castShadow = true; g.add(ped);
    const rim = new THREE.Mesh(new THREE.RingGeometry(1.06, 1.2, 48), G('#ffd23f', { add: true, opacity: 0.8 })); rim.rotation.x = -Math.PI / 2; rim.position.set(BX, 0.026, BZ); fxLayer(rim); g.add(rim);
    this.rune = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.76, 6), G('#a77bff', { add: true, opacity: 0.7 })); this.rune.rotation.x = -Math.PI / 2; this.rune.position.set(BX, 0.027, BZ); fxLayer(this.rune); g.add(this.rune);
    // the weapon's stand
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 0.22, 32), T('#4a4078')); stand.position.set(WX, -0.09, WZ); stand.receiveShadow = true; g.add(stand);
    const sr = new THREE.Mesh(new THREE.RingGeometry(0.47, 0.56, 40), G('#3ff0ff', { add: true, opacity: 0.8 })); sr.rotation.x = -Math.PI / 2; sr.position.set(WX, 0.025, WZ); fxLayer(sr); g.add(sr);
    const srGold = new THREE.Mesh(new THREE.RingGeometry(0.47, 0.56, 40), G('#ffd23f', { add: true, opacity: 0.9 }).clone()); srGold.rotation.x = -Math.PI / 2; srGold.position.set(WX, 0.026, WZ); fxLayer(srGold); g.add(srGold); this.standRings = [sr, srGold];   // the gold ring has its own material: it takes the top evolution's colour
    this.whold = new THREE.Group(); this.whold.position.set(WX, WY, WZ); g.add(this.whold); this.wmodel = null; this.wid = null;
    // a banner for every armor set behind, each with a glowing gem
    const SB = { crystal: '#5a3f9a', forest: '#2f5a2a', frost: '#2f4f7a', grave: '#3a3450', lava: '#7a2a14', temple: '#165a5c', foundry: '#5e3a1c', tomb: '#1f3c7a', spire: '#1e2a5a', void: '#2a1040' };
    this.anchors = [
      { x: BX + 1.2, y: 3.4, z: BZ + 2.8, col: new THREE.Color('#f2eaff'), i: 3.2, d: 12, pri: 1 },
      { x: WX + 0.4, y: 2.6, z: WZ + 1.4, col: new THREE.Color('#bfe6ff'), i: 2, d: 7, pri: 1 }
    ];
    const NB = SETS.length, BW = NB > 5 ? 1 : 1.2;     // ten banners stand closer together, a little narrower
    SETS.forEach((s, i) => {
      const a = (i - (NB - 1) / 2) * (NB > 5 ? 0.19 : 0.34), x = OX + Math.sin(a) * 8.6, z = OZ - 6.4 + (1 - Math.cos(a)) * 6, ry = -a;
      const flag = new THREE.Group(); flag.position.set(x, 0, z); flag.rotation.y = ry; g.add(flag);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8), T('#c9a24a')); pole.rotation.z = Math.PI / 2; pole.position.y = 4.1; flag.add(pole);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(BW, 2.8, 1, 4), T(SB[s], { side: THREE.DoubleSide })); cloth.position.y = 2.65; cloth.receiveShadow = true; flag.add(cloth);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(BW / 2, 0.45, 3), T(SB[s])); tip.rotation.z = Math.PI; tip.rotation.y = Math.PI / 2; tip.scale.set(1, 1, 0.02); tip.position.y = 1.05; flag.add(tip);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), G(SET_COL[s])); gem.scale.set(0.8, 1.2, 0.5); gem.position.set(0, 2.9, 0.05); fxLayer(gem); flag.add(gem);
      this.anchors.push({ x: x * 0.85 + BX * 0.15, y: 2.6, z: z + 1, col: new THREE.Color(SET_COL[s]), i: 1.6, d: 6 });
    });
    this.bean = new Bean({ color: '#5cc94a', ring: false }); this.bean.root.position.set(BX, 0.02, BZ); g.add(this.bean.root);
  }
  // the big weapon on its stand
  showWeapon(wid) {
    if (this.wid === wid || !WEAPONS[wid]) return; this.wid = wid;
    if (this.wmodel) this.whold.remove(this.wmodel);
    const m = WEAPONS[wid].build(); m.traverse(o => { if (o.isMesh && o.layers.mask === 1) o.castShadow = true; });
    m.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(m), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const inner = new THREE.Group(); m.position.sub(c); inner.add(m); inner.scale.setScalar(1.9 / Math.max(size.x, size.y, size.z, 0.3)); inner.rotation.z = 0.42;
    this.wmodel = inner; this.whold.add(inner);
  }
  // ---------- open / close ----------
  open(tab, wid) {
    const S = this.stage, a = this.app; this.on = true; this.grp.visible = true;
    S.scene.background = new THREE.Color('#0c0a1a'); S.scene.fog = new THREE.Fog('#0c0a1a', 16, 46);
    S.hemi.color.set('#a8a6ff'); S.hemi.groundColor.set('#2a1838'); S.hemi.intensity = 1.0; S.sun.color.set('#f0e8ff'); S.sun.intensity = 1.25;
    S.anchors = this.anchors; S.anchorT = 0; S.fx.clear(); S.cineCam = this.cam;
    this.bean.setColor(a.me.color); this.holdWeapon(a.me.wid);
    this.sel = 0; this.slotF = null; this.filter = 'all'; this.fz = null; this.sm = null; this.am = false; this.evPick = null; this.pvEvo = true; this.wsel = wid && a.save.owns(wid) ? wid : a.me.wid; this.snap = true; this.busy = false; this.evoT = -1; this.yawV = 0; this.wyawV = 0;
    $('iHint').textContent = TOUCH ? 'Drag to turn' : 'Drag to turn · Scroll to zoom';
    $('inv').classList.remove('hidden'); $('inv').classList.remove('evolving'); $('evoBanner').classList.add('hidden');
    this.setTab(tab === 'weapon' ? 'weapon' : 'armor', true); this.dress();
  }
  close(quiet) {
    if (!this.on) return;
    if (this.fzT >= 0) this.endFuse(true);
    this.on = false; this.grp.visible = false; this.drag = null; this.busy = false; this.evoT = -1; this.fz = null; clearTimeout(this.cfT);
    $('evoBanner').classList.add('hidden'); $('inv').classList.add('hidden'); $('inv').classList.remove('evolving');
    this.stage.cam.clearViewOffset(); this.stage.cineCam = null; this.stage.post.fx.flash = 0;
    if (this.pv) { this.pv.reset(); this.pv.key = ''; }   // the video starts over next time
    if (!quiet) this.app.audio.ui('back');
  }
  bind() {
    const a = this.app;
    $('invBack').addEventListener('click', () => { this.close(); a.toLobby(); });
    $('iTabArmor').addEventListener('click', () => { if (this.tab !== 'armor') this.setTab('armor'); });
    $('iTabWeapon').addEventListener('click', () => { if (this.tab !== 'weapon') this.setTab('weapon'); });
    $('iSort').addEventListener('change', e => { this.sort = e.target.value; this.renderBag(); a.audio.ui('click'); });
    $('evoOk').addEventListener('click', () => this.endEvolve());
    $('iBest').addEventListener('click', () => this.equipBest());
    $('iFuse').addEventListener('click', () => this.openFuse());
    $('iSell').addEventListener('click', () => this.openSell());
    $('iAuto').addEventListener('click', () => this.openAuto());
    $('iSellGo').addEventListener('click', e => this.sellAct('smgo', e.currentTarget));
    // the mouse wheel scrolls the weapon row sideways
    $('iWList').addEventListener('wheel', e => { const L = e.currentTarget; if (L.scrollWidth <= L.clientWidth + 2 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; L.scrollLeft += e.deltaY; e.preventDefault(); }, { passive: false });
    // "See it in action": the card's live video jumps to the evolution you just got
    $('evoTry').addEventListener('click', () => { const sl = this.evoS; this.endEvolve(); this.evPick = sl; this.pvEvo = true; this.renderWCard(); const b = $('iPv'); if (b) b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    // drag on the 3D view turns the bean (armor) or the weapon (weapons), and it keeps spinning a little when you let go
    const cv = a.canvas;
    cv.addEventListener('pointerdown', e => { if (!this.on || this.busy) return; this.drag = { id: e.pointerId, lx: e.clientX, t: performance.now(), v: 0 }; if (this.tab === 'armor') { this.goal = false; this.yawV = 0; } else this.wyawV = 0; });
    addEventListener('pointermove', e => {
      const D = this.drag; if (!D || e.pointerId !== D.id) return;
      const now = performance.now(), sec = Math.max(8, now - D.t) / 1000, da = (e.clientX - D.lx) * 0.011; D.lx = e.clientX; D.t = now;
      if (this.tab === 'weapon') this.wyaw += da; else this.yaw += da;
      D.v = D.v * 0.5 + (da / sec) * 0.5;
    });
    const up = e => { const D = this.drag; if (!D || e.pointerId !== D.id) return; this.drag = null; const v = performance.now() - D.t > 120 ? 0 : clamp(D.v, -12, 12); if (this.tab === 'weapon') this.wyawV = v; else this.yawV = v; };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { if (this.on && !this.busy) this.zoom = clamp(this.zoom * (1 + e.deltaY * 0.0012), 0.72, 1.35); }, { passive: true });
    addEventListener('keydown', e => {
      if (!this.on || e.code !== 'Escape') return;
      if (!$('evoBanner').classList.contains('hidden')) this.endEvolve();
      else if (this.busy) return;
      else if (this.fz) this.act(this.fz.mode === 'prev' ? 'fzback' : 'fzclose');
      else if (this.sm || this.am) { this.sm = null; this.am = false; this.render(); this.app.audio.ui('back'); }
      else if (this.sel || this.slotF) this.select(0);
      else $('invBack').click();
    });
  }
  setTab(tab, quiet) {
    this.tab = tab; this.fz = null; this.sm = null; this.am = false;
    $('iTabArmor').classList.toggle('on', tab === 'armor'); $('iTabWeapon').classList.toggle('on', tab === 'weapon');
    $('iArmor').classList.toggle('hidden', tab !== 'armor'); $('iWeapon').classList.toggle('hidden', tab !== 'weapon');
    if (tab === 'weapon') { this.setView('weapon'); this.showWeapon(this.wsel); } else this.setView(this.slotF || 'full');
    this.render(); if (!quiet) this.app.audio.ui('click');
  }
  // the bean holds its weapon down at its side, trailing behind (its run pose), so it never covers the face or the armor
  holdWeapon(wid) { this.bean.setWeapon(wid); this.pose(); }
  // in the gloves view both hands come out to the sides, so you see both gloves
  pose() {
    const b = this.bean, W = b.W; if (!W) return;
    if (this.view === 'gloves') b.restPose = W.dual ? { az: -70, el: -12, r: 0.36, azL: 70, elL: -12, rL: 0.36 } : { az: -100, el: -6, r: 0.36, hx: 0, hy: 0, hz: 0 };
    else b.restPose = W.runPose || null;
  }
  setView(v) { this.view = v; this.pose(); this.goal = true; this.yawGoal = VIEWS[v].yaw; this.zoom = 1; this.yawV = 0; }
  // ---------- the panel ----------
  render() {
    const s = this.app.save;
    $('iCoins').textContent = s.coins.toLocaleString();
    const n = s.newCount; $('iNewA').textContent = n ? String(n) : '';
    const nb = s.betterCount, nf = this.readyCount(); $('iBestN').textContent = nb ? String(nb) : ''; $('iFuseN').textContent = nf ? String(nf) : '';
    $('iBest').classList.toggle('dim', !nb); $('iFuse').classList.toggle('on', !!this.fz);
    $('iSell').classList.toggle('on', !!this.sm); $('iAuto').classList.toggle('on', this.am); $('iAutoOn').textContent = s.autoAny ? 'ON' : '';
    if (this.tab === 'armor') { this.renderSlots(); this.renderCard(); this.renderBag(); } else { this.renderWList(); this.renderWCard(); }
    this.renderTry();
  }
  renderSlots() {
    const s = this.app.save, eq = s.equipped(), box = $('iSlots'); box.innerHTML = '';
    SLOTS.forEach((slot, i) => {
      const it = eq[i], b = document.createElement('button');
      b.className = 'islot' + (it ? ' has r' + it.rar : '') + (this.slotF === slot ? ' on' : '') + (this.popSlots && this.popSlots.includes(slot) ? ' pop' : '');
      if (it) b.style.cssText = rarStyle(it);
      b.innerHTML = (it ? thumbTag(it.set, slot, it.rar) : thumbTag('crystal', slot, 0)) + (it && it.lvl ? `<i class="lv">+${it.lvl}</i>` : '') + `<small>${SLOT_NAME[slot]}</small>`;
      b.title = it ? itemName(it) : 'Empty: ' + SLOT_NAME[slot];
      b.addEventListener('click', () => this.pickSlot(slot));
      box.appendChild(b);
    });
    this.popSlots = null;
  }
  // a worn slot: zoom in on it and show its piece (or the bag's pieces for it); a second tap zooms back out
  pickSlot(slot) {
    if (this.busy) return;
    const it = this.app.save.equipped()[SLOTS.indexOf(slot)]; this.fz = null; this.sm = null; this.am = false;
    if (this.slotF === slot && (!it || this.sel === it.id)) { this.slotF = null; this.sel = 0; this.filter = 'all'; this.setView('full'); }
    else { this.slotF = slot; this.sel = it ? it.id : 0; this.filter = slot; this.setView(slot); }
    this.dress(); this.render(); this.app.audio.ui('click');
  }
  select(id) {
    if (this.busy) return;
    const s = this.app.save, it = s.item(id);
    this.sel = it ? it.id : 0; this.fz = null; this.am = false;
    if (it) { s.seen(it.id); this.slotF = it.slot; this.setView(it.slot); }
    else { this.slotF = null; this.setView('full'); }
    this.dress(); this.render(); this.app.audio.ui('click');
  }
  // the bean wears what you wear, with the piece you picked in the bag tried on
  dress() {
    const s = this.app.save, eq = s.equipped().slice(), it = s.item(this.sel), pv = this.fz && this.fz.mode === 'prev' && this.fzPlan ? this.fzPlan.out : null;
    this.trying = pv || (it && !s.isWorn(it.id) ? it : null);
    if (this.trying) eq[SLOTS.indexOf(this.trying.slot)] = this.trying;
    dressBean(this.bean, looksOf(eq));
    this.renderTry();
  }
  renderTry() {
    const t = this.trying, el = $('iTry'), on = !!t && this.tab === 'armor';
    el.classList.toggle('hidden', !on);
    if (on) el.innerHTML = `${t.id ? 'Trying on' : 'After fusing'} <b style="color:${RARITY[t.rar].col}">${t.id ? '' : RARITY[t.rar].name + ' '}${esc(itemName(t))}</b>`;
  }
  renderCard() {
    const s = this.app.save, box = $('iCard'), it = s.item(this.sel);
    if (this.sm) { box.className = 'icard smcard'; box.removeAttribute('style'); box.innerHTML = this.sellHtml(); }
    else if (this.am) { box.className = 'icard amcard'; box.removeAttribute('style'); box.innerHTML = this.autoHtml(); }
    else if (this.fz) { box.className = 'icard fzcard'; box.removeAttribute('style'); box.innerHTML = this.fuseHtml(); }
    else if (!it) {
      box.className = 'icard'; box.removeAttribute('style');
      box.innerHTML = this.slotF ? this.emptyHtml(this.slotF) : this.totalsHtml();
    } else {
      box.className = 'icard item r' + it.rar; box.style.cssText = rarStyle(it);
      box.innerHTML = this.itemHtml(it);
    }
    for (const b of box.querySelectorAll('[data-a]')) b.addEventListener('click', () => this.act(b.dataset.a, b));
  }
  totalsHtml() {
    const eq = this.app.save.equipped(), { S, U, N } = armorTotals(eq), worn = eq.filter(Boolean).length;
    const stats = STAT_ORDER.map(k => `<div><span>${STAT_LABEL[k]}</span><b${S[k] ? '' : ' class="zero"'}>${S[k] ? fmtStat(k, S[k]) : '–'}</b></div>`).join('');
    const fx = SETS.filter(x => U[x] > 0).map(x => `<li style="--sc:${SET_COL[x]}"><b>${SET_INFO[x].eff}</b> ${esc(SET_INFO[x].effDesc(U[x]))}</li>`).join('');
    const sets = SETS.filter(x => N[x] > 0).map(x => { const I = SET_INFO[x]; return `<li style="--sc:${SET_COL[x]}"><b>${I.name} ${N[x]}/5</b> <span class="${N[x] >= 2 ? 'on' : 'off'}">2: ${esc(I.two)}</span> <span class="${N[x] >= 4 ? 'on' : 'off'}">4: ${esc(I.four)}</span></li>`; }).join('');
    return `<h3>Your armor <small>${worn}/5 pieces</small></h3><div class="tstats">${stats}</div>` +
      (fx ? `<h4>Effects</h4><ul class="tlist">${fx}</ul>` : '') + (sets ? `<h4>Sets</h4><ul class="tlist">${sets}</ul>` : '') +
      (worn ? '' : `<p class="tip">${this.app.save.armor.length ? 'Tap a piece in your bag to try it on, then equip it.' : 'Peas drop armor after every wave. Everything you find lands in your bag here.'}</p>`);
  }
  emptyHtml(slot) {
    const n = this.app.save.armor.filter(a => a.slot === slot).length;
    return `<button class="ix" data-a="close" title="Back">✕</button><h3>${SLOT_NAME[slot]} <small>empty</small></h3><p class="tip">${n ? `You have ${n} ${n > 1 ? 'pieces' : 'piece'} for this slot in your bag. Tap one to try it on.` : `No ${SLOT_NAME[slot].toLowerCase()} in your bag yet. Every dungeon drops its own armor set.`}</p>`;
  }
  itemHtml(it) {
    const s = this.app.save, R = RARITY[it.rar], I = SET_INFO[it.set], si = SLOTS.indexOf(it.slot), worn = s.isWorn(it.id), cur = s.equipped()[si];
    const st = itemStats(it), cs = worn ? null : cur ? itemStats(cur) : {};
    const rows = STAT_ORDER.filter(k => st[k] || (cs && cs[k])).map(k => {
      const v = st[k] || 0; let d = '';
      if (cs) { const dv = Math.round((v - (cs[k] || 0)) * 10) / 10; d = dv === 0 ? '<i class="eq">same</i>' : `<i class="${dv > 0 ? 'up' : 'dn'}">${dv > 0 ? '▲' : '▼'} ${absStat(k, dv)}</i>`; }
      return `<div class="srow"><span>${STAT_LABEL[k]}</span><b>${v ? fmtStat(k, v) : '–'}</b>${d}</div>`;
    }).join('');
    const vs = worn ? '' : `<small class="vs">${cur ? 'compared with your ' + esc(itemName(cur)) : 'your ' + SLOT_NAME[it.slot].toLowerCase() + ' slot is empty'}</small>`;
    const eff = effectText(it), n0 = armorTotals(s.equipped()).N[it.set], nWith = worn ? n0 : n0 + (cur && cur.set === it.set ? 0 : 1);
    const max = it.lvl >= MAX_LVL, cost = max ? 0 : upCost(it), can = !max && s.coins >= cost, P = s.fusePlan(it.id);
    const fuseB = !P ? '<button class="btn purple" disabled title="Legendary is the best there is">MAX RARITY</button>'
      : `<button class="btn purple" data-a="fuse"${P.ok ? '' : ` disabled title="You need ${P.need} ${RARITY[it.rar].name} ${SLOT_NAME[it.slot].toLowerCase()} pieces${s.armor.some(a => a !== it && s.isWorn(a.id) && a.slot === it.slot && a.rar === it.rar) ? ' (the one you wear only counts when you fuse that one)' : ''}"`}>FUSE <small>${P.have}/${P.need}</small></button>`;
    const nx = max ? '' : (() => { const b = itemStats(it, it.lvl + 1); return STAT_ORDER.filter(k => b[k]).map(k => `${STAT_LABEL[k]} ${fmtStat(k, st[k] || 0)} → <b>${fmtStat(k, b[k])}</b>`).join(' · '); })();
    return `<button class="ix" data-a="close" title="Back">✕</button>
      <div class="ihead">${thumbTag(it.set, it.slot, it.rar)}<div><em>${R.name} · ${SLOT_NAME[it.slot]}${worn ? ' · <span class="wtag">WORN</span>' : ''}</em><h2>${esc(itemName(it))}</h2><small>${I.name} set · Level ${it.lvl}/${MAX_LVL} · Quality ${Math.round(it.q * 100)}%</small></div></div>
      <div class="srows">${rows}</div>${vs}
      ${eff ? `<div class="ifx"><b>${esc(I.eff)}</b> ${esc(I.effDesc(EFF_U[it.rar]))}</div>` : '<div class="ifx dim">Rare, Epic and Legendary pieces also have a set effect.</div>'}
      <div class="iset" style="--sc:${SET_COL[it.set]}"><b>${I.name} set</b> from ${I.from} · ${worn ? 'you wear' : 'with this you wear'} ${nWith}/5<br><span class="${nWith >= 2 ? 'on' : 'off'}">2 pieces: ${esc(I.two)}</span><br><span class="${nWith >= 4 ? 'on' : 'off'}">4 pieces: ${esc(I.four)}</span></div>
      <div class="ibtns">
        ${worn ? '<button class="btn ghost" data-a="off">TAKE OFF</button>' : '<button class="btn green" data-a="wear">EQUIP</button>'}
        <button class="btn red" data-a="salvage"${worn ? ' disabled title="Take it off first"' : ''}>SELL <em class="coin"></em>${salvageValue(it).toLocaleString()}</button>
        <button class="btn orange" data-a="up"${can ? '' : ' disabled'}>${max ? 'MAX LEVEL' : `UPGRADE <em class="coin"></em>${cost.toLocaleString()}`}</button>
        ${fuseB}
      </div>
      <p class="upnext">${max ? 'Fully upgraded.' : `Level ${it.lvl} → ${it.lvl + 1}: ${nx}`}${!max && !can ? ` · <span class="need">${(cost - s.coins).toLocaleString()} more coins</span>` : ''}</p>`;
  }
  act(a, b) {
    if (this.busy) return;
    const s = this.app.save, it = s.item(this.sel), au = this.app.audio;
    if (a === 'close') { this.select(0); return; }
    if (a.startsWith('fz')) { this.fuseAct(a, b); return; }
    if (a.startsWith('sm')) { this.sellAct(a, b); return; }
    if (a.startsWith('am')) { this.autoAct(a, b); return; }
    if (!it) return;
    if (a === 'wear') { s.wear(it.id); this.app.gearChanged(); this.dress(); this.bean.play('cheer', { dur: 0.9 }); this.bean.say('happy', 1.2); this.fxRing(RARITY[it.rar].col); au.ui('equip', it.rar); }
    else if (a === 'off') { s.takeOff(it.slot); this.app.gearChanged(); this.dress(); au.ui('back'); }
    else if (a === 'up') {
      if (!s.upgradeArmor(it.id)) { au.ui('deny'); return; }
      if (s.isWorn(it.id)) this.app.gearChanged();
      this.upFx(it.slot, 'LV ' + it.lvl); au.ui('upgrade');
    } else if (a === 'fuse') {
      const P = s.fusePlan(it.id); if (!P || !P.ok) { au.ui('deny'); return; }
      this.fz = { mode: 'prev', id: it.id, from: 'item' }; this.fzPlan = P; this.slotF = it.slot; this.setView(it.slot); this.dress(); au.ui('click');
    } else if (a === 'salvage') {
      if ((it.rar >= 3 || it.lvl > 0) && !b.classList.contains('confirm')) { b.classList.add('confirm'); b.textContent = 'SURE? TAP AGAIN'; clearTimeout(this.cfT); this.cfT = setTimeout(() => { if (this.on) this.renderCard(); }, 2500); return; }
      const v = s.salvage(it.id); if (!v) { au.ui('deny'); return; }
      this.sel = 0; this.dress(); this.coinsFx(v); au.ui('salvage');
    }
    this.render();
  }
  renderBag() {
    const s = this.app.save, box = $('iBag'), fb = $('iFilter');
    fb.innerHTML = ['all', ...SLOTS].map(f => `<button data-f="${f}" class="${this.filter === f ? 'on' : ''}">${f === 'all' ? 'All' : SLOT_NAME[f]}</button>`).join('');
    for (const b of fb.children) b.addEventListener('click', () => { this.filter = b.dataset.f; this.renderBag(); this.app.audio.ui('click'); });
    $('iSort').value = this.sort;
    const by = { rarity: (a, b) => b.rar - a.rar || score(b) - score(a), power: (a, b) => score(b) - score(a), newest: (a, b) => b.t - a.t || b.id - a.id,
      set: (a, b) => SETS.indexOf(a.set) - SETS.indexOf(b.set) || SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot) || b.rar - a.rar, slot: (a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot) || b.rar - a.rar }[this.sort] || ((a, b) => b.rar - a.rar);
    const L = s.armor.filter(it => this.filter === 'all' || it.slot === this.filter).sort(by), cnt = this.fuseCounts();
    $('iBagN').textContent = `${s.armor.length}/${BAG}`;
    const auto = this.am ? new Set(s.autoMatches().map(a => a.id)) : null, sm = this.sm;
    box.innerHTML = L.length
      ? L.map(it => `<button class="iitem r${it.rar}${it.id === this.sel ? ' sel' : ''}${sm && sm.has(it.id) ? ' pick' : ''}${sm && s.isWorn(it.id) ? ' lock' : ''}" data-id="${it.id}" style="${rarStyle(it)}" title="${esc(RARITY[it.rar].name + ' ' + itemName(it))}">${thumbTag(it.set, it.slot, it.rar)}${it.lvl ? `<i class="lv">+${it.lvl}</i>` : ''}${it.n ? '<i class="new"></i>' : ''}${s.isWorn(it.id) ? '<i class="worn">ON</i>' : ''}${it.rar < 4 && cnt[it.slot + it.rar] >= FUSE_N[it.rar] ? '<i class="fz" title="Can be fused"></i>' : ''}${auto && auto.has(it.id) ? '<i class="aso"></i>' : ''}</button>`).join('')
      : `<p class="empty">${s.armor.length ? `No ${SLOT_NAME[this.filter].toLowerCase()} in your bag yet.` : 'Your bag is empty. Peas drop armor after every wave: go and play!'}</p>`;
    for (const b of box.querySelectorAll('.iitem')) b.addEventListener('click', () => this.sm ? this.togglePick(+b.dataset.id) : this.select(+b.dataset.id));
    this.renderBar();
  }
  // ---------- equip best: your strongest piece for every slot ----------
  equipBest() {
    if (this.busy) return;
    const a = this.app, s = a.save, ch = s.equipBest(), fx = this.stage.fx;
    if (!ch.length) {
      a.audio.ui('deny'); const b = $('iBest'); b.classList.remove('deny'); void b.offsetWidth; b.classList.add('deny');
      fx.num(BX, 1.45, BZ + 0.5, s.armor.length ? 'Already your best!' : 'Your bag is empty', 'lvup'); return;
    }
    a.gearChanged(); this.fz = null; this.sel = 0; this.slotF = null; this.filter = 'all'; this.setView('full'); this.dress();
    const top = ch.reduce((b, it) => it.rar > b.rar ? it : b);
    this.bean.play('cheer', { dur: 0.9 }); this.bean.say('happy', 1.2); this.fxRing(RARITY[top.rar].col); a.audio.ui('equip', top.rar);
    for (const it of ch) { const y = VIEWS[it.slot].y; fx.burst('sparks', BX, y, BZ + 0.35, { cols: ['#ffffff', RARITY[it.rar].col, RARITY[it.rar].col], n: 10 }); }
    fx.num(BX, 1.45, BZ + 0.5, ch.length === 1 ? '1 better piece!' : ch.length + ' better pieces!', 'lvup');
    this.popSlots = ch.map(it => it.slot); this.render();
  }
  // ---------- sell many: pick pieces in the bag (or a whole group) and sell them together ----------
  openSell() {
    if (this.busy) return;
    if (this.sm) { this.sm = null; this.render(); this.app.audio.ui('back'); return; }
    this.sm = new Set(); this.am = false; this.fz = null; this.sel = 0; this.slotF = null; this.setView('full'); this.dress(); this.render(); this.app.audio.ui('click');
  }
  togglePick(id) {
    const s = this.app.save, it = s.item(id); if (!it || !this.sm) return;
    if (s.isWorn(id)) { this.app.audio.ui('deny'); return; }
    if (this.sm.has(id)) this.sm.delete(id); else { this.sm.add(id); s.seen(id); }
    this.app.audio.ui('click'); this.renderCard(); this.renderBag();
  }
  // what a group chip picks: one rarity, or everything weaker than what you wear (never worn or upgraded pieces)
  pickGroup(g) { const s = this.app.save; return s.armor.filter(a => !s.isWorn(a.id) && !a.lvl && (g === 'weak' ? !s.beatsWorn(a) : a.rar === +g)); }
  sellSum() { const s = this.app.save; let n = 0, v = 0, big = 0; for (const id of this.sm || []) { const it = s.item(id); if (it && !s.isWorn(id)) { n++; v += salvageValue(it); if (it.rar >= 3 || it.lvl) big++; } } return { n, v, big }; }
  sellHtml() {
    const S = this.sellSum(), G = [...RARITY.map((R, r) => ({ g: String(r), name: R.name, col: R.col })), { g: 'weak', name: 'Weaker than what you wear', col: '#ffffff' }];
    const chips = G.map(c => { const L = this.pickGroup(c.g), all = L.length && L.every(a => this.sm.has(a.id)); return `<button class="chip2${all ? ' on' : ''}" data-a="smg" data-g="${c.g}" style="--cc:${c.col}"${L.length ? '' : ' disabled'}>${c.name} <i>${L.length}</i></button>`; }).join('');
    return `<button class="ix" data-a="smclose" title="Done">✕</button><h3>Sell armor <small>${S.n ? S.n + ' picked' : 'pick pieces in your bag'}</small></h3>
      <p class="tip">Tap pieces in your bag below to pick them, or pick a whole group:</p><div class="smchips">${chips}</div>
      <p class="tip">Pieces you wear can't be sold. Groups skip upgraded pieces (tap those to pick them).</p>`;
  }
  sellAct(a, b) {
    const s = this.app.save, au = this.app.audio;
    if (a === 'smclose') { this.sm = null; au.ui('back'); }
    else if (a === 'smg') { if (!this.sm) return; const L = this.pickGroup(b.dataset.g), all = L.every(x => this.sm.has(x.id)); for (const x of L) { if (all) this.sm.delete(x.id); else { this.sm.add(x.id); s.seen(x.id); } } au.ui('click'); }
    else if (a === 'smgo') {
      if (!this.sm) return; const S = this.sellSum(); if (!S.n) { au.ui('deny'); return; }
      if (S.big && !b.classList.contains('confirm')) { b.classList.add('confirm'); b.textContent = 'SURE? TAP AGAIN'; clearTimeout(this.cfT); this.cfT = setTimeout(() => { if (this.on) this.renderBar(); }, 2500); return; }
      const r = s.sellMany([...this.sm]); this.sm.clear();
      if (r.n) { this.coinsFx(r.v); au.ui('salvage'); this.stage.fx.num(BX, 2, BZ + 0.5, `Sold ${r.n} ${r.n > 1 ? 'pieces' : 'piece'}!`, 'lvup'); }
    }
    this.render();
  }
  // the bar at the bottom of the panel while you pick: how many, how much, SELL
  renderBar() {
    const bar = $('iSellBar'), on = !!this.sm && this.tab === 'armor'; bar.classList.toggle('hidden', !on); if (!on) return;
    const S = this.sellSum(), go = $('iSellGo');
    $('iSellTxt').innerHTML = S.n ? `<b>${S.n}</b> picked<em class="coin"></em><b>${S.v.toLocaleString()}</b>` : 'Tap pieces to pick them';
    go.classList.remove('confirm'); go.disabled = !S.n; go.textContent = S.n ? `SELL ${S.n}` : 'SELL';
  }
  // ---------- auto-sell: which new pieces are sold the moment you find them ----------
  openAuto() {
    if (this.busy) return;
    if (this.am) { this.am = false; this.render(); this.app.audio.ui('back'); return; }
    this.am = true; this.sm = null; this.fz = null; this.sel = 0; this.slotF = null; this.setView('full'); this.dress(); this.render(); this.app.audio.ui('click');
  }
  autoHtml() {
    const s = this.app.save, M = s.autoMatches(), v = M.reduce((t, a) => t + salvageValue(a), 0);
    const head = SLOTS.map(sl => `<th><button data-a="amcol" data-s="${sl}" title="Every ${SLOT_NAME[sl].toLowerCase()}">${SLOT_NAME[sl]}</button></th>`).join('');
    const rows = RARITY.map((R, r) => `<tr><th><button data-a="amrow" data-r="${r}" style="color:${R.col}" title="Every ${R.name} piece">${R.name}</button></th>${SLOTS.map(sl => `<td><button class="amc${s.autoOn(r, sl) ? ' on' : ''}" data-a="amcell" data-r="${r}" data-s="${sl}" style="--cc:${R.col}" title="${R.name} ${SLOT_NAME[sl].toLowerCase()}"></button></td>`).join('')}</tr>`).join('');
    return `<button class="ix" data-a="amclose" title="Done">✕</button><h3>Auto-sell <small>${s.autoAny ? 'on' : 'off'}</small></h3>
      <p class="tip">Tick what you don't need. New armor you tick is sold for coins the moment you find it.</p>
      <table class="amgrid"><tr><th></th>${head}</tr>${rows}</table>
      <label class="amkeep"><input type="checkbox" data-a="amkeep"${s.d.asKeep ? ' checked' : ''}> Keep pieces that are better than what you wear</label>
      <div class="ibtns"><button class="btn red wide" data-a="amnow"${M.length ? '' : ' disabled'}>${M.length ? `SELL ${M.length} IN YOUR BAG NOW <em class="coin"></em>${v.toLocaleString()}` : 'NOTHING IN YOUR BAG TO SELL'}</button></div>
      <p class="tip">${M.length ? 'The pieces with a gold coin in your bag are the ones it sells. ' : ''}Pieces you wear and upgraded pieces are never sold.</p>`;
  }
  autoAct(a, b) {
    const s = this.app.save, au = this.app.audio;
    if (a === 'amclose') { this.am = false; au.ui('back'); }
    else if (a === 'amcell') { const r = +b.dataset.r, sl = b.dataset.s; s.setAuto(r, sl, !s.autoOn(r, sl)); au.ui('click'); }
    else if (a === 'amrow') { const r = +b.dataset.r, on = !SLOTS.every(sl => s.autoOn(r, sl)); for (const sl of SLOTS) s.setAuto(r, sl, on); au.ui('click'); }
    else if (a === 'amcol') { const sl = b.dataset.s, on = !RARITY.every((_, r) => s.autoOn(r, sl)); RARITY.forEach((_, r) => s.setAuto(r, sl, on)); au.ui('click'); }
    else if (a === 'amkeep') { s.d.asKeep = !!b.checked; s.write(); au.ui('click'); }
    else if (a === 'amnow') {
      const M = s.autoMatches(); if (!M.length) { au.ui('deny'); return; }
      if (M.some(x => x.rar >= 3) && !b.classList.contains('confirm')) { b.classList.add('confirm'); b.textContent = 'SURE? TAP AGAIN'; clearTimeout(this.cfT); this.cfT = setTimeout(() => { if (this.on) this.renderCard(); }, 2500); return; }
      const r = s.sellMany(M.map(x => x.id)); if (r.n) { this.coinsFx(r.v); au.ui('salvage'); this.stage.fx.num(BX, 2, BZ + 0.5, `Sold ${r.n} ${r.n > 1 ? 'pieces' : 'piece'}!`, 'lvup'); }
    }
    this.render();
  }
  // ---------- fusion ----------
  fuseCounts() { const c = {}; for (const a of this.app.save.armor) c[a.slot + a.rar] = (c[a.slot + a.rar] || 0) + 1; return c; }
  readyCount() { const c = this.fuseCounts(); let n = 0; for (const slot of SLOTS) for (let r = 0; r < 4; r++) if ((c[slot + r] || 0) >= FUSE_N[r]) n++; return n; }
  openFuse() {
    if (this.busy) return;
    if (this.fz && this.fz.mode === 'list') { this.fuseAct('fzclose'); return; }
    this.fz = { mode: 'list' }; this.sm = null; this.am = false; this.fzPlan = null; this.sel = 0; this.slotF = null; this.setView('full'); this.dress(); this.render(); this.app.audio.ui('click');
  }
  fuseAct(a, b) {
    const s = this.app.save, au = this.app.audio, F = this.fz;
    if (a === 'fzclose') { this.fz = null; this.fzPlan = null; this.slotF = null; this.setView('full'); this.dress(); au.ui('back'); }
    else if (a === 'fzback') {
      if (F && F.mode === 'prev' && F.from === 'item' && s.item(F.id)) { const id = F.id; this.fz = null; this.fzPlan = null; this.sel = id; this.slotF = s.item(id).slot; this.dress(); au.ui('back'); }
      else if (F && F.mode !== 'list') { this.fz = { mode: 'list' }; this.fzPlan = null; this.slotF = null; this.setView('full'); this.dress(); au.ui('back'); }
      else { this.fuseAct('fzclose'); return; }
    } else if (a === 'fzpick') {
      const [slot, r] = b.dataset.k.split('|'), P = s.fuseGroupPlan(slot, +r); if (!P || !P.ok) { au.ui('deny'); return; }
      this.fz = { mode: 'prev', id: P.base.id, from: 'list' }; this.fzPlan = P; this.slotF = slot; this.setView(slot); this.dress(); au.ui('click');
    } else if (a === 'fzgo') {
      const P = F && s.fusePlan(F.id); if (!P || !P.ok) { au.ui('deny'); return; }
      const used = [P.base, ...P.use], wasWorn = s.isWorn(P.base.id), look0 = looksOf(s.equipped()), x = s.fuse(F.id); if (!x) { au.ui('deny'); return; }
      if (wasWorn) this.app.gearChanged();
      this.startFuse(used, [x], look0); return;
    } else if (a === 'fzall') {
      if (!b.classList.contains('confirm')) { b.classList.add('confirm'); b.innerHTML = 'SURE? TAP AGAIN'; clearTimeout(this.cfT); this.cfT = setTimeout(() => { if (this.on && this.fz) this.renderCard(); }, 2500); return; }
      const worn0 = s.d.eq.join(), look0 = looksOf(s.equipped()), R = s.fuseAll(); if (!R.n) { au.ui('deny'); return; }
      if (s.d.eq.join() !== worn0) this.app.gearChanged();
      this.startFuse(R.gone, R.made, look0); return;
    } else if (a === 'fzpiece') { this.select(+b.dataset.id); return; }
    this.render();
  }
  fuseHtml() { const m = this.fz.mode; return m === 'list' ? this.fuseListHtml() : m === 'prev' ? this.fusePrevHtml() : this.fuseDoneHtml(); }
  fuseListHtml() {
    const s = this.app.save, c = this.fuseCounts(), R4 = [0, 1, 2, 3];
    const head = R4.map(r => `<b style="color:${RARITY[r].col}">${RARITY[r].name}</b>`).join('');
    const rows = SLOTS.map(slot => `<span>${SLOT_NAME[slot]}</span>` + R4.map(r => { const n = c[slot + r] || 0, ok = n >= FUSE_N[r]; return `<button class="fzc${ok ? ' ok' : ''}" data-a="fzpick" data-k="${slot}|${r}" style="--rc:${RARITY[r].col}"${ok ? '' : ' disabled'}>${n}<small>/${FUSE_N[r]}</small></button>`; }).join('')).join('');
    const D = s.fuseAll(true), byR = [0, 0, 0, 0, 0]; for (const x of D.made) byR[x.rar]++;
    const madeTxt = byR.map((k, r) => k ? `<b style="color:${RARITY[r].col}">${k} ${RARITY[r].name}</b>` : '').filter(Boolean).join(', ');
    return `<button class="ix" data-a="fzclose" title="Back">✕</button><h3>Fusion <small>same slot · any set</small></h3>
      <p class="fzrule">${R4.map(r => `<span><b style="color:${RARITY[r].col}">${FUSE_N[r]} ${RARITY[r].name}</b> → <b style="color:${RARITY[r + 1].col}">1 ${RARITY[r + 1].name}</b></span>`).join('')}</p>
      <div class="fzgrid"><span></span>${head}${rows}</div>
      <div class="ibtns"><button class="btn purple wide" data-a="fzall"${D.n ? '' : ' disabled'}>${D.n ? `FUSE ALL <small>${D.gone.length} → ${D.made.length}</small>` : 'NOTHING TO FUSE YET'}</button></div>
      <p class="upnext">${D.n ? `Fuse all turns ${D.gone.length} pieces into ${madeTxt}.<br>` : ''}Tap a glowing box to see what you get. The new piece keeps the set of your best piece (or the one you wear), the highest level and the best quality.</p>`;
  }
  fusePrevHtml() {
    const s = this.app.save, P = this.fzPlan; if (!P) return '';
    const b = P.base, o = P.out, R0 = RARITY[b.rar], R1 = RARITY[o.rar], I = SET_INFO[o.set], st0 = itemStats(b), st1 = itemStats(o);
    const rows = STAT_ORDER.filter(k => st0[k] || st1[k]).map(k => {
      const v0 = st0[k] || 0, v1 = st1[k] || 0, dv = Math.round((v1 - v0) * 10) / 10;
      return `<div class="srow"><span>${STAT_LABEL[k]}</span><b>${v0 ? fmtStat(k, v0) : '–'} → ${fmtStat(k, v1)}</b>${dv > 0 ? `<i class="up">▲ ${absStat(k, dv)}</i>` : '<i class="eq">same</i>'}</div>`;
    }).join('');
    const pic = (it, cls, extra = '') => `<span class="${cls} r${it.rar}" style="${rarStyle(it)}">${thumbTag(it.set, it.slot, it.rar)}${it.lvl ? `<i class="lv">+${it.lvl}</i>` : ''}${extra}</span>`;
    const ins = [b, ...P.use].map((it, i) => pic(it, 'fzin', i === 0 ? '<i class="base">BASE</i>' : '')).join('');
    const gain = o.rar === 1 ? `New: the ${I.name} set's own stat, <b>${STAT_LABEL[I.stat]}</b>.`
      : o.rar === 2 ? `New: the set effect <b>${esc(I.eff)}</b>: ${esc(I.effDesc(EFF_U[2]))}.`
      : `Stronger <b>${esc(I.eff)}</b>: ${esc(I.effDesc(EFF_U[o.rar]))} (was ${esc(I.effDesc(EFF_U[b.rar]))}).`;
    const keep = `Keeps the ${I.name} set${o.lvl ? `, level ${o.lvl}` : ''} and ${Math.round(o.q * 100)}% quality.` + (s.isWorn(b.id) ? ' You wear it, so the new piece goes straight on.' : '');
    const warn = P.lost ? `<p class="fzwarn">${P.lost} upgraded piece${P.lost > 1 ? 's are' : ' is'} used up: only the highest level (+${o.lvl}) is kept.</p>` : '';
    return `<button class="ix" data-a="fzback" title="Back">✕</button><h3>Fuse <small>${P.need} × ${R0.name} ${SLOT_NAME[b.slot]}</small></h3>
      <div class="fzrow"><div class="fzins">${ins}</div><i class="fzarrow">➜</i>${pic(o, 'fzout')}</div>
      <div class="fzname" style="--rc:${R1.col}"><em>${R1.name} · ${SLOT_NAME[o.slot]}</em><b>${esc(itemName(o))}</b></div>
      <div class="srows">${rows}</div>
      <div class="ifx" style="--rc:${R1.col}">${gain}</div>
      <p class="upnext">${keep}</p>${warn}
      <div class="ibtns"><button class="btn purple wide" data-a="fzgo">FUSE!</button></div>`;
  }
  fuseDoneHtml() {
    const s = this.app.save, L = this.fz.ids.map(id => s.item(id)).filter(Boolean).sort((a, b) => b.rar - a.rar || SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot));
    return `<button class="ix" data-a="fzclose" title="Back">✕</button><h3>Fused! <small>${this.fz.used} pieces → ${L.length}</small></h3>
      <div class="fzdone">${L.map(it => `<button class="iitem r${it.rar}" data-a="fzpiece" data-id="${it.id}" style="${rarStyle(it)}" title="${esc(RARITY[it.rar].name + ' ' + itemName(it))}">${thumbTag(it.set, it.slot, it.rar)}${it.lvl ? `<i class="lv">+${it.lvl}</i>` : ''}${s.isWorn(it.id) ? '<i class="worn">ON</i>' : ''}</button>`).join('')}</div>
      <p class="upnext">Your new pieces are in your bag. Tap one to look at it${s.betterCount ? ', or press <b>EQUIP BEST</b>' : ''}.</p>`;
  }
  // the pieces as little 3D pictures that whirl around the bean, melt together in a flash, and the new piece pops out
  spriteTex(set, slot, rar) {
    const k = set + slot + rar; if (this.texs.has(k)) return this.texs.get(k);
    const url = armorThumb(set, slot, rar, 128); let t = null;
    if (url) { t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; }
    this.texs.set(k, t); return t;
  }
  sprite(it) {
    const map = this.spriteTex(it.set, it.slot, it.rar), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: map ? '#ffffff' : RARITY[it.rar].col, transparent: true, depthWrite: false }));
    fxLayer(sp); sp.scale.setScalar(0.001); sp.renderOrder = 5; this.grp.add(sp); return sp;
  }
  // look0: what the bean wore before, so the new piece only shows up on it when it flies on
  startFuse(used, made, look0) {
    const top = made.reduce((b, it) => !b || it.rar > b.rar ? it : b, null), n = Math.min(used.length, 14);
    this.busy = true; this.drag = null; this.fzT = 0; this.fzMade = made; this.fzTop = top; this.fzUsed = used.length; this.fz = null; this.fzPlan = null;
    this.sel = 0; this.slotF = null; this.setView('fuse'); this.yawGoal = VIEWS.fuse.yaw;
    this.fzS = used.slice(0, n).map((it, i) => ({ sp: this.sprite(it), a: i / n * TAU, col: RARITY[it.rar].col, y: rand(-0.25, 0.25) }));
    this.fzOut = this.sprite(top);
    this.trying = null; if (look0) dressBean(this.bean, look0);
    $('inv').classList.add('evolving'); this.render(); this.app.audio.ui('fuse', top.rar);
  }
  stepFuse(dt) {
    const t0 = this.fzT, t = this.fzT += dt, at = k => t0 < k && t >= k, fx = this.stage.fx, top = this.fzTop, col = RARITY[top.rar].col, cols = ['#ffffff', col, col];
    // 0 – 1 s: the pieces appear around the bean, whirl faster and faster and spiral in
    if (t < 1) {
      const k = clamp((t - 0.2) / 0.8, 0, 1), e = k * k * (3 - 2 * k), r = 1.3 * (1 - e) + 0.04, spin = 1.2 * t + 7 * t * t;
      for (const S of this.fzS) {
        const a = S.a + spin, sc = Math.min(1, t / 0.2) * (0.52 - 0.3 * e);
        S.sp.position.set(FZ_AT.x + Math.cos(a) * r, FZ_AT.y + S.y * (1 - e) + Math.sin(a * 2 + t * 3) * 0.06 * (1 - e), FZ_AT.z + Math.sin(a) * r * 0.75);
        S.sp.scale.setScalar(Math.max(0.001, sc));
        if (Math.random() < 0.7) fx.spawn({ x: S.sp.position.x, y: S.sp.position.y, z: S.sp.position.z, vx: 0, vy: rand(0, 0.3), vz: 0, life: 0.35, s0: 0.12, s1: 0.02, col: S.col, f: 2, add: true });
      }
    }
    if (at(0.05)) fx.ring({ x: FZ_AT.x, z: BZ, r0: 2.2, r1: 0.3, dur: 1, cols: ['#ffffff', ...this.fzS.slice(0, 2).map(S => S.col)] });
    // 1 s: they melt together in a flash, and the new piece pops out
    if (at(1)) {
      for (const S of this.fzS) S.sp.visible = false;
      this.stage.post.fx.flashCol.set(col); this.flashK = 0.3 + 0.06 * top.rar;
      fx.burst('sparks', FZ_AT.x, FZ_AT.y, FZ_AT.z, { cols, n: 26 + top.rar * 8, scale: 1.3 }); fx.burst('magic', FZ_AT.x, FZ_AT.y, FZ_AT.z, { cols, n: 18 + top.rar * 6, scale: 1.3 });
      fx.ring({ x: BX, z: BZ, r0: 0.3, r1: 2.6 + top.rar * 0.4, dur: 0.6, cols }); fx.light({ x: FZ_AT.x, y: FZ_AT.y, z: FZ_AT.z + 0.4, col, i: 6 + top.rar * 1.5, d: 8, dur: 0.6 });
      if (top.rar >= 3) fx.pillar({ x: BX, z: BZ, r: 0.7, h: 6, dur: 1.1, col, rim: '#ffffff' });
      this.stage.shake(0.2 + 0.06 * top.rar); this.bean.play('cheer', { dur: 1 }); this.bean.say('joy', 1.6);
      fx.num(FZ_AT.x, FZ_AT.y + 0.45, FZ_AT.z, (this.fzMade.length > 1 ? this.fzMade.length + ' new pieces' : RARITY[top.rar].name + '!'), 'rar r' + top.rar);
    }
    const O = this.fzOut;
    if (t >= 1 && t < 1.6) { const k = (t - 1) / 0.6, pop = k < 0.35 ? k / 0.35 * 1.15 : 1.15 - 0.15 * Math.min(1, (k - 0.35) / 0.3); O.scale.setScalar(0.85 * pop); O.position.set(FZ_AT.x, FZ_AT.y + 0.25 * k, FZ_AT.z + 0.1);
      if (Math.random() < 0.8) { const a = rand(0, TAU); fx.spawn({ x: O.position.x + Math.cos(a) * 0.45, y: O.position.y + rand(-0.3, 0.3), z: O.position.z + Math.sin(a) * 0.2, vx: 0, vy: rand(0.2, 0.6), vz: 0, life: 0.5, s0: 0.1, s1: 0.02, col: Math.random() < 0.5 ? '#ffffff' : col, f: 2, add: true }); } }
    // 1.6 s: the new piece flies onto the bean (worn or tried on)
    if (at(1.6)) { const x = top; if (this.fzMade.length === 1) { this.sel = x.id; } this.dress(); fx.burst('magic', BX, VIEWS[x.slot].y, BZ + 0.3, { cols, n: 12 }); this.app.audio.ui('equip', x.rar); }
    if (t >= 1.6 && t < 1.9) { const k = (t - 1.6) / 0.3, y = VIEWS[top.slot].y; O.scale.setScalar(Math.max(0.001, 0.85 * (1 - k))); O.position.set(FZ_AT.x, lerp(FZ_AT.y + 0.25, y, k), FZ_AT.z + 0.1 - 0.1 * k); }
    if (t >= 1.95) this.endFuse();
  }
  endFuse(quiet) {
    for (const S of this.fzS) { this.grp.remove(S.sp); S.sp.material.dispose(); }
    if (this.fzOut) { this.grp.remove(this.fzOut); this.fzOut.material.dispose(); }
    this.fzS = []; this.fzOut = null; this.fzT = -1; this.busy = false; $('inv').classList.remove('evolving');
    if (quiet || !this.on) return;
    const made = this.fzMade || [];
    if (made.length === 1) { const x = made[0]; this.sel = x.id; this.slotF = x.slot; this.setView(x.slot); }
    else { this.fz = { mode: 'done', ids: made.map(x => x.id), used: this.fzUsed }; this.sel = 0; this.slotF = null; this.setView('full'); }
    this.dress(); this.render();
    const c = $('iCard'); c.classList.remove('fresh'); void c.offsetWidth; c.classList.add('fresh');
  }
  // ---------- weapons ----------
  renderWList() {
    const s = this.app.save, box = $('iWList'), sl = box.scrollLeft; box.innerHTML = '';
    for (const id of WEAPON_ORDER) {
      if (!s.owns(id)) continue;
      const W = WEAPONS[id], lv = s.wlvl(id), b = document.createElement('button');
      b.className = 'wcard own' + (this.wsel === id ? ' on' : ''); b.style.setProperty('--c1', W.col[1]); b.style.setProperty('--c2', W.col[2]);
      b.innerHTML = `<i class="sw"></i><b>${esc(W.name)}</b><small>${this.app.me.wid === id ? 'EQUIPPED' : esc(W.tier)}</small><span class="lv${evoCount(lv) ? ' evo ev' + topEvo(lv) : ''}">Lv ${lv}</span>`;
      b.addEventListener('click', () => { if (this.busy || this.wsel === id) return; this.wsel = id; this.evPick = null; this.pvEvo = true; this.showWeapon(id); this.wyawV = 7; this.renderWList(); this.renderWCard(); this.app.audio.ui('click'); });
      box.appendChild(b);
    }
    // one row that scrolls sideways: keep where it was, and keep the weapon you picked in view
    box.scrollLeft = sl; const on = box.querySelector('.on');
    if (on && box.clientWidth) { const l = on.offsetLeft, r = l + on.offsetWidth; if (l < box.scrollLeft) box.scrollLeft = l - 3; else if (r > box.scrollLeft + box.clientWidth) box.scrollLeft = r - box.clientWidth + 3; }
    const more = WEAPON_ORDER.filter(id => !s.owns(id)).length;
    $('iWMore').innerHTML = more ? `${more} more weapon${more > 1 ? 's' : ''} in the <button class="link" id="iToShop">Shop</button>` : 'You own every weapon!';
    const ts = $('iToShop'); if (ts) ts.addEventListener('click', () => this.app.openShop());
  }
  // which evolution the card shows: the one you picked, else the next one you will get (V once they are all done)
  evSlot(lv) { return this.evPick || nextEvo(lv) || 'V'; }
  // the weapon card: the level track (20 steps, an evolution every fifth), upgrade, and the evolution section with a
  // tab per evolution (E 5, R 10, T 15, V 20), what it does and a live video of it, normal or evolved
  renderWCard() {
    const s = this.app.save, id = this.wsel, W = WEAPONS[id], lv = s.wlvl(id), eq = this.app.me.wid === id;
    const max = lv >= WMAX, cost = max ? 0 : wUpCost(id, lv), can = !max && s.coins >= cost, nev = evoCount(lv);
    const d0 = Math.round(W.dmg * wDmgK(lv)), d1 = Math.round(W.dmg * wDmgK(lv + 1));
    const slot = this.evSlot(lv), { aid, def, ev } = abilOf(id, slot), EI = (slot !== 'V' && evoDef(aid)) || def, done = evoAt(lv, slot), at = EVO_AT[slot], left = at - lv, nx = nextEvo(lv);
    const track = Array.from({ length: WMAX }, (_, k) => { const L = k + 1, m = MS[L]; return `<i class="${L <= lv ? 'on' : ''}${m ? ' ms ev' + m : ''}${L === lv + 1 ? ' nx' : ''}" title="Level ${L}${m ? ': ' + m + ' ' + VERB[m] : ''}">${m ? `<b>${m}</b>` : ''}</i>`; }).join('');
    const tabs = SLOTS4.map(x => { const ok = evoAt(lv, x); return `<button class="evtab ev${x}${ok ? ' done' : ''}${x === slot ? ' on' : ''}" data-ev="${x}" title="${esc(abilOf(id, x).ev.name)}"><b>${x}</b><small>${ok ? '✓' : 'Lv ' + EVO_AT[x]}</small></button>`; }).join('');
    const head = done ? `${slot} · ${TIERS[slot].name.toUpperCase()}` : slot === nx ? `NEXT EVOLUTION · LEVEL ${at}` : `${slot} · LEVEL ${at}`;
    const sub = done ? `${slot} · ${SHOUT[slot]} AT LEVEL ${at}` : `${slot} ${VERB[slot]} at level ${at}${left > 0 ? ` · ${left} level${left > 1 ? 's' : ''} to go` : ''}`;
    const nxS = MS[lv + 1], next = max ? 'Fully upgraded: all four abilities are evolved!'
      : nxS ? `<b class="evc ev${nxS}">Level ${lv + 1}: your ${nxS} ${VERB[nxS]} into ${esc(abilOf(id, nxS).ev.name)}!</b>`
      : `Level ${lv + 1}: damage ${d0} → <b>${d1}</b>${nx ? ` · ${EVO_AT[nx] - lv} levels to ${nx}` : ''}`;
    $('iWCard').innerHTML = `
      <div class="whead"><div><h2 style="--c1:${W.col[1]}">${esc(W.name)}</h2><small class="wsub">${esc(W.tier)} · Level ${lv}/${WMAX}${eq ? ' · <span class="eqtag">EQUIPPED</span>' : ''}</small></div>
        <div class="wdmg"><span>Damage</span><b>${d0}</b><small>+${Math.round((wDmgK(lv) - 1) * 100)}% · ${nev}/4 evolved</small></div></div>
      <div class="lvtrack">${track}</div>
      <div class="ibtns">
        <button class="btn orange wide" id="iWUp"${can ? '' : ' disabled'}>${max ? 'MAX LEVEL' : `UPGRADE <em class="coin"></em>${cost.toLocaleString()}`}</button>
        ${eq ? '' : '<button class="btn green" id="iWUse">USE IT</button>'}
      </div>
      <p class="upnext">${next}${!max && !can ? ` · <span class="need">${(cost - s.coins).toLocaleString()} more coins</span>` : ''}</p>
      <div class="evsec ev${slot}${done ? ' done' : ''}">
        <div class="evhead"><span>${head}</span><div class="evtabs">${tabs}</div></div>
        <div class="etile"><img src="${icon(EI.icon[0], EI.icon[1] || EI.elem, 96)}" alt=""><div><em>${sub}</em><b>${done ? esc(ev.name) : `${esc(def.name)} <span class="arrow">➜</span> ${esc(ev.name)}`}</b><p>${esc(ev.desc)} Also ${tierPerks(slot)}.</p></div></div>
        <div class="pvbox" id="iPv"><div class="pvtop"><span class="pvlive">LIVE</span><span class="pvname" id="iPvName"></span></div>
          <div class="pvbar"><div class="pvseg"><button data-pv="0">NORMAL</button><button data-pv="1">${SHOUT[slot]}</button></div><button class="pvic" data-pv="snd" title="Sound on / off"></button><button class="pvic" data-pv="re" title="Play it again">${SVG.re}</button></div></div>
      </div>`;
    $('iWUp').addEventListener('click', () => this.upWeapon());
    const u = $('iWUse'); if (u) u.addEventListener('click', () => this.useWeapon());
    for (const b of $('iWCard').querySelectorAll('[data-ev]')) b.addEventListener('click', () => { if (this.busy || b.dataset.ev === slot) return; this.evPick = b.dataset.ev; this.pvEvo = true; this.renderWCard(); this.app.audio.ui('click'); });
    // the live video: one canvas that moves into every new card
    if (!this.pv) this.pv = new AbilityPreview(this.app);
    const box = $('iPv'); box.prepend(this.pv.canvas); this.pvSlot = slot;
    for (const b of box.querySelectorAll('[data-pv]')) b.addEventListener('click', () => this.pvAct(b.dataset.pv));
    this.syncPv();
  }
  syncPv() {
    const pv = this.pv, box = $('iPv'); if (!pv || !box) return;
    const { def, ev } = abilOf(this.wsel, this.pvSlot);
    pv.sound = this.pvSound; pv.show(this.wsel, this.pvSlot, this.pvEvo);
    for (const b of box.querySelectorAll('.pvseg button')) b.classList.toggle('on', (b.dataset.pv === '1') === this.pvEvo);
    box.classList.toggle('normal', !this.pvEvo);
    $('iPvName').textContent = this.pvEvo ? ev.name : def.name;
    const snd = box.querySelector('[data-pv="snd"]'); snd.innerHTML = this.pvSound ? SVG.on : SVG.off; snd.classList.toggle('on', this.pvSound);
  }
  pvAct(a) {
    if (this.busy || !this.pv) return;
    if (a === '0' || a === '1') { const v = a === '1'; if (v === this.pvEvo) return; this.pvEvo = v; this.syncPv(); }
    else if (a === 'snd') { this.pvSound = !this.pvSound; this.syncPv(); }
    else if (a === 're') this.pv.replay();
    this.app.audio.ui('click');
  }
  // the live video runs only while its card is on screen; drawn just before the main frame (see main.tick)
  drawPreview() { if (this.on && this.pv && this.tab === 'weapon') this.pv.draw(); }
  upWeapon() {
    const s = this.app.save, id = this.wsel;
    if (this.busy || !s.upgradeWeapon(id)) { this.app.audio.ui('deny'); return; }
    const lv = s.wlvl(id), W = WEAPONS[id], fx = this.stage.fx;
    if (id === this.app.me.wid) this.app.gearChanged();
    fx.burst('sparks', WX, WY, WZ, { cols: W.col, n: 24 }); fx.burst('magic', WX, WY, WZ, { cols: W.col, n: 14 });
    fx.ring({ x: WX, z: WZ, r0: 0.3, r1: 1.8, dur: 0.45, cols: W.col }); fx.light({ x: WX, y: WY, z: WZ, col: W.col[1], i: 5, d: 7, dur: 0.4 });
    fx.num(WX, WY + 1.3, WZ, 'LV ' + lv, 'lvup');
    this.wyawV = 9; this.app.audio.ui('upgrade');
    this.evPick = null;                       // after an upgrade the card shows the next evolution again
    if (MS[lv]) this.evolve(id, MS[lv]);
    this.render();
  }
  useWeapon() {
    const a = this.app, id = this.wsel; if (this.busy || !a.save.equip(id)) return;
    a.me.wid = id; a.gearChanged(); this.holdWeapon(id); this.bean.play('twirl', { dur: 0.7 }); a.audio.ui('ready'); this.render();
  }
  // ---------- the evolution ceremony: light streams into the weapon, a pillar, a flash, then the banner ----------
  // E gold, R azure (with two twin sparks circling), T crimson (with mythic runes on the floor), V prismatic (all of it, bigger)
  evolve(wid, slot = 'E') {
    this.busy = true; this.evoW = wid; this.evoS = slot; this.evoT = 0; this.drag = null; this.setView('evolve'); this.yawGoal = VIEWS.evolve.yaw;
    $('inv').classList.add('evolving'); this.app.audio.ui('evolve'); if (slot !== 'E') setTimeout(() => { if (this.evoT >= 0) this.app.audio.ui('evolve'); }, slot === 'V' ? 520 : 380);
  }
  stepEvolve(dt) {
    const t0 = this.evoT, t = this.evoT += dt, fx = this.stage.fx, at = k => t0 < k && t >= k, sl = this.evoS, C = TIERS[sl].cols, big = sl === 'V' ? 1.35 : sl === 'E' ? 1 : 1.15;
    const col = () => sl === 'V' ? PRISM[(Math.random() * PRISM.length) | 0] : Math.random() < 0.5 ? C[1] : C[0];
    const cols = () => sl === 'V' ? [PRISM[0], PRISM[1 + ((t * 6) | 0) % 5], PRISM[1 + ((t * 6 + 2) | 0) % 5]] : C;
    if (t < 1.05) for (let i = 0; i < (sl === 'V' ? 5 : 3); i++) { const a = rand(0, TAU), r = rand(1.6, 3) * big, y = WY + rand(-1, 1.4); fx.spawn({ x: WX + Math.cos(a) * r, y, z: WZ + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.3, vy: (WY - y) * 2.3, vz: -Math.sin(a) * r * 2.3, life: 0.42, s0: 0.13, s1: 0.04, col: col(), f: 2, add: true }); }
    // R: two azure sparks circle the weapon like the twins that will fight beside you
    if (sl === 'R' && t < 1.05) for (const k of [0, Math.PI]) { const a = t * 7 + k, r = 1.5 - t * 0.9; fx.spawn({ x: WX + Math.cos(a) * r, y: WY - 0.6 + t * 0.9, z: WZ + Math.sin(a) * r, vx: 0, vy: 0.3, vz: 0, life: 0.5, s0: 0.3, s1: 0.05, col: C[1], f: 2, add: true }); }
    if (at(0.05)) {
      fx.pillar({ x: WX, z: WZ, r: 0.85 * big, h: 7, dur: 1.5, col: C[2], rim: C[0] }); fx.ring({ x: WX, z: WZ, r0: 2.8 * big, r1: 0.3, dur: 0.9, cols: cols() });
      if (sl === 'T' || sl === 'V') rune(fx, WX, WZ, 2.4 * big, sl === 'V' ? PRISM[1] : C[1], 2.2, { spin: 1.4 });
      if (sl === 'V') rune(fx, WX, WZ, 1.5, PRISM[4], 2.2, { spin: -2.2 });
    }
    if (at(0.5)) fx.ring({ x: WX, z: WZ, y: 1.2, r0: 2.2 * big, r1: 0.2, dur: 0.55, cols: cols() });
    if (sl === 'V' && at(0.75)) fx.ring({ x: WX, z: WZ, y: 2.2, r0: 2.6, r1: 0.2, dur: 0.4, cols: cols() });
    if (at(1.05)) {
      this.stage.post.fx.flashCol.set(C[0]); this.flashK = sl === 'V' ? 0.8 : 0.6;
      fx.burst('sparks', WX, WY, WZ, { cols: cols(), n: Math.round(40 * big), scale: 1.6 * big }); fx.burst('magic', WX, WY, WZ, { cols: cols(), n: Math.round(30 * big), scale: 1.5 * big });
      fx.ring({ x: WX, z: WZ, r0: 0.4, r1: 5 * big, dur: 0.7, cols: cols() }); fx.ring({ x: WX, z: WZ, r0: 0.4, r1: 3.2 * big, dur: 0.5, cols: cols() });
      fx.light({ x: WX, y: WY + 0.5, z: WZ, col: C[1], i: 9 * big, d: 14, dur: 0.8 });
      if (sl === 'V') for (let i = 0; i < 6; i++) fx.ring({ x: WX, z: WZ, y: 0.3 + i * 0.5, r0: 0.3, r1: 2 + i * 0.6, dur: 0.6 + i * 0.08, cols: [PRISM[0], PRISM[1 + i % 5], PRISM[1 + (i + 2) % 5]] });
      this.stage.shake(0.45 * big); this.wyawV = 16 * big; this.bean.play('cheer', { dur: 1 }); this.bean.say('joy', 1.8);
    }
    if (at(1.7)) this.showEvoBanner();
  }
  showEvoBanner() {
    const W = WEAPONS[this.evoW], sl = this.evoS, { def, ev } = abilOf(this.evoW, sl), B = $('evoBanner');
    $('evoWeapon').textContent = W.name + ' · Level ' + EVO_AT[sl]; const EI = (sl !== 'V' && evoDef(abilOf(this.evoW, sl).aid)) || def; $('evoIcon').src = icon(EI.icon[0], EI.icon[1] || EI.elem, 160);
    $('evoTitle').textContent = sl + ' ' + SHOUT[sl] + '!';
    $('evoFrom').textContent = def.name; $('evoTo').textContent = ev.name; $('evoDesc').textContent = ev.desc;
    const p = tierPerks(sl); $('evoPlus').textContent = p.charAt(0).toUpperCase() + p.slice(1);
    for (const x of SLOTS4) B.classList.toggle('ev' + x, x === sl);
    B.classList.remove('hidden');
  }
  endEvolve() {
    if (this.evoT < 0) return;
    $('evoBanner').classList.add('hidden'); $('inv').classList.remove('evolving'); this.busy = false; this.evoT = -1;
    if (this.on) { this.setView(this.tab === 'weapon' ? 'weapon' : 'full'); this.render(); }
  }
  // ---------- little effects ----------
  fxRing(col) { this.stage.fx.ring({ x: BX, z: BZ, r0: 0.4, r1: 2.2, dur: 0.5, cols: ['#ffffff', col, col] }); this.stage.fx.burst('magic', BX, 1, BZ + 0.3, { cols: ['#ffffff', col, col], n: 12 }); }
  upFx(slot, text) { const y = VIEWS[slot] ? VIEWS[slot].y : 0.8, fx = this.stage.fx; fx.burst('sparks', BX, y, BZ + 0.4, { cols: TIERS.E.cols, n: 18 }); fx.light({ x: BX, y, z: BZ + 1, col: '#ffd23f', i: 4, d: 5, dur: 0.35 }); fx.num(BX, y + 0.45, BZ + 0.5, text, 'lvup'); }
  coinsFx(v) { const fx = this.stage.fx; fx.burst('coins', BX, 1.1, BZ + 0.4, { n: 18 }); fx.num(BX, 1.6, BZ + 0.5, '+' + v, 'lvup'); }
  // armor pictures that weren't made yet: a few per frame so opening the bag never stalls
  fillThumbs() {
    const root = $('inv'), L = root.querySelectorAll('img[data-k]'); if (!L.length) return;
    const t0 = performance.now();
    for (const img of L) {
      const k = img.dataset.k; if (!k) continue;
      const [set, slot, rar] = k.split('|'), url = armorThumb(set, slot, +rar, 128);
      for (const o of root.querySelectorAll(`img[data-k="${k}"]`)) { o.src = url; o.removeAttribute('data-k'); }
      if (performance.now() - t0 > 6) break;
    }
  }
  // ---------- every frame ----------
  update(rdt) {
    if (!this.on) return;
    const S = this.stage, dt = rdt, s = this.app.save; this.t += dt;
    const far = menuView(S);
    // the bean turns: your drag, then a little spin that slows down, then back to the view's pose
    if (!this.drag || this.tab !== 'armor') {
      if (Math.abs(this.yawV) > 0.05) { this.yaw += this.yawV * dt; this.yawV *= Math.exp(-3.2 * dt); }
      else if (this.goal) this.yaw = dampAngle(this.yaw, this.yawGoal, 3.5, dt);
    }
    if (!this.drag || this.tab !== 'weapon') { this.wyaw += (0.55 + this.wyawV) * dt; this.wyawV *= Math.exp(-2.4 * dt); }
    this.whold.rotation.y = this.wyaw; this.whold.position.y = WY + Math.sin(this.t * 1.6) * 0.06;
    // camera
    const V = VIEWS[this.view], z = this.zoom * far;
    _l.set(BX + V.x, V.y, BZ); _p.set(_l.x + V.d * 0.12 * z, V.y + V.h * z, BZ + V.d * z);
    if (this.snap) { this.cpos.copy(_p); this.clook.copy(_l); this.snap = false; } else { const k = 1 - Math.exp(-4.5 * dt); this.cpos.lerp(_p, k); this.clook.lerp(_l, k); }
    this.cam.pos.copy(this.cpos); this.cam.look.copy(this.clook); this.cam.fov = 30; S.cineCam = this.cam;
    // the bean idles, cheers and twirls now and then; an evolved weapon glitters gold
    const b = this.bean; b.root.rotation.y = this.yaw; b.update(dt, { speed: 0, grounded: true });
    this.idleT -= dt; if (this.idleT <= 0 && !b.acting && !this.busy) { this.idleT = rand(5, 9); if (Math.random() < 0.45) b.play('twirl', { dur: 0.8 }); else b.say('happy', 1.2); }
    weaponAura(S.fx, b, tierBits(s.wlvl(this.app.me.wid)), dt, this.auraSt);
    // the weapon on its stand glitters in the colour of its top evolution (prismatic once V is evolved)
    const top = this.wid ? topEvo(s.wlvl(this.wid)) : null; this.standRings[0].visible = !top; this.standRings[1].visible = !!top;
    if (top) {
      const C = TIERS[top].cols, M = this.standRings[1].material;
      M.color.set(top === 'V' ? PRISM[1 + ((this.t * 1.5) | 0) % 5] : C[1]);
      if (Math.random() < 0.55) S.fx.spawn({ x: WX + rand(-0.55, 0.55), y: WY + rand(-0.9, 0.9), z: WZ + rand(-0.55, 0.55), vx: 0, vy: rand(0.2, 0.6), vz: 0, life: rand(0.5, 0.9), s0: rand(0.08, 0.15), s1: 0.02, col: top === 'V' ? PRISM[(Math.random() * PRISM.length) | 0] : Math.random() < 0.5 ? C[1] : C[0], f: 2, add: true });
    }
    this.rune.rotation.z += dt * 0.3;
    if (this.evoT >= 0 && $('evoBanner').classList.contains('hidden')) this.stepEvolve(dt);
    if (this.fzT >= 0) this.stepFuse(dt);
    if (this.pv && this.tab === 'weapon' && !this.busy) this.pv.update(dt);
    const F = S.post.fx;
    if (this.flashK > 0) { this.flashK = Math.max(0, this.flashK - dt * 2.2); F.flash = this.flashK; }
    F.dark = damp(F.dark, 0, 5, dt); F.sat = damp(F.sat, 1, 5, dt); F.vign = damp(F.vign, 0.3, 5, dt); F.tintK = damp(F.tintK, 0, 5, dt); F.aberr = 0; F.impact = 0;
    if (Math.random() < 0.35) S.fx.spawn({ x: OX + rand(-8, 8), y: rand(0.2, 4), z: OZ + rand(-7, 4), vx: rand(-0.2, 0.2), vy: rand(0.1, 0.4), vz: 0, life: 3, s0: 0.08, s1: 0.02, col: Math.random() < 0.5 ? '#ffd88a' : '#b98bff', a: 0.8, f: 0, fin: 0.3, fpow: 1, drag: 0.2 });
    S.update(dt, dt, BX, BZ);
    this.fillThumbs();
  }
}
