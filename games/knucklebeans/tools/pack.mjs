// Makes a GLB small: joins equal data, thins out animation keys, stores numbers in few bits and squeezes them with meshopt.
// node pack.mjs in.glb out.glb [--raw]
import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; import fs from 'node:fs';
const VENDOR = process.env.KB_VENDOR || '/tmp/claude-0/s/796632787297/scratchpad/kb/vendor';
const req = createRequire(VENDOR + '/package.json'), imp = n => import(pathToFileURL(req.resolve(n)));
const { NodeIO } = await imp('@gltf-transform/core'), { ALL_EXTENSIONS, EXTMeshoptCompression } = await imp('@gltf-transform/extensions');
const { dedup, prune, resample, quantize, reorder } = await imp('@gltf-transform/functions'), { MeshoptEncoder, MeshoptDecoder } = await imp('meshoptimizer');
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const [src, out, flag] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), root = doc.getRoot();
for (const m of root.listMeshes()) for (const p of m.listPrimitives()) { p.setMaterial(null); for (const s of p.listSemantics()) if (s.startsWith('COLOR_') && s !== 'COLOR_0') p.setAttribute(s, null); }
for (const m of root.listMaterials()) m.dispose();
// Blender writes every bone into every clip: what never leaves the rest pose is thrown away (the last key of one channel keeps the length)
for (const a of root.listAnimations()) {
  const still = [], all = a.listChannels(); let end = 0, kept = 0;
  for (const c of all) {
    const s = c.getSampler(), n = c.getTargetNode(), t = s.getInput().getArray(), v = s.getOutput().getArray(), p = c.getTargetPath(); end = Math.max(end, t[t.length - 1]);
    const r = p === 'translation' ? n.getTranslation() : p === 'rotation' ? n.getRotation() : p === 'scale' ? n.getScale() : null; if (!r) { kept = Math.max(kept, t[t.length - 1]); continue; }
    let same = true; const w = r.length; for (let i = 0; i < v.length && same; i += w) { const q = p === 'rotation' && v[i] * r[0] + v[i + 1] * r[1] + v[i + 2] * r[2] + v[i + 3] * r[3] < 0 ? -1 : 1; for (let k = 0; k < w; k++) if (Math.abs(v[i + k] * q - r[k]) > 2e-4) { same = false; break; } }
    if (same) still.push([c, t[t.length - 1]]); else kept = Math.max(kept, t[t.length - 1]);
  }
  if (kept < end - 1e-4) { const i = still.findIndex(c => c[1] >= end - 1e-4); if (i >= 0) still.splice(i, 1); }
  for (const [c] of still) { const s = c.getSampler(); c.dispose(); if (s.listParents().every(p => p.propertyType === 'Root' || p === a)) s.dispose(); }
}
if (flag !== '--raw') {
  await doc.transform(dedup(), resample({ tolerance: 6e-4 }), prune({ keepLeaves: true, keepAttributes: true, keepSolidTextures: false }));
  await doc.transform(quantize({ quantizePosition: 14, quantizeColor: 12, quantizeTexcoord: 10, quantizeWeight: 8 }), reorder({ encoder: MeshoptEncoder, target: 'size' }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
}
await io.write(out, doc);
const t = root.listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0), 0);
console.log(`${out.split('/').pop()}: ${(fs.statSync(out).size / 1024).toFixed(1)} KB, ${t} triangles, ${root.listMeshes().length} meshes, ${root.listAnimations().length} clips`);
