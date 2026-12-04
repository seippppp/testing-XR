const T = AFRAME.THREE;
const loader = new T.TextureLoader();

export function scannedSurface(asset, metres, roughness, relief) {
  function texture(kind, color = false) {
    const map = loader.load('assets/surfaces/' + asset + '_' + kind + '.jpg');
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    if (color) map.colorSpace = T.SRGBColorSpace;
    return map;
  }
  const material = new T.MeshStandardMaterial({
    map: texture('diff', true), normalMap: texture('nor_gl'), roughnessMap: texture('rough'),
    roughness, normalScale: new T.Vector2(relief, relief)
  });
  material.userData.metres = metres;
  return material;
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

export function softSprite(smoke) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  for (let i = 0; i < 13; i++) {
    const t = i / 12;
    const x = 64 + Math.sin(i * 2.4) * (smoke ? 20 : 15 * (1-t));
    const y = smoke ? 64 + Math.cos(i * 2.4) * 15 : 100 - 78*t;
    const radius = smoke ? 36 : 28-19*t;
    const g = ctx.createRadialGradient(x,y,0,x,y,radius);
    g.addColorStop(0,smoke ? 'rgba(73,68,64,.50)' : 'rgba(255,225,150,.92)');
    g.addColorStop(.48,smoke ? 'rgba(93,88,80,.32)' : 'rgba(255,120,24,.70)');
    g.addColorStop(1,smoke ? 'rgba(110,100,90,0)' : 'rgba(230,52,10,0)');
    ctx.fillStyle=g; ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.SpriteMaterial({map, depthWrite:false, transparent:true,
    blending: smoke ? T.NormalBlending : T.AdditiveBlending});
}
