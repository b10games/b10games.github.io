// build the Keepers' tower without a browser: does anything break, how heavy is it, can one walk in?
const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : (k === 'measureText' ? () => ({ width: 100 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => {}), set: (t, k, v) => (t[k] = v, true) });
globalThis.document = { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx }), getElementById: () => null, querySelector: () => null, addEventListener() {} };
globalThis.window = globalThis; globalThis.addEventListener ||= () => {}; 
const R = process.argv[2] + '/games/time-tree/js/';
const { THREE } = await import(R + 'core/engine.js');
const T = await import(R + 'world/forest_terrain.js');
const C = await import(R + 'core/collide.js').catch(() => null);
const { KeepersSite, KEEP, STONE_R } = await import(R + 'world/keepers.js');
console.log('modules', !!C, C && Object.keys(C).join(','), 'KEEP', KEEP);
const height = T.height || (T.default && T.default.height);
const cols = C && C.Colliders ? new C.Colliders() : { list: [], box(...a) { const c = { a, k: 'box' }; this.list.push(c); return c; }, cyl(...a) { const c = { a, k: 'cyl' }; this.list.push(c); return c; } };
const E = { id: 'forest', scene: new THREE.Scene(), cols, T, groundAt: (x, z) => height(x, z) };
const t0 = performance.now(); const s = new KeepersSite(E, { harps: ['a', 'b', 'c', 'd', 'e'], relays: ['1', '2', '3', '4', '5', '6', '7', '8'] }); console.log('built in', (performance.now() - t0).toFixed(0), 'ms');
let tris = 0, meshes = 0, nan = 0; s.root.traverse(o => { if (!o.isMesh) return; meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; for (const v of g.attributes.position.array) if (!Number.isFinite(v)) nan++; });
console.log('meshes', meshes, 'triangles', Math.round(tris), 'broken numbers', nan, 'gy', s.gy.toFixed(2));
// how level the ground is round it
const rows = []; for (const r of [0, 4, 8, 10, 13, 16, 19, 24, 30]) { let lo = 1e9, hi = -1e9; for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, h = height(KEEP.x + Math.cos(a) * r, KEEP.z + Math.sin(a) * r) - s.gy; lo = Math.min(lo, h); hi = Math.max(hi, h); } rows.push(`${r}m ${lo.toFixed(2)}..${hi.toFixed(2)}`); } console.log('ground:', rows.join(' | '));
for (const st of s.stones) console.log('stone', st.id, st.x.toFixed(1), (st.y - s.gy).toFixed(2), st.z.toFixed(1), 'h', st.h.toFixed(1));
console.log('chest', JSON.stringify(s.chestAt), 'murals', s.murals.map(m => m.pos.toArray().map(v => +v.toFixed(1)).join(',')).join(' ; '));
console.log('light', s.light(id => ['a', 'c', '3', '8'].includes(id)), s.litAt(0), s.litAt(1), s.litAt(7)); s.setOpen(true); for (let i = 0; i < 6; i++) console.log('paint', s.paintOne(true)); s.eye = 1; s.update(1 / 60, new THREE.Vector3(KEEP.x + 5, s.gy + 2, KEEP.z)); console.log('update ok, hum at a stone', s.hum(new THREE.Vector3(s.stones[0].x + 2, s.stones[0].y, s.stones[0].z)).toFixed(2));
