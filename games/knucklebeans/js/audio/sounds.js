// Every sound effect. A recipe draws into a Sketch (synth.js); level is its loudness, the engine does the rest.
// Pleasant sounds are written in C major pentatonic and marked tonal: the engine moves them into the key of the music.
import { hz } from './synth.js';

export const SOUNDS = {};
const def = (name, level, fn, flags) => { SOUNDS[name] = (S, o) => { S.level = level; Object.assign(S, flags); fn(S, o); }; };
const tune = (name, level, fn, flags) => def(name, level, fn, { tonal: true, ...flags });
const big = { heavy: true };

/** a row of notes (midi) */
export const run = (S, notes, step, kind = 'bell', vol = .5, dur = .5, t = 0) => notes.forEach((m, i) => {
  const at = t + i * step;
  if (kind === 'bell') S.bell(at, hz(m), vol, dur);
  else if (kind === 'pluck') { S.pluck({ t: at, f: hz(m), dur, vol, bright: .7 }); S.tone({ t: at, dur: dur * .4, f: hz(m), vol: vol * .4 }); }
  else if (kind === 'brass') for (const det of [.995, 1.005]) S.tone({ t: at, dur, f: hz(m) * det, wave: 'saw', vol: vol * .5, a: .02, hold: dur * .4, lp: 900, lpTo: 3200 });
  else S.tone({ t: at, dur, f: hz(m), wave: kind, vol, a: .004 });
});
export const chord = (S, notes, t, dur, vol) => { for (const m of notes) for (const det of [.996, 1.004]) S.tone({ t, dur, f: hz(m) * det, wave: 'tri', vol: vol * .5, a: .03, hold: dur * .3 }); };
export const boom = (S, t, f, len, vol = 1) => { S.thump({ t, f, to: 45, dur: len, vol, drive: 2 }); S.noise({ t, dur: len * .7, type: 'lp', f: 900, to: 120, vol: vol * .8, q: .7 }); };
export const rumble = (S, t, len, f = 160, vol = .8) => { S.noise({ t, dur: len, type: 'lp', f, to: f * .5, vol, a: len * .2, hold: len * .3 }); S.tone({ t, dur: len, f: 55, to: 42, vib: .08, rate: 11, vol: vol * .6, a: len * .2, hold: len * .3 }); };
export const zap = (S, t, len, vol) => { for (let k = 0, x = t; x < t + len; k++, x += S.rand(.008, .025)) S.noise({ t: x, dur: S.rand(.006, .02), f: S.rand(1500, 7000), q: 2.5, vol: vol * (1 - (x - t) / len * .7) }); };
export const chain = (S, t, n, step, vol) => { for (let k = 0; k < n; k++) { const at = t + k * step * S.rand(.8, 1.2); S.ring(at, S.rand(900, 1700), vol, .07); S.click(at, vol * .6, 4000); } };

// ---------- interface ----------
tune('ui_hover', .18, S => S.tone({ dur: .05, f: hz(88), wave: 'tri' }));
def('ui_click', .45, S => { S.knock(0, 620, 1); S.click(0, .4, 2500); });
tune('ui_back', .4, S => { S.knock(0, 420, .8); run(S, [76, 72], .05, 'tri', .4, .09); });
tune('ui_open', .25, S => { S.whoosh(0, .16, 500, 1800, 2600, .35); run(S, [72, 79], .05, 'pluck', .6, .25); });
tune('ui_close', .22, S => { S.whoosh(0, .14, 2400, 1200, 400, .35); run(S, [79, 72], .05, 'pluck', .6, .2); });
def('ui_error', .32, S => { for (const t of [0, .1]) { S.tone({ t, dur: .08, f: 150, to: 130, wave: 'square', lp: 900, vol: .7, hold: .04 }); S.knock(t, 180, .6); } });
tune('ui_buy', .4, S => { S.grains({ n: 7, dur: .18, lo: 2500, hi: 5000, kind: 'metal', vol: .25 }); run(S, [76, 79, 84, 88], .065, 'bell', .5, .5); });
tune('ui_equip', .38, S => { S.thump({ f: 200, to: 90, dur: .08, vol: .6 }); S.ring(0, hz(79), .3, .25); run(S, [72, 79], .06, 'pluck', .6, .3); });
tune('ui_ready', .4, S => { S.knock(0, 300, .7); run(S, [72, 76, 79], .07, 'pluck', .8, .4); });
tune('ui_unready', .3, S => { S.knock(0, 260, .6); run(S, [76, 69], .08, 'pluck', .8, .3); });
tune('ui_join', .38, S => run(S, [67, 72, 76, 79], .06, 'pluck', .8, .45));
tune('ui_leave', .3, S => run(S, [76, 72, 67], .09, 'pluck', .8, .35));
tune('ui_count', .45, S => { S.knock(0, hz(72), .8); S.bell(0, hz(84), .4, .2); });
tune('ui_go', .55, S => { S.thump({ f: 160, to: 60, dur: .25 }); S.whoosh(0, .35, 300, 2500, 4000, .4); run(S, [72, 76, 79, 84], .045, 'brass', .5, .45); });

