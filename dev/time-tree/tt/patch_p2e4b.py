# P2e-4b: AEGIS, the boss of Neon City, hooked into the game: the main quest, its words, its sounds, its music,
# the item it gives (the Gravity Core), the docs. Run from games/time-tree.
import re
def patch(p, pairs):
    s = open(p).read()
    for old, new in pairs:
        assert s.count(old) == 1, (p, s.count(old), old[:80])
        s = s.replace(old, new)
    open(p, 'w').write(s)

# ---------- city_systems.js: AEGIS takes the boss slot ----------
patch('js/game/city_systems.js', [
    ("import { NoCritters, NoBoss } from './stubs.js';", "import { NoCritters } from './stubs.js';\nimport { Aegis } from '../actors/aegis.js';"),
    ("boss: new NoBoss(),", "boss: new Aegis(app, era),"),
])

# ---------- city_talk.js: the words and the quest ----------
patch('js/game/city_talk.js', [
    ("  zippy: { name: 'Zippy', color: '#ffc87a' }",
     "  zippy: { name: 'Zippy', color: '#ffc87a' },\n  aegis: { name: 'AEGIS', title: 'Guardian of Neon City', color: '#8ff0ff' }"),
    # Vesper, after AEGIS is freed
    ("  ves_idle: {",
     """  ves_a0: { t: `You fought AEGIS? And you're in one piece? Byte, check Sprig for dents. ...No dents. Marvellous.`, n: 'ves_a1' },
  ves_a1: { s: 'me', t: `The Gloom is gone from it. And it showed me something: the Dark King, a hundred years ago, stepping out of the Time Tree.`, n: 'ves_a2' },
  ves_a2: { t: `Out of the Tree? Then he isn't only in your time, Sprig. He walks through time the way you do. Through the Tree's own doors.`, n: 'ves_a3' },
  ves_a3: { t: `"If time stops, nothing ever has to end." ...That isn't what a villain says. That's what someone says when they're frightened.`, n: 'ves_a4' },
  ves_a4: { t: `And he looked up at the sky, you said? Then whatever he's afraid of began a very long time ago. Somewhere above the clouds. Year zero, maybe. The very first days.`, n: 'ves_a5' },
  ves_a5: { t: `Go and find out, Sprig. And take care of that gravity core. Rook will cry when he sees it. Happy crying.`, do: g => Q(g).advance('aegis', 'vesper') },
  ves_idle: {"""),
    # AEGIS's own words
    ("  // ---------- Zippy ----------",
     """  // ---------- AEGIS ----------
  aegis_0: { s: 'aegis', t: `...SYSTEMS... CLEAR. The violet is gone. I can see my city again. All of it. Green.`, n: 'aegis_1' },
  aegis_1: { s: 'aegis', t: `You are the small green one who walked onto my field. I struck at you. I am sorry. The Gloom was in my core, and it wanted only one thing: to keep everyone out.`, n: 'aegis_2' },
  aegis_2: { s: 'aegis', t: `For a hundred years I slept under this field. Not because my makers wished it. Because *he* did. My eye recorded him. Look.`, n: 'aegis_3', do: g => g.boss && g.boss.memory && g.boss.memory(true) },
  aegis_3: { s: 'aegis', t: `He stepped out of the Time Tree itself, through a door of green light. A crown of thorns. A black book. In his hands, something that beat like a heart.`, n: 'aegis_4' },
  aegis_4: { s: 'aegis', t: `I raised my shield and asked his name. He did not answer me. He spoke to the Tree instead. I kept his words:`, n: 'aegis_5' },
  aegis_5: { s: 'aegis', t: `*"Forgive me. I will keep you safe. If time stops, nothing ever has to end."*`, n: 'aegis_6' },
  aegis_6: { s: 'aegis', t: `Then he opened his book and read one word, and I slept. Before my eye closed, he looked up. Not at my city. At the sky. As if something were waiting for him above the clouds.`,
    c: [{ t: 'The Dark King...', n: 'aegis_7a' }, { t: 'Orin?', n: 'aegis_7b', if: g => !!g.prog.flags.sableVision || !!g.prog.flags.metOrin }] },
  aegis_7a: { s: 'aegis', t: `That is what your people call him? It suits his crown. It does not suit his voice. His voice was... sad.`, n: 'aegis_8' },
  aegis_7b: { s: 'aegis', t: `A name. My records have no Orin. But you said it the way one says the name of a friend. Be careful, small one.`, n: 'aegis_8' },
  aegis_8: { s: 'aegis', t: `My makers built me to keep this city safe. I failed them once. I will not fail again. Take this: my spare *gravity core*. It is what keeps me floating.`, n: 'aegis_9',
    do: g => { g.boss && g.boss.memory && g.boss.memory(false); if (!g.prog.flags.gravcore) { g.prog.flags.gravcore = 1; g.prog.items.gravcore = (g.prog.items.gravcore || 0) + 1; g.hud.item('gravcore', 1); g.bus.emit('pickup'); } } },
  aegis_9: { s: 'aegis', t: `A mechanic could make something wonderful with it. Go well, Keeper. While I stand, no machine will trouble this field again.`, do: g => { g.prog.flags.aegisMemory = 1; Q(g).advance('aegis', 'listen'); } },
  aegis_idle: { s: 'aegis', t: g => [`All districts: green. All machines: calm. I check every hour. I like checking.`, `The children play on my field again. They climb on my skirt. I allow it.`, `Your board is a good use for my core. Rook is a good mechanic. He talks to the bolts.`][Math.floor(g.t / 9) % 3] },
  // ---------- Zippy ----------"""),
    ("  vesper: g => { const q = Q(g); if (q.state('cells') === -1 && q.state('neon') === 'done') q.start('cells');",
     "  vesper: g => { const q = Q(g); if (q.state('cells') === -1 && q.state('neon') === 'done') q.start('cells'); if (q.on('aegis', 'vesper')) return 'ves_a0';"),
    ("  zippy: () => 'zip_0',\n", "  zippy: () => 'zip_0',\n  aegis: g => g.prog.flags.aegisMemory ? 'aegis_idle' : 'aegis_0',\n"),
    ("    ], reward: { amber: 200, items: { noodles: 3, dew: 2 } }, next: null },",
     """    ], reward: { amber: 200, items: { noodles: 3, dew: 2 } }, next: 'aegis' },
  aegis: { kind: 'main', era: 'city', title: 'The Guardian of Neon City', desc: 'AEGIS, the city\\'s old guardian machine, woke under the field of Antler Stadium when the last relay was lit. Its eye burns violet: the Gloom is inside it.',
    steps: [
      { id: 'free', text: 'Free *AEGIS* from the Gloom in *Antler Stadium*', where: g => g.era.stadium ? [g.era.stadium.x, g.era.stadium.z, 30] : null, check: g => !!g.prog.flags.aegis },
      { id: 'listen', text: 'Talk to *AEGIS*', where: g => g.boss && g.boss.pos && g.prog.flags.aegis ? [g.boss.pos.x, g.boss.pos.z, 9.5] : null, check: g => !!g.prog.flags.aegisMemory },
      { id: 'vesper', text: 'Tell *Vesper* what AEGIS saw', where: npc('vesper') }
    ], reward: { amber: 300, items: { dew: 3, noodles: 2 } }, next: null },"""),
])

