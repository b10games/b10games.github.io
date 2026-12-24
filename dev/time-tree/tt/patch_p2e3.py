#!/usr/bin/env python3
# P2e-3: the people of Neon City and their quests, wired into the game.
import re, sys
ROOT = '/home/user/b10games.github.io/games/time-tree/'
files = {}
def load(p):
    if p not in files: files[p] = open(ROOT + p).read()
    return files[p]
def rep(p, old, new, cnt=1):
    s = load(p)
    assert s.count(old) == cnt, (p, old[:80], s.count(old))
    files[p] = s.replace(old, new)

# ---------- npc.js: city clothes and tools, play round any spot ----------
P = 'js/actors/npc.js'
rep(P, "import { rng } from '../core/noise.js';", "import { rng } from '../core/noise.js';\nimport { CITY_HATS, CITY_TOOLS } from './city_gear.js';")
rep(P, "function hat(kind, c = {}) {\n", "function hat(kind, c = {}) {\n  if (CITY_HATS[kind]) return CITY_HATS[kind](c || {});\n")
rep(P, "function tool(kind) {\n", "function tool(kind, L = {}) {\n  if (CITY_TOOLS[kind]) return CITY_TOOLS[kind](L);\n")
rep(P, "if (L.tool) { this.tool = tool(L.tool); rig.handSlot.add(this.tool); }", "if (L.tool) { this.tool = tool(L.tool, L); rig.handSlot.add(this.tool); }")
rep(P, "if (!['flowers', 'bandana'].includes(L.hat)) rig.sprout.visible = false; }", "if (!['flowers', 'bandana', 'visor', 'headphones'].includes(L.hat)) rig.sprout.visible = false; }")
rep(P, """      // tag round the well: run in a circle, now and then hop
      this.chase += dt * (this.def.speed / 6.2) * (this.id === 'posy' ? 1 : 1.04);
      const r = 6.2 + Math.sin(this.chase * 0.7 + this.i) * 0.6, a = this.chase + (this.id === 'posy' ? 0.55 : 0);
      const tx = town.plan.CX + Math.cos(a) * r, tz = town.plan.CZ + Math.sin(a) * r,""",
"""      // tag round the well (or round whatever the spot says: a fountain, the middle of a street): run in a circle, now and then hop
      const pc = this.goal && this.goal.play, R0 = pc ? pc[2] : 6.2;
      this.chase += dt * (this.def.speed / R0) * (this.id === 'posy' ? 1 : 1.04);
      const r = R0 + Math.sin(this.chase * 0.7 + this.i) * 0.6 * Math.min(1, R0 / 6.2), a = this.chase + (this.id === 'posy' ? 0.55 : 0);
      const tx = (pc ? pc[0] : town.plan.CX) + Math.cos(a) * r, tz = (pc ? pc[1] : town.plan.CZ) + Math.sin(a) * r,""")

# ---------- city_plaza.js: where people stand at the benches and the kiosks ----------
P = 'js/world/city_plaza.js'
rep(P, "  // benches between them, facing the Tree\n  for (let i = 0; i < 24; i++) {", "  // benches between them, facing the Tree\n  const benches = [], kiosks = [];\n  for (let i = 0; i < 24; i++) {")
rep(P, "    cols.box(x, z, 1.3, 0.35, ry, 0, 0.54);\n", "    cols.box(x, z, 1.3, 0.35, ry, 0, 0.54);\n    benches.push({ x, z, ry, front: { x: x - Math.sin(ry) * 0.95, z: z - Math.cos(ry) * 0.95, ry: ry + Math.PI } });\n")
rep(P, "    cols.box(x, z, 1.6, 1.2, ry, 0, 2.6);\n", "    cols.box(x, z, 1.6, 1.2, ry, 0, 2.6);\n    kiosks.push({ x, z, ry, front: { x: x - Math.sin(ry) * 2.4, z: z - Math.cos(ry) * 2.4, ry } });\n")
rep(P, "    fountains, trees: plantT.length,\n", "    fountains, benches, kiosks, trees: plantT.length,\n")

# ---------- city_world.js: Lumen Row and the lab yard ----------
P = 'js/world/city_world.js'
s = load(P)
m = re.search(r"\nimport [^\n]*from './city_relays.js';", s); assert m
files[P] = s[:m.end()] + "\nimport { buildLumenRow, buildLabYard } from './city_market.js';" + s[m.end():]
rep(P, "    this.market = buildMarketLights(scene);\n", "    this.market = buildMarketLights(scene);\n    this.row = buildLumenRow(scene, cols);\n    this.labYard = buildLabYard(scene, cols);\n")
rep(P, "    this.labs.update(t);\n", "    this.labs.update(t);\n    if (Math.hypot(cam.position.x - this.row.x, cam.position.z - this.row.z) < 400) this.row.update(t, dt);\n")

# ---------- relays.js: the lab's screen follows the grid ----------
P = 'js/game/relays.js'
rep(P, "E.tree.heartline.setPower(this.count() / RELAY_IDS.length);", "E.tree.heartline.setPower(this.count() / RELAY_IDS.length); if (E.labYard) E.labYard.setPower(this.count() / RELAY_IDS.length);", 2)

