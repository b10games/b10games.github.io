// Sound and music for Time Tree. Every sound is cooked from maths in a Worker (kitchen.js) as soon as the page
// opens; this file plays them: from where they happen (left or right, quieter and with more echo far away),
// through a mixer with a soft forest reverb. The music is played live from patterns and follows the game: a
// harp and a flute by day, bells at night, a lute and a frame drum in Mossbrook, strings and drums when Gloom
// creatures attack, a big piece for the guardian, something dark near the Gloom and in the opening film. The
// land has its own sounds too: wind, leaves, brooks and the waterfall, birds by day, crickets and owls at night.
import { clamp } from '../core/engine.js';
import { ARM_MIX, ARM_WET, ARM_JIT, ARM_CAP, ARM_DUCK, hookArms } from './arms_audio.js';
import { ROC_MIX, ROC_WET, ROC_JIT, ROC_CAP, ROC_DUCK, hookRoc } from './roc_audio.js';
import { DRAGON_MIX, DRAGON_WET, DRAGON_JIT, DRAGON_CAP, DRAGON_DUCK, FLIGHT_TUNE, hookDragon } from './dragon_audio.js';
import { END_MIX, END_WET, END_JIT, END_CAP, END_DUCK, EVENING_TUNE, EVENING_BY, MORNING_TUNE, MORNING_BY, hookEnd } from './end_audio.js';
import { kingMusic, kingMood } from './king_audio.js';
import { finaleMusic } from './finale_audio.js';
import { LAKE_MIX, LAKE_WET, LAKE_JIT, LAKE_CAP, LAKE_DUCK, lakeMusic, hookLake } from './lake_audio.js';

const SR = 32000;
// how loud each sound sits in the mix
const MIX = {
  stoneSing: 0.6, stoneTap: 0.42, veinPulse: 0.42, gemLight: 0.36, doorRumble: 0.85, doorThud: 0.8, doorOpen: 0.85, eyeOpen: 0.8, eyeWhisper: 0.6, eyeShut: 0.6,
  acornGive: 0.45, oakGrow: 0.62, timeLapse: 0.5, threadTied: 0.62, oakReveal: 0.8,
  armorGet: 0.5, armorRare: 0.56, armorEpic: 0.62, armorLegend: 0.72, armorDrop: 0.42, armorOn: 0.42, armorOff: 0.36, armorLock: 0.3, fuseIn: 0.36, fuseOut: 0.3, fuseGo: 0.55, armorFused: 0.72, chestOpen: 0.62, gearShield: 0.52, gearShieldUp: 0.3, gearStand: 0.62, gearThorns: 0.42,
  larkWake: 0.75, larkIn: 0.5, larkOut: 0.45, larkBoost: 0.55, larkHonk: 0.5, larkLand: 0.5, larkBonk: 0.6, larkCall: 0.5, larkArrive: 0.5,
  ringPass: 0.55, ringsDone: 0.7,
  boardOn: 0.5, boardOff: 0.42, boardCrouch: 0.3, boardHop: 0.4, boardLeap: 0.55, boardLand: 0.5, boardBoost: 0.55, boardWinded: 0.35, boardSpin: 0.5,
  boardSkid: 0.38, boardBonk: 0.6, boardFloat: 0.34, boardBuild: 0.7,
  carPass: 0.4, byteChirp: 0.18, byteScan: 0.2, memory: 0.6, lockOn: 0.17, laser: 0.5, mgrowl: 0.2, blink: 0.16, pixelBurst: 0.52, glitch: 0.14, servo: 0.34, robotDown: 0.85, clank: 0.36, alert: 0.14,
  cellStart: 0.5, cellSet: 0.6, relayRing: 0.42, relayOn: 0.72, cityLit: 0.44,
  aegisRumble: 0.8, aegisRise: 0.75, aegisEye: 0.55, hexWall: 0.5, lanceCharge: 0.36, lanceThrust: 0.62, shieldRush: 0.58, shieldBlock: 0.5, aegisShock: 0.8, hexThrow: 0.28, hexBurst: 0.42, beamCharge: 0.4, eyeBeam: 0.5, lanceSweep: 0.6, thrusters: 0.55, overload: 0.62, breach: 0.6, powerDown: 0.75, holo: 0.4,
  swing: 0.4, swingHeavy: 0.52, hit: 0.7, crit: 0.78, poof: 0.46, step: 0.24, jump: 0.26, land: 0.3, landHard: 0.48, dash: 0.38, glide: 0.28,
  slam: 0.72, roots: 0.58, snap: 0.42, charge: 0.38, charged: 0.42, parry: 0.58, hurt: 0.52, drink: 0.48, pickup: 0.34, loot: 0.36, pickCap: 0.5, pickWood: 0.55,
  seedFound: 0.62, plant: 0.52, restore: 0.85, rune: 0.4, rest: 0.55, questStart: 0.55, questDone: 0.7, questStep: 0.4, discover: 0.5,
  blip: 0.12, click: 0.32, tab: 0.3, book: 0.42, buy: 0.42, nope: 0.38, splash: 0.48, hoof: 0.36, snort: 0.42, whistle: 0.42, sparkle: 0.42,
  saddle: 0.38, bigSweep: 0.6, windUp: 0.38, growl: 0.62, roar: 0.9, stampede: 0.68, crash: 0.9, thorns: 0.58, skid: 0.48, shatter: 0.62,
  collapse: 0.85, choir: 0.72, kingDrone: 0.8, heartTaken: 0.75, gloomBurst: 0.95, rift: 0.72, timeslip: 0.58, bladeWake: 0.62, anvil: 0.42,
  chitter: 0.36, snarl: 0.46, stun: 0.38, wake: 0.5, travel: 0.58, arrive: 0.52, portalWake: 0.6, timeRush: 0.8, timeArrive: 0.75, victory: 0.52, pop: 0.28, whoosh: 0.38, bird: 0.2, owl: 0.28,
  zap: 0.42, bolt: 0.85, screech: 0.5, curl: 0.4, roll: 0.5, clang: 0.5, fallAway: 0.5, gust: 0.6, harpPluck: 0.42, ariaStart: 0.6, ariaSet: 0.62, harpSing: 0.85, songOfIsles: 0.9
};
// how much forest echo each sound gets (more when it is far away)
const WET = { stoneSing: 0.5, veinPulse: 0.35, gemLight: 0.4, doorRumble: 0.35, doorThud: 0.4, doorOpen: 0.5, eyeOpen: 0.4, eyeWhisper: 0.6, eyeShut: 0.4, acornGive: 0.3, oakGrow: 0.4, timeLapse: 0.35, threadTied: 0.45, oakReveal: 0.5, armorDrop: 0.35, chestOpen: 0.3, armorLegend: 0.4, armorFused: 0.35, gearStand: 0.35, aegisRise: 0.35, aegisEye: 0.4, hexWall: 0.5, aegisShock: 0.35, overload: 0.35, breach: 0.4, powerDown: 0.4, holo: 0.45, eyeBeam: 0.25, relayOn: 0.45, cityLit: 0.55, relayRing: 0.4, cellSet: 0.35, cellStart: 0.35, robotDown: 0.3, laser: 0.2, restore: 0.5, choir: 0.55, seedFound: 0.45, roar: 0.4, crash: 0.35, gloomBurst: 0.5, kingDrone: 0.45, heartTaken: 0.5, rift: 0.45, questDone: 0.35,
  questStart: 0.3, bladeWake: 0.45, rest: 0.4, discover: 0.45, wake: 0.45, bird: 0.4, owl: 0.55, travel: 0.4, arrive: 0.4, portalWake: 0.5, timeRush: 0.3, timeArrive: 0.5, collapse: 0.35, slam: 0.25, growl: 0.3,
  victory: 0.35, harpPluck: 0.45, ariaStart: 0.45, ariaSet: 0.45, harpSing: 0.5, songOfIsles: 0.55, bolt: 0.45, screech: 0.3, gust: 0.25, fallAway: 0.35, rune: 0.4, sparkle: 0.35, whistle: 0.35, anvil: 0.3, step: 0.04, hoof: 0.08, blip: 0.05, click: 0, tab: 0, book: 0.05 };
// how far (in semitones) each copy may drift, so repeats sound alive
const JIT = { laser: 1, clank: 1.2, glitch: 2, blink: 1.5, alert: 0.5, mgrowl: 1, robotDown: 1, carPass: 2, zap: 1, screech: 1.2, clang: 0.8, curl: 1.2, roll: 0.6, fallAway: 1.5, hit: 1, step: 1.6, hoof: 1.2, swing: 0.8, swingHeavy: 0.5, land: 0.8, snap: 1.2, poof: 0.7, splash: 0.8, chitter: 1.8, snarl: 1.2, pop: 2, click: 0.6, bird: 1.5, crit: 0.4, jump: 0.8, dash: 0.6, tab: 1, snort: 1 };
// at most this many copies at once (the oldest is cut short)
const CAP = { hexThrow: 3, hexBurst: 4, shieldBlock: 2, eyeBeam: 1, clank: 3, glitch: 2, laser: 2, alert: 2, step: 2, hoof: 3, hit: 4, blip: 1, pickup: 3, poof: 3, bird: 2, chitter: 2, swing: 2, rune: 3, loot: 2 };
// big sounds make the music step back for a moment: [how low, for how long]
const DUCK = { relayOn: [0.3, 4], cityLit: [0.2, 6.5], cellSet: [0.6, 1.2], harpSing: [0.3, 4.2], songOfIsles: [0.2, 6.2], bolt: [0.6, 1.2], ariaSet: [0.6, 1.4], restore: [0.35, 3.2], gloomBurst: [0.3, 2.6], roar: [0.55, 1.6], crash: [0.6, 1.1], heartTaken: [0.45, 2], seedFound: [0.5, 2], questDone: [0.35, 2.4],
  choir: [0.4, 3.4], kingDrone: [0.55, 3], collapse: [0.5, 1.6], questStart: [0.6, 1.4], discover: [0.6, 1.8], bladeWake: [0.5, 2], portalWake: [0.5, 2.6], timeRush: [0.3, 3], timeArrive: [0.45, 2.6] };
