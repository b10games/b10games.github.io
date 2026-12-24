// And then Sprig is there, in the middle of it all, and may stay: the end of the way home (homecoming.js).
//   stay: the last little film, which ends exactly where the game goes on
//   free: whatever the films have held on to is let go of again
//   photoAgain: Byte takes another picture (the last part of credits.js)
//   and a job for that evening: to say good evening to everybody who has come
import { THREE, clamp, smooth } from '../core/engine.js';
import { QUESTS } from './quests.js';
import { syncHearts } from '../world/heart.js';
import { words } from './film_words.js';
import { roll, hero, gazeAt, folk, veil } from './homecoming.js';
import { Party } from './lantern_party.js';
import { credits } from './credits.js';

const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z), PI = Math.PI, AT = { x: 156, z: 893.4, yaw: PI + 0.25 };

// ---------- saying good evening ----------
export const ALL = ['vela', 'orin', 'wren', 'lio', 'skye', 'vesper', 'juno', 'rook', 'pixel', 'quill', 'cf3', 'cf4', 'byte', 'aegis'];
const met = (g) => g.prog.guests || {}, count = (g) => ALL.filter(id => met(g)[id]).length;
export function greet(g, id) { if (ALL.includes(id)) (g.prog.guests || (g.prog.guests = {}))[id] = 1; }
const nearest = (g) => {
  const Y = g.party; if (!Y || !Y.on) return [160, 882]; const P = g.player.pos; let best = null, bd = 1e9;
  for (const id of ALL) { if (met(g)[id]) continue; const o = Y[id]; if (!o || !o.pos) continue; const d = Math.hypot(o.pos.x - P.x, o.pos.z - P.z); if (d < bd) { bd = d; best = [o.pos.x, o.pos.z, o.pos.y + (id === 'aegis' ? 9.6 : id === 'byte' ? 0.9 : 2.3)]; } } return best;
};
QUESTS.guests = { kind: 'side', era: 'forest', title: 'Good Evening, Everybody', desc: 'They have come from the first days and from the last ones, and they are only here tonight. (Should the morning come too soon: Hazel can always be talked into another Lantern Night.)',
  steps: [{ id: 'all', text: g => g.party && g.party.on ? `Say good evening to everybody who has come (${count(g)}/${ALL.length})` : 'Ask *Hazel* for another Lantern Night, and say good evening to everybody', where: nearest, check: g => count(g) >= ALL.length }], reward: { amber: 400, items: { dew: 2 } } };

// ---------- the last little film ----------
export function stay(app, party, next, H) {
  const E = app.eras.forest, P = app.player, C = app.camera; if (app.era !== E) app.switchEra(E); party.begin(); party.glow = 13; const g = party.at(150, 880);
  app.sky.hold = null; app.sky.time = 21; app.sky.apply(); party.town.hour = -1; hero(app, AT.x, AT.z, AT.yaw, true); folk(app); party.greats();
  app.cam.pitch = 0.1; app.cam.snap(P.pos, AT.yaw - PI); const e1 = C.position.clone(), l1 = C.getWorldDirection(v3(0, 0, 0)).multiplyScalar(14).add(e1), e0 = v3(168, g + 25, 928), l0 = v3(118, g + 33, 770), eye = v3(0, 0, 0), look = v3(0, 0, 0);
  const n = app.prog.flags.nights || 0, w = words(app, { t: 0, who: '' }, [[0.8, 5.0, '', !H.again ? 'But on Lantern Night, nobody has to go home *yet*.' : n < 2 ? 'And so there were *two* Lantern Nights that year.' : n < 3 ? 'And then there were *three*.' : 'And there was *another* Lantern Night that year. Nobody complained.']]); P.gaze = v3(0, 0.95, 0);
  roll(app, { mood: 'lanterns', skipAfter: 0.4, captions: w.captions, shots: [{ dur: 7.2, fov: 55, cam: (k) => { const a = smooth(0, 1, k), b = smooth(0.12, 1, k); return [eye.lerpVectors(e0, e1, a), look.lerpVectors(l0, l1, b)]; } }],
    update: (dt, t) => { P.gaze && P.gaze.set(Math.sin(t * 0.7) * 0.3 * (1 - smooth(5.4, 6.4, t)), 0.95 * (1 - smooth(5.6, 6.6, t)), 0); }, onEnd: next });
}

