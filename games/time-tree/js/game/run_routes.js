// Where the rings of the three dragon runs hang (game/dragon_runs.js): [x, y, z], in the order they are flown.
const polar = (cx, cz, L) => L.map(([deg, r, y]) => [Math.round(cx + Math.cos(deg / 57.29578) * r), y, Math.round(cz + Math.sin(deg / 57.29578) * r)]);
export const ROUTES = [
  // down Heartspring's waterfall, under one island, round the next, through the highest fall of all and home
  { id: 'falls', r: 8, pts: [[86, 176, 246], [-41, 118, 200], [-24, 54, 330], [64, 60, 432], [212, 90, 440], [264, 128, 560], [160, 160, 650], [-20, 176, 660], [-170, 172, 640], [-306, 192, 566], [-300, 216, 440], [-130, 212, 300], [-28, 190, 210]] },
  // round the Temple of First Light and up, over its spark, down in a wide bend and under it
  { id: 'stair', r: 8, pts: [...polar(225, -645, [[100, 140, 206], [160, 138, 232], [220, 134, 262], [280, 130, 294], [340, 126, 326], [30, 118, 354], [70, 110, 381]]), [216, 404, -640], [230, 346, -790], [306, 262, -862], [364, 186, -774], [240, 148, -652], [204, 198, -508]] },
  // with Halcyon round and under Stormcrown, and through the crown itself
  { id: 'storm', r: 9, pts: [[800, 290, -612], [940, 264, -704], [1104, 212, -630], [1150, 146, -470], [1040, 78, -430], [930, 52, -474], [766, 104, -440], [742, 150, -310], [850, 226, -246], [1000, 300, -300], [975, 322, -420], [880, 286, -530], [800, 290, -612]] }
];
