// Everything that happens on the Last Evening: his three pages and what climbs out of them, the twelve things on his
// stones, the edge that leads back to where you came from (keeping.js), the ink that wanders about on the still water
// between the isles (actors/inkling.js), and a whistle that nobody can hear.
import { KINDS, Spawner } from '../actors/enemies.js';
import { END_ENEMIES } from '../actors/inkling.js';
import { NoCritters, NoRestore, NoBoss, NoRiding } from './stubs.js';
import { Keeping } from './keeping.js';
import { arrivalFilm } from './end_films.js';
import './end_story.js';

Object.assign(KINDS, END_ENEMIES);

// ink that has run off the edge of his pages: [id, x, z, who]. (It stays away once everything is over.)
const CAMPS = [
  ['end-a', -100, 214, [['inkling', 2]]],
  ['end-b', 118, 170, [['inkling', 2]]],
  ['end-c', -130, 60, [['scribe', 1], ['inkling', 1]]],
  ['end-d', 40, 96, [['inkling', 3]]],
  ['end-e', 262, 30, [['scribe', 2]]]
];

// nobody lives here. What can be read, picked up or let go answers instead of people
class EndTown {
  constructor(app, E, keeping) { this.app = app; this.E = E; this.k = keeping; this.people = []; }
  find() { return null; }
  talkTarget(p) { return this.k.near(p); }
  update(dt) {
    const app = this.app, F = app.prog.flags; this.k.update(dt, app.wdt || 0);
    // the first time: look at it
    if (app.state === 'play' && !F.endVisited && !app.travelling && app.player.mode !== 'ko') arrivalFilm(app, this.E, () => { F.endVisited = 1; app.save(); });
  }
}
// H: a long way from everybody
class EndRiding extends NoRiding {
  constructor(app) { super(); this.app = app; this.t = 0; }
  update(dt) {
    const app = this.app; if ((this.t -= dt) > 0 || app.state !== 'play' || app.player.mode === 'ko' || !app.input.pressed('KeyH')) return;
    const S = app.prog.end || {}, P = app.player.pos; this.t = 4; app.bus.emit('steedCall', {}); if (app.era.sea) app.era.sea.ring(P.x, P.z, 1.1);
    setTimeout(() => { if (app.era.id === 'end') app.hud.toast(S.done ? 'The whistle goes out over the water, and a long way off <b>something answers</b>.' : 'The whistle goes out over the water. Nobody answers. <b>It is too far.</b>', '#ffd9a0'); }, 900);
  }
}

export function endSystems(app, era) {
  const keeping = new Keeping(app, era), spawner = new Spawner(app, CAMPS.map(([id, x, z, list]) => ({ id, x, z, r: 10, list, zone: 'x', wake: 46, respawn: 240 })));
  const sys = {
    keeping, town: new EndTown(app, era, keeping), spawner, critters: new NoCritters(), restore: new NoRestore(), boss: new NoBoss(), riding: new EndRiding(app),
    mapMarks: () => keeping.marks(),
    enter() {
      if (sys.prog !== app.prog) { if (sys.prog) for (const c of spawner.camps) { c.cleared = false; c.timer = 0; } sys.prog = app.prog; }
      keeping.sync();
    }
  };
  sys.prog = app.prog;
  return sys;
}
