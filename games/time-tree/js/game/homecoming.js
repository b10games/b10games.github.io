// The way home: everything that happens after the first sunset at the end of time (ending.js calls homecoming(app) when
// Sprig has gone through the Last Door with the Heart).
//   the seed that fell off the last branch goes on falling, down through all the ages (here), until it lands on bare stone
//   on the first morning of all (first_morning.js); Sprig brings the Heart home to the Tree, and it begins to beat again
//   in every age (heart_home.js); and then it is Lantern Night (lantern_night.js).
// It is one chain of films without a gap. Each can be skipped with Escape. Whoever closes the game on the way begins the
// way home again the next time: it is over when flags.homecoming is set.
import { THREE, clamp, lerp, smooth, lamp, U } from '../core/engine.js';
import { Cinema } from './cinema.js';
import { LastSeed, SeedTail, flight } from './last_seed.js';
import { firstMorning } from './first_morning.js';
import { heartHome, cityHeart } from './heart_home.js';
import { lanternNight } from './lantern_night.js';
import { words } from './film_words.js';
import { free, evening } from './free_evening.js';
import { Villager } from '../actors/npc.js';
import { Rain } from '../world/rain.js';

const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z), $ = (id) => document.getElementById(id);
export const due = (app) => !!(app.prog.end && app.prog.end.done && !app.prog.flags.homecoming);

// (from: which of them it begins with. The save remembers it, so that whoever closes the game on the way home goes on with that part)
export function homecoming(app, from = (app.prog.end && app.prog.end.home) || 0) {
  if (app.homing || !due(app)) return false;
  const H = app.homing = { app, skip: false }, steps = [fall, dayOne, heartHome, cityHeart, lanternNight]; let i = from;
  const next = () => { const f = steps[i++]; if (f) { app.prog.end.home = i - 1; H.mark = true; app.save(); H.mark = false; f(app, next, H); } else { delete app.prog.end.home; app.prog.flags.homecoming = 1; free(app); app.homing = null; app.quests.refresh(); app.save(); app.bus.emit('homecoming', {}); for (const s of ['keep', 'king', 'heart']) app.quests.advance('evening', s); evening(app); } };
  if (app.player.ride) app.player.ride.dismount(true);
  next(); return true;
}

// ---------- small things that all of it needs ----------
// the whole screen in one colour, for a moment: out = seconds until it is gone, inn = seconds until it is there
export function veil(color, { inn = 0, out = 0 } = {}) { const f = $('fade'); f.style.transition = 'none'; f.style.background = color; if (inn) { f.style.opacity = f.style.opacity || 0; void f.offsetWidth; f.style.transition = `opacity ${inn}s`; f.style.opacity = 1; } else { f.style.opacity = 1; void f.offsetWidth; f.style.transition = `opacity ${out}s`; f.style.opacity = 0; } }
// everybody in this age looks at p (null: they go on with what they were doing)
export function gazeAt(app, p, quick) { const t = app.town; if (!t) return; for (const q of t.towns || [t]) q.gaze = p ? { p, quick } : null; }
// it is this hour now, for the light and for everybody's day
export function clock(app, h) { app.sky.time = h; app.sky.frozen = true; app.sky.apply(); const t = app.town; if (t) for (const q of t.towns || [t]) if ('hour' in q) q.hour = -1; }
// everybody is where they are at this hour (after clock and hero), so that a film can put some of them somewhere else
export function folk(app) { const t = app.town, P = app.player; if (t && t.update) t.update(1 / 60, P.pos, P.yaw, app.camera); }
export function stand(app, id, x, z, yaw, act = 'idle') { const v = app.town && app.town.find(id); if (!v) return null; v.goal = null; v.path = null; v.inside = v.goInside = false; v.act = act; v.faceYaw = yaw; v.place(x, z, yaw); v.pos.y = v.town.ground(x, z); return v; }
// somebody who is only there for a film, and is moved by hand: v.rig (.root, .look, .update(dt, …), .remove())
export function puppet(app, look, i, x, y, z, yaw = 0) { const v = new Villager({ cols: { dyn: [] }, app, ground: () => 0 }, { id: 'film' + i, name: '', look, day: [] }, i); v.rig.addTo(app.era.scene); v.rig.root.position.set(x, y, z); v.rig.root.rotation.y = yaw; return v; }
// where they look: at a point p (k: how much)
export function eyes(v, p, k = 1) { const r = v.rig.root, dx = p.x - r.position.x, dz = p.z - r.position.z, up = Math.atan2(p.y - r.position.y - 0.9, Math.hypot(dx, dz)); v.rig.look.set(clamp(Math.sin(Math.atan2(dx, dz) - r.rotation.y) * -1.4, -1, 1) * k, clamp(up * 1.3, -1, 1) * k); return up; }
// Sprig is somewhere near (so that the people are there), but not in the picture
export function hero(app, x, z, yaw = 0, seen = false) { const P = app.player; P.place(x, z, yaw); P.vel.set(0, 0, 0); P.lock = 1; P.rig.root.visible = P.rig.tailMesh.visible = seen; return P; }
// a film that is there from its first picture on (nothing of the old one is seen in between)
export function roll(app, o) { const film = new Cinema(app, Object.assign({ skipAfter: 0.8 }, o)).start(); film.update(1e-4); return film; }
export function camAt(app, e, l, fov) { const C = app.camera; C.position.copy(e); C.lookAt(l); if (fov) { C.fov = fov; C.updateProjectionMatrix(); } C.updateMatrixWorld(); const E = app.era; if (E.terrain && E.terrain.warm) E.terrain.warm(C, 60); for (let i = 0; i < 6; i++) { if (E.grass) E.grass.update(C); if (E.flora) E.flora.update(C); } }

