// Hazel's table, on Lantern Night: a pile of paper lanterns, a pot of ink and a brush. Everybody may take one, write one
// thing on it, and let it go. As often as they like.
import { THREE, smooth, worldMat } from '../core/engine.js';
import { Kit } from '../world/rest_props.js';
import { Lantern, PAPER } from '../world/lanterns.js';
import { armsOf, setArms, setLan } from './party_film.js';
import { NAMES, LINES, TALK } from './story.js';

const V = THREE.Vector3, X = 162.6, Z = 883.4, YAW = Math.atan2(150 - X, 880.6 - Z), s = 'lnTable';
NAMES[s] = { name: 'Paper Lanterns', title: 'Take one', color: '#ffc255' };
const pick = (t, word) => ({ t, do: g => { if (g.party && g.party.table) g.party.table.order = word; } });
Object.assign(LINES, {
  ln_table: { s, t: 'Folded lanterns, a pot of ink and a brush. On Lantern Night you write *one thing* down. And then you let it go.', c: [pick('Draw a heart.', '1'), pick('Draw the Tree.', 't'), pick('Write *goodbye*.', 'goodbye'), { t: 'Something else…', n: 'ln_table2' }] },
  ln_table2: { s, t: 'Take your time. It is a big sky.', c: [pick('Draw a star.', '2'), pick('Draw a fish.', '3'), pick('Write *hello*.', 'hello'), { t: 'Something else…', n: 'ln_table3' }] },
  ln_table3: { s, t: 'Somebody has already drawn a cake on one of them.', c: [pick('Draw a kite.', '5'), pick('Draw a cat.', 'c'), pick('Draw a happy bean.', '9'), { t: 'Something else…', n: 'ln_table' }] }
});
TALK[s] = () => 'ln_table';
const CHEERS = ['Look at it go!', 'Higher! Higher!', 'Ooooh.', 'There it goes.', 'Further up!', 'What did you write?', 'That one\'s going all the way.'];

