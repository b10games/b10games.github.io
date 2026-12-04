// Attack and ability animations. Every animation is a path for the weapon around the bean plus a few body
// curves, so a swing really sweeps the blade in a big arc (and the slash trail follows that arc exactly).
//   blade keys: [u, az, el, r]   u = 0..1 through the animation
//     az = where the blade points around the bean in degrees (0 = straight ahead, -90 = the bean's right side,
//          +90 = its left, 180 = behind), el = degrees up from flat, r = how far out the hands are (m)
//   body keys:  [u, twist (deg), lean (rad), lunge (m), hop (m), squash]
//   hits: when damage happens (0..1), trail: when the slash trail is drawn [from, to]
// Optional: L (left-hand weapon path for dual daggers), spin (extra turns of the whole bean), dur (seconds at speed 1)
export const ANIMS = {
  // 1. fast horizontal slash, right to left
  slashH: { dur: 0.4, hits: [0.5], trail: [0.34, 0.74],
    blade: [[0, -45, 22, .3], [.26, -122, 14, .3], [.4, -112, 8, .36], [.6, 98, -4, .44], [.78, 128, -6, .38], [1, 55, 20, .3]],
    body: [[0, 0, 0, 0, 0, 0], [.3, -38, -.06, -.05, 0, .05], [.56, 32, .2, .34, 0, -.08], [.8, 44, .12, .28, 0, 0], [1, 8, 0, 0, 0, 0]] },
  // 2. backhand, left to right
  slashBack: { dur: 0.4, hits: [0.5], trail: [0.34, 0.74],
    blade: [[0, 55, 20, .3], [.26, 128, 12, .3], [.4, 116, 6, .36], [.6, -100, -2, .44], [.78, -130, -4, .38], [1, -45, 22, .3]],
    body: [[0, 8, 0, 0, 0, 0], [.3, 40, -.06, -.05, 0, .05], [.56, -32, .2, .34, 0, -.08], [.8, -44, .12, .28, 0, 0], [1, 0, 0, 0, 0, 0]] },
  // 3. big overhead chop, top to bottom
  slashV: { dur: 0.48, hits: [0.56], trail: [0.42, 0.74],
    blade: [[0, -20, 30, .3], [.3, -8, 118, .36], [.44, -4, 128, .36], [.62, 4, -40, .5], [.78, 6, -52, .46], [1, -20, 20, .3]],
    body: [[0, 0, 0, 0, 0, 0], [.34, -8, -.25, -.08, .06, .1], [.6, 6, .38, .4, 0, -.16], [.8, 4, .3, .34, 0, -.05], [1, 0, 0, 0, 0, 0]] },
  // 4. diagonal: up-right to down-left
  slashD: { dur: 0.42, hits: [0.52], trail: [0.36, 0.74],
    blade: [[0, -40, 30, .3], [.28, -80, 78, .34], [.42, -74, 74, .36], [.62, 80, -34, .46], [.8, 96, -40, .4], [1, 40, 18, .3]],
    body: [[0, 0, 0, 0, 0, 0], [.3, -30, -.12, -.06, 0, .06], [.58, 28, .26, .36, 0, -.1], [.8, 36, .16, .3, 0, 0], [1, 6, 0, 0, 0, 0]] },
  // 5. spin attack: the whole bean turns all the way round
  spin: { dur: 0.62, hits: [0.36, 0.62], trail: [0.12, 0.86], spin: 1,
    blade: [[0, -60, 18, .3], [.12, -100, 6, .44], [.86, -100, 2, .5], [1, -40, 16, .32]],
    body: [[0, 0, 0, 0, 0, 0], [.12, -20, .1, 0, .05, -.05], [.5, 0, .18, .1, .12, -.08], [.86, 0, .12, .1, 0, 0], [1, 0, 0, 0, 0, 0]] },
  // 6. heavy two-handed overhead smash
  heavy: { dur: 0.7, hits: [0.6], trail: [0.46, 0.7], impact: 0.6,
    blade: [[0, -20, 35, .3], [.38, -4, 132, .34], [.48, -2, 138, .34], [.62, 2, -46, .52], [.82, 2, -50, .5], [1, -20, 25, .3]],
    body: [[0, 0, 0, 0, 0, 0], [.4, -6, -.32, -.12, .1, .14], [.62, 2, .46, .38, 0, -.24], [.84, 2, .36, .34, 0, -.08], [1, 0, 0, 0, 0, 0]] },
  // 7. quick double slash (daggers: right then left)
  double: { dur: 0.34, hits: [0.3, 0.68], trail: [0.12, 0.88],
    blade: [[0, -40, 10, .3], [.12, -110, 20, .34], [.32, 70, -20, .44], [.5, 40, 0, .34], [1, -20, 10, .3]],
    L: [[0, 40, 10, .3], [.4, 60, 10, .3], [.52, 110, 24, .34], [.72, -70, -18, .44], [.9, -40, 0, .34], [1, 20, 10, .3]],
    body: [[0, 0, 0, 0, 0, 0], [.3, 26, .14, .22, 0, -.06], [.68, -26, .14, .32, 0, -.06], [1, 0, 0, 0, 0, 0]] },
  // 8. jump attack: leap up and chop down while landing
  jump: { dur: 0.7, hits: [0.72], trail: [0.5, 0.78], impact: 0.72,
    blade: [[0, -20, 30, .3], [.36, -6, 128, .36], [.56, -4, 132, .36], [.72, 2, -48, .52], [.86, 2, -52, .5], [1, -20, 20, .3]],
    body: [[0, 0, 0, 0, 0, 0], [.14, 0, -.1, .1, 0, .18], [.42, 0, -.25, .5, 1.25, -.1], [.66, 0, .3, .9, .2, 0], [.74, 0, .5, 1, 0, -.25], [.88, 0, .3, 1, 0, -.05], [1, 0, 0, 1, 0, 0]] },
  // 9. ground slam (hammer): short hop and a huge downward hit
  slam: { dur: 0.78, hits: [0.62], trail: [0.48, 0.68], impact: 0.62,
    blade: [[0, -30, 40, .3], [.36, -10, 140, .34], [.5, -6, 146, .34], [.62, 0, -60, .5], [.84, 0, -62, .48], [1, -30, 30, .3]],
    body: [[0, 0, 0, 0, 0, 0], [.3, 0, -.3, -.1, .1, .2], [.5, 0, -.2, .1, .55, -.05], [.62, 0, .55, .3, 0, -.3], [.84, 0, .45, .3, 0, -.1], [1, 0, 0, 0, 0, 0]] },
  // 10. spear thrust: straight jab forward
  thrust: { dur: 0.42, hits: [0.46], trail: [0.32, 0.58],
    blade: [[0, -10, 6, .25], [.3, -6, 8, .05], [.38, -6, 8, .02], [.5, 0, 2, 1.05], [.68, 0, 2, 1.0], [1, -10, 6, .25]],
    body: [[0, 0, 0, 0, 0, 0], [.32, -22, -.12, -.15, 0, .08], [.5, 10, .3, .55, 0, -.08], [.7, 8, .25, .5, 0, 0], [1, 0, 0, 0, 0, 0]] },
  // 11. rising uppercut slash with a little hop
  uppercut: { dur: 0.46, hits: [0.5], trail: [0.36, 0.72],
    blade: [[0, -30, 10, .3], [.3, -40, -58, .4], [.4, -30, -62, .4], [.62, 20, 118, .46], [.8, 30, 128, .4], [1, -20, 30, .3]],
    body: [[0, 0, 0, 0, 0, 0], [.34, -14, .3, 0, 0, .14], [.6, 14, -.3, .3, .42, -.08], [.82, 10, -.15, .3, .1, 0], [1, 0, 0, 0, 0, 0]] },
  // 12. wide low reaping sweep (scythe)
  reap: { dur: 0.5, hits: [0.52], trail: [0.32, 0.8],
    blade: [[0, -60, 20, .3], [.28, -150, 2, .36], [.4, -142, -6, .4], [.66, 130, -12, .5], [.84, 150, -8, .42], [1, 70, 20, .3]],
    body: [[0, 0, 0, 0, 0, 0], [.32, -50, .1, -.05, 0, .08], [.62, 40, .35, .4, 0, -.12], [.84, 55, .2, .3, 0, 0], [1, 10, 0, 0, 0, 0]] },
  reapBack: { dur: 0.5, hits: [0.52], trail: [0.32, 0.8],
    blade: [[0, 70, 20, .3], [.28, 150, 2, .36], [.4, 142, -6, .4], [.66, -130, -12, .5], [.84, -150, -8, .42], [1, -60, 20, .3]],
    body: [[0, 10, 0, 0, 0, 0], [.32, 50, .1, -.05, 0, .08], [.62, -40, .35, .4, 0, -.12], [.84, -55, .2, .3, 0, 0], [1, 0, 0, 0, 0, 0]] },
  // 13. quick-draw: the katana flashes out of its sheath in one blinding cut
  iaido: { dur: 0.5, hits: [0.5], trail: [0.44, 0.6],
    blade: [[0, 120, -55, .2], [.38, 118, -58, .18], [.44, 100, -40, .24], [.56, -120, 8, .5], [.8, -130, 10, .44], [1, -60, 25, .3]],
    body: [[0, 0, 0, 0, 0, 0], [.4, 25, .35, -.1, 0, .16], [.54, -40, .25, 1.2, 0, -.1], [.8, -44, .1, 1.3, 0, 0], [1, -10, 0, 1.3, 0, 0]] },
  // 14. throw: wind up behind and hurl the weapon (it is hidden while it flies)
  throw: { dur: 0.5, hits: [0.5], trail: [0.36, 0.52], hideAfter: 0.52,
    blade: [[0, -20, 30, .3], [.34, -40, 140, .36], [.46, -30, 150, .36], [.54, 0, 20, .6], [1, -20, 20, .3]],
    body: [[0, 0, 0, 0, 0, 0], [.36, -40, -.25, -.1, 0, .1], [.54, 20, .3, .3, 0, -.1], [.8, 20, .2, .25, 0, 0], [1, 0, 0, 0, 0, 0]] },
  // 15. raise the weapon high (charging, calling lightning, ultimates)
  raise: { dur: 0.6, loop: false,
    blade: [[0, -20, 30, .3], [.4, 0, 92, .3], [1, 0, 96, .3]],
    body: [[0, 0, 0, 0, 0, 0], [.4, 0, -.25, 0, .08, .12], [1, 0, -.28, 0, .1, .14]] },
  // 16. stab the weapon down into the ground
  plant: { dur: 0.55, hits: [0.55], impact: 0.55,
    blade: [[0, -10, 40, .3], [.34, 0, 100, .3], [.55, 0, -88, .42], [1, 0, -88, .42]],
    body: [[0, 0, 0, 0, 0, 0], [.34, 0, -.2, 0, .3, .1], [.55, 0, .55, .2, 0, -.25], [1, 0, .45, .2, 0, -.1]] },
  // 17. flurry: many fast alternating cuts (loops)
  flurry: { dur: 0.36, hits: [0.25, 0.75], trail: [0, 1],
    blade: [[0, -90, 40, .42], [.25, 80, -20, .5], [.5, 90, 40, .42], [.75, -80, -20, .5], [1, -90, 40, .42]],
    L: [[0, 90, -20, .42], [.25, -80, 40, .5], [.5, -90, -20, .42], [.75, 80, 40, .5], [1, 90, -20, .42]],
    body: [[0, -20, .15, .2, 0, 0], [.25, 20, .2, .25, 0, -.05], [.5, -20, .15, .2, 0, 0], [.75, 20, .2, .25, 0, -.05], [1, -20, .15, .2, 0, 0]] },
  // 18. cross slash: two diagonals that make an X
  cross: { dur: 0.5, hits: [0.32, 0.7], trail: [0.16, 0.86],
    blade: [[0, -50, 60, .32], [.16, -78, 80, .36], [.36, 78, -36, .48], [.5, 84, 70, .36], [.72, -80, -38, .48], [.86, -84, -40, .42], [1, -30, 20, .3]],
    body: [[0, 0, 0, 0, 0, 0], [.34, 28, .24, .3, 0, -.08], [.5, 10, .1, .3, 0, 0], [.72, -28, .26, .5, 0, -.08], [1, 0, 0, .5, 0, 0]] },
  // 19. charge: crouch with the blade low behind, gathering power
  charge: { dur: 0.6,
    blade: [[0, -40, 20, .3], [.5, -150, -20, .36], [1, -156, -24, .36]],
    body: [[0, 0, 0, 0, 0, 0], [.5, -40, .3, -.1, 0, .18], [1, -44, .32, -.1, 0, .2]] },
  // 20. dash: lunge forward with the blade held out behind (paired with a real dash)
  dash: { dur: 0.36, hits: [0.5], trail: [0.2, 0.8],
    blade: [[0, -60, 20, .3], [.18, -150, 10, .4], [.7, -160, 6, .44], [.84, 60, -10, .46], [1, 40, 15, .3]],
    body: [[0, 0, 0, 0, 0, 0], [.18, -20, .5, 0, 0, -.1], [.7, -20, .55, 0, .05, -.12], [.85, 30, .2, 0, 0, 0], [1, 0, 0, 0, 0, 0]] },
  // 21. twirl: spin the weapon in the hand (lobby flourish, equip)
  twirl: { dur: 1.1,
    blade: [[0, -20, 30, .3], [.15, -90, 0, .36], [.3, 0, -60, .36], [.45, 90, 0, .36], [.6, 180, 60, .36], [.75, 270, 0, .36], [.9, 340, 80, .32], [1, 340, 30, .3]],
    body: [[0, 0, 0, 0, 0, 0], [.5, 10, -.05, 0, .1, 0], [.9, 0, -.15, 0, .05, .08], [1, 0, 0, 0, 0, 0]] },
  // 22. victory pose: weapon held high, little jump
  cheer: { dur: 1.2,
    blade: [[0, -20, 30, .3], [.3, 0, 95, .38], [1, 0, 95, .38]],
    body: [[0, 0, 0, 0, 0, 0], [.3, 0, -.2, 0, .45, -.1], [.45, 0, -.2, 0, 0, -.2], [.6, 0, -.2, 0, .3, 0], [.75, 0, -.2, 0, 0, -.1], [1, 0, 0, 0, 0, 0]] }
};

