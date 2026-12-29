// Keyboard, mouse and gamepad as actions. press(a) is true once for every push (kept for a moment, so that a push a little too early still counts).
import { clamp } from './util.js';
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'dodge', ShiftRight: 'dodge', Space: 'jump', KeyQ: 'sig', KeyR: 'ult', KeyE: 'use', Tab: 'build', KeyB: 'emote', Digit1: 'one', Digit2: 'two', Digit3: 'three', Numpad1: 'one', Numpad2: 'two', Numpad3: 'three', KeyF: 'ping' };
const PAD = { 0: 'jump', 1: 'dodge', 2: 'attack', 3: 'power', 4: 'sig', 5: 'ult', 7: 'attack', 6: 'power', 12: 'one', 13: 'emote', 14: 'use', 15: 'three' };
export class Input {
  constructor(el) {
    this.el = el; this.down = {}; this.when = {}; this.dx = this.dy = this.wheel = 0; this.on = false; this.locked = false; this.sens = 1; this.invert = false; this.pad = { x: 0, y: 0, lx: 0, ly: 0 }; this.padDown = {}; this.onLock = null; this.now = 0;
    addEventListener('keydown', e => { const a = KEYS[e.code]; if (!a || typing(e)) return; if (this.on || a === 'build') e.preventDefault(); if (!e.repeat) this.set(a, true); });
    addEventListener('keyup', e => { const a = KEYS[e.code]; if (a) this.set(a, false); });
    addEventListener('mousedown', e => { if (!this.on || e.target !== this.el && !this.locked) return; if (!this.locked) { this.lock(); if (e.button !== 0) return; } this.set(e.button === 2 ? 'power' : e.button === 1 ? 'ping' : 'attack', true); });
    addEventListener('mouseup', e => this.set(e.button === 2 ? 'power' : e.button === 1 ? 'ping' : 'attack', false));
    addEventListener('mousemove', e => { if (this.locked && this.on && Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) { this.dx += e.movementX; this.dy += e.movementY; } });
    addEventListener('wheel', e => { if (this.on) this.wheel += Math.sign(e.deltaY); }, { passive: true }); addEventListener('contextmenu', e => { if (this.on || e.target === this.el) e.preventDefault(); });
    addEventListener('blur', () => this.clear()); document.addEventListener('pointerlockchange', () => this.#changed());
  }
  set(a, v) { if (v && !this.down[a]) this.when[a] = this.now; this.down[a] = v; }
  clear() { this.down = {}; this.when = {}; this.dx = this.dy = this.wheel = 0; }
  /** the game takes the mouse (lock) or gives it back (unlock). The browser answers a little later, so the last wish counts: two choices of cards can follow each other at once */
  lock() { this.wish = true; if (this.locked || !this.el.requestPointerLock) return; try { const p = this.el.requestPointerLock(); p?.catch?.(() => {}); } catch (e) { /* the browser says no: the next click tries again */ } }
  unlock() { this.wish = false; if (document.pointerLockElement) { this.mine = true; document.exitPointerLock(); } }
  #changed() {
    const on = this.locked = document.pointerLockElement === this.el, mine = this.mine; if (!on) { this.clear(); this.mine = false; }
    if (on !== this.wish && (on || mine)) { if (on) this.unlock(); else this.lock(); } else if (on || this.wish) this.onLock?.(on);      // overtaken by a new wish: ask again; free although the game wants it: the player has taken it away
  }
  held(a) { return this.on && !!this.down[a]; }
  /** pushed within the last `keep` seconds and not used yet */
  press(a, keep = .22) { if (!this.on || this.when[a] === undefined || this.now - this.when[a] > keep) return false; delete this.when[a]; return true; }
  peek(a, keep = .22) { return this.on && this.when[a] !== undefined && this.now - this.when[a] <= keep; }
  /** direction of the walk keys: x right, y forward */
  move(o) { let x = (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0) + (this.on ? this.pad.lx : 0), y = (this.held('up') ? 1 : 0) - (this.held('back') ? 1 : 0) - (this.on ? this.pad.ly : 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } o.x = x; o.y = y; return l > .15; }
  look(o, dt) { const k = .0023 * this.sens; o.x = this.dx * k + (this.on ? this.pad.x : 0) * 3.2 * dt * this.sens; o.y = (this.dy * k + (this.on ? this.pad.y : 0) * 2.2 * dt * this.sens) * (this.invert ? -1 : 1); this.dx = this.dy = 0; return o; }
  zoom() { const w = this.wheel; this.wheel = 0; return w; }
  update(dt) {
    this.now += dt; const p = navigator.getGamepads?.()?.[0], z = v => Math.abs(v) < .16 ? 0 : clamp((Math.abs(v) - .16) / .84) * Math.sign(v); if (!p) { this.pad.x = this.pad.y = this.pad.lx = this.pad.ly = 0; return; }
    this.pad.lx = z(p.axes[0]); this.pad.ly = z(p.axes[1]); this.pad.x = z(p.axes[2] || 0); this.pad.y = z(p.axes[3] || 0);
    p.buttons.forEach((b, i) => { const a = PAD[i]; if (a && !!this.padDown[i] !== b.pressed) { this.padDown[i] = b.pressed; this.set(a, b.pressed); } if (i === 9 && b.pressed && !this.padDown[i]) this.onStart?.(); if (i === 9) this.padDown[i] = b.pressed; });
  }
}
const typing = e => /^(input|textarea|select)$/i.test(e.target?.tagName || '');
