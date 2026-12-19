// Emotes: wave, dance, laugh, GG, flex and cry. Press B (or the smiley button) and pick one: your bean does it and a
// bubble pops up over it. Your party sees it too, in the lobby and in a run (stand still to do the whole move).
import { $ } from './ui.js';
import { keyOf } from './input.js';

export const EMOTES = [
  { id: 'wave', name: 'Wave', ic: '👋', dur: 2.4, fx: ['#ffffff', '#ffd23f'] },
  { id: 'dance', name: 'Dance', ic: '💃', dur: 3.4, fx: ['#ff6fae', '#ffd23f', '#3fd6c6', '#a77bff'] },
  { id: 'laugh', name: 'Laugh', ic: '😂', dur: 2.2, fx: ['#ffd23f', '#fff6b0'] },
  { id: 'gg', name: 'GG', ic: 'GG', txt: true, dur: 2.4, fx: ['#ffd23f', '#ffffff', '#ff9a1a'] },
  { id: 'flex', name: 'Flex', ic: '💪', dur: 2.4, fx: ['#ff9a1a', '#ffd23f'] },
  { id: 'cry', name: 'Cry', ic: '😭', dur: 2.8, fx: ['#7ad8ff', '#3a9ae8'] }
];
const byId = id => EMOTES.find(e => e.id === id) || null;
const COOL = 1.5, NET_GAP = 0.9;

