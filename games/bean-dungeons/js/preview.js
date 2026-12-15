// The live ability video in the inventory's weapon card. A small arena with a scene of its own: your bean uses one
// ability (normal or evolved) on five zombie peas, over and over, with the same code as in the dungeon. Every
// frame it is drawn into a corner of the main canvas and copied into the card's own canvas, then the normal frame
// is drawn over that corner. The ultimate plays its whole film, with the encore finale when it is evolved.
import { THREE, rand, T, G, fxLayer } from './engine.js';
import { Stage } from './world.js';
import { Bean } from './bean.js';
import { WEAPONS, applyWeaponLvl, EVO_AT } from './weapons.js';
import { AbilitySystem, ULTS, TIERS } from './abilities.js';
import { Cinematics } from './cinematic.js';
import { newMods } from './player.js';
import { PV, PV_ULT, Caster, floatHit } from './shop.js';

const NONE = new Map(), NOINPUT = { reset() {} };
const TINT = { fire: [1, 0.45, 0.1], poison: [0.45, 1, 0.25], ice: [0.75, 0.93, 1], shock: [1, 1, 0.55], bleed: [1, 0.12, 0.2], void: [0.7, 0.3, 1], holy: [1, 0.9, 0.5], blast: [1, 0.6, 0.2], wind: [0.55, 1, 0.8], sonic: [1, 0.4, 0.8], water: [0.4, 0.85, 1], time: [1, 0.9, 0.55], paint: [1, 0.3, 0.85] };

