// Everything that lives and happens in the Sky Isles: camps of Gloom creatures out on the isles, the Aria
// Crystals and the five Windharps (harps.js), and the people of Aerie and the temple (sky_people.js).
// There is no boss here yet, and nothing to ride: Glimmerhorn stayed in the forest, a thousand years from now.
import { KINDS, Spawner } from '../actors/enemies.js';
import { SKY_CAMPS } from '../world/sky_camps.js';
import { SKY_ENEMIES } from '../actors/sky_enemies.js';
import { Harps, HARP_IDS } from './harps.js';
import { aerieTown, templeTown, TownGroup } from './sky_people.js';
import { NoCritters, NoBoss } from './stubs.js';

Object.assign(KINDS, SKY_ENEMIES);

export { SKY_CAMPS };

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
