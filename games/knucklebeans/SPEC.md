# KNUCKLEBEANS - the plan everybody builds from

*Start with your fists. End as a legend.*
A 3D co-op roguelite action game for the browser (1-4 beans). Every run starts from zero with bare fists and ends, 20 minutes later (or 10 in Quick Game),
at the throne of the Unfinished King. English in the game, plain and short.

**Read `STYLE.md` first if you make anything that can be seen.**

---
## 1. The world and the idea
The land of **Facet** was carved, not born: every tree, bird and stone was cut by the **Unfinished King**, a statue who began to carve himself and never got done.
Beans are the only thing in Facet he did not carve. They are round. He cannot stand it. So he sends his Carvings to chip the beans into shape,
and a few beans climb his mountain to knock the crown off his head - with their fists, if they must.

Everything the King made is angular and breaks into shards when it is beaten (no blood, nothing gruesome: Carvings *shatter*).
From everywhere in the world the King can be seen far away on his mountain. When a boss falls he moves: opens his eyes, lifts his head, stands up.

## 2. A run
| | Normal (20:00) | Quick (10:00) |
|---|---|---|
| Region 1 Dawnfield (morning) | 0:00-5:00, champion 2:15, boss **Doodledoom** 3:45 | 0:00-2:45, champion 1:15, boss 1:55 |
| Region 2 Amber Gorge (afternoon) | 5:00-10:00, champion 7:00, boss **Totempest** 8:45 | 2:45-5:00, boss 4:00 |
| Region 3 Glasspeak (dusk) | 10:00-15:00, champion 12:00, boss **Madame Prism** 13:45 | 5:00-7:00, boss 6:10 |
| Region 4 The Unfinished Throne (night) | 15:00-20:00, **The Unfinished King** 16:30 | 7:00-10:00, the King 7:30 |

- Start with fists. After the first few kills: choose 1 of 3 random weapons. XP shards fly to you. Every level: choose 1 of 3 upgrades (the game waits meanwhile).
- **Level 10**: the weapon evolves, choose one of two paths (new model, moves, effects, and a **signature** move on Q).
- **Level 20**: it evolves again, one of two final forms of that path (and an **ultimate** on R).
- When a boss falls, a bridge of shards builds itself to the next region. Time goes on.
- Clock at 0:00 with the King still alive: overtime, the King rages and gets stronger every ten seconds.
- XP is shared: everybody in the party has the same level and chooses at the same time. A bean that falls can be lifted up again by a friend.
- The end: results, then the lobby. All run progress is gone. Only cosmetics ("Glints" to buy them, Bean Level) stay, and they never make you stronger.

Controls: WASD move, mouse look, **LMB** combo (hold = keep going), **RMB** power move, **Q** signature, **R** ultimate, **Shift** dodge, **Space** jump (LMB in the air = drop attack),
**E** use / lift a friend, **Tab** your build, **1 2 3** pick a card, **B** emote, wheel = zoom, **Esc** pause.

## 3. Technology
- Plain ES modules, no build step, three.js 0.170 from jsDelivr (import map in `index.html`). Static hosting (GitHub Pages).
- 1 unit = 1 metre, Y up, right-handed. A model looks towards **+Z** in the game = **-Y in Blender**. `yaw` = `rotation.y`; forward = `(sin yaw, 0, cos yaw)`.
  Left hand is +X, right hand is -X.
- Models: Blender Python scripts in `blender/` (they are the source, keep them runnable) → `assets/*.glb`. See `blender/lib/kb.py` and `blender/README.md`.
- All colours come from vertex colours. The **alpha** of the vertex colour says what the face is made of: 1.0 matte, 0.9 satin, 0.8 metal, 0.7 gold, 0.6 gem, 0.4 soft glow, 0.3 glow, 0.2 strong glow.
  UV.x (optional) = colour zone for things a player can tint. Everything is drawn by the one material family in `js/core/facet.js`.
- Crowd enemies are drawn as instanced meshes with their bones in a texture (`js/core/crowd.js`): one mesh, one armature, at most 28 bones, any number on screen.
- Sizes: bean 1.5 m tall, small enemies 0.8-1.3 m, big ones 2-3 m, bosses 6-9 m, the King 26 m on his throne and 10 m when he steps down.

### Who owns which files
| Files | What |
|---|---|
| `js/core/*`, `js/game/*.js`, `js/net/*`, `js/main.js`, `index.html`, `blender/lib/*`, `blender/bean.py`, `tools/*` | the director |
| `js/fx/*` | effects |
| `js/audio/*` | sound and music |
| `js/ui/*`, `css/*`, `fonts/*` | interface |
| `js/world/*`, `blender/world_*.py`, `assets/world_*.glb` | world |
| `js/game/weapons/<id>.js`, `blender/weapon_<id>.py`, `blender/anim_<id>.py`, `assets/w_<id>.glb`, `assets/anim_<id>.glb` | one weapon each |
| `js/game/foes/<id>.js`, `blender/foe_<id>.py`, `assets/f_<id>.glb` | one enemy each |
| `js/game/bosses/<id>.js`, `blender/boss_<id>.py`, `assets/b_<id>.glb` | one boss each |
| `js/game/looks.js`, `js/world/lobby.js`, `blender/cos_*.py`, `blender/lobby.py`, `assets/cos_*.glb`, `assets/lobby.glb` | cosmetics and lobby place |