// Catmull-Rom style curve through keys with uneven timing: smooth, no stops at keys
function curve(keys, u, col, out) {
  const n = keys.length;
  if (u <= keys[0][0]) return keys[0][col];
  if (u >= keys[n - 1][0]) return keys[n - 1][col];
  let i = 0; while (i < n - 2 && u > keys[i + 1][0]) i++;
  const k0 = keys[i], k1 = keys[i + 1], t0 = k0[0], t1 = k1[0], h = t1 - t0, t = (u - t0) / h;
  const m = j => { if (j <= 0 || j >= n - 1) return 0; return (keys[j + 1][col] - keys[j - 1][col]) / (keys[j + 1][0] - keys[j - 1][0]); };
  const m0 = m(i) * h, m1 = m(i + 1) * h, p0 = k0[col], p1 = k1[col];
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * m1;
}
// the pose of an animation at u: { az, el, r, azL, elL, rL, tw, lean, lunge, hop, sq, spin }
export function animPose(A, u, o = {}) {
  const b = A.blade, bd = A.body;
  o.az = curve(b, u, 1); o.el = curve(b, u, 2); o.r = curve(b, u, 3);
  if (A.L) { o.azL = curve(A.L, u, 1); o.elL = curve(A.L, u, 2); o.rL = curve(A.L, u, 3); } else o.azL = null;
  o.tw = curve(bd, u, 1); o.lean = curve(bd, u, 2); o.lunge = curve(bd, u, 3); o.hop = curve(bd, u, 4); o.sq = curve(bd, u, 5);
  o.spin = A.spin ? A.spin * 360 * (u < A.trail[0] ? 0 : u > A.trail[1] ? 1 : (u - A.trail[0]) / (A.trail[1] - A.trail[0])) : 0;
  return o;
}
