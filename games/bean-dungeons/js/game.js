// One dungeon run: the map, your bean and your party, the zombies, abilities, ultimates, waves and rewards.
// Solo or as party leader this machine runs the simulation (sim.js) and tells the others what happened;
// as a party member it sends its own actions and shows what the leader reports.
import { THREE, clamp, lerp, damp, dampAngle, wrapAngle, rand, TAU, TOUCH, fxLayer } from './engine.js';
import { dressAll, cleanCos } from './cosmetics.js';
import { Bean } from './bean.js';
import { WEAPONS, applyWeaponLvl, wRuneSlots } from './weapons.js';
import { buildMap, CUT } from './maps.js';
import { Merchant, SHOP_T, shopAfter, pickOffer } from './merchant.js';
import { reviveStep, ReviveMarks } from './revive.js';
import { PauseMarks } from './pause.js';
import { GOLD_V } from './zombies.js';
import { Sim, KINDS, DIFF, runWaves, PAINT_TINT, RUSH_N, rushWave, FINAL_GIFTS } from './sim.js';
import { AbilitySystem, ABIL, ULTS, TIERS } from './abilities.js';
import { Player, RemotePlayer, ultNeed, ULT_KILL, newMods, ULT_MIN } from './player.js';
import { Cinematics } from './cinematic.js';
import { makeBoss, BOSSES } from './boss.js';
import { Intro } from './intro.js';
import { HazardFx } from './hazards.js';
import { rollUpgrades, cardsOf, applyUpgrade, applyMods, capK, rarityOdds, runProgress } from './upgrades.js';
import { Perks, PerkLooks } from './perks.js';
import { Secrets } from './secrets.js';
import { chapter } from './story.js';
import { ELEM_COLS, PF } from './fx.js';
const PAINTS = ['#ff4ad8', '#4a8aff', '#ffd23f', '#5aff7a'];
const GOLDC = ['#fff6c0', '#ffd23f', '#ff9a1a'];   // the golden pea's sparkles
// the first time a run meets one of the newer kinds of pea, a note says how to beat it
const KIND_TIP = { bomber: 'Bomb pea! It blows up next to you: hit it from afar or roll out of the red circle.', medic: 'Medic pea! It heals the peas around it: take it out first.',
  twin: 'Twin pea! When it dies it splits into two angry halves.', guard: 'Shield pea! Its shield blocks hits from the front: hit it from the side or the back.', flyer: 'Flying pea! It swoops down on you from the air.' };   // paint splats (Paint Brush)
import { unpackArmor, applyArmor, cleanWr, applyBoons, boonText, lootItem, mapSet, salvageValue, dustOf, itemName, RARITY, SETS, SLOTS } from './armor.js';
// the colours of the armor effects (splashes, lightning, rends, curses, overclock sparks)
const ARM_COLS = { water: ['#f0ffff', '#5ae8ff', '#1a8ab8'], shock: ['#ffffff', '#bff4ff', '#3a8aff'], void: ['#ffe0ff', '#d86bff', '#4a1a8a'], sand: ['#fff4d0', '#ffd060', '#a8641a'], gear: ['#fff6d0', '#ffb02a', '#c2400a'] };

const ST = ['rise', 'move', 'wind', 'lunge', 'rec', 'dead'];
// spit and boss projectiles: core colour, rim colour, trail colour per element (each map has its own spit)
const PROJ = { poison: ['#5aff3a', '#e0ffb0', '#7dff4a'], ice: ['#7fd8ff', '#f0fcff', '#bdf1ff'], void: ['#a46bff', '#f0e0ff', '#c79bff'], fire: ['#ff8a1a', '#fff3c0', '#ffb04a'],
  water: ['#2ad0f0', '#e8ffff', '#8af0ff'], spark: ['#ffb02a', '#fff6d0', '#ffd27a'], sand: ['#d8a85a', '#fff0c0', '#f0d08a'], shock: ['#5ae8ff', '#ffffff', '#c8f8ff'] };
const LOCK_MSG = { crystal: 'The cave seals behind you!', forest: 'Thorny roots close the way behind you!', frost: 'Walls of ice seal the way behind you!', grave: 'The crypt gates slam shut behind you!', lava: 'Molten rock seals the way behind you!',
  temple: 'Coral grows over the door behind you!', foundry: 'Iron shutters slam down behind you!', tomb: 'A stone slab grinds shut behind you!', spire: 'A wall of lightning seals the way behind you!', void: 'The rift closes behind you!' };
const ROOM_WORD = { crystal: 'cave room', forest: 'clearing', frost: 'ice cave', grave: 'crypt yard', lava: 'cavern', temple: 'flooded hall', foundry: 'workshop', tomb: 'burial chamber', spire: 'storm deck', void: 'island' };
const _sA = { x: 0, y: 0, vis: true }, _sB = { x: 0, y: 0, vis: true }, _gp = { x: 0, z: 0 };
const segD = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1) : 0; return Math.hypot(px - ax - dx * t, py - ay - dy * t); };
const MODEL_KIND = {}; for (const k in KINDS) for (const m of KINDS[k].models) MODEL_KIND[m] = k;

