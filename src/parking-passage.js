import {Parts, board} from './furniture-geometry.js';
import {mapSurface} from './scene-surfaces.js';

const T = AFRAME.THREE;
const floor = .21, inner = 33.6067;
const ivory = 0xf0eadf, stone = 0x87827d, black = 0x323339, trim = 0x554e48;
const maple = 0xe4c6a2, blue = 0x32567d;

// In plan, +X points away from IF 101 and +Z towards the motorcycle park.
// The two 45-degree runs wrap around a short straight landing. Only the
// extension turns. The existing end wall of the classroom stays square.
const front = [34.36, 25.98], rear = [35.36, 41.03];
const garden = [[36.46, 28.08], [40.46, 32.08], [40.46, 35.93], [36.82, 39.57]];
const shop = [[33.77, 29.55], [36.58, 32.36], [36.58, 35.36], [33.77, 38.17]];
const outline = x => [[x, front[1]], front, ...garden, rear, [x, rear[1]]];

// The standalone GLBs were centred independently of the full building.
// Their slab origins also differ slightly from the furniture origins.
export const passageOffsets = {
  2: [.1787, -3.1561, .012],
  3: [-.0048, -7.2828, -.0542]
};

export function passageSlab(level) {
  const [y, startZ] = level === 2 ? [4.3286, 25.9802] : [8.4553, 26.0042];
  const thickness = .1725;
  const geometry = board(outline(33.6192), thickness, 0).translate(0, y - thickness, startZ - front[1]);
  const slab = new T.Mesh(geometry, new T.MeshStandardMaterial({color: 0xe8e3d9, roughness: .94}));
  slab.name = 'Pelat selasar IF 101 lantai ' + level;
  slab.castShadow = slab.receiveShadow = true;
  return slab;
}

// Make a rigid local frame for each run so window bars, lamps and furniture
// turn with the path without stretching. Local +Z runs from a to b.
function run([x, z], [endX, endZ]) {
  const angle = Math.atan2(endX - x, endZ - z);
  const frame = new T.Matrix4().makeRotationY(angle).setPosition(x, 0, z);
  const place = geometry => geometry.applyMatrix4(frame);
  const point = coords => new T.Vector3(...coords).applyMatrix4(frame).toArray();
  const local = batch => ({
    box(u, y, v, width, height, depth, color) {
      batch.add(place(new T.BoxGeometry(width, height, depth).translate(u, y, v)), color);
    },
    add(geometry, color) { batch.add(place(geometry), color); },
    bar(a, b, width, color) { batch.bar(point(a), point(b), width, color); }
  });
  return {length: Math.hypot(endX - x, endZ - z), place, local};
}

function texture(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function add(group, geometry, material, decoration = false) {
  const mesh = new T.Mesh(geometry, material);
  mesh.userData.decoration = decoration;
  group.add(mesh);
}

function tileFloor(group, walls) {
  const map = texture(512, 512, ctx => {
    ctx.fillStyle = '#674c39';
    ctx.fillRect(0, 0, 512, 512);
    const glaze = ['#cf976e', '#d89d73', '#d79c72', '#d3a079', '#d99f75'];
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 4; i++) {
        const x = i * 128, z = j * 128;
        ctx.fillStyle = '#edba91';
        ctx.fillRect(x + 1, z + 1, 126, 126);
        ctx.fillStyle = glaze[(i + j * j + 3 * i * j) % glaze.length];
        ctx.fillRect(x + 2, z + 2, 125, 125);
      }
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const footprint = outline(inner);
  walls.add(board(footprint, .308, 0).translate(0, -.12, 0), 0xc1b8a7);
  // Return the same tile grid around the square corner and into the slight
  // recess of the orange door. The tiles sit 4.5 mm above the old finish.
  const tiled = [...footprint, [inner, 29.26], [32.7, 29.26], [32.7, 29.774],
    [29.36, 29.774], [29.36, 29.26], [29.26, 29.26], [29.26, front[1]]];
  const surface = board(tiled, floor - .188, 0).translate(0, .188, 0);
  mapSurface(surface, 1.6);
  add(group, surface, new T.MeshStandardMaterial({map, roughness: .42}));

  // Return each step along its diagonal, leaving a continuous entry from
  // both the court paving and the classroom corridor.
  const [a, , , b] = garden;
  const step = (corner, end, direction) => {
    const [x, z] = corner;
    const plan = [[33.39, z], corner, end, [end[0] + .24, end[1] + direction * .24],
      [x + .14, z + direction * .34], [33.39, z + direction * .34]];
    walls.add(board(plan, .16, 0).translate(0, -.07, 0), 0xb6b4ab);
  };
  step(front, a, -1);
  step(rear, b, 1);

  // Soft contact shadows under the two walls and the reception furniture.
  const shade = texture(448, 1024, ctx => {
    ctx.scale(64, 64);
    ctx.translate(-33.55, -25.5);
    ctx.lineJoin = 'round';
    for (const points of [garden, shop]) {
      ctx.beginPath();
      for (const [x, z] of points) ctx.lineTo(x, z);
      for (let i = 1; i <= 12; i++) {
        ctx.strokeStyle = 'rgba(0,0,0,.085)';
        ctx.lineWidth = .22 + i * .12;
        ctx.stroke();
      }
    }
    for (const [x, z, radius] of [[34.97, 29.83, 1.14], [37.74, 30.3, .55], [37.32, 29.56, .41]]) {
      const spot = ctx.createRadialGradient(x, z, 0, x, z, radius);
      spot.addColorStop(0, 'rgba(0,0,0,.7)');
      spot.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = spot;
      ctx.fillRect(x - radius, z - radius, radius * 2, radius * 2);
    }
  });
  const shape = new T.Shape(footprint.map(([x, z]) => new T.Vector2(x, -z)));
  const shadow = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, floor + .003, 0);
  const {position, uv} = shadow.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, (position.getX(i) - 33.55) / 7, 1 - (position.getZ(i) - 25.5) / 16);
  }
  add(group, shadow, new T.MeshBasicMaterial({
    map: shade, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetUnits: -2
  }), true);
}

