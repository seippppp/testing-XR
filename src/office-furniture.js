import {Parts, board} from './furniture-geometry.js';
import {offices, officeFloor, guestX, guestZ, lecturerZ} from './office-layout.mjs';
export {floor2Offset} from './office-layout.mjs';

const T = AFRAME.THREE;
const steel = 0xb5bdc0, graphite = 0x232528, charcoal = 0x303135;

function texture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function maple() {
  // Fine, pale laminate grain running along the length of the top.
  const map = texture(256, 512, ctx => {
    ctx.fillStyle = '#fff5e4';
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = 'rgba(175,114,56,.12)';
    for (let i = 0; i < 245; i++) {
      const x = i * 1.05, drift = 3 * Math.sin(i * .15);
      ctx.lineWidth = .4 + .6 * Math.pow(Math.sin(i * 7), 4);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + drift, 170, x - drift, 342, x, 512);
      ctx.stroke();
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(1.3, .62);
  return new T.MeshStandardMaterial({map, vertexColors: true, roughness: .48});
}

function rounded(w, d, h, radius, bevel = .003) {
  const x = w / 2, z = d / 2;
  return board([[-x, -z, radius], [x, -z, radius], [x, z, radius], [-x, z, radius]], h, bevel);
}

// Bend the back around the shoulders. Positive rake tips away from a
// visitor, negative rake away from the lecturer who faces the other way.
function backrest(outline, thickness, rake, bow, bevel) {
  const shape = board(outline, thickness, bevel).rotateX(Math.PI / 2);
  const {position: p, normal: n} = shape.attributes;
  for (let i = 0; i < p.count; i++) {
    p.setZ(i, p.getZ(i) + p.getY(i) * rake + p.getX(i) ** 2 * bow);
    // Transform the normals with the same bend so the padding shades
    // smoothly across the large triangles of the front face.
    const nz = n.getZ(i);
    n.setXYZ(i, n.getX(i) - 2 * bow * p.getX(i) * nz, n.getY(i) - rake * nz, nz);
  }
  shape.normalizeNormals();
  return shape;
}

function desk(parts, wood) {
  wood.add(rounded(1.69, .78, .036, .016).translate(0, .714, 0), 0xffe8c7);
  wood.box(0, .507, .222, 1.50, .405, .026, 0xd6af89);
  for (const x of [-.75, .75]) {
    parts.add(rounded(.077, .68, .036, .028).translate(x, .012, 0), steel);
    parts.add(rounded(.059, .137, .673, .025).translate(x, .045, 0), steel);
    parts.box(x, .696, 0, .066, .036, .685, steel);
    for (const z of [-.287, .287]) parts.box(x, .006, z, .062, .012, .063, graphite);
    parts.add(new T.CylinderGeometry(.037, .037, .004, 16).translate(x, .752, .297), 0xc6b6a1);
    parts.box(x, .755, .315, .028, .002, .009, 0x6e604e);
  }
  // The drawer fronts and pulls are on the lecturer's side.
  wood.box(.555, .381, -.078, .319, .661, .56, 0xcda477);
  parts.box(.555, .026, -.078, .3, .052, .52, 0x54473a);
  for (const y of [.166, .38, .594]) {
    wood.box(.555, y, -.366, .311, .207, .018, 0xe5be93);
    parts.box(.555, y + .052, -.385, .119, .014, .026, steel);
  }
  // Folder, paper and pen.
  parts.box(-.217, .754, -.025, .335, .008, .242, 0x365375);
  parts.box(-.224, .763, -.025, .297, .01, .21, 0xfffefa);
  parts.add(new T.CylinderGeometry(.005, .005, .142, 6)
    .rotateZ(Math.PI / 2).rotateY(-.16).translate(-.227, .773, .01), graphite);
  // Small stepped wooden plinth for the brass-lettered desk sign.
  parts.add(rounded(.524, .108, .021, .018).translate(.354, .75, .249), 0x38261b);
  parts.box(.354, .781, .249, .5, .02, .084, 0x241a14);
  parts.add(rounded(.467, .122, .037, .023).rotateX(Math.PI / 2)
    .translate(.354, .847, .228), 0x281d17);
}

function plaque() {
  const map = texture(768, 160, ctx => {
    ctx.fillStyle = '#241914';
    ctx.fillRect(0, 0, 768, 160);
    ctx.lineWidth = 4;
    ctx.strokeStyle = ctx.fillStyle = '#f0c781';
    ctx.strokeRect(8, 8, 752, 144);
    ctx.textAlign = 'center';
    ctx.font = 'bold 76px serif';
    ctx.fillText('DOSEN', 384, 85);
    ctx.font = 'bold 33px serif';
    ctx.fillText('TEKNIK INFORMATIKA', 384, 128);
  });
  return {
    geometry: new T.PlaneGeometry(.44, .093).translate(.354, .848, .267),
    material: new T.MeshBasicMaterial({map, toneMapped: false, polygonOffset: true, polygonOffsetUnits: -2})
  };
}

function lecturerChair(parts) {
  const z = lecturerZ;
  // Five-spoke swivel base, casters, telescoping gas lift and armrests.
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 2 / 5;
    const x = .292 * Math.sin(angle), dz = .292 * Math.cos(angle);
    parts.bar([0, .133, z], [x, .072, z + dz], .038, graphite);
    parts.add(new T.CylinderGeometry(.031, .031, .042, 10)
      .rotateZ(Math.PI / 2).rotateY(angle).translate(x, .031, z + dz), graphite);
  }
  parts.add(new T.CylinderGeometry(.041, .048, .21, 12).translate(0, .193, z), charcoal);
  parts.add(new T.CylinderGeometry(.027, .027, .146, 10).translate(0, .344, z), steel);
  parts.box(0, .405, z, .357, .045, .308, graphite);
  for (const side of [-1, 1]) {
    const x = .306 * side;
    parts.bar([.162 * side, .403, z], [x, .427, z], .038, graphite);
    parts.box(x, .537, z, .043, .225, .064, graphite);
    parts.add(rounded(.075, .268, .036, .033, .007).translate(x, .642, z + .022), graphite);
  }
  parts.add(rounded(.515, .472, .098, .089, .018).translate(0, .424, z), 0xd1a977);
  const back = [[-.232, 0, .05], [.232, 0, .05], [.255, -.765, .07], [-.255, -.765, .07]];
  parts.add(backrest(back, .088, -.138, .64, .017).translate(0, .488, z - .238), 0xc09963, 'y');
  const pad = [[-.21, 0, .045], [.21, 0, .045], [.22, -.435, .055],
    [.113, -.372, .04], [-.113, -.372, .04], [-.22, -.435, .055]];
  parts.add(backrest(pad, .048, -.138, .64, .014).translate(0, .525, z - .163), 0xe4c393, 'y');
  const head = [[-.225, 0, .037], [-.115, .064, .043], [.115, .064, .043],
    [.225, 0, .037], [.236, -.257, .063], [-.236, -.257, .063]];
  parts.add(backrest(head, .066, -.138, .64, .016).translate(0, .984, z - .227), 0xd8b17b, 'y');
}

function guestChair(parts, mesh, x) {
  const z = guestZ;
  // A continuous sled on each side, with a silver bracket on the back.
  for (const side of [-1, 1]) {
    const u = x + side * .219;
    parts.box(u, .014, z, .024, .028, .483, steel);
    parts.bar([u, .016, z - .232], [u, .399, z - .18], .023, steel);
    parts.bar([u, .016, z + .232], [u, .399, z + .181], .023, steel);
    parts.box(u, .394, z, .024, .023, .387, steel);
    parts.bar([u, .391, z + .174], [u, .625, z + .212], .021, steel);
    parts.box(u, .587, z + .22, .032, .116, .022, steel);
    for (const y of [.555, .618])
      parts.add(new T.CylinderGeometry(.006, .006, .005, 7).rotateX(Math.PI / 2)
        .translate(u, y, z + .233), graphite);
  }
  parts.box(x, .392, z - .18, .44, .025, .022, charcoal);
  parts.add(rounded(.43, .391, .069, .065, .013).translate(x, .397, z), charcoal);
  const rim = [[-.21, 0, .04], [.21, 0, .04], [.227, -.337, .05], [-.227, -.337, .05]];
  // Keep the woven inset clear of both faces of the thin frame.
  parts.add(backrest(rim, .031, .155, -.115, .007).translate(x, .539, z + .206), graphite);
  const net = [[-.192, 0, .03], [.192, 0, .03], [.206, -.297, .041], [-.206, -.297, .041]];
  mesh.add(backrest(net, .045, .155, -.115, .003).translate(x, .558, z + .202), 0xffffff, 'y');
}

function meshFabric() {
  const map = texture(16, 16, ctx => {
    ctx.fillStyle = '#303032';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#636563';
    for (const i of [0, 8]) {
      ctx.fillRect(i, 0, 3, 16);
      ctx.fillRect(0, i, 16, 2);
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(60, 60);
  return new T.MeshStandardMaterial({map, vertexColors: true, roughness: .88});
}

function shadow() {
  const map = texture(256, 256, ctx => {
    ctx.translate(128, 128);
    ctx.scale(100, 100);
    function patch(x, z, w, d, alpha) {
      ctx.save();
      ctx.translate(x, z);
      ctx.scale(w, d);
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      gradient.addColorStop(0, 'rgba(0,0,0,' + alpha + ')');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    patch(0, 0, 1.19, .78, .43);
    patch(.55, -.07, .344, .496, .51);
    patch(0, lecturerZ, .553, .534, .47);
    for (const side of [-1, 1]) {
      patch(.75 * side, 0, .127, .515, .74);
      for (const x of guestX) {
        patch(x, guestZ, .372, .45, .31);
        patch(x + .219 * side, guestZ, .079, .354, .64);
      }
    }
  });
  return {
    geometry: new T.PlaneGeometry(2.56, 2.56).rotateX(-Math.PI / 2).translate(0, .006, 0),
    material: new T.MeshBasicMaterial({map, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1})
  };
}

export function officeFurniture() {
  const group = new T.Group();
  const parts = new Parts(new T.MeshStandardMaterial({vertexColors: true, roughness: .56, metalness: .08}));
  const wood = new Parts(maple()), mesh = new Parts(meshFabric());
  desk(parts, wood);
  lecturerChair(parts);
  for (const x of guestX) guestChair(parts, mesh, x);
  const prototype = [parts.build(), wood.build(), mesh.build(), plaque(), shadow()];
  const transform = new T.Matrix4();
  // Share all five materials, splitting the two wings into short runs
  // so the renderer can skip groups of cubicles behind the player.
  const batches = new Map();
  for (const office of offices) {
    const key = Math.sign(office.z) + '-' + Math.floor(office.x / 12);
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(office);
  }
  for (const [key, batch] of batches) {
    for (const {geometry, material} of prototype) {
      const unit = new T.InstancedMesh(geometry, material, batch.length);
      unit.name = 'offices-' + key;
      unit.receiveShadow = !material.transparent;
      batch.forEach(({x, z, yaw}, i) => {
        transform.makeRotationY(yaw).setPosition(x, officeFloor, z);
        unit.setMatrixAt(i, transform);
      });
      group.add(unit);
    }
  }
  return group;
}
