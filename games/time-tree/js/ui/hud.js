// The heads-up display: health and stamina (bottom left), the weapons, the special move and Dew Tonics (bottom right),
// the era, year and region (top left), Amber (top right), the quest being followed, little messages
// ("+1 Gloom Dust"), the button prompt for talking and picking things up, the boss's health bar, a red
// edge when hurt and a green shimmer during a Time Slip. It stays small and out of the way.
import { clamp, damp } from '../core/engine.js';
import { ICON } from './icons.js';
import { QICON } from './qicons.js';
import { armPic } from './photo.js';
import { ARMS, ELEMENTS } from '../game/arms.js';
import { ITEMS } from '../game/items.js';

const $ = id => document.getElementById(id);
export class HUD {
  constructor(game) {
    this.g = game; this.root = $('hud');
    this.root.innerHTML = `
      <div class="hud-tl"><div class="eraTag"><b id="hEra"></b><span id="hYear"></span></div><div class="region" id="hRegion"></div></div>
      <div class="hud-tr"><div class="amberBox seedBox hidden" id="hSeedBox" title="Timeseeds">${ICON.seed}<b id="hSeeds">0</b></div><div class="amberBox" id="hAmberBox">${ICON.amber}<b id="hAmber">0</b></div><div class="keyHints"><span><kbd>M</kbd>Map</span><span><kbd>J</kbd>Quests</span><span><kbd>I</kbd>Bag</span><span><kbd>T</kbd>Weapons</span></div></div>
      <div class="hud-bl">
        <div class="ridePanel hidden" id="hRide"><div class="rIcon" id="hRideI">${ICON.stag}</div><div class="rInfo"><b id="hRideN">Glimmerhorn</b><div class="spBar"><i id="hSpirit"></i></div><span id="hRideH">Shift gallop · Space leap · LMB Antler Sweep · E climb down</span></div></div>
        <div class="hpRow"><div class="heart">${ICON.heart}</div><div class="hpBar"><i class="lag" id="hHpLag"></i><i class="fill" id="hHp"></i><span id="hHpT">100</span></div></div>
        <div class="stRow" id="hStRow"><div class="stBar"><i class="fill" id="hSt"></i></div></div>
      </div>
      <div class="hud-br">
        <div class="weaponTag" id="hArms"><div class="wTxt"><b id="hWeap"></b><span>LMB combo · hold RMB to charge</span></div><div class="wSlots" id="hSlots"></div></div>
        <div class="skills">
          <div class="skill byte hidden" id="hB" title="Ask Byte">${ICON.byte}<kbd>B</kbd></div>
          <div class="skill steed hidden" id="hH" title="Call your steed">${ICON.stag}<kbd>H</kbd></div>
          <div class="steedRow hidden" id="hSteeds"></div>
          <div class="skill car hidden" id="hC" title="Call the Lark">${ICON.car}<kbd>C</kbd></div>
          <div class="skill" id="hR">${ICON.drop}<span class="cnt" id="hRn">0</span><kbd>R</kbd></div>
          <div class="skill big" id="hQ"><span class="qi" id="hQi">${ICON.roots}</span><i class="cd" id="hQcd"></i><span class="cdn" id="hQn"></span><kbd>Q</kbd></div>
        </div>
      </div>
      <div class="track hidden" id="hTrack"><div class="tTitle" id="hTrackT"></div><div class="tStep" id="hTrackS"></div></div>
      <div class="toasts" id="hToasts"></div>
      <div class="prompt hidden" id="hPrompt"><kbd>E</kbd><span></span></div>
      <div class="qMark hidden" id="hMark"><i></i><em></em><span></span></div>
      <div class="qMark pin hidden" id="hPin"><i></i><span></span></div>
      <div class="qBanner" id="hQB"><small></small><b></b><span></span></div>
      <div class="bossBar hidden" id="hBoss"><b id="hBossN"></b><div class="bb"><i class="lag" id="hBossLag"></i><i class="fill" id="hBossHp"></i></div><span id="hBossT"></span></div>
      <div class="vig" id="hSlip"></div><div class="vig" id="hHurt"></div>`;
    this.hpLag = 1; this.stShow = 0; this.amberShown = 0; this.bossLag = 1; this.hurt = 0;
    this.toastQ = [];
    const bus = game.bus;
    bus.on('hurt', () => { this.hurt = 1; });
    bus.on('amber', ({ n }) => { this.pop($('hAmberBox')); });
    bus.on('notReady', (e) => this.pop($(e && e.kind === 'slot' ? 'hSlots' : 'hQ'), 'shake'));
    bus.on('weaponSwitch', () => { this.arms(); this.pop($('hArms')); });
  }
  show(on) { this.root.classList.toggle('hidden', !on); }
  // the three weapons in reach, the one in hand, and its special move
  arms() {
    const S = this.g.prog, id = S.weapon, A = ARMS[id] || ARMS.sproutblade, sig = (S.slots || []).join() + '|' + id; if (sig === this.armSig) return; this.armSig = sig;
    $('hWeap').textContent = A.name; $('hWeap').style.color = ELEMENTS[A.element].color; $('hQi').innerHTML = QICON[id] || ICON.roots; $('hQ').title = A.q.name; $('hQ').style.setProperty('--e', ELEMENTS[A.element].color);
    const L = S.slots || [id], many = L.filter(Boolean).length > 1;
    $('hSlots').innerHTML = L.map((w, i) => w ? `<div class="wSlot ${w === id ? 'on' : ''}" style="--e:${ELEMENTS[ARMS[w].element].color}"><img src="${armPic(w)}" alt="">${many ? `<kbd>${i + 1}</kbd>` : ''}</div>` : many ? '<div class="wSlot none"></div>' : '').join('');
  }
  pop(el, cls = 'pop') { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  toast(html, color) {
    const box = $('hToasts'), el = document.createElement('div'); el.className = 'toast'; el.innerHTML = html; if (color) el.style.setProperty('--c', color);
    const ms = Math.max(2600, 900 + el.textContent.length * 55);      // (long ones need more time to read)
    box.appendChild(el); setTimeout(() => el.classList.add('out'), ms); setTimeout(() => el.remove(), ms + 600);
    while (box.children.length > 5) box.firstChild.remove();
  }
  item(id, n = 1) { const I = ITEMS[id]; if (!I) return; this.toast(`<b>+${n}</b> ${I.name}`, I.color); }
  // everybody who would come, in a row over the H button (game/forest_rides.js); L: null puts the row away
  steeds(L, i) {
    const el = $('hSteeds'); el.classList.toggle('hidden', !L); if (!L) return;
    el.innerHTML = L.map((a, k) => `<div class="skill steed ${a.icon} ${k === i ? 'sel' : ''}">${ICON[a.icon]}<kbd>${k + 1}</kbd></div>`).join('') + `<span><b>${L[i].name}</b>let go to call</span>`;
  }
  setEra(era) { $('hEra').textContent = era.name; $('hYear').textContent = era.year; }
  setRegion(name) { const el = $('hRegion'); if (el.textContent !== name) { el.textContent = name; this.pop(el, 'fadein'); } }
  setTrack(title, step, kind) {
    const t = $('hTrack'); if (!title) { t.classList.add('hidden'); return; } t.classList.remove('hidden'); t.classList.toggle('side', kind === 'side'); t.classList.toggle('thread', kind === 'thread');
    if ($('hTrackT').textContent !== title || $('hTrackS').innerHTML !== step) { $('hTrackT').textContent = title; $('hTrackS').innerHTML = step; this.pop(t, 'fadein'); }
  }
  // the button to press for something close by ("E  Talk to Marigold")
  prompt(html, key = 'E') { const p = $('hPrompt'); if (!html) { p.classList.add('hidden'); this._prompt = null; return; } p.classList.remove('hidden'); p.classList.toggle('info', !key); if (this._prompt !== html) { this._prompt = html; p.lastChild.innerHTML = html; p.firstChild.textContent = key || ''; } }
  // a big line across the top: NEW QUEST / QUEST COMPLETE
  questBanner(kind, title, sub = '') {
    // a region name on screen right now gives way and comes back afterwards
    this.qbUntil = performance.now() + 4200;
    const rb = $('banner'); if (rb && rb.classList.contains('on') && this.g._bannerNow) { rb.classList.remove('on'); this.g.banner(...this.g._bannerNow); }
    const el = $('hQB'); el.querySelector('small').textContent = kind; el.querySelector('b').textContent = title; el.querySelector('span').textContent = sub;
    const fin = /COMPLETE|DONE|TIED/.test(kind); el.classList.toggle('done', fin); el.classList.toggle('thread', /THREAD/.test(kind)); this.pop(el, 'show'); this.g.bus.emit(fin ? 'questFanfare' : 'questChime');
  }
  // the marker over where the quest wants you to go (and the pin dropped on the map)
  // (t[3]: a step on the way there, in words: 'Bridge', 'Rising air' …; game/sky_guide.js)
  marker(t, cam) {
    const el = $('hMark'), w = (t && t[3]) || ''; if (w !== this.wayText) { this.wayText = w; el.children[1].textContent = w; el.classList.toggle('way', !!w); }
    this.mark(el, t, cam, w ? 0 : 4); this.mark($('hPin'), this.g.prog.pin, cam, 12);
  }
  mark(el, t, cam, near = 4) {
    if (!t || this.g.state !== 'play') { el.classList.add('hidden'); return; }
    const P = this.g.player.pos, d = Math.hypot(t[0] - P.x, t[1] - P.z, t[3] ? t[2] - P.y : 0);
    if (d < near) { el.classList.add('hidden'); return; }
    const y = t[2] ?? (this.g.era.groundAt(t[0], t[1]) + 2.5);
    const q = this._q || (this._q = new cam.position.constructor()); q.set(t[0], y, t[1]).project(cam);
    // (in pixels from the middle; when the place is out of view the marker waits at the edge, but never on top of the
    // health bar and the skills at the bottom or the names at the top)
    const W = innerWidth / 2, H = innerHeight / 2, back = q.z > 1, sx = Math.max(60, W - 50), top = Math.max(50, H - 96), bot = Math.max(50, H - 178); let x = q.x * W, y2 = -q.y * H;
    if (back) { x = -x; y2 = -y2; }   // behind the camera
    const k = Math.max(Math.abs(x) / sx, y2 < 0 ? -y2 / top : y2 / bot), edge = back || k > 1;
    if (edge) { x /= k || 1; y2 /= k || 1; if (back) { x = clamp(x, -sx, sx); y2 = bot; } }
    el.classList.remove('hidden'); el.classList.toggle('edge', edge);
    el.style.transform = `translate(${(x + W).toFixed(1)}px, ${(y2 + H).toFixed(1)}px) translate(-50%, -50%)`;
    el.lastChild.textContent = d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km';
  }
  boss(b) {
    const el = $('hBoss');
    if (!b) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden'); if (this.bossCol !== (b.color || '')) { this.bossCol = b.color || ''; el.style.setProperty('--bc', this.bossCol || '#a54bea'); el.classList.toggle('own', !!this.bossCol); } $('hBossN').textContent = b.name; $('hBossT').textContent = b.title || '';
    const f = clamp(b.hp / b.maxHp, 0, 1); this.bossLag = Math.max(f, damp(this.bossLag, f, 2, 1 / 60));
    $('hBossHp').style.width = (f * 100).toFixed(2) + '%'; $('hBossLag').style.width = (this.bossLag * 100).toFixed(2) + '%';
  }
  update(dt) {
    const g = this.g, P = g.player, S = g.prog;
    const ns = S.items.timeseed || 0; if (ns !== this.seedsShown) { const was = this.seedsShown; this.seedsShown = ns; $('hSeeds').textContent = ns; $('hSeedBox').classList.toggle('hidden', ns <= 0); if (was !== undefined && ns > was) this.pop($('hSeedBox')); }
    const f = clamp(P.hp / P.maxHp, 0, 1);
    this.hpLag = Math.max(f, damp(this.hpLag, f, 2.5, dt));
    $('hHp').style.width = (f * 100).toFixed(2) + '%'; $('hHpLag').style.width = (this.hpLag * 100).toFixed(2) + '%';
    $('hHpT').textContent = Math.ceil(P.hp) + ' / ' + P.maxHp;
    $('hHp').classList.toggle('low', f < 0.3);
    const s = clamp(P.st / P.maxSt, 0, 1);
    this.stShow = s < 0.999 ? 1 : Math.max(0, this.stShow - dt * 0.8);
    $('hSt').style.width = (s * 100).toFixed(2) + '%'; $('hStRow').style.opacity = Math.min(1, this.stShow * 2).toFixed(2); $('hSt').classList.toggle('tired', P.tired > 0);
    // Amber counts up
    if (this.amberShown !== S.amber) { this.amberShown += Math.sign(S.amber - this.amberShown) * Math.max(1, Math.ceil(Math.abs(S.amber - this.amberShown) * dt * 8)); if (Math.abs(this.amberShown - S.amber) < 1) this.amberShown = S.amber; $('hAmber').textContent = Math.round(this.amberShown); }
    // the weapons, the special move's waiting time, Dew Tonics
    this.arms(); const C = g.combat, cd = C.cd.special / C.specialMax;
    $('hQcd').style.background = cd > 0 ? `conic-gradient(rgba(8, 14, 30, .78) ${(cd * 360).toFixed(1)}deg, transparent 0)` : 'none';
    $('hQn').textContent = cd > 0 ? Math.ceil(C.cd.special) : '';
    $('hQ').classList.toggle('ready', cd <= 0); $('hQ').classList.toggle('locked', C.locked);
    // the steed: the call button (H), and the riding panel with his Spirit while on his back
    const Rd = g.riding;
    if (Rd) {
      const can = Rd.ready && !P.ride; if (can !== this.hShown) { this.hShown = can; $('hH').classList.toggle('hidden', !can); }
      const cc = !!Rd.carReady && !P.ride; if (cc !== this.cShown) { this.cShown = cc; $('hC').classList.toggle('hidden', !cc); }
      const on = !!P.ride; if (on !== this.rideShown) { this.rideShown = on; $('hRide').classList.toggle('hidden', !on); $('hStRow').classList.toggle('hidden', on); this.root.classList.toggle('riding', on); }
      // (H: the stag, or Sparrow the hoverboard in Neon City; the panel shows whatever Sprig rides now)
      const ic = Rd.icon || 'stag';
      if (ic !== this.hIcon) { this.hIcon = ic; $('hH').innerHTML = (ICON[ic] || ICON.stag) + '<kbd>H</kbd>'; $('hH').title = Rd.calls ? 'Call ' + (Rd.name || '') : ic === 'stag' ? 'Call your steed' : 'Ride ' + (Rd.name || ''); $('hH').classList.toggle('board', ic === 'board'); $('hH').classList.toggle('dragon', ic === 'dragon'); $('hH').classList.toggle('beetle', ic === 'beetle'); }
      const Ri = P.ride || Rd, pi = Ri.icon || 'stag';
      if (on && pi !== this.pIcon) { this.pIcon = pi; $('hRideI').innerHTML = ICON[pi] || ICON.stag; $('hRide').classList.toggle('board', pi === 'board'); $('hRide').classList.toggle('car', pi === 'car'); $('hRide').classList.toggle('dragon', pi === 'dragon'); $('hRide').classList.toggle('beetle', pi === 'beetle'); }
      if (on) { const nm = Ri.name || 'Glimmerhorn', hp = Ri.help || 'Shift gallop · Space leap · LMB Antler Sweep · E climb down'; if (nm !== this.rideN || hp !== this.rideHp) { this.rideN = nm; this.rideHp = hp; $('hRideN').textContent = nm; $('hRideH').textContent = hp; } }
      if (on && (Ri.bar !== undefined || Ri.D)) { const b = Ri.bar !== undefined ? Ri.bar : Ri.spirit / Ri.D.spirit; $('hSpirit').style.width = (clamp(b, 0, 1) * 100).toFixed(1) + '%'; $('hSpirit').classList.toggle('tired', Ri.tired !== undefined ? Ri.tired : Ri.winded > 0); }
    }
    $('hRn').textContent = S.items.dew || 0; $('hR').classList.toggle('empty', !(S.items.dew > 0));
    // Byte, when it goes along: its button glows while it can hear a Viridian Cell
    const B = g.town && g.town.byte, bOn = !!(B && B.mode === 'follow');
    if (bOn !== this.bShown) { this.bShown = bOn; $('hB').classList.toggle('hidden', !bOn); }
    if (bOn) { const nc = B.nearestCell(), hear = !!(nc && nc.d < 160); if (hear !== this.bHear) { this.bHear = hear; $('hB').classList.toggle('ready', hear); } }
    // edges of the screen
    this.hurt = Math.max(0, this.hurt - dt * 1.8);
    $('hHurt').style.opacity = Math.max(this.hurt * 0.9, f < 0.3 ? (0.25 + Math.sin(g.t * 5) * 0.12) : 0).toFixed(3);
    $('hSlip').style.opacity = (1 - C.slow) / 0.7 * 0.95;
  }
}
