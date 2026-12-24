import os
os.chdir('/home/user/b10games.github.io/games/time-tree')
def patch(p, pairs):
    s = open(p).read()
    for a, b in pairs:
        assert s.count(a) == 1, (p, a[:80], s.count(a))
        s = s.replace(a, b)
    open(p, 'w').write(s)
    print('patched', p)

# ---------- main.js: Neon City gets its own systems ----------
patch('js/main.js', [
    ("import { skySystems } from './game/sky_systems.js';\n",
     "import { skySystems } from './game/sky_systems.js';\nimport { citySystems } from './game/city_systems.js';\n"),
    ("e.sys = id === 'sky' ? skySystems(this, e) : noSystems();",
     "e.sys = id === 'sky' ? skySystems(this, e) : id === 'city' ? citySystems(this, e) : noSystems();"),
])

# ---------- the health rule in one place ----------
patch('js/game/restore.js', [
    ("import { CAMPS } from '../world/forest_world.js';\n",
     "import { CAMPS } from '../world/forest_world.js';\nimport { applyStrength } from './strength.js';\n"),
    ("""  // more health for every woken shrine
  applyStrength() {
    const Pl = this.app.player; if (!Pl) return;
    const max = 100 + this.count() * 10, was = Pl.maxHp; Pl.maxHp = max; if (max > was) Pl.hp += max - was; Pl.hp = Math.min(Pl.hp, max);
  }""", """  // more health for every woken shrine (and every harp singing and relay lit in the other ages)
  applyStrength() { applyStrength(this.app); }"""),
])
patch('js/game/harps.js', [
    ("import * as T from '../world/sky_terrain.js';\n",
     "import * as T from '../world/sky_terrain.js';\nimport { applyStrength } from './strength.js';\n"),
    ("""  // health: +10 for every Root Shrine woken in the forest and every harp singing here
  applyStrength() {
    const Pl = this.app.player; if (!Pl) return;
    const shrines = Object.keys(this.prog.healed || {}).filter(k => ['glade', 'hollow', 'whisper', 'arena', 'fen', 'tree', 'amber', 'lake', 'ruins'].includes(k)).length;
    const max = 100 + (shrines + this.count()) * 10, was = Pl.maxHp; Pl.maxHp = max; if (max > was) Pl.hp += max - was; Pl.hp = Math.min(Pl.hp, max);
  }""", """  // health: +10 for every Root Shrine woken in the forest, every harp singing here and every relay lit in Neon City
  applyStrength() { applyStrength(this.app); }"""),
])

# ---------- city_world.js: the relays, safe spots for the machines, the map's count ----------
patch('js/world/city_world.js', [
    ("import { buildPlaza } from './city_plaza.js';\n",
     "import { buildPlaza } from './city_plaza.js';\nimport { buildRelays, RELAY_IDS } from './city_relays.js';\n"),
    ("""    this.lifts = buildLifts(scene, this.city.plan, [this.station.lift]);
    await frame();""", """    this.lifts = buildLifts(scene, this.city.plan, [this.station.lift]);
    // a Heartline Relay in every district (before the park is planted, so its trees keep away)
    this.relays = buildRelays(this, ZONES);
    await frame();"""),
    ("""  healStat() { const n = ZONE_IDS.filter(id => this.isHealed(id)).length; return { label: 'Heartline relays lit', text: `${n} / ${ZONE_IDS.length}`, carry: 'Viridian Cells carried', n: this.app.prog.items.cell || 0 }; }""",
     """  healStat() { const R = this.app.prog.relays || {}, n = RELAY_IDS.filter(id => R[id]).length; return { label: 'Heartline Relays lit', text: `${n} / ${RELAY_IDS.length}`, carry: 'Viridian Cells carried', n: this.app.prog.items.cell || 0 }; }"""),
    ("""  // inside a building? (for the camera: it slides in front of walls)""",
     """  // can a machine (or anyone) stand here: on the ground, not in a wall, a kiosk or a lamp post
  isSafe(x, z) {
    const gy = T.height(x, z);
    if (T.waterAt(x, z) > gy - 0.3 || T.coastE(x, z) > 0.98) return false;
    const L = this.cols.near(x, z, this._q || (this._q = []));
    for (const c of L) if (!c.bridge && !c.shelf && c.y1 > gy + 0.3 && c.y0 < gy + 2 && this.cols.over(c, x, z, 0.8)) return false;
    return true;
  }
  // inside a building? (for the camera: it slides in front of walls)"""),
])