// ---------- run ----------
tune('card_show', .32, S => { S.whoosh(0, .2, 700, 3000, 1500, .5); S.knock(.14, 500, .5); run(S, [76, 81], .08, 'bell', .35, .4, .05); });
tune('card_hover', .14, S => { S.noise({ dur: .03, f: 3500, vol: .3 }); S.tone({ dur: .08, f: hz(81), wave: 'tri' }); });
tune('card_pick', .45, S => { S.knock(0, 260, .8); S.thump({ f: 180, to: 80, dur: .1, vol: .5 }); run(S, [72, 79, 84], .04, 'bell', .5, .55); });
tune('card_legend', .6, S => { S.thump({ f: 120, to: 45, dur: .5 }); run(S, [60, 67, 72, 76, 79, 84, 88], .06, 'bell', .45, 1.1); chord(S, [60, 67, 72, 76], .1, 1.4, .35); S.grains({ t: .3, n: 14, dur: .9, lo: 3000, hi: 7000, vol: .15 }); }, big);
tune('reroll', .35, S => { for (let k = 0; k < 6; k++) S.knock(k * .035, S.rand(350, 800), .6); run(S, [72, 76, 81], .04, 'pluck', .5, .25, .2); });
tune('xp', .32, S => { S.tone({ dur: .09, f: hz(84), vol: .8 }); S.ping(0, hz(96), .25, .07); S.click(0, .2, 5000); });
tune('levelup', .6, S => { S.thump({ f: 150, to: 60, dur: .2, vol: .7 }); run(S, [72, 76, 79, 84], .075, 'brass', .6, .3); run(S, [84, 88, 91], .06, 'bell', .35, .8, .3); chord(S, [72, 76, 79], .3, .7, .4); });
tune('weapon_get', .65, S => { boom(S, 0, 130, .35, .7); S.ring(0, 392, .5, .9); run(S, [60, 67, 72, 79], .08, 'brass', .6, .4, .08); chord(S, [60, 67, 76, 79], .4, 1, .4); }, big);
tune('evolve_start', .6, S => { rumble(S, 0, 1.3, 300, .7); S.tone({ dur: 1.3, f: hz(48), to: hz(72), wave: 'saw', lp: 300, lpTo: 4000, a: 1.1, vol: .5 }); for (let k = 0; k < 10; k++) S.bell(.1 + k * .11, hz([60, 64, 67, 72, 76][k % 5] + (k > 4 ? 12 : 0)), .1 + k * .03, .4); }, big);
tune('evolve_pick', .55, S => { S.thump({ f: 200, to: 55, dur: .3 }); S.ring(0, hz(67), .5, .8); run(S, [72, 79, 84], .05, 'bell', .4, .8); }, big);
tune('evolve_done', .75, S => { boom(S, 0, 150, .7); S.grains({ n: 18, dur: .6, lo: 2000, hi: 6000, vol: .25 }); chord(S, [60, 67, 72, 76, 79], .03, 1.6, .5); run(S, [72, 76, 79, 84, 91], .09, 'brass', .5, .55, .1); }, big);
tune('chest_open', .5, S => { for (let k = 0; k < 4; k++) S.knock(k * .06, 160 + k * 30, .5); S.noise({ t: .05, dur: .3, f: 500, to: 900, q: 6, vol: .3 }); S.thump({ t: .28, f: 180, to: 70, dur: .15, vol: .8 }); run(S, [72, 79, 84, 88, 91], .055, 'bell', .4, .6, .32); });
tune('heart', .4, S => { S.thump({ f: 90, to: 55, dur: .14 }); S.thump({ t: .14, f: 80, to: 50, dur: .16, vol: .7 }); run(S, [76, 79, 84], .07, 'bell', .35, .5, .1); });
def('gate_open', .65, S => { rumble(S, 0, 1.8, 220); S.grains({ dur: 1.5, n: 30, lo: 150, hi: 900, kind: 'stone', vol: .25 }); boom(S, 1.45, 110, .5, .9); }, big);
def('bridge', .4, S => { for (let k = 0; k < 9; k++) { const t = k * .09 + S.rand(0, .03); S.knock(t, 220 + k * 45, .7); S.ping(t + .02, 1200 + k * 200, .3, .15); S.thump({ t, f: 150, to: 70, dur: .08, vol: .4 }); } });
tune('region', .5, S => { boom(S, 0, 100, .9, .6); chord(S, [48, 55, 64, 67], 0, 2, .5); run(S, [67, 72, 79], .22, 'bell', .4, 1.4, .1); }, big);
tune('revive', .55, S => { S.whoosh(0, .5, 300, 2000, 5000, .35); run(S, [60, 64, 67, 72, 76, 79], .07, 'bell', .4, .7); chord(S, [60, 67, 76], .25, .8, .3); });
tune('win', .65, S => { run(S, [67, 67, 67, 72], .14, 'brass', .6, .24); chord(S, [60, 64, 67, 72], .56, 1.4, .6); run(S, [76, 79, 84], .12, 'bell', .4, 1, .6); boom(S, .56, 120, .5, .6); }, big);
tune('lose', .5, S => { run(S, [69, 67, 64], .22, 'brass', .5, .35); chord(S, [57, 60, 64], .66, 1.2, .6); S.thump({ t: .66, f: 90, to: 45, dur: .5, vol: .5 }); });
tune('glint', .3, S => { S.ping(0, hz(96), .6, .2); S.ping(.07, hz(103), .5, .3); S.click(0, .2, 7000); });

