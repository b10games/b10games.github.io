// Puts one region together: its own models, the props that stand there many times, and what the floor needs to know.
import * as THREE from 'three';
import { assets } from '../core/assets.js';
import { Tile } from './ground.js';
import { mat, plain, triangles } from './mats.js';
import { MOODS } from '../core/palette.js';

const WATER = `
{ float wP = step(.969, vZ.x), wA = wP > .5 ? (vZ.x - .97) * 1500. : vZ.x * 128., wV = abs(vZ.y - .5), wL = vZ.y * 9., wN = floor(wL), wR = fract(sin(wN * 12.9) * 437.5);
  float wB = wA * (.10 + .04 * wR) - kbTime * (.16 + .10 * wR) + wR * 9., wS = fract(sin(floor(wB) * 7.3 + wN) * 917.3), wF = step(fract(wB), .16 + .16 * wS) * step(.45, wS) * step(abs(fract(wL) - .5), .07 + .07 * wS);
  if (wP > .5) wF = step(abs(fract(vZ.y * 5. - kbTime * .12 + .05 * abs(fract(wA * .22) - .5)) - .5), .035) * step(.5, fract(sin(floor(wA * .11) * 7.1) * 91.7));
  wF = max(wF * .8, 1. - step(.055, .5 - wV + .035 * abs(fract(wA * .9) - .5) * 2. + .012 * sin(kbTime * 1.8 + wA)));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70, .97, .92), wF * .7); }`;
const ICE = `
{ vec3 wI = (vec4(normalize(-vViewPosition), 0.) * viewMatrix).xyz; float wE = abs(wI.y), wF = pow(1. - wE, 4.); vec3 wS = mix(wLow, wMid, smoothstep(.02, .42, wE));
  float wB = sin(wI.x / (wE + .12) * 2.1 + wI.z * 3. + kbTime * .12) * .5 + .5; wS += vec3(.10, .55, .50) * smoothstep(.72, .78, wB) * .35 * (1. - wF);
  outgoingLight = mix(outgoingLight, wS, .16 + .5 * wF); diffuseColor.a = mix(.60, .84, wF);
  outgoingLight = mix(vec3(.085, .075, .27), outgoingLight, .38 + .62 * wShade); diffuseColor.a = mix(.9, diffuseColor.a, wShade); }`;
// keeps how much sun there is, so that shadows can be seen on something transparent
const SHADE = 'float wShade = 1.;\n' + THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*;)/, 'wShade = $1 directLight.color *= wShade;');
let M = null;
/** the shared materials */
export function materials() {
  return M ||= { solid: mat(), floor: mat({ see: false }), tree: mat({ sway: .016 }), soft: mat({ sway: .13 }), water: mat({ see: false, key: 'water', patch: s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float kbTime; varying vec2 vZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ = uv; transformed.y += .045 * sin(kbTime * 1.7 + position.x * 1.7 + position.z * 1.1) + .03 * sin(kbTime * 2.6 - position.z * 2.3);');
    s.vertexShader = s.vertexShader.replace('#define USE_UV', ''); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vZ;').replace('float kbE = ', WATER + '\nfloat kbE = ');
  } }), ice: mat({ see: false, tone: 0, key: 'ice', transparent: true, patch: s => {
    s.uniforms.wLow = { value: new THREE.Color(MOODS.glass.low) }; s.uniforms.wMid = { value: new THREE.Color(MOODS.glass.mid) };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 wLow, wMid;').replace('#include <lights_fragment_begin>', SHADE).replace('#include <opaque_fragment>', ICE + '\n#include <opaque_fragment>');
  } }) };
}
const SOFT = /^(grass|flower|reed|tuft)/, SWAY = /^(blossom|bush|pine|dead)/, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color();

/** props: { name: [x, y, z, turn, size, stretch, ...] } -> instanced meshes in a group */
export function instances(props, group, tint = .1) {
  const out = [], X = materials();
  for (const name in props) {
    const src = assets.find('world_props', name), a = props[name], n = a.length / 6; if (!src) continue; let mesh = null; src.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
    const soft = SOFT.test(name), I = new THREE.InstancedMesh(plain(mesh), soft ? X.soft : SWAY.test(name) ? X.tree : X.solid, n); I.name = name; I.userData.all = n; I.userData.soft = soft; I.castShadow = !soft && !/_[bc]$/.test(name) || /^(blossom|totem|pine|rock_c|slate_c|dead)/.test(name); I.receiveShadow = true;
    for (let i = 0; i < n; i++) {
      const o = i * 6, k = Math.sin(i * 91.7 + n) * 4375.5, r = k - Math.floor(k); m4.compose(p3.set(a[o], a[o + 1], a[o + 2]), q4.setFromEuler(e3.set(0, a[o + 3], 0)), s3.set(a[o + 4], a[o + 4] * a[o + 5], a[o + 4])); I.setMatrixAt(i, m4);
      I.setColorAt(i, col.setRGB(1 - tint * r, 1 - tint * (1 - r) * .6, 1 - tint * .7 * Math.abs(r - .5)));
    }
    I.computeBoundingSphere(); group.add(I); out.push(I);
  }
  return out;
}

export function build(world, r, data) {
  const X = materials(), G = world.ground, { x, y, z } = r.center, file = 'world_' + r.id, near = r.near = new THREE.Group(), g = assets.get(file); near.name = 'near';
  const list = []; g.scene.traverse(o => { if (o.isMesh) list.push(o); });
  for (const src of list) {
    const name = src.userData.name || src.name || src.parent.name, floor = /^(ground|floor)/.test(name), m = new THREE.Mesh(/^water/.test(name) ? plain(src) : src.geometry, /^water/.test(name) ? X.water : name === 'floor_ice' ? X.ice : floor ? X.floor : X.solid); if (name === 'floor_ice') m.renderOrder = -5;
    m.name = name; if (!/^water/.test(name)) src.matrixWorld.decompose(m.position, m.quaternion, m.scale); m.receiveShadow = true; m.castShadow = !/^(ground|water|skirt|floor_ice)/.test(name); if (name === 'ground') m.userData.floor = true; if (/^floor/.test(name)) m.userData.floor = true;
    if (floor) G.tiles.push(new Tile(triangles(plain(src), x, y, z)));
    if (name === 'float') r.floats = m;
    if (name === 'sails') { const h = r.sails = new THREE.Group(), [a, b, c, yaw] = data.sails; h.position.set(a, b, c); h.rotation.y = yaw; h.add(m); r.group.add(h); } else r.group.add(m);
  }
  r.many = instances(data.props, r.group); r.group.add(near);
  if (data.mirror !== undefined) {                    // ice: what stands above it once more, upside down below it
    const U = r.mirror = new THREE.Group(); U.scale.y = -1; U.position.y = 2 * data.mirror; U.visible = false;
    for (const o of [...r.group.children]) if (/^(scenery|cliffs)$/.test(o.name) || (o.isInstancedMesh && !o.userData.soft && /^(pine|ice|pink)_a/.test(o.name))) { const c = o.clone(); c.castShadow = false; U.add(c); }
    r.group.add(U);
  }
  G.areas.push({ poly: data.edge.map((v, i) => v + (i % 2 ? z : x)), mid: { x, z } });
  for (const s of data.solids) G.solids.push(s.length === 3 ? { x: x + s[0], z: z + s[1], r: s[2] } : { x: x + s[0], z: z + s[1], w: s[2], d: s[3], yaw: s[4] });
  r.bossSpot.set(x + data.boss[0], y, z + data.boss[1]); r.entry.set(x + data.entry[0], y, z + data.entry[1]);
}