export class AbilityPreview {
  constructor(app) {
    this.app = app; this.r = app.renderer; this.t = 0; this.loopT = 0; this.nextId = 1; this.key = ''; this.casts = 0; this.hitT = 0; this.flashK = 0; this.sound = false; this.title = '';
    const st = this.stage = new Stage(this.r, app.q, { main: false });
    st.fx.numLayer = null;                                  // no damage numbers: they would land on the main screen
    st.scene.background = new THREE.Color('#130e28'); st.scene.fog = new THREE.Fog('#130e28', 22, 55);
    st.hemi.color.set('#a8a6ff'); st.hemi.groundColor.set('#2a1838'); st.hemi.intensity = 1.0; st.sun.color.set('#f0e8ff'); st.sun.intensity = 1.2;
    st.anchors = [{ x: 2, y: 4, z: 3, col: new THREE.Color('#d8d0ff'), i: 2.6, d: 18 }, { x: 6, y: 2, z: -2, col: new THREE.Color('#a77bff'), i: 4, d: 12 }];
    this.fitShadow();
    const g = new THREE.Group(); st.scene.add(g);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 56), T('#2e2650')); floor.rotation.x = -Math.PI / 2; floor.position.set(3, 0, 0); floor.receiveShadow = true; g.add(floor);
    for (const [r, a] of [[13.6, 0.75], [9, 0.16], [5, 0.12]]) { const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.25, r, 72), G('#a77bff', { add: true, opacity: a })); m.rotation.x = -Math.PI / 2; m.position.set(3, 0.02, 0); fxLayer(m); g.add(m); }
    const glow = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.02, 40), G('#3ff0ff', { add: true, opacity: 0.7 })); glow.rotation.x = -Math.PI / 2; glow.position.set(0, 0.03, 0); fxLayer(glow); g.add(glow);
    const back = new THREE.Mesh(new THREE.CircleGeometry(40, 32), T('#17112e')); back.position.set(3, 6, -16); g.add(back);
    this.bean = new Bean({ color: app.me.color, ring: false }); g.add(this.bean.root);
    const tr = st.fx.trail(WEAPONS.basic.col, 0.2); this.bean.trailSink = (k, a, c) => tr.sink(k, a, c); this.trail = tr;
    this.caster = new Caster(this.bean); this.caster.id = 'pv'; this.caster.teleport(0, 0, Math.PI / 2);
    this.enemies = []; this.abil = new AbilitySystem(this); this.cine = new Cinematics(this);
    this.cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40 };
    this.ui = { cine: (on, o) => { this.title = on && o ? o.name : ''; } };
    this.canvas = document.createElement('canvas'); this.canvas.className = 'pvcv'; this.ctx = this.canvas.getContext('2d');
  }
  // a smaller shadow map is plenty for the little arena
  fitShadow() { const S = this.stage.sun.shadow; if (S.mapSize.x !== 1024) { S.mapSize.set(1024, 1024); if (S.map) { S.map.dispose(); S.map = null; } } }
  setQuality(q) { this.stage.setQuality(q); this.fitShadow(); }
  // ---------- the world the ability scripts and films see ----------
  get map() { return null; }
  get fx() { return this.stage.fx; }
  get time() { return this.t; }
  get me() { return 'pv'; }
  get local() { return this.caster; }
  get remotes() { return NONE; }
  get host() { return true; }
  get net() { return null; }
  get input() { return NOINPUT; }
  findE(id) { return this.enemies.find(e => e.id === id); }
  sfx(n, x, z, v = 1, variant) { if (this.sound) this.app.audio.play(n, null, null, v * 0.45, variant); }
  shake(k) { this.stage.shake(k * 0.6); }
  hitstop(t) { this.hitT = Math.max(this.hitT, t * 0.8); }
  flash(col, k) { this.stage.post.fx.flashCol.set(col); this.flashK = Math.max(this.flashK, k * 0.6); }
  hit(pid, hits, o = {}) {
    for (const h of hits) { this.damage(h.e, h.dmg, h.elem, h.kb, h.kx, h.kz, h.up, o); floatHit(h); }
    if (hits.length) this.sfx(o.heavy ? 'heavyhit' : 'hit', 0, 0, 0.8);
  }
  damage(e, dmg, elem = 'normal', kb = 3, kx = 0, kz = 0, up = 0, o = {}) {
    if (!e || e.st === 'dead') return;
    const fx = this.fx, y = 0.9 + (e.y || 0);
    e.hp -= dmg; e.hit = 1; e.hits = (e.hits || 0) + 1;
    fx.burst('hit', e.x, y, e.z, { cols: o.cols, scale: 0.9 }); if (Math.random() < 0.5) fx.burst('goo', e.x, y, e.z, { n: 3 });
    if (elem !== 'normal') e.status = { el: elem, t: 2.2 };
    e.kvx += kx * Math.min(8, kb) * 0.9; e.kvz += kz * Math.min(8, kb) * 0.9; if (up && e.y <= 0) e.vy = up * 0.8;
    if (e.hp <= 0) { e.hp = 0; e.st = 'dead'; e.dead = 0.001; e.kvx = kx * 7; e.kvz = kz * 7; if (e.y <= 0) e.vy = 3; fx.burst('goo', e.x, 0.6, e.z, { n: 14, scale: 1.3 }); this.sfx('zdie', e.x, e.z, 0.8); }
    e.hpf = Math.max(0, e.hp / e.max);
  }
  ultDamage(m) {
    const U = ULTS[m.id];
    for (const [id] of m.tg) { const e = this.findE(id); if (!e || e.st === 'dead') continue; const dx = e.x - m.x, dz = e.z - m.z, d = Math.hypot(dx, dz) || 1; this.damage(e, m.dmg * (0.92 + Math.random() * 0.16), U.elem, 12, dx / d, dz / d, 7, { ult: true }); }
    this.loopT = 1.6;
  }
  // ---------- what it shows ----------
  // wid, slot ('E' 'R' 'T' 'V') and evo (true: the evolved version, false: the normal one)
  show(wid, slot, evo) {
    const key = wid + slot + (evo ? 1 : 0); if (key === this.key) return; this.key = key;
    this.wid = wid; this.slot = slot; this.evo = !!evo; this.aid = WEAPONS[wid].abil['ERTV'.indexOf(slot)];
    this.reset();
    this.caster.wid = wid; this.bean.setWeapon(wid); this.bean.setColor(this.app.me.color); this.trail.setCols(WEAPONS[wid].col);
    this.spawnPeas(); this.loopT = 0.55;
  }
  replay() { if (!this.wid) return; this.reset(); this.spawnPeas(); this.loopT = 0.35; }
  reset() {
    this.abil.clear(true); if (this.cine.active) this.cine.end(); this.cine.m = null; this.title = '';
    this.caster.busyWeapon = 0; this.caster.vanishT = 0; this.bean.stopAct(); this.bean.showWeapon(true); this.enemies.length = 0; this.stage.fx.clear(); this.stage.post.fx.flash = 0; this.flashK = 0;
  }
  // the weapon level the cast runs at: the level it evolves at, or one below
  mods() { return applyWeaponLvl(newMods(), this.evo ? EVO_AT[this.slot] : EVO_AT[this.slot] - 1); }
  spawnPeas() {
    this.enemies.length = 0; this.casts = 0;
    const W = WEAPONS[this.wid], def = this.slot === 'V' ? ULTS[this.aid] : null, base = W.dmg * (def ? def.mul : 2.4) * (this.evo ? 1.5 : 1);
    const k = [0.45, 0.8, 1.4, 2.2, 3.4].sort(() => Math.random() - 0.5), models = [0, 1, 3, 4, 7, 9, 2, 5].sort(() => Math.random() - 0.5);
    (PV[this.aid] || PV_ULT).forEach(([dx, dz], i) => {
      const hp = Math.max(6, Math.round(base * k[i]));
      this.enemies.push({ id: this.nextId++, v: models[i], x: dx, y: 0, z: dz, rot: -Math.PI / 2 + rand(-0.3, 0.3), scale: 1, phase: rand(0, 9), walk: 0, atk: 0, hit: 0, dead: 0, wob: 0, seed: Math.random(), spawn: 0, tint: [0, 0, 0, 0], hpf: 1, bar: true, st: 'rise', r: 0.55, hp, max: hp, kvx: 0, kvz: 0, vy: 0, elite: false, kind: 'walker', K: { heavy: false } });
    });
    this.caster.teleport(0, 0, Math.PI / 2);
  }
  // the first cast aims straight ahead, a second or third one goes after the peas it missed
  cast() {
    const c = this.caster, live = this.enemies.filter(e => e.st !== 'dead'); if (!live.length) return;
    const missed = live.filter(e => !e.hits); let tx = c.x + 4.5, tz = c.z;
    if (this.casts > 0 && missed.length) { tx = 0; tz = 0; for (const e of missed) { tx += e.x; tz += e.z; } tx /= missed.length; tz /= missed.length; }
    const yaw = Math.atan2(tx - c.x, tz - c.z); this.casts++; c.yaw = yaw;
    if (this.slot === 'V') {
      const U = ULTS[this.aid];
      this.cine.start({ pid: 'pv', wid: this.wid, id: this.aid, x: c.x, z: c.z, yaw, seed: 1, tg: live.map(e => [e.id, e.x, e.z]), dmg: WEAPONS[this.wid].dmg * U.mul * (this.evo ? TIERS.V.dmg : 1), ev: this.evo ? 1 : 0, at: 0 });
      this.loopT = 99;
    } else {
      this.abil.cast(c, this.aid, { x: c.x, z: c.z, yaw, ax: tx, az: tz, seed: (Math.random() * 1e9) | 0, own: true, mods: this.mods() });
      this.loopT = this.evo ? 3.2 : 2.8;
    }
  }
  stepPeas(dt) {
    let alive = 0;
    for (const e of this.enemies) {
      e.hit = Math.max(0, e.hit - dt * 5); e.phase += dt * 2;
      if (e.floatT > 0 && e.st !== 'dead') { e.floatT -= dt; e.y += (2.2 + Math.sin(e.phase + e.floatT * 3) * 0.18 - e.y) * Math.min(1, dt * 5); e.vy = 0; }
      else if (e.y > 0 || e.vy > 0) { e.vy -= 30 * dt; e.y += e.vy * dt; if (e.y <= 0) { e.y = 0; e.vy = 0; } }
      e.x += e.kvx * dt; e.z += e.kvz * dt; const kd = Math.exp(-(e.y > 0 ? 1.5 : 6) * dt); e.kvx *= kd; e.kvz *= kd;
      if (e.st === 'rise') { e.spawn = Math.min(1, e.spawn + dt / 0.6); if (e.spawn >= 1) e.st = 'move'; }
      else if (e.st === 'dead') e.dead = Math.min(1.25, e.dead + dt / 0.8);
      else alive++;
      const t = e.tint; if (e.status && e.status.t > 0 && e.st !== 'dead') { e.status.t -= dt; const C = TINT[e.status.el] || [1, 1, 1]; t[0] = C[0]; t[1] = C[1]; t[2] = C[2]; t[3] = 0.35 * Math.min(1, e.status.t); } else t[3] = 0;
    }
    return alive;
  }
  // ---------- every frame (only while the card shows it) ----------
  update(rdt) {
    if (!this.wid) return;
    const S = this.stage, cine = this.cine.active;
    let dt = rdt; if (this.hitT > 0) { this.hitT -= rdt; dt *= 0.1; }
    this.t += dt;
    if (cine) this.cine.update(rdt);
    else {
      this.cam.pos.set(3.3, 4.7, 7.6); this.cam.look.set(3.3, 0.5, 0.2); this.cam.fov = 40; S.cineCam = this.cam;
      this.abil.update(dt); this.caster.update(dt);
      const alive = this.stepPeas(dt);
      this.loopT -= dt;
      if (this.loopT <= 0 && !(this.loopT > -5 && this.abil.ctxs.some(x => x.busy))) {   // let a long ability finish first
        const missed = this.enemies.some(e => e.st !== 'dead' && !e.hits);
        if (!alive || this.cine.m || this.casts >= 3 || (this.casts > 0 && !missed)) { this.cine.m = null; this.abil.clear(true); this.title = ''; this.spawnPeas(); this.loopT = 0.8; }
        else this.cast();
      }
    }
    if (cine) this.stepPeas(this.cine.fxDt);
    const F = S.post.fx;
    if (this.flashK > 0) { this.flashK = Math.max(0, this.flashK - rdt * 2.5); if (!cine) F.flash = this.flashK; }
    if (!cine) { F.dark *= 0.9; F.sat += (1 - F.sat) * 0.1; F.vign = 0.4; F.tintK *= 0.9; F.aberr = 0; F.impact = 0; }
    S.update(rdt, cine ? this.cine.fxDt : dt, 3, 0);
    S.drawEnemies(this.enemies);
    if (Math.random() < 0.25) S.fx.spawn({ x: rand(-6, 12), y: rand(0.2, 4), z: rand(-6, 5), vx: rand(-0.2, 0.2), vy: rand(0.1, 0.4), vz: 0, life: 3, s0: 0.08, s1: 0.02, col: '#b98bff', a: 0.8, f: 0, fin: 0.3, fpow: 1, drag: 0.2 });
  }
  // draw it into a free corner of the main canvas and copy that into the card's canvas (before the main frame is drawn)
  draw() {
    const cv = this.canvas; if (!this.wid || !cv.isConnected) return;
    const b = cv.getBoundingClientRect(); if (b.width < 24 || b.height < 14 || b.bottom < 0 || b.top > innerHeight) return;
    const pr = this.r.getPixelRatio(), k = Math.min(1, 1.5 / pr), w = Math.max(8, Math.floor(b.width * k)), h = Math.max(8, Math.floor(b.height * k));
    const pw = Math.floor(w * pr), ph = Math.floor(h * pr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    this.stage.render({ x: 0, y: 0, w, h });
    this.ctx.drawImage(this.r.domElement, 0, 0, pw, ph, 0, 0, pw, ph);
  }
}
