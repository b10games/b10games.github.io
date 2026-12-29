// The one look of the game: flat faces, colours from the vertices, and the vertex alpha says what a face is made of
// (1 matte, .9 satin, .8 metal, .7 gold, .6 gem, .4 soft glow, .3 glow, .2 strong glow). UV.x = colour zone for parts a player can tint.
import * as THREE from 'three';

export const facetUniforms = {                       // shared by every facet material
  kbTime: { value: 0 }, kbRim: { value: new THREE.Color('#ffffff') }, kbRimPow: { value: .3 }, kbGlow: { value: 1 },
  kbSky: { value: new THREE.Color() }, kbGnd: { value: new THREE.Color() },      // light from above and below for the simple material (low quality has no light room)
};
export const facetOptions = { cheap: false };         // cheap: simple light (low quality)

const VERT = `
#ifdef KB_ZONES
varying float vZone;
#endif
`, VERT_MAIN = `
#ifdef KB_ZONES
vZone = uv.x * 16.;
#endif
`, FRAG = `
uniform vec3 kbRim, kbSky, kbGnd; uniform float kbRimPow, kbGlow, kbFlash, kbTime; uniform vec3 kbFlashCol;
#ifdef KB_ZONES
varying float vZone; uniform vec3 kbTint[8];
#endif
`, FRAG_COLOR = `
#include <color_fragment>
float kbK = 1.;
#ifdef USE_COLOR_ALPHA
kbK = vColor.a; diffuseColor.a = opacity;
#endif
#ifdef KB_ZONES
int kbZ = int(vZone); if (kbZ > 0 && kbZ < 8) diffuseColor.rgb *= kbTint[kbZ];
#endif
float kbE = kbK > .5 ? 0. : kbK > .35 ? 1.1 : kbK > .25 ? 2.3 : 4.2;
`, FRAG_END = `
float kbNV = 1. - saturate(dot(normal, normalize(vViewPosition)));
#ifdef KB_CHEAP
outgoingLight += diffuseColor.rgb * mix(kbGnd, kbSky, .5 + .5 * dot(normal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz));
#endif
if (kbK > .55 && kbK < .65) outgoingLight += diffuseColor.rgb * (.22 + 1.1 * kbNV * kbNV);
outgoingLight += diffuseColor.rgb * kbE * kbGlow;
outgoingLight += kbRim * kbRimPow * kbNV * kbNV * kbNV * (.55 + .45 * (viewMatrix * vec4(0., 1., 0., 0.)).y * normal.y);
outgoingLight = max(vec3(0.), mix(vec3(dot(outgoingLight, vec3(.2627, .678, .0593))), outgoingLight, 1.14));
outgoingLight = mix(outgoingLight, kbFlashCol, kbFlash);
#include <opaque_fragment>
`;

/** opts: tints {1: '#..', 2: '#..'} (colour zones), double (both sides), transparent, opacity, patch(shader) (more changes), key (needed with patch) */
export function facet(opts = {}) {
  const m = facetOptions.cheap ? new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8, metalness: 0 });
  if (opts.double) m.side = THREE.DoubleSide; if (facetOptions.cheap) m.defines = { ...(m.defines || {}), KB_CHEAP: 1 };
  if (opts.transparent) { m.transparent = true; m.opacity = opts.opacity ?? 1; if (opts.depthWrite === false) m.depthWrite = false; }
  const u = m.userData.u = { kbFlash: { value: 0 }, kbFlashCol: { value: new THREE.Color(1, 1, 1) } };
  if (opts.tints) { u.kbTint = { value: Array.from({ length: 8 }, () => new THREE.Color(1, 1, 1)) }; m.defines = { ...(m.defines || {}), KB_ZONES: 1 }; m.userData.tint = t => { for (const k in t) u.kbTint.value[k].set(t[k]); }; m.userData.tint(opts.tints); }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, facetUniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VERT).replace('#include <begin_vertex>', '#include <begin_vertex>' + VERT_MAIN);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + FRAG).replace('#include <color_fragment>', FRAG_COLOR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kbK > .95 ? .9 : kbK > .85 ? .55 : kbK > .75 ? .34 : kbK > .65 ? .3 : kbK > .55 ? .12 : .85;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kbK > .75 && kbK < .85 ? .55 : kbK > .65 && kbK < .75 ? .62 : 0.;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nif (kbK > .85) { material.specularColor *= kbK > .95 ? .3 : .8; material.specularF90 = kbK > .95 ? .22 : .5; }')
      .replace('#include <opaque_fragment>', FRAG_END);
    if (opts.patch) opts.patch(s);
  };
  m.customProgramCacheKey = () => 'kb' + (opts.key || '') + (facetOptions.cheap ? 'c' : '') + (opts.tints ? 'z' : '');
  return m;
}

