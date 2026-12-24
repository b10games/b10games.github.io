// The floor of the Antler Ring: old slabs laid in circles round a stag's head of pale stone, with three bands of zigzag
// between them. Towards the edge more and more slabs are missing and the ground shows. While the Gloom lies on the ring
// the pale stone glows violet; once it is gone it keeps a little green light at night.
// (one flat disc, drawn a few centimetres above the ground, which is level here: forest_terrain.js)
import { THREE, worldMat } from '../core/engine.js';

const FUN = /* glsl */`
  float rf_seg(vec2 p, vec2 a, vec2 b, float ra, float rb){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - mix(ra, rb, h); }
  // the stag's head and antlers (the right half: it is the same on both sides), 1 = the emblem's size
  float rf_stag(vec2 q){ q.x = abs(q.x);
    float d = rf_seg(q, vec2(0., -0.10), vec2(0., -0.60), 0.15, 0.065);
    d = min(d, rf_seg(q, vec2(0.13, -0.05), vec2(0.36, 0.03), 0.045, 0.012));
    d = min(d, rf_seg(q, vec2(0.08, 0.02), vec2(0.22, 0.20), 0.046, 0.044));
    d = min(d, rf_seg(q, vec2(0.22, 0.20), vec2(0.44, 0.40), 0.044, 0.040));
    d = min(d, rf_seg(q, vec2(0.44, 0.40), vec2(0.53, 0.68), 0.040, 0.032));
    d = min(d, rf_seg(q, vec2(0.53, 0.68), vec2(0.42, 0.95), 0.032, 0.012));
    d = min(d, rf_seg(q, vec2(0.21, 0.19), vec2(0.11, 0.46), 0.034, 0.010));
    d = min(d, rf_seg(q, vec2(0.40, 0.37), vec2(0.27, 0.68), 0.034, 0.010));
    d = min(d, rf_seg(q, vec2(0.45, 0.42), vec2(0.76, 0.50), 0.034, 0.010));
    d = min(d, rf_seg(q, vec2(0.53, 0.66), vec2(0.78, 0.84), 0.030, 0.010));
    return max(d, 0.028 - length((q - vec2(0.066, -0.20)) * vec2(1., 1.5))); }   // (its eyes)
`;
const col = (C, R) => /* glsl */`
  float rfPale = 0.;
  { vec2 p = vWP.xz - vec2(${C}), up = vec2(-0.7071), rt = vec2(0.7071, -0.7071); float r = length(p), a = atan(p.y, p.x), px = max(0.012, length(fwidth(p)) * 0.8);
    // the slabs: rings of them, each ring turned a little
    const float W = 3.05; float i = floor(r / W), n = max(1., floor((i + 0.5) * W * 6.28318 / 3.7 + 0.5)), t = fract(a / 6.28318 + tt_hash(vec2(i, 7.3))) * n, j = floor(t), ft = t - j;
    float h1 = tt_hash(vec2(i * 17.3 + j, i * 3.1 + 2.)), h2 = tt_hash(vec2(j * 5.7 + i, i * 11.9 + 4.));
    float gone = smoothstep(${(R * 0.72).toFixed(1)}, ${(R + 1).toFixed(1)}, r); if (h2 < gone * 0.86) discard;
    float d = min(min(r - i * W, (i + 1.) * W - r), n < 1.5 ? 9. : min(ft, 1. - ft) * r * 6.28318 / n), rough = tt_noise(p * 2.3), fine = tt_noise(p * 7.7 + 3.);
    d += (rough - 0.5) * 0.16 - 0.02 - gone * 0.1 * fine;
    if (d < 0.03 && gone > 0.35 && h2 < 0.93) discard;
    vec3 stone = mix(vec3(0.185, 0.18, 0.155), vec3(0.36, 0.345, 0.295), h1 * 0.62 + rough * 0.22 + fine * 0.16);
    stone = mix(stone, vec3(0.13, 0.19, 0.075), smoothstep(0.5, 0.82, tt_noise(p * 0.31 + 11.) * 0.75 + rough * 0.3) * 0.55);   // (moss)
    // what is laid in the slabs: the stag, the ring round it and the three bands
    vec2 q = vec2(dot(p, rt), dot(p, up)) / 10.5 + vec2(0., 0.1); float e = rf_stag(q) * 10.5;
    e = min(e, abs(r - 12.4) - 0.16);
    for (int k = 0; k < 3; k++) { float rk = ${(R * 0.36).toFixed(2)} + float(k) * ${(R * 0.25).toFixed(2)}, b = r - rk, u = a / 6.28318 * floor(rk * 6.28318 / 2.3 + 0.5), z = abs(fract(u) - 0.5) * 2. - 0.5; e = min(e, min(abs(abs(b) - 0.62) - 0.075, abs(b - z * 0.62) - 0.085)); }
    rfPale = (1. - smoothstep(-px, px, e + (fine - 0.5) * 0.05)) * (1. - gone * 0.6) * clamp(0.5 / px, 0.25, 1.);
    stone = mix(stone, mix(vec3(0.50, 0.42, 0.25), vec3(0.66, 0.58, 0.38), fine * 0.6 + h1 * 0.4), rfPale);
    float joint = (1. - smoothstep(0.05, 0.05 + max(0.07, px), d)) * clamp(0.3 / px, 0., 1.);
    diffuseColor.rgb = mix(stone * (0.88 + 0.12 * smoothstep(0.05, 0.5, d)), mix(vec3(0.05, 0.075, 0.03), vec3(0.055, 0.05, 0.042), rough), joint * 0.9); rfPale *= 1. - joint; }
`;
const emi = `totalEmissiveRadiance += rfPale * (vec3(0.42, 0.10, 0.75) * ttC * (0.55 + 0.25 * sin(uTime * 1.4 - length(vWP.xz) * 0.35)) + vec3(0.16, 0.30, 0.10) * (1. - ttC) * uNight);`;

export function ringFloor(x, gy, z, r) {
  const g = new THREE.CircleGeometry(r + 2, 72); g.rotateX(-Math.PI / 2); g.deleteAttribute('uv');
  const m = worldMat({ wrap: 0.3, corr: 'frag' }), prev = m.onBeforeCompile, C = x.toFixed(2) + ', ' + z.toFixed(2);
  m.onBeforeCompile = (sh, rd) => {
    prev(sh, rd);
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', FUN + '\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\n' + col(C, r)).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emi);
  };
  m.customProgramCacheKey = () => 'ttringfloor'; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4;
  const o = new THREE.Mesh(g, m); o.position.set(x, gy + 0.05, z); o.receiveShadow = true; o.renderOrder = 1; return o;
}
