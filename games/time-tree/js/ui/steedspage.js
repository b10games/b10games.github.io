// The Steeds page of the journal (Y): on the left everybody Sprig can ride (the ones not found yet are only a dark shape
// and a riddle), in the middle the picked one on its own little stage, showing what it can do, and Nimbus's coats; on the
// right who it is, how to call it, its keys, how quick it is, and what the two of them have done together.
import { MOUNTS, MOUNT, COAT_IDS, COAT_HOW, hasCoat, facts } from '../game/steeds.js';
import { COATS } from '../actors/dragon_model.js';
import { SteedStage } from './steeds_stage.js';
import { ICON } from './icons.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ERA = { forest: 'Magic Forest', sky: 'Sky Isles', city: 'Neon City' }, YEAR = { forest: 'Year 1,024', sky: 'Year 0', city: 'Year 12,000' };
const LOCK = '<svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><rect x="5" y="11" width="14" height="10" rx="3" fill="currentColor"/></svg>';

export class SteedsPage {
  constructor(app, root) {
    this.app = app; this.root = root; this.stage = new SteedStage(app); this.sel = null; this.what = null; this.how = null;
    root.innerHTML = `
      <div class="sdList" id="sdList"></div>
      <div class="sdMain">
        <div class="wpStage sdStage" id="sdStage"><canvas id="sdC"></canvas><div class="sdHid" id="sdHid"><b>?</b></div><div class="wpFlash" id="sdFlash"></div><small class="arDrag">Drag to turn</small></div>
        <div class="wpShow" id="sdShow"></div>
        <div class="sdCoats" id="sdCoats"></div>
      </div>
      <div class="arInfo sdInfo" id="sdInfo"></div>`;
  }
  get S() { return this.app.prog; }
  own(id) { return MOUNT[id].has(this.S); }
  render() {
    const S = this.S, era = this.app.era && this.app.era.id; this.open = true; this.what = null; this.how = null;
    if (!this.sel) this.sel = (MOUNTS.find(m => m.era === era && m.has(S)) || MOUNTS.find(m => m.has(S)) || MOUNTS[0]).id;
    this.stage.attach($('sdC')); this.stage.dress(S); this.renderAll(); this.toStage();
  }
  hide() { this.open = false; this.stage.rest(); }
  update(dt) {
    const I = this.app.input, d = I.pressed('ArrowDown') ? 1 : I.pressed('ArrowUp') ? -1 : 0; if (d) { const i = MOUNTS.findIndex(m => m.id === this.sel); this.pick(MOUNTS[(i + d + MOUNTS.length) % MOUNTS.length].id); }
    this.stage.draw(dt);
  }
  renderAll() { this.renderList(); this.renderShow(); this.renderCoats(); this.renderInfo(); }
  toStage() {
    const M = MOUNT[this.sel], own = this.own(this.sel), box = $('sdStage'); box.dataset.era = M.era; box.classList.toggle('hid', !own); $('sdHid').classList.toggle('on', !own); this.backdrop();
    this.stage.show(M.id, M.era, own, this.S.coat || 'dawn'); if (own && this.what) this.stage.play(this.what);
  }
  // (up in the air there is only sky behind it)
  backdrop() { $('sdStage').classList.toggle('air', !!this.what && this.what !== 'rest' && (this.sel === 'nimbus' || this.sel === 'lark')); }
  pick(id) { if (id === this.sel) return; this.sel = id; this.what = null; this.how = null; this.app.bus.emit('uiClick'); this.renderAll(); this.toStage(); }
  play(w) { this.what = w; this.stage.play(w); this.backdrop(); this.renderShow(); }