// ---------- bean ----------
def('step', .13, S => { S.thump({ f: 130, to: 70, dur: .05, vol: .7 }); S.noise({ dur: .045, f: S.rand(700, 1500), q: 1, vol: .5 }); });
def('jump', .22, S => { S.tone({ dur: .14, f: 220, to: 480, wave: 'tri', vol: .6 }); S.whoosh(0, .14, 500, 1400, 2000, .5); });
def('land', .3, S => { S.thump({ f: 150, to: 60, dur: .11 }); S.noise({ dur: .09, type: 'lp', f: 1500, to: 400, vol: .6 }); });
def('dodge', .28, S => { S.whoosh(0, .22, 500, 2600, 700, 1, 1.2); S.tone({ dur: .1, f: 300, to: 180, vol: .2 }); });
def('hurt', .6, S => { S.click(0, .7, 2000); S.thump({ f: 220, to: 60, dur: .2 }); S.crack(0, 900, .5); S.voice({ dur: .2, path: [[0, 420], [1, 220]], form: [[700, 3, 1], [1200, 4, .5]], rough: .2, vol: .5, a: .01 }); }, big);
def('lowhp', .45, S => { S.thump({ f: 85, to: 45, dur: .18 }); S.thump({ t: .2, f: 75, to: 42, dur: .22, vol: .75 }); });
def('down', .65, S => { S.voice({ dur: .7, path: [[0, 380], [1, 110]], form: [[600, 3, 1], [1100, 4, .4]], rough: .1, vib: 1, vol: .6 }); boom(S, .35, 130, .5); S.knock(.5, 150, .5); }, big);
tune('heal', .35, S => { run(S, [72, 76, 79], .09, 'bell', .4, .7); S.whoosh(0, .5, 600, 2400, 3600, .15); });
tune('shield_on', .35, S => { S.fm({ dur: .5, f: hz(60), to: hz(67), ratio: 2, index: 2, a: .12 }); run(S, [79, 84], .08, 'bell', .3, .5); });
def('shield_break', .55, S => { S.click(0, .9, 4000); S.thump({ f: 200, to: 60, dur: .2, vol: .7 }); S.grains({ n: 14, dur: .35, lo: 1500, hi: 5500, vol: .45 }); });
def('boing', .35, S => { S.tone({ dur: .35, f: 130, to: 330, bend: 2, vib: .18, rate: 17, wave: 'tri', curve: 1.8 }); S.thump({ f: 180, to: 90, dur: .06, vol: .5 }); });
def('cheer', .45, S => { for (let k = 0; k < 6; k++) { const f = S.rand(300, 560); S.voice({ t: S.rand(0, .12), dur: S.rand(.35, .6), path: [[0, f], [.3, f * 1.35], [1, f * 1.1]], form: [[800, 4, 1], [1800, 5, .6]], rough: .05, vol: .35 }); } });

