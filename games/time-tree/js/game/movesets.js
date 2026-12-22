// How every weapon swings. A move is a short timeline: where the weapon points (turn: 0 straight ahead, + towards the
// hero's left; up/down), how far the arm reaches, how the body twists, leans and bobs, when it hits and what, how far
// it carries Sprig forward, and when the next move of the combo may start. Each weapon has its own combo.
//
// A key of the timeline: { u: 0..1 through the move, a: [turn, up] of the weapon (or right blade / fist), e: how far
// the arm reaches (1 = as usual), p: [x, y, z] the right hand held at this very spot (0 = free again), b: [turn, up]
// of the left blade or fist, f: its reach, tw: body twist, le: lean, bo: up/down, s: 1 = fast at first, then slowing }
// Whatever a key leaves out stays as it was.
//
// hit: [from, to] (or several, each hits anew), reach and arc (degrees; line: a narrow thrust this wide instead),
// dmg (x the weapon's), knock (below zero pulls), stagger, launch, lunge: [from, to, metres], hop: [when, speed],
// spin: [from, to, turns] turns Sprig round, open: when the next move may start, stop: the freeze on a hit,
// impact: when it strikes the ground (ring: how wide that hits all round), heavy: a charged move (scaled by power),
// streak: a band of light behind Sprig while the lunge lasts

const D = { u: 0, a: [0, 0], e: 1, p: 0, b: [40, -30], f: 1, tw: 0, le: 0, bo: 0, s: 0 };
// the timeline as plain numbers: [u, turn, up, reach, pinned (0..1), x, y, z, turn2, up2, reach2, twist, lean, bob, snap]
export function timeline(keys) {
  let k = Object.assign({}, D), pin = [0, 0.72, 0.5];
  return keys.map(q => {
    k = Object.assign({}, k, { s: 0 }, q); if (Array.isArray(k.p)) pin = k.p;
    return [k.u, k.a[0], k.a[1], k.e, Array.isArray(k.p) ? 1 : 0, pin[0], pin[1], pin[2], k.b[0], k.b[1], k.f, k.tw, k.le, k.bo, k.s ? 1 : 0];
  });
}
export function sampleKeys(K, u, out) {
  let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1]; let t = Math.max(0, Math.min(1, (u - a[0]) / Math.max(1e-4, b[0] - a[0])));
  t = b[14] ? 1 - Math.pow(1 - t, 3) : t * t * (3 - 2 * t);
  for (let k = 1; k < 14; k++) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}

