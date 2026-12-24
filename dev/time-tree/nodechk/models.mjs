// build every weapon model without a browser: errors, broken numbers, how many triangles, how big, turned the right way
globalThis.document = { createElement: () => ({ getContext: () => null }), getElementById: () => null }; globalThis.window = globalThis; globalThis.addEventListener ||= () => {};
const R = process.argv[2] + '/games/time-tree/js/'; const { THREE } = await import(R + 'core/engine.js'), M = await import(R + 'actors/weapon_models.js'), A = await import(R + 'game/arms.js');
for (const id of A.ARM_IDS) { if (!M.hasModel(id)) { console.log(id, '(no model here)'); continue; }
  try { const g = M.buildWeapon(id); let tri = 0, bad = 0, n = 0; const all = [g]; if (g.userData.pair) all.push(g.userData.pair);
    for (const q of all) { q.updateMatrixWorld(true); q.traverse(o => { if (!o.isMesh) return; n++; const G = o.geometry; tri += (G.index ? G.index.count : G.attributes.position.count) / 3; for (const v of G.attributes.position.array) if (!Number.isFinite(v)) bad++; if (!G.attributes.normal && !o.material.isMeshBasicMaterial) bad += 1000; if (o.material.vertexColors && !G.attributes.color) bad += 1e6; }); }
    const u = g.userData; for (let i = 0; i < 20; i++) { u.tick && u.tick(1 / 60, i / 60, true); u.sim && u.sim(1 / 60, i > 5); } u.glow(1); u.glow(0);
    const b = new THREE.Box3().setFromObject(g), f = (v) => v.toArray().map(x => x.toFixed(2)).join(',');
    console.log(id.padEnd(12), 'meshes', n, 'tris', Math.round(tri), 'bad', bad, '| box', f(b.min), '..', f(b.max), '| base', f(u.base), 'tip', f(u.tip));
  } catch (e) { console.log(id, 'FAILED', e.stack.split('\n').slice(0, 4).join(' | ')); } }
