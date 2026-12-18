// The inventory: your bean big in 3D wearing your armor, the five armor slots, your bag (try on, equip, compare,
// upgrade, salvage, fuse; "equip best" puts on your strongest pieces) and your weapons (upgrade them with coins up to
// level 20; at levels 5, 10, 15 and 20 the E, R, T and V abilities evolve, each with a ceremony, and the weapon card
// plays a live video of the next evolution). Drag to turn the bean or the weapon, scroll to zoom, pick a slot to zoom in on it.
import { THREE, clamp, lerp, damp, dampAngle, rand, TAU, T, G, fxLayer, TOUCH, merge, place } from './engine.js';
import { Bean } from './bean.js';
import { WEAPONS, WEAPON_ORDER, WMAX, EVO_AT, wDmgK, wUpCost, nextEvo, evoAt, evoCount, topEvo, wRuneSlots, W_RUNES } from './weapons.js';
import { ABIL, ULTS, EVOLVE, TIERS, tierPerks, rune, evoDef } from './abilities.js';
import { AbilityPreview } from './preview.js';
import { SLOTS, SLOT_NAME, SETS, RARITY, SET_INFO, MAX_LVL, MAX_RAR, STAT_LABEL, STAT_ORDER, fmtStat, itemName, itemStats, effectText, upCost, upCostNow, salvageValue,
  armorTotals, dressBean, looksOf, armorThumb, hasThumb, score, EFF_U, FUSE_N, PRISM_TEXT, dustOf, spent, feedXp, xpPreview, REROLL, reforgeCost, TIER,
  RUNES, RUNE_ORDER, RUNE_MAKE, RUNE_UP, SOCKETS, TIER_NAME, runeOf, runeName, runeText, runeSums, runeMax, lookCode, lookOf, pieceLook, BOON, BOON_MAX, boonText } from './armor.js';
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
  fuse: { x: 0, y: 0.95, d: 5.4, h: 0.5, yaw: 0.2 },
  smith: { x: -1.75, y: 0.85, d: 7.6, h: 0.85, yaw: -0.35 }
};
const SM_X = BX - 2.4, SM_Z = BZ - 0.5;                  // the smith's corner, left of your bean: the forge at the back, the smith behind his anvil
const FORGE = new THREE.Vector3(SM_X - 1.3, 0.95, SM_Z - 0.8), ANVIL = new THREE.Vector3(SM_X + 0.1, 0.78, SM_Z + 0.55);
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
  re: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  unlock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 7.6-1.8"/></svg>'
};
// the tools on a piece's card, and the mode each one opens
const MODES = { mfeed: 'feed', mmove: 'move', mlook: 'look', mrunes: 'runes', moffer: 'offer', mgive: 'give' };
const FORGE_IN = new THREE.Vector3(FORGE.x, FORGE.y + 0.02, FORGE.z + 0.08);       // the coals: offerings and rune pieces fly in here
const SPARK = ['#ffffff', '#ffd23f', '#ff7a1a'];
const runeIcon = (c, size = 64) => { const R = runeOf(c); if (!R) return BLANK; const I = RUNES[R.kind].icon; return icon(I[0], I[1], size); };
// a small picture of a piece (with its level)
const mini = it => `<span class="mini r${it.rar}" style="${rarStyle(it)}">${thumbTag(it.set, it.slot, it.rar)}${it.lvl ? `<i class="lv">+${it.lvl}</i>` : ''}</span>`;
// why a piece may not be sold, fed, offered or given away
const guardWhy = (s, it) => s.isWorn(it.id) ? 'You wear it: take it off first' : it.lk ? 'It is locked: unlock it first' : s.onShelf(it.id) ? 'It is on your trophy shelf' : '';

