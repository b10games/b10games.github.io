// The curtain call. Everybody dances round the well, exactly on the beat of the music, and age by age they step forward,
// bow, and have their names written under them. Then the great ones; then the Keepers, up among the stars; then Sprig,
// with everything that was done on the way. And at the very end Byte takes a picture of everybody.
import { THREE, clamp, lerp, damp, smooth, rand, lamp, worldMat, TAU } from '../core/engine.js';
import { words, speak } from './film_words.js';
import { roll, hero, camAt, veil } from './homecoming.js';
import { titleCard } from './cinema.js';
import { KeeperStars, sixAt, glowMatOf } from '../world/keeper_stars.js';
import { NAMES } from './story.js';
import { ZONE_NAMES } from './restore.js';
import { bowl } from './party_film.js';

const V = THREE.Vector3, PI = Math.PI, v3 = (x, y, z) => new V(x, y, z), D2R = PI / 180;
export const BAR = 240 / 92, BEAT = BAR / 4;      // (the music: audio/finale_audio.js 'curtain')
export const PHOTO = 'tt_photo_v1';

// who steps forward when, from left to right
const SKY = ['lio', 'wren', 'vela', 'orin', 'skye'], WOOD = ['fennick', 'marigold', 'bramble', 'rowan', 'hazel', 'thistle'], WOOD2 = ['peony', 'oswin', 'clover', 'pip', 'juni', 'posy', 'basil', 'tansy', 'moss'], CITY = ['quill', 'juno', 'vesper', 'cf3', 'cf4', 'rook', 'pixel'];
// how they stand for the picture: four rows, and Sprig in the middle of it
const PICTURE = [['clover', 'posy', 'skye', 'me', 'orin', 'pip', 'pixel', 'basil'], ['lio', 'juni', 'vela', 'hazel', 'rowan', 'vesper', 'cf3', 'cf4'], ['moss', 'tansy', 'wren', 'marigold', 'juno', 'quill', 'peony'], ['thistle', 'oswin', 'fennick', 'bramble', 'rook']];
const ROLE = { pip: 'Bug catcher', posy: 'Flower girl', skye: 'Kite chaser', cf3: 'From Lumen Row', cf4: 'From Lumen Row', basil: 'Gardener', clover: 'Bookworm', tansy: 'Baker', moss: 'Woodcutter', peony: 'Herb gatherer', juni: 'Scout' };
const LESSER = { basil: 'Basil', clover: 'Clover', tansy: 'Tansy', moss: 'Moss', peony: 'Peony' };

// one round of the dance is eight bars: two to the left, two to the right, one in with both arms up, one out again, once
// round on the spot, and four claps. b: beats since it began. o: { a angle, r radius, y hop, turn, sp speed, face, pose }
export function step(b, o, i = 0) {
  const q = ((b % 32) + 32) % 32, hop = Math.abs(Math.sin(PI * b)), s = Math.sin(PI * b + (i % 2) * PI), h0 = o.pose.h0, h1 = o.pose.h1, in2 = smooth(16, 19.6, q) * (1 - smooth(20, 23.6, q)); o.a = 0; o.turn = 0; o.face = 0; o.sp = 0; o.pose.lean = 0; o.pose.twist = 0;
  if (q < 16) { const L = q < 8, u = L ? q / 8 : (16 - q) / 8; o.a = 1.55 * u; o.sp = 2.1; o.face = L ? 1 : -1; o.pose.twist = s * 0.16; } else if (q >= 24 && q < 28) { o.turn = TAU * smooth(24.1, 27.7, q); o.sp = 1.2; } else if (q < 24) o.sp = 1.3;
  o.r = -1.75 * in2; o.y = hop * (0.07 + 0.1 * in2); const up = Math.max(in2, q >= 24 && q < 28 ? 0.7 * smooth(24, 24.6, q) * (1 - smooth(27.2, 28, q)) : 0), clap = q >= 28 ? 1 : 0, c = clap ? 0.09 + 0.2 * Math.abs(Math.cos(PI * b)) : 0;
  if (clap) { h0.set(-c, 0.62, 0.42); h1.set(c, 0.62, 0.42); } else { h0.set(-0.44 + up * 0.04, 0.52 + up * 0.52 + s * 0.05, 0.14); h1.set(0.44 - up * 0.04, 0.52 + up * 0.52 - s * 0.05, 0.14); } o.pose.lean = -0.14 * up; return o;
}

