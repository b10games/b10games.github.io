// Everything that lives and happens in Neon City: the glitched machines (city_enemies.js) in camps round the
// dead Heartline Relays and out in the dark districts, the Viridian Cells and the relays themselves
// (relays.js), and the people of the city (city_people.js, city_talk.js). The guardian machine and the rides
// come next (see ROADMAP.md).
import { KINDS, Spawner } from '../actors/enemies.js';
import { CITY_ENEMIES } from '../actors/city_enemies.js';
import { Relays, RELAY_CAMPS } from './relays.js';
import { RELAY_IDS, RELAY_INFO, openSpot } from '../world/city_relays.js';
import { NoCritters } from './stubs.js';
import { Aegis } from '../actors/aegis.js';
import { cityPeople } from './city_people.js';
import './city_talk.js';

Object.assign(KINDS, CITY_ENEMIES);

// what guards each relay: the first ones are gentle, the far ones hard
const GUARDS = {
  relaylabs: [['drone', 2]],
  relaybay: [['drone', 1], ['holo', 1]],
  relaypark: [['hound', 2]],
  relaystation: [['hound', 2], ['drone', 1]],
  relayheights: [['drone', 2], ['holo', 1]],
  relayyards: [['hound', 2], ['drone', 1]],
  relaylow: [['hound', 2], ['holo', 2]],
  relayarena: [['sentinel', 1], ['hound', 1]]
};
// the other camps: [id, near x, near z, who, zone (stays empty once healed) or null (comes back)]
const OTHERS = [
  ['city-yards-b', -640, -980, [['sentinel', 1], ['drone', 1]], 'yards'],   // carrying a Viridian Cell
  ['city-low-b', -1240, 60, [['hound', 3]], 'low'],
  ['city-low-c', -1060, -200, [['holo', 2], ['drone', 1]], 'low'],
  ['city-heights-b', 300, -1250, [['drone', 2], ['hound', 1]], 'heights'],
  ['city-station-b', 1280, 760, [['drone', 2]], 'station'],
  ['city-labs-b', 900, -520, [['hound', 1], ['drone', 1]], 'labs'],
  ['city-arena-b', -1000, 380, [['hound', 2]], 'arena'],
  ['city-park-b', -820, 840, [['holo', 2]], 'park'],
  // out where the Gloom is thin, coming back after a while (somewhere to find circuits and scrap)
  ['city-rail', 560, 260, [['drone', 2]], null],
  ['city-scrap', -360, -560, [['hound', 2]], null],
  ['city-glitch', 420, -820, [['holo', 1], ['drone', 1]], null]
];

// Glimmerhorn can't come: a polite no when Sprig whistles for him
class CityRiding {
  constructor(app) { this.app = app; this.on = false; this.steed = null; }
  get ready() { return !!this.app.prog.flags.glimbond; }
  get mount() { return null; }
  update() {} canMount() { return false; } mountUp() {} dismount() {} thrown() {}
  call() { this.app.hud.toast('Glimmerhorn can\'t hear you here. He is in the <b>Magic Forest</b>, eleven thousand years ago.', '#ffe6a0'); this.app.bus.emit('nope'); }
}

export function cityCamps(era) {
  const camps = [];
  for (const id of RELAY_IDS) {
    const R = era.relays[id];
    camps.push({ id: RELAY_CAMPS[id], x: R.x, z: R.z, r: 11, list: GUARDS[id], zone: RELAY_INFO[id].zone, wake: id === 'relaylabs' ? 90 : 110 });
  }
  for (const [id, x, z, list, zone] of OTHERS) {
    const [cx, cz] = openSpot(era, x, z, 160, 7);
    camps.push(Object.assign({ id, x: cx, z: cz, r: 12, list }, zone ? { zone } : { respawn: 160 }));
  }
  return camps;
}

export function citySystems(app, era) {
  const spawner = new Spawner(app, cityCamps(era));
  const relays = new Relays(app, era);
  era.shrines = {}; for (const id of RELAY_IDS) era.shrines[id] = relays.shrines[id].s;
  const sys = {
    town: cityPeople(app, era), spawner, critters: new NoCritters(), restore: relays, boss: new Aegis(app, era), riding: new CityRiding(app),
    // every time Sprig arrives: the relays and cells as the save says; a new game empties the camps
    enter() {
      if (sys.prog !== app.prog) { if (sys.prog) for (const c of spawner.camps) { c.cleared = false; c.timer = 0; } sys.prog = app.prog; }
      relays.sync(false);
      // (a save from before the city's people came: the walk was done, so Vesper is next)
      const q = app.quests; if (q && q.state('neon') === 'done' && q.state('cells') === -1) q.start('cells');
    }
  };
  sys.prog = app.prog;
  return sys;
}
