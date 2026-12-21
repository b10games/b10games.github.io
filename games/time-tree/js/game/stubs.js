// Stand-ins for the systems an age doesn't have (yet): nobody to talk to, no camps of creatures, no shrines,
// no boss, nothing to ride. They answer every question the game asks with "nothing here", so an age can be
// visited before its people and creatures are added.
import { THREE } from '../core/engine.js';

export class NoTown { constructor() { this.people = []; } find() { return null; } talkTarget() { return null; } update() {} }
export class NoSpawner { constructor() { this.camps = []; } update() {} reset() {} }
export class NoCritters { update() {} clear() {} welcome() {} }
export class NoRestore {
  constructor() { this.shrines = {}; this.seeds = []; }
  update() {} near() { return null; } promptFor() { return { html: '', act: false }; } rest() {} plant() {}
  sync() {} healed() { return false; } sealed() { return false; } count() { return 0; } drop() {}
}
export class NoBoss {
  constructor() { this.awake = false; this.alive = false; this.freed = false; this.state = 'none'; this.pos = new THREE.Vector3(0, -9999, 0); this.r = 0; }
  targets() { return []; }
  update() {} reset() {} sync() {}
}
export class NoRiding {
  constructor() { this.on = false; this.ready = false; this.steed = null; }
  get mount() { return null; }
  update() {} canMount() { return false; } mountUp() {} dismount() {} call() {} thrown() {}
}
// the full set, for an age with none of its own yet
export function noSystems() { return { town: new NoTown(), spawner: new NoSpawner(), critters: new NoCritters(), restore: new NoRestore(), boss: new NoBoss(), riding: new NoRiding() }; }