// everything that was done on the way, in a few lines
export function journey(app) {
  const S = app.prog, F = S.flags, n = (o) => Object.values(o || {}).filter(Boolean).length, min = Math.floor((S.playTime || 0) / 60), healed = Object.keys(ZONE_NAMES).filter(id => S.healed && S.healed[id]).length + n(S.harps) + n(S.relays), ride = [F.glimbond, F.hoverboard, F.lark, F.nimbus].filter(Boolean).length, L = [];
  L.push([min >= 60 ? Math.floor(min / 60) + ' h ' + (min % 60) + ' min' : min + ' min', 'on the way']); const many = (k, one, more) => L.push([k, k === 1 ? one : more]); many(n(S.found), 'place found', 'places found'); many(n(S.talked), 'bean met', 'beans met'); many(healed, 'place brought back to life', 'places brought back to life'); many((S.weapons || []).length, 'weapon, and it was enough', 'weapons, none of them alike');
  if (ride) L.push([ride, ride > 1 ? 'friends to ride' : 'friend to ride']); L.push([1, 'promise kept', 1]); return L;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
class Sheet {
  constructor() {
    const e = this.el = document.createElement('div'); e.id = 'credits'; e.innerHTML = '<div class="crHead"><small></small><b></b><span></span></div><div class="crTags"></div><div class="crNums"></div><div class="crPhoto"><figure><div class="crPic"></div><figcaption><i></i></figcaption></figure><p class="crThanks"></p></div>';
    document.body.appendChild(e); this.head = e.querySelector('.crHead'); this.tags = e.querySelector('.crTags'); this.nums = e.querySelector('.crNums'); this.photo = e.querySelector('.crPhoto'); this.T = []; void e.offsetWidth;
  }
  title(small, big, sub = '', cls = '') { const h = this.head; h.className = 'crHead'; void h.offsetWidth; if (!big) return; h.children[0].textContent = small; h.children[1].textContent = big; h.children[2].textContent = sub; h.className = 'crHead on ' + cls; }
  clear() { this.tags.innerHTML = ''; this.T.length = 0; this.nums.className = 'crNums'; }
  // a name under somebody (or beside a star): at() = where it belongs in the world
  tag(name, role, at, cls = '', color = '') { const t = document.createElement('div'); t.className = 'crTag ' + cls; t.innerHTML = `<b${color ? ` style="color:${color}"` : ''}>${esc(name)}</b>${role ? `<span>${esc(role)}</span>` : ''}`; this.tags.appendChild(t); const o = { t, at, cls, on: false }; this.T.push(o); return o; }
  show(o) { if (!o || o.on) return; o.on = true; void o.t.offsetWidth; o.t.classList.add('on'); }
  place(cam) { const W = innerWidth, H = innerHeight, q = this.q || (this.q = new V()); for (const o of this.T) { o.at(q); q.project(cam); const x = (q.x * 0.5 + 0.5) * W, y = (0.5 - q.y * 0.5) * H; o.t.style.left = clamp(x, 40, W - 40).toFixed(1) + 'px'; if (o.cls.includes('star') || o.cls.includes('big')) o.t.style.top = clamp(y, H * 0.1, H * 0.86).toFixed(1) + 'px'; } }
  remove() { this.el.remove(); }
}

export function credits(app, party, next, H) {
  const E = app.eras.forest, T = party.town, P = app.player, fx = app.fx, sc = E.scene, g = party.at(150, 880), q = (x, y, z) => v3(x, g + y, z), talk = { t: 0, who: '' }, tmp = v3(0, 0, 0), S = party.sky, CX = 150, CZ = 880; app.sky.time = 21; app.sky.apply();
  const b = (n) => n * BAR, S0 = 0, S1 = b(3), S2 = b(6), S3 = b(9), S4 = b(12), S5 = b(15), S6 = b(18), S7 = b(21), S8 = b(24), FLASH = b(27.5), ONLY = !!H.photoOnly, END = FLASH + (ONLY ? 5.6 : 8.4);      // (ONLY: Byte takes the picture once more, free_evening.js)
  const sheet = H.sheet = new Sheet(), who = {}, all = T.people.filter(v => !v.def.gone); for (const v of all) who[v.id] = v; who.me = { id: 'me', me: true, rig: P.rig, def: {}, tool: null };
  // everybody has a sheet of their own that says where they are and what they do
  const list = Object.values(who).map((v, i) => { const o = { v, id: v.id, i, a: 0, r: 0, y: 0, turn: 0, sp: 0, face: 0, pose: { h0: v3(-0.4, 0.5, 0.1), h1: v3(0.4, 0.5, 0.1), lean: 0, twist: 0, bob: 0 }, look: [0, 0], F: null, lift: 0 }; o.F = { x: 150, z: 880, yaw: 0, pose: o.pose, look: o.look, speed: 0, hide: false }; if (!v.me) v.film = o.F; return o; }), by = {}; for (const o of list) by[o.id] = o;
  let front = [], ring = list, sec = -1, t0 = 0, shot = null; const nood = bowl(); nood.visible = false; sc.add(nood);
  const tools = (o, on) => { if (o.v.tool) o.v.tool.visible = on; };
  // the light on whoever is in front, and the warm light over the square behind them
  const L = { p: v3(0, 0, 0), r: 0, k: 0 };
  // a new group steps forward (x0: the middle of the line)
  const group = (ids, title, gap, z = 891.3, x0 = 150.4) => {
    sheet.clear(); for (const o of front) tools(o, false); front = ids.map(id => by[id]).filter(Boolean); ring = list.filter(o => !front.includes(o) && o.id !== 'me' && !o.v.me); const n = front.length; let w = 0; const W = front.map(o => (o.v.def && o.v.def.kid ? 0.82 : 1) * gap); W.forEach((k, i) => { w += i ? (k + W[i - 1]) / 2 : 0; }); let x = x0 - w / 2;
    front.forEach((o, i) => { if (i) x += (W[i] + W[i - 1]) / 2; o.fx = x; o.fz = z + (o.v.def && o.v.def.kid ? 0.5 : 0) + (i % 2 ? 0.12 : 0); o.late = 0.12 * Math.abs(i - (n - 1) / 2); tools(o, true); const N = NAMES[o.id] || {}, name = N.name || LESSER[o.id] || (o.v.def && o.v.def.name) || o.id; o.tag = sheet.tag(name, ROLE[o.id] || N.title || '', (p) => p.set(o.F.x, o.F.y ?? g, o.F.z), n > 7 ? 'small' : '', N.color || ''); });
    if (title) sheet.title(...title);
  };
  const w = words(app, talk, [[b(24.55), b(26.55), 'byte', '*Bip.* Everybody say *noodle*!']]);
  // a wooden stand for the picture: three steps, made this afternoon by Bramble and Oswin
  const stand3 = new THREE.Group(), wood = worldMat({ color: '#a8703c', wrap: 0.5 }), dark = worldMat({ color: '#6e4524', wrap: 0.5 }); stand3.visible = false; for (let i = 0; i < 3; i++) { const h = 0.4 * (i + 1), m = new THREE.Mesh(new THREE.BoxGeometry(9.6 - i * 0.5, 0.1, 1.12), wood), f = new THREE.Mesh(new THREE.BoxGeometry(9.4 - i * 0.5, h - 0.1, 0.08), dark); m.position.set(0, h - 0.05, -1.12 * (i + 1)); f.position.set(0, (h - 0.1) / 2, -1.12 * (i + 1) + 0.5); m.receiveShadow = true; stand3.add(m, f); } const PX = 146.9, PZ = 893.7; stand3.position.set(PX, g, PZ + 0.02); sc.add(stand3);
  const rows = () => { sheet.clear(); sheet.title(); front = []; ring = []; stand3.visible = true; for (const o of list) { o.row = undefined; tools(o, true); } PICTURE.forEach((R, r) => { const L2 = R.filter(id => by[id]), gap = r === 0 ? 1.06 : r === 3 ? 1.3 : 1.12; L2.forEach((id, i) => { const o = by[id]; o.row = r; o.px = PX + (i - (L2.length - 1) / 2) * gap; o.pz = PZ - r * 1.12; o.lift = r * 0.4; }); }); for (const o of list) if (o.row === undefined) { o.F.hide = true; } };
  const stars = party.stars || (party.stars = new KeeperStars(sc)), seven = new THREE.Sprite(glowMatOf(2.2, 1.45, 0.62)); seven.visible = false; seven.renderOrder = -1; sc.add(seven); const KEEP7 = v3(Math.sin(-5.5 * D2R) * Math.cos(17.5 * D2R), Math.sin(17.5 * D2R), -Math.cos(-5.5 * D2R) * Math.cos(17.5 * D2R));
  const eyeS = v3(-176, Math.max(E.groundAt(-176, 668), 0) + 27, 668), far = (d) => (p) => p.copy(app.camera.position).addScaledVector(d, 900); let lit = 0;
  // the great ones: whose picture is it now?
  const B = E.sys.boss, stag = party.stag || null, great = [['Glimmerhorn', 'Spirit of Whisperwood', '#ffe6a0'], ['Halcyon', 'The first kingfisher', '#8fd8ff'], ['AEGIS', 'Tonight: a lamp post', '#8ff0ff']]; if (party.nim) great.push(['Nimbus', 'The last cloud dragon', '#e8e0ff']); const GN = great.length, GL = b(3) / GN;
  const nm = party.nim, A = party.aegis, mine = !stag && B && B.freed ? B : null, SP = stag ? stag.pos : mine ? mine.pos : v3(146.4, g, 859.4);
  const gshots = [
    { dur: GL, from: [q(153.4, 1.25, 871.6), q(147.0, 4.3, 859.8)], to: [q(152.8, 1.1, 870.8), q(146.8, 3.9, 859.8)], fov: 56 },
    { dur: GL, cam: (k) => [q(149.4, 2.4, 897), party.bird.pos.clone().add(v3(0, 1.2, 0)).lerp(q(146, 13, 860), 0.35)], fov: 42 },
    { dur: GL, from: [q(139.7, 0.7, 876.6), q(133.4, 4.3, 872.7)], to: [q(139.2, 0.9, 876.3), q(133.3, 5.2, 872.6)], fov: 66 }
  ]; if (nm) gshots.push({ dur: GL, cam: (k) => { const n = nm.pos, f = v3(Math.sin(nm.yaw), 0, Math.cos(nm.yaw)), r = v3(f.z, 0, -f.x); return [n.clone().addScaledVector(f, lerp(10.4, 9.4, k)).addScaledVector(r, 3.4).add(v3(0, 1.9, 0)), n.clone().addScaledVector(f, 2.6).add(v3(0, 1.75, 0))]; }, fov: 46 });
  const JOURNEY = journey(app); let flashed = false, told = -1;
  // (Nimbus knows exactly where the camera is)
  const nb = nm && nm.brain, eyeN = v3(0, 0, 0); if (nm) nm.brain = (dt) => { nm.mood = 'lie'; nm.happy = 1; nm.move(dt, null, 0); nm.look = eyeN.copy(app.camera.position); nm.groundPose(dt); };
  if (ONLY) veil('#0c0a1c', { out: 0.6 });
  const film = roll(app, { mood: ONLY ? 'lanterns' : 'curtain', begin: ONLY ? S8 - 0.001 : 0, skipAfter: 0.6, captions: w.captions, bars: true,
    shots: [
      { dur: S1, from: [q(152.4, 2.6, 902.4), q(149.6, 3.4, 880)], to: [q(150.8, 7.0, 910.5), q(147.6, 9.6, 868)], fov: 56 },
      // age by age
      { dur: S2 - S1, from: [q(148.4, 1.42, 898.9), q(150.1, 1.62, 890)], to: [q(149.2, 1.36, 897.6), q(150.2, 1.62, 890)], fov: 45 },
      { dur: S3 - S2, from: [q(149.6, 1.36, 898.5), q(150.3, 1.62, 890)], to: [q(148.6, 1.42, 898.1), q(150.2, 1.62, 890)], fov: 46 },
      { dur: S4 - S3, from: [q(148.2, 1.46, 899.4), q(150.1, 1.62, 890)], to: [q(149.4, 1.4, 898.8), q(150.2, 1.62, 890)], fov: 46 },
      { dur: S5 - S4, from: [q(149.6, 1.36, 899.1), q(150.3, 1.64, 890)], to: [q(148.8, 1.42, 898.4), q(150.2, 1.64, 890)], fov: 46 },
      ...gshots,
      // up there
      { dur: S7 - S6, cam: (k) => { const a = lerp(-22, -20, k) * D2R, e = lerp(19.4, 20.8, k) * D2R; return [eyeS.clone(), v3(eyeS.x + Math.sin(a) * Math.cos(e) * 100, eyeS.y + Math.sin(e) * 100, eyeS.z - Math.cos(a) * Math.cos(e) * 100)]; }, fov: 48 },
      // Sprig
      { dur: S8 - S7, from: [q(153.7, 0.95, 897.4), q(153.2, 1.15, 891)], to: [q(153.5, 0.85, 896.4), q(153.0, 1.15, 891)], fov: 42 },
      // and everybody
      { dur: END - S8, from: [q(147.4, 1.3, 902.6), q(147.0, 2.75, 890)], to: [q(147.4, 1.3, 902.6), q(147.0, 2.75, 890)], fov: 41 }
    ],
    events: w.events.concat([
      { at: 0.01, fn: () => { if (app.audio.cue) app.audio.cue('curtain'); titleCard(null); ring = list.filter(o => o.id !== 'me'); sheet.title('', 'THE WORLD OF THE TIME TREE', 'A game from B10GAMES', 'top'); } },
      { at: S1, fn: () => { sec = 1; t0 = S1; group(SKY, ['YEAR 0', 'SKY ISLES', '', 'sky'], 1.42); } },
      { at: S2, fn: () => { sec = 2; t0 = S2; group(WOOD, ['YEAR 1,024', 'MAGIC FOREST', '', 'forest'], 1.34); } },
      { at: S3, fn: () => { sec = 3; t0 = S3; group(WOOD2, ['', '', ''], 1.04); } },
      { at: S4, fn: () => { sec = 4; t0 = S4; group(CITY, ['YEAR 12,000', 'NEON CITY', '', 'city'], 1.2); nood.visible = true; by.byte = by.byte || null; sheet.tag(NAMES.byte ? NAMES.byte.name : 'Byte', 'Lab robot', (p) => p.copy(party.byte.pos), 'big', '#8ff0ff'); } },
      ...great.map(([n, r, c], i) => ({ at: S5 + i * GL, fn: () => { sec = 5; t0 = S5 + i * GL; shot = i; nood.visible = false; if (!i) { for (const o of front) tools(o, false); front = []; ring = list.filter(o => o.id !== 'me'); sheet.title('', '', ''); party.byte.film = null; } sheet.clear(); const o = sheet.tag(n, r, () => {}, 'name', c); sheet.show(o); if (i === 3 && nm) nm.gesture('tilt'); } })),
      { at: S6, fn: () => { sec = 6; t0 = S6; sheet.clear(); lit = 0; hero(app, -176, 700); camAt(app, eyeS, v3(eyeS.x - 34, eyeS.y + 30, eyeS.z - 88)); app.sky.time = 21.9; app.sky.apply(); sheet.title('WHO KEPT IT', 'UNTIL THE END', '', 'keep'); ['Maelis', 'Tobb', 'Ferrow', 'Sanna', 'Ilk', 'Wyn'].forEach((n, i) => { const d = sixAt(i, new V()); sheet.tag(n, '', far(d), 'star'); }); sheet.tag('Orin', '', far(KEEP7), 'star seven'); } },
      { at: S7, fn: () => { sec = 7; t0 = S7; sheet.clear(); sheet.title(); seven.visible = false; stars.big = 1; app.sky.time = 21; app.sky.apply(); P.place(151.6, 891.2, 0); P.lock = 1; P.rig.root.visible = P.rig.tailMesh.visible = true; camAt(app, q(153.7, 0.95, 897.4), q(153.2, 1.15, 891)); ring = list.filter(o => o.id !== 'me'); front = [by.me]; by.me.fx = 151.5; by.me.fz = 891.6; by.me.late = 0; sheet.nums.innerHTML = '<h3>SPRIG</h3><h4>who came from <i>when</i></h4>' + JOURNEY.map(([n, s, gold]) => `<div class="${gold ? 'gold' : ''}"><b>${esc(n)}</b> ${esc(s)}</div>`).join(''); void sheet.nums.offsetWidth; sheet.nums.className = 'crNums on'; } },
      { at: S8, fn: () => { sec = 8; t0 = S8; sheet.nums.className = 'crNums'; rows(); } },
      ...[S1, S2, S3, S4].map((s, i) => ({ at: s + BEAT * 4.4, fn: () => app.bus.emit('applause', { i, k: 0.9 }) })), { at: S7 + BEAT * 5, fn: () => app.bus.emit('applause', { i: 1, k: 1.1 }) },
      { at: b(26.6), fn: () => { for (const [i, id] of ['pip', 'juno', 'rowan', 'skye', 'hazel', 'young', 'wren', 'pixel'].entries()) setTimeout(() => { if (app.director === film) app.bus.emit('filmSays', { who: id, text: 'NOODLE', dur: 1.6, vol: 0.55 }); }, i * 45); } },
      { at: FLASH - 0.45, fn: () => app.bus.emit('photo', { s: 'focus' }) }
    ]),
    update: (dt, t) => {
      // (on a slow computer the film would fall behind its music: it catches up a little at a time)
      const ms = app.audio && app.audio.since ? app.audio.since('curtain') : null; if (ms !== null && ms > t + 0.09 && ms < t + 6) film.t += Math.min(dt * 0.5, ms - t); const beat = t / BEAT, u = t - t0;
      speak(app, talk, dt, null, null);
      // ---------- the ring ----------
      const n = Math.max(1, ring.length), two = n > 23, R1 = 5.7, R2 = 7.7;
      ring.forEach((o, j) => { const outer = two && j % 2, m = two ? Math.ceil(n / 2) : n; step(beat, o, j); const s = outer ? -1 : 1, a = (two ? Math.floor(j / 2) : j) / m * TAU + (outer ? 0.2 : 0) + s * o.a + 0.4, r = (outer ? R2 : R1) + o.r * (outer ? 0.6 : 1); o.F.hide = false; o.F.x = CX + Math.cos(a) * r; o.F.z = CZ + Math.sin(a) * r; o.F.y = T.ground(o.F.x, o.F.z) + o.y; const mid = Math.atan2(CX - o.F.x, CZ - o.F.z); o.F.yaw = mid - s * o.face * 0.95 + o.turn; o.F.speed = o.sp; o.look[0] = 0; o.look[1] = 0.1; });
      // ---------- whoever is in front ----------
      front.forEach((o, j) => {
        const me = o.id === 'me', kid = !!(o.v.def && o.v.def.kid), late = o.late || 0, come = smooth(late, late + BEAT * 2.4, u), F = o.F, h0 = o.pose.h0, h1 = o.pose.h1, hop = Math.abs(Math.sin(PI * beat)); let bow = 0, wave = 0, y = 0, lx = 0, ly = 0.12, tw = 0;
        F.hide = false; F.x = lerp(CX + (o.fx - CX) * 0.8, o.fx, come); F.z = lerp(o.fz - 4.6, o.fz, come); F.speed = come < 0.97 ? 3 : 0; F.yaw = 0; if (come < 0.97) y = hop * 0.1; if (come > 0.55) sheet.show(o.tag);
        const at = (BEAT * 4 + late * 0.8), bk = smooth(at, at + BEAT * 0.8, u) * (1 - smooth(at + BEAT * 2.2, at + BEAT * 3, u)), aft = u > BEAT * 7.6 ? 1 : 0; bow = bk;
        // (young Orin is writing it all down, and forgets to bow. Vela sees to it)
        if (o.id === 'orin') { bow = smooth(BEAT * 8.1, BEAT * 8.5, u) * (1 - smooth(BEAT * 9.4, BEAT * 10, u)); const rd = 1 - smooth(BEAT * 7.3, BEAT * 7.7, u); ly = -0.75 * rd + 0.1; lx = 0; if (u > BEAT * 7.35 && u < BEAT * 8.1) y += Math.sin((u / BEAT - 7.35) / 0.75 * PI) * 0.22; if (rd > 0.5) { h0.set(-0.12, 0.6, 0.42); h1.set(0.13, 0.6 + Math.sin(t * 9) * 0.02, 0.42); } else { h0.set(-0.3 - bow * 0.1, 0.4, 0.2); h1.set(0.3 - bow * 0.2, 0.42 + bow * 0.1, 0.24 + bow * 0.14); } if (o.v.tool) o.v.tool.rotation.set(-0.9 * rd, 0, 0); if (u > BEAT * 10) { h0.set(-0.42, 1.0, 0.12); h0.x += Math.sin(beat * PI) * 0.12; } }
        else if (o.id === 'pip' && bk > 0 && !o.did) { o.did = true; o.v.rig.flip = 1; o.v.rig.kick(1.3); bow = 0; } else if (o.id === 'pip') { bow = 0; if (o.did && u < at + BEAT * 1.6) y += Math.sin(clamp((u - at) / (BEAT * 1.5), 0, 1) * PI) * 0.7; }
        if (o.id === 'vela') { const s = smooth(BEAT * 6.6, BEAT * 7, u) * (1 - smooth(BEAT * 8, BEAT * 8.5, u)); lx = s * 0.95; tw = s * 0.3; }
        if (o.id === 'cf3' || o.id === 'cf4') { const s = o.id === 'cf3' ? 1 : -1; lx = s * smooth(BEAT * 2.5, BEAT * 3.4, u); F.yaw = s * 0.5 * smooth(BEAT * 2.5, BEAT * 3.4, u); bow *= 0.35; }
        if (o.id !== 'orin') {
          if (aft || me) { wave = smooth(BEAT * 7.6, BEAT * 8.2, u - late * 0.6); y += hop * (kid || me ? 0.2 : 0.07) * wave; }
          h0.set(lerp(-0.3, -0.5, bow), lerp(0.36, 0.52, bow), lerp(0.14, -0.06, bow)); h1.set(lerp(0.3, 0.1, bow), lerp(0.36, 0.5, bow), lerp(0.14, 0.4, bow)); const s = Math.sin(beat * PI + j) * 0.16, L1 = j % 2 && !kid; if (wave) { const W = L1 ? h1 : h0, sg = L1 ? 1 : -1; W.set(lerp(W.x, sg * 0.42 + s, wave), lerp(W.y, 1.04, wave), lerp(W.z, 0.12, wave)); if (kid || me) { const W2 = L1 ? h0 : h1; W2.set(lerp(W2.x, -sg * 0.42 + s, wave), lerp(W2.y, 1.02, wave), lerp(W2.z, 0.12, wave)); } }
          if (o.id === 'juno') { h0.set(-0.19, 0.42, 0.42); h1.set(0.19, 0.42, 0.42); if (nood.parent !== o.v.rig.root) o.v.rig.root.add(nood); nood.position.set(0, 0.37, 0.48); bow *= 0.5; if (o.v.tool) o.v.tool.visible = false; }
        }
        o.pose.lean = bow * 1.25 - wave * 0.05; o.pose.twist = tw; o.pose.bob = -bow * 0.05; o.look[0] = damp(o.look[0], lx, 9, dt); o.look[1] = damp(o.look[1], ly + bow * 0.3, 9, dt); F.y = T.ground(F.x, F.z) + y;
        if (me) { const sp = smooth(BEAT * 4, BEAT * 5.6, u); F.yaw = 0.2 + (sp < 1 ? sp * TAU : 0); P.pos.set(F.x, F.y, F.z); P.yaw = F.yaw; }
      });
      // Sprig, when it is about somebody else, dances with the others
      const me = by.me; if (sec !== 7 && sec !== 8 && sec !== 6) { const a = t * 0.0; me.F.hide = true; }
      // Byte, over the heads of the city's people
      if (sec === 4) party.byte.film = { at: q(150.2 + Math.sin(u * 1.15) * 3.1, 2.55 + Math.sin(u * 2.3) * 0.26, 890.7 + Math.cos(u * 1.15) * 0.8), yaw: Math.cos(u * 1.15) * 0.5, face: 'happy' }; if (sec === 4) { for (const o of sheet.T) if (o.cls === 'big' && u > BEAT * 3) sheet.show(o); }
      // ---------- the great ones ----------
      if (sec === 5) { if (shot === 0) { const k = smooth(0.35, 1.1, u) * (1 - smooth(GL - 0.55, GL - 0.05, u)); if (stag) stag.pose('stand', { kneel: 0.75 * k, neckPitch: 0.1 + 0.5 * k, headPitch: 0.3 * k }); else if (mine) { mine.steer = true; Object.assign(mine.stag.a, { kneel: 0.75 * k, neckPitch: 0.1 + 0.5 * k, headPitch: 0.3 * k, neckYaw: 0.25 }); } }
        else if (mine && mine.steer) { mine.steer = false; } }
      party.birdFilm = sec === 5 && shot === 1; if (party.birdFilm) { const k = u / GL; const e = 1 - (1 - k) * (1 - k); party.bird.pose(k < 0.3 ? 'glide' : 'beat', { roll: 0.16 * Math.sin(k * 4) }).at(lerp(134, 147.5, e), g + lerp(27, 11.5, e) + Math.sin(k * 9) * 0.5, lerp(806, 868, e), Math.atan2(2, 28)); }
      A.pose('stand', { gone: 1, shieldUp: 0, eye: 1.2, headPitch: sec === 5 && shot === 2 ? 0.5 - 0.6 * smooth(0.3, 0.9, u) + 0.45 * smooth(GL - 0.9, GL - 0.3, u) : 0.16, headYaw: sec === 5 && shot === 2 ? 0.35 : 0 });
      // ---------- the stars ----------
      if (sec === 6) { const k = u / BEAT; lit = Math.max(lit, clamp((k - 0.6) / 1.15, 0, 6)); stars.big = 1.9; const s7 = smooth(7.9, 8.5, k), r = 900; seven.visible = s7 > 0; seven.position.copy(app.camera.position).addScaledVector(KEEP7, r); seven.scale.setScalar(r * 0.1 * s7 * (1 + Math.sin(t * 2.1) * 0.12) * (1 + Math.exp(-Math.max(0, k - 8) * 0.9) * 0.9)); sheet.T.forEach((o, i) => { const at = i < 6 ? 0.9 + i * 1.15 : 8.0; if (k > at && !o.on) { sheet.show(o); app.bus.emit('starUp', { i: i % 6 }); } }); }
      stars.update(dt, app.camera, app.sky.night, sec === 6 ? lit : 6);
      // Sprig's lines, one on every second beat
      if (sec === 7) { const k = Math.floor((u / BEAT - 1.2) / 1.35); if (k !== told && k >= 0) { told = k; const d = sheet.nums.querySelectorAll('div'); if (d[k]) { d[k].classList.add('on'); app.bus.emit(k === JOURNEY.length - 1 ? 'goldWord' : 'creditTick', { i: k }); } } }
      // ---------- everybody, for the picture ----------
      if (sec === 8) {
        const bt = u / BEAT; for (const o of list) { if (o.row === undefined) continue; const F = o.F, me2 = o.id === 'me', lateX = (o.i % 5) * 0.14 + o.row * 0.1, come = smooth(lateX, lateX + 1.5, u), yell = smooth(b(2.55), b(2.75), u - (o.i % 4) * 0.03), hop = Math.abs(Math.sin(PI * (beat + (o.i % 3) * 0.33))); F.hide = false; F.x = lerp(o.px + (o.px < PX ? -2.4 : 2.4), o.px, come); F.z = o.pz; F.y = g + o.lift * 1 + (1 - come) * hop * 0.12 + yell * hop * (o.v.def && o.v.def.kid ? 0.1 : 0.03); F.yaw = (PX - o.px) * 0.045 + (come < 0.97 ? (o.px < PX ? 1.3 : -1.3) * (1 - come) : 0); F.speed = come < 0.97 ? 2.6 : 0; const up = yell, h0 = o.pose.h0, h1 = o.pose.h1, k3 = o.i % 3; h0.set(lerp(-0.28, -0.4, up), lerp(0.36, k3 === 1 ? 0.6 : 1.04, up), lerp(0.18, 0.12, up)); h1.set(lerp(0.28, 0.4, up), lerp(0.36, k3 === 2 ? 0.6 : 1.04, up), lerp(0.18, 0.12, up)); o.pose.lean = -0.05 * up; o.pose.twist = 0; o.pose.bob = 0; o.look[0] = damp(o.look[0], clamp((147.4 - o.px) * 0.05, -0.4, 0.4), 6, dt); o.look[1] = damp(o.look[1], bt < 2.5 ? 0 : 0.1, 6, dt); if (o.v.rig) o.v.rig.laugh = yell * (0.75 + 0.25 * Math.sin(o.i * 2.3 + t * 11)); if (me2) { P.pos.set(F.x, F.y, F.z); P.yaw = F.yaw; } }
        { const k = smooth(b(2.5), b(3.05), u); party.byte.film = { at: q(lerp(150.3, 154.4, k), 1.95 + Math.sin(u * 2.2) * 0.06, lerp(897.1, 905, k)), yaw: PI + 0.42, face: 'happy' }; }
        // (the great ones behind them)
        A.at(138.5, g, 884.2, 0.34); if (stag) stag.at(156.8, g, 880.8, -0.42).pose('stand', { neckPitch: 0.1 }); else if (mine) { mine.steer = true; mine.pos.set(156.8, g, 880.8); mine.yaw = -0.42; Object.assign(mine.stag.a, { kneel: 0, neckPitch: 0.1, headPitch: 0.05, neckYaw: 0 }); }
        if (nm && !nm.g8) { nm.g8 = true; nm.place(155.7, g, 892.2, -PI / 2 + 0.2); } party.birdFilm = true; party.bird.pose('beat', { roll: 0.08 }).at(156.0 + Math.sin(u * 0.7) * 0.8, g + 12.4 + Math.sin(u * 1.3) * 0.6, 857.5, -0.22);
      }
      if (me.F.hide !== true && (sec === 7 || sec === 8)) { P.pose = me.pose; if (P.gaze) P.gaze.set(me.look[0], me.look[1], 0); else P.gaze = v3(me.look[0], me.look[1], 0); P.vel.set(0, 0, 0); P.ground = true; P.mode = 'ground'; }
      // ---------- light ----------
      const fl = 1 + Math.sin(t * 8.1) * 0.03 + Math.sin(t * 13) * 0.025; if (sec >= 1 && sec <= 4) { L.p.set(150.0, g + 3.2, 895.4); L.r = 26; L.k = 7.8; } else if (sec === 7) { L.p.set(152.9, g + 2.4, 894.3); L.r = 15; L.k = 4.4; } else if (sec === 8) { L.p.set(147, g + 4.4, 899.2); L.r = 28; L.k = 12; } else if (sec === 5 && shot === 0) { L.p.set(150.6, g + 2.6, 866.2); L.r = 16; L.k = 3.4; } else if (sec === 5 && shot === 1) { L.p.copy(party.bird.pos).add(tmp.set(1, -1.5, 8.5)); L.r = 24; L.k = 8; } else if (sec === 5 && shot === 2) { L.p.set(138.4, g + 5.2, 876.4); L.r = 17; L.k = 4.4; } else if (sec === 5 && shot === 3 && nm) { L.p.copy(nm.pos).add(tmp.set(Math.sin(nm.yaw) * 6.5, 3.4, Math.cos(nm.yaw) * 6.5)); L.r = 20; L.k = 7; } else L.k = 0;
      party.glow = L.k ? 0 : sec === 6 ? 0 : 13; if (L.k) lamp(L.p, L.r, '#ffbe72', L.k * fl);
      // ---------- the picture ----------
      if (t >= FLASH && !flashed) { flashed = true; app.bus.emit('photo', { s: 'snap' }); shutter(); }
      if (sec !== 8) sheet.place(app.camera);
    },
    onEnd: (skipped) => {
      for (const o of list) { if (!o.v.me) { o.v.film = null; o.v.aside = false; o.v.rig.laugh = 0; if (o.v.tool) { o.v.tool.visible = true; o.v.tool.rotation.set(0, 0, 0); } } } P.rig.laugh = 0; P.pose = null; if (nm) { nm.brain = nb; nm.g8 = false; } P.gaze = null; nood.userData.free(); stand3.removeFromParent(); stand3.traverse(m => { if (m.isMesh) m.geometry.dispose(); }); wood.dispose(); dark.dispose(); seven.removeFromParent(); seven.material.dispose(); stars.big = 1; party.byte.film = null; party.birdFilm = false; party.glow = 13; if (mine) mine.steer = false; party.greats();
      T.hour = -1; hero(app, 176, 912); app.sky.time = 21; app.sky.apply(); if (skipped) { sheet.remove(); H.sheet = null; } next();
    } });
  // exactly what is on the screen now, as a picture that somebody can keep
  function shutter() {
    queueMicrotask(() => {
      try {
        const K = app.camera, f0 = K.fov; K.fov = 2 * Math.atan(Math.tan(f0 * Math.PI / 360) * 1.1) * 180 / Math.PI; K.updateProjectionMatrix(); app.render(); K.fov = f0; K.updateProjectionMatrix();      // (a little wider than the film: the paper is not as wide, and everybody has to be on it)
        const C = app.renderer.domElement, W = 1200, Hh = 800, c = document.createElement('canvas'); c.width = W; c.height = Hh; const s = Math.max(W / C.width, Hh / C.height), w2 = W / s, h2 = Hh / s, x = c.getContext('2d'); x.drawImage(C, (C.width - w2) * 0.7, (C.height - h2) * 0.5, w2, h2, 0, 0, W, Hh); H.photo = c; const small = document.createElement('canvas'); small.width = 720; small.height = 480; small.getContext('2d').drawImage(c, 0, 0, 720, 480); try { localStorage.setItem(PHOTO, small.toDataURL('image/jpeg', 0.82)); app.prog.flags.photo = 1; } catch (e) { /* (no room for it: it was a nice evening anyway) */ }
        sheet.photo.querySelector('.crPic').appendChild(c); sheet.photo.querySelector('i').textContent = 'Lantern Night. Everybody.'; sheet.photo.querySelector('.crThanks').textContent = ONLY ? '' : 'Thank you for playing.'; sheet.photo.classList.add('on'); setTimeout(() => sheet.photo.classList.add('print'), 620); setTimeout(() => sheet.photo.classList.add('words'), 1900); setTimeout(() => sheet.photo.classList.add('thanks'), 3300);
      } catch (e) { console.error(e); }
    });
  }
}
