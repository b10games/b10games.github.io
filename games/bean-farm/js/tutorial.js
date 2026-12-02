// The first-time tutorial: ten short, friendly steps that play inside the real game. Old Pinto guides
// you with a little card at the top; the thing to use glows (a bouncing arrow in the world, a pulsing
// ring around a button, glowing plots in the field, an arrow at the screen edge when it is off-screen).
// Texts and pictures switch between keyboard/mouse and touch. SKIP at any time; replay from Settings.
import { THREE, T, fxLayer, bus, clamp } from './engine.js';
import { CROPS, ITEMS } from './data.js';
import { tileCenter } from './farm.js';
import { FARM, FIELD0 } from './world.js';
import { sfx } from './audio.js';

const $ = (s, r = document) => r.querySelector(s);
const hl = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(/\*(.+?)\*/g, '<em>$1</em>');

export class Tutorial {
  constructor(G) {
    this.G = G; this.active = false; this.i = 0; this.touch = !!G.input.touch; this.t = 0;
    this.cnt = { plant: 0, buy: 0, harvest: 0, sell: 0, tool: 0 };
    bus.on('plant', d => this.cnt.plant += d.n || 1); bus.on('buy', d => this.cnt.buy += d.n || 1);
    bus.on('harvest', d => this.cnt.harvest += d.n || 1); bus.on('sell', d => this.cnt.sell += d.n || 1);
    bus.on('tool', d => { if (d.i === 2) this.cnt.tool++; });
    addEventListener('keydown', e => { if (this.touch && !['Escape'].includes(e.code)) { this.touch = false; this.render(); } if (this.active && e.code === 'Enter' && this.step && this.step.next) { e.preventDefault(); this.advance(); } });
    addEventListener('touchstart', () => { if (!this.touch) { this.touch = true; this.render(); } }, { passive: true });
    // the card
    const el = this.el = document.createElement('div'); el.id = 'tut';
    el.innerHTML = `<div class="tut-top"><div class="tut-av"></div><div class="tut-who">OLD PINTO <span class="tut-step"></span></div><div class="tut-dots"></div><button class="tut-skip">SKIP ⏭</button></div>
      <div class="tut-main"><div class="tut-art"></div><div class="tut-txt"><div class="tut-title"></div><div class="tut-text"></div><div class="tut-prog"></div></div></div>
      <div class="tut-btns"><button class="tut-next"></button></div>`;
    $('#ui').append(el);
    el.querySelector('.tut-skip').addEventListener('click', () => this.skip());
    el.querySelector('.tut-next').addEventListener('click', () => this.advance());
    for (const id of ['tut-hl', 'tut-point', 'tut-edge']) { const d = document.createElement('div'); d.id = id; $('#ui').append(d); }
    $('#tut-point').innerHTML = '<div><svg viewBox="0 0 40 44"><path d="M13 2h14v18h10L20 42 3 20h10z" fill="#ffe14d" stroke="#1b2233" stroke-width="4" stroke-linejoin="round"/></svg></div>'; $('#tut-edge').innerHTML = '<div>➜</div>';
    // markers in the world
    const arrow = this.arrow = new THREE.Group(), gold = T('#ffd23a');
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.75, 16), gold); head.rotation.x = Math.PI; arrow.add(head);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.7, 12), gold); shaft.position.y = 0.7; arrow.add(shaft);
    arrow.visible = false; G.scene.add(arrow);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.2, 40), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.85 }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.visible = false; fxLayer(this.ring); G.scene.add(this.ring);
    const sq = new THREE.Shape(); sq.moveTo(-0.7, -0.7); sq.lineTo(0.7, -0.7); sq.lineTo(0.7, 0.7); sq.lineTo(-0.7, 0.7); sq.closePath();
    const hole = new THREE.Path(); hole.moveTo(-0.55, -0.55); hole.lineTo(-0.55, 0.55); hole.lineTo(0.55, 0.55); hole.lineTo(0.55, -0.55); hole.closePath(); sq.holes.push(hole);
    const sqGeo = new THREE.ShapeGeometry(sq); sqGeo.rotateX(-Math.PI / 2);
    const fill = new THREE.PlaneGeometry(1.3, 1.3); fill.rotateX(-Math.PI / 2);
    this.tileMat = new THREE.MeshBasicMaterial({ color: 0xffe14d, transparent: true, opacity: 0.95 });
    this.fillMat = new THREE.MeshBasicMaterial({ color: 0xfff3a0, transparent: true, opacity: 0.25 });
    this.tileMarks = [0, 1, 2].map(() => { const g = new THREE.Group(); g.add(new THREE.Mesh(sqGeo, this.tileMat), new THREE.Mesh(fill, this.fillMat)); g.visible = false; fxLayer(g); g.renderOrder = 4; G.scene.add(g); return g; });
    this.tmp = new THREE.Vector3();
    this.steps = this.makeSteps();
  }

  // ---------- the steps ----------
  makeSteps() {
    const G = this.G, S = G.S, P = G.player, tu = this;
    const k = (kb, touch) => () => tu.touch ? touch : kb;
    const panelIs = w => G.ui.panel && G.ui.panel.title.includes(w);
    return [
      { id: 'welcome', title: 'Welcome to Bean Farm!', text: () => 'This little bean is *you*! This cozy farm is all yours. Let\'s learn the basics together. It only takes a minute!', art: () => `<div class="art-face"><img src="${$('#face').toDataURL()}"></div><div class="art-wave">👋</div>`, next: 'Let\'s go!',
        enter() { G.cam.frame(P.pos.x, P.pos.z + 0.01, 11); P.bean.play('wave'); }, leave() { G.cam.unframe(); }, target: () => ({ world: P.pos, h: 3.0, ring: true, noArrow: true }) },
      { id: 'move', title: 'Walk around', text: k('*Click on the grass* and your bean walks there. You can also use *W A S D*.', '*Tap on the grass* and your bean walks there. You can also use the *joystick*.'),
        art: () => tu.touch ? '<div class="art-grass"></div><div class="art-finger tap">👆</div>' : '<div class="art-grass"></div><div class="art-mouse">🖱️</div>',
        enter() { this.dist = 0; this.last = P.pos.clone(); },
        tick() { this.dist += Math.hypot(P.pos.x - this.last.x, P.pos.z - this.last.z); this.last.copy(P.pos); return Math.min(1, this.dist / 8); },
        done() { return this.dist >= 8; }, target: () => null },
      { id: 'interact', title: () => tu.useMail ? 'Check your mail' : 'Say hello', text: () => tu.useMail ? (tu.touch ? '*Tap the blue mailbox* to read your mail.' : '*Click the blue mailbox* to read your mail.') : (tu.touch ? '*Tap me* (Old Pinto) to talk. You can tap on lots of things!' : '*Click on me* (Old Pinto) to talk. You can click on lots of things!'),
        art: () => tu.touch ? '<div class="art-face pinto"></div><div class="art-finger tap">👆</div>' : '<div class="art-face pinto"></div><div class="art-mouse">🖱️</div>',
        enter() { const v = G.npcs.get('pinto'); tu.useMail = false; this.opened = false; },
        done() {
          if (tu.useMail) { if (panelIs('Mailbox')) this.opened = true; return this.opened && !G.ui.panel; }
          if (G.talkingTo && G.talkingTo.id === 'pinto') this.opened = true; return this.opened && !G.ui.dlg;
        },
        target: () => tu.useMail ? { world: new THREE.Vector3(FARM.mailbox.x, 0, FARM.mailbox.z), h: 2.6, ring: true } : { world: G.npcs.get('pinto').pos, h: 2.9, ring: true } },
      { id: 'buy', title: 'Buy a seed', text: () => panelIs('BUY') ? (tu.cnt.buy > tu.buy0 ? 'You got it! Now close the shop with *✕*.' : 'Tap *Buy 1* next to the *Carrot*.') : (tu.touch ? 'Tap the blue *BUY* stand. That\'s where you buy seeds!' : 'Click the blue *BUY* stand. That\'s where you buy seeds!'),
        art: () => '<div class="art-stand blue">BUY</div><span class="emo art-veg">🥕</span>',
        enter() { tu.buy0 = tu.cnt.buy; if (S.coins < 10) { G.addCoins(20, true); G.ui.toast('🪙 Old Pinto gave you some coins!', 'good'); } },
        done() { return tu.cnt.buy > tu.buy0 && !G.ui.panel; },
        target() {
          if (panelIs('BUY')) return { dom: tu.cnt.buy > tu.buy0 ? '#panel .x' : '#panel .row .btn.blue' };
          return { world: new THREE.Vector3(FARM.buy.x, 0, FARM.buy.z - 1.6), h: 4.7, ring: true };
        } },
      { id: 'plant', title: 'Plant it!', text: k('*Click a glowing plot* on the brown field to plant your seed. Your bean walks there by itself!', '*Tap a glowing plot* on the brown field to plant your seed. Your bean walks there by itself!'),
        art: () => '<div class="art-soil"></div><div class="art-seed">🌰</div><div class="art-sprout">🌱</div>',
        enter() { tu.pickTiles(); tu.ensureSeeds(); },
        tick() { const n = tu.tiles.length; return n ? Math.min(1, tu.planted().length / Math.min(n, tu.seedCount)) : 1; },
        done() { return !tu.tiles.length || tu.planted().length >= Math.min(tu.tiles.length, tu.seedCount) || (!G.seedsOwned().length && tu.planted().length > 0); },
        target: () => ({ tiles: tu.tiles.filter(([i, j]) => !G.farm.plot(i, j)?.c) }) },
      { id: 'grow', title: 'Watch it grow', text: () => 'Crops grow *all by themselves*. No watering needed! I\'ll make yours grow super fast this time.',
        art: () => '<div class="art-soil"></div><div class="art-grow">🌱</div>',
        tick(dt) {
          const t = tu.planted(); let sum = 0;
          for (const [i, j] of t) { const p = G.farm.plot(i, j), C = CROPS[p.c]; if (p.g < C.grow) p.g = Math.min(C.grow, p.g + dt * C.grow / 4); sum += p.g / C.grow; }
          return t.length ? sum / t.length : 1;
        },
        done() { const t = tu.planted(); return t.every(([i, j]) => G.farm.ready(G.farm.plot(i, j))); }, target: () => ({ tiles: tu.planted() }) },
      { id: 'harvest', title: 'Harvest time!', text: k('When crops *sparkle* they are ready. *Click them* to pick them!', 'When crops *sparkle* they are ready. *Tap them* to pick them!'),
        art: () => '<div class="art-soil"></div><div class="art-pop emo">🥕</div><div class="art-spark">✨</div>',
        enter() { this.c0 = tu.cnt.harvest; this.need = Math.max(1, tu.planted().length); },
        tick(dt) { for (const [i, j] of tu.planted()) { const p = G.farm.plot(i, j), C = CROPS[p.c]; if (p.g < C.grow) p.g = Math.min(C.grow, p.g + dt * C.grow / 3); } return Math.min(1, (tu.cnt.harvest - this.c0) / this.need); },
        done() { return tu.cnt.harvest - this.c0 >= this.need || !tu.planted().length; }, target: () => ({ tiles: tu.planted().filter(([i, j]) => G.farm.ready(G.farm.plot(i, j))) }) },
      { id: 'sell', title: 'Sell your veggies', text: () => panelIs('SELL') ? (tu.cnt.sell > tu.sell0 ? 'Cha-ching! Close the stand with *✕*.' : 'Tap *Sell everything* to get coins!') : (tu.touch ? 'Tap the green *SELL* stand to sell your veggies.' : 'Click the green *SELL* stand to sell your veggies.'),
        art: () => '<div class="art-stand green">SELL</div><span class="art-coins"><b class="coin"></b><b class="coin"></b><b class="coin"></b></span>',
        enter() { tu.sell0 = tu.cnt.sell; if (!Object.keys(S.inv).some(id => ['crop', 'animal', 'forage'].includes(ITEMS[id]?.cat))) G.give('carrot', 3, true); },
        done() { return tu.cnt.sell > tu.sell0 && !G.ui.panel; },
        target() { if (panelIs('SELL')) return { dom: tu.cnt.sell > tu.sell0 ? '#panel .x' : '#panel .btn.big' }; return { world: new THREE.Vector3(FARM.sell.x, 0, FARM.sell.z - 1.6), h: 4.7, ring: true }; } },
      { id: 'bag', title: 'Your backpack', text: () => panelIs('Backpack') ? (tu.touch ? 'Everything you own lives here! Tap *✕* to close it.' : 'Everything you own lives here! Press *Tab* or click *✕* to close it.') : (tu.touch ? 'Tap the *🎒 backpack* button to open your backpack.' : 'Click the *🎒* button (or press *Tab*) to open your backpack.'),
        art: () => tu.touch ? '<div class="art-bagbtn">🎒</div><div class="art-finger tap">👆</div>' : '<div class="art-bagbtn">🎒</div><kbd class="kbig wide small">Tab</kbd>',
        enter() { this.opened = false; }, done() { if (panelIs('Backpack')) this.opened = true; return this.opened && !G.ui.panel; },
        target: () => panelIs('Backpack') ? { dom: '#panel .x' } : { dom: '#menubtns button[data-k="Tab"]' } },
      { id: 'done', title: 'You did it, farmer!', text: () => 'You\'re a real bean farmer now! 🌱 *Buy* seeds, *plant* them, *pick* them and *sell* them. Then explore, meet the villagers and find rare crops. *Have fun!*', art: () => '<div class="art-trophy">🏆</div><div class="art-conf">🎉</div>', next: 'Start farming!',
        enter() { const p = P.pos; G.fx.burst('confetti', p.x, p.y, p.z, 40); P.bean.play('celebrate'); sfx.levelup(); } }
    ];
  }
  // three free plots near the top of the field for the lesson
  pickTiles() {
    const G = this.G, F = G.farm, [w, h] = F.size, free = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = F.plot(i, j); if ((!p || !p.c) && !F.blockedBy(i, j)) { const c = tileCenter(i, j); free.push({ i, j, d: Math.hypot(c.x - 1, c.z + 7.2) }); } }
    free.sort((a, b) => a.d - b.d);
    this.tiles = free.slice(0, 3).map(f => [f.i, f.j]);
  }
  ensureSeeds() {
    const G = this.G;
    if (!G.seedsOwned().length) { G.give('carrot_seed', 3, true); G.ui.toast('🥕 Old Pinto gave you *3 Carrot seeds*!', 'good'); }
    const sel = G.S.sel && ITEMS[G.S.sel]?.seedOf ? G.S.sel : 'carrot_seed';
    G.select(G.count(sel) ? sel : G.seedsOwned()[0] + '_seed', true);
    this.seedCount = Math.max(1, G.seedsOwned().reduce((a, c) => a + G.count(c + '_seed'), 0));
  }
  planted() { return (this.tiles || []).filter(([i, j]) => this.G.farm.plot(i, j)?.c); }

  // ---------- flow ----------
  start() {
    const G = this.G;
    if (G.ui.panel) G.ui.close(); if (G.ui.dlg) G.ui.closeDialog();
    if (G.builder.ghost) G.builder.cancel();
    this.active = true; this.i = 0; this.tiles = [];
    this.savedEvT = G.events.t; G.events.t = 1e9;
    document.body.classList.add('tut'); this.el.style.display = '';
    if (!this.av) { this.av = G.faceCanvas({ variety: 'pinto', look: { hat: 'straw', scarf: 'red', boots: 'rain' }, mustache: true }); this.el.querySelector('.tut-av').append(this.av); }
    this.enter(0);
  }
  enter(i) {
    this.i = i; this.step = this.steps[i]; this.stepT = 0; this.flash = 0;
    if (this.step.enter) this.step.enter.call(this.step);
    this.el.classList.remove('pop'); void this.el.offsetWidth; this.el.classList.add('pop');
    this.render();
  }
  advance() {
    const st = this.step; if (!this.active) return;
    if (st.leave) st.leave.call(st);
    sfx.quest();
    if (this.i >= this.steps.length - 1) return this.finish();
    this.enter(this.i + 1);
  }
  complete() {
    // a tick, a sparkle, then the next step
    if (this.doneT) return;
    this.doneT = 0.9; this.el.classList.add('ok'); sfx.pop();
    const p = this.G.player.pos; this.G.fx.burst('sparkle', p.x, p.y + 1.5, p.z, 10);
  }
  skip() { this.finish(true); }
  finish(skipped) {
    const G = this.G, st = this.step;
    if (st && st.leave) st.leave.call(st);
    this.active = false; this.step = null; this.doneT = 0;
    document.body.classList.remove('tut'); this.el.classList.remove('on', 'ok', 'pop', 'low', 'compact'); this.el.style.display = 'none';
    this.hideMarks(); $('#tut-hl').classList.remove('on'); $('#tut-point').classList.remove('on'); $('#tut-edge').classList.remove('on');
    G.events.t = 40; G.S.flags.tutorial = 1; G.save(); G.cam.unframe();
    if (skipped) G.ui.toast('Tutorial skipped. You can replay it any time in *⚙️ Settings*.', 'info');
    else G.ui.banner('Happy farming!', 'Your quests are in the top-right corner. Press *J* for the quest journal.', 'good');
  }

  render() {
    if (!this.active || !this.step) return;
    const st = this.step, el = this.el, txt = v => typeof v === 'function' ? v.call(st) : v;
    el.classList.add('on'); el.classList.remove('ok');
    el.querySelector('.tut-step').textContent = `· Step ${this.i + 1} of ${this.steps.length}`;
    el.querySelector('.tut-dots').innerHTML = this.steps.map((s, k) => `<i class="${k < this.i ? 'd' : k === this.i ? 'c' : ''}"></i>`).join('');
    el.querySelector('.tut-title').textContent = txt(st.title);
    el.querySelector('.tut-text').innerHTML = hl(txt(st.text));
    el.querySelector('.tut-art').innerHTML = st.art ? st.art.call(st) : '';
    const pf = el.querySelector('.art-face.pinto'); if (pf && this.av) pf.innerHTML = `<img src="${this.av.toDataURL()}">`;
    const nb = el.querySelector('.tut-next'); nb.style.display = st.next ? '' : 'none'; nb.innerHTML = st.next ? hl(st.next) + (this.touch ? '' : ' <kbd>Enter</kbd>') : '';
    this.lastText = txt(st.text) + this.touch;
  }

  hideMarks() { this.arrow.visible = false; this.ring.visible = false; this.tileMarks.forEach(m => m.visible = false); }

  update(dt) {
    if (!this.active || !this.step) return;
    const G = this.G, st = this.step; this.t += dt; this.stepT += dt;
    // compact card while a menu or a conversation is open
    this.el.classList.toggle('compact', !!(G.ui.panel || G.ui.dlg));
    const t2 = (typeof st.text === 'function' ? st.text.call(st) : st.text) + this.touch;
    if (t2 !== this.lastText) this.render();
    let prog = st.tick ? st.tick.call(st, dt) : null;
    const pt = st.progressText ? st.progressText.call(st) : '';
    this.el.querySelector('.tut-prog').innerHTML = pt ? hl(pt) : prog !== null && prog !== undefined ? `<div class="bar"><i style="width:${Math.round(prog * 100)}%"></i></div>` : '';
    if (this.doneT) { this.doneT -= dt; if (this.doneT <= 0) { this.doneT = 0; this.advance(); } }
    else if (!st.next && st.done && this.stepT > 0.4 && st.done.call(st)) this.complete();
    // highlights
    this.hideMarks();
    const tg = st.target ? st.target.call(st) : null, hlEl = $('#tut-hl'), pEl = $('#tut-point'), edge = $('#tut-edge');
    let domOn = false, edgeOn = false;
    if (tg && tg.dom) {
      const e = $(tg.dom);
      if (e && e.offsetParent !== null) {
        const r = e.getBoundingClientRect(), pad = 8;
        if (r.width > 0) {
          domOn = true;
          hlEl.style.left = (r.left - pad) + 'px'; hlEl.style.top = (r.top - pad) + 'px'; hlEl.style.width = (r.width + pad * 2) + 'px'; hlEl.style.height = (r.height + pad * 2) + 'px';
          hlEl.style.borderRadius = getComputedStyle(e).borderRadius === '50%' ? '50%' : '18px';
          const below = r.top < innerHeight * 0.35;
          pEl.classList.toggle('up', below);
          pEl.style.left = (r.left + r.width / 2) + 'px'; pEl.style.top = (below ? r.bottom + pad + 4 : r.top - pad - 4) + 'px';
        }
      }
    }
    hlEl.classList.toggle('on', domOn); pEl.classList.toggle('on', domOn);
    if (tg && tg.world) {
      const w = tg.world, y = G.world.groundY(w.x, w.z);
      if (!tg.noArrow) { this.arrow.visible = true; this.arrow.position.set(w.x, y + tg.h + Math.abs(Math.sin(this.t * 4)) * 0.45, w.z); this.arrow.rotation.y += dt * 2; }
      if (tg.ring) { this.ring.visible = true; this.ring.position.set(w.x, y + 0.06, w.z); const s = 1 + Math.sin(this.t * 5) * 0.12; this.ring.scale.set(s, s, s); }
      edgeOn = this.pointEdge(w.x, y + 1, w.z, edge);
    }
    if (tg && tg.tiles && tg.tiles.length) {
      tg.tiles.slice(0, 3).forEach(([i, j], k) => { const c = tileCenter(i, j), m = this.tileMarks[k]; m.visible = true; m.position.set(c.x, 0.22 + Math.abs(Math.sin(this.t * 4 + k)) * 0.08, c.z); });
      this.tileMat.opacity = 0.7 + Math.sin(this.t * 6) * 0.3;
      const [i, j] = tg.tiles[0], c = tileCenter(i, j);
      if (!G.ui.panel) { this.arrow.visible = true; this.arrow.position.set(c.x, 2.3 + Math.abs(Math.sin(this.t * 4)) * 0.4, c.z); this.arrow.rotation.y += dt * 2; }
      if (!domOn) edgeOn = this.pointEdge(c.x, 0.5, c.z, edge);
    }
    edge.classList.toggle('on', edgeOn && !G.ui.panel && !G.ui.dlg);
    // never cover the thing to tap: move the card to the other end of the screen when it would
    let spot = null;
    if (domOn) { const r = hlEl.getBoundingClientRect(); spot = { l: r.left, t: r.top, r: r.right, b: r.bottom }; }
    else if (tg && (tg.world || (tg.tiles && tg.tiles.length))) {
      const w = tg.world || (() => { const c = tileCenter(...tg.tiles[0]); return { x: c.x, z: c.z }; })(), y = G.world.groundY(w.x, w.z);
      const a = this.tmp.set(w.x, y + (tg.h || 1.5), w.z).project(G.camera), b = new THREE.Vector3(w.x, y, w.z).project(G.camera);
      const ax = (a.x + 1) / 2 * innerWidth, ay = (1 - a.y) / 2 * innerHeight, by = (1 - b.y) / 2 * innerHeight;
      spot = { l: ax - 90, r: ax + 90, t: Math.min(ay, by) - 40, b: Math.max(ay, by) + 40 };
    }
    this.moveT = (this.moveT || 0) - dt;
    if (spot && !this.doneT && this.moveT <= 0) {
      const c = this.el.getBoundingClientRect(), hit = !(spot.r < c.left || spot.l > c.right || spot.b < c.top || spot.t > c.bottom);
      if (hit) { this.el.classList.toggle('low'); this.moveT = 1.2; }
    }
    if (!spot && this.el.classList.contains('low') && this.moveT <= 0) this.el.classList.remove('low');
    if (edgeOn && !G.ui.panel && !G.ui.dlg && !this.doneT) this.el.querySelector('.tut-prog').innerHTML = '<span class="follow">➜ Follow the yellow arrow!</span>';
  }
  // an arrow on the screen edge pointing at something that is off-screen
  pointEdge(x, y, z, el) {
    const v = this.tmp.set(x, y, z).project(this.G.camera);
    const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight, m = 60;
    const inside = v.z < 1 && sx > m && sx < innerWidth - m && sy > m && sy < innerHeight - m;
    if (inside) return false;
    let dx = sx - innerWidth / 2, dy = sy - innerHeight / 2; if (v.z >= 1) { dx = -dx; dy = -dy; }
    const k = Math.min((innerWidth / 2 - m) / Math.abs(dx || 1e-3), (innerHeight / 2 - m) / Math.abs(dy || 1e-3));
    el.style.left = (innerWidth / 2 + dx * k) + 'px'; el.style.top = (innerHeight / 2 + dy * k) + 'px';
    el.firstChild.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
    return true;
  }
}