# ---------- talking to AEGIS once it is free: it stands on the field ----------
# (handled in city_people.js: a CityThing-like talker for the boss)
patch('js/game/city_people.js', [
    ("class ByteCrew {", """// AEGIS, once freed, stands on the field of Antler Stadium: Sprig can talk to it
class AegisTalk {
  constructor(app) { this.app = app; this.people = []; }
  update() {}
  boss() { const B = this.app.boss; return B && B.kind === 'boss' && B.name === 'AEGIS' && B.state === 'free' ? B : null; }
  find(id) { const B = id === 'aegis' && this.boss(); return B ? B.talker() : null; }
  // (P: where the hero stands) close to its skirt, on the field
  talkTarget(P) {
    const B = this.boss(); if (!B) return null;
    const d = Math.hypot(P.x - B.pos.x, P.z - B.pos.z);
    return d < 5.2 && Math.abs(P.y - B.gy) < 3 ? B.talker() : null;
  }
}
class ByteCrew {"""),
])
patch('js/game/city_people.js', [
    ("  const crew = new ByteCrew(app, era, labs), things = new CityThings(app, era);\n  const g = new TownGroup([row, labs, plaza, crew, things]);",
     "  const crew = new ByteCrew(app, era, labs), things = new CityThings(app, era);\n  const g = new TownGroup([row, labs, plaza, crew, things, new AegisTalk(app)]);"),
])
print('patched')