const M = {
  // ---------- the sword (Sproutblade): cut, cut back, overhead with a hop ----------
  l1: { dur: 0.42, hit: [0.3, 0.56], reach: 2.7, arc: 170, dmg: 1, knock: 4.5, stagger: 12, lunge: [0.2, 0.5, 2.4], open: 0.5, stop: 0.05, shake: 0.07,
    keys: [{ u: 0, a: [-45, 14], tw: -0.2, le: 0.05 }, { u: 0.26, a: [-135, 18], tw: -0.7, le: 0.12, bo: -0.02 }, { u: 0.56, a: [92, 0], tw: 0.65, le: 0.22, bo: -0.04, s: 1 }, { u: 1, a: [70, -12], tw: 0.35, le: 0.08, bo: 0 }] },
  l2: { dur: 0.42, hit: [0.28, 0.54], reach: 2.7, arc: 170, dmg: 1.05, knock: 4.5, stagger: 12, lunge: [0.2, 0.5, 2.4], open: 0.48, stop: 0.05, shake: 0.07,
    keys: [{ u: 0, a: [75, -8], tw: 0.4, le: 0.1 }, { u: 0.22, a: [125, -30], tw: 0.75, le: 0.14, bo: -0.03 }, { u: 0.54, a: [-100, 34], tw: -0.7, le: 0.2, bo: 0, s: 1 }, { u: 1, a: [-80, 22], tw: -0.4, le: 0.06 }] },
  l3: { dur: 0.68, hit: [0.42, 0.56], reach: 3.1, arc: 130, dmg: 1.9, knock: 9, stagger: 34, launch: 4, lunge: [0.28, 0.52, 3.6], hop: [0.24, 5.2], stop: 0.085, shake: 0.32, impact: 0.52, big: 1,
    keys: [{ u: 0, a: [-30, 30], tw: -0.25 }, { u: 0.36, a: [0, 135], tw: 0, le: -0.32, bo: 0.08 }, { u: 0.54, a: [0, -58], le: 0.62, bo: -0.12, s: 1 }, { u: 1, a: [0, -42], le: 0.32, bo: -0.04 }] },
  // ---------- the briar's dance (Cinderbriar): a rising cut, a turning one, a thrust, a leaping cross ----------
  c1: { dur: 0.36, hit: [0.26, 0.54], reach: 2.7, arc: 170, dmg: 0.9, knock: 3.5, stagger: 10, lunge: [0.16, 0.5, 2.4], open: 0.5, stop: 0.045, shake: 0.06,
    keys: [{ u: 0, a: [-60, -10], tw: -0.3 }, { u: 0.22, a: [-120, -42], tw: -0.75, le: 0.24, bo: -0.08 }, { u: 0.54, a: [70, 52], tw: 0.6, le: -0.04, bo: 0.04, s: 1 }, { u: 1, a: [80, 40], tw: 0.4, bo: 0 }] },
  c2: { dur: 0.46, hit: [0.16, 0.8], reach: 2.8, arc: 360, dmg: 1, knock: 4, stagger: 12, lunge: [0.1, 0.7, 2.6], spin: [0.06, 0.76, 1], open: 0.72, stop: 0.045, shake: 0.06,
    keys: [{ u: 0, a: [60, 20], tw: 0.2 }, { u: 0.12, a: [-92, 6], tw: 0, le: 0.12, bo: 0.06, s: 1 }, { u: 0.8, a: [-92, -4], le: 0.1, bo: 0.02 }, { u: 1, a: [-60, 0], tw: -0.2, bo: 0 }] },
  c3: { dur: 0.32, hit: [0.36, 0.62], reach: 3.3, arc: 60, line: 0.55, dmg: 0.95, knock: 3, stagger: 10, lunge: [0.26, 0.58, 2.6], open: 0.62, stop: 0.04, shake: 0.06,
    keys: [{ u: 0, a: [-30, 5], e: 0.8, tw: -0.4 }, { u: 0.32, a: [-14, 6], e: 0.15, tw: -0.75, le: 0.1 }, { u: 0.56, a: [0, 0], e: 1.6, tw: 0.35, le: 0.3, s: 1 }, { u: 1, a: [10, 0], e: 1, tw: 0.1, le: 0.1 }] },
  c4: { dur: 0.7, hits: [[0.34, 0.48], [0.5, 0.66]], reach: 3.1, arc: 200, dmg: 1.05, knock: 7, stagger: 22, launch: 4, lunge: [0.16, 0.6, 3.6], hop: [0.12, 6], stop: 0.07, shake: 0.22, impact: 0.62, big: 1,
    keys: [{ u: 0, a: [30, 10], e: 1, tw: 0.2 }, { u: 0.28, a: [-140, 60], tw: -0.8, le: -0.2, bo: 0.1 }, { u: 0.46, a: [100, -30], tw: 0.7, le: 0.25, s: 1 }, { u: 0.52, a: [130, 50], tw: 0.8 }, { u: 0.66, a: [-80, -48], tw: -0.6, le: 0.5, bo: -0.12, s: 1 }, { u: 1, a: [-60, -30], tw: -0.3, le: 0.2, bo: 0 }] },
  // ---------- lightning's temper (Skysplitter): thrust, two flicks, straight through ----------
  k1: { dur: 0.28, hit: [0.34, 0.62], reach: 3.3, arc: 60, line: 0.5, dmg: 0.8, knock: 2.5, stagger: 8, lunge: [0.24, 0.56, 2.8], open: 0.6, stop: 0.035, shake: 0.05,
    keys: [{ u: 0, a: [-20, 10], e: 0.6, tw: -0.4 }, { u: 0.3, a: [-8, 6], e: 0.1, tw: -0.7, le: 0.08 }, { u: 0.55, a: [2, 0], e: 1.65, tw: 0.4, le: 0.32, s: 1 }, { u: 1, a: [10, 4], e: 1.1, tw: 0.2, le: 0.12 }] },
  k2: { dur: 0.28, hit: [0.24, 0.56], reach: 2.7, arc: 160, dmg: 0.75, knock: 3, stagger: 8, lunge: [0.16, 0.5, 1.8], open: 0.54, stop: 0.035, shake: 0.05,
    keys: [{ u: 0, a: [40, 20], e: 1, tw: 0.3 }, { u: 0.2, a: [110, 24], tw: 0.65 }, { u: 0.54, a: [-95, -22], tw: -0.6, le: 0.18, s: 1 }, { u: 1, a: [-80, -20], tw: -0.35, le: 0.05 }] },
  k3: { dur: 0.3, hit: [0.24, 0.56], reach: 2.7, arc: 160, dmg: 0.8, knock: 3.5, stagger: 9, launch: 3, lunge: [0.16, 0.5, 1.8], open: 0.56, stop: 0.035, shake: 0.05,
    keys: [{ u: 0, a: [-90, -30], tw: -0.4 }, { u: 0.2, a: [-120, -40], tw: -0.7, bo: -0.06 }, { u: 0.56, a: [60, 60], tw: 0.55, bo: 0.05, s: 1 }, { u: 1, a: [40, 50], tw: 0.25, bo: 0 }] },
  k4: { dur: 0.52, hit: [0.36, 0.66], reach: 3.4, arc: 90, line: 0.95, dmg: 2, knock: 5, stagger: 30, through: 1, streak: 1, lunge: [0.34, 0.6, 7.5], stop: 0.06, shake: 0.24, big: 1,
    keys: [{ u: 0, a: [-60, 10], e: 0.8, tw: -0.5 }, { u: 0.32, a: [-150, 4], e: 0.7, tw: -0.95, le: 0.4, bo: -0.14 }, { u: 0.6, a: [80, 4], e: 1.2, tw: 0.75, le: 0.4, bo: -0.08, s: 1 }, { u: 1, a: [95, -8], e: 1, tw: 0.4, le: 0.1, bo: 0 }] },
  // ---------- the drawn blade (Frostline): one long breath, one cut; back; and the slow one ----------
  f1: { dur: 0.5, hit: [0.46, 0.64], reach: 3.3, arc: 200, dmg: 1.15, knock: 4, stagger: 16, lunge: [0.38, 0.58, 3.2], open: 0.68, stop: 0.07, shake: 0.09,
    keys: [{ u: 0, a: [120, -30], e: 0.5, tw: 0.4, le: 0.15 }, { u: 0.42, a: [165, -24], e: 0.35, tw: 0.95, le: 0.34, bo: -0.1 }, { u: 0.6, a: [-105, 8], e: 1.25, tw: -0.75, le: 0.14, bo: -0.02, s: 1 }, { u: 1, a: [-120, 14], e: 1.1, tw: -0.6, le: 0.04, bo: 0 }] },
  f2: { dur: 0.42, hit: [0.32, 0.58], reach: 3.1, arc: 190, dmg: 1.05, knock: 4, stagger: 14, lunge: [0.22, 0.52, 2.2], open: 0.6, stop: 0.055, shake: 0.08,
    keys: [{ u: 0, a: [-120, 14], e: 1.1, tw: -0.6 }, { u: 0.28, a: [-150, 30], tw: -0.85, le: 0.06 }, { u: 0.56, a: [100, -14], e: 1.2, tw: 0.75, le: 0.24, s: 1 }, { u: 1, a: [90, -20], e: 1, tw: 0.45, le: 0.08 }] },
  f3: { dur: 0.9, hit: [0.56, 0.68], reach: 3.7, arc: 90, dmg: 2.5, knock: 8, stagger: 45, lunge: [0.46, 0.64, 3.6], stop: 0.1, shake: 0.32, impact: 0.64, big: 1,
    keys: [{ u: 0, a: [60, 0], tw: 0.3 }, { u: 0.3, a: [-10, 120], e: 0.9, tw: -0.1, le: -0.22, bo: 0.04 }, { u: 0.52, a: [-10, 128], e: 0.9, tw: -0.1, le: -0.26, bo: 0.05 }, { u: 0.66, a: [0, -50], e: 1.3, tw: 0, le: 0.58, bo: -0.12, s: 1 }, { u: 1, a: [0, -45], e: 1.1, le: 0.34, bo: -0.05 }] },
  // ---------- the greatblade ----------
  g1: { dur: 0.68, hit: [0.4, 0.62], reach: 3.5, arc: 200, dmg: 1, knock: 7, stagger: 32, lunge: [0.3, 0.58, 2.8], open: 0.68, stop: 0.08, shake: 0.14,
    keys: [{ u: 0, a: [-70, 30], tw: -0.4 }, { u: 0.36, a: [-155, 36], tw: -0.95, le: -0.08, bo: 0.03 }, { u: 0.62, a: [108, -10], tw: 0.85, le: 0.3, bo: -0.07, s: 1 }, { u: 1, a: [85, -22], tw: 0.45, le: 0.1, bo: 0 }] },
  g2: { dur: 0.66, hit: [0.36, 0.6], reach: 3.5, arc: 200, dmg: 1.05, knock: 7, stagger: 32, launch: 2, lunge: [0.26, 0.56, 2.6], open: 0.66, stop: 0.08, shake: 0.14,
    keys: [{ u: 0, a: [95, -14], tw: 0.5 }, { u: 0.32, a: [150, -34], tw: 0.98, le: 0.2, bo: -0.06 }, { u: 0.6, a: [-112, 44], tw: -0.9, le: 0.1, bo: 0.03, s: 1 }, { u: 1, a: [-88, 34], tw: -0.45, bo: 0 }] },
  g3: { dur: 0.98, hit: [0.5, 0.62], reach: 3.9, arc: 150, dmg: 2, knock: 10, stagger: 65, launch: 6, lunge: [0.3, 0.54, 3.8], hop: [0.27, 5.8], stop: 0.11, shake: 0.45, impact: 0.56, ring: 3.2, big: 1,
    keys: [{ u: 0, a: [-50, 40], tw: -0.3 }, { u: 0.42, a: [0, 152], tw: 0, le: -0.36, bo: 0.1 }, { u: 0.58, a: [0, -56], le: 0.66, bo: -0.15, s: 1 }, { u: 1, a: [0, -44], le: 0.34, bo: -0.05 }] },
  // the clock's hand (the Second Hand): from nine to three, four ticks all the way round, and twelve
  t1: { dur: 0.62, hit: [0.34, 0.62], reach: 3.6, arc: 200, dmg: 1, knock: 5, stagger: 28, lunge: [0.26, 0.56, 2.6], open: 0.68, stop: 0.07, shake: 0.12,
    keys: [{ u: 0, a: [-80, 0], tw: -0.4 }, { u: 0.3, a: [-120, -25], tw: -0.85, le: 0.1 }, { u: 0.46, a: [-20, 70], tw: 0, le: -0.06, bo: 0.05, s: 1 }, { u: 0.62, a: [100, -18], tw: 0.85, le: 0.28, bo: -0.06, s: 1 }, { u: 1, a: [90, -20], tw: 0.5, le: 0.1, bo: 0 }] },
  t2: { dur: 0.98, hits: [[0.08, 0.2], [0.28, 0.4], [0.48, 0.6], [0.68, 0.8]], reach: 3.6, arc: 130, dmg: 0.5, knock: 3, stagger: 14, lunge: [0.06, 0.8, 2], ticks: 4, spin: [0.06, 0.8, -1], open: 0.82, stop: 0.035, shake: 0.08,
    keys: [{ u: 0, a: [80, 0], tw: 0.4 }, { u: 0.1, a: [20, 0], tw: 0, le: 0.14, s: 1 }, { u: 0.8, a: [20, 0], le: 0.14 }, { u: 1, a: [0, 30], le: 0 }] },
  t3: { dur: 0.96, hit: [0.52, 0.64], reach: 4, arc: 130, dmg: 2.2, knock: 10, stagger: 65, launch: 6, lunge: [0.34, 0.56, 3.6], hop: [0.3, 6], stop: 0.12, shake: 0.45, impact: 0.58, ring: 3.4, big: 1,
    keys: [{ u: 0, a: [0, 40] }, { u: 0.3, a: [0, 90], le: -0.12, bo: 0.06 }, { u: 0.46, a: [0, 160], le: -0.38, bo: 0.12 }, { u: 0.6, a: [0, -56], le: 0.66, bo: -0.15, s: 1 }, { u: 1, a: [0, -44], le: 0.34, bo: -0.05 }] },
  // ---------- the hammer ----------
  h1: { dur: 0.78, hit: [0.44, 0.64], reach: 3.2, arc: 190, dmg: 1, knock: 11, stagger: 48, lunge: [0.34, 0.6, 2.4], open: 0.72, stop: 0.1, shake: 0.2,
    keys: [{ u: 0, a: [-80, 0], tw: -0.4 }, { u: 0.4, a: [-165, -8], tw: -1.05, le: 0.1, bo: -0.05 }, { u: 0.64, a: [100, -4], tw: 0.95, le: 0.3, bo: -0.05, s: 1 }, { u: 1, a: [110, -30], tw: 0.6, le: 0.16, bo: 0 }] },
  h2: { dur: 0.76, hit: [0.42, 0.62], reach: 3.2, arc: 190, dmg: 1.1, knock: 11, stagger: 48, launch: 5, lunge: [0.32, 0.58, 2.4], open: 0.72, stop: 0.1, shake: 0.2,
    keys: [{ u: 0, a: [115, -34], tw: 0.6 }, { u: 0.36, a: [160, -50], tw: 1.05, le: 0.26, bo: -0.1 }, { u: 0.62, a: [-95, 46], tw: -0.9, le: -0.06, bo: 0.05, s: 1 }, { u: 1, a: [-100, 60], tw: -0.5, bo: 0 }] },
  h3: { dur: 1.12, hit: [0.52, 0.6], reach: 3.4, arc: 130, dmg: 2.2, knock: 12, stagger: 95, launch: 8, lunge: [0.3, 0.55, 3.2], hop: [0.28, 6.4], stop: 0.14, shake: 0.65, impact: 0.56, ring: 4.2, big: 1,
    keys: [{ u: 0, a: [-60, 60], tw: -0.3 }, { u: 0.42, a: [0, 165], tw: 0, le: -0.42, bo: 0.12 }, { u: 0.57, a: [0, -52], le: 0.72, bo: -0.18, s: 1 }, { u: 1, a: [0, -48], le: 0.42, bo: -0.08 }] },
  // the frying pan: bonk, bonk, BONK
  p1: { dur: 0.42, hit: [0.36, 0.58], reach: 2.5, arc: 150, dmg: 0.95, knock: 7, stagger: 22, lunge: [0.24, 0.52, 2], open: 0.58, stop: 0.07, shake: 0.1,
    keys: [{ u: 0, a: [-50, 20], tw: -0.3 }, { u: 0.32, a: [-130, 24], tw: -0.8, bo: 0.02 }, { u: 0.56, a: [70, 0], tw: 0.6, le: 0.16, s: 1 }, { u: 1, a: [55, 0], tw: 0.3 }] },
  p2: { dur: 0.42, hit: [0.34, 0.58], reach: 2.5, arc: 150, dmg: 1, knock: 7, stagger: 22, lunge: [0.24, 0.52, 2], open: 0.58, stop: 0.07, shake: 0.1,
    keys: [{ u: 0, a: [60, 0], tw: 0.35 }, { u: 0.3, a: [120, 16], tw: 0.8 }, { u: 0.56, a: [-85, 6], tw: -0.65, le: 0.14, s: 1 }, { u: 1, a: [-70, 10], tw: -0.3 }] },
  p3: { dur: 0.72, hit: [0.5, 0.62], reach: 2.7, arc: 120, dmg: 2.1, knock: 4, stagger: 70, lunge: [0.26, 0.52, 2.6], hop: [0.2, 6.6], stop: 0.13, shake: 0.4, impact: 0.56, big: 1, flat: 1,
    keys: [{ u: 0, a: [-30, 40], tw: -0.2 }, { u: 0.42, a: [0, 150], le: -0.34, bo: 0.12 }, { u: 0.57, a: [0, -40], le: 0.6, bo: -0.12, s: 1 }, { u: 1, a: [0, -30], le: 0.25, bo: 0 }] },
  // ---------- the staff ----------
  s1: { dur: 0.36, hit: [0.24, 0.58], reach: 3.1, arc: 210, dmg: 0.9, knock: 5, stagger: 12, lunge: [0.18, 0.5, 2], open: 0.52, stop: 0.045, shake: 0.06,
    keys: [{ u: 0, a: [-60, 10], p: [-0.1, 0.72, 0.5], tw: -0.3 }, { u: 0.22, a: [-120, 6], tw: -0.65 }, { u: 0.58, a: [80, 0], tw: 0.6, le: 0.14, s: 1 }, { u: 1, a: [70, -6], tw: 0.4, le: 0.04 }] },
  s2: { dur: 0.36, hit: [0.22, 0.56], reach: 3.1, arc: 210, dmg: 0.9, knock: 5, stagger: 12, lunge: [0.18, 0.5, 1.8], open: 0.52, stop: 0.045, shake: 0.06,
    keys: [{ u: 0, a: [80, -6], p: [-0.05, 0.72, 0.5], tw: 0.4 }, { u: 0.2, a: [118, -8], tw: 0.7 }, { u: 0.56, a: [-100, 10], tw: -0.6, le: 0.14, s: 1 }, { u: 1, a: [-90, 14], tw: -0.4, le: 0.04 }] },
  s3: { dur: 0.62, hits: [[0.1, 0.44], [0.48, 0.86]], reach: 2.9, arc: 130, dmg: 0.6, knock: 3, stagger: 12, lunge: [0.08, 0.8, 2.2], open: 0.8, stop: 0.035, shake: 0.05,
    keys: [{ u: 0, a: [0, 60], p: [-0.04, 0.8, 0.56], tw: 0 }, { u: 0.08, a: [0, 60], le: 0.1 }, { u: 0.88, a: [0, -660], le: 0.16 }, { u: 1, a: [0, -680], le: 0.08 }] },
  s4: { dur: 0.6, hit: [0.42, 0.62], reach: 3.8, arc: 70, line: 0.8, dmg: 1.8, knock: 12, stagger: 40, lunge: [0.34, 0.56, 3], stop: 0.08, shake: 0.24, big: 1,
    keys: [{ u: 0, a: [0, 30], p: [-0.08, 0.74, 0.3], tw: -0.2 }, { u: 0.38, a: [-6, 10], p: [-0.3, 0.76, -0.12], tw: -0.75, le: -0.06 }, { u: 0.56, a: [0, -2], p: [-0.04, 0.72, 0.98], tw: 0.35, le: 0.36, bo: -0.05, s: 1 }, { u: 1, a: [0, 4], p: [-0.08, 0.72, 0.6], tw: 0.1, le: 0.1, bo: 0 }] },
  // (Galecaller: the wind takes hold of it, over the head and on both sides)
  w2: { dur: 0.6, hits: [[0.08, 0.42], [0.46, 0.84]], reach: 3.2, arc: 360, dmg: 0.6, knock: 4, stagger: 10, launch: 3, hop: [0.05, 4.6], grav: 0.35, open: 0.78, stop: 0.03, shake: 0.05,
    keys: [{ u: 0, a: [-90, 20], p: [-0.06, 1.0, 0.3] }, { u: 0.08, a: [-60, 14], p: [0, 1.42, 0.05], bo: 0.05 }, { u: 0.86, a: [660, 10], bo: 0.06 }, { u: 1, a: [690, 10], p: [-0.06, 0.9, 0.4], bo: 0 }] },
  w3: { dur: 0.5, hits: [[0.12, 0.44], [0.5, 0.82]], reach: 2.9, arc: 200, dmg: 0.65, knock: 4, stagger: 11, lunge: [0.1, 0.8, 3], open: 0.78, stop: 0.035, shake: 0.05,
    keys: [{ u: 0, a: [-20, 40], p: [-0.42, 0.72, 0.36], tw: -0.4 }, { u: 0.48, a: [-20, -320], p: [-0.42, 0.72, 0.36], tw: -0.3, le: 0.1 }, { u: 0.56, a: [20, -340], p: [0.36, 0.72, 0.4], tw: 0.4 }, { u: 0.9, a: [20, -680], p: [0.36, 0.72, 0.4], tw: 0.4, le: 0.14 }, { u: 1, a: [0, -700], p: [0, 0.72, 0.5], tw: 0 }] },
  // ---------- the scythe ----------
  y1: { dur: 0.6, hit: [0.36, 0.66], reach: 3.7, arc: 250, dmg: 1, knock: -4, stagger: 20, lunge: [0.28, 0.58, 2.2], open: 0.68, stop: 0.06, shake: 0.1,
    keys: [{ u: 0, a: [-60, 16], tw: -0.4 }, { u: 0.33, a: [-168, 14], tw: -1.05, le: 0.1, bo: -0.04 }, { u: 0.66, a: [124, -4], tw: 1.0, le: 0.22, bo: -0.05, s: 1 }, { u: 1, a: [105, -12], tw: 0.6, le: 0.08, bo: 0 }] },
  y2: { dur: 0.58, hit: [0.32, 0.62], reach: 3.7, arc: 250, dmg: 1.05, knock: -4, stagger: 20, lunge: [0.24, 0.54, 2.2], open: 0.66, stop: 0.06, shake: 0.1,
    keys: [{ u: 0, a: [105, -12], tw: 0.6 }, { u: 0.28, a: [160, -20], tw: 1.05, le: 0.14, bo: -0.05 }, { u: 0.62, a: [-128, 22], tw: -1.0, le: 0.16, bo: 0, s: 1 }, { u: 1, a: [-108, 24], tw: -0.6, le: 0.05 }] },
  y3: { dur: 0.9, hit: [0.26, 0.72], reach: 3.9, arc: 360, dmg: 1.8, knock: 7, stagger: 45, launch: 6.5, lunge: [0.2, 0.6, 3], hop: [0.2, 6], spin: [0.22, 0.7, 1.25], stop: 0.075, shake: 0.28, big: 1,
    keys: [{ u: 0, a: [-90, 20], tw: -0.4 }, { u: 0.22, a: [-120, -20], tw: -0.8, le: 0.3, bo: -0.14 }, { u: 0.36, a: [-96, 14], tw: -0.2, le: 0.05, bo: 0.08, s: 1 }, { u: 0.72, a: [-96, 26], tw: 0, bo: 0.05 }, { u: 1, a: [-70, 10], tw: -0.2, bo: 0 }] },
  // (Hush: a hook that drags them in, a turn and a half, and the fall of night)
  n2: { dur: 0.52, hit: [0.36, 0.62], reach: 4.2, arc: 80, dmg: 0.85, knock: -11, stagger: 26, lunge: null, open: 0.66, stop: 0.055, shake: 0.08,
    keys: [{ u: 0, a: [60, 20], tw: 0.4 }, { u: 0.32, a: [10, 40], e: 1.9, tw: 0.2, le: 0.36, bo: -0.04 }, { u: 0.46, a: [0, 4], e: 1.9, tw: 0, le: 0.4, s: 1 }, { u: 0.66, a: [-30, 0], e: 0.4, tw: -0.6, le: -0.18, bo: 0, s: 1 }, { u: 1, a: [-60, 6], e: 1, tw: -0.5, le: 0 }] },
  n3: { dur: 0.74, hits: [[0.1, 0.42], [0.44, 0.78]], reach: 3.8, arc: 360, dmg: 0.75, knock: 2, stagger: 18, lunge: [0.1, 0.7, 2.6], spin: [0.08, 0.78, 2], open: 0.8, stop: 0.045, shake: 0.09,
    keys: [{ u: 0, a: [-90, 8], tw: -0.5 }, { u: 0.1, a: [-98, 4], tw: 0, le: 0.14, s: 1 }, { u: 0.8, a: [-98, -6], le: 0.12 }, { u: 1, a: [-70, 10], tw: -0.2, le: 0 }] },
  n4: { dur: 0.88, hit: [0.52, 0.66], reach: 4, arc: 100, dmg: 2.4, knock: 4, stagger: 60, lunge: [0.36, 0.58, 3.2], hop: [0.26, 5.6], stop: 0.12, shake: 0.42, impact: 0.62, big: 1,
    keys: [{ u: 0, a: [-60, 30], tw: -0.4 }, { u: 0.44, a: [0, 165], tw: 0, le: -0.4, bo: 0.12 }, { u: 0.63, a: [0, -60], le: 0.7, bo: -0.16, s: 1 }, { u: 1, a: [0, -50], le: 0.4, bo: -0.06 }] },
  // ---------- the spear ----------
  e1: { dur: 0.36, hit: [0.36, 0.62], reach: 4.2, arc: 50, line: 0.6, dmg: 0.9, knock: 4, stagger: 11, lunge: [0.26, 0.56, 1.8], open: 0.62, stop: 0.045, shake: 0.06,
    keys: [{ u: 0, a: [0, 2], p: [-0.24, 0.72, 0.2], tw: -0.3 }, { u: 0.32, a: [3, -2], p: [-0.34, 0.76, -0.24], tw: -0.75, le: 0.04 }, { u: 0.55, a: [-2, 0], p: [-0.1, 0.74, 1.02], tw: 0.4, le: 0.3, s: 1 }, { u: 1, a: [0, 2], p: [-0.2, 0.72, 0.42], tw: 0, le: 0.08 }] },
  e2: { dur: 0.34, hit: [0.34, 0.6], reach: 4.2, arc: 50, line: 0.6, dmg: 0.9, knock: 4, stagger: 11, lunge: [0.24, 0.54, 1.8], open: 0.6, stop: 0.045, shake: 0.06,
    keys: [{ u: 0, a: [0, 4], p: [-0.2, 0.84, 0.3], tw: 0 }, { u: 0.3, a: [-4, -6], p: [-0.3, 0.98, -0.16], tw: -0.6, le: -0.04, bo: 0.03 }, { u: 0.54, a: [2, -6], p: [-0.06, 0.84, 1.04], tw: 0.45, le: 0.34, bo: -0.02, s: 1 }, { u: 1, a: [0, 0], p: [-0.2, 0.74, 0.4], tw: 0.1, le: 0.08 }] },
  e3: { dur: 0.5, hit: [0.3, 0.62], reach: 3.8, arc: 230, dmg: 1.05, knock: 8, stagger: 18, lunge: [0.22, 0.54, 1.6], open: 0.66, stop: 0.055, shake: 0.09,
    keys: [{ u: 0, a: [-40, 4], p: 0, tw: -0.4 }, { u: 0.27, a: [-140, 8], tw: -0.95, le: 0.08 }, { u: 0.62, a: [115, -4], tw: 0.9, le: 0.2, bo: -0.04, s: 1 }, { u: 1, a: [90, 0], tw: 0.5, le: 0.06, bo: 0 }] },
  e4: { dur: 0.74, hit: [0.44, 0.7], reach: 4.6, arc: 60, line: 0.9, dmg: 2.1, knock: 9, stagger: 42, launch: 3.5, lunge: [0.36, 0.64, 6], hop: [0.34, 4.4], stop: 0.09, shake: 0.28, big: 1,
    keys: [{ u: 0, a: [20, 10], p: [-0.2, 0.74, 0.3], tw: 0.2 }, { u: 0.38, a: [2, 2], p: [-0.36, 0.78, -0.34], tw: -0.95, le: 0.26, bo: -0.14 }, { u: 0.56, a: [0, 0], p: [-0.04, 0.76, 1.1], tw: 0.45, le: 0.5, bo: 0, s: 1 }, { u: 0.74, a: [0, -4], p: [-0.04, 0.74, 1.05], le: 0.42 }, { u: 1, a: [0, 4], p: [-0.2, 0.72, 0.45], tw: 0, le: 0.1 }] },
  // ---------- the twin blades ----------
  d1: { dur: 0.23, hit: [0.24, 0.6], reach: 2.4, arc: 150, dmg: 0.95, knock: 2, stagger: 7, lunge: [0.1, 0.5, 1.8], open: 0.6, stop: 0.025, shake: 0.04, hand: 1,
    keys: [{ u: 0, a: [-70, 20], b: [70, -10], tw: -0.3 }, { u: 0.2, a: [-125, 24], b: [80, -20], tw: -0.6 }, { u: 0.6, a: [75, -8], tw: 0.55, le: 0.14, s: 1 }, { u: 1, a: [70, -10], tw: 0.4, le: 0.1 }] },
  d2: { dur: 0.23, hit: [0.24, 0.6], reach: 2.4, arc: 150, dmg: 0.95, knock: 2, stagger: 7, lunge: [0.1, 0.5, 1.8], open: 0.6, stop: 0.025, shake: 0.04, hand: 2,
    keys: [{ u: 0, a: [70, -10], b: [90, 20], tw: 0.4 }, { u: 0.2, a: [40, -30], b: [125, 24], tw: 0.65 }, { u: 0.6, a: [-60, -20], b: [-75, -8], tw: -0.55, le: 0.14, s: 1 }, { u: 1, b: [-70, -10], tw: -0.4, le: 0.1 }] },
  d3: { dur: 0.32, hit: [0.36, 0.64], reach: 2.6, arc: 140, dmg: 1.3, knock: 3, stagger: 12, lunge: [0.2, 0.56, 2.2], open: 0.66, stop: 0.04, shake: 0.06, hand: 3,
    keys: [{ u: 0, a: [-60, 10], b: [60, 10], tw: 0 }, { u: 0.32, a: [-95, 64], b: [95, 64], le: -0.12, bo: 0.04 }, { u: 0.62, a: [62, -34], b: [-62, -34], le: 0.32, bo: -0.06, s: 1 }, { u: 1, a: [40, -30], b: [-40, -30], le: 0.12, bo: 0 }] },
  d4: { dur: 0.44, hits: [[0.08, 0.42], [0.46, 0.82]], reach: 2.7, arc: 360, dmg: 0.8, knock: 3, stagger: 9, lunge: [0.06, 0.8, 2.6], spin: [0.05, 0.84, 1.5], open: 0.84, stop: 0.025, shake: 0.05, hand: 3,
    keys: [{ u: 0, a: [-80, 0], b: [80, 0], tw: 0 }, { u: 0.1, a: [-92, 6], b: [92, -6], bo: 0.05, le: 0.08, s: 1 }, { u: 0.84, a: [-92, -6], b: [92, 6], bo: 0.03 }, { u: 1, a: [-60, 20], b: [60, 20], bo: 0, le: 0 }] },
  d5: { dur: 0.58, hit: [0.46, 0.64], reach: 2.9, arc: 120, dmg: 2.5, knock: 7, stagger: 30, launch: 3, lunge: [0.24, 0.54, 3.4], hop: [0.18, 6], stop: 0.08, shake: 0.26, impact: 0.58, big: 1, hand: 3,
    keys: [{ u: 0, a: [-50, 30], b: [50, 30] }, { u: 0.4, a: [-12, 140], b: [12, 140], le: -0.34, bo: 0.1 }, { u: 0.58, a: [-6, -54], b: [6, -54], le: 0.62, bo: -0.13, s: 1 }, { u: 1, a: [-20, -40], b: [20, -40], le: 0.24, bo: 0 }] },
  // ---------- the gauntlets ----------
  u1: { dur: 0.25, hit: [0.3, 0.62], reach: 2.2, arc: 90, dmg: 0.85, knock: 4, stagger: 14, lunge: [0.14, 0.5, 2], open: 0.58, stop: 0.04, shake: 0.07, hand: 1,
    keys: [{ u: 0, a: [-12, 0], e: 0.7, b: [16, 14], f: 0.75, tw: -0.2 }, { u: 0.26, a: [-26, -6], e: 0.3, tw: -0.7, le: 0.06 }, { u: 0.54, a: [4, 0], e: 1.85, tw: 0.55, le: 0.24, s: 1 }, { u: 1, a: [-4, 4], e: 1, tw: 0.2, le: 0.08 }] },
  u2: { dur: 0.26, hit: [0.3, 0.62], reach: 2.2, arc: 90, dmg: 0.9, knock: 4, stagger: 14, lunge: [0.14, 0.5, 2], open: 0.58, stop: 0.04, shake: 0.07, hand: 2,
    keys: [{ u: 0, a: [-14, 14], e: 0.75, b: [12, 0], f: 0.7, tw: 0.2 }, { u: 0.26, b: [28, -6], f: 0.3, tw: 0.75, le: 0.06 }, { u: 0.54, b: [-4, 0], f: 1.9, tw: -0.6, le: 0.26, s: 1 }, { u: 1, b: [6, 4], f: 1, tw: -0.2, le: 0.08 }] },
  u3: { dur: 0.34, hit: [0.32, 0.62], reach: 2.4, arc: 170, dmg: 1.15, knock: 8, stagger: 24, lunge: [0.2, 0.54, 1.8], open: 0.64, stop: 0.06, shake: 0.12, hand: 1,
    keys: [{ u: 0, a: [-60, 0], e: 1, b: [16, 14], f: 0.75, tw: -0.3 }, { u: 0.3, a: [-125, -4], e: 1.1, tw: -1, le: 0.08, bo: -0.05 }, { u: 0.6, a: [62, 8], e: 1.5, tw: 0.85, le: 0.16, bo: 0, s: 1 }, { u: 1, a: [40, 6], e: 1, tw: 0.4, le: 0.05 }] },
  u4: { dur: 0.6, hit: [0.36, 0.56], reach: 2.4, arc: 130, dmg: 2.1, knock: 3, stagger: 45, launch: 10, lunge: [0.24, 0.46, 1.8], hop: [0.36, 7.2], stop: 0.1, shake: 0.32, big: 1, hand: 2,
    keys: [{ u: 0, a: [-16, 10], e: 0.8, b: [20, -20], f: 0.8, tw: 0.3 }, { u: 0.32, b: [14, -80], f: 1.0, tw: 0.85, le: 0.44, bo: -0.2 }, { u: 0.5, b: [-4, 78], f: 1.9, tw: -0.5, le: -0.2, bo: 0.1, s: 1 }, { u: 1, b: [10, 40], f: 1.1, tw: -0.1, le: 0, bo: 0 }] },
  // ---------- the chain bell ----------
  b1: { dur: 0.76, hit: [0.34, 0.7], reach: 4.2, arc: 300, dmg: 1, knock: 8, stagger: 38, lunge: [0.26, 0.6, 1.6], open: 0.74, stop: 0.08, shake: 0.14,
    keys: [{ u: 0, a: [-60, 10], tw: -0.3 }, { u: 0.32, a: [-175, 22], tw: -0.9, le: -0.05, bo: 0.02 }, { u: 0.7, a: [140, 2], e: 1.3, tw: 0.95, le: 0.2, bo: -0.04, s: 1 }, { u: 1, a: [150, -10], e: 1, tw: 0.6, le: 0.05, bo: 0 }] },
  b2: { dur: 0.76, hit: [0.32, 0.68], reach: 4.2, arc: 300, dmg: 1.05, knock: 8, stagger: 38, lunge: [0.24, 0.58, 1.6], open: 0.74, stop: 0.08, shake: 0.14,
    keys: [{ u: 0, a: [150, -10], tw: 0.6 }, { u: 0.28, a: [180, 14], tw: 1.0, le: 0.06 }, { u: 0.68, a: [-130, 12], e: 1.3, tw: -0.95, le: 0.18, bo: -0.03, s: 1 }, { u: 1, a: [-140, 0], e: 1, tw: -0.5, le: 0.05, bo: 0 }] },
  b3: { dur: 1.14, hit: [0.54, 0.62], reach: 4.4, arc: 110, dmg: 2.3, knock: 11, stagger: 95, launch: 7, lunge: [0.34, 0.56, 2.4], hop: [0.32, 5.4], stop: 0.14, shake: 0.6, impact: 0.58, ring: 4.6, at: 3.2, big: 1,
    keys: [{ u: 0, a: [-120, 20], tw: -0.4 }, { u: 0.26, a: [-160, 60], tw: -0.6, le: -0.1 }, { u: 0.44, a: [0, 170], tw: 0, le: -0.42, bo: 0.12 }, { u: 0.59, a: [0, -30], e: 1.4, le: 0.66, bo: -0.15, s: 1 }, { u: 1, a: [0, -40], e: 1, le: 0.34, bo: -0.05 }] },
  // ---------- right after a dodge (every weapon): a long cut out of the dash ----------
  dash: { dur: 0.42, hit: [0.14, 0.5], reach: 3, arc: 200, dmg: 1.35, knock: 6, stagger: 24, lunge: [0.02, 0.44, 4.2], open: 0.62, stop: 0.065, shake: 0.12,
    keys: [{ u: 0, a: [-150, 10], b: [150, 10], tw: -0.9, le: 0.35, bo: -0.1 }, { u: 0.46, a: [95, 6], b: [-95, 6], tw: 0.8, le: 0.3, bo: -0.06, s: 1 }, { u: 1, a: [70, 0], b: [-60, 0], tw: 0.35, le: 0.1, bo: 0 }] },
  dashT: { dur: 0.42, hit: [0.14, 0.56], reach: 4.2, arc: 60, line: 0.8, dmg: 1.35, knock: 7, stagger: 24, lunge: [0.02, 0.44, 5], open: 0.66, stop: 0.065, shake: 0.12,
    keys: [{ u: 0, a: [0, 0], p: [-0.3, 0.72, -0.1], b: [10, 0], tw: -0.8, le: 0.4, bo: -0.1 }, { u: 0.34, a: [0, 0], p: [-0.06, 0.72, 1.05], b: [6, 0], f: 1.8, tw: 0.4, le: 0.46, bo: -0.04, s: 1 }, { u: 1, p: [-0.2, 0.72, 0.4], f: 1, tw: 0, le: 0.08, bo: 0 }] },
  // ---------- charged moves (hold the right button; power 0..1) ----------
  leap: { heavy: 1, dur: 0.92, hit: [0.54, 0.66], reach: 4.1, arc: 160, dmg: 2.9, knock: 11, stagger: 80, launch: 7, lunge: [0.06, 0.52, 6.5], hop: [0.05, 8.6], stop: 0.12, shake: 0.55, impact: 0.6, ring: 4.4, big: 1,
    keys: [{ u: 0, a: [-120, 30], tw: -0.6, le: 0.1 }, { u: 0.3, a: [0, 160], tw: 0, le: -0.42, bo: 0.1 }, { u: 0.5, a: [0, 165], le: -0.45, bo: 0.12 }, { u: 0.62, a: [0, -56], le: 0.72, bo: -0.18, s: 1 }, { u: 1, a: [0, -46], le: 0.36, bo: -0.06 }] },
  smash: { heavy: 1, dur: 0.9, hit: [0.42, 0.52], reach: 3.8, arc: 160, dmg: 3.1, knock: 13, stagger: 130, launch: 9, lunge: [0.1, 0.44, 4], hop: [0.06, 7.4], stop: 0.16, shake: 0.8, impact: 0.47, ring: 6, big: 1,
    keys: [{ u: 0, a: [-120, 30], tw: -0.6 }, { u: 0.3, a: [0, 168], tw: 0, le: -0.45, bo: 0.14 }, { u: 0.48, a: [0, -50], e: 1.2, le: 0.76, bo: -0.2, s: 1 }, { u: 1, a: [0, -46], e: 1, le: 0.4, bo: -0.08 }] },
  gust: { heavy: 1, dur: 0.66, hit: [0.36, 0.56], reach: 4.4, arc: 360, dmg: 2, knock: 15, stagger: 60, launch: 6, hop: [0.04, 5], stop: 0.09, shake: 0.4, impact: 0.46, ring: 5.2, big: 1,
    keys: [{ u: 0, a: [0, 90], p: [-0.04, 1.1, 0.35] }, { u: 0.26, a: [0, 90], p: [-0.04, 1.42, 0.34], le: -0.12, bo: 0.1 }, { u: 0.46, a: [0, 90], p: [-0.04, 0.46, 0.5], le: 0.36, bo: -0.16, s: 1 }, { u: 1, a: [0, 80], p: [-0.06, 0.7, 0.5], le: 0.08, bo: 0 }] },
  reap: { heavy: 1, dur: 0.84, hits: [[0.08, 0.46], [0.52, 0.86]], reach: 4.7, arc: 360, dmg: 1.45, knock: -10, stagger: 45, launch: 3, spin: [0.04, 0.88, 2], stop: 0.06, shake: 0.24, big: 1, last: { knock: 12, launch: 7 },
    keys: [{ u: 0, a: [-150, 8], tw: -0.9, le: 0.2, bo: -0.12 }, { u: 0.12, a: [-98, 0], e: 1.3, tw: 0, le: 0.18, bo: -0.08, s: 1 }, { u: 0.88, a: [-98, 6], e: 1.3, le: 0.12, bo: 0 }, { u: 1, a: [-70, 10], e: 1, tw: -0.2, le: 0 }] },
  run: { heavy: 1, dur: 0.62, hit: [0.08, 0.74], reach: 3.6, arc: 80, line: 1.1, dmg: 2.8, knock: 5, stagger: 60, launch: 4, through: 1, streak: 1, lunge: [0.04, 0.66, 11], stop: 0.05, shake: 0.2, big: 1,
    keys: [{ u: 0, a: [0, 0], p: [-0.34, 0.74, -0.3], tw: -0.9, le: 0.45, bo: -0.12 }, { u: 0.14, a: [0, 0], p: [-0.08, 0.74, 0.92], tw: 0.2, le: 0.55, bo: -0.06, s: 1 }, { u: 0.74, a: [0, 0], p: [-0.08, 0.74, 0.92], le: 0.5 }, { u: 1, a: [0, 4], p: [-0.2, 0.72, 0.4], tw: 0, le: 0.05, bo: 0 }] },
  flurry: { heavy: 1, dur: 1.02, hits: [[0.06, 0.16], [0.18, 0.28], [0.3, 0.4], [0.42, 0.52], [0.54, 0.64], [0.66, 0.76], [0.8, 0.92]], reach: 2.8, arc: 160, dmg: 0.72, knock: 1.5, stagger: 10, lunge: [0.04, 0.9, 6], stop: 0.02, shake: 0.05, last: { knock: 9, launch: 6, dmg: 2.2 }, big: 0, hand: 3,
    keys: [{ u: 0, a: [-110, 30], b: [110, 30], tw: -0.4, le: 0.2 }, { u: 0.12, a: [80, -20], b: [110, 40], tw: 0.6, s: 1 }, { u: 0.24, a: [-60, -30], b: [-80, -20], tw: -0.6, s: 1 }, { u: 0.36, a: [80, 40], b: [80, 40], tw: 0.6, s: 1 }, { u: 0.48, a: [-90, 40], b: [-80, 30], tw: -0.6, s: 1 }, { u: 0.6, a: [80, -30], b: [100, 10], tw: 0.6, s: 1 }, { u: 0.72, a: [-60, 30], b: [-80, -30], tw: -0.6, s: 1 }, { u: 0.8, a: [-100, 60], b: [100, 60], tw: 0, le: -0.1, bo: 0.05 }, { u: 0.9, a: [60, -36], b: [-60, -36], le: 0.4, bo: -0.08, s: 1 }, { u: 1, a: [30, -30], b: [-30, -30], le: 0.15, bo: 0 }] },
  quake: { heavy: 1, dur: 0.86, hit: [0.44, 0.54], reach: 3.2, arc: 360, dmg: 2.8, knock: 8, stagger: 100, launch: 9, hop: [0.05, 8.2], lunge: [0.06, 0.42, 3], stop: 0.14, shake: 0.7, impact: 0.49, ring: 5.6, big: 1, hand: 3,
    keys: [{ u: 0, a: [-30, -20], e: 0.8, b: [30, -20], f: 0.8, le: 0.2, bo: -0.12 }, { u: 0.32, a: [-14, 88], e: 1.8, b: [14, 88], f: 1.8, le: -0.34, bo: 0.12 }, { u: 0.49, a: [-10, -62], e: 1.6, b: [10, -62], f: 1.6, le: 0.78, bo: -0.24, s: 1 }, { u: 1, a: [-16, -40], e: 1.1, b: [16, -40], f: 1.1, le: 0.3, bo: 0 }] }
};
for (const k in M) M[k].K = timeline(M[k].keys);
export const MOVES = M;