# ---------- items ----------
patch('js/game/items.js', [
    ("""  // seeds and sky relics
""", """  // what the city's machines leave behind
  circuit: { name: 'Glitched Circuit', cat: 'neon', icon: 'chip', color: '#7dffb0', desc: 'A circuit board from a Glitch Drone. The Gloom has scrawled violet lines over its tracks, but the chips still work.' },
  scrap: { name: 'Scrap Plating', cat: 'neon', icon: 'scrap', color: '#c8ccd8', desc: 'A bent plate of a Scrap Hound\\'s armour. Light, and tougher than steel.' },
  holoshard: { name: 'Holo Shard', cat: 'neon', icon: 'pixel', color: '#8ff0ff', desc: 'A cube of frozen light left when a Holo-Wisp burst. It shows a different picture from every side.' },
  cell: { name: 'Viridian Cell', cat: 'neon', icon: 'cell', color: '#7dffb0', desc: 'A spark of the Time Tree\\'s green light in a cell of glass, made at Kade Labs. Plug it into a dead Heartline Relay to bring a district\\'s light back.' },
  // seeds and sky relics
"""),
])

# ---------- the journal: bag pictures, the city's map legend and relay markers ----------
patch('js/ui/journal.js', [
    ("""  sword: ICON.sword,
""", """  sword: ICON.sword,
  chip: G('<rect x="7" y="7" width="18" height="18" rx="2" fill="#1f4a3a" stroke="#0a2018" stroke-width="1.6"/><rect x="12" y="12" width="8" height="8" fill="#3a3a48" stroke="#7dffb0" stroke-width="1.2"/><path d="M10 4 L 10 7 M16 4 L 16 7 M22 4 L 22 7 M10 25 L 10 28 M16 25 L 16 28 M22 25 L 22 28 M4 10 L 7 10 M4 16 L 7 16 M4 22 L 7 22 M25 10 L 28 10 M25 16 L 28 16 M25 22 L 28 22" stroke="#c8ccd8" stroke-width="1.6"/><path d="M9 20 L 12 17 M20 9 L 23 12" stroke="#b46bff" stroke-width="1.2"/>'),
  scrap: G('<path d="M5 10 L 22 5 L 27 17 L 19 27 L 6 22 Z" fill="#c8ccd8" stroke="#4a4e5e" stroke-width="1.6"/><path d="M9 12 L 20 9 M10 18 L 22 15 M12 23 L 19 21" stroke="#8a90a8" stroke-width="1.3"/><circle cx="9" cy="12" r="1.2" fill="#4a4e5e"/><circle cx="22" cy="20" r="1.2" fill="#4a4e5e"/>'),
  pixel: G('<path d="M16 4 L 27 10 L 27 22 L 16 28 L 5 22 L 5 10 Z" fill="#8ff0ff" fill-opacity=".55" stroke="#2a6aff" stroke-width="1.6"/><path d="M16 4 L 16 16 M5 10 L 16 16 L 27 10" stroke="#e0fbff" stroke-width="1.2"/><rect x="9" y="17" width="3" height="3" fill="#ff7ab8"/><rect x="20" y="13" width="3" height="3" fill="#fff"/>'),
  cell: G('<rect x="11" y="6" width="10" height="20" rx="4" fill="#7dffb0" fill-opacity=".6" stroke="#1a6a44" stroke-width="1.6"/><rect x="10" y="3.5" width="12" height="4" rx="1.5" fill="#dfe4f0" stroke="#4a4e5e" stroke-width="1.2"/><rect x="10" y="24.5" width="12" height="4" rx="1.5" fill="#dfe4f0" stroke="#4a4e5e" stroke-width="1.2"/><path d="M16 10 L 14 16 L 18 16 L 16 22" stroke="#fff" stroke-width="1.6" fill="none"/>'),
"""),
    ("""        : E.id === 'city' ? [['hero', 'Sprig'], ['quest', 'Quest'], ['portal', 'The Green Door'], ['lift', 'Grav-lift (up to a roof)'], ['train', 'Maglev station'], ['lab', 'Kade Labs'], ['pin', 'Your pin']]""",
     """        : E.id === 'city' ? [['hero', 'Sprig'], ['quest', 'Quest'], ['portal', 'The Green Door'], ['relayOn', 'Lit relay (travel)'], ['relay', 'Dead Heartline Relay'], ['camp', 'Glitched machines'], ['lift', 'Grav-lift (up to a roof)'], ['pin', 'Your pin']]"""),
    ("""      out.push({ kind: 'camp', x: c.x, z: c.z, r: 8, name: 'Gloom creatures', sub: 'A camp of ' + c.list.map(([k, n]) => n + ' ' + k + (n > 1 ? 's' : '')).join(', ') });""",
     """      const KN = { drone: 'Glitch Drone', hound: 'Scrap Hound', holo: 'Holo-Wisp', sentinel: 'Sentinel' };
      out.push({ kind: 'camp', x: c.x, z: c.z, r: 8, name: E.id === 'city' ? 'Glitched machines' : 'Gloom creatures', sub: (E.id === 'city' ? 'A pack of ' : 'A camp of ') + c.list.map(([k, n]) => n + ' ' + (KN[k] || k) + (n > 1 ? 's' : '')).join(', ') });"""),
    ("""harpOn: ['#fff2b0', '#7a5410'], """, """harpOn: ['#fff2b0', '#7a5410'], relay: ['#e4dcff', '#3a2a6a'], relayOn: ['#c8ffe0', '#0c6a3c'], """),
    ("""      else if (kind === 'nest') {""", """      else if (kind === 'relay' || kind === 'relayOn') { ctx.fillRect(-s * 0.07, -s * 0.42, s * 0.14, s * 0.84); ctx.fillRect(-s * 0.32, s * 0.36, s * 0.64, s * 0.12); ctx.lineWidth = Math.max(1, s * 0.1); for (const y of [-0.22, 0.02, 0.24]) { ctx.beginPath(); ctx.ellipse(0, y * s, s * 0.26, s * 0.08, 0, 0, TAU); ctx.stroke(); } ctx.beginPath(); ctx.arc(0, -s * 0.48, s * 0.13, 0, TAU); ctx.fillStyle = kind === 'relayOn' ? '#3dff8a' : '#a24bff'; ctx.fill(); }
      else if (kind === 'nest') {"""),
    ("""      if (o.sealed && (kind === 'harp')) {""", """      if (o.sealed && (kind === 'harp' || kind === 'relay')) {"""),
])

