// Random funny things that happen: crow beans raid the field, a ripe veggie grows legs and runs off, a
// giant jelly bean bounces through the farm, the mole bean steals seeds, Snoozy sleepwalks over,
// shooting stars land, lightning zaps a crop golden, rainbows bring luck, and the village dances.
import { THREE, T, clamp, damp, dampAngle, rand, pick, bus } from './engine.js';
import { creatureModel } from './creatures.js';
import { produceModel } from './crops.js';
import { tileCenter, gridAt } from './farm.js';
import { CROPS, ITEMS, BASIC_CROPS } from './data.js';
import { FARM, AREAS } from './world.js';
import { Bean, beanGeometry } from './bean.js';

export class Events {
  constructor(G) { this.G = G; this.cur = []; this.t = 20; this.lastHour = -1; }
  has(kind) { return this.cur.some(e => e.kind === kind); }
  onFarm() { const p = this.G.player.pos; return p.x > AREAS.farm.x0 - 4 && p.x < AREAS.farm.x1 + 8 && p.z > AREAS.farm.z0 - 4 && p.z < AREAS.farm.z1 + 4; }
  planted() { return this.G.farm.plants().map(([k, p]) => ({ k, p })); }
  protectedAt(x, z) { return this.G.S.builds.some(b => b.type === 'scarecrow' && (() => { const c = tileCenter(b.i, b.j); return Math.hypot(c.x - x, c.z - z) < 7; })()); }

  update(dt, ctx) {
    const G = this.G, S = G.S;
    this.cur = this.cur.filter(e => e.update(dt, ctx) !== false);
    // roll for a new event now and then
    this.t -= dt;
    if (this.t <= 0) {
      this.t = rand(35, 70);
      if (this.cur.length || G.ui.blocking()) return;
      const h = ctx.hours, day = h > 7 && h < 18, night = ctx.night > 0.6, list = [];
      const plots = this.planted();
      if (day && this.onFarm() && plots.length >= 3) list.push(['crows', 3]);
      if (this.onFarm() && plots.some(o => G.farm.ready(o.p))) list.push(['runaway', 2]);
      if (day && this.onFarm()) list.push(['bounce', 1.5]);
      if (this.onFarm() && this.planted().length) list.push(['mole', 1.5]);
      if (this.onFarm()) list.push(['star', 0.8]);
      if (!list.length || Math.random() < 0.35) return;
      let r = rand(0, list.reduce((a, b) => a + b[1], 0));
      for (const [k, w] of list) { r -= w; if (r <= 0) { this.start(k); break; } }
    }
  }
  start(kind) {
    const f = this['ev_' + kind]; if (!f) return;
    const e = f.call(this); if (!e) return;
    e.kind = kind; this.cur.push(e); this.G.S.stats.events++;
    bus.emit('event', { kind });
  }

  // ---------- crow beans ----------
  ev_crows() {
    const G = this.G, targets = this.planted().filter(o => !this.protectedAt(o.p.x, o.p.z));
    if (!targets.length) { G.ui.toast('🎎 Your Scare-Bean kept the crow beans away!', 'good'); return null; }
    G.ui.toast('🐦 Crow Beans are raiding your crops! Run at them to chase them off!', 'alert'); G.sfx.alert();
    const crows = [];
    for (let k = 0; k < Math.min(3 + Math.floor(G.S.level / 4), targets.length, 6); k++) {
      const o = pick(targets), c = { x: o.p.x, z: o.p.z }, M = creatureModel('crow');
      M.root.scale.setScalar(1.15); G.scene.add(M.root);
      crows.push({ M, o, x: c.x + rand(-0.3, 0.3), z: c.z + rand(-0.3, 0.3), y: 14 + rand(0, 6), t: rand(0, 2), state: 'in', eat: 0, fx: rand(-1, 1) });
    }
    let left = crows.length;
    return {
      update: (dt) => {
        for (const c of crows) {
          if (c.state === 'gone') continue;
          c.t += dt;
          const M = c.M, P = G.player.pos;
          if (c.state === 'in') { c.y = Math.max(0, c.y - dt * 9); if (c.y <= 0) c.state = 'eat'; }
          if (c.state === 'eat') {
            c.eat += dt;
            M.body.rotation.x = Math.max(0, Math.sin(c.t * 9)) * 0.6;
            if (c.eat > 14) { G.farm.nibble(c.o.k, 0.3); G.ui.toast('🐦 A crow bean nibbled your ' + (CROPS[c.o.p.c]?.name || 'crop') + '!', 'bad'); c.state = 'out'; }
            if (Math.hypot(P.x - c.x, P.z - c.z) < 1.9) {
              c.state = 'out'; G.fx.burst('feather', c.x, 0.4, c.z, 6); G.sfx.creature('crow'); G.addXP(4);
              if (Math.random() < 0.6) G.creatures.addDrop({ item: 'feather', x: c.x, z: c.z, from: 'event' });
              G.player.bean.say('happy', 1);
            }
          }
          if (c.state === 'out') { c.y += dt * 7; c.x += c.fx * dt * 4; if (c.y > 16) { c.state = 'gone'; M.root.removeFromParent(); left--; } }
          M.root.position.set(c.x, c.y + (c.state === 'eat' ? 0 : Math.sin(c.t * 10) * 0.1), c.z);
          M.wings.forEach((w, i) => w.rotation.z = c.state === 'eat' ? 0 : Math.sin(c.t * 28) * 0.9 * (i ? 1 : -1));
          M.root.rotation.y = c.state === 'eat' ? Math.atan2(P.x - c.x, P.z - c.z) * 0 + c.fx : c.fx * 2;
        }
        if (left <= 0) { G.ui.toast('🐦 The crow beans are gone!', 'good'); return false; }
      }
    };
  }

