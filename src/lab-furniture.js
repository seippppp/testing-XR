import {Parts, board} from './furniture-geometry.js';
import {stations, displays, labFloor} from './lab-layout.mjs';
export {floor3Offset} from './lab-layout.mjs';

const T = AFRAME.THREE;
const black = 0x23272b;
const chrome = 0xb8c0c4;

function desk(parts, lp) {
  // 74 cm desktop. Leave the front open for knees and the back open for cables.
  const top = board([
    [-.552, -.61, .016], [.552, -.61, .016],
    [.552, .062, .022], [-.552, .062, .022]
  ], .038, .004);
  parts.add(top.translate(0, .702, 0), lp ? 0xefdfb8 : 0xf8f3df);
  for (const x of [-.508, .508]) {
    if (lp) {
      parts.box(x, .36, -.272, .034, .684, .607, 0x585e62);
      for (const z of [-.526, -.016]) parts.box(x, .013, z, .04, .026, .081, black);
    } else {
      for (const z of [-.546, .005]) {
        parts.box(x, .354, z, .038, .696, .038, 0xe1e1da);
        parts.box(x, .01, z, .042, .02, .042, black);
      }
      parts.box(x, .677, -.271, .038, .05, .566, 0xe1e1da);
    }
  }
  if (lp) parts.box(0, .515, -.537, 1.012, .341, .03, 0xc7a97d);
  else parts.box(0, .67, -.546, 1.025, .064, .04, 0xe1e1da);
}

function chair(parts, lp) {
  const frame = lp ? 0x353a40 : chrome;
  const cushion = board([
    [-.206, -.19, .055], [.206, -.19, .055],
    [.206, .19, .04], [-.206, .19, .04]
  ], .067, .011);
  parts.add(cushion.translate(0, .392, .303), lp ? 0x30343b : 0x245da9);
  const back = board([
    [-.21, 0, .031], [.21, 0, .031], [.217, -.308, .053], [-.217, -.308, .053]
  ], .035, .006);
  parts.add(back.rotateX(Math.PI / 2 - .10).translate(0, .552, .514), black);
  for (const x of [-.207, .207]) {
    // Continuous sled base, side rail and armrest.
    parts.box(x, .017, .325, .022, .026, .48, frame);
    parts.bar([x, .018, .085], [x, .39, .136], .024, frame);
    parts.bar([x, .018, .558], [x, .39, .503], .024, frame);
    parts.box(x, .386, .326, .025, .023, .393, frame);
    parts.bar([x, .387, .503], [x, .792, .551], .024, frame);
    parts.bar([x, .387, .16], [x, .619, .21], .021, frame);
    parts.box(x, .615, .365, .023, .022, .325, frame);
    parts.box(x, .633, .335, .045, .023, .247, black);
  }
  parts.box(0, .385, .15, .415, .021, .024, frame);
}

function computer(parts) {
  // Freestanding widescreen monitor with a rectangular base and riser.
  parts.box(0, .749, -.412, .235, .018, .158, black);
  parts.box(0, .841, -.452, .055, .177, .038, 0x444b52);
  parts.box(0, 1.045, -.437, .549, .327, .034, black);
  parts.box(0, 1.031, -.468, .324, .189, .03, 0x31363a);
  parts.box(.234, .891, -.419, .009, .003, .002, 0x4faed0);
  // Compact desktop PC on the table, with a power button and front USB ports.
  parts.box(-.408, .778, -.451, .167, .076, .169, 0x34383c);
  parts.box(-.408, .778, -.365, .158, .064, .005, 0x17191c);
  parts.box(-.464, .78, -.361, .013, .013, .003, chrome);
  for (const x of [-.391, -.366]) parts.box(x, .774, -.361, .016, .007, .002, 0x557585);
  parts.box(0, .751, -.124, .435, .022, .154, black);
  parts.box(.339, .742, -.133, .183, .004, .214, 0x40464c);
  const mouse = new T.SphereGeometry(1, 10, 5, 0, 2 * Math.PI, 0, Math.PI / 2);
  parts.add(mouse.scale(.034, .038, .058).translate(.338, .744, -.136), black);
  parts.box(.338, .78, -.152, .006, .008, .019, 0x808588);
  const cable = new T.CatmullRomCurve3([
    new T.Vector3(-.08, .957, -.48), new T.Vector3(-.145, .763, -.475),
    new T.Vector3(-.257, .746, -.53), new T.Vector3(-.34, .78, -.536)
  ]);
  parts.add(new T.TubeGeometry(cable, 9, .004, 4, false), black);
}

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