# ---------- sounds ----------
patch('js/audio/kitchen.js', [
    ("""// a flute: a pure tone with breath and a little vibrato that grows""",
     """// ---------- Neon City's machines and relays ----------
const crush = (x, q) => { for (let i = 0; i < x.length; i++) x[i] = Math.round(x[i] * q) / q; return x; };
Object.assign(S, {
  // a targeting lock: two quick beeps, then a tone that climbs
  lockOn: (r) => { const d = 0.8, out = buf(d); [0, 0.1].forEach((at, i) => add(out, mul(osc(0.07, 1700 + i * 450, 'square'), ahr(0.003, 0.045, 0.02)), at, 0.24)); add(out, mul(osc(0.52, glide(2100, 3000, 0.45), 'square'), ahr(0.01, 0.42, 0.06)), 0.22, 0.16); return lp(out, 6000); },
  // the beam sweeping the street: a falling buzz with a shimmer and a hiss
  laser: (r) => { const d = 0.85; return mix(d, [[mul(lp(saws(d, glide(1500, 230, 0.6), r, 3, 0.02), 4200), ahr(0.004, 0.45, 0.28)), 0, 0.55], [mul(osc(d, t => 950 + 520 * Math.sin(TAU * 40 * t)), ahr(0.004, 0.4, 0.3)), 0, 0.32], [mul(hp(noise(d, r), 4200), ahr(0.003, 0.5, 0.2)), 0, 0.16]]); },
  // a robot dog's growl: a low square buzz that stutters, with a servo whining over it
  mgrowl: (r) => { const d = 0.75; return drive(mix(d, [[mul(lp(saws(d, glide(88, 60, 0.6), r, 3, 0.03, { type: 'square' }), 900), t => ahd(0.03, 0.3, 0.3)(t) * (0.5 + 0.5 * Math.abs(Math.sin(TAU * 27 * t)))), 0, 1], [mul(osc(d, glide(620, 940, 0.6), 'saw'), ahd(0.05, 0.25, 0.25)), 0, 0.1]]), 2); },
  // a Holo-Wisp skipping through space: a crushed chirp
  blink: (r) => { const d = 0.35, c = crush(mul(osc(d, glide(380, 2500, 0.12), 'square'), ahr(0.002, 0.08, 0.15)), 5); return mix(d, [[lp(c, 5200), 0, 0.5], [mul(hp(noise(d, r), 6000), ad(0.001, 0.05)), 0, 0.2]]); },
  // its burst: noise held in ever longer steps, so it breaks into blocks of sound, over a thump
  pixelBurst: (r) => { const d = 0.9, n = noise(d, r), out = buf(d); let hold = 0, k = 0; for (let i = 0; i < out.length; i++) { const t = i / SR; if (k-- <= 0) { hold = n[i]; k = Math.round(3 + t * 70); } out[i] = hold * Math.exp(-t * 5.5); } return mix(d, [[lp(out, 7000), 0, 0.7], [thump(d, 160, 48, 0.3), 0, 0.6], [mul(osc(d, glide(1300, 140, 0.5), 'square'), ad(0.002, 0.3)), 0, 0.12]]); },
  // a stutter of little digital blips
  glitch: (r) => { const d = 0.5, out = buf(d); for (let i = 0; i < 7; i++) add(out, mul(osc(0.05, 220 + r() * 3200, 'square'), ahr(0.001, 0.018 + r() * 0.02, 0.005)), i * 0.05 + r() * 0.03, 0.28); return lp(out, 6500); },
  // a servo straining (the Sentinel raising its fists, a hound coiling to pounce)
  servo: (r) => { const d = 0.9, P = pts([[0, 300], [0.35, 900], [0.6, 820], [0.9, 520]], true), env = ahr(0.03, 0.6, 0.25); return mix(d, [[mul(osc(d, P, 'saw'), env), 0, 0.22], [mul(bp(noise(d, r), pts([[0, 900], [0.4, 2600], [0.9, 1200]], true), 4), env), 0, 0.5], [mul(osc(d, 55, 'square'), ahr(0.05, 0.5, 0.3)), 0, 0.1]]); },
  // a machine powering down: a whine falling away, sparks, and the clank of it hitting the street
  robotDown: (r) => { const d = 1.6; return mix(d, [[mul(osc(1.3, glide(1300, 70, 1.1, 0.6), 'saw'), ahr(0.01, 0.8, 0.4)), 0, 0.2], [mul(bp(crackle(1.2, r, t => Math.max(10, 220 - t * 160), { len: 0.002 }), 3000, 0.8), ad(0.01, 0.8)), 0, 0.5], [modes(1.0, 420 + r() * 60, [[1, 0.6, 0.5], [2.6, 0.35, 0.3], [5.1, 0.2, 0.2]]), 0.55, 0.6], [thump(0.6, 110, 45, 0.3), 0.55, 0.7]]); },
  // a blade striking metal
  clank: (r) => mix(0.5, [[modes(0.5, 700 + r() * 300, [[1, 0.5, 0.25], [2.76, 0.35, 0.18], [5.4, 0.2, 0.1]]), 0, 0.8], [mul(hp(noise(0.5, r), 2500), ad(0.0005, 0.02)), 0, 0.6], [thump(0.3, 180, 90, 0.08), 0, 0.5]]),
  // a machine has seen Sprig: a two-tone alarm
  alert: (r) => { const d = 0.45, out = buf(d); [[0, 1500], [0.13, 2000]].forEach(([at, f]) => add(out, mul(osc(0.12, f, 'square'), ahr(0.004, 0.08, 0.03)), at, 0.2)); return lp(out, 5000); },
  // a Viridian Cell held up: a hum that rises, sparkles round it
  cellStart: (r) => { const d = 1.6; return mix(d, [[mul(saws(d, midi(57), r, 3, 0.01), t => swell(1.2, 0.5)(t) * 0.25), 0, 1], [twinkle(r, d, 8, 3000, 7000, 0.7), 0.3, 0.25], [mul(osc(d, glide(220, 440, 1.4)), swell(1.2, 0.4)), 0, 0.3]]); },
  // the cell clicks into the socket and the charge runs up
  cellSet: (r) => { const d = 1.4; return mix(d, [[modes(0.4, 2200, [[1, 0.5, 0.08], [2.4, 0.3, 0.05]]), 0, 0.6], [thump(0.4, 220, 90, 0.1), 0, 0.6], [mul(osc(1.2, glide(200, 1600, 0.9), 'saw'), swell(0.9, 0.25)), 0.05, 0.1], [mul(bp(noise(1.2, r), glide(600, 4000, 0.9), 2), swell(0.9, 0.25)), 0.05, 0.3]]); },
  // a ring of the relay lighting: a bright synth note
  relayRing: (r) => { const d = 1.2; return mix(d, [[mul(lp(saws(d, midi(69), r, 3, 0.008), pts([[0, 6000], [0.15, 2400], [1.2, 900]], true)), ad(0.004, 0.9)), 0, 0.6], [bell(d, midi(81), 0.8), 0, 0.25], [mul(hp(noise(0.2, r), 5000), ad(0.001, 0.04)), 0, 0.2]]); },
  // the relay wakes: a rush of air up into a boom and a wide bright chord
  relayOn: (r) => { const d = 4.2, ch = [45, 52, 57, 61, 64].map(m => [mul(saws(3, midi(m), r, 4, 0.012), ahr(0.02, 1.2, 1.6)), 1.15, 0.16]); return mix(d, [[whoosh(r, 1.4, [[0, 200], [1.2, 3000], [1.4, 1800]], 1.2, swell(1.2, 0.3)), 0, 0.6], [thump(2, 70, 32, 1.2), 1.15, 1], ...ch, [arp([69, 73, 76, 81, 85, 88], 0.07, 2.8, 1.4, 0.35), 1.2, 0.8], [twinkle(r, 2.6, 18, 2500, 8000, 1.2), 1.2, 0.3]]); },
  // all eight lit: three chords climbing and a shower of bells
  cityLit: (r) => { const d = 6.5, out = buf(d); [[45, 52, 57, 61, 64], [50, 57, 62, 66, 69], [52, 59, 64, 68, 71]].forEach((c, k) => c.forEach(m => add(out, mul(saws(2.6, midi(m), r, 3, 0.01), ahr(0.08, 1.4, 1.0)), k * 1.9, 0.11))); add(out, arp([81, 85, 88, 93, 97], 0.09, 3, 1.6, 0.35), 3.8, 0.8); add(out, thump(2, 60, 30, 1.4), 0, 0.8); return lp(out, 7000); }
});
// a flute: a pure tone with breath and a little vibrato that grows"""),
    ("const VERSIONS = { i_arp: 2,", "const VERSIONS = { lockOn: 2, laser: 3, mgrowl: 2, blink: 2, pixelBurst: 2, glitch: 3, servo: 2, robotDown: 2, clank: 4, alert: 2, cellStart: 1, cellSet: 1, relayRing: 2, relayOn: 1, cityLit: 1, i_arp: 2,"),
])
patch('js/audio/audio.js', [
    ("""const MIX = {
  carPass: 0.4,""", """const MIX = {
  carPass: 0.4, lockOn: 0.3, laser: 0.5, mgrowl: 0.5, blink: 0.3, pixelBurst: 0.6, glitch: 0.28, servo: 0.34, robotDown: 0.55, clank: 0.46, alert: 0.28,
  cellStart: 0.5, cellSet: 0.6, relayRing: 0.42, relayOn: 0.85, cityLit: 0.9,"""),
    ("""const WET = { restore: 0.5,""", """const WET = { relayOn: 0.45, cityLit: 0.55, relayRing: 0.4, cellSet: 0.35, cellStart: 0.35, robotDown: 0.3, laser: 0.2, restore: 0.5,"""),
    ("""const JIT = { carPass: 2,""", """const JIT = { laser: 1, clank: 1.2, glitch: 2, blink: 1.5, alert: 0.5, mgrowl: 1, robotDown: 1, carPass: 2,"""),
    ("""const CAP = { step: 2,""", """const CAP = { clank: 3, glitch: 2, laser: 2, alert: 2, step: 2,"""),
    ("""const DUCK = { harpSing: [0.3, 4.2],""", """const DUCK = { relayOn: [0.3, 4], cityLit: [0.2, 6.5], cellSet: [0.6, 1.2], harpSing: [0.3, 4.2],"""),
    ("""    on('hit', e => { play(e.crit ? 'crit' : 'hit', { vol: e.big ? 1.15 : 1 }); });""",
     """    const ROBOT = { drone: 1, hound: 1, holo: 1, sentinel: 1 };
    on('hit', e => { play(e.crit ? 'crit' : 'hit', { vol: e.big ? 1.15 : 1 }); if (ROBOT[e.kind]) play('clank', { vol: e.big ? 1.1 : 0.85 }); });"""),
    ("""    on('aggro', e => { if (e.pos) play('chitter', { at: e.pos }); }); on('pounce', e => { if (e.pos) play('snarl', { at: e.pos, pitch: 4, vol: 0.8 }); });""",
     """    on('aggro', e => { if (e.pos) play(ROBOT[e.kind] ? 'alert' : 'chitter', { at: e.pos }); }); on('pounce', e => { if (e.pos) play(ROBOT[e.kind] ? 'servo' : 'snarl', { at: e.pos, pitch: 4, vol: 0.8 }); });"""),
    ("""    on('eat', () => play('drink', { pitch: -3 }));""",
     """    on('eat', () => play('drink', { pitch: -3 }));
    // Neon City: the machines, the Viridian Cells and the relays
    on('lockOn', e => play('lockOn', { at: at(e) })); on('laser', e => play('laser', { at: at(e) }));
    on('growl', e => play(ROBOT[e.kind] ? 'mgrowl' : 'growl', { at: at(e) })); on('blink', e => play('blink', { at: at(e) }));
    on('pixelBurst', e => play('pixelBurst', { at: at(e) })); on('glitch', e => play('glitch', { at: at(e) }));
    on('servo', e => play('servo', { at: at(e) })); on('robotDown', e => play('robotDown', { at: at(e) }));
    on('cellStart', () => play('cellStart')); on('cellSet', () => play('cellSet'));
    on('relayRing', e => play('relayRing', { pitch: [0, 3, 7, 10, 12, 15][(e.i || 0) % 6] - 3 }));
    on('relayOn', () => play('relayOn')); on('cityLit', () => play('cityLit', { delay: 0.4 }));"""),
])