// ---------- fight ----------
const swing = (name, level, len, f, low) => def(name, level, S => { S.whoosh(0, len, f * .4, f, f * .6, 1, 1.5); S.whoosh(len * .1, len * .8, f, f * 2.2, f, .35, 2.5); if (low) S.whoosh(0, len, 120, low, 100, .7, 1); });
swing('swing_s', .3, .13, 2200, 0);
swing('swing_m', .4, .21, 1400, 260);
swing('swing_l', .52, .36, 800, 220);
def('punch', .48, S => { S.click(0, .5, 2400); S.thump({ f: 240, to: 80, dur: .09 }); S.noise({ dur: .05, f: 900, q: 1, vol: .7 }); S.drive(1.8); });
def('hit_soft', .5, S => { S.click(0, .5, 2600); S.thump({ f: 260, to: 110, dur: .07 }); S.noise({ dur: .045, f: 1400, vol: .8 }); S.drive(1.8); });
def('hit_mid', .72, S => { S.click(0, .8, 2600); S.thump({ f: 200, to: 70, dur: .14 }); S.knock(0, 300, .7); S.crack(.004, 1300, .45); S.noise({ t: .02, dur: .1, f: 700, to: 300, vol: .25 }); S.drive(1.8); });
def('hit_heavy', 1, S => { S.click(0, .7, 2000); S.thump({ f: 150, to: 45, dur: .38, vol: 1.3, drive: 2.2 }); S.knock(0, 170, .7); S.crack(.003, 800, .6); S.noise({ t: .01, dur: .26, type: 'lp', f: 1100, to: 150, vol: .7 }); S.echo(.06, .25, 2); S.drive(1.8); }, big);
def('hit_crit', .9, S => { S.click(0, 1, 4000); S.thump({ f: 190, to: 50, dur: .25, drive: 2 }); S.crack(0, 1900, .8); S.ping(.005, 1760, .6, .3); S.ping(.02, 2640, .4, .25); S.echo(.05, .2, 1); }, big);
def('hit_metal', .7, S => { S.click(0, .9, 4500); S.thump({ f: 180, to: 80, dur: .09, vol: .8 }); S.ring(0, 610, .7, .4); S.fm({ dur: .08, f: 900, ratio: 1.73, index: 5, vol: .4 }); });
def('hit_stone', .72, S => { S.click(0, .8, 1800); S.thump({ f: 170, to: 60, dur: .12, vol: .6 }); S.crack(0, 900, 1.2); S.crack(.02, 1700, .6); S.grains({ t: .03, n: 4, dur: .1, lo: 400, hi: 1600, kind: 'stone', vol: .25 }); S.drive(1.8); });
def('hit_glass', .66, S => { S.click(0, .9, 6000); S.thump({ f: 230, to: 110, dur: .07, vol: .6 }); S.ping(0, 2100, .6, .2); S.grains({ t: .02, n: 3, dur: .08, lo: 3000, hi: 6000, vol: .25 }); });
def('hit_wood', .66, S => { S.click(0, .6, 2200); S.thump({ f: 190, to: 90, dur: .09, vol: .8 }); S.knock(0, 340, 1); S.knock(.022, 520, .35); S.drive(1.8); });
def('shatter_s', .55, S => { S.click(0, .8, 3500); S.thump({ f: 200, to: 90, dur: .07, vol: .6 }); S.crack(0, 1800, .5); S.grains({ t: .008, n: 6, dur: .18, lo: 2000, hi: 5500, vol: .4 }); S.grains({ t: .01, n: 3, dur: .12, lo: 700, hi: 1600, kind: 'stone', vol: .3 }); });
def('shatter_m', .72, S => { S.click(0, .8, 3000); S.thump({ f: 170, to: 60, dur: .16, vol: .9 }); S.crack(0, 1200, .7); S.grains({ t: .01, n: 10, dur: .34, lo: 1400, hi: 4500, vol: .38 }); S.grains({ t: .01, n: 7, dur: .28, lo: 450, hi: 1300, kind: 'stone', vol: .4 }); });
def('shatter_l', .95, S => { S.click(0, .9, 2500); boom(S, 0, 150, .5, 1.1); S.crack(0, 700, .8); S.grains({ t: .02, n: 16, dur: .7, lo: 900, hi: 3800, vol: .3 }); S.grains({ t: .02, n: 18, dur: .7, lo: 220, hi: 1000, kind: 'stone', vol: .45 }); S.echo(.08, .2, 2); }, big);
def('clang', .72, S => { S.click(0, 1, 5000); S.thump({ f: 200, to: 90, dur: .08, vol: .5 }); S.ring(0, 440, .9, .9); S.ring(0, 693, .5, .6); });
def('block', .55, S => { S.click(0, .7, 2500); S.thump({ f: 190, to: 80, dur: .1 }); S.knock(0, 230, .8); S.ring(0, 900, .25, .15); });

