// The last picture of all. Lanterns always come down somewhere: one of them, no bigger than a hat, has been on its way
// for ninety-eight thousand years, and comes in over the still water on the first morning there ever was after the last
// evening. Somebody small and very old is there to find it, and can still read what it says, because he wrote it himself.
//   the chair he put with its back to the sun looks straight at where the sun comes up; and the Door through which
//   nobody was ever to come is right in front of it
import { THREE, clamp, lerp, smooth, lamp, worldMat } from '../core/engine.js';
import { DAWN_AZ } from '../world/sky.js';
import * as T from '../world/end_terrain.js';
import { OldOrin } from '../actors/orin_old.js';
import { MorningBook, helloLantern, hookGeo, HANG, Steam } from '../world/morning_things.js';
import { words, speak } from './film_words.js';
import { roll, hero, need, there, veil } from './homecoming.js';
import { PHOTO } from './credits.js';

const V = THREE.Vector3, PI = Math.PI, v3 = (x, y, z) => new V(x, y, z), two = (x, y, z) => [v3(-x, y, z), v3(x, y, z)];
const SUN = (180 - DAWN_AZ) * Math.PI / 180;       // (which way it comes up: from +z a little towards +x)
const SHORE = { x: 13.0, z: 332.3 };                // where he waits for it
const UP = v3(-0.5, 1.0, 0.62), LOW = v3(0, 0.33, 0.55), KEEP = { h: two(0.235, 0.62, 0.5), lean: 0.02 }, LAP = { h: [v3(-0.2, 0.42, 0.5), v3(0.26, 0.36, 0.5)], f: two(0.17, -0.2, 0.5), lean: 0.02, sit: 1 };

export function morningOne(app, party, next, H) {
  // (it is there already, as a rule: that is where Sprig came from. If not, the picture stays on the screen until it is)
  const ready = there(app, H, 'end'), go = () => { if (app.eras.end) film(app, party, next, H); else { bye(H); next(); } };
  if (ready()) { go(); return; } need(app, H, 'end'); const C = app.camera, e = C.position.clone(), l = C.getWorldDirection(v3(0, 0, 0)).add(e);
  roll(app, { mood: 'curtain', noSkip: true, shots: [{ dur: 300, from: [e, l], to: [e, l], fov: C.fov }], update: (dt, t, f) => { if (ready()) f.finish(false); }, onEnd: go });
}
// the names go away, if they are still there
function bye(H, slow) { const s = H.sheet; H.sheet = null; if (!s) return; if (!slow) { s.remove(); return; } s.el.style.transition = `opacity ${slow}s`; s.el.style.opacity = 0; setTimeout(() => s.remove(), slow * 1000 + 200); }

function picture(H) {
  if (H.photo) return Promise.resolve(H.photo); let u = null; try { u = localStorage.getItem(PHOTO); } catch (e) { /* (then not) */ } if (!u) return Promise.resolve(null);
  return new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; });
}

// what he sees himself: his hands, and his sleeves coming up from below
function through(O, on) { const b = O.rig.body; if (b.material.visible === !on) return; b.material.visible = !on; for (const c of b.children) { if (on) { c.userData.was = c.visible; c.visible = false; } else if (c.userData.was !== undefined) { c.visible = c.userData.was; delete c.userData.was; } } }
const _u = v3(0, 1, 0), _s = v3(0, 0, 0); function sleeve(O, i, x, y, z) { const m = O.sleeves[i]; _s.set(x, y, z).normalize(); m.position.copy(O.rig.hands[i].position).addScaledVector(_s, 0.05); m.quaternion.setFromUnitVectors(_u, _s); m.scale.set(0.62, 1, 0.62); }