**Rules for everybody**
1. Only touch your own files. Need a change somewhere else? Say so in your report (or message the director), do not make it.
2. **No git commands that change anything** (no add, commit, stash, checkout, reset, clean). The director commits.
3. The machine has 4 cores for everybody. Run Blender, browsers and other heavy things through `tools/slot.sh <command>` (it waits for a free slot). Never leave a process running.
   Never kill processes that are not yours (no `pkill`, no `killall`).
4. Scratch files (previews, tests) go into `/tmp/claude-0/s/796632787297/scratchpad/kb/<your-name>/`, not into the repo.
5. Look at what you make: render it, open the picture with Read, criticise it, improve it. Tests that only say "no error" are not enough.
6. No outside assets, no names or things from other games. Everything original.
7. Plain, short code; few comments. No dead code, no debug prints left behind.

---
## 4. Moves (weapons, enemies and bosses all use the same idea: a time line)
A move is data plus small functions. It is started on one machine and **played on every machine** of the party with the same `seed`;
effects and sounds happen for everybody, damage only counts on the machine it belongs to. So: never use `Math.random()` for anything that matters, use `c.rand()`.

```js
{ clip: 'hammer_3',            // animation (bean clip / enemy clip)
  dur: .9,                     // seconds until free again (at attack speed 1; faster attacks play everything faster)
  cut: .62,                    // from here the next attack, a dodge or a jump may interrupt it (default .7 * dur)
  walk: .3,                    // how much of normal speed you may walk during it (0..1)
  turn: .3,                    // how fast you may still turn (0..1)
  lunge: [[.18, .30, 1.6]],    // from t0 to t1 move 1.6 m forward (4th number: jump height)
  armor: true,                 // cannot be knocked out of it
  cd: 7,                       // seconds before it can be used again (power, signature); ultimates use `charge: 40` = kills
  hold: { from: .3, to: .7 },  // while the button is held the time jumps from `to` back to `from`; c.held = seconds held
  at: [ [.30, c => { ... }], [.34, c => { ... }] ],   // what happens when
  tick(c, t, dt) { },          // every frame while it lasts (optional)
  end(c) { } }                 // when it ends or is interrupted (optional)
```

### 4.1 What a weapon can do: the context `c`
```
c.local            true on the machine of the bean that does it
c.me               the bean: pos (Vector3), yaw, vel, y0 (ground height), scale, color, stats, dead
c.t  c.held  c.combo (which hit of the combo)  c.form (weapon form data)  c.data (your own memory for this weapon on this bean)
c.pt(ahead, side = 0, up = 0)      a new Vector3 relative to the bean
c.grip(hand = 'R')  c.tip(hand='R')   world position of the hand / the weapon's tip right now
c.hit(shape, opts)                 hurts every foe in the shape, returns them (on other machines: returns [] )
c.foes(point, radius)              foes near a point (every machine)      c.nearest(point, radius, skip /*Set*/)
c.after(seconds, fn)               later (survives the end of the move)
c.ent({ life, update(e, dt, t), end(e), obj })   something that lives on its own (projectile, whirlwind, pool ...); e.obj is added to the scene; return false from update to stop.
                                   Inside use c.hit(..) with your own `at`.
c.prop(name)                       a copy of the object `name` from assets/w_<id>.glb (facet material, casts a shadow)
c.setLook(name)                    swap what the bean holds until the move ends ('none' = empty hands), or give { hold: true } to keep it
c.trail(on, { color, core, width })  the ribbon behind the weapon's edge (default colours from the form)
c.push(dx, dz, metres, seconds)    move the bean           c.jump(speed)
c.heal(n)  c.buff(id, { dur, atk, spd, dmg, def, icon })
c.fx  c.sfx(name, { vol, pitch, at })  c.shake(strength 0..1, seconds)  c.punch(fov)   (shake and punch only move your own camera)
c.rand()                           0..1, the same on every machine
c.ground(x, z)                     ground height
```
**Shapes** (`at` defaults to the bean, `yaw` to where it looks; heights: hits foes whose body is within `y0:-1.5 .. y1:3` of `at`)
`{ arc: 140, r: 3.2 }` degrees and reach · `{ circle: 3 }` · `{ line: 10, w: 1.6 }` · `{ ring: 6, w: 1.2 }` (from 6 to 7.2 m) · `{ list: [foes] }`; all take `at`, `yaw`, `ahead`.
**opts** `{ x: 1 (times the weapon's damage), kb: 5 (push, m/s), up: 0 (lift), pull: 0 (towards `at`), stun: 0 (s), burn / frost / shock: 0..1 (how much status),
stop: .05 (hit stop for the bean), once: Set (each foe only once), kind: 'steel' (which impact effect and sound), tag: 'combo'|'power'|'sig'|'ult'|'zone', big: false }`
**A foe** `{ id, pos (Vector3, feet), r, h, hp, max, boss, big, dead, status }`.