export class LanternTable {
  constructor(app, party) {
    const k = new Kit(23), W = '#a8703c', D = '#6e4524', y = party.at(X, Z); this.app = app; this.party = party; this.order = null; this.cur = null; this.up = []; this.n = 0;
    k.box(1.9, 0.06, 0.86, W, 0, 0.72, 0); for (const a of [-0.84, 0.84]) for (const b of [-0.33, 0.33]) k.box(0.08, 0.72, 0.08, D, a, 0.36, b); k.box(1.72, 0.05, 0.05, D, 0, 0.3, 0);
    k.box(1.3, 0.012, 0.92, '#3557b8', 0, 0.757, 0.01); k.box(1.3, 0.3, 0.012, '#3557b8', 0, 0.61, 0.468); k.box(1.3, 0.035, 0.016, '#e8b84a', 0, 0.475, 0.468);
    // (folded, they are not much thicker than a pancake)
    for (let i = 0; i < 7; i++) { const a = i * 1.7; k.cyl(0.2, 0.2, 0.034, 18, PAPER[(i * 3 + 1) % 10], -0.62 + Math.sin(a) * 0.018, 0.78 + i * 0.038, -0.06 + Math.cos(a) * 0.018); k.cyl(0.13, 0.13, 0.012, 14, '#7a5230', -0.62 + Math.sin(a) * 0.018, 0.801 + i * 0.038, -0.06 + Math.cos(a) * 0.018); }
    for (let i = 0; i < 3; i++) k.cyl(0.2, 0.2, 0.034, 18, PAPER[(i * 4 + 2) % 10], 0.7, 0.78 + i * 0.038, 0.2);
    k.cyl(0.05, 0.06, 0.09, 12, '#2c3560', 0.1, 0.8, 0.26); k.cyl(0.036, 0.036, 0.006, 12, '#0d1226', 0.1, 0.847, 0.26); k.cyl(0.011, 0.014, 0.3, 7, '#d8a860', 0.3, 0.775, 0.28, Math.PI / 2, 0, 0.7); k.cyl(0.004, 0.018, 0.07, 7, '#20263e', 0.185, 0.775, 0.28 + 0.13, Math.PI / 2, 0, 0.7);
    const G = this.root = k.done({ k: 1 }).group; G.position.set(X, y, Z); G.rotation.y = YAW; G.visible = false; app.eras.forest.scene.add(G);
    this.l = [[-0.18, 0.02, 0, 1], [0.26, -0.16, 0, 5], [0.6, -0.12, 1, 0]].map(([x, z, on, c]) => { const l = new Lantern({ color: PAPER[c], size: 0.92 }); l.root.position.set(x, 0.985, z); l.light(on, true).update(0); G.add(l.root); return l; });
    this.thing = { id: s, name: 'a paper lantern', verb: 'Take', pos: new V(X, y + 0.75, Z), at: new V(X, y, Z), r: 2.3, talkable: true }; this.col = null;
  }
  show(on) {
    const T = this.party.town, i = T.things.indexOf(this.thing); this.root.visible = on; if (on && i < 0) T.things.push(this.thing); if (!on && i >= 0) T.things.splice(i, 1);
    if (on && !this.col) this.col = T.cols.box(X, Z, 0.95, 0.43, -YAW, this.root.position.y - 0.5, this.root.position.y + 1, { noStand: true }) || null; if (this.col) this.col.off = !on;
  }
  // one of them is unfolded, and lit, and held up
  take(word) {
    const P = this.app.player, l = this.party.lantern(0, { color: PAPER[(this.n * 3 + 1) % 10], word }), c = this.cur = { l, t: 0, pose: armsOf(0), i: this.n++ }; l.root.visible = true; P.rig.root.add(l.root); setLan(l, 0); P.pose = c.pose; P.lock = 1; P.vel.x = P.vel.z = 0; if (!P.gaze) P.gaze = new V(); P.gaze.set(0, -0.4, 0);
    this.app.bus.emit('uiClick');
  }
  // the hands are empty again
  hands() { const P = this.app.player; P.lock = 0; P.pose = null; P.gaze = null; this.cur = null; }
  // it goes the way all the others go (world/lanterns.js), and a while later it is one of them
  go(c) {
    const app = this.app, S = this.party.sky, E = this.party.E, l = c.l, i = S.n - 1 - c.i % 12, p = new V(), m = l.mat.uniforms.uCol.value; E.scene.attach(l.root); p.copy(l.root.position); for (const u of this.up.slice()) if (u.i === i) this.away(u);
    S.S.set([p.x, p.y, p.z, S.t], i * 4); S.W[i * 4] = 1.75; S.W[i * 4 + 2] = 0; S.W[i * 4 + 3] = 0.7; S.C.set([m.r, m.g, m.b], i * 3); this.send(S); this.up.push({ l, i, t: 0, yaw: l.root.rotation.y }); app.bus.emit('lanternUp', { p, i: c.i });
    const T = this.party.town, P = app.player.pos; let best = null, bd = 100; for (const v of T.people) { if (!v.shown || v.inside) continue; const d = (v.pos.x - P.x) ** 2 + (v.pos.z - P.z) ** 2; if (d < bd) { bd = d; best = v; } } if (best && T.say) T.say(best, CHEERS[c.i % CHEERS.length], 2600);
  }
  send(S) { for (const k of ['aS', 'aV', 'aC']) S.g.attributes[k].needsUpdate = true; }
  away(u) { const L = this.party.lights, j = L.indexOf(u.l), k = this.up.indexOf(u); if (j >= 0) L.splice(j, 1); if (k >= 0) this.up.splice(k, 1); u.l.dispose(); }
  update(dt) {
    const app = this.app, P = app.player, S = this.party.sky; for (const l of this.l) l.update(dt);
    if (this.order) { if (app.state === 'play' && !P.ride && !this.cur) { const w = this.order; this.order = null; this.take(w); } }
    const c = this.cur; if (c) {
      const t = c.t += dt, up = smooth(1.25, 2.05, t); if (P.mode === 'ko' || P.ride || app.travelling) { c.l.root.visible = false; this.hands(); return; }
      if (t > 0.5 && !c.lit) { c.lit = true; c.l.light(1); app.bus.emit('lanternLit', { p: P.pos, i: c.i }); app.fx.burst('ember', P.pos.x + Math.sin(P.yaw) * 0.5, P.pos.y + 0.4, P.pos.z + Math.cos(P.yaw) * 0.5, 7, 0.8, { up: 1 }); } c.l.update(dt);
      setArms(c.pose, up); if (!c.free) setLan(c.l, up); if (P.gaze) P.gaze.set(0, -0.4 + up * 1.3, 0);
      if (t > 2.25 && !c.free) { c.free = true; this.go(c); } if (t > 2.75) this.hands();
    }
    for (const u of this.up.slice()) {
      u.t += dt; S.at(u.i, u.l.root.position); const ph = S.W[u.i * 4 + 1] * 40, k = Math.min(1, u.t / 2); u.l.root.rotation.set(Math.sin(u.t * 0.7 + ph) * 0.12 * k, u.yaw + u.t * 0.1, Math.sin(u.t * 0.9 + ph) * 0.12 * k); u.l.update(dt);
      if (u.t > 24) { S.W[u.i * 4 + 2] = 1; this.send(S); this.away(u); }
    }
  }
  dispose() { if (this.cur) this.hands(); this.show(false); for (const l of this.l) l.dispose(); this.root.removeFromParent(); this.root.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); this.up.length = 0; }
}
