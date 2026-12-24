// Byte, Dr. Vesper Kade's robot: a round little machine the size of a melon that floats on two humming
// thrusters, with a screen for a face. It talks in beeps (Vesper's lab translates them; the dialogue shows
// what they mean). At Kade Labs it fusses round Vesper; once she sends it with Sprig it follows Sprig through
// Neon City, a little behind and to one side, and listens for Viridian Cells: the nearer one is, the faster
// its antenna blinks green, and now and then it darts off a few metres to point the way and chirps about it.
import { THREE, worldMat, glowMat, clamp, damp, lerp, TAU } from '../core/engine.js';

const V3 = THREE.Vector3;
const wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

// the face: drawn on a little canvas, only when the expression changes
function drawFace(ctx, kind, blink, look, arrow) {
  const W = 128, H = 96; ctx.clearRect(0, 0, W, H);
  const g = ctx.createRadialGradient(64, 48, 8, 64, 48, 70); g.addColorStop(0, '#12303c'); g.addColorStop(1, '#061218');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // scan lines
  ctx.fillStyle = 'rgba(120,255,240,0.05)'; for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
  const col = kind === 'alarm' ? '#ff5d8a' : kind === 'scan' ? '#7dffb0' : '#6ff4ff';
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.shadowColor = col; ctx.shadowBlur = 10;
  const ex = 34, ey = 44, lx = look * 10;
  if (kind === 'happy') { for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(64 + s * ex + lx, ey + 6, 13, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } }
  else if (kind === 'alarm') { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(64 + s * ex - 8, ey - 14); ctx.lineTo(64 + s * ex + 8, ey - 6 + s * 0); ctx.stroke(); ctx.beginPath(); ctx.arc(64 + s * ex, ey + 6, 7, 0, TAU); ctx.fill(); } }
  else if (kind === 'sad') { for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(64 + s * ex + lx, ey - 2, 12, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); } }
  else if (kind === 'scan' && arrow !== null) {
    // an arrow pointing the way to a Viridian Cell (left or right on the screen)
    ctx.save(); ctx.translate(64, 48); ctx.rotate(arrow); ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(20, 2); ctx.lineTo(7, 2); ctx.lineTo(7, 28); ctx.lineTo(-7, 28); ctx.lineTo(-7, 2); ctx.lineTo(-20, 2); ctx.closePath(); ctx.fill(); ctx.restore();
  } else {
    const h = blink ? 3 : 22;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.roundRect(64 + s * ex - 9 + lx, ey - h / 2, 18, h, 8); ctx.fill(); }
  }
  // a little mouth
  if (kind === 'happy' || kind === 'idle') { ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(64 + lx * 0.5, 66, 8, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
  if (kind === 'alarm') { ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(54, 74); for (let i = 0; i <= 4; i++) ctx.lineTo(54 + i * 5, 74 + (i % 2 ? -5 : 0)); ctx.stroke(); }
  ctx.shadowBlur = 0;
}

export class Byte {
  constructor(app, era) {
    this.app = app; this.era = era; this.id = 'byte'; this.name = 'Byte'; this.talkable = true; this.talking = false;
    this.pos = new V3(); this.vel = new V3(); this.yaw = 0; this.t = Math.random() * 10; this.mode = 'lab'; this.home = null;
    this.face = 'idle'; this.blinkT = 2; this.blink = false; this.look = 0; this.arrow = null; this.faceKey = '';
    this.scanT = 6; this.dart = null; this.chirpT = 20; this.shown = true;
    const root = this.root = new THREE.Group(), body = this.body = new THREE.Group(); root.add(body);
    const shell = worldMat({ color: '#f2f4fa', wrap: 0.4, rim: 1.2 }), trim = worldMat({ color: '#3a3e4e', wrap: 0.4, rim: 1.4 });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.34, 28, 18), shell); ball.castShadow = true; body.add(ball);
    // (the band of light runs round the back, from one side of the face to the other)
    const bg = new THREE.TorusGeometry(0.343, 0.028, 6, 34, TAU - 1.72); bg.rotateZ(Math.PI / 2 + 0.86);
    const band = new THREE.Mesh(bg, glowMat('#5ee0ff', { k: 1.6 })); band.rotation.x = Math.PI / 2; band.position.y = -0.04; body.add(band);
    // the screen
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 96; this.ctx = cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(new THREE.SphereGeometry(0.345, 28, 16, -0.75, 1.5, 1.0, 1.05), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false }));
    scr.rotation.y = Math.PI / 2; body.add(scr);
    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.3435, 28, 10, 0, TAU, 0, 0.82).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#06141c', toneMapped: false })); body.add(visor);
    // (the screen's map is wrapped round the front of the ball: u across, v down)
    const bez = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.022, 6, 40), trim); bez.position.set(0, 0.02, 0.245); body.add(bez);
    // the antenna, its tip blinking
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.22, 6), trim); ant.position.set(0.08, 0.42, -0.02); ant.rotation.z = -0.25; body.add(ant);
    this.tipMat = glowMat('#7dffb0', { k: 2.4 }); this.tip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), this.tipMat); this.tip.position.set(0.11, 0.53, -0.02); body.add(this.tip);
    // two thrusters with glowing rings, and a soft jet of light under each
    this.jets = [];
    for (const s of [-1, 1]) {
      const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.12, 4, 10), trim); pod.position.set(s * 0.36, -0.06, -0.02); body.add(pod);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.016, 6, 20), glowMat('#5ee0ff', { k: 2.2 })); ring.rotation.x = Math.PI / 2; ring.position.set(s * 0.36, -0.16, -0.02); body.add(ring);
      const jg = new THREE.ConeGeometry(0.07, 0.4, 12, 1, true); jg.translate(0, -0.2, 0); jg.rotateX(Math.PI);
      const jet = new THREE.Mesh(jg, glowMat('#5ee0ff', { k: 1.0, add: true, opacity: 0.22, double: true })); jet.position.set(s * 0.36, -0.16, -0.02); jet.rotation.x = Math.PI; body.add(jet);
      this.jets.push(jet);
    }
    body.scale.setScalar(0.62);   // (a small robot, about as big as Sprig's head)
    era.scene.add(root);
    this.redraw(true);
  }
  // where it lives at the lab, and who it fusses round there
  setHome(x, y, z, around) { this.home = new V3(x, y, z); this.around = around; if (this.mode === 'lab') this.pos.copy(this.home); }
  follow(on) { this.mode = on ? 'follow' : 'lab'; }
  // where the nearest Viridian Cell still lying out in the city is
  nearestCell() {
    const R = this.app.restore, P = this.app.player.pos; if (!R || !R.cells) return null;
    let best = null, bd = 1e9;
    for (const c of R.cells) { if (c.gone || c.flyT !== undefined) continue; const d = Math.hypot(c.pos.x - P.x, c.pos.z - P.z); if (d < bd) { bd = d; best = c; } }
    const q = R.carried && R.carried(); if (q) { const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < bd) { bd = d; best = { pos: q, held: true }; } }
    return best ? { c: best, d: bd } : null;
  }
  setFace(kind) { this.face = kind; }
  redraw(force) {
    const key = this.face + (this.blink ? 'b' : '') + Math.round(this.look * 4) + (this.arrow === null ? '' : Math.round(this.arrow * 8));
    if (!force && key === this.faceKey) return;
    this.faceKey = key; drawFace(this.ctx, this.face, this.blink, this.look, this.arrow); this.tex.needsUpdate = true;
  }
  update(dt, hero, heroYaw) {
    const app = this.app, E = this.era, t = (this.t += dt), cam = app.camera.position;
    let want;
    if (this.film) { want = this.film.at; this.setFace(this.film.face || 'happy'); }      // (in a film it is told where to be)
    else if (this.talking) {
      want = this.pos.clone(); want.y = lerp(want.y, hero.y + 1.5, 0.05);
    } else if (this.mode === 'follow') {
      // beside Sprig, a little ahead and to the right, over the shoulder (out of the camera's way, which is
      // behind); in a fight it keeps further off to the side and higher up
      const fight = app.combat && app.combat.enemies.some(e => e.alive && e.aggro && Math.hypot(e.pos.x - hero.x, e.pos.z - hero.z) < 18);
      const back = fight ? -0.6 : -0.5, side = fight ? 2.8 : 1.35, up = fight ? 3.1 : 1.95;
      const sx = Math.sin(heroYaw), sz = Math.cos(heroYaw);
      want = new V3(hero.x - sx * back + sz * side, hero.y + up + Math.sin(t * 1.3) * 0.12, hero.z - sz * back - sx * side);
      this.setFace(fight ? 'alarm' : 'idle');
      // listening for cells: now and then it darts off a few metres to point the way
      const nc = this.nearestCell();
      this.scanT -= dt; this.chirpT -= dt;
      if (nc && nc.d < 160 && !fight) {
        if (this.scanT <= 0 && !this.dart) { this.scanT = 14 + Math.random() * 6; this.dart = { t: 0, to: new V3().subVectors(nc.c.pos, hero).setY(0).normalize() }; app.bus.emit('byteScan', { d: nc.d }); }
        if (this.chirpT <= 0 && nc.d < 90) { this.chirpT = 45; this.say(nc.c.held ? 'Bzzt! That big Sentinel is carrying a Viridian Cell!' : nc.d < 20 ? 'Beep-beep-BEEP! Right here, Sprig!' : `Bip! A Viridian Cell, ${Math.round(nc.d / 10) * 10} m that way!`); }
      }
      if (this.dart) {
        this.dart.t += dt; const k = this.dart.t;
        if (k < 2.2) { want.addScaledVector(this.dart.to, 3.5 * Math.sin(Math.min(1, k / 2.2) * Math.PI)); want.y += 0.4; this.setFace('scan'); const rel = wrap(Math.atan2(this.dart.to.x, this.dart.to.z) - Math.atan2(cam.x - this.pos.x, cam.z - this.pos.z) - Math.PI); this.arrow = clamp(-rel, -1.6, 1.6); }
        else { this.dart = null; this.arrow = null; }
      }
      // (never inside a wall: it rises over things it meets)
      if (E.solidAt && E.solidAt(want.x, want.y, want.z)) want.set(lerp(want.x, hero.x, 0.7), want.y + 1, lerp(want.z, hero.z, 0.7));
      // the antenna blinks faster the nearer a cell is
      this.blinkRate = nc ? clamp(9 - nc.d / 20, 1.2, 9) : 1;
      // too far behind (a lift, a fast-travel): it simply catches up
      if (this.pos.distanceTo(want) > 40) this.pos.copy(want);
    } else {
      // at the lab: little loops round Vesper, now and then a look at Sprig
      const H = this.home || this.pos, a = t * 0.5;
      want = new V3(H.x + Math.cos(a) * 1.1, H.y + Math.sin(t * 1.7) * 0.15, H.z + Math.sin(a) * 0.6);
      this.setFace(Math.sin(t * 0.21) > 0.85 ? 'happy' : 'idle'); this.blinkRate = 1;
    }
    // a soft spring towards where it wants to be
    const acc = new V3().subVectors(want, this.pos).multiplyScalar(14);
    this.vel.addScaledVector(acc, dt); this.vel.multiplyScalar(Math.exp(-dt * 6.5));
    this.pos.addScaledVector(this.vel, dt);
    const gy = E.camFloor ? E.camFloor(this.pos.x, this.pos.y + 0.5, this.pos.z) : E.groundAt(this.pos.x, this.pos.z);
    if (this.pos.y < gy + 0.6) { this.pos.y = gy + 0.6; this.vel.y = Math.max(0, this.vel.y); }
    // facing: towards Sprig when near (or talking), else the way it is going
    const dh = Math.hypot(hero.x - this.pos.x, hero.z - this.pos.z), sp = Math.hypot(this.vel.x, this.vel.z);
    const face = this.film ? this.film.yaw : this.talking || dh < 6 ? Math.atan2(hero.x - this.pos.x, hero.z - this.pos.z) : sp > 0.6 ? Math.atan2(this.vel.x, this.vel.z) : this.yaw;
    this.yaw += wrap(face - this.yaw) * Math.min(1, dt * 6);
    this.look = damp(this.look, clamp(wrap(face - this.yaw) * 2, -1, 1), 8, dt);
    // blinking
    this.blinkT -= dt; if (this.blinkT <= 0) { this.blink = !this.blink; this.blinkT = this.blink ? 0.12 : 2.5 + Math.random() * 3; }
    this.redraw(false);
    // the body tilts into its movement and bobs; the jets flicker
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
    const fwd = this.vel.x * Math.sin(this.yaw) + this.vel.z * Math.cos(this.yaw), lat = this.vel.x * Math.cos(this.yaw) - this.vel.z * Math.sin(this.yaw);
    this.body.rotation.x = damp(this.body.rotation.x, clamp(fwd * 0.08, -0.45, 0.45), 6, dt);
    this.body.rotation.z = damp(this.body.rotation.z, clamp(-lat * 0.1, -0.5, 0.5) + Math.sin(t * 2.1) * 0.05, 6, dt);
    for (const j of this.jets) j.scale.set(1, 0.7 + Math.random() * 0.4 + sp * 0.05, 1);
    this.tipMat.color.setRGB(0.5, 2.6, 1.2).multiplyScalar(Math.sin(t * TAU * (this.blinkRate || 1)) > 0.3 ? 1 : 0.15);
    // its speech bubble follows it
    if (this.bubble) {
      this.bubbleT -= dt;
      if (this.bubbleT <= 0 || app.state === 'talk') { this.bubble.remove(); this.bubble = null; }
      else {
        const q = new V3(this.pos.x, this.pos.y + 0.6, this.pos.z).project(app.camera), vis = q.z < 1 && Math.abs(q.x) < 1.1 && Math.abs(q.y) < 1.1;
        this.bubble.style.display = vis ? '' : 'none';
        if (vis) { this.bubble.style.transform = `translate(${((q.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-q.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`; this.bubble.style.opacity = Math.min(1, this.bubbleT * 2).toFixed(2); }
      }
    }
  }
  say(text, ms = 3600) {
    const box = document.getElementById('bubbles'); if (!box) return;
    if (this.bubble) this.bubble.remove();
    const el = document.createElement('div'); el.className = 'bubble'; el.innerHTML = '<b>Byte</b>' + text; box.appendChild(el);
    this.bubble = el; this.bubbleT = ms / 1000; this.app.bus.emit('byteChirp');
  }
}
