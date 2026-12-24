// Threads of Time: what is done in one age shows in the others. The first thread is Orin's acorn: planted in the
// Cradle on Sunfield in Year 0, it is the Firstday Oak of Whisperwood in Year 1,024 and the oldest living thing
// in Neon City in Year 12,000. This keeps each age's oak site (world/oak.js) in step with the save, offers the
// planting at the Cradle and the things to read, and plays the films: the acorn going in (the Cradle's runes
// light one by one, the sapling springs up, a day flies past), and the first sight of the grown oak in the
// forest and in the city. The words and the quest are in threads_story.js.
// The second thread is the Keepers' Door in the Ruins of Aldermoor (vault.js): the Windharps of Year 0 and the
// Heartline Relays of Year 12,000 open it together. The third is the strip of red (ribbon.js): the dragon eggs saved in
// Year 0, a very old dragon in Year 1,024 and a square full of ribbons in Year 12,000.
import { THREE, clamp, lerp, smooth, TAU } from '../core/engine.js';
import { OakSite, OAK } from '../world/oak.js';
import { Cinema, titleCard } from './cinema.js';
import { has } from './story.js';
import './threads_story.js';
import { Vault } from './vault.js';
import { Ribbon } from './ribbon.js';

const V3 = THREE.Vector3;

