// Everything that lives and happens in the Sky Isles: camps of Gloom creatures out on the isles, the Aria
// Crystals and the five Windharps (harps.js), and the people of Aerie and the temple (sky_people.js).
// There is no boss here yet, and nothing to ride: Glimmerhorn stayed in the forest, a thousand years from now.
import { KINDS, Spawner } from '../actors/enemies.js';
import { SKY_ENEMIES } from '../actors/sky_enemies.js';
import { Harps, HARP_IDS } from './harps.js';
import { aerieTown, templeTown, TownGroup } from './sky_people.js';
import { NoCritters, NoBoss } from './stubs.js';

Object.assign(KINDS, SKY_ENEMIES);

// where the creatures are. A camp with a zone stays empty once that patch of Gloom is healed; the others
// come back a while after they are driven off (somewhere to find feathers, wool and scales)
export const SKY_CAMPS = [
  // guarding the five silent harps
  { id: 'sky-dawn', x: 238, z: -175, r: 9, list: [['gloomling', 3]], zone: 'dawn', wake: 95 },
  { id: 'sky-sun', x: -360, z: 520, r: 10, list: [['gloomling', 2], ['harrier', 1]], zone: 'sun' },
  { id: 'sky-glass', x: -780, z: -150, r: 10, list: [['shardling', 2]], zone: 'glass' },
  { id: 'sky-gale', x: 735, z: -310, r: 10, list: [['stormling', 2], ['harrier', 1]], zone: 'gale' },
  { id: 'sky-gold', x: 760, z: 620, r: 10, list: [['harrier', 2], ['gloomling', 1]], zone: 'gold' },
  // the dark places
  { id: 'sky-storm-a', x: 900, z: -440, r: 22, list: [['stormling', 3]], zone: 'storm' },
  { id: 'sky-storm-b', x: 990, z: -540, r: 22, list: [['harrier', 2], ['stormling', 1]], zone: 'storm' },
  { id: 'sky-hollows-a', x: -662, z: -446, r: 18, list: [['shardling', 3]], zone: 'hollows' },
  { id: 'sky-hollows-b', x: -600, z: -330, r: 18, list: [['murkwisp', 2], ['gloomling', 2]], zone: 'hollows' },
  { id: 'sky-rook-a', x: -1030, z: 170, r: 18, list: [['gloomling', 4]], zone: 'rookery' },
  { id: 'sky-rook-b', x: -1075, z: 95, r: 12, list: [['brute', 1], ['gloomling', 2]], zone: 'rookery' },
  // out in the open
  { id: 'sky-sunfield', x: -620, z: 330, r: 26, list: [['harrier', 2]], respawn: 120 },
  { id: 'sky-orchard', x: 880, z: 470, r: 20, list: [['harrier', 1], ['gloomling', 2]], zone: 'gold' },
  { id: 'sky-shards', x: -700, z: -430, r: 16, list: [['shardling', 2]], respawn: 140 },
  { id: 'sky-squall', x: 880, z: -400, r: 18, list: [['stormling', 2]], respawn: 140 }
];

// Glimmerhorn can't come: a polite no when Sprig whistles for him
class SkyRiding {
  constructor(app) { this.app = app; this.on = false; this.steed = null; }
  get ready() { return !!this.app.prog.flags.glimbond; }
  get mount() { return null; }
  update() {} canMount() { return false; } mountUp() {} dismount() {} thrown() {}
  call() { this.app.hud.toast('Glimmerhorn can\'t hear you here. He is in the <b>Magic Forest</b>, a thousand years from now.', '#ffe6a0'); this.app.bus.emit('nope'); }
}

export function skySystems(app, era) {
  const spawner = new Spawner(app, SKY_CAMPS);
  const harps = new Harps(app, era);
  era.shrines = {}; for (const id of HARP_IDS) era.shrines[id] = harps.shrines[id].s;
  const town = new TownGroup([aerieTown(app, era), templeTown(app, era)]);
  const sys = {
    town, spawner, critters: new NoCritters(), restore: harps, boss: new NoBoss(), riding: new SkyRiding(app),
    // every time Sprig arrives: the harps, crystals and bridges as the save says; a new game empties the camps
    enter() {
      if (sys.prog !== app.prog) { if (sys.prog) for (const c of spawner.camps) { c.cleared = false; c.timer = 0; } sys.prog = app.prog; }
      harps.sync(false);
      const q = app.quests; if (q.state('dawn') === 'done' && q.state('silent') === -1) q.start('silent');
    }
  };
  sys.prog = app.prog;
  return sys;
}