# ---------- kitchen.js: AEGIS's sounds ----------
K_NEW = r"""// AEGIS, the guardian machine: hydraulics, hard light, a lance of light, an eye that burns
Object.assign(S, {
  // something huge stirring under the field: a deep rumble and a groan of metal
  aegisRumble: (r) => { const d = 2.8; return mix(d, [[mul(lp(noise(d, r, 'brown'), 160), swell(1.6, 1.0)), 0, 1.2], [mul(lp(saws(d, glide(41, 33, 2.4), r, 3, 0.02), 260), swell(1.4, 1.0)), 0, 0.5], [mul(bp(saws(1.2, glide(180, 130, 1.0), r, 2, 0.03), 400, 3), ahr(0.3, 0.4, 0.5)), 0.9, 0.25]]); },
  // it rises: a hiss of hydraulics and a servo climbing, then it locks into place
  aegisRise: (r) => { const d = 3.4; return mix(d, [[whoosh(r, 3.2, [[0, 250], [2.4, 2600], [3.2, 900]], 1.0, swell(2.4, 0.6)), 0, 0.7], [mul(lp(saws(3.2, glide(110, 440, 2.6), r, 3, 0.015), 1800), swell(2.4, 0.5)), 0, 0.3], [mul(hp(noise(1.2, r), 3500), ahr(0.05, 0.6, 0.5)), 0.2, 0.25], [thump(1.2, 90, 40, 0.8), 2.5, 0.9], [modes(0.6, 640, [[1, 0.5, 0.3], [2.7, 0.3, 0.2]]), 2.5, 0.35]]); },
  // its eye opens: a synth swelling open, a glassy ping
  aegisEye: (r) => { const d = 2.2; return mix(d, [[mul(lp(saws(d, glide(55, 110, 0.5), r, 4, 0.02), pts([[0, 200], [0.4, 3000], [2.2, 400]], true)), ahr(0.02, 0.5, 1.4)), 0, 0.55], [bell(1.8, midi(86), 1.4), 0.05, 0.3], [mul(osc(d, midi(74), 'sine', { vib: 0.01, vr: 6 }), ahr(0.1, 0.6, 1.2)), 0, 0.2]]); },
  // the walls of hard light rise round the field: a glassy chord climbing, a shimmer
  hexWall: (r) => { const d = 3.2, out = buf(d); [50, 57, 62, 65, 69].forEach((m, i) => add(out, mul(saws(d, t => midi(m) * (1 + 0.004 * Math.sin(TAU * 0.5 * t + i)), r, 3, 0.01), swell(1.4, 1.4)), i * 0.12, 0.1)); add(out, twinkle(r, 2.6, 26, 2400, 8000, 1.6), 0.2, 0.35); add(out, whoosh(r, 2.0, [[0, 200], [1.6, 4000]], 1.3, swell(1.5, 0.3)), 0, 0.4); return lp(out, 7500); },
  // the lance drawn back: a whine charging up
  lanceCharge: (r) => { const d = 0.9; return mix(d, [[mul(osc(d, glide(400, 1800, 0.8), 'saw'), swell(0.75, 0.1)), 0, 0.12], [mul(bp(noise(d, r), glide(800, 5000, 0.8), 4), swell(0.75, 0.1)), 0, 0.4]]); },
  // the lance thrust: a stab of light, a boom
  lanceThrust: (r) => { const d = 0.8; return mix(d, [[whoosh(r, 0.5, [[0, 3000], [0.1, 6000], [0.5, 800]], 1.2, ahd(0.005, 0.05, 0.3)), 0, 0.8], [mul(lp(saws(0.6, glide(900, 120, 0.4), r, 3, 0.03), 3500), ad(0.003, 0.35)), 0, 0.4], [thump(0.5, 140, 50, 0.25), 0, 0.6]]); },
  // the shield rush: the hover jet roaring, the shield's hard light buzzing
  shieldRush: (r) => { const d = 1.6; return mix(d, [[mul(bp(noise(d, r, 'pink'), glide(300, 1400, 1.2), 1.5), ahr(0.05, 0.9, 0.6)), 0, 0.8], [mul(lp(saws(d, glide(70, 110, 1.0), r, 4, 0.03, { type: 'square' }), 700), ahr(0.05, 0.9, 0.6)), 0, 0.35], [mul(osc(d, t => 220 + 30 * Math.sin(TAU * 31 * t), 'tri'), ahr(0.05, 0.9, 0.5)), 0, 0.12]]); },
  // a blow turned by the shield: a glassy clang and a buzz of hard light
  shieldBlock: (r) => mix(0.9, [[modes(0.9, 1500 + r() * 150, [[1, 0.5, 0.5], [2.41, 0.35, 0.35], [3.9, 0.25, 0.25], [5.8, 0.15, 0.15]]), 0, 0.6], [mul(osc(0.4, glide(2400, 1200, 0.3), 'square'), ad(0.002, 0.12)), 0, 0.08], [mul(hp(noise(0.3, r), 3000), ad(0.0005, 0.03)), 0, 0.5], [thump(0.3, 220, 100, 0.08), 0, 0.4]]),
  // it rushed into the relay: the Tree's light crackles through it
  aegisShock: (r) => { const d = 2.4; return drive(mix(d, [[mul(bp(crackle(d, r, t => Math.max(30, 900 - t * 380), { len: 0.003 }), 2400, 0.7), ad(0.005, 1.6)), 0, 0.9], [mul(lp(saws(d, glide(60, 45, 1.5), r, 3, 0.04, { type: 'square' }), 900), t => ad(0.01, 1.4)(t) * (0.6 + 0.4 * Math.sin(TAU * 13 * t))), 0, 0.5], [thump(1, 120, 40, 0.6), 0, 1], ...[57, 64, 69].map(m => [mul(saws(1.4, midi(m), r, 3, 0.01), ad(0.01, 1.0)), 0, 0.08])]), 1.6); },
  // a hexagon thrown: a quick blip climbing
  hexThrow: (r) => { const d = 0.45; return mix(d, [[mul(osc(d, glide(600, 1900, 0.2), 'square'), ahr(0.002, 0.08, 0.2)), 0, 0.12], [mul(bp(noise(d, r), glide(1500, 4500, 0.3), 3), ad(0.005, 0.25)), 0, 0.4]]); },
  // where it lands: a crisp pop of light
  hexBurst: (r) => { const d = 0.7; return mix(d, [[thump(0.4, 260, 60, 0.18), 0, 0.8], [mul(hp(noise(d, r), 2000), ad(0.001, 0.2)), 0, 0.5], [crush(mul(osc(0.4, glide(1800, 300, 0.25), 'square'), ad(0.002, 0.2)), 6), 0, 0.15], [twinkle(r, 0.6, 5, 3000, 7000, 0.2), 0, 0.2]]); },
  // the eye charging, and its beam: a buzzing bar of light
  beamCharge: (r) => { const d = 1.3; return mix(d, [[mul(osc(d, glide(200, 1400, 1.2), 'sine', { vib: 0.02, vr: 18 }), swell(1.15, 0.1)), 0, 0.3], [mul(bp(noise(d, r), glide(500, 3500, 1.2), 5), swell(1.15, 0.1)), 0, 0.35]]); },
  eyeBeam: (r) => { const d = 2.6, env = ahr(0.05, 2.0, 0.5); return mix(d, [[mul(lp(saws(d, t => 220 + 8 * Math.sin(TAU * 7 * t), r, 4, 0.02), 2600), env), 0, 0.35], [mul(osc(d, t => 880 + 60 * Math.sin(TAU * 23 * t), 'tri'), env), 0, 0.12], [mul(bp(noise(d, r), 3200, 2), env), 0, 0.35], [mul(lp(osc(d, 55, 'square'), 300), env), 0, 0.25]]); },
  // the low sweep of the lance all round
  lanceSweep: (r) => { const d = 1.0; return mix(d, [[whoosh(r, 0.9, [[0, 400], [0.3, 2800], [0.9, 500]], 1.3, ahd(0.05, 0.25, 0.4)), 0, 1], [mul(lp(saws(0.9, glide(300, 90, 0.7), r, 3, 0.03), 2000), ahd(0.03, 0.3, 0.4)), 0, 0.35]]); },
  // up on its thrusters
  thrusters: (r) => { const d = 2.0; return mix(d, [[mul(bp(noise(d, r, 'pink'), glide(200, 900, 1.0), 0.9), ahr(0.15, 1.0, 0.8)), 0, 1], [mul(lp(noise(d, r, 'brown'), 300), ahr(0.1, 1.0, 0.8)), 0, 0.9], [mul(osc(d, glide(90, 180, 1.0), 'saw'), ahr(0.1, 1.0, 0.7)), 0, 0.08]]); },
  // overload: an alarm, a power surge climbing, a boom
  overload: (r) => { const d = 2.6, out = buf(d); for (let i = 0; i < 3; i++) add(out, mul(osc(0.32, glide(700, 1400, 0.3), 'square'), ahr(0.01, 0.22, 0.06)), i * 0.4, 0.14); add(out, mul(lp(saws(d, glide(60, 240, 1.8), r, 4, 0.03), pts([[0, 300], [1.8, 4000], [2.6, 800]], true)), swell(1.8, 0.5)), 0, 0.45); add(out, mul(bp(crackle(d, r, t => 40 + t * 300, { len: 0.002 }), 3000, 0.8), swell(1.6, 0.6)), 0, 0.6); add(out, thump(1, 100, 40, 0.7), 1.8, 0.9); return out; },
  // the chest opens on the Gloom: a hiss, a clunk, a low dark drone and a voice in it
  breach: (r) => { const d = 2.8; return mix(d, [[mul(hp(noise(1.2, r), 2500), ahr(0.02, 0.4, 0.7)), 0, 0.5], [mul(osc(1.2, glide(500, 300, 0.9), 'saw'), ahr(0.05, 0.6, 0.4)), 0, 0.12], [modes(0.8, 520, [[1, 0.5, 0.4], [2.6, 0.3, 0.25]]), 0.55, 0.4], [mul(lp(saws(d, midi(38), r, 4, 0.03), 500), swell(1.4, 1.2)), 0.3, 0.45], [mul(formant(saws(d, midi(50), r, 3, 0.02), [[400, 1], [900, 0.5]], 4), swell(1.6, 1.0)), 0.6, 0.25]]); },
  // beaten: a long power-down, sparks, the clunk of it settling on the field
  powerDown: (r) => { const d = 3.0; return mix(d, [[mul(osc(2.6, glide(900, 40, 2.4, 0.6), 'saw'), ahr(0.02, 1.6, 0.8)), 0, 0.2], [mul(lp(saws(2.6, glide(110, 30, 2.4), r, 4, 0.03), 600), ahr(0.02, 1.6, 0.8)), 0, 0.5], [mul(bp(crackle(2.4, r, t => Math.max(10, 300 - t * 120), { len: 0.002 }), 2600, 0.8), ad(0.01, 1.8)), 0, 0.5], [thump(1.2, 80, 30, 0.9), 1.1, 1]]); },
  // a hologram fizzing into the air
  holo: (r) => { const d = 2.4, out = buf(d); add(out, mul(osc(d, t => midi(81) * (1 + 0.003 * Math.sin(TAU * 9 * t)), 'sine'), ahr(0.4, 1.2, 0.8)), 0, 0.15); add(out, crush(mul(bp(noise(d, r), 4000, 2), ahr(0.3, 1.2, 0.8)), 12), 0, 0.25); add(out, twinkle(r, 2, 14, 3000, 8000, 1.2), 0, 0.3); add(out, mul(osc(d, glide(300, 1200, 0.6), 'tri'), ahr(0.02, 0.3, 0.3)), 0, 0.1); return out; }
});
// a flute: a pure tone with breath and a little vibrato that grows"""
patch('js/audio/kitchen.js', [
    ("// a flute: a pure tone with breath and a little vibrato that grows", K_NEW),
    ("const VERSIONS = { byteChirp: 4,", "const VERSIONS = { aegisRumble: 1, aegisRise: 1, aegisEye: 1, hexWall: 1, lanceCharge: 2, lanceThrust: 2, shieldRush: 1, shieldBlock: 3, aegisShock: 1, hexThrow: 3, hexBurst: 3, beamCharge: 1, eyeBeam: 1, lanceSweep: 2, thrusters: 1, overload: 1, breach: 1, powerDown: 1, holo: 1, byteChirp: 4,"),
])