Object.assign(MIX, LAKE_MIX); Object.assign(WET, LAKE_WET); Object.assign(JIT, LAKE_JIT); Object.assign(CAP, LAKE_CAP); Object.assign(DUCK, LAKE_DUCK);
Object.assign(MIX, ARM_MIX, ROC_MIX, DRAGON_MIX, END_MIX); Object.assign(WET, ARM_WET, ROC_WET, DRAGON_WET, END_WET); Object.assign(JIT, ARM_JIT, ROC_JIT, DRAGON_JIT, END_JIT); Object.assign(CAP, ARM_CAP, ROC_CAP, DRAGON_CAP, END_CAP); Object.assign(DUCK, ARM_DUCK, ROC_DUCK, DRAGON_DUCK, END_DUCK);
// cook the sounds needed first, first
const FIRST = ['click', 'tab', 'book', 'step', 'swing', 'hit', 'jump', 'land', 'i_harp', 'i_pad', 'i_flute', 'i_bass', 'i_bell', 'amb_wind', 'amb_leaves', 'bird', 'questStart', 'blip'];

// ---------- music ----------
const ROOT = { C: -2, 'C#': -1, D: 0, Eb: 1, E: 2, F: 3, 'F#': 4, G: 5, Ab: 6, A: 7, Bb: 8, B: 9 };
const Q = { maj: [0, 4, 7], min: [0, 3, 7] };
const chord = (s) => { const m = s.match(/^([A-G][b#]?)(m?)$/); return { r: ROOT[m[1]], t: Q[m[2] ? 'min' : 'maj'] }; };
const PROG = {
  title: ['D', 'Bm', 'G', 'A'], day: ['D', 'E', 'Bm', 'G'], night: ['Bm', 'G', 'D', 'A'], village: ['D', 'G', 'A', 'D'],
  gloom: ['Dm', 'Bb', 'Dm', 'A'], combat: ['Dm', 'Bb', 'C', 'A'], boss: ['Dm', 'Bb', 'Gm', 'A'], dark: ['Dm', 'Eb', 'Dm', 'A'], film: ['D', 'Bm', 'G', 'A'],
  evening: ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G', 'A'], firstmorning: ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'A', 'D'], ink: ['Dm', 'Bb', 'Gm', 'A'],
  flight: ['D', 'G', 'Bm', 'A', 'D', 'G', 'Em', 'A'], skyboss: ['Bm', 'G', 'Em', 'F#'], sky: ['G', 'A', 'D', 'Bm'], skynight: ['Bm', 'G', 'D', 'A'], aerie: ['D', 'A', 'G', 'D'], tunnel: ['D', 'G', 'E', 'A'],
  city: ['Bm', 'G', 'D', 'A'], citynight: ['Dm', 'Bb', 'F', 'C'], market: ['G', 'A', 'F#m', 'Bm'], citygloom: ['Dm', 'Eb', 'Dm', 'A'], cityboss: ['Dm', 'Bb', 'Gm', 'A']
};
const D_MAJ = [0, 2, 4, 6, 7, 9, 11], D_MIN = [0, 2, 3, 5, 7, 8, 10];
const D_PENTA = [0, 2, 4, 7, 9, 12, 14];   // (the Sky Isles: open, airy, nothing that clashes)
const _ = null;
// each mood: its speed, chords, scale, and how loud each part plays
export const MOODS = {
  title:   { bpm: 72, scale: D_MAJ, mix: { pad: 0.7, harp: 0.75, flute: 0.55, bell: 0.25, bass: 0.45 }, harp: [0, _, _, _, 2, _, _, _, 4, _, _, _, 3, _, _, _] },
  day:     { bpm: 80, scale: D_MAJ, mix: { pad: 0.5, harp: 0.75, flute: 0.5, bass: 0.45, bell: 0.12 }, harp: [0, _, 1, _, 2, _, 3, _, 4, _, 3, _, 2, _, 1, _] },
  night:   { bpm: 68, scale: D_MAJ, mix: { pad: 0.5, harp: 0.35, bell: 0.6, bass: 0.4, flute: 0.15 }, harp: [0, _, _, _, _, _, 2, _, _, _, _, _, 4, _, _, _] },
  village: { bpm: 96, scale: D_MAJ, mix: { lute: 0.8, bass: 0.55, frame: 0.42, shaker: 0.3, flute: 0.45, pad: 0.25 } },
  gloom:   { bpm: 66, scale: D_MIN, mix: { pad: 0.5, bell: 0.3, bass: 0.4, choir: 0.22 }, harp: [0, _, _, _, _, _, _, _, 1, _, _, _, _, _, _, _] },
  combat:  { bpm: 112, scale: D_MIN, mix: { strings: 0.75, frame: 0.6, kick: 0.55, shaker: 0.35, pad: 0.35, brass: 0.28, bass: 0.55 } },
  boss:    { bpm: 126, scale: D_MIN, mix: { strings: 0.85, taiko: 0.85, kick: 0.45, brass: 0.65, choir: 0.5, pad: 0.35, bass: 0.65, cymbal: 0.45, frame: 0.45 } },
  film:    { bpm: 66, scale: D_MAJ, mix: { pad: 0.6, harp: 0.35, bell: 0.35, flute: 0.3 }, harp: [0, _, _, _, 2, _, _, _, 4, _, _, _, 2, _, _, _] },
  dark:    { bpm: 60, scale: D_MIN, mix: { pad: 0.55, choir: 0.5, bass: 0.4, taiko: 0.3, bell: 0.2 } },
  quiet:   { bpm: 72, scale: D_MAJ, mix: {} },
  // the Sky Isles: brighter and higher, more harp and bells
  sky:     { bpm: 76, scale: D_PENTA, mix: { pad: 0.55, harp: 0.85, flute: 0.6, bell: 0.4, bass: 0.3, choir: 0.12 }, harp: [0, _, 2, _, 4, _, 2, _, 5, _, 4, _, 2, _, 4, _] },
  skynight: { bpm: 64, scale: D_PENTA, mix: { pad: 0.55, bell: 0.65, harp: 0.3, choir: 0.2, bass: 0.3 }, harp: [0, _, _, _, _, _, 3, _, _, _, _, _, 5, _, _, _] },
  aerie:   { bpm: 92, scale: D_PENTA, mix: { lute: 0.65, flute: 0.6, bell: 0.3, frame: 0.3, shaker: 0.22, bass: 0.45, pad: 0.25 } },
  // Mournwing: a storm that is sad, not angry (harps running under a choir, big drums in threes, a tune on the flute)
  skyboss: { bpm: 124, scale: D_MAJ, mix: { harp: 0.7, choir: 0.62, strings: 0.62, taiko: 0.82, kick: 0.4, frame: 0.4, brass: 0.34, pad: 0.4, bass: 0.6, cymbal: 0.5, flute: 0.5, bell: 0.2 }, harp: [0, 2, 4, 1, 3, 5, 2, 4, 6, 4, 3, 1, 5, 3, 2, 1] },
  // on a dragon's back: harps that never stand still, strings under them, and Nimbus's song grown into a tune
  flight:  { bpm: 106, scale: D_MAJ, tune: FLIGHT_TUNE, mix: { pad: 0.5, harp: 0.6, flute: 0.8, strings: 0.34, choir: 0.36, brass: 0.2, bass: 0.5, frame: 0.3, taiko: 0.3, shaker: 0.22, bell: 0.2, cymbal: 0.3 }, harp: [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 4, 5, 4, 3, 1] },
  // the Last Evening: hardly anything moves, and somebody sings a song that stops one note too soon. (On the first
  // morning it does not stop.) When the ink comes: old men's voices, drums, and strings that never find the way out
  evening: { bpm: 58, scale: D_MAJ, tune: EVENING_TUNE, by: EVENING_BY, mix: { pad: 0.38, harp: 0.48, flute: 0.55, solo: 0.6, box: 0.6, bell: 0.3, choir: 0.14, bass: 0.28 }, harp: [0, _, _, _, 2, _, _, _, 4, _, _, _, _, _, 3, _] },
  firstmorning: { bpm: 74, scale: D_MAJ, tune: MORNING_TUNE, by: MORNING_BY, mix: { pad: 0.5, harp: 0.75, flute: 0.6, solo: 0.6, box: 0.5, bell: 0.25, choir: 0.14, bass: 0.42 }, harp: [0, _, 1, _, 2, _, 3, _, 4, _, 3, _, 2, _, 1, _] },
  ink:     { bpm: 116, scale: D_MIN, mix: { strings: 0.62, low: 0.55, taiko: 0.6, frame: 0.5, harp: 0.34, bell: 0.3, bass: 0.55, pad: 0.3, shaker: 0.2 }, harp: [0, _, 3, _, 1, _, 4, _, 2, _, 4, _, 1, _, 3, _] },
  // the time tunnel: a rush of arpeggios and voices
  tunnel:  { bpm: 100, scale: D_MAJ, mix: { pad: 0.75, harp: 0.6, choir: 0.4, bell: 0.45, strings: 0.35, bass: 0.4, cymbal: 0.3 }, harp: [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 4, 3] },
  // Neon City: synths and a drum machine (by day bright arpeggios, at night a slower tune, the night market dances)
  city:    { bpm: 100, scale: D_MAJ, mix: { pad: 0.4, arp: 0.6, sub: 0.55, dkick: 0.5, clap: 0.32, hat: 0.3, bell: 0.12 }, arp: [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1, 2, 3] },
  citynight: { bpm: 88, scale: D_MIN, mix: { pad: 0.55, arp: 0.38, sub: 0.5, dkick: 0.4, clap: 0.24, hat: 0.22, lead: 0.4 }, arp: [0, _, 2, _, 1, _, 3, _, 0, _, 2, _, 4, _, 3, _] },
  market:  { bpm: 108, scale: D_MAJ, mix: { arp: 0.52, sub: 0.6, dkick: 0.6, clap: 0.42, hat: 0.4, lead: 0.36, pad: 0.25 }, arp: [0, 2, 1, 3, 2, 4, 3, 1, 0, 2, 1, 3, 4, 3, 2, 1] },
  citygloom: { bpm: 70, scale: D_MIN, mix: { pad: 0.55, sub: 0.45, bell: 0.25, choir: 0.2, arp: 0.18 }, arp: [0, _, _, _, _, _, 1, _, _, _, _, _, 2, _, _, _] },
  // AEGIS: the city's boss fight (a fast drum machine, a driving sub, arpeggios, strings and brass over it)
  cityboss: { bpm: 132, scale: D_MIN, mix: { arp: 0.6, sub: 0.72, dkick: 0.78, clap: 0.5, hat: 0.42, strings: 0.5, brass: 0.45, pad: 0.3, cymbal: 0.35, lead: 0.3 }, arp: [0, 2, 4, 2, 1, 3, 4, 3, 0, 2, 4, 5, 4, 3, 2, 1] }
};
const PARTS = ['solo', 'low', 'box', 'pad', 'harp', 'flute', 'bell', 'bass', 'lute', 'frame', 'shaker', 'kick', 'taiko', 'strings', 'brass', 'choir', 'cymbal', 'arp', 'lead', 'sub', 'dkick', 'clap', 'hat'];
// rhythms (16 steps a bar)
const RHY = {
  bass: { evening: [[0, 'r', 16]], firstmorning: [[0, 'r', 8], [8, 'f', 8]], ink: [[0, 'r', 3], [3, 'r', 3], [6, 'r', 2], [8, 'r', 3], [11, 'r', 3], [14, 'f', 2]], day: [[0, 'r', 8], [8, 'f', 8]], title: [[0, 'r', 16]], night: [[0, 'r', 16]], village: [[0, 'r', 4], [6, 'f', 2], [8, 'r', 4], [12, 'o', 4]], gloom: [[0, 'r', 16]],
    combat: [[0, 'r', 2], [2, 'r', 2], [4, 'r', 2], [6, 'f', 2], [8, 'r', 2], [10, 'r', 2], [12, 'o', 2], [14, 'f', 2]], boss: [[0, 'r', 3], [3, 'r', 3], [6, 'r', 2], [8, 'r', 3], [11, 'f', 3], [14, 'o', 2]], dark: [[0, 'r', 16]], film: [[0, 'r', 16]],
    flight: [[0, 'r', 6], [6, 'r', 2], [8, 'f', 4], [12, 'o', 4]], skyboss: [[0, 'r', 3], [3, 'r', 3], [6, 'o', 3], [9, 'r', 3], [12, 'f', 2], [14, 'o', 2]], sky: [[0, 'r', 8], [8, 'f', 8]], skynight: [[0, 'r', 16]], aerie: [[0, 'r', 4], [6, 'f', 2], [8, 'r', 4], [12, 'o', 4]], tunnel: [[0, 'r', 8], [8, 'f', 8]] },
  frame: { ink: [[0, 0.9], [3, 0.5], [6, 0.7], [10, 0.5], [12, 0.7], [14, 0.4]], flight: [[0, 0.9], [4, 0.45], [6, 0.6], [10, 0.6], [12, 0.45], [14, 0.4]], skyboss: [[0, 0.9], [3, 0.6], [6, 0.8], [9, 0.6], [12, 0.8], [14, 0.6]], village: [[0, 0.8], [6, 0.5], [8, 0.7], [14, 0.4]], aerie: [[0, 0.7], [8, 0.6], [12, 0.35]], combat: [[0, 1], [3, 0.6], [6, 0.7], [8, 0.9], [11, 0.6], [14, 0.7]], boss: [[0, 1], [2, 0.5], [4, 0.7], [6, 0.5], [8, 0.9], [10, 0.5], [12, 0.7], [14, 0.6]] },
  kick: { skyboss: [[0, 1], [6, 0.7], [12, 0.8]], combat: [[0, 1], [8, 0.8]], boss: [[0, 1], [6, 0.6], [8, 0.9], [14, 0.5]] },
  sub: { cityboss: [[0, 'r', 1], [1, 'r', 1], [2, 'o', 1], [3, 'r', 1], [4, 'r', 1], [5, 'r', 1], [6, 'o', 1], [7, 'r', 1], [8, 'r', 1], [9, 'r', 1], [10, 'o', 1], [11, 'r', 1], [12, 'f', 1], [13, 'f', 1], [14, 'o', 1], [15, 'f', 1]], city: [[0, 'r', 2], [2, 'r', 2], [4, 'o', 2], [6, 'r', 2], [8, 'r', 2], [10, 'r', 2], [12, 'o', 2], [14, 'f', 2]], citynight: [[0, 'r', 6], [6, 'r', 2], [8, 'r', 6], [14, 'f', 2]],
    market: [[0, 'r', 2], [2, 'o', 2], [4, 'r', 2], [6, 'o', 2], [8, 'r', 2], [10, 'o', 2], [12, 'f', 2], [14, 'o', 2]], citygloom: [[0, 'r', 16]] },
  dkick: { cityboss: [[0, 1], [4, 0.9], [8, 1], [12, 0.9], [14, 0.5]], city: [[0, 1], [8, 0.85]], citynight: [[0, 1], [10, 0.6]], market: [[0, 1], [4, 0.85], [8, 1], [12, 0.85]] },
  clap: { cityboss: [[4, 0.9], [12, 0.9], [15, 0.4]], city: [[4, 0.8], [12, 0.8]], citynight: [[12, 0.8]], market: [[4, 0.8], [12, 0.8]] },
  hat: { cityboss: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14], city: [2, 6, 10, 14], citynight: [2, 6, 10, 14], market: [0, 2, 4, 6, 8, 10, 12, 14] },
  taiko: { ink: [[0, 0.9], [6, 0.5], [11, 0.6]], flight: [[0, 0.8], [10, 0.45]], skyboss: [[0, 1], [3, 0.5], [6, 0.8], [12, 0.75], [14, 0.5]], boss: [[0, 1], [3, 0.55], [8, 0.85], [11, 0.55]], dark: [[0, 0.8]] },
  shaker: { ink: [2, 6, 10, 14], flight: [0, 2, 4, 6, 8, 10, 12, 14], village: [0, 2, 4, 6, 8, 10, 12, 14], aerie: [2, 6, 10, 14], combat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
  strings: { ink: [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 3, 1, 0, 1, 2, 1], flight: [0, 2, 3, 2, 0, 2, 3, 2, 1, 2, 4, 2, 1, 2, 3, 2], skyboss: [0, 2, 1, 0, 2, 1, 3, 2, 1, 3, 2, 1, 4, 3, 2, 1], cityboss: [0, 0, 3, 0, 0, 2, 0, 3, 0, 0, 3, 0, 4, 3, 2, 1], tunnel: [0, 0, 1, 0, 2, 0, 1, 0, 3, 0, 2, 0, 1, 0, 2, 0], combat: [0, 0, 2, 0, 3, 0, 2, 0, 0, 0, 2, 0, 3, 2, 1, 0], boss: [0, 0, 3, 0, 0, 2, 0, 3, 0, 0, 3, 0, 4, 3, 2, 1] }
};
// flute tunes: [step, length] per two bars; the notes are picked to fit the chords
const TUNES = [
  [[0, 4], [4, 2], [6, 2], [8, 6], [16, 2], [18, 2], [20, 4], [24, 8]],
  [[0, 2], [2, 2], [4, 4], [8, 2], [10, 2], [12, 4], [16, 6], [24, 8]],
  [[0, 6], [6, 2], [8, 4], [12, 4], [16, 3], [19, 1], [20, 4], [24, 8]],
  [[2, 2], [4, 2], [6, 2], [8, 8], [18, 2], [20, 2], [22, 2], [24, 8]]
];
const midiRate = (m, base) => Math.pow(2, (m - base) / 12);
const BASES = { i_solo: [57, 64, 71, 78], i_low: [38, 45, 50], i_box: [62, 74, 86], i_arp: [62, 74], i_lead: [62, 74, 86], i_sub: [38, 50], i_harp: [50, 62, 74], i_lute: [50, 62, 74], i_bass: [38, 50], i_flute: [62, 74, 86], i_pad: [50, 62], i_choir: [57, 69], i_bell: [74, 86], i_strings: [38, 50], i_brass: [50, 62] };
function rng(seed) { let s = (seed | 0) || 0x2545f491; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }

export class AudioSys {
  constructor(app) {
    this.app = app; this.raw = {}; this.bufs = {}; this.live = {}; this.ctx = null;
    this.vol = { sfx: app.settings.volume ?? 0.8, music: app.settings.music ?? 0.6 };
    try {
      this.worker = new Worker(new URL('./kitchen.js', import.meta.url), { type: 'module' });
      this.worker.onmessage = (e) => { const d = e.data; if (d.done) { this.cooked = true; return; } this.raw[d.name] = d.v; if (this.ctx) this.makeBufs(d.name); };
      import('./kitchen.js').then(K => { const rest = K.NAMES.filter(n => !FIRST.includes(n)); this.worker.postMessage({ list: [...FIRST, ...rest], sr: SR }); this.later = { ...K.LATER }; });
    } catch (e) { console.warn('no sound', e); }
    // a browser lets sound start only after a click or a key
    const go = () => this.start();
    addEventListener('pointerdown', go, true); addEventListener('keydown', go, true);
    // another tab: be quiet, and carry on when the player comes back
    document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) this.ctx.suspend().catch(() => {}); else this.ctx.resume().catch(() => {}); });
    this.hook(app.bus);
  }
  // sounds that wait until the story needs them (a whole age's worth)
  need(what) { if (!this.later || !this.later[what] || !this.worker) return; const list = this.later[what]; delete this.later[what]; this.worker.postMessage({ list, sr: SR }); }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    let ctx; try { ctx = this.ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { return; }
    const G = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; };
    this.out = G(1); this.comp = ctx.createDynamicsCompressor();
    Object.assign(this.comp, {}); this.comp.threshold.value = -14; this.comp.knee.value = 10; this.comp.ratio.value = 3; this.comp.attack.value = 0.004; this.comp.release.value = 0.2;
    // (under water everything sounds dull)
    this.dull = ctx.createBiquadFilter(); this.dull.type = 'lowpass'; this.dull.frequency.value = 20000; this.dull.Q.value = 0.4;
    this.out.connect(this.dull).connect(this.comp).connect(ctx.destination);
    this.sfx = G(); this.sfx.connect(this.out);
    this.mus = G(); this.duckG = G(); this.stillM = G(); this.mus.connect(this.duckG).connect(this.stillM).connect(this.out);
    this.amb = G(); this.stillA = G(); this.amb.connect(this.stillA).connect(this.out);
    this.verb = ctx.createConvolver(); this.verb.buffer = this.makeIR(2.8); this.verbIn = G(0.9); this.verbOut = G(0.55);
    this.verbIn.connect(this.verb).connect(this.verbOut).connect(this.out);
    this.musVerb = G(0.3); this.stillM.connect(this.musVerb).connect(this.verbIn);
    // each sound's echo goes through its bus's volume too (so at volume 0 there is no echo either)
    this.sfxSend = G(); this.sfxSend.connect(this.verbIn); this.ambSend = G(); this.ambSend.connect(this.verbIn);
    for (const n in this.raw) this.makeBufs(n);
    this.setVolumes(this.vol.sfx, this.vol.music);
    this.music = new Music(this); this.ambience = new Ambience(this);
  }
  // a forest hall: a soft, dark tail with a few early echoes
  makeIR(len) {
    const ctx = this.ctx, n = Math.round(len * ctx.sampleRate), b = ctx.createBuffer(2, n, ctx.sampleRate), r = rng(77);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let lpz = 0;
      for (let i = 0; i < n; i++) { const t = i / ctx.sampleRate, w = r() * 2 - 1; lpz += (w - lpz) * (0.5 - 0.42 * Math.min(1, t / len)); d[i] = lpz * Math.exp(-t * 3.2) * (t < 0.01 ? t / 0.01 : 1); }
      for (const [t, g] of [[0.013, 0.5], [0.029, 0.35], [0.047, 0.28], [0.071, 0.2]]) d[Math.round((t + c * 0.004) * ctx.sampleRate)] += g * (c ? -1 : 1);
    }
    return b;
  }
  makeBufs(name) {
    const ctx = this.ctx; if (!ctx) return;
    this.bufs[name] = this.raw[name].map(a => { const b = ctx.createBuffer(1, a.length, SR); b.copyToChannel(a, 0); return b; });
    delete this.raw[name];   // (the player has its own copy now)
    if (name.startsWith('amb_') && this.ambience) this.ambience.ready(name);
  }
  setVolumes(sfx, music) {
    this.vol.sfx = sfx; this.vol.music = music; if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.sfx.gain.setTargetAtTime(sfx * sfx * 1.1, t, 0.05); this.amb.gain.setTargetAtTime(sfx * sfx * 0.6, t, 0.05); this.mus.gain.setTargetAtTime(music * music * 1.3, t, 0.05);
    this.sfxSend.gain.setTargetAtTime(sfx * sfx * 1.1, t, 0.05); this.ambSend.gain.setTargetAtTime(sfx * sfx * 0.6, t, 0.05);
  }
  // where a sound is: how loud, how far to the left or right, how much echo
  space(at) {
    const cam = this.app.camera, e = cam.matrixWorld.elements, dx = at.x - cam.position.x, dy = (at.y ?? cam.position.y) - cam.position.y, dz = at.z - cam.position.z, d = Math.hypot(dx, dy, dz);
    const pan = d > 0.5 ? clamp((dx * e[0] + dy * e[1] + dz * e[2]) / d, -1, 1) * 0.75 : 0;
    const g = 1 / (1 + Math.pow(Math.max(0, d - 10) / 26, 1.5));
    return { g, pan, far: clamp((d - 10) / 70, 0, 1) };
  }
  play(name, o = {}) {
    const ctx = this.ctx, B = this.bufs[name]; if (!ctx || !B || ctx.state !== 'running') return null;
    let gain = (o.vol ?? 1) * (MIX[name] ?? 0.5), pan = o.pan ?? 0, wet = o.wet ?? WET[name] ?? 0.14;
    if (o.at) { const s = this.space(o.at); if (s.g < 0.02) return null; gain *= s.g; pan = s.pan; wet = Math.min(0.85, wet + s.far * 0.4); }
    const src = ctx.createBufferSource(); src.buffer = B[o.v ?? Math.floor(Math.random() * B.length)];
    const det = (o.pitch || 0) + (JIT[name] ? (Math.random() * 2 - 1) * JIT[name] : 0); if (det) src.detune.value = det * 100;
    const g = ctx.createGain(); g.gain.value = gain; src.connect(g);
    let end = g; if (ctx.createStereoPanner && pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); end = p; }
    end.connect(o.bus || this.sfx);
    if (wet > 0) { const w = ctx.createGain(); w.gain.value = wet; end.connect(w); w.connect(o.bus === this.amb ? this.ambSend : this.sfxSend); }
    const t = ctx.currentTime + (o.delay || 0); src.start(t);
    // not too many of one sound at once
    const L = this.live[name] || (this.live[name] = []), cap = CAP[name] || 6;
    L.push({ src, g }); src.onended = () => { const i = L.findIndex(x => x.src === src); if (i >= 0) L.splice(i, 1); };
    while (L.length > cap) { const x = L.shift(); try { x.g.gain.setTargetAtTime(0, ctx.currentTime, 0.02); x.src.stop(ctx.currentTime + 0.1); } catch (e) {} }
    if (DUCK[name]) this.duck(...DUCK[name]);
    return { src, g };
  }
  duck(level, time) {
    const g = this.duckG.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(level, t + 0.08); g.setTargetAtTime(1, t + time, 0.6);
  }
  // the music and the land go quiet (level 0..1) and come back
  cue(m) { if (this.music) this.music.cue(m); }
  since(m) { return this.music ? this.music.since(m) : null; }
  still(level, tau = 0.4) { if (!this.ctx) return; const t = this.ctx.currentTime; for (const g of [this.stillM.gain, this.stillA.gain]) { g.cancelScheduledValues(t); g.setTargetAtTime(level, t, tau); } }
  under(on) { this.isUnder = on; if (this.ctx) this.dull.frequency.setTargetAtTime(on ? 980 : 20000, this.ctx.currentTime, on ? 0.05 : 0.14); }
  update(dt) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    this.music && this.music.update(dt); this.ambience && this.app.ready && this.ambience.update(dt);
    // (sounds that follow something as it goes, like the hoverboard's hum)
    if (this.ticks) for (const f of this.ticks) f(dt);
  }
  // ---------- the game's events, as sounds ----------
  hook(bus) {
    const app = this.app, on = (ev, fn) => bus.on(ev, (e) => { if (this.ctx) fn(e || {}); });
    const P = () => app.player.pos, steed = () => { const R = app.riding, m = R && (R.stag || R).mount; return m && m.pos ? m.pos : P(); }, boss = () => (app.boss ? app.boss.pos : P());
    const play = (n, o) => this.play(n, o);
    const ROBOT = { drone: 1, hound: 1, holo: 1, sentinel: 1 };
    hookArms(this, on);   // (every weapon: swings, blows, special moves, finding and improving them)
    hookRoc(this, on, boss);   // (Mournwing, the storm bird of the Sky Isles)
    hookDragon(this, on, app);   // (Nimbus, the cloud dragon)
    hookEnd(this, on, app);      // (the Last Evening)
    hookLake(this, on, app);     // (Lake Glimmer, and Burdock)
    on('kill', e => play('poof', { at: e.pos }));
    on('step', e => { if (!app.player.ride) play('step', { vol: e.sprint ? 1.3 : 1 }); });
    on('jump', () => play('jump')); on('land', e => play(e.hard ? 'landHard' : 'land')); on('dash', () => play('dash')); on('glide', () => play('glide'));
    on('slam', e => { if (e.hero) return; if (e.boss) play('crash', { at: boss() }); else if (e.pos) play('slam', { at: e.pos, vol: 0.6, pitch: 3 }); });
    on('root', e => play('snap', { pitch: (e.i || 0) * 1.5 }));
    on('charge', e => { if (e.pos) play('snarl', { at: e.pos, pitch: -2 }); });
    on('charged', () => play('charged')); on('parry', () => play('parry')); on('hurt', () => play('hurt'));
    on('drink', () => play('drink')); on('amber', e => { if (e.n) play('pickup'); }); on('orb', () => play('pickup', { vol: 0.7, pitch: 5 }));
    on('loot', e => play('loot', { at: e.at || P(), vol: 0.8 })); on('gather', e => play(e.sound, { at: e.at }));
    on('seedFound', () => play('seedFound')); on('seedDrop', () => play('sparkle')); on('seedLand', () => play('pop', { pitch: -5 }));
    on('plantStart', () => play('plant')); on('seedPlant', () => play('rune', { pitch: -5 })); on('rune', e => play('rune', { pitch: (e.i || 0) * 2 }));
    on('restore', e => { if (!e.harp) play('restore'); });
    on('acornGive', () => play('acornGive')); on('oakGrow', () => play('oakGrow')); on('timeLapse', () => play('timeLapse')); on('threadTied', () => play('threadTied')); on('oakReveal', () => play('oakReveal'));
    // the Keepers' Door: the stones make one chord, the veins and gems climb up the scale
    on('stoneSing', e => play('stoneSing', { pitch: [0, 4, 7, 9, 12][e.i || 0] })); on('stoneTap', () => play('stoneTap'));
    on('veinPulse', e => play('veinPulse', { pitch: [0, 2, 4, 7, 9, 12, 14, 16][e.i || 0] })); on('gemLight', e => play('gemLight', { pitch: [-12, -10, -8, -5, -3, 0, 2, 4, 7, 9, 12, 14, 16][e.i || 0] }));
    on('doorRumble', e => play('doorRumble', { at: e.at })); on('doorThud', e => play('doorThud', { at: e.at })); on('doorOpen', () => play('doorOpen'));
    on('eyeOpen', () => play('eyeOpen')); on('eyeWhisper', () => play('eyeWhisper')); on('eyeShut', () => play('eyeShut'));
    on('cradleRune', e => play('rune', { pitch: 2 + (e.i || 0) * 2 })); on('thornsWither', () => play('thorns', { pitch: -7, vol: 0.6 }));
    on('rest', () => play('rest'));
    on('questStart', () => play('questStart')); on('questDone', () => play('questDone')); on('questStep', () => play('questStep')); on('discover', () => play('discover'));
    on('blip', e => { if (e.who === 'mayor') return; const w = String(e.who || ''); let h = 0; for (let i = 0; i < w.length; i++) h = (h * 31 + w.charCodeAt(i)) | 0; play('blip', { v: Math.abs(h) % 5, pitch: (Math.abs(h >> 3) % 7) - 3 }); });
    // armour
    const RS = { common: 'armorGet', uncommon: 'armorGet', rare: 'armorRare', epic: 'armorEpic', legendary: 'armorLegend' }, RP = { common: -2, uncommon: 0, rare: 2, epic: 3, legendary: 5 };
    on('armorGet', e => play(RS[e.rarity] || 'armorGet', { pitch: e.rarity === 'uncommon' ? 2 : 0 }));
    on('armorDrop', e => play('armorDrop', { at: e.at, pitch: RP[e.rarity] || 0 }));
    on('armorOn', () => play('armorOn')); on('armorOff', () => play('armorOff')); on('armorLock', e => play('armorLock', { pitch: e.lock ? 2 : -2 }));
    on('fuseIn', e => play('fuseIn', { pitch: Math.min(8, (e.n || 1) - 1) * 1.5 })); on('fuseOut', () => play('fuseOut'));
    on('fuseGo', () => play('fuseGo')); on('armorFused', e => play('armorFused', { pitch: e.piece ? (RP[e.piece.rarity] || 0) - 3 : 0 }));
    on('chestOpen', e => play('chestOpen', { at: e.at }));
    on('gearShield', () => play('gearShield')); on('gearShieldUp', () => play('gearShieldUp')); on('gearStand', () => play('gearStand')); on('gearThorns', () => play('gearThorns'));
    on('uiClick', () => play('click')); on('uiTab', () => play('tab')); on('journal', e => play(e.open ? 'book' : 'tab'));
    on('buy', () => play('buy')); on('nope', () => play('nope'));
    on('splash', () => play('splash'));
    on('steedStep', e => play('hoof', { at: steed(), vol: e.gallop ? 1.1 : 0.7 })); on('trample', () => play('hoof', { at: steed(), vol: 1.4, pitch: -4 }));
    on('steedLeap', () => { play('whoosh', { at: steed() }); play('snort', { at: steed(), vol: 0.6 }); }); on('steedLand', e => play(e.hard ? 'landHard' : 'hoof', { at: steed(), pitch: -3 }));
    on('steedSnort', () => play('snort', { at: steed() })); on('steedWinded', () => play('snort', { at: steed(), pitch: -2 })); on('steedCall', () => play('whistle'));
    on('steedArrive', e => { if (e && e.id === 'burdock') return; play('snort', { at: steed() }); play('sparkle', { at: steed(), vol: 0.6 }); }); on('steedAppear', () => play('sparkle', { at: steed() }));
    on('mount', () => play('saddle')); on('dismount', () => play('saddle', { pitch: -2 }));
    // Sparrow, the hoverboard
    on('boardOn', () => play('boardOn')); on('boardOff', () => play('boardOff')); on('boardCrouch', () => play('boardCrouch'));
    on('boardHop', () => play('boardHop')); on('boardLeap', e => play('boardLeap', { vol: 0.7 + (e.power || 0) * 0.5 }));
    on('boardLand', e => { play('boardLand', { vol: 0.45 + (e.hard || 0) * 0.8 }); if (e.water) play('splash', { vol: 0.5 + (e.hard || 0) }); });
    on('boardBoost', () => play('boardBoost')); on('boardWinded', () => play('boardWinded')); on('boardSpin', () => play('boardSpin'));
    on('boardSkid', () => play('boardSkid')); on('boardBonk', e => play('boardBonk', { vol: 0.6 + (e.hard || 0) * 0.6 })); on('boardFloat', () => play('boardFloat'));
    on('boardBuild', () => play('boardBuild')); on('newRide', () => play('sparkle'));
    // the Lark, Vesper's flying car, and her Sky Rings
    on('larkWake', () => play('larkWake')); on('larkIn', () => play('larkIn')); on('larkOut', () => play('larkOut'));
    on('larkBoost', () => play('larkBoost')); on('larkHonk', () => play('larkHonk'));
    on('larkLand', e => play('larkLand', { vol: 0.4 + (e.hard || 0) * 0.8 })); on('larkBonk', e => play('larkBonk', { vol: 0.6 + (e.hard || 0) * 0.6 }));
    on('larkCall', () => play('larkCall')); on('larkArrive', () => play('larkArrive'));
    on('ringPass', e => play('ringPass', { pitch: Math.min(12, (e.i || 0) * 2) })); on('ringFail', () => play('nope', { vol: 0.6 }));
    on('ringsDone', e => { play('ringsDone'); if (e.beat) play('choir', { delay: 0.6, vol: 0.6 }); });
    on('antlerSweepWind', () => play('windUp')); on('antlerSweep', () => play('bigSweep'));
    on('bossStir', () => play('growl', { at: boss() })); on('bossWake', e => { if (!e || (e.id !== 'aegis' && e.id !== 'mournwing' && e.id !== 'king')) play('roar', { at: boss() }); }); on('bossRoar', e => play('roar', { at: boss(), pitch: (e.phase || 1) > 2 ? -2 : 0 }));
    on('bossWind', () => play('growl', { at: boss(), vol: 0.6, pitch: 2 })); on('bossCharge', () => play('stampede', { at: boss() })); on('bossCrash', () => play('crash', { at: boss() }));
    on('bossSweep', () => play('bigSweep', { at: boss(), pitch: -5, vol: 1.2 })); on('bossThorns', () => play('thorns', { at: boss() })); on('thornBurst', () => play('thorns', { vol: 0.7 }));
    on('bossSkid', () => play('skid', { at: boss() })); on('bossBreak', e => play(e && e.id === 'king' ? 'keepersRise' : 'shatter', { at: boss() })); on('bossDown', e => { if (!e || (e.id !== 'mournwing' && e.id !== 'king')) play(e && e.id === 'aegis' ? 'powerDown' : 'collapse', { at: boss() }); });
    on('bossFreed', () => play('choir')); on('purify', () => play('sparkle')); on('crystalsBreak', () => { play('shatter', { at: boss(), pitch: 4 }); play('sparkle', { at: boss() }); });
    on('kingAppear', () => play('kingDrone')); on('heartTaken', () => play('heartTaken')); on('gloomBurst', () => play('gloomBurst')); on('rift', () => play('rift'));
    on('timeslip', () => play('timeslip')); on('bladeWake', () => play('bladeWake')); on('anvil', e => play('anvil', { at: { x: e.x, y: app.era.groundAt(e.x, e.z) + 1, z: e.z } }));
    on('aggro', e => { if (e.pos) play(ROBOT[e.kind] ? 'alert' : 'chitter', { at: e.pos }); }); on('pounce', e => { if (e.pos) play(ROBOT[e.kind] ? 'servo' : 'snarl', { at: e.pos, pitch: 4, vol: 0.8 }); });
    on('stun', () => play('stun')); on('wake', () => play('wake'));
    on('travel', e => play(e.phase === 'arrive' ? 'arrive' : 'travel'));
    on('fall', () => play('bigSweep', { pitch: -4 })); on('portalWake', () => play('portalWake')); on('timeTravel', e => play(e.phase === 'arrive' ? 'timeArrive' : 'timeRush'));
    on('campCleared', () => play('victory')); on('pop', () => play('pop')); on('thud', () => play('land'));
    // the Sky Isles
    const at = e => e.pos || (e.x !== undefined ? { x: e.x, y: app.era.groundAt(e.x, e.z) + 1, z: e.z } : P());
    on('crackle', e => play('zap', { at: at(e) })); on('bolt', e => play('bolt', { at: at(e) }));
    on('screech', e => play('screech', { at: at(e) })); on('crash', e => play('landHard', { at: at(e), vol: 1.3, pitch: -2 }));
    on('curl', e => play('curl', { at: at(e) })); on('roll', e => play('roll', { at: at(e) })); on('clang', e => play('clang', { at: at(e) }));
    on('enemyFell', e => play('fallAway', { at: at(e) })); on('gust', () => play('gust'));
    // (the harp's strings, one by one, up a bright scale)
    on('harpNote', e => play('harpPluck', { pitch: [0, 4, 7, 11, 12, 16, 19][(e.i || 0) % 7] - 5 }));
    on('ariaStart', () => play('ariaStart')); on('ariaSet', () => play('ariaSet')); on('harpSing', () => play('harpSing'));
    on('songOfIsles', () => play('songOfIsles', { delay: 0.4 })); on('shardsBreak', () => { play('shatter', { pitch: 3 }); play('sparkle', { delay: 0.2 }); });
    on('eat', () => play('drink', { pitch: -3 }));
    // Neon City: the machines, the Viridian Cells and the relays
    on('lockOn', e => play('lockOn', { at: at(e) })); on('laser', e => play('laser', { at: at(e) }));
    on('growl', e => play(ROBOT[e.kind] ? 'mgrowl' : 'growl', { at: at(e) })); on('blink', e => play('blink', { at: at(e) }));
    on('pixelBurst', e => play('pixelBurst', { at: at(e) })); on('glitch', e => play('glitch', { at: at(e) }));
    on('servo', e => play('servo', { at: at(e) })); on('robotDown', e => play('robotDown', { at: at(e) }));
    on('cellStart', () => play('cellStart')); on('cellSet', () => play('cellSet'));
    on('relayRing', e => play('relayRing', { pitch: [0, 3, 7, 10, 12, 15][(e.i || 0) % 6] - 3 }));
    const bytePos = () => app.town && app.town.byte ? app.town.byte.pos : undefined;
    on('byteChirp', () => play('byteChirp', { at: bytePos() })); on('byteScan', () => play('byteScan', { at: bytePos() })); on('memory', () => play('memory'));
    on('relayOn', () => play('relayOn')); on('cityLit', () => play('cityLit', { delay: 0.4 }));
    // AEGIS, the guardian machine of Neon City
    on('aegisRumble', () => play('aegisRumble', { at: boss() })); on('aegisRise', () => play('aegisRise', { at: boss() })); on('aegisEye', () => play('aegisEye', { at: boss() }));
    on('aegisWall', () => play('hexWall')); on('aegisThrust', () => play('lanceThrust', { at: boss() })); on('aegisRush', () => play('shieldRush', { at: boss() }));
    on('aegisWind', (e = {}) => { if (e.kind === 'thrust') play('lanceCharge', { at: boss() }); else if (e.kind === 'beam') play('beamCharge', { at: boss() }); else if (e.kind === 'sweep') play('lanceCharge', { at: boss(), pitch: -7 }); else if (e.kind === 'volley') play('beamCharge', { at: boss(), pitch: 5, vol: 0.6 }); else if (e.kind === 'rush') play('servo', { at: boss(), pitch: -6 }); });
    on('aegisBlock', (e = {}) => play('shieldBlock', { at: e.at || boss() })); on('aegisShock', (e = {}) => play('aegisShock', { at: e.at || boss() })); on('aegisZap', () => play('zap', { vol: 0.8 }));
    on('aegisHex', (e = {}) => play('hexThrow', { at: e.at || boss(), vol: 0.7 })); on('aegisBurst', (e = {}) => play('hexBurst', { at: e.at || boss() }));
    on('aegisBeam', () => play('eyeBeam', { at: boss() })); on('aegisSweep', () => play('lanceSweep', { at: boss() })); on('aegisLift', () => play('thrusters', { at: boss() }));
    on('aegisOverload', () => play('overload', { at: boss() })); on('aegisBreach', () => play('breach', { at: boss() })); on('aegisSkid', () => play('servo', { at: boss(), pitch: -5, vol: 0.7 }));
    on('aegisHolo', () => play('holo')); on('aegisFall', () => { play('crash', { at: boss(), vol: 0.8, pitch: -3 }); play('clank', { at: boss(), pitch: -6, delay: 0.25 }); });
  }
}

