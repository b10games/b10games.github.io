// The ten bosses: giant zombie peas with their own armour, attacks, phases, a minion shield that the team has to
// break, an enrage and a big death. Each dungeon ends with its own boss, and every 10th wave is a boss wave where one
// of the others (or a new form of one) climbs out of the ground; every boss after the first is a level higher: more
// health, harder hits, quicker attacks, more minions and extra moves. The brain (decisions, hits) runs in the
// leader's simulation; the view (armour, effects, intro and death camera, HP bar data) runs on every machine.
import { THREE, clamp, lerp, damp, dampAngle, wrapAngle, rand, TAU, T, G, rockGeo, merge, place, tint, fxLayer } from './engine.js';
import { ELEM_COLS, glowMat, PF } from './fx.js';
import { KINDS, BOSS_ORDER, waveHp, waveDmg, RUSH_N, rushHp, rushDmg } from './sim.js';
import { ellipseSdf } from './maps.js';

export const BOSSES = {
  titan: { look: 'titan', name: 'Pea Pod Titan', title: 'Guardian of the Crystal Cave', model: 6, scale: 3.0, hp: 7000, dmg: 34, spd: 2.4, r: 1.55, coin: 120,
    tint: [0.78, 0.66, 1, 0.42], cols: ['#ffffff', '#c58bff', '#6a3aff'], elem: 'ice', spike: ['#b49aff', '#7a4aff'], moves: ['slam', 'line', 'rain', 'charge'], minions: ['walker', 'runner'],
    names: { slam: 'Crystal Slam', line: 'Crystal Rift', rain: 'Shard Rain', charge: 'Titan Charge' } },
  rotroot: { look: 'rotroot', name: 'Rotroot', title: 'The Rotten Heart of the Forest', model: 4, scale: 3.1, hp: 8000, dmg: 32, spd: 2.1, r: 1.6, coin: 150,
    tint: [0.45, 0.33, 0.16, 0.5], cols: ['#f4ffd0', '#9aff4a', '#2f7a1a'], elem: 'poison', moves: ['slam', 'line', 'rain', 'sweep'], minions: ['walker', 'spitter'],
    names: { slam: 'Root Slam', line: 'Root Burst', rain: 'Spore Bombs', sweep: 'Thorn Whirl' } },
  // a frozen giant with a huge icy jaw. Frost Nova hits everything around it except right next to it: run IN, not away
  chill: { look: 'chill', name: 'The Big Chill', title: 'Frozen Giant of Frost Mountain', model: 2, scale: 3.15, hp: 9000, dmg: 34, spd: 2.0, r: 1.6, coin: 165,
    tint: [0.4, 0.66, 1, 0.42], cols: ['#ffffff', '#8ae8ff', '#2a6bff'], elem: 'ice', spike: ['#bfeaff', '#3a8aff'], moves: ['slam', 'line', 'rain', 'nova', 'charge'], minions: ['walker', 'runner'],
    names: { slam: 'Glacier Slam', line: 'Ice Fissure', rain: 'Hailstorm', nova: 'Frost Nova', charge: 'Avalanche Charge' } },
  // a hooded lich pea with a crown of bone and orbiting souls. Grave Step: it sinks into the ground and climbs out next to you
  lich: { look: 'lich', name: 'Necropea', title: 'Lich of the Cursed Graveyard', model: 8, scale: 3.0, hp: 9000, dmg: 36, spd: 2.3, r: 1.5, coin: 180,
    tint: [0.5, 0.42, 0.62, 0.28], cols: ['#effff6', '#7dffb0', '#5a2a9a'], elem: 'void', spike: ['#e6dcc4', '#2a8a5a'], moves: ['blink', 'line', 'rain', 'skulls', 'sweep'], minions: ['walker', 'spitter'],
    names: { blink: 'Grave Step', line: 'Bone Rift', rain: 'Soul Rain', skulls: 'Soul Skulls', sweep: 'Death Whirl' } },
  behemoth: { look: 'behemoth', name: 'Magma Pea Behemoth', title: 'Lord of the Lava Caverns', model: 7, scale: 3.2, hp: 9500, dmg: 38, spd: 2.25, r: 1.65, coin: 190,
    tint: [0.34, 0.13, 0.08, 0.55], cols: ['#fff3c0', '#ff8a1a', '#c21a0a'], elem: 'fire', moves: ['slam', 'line', 'rain', 'charge', 'spit'], minions: ['walker', 'biter'],
    names: { slam: 'Magma Slam', line: 'Lava Fissure', rain: 'Meteor Storm', charge: 'Molten Charge', spit: 'Fireballs' } },
  // a drowned giant: rings of water roll out from it (slip through the gap) and a whirlpool drags everyone in before it bursts
  tidecaller: { look: 'tide', name: 'The Tidecaller', title: 'Drowned Giant of the Sunken Temple', model: 9, scale: 3.2, hp: 9800, dmg: 38, spd: 2.25, r: 1.6, coin: 210,
    tint: [0.2, 0.62, 0.68, 0.42], cols: ['#e8ffff', '#4ae0e8', '#0a6a8a'], elem: 'water', spike: ['#5ad8c8', '#1a9ab8'], moves: ['slam', 'ripple', 'pull', 'rain', 'line'], minions: ['walker', 'spitter'],
    names: { slam: 'Tidal Slam', ripple: 'Ripple Rings', pull: 'Maelstrom', rain: 'Geysers', line: 'Riptide' } },
  // a furnace on legs: a fire beam that sweeps around it (hide behind a pillar or roll through), rivets in every direction, lobbed bombs
  gearjaw: { look: 'gear', name: 'Gearjaw', title: 'Iron Furnace of the Clockwork Foundry', model: 3, scale: 3.25, hp: 10200, dmg: 39, spd: 2.15, r: 1.65, coin: 225,
    tint: [0.45, 0.32, 0.18, 0.45], cols: ['#fff6d0', '#ffb02a', '#c2400a'], elem: 'spark', spike: ['#4a3a2c', '#ff8a1a'], moves: ['slam', 'beam', 'rain', 'charge', 'burst'], minions: ['walker', 'biter'],
    names: { slam: 'Piston Slam', beam: 'Furnace Beam', rain: 'Bomb Barrage', charge: 'Steam Charge', burst: 'Rivet Storm' } },
  // a mummified king: crosses of sand spikes that strike twice, a dive through the sand, falling sandstone and a sandstorm
  sandking: { look: 'sand', name: 'The Sand King', title: 'Cursed King of the Golden Tomb', model: 0, scale: 3.2, hp: 10600, dmg: 40, spd: 2.3, r: 1.6, coin: 240,
    tint: [0.7, 0.58, 0.36, 0.4], cols: ['#fff4d0', '#ffd060', '#a8641a'], elem: 'sand', spike: ['#e0c080', '#c8902a'], moves: ['blink', 'cross', 'rain', 'sweep', 'slam'], minions: ['walker', 'runner'],
    names: { blink: 'Sand Dive', cross: 'Sun Cross', rain: 'Sandfall', sweep: 'Sandstorm', slam: 'Royal Slam' } },
  // a living storm: lightning that follows you, rings of ball lightning, dashes that chain into each other in later phases
  thunderhead: { look: 'storm', name: 'Thunderhead', title: 'Storm Tyrant of the Sky Spire', model: 5, scale: 3.3, hp: 11000, dmg: 40, spd: 2.5, r: 1.55, coin: 255, gapK: 0.92, chain: [0, 1, 2], chSpd: 30,
    tint: [0.42, 0.5, 0.92, 0.38], cols: ['#ffffff', '#9ae8ff', '#3a5aff'], elem: 'shock', spike: ['#bfe0ff', '#4a8aff'], moves: ['bolts', 'burst', 'charge', 'nova', 'line'], minions: ['runner', 'spitter'],
    names: { bolts: 'Chain Lightning', burst: 'Ball Lightning', charge: 'Thunder Dash', nova: 'Static Nova', line: 'Lightning Lances' } },
  // the last boss: a black hole, a sweeping void beam, spirals of stars, rings of void and a step through a rift
  emperor: { look: 'emperor', name: 'The Void Emperor', title: 'Ruler of the Endless Void', model: 1, scale: 3.4, hp: 11800, dmg: 42, spd: 2.4, r: 1.6, coin: 300, gapK: 0.88, pcol: ['#ff7af0', '#fff0ff'],
    tint: [0.42, 0.18, 0.62, 0.42], cols: ['#fbe8ff', '#d86bff', '#3a0a6a'], elem: 'void', spike: ['#2a1a3a', '#d84aff'], moves: ['blink', 'pull', 'burst', 'beam', 'ripple', 'rain'], minions: ['biter', 'spitter'],
    names: { blink: 'Rift Step', pull: 'Black Hole', burst: 'Star Spiral', beam: 'Void Beam', ripple: 'Void Rings', rain: 'Starfall' } },
  // the story's last boss (only in the Final Battle): the fallen star, grown into a giant pea pod. Collapse pulls the light
  // out of the arena: only the gold circles stay safe. Plus gravity, seed storms, beams, shockwaves and falling stars
  voidpod: { look: 'voidpod', name: 'The Void Pod', title: 'The Fallen Star', model: 1, scale: 3.6, hp: 16000, dmg: 44, spd: 2.2, r: 1.75, coin: 600, gapK: 0.86, pcol: ['#ff7af0', '#fff0ff'],
    tint: [0.34, 0.1, 0.5, 0.5], cols: ['#fff0ff', '#ff6af0', '#3a0a6a'], elem: 'void', spike: ['#2a0f40', '#e070ff'], moves: ['collapse', 'pull', 'burst', 'beam', 'ripple', 'rain', 'cross'], minions: ['biter', 'flyer'],
    names: { collapse: 'Collapse: get into the light!', pull: 'Star Gravity', burst: 'Seed Storm', beam: 'Void Beams', ripple: 'Shockwaves', rain: 'Falling Stars', cross: 'Thorn Cross' } }
};
// the Final Battle's boss: its health (x the dungeon's scaling) and hits, tuned for a party with two of Professor Pod's gifts
export const FINAL_HP = 0.62, FINAL_DMG = 1.05;
const INTRO = 3.0;
// ----- boss forms: once every boss has been fought, they come back looking different -----
// pre: the name, tint: the pea's skin, cols: its effects, mat/em/glow: the armour's new colours, extra: the form's own parts
export const FORMS = {
  shadow:   { pre: 'Shadow',    tint: [0.1, 0.03, 0.06, 0.8],  cols: ['#ffe6ea', '#ff2a4a', '#1a0408'], mat: '#1c1218', em: '#8a0018', glow: '#ff3a5a', extra: 'horns' },
  golden:   { pre: 'Golden',    tint: [1, 0.78, 0.18, 0.82],    cols: ['#fffbe0', '#ffd23f', '#b8780a'], mat: '#e8b830', em: '#8a5a00', glow: '#ffd84a', extra: 'crown' },
  infernal: { pre: 'Infernal',  tint: [0.5, 0.08, 0.03, 0.72], cols: ['#fff0c0', '#ff5a1a', '#7a0a0a'], mat: '#2a1410', em: '#ff3a0a', glow: '#ffb03a', extra: 'flames' },
  spectral: { pre: 'Spectral',  tint: [0.28, 0.85, 0.76, 0.62], cols: ['#effffa', '#5affd0', '#0a5a4a'], mat: '#5affd0', em: '#1aa88a', glow: '#8affd8', extra: 'halo' },
  prism:    { pre: 'Prismatic', tint: [0.78, 0.36, 0.8, 0.56],  cols: ['#ffffff', '#ff7ae0', '#4ab8ff'], mat: '#e87ad8', em: '#2a3aa8', glow: '#d85ad0', extra: 'shards' }
};
// the armour's materials, recoloured once per form (the originals are shared, so they are copied)
const FORM_MATS = new Map();
function formMat(F, M) {
  if (!M || Array.isArray(M) || !M.color) return M;
  const key = F.pre + '|' + M.uuid; let N = FORM_MATS.get(key);
  if (!N) {
    N = M.clone();
    if (N.isMeshBasicMaterial) N.color.set(F.glow);
    else { N.color.lerp(new THREE.Color(F.mat), 0.75); if (N.emissive) { N.emissive.set(F.em); N.emissiveIntensity = 0.45; } }
    FORM_MATS.set(key, N);
  }
  return N;
}
// the boss of a boss wave, in its form (if any)
function bossDef(kind, d = {}) {
  const def = { ...(BOSSES[kind] || BOSSES.titan), key: BOSSES[kind] ? kind : 'titan' }, F = FORMS[d.form];
  if (!F) return def;
  return { ...def, form: d.form, F, name: F.pre + ' ' + def.name.replace(/^The /, ''), tint: F.tint, cols: F.cols, spike: [F.mat, F.glow], pcol: [F.glow, '#ffffff'] };
}
// higher-level bosses learn extra moves (named here, as the dungeon bosses never had them)
const EXTRA = ['ripple', 'burst', 'cross', 'beam', 'bolts'];
const EXTRA_NAMES = { ripple: 'Shock Rings', burst: 'Bullet Storm', cross: 'Spike Cross', beam: 'Doom Beam', bolts: 'Sky Strikes' };
function extraMoves(def, lvl) {
  const n = lvl >= 7 ? 2 : lvl >= 4 ? 1 : 0, pool = EXTRA.filter(m => !def.moves.includes(m)), i0 = Math.max(0, BOSS_ORDER.indexOf(def.key)), out = [];
  for (let j = 0; j < n && pool.length; j++) { const m = pool[(i0 + j * 2) % pool.length]; if (!out.includes(m)) out.push(m); }
  return out;
}
const _p = new THREE.Vector3(), _l = new THREE.Vector3();
// ----- shapes shared by the brain and the view of the newer bosses -----
// how far a beam reaches from (x, z) toward yaw before a wall or a pillar stops it (pillars are cover)
const BEAM_MAX = 20;
function beamLen(map, x, z, y) { return Math.max(1.5, BEAM_MAX * map.ray(x, z, x + Math.sin(y) * BEAM_MAX, z + Math.cos(y) * BEAM_MAX, 0.25)); }
// rings rolling out from the boss: a low glowing wall with a gap
const RING_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const RING_FS = `uniform vec3 c1; uniform vec3 c2; uniform float uA; uniform float uT; varying vec2 vUv;
void main(){ float v = vUv.y, edge = smoothstep(0., 0.03, vUv.x) * smoothstep(1., 0.97, vUv.x), band = 0.5 + 0.5 * sin(vUv.x * 140. - uT * 7.);
  vec3 c = mix(c1, c2, smoothstep(0.45, 1., v) + band * 0.12);
  gl_FragColor = vec4(c, (1. - v * 0.7) * (0.7 + 0.3 * band) * uA * edge); }`;
const RING_N = 72;
function ringGeo() {
  const g = new THREE.BufferGeometry(), pos = new Float32Array((RING_N + 1) * 6), uv = new Float32Array((RING_N + 1) * 4), idx = [];
  for (let j = 0; j <= RING_N; j++) { uv.set([j / RING_N, 0, j / RING_N, 1], j * 4); if (j < RING_N) { const k = j * 2; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); } }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
// a beam: a glowing tube along +z (0..1) and a strip on the floor under it
const BEAM_GEO = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true); BEAM_GEO.rotateX(Math.PI / 2); BEAM_GEO.translate(0, 0, 0.5);
const STRIP_GEO = new THREE.PlaneGeometry(1, 1); STRIP_GEO.rotateX(-Math.PI / 2); STRIP_GEO.translate(0, 0, 0.5);
// the pull of a whirlpool / black hole (colours for the rift shader in hazards.js)
const RIFT_COLS = { water: { a1: '#05405a', a2: '#5ad8ee', rim: '#d0ffff', core: '#00101e', p: ['#d8ffff', '#4ae0e8'] }, void: { a1: '#4a0670', a2: '#f05ae6', rim: '#ffd0ff', core: '#030006', p: ['#ff9ae8', '#d86bff'] } };

// d: { room, kind, lvl (1 = the run's first boss), wave (a boss wave: it isn't the end of the run), form, cyc }
export function makeBoss(game, kind, d) {
  const def = bossDef(kind, d), view = new BossView(game, def, d);
  if (game.host && game.sim) { view.brain = new BossBrain(game, def, d); game.sim.boss = view.brain; }
  return view;
}