# ---------- audio.js: when they play, how loud; the city's boss music ----------
patch('js/audio/audio.js', [
    ("  cellStart: 0.5, cellSet: 0.6, relayRing: 0.42, relayOn: 0.72, cityLit: 0.44,",
     "  cellStart: 0.5, cellSet: 0.6, relayRing: 0.42, relayOn: 0.72, cityLit: 0.44,\n  aegisRumble: 0.8, aegisRise: 0.75, aegisEye: 0.55, hexWall: 0.5, lanceCharge: 0.36, lanceThrust: 0.62, shieldRush: 0.58, shieldBlock: 0.5, aegisShock: 0.8, hexThrow: 0.28, hexBurst: 0.42, beamCharge: 0.4, eyeBeam: 0.5, lanceSweep: 0.6, thrusters: 0.55, overload: 0.62, breach: 0.6, powerDown: 0.75, holo: 0.4,"),
    ("const WET = { relayOn: 0.45,", "const WET = { aegisRise: 0.35, aegisEye: 0.4, hexWall: 0.5, aegisShock: 0.35, overload: 0.35, breach: 0.4, powerDown: 0.4, holo: 0.45, eyeBeam: 0.25, relayOn: 0.45,"),
    ("const CAP = { clank: 3,", "const CAP = { hexThrow: 3, hexBurst: 4, shieldBlock: 2, eyeBeam: 1, clank: 3,"),
    ("    on('relayOn', () => play('relayOn')); on('cityLit', () => play('cityLit', { delay: 0.4 }));",
     """    on('relayOn', () => play('relayOn')); on('cityLit', () => play('cityLit', { delay: 0.4 }));
    // AEGIS, the guardian machine of Neon City
    on('aegisRumble', () => play('aegisRumble', { at: boss() })); on('aegisRise', () => play('aegisRise', { at: boss() })); on('aegisEye', () => play('aegisEye', { at: boss() }));
    on('aegisWall', () => play('hexWall')); on('aegisThrust', () => play('lanceThrust', { at: boss() })); on('aegisRush', () => play('shieldRush', { at: boss() }));
    on('aegisWind', e => { if (e.kind === 'thrust') play('lanceCharge', { at: boss() }); else if (e.kind === 'beam') play('beamCharge', { at: boss() }); else if (e.kind === 'sweep') play('lanceCharge', { at: boss(), pitch: -7 }); else if (e.kind === 'volley') play('beamCharge', { at: boss(), pitch: 5, vol: 0.6 }); else if (e.kind === 'rush') play('servo', { at: boss(), pitch: -6 }); });
    on('aegisBlock', e => play('shieldBlock', { at: e.at || boss() })); on('aegisShock', e => play('aegisShock', { at: e.at || boss() })); on('aegisZap', () => play('zap', { vol: 0.8 }));
    on('aegisHex', e => play('hexThrow', { at: e.at || boss(), vol: 0.7 })); on('aegisBurst', e => play('hexBurst', { at: e.at || boss() }));
    on('aegisBeam', () => play('eyeBeam', { at: boss() })); on('aegisSweep', () => play('lanceSweep', { at: boss() })); on('aegisLift', () => play('thrusters', { at: boss() }));
    on('aegisOverload', () => play('overload', { at: boss() })); on('aegisBreach', () => play('breach', { at: boss() })); on('aegisSkid', () => play('servo', { at: boss(), pitch: -5, vol: 0.7 }));
    on('aegisHolo', () => play('holo')); on('aegisFall', () => { play('crash', { at: boss(), vol: 0.8, pitch: -3 }); play('clank', { at: boss(), pitch: -6, delay: 0.25 }); });"""),
    # a machine doesn't roar, and it powers down instead of falling like a beast
    ("on('bossWake', () => play('roar', { at: boss() }));", "on('bossWake', e => { if (e.id !== 'aegis') play('roar', { at: boss() }); });"),
    ("on('bossDown', () => play('collapse', { at: boss() }));", "on('bossDown', e => play(e.id === 'aegis' ? 'powerDown' : 'collapse', { at: boss() }));"),
    # the music: the city's boss fight has its own mood (synths, a drum machine, strings and brass)
    ("  city: ['Bm', 'G', 'D', 'A'], citynight: ['Dm', 'Bb', 'F', 'C'], market: ['G', 'A', 'F#m', 'Bm'], citygloom: ['Dm', 'Eb', 'Dm', 'A']",
     "  city: ['Bm', 'G', 'D', 'A'], citynight: ['Dm', 'Bb', 'F', 'C'], market: ['G', 'A', 'F#m', 'Bm'], citygloom: ['Dm', 'Eb', 'Dm', 'A'], cityboss: ['Dm', 'Bb', 'Gm', 'A']"),
    ("  citygloom: { bpm: 70, scale: D_MIN, mix: { pad: 0.55, sub: 0.45, bell: 0.25, choir: 0.2, arp: 0.18 }, arp: [0, _, _, _, _, _, 1, _, _, _, _, _, 2, _, _, _] }",
     "  citygloom: { bpm: 70, scale: D_MIN, mix: { pad: 0.55, sub: 0.45, bell: 0.25, choir: 0.2, arp: 0.18 }, arp: [0, _, _, _, _, _, 1, _, _, _, _, _, 2, _, _, _] },\n  // AEGIS: the city's boss fight (a fast drum machine, a driving sub, arpeggios, strings and brass over it)\n  cityboss: { bpm: 132, scale: D_MIN, mix: { arp: 0.6, sub: 0.72, dkick: 0.78, clap: 0.5, hat: 0.42, strings: 0.5, brass: 0.45, pad: 0.3, cymbal: 0.35, lead: 0.3 }, arp: [0, 2, 4, 2, 1, 3, 4, 3, 0, 2, 4, 5, 4, 3, 2, 1] }"),
    ("  dkick: { city: [[0, 1], [8, 0.85]],", "  dkick: { cityboss: [[0, 1], [4, 0.9], [8, 1], [12, 0.9], [14, 0.5]], city: [[0, 1], [8, 0.85]],"),
    ("  clap: { city: [[4, 0.8], [12, 0.8]],", "  clap: { cityboss: [[4, 0.9], [12, 0.9], [15, 0.4]], city: [[4, 0.8], [12, 0.8]],"),
    ("  hat: { city: [2, 6, 10, 14],", "  hat: { cityboss: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14], city: [2, 6, 10, 14],"),
    ("  sub: { city: [[0, 'r', 2],", "  sub: { cityboss: [[0, 'r', 1], [1, 'r', 1], [2, 'o', 1], [3, 'r', 1], [4, 'r', 1], [5, 'r', 1], [6, 'o', 1], [7, 'r', 1], [8, 'r', 1], [9, 'r', 1], [10, 'o', 1], [11, 'r', 1], [12, 'f', 1], [13, 'f', 1], [14, 'o', 1], [15, 'f', 1]], city: [[0, 'r', 2],"),
    ("  strings: { tunnel:", "  strings: { cityboss: [0, 0, 3, 0, 0, 2, 0, 3, 0, 0, 3, 0, 4, 3, 2, 1], tunnel:"),
    ("    if (app.boss && app.boss.awake) return 'boss';", "    if (app.boss && app.boss.awake) return app.era.id === 'city' ? 'cityboss' : 'boss';"),
    ("      const urgent = this.want !== this.mood && (this.want === 'combat' || this.want === 'boss' || this.want === 'dark' || this.mood === 'title');",
     "      const urgent = this.want !== this.mood && (this.want === 'combat' || this.want === 'boss' || this.want === 'cityboss' || this.want === 'dark' || this.mood === 'title');"),
    ("          const fast = this.want === 'boss' || this.want === 'combat' || this.mood === 'boss';", "          const fast = this.want === 'boss' || this.want === 'cityboss' || this.want === 'combat' || this.mood === 'boss' || this.mood === 'cityboss';"),
    ("          if (fast && this.sting && (this.want === 'boss' || this.want === 'combat')) this.hit('i_taiko', this.next, this.want === 'boss' ? 0.9 : 0.6, null, -2);",
     "          if (fast && this.sting && (this.want === 'boss' || this.want === 'cityboss' || this.want === 'combat')) this.hit(this.want === 'cityboss' ? 'i_dkick' : 'i_taiko', this.next, this.want === 'combat' ? 0.6 : 0.9, null, -2);"),
    ("      if (on('brass') && (bar % 2 === 1 || mood === 'boss')) for (const m of tones(50, 55, 69).slice(0, 3)) this.note('i_brass', m, t, sp * (mood === 'boss' ? 6 : 10), 0.35, 'brass');",
     "      if (on('brass') && (bar % 2 === 1 || mood === 'boss' || mood === 'cityboss')) for (const m of tones(50, 55, 69).slice(0, 3)) this.note('i_brass', m, t, sp * (mood === 'boss' || mood === 'cityboss' ? 6 : 10), 0.35, 'brass');"),
])

