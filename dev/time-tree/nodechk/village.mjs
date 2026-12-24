const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : (k === 'measureText' ? () => ({ width: 100 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' || k === 'createImageData' ? (a, b, w = 1, h = 1) => ({ data: new Uint8ClampedArray((w || 1) * (h || 1) * 4) }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx }), getElementById: () => null, querySelector: () => null, addEventListener() {} };
globalThis.window = globalThis; globalThis.addEventListener ||= () => {};
const R = process.argv[2] + '/games/time-tree/js/';
const T = await import(R + 'world/forest_terrain.js'), VL = await import(R + 'world/village.js'); console.log(Object.keys(VL).join(','));
const { THREE } = await import(R + 'core/engine.js'), { Colliders } = await import(R + 'world/colliders.js');
const E = { id: 'forest', scene: new THREE.Scene(), cols: new Colliders(), T, groundAt: (x, z) => T.height(x, z), gy: (x, z) => T.height(x, z), waterAt: (x, z) => T.waterAt ? T.waterAt(x, z) : -99, clearAt() {}, clearGrass() {}, emitters: [], fx: null };
const V = VL.buildVillage ? VL.buildVillage(E, () => {}, () => {}, () => {}) : null; if (!V) process.exit(0);
const S = V.spots; for (const k in S) console.log(k.padEnd(12), S[k].x.toFixed(1), S[k].z.toFixed(1), S[k].door ? 'door ' + S[k].door.x.toFixed(1) + ' ' + S[k].door.z.toFixed(1) : '');