export class Game {
  // cfg: { map, mode, diff, seed, host, me: { id, name, color, wid, mods }, party: [{ id, name, color, wid }] }
  constructor(app, cfg) {
    this.app = app; this.cfg = cfg; this.stage = app.stage; this.input = app.input; this.ui = app.ui; this.audio = app.audio; this.net = app.net;
    this.map = buildMap(cfg.map, cfg.mode, cfg.seed); this.stage.setMap(this.map); this.stage.fx.clear();     // (the seed places the secret cave)
    this.spec = !!cfg.spec;    // watching a friend's run from the lobby: no bean of your own in it
    this.host = cfg.host !== false && !this.spec; this.me = cfg.me.id; this.time = 0; this.hitT = 0; this.slowK = 1; this.slowT = 0; this.flashK = 0;
    this.enemies = []; this.mirror = new Map(); this.eproj = new Map(); this.state = 'play'; this.coins = 0; this.wave = 0; this.room = 0; this.kills = 0;
    this.picks = new Set(); this.boss = null; this.dead = false; this.ended = false; this.snapT = 0; this.sendT = 0; this.waveTotal = cfg.mode === 'infinity' ? 0 : cfg.mode === 'rush' ? RUSH_N : cfg.mode === 'final' ? 1 : runWaves(cfg.diff, cfg.waves); this.roomWave = 0;
    // gone / rejoinQ (leader): who left the run (by their key, so they can go back in with what they had) and who asked to go back in
    this.rmods = {}; this.ultCharge = {}; this.hitBudget = {}; this.gone = new Map(); this.rejoinQ = []; this.best = cfg.mode === 'infinity' ? (app.save.d.best[cfg.map] || 0) : cfg.mode === 'rush' ? (app.save.d.rush[cfg.map] || 0) : 0;
    this.found = [];     // armor you found this run (already in your bag)
    this.sold = { n: 0, v: 0 };   // and what your auto-sell rules sold
    this.target = 0; this.lockE = null; this.mkMarker();
    this.abil = new AbilitySystem(this); this.hzfx = new HazardFx(this); this.merch = new Merchant(this); this.revs = new ReviveMarks(this); this.pzm = new PauseMarks(this); this.goldT = 0; this.metKinds = new Set(); this.skips = new Set(); this.shopT = 0; this.lastShop = 0;
    this.tally = { bosses: 0, golden: 0, revives: 0, deaths: 0, ults: 0, secrets: 0, chests: 0, big: 0 }; this.banked = false;     // for your bean's XP and the stats page
    this.beans = [];
    // a friend on an older or newer copy of the game can hold a weapon this copy does not know: show them with the starter sword instead of failing the run
    const party = (cfg.party && cfg.party.length ? cfg.party : [cfg.me]).map(p => WEAPONS[p.wid] ? p : { ...p, wid: 'basic' });
    party.forEach((p, i) => {
      const bean = this.mkBean(p, p.id === this.me);
      const sx = this.map.start.x + (i - (party.length - 1) / 2) * 1.6, sz = this.map.start.z;
      if (p.id === this.me) { this.local = new Player(this, { ...cfg.me, bean }); this.local.x = sx; this.local.z = sz; this.local.syncBean(0.016); }
      else { const r = new RemotePlayer(this, { ...p, bean, x: sx, z: sz }); (this.remotes || (this.remotes = new Map())).set(p.id, r); }
    });
    if (!this.remotes) this.remotes = new Map();
    // watching: an invisible stand-in that never fights (everything that looks at "your" bean still works); the camera follows a friend
    if (!this.local) {
      const bean = this.mkBean(cfg.me, true); this.local = new Player(this, { ...cfg.me, bean }); this.local.x = this.map.start.x; this.local.z = this.map.start.z;
      bean.root.visible = false; bean.root.removeFromParent(); this.watchId = party[0] ? party[0].id : null; this.camSnap = true; this.downT = 0;
    }
    this.perks = new Perks(this, this.local); this.looks = new PerkLooks(this);
    this.secrets = new Secrets(this);     // the cracked wall, the hidden cave and its treasure chests     // the upgrades that act on their own, and their looks on every bean
    // the leader knows what everybody wears, so it can check their hits against their real damage
    for (const p of party) if (p.id !== this.me) this.rmods[p.id] = applyBoons(applyWeaponLvl(applyArmor(newMods(), unpackArmor(p.arm), cleanWr(p.wr).slice(0, wRuneSlots(p.wl))), p.wl), p.bn);
    if (this.host) {
      this.sim = new Sim({ map: this.map, mapId: cfg.map, mode: cfg.mode, diff: cfg.diff, waves: cfg.waves, seed: cfg.seed, players: party }, (t, d) => this.emit(t, d));
      this.enemies = this.sim.enemies;
      for (const p of party) { const P = this.sim.P.get(p.id); if (P) Object.assign(P, { x: this.map.start.x, z: this.map.start.z }); }
    }
    this.cine = new Cinematics(this);
    this.stage.snapCamera(this.local.x, this.local.z);
    this.aimP = { x: this.local.x, z: this.local.z - 5 };
    this.ui.startRun(this);
    this.roomWord = ROOM_WORD[cfg.map] || 'room';
    // the opening film (skippable); without it the run starts with the old title announcement
    this.intro = new Intro(this);
    if (this.spec) this.ui.announce('SPECTATING', 'Watching your party in ' + this.map.name + ' · you join the next run', 'big');
    else if (!this.intro.active && !cfg.late && !cfg.cont) {
      if (cfg.mode === 'infinity') this.ui.announce('INFINITY', 'Survive as long as you can', 'big');
      else if (cfg.mode === 'rush') this.ui.announce('BOSS RUSH', `Beat all ${RUSH_N} bosses, one after the other`, 'big');
      else if (cfg.mode === 'final') this.ui.announce('FINAL BATTLE', 'Professor Pod has gifts for you. Then: the Void Pod!', 'big');
      else this.ui.announce(this.map.name.toUpperCase(), (cfg.diffName || '') + ' · Walk into the first ' + this.roomWord, 'big');
    }
    this.audio.setMap(cfg.map); this.audio.setMusic('run');
  }
  get fx() { return this.stage.fx; }
  mkBean(p, me) {
    const b = new Bean({ color: p.color, ring: true, ringColor: me ? '#ffffff' : p.color });
    b.setWeapon(p.wid); this.stage.scene.add(b.root);
    dressAll(b, p.arm || 0, p.cos);     // armor (unless hidden) and the wardrobe: hat, back, skin, weapon skin
    const tr = this.fx.trail(WEAPONS[p.wid].col, 0.2); b.trailSink = (k, a, c) => tr.sink(k, a, c); b.trail = tr;
    const _sw = b.setWeapon.bind(b); b.setWeapon = (id) => { _sw(id); tr.setCols(WEAPONS[id].col); };
    this.beans.push(b);
    return b;
  }
  // ---------- the world interface used by abilities ----------
  hit(pid, hits, o = {}) {
    if (!hits.length || this.state === 'over' || (pid === this.me && this.local.pz)) return;
    const fx = this.fx, mine = pid === this.me; let sum = 0, crit = false, cx = 0, cz = 0;
    if (mine && this.perks) this.perks.mod(hits, o);      // upgrades: crit damage, Executioner, Giant Slayer, Avatar...
    // armor effects; the extra hits they make (splash, lightning, rend...) are dealt after this one
    const extra = mine && !o.armor && !o.perk && this.local.mods.armorFx ? this.armorOnHit(hits) : null;
    for (const h of hits) {
      const e = h.e; if (!h.rend) sum += h.dmg; crit = crit || h.crit; cx += e.x; cz += e.z;
      const y = 0.9 * (e.scale || 1) + (e.y || 0);
      const blk = e.kind === 'guard' && !o.ult && !h.dot && this.guardFront(e, pid);
      if (mine && blk) { fx.num(e.x, y + 0.7 * (e.scale || 1), e.z, h.dmg * KINDS.guard.guard, 'block', false); this.blockFx(e.x, e.z, true); }
      if (mine) { if (!h.rend && !blk) fx.num(e.x, y + 0.7 * (e.scale || 1), e.z, h.dmg, h.elem, h.crit); e.hit = 1; if (!this.host) { e.kx = (e.kx || 0) + h.kx * Math.min(6, h.kb || 0) * 0.6; e.kz = (e.kz || 0) + h.kz * Math.min(6, h.kb || 0) * 0.6; } }
      fx.burst('hit', e.x, y, e.z, { cols: o.cols, scale: o.heavy ? 1.25 : 0.85 });
      this.elemBurst(h.elem, e.x, y, e.z);
      if (Math.random() < 0.5) fx.burst('goo', e.x, y, e.z, { n: 3 });
    }
    cx /= hits.length; cz /= hits.length;
    if (mine) {
      if (!o.armor) { this.sfx(o.heavy ? 'heavyhit' : 'hit', cx, cz); if (crit) this.sfx('crit', cx, cz, 0.7); }
      if (!o.armor && !o.perk) { this.stage.kick(cx - this.local.x, cz - this.local.z, (o.heavy ? 0.2 : 0.09) + (crit ? 0.07 : 0)); if (crit) this.stage.punch(1.3); }
      const L = this.local; L.addUlt(sum / ultNeed(L.wid, L.mods)); L.stats.dmg += sum;
      const life = (L.mods.vamp || 0) + (L.mods.leech || 0) * (L.mods.armorK || 1); if (life) L.heal(life * sum / L.maxHp);
    }
    const list = hits.map(h => { const r = { id: h.e.id, dmg: h.dmg, elem: h.elem, crit: h.crit, kb: h.kb, kx: h.kx, kz: h.kz, stun: h.stun, slow: h.slow, freeze: h.freeze, up: h.up, float: h.float, drop: h.drop, dotK: h.dotK, durK: h.durK, burn: h.burn ? 1 : 0 }; if (h.curse) r.curse = 1; if (h.rend) r.rend = 1; if (h.exe) r.exe = 1; return r; });
    if (this.host) this.sim.applyHits(pid, list);
    else if (mine) this.net.send({ t: 'hits', l: list });
    if (extra) for (const x of extra) this.hit(pid, x.hits, { ...x.o, armor: true });
    if (mine && !o.armor && !o.perk && this.perks) this.perks.onHits(hits);     // upgrades: meteors, Stormcaller, Chaos Blade
  }
  // your armor's effects on your hits: Ember Touch sets peas on fire, Frostbite chills them, Permafrost freezes them
  // solid, Magma Heart hits burning peas harder (the leader checks that you really wear what does this).
  // The harder dungeons' sets: Overdrive hits harder with crits, Void Hunger hits hurt peas harder, Sand Curse curses
  // peas, Void Rend tears a share of a pea's HP away (the leader works out how much), Overclock cuts your cooldowns,
  // Tidal Splash, Static Charge, Thunderstrike and Undertow hit the peas around. Returns those extra hits.
  armorOnHit(hits) {
    const L = this.local, M = L.mods, k = M.armorK || 1, fx = this.fx, now = this.time, extra = [];
    const T = this.armT || (this.armT = { rend: 0, oc: 0, splash: 0, stat: 0, thun: 0, und: 0, n: 0 });
    let first = null, crit = false;
    for (const h of hits) {
      const e = h.e; if (!e || h.dot) continue; const y = 0.9 * (e.scale || 1) + (e.y || 0);
      if (!first && e.st !== 'dead') first = e; if (h.crit) crit = true;
      if (M.magma && (e.burn > 0 || (e.flags & 2))) h.dmg *= 1.25;
      if (M.overdrive && h.crit) h.dmg *= 2.4 / 1.8;
      if (M.hunger && (e.hpf ?? 1) < 0.5) { h.dmg *= 1.3; if (Math.random() < 0.35) fx.burst('magic', e.x, y, e.z, { n: 3, cols: ARM_COLS.void }); }
      if (M.curseHit && Math.random() < M.curseHit * k) { h.curse = 1; fx.burst('magic', e.x, y, e.z, { n: 6, cols: ARM_COLS.sand }); fx.burst('dust', e.x, y - 0.4, e.z, { n: 3, col: '#e0b860' }); }
      if (M.rendHit && now >= T.rend && Math.random() < M.rendHit * k) {
        T.rend = now + 0.12;
        extra.push({ hits: [{ e, dmg: this.armBase() * 3, elem: 'void', crit: false, kb: 0, kx: 0, kz: 1, rend: 1 }], o: { cols: ARM_COLS.void, elem: 'void' } });
        fx.ring({ x: e.x, z: e.z, r0: 1.3, r1: 0.25, dur: 0.28, cols: ARM_COLS.void, flash: false }); fx.burst('magic', e.x, y, e.z, { n: 9, cols: ARM_COLS.void }); this.sfx('rift', e.x, e.z, 0.35);
      }
      if (M.burnHit && Math.random() < M.burnHit * k) { h.burn = 1; fx.burst('fire', e.x, y - 0.3, e.z, { n: 3 }); }
      if (M.chillHit && Math.random() < M.chillHit * k) { h.slow = [Math.max(0.4, h.slow ? h.slow[0] : 0), Math.max(2, h.slow ? h.slow[1] : 0)]; fx.burst('ice', e.x, y, e.z, { n: 3 }); }
      if (M.permafrost && !e.boss && Math.random() < 0.12 * k) { h.freeze = Math.max(h.freeze || 0, 1.2); fx.burst('ice', e.x, y, e.z, { n: 7 }); }
    }
    if (!first) return extra;
    const base = this.armBase(), x0 = first.x, z0 = first.z;
    // Overclock: a critical hit takes time off your ability cooldowns
    if (M.overclock && crit && now >= T.oc) {
      T.oc = now + 0.4; const s = M.overclock * k;
      for (const sl of ['E', 'R', 'T']) L.cd[sl] = Math.max(0, L.cd[sl] - s);
      fx.burst('sparks', L.x, 1.1, L.z, { n: 5, cols: ARM_COLS.gear }); this.sfx('whirr', L.x, L.z, 0.35);
    }
    // Tidal Splash: a splash that hits every pea around
    if (M.splash && now >= T.splash && Math.random() < M.splash * k) {
      T.splash = now + 0.25;
      fx.ring({ x: x0, z: z0, r0: 0.3, r1: 2.4, dur: 0.35, cols: ARM_COLS.water, flash: false }); fx.burst('magic', x0, 0.5, z0, { n: 12, cols: ARM_COLS.water }); this.sfx('splat', x0, z0, 0.6);
      const list = this.armNear(x0, z0, 2.4, first);
      if (list.length) extra.push({ hits: this.armHits(list, base * 0.5, 'water', 5, x0, z0), o: { cols: ARM_COLS.water, elem: 'water' } });
    }
    // Static Charge: lightning forks from the pea into up to 3 others
    if (M.staticHit && now >= T.stat && Math.random() < M.staticHit * k) {
      T.stat = now + 0.3;
      const seen = new Set([first.id]), out = []; let from = first;
      for (let i = 0; i < 3; i++) {
        let nx = null, best = 1e9;
        for (const e of this.armNear(from.x, from.z, 5, null)) { if (seen.has(e.id)) continue; const d = Math.hypot(e.x - from.x, e.z - from.z); if (d < best) { best = d; nx = e; } }
        if (!nx) break; seen.add(nx.id); out.push(nx);
        fx.bolt({ x: from.x, y: 1, z: from.z }, { x: nx.x, y: 1, z: nx.z }, { cols: ARM_COLS.shock, w: 0.2, dur: 0.22 }); from = nx;
      }
      if (out.length) { this.sfx('zap', x0, z0, 0.5); extra.push({ hits: this.armHits(out, base * 0.45, 'shock', 1, x0, z0), o: { cols: ARM_COLS.shock, elem: 'shock' } }); }
    }
    // Thunderstrike: every 7th hit calls lightning down from the sky
    if (M.thunder && ++T.n >= 7 && now >= T.thun) {
      T.n = 0; T.thun = now + 1.5;
      fx.bolt({ x: x0 + 0.4, y: 11, z: z0 - 0.5 }, { x: x0, y: 0.3, z: z0 }, { cols: ARM_COLS.shock, w: 0.42, dur: 0.32 });
      fx.ring({ x: x0, z: z0, r0: 0.4, r1: 2.4, dur: 0.3, cols: ARM_COLS.shock }); fx.burst('shock', x0, 0.8, z0, { n: 10 }); fx.light({ x: x0, y: 3, z: z0, col: '#9ae8ff', i: 6, d: 9, dur: 0.25 });
      this.sfx('thunder', x0, z0, 0.8); this.shake(0.25, x0, z0);
      const list = this.armNear(x0, z0, 2.4, null);
      if (list.length) extra.push({ hits: this.armHits(list, base * 2.2, 'shock', 3, x0, z0).map(h => ({ ...h, stun: 0.5 })), o: { cols: ARM_COLS.shock, elem: 'shock', heavy: true } });
    }
    // Undertow: the first hit after a dodge roll sends a tidal wave through the peas around it
    if (M.undertow && L.waveT > 0 && now >= T.und) {
      T.und = now + 3; L.waveT = 0;
      fx.ring({ x: x0, z: z0, r0: 0.5, r1: 3.6, dur: 0.45, cols: ARM_COLS.water }); fx.ring({ x: x0, z: z0, r0: 0.3, r1: 2.6, dur: 0.6, cols: ['#ffffff', '#8af0ff', '#1a8ab8'], flash: false });
      fx.burst('magic', x0, 0.6, z0, { n: 22, cols: ARM_COLS.water }); fx.pillar({ x: x0, z: z0, r: 1.1, h: 2.6, dur: 0.5, col: '#1ab0d0', rim: '#bff8ff', a: 0.55 });
      this.sfx('surge', x0, z0, 0.9); this.shake(0.3, x0, z0);
      const list = this.armNear(x0, z0, 3.6, null);
      if (list.length) extra.push({ hits: this.armHits(list, base * 1.6, 'water', 9, x0, z0), o: { cols: ARM_COLS.water, elem: 'water', heavy: true } });
    }
    return extra;
  }
  // a normal hit of your weapon (what the armor's extra hits are measured in)
  armBase() { const L = this.local; return (L.W ? L.W.dmg : 10) * (L.mods.dmg || 1); }
  armNear(x, z, r, skip) { return this.enemies.filter(e => e !== skip && e.st !== 'dead' && !(e.st === 'rise' && (e.spawn || 0) < 0.5) && Math.hypot(e.x - x, e.z - z) < r + (e.r || 0.5) * 0.7); }
  armHits(list, dmg, elem, kb, x, z) { return list.map(e => { const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz) || 1; return { e, dmg, elem, crit: false, kb, kx: dx / d, kz: dz / d }; }); }
  elemBurst(el, x, y, z) {
    const fx = this.fx;
    if (el === 'fire') fx.burst('fire', x, y - 0.4, z, { n: 4 });
    else if (el === 'poison') fx.burst('poison', x, y - 0.4, z, { n: 4 });
    else if (el === 'ice') fx.burst('ice', x, y, z, { n: 4 });
    else if (el === 'shock') fx.burst('shock', x, y, z, { n: 3 });
    else if (el === 'bleed') fx.burst('bleed', x, y, z, { n: 4 });
    else if (el === 'void') fx.burst('magic', x, y - 0.3, z, { n: 3, cols: ELEM_COLS.void });
    else if (el === 'holy') fx.burst('magic', x, y - 0.2, z, { n: 3, cols: ELEM_COLS.holy });
    else if (el === 'wind') fx.burst('sparks', x, y, z, { n: 3, cols: ELEM_COLS.wind });
    else if (el === 'sonic') fx.burst('magic', x, y, z, { n: 3, cols: ELEM_COLS.sonic });
    else if (el === 'water') { fx.burst('magic', x, y - 0.2, z, { n: 2, cols: ELEM_COLS.water }); for (let i = 0; i < 3; i++) fx.spawn({ x: x + rand(-0.4, 0.4), y: y + rand(-0.3, 0.3), z: z + rand(-0.4, 0.4), vy: rand(0.8, 2), life: 0.6, s0: rand(0.12, 0.24), s1: 0.3, col: '#bff4ff', f: PF.bubble, add: false }); }
    else if (el === 'time') fx.burst('magic', x, y, z, { n: 3, cols: ELEM_COLS.time });
    else if (el === 'paint') { const P = ELEM_COLS.paint; for (let i = 0; i < 5; i++) { const a = rand(0, TAU), v = rand(2, 4.5); fx.spawn({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(1, 4), life: rand(0.35, 0.6), s0: rand(0.14, 0.24), s1: 0.06, col: PAINTS[i % 4], f: PF.goo, g: 14, add: false }); } fx.burst('sparks', x, y, z, { n: 2, cols: P }); }
  }
  sfx(n, x, z, v = 1, variant) { this.audio.play(n, x, z, v, variant); }
  shake(k, x, z, own) { if (own) this.stage.shake(k); else { const d = Math.hypot(x - this.local.x, z - this.local.z); this.stage.shake(k * clamp(1 - d / 22, 0, 1) * 0.6); } }
  hitstop(t) { if (this.app.settings.hitstop !== false) this.hitT = Math.max(this.hitT, t); }
  flash(col, k) { const F = this.stage.post.fx; F.flashCol.set(col); this.flashK = Math.max(this.flashK, k); }
  netAct(a, d) { if (this.net && this.net.active) this.net.send({ t: 'act', a, d }); }
  castAbility(p, id, P, slot) {
    this.abil.cast(p, id, P); if (slot) this.ui.used(slot);
    if (this.net && this.net.active) this.net.send({ t: 'ab', id, P: { x: P.x, z: P.z, yaw: P.yaw, ax: P.ax, az: P.az, tgt: P.tgt || 0, seed: P.seed, mods: { aoe: P.mods.aoe, range: P.mods.range, echo: P.mods.echo, durK: P.mods.durK, evo: P.mods.evo ? 1 : 0, evoR: P.mods.evoR ? 1 : 0, evoT: P.mods.evoT ? 1 : 0, dbl: P.mods.dbl || 0 } } });
  }
  // ---------- ultimates ----------
  requestUlt(p, yaw) {
    if (this.cine.active || this.state !== 'play') return;
    if (this.host) this.startUlt(this.me, p.x, p.z, yaw);
    else this.net.send({ t: 'ult', x: p.x, z: p.z, yaw });
  }
  // host only: decide targets and tell everybody to play the same cinematic at the same moment
  startUlt(pid, x, z, yaw) {
    if (this.cine.active || this.cine.pending || (this.boss && this.boss.introActive)) return;
    const pl = pid === this.me ? this.local : this.remotes.get(pid); if (!pl || !pl.alive) return;
    const ultId = WEAPONS[pl.wid].abil[3], U = ULTS[ultId], M = pid === this.me ? this.local.mods : this.modsOf(pid);
    // weapon level 20: the ultimate is transcendent (bigger, stronger and an encore finale in the film)
    const ev = !!M.evoV, R = U.r * (ev ? TIERS.V.aoe : 1), tg = [];
    for (const e of this.enemies) {
      if (e.st === 'dead' || e.st === 'rise') continue;
      let inside;
      if (ultId === 'event_horizon') { const dx = e.x - x, dz = e.z - z, f = dx * Math.sin(yaw) + dz * Math.cos(yaw), s = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)); inside = f > -2 && f < R && s < 5.5 * (ev ? TIERS.V.aoe : 1); }
      else inside = Math.hypot(e.x - x, e.z - z) < R;
      if (inside) tg.push([e.id, Math.round(e.x * 100) / 100, Math.round(e.z * 100) / 100]);
    }
    const msg = { t: 'cine', pid, wid: pl.wid, id: ultId, x, z, yaw, seed: (Math.random() * 1e9) | 0, tg, dmg: WEAPONS[pl.wid].dmg * U.mul * M.dmg * (M.ultD || 1) * (ev ? TIERS.V.dmg : 1), ev: ev ? 1 : 0, at: this.net && this.net.active ? this.net.now() + 0.18 : 0 };
    this.cine.pending = true;
    if (this.net && this.net.active) this.net.broadcast(msg);
    this.onEvent('cine', msg);
  }
  // host: when the cinematic ends, the damage lands for real
  ultDamage(m) {
    if (!this.host) return;
    const U = ULTS[m.id], list = [];
    for (const [id] of m.tg) { const e = this.sim.byId.get(id); if (!e || e.st === 'dead') continue; const dx = e.x - m.x, dz = e.z - m.z, d = Math.hypot(dx, dz) || 1; list.push({ id, dmg: m.dmg * (0.92 + Math.random() * 0.16), elem: U.elem, crit: Math.random() < 0.3, kb: 12, kx: dx / d, kz: dz / d, up: 7, freeze: U.elem === 'ice' ? 2 : 0, stun: 1, ult: true }); }
    for (const h of list) if (h.crit) h.dmg *= 1.5;
    this.sim.applyHits(m.pid, list);
  }
  // ---------- events (from the local sim, or from the leader over the network) ----------
  emit(t, d) { if (this.net && this.net.active && this.host) this.net.broadcast({ t: 'ev', e: t, d }); this.onEvent(t, d); }
  onEvent(t, d) {
    const fx = this.fx, me = this.me;
    switch (t) {
      case 'curse': fx.burst('souls', d.x, 0.4, d.z, { n: 3 }); fx.decal({ x: d.x, z: d.z, r: 1.1, dur: 1.8, col: '#7dffb0' }); for (let i = 0; i < 6; i++) fx.spawn({ x: d.x + rand(-0.5, 0.5), y: rand(0.1, 0.6), z: d.z + rand(-0.5, 0.5), vy: rand(0.4, 1.2), life: rand(0.8, 1.4), s0: 0.3, s1: 0.05, col: '#7dffb0', f: PF.flame }); break;
      case 'spawn': if (KIND_TIP[d.kind] && !this.metKinds.has(d.kind)) { this.metKinds.add(d.kind); this.ui.toast(KIND_TIP[d.kind]); }
        if (d.cursed) { fx.burst('souls', d.x, 0.6, d.z, { n: 2 }); fx.burst('magic', d.x, 0.4, d.z, { cols: ['#e0fff0', '#7dffb0', '#1f6e4a'], n: 10 }); this.sfx('void', d.x, d.z, 0.4); }
        fx.decal({ x: d.x, z: d.z, r: 0.9 * (d.elite ? 1.4 : 1), dur: 0.8, col: d.elite ? '#b46bff' : d.cursed ? '#7dffb0' : '#5aff3a' }); fx.burst('dust', d.x, 0, d.z, { n: 5, col: '#3a4a2a' }); fx.burst('goo', d.x, 0.2, d.z, { n: 4 }); if (Math.random() < 0.3) this.sfx('spawn', d.x, d.z, 0.6); if (d.elite) fx.burst('magic', d.x, 0.3, d.z, { cols: ELEM_COLS.void, n: 8 }); break;
      case 'tele': if (d.pid && d.pid !== me && !(this.spec && d.pid === this.watchId)) break; if (d.shape === 'circle') fx.decal({ x: d.x, z: d.z, r: d.r, hole: d.hole, dur: d.dur, col: d.col }); else fx.decal({ x: d.x, z: d.z, w: d.w, l: d.l, yaw: d.yaw, dur: d.dur, col: d.col, a: d.soft ? 0.6 : 1 }); if (d.r > 2.5 || d.l > 6) this.sfx('warn', d.x, d.z, 0.5); break;
      case 'eatk':
        if (d.phase === 'wind' && Math.random() < 0.35) this.sfx('growl', d.x ?? this.local.x, d.z ?? this.local.z, 0.6);
        if (d.phase === 'bite') { const e = this.findE(d.id); if (e) this.sfx('bite', e.x, e.z, 0.7); }
        if (d.phase === 'slam') { fx.ring({ x: d.x, z: d.z, r0: 0.5, r1: d.r, dur: 0.45, cols: ['#ffffff', '#9a8a6a', '#4a3a2a'] }); fx.burst('dust', d.x, 0, d.z, { n: 12, scale: 1.4 }); fx.burst('debris', d.x, 0, d.z, { n: 8 }); this.sfx('slam', d.x, d.z, 0.8); this.shake(0.5, d.x, d.z, false); }
        if (d.phase === 'lunge') { const e = this.findE(d.id); if (e) { fx.burst('dust', e.x, 0, e.z, { n: 4 }); this.sfx('bite', e.x, e.z); } }
        if (d.phase === 'fuse') { fx.burst('sparks', d.x, 1.3, d.z, { n: 12, cols: ['#fff0c0', '#ffd23f', '#ff6a1a'] }); fx.light({ x: d.x, y: 1.3, z: d.z, col: '#ff7a2a', i: 3, d: 6, dur: d.dur }); this.sfx('fizz', d.x, d.z, 0.8); this.sfx('charge', d.x, d.z, 0.4); }
        break;
      case 'phit': if (d.pid === me) this.local.onHit(d); else { const r = this.remotes.get(d.pid); if (r && !r.pz) r.bean.hit(0.8); } break;
      case 'eproj': this.addEProj(d); this.sfx('spit', d.x, d.z, 0.7); break;
      case 'splat': {
        const p = this.eproj.get(d.id); if (p) p.dead = true; const el = p ? p.el : 'poison';
        if (el === 'fire') { fx.burst('fire', d.x, 0.8, d.z, { n: 10, scale: p && p.big ? 1.2 : 0.8 }); if (p && p.big) { fx.burst('explosion', d.x, 0.6, d.z, { cols: ELEM_COLS.fire, scale: 0.6 }); this.sfx('explode', d.x, d.z, 0.5); } else this.sfx('splat', d.x, d.z, 0.6); }
        else if (el === 'ice') { fx.burst('ice', d.x, 0.8, d.z, { n: 9 }); this.sfx('ice', d.x, d.z, 0.5); }
        else if (el === 'void') { fx.burst('magic', d.x, 0.8, d.z, { n: 9, cols: ELEM_COLS.void }); fx.burst('souls', d.x, 0.5, d.z, { n: 2 }); this.sfx('void', d.x, d.z, 0.45); }
        else if (el === 'water') { fx.burst('magic', d.x, 0.8, d.z, { n: 8, cols: ['#e8ffff', '#4ae0e8', '#0a6a8a'] }); for (let i = 0; i < 5; i++) fx.spawn({ x: d.x, y: 0.9, z: d.z, vx: rand(-2, 2), vy: rand(1, 4), vz: rand(-2, 2), life: 0.5, s0: 0.16, s1: 0.04, col: '#e8ffff', f: PF.bubble, add: false, g: 9 }); this.sfx('splat', d.x, d.z, 0.5); }
        else if (el === 'spark') { fx.burst('sparks', d.x, 0.8, d.z, { n: 12, cols: ['#fff6d0', '#ffb02a', '#c2400a'] }); if (p && p.big) fx.burst('explosion', d.x, 0.6, d.z, { cols: ELEM_COLS.fire, scale: 0.45 }); this.sfx('clang', d.x, d.z, 0.35); }
        else if (el === 'sand') { fx.burst('dust', d.x, 0.4, d.z, { n: 6, col: '#d8b070' }); fx.burst('debris', d.x, 0.6, d.z, { n: 4, col: '#b08a50', scale: 0.7 }); this.sfx('thud', d.x, d.z, 0.4); }
        else if (el === 'shock') { fx.burst('shock', d.x, 0.8, d.z, { n: 6 }); fx.burst('sparks', d.x, 0.8, d.z, { n: 6, cols: ELEM_COLS.shock }); this.sfx('zap', d.x, d.z, 0.4); }
        else { fx.burst('goo', d.x, 0.8, d.z, { n: 8, scale: 1.1 }); fx.burst('poison', d.x, 0.5, d.z, { n: 4 }); this.sfx('splat', d.x, d.z, 0.6); }
        break; }
      case 'hit': if (d.pid !== me || d.dot || d.u || d.r) { const e = this.findE(d.id); const x = e ? e.x : d.x, z = e ? e.z : d.z; fx.num(x, 1.6 + (e && e.y || 0) + (d.u ? 0.6 : 0), z, d.dmg, d.u ? d.elem + ' ult' : d.dot ? d.elem + ' dot' : d.b ? 'block' + (d.pid === me ? '' : ' other') : d.elem + (d.pid === me ? '' : ' other'), d.crit); if (!d.dot && e) { e.hit = 1; this.elemBurst(d.elem, x, 0.9, z); } } if (d.b && d.pid !== me) this.blockFx(d.x, d.z, false); break;
      case 'die': {
        if (this.host) this.secrets.onKill(d);
        fx.burst('goo', d.x, 0.6, d.z, { n: 14, scale: 1.3 }); fx.burst('dust', d.x, 0, d.z, { n: 4 }); if (d.coins > 0) fx.burst('coins', d.x, 0.6, d.z, { n: Math.min(8, 2 + d.coins), home: true });
        if (d.kind === 'twin') { fx.burst('goo', d.x, 0.8, d.z, { n: 18, scale: 1.4 }); this.sfx('splat', d.x, d.z, 0.8); }
        if (d.elite) fx.burst('magic', d.x, 0.6, d.z, { cols: ELEM_COLS.void, n: 14 });
        if (d.gold) {     // the golden pea is caught: its whole bag bursts open
          fx.burst('coins', d.x, 0.9, d.z, { n: 34, home: true }); fx.burst('magic', d.x, 0.8, d.z, { cols: GOLDC, n: 30 }); fx.ring({ x: d.x, z: d.z, r0: 0.4, r1: 4, dur: 0.6, cols: GOLDC });
          fx.light({ x: d.x, z: d.z, col: '#ffd23f', i: 7, d: 9, dur: 0.6 }); fx.num(d.x, 2.6, d.z, 'JACKPOT! +' + d.coins, 'jackpot'); this.audio.ui('loot', 3); this.stage.punch(2.5);
          if (d.pid === me) { this.tally.golden++; this.ui.toast(`You caught the golden pea! +${d.coins} coins`); } else this.ui.toast(`${(this.remotes.get(d.pid) || {}).name || 'Your party'} caught the golden pea! +${d.coins} coins`);
        }
        this.sfx('zdie', d.x, d.z, 0.9);
        this.kills++; this.addCoins(d.coins);
        if (d.pid === me && d.coins > 0 && this.local.mods.coinK > 0) { const x = Math.round(d.coins * this.local.mods.coinK); if (x > 0) this.addCoins(x); }     // the Greedy rune
        if (d.pid === me) { this.local.stats.kills++; this.local.addUlt(ULT_KILL * (this.local.mods.ultK || 1)); this.perks.onKill(d); this.killFx(d); }
        if (!this.host) { const m = this.mirror.get(d.id); if (m) { m.st = 'dead'; m.dvx = d.kx; m.dvz = d.kz; } }
        break; }
      case 'coins': this.addCoins(d.n); if (d.n > 0) this.ui.coinPop(d.n); break;
      case 'wave': this.cpT = 0.6; this.wave = d.wave; this.room = d.room; this.waveTotal = d.total === Infinity || d.total === null ? 0 : d.total; this.roomWave = d.roomWave; this.sfx('wave'); this.audio.cue('wave'); if (d.boss) { if (d.final) this.ui.announce('THE VOID POD', 'The fallen star itself! Watch for the gold circles', 'boss'); else if (d.rush) this.ui.announce(`BOSS ${d.wave} OF ${RUSH_N}`, d.wave >= RUSH_N ? 'The last one. Give it everything!' : 'Watch the floor!', 'boss'); else this.ui.announce('BOSS WAVE ' + d.wave, 'A boss is coming. Watch the floor!', 'boss'); break; }
        this.ui.announce(d.elite ? 'ELITE WAVE ' + d.wave : 'WAVE ' + d.wave, d.total !== null && d.total !== Infinity && d.total ? `of ${d.total}` : (this.cfg.mode === 'infinity' ? 'Infinity Mode' : ''), 'wave'); break;
      case 'wavedone': this.sfx('wavedone'); this.stage.punch(2.5); if (d.rush && !this.spec && this.local.alive) this.local.heal(0.4);     // Boss Rush: a breather between bosses
        if (this.host) this.secrets.onWave();
        if (this.solo && this.slowT <= 0 && !this.boss) { this.slowT = 0.55; this.slowK = 0.3; } break;
      case 'loot': this.onLoot(d); break;
      case 'crack': case 'secret': case 'chest': case 'key': this.secrets.onEvent(t, d); break;
      case 'lock': for (const g of d.gates) if (g !== undefined && g !== null) this.map.gates[g].closed = true; this.ui.toast(LOCK_MSG[this.cfg.map] || LOCK_MSG.crystal); this.sfx('slam', this.local.x, this.local.z, 0.5); break;
      case 'clear': this.cpT = 0.6; for (const g of d.gates) if (g !== undefined && g !== null) this.map.gates[g].closed = false; this.ui.announce('ROOM CLEARED', `+${d.coins} coins · the way ahead is open`, 'clear'); this.sfx('clear'); if (this.local.alive) this.local.heal(0.35); break;
      case 'tp': if (d.pid === me) this.local.teleport(d.x, d.z); break;
      case 'revive': {
        if (d.pid === me && !this.local.alive) { this.local.revive(d.hp); this.dead = false; this.ui.hideDeath(); }
        this.revs.progress(d.pid, 0);
        if (d.by === me && d.pid !== me) this.tally.revives++;
        if (d.by) {     // a friend got them back up
          const who = id => id === me ? 'You' : (this.remotes.get(id) || {}).name || 'A friend', p = d.pid === me ? this.local : this.remotes.get(d.pid);
          if (p) { fx.burst('heal', p.x, 0.6, p.z, { n: 18 }); fx.ring({ x: p.x, z: p.z, r0: 0.4, r1: 3.2, dur: 0.55, cols: ['#ffffff', '#b8ffb0', '#3aff7a'] }); fx.light({ x: p.x, z: p.z, col: '#7dff8a', i: 5, d: 7, dur: 0.5 }); }
          this.sfx('heal'); this.audio.ui('ready');
          this.ui.toast(d.pid === me ? `${who(d.by)} revived you!` : `${who(d.by)} revived ${who(d.pid)}!`);
        }
        break; }
      case 'revp': this.revs.progress(d.pid, d.k); break;
      case 'golden': fx.burst('magic', d.x, 0.6, d.z, { cols: GOLDC, n: 26 }); fx.ring({ x: d.x, z: d.z, r0: 0.3, r1: 2.6, dur: 0.5, cols: GOLDC }); this.sfx('chime'); this.audio.ui('loot', 2);
        this.ui.announce('GOLDEN PEA!', 'Catch it before it digs away with its coins!', 'gold'); this.goldT = 0; break;
      case 'gdrip': this.addCoins(d.n); if (!this.spec) this.ui.coinPop(d.n); fx.burst('coins', d.x, 0.9, d.z, { n: Math.min(7, 2 + d.n), home: true }); this.sfx('coin', d.x, d.z, 0.8); break;
      case 'zboom': this.hzfx.on({ k: 'boom', x: d.x, z: d.z, r: d.r }); break;     // a bomb pea went off
      case 'zheal': {
        fx.ring({ x: d.x, z: d.z, r0: 0.4, r1: d.r, dur: 0.5, cols: ['#ffffff', '#b8ff9a', '#3ac84a'] }); fx.burst('heal', d.x, 1.6, d.z, { n: 6 });
        for (const id of d.ids || []) { const e = this.findE(id); if (e) { fx.burst('heal', e.x, 0.9 + (e.y || 0), e.z, { n: 5 }); } }
        this.sfx('heal', d.x, d.z, 0.5); break; }
      case 'gesc': fx.burst('dust', d.x, 0.2, d.z, { n: 18, col: '#c9a26a' }); fx.burst('magic', d.x, 0.5, d.z, { cols: GOLDC, n: 14 }); this.sfx('dig', d.x, d.z); this.ui.toast('The golden pea got away!'); break;
      case 'upgrade': if (this.spec) { this.state = 'upgrade'; break; } this.openUpgrades(d.wave); this.cpT = 0.6; break;     // watching: the run waits while they pick
      case 'resume': this.ui.hideUpgrades(); if (this.state === 'upgrade' || this.state === 'shop') this.state = 'play'; this.cpT = 0.6; break;
      case 'shop': this.merch.open(d); this.cpT = 0.6; break;           // Mungo's shop (the run waits)
      case 'skipn': this.merch.skips(d); break;
      case 'shopdone': this.merch.close(); if (this.state === 'shop') this.state = 'play'; break;
      case 'bossroom': this.startBoss(d); break;
      case 'boss': if (d.a === 'gone') { this.endBoss(); this.tally.bosses++; } else if (this.boss) this.boss.onEvent(d); break;
      case 'hz': this.hzfx.on(d); break;     // traps and pea traits of the later dungeons
      case 'win': this.finish(true, d); break;
      case 'lose': this.finish(false, d); break;
      case 'cine': this.cine.start(d); if (d.pid === me) { this.tally.ults++; this.local.ult = 0; this.local.ultT = 0; this.ultReady = false; } break;
      case 'spec': if (d.pid !== me) this.ui.toast((d.name || 'A friend') + (this.spec ? ' is watching too' : ' is watching your run!')); break;   // a friend in the lobby started watching
      case 'gone': if (!this.host && d.pid !== me) this.removeRemote(d.pid); break;     // a player left the run (they may still be in the party)
    }
  }
  // the leader rolled armor for every player after a wave (or the boss): yours goes into your bag, never onto your bean
  onLoot(d) {
    const set = SETS.includes(d.set) ? d.set : mapSet(this.cfg.map);
    for (const [pid, code] of Array.isArray(d.L) ? d.L : []) {
      const it = code ? lootItem(set, code) : null;
      if (pid === this.me) {
        if (!it) { if (!d.chest) this.ui.lootToast(null, { wave: d.w }); continue; }
        // your auto-sell rules: sold for coins the moment it drops
        if (this.app.save.autoSells(it)) { const v = salvageValue(it); this.app.save.addCoins(v); this.app.save.addDust(dustOf(it)); this.sold.n++; this.sold.v += v; this.ui.lootToast(it, { sold: v }); this.audio.ui('salvage'); continue; }
        const saved = this.app.save.addArmor(it);
        if (saved) { this.found.push(saved); this.ui.lootToast(saved, { boss: !!d.boss, chest: d.chest | 0 }); }
        else { const v = salvageValue(it); this.app.save.addCoins(v); this.app.save.addDust(dustOf(it)); this.ui.lootToast(it, { full: v }); }
        this.audio.ui('loot', it.rar);
      } else if (it && it.rar >= 3) { const r = this.remotes.get(pid); if (r) this.ui.toast(`${r.name} found ${RARITY[it.rar].name} ${itemName(it)}!`); }
    }
  }
  findE(id) { if (this.host) return this.sim.byId.get(id); return this.mirror.get(id); }
  addCoins(n) { this.coins += n; if (!this.spec) this.app.save.addCoins(n); }     // watching earns nothing
  get solo() { return !(this.cfg.party && this.cfg.party.length > 1); }
  // your kills: each quick kill rings one note higher up the music's scale; three or more almost at once make a multi-kill
  killFx(d) {
    const now = this.time, gap = now - (this.kLast ?? -9);
    this.kStreak = gap < 1.6 ? Math.min(this.kStreak + 1, 8) : 1; this.kBurst = gap < 0.45 ? this.kBurst + 1 : 1; this.kLast = now;
    this.audio.play('ping', d.x, d.z, 0.75, 0, this.audio.streak(this.kStreak - 1));
    this.fx.ring({ x: d.x, z: d.z, r0: 0.3, r1: 1.8, dur: 0.24, cols: ['#ffffff', '#c8ff8a'] });
    if (this.kBurst >= 3) this.kPend = this.kBurst;    // shown once at the end of the frame (several can die in one frame)
    else if (this.solo) this.hitstop(0.03);
  }
  // ---------- enemy goo projectiles (just visuals: the leader decides hits) ----------
  addEProj(d) {
    const el = PROJ[d.elem] ? d.elem : d.col ? 'fire' : 'poison', C = PROJ[el];
    const p = { ...d, el, tc: C[2], t: 0, dead: false, orb: this.fx.orb({ x: d.x, y: 1.1, z: d.z, r: d.big ? 0.6 : 0.32, col: d.col || C[0], rim: d.rim || C[1], dur: d.life + 0.2 }) }; this.eproj.set(d.id, p);
  }
  updateEProj(dt) {
    for (const [id, p] of this.eproj) {
      p.t += dt; p.x += p.vx * dt; p.z += p.vz * dt;
      if (p.dead || p.t > p.life) { p.orb.visible = false; this.eproj.delete(id); continue; }
      p.orb.position.set(p.x, 1.1 + Math.sin(p.t * 9) * 0.05, p.z);
      if (Math.random() < 0.7) this.fx.spawn(p.el === 'water' ? { x: p.x, y: 1.1, z: p.z, vx: rand(-0.5, 0.5), vy: rand(-0.2, 0.8), vz: rand(-0.5, 0.5), life: 0.45, s0: 0.2, s1: 0.04, col: p.tc, f: PF.bubble }
        : p.el === 'spark' ? { x: p.x, y: 1.1, z: p.z, vx: rand(-2, 2), vy: rand(0, 3), vz: rand(-2, 2), life: 0.3, s0: 0.1, s1: 0.02, col: p.tc, f: PF.spark, st: 0.03, g: 10 }
        : p.el === 'sand' ? { x: p.x, y: 1.1, z: p.z, vx: rand(-0.6, 0.6), vy: rand(-0.3, 0.4), vz: rand(-0.6, 0.6), life: 0.5, s0: 0.24, s1: 0.5, col: p.tc, a: 0.6, f: PF.smoke, add: false }
        : p.el === 'shock' ? { x: p.x, y: 1.1, z: p.z, vx: rand(-1, 1), vy: rand(-1, 1), vz: rand(-1, 1), life: 0.16, s0: 0.4, s1: 0.15, col: p.tc, f: PF.zap, rot: rand(0, TAU), fin: 0.01 }
        : p.el === 'fire' ? { x: p.x, y: 1.1, z: p.z, vx: rand(-0.6, 0.6), vy: rand(0, 1), vz: rand(-0.6, 0.6), life: 0.4, s0: p.big ? 0.5 : 0.3, s1: 0.05, col: p.tc, f: PF.flame } : p.el === 'ice' ? { x: p.x, y: 1.1, z: p.z, vx: rand(-0.5, 0.5), vy: rand(-0.5, 0.5), vz: rand(-0.5, 0.5), life: 0.45, s0: 0.2, s1: 0.03, col: p.tc, f: PF.snow, vr: rand(-4, 4) } : p.el === 'void' ? { x: p.x, y: 1.1, z: p.z, vx: rand(-0.4, 0.4), vy: rand(0, 0.8), vz: rand(-0.4, 0.4), life: 0.5, s0: 0.26, s1: 0.03, col: p.tc, f: PF.soul } : { x: p.x, y: 1.1, z: p.z, vx: rand(-0.5, 0.5), vy: rand(-0.5, 0.5), vz: rand(-0.5, 0.5), life: 0.35, s0: 0.22, s1: 0.05, col: p.tc, f: PF.goo, add: false });
    }
  }
  // ---------- boss ----------
  // d.kind: which boss (a boss wave brings another dungeon's boss; the boss room has the dungeon's own)
  startBoss(d) {
    if (this.boss) this.endBoss(true);
    this.bossD = d; this.boss = makeBoss(this, BOSSES[d.kind] ? d.kind : this.map.boss, d); this.audio.setMusic('boss');
    this.ui.cine(true, { label: d.story ? 'THE FINAL BATTLE' : d.rush ? `BOSS ${this.boss.lvl} OF ${RUSH_N}` : d.wave ? 'BOSS WAVE ' + d.wave + ' · LEVEL ' + this.boss.lvl : this.boss.title.toUpperCase(), name: this.boss.name, cols: this.boss.cols });
  }
  // a boss wave's boss is gone: back to the waves
  endBoss(quiet) {
    if (this.boss) { this.boss.dispose(); this.boss = null; } this.bossD = null;
    if (!quiet) this.audio.setMusic('run');
  }
  // ---------- upgrades every 5 waves ----------
  openUpgrades(wave, keep) {
    this.state = 'upgrade'; this.input.reset(); this.sfx('upgrade');
    // the further into the run, the better the odds (Boss Rush: boss 1 has the worst odds, boss 9 the best)
    // the Final Battle: Professor Pod's gifts are good cards (the last one the best)
    const inf = this.cfg.mode === 'infinity', rush = this.cfg.mode === 'rush', gift = this.cfg.mode === 'final' ? wave : 0;
    const k = gift ? (gift >= FINAL_GIFTS ? 1 : 0.8) : rush ? clamp((wave - 1) / (RUSH_N - 2), 0, 1) : runProgress(wave, this.waveTotal), kept = keep ? cardsOf(this.local, keep) : [];
    const cards = kept.length ? kept : rollUpgrades(this.local, wave, { inf, total: this.waveTotal, k });
    this.offer = cards.map(c => c.id); this.pickWave = wave;     // a saved run shows these same cards again
    this.ui.showUpgrades(cards, wave, (card) => {
      applyUpgrade(this.local, card); this.audio.ui('buy');
      if (this.host) this.markPicked(this.me); else this.net.send({ t: 'picked', id: card.id });
    }, this.cfg.party && this.cfg.party.length > 1, { inf, rush, gift, odds: inf ? null : rarityOdds(k) });
    if (this.host) { clearTimeout(this.pickTimer); this.picks.clear(); this.pickTimer = setTimeout(() => this.allPicked(), 30000); }
  }
  modsOf(pid) { return this.rmods[pid] || (this.rmods[pid] = newMods()); }
  // ---------- network ----------
  onNet(m, from) {
    switch (m.t) {
      case 'st': { const r = this.remotes.get(from); if (r) r.push(m.s); break; }
      case 'act': { const r = this.remotes.get(from); if (r && m.d) r.act(m.a, m.d); break; }
      case 'ab': { const r = this.remotes.get(from); if (r && m.P && ABIL[m.id]) { r.yaw = m.P.yaw; this.abil.cast(r, m.id, { ...m.P, own: false, mods: { ...newMods(), ...(m.P.mods || {}) } }); } break; }
      case 'hits': if (this.host && Array.isArray(m.l)) this.remoteHits(from, m.l); break;
      case 'ult': if (this.host && this.validUlt(from)) this.startUlt(from, +m.x || 0, +m.z || 0, +m.yaw || 0); break;
      case 'picked': if (this.host && this.remotes.has(from)) { applyMods(this.modsOf(from), m.id); this.markPicked(from); } break;
      case 'skip': if (this.host && this.remotes.has(from)) this.markSkip(from); break;
      case 'crack': if (this.host && this.remotes.has(from)) this.secrets.hostHit(from); break;
      case 'bought': if (this.host && this.remotes.has(from) && this.state === 'shop') this.merch.hostApply(from, String(m.id), String(m.u || '')); break;
      case 'snap': if (!this.host) { this.onSnap(m.s); this.setAllPaused(!!m.pz); } break;
      case 'pjoin': if (!this.host && m.p && typeof m.p.id === 'string' && m.p.id !== this.me && !this.remotes.has(m.p.id)) {
        const p = m.p, r = this.addRemote({ id: p.id, key: String(p.key || ''), name: String(p.name || 'Bean').slice(0, 16), color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#5cc94a', wid: WEAPONS[p.wid] ? p.wid : 'basic', arm: p.arm || 0, wl: p.wl | 0, cos: cleanCos(p.cos) }, +m.x || 0, +m.z || 0);
        if (r) { r.alive = !!m.al; this.ui.toast(`↩ ${r.name} is back in the run!`); }
      } break;
      case 'ev': if (!this.host) this.onEvent(m.e, m.d); break;
      case 'cine': if (!this.host) this.onEvent('cine', m); break;
    }
  }
  // the leader checks a party member's hits: the zombie must exist and be near them, the damage must be possible
  // for their weapon and upgrades, and nobody can send an endless stream of hits
  remoteHits(pid, list) {
    const pl = this.remotes.get(pid); if (!pl || !pl.alive || pl.pz || this.cine.active) return;
    const W = WEAPONS[pl.wid] || WEAPONS.basic, M = this.modsOf(pid), cap = W.dmg * 16 * M.dmg * Math.max(M.abil || 1, M.swing || 1) * 1.8 * (pl.dmgK || 1.6) * capK(M) + 40, now = this.time;
    const B = this.hitBudget[pid] || (this.hitBudget[pid] = { t: now, n: 0 }); if (now - B.t > 1) { B.t = now; B.n = 0; }
    const ok = [];
    for (const h of list.slice(0, 40)) {
      if (B.n >= 90) break;
      const e = this.sim.byId.get(h.id); if (!e || e.st === 'dead') continue;
      if (Math.hypot(e.x - pl.x, e.z - pl.z) > 24 || (h.rend && !(M.rendHit > 0))) continue;
      B.n++; ok.push({ id: h.id, dmg: clamp(+h.dmg || 0, 0, cap), elem: typeof h.elem === 'string' ? h.elem : 'normal', crit: !!h.crit, kb: clamp(+h.kb || 0, -8, 14), kx: clamp(+h.kx || 0, -1, 1), kz: clamp(+h.kz || 0, -1, 1), stun: clamp(+h.stun || 0, 0, 3), slow: Array.isArray(h.slow) ? [clamp(+h.slow[0] || 0, 0, 0.8), clamp(+h.slow[1] || 0, 0, 5)] : undefined, freeze: clamp(+h.freeze || 0, 0, 4), up: clamp(+h.up || 0, 0, 10), float: clamp(+h.float || 0, 0, 2.5), drop: h.drop ? 1 : 0, dotK: clamp(+h.dotK || 1, 1, 4), durK: clamp(+h.durK || 1, 1, 4), burn: h.burn && (M.burnHit > 0 || M.burn > 0) ? 1 : 0, curse: h.curse && M.curseHit > 0 ? 1 : 0, rend: h.rend ? 1 : 0, exe: h.exe && M.exe > 0 ? 1 : 0 });
    }
    if (ok.length) this.sim.applyHits(pid, ok);
  }
  // the leader keeps its own count of each member's ultimate charge from the damage it accepted
  chargeUlts() {
    if (!this.sim) return;
    for (const r of this.remotes.values()) { const gain = this.sim.takeUlt(r.id); if (gain) this.ultCharge[r.id] = Math.min(1, (this.ultCharge[r.id] || 0) + gain / ultNeed(r.wid, this.modsOf(r.id))); }
    this.sim.takeUlt(this.me);
  }
  validUlt(pid) { const r = this.remotes.get(pid); if (!r || !r.alive) return false; if ((this.ultCharge[pid] || 0) < 0.85) return false; this.ultCharge[pid] = 0; return true; }
  removeRemote(id) {
    const r = this.remotes.get(id); if (!r) return;
    // leader: remember them, so they can go back in from the lobby with what they had (upgrades, HP, ultimate, weapon)
    const key = this.keyOf(id);
    if (this.host && !this.ended && key && this.state !== 'over') {
      const pe = (this.cfg.party || []).find(q => q.id === id) || {};
      this.gone.set(key, { name: r.name, wid: r.wid, wl: pe.wl | 0, mods: this.rmods[id] || newMods(), hp: Math.round(r.hp), alive: !!r.alive, ult: this.ultCharge[id] || 0 });
      this.net.goneKey(key, true);
    }
    this.dropRejoin(id);
    this.remotes.delete(id); if (r.bean.trail) this.fx.removeTrail(r.bean.trail); r.bean.dispose(); this.looks.forget(id);
    if (this.sim) this.sim.removePlayer(id); this.picks.delete(id); this.ui.partyGone(id);
    if (this.state === 'upgrade' && this.host) this.markPicked(null);
    if (this.state === 'shop' && this.host) this.markSkip(null);
    if (this.host) this.emit('gone', { pid: id });      // so the others (and anybody watching) drop their bean too
    this.ui.toast((r.name || 'A player') + ' left the dungeon');
  }
  markPicked(pid) { if (this.state !== 'upgrade') return; if (pid) this.picks.add(pid); const n = this.sim ? this.sim.P.size : 1; if (this.picks.size >= n) this.allPicked(); else if (pid) this.ui.toast(`Waiting for the others to pick (${this.picks.size}/${n})`); }
  allPicked() {
    clearTimeout(this.pickTimer); if (this.state === 'shop' || (this.state !== 'upgrade' && !this.sim.paused)) return; this.picks.clear();
    const w = this.sim.wave, shop = this.cfg.mode === 'final' ? false : this.cfg.mode === 'rush' ? w % 2 === 0 && w < RUSH_N : shopAfter(w);     // Boss Rush: Mungo comes after every second boss
    if (shop && this.lastShop !== w && !this.ended) { this.lastShop = w; this.startShop(w); return; }   // Mungo comes before the run goes on
    this.sim.resume(); this.emit('resume', {});
  }
  // ---------- Mungo's shop (leader) ----------
  startShop(w, keep) {
    this.skips = new Set(); this.shopT = SHOP_T;
    // he sets up his stall a few steps ahead of the party, inside the arena
    const A = [...this.sim.P.values()].filter(p => p.alive), n = A.length || 1;
    const cx = A.length ? A.reduce((s, p) => s + p.x, 0) / n : this.local.x, cz = A.length ? A.reduce((s, p) => s + p.z, 0) / n : this.local.z;
    let x = NaN, z = NaN;
    for (const [dx, dz] of [[0, -3], [2.2, -2.2], [-2.2, -2.2], [3, 0], [-3, 0], [0, 3], [0, -2.2]]) if (this.map.sample(cx + dx, cz + dz) > 2.3 && !this.map.gateBlocks(cx + dx, cz + dz, 1.4)) { x = cx + dx; z = cz + dz; break; }
    if (!isFinite(x)) { const rm = this.map.rooms[this.sim.room] || this.map.rooms[0]; x = rm ? rm.x : cx; z = rm ? rm.z - 1 : cz - 3; }
    const ids = keep && Array.isArray(keep.ids) && keep.ids.length ? keep.ids : pickOffer();
    this.emit('shop', { wave: w, pw: this.cfg.mode === 'rush' ? rushWave(w) : w, ids, T: SHOP_T, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 });
    if (keep && Array.isArray(keep.bought) && keep.bought.length) { for (const id of keep.bought) if (this.merch.ids.includes(id)) this.merch.bought.set(id, { u: null }); if (!this.spec) this.merch.render(); }
  }
  markSkip(pid) {
    if (this.state !== 'shop' || !this.sim) return;
    if (pid) this.skips.add(pid);
    for (const id of this.skips) if (!this.sim.P.has(id)) this.skips.delete(id);
    const n = this.sim.P.size;
    if (this.skips.size >= n) { this.endShop(); return; }
    this.emit('skipn', { ids: [...this.skips], n });
  }
  endShop() { if (this.state !== 'shop') return; this.skips.clear(); this.emit('shopdone', {}); this.sim.resume(); this.emit('resume', {}); }
  // ---------- death and the end ----------
  onLocalDeath() {
    this.dead = true; this.tally.deaths++; this.clearTarget(); this.ui.showDeath(this.cfg.party && this.cfg.party.length > 1, this.cfg.mode);
    const P = this.sim && this.sim.P.get(this.me); if (P) P.alive = false;
    if (this.host) this.checkLose();
  }
  // party pause: every player in the run paused (the leader decides) stops it all; returns true when it changed
  setAllPaused(all) {
    if (!this.net || !this.net.active || all === !!this.paused) return false;
    this.paused = all; this.ui.pauseNote(this);
    if (this.spec) this.ui.toast(all ? '⏸ Everyone paused: the dungeon has stopped' : '▶ The run goes on');
    return true;
  }
  // a friend paused or came back: a short note for everybody else
  pzWatch() {
    for (const r of this.remotes.values()) {
      if (r.pzSeen === undefined) { r.pzSeen = r.pz; continue; }
      if (r.pz === r.pzSeen) continue; r.pzSeen = r.pz;
      if (this.state !== 'over') this.ui.toast(r.pz ? `⏸ ${r.name} paused: their bean is safe` : `▶ ${r.name} is back!`);
    }
  }
  keyOf(id) { const p = (this.cfg.party || []).find(q => q.id === id); return p && p.key ? String(p.key) : ''; }
  // a friend comes (back) into the run: their bean, their place in the leader's simulation and in the HUD
  addRemote(p, x, z) {
    if (!p || p.id === this.me || this.remotes.has(p.id)) return null;
    const q = WEAPONS[p.wid] ? p : { ...p, wid: 'basic' };
    const bean = this.mkBean(q, false), r = new RemotePlayer(this, { ...q, bean, x, z });
    this.remotes.set(q.id, r); r.pzSeen = false;
    this.cfg.party = [...(this.cfg.party || []).filter(o => o.id !== q.id), q];
    if (this.sim) { this.sim.addPlayer(q.id); Object.assign(this.sim.P.get(q.id), { x, z }); }
    this.ui.partyAdd(this, r);
    return r;
  }
  // leader: a friend who left wants back in. It happens at the next calm moment (not during picks, the shop, a film or a pause)
  queueRejoin(id, p) { if (!this.rejoinQ.some(q => q.id === id)) this.rejoinQ.push({ id, t: 0 }); }
  dropRejoin(id) { if (this.rejoinQ.length) this.rejoinQ = this.rejoinQ.filter(q => q.id !== id); }
  stepRejoin(rdt) {
    if (!this.rejoinQ.length) return;
    const n = this.net, calm = this.state === 'play' && !this.ended && !this.cine.active && !this.cine.pending && !(this.boss && this.boss.introActive) && !(this.intro && this.intro.active) && !this.paused;
    for (const q of [...this.rejoinQ]) {
      q.t += rdt;
      const p = n.members.get(q.id), rec = p && p.key ? this.gone.get(p.key) : null;
      if (!p || !rec || this.remotes.has(q.id)) { this.dropRejoin(q.id); if (p) n.sendTo(q.id, { t: 'norejoin', why: rec ? 'in' : 'new' }); continue; }
      if (!calm) { if (q.t > 30) { this.dropRejoin(q.id); n.sendTo(q.id, { t: 'norejoin', why: 'busy' }); } continue; }
      this.dropRejoin(q.id); this.hostRejoin(q.id, p, rec);
    }
  }
  hostRejoin(id, p, rec) {
    const n = this.net, s = this.rejoinSpot();
    this.gone.delete(p.key); n.rejoinKeys.delete(p.key);
    const prof = { id, key: p.key, name: p.name, color: p.color, wid: WEAPONS[rec.wid] ? rec.wid : 'basic', arm: p.arm || 0, wl: rec.wl | 0, cos: p.cos || null };
    const r = this.addRemote(prof, s.x, s.z); if (!r) return;
    this.rmods[id] = rec.mods; this.ultCharge[id] = rec.ult || 0; r.hp = rec.hp; r.alive = rec.alive;
    const P = this.sim.P.get(id); if (P) P.alive = rec.alive;
    n.runBack(id);     // the roster: they play again (it goes to everybody)
    n.broadcast({ t: 'pjoin', p: prof, x: s.x, z: s.z, al: rec.alive ? 1 : 0 });
    n.sendTo(id, { t: 'rejoinok', ...this.watchInfo(), rec: { mods: rec.mods, hp: rec.hp, alive: rec.alive, ult: rec.ult, wid: prof.wid, wl: prof.wl, x: s.x, z: s.z } });
    this.ui.toast(`↩ ${p.name} is back in the run!`); this.audio.ui('ready');
  }
  // next to a friend who is up (and not paused), on open ground
  rejoinSpot() {
    const L = this.local, o = [L, ...this.remotes.values()].find(q => q && q.alive && !q.pz) || L;
    for (let i = 0; i < 16; i++) { const a = i * 0.9 + 0.4, r = 1.5 + (i >> 2) * 0.7, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r; if (this.map.sample(x, z) > 0.75) return { x, z }; }
    return { x: o.x, z: o.z };
  }
  // you went back into the run (see startRejoin in main.js): where you stand, your HP and ultimate, and what you already got
  rejoin(R) {
    const L = this.local, x = +R.x, z = +R.z;
    if (Number.isFinite(x) && Number.isFinite(z)) L.teleport(x, z);
    L.hp = clamp(Math.round(+R.hp || L.maxHp), 1, L.maxHp); L.ult = clamp(+R.ult || 0, 0, 1); L.ultT = L.ult * ULT_MIN;     // the meter goes on filling from where it was
    this.stage.snapCamera(L.x, L.z); this.aimP.x = L.x; this.aimP.z = L.z - 5;
    this.rejoined = true; this.waveBase = Math.max(0, this.wave - 1); this.coinBase = this.coins | 0;     // you got the XP for those when you left
    this.ui.announce('BACK IN!', `Wave ${Math.max(1, this.wave)} · your upgrades are still yours`, 'big');
    if (R.alive === false) { L.die(); this.tally.deaths = Math.max(0, this.tally.deaths - 1); }     // you left while you were down: a friend can still revive you
    else L.iframes(2);     // a moment to look around before the peas can hit you
  }
  // ---------- CONTINUE RUN: your solo run, saved so you can go on with it later from the lobby ----------
  // only alone and outside a party; it starts again at the beginning of the wave you were in
  get canSave() { return !!(this.host && this.sim && this.solo && !this.spec && !(this.net && this.net.code)); }
  // ub: also what this run is worth so far (the page went away: nothing was counted yet). Leaving counts it first (bank)
  runRecord(ub) {
    const S = this.sim, L = this.local, c = this.cfg;
    if (!this.canSave || this.ended || this.state === 'over' || !L || !L.alive) return null;
    const arena = !S.plan, waiting = this.state === 'upgrade' || this.state === 'shop' || S.paused;
    if (!(S.wave > 0 || (S.gifts | 0) > 0 || (!arena && S.room > 1) || waiting)) return null;      // nothing done yet: nothing to go on with
    let done = S.wave, rw = S.roomWave, pick = '', cards = null, shop = null, pw = 0;
    if (waiting) {     // the wave was cleared: the pick (or Mungo's shop) it was waiting for comes back first
      pick = this.state === 'shop' ? 'shop' : 'up';
      if (pick === 'up') { cards = (this.offer || []).slice(0, 3); pw = this.pickWave | 0; }
      else shop = { ids: this.merch.ids.slice(0, 6), bought: [...this.merch.bought.keys()].slice(0, 6) };
    } else if (S.phase === 'fight' && !(S.waveT > 0)) { done = Math.max(0, S.wave - 1); rw = Math.max(0, S.roomWave - 1); }     // a wave was going on: it starts again
    if (c.mode === 'final') { done = 0; rw = 0; }
    const pv = this.prev || {}, copy = o => JSON.parse(JSON.stringify(o));
    return { v: 1, t: Date.now(), cfg: { map: c.map, mode: c.mode, diff: c.diff, waves: this.waveTotal | 0, seed: c.seed | 0 }, wid: L.wid, wl: (c.me && c.me.wl) | 0,
      mods: copy(L.mods), hp: Math.round(L.hp), ult: Math.round(L.ult * 1000) / 1000, done, rw, at: S.wave | 0, room: S.room | 0, ph: S.phase, gifts: S.gifts | 0, pick, after: S.after === 'clear' ? 'clear' : 'next', pw, cards, shop,
      coins: this.coins | 0, kills: this.kills | 0, pk: (pv.kills | 0) + (L.stats.kills | 0), pd: Math.round((+pv.dmg || 0) + (L.stats.dmg || 0)),
      fo: [...(this.foundPrev || []), ...this.found].map(a => a.id).slice(-60), sold: { n: this.sold.n | 0, v: this.sold.v | 0 }, sec: this.secrets.state(),
      ub: ub && !this.banked ? this.bankData(false) : null };
  }
  // saved as you go (each wave, each cleared room, each pick) and when the page goes away
  checkpoint() { const R = this.runRecord(true); if (R) this.app.save.setCont(R); return !!R; }
  // CONTINUE RUN (main.js continueRun): the saved run goes on
  resumeRun(R) {
    const S = this.sim, L = this.local, mode = this.cfg.mode;
    S.restore(R);
    this.wave = S.wave; this.room = S.room; this.roomWave = S.roomWave;
    this.coins = S.coins = Math.max(0, R.coins | 0); this.kills = S.kills = Math.max(0, R.kills | 0);
    this.waveBase = S.wave; this.coinBase = this.coins; this.rejoined = true;     // what you did before was counted when you left
    this.prev = { kills: Math.max(0, R.pk | 0), dmg: Math.max(0, +R.pd || 0) };
    this.foundPrev = (Array.isArray(R.fo) ? R.fo : []).map(id => this.app.save.item(id | 0)).filter(Boolean);
    if (R.sold && typeof R.sold === 'object') this.sold = { n: Math.max(0, R.sold.n | 0), v: Math.max(0, R.sold.v | 0) };
    this.secrets.restore(R.sec);
    const p = this.resumeSpot(R.ph);
    L.teleport(p.x, p.z); const P = S.P.get(this.me); if (P) { P.x = p.x; P.z = p.z; }
    this.stage.snapCamera(L.x, L.z); this.aimP.x = L.x; this.aimP.z = L.z - 5;
    L.hp = clamp(Math.round(+R.hp || L.maxHp), 1, L.maxHp); L.ult = clamp(+R.ult || 0, 0, 1); L.ultT = L.ult * ULT_MIN; L.iframes(2.5);
    const next = S.wave + 1, boss = this.map.rooms[S.room] && this.map.rooms[S.room].kind === 'boss';
    const sub = mode === 'final' ? 'The Final Battle goes on' : mode === 'rush' ? `Boss ${next} of ${RUSH_N} is next` : S.phase === 'explore' ? (boss ? 'The boss waits behind the next door' : 'Walk into the next ' + this.roomWord) : `Wave ${next} starts in a moment`;
    if (R.pick === 'up') { this.ui.toast(`Welcome back! Wave ${S.wave} is cleared: pick your upgrade`); this.openUpgrades(R.pw || S.wave, R.cards); }
    else if (R.pick === 'shop') { this.ui.toast("Welcome back! Mungo's shop is still open"); this.lastShop = S.wave; this.startShop(S.wave, R.shop); }
    else this.ui.announce('WELCOME BACK!', this.map.name + ' · ' + sub, 'big');
  }
  // where you stand when the run goes on: in the room you were fighting in, the last room you cleared, or at the boss room's door
  resumeSpot(ph) {
    const map = this.map, S = this.sim, rm = map.rooms[S.room] || map.rooms[0];
    let x = map.start.x, z = map.start.z;
    if (S.plan) {
      if (S.phase === 'fight') { x = rm.x; z = rm.z; }
      else if (rm.kind === 'boss' || ph === 'boss') { const G = map.gates[rm.gIn]; if (G) { x = G.x - G.nx * 4.5; z = G.z - G.nz * 4.5; } }
      else if (S.room > 1) { const pr = map.rooms[S.room - 1]; x = pr.x; z = pr.z; }
    }
    return this.openSpot(x, z);
  }
  // the nearest open ground (no pillar, pool or wall)
  openSpot(x0, z0) {
    for (let i = 0; i < 48; i++) { const a = i * 2.4, r = i ? 0.8 + i * 0.35 : 0, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (this.map.sample(x, z) > 1.2) return { x, z }; }
    return { x: x0, z: z0 };
  }
  checkLose() { if (!this.host || this.ended) return; const alive = [...this.sim.P.values()].some(p => p.alive); if (!alive) this.emit('lose', { wave: this.wave, coins: this.coins }); }
  finish(win, d) {
    if (this.ended) return; this.ended = true; this.state = 'over'; this.input.reset();
    if (this.canSave) this.app.save.clearCont();      // a won or lost solo run is over: nothing to go on with
    this.sfx(win ? 'win' : 'lose'); this.audio.setMusic('end'); this.fx.home.on = false;
    if (this.host && this.net && this.net.leader) this.net.setLive(false);       // a finished run can't be watched any more
    if (this.spec) {     // you only watched: how it went, then back to the lobby (you are in the next run)
      this.ui.announce(win ? 'VICTORY!' : 'DEFEATED', win ? 'Your party beat the dungeon!' : 'Your party fell in wave ' + this.wave, win ? 'win' : 'boss');
      setTimeout(() => { if (this.app.game === this) { this.app.toLobby(); this.app.lobby.note('The run is over. You play in the next one!'); } }, 4200);
      return;
    }
    const rush = this.cfg.mode === 'rush', beaten = rush ? (win ? RUSH_N : Math.max(0, this.wave - 1)) : 0;
    const best = this.cfg.mode === 'infinity' ? this.app.save.setBest(this.cfg.map, this.wave) : rush ? this.app.save.setRush(this.cfg.map, beaten) : null;
    // a win only counts as clearing the dungeon on this difficulty with at least its standard number of waves
    if (win) { if (this.cfg.mode === 'normal' && this.waveTotal >= (DIFF[this.cfg.diff] || DIFF.medium).waves) this.app.save.markCleared(this.cfg.map, this.cfg.diff); else this.app.save.stat('wins'); }
    const story = win && this.cfg.mode === 'final' ? this.finalReward() : null;
    const xp = this.bank(win);
    const res = () => this.app.game === this && this.ui.results({ win, mode: this.cfg.mode, map: this.map.name, diff: this.cfg.diffName, wave: this.wave, beaten, coins: this.coins, kills: this.local.stats.kills + ((this.prev && this.prev.kills) | 0), dmg: Math.round(this.local.stats.dmg + ((this.prev && this.prev.dmg) || 0)), best, loot: [...(this.foundPrev || []), ...this.found], sold: this.sold, xp, story });
    // the story: a dungeon won in Dungeon mode opens its chapter, and the first time, the film plays before the results
    const film = win ? this.storyFilm() : null;
    if (film) setTimeout(() => { if (this.app.game === this && !this.app.story.play(film, { cast: this.castList(), onEnd: res })) res(); }, 2200);
    else setTimeout(res, win ? 1800 : 1200);
  }
  // beating the Void Pod: coins (many more the first time on each difficulty) and the Star Crown the first time
  finalReward() {
    const s = this.app.save, crown = !(s.d.story.won > 0), first = s.finalWon(this.cfg.diff);
    const n = (first ? { easy: 3000, medium: 5000, hard: 8000 } : { easy: 800, medium: 1200, hard: 2000 })[this.cfg.diff] || 1200;
    this.addCoins(n); this.ui.coinPop(n);
    if (crown) this.ui.toast('STAR CROWN unlocked! Wear it from the Wardrobe');
    return { coins: n, first, crown };
  }
  storyFilm() {
    const s = this.app.save, S = s.d.story;
    if (this.cfg.mode === 'final') return S.seen.includes('ending') || window.__noIntro ? null : 'ending';
    const id = this.cfg.mode === 'normal' ? this.cfg.map : null;
    if (!id || !chapter(id)) return null;
    s.storyOpenMap(id);
    return S.seen.includes(id) || window.__noIntro ? null : id;
  }
  // who is in the film: you first, then your party
  castList() { const me = this.cfg.me, ps = this.cfg.party || []; return [me, ...ps.filter(p => p && p.id !== me.id)].slice(0, 4).map(p => ({ color: p.color, wid: p.wid, arm: p.arm, cos: p.cos, name: p.name })); }
  // your bean's XP and the run's numbers for the stats page, once per run (leaving early counts what you did so far).
  // XP: 1 a pea, 12 a wave, 120 a boss, 40 a golden pea, 30 a friend you got back up, and a bonus for winning
  bank(win) {
    if (this.banked || this.spec || !this.local) return null; this.banked = true;
    return this.app.save.bankRun(this.bankData(win));
  }
  // what this run (so far) is worth: XP, and the numbers for the stats page. After going back in (a friend's run, or
  // CONTINUE RUN) only what happened since counts: the rest was counted when you left
  bankData(win) {
    const T = this.tally, inf = this.cfg.mode === 'infinity', kills = this.local.stats.kills | 0, D = DIFF[this.cfg.diff] || DIFF.medium;
    const bosses = T.bosses + (win && !inf ? 1 : 0);      // the big boss at the end
    const cleared = Math.max(0, (win ? this.wave : this.host && this.sim ? this.doneWaves() : this.wave - 1) - (this.waveBase | 0));
    const st = { bosses, golden: T.golden, revives: T.revives, deaths: T.deaths, ults: T.ults, secrets: T.secrets, chests: T.chests, waves: cleared, coins: Math.max(0, (this.coins | 0) - (this.coinBase | 0)), armor: this.found.length, time: Math.round(this.time || 0) };
    let xp = kills + cleared * 12 + bosses * 120 + T.golden * 40 + T.revives * 30 + T.secrets * 50 + (T.chests - T.big) * 25 + T.big * 80;
    const dk = { easy: 0.7, medium: 1, hard: 1.5 }[this.cfg.diff] || 1;
    if (win && this.cfg.mode === 'rush') xp += Math.round(450 * dk);
    else if (win && this.cfg.mode === 'final') xp += Math.round(600 * dk);
    else if (win && !inf) xp += Math.round(250 * dk * clamp((this.waveTotal || D.waves) / D.waves, 0.5, 3));
    const wid = this.cfg.me && this.cfg.me.wid;
    return { st, xp, kills, max: kills + ((this.prev && this.prev.kills) | 0), wid: WEAPONS[wid] && !this.rejoined ? wid : '' };
  }
  // waves fully cleared so far (leader): a wave that is still going does not count yet
  doneWaves() { const S = this.sim; return S.paused || S.phase !== 'fight' || S.waveT > 0 ? S.wave : Math.max(0, S.wave - 1); }
  // ---------- target lock: click (PC) or tap (iPad) a pea ----------
  mkMarker() {
    const g = new THREE.Group(), col = '#ffd84a';
    const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.84, 1, 48), mat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.1; g.add(ring);
    const ticks = new THREE.Group(); ticks.position.y = 0.11; g.add(ticks);
    for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.RingGeometry(1.14, 1.32, 10, 1, i * Math.PI / 2 - 0.34, 0.68), mat); t.rotation.x = -Math.PI / 2; ticks.add(t); }
    const chev = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.44, 4), new THREE.MeshBasicMaterial({ color: col, toneMapped: false })); chev.rotation.x = Math.PI; g.add(chev);
    fxLayer(g); g.visible = false; this.stage.scene.add(g);
    this.marker = { g, ring, ticks, chev, mat, pop: 0 };
  }
  setTarget(e) {
    if (this.target === e.id) return;
    if (this.lockE) this.lockE.lock = false;
    this.target = e.id; this.lockE = e; e.lock = true; this.marker.pop = 1;
    this.sfx('lock', e.x, e.z, 0.9);
    this.fx.ring({ x: e.x, z: e.z, r0: 2.4, r1: Math.max(0.8, 0.6 * (e.scale || 1)), dur: 0.22, cols: ['#ffffff', '#ffd84a', '#ff9a1a'], flash: false });
  }
  clearTarget() { if (this.lockE) this.lockE.lock = false; this.target = 0; this.lockE = null; if (this.marker) this.marker.g.visible = false; }
  // the pea under a screen point, measured where each pea is drawn (its body from feet to head)
  peaAt(px, py, touch) {
    const st = this.stage; let best = null, bd = touch ? 42 : 20;
    for (const e of this.enemies) {
      if (e.st === 'dead' || (e.st === 'rise' && e.spawn < 0.35)) continue;
      const sc = e.scale || 1, y0 = e.y || 0;
      st.toScreen(e.x, y0 + 0.15 * sc, e.z, _sA); if (!_sA.vis) continue;
      const ax = _sA.x, ay = _sA.y; st.toScreen(e.x + 1, y0 + 0.15 * sc, e.z, _sB); const ppm = Math.abs(_sB.x - ax);
      st.toScreen(e.x, y0 + 1.3 * sc, e.z, _sB);
      const d = segD(px, py, ax, ay, _sB.x, _sB.y) - 0.55 * sc * ppm;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  updateTarget(inp) {
    const L = this.local, pt = inp.tap || inp.click;
    if (pt && this.state === 'play' && L.alive && !this.cine.active) {
      const e = this.peaAt(pt.x, pt.y, !!inp.tap);
      if (e) this.setTarget(e);
      else if (inp.tap && !inp.tap.j) this.clearTarget();      // tapping empty ground lets go
      else if (inp.click && this.lockE) { this.stage.groundAt(pt.x, pt.y, _gp); if (Math.hypot(_gp.x - this.lockE.x, _gp.z - this.lockE.z) > 6) this.clearTarget(); }   // so does clicking far away from it
    }
    if (this.target) {
      const e = this.findE(this.target);
      // it lets go by itself when the pea dies or gets too far away
      if (!e || e !== this.lockE || e.st === 'dead' || e.gone || !L.alive || Math.hypot(e.x - L.x, e.z - L.z) > 18) this.clearTarget();
      else e.lock = true;
    }
  }
  updateMarker(rdt) {
    const M = this.marker, e = this.lockE;
    if (!e || !this.target || this.cine.active || this.state === 'over') { M.g.visible = false; return; }
    const t = this.stage.time, sc = e.scale || 1; M.pop = Math.max(0, M.pop - rdt * 4);
    const rr = Math.max(0.78, 0.62 * sc) * (1 + M.pop * 0.6);
    M.g.visible = true; M.g.position.set(e.x, 0, e.z);
    M.ring.scale.setScalar(rr * (1 + 0.05 * Math.sin(t * 7))); M.ticks.scale.setScalar(rr); M.ticks.rotation.y += rdt * 1.8;
    M.chev.position.y = (e.y || 0) + 1.7 * sc + 0.4 + Math.sin(t * 5.5) * 0.12; M.chev.rotation.y += rdt * 3;
    M.mat.opacity = 0.72 + 0.25 * Math.sin(t * 8);
  }
  // ---------- per frame ----------
  aimPoint() {
    const inp = this.input, L = this.local, T = this.lockE;
    // locked on: attacks, abilities and facing all go at the target
    if (T && this.target) { this.aimP.x = T.x; this.aimP.z = T.z; this.aimP.lock = true; return this.aimP; }
    this.aimP.lock = false;
    if (inp.lastPointer === 'mouse' && !TOUCH) { this.stage.groundAt(inp.mouse.x, inp.mouse.y, this.aimP); return this.aimP; }
    // touch: aim at the nearest zombie in front (or any close one), else straight ahead
    let best = null, bs = 1e9;
    for (const e of this.enemies) { if (e.st === 'dead' || e.st === 'rise') continue; const dx = e.x - L.x, dz = e.z - L.z, d = Math.hypot(dx, dz); if (d > 9) continue; const ang = Math.abs(wrapAngle(Math.atan2(dx, dz) - L.yaw)); const s = d + ang * 2.2; if (s < bs) { bs = s; best = e; } }
    if (best) { this.aimP.x = best.x; this.aimP.z = best.z; }
    else { const mx = inp.move.x, mz = inp.move.z, m = Math.hypot(mx, mz); const yaw = m > 0.2 ? Math.atan2(mx, mz) : L.yaw; this.aimP.x = L.x + Math.sin(yaw) * 6; this.aimP.z = L.z + Math.cos(yaw) * 6; }
    return this.aimP;
  }
  update(rdt) {
    const inp = this.input; inp.update();
    if (this.boons && !(this.intro && this.intro.active) && this.time > 0.5) { const b = this.boons; this.boons = null; this.ui.toast('🔥 Your offerings: ' + b.map(x => boonText(SLOTS[x[0]], x[1])).join(' · ')); }
    const paused = this.paused || this.state === 'upgrade' || this.state === 'shop';
    if (this.state === 'shop' && this.host && !this.paused) { this.shopT -= rdt; if (this.shopT <= 0) this.endShop(); }     // time is up: the run goes on (the pause menu stops the clock when you play alone)
    this.merch.update(this.paused ? 0 : rdt);
    // time: hit-stop freezes the action for a few frames, slow motion for effects
    let gdt = rdt;
    if (this.hitT > 0) { this.hitT -= rdt; gdt = rdt * 0.06; }
    if (this.slowT > 0) { this.slowT -= rdt; gdt *= this.slowK; }
    const cine = this.cine.active;
    if (cine) gdt = 0;
    if (paused) gdt = 0;
    this.time += gdt;
    if (inp.wheel && !cine) this.stage.dist = clamp(this.stage.dist + inp.wheel * 1.5, 16, 32);
    const op = this.intro && this.intro.active ? this.intro : null;   // the opening film is playing
    if (inp.pressed('pause') && this.state !== 'over' && !op) this.ui.togglePause(this);
    if (this.spec) this.specInput(inp, rdt); else this.updateTarget(inp);
    const aim = this.aimPoint();
    const intro = this.boss && this.boss.introActive;
    const L = this.local, frozen = cine || paused || this.state === 'over' || intro;
    const selfPz = L.pz;
    if (!(cine && this.cine.bean === L.bean)) L.update(selfPz ? 0 : gdt, frozen || op || this.spec || selfPz ? null : inp, aim, frozen || this.spec || selfPz);
    for (const r of this.remotes.values()) if (!(cine && this.cine.bean === r.bean)) r.update(rdt, this.net ? this.net.now() : 0, frozen);
    // the leader's simulation
    if (this.sim) {
      const P = this.sim.P.get(this.me); if (P) { P.x = L.x; P.z = L.z; P.alive = L.alive; P.hp = L.hp; P.pz = L.pz; P.hidden = L.vanishT > 0 || L.pz; }
      for (const r of this.remotes.values()) { const Q = this.sim.P.get(r.id); if (Q) { Q.x = r.x; Q.z = r.z; Q.alive = r.alive; Q.pz = r.pz; Q.hidden = r.vanishT > 0 || r.pz; } }
      // a party run stops only when every player in it has paused
      if (this.net && this.net.active) { let n = 0, z = 0; for (const p of this.sim.P.values()) { n++; if (p.pz) z++; } if (this.setAllPaused(n > 0 && z === n)) this.snapT = 0; }
      if (!cine && !paused && !op && !this.cine.pending && this.state !== 'over') { this.sim.step(gdt); this.chargeUlts(); if (this.state === 'play' && !this.ended) { reviveStep(this, gdt); this.checkLose(); } }
      if (this.net && this.net.active && !cine) { this.snapT -= rdt; if (this.snapT <= 0) { this.snapT = 1 / 14; this.net.broadcast({ t: 'snap', s: this.sim.snapshot(), pz: this.paused ? 1 : 0 }); } }
    } else this.updateMirrors(rdt, frozen);
    if (this.net && this.net.active && !this.spec) { this.sendT -= rdt; if (this.sendT <= 0) { this.sendT = 1 / 15; this.net.sendState(L); } }
    if (!frozen) { this.abil.update(gdt); this.updateEProj(gdt); this.hzfx.update(gdt); this.perks.update(gdt); }
    this.revs.update(rdt); this.pzm.update(rdt); this.pzWatch(); if (this.host) this.stepRejoin(rdt); this.goldFx(frozen ? 0 : gdt);
    if (this.cpT > 0) { this.cpT -= rdt; if (this.cpT <= 0 && this.canSave) this.checkpoint(); }     // CONTINUE RUN: keep your solo run saved
    if (this.sim && !frozen && !op && this.state === 'play' && !this.ended) this.secrets.hostStep();
    this.secrets.update(frozen ? 0 : gdt, frozen);
    this.looks.draw(L, this.perks.bits(), frozen ? 0 : gdt); for (const r of this.remotes.values()) this.looks.draw(r, r.pk || 0, frozen ? 0 : gdt);
    this.looks.update(frozen ? 0 : gdt);
    if (this.boss) this.boss.update(gdt, rdt);
    if (cine) this.cine.update(rdt);
    if (op) op.update(rdt);
    // camera: follow your bean with a little look-ahead toward the aim; in a boss fight it also leans toward
    // the boss and pulls back a little, so you always see both of you
    let ax = clamp((aim.x - L.x) * 0.12, -1.6, 1.6), az = clamp((aim.z - L.z) * 0.12, -1.6, 1.6);
    if (aim.lock) { ax = clamp((aim.x - L.x) * 0.3, -3, 3); az = clamp((aim.z - L.z) * 0.3, -3, 3); }   // keep you and your target in view
    const fxp = this.spec ? this.watched() : this.dead ? this.spectate() : L, still = this.dead || this.spec;
    if (this.spec && this.camSnap && fxp !== L && fxp.buf && fxp.buf.length) { this.camSnap = false; this.stage.snapCamera(fxp.x, fxp.z); }
    const be = this.boss && !this.boss.dead && !this.boss.introActive ? this.boss.e : null; let extra = 0;
    if (be && be.st !== 'dead') {
      const dx = be.x - fxp.x, dz = be.z - fxp.z, d = Math.hypot(dx, dz), k = clamp((d - 3) / 8, 0, 1);
      ax = lerp(ax, dx * 0.5, k); az = lerp(az, dz * 0.5, k); extra = clamp(d - 5, 0, 14) * 0.6;
    }
    if (this.state === 'shop' && this.merch.stall && !still) { const s = this.merch.stall.g.position; ax = (s.x - fxp.x) * 0.5; az = (s.z - fxp.z) * 0.5 + 0.1; extra = -2.5; }
    this.stage.extraDist = damp(this.stage.extraDist || 0, extra, 2.5, rdt);
    this.stage.update(rdt, cine ? this.cine.fxDt : gdt, fxp.x, fxp.z, still && !be ? 0 : ax, still && !be ? 0 : az);
    // cut away the rock between the camera and the bean you are watching
    const cb = cine && this.cine.bean ? this.cine.bean.root.position : null;
    CUT.p.value.set(cb ? cb.x : fxp.x, (cb ? cb.y : (fxp.y || 0)) + 0.9, cb ? cb.z : fxp.z); CUT.c.value.copy(this.stage.cam.position); CUT.r.value = 2.6; CUT.k.value = cine ? 0.4 : 0;
    CUT.q.value.copy(cine && this.stage.cineCam ? this.stage.cineCam.look : CUT.p.value);   // films: keep what the camera looks at visible too
    if (op && op.active) op.cut(CUT);
    this.updateMarker(rdt);
    this.audio.listen(fxp.x, fxp.z);
    if (this.kPend) { const n = this.kPend; this.kPend = 0; this.ui.multiKill(n); this.audio.ui('multi', Math.min(4, n - 3)); this.stage.punch(2 + Math.min(3, n - 3)); this.shake(0.35, 0, 0, true); if (this.solo) this.hitstop(0.06); }
    const hb = this.spec ? fxp : L, H = this.fx.home; H.on = hb.alive && !cine; H.x = hb.x; H.y = (hb.y || 0) + 1; H.z = hb.z;     // coins fly to you (or the friend you watch)
    if (H.got) { this.cStreak = this.time - (this.cLast ?? -9) < 0.6 ? Math.min(this.cStreak + 1, 9) : 0; this.cLast = this.time; H.got = 0; this.audio.play('coin', null, null, 0.8, 0, this.audio.streak(Math.min(this.cStreak, 6)) + 1); this.ui.coinBump(); }
    const sx = L.x - (this.stepX ?? L.x), sz = L.z - (this.stepZ ?? L.z), sd = Math.hypot(sx, sz); this.stepX = L.x; this.stepZ = L.z;
    if (L.alive && !frozen && !(L.y > 0.05) && L.rollT <= 0 && sd < 1) { this.stepD = (this.stepD || 0) + sd; if (this.stepD > 1.3) { this.stepD = 0; this.audio.play('step', L.x, L.z, 1); } }
    this.audio.setFight(this.enemies.length ? Math.min(1, this.enemies.length / 8) : 0);
    // screen effects fade
    const F = this.stage.post.fx;
    this.flashK = Math.max(0, this.flashK - rdt * 2.5); if (!cine) { F.flash = this.flashK; F.impact = 0; F.sat = damp(F.sat, L.alive ? 1 : 0.25, 3, rdt); F.dark = this.boss && this.boss.darkK > 0.005 ? this.boss.darkK : 0; F.tintK = damp(F.tintK, L.hurtT > 0 ? 0.35 : 0, 10, rdt); F.tint.set('#ff6060'); F.vign = damp(F.vign, 0.32 + (L.hp < L.maxHp * 0.3 && L.alive ? 0.25 : 0), 4, rdt); F.aberr = damp(F.aberr, 0, 6, rdt); }
    if (this.state === 'play' && !cine) L.ultT += rdt;
    if (L.ult >= 1 && !this.ultReady && L.alive) { this.ultReady = true; this.audio.ui('ultready'); this.ui.ultReady(); }
    this.stage.drawEnemies(this.enemies, cine && this.cine.bean ? { c: this.stage.cam.position, p: CUT.p.value } : null, !!cine);
    this.ui.hud(this);
    this.ui.fireTick(rdt, L.ult >= 1 && L.alive && !cine);      // V's button burns while the ultimate is charged
    inp.endFrame();
  }
  spectate() { for (const r of this.remotes.values()) if (r.alive) return r; return this.local; }
  // ---------- watching a friend's run from the lobby ----------
  watched() { return this.remotes.get(this.watchId) || this.local; }
  setWatch(id) {
    const a = this.remotes.get(this.watchId), b = this.remotes.get(id); if (!b || id === this.watchId) return;
    this.watchId = id; this.downT = 0; if (!a || Math.hypot(a.x - b.x, a.z - b.z) > 18) this.camSnap = true;     // far away: cut there, close by: glide
  }
  cycleWatch(dir) { const ids = [...this.remotes.keys()]; if (ids.length < 2) return; const i = Math.max(0, ids.indexOf(this.watchId)); this.setWatch(ids[(i + dir + ids.length) % ids.length]); this.audio.ui('click'); }
  // A/D or the arrow keys (or Space) switch to another player; when the one you watch is down, the camera moves on by itself
  specInput(inp, rdt) {
    const mx = inp.move.x;
    if (Math.abs(mx) > 0.6) { if (!this.specHeld) { this.specHeld = true; this.cycleWatch(mx > 0 ? 1 : -1); } } else if (Math.abs(mx) < 0.3) this.specHeld = false;
    if (inp.pressed('jump')) this.cycleWatch(1);
    let r = this.remotes.get(this.watchId); const alive = [...this.remotes.values()].filter(o => o.alive);
    if (!r) { r = alive[0] || this.remotes.values().next().value; if (r) { this.watchId = null; this.setWatch(r.id); } return; }
    if (!r.alive && alive.length) { this.downT += rdt; if (this.downT > 2.5) this.setWatch(alive[0].id); } else this.downT = 0;
  }
  // leader: what a friend who starts watching needs, to see the run as it is right now
  watchInfo() {
    const c = this.cfg, ids = new Set([this.me, ...this.remotes.keys()]), B = this.boss;
    return { cfg: { map: c.map, mode: c.mode, diff: c.diff, waves: c.waves, seed: c.seed, party: (c.party || []).filter(p => ids.has(p.id)).map(p => ({ id: p.id, key: p.key || '', name: p.name, color: p.color, wid: p.wid, arm: p.arm || 0, wl: p.wl | 0, cos: p.cos || null })) },
      st: { wave: this.wave, room: this.room, total: this.waveTotal, roomWave: this.roomWave, coins: this.coins, kills: this.kills, state: this.state, gates: (this.map.gates || []).map(G => G.closed ? 1 : 0),
        boss: B && !B.dead && this.bossD ? this.bossD : null, bs: B ? [B.shield ? 1 : 0, B.enraged ? 1 : 0] : 0, sec: this.secrets.state() } };
  }
  // watching: catch up with the run (wave, room, closed gates, a boss in the middle of its fight, upgrade picks)
  lateJoin(s) {
    this.wave = s.wave | 0; this.room = s.room | 0; this.roomWave = s.roomWave | 0; this.coins = Math.max(0, s.coins | 0); this.kills = s.kills | 0;
    if (this.cfg.mode === 'normal' && s.total > 0) this.waveTotal = s.total | 0;
    const G = this.map.gates || []; if (Array.isArray(s.gates)) s.gates.forEach((c, i) => { if (G[i]) { G[i].closed = !!c; G[i].k = c ? 1 : 0; } });
    if (s.boss && typeof s.boss === 'object') {
      this.startBoss(s.boss); const B = this.boss;
      if (B) { B.introT = 0; this.ui.cine(false); if (Array.isArray(s.bs)) { B.shield = !!s.bs[0]; B.enraged = !!s.bs[1]; } }     // no intro: the fight is already on
    }
    if (s.state === 'upgrade' || s.state === 'shop') this.state = s.state;
    if (s.sec) this.secrets.restore(s.sec);
  }
  // ---------- party member: smooth copies of the leader's zombies ----------
  onSnap(s) {
    this.wave = s.wave; this.room = s.room; this.coinsHost = s.coins;
    const seen = new Set();
    for (const a of s.E) {
      const id = a[0]; seen.add(id); let m = this.mirror.get(id);
      if (!m) { m = { id, v: a[1], x: a[2], z: a[3], y: 0, rot: a[4], r: 0.55, scale: a[11], phase: Math.random() * 9, walk: 0, atk: 0, hit: 0, dead: 0, wob: 0, seed: (id * 0.6180339) % 1, spawn: 0, tint: [0, 0, 0, 0], hpf: 1, bar: true, tx: a[2], tz: a[3], vx: 0, vz: 0, kx: 0, kz: 0, st: 'rise', elite: !!a[9], boss: !!a[15] }; m.kind = MODEL_KIND[m.v] || 'walker'; m.r = (KINDS[m.kind] ? KINDS[m.kind].r : 0.55) * (m.elite ? 1.2 : 1); this.mirror.set(id, m); this.enemies.push(m); }
      const nx = a[2], nz = a[3]; m.vx = (nx - m.tx) * 14; m.vz = (nz - m.tz) * 14; m.tx = nx; m.tz = nz; m.trot = a[4];
      m.hpf = a[5]; m.st = ST[a[6]] || 'move'; m.tatk = a[7]; m.walk = a[8]; m.elite = !!a[9]; m.flags = a[10]; m.scale = a[11]; m.ty = a[12]; m.tdead = a[13]; m.spawn = a[14];
    }
    for (const [id, m] of this.mirror) if (!seen.has(id)) { m.gone = true; }
  }
  updateMirrors(dt, frozen) {
    if (frozen) return;
    let w = 0; const E = this.enemies;
    for (const m of E) {
      if (m.gone && (m.st !== 'dead' || m.dead >= 1.2)) { this.mirror.delete(m.id); continue; }
      if (m.st === 'dead') { m.dead = Math.min(1.25, m.dead + dt / 0.8); m.tx += (m.dvx || 0) * dt * 0.5; m.tz += (m.dvz || 0) * dt * 0.5; }
      m.tx += m.vx * dt * 0.5; m.tz += m.vz * dt * 0.5;
      m.x = damp(m.x, m.tx + m.kx * 0.12, 12, dt); m.z = damp(m.z, m.tz + m.kz * 0.12, 12, dt); m.kx *= Math.exp(-6 * dt); m.kz *= Math.exp(-6 * dt);
      m.y = damp(m.y, m.ty || 0, 14, dt); m.rot = dampAngle(m.rot, m.trot ?? m.rot, 12, dt); m.atk = damp(m.atk, m.tatk || 0, 14, dt);
      m.hit = Math.max(0, m.hit - dt * 5); m.phase += dt * (3 + m.walk * 4);
      const f = m.flags || 0, t = m.tint, pulse = 0.5 + 0.5 * Math.sin(this.time * 10 + m.seed * 20);
      if (f & 1) t.splice(0, 4, 0.75, 0.93, 1, 0.7); else if (f & 16) t.splice(0, 4, 1, 1, 0.55, 0.35 + pulse * 0.4); else if (f & 2) t.splice(0, 4, 1, 0.45, 0.1, 0.25 + pulse * 0.25); else if (f & 4) t.splice(0, 4, 0.45, 1, 0.25, 0.3 + pulse * 0.15); else if (f & 8) t.splice(0, 4, 1, 0.12, 0.2, 0.3); else if (f & 4096) t.splice(0, 4, 1, 0.78, 0.22, 0.3 + pulse * 0.22); else if (f & 8192) { const p = PAINT_TINT[(m.id | 0) % 4]; t.splice(0, 4, p[0], p[1], p[2], 0.42 + pulse * 0.12); } else if (f & 32) t.splice(0, 4, 0.55, 0.85, 1, 0.3); else if (f & 512) t.splice(0, 4, 0.55, 0.95, 1, 0.3 + pulse * 0.35); else if (f & 256) t.splice(0, 4, 1, 0.5, 0.12, 0.12 + pulse * 0.2); else if (f & 1024) t.splice(0, 4, 0.5, 0.2, 0.95, 0.5); else if (f & 64) t.splice(0, 4, 0.45, 1, 0.72, 0.2 + pulse * 0.14); else if (m.elite) t.splice(0, 4, 0.72, 0.3, 1, 0.22 + pulse * 0.12); else t[3] = 0;
      m.wob = f & 16 ? m.wob + dt : 0; m.bub = f & 128; m.dig = f & 2048;
      E[w++] = m;
    }
    E.length = w;
  }
  // the guard's shield: is the attacker in front of it? (the leader decides for real, this is for what you see)
  guardFront(e, pid) { const a = pid === this.me ? this.local : this.remotes.get(pid); if (!a) return false; const dx = a.x - e.x, dz = a.z - e.z, d = Math.hypot(dx, dz) || 1; return (dx * Math.sin(e.rot) + dz * Math.cos(e.rot)) / d > 0.42; }
  blockFx(x, z, mine) { this.fx.burst('sparks', x, 0.9, z, { n: mine ? 10 : 5, cols: ['#ffffff', '#e0e6f0', '#8a9098'] }); this.sfx('clang', x, z, mine ? 0.7 : 0.4); }
  // the golden pea: a trail of sparkles, and an arrow at the edge of the screen when it runs out of sight
  goldFx(dt) {
    let G = null; for (const e of this.enemies) if (e.v === GOLD_V && e.st !== 'dead' && !e.gone && (e.spawn ?? 1) > 0.6) { G = e; break; }
    const el = document.getElementById('goldArrow');
    if (!G || this.cine.active || this.state !== 'play') { if (el.classList.contains('on')) el.classList.remove('on'); return; }
    this.goldT -= dt; if (dt > 0 && this.goldT <= 0) { this.goldT = 0.07; this.fx.burst('magic', G.x + rand(-0.3, 0.3), 0.7 + rand(0, 0.7), G.z + rand(-0.3, 0.3), { cols: GOLDC, n: 1 }); }
    const v = this._gv || (this._gv = new THREE.Vector3()); v.set(G.x, 0.8, G.z).project(this.stage.cam);
    const W = innerWidth, H = innerHeight, sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H, m = 46;
    const off = v.z > 1 || sx < 10 || sx > W - 10 || sy < 10 || sy > H - 10;
    el.classList.toggle('on', off); if (!off) return;
    const cx = W / 2, cy = H / 2; let dx = sx - cx, dy = sy - cy; if (v.z > 1) { dx = -dx; dy = -dy; }
    const k = Math.min((W / 2 - m) / Math.abs(dx || 1e-6), (H / 2 - m) / Math.abs(dy || 1e-6));
    el.style.transform = `translate(${(cx + dx * k).toFixed(1)}px, ${(cy + dy * k).toFixed(1)}px) translate(-50%, -50%) rotate(${Math.atan2(dy, dx).toFixed(3)}rad)`;
  }
  dispose() {
    this.fx.home.on = false;
    clearTimeout(this.pickTimer); if (this.intro) this.intro.dispose(); this.hzfx.dispose(); this.looks.dispose(); this.merch.dispose(); this.revs.dispose(); this.pzm.dispose(); this.secrets.dispose(); document.getElementById('goldArrow').classList.remove('on');
    for (const b of this.beans) { if (b.trail) this.fx.removeTrail(b.trail); b.dispose(); }
    for (const p of this.eproj.values()) p.orb.visible = false;
    if (this.boss) this.boss.dispose();
    this.marker.g.removeFromParent(); this.marker.g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    this.cine.dispose(); this.abil.clear(); this.fx.clear(); this.stage.clearMap(); this.stage.drawEnemies([]);
    const F = this.stage.post.fx; F.flash = 0; F.impact = 0; F.sat = 1; F.dark = 0; F.tintK = 0; F.aberr = 0; F.vign = 0.32;
    this.stage.cineCam = null; this.stage.extraDist = 0; CUT.r.value = 0; CUT.k.value = 0;
  }
}
