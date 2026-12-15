import {Parts, board} from './furniture-geometry.js';
import {labFloor, stations, displays} from './lab-layout.mjs';
import {officeFloor, officeColliders} from './office-layout.mjs';
import {seats, screens} from './classroom-layout.mjs';

const T = AFRAME.THREE;
const loader = new T.TextureLoader();

function timber() {
  const map = loader.load('assets/surfaces/wood_table_001_diff.jpg');
  // Treat the very dark scan as a linear grain mask. The board tint
  // supplies the actual finish, from honey varnish to walnut.
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(1.2, .75);
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({map, vertexColors: true, roughness: .59});
}

// IF 113: individual varnished teak writing chair, not a separate desk.
// The right arm carries the tablet and the bottom slats form a bag rack.
function writingChair(wood) {
  const p = new Parts(wood);
  const teak = new T.Color(1.83, 1.31, .52);
  const dark = teak.clone().multiplyScalar(.72);
  const top = teak.clone().multiplyScalar(1.12);
  for (const x of [-.236, .236]) {
    p.box(x, .415, .342, .044, .83, .048, dark);
    p.box(x, .215, -.095, .044, .43, .046, dark);
    p.box(x, .385, .125, .036, .065, .405, dark);
    p.box(x, .098, .125, .035, .046, .405, dark);
  }
  // Seat, open rack and the two rails behind the backrest.
  for (let i = 0; i < 4; i++) {
    p.box(0, .433, -.078 + i * .112, .515, .028, .107, i % 2 ? teak : top);
    p.box(0, .13, -.03 + i * .097, .498, .019, .082, dark);
  }
  for (const y of [.653, .817]) p.box(0, y, .345, .45, .047, .034, dark);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * .128;
    const slat = board([[-.053, 0], [.053, 0], [.053, -.24], [-.053, -.24]], .024);
    slat.rotateX(Math.PI / 2).translate(x, .628, .304);
    p.add(slat, i % 2 ? top : teak, 'y');
  }
  // Recessed wooden plugs over the screws at the ends of the two rails.
  for (const x of [-.192, .192]) {
    for (const y of [.653, .817]) {
      const plug = new T.CircleGeometry(.006, 6).rotateY(Math.PI).translate(x, y, .303);
      p.add(plug, dark.clone().multiplyScalar(.33));
    }
  }
  p.box(.236, .568, -.094, .044, .294, .046, dark);
  p.box(.236, .677, .037, .042, .068, .555, teak);
  p.bar([.236, .5, -.09], [.236, .66, -.261], .035, dark);
  p.add(board([
    [-.266, -.393, .045], [.266, -.393, .035], [.266, .310, .014],
    [.138, .310, .014], [.138, -.114, .082], [-.266, -.114, .035]
  ], .032, .004).translate(0, .711, 0), top);
  return [p.build()];
}

