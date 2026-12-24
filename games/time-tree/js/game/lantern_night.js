// Lantern Night: the last chapter of the way home (homecoming.js). It is the evening of the same day, and the Green Door
// stands open: everybody Sprig has met, in every age, comes to Mossbrook.
//   they come, and look up at a Tree that some of them know older and some of them younger; and they find each other (guests)
//   on Lantern Night you write one thing down, and then you let it go (let_go.js)
//   the names (credits.js), one last page (morning_one.js); and then Sprig is there, in the middle of it all, and may stay
import { THREE, clamp, lerp, smooth, lamp, rand } from '../core/engine.js';
import { Party } from './lantern_party.js';
import { heartIn } from '../world/heart.js';
import { words, speak } from './film_words.js';
import { titleCard } from './cinema.js';
import { ride, roll, camAt, clock, hero, stand, veil, YEAR } from './homecoming.js';
import { near } from './heart_home.js';
import { to, between, aside, clean, pair, held, bowl } from './party_film.js';
import { letGo } from './let_go.js';
import { credits } from './credits.js';
import { morningOne } from './morning_one.js';
import { stay } from './free_evening.js';

const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z), PI = Math.PI;

export function lanternNight(app, next, H) {
  const E = app.eras.forest, party = app.party || new Party(app), parts = [guests, letGo, credits, morningOne, stay]; let bad = false, i = 0; H.skip = false; H.party = party; app.prog.flags.lanternNight = 1;
  if (!party.ready) party.build().catch(e => { console.error(e); bad = true; });
  const go = () => { const f = parts[i++]; if (f && !bad) f(app, party, go, H); else end(); };
  const end = () => { if (bad) delete app.prog.flags.lanternNight; next(); };
  ride(app, H, { from: YEAR.city, to: YEAR.forest, min: 4.6, seed: false, mood: 'starlight', veil: '#fff3d2', light: '#ffe2c0', ready: () => party.ready || bad, enter: () => evening(app, E), words: [[0.5, 5.4, '', 'That evening was Lantern Night. And the Green Door stood *open*.']] }, () => { if (H.skip) { H.skip = false; i = 1; if (!bad) begin(app, party); } go(); });
}
const DUSK = 19.75;
// the first picture: the Door in the last light, golden up in the hollow
function evening(app, E) {
  if (app.era !== E) app.switchEra(E); heartIn(E, true); E.setDim(0); E.portal.setOpen(true, true); clock(app, DUSK); const D = E.portal; hero(app, D.x + 30, D.z + 20); camAt(app, near(E, 15.6, 4.6, 1.5), near(E, 1, 0, 3.0), 50);
}
function begin(app, party) { app.sky.time = 20.5; app.sky.apply(); hero(app, 176, 912); party.begin(); }