// ---------- elements ----------
def('fire_on', .4, S => { S.whoosh(0, .5, 200, 1200, 500, 1, .8); S.noise({ dur: .5, type: 'lp', f: 600, to: 1800, vol: .6, a: .1 }); S.grains({ t: .1, n: 14, dur: .4, lo: 900, hi: 3000, kind: 'stone', vol: .2 }); });
def('fire_burst', .65, S => { S.thump({ f: 130, to: 45, dur: .35 }); S.noise({ dur: .5, type: 'lp', f: 4500, to: 250, vol: 1, a: .008 }); S.grains({ t: .06, n: 16, dur: .4, lo: 1000, hi: 3500, kind: 'stone', vol: .25 }); }, big);
def('ice_on', .4, S => { S.noise({ dur: .45, type: 'hp', f: 2500, to: 6000, vol: .35, a: .15 }); for (let k = 0; k < 8; k++) S.ping(k * .045, 2000 + k * 320, .35, .2); });
def('ice_burst', .65, S => { S.click(0, 1, 5000); S.thump({ f: 180, to: 55, dur: .25 }); S.noise({ dur: .25, type: 'hp', f: 3000, vol: .5 }); S.grains({ n: 20, dur: .45, lo: 2500, hi: 7000, vol: .35 }); S.fm({ dur: .3, f: 1500, to: 700, ratio: 2.76, index: 2, vol: .3 }); }, big);
def('bolt_s', .35, S => { zap(S, 0, .14, 1); S.tone({ dur: .12, f: 1800, to: 300, wave: 'square', lp: 5000, vol: .3 }); });
def('bolt_l', .65, S => { S.click(0, 1, 5000); zap(S, 0, .32, 1); S.tone({ dur: .3, f: 2400, to: 90, wave: 'square', lp: 6000, vol: .35 }); S.thump({ t: .02, f: 140, to: 45, dur: .3, vol: .8 }); }, big);
def('thunder', .85, S => { zap(S, 0, .18, 1); S.crack(0, 2200, 1); boom(S, .03, 120, 1.2); S.noise({ t: .1, dur: 1.5, type: 'lp', f: 700, to: 90, vol: .7, a: .1 }); S.echo(.17, .4, 3); }, big);
def('wind_s', .25, S => { S.whoosh(0, .35, 400, 1500, 700, 1, 3); S.whoosh(.05, .3, 900, 2600, 1200, .4, 5); });
def('wind_l', .5, S => { S.whoosh(0, 1.1, 200, 1100, 300, 1, 2.5); S.whoosh(.1, .9, 600, 2200, 700, .5, 6); S.whoosh(0, 1.1, 80, 220, 90, .8, 1); });
def('quake_s', .55, S => { boom(S, 0, 120, .35); S.grains({ n: 8, dur: .25, lo: 200, hi: 900, kind: 'stone', vol: .4 }); });
def('quake_l', .9, S => { boom(S, 0, 100, .9, 1.2); rumble(S, .05, 1.2, 200); S.grains({ n: 24, dur: .9, lo: 150, hi: 1200, kind: 'stone', vol: .4 }); S.drive(1.6); }, big);
def('lava', .45, S => { S.noise({ dur: .9, type: 'lp', f: 500, vol: .6, a: .1 }); for (let k = 0; k < 9; k++) { const f = S.rand(70, 220); S.tone({ t: S.rand(0, .7), dur: S.rand(.05, .14), f, to: f * S.rand(2, 3), vol: .7, a: .02 }); } S.grains({ n: 8, dur: .8, lo: 1500, hi: 4000, kind: 'stone', vol: .12 }); });
def('splash', .45, S => { S.thump({ f: 160, to: 70, dur: .12, vol: .7 }); S.noise({ dur: .35, f: 2500, to: 600, q: .7, vol: 1, a: .008 }); for (let k = 0; k < 8; k++) { const f = S.rand(500, 1400); S.tone({ t: S.rand(.04, .35), dur: .05, f, to: f * 1.8, vol: .2 }); } });
def('wave', .6, S => { S.noise({ dur: 1.4, type: 'lp', f: 250, to: 2400, vol: 1, a: .7, curve: 1.8 }); S.noise({ t: .6, dur: .8, f: 2500, to: 900, q: .6, vol: .5, a: .15 }); rumble(S, .2, 1, 120, .5); });
tune('magic_s', .3, S => { S.fm({ dur: .25, f: hz(79), to: hz(84), ratio: 3, index: 1.5 }); S.ping(.04, hz(91), .3, .18); S.whoosh(0, .18, 800, 3000, 2000, .2); });
tune('magic_l', .55, S => { S.thump({ f: 130, to: 50, dur: .3, vol: .7 }); S.fm({ dur: .8, f: hz(55), to: hz(67), ratio: 2.01, index: 4, end: 1, a: .06, vol: .6 }); run(S, [72, 76, 79, 84, 88], .05, 'bell', .3, .6, .08); S.whoosh(0, .7, 300, 2400, 900, .35); }, big);
tune('light', .45, S => { chord(S, [72, 79, 84], 0, .55, .5); S.ping(0, hz(96), .4, .4); S.whoosh(0, .35, 2000, 6000, 4000, .25); S.click(0, .4, 6000); });
def('dark', .55, S => { S.fm({ dur: .8, f: 90, to: 55, ratio: 1.41, index: 5, end: 1, a: .05 }); S.noise({ dur: .7, f: 900, to: 150, q: 2, vol: .5, a: .25 }); S.thump({ f: 90, to: 40, dur: .5, vol: .6 }); });
def('time_slow', .5, S => { S.tone({ dur: 1.1, f: 900, to: 90, wave: 'tri', vib: .04, rate: 9, vol: .5, curve: 1.3 }); S.whoosh(0, 1, 3000, 800, 150, .5); for (const t of [0, .12, .28, .5, .8]) S.knock(t, 700 - t * 500, .5); });
def('tick', .3, S => { S.click(0, .7, 4000); S.partials({ f: 1900, dur: .04, list: [[1, 1], [2.3, .4]] }); });
def('rocket', .5, S => { S.thump({ f: 150, to: 60, dur: .15, vol: .7 }); S.noise({ dur: .7, f: 500, to: 2600, q: .7, vol: 1, a: .04 }); S.tone({ dur: .6, f: 90, to: 320, wave: 'saw', lp: 900, vol: .4 }); });
def('drill', .4, S => { S.tone({ dur: .5, f: 95, to: 120, wave: 'saw', vib: .25, rate: 38, lp: 2400, drive: 3, vol: .6, hold: .3 }); S.noise({ dur: .5, f: 2600, q: 2, vol: .35, hold: .3 }); S.grains({ n: 10, dur: .4, lo: 500, hi: 1800, kind: 'stone', vol: .2 }); });
def('bass', .75, S => { S.click(0, .5, 1500); S.tone({ dur: .5, f: 75, to: 48, drive: 3, vol: 1, hold: .15 }); S.tone({ dur: .3, f: 150, to: 96, wave: 'square', lp: 700, vol: .25 }); S.whoosh(0, .25, 100, 500, 120, .4); }, big);
tune('bell', .5, S => { S.bell(0, hz(72), .8, 1.8); S.bell(0, hz(60), .4, 1.4); S.click(0, .3, 4000); });
def('chain', .35, S => chain(S, 0, 9, .032, .6));
def('roar_s', .5, S => S.voice({ dur: .5, path: [[0, 210], [.3, 260], [1, 140]], form: [[650, 4, 1], [1250, 5, .7], [2600, 6, .25]], rough: .7, rate: 45 }));
def('roar_l', .8, S => { S.voice({ dur: 1.4, path: [[0, 95], [.25, 130], [1, 62]], form: [[420, 4, 1], [850, 5, .8], [2200, 5, .2]], rough: .9, rate: 27, breath: .3 }); rumble(S, 0, 1.3, 140, .5); S.echo(.13, .3, 2); }, big);

