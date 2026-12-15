import {mushola} from './mushola.js';
import {courtyardStage} from './courtyard-stage.js';
import {parkingPassage, passageSlab} from './parking-passage.js';
import {scannedSurface, mapSurface} from './scene-surfaces.js';

const T = AFRAME.THREE;

// Ground around the original east bank of the court (X=30.8).
// +Z leads past IF 101 to the existing motorcycle park at Z=41.6.
export function eastCourtyard({standalone = false} = {}) {
  const group = new T.Group();
  group.name = 'Halaman IF 101';
  group.add(mushola(), courtyardStage(), parkingPassage());
  // The viewer switches each upper floor on independently.
  if (!standalone) group.add(passageSlab(2), passageSlab(3));
  const paving = scannedSurface('courtyard_pavers', 1.6, 1, .52, true);
  const grass = scannedSurface('aerial_grass_rock', 6, 1, .36, true);
  const kerb = new T.MeshStandardMaterial({color: 0xb7ae9f, roughness: .89});
  function strip(x0, x1, z0, z1, material, top = -.025) {
    const geometry = new T.BoxGeometry(x1 - x0, .12, z1 - z0);
    geometry.translate((x0 + x1) / 2, top - .06, (z0 + z1) / 2);
    mapSurface(geometry, material.userData.metres);
    group.add(new T.Mesh(geometry, material));
  }
  // The model viewer omits the campus and its grass verge and car parks.
  if (standalone) strip(33.35, 45.8, -14.5, 41.6, grass, -.045);
  else strip(34.85, 45.8, -14.5, 57, grass, -.045);
  strip(30.8, 33.35, -25.98, 25.98, paving);
  strip(30.8, 30.95, -25.98, 25.98, kerb, -.013);
  strip(33.35, 34.51, -1.55, 1.55, paving);
  strip(33.35, 36.5, 5.36, 7.48, paving);
  strip(33.35, 42.55, 14.02, 25.59, paving);
  strip(33.35, 37.27, 25.59, 28.48, paving);
  strip(33.39, 37.48, 39.24, 41.6, paving);
  strip(30.8, 33.39, 25.98, 26.55, kerb, .032);

  group.traverse(o => {
    if (!o.isMesh) return;
    o.receiveShadow = true;
    o.castShadow = !o.material.transparent && o.parent !== group;
  });
  return group;
}

// Extend the existing parking bays to the new end of the path. Reuse the
// campus model's last eleven columns, preserving the gaps between bikes.
export function extendMotorcyclePark(campus) {
  const park = campus.getObjectByName('Motorcycle_park');
  if (!park) return;
  const extension = new T.Group();
  extension.name = 'Parkir sisi IF 101';
  for (const mesh of park.children) {
    if (!mesh.isMesh) continue;
    if (mesh.material.name === 'Asphalt') {
      const slab = new T.BoxGeometry(5, .15, 15.4).translate(37.5, -.055, 49.3);
      mapSurface(slab, 5.2);
      extension.add(new T.Mesh(slab, mesh.material));
      continue;
    }
    if (mesh.material.name === 'Paint line') {
      const line = mesh.clone();
      line.scale.x = 19 / 44;
      line.position.x = 28.5 + 3 * line.scale.x;
      extension.add(line);
      continue;
    }
    const {index, attributes} = mesh.geometry;
    const indices = [];
    for (let i = 0; i < index.count; i += 3) {
      if (attributes.position.getX(index.getX(i)) > -1.75)
        indices.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
    }
    const geometry = new T.BufferGeometry();
    for (const [name, attr] of Object.entries(attributes)) geometry.setAttribute(name, attr);
    geometry.setIndex(indices);
    const bikes = new T.Mesh(geometry, mesh.material);
    bikes.position.x = 11 * 1.78;
    extension.add(bikes);
  }
  park.add(extension);
}