// ---------- each weapon's own way ----------
// combo: its moves in order; heavy: what letting go of the right button does; wind: how it charges ('still': held
// back; 'whirl': turning round and round, hitting as it goes); hands: 'one', 'two' (grip: where the other hand holds
// the shaft), 'pair' (a blade in each hand) or 'fists'; dash: the cut out of a dodge; air, plunge: their strength;
// rest: [turn, up] at rest and running (the weapon in hand between blows)
const one = { hands: 'one', rest: [[-25, -45], [-150, -20]] }, two = { hands: 'two', rest: [[-38, 58], [-150, 42]] };
export const STYLES = {
  sproutblade: { ...one, combo: ['l1', 'l2', 'l3'], heavy: 'spin', wind: 'still', dash: 'dash' },
  cinderbriar: { ...one, combo: ['c1', 'c2', 'c3', 'c4'], heavy: 'spin', wind: 'still', dash: 'dash' },
  skysplitter: { ...one, combo: ['k1', 'k2', 'k3', 'k4'], heavy: 'spin', wind: 'still', dash: 'dashT' },
  frostline: { ...one, combo: ['f1', 'f2', 'f3'], heavy: 'spin', wind: 'still', dash: 'dash', rest: [[150, -30], [150, -24]] },
  skillet: { ...one, combo: ['p1', 'p2', 'p3'], heavy: 'spin', wind: 'still', dash: 'dash' },
  tidebreaker: { ...two, combo: ['g1', 'g2', 'g3'], heavy: 'leap', wind: 'still', dash: 'dash', grip: -0.3 },
  secondhand: { ...two, combo: ['t1', 't2', 't3'], heavy: 'leap', wind: 'still', dash: 'dash', grip: -0.26 },
  oldfaithful: { ...two, combo: ['h1', 'h2', 'h3'], heavy: 'smash', wind: 'whirl', dash: 'dash', grip: -0.36 },
  mossmother: { ...two, combo: ['s1', 's2', 's3', 's4'], heavy: 'gust', wind: 'whirl', dash: 'dashT', grip: -0.42, rest: [[-12, 84], [-150, 20]] },
  galecaller: { ...two, combo: ['s1', 'w2', 'w3', 's4'], heavy: 'gust', wind: 'whirl', dash: 'dashT', grip: -0.4, rest: [[-12, 84], [-150, 20]] },
  harvestmoon: { ...two, combo: ['y1', 'y2', 'y3'], heavy: 'reap', wind: 'still', dash: 'dash', grip: -0.4 },
  hush: { ...two, combo: ['y1', 'n2', 'n3', 'n4'], heavy: 'reap', wind: 'still', dash: 'dash', grip: -0.4 },
  firstray: { ...two, combo: ['e1', 'e2', 'e3', 'e4'], heavy: 'run', wind: 'still', dash: 'dashT', grip: -0.44, rest: [[-14, 76], [-10, 14]] },
  neonfangs: { hands: 'pair', trail: ['#ff5ac8', '#4af0ff'], combo: ['d1', 'd2', 'd3', 'd4', 'd5'], heavy: 'flurry', wind: 'still', dash: 'dash', rest: [[-30, -40], [-155, -10]] },
  bassline: { hands: 'fists', combo: ['u1', 'u2', 'u3', 'u4'], heavy: 'quake', wind: 'still', dash: 'dashT', rest: [[-10, 0], [-10, 0]] },
  oldtoll: { ...one, combo: ['b1', 'b2', 'b3'], heavy: 'smash', wind: 'whirl', dash: 'dash', rest: [[-20, -30], [-150, -20]] }
};
export const styleOf = (id) => STYLES[id] || STYLES.sproutblade;