### 4.2 A weapon file
```js
// js/game/weapons/hammer.js
export default {
  id: 'hammer', name: 'Thumper', text: 'Slow and enormous. The ground remembers.', kind: 'Heavy',
  stats: { power: 5, speed: 2, reach: 3 },          // 1..5 for the card
  forms: {
    base: { name: 'Thumper', model: 'hammer', hands: 'R', dmg: 26, colors: ['#..', '#..', '#..'] /* main, second, glow */, sfx: {...},
            hold: 'hammer_idle', run: 'hammer_run',     // upper-body clips while standing / running with it
            lines: [['LMB', 'Smash, smash, ground slam'], ['RMB', 'Leap Slam: jump and crush a big circle']],
            combo: [m1, m2, m3], air: mAir, power: mPower },
    a:  { name: 'Quakemaul', path: 'EARTH', text: '...', ..., sig: mSig, tick(c, dt) {}, on: { kill(c, foe) {}, hit(c, foe, info) {} } },
    b:  { ... },                                     // level 10: a or b
    a1: { ..., ult: mUlt }, a2: {...}, b1: {...}, b2: {...}      // level 20: after a: a1 or a2, after b: b1 or b2
  }
}
```
**More fields** (all optional) that the game understands:
- form: `spd` (speed of all its moves, 1) · `range` (how far away it looks for an enemy to aim at, m; long weapons 6-8) · `near` (distance it wants to have to its target after a lunge, m; default 1.15 from skin to skin) · `backstep: true` (dodge without direction goes back) ·
  `stats: { spd: .95, area: 1.1, ... }` (factors on the numbers of `baseStats` in `js/game/upgrades.js`) · `mul(c, foe, h)` → extra damage factor · `off(c)` when the form is put away (stop your handles here) · `on.get(c)` when it is taken (runs on every machine).
- move: `lock: true` (a dodge cannot break it; only for grabs and ultimates) · `air: true` (the bean is in the air during it) · `range` (own aiming distance). The clip is stretched to nothing: `clip` plays at the speed of the move, so its length must be `dur`; `hold` loops jump inside the clip as well.
- `c.combo` counts hits of the combo, `c.kind` is 'combo' | 'power' | 'sig' | 'ult' | 'air', `c.down` = the button is held right now. `c.k` = size factor from upgrades: `c.pt`, shapes and effect sizes grow by themselves, distances you compute yourself must be multiplied by `c.k`.
- Hits from `tick`, `c.ent` and timers: give `tag: 'zone'` and `stop: 0`, `soft: true` for damage that ticks (no shards, no loud sound). Several enemies hit by one swing are one call of `c.hit`, not one per enemy. Use `once: new Set()` for things that travel.
- The world freezes while cards are shown and slows down in some moments: use `dt`, `c.after` and `c.ent`, never `setTimeout` or the clock.

**Balance** (level 1, no upgrades, one enemy, combo only: `dmg × sum of x ÷ sum of cut`): base forms about **45 damage per second**, level 10 forms about **75**, level 20 forms about **120**; weapons that hit many at once a little less, single target ones more. Power moves: 3-5 seconds of combo damage in one go, `cd` 4-7 s. Signatures: 6-8 seconds, `cd` 9-14.
Ultimates: 15-20 seconds of damage in a big area, `charge` 35-50, 2-4 s long, the greatest thing the player has seen so far. Small enemies have 24 life at the start, 130 at level 10, 320 at level 20 (your level adds about +5.5 % damage each); the crowd is 10, 45, 80 enemies. Strong weapons are fun: rather too strong than too weak.

**Learned from the hammer** (read this before you write a weapon)
1. `hold` on a combo hit loops as long as the button is down, and many players just hold it. Limit it in `tick` with `c.run_.t = hold.to + .001` (see CHARGE in `hammer.js`).
2. Gravity does not get faster with attack speed: a slam after a jump can hit while the bean is still in the air. See `land(T)` (the time line waits for the feet) and `dive(v)` (falls fast) in `hammer.js`.
3. Flat horizontal slashes are seen edge-on from the game camera (a thin line). Use pitch 15, tilt +-7, w about 1.4.
4. Real `kind` names. hit: steel blunt crit glass wood metal fire ice bolt void light. slash: steel fire ice void wind light water spirit moon.
5. `c.hit` returns [] on the other machines, so nothing you SEE may depend on its result; use `c.foes` / `c.nearest` for that.
6. `on.hit` is also called for 'zone' hits. Check `h.tag`, or a hit that causes a hit never ends.
7. A line or a ring of zones hits the same foe several times: share one `once: new Set()` between them.
8. Booms: r above 5 reaches the camera and whitens the screen. Rock rings: h under .9 and life under .3.
9. Burn does 3 % of max life per tick, so a test target with giant life shows absurd numbers.
10. `loft` in kb.py: a ring's `col` stays for all following rings until another `col` is given. `view.mjs --view side` puts several objects on top of each other.

**Look at it in the real game**: `tools/slot.sh node tools/film.mjs --weapon hammer --form a --do combo,combo,combo --frames 18 --every .06 --view game --out <your folder>/a.jpg` (see the top of the file: views, held buttons, enemies around, level).
`tools/slot.sh node tools/play.mjs --out <your folder> --until 40 --shots 20,40 --js "app.run.me.setWeapon(app.weapons.hammer, 'a')"` lets a robot fight with it. `js/game/fists.js` is a small finished example.

