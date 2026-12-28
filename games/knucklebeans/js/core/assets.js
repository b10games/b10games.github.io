// Loads the models in assets/*.glb and hands out copies in the game's look.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { facet } from './facet.js';
import { again } from './util.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), files = new Map(), wait = new Map();
const base = new URL('../../assets/', import.meta.url).href;
let shared = null;
/** '?v=...' of a file: index.html knows the newest versions, so that old and new files are never mixed */
export const newest = f => { const v = globalThis.KB_FILES?.[f]; return v ? '?v=' + v : ''; };
const plain = () => (shared = shared || facet());
const real = o => o.userData.name || o.name;

export const assets = {
  has: n => files.has(n),
  get: n => files.get(n),
  load(name) {
    if (files.has(name)) return Promise.resolve(files.get(name));
    if (!wait.has(name)) wait.set(name, again(() => loader.loadAsync(base + name + '.glb' + newest('assets/' + name + '.glb'))).then(g => { g.scene.traverse(o => { if (o.isMesh && !o.geometry.attributes.normal) o.geometry.computeVertexNormals(); }); g.scene.updateMatrixWorld(true); files.set(name, g); wait.delete(name); return g; }, e => { wait.delete(name); throw e; }));
    return wait.get(name);
  },
  /** forgets a file: what is still in the scene stays, the next load() gets it again */
  drop(name) { const g = files.get(name); if (!g) return; files.delete(name); g.scene.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); },
  find(file, name) { const g = files.get(file); let r = null; if (g) g.scene.traverse(o => { if (!r && real(o) === name) r = o; }); return r; },
  names(file) { const l = []; const g = files.get(file); if (g) g.scene.traverse(o => { if (o.isMesh) l.push(real(o) || real(o.parent)); }); return l; },
  /** a copy of one object of a file, in a group whose origin is the object's origin */
  obj(file, name, mat) {
    const src = this.find(file, name); if (!src) return null;
    const c = src.clone(true), g = new THREE.Group(); g.name = name; g.add(c);
    c.traverse(o => { if (o.isMesh) { o.material = mat || plain(); o.castShadow = o.receiveShadow = true; } });
    return g;
  },
  /** where a named point of a file is (grip, tip, socket), or null */
  point(file, name) { const p = this.find(file, name); return p ? p.getWorldPosition(new THREE.Vector3()) : null; },
  /** a copy of a whole file with its own skeleton: { root, meshes, bones: {name: Bone}, clips: {name: AnimationClip} } */
  rigged(file, mat) {
    const g = files.get(file); if (!g) return null;
    const root = cloneSkinned(g.scene), meshes = [], bones = {}; mat = mat || plain();
    root.traverse(o => { if (o.isMesh) { o.material = mat; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; meshes.push(o); } if (o.isBone) bones[real(o)] = o; });
    return { root, meshes, bones, mat, clips: this.clips(file) };
  },
  clips(file) { const g = files.get(file); return g ? Object.fromEntries(g.animations.map(a => [a.name, a])) : {}; },
  geometry(file, name) { const o = this.find(file, name); let m = null; if (o) o.traverse(q => { if (q.isMesh && !m) m = q; }); return m && m.geometry; },
};