// ---------- everything back into Sprig's own hands ----------
export function free(app) {
  const P = app.player, sky = app.sky; P.lock = 0; P.pose = null; P.gaze = null; P.forceMode = null; P.rig.laugh = 0; P.rig.talk = 0; P.rig.root.visible = P.rig.tailMesh.visible = true;
  sky.hold = null; sky.frozen = false; sky.apply(); gazeAt(app, null); const T = app.town; for (const t of (T && T.towns) || [T]) if (t && t.people) for (const v of t.people) { v.film = null; v.do = null; v.eyes = null; } syncHearts(app); app.cam.snap(P.pos, app.cam.yaw);
}
// Sprig has the evening to spend: what there is to know about it
export function evening(app, again) {
  const Y = app.party; if (!Y || !Y.on) return; app.banner('Lantern Night', again ? 'They have all come back' : 'Everybody is here. Stay as long as you like', 5200); const L = [[8, () => { if (app.quests.state('guests') === -1) { app.prog.track = 'guests'; app.quests.start('guests'); } }], [17, () => app.hud.toast('Take a <b>paper lantern</b> from Hazel\'s table, write one thing on it, and let it go', '#ffc255')], [40, () => app.hud.toast('The story is over. <b>The world is not:</b> there are still dark roots in every age, and they still need a seed', '#9dff7a')]];
  if (again) L.length = 1; Y.tips = L; Y.tipT = 0;
}
// ---------- Hazel has turned the calendar ----------
export function nightAgain(app) {
  const P = app.player, F = app.prog.flags; if (app.homing || app.era.id !== 'forest' || app.state !== 'play') return false; if (P.ride) P.ride.dismount(true); if (app.party) app.party.end(true);
  const H = app.homing = { app, skip: false, again: true }, C = app.camera, e = C.position.clone(), l = C.getWorldDirection(v3(0, 0, 0)).multiplyScalar(10).add(e), Y = new Party(app); let bad = false, over = false; F.nights = (F.nights || 0) + 1; P.lock = 1; P.vel.set(0, 0, 0);
  veil('#0c0a1c', { inn: 0.8 }); Y.build().catch(q => { console.error(q); bad = true; });
  // (the picture is dark until they are all there)
  roll(app, { mood: 'starlight', noSkip: true, shots: [{ dur: 1e9, cam: () => [e, l] }], update: (dt, t, film) => { if (!over && t > 1.1 && (Y.ready || bad)) { over = true; film.finish(false); } }, onEnd: () => {
    const home = () => { app.homing = null; free(app); if (Y.on) { app.save(); evening(app, true); } };
    if (bad) { if (app.party === Y) app.party = null; delete F.lanternNight; veil('#0c0a1c', { out: 0.8 }); app.hud.toast('A gust of wind has blown all the lanterns out. <b>Ask Hazel again</b>', '#ffd98a'); home(); return; }
    F.lanternNight = 1; veil('#0c0a1c', { out: 1.6 }); stay(app, Y, home, H); Y.sky.go(60);
  } }); return true;
}

// ---------- one more picture ----------
export function photoAgain(app) {
  const Y = app.party, P = app.player; if (!Y || !Y.on || app.homing || app.state !== 'play') return false; if (P.ride) P.ride.dismount(true); const H = app.homing = { app, skip: false, photoOnly: true }, x = P.pos.x, z = P.pos.z, yaw = P.yaw, h = app.sky.time;
  credits(app, Y, () => { const s = H.sheet; if (s) { s.el.style.transition = 'opacity .9s'; s.el.style.opacity = 0; setTimeout(() => s.remove(), 1000); H.sheet = null; } hero(app, x, z, yaw, true); app.sky.time = h; app.homing = null; free(app); app.save(); }, H); return true;
}
