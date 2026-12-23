// Neon City, Year 12,000: the ground plan. The city stands where the Magic Forest grew, and the old places
// still show through it: the Time Tree's ancient trunk in Heartline Plaza in the middle, the old river running
// through as the Silverthread Canal into Glimmer Bay (once Lake Glimmer), Rootwood Park where Whisperwood
// stood, the sunken Lowlines where Gloomfen was, Kade Labs on the ruins of Aldermoor, Lumen Row's night market
// where Mossbrook was, Amber Yards on the old golden fields and the tallest towers where the peaks rose.
//
// Streets run on a square grid: a street every 100 m and a wide avenue every 300 m. Everything here is worked
// out from (x, z) alone, so the background workers can build the ground from this file too.
import { makeNoise, fbm, clamp, lerp, smooth, Path } from '../core/noise.js';

export const HALF = 1600;                         // the walkable city: -1600..1600 on x and z
export const WATER_Y = -0.35;                     // the canal's and the bay's water, just below the street (a jump gets you out)
export const LOW_Y = -8;                          // the Lowlines' streets
export const GX0 = -90, GZ0 = -110, GRID = 100;   // where the street grid's lines are
export const ST = 8, AV = 13, WALK = 4.5;         // half widths of a street and an avenue; sidewalk width
export const CANAL_W = 8;                         // half width of the canal's water
export const BAY_P = 2.6;                         // how square the bay's shore is

export const P = {
  plaza: { x: -40, z: -60, r: 140, ring: 18 },    // Heartline Plaza: the ancient Time Tree, a ring road round it
  market: { x: 150, z: 880, r: 240 },             // Lumen Row, the night market (where Mossbrook was)
  bay: { x: 880, z: 620, rx: 330, rz: 260 },      // Glimmer Bay (once Lake Glimmer)
  pier: { x: 935, z: 585, r: 46 },                // Arcade Pier, on the lake's old island
  park: { x: -660, z: 560, r: 430 },              // Rootwood Park (once Whisperwood)
  pond: { x: -560, z: 470, r: 42 },               // Whisper Pond, in the park
  low: { x: -1150, z: -60, r: 300, slope: 35 },   // the Lowlines (once Gloomfen), sunk below the streets
  arena: { x: -905, z: 255, r: 62 },              // Antler Stadium (once the Antler Ring)
  yards: { x: -760, z: -800, r: 540 },            // Amber Yards (once Amber Fields)
  labs: { x: 780, z: -640, r: 280 },              // Kade Labs (on the ruins of Aldermoor)
  station: { x: 1400, z: 600, r: 150 },           // Silverfall Station (once Silverfall Heights)
  subway: { x: 240, z: -1060, r: 30 },            // a way down to the undercity (once the Echo Caverns)
  spring: { x: 120, z: -1330, r: 22 },            // the canal's spring, a stone basin in Skyline Heights
  heights: { z: -880 },                           // Skyline Heights rise to the north (once Highcrag Peaks)
  elder: { x: -985, z: -905 },                    // the crossing where a dragon of stone lies (game/ribbon.js)
  village: { x: 150, z: 880 }                     // (where the people are: the market)
};

// the old river, now a canal in a stone bed, from its spring in the north to the bay
export const CANAL = new Path([
  [120, -1330], [150, -1120], [90, -930], [210, -700], [330, -470], [300, -260], [250, -60], [330, 160],
  [270, 380], [200, 560], [215, 760], [262, 905], [395, 1000], [560, 985], [655, 860], [700, 760]
], { reach: 40 });
// paths through the park (light gravel)
export const PARK_PATHS = [
  new Path([[-1060, 470], [-900, 520], [-760, 600], [-640, 640], [-520, 560], [-420, 520], [-250, 520]], { reach: 12 }),
  new Path([[-660, 150], [-640, 300], [-600, 420], [-560, 520], [-600, 700], [-680, 860], [-660, 980]], { reach: 12 }),
  new Path([[-900, 520], [-860, 700], [-760, 820], [-640, 860]], { reach: 12 })
];
export const PATH_W = 3.2;

const NH = makeNoise(4101), NC = makeNoise(4102), NP = makeNoise(4103);