`tick` runs every frame while the form is held (on every machine), `on.hit / on.kill / on.dodge / on.hurt` when things happen (local machine only).
Models in `assets/w_<id>.glb`: one object per form (`hammer`, `hammer_a`, `hammer_b`, `hammer_a1`, ...), **origin at the grip of the right hand, the weapon points up (+Y), its front edge looks to +Z**;
two-handed ones have an empty called `<form>_grip2` where the left hand holds; an empty `<form>_tip` and `<form>_base` mark the two ends of the cutting edge (for the ribbon). Weapons for both hands: `<form>_L` and `<form>_R`.
Extra objects (thrown axe, lava rock, ghost ...) can live in the same file.

### 4.3 An enemy file
```js
// js/game/foes/chipper.js
export default {
  id: 'chipper', name: 'Chipper', hp: 24, speed: 4.6, r: .5, h: 1, mass: 1, cost: 1, xp: 1, size: 's',   // size s | m | l
  colors: ['#ff7a59', '#fff1d6'],            // its shards
  sfx: { hurt: 'hit_wood', die: 'shatter_s' },
  attacks: {
    hop: { clip: 'attack', dur: .9, range: 2.4, cd: 1.6, turn: .4,
           at: [[0, a => a.warn({ circle: 1, ahead: 1.6 }, .34)], [.30, a => a.dash(6, .15)], [.36, a => a.hurt({ circle: 1, ahead: .8 }, 8)]] } },
  think(f, dt, H) { if (!H.tryAttack(f, 'hop')) H.chase(f, { stop: 1.4 }); }        // only on the machine that runs the world
}
```
Clips in `f_<id>.glb`: `idle`, `move`, one per attack, `hit`, `spawn` (optional), `stun` (optional). There is no death clip: when beaten the model bursts into its own faces (the crowd shader does it).
`a` (every machine): `a.f` the foe, `a.t`, `a.rand()`, `a.pt(ahead, side, up)`, `a.fx`, `a.sfx`, `a.after(s, fn)`,
`a.warn(shape, seconds, {at, yaw})` red danger area that fills up · `a.hurt(shape, damage, { kb, up, stun, slow })` hurts the beans in the shape (each machine checks its own bean) ·
`a.shoot({ from, dir|to, speed, r, dmg, life, color, size, arc, homing, model, onEnd })` · `a.dash(metres, seconds)` · `a.jump(metres ahead, height, seconds)` · `a.zone({ at, r, life, dps, slow, color })` · `a.summon(type, n, r)`.
`H` (only the host): `H.dt H.rand() H.beans() H.target(f) H.dist(f) H.angle(f) H.chase(f,{stop,speed,strafe,keep}) H.flee H.wander H.move(f,dx,dz,speed) H.face(f,bean|{x,z},rate) H.tryAttack(f,name,{range,cd}) H.attack(f,name) H.near(f,r) H.spawn(type,x,z,o)`.
Foe fields: `id type pos yaw vx vz hp max st('spawn'|'idle'|'attack'|'stun') t d{}` (`d` is yours, host only).
`onDeath(f, H)` (host) when it breaks, `onFall(f, run)` (every machine) at the same moment – for a zone or an effect that everybody has to see and feel, `onBlock(f, a)` (host) when a hit bounces off. `a.clip(name, {loop, fade, speed})` another clip in the middle of an attack. A clip `spawn` is played in full and does the whole appearance by itself.
Test: `tools/slot.sh node tools/film.mjs --foe scuttler --do snip --view side --out ...` (`--do think`, `spawn`, `stun`, `die`).

### 4.4 A boss file
Like an enemy (same `a` and `H`), but with its own animated model and more:
```js
export default { id: 'doodledoom', name: 'DOODLEDOOM', title: 'The Dawn Breaker', model: 'b_doodledoom', hp: 3200, r: 2.6, h: 6, scale: 1, colors, music: 'boss1',
  parts: [{ id: 'comb', bone: 'comb', r: .9, weak: 2 }, { id: 'mask1', bone: 'seg1', r: 1.1, hp: 400 }],     // spots that can be hit: weak = damage times 2; with hp they can break
  intro: { clip: 'intro', dur: 4, cam: [...], at: [...] },
  moves: { peck: {...}, ... },               // time lines as above; `cd`, `weight(b, H)` help to choose
  phases: [.66, .33], onPhase(b, n, a) {}, onPartBreak(b, id, a) {},
  think(b, dt, H) {},                        // host: move and choose
  tick(b, dt, a) {},                         // every machine: extra looks
  outro: { clip: 'die', dur: 3, at: [...] } }
```
More for bosses (enemies may use what makes sense for them):
- `H.attack(b, 'slam', data)`: `data` is a small plain object (`{x, z, side, n}`) that reaches every machine as `a.data`, so that warning, clip and hit agree everywhere.
- `b.bones[name]` (THREE.Bone) on every machine; `tick(b, dt, a)` and a move's own `tick(a, t, dt)` run after the animation of that frame, so they may move bones further. `b.clip(name, {loop, fade, speed})` plays a clip outside of a move.
- `a.host` (true on the machine that runs the world), `a.shake(strength, seconds)`, `a.prop(name)` = copy of an object from the boss's own glb, `a.add(object3D)` = into the scene (gone when the boss is gone; `a.remove(object3D)` earlier).
- `a.send(name, data)` runs `on[name](b, data, a)` of the boss file on every machine (any machine may call it).
- `b.targets`: list of extra things that weapons can hit: `{ id, pos, r, h, hit(info) }` (`info = { dmg, x, z, bean }`); `hit` runs on the machine of the bean that hit it.
- Forms: `forms: [{ model, hp, r, h, parts, moves, music, intro, think, tick, ... }, ...]`, `H.nextForm(b)` swaps the model, takes the next hp and plays that form's `intro`; hp 0 in a form that is not the last one calls `onEmpty(b, H)` instead of dying.
- Parts: `on(b)` (can it be hit now? asked on every machine), `b.parts[id].hp`, `H.mend(b, id)`; a broken part calls `onPartBreak(b, id, a)` on every machine.
- `H.stun(b, seconds)`: plays the loop `stun`, no attacks: the opening. `b.weakAll = 1.5` = damage factor while it is set (host sets it, everybody gets it).
- `a.guard(degrees, seconds)`: hits from that front angle bounce off (clang) and call `onBlock(b, a)` on the host.
- `a.hurt(shape, dmg, { kb, up, stun, slow, once: Set, y1: 1.2 })`: `once` for areas that move, `y1` = beans that jump higher are not hit. Shape `arc` may have an inner radius `r0`.
- `a.zone({ at, r, life, dps, slow, hole: true })`: `hole` = the floor is gone there: beans fall, take some damage and are put back at the rim. Bring your own look for the hole.