# ---------- items.js: the Gravity Core ----------
patch('js/game/items.js', [
    ("  circuit: { name: 'Glitched Circuit',", "  gravcore: { name: 'Gravity Core', cat: 'neon', icon: 'cell', color: '#8ff0ff', desc: 'AEGIS\\'s spare gravity core: a heavy sphere of cyan light that hums and tugs at the air round it. It is what keeps the guardian floating. Rook the mechanic could make something wonderful with it.' },\n  circuit: { name: 'Glitched Circuit',"),
])
print('patched audio and items')

# ---------- the docs ----------
patch('DESIGN.md', [
    ("whole city lit, AEGIS, the city's guardian machine, wakes up). Side quests:",
     "whole city lit, AEGIS, the city's guardian machine, wakes up) and **The Guardian of Neon City** (free AEGIS in\nAntler Stadium, hear what its eye recorded, tell Vesper). Side quests:"),
    ("""2. Planned: a corrupted giant beetle in the Echo Caverns, a storm roc in the Sky Isles, a rogue city guardian
   machine in Neon City, and the **Dark King** at the end.""",
     """2. **AEGIS, the Gloom in the Machine** (Antler Stadium, Neon City): the city's guardian machine, eight metres of
   white and gold on a hover skirt, with a lance of light, a shield of seven hexagons of hard light and a crown of
   antlers made in memory of the forest's stag. It wakes once all eight relays are lit, and walls of hard light
   close round the field. Three phases: **Guardian Protocol** (its shield turns blows from in front, so get round
   it; the lance thrust leaves it open; bait its shield rush into the lit relay in the middle of the field and
   the Tree's light shocks it), **Overload** (the shield breaks into a turning fence of hexagons that throws Sprig
   back: slip in through a gap; an eye beam to jump over, a low lance sweep, Glitch Drones) and **Gloom Core**
   (its chest opens: strike the core from the front; it flies up on its thrusters and slams down in shockwaves).
   Freed, its lights turn cyan. It shows Sprig the last thing its eye recorded, the Dark King stepping out of the
   Time Tree a hundred years ago ("If time stops, nothing ever has to end"), and gives Sprig its spare
   **Gravity Core**.
3. Planned: a corrupted giant beetle in the Echo Caverns, a storm roc in the Sky Isles, and the **Dark King** at
   the end."""),
])
patch('ROADMAP.md', [
    ("Heartline Relays, people and quests are in. Its rides and its boss come next.", "Heartline Relays, people, quests and its boss are in. Its rides come next."),
    ("""Still to do:
- [ ] The rogue guardian machine (boss)
""", """- [x] AEGIS, the guardian machine of Neon City (boss): three phases in Antler Stadium behind walls of hard light,
      its films, its memory of the Dark King, and the main quest The Guardian of Neon City

Still to do:
"""),
    ("- [ ] More regions, enemies and bosses (beetle, storm roc, city guardian, the Dark King)", "- [ ] More regions, enemies and bosses (beetle, storm roc, the Dark King)"),
])
print('patched docs')