export class Emotes {
  constructor(app) {
    this.app = app; this.open = false; this.cd = 0; this.bubbles = []; this.lastFrom = new Map(); this.t = 0; this._p = { x: 0, y: 0, vis: true };
    $('emoWheel').innerHTML = '<div class="ew-ring">' + EMOTES.map((e, i) => `<button data-e="${e.id}" style="--i:${i}" aria-label="${e.name}"><span class="${e.txt ? 'tx' : ''}">${e.ic}</span><small>${e.name}</small><kbd>${i + 1}</kbd></button>`).join('')
      + '<div class="ew-mid">EMOTES<small>Pick one</small></div></div>';
    this.bind();
  }
  bind() {
    const a = this.app, W = $('emoWheel');
    W.addEventListener('click', e => { const b = e.target.closest('button[data-e]'); if (b) this.play(b.dataset.e); else this.closeWheel(true); });
    for (const id of ['lEmo', 'hEmo']) $(id).addEventListener('click', e => { e.stopPropagation(); this.toggle(); });
    // B opens the wheel, 1-6 picks, Escape closes; it listens first so the run doesn't also get these keys
    addEventListener('keydown', e => {
      if (e.repeat || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
      if (this.open) {
        if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.closeWheel(true); return; }
        const m = /^(?:Digit|Numpad)([1-6])$/.exec(e.code);
        if (m) { e.preventDefault(); e.stopImmediatePropagation(); this.play(EMOTES[+m[1] - 1].id); return; }
      }
      if (a.input.map[e.code] === 'emote') { e.preventDefault(); this.toggle(); }
    }, true);
  }
  // where emoting makes sense: the lobby, or a run where you have a bean that stands in the fight
  can() {
    const a = this.app, g = a.game;
    if (g) return !g.spec && !g.ended && !g.paused && !(g.local && g.local.pz) && g.state === 'play' && !!g.local && g.local.alive && !document.body.classList.contains('cine') && !(g.intro && g.intro.active);
    return !!a.lobby.on && !a.lobby.ward && !a.shop.on && !a.inv.on && $('settings').classList.contains('hidden');
  }
  toggle() { if (this.open) this.closeWheel(true); else this.openWheel(); }
  openWheel() {
    if (!this.can()) return;
    this.open = true; const W = $('emoWheel'); W.classList.remove('hidden'); W.classList.add('in'); document.body.classList.add('emoting');
    for (const b of W.querySelectorAll('button[data-e]')) b.disabled = this.cd > 0;
    const k = keyOf(this.app.input.keys || {}, 'emote'); W.querySelector('.ew-mid small').textContent = this.app.input.touch ? 'Pick one' : 'Pick one · ' + (k && k !== '–' ? k + ' closes' : 'Esc closes');
    this.app.audio.ui('click');
  }
  closeWheel(snd) {
    if (!this.open) return; this.open = false;
    const W = $('emoWheel'); W.classList.add('hidden'); W.classList.remove('in'); document.body.classList.remove('emoting');
    if (snd) this.app.audio.ui('back');
  }
  // you pick one: your bean does it, and your party is told
  play(id) {
    const E = byId(id); this.closeWheel(false); if (!E || !this.can() || this.cd > 0) return;
    this.cd = COOL;
    this.show(this.app.me.id, id, true);
    const n = this.app.net; if (n.code) n.send({ t: 'emo', r: 1, e: id });
  }
  // a friend did one (a few per second at most)
  onNet(from, id) {
    if (!byId(id) || !from || from === this.app.me.id) return;
    const last = this.lastFrom.get(from) || -9; if (this.t - last < NET_GAP) return; this.lastFrom.set(from, this.t);
    this.show(from, id, false);
  }
  // the bean of a player wherever you are: a lobby bean, or a bean in the run you play or watch
  beanOf(id) {
    const a = this.app, g = a.game;
    if (g) { if (id === a.me.id) return g.spec ? null : g.local && g.local.bean; const r = g.remotes.get(id); return r ? r.bean : null; }
    if (!a.lobby.on) return null;
    const B = a.lobby.beans.find((b, i) => b.id === id && b.bean.root.visible && (id !== a.me.id || i === 0)); return B ? B.bean : null;
  }
  show(id, eid, mine) {
    const a = this.app, E = byId(eid), bean = this.beanOf(id); if (!E || !bean) return;
    bean.emote(eid, E.dur);
    const p = bean.root.position;
    a.audio.play('emo_' + eid, a.game ? p.x : null, a.game ? p.z : null, mine ? 1 : 0.9);
    const fx = a.stage.fx;
    if (eid === 'dance') fx.burst('petals', p.x, p.y + 1.4, p.z, { n: 10 });
    fx.burst('magic', p.x, p.y + 1.5, p.z, { n: mine ? 12 : 8, cols: E.fx });
    // the bubble over the bean (one per bean: a new one replaces the old)
    for (const b of this.bubbles) if (b.bean === bean) b.t = b.dur;
    // in the lobby the name tag is over the head, so the bubble pops out beside it
    const side = !a.game, d = document.createElement('div'); d.className = 'emob' + (E.txt ? ' tx' : '') + (mine ? ' me' : '') + (side ? ' side' : '') + ' e-' + eid; d.innerHTML = `<span>${E.ic}</span>`;
    $('emoTags').appendChild(d);
    this.bubbles.push({ d, bean, side, t: 0, dur: E.dur + 0.3 });
  }
  update(dt) {
    this.t += dt; if (this.cd > 0) this.cd = Math.max(0, this.cd - dt);
    if (this.open && !this.can()) this.closeWheel(false);
    if (this.open && this.cd <= 0) for (const b of $('emoWheel').querySelectorAll('button[data-e]:disabled')) b.disabled = false;
    // the smiley button only shows where you can emote
    const a = this.app, g = a.game, hb = $('hEmo'); hb.classList.toggle('hidden', !g || !!g.spec);
    if (!this.bubbles.length) return;
    const S = a.stage, P = this._p;
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const B = this.bubbles[i]; B.t += dt;
      const gone = B.t >= B.dur || !B.bean.root.parent || !B.bean.root.visible;
      if (gone) { B.d.remove(); this.bubbles.splice(i, 1); continue; }
      const r = B.bean.root.position; S.toScreen(r.x, r.y + (B.side ? 1.6 : 2.75), r.z, P);
      const out = B.t > B.dur - 0.3, k = Math.min(1, B.t / 0.18);
      B.d.style.transform = `translate(${(P.x + (B.side ? 24 : 0)).toFixed(1)}px, ${(P.y - (B.t * 8)).toFixed(1)}px) translate(${B.side ? '0' : '-50%'}, -100%) scale(${(out ? 1 - (B.t - B.dur + 0.3) / 0.3 * 0.4 : 0.4 + 0.6 * (1 - Math.pow(1 - k, 3)) * (1 + 0.18 * Math.sin(k * Math.PI))).toFixed(3)})`;
      B.d.style.opacity = out ? Math.max(0, (B.dur - B.t) / 0.3).toFixed(2) : '1';
      B.d.style.visibility = P.vis ? '' : 'hidden';
    }
  }
  clear() { for (const b of this.bubbles) b.d.remove(); this.bubbles = []; this.closeWheel(false); }
}