// an age is built while something else is shown, and there() is true as soon as it can be entered (one that cannot be built is left out)
export function need(app, H, id, then) {
  const M = H.missing || (H.missing = {}); if (app.eras[id] || M[id]) { if (then) then(); return; }
  app.buildEra(id, (p, m) => { if (m) H.load = m; }).catch(e => { console.error(e); M[id] = true; }).then(() => { H.load = ''; if (then) then(); });
}
export const there = (app, H, id) => () => !!app.eras[id] || !!(H.missing && H.missing[id]);

// ---------- down the tunnel ----------
// o: from, to ({ year, name, last }), min (seconds), ready() (the next age is there), enter() (go there, out of sight), words, mood, what falls ahead
export function ride(app, H, o, then) {
  const T = app.tunnel, W = words(app, { t: 0 }, o.words || []); let left = false, drop = o.first ? 1 : 0, out = 0;
  const S = H.seed || (H.seed = new LastSeed(T.scene)); S.near = 1.5; S.far = 0.05; S.scale = 1.5; S.show(o.seed !== false);
  T.begin(o.from, o.to); app.tunnelView = true; veil(o.veil || '#eaffdc', { out: 0.6 }); const load = $('tunnelLoad'); load.textContent = '';
  const film = new Cinema(app, { mood: o.mood || 'falling', noSkip: true, captions: W.captions, events: W.events.concat(o.events || []), update: (dt, t, f) => {
    if (t > 0.8 && !H.skip) { $('bars').classList.add('skip'); if (app.input.pressed('Escape')) { H.skip = true; app.input.hit.delete('Escape'); $('bars').classList.remove('skip'); } }
    load.textContent = H.skip && !left && H.load ? H.load + '…' : '';
    // (the seed is always a little ahead, turning, and wanders from one side to the other; at the end it is the first one out)
    drop = Math.min(1, drop + dt * 0.8); if (left) out += dt; const k = smooth(0, 1, drop), q = T.t; S.root.position.set(Math.sin(q * 0.9) * 1.5 * k, lerp(4.5, -0.5, k) + Math.cos(q * 1.3) * 0.7, lerp(-3, -10 - Math.sin(q * 0.7) * 2.4, k) - Math.pow(out, 3) * 34); S.root.rotation.set(q * 1.1, q * 1.7, Math.sin(q) * 0.5); S.update(dt, T.camera);
    if (!left && o.ready() && (t > o.min || H.skip)) { left = true; o.enter(); T.leave(); }
    if (T.update(dt) && left) f.finish(false);
  }, onEnd: () => { T.end(); app.tunnelView = false; load.textContent = ''; S.show(false); $('bars').classList.remove('skip'); veil(o.light || '#fffdf0', { out: 0.9 }); then(); } });
  film.total = 1e9; film.start(); return film;
}
export const YEAR = { end: { year: 99999, name: 'After the last year', last: true }, city: { year: 12000, name: 'Neon City' }, forest: { year: 1024, name: 'Magic Forest' }, sky: { year: 0, name: 'Sky Isles' } };