// ---------- the shapes ----------
const ave = (k) => ((k % 3) + 3) % 3 === 0;
// the street grid near (x, z): distance to the nearest north-south street's middle (dx) and to the nearest
// east-west one (dz), and those streets' half widths
export function grid(x, z) {
  const kx = Math.round((x - GX0) / GRID), kz = Math.round((z - GZ0) / GRID);
  return { dx: Math.abs(x - (GX0 + kx * GRID)), dz: Math.abs(z - (GZ0 + kz * GRID)), wx: ave(kx) ? AV : ST, wz: ave(kz) ? AV : ST, kx, kz };
}
// the bay: under 1 inside its shore (a rounded square)
export function bayE(x, z) { const a = Math.abs(x - P.bay.x) / P.bay.rx, b = Math.abs(z - P.bay.z) / P.bay.rz; return Math.pow(Math.pow(a, BAY_P) + Math.pow(b, BAY_P), 1 / BAY_P); }
// the island's coast (a rounded square): under 1 on land, over 1 out on the sea
export const COAST = 1650, COAST_P = 10;
export function coastE(x, z) { return Math.pow(Math.pow(Math.abs(x) / COAST, COAST_P) + Math.pow(Math.abs(z) / COAST, COAST_P), 1 / COAST_P); }
// the Lowlines: 1 on their sunken streets, 0 up in the city
export function lowK(x, z) { const L = P.low; return smooth(L.r + L.slope, L.r, Math.hypot(x - L.x, z - L.z)); }
export function parkK(x, z) { return smooth(P.park.r, P.park.r - 70, Math.hypot(x - P.park.x, z - P.park.z)); }
const plazaD = (x, z) => Math.hypot(x - P.plaza.x, z - P.plaza.z);
// near the park's gravel paths (0..1)
export function parkPath(x, z) { let k = 0; for (const R of PARK_PATHS) { const n = R.near(x, z); if (n) k = Math.max(k, smooth(PATH_W + 1.4, PATH_W, n.d)); } return k; }
// is there a street here (on the grid, not in the park, the plaza or the water)?
export function onStreet(x, z) {
  if (parkK(x, z) > 0.5 || bayE(x, z) < 1.06 || plazaD(x, z) < P.plaza.r || coastE(x, z) > 0.99) return false;
  const g = grid(x, z); return g.dx < g.wx || g.dz < g.wz;
}
// where the grid of streets and blocks applies (not the park, the water or the plaza's disc)
export function cityGround(x, z) { return parkK(x, z) < 0.5 && bayE(x, z) > 1.0 && plazaD(x, z) > P.plaza.r - 2 && coastE(x, z) < 0.985; }

// ---------- heights ----------
export function height(x, z) {
  let h = 0;
  // Rootwood Park: soft green hills, flat by the pond
  const pk = parkK(x, z);
  if (pk > 0) {
    let hill = 2 + 7 * clamp(fbm(NH, x / 190, z / 190, 3) * 0.8 + 0.45, 0, 1.25);
    const pd = Math.hypot(x - P.pond.x, z - P.pond.z);
    hill = lerp(1.6, hill, smooth(P.pond.r + 6, P.pond.r + 50, pd));
    if (pd < P.pond.r) hill = lerp(-1.6, 1.6, smooth(P.pond.r * 0.55, P.pond.r, pd));
    hill -= parkPath(x, z) * 0.15;
    h = hill * pk;
    // (flat where Antler Stadium stands at the park's edge)
    const ad = Math.hypot(x - P.arena.x, z - P.arena.z); if (ad < P.arena.r + 45) h *= smooth(P.arena.r + 8, P.arena.r + 45, ad);
  }
  // the Lowlines
  const lk = lowK(x, z); if (lk > 0) h = lerp(h, LOW_Y, lk);
  // Glimmer Bay: deep water inside its stone quay
  // (the shores are stone walls: the ground drops away right at their foot, see city_places.js)
  const e = bayE(x, z); if (e < 1.0) h = Math.min(h, lerp(-6, 0, smooth(0.995, 1.0, e)));
  // the canal and its spring
  const c = CANAL.near(x, z); if (c && c.d < CANAL_W + 2) h = Math.min(h, lerp(-3, 0, smooth(CANAL_W + 1.3, CANAL_W + 2, c.d)));
  const sd = Math.hypot(x - P.spring.x, z - P.spring.z); if (sd < P.spring.r + 2) h = Math.min(h, lerp(-3, 0, smooth(P.spring.r + 1.3, P.spring.r + 2, sd)));
  // the sea round the island, past its sea wall
  const ce = coastE(x, z); if (ce > 0.999) h = Math.min(h, lerp(0, -16, smooth(1.0, 1.0018, ce)));
  return h;
}
// the water's surface at a point (or -Infinity)
export function waterAt(x, z) {
  if (bayE(x, z) < 1.0 || coastE(x, z) > 1.0004) return WATER_Y;
  const c = CANAL.near(x, z); if (c && c.d < CANAL_W + 1.9) return WATER_Y;
  if (Math.hypot(x - P.spring.x, z - P.spring.z) < P.spring.r + 1.9) return WATER_Y;
  if (Math.hypot(x - P.pond.x, z - P.pond.z) < P.pond.r) return 0.9;
  return -Infinity;
}

