import {Parts} from './furniture-geometry.js';
import {scannedSurface, mapSurface} from './scene-surfaces.js';

const T = AFRAME.THREE;
const deck = .555, halfSpan = 5.35;
const blue = 0x344b67, dark = 0x202b38;

function batch(group, parts, decoration = false) {
  const {geometry, material} = parts.build();
  if (material.userData.metres) mapSurface(geometry, material.userData.metres);
  const mesh = new T.Mesh(geometry, material);
  mesh.userData.decoration = decoration;
  group.add(mesh);
}

function platform(group) {
  const finish = scannedSurface('painted_plaster_wall', 2.6, 1, .46, true);
  finish.vertexColors = true;
  const stone = new Parts(finish);
  stone.box(37.5, .216, 0, 5.98, .554, 10.68, 0xad8264);
  stone.box(37.5, deck - .031, 0, 6, .062, halfSpan * 2, 0xffead2);
  // The deck is the fourth riser, approached from the court or the mushola.
  for (let i = 1; i <= 3; i++) {
    const height = deck - i * .145 + .06;
    const run = (i - .5) * .35;
    const y = height / 2 - .06;
    stone.box(34.5 - run, y, 0, .351, height, 3, 0xdca984);
    stone.box(35.6, y, halfSpan + run, 1.6, height, .351, 0xdca984);
  }
  batch(group, stone);
}

// The sheet spans the stage in Z, with corrugations running down the arch.
const arch = z => 5.71 - .048 * z * z;
function canopy(group, steel) {
  const columns = 36 * 4;
  const roof = new T.PlaneGeometry(6.66, 11.18, columns, 24).rotateX(-Math.PI / 2);
  const p = roof.attributes.position;
  for (let i = 0; i < p.count; i++) {
    p.setY(i, arch(p.getZ(i)) + .106 + .019 * Math.cos(i % (columns + 1) * Math.PI / 2));
  }
  roof.computeVertexNormals();
  roof.translate(37.5, 0, 0);
  const sheet = new T.Mesh(roof, new T.MeshStandardMaterial({
    color: 0xdcd7cb, metalness: .24, roughness: .71, side: T.DoubleSide
  }));
  sheet.userData.decoration = true;
  group.add(sheet);

  // Three arched trusses, each with two chords and a triangular web.
  for (const x of [34.62, 37.5, 40.37]) {
    const point = (z, lower) => [x, arch(z) - (lower ? .26 : 0), z];
    for (let i = 0; i < 20; i++) {
      const a = (i - 10) * .52, b = a + .52;
      for (const lower of [0, 1]) steel.bar(point(a, lower), point(b, lower), .052, blue);
      steel.bar(point(a, i % 2), point(b, (i + 1) % 2), .032, blue);
    }
  }
  for (let i = -7; i <= 7; i++) {
    const z = i * .75;
    steel.box(37.5, arch(z) + .055, z, 6.58, .061, .045, dark);
  }
  for (const z of [-5.2, 5.2]) {
    const y = arch(z);
    steel.box(37.5, y, z, 5.82, .058, .055, blue);
    steel.box(37.5, y - .26, z, 5.82, .058, .055, blue);
    for (let i = 0; i < 12; i++) {
      const a = 34.62 + i * 5.75 / 12;
      steel.bar([a, y - (i % 2) * .26, z], [a + 5.75 / 12, y - ((i + 1) % 2) * .26, z], .028, dark);
    }
  }
}