export class Inventory {
  constructor(app) {
    this.app = app; this.stage = app.stage; this.on = false; this.t = 0; this.busy = false; this.evoT = -1; this.flashK = 0; this.idleT = 4;
    this.md = null; this.sk = 'reforge'; this.skRune = 'slay'; this.abs = null; this.ham = false; this.hamTok = 0; this.smT = 3;     // a mode on the card (feed, move, look, runes, offer, give), the smith's page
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
    this.buildSmith(g);
  }
  // the smith's corner: a stone forge with glowing coals, an anvil, and the smith (a sturdy bean with a war hammer)
  buildSmith(g) {
    const stone = T('#5a5070'), dark = T('#2e2838'), iron = T('#4a4a58'), wood = T('#6b4a2a');
    const forge = new THREE.Mesh(merge([place(new THREE.BoxGeometry(1.25, 0.8, 0.95), 0, 0.4, 0), place(new THREE.BoxGeometry(1.4, 0.14, 1.08), 0, 0.85, 0),
      place(new THREE.CylinderGeometry(0.2, 0.28, 1.5, 8), 0.3, 1.65, -0.22), place(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 8), 0.3, 2.42, -0.22)]), stone);
    forge.position.set(FORGE.x, 0, FORGE.z); forge.castShadow = true; forge.receiveShadow = true; g.add(forge);
    const coals = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.62), G('#ff7a1a')); coals.position.set(FORGE.x, 0.93, FORGE.z + 0.05); fxLayer(coals); g.add(coals); this.coals = coals;
    const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.36), G('#ffb03a', { add: true, opacity: 0.85 })); mouth.position.set(FORGE.x, 0.42, FORGE.z + 0.48); fxLayer(mouth); g.add(mouth);
    const anvil = new THREE.Mesh(merge([place(new THREE.BoxGeometry(0.34, 0.42, 0.3), 0, 0.21, 0), place(new THREE.BoxGeometry(0.62, 0.16, 0.32), 0, 0.5, 0),
      place(new THREE.ConeGeometry(0.15, 0.36, 8).rotateZ(Math.PI / 2), -0.45, 0.52, 0), place(new THREE.BoxGeometry(0.5, 0.12, 0.42), 0, 0.06, 0)]), iron);
    anvil.position.set(ANVIL.x, 0.12, ANVIL.z); anvil.rotation.y = 0.35; anvil.castShadow = true; g.add(anvil);
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.14, 12), wood); stump.position.set(ANVIL.x, 0.06, ANVIL.z); stump.receiveShadow = true; g.add(stump);
    const rack = new THREE.Mesh(merge([place(new THREE.BoxGeometry(0.08, 1.4, 0.08), -0.45, 0.7, 0), place(new THREE.BoxGeometry(0.08, 1.4, 0.08), 0.45, 0.7, 0), place(new THREE.BoxGeometry(1, 0.07, 0.1), 0, 1.25, 0)]), dark);
    rack.position.set(SM_X + 0.3, 0, SM_Z - 1.75); g.add(rack);
    const smith = new Bean({ color: '#b5703a', ring: false }); smith.setWeapon('hammer'); smith.root.position.set(SM_X + 0.05, 0.02, SM_Z - 0.45); smith.root.rotation.y = 0.12; g.add(smith.root); this.smith = smith;
    this.anchors.push({ x: FORGE.x, y: 1.4, z: FORGE.z + 0.6, col: new THREE.Color('#ff8a2a'), i: 3.4, d: 6, pri: 1 });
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
    this.sel = 0; this.slotF = null; this.filter = 'all'; this.fz = null; this.sm = null; this.am = false; this.md = null; this.abs = null; this.ham = false; this.evPick = null; this.pvEvo = true; this.wsel = wid && a.save.owns(wid) ? wid : a.me.wid; this.snap = true; this.busy = false; this.evoT = -1; this.yawV = 0; this.wyawV = 0;
    $('iHint').textContent = TOUCH ? 'Drag to turn' : 'Drag to turn · Scroll to zoom';
    $('inv').classList.remove('hidden'); $('inv').classList.remove('evolving'); $('evoBanner').classList.add('hidden');
    this.setTab(tab === 'weapon' || tab === 'smith' ? tab : 'armor', true); this.dress();
  }
  close(quiet) {
    if (!this.on) return;
    if (this.fzT >= 0) this.endFuse(true);
    if (this.abs) this.endAbsorb(true);
    this.on = false; this.grp.visible = false; this.drag = null; this.busy = false; this.ham = false; this.hamTok++; this.evoT = -1; this.fz = null; this.md = null; clearTimeout(this.cfT);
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
    $('iTabSmith').addEventListener('click', () => { if (this.tab !== 'smith') this.setTab('smith'); });
    $('iKits').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.kitAct(b); });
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
      else if (this.md && this.md.id && this.app.save.item(this.md.id)) { const id = this.md.id; this.md = null; this.sm = null; this.sel = id; this.dress(); this.render(); this.app.audio.ui('back'); }
      else if (this.sm || this.am || this.md) { this.sm = null; this.am = false; this.md = null; this.render(); this.app.audio.ui('back'); }
      else if (this.sel || this.slotF) this.select(0);
      else $('invBack').click();
    });
  }
  setTab(tab, quiet) {
    this.tab = tab; this.fz = null; this.sm = null; this.am = false; this.md = null;
    $('iTabArmor').classList.toggle('on', tab === 'armor'); $('iTabWeapon').classList.toggle('on', tab === 'weapon'); $('iTabSmith').classList.toggle('on', tab === 'smith');
    $('iArmor').classList.toggle('hidden', tab === 'weapon'); $('iWeapon').classList.toggle('hidden', tab !== 'weapon'); $('iArmor').classList.toggle('smithing', tab === 'smith');
    $('invTitle').textContent = tab === 'smith' ? 'THE SMITH' : 'INVENTORY';
    if (tab === 'smith' && this.app.save.d.roll && this.app.save.item(this.app.save.d.roll.id)) { this.sel = this.app.save.d.roll.id; this.sk = 'reforge'; }
    if (tab === 'weapon') { this.setView('weapon'); this.showWeapon(this.wsel); } else if (tab === 'smith') { this.setView('smith'); if (this.smith) { this.smith.play('twirl', { dur: 0.8 }); this.smith.say('happy', 1.4); } } else this.setView(this.slotF || 'full');
    this.dress(); this.render(); if (!quiet) this.app.audio.ui('click');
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
    $('iCoins').textContent = s.coins.toLocaleString(); $('iDust').textContent = s.d.dust.toLocaleString();
    const n = s.newCount; $('iNewA').textContent = n ? String(n) : '';
    const nb = s.betterCount, nf = this.readyCount(); $('iBestN').textContent = nb ? String(nb) : ''; $('iFuseN').textContent = nf ? String(nf) : '';
    $('iBest').classList.toggle('dim', !nb); $('iFuse').classList.toggle('on', !!this.fz);
    $('iSell').classList.toggle('on', !!this.sm); $('iAuto').classList.toggle('on', this.am); $('iAutoOn').textContent = s.autoAny ? 'ON' : '';
    if (this.tab !== 'weapon') { if (this.tab === 'armor') { this.renderSlots(); this.renderKits(); } this.renderCard(); this.renderBag(); } else { this.renderWList(); this.renderWCard(); }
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
    const it = this.app.save.equipped()[SLOTS.indexOf(slot)]; this.fz = null; this.sm = null; this.am = false; this.md = null;
    if (this.slotF === slot && (!it || this.sel === it.id)) { this.slotF = null; this.sel = 0; this.filter = 'all'; this.setView('full'); }
    else { this.slotF = slot; this.sel = it ? it.id : 0; this.filter = slot; this.setView(slot); }
    this.dress(); this.render(); this.app.audio.ui('click');
  }
  select(id) {
    if (this.busy) return;
    const s = this.app.save, it = s.item(id);
    this.sel = it ? it.id : 0; this.fz = null; this.am = false;
    if (it) s.seen(it.id);
    if (this.tab === 'smith') { if (it) this.sk = 'reforge'; }
    else if (it) { this.slotF = it.slot; this.setView(it.slot); }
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
    if (this.md && !s.item(this.md.id)) { this.md = null; this.sm = null; }
    if (this.tab === 'smith') { box.className = 'icard skcard'; box.removeAttribute('style'); box.innerHTML = this.smithHtml(); }
    else if (this.md) { const m = s.item(this.md.id); box.className = 'icard item md r' + m.rar; box.style.cssText = rarStyle(m); box.innerHTML = this.modeHtml(m); }
    else if (this.sm) { box.className = 'icard smcard'; box.removeAttribute('style'); box.innerHTML = this.sellHtml(); }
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
    const s = this.app.save, eq = s.equipped(), wr = s.wRunes(this.app.me.wid), { S, U, N, X } = armorTotals(eq, wr), worn = eq.filter(Boolean).length;
    const stats = STAT_ORDER.map(k => `<div><span>${STAT_LABEL[k]}</span><b${S[k] ? '' : ' class="zero"'}>${S[k] ? fmtStat(k, S[k]) : '–'}</b></div>`).join('');
    const fx = SETS.filter(x => U[x] > 0).map(x => `<li style="--sc:${SET_COL[x]}"><b>${SET_INFO[x].eff}</b> ${esc(SET_INFO[x].effDesc(U[x]))}</li>`).join('')
      + ['slay', 'vamp', 'greed'].filter(k => X[k] > 0).map(k => `<li style="--sc:#e8b8ff"><b>◆ ${RUNES[k].name}</b> ${esc(RUNES[k].desc(Math.round(X[k] * 10) / 10))}</li>`).join('');
    const B = s.d.boons, bo = B.length ? `<h4>Your next run: offerings</h4><ul class="tlist">${B.map(b => `<li style="--sc:#ff8a2a"><b>🔥 ${esc(boonText(SLOTS[b[0]], b[1]))}</b> · ${RARITY[b[1]].name} ${SLOT_NAME[SLOTS[b[0]]].toLowerCase()}</li>`).join('')}</ul>` : '';
    const sets = SETS.filter(x => N[x] > 0).map(x => { const I = SET_INFO[x]; return `<li style="--sc:${SET_COL[x]}"><b>${I.name} ${N[x]}/5</b> <span class="${N[x] >= 2 ? 'on' : 'off'}">2: ${esc(I.two)}</span> <span class="${N[x] >= 4 ? 'on' : 'off'}">4: ${esc(I.four)}</span></li>`; }).join('');
    return `<h3>Your armor <small>${worn}/5 pieces${wr.length ? ` · ◆ ${wr.length} weapon rune${wr.length > 1 ? 's' : ''}` : ''}</small></h3><div class="tstats">${stats}</div>` +
      (fx ? `<h4>Effects</h4><ul class="tlist">${fx}</ul>` : '') + (sets ? `<h4>Sets</h4><ul class="tlist">${sets}</ul>` : '') + bo +
      (worn ? '' : `<p class="tip">${s.armor.length ? 'Tap a piece in your bag to try it on, then equip it.' : 'Peas drop armor after every wave. Everything you find lands in your bag here.'}</p>`);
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
    const eqW = s.equipped().slice(); eqW[si] = it; const nWith = armorTotals(eqW).N[it.set], eff = effectText(it);
    const max = it.lvl >= MAX_LVL, cost = max ? 0 : upCostNow(it), can = !max && s.coins >= cost, P = s.fusePlan(it.id), g = guardWhy(s, it), shelfOn = s.onShelf(it.id);
    const fuseB = !P ? '<button class="btn purple" disabled title="Prismatic is the best there is">MAX RARITY</button>'
      : `<button class="btn purple" data-a="fuse"${P.ok ? '' : ` disabled title="You need ${P.need} ${RARITY[it.rar].name} ${SLOT_NAME[it.slot].toLowerCase()} pieces (worn, locked, shelf and saved pieces don't count)"`}>FUSE <small>${P.have}/${P.need}</small></button>`;
    const nx = max ? '' : (() => { const b = itemStats(it, it.lvl + 1); return STAT_ORDER.filter(k => b[k]).map(k => `${STAT_LABEL[k]} ${fmtStat(k, st[k] || 0)} → <b>${fmtStat(k, b[k])}</b>`).join(' · '); })();
    const uc = max ? 0 : upCost(it), xpBar = !max && it.xp > 0 ? `<div class="xpbar" title="XP from feeding: it pays for part of the next level"><i style="width:${Math.min(100, Math.round(it.xp / uc * 100))}%"></i><span>XP ${it.xp.toLocaleString()} / ${uc.toLocaleString()}</span></div>` : '';
    const nS = SOCKETS[it.rar], rn = it.rn || [];
    const runes = nS ? `<div class="irunes">${Array.from({ length: nS }, (_, i) => { const c = rn[i]; return c ? `<button class="rsock on t${runeOf(c).tier}" data-a="mrunes" title="${esc(runeName(c))}"><img src="${runeIcon(c, 48)}" alt=""><span><b>${esc(runeName(c))}</b><small>${esc(runeText(c))}</small></span></button>` : '<button class="rsock" data-a="mrunes" title="Put a rune here"><i>+</i><span><small>Empty rune slot</small></span></button>'; }).join('')}</div>` : '';
    const L = lookOf(it.lo), look = L ? `<small class="ilook">👁 Looks like a ${RARITY[L.rar].name} ${SET_INFO[L.set].name} ${SLOT_NAME[it.slot].toLowerCase()}</small>` : '';
    const party = this.party().length > 0, others = s.armor.some(a => a !== it && !s.guarded(a)), lvOthers = s.armor.some(a => a !== it && spent(a) > 0);
    const tools = [
      ['mfeed', '🍖', 'FEED', max ? 'It is fully upgraded' : !others ? 'You have no other pieces to feed it' : '', 'Feed old pieces to it: they turn into XP for its levels'],
      ['mmove', '⇄', 'LEVELS', max ? 'It is fully upgraded' : !lvOthers ? 'None of your other pieces has levels to move' : '', 'Move the levels of an old piece onto this one'],
      ['mlook', '👁', 'LOOK', '', 'Give it the look of another piece you have found'],
      ['mrunes', '◆', 'RUNES', nS ? '' : 'Only Rare, Epic, Legendary and Prismatic pieces have rune slots', 'Put runes in its rune slots'],
      ['tsmith', '🔨', 'SMITH', '', 'Take it to the smith: a new quality or another set'],
      ['moffer', '🔥', 'OFFER', g || (s.d.boons.length >= BOON_MAX ? `You already offered ${BOON_MAX} pieces for your next run` : ''), 'Burn it in the forge for a boost in your next run'],
      ['mgive', '🎁', 'GIVE', !party ? 'Be in a party to give pieces to your friends' : g, 'Give it to a friend in your party'],
      ['shelf', '🏆', shelfOn ? 'SHELVED' : 'SHELF', !shelfOn && s.d.tro.length >= 3 ? 'Your trophy shelf is full (3 pieces)' : '', shelfOn ? 'Take it off your trophy shelf' : 'Show it on your trophy shelf in the lobby']
    ];
    return `<button class="ix" data-a="close" title="Back">✕</button><button class="ix ilk${it.lk ? ' on' : ''}" data-a="lock" title="${it.lk ? 'Locked: it is never sold, fed or used up. Tap to unlock it' : 'Lock it: then it is never sold, fed or used up by mistake'}">${it.lk ? SVG.lock : SVG.unlock}</button>
      <div class="ihead">${thumbTag(it.set, it.slot, it.rar)}<div><em>${R.name} · ${SLOT_NAME[it.slot]}${worn ? ' · <span class="wtag">WORN</span>' : ''}${shelfOn ? ' · <span class="ttag">SHELF</span>' : ''}</em><h2>${esc(itemName(it))}</h2><small>${I.name} set · Level ${it.lvl}/${MAX_LVL} · Quality ${Math.round(it.q * 100)}%</small>${look}</div></div>
      ${xpBar}<div class="srows">${rows}</div>${vs}
      ${eff ? `<div class="ifx"><b>${esc(I.eff)}</b> ${esc(I.effDesc(EFF_U[it.rar]))}</div>` : '<div class="ifx dim">Rare and better pieces also have a set effect.</div>'}
      ${it.rar >= 5 ? `<div class="ifx prism">🌈 ${esc(PRISM_TEXT)}</div>` : ''}${runes}
      <div class="iset" style="--sc:${SET_COL[it.set]}"><b>${I.name} set</b> from ${I.from} · ${worn ? 'you wear' : 'with this you wear'} ${nWith}/5<br><span class="${nWith >= 2 ? 'on' : 'off'}">2 pieces: ${esc(I.two)}</span><br><span class="${nWith >= 4 ? 'on' : 'off'}">4 pieces: ${esc(I.four)}</span></div>
      <div class="ibtns">
        ${worn ? '<button class="btn ghost" data-a="off">TAKE OFF</button>' : '<button class="btn green" data-a="wear">EQUIP</button>'}
        <button class="btn red" data-a="salvage"${g ? ` disabled title="${esc(g)}"` : ''}>SELL <em class="coin"></em>${salvageValue(it).toLocaleString()}</button>
        <button class="btn orange" data-a="up"${can ? '' : ' disabled'}>${max ? 'MAX LEVEL' : `UPGRADE <em class="coin"></em>${cost.toLocaleString()}`}</button>
        ${fuseB}
      </div>
      <p class="upnext">${max ? 'Fully upgraded.' : `Level ${it.lvl} → ${it.lvl + 1}: ${nx}`}${!max && !can ? ` · <span class="need">${(cost - s.coins).toLocaleString()} more coins</span>` : ''}${g ? '' : ` · selling also gives <b class="dusty">✦${dustOf(it)} stardust</b>`}</p>
      <div class="itools">${tools.map(([a, ic, lb, no, tip]) => `<button class="itool${no ? ' off' : ''}${a === 'shelf' && shelfOn ? ' on' : ''}" data-a="${a}"${no ? ` data-why="${esc(no)}"` : ''} title="${esc(no || tip)}"><i>${ic}</i>${lb}</button>`).join('')}</div>`;
  }
  // your friends in the party (to give a piece to)
  party() { const n = this.app.net; return n.code ? n.list().filter(p => p.id !== this.app.me.id) : []; }
  // a short message over the 3D view: why a button does nothing
  why(t) { if (!t) return; const el = $('iWhy'); el.textContent = t; el.classList.remove('hidden', 'go'); void el.offsetWidth; el.classList.add('go'); clearTimeout(this.whyT); this.whyT = setTimeout(() => el.classList.add('hidden'), 2800); }
  act(a, b) {
    if (this.busy) return;
    const s = this.app.save, it = s.item(this.sel), au = this.app.audio, fx = this.stage.fx;
    if (a === 'close') { this.select(0); return; }
    if (a.startsWith('fz')) { this.fuseAct(a, b); return; }
    if (a.startsWith('sm')) { this.sellAct(a, b); return; }
    if (a.startsWith('am')) { this.autoAct(a, b); return; }
    if (this.tab === 'smith') { this.smithAct(a, b); return; }
    if (this.md) { this.modeAct(a, b); return; }
    if (!it) return;
    if (b && b.classList.contains('off')) { this.why(b.dataset.why); au.ui('deny'); return; }
    const y = VIEWS[it.slot].y;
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
      if ((it.rar >= 3 || it.lvl > 0 || (it.rn && it.rn.length)) && !b.classList.contains('confirm')) { b.classList.add('confirm'); b.textContent = 'SURE? TAP AGAIN'; clearTimeout(this.cfT); this.cfT = setTimeout(() => { if (this.on) this.renderCard(); }, 2500); return; }
      const d = dustOf(it), v = s.salvage(it.id); if (!v) { au.ui('deny'); return; }
      this.sel = 0; this.dress(); this.coinsFx(v, d); au.ui('salvage');
    } else if (a === 'lock') {
      const on = !it.lk; s.lock(it.id, on);
      if (!on && s.onShelf(it.id)) { s.shelf(it.id, false); this.app.gearChanged(); }
      au.ui(on ? 'lock' : 'click'); fx.num(BX, y + 0.45, BZ + 0.5, on ? 'Locked' : 'Unlocked', 'lvup');
    } else if (a === 'shelf') {
      const on = !s.onShelf(it.id); if (!s.shelf(it.id, on)) { au.ui('deny'); return; }
      this.app.gearChanged(); au.ui(on ? 'equip' : 'back', it.rar);
      if (on) { fx.num(BX, y + 0.45, BZ + 0.5, 'On your trophy shelf!', 'lvup'); this.fxRing(RARITY[it.rar].col); }
    } else if (a === 'tsmith') { this.sk = 'reforge'; this.setTab('smith'); return; }
    else if (MODES[a]) { this.md = { k: MODES[a], id: it.id, from: 0 }; if (a === 'mfeed') this.sm = new Set(); au.ui('click'); }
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
    const auto = this.am ? new Set(s.autoMatches().map(a => a.id)) : null, sm = this.sm, md = this.md, tgt = md ? md.id : 0, mv = md && md.k === 'move';
    const cls = it => (it.id === (mv ? md.from : md ? 0 : this.sel) ? ' sel' : '') + (it.id === tgt ? ' tgt' : '') + (sm && sm.has(it.id) ? ' pick' : '')
      + (it.id !== tgt && ((sm && s.guarded(it)) || (mv && spent(it) <= 0)) ? ' lock' : '');
    const badges = it => (it.lvl ? `<i class="lv">+${it.lvl}</i>` : '') + (it.n ? '<i class="new"></i>' : '') + (s.isWorn(it.id) ? '<i class="worn">ON</i>' : '')
      + (s.onShelf(it.id) ? '<i class="trb" title="On your trophy shelf">🏆</i>' : it.lk ? `<i class="lkb" title="Locked">${SVG.lock}</i>` : '')
      + (it.rn && it.rn.length ? `<i class="rnb">${'<b></b>'.repeat(it.rn.length)}</i>` : '') + (it.lo ? '<i class="lob" title="Wears another look">👁</i>' : '')
      + (it.rar < MAX_RAR && cnt[it.slot + it.rar] >= FUSE_N[it.rar] ? '<i class="fz" title="Can be fused"></i>' : '') + (auto && auto.has(it.id) ? '<i class="aso"></i>' : '');
    box.innerHTML = L.length
      ? L.map(it => `<button class="iitem r${it.rar}${cls(it)}" data-id="${it.id}" style="${rarStyle(it)}" title="${esc(RARITY[it.rar].name + ' ' + itemName(it))}">${thumbTag(it.set, it.slot, it.rar)}${badges(it)}</button>`).join('')
      : `<p class="empty">${s.armor.length ? `No ${SLOT_NAME[this.filter].toLowerCase()} in your bag yet.` : 'Your bag is empty. Peas drop armor after every wave: go and play!'}</p>`;
    for (const b of box.querySelectorAll('.iitem')) b.addEventListener('click', () => this.bagTap(+b.dataset.id));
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
    a.gearChanged(); this.fz = null; this.md = null; this.sm = null; this.sel = 0; this.slotF = null; this.filter = 'all'; this.setView('full'); this.dress();
    const top = ch.reduce((b, it) => it.rar > b.rar ? it : b);
    this.bean.play('cheer', { dur: 0.9 }); this.bean.say('happy', 1.2); this.fxRing(RARITY[top.rar].col); a.audio.ui('equip', top.rar);
    for (const it of ch) { const y = VIEWS[it.slot].y; fx.burst('sparks', BX, y, BZ + 0.35, { cols: ['#ffffff', RARITY[it.rar].col, RARITY[it.rar].col], n: 10 }); }
    fx.num(BX, 1.45, BZ + 0.5, ch.length === 1 ? '1 better piece!' : ch.length + ' better pieces!', 'lvup');
    this.popSlots = ch.map(it => it.slot); this.render();
  }
  // ---------- sell many: pick pieces in the bag (or a whole group) and sell them together ----------
  openSell() {
    if (this.busy) return;
    if (this.sm && !this.md) { this.sm = null; this.render(); this.app.audio.ui('back'); return; }
    this.sm = new Set(); this.md = null; this.am = false; this.fz = null; this.sel = 0; this.slotF = null; this.setView('full'); this.dress(); this.render(); this.app.audio.ui('click');
  }
  togglePick(id) {
    const s = this.app.save, it = s.item(id); if (!it || !this.sm) return;
    if (this.md && this.md.id === id) { this.app.audio.ui('deny'); this.why('That is the piece you feed'); return; }
    if (s.guarded(it)) { this.app.audio.ui('deny'); this.why(guardWhy(s, it)); return; }
    if (this.sm.has(id)) this.sm.delete(id); else { this.sm.add(id); s.seen(id); }
    this.app.audio.ui('click'); this.renderCard(); this.renderBag();
  }
  // what a group chip picks: one rarity, or everything weaker than what you wear (never worn, locked, upgraded, runed or saved pieces)
  pickGroup(g) { const s = this.app.save, tgt = this.md ? this.md.id : 0; return s.armor.filter(a => a.id !== tgt && !s.kept(a) && (g === 'weak' ? !s.beatsWorn(a) : a.rar === +g)); }
  sellSum() { const s = this.app.save; let n = 0, v = 0, d = 0, big = 0; for (const id of this.sm || []) { const it = s.item(id); if (it && !s.guarded(it)) { n++; v += salvageValue(it); d += dustOf(it); if (it.rar >= 3 || it.lvl || (it.rn && it.rn.length)) big++; } } return { n, v, d, big }; }
  feedSum() { const s = this.app.save, M = this.md, P = M && s.feedPlan(M.id, [...(this.sm || [])]); return P ? { n: P.L.length, xp: P.xp, big: P.L.some(a => a.rar >= 3 || a.lvl > 0 || (a.rn && a.rn.length)), pv: P.pv } : { n: 0, xp: 0, big: false, pv: null }; }
  sellHtml() {
    const S = this.sellSum(), G = [...RARITY.map((R, r) => ({ g: String(r), name: R.name, col: R.col })), { g: 'weak', name: 'Weaker than what you wear', col: '#ffffff' }];
    const chips = G.map(c => { const L = this.pickGroup(c.g), all = L.length && L.every(a => this.sm.has(a.id)); return `<button class="chip2${all ? ' on' : ''}" data-a="smg" data-g="${c.g}" style="--cc:${c.col}"${L.length ? '' : ' disabled'}>${c.name} <i>${L.length}</i></button>`; }).join('');
    return `<button class="ix" data-a="smclose" title="Done">✕</button><h3>Sell armor <small>${S.n ? S.n + ' picked' : 'pick pieces in your bag'}</small></h3>
      <p class="tip">Tap pieces in your bag below to pick them, or pick a whole group:</p><div class="smchips">${chips}</div>
      <p class="tip">Worn, locked and shelf pieces can't be sold. Groups skip upgraded pieces, pieces with runes and pieces in a saved set (tap those to pick them).</p>`;
  }
  sellAct(a, b) {
    const s = this.app.save, au = this.app.audio;
    if (a === 'smclose') { this.sm = null; au.ui('back'); }
    else if (a === 'smg') { if (!this.sm) return; const L = this.pickGroup(b.dataset.g), all = L.every(x => this.sm.has(x.id)); for (const x of L) { if (all) this.sm.delete(x.id); else { this.sm.add(x.id); s.seen(x.id); } } au.ui('click'); }
    else if (a === 'smgo') {
      if (!this.sm) return; if (this.md && this.md.k === 'feed') { this.feedGo(b); return; }
      const S = this.sellSum(); if (!S.n) { au.ui('deny'); return; }
      if (S.big && !b.classList.contains('confirm')) { b.classList.add('confirm'); b.textContent = 'SURE? TAP AGAIN'; clearTimeout(this.cfT); this.cfT = setTimeout(() => { if (this.on) this.renderBar(); }, 2500); return; }
      const r = s.sellMany([...this.sm]); this.sm.clear();
      if (r.n) { this.coinsFx(r.v, r.d); au.ui('salvage'); this.stage.fx.num(BX, 2, BZ + 0.5, `Sold ${r.n} ${r.n > 1 ? 'pieces' : 'piece'}!`, 'lvup'); }
    }
    this.render();
  }
  // the bar at the bottom of the panel while you pick: how many, how much, SELL
  renderBar() {
    const bar = $('iSellBar'), on = !!this.sm && this.tab === 'armor'; bar.classList.toggle('hidden', !on); if (!on) return;
    const go = $('iSellGo'), feed = !!(this.md && this.md.k === 'feed'); go.classList.remove('confirm'); go.classList.toggle('red', !feed); go.classList.toggle('green', feed);
    if (feed) { const F = this.feedSum(); $('iSellTxt').innerHTML = F.n ? `<b>${F.n}</b> picked · <b class="xpt">+${F.xp.toLocaleString()} XP</b>` : 'Tap old pieces to feed them'; go.disabled = !F.n; go.textContent = F.n ? `FEED ${F.n}` : 'FEED'; return; }
    const S = this.sellSum();
    $('iSellTxt').innerHTML = S.n ? `<b>${S.n}</b> picked<em class="coin"></em><b>${S.v.toLocaleString()}</b><em class="dust"></em><b>${S.d.toLocaleString()}</b>` : 'Tap pieces to pick them';
    go.disabled = !S.n; go.textContent = S.n ? `SELL ${S.n}` : 'SELL';
  }
  // ---------- auto-sell: which new pieces are sold the moment you find them ----------
  openAuto() {
    if (this.busy) return;
    if (this.am) { this.am = false; this.render(); this.app.audio.ui('back'); return; }
    this.am = true; this.sm = null; this.md = null; this.fz = null; this.sel = 0; this.slotF = null; this.setView('full'); this.dress(); this.render(); this.app.audio.ui('click');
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
      const r = s.sellMany(M.map(x => x.id)); if (r.n) { this.coinsFx(r.v, r.d); au.ui('salvage'); this.stage.fx.num(BX, 2, BZ + 0.5, `Sold ${r.n} ${r.n > 1 ? 'pieces' : 'piece'}!`, 'lvup'); }
    }
    this.render();
  }
  // ---------- fusion ----------
  fuseCounts() { const c = {}; for (const a of this.app.save.armor) c[a.slot + a.rar] = (c[a.slot + a.rar] || 0) + 1; return c; }
  readyCount() { const c = this.fuseCounts(); let n = 0; for (const slot of SLOTS) for (let r = 0; r < MAX_RAR; r++) if ((c[slot + r] || 0) >= FUSE_N[r]) n++; return n; }
  openFuse() {
    if (this.busy) return;
    if (this.fz && this.fz.mode === 'list') { this.fuseAct('fzclose'); return; }
    this.fz = { mode: 'list' }; this.sm = null; this.md = null; this.am = false; this.fzPlan = null; this.sel = 0; this.slotF = null; this.setView('full'); this.dress(); this.render(); this.app.audio.ui('click');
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
    const s = this.app.save, c = this.fuseCounts(), R4 = FUSE_N.map((_, r) => r);
    const head = R4.map(r => `<b style="color:${RARITY[r].col}">${RARITY[r].name}</b>`).join('');
    const rows = SLOTS.map(slot => `<span>${SLOT_NAME[slot]}</span>` + R4.map(r => { const n = c[slot + r] || 0, ok = n >= FUSE_N[r]; return `<button class="fzc${ok ? ' ok' : ''}" data-a="fzpick" data-k="${slot}|${r}" style="--rc:${RARITY[r].col}"${ok ? '' : ' disabled'}>${n}<small>/${FUSE_N[r]}</small></button>`; }).join('')).join('');
    const D = s.fuseAll(true), byR = RARITY.map(() => 0); for (const x of D.made) byR[x.rar]++;
    const madeTxt = byR.map((k, r) => k ? `<b style="color:${RARITY[r].col}">${k} ${RARITY[r].name}</b>` : '').filter(Boolean).join(', ');
    return `<button class="ix" data-a="fzclose" title="Back">✕</button><h3>Fusion <small>same slot · any set</small></h3>
      <p class="fzrule">${R4.map(r => `<span><b style="color:${RARITY[r].col}">${FUSE_N[r]} ${RARITY[r].name}</b> → <b style="color:${RARITY[r + 1].col}">1 ${RARITY[r + 1].name}</b></span>`).join('')}</p>
      <div class="fzgrid"><span></span>${head}${rows}</div>
      <div class="ibtns"><button class="btn purple wide" data-a="fzall"${D.n ? '' : ' disabled'}>${D.n ? `FUSE ALL <small>${D.gone.length} → ${D.made.length}</small>` : 'NOTHING TO FUSE YET'}</button></div>
      <p class="upnext">${D.n ? `Fuse all turns ${D.gone.length} pieces into ${madeTxt}.<br>` : ''}Tap a glowing box to see what you get. The new piece keeps the set of your best piece (or the one you wear), the highest level and the best quality. Locked, shelf and saved pieces are never used up.</p>`;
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
    const gain = o.rar === 5 ? `🌈 <b>Prismatic</b>: it counts as 2 pieces for the ${I.name} set bonuses, and a stronger <b>${esc(I.eff)}</b>: ${esc(I.effDesc(EFF_U[5]))}.`
      : o.rar === 1 ? `New: the ${I.name} set's own stat, <b>${STAT_LABEL[I.stat]}</b>.`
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
  // ---------- saved sets: put on a whole set with one tap (the disk saves what you wear now) ----------
  renderKits() {
    const s = this.app.save;
    $('iKits').innerHTML = '<span class="klab">SAVED<br>SETS</span>' + [0, 1, 2].map(i => {
      const k = s.d.kits[i], on = s.kitOn(i), miss = k ? k.eq.filter(id => id < 0).length : 0;
      const dots = k ? `<span class="kdots">${k.eq.map(id => { const x = id > 0 && s.item(id); return `<i${x ? ` style="background:${RARITY[x.rar].col}"` : ''}></i>`; }).join('')}</span>` : '';
      const tip = k ? `Put on set ${i + 1}${miss ? ` (${miss} of its pieces ${miss > 1 ? 'are' : 'is'} gone)` : ''}` : 'Empty: press the disk to save what you wear now';
      return `<div class="kit${k ? '' : ' empty'}${on ? ' on' : ''}"><button class="kw" data-k="wear" data-i="${i}"${k ? '' : ' disabled'} title="${tip}"><b>${k ? 'SET ' + (i + 1) : 'EMPTY'}${miss ? '<em>!</em>' : ''}</b>${dots}</button><button class="ks" data-k="save" data-i="${i}" title="Save what you wear now as set ${i + 1}">💾</button></div>`;
    }).join('');
  }
  kitAct(b) {
    if (this.busy || !b.dataset.k) return;
    const a = this.app, s = a.save, au = a.audio, fx = this.stage.fx, i = +b.dataset.i;
    if (b.dataset.k === 'save') {
      if (!s.d.eq.some(Boolean)) { au.ui('deny'); this.why('Put some armor on first, then save it'); return; }
      if (s.d.kits[i] && !s.kitOn(i) && !b.classList.contains('confirm')) { b.classList.add('confirm'); b.textContent = 'SURE?'; clearTimeout(this.cfT); this.cfT = setTimeout(() => { if (this.on) this.renderKits(); }, 2500); return; }
      s.saveKit(i); au.ui('equip', 2); fx.num(BX, 1.7, BZ + 0.5, `Saved as set ${i + 1}!`, 'lvup'); this.fxRing('#7ae8ff');
    } else {
      const r = s.wearKit(i); if (!r) { au.ui('deny'); return; }
      if (r.ch.length) {
        a.gearChanged(); this.md = null; this.sm = null; this.fz = null; this.sel = 0; this.slotF = null; this.setView('full'); this.dress();
        const L = r.ch.filter(Boolean), top = L.reduce((m, x) => !m || x.rar > m.rar ? x : m, null);
        this.bean.play('twirl', { dur: 0.8 }); this.bean.say('happy', 1.2); this.fxRing(top ? RARITY[top.rar].col : '#ffffff'); au.ui('equip', top ? top.rar : 1);
        this.popSlots = L.map(x => x.slot); fx.num(BX, 1.7, BZ + 0.5, `Set ${i + 1}!`, 'lvup');
      } else if (!r.miss) { au.ui('click'); this.why(`You already wear set ${i + 1}`); }
      if (r.miss) { au.ui(r.ch.length ? 'equip' : 'deny'); this.why(`${r.miss} piece${r.miss > 1 ? 's' : ''} of set ${i + 1} ${r.miss > 1 ? 'are' : 'is'} gone (sold or used up)`); }
    }
    this.render();
  }
  // a tap on a piece in the bag: pick it (selling, feeding), take its levels (moving levels), or open it
  bagTap(id) {
    if (this.busy) return;
    if (this.sm) { this.togglePick(id); return; }
    if (this.md && this.md.k === 'move') { this.modeAct('mvpick', { dataset: { id } }); return; }
    this.md = null; this.select(id);
  }
  // ---------- the tools on a piece: feed it, move levels onto it, its look, runes, offer it, give it ----------
  modeHtml(it) { const k = this.md.k; return k === 'feed' ? this.feedHtml(it) : k === 'move' ? this.moveHtml(it) : k === 'look' ? this.lookHtml(it) : k === 'runes' ? this.runesHtml(it) : k === 'offer' ? this.offerHtml(it) : this.giveHtml(it); }
  feedHtml(it) {
    const F = this.feedSum(), pv = F.pv || xpPreview(it, 0), uc = pv.lvl >= MAX_LVL ? 0 : upCost(it, pv.lvl), k = uc ? Math.min(100, Math.round(pv.xp / uc * 100)) : 100;
    const G = [...RARITY.map((R, r) => ({ g: String(r), name: R.name, col: R.col })), { g: 'weak', name: 'Weaker than what you wear', col: '#ffffff' }];
    const chips = G.map(c => { const L = this.pickGroup(c.g), all = L.length && L.every(a => this.sm.has(a.id)); return `<button class="chip2${all ? ' on' : ''}" data-a="smg" data-g="${c.g}" style="--cc:${c.col}"${L.length ? '' : ' disabled'}>${c.name} <i>${L.length}</i></button>`; }).join('');
    return `<button class="ix" data-a="mdback" title="Back">✕</button><h3>Feed it <small>old pieces turn into XP</small></h3>
      <div class="fdrow">${mini(it)}<div class="fdinfo"><b>${esc(itemName(it))}</b><span>Level ${it.lvl}${pv.lvl > it.lvl ? ` → <b class="up">${pv.lvl}</b>` : ''} / ${MAX_LVL}</span>
        <div class="xpbar"><i style="width:${k}%"></i><span>${uc ? `XP ${pv.xp.toLocaleString()} / ${uc.toLocaleString()}` : 'MAX LEVEL'}</span></div></div></div>
      <p class="tip">Tap old pieces in your bag below, or pick a whole group. Every piece gives 3× the coins selling it would, as XP.</p><div class="smchips">${chips}</div>
      ${pv.waste ? `<p class="fzwarn">${pv.waste.toLocaleString()} XP is more than it needs for level ${MAX_LVL}: that part is lost.</p>` : ''}
      <p class="upnext">Worn, locked and shelf pieces can't be fed. Groups skip upgraded pieces, pieces with runes and pieces in a saved set.</p>`;
  }
  moveHtml(it) {
    const s = this.app.save, L = s.armor.filter(a => a !== it && spent(a) > 0).sort((a, b) => spent(b) - spent(a)), P = this.md.from ? s.movePlan(this.md.from, it.id) : null;
    const list = L.length ? `<div class="mvlist">${L.map(a => `<button class="iitem r${a.rar}${P && P.a === a ? ' sel' : ''}" data-a="mvpick" data-id="${a.id}" style="${rarStyle(a)}" title="${esc(RARITY[a.rar].name + ' ' + itemName(a))}">${thumbTag(a.set, a.slot, a.rar)}<i class="lv">+${a.lvl}</i>${s.isWorn(a.id) ? '<i class="worn">ON</i>' : ''}</button>`).join('')}</div>` : '<p class="tip">None of your other pieces has levels.</p>';
    const prev = P ? `<div class="mvprev"><div>${mini(P.a)}<b>+${P.a.lvl} → +0</b></div><i>➜</i><div>${mini(it)}<b>+${it.lvl} → <span class="up">+${P.pv.lvl}</span></b></div></div>
        ${P.pv.waste ? `<p class="fzwarn">It only needs part of it to reach level ${MAX_LVL}: the rest is lost.</p>` : ''}<div class="ibtns"><button class="btn orange wide" data-a="mvgo">MOVE THE LEVELS</button></div>`
      : L.length ? '<p class="tip">Tap the old piece whose levels this one gets.</p>' : '';
    return `<button class="ix" data-a="mdback" title="Back">✕</button><h3>Move levels <small>onto this ${esc(SLOT_NAME[it.slot].toLowerCase())}</small></h3>${list}${prev}
      <p class="upnext">All the coins and XP the old piece's levels cost go to this piece. The old piece goes back to level 0, and you keep it.</p>`;
  }
  lookHtml(it) {
    const s = this.app.save, cur = pieceLook(it), F = s.d.looks[it.slot] || [];
    const tile = (set, rar, code, own) => `<button class="iitem r${rar}${cur.set === set && cur.rar === rar ? ' sel' : ''}" data-a="lkpick" data-c="${code}" style="${rarStyle({ rar })}" title="${esc(own ? 'Its own look' : RARITY[rar].name + ' ' + SET_INFO[set].name + ' look')}">${thumbTag(set, it.slot, rar)}${own ? '<i class="own">OWN</i>' : ''}</button>`;
    const tiles = [tile(it.set, it.rar, 0, true)];
    SETS.forEach((set, i) => { const r = (F[i] | 0) - 1; if (r < 0) tiles.push(`<span class="iitem nolook" title="Find a ${SET_INFO[set].name} ${SLOT_NAME[it.slot].toLowerCase()} to get this look">?</span>`); else if (!(set === it.set && r === it.rar)) tiles.push(tile(set, r, lookCode(set, r), false)); });
    return `<button class="ix" data-a="mdback" title="Back">✕</button><h3>Look <small>${SLOT_NAME[it.slot]}</small></h3>
      <p class="tip">It keeps all its stats and only looks different. You get the look of every piece you have ever found (the best one of each set).</p>
      <div class="lkgrid">${tiles.join('')}</div>`;
  }
  // your loose runes, sorted by kind (in the rune order), the best tier first
  runeBag() { const s = this.app.save; return Object.keys(s.d.runes).filter(c => s.runeCount(c) > 0 && runeOf(c)).sort((a, b) => RUNE_ORDER.indexOf(runeOf(a).kind) - RUNE_ORDER.indexOf(runeOf(b).kind) || runeOf(b).tier - runeOf(a).tier); }
  runesHtml(it) {
    const s = this.app.save, n = SOCKETS[it.rar], rn = it.rn || [], free = rn.length < n;
    const slots = Array.from({ length: n }, (_, i) => { const c = rn[i]; return c ? `<div class="rslot on t${runeOf(c).tier}"><img src="${runeIcon(c, 64)}" alt=""><div><b>${esc(runeName(c))}</b><small>${esc(runeText(c))}</small></div><button class="rx" data-a="rnout" data-i="${i}" title="Take it out: it goes back into your rune bag">✕</button></div>` : '<div class="rslot"><i>+</i><div><b>Empty slot</b><small>Tap one of your runes below to put it here</small></div></div>'; }).join('');
    const bag = this.runeBag();
    const list = bag.length ? `<div class="rbag">${bag.map(c => `<button class="rune t${runeOf(c).tier}" data-a="rnin" data-c="${c}"${free ? '' : ' disabled'} title="${esc(runeText(c))}"><img src="${runeIcon(c, 64)}" alt=""><b>${esc(runeName(c))}</b><i>×${s.runeCount(c)}</i></button>`).join('')}</div>${free ? '' : '<p class="tip">All its slots are full. Take a rune out to put another one in.</p>'}`
      : '<p class="tip">You have no runes yet. The smith makes runes from old armor.</p>';
    return `<button class="ix" data-a="mdback" title="Back">✕</button><h3>Runes <small>${rn.length}/${n} slots</small></h3><div class="rslots">${slots}</div>
      <h4>Your runes</h4>${list}<div class="ibtns"><button class="btn purple wide" data-a="gorunes">◆ GO TO THE RUNE FORGE</button></div>
      <p class="upnext">Runes work while you wear the piece. Taking one out is free: it goes back into your rune bag.</p>`;
  }
  offerHtml(it) {
    const s = this.app.save, B = s.d.boons, full = B.length >= BOON_MAX;
    const cur = B.length ? `<h4>Your next run (${B.length}/${BOON_MAX})</h4><ul class="tlist">${B.map(b => `<li style="--sc:#ff8a2a"><b>🔥 ${esc(boonText(SLOTS[b[0]], b[1]))}</b> · ${RARITY[b[1]].name} ${SLOT_NAME[SLOTS[b[0]]].toLowerCase()}</li>`).join('')}</ul>` : '';
    return `<button class="ix" data-a="mdback" title="Back">✕</button><h3>Offer it <small>to the forge</small></h3>
      <div class="ofrow">${mini(it)}<i>➜</i><div class="ofout"><small>Your next run</small><b>🔥 ${esc(boonText(it.slot, it.rar))}</b></div></div>
      <p class="tip">It burns up in the smith's forge, and your next run starts with this boost for the whole run. The slot decides the boost, the rarity how big it is.</p>${cur}
      <div class="ibtns"><button class="btn orange wide" data-a="ofgo"${full ? ' disabled' : ''}>${full ? `${BOON_MAX} OFFERINGS ALREADY` : 'OFFER IT'}</button></div>
      <p class="upnext">Helmet: crit chance · Chest: max HP · Gloves: damage · Legs: defense · Boots: move speed</p>`;
  }
  giveHtml(it) {
    const L = this.party();
    return `<button class="ix" data-a="mdback" title="Back">✕</button><h3>Give it <small>to a friend</small></h3>
      <div class="ofrow">${mini(it)}<div class="ofout"><small>${RARITY[it.rar].name} · Level ${it.lvl}</small><b>${esc(itemName(it))}</b></div></div>
      ${L.length ? `<p class="tip">Who gets it?</p><div class="gvlist">${L.map(p => `<button class="gv" data-a="gvgo" data-id="${esc(p.id)}" data-name="${esc(p.name)}" style="--pc:${p.color}"><i></i><b>${esc(p.name)}</b></button>`).join('')}</div>` : '<p class="tip">Nobody else is in your party right now.</p>'}
      <p class="upnext">Your friend gets it with its level and its look. Its runes stay with you.</p>`;
  }
  modeAct(a, b) {
    const s = this.app.save, au = this.app.audio, M = this.md, it = s.item(M.id), fx = this.stage.fx;
    const sure = (txt, re) => { if (b.classList.contains('confirm')) return true; b.classList.add('confirm'); b.textContent = txt || 'SURE? TAP AGAIN'; clearTimeout(this.cfT); this.cfT = setTimeout(() => { if (this.on) (re || (() => this.renderCard()))(); }, 2500); return false; };
    if (a === 'mdback' || !it) { this.md = null; this.sm = null; if (it) this.sel = it.id; au.ui('back'); this.render(); return; }
    const slotAt = () => new THREE.Vector3(BX, VIEWS[it.slot].y, BZ + 0.3), worn = s.isWorn(it.id);
    if (a === 'mvpick') {
      const x = s.item(+b.dataset.id); if (!x || x === it || spent(x) <= 0) { au.ui('deny'); if (x && x !== it) this.why('That piece has no levels to move'); return; }
      M.from = x.id; au.ui('click');
    } else if (a === 'mvgo') {
      const P = s.movePlan(M.from, it.id); if (!P) { au.ui('deny'); return; }
      if (!sure()) return;
      const from = P.a, both = s.isWorn(from.id) || worn, r = s.moveLevels(from.id, it.id); if (!r) { au.ui('deny'); return; }
      if (both) this.app.gearChanged();
      this.md = null; this.sel = it.id; this.slotF = it.slot; this.setView('fuse'); this.dress(); au.ui('whoosh');
      this.startAbsorb([from], slotAt(), { col: '#ffd23f', end: () => { this.setView(it.slot); this.upFx(it.slot, r.up ? `+${r.up} LEVEL${r.up > 1 ? 'S' : ''}!` : `+${r.xp.toLocaleString()} XP`); au.ui('upgrade'); this.bean.play('cheer', { dur: 0.9 }); } });
    } else if (a === 'lkpick') {
      if (!s.setLook(it.id, +b.dataset.c)) { au.ui('deny'); return; }
      if (worn) this.app.gearChanged();
      this.dress(); const L = pieceLook(it); this.fxRing(RARITY[L.rar].col); au.ui('equip', L.rar); this.bean.play('twirl', { dur: 0.7 });
    } else if (a === 'rnin') {
      const c = b.dataset.c; if (!s.socket(it.id, c)) { au.ui('deny'); return; }
      if (worn) this.app.gearChanged();
      this.upFx(it.slot, '◆ ' + runeName(c)); fx.burst('magic', BX, VIEWS[it.slot].y, BZ + 0.4, { cols: RUNES[runeOf(c).kind].icon[1], n: 16 }); au.ui('chime');
    } else if (a === 'rnout') {
      if (!s.unsocket(it.id, +b.dataset.i)) { au.ui('deny'); return; }
      if (worn) this.app.gearChanged(); au.ui('back');
    } else if (a === 'gorunes') { this.md = null; this.sk = 'runes'; this.setTab('smith'); return; }
    else if (a === 'ofgo') {
      const g = guardWhy(s, it); if (g || s.d.boons.length >= BOON_MAX) { au.ui('deny'); this.why(g || `You already offered ${BOON_MAX} pieces`); return; }
      if ((it.rar >= 3 || it.lvl || (it.rn && it.rn.length)) && !sure()) return;
      const slot = it.slot, rar = it.rar; if (!s.offer(it.id)) { au.ui('deny'); return; }
      this.app.gearChanged(); this.md = null; this.sel = 0; this.slotF = null; this.setView('smith'); this.dress(); au.ui('whoosh');
      this.startAbsorb([it], FORGE_IN, { col: '#ff7a1a', fire: true, end: () => {
        fx.burst('fire', FORGE_IN.x, FORGE_IN.y, FORGE_IN.z, { n: 30, scale: 1.4 }); fx.burst('embers', FORGE_IN.x, FORGE_IN.y + 0.3, FORGE_IN.z, { n: 16 });
        fx.light({ x: FORGE.x, y: FORGE.y + 0.6, z: FORGE.z + 0.6, col: '#ff8a2a', i: 8, d: 7, dur: 0.7 }); this.flashK = 0.18; this.stage.post.fx.flashCol.set('#ff8a2a');
        fx.num(FORGE.x, FORGE.y + 1, FORGE.z + 0.3, '🔥 ' + boonText(slot, rar), 'lvup'); au.ui('surge'); if (this.smith) { this.smith.play('cheer', { dur: 0.9 }); this.smith.say('joy', 1.4); }
      } });
    } else if (a === 'gvgo') {
      if (!sure('SURE? TAP AGAIN')) return;
      const name = b.dataset.name || 'your friend'; if (!this.app.giveTo || !this.app.giveTo(b.dataset.id, it.id)) { au.ui('deny'); this.why('That did not work. Is your friend still in the party?'); return; }
      this.md = null; this.sel = 0; this.slotF = null; this.setView('full'); this.dress(); au.ui('whoosh');
      this.startAbsorb([it], new THREE.Vector3(BX + 0.6, 4.6, BZ + 1.2), { col: '#7ae8ff', end: () => { fx.num(BX, 2.1, BZ + 0.5, '🎁 Sent to ' + name + '!', 'lvup'); fx.burst('magic', BX + 0.6, 4.4, BZ + 1.2, { cols: ['#ffffff', '#7ae8ff', '#c79bff'], n: 20 }); au.ui('chime'); } });
    }
    this.render();
  }
  // feeding: the picked pieces fly into the piece on your bean and turn into levels
  feedGo(b) {
    const s = this.app.save, au = this.app.audio, it = s.item(this.md.id), F = this.feedSum();
    if (!it || !F.n) { au.ui('deny'); return; }
    if (F.big && !b.classList.contains('confirm')) { b.classList.add('confirm'); b.textContent = 'SURE? TAP AGAIN'; clearTimeout(this.cfT); this.cfT = setTimeout(() => { if (this.on) this.renderBar(); }, 2500); return; }
    const L = [...this.sm].map(id => s.item(id)).filter(x => x && !s.guarded(x) && x !== it), worn = s.isWorn(it.id), r = s.feed(it.id, L.map(x => x.id)); if (!r) { au.ui('deny'); return; }
    if (worn && r.up) this.app.gearChanged();
    this.sm = null; this.md = null; this.sel = it.id; this.slotF = it.slot; this.setView('fuse'); this.dress(); au.ui('whoosh');
    this.startAbsorb(L, new THREE.Vector3(BX, VIEWS[it.slot].y, BZ + 0.3), { col: RARITY[it.rar].col, end: () => {
      this.setView(it.slot); this.upFx(it.slot, r.up ? `+${r.up} LEVEL${r.up > 1 ? 'S' : ''}!` : `+${r.xp.toLocaleString()} XP`); au.ui(r.up ? 'upgrade' : 'equip', it.rar);
      this.bean.play('cheer', { dur: 0.9 }); this.bean.say('joy', 1.4);
    } });
    this.render();
  }
  // ---------- the smith: a new quality, another set, and the rune forge ----------
  smithHtml() {
    const tabs = `<div class="sktabs"><button data-a="skp" data-p="reforge" class="${this.sk === 'reforge' ? 'on' : ''}">🔨 Reforge</button><button data-a="skp" data-p="runes" class="${this.sk === 'runes' ? 'on' : ''}">◆ Rune forge</button></div>`;
    return tabs + (this.sk === 'runes' ? this.forgeHtml() : this.reforgeHtml());
  }
  reforgeHtml() {
    const s = this.app.save, it = s.item(this.sel), R = s.d.roll, other = R && (!it || R.id !== it.id) && s.item(R.id);
    const wait = other ? `<p class="tip">A new quality is waiting for your <b>${esc(itemName(other))}</b>. Keep it or the old one first.</p><div class="ibtns"><button class="btn orange wide" data-a="sqshow">SHOW IT</button></div>` : '';
    if (!it) return `<h3>The smith <small>you have <em class="dust"></em>${s.d.dust.toLocaleString()} stardust</small></h3><p class="tip">Pick a piece in your bag below. The smith can give it a new quality, or forge it into another set. He is paid in stardust: you get it every time you sell armor.</p>${wait}`;
    const q = Math.round(it.q * 100), c = REROLL[it.rar], rolled = R && R.id === it.id;
    const head = `<div class="ihead sk" style="${rarStyle(it)}">${thumbTag(it.set, it.slot, it.rar)}<div><em>${RARITY[it.rar].name} · ${SLOT_NAME[it.slot]}</em><h2>${esc(itemName(it))}</h2><small>${SET_INFO[it.set].name} set · Level ${it.lvl}/${MAX_LVL} · Quality ${q}%</small></div></div>`;
    const qual = rolled ? `<div class="sqroll"><div><small>OLD</small><b>${q}%</b></div><i>➜</i><div class="${this.ham ? '' : R.q > q ? 'up' : R.q < q ? 'dn' : ''}"><small>NEW</small><b>${this.ham ? '…' : R.q + '%'}</b></div></div><div class="ibtns"><button class="btn green" data-a="sqkeep">KEEP NEW</button><button class="btn ghost" data-a="sqold">KEEP OLD</button></div>`
      : other ? wait
      : `<div class="ibtns"><button class="btn orange wide" data-a="sqgo"${s.d.dust >= c ? '' : ` disabled title="You need ${c - s.d.dust} more stardust"`}>NEW QUALITY <em class="dust"></em>${c}</button></div>`;
    const sets = SETS.filter(x => x !== it.set).map(x => { const ok = s.knowsSet(x), cost = reforgeCost(it, x); return `<button class="sset${ok && s.d.dust < cost ? ' poor' : ''}" data-a="ssgo" data-s="${x}" style="--sc:${SET_COL[x]}"${ok ? '' : ' disabled'} title="${ok ? `Forge it into the ${SET_INFO[x].name} set` : `Find a piece of the ${SET_INFO[x].name} set first`}"><b>${SET_INFO[x].name}</b><small>${ok ? `<em class="dust"></em>${cost}` : '🔒 not found yet'}</small></button>`; }).join('');
    return `<button class="ix" data-a="close" title="Back">✕</button>${head}
      <h4>Quality</h4><p class="tip">The smith rolls a new quality between 90% and 110%. Then you choose: keep the new one or the old one.</p>${qual}
      <h4>Change set</h4><p class="tip">Forge it into another set you have found. It keeps its rarity, level, quality and runes.</p><div class="ssets">${sets}</div>`;
  }
  forgeHtml() {
    const s = this.app.save, k = this.skRune, D = RUNES[k], L = s.weakest(RUNE_MAKE), ok = L.length >= RUNE_MAKE;
    const kinds = RUNE_ORDER.map(x => { const n = [1, 2, 3].reduce((t, r) => t + s.runeCount(x + r), 0); return `<button class="rkind${x === k ? ' on' : ''}" data-a="rkpick" data-k="${x}" title="${esc(RUNES[x].name)}"><img src="${runeIcon(x + '1', 64)}" alt=""><b>${esc(RUNES[x].name)}</b>${n ? `<i>${n}</i>` : ''}</button>`; }).join('');
    const tiers = [1, 2, 3].map(t => `<div class="rtier t${t}"><b>${TIER_NAME[t]}</b><span>${esc(D.desc(D.v[t - 1]))}</span><i>×${s.runeCount(k + t)}</i></div>`).join('');
    const ups = [1, 2].map(t => { const c = k + t, n = s.runeCount(c), cost = RUNE_UP[t]; return `<button class="btn blue" data-a="rup" data-c="${c}"${n >= 3 && s.d.dust >= cost ? '' : ' disabled'}>${TIER_NAME[t]} → ${TIER_NAME[t + 1]}<small>${Math.min(n, 3)}/3 · <em class="dust"></em>${cost}</small></button>`; }).join('');
    return `<h3>Rune forge <small>you have <em class="dust"></em>${s.d.dust.toLocaleString()} stardust</small></h3><div class="rkinds">${kinds}</div>
      <div class="rinfo"><h4>${esc(D.name)}</h4>${tiers}</div>
      <h4>Make one</h4><div class="rmake">${ok ? L.map(a => mini(a)).join('') : '<span class="tip">Not enough old pieces</span>'}<i>➜</i><img src="${runeIcon(k + '1', 64)}" alt=""></div>
      <div class="ibtns"><button class="btn purple wide" data-a="rmake"${ok ? '' : ' disabled'}>MAKE ${esc(D.name.toUpperCase())} I</button></div>
      <p class="upnext">${ok ? `The smith melts the ${RUNE_MAKE} weakest old pieces in your bag (above).` : `You need ${RUNE_MAKE} old pieces nothing keeps: not worn, locked, upgraded, with runes or in a saved set.`}</p>
      <h4>Make it stronger: 3 runes → 1 of the next tier</h4><div class="ibtns">${ups}</div>
      <p class="upnext">Put runes into Rare and better pieces (open a piece in your bag and press RUNES) and into your weapons: every weapon has 4 rune slots, and one more for every evolved ability (Weapons tab).</p>`;
  }
  smithAct(a, b) {
    const s = this.app.save, au = this.app.audio, it = s.item(this.sel), fx = this.stage.fx, say = (t, y = 0.95) => fx.num(ANVIL.x, ANVIL.y + y, ANVIL.z + 0.2, t, 'lvup');
    const sure = txt => { if (b.classList.contains('confirm')) return true; b.classList.add('confirm'); b.innerHTML = txt || 'SURE? TAP AGAIN'; clearTimeout(this.cfT); this.cfT = setTimeout(() => { if (this.on) this.renderCard(); }, 2500); return false; };
    if (a === 'skp') { this.sk = b.dataset.p === 'runes' ? 'runes' : 'reforge'; au.ui('click'); }
    else if (a === 'rkpick') { if (RUNES[b.dataset.k]) this.skRune = b.dataset.k; au.ui('click'); }
    else if (a === 'sqshow') { const R = s.d.roll; if (R && s.item(R.id)) { this.sel = R.id; this.dress(); } au.ui('click'); }
    else if (a === 'sqgo') {
      const q = it ? s.rollQuality(it.id) : null; if (q === null) { au.ui('deny'); return; }
      this.hammer(() => { say(q + '%'); au.ui(q > Math.round(it.q * 100) ? 'upgrade' : 'click'); this.render(); });
    } else if (a === 'sqkeep' || a === 'sqold') {
      const R = s.d.roll, x = R && s.item(R.id), keep = a === 'sqkeep'; if (!s.keepRoll(keep)) { au.ui('deny'); return; }
      if (x && keep && s.isWorn(x.id)) this.app.gearChanged();
      if (x && keep) { say('Quality ' + Math.round(x.q * 100) + '%'); au.ui('equip', x.rar); } else au.ui('back');
    } else if (a === 'ssgo') {
      const set = b.dataset.s; if (!it || !s.knowsSet(set)) { au.ui('deny'); return; }
      const cost = reforgeCost(it, set); if (s.d.dust < cost) { au.ui('deny'); this.why(`You need ${cost - s.d.dust} more stardust`); return; }
      if (!sure('<b>SURE?</b><small>tap again</small>')) return;
      if (!s.reforge(it.id, set)) { au.ui('deny'); return; }
      if (s.isWorn(it.id)) this.app.gearChanged();
      this.hammer(() => { this.dress(); this.fxRing(SET_COL[set]); say(SET_INFO[set].name + '!'); au.ui('equip', it.rar); this.render(); });
    } else if (a === 'rmake') {
      const L = s.weakest(RUNE_MAKE), kind = this.skRune; if (L.length < RUNE_MAKE) { au.ui('deny'); return; }
      if (L.some(x => x.rar >= 3) && !sure()) return;
      const c = s.makeRune(kind, L.map(x => x.id)); if (!c) { au.ui('deny'); return; }
      if (L.some(x => x.id === this.sel)) this.sel = 0;
      au.ui('whoosh');
      this.startAbsorb(L, FORGE_IN, { col: '#ff7a1a', fire: true, end: () => {
        fx.burst('fire', FORGE_IN.x, FORGE_IN.y, FORGE_IN.z, { n: 20 });
        this.hammer(() => { say('◆ ' + runeName(c) + '!'); fx.burst('magic', ANVIL.x, ANVIL.y + 0.3, ANVIL.z, { cols: RUNES[kind].icon[1], n: 26 }); au.ui('chime'); this.render(); });
      } });
    } else if (a === 'rup') {
      const n = s.upRune(b.dataset.c); if (!n) { au.ui('deny'); return; }
      this.hammer(() => { say('◆ ' + runeName(n) + '!'); fx.burst('magic', ANVIL.x, ANVIL.y + 0.3, ANVIL.z, { cols: RUNES[runeOf(n).kind].icon[1], n: 34 }); au.ui('chime'); this.render(); });
    }
    this.render();
  }
  // the smith slams the anvil: sparks fly and cb runs when the hammer lands (idle: a little tap now and then)
  hammer(cb, idle) {
    const sm = this.smith, tok = ++this.hamTok, A = this.app.audio;
    const hit = () => {
      if (tok !== this.hamTok) return; const fx = this.stage.fx;
      if (!idle) { this.ham = false; this.busy = false; }
      fx.burst('sparks', ANVIL.x, ANVIL.y + 0.14, ANVIL.z, { cols: SPARK, n: idle ? 6 : 24, scale: idle ? 0.6 : 1 });
      try { if (A.ctx && A.ctx.state === 'running') A.fire('clang', null, null, idle ? 0.22 : 1, undefined, 0); } catch (e) {}
      if (idle) return;
      fx.light({ x: ANVIL.x, y: ANVIL.y + 0.5, z: ANVIL.z + 0.3, col: '#ffb03a', i: 5, d: 5, dur: 0.3 }); fx.ring({ x: ANVIL.x, z: ANVIL.z, r0: 0.2, r1: 1.4, dur: 0.35, cols: SPARK }); this.stage.shake(0.12);
      if (cb) cb();
    };
    if (!idle) { this.busy = true; this.ham = true; setTimeout(() => { if (this.ham && tok === this.hamTok) hit(); }, 1500); }
    if (sm) sm.play('slam', { speed: idle ? 0.9 : 1.3, onHit: hit }); else hit();
  }
  // ---------- pieces that fly: into the bean (feeding, levels), into the forge (offerings, runes) or up and away (gifts) ----------
  startAbsorb(items, to, o = {}) {
    const n = Math.min(items.length, 14), gap = Math.min(0.09, 0.6 / Math.max(1, n));
    this.busy = true; this.drag = null;
    this.abs = { t: 0, to: to.clone(), col: o.col || '#ffd23f', fire: !!o.fire, end: o.end || null, dur: 0.35 + gap * (n - 1) + 0.55,
      S: items.slice(0, n).map((it, i) => ({ sp: this.sprite(it), a: i / Math.max(1, n) * TAU, d: 0.35 + gap * i, col: RARITY[it.rar].col, y: rand(-0.15, 0.2), done: false })) };
    $('inv').classList.add('evolving');
  }
  stepAbsorb(dt) {
    const A = this.abs, t = A.t += dt, fx = this.stage.fx, F0 = FZ_AT;
    for (const S of A.S) {
      if (S.done) continue;
      const k0 = Math.min(1, t / 0.3), k = clamp((t - S.d) / 0.5, 0, 1), e = k * k * (3 - 2 * k), ang = S.a + t * 2.4, r = 0.85 * (1 - e);
      const x = lerp(F0.x + Math.cos(ang) * r, A.to.x, e), z = lerp(F0.z + Math.sin(ang) * r * 0.6, A.to.z, e), y = lerp(F0.y + S.y, A.to.y, e) + Math.sin(e * Math.PI) * 0.7;
      S.sp.position.set(x, y, z); S.sp.scale.setScalar(Math.max(0.001, 0.46 * k0 * (1 - 0.65 * e)));
      if (k > 0 && Math.random() < 0.7) fx.spawn({ x, y, z, vx: 0, vy: rand(0, 0.3), vz: 0, life: 0.35, s0: 0.1, s1: 0.02, col: A.fire && Math.random() < 0.5 ? '#ffb03a' : S.col, f: 2, add: true });
      if (k >= 1) { S.done = true; S.sp.visible = false; fx.burst('sparks', A.to.x, A.to.y, A.to.z, { cols: ['#ffffff', S.col, A.col], n: 8 }); if (A.fire) fx.burst('fire', A.to.x, A.to.y, A.to.z, { n: 6 }); }
    }
    if (t >= A.dur) { const e = A.end; this.endAbsorb(); if (e) e(); }
  }
  endAbsorb(quiet) {
    const A = this.abs; if (!A) return;
    for (const S of A.S) { this.grp.remove(S.sp); S.sp.material.dispose(); }
    this.abs = null; this.busy = false; $('inv').classList.remove('evolving');
    if (!quiet && this.on) this.render();
  }
  // ---------- weapons ----------
  renderWList() {
    const s = this.app.save, box = $('iWList'), sl = box.scrollLeft; box.innerHTML = '';
    for (const id of WEAPON_ORDER) {
      if (!s.owns(id)) continue;
      const W = WEAPONS[id], lv = s.wlvl(id), b = document.createElement('button');
      b.className = 'wcard own' + (this.wsel === id ? ' on' : ''); b.style.setProperty('--c1', W.col[1]); b.style.setProperty('--c2', W.col[2]);
      const nr = s.wRunes(id).length;
      b.innerHTML = `<i class="sw"></i><b>${esc(W.name)}</b><small>${this.app.me.wid === id ? 'EQUIPPED' : esc(W.tier)}</small><span class="lv${evoCount(lv) ? ' evo ev' + topEvo(lv) : ''}">Lv ${lv}</span>${nr ? `<em class="wrn" title="${nr} rune${nr > 1 ? 's' : ''}">◆${nr}</em>` : ''}`;
      b.addEventListener('click', () => { if (this.busy || this.wsel === id) return; this.wsel = id; this.evPick = null; this.wrSel = null; this.pvEvo = true; this.showWeapon(id); this.wyawV = 7; this.renderWList(); this.renderWCard(); this.app.audio.ui('click'); });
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
      : nxS ? `<b class="evc ev${nxS}">Level ${lv + 1}: your ${nxS} ${VERB[nxS]} into ${esc(abilOf(id, nxS).ev.name)}!</b> · +1 ◆ rune slot`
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
      ${this.wRunesHtml(id, lv)}
      <div class="evsec ev${slot}${done ? ' done' : ''}">
        <div class="evhead"><span>${head}</span><div class="evtabs">${tabs}</div></div>
        <div class="etile"><img src="${icon(EI.icon[0], EI.icon[1] || EI.elem, 96)}" alt=""><div><em>${sub}</em><b>${done ? esc(ev.name) : `${esc(def.name)} <span class="arrow">➜</span> ${esc(ev.name)}`}</b><p>${esc(ev.desc)} Also ${tierPerks(slot)}.</p></div></div>
        <div class="pvbox" id="iPv"><div class="pvtop"><span class="pvlive">LIVE</span><span class="pvname" id="iPvName"></span></div>
          <div class="pvbar"><div class="pvseg"><button data-pv="0">NORMAL</button><button data-pv="1">${SHOUT[slot]}</button></div><button class="pvic" data-pv="snd" title="Sound on / off"></button><button class="pvic" data-pv="re" title="Play it again">${SVG.re}</button></div></div>
      </div>`;
    $('iWUp').addEventListener('click', () => this.upWeapon());
    const u = $('iWUse'); if (u) u.addEventListener('click', () => this.useWeapon());
    this.bindWRunes();
    for (const b of $('iWCard').querySelectorAll('[data-ev]')) b.addEventListener('click', () => { if (this.busy || b.dataset.ev === slot) return; this.evPick = b.dataset.ev; this.pvEvo = true; this.renderWCard(); this.app.audio.ui('click'); });
    // the live video: one canvas that moves into every new card
    if (!this.pv) this.pv = new AbilityPreview(this.app);
    const box = $('iPv'); box.prepend(this.pv.canvas); this.pvSlot = slot;
    for (const b of box.querySelectorAll('[data-pv]')) b.addEventListener('click', () => this.pvAct(b.dataset.pv));
    this.syncPv();
  }
  // ---------- weapon runes: 4 slots, and one more for every evolved ability (E 5, R 10, T 15, V 20), so 8 in all ----------
  // tap a rune to see it (and take it out), tap + to pick one from your bag, tap a locked slot to see when it opens
  wRunesHtml(id, lv) {
    const s = this.app.save, L = s.wRunes(id), n = wRuneSlots(lv), sel = this.wrSel, bag = this.runeBag(), nx = SLOTS4[n - 4];
    const tiles = Array.from({ length: W_RUNES }, (_, i) => {
      if (i >= n) { const x = SLOTS4[i - 4]; return `<button class="wrs lock ev${x}${sel === i ? ' sel' : ''}" data-wr="lock" data-i="${i}" title="Opens at level ${EVO_AT[x]}, when ${x} evolves"><b>${x}</b><small>Lv ${EVO_AT[x]}</small></button>`; }
      const c = L[i]; if (c) { const R = runeOf(c); return `<button class="wrs on t${R.tier}${sel === i ? ' sel' : ''}" data-wr="pick" data-i="${i}" title="${esc(runeName(c) + ': ' + runeText(c))}"><img src="${runeIcon(c, 64)}" alt=""><em>${TIER_NAME[R.tier]}</em></button>`; }
      return `<button class="wrs free${sel === 'add' ? ' sel' : ''}${bag.length ? ' can' : ''}" data-wr="add" title="Put a rune here"><i>+</i></button>`;
    }).join('');
    let body;
    if (typeof sel === 'number' && sel >= n) {
      const x = SLOTS4[sel - 4], left = EVO_AT[x] - lv;
      body = `<div class="wrinfo ev${x}"><b>🔒 ${x} slot</b><small>It opens at level ${EVO_AT[x]}, when ${x} ${VERB[x]} into ${esc(abilOf(id, x).ev.name)}${left > 0 ? ` · ${left} level${left > 1 ? 's' : ''} to go` : ''}.</small></div>`;
    } else if (typeof sel === 'number' && L[sel]) {
      const c = L[sel];
      body = `<div class="rslot on t${runeOf(c).tier}"><img src="${runeIcon(c, 64)}" alt=""><div><b>${esc(runeName(c))}</b><small>${esc(runeText(c))}</small></div><button class="rx" data-wr="out" data-i="${sel}" title="Take it out: it goes back into your rune bag">✕</button></div>`;
    } else if (sel === 'add') {
      body = bag.length ? `<div class="rbag">${bag.map(c => `<button class="rune t${runeOf(c).tier}" data-wr="in" data-c="${c}" title="${esc(runeText(c))}"><img src="${runeIcon(c, 64)}" alt=""><b>${esc(runeName(c))}</b><i>×${s.runeCount(c)}</i></button>`).join('')}</div>`
        : '<p class="tip">You have no runes in your bag. The smith makes runes from old armor.</p><div class="ibtns"><button class="btn purple wide" data-wr="forge">◆ GO TO THE RUNE FORGE</button></div>';
    } else {
      // what all its runes do together, with the armor you wear: at the max (MAX) a rune only adds what is left up to it
      const eqA = s.equipped(), T0 = armorTotals(eqA), T1 = armorTotals(eqA, L), sums = runeSums(L);
      body = sums.length ? `<ul class="wrsum">${sums.map(({ kind, v }) => {
        const D = RUNES[kind], k = D.stat || kind, top = !!T1.over[k], add = top ? Math.max(0, Math.round((D.stat ? T1.S[k] - T0.S[k] : T1.X[k] - T0.X[k]) * 10) / 10) : v;
        return `<li style="--rc:${D.icon[1][1]}"><b>${esc(D.name)}</b> ${esc(D.desc(add))}${top ? ` <em class="cap" title="That is the most it can give: ${runeMax(kind)}% with your armor and all your runes">MAX ${runeMax(kind)}%</em>` : ''}</li>`; }).join('')}</ul>`
        : `<p class="tip">${bag.length ? 'Tap + to put a rune in.' : 'The smith makes runes from old armor.'} Runes work in every run you play with this weapon.</p>`;
    }
    return `<div class="wrsec"><div class="wrhead"><span>◆ RUNES <b>${L.length}/${n}</b></span><small>${n < W_RUNES ? `+1 slot at level ${EVO_AT[nx]} (${nx})` : 'All 8 slots open!'}</small></div><div class="wrgrid">${tiles}</div>${body}</div>`;
  }
  bindWRunes() { const box = $('iWCard').querySelector('.wrsec'); if (box) for (const b of box.querySelectorAll('[data-wr]')) b.addEventListener('click', () => this.wrAct(b.dataset.wr, b)); }
  // only the rune section changes (the live video keeps playing)
  renderWRunes() { const box = $('iWCard').querySelector('.wrsec'); if (!box) return this.renderWCard(); box.outerHTML = this.wRunesHtml(this.wsel, this.app.save.wlvl(this.wsel)); this.bindWRunes(); }
  wrAct(a, b) {
    if (this.busy) return;
    const s = this.app.save, id = this.wsel, au = this.app.audio, fx = this.stage.fx, eq = this.app.me.wid === id;
    if (a === 'pick' || a === 'lock') { const i = +b.dataset.i; this.wrSel = this.wrSel === i ? null : i; au.ui('click'); }
    else if (a === 'add') { this.wrSel = this.wrSel === 'add' ? null : 'add'; au.ui('click'); }
    else if (a === 'in') {
      const c = b.dataset.c; if (!s.wSocket(id, c)) { au.ui('deny'); return; }
      if (eq) this.app.gearChanged();
      const cols = RUNES[runeOf(c).kind].icon[1];
      fx.burst('magic', WX, WY, WZ, { cols, n: 18 }); fx.ring({ x: WX, z: WZ, r0: 0.3, r1: 1.7, dur: 0.45, cols }); fx.light({ x: WX, y: WY, z: WZ, col: cols[1], i: 4, d: 6, dur: 0.35 });
      fx.num(WX, WY + 1.3, WZ, '◆ ' + runeName(c), 'lvup'); this.wyawV = 8; au.ui('chime');
      if (s.wRunes(id).length >= s.wSlots(id) || !this.runeBag().length) this.wrSel = null;     // full (or no runes left): show what they do
    } else if (a === 'out') {
      if (!s.wUnsocket(id, +b.dataset.i)) { au.ui('deny'); return; }
      if (eq) this.app.gearChanged(); this.wrSel = null; au.ui('back');
    } else if (a === 'forge') { this.wrSel = null; this.md = null; this.sk = 'runes'; au.ui('click'); this.setTab('smith'); return; }
    this.renderWRunes(); if (a === 'in' || a === 'out') this.renderWList();
    // on a small screen the picker can open below the fold: bring the rune section into view
    if (this.wrSel !== null) { const el = $('iWCard').querySelector('.wrsec'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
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
    $('evoRune').textContent = `◆ +1 rune slot! Your ${W.name} has ${wRuneSlots(EVO_AT[sl])} of 8 now.`;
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
  coinsFx(v, d) {
    const fx = this.stage.fx; fx.burst('coins', BX, 1.1, BZ + 0.4, { n: 18 }); fx.num(BX, 1.6, BZ + 0.5, '+' + v.toLocaleString(), 'lvup');
    if (d) { fx.burst('magic', BX, 1.1, BZ + 0.4, { cols: ['#ffffff', '#e8d4ff', '#b07bff'], n: 8 + Math.min(22, d) }); fx.num(BX + 0.55, 1.2, BZ + 0.5, '+' + d + ' ✦', 'lvup'); }
  }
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
    if (this.abs) this.stepAbsorb(dt);
    if (this.smith) {
      this.smith.update(dt, { speed: 0, grounded: true });
      if (this.tab === 'smith' && !this.busy && !this.smith.acting) { this.smT -= dt; if (this.smT <= 0) { this.smT = rand(3.5, 6.5); this.hammer(null, true); } }
    }
    if (Math.random() < 0.3) S.fx.spawn({ x: FORGE.x + rand(-0.35, 0.35), y: FORGE.y + 0.02, z: FORGE.z + rand(-0.15, 0.3), vx: rand(-0.1, 0.1), vy: rand(0.5, 1.1), vz: 0, life: rand(0.5, 1), s0: rand(0.05, 0.09), s1: 0.01, col: Math.random() < 0.5 ? '#ffb03a' : '#ff6a1a', f: 2, add: true });
    if (this.pv && this.tab === 'weapon' && !this.busy) this.pv.update(dt);
    const F = S.post.fx;
    if (this.flashK > 0) { this.flashK = Math.max(0, this.flashK - dt * 2.2); F.flash = this.flashK; }
    F.dark = damp(F.dark, 0, 5, dt); F.sat = damp(F.sat, 1, 5, dt); F.vign = damp(F.vign, 0.3, 5, dt); F.tintK = damp(F.tintK, 0, 5, dt); F.aberr = 0; F.impact = 0;
    if (Math.random() < 0.35) S.fx.spawn({ x: OX + rand(-8, 8), y: rand(0.2, 4), z: OZ + rand(-7, 4), vx: rand(-0.2, 0.2), vy: rand(0.1, 0.4), vz: 0, life: 3, s0: 0.08, s1: 0.02, col: Math.random() < 0.5 ? '#ffd88a' : '#b98bff', a: 0.8, f: 0, fin: 0.3, fpow: 1, drag: 0.2 });
    S.update(dt, dt, BX, BZ);
    this.fillThumbs();
  }
}