function film(app, party, next, H) {
  const F = app.eras.forest, E = app.eras.end, S = E.scene, sky = app.sky, fx = app.fx, bus = app.bus, D = E.portal, kept = E.kept; app.switchEra(E); E.sync && E.sync(); hero(app, 34, 262); const K = E.sys.boss; if (K && K.show) K.show(false);
  const gS = T.height(SHORE.x, SHORE.z), sit = kept.sit, O = new OldOrin().addTo(S), L = helloLantern(), talk = { t: 0, who: '' };
  let sec = -1, over = false, name = null, ring = 0; const ch = (x, y, z) => { const c = Math.cos(sit.a), s = Math.sin(sit.a); return v3(sit.x + c * x + s * z, sit.y - 0.6 + y, sit.z - s * x + c * z); }, me = (x, y, z) => { const c = Math.cos(SUN), s = Math.sin(SUN); return v3(SHORE.x + c * x + s * z, gS + y, SHORE.z - s * x + c * z); };
  L.root.scale.setScalar(0.94); S.add(L.root); O.show(false); let book = null; picture(H).then(p => { if (over) return; book = new MorningBook(p); book.root.visible = false; S.add(book.root); });
  const hook = new THREE.Mesh(hookGeo(), worldMat({ vc: true, wrap: 0.5 })); hook.position.copy(ch(0, 0, 0)); hook.rotation.y = sit.a; S.add(hook); hook.visible = false;
  const lap = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14).scale(0.5, 0.17, 0.42), worldMat({ color: '#50709f', wrap: 0.55, rim: 0.4 })); lap.position.copy(ch(0, 0.68, 0.42)); lap.rotation.y = sit.a; S.add(lap); lap.visible = false;
  // the Door is quiet: nothing but the sky is to be seen through it
  D.open = D.want = 0; D.door.visible = D.halo.visible = false; D.runes.material.color.set('#ffcf7a').multiplyScalar(0.9);
  const steam = kept.steam ? new Steam(kept.steam) : null, near0 = app.camera.near;
  // when each picture begins (his song on the music box: three seconds a bar, and its last note is the full stop)
  const READ = 6.0, FACE = 10.1, BOOK = 13.6, SUNUP = 23.0, NAME = 26.9, GOLD = 33.0, END = 34.8;
  const w = words(app, talk, [[0.7, 4.7, '', 'Lanterns always come down *somewhere*.'], [FACE + 1.0, FACE + 3.1, 'old', '...*Hello.*']]);
  const at = UP.clone(), _a = v3(0, 0, 0), _b = v3(0, 0, 0), from = v3(SHORE.x + 11.5, 0, SHORE.z + 14.5), to = v3(SHORE.x + 1.3, 0, SHORE.z + 2.7);
  const eyeB = ch(0.0, 1.56, 0.32), lookB = ch(-0.005, 0.9, 0.565);
  const enter = (i) => { sec = i; if (i === 1) { O.show(true); O.at(SHORE.x, gS, SHORE.z, SUN).do('stand', { lid: 0.3, brow: 0.35, smile: 0.1, fresh: 0.3, up: 1 }); O.P = KEEP; O.act = 'keep'; O.look(0, -0.15); O.snap(); } if (i === 3 && book) { O.at(sit.x, sit.y, sit.z, sit.a).do('lap', { lid: 0.24, brow: 0.2, smile: 0.7, fresh: 0.8 }); O.P = LAP; O.act = 'page'; O.look(0, -0.5); O.snap(); book.root.visible = true; } if (i === 4) { O.at(sit.x, sit.y, sit.z, sit.a).do('lap', { lid: 0.1, brow: 0.6, smile: 1, fresh: 1 }); O.look(0, 0.2); O.snap(); } };
  roll(app, { mood: 'lastpage', skipAfter: 1, captions: w.captions,
    shots: [
      // out of the light, over the water
      { dur: READ, from: [me(-0.9, 0.95, -1.7), me(1.0, 1.25, 12)], to: [me(-0.5, 0.8, -1.2), me(0.9, 0.95, 12)], fov: 46 },
      // he can read it as soon as the light comes through it
      { dur: FACE - READ, from: [me(-0.62, 1.12, -1.5), me(-0.34, 0.98, 1.6)], to: [me(-0.54, 1.0, -1.12), me(-0.4, 0.98, 1.6)], fov: 42 },
      { dur: BOOK - FACE, from: [me(0.62, 0.92, 2.75), me(-0.02, 0.92, 0)], to: [me(0.45, 0.88, 2.45), me(-0.02, 0.95, 0)], fov: 40 },
      // a new book
      { dur: SUNUP - BOOK, from: [eyeB, lookB], to: [eyeB.clone().add(v3(0, -0.05, 0)), lookB.clone().add(v3(0, 0, 0))], fov: 44 },
      // and there it comes
      { dur: END - SUNUP, cam: (k) => { const e = smooth(-0.1, 0.8, k), a = SUN + 0.012, d = lerp(20.4, 36, e); return [v3(D.x - Math.sin(a) * d, sit.y - 0.6 + lerp(2.02, 2.9, e), D.z - Math.cos(a) * d), v3(D.x + 0.1, sit.y - 0.6 + lerp(3.0, 7.7, e), D.z)]; }, fov: 48 }
    ],
    events: [...w.events,
      { at: 0.01, fn: () => { app.audio.cue && app.audio.cue('lastpage'); bye(H, 1.5); } },
      { at: BOOK - 0.05, fn: () => bus.emit('penMorning', {}) }, { at: SUNUP + 0.2, fn: () => bus.emit('sunBack', {}) },
      { at: NAME, fn: () => { name = document.createElement('div'); name.id = 'lastTitle'; name.className = 'logo'; name.innerHTML = '<h1>TIME TREE</h1><h2>The Beginning</h2>'; document.body.appendChild(name); void name.offsetWidth; name.classList.add('on'); } },
      { at: GOLD, fn: () => veil('#fff1cc', { inn: 1.5 }) }],
    update: (dt, t, q) => {
      const i = q.shotAt(t)[0]; if (i !== sec) enter(i);
      const ms = app.audio && app.audio.since ? app.audio.since('lastpage') : null; if (ms !== null && ms > t + 0.09 && ms < t + 6) q.t += Math.min(dt * 0.5, ms - t);
      // the hour: the last of the night, the first spark of the sun, and then all of it
      sky.hold = t < READ ? lerp(4.42, 4.86, t / READ) : t < FACE ? lerp(4.9, 5.22, (t - READ) / (FACE - READ)) : t < BOOK ? lerp(5.24, 5.34, (t - FACE) / (BOOK - FACE)) : t < SUNUP ? 5.5 : lerp(5.3, 6.35, Math.pow((t - SUNUP) / (END - SUNUP), 0.9)); E.wind = 0.32;
      if (steam) steam.update(dt);
      // ---------- the lantern ----------
      const R = L.root; if (sec === 0) { const k = 1 - Math.pow(1 - clamp(t / (READ + 0.6), 0, 1), 1.7); _a.lerpVectors(from, to, k); R.position.set(_a.x + Math.sin(t * 0.8) * 0.14, 0.12 + Math.sin(t * 1.9) * 0.016, _a.z); R.rotation.set(0.16 + Math.sin(t * 1.5) * 0.05, SUN + PI + 2.5 - k * 1.5, Math.sin(t * 1.15) * 0.07); if (t > ring) { ring = t + 1.15; E.sea.ring(R.position.x, R.position.z, 0.5); } L.light(0.0, true); }
      else if (sec === 1 || sec === 2) { const g = sec === 1 ? smooth(READ + 1.0, FACE - 0.4, t) : 1 - 0.45 * smooth(FACE + 0.4, FACE + 2, t); O.rig.pivot.updateWorldMatrix(true, false); at.copy(sec === 1 ? UP : LOW); if (sec === 1) at.y -= 0.34 * (1 - smooth(READ - 0.4, READ + 1.0, t)); { const u = sec === 1; KEEP.h[0].set(at.x - (u ? 0.13 : 0.225), at.y - (u ? 0.255 : 0.03), at.z - 0.02); KEEP.h[1].set(at.x + (u ? 0.13 : 0.225), at.y - (u ? 0.255 : 0.03), at.z - 0.02); } O.rig.pivot.localToWorld(R.position.copy(at)); R.rotation.set(sec === 1 ? 0 : -0.35, SUN + PI, 0, 'YXZ'); L.light(0.12 + 0.62 * g, true); }
      else { R.position.copy(ch(HANG.x, HANG.y, HANG.z)); R.rotation.set(0, sit.a + PI + Math.sin(t * 0.7) * 0.12, Math.sin(t * 1.1) * 0.05, 'YXZ'); L.light(0.66, true); } hook.visible = sec >= 3; L.update(dt);
      // ---------- old Orin ----------
      if (sec === 1) { O.nod = -0.03; O.twist = -0.2; O.look(-0.8, 0.35); O.w.brow = lerp(0.3, 0.9, smooth(READ + 1.6, FACE, t)); }
      if (sec === 2) { O.twist = 0; const a = smooth(FACE + 0.5, FACE + 0.95, t), s = smooth(FACE + 1.6, FACE + 2.6, t); O.look(0.05 * a, lerp(-0.7, -0.1, a) + 0.3 * s); O.w.lid = lerp(0.42, 0.12, a); O.w.smile = 0.15 + s * 0.85; O.w.brow = lerp(0.5, 0.85, a); O.w.fresh = 0.35 + s * 0.4; O.nod = 0.05 * (1 - a); lamp(me(0.5, 1.5, 2.6), 6, '#ffd9b0', 0.85); }
      if (sec === 3 && book) {
        const b = t - BOOK, B = book.root; B.position.copy(ch(0, 0.86, 0.6)); B.rotation.set(-0.16, sit.a, 0, 'YXZ'); B.updateMatrixWorld(); const tip = _a.copy(book.write(b)); B.localToWorld(tip); O.rig.pivot.updateWorldMatrix(true, false); O.rig.pivot.worldToLocal(tip); LAP.h[0].set(tip.x - 0.085, tip.y + 0.045, tip.z - 0.075); LAP.h[1].set(0.36, 0.3, 0.4);
        through(O, true); app.camera.near = 0.06; app.camera.updateProjectionMatrix(); lamp(ch(0.62, 1.42, 0.5), 3.2, '#ffd9a0', 1.5);
      } else { through(O, false); if (app.camera.near !== near0) { app.camera.near = near0; app.camera.updateProjectionMatrix(); } }
      if (sec === 4) { if (book) { book.root.position.copy(ch(0, 0.84, 0.62)); book.done(); } LAP.h[0].set(-0.24, 0.34, 0.46); LAP.h[1].set(0.24, 0.34, 0.46); O.w.up = 1.12; O.nod = -0.06 * smooth(SUNUP + 1, SUNUP + 4, t); }
      lap.visible = sec === 3; O.update(dt); if (sec === 3) { sleeve(O, 0, -0.72, -0.12, -0.62); sleeve(O, 1, 0.62, -0.1, -0.7); } else for (const m of O.sleeves) m.scale.setScalar(1); speak(app, talk, dt, O);
    },
    onEnd: () => {
      over = true; O.remove(); L.dispose(); for (const m of [hook, lap]) { m.removeFromParent(); m.geometry.dispose(); } if (book) book.dispose(); app.camera.near = near0; app.camera.updateProjectionMatrix(); sky.hold = null; E.wind = 0; D.open = D.want = 1; D.apply();
      if (name) { const n = name; n.classList.remove('on'); setTimeout(() => n.remove(), 900); } bye(H); app.prog.end.morning = 1; app.switchEra(F); hero(app, 176, 912); sky.time = 21; sky.apply(); veil('#fff1cc', { out: 1.6 }); next();
    } });
}