// ---------- they come ----------
// who comes out of the Door, when, and where they stop: a metres in front of it, b to the side
const WALK = [['orin', 0.1, 12.0, -0.62], ['skye', 0.4, 13.6, -2.4], ['vela', 0.9, 11.9, -3.1], ['vesper', 1.4, 11.9, 0.72], ['pixel', 1.8, 13.8, 2.5], ['lio', 2.2, 13.2, -4.6], ['rook', 2.6, 12.0, 3.4], ['wren', 2.9, 9.6, -6.0], ['juno', 3.3, 13.0, 5.4], ['quill', 3.8, 7.0, 4.4], ['cf3', 4.4, 6.0, -1.9], ['cf4', 4.5, 5.7, -1.0]];
export function guests(app, party, next, H) {
  const E = app.eras.forest, D = E.portal, T = party.town, g = party.at(150, 880), at = (a, b, y) => near(E, a, b, y), sq = (x, y, z) => v3(x, g + y, z), talk = { t: 0, who: '' }, fx = app.fx, rigs = {}; for (const id of ['vela', 'orin', 'vesper', 'quill', 'wren', 'juno', 'pixel', 'skye']) rigs[id === 'orin' ? 'young' : id] = party[id].rig;
  for (const id of ['rowan', 'hazel', 'pip', 'fennick']) { const v = T.find(id); if (v) rigs[id] = v.rig; }
  const UP = 4.8, IN = 10.44, SONG = 14.2, SEE = 19.4, HUM = 21.5, OLD = 24.1, WICK = 27.9, TRICK = 33.1, POST = 37.4, BOWL = 42.4, END = 50.0;      // (when each picture begins)
  const w = words(app, talk, [
    [UP + 0.4, UP + 2.6, 'young', 'It\'s got so *big*.'], [UP + 2.8, UP + 4.9, 'vesper', '...It\'s so *young*.'],
    [SONG + 0.4, SONG + 2.3, 'vela', 'Who taught you that song?'], [SONG + 2.5, SONG + 5.1, 'quill', 'Nobody. *Everybody* knows that one.'], [SEE + 0.5, SEE + 2.0, 'vela', '...Do they.'], [HUM + 0.1, HUM + 2.3, 'young', '*Hm*, hm, hm, *hmmm*, hm...'],
    [OLD + 0.3, OLD + 2.0, 'wren', 'Is it always this *loud*?'], [OLD + 2.1, OLD + 3.8, 'rowan', 'Only when we\'re happy.'],
    [WICK + 0.4, WICK + 2.8, 'vesper', 'Remarkable. What does it *run* on?'], [WICK + 3.0, WICK + 5.0, 'hazel', 'A candle, dear.'],
    [TRICK + 0.3, TRICK + 1.9, 'pip', 'Does it do *tricks*?'], [TRICK + 2.0, TRICK + 3.3, 'byte', '*Bip.* Does *Pip*?'],
    [POST + 0.5, POST + 2.6, 'aegis', 'Tonight I am a *lamp post*.'], [POST + 3.0, POST + 4.8, 'aegis', '...I *like* it.'],
    [BOWL + 0.2, BOWL + 3.3, 'juno', 'Eleven thousand years, and nobody ever gave you a *NOODLE*?!'], [BOWL + 4.3, BOWL + 6.9, 'fennick', '...It\'s soup. With *rope* in it.']]);
  const F = {}; for (const [id] of WALK) { F[id] = { x: D.x, z: D.z, hide: true, pose: { h0: null, h1: null, lean: 0, twist: 0, bob: 0 }, look: [0, 0] }; }
  const two = (...q) => pair(app, ...q), nood = bowl(); let slurp = 0;
  // the bowl goes from one to the other (drink: and up to the mouth)
  const serve = (v, drink) => { v.rig.root.add(nood); if (v.tool) v.tool.visible = false; slurp = 0; const h = { h0: v3(-0.19, 0.42, 0.42), h1: v3(0.19, 0.42, 0.42), lean: 0, twist: 0, bob: 0 }; v.do = (t, dt) => { slurp += dt; const u = drink ? smooth(0.25, 0.6, slurp) * (1 - smooth(1.05, 1.35, slurp)) : -smooth(0.3, 0.9, slurp) * 0.4, y = 0.42 + Math.max(0, u) * 0.2, z = 0.44 - u * 0.05; h.h0.set(-0.19, y, z); h.h1.set(0.19, y, z); h.lean = -Math.max(0, u) * 0.16; nood.position.set(0, y - 0.05, z + 0.04); nood.rotation.x = -Math.max(0, u) * 0.75; if (Math.random() < dt * 4) { const p = nood.getWorldPosition(v3(0, 0, 0)); fx.one('mist', p.x + (Math.random() - 0.5) * 0.1, p.y + 0.2, p.z, 0, 0.3, 0, { life: 0.9, scale: 0.045, a: 0.2 }); } return h; }; };
  const eyes = (id, x, y) => { const v = T.find(id); if (v) v.eyes = x === null ? null : [x, y]; }, face = (id, yaw) => { const v = T.find(id); if (v) v.faceYaw = yaw; };
  roll(app, { mood: 'lanterns', skipAfter: 0.8, captions: w.captions,
    shots: clean(app, [
      // out of the Door, one after another
      { dur: UP, from: [at(15.6, 4.6, 1.5), at(1, 0, 3.0)], to: [at(15.0, 3.6, 1.35), at(4.5, 0, 2.0)], fov: 50 },
      // and they all look up
      { dur: IN - UP, from: [at(8.7, 0.35, 0.82), at(12.4, -0.05, 0.98)], to: [at(9.0, 0.2, 0.78), at(12.4, 0.02, 1.04)], fov: 46 },
      // Mossbrook
      { dur: SONG - IN, from: [sq(150, 8.2, 913), sq(149, 5, 860)], to: [sq(150.6, 5.4, 905), sq(149.4, 3.4, 862)], fov: 55 },
      // the song
      { dur: SEE - SONG, from: [sq(145.75, 0.98, 875.0), sq(143.75, 0.82, 871.9)], to: [sq(145.5, 0.95, 874.6), sq(143.75, 0.82, 871.9)], fov: 46, of: ['vela', 'quill'] },
      { dur: HUM - SEE, from: [sq(145.0, 1.0, 874.75), sq(143.1, 0.84, 872.55)], to: [sq(144.85, 1.0, 874.6), sq(143.1, 0.85, 872.55)], fov: 34, of: ['vela', 'quill'] },
      // (there is somebody over there with a book, and he doesn't know that he is doing it)
      { dur: OLD - HUM, from: [sq(143.95, 0.95, 875.6), sq(146.6, 0.74, 877.6)], to: [sq(144.2, 0.92, 875.8), sq(146.6, 0.76, 877.6)], fov: 40, of: ['orin'], wide: 0.95 },
      // two who keep things
      { dur: WICK - OLD, from: [sq(152.7, 1.1, 884.0), sq(155.45, 0.85, 886.9)], to: [sq(152.9, 1.05, 884.2), sq(155.45, 0.85, 886.9)], fov: 44, of: ['wren', 'rowan'] },
      // a candle
      { dur: TRICK - WICK, from: [sq(158.1, 1.0, 877.7), sq(161.0, 0.82, 879.85)], to: [sq(158.4, 0.98, 877.9), sq(161.0, 0.82, 879.85)], fov: 42, of: ['hazel', 'vesper'] },
      // tricks
      { dur: POST - TRICK, from: [sq(151.2, 0.85, 873.9), sq(153.9, 0.85, 871.4)], to: [sq(151.4, 0.8, 873.7), sq(153.9, 0.95, 871.4)], fov: 48, of: ['pip'] },
      // a lamp post
      { dur: BOWL - POST, from: [sq(139.9, 0.62, 876.1), sq(133.3, 3.0, 872.5)], to: [sq(139.5, 0.68, 875.8), sq(133.3, 3.35, 872.5)], fov: 68, of: ['posy', 'skye'] },
      // and a bowl of noodles
      { dur: END - BOWL, from: [sq(160.55, 1.12, 887.55), sq(162.95, 0.8, 889.7)], to: [sq(160.85, 1.05, 887.85), sq(162.95, 0.82, 889.7)], fov: 48, of: ['juno', 'fennick'], wide: 1.1 }
    ]),
    events: w.events.concat([
      { at: 0.01, fn: () => { app.audio.cue && app.audio.cue('lanterns'); app.bus.emit('timeTravel', { phase: 'arrive', to: 'forest' }); } },
      { at: IN, must: true, fn: () => { for (const [id] of WALK) party[id].film = null; begin(app, party); } },
      { at: IN + 0.05, fn: () => titleCard('THAT EVENING', 'LANTERN NIGHT', 'Mossbrook, Year 1,024', 3300, 'era forest') },
      { at: SONG, fn: () => { two('vela', [142.95, 872.55], 'quill', [144.5, 871.25], [145.7, 874.9], 'lyre', 'lyre', 0.5); stand(app, 'orin', 146.35, 877.45, to([146.35, 877.45], [143.9, 875.6]) + 0.25, 'read'); eyes('vela', 0.8, 0); eyes('quill', -0.6, 0.1); } },
      // (she looks round)
      { at: SEE, fn: () => { party.vela.act = 'idle'; eyes('vela', 0.5, 0); face('vela', 0.85); } }, { at: SEE + 0.8, fn: () => { eyes('vela', -0.9, 0.1); face('vela', 1.15); } }, { at: HUM, fn: () => { eyes('orin', 0, -0.75); } },
      { at: OLD, fn: () => { eyes('vela', null); eyes('quill', null); eyes('orin', null); two('wren', [156.2, 886.25], 'rowan', [154.75, 887.55], [152.8, 884.1], 'staff', 'staff', 0.5); eyes('wren', 0.7, 0.1); eyes('rowan', -0.7, 0.1); } },
      { at: WICK, fn: () => { eyes('wren', null); eyes('rowan', null); two('hazel', [160.45, 880.55], 'vesper', [161.6, 879.2], [158.2, 877.8], 'idle', 'idle', 0.42); eyes('vesper', 0.1, -0.7); eyes('hazel', -0.7, 0.1); held(party.vesper, true); const h = T.find('hazel'); if (h && h.tool) h.tool.visible = false; } },
      { at: WICK + 2.9, fn: () => eyes('vesper', 0.8, 0.15) },
      { at: TRICK, fn: () => { eyes('vesper', null); eyes('hazel', null); const p = stand(app, 'pip', 153.5, 871.0, 0.3, 'idle'); if (p) { p.faceYaw = -0.4; p.eyes = [-0.7, 0.5]; } party.byte.film = { at: sq(154.6, 1.25, 871.9), yaw: -1.7, face: 'idle' }; } },
      { at: TRICK + 2.0, fn: () => { party.byte.film.face = 'happy'; } }, { at: TRICK + 3.3, fn: () => { const p = T.find('pip'); if (p) { p.eyes = null; p.rig.flip = 1; p.rig.kick(1.2); } } },
      { at: POST, fn: () => { party.byte.film = null; stand(app, 'posy', 135.0, 875.0, to([135.0, 875.0], [132.6, 872.2]) + 0.7, 'idle'); stand(app, 'skye', 136.4, 873.0, to([136.4, 873.0], [132.6, 872.2]) - 0.6, 'idle'); for (const id of ['posy', 'skye']) eyes(id, 0, 1); } },
      { at: BOWL, fn: () => { eyes('posy', null); eyes('skye', null); two('fennick', [163.42, 889.0], 'juno', [162.4, 890.3], [160.5, 887.5], 'idle', 'idle', 0.6); eyes('juno', -0.75, 0.1); eyes('fennick', 0.6, -0.4); serve(party.juno, 0); } },
      { at: BOWL + 2.9, fn: () => { serve(T.find('fennick'), 1); } }, { at: BOWL + 4.1, fn: () => eyes('fennick', 0, 0.2) }, { at: BOWL + 6.4, fn: () => eyes('fennick', 0.8, 0.1) },
      { at: END - 0.55, fn: () => veil('#1a1030', { inn: 0.5 }) }
    ]),
    update: (dt, t) => {
      speak(app, talk, dt, null, rigs);
      if (t < IN) {
        // out of the light, a few steps, round, and up
        for (const [id, t0, a1, b1] of WALK) {
          const v = party[id], f = F[id], sp = id === 'skye' || id === 'pixel' ? 3.7 : id === 'wren' ? 2.0 : 2.9, b0 = clamp(b1 * 0.25, -1.1, 1.1), L = Math.hypot(a1 - 0.2, b1 - b0), u = clamp((t - t0) * sp / L, 0, 1), p = at(lerp(0.2, a1, u), lerp(b0, b1, u), 0), late = t0 + L / sp, turn = smooth(late, late + 0.7, t);
          f.hide = t < t0; f.x = p.x; f.y = p.y; f.z = p.z; f.speed = u < 1 && t > t0 ? sp : 0; const way = D.face + Math.atan2(b1 - b0, a1 - 0.2); f.yaw = between(way, D.face + PI + (id === 'orin' ? 0.12 : id === 'vesper' ? -0.1 : b1 * -0.05), turn);
          // (at the end the two who spoke look at each other)
          const eye = id === 'orin' || id === 'vesper' ? smooth(UP + 4.6, UP + 5.1, t) : 0, s = id === 'orin' ? 1 : -1; f.look[0] = eye * s * 0.9; f.look[1] = turn * (1 - eye * 0.8); f.pose.lean = -0.24 * turn * (1 - eye * 0.7); f.yaw += eye * s * 0.55; f.mode = (id === 'pixel' || id === 'skye') && u >= 1 && Math.sin(t * 6.5 + b1) > 0.55 && t < UP + 2 ? 'cheer' : 'ground';
          const book = id === 'orin' || id === 'vesper'; f.pose.h0 = book ? v3(-0.16, 0.5, 0.42) : null; f.pose.h1 = book ? v3(0.16, 0.5, 0.42) : null; if (t > t0 && t - dt <= t0) fx.burst(v.guest ? 'spark' : 'gold', p.x, p.y + 0.8, p.z, 16, 1.8, { up: 1 }); v.filmed(dt, f);
        }
        const b = party.byte, bt = t - 3.0; b.root.visible = bt > 0; if (bt > 0) { const q = at(clamp(bt * 2.6, 0.3, 7.6), 2.4 + Math.sin(bt * 2.2) * 0.9, 2.1 + Math.sin(bt * 3.1) * 0.35); if (!b.film) b.pos.copy(q); b.film = { at: q, yaw: D.face + PI * smooth(3.0, 3.8, bt), face: 'happy' }; b.update(dt, app.player.pos, 0); }
        // (the gold up in the Tree, on all their faces)
        const beat = Math.exp(-E.heart.gem.since * 2.4); if (t < UP) lamp(at(8.5, 1.5, 6.5), 30, '#ffe6a0', 14); else lamp(at(4.4, 0.4, 7.0), 34, '#ffd27a', 22 + beat * 9);
        party.glow = 0;
      } else {
        // (their light: the whole square, or something nearer)
        const L = t > BOWL ? [161.0, 2.2, 888.6, 2.6] : t > POST ? null : t > TRICK ? [152.4, 2.3, 873.4, 2.3] : t > WICK ? [159.2, 2.3, 878.5, 2.3] : t > OLD ? [153.5, 2.4, 884.8, 2.5] : t > HUM ? [144.6, 2.2, 876.6, 1.9] : t > SONG ? [145.2, 2.3, 873.9, 2.3] : null;
        party.glow = L ? 0 : 13; if (L) lamp(sq(L[0], L[1], L[2]), 13, '#ffc27a', L[3]);
        if (party.byte.film && t < TRICK) party.byte.film = null;
        // Halcyon, once across the whole picture
        const s = (t - IN + 0.4) / 4.4; party.birdFilm = s < 1; if (s < 1) party.bird.pose(s > 0.45 && s < 0.8 ? 'fly' : 'glide', { roll: 0.2 }).at(lerp(196, 92, s), g + lerp(17, 34, s * s), lerp(884, 822, s), Math.atan2(-104, -62));
        const A = party.aegis; A.pose('stand', { gone: 1, shieldUp: 0, eye: 1.2, headPitch: t > POST ? 0.55 : 0.16, headYaw: t > POST && t < BOWL ? 0.3  : 0 });
      }
    },
    onEnd: () => { for (const id in rigs) rigs[id].talk = 0; for (const v of T.people) v.eyes = null; const h = T.find('hazel'); if (h && h.tool) h.tool.visible = true; party.byte.film = null; party.birdFilm = false; held(party.vesper, null); nood.userData.free(); for (const v of [party.juno, T.find('fennick')]) if (v) { v.do = null; if (v.tool) v.tool.visible = true; } aside(app); for (const [id] of WALK) party[id].film = null; T.hour = -1; next(); } });
}
