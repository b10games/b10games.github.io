// Little films made in the game world: a list of camera shots (where the camera is and what it looks at,
// moving over the shot), words at the bottom of the screen, a big title card, and things that happen at
// set moments. Black bars slide in, the HUD hides, the hero stops listening to the keys. Escape skips
// (after a moment); a skipped film still does everything it had to do (each event marked `must`).
import { THREE, clamp, lerp, ease } from '../core/engine.js';

const V = THREE.Vector3, $ = (id) => document.getElementById(id);

// a shot: { dur, from: [pos, look], to: [pos, look], ease, fov, cam: (k, t, shot) => [pos, look] }
// positions can be V3s or functions returning V3s (worked out when the shot starts)
export class Cinema {
  constructor(app, o) {
    this.app = app; this.shots = o.shots || []; this.events = (o.events || []).slice().sort((a, b) => a.at - b.at);
    this.captions = o.captions || []; this.onEnd = o.onEnd; this.skipAfter = o.skipAfter ?? 1.2; this.update0 = o.update;
    this.total = this.shots.reduce((s, x) => s + x.dur, 0); this.t = 0; this.i = -1; this.done = false; this.keepHud = !!o.keepHud;
    this.bars = o.bars !== false; this.noSkip = !!o.noSkip; this.bound = o.bound;
    // (o.begin: only the end of it is shown, from this second on)
    this.begin = o.begin || 0; if (this.begin) { this.t = this.begin; for (const e of this.events) if (e.at < this.begin - 1e-6) e.fired = true; }
    // the music follows the film: o.mood is one of the music's moods (an event can change it as the film goes on)
    this.film = true; this.mood = o.mood || 'film'; this.see = !!o.see;   // (see: strings and leaves right in front of the camera dissolve, as they do in play)
  }
  start() {
    const app = this.app;
    this.prevState = app.state; app.state = 'cine'; app.director = this;
    if (this.bars) $('bars').classList.add('on');
    if (!this.keepHud) app.hud.root.classList.add('talking', 'cine');
    app.hud.prompt(null);
    { const bn = $('banner'); if (bn) bn.classList.remove('on'); clearTimeout(app._bannerWait); }   // (a place's name doesn't lie over the film)
    this.cap = $('caption'); this.capShown = null;
    this.from = app.camera.position.clone(); this.fromLook = app.camera.position.clone().add(app.camera.getWorldDirection(new V()).multiplyScalar(8));
    this.fov0 = app.camera.fov;
    return this;
  }
  shotAt(t) { let s = 0; for (let i = 0; i < this.shots.length; i++) { if (t < s + this.shots[i].dur) return [i, t - s]; s += this.shots[i].dur; } return [this.shots.length - 1, this.shots.length ? this.shots[this.shots.length - 1].dur : 0]; }
  update(dt) {
    if (this.done) return;
    const app = this.app, cam = app.camera;
    this.t += dt;
    // skip
    if (!this.noSkip && this.t - this.begin > this.skipAfter && app.input.pressed('Escape')) { this.finish(true); return; }
    if (!this.noSkip && this.t - this.begin > this.skipAfter && !this.hinted) { this.hinted = true; $('bars').classList.add('skip'); }
    // events
    for (const e of this.events) if (!e.fired && this.t >= e.at) { e.fired = true; e.fn(this); }
    if (this.update0) this.update0(dt, this.t, this);
    // the camera
    if (this.shots.length) {
      const [i, lt] = this.shotAt(this.t), S = this.shots[i];
      if (i !== this.i) {
        // a new shot: work out its ends now (they may depend on where things are)
        this.i = i; const ev = (v) => (typeof v === 'function' ? v(this) : v);
        S._from = S.from ? [ev(S.from[0]).clone(), ev(S.from[1]).clone()] : [cam.position.clone(), cam.position.clone().add(cam.getWorldDirection(new V()).multiplyScalar(8))];
        S._to = S.to ? [ev(S.to[0]).clone(), ev(S.to[1]).clone()] : S._from;
        if (S.blendIn) S._blend = [cam.position.clone(), cam.position.clone().add(cam.getWorldDirection(new V()).multiplyScalar(8))];
        if (S.enter) S.enter(this);
      }
      const k = clamp(lt / S.dur, 0, 1), e = (S.ease ? ease[S.ease] || S.ease : (x) => x * x * (3 - 2 * x))(k);
      let pos, look;
      if (S.cam) [pos, look] = S.cam(k, lt, this);
      else { pos = new V().lerpVectors(S._from[0], S._to[0], e); look = new V().lerpVectors(S._from[1], S._to[1], e); }
      if (S._blend) { const b = clamp(lt / S.blendIn, 0, 1), be = b * b * (3 - 2 * b); pos.lerpVectors(S._blend[0], pos, be); look.lerpVectors(S._blend[1], look, be); }
      // stay inside a circle (a boss's ring of stones), and above the ground
      if (this.bound) { const B = this.bound, dx = pos.x - B.x, dz = pos.z - B.z, r = Math.hypot(dx, dz); if (r > B.r) { pos.x = B.x + dx / r * B.r; pos.z = B.z + dz / r * B.r; } }
      const E = app.era, gy = (E.camFloor ? E.camFloor(pos.x, pos.y, pos.z) : E.groundAt(pos.x, pos.z)) + 0.3; if (pos.y < gy) pos.y = gy;
      cam.position.copy(pos);
      if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 1.2); const q = this.shake * this.shake * 0.6; cam.position.x += (Math.random() - 0.5) * q; cam.position.y += (Math.random() - 0.5) * q; cam.position.z += (Math.random() - 0.5) * q; }
      cam.lookAt(look);
      const fov = S.fov ?? this.fov0; if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = lerp(cam.fov, fov, 1 - Math.exp(-4 * dt)); cam.updateProjectionMatrix(); }
    }
    // words at the bottom
    let cap = null; for (const c of this.captions) if (this.t >= c.at && this.t < c.until) cap = c;
    if (cap !== this.capShown) {
      this.capShown = cap;
      if (cap) { this.cap.innerHTML = cap.text; this.cap.className = 'on' + (cap.cls ? ' ' + cap.cls : ''); }
      else this.cap.classList.remove('on');
    }
    if (this.t >= this.total) this.finish(false);
  }
  finish(skipped) {
    if (this.done) return; this.done = true;
    const app = this.app;
    for (const e of this.events) if (!e.fired && e.must) { e.fired = true; e.fn(this, true); }
    if (this.cap) this.cap.classList.remove('on');
    $('bars').classList.remove('on', 'skip'); app.hud.root.classList.remove('talking', 'cine');
    if (skipped) app.input.hit.delete('Escape');
    titleCard(null);
    if (app.camera.fov !== this.fov0) { app.camera.fov = this.fov0; app.camera.updateProjectionMatrix(); }
    app.director = null;
    if (app.state === 'cine') app.state = 'play';
    const P = app.player; app.cam.snap(P.pos, app.cam.yaw);
    if (this.onEnd) this.onEnd(skipped);
  }
}

