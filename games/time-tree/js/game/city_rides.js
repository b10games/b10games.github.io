// What Sprig can ride in Neon City: Sparrow the hoverboard (H, board.js) and the Lark, Vesper's flying car
// (E beside it, C to call it, car.js), with the Sky Rings over Glimmer Bay to fly it through (skyrings.js).
// To the rest of the game this is one "riding" like the forest's steed: H calls the board, the E prompt is the
// car's, and whichever Sprig is on is P.ride.
import { BoardRiding } from '../actors/board.js';
import { Lark } from '../actors/car.js';
import { SkyRings } from './skyrings.js';

export class CityRides {
  constructor(app, era) {
    this.app = app; this.era = era;
    this.board = new BoardRiding(app, era);
    this.lark = new Lark(app, era);
    this.rings = new SkyRings(app, era);
    this.steed = null;
  }
  // the H button: the board (or a polite word from Glimmerhorn before there is one)
  get ready() { return this.board.ready; }
  get has() { return this.board.has; }
  get icon() { return this.board.icon; }
  get name() { return this.board.name; }
  get on() { return this.board.on || this.lark.on; }
  // the C button: the car, once it is awake
  get carReady() { return this.lark.has; }
  call() { this.board.call(); }
  callCar(quiet) { this.lark.call(quiet); }
  // the E prompt beside the car
  get mount() { return this.lark; }
  canMount() { return this.lark.canUse(this.app.player); }
  mountUp() { this.lark.use(); }
  dismount(quiet) { const P = this.app.player; if (P.ride && P.ride.dismount) P.ride.dismount(quiet); }
  thrown() { const P = this.app.player; if (P.ride && P.ride.thrown) P.ride.thrown(); }
  build(rook) { this.board.build(rook); }
  // when Sprig arrives (a new game puts the car back to sleep on its pad)
  sync() { this.lark.sync(); this.rings.stop(); }
  update(dt) {
    this.board.update(dt); this.lark.update(dt);
    this.rings.update(dt, this.lark.on && this.app.era === this.era ? this.lark : null);
  }
  mapMarks() { return this.lark.mapMarks().concat(this.rings.mapMarks()); }
}