// ---------- enemies ----------
def('e_spawn', .24, S => { S.noise({ dur: .3, type: 'lp', f: 300, to: 1600, vol: .5, a: .2 }); S.grains({ t: .1, n: 6, dur: .2, lo: 300, hi: 1200, kind: 'stone', vol: .4 }); S.tone({ dur: .28, f: 90, to: 200, vol: .4, a: .15 }); });
def('e_warn', .3, S => { for (const t of [0, .09]) { S.knock(t, 900, .8); S.tone({ t, dur: .07, f: 700, to: 940, wave: 'square', lp: 2500, vol: .3 }); } });
def('e_nip', .28, S => { for (const t of [0, .05]) { S.click(t, .8, 3000); S.knock(t, 750, .8); } });
def('e_roll', .3, S => { for (let k = 0; k < 9; k++) { S.knock(k * .055, S.rand(170, 300), .5 + k * .05); } S.noise({ dur: .55, type: 'lp', f: 500, vol: .4, a: .2 }); });
def('e_shoot', .32, S => { S.tone({ dur: .15, f: 900, to: 280, wave: 'tri' }); S.ping(0, 2400, .35, .12); S.whoosh(0, .14, 1200, 2500, 900, .5); });
def('e_slam', .7, S => { S.click(0, .7, 1600); boom(S, 0, 140, .45); S.knock(0, 120, .7); S.grains({ t: .03, n: 8, dur: .25, lo: 250, hi: 1000, kind: 'stone', vol: .35 }); }, big);
def('e_charge', .4, S => { S.voice({ dur: .55, path: [[0, 110], [1, 270]], form: [[500, 4, 1], [1100, 5, .5]], rough: .6, a: .2 }); S.whoosh(.15, .4, 200, 1500, 600, .5); });
def('e_fuse', .3, S => { S.noise({ dur: .9, type: 'hp', f: 3500, to: 5500, vol: .3, a: .05, hold: .5 }); for (let t = 0; t < .85; t += .16 - t * .1) { S.click(t, .7, 2000 + t * 3000); S.tone({ t, dur: .05, f: 800 + t * 900, vol: .4 }); } });
def('e_boom', .85, S => { S.click(0, 1, 2500); boom(S, 0, 170, .7, 1.2); S.noise({ dur: .4, type: 'lp', f: 5000, to: 300, vol: .8 }); S.grains({ t: .05, n: 14, dur: .5, lo: 500, hi: 3000, kind: 'stone', vol: .3 }); S.drive(2); }, big);
def('e_cast', .32, S => { S.fm({ dur: .5, f: 330, to: 660, ratio: 1.5, index: 3, a: .25 }); S.tone({ dur: .5, f: 497, to: 990, vib: .03, rate: 14, vol: .4, a: .3 }); });
def('e_punch', .36, S => { S.whoosh(0, .08, 700, 2000, 900, .5); S.thump({ t: .02, f: 200, to: 80, dur: .09 }); S.knock(.02, 260, .7); });
def('e_shield', .42, S => { S.click(0, .8, 3500); S.ring(0, 370, .7, .35); S.knock(0, 210, .8); });
def('e_time', .38, S => { for (let k = 0; k < 7; k++) S.partials({ t: k * k * .011, f: k % 2 ? 1300 : 1750, dur: .05, list: [[1, 1], [2.4, .4]] }); S.tone({ dur: .6, f: 300, to: 620, wave: 'tri', vib: .05, rate: 8, vol: .3, a: .25 }); });
tune('champion', .55, S => { S.thump({ f: 110, to: 50, dur: .4 }); S.voice({ dur: .7, path: [[0, 150], [1, 98]], form: [[500, 4, 1], [1000, 5, .6]], rough: .6, vol: .7 }); run(S, [72, 79, 84], .08, 'brass', .35, .45, .1); }, big);

