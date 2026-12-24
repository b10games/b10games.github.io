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
if (flag !== '--raw') {
  await doc.transform(dedup(), resample({ tolerance: 6e-4 }), prune({ keepLeaves: true, keepAttributes: true, keepSolidTextures: false }));
  await doc.transform(quantize({ quantizePosition: 14, quantizeColor: 12, quantizeTexcoord: 10, quantizeWeight: 8 }), reorder({ encoder: MeshoptEncoder, target: 'size' }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
}
await io.write(out, doc);
const t = root.listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0), 0);
console.log(`${out.split('/').pop()}: ${(fs.statSync(out).size / 1024).toFixed(1)} KB, ${t} triangles, ${root.listMeshes().length} meshes, ${root.listAnimations().length} clips`);