Every big attack: warning area on the ground + wind-up pose + sound, at least 0.7 s before it hurts. After heavy attacks the boss is open for 1.5-3 s (an opening is part of the design).
`pose(a, t, dt)` of a move runs after the animation of the frame (bend bones there). `body: false` = only the parts can be hit. Parts may also have `at` (offset from the bone), `name` and `show: false` (HUD), `share` (how much of the damage to a part with its own hp also hurts the boss, .5). `b.lift` = metres above the ground, `b.free = true` = you move `b.pos` yourself.
Test: `tools/slot.sh node tools/film.mjs --boss doodledoom --do peck --view game --out ...` (`--do intro`, `think`, `stun`, `die`, `--data '{...}'`).

Bosses are weaker to clever play, not only to damage: each has one thing the players can *do* (break masks, find the real one, ...).

---
## 5. The six weapons (7 forms each)
Every form must play differently, not just look different. Names are fixed, details may grow.

**Fists** (everybody, before the first weapon): jab, cross, hook, uppercut; RMB haymaker; air: knuckle drop. Must already feel great.

1. **greatblade - "Slab"**: huge chipped two-handed sword. Wide, slow, heavy arcs: right-left, left-right, overhead split. RMB **Big Wheel**: wind up, spin twice.
   - **a Sunsplitter** (SUN): golden blade split by light. Third hit throws a burning crescent. RMB rolling sun disc. Q *Daybreak*: pillars of light.
     - a1 **Dawnbringer**: twice as long, every swing throws crescents. R *High Noon*: a giant sword falls from the sky.
     - a2 **Eclipse**: black blade in a corona; crescents turn into slow black suns that drag enemies in and burst. R *Total Eclipse*: dark sky, a dozen cuts from everywhere.
   - **b Icebreaker** (ICE): blade of glacier; slams grow a line of ice spikes, hits freeze. RMB ice wall that explodes when hit. Q *Cold Snap*: freeze all around.
     - b1 **Winterheart**: every slam raises a ridge of ice; frozen enemies burst and freeze others. R *Ice Age*.
     - b2 **Shardstorm**: the blade breaks into nine floating pieces that follow the swings far out like a whip and circle you at rest. R *Thousand Cuts*.
2. **axes - "Nip & Tuck"**: two small hatchets. Five fast hits; every hit builds Frenzy (faster and faster until you stop). RMB both axes fly out and come back.
   - **a Cyclone Cutters** (WIND): hold LMB = spin like a top while you walk, pulling small ones in. RMB sends the spin off as a whirlwind. Q *Updraft*: everything goes up, then you dive.
     - a1 **Hurricane Crown**: you are the eye: a ring of axes and wind always turns around you and grows while you fight. R *Landfall*.
     - a2 **Skyshredders**: attacks jump you from enemy to enemy through the air. R *Twenty Cuts*: twenty jumps in three seconds.
   - **b Heartwood Hatchets** (WOOD): LMB throws axes that stay stuck in enemies (up to 8), RMB calls all back, tearing through. Q *Totem Tree*: plant a tree that throws axes.
     - b1 **Timberlord**: thrown axes grow into trees that fall on the enemies. R *TIMBER!*: one gigantic tree.
     - b2 **Hundredfold**: each axe splits in two every time it bounces. R *Axe Rain*.