function colonnade(walls, details) {
  for (let i = 0; i < garden.length - 1; i++) {
    const bay = run(garden[i], garden[i + 1]);
    const wall = bay.local(walls), trimParts = bay.local(details);
    const span = bay.length, mid = span / 2;
    const pier = (z, width) => {
      wall.box(-.215, 2.18, z, .43, 3.95, width, ivory);
      trimParts.box(-.215, .27, z, .448, .13, width + .016, trim);
    };
    pier(.215, .43);
    pier(span - .215, .43);
    if (i !== 1) {
      pier(mid - .74, .22);
      pier(mid + .74, .22);
    } else pier(mid, .26);
    wall.box(-.16, .69, mid, .23, .97, span, ivory);
    trimParts.box(-.156, 1.195, mid, .284, .05, span, 0xbdb6aa);
    trimParts.box(-.28, .263, mid, .015, .115, span, trim);
    trimParts.box(-.19, 3.75, mid, .34, .81, span, ivory);
  }
  // Narrow pitched drip edge at the court entrance, below the upper slab.
  const entrance = run(front, garden[0]);
  const length = entrance.length + .2;
  const lip = entrance.local(details);
  lip.box(-.13, 3.88, length / 2, .26, .55, length, ivory);
  lip.add(new T.BoxGeometry(.72, .086, length).rotateZ(-.27)
    .translate(.27, 3.83, length / 2), 0xf3eddb);
  lip.box(.614, 3.704, length / 2, .066, .14, length, trim);
  details.box(33.995, 3.88, 26.11, .84, .55, .26, ivory);
  lip.box(-.225, 1.90, length - .23, .055, 3.42, .055, 0xdcd9cf);
  for (const y of [.56, 1.92, 2.87]) lip.box(-.225, y, length - .23, .079, .035, .071, stone);
}

