import { readFile, writeFile } from 'node:fs/promises';
import { validateBytes } from 'gltf-validator';
import { createHash } from 'node:crypto';
const manifest = JSON.parse(await readFile('assets/models/manifest.json'));
const reports = [];
for (const asset of manifest.assets) {
  const bytes = await readFile(asset.file);
  const result = await validateBytes(new Uint8Array(bytes), { uri: asset.file });
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  const triangles = gltf.meshes.flatMap(m => m.primitives).reduce((n, p) => n + gltf.accessors[p.indices].count / 3, 0);
  const source = await readFile(`assets/source/if-kiosk/${asset.label}.obj`, 'utf8');
  const sourceTriangles = source.split(/\r?\n/).filter(l => l.startsWith('f ')).reduce((n, l) => n + l.trim().split(/\s+/).length - 3, 0);
  const vertices = source.split(/\r?\n/).filter(l => l.startsWith('v ')).map(l => l.trim().split(/\s+/).slice(1, 4).map(Number));
  const key = xyz => xyz.map(v => Math.round(Math.fround(v) * 10000)).join(',');
  const expectedCorners = [];
  for (const line of source.split(/\r?\n/).filter(l => l.startsWith('f '))) {
    const ids = line.trim().split(/\s+/).slice(1).map(t => Number(t.split('/')[0]));
    for (let i = 1; i < ids.length - 1; i++) for (const id of [ids[0], ids[i], ids[i+1]]) expectedCorners.push(key(vertices[id > 0 ? id - 1 : vertices.length + id]));
  }
  const binaryOffset = 20 + bytes.readUInt32LE(12) + 8;
  const scalar = (accessorIndex, element, component = 0) => {
    const accessor = gltf.accessors[accessorIndex], view = gltf.bufferViews[accessor.bufferView];
    const width = {5121:1, 5123:2, 5125:4, 5126:4}[accessor.componentType];
    const components = accessor.type === 'VEC3' ? 3 : 1;
    const offset = binaryOffset + (view.byteOffset || 0) + (accessor.byteOffset || 0) + element * (view.byteStride || width * components) + component * width;
    return accessor.componentType === 5126 ? bytes.readFloatLE(offset) : accessor.componentType === 5125 ? bytes.readUInt32LE(offset) : accessor.componentType === 5123 ? bytes.readUInt16LE(offset) : bytes.readUInt8(offset);
  };
  const actualCorners = [];
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    for (let i = 0; i < gltf.accessors[primitive.indices].count; i++) {
      const index = scalar(primitive.indices, i);
      actualCorners.push(key([0, 1, 2].map(c => scalar(primitive.attributes.POSITION, index, c))));
    }
  }
  const hash = corners => createHash('sha256').update(corners.sort().join(';')).digest('hex');
  const sourceCornerHash = hash(expectedCorners), glbCornerHash = hash(actualCorners);
  const report = { id: asset.id, bytes: bytes.length, triangles, sourceTriangles, triangleCountMatches: triangles === sourceTriangles, sourceCornerHash, glbCornerHash, cornerPositionsMatchAt1e4: sourceCornerHash === glbCornerHash, errors: result.issues.numErrors, warnings: result.issues.numWarnings, messages: result.issues.messages };
  reports.push(report);
  console.log(`${asset.id}: ${triangles} triangles, ${report.errors} errors, ${report.warnings} warnings; source triangles match: ${report.triangleCountMatches}`);
  console.log(`  Original triangle corner positions match at 0.0001 source unit: ${report.cornerPositionsMatchAt1e4}`);
  if (report.errors || !report.triangleCountMatches || !report.cornerPositionsMatchAt1e4) process.exitCode = 1;
}
await writeFile('docs/asset-validation.json', JSON.stringify(reports, null, 2));