// ======================= the brain (leader only) =======================
class BossBrain {
  constructor(game, def, d) {
    const room = d.room;
    this.g = game; this.sim = game.sim; this.def = def; this.D = this.sim.D; this.room = room;
    const map = game.map, rm = map.rooms[room], gi = map.gates[rm.gIn];
    const nx = gi ? gi.nx : 0, nz = gi ? gi.nz : -1;
    this.rm = rm; this.st = 'intro'; this.T = INTRO; this.cd = 1.4; this.last = null; this.stunT = 0; this.shield = false; this.shieldT = 0;
    this.enraged = false; this.summons = 0; this.dead = false; this.winT = -1; this.goneT = -1; this.pending = []; this.walk = 0; this.chargeHit = new Set();
    this.act = []; this.cast = null; this.chainN = 0;     // act: rings still rolling out; cast: a move the boss is channelling (beam, whirlpool, storm)
    // its level: the run's first boss is level 1, and every boss after it is a level higher
    const sim = this.sim, lvl = this.lvl = Math.max(1, d.lvl | 0), L = lvl - 1, wave = this.wave = d.wave | 0;
    // health and damage follow the map, the difficulty and the party size (a party of 4 fights a much tougher boss).
    // A boss wave's boss is worth a few waves of peas of that wave; the dungeon's last boss is always tougher than the
    // boss wave before it.
    const S = this.SC = sim.scale(), last = isFinite(sim.totalWaves) ? Math.floor(sim.totalWaves / 10) * 10 : 0;
    let hp, dk;
    this.final = !!(sim.rush && lvl >= RUSH_N) || !!d.story;     // Boss Rush: the tenth boss ends the run; so does the Final Battle's
    if (d.story) { hp = def.hp * S.bossHp * FINAL_HP; dk = FINAL_DMG; }
    else if (sim.rush) { hp = def.hp * S.bossHp * rushHp(lvl); dk = rushDmg(lvl); }
    else if (wave) { hp = 1.6 * waveHp(sim, wave); dk = 0.8 * waveDmg(sim, wave); }
    else { hp = def.hp * S.bossHp * (sim.wavesK || 1); dk = 1; if (last) { hp = Math.max(hp, 1.3 * 1.6 * waveHp(sim, last)); dk = Math.max(1, 0.85 * waveDmg(sim, last)); } }
    hp = Math.round(hp);
    this.gapK = S.bossGap * ({ easy: 1.2, hard: 0.9 }[sim.diffId] || 1) * (def.gapK || 1) * Math.max(0.62, 1 - 0.045 * L);   // less rest between attacks
    this.lvK = Math.min(1.22, 1 + 0.022 * L);                  // quicker wind-ups
    this.enrageAt = 0.3 + Math.min(0.15, 0.02 * L);            // enrages sooner
    this.moves = def.moves.concat(extraMoves(def, lvl));       // and knows more moves
    const sc = def.scale * (wave ? Math.min(1, 0.86 + 0.03 * L) + 0.08 * (d.cyc || 0) : 1 + Math.min(0.12, 0.02 * L)), r = def.r * sc / def.scale;
    const K = { ...KINDS.brute, hp, dmg: def.dmg, spd: def.spd, r, coin: def.coin, heavy: true };
    let x = rm.x + nx * rm.rx * 0.28, z = rm.z + nz * rm.rz * 0.28;
    if (wave) [x, z] = this.spot(map, rm, r);     // a wave arena: it climbs out of the open spot furthest from everyone
    const e = { id: sim.nextId++, kind: 'boss', K, v: def.model, x, y: 0, z, vy: 0, kvx: 0, kvz: 0, rot: wave ? Math.atan2(rm.x - x, rm.z - z) : Math.atan2(-nx, -nz),
      max: hp, hp, dmg: def.dmg * S.bossDmg * dk, spd: def.spd * S.spd * Math.min(1.3, 1 + 0.03 * L), r, elite: false, scale: sc, st: 'rise', t: 0, cd: 2, tgt: null, tgtT: 0, lx: 0, lz: 0,
      burn: 0, burnD: 0, poison: 0, poisonD: 0, bleed: 0, bleedD: 0, slowT: 0, slowK: 0, freezeT: 0, stunT: 0, shockT: 0, dotT: 0,
      phase: 0, walk: 0, atk: 0, hit: 0, dead: 0, wob: 0, seed: 0.37, spawn: 0, tint: [0, 0, 0, 0], hpf: 1, bar: false, boss: true };
    this.e = e; this.sim.enemies.push(e); this.sim.byId.set(e.id, e);
    this.emit({ a: 'rise', x, z, id: e.id });
  }
  emit(d) { this.sim.emit('boss', d); }
  // the open spot in the arena furthest from the players
  spot(map, rm, r) {
    const pl = this.players(); let best = null, bs = -1;
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU, f = i % 2 ? 0.28 : 0.45, x = rm.x + Math.cos(a) * rm.rx * f, z = rm.z + Math.sin(a) * rm.rz * f;
      if (map.sample(x, z) < r + 0.8) continue;
      let dm = 99; for (const q of pl) dm = Math.min(dm, Math.hypot(q.x - x, q.z - z));
      if (dm > bs) { bs = dm; best = [x, z]; }
    }
    return best || [rm.x, rm.z];
  }
  get hpf() { return this.e.hp / this.e.max; }
  get phase() { const f = this.hpf; return f > 0.66 ? 1 : f > 0.33 ? 2 : 3; }
  // how much faster everything gets in later phases
  get k() { return (this.enraged ? 1.3 : 1) * (this.phase === 2 ? 1.1 : 1) * (this.sim.diffId === 'hard' ? 1.12 : this.sim.diffId === 'easy' ? 0.85 : 1) * this.lvK; }
  dmg(m) { return this.e.dmg * m; }
  later(t, f) { this.pending.push({ t, f }); }
  players() { return [...this.sim.P.values()].filter(p => p.alive); }
  hitP(q, dmg, x, z, r, kind, kb = 8) { this.sim.emit('phit', { pid: q.id, dmg, x, z, r, kind, id: this.e.id, kb, elem: this.def.elem }); }
  // ----- called by the simulation -----
  ai(e, p, dt) {
    if (this.dead || this.st === 'intro') return;
    if (this.stunT > 0) { this.stunT -= dt; this.walk = 0; e.atk = damp(e.atk, -0.25, 6, dt); e.st = 'rec'; if (this.stunT <= 0) { this.st = 'chase'; e.st = 'move'; this.cd = 0.6; } return; }
    const k = this.k;
    if (this.st === 'chase') {
      e.st = 'move';
      if (this.want) { this.want = null; this.summon(e); return; }
      if (!p) { this.walk = 0; return; }
      const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 1;
      e.rot = dampAngle(e.rot, Math.atan2(dx, dz), 3.5 * k, dt);
      const go = d > 3.4 ? 1 : 0, spd = e.spd * k * (e.slowT > 0 ? 0.8 : 1) * (e.poison > 0 ? 0.92 : 1);
      e.x += dx / d * spd * go * dt; e.z += dz / d * spd * go * dt; this.walk = go ? Math.min(1.25, spd / 2.2) : 0;
      this.cd -= dt;
      if (this.cd <= 0) this.choose(e, p, d);
    } else if (this.st === 'wind') {
      this.T -= dt; this.walk = 0; e.atk = damp(e.atk, this.mv === 'charge' ? -0.3 : -0.65, 6, dt);
      if (this.mv === 'blink') {     // sink into the grave, slide under the ground, climb out next to the target
        const S = this.S, u = clamp(1 - this.T / S.T0, 0, 1);
        if (u < 0.45) e.spawn = clamp(1 - u / 0.4, 0, 1);
        else { if (!S.moved) { S.moved = true; e.x = S.x; e.z = S.z; if (p) e.rot = Math.atan2(p.x - e.x, p.z - e.z); } e.spawn = clamp((u - 0.55) / 0.4, 0, 1); }
      }
      if (this.T <= 0) { if (this.mv === 'blink') { e.spawn = 1; if (!this.S.moved) { e.x = this.S.x; e.z = this.S.z; } } this.strike(e, p); }
    } else if (this.st === 'charge') {
      const C = this.ch; C.t += dt; const u = Math.min(1, C.t / C.dur);
      e.x = lerp(C.x0, C.x1, u); e.z = lerp(C.z0, C.z1, u); this.walk = 1.6; e.atk = 0.8;
      for (const q of this.players()) if (!this.chargeHit.has(q.id) && Math.hypot(q.x - e.x, q.z - e.z) < e.r + 1.1) { this.chargeHit.add(q.id); this.hitP(q, this.dmg(1), e.x, e.z, e.r + 1.5, 'charge', 13); }
      if (u >= 1) {
        this.st = 'rec'; this.T = 1.0 / k; e.st = 'rec'; this.emit({ a: 'chargeend', x: e.x, z: e.z, r: 3.2 }); for (const q of this.players()) if (!this.chargeHit.has(q.id) && Math.hypot(q.x - e.x, q.z - e.z) < 3.4) this.hitP(q, this.dmg(0.6), e.x, e.z, 3.6, 'slam', 9);
        // Thunder Dash: in later phases it turns and dashes again right away
        const q = this.chainN > 0 ? this.nearest(e) : null;
        if (q) { this.chainN--; this.st = 'wind'; e.st = 'wind'; this.mv = 'charge'; this.aimCharge(e, q, 0.5 / k); this.emit({ a: 'wind', mv: 'charge', dur: this.T }); }
      }
    } else if (this.st === 'cast') {     // channelling: a beam turning, a whirlpool pulling, a storm calling down lightning
      const C = this.cast; this.T -= dt; this.walk = 0; e.atk = damp(e.atk, 0.45, 5, dt);
      if (C) { C.t += dt; if (C.tick) C.tick(dt, C.t); }
      if (this.T <= 0) { if (C && C.end) C.end(); this.cast = null; this.st = 'rec'; this.T = ((C && C.rec) || 0.9) / k; e.st = 'rec'; }
    } else if (this.st === 'rec') {
      this.T -= dt; this.walk = 0; e.atk = damp(e.atk, 0, 4, dt);
      if (this.T <= 0) { this.st = 'chase'; e.st = 'move'; this.cd = this.gap(); }
    }
  }
  gap() { const base = [1.7, 1.35, 1.05][this.phase - 1]; return (base + Math.random() * 0.6) * this.gapK / (this.enraged ? 1.2 : 1); }
  choose(e, p, d) {
    const W = { slam: d < 6.5 ? 4 : 0.4, line: 2.2, rain: this.phase > 1 ? 2.4 : 1.4, charge: d > 7 ? 3 : 0.7, sweep: d < 7.5 ? 3 : 0.5, spit: d > 5 ? 2.6 : 1,
      nova: d < 4.5 ? 1 : 2.8, blink: d > 6 ? 3.4 : 1.1, skulls: d > 5 ? 2.6 : 1.2,
      ripple: 2.6, pull: d < 9 ? 2.4 : 1.6, beam: d < 10 ? 2.6 : 1.6, cross: 2.6, bolts: d > 5 ? 3 : 1.8, burst: 2.4, collapse: this.phase > 1 ? 3 : 1.8 };
    const opts = this.moves.filter(m => m !== this.last);
    let tot = 0; for (const m of opts) tot += W[m]; let r = Math.random() * tot, mv = opts[0];
    for (const m of opts) { r -= W[m]; if (r <= 0) { mv = m; break; } }
    this.last = mv; this.mv = mv; this.st = 'wind'; e.st = 'wind'; const k = this.k;
    const fx = Math.sin(e.rot), fz = Math.cos(e.rot);
    e.rot = Math.atan2(p.x - e.x, p.z - e.z);
    if (mv === 'slam') {
      this.T = 1.05 / k; const r = this.phase > 1 ? 5.4 : 4.6; this.S = { x: e.x + Math.sin(e.rot) * 2.4, z: e.z + Math.cos(e.rot) * 2.4, r };
      this.sim.emit('tele', { shape: 'circle', x: this.S.x, z: this.S.z, r, dur: this.T, col: '#ff3030' });
    } else if (mv === 'line') {
      this.T = 0.95 / k; const n = [1, 3, 5][this.phase - 1], L = 15, yaws = [];
      for (let i = 0; i < n; i++) yaws.push(e.rot + (i - (n - 1) / 2) * 0.42);
      this.S = { x: e.x, z: e.z, yaws, l: L, w: 2.4 };
      for (const y of yaws) this.sim.emit('tele', { shape: 'rect', x: e.x + Math.sin(y) * 1.2, z: e.z + Math.cos(y) * 1.2, yaw: y, w: 2.4, l: L, dur: this.T, col: '#ff3030' });
    } else if (mv === 'rain') {
      this.T = 1.45 / k; const pts = [], R = this.rm, extra = [3, 5, 7][this.phase - 1] + this.players().length;
      for (const q of this.players()) pts.push([q.x, q.z]);
      for (let i = 0; i < extra * 4 && pts.length < extra + this.players().length; i++) {
        const a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * 0.85, x = R.x + Math.cos(a) * R.rx * rr, z = R.z + Math.sin(a) * R.rz * rr;
        if (pts.every(o => Math.hypot(o[0] - x, o[1] - z) > 3.2) && Math.hypot(x - e.x, z - e.z) > 2.5) pts.push([x, z]);
      }
      this.S = { pts, r: 2.3 };
      for (const [x, z] of pts) this.sim.emit('tele', { shape: 'circle', x, z, r: 2.3, dur: this.T, col: '#ff3030' });
      this.emit({ a: 'rain', pts, r: 2.3, dur: this.T });
    } else if (mv === 'charge') {
      this.aimCharge(e, p, 0.85 / k); this.chainN = this.def.chain ? this.def.chain[this.phase - 1] : 0;
    } else if (mv === 'sweep') {
      this.T = 1.15 / k; this.S = { x: e.x, z: e.z, r: 6.3 };
      this.sim.emit('tele', { shape: 'circle', x: e.x, z: e.z, r: 6.3, dur: this.T, col: '#ff3030' });
    } else if (mv === 'spit') {
      this.T = 0.65 / k; this.S = { n: [5, 7, 9][this.phase - 1] };
    } else if (mv === 'nova') {     // a ring of frost: only the space right next to the giant is safe
      this.T = 1.3 / k; const r1 = this.phase > 1 ? 10 : 8.5; this.S = { x: e.x, z: e.z, r0: 3.1, r1 };
      this.sim.emit('tele', { shape: 'circle', x: e.x, z: e.z, r: r1, hole: 3.1, dur: this.T, col: '#4ab8ff' });
    } else if (mv === 'blink') {
      let tx = p.x, tz = p.z;
      for (let i = 0; i < 8; i++) { const a = Math.random() * TAU, x = p.x + Math.sin(a) * 2.4, z = p.z + Math.cos(a) * 2.4; if (this.g.map.sample(x, z) > e.r + 0.2) { tx = x; tz = z; break; } }
      this.T = 1.25 / k; this.S = { x: tx, z: tz, r: 4.2, T0: this.T, moved: false };
      this.emit({ a: 'sink', x: e.x, z: e.z, tx, tz, dur: this.T });
      this.sim.emit('tele', { shape: 'circle', x: tx, z: tz, r: 4.2, dur: this.T, col: '#b46bff' });
    } else if (mv === 'skulls') {
      this.T = 0.75 / k; this.S = { n: [6, 8, 10][this.phase - 1] };
    } else if (mv === 'ripple') {     // rings roll out from the boss, each with a gap to slip through
      this.T = 0.85 / k; this.S = { x: e.x, z: e.z };
      this.sim.emit('tele', { shape: 'circle', x: e.x, z: e.z, r: 3.4, dur: this.T, col: '#ff3030' });
    } else if (mv === 'pull') {       // a whirlpool / black hole drags everyone toward the boss, then bursts: run out of the circle
      const r = this.phase > 1 ? 4.6 : 4.0, dur = 2.1; this.T = 0.6 / k; this.S = { x: e.x, z: e.z, r, R: 15, dur };
      this.sim.emit('tele', { shape: 'circle', x: e.x, z: e.z, r, dur: this.T + dur, col: '#ff3030' });
    } else if (mv === 'beam') {       // one, two or three beams sweep around the boss
      const n = [1, 2, 3][this.phase - 1], yaws = []; for (let i = 0; i < n; i++) yaws.push(e.rot + i * TAU / n);
      this.T = 0.95 / k; this.S = { x: e.x, z: e.z, yaws, dir: Math.random() < 0.5 ? 1 : -1, w: 1.6 };
      for (const y of yaws) this.sim.emit('tele', { shape: 'rect', x: e.x + Math.sin(y) * 1.2, z: e.z + Math.cos(y) * 1.2, yaw: y, w: 1.6, l: beamLen(this.g.map, e.x, e.z, y) - 1.2, dur: this.T, col: '#ff3030' });
    } else if (mv === 'cross') {      // lines of spikes in a cross, then again, turned
      const n = this.phase > 1 ? 6 : 4, ns = this.phase > 2 ? 3 : 2, step = TAU / n, sets = [];
      for (let s = 0; s < ns; s++) { const ys = []; for (let i = 0; i < n; i++) ys.push(e.rot + i * step + s * step / ns); sets.push(ys); }
      this.T = 0.95 / k; this.S = { x: e.x, z: e.z, sets, l: 17, w: 2.4 };
      for (const y of sets[0]) this.sim.emit('tele', { shape: 'rect', x: e.x + Math.sin(y) * 1.2, z: e.z + Math.cos(y) * 1.2, yaw: y, w: 2.4, l: 17, dur: this.T, col: '#ff3030' });
    } else if (mv === 'bolts') {      // lightning falls where everyone stands, again and again: keep moving
      this.T = 0.55 / k; this.S = { n: [4, 5, 6][this.phase - 1], gap: [0.5, 0.44, 0.38][this.phase - 1] };
    } else if (mv === 'burst') {      // rings of projectiles in every direction, each ring turned a little: weave between them
      this.T = 0.6 / k; this.S = { n: [10, 12, 14][this.phase - 1], v: this.phase > 2 ? 4 : 3 };
    } else if (mv === 'collapse') {   // the light drains out of the arena: get into a gold circle before it goes dark
      const R = this.rm, pl = this.players(), r = this.phase > 2 ? 2.1 : 2.5, pts = [], map = this.g.map;
      const ok = (x, z) => map.sample(x, z) > r * 0.6 + 0.5 && Math.hypot(x - e.x, z - e.z) > e.r + r + 1.2 && pts.every(o => Math.hypot(o[0] - x, o[1] - z) > r * 2.2);
      // a circle a few steps from each player (you have to move to it), and one more somewhere in the arena
      for (const q of pl) for (let i = 0; i < 24; i++) { const a = Math.random() * TAU, dd = 3.2 + Math.random() * 3, x = q.x + Math.sin(a) * dd, z = q.z + Math.cos(a) * dd; if (ok(x, z)) { pts.push([x, z]); break; } }
      for (let i = 0; i < 40 && pts.length < pl.length + 1; i++) { const a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * 0.8, x = R.x + Math.cos(a) * R.rx * rr, z = R.z + Math.sin(a) * R.rz * rr; if (ok(x, z)) pts.push([x, z]); }
      this.T = 2.5 / Math.sqrt(k); this.S = { pts, r };
      for (const [x, z] of pts) this.sim.emit('tele', { shape: 'circle', x, z, r, dur: this.T, col: '#ffd23f' });
      this.emit({ a: 'collapse', x: e.x, z: e.z, pts, r, dur: this.T });
    }
    this.emit({ a: 'wind', mv, dur: this.T, name: this.def.names[mv] || EXTRA_NAMES[mv] });
  }
  strike(e, p) {
    const S = this.S, mv = this.mv, k = this.k;
    this.st = 'rec'; this.T = 0.9 / k; e.st = 'rec'; e.atk = 1;
    if (mv === 'slam') {
      this.emit({ a: 'slam', x: S.x, z: S.z, r: S.r });
      for (const q of this.players()) if (Math.hypot(q.x - S.x, q.z - S.z) < S.r + 0.4) this.hitP(q, this.dmg(1), S.x, S.z, S.r + 0.6, 'slam', 11);
    } else if (mv === 'line') {
      this.emit({ a: 'line', x: S.x, z: S.z, yaws: S.yaws, l: S.l, w: S.w });
      this.lines(S.x, S.z, S.yaws, S.l, S.w, 0.8);
    } else if (mv === 'rain') {
      this.emit({ a: 'rainhit', pts: S.pts, r: S.r });
      for (const q of this.players()) for (const [x, z] of S.pts) if (Math.hypot(q.x - x, q.z - z) < S.r + 0.35) { this.hitP(q, this.dmg(0.65), x, z, S.r + 0.6, 'rain', 6); break; }
    } else if (mv === 'charge') {
      this.st = 'charge'; e.st = 'lunge'; this.chargeHit.clear();
      this.ch = { x0: e.x, z0: e.z, x1: e.x + Math.sin(S.yaw) * S.l, z1: e.z + Math.cos(S.yaw) * S.l, t: 0, dur: S.l / ((this.def.chSpd || 24) * k) };
      e.rot = S.yaw; this.emit({ a: 'charge', x: e.x, z: e.z, yaw: S.yaw, l: S.l, dur: this.ch.dur });
    } else if (mv === 'sweep') {
      this.emit({ a: 'sweep', x: S.x, z: S.z, r: S.r });
      for (const q of this.players()) if (Math.hypot(q.x - S.x, q.z - S.z) < S.r + 0.4) this.hitP(q, this.dmg(0.85), S.x, S.z, S.r + 0.6, 'sweep', 12);
    } else if (mv === 'spit') {
      const n = S.n, base = p ? Math.atan2(p.x - e.x, p.z - e.z) : e.rot;
      for (let i = 0; i < n; i++) {
        const y = base + (i - (n - 1) / 2) * 0.2, sp = 11;
        const pr = { id: this.sim.nextId++, x: e.x + Math.sin(y) * 2, z: e.z + Math.cos(y) * 2, vx: Math.sin(y) * sp, vz: Math.cos(y) * sp, t: 0, life: 1.9, dmg: this.dmg(0.45), r: 1.0, elem: 'fire' };
        this.sim.proj.push(pr); this.sim.emit('eproj', { id: pr.id, x: pr.x, z: pr.z, vx: pr.vx, vz: pr.vz, life: pr.life, src: e.id, col: '#ff8a1a', rim: '#fff3c0', big: true });
      }
      this.emit({ a: 'spit', x: e.x, z: e.z });
      this.T = 0.7 / k;
    } else if (mv === 'nova') {
      this.emit({ a: 'nova', x: S.x, z: S.z, r0: S.r0, r1: S.r1 });
      for (const q of this.players()) { const d = Math.hypot(q.x - S.x, q.z - S.z); if (d > S.r0 - 0.25 && d < S.r1 + 0.4) this.hitP(q, this.dmg(0.9), S.x, S.z, S.r1 + 0.8, 'nova', 10); }
    } else if (mv === 'blink') {
      this.emit({ a: 'rise2', x: e.x, z: e.z, r: S.r });
      for (const q of this.players()) if (Math.hypot(q.x - e.x, q.z - e.z) < S.r + 0.4) this.hitP(q, this.dmg(0.95), e.x, e.z, S.r + 0.6, 'slam', 11);
    } else if (mv === 'skulls') {     // a wide fan of slow soul skulls
      const n = S.n, base = p ? Math.atan2(p.x - e.x, p.z - e.z) : e.rot;
      for (let i = 0; i < n; i++) {
        const y = base + (i - (n - 1) / 2) * 0.24, sp = 8.5;
        const pr = { id: this.sim.nextId++, x: e.x + Math.sin(y) * 2, z: e.z + Math.cos(y) * 2, vx: Math.sin(y) * sp, vz: Math.cos(y) * sp, t: 0, life: 2.3, dmg: this.dmg(0.42), r: 0.95, elem: 'void' };
        this.sim.proj.push(pr); this.sim.emit('eproj', { id: pr.id, x: pr.x, z: pr.z, vx: pr.vx, vz: pr.vz, life: pr.life, src: e.id, elem: 'void', col: '#7dffb0', rim: '#effff6', big: true });
      }
      this.emit({ a: 'skulls', x: e.x, z: e.z });
      this.T = 0.75 / k;
    } else if (mv === 'collapse') {   // everybody outside the light is hit (your own screen has the last word on where you stood)
      this.emit({ a: 'collapsehit', x: e.x, z: e.z, pts: S.pts, r: S.r });
      for (const q of this.players()) if (!S.pts.some(([x, z]) => Math.hypot(q.x - x, q.z - z) < S.r + 0.8)) this.sim.emit('phit', { pid: q.id, dmg: this.dmg(1.25), x: e.x, z: e.z, r: 999, kind: 'nova', id: e.id, kb: 5, elem: 'void', safe: S.pts, sr: S.r });
      this.T = 1.1 / k;
    } else if (mv === 'ripple') {
      const R = this.rm, n = [3, 4, 5][this.phase - 1], spd = 6.4 + 0.8 * (k - 1), gapW = 3.6, w = 0.5, pl = this.players();
      const Rmax = Math.hypot(Math.abs(S.x - R.x) + R.rx, Math.abs(S.z - R.z) + R.rz) + 1;
      // the first gap opens near someone, every next one a bit to the side
      const tq = pl[(Math.random() * pl.length) | 0];
      let gap = tq ? Math.atan2(tq.x - S.x, tq.z - S.z) + rand(-0.6, 0.6) : Math.random() * TAU;
      const rings = [];
      for (let i = 0; i < n; i++) { rings.push([i * 0.95, gap]); gap += (Math.random() < 0.5 ? -1 : 1) * rand(0.45, 0.85); }
      this.emit({ a: 'ripple', x: S.x, z: S.z, rings, spd, gapW, w, Rmax });
      const hit = rings.map(() => new Set());
      this.act.push({ t: 0, dur: rings[n - 1][0] + Rmax / spd + 0.1, tick: (t) => {
        for (let i = 0; i < n; i++) {
          const rr = (t - rings[i][0]) * spd; if (rr <= 0.3 || rr > Rmax) continue;
          for (const q of this.players()) {
            if (hit[i].has(q.id)) continue;
            const dx = q.x - S.x, dz = q.z - S.z, dd = Math.hypot(dx, dz) || 1;
            if (Math.abs(dd - rr) > w + 0.4) continue;
            if (Math.abs(wrapAngle(Math.atan2(dx, dz) - rings[i][1])) * dd < gapW / 2 - 0.35) continue;     // slipped through the gap
            hit[i].add(q.id); this.hitP(q, this.dmg(0.55), S.x + dx / dd * rr, S.z + dz / dd * rr, w + 0.9, 'ripple', 9);
          }
        }
      } });
      this.T = 0.8 / k;
    } else if (mv === 'pull') {
      this.emit({ a: 'pull', x: S.x, z: S.z, r: S.r, R: S.R, dur: S.dur });
      this.st = 'cast'; this.T = S.dur; e.st = 'wind';
      this.cast = { t: 0, rec: 1.0, stop: () => this.emit({ a: 'castoff' }), end: () => {
        this.emit({ a: 'pullboom', x: S.x, z: S.z, r: S.r });
        for (const q of this.players()) if (Math.hypot(q.x - S.x, q.z - S.z) < S.r + 0.4) this.hitP(q, this.dmg(1.15), S.x, S.z, S.r + 0.6, 'slam', 13);
      } };
    } else if (mv === 'beam') {
      const dur = 3.4, w = (0.8 + 0.12 * this.phase) * S.dir * Math.min(1.25, k), hitT = new Map(), map = this.g.map;
      this.emit({ a: 'beam', x: S.x, z: S.z, yaws: S.yaws, w, dur, bw: S.w });
      this.st = 'cast'; this.T = dur; e.st = 'wind';
      this.cast = { t: 0, rec: 1.0, stop: () => this.emit({ a: 'castoff' }), tick: (dt, t) => {
        e.rot = S.yaws[0] + w * t;
        for (const [id, v] of hitT) hitT.set(id, v - dt);
        for (const q of this.players()) {
          if ((hitT.get(q.id) || 0) > 0) continue;
          for (const y of S.yaws) {
            const yy = y + w * t, sx = Math.sin(yy), cz = Math.cos(yy), dx = q.x - S.x, dz = q.z - S.z, f = dx * sx + dz * cz, s = Math.abs(dx * cz - dz * sx);
            if (f > 0.8 && s < S.w / 2 + 0.4 && f < beamLen(map, S.x, S.z, yy) + 0.4) { hitT.set(q.id, 0.5); this.hitP(q, this.dmg(0.4), S.x + sx * f, S.z + cz * f, S.w / 2 + 0.8, 'beam', 6); break; }
          }
        }
      } };
    } else if (mv === 'cross') {
      const hitSet = i => { const ys = S.sets[i]; this.emit({ a: 'line', x: S.x, z: S.z, yaws: ys, l: S.l, w: S.w }); this.lines(S.x, S.z, ys, S.l, S.w, 0.75); };
      hitSet(0);
      const gapT = 0.75 / Math.min(1.2, k);
      this.st = 'cast'; this.T = gapT * (S.sets.length - 1) + 0.1; e.st = 'wind'; this.cast = { t: 0, rec: 0.9 };
      for (let i = 1; i < S.sets.length; i++) {
        this.later(gapT * (i - 1), () => { if (this.dead) return; for (const y of S.sets[i]) this.sim.emit('tele', { shape: 'rect', x: S.x + Math.sin(y) * 1.2, z: S.z + Math.cos(y) * 1.2, yaw: y, w: S.w, l: S.l, dur: gapT, col: '#ff3030' }); });
        this.later(gapT * i, () => { if (!this.dead) hitSet(i); });
      }
    } else if (mv === 'bolts') {
      const n = S.n, gap = S.gap / Math.min(1.2, k);
      this.st = 'cast'; this.T = (n - 1) * gap + 0.85; e.st = 'wind'; this.cast = { t: 0, rec: 0.8 };
      this.emit({ a: 'storm', x: e.x, z: e.z, dur: this.T });
      for (let i = 0; i < n; i++) this.later(i * gap, () => {
        if (this.dead) return;
        for (const q of this.players()) {
          const x = q.x + rand(-0.4, 0.4), z = q.z + rand(-0.4, 0.4), r = 1.9;
          this.sim.emit('tele', { shape: 'circle', x, z, r, dur: 0.72, col: '#ff3030' });
          this.later(0.72, () => { if (this.dead) return; this.emit({ a: 'bolt', x, z, r }); for (const o of this.players()) if (Math.hypot(o.x - x, o.z - z) < r + 0.35) this.hitP(o, this.dmg(0.5), x, z, r + 0.6, 'bolt', 6); });
        }
      });
    } else if (mv === 'burst') {
      const n = S.n, vol = S.v, gap = 0.42, el = this.def.elem, pc = this.def.pcol;
      this.st = 'cast'; this.T = (vol - 1) * gap + 0.35; e.st = 'wind'; this.cast = { t: 0, rec: 0.8 };
      let off = Math.random() * TAU;
      for (let v = 0; v < vol; v++) this.later(v * gap, () => {
        if (this.dead) return;
        for (let i = 0; i < n; i++) {
          const y = off + i * TAU / n, sp = 7.2;
          const pr = { id: this.sim.nextId++, x: e.x + Math.sin(y) * 1.8, z: e.z + Math.cos(y) * 1.8, vx: Math.sin(y) * sp, vz: Math.cos(y) * sp, t: 0, life: 2.6, dmg: this.dmg(0.38), r: 0.8, elem: el };
          this.sim.proj.push(pr); this.sim.emit('eproj', { id: pr.id, x: pr.x, z: pr.z, vx: pr.vx, vz: pr.vz, life: pr.life, src: e.id, elem: el, big: true, col: pc && pc[0], rim: pc && pc[1] });
        }
        off += TAU / n / 3;
        this.emit({ a: 'burst', x: e.x, z: e.z });
      });
    }
  }
  // spikes along straight lines from (x, z): everyone standing in one is hit once
  lines(x, z, yaws, l, w, m) {
    for (const q of this.players()) for (const y of yaws) {
      const dx = q.x - x, dz = q.z - z, f = dx * Math.sin(y) + dz * Math.cos(y), s = Math.abs(dx * Math.cos(y) - dz * Math.sin(y));
      if (f > 0 && f < l + 1.2 && s < w / 2 + 0.45) { this.hitP(q, this.dmg(m), x + Math.sin(y) * f, z + Math.cos(y) * f, w / 2 + 0.6, 'line', 7); break; }
    }
  }
  // aim a charge at a player: the warning lane stops at walls
  aimCharge(e, p, T) {
    const d = Math.hypot(p.x - e.x, p.z - e.z), yaw = Math.atan2(p.x - e.x, p.z - e.z), want = clamp(d + 4, 7, 17);
    e.rot = yaw; this.T = T;
    const f = this.g.map.ray(e.x, e.z, e.x + Math.sin(yaw) * want, e.z + Math.cos(yaw) * want, e.r * 0.8), L = Math.max(2, want * f);
    this.S = { yaw, l: L };
    this.sim.emit('tele', { shape: 'rect', x: e.x, z: e.z, yaw, w: e.r * 2 + 0.6, l: L + 1, dur: T, col: '#ff3030' });
  }
  nearest(e) { let b = null, bd = 1e9; for (const q of this.players()) { const d = Math.hypot(q.x - e.x, q.z - e.z); if (d < bd) { bd = d; b = q; } } return b; }
  // the shield: minions crawl out and the boss only takes a little damage until the team kills them all
  summon(e) {
    const np = this.players().length || 1, L = this.lvl - 1, n = Math.min(14, 3 + np * 2 + (this.phase === 3 ? 2 : 0) + Math.floor(L / 2)), pts = this.g.map.spawnPts(this.room, Math.min(5, n), this.players(), Math.random);
    for (let i = 0; i < n; i++) { const p = pts[i % pts.length]; this.sim.queue.push({ kind: this.def.minions[i % 2 === 0 ? 0 : 1], elite: (this.phase === 3 && i === 0) || (L >= 3 && i % 5 === 1), x: p.x + rand(-1.2, 1.2), z: p.z + rand(-1.2, 1.2), t: 0.5 + i * 0.18, minion: true }); }
    this.shield = true; this.shieldT = 0; this.st = 'rec'; this.T = 1.6; e.st = 'rec'; this.summons++;
    this.emit({ a: 'shield', on: true, n });
  }
  minionsLeft() { let n = 0; for (const e of this.sim.enemies) if (e.minion && e.st !== 'dead') n++; for (const q of this.sim.queue) if (q.minion) n++; return n; }
  onDamage(e, d, h) {
    if (this.st === 'intro' || this.dead) return 0;
    if (e.spawn < 0.4) return 0;     // under the ground (Grave Step)
    if (this.shield) d *= 0.12;
    if (this.stunT > 0) d *= 1.5;
    const before = e.hp / e.max, after = (e.hp - d) / e.max;
    if (!this.shield && ((before > 0.66 && after <= 0.66) || (before > 0.33 && after <= 0.33))) { this.want = 'summon'; if (this.st === 'rec' || this.st === 'chase') { this.st = 'chase'; this.cd = 0; } }
    if (!this.enraged && after <= this.enrageAt) { this.enraged = true; this.emit({ a: 'enrage' }); }
    return d;
  }
  onDeath(e) {
    if (this.dead) return; this.dead = true; this.shield = false; this.walk = 0;
    for (const m of this.sim.enemies) if (m !== e && m.st !== 'dead') this.sim.kill(m, { kb: 6, kx: m.x - e.x, kz: m.z - e.z, elem: 'normal' });
    this.sim.queue.length = 0; this.sim.proj.length = 0; this.act.length = 0; this.pending.length = 0; this.cast = null;
    this.sim.giveCoins(Math.round(this.def.coin * this.D.coin * this.SC.coin * this.SC.reward * (this.wave ? 0.7 + 0.15 * (this.lvl - 1) : 2)));
    this.emit({ a: 'death', x: e.x, z: e.z, wave: this.wave });
    // the dungeon's last boss ends the run; a boss wave's boss only ends its wave (once the death camera is done)
    if (this.wave && !this.final) this.goneT = 3.6; else this.winT = 4.6;
  }
  update(dt) {
    const e = this.e;
    for (let i = this.pending.length - 1; i >= 0; i--) { const q = this.pending[i]; q.t -= dt; if (q.t <= 0) { this.pending.splice(i, 1); q.f(); } }
    for (let i = this.act.length - 1; i >= 0; i--) { const A = this.act[i]; A.t += dt; A.tick(A.t); if (A.t >= A.dur) this.act.splice(i, 1); }
    if (this.st === 'intro') {
      this.T -= dt; e.spawn = clamp(1 - this.T / INTRO, 0, 1); e.st = 'rise';
      if (this.T <= 0) { this.st = 'rec'; this.T = 0.6; e.st = 'rec'; e.spawn = 1; this.emit({ a: 'roar', x: e.x, z: e.z }); }
    }
    e.walk = damp(e.walk, this.walk, 8, dt);
    if (this.shield && !this.dead) { this.shieldT += dt; if (this.shieldT > 1.5 && (this.minionsLeft() === 0 || this.shieldT > 28)) { this.shield = false; this.stunT = 3.5; this.st = 'stun'; if (this.cast && this.cast.stop) this.cast.stop(); this.cast = null; this.emit({ a: 'shield', on: false, x: e.x, z: e.z }); } }
    if (this.winT > 0) { this.winT -= dt; if (this.winT <= 0) { this.winT = -1; this.sim.paused = true; this.g.emit('win', { wave: this.sim.wave, coins: this.sim.coins }); } }
    if (this.goneT > 0) { this.goneT -= dt; if (this.goneT <= 0) { this.goneT = -1; if (this.sim.boss === this) this.sim.boss = null; this.emit({ a: 'gone' }); } }
  }
}

