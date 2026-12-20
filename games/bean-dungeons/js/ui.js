// Everything on top of the 3D view during a run: health, the wave counter, the boss bar, the E/R/T/V ability
// icons with cooldown sweeps and countdowns, the ultimate meter, coins, big announcements, the upgrade cards,
// the pause menu, the death screen, the results and the letterbox bars of the ultimate films.
import { WEAPONS } from './weapons.js';
import { ABIL, ULTS, EVOLVE, evoDef } from './abilities.js';
import { icon } from './icons.js';
import { RARS } from './upgrades.js';
import { TOUCH } from './engine.js';
import { RARITY, SET_INFO, SLOT_NAME, itemName, itemThumb, statText, effectText } from './armor.js';
import { levelCoins, xpNeed } from './save.js';
import { LEVEL_REWARDS, KIND_NAME, cosThumb } from './cosmetics.js';
import { RUSH_N } from './sim.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// a rarity colour as rgba, for glows
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
// the look of one piece of armor in lists: its picture on a glow of its rarity colour
// the shop and the inventory: the 3D view sits left of the side panel, or above it when the screen stands upright
// (an iPad held upright: the panel is at the bottom then). Returns how much further away the camera has to be.
export function menuView(S) {
  const W = innerWidth, H = innerHeight;
  if (W > H * 1.1) { S.cam.setViewOffset(W, H, W * 0.2, 0, W, H); return 1; }
  S.cam.setViewOffset(W, H, 0, H * 0.25, W, H); return 1.85;
}
export const rarStyle = it => `--rc:${RARITY[it.rar].col};--rg:${rgba(RARITY[it.rar].col, 0.42)}`;
export { $, esc, rgba };

