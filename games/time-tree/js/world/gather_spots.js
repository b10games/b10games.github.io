// Where glowcaps grow (picking them: game/gather.js): beside the road through Whisperwood, at the feet of its
// Skyspires, deeper in among the giant trees and along the wet edge of Gloomfen. The patches are found before the
// trees and the grass are planted, so a little room is kept for them, and they stand in the same places every time.
import { rng } from '../core/noise.js';
import { TAU } from '../core/engine.js';

// E: the forest being built (its ground, water and colliders are ready); spires: [x, z, …]; avoid: [x, z, radius]
export function placeGlowcaps(E, spires, clearAt, clearGrass, avoid = []) {
  const T = E.T, P = T.P, R = rng(40917), out = [], near = [];
  const road = (x, z) => { let d = 99; for (const r of T.ROADS) { const n = r.near(x, z); if (n) d = Math.min(d, n.d); } return d; };
  const add = (x, z, apart) => {
    if (Math.hypot(x - P.glade.x, z - P.glade.z) < P.glade.r + 6) return false;   // (the wood begins behind the glade)
    if (out.some(s => Math.hypot(s.x - x, s.z - z) < apart) || avoid.some(a => Math.hypot(x - a[0], z - a[1]) < a[2]) || road(x, z) < 5) return false;
    const y = E.groundAt(x, z); if (E.waterAt(x, z) > y - 0.3) return false;
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; if (Math.abs(E.groundAt(x + Math.cos(a), z + Math.sin(a)) - y) > 0.42) return false; }
    for (const c of E.cols.near(x, z, near)) if (c.y1 > y + 0.2 && c.y0 < y + 2 && E.cols.push(c, x, z, 1.3, y, y + 2)) return false;
    out.push({ id: 'gc' + out.length, kind: 'glowcap', x, z, y, ry: R() * TAU, s: 0.85 + R() * 0.45 });
    clearAt(x, z, 2.4, true); clearGrass(x, z, 1.5);
    return true;
  };
  // beside the road to the Antler Ring, where it runs under the big trees: a blue glow every now and then
  const way = T.ROADS[2];
  for (let i = 5; i < way.pts.length - 3; i += 2) { const [px, pz] = way.pts[i]; if (T.regionAt(px, pz).whisper < 0.45) continue; for (let k = 0; k < 6; k++) { const a = R() * TAU, d = 9 + R() * 9; if (add(px + Math.cos(a) * d, pz + Math.sin(a) * d, 58)) break; } }
  // at the feet of the Skyspires
  for (const [x, z] of spires) { let n = 0; for (let k = 0; k < 40 && n < 2; k++) { const a = R() * TAU, d = 17 + R() * 8; if (add(x + Math.cos(a) * d, z + Math.sin(a) * d, 16)) n++; } }
  // deeper in the wood, and round the fen (just above the water)
  let wood = 0, fen = 0;
  for (let k = 0; k < 3000 && wood < 16; k++) { const a = R() * TAU, d = Math.sqrt(R()) * P.whisper.r, x = P.whisper.x + Math.cos(a) * d, z = P.whisper.z + Math.sin(a) * d; if (T.regionAt(x, z).whisper > 0.55 && add(x, z, 70)) wood++; }
  for (let k = 0; k < 3000 && fen < 9; k++) { const a = R() * TAU, d = P.fen.r * (0.55 + R() * 0.5), x = P.fen.x + Math.cos(a) * d, z = P.fen.z + Math.sin(a) * d, y = E.groundAt(x, z); if (T.regionAt(x, z).fen > 0.2 && y > T.FEN_Y + 0.5 && y < T.FEN_Y + 6 && add(x, z, 80)) fen++; }
  return out;
}