# ---------- city_systems.js: the people ----------
P = 'js/game/city_systems.js'
rep(P, "import { NoTown, NoCritters, NoBoss } from './stubs.js';", "import { NoCritters, NoBoss } from './stubs.js';\nimport { cityPeople } from './city_people.js';\nimport './city_talk.js';")
rep(P, "// (relays.js). The people of the city, the guardian machine and the rides come next (see ROADMAP.md).", "// (relays.js), and the people of the city (city_people.js, city_talk.js). The guardian machine and the rides\n// come next (see ROADMAP.md).")
rep(P, "    town: new NoTown(), spawner,", "    town: cityPeople(app, era), spawner,")
rep(P, "      relays.sync(false);\n    }", "      relays.sync(false);\n      // (a save from before the city's people came: the walk was done, so Vesper is next)\n      const q = app.quests; if (q && q.state('neon') === 'done' && q.state('cells') === -1) q.start('cells');\n    }")

# ---------- items.js + journal.js: Juno's noodles ----------
P = 'js/game/items.js'
s = load(P)
i = s.index("  cell: { name: 'Viridian Cell'"); j = s.index('\n', i)
files[P] = s[:j + 1] + "  noodles: { name: 'Noodle Bowl', cat: 'consumables', icon: 'noodles', color: '#ff9ac0', heal: 40, desc: 'Juno Vale\\'s glow-noodles from Lumen Row, in a paper bowl with a pink lid. Heals 40 health and fills your stamina.' },\n" + s[j + 1:]
P = 'js/ui/journal.js'
s = load(P)
i = s.index("  cell: G('"); j = s.index('\n', i)
files[P] = s[:j + 1] + """  noodles: G('<path d="M5 15 L 27 15 C 27 22 22 27 16 27 C 10 27 5 22 5 15 Z" fill="#fff4f0" stroke="#7a3a5a" stroke-width="1.6"/><path d="M5.5 15.5 L 26.5 15.5" stroke="#ff6aa0" stroke-width="2.4"/><path d="M9 15 C 10 11 12 15 13 11 C 14 15 16 11 17 15 C 18 11 20 15 21 11" fill="none" stroke="#ffc84a" stroke-width="1.7"/><path d="M19 3 L 14 13.5 M24 4 L 17.5 13.5" stroke="#8a5a34" stroke-width="1.7" stroke-linecap="round"/>'),\n""" + s[j + 1:]

# ---------- sounds: Byte's voice and scanner, a memory stone ----------
P = 'js/audio/kitchen.js'
rep(P, "// a flute: a pure tone with breath and a little vibrato that grows\nfunction flute(", """// Byte: a few quick chirps that slide up or down, like a small robot talking to itself
Object.assign(S, {
  byteChirp: (r) => { const d = 1.0, out = buf(d); let at = 0; const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const L = 0.05 + r() * 0.08, f0 = 900 + r() * 1500, f1 = f0 * (0.6 + r() * 1.3); add(out, mul(osc(L + 0.05, glide(f0, f1, L), 'sine', { vib: 0.02, vr: 34, vd: 0 }), ahr(0.004, L, 0.035)), at, 0.5); add(out, mul(osc(L + 0.05, glide(f0 * 2, f1 * 2, L), 'square'), ahr(0.004, L * 0.6, 0.02)), at, 0.04); at += L + 0.025 + r() * 0.05; } return lp(out, 7000); },
  // its scanner: a soft ping sweeping up, echoing away
  byteScan: (r) => { const d = 1.3, out = buf(d), ping = mul(osc(0.5, glide(700, 1900, 0.25), 'sine'), ahr(0.01, 0.12, 0.3)); add(out, ping, 0, 0.5); add(out, ping, 0.22, 0.2); add(out, ping, 0.44, 0.08); add(out, mul(osc(0.3, 3800, 'sine'), ad(0.002, 0.08)), 0, 0.06); return out; },
  // an old stone remembering: a warm chord swelling up, a shimmer, one clear bell
  memory: (r) => { const d = 3.4; return mix(d, [...[60, 64, 67, 71].map(m => [mul(osc(d, midi(m), 'sine', { vib: 0.004, vr: 4.5, vd: 0.3 }), swell(1.1, 1.6)), 0, 0.16]), [twinkle(r, 2.2, 10, 2500, 6000, 0.6), 0.6, 0.22], [bell(2, midi(84), 1.2), 1.05, 0.2], [mul(lp(noise(d, r, 'pink'), 900), swell(1.0, 1.0)), 0, 0.12]]); }
});
// a flute: a pure tone with breath and a little vibrato that grows
function flute(""")
rep(P, "const VERSIONS = { lockOn: 2,", "const VERSIONS = { byteChirp: 4, byteScan: 1, memory: 1, lockOn: 2,")
P = 'js/audio/audio.js'
rep(P, "  carPass: 0.4, lockOn: 0.17,", "  carPass: 0.4, byteChirp: 0.22, byteScan: 0.2, memory: 0.5, lockOn: 0.17,")
rep(P, "    on('relayOn', () => play('relayOn'));", "    const bytePos = () => app.town && app.town.byte ? app.town.byte.pos : undefined;\n    on('byteChirp', () => play('byteChirp', { at: bytePos() })); on('byteScan', () => play('byteScan', { at: bytePos() })); on('memory', () => play('memory'));\n    on('relayOn', () => play('relayOn'));")

for p, s in files.items(): open(ROOT + p, 'w').write(s); print('patched', p)
