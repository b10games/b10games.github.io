// The sounds of the film with the wheel (js/world/wheel.js adds them the first time it is opened).
import { hz } from './synth.js';
import { run, chord, boom } from './sounds.js';

/** stick and slip: the creak of old wood under a heavy load */
const creak = (S, t, len, f, vol, n = 26) => { for (let k = 0, x = t; x < t + len; k++) { const u = (x - t) / len; S.noise({ t: x, dur: .016, f: f * (1 + u * .7) * S.rand(.94, 1.06), q: 7, vol: vol * (.5 + .5 * Math.sin(u * 3.1)), a: .001 }); S.knock(x, f * .5 * (1 + u * .5), vol * .18); x += len / n * (1.5 - u) * S.rand(.7, 1.3); } };
const crowd = (S, t, n, len, path, vol, spread = .3) => { for (let k = 0; k < n; k++) { const f = S.rand(170, 420); S.voice({ t: t + S.rand(0, spread), dur: len * S.rand(.7, 1), path: path.map(([x, m]) => [x, f * m * S.rand(.96, 1.04)]), form: [[S.rand(620, 860), 4, 1], [S.rand(1100, 1700), 5, .5]], rough: .06, breath: .3, a: .09, vol: vol * S.rand(.5, 1) }); } };
const claps = (S, t, len, n, vol) => { for (let k = 0; k < n; k++) { const u = S.rand(); S.noise({ t: t + u * len, dur: .022, f: S.rand(900, 2100), q: 1.2, vol: vol * S.rand(.3, 1) * Math.min(1, (1 - u) * 2.5) * Math.min(1, u * 6 + .3), a: .0006, curve: 3 }); } };
const T = { tonal: true }, H = { heavy: true };
export const ROLL = 3.0;

