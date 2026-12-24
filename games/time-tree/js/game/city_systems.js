// Everything that lives and happens in Neon City: the glitched machines (city_enemies.js) in camps round the
// dead Heartline Relays and out in the dark districts, the Viridian Cells and the relays themselves
// (relays.js), the people of the city (city_people.js, city_talk.js), AEGIS the guardian machine (aegis.js)
// and the rides (city_rides.js): Sparrow, the hoverboard Rook builds round AEGIS's gravity core (board.js), and
// the Lark, Vesper's flying car, with her Sky Rings over Glimmer Bay (car.js, skyrings.js).
import { KINDS, Spawner } from '../actors/enemies.js';
import { CITY_ENEMIES } from '../actors/city_enemies.js';
import { Relays, RELAY_CAMPS } from './relays.js';
import { RELAY_IDS, RELAY_INFO, openSpot } from '../world/city_relays.js';
import { NoCritters } from './stubs.js';
import { Aegis } from '../actors/aegis.js';
import { CityRides } from './city_rides.js';
import { cityPeople } from './city_people.js';
import { CityGuide } from './city_guide.js';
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
// the other camps: [id, near x, near z, who, zone (stays empty once healed) or null (comes back), what one of them carries (then they stay until
// somebody has got it)]
const OTHERS = [
  ['city-yards-b', -640, -980, [['sentinel', 1], ['drone', 1]], 'yards', 'cell-yards'],   // carrying a Viridian Cell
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

export function cityCamps(era) {
  const camps = [];
  for (const id of RELAY_IDS) {
    const R = era.relays[id];
    camps.push({ id: RELAY_CAMPS[id], x: R.x, z: R.z, r: 11, list: GUARDS[id], zone: RELAY_INFO[id].zone, wake: id === 'relaylabs' ? 90 : 110 });
  }
  for (const [id, x, z, list, zone, keeps] of OTHERS) {
    const [cx, cz] = openSpot(era, x, z, 160, 7);
    camps.push(Object.assign({ id, x: cx, z: cz, r: 12, list }, zone ? { zone } : { respawn: 160 }, keeps ? { keeps } : null));
  }
  return camps;
}

export function citySystems(app, era) {
  const spawner = new Spawner(app, cityCamps(era));
  const relays = new Relays(app, era);
  era.guide = new CityGuide(app, era);      // (the quest marker leads to the grav-lifts)
  era.shrines = {}; for (const id of RELAY_IDS) era.shrines[id] = relays.shrines[id].s;
  const sys = {
    town: cityPeople(app, era), spawner, critters: new NoCritters(), restore: relays, boss: new Aegis(app, era), riding: new CityRides(app, era),
    // every time Sprig arrives: the relays and cells as the save says; a new game empties the camps
    enter() {
      if (sys.seenProg !== app.prog) { if (sys.seenProg) for (const c of spawner.camps) { c.cleared = false; c.timer = 0; } sys.seenProg = app.prog; }
      relays.sync(false);
      // (a save from before the city's people came: the walk was done, so Vesper is next)
      const q = app.quests; if (q && q.state('neon') === 'done' && q.state('cells') === -1) q.start('cells');
      // (AEGIS freed, its core still in the bag: Rook is waiting)
      if (q && q.state('aegis') === 'done' && q.state('board') === -1 && !app.prog.flags.hoverboard) q.start('board');
      // (the whole city lit: Vesper has a car to show Sprig)
      if (q && q.state('heartlines') === 'done' && q.state('lark') === -1) q.start('lark');
      sys.riding.sync();
    }
  };
  sys.seenProg = app.prog;
  return sys;
}