function glass(ctx, w, h) {
  const gradient = ctx.createLinearGradient(0, 0, w * .7, h);
  gradient.addColorStop(0, '#273037');
  gradient.addColorStop(.54, '#141c22');
  gradient.addColorStop(1, '#0c1116');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

// Keep the screen and key labels in front of the plastic at long view
// distances, including the 1 cm near plane in the standalone viewer.
function panelMaterial(map) {
  return new T.MeshBasicMaterial({
    map, toneMapped: false, polygonOffset: true, polygonOffsetUnits: -3, polygonOffsetFactor: -1
  });
}

// Screen and keycaps share an atlas. Even up close the individual keys
// are visible without creating thousands of small meshes.
function peripherals() {
  const map = texture(1024, 1024, ctx => {
    glass(ctx, 1024, 576);
    ctx.fillStyle = '#171b1f';
    ctx.fillRect(0, 640, 1024, 384);
    const key = (x, y, width, label) => {
      ctx.fillStyle = '#484e54';
      ctx.fillRect(x, y, width - 4, 49);
      ctx.fillStyle = '#343a41';
      ctx.fillRect(x + 2, y + 3, width - 8, 46);
      ctx.fillStyle = '#e1e4e6';
      ctx.font = '15px sans-serif';
      ctx.fillText(label, x + 6, y + 21);
    };
    const rows = ['1234567890-=', 'QWERTYUIOP[]', "ASDFGHJKL;'", 'ZXCVBNM,./'];
    for (let i = 0; i < 13; i++) key(13 + i * 48, 657, 48, i ? 'F' + i : 'esc');
    rows.forEach((row, j) => {
      const y = 719 + j * 58, x = 60 + j * 13;
      key(13, y, x - 13, ['~', 'tab', 'caps', 'shift'][j]);
      [...row].forEach((letter, i) => key(x + 48 * i, y, 48, letter));
      const last = x + 48 * row.length;
      key(last, y, 713 - last, ['back', '|', 'enter', 'shift'][j]);
    });
    for (const x of [13, 64, 115, 514, 565, 616, 667]) key(x, 951, 51, '');
    key(166, 951, 348, '');
    for (let i = 0; i < 4; i++) key(716 + (i ? i - 1 : 1) * 43, i ? 951 : 893, 43, ['↑','←','↓','→'][i]);
    for (let i = 0; i < 15; i++) key(872 + i % 3 * 47, 719 + Math.floor(i / 3) * 58, 47, '/*-7894561230.+'[i]);
  });
  const positions = [], uv = [];
  function quad(w, h, y, z, horizontal, top, bottom) {
    const plane = new T.PlaneGeometry(w, h).toNonIndexed();
    if (horizontal) plane.rotateX(-Math.PI / 2);
    plane.translate(0, y, z);
    positions.push(...plane.attributes.position.array);
    const attr = plane.attributes.uv;
    for (let i = 0; i < attr.count; i++) uv.push(attr.getX(i), 1 - (attr.getY(i) ? top : bottom) / 1024);
    plane.dispose();
  }
  quad(.531, .299, 1.05, -.4195, false, 1, 575);
  quad(.424, .144, .7626, -.124, true, 642, 1022);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  return {geometry, material: panelMaterial(map)};
}

function shadow() {
  const map = texture(192, 192, ctx => {
    ctx.translate(96, 96);
    ctx.scale(96, 96);
    function spot(x, z, radius, alpha) {
      const gradient = ctx.createRadialGradient(x, z, 0, x, z, radius);
      gradient.addColorStop(0, 'rgba(0,0,0,' + alpha + ')');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(x - radius, z - radius, 2 * radius, 2 * radius);
    }
    spot(0, -.262, .71, .42);
    spot(0, .31, .59, .46);
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        spot(sign * .508, -.53 + .085 * i, .12, .31);
        spot(sign * .207, .09 + .078 * i, .103, .44);
      }
    }
  });
  return {
    geometry: new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2).translate(0, .006, 0),
    material: new T.MeshBasicMaterial({map, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1})
  };
}

