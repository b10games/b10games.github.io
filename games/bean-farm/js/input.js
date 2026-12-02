// Keyboard, mouse and touch. Movement is a 2D vector (WASD / arrows / the on-screen joystick); keys
// can be held (down) or tapped (hit, once per press).
export class Input {
  constructor(canvas) {
    this.keys = new Set(); this.hits = new Set(); this.rclicks = []; this.ptrs = new Map(); this.mouse = { x: 0, y: 0, nx: 0, ny: 0, on: false, moved: 0 }; this.clicks = []; this.wheel = 0; this.drag = 0;
    this.joy = { x: 0, y: 0, on: false }; this.touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.blocked = false;
    addEventListener('keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (!this.keys.has(e.code)) this.hits.add(e.code);
      this.keys.add(e.code);
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    // one set of pointer events for mouse, pen and finger: tap/click = act, hold and drag = paint the field
    const pos = e => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.on = true; this.mouse.moved = performance.now(); this.mouse.touch = e.pointerType === 'touch'; this.mouse.nx = e.clientX / innerWidth * 2 - 1; this.mouse.ny = -(e.clientY / innerHeight) * 2 + 1; };
    canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && (e.buttons & 2)) this.drag += e.movementX; pos(e); });
    canvas.addEventListener('pointerdown', e => {
      pos(e);
      if (e.pointerType === 'touch') {
        this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.ptrs.size >= 2) { this.pinch = null; this.held = false; this.clicks.length = 0; return; }   // two fingers = zoom, not a tap
      }
      if (e.button === 0) { this.clicks.push({ x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' }); this.held = true; this.heldId = e.pointerId; }
      if (e.button === 2) this.rdown = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener('pointermove', e => {
      if (e.pointerType !== 'touch' || !this.ptrs.has(e.pointerId)) return;
      this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.ptrs.size >= 2) {
        // pinch with two fingers to zoom (iPad and phones)
        const [a, b] = [...this.ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinch) this.wheel += (this.pinch - d) * 4;
        this.pinch = d;
      }
    });
    const up = e => {
      if (e.pointerId === this.heldId) this.held = false; if (e.pointerType === 'touch') { this.mouse.on = false; this.ptrs.delete(e.pointerId); if (this.ptrs.size < 2) this.pinch = null; }
      if (e.button === 2 && this.rdown && Math.hypot(e.clientX - this.rdown.x, e.clientY - this.rdown.y) < 6) this.rclicks.push({ x: e.clientX, y: e.clientY });
      if (e.button === 2) this.rdown = null;
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => { this.wheel += e.deltaY; e.preventDefault(); }, { passive: false });
    canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') this.mouse.on = false; });
  }
  down(c) { return this.keys.has(c); }
  hit(c) { return this.hits.has(c); }
  // call once per frame after reading
  endFrame() { this.hits.clear(); this.clicks.length = 0; this.rclicks.length = 0; this.wheel = 0; this.drag = 0; }
  press(c) { this.hits.add(c); }                 // on-screen buttons
  move() {
    let x = 0, y = 0;
    if (this.down('KeyW') || this.down('ArrowUp')) y += 1;
    if (this.down('KeyS') || this.down('ArrowDown')) y -= 1;
    if (this.down('KeyA') || this.down('ArrowLeft')) x -= 1;
    if (this.down('KeyD') || this.down('ArrowRight')) x += 1;
    if (this.joy.on) { x = this.joy.x; y = this.joy.y; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return { x, y };
  }
}
