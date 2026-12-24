// Talking. A conversation is a chain of lines (story.js); each line has a speaker and some text, and may
// offer Sprig a few answers. The text types itself out; E, Space or a click shows it all or goes on; the
// answers are picked with 1-4 (or W/S and E, or the mouse wheel and a click). While two beans talk the
// camera moves in over Sprig's shoulder, black bars slide in at the top and bottom, and both look at
// each other. A line can also do something (start or move on a quest, give an item, open a shop).
import { THREE, clamp, damp } from '../core/engine.js';
import { LINES, TALK, NAMES } from './story.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
// *word* = emphasis, {amber} = a number from the game
function markup(s) { return esc(s).replace(/\*(.+?)\*/g, '<b>$1</b>'); }

export class Dialogue {
  constructor(app) {
    this.app = app; this.on = false; this.el = $('dlg'); this.bars = $('bars');
    this.nameEl = this.el.querySelector('.dname'); this.titleEl = this.el.querySelector('.dtitle'); this.textEl = this.el.querySelector('.dtext');
    this.choiceEl = this.el.querySelector('.dchoices'); this.nextEl = this.el.querySelector('.dnext');
    this.camPos = new THREE.Vector3(); this.camLook = new THREE.Vector3();
  }
  // start talking to a villager (or to anyone with an id and a position: a shrine, a sign)
  open(who, start) {
    const id = start || (TALK[who.id] && TALK[who.id](this.app.game || this.app));
    if (!id || !LINES[id]) return false;
    this.who = who; this.on = true; this.app.state = 'talk'; who.talking = true;
    this.el.classList.add('on'); this.bars.classList.add('on');
    this.app.hud.prompt(null);
    // the camera: a little behind Sprig and off to one side, so both faces are in the picture
    const app = this.app, P = app.player.pos, W = who.pos, dx = W.x - P.x, dz = W.z - P.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    app.player.yaw = Math.atan2(dx, dz); app.player.vel && app.player.vel.set(0, app.player.vel.y, 0);
    const sx = -uz, sz = ux, c0 = app.camera.position, pref = Math.sign((c0.x - P.x) * sx + (c0.z - P.z) * sz) || 1;
    const spot = (sg) => new THREE.Vector3(P.x - ux * 1.5 + sx * sg * 2.3, P.y + 1.75, P.z - uz * 1.5 + sz * sg * 2.3);
    const free = (v) => { const cols = app.era.cols, L = cols.near(v.x, v.z, []); const E = app.era; if (v.y < (E.camFloor ? E.camFloor(v.x, v.y, v.z) : E.groundAt(v.x, v.z)) + 0.4) return false; for (const c of L) if (!c.npc && cols.push(c, v.x, v.z, 0.35, v.y - 0.6, v.y + 0.4)) return false; return true; };
    let cp = spot(pref); if (!free(cp)) { const other = spot(-pref); if (free(other)) cp = other; else cp.set(P.x - ux * 1.8, P.y + 1.9, P.z - uz * 1.8); }
    this.camPos.copy(cp);
    this.camLook.set(P.x + ux * d * 0.6, P.y + 0.4, P.z + uz * d * 0.6);   // looking a little low puts both faces in the top half, above the text box
    // (who.cam: where to look from, where to look, and how wide the picture is)
    this.fov0 = app.camera.fov; this.camFov = 0; if (who.cam) { const [cp2, cl2, fov] = who.cam(app); this.camPos.copy(cp2); this.camLook.copy(cl2); this.camFov = fov || 0; }
    const E = app.era, cq = this.camPos, gy = (E.camFloor ? E.camFloor(cq.x, cq.y, cq.z) : E.groundAt(cq.x, cq.z)) + 0.6; if (cq.y < gy) cq.y = gy;
    app.hud.root.classList.add('talking');
    this.camFrom = this.app.camera.position.clone(); this.camFromLook = this.app.camera.position.clone().add(this.app.camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(8)); this.camK = 0;
    this.show(id);
    return true;
  }
  show(id) {
    const L = LINES[id], g = this.app;
    if (!L) return this.close();
    if (L.if && !L.if(g)) return this.show(L.else);
    this.line = L; this.id = id;
    if (L.do) L.do(g, this.who);
    const sp = L.s === 'me' ? 'sprig' : (L.s || this.who.id), N = NAMES[sp] || { name: this.who.name || sp };
    this.nameEl.textContent = N.name; this.titleEl.textContent = N.title || '';
    this.el.classList.toggle('me', sp === 'sprig');
    this.el.style.setProperty('--dc', N.color || '#ffd66b');
    const text = typeof L.t === 'function' ? L.t(g) : L.t;
    this.text = text; this.full = markup(text); this.plain = text.replace(/\*/g, ''); this.shown = 0; this.typing = true;
    this.textEl.innerHTML = '';
    this.choices = (L.c || []).filter(c => !c.if || c.if(g)); this.sel = 0;
    this.choiceEl.innerHTML = ''; this.choiceEl.classList.remove('on'); this.nextEl.classList.remove('on');
    if (this.app.bus) this.app.bus.emit('talkLine', { who: sp }); this.room();
  }
  // (little messages stand above the box, however tall its answers make it)
  room() { const r = this.app.hud.root; if (r.style) r.style.setProperty('--dlgH', (this.el.offsetHeight || 146) + 'px'); }
  finishTyping() {
    this.typing = false; this.textEl.innerHTML = this.full;
    if (this.choices.length) {
      this.choiceEl.innerHTML = this.choices.map((c, i) => `<div class="dch${i === this.sel ? ' sel' : ''}" data-i="${i}"><kbd>${i + 1}</kbd><span>${markup(typeof c.t === 'function' ? c.t(this.app) : c.t)}</span></div>`).join('');
      this.choiceEl.classList.add('on');
      for (const el of this.choiceEl.children) { el.onmouseenter = () => this.select(+el.dataset.i); el.onclick = () => this.pick(+el.dataset.i); }
    } else this.nextEl.classList.add('on');
    this.room();
  }
  select(i) { this.sel = (i + this.choices.length) % this.choices.length; [...this.choiceEl.children].forEach((el, j) => el.classList.toggle('sel', j === this.sel)); }
  pick(i) {
    const c = this.choices[i]; if (!c) return;
    this.app.bus && this.app.bus.emit('uiClick');
    if (c.do) c.do(this.app, this.who);
    if (c.n) this.show(c.n); else this.close();
  }
  next() {
    if (this.typing) { this.finishTyping(); return; }
    if (this.choices.length) { this.pick(this.sel); return; }
    if (this.line.n) this.show(this.line.n); else this.close();
  }
  close() {
    if (!this.on) return;
    this.on = false; this.el.classList.remove('on'); this.bars.classList.remove('on'); this.app.hud.root.classList.remove('talking');
    if (this.who) this.who.talking = false;
    if (this.line && this.line.after) this.line.after(this.app, this.who);
    this.app.state = 'play';
    this.app.cam.snap(this.app.player.pos, this.app.player.yaw + Math.PI);
    this.who = null;
  }
  update(dt) {
    if (!this.on) return;
    const I = this.app.input;
    // type the text out (about 55 letters a second)
    if (this.typing) {
      this.shown += dt * 55;
      const n = Math.floor(this.shown);
      if (n >= this.plain.length) this.finishTyping();
      else if (n !== this._n) { this._n = n; this.textEl.innerHTML = markup(cut(this.text, n)) + '<span class="caret"></span>'; if (n % 3 === 0 && this.app.bus) this.app.bus.emit('blip', { who: this.line.s || (this.who && this.who.id) }); }
    }
    if (I.pressed('KeyE') || I.pressed('Space') || I.pressed('Enter') || I.mhit[0]) this.next();
    else if (!this.typing && this.choices.length) {
      for (let i = 0; i < Math.min(4, this.choices.length); i++) if (I.pressed('Digit' + (i + 1))) { this.pick(i); return; }
      if (I.pressed('KeyW') || I.pressed('ArrowUp') || I.wheel < 0) this.select(this.sel - 1);
      if (I.pressed('KeyS') || I.pressed('ArrowDown') || I.wheel > 0) this.select(this.sel + 1);
    }
    if (I.pressed('Escape') && !(this.line && this.line.noSkip)) this.close();
    // the keys pressed this frame were for the conversation (so E does not start it again, Space does not jump)
    I.hit.clear(); I.mhit = [false, false, false]; I.wheel = 0;
    // the camera glides in
    if (!this.on) return;
    this.camK = Math.min(1, this.camK + dt * 1.6);
    const k = this.camK * this.camK * (3 - 2 * this.camK), c = this.app.camera;
    c.position.lerpVectors(this.camFrom, this.camPos, k);
    const look = new THREE.Vector3().lerpVectors(this.camFromLook, this.camLook, k);
    c.lookAt(look); if (this.camFov) { c.fov = this.fov0 + (this.camFov - this.fov0) * k; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
}
// the first n visible letters of a text with *marks* (the marks do not count)
function cut(s, n) {
  let out = '', k = 0, open = false;
  for (const ch of s) { if (ch === '*') { out += ch; open = !open; continue; } if (k >= n) break; out += ch; k++; }
  if (open) out += '*';
  return out;
}
