// Keyboard and mouse. The game reads what is held down (keys, mouse buttons), what was pressed or let go
// this frame, how far the mouse moved (with the pointer locked, so the camera turns freely) and the wheel.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set(); this.hit = new Set(); this.up = new Set();
    this.mx = 0; this.my = 0; this.wheel = 0; this.mb = [false, false, false]; this.mhit = [false, false, false]; this.mup = [false, false, false];
    this.locked = false; this.enabled = true; this.sens = 1; this.invertY = false;
    addEventListener('keydown', e => {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (!this.down.has(e.code)) this.hit.add(e.code);
      this.down.add(e.code);
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) || (this.locked && e.code !== 'F11' && e.code !== 'F5' && e.code !== 'F12')) e.preventDefault();
    });
    addEventListener('keyup', e => { this.down.delete(e.code); this.up.add(e.code); });
    addEventListener('blur', () => { this.down.clear(); this.mb = [false, false, false]; });
    canvas.addEventListener('mousedown', e => { this.mb[e.button] = true; this.mhit[e.button] = true; if (this.wantLock && !this.locked) this.lock(); });
    addEventListener('mouseup', e => { this.mb[e.button] = false; this.mup[e.button] = true; });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (this.locked || this.drag) { this.mx += e.movementX || 0; this.my += e.movementY || 0; } });
    addEventListener('wheel', e => { if (this.locked || e.target === canvas) { this.wheel += Math.sign(e.deltaY); } }, { passive: true });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; if (this.onLock) this.onLock(this.locked); });
  }
  lock() { try { const p = this.canvas.requestPointerLock({ unadjustedMovement: false }); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  held(c) { return this.enabled && this.down.has(c); }
  pressed(c) { return this.enabled && this.hit.has(c); }
  released(c) { return this.enabled && this.up.has(c); }
  any() { return this.hit.size > 0 || this.mhit.some(Boolean); }
  // how far the mouse moved since last frame (then forgotten)
  look() { const k = 0.0022 * this.sens, r = [this.mx * k, this.my * k * (this.invertY ? -1 : 1)]; this.mx = 0; this.my = 0; return r; }
  endFrame() { this.hit.clear(); this.up.clear(); this.mhit = [false, false, false]; this.mup = [false, false, false]; this.wheel = 0; }
}