// A small repeating spiral weave like the grey upholstered chairs in IF 107.
function upholstery() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d');
  c.fillStyle = '#454844';
  c.fillRect(0, 0, 128, 128);
  c.strokeStyle = '#9c9c86';
  c.lineWidth = 4;
  for (let row = 0; row <= 2; row++) {
    for (let col = -1; col <= 2; col++) {
      c.beginPath();
      for (let i = 0; i <= 96; i++) {
        const angle = i * Math.PI / 16, r = 2 + i * .3;
        c.lineTo(col * 64 + (row % 2) * 32 + r * Math.cos(angle), row * 64 + r * Math.sin(angle));
      }
      c.stroke();
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(15, 15);
  return new T.MeshStandardMaterial({map, vertexColors: true, roughness: .98});
}

function banquetChair(frame, fabric) {
  const black = 0x292825;
  for (const x of [-.203, .203]) {
    frame.bar([x, 0, .074], [x, .407, .132], .022, black);
    frame.bar([x, 0, .561], [x, .407, .49], .022, black);
    frame.bar([x, .39, .49], [x, .853, .539], .022, black);
    frame.box(x, .39, .312, .023, .024, .384, black);
    frame.box(x, .204, .305, .014, .014, .428, black);
  }
  frame.box(0, .388, .132, .41, .026, .022, black);
  const seat = board([[-.21, -.19, .06], [.21, -.19, .06], [.21, .19, .035], [-.21, .19, .035]], .063, .012);
  fabric.add(seat.translate(0, .402, .301), 0xffffff);
  const back = (w, h, thickness) => board([
    [-w, 0, .032], [w, 0, .032], [w, -h, .095], [-w, -h, .095]
  ], thickness, .006).rotateX(Math.PI / 2 - .11);
  frame.add(back(.212, .471, .027).translate(0, .457, .49), black);
  for (const z of [.469, .516])
    fabric.add(back(.194, .422, .023).translate(0, .473, z), 0xffffff, 'y');
}

function separateDesk(style, wood, cloth, alloy) {
  const frame = new Parts(alloy), fabric = new Parts(cloth), surface = new Parts(wood);
  banquetChair(frame, fabric);
  const walnut = style === 'walnut';
  if (walnut) {
    const top = board([
      [-.273, -.555, .054], [.273, -.555, .054], [.469, -.125, .125],
      [.316, .054, .062], [-.316, .054, .062], [-.469, -.125, .125]
    ], .028);
    surface.add(top.translate(0, .727, 0), new T.Color(1.06, 1.08, .79));
  } else {
    const top = board([[-.165, -.544], [.165, -.544], [.472, .044], [-.472, .044]], .052);
    surface.add(top.translate(0, .703, 0), new T.Color(1.13, .93, .68));
  }
  for (const sign of [-1, 1]) {
    if (walnut) {
      frame.box(sign * .282, .383, -.246, .039, .69, .047, 0xfffbe9);
      for (const y of [.027, .709])
        frame.bar([sign * .182, y, -.482], [sign * .382, y, -.01], .036, 0xfffbe9);
      for (const [x, z] of [[.189, -.465], [.374, -.03]])
        frame.box(sign * x, .006, z, .036, .012, .037, 0x292928);
    } else {
      for (const y of [.019, .685])
        frame.bar([sign * .131, y, -.484], [sign * .382, y, -.025], .038, 0x423a33);
      for (const [x, z] of [[.131, -.484], [.382, -.025]])
        frame.box(sign * x, .352, z, .038, .67, .038, 0x423a33);
    }
  }
  return [frame.build(), fabric.build(), surface.build()];
}

// Soft shadows under the rack, seat and feet. Baked once per prototype,
// so they also work inside rooms where the roof blocks the sun.
function contactShadow(style) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 192;
  const c = canvas.getContext('2d');
  const span = style === 'wood' ? 1.44 : 2;
  c.translate(96, 96);
  c.scale(192 / span, 192 / span);
  function spot(x, z, radius, opacity) {
    const gradient = c.createRadialGradient(x, z, 0, x, z, radius);
    gradient.addColorStop(0, 'rgba(0,0,0,' + opacity + ')');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gradient;
    c.fillRect(x - radius, z - radius, 2 * radius, 2 * radius);
  }
  if (style === 'wood') {
    spot(0, .12, .57, .61);
    for (const x of [-.236, .236])
      for (const z of [-.095, .342]) spot(x, z, .115, .68);
  } else {
    spot(0, .31, .58, .48);
    spot(0, -.24, .71, .32);
    for (const sign of [-1, 1]) {
      for (const z of [.074, .561]) spot(sign * .203, z, .105, .62);
      for (let i = 0; i <= 8; i++) {
        const x = style === 'walnut' ? .182 + .025 * i : .131 + .031 * i;
        spot(sign * x, -.482 + i * .058, .105, .32);
      }
    }
  }
  return {
    geometry: new T.PlaneGeometry(span, span).rotateX(-Math.PI / 2).translate(0, .006, 0),
    material: new T.MeshBasicMaterial({map: new T.CanvasTexture(canvas), transparent: true,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1})
  };
}