3. **hammer - "Thumper"**: enormous mallet. Side, side, ground slam; hold the slam to charge. RMB **Leap Slam**.
   - **a Quakemaul** (EARTH): slams tear a crack forward and push up stone pillars. Q *Fault Line*.
     - a1 **Worldbreaker**: every slam has two aftershocks that go further out; R *Continental*: rip out a piece of the ground and throw it.
     - a2 **Vulcan**: slams open vents that spit lava rocks and leave pools. R *Eruption*.
   - **b Thunderhead** (STORM): light and fast; hits jump as lightning. RMB throw it, it returns with a thunderbolt. Q *Rod*: plant it, lightning strikes around it while you use your fists.
     - b1 **Stormsinger**: a storm cloud follows you and strikes what you hit. R *Judgement*.
     - b2 **Magnetar**: pulls enemies together, throws them apart (RMB switches). R *Collapse*: a small black star.
4. **scythe - "Long Harvest"**: tall, wide half circles with a rhythm; the outer third of the reach hurts 1.6 times more. RMB **Reel In**: hook everybody towards you.
   - **a Wisplight** (SPIRIT): beaten enemies free small lights that hunt others. Q *Call Home*: all lights rush in and burst.
     - a1 **Ghost Parade**: the lights become little ghost beans that march and fight. R *Parade*: a stampede.
     - a2 **Last Harvest**: hits mark enemies; the last hit of the combo cuts all marked ones at once, wherever they are. R *Reaping Day*.
   - **b Moonwheel** (MOON): the third hit throws the scythe as a wheel that comes back; RMB keeps it spinning on the spot. Q *Moonrise*: a moon rises and drops.
     - b1 **Twin Crescents**: two wheels always circle you, LMB sends them out. R *Full Moon*.
     - b2 **Hourcutter**: the blade is a clock hand: every hit happens again 1.5 s later; RMB stops time in a bubble. R *Rewind*: all damage of the last five seconds again.
5. **chainball - "Wrecker"**: spiked ball on a chain. Hold LMB to swing it round and round, wider and faster; let go to hurl it. Tap = overhead smash. RMB **Yank**: pull yourself to the ball.
   - **a Comet Flail** (FIRE): burning ball, leaves fire, hurls hit like meteors. Q *Meteor Shower*.
     - a1 **Planetfall**: a small planet with rings: enemies fall towards it, it grows with every kill. R *Orbital Drop*.
     - a2 **Binary**: two suns on two chains; when they meet they burst. R *Supernova*.
   - **b Deep Anchor** (SEA): a coral-grown anchor; swings bring waves, smashes make whirlpools. Q *Undertow*.
     - b1 **Krakenhook**: smashes call tentacles that stay and slap. R *Kraken*.
     - b2 **Tidebreaker**: you ride your own wave through the enemies. R *Tsunami*.
6. **mitts - "Big Mitts"**: huge gauntlets, the fists grown up. Fast punches, uppercut that lifts, hits on lifted enemies juggle them. RMB **Haymaker**: hold to charge.
   - **a Rocket Mitts** (ROCKET): the fists fly off and come back. RMB grab an enemy and throw it. Q *Barrage*.
     - a1 **Fist Squadron**: eight small flying fists punch on their own. R *Fist Rain*.
     - a2 **Titan Hands**: two giant see-through hands copy what you do. R *Applause*: they clap.
   - **b Drill Knuckles** (DRILL): hold LMB to drill straight through enemies. RMB dig down and burst up elsewhere. Q *Jackhammer*.
     - b1 **Core Driver**: tunnels glow and explode behind you. R *Geyser*.
     - b2 **Bass Breakers**: gauntlets with speakers: every punch is a sound wave, punches on the beat are bigger. R *Drop It*.

## 6. Upgrades
About 45 (`js/game/upgrades.js`), four rarities, up to three steps each; every one changes *how it plays*, not only a number: elements (ember, frost, static, twister, aftershock), flow (echo strike, grand finale, running start,
domino, clean cut), movement (razor roll, last second, bean bounce, left behind), survival (shell, thorns, sip of life, second wind, warm soup), helpers (shard halo, little buddy, old friend, falling stars), risk and luck (glass bean, cornered, wild card, lucky pebble).

When power-ups come (level up or chest), nobody can choose for the first 3 seconds (`CALM` in `js/ui/cards.js`): a blow meant for an enemy must not pick a card. The player must not see it: no clock, no grey cards, no sound. One click chooses. Weapons and the paths at level 10 and 20 can be chosen at once. When the time in a party runs out, the choice is made anyway.

The ultimate never charges itself: not while it runs, and not by enemies that fall within 1.5 s after it hit them (`ultAt`).

## 7. Enemies
| Region | id | What |
|---|---|---|
| 1 | `chipper` | small hopping wedge with two legs, comes in groups, nips |
| 1 | `burrgle` | spiky burr that curls up and rolls straight at you |
| 1 | `beakon` | lantern-beaked bird on long legs, keeps its distance, spits light shards |
| 1 | `grumpstump` | tree-stump brute with one huge root arm, slow ground slams |
| 2 | `scuttler` | crab with a shield plate: hits from the front bounce off, go round or hit hard |
| 2 | `sandfin` | swims under the sand (only the fin shows), leaps out |
| 2 | `totemite` | a stack of three hopping masks; the stack falls apart into three when beaten |
| 2 | `pricklefist` | boxing cactus, long punch combos |
| 3 | `glazewing` | glass bat, swoops in curves |
| 3 | `glassknight` | thin knight with a lance, charges in a line, mirror shield |
| 3 | `fusewick` | walking lantern-candle, runs at you and bursts |
| 3 | `frostweaver` | many-legged caster, slow fields and ice bolts |
| 4 | `chiselguard` | royal guard with a chisel halberd, sweeping combos |
| 4 | `sandclock` | floating hourglass that speeds up everybody near it; beat it first |
**Champions** ("Gilded"): any enemy, bigger, golden and crowned, with one extra trick (splits, shields, leaves fire, haste, frost). They drop a chest with a better card.