// A film that can happen anywhere (round a friend you have just called, say) looks for a free view first.
// How much stands between two points: 0 is a clear view, 1 is all wall. (The last bit, by the one looked at, doesn't count.)
const _p = new V(), _near = [];
export function inTheWay(app, from, to, pad = 0.3) {
  const E = app.era, C = E.cols, n = Math.max(6, Math.ceil(from.distanceTo(to) / 0.35)); let hit = 0;
  for (let i = 0; i < n * 0.84; i++) {
    _p.lerpVectors(from, to, i / n); let b = E.solidAt ? E.solidAt(_p.x, _p.y, _p.z) : _p.y < E.groundAt(_p.x, _p.z);
    if (!b && C) for (const c of C.near(_p.x, _p.z, _near)) if (!C.dyn.includes(c) && _p.y > c.y0 - 0.1 && _p.y < c.y1 + 0.1 && C.over(c, _p.x, _p.z, pad)) { b = true; break; }
    if (b) hit++;
  }
  return hit / n;
}
// the first of these views ([[pos, look], …] each: the start and the end of a shot) with nothing in its way, or the least
export function freest(app, views) {
  let best = views[0], bd = 1e9; for (const v of views) { let h = 0; for (const [a, b] of v) h += inTheWay(app, a, b); if (h < bd - 1e-6) { bd = h; best = v; } if (h === 0) break; } return best;
}

// a big name across the middle of the screen (a boss, the game's title); null hides it
let cardT = 0;
export function titleCard(small, big, sub, ms = 3600, cls = '') {
  const el = $('titlecard'); if (!el) return;
  clearTimeout(cardT);
  if (!big) { el.classList.remove('on'); return; }
  const bn = $('banner'); if (bn) bn.classList.remove('on');   // (they share the same place on the screen: one at a time)
  el.querySelector('small').textContent = small || ''; el.querySelector('b').textContent = big; el.querySelector('span').textContent = sub || '';
  el.className = 'on ' + cls;
  if (ms) cardT = setTimeout(() => { el.className = cls; }, ms);
}