  // ---------- everybody ----------
  renderList() {
    const S = this.S, n = MOUNTS.filter(m => m.has(S)).length;
    $('sdList').innerHTML = `<div class="wpCount"><b>${n}</b> of ${MOUNTS.length} found</div>` + MOUNTS.map(m => {
      const own = m.has(S); return `<button class="sdItem ${own ? '' : 'hid'} ${m.id === this.sel ? 'sel' : ''}" data-id="${m.id}" style="--c:${m.color}"><span class="sdPic">${ICON[m.icon]}</span><span><b>${own ? esc(m.name) : 'Not found yet'}</b><small>${own ? esc(m.title) : ERA[m.era]}</small></span></button>`;
    }).join('') + '<p class="arHint">Every age has somebody who will carry you.</p>';
    $('sdList').querySelectorAll('[data-id]').forEach(b => b.onclick = () => this.pick(b.dataset.id));
  }
  renderShow() {
    const M = MOUNT[this.sel], own = this.own(this.sel), el = $('sdShow'); el.classList.toggle('off', !own);
    el.innerHTML = [[null, 'Look'], ...M.show].map(([k, n]) => `<button data-w="${k || ''}" class="${own && k === this.what ? 'on' : ''}">${own ? n : '…'}</button>`).join('');
    el.querySelectorAll('button').forEach(b => b.onclick = () => { this.app.bus.emit('uiClick'); this.play(b.dataset.w || null); });
  }
  // ---------- Nimbus's coats ----------
  renderCoats() {
    const el = $('sdCoats'), S = this.S; if (this.sel !== 'nimbus' || !this.own('nimbus')) { el.innerHTML = ''; return; } const now = S.coat || 'dawn', show = this.how || now, C = COATS[show], has = hasCoat(S, show);
    el.innerHTML = `<h4>Coats</h4><div class="sdRow">${COAT_IDS.map(id => { const c = COATS[id], own = hasCoat(S, id); return `<button class="sdCoat ${id === now ? 'on' : ''} ${own ? '' : 'lock'} ${id === show ? 'sel' : ''}" data-id="${id}" style="--a:${c.back};--b:${c.w1};--c:${c.w0};--d:${c.side};--m:${c.mane}"><i>${own ? '' : LOCK}</i><b>${own ? esc(c.name) : '???'}</b></button>`; }).join('')}</div>
      <p class="sdHow">${has ? `<b>${esc(C.name)}</b> ${esc(C.sub)}.` : `<b>Not won yet</b> ${esc(COAT_HOW[show])}.`}</p>`;
    el.querySelectorAll('[data-id]').forEach(b => b.onclick = () => this.coat(b.dataset.id));
  }
  coat(id) {
    const S = this.S, app = this.app; this.how = id; if (!hasCoat(S, id)) { app.bus.emit('notReady', { kind: 'coat' }); this.renderCoats(); return; }
    if ((S.coat || 'dawn') !== id) {
      S.coat = id; const sky = app.eras && app.eras.sky, R = sky && sky.sys && sky.sys.riding; if (R && R.n && R.has) R.n.m.coat(id); this.stage.coat(id); app.bus.emit('coat', { id }); app.save();
      const f = $('sdFlash'); f.style.setProperty('--e', COATS[id].w1); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
    }
    this.renderCoats();
  }
  // ---------- the picked one ----------
  renderInfo() {
    const M = MOUNT[this.sel], S = this.S, app = this.app, own = M.has(S), el = $('sdInfo'), here = app.era && app.era.id === M.era;
    if (!own) { el.innerHTML = `<small class="arRar" style="color:${M.color}">${ERA[M.era]} · ${YEAR[M.era]}</small><h3>Not found yet</h3><div class="wpRiddle"><i>?</i><p>${esc(M.riddle)}</p></div><p class="arHint">Everybody who will carry you has to know you first.</p>`; return; }
    const R = app.riding, on = R && R.on, F = facts(S, M.id), key = M.call.replace('Key', '');
    el.innerHTML = `<small class="arRar" style="color:${M.color}">${esc(M.title)} · ${ERA[M.era]}</small><h3>${esc(M.name)}</h3><p>${esc(M.text)}</p>
      <div class="sdCall" style="--c:${M.color}"><kbd>${key}</kbd><p>${esc(M.callText)}<small>${esc(M.home)}</small></p></div>
      ${here && this.from() ? `<button class="jBtn gold" id="sdCallNow" ${on ? 'disabled' : ''}>${on ? 'You are riding' : `Call ${esc(M.name.replace('The ', 'the '))} now`}</button>` : ''}
      <div class="wpBars sdBars">${M.bars.map(([n, k, t]) => `<div class="wpB"><span>${n}</span><i><s style="width:${(k * 100).toFixed(0)}%"></s></i><em>${t}</em></div>`).join('')}</div>
      <h4>Keys</h4><table class="sdKeys">${M.keys.map(([k, t]) => `<tr><td><kbd>${k}</kbd></td><td>${t}</td></tr>`).join('')}</table>
      ${F.length ? `<h4>Together</h4><ul class="sdFacts">${F.map(([a, b]) => `<li><span>${esc(a)}</span><b>${esc(b)}</b></li>`).join('')}</ul>` : ''}`;
    const b = $('sdCallNow'); if (b) b.onclick = () => { app.journal.close(); if (M.call === 'KeyC') R.callCar(); else R.call(); };
  }
  from() { return this.app.journal.from !== 'title'; }
}