## 8. Bosses
1. **DOODLEDOOM, the Dawn Breaker** (`doodledoom`, region 1): a giant rooster. Teal, navy and gold with a coral sunburst comb (never white with red tips). Peck combo, feather volley (fans of blades on the ground),
   crow (sound cone), wing gust, egg bombs that hatch chippers, sunrise dive. When it crows its throat glows: hit it then and it chokes (open for 3 s).
2. **TOTEMPEST** (`totempest`, region 2): a serpent of stacked totem masks that dives through the sand. Each mask is a power (fire, wind, stone, thunder); break a mask and that attack is gone. Circles the arena, bursts up under you.
3. **MADAME PRISM** (`prism`, region 3): a tall crystal dancer on one point, skirts of glass blades. Spins across the ice, splits into mirror copies (only the real one casts a coloured shadow), bends beams of light through prisms on the field that players can turn or break.
4. **THE UNFINISHED KING** (`king`, region 4): phase 1 he sits half free in his throne, 26 m tall, above the edge of the arena: huge hands slam, sweep and flick; break the clamps on his hands to make him bow so his crown can be hit.
   Phase 2 he carves himself free: a 10 m knight-king in marble, gold and a navy cloak, with a chisel as a sword. He cuts pieces out of the floor. Phase 3 the shell breaks: the rose-glowing unfinished heart, fast and desperate, and he throws parts of himself. Beaten, he sits down, looks at the beans, and lets go of the chisel.

## 9. Effects - `js/fx/fx.js`
`new Fx(scene, { groundAt(x, z), camera })`, `fx.update(dt)`, `fx.clear()`, `fx.quality = 0..3`. `at`, `from`, `to` are Vector3 (never kept, always copied), colours are `'#rrggbb'`. Everything is pooled and instanced: 300 calls per second must be fine.
```
fx.slash({ at, yaw, r, w, from, to, tilt, pitch, color, core, life, kind })      the arc of a swing: from..to in degrees (0 = ahead, + = left), kinds steel fire ice void wind light water spirit moon
fx.hit({ at, dir, size, color, kind })          impact: steel blunt crit glass wood metal fire ice bolt void light
fx.shards({ at, n, color|colors, speed, up, size, life, spread, dir, grav, glow })   flying facets that bounce
fx.ring({ at, r, w, h, color, life, kind })     shock ring on the ground: dust glow rock ice water
fx.wave({ at, yaw, len, w, h, color, life, kind })   a wall that runs forward: rock ice water fire light
fx.crack({ at, yaw, len | r, w, color, glow, life })
fx.spikes({ at, yaw, len | r, n, h, color, glow, life, kind })   grow out of the ground, one after the other: rock ice crystal wood
fx.bolt({ from, to, color, w, life, forks, jag })     fx.strike({ at, color, r, h })      lightning
fx.pillar({ at, r, h, color, life })     fx.boom({ at, r, color, color2, life })       light column, faceted explosion
fx.puff({ at, n, color, size, life, up, spread })     dust and smoke made of facets
fx.flame / fx.swirl / fx.orb / fx.aura ({ at | follow, r, h, color, life, ... })  -> handle { pos, stop() }
fx.beam({ from, to, w, color, life }) -> handle { set(from, to), stop() }
fx.trail({ base(), tip(), color, core, life, width }) -> handle { stop() }     ribbon between two moving points (functions that return a Vector3)
fx.ghost(object3D, { color, life })      fading coloured copy of a model as it stands now
fx.light({ at, color, power, r, life })  short light (few at a time)
fx.decal({ at, r, yaw, kind, life })     scorch frost crater puddle glyph
fx.num({ at, text, kind })               hit crit hurt heal info miss big
fx.warn({ circle | arc | line | ring, r, w, at, yaw, time, color, hold }) -> handle { stop(), move(at, yaw) }     danger area that fills up until `time`
fx.xp / fx.heart are not here: pickups are game objects
```

