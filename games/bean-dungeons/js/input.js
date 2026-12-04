// Keyboard + mouse on PC, a virtual joystick and big finger buttons on iPad. Everything ends up as the same
// actions: move (x, z), aim (screen point), attack (held), jump, dodge, E, R, T, V (ultimate), pause.
import { TOUCH, clamp } from './engine.js';

const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  Space: 'jump', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyE: 'E', KeyR: 'R', KeyT: 'T', KeyV: 'V', Escape: 'pause', KeyP: 'pause', KeyJ: 'attack', Enter: 'attack' };

export class Input {
  constructor(canvas) {
    this.c = canvas; this.held = new Set(); this.hit = new Set(); this.move = { x: 0, z: 0 }; this.mouse = { x: innerWidth / 2, y: innerHeight / 2, moved: false };
    this.attackHeld = false; this.enabled = true; this.touch = TOUCH; this.joy = null; this.wheel = 0; this.lastPointer = 'mouse';
    this.click = null; this.tap = null; this.tdown = null;   // screen points: a mouse click (lock + attack) or a finger tap (lock on to a pea)
    addEventListener('keydown', e => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      const a = KEYS[e.code]; if (!a) return;
      if (a === 'jump' || a.length === 1 || a === 'dodge') e.preventDefault();
      if (!e.repeat) this.hit.add(a);
      this.held.add(a);
    });
    addEventListener('keyup', e => { const a = KEYS[e.code]; if (a) this.held.delete(a); });
    addEventListener('blur', () => { this.held.clear(); this.attackHeld = false; });
    canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.moved = true; this.lastPointer = 'mouse'; } });
    canvas.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') { this.tdown = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; this.lastPointer = 'touch'; return; }
      this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.lastPointer = 'mouse';
      if (e.button === 0) { this.attackHeld = true; this.hit.add('attack'); this.click = { x: e.clientX, y: e.clientY }; }
      if (e.button === 2) this.hit.add('dodge');
    });
    addEventListener('pointerup', e => {
      if (e.pointerType === 'mouse') { if (e.button === 0) this.attackHeld = false; return; }
      // a quick tap (not a drag) on the screen locks on to the pea under the finger
      const d = this.tdown; this.tdown = null;
      if (d && d.id === e.pointerId && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 18 && performance.now() - d.t < 450) this.tap = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => { this.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    if (TOUCH) this.setupTouch();
  }
  // virtual joystick: touch anywhere on the left side of the screen
  setupTouch() {
    const base = document.getElementById('joy'), knob = document.getElementById('joyKnob');
    const zone = document.getElementById('joyZone');
    if (!zone) return;
    const R = 62;
    zone.addEventListener('touchstart', e => {
      for (const t of e.changedTouches) {
        if (this.joy) continue;
        this.joy = { id: t.identifier, x: t.clientX, y: t.clientY, t0: performance.now(), md: 0 };
        base.style.display = 'block'; base.style.left = t.clientX + 'px'; base.style.top = t.clientY + 'px'; knob.style.transform = 'translate(-50%,-50%)';
      }
      this.lastPointer = 'touch'; e.preventDefault();
    }, { passive: false });
    const moveJ = e => {
      for (const t of e.changedTouches) {
        if (!this.joy || t.identifier !== this.joy.id) continue;
        let dx = t.clientX - this.joy.x, dy = t.clientY - this.joy.y; const d = Math.hypot(dx, dy);
        this.joy.md = Math.max(this.joy.md, d);
        if (d > R) { dx *= R / d; dy *= R / d; }
        this.joy.dx = dx / R; this.joy.dy = dy / R;
        knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      }
    };
    // a quick tap on the joystick side (no drag) also counts as a tap on whatever pea is there
    const endJ = e => { for (const t of e.changedTouches) if (this.joy && t.identifier === this.joy.id) { const j = this.joy; if (e.type === 'touchend' && j.md < 14 && performance.now() - j.t0 < 320) this.tap = { x: j.x, y: j.y, j: 1 }; this.joy = null; base.style.display = 'none'; } };
    zone.addEventListener('touchmove', e => { moveJ(e); e.preventDefault(); }, { passive: false });
    zone.addEventListener('touchend', endJ); zone.addEventListener('touchcancel', endJ);
    // action buttons (attack can be held)
    document.querySelectorAll('[data-act]').forEach(b => {
      const a = b.dataset.act;
      b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); this.hit.add(a); if (a === 'attack') this.attackHeld = true; b.classList.add('down'); this.lastPointer = 'touch'; }, { passive: false });
      const up = e => { e.preventDefault(); if (a === 'attack') this.attackHeld = false; b.classList.remove('down'); };
      b.addEventListener('touchend', up); b.addEventListener('touchcancel', up);
      b.addEventListener('mousedown', e => { e.stopPropagation(); this.hit.add(a); });
    });
  }
  trigger(a) { this.hit.add(a); }
  pressed(a) { return this.enabled && this.hit.has(a); }
  update() {
    let x = 0, z = 0;
    if (this.held.has('left')) x -= 1; if (this.held.has('right')) x += 1; if (this.held.has('up')) z -= 1; if (this.held.has('down')) z += 1;
    if (this.joy && this.joy.dx !== undefined) { x = this.joy.dx; z = this.joy.dy; const d = Math.hypot(x, z); if (d < 0.18) { x = 0; z = 0; } }
    const d = Math.hypot(x, z); if (d > 1) { x /= d; z /= d; }
    this.move.x = this.enabled ? x : 0; this.move.z = this.enabled ? z : 0;
  }
  get attacking() { return this.enabled && (this.attackHeld || this.held.has('attack')); }
  endFrame() { this.hit.clear(); this.wheel = 0; this.click = null; this.tap = null; }
  reset() { this.held.clear(); this.hit.clear(); this.attackHeld = false; this.joy = null; this.click = null; this.tap = null; this.tdown = null; const b = document.getElementById('joy'); if (b) b.style.display = 'none'; }
}
