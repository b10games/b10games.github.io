// The Armor page of the journal (G): Sprig on a little stage in what it wears, the four slots, what the
// armour adds up to, and every piece carried. Pick a piece to see it, compare it with what is worn in its slot,
// wear it, take it off or lock it. Fusion turns spare pieces into a better one, exactly as the old smiths did it:
// 5 Common make 1 Uncommon, 4 Uncommon make 1 Rare, 3 Rare make 1 Epic, 2 Epic make 1 Legendary. The first piece
// picked is the base (the new piece keeps its set and slot); the panel shows the pieces going in, how many are
// needed, and the new piece exactly as it will come out. Worn pieces can only go in after a clear warning, and
// locked pieces never.
import * as A from '../game/armor.js';
import { CHESTS } from '../game/chests.js';
import { ArmorStudio } from './armor_studio.js';
import { slotGlyph } from '../game/gear.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ERA_NAMES = { forest: 'Magic Forest', sky: 'Sky Isles', city: 'Neon City' };
const FILTERS = [['all', 'All'], ['head', 'Head'], ['chest', 'Chest'], ['legs', 'Legs'], ['feet', 'Feet']];

export class Armory {
  constructor(app, root) {
    this.app = app; this.root = root; this.studio = new ArmorStudio();
    this.mode = 'browse'; this.filter = 'all'; this.sel = null; this.picks = []; this.seed = newSeed(); this.confirmWorn = false;
    root.innerHTML = `
      <div class="arSide">
        <div class="arStage"><canvas id="arC"></canvas><div class="arSetTag" id="arSetTag"></div><small class="arDrag">Drag to turn</small></div>
        <div class="arWorn" id="arWorn"></div>
        <div class="arStats" id="arStats"></div>
      </div>
      <div class="arMain">
        <div class="arBar"><div class="arFilt" id="arFilt"></div><button class="jBtn arFuseBtn" id="arFuseBtn"></button></div>
        <div class="arGrid" id="arGrid"></div>
        <div class="arChests" id="arChests"></div>
      </div>
      <div class="arInfo" id="arInfo"></div>`;
    $('arFuseBtn').onclick = () => { this.app.bus.emit('uiClick'); if (this.mode === 'fuse') this.endFuse(); else this.startFuse(this.sel); };
    app.bus.on('armorGet', () => { if (this.open) this.render(); });
  }
  get S() { return this.app.prog; }
  get gear() { return this.app.gear; }
  // ---------- opening and drawing ----------
  render() {
    this.open = true;
    this.studio.attach($('arC'));
    this.studio.dress(A.worn(this.S)); this.studio.arm(this.S.weapon);
    this.renderWorn(); this.renderStats(); this.renderGrid(); this.renderInfo(); this.renderChests();
    $('arFuseBtn').innerHTML = this.mode === 'fuse' ? 'Done fusing' : '<b>Fusion</b>';
    $('arFuseBtn').classList.toggle('on', this.mode === 'fuse');
  }
  hide() { this.open = false; this.confirmWorn = false; }
  update(dt) { this.studio.draw(dt); }
  pic(p) { try { return this.studio.thumb(p); } catch (e) { return null; } }
  picHtml(p, cls = '') {
    const u = this.pic(p), R = A.RARITY[p.rarity];
    return `<span class="arPic ${cls} r-${p.rarity}" style="--c:${R.color}">${u ? `<img src="${u}" alt="">` : slotGlyph(p.slot, R.color)}</span>`;
  }
  renderWorn() {
    const W = A.worn(this.S);
    $('arWorn').innerHTML = A.SLOTS.map(k => {
      const p = W[k];
      return p ? `<button class="arSlot on r-${p.rarity}" data-id="${p.id}" style="--c:${A.RARITY[p.rarity].color}">${this.picHtml(p)}<span>${esc(A.pieceName(p))}</span><small>${A.SLOT_NAMES[k]}</small></button>`
        : `<div class="arSlot empty"><span class="arPic none">${slotGlyph(k, 'rgba(255,255,255,.22)')}</span><span>${A.SLOT_NAMES[k]}</span><small>Empty</small></div>`;
    }).join('');
    $('arWorn').querySelectorAll('.arSlot[data-id]').forEach(b => b.onclick = () => this.pick(b.dataset.id));
    // the sets being worn
    const t = A.totals(this.S), tags = Object.keys(t.sets).sort((a, b) => t.sets[b] - t.sets[a]).map(id => {
      const n = t.sets[id], D = A.SETS[id];
      return `<span class="${n >= 2 ? 'on' : ''}">${esc(D.name)} <b>${n}/4</b></span>`;
    });
    $('arSetTag').innerHTML = tags.join('');
  }
  renderStats() {
    const t = A.totals(this.S), era = this.app.era ? this.app.era.id : 'forest', P = this.app.player;
    const took = Math.round((1 - A.damageK(t, era)) * 100), res = A.resOf(t, era);
    const row = (n, v, hi) => `<div class="${hi ? 'hi' : ''}"><span>${n}</span><b>${v}</b></div>`;
    const bon = [];
    for (const id in t.sets) { const n = t.sets[id], D = A.SETS[id]; if (n >= 2) bon.push(D.two.text); if (n >= 4) bon.push(D.four.text); }
    $('arStats').innerHTML = `<h4>What it adds up to</h4><div class="arNums">
      ${row('Armour', t.armor, t.armor > 0)}${row('Damage taken', took ? '−' + took + '%' : 'full', took > 0)}
      ${row('Health', P ? Math.round(P.maxHp) : 100, t.hp > 0)}${row('Stamina', 100 + t.st, t.st > 0)}
      ${row('Attack', '+' + t.atk + '%', t.atk > 0)}${row('Speed', '+' + t.spd + '%', t.spd > 0)}
      ${row(A.STATS[res].name, (t[res] || 0) + '%', t[res] > 0)}</div>${era === 'end' ? '<p class="arHint">All ages meet at the end of time: your best resistance is the one that counts here.</p>' : ''}
      ${bon.length ? `<div class="arBonus"><small>Set bonuses</small>${bon.map(b => `<p>✦ ${esc(b)}</p>`).join('')}</div>` : '<p class="arHint">Wear two pieces of one set to wake its bonus, four for its best.</p>'}`;
  }
  list() {
    const S = this.S, worn = new Set(Object.values(S.equip || {}).filter(Boolean));
    let L = (S.armor || []).slice();
    if (this.mode === 'fuse') { const base = this.picks[0] && A.find(S, this.picks[0]); if (base) L = L.filter(p => p.rarity === base.rarity); }
    else if (this.filter !== 'all') L = L.filter(p => p.slot === this.filter);
    return L.sort((a, b) => (worn.has(b.id) - worn.has(a.id)) || A.rarityIndex(b.rarity) - A.rarityIndex(a.rarity) || A.SLOTS.indexOf(a.slot) - A.SLOTS.indexOf(b.slot) || a.set.localeCompare(b.set));
  }
  renderGrid() {
    const S = this.S, L = this.list(), F = $('arFilt');
    if (this.mode === 'fuse') {
      const base = this.picks[0] && A.find(S, this.picks[0]);
      F.innerHTML = `<span class="arFuseTip">${base ? `Pick <b>${A.FUSE[base.rarity] || 0}</b> ${A.RARITY[base.rarity].name} pieces. The first one picked is the base.` : 'Pick the first piece: the new one will keep its set and slot.'}</span>`;
    } else {
      F.innerHTML = FILTERS.map(([k, n]) => `<button class="bCat ${k === this.filter ? 'on' : ''}" data-f="${k}">${n}</button>`).join('') + `<span class="arCount">${(S.armor || []).length} pieces</span>`;
      F.querySelectorAll('.bCat').forEach(b => b.onclick = () => { this.filter = b.dataset.f; this.app.bus.emit('uiClick'); this.renderGrid(); });
    }
    const cells = L.map(p => {
      const worn = A.isWorn(S, p), i = this.picks.indexOf(p.id), picked = i >= 0, R = A.RARITY[p.rarity];
      const dim = this.mode === 'fuse' && p.lock;
      return `<button class="arItem r-${p.rarity} ${p.id === this.sel && this.mode !== 'fuse' ? 'sel' : ''} ${picked ? 'picked' : ''} ${dim ? 'dim' : ''}" data-id="${p.id}" style="--c:${R.color}">
        ${this.picHtml(p)}${worn ? '<em class="tagW">Worn</em>' : ''}${p.lock ? '<em class="tagL" title="Locked">🔒</em>' : ''}${p.isNew ? '<em class="tagN">New</em>' : ''}${picked ? `<em class="tagP">${i === 0 ? 'Base' : i + 1}</em>` : ''}
        <b>${esc(A.pieceName(p))}</b><small>${R.name}</small></button>`;
    });
    if (!L.length) cells.push(`<div class="arEmpty">${this.mode === 'fuse' ? 'Nothing of this rarity to fuse.' : (S.armor || []).length ? 'Nothing for this slot yet.' : 'No armour yet. Creatures sometimes leave a piece behind; bosses, jobs and hidden chests always give one.'}</div>`);
    $('arGrid').innerHTML = cells.join('');
    $('arGrid').querySelectorAll('.arItem').forEach(b => b.onclick = () => this.mode === 'fuse' ? this.toggle(b.dataset.id) : this.pick(b.dataset.id));
  }
  pick(id) {
    const p = A.find(this.S, id); if (!p) return;
    this.sel = id; if (p.isNew) p.isNew = false;
    this.app.bus.emit('uiClick'); this.renderGrid(); this.renderInfo();
  }
  // ---------- one piece ----------
  renderInfo() {
    if (this.mode === 'fuse') return this.renderFuse();
    const S = this.S, p = this.sel && A.find(S, this.sel), I = $('arInfo');
    if (!p) {
      I.innerHTML = `<div class="arBig none">${slotGlyph('chest', 'rgba(255,255,255,.25)')}</div><h3>Armour</h3>
        <p>Armour takes the sting out of blows, and each set has its own gift. Rarer pieces are stronger and finer: <b class="rc">Common</b>, <b class="ru">Uncommon</b>, <b class="rr">Rare</b>, <b class="re">Epic</b> and <b class="rl">Legendary</b>.</p>
        <p>Spare pieces can be fused into a better one with <b>Fusion</b>.</p>`;
      return;
    }
    const R = A.RARITY[p.rarity], D = A.SETS[p.set], worn = A.isWorn(S, p), W = A.worn(S)[p.slot];
    const mine = A.pieceStats(p), other = W && W !== p ? A.pieceStats(W) : null;
    const delta = (k, v) => { if (!other) return ''; const d = v - (other[k] || 0); return d ? `<i class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${d}</i>` : '<i>=</i>'; };
    const lines = p.lines.map(([k, v]) => `<li>${esc(A.fmtStat(k, v))} ${delta(k, v)}</li>`).join('');
    // what it would lose against the worn one (lines the worn piece has and this one hasn't)
    const lost = other ? Object.keys(other).filter(k => k !== 'armor' && !(k in mine)).map(k => `<li class="lost">${esc(A.fmtStat(k, other[k]))} <i class="down">−${other[k]}</i></li>`).join('') : '';
    const n = A.totals(S).sets[p.set] || 0, will = worn ? n : n + (W && W.set === p.set ? 0 : 1);
    I.innerHTML = `${this.picHtml(p, 'arBig')}
      <small class="arRar" style="color:${R.color}">${R.name} · ${A.SLOT_NAMES[p.slot]}</small>
      <h3>${esc(A.pieceName(p))}</h3>
      <div class="arArm"><b>${A.armorOf(p)}</b> armour ${delta('armor', mine.armor)}</div>
      ${lines || lost ? `<ul class="arLines">${lines}${lost}</ul>` : '<p class="arHint">A Common piece has no extra gifts. Fuse five into an Uncommon one.</p>'}
      ${other ? `<p class="arCmp">Compared with your <b>${esc(A.pieceName(W))}</b> (${A.RARITY[W.rarity].name})</p>` : ''}
      <div class="arSetBox"><small>${esc(D.name)} set · ${ERA_NAMES[D.era]}</small><p>${esc(D.desc)}</p>
        <p class="${will >= 2 ? 'on' : ''}"><b>2</b> ${esc(D.two.text)}</p><p class="${will >= 4 ? 'on' : ''}"><b>4</b> ${esc(D.four.text)}</p>
        <span class="arSetN">${worn ? 'Wearing' : 'With this'} ${will} of 4</span></div>
      <div class="arBtns">
        ${worn ? '<button class="jBtn" data-a="off">Take off</button>' : '<button class="jBtn gold" data-a="on">Wear</button>'}
        <button class="jBtn" data-a="lock">${p.lock ? 'Unlock' : 'Lock'}</button>
        ${A.FUSE[p.rarity] ? '<button class="jBtn" data-a="fuse">Fuse…</button>' : ''}
      </div>
      ${p.lock ? '<p class="arHint">Locked: it can never be fused by mistake.</p>' : ''}`;
    I.querySelectorAll('button[data-a]').forEach(b => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'on') { this.gear.equip(p.id); this.studio.cheer(); }
      if (a === 'off') this.gear.unequip(p.slot);
      if (a === 'lock') this.gear.lock(p.id);
      if (a === 'fuse') { this.app.bus.emit('uiClick'); this.startFuse(p.id); return; }
      this.render();
    });
  }
  // ---------- fusion ----------
  startFuse(baseId) {
    this.mode = 'fuse'; this.picks = []; this.confirmWorn = false; this.seed = newSeed();
    const p = baseId && A.find(this.S, baseId);
    if (p && !p.lock && A.FUSE[p.rarity]) this.picks.push(p.id);
    this.render();
  }
  endFuse() { this.mode = 'browse'; this.picks = []; this.confirmWorn = false; this.render(); }
  toggle(id) {
    const S = this.S, p = A.find(S, id); if (!p) return;
    if (p.lock) { this.app.bus.emit('nope'); this.flash('Locked pieces cannot be fused. Unlock it first.'); return; }
    const i = this.picks.indexOf(id);
    if (i >= 0) { this.picks.splice(i, 1); this.app.bus.emit('fuseOut'); }
    else {
      const base = this.picks[0] && A.find(S, this.picks[0]);
      if (!A.FUSE[p.rarity]) { this.app.bus.emit('nope'); this.flash('Legendary pieces are as good as armour gets.'); return; }
      if (base && base.rarity !== p.rarity) { this.app.bus.emit('nope'); return; }
      if (base && this.picks.length >= A.FUSE[base.rarity]) { this.app.bus.emit('nope'); this.flash(`Only ${A.FUSE[base.rarity]} go in.`); return; }
      this.picks.push(id); this.app.bus.emit('fuseIn', { n: this.picks.length });
    }
    this.confirmWorn = false;
    this.renderGrid(); this.renderFuse();
  }
  // the spare pieces that fit best: not worn, not locked; the same set and slot as the base first
  fill() {
    const S = this.S, base = this.picks[0] && A.find(S, this.picks[0]); if (!base) return;
    const need = A.FUSE[base.rarity]; if (!need) return;
    const c = A.fuseCandidates(S, base.rarity).filter(p => !this.picks.includes(p.id) && !A.isWorn(S, p))
      .sort((a, b) => ((b.set === base.set) + (b.slot === base.slot)) - ((a.set === base.set) + (a.slot === base.slot)));
    let added = 0; for (const p of c) { if (this.picks.length >= need) break; this.picks.push(p.id); added++; }
    this.app.bus.emit(added ? 'fuseIn' : 'nope', { n: this.picks.length });
    if (!added) this.flash('No spare pieces of this rarity (worn and locked ones are left out).');
    this.renderGrid(); this.renderFuse();
  }
  renderFuse() {
    const S = this.S, I = $('arInfo'), plan = A.fusePlan(S, this.picks, this.seed), base = this.picks[0] && A.find(S, this.picks[0]);
    const need = base ? (A.FUSE[base.rarity] || 0) : 0, to = base ? A.nextRarity(base.rarity) : null;
    const slots = [];
    for (let i = 0; i < Math.max(need, 2); i++) {
      const p = this.picks[i] && A.find(S, this.picks[i]);
      slots.push(p ? `<button class="fzSlot full r-${p.rarity}" data-id="${p.id}" style="--c:${A.RARITY[p.rarity].color}" title="Take it out">${this.picHtml(p)}${i === 0 ? '<em>Base</em>' : ''}${A.isWorn(S, p) ? '<em class="w">Worn</em>' : ''}</button>` : `<div class="fzSlot"></div>`);
    }
    const ladder = Object.entries(A.FUSE).map(([r, n]) => `<span class="${base && base.rarity === r ? 'on' : ''}"><b style="color:${A.RARITY[r].color}">${n} ${A.RARITY[r].name}</b> → <b style="color:${A.RARITY[A.nextRarity(r)].color}">1 ${A.RARITY[A.nextRarity(r)].name}</b></span>`).join('');
    let res = '';
    if (base && to) {
      const out = plan.ok ? plan.result : { set: base.set, slot: base.slot, rarity: to, lines: [] }, R = A.RARITY[to];
      res = `<div class="fzArrow"><i></i><span>${this.picks.length} of ${need}</span></div>
        <div class="fzOut r-${to} ${plan.ok ? 'ready' : ''}" style="--c:${R.color}">${this.picHtml(out, 'fzPic')}
          <div><small style="color:${R.color}">${R.name} · ${A.SLOT_NAMES[out.slot]}</small><b>${esc(A.pieceName(out))}</b>
          <span class="fzArm">${A.armorOf(out)} armour</span>
          ${plan.ok ? `<ul>${out.lines.map(([k, v]) => `<li>${esc(A.fmtStat(k, v))}</li>`).join('')}</ul>` : `<p class="arHint">${esc(plan.why)}</p>`}</div></div>`;
    }
    const W = plan.worn && plan.worn.length ? plan.worn : [];
    I.innerHTML = `<h3 class="fzTitle">Fusion</h3><div class="fzLadder">${ladder}</div>
      <div class="fzSlots n${Math.max(need, 2)}">${slots.join('')}</div>${res}
      ${W.length ? `<div class="fzWarn"><b>Careful!</b> You are wearing ${W.length === 1 ? 'one of these' : W.length + ' of these'} (${W.map(p => esc(A.pieceName(p))).join(', ')}). ${W.length === 1 ? 'It' : 'They'} will be taken off and used up.${base && W.some(p => p.slot === base.slot) ? ' The new piece goes on in its place.' : ''}</div>` : ''}
      <div class="arBtns">
        ${base && plan.ok ? `<button class="jBtn gold fzGo ${this.confirmWorn ? 'warn' : ''}" id="fzGo">${W.length && !this.confirmWorn ? 'Fuse…' : W.length ? 'Yes, use my worn armour' : 'Fuse'}</button>` : ''}
        ${base && !plan.ok && this.picks.length < need ? '<button class="jBtn" id="fzFill">Fill with spare pieces</button>' : ''}
        ${this.picks.length ? '<button class="jBtn" id="fzClear">Clear</button>' : ''}
      </div>
      ${base ? '<p class="arHint">The new piece keeps the base\'s set and slot. Its gifts are rolled anew, and what you see is what you get.</p>' : '<p class="arHint">Pick a piece to start. Locked pieces never go in.</p>'}
      <p class="fzMsg" id="fzMsg"></p>`;
    I.querySelectorAll('.fzSlot.full').forEach(b => b.onclick = () => this.toggle(b.dataset.id));
    const go = $('fzGo'); if (go) go.onclick = () => {
      if (W.length && !this.confirmWorn) { this.confirmWorn = true; this.app.bus.emit('nope'); this.renderFuse(); return; }
      this.doFuse();
    };
    const fl = $('fzFill'); if (fl) fl.onclick = () => this.fill();
    const cl = $('fzClear'); if (cl) cl.onclick = () => { this.picks = []; this.confirmWorn = false; this.app.bus.emit('uiClick'); this.renderGrid(); this.renderFuse(); };
  }
  doFuse() {
    const S = this.S, I = $('arInfo');
    const plan = A.fusePlan(S, this.picks, this.seed); if (!plan.ok) return;
    this.app.bus.emit('fuseGo', { to: plan.to });
    // the pieces go in, a flash, and the new one comes out
    I.querySelectorAll('.fzSlot.full').forEach((el, i) => { el.style.animationDelay = (i * 0.06) + 's'; el.classList.add('melt'); });
    const out = I.querySelector('.fzOut'); if (out) out.classList.add('forging');
    this.busy = true;
    setTimeout(() => {
      const p = this.gear.fuse(this.picks, this.seed); this.busy = false;
      if (!p) return;
      this.mode = 'browse'; this.picks = []; this.confirmWorn = false; this.seed = newSeed(); this.sel = p.id; p.isNew = false;
      this.studio.cheer(); this.render();
      const big = $('arInfo').querySelector('.arBig'); if (big) big.classList.add('born');
    }, 900);
  }
  flash(t) { const m = $('fzMsg'); if (m) { m.textContent = t; m.classList.remove('on'); void m.offsetWidth; m.classList.add('on'); } }
  // ---------- the riddles of the hidden chests ----------
  renderChests() {
    const S = this.S, here = this.app.era ? this.app.era.id : 'forest';
    const eras = ['forest', 'sky', 'city'].filter(e => e === 'forest' || (e === 'sky' && S.flags.skyVisited) || (e === 'city' && S.flags.cityVisited) || e === here);
    $('arChests').innerHTML = `<h4>Hidden chests</h4>` + eras.map(e => {
      const L = CHESTS[e], got = L.filter(c => S.opened && S.opened['chest-' + c.id]).length;
      return `<details ${e === here ? 'open' : ''}><summary>${ERA_NAMES[e]} <b>${got} / ${L.length}</b></summary><ul>${L.map(c => {
        const f = S.opened && S.opened['chest-' + c.id];
        return `<li class="${f ? 'found' : ''}"><i style="--c:${A.RARITY[c.rarity].color}"></i>${f ? 'Found: ' : 'Somewhere '}${esc(c.hint)}</li>`;
      }).join('')}</ul></details>`;
    }).join('');
  }
}
function newSeed() { return (Math.random() * 4294967295) >>> 0; }