## 10. Sound - `js/audio/audio.js`
`audio.start()` (after the first click), `audio.sfx(name, { vol, pitch, at /*Vector3*/, delay })`, `audio.listener(pos, yaw)`, `audio.music(name, { fade })`, `audio.intensity(0..1)`, `audio.volume({ master, music, sfx })`,
`audio.add({ name: (S, o) => { ... } })` so that weapon and boss files can bring their own sounds. All synthesised, no files. Names:
- UI: `ui_hover ui_click ui_back ui_open ui_close ui_error ui_buy ui_equip ui_ready ui_unready ui_join ui_leave ui_count ui_go`
- Run: `card_show card_hover card_pick card_legend reroll xp levelup weapon_get evolve_start evolve_pick evolve_done chest_open heart gate_open bridge region revive win lose glint`
- Bean: `step jump land dodge hurt lowhp down heal shield_on shield_break boing cheer`
- Fight: `swing_s swing_m swing_l punch hit_soft hit_mid hit_heavy hit_crit hit_metal hit_stone hit_glass hit_wood shatter_s shatter_m shatter_l clang block`
- Elements: `fire_on fire_burst ice_on ice_burst bolt_s bolt_l thunder wind_s wind_l quake_s quake_l lava splash wave magic_s magic_l light dark time_slow tick rocket drill bass bell chain roar_s roar_l`
- Enemies: `e_spawn e_warn e_nip e_roll e_shoot e_slam e_charge e_fuse e_boom e_cast e_punch e_shield e_time champion`
- Bosses: `boss_in boss_warn boss_phase boss_down dd_crow dd_peck dd_feather dd_gust dd_egg tt_dig tt_rise tt_mask tt_break tt_roar mp_spin mp_beam mp_split mp_shatter king_wake king_step king_slam king_sweep king_carve king_crack king_roar king_fall`
- Music: `lobby r1 r2 r3 r4 boss1 boss2 boss3 king1 king2 king3 win lose` (each reacts to `intensity`).

## 11. World - `js/world/world.js`
```
world = new World(engine); await world.load(progress)
world.region (0..3)   world.regions[i] = { name, center: Vector3, radius, entry: Vector3, bossSpot: Vector3, mood }
world.setRegion(i)          show it (and its neighbours), far things as silhouettes      world.mood(i, seconds)   blend sky, light, fog
world.groundY(x, z)         world.push(pos, r) -> bool     push a Vector3 out of walls, props and the edge
world.free(x, z, r) -> bool     world.flow.dir(x, z, out)  way to the nearest bean around obstacles     world.flow.update(beans)
world.spots(n, from, min, max) -> [Vector3]    good places to appear near beans, inside the region
world.openGate(i)           the bridge from region i to i+1 builds itself       world.onBridge(x, z)
world.king(state)           the figure far away: 'sleep' 'eyes' 'head' 'stand' 'gone'
world.update(dt, camera)    world.quality(0..3)     world.reset()
```
Regions are open places (radius about 45-55 m) with a few landmarks and obstacles, gently uneven ground, clear edges. Nothing taller than 1.2 m may stand between the usual camera and the beans without fading out.

## 12. Interface - `js/ui/ui.js`
`ui = new UI(app)`; the game calls the UI, the UI calls `app.act.<name>(...)`. See the top of `js/ui/ui.js` for the exact list (the interface owner writes it there; the director fits the game to it).

## 13. Party
PeerJS (WebRTC) like Bean Dungeons: the leader's browser runs the enemies; every bean is moved by its own player; every machine finds its own hits and sends them to the leader. Codes like `BEAN42`, link `?join=BEAN42`, and friends of the site account (`/account.js`) can press Join.

## 14. State of the game, tests and releases
**Version 1 is on the site (28 December 2026).** Everything above is built: 4 regions, 14 enemies + the Totemask, 4 bosses, 6 weapons with 7 forms each, 48 upgrades, normal game (20 min) and Quick Game (10 min), lobby, locker, party of four.

**Tests** (from `games/knucklebeans`; browser tests go through `tools/slot.sh`, at most two at a time)
| What | Command |
|---|---|
| Whole games with a robot, no browser | `node tools/balance.mjs --mode normal --runs 3 --weapon axes --form b,b1` (`KB_LAZY=.4` plays more like a person) |
| Playing together, no browser | `node tools/online.mjs --test basic,pause,choice,late,down,leave,end` and `--test boss --boss king`, `--n 4 --lag 120`, `--test long` |
| Every screen and button | `tools/slot.sh node tools/uitest.mjs` |
| World, sound | `tools/slot.sh node tools/worldtest.mjs`, `tools/slot.sh node tools/audiocheck.mjs` |
| Pictures | `tools/play.mjs`, `tools/film.mjs`, `tools/party.mjs`, `tools/uishot.mjs`, `tools/worldshot.mjs` |

With 120 ms of delay `online.mjs` reports enemies about 0.9 m apart: that is the delay itself, not a fault. A single difference that is gone at the next check is a message that was still on its way.

**Release:** `node tools/stamp.mjs`, `node tools/stamp.mjs --check`, commit, move `main` forward. Without a new stamp browsers keep old files.

**Balance:** robots that play well win about 2 of 3 games, robots that play like people a little under half. Most games are lost to the King or to Doodledoom.

**Not measured or not built**
- Frame rate on a real graphics card and the sound by ear: only checked with numbers.
- Parties were tried between two real browser pages with the PeerJS library and a PeerJS server on the test machine, not with the public PeerJS server. Invitations between friends with accounts have not been tried against the real account service either.
- If the leader leaves, the run is over for everybody (no change of host).
- Idea for later: harder "Crown" levels after a win (`r.hard` in `director.js` is already there for it).

## 15. Maps
The game has several maps; everything in this file is true for all of them, the names of regions, enemies and bosses in it belong to map 1 (`climb`). How a map is made, and what the others are like: `MAPS.md`. The map a player chose is in the save (`map`), in a party the leader's map counts. The MAP button, the window with the pictures and the film of the wheel: `MAPS.md` 8.