// ---------- regions ----------
export function regionAt(x, z) {
  const d = (p) => Math.hypot(x - p.x, z - p.z);
  return {
    plaza: smooth(P.plaza.r + 50, P.plaza.r, d(P.plaza)),
    market: smooth(P.market.r, P.market.r * 0.55, d(P.market)),
    bay: smooth(1.22, 1.0, bayE(x, z)),
    park: parkK(x, z),
    low: lowK(x, z),
    arena: smooth(P.arena.r + 25, P.arena.r, d(P.arena)),
    yards: smooth(P.yards.r, P.yards.r * 0.6, d(P.yards)),
    labs: smooth(P.labs.r, P.labs.r * 0.6, d(P.labs)),
    station: smooth(P.station.r + 40, P.station.r, d(P.station)),
    heights: smooth(P.heights.z + 70, P.heights.z - 70, z) * smooth(-560, -330, x),
    peaks: 0
  };
}
export const REGION_NAMES = {
  plaza: ['Heartline Plaza', 'The ancient Time Tree'],
  downtown: ['Downtown', 'Neon, glass and a thousand windows'],
  market: ['Lumen Row', 'The night market'],
  bay: ['Glimmer Bay', 'The harbour of lights'],
  park: ['Rootwood Park', 'The last of the giant trees'],
  low: ['The Lowlines', 'The old fen, sunk below the city'],
  arena: ['Antler Stadium', 'Home of the hover races'],
  yards: ['Amber Yards', 'Cranes, scrap and old machines'],
  labs: ['Kade Labs', 'Where the Viridian Cells are made'],
  station: ['Silverfall Station', 'Trains to everywhere'],
  heights: ['Skyline Heights', 'Towers above the clouds'],
  sea: ['The Glass Sea', 'Out to the Shield']
};
export function regionName(x, z) {
  if (coastE(x, z) > 1.0) return 'sea';
  const r = regionAt(x, z);
  if (r.arena > 0.5) return 'arena';
  if (r.plaza > 0.5) return 'plaza';
  let best = 'downtown', bv = 0.5;
  for (const k of ['low', 'park', 'bay', 'market', 'station', 'labs', 'yards', 'heights']) if (r[k] > bv) { bv = r[k]; best = k; }
  return best;
}

// ---------- colours ----------
const lin = (hex) => { const n = parseInt(hex.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map(c => Math.pow(c, 2.2)); };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const C = {
  walk: lin('#9a9eb2'), low: lin('#5d6a72'), yard: lin('#a39888'), lab: lin('#dfe4ee'), market: lin('#b4a4b8'), heights: lin('#a9b2c8'),
  grass: lin('#5ec45a'), grass2: lin('#9add62'), grass3: lin('#3f9c52'), path: lin('#d4c39c'), bed: lin('#2a4456'), plaza: lin('#c8c2da'), moss: lin('#4f7a5e')
};
// the colour of the ground (the city's grid gets its streets drawn on it, see city_mats.js); rock says
// "this is city ground" (1) or soil and grass (0)
export function groundColor(x, z, h, ny) {
  if (waterAt(x, z) > h + 0.2) return { c: C.bed, rock: 0 };
  const pk = parkK(x, z);
  if (pk > 0.5) {
    const n = fbm(NC, x / 70, z / 70, 2) * 0.5 + 0.5, n2 = NP(x / 13, z / 13) * 0.5 + 0.5;
    let c = mix3(mix3(C.grass3, C.grass, smooth(0.2, 0.6, n)), C.grass2, smooth(0.6, 0.9, n) * 0.6);
    c = mix3(c, C.grass2, n2 * 0.18);
    c = mix3(c, C.path, parkPath(x, z));
    return { c, rock: 0 };
  }
  const r = regionAt(x, z);
  let c = C.walk;
  c = mix3(c, C.market, r.market * 0.8); c = mix3(c, C.yard, r.yards * 0.85); c = mix3(c, C.lab, r.labs * 0.9);
  c = mix3(c, C.heights, r.heights * 0.6); c = mix3(c, C.plaza, r.plaza);
  if (r.low > 0) { c = mix3(c, C.low, r.low); c = mix3(c, C.moss, r.low * smooth(0.1, 0.6, NP(x / 40, z / 40)) * 0.5); }
  const n = NP(x / 9, z / 9) * 0.04; c = [c[0] * (1 + n), c[1] * (1 + n), c[2] * (1 + n)];
  return { c, rock: 1 };
}
// what grows where (only the park and the trees along a few streets)
export function growth(x, z, h, ny) {
  const pk = parkK(x, z), wet = waterAt(x, z) > h - 0.3 ? 0 : 1, path = parkPath(x, z);
  const free = pk * wet * (1 - path);
  const n = fbm(NC, x / 120, z / 120, 2) * 0.5 + 0.5;
  return { grass: free * smooth(0.7, 0.88, ny), forest: free * smooth(0.3, 0.7, n), flowers: free * (1 - smooth(0.4, 0.8, n)), park: pk, road: path, village: 0 };
}