// ---------- the seed falls ----------
function fall(app, done, H) {
  const E = app.eras; H.skip = false; app.audio.cue && app.audio.cue('falling');
  // (the ages it passes are built while it falls: first the city, then the isles)
  need(app, H, 'city', () => need(app, H, 'sky')); const at = (id) => there(app, H, id), sky = () => { if (E.sky && app.era !== E.sky) app.switchEra(E.sky); };
  const to = (id, o) => () => { if (H.skip || !E[id]) return; app.switchEra(E[id]); o(); };
  const morning = () => { sky(); hero(app, 30, 20); app.sky.frozen = false; H.seed && H.seed.show(false); done(); };
  const last = () => ride(app, H, { from: { year: 0.4, name: 'Sky Isles' }, to: { year: 0, name: 'The first day' }, min: 2.6, veil: '#fff3d2', ready: at('sky'), enter: sky, light: '#fff8e0', words: [[0.5, 4.2, '', '…down to a morning that had never had a morning before it.']] }, morning);
  const straight = () => ride(app, H, { from: YEAR.end, to: YEAR.sky, min: 0, ready: at('sky'), enter: sky }, morning);      // (Escape: straight down)
  const temple = () => H.skip ? straight() : E.sky ? pastTemple(app, H, last) : morning();
  const toSky = () => ride(app, H, { from: YEAR.forest, to: YEAR.sky, min: 3.2, ready: at('sky'), enter: to('sky', () => pastTemple.set(app)) }, temple);
  const village = () => H.skip ? straight() : pastMossbrook(app, H, toSky);
  const toForest = () => ride(app, H, { from: YEAR.city, to: YEAR.forest, min: 2.8, ready: () => true, enter: to('forest', () => pastMossbrook.set(app)) }, village);
  const city = () => H.skip ? straight() : E.city ? pastCity(app, H, toForest) : toForest();
  ride(app, H, { first: true, from: YEAR.end, to: YEAR.city, min: 6.2, veil: '#fff0cc', ready: at('city'), enter: to('city', () => pastCity.set(app)), events: [{ at: 0.4, fn: () => app.bus.emit('seedFalls', {}) }], words: [[1.0, 3.6, '', 'There is nothing underneath the end of time.'], [3.9, 6.8, '', 'So the seed just went on falling.']] }, city);
}

// (the first morning is in Year 0: whoever opens the game again in another age is brought there first, and if that age
// cannot be built at all, it goes on without that morning)
function dayOne(app, done, H) {
  const go = () => app.era.id === 'sky' ? firstMorning(app, done, H) : done(); if (app.era.id === 'sky') return go();
  need(app, H, 'sky'); ride(app, H, { from: YEAR[app.era.id] || YEAR.end, to: YEAR.sky, min: 2.2, ready: there(app, H, 'sky'), enter: () => { if (app.eras.sky) app.switchEra(app.eras.sky); hero(app, 30, 20); app.sky.frozen = false; }, light: '#fff8e0' }, go);
}

