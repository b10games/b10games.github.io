// Everything that lives and happens in the Sky Isles: camps of Gloom creatures out on the isles, the Aria
// Crystals and the five Windharps (harps.js), the people of Aerie and the temple (sky_people.js), and Mournwing,
// the storm that weeps, in the crown of Stormcrown (actors/roc.js; her quest and words are in roc_story.js).
// To ride there is Nimbus, the young cloud dragon (actors/dragon.js), once it is a friend (nimbus_story.js).
import { KINDS, Spawner } from '../actors/enemies.js';
import { SKY_CAMPS } from '../world/sky_camps.js';
import { SkyGuide } from './sky_guide.js';
import { SKY_ENEMIES } from '../actors/sky_enemies.js';
import { Harps, HARP_IDS } from './harps.js';
import { aerieTown, templeTown, galeTown, TownGroup } from './sky_people.js';
import { NoCritters } from './stubs.js';
import { Roc } from '../actors/roc.js';
import { DragonRiding } from '../actors/dragon.js';
import './gale_story.js';
import './roc_story.js';
import './nimbus_story.js';
import './pearl_story.js';

Object.assign(KINDS, SKY_ENEMIES);

export { SKY_CAMPS };

// Halcyon, once she is free: on the floor of the crown, or up at her nest
class BirdTalk {
  constructor(app) { this.app = app; this.people = []; }
  update() {}
  bird() { const B = this.app.boss; return B && B.id === 'mournwing' && B.state === 'free' && B.canTalk ? B : null; }
  find(id) { const B = id === 'halcyon' && this.bird(); return B ? B.talker() : null; }
  talkTarget(P) { const B = this.bird(); if (!B) return null; const d = Math.hypot(P.x - B.pos.x, P.z - B.pos.z); return d < B.talkR && Math.abs(P.y - B.gy) < 5 ? B.talker() : null; }
}

// Nimbus, before it is a steed: sing with it, play with it (E close to it). Afterwards: the nest, its eggs, the two
// hatchlings, and what can be read in the places that only wings can reach
class DragonTalk {
  constructor(app) { this.app = app; this.people = []; }
  update() {}
  find() { return null; }
  talkTarget(P) { const R = this.app.riding, t = R && R.tale; return t && this.app.era === t.era && !this.app.player.ride ? t.talker(P) || R.pearls.talker(P) : null; }
}

export function skySystems(app, era) {
  const spawner = new Spawner(app, SKY_CAMPS);
  const harps = new Harps(app, era);
  era.shrines = {}; for (const id of HARP_IDS) era.shrines[id] = harps.shrines[id].s;
  era.guide = new SkyGuide(app, era);      // (the quest marker leads from isle to isle)
  const town = new TownGroup([aerieTown(app, era), templeTown(app, era), galeTown(app, era), new BirdTalk(app), new DragonTalk(app)]);
  const sys = {
    town, spawner, critters: new NoCritters(), restore: harps, boss: new Roc(app, era), riding: new DragonRiding(app, era),
    // every time Sprig arrives: the harps, crystals and bridges as the save says; a new game empties the camps
    enter() {
      if (sys.seenProg !== app.prog) { if (sys.seenProg) for (const c of spawner.camps) { c.cleared = false; c.timer = 0; } sys.seenProg = app.prog; }
      harps.sync(false); era.guide.reset();
      const q = app.quests; if (q.state('dawn') === 'done' && q.state('silent') === -1) q.start('silent');
      // (a save from before the bird came: the harps all sing, so she is next)
      if (q.state('eye') === 'done' && q.state('roc') === -1 && !app.prog.flags.roc) q.start('roc');
      sys.boss.sync(); sys.riding.enter();
    }
  };
  sys.seenProg = app.prog;
  return sys;
}
