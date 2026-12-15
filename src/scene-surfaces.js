const T = AFRAME.THREE;
const loader = new T.TextureLoader();

function makeMatte(material) {
  material.roughness = 1;
  material.roughnessMap = null;
  material.metalness = 0;
  material.metalnessMap = null;
  material.envMapIntensity = .12;
  material.needsUpdate = true;
  return material;
}

export function matteBuildingSurfaces(root) {
  const updated = new Set();
  root.traverse(mesh => {
    if (!mesh.isMesh) return;
    for (const material of [].concat(mesh.material)) {
      // Match IF-Kiosk's transparent MTL panes without masking objects behind them.
      if (material.transparent) material.depthWrite = false;
      if (!material.isMeshStandardMaterial || updated.has(material) ||
          !/^(Tembok|Lantai|Tangga|Pillar|Biru_TC|Plaspen)(\.|$)|^Terrazzo skirting$/i.test(material.name)) continue;
      makeMatte(material);
      updated.add(material);
    }
  });
}

export function scannedSurface(asset, metres, roughness, relief, matte = false) {
  function texture(kind, color = false) {
    const map = loader.load('assets/surfaces/' + asset + '_' + kind + '.jpg');
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    if (color) map.colorSpace = T.SRGBColorSpace;
    return map;
  }
  const material = new T.MeshStandardMaterial({
    map: texture('diff', true), normalMap: texture('nor_gl'), roughnessMap: matte ? null : texture('rough'),
    roughness, normalScale: new T.Vector2(relief, relief)
  });
  material.userData.metres = metres;
  return matte ? makeMatte(material) : material;
}

export function mapSurface(geometry, metres) {
  if (!metres) return;
  const {position, normal, uv} = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const side = Math.abs(normal.getX(i)) > .5;
    const top = Math.abs(normal.getY(i)) > .5;
    uv.setXY(i, (side ? position.getZ(i) : position.getX(i)) / metres,
      (top ? position.getZ(i) : position.getY(i)) / metres);
  }
}

export function setDaylight(scene) {
  loader.load('assets/surfaces/daylight.jpg', texture => {
    texture.colorSpace = T.SRGBColorSpace;
    texture.mapping = T.EquirectangularReflectionMapping;
    scene.environment = texture;
    scene.environmentIntensity = .55;
    scene.background = texture;
    scene.backgroundIntensity = .65;
  });
}