// IF 107 uses two free-standing displays. Build the frame, casters and
// shelf once. Local +Z is the screen normal, rotated toward the desks.
function television(alloy) {
  const frame = new Parts(alloy);
  const black = 0x242629, steel = 0x44494e;
  frame.box(0, 1.62, .04, 1.88, 1.075, .084, black);
  frame.box(0, 1.54, -.04, .92, .38, .08, steel);
  frame.box(0, .14, -.02, .9, .042, .39, steel);
  frame.box(0, .83, .086, .49, .033, .3, black);
  for (const side of [-1, 1]) {
    frame.box(side * .122, .794, -.064, .051, 1.28, .063, black);
    frame.box(side * .43, .116, .013, .046, .061, .65, black);
    for (const z of [-.275, .304]) {
      const wheel = new T.CylinderGeometry(.047, .047, .036, 10);
      frame.add(wheel.rotateZ(Math.PI / 2).translate(side * .43, .047, z), black);
    }
  }
  const cable = new T.CatmullRomCurve3([
    new T.Vector3(-.2, 1.23, -.08), new T.Vector3(.04, .73, -.08),
    new T.Vector3(.08, .23, -.08), new T.Vector3(.22, .15, -.15)
  ]);
  frame.add(new T.TubeGeometry(cable, 12, .006, 5, false), black);
  const tv = new T.Group();
  const {geometry, material} = frame.build();
  tv.add(new T.Mesh(geometry, material));

  const panel = document.createElement('canvas');
  panel.width = 1024;
  panel.height = 576;
  const ctx = panel.getContext('2d');
  const glass = ctx.createLinearGradient(0, 0, 460, 680);
  glass.addColorStop(0, '#2c3540');
  glass.addColorStop(.55, '#141a22');
  glass.addColorStop(1, '#090d13');
  ctx.fillStyle = glass;
  ctx.fillRect(0, 0, panel.width, panel.height);
  ctx.fillStyle = '#303842';
  ctx.fillRect(452, 264, 120, 48);
  ctx.fillStyle = '#e0e4e7';
  ctx.font = '18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('No signal', 512, 294);
  const map = new T.CanvasTexture(panel);
  map.colorSpace = T.SRGBColorSpace;
  const display = new T.Mesh(new T.PlaneGeometry(1.832, 1.03),
    new T.MeshBasicMaterial({map, toneMapped: false}));
  display.position.set(0, 1.626, .083);
  tv.add(display);
  tv.name = 'IF_107-TV';
  tv.rotation.y = Math.PI / 2;
  return tv;
}

// Each room gets its own bounding sphere for frustum culling. The camera can
// see through windows, so rooms on the other side of the court stay visible.
export function classroomFurniture() {
  const group = new T.Group();
  const wood = timber(), cloth = upholstery();
  const alloy = new T.MeshStandardMaterial({vertexColors: true, metalness: .22, roughness: .51});
  const maple = new T.MeshStandardMaterial({vertexColors: true, roughness: .53});
  const tv = television(alloy);
  for (const {x, z} of screens) {
    const unit = tv.clone();
    unit.position.set(x, .2055, z);
    group.add(unit);
  }
  const prototypes = {
    wood: writingChair(wood),
    walnut: separateDesk('walnut', wood, cloth, alloy),
    maple: separateDesk('maple', maple, cloth, alloy)
  };
  const batches = new Map();
  const transform = new T.Matrix4();
  for (const seat of seats) {
    const {room, style} = seat;
    const key = room + '-' + style;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(seat);
  }
  for (const style of Object.keys(prototypes)) {
    prototypes[style].push(contactShadow(style));
  }
  for (const [key, batch] of batches) {
    const {style, room} = batch[0];
    for (const {geometry, material} of prototypes[style]) {
      const mesh = new T.InstancedMesh(geometry, material, batch.length);
      mesh.name = key;
      mesh.receiveShadow = !material.transparent;
      batch.forEach(({x, z, yaw}, i) => {
        transform.makeRotationY(yaw).setPosition(x, room === 'IF_104' ? .21 : .2055, z);
        mesh.setMatrixAt(i, transform);
        if (material === wood) mesh.setColorAt(i, new T.Color().setScalar(.93 + .13 * Math.sin(i * 12.3 + x)));
      });
      group.add(mesh);
    }
  }
  return group;
}

// WorldWalk indexes ordinary triangles, not instance matrices. Only feed
// it these simple volumes so low slats never become walkable stair treads.
export function classroomColliders() {
  const group = new T.Group(), box = new T.BoxGeometry(), material = new T.MeshBasicMaterial();
  function obstacle({x, z, halfX, halfZ}, floor) {
    const proxy = new T.Mesh(box, material);
    proxy.scale.set(halfX * 2, .76, halfZ * 2);
    proxy.position.set(x, floor + .38, z);
    group.add(proxy);
  }
  for (const item of [...seats, ...screens]) obstacle(item, .21);
  for (const item of officeColliders) obstacle(item, officeFloor);
  // Also reserve the thin strip under each wall TV so that the camera
  // cannot clip into it while walking close to the front wall.
  for (const item of [...stations, ...displays]) obstacle(item, labFloor);
  return group;
}
