// Background worker: works out a piece of ground (heights, colours, how rocky) so building the world as
// you walk never makes the game stutter. It also bakes the big height picture used for the map and water.
import * as forest from './forest_terrain.js';
import * as city from './city_terrain.js';
const ERAS = { forest, city };
onmessage = (e) => {
  const d = e.data, T = ERAS[d.era] || forest;
  if (d.kind === 'bake') {           // a square grid of heights (for the map, the water and the minimap)
    const { id, x0, z0, s, N } = d, rows = d.rows || N, H = new Float32Array(N * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) H[j * N + i] = T.height(x0 + i * s, z0 + j * s);
    postMessage({ id, H }, [H.buffer]);
    return;
  }
  if (d.kind === 'colors') {         // the ground's colours on a grid (for the painted map)
    const { id, x0, z0, s, N } = d, rows = d.rows || N, C = new Uint8Array(N * rows * 3);
    for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) {
      const x = x0 + i * s, z = z0 + j * s, h = T.height(x, z);
      const nx = (T.height(x - s * 0.5, z) - T.height(x + s * 0.5, z)) / s, nz = (T.height(x, z - s * 0.5) - T.height(x, z + s * 0.5)) / s;
      const g = T.groundColor(x, z, h, 1 / Math.hypot(nx, 1, nz)), v = (j * N + i) * 3;
      C[v] = Math.min(255, g.c[0] * 255); C[v + 1] = Math.min(255, g.c[1] * 255); C[v + 2] = Math.min(255, g.c[2] * 255);
    }
    postMessage({ id, C }, [C.buffer]);
    return;
  }
  const { id, x0, z0, s, G, W } = d, H = new Float32Array(G * G);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) H[j * G + i] = T.height(x0 + (i - 1) * s, z0 + (j - 1) * s);
  const C = new Uint8Array(W * W * 3), R = new Uint8Array(W * W);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const gi = (j + 1) * G + (i + 1), x = x0 + i * s, z = z0 + j * s;
    const nx = (H[gi - 1] - H[gi + 1]) / (2 * s), nz = (H[gi - G] - H[gi + G]) / (2 * s), ny = 1 / Math.hypot(nx, 1, nz);
    const g = T.groundColor(x, z, H[gi], ny), v = j * W + i;
    C[v * 3] = Math.min(255, g.c[0] * 255); C[v * 3 + 1] = Math.min(255, g.c[1] * 255); C[v * 3 + 2] = Math.min(255, g.c[2] * 255); R[v] = g.rock * 255;
  }
  postMessage({ id, H, C, R }, [H.buffer, C.buffer, R.buffer]);
};