function workspace(group, walls, details) {
  // Grey casing at the existing right-angle corner beside the classroom.
  walls.box(33.165, 2.18, 29.595, .99, 3.95, .76, stone);
  details.box(33.165, .273, 29.595, 1.01, .128, .78, trim);
  const glass = new Parts(new T.MeshStandardMaterial({
    vertexColors: true, metalness: .54, roughness: .21
  }));
  for (let i = 0; i < shop.length - 1; i++) {
    const bay = run(shop[i], shop[i + 1]);
    const wall = bay.local(walls), frame = bay.local(details), pane = bay.local(glass);
    const length = bay.length, mid = length / 2, panel = (length - .36) / 3;
    wall.box(-.074, 1.805, mid, .14, 3.20, length, black);
    frame.box(-.043, 3.777, mid, .27, .756, length, stone);
    wall.box(0, 2.18, 0, .39, 3.95, .42, stone);
    for (let j = 0; j < 3; j++) {
      const centre = .18 + (j + .5) * panel;
      pane.box(.019, 1.51, centre, .05, 2.51, panel - .04, 0x424952);
      pane.box(.019, 3.115, centre, .05, .53, panel - .04, 0x343b40);
      frame.box(.04, 1.804, .18 + j * panel, .105, 3.195, .05, black);
      for (const y of [1.193, 1.239]) frame.box(.049, y, centre, .006, .019, panel - .05, 0x9b9f9f);
    }
    for (const y of [.238, 2.805]) frame.box(.037, y, mid, .135, .077, length - .36, black);
    const offset = i === 1 ? 1.86 : 1.49;
    frame.box(offset, 4.095, mid, .185, .12, 1.31, 0x999991);
    frame.box(offset, 4.02, mid, .135, .04, 1.235, 0xfffdea);
  }
  walls.box(33.78, 2.18, 38.17, .34, 3.95, .45, stone);
  const panes = glass.build();
  add(group, panes.geometry, panes.material, true);
  const vinyl = texture(320, 960, ctx => {
    ctx.fillStyle = '#d7d5c9';
    ctx.fillRect(0, 0, 320, 960);
    ctx.fillStyle = '#37373a';
    for (let y = 15; y < 960; y += 15) {
      for (let x = 15; x < 199; x += 15) {
        ctx.beginPath();
        ctx.arc(x, y, 3 + 2.4 * Math.sin(y / 63 + x / 52), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.translate(286, 480);
    ctx.rotate(-Math.PI / 2);
    ctx.font = 'bold 97px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WORKSPACE', 0, 0, 902);
  });
  const first = run(shop[0], shop[1]);
  const graphic = new T.PlaneGeometry(.812, 2.43).rotateY(Math.PI / 2);
  add(group, first.place(graphic.translate(.06, 1.51, 3.18)),
    new T.MeshStandardMaterial({map: vinyl, roughness: .46}), true);
  const handle = first.local(details);
  handle.box(.132, 1.26, 3.594, .034, .614, .036, 0xc0bfba);
  for (const y of [.98, 1.54]) handle.box(.09, y, 3.594, .092, .027, .032, stone);
}

function seating(walls, details) {
  // Keep the furniture within the two margins of the passage.
  const chair = (x, z, face) => {
    const seat = board([[-.19, -.205, .035], [.19, -.205, .035],
      [.19, .205, .035], [-.19, .205, .035]], .065, .012);
    walls.add(seat.translate(x, .611, z), blue);
    const back = board([[-.206, -.14, .05], [.206, -.14, .05],
      [.206, .14, .068], [-.206, .14, .068]], .055, .013);
    details.add(back.rotateZ(Math.PI / 2 - face * .12).translate(x - face * .20 + .025, .914, z), blue);
    for (const side of [-1, 1]) {
      const a = z + side * .175;
      details.bar([x + face * .211, floor, a], [x + face * .138, .626, a], .024, black);
      details.bar([x - face * .21, floor, a], [x - face * .14, .626, a], .024, black);
      details.bar([x - face * .14, .604, a], [x - face * .20, .895, a], .022, black);
      details.box(x, .608, a, .333, .025, .025, black);
    }
  };
  chair(.33, 1.45, 1);
  chair(2.25, 3.34, -1);
  details.box(2.04, .968, 3.532, .329, .026, .426, maple);
  details.bar([2.19, .624, 3.514], [2.10, .955, 3.514], .024, black);
  walls.box(.66, .949, 1.19, .58, .042, 1.62, maple);
  walls.box(.863, .625, 1.19, .041, .612, 1.49, 0xbd9168);
  for (const z of [.423, 1.957]) walls.box(.66, .57, z, .539, .73, .046, maple);
  details.box(.647, .35, .67, .416, .252, .455, 0xb59071);
  // Tapered waste bin with a dark slot in the lid.
  walls.add(new T.CylinderGeometry(.213, .166, .62, 4)
    .rotateY(Math.PI / 4).translate(2.43, .5155, 2.62), 0x536578);
  details.box(2.43, .846, 2.62, .344, .065, .344, 0x607387);
  details.box(2.43, .886, 2.62, .291, .018, .286, 0x384455);
}

export function parkingPassage() {
  const group = new T.Group();
  group.name = 'Selasar IF 101';
  const material = new T.MeshStandardMaterial({vertexColors: true, roughness: .76});
  const walls = new Parts(material), details = new Parts(material);
  tileFloor(group, walls);
  colonnade(walls, details);
  workspace(group, walls, details);
  const entrance = run(shop[0], shop[1]);
  seating(entrance.local(walls), entrance.local(details));
  for (const batch of [walls, details]) {
    const {geometry, material} = batch.build();
    add(group, geometry, material, batch === details);
  }
  return group;
}
