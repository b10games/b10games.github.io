// Vesper's Sky Rings: six hoops of light in a loop over Glimmer Bay, her old test course for the Lark. They hang
// there faintly from the start (something to wonder about from the shore); once the Lark is Sprig's, the first
// ring glows gold. Fly through it and the clock starts; each ring in turn lights up gold (the one after it
// shows cyan), the one just passed flashes green. Through the last and the time is shown, and the best is kept.
// Vesper's own best is 34 seconds: beat it and she pays up. Wander off (a minute without the next ring) or get
// out of the car and the run is called off.
import { THREE, glowMat } from '../core/engine.js';

const V = THREE.Vector3;
export const RINGS = [[640, 26, 600], [790, 38, 430], [1050, 52, 470], [1130, 34, 700], [960, 70, 820], [720, 28, 790]];
export const VESPER_BEST = 34;
const R = 6.2, GIVE_UP = 60;
const GOLD = new THREE.Color('#ffd66b'), CY = new THREE.Color('#7ff4ff'), GREEN = new THREE.Color('#8dff9a');
export const fmtTime = t => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`; };

export class SkyRings {
  constructor(app, era) {
    this.app = app; this.era = era;
    this.rings = RINGS.map(([x, y, z], i) => {
      const c = new V(x, y, z), prev = new V(...RINGS[(i + RINGS.length - 1) % RINGS.length]), next = new V(...RINGS[(i + 1) % RINGS.length]);
      // each faces along the way through it (between the way in and the way out; the first and the last face
      // only their own way)
      const n = i === 0 ? next.clone().sub(c) : i === RINGS.length - 1 ? c.clone().sub(prev) : next.clone().sub(c).normalize().add(c.clone().sub(prev).normalize());
      n.normalize();
      const mat = glowMat('#7ff4ff', { k: 0.5 }), halo = glowMat('#7ff4ff', { add: true, opacity: 0.18, depthWrite: false });
      const g = new THREE.Group(); g.position.copy(c); g.lookAt(c.clone().add(n));
      const spin = new THREE.Group(); g.add(spin);
      spin.add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.3, 8, 64), mat));
      const h = new THREE.Mesh(new THREE.TorusGeometry(R, 0.9, 6, 48), halo); h.renderOrder = 6; spin.add(h);
      // little arrows round the inside, pointing the way through
      for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4, tri = new THREE.ConeGeometry(0.42, 0.9, 3); tri.rotateX(Math.PI / 2); const t = new THREE.Mesh(tri, mat); t.position.set(Math.cos(a) * (R - 1.1), Math.sin(a) * (R - 1.1), 0); spin.add(t); }
      era.scene.add(g);
      return { c, n, g, spin, mat, halo, flash: 0 };
    });
    this.next = 0; this.running = false; this.t = 0; this.since = 0; this.last = new V(); this.hasLast = false; this.clock = 0; this.shown = false;
    this.el = document.createElement('div'); this.el.id = 'hRings'; this.el.className = 'ringsHud hidden';
    this.el.innerHTML = '<small>Sky Rings</small><b></b><span></span><i></i>';
    app.hud.root.appendChild(this.el);
  }
  get ready() { return !!this.app.prog.flags.lark; }
  best() { return this.app.prog.ringBest || 0; }
  // every frame, with the car (null when Sprig is not flying it)
  update(dt, car) {
    const app = this.app; this.clock += dt;
    if (this.running) this.t += dt;
    // through the next ring? (the car's way since last frame crosses its face, inside the hoop)
    if (car && this.ready) {
      const p = car.pos;
      if (this.hasLast) {
        const r = this.rings[this.next], a = this.last.clone().sub(r.c).dot(r.n), b = p.clone().sub(r.c).dot(r.n);
        if (a < 0 && b >= 0) { const k = a / (a - b), hit = this.last.clone().lerp(p, k); if (hit.distanceTo(r.c) < R + 0.4) this.pass(); }
      }
      this.last.copy(p); this.hasLast = true;
    } else this.hasLast = false;
    if (this.running) { this.since += dt; if (this.since > GIVE_UP || !car) this.stop(car ? 'too long without a ring, the run is off' : 'out of the Lark, the run is off'); }
    // how each ring glows
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i]; r.flash = Math.max(0, r.flash - dt * 1.5);
      let col = CY, k = 0.45, op = 0.12;
      if (this.ready) {
        if (i === this.next) { col = GOLD; k = 1.9 + Math.sin(this.clock * 5) * 0.4; op = 0.32; }
        else if (this.running && i === (this.next + 1) % this.rings.length) { k = 1.2; op = 0.2; }
        else if (this.running) { k = 0.35; op = 0.08; }
        else { k = 0.6; op = 0.12; }
      }
      if (r.flash > 0) { r.mat.color.copy(GREEN).multiplyScalar(1.4 + r.flash * 1.6); r.halo.color.copy(GREEN); r.halo.opacity = 0.2 + r.flash * 0.4; }
      else { r.mat.color.copy(col).multiplyScalar(k); r.halo.color.copy(col); r.halo.opacity = op; }
      r.spin.rotation.z += dt * (i === this.next && this.ready ? 0.6 : 0.12);
    }
    // the clock at the top of the screen
    const show = this.running && app.state === 'play';
    if (show !== this.shown) { this.shown = show; this.el.classList.toggle('hidden', !show); }
    if (show) { this.el.querySelector('b').textContent = `${this.next} / ${this.rings.length}`; this.el.querySelector('span').textContent = fmtTime(this.t); const B = this.best(); this.el.querySelector('i').textContent = B ? 'best ' + fmtTime(B) : 'Vesper ' + fmtTime(VESPER_BEST); }
  }
  pass() {
    const app = this.app, i = this.next, r = this.rings[i];
    r.flash = 1; this.since = 0;
    app.fx.ring('star', r.c.x, r.c.y, r.c.z, R * 0.7, 30, 6, { col: [1.4, 3, 1.6] });
    if (i === 0) { this.running = true; this.t = 0; app.hud.toast('<b>Sky Rings</b>: go! Fly through each gold ring in turn', '#ffd66b'); }
    app.bus.emit('ringPass', { i, n: this.rings.length, start: i === 0 });
    this.next = i + 1;
    if (this.next >= this.rings.length) this.finish();
  }
  finish() {
    const app = this.app, S = app.prog, t = this.t, B = S.ringBest || 0, better = !B || t < B;
    if (better) S.ringBest = +t.toFixed(2);
    const first = !S.flags.ringsDone; S.flags.ringsDone = 1;
    const beat = t < VESPER_BEST && !S.flags.ringsVesper;
    if (beat) { S.flags.ringsVesper = 1; app.bus.emit('amber', { n: 120 }); }
    app.hud.questBanner(beat ? 'FASTER THAN VESPER' : better && B ? 'NEW BEST' : 'SKY RINGS', fmtTime(t),
      beat ? 'Faster than Vesper\'s own 0:34.0 · +120 amber' : better && B ? 'The old best was ' + fmtTime(B) : B && !better ? 'Best: ' + fmtTime(B) : 'All six rings over Glimmer Bay · Vesper\'s best is 0:34.0');
    app.bus.emit('ringsDone', { t, best: better, first, beat });
    this.running = false; this.next = 0; this.since = 0;
    if (app.save) app.save();
  }
  stop(why) {
    if (!this.running) return;
    this.running = false; this.next = 0; this.since = 0;
    if (why) this.app.hud.toast('<b>Sky Rings</b>: ' + why, '#ffd66b');
    this.app.bus.emit('ringFail');
  }
  mapMarks() {
    if (!this.ready) return [];
    const r = this.rings[this.running ? this.next : 0];
    return [{ kind: 'rings', x: r.c.x, z: r.c.z, r: 10, name: 'Sky Rings', sub: this.best() ? 'Best ' + fmtTime(this.best()) + ' · fly the Lark through the gold ring' : 'Fly the Lark through the gold ring to start' }];
  }
}