function pattern(size, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d'));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

function rearScreen(group, steel) {
  const wire = pattern(64, ctx => {
    ctx.strokeStyle = '#232933';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(64, 64);
    ctx.moveTo(64, 0); ctx.lineTo(0, 64);
    ctx.stroke();
  });
  wire.repeat.set(174, 39);
  // The wire spans the entire back, so its two triangles stop the player
  // while the many thin braces can be excluded from collision queries.
  const mesh = new T.Mesh(new T.PlaneGeometry(10.4, 2.34), new T.MeshStandardMaterial({
    map: wire, transparent: true, depthWrite: false, forceSinglePass: true,
    side: T.DoubleSide, roughness: .79
  }));
  mesh.rotation.y = -Math.PI / 2;
  mesh.position.set(40.37, deck + 1.17, 0);
  group.add(mesh);
  for (const y of [deck + .03, deck + 1.17, deck + 2.31, deck + 2.47]) {
    steel.box(40.37, y, 0, .069, .057, 10.4, dark);
  }
  for (let i = 0; i < 16; i++) {
    const z = -5.2 + i * .65;
    if (i) steel.box(40.37, deck + 1.25, z, .057, 2.48, .044, dark);
    if (i % 4 === 0 || i % 4 === 3) {
      const [bottom, top] = i % 4 ? [z + .65, z] : [z, z + .65];
      steel.bar([40.37, deck + 1.17, bottom], [40.37, deck + 2.3, top], .036, dark);
    }
  }
}

function planting(group) {
  let seed = 1407;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const leaves = pattern(256, ctx => {
    ctx.fillStyle = '#243618';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const x = random() * 256, y = random() * 256, angle = random() * Math.PI;
      ctx.fillStyle = ['#324622', '#43622c', '#557930', '#678d33', '#8ca04a'][i % 5];
      for (const dx of [0, x < 128 ? 256 : -256]) {
        for (const dy of [0, y < 128 ? 256 : -256]) {
          if (Math.max(Math.abs(x + dx - 128), Math.abs(y + dy - 128)) > 136) continue;
          ctx.beginPath();
          ctx.ellipse(x + dx, y + dy, 7, 3, angle, 0, 2 * Math.PI);
          ctx.fill();
        }
      }
    }
  });
  const material = new T.MeshStandardMaterial({map: leaves, roughness: 1, vertexColors: true});
  material.userData.metres = 1.24;
  const hedge = new Parts(material);
  function border(x, z, w, d) {
    const bush = new T.BoxGeometry(w, .579, d, Math.ceil(w / .17), 2, Math.ceil(d / .17));
    const p = bush.attributes.position;
    // Round and vary the clipped top edge, keeping matching vertices on the seams.
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i), b = p.getZ(i);
      const edge = Math.min(w / 2 - Math.abs(a), d / 2 - Math.abs(b));
      const noise = Math.sin(17 * a + 31 * b + z) * Math.sin(23 * b - 41 * a + x);
      const dy = p.getY(i) > 0 ? .059 * noise - Math.max(0, .071 - edge) : 0;
      p.setXYZ(i, x + a + .021 * noise, .25 + p.getY(i) + dy, z + b + .019 * noise);
    }
    hedge.add(bush, 0xffffff);
  }
  for (const sign of [-1, 1]) border(34.09, sign * 3.33, .56, 3.34);
  border(38.59, 5.76, 3.97, .58);
  border(37.52, -5.76, 5.72, .58);
  // Low planting around the shade tree between stage and prayer room.
  border(34.01, 10.77, .68, 5.21);
  border(35.42, 13.31, 2.14, .58);
  border(35.42, 8.23, 2.14, .58);
  batch(group, hedge);

  // Variegated sword leaves with a raised midrib at the two front corners.
  const pos = [], colors = [];
  const emit = (v, tint) => {
    pos.push(...v);
    colors.push(...new T.Color(tint).toArray());
  };
  for (const z of [-5.48, 5.48, 8.12, 13.37]) {
    for (let i = 0; i < 29; i++) {
      const a = i * 2.4, dx = Math.cos(a), dz = Math.sin(a);
      const reach = .22 + random() * .42, h = 1.27 - reach * 1.3;
      const point = (t, side) => {
        const width = side * .065 * Math.sin(Math.PI * t);
        return [34.08 + dx * reach * t - dz * width, h * t + .28 * Math.sin(t * Math.PI) - Math.abs(width) * .45 - .034,
          z + dz * reach * t + dx * width];
      };
      const tint = i % 3 ? 0x53741e : 0xa3a62d;
      for (const side of [-1, 1]) {
        for (let j = 0; j < 4; j++) {
          const u = j / 4, v = u + .25;
          const edge = i % 4 ? 0xe2ce51 : 0x8ea940;
          emit(point(u, 0), tint); emit(point(u, side), edge); emit(point(v, 0), tint);
          emit(point(v, 0), tint); emit(point(u, side), edge); emit(point(v, side), edge);
        }
      }
    }
  }
  const foliage = new T.BufferGeometry();
  foliage.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  foliage.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  foliage.computeVertexNormals();
  const plants = new T.Mesh(foliage, new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide}));
  plants.userData.decoration = true;
  group.add(plants);
}

export function courtyardStage() {
  const group = new T.Group();
  group.name = 'Panggung';
  platform(group);
  const paint = new T.MeshStandardMaterial({vertexColors: true, metalness: .31, roughness: .53});
  const posts = new Parts(paint), steel = new Parts(paint);
  for (const z of [-5.2, 5.2]) {
    for (const x of [34.62, 40.37]) {
      const h = arch(z) - deck;
      posts.box(x, deck + h / 2, z, .086, h, .086, blue);
      posts.box(x, deck + .024, z, .211, .048, .211, dark);
    }
    // Front uprights are paired and braced like the steel towers in the courtyard.
    posts.box(34.88, deck + 1.38, z, .051, 2.76, .051, blue);
    for (let i = 0; i < 4; i++) {
      const y = deck + .69 * i;
      posts.box(34.75, y + .69, z, .26, .043, .043, blue);
      posts.bar([i % 2 ? 34.62 : 34.88, y, z], [i % 2 ? 34.88 : 34.62, y + .69, z], .035, blue);
    }
  }
  batch(group, posts);
  canopy(group, steel);
  rearScreen(group, steel);
  batch(group, steel, true);
  planting(group);
  return group;
}