/** the light room of a mood: its sky colours, half grey and brighter towards the sun, and three bright cards (direction, width, height, power, colour) */
function room(mood) {
  const C = k => new THREE.Color(mood[k]), V = (x, y, z) => new THREE.Vector3(x, y, z).normalize(), top = C('top'), mid = C('mid'), low = C('low'), gr = C('ground'), gray = new THREE.Color(), sun = V(...mood.sun);
  return { cards: [[sun, 4, 4, 5, mood.sunCol], [V(-sun.x, .25, -sun.z), 7, 2.4, 1.9, mood.rim], [V(sun.z, .5, -sun.x), 2.5, 4, 1.5, '#ffffff']], tone(v, c) {
    const y = v.y; if (y > .35) c.copy(mid).lerp(top, Math.min(1, (y - .35) / .5)); else if (y > 0) c.copy(low).lerp(mid, y / .35); else c.copy(low).lerp(gr, Math.min(1, -y / .25));
    const lum = c.r * .3 + c.g * .55 + c.b * .15; c.lerp(gray.setRGB(lum * 1.02, lum * .96, lum * 1.12), .5); const s = Math.max(0, v.dot(sun)); return c.multiplyScalar(.85 + .5 * s * s + (y < 0 ? -.25 : 0)); } };
}
const LIGHT = new WeakMap();
/** what the light room gives a face that looks up and one that looks down: the light of the simple material */
export function roomLight(mood) {
  let L = LIGHT.get(mood); if (L) return L; const R = room(mood), v = new THREE.Vector3(), c = new THREE.Color(), n = 1500, sum = [0, 0]; L = { sky: new THREE.Color(0, 0, 0), gnd: new THREE.Color(0, 0, 0) };
  const cards = R.cards.map(([z, w, h, pow, tone]) => { const x = new THREE.Vector3(0, 1, 0).cross(z).normalize(); return { z, x, y: z.clone().cross(x), w: w / 16, h: h / 16, c: new THREE.Color(tone).multiplyScalar(pow) }; });      // they stand 8 m away
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), f = i * 2.399963, w = Math.abs(y), o = y > 0 ? L.sky : L.gnd; v.set(Math.cos(f) * r, y, Math.sin(f) * r);
    const k = cards.find(k => { const q = v.dot(k.z); return q > 0 && Math.abs(v.dot(k.x)) < k.w * q && Math.abs(v.dot(k.y)) < k.h * q; }); if (k) c.copy(k.c); else R.tone(v, c); o.add(c.multiplyScalar(w)); sum[y > 0 ? 0 : 1] += w;
  }
  L.sky.multiplyScalar(1 / sum[0]); L.gnd.multiplyScalar(1 / sum[1]); LIGHT.set(mood, L); return L;
}

/** a small light room made of the mood's sky colours: gives every facet its own tone, also in the shade */
export function makeEnv(renderer, mood) {
  const sc = new THREE.Scene(), g = new THREE.IcosahedronGeometry(10, 3), R = room(mood), c = new THREE.Color(), p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) R.tone(v.fromBufferAttribute(p, i).normalize(), c).toArray(col, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); sc.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [dir, w, h, pow, tone] of R.cards) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tone).multiplyScalar(pow), side: THREE.DoubleSide })); q.position.copy(dir).multiplyScalar(8); q.lookAt(0, 0, 0); sc.add(q); }
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(sc, .02); pm.dispose(); sc.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return rt;
}