  // ---------- runaway veggie ----------
  ev_runaway() {
    const G = this.G, ready = this.planted().filter(o => G.farm.ready(o.p));
    if (!ready.length) return null;
    const o = pick(ready), crop = o.p.c, c = { x: o.p.x, z: o.p.z };
    const saved = { ...o.p }; G.farm.remove(o.k);          // it hops out of the soil
    const g = new THREE.Group(), pm = produceModel(crop); pm.scale.setScalar(1.8); pm.position.y = 0.7; g.add(pm);
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.25, 3, 6), T('#5cc94a')); l.position.set(s * 0.12, 0.2, 0); g.add(l); g.userData['l' + s] = l; }
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), T('#ffffff')); e.position.set(s * 0.12, 0.85, 0.3); g.add(e); const i2 = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), T('#1b2233')); i2.position.set(s * 0.12, 0.85, 0.37); g.add(i2); }
    g.traverse(m => { if (m.isMesh) m.castShadow = true; }); G.scene.add(g);
    G.ui.toast('🏃 Your ' + CROPS[crop].name + ' grew legs and ran away! Catch it!', 'alert'); G.sfx.boing(); G.fx.burst('soil', c.x, 0, c.z, 10);
    const st = { x: c.x, z: c.z, t: 0, vx: 0, vz: 0 };
    return {
      update: (dt) => {
        st.t += dt;
        const P = G.player.pos, dx = st.x - P.x, dz = st.z - P.z, d = Math.hypot(dx, dz);
        // run away from the bean, with a silly zig-zag
        let ax = dx / Math.max(d, 0.1) * (d < 7 ? 1 : 0.2) + Math.sin(st.t * 2.3) * 0.6, az = dz / Math.max(d, 0.1) * (d < 7 ? 1 : 0.2) + Math.cos(st.t * 1.7) * 0.6;
        const L = Math.hypot(ax, az) || 1, sp = d < 7 ? 4.6 : 2;
        st.vx = damp(st.vx, ax / L * sp, 4, dt); st.vz = damp(st.vz, az / L * sp, 4, dt);
        const nx = st.x + st.vx * dt, nz = st.z + st.vz * dt;
        if (G.world.walkable(nx, nz) && Math.abs(nx) < 26 && Math.abs(nz) < 24) { st.x = nx; st.z = nz; } else { st.vx *= -1; st.vz *= -1; }
        g.position.set(st.x, Math.abs(Math.sin(st.t * 14)) * 0.15, st.z); g.rotation.y = Math.atan2(st.vx, st.vz);
        g.userData['l-1'].rotation.x = Math.sin(st.t * 18) * 0.8; g.userData.l1.rotation.x = -Math.sin(st.t * 18) * 0.8;
        if (d < 1.3) {
          g.removeFromParent(); const n = 3; G.give(crop, n); G.addXP(15); G.sfx.harvest(true); G.fx.burst('confetti', st.x, 0.3, st.z, 18);
          G.ui.toast('🎉 Caught it! +' + n + ' ' + CROPS[crop].name, 'good'); G.player.bean.play('celebrate'); G.player.lock = 1.2;
          if (CROPS[crop].regrow && !G.farm.spotCheck(saved.x, saved.z, crop)) { G.S.plots[o.k] = { ...saved, g: 0 }; G.farm.rebuildSoil(); }
          bus.emit('harvest', { crop, n }); return false;
        }
        if (st.t > 40) { g.removeFromParent(); if (!G.farm.spotCheck(saved.x, saved.z, crop)) { G.S.plots[o.k] = saved; G.farm.rebuildSoil(); } G.ui.toast('The ' + CROPS[crop].name + ' got tired and hopped back into its plot.', 'info'); return false; }
      }
    };
  }

  // ---------- the giant bouncy jelly bean ----------
  ev_bounce() {
    const G = this.G, P = G.player.pos;
    const m = new THREE.Mesh(beanGeometry({ H: 2.4, rb: 1.0, rt: 0.9, bend: 0.15 }, 28, 20), T(pick(['#ff6fb5', '#5ad1ff', '#ffd23a', '#7dff8a']), { emissive: '#331133', ei: 0.1 }));
    m.castShadow = true; const g = new THREE.Group(); g.add(m); m.position.y = -1.2; m.rotation.z = Math.PI / 2; G.scene.add(g);
    const side = Math.random() < 0.5 ? -1 : 1, st = { x: P.x - side * 26, z: P.z + rand(-4, 4), t: 0, used: 0 };
    G.ui.toast('🫘 A giant bouncy jelly bean is rolling through! Jump on it!', 'alert'); G.sfx.boing();
    return {
      update: (dt) => {
        st.t += dt; st.x += side * 2.6 * dt;
        const y = 1.1 + Math.abs(Math.sin(st.t * 2.6)) * 1.2;
        g.position.set(st.x, y, st.z); m.rotation.x += dt * 3 * side;
        g.scale.set(1, 1 + Math.cos(st.t * 5.2) * 0.06, 1);
        if (Math.abs(Math.sin(st.t * 2.6)) < 0.05 && Math.random() < 0.5) G.fx.burst('dust', st.x, 0, st.z, 4);
        const pp = G.player.pos, d = Math.hypot(pp.x - st.x, pp.z - st.z);
        st.used -= dt;
        if (d < 2.1 && pp.y < y + 1.4 && st.used <= 0) {
          st.used = 1.2; G.player.vy = 15; G.player.grounded = false; G.sfx.boing(); G.player.bean.play('celebrate');
          const coins = 8 + Math.floor(Math.random() * 18); G.addCoins(coins); G.fx.burst('coin', pp.x, pp.y + 1, pp.z, 8); G.cam.shake(0.5);
        }
        if (st.t > 22) { g.removeFromParent(); return false; }
      }
    };
  }

  // ---------- the mole bean ----------
  ev_mole() {
    // it pops up next to young crops (or anywhere in the garden)
    const G = this.G, F = G.farm, young = this.planted().filter(o => F.stageOf(o.p) < 2), r = F.rect;
    const tiles = young.length ? young.map(o => ({ x: o.p.x + 0.6, z: o.p.z + 0.3 })) : Array.from({ length: 6 }, () => ({ x: rand(r.x0 + 1, r.x1 - 1), z: rand(r.z0 + 1, r.z1 - 1) }));
    const M = creatureModel('mole'); G.scene.add(M.root); M.root.scale.setScalar(1.3);
    const st = { t: 0, up: 0, hops: 0, tile: pick(tiles), whacked: false, stole: false };
    G.ui.toast('🕳️ A Mole Bean is digging in your field! Bonk it (E) when it pops up!', 'alert');
    return {
      whack: () => { if (st.up > 0.5 && !st.whacked) { st.whacked = true; return true; } return false; },
      pos: () => st.tile,
      update: (dt) => {
        st.t += dt; const c = st.tile, cyc = st.t % 4;
        st.up = cyc < 0.4 ? cyc / 0.4 : cyc < 2.6 ? 1 : cyc < 3 ? 1 - (cyc - 2.6) / 0.4 : 0;
        M.root.position.set(c.x, -0.9 + st.up * 0.9, c.z); M.root.rotation.y = Math.atan2(G.player.pos.x - c.x, G.player.pos.z - c.z);
        if (cyc > 3.0 && cyc - dt <= 3.0) { st.hops++; G.fx.burst('soil', c.x, 0, c.z, 6); if (!st.stole && st.hops === 2) { const seeds = Object.keys(G.S.inv).filter(k => k.endsWith('_seed')); if (seeds.length) { const s = pick(seeds); G.take(s, 1); st.stole = true; G.ui.toast('🕳️ The mole bean stole a ' + ITEMS[s].name.replace(' Seeds', '') + ' seed!', 'bad'); } } st.tile = pick(tiles); }
        if (cyc < 0.05 && st.t > 0.1) G.fx.burst('soil', c.x, 0, c.z, 6);
        const d = Math.hypot(G.player.pos.x - c.x, G.player.pos.z - c.z);
        if (st.whacked || (d < 0.9 && st.up > 0.6)) {
          M.root.removeFromParent(); G.fx.burst('heart', c.x, 0.6, c.z, 4); G.sfx.boing(); G.addXP(12);
          const s = pick(BASIC_CROPS.filter(k => CROPS[k].lvl <= G.S.level)); G.give(s + '_seed', 3);
          G.ui.toast('🕳️ Bonk! The mole bean said sorry and gave you 3 ' + CROPS[s].name + ' seeds.', 'good'); return false;
        }
        if (st.hops > 6) { M.root.removeFromParent(); G.ui.toast('The mole bean dug away to bother someone else.', 'info'); return false; }
      }
    };
  }

  // ---------- Snoozy sleepwalks to your farm ----------
  ev_sleepwalk() {
    const G = this.G, v = G.npcs.get('snoozy'); if (!v) return null;
    const st = { t: 0, x: FARM.sign.x - 2, z: FARM.sign.z - 1, done: false };
    v.sleepwalk = true; v.path = []; v.place(st.x, st.z, 0); v.setVisible(true);
    G.ui.toast('😴 Snoozy is sleepwalking on your farm! Talk to him to wake him up.', 'alert');
    return {
      update: (dt) => {
        st.t += dt;
        if (!v.talking && !st.done) {
          const tx = st.x + Math.sin(st.t * 0.3) * 6, tz = st.z + Math.sin(st.t * 0.21) * 5 - 4;
          v.pos.x = damp(v.pos.x, tx, 0.8, dt); v.pos.z = damp(v.pos.z, tz, 0.8, dt); v.yaw = Math.atan2(tx - v.pos.x, tz - v.pos.z);
          v.bean.root.position.copy(v.pos); v.bean.root.rotation.set(0, v.yaw, 0);
          if (!v.bean.act || v.bean.act.name !== 'sleepwalk') v.bean.play('sleepwalk', { loop: true });
          v.bean.update(dt, { speed: 0, grounded: true });
          if (Math.random() < dt) G.fx.burst('z', v.pos.x, 2, v.pos.z, 1);
        }
        if (v.wokeUp) { v.wokeUp = false; st.done = true; }
        if (st.done || st.t > 120) { v.sleepwalk = false; G.npcs.settle(G.hours); return false; }
      }
    };
  }

  // ---------- a shooting star lands ----------
  ev_star() {
    const G = this.G, P = G.player.pos, x = clamp(P.x + rand(-10, 10), -24, 24), z = clamp(P.z + rand(-8, 8), -22, 22);
    if (!G.world.walkable(x, z)) return null;
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.4), T('#fff07a', { emissive: '#ffd23a', ei: 1.4 })); G.scene.add(s);
    const st = { t: 0, x0: x + 30, y0: 40, z0: z - 30 };
    G.ui.toast('🌠 A shooting star! It landed nearby...', 'alert'); G.sfx.alert();
    return {
      update: (dt) => {
        st.t += dt; const k = Math.min(1, st.t / 1.6);
        s.position.set(st.x0 + (x - st.x0) * k, st.y0 + (G.world.groundY(x, z) + 0.4 - st.y0) * k, st.z0 + (z - st.z0) * k); s.rotation.y += dt * 5;
        G.fx.burst('sparkle', s.position.x, s.position.y - 0.5, s.position.z, 2, { color: '#fff07a' });
        if (k >= 1) { s.removeFromParent(); G.cam.shake(0.4); G.fx.burst('sparkle', x, 0.3, z, 24); G.creatures.addDrop({ item: 'star_fragment', x, z, from: 'event' }); return false; }
      }
    };
  }

  // ---------- lightning zaps a crop ----------
  zap() {
    const G = this.G; if (!this.onFarm() || Math.random() > 0.35) return;
    const list = this.planted().filter(o => (o.p.r || 0) < 4); if (!list.length) return;
    const o = pick(list), c = { x: o.p.x, z: o.p.z };
    G.farm.zap(o.k); G.sfx.zap(); G.cam.shake(0.8);
    G.fx.burst('sparkle', c.x, 0.5, c.z, 30, { color: '#fff07a' });
    G.ui.toast('⚡ ZAP! Lightning hit your ' + (CROPS[o.p.c].short || CROPS[o.p.c].name) + '... it turned *LEGENDARY*!', 'good');
    G.player.bean.play('surprised');
  }
}