export class Threads {
  constructor(app) {
    this.app = app; this.sites = {}; this.vault = new Vault(this); this.ribbon = new Ribbon(this);
    app.bus.on('era', ({ id }) => this.build(id));
  }
  get F() { return this.app.prog.flags; }
  planted() { return !!this.F.oakPlanted; }
  // build an age's site the first time it is played (before its chests: one of them sits up in the oak)
  build(id) {
    if (id === 'end') return;      // (no oak has ever grown behind the last year)
    if (this.sites[id]) { this.sync(id); return; }
    const E = this.app.eras[id]; if (!E) return;
    const s = this.sites[id] = new OakSite(E, id); E.oak = s;
    if (id === 'forest') this.vault.build(E);
    this.ribbon.build(id, E);
    this.sync(id);
  }
  sync(id) { const s = this.sites[id]; if (s) s.sync(this.planted()); if (id === 'forest') this.vault.sync(); this.ribbon.sync(id); }
  syncAll() { for (const id in this.sites) this.sync(id); }
  site() { return this.app.era ? this.sites[this.app.era.id] || null : null; }
  update(dt) {
    const s = this.site(); if (!s) return;
    s.update(dt); this.vault.update(dt); this.ribbon.update(dt);
    // the first time Sprig comes close to the grown oak in the forest or the city: a film
    const app = this.app, P = app.player;
    if (s.age === 'sky' || !s.planted || app.state !== 'play' || app.director || P.inCombat || P.mode === 'ko' || (app.boss && app.boss.awake)) return;
    const key = s.age === 'forest' ? 'oakSeenForest' : 'oakSeenCity';
    if (this.F[key]) return;
    const d = Math.hypot(P.pos.x - s.x, P.pos.z - s.z);
    if (d < 85 && !P.ride && P.ground) this.reveal(s, key);
  }
  // ---------- something to do close by: plant the acorn, or read the stones ----------
  near(P) {
    const s = this.site(); if (!s || this.busy) return null;
    const v = this.vault.near(P) || this.ribbon.near(P); if (v) return v;
    const p = P.pos;
    if (s.age === 'sky') {
      const c = s.centre, d = Math.hypot(p.x - c.x, p.z - c.z);
      if (d > 3.0 || Math.abs(p.y - c.y) > 2.2) return null;
      if (!s.planted && has(this.app, 'acorn')) return { kind: 'plant', html: 'Plant <b>Orin\'s Acorn</b> in the Cradle' };
      return { kind: 'read', who: this.cradleWho || (this.cradleWho = { id: 'cradle', name: 'the Cradle', verb: 'Look at', pos: c.clone().setY(c.y + 1.4), at: c.clone() }) };
    }
    let best = null, bd = 2.6;
    for (const t of s.readables()) { const d = Math.hypot(t.at.x - p.x, t.at.z - p.z); if (d < bd && Math.abs(t.at.y - p.y) < 2) { bd = d; best = t; } }
    return best ? { kind: 'read', who: best } : null;
  }
  promptFor(th) { return th.kind === 'plant' ? th.html : th.who.verb + ' <b>' + th.who.name + '</b>'; }
  // the map's markers for this age's threads (once Sprig has been near them)
  mapMarks() { return [...this.oakMarks(), ...this.vault.mapMarks(), ...this.ribbon.mapMarks()]; }
  oakMarks() {
    const s = this.site(), X = this.app.explore; if (!s || !X || !X.seen(s.x, s.z)) return [];
    const [kind, name, sub] = {
      sky: s.planted ? ['oak', 'The Cradle', 'Orin\'s acorn grows here'] : ['cradle', 'The Cradle', 'Seven stones, waiting for something'],
      forest: s.planted ? ['oak', 'The Firstday Oak', 'Planted in Year 0 · climb it to the Acorn Loft'] : ['cradle', 'The Cradle Stones', 'Seven old stones in a ring'],
      city: s.planted ? ['oak', 'The Firstday Oak', 'The oldest living thing in Neon City'] : ['cradle', 'The Cradle Stones', 'Older than the city']
    }[s.age];
    return [{ kind, x: s.x, z: s.z, r: s.planted && s.age !== 'sky' ? 13 : 11, name, sub }];
  }
  use(th) {
    if (th.kind === 'plant') this.plant();
    else if (th.kind === 'vault') this.vault.use(th);
    else if (th.kind === 'ribbon') this.ribbon.use(th);
    else this.app.dialogue.open(th.who);
  }
  // ---------- the acorn goes in ----------
  plant() {
    const app = this.app, s = this.sites.sky, Pl = app.player; if (!s || s.planted) return;
    this.busy = true;
    const c = s.centre, toP = new V3(Pl.pos.x - c.x, 0, Pl.pos.z - c.z);
    if (toP.lengthSq() < 0.04) toP.set(Math.cos(s.door), 0, Math.sin(s.door));
    toP.normalize();
    const side = new V3(-toP.z, 0, toP.x), from = Pl.pos.clone(), stand = c.clone().addScaledVector(toP, 1.75).setY(app.era.groundAt(c.x + toP.x * 1.75, c.z + toP.z * 1.75));
    const yaw = Math.atan2(-toP.x, -toP.z), t0 = app.sky.time;
    // the acorn: a little glowing nut with its cap, held up in Sprig's hands, then set in the bed
    const nut = new THREE.Group();
    nut.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8).scale(1, 1.3, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd25a').multiplyScalar(1.6), toneMapped: false })));
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 5, 0, TAU, 0, Math.PI * 0.5).scale(1, 0.7, 1), new THREE.MeshLambertMaterial({ color: '#6b4a2c' })); cap.position.y = 0.085; nut.add(cap);
    nut.visible = false; app.scene.add(nut);
    const bed = c.clone().setY(c.y + 0.28);
    let runes = 0, grown = false, sunk = false;
    const look = (y) => c.clone().setY(c.y + y);
    new Cinema(app, {
      skipAfter: 1.4, mood: 'film',
      shots: [
        // across the bed: Sprig kneels on the far side, the acorn in both hands
        { dur: 2.8, from: [c.clone().addScaledVector(toP, -3.4).addScaledVector(side, 2.4).setY(c.y + 1.7), stand.clone().setY(c.y + 1.0)], to: [c.clone().addScaledVector(toP, -2.7).addScaledVector(side, 1.5).setY(c.y + 1.2), c.clone().addScaledVector(toP, 0.7).setY(c.y + 0.7)] },
        // round the outside of the ring, just over the stones, as their runes light one after another
        { dur: 2.3, cam: (k) => { const a = Math.atan2(toP.z, toP.x) + Math.PI + lerp(-0.55, 0.75, k), r = 8.6; return [new V3(c.x + Math.cos(a) * r, c.y + 4.0 - k * 0.8, c.z + Math.sin(a) * r), look(0.9)]; } },
        // low and close: the sapling springs up
        { dur: 1.9, from: [c.clone().addScaledVector(side, -2.4).addScaledVector(toP, 1.1).setY(c.y + 0.7), look(1.2)], to: [c.clone().addScaledVector(side, -2.9).addScaledVector(toP, 1.3).setY(c.y + 1.0), look(1.7)] },
        // up and away over Sunfield while a whole day flies past
        { dur: 3.0, ease: 'inOut', from: [c.clone().addScaledVector(toP, 6).setY(c.y + 3), look(1)], to: [c.clone().addScaledVector(toP, 42).addScaledVector(side, 18).setY(c.y + 52), look(0)] },
        { dur: 2.2, from: [c.clone().addScaledVector(toP, 42).addScaledVector(side, 18).setY(c.y + 52), look(0)], to: [c.clone().addScaledVector(toP, 46).addScaledVector(side, 22).setY(c.y + 58), look(2)] }
      ],
      captions: [{ at: 7.3, until: 9.4, text: 'Seeds are patient. This one has a thousand years to wait.', cls: 'story' }],
      events: [
        { at: 0.05, fn: () => app.bus.emit('plantStart', { id: 'cradle' }) },
        { at: 2.55, fn: (C) => { sunk = true; app.fx.burst('gold', bed.x, bed.y + 0.2, bed.z, 30, 4, { up: 1 }); app.fx.ring('star', bed.x, bed.y, bed.z, 0.4, 18, 5, { vy: 0.2 }); app.bus.emit('seedPlant', { id: 'cradle' }); C.shake = 0.15; } },
        { at: 5.0, fn: (C) => { app.bus.emit('oakGrow'); app.fx.ring('gold', c.x, c.y + 0.5, c.z, 1.2, 40, 7, { vy: 0.6 }); app.fx.burst('leaf', c.x, c.y + 1.5, c.z, 26, 3.5, { up: 1.2 }); app.fx.burst('petal', c.x, c.y + 2, c.z, 30, 5, { up: 1.1 }); C.shake = 0.3; } },
        { at: 7.1, fn: () => app.bus.emit('timeLapse') },
        { at: 9.2, fn: () => { titleCard('A THREAD OF TIME', 'THE FIRST OAK', 'What is planted in Year 0 does not stay in Year 0', 3600, 'thread'); app.bus.emit('threadTied'); } }
      ],
      update: (dt, t) => {
        // Sprig walks in, kneels, cheers
        const wk = clamp(t / 0.7, 0, 1); Pl.pos.lerpVectors(from, stand, wk * wk * (3 - 2 * wk)); if (Pl.vel) Pl.vel.set(0, 0, 0);
        Pl.yaw = yaw; Pl.rig.root.rotation.set(0, yaw, 0);
        Pl.forceMode = t > 0.7 && t < 2.7 ? 'plant' : t > 5.2 && t < 7.0 ? 'cheer' : null;
        Pl.pose = t > 0.7 && t < 1.5 ? { h0: new V3(-0.14, 0.95, 0.34), h1: new V3(0.14, 0.95, 0.34), lean: -0.1 } : null;
        // the acorn: in Sprig's hands, then over the bed, then down into it
        if (t > 0.8 && !sunk) {
          nut.visible = true; nut.rotation.y += dt * 2.5;
          const hand = new V3(Pl.pos.x + Math.sin(yaw) * 0.42, Pl.pos.y + 1.1, Pl.pos.z + Math.cos(yaw) * 0.42);
          const k = clamp((t - 1.4) / 0.8, 0, 1), e = k * k * (3 - 2 * k), down = clamp((t - 2.2) / 0.35, 0, 1);
          nut.position.lerpVectors(hand, bed, e); nut.position.y += Math.sin(e * Math.PI) * 0.7 - down * 0.32;
          if (Math.random() < dt * 30) app.fx.one('gold', nut.position.x, nut.position.y, nut.position.z, (Math.random() - 0.5) * 0.3, 0.3, (Math.random() - 0.5) * 0.3);
        } else nut.visible = false;
        // the seven runes, one after another
        if (t > 2.8) {
          const k = clamp((t - 2.8) / 2.1, 0, 1); s.lightRunes(k);
          const n = Math.min(7, Math.floor(k * 7 + 0.0001));
          while (runes < n) { const p = s.runePos[runes]; app.fx.burst('gold', p.x, p.y, p.z, 10, 1.8, { up: 0.6 }); app.bus.emit('cradleRune', { i: runes }); runes++; }
        }
        // the sapling
        if (t > 5.0) { s.grow(clamp((t - 5.0) / 1.5, 0, 1)); grown = true; if (Math.random() < dt * 20) app.fx.one('gold', c.x + (Math.random() - 0.5) * 2, c.y + 0.4 + Math.random() * 2.5, c.z + (Math.random() - 0.5) * 2, 0, 0.6, 0, { life: 1.2 }); }
        // a whole day flies past
        if (t > 7.0) app.sky.time = (t0 + 24 * smooth(7.0, 10.0, t)) % 24;
      },
      onEnd: () => {
        nut.removeFromParent(); Pl.forceMode = null; Pl.pose = null; app.sky.time = t0; titleCard(null);
        if (!grown) s.grow(1);
        this.planted0();
      }
    }).start();
  }
  // the acorn is in: every age changes
  planted0() {
    const app = this.app, S = app.prog;
    this.busy = false;
    S.flags.oakPlanted = 1; delete S.items.acorn;
    this.syncAll(); if (app.chests) app.chests.sync('forest');
    // the forest's and the city's maps get the oak's crown (they are painted again the next time they are opened)
    if (app.journal && app.journal.forget) { app.journal.forget('forest'); app.journal.forget('city'); }
    app.hud.toast('Something has changed, far down the river of time…', '#ffe9a0');
    if (app.save) app.save();
  }
  // ---------- the first sight of the grown oak ----------
  reveal(s, key) {
    const app = this.app, P = app.player, aP = Math.atan2(P.pos.z - s.z, P.pos.x - s.x), city = s.age === 'city';
    const top = (h) => new V3(s.x, s.gy + h, s.z);
    new Cinema(app, {
      skipAfter: 1.0, mood: 'film',
      shots: [
        // from the roots, looking up the trunk
        { dur: 3.4, ease: 'inOut', from: [s.view(aP + 0.3, 48, 2.4), top(15)], to: [s.view(aP + 0.45, 40, 9), top(33)] },
        // slowly round the crown and its glowing acorns
        { dur: 4.6, cam: (k) => [s.view(aP + 0.5 + k * 1.1, 74 - k * 6, 30 + k * 14), top(40 - k * 4)] },
        // and back down to Sprig
        { dur: 1.8, ease: 'inOut', from: [s.view(aP + 1.6, 68, 44), top(36)], to: [P.pos.clone().add(new V3(Math.cos(aP) * 7, 3.2, Math.sin(aP) * 7)), top(26)] }
      ],
      captions: [{ at: 5.0, until: 8.9, text: city ? 'Twelve thousand years. The city grew up around it, and kept it.' : 'Orin\'s acorn. It waited, and it grew.', cls: 'story' }],
      events: [
        { at: 0.1, fn: () => app.bus.emit('oakReveal', { age: s.age }) },
        { at: 1.1, fn: () => { titleCard('A THREAD OF TIME', 'THE FIRSTDAY OAK', city ? 'Twelve thousand years old · the oldest living thing in Neon City' : 'Planted in Year 0 · one thousand and twenty-four years old', 3800, 'thread'); app.bus.emit('threadTied'); } },
        { at: 3.6, fn: () => { app.fx.burst('gold', s.x, s.gy + 34, s.z, 30, 6, { up: 0.2, r: 20 }); } }
      ],
      onEnd: () => { this.F[key] = 1; titleCard(null); if (app.save) app.save(); }
    }).start();
  }
}
export { OAK };