// ---------- the music player ----------
const KM = kingMusic(EVENING_TUNE, MORNING_TUNE), FM = finaleMusic(EVENING_TUNE, MORNING_TUNE);   // (the last fight's music: king_audio.js; the ending's: finale_audio.js)
for (const X of [KM, FM, lakeMusic()]) { Object.assign(PROG, X.prog); Object.assign(MOODS, X.moods); for (const k in X.rhy) Object.assign(RHY[k], X.rhy[k]); }
const BOSS_MOOD = { boss: 1, cityboss: 1, skyboss: 1, ...KM.fast }, FIGHT = { combat: 1, ink: 1 };
const FLUTE = [[['i_flute', 'flute', 0, 0.36, 0], ['i_flute', 'flute', -12, 0.2, 4]]];
// (M.env: { part, or all: [[bar, how much], …] }: it goes from one to the next)
function envAt(L, bar) { if (!L) return 1; let a = L[0]; if (bar <= a[0]) return a[1]; for (const b of L) { if (bar < b[0]) return a[1] + (b[1] - a[1]) * (bar - a[0]) / (b[0] - a[0]); a = b; } return a[1]; }
class Music {
  constructor(A) {
    this.A = A; const ctx = this.ctx = A.ctx;
    this.parts = {}; for (const p of PARTS) { const g = ctx.createGain(); g.gain.value = 0; g.connect(A.mus); this.parts[p] = g; }
    this.mood = null; this.want = 'title'; this.bpm = 72; this.step = 0; this.bar = 0; this.bar0 = 0; this.next = ctx.currentTime + 0.15; this.held = {}; this.t = 0; this.combatT = 0;
    this.setMood('title', 0.1);
  }
  setMood(m, fade = 2.2) {
    if (this.mood === m) return; this.mood = m;
    const M = MOODS[m], t = this.ctx.currentTime;
    for (const p of PARTS) this.parts[p].gain.setTargetAtTime(this.level(p, 0), t, fade / 3);
  }
  // how loud a part is in this bar. (M.grow: { part: [silent until this bar, all of it from this bar] }; M.ebb: [from this bar, everything so much])
  level(p, bar) { const M = MOODS[this.mood], G = M.grow && M.grow[p], k = G ? Math.max(0, Math.min(1, (bar - G[0]) / (G[1] - G[0]))) : 1; return (M.mix[p] || 0) * 0.85 * k * (M.ebb && bar >= M.ebb[0] ? M.ebb[1] : 1) * (M.env ? envAt(M.env[p] || M.env.all, bar) : 1); }
  // a film wants its music on the dot: a new mood starts at its first bar, now
  cue(m) { if (!MOODS[m] || this.mood === m) return; this.want = m; this.t = 0.5; this.step = Math.ceil(this.step / 16) * 16; this.next = this.ctx.currentTime + 0.06; this.quick = true; this.sting = false; }
  // how long this mood has been playing (seconds; null: it is not this one)
  since(m) { return this.mood === m && this.at0 !== undefined ? this.ctx.currentTime - this.at0 : null; }
  // what the music should be right now
  pick() {
    const app = this.A.app, st = app.state;
    if (st === 'title' || st === 'loading' || (st === 'menu' && app.journal && app.journal.from === 'title')) return 'title';
    if (app.director && app.director.film) return app.director.mood || 'film';
    const king = app.era.id === 'end' && kingMood(app.boss); if (king) return king;
    if (app.boss && app.boss.awake) return app.era.id === 'city' ? 'cityboss' : app.era.id === 'sky' ? 'skyboss' : 'boss';
    const P = app.player.pos;
    const fight = app.combat && app.combat.enemies.some(e => e.alive && e.aggro && e.state !== 'dying' && Math.hypot(e.pos.x - P.x, e.pos.z - P.z) < 45);
    if (fight) this.combatT = 6; if (this.combatT > 0) return app.era.id === 'end' ? 'ink' : 'combat';
    // on Nimbus's back in the air (and a while after: it lands and takes off all the time)
    const Rd = app.player.ride; if (Rd && Rd.icon === 'dragon') { if (Rd.n.air && Rd.airT > 2) this.flyT = 7; } else this.flyT = 0; if (this.flyT > 0) { this.flyT -= 0.5; return 'flight'; }
    if (app.under && app.under.on) return 'lake';
    if (app.era.id === 'end') return app.era.free && app.sky.night > 0.6 ? 'starlight' : app.prog.end && app.prog.end.done ? 'firstmorning' : 'evening';
    const E = app.era, sky = E.id === 'sky', city = E.id === 'city', v = E.musicVillage || (E.T && E.T.P ? E.T.P.village : null);
    const gloom = E.corrAt(P.x, P.z); if (gloom > (city ? 0.6 : 0.45)) return city ? 'citygloom' : 'gloom';
    const night = app.sky.night || 0, Y = app.party; if (Y && Y.on && !Y.leaving && Math.hypot(P.x - 150, P.z - 880) < 150) return 'lanterns';
    if (city) return v && Math.hypot(P.x - v.x, P.z - v.z) < 170 ? 'market' : night > 0.55 ? 'citynight' : 'city';
    if (v && Math.hypot(P.x - v.x, P.z - v.z) < 150 && night < 0.5) return sky ? 'aerie' : 'village';
    return night > 0.55 ? (sky ? 'skynight' : 'night') : (sky ? 'sky' : 'day');
  }
  update(dt) {
    const ctx = this.ctx, now = ctx.currentTime;
    this.combatT -= dt; this.t -= dt;
    if (this.t <= 0) { this.t = 0.5; this.want = this.pick(); }
    // (after a long pause, don't play every missed note at once)
    if (this.next < now - 0.2) { this.next = now + 0.05; }
    while (this.next < now + 0.3) {
      const urgent = this.want !== this.mood && (FIGHT[this.want] || BOSS_MOOD[this.want] || this.want === 'dark' || this.mood === 'title');
      if (urgent && this.step % 4 === 0 && this.step % 16 !== 0) { this.step = Math.ceil(this.step / 16) * 16; this.sting = true; }
      if (this.step % 16 === 0) {
        // moods change at the start of a bar
        if (this.want !== this.mood) {
          const fast = BOSS_MOOD[this.want] || FIGHT[this.want] || BOSS_MOOD[this.mood];
          // into a fight: one big drum on the change
          if (fast && this.sting && (BOSS_MOOD[this.want] || FIGHT[this.want])) this.hit(this.want === 'cityboss' ? 'i_dkick' : 'i_taiko', this.next, FIGHT[this.want] ? 0.6 : 0.9, null, -2);
          this.setMood(this.want, this.quick ? 0.2 : fast ? 1.2 : 3); this.bar0 = this.step / 16; this.at0 = this.next;   // (every mood starts at its own first bar, so a tune starts at the beginning)
        }
        this.sting = this.quick = false;
        const M = MOODS[this.mood]; if (M.bpm !== this.bpm) this.bpm = M.bpm;
        this.bar = this.step / 16 - this.bar0;
        if (this.bar && (M.grow || M.ebb || M.env)) for (const p of PARTS) if (M.mix[p]) this.parts[p].gain.setTargetAtTime(this.level(p, this.bar), this.next, 60 / this.bpm * 1.3);
      }
      this.tick(this.next, this.step % 16, this.bar);
      this.next += 60 / this.bpm / 4; this.step++;
    }
  }
  note(inst, m, t, len, vol = 1, part) {
    const A = this.A, B = A.bufs[inst]; if (!B) return null;
    const bases = BASES[inst] || [60]; let k = 0; for (let i = 1; i < bases.length; i++) if (Math.abs(bases[i] - m) < Math.abs(bases[k] - m)) k = i;
    const src = this.ctx.createBufferSource(); src.buffer = B[Math.min(k, B.length - 1)]; src.playbackRate.value = midiRate(m, bases[k]);
    const g = this.ctx.createGain(); g.gain.value = vol; src.connect(g); g.connect(this.parts[part || 'pad']);
    src.start(t);
    if (len) { g.gain.setValueAtTime(vol, t + len); g.gain.setTargetAtTime(0, t + len, 0.12); src.stop(t + len + 0.8); }
    return src;
  }
  hit(inst, t, vol, part, pitch = 0) {
    const B = this.A.bufs[inst]; if (!B) return;
    const src = this.ctx.createBufferSource(); src.buffer = B[Math.floor(Math.random() * B.length)]; if (pitch) src.detune.value = pitch * 100;
    const g = this.ctx.createGain(); g.gain.value = vol; src.connect(g); g.connect(part ? this.parts[part] : this.A.mus); src.start(t);
  }
  tick(t, s, bar) {
    const mood = this.mood, M = MOODS[mood], prog = PROG[mood] || PROG.day, mix = M.mix; if (M.stop !== undefined && bar * 16 + s > M.stop) return;      // (M.stop: this is its last note)
    // (M.from: the song starts in this bar. 'G|A' in the chords: half a bar of each)
    const tb = bar - (M.from || 0), names = prog[tb < 0 ? 0 : tb % prog.length].split('|'), two = names.length > 1, C = chord(names[two && s >= 8 ? 1 : 0]), sp = 60 / this.bpm / 4, barLen = sp * 16, hold = two ? barLen / 2 : barLen;
    const on = (p) => (mix[p] || 0) > 0.01;
    // chord tones, from D3 up, in a little range
    const tones = (base, lo, hi) => { const out = []; for (let o = -2; o <= 3; o++) for (const x of C.t) { const m = base + C.r + x + o * 12; if (m >= lo && m <= hi) out.push(m); } return out.sort((a, b) => a - b); };
    if (s === 0 || (two && s === 8)) {
      if (on('pad')) for (const m of tones(50, 57, 69).slice(0, 4)) this.note('i_pad', m, t, hold + 0.3, 0.32, 'pad');
      if (on('choir') && (M.each || bar % 2 === 0)) for (const m of tones(50, 62, 74).slice(0, 3)) this.note('i_choir', m, t, M.each ? hold + 0.1 : barLen * 2, 0.3, 'choir');
      if (on('brass') && !M.each && (bar % 2 === 1 || M.stabs || mood === 'boss' || mood === 'cityboss')) for (const m of tones(50, 55, 69).slice(0, 3)) this.note('i_brass', m, t, sp * (M.stabs || mood === 'boss' || mood === 'cityboss' ? 6 : 10), 0.35, 'brass');
      if (s === 0 && on('cymbal') && (M.swell ? M.swell.includes(tb % 8) : bar % 4 === 3)) this.hit('i_cymbal', t + barLen - 1.6, 0.5, 'cymbal');   // (a swell that peaks on the next bar)
    }
    // bass
    const BR = RHY.bass[mood]; if (BR && on('bass')) for (const [st, kind, len] of BR) if (st === s) { const r = 38 + ((C.r % 12) + 12) % 12, m = kind === 'f' ? r + 7 : kind === 'o' ? r + 12 : r; this.note('i_bass', m > 49 ? m - 12 : m, t, sp * len, 0.6, 'bass'); }
    // the synth bass and arpeggios (Neon City)
    const SB = RHY.sub[mood]; if (SB && on('sub')) for (const [st, kind, len] of SB) if (st === s) { const r = 38 + ((C.r % 12) + 12) % 12, m = kind === 'f' ? r + 7 : kind === 'o' ? r + 12 : r; this.note('i_sub', m > 49 ? m - 12 : m, t, sp * len * 0.9, 0.55, 'sub'); }
    if (M.arp && on('arp')) { const i = M.arp[s]; if (i !== null && i !== undefined) { const T = tones(50, 62, 86); this.note('i_arp', T[Math.min(T.length - 1, i + 1)], t, sp * 1.7, 0.34, 'arp'); } }
    // harp
    if (M.harp && on('harp')) { const i = M.harp[s]; if (i !== null && i !== undefined) { const T = tones(50, 57, 81); const m = T[Math.min(T.length - 1, i + 1)]; this.note('i_harp', m, t, 0, 0.42, 'harp'); } }
    // lute strums (village)
    if (on('lute') && [0, 3, 6, 8, 11, 14].includes(s)) { const T = tones(50, 55, 71).slice(0, 4), up = s % 2 === 0; (up ? T : [...T].reverse()).forEach((m, i) => this.note('i_lute', m, t + i * 0.012, 0, s === 0 || s === 8 ? 0.4 : 0.26, 'lute')); }
    // bells (night, gloom)
    if (on('bell')) { const R = rng(bar * 31 + s * 7 + 3); if ((s === 0 || s === 6 || s === 10) && R() < (mood === 'night' ? 0.7 : 0.4)) { const T = tones(50, 74, 88); this.note('i_bell', T[Math.floor(R() * T.length)], t, 0, 0.3, 'bell'); } }
    // the flute's tune: two bars on, two bars off
    const lead = on('lead');
    // (a mood with a tune of its own: eight bars of it, then eight without (M.every: 8 = again at once); M.by says who plays it each time round)
    if (M.tune) { const by = M.by || FLUTE, ev = M.every || 16; if (tb >= 0 && tb % ev < 8) for (const [b, st, len, m] of M.tune) if (b === tb % 8 && st === s) for (const [inst, part, up, vol, from] of by[Math.floor(tb / ev) % by.length]) if (on(part) && b >= from) this.note(inst, m + up, t, sp * len * 0.97, vol, part); }
    else if ((on('flute') || lead) && bar % 4 < 2) {
      const tune = TUNES[Math.floor(bar / 4) % TUNES.length], at = (bar % 2) * 16 + s;
      for (const [st, len] of tune) if (st === at) {
        const R = rng(Math.floor(bar / 4) * 97 + st), strong = st % 8 === 0, Cn = st + len > 16 && bar % 2 === 0 ? C : C;
        let m;
        if (strong || R() < 0.5) { const T = tones(50, 69, 86); m = T[Math.floor(R() * T.length)]; }
        else { const sc = M.scale, deg = Math.floor(R() * 7); m = 74 + sc[deg] + (R() < 0.3 ? 12 : 0); }
        this.lastFlute = m; this.note(lead ? 'i_lead' : 'i_flute', m, t, sp * len * 0.95, lead ? 0.26 : 0.32, lead ? 'lead' : 'flute');
      }
    }
    // the old men's choir: the root and the fifth, held
    if (on('low') && s === 0) { const r = 38 + ((C.r % 12) + 12) % 12; for (const m of [r, r + 7]) this.note('i_low', m > 52 ? m - 12 : m, t, barLen * 0.96, 0.4, 'low'); }
    // drums
    for (const [inst, part] of [['i_frame', 'frame'], ['i_kick', 'kick'], ['i_taiko', 'taiko'], ['i_dkick', 'dkick'], ['i_clap', 'clap']]) { const R = RHY[part] && RHY[part][mood]; if (R && on(part)) for (const [st, v] of R) if (st === s && (part !== 'taiko' || mood !== 'dark' || bar % 2 === 0)) this.hit(inst, t, v * 0.7, part); }
    const SH = RHY.shaker[mood]; if (SH && on('shaker') && SH.includes(s)) this.hit('i_shaker', t, s % 4 === 2 ? 0.5 : 0.3, 'shaker');
    if (M.clock) for (const [st, v] of M.clock) if (st === s) this.hit(st % 8 ? 'clockTick' : 'woodTok', t, v, 'hat', st === 8 ? -3 : 0);
    const HT = RHY.hat[mood]; if (HT && on('hat') && HT.includes(s)) this.hit('i_hat', t, s % 4 === 2 ? 0.55 : 0.32, 'hat');
    // the strings' running figure (fights)
    const ST = RHY.strings[mood]; if (ST && on('strings')) { const T = tones(38, 38, 57); const m = T[Math.min(T.length - 1, ST[s])]; this.note('i_strings', m, t, 0, s % 4 === 0 ? 0.42 : 0.3, 'strings'); }
  }
}

