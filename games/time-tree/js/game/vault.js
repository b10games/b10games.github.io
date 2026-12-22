// The Keepers' Door, in the Ruins of Aldermoor: what happens there. Every Windharp healed in Year 0 wakes a
// Singing Stone round the old tower, and every Heartline Relay lit in Year 12,000 wakes one of the veins under
// it. When all thirteen burn and Sprig comes close, the door opens by itself (a film: the stones, the veins,
// the gems, the slab going down, the hall behind it). Inside are the first Keepers' paintings. After the last
// one, painted over in black, something looks back for a moment.
// The tower is world/keepers.js, the paintings world/murals.js, the words and the quest vault_story.js.
import { THREE, clamp, lerp, smooth, TAU } from '../core/engine.js';
import { KeepersSite, HALF, R0, RIN } from '../world/keepers.js';
import { Cinema, titleCard } from './cinema.js';
import { HARP_IDS, HARP_INFO } from './harps.js';
import { RELAY_IDS } from '../world/city_relays.js';
import { vaultReady, stoneName, hookTalk } from './vault_story.js';

const V3 = THREE.Vector3;
const STAND = R0 + 6.2;                                                     // where Sprig stands while the door opens

export class Vault {
  constructor(threads) { this.T = threads; this.app = threads.app; this.site = null; this.stoneI = 0; this.want = null; this.paintT = 0; this.moteT = 0; this.busy = false; }
  get F() { return this.app.prog.flags; }
  build(E) {
    this.site = new KeepersSite(E, { harps: HARP_IDS, relays: RELAY_IDS }); E.keep = this.site;
    const s = this.site, cam = () => this.muralCam();
    this.whoDoor = { id: 'keepdoor', name: 'the Keepers\' Door', verb: 'Look at', pos: s.doorPos, at: s.doorAt, cam: () => this.doorCam() };
    this.whoStone = s.stones.map(st => ({ id: 'keepstone', i: st.i, name: 'the ' + stoneName(st.id), verb: 'Touch', pos: st.pos, at: st.at }));
    this.whoNames = { id: 'keepnames', name: 'the names', verb: 'Read', pos: s.names.pos, at: s.names.at };
    this.whoMural = s.murals.map(M => ({ id: M.id, k: M.k, name: 'the painting', verb: 'Look at', pos: M.pos, at: M.at, cam }));
    hookTalk(); this.sync();
  }
  // bring the tower in step with the save: which stones hum, which veins glow, is the door open
  sync() {
    const s = this.site; if (!s) return; const S = this.app.prog;
    s.light(id => !!((S.harps && S.harps[id]) || (S.relays && S.relays[id])));
    s.setOpen(!!this.F.vaultOpen); s.eye = 0; s.glare.visible = false; this.want = null; this.busy = false;
  }
  here() { return this.site && this.app.era && this.app.era.id === 'forest' ? this.site : null; }
  // ---------- something to look at close by ----------
  near(P) {
    const s = this.here(); if (!s || this.busy) return null;
    const p = P.pos; if (Math.hypot(p.x - s.x, p.z - s.z) > 24) return null;
    let best = null, bd = 9; const look = (who, r) => { const d = Math.hypot(who.at.x - p.x, who.at.z - p.z); if (d < r && d < bd && Math.abs(who.at.y - p.y) < 2.4) { bd = d; best = who; } };
    if (s.inside(p)) { look(this.whoNames, 1.5); for (const w of this.whoMural) look(w, 2.3); }
    else { if (!s.open) look(this.whoDoor, 2.8); for (const w of this.whoStone) look(w, 2.5); }
    return best ? { kind: 'vault', who: best } : null;
  }
  use(th) {
    const w = th.who, app = this.app;
    if (w.id === 'keepstone') { this.stoneI = w.i; const st = this.site.stones[w.i]; if (st.lit) { st.flash = 1; app.bus.emit('stoneSing', { i: w.i }); app.fx.burst('magic', st.pos.x, st.pos.y, st.pos.z, 14, 1.6, { up: 0.6, r: 0.5 }); } else app.bus.emit('stoneTap'); }
    app.dialogue.open(w);
  }
  // where the camera goes while Sprig looks: back in the hall, over Sprig's head, the whole painting in view
  muralCam() {
    const s = this.site, M = s.murals.find(M => M.id === this.app.dialogue.who.id), c = Math.cos(M.a), n = Math.sin(M.a);
    return [new V3(s.x + c * 2.35, s.gy + 3.35, s.z + n * 2.35), new V3(M.pos.x, s.gy + 2.05, M.pos.z)];
  }
  doorCam() { const s = this.site, d = s.dir; return [new V3(s.x + d.x * (R0 + 6.4) - d.z * 2.1, s.gy + 2.5, s.z + d.z * (R0 + 6.4) + d.x * 2.1), new V3(s.doorPos.x, s.gy + 2.0, s.doorPos.z)]; }
  mapMarks() {
    const s = this.here(), X = this.app.explore; if (!s || !X || !X.seen(s.x, s.z)) return [];
    return [{ kind: 'keep', x: s.x, z: s.z, r: 13, name: 'The Keepers\' Door', sub: s.open ? 'The hall of the first Keepers' : `An old tower with no handle on its door · ${s.count} of 13 gems lit` }];
  }
  // how loud the Singing Stones are where Sprig stands (audio/audio.js)
  get hum() { const s = this.here(); return s && s.near.visible ? s.hum(this.app.player.pos) : 0; }

