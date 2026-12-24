// What can carry Sprig through the Magic Forest: Glimmerhorn the stag (actors/riding.js) and Burdock the beetle
// (actors/beetle.js). H calls whoever came last; held down it shows them all in a row, the wheel or 1 2 3 goes to
// another one, and letting go calls it. To the rest of the game it is one "riding", like the city's (city_rides.js).
import { Riding } from '../actors/riding.js';
import { BeetleRiding } from '../actors/beetle.js';

const HOLD = 0.24;
export class ForestRides {
  constructor(app, era) {
    this.app = app; this.era = era; this.stag = new Riding(app); this.beetle = new BeetleRiding(app, era);
    this.all = [{ id: 'glimmerhorn', name: 'Glimmerhorn', icon: 'stag', R: this.stag }, { id: 'burdock', name: 'Burdock', icon: 'beetle', R: this.beetle }];
    this.holdT = 0; this.pick = -1; this.near = null;
  }
  // everybody who would come, and the one H calls (who came last)
  get mine() { return this.all.filter(a => a.R.ready); }
  get cur() { const M = this.mine; return M.find(a => a.id === this.app.prog.steed) || M[0] || this.all[0]; }
  get has() { return this.mine.length > 0; }
  get ready() { return this.has; }
  get icon() { return this.cur.icon; }
  get name() { return this.cur.name; }
  get calls() { return this.has; }
  get on() { return this.all.some(a => a.R.on); }
  // the E prompt: whoever stands beside Sprig
  canMount() { this.near = this.all.find(a => a.R.canMount()) || null; return !!this.near; }
  get mount() { return this.near ? this.near.R.mount : this.stag.mount; }
  mountUp() { const n = this.near; if (!n) return; this.app.prog.steed = n.id; n.R.mountUp(); }
  dismount(quiet) { const P = this.app.player; if (P.ride && P.ride.dismount) P.ride.dismount(quiet); }
  thrown() { const P = this.app.player; if (P.ride && P.ride.thrown) P.ride.thrown(); }
  call(id) { if (id && this.mine.some(a => a.id === id)) this.app.prog.steed = id; this.cur.R.call(); }
  // H on foot. (picking: the number keys and the wheel belong to the row, not to the weapons)
  get picking() { return this.pick >= 0; }
  keys(dt, I) {
    const M = this.mine;
    if (I.pressed('KeyH')) { if (M.length < 2) { this.call(); return; } this.holdT = 1e-4; this.pick = -1; }
    if (!this.holdT) return;
    if (I.held('KeyH')) {
      this.holdT += dt; if (this.holdT < HOLD) return; const was = this.pick; if (was < 0) this.pick = Math.max(0, M.indexOf(this.cur));
      for (let i = 0; i < M.length; i++) if (I.pressed('Digit' + (i + 1))) this.pick = i; if (I.wheel) this.pick = (this.pick + (I.wheel > 0 ? 1 : -1) + M.length) % M.length;
      if (this.pick !== was) { if (was >= 0) this.app.bus.emit('uiClick'); this.app.hud.steeds(M, this.pick); } return;
    }
    const a = this.pick >= 0 ? M[this.pick] : null; this.let(); this.call(a && a.id);
  }
  let() { this.holdT = 0; if (this.pick >= 0) this.app.hud.steeds(null); this.pick = -1; }
  update(dt) {
    if (this.holdT && (this.app.state !== 'play' || this.app.player.ride || this.app.player.mode === 'ko')) this.let();
    this.stag.update(dt); this.beetle.update(dt);
  }
  mapMarks() { return this.beetle.mapMarks(); }
}