// ---------- the sounds of the land ----------
class Ambience {
  constructor(A) {
    this.A = A; this.ctx = A.ctx; this.loops = {}; this.t = 0; this.birdT = 2; this.owlT = 10;
    this.carT = 3;
    for (const n of ['amb_wind', 'amb_leaves', 'amb_water', 'amb_fall', 'amb_crickets', 'amb_gloom', 'amb_city', 'amb_hum', 'amb_deep']) if (A.bufs[n]) this.ready(n);
  }
  ready(name) {
    if (this.loops[name]) return;
    const ctx = this.ctx, src = ctx.createBufferSource(); src.buffer = this.A.bufs[name][0]; src.loop = true;
    const g = ctx.createGain(); g.gain.value = 0; src.connect(g); g.connect(this.A.amb);
    if (name === 'amb_water' || name === 'amb_fall') { const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (p) { g.disconnect(); g.connect(p); p.connect(this.A.amb); this.loops[name + '_pan'] = p; } }
    src.start(ctx.currentTime + Math.random() * 0.1, Math.random() * src.buffer.duration);
    this.loops[name] = g;
  }
  level(name, v, pan) { (this.lv || (this.lv = {}))[name] = v; const g = this.loops[name]; if (!g) return; g.gain.setTargetAtTime(v, this.ctx.currentTime, 0.8); const p = this.loops[name + '_pan']; if (p && pan !== undefined) p.pan.setTargetAtTime(pan, this.ctx.currentTime, 0.5); }
  update(dt) {
    const A = this.A, app = A.app; this.t -= dt; this.birdT -= dt; this.owlT -= dt;
    const title = app.state === 'title' || (app.state === 'menu' && app.journal && app.journal.from === 'title');
    const cam = app.camera.position, P = title ? cam : app.player.pos, E = app.era;
    if (this.t <= 0) {
      this.t = 0.4;
      const env = app.env || { leaves: 0.3, gloom: 0 }, night = app.sky.night || 0, film = app.director && app.director.film;
      const gy = E.T.height(P.x, P.z), alt = clamp((cam.y - gy - 6) / 80, 0, 1), peaks = E.T.regionAt ? E.T.regionAt(P.x, P.z).peaks || 0 : 0;
      // water close by: look around in two rings
      let wN = 0, wx = 0, wz = 0;
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = i % 2 ? 28 : 12, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (E.waterAt(x, z) > E.T.height(x, z) + 0.2) { wN += i % 2 ? 0.6 : 1; wx += Math.cos(a); wz += Math.sin(a); } }
      if (E.waterAt(P.x, P.z) > gy + 0.2) wN += 2;
      const F = E.fallNear ? E.fallNear(P.x, P.z) : E.T.FALL, fd = F ? Math.hypot(P.x - F.x, P.z - F.z) : 1e9;
      const wet = app.under && app.under.on, k = (title ? 0.6 : film ? 0.5 : 1) * (wet ? 0.05 : 1), end = E.id === 'end', still = end && !(app.prog.end && app.prog.end.done);   // (in the evening that never ends no wind blows, and the water does not move)
      this.level('amb_wind', k * (0.16 + alt * 0.4 + peaks * 0.35 + (E.id === 'sky' ? 0.1 : 0)) * (1 - (env.leaves || 0) * 0.3) * (still ? 0.22 : 1));
      this.level('amb_deep', wet ? (app.under.dry ? 0.16 : 0.5) * (film ? 0.7 : 1) : 0);      // (the lake from the inside; in the bubble hardly any of it)
      this.level('amb_leaves', k * (env.leaves || 0) * 0.3 * (1 - (env.gloom || 0) * 0.6));
      const pan = (wx || wz) ? this.panOf(P.x + wx, P.z + wz) : 0;
      this.level('amb_water', k * clamp(wN / 6, 0, 1) * (still ? 0.03 : end ? 0.2 : 0.5), pan);
      this.level('amb_fall', k * clamp(1 - fd / 260, 0, 1) * 0.8, F ? this.panOf(F.x, F.z) : 0);
      const city = E.id === 'city';
      this.level('amb_crickets', E.quiet ? 0 : k * night * (1 - (env.gloom || 0)) * 0.13 * (city ? clamp((env.leaves || 0) * 2, 0, 1) : 1));
      this.level('amb_city', city ? k * (0.32 + alt * 0.12) * (1 - (env.leaves || 0) * 0.8) : 0);
      this.city = city;
      this.level('amb_gloom', k * clamp((env.gloom || 0) * 1.3, 0, 1) * 0.55);
      this.level('amb_hum', app.threads && !title ? k * app.threads.vault.hum * 0.4 : 0);   // (the Singing Stones of Aldermoor)
      this.night = night; this.leaves = env.leaves || 0; this.gloom = env.gloom || 0; this.k = k;
    }
    // birds by day, the odd owl at night (somewhere around, not too close)
    if (this.birdT <= 0) {
      this.birdT = 1.5 + Math.random() * 4.5;
      if (!(app.under && app.under.on) && !(E.id === 'end' && !(app.prog.end && app.prog.end.done)) && !E.quiet && (this.night || 0) < 0.4 && (this.gloom || 0) < 0.3 && (!this.city || (this.leaves || 0) > 0.2)) { const a = Math.random() * Math.PI * 2, r = 18 + Math.random() * 40; A.play('bird', { at: { x: P.x + Math.cos(a) * r, y: Math.max(E.T.height(P.x, P.z), P.y - 6) + 8 + Math.random() * 10, z: P.z + Math.sin(a) * r }, vol: (this.k || 1) * (0.6 + (this.leaves || 0) * 0.6), bus: A.amb }); }
    }
    // flying cars going over (Neon City)
    this.carT -= dt;
    if (this.carT <= 0) { this.carT = 2.5 + Math.random() * 5; if (this.city && !title) { const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 50; A.play('carPass', { at: { x: P.x + Math.cos(a) * r, y: P.y + 30 + Math.random() * 30, z: P.z + Math.sin(a) * r }, vol: (this.k || 1) * 0.9, bus: A.amb }); } }
    if (this.owlT <= 0) { this.owlT = 14 + Math.random() * 20; if ((this.night || 0) > 0.6 && (this.leaves || 0) > 0.25) { const a = Math.random() * Math.PI * 2; A.play('owl', { at: { x: P.x + Math.cos(a) * 45, y: E.T.height(P.x, P.z) + 12, z: P.z + Math.sin(a) * 45 }, bus: A.amb }); } }
  }
  panOf(x, z) { return this.A.space({ x, y: this.A.app.camera.position.y, z }).pan; }
}