// when a move leaves a trail: [from the moment the blade starts forward (the last key before each hit), until just after it
// has struck, and when it has gone as far as it goes]
export function trailWins(M) {
  if (M.tw) return M.tw; const K = M.K, W = M.hits || [M.hit];
  return M.tw = W.map(([a, b]) => { let i = 0; while (i < K.length - 1 && K[i + 1][0] <= a + 0.02) i++; const e = K.find(k => k[0] >= b - 0.02); return [M.spin ? Math.min(K[i][0], M.spin[0]) : K[i][0], Math.min(b + 0.05, (e ? e[0] : 1) + 0.03), Math.min(b + 0.02, e ? e[0] : 1)]; });
}

// which way the edge faces: the way the blade goes in the strike, and already so while it is drawn back and after it has struck
// (k2: a moment later in the timeline, which is what the edge is turned after; k and k2 as sampleKeys fills them in)
const _ea = [], _eb = [];
export function edgeAhead(M, u, k, k2) {
  const W = trailWins(M); let i = 0; while (i < W.length - 1 && u > W[i][1]) i++;
  const w = W[i]; if (u >= w[0] && u <= w[2] - 0.035) return k2;
  const at = u < w[0] ? w[0] : Math.max(w[0], w[2] - 0.1); sampleKeys(M.K, at, _ea); sampleKeys(M.K, at + 0.05, _eb);
  for (const c of [1, 2, 8, 9]) k2[c] = k[c] + (_eb[c] - _ea[c]) * 0.4;
  return k2;
}

// how much a whole combo does and how long it takes (for the balance test and the page)
export function comboSum(id, speed = 1) {
  const C = styleOf(id).combo; let dmg = 0, t = 0;
  C.forEach((k, i) => { const m = M[k], n = m.hits ? m.hits.length : 1; dmg += m.dmg * n; t += m.dur / speed * (i < C.length - 1 ? m.open || 1 : 1); });
  return { dmg, t };
}
