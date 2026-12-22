// The Weapons page of the journal (T): on the left Sprig on a little practice lawn, showing what the picked weapon really
// does (its combo, its charged blow, its special move, and what level 3 makes of that), and what the keys 1, 2 and 3 hold;
// in the middle every weapon there is, the ones not found yet only as a dark shape and a riddle; on the right everything
// about the picked one: how strong it is, its tempers, how it grows. Weapons are made better by the smiths (Bramble in
// Mossbrook, Corra in Aerie, Rook in Lumen Row): talking to one of them opens this page as their workshop.
import * as W from '../game/arms.js';
import { ITEMS } from '../game/items.js';
import { ArmsStage } from './arms_stage.js';
import { armPic } from './photo.js';
import { QICON } from './qicons.js';
import { ICON } from './icons.js';

const { ARMS, ARM_IDS, ELEMENTS, FAMILIES, TEMPERS, RARITY_COLOR, SMITHS } = W;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ERA = { forest: 'Magic Forest', sky: 'Sky Isles', city: 'Neon City' };
const cap = s => s[0].toUpperCase() + s.slice(1);
const SHOW = [[null, 'Look'], ['combo', 'Combo'], ['heavy', 'Charged'], ['q1', 'Special'], ['q3', 'Special, level 3']];

export class ArmsPage {
  constructor(app, root, glyph) {
    this.app = app; this.root = root; this.glyph = glyph; this.stage = new ArmsStage(app); this.sel = null; this.smith = null; this.what = null; this.fresh = new Set();
    root.innerHTML = `
      <div class="wpSide">
        <div class="wpStage" id="wpStage"><canvas id="wpC"></canvas><div class="wpHid" id="wpHid"></div><div class="wpFlash" id="wpFlash"></div><small class="arDrag" id="wpDrag">Drag to turn</small></div>
        <div class="wpShow" id="wpShow">${SHOW.map(([k, n]) => `<button data-w="${k || ''}">${n}</button>`).join('')}</div>
        <h4>In reach</h4><div class="wpSlots" id="wpSlots"></div>
        <p class="arHint">Change weapon with <b>1</b>, <b>2</b>, <b>3</b> or the mouse wheel, even in the middle of a fight.</p>
        <div class="wpEl" id="wpEl"></div>
      </div>
      <div class="wpMain"><div class="wpBar" id="wpBar"></div><div class="wpGrid" id="wpGrid"></div></div>
      <div class="arInfo wpInfo" id="wpInfo"></div>`;
    $('wpShow').querySelectorAll('button').forEach(b => b.onclick = () => { app.bus.emit('uiClick'); this.play(b.dataset.w || null); });
    app.bus.on('armGet', ({ id }) => this.fresh.add(id));
  }
  get S() { return this.app.prog; }
  // ---------- opening ----------
  render() {
    const S = this.S; this.open = true; if (!this.sel || !ARMS[this.sel]) this.sel = S.weapon;
    this.stage.attach($('wpC')); this.stage.dress(S); this.what = null; this.renderAll(); this.toStage();
  }
  hide() { this.open = false; this.stage.rest(); }     // (who is improving weapons is forgotten when the journal closes)
  update(dt) {
    const I = this.app.input; for (let i = 0; i < W.SLOT_COUNT; i++) if (I.pressed('Digit' + (i + 1))) this.slot(i);
    if (W.owns(this.S, this.sel)) this.stage.draw(dt);
  }
  renderAll() { this.renderBar(); this.renderGrid(); this.renderSlots(); this.renderInfo(); this.renderShow(); }
  toStage() {
    const S = this.S, id = this.sel, own = W.owns(S, id), A = ARMS[id]; $('wpStage').dataset.era = A.era; $('wpHid').classList.toggle('on', !own); $('wpC').style.visibility = own ? '' : 'hidden'; this.drag();
    if (own) { this.stage.what = this.what; this.stage.show(id, W.levelOf(S, id), W.tempersOf(S, id)); } else $('wpHid').innerHTML = `<img src="${armPic(id)}" alt=""><b>?</b>`;
  }
  play(what) { if (!W.owns(this.S, this.sel)) return; this.what = what; if (what) this.stage.play(what); else this.stage.rest(); this.drag(); this.renderShow(); }
  drag() { $('wpDrag').style.display = W.owns(this.S, this.sel) && !this.what ? '' : 'none'; }
  renderShow() {
    const own = W.owns(this.S, this.sel), lv = W.levelOf(this.S, this.sel); $('wpShow').classList.toggle('off', !own);
    $('wpShow').querySelectorAll('button').forEach(b => { const k = b.dataset.w || null; b.classList.toggle('on', own && k === this.what); b.classList.toggle('evo', k === 'q3'); if (k === 'q3') b.textContent = lv >= 3 ? 'Special now' : 'Special at level 3'; if (k === 'q1') b.textContent = lv >= 3 ? 'Special before' : 'Special'; });
  }
  // ---------- the slots ----------
  renderSlots() {
    const S = this.S; $('wpSlots').innerHTML = S.slots.map((id, i) => id ? `<button class="wpSlot ${id === S.weapon ? 'hand' : ''} ${id === this.sel ? 'sel' : ''}" data-id="${id}" style="--c:${ELEMENTS[ARMS[id].element].color}"><kbd>${i + 1}</kbd><img src="${armPic(id)}" alt=""><span>${esc(ARMS[id].name)}</span></button>` : `<div class="wpSlot none"><kbd>${i + 1}</kbd><span>Empty</span></div>`).join('');
    $('wpSlots').querySelectorAll('[data-id]').forEach(b => b.onclick = () => this.pick(b.dataset.id));
  }
  // the picked weapon goes into slot i
  slot(i) {
    const S = this.S, id = this.sel; if (!W.owns(S, id) || S.slots[i] === id) return; const hand = S.weapon, was = S.slots[i]; if (!W.putInSlot(S, id, i)) return;
    if (was === hand && !S.slots.includes(hand)) S.weapon = id;
    if (S.weapon !== hand) this.app.combat.equip(S.weapon);
    this.app.bus.emit('armSlot', { id, i }); this.renderSlots(); this.renderGrid(); this.renderInfo();
  }
  take() {
    const S = this.S, id = this.sel; if (!W.owns(S, id)) return; if (!S.slots.includes(id)) W.putInSlot(S, id, Math.max(0, S.slots.indexOf(S.weapon)));
    S.weapon = id; this.app.combat.equip(id); this.app.bus.emit('armSlot', { id }); this.stage.A.player.wield.flourish(0.5); this.renderAll();
  }
  // ---------- every weapon there is ----------
  renderBar() {
    const S = this.S, n = S.weapons.length, sm = this.smith && SMITHS[this.smith];
    $('wpBar').innerHTML = sm ? `<div class="wpSmith"><b>${esc(sm.name)}'s workshop</b><span>${esc(sm.say)}</span></div><div class="money mini">${ICON.amber}<b>${S.amber}</b></div>`
      : `<div class="wpCount"><b>${n}</b> of ${ARM_IDS.length} weapons found</div><span class="wpTip">Smiths make them better: Bramble in Mossbrook, Corra in Aerie, Rook in Lumen Row.</span>`;
  }
  renderGrid() {
    const S = this.S, L = ARM_IDS.slice().sort((a, b) => W.owns(S, b) - W.owns(S, a));
    $('wpGrid').innerHTML = L.map(id => {
      const A = ARMS[id], own = W.owns(S, id), lv = W.levelOf(S, id), slot = S.slots.indexOf(id), up = own && W.canUpgrade(S, id), t = own && [0, 1].some(i => W.temperOpen(S, id, i) && !W.tempersOf(S, id)[i]);
      return `<button class="wpItem ${own ? '' : 'hid'} ${id === this.sel ? 'sel' : ''}" data-id="${id}" style="--c:${RARITY_COLOR[A.rarity]};--e:${ELEMENTS[A.element].color}">
        <span class="wpPic"><img src="${armPic(id)}" alt=""></span>${own ? '' : '<i class="wpQ">?</i>'}
        ${S.weapon === id ? '<em class="tagW">In hand</em>' : slot >= 0 ? `<em class="tagK">${slot + 1}</em>` : this.fresh.has(id) ? '<em class="tagN">New</em>' : ''}${t ? '<em class="tagU" title="A temper can be picked">✦</em>' : up ? '<em class="tagU" title="Can be made better">▲</em>' : ''}
        <b>${own ? esc(A.name) : 'Not found yet'}</b>${own ? `<small class="pips">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</small>` : `<small>${ERA[A.era]}</small>`}</button>`;
    }).join('');
    $('wpGrid').querySelectorAll('.wpItem').forEach(b => b.onclick = () => this.pick(b.dataset.id));
  }
  pick(id) { this.fresh.delete(id); const same = id === this.sel; this.sel = id; this.app.bus.emit('uiClick'); if (!same) this.what = null; this.renderAll(); if (!same) this.toStage(); }
  // ---------- one weapon ----------
  renderInfo() {
    const S = this.S, id = this.sel, A = ARMS[id], own = W.owns(S, id), E = ELEMENTS[A.element], F = FAMILIES[A.family], I = $('wpInfo'), rc = RARITY_COLOR[A.rarity];
    $('wpEl').innerHTML = own ? `<p style="--e:${E.color}"><b>${E.name}</b>${esc(E.text)}</p><p style="--e:#c9d6e6"><b>${F.name}</b>${esc(F.text)}</p>` : '';
    if (!own) {
      I.innerHTML = `<small class="arRar" style="color:${rc}">${cap(A.rarity)} · ${ERA[A.era]}</small><h3>Not found yet</h3><div class="wpRiddle"><i>?</i><p>${esc(riddle(id))}</p></div>
        <p class="arHint">${A.rest && (A.rest.era || A.rest.pools) ? 'It will not come along with just anybody. Something still watches over it.' : 'Keep your eyes open, and talk to people.'}</p>`;
      return;
    }
    const lv = W.levelOf(S, id), T = W.tempersOf(S, id), st = W.armStats(S, id), B = W.armBars(S, id), cost = W.upgradeCost(S, id), sm = this.smith && SMITHS[this.smith];
    // (how the bars will look one level up)
    const next = cost ? W.armBars({ ...S, arms: { ...S.arms, [id]: { lv: lv + 1, t: T } } }, id) : B;
    const bar = (n, k) => `<div class="wpB"><span>${n}</span><i><u style="width:${(next[k] * 100).toFixed(1)}%"></u><s style="width:${(B[k] * 100).toFixed(1)}%"></s></i></div>`;
    const temper = (i) => { const open = W.temperOpen(S, id, i), has = T[i]; return `<div class="wpT ${open ? 'open' : ''} ${open && !has ? 'pick' : ''}"><small>${open ? has ? 'Temper' : 'Pick a temper' : `Temper · level ${i ? 4 : 2}`}</small>${A.tempers[i].map(t => `<button data-t="${t}" data-i="${i}" class="${has === t ? 'on' : ''}" ${open && has !== t ? '' : 'disabled'}><b>${TEMPERS[t].name}</b><span>${TEMPERS[t].text}</span></button>`).join('')}${open && has ? `<em>Changing it costs ${W.RETEMPER} Amber</em>` : ''}</div>`; };
    const step = (n, t) => `<li class="${lv >= n ? 'on' : ''} ${lv + 1 === n ? 'next' : ''}"><i>${n}</i><span>${t}</span></li>`;
    const need = (k, n) => { const h = k === 'amber' ? S.amber : S.items[k] || 0, It = ITEMS[k] || {}; return `<li class="${h >= n ? 'ok' : ''}" title="${esc(k === 'amber' ? 'Amber' : It.desc || '')}">${k === 'amber' ? ICON.amber : this.glyph[It.icon] || ''}<span>${k === 'amber' ? 'Amber' : esc(It.name || k)}</span><b>${h}<small>/${n}</small></b></li>`; };
    const can = W.canUpgrade(S, id), gain = cost && (cost.lv === 3 ? `<b>${esc(A.q.name)}</b> grows: ${esc(A.q.more)}` : cost.lv === 5 ? '<b>Awakens.</b> It glows, and the last blow of its combo lets its element burst out.' : 'Hits harder, and you may pick a temper for it.');
    // (at the smith's what it costs comes first, and so does a temper that waits to be picked)
    const upBox = cost ? `<div class="wpUp ${sm ? 'at' : ''}"><small>To level ${cost.lv}</small><p>${gain}</p><ul>${need('amber', cost.amber)}${Object.keys(cost.items).map(k => need(k, cost.items[k])).join('')}</ul>${sm ? `<button class="jBtn gold" data-a="up" ${can ? '' : 'disabled'}>${can ? 'Make it better' : 'Something is still missing'}</button>` : `<p class="arHint">${can ? 'You have all it takes. Bring it to a smith.' : 'A smith can do it: Bramble, Corra or Rook.'}</p>`}</div>` : '<div class="wpUp done"><p>✦ Awakened. No smith in any age could make it better.</p></div>';
    const wait = [0, 1].filter(i => W.temperOpen(S, id, i) && !T[i]), rest = [0, 1].filter(i => !wait.includes(i));
    I.innerHTML = `<small class="arRar" style="color:${rc}">${cap(A.rarity)} ${F.name.toLowerCase()} · <span style="color:${E.color}">${E.name}</span></small><h3>${esc(A.name)}</h3><p>${esc(A.desc)}</p>
      <div class="arBtns wpBtns">${S.weapon === id ? '<button class="jBtn" disabled>In your hand</button>' : '<button class="jBtn gold" data-a="take">Take in hand</button>'}<span>Slot</span>${[0, 1, 2].map(i => `<button class="jBtn sl ${S.slots[i] === id ? 'on' : ''}" data-s="${i}">${i + 1}</button>`).join('')}</div>
      ${wait.map(temper).join('')}${sm ? upBox : ''}
      <div class="wpBars">${bar('Damage', 'damage')}${bar('Speed', 'speed')}${bar('Reach', 'reach')}${bar('Impact', 'stagger')}${A.element === 'none' ? '' : bar(E.name, 'element')}</div>
      <div class="wpSp" style="--e:${E.color}"><div class="qi">${QICON[id] || ''}</div><div><b>${esc(A.q.name)}</b><small>Q · every ${st.cd.toFixed(0)} seconds</small></div><p>${esc(A.q.text)}</p><p class="more ${lv >= 3 ? 'on' : ''}"><i>${lv >= 3 ? 'Now' : 'Level 3'}</i>${esc(A.q.more)}</p></div>
      <ul class="wpSteps">${step(1, 'Found')}${step(2, 'Temper')}${step(3, 'Special grows')}${step(4, 'Temper')}${step(5, 'Awakens')}</ul>
      ${rest.map(temper).join('')}
      ${sm ? '' : upBox}`;
    I.querySelectorAll('[data-s]').forEach(b => b.onclick = () => this.slot(+b.dataset.s));
    I.querySelectorAll('[data-t]').forEach(b => b.onclick = () => this.temper(+b.dataset.i, b.dataset.t));
    const a = I.querySelector('[data-a=take]'), u = I.querySelector('[data-a=up]'); if (a) a.onclick = () => this.take(); if (u) u.onclick = () => this.upgrade();
  }
  temper(i, t) {
    const S = this.S, id = this.sel; if (!W.setTemper(S, id, i, t)) { this.app.bus.emit('notReady', { kind: 'amber' }); return; }
    this.app.combat.refresh(); this.app.bus.emit('temperSet', { id, t }); this.app.save(); this.stage.show(id, W.levelOf(S, id), W.tempersOf(S, id)); this.renderAll();
  }
  upgrade() {
    const S = this.S, id = this.sel, lv = W.upgradeArm(S, id); if (!lv) return; const app = this.app;
    app.combat.refresh(); app.bus.emit(lv === W.MAX_LEVEL ? 'armWake' : 'armUp', { id, lv }); app.save();
    // the forge flashes, and Sprig tries out what is new
    const f = $('wpFlash'); f.style.setProperty('--e', ELEMENTS[ARMS[id].element].color); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
    this.what = lv === 3 ? 'q3' : lv === 5 ? 'combo' : null; this.renderAll(); this.drag(); this.stage.what = this.what; this.stage.show(id, lv, W.tempersOf(S, id)); if (!this.what) this.stage.A.player.wield.flourish(0.6);
    $('wpInfo').querySelectorAll('.wpSteps li')[lv - 1].classList.add('born'); $('wpInfo').scrollTop = 0;
  }
}
// where it may be: said like a riddle (the hints in arms.js start small, for the middle of a sentence)
export function riddle(id) { const h = W.armHint(id); return h ? cap(h) + '.' : 'Nobody knows where it is.'; }