export class UI {
  constructor(app) {
    this.app = app; this.last = {}; this.toasts = []; this.denyT = 0; this.annT = null; this.moveT = null;
    this.hudEl = $('hud'); this.slots = {};
    for (const s of ['E', 'R', 'T', 'V']) {
      const el = document.querySelector(`.abil[data-slot="${s}"]`);
      this.slots[s] = { el, img: el.querySelector('img'), sweep: el.querySelector('.sweep'), num: el.querySelector('.cdnum'), ring: el.querySelector('.ultring') };
      // clicking the icons works too (mouse); touch is handled by the input module
      el.addEventListener('mousedown', e => { if (!TOUCH) { e.preventDefault(); e.stopPropagation(); app.input.trigger(s); } });
    }
    this.initFire();
    $('pauseBtn').addEventListener('click', () => { if (app.game) this.togglePause(app.game); });
    $('pResume').addEventListener('click', () => { if (app.game) this.togglePause(app.game); });
    $('pLeave').addEventListener('click', () => { this.hidePause(); app.leaveRun(); });
    $('pSettings').addEventListener('click', () => { app.openSettings(); });
    $('rAgain').addEventListener('click', () => { this.hideResults(); app.playAgain(); });
    $('rLobby').addEventListener('click', () => { this.hideResults(); app.toLobby(); });
    // watching a friend's run: switch player, or go back to the lobby
    $('specPrev').addEventListener('click', () => { const g = app.game; if (g && g.spec) g.cycleWatch(-1); });
    $('specNext').addEventListener('click', () => { const g = app.game; if (g && g.spec) g.cycleWatch(1); });
    $('specLeave').addEventListener('click', () => { if (app.game && app.game.spec) { app.audio.ui('back'); app.leaveRun(); } });
    addEventListener('keydown', e => { if (this.cards && /^Digit[123]$/.test(e.code)) { const i = +e.code.slice(5) - 1; const b = $('upCards').children[i]; if (b) b.click(); } });
  }
  // ---------- run start ----------
  startRun(game) {
    this.g = game; this.last = {}; document.body.classList.add('inrun'); document.body.classList.toggle('spec', !!game.spec); this.hudEl.classList.remove('hidden');
    const L = game.local, W = WEAPONS[L.wid];
    for (const s of ['E', 'R', 'T', 'V']) {
      const id = W.abil['ERTV'.indexOf(s)], def = s === 'V' ? ULTS[id] : ABIL[id], sl = this.slots[s];
      // evolved abilities get a frame in their tier's colour: E gold (weapon level 5), R azure (10), T crimson (15), V prismatic (20)
      const evo = L.mods[{ E: 'evo', R: 'evoR', T: 'evoT', V: 'evoV' }[s]] && EVOLVE[id], D = (evo && s !== 'V' && evoDef(id)) || def;   // E R T evolve into a brand-new ability
      sl.img.src = icon(D.icon[0], D.icon[1] || D.elem, 128); sl.el.title = evo ? evo.name : def.name; sl.el.classList.remove('ready', 'used', 'deny'); sl.el.classList.toggle('evo', !!evo); sl.el.classList.toggle('ev' + s, !!evo);
    }
    $('hpName').textContent = L.name || 'You';
    $('bossBar').classList.add('hidden'); $('death').classList.add('hidden'); $('results').classList.add('hidden'); $('upgrades').classList.add('hidden'); $('pause').classList.add('hidden');
    $('party').innerHTML = ''; this.partyEls = new Map();
    for (const r of game.remotes.values()) this.partyAdd(game, r);
    $('modeTag').textContent = game.cfg.mode === 'infinity' ? 'INFINITY' : game.cfg.mode === 'rush' ? 'BOSS RUSH · ' + (game.cfg.diffName || '').toUpperCase() : game.cfg.mode === 'final' ? 'FINAL BATTLE · ' + (game.cfg.diffName || '').toUpperCase() : (game.cfg.diffName || '').toUpperCase();
    $('waveWord').textContent = game.cfg.mode === 'rush' || game.cfg.mode === 'final' ? 'BOSS' : 'WAVE';
    this.rooms = game.map.rooms.length;
    // the 4-piece set bonuses you wear, under your health bar (the ones that recharge show their timer)
    const M = L.mods, B = [];
    if (M.prism) B.push(['prism', 'crystal', 'Prism']); if (M.undying) B.push(['undying', 'grave', 'Undying']);
    if (M.permafrost) B.push(['', 'frost', 'Permafrost']); if (M.hpK > 1) B.push(['', 'forest', 'Heartwood']); if (M.magma) B.push(['', 'lava', 'Magma Heart']);
    $('buffs').innerHTML = B.map(b => `<span class="buff ${b[1]}"${b[0] ? ` data-b="${b[0]}"` : ''}><i></i>${b[2]}<em></em></span>`).join('');
    $('lootBox').innerHTML = '';
  }
  // a friend's name and HP bar in the corner (also when they come back into the run)
  partyAdd(game, r) {
    if (!this.partyEls || this.partyEls.has(r.id)) return;
    const d = document.createElement('div'); d.className = 'pm'; d.innerHTML = `<span class="dot" style="background:${esc(r.color)}"></span><b>${esc(r.name)}</b><i><u></u></i>`;
    if (game.spec) d.addEventListener('click', () => { game.setWatch(r.id); this.app.audio.ui('click'); });     // watching: tap a name to follow them
    $('party').appendChild(d); this.partyEls.set(r.id, { d, bar: d.querySelector('u') });
  }
  partyGone(id) { const p = this.partyEls && this.partyEls.get(id); if (p) { p.d.remove(); this.partyEls.delete(id); } }
  endRun() { document.body.classList.remove('inrun', 'bossfight', 'spec'); this.hudEl.classList.add('hidden'); this.cine(false); this.hideUpgrades(); this.hidePause(); this.hideResults(); $('death').classList.add('hidden'); $('bossBar').classList.add('hidden'); $('lootBox').innerHTML = ''; clearTimeout(this.annT); $('announce').className = ''; this.fireOut(); this.g = null; }
  // ---------- per frame ----------
  set(key, val, f) { if (this.last[key] !== val) { this.last[key] = val; f(val); } }
  hud(g) {
    const L = g.local, P = g.spec ? g.watched() : L, mhp = P.maxHp || 1;     // watching: the health of the friend you follow
    this.set('hp', Math.ceil(P.hp) + '/' + mhp, () => { $('hpFill').style.width = Math.max(0, P.hp / mhp * 100) + '%'; $('hpTxt').textContent = Math.max(0, Math.ceil(P.hp)) + ' / ' + mhp; $('hpBox').classList.toggle('low', P.hp < mhp * 0.3); });
    if (g.spec) this.set('spec', P.id + '|' + P.alive + '|' + g.state + '|' + g.remotes.size, () => {
      $('hpName').textContent = P.name || 'Bean'; $('specName').textContent = P.name || 'Bean'; $('specName').style.color = P.color || '#fff';
      $('specNote').textContent = g.state === 'upgrade' ? 'Your party is picking upgrades…' : g.state === 'shop' ? "Your party is shopping at Mungo's…" : g.state === 'over' ? '' : !P.alive ? (P.name || 'They') + ' is down!' : g.remotes.size > 1 ? (TOUCH ? 'Tap ◀ ▶ or a name to watch someone else' : 'A / D, ← / → or ◀ ▶ to watch someone else') : 'You play in the next run';
      $('specBar').classList.toggle('one', g.remotes.size < 2);
      if (this.partyEls) for (const [id, p] of this.partyEls) p.d.classList.toggle('watch', id === P.id);
    });
    const inf = g.cfg.mode === 'infinity', rush = g.cfg.mode === 'rush', fin = g.cfg.mode === 'final';
    this.set('wave', g.wave + '|' + g.waveTotal, () => { $('waveNum').textContent = g.wave || '–'; $('waveOf').textContent = inf ? (g.best ? 'BEST ' + g.best : 'ENDLESS') : 'OF ' + (g.waveTotal || '?'); });
    this.set('room', g.room + '|' + g.roomWave + '|' + g.wave, () => {
      if (inf || fin) { $('rooms').innerHTML = ''; return; }
      if (rush) { let h = ''; for (let i = 1; i <= RUSH_N; i++) h += `<span class="${i < g.wave ? 'done' : i === g.wave ? 'now' : ''}${i === RUSH_N ? ' boss' : ''}"></span>`; $('rooms').innerHTML = h; return; }
      let h = ''; for (let i = 1; i < this.rooms; i++) { const boss = i === this.rooms - 1; h += `<span class="${i < g.room ? 'done' : i === g.room ? 'now' : ''}${boss ? ' boss' : ''}"></span>`; } $('rooms').innerHTML = h;
    });
    this.set('coins', g.coins, v => { $('runCoins').textContent = v; });
    if (!g.spec) for (const s of ['E', 'R', 'T']) {
      const cd = L.cd[s], mx = L.cdMax(s), k = mx > 0 ? cd / mx : 0, sl = this.slots[s], n = cd > 0 ? (cd < 1 ? cd.toFixed(1) : Math.ceil(cd)) : '';
      this.set('cd' + s, Math.round(k * 200) + '|' + n, () => { sl.sweep.style.background = k > 0 ? `conic-gradient(rgba(6,4,16,.78) ${k * 360}deg, rgba(6,4,16,0) 0)` : 'none'; sl.num.textContent = n; sl.el.classList.toggle('cool', k > 0); });
    }
    const u = Math.min(1, L.ult), V = this.slots.V;
    if (!g.spec) this.set('ult', Math.floor(u * 100), () => { V.ring.style.background = `conic-gradient(var(--ult) ${u * 360}deg, rgba(255,255,255,.12) 0)`; V.num.textContent = u >= 1 ? '' : Math.floor(u * 100) + '%'; V.el.classList.toggle('ready', u >= 1); V.el.classList.toggle('cool', u < 1); });
    // recharging armor bonuses
    if (L.mods.prism) this.set('bprism', L.prismOn ? 'on' : Math.ceil(L.prismT), v => { const el = document.querySelector('.buff[data-b="prism"]'); if (el) { el.classList.toggle('cool', v !== 'on'); el.querySelector('em').textContent = v === 'on' ? '' : v + 's'; } });
    if (L.mods.undying) this.set('bundy', L.undyT > 0 ? Math.ceil(L.undyT) : 'on', v => { const el = document.querySelector('.buff[data-b="undying"]'); if (el) { el.classList.toggle('cool', v !== 'on'); el.querySelector('em').textContent = v === 'on' ? '' : v + 's'; } });
    // party
    if (this.partyEls) for (const r of g.remotes.values()) { const p = this.partyEls.get(r.id); if (p) this.set('pm' + r.id, Math.round(r.hp) + '|' + r.alive, () => { p.bar.style.width = Math.max(0, r.hp / (r.maxHp || 200) * 100) + '%'; p.d.classList.toggle('down', !r.alive); }); }
    // boss
    const B = g.boss;
    this.set('boss', B ? Math.round(B.hpf * 400) + '|' + B.shield + '|' + B.enraged + '|' + B.stunned : 'none', () => {
      const bar = $('bossBar'); if (!B || B.dead && B.hpf <= 0 && B.deathT > 3) { bar.classList.add('hidden'); document.body.classList.remove('bossfight'); return; }
      bar.classList.remove('hidden'); document.body.classList.add('bossfight'); $('bossName').textContent = B.name; $('bossTitle').textContent = B.title; $('bossFill').style.width = (B.hpf * 100) + '%';
      bar.classList.toggle('shield', B.shield); bar.classList.toggle('enraged', B.enraged); bar.classList.toggle('stunned', B.stunned);
    });
    this.denyT -= 1 / 60;
  }
  // ---------- feedback ----------
  used(slot) { const el = this.slots[slot] && this.slots[slot].el; if (!el) return; el.classList.remove('used'); void el.offsetWidth; el.classList.add('used'); }
  denied(slot) { const el = this.slots[slot] && this.slots[slot].el; if (!el || this.denyT > 0) return; this.denyT = 0.25; el.classList.remove('deny'); void el.offsetWidth; el.classList.add('deny'); this.app.audio.ui('deny'); }
  ultReady() { const el = this.slots.V.el; el.classList.remove('used', 'ignite'); void el.offsetWidth; el.classList.add('ignite'); this.toast(TOUCH ? 'ULTIMATE READY! Tap the big button' : 'ULTIMATE READY! Press V'); }
  // ---------- the ultimate's fire: once V is charged, its button catches fire ----------
  // A small canvas over the button (it reaches above it, where the flames rise). Every flame is a soft, tall tongue
  // of light, born white-hot on the ring, that rises, leans in, stretches and cools down to red; with a few embers.
  // Catching fire: a ring of flame bursts out of the button and a fresh lick of flames goes up.
  // Positions are in button sizes, from the button's centre, y going up.
  initFire() {
    const c = document.createElement('canvas'); c.className = 'ultfire'; this.slots.V.el.appendChild(c);
    this.fire = { c, x: c.getContext('2d'), p: [], on: false, acc: 0, emb: 0, t: 0, boom: 0, drawn: false };
    this.fireS = ['#fff6d0', '#ffe07a', '#ffb43a', '#ff8320', '#ff5714', '#d8300c'].map(col => {
      const s = document.createElement('canvas'); s.width = s.height = 48; const x = s.getContext('2d'), gr = x.createRadialGradient(24, 24, 0, 24, 24, 24);
      gr.addColorStop(0, col); gr.addColorStop(0.35, col + 'c0'); gr.addColorStop(0.7, col + '40'); gr.addColorStop(1, col + '00'); x.fillStyle = gr; x.fillRect(0, 0, 48, 48); return s;
    });
  }
  // one flame, born on the ring (mostly its sides and top, so the icon stays easy to see); lick = the ignite burst
  fireSpark(lick) {
    const a = -0.25 * Math.PI + Math.random() * 1.5 * Math.PI, r = 0.43 + Math.random() * 0.08, out = lick ? 0.35 + Math.random() * 0.45 : 0.08 + Math.random() * 0.22;
    this.fire.p.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, vx: Math.cos(a) * out + (Math.random() - 0.5) * 0.2, vy: (lick ? 1.1 : 0.75) + Math.random() * 0.7 + Math.max(0, Math.sin(a)) * 0.3,
      life: 0, max: lick ? 0.45 + Math.random() * 0.3 : 0.42 + Math.random() * 0.36, s: (lick ? 0.2 : 0.15) + Math.random() * 0.1, ph: Math.random() * 6.28, emb: false });
  }
  fireEmber() { const a = Math.random() * Math.PI; this.fire.p.push({ x: Math.cos(a) * 0.45, y: Math.sin(a) * 0.42, vx: (Math.random() - 0.5) * 0.4, vy: 1.2 + Math.random() * 1.0, life: 0, max: 0.7 + Math.random() * 0.5, s: 0.04 + Math.random() * 0.03, ph: Math.random() * 6.28, emb: true }); }
  fireTick(dt, on) {
    const F = this.fire; if (!F) return;
    if (on && !F.on) { F.boom = 1; for (let i = 0; i < 30; i++) this.fireSpark(true); }   // it catches fire
    F.on = on;
    if (!F.p.length && F.boom <= 0) { if (F.drawn) { F.x.clearRect(0, 0, F.c.width, F.c.height); F.drawn = false; } return; }
    dt = Math.min(dt, 0.05); F.t += dt;
    if (on) { F.acc += dt * 80; while (F.acc >= 1) { F.acc -= 1; this.fireSpark(false); } F.emb += dt * 5; while (F.emb >= 1) { F.emb -= 1; this.fireEmber(); } }
    const c = F.c, dpr = Math.min(2, window.devicePixelRatio || 1), cw = Math.round(c.clientWidth * dpr), ch = Math.round(c.clientHeight * dpr);
    if (!cw || !ch) return;
    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
    const x = F.x, b = cw / 2.4, cx = cw / 2, cy = ch - 0.8 * b, S = this.fireS;
    x.clearRect(0, 0, cw, ch); x.globalCompositeOperation = 'lighter';
    // the ring of flame that bursts out when it catches fire
    if (F.boom > 0) {
      const k = 1 - F.boom; F.boom = Math.max(0, F.boom - dt * 2.6);
      x.globalAlpha = F.boom * 0.9; x.strokeStyle = k < 0.35 ? '#fff0b0' : '#ff9a2a'; x.lineWidth = b * (0.16 * F.boom + 0.02);
      x.beginPath(); x.arc(cx, cy, b * (0.5 + 0.55 * Math.sqrt(k)), 0, Math.PI * 2); x.stroke();
    }
    for (let i = F.p.length - 1; i >= 0; i--) {
      const q = F.p[i]; q.life += dt; const f = q.life / q.max; if (f >= 1) { F.p.splice(i, 1); continue; }
      q.vy += dt * 0.6; q.vx *= 1 - dt * 2.6; q.x += (q.vx + Math.sin(F.t * 9 + q.ph) * (q.emb ? 0.45 : 0.18)) * dt; q.y += q.vy * dt;
      if (!q.emb && q.y > 0.2) q.x -= q.x * dt * 2.4 * f;                   // the tips lean in, like a real flame
      x.globalAlpha = q.emb ? (1 - f) * 0.9 : Math.min(1, f * 12) * Math.pow(1 - f, 1.4) * 0.85;
      if (q.emb) { const sz = q.s * b; x.drawImage(S[1], cx + q.x * b - sz, cy - q.y * b - sz, sz * 2, sz * 2); continue; }
      // a tongue: narrower and taller as it rises and cools, its bottom where the flame is
      const w = q.s * b * (1 - f * 0.45), h = w * (1.5 + f * 1.3);
      x.drawImage(S[Math.min(5, Math.floor(f * 6))], cx + q.x * b - w, cy - q.y * b - h * 1.3, w * 2, h * 2);
    }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; F.drawn = true;
  }
  fireOut() { const F = this.fire; if (!F) return; F.p.length = 0; F.on = false; F.x.clearRect(0, 0, F.c.width, F.c.height); F.drawn = false; this.slots.V.el.classList.remove('ignite'); }
  hurt(k) { const el = $('hurt'); el.style.transition = 'none'; el.style.opacity = Math.min(0.85, 0.35 + k * 2.2); void el.offsetWidth; el.style.transition = 'opacity .55s ease-out'; el.style.opacity = 0; }
  // several kills almost at once: a big word pops up in the middle of the screen
  multiKill(n) {
    const el = $('multiK'); if (!el) return;
    el.textContent = ['', '', '', 'TRIPLE!', 'QUADRA!', 'PENTA!'][n] || 'MEGA ×' + n;
    el.className = ''; void el.offsetWidth; el.className = 'go k' + Math.min(6, n);
  }
  // a coin reached you: the coin counter bumps
  coinBump() { const el = $('coinBox'); if (!el) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  coinPop(n) { const el = document.createElement('div'); el.className = 'coinpop'; el.textContent = '+' + n; $('coinBox').appendChild(el); setTimeout(() => el.remove(), 1100); }
  toast(text, ms = 2600) {
    const el = document.createElement('div'); el.className = 'toast'; el.textContent = text; $('toasts').appendChild(el);
    while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, ms);
  }
  // armor found after a wave (or nothing), at the top of the screen
  lootToast(it, o = {}) {
    const box = $('lootBox'), el = document.createElement('div');
    if (!it) { el.className = 'loot none'; el.textContent = 'No armor found this wave'; }
    else {
      const R = RARITY[it.rar];
      el.className = 'loot r' + it.rar + (o.boss || o.chest ? ' boss' : '') + (o.sold ? ' sold' : ''); el.style.cssText = rarStyle(it);
      const sub = o.sold ? `Auto-sold for ${o.sold} coins` : o.full ? `Your bag is full: melted down for ${o.full} coins` : SLOT_NAME[it.slot] + ' · ' + statText(it, undefined, ' · ');
      el.innerHTML = `<img src="${itemThumb(it, 128)}" alt=""><div><em>${o.boss ? 'BOSS DROP · ' : o.chest ? 'TREASURE CHEST · ' : ''}${R.name}</em><b>${esc(itemName(it))}</b><small>${esc(sub)}</small></div>`;
    }
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    const t = !it ? 1900 : it.rar >= 4 ? 5200 : it.rar >= 3 ? 4200 : 3300;
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 500); }, t);
  }
  announce(title, sub = '', kind = 'wave') {
    const el = $('announce'); el.className = 'show ' + kind; $('annTitle').textContent = title; $('annSub').textContent = sub;
    void el.offsetWidth; el.classList.add('go'); clearTimeout(this.annT); this.annT = setTimeout(() => { el.className = ''; }, kind === 'big' || kind === 'boss' || kind === 'win' ? 2800 : 2000);
  }
  bossMove(name) { const el = $('bossMove'); el.textContent = name; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }
  // ---------- ultimate films ----------
  cine(on, o = {}) {
    document.body.classList.toggle('cine', !!on);
    if (on) { $('cineWho').textContent = o.label !== undefined ? o.label : o.who ? o.who.toUpperCase() + (o.who === 'You' ? '' : ' USED') : ''; $('cineName').textContent = o.name.toUpperCase(); if (o.cols) $('cineName').style.setProperty('--c1', o.cols[1]); }
  }
  // ---------- upgrades every 5 waves ----------
  // info: { inf (Infinity: every card is 100% random), odds (how likely each rarity is right now) }
  showUpgrades(cards, wave, onPick, multi, info = {}) {
    const box = $('upCards'); box.innerHTML = ''; this.cards = cards; $('upWave').textContent = info.gift ? `PROFESSOR POD'S GIFT ${wave} OF 2` : info.rush ? `BOSS ${wave} OF ${RUSH_N} DEFEATED` : 'WAVE ' + wave + ' CLEARED'; const tok = this.upTok = (this.upTok || 0) + 1;
    $('upWait').classList.add('hidden'); $('upgrades').classList.remove('hidden');
    const od = $('upOdds');
    if (info.inf) od.innerHTML = '<b class="oinf">INFINITY · EVERY CARD IS 100% RANDOM</b>';
    else if (info.odds) od.innerHTML = `<div class="obar">${info.odds.map((k, r) => k > 0.004 ? `<i class="r${r}" style="flex:${k.toFixed(3)}"></i>` : '').join('')}</div>`
      + `<div class="olab">${info.odds.map((k, r) => k > 0.004 ? `<span class="r${r}">${RARS[r].name} ${Math.max(1, Math.round(k * 100))}%</span>` : '').join('')}</div><small>THE FURTHER YOU GET, THE BETTER THE CARDS</small>`;
    else od.innerHTML = '';
    const top = Math.max(0, ...cards.map(c => c.rar | 0)); if (top >= 2) setTimeout(() => this.app.audio.ui('loot', top), 250);   // a fanfare for Epic and better
    cards.forEach((c, i) => {
      const r = c.rar | 0, b = document.createElement('button'); b.className = 'card r' + r;
      b.innerHTML = `<span class="key">${i + 1}</span><span class="rar">${RARS[r].name}</span><img src="${icon(c.icon[0], c.icon[1], 160)}" alt=""><span class="tag">${esc(c.tag)}</span><b>${esc(c.name)}</b><em>${c.max > 1 ? 'Level ' + c.lv + ' / ' + c.max : 'Unique'}</em><p>${esc(c.desc)}</p>`;
      b.style.animationDelay = (i * 0.08) + 's';
      b.addEventListener('click', () => {
        if (!this.cards) return; this.cards = null;
        b.classList.add('picked'); for (const o of box.children) if (o !== b) o.classList.add('gone');
        onPick(c);
        if (multi) setTimeout(() => { if (this.upTok === tok) $('upWait').classList.remove('hidden'); }, 350); else setTimeout(() => { if (this.upTok === tok) this.hideUpgrades(); }, 450);
      });
      box.appendChild(b);
    });
    if (!cards.length) { onPick({ id: 'none' }); this.hideUpgrades(); }
  }
  hideUpgrades() { this.cards = null; $('upgrades').classList.add('hidden'); }
  // ---------- pause ----------
  togglePause(g) {
    const el = $('pause'), open = el.classList.contains('hidden');
    el.classList.toggle('hidden', !open);
    const solo = !g.spec && (!g.net || !g.net.active);
    // alone everything stops; in a party your bean is safe and stands still while the others play on
    // (when every player in the run has paused, the leader stops the whole dungeon)
    if (solo) g.paused = open;
    else if (!g.spec) { g.local.pz = open; g.sendT = 0; if (!open) g.paused = false; }
    this.pauseNote(g);
    $('pLeave').textContent = g.spec ? 'Back to lobby' : g.net && g.net.active && g.host ? 'End run for everyone' : 'Leave run';
    if (open) g.input.reset();
    this.app.audio.ui('click');
  }
  pauseNote(g) {
    const solo = !g.spec && (!g.net || !g.net.active);
    const keep = solo && g.canSave && !!g.runRecord(false);      // leaving a solo run saves it (CONTINUE RUN in the lobby)
    $('pNote').textContent = g.spec ? 'You are watching your party. The run goes on.' : keep ? 'The dungeon is paused. If you leave, your run is saved: press CONTINUE RUN in the lobby to go on.' : solo ? 'The dungeon is paused.' : g.paused ? 'Everyone has paused: the whole dungeon has stopped.' : 'Your bean is safe and stands still while your party plays on. When everyone pauses, the dungeon stops.';
  }
  hidePause() { $('pause').classList.add('hidden'); if (this.g) { this.g.paused = false; if (this.g.local) this.g.local.pz = false; } }
  // ---------- death / results ----------
  showDeath(multi, mode) { const el = $('death'); el.classList.remove('hidden'); $('deathSub').textContent = multi ? 'A friend can revive you: they stand next to you for 3 seconds.' + (mode === 'infinity' ? '' : mode === 'rush' ? ' Or you get back up when your team beats this boss.' : ' Or you get back up when your team clears this room.') : ''; $('deathRev').classList.remove('on'); }
  hideDeath() { $('death').classList.add('hidden'); }
  results(r) {
    this.hideDeath(); this.hideUpgrades(); this.hidePause();
    const el = $('results'); el.classList.remove('hidden'); el.classList.toggle('win', r.win);
    $('resTitle').textContent = r.win ? 'VICTORY!' : (r.mode === 'infinity' ? 'RUN OVER' : 'DEFEATED');
    const rush = r.mode === 'rush', fin = r.mode === 'final';
    $('resSub').textContent = r.mode === 'infinity' ? `${r.map} · Infinity Mode` : fin ? `The Final Battle · ${r.diff}` : rush ? `${r.map} · Boss Rush · ${r.diff}` : `${r.map} · ${r.diff}`;
    const best = !r.best ? '' : rush ? (r.best.isNew ? `<div class="newbest">NEW BEST: ${r.best.n} OF ${RUSH_N} BOSSES!</div>` : `<div class="best">Best: ${r.best.n} of ${RUSH_N} bosses</div>`)
      : r.best.isNew ? `<div class="newbest">NEW BEST: WAVE ${r.best.wave}!</div>` : `<div class="best">Best: wave ${r.best.wave}</div>`;
    $('resStats').innerHTML = (fin ? `<div><b>${r.win ? 1 : 0}/1</b><span>Void Pod</span></div>` : rush ? `<div><b>${r.beaten | 0}/${RUSH_N}</b><span>Bosses</span></div>` : `<div><b>${r.wave}</b><span>Wave</span></div>`) + `<div><b>${r.kills}</b><span>Kills</span></div><div><b>${r.dmg.toLocaleString()}</b><span>Damage</span></div><div class="gold"><b>+${r.coins}</b><span>Coins</span></div>` + best + (r.story ? `<div class="newbest">${r.story.crown ? 'STAR CROWN UNLOCKED! · ' : ''}${r.story.first ? 'FIRST WIN ON ' + esc((r.diff || '').toUpperCase()) + ' · ' : ''}+${r.story.coins.toLocaleString()} COINS</div>` : '');
    // the armor you found: already in your bag, you choose what to wear in the lobby
    const loot = (r.loot || []).slice().sort((a, b) => b.rar - a.rar || a.id - b.id);
    $('resLoot').innerHTML = loot.length
      ? `<h3>ARMOR FOUND <span>${loot.length}</span></h3><div class="lgrid">${loot.map((it, i) => `<div class="litem r${it.rar}" style="${rarStyle(it)};animation-delay:${Math.min(i, 12) * 0.06}s" title="${esc(RARITY[it.rar].name + ' ' + itemName(it) + ' — ' + statText(it))}"><img src="${itemThumb(it, 128)}" alt=""><b>${esc(itemName(it))}</b><small>${RARITY[it.rar].name}</small></div>`).join('')}</div><p class="lnote">Saved in your bag. Put it on in the lobby: <b>Inventory</b>.</p>`
      : `<h3>ARMOR FOUND <span>0</span></h3><p class="lnote">${r.sold && r.sold.n ? 'Everything you found was auto-sold.' : 'No armor this time. Every wave you clear is another chance!'}</p>`;
    if (r.sold && r.sold.n) $('resLoot').insertAdjacentHTML('beforeend', `<p class="lnote sold">Auto-sold ${r.sold.n} ${r.sold.n > 1 ? 'pieces' : 'piece'} for <b>+${r.sold.v.toLocaleString()}</b> coins</p>`);
    $('resBank').textContent = this.app.save.coins.toLocaleString();
    this.showXp(r.xp);
    $('rAgain').classList.toggle('hidden', !!(this.app.net && this.app.net.code && !this.app.net.leader));
  }
  hideResults() { $('results').classList.add('hidden'); clearTimeout(this.xpT); cancelAnimationFrame(this.xpRaf); }
  // your bean's XP after a run: the bar fills up; every new level flashes LEVEL UP with its coins (and a wardrobe reward when there is one)
  showXp(x) {
    const box = $('resXp'); clearTimeout(this.xpT); cancelAnimationFrame(this.xpRaf);
    if (!x) { box.innerHTML = ''; box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    box.innerHTML = `<div class="rx-top"><b class="rx-lv">LEVEL <span>${x.from.lvl}</span></b><em class="rx-gain">+${x.gain.toLocaleString()} XP</em></div><div class="rx-bar"><i></i></div><small class="rx-num"></small><div class="rx-ups"></div>`;
    const fill = box.querySelector('.rx-bar i'), lvEl = box.querySelector('.rx-lv span'), num = box.querySelector('.rx-num'), ups = box.querySelector('.rx-ups');
    const seg = []; for (let l = x.from.lvl; l <= x.to.lvl; l++) seg.push({ l, a: l === x.from.lvl ? x.from.xp : 0, b: l === x.to.lvl ? x.to.xp : 0, need: l === x.to.lvl ? x.to.need : 0 });
    const needOf = l => l === x.to.lvl ? x.to.need : xpNeed(l);
    for (const S of seg) { S.need = needOf(S.l); if (S.l !== x.to.lvl) S.b = S.need; }
    const show = (S, v) => { const f = S.need ? Math.min(1, v / S.need) : 1; fill.style.transform = `scaleX(${f.toFixed(4)})`; num.textContent = S.need ? `${Math.round(v).toLocaleString()} / ${S.need.toLocaleString()} XP to level ${S.l + 1}` : 'MAX LEVEL'; };
    let i = 0; show(seg[0], seg[0].a);
    const run = () => {
      const S = seg[i], dur = (260 + 700 * Math.min(1, (S.b - S.a) / (S.need || 1))) / Math.max(1, seg.length / 3), t0 = performance.now();
      const tick = now => {
        const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 2.2); show(S, S.a + (S.b - S.a) * e);
        if (k < 1) { this.xpRaf = requestAnimationFrame(tick); return; }
        if (i >= seg.length - 1) return;
        // a new level!
        i++; const L = seg[i].l, rw = LEVEL_REWARDS.find(r => r.lvl === L), pic = rw ? cosThumb(rw.kind, rw.it.id, { col: this.app.me.color, wid: this.app.me.wid }) : '';
        lvEl.textContent = L; box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
        ups.insertAdjacentHTML('beforeend', `<div class="rx-up${rw ? ' rw' : ''}">${pic ? `<img src="${pic}" alt="">` : ''}<b>LEVEL ${L}!</b><span><em class="coin"></em>+${levelCoins(L).toLocaleString()}${rw ? ` · ${esc(rw.it.name)} for your wardrobe!` : ''}</span></div>`);
        this.app.audio.ui(rw ? 'evolve' : 'upgrade'); $('resBank').textContent = this.app.save.coins.toLocaleString();
        this.xpT = setTimeout(run, rw ? 900 : seg.length > 4 ? 260 : 380);
      };
      this.xpRaf = requestAnimationFrame(tick);
    };
    this.xpT = setTimeout(run, 700);
  }
}