// ---------- bosses ----------
def('boss_in', .85, S => { boom(S, 0, 110, 1.4); for (const m of [36, 43, 48, 49]) S.tone({ dur: 2, f: hz(m), wave: 'saw', lp: 300, lpTo: 2000, vol: .25, a: .15, hold: 1 }); S.ring(0, 196, .5, 1.8); S.echo(.21, .3, 2); }, big);
def('boss_warn', .5, S => { for (const t of [0, .22]) { S.tone({ t, dur: .2, f: 330, to: 310, wave: 'saw', lp: 1800, vol: .5, hold: .1 }); S.tone({ t, dur: .2, f: 466, to: 440, wave: 'saw', lp: 1800, vol: .4, hold: .1 }); S.thump({ t, f: 110, to: 55, dur: .18, vol: .7 }); } });
def('boss_phase', .8, S => { boom(S, 0, 130, 1); S.grains({ n: 20, dur: .7, lo: 600, hi: 3500, kind: 'stone', vol: .35 }); S.tone({ dur: 1.4, f: 110, to: 220, wave: 'saw', lp: 500, lpTo: 2500, a: .9, vol: .35 }); S.ring(.02, 233, .4, 1.2); }, big);
def('boss_down', .9, S => { boom(S, 0, 140, 1.2, 1.2); S.grains({ n: 30, dur: 1.4, lo: 700, hi: 5000, vol: .28 }); S.grains({ n: 26, dur: 1.4, lo: 180, hi: 900, kind: 'stone', vol: .4 }); rumble(S, .2, 1.8, 150, .6); run(S, [60, 67, 72], .2, 'bell', .2, 1.4, .8); S.echo(.19, .3, 2); }, big);
def('dd_crow', .9, S => {
  const form = [[900, 4, 1], [1700, 5, .9], [3100, 6, .4]];
  // cock - a - doodle - DOOO
  for (const [t, dur, path] of [[0, .14, [[0, 420], [1, 520]]], [.2, .12, [[0, 500], [1, 480]]], [.38, .2, [[0, 560], [.5, 760], [1, 620]]], [.64, 1.25, [[0, 620], [.15, 900], [.7, 840], [1, 330]]]]) S.voice({ t, dur, path, form, rough: .45, rate: 29, breath: .1, a: .015, hold: dur * .65 });
  S.thump({ t: .64, f: 120, to: 60, dur: .4, vol: .5 }); S.echo(.16, .3, 3);
}, big);
def('dd_peck', .7, S => { S.voice({ dur: .1, path: [[0, 600], [1, 380]], form: [[1200, 4, 1]], rough: .3, vol: .6, a: .005 }); S.click(.07, 1, 3000); S.knock(.07, 260, 1); boom(S, .07, 160, .25); S.crack(.075, 1400, .6); });
def('dd_feather', .5, S => { for (let k = 0; k < 6; k++) { S.whoosh(k * .045, .14, 1500, 4500, 2500, .7, 3); S.ring(k * .045 + .03, S.rand(1800, 2600), .18, .12); } });
def('dd_gust', .65, S => { S.voice({ dur: .25, path: [[0, 500], [1, 700]], form: [[1400, 3, 1]], rough: .4, vol: .35 }); for (const t of [.05, .32]) { S.whoosh(t, .5, 120, 800, 200, 1, 1.1); S.thump({ t, f: 90, to: 45, dur: .25, vol: .5 }); } });
def('dd_egg', .55, S => { S.tone({ dur: .14, f: 600, to: 150, vol: .7 }); S.click(.14, 1, 3500); S.crack(.14, 2200, .8); S.grains({ t: .15, n: 5, dur: .12, lo: 1200, hi: 2600, kind: 'wood', vol: .35 }); S.voice({ t: .22, dur: .12, path: [[0, 800], [1, 1200]], form: [[2000, 3, 1]], rough: .2, vol: .4 }); });
def('tt_dig', .55, S => { S.noise({ dur: .9, f: 700, to: 200, q: .8, vol: 1, a: .15 }); rumble(S, 0, .9, 250); S.grains({ n: 18, dur: .8, lo: 200, hi: 1100, kind: 'stone', vol: .3 }); });
def('tt_rise', .85, S => { rumble(S, 0, .55, 300); boom(S, .45, 150, .7); S.noise({ t: .45, dur: .8, f: 3000, to: 500, q: .6, vol: .6 }); S.grains({ t: .5, n: 20, dur: .6, lo: 300, hi: 2000, kind: 'stone', vol: .35 }); }, big);
def('tt_mask', .65, S => { S.voice({ dur: .9, path: [[0, 130], [.3, 165], [1, 120]], form: [[340, 9, 1], [690, 11, .9], [1500, 8, .3]], rough: .2, rate: 9, breath: .5, vib: .1, wave: 'square' }); S.knock(0, 150, .9); S.knock(.12, 200, .6); S.echo(.11, .35, 3); });
def('tt_break', .85, S => { S.click(0, 1, 2500); for (let k = 0; k < 3; k++) S.knock(k * .03, 130 + k * 70, 1); boom(S, 0, 160, .5); S.grains({ t: .02, n: 14, dur: .5, lo: 200, hi: 900, kind: 'wood', vol: .5 }); S.voice({ t: .1, dur: .7, path: [[0, 200], [1, 75]], form: [[400, 8, 1], [800, 9, .7]], rough: .5, vol: .6 }); }, big);
def('tt_roar', .85, S => { S.voice({ dur: 1.7, path: [[0, 70], [.3, 98], [1, 52]], form: [[260, 9, 1], [520, 10, .9], [1100, 8, .4]], rough: .9, rate: 17, breath: .6, wave: 'square' }); rumble(S, 0, 1.6, 180, .7); S.grains({ n: 16, dur: 1.3, lo: 180, hi: 600, kind: 'wood', vol: .25 }); S.echo(.15, .35, 2); }, big);
def('mp_spin', .45, S => { S.whoosh(0, 1, 800, 3000, 1000, .5, 3); for (let k = 0; k < 16; k++) S.ping(k * .055, hz(84 + [0, 3, 7, 10, 14][k % 5]), .3, .25); });
def('mp_beam', .6, S => { S.ping(0, 3300, .5, .3); for (const [r, v] of [[1, .5], [1.498, .35], [2.01, .3], [3.02, .18]]) S.tone({ t: .02, dur: 1, f: 440 * r, to: 446 * r, vib: .006, rate: 13, vol: v, a: .08, hold: .6 }); S.noise({ dur: 1, type: 'hp', f: 5000, vol: .2, a: .1, hold: .6 }); });
def('mp_split', .55, S => { S.click(0, .8, 6000); for (const [k, m] of [[0, 84], [1, 87], [2, 91], [3, 96]]) { S.fm({ t: k * .06, dur: .6, f: hz(m), ratio: 2.76, index: 1.2, vol: .35 }); S.fm({ t: k * .06 + .02, dur: .6, f: hz(m) * 1.012, ratio: 2.76, index: 1, vol: .25 }); } S.whoosh(0, .5, 1500, 5000, 2000, .25); });
def('mp_shatter', .8, S => { S.click(0, 1, 6000); S.thump({ f: 160, to: 50, dur: .3 }); S.grains({ n: 34, dur: 1, lo: 1600, hi: 7000, vol: .38 }); for (const m of [91, 94, 98]) S.bell(.01, hz(m), .25, 1); S.echo(.13, .3, 2); }, big);
const king = (S, t, dur, path, vol = 1) => S.voice({ t, dur, path, form: [[240, 5, 1], [520, 7, .8], [950, 8, .4]], rough: .8, rate: 21, breath: .25, vol, a: .12 });
def('king_wake', .9, S => { rumble(S, 0, 2.6, 150, .9); king(S, .5, 2, [[0, 48], [.4, 68], [1, 44]]); S.grains({ n: 24, dur: 2, lo: 150, hi: 1200, kind: 'stone', vol: .25 }); S.echo(.23, .35, 3); }, big);
def('king_step', .8, S => { boom(S, 0, 80, .6, 1.2); S.knock(0, 90, .6); S.grains({ t: .05, n: 9, dur: .35, lo: 200, hi: 900, kind: 'stone', vol: .25 }); }, big);
def('king_slam', 1, S => { S.click(0, 1, 1500); boom(S, 0, 110, 1.5, 1.4); S.crack(0, 500, 1); S.grains({ t: .03, n: 28, dur: .9, lo: 200, hi: 1500, kind: 'stone', vol: .4 }); S.drive(2); S.echo(.16, .3, 2); }, big);
def('king_sweep', .75, S => { S.whoosh(0, .9, 80, 600, 100, 1, 1); S.whoosh(.1, .7, 300, 1500, 300, .5, 2); rumble(S, 0, .9, 150, .5); }, big);
def('king_carve', .75, S => { S.noise({ dur: .5, f: 1500, to: 3500, q: 5, vol: .6, a: .05, hold: .3 }); S.fm({ dur: .5, f: 300, to: 420, ratio: 3.7, index: 4, vol: .35 }); S.click(.5, 1, 2500); S.ring(.5, 260, .8, 1); boom(S, .5, 120, .6); S.grains({ t: .52, n: 12, dur: .4, lo: 400, hi: 2000, kind: 'stone', vol: .35 }); }, big);
def('king_crack', .85, S => { for (let k = 0; k < 6; k++) { const t = k * .09 + S.rand(0, .05); S.crack(t, 1600 - k * 150, 1); S.thump({ t, f: 130, to: 60, dur: .1, vol: .5 }); } boom(S, .55, 120, .8); S.echo(.14, .35, 2); }, big);
def('king_roar', 1, S => { king(S, 0, 2.4, [[0, 62], [.2, 92], [.7, 74], [1, 40]]); king(S, .02, 2.3, [[0, 93], [.2, 139], [1, 61]], .4); rumble(S, 0, 2.3, 200, .7); S.drive(1.8); S.echo(.2, .35, 3); }, big);
def('king_fall', .95, S => { king(S, 0, 1.6, [[0, 80], [1, 35]], .7); for (const t of [.5, 1.1, 1.5]) boom(S, t, 110, .8); rumble(S, .5, 2.2, 160); S.grains({ t: .5, n: 40, dur: 2, lo: 150, hi: 1800, kind: 'stone', vol: .3 }); S.echo(.22, .3, 2); }, big);