// ======================= the view (every machine) =======================
const SHIELD_VS = `varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const SHIELD_FS = `uniform vec3 col; uniform float alpha; uniform float time; varying vec3 vN; varying vec3 vV;
void main(){ float f = pow(1. - abs(dot(vN, vV)), 2.2); float hex = 0.5 + 0.5 * sin(vN.x * 40. + time * 3.) * sin(vN.y * 40. - time * 2.) * sin(vN.z * 40.);
  float a = (f * 1.1 + smoothstep(0.82, 0.95, hex) * 0.25 + 0.06) * alpha; gl_FragColor = vec4(col * (1. + f * 1.5), a); }`;

class BossView {
  constructor(game, def, d) {
    const lvl = Math.max(1, d.lvl | 0);
    this.g = game; this.def = def; this.name = def.name; this.hpf = 1; this.shield = false; this.enraged = false; this.stunned = false; this.wave = d.wave | 0; this.lvl = lvl;
    this.rush = !!d.rush; this.story = !!d.story; this.final = (this.rush && lvl >= RUSH_N) || this.story; this.darkK = 0; this.darkT = 0;
    this.title = this.story ? 'The Final Battle · ' + def.title : this.rush ? `Boss Rush · boss ${lvl} of ${RUSH_N}` : this.wave ? `Boss wave ${this.wave} · level ${lvl}` : lvl > 1 ? `${def.title} · level ${lvl}` : def.title;
    this.introT = INTRO; this.deathT = -1; this.timers = []; this.e = null; this.cols = def.cols; this.dead = false;
    this.grp = new THREE.Group(); this.mid = new THREE.Group(); this.body = new THREE.Group(); this.grp.add(this.mid); this.mid.add(this.body);
    this.parts = []; this.spin = []; this.puffs = []; this.rips = []; this.beams = []; this.myRifts = []; this.build(def); if (def.F) this.formLook(def.F); game.stage.scene.add(this.grp); this.grp.visible = false;
    // the shield bubble
    this.shMat = new THREE.ShaderMaterial({ vertexShader: SHIELD_VS, fragmentShader: SHIELD_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(def.cols[1]) }, alpha: { value: 0 }, time: { value: 0 } } });
    this.shMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), this.shMat); this.shMesh.position.y = 0.8; this.shMesh.scale.setScalar(1.25); fxLayer(this.shMesh); this.mid.add(this.shMesh); this.shK = 0;
    this.camFrom = new THREE.Vector3().copy(game.stage.cam.position); this.lookFrom = new THREE.Vector3(game.local.x, 0.7, game.local.z);
    this.cc = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 34 };
    // a light that hangs over the boss, so it is easy to see in the dark arena
    this.lightA = { x: 0, y: 6, z: 0, col: new THREE.Color('#ffffff').lerp(new THREE.Color(def.cols[1]), 0.5), i: 3.2, d: 17, pri: true }; game.stage.anchors.push(this.lightA);
    game.sfx('roar', game.local.x, game.local.z, 0.4); game.shake(0.3, 0, 0, true);
  }
  // giant armour pieces on top of the zombie model (model units: body centre (0, 0.74, 0), radius ~0.5)
  build(def) {
    const add = (geo, mat, glow) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !glow; if (glow) fxLayer(m); this.body.add(m); this.parts.push(m); return m; };
    const along = (m, dir, dist) => { const d = new THREE.Vector3(...dir).normalize(); m.position.set(d.x * dist, 0.74 + d.y * dist, d.z * dist); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); return m; };
    if (def.look === 'chill') {
      // The Big Chill: a crown of icicles, glacier chunks on the shoulders, an icy ridge down the back, icicles under the jaw
      const ice = T('#9edcff', { emissive: '#1f5ac8', ei: 0.4 }), deep = T('#5aa8e8', { emissive: '#123a8a', ei: 0.35 }), glow = G('#e8fbff');
      const ic = new THREE.ConeGeometry(0.05, 0.3, 6); ic.translate(0, 0.15, 0);
      const icB = new THREE.ConeGeometry(0.075, 0.46, 6); icB.translate(0, 0.23, 0);
      [[-0.3, 1, 0.05, 0.9], [-0.15, 1, 0.15, 1.1], [0, 1, 0.18, 1.35], [0.15, 1, 0.15, 1.1], [0.3, 1, 0.05, 0.9], [-0.1, 1, -0.2, 0.8], [0.1, 1, -0.2, 0.8]].forEach(([x, y, z, k], i) => { const m = along(add(i === 2 ? icB : ic, i === 2 ? glow : ice, i === 2), [x, y, z], 0.46); m.scale.setScalar(k); });
      for (const sx of [-1, 1]) { const g = rockGeo(0.2, sx > 0 ? 21 : 33, 0, 0.7); const m = add(g, sx > 0 ? ice : deep); m.position.set(sx * 0.42, 0.98, -0.08); m.scale.set(1.2, 0.9, 1.1); }
      for (let i = 0; i < 5; i++) { const m = along(add(icB, i % 2 ? deep : ice), [0, 0.8 - i * 0.3, -1], 0.47); m.scale.setScalar(0.9 - i * 0.08); }
      const hang = new THREE.ConeGeometry(0.035, 0.2, 5); hang.rotateX(Math.PI); hang.translate(0, -0.1, 0);
      for (let i = 0; i < 6; i++) { const a = (-38 + i * 15) * Math.PI / 180; const m = add(hang, i % 2 ? glow : ice, i % 2 === 1); m.position.set(Math.sin(a) * 0.4, 0.5, 0.1 + Math.cos(a) * 0.38); m.scale.setScalar(0.8 + (i % 3) * 0.3); }
    } else if (def.look === 'lich') {
      // Necropea: a ragged robe, a crown of bone, a high collar, a staff with a soul flame, and souls circling around it
      const cloth = T('#2a1a3c'), clothD = T('#1a1026'), bone = T('#e6dcc4'), soul = G('#7dffb0'), soulW = G('#effff6');
      const robe = new THREE.CylinderGeometry(0.47, 0.66, 0.62, 16, 1, true).toNonIndexed(), rp = robe.attributes.position;
      for (let i = 0; i < rp.count; i++) if (rp.getY(i) < -0.2) rp.setY(i, rp.getY(i) + Math.abs(Math.sin(Math.atan2(rp.getX(i), rp.getZ(i)) * 5)) * 0.12);
      robe.computeVertexNormals(); const rb = add(robe, new THREE.MeshToonMaterial({ color: '#2a1a3c', side: THREE.DoubleSide })); rb.position.y = 0.33;
      const collar = new THREE.CylinderGeometry(0.62, 0.42, 0.42, 14, 1, true, Math.PI * 0.6, Math.PI * 0.8); const cl = add(collar, new THREE.MeshToonMaterial({ color: '#1a1026', side: THREE.DoubleSide })); cl.position.set(0, 1.02, -0.04); cl.rotation.y = Math.PI;
      const sp = new THREE.ConeGeometry(0.035, 0.26, 5); sp.translate(0, 0.13, 0);
      [[-0.24, 1, 0.1, 0.8], [-0.12, 1, 0.16, 1], [0, 1, 0.18, 1.3], [0.12, 1, 0.16, 1], [0.24, 1, 0.1, 0.8]].forEach(([x, y, z, k]) => { const m = along(add(sp, bone), [x, y, z], 0.47); m.scale.setScalar(k); });
      const gem = along(add(new THREE.OctahedronGeometry(0.05, 0), soul, true), [0, 0.75, 0.66], 0.5);
      const staff = add(new THREE.CylinderGeometry(0.025, 0.03, 1.5, 6), T('#3a2a22')); staff.position.set(0.62, 0.72, 0.18);
      const skull = add(new THREE.SphereGeometry(0.075, 10, 8), bone); skull.position.set(0.62, 1.5, 0.18);
      const flame = add(new THREE.ConeGeometry(0.07, 0.24, 7), soul, true); flame.position.set(0.62, 1.66, 0.18);
      this.orbit = new THREE.Group(); this.orbit.position.y = 0.95; this.body.add(this.orbit);
      for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), i ? soul : soulW); fxLayer(o); const a = i * TAU / 3; o.position.set(Math.cos(a) * 0.85, Math.sin(i * 2.1) * 0.12, Math.sin(a) * 0.85); this.orbit.add(o); this.parts.push(o); }
      void gem; void clothD; void cloth;
    } else if (def.look === 'titan') {
      // Pea Pod Titan: crystal growths on the back and a crystal crown
      const cr = new THREE.OctahedronGeometry(1, 0); cr.scale(0.07, 0.24, 0.07); cr.translate(0, 0.16, 0);
      const crB = cr.clone(); crB.scale(1.4, 1.5, 1.4);
      const glow = G('#d9a8ff'), solid = T('#8a6aff', { emissive: '#5a2aff', ei: 0.55 });
      const back = [[-0.45, 0.55, -0.7, 1], [0.4, 0.5, -0.75, 1.15], [0, 0.75, -0.65, 1.3], [-0.2, 0.3, -0.95, 0.9], [0.25, 0.2, -0.95, 0.8], [0.6, 0.62, -0.4, 0.9], [-0.62, 0.66, -0.36, 0.95]];
      back.forEach(([x, y, z, s], i) => { const m = along(add(i % 3 === 0 ? crB : cr, i % 2 ? glow : solid, i % 2 === 1), [x, y, z], 0.44); m.scale.setScalar(s); });
      [[-0.18, 1, 0.12], [0, 1, 0.18], [0.18, 1, 0.12]].forEach(([x, y, z], i) => { const m = along(add(cr, i === 1 ? glow : solid, i === 1), [x, y, z], 0.47); m.scale.setScalar(i === 1 ? 1.15 : 0.8); });
    } else if (def.look === 'rotroot') {
      // Rotroot: twisted branches, leaves and glowing spore sacs
      const br = new THREE.CylinderGeometry(0.025, 0.06, 0.5, 6); br.translate(0, 0.25, 0);
      const tw = new THREE.CylinderGeometry(0.018, 0.035, 0.3, 5); tw.translate(0, 0.15, 0);
      const leaf = new THREE.SphereGeometry(0.11, 8, 6); leaf.scale(1, 0.35, 0.6);
      const sac = new THREE.SphereGeometry(0.075, 10, 8);
      const wood = T('#4a3220'), moss = T('#3f8a2a'), spore = G('#c8ff4a');
      const bs = [[-0.5, 0.8, -0.3], [0.45, 0.85, -0.35], [0, 0.9, -0.5], [-0.3, 0.7, 0.2], [0.35, 0.6, 0.25]];
      bs.forEach((dir, i) => {
        const b = along(add(br, wood), dir, 0.42); b.scale.setScalar(0.9 + (i % 3) * 0.25);
        const t = add(tw, wood); t.position.copy(b.position).add(new THREE.Vector3(...dir).normalize().multiplyScalar(0.4 * b.scale.x)); t.quaternion.copy(b.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.7, i, 0)));
        const l = add(leaf, moss); l.position.copy(t.position).add(new THREE.Vector3(0, 0.12, 0)); l.rotation.set(0.3, i * 1.3, 0.2);
      });
      [[-0.55, 0.2, -0.55], [0.5, 0.35, -0.55], [0.1, 0.1, -0.85], [-0.25, 0.55, -0.6], [0.6, -0.1, -0.3]].forEach((dir) => along(add(sac, spore, true), dir, 0.49));
      const collar = new THREE.TorusGeometry(0.46, 0.06, 6, 18); const c = add(collar, moss); c.rotation.x = Math.PI / 2; c.position.y = 0.5;
    } else if (def.look === 'tide') {
      // The Tidecaller: a crown of coral, scallop-shell pauldrons, barnacles, kelp down its back, a trident and water orbs circling it
      const coral = T('#ff7a6a', { emissive: '#a02a2a', ei: 0.25 }), coralL = T('#ffb08a'), shell = T('#f2dcc4'), kelp = T('#2a7a52'), barn = T('#cfc6b4'), metal = T('#3aa8a8', { emissive: '#0a4a5a', ei: 0.3 }), glow = G('#8af8ff'), glowW = G('#e8ffff');
      const st = new THREE.CylinderGeometry(0.022, 0.04, 0.3, 6); st.translate(0, 0.15, 0);
      const knob = new THREE.SphereGeometry(0.04, 8, 6);
      [[-0.28, 1, 0.05, 0.9], [-0.12, 1, 0.12, 1.15], [0.05, 1, 0.14, 1.3], [0.2, 1, 0.08, 1.05], [0.32, 1, -0.05, 0.85], [-0.05, 1, -0.22, 0.9]].forEach(([x, y, z, k], i) => {
        const dir = new THREE.Vector3(x, y, z).normalize(), m = along(add(st, i % 2 ? coral : coralL), [x, y, z], 0.46); m.scale.setScalar(k);
        const tip = add(knob, i % 2 ? coralL : coral); tip.position.copy(m.position).addScaledVector(dir, 0.3 * k);
        const b = add(st, coral); b.position.copy(m.position).addScaledVector(dir, 0.13 * k); b.quaternion.copy(m.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, i % 2 ? 0.8 : -0.8))); b.scale.setScalar(k * 0.6);
      });
      const sg = new THREE.SphereGeometry(0.24, 16, 8, 0, TAU, 0, Math.PI / 2);
      { const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = 1 + 0.08 * Math.abs(Math.sin(Math.atan2(z, x) * 6)); p.setX(i, x * q); p.setZ(i, z * q); } sg.computeVertexNormals(); }
      for (const sx of [-1, 1]) { const m = add(sg, shell); m.position.set(sx * 0.44, 0.96, -0.02); m.rotation.set(0, 0, -sx * 0.7); m.scale.set(1, 0.55, 1.1); }
      const bg = new THREE.CylinderGeometry(0.035, 0.055, 0.05, 7); bg.translate(0, 0.025, 0);
      [[-0.5, 0.2, 0.55], [0.55, 0.05, 0.5], [0.3, -0.3, 0.75], [-0.6, 0.5, -0.3], [0.65, 0.55, -0.2], [-0.2, 0.1, -0.85], [0.25, 0.4, -0.8]].forEach(dir => along(add(bg, barn), dir, 0.49));
      const kg = new THREE.BoxGeometry(0.06, 0.55, 0.012, 1, 6, 1);
      { const p = kg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.sin(y * 9) * 0.03); p.setZ(i, p.getZ(i) - (y - 0.28) * (y - 0.28) * 0.35); } kg.translate(0, -0.27, 0); kg.computeVertexNormals(); }
      for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.32, m = add(kg, kelp); m.position.set(Math.sin(a) * 0.42, 0.92, -Math.cos(a) * 0.38); m.rotation.set(0.25, a, 0); m.scale.setScalar(0.8 + (i % 3) * 0.2); }
      const pole = add(new THREE.CylinderGeometry(0.022, 0.026, 1.7, 6), metal); pole.position.set(0.64, 0.8, 0.16);
      const prong = new THREE.ConeGeometry(0.03, 0.22, 5); prong.translate(0, 0.11, 0);
      for (const sx of [-1, 0, 1]) { const m = add(prong, metal); m.position.set(0.64 + sx * 0.08, 1.64 + (sx ? -0.03 : 0), 0.16); m.rotation.z = -sx * 0.15; }
      const bar = add(new THREE.BoxGeometry(0.2, 0.025, 0.025), metal); bar.position.set(0.64, 1.64, 0.16);
      const gem = add(new THREE.OctahedronGeometry(0.05, 0), glowW, true); gem.position.set(0.64, 1.57, 0.16);
      this.orbit = new THREE.Group(); this.orbit.position.y = 0.92; this.body.add(this.orbit); this.orbCol = '#8af0ff';
      for (let i = 0; i < 4; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), i % 2 ? glow : glowW); fxLayer(o); const a = i * TAU / 4; o.position.set(Math.cos(a) * 0.82, Math.sin(i * 2.1) * 0.1, Math.sin(a) * 0.82); this.orbit.add(o); this.parts.push(o); }
    } else if (def.look === 'gear') {
      // Gearjaw: turning cogs where the top of its head should be, a smoking chimney, riveted iron plates, a furnace grille glowing in its belly
      const iron = T('#4a4a54'), ironD = T('#2e2e36'), brass = T('#c8963a', { emissive: '#5a3a0a', ei: 0.2 }), hot = G('#ffb02a');
      const parts = [new THREE.TorusGeometry(0.2, 0.05, 6, 20).toNonIndexed().rotateX(Math.PI / 2), new THREE.CylinderGeometry(0.06, 0.06, 0.1, 10).toNonIndexed()];
      for (let i = 0; i < 10; i++) parts.push(new THREE.BoxGeometry(0.07, 0.07, 0.09).toNonIndexed().translate(0, 0, 0.26).rotateY(i / 10 * TAU));
      for (let i = 0; i < 4; i++) parts.push(new THREE.BoxGeometry(0.03, 0.03, 0.4).toNonIndexed().rotateY(i * Math.PI / 4));
      const cg = merge(parts);
      for (const [x, y, z, rx, rz, sc, v, mat] of [[0, 1.17, 0.02, 0.15, 0, 1, 1.6, brass], [-0.3, 1.07, -0.18, 0.3, 0.5, 0.6, -2.7, iron], [0.28, 1.09, -0.2, 0.25, -0.55, 0.5, -3.1, brass]]) {
        const piv = new THREE.Group(); piv.position.set(x, y, z); piv.rotation.set(rx, 0, rz); this.body.add(piv);
        const m = new THREE.Mesh(cg, mat); m.castShadow = true; m.scale.setScalar(sc); piv.add(m); this.parts.push(m); this.spin.push({ m, ax: 'y', v });
      }
      const ch = add(new THREE.CylinderGeometry(0.07, 0.09, 0.5, 10), ironD); ch.position.set(0.18, 1.06, -0.42); ch.rotation.x = -0.25;
      const rim = add(new THREE.TorusGeometry(0.08, 0.022, 6, 12), brass); rim.position.set(0.18, 1.3, -0.48); rim.rotation.x = Math.PI / 2 - 0.25;
      this.puffs.push({ o: rim, rate: 14, mk: p => ({ x: p.x, y: p.y + 0.2, z: p.z, vx: rand(-0.3, 0.3), vy: rand(1.5, 2.6), vz: rand(-0.3, 0.3), life: rand(0.9, 1.5), s0: 0.5, s1: 1.6, col: '#3a3438', a: 0.5, f: PF.smoke, add: false, drag: 1 }) });
      const plate = new THREE.BoxGeometry(0.34, 0.05, 0.26), rivet = new THREE.SphereGeometry(0.018, 6, 4);
      [[0, 0.25, 1, 1.15], [-0.75, 0.35, 0.45, 0.9], [0.75, 0.35, 0.45, 0.9], [-0.7, -0.1, -0.6, 0.85], [0.7, -0.1, -0.6, 0.85]].forEach(([x, y, z, k], i) => {
        const m = along(add(plate, i ? iron : ironD), [x, y, z], 0.5); m.scale.setScalar(k);
        for (const [rx, rz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const r = add(rivet, brass); r.position.set(rx * 0.14, 0.03, rz * 0.1).applyQuaternion(m.quaternion).multiplyScalar(k).add(m.position); }
      });
      const gr = along(add(new THREE.BoxGeometry(0.3, 0.03, 0.2), hot, true), [0, -0.2, 1], 0.5);
      for (let i = 0; i < 4; i++) { const b = add(new THREE.BoxGeometry(0.02, 0.05, 0.22), ironD); b.position.set(-0.105 + i * 0.07, 0.02, 0).applyQuaternion(gr.quaternion).add(gr.position); b.quaternion.copy(gr.quaternion); }
      this.puffs.push({ o: gr, rate: 10, mk: p => ({ x: p.x + rand(-0.15, 0.15), y: p.y, z: p.z + rand(-0.15, 0.15), vx: rand(-0.8, 0.8), vy: rand(0.5, 2), vz: rand(-0.8, 0.8), life: rand(0.3, 0.6), s0: 0.07, s1: 0.02, col: Math.random() < 0.5 ? '#ffd27a' : '#ff8a1a', f: PF.spark, st: 0.03, g: 4 }) });
      for (const sx of [-1, 1]) { const pp = add(new THREE.CylinderGeometry(0.04, 0.04, 0.32, 8), brass); pp.position.set(sx * 0.38, 1.02, -0.2); pp.rotation.set(-0.4, 0, sx * 0.35); }
    } else if (def.look === 'sand') {
      // The Sand King: a striped royal headdress, a broad golden collar with gems, bandages, a sun disc on its brow and a crook
      const gold = T('#e8b840', { emissive: '#7a4a0a', ei: 0.25 }), blue = T('#2a4aa8'), wrap = T('#e6dcc0'), wrapD = T('#bfb294'), sun = G('#ffe070'), gem = G('#4ad8ff');
      const hd = add(new THREE.SphereGeometry(0.535, 22, 10, 0, TAU, 0, Math.PI * 0.36), gold); hd.position.y = 0.74;
      for (const th of [0.42, 0.72, 1.0]) { const r = add(new THREE.TorusGeometry(0.538 * Math.sin(th), 0.014, 5, 30), blue); r.rotation.x = Math.PI / 2; r.position.y = 0.74 + 0.538 * Math.cos(th); }
      const flap = new THREE.BoxGeometry(0.15, 0.44, 0.05), stripe = new THREE.BoxGeometry(0.155, 0.03, 0.056);
      for (const sx of [-1, 1]) {
        const f = add(flap, gold); f.position.set(sx * 0.5, 0.68, 0.1); f.rotation.set(0.05, sx * 0.55, sx * 0.06);
        for (let i = 0; i < 3; i++) { const b = add(stripe, blue); b.position.set(0, 0.13 - i * 0.12, 0).applyQuaternion(f.quaternion).add(f.position); b.quaternion.copy(f.quaternion); }
      }
      const tail = add(new THREE.BoxGeometry(0.3, 0.38, 0.05), gold); tail.position.set(0, 0.84, -0.5); tail.rotation.x = 0.3;
      const cl = add(new THREE.CylinderGeometry(0.47, 0.6, 0.13, 26, 1, true), new THREE.MeshToonMaterial({ color: '#e8b840', side: THREE.DoubleSide })); cl.position.y = 0.42;
      for (const [r, y] of [[0.475, 0.485], [0.6, 0.355]]) { const t = add(new THREE.TorusGeometry(r, 0.02, 5, 30), blue); t.rotation.x = Math.PI / 2; t.position.y = y; }
      for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.32, m = add(new THREE.OctahedronGeometry(0.035, 0), gem, true); m.position.set(Math.sin(a) * 0.55, 0.42, Math.cos(a) * 0.55); }
      along(add(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 16), sun, true), [0, 0.62, 0.78], 0.54);
      for (const [tilt, yaw, k] of [[0.35, 0.4, 1], [-0.3, -0.6, 0.97], [0.18, 1.9, 0.94]]) { const t = add(new THREE.TorusGeometry(0.5, 0.022, 4, 30), k > 0.99 ? wrap : wrapD); t.rotation.set(Math.PI / 2 + tilt, 0, yaw); t.position.y = 0.6; t.scale.setScalar(k); }
      const pole = add(new THREE.CylinderGeometry(0.022, 0.026, 1.5, 6), gold); pole.position.set(0.62, 0.75, 0.2);
      const hook = add(new THREE.TorusGeometry(0.1, 0.022, 6, 14, Math.PI * 1.3), gold); hook.position.set(0.53, 1.5, 0.2); hook.rotation.z = -0.4;
      for (let i = 0; i < 4; i++) { const b = add(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 8), blue); b.position.set(0.62, 0.35 + i * 0.3, 0.2); }
    } else if (def.look === 'storm') {
      // Thunderhead: a storm cloud for a crown (lightning flickers inside it), copper lightning rods, a coil on its back, crystals circling it
      const cloud = T('#4a5468'), cloudL = T('#6a7488'), copper = T('#c8783a', { emissive: '#5a2a0a', ei: 0.25 }), spark = G('#c8f8ff'), sparkB = G('#6ad8ff');
      const puff = new THREE.SphereGeometry(0.16, 12, 8);
      this.cloud = new THREE.Group(); this.cloud.position.set(0, 1.3, -0.02); this.body.add(this.cloud);
      [[0, 0.05, 0, 1.4], [-0.2, 0, 0.05, 1.1], [0.21, 0.01, 0.02, 1.15], [-0.08, 0.06, -0.18, 1.1], [0.12, 0.08, -0.16, 1.0], [0.34, -0.04, -0.06, 0.8], [-0.34, -0.05, -0.04, 0.85], [0.02, 0.15, 0.04, 0.95]].forEach(([x, y, z, k], i) => {
        const m = new THREE.Mesh(puff, i % 3 ? cloud : cloudL); m.position.set(x, y, z); m.scale.set(k, k * 0.8, k); m.castShadow = true; this.cloud.add(m); this.parts.push(m);
      });
      for (const sx of [-1, 1]) {
        const r = add(new THREE.CylinderGeometry(0.018, 0.026, 0.55, 6), copper); r.position.set(sx * 0.4, 1.1, -0.1); r.rotation.z = -sx * 0.4;
        for (let i = 0; i < 3; i++) { const t = add(new THREE.TorusGeometry(0.035, 0.012, 5, 10), copper); t.position.set(sx * (0.36 + i * 0.05), 1.0 + i * 0.1, -0.1); t.rotation.set(Math.PI / 2, 0, -sx * 0.4); }
        const tip = add(new THREE.SphereGeometry(0.045, 8, 6), spark, true); tip.position.set(sx * 0.51, 1.35, -0.1);
        this.puffs.push({ o: tip, rate: 9, mk: p => ({ x: p.x, y: p.y, z: p.z, vx: rand(-1, 1), vy: rand(-1, 1), vz: rand(-1, 1), life: 0.14, s0: 0.5, s1: 0.2, col: '#c8f8ff', f: PF.zap, rot: rand(0, TAU), fin: 0.01 }) });
      }
      for (let i = 0; i < 4; i++) { const t = add(new THREE.TorusGeometry(0.1 - i * 0.015, 0.022, 6, 14), copper); t.position.set(0, 0.68 + i * 0.09, -0.5); t.rotation.x = Math.PI / 2; }
      const ball = add(new THREE.SphereGeometry(0.06, 10, 8), sparkB, true); ball.position.set(0, 1.06, -0.5);
      this.orbit = new THREE.Group(); this.orbit.position.y = 0.95; this.body.add(this.orbit); this.orbCol = '#c8f8ff';
      for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), i ? sparkB : spark); fxLayer(o); const a = i * TAU / 3; o.position.set(Math.cos(a) * 0.85, Math.sin(i * 2.1) * 0.12, Math.sin(a) * 0.85); this.orbit.add(o); this.parts.push(o); }
    } else if (def.look === 'emperor') {
      // The Void Emperor: a floating crown of void crystals, a halo, a royal cape, obsidian pauldrons with glowing seams and shards circling it
      const obs = T('#241a30', { emissive: '#3a0a5a', ei: 0.35 }), goldE = T('#e8c060', { emissive: '#6a4a0a', ei: 0.3 }), glow = G('#ff8af0'), glowW = G('#fff0ff'), deep = G('#b44aff');
      const crown = new THREE.Group(); crown.position.set(0, 1.42, 0); this.body.add(crown); this.spin.push({ m: crown, ax: 'y', v: 0.7 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 6, 24), goldE); ring.rotation.x = Math.PI / 2; ring.castShadow = true; crown.add(ring); this.parts.push(ring);
      const cr = new THREE.OctahedronGeometry(1, 0); cr.scale(0.05, 0.16, 0.05); cr.translate(0, 0.12, 0);
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, m = new THREE.Mesh(cr, i % 2 ? obs : deep); m.position.set(Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26); m.scale.setScalar(i === 0 ? 1.4 : 1); if (i % 2 === 0) fxLayer(m); else m.castShadow = true; crown.add(m); this.parts.push(m); }
      const halo = add(new THREE.TorusGeometry(0.42, 0.018, 6, 40), glow, true); halo.position.set(0, 1.0, -0.44);
      const cp = new THREE.CylinderGeometry(0.5, 0.74, 0.86, 18, 3, true, Math.PI * 0.55, Math.PI * 0.9).toNonIndexed(), cpp = cp.attributes.position;
      for (let i = 0; i < cpp.count; i++) if (cpp.getY(i) < -0.3) cpp.setY(i, cpp.getY(i) + Math.abs(Math.sin(Math.atan2(cpp.getX(i), cpp.getZ(i)) * 6)) * 0.1);
      cp.computeVertexNormals(); const cm = add(cp, new THREE.MeshToonMaterial({ color: '#3a1660', side: THREE.DoubleSide })); cm.position.y = 0.42;
      const cc = add(new THREE.TorusGeometry(0.5, 0.03, 6, 26), goldE); cc.rotation.x = Math.PI / 2; cc.position.y = 0.85;
      for (const sx of [-1, 1]) {
        const m = add(rockGeo(0.2, sx > 0 ? 41 : 57, 0, 0.6), obs); m.position.set(sx * 0.42, 0.98, -0.06); m.scale.set(1.15, 0.8, 1.05);
        const seam = add(new THREE.BoxGeometry(0.22, 0.016, 0.02), glow, true); seam.position.set(sx * 0.45, 1.06, 0.08); seam.rotation.z = sx * 0.3;
      }
      this.orbit = new THREE.Group(); this.orbit.position.y = 0.95; this.body.add(this.orbit); this.orbCol = '#ff8af0';
      for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(cr, i % 2 ? glow : glowW); fxLayer(o); const a = i * TAU / 5; o.position.set(Math.cos(a) * 0.9, Math.sin(i * 2.1) * 0.14, Math.sin(a) * 0.9); this.orbit.add(o); this.parts.push(o); }
    } else if (def.look === 'voidpod') {
      // The Void Pod: two dark pod shells around the body with glowing veins, the star on its brow, a curling stem and seeds circling it
      const shell = new THREE.MeshToonMaterial({ color: '#3a1656', emissive: new THREE.Color('#3a0a5a'), emissiveIntensity: 0.45, side: THREE.DoubleSide }), vein = G('#ff6af0'), veinW = G('#fff0ff'), dark = T('#2a0f40', { emissive: '#1a0430', ei: 0.3 });
      this.shells = [];
      for (const s of [-1, 1]) {
        const piv = new THREE.Group(); piv.position.set(0, 0.74, 0); this.body.add(piv); this.shells.push({ g: piv, s });
        const geo = new THREE.SphereGeometry(0.64, 26, 16, s < 0 ? -Math.PI / 2 : Math.PI / 2 + 0.55, Math.PI - 0.55), m = new THREE.Mesh(geo, shell);
        m.scale.set(1, 1.22, 1.05); m.castShadow = true; piv.add(m); this.parts.push(m);
        for (let i = 0; i < 3; i++) {     // veins: lines down the shell, from the top to the bottom
          const az = s * (1.25 + i * 0.55), pts = [];
          for (let k = 0; k <= 10; k++) { const th = 0.35 + k / 10 * 2.4; pts.push(new THREE.Vector3(Math.sin(az) * Math.sin(th) * 0.655, Math.cos(th) * 0.655 * 1.22, Math.cos(az) * Math.sin(th) * 0.655 * 1.05)); }
          const v = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.016, 5), i === 1 ? veinW : vein); fxLayer(v); piv.add(v); this.parts.push(v);
        }
      }
      // the star on its brow, in a halo
      const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? 0.07 : 0.16; if (i) sh.lineTo(Math.cos(a) * q, Math.sin(a) * q); else sh.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
      const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }); sg.center();
      const star = add(sg, veinW, true); star.position.set(0, 1.06, 0.43); star.rotation.x = -0.35; this.spin.push({ m: star, ax: 'z', v: 0.8 });
      const halo = add(new THREE.SphereGeometry(0.2, 14, 10), G('#ff6af0', { add: true, opacity: 0.35 }), true); halo.position.copy(star.position);
      // the curling stem on top
      const stem = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.38, -0.05), new THREE.Vector3(0.05, 1.62, -0.1), new THREE.Vector3(0.28, 1.74, 0.02), new THREE.Vector3(0.36, 1.6, 0.16), new THREE.Vector3(0.24, 1.52, 0.18)]), 20, 0.05, 7);
      add(stem, dark);
      // dark seeds with glowing eyes, circling it
      this.orbit = new THREE.Group(); this.orbit.position.y = 0.95; this.body.add(this.orbit); this.orbCol = '#ff6af0';
      for (let i = 0; i < 5; i++) {
        const a = i * TAU / 5, o = new THREE.Group(); o.position.set(Math.cos(a) * 0.98, Math.sin(i * 2.1) * 0.16, Math.sin(a) * 0.98); this.orbit.add(o);
        const sd = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 9), dark); sd.castShadow = true; o.add(sd); this.parts.push(sd);
        for (const ex of [-1, 1]) { const ey = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), vein); ey.position.set(ex * 0.04, 0.02, 0.085); fxLayer(ey); o.add(ey); this.parts.push(ey); }
        o.lookAt(0, o.position.y, 0); o.rotateY(Math.PI);
      }
      this.puffs.push({ o: star, rate: 10, mk: p => ({ x: p.x + rand(-0.5, 0.5), y: p.y + rand(-0.4, 0.5), z: p.z + rand(-0.5, 0.5), vy: rand(0.3, 0.9), life: 0.7, s0: 0.35, s1: 0.03, col: Math.random() < 0.5 ? '#ffb0ff' : '#ffffff', f: PF.star, vr: rand(-3, 3) }) });
    } else {
      // Magma Pea Behemoth: cooled lava plates with glowing cracks and two horns
      const plate = rockGeo(0.2, 11, 0, 0.55), horn = new THREE.ConeGeometry(0.07, 0.38, 7); horn.translate(0, 0.19, 0);
      const rock = T('#2a1a16'), lava = G('#ff7a1a'), hot = G('#ffd23a');
      [[-0.5, 0.5, -0.6], [0.5, 0.5, -0.6], [0, 0.65, -0.75], [-0.35, 0.05, -0.9], [0.35, 0.05, -0.9], [-0.7, 0.4, 0], [0.7, 0.4, 0]].forEach((dir, i) => {
        const p = along(add(plate, rock), dir, 0.47); p.scale.set(1.2, 0.8 + (i % 2) * 0.3, 1.1);
        const crack = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.32), i % 2 ? lava : hot); crack.position.copy(p.position).multiplyScalar(1.07).add(new THREE.Vector3(0, 0.02, 0)); crack.quaternion.copy(p.quaternion); crack.rotateY(i * 0.9); fxLayer(crack); this.body.add(crack); this.parts.push(crack);
      });
      [[-0.3, 0.9, 0.3], [0.3, 0.9, 0.3]].forEach((dir, i) => { const h = along(add(horn, T('#1a1210')), dir, 0.45); h.rotateZ(i ? -0.35 : 0.35); });
    }
  }
  // a boss in a new form: its armour takes the form's colours and it gets the form's own parts
  formLook(F) {
    for (const m of this.parts) m.material = formMat(F, m.material);
    const add = (geo, mat, glow, par = this.body) => { const m = new THREE.Mesh(geo, mat); if (glow) fxLayer(m); else m.castShadow = true; par.add(m); this.parts.push(m); return m; };
    const dark = T(F.mat, { emissive: F.em, ei: 0.4 }), glow = G(F.glow), mid = G(F.cols[1]);
    const anchor = (x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); this.body.add(o); return o; };
    if (F.extra === 'horns') {
      // two huge curling horns with glowing tips, and a cloak of dark smoke
      const seg = new THREE.ConeGeometry(0.08, 0.26, 7); seg.translate(0, 0.13, 0);
      for (const sx of [-1, 1]) {
        let px = sx * 0.26, py = 1.04;
        for (let i = 0; i < 5; i++) { const rz = -sx * (1.15 - i * 0.3), k = 1 - i * 0.16, m = add(seg, i === 4 ? glow : dark, i === 4); m.position.set(px, py, 0.04); m.rotation.z = rz; m.scale.set(k, 1, k); px += -Math.sin(rz) * 0.2; py += Math.cos(rz) * 0.2; }
      }
      const a = anchor(0, 0.7, -0.2);
      this.puffs.push({ o: a, rate: 14, mk: p => ({ x: p.x + rand(-1.4, 1.4), y: p.y + rand(-0.8, 1.2), z: p.z + rand(-1.4, 1.4), vx: rand(-0.3, 0.3), vy: rand(0.6, 1.5), vz: rand(-0.3, 0.3), life: rand(0.8, 1.3), s0: 0.6, s1: 1.6, col: '#1a0a2a', a: 0.5, f: PF.smoke, add: false, drag: 1 }) });
      this.puffs.push({ o: a, rate: 6, mk: p => ({ x: p.x + rand(-1.2, 1.2), y: p.y + rand(-0.5, 1.5), z: p.z + rand(-1.2, 1.2), vy: rand(0.4, 1), life: 0.7, s0: 0.3, s1: 0.02, col: F.glow, f: PF.dot }) });
    } else if (F.extra === 'crown') {
      // a big floating golden crown with gems, and golden sparkles
      const crown = new THREE.Group(); crown.position.set(0, 1.48, 0); this.body.add(crown); this.spin.push({ m: crown, ax: 'y', v: 0.6 });
      const gold = T('#ffd23f', { emissive: '#a86a00', ei: 0.45 }), ring = add(new THREE.TorusGeometry(0.3, 0.04, 6, 28), gold, false, crown); ring.rotation.x = Math.PI / 2;
      const sp = new THREE.ConeGeometry(0.06, 0.22, 6); sp.translate(0, 0.11, 0); const gem = new THREE.OctahedronGeometry(0.05, 0);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, m = add(sp, gold, false, crown); m.position.set(Math.cos(a) * 0.3, 0.02, Math.sin(a) * 0.3); m.scale.setScalar(i % 2 ? 0.75 : 1.1); if (i % 2 === 0) { const g2 = add(gem, i % 4 ? G('#ff4a6a') : G('#4ad8ff'), true, crown); g2.position.set(Math.cos(a) * 0.3, 0.28, Math.sin(a) * 0.3); } }
      this.puffs.push({ o: crown, rate: 10, mk: p => ({ x: p.x + rand(-1.6, 1.6), y: p.y + rand(-2.5, 0.4), z: p.z + rand(-1.6, 1.6), vy: rand(0.3, 1), life: 0.8, s0: 0.3, s1: 0.02, col: Math.random() < 0.5 ? '#fff0a0' : '#ffd23f', f: PF.star, vr: rand(-3, 3) }) });
    } else if (F.extra === 'flames') {
      // burning horns and flames pouring off the shoulders
      for (const sx of [-1, 1]) {
        const h = add(new THREE.ConeGeometry(0.09, 0.46, 7), G('#ff6a1a'), true); h.position.set(sx * 0.22, 1.3, 0.06); h.rotation.z = -sx * 0.38;
        const c = add(new THREE.ConeGeometry(0.05, 0.32, 7), G('#ffe08a'), true); c.position.set(sx * 0.2, 1.3, 0.08); c.rotation.z = -sx * 0.38;
        const a = anchor(sx * 0.42, 1.0, -0.05);
        this.puffs.push({ o: a, rate: 16, mk: p => ({ x: p.x + rand(-0.4, 0.4), y: p.y, z: p.z + rand(-0.4, 0.4), vx: rand(-0.4, 0.4), vy: rand(1.8, 3.4), vz: rand(-0.4, 0.4), life: rand(0.35, 0.6), s0: rand(0.6, 0.9), s1: 0.1, col: Math.random() < 0.5 ? '#ff8a1a' : '#ffd23a', f: PF.flame, drag: 1 }) });
      }
      const b = anchor(0, 0.3, 0);
      this.puffs.push({ o: b, rate: 8, mk: p => ({ x: p.x + rand(-1.6, 1.6), y: 0.2, z: p.z + rand(-1.6, 1.6), vy: rand(1, 2.5), life: 0.6, s0: 0.18, s1: 0.02, col: '#ffb03a', f: PF.spark, st: 0.03 }) });
    } else if (F.extra === 'halo') {
      // a glowing halo, a ghostly shell around the body and drifting wisps
      const halo = add(new THREE.TorusGeometry(0.34, 0.03, 6, 36), glow, true); halo.position.set(0, 1.52, 0); halo.rotation.x = Math.PI / 2 - 0.25;
      const shell = add(new THREE.SphereGeometry(0.64, 20, 14), G(F.cols[1], { add: true, opacity: 0.08 }), true); shell.position.y = 0.74;
      this.puffs.push({ o: shell, rate: 9, mk: p => ({ x: p.x + rand(-1.6, 1.6), y: p.y + rand(-1, 1.4), z: p.z + rand(-1.6, 1.6), vy: rand(0.5, 1.2), life: rand(0.9, 1.4), s0: 0.45, s1: 0.1, col: Math.random() < 0.5 ? F.glow : F.cols[1], f: PF.soul }) });
    } else if (F.extra === 'shards') {
      // a ring of rainbow prisms circling it, throwing off sparkles
      const ring = new THREE.Group(); ring.position.y = 0.9; this.body.add(ring); this.spin.push({ m: ring, ax: 'y', v: 1.4 });
      const pr = new THREE.OctahedronGeometry(1, 0); pr.scale(0.07, 0.2, 0.07);
      ['#ff7ae0', '#7ae8ff', '#ffe87a', '#9aff7a', '#c88aff', '#ffffff'].forEach((c, i) => { const a = i / 6 * TAU, m = add(pr, G(c), true, ring); m.position.set(Math.cos(a) * 0.95, Math.sin(i * 2.3) * 0.15, Math.sin(a) * 0.95); });
      this.puffs.push({ o: ring, rate: 12, mk: p => ({ x: p.x + rand(-2.6, 2.6), y: p.y + rand(-0.6, 0.8), z: p.z + rand(-2.6, 2.6), vy: rand(0.2, 0.8), life: 0.6, s0: 0.28, s1: 0.02, col: ['#ff7ae0', '#7ae8ff', '#ffe87a'][(Math.random() * 3) | 0], f: PF.star, vr: rand(-4, 4) }) });
    }
    void mid;
  }
  find() { let d = null; for (const e of this.g.enemies) if (e.boss) { if (e.st !== 'dead') return e; d = d || e; } return d; }
  later(t, f) { this.timers.push({ t, f }); }
  get introActive() { return this.introT > 0; }
  update(gdt, rdt) {
    const g = this.g, fx = g.fx;
    for (let i = this.timers.length - 1; i >= 0; i--) { const q = this.timers[i]; q.t -= gdt; if (q.t <= 0) { this.timers.splice(i, 1); q.f(); } }
    if (!this.e || !g.enemies.includes(this.e)) this.e = this.find();
    const e = this.e;
    if (e) {
      this.hpf = this.dead ? 0 : e.hpf;
      const sc = e.scale, fall = clamp(e.dead / 0.45, 0, 1), squash = clamp((e.dead - 0.45) / 0.55, 0, 1);
      this.grp.visible = e.spawn > 0.05 && e.dead < 1.2;
      this.grp.position.set(e.x, e.y || 0, e.z); this.grp.rotation.y = e.rot; this.grp.scale.setScalar(sc);
      this.lightA.x = e.x; this.lightA.z = e.z + 3; this.lightA.i = this.grp.visible ? 3.2 : 0;
      const sway = Math.sin(e.phase) * 0.1 * e.walk + Math.sin(e.wob * 47) * 0.07 * (e.wob > 0.01 ? 1 : 0);
      this.body.rotation.set(-fall * 1.5 + 0.12 * e.walk + e.atk * 0.38 - e.hit * 0.5, 0, sway, 'XZY');
      this.mid.position.set(0, Math.abs(Math.sin(e.phase)) * 0.06 * e.walk - (1 - e.spawn) * 1.5, e.atk * 0.25 - e.hit * 0.14);
      const jig = Math.sin((1 - e.hit) * 19) * e.hit;
      this.mid.scale.set(1 + e.hit * 0.08 - jig * 0.035 + squash * 0.35, 1 - e.hit * 0.14 + jig * 0.06 - squash * 0.75, 1 + e.hit * 0.08 - jig * 0.035 + squash * 0.35);
      // colour: the boss's own skin, a red pulse when enraged, white-hot when stunned
      const t = e.tint, pulse = 0.5 + 0.5 * Math.sin(g.time * 9), base = this.def.tint;
      if (this.stunned) t.splice(0, 4, 1, 1, 0.7, 0.35 + pulse * 0.3);
      else if (this.enraged) t.splice(0, 4, lerp(base[0], 1, 0.6), base[1] * 0.5, base[2] * 0.4, base[3] + 0.15 + pulse * 0.2);
      else if (t[3] < 0.2 || t[3] === base[3]) t.splice(0, 4, ...base);
      // the shield bubble
      this.shK = damp(this.shK, this.shield ? 1 : 0, 6, rdt); this.shMat.uniforms.alpha.value = this.shK * (0.8 + 0.2 * Math.sin(g.time * 6)); this.shMat.uniforms.time.value = g.time; this.shMesh.visible = this.shK > 0.01;
      if (this.orbit) { this.orbit.rotation.y += gdt * 1.7; if (Math.random() < gdt * 12) { const o = this.orbit.children[(Math.random() * 3) | 0], wp = _p; o.getWorldPosition(wp); fx.spawn({ x: wp.x, y: wp.y, z: wp.z, vy: rand(0.2, 0.6), life: 0.6, s0: 0.35, s1: 0.05, col: this.orbCol || '#7dffb0', f: 7 }); } }
      for (const s of this.spin) s.m.rotation[s.ax] += s.v * gdt;
      if (this.shells) { const open = clamp(0.12 + Math.max(0, e.atk) * 0.5 + (1 - this.hpf) * 0.25 + (this.enraged ? 0.12 + 0.05 * Math.sin(g.time * 7) : 0), 0, 0.85); for (const S of this.shells) S.g.rotation.y = damp(S.g.rotation.y, S.s * open, 6, gdt); }
      // Collapse: the arena goes dark until the blast (the gold circles keep their light)
      this.darkT = Math.max(0, this.darkT - gdt); this.darkK = damp(this.darkK, this.darkT > 0 ? 0.42 : 0, this.darkT > 0 ? 1.6 : 5, gdt);
      if (this.grp.visible && !this.dead) {
        for (const p of this.puffs) if (Math.random() < gdt * p.rate) { p.o.getWorldPosition(_p); fx.spawn(p.mk(_p)); }
        // lightning flickering inside the storm cloud
        if (this.cloud && Math.random() < gdt * (this.storming > g.time ? 9 : 2)) { const C = this.cloud.children, a = C[(Math.random() * C.length) | 0], b = C[(Math.random() * C.length) | 0]; if (a !== b) { a.getWorldPosition(_p); b.getWorldPosition(_l); fx.bolt({ x: _p.x, y: _p.y, z: _p.z }, { x: _l.x, y: _l.y, z: _l.z }, { cols: this.cols, w: 0.14, dur: 0.12 }); } }
      }
      if (this.enraged && Math.random() < gdt * 14) fx.burst(this.def.elem === 'fire' ? 'fire' : this.def.elem === 'poison' ? 'poison' : 'magic', e.x + rand(-1, 1), rand(0.5, 3), e.z + rand(-1, 1), { cols: this.cols, n: 2 });
      if (this.stunned && Math.random() < gdt * 10) fx.burst('shock', e.x + rand(-1, 1), 3.6 + rand(0, 0.6), e.z + rand(-1, 1), { n: 2 });
    }
    this.updMoves(gdt);
    // intro: the camera swings to the boss while it climbs out of the ground
    if (this.introT > 0 && e) {
      this.introT -= rdt; const u = clamp(1 - this.introT / INTRO, 0, 1), C = this.cc;
      const yaw = e.rot + 0.5 + u * 0.35, D = 13 - u * 3, ex = e.x, ez = e.z;
      const px = ex + Math.sin(yaw) * D, pz = ez + Math.cos(yaw) * D, py = 4.2 - u * 1.4;
      const inK = clamp(u / 0.18, 0, 1), outK = clamp(this.introT / 0.45, 0, 1), k = Math.min(inK, outK), kk = k * k * (3 - 2 * k);
      const B = g.stage.baseCam(_p, _l);
      C.pos.set(lerp(B.pos.x, px, kk), lerp(B.pos.y, py, kk), lerp(B.pos.z, pz, kk));
      C.look.set(lerp(B.look.x, ex, kk), lerp(B.look.y, 2.6, kk), lerp(B.look.z, ez, kk)); C.fov = lerp(30, 40, kk);
      g.stage.cineCam = this.introT > 0 ? C : null;
      if (this.introT <= 0) { g.stage.cineCam = null; if (!g.cine.active) g.ui.cine(false); }
      if (Math.random() < rdt * 30) fx.burst('debris', e.x + rand(-2, 2), 0, e.z + rand(-2, 2), { n: 2 });
      if (Math.random() < rdt * 20) fx.burst('dust', e.x + rand(-2.5, 2.5), 0, e.z + rand(-2.5, 2.5), { n: 3, scale: 1.6 });
      g.stage.shake(0.25);
    }
    // death: slow motion, the camera circles the falling boss, then everything bursts
    if (this.deathT >= 0) {
      this.deathT += rdt; const C = this.cc, x = this.dx, z = this.dz, u = this.deathT;
      if (u < 3.4) {
        const yaw = this.dyaw + u * 0.45, D = 11 - u * 0.8, k = clamp(u / 0.4, 0, 1) * clamp((3.4 - u) / 0.5, 0, 1), kk = k * k * (3 - 2 * k);
        const B = g.stage.baseCam(_p, _l), n = B.pos;
        C.pos.set(lerp(n.x, x + Math.sin(yaw) * D, kk), lerp(n.y, 5.5, kk), lerp(n.z, z + Math.cos(yaw) * D, kk)); C.look.set(lerp(B.look.x, x, kk), lerp(B.look.y, 1.8, kk), lerp(B.look.z, z, kk)); C.fov = lerp(30, 42, kk);
        g.stage.cineCam = C;
      } else if (g.stage.cineCam === C) g.stage.cineCam = null;
    }
  }
  onEvent(d) {
    const g = this.g, fx = g.fx, C = this.cols, el = this.def.elem, e = this.e || this.find();
    const sfx = (n, x, z, v = 1) => g.sfx(n, x ?? (e ? e.x : 0), z ?? (e ? e.z : 0), v);
    switch (d.a) {
      case 'rise': fx.ring({ x: d.x, z: d.z, r0: 1, r1: 7, dur: 1.2, cols: C }); fx.burst('debris', d.x, 0, d.z, { n: 18, scale: 1.6 }); sfx('bslam', d.x, d.z, 0.8); break;
      case 'roar':
        sfx('roar', d.x, d.z, 1.2); g.shake(0.9, d.x, d.z, false); fx.ring({ x: d.x, z: d.z, r0: 1, r1: 12, dur: 0.8, cols: C, a: 0.8 }); fx.burst('dust', d.x, 0, d.z, { n: 24, scale: 2 });
        g.ui.toast(this.name + ' wakes up!'); break;
      case 'collapse': {     // the light drains into the Void Pod; pillars of gold light mark the safe spots
        this.darkT = d.dur;
        for (const [x, z] of d.pts) { fx.light({ x, y: 2.6, z, col: '#ffd23f', i: 7, d: d.r * 3.4, dur: d.dur + 0.3 }); for (let i = 0; i * 0.42 < d.dur; i++) this.later(i * 0.42, () => fx.pillar({ x, z, r: d.r * 0.85, h: 10, dur: 0.85, col: '#ffd23f', rim: '#fff8d8', a: 0.75 })); }
        for (let i = 0; i < 14; i++) this.later(i * d.dur / 14, () => { if (!e) return; for (let k = 0; k < 6; k++) { const a = rand(0, TAU), rr = rand(7, 14), sp = rr / 0.9; fx.spawn({ x: e.x + Math.sin(a) * rr, y: rand(0.5, 3.5), z: e.z + Math.cos(a) * rr, vx: -Math.sin(a) * sp, vy: 0.6, vz: -Math.cos(a) * sp, life: 0.9, s0: 0.3, s1: 0.06, col: k % 2 ? '#ffe9a0' : '#ffffff', f: PF.star, vr: rand(-4, 4) }); } });
        g.ui.toast('Get into a gold circle!'); sfx('ultriser', d.x, d.z, 1); sfx('void', d.x, d.z, 1); sfx('rumble', d.x, d.z, 0.7); break; }
      case 'collapsehit': {
        this.darkT = 0; this.darkK = 0;
        fx.dome({ x: d.x, y: 0.4, z: d.z, r0: 1, r1: 20, dur: 0.75, col: C[1], rim: C[0], squash: 0.45 }); fx.ring({ x: d.x, z: d.z, r0: 1, r1: 24, dur: 0.8, cols: C });
        for (const [x, z] of d.pts) { fx.ring({ x, z, r0: 0.4, r1: d.r * 1.1, dur: 0.5, cols: ['#ffffff', '#fff3b0', '#ffd23f'] }); fx.burst('magic', x, 1.2, z, { n: 14, cols: ['#ffffff', '#ffe14a', '#ffd23f'] }); }
        fx.light({ x: d.x, y: 3, z: d.z, col: C[1], i: 12, d: 30, dur: 0.6 });
        g.flash('#ff8af0', 0.6); g.shake(1.3, d.x, d.z, false); sfx('ultboom', d.x, d.z, 1.1); sfx('void', d.x, d.z, 1.2); break; }
      case 'wind': if (d.name) g.ui.bossMove(d.name); if (e) { fx.burst('magic', e.x, 2.5, e.z, { cols: C, n: 6 }); } sfx('warn', undefined, undefined, 0.5); if (d.mv !== 'spit') sfx('growl', undefined, undefined, 0.9); break;
      case 'slam': {
        fx.ring({ x: d.x, z: d.z, r0: 0.6, r1: d.r * 1.1, dur: 0.55, cols: C }); fx.dome({ x: d.x, y: 0, z: d.z, r0: 0.5, r1: d.r * 0.8, dur: 0.4, col: C[1], rim: C[0], squash: 0.45 });
        fx.burst('debris', d.x, 0, d.z, { n: 16, scale: 1.5 }); fx.burst('dust', d.x, 0, d.z, { n: 18, scale: 1.8 }); this.themed(d.x, d.z, 1.2);
        const pts = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; pts.push([d.x + Math.cos(a) * d.r * 0.75, d.z + Math.sin(a) * d.r * 0.75]); } this.spikes(pts, 1.4);
        fx.light({ x: d.x, y: 1.5, z: d.z, col: C[1], i: 8, d: 14, dur: 0.5 }); sfx('bslam', d.x, d.z, 1.1); g.shake(1.0, d.x, d.z, false); break; }
      case 'line': {
        for (const y of d.yaws) {
          const pts = []; for (let s = 1.6; s < d.l; s += 0.95) pts.push([d.x + Math.sin(y) * s + rand(-0.3, 0.3), d.z + Math.cos(y) * s + rand(-0.3, 0.3)]);
          this.spikes(pts, 1.9, 0.025); fx.streak({ x: d.x, y: 0.3, z: d.z }, { x: d.x + Math.sin(y) * d.l, y: 0.3, z: d.z + Math.cos(y) * d.l }, { w: 1.6, cols: C, dur: 0.5 });
          for (let s = 2; s < d.l; s += 3) this.later(s * 0.025, () => fx.burst('debris', d.x + Math.sin(y) * s, 0, d.z + Math.cos(y) * s, { n: 4 }));
        }
        sfx('shatter', d.x, d.z, 0.9); sfx('bslam', d.x, d.z, 0.7); g.shake(0.8, d.x, d.z, false); break; }
      case 'rain': {
        const fl = el === 'spark' ? 0.9 : 0.42;     // bombs are lobbed: they fly longer
        for (const [x, z] of d.pts) this.later(Math.max(0, d.dur - fl), () => this.faller(x, z, fl));
        if (el === 'spark') { if (e) fx.burst('smoke', e.x, 3, e.z, { n: 6 }); sfx('throw', undefined, undefined, 0.8); }
        sfx('ultcharge', undefined, undefined, 0.4); break; }
      case 'rainhit':
        if (el === 'water') { for (const [x, z] of d.pts) fx.pillar({ x, z, r: d.r * 0.42, h: 5, dur: 0.65, col: '#1ab0d0', rim: '#bff8ff', a: 0.7 }); sfx('surge', d.pts[0][0], d.pts[0][1], 0.8); }
        for (const [x, z] of d.pts) { fx.ring({ x, z, r0: 0.3, r1: d.r * 1.2, dur: 0.4, cols: C, flash: false }); fx.burst('explosion', x, 0.2, z, { cols: C, scale: 0.75 }); this.themed(x, z, 0.7); fx.light({ x, y: 1, z, col: C[1], i: 4, d: 7, dur: 0.3 }); }
        sfx('explode', d.pts[0][0], d.pts[0][1], 1); g.shake(0.7, d.pts[0][0], d.pts[0][1], false); break;
      case 'charge': {
        sfx('roar', d.x, d.z, 0.8); sfx('dash', d.x, d.z, 1);
        const n = Math.ceil(d.l / 1.2); for (let i = 0; i < n; i++) this.later(d.dur * i / n, () => { const s = i * 1.2; const x = d.x + Math.sin(d.yaw) * s, z = d.z + Math.cos(d.yaw) * s; fx.burst('dust', x, 0, z, { n: 4, scale: 1.4 }); if (el === 'fire') fx.burst('fire', x, 0.2, z, { n: 3 }); else if (el === 'shock') fx.burst('shock', x, 0.6, z, { n: 3 }); else if (el === 'spark') fx.burst('smoke', x, 0.4, z, { n: 2, col: '#d8d0c8' }); else if (el === 'water') this.themed(x, z, 0.3); });
        if (el === 'shock') sfx('zap', d.x, d.z, 1);
        break; }
      case 'chargeend': fx.ring({ x: d.x, z: d.z, r0: 0.5, r1: d.r * 1.2, dur: 0.45, cols: C }); fx.burst('debris', d.x, 0, d.z, { n: 12, scale: 1.3 }); this.themed(d.x, d.z, 0.8); sfx('bslam', d.x, d.z, 1); g.shake(0.9, d.x, d.z, false); break;
      case 'sweep': {
        const m = fx.arc({ x: d.x, y: 0.8, z: d.z, yaw: 0, span: TAU * 0.98, r0: 1.4, r1: d.r, dur: 0.45, cols: C, a: 1.6 });
        m.rotation.y = e ? e.rot : 0;
        if (el === 'void') { if (this.def.look === 'lich') fx.burst('souls', d.x, 1, d.z, { n: 6 }); fx.burst('magic', d.x, 1, d.z, { n: 20, cols: C }); }
        else if (el === 'sand') { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, rr = rand(1.5, d.r); fx.burst('dust', d.x + Math.sin(a) * rr, 0.2, d.z + Math.cos(a) * rr, { n: 2, col: '#d8b070', scale: 1.7 }); } sfx('gust', d.x, d.z, 1); }
        else if (el === 'poison') fx.burst('petals', d.x, 1, d.z, { n: 24, cols: ['#9aff4a', '#3f8a2a', '#c8ff4a'] });
        else this.themed(d.x, d.z, 1.4); fx.burst('dust', d.x, 0, d.z, { n: 16, scale: 1.8 });
        sfx('whirr', d.x, d.z, 1); sfx('heavyslash', d.x, d.z, 1); g.shake(0.8, d.x, d.z, false); break; }
      case 'spit': if (e) { fx.burst('fire', e.x, 2.5, e.z, { n: 12 }); fx.burst('smoke', e.x, 3, e.z, { n: 6 }); } sfx('explode', d.x, d.z, 0.6); break;
      case 'skulls': if (e) { fx.burst('souls', e.x, 2.6, e.z, { n: 5 }); fx.burst('magic', e.x, 2.4, e.z, { n: 14, cols: C }); } sfx('void', d.x, d.z, 0.9); break;
      case 'nova': {     // frost bursts out in a ring, leaving the space next to the giant untouched
        if (el === 'shock') {     // Static Nova: lightning arcs out from the giant into the whole ring
          fx.ring({ x: d.x, z: d.z, r0: d.r0, r1: d.r1 * 1.05, dur: 0.55, cols: C }); fx.ring({ x: d.x, z: d.z, r0: d.r0 * 1.4, r1: d.r1 * 0.9, dur: 0.7, cols: ['#ffffff', '#c8f8ff', '#6ad8ff'], a: 0.7 });
          for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + rand(-0.25, 0.25), rr = rand(d.r0 + 1.5, d.r1); fx.bolt({ x: d.x + Math.sin(a) * d.r0, y: 1.2, z: d.z + Math.cos(a) * d.r0 }, { x: d.x + Math.sin(a) * rr, y: 0.15, z: d.z + Math.cos(a) * rr }, { cols: C, w: 0.22, dur: 0.28 }); fx.burst('shock', d.x + Math.sin(a) * rr, 0.5, d.z + Math.cos(a) * rr, { n: 4 }); }
          fx.light({ x: d.x, y: 2, z: d.z, col: C[1], i: 9, d: 18, dur: 0.5 }); sfx('thunder', d.x, d.z, 1.1); sfx('zap', d.x, d.z, 1); g.shake(1, d.x, d.z, false); g.flash('#e0f4ff', 0.25); break;
        }
        fx.ring({ x: d.x, z: d.z, r0: d.r0, r1: d.r1 * 1.05, dur: 0.6, cols: C }); fx.ring({ x: d.x, z: d.z, r0: d.r0 * 1.4, r1: d.r1 * 0.9, dur: 0.75, cols: ['#ffffff', '#dff8ff', '#8ae8ff'], a: 0.7 });
        for (const rr of [d.r0 + 1.2, (d.r0 + d.r1) / 2 + 0.4, d.r1 - 0.8]) { const pts = [], n = Math.round(rr * 2.1); for (let i = 0; i < n; i++) { const a = i / n * TAU + rr; pts.push([d.x + Math.cos(a) * rr, d.z + Math.sin(a) * rr]); } this.spikes(pts, 1.5 + rr * 0.06, 0.006); }
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, rr = rand(d.r0 + 1, d.r1); fx.burst('ice', d.x + Math.cos(a) * rr, 0.6, d.z + Math.sin(a) * rr, { n: 4, cols: C }); }
        fx.burst('snow', d.x, 1, d.z, { n: 30, scale: 2 }); fx.light({ x: d.x, y: 2, z: d.z, col: C[1], i: 9, d: 18, dur: 0.6 });
        sfx('shatter', d.x, d.z, 1.2); sfx('ice', d.x, d.z, 1); sfx('bslam', d.x, d.z, 0.8); g.shake(1, d.x, d.z, false); g.flash('#bdf1ff', 0.25); break; }
      case 'sink':     // Grave Step: the lich melts into a pool of souls; a dark puddle bubbles where it will come back up
        if (el === 'sand') {     // Sand Dive: it sinks into the sand; the sand churns where it will burst out
          fx.decal({ x: d.x, z: d.z, r: 3, dur: 0.6, col: '#8a6a3a' }); fx.burst('dust', d.x, 0, d.z, { n: 18, col: '#d8b070', scale: 2 }); fx.burst('debris', d.x, 0, d.z, { n: 10, col: '#b08a50' });
          for (let i = 0; i < 6; i++) this.later(i * d.dur / 6, () => { fx.burst('dust', d.tx + rand(-1.4, 1.4), 0, d.tz + rand(-1.4, 1.4), { n: 3, col: '#d8b070', scale: 1.3 }); fx.burst('debris', d.tx + rand(-1, 1), 0, d.tz + rand(-1, 1), { n: 2, col: '#b08a50', scale: 0.8 }); });
          sfx('crack', d.x, d.z, 0.8); sfx('growl', d.x, d.z, 0.7); break;
        }
        if (this.def.look !== 'lich') {     // Rift Step: it steps into a rift and comes out of another one
          fx.decal({ x: d.x, z: d.z, r: 3, dur: 0.6, col: '#5a1a8a' }); fx.burst('magic', d.x, 1, d.z, { n: 22, cols: C }); fx.ring({ x: d.x, z: d.z, r0: 3, r1: 0.4, dur: 0.5, cols: C });
          for (let i = 0; i < 6; i++) this.later(i * d.dur / 6, () => fx.burst('magic', d.tx + rand(-1.2, 1.2), 0.3, d.tz + rand(-1.2, 1.2), { n: 3, cols: C }));
          sfx('rift', d.x, d.z, 0.9); sfx('void', d.x, d.z, 0.8); break;
        }
        fx.decal({ x: d.x, z: d.z, r: 3, dur: 0.6, col: '#5a2a9a' }); fx.burst('souls', d.x, 1.5, d.z, { n: 5 }); fx.burst('smoke', d.x, 0.6, d.z, { n: 10, scale: 1.6 }); fx.burst('magic', d.x, 1, d.z, { n: 16, cols: C });
        for (let i = 0; i < 6; i++) this.later(i * d.dur / 6, () => { fx.burst('souls', d.tx + rand(-1.2, 1.2), 0.2, d.tz + rand(-1.2, 1.2), { n: 1 }); fx.burst('goo', d.tx + rand(-1, 1), 0.2, d.tz + rand(-1, 1), { n: 3, col: '#3a1a5a' }); });
        sfx('void', d.x, d.z, 1); sfx('growl', d.x, d.z, 0.7); break;
      case 'rise2':
        fx.ring({ x: d.x, z: d.z, r0: 0.6, r1: d.r * 1.15, dur: 0.5, cols: C }); fx.dome({ x: d.x, y: 0, z: d.z, r0: 0.5, r1: d.r * 0.75, dur: 0.4, col: C[1], rim: C[0], squash: 0.45 });
        { const pts = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; pts.push([d.x + Math.cos(a) * d.r * 0.7, d.z + Math.sin(a) * d.r * 0.7]); } this.spikes(pts, 1.6); }
        this.themed(d.x, d.z, 1.4); fx.burst('debris', d.x, 0, d.z, { n: 14, scale: 1.4 }); fx.light({ x: d.x, y: 1.5, z: d.z, col: C[1], i: 8, d: 14, dur: 0.5 });
        sfx('bslam', d.x, d.z, 1.1); sfx('roar', d.x, d.z, 0.8); g.shake(1, d.x, d.z, false); break;
      case 'shield':
        this.shield = d.on; this.stunned = !d.on;
        if (d.on) { g.ui.announce('SHIELD UP!', `Kill all ${d.n} minions to break it`, 'boss'); sfx('roar', undefined, undefined, 1); g.shake(0.6, 0, 0, true); if (e) fx.ring({ x: e.x, z: e.z, r0: 1, r1: 9, dur: 0.7, cols: C }); }
        else { this.stopCasts(); g.ui.announce('SHIELD BROKEN!', 'The boss is stunned. Hit it hard!', 'clear'); if (e) { fx.burst('ice', e.x, 2.4, e.z, { n: 30, scale: 2, cols: C }); fx.dome({ x: e.x, y: 1.2, z: e.z, r0: 3, r1: 6, dur: 0.5, col: C[1], rim: C[0] }); } sfx('shatter', undefined, undefined, 1.2); g.shake(0.8, 0, 0, true); this.later(3.5, () => { this.stunned = false; }); }
        break;
      case 'enrage': this.enraged = true; g.ui.announce('ENRAGED!', this.name + ' gets faster and angrier', 'boss'); sfx('roar', undefined, undefined, 1.3); g.flash('#ff2020', 0.35); g.shake(1, 0, 0, true); if (e) fx.ring({ x: e.x, z: e.z, r0: 1, r1: 14, dur: 0.9, cols: ['#ffffff', '#ff4040', '#8a0a0a'] }); break;
      case 'ripple': this.addRipple(d); sfx(el === 'water' ? 'splash' : 'rift', d.x, d.z, 1); g.shake(0.4, d.x, d.z, false); if (e) fx.ring({ x: d.x, z: d.z, r0: 1, r1: 4, dur: 0.4, cols: C }); break;
      case 'pull': {
        const RC = RIFT_COLS[el] || RIFT_COLS.void, r = g.hzfx && g.hzfx.addRift({ x: d.x, z: d.z, R: d.R, dur: d.dur, k: 1.15, vis: 7.5, cols: RC });
        if (r) this.myRifts.push(r);
        fx.ring({ x: d.x, z: d.z, r0: d.R * 0.6, r1: 1, dur: 0.6, cols: C, flash: false }); sfx('vortex', d.x, d.z, 1); if (el === 'water') sfx('surge', d.x, d.z, 0.7);
        if (!this.pullHint) { this.pullHint = true; g.ui.toast(el === 'water' ? 'The whirlpool pulls you in: run out of the red circle!' : 'The black hole pulls you in: run out of the red circle!'); } break; }
      case 'pullboom':
        fx.dome({ x: d.x, y: 0, z: d.z, r0: 0.5, r1: d.r * 0.95, dur: 0.45, col: C[1], rim: C[0], squash: 0.55 }); fx.ring({ x: d.x, z: d.z, r0: 0.6, r1: d.r * 1.25, dur: 0.5, cols: C });
        { const pts = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; pts.push([d.x + Math.cos(a) * d.r * 0.8, d.z + Math.sin(a) * d.r * 0.8]); } this.spikes(pts, 1.6); }
        if (el === 'water') fx.pillar({ x: d.x, z: d.z, r: d.r * 0.5, h: 6.5, dur: 0.75, col: '#1ab0d0', rim: '#bff8ff', a: 0.7 });
        this.themed(d.x, d.z, 1.6); fx.light({ x: d.x, y: 1.5, z: d.z, col: C[1], i: 9, d: 16, dur: 0.5 }); sfx('bslam', d.x, d.z, 1.1); sfx('explode', d.x, d.z, 0.9); g.shake(1.1, d.x, d.z, false); break;
      case 'beam': this.addBeam(d); sfx('beam', d.x, d.z, 1); if (el === 'spark') sfx('hiss', d.x, d.z, 0.8); break;
      case 'castoff': this.stopCasts(); break;
      case 'storm': this.storming = g.time + d.dur; sfx('thunder', d.x, d.z, 0.7); if (e) fx.burst('shock', e.x, 4, e.z, { n: 10, scale: 1.4 }); break;
      case 'bolt':
        fx.bolt({ x: d.x + rand(-1.5, 1.5), y: 16, z: d.z + rand(-1.5, 1.5) }, { x: d.x, y: 0.1, z: d.z }, { cols: C, w: 0.55, dur: 0.3 });
        fx.ring({ x: d.x, z: d.z, r0: 0.3, r1: d.r * 1.2, dur: 0.35, cols: C, flash: false }); fx.disc({ x: d.x, z: d.z, r: d.r, dur: 0.5, col: C[1], a: 0.5 });
        fx.burst('shock', d.x, 0.6, d.z, { n: 10, scale: 1.3 }); fx.burst('sparks', d.x, 0.3, d.z, { n: 12, cols: C });
        sfx('thunder', d.x, d.z, 0.6); sfx('zap', d.x, d.z, 0.9); g.shake(0.35, d.x, d.z, false); break;
      case 'burst':
        fx.ring({ x: d.x, z: d.z, r0: 1, r1: 4.5, dur: 0.35, cols: C, flash: false }); this.themed(d.x, d.z, 0.8);
        sfx(el === 'shock' ? 'zap' : el === 'spark' ? 'clang' : 'void', d.x, d.z, 0.9); break;
      case 'death': this.stopCasts(); this.die(d); break;
    }
  }
  // element look for impacts
  themed(x, z, k) {
    const fx = this.g.fx, el = this.def.elem;
    if (el === 'ice') { fx.burst('ice', x, 0.6, z, { n: Math.round(10 * k), cols: this.cols }); if (this.def.look === 'chill') fx.burst('snow', x, 0.5, z, { n: Math.round(8 * k) }); }
    else if (el === 'void') { fx.burst('magic', x, 0.5, z, { n: Math.round(10 * k), cols: this.cols }); if (this.def.look === 'lich') fx.burst('souls', x, 0.4, z, { n: Math.max(1, Math.round(2 * k)) }); else fx.burst('magic', x, 1, z, { n: Math.round(6 * k), cols: ['#ffffff', '#ff8af0', '#6a1aaa'] }); }
    else if (el === 'water') { fx.burst('magic', x, 0.5, z, { n: Math.round(10 * k), cols: this.cols }); for (let i = 0; i < Math.round(8 * k); i++) fx.spawn({ x: x + rand(-0.8, 0.8), y: rand(0.2, 1), z: z + rand(-0.8, 0.8), vx: rand(-2, 2), vy: rand(2, 5), vz: rand(-2, 2), life: rand(0.5, 0.8), s0: rand(0.12, 0.24), s1: 0.04, col: '#e8ffff', f: PF.bubble, add: false, g: 9 }); }
    else if (el === 'spark') { fx.burst('sparks', x, 0.4, z, { n: Math.round(14 * k), cols: this.cols }); fx.burst('smoke', x, 0.3, z, { n: Math.max(1, Math.round(4 * k)) }); }
    else if (el === 'sand') { fx.burst('dust', x, 0, z, { n: Math.round(8 * k), col: '#d8b070', scale: 1.4 }); fx.burst('debris', x, 0, z, { n: Math.round(6 * k), col: '#b08a50' }); }
    else if (el === 'shock') { fx.burst('shock', x, 0.5, z, { n: Math.round(8 * k), scale: 1.2 }); fx.burst('sparks', x, 0.4, z, { n: Math.round(8 * k), cols: this.cols }); }
    else if (el === 'poison') { fx.burst('poison', x, 0.4, z, { n: Math.round(10 * k) }); fx.burst('petals', x, 0.5, z, { n: Math.round(5 * k), cols: ['#9aff4a', '#3f8a2a', '#6a4a20'] }); }
    else { fx.burst('fire', x, 0.3, z, { n: Math.round(12 * k) }); fx.burst('embers', x, 0.3, z, { n: Math.round(8 * k) }); }
  }
  spikes(pts, h, stagger = 0.015) {
    const el = this.def.elem;
    if (this.def.spike) this.g.fx.spikes({ pts, col: this.def.spike[0], glow: this.def.spike[1], h: h * (el === 'void' ? 0.9 : 1), r: el === 'void' ? 0.22 : 0.34, dur: 1.3, stagger });
    else if (el === 'poison') this.g.fx.spikes({ pts, col: '#4a3220', h: h * 0.9, r: 0.26, dur: 1.2, stagger });
    else this.g.fx.spikes({ pts, col: '#2a1a16', glow: '#ff5a10', h: h * 0.85, r: 0.36, dur: 1.4, stagger });
  }
  // a crystal shard / spore bomb / meteor falling onto its warning circle
  faller(x, z, dur) {
    const fx = this.g.fx, C = this.cols, el = this.def.elem;
    if (el === 'water') {     // geysers: the floor bubbles, then a column of water shoots up (on the hit)
      fx.addFx(new THREE.Object3D(), dur, () => { if (Math.random() < 0.7) fx.spawn({ x: x + rand(-1, 1), y: 0.1, z: z + rand(-1, 1), vy: rand(0.5, 1.8), life: 0.5, s0: 0.2, s1: 0.05, col: '#bff8ff', f: PF.bubble, add: false }); });
      return;
    }
    if (el === 'spark') {     // a hot bomb lobbed from the furnace in a high arc
      const e = this.e, sx = e ? e.x : x, sz = e ? e.z : z, b = fx.orb({ x: sx, y: 3, z: sz, r: 0.45, col: '#ff8a1a', rim: '#fff0b0', dur: dur + 0.05 });
      fx.addFx(new THREE.Object3D(), dur, (q, k) => { b.position.set(lerp(sx, x, k), lerp(3.2, 0.3, k) + 9 * k * (1 - k), lerp(sz, z, k)); if (Math.random() < 0.8) fx.spawn({ x: b.position.x, y: b.position.y, z: b.position.z, vx: rand(-1, 1), vy: rand(0, 1.5), vz: rand(-1, 1), life: 0.3, s0: 0.1, s1: 0.02, col: '#ffd27a', f: PF.spark, st: 0.03 }); });
      return;
    }
    const o = fx.orb({ x: x + 3, y: 14, z: z - 3, r: el === 'fire' ? 0.75 : 0.55, col: el === 'poison' ? '#9aff4a' : C[1], rim: C[0], dur: dur + 0.05 });
    fx.addFx(new THREE.Object3D(), dur, (q, k) => {
      const kk = k * k; o.position.set(x + 3 * (1 - kk), 14 * (1 - kk) + 0.3, z - 3 * (1 - kk));
      fx.spawn({ x: o.position.x, y: o.position.y, z: o.position.z, vx: rand(-0.5, 0.5), vy: rand(0, 1), vz: rand(-0.5, 0.5), life: 0.35, s0: el === 'fire' ? 0.6 : 0.35, s1: 0.05, col: el === 'fire' ? '#ff8a1a' : C[1], add: true });
    });
  }
  // ----- the newer moves: rings with a gap, sweeping beams -----
  addRipple(d) {
    const water = this.def.elem === 'water', c1 = new THREE.Color(water ? '#40d4f4' : '#b44af0'), c2 = new THREE.Color(water ? '#f0ffff' : '#ffe0ff'), rings = [];
    for (const [t0, gap] of d.rings) {
      const U = { c1: { value: c1 }, c2: { value: c2 }, uA: { value: 0 }, uT: { value: 0 } };
      const mat = new THREE.ShaderMaterial({ vertexShader: RING_VS, fragmentShader: RING_FS, uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(ringGeo(), mat); mesh.position.set(d.x, 0, d.z); mesh.frustumCulled = false; mesh.visible = false; fxLayer(mesh); this.g.stage.scene.add(mesh);
      rings.push({ t0, gap, mesh, mat, U });
    }
    this.rips.push({ d, t: 0, rings, water, h: water ? 1.15 : 0.95 });
  }
  addBeam(d) {
    const C = this.cols, list = [];
    for (const y0 of d.yaws) {
      const grp = new THREE.Group(); grp.position.set(d.x, 0, d.z); grp.rotation.y = y0;
      const core = new THREE.Mesh(BEAM_GEO, glowMat(C[0], '#ffffff')), glow = new THREE.Mesh(BEAM_GEO, glowMat(C[1], C[0])), strip = new THREE.Mesh(STRIP_GEO, G(C[1], { add: true }).clone());
      core.position.y = glow.position.y = 1.0; core.scale.set(d.bw * 0.2, d.bw * 0.2, 1); glow.scale.set(d.bw * 0.48, d.bw * 0.48, 1); strip.position.y = 0.07; strip.scale.set(d.bw * 1.1, 1, 1);
      for (const m of [core, glow, strip]) { m.frustumCulled = false; fxLayer(m); grp.add(m); }
      this.g.stage.scene.add(grp); list.push({ y0, grp, core, glow, strip });
    }
    this.beams.push({ d, t: 0, list, lt: 0 });
  }
  updMoves(dt) {
    const g = this.g, fx = g.fx;
    for (let i = this.rips.length - 1; i >= 0; i--) {
      const R = this.rips[i], d = R.d; R.t += dt; let live = false;
      for (const r of R.rings) {
        const rr = (R.t - r.t0) * d.spd;
        if (rr > d.Rmax) { r.mesh.visible = false; continue; }
        live = true; if (rr <= 0.3) continue;
        const gh = Math.min(Math.PI - 0.02, (d.gapW / 2) / rr), a0 = r.gap + gh, span = TAU - 2 * gh, pos = r.mesh.geometry.attributes.position, A = pos.array;
        for (let j = 0; j <= RING_N; j++) { const a = a0 + span * j / RING_N, x = Math.sin(a) * rr, z = Math.cos(a) * rr; A[j * 6] = x; A[j * 6 + 1] = 0.03; A[j * 6 + 2] = z; A[j * 6 + 3] = x; A[j * 6 + 4] = R.h; A[j * 6 + 5] = z; }
        pos.needsUpdate = true; r.mesh.visible = true;
        r.U.uA.value = Math.min(1, (rr - 0.3) / 1.2) * Math.min(1, (d.Rmax - rr) / 1.5); r.U.uT.value = g.time;
        // foam / sparkles along the crest, and a bright mark on both sides of the gap
        for (let k = 0; k < 3; k++) {
          const a = a0 + span * Math.random(), x = d.x + Math.sin(a) * rr, z = d.z + Math.cos(a) * rr;
          if (g.map.sample(x, z) < 0) continue;
          fx.spawn({ x, y: R.h * rand(0.6, 1), z, vx: Math.sin(a) * d.spd * 0.5, vy: rand(0.5, 2), vz: Math.cos(a) * d.spd * 0.5, life: rand(0.3, 0.5), s0: rand(0.14, 0.26), s1: 0.04, col: R.water ? '#effeff' : '#ffc8ff', f: R.water ? (k ? PF.bubble : PF.dot) : PF.star, add: !R.water, drag: 1.5, g: R.water ? 6 : 0 });
        }
        for (const a of [a0, a0 + span]) if (Math.random() < 0.7) fx.spawn({ x: d.x + Math.sin(a) * rr, y: R.h, z: d.z + Math.cos(a) * rr, vy: rand(1, 3), life: 0.35, s0: 0.3, s1: 0.05, col: R.water ? '#ffffff' : '#ffe0ff', f: PF.dot });
      }
      if (!live) { for (const r of R.rings) { r.mesh.removeFromParent(); r.mesh.geometry.dispose(); r.mat.dispose(); } this.rips.splice(i, 1); }
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const B = this.beams[i], d = B.d; B.t += dt; B.lt -= dt;
      const k = B.t < 0.15 ? B.t / 0.15 : B.t > d.dur ? Math.max(0, 1 - (B.t - d.dur) / 0.2) : 1;
      for (const L of B.list) {
        const yy = L.y0 + d.w * Math.min(B.t, d.dur), len = beamLen(g.map, d.x, d.z, yy), sx = Math.sin(yy), cz = Math.cos(yy);
        L.grp.rotation.y = yy; L.core.scale.z = L.glow.scale.z = L.strip.scale.z = len;
        L.core.material.uniforms.alpha.value = 1.2 * k; L.glow.material.uniforms.alpha.value = 0.6 * k * (0.85 + 0.15 * Math.sin(g.time * 30)); L.strip.material.opacity = 0.32 * k;
        L.core.material.uniforms.time.value = L.glow.material.uniforms.time.value = g.time;
        if (k > 0.5) {
          const ex = d.x + sx * len, ez = d.z + cz * len;
          for (let n = 0; n < 2; n++) fx.spawn({ x: ex, y: 1, z: ez, vx: rand(-4, 4) - sx * 3, vy: rand(1, 5), vz: rand(-4, 4) - cz * 3, life: rand(0.25, 0.45), s0: 0.1, s1: 0.02, col: Math.random() < 0.5 ? this.cols[0] : this.cols[1], f: PF.spark, st: 0.04, g: 12 });
          const s = rand(1.5, len); fx.spawn({ x: d.x + sx * s, y: rand(0.8, 1.2), z: d.z + cz * s, vx: rand(-0.6, 0.6), vy: rand(0.4, 1.4), vz: rand(-0.6, 0.6), life: 0.5, s0: 0.16, s1: 0.03, col: this.cols[1], f: PF.dot });
          if (B.lt <= 0) fx.light({ x: d.x + sx * len * 0.5, y: 1.2, z: d.z + cz * len * 0.5, col: this.cols[1], i: 4, d: len * 0.7, dur: 0.14 });
        }
      }
      if (B.lt <= 0) B.lt = 0.12;
      if (B.t > d.dur + 0.25) { for (const L of B.list) { L.grp.removeFromParent(); L.core.material.dispose(); L.glow.material.dispose(); L.strip.material.dispose(); } this.beams.splice(i, 1); }
    }
  }
  // the boss was stunned or killed mid-move: beams and its whirlpool fade right away (rings already rolling keep going)
  stopCasts() {
    for (const B of this.beams) B.d.dur = Math.min(B.d.dur, B.t);
    for (const r of this.myRifts) r.d.dur = Math.min(r.d.dur, r.t);
    this.myRifts.length = 0;
  }
  clearMoves() {
    for (const R of this.rips) for (const r of R.rings) { r.mesh.removeFromParent(); r.mesh.geometry.dispose(); r.mat.dispose(); }
    for (const B of this.beams) for (const L of B.list) { L.grp.removeFromParent(); L.core.material.dispose(); L.glow.material.dispose(); L.strip.material.dispose(); }
    this.rips.length = this.beams.length = 0; this.stopCasts();
  }
  die(d) {
    const g = this.g, fx = g.fx, C = this.cols;
    this.dead = true; this.shield = false; this.stunned = false; this.deathT = 0; this.dx = d.x; this.dz = d.z;
    this.dyaw = Math.atan2(g.stage.cam.position.x - d.x, g.stage.cam.position.z - d.z);
    g.slowK = 0.3; g.slowT = this.wave && !this.final ? 1.6 : 2.4; g.flash('#ffffff', 0.8); g.shake(1.4, d.x, d.z, false);
    g.sfx('ultboom', d.x, d.z, 1.2); g.sfx('roar', d.x, d.z, 1.2);
    if (this.story) g.ui.announce('VICTORY!', 'The Void Pod is broken. The peas are free!', 'win');
    else if (this.final) g.ui.announce('VICTORY!', `You beat all ${RUSH_N} bosses!`, 'win');
    else if (this.rush) g.ui.announce('BOSS DEFEATED!', `${this.lvl} of ${RUSH_N} down · ${RUSH_N - this.lvl} to go`, 'win');
    else if (this.wave) g.ui.announce('BOSS DEFEATED!', this.name + ' is down · the waves go on', 'win');
    else g.ui.announce('VICTORY!', this.name + ' is defeated', 'win');
    for (let i = 0; i < 9; i++) this.later(0.15 + i * 0.22, () => {
      const x = d.x + rand(-2.4, 2.4), z = d.z + rand(-2.4, 2.4), y = rand(0.8, 3.5);
      fx.burst('explosion', x, y, z, { cols: C, scale: 1.2 }); fx.burst('goo', x, y, z, { n: 12, scale: 1.4 }); this.themed(x, z, 0.6);
      fx.light({ x, y, z, col: C[1], i: 8, d: 12, dur: 0.4 }); g.sfx('explode', x, z, 0.8); g.shake(0.6, x, z, false);
    });
    this.later(2.2, () => {
      fx.dome({ x: d.x, y: 0.5, z: d.z, r0: 1, r1: 9, dur: 0.8, col: C[1], rim: C[0], squash: 0.8 }); fx.ring({ x: d.x, z: d.z, r0: 1, r1: 16, dur: 1, cols: C });
      fx.burst('coins', d.x, 2, d.z, { n: 40, scale: 1.6 }); fx.burst('goo', d.x, 1.5, d.z, { n: 40, scale: 2 }); this.themed(d.x, d.z, 2.5);
      g.flash(C[0], 0.9); g.stage.post.fx.impact = 1; setTimeout(() => { g.stage.post.fx.impact = 0; }, 70);
      g.sfx('ultboom', d.x, d.z, 1.4); g.sfx('win', d.x, d.z, 0.8); g.shake(1.4, d.x, d.z, false);
      // the armour flies off
      for (const m of this.parts) { const wp = new THREE.Vector3(); m.getWorldPosition(wp); fx.burst('debris', wp.x, wp.y, wp.z, { n: 3, scale: 1.4 }); }
      this.body.visible = false;
    });
  }
  dispose() { this.clearMoves(); const A = this.g.stage.anchors, i = A.indexOf(this.lightA); if (i >= 0) A.splice(i, 1); this.grp.removeFromParent(); this.shMesh.geometry.dispose(); this.shMat.dispose(); if (this.g.stage.cineCam === this.cc) this.g.stage.cineCam = null; }
}