// it comes down through a picture: F(t) is where it is, near = the moment it goes past us; whoever is there looks up, and
// for a moment everything is golden
function passing(app, H, o, then) {
  const seed = new LastSeed(app.era.scene), tail = new SeedTail(app.era.scene, o.tail), p = v3(0, 0, 0), q = v3(0, 0, 0); seed.near = 1.7; seed.scale = o.scale || 1; seed.far = o.far || 0.04; let tr = 0;
  const W = words(app, { t: 0 }, o.words), end = o.shots.reduce((s, x) => s + x.dur, 0), fx = app.fx;
  return roll(app, { mood: 'falling', skipAfter: 0.4, shots: o.shots, captions: W.captions, events: [{ at: Math.max(0, o.near - 1.05), fn: () => app.bus.emit('seedPast', {}) }, { at: end - 0.42, fn: () => veil('#fff3d2', { inn: 0.4 }) }], update: (dt, t, f) => {
    o.F(t, p); seed.at(p); seed.root.rotation.set(t * 1.3, t * 2.1, 0.4); seed.update(dt, app.camera); tail.update(o.F, t, app.camera); if (o.light) o.light(t, p); else lamp(p, o.reach || 16, '#ffd070', o.bright || 2.2);
    gazeAt(app, o.look ? o.look(t, p) : p, 7); if (o.update) o.update(dt, t, p, f);
    // (and sparks that come loose from it)
    for (tr += dt * 90; tr > 1; tr--) { const k = Math.random(); o.F(Math.max(0, t - k * dt), q); fx.one(Math.random() < 0.5 ? 'gold' : 'spark', q.x, q.y, q.z, (Math.random() - 0.5) * 0.5, 0.3 + Math.random() * 0.8, (Math.random() - 0.5) * 0.5, { life: 0.5 + Math.random() * 0.9, scale: 0.6 + Math.random() * 0.8, range: 400, grav: 0.4 }); }
  }, onEnd: (skipped) => { if (skipped) H.skip = true; gazeAt(app, null); seed.dispose(); tail.dispose(); if (o.end) o.end(); veil('#fff3d2', { out: 0.5 }); then(); } });
}

// Neon City, in the rain: two under one umbrella
const LANE = { x: 150.3, z: 889.3 }, PI = Math.PI;
function pastCity(app, H, then) {
  const sc = app.era.scene, lumi = puppet(app, { body: '#fff0c0', scarf: '#b48cff', hat: 'beanie', hatC: { a: '#5ee0ff' }, scale: 0.96 }, 31, LANE.x, 0, LANE.z + 0.5), odo = puppet(app, { body: '#d8ffd0', noScarf: true, hat: 'cap', hatC: { a: '#ff6aa0' }, tool: 'umbrella', umbC: '#dff2ff', scale: 0.98 }, 32, LANE.x + 0.12, 0, LANE.z - 0.42), rain = pastCity.rain || (pastCity.rain = new Rain(sc)); rain.set(1, 0);
  const F = flight([[0, 196, 64, 893], [1.6, 176, 34, 891.6], [2.9, 159.5, 9.5, 889.0], [3.45, 153.6, 2.5, 887.4], [3.9, 149.8, 0.7, 887.0], [5.2, 144, -8, 886.6]]);
  passing(app, H, { near: 3.4, F, reach: 13, bright: 2.6, words: [[0.35, 4.6, '', 'It fell past the last rain in Neon City…']],
    shots: [{ dur: 5.0, from: [v3(146.7, 0.72, 890.4), v3(154, 4.0, 888.7)], to: [v3(147.0, 0.86, 890.2), v3(153.4, 2.4, 888.7)], fov: 60 }],
    // (they look up; and when it is gone, they look at each other)
    update: (dt, t, p) => { const late = smooth(3.75, 4.25, t); for (const [v, s, h0, h1] of [[lumi, 1, v3(-0.36, 0.44, 0.14), v3(0.34, 0.6, 0.2)], [odo, -1, v3(-0.2, 0.74, 0.3), v3(0.36, 0.44, 0.16)]]) { const r = v.rig.root, dx = p.x - r.position.x, dz = p.z - r.position.z, up = Math.atan2(p.y - 1, Math.hypot(dx, dz)) * (1 - late); r.rotation.y = PI / 2 + s * lerp(0.12, 1.15, late); v.rig.look.set(clamp(Math.sin(Math.atan2(dx, dz) - r.rotation.y) * -1.4, -1, 1) * (1 - late), clamp(up * 1.3, -1, 1)); v.rig.update(dt, { speed: 0, ground: true, vy: 0, mode: 'ground', pose: { h0, h1, lean: clamp(-up * 0.35, -0.3, 0.16), twist: 0, bob: 0 }, turn: 0 }); } },
    end: () => { rain.set(0); for (const v of [lumi, odo]) v.rig.remove(); } }, then);
}
pastCity.set = (app) => { clock(app, 21.3); hero(app, 214, 905); camAt(app, v3(146.7, 0.72, 890.4), v3(154, 4.0, 888.7), 60); };

