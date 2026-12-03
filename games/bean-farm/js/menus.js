// All the menus. Each opens a panel (ui.open) and talks to the game (G).
import { ITEMS, CROPS, TOOLS, BUILDS, CREATURES, VARIETIES, ACCESSORIES, ACC_SLOTS, ACC_TABS, RARITY, QUESTS, MAIN_ORDER, REGIONS, SHOPS, FIELD_SIZES, FIELD_COST, NPCS, BASIC_CROPS, SPRINKLERS, PICKAXES, ORES, HOUSE_LEVELS, xpFor } from './data.js';
import { TOOL_SVG, esc, hl, fmt } from './ui.js';
import { AREAS, CORRIDORS, STALLS } from './world.js';
import { setVolumes } from './audio.js';
import { wipe } from './save.js';

const RESEARCH = [
  { give: { mushroom: 3 }, get: { glowing_blueberry_seed: 1 } }, { give: { wildflower: 3, honey: 1 }, get: { moon_flower_seed: 1 } },
  { give: { wild_pumpkin: 4 }, get: { giant_pumpkin_seed: 1 } }, { give: { crystal_shard: 2 }, get: { crystal_potato_seed: 1 } },
  { give: { rainbow_petal: 2 }, get: { rainbow_strawberry_seed: 1 } }, { give: { magic_acorn: 2 }, get: { golden_carrot_seed: 1 } },
  { give: { feather: 2, egg: 1 }, get: { super_fert: 2 } }, { give: { star_fragment: 1 }, get: { super_fert: 4 } }, { give: { snowflake: 3 }, get: { crystal_shard: 1 } }
];