function frontDisplay({room, x, z, yaw}, alloy) {
  const tv = new T.Group();
  tv.name = room + '-TV';
  tv.position.set(x, labFloor, z);
  tv.rotation.y = yaw;
  const frame = new Parts(alloy);
  frame.box(0, 2.24, -.082, 1.03, .52, .11, black);
  frame.box(0, 2.24, 0, 2.94, 1.685, .09, black);
  frame.box(0, 2.24, .046, 2.91, 1.648, .008, 0x36393b);
  frame.box(0, .714, -.106, .054, 1.428, .042, 0xe3dfd3);
  frame.box(1.355, 1.422, .052, .021, .006, .004, 0x73f0e4);
  const {geometry, material} = frame.build();
  tv.add(new T.Mesh(geometry, material));
  const map = texture(1024, 576, ctx => {
    const blue = ctx.createLinearGradient(0, 0, 1024, 576);
    blue.addColorStop(0, '#112851');
    blue.addColorStop(1, '#23668a');
    ctx.fillStyle = blue;
    ctx.fillRect(0, 0, 1024, 576);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = 'rgba(86,188,238,.12)';
      ctx.beginPath();
      ctx.moveTo(0, 405 + i * 36);
      ctx.bezierCurveTo(454, 639 + i * 20, 639, 233 + i * 42, 1024, 213 + i * 48);
      ctx.lineTo(1024, 576);
      ctx.lineTo(0, 576);
      ctx.fill();
    }
    ctx.fillStyle = '#f0f8ff';
    ctx.textAlign = 'center';
    ctx.font = '600 83px sans-serif';
    ctx.fillText(room.replace('_', ' '), 512, 305);
  });
  const display = new T.Mesh(new T.PlaneGeometry(2.875, 1.617), panelMaterial(map));
  display.position.set(0, 2.244, .054);
  tv.add(display);
  return tv;
}

export function labFurniture() {
  const group = new T.Group();
  const alloy = new T.MeshStandardMaterial({vertexColors: true, roughness: .54, metalness: .12});
  const detail = peripherals(), shade = shadow();
  const prototypes = {};
  for (const style of ['lab', 'lp']) {
    const parts = new Parts(alloy);
    desk(parts, style === 'lp');
    chair(parts, style === 'lp');
    computer(parts);
    prototypes[style] = parts.build();
  }
  // Per-room batches allow frustum culling without one draw per desk.
  const transform = new T.Matrix4();
  for (const room of new Set(stations.map(s => s.room))) {
    const batch = stations.filter(s => s.room === room);
    for (const part of [prototypes[batch[0].style], detail, shade]) {
      const mesh = new T.InstancedMesh(part.geometry, part.material, batch.length);
      mesh.name = room + (part === detail ? '-screens' : part === shade ? '-shadows' : '-desks');
      mesh.receiveShadow = part !== detail && part !== shade;
      batch.forEach(({x, z, yaw}, i) => {
        transform.makeRotationY(yaw).setPosition(x, labFloor, z);
        mesh.setMatrixAt(i, transform);
      });
      group.add(mesh);
    }
  }
  for (const screen of displays) group.add(frontDisplay(screen, alloy));
  return group;
}