// Mossbrook, on an evening like any other: the children stop in the middle of their game
const KIDS = [['pip', 154.9, 888.3], ['posy', 156.2, 887.1]];
function pastMossbrook(app, H, then) {
  const g = app.era.groundAt(155, 890), F = flight([[0, 40, g + 150, 640], [1.7, 96, g + 78, 780], [2.9, 134, g + 23, 856], [3.55, 150.6, g + 5.4, 881], [4.0, 154.2, g + 1.4, 886.0], [5.2, 158, g - 8, 891]]);
  passing(app, H, { near: 3.7, F, reach: 20, bright: 1.9, scale: 1.2, far: 0.05, tail: { w: 0.2, len: 0.95 }, words: [[0.35, 4.8, '', '…and past a Tuesday in Mossbrook…']],
    shots: [{ dur: 5.1, from: [v3(157.4, g + 0.95, 891.4), v3(140, g + 11.5, 857)], to: [v3(157.2, g + 1.05, 890.9), v3(142, g + 6.4, 864)], fov: 58 }] }, then);
}
pastMossbrook.set = (app) => { clock(app, 18.45); hero(app, 176, 912); folk(app); for (const [id, x, z] of KIDS) stand(app, id, x, z, PI); const g = app.era.groundAt(155, 890); camAt(app, v3(157.4, g + 0.95, 891.4), v3(140, g + 11.5, 857), 58); };

// The Temple of First Light, early in the morning. Somebody who will wonder about it all his life looks up
function pastTemple(app, H, then) {
  const o = app.town.find('orin'), y = o ? o.pos.y : 353, F = flight([[0, 180, y + 84, -486], [1.5, 200, y + 34, -563], [2.4, 211, y + 11, -594], [3.0, 215.2, y + 1, -604], [3.6, 217, y - 14, -608], [6, 218, y - 90, -614]]), came = v3(180, y + 80, -480), lit = v3(220.6, y - 0.4, -621.8);
  passing(app, H, { near: 3.1, F, scale: 1.4, far: 0.05, tail: { w: 0.3, len: 0.95, color: '#ffae34' }, words: [[0.35, 5.6, '', '…and past the first Keepers of all, and *one of them looked up*…']],
    light: (t, p) => lamp(lit, 13, '#ffd070', 3.2 * smooth(2.2, 2.9, t) * (1 - smooth(3.7, 5, t))), look: (t, p) => t < 4.5 ? p : came,
    shots: [{ dur: 3.25, from: [v3(224.9, y + 1.7, -630.4), v3(218.8, y + 3.3, -616)], to: [v3(224.6, y + 1.8, -629.8), v3(218.6, y + 0.9, -616)], fov: 52 },
      { dur: 2.65, from: [v3(220.75, y + 0.92, -623.1), v3(222.35, y + 0.82, -625.7)], to: [v3(220.95, y + 0.95, -623.3), v3(222.4, y + 0.88, -625.7)], fov: 40 }] }, then);
}
pastTemple.set = (app) => { clock(app, 5.9); hero(app, 229, -641); folk(app); const o = stand(app, 'orin', 222.5, -625.7, -0.3, 'look'), y = o ? o.pos.y : 353; camAt(app, v3(224.9, y + 1.7, -630.4), v3(218.8, y + 3.3, -616), 52); };