export const SHOW = {
  wheel_lamp: [.5, S => { S.thump({ f: 130, to: 48, dur: .22, vol: 1 }); S.ring(0, 310, .35, .16); S.knock(.006, 240, .6); S.click(0, .5, 2600); S.tone({ t: .03, dur: .5, f: 100, wave: 'saw', lp: 520, vol: .10, a: .02 }); S.ping(.04, 2300, .10, .4); }],
  wheel_tick: [.34, S => { S.knock(0, 940, .9); S.click(0, .55, 3600); S.tone({ dur: .035, f: 420, to: 240, wave: 'tri', vol: .5 }); }],
  wheel_tock: [.6, S => { S.knock(0, 560, 1); S.click(0, .6, 3000); S.thump({ f: 190, to: 74, dur: .13, vol: .7 }); S.ring(.004, 640, .16, .35); S.echo(.13, .28, 3); }],
  wheel_creak: [.42, S => { creak(S, 0, .55, 520, .8, 20); S.ring(0, 260, .22, .5); S.knock(0, 210, .9); }],
  wheel_strain: [.42, S => { creak(S, 0, .85, 430, .7, 34); S.voice({ t: .05, dur: .78, path: [[0, 330], [.6, 420], [1, 520]], form: [[420, 5, 1], [980, 5, .4]], rough: .28, rate: 27, vol: .6, a: .08 }); }],
  wheel_slam: [.95, S => { boom(S, 0, 150, .5, .9); S.whoosh(0, .55, 160, 1900, 700, .9, 1.1); S.whoosh(.04, .4, 700, 4200, 1600, .4, 2); S.knock(0, 170, 1); S.ring(.01, 230, .45, .7); for (let k = 0; k < 9; k++) S.knock(.10 + k * .036, 520 + k * 46, .5); }, H],
  wheel_whoosh: [.42, S => { let t = 0; for (let k = 0; k < 12; k++) { const g = .15 - k * .0065; S.whoosh(t, g * 1.7, 220, 900 + k * 70, 260, .8 - k * .03, 1.8); t += g; } }],
  rub: [.3, S => { for (let k = 0; k < 5; k++) S.noise({ t: k * .16, dur: .15, f: k % 2 ? 1500 : 900, to: k % 2 ? 900 : 1700, q: 1.1, vol: .7, a: .05, curve: 1.4 }); S.voice({ t: .5, dur: .34, path: [[0, 260], [.5, 300], [1, 240]], form: [[500, 5, 1], [1100, 5, .4]], rough: .1, vol: .5 }); }],
  fall_whistle: [.32, S => S.tone({ dur: .62, f: 1750, to: 420, bend: .8, wave: 'tri', vib: .012, rate: 14, vol: .9, a: .03, hold: .5, curve: 1.2 }), T],
  skid: [.4, S => { S.noise({ dur: .55, f: 1500, to: 520, q: 1.4, vol: .9, a: .01, curve: 1.6 }); S.tone({ dur: .42, f: 780, to: 540, wave: 'saw', lp: 1900, vib: .03, rate: 31, vol: .16, a: .02 }); S.thump({ f: 150, to: 55, dur: .2, vol: .9 }); }],
  drum_roll: [.5, S => { let t = 0; while (t < ROLL) { const u = t / ROLL; for (const o of [0, .017]) { S.noise({ t: t + o, dur: .055, f: 1900, q: .7, vol: (.16 + .84 * u * u) * S.rand(.72, 1), a: .001, curve: 3 }); S.tone({ t: t + o, dur: .05, f: 205, to: 165, vol: (.12 + .5 * u * u) * S.rand(.7, 1) }); } t += .046 - .010 * u; } }],
  confetti: [.62, S => { S.thump({ f: 260, to: 60, dur: .2, vol: 1, drive: 2 }); S.noise({ dur: .12, f: 2600, to: 700, q: .7, vol: .9, a: .001 }); for (let k = 0; k < 26; k++) S.noise({ t: .06 + S.rand(0, .6), dur: .02, f: S.rand(3500, 7500), q: 2, vol: S.rand(.05, .2) }); }],
  crowd_murmur: [.20, S => { for (let k = 0; k < 12; k++) { const f = S.rand(130, 260); S.voice({ t: S.rand(0, 1.1), dur: S.rand(.3, .6), path: [[0, f], [.4, f * S.rand(1, 1.25)], [1, f * .9]], form: [[S.rand(450, 700), 4, 1], [S.rand(1000, 1500), 5, .4]], rough: .1, breath: .4, a: .06, vol: S.rand(.3, .7) }); } S.lp(1500); }],
  crowd_ooh: [.40, S => { crowd(S, 0, 13, 1.15, [[0, .8], [.45, 1.12], [1, .86]], .55, .2); S.lp(2100); }],
  crowd_cheer: [.52, S => { crowd(S, 0, 17, 1.7, [[0, .85], [.16, 1.42], [.6, 1.3], [1, 1.05]], .5, .45); claps(S, .15, 2.1, 95, .5); for (const [t, f] of [[.35, 1700], [.95, 2050]]) S.tone({ t, dur: .3, f, to: f * 1.35, bend: .6, vol: .12, a: .03 }); }],
  wheel_win: [.95, S => { boom(S, 0, 170, .7, .8); S.noise({ dur: 1.9, type: 'hp', f: 4200, vol: .34, a: .002, curve: 3.2 }); run(S, [67, 72, 76], .085, 'brass', .55, .16); for (const [m, t, d] of [[79, .27, .34], [77, .62, .12], [79, .75, 1.25]]) for (const x of [0, -5, -12]) run(S, [m + x], .1, 'brass', .5, d, t); chord(S, [48, 60, 64, 67], .75, 1.3, .6); for (const t of [.27, .75]) S.thump({ t, f: 120, to: 62, dur: .4, vol: .7 }); run(S, [84, 88, 91, 96], .06, 'bell', .3, .9, .8); }, { ...T, ...H }],
};