  update(dt) {
    const s = this.here(), app = this.app; if (!s) return;
    s.update(dt, app.camera.position);
    const P = app.player, p = P.pos, d = Math.hypot(p.x - s.x, p.z - s.z); if (d > 90) return;
    // the paintings are painted when somebody comes near (one at a time, so nothing stutters)
    if ((this.paintT -= dt) <= 0) { this.paintT = 0.25; s.paintOne(!!this.F.oakPlanted); }
    // a glint now and then: notes rising from the humming stones, gold dust in the hall
    if ((this.moteT -= dt) <= 0) {
      this.moteT = 0.22; const q = s.stones[Math.floor(Math.random() * 5)];
      if (q.lit) app.fx.one('magic', q.x + (Math.random() - 0.5) * 1.2, q.y + 0.6 + Math.random() * q.h * 0.7, q.z + (Math.random() - 0.5) * 1.2, 0, 0.5, 0, { col: [0.9, 2.2, 2.8], life: 1.6 });
      if (s.open && d < 26) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 6.6; app.fx.one('mote', s.x + Math.cos(a) * r, s.gy + 0.4 + Math.random() * 5, s.z + Math.sin(a) * r, 0, 0.12, 0); }
    }
    if (app.state !== 'play' || app.director || P.mode === 'ko') return;
    // after the last painting: something looks back (once)
    if (this.want === 'eye') { this.want = null; if (!this.F.vaultEye) { this.eyeFilm(); return; } }
    // all thirteen are burning, and somebody has come: the day the door was waiting for
    if (!s.open && !P.inCombat && !P.ride && P.ground && !(app.boss && app.boss.awake) && vaultReady(app)) {
      const front = (p.x - s.x) * s.dir.x + (p.z - s.z) * s.dir.z;
      if (d < STAND + 6 && front > R0 - 1) this.openFilm();
    }
  }

  // ---------- the door opens ----------
  openFilm() {
    const app = this.app, s = this.site, Pl = app.player, D = s.dir, S = new V3(-D.z, 0, D.x), gy = s.gy;
    this.busy = true;
    const at = (f, u, y) => new V3(s.x + D.x * f + S.x * u, gy + y, s.z + D.z * f + S.z * u);           // (forward out of the door, to the side, up)
    const stand = at(STAND, 0, 0), yaw = Math.atan2(-D.x, -D.z), door = at(R0, 0, 2.3), start = app.sky.time;
    Pl.place(stand.x, stand.z, yaw); if (Pl.vel) Pl.vel.set(0, 0, 0);
    s.setTree(0.22); for (let i = 0; i < 13; i++) s.gem(i, 0.06); for (let i = 0; i < 8; i++) s.vein(i, 0.05);
    // the stones flare in turn, then the veins (from the outside in: the two at the back first), then the gems
    const T1 = 0.7, T2 = 3.5, T3 = 6.3, T4 = 9.3, T5 = 13.0;
    const order = [3, 4, 2, 5, 1, 6, 0, 7]; let st = 0, vn = 0, gm = 0, dustT = 0;
    const dust = (n) => { for (let i = 0; i < n; i++) { const u = (Math.random() - 0.5) * HALF * 2.4, q = at(R0 + 0.25 + Math.random() * 0.5, u, 0.15); app.fx.one('dust', q.x, q.y, q.z, D.x * (0.6 + Math.random()), 0.5 + Math.random() * 0.8, D.z * (0.6 + Math.random())); } };
    const finish = () => {
      titleCard(null); Pl.forceMode = null; Pl.pose = null;
      this.F.vaultOpen = 1; this.sync(); if (app.chests) app.chests.sync('forest');
      const Q = app.quests; if (Q.state('vault') === -1) Q.start('vault');
      if (Q.state('vault') !== 'done' && app.prog.quests.vault.step < 2) { app.prog.quests.vault.step = 2; Q.refresh(); app.bus.emit('questStep', { id: 'vault' }); }
      app.prog.track = 'vault'; Q.refresh();
      if (app.save) app.save();
    };
    new Cinema(app, {
      skipAfter: 1.2, mood: 'film',
      shots: [
        // low through the grass, past the ring of stones: Sprig small in front of the tower
        { dur: 3.0, cam: (k) => { const a = lerp(1.05, 0.5, k), r = 27 - k * 2; const c = Math.atan2(D.z, D.x) + a; return [new V3(s.x + Math.cos(c) * r, gy + 2.2 + k * 1.4, s.z + Math.sin(c) * r), at(5, 0, 4.4 - k * 0.6)]; } },
        // along the ground round the tower's foot, as the light runs in through the roots
        { dur: 2.8, cam: (k) => { const c = Math.atan2(D.z, D.x) + lerp(-1.5, -0.32, smooth(0, 1, k)), r = lerp(19.5, 16.5, k); return [new V3(s.x + Math.cos(c) * r, gy + 5.6 - k * 2.6, s.z + Math.sin(c) * r), at(R0 * 0.8, lerp(-3, 0, k), 0.8 + k * 1.2)]; } },
        // the door, close: thirteen gems, and the tree
        { dur: 3.0, from: [at(R0 + 6.4, 1.5, 2.1), at(R0, 0, 2.3)], to: [at(R0 + 4.7, 0.3, 2.5), at(R0, 0, 2.4)] },
        // from behind Sprig: the slab goes down, and light comes out
        { dur: 3.7, ease: 'inOut', from: [at(STAND + 5.2, 2.6, 1.7), at(R0, 0, 2.7)], to: [at(STAND + 3.9, 1.7, 2.0), at(R0, 0, 2.5)] },
        // in through the doorway, and round the hall past the paintings
        { dur: 5.4, cam: (k) => { const e = k * k * (3 - 2 * k), f = lerp(R0 + 3.5, -0.6, smooth(0, 0.62, e)), w = smooth(0.4, 1, e), c = Math.atan2(D.z, D.x) + Math.PI + lerp(0.55, -0.75, w); return [at(f, 0, 2.3 + smooth(0.3, 0.8, e) * 0.35), at(0, 0, 2.7).add(new V3(Math.cos(c) * RIN, 0, Math.sin(c) * RIN)).lerp(at(-RIN, 0, 2.6), 1 - smooth(0.15, 0.5, e))]; } },
        // and back out to Sprig
        { dur: 1.6, ease: 'inOut', from: [at(STAND + 5.5, 1.2, 2.6), at(R0 + 2, 0, 2.2)], to: [at(STAND + 4.6, 0, 2.3), at(R0, 0, 2.0)] }
      ],
      captions: [
        { at: 0.9, until: 3.3, text: 'Five harps, singing in Year 0.', cls: 'story' },
        { at: 3.7, until: 6.1, text: 'Eight roots of light, from Year 12,000.', cls: 'story' },
        { at: 6.6, until: 9.0, text: 'And one door between them, that has waited for both.', cls: 'story' }
      ],
      events: [
        { at: T4, fn: (C) => { app.bus.emit('doorRumble', { at: door }); C.shake = 0.35; } },
        { at: T4 + 1.5, fn: () => { app.bus.emit('doorOpen'); app.fx.burst('gold', door.x, gy + 1.6, door.z, 36, 5, { up: 0.6, r: 1.2 }); } },
        { at: T4 + 3.0, fn: (C) => { C.shake = 0.3; dust(26); app.bus.emit('doorThud', { at: door }); } },
        { at: T5 + 0.3, fn: () => { titleCard('A THREAD OF TIME', 'THE KEEPERS\' DOOR', 'Closed for a day that had not come yet', 4200, 'thread'); app.bus.emit('threadTied'); } }
      ],
      update: (dt, t, C) => {
        Pl.yaw = yaw; Pl.rig.root.rotation.set(0, yaw, 0); if (Pl.vel) Pl.vel.set(0, 0, 0);
        Pl.forceMode = t > T4 + 2.6 && t < T5 ? 'cheer' : null;
        s.paintOne(!!this.F.oakPlanted);
        // the five stones
        while (st < 5 && t > T1 + st * 0.46) { const q = s.stones[st]; q.flash = 1.4; app.bus.emit('stoneSing', { i: st }); app.fx.burst('magic', q.pos.x, q.pos.y, q.pos.z, 18, 2.6, { up: 0.9, r: 0.6, col: [1.0, 2.4, 3.0] }); app.fx.ring('star', q.x, q.y + 0.2, q.z, 0.6, 16, 4, { vy: 0.3 }); st++; }
        // the eight veins: a pulse runs in along each of them
        while (vn < 8 && t > T2 + vn * 0.29) { app.bus.emit('veinPulse', { i: vn }); vn++; }
        for (let i = 0; i < 8; i++) {
          const v = s.veins[order[i]], k = clamp((t - T2 - i * 0.29) / 0.7, 0, 1);
          if (k > 0) s.vein(v.i, k < 1 ? 0.05 + k * 2.4 : Math.max(1.5, 2.6 - (t - T2 - i * 0.29 - 0.7) * 1.5));
          if (k > 0 && k < 1) { const x = lerp(v.tip.x, v.foot.x, k), y = lerp(v.tip.y, v.foot.y, k), z = lerp(v.tip.z, v.foot.z, k); for (let q = 0; q < 2; q++) app.fx.one('magic', x + (Math.random() - 0.5) * 0.3, y + 0.15, z + (Math.random() - 0.5) * 0.3, 0, 0.5, 0, { life: 0.9 }); }
        }
        // the thirteen gems, one after another, and then the tree
        while (gm < 13 && t > T3 + gm * 0.145) { app.bus.emit('gemLight', { i: gm }); gm++; }
        for (let i = 0; i < 13; i++) { const k = t - T3 - i * 0.145; if (k > 0) s.gem(i, 1.7 + Math.max(0, 1 - k * 2.4) * 5); }
        s.setTree(lerp(0.22, 2.6, smooth(T3 + 1.95, T3 + 2.7, t)) - smooth(T4, T4 + 2, t) * 0.9);
        // the slab goes down into the ground; light stands in the doorway and then lets one see in
        const k = clamp((t - T4 - 0.15) / 2.9, 0, 1), e = k * k * (3 - 2 * k); s.sink(e);
        if (k > 0 && k < 1) { C.shake = Math.max(C.shake || 0, 0.12); if ((dustT -= dt) <= 0) { dustT = 0.05; dust(3); } }
        const gl = smooth(T4 + 0.4, T4 + 1.8, t) * (1 - smooth(T5 - 0.5, T5 + 1.3, t)); s.glare.visible = gl > 0.01; s.glare.material.opacity = gl * 0.85;
      },
      onEnd: () => { app.sky.time = start; finish(); }
    }).start();
  }

  // ---------- the last painting looks back ----------
  eyeFilm() {
    const app = this.app, s = this.site, Pl = app.player, M = s.murals[3], c = Math.cos(M.a), n = Math.sin(M.a), E = s.eyePos;
    this.busy = true;
    const from = (r, y, u = 0) => new V3(s.x + c * r - n * u, s.gy + y, s.z + n * r + c * u);
    const yaw = Math.atan2(c, n);
    new Cinema(app, {
      skipAfter: 1.0, mood: 'dark',
      shots: [
        { dur: 1.7, ease: 'inOut', from: [from(2.35, 3.35), from(7.4, 2.05)], to: [from(2.6, 3.1, 0.3), E.clone()] },
        { dur: 5.2, cam: (k) => { const e = k * k * (3 - 2 * k), a = from(2.6, 3.1, 0.3), b = E.clone().add(new V3(-c * 1.3, 0.04, -n * 1.3)); return [a.lerp(b, e), E.clone()]; } },
        { dur: 2.6, ease: 'inOut', from: [from(-1.4, 2.9, 1.2), from(5.6, 1.4)], to: [from(-2.6, 2.7, 1.5), from(5.6, 1.2)] }
      ],
      captions: [{ at: 4.3, until: 6.7, text: 'If it cannot end… it cannot be lost.', cls: 'whisper' }, { at: 7.6, until: 9.3, text: 'And then it was only paint again.', cls: 'story' }],
      events: [
        { at: 1.3, fn: () => app.bus.emit('eyeOpen') },
        { at: 4.0, fn: () => app.bus.emit('eyeWhisper') },
        { at: 6.9, fn: () => app.bus.emit('eyeShut') }
      ],
      update: (dt, t) => {
        Pl.yaw = yaw; Pl.rig.root.rotation.set(0, yaw, 0); if (Pl.vel) Pl.vel.set(0, 0, 0);
        const open = smooth(1.3, 2.7, t) * (1 - smooth(6.6, 6.9, t)), blink = t > 3.5 && t < 3.74 ? Math.abs(t - 3.62) / 0.12 : 1;
        s.eye = open * blink; if (t > 6.9) s.eye = 0;
        if (open > 0.4 && Math.random() < dt * 14) app.fx.one('gloommote', E.x + (Math.random() - 0.5) * 2.4 - c * 0.2, E.y + (Math.random() - 0.5) * 1.6, E.z + (Math.random() - 0.5) * 2.4 - n * 0.2, -c * 0.3, 0.2, -n * 0.3);
      },
      onEnd: () => { s.eye = 0; this.busy = false; this.F.vaultEye = 1; if (app.save) app.save(); }
    }).start();
  }
}
export const stoneInfo = HARP_INFO;