export class Menus {
  constructor(G) { this.G = G; this.ui = G.ui; this.sel = null; }
  el(html) { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  btn(label, fn, cls = '', disabled = false) { const b = document.createElement('button'); b.className = 'btn ' + cls; b.innerHTML = label; b.disabled = disabled; b.addEventListener('click', () => { if (!b.disabled) { fn(); this.ui.refresh(); } }); return b; }
  // a shop row: icon, title, text, price + buttons
  row(icon, title, text, buttons, o = {}) {
    const r = this.el(`<div class="row ${o.cls || ''}"><div class="ric">${icon}</div><div class="rtx"><div class="rt">${title}</div><div class="rd">${text}</div></div><div class="rb"></div></div>`);
    if (o.rar) r.style.setProperty('--r', RARITY[o.rar].col);
    for (const b of buttons) r.querySelector('.rb').append(b);
    return r;
  }
  price(n) { return `<span class="price">${fmt(n)} <b class="coin"></b></span>`; }
  coinsLine(body) { body.append(this.el(`<div class="wallet">You have ${this.price(this.G.S.coins)}</div>`)); }
  list(items) { return Object.entries(items).map(([k, n]) => `${n} ${ITEMS[k].icon} ${ITEMS[k].name}`).join(' + '); }

  // ---------- backpack ----------
  inventory() {
    const G = this.G, S = G.S;
    this.ui.open('🎒 Backpack', [], (body) => {
      const list = Object.keys(S.inv).filter(k => S.inv[k] > 0).sort((a, b) => (ITEMS[a].cat > ITEMS[b].cat ? 1 : -1)).map(id => ({ id, n: S.inv[id] }));
      body.append(this.el(`<div class="sub">${list.length}/${S.slots} slots · extra items go to the storage shed (${Object.keys(S.shed).length} kinds stored)</div>`));
      const wrap = this.el('<div class="split"></div>');
      wrap.append(this.ui.itemGrid(list, id => { this.sel = id; this.ui.refresh(); }, { slots: S.slots, sel: this.sel }));
      const info = this.el(`<div class="side">${this.ui.itemInfo(this.sel)}</div>`);
      if (this.sel && (ITEMS[this.sel]?.seedOf || ITEMS[this.sel]?.cat === 'sprinkler') && S.inv[this.sel]) info.append(this.btn(ITEMS[this.sel].seedOf ? '🌱 Plant these' : '💧 Put it on your farm', () => { this.ui.close(); G.select(this.sel); }, 'green'));
      wrap.append(info); body.append(wrap);
    });
  }
  // ---------- storage shed ----------
  storage() {
    const G = this.G, S = G.S;
    this.ui.open('📦 Storage Shed', [], body => {
      body.append(this.el('<div class="sub">Click an item to move the whole stack. Shift-click moves one.</div>'));
      const two = this.el('<div class="two"></div>');
      const bag = Object.keys(S.inv).map(id => ({ id, n: S.inv[id] })), shed = Object.keys(S.shed).map(id => ({ id, n: S.shed[id] }));
      const a = this.el(`<div><h3>Backpack (${bag.length}/${S.slots})</h3></div>`); a.append(this.ui.itemGrid(bag, (id, e) => { const n = e.shiftKey ? 1 : S.inv[id]; S.inv[id] -= n; if (!S.inv[id]) delete S.inv[id]; S.shed[id] = (S.shed[id] || 0) + n; G.sfx.click(); this.ui.refresh(); }, { small: true, slots: S.slots }));
      const b = this.el(`<div><h3>Shed (no limit)</h3></div>`); b.append(this.ui.itemGrid(shed, (id, e) => { if (!S.inv[id] && G.slotsUsed() >= S.slots) { G.sfx.error(); return; } const n = e.shiftKey ? 1 : S.shed[id]; S.shed[id] -= n; if (!S.shed[id]) delete S.shed[id]; S.inv[id] = (S.inv[id] || 0) + n; G.sfx.click(); this.ui.refresh(); }, { small: true, slots: 12 }));
      two.append(a, b); body.append(two);
      body.append(this.btn('Store all crops & goodies', () => { for (const id of Object.keys(S.inv)) if (['crop', 'animal', 'forage', 'ore', 'wood'].includes(ITEMS[id].cat)) { S.shed[id] = (S.shed[id] || 0) + S.inv[id]; delete S.inv[id]; } G.sfx.click(); }));
    });
  }

  // ---------- selling ----------
  sell(mult = 1, title = '🪙 SELL your crops & ores', filter = null) {
    const G = this.G, S = G.S;
    this.ui.open(title, [], body => {
      this.coinsLine(body);
      if (mult === 1) body.append(this.el('<div class="sub">Tap <b>Sell all</b> next to a crop or ore, or sell everything at once. More coins = more seeds!</div>'));
      const ids = [...new Set([...Object.keys(S.inv), ...Object.keys(S.shed)])].filter(id => ITEMS[id] && ['crop', 'animal', 'forage', 'ore', 'wood'].includes(ITEMS[id].cat) && G.count(id) > 0 && (!filter || filter(id))).sort((a, b) => ITEMS[b].sell - ITEMS[a].sell);
      if (!ids.length) { body.append(this.el('<div class="empty-msg">Nothing to sell yet! Harvest some crops or mine some rocks first. 🥕⛏️</div>')); return; }
      const most = ids.filter(id => ITEMS[id].cat !== 'wood');   // wood is kept for your house (sell it on its own row)
      const total = most.reduce((a, id) => a + G.priceOf(id, mult) * G.count(id), 0);
      if (most.length) body.append(this.btn(`Sell everything${ids.length > most.length ? ' (not wood)' : ''} · ${this.price(total)}`, () => { let n = 0; for (const id of most) n += G.sell(id, G.count(id), mult, mult === 1 ? 'stand' : 'here'); G.ui.toast('🪙 Sold everything for *' + n + '* coins!', 'good'); }, 'gold big'));
      for (const id of ids) {
        const I = ITEMS[id], n = G.count(id), p = G.priceOf(id, mult);
        body.append(this.row(`<div class="emo">${I.icon}</div>`, `${esc(I.name)} <span class="cnt">×${n}</span>`, `<span style="color:${RARITY[I.rarity].col}">${RARITY[I.rarity].name}</span> · ${this.price(p)} each`,
          [this.btn('Sell 1', () => G.sell(id, 1, mult, mult === 1 ? 'stand' : 'here')), this.btn(`All ${this.price(p * n)}`, () => G.sell(id, n, mult, mult === 1 ? 'stand' : 'here'), 'gold')], { rar: I.rarity }));
      }
    });
  }

  // ---------- shops ----------
  shop(id) {
    const G = this.G, S = G.S, SH = SHOPS[id];
    if (id === 'cafe') return this.sell(1.25, '🍲 Café Fava · Chef pays 25% more!', k => ITEMS[k].cat !== 'crop' || CROPS[k]?.lvl >= 3);
    if (id === 'explore') return this.explorer();
    if (id === 'lab') return this.lab();
    if (id === 'boutique' || id === 'clothes') return this.clothes();
    if (id === 'smith') return this.smith();
    if (id === 'buy' || id === 'seeds') {
      return this.ui.open('🌱 BUY', ['🌱 Seeds', '💧 Sprinklers', '🟫 Bigger Farm'], (body, tab) => {
        this.coinsLine(body);
        const nl0 = (S.fieldLvl || 0) + 1;
        // the next bigger farm: on top when you can pay for it, otherwise at the bottom of the list
        const bigRow = () => this.row('<div class="emo">🟫</div>', '<b>Bigger farm!</b>', `A bigger field: <b>${FIELD_SIZES[nl0].join(' x ')} m</b> (now ${FIELD_SIZES[nl0 - 1].join(' x ')} m). Room for lots more crops!`, [this.btn(`Buy ${this.price(FIELD_COST[nl0])}`, () => G.expandField(), 'blue', S.coins < FIELD_COST[nl0])], { cls: 'big-row' });
        const canBig = nl0 < FIELD_SIZES.length, richBig = canBig && S.coins >= FIELD_COST[nl0] && !(G.tutorial && G.tutorial.active);
        if (tab === 0) {
          if (richBig) body.append(bigRow());
          body.append(this.el('<div class="sub">Buy a seed, then click a <b>square in the brown field</b> (or walk there and press <b>E</b>) to plant it. Hold and drag to plant a whole row! It grows all by itself.</div>'));
          for (const c of SH.seeds) this.seedRow(body, c);
          if (canBig && !richBig) body.append(bigRow());
        }
        if (tab === 1) {
          body.append(this.el('<div class="sub">Put a sprinkler <b>anywhere on your farm</b>. Every crop in its <b>blue square</b> grows faster, and the better ones make rare crops more likely too!</div>'));
          for (const [k, W] of Object.entries(SPRINKLERS)) {
            const I = ITEMS[k], n = W.r * 2 + 1, lock = S.level < (W.lvl || 1);
            const got = () => { G.ui.toast(`${I.icon} You got a *${I.name}*! Pick it at the bottom of the screen, then click where it should go.`, 'good'); };
            body.append(this.row(`<div class="emo">${I.icon}</div>`, `${I.name} <span class="cnt">have ${G.count(k)} · placed ${G.builder.objs.filter(o => o.b.type === k).length}</span>`,
              lock ? `🔒 Unlocks at level ${W.lvl}` : `Waters a <b>${n}x${n}</b> square · crops grow <b>${W.speed}x</b> faster${W.luck > 1 ? ' · <b>' + W.luck + 'x</b> rare crops' : ''}`,
              [this.btn(`Buy ${this.price(I.price)}`, () => { if (G.buy(k, 1, I.price)) got(); }, 'blue', lock || S.coins < I.price)], { cls: lock ? 'locked' : '', rar: I.rarity }));
          }
        }
        if (tab === 2) {
          const nl = (S.fieldLvl || 0) + 1;
          for (let k = 1; k < FIELD_SIZES.length; k++) {
            const have = (S.fieldLvl || 0) >= k, next = k === nl;
            body.append(this.row('<div class="emo">🟫</div>', `Field size ${k + 1}: ${FIELD_SIZES[k].join(' x ')} m`, have ? '✔ You have this' : next ? 'Your next bigger farm!' : '🔒 Buy the one before first', [have ? this.btn('Owned ✔', () => {}, '', true) : this.btn(`Buy ${this.price(FIELD_COST[k])}`, () => G.expandField(), 'blue', !next || S.coins < FIELD_COST[k])], { cls: have ? '' : next ? 'big-row' : 'locked' }));
          }
          if (S.slots < 48) body.append(this.row('<div class="emo">🎒</div>', 'Bigger Backpack', `+8 item slots (now ${S.slots}).`, [this.btn(`Buy ${this.price(S.slots * 40)}`, () => G.buyBackpack(), 'blue', S.coins < S.slots * 40)]));
        }
      }, { cls: 'buy-panel' });
    }
  }
  seedRow(body, c) {
    const G = this.G, S = G.S, C = CROPS[c], lock = S.level < C.lvl, id = c + '_seed';
    const bought = n => { if (G.buy(id, n, C.seed)) G.ui.toast(C.icon + ' You bought ' + n + ' *' + C.name + '*! Now *click a square in the brown field* to plant it.', 'good'); };
    body.append(this.row(`<div class="emo">${C.icon}</div>`, `${C.name} <span class="cnt">you have ${G.count(id)}</span>`,
      lock ? `🔒 Unlocks at level ${C.lvl}` : `Grows in ${C.grow} s by itself · sells for ${this.price(C.sell)}${C.regrow ? ' · grows again after picking!' : ''}`,
      [this.btn(`Buy 1 · ${this.price(C.seed)}`, () => bought(1), 'blue', lock || S.coins < C.seed), this.btn(`Buy 5 · ${this.price(C.seed * 5)}`, () => bought(5), 'blue', lock || S.coins < C.seed * 5)], { cls: lock ? 'locked' : '', rar: ITEMS[id].rarity }));
  }
  itemRow(body, it) {
    const G = this.G, I = ITEMS[it];
    body.append(this.row(`<div class="emo">${I.icon}</div>`, `${I.name} <span class="cnt">have ${G.count(it)}</span>`, I.desc || '', [this.btn(`1 · ${this.price(I.price)}`, () => G.buy(it, 1, I.price), '', G.S.coins < I.price), this.btn(`5 · ${this.price(I.price * 5)}`, () => G.buy(it, 5, I.price), 'gold', G.S.coins < I.price * 5)]));
  }
  stall(reg) {
    const G = this.G, R = REGIONS[reg], st = STALLS[reg];
    this.ui.open(`🌟 ${st.name}'s Stall · ${R.name}`, [], body => {
      this.coinsLine(body);
      body.append(this.el(`<div class="sub">Rare seeds that only grow from the wild. You can also find things to pick up all over ${R.name}: ${R.forage.filter((v, i, a) => a.indexOf(v) === i).map(f => ITEMS[f].icon + ' ' + ITEMS[f].name).join(', ')}.</div>`));
      this.seedRow(body, R.seed);
      if (reg === 'meadow') this.seedRow(body, 'sunflower');
      if (reg === 'pumpkin') this.seedRow(body, 'pumpkin');
      this.itemRow(body, 'fertilizer');
    });
  }
  lab() {
    const G = this.G;
    this.ui.open('🔬 Dr. Lima\'s Lab · Research', [], body => {
      body.append(this.el('<div class="sub">Bring wild samples and Dr. Lima turns them into rare seeds and super fertilizer. *For science!*</div>'.replace(/\*(.+?)\*/g, '<em>$1</em>')));
      for (const r of RESEARCH) {
        const can = Object.entries(r.give).every(([k, n]) => G.count(k) >= n), out = Object.keys(r.get)[0];
        body.append(this.row(`<div class="emo">${ITEMS[out].icon}</div>`, `${this.list(r.get)}`, `Needs ${Object.entries(r.give).map(([k, n]) => `<span class="${G.count(k) >= n ? 'ok' : 'no'}">${n} ${ITEMS[k].icon} ${ITEMS[k].name} (${G.count(k)})</span>`).join(' + ')}`,
          [this.btn('Research', () => { for (const [k, n] of Object.entries(r.give)) G.take(k, n); for (const [k, n] of Object.entries(r.get)) G.give(k, n); G.sfx.quest(); G.addXP(20); G.ui.toast('🔬 Research done! Got ' + this.list(r.get), 'good'); }, 'green', !can)], { rar: ITEMS[out].rarity }));
      }
    });
  }
  // ---------- Bean Style: Old Pinto's clothes shop in Bean City ----------
  clothes() {
    const G = this.G, S = G.S;
    this.ui.open('👒 Bean Style', ['🎩 Clothes', '🫘 Bean Colors'], (body, tab) => {
      this.gearMode(tab === 0);
      this.coinsLine(body);
      if (tab === 0) return this.gearTab(body);
      body.append(this.el('<div class="sub">A whole new color for your bean! Some unlock as you level up, the fancy ones you can buy. Change color any time in your farmhouse.</div>'));
      const grid = this.el('<div class="cards"></div>');
      for (const [k, V] of Object.entries(VARIETIES)) {
        const u = V.unlock, own = (u.lvl && S.level >= u.lvl) || S.owned.variety[k], on = S.look.variety === k;
        const c = this.el(`<div class="card ${on ? 'on' : ''}"><div class="swatch" style="background:${V.pattern === 'rainbow' ? 'linear-gradient(135deg,#ff5a8a,#ffd23a,#5ad1ff)' : `linear-gradient(135deg,${V.c1},${V.c2 || V.c1})`}"></div><div class="cn">${V.name}</div><div class="cd">${on ? '✔ Your color' : own ? (V.effect || 'Yours!') : u.lvl ? '🔒 Level ' + u.lvl : u.price ? (V.effect || '') : '🏆 Quest reward'}</div></div>`);
        if (own) c.append(this.btn(on ? 'Wearing' : 'Use', () => { S.look.variety = k; G.refreshLook(); G.player.bean.play('celebrate'); G.sfx.buy(); }, 'green small', on));
        else if (u.price) c.append(this.btn(`Buy ${this.price(u.price)}`, () => { if (G.spend(u.price)) { S.owned.variety[k] = 1; S.look.variety = k; G.refreshLook(); G.player.bean.play('celebrate'); G.ui.toast('🫘 You are a *' + V.name + '* now!', 'good'); } }, 'gold small', S.coins < u.price));
        grid.append(c);
      }
      body.append(grid);
    }, { cls: 'buy-panel', onClose: () => this.gearMode(false) });
  }
  // ---------- your house: upgrade it at the mailbox ----------
  house() {
    const G = this.G, S = G.S;
    this.ui.open('🏠 Your House', [], body => {
      const lvl = S.houseLvl || 1, L = HOUSE_LEVELS[lvl], N = HOUSE_LEVELS[lvl + 1], wood = G.count('wood');
      body.append(this.el(`<div class="wallet">You have ${this.price(S.coins)} · 🪵 <b>${fmt(wood)}</b> wood</div>`));
      body.append(this.el(`<div class="sub">Level <b>${lvl}</b>: <b>${L.name}</b>. ${N ? 'Make it bigger! Get 🪵 wood by chopping trees in the <b>forest</b> (walk down past your field).' : 'This is the biggest house there is. Wow!'}</div>`));
      HOUSE_LEVELS.forEach((H, k) => {
        if (!H) return;
        const have = k <= lvl, next = k === lvl + 1, okC = S.coins >= H.coins, okW = wood >= H.wood;
        const cost = H.coins ? `${this.price(H.coins)} + <b style="color:${okW ? 'inherit' : '#d33'}">${H.wood} 🪵</b>` : 'free';
        const b = have ? this.btn(k === lvl ? 'Your house ✔' : 'Done ✔', () => {}, '', true)
          : next ? this.btn(`Build it! ${this.price(H.coins)}`, () => { if (G.upgradeHouse()) this.ui.refresh(); }, 'gold', !(okC && okW))
          : this.btn('🔒', () => {}, '', true);
        body.append(this.row(`<div class="emo">${['', '🛖', '🏠', '🏡', '🏰', '🏯'][k]}</div>`, `${k}. ${H.name}`, `${H.desc}<br>${have ? '' : 'Costs ' + cost}`, [b], { cls: next ? 'big-row' : have ? '' : 'locked', rar: ['', 'common', 'uncommon', 'rare', 'epic', 'legendary'][k] }));
      });
    }, { cls: 'side-panel', onClose: () => G.houseViewEnd() });
  }
  // ---------- Flint the blacksmith: pickaxes ----------
  smith() {
    const G = this.G, S = G.S;
    S.picks = S.picks || { wood: 1 };
    this.ui.open('⛏️ Blacksmith', [], body => {
      this.coinsLine(body);
      body.append(this.el('<div class="sub">A stronger pickaxe can break <b>harder rocks</b> (gold, rubies, diamonds...) and breaks every rock <b>faster</b>. Find the mine north of your farm!</div>'));
      const hard = p => Object.values(ORES).filter(O => O.hard <= p.power).map(O => O.icon).join('');
      for (const [k, P] of Object.entries(PICKAXES)) {
        const own = S.picks[k], using = (S.pick || 'wood') === k;
        const b = using ? this.btn('Using ✔', () => {}, '', true)
          : own ? this.btn('Use', () => { S.pick = k; G.sfx.buy(); G.ui.toast(`⛏️ You are using the *${P.name}* now.`, 'good'); }, 'green')
          : this.btn(`Buy ${this.price(P.price)}`, () => { if (!G.spend(P.price)) return; S.picks[k] = 1; S.pick = k; G.sfx.buy(); G.player.bean.play('celebrate'); const q = G.player.pos; G.fx.burst('confetti', q.x, q.y + 0.6, q.z, 26); G.ui.toast(`⛏️ You got the *${P.name}*! It breaks ${hard(P)}`, 'good'); }, 'gold', S.coins < P.price);
        body.append(this.row(`<div class="emo" style="color:${P.col}">⛏️</div>`, `${P.name} <span class="cnt">power ${P.power}</span>`, `${P.desc || ''}<br>Breaks: ${hard(P)}`, [b], { rar: P.rarity, cls: using ? 'big-row' : '' }));
      }
    });
  }
  // ---------- bean gear (a tab in the BUY shop): try things on, buy them, wear them ----------
  // the shop slides to the side and the camera looks at your bean while this tab is open
  gearMode(on) {
    const G = this.G, P = G.player, el = document.getElementById('panel');
    if (on === !!this.gearOn) return;
    this.gearOn = on; this.tryOn = null;
    el.classList.toggle('side-panel', on); el.classList.toggle('gear-panel', on);
    P.faceCam = on;
    if (on) {
      const r = G.cam.right(), f = G.cam.forward(), tall = innerWidth < 700 || innerHeight > innerWidth * 1.1;
      const off = tall ? { x: -f.x * 3.3, z: -f.z * 3.3 } : { x: r.x * 2.3, z: r.z * 2.3 };
      G.cam.frame(P.pos.x + off.x, P.pos.z + off.z, 8);
    } else { G.cam.unframe(); G.refreshLook(); }
  }
  gearTab(body) {
    const G = this.G, S = G.S, slot = this.gearSlot || 'hat';
    body.append(this.el('<div class="sub">Tap something to <b>try it on</b>. Buy it to keep it!</div>'));
    const chips = this.el('<div class="chips"></div>');
    for (const s of ACC_SLOTS) {
      const b = this.el(`<button class="chip ${s === slot ? 'on' : ''}">${ACC_TABS[s]}</button>`);
      b.addEventListener('click', () => { G.sfx.click(); this.gearSlot = s; this.tryOn = null; G.refreshLook(); this.ui.refresh(); });
      chips.append(b);
    }
    body.append(chips);
    const grid = this.el('<div class="cards gear"></div>');
    for (const [k, A] of Object.entries(ACCESSORIES[slot])) {
      if (k === 'none') continue;
      const own = S.owned[slot][k], wearing = S.look[slot] === k, trying = !own && this.tryOn && this.tryOn[0] === slot && this.tryOn[1] === k;
      const rar = A.rarity || (A.price >= 700 ? 'rare' : 'common');
      const c = this.el(`<div class="card gcard ${wearing ? 'on' : ''} ${trying ? 'try' : ''}" style="--r:${RARITY[rar].col}"><div class="gi">${A.icon || '✨'}</div><div class="cn">${A.name}</div><div class="cd">${wearing ? '✔ Wearing it' : own ? 'Yours!' : trying ? '👀 Trying it on' : A.quest ? '🏆 Quest reward' : A.desc || RARITY[rar].name}</div></div>`);
      c.addEventListener('click', e => {
        if (e.target.closest('.btn')) return;
        if (own) { if (!wearing) this.equip(slot, k); this.ui.refresh(); return; }
        this.tryOn = [slot, k]; G.player.bean.setLook(S.look.variety, { ...S.look, [slot]: k }); G.player.bean.play('celebrate'); G.sfx.click2(); this.ui.refresh();
      });
      c.append(wearing ? this.btn('Take off', () => this.equip(slot, 'none'), 'small')
        : own ? this.btn('Wear', () => this.equip(slot, k), 'green small')
        : A.quest ? this.btn('🔒 ' + QUESTS[A.quest].title, () => {}, 'small', true)
        : this.btn(`Buy ${this.price(A.price)}`, () => {
          if (!G.spend(A.price)) return;
          S.owned[slot][k] = 1; this.tryOn = null; this.equip(slot, k);
          G.ui.toast(`${A.icon || '✨'} You got the *${A.name}*! Looking good!`, 'good'); const q = G.player.pos; G.fx.burst('confetti', q.x, q.y + 0.6, q.z, 26);
        }, 'gold small', S.coins < A.price));
      grid.append(c);
    }
    body.append(grid);
  }
  equip(slot, k) { const G = this.G; G.S.look[slot] = k; G.refreshLook(); G.player.bean.play('celebrate'); G.sfx.buy(); }
  explorer() {
    const G = this.G, S = G.S;
    this.ui.open('🗺️ Navy\'s Explorer Hut', [], body => {
      body.append(this.el('<div class="sub">Gates open as you level up. Once you have visited a place, Navy\'s balloon can take you there for free!</div>'));
      for (const [k, R] of Object.entries(REGIONS)) {
        const open = k === 'farm' || S.unlocked[k], seen = S.visited[k];
        body.append(this.row(`<div class="emo">$${R.icon || '📍'}</div>`, R.name, open ? (seen ? 'Visited ✔' + (R.seed ? ' · rare seeds: ' + CROPS[R.seed].name : '') : 'Open! Go explore.') : R.quest ? '🔒 Finish ' + QUESTS[R.quest].title : `🔒 Level ${R.lvl}`,
          [this.btn('🎈 Travel', () => G.travel(k), 'green', !(open && seen) || G.region === k)], { cls: open ? '' : 'locked' }));
      }
    });
  }

  // ---------- quest journal ----------
  journal() {
    const G = this.G, S = G.S, Q = G.quests;
    this.ui.open('📜 Quest Journal', ['Active', 'Done'], (body, tab0) => {
      const tab = tab0 === 1 ? 2 : 0;
      if (tab === 0) {
        const ids = Object.keys(Q.active).sort((a, b) => (QUESTS[b].main ? 1 : 0) - (QUESTS[a].main ? 1 : 0));
        if (!ids.length) body.append(this.el('<div class="empty-msg">No quests right now. Talk to villagers with a <b>!</b> over their head.</div>'));
        for (const id of ids) {
          const QQ = QUESTS[id], st = Q.active[id];
          const card = this.el(`<div class="qcard ${QQ.main ? 'main' : ''} ${S.quests.tracked === id ? 'tracked' : ''}"><div class="qt">${QQ.main ? '★ ' : ''}${esc(QQ.title)} <span>${NPCS[QQ.giver]?.name || ''}</span></div><div class="qd">${hl(QQ.desc)}</div>${QQ.goals.map((g, i) => `<div class="qg ${st.p[i] >= g.n ? 'done' : ''}"><b>${st.p[i] >= g.n ? '✔' : '◇'}</b> ${esc(g.label)} <span>${Math.min(st.p[i], g.n)}/${g.n}</span><i style="width:${Math.min(100, st.p[i] / g.n * 100)}%"></i></div>`).join('')}<div class="qr">Reward: ${this.rewardText(QQ.reward)}</div></div>`);
          card.append(this.btn(S.quests.tracked === id ? '📌 Tracking' : 'Track', () => { S.quests.tracked = id; G.ui.lastTrack = ''; }, 'small', S.quests.tracked === id));
          body.append(card);
        }
      }
      if (tab === 1) {
        Q.dailyRequests();
        body.append(this.el('<div class="sub">Today\'s requests from the village board. Deliver them at the Request Board in Beanbury.</div>'));
        for (const r of S.reqs) body.append(this.row(`<div class="emo">${ITEMS[r.item].icon}</div>`, `${NPCS[r.npc].name} wants ${r.n} ${ITEMS[r.item].name}`, r.done ? 'Done ✔' : `Reward: ${this.price(r.coins)} + ${r.xp} XP · you have ${G.count(r.item)}`, []));
      }
      if (tab === 2) {
        const done = Object.keys(S.quests.done);
        body.append(this.el(`<div class="sub">${done.length} quests completed · ${S.stats.harvested} crops harvested · ${fmt(S.stats.earned)} coins earned · ${S.stats.rare} rare crops found</div>`));
        for (const id of done) body.append(this.el(`<div class="qcard done"><div class="qt">✔ ${esc(QUESTS[id].title)}</div></div>`));
      }
    });
  }
  rewardText(R = {}) {
    const p = [];
    if (R.coins) p.push(this.price(R.coins)); if (R.xp) p.push(R.xp + ' XP');
    if (R.items) p.push(this.list(R.items)); if (R.acc) p.push(ACCESSORIES[R.acc[0]][R.acc[1]].name); if (R.variety) p.push(VARIETIES[R.variety].name + ' variety'); if (R.slots) p.push('+' + R.slots + ' backpack slots');
    return p.join(' · ') || '—';
  }
  board() {
    const G = this.G, S = G.S;
    G.quests.dailyRequests();
    this.ui.open('📋 Request Board', [], body => {
      body.append(this.el('<div class="sub">New requests every morning. Villagers pay well!</div>'));
      for (const r of S.reqs) {
        const can = G.count(r.item) >= r.n && !r.done;
        body.append(this.row(`<div class="emo">${ITEMS[r.item].icon}</div>`, `<b>${NPCS[r.npc].name}</b>: "Could you bring me ${r.n} ${ITEMS[r.item].name}?"`, r.done ? '✔ Delivered. Thank you!' : `Reward ${this.price(r.coins)} + ${r.xp} XP · you have ${G.count(r.item)}/${r.n}`,
          [this.btn(r.done ? 'Done' : 'Deliver', () => { G.take(r.item, r.n); r.done = true; G.addCoins(r.coins); G.addXP(r.xp); G.friend(r.npc, 4); G.sfx.quest(); G.ui.toast('📋 ' + NPCS[r.npc].name + ' says thanks!', 'good'); }, 'green', !can)], { cls: r.done ? 'locked' : '' }));
      }
    });
  }

  // ---------- build menu ----------
  build() {
    const G = this.G, S = G.S;
    this.ui.open('🔨 Build', ['Farm', 'Decorations', 'Pick up'], (body, tab) => {
      this.coinsLine(body);
      if (tab === 2) {
        body.append(this.el('<div class="sub">Pick up a building to get your coins back (you can build it again anywhere).</div>'));
        if (!G.builder.objs.length) body.append(this.el('<div class="empty-msg">You haven\'t built anything yet.</div>'));
        for (const o of G.builder.objs) { const B = BUILDS[o.b.type]; body.append(this.row(`<div class="emo">${B.icon}</div>`, B.name, `at ${Math.round(o.c.x)}, ${Math.round(o.c.z)}`, [B.item ? this.btn('Pick up (back to backpack)', () => G.pickUpSprinkler(o)) : this.btn(`Pick up (+${this.price(B.cost)})`, () => { G.builder.remove(o); S.coins += B.cost; G.sfx.coin(2); })])); }
        return;
      }
      for (const [k, B] of Object.entries(BUILDS)) {
        if (!!B.deco !== (tab === 1) || B.item) continue;
        const lock = S.level < B.lvl;
        body.append(this.row(`<div class="emo">${B.icon}</div>`, `${B.name} <span class="cnt">${B.w}x${B.d}</span>`, lock ? `🔒 Level ${B.lvl}` : B.desc + (B.mats ? ' · needs ' + this.list(B.mats) : ''), [this.btn(`Build ${this.price(B.cost)}`, () => G.startBuild(k), 'gold', lock || S.coins < B.cost)], { cls: lock ? 'locked' : '' }));
      }
    });
  }

  // ---------- home ----------
  home() {
    const G = this.G, h = G.hours;
    this.ui.open('🏠 Your Farmhouse', [], body => {

      body.append(this.row('<div class="emo">👕</div>', 'Wardrobe', 'Change your bean variety and accessories.', [this.btn('Open', () => this.wardrobe())]));
      body.append(this.row('<div class="emo">💾</div>', 'Save', 'Your farm also saves by itself every 20 seconds.', [this.btn('Save now', () => { G.save(); G.ui.toast('💾 Saved!', 'good'); })]));
    });
  }
  wardrobe() {
    const G = this.G, S = G.S;
    G.cam.frame(G.player.pos.x, G.player.pos.z + 0.01, 9);
    this.ui.open('👕 Pick your color', [], (body, tab) => {
      const grid = this.el('<div class="cards"></div>');
      if (tab === 0) {
        for (const [k, V] of Object.entries(VARIETIES)) {
          const u = V.unlock, own = (u.lvl && S.level >= u.lvl) || S.owned.variety[k];
          const c = this.el(`<button class="card ${S.look.variety === k ? 'on' : ''} ${own ? '' : 'locked'}"><div class="swatch" style="background:${V.pattern === 'rainbow' ? 'linear-gradient(135deg,#ff5a8a,#ffd23a,#5ad1ff)' : V.c1}"></div><div class="cn">${V.name}</div><div class="cd">${own ? (V.effect || '') : u.lvl ? '🔒 Level ' + u.lvl : u.price ? '🔒 ' + u.price + ' 🪙' : '🔒 Quest reward'}</div></button>`);
          if (V.rare) c.classList.add('rare');
          c.addEventListener('click', () => { if (!own) { G.sfx.error(); return; } S.look.variety = k; G.refreshLook(); G.player.bean.play('celebrate'); G.sfx.buy(); this.ui.refresh(); });
          grid.append(c);
        }
      } else {
        const slot = ACC_SLOTS[tab - 1];
        for (const [k, A] of Object.entries(ACCESSORIES[slot])) {
          const own = S.owned[slot][k];
          const c = this.el(`<button class="card ${S.look[slot] === k ? 'on' : ''} ${own ? '' : 'locked'}"><div class="cn">${A.name}</div><div class="cd">${own ? '' : A.price ? '🔒 Bean Style · ' + A.price + ' 🪙' : '🔒 ' + (A.quest ? QUESTS[A.quest].title : '')}</div></button>`);
          c.addEventListener('click', () => { if (!own) { G.sfx.error(); return; } this.equip(slot, k); this.ui.refresh(); });
          grid.append(c);
        }
      }
      body.append(grid);
    }, { cls: 'side-panel', onClose: () => { G.cam.unframe(); G.refreshLook(); } });
  }
  rename() {
    const G = this.G, S = G.S;
    this.ui.open('🪧 Farm Sign', [], body => {
      const inp = this.el(`<input class="inp" maxlength="18" value="${esc(S.farmName)}">`);
      body.append(this.el('<div class="sub">Give your farm a name!</div>'), inp, this.btn('Paint the sign', () => { const n = inp.value.trim().slice(0, 18) || 'Bean Farm'; S.farmName = n; G.world.rename(n); G.ui.toast('🪧 Welcome to *' + n + '*!', 'good'); G.ui.close(); }, 'green'));
      setTimeout(() => inp.focus(), 50);
    });
  }
  mail() {
    const G = this.G, S = G.S;
    this.ui.open('✉️ Mailbox', [], body => {
      if (!S.mail.length) { body.append(this.el('<div class="empty-msg">No mail. Check back tomorrow!</div>')); return; }
      for (const m of [...S.mail].reverse()) {
        const card = this.el(`<div class="letter ${m.read ? 'read' : ''}"><div class="lf">From: <b>${esc(m.from)}</b></div><div class="lt">${esc(m.title)}</div><div class="lx">${hl(m.text)}</div>${m.gift ? `<div class="lg">🎁 ${this.list(m.gift)}</div>` : ''}</div>`);
        if (m.gift) card.append(this.btn('Take gift', () => { for (const [k, n] of Object.entries(m.gift)) G.give(k, n); m.gift = null; m.read = true; G.sfx.mail(); }, 'green'));
        else if (!m.read) m.read = true;
        body.append(card);
      }
    });
  }
  compost(id) {
    const G = this.G, S = G.S; S.compost = S.compost || {}; const c = S.compost[id] = S.compost[id] || { n: 0, t: 0, ready: 0 };
    this.ui.open('♻️ Compost Bin', [], body => {
      body.append(this.el(`<div class="sub">Put in 3 crops and get 1 Fertilizer after 45 seconds. Inside: ${c.n} crop(s)${c.t > 0 ? ` · ready in ${Math.ceil(c.t)} s` : ''}.</div>`));
      if (c.ready) body.append(this.btn(`Collect ${c.ready} 🟤 Fertilizer`, () => { G.give('fertilizer', c.ready); c.ready = 0; G.sfx.pop(); }, 'green big'));
      const crops = Object.keys(S.inv).filter(k => ITEMS[k]?.cat === 'crop').sort((a, b) => ITEMS[a].sell - ITEMS[b].sell);
      if (!crops.length) body.append(this.el('<div class="empty-msg">No crops in your backpack to compost.</div>'));
      for (const k of crops.slice(0, 8)) body.append(this.row(`<div class="emo">${ITEMS[k].icon}</div>`, ITEMS[k].name + ` <span class="cnt">×${S.inv[k]}</span>`, '', [this.btn('Add 1', () => { G.take(k, 1); c.n++; if (c.n >= 3 && c.t <= 0) c.t = 45; G.sfx.plant(); }), this.btn('Add 3', () => { const n = Math.min(3, S.inv[k]); G.take(k, n); c.n += n; if (c.n >= 3 && c.t <= 0) c.t = 45; G.sfx.plant(); })]));
    });
  }

  // ---------- map ----------
  map() {
    const G = this.G, S = G.S;
    this.ui.open('🗺️ Map of Beanland', [], body => {
      const cv = document.createElement('canvas'); cv.width = 640; cv.height = 500; cv.className = 'map'; body.append(cv);
      const g = cv.getContext('2d'), X = x => (x + 42) / 152 * 640, Z = z => (z + 82) / 118 * 500;
      g.fillStyle = '#3f7f4a'; g.fillRect(0, 0, 640, 500);
      const col = { farm: '#8fd46a', city: '#e6dcc6', mine: '#b9ad98' };
      for (const c of CORRIDORS) { g.fillStyle = '#e0bb80'; g.fillRect(X(c.x0), Z(c.z0), X(c.x1) - X(c.x0), Z(c.z1) - Z(c.z0)); }
      for (const [k, A] of Object.entries(AREAS)) {
        g.fillStyle = col[k] || '#8fd46a'; g.beginPath(); g.roundRect(X(A.x0), Z(A.z0), X(A.x1) - X(A.x0), Z(A.z1) - Z(A.z0), 14); g.fill();
        g.strokeStyle = '#1b2233'; g.lineWidth = 4; g.stroke();
        g.fillStyle = '#1b2233'; g.font = '22px "Lilita One", Arial Black, sans-serif'; g.textAlign = 'center';
        g.fillText((REGIONS[k].icon || '') + ' ' + REGIONS[k].name, X((A.x0 + A.x1) / 2), Z((A.z0 + A.z1) / 2) + 8);
      }
      const p = G.player.pos; g.fillStyle = '#ff4d6d'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(X(p.x), Z(p.z), 9, 0, 7); g.fill(); g.stroke();
      body.append(this.el('<div class="sub">The red dot is you. Bean City is east of your farm (past BUY and SELL), the mine is north.</div>'));
    });
  }

  // ---------- pause / settings ----------
  pause(tab = 0) {
    const G = this.G, S = G.S, st = S.settings;
    this.ui.open('⚙️ Menu', ['🎨 Graphics', '⚙️ Settings', '🎮 Controls', '🏡 Farm', '<span class="red-tab">💥 Explode Farm</span>'], (body, tab) => {
      if (tab === 4) {
        const n = Object.values(S.plots).filter(p => p.c).length;
        body.append(this.el(`<div class="boom-box"><div class="boom-ic emo">🧨</div><div class="boom-t">EXPLODE FARM</div><div class="sub big">Your bean puts <b>dynamite</b> in the field, runs away and pushes the plunger. <b>KA-BOOM!</b><br>All your crops (${n}) fly back into your backpack: ripe ones as crops, the rest as seeds.</div></div>`));
        body.append(this.btn('💥 EXPLODE FARM', () => { this.ui.close(); setTimeout(() => G.explodeFarm(), 200); }, 'red big boom-btn'));
        return;
      }
      if (tab === 0) return this.graphics(body);
      if (tab === 1) {
        body.append(this.row('<div class="emo">🎓</div>', 'Replay Tutorial', 'Learn the basics again, step by step, with Old Pinto.', [this.btn('▶ Replay Tutorial', () => { this.ui.close(); G.tutorial.start(); }, 'green big tut-replay')]));
        body.append(this.el('<h3 class="sec">🔊 Sound</h3>'));
        for (const [k, l] of [['master', 'Master volume'], ['music', 'Music'], ['sfx', 'Sound effects']]) {
          const r = this.el(`<label class="slider"><span>${l}</span><input type="range" min="0" max="1" step="0.05" value="${st[k]}"></label>`);
          r.querySelector('input').addEventListener('input', e => { st[k] = +e.target.value; setVolumes({ [k]: st[k] }); });
          r.querySelector('input').addEventListener('change', () => G.save());
          body.append(r);
        }
        body.append(this.el('<h3 class="sec">🧑‍🌾 Playing</h3>'));
        const sm = this.el(`<div class="opts"><span>Smart tools <i>(E picks the right tool for you)</i></span></div>`);
        sm.append(this.btn(st.smart ? 'ON' : 'OFF', () => { st.smart = !st.smart; G.save(); }, st.smart ? 'green' : ''));
        body.append(sm);
      }
      if (tab === 2) {
        const touch = G.input.touch;
        body.append(this.el(`<div class="keys">
          ${touch ? '<div><b>On a touch screen:</b> tap anywhere to walk, tap the field to plant, tap sparkling crops to harvest, tap beans to talk. You can also use the joystick. Tap a seed at the bottom to pick it.</div>' : ''}
          <div><b>Click</b> anywhere to walk there · click the <b>field</b> to plant · click <b>sparkling crops</b> to harvest</div>
          <div>Hold the mouse and drag over the field to plant a whole row!</div>
          <div><b>Click</b> beans to talk, click the <b>BUY</b> and <b>SELL</b> stands to shop</div>
          <div><kbd>W A S D</kbd> walk · <kbd>Shift</kbd> run · <kbd>Space</kbd> jump · <kbd>E</kbd> use what's in front of you</div>
          <div><kbd>1</kbd>–<kbd>9</kbd> pick a seed · <kbd>Q</kbd> next seed</div>
          <div><kbd>Tab</kbd> backpack · <kbd>J</kbd> quests · <kbd>B</kbd> build · <kbd>T</kbd> emotes</div>
          <div><kbd>Z</kbd> wave · <kbd>X</kbd> dance · <kbd>C</kbd> laugh · <kbd>R</kbd> rotate building</div>
          <div>Mouse wheel zoom · right-drag to turn the camera a little · <kbd>Esc</kbd> menu</div></div>`));
        body.append(this.btn('🎓 Replay Tutorial', () => { this.ui.close(); G.tutorial.start(); }, 'green'));
      }
      if (tab === 3) {
        body.append(this.row('<div class="emo">💾</div>', 'Save', 'Saves automatically every 20 s and when you sleep.', [this.btn('Save now', () => { G.save(); G.ui.toast('💾 Saved!', 'good'); }, 'green')]));
        body.append(this.row('<div class="emo">🏠</div>', 'B10GAMES', 'Back to all the games.', [this.btn('Exit', () => { G.save(); location.href = '/'; })]));
        body.append(this.row('<div class="emo">🧨</div>', 'Start over', 'Delete this farm and start a new one. Can\'t be undone!', [this.btn('Reset farm', () => { if (confirm('Really delete your farm and start over?')) { G.resetting = true; wipe(); location.reload(); } }, 'red')]));
      }
    }, { tab });
  }
  // the three graphics modes as big friendly cards
  graphics(body) {
    const G = this.G, S = G.S, cur = S.settings.quality;
    const art = q => {
      const grass = { high: 9, low: 5, ultra: 2 }[q], sh = q === 'high' ? '<ellipse cx="44" cy="62" rx="22" ry="5" fill="#1b2233" opacity=".28"/><ellipse cx="44" cy="62" rx="14" ry="3" fill="#1b2233" opacity=".25"/>' : q === 'low' ? '<ellipse cx="44" cy="62" rx="18" ry="4" fill="#1b2233" opacity=".3"/>' : '';
      let g = ''; for (let i = 0; i < grass; i++) { const x = 8 + i * (104 / grass); g += `<path d="M${x} 66 l2 -7 l2 7" fill="#4fae3a" stroke="#1b2233" stroke-width="1.2"/>`; }
      const sp = q === 'high' ? '<path d="M92 14 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2z" fill="#fff07a"/><path d="M20 22 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5z" fill="#fff07a"/>' : q === 'low' ? '<path d="M92 14 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2z" fill="#fff07a"/>' : '';
      const far = q === 'high' ? '<circle cx="100" cy="40" r="7" fill="#5cb84a" stroke="#1b2233" stroke-width="1.5"/><circle cx="112" cy="44" r="5" fill="#5cb84a" stroke="#1b2233" stroke-width="1.5"/>' : q === 'low' ? '<circle cx="100" cy="42" r="6" fill="#5cb84a" stroke="#1b2233" stroke-width="1.5"/>' : '';
      return `<svg viewBox="0 0 120 72"><rect x="0" y="0" width="120" height="72" rx="10" fill="#bfe6ff"/><rect x="0" y="56" width="120" height="16" fill="#8fd46a"/>${far}${sh}<rect x="41" y="34" width="6" height="26" fill="#8a5a34" stroke="#1b2233" stroke-width="1.5"/><circle cx="44" cy="28" r="14" fill="#5cb84a" stroke="#1b2233" stroke-width="2"/><ellipse cx="70" cy="52" rx="7" ry="9" fill="#e0b083" stroke="#1b2233" stroke-width="2"/><circle cx="68" cy="50" r="1.6" fill="#1b2233"/><circle cx="73" cy="50" r="1.6" fill="#1b2233"/>${g}${sp}</svg>`;
    };
    const MODES = [
      { q: 'high', icon: '🌟', name: 'NORMAL', who: 'Best looks · for computers and new devices', looks: 100, speed: 45, pts: ['Soft, detailed shadows', 'All the sparkles and effects', 'Lots of grass and flowers', 'See far across the land'] },
      { q: 'low', icon: '⚡', name: 'FAST', who: 'A little simpler · smoother FPS', looks: 72, speed: 72, pts: ['Simpler shadows', 'Fewer effects', 'Less grass, same plants', 'A bit shorter view'] },
      { q: 'ultra', icon: '🚀', name: 'ULTRA FAST', who: 'For older iPads, tablets and phones', looks: 45, speed: 100, pts: ['No heavy shadows', 'Only the important effects', 'Light grass, lighter models', 'Short view, max FPS'] }
    ];
    body.append(this.el('<div class="sub">Pick how the game should look. It changes <b>right away</b> and is <b>remembered</b> next time. Everything in the game works in every mode!</div>'));
    const wrap = this.el('<div class="gfx-cards"></div>');
    for (const m of MODES) {
      const c = this.el(`<button class="gfx-card ${cur === m.q ? 'on' : ''}"><div class="gfx-art">${art(m.q)}</div><div class="gfx-name"><span class="emo">${m.icon}</span> ${m.name}</div><div class="gfx-who">${m.who}</div>
        <div class="gfx-meter"><span>Looks</span><b><i style="width:${m.looks}%"></i></b></div><div class="gfx-meter sp"><span>Speed</span><b><i style="width:${m.speed}%"></i></b></div>
        <ul>${m.pts.map(p => `<li>${p}</li>`).join('')}</ul><div class="gfx-sel">${cur === m.q ? '✔ Selected' : 'Choose'}</div></button>`);
      c.addEventListener('click', () => { if (S.settings.quality !== m.q) { G.sfx.click(); G.setQuality(m.q); } });
      wrap.append(c);
    }
    body.append(wrap);
    const live = this.el(`<div class="gfx-live"><span class="dot"></span> Running at <b class="fps">${Math.round(G.comic.fps || window.__fps || 60)}</b> FPS right now${S.settings.qualityManual ? '' : ' · picked automatically for this device'}</div>`);
    body.append(live);
    const iv = setInterval(() => { if (!live.isConnected) return clearInterval(iv); live.querySelector('.fps').textContent = Math.round(G.comic.fps || window.__fps || 60); }, 700);
    const fm = this.el(`<div class="opts"><span>Show FPS on screen <i>(see how smooth it runs)</i></span></div>`);
    fm.append(this.btn(S.settings.showFps ? 'ON' : 'OFF', () => { S.settings.showFps = !S.settings.showFps; G.save(); }, S.settings.showFps ? 'green' : ''));
    body.append(fm);
    body.append(this.el(`<div class="sub">Every mode sharpens or softens the picture a little by itself to keep the game smooth${G.input.touch ? ' (on this touch screen Normal uses a few iPad tricks too)' : ''}.</div>`));
  }
  welcomeBack(o) {
    this.ui.open('🌅 Welcome back!', [], body => {
      body.append(this.el(`<div class="sub big">You were away for <b>${o.time}</b>. While you were gone:</div>`));
      const l = [];
      if (o.grown) l.push(`🌱 <b>${o.grown}</b> crop(s) finished growing`);
      if (o.drops) l.push(`🥚 Your creatures made <b>${o.drops}</b> goodies`);
      if (!l.length) l.push('🌙 Your farm had a quiet rest. (Water your crops before you go, and they keep growing while you\'re away!)');
      body.append(this.el(`<div class="wb">${l.map(x => `<div>${x}</div>`).join('')}</div>`));
      body.append(this.btn('Let\'s farm!', () => this.ui.close(), 'green big'));
    });
  }
}
