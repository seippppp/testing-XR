import {Parts} from './furniture-geometry.js';

const T = AFRAME.THREE;
const iron = 0x302d2a, timber = 0x88543a, stone = 0x646365;
const half = 3.45, floor = .96;

function texture(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

function panel(group, geometry, material, decoration = true) {
  const mesh = new T.Mesh(geometry, material);
  mesh.userData.decoration = decoration;
  group.add(mesh);
  return mesh;
}

// Each course projects a little past the next one. Keep the tile pitch
// constant across the four hips instead of stretching it up to the peak.
function roof(group, details) {
  const positions = [], uv = [], indices = [];
  function tier(base, top, bottom, height, courses) {
    for (let face = 0; face < 4; face++) {
      const angle = face * Math.PI / 2;
      const c = Math.cos(angle), s = Math.sin(angle);
      function edge(halfWidth, y, v) {
        for (const x of [-halfWidth, halfWidth]) {
          positions.push(c * x + s * halfWidth, y, c * halfWidth - s * x);
          uv.push(x / .277, v);
        }
      }
      for (let i = 0; i < courses; i++) {
        const k = positions.length / 3;
        const d = (base - top) / courses, rise = height / courses;
        const span = base - i * d, y = bottom + i * rise;
        edge(span, y - .04, .006);
        edge(span, y, .065);
        edge(span - d, y + rise - .038, .995);
        for (const j of [k, k + 2]) indices.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
      }
      const a = new T.Vector3(base * (c + s), bottom, base * (c - s));
      const b = new T.Vector3(top * (c + s), bottom + height, top * (c - s));
      const ridge = new T.CylinderGeometry(.097, .105, a.distanceTo(b) + .09, 10);
      ridge.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
      details.add(ridge.translate(...a.lerp(b, .5).toArray()), 0xb94f34);
    }
    details.box(0, bottom - .112, 0, base * 2 - .025, .155, base * 2 - .025, 0x432d25);
  }
  tier(4.29, 2.69, 3.98, .83, 6);
  details.box(0, 4.85, 0, 5.37, .52, 5.37, iron);
  for (let i = 0; i < 3; i++) details.box(0, 4.84 + i * .086, 0, 5.5, .039, 5.5, timber);
  tier(3.49, .018, 5.16, 2.62, 14);
  details.add(new T.SphereGeometry(.127, 12, 8).translate(0, 7.79, 0), 0x883720);
  const tiles = texture(128, 128, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, w, 0);
    for (const [t, color] of [[0,'#843327'],[.12,'#ad4530'],[.49,'#c85b40'],
      [.66,'#b24930'],[.73,'#873321'],[.82,'#d9694d'],[.92,'#b54a36'],[1,'#843327']])
      gradient.addColorStop(t, color);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    const shade = ctx.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, '#421906aa');
    shade.addColorStop(.22, '#42190600');
    shade.addColorStop(.93, '#42190600');
    shade.addColorStop(.935, '#ffac6944');
    shade.addColorStop(.95, '#491907b0');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  panel(group, geo, new T.MeshStandardMaterial({map: tiles, roughness: .87,
    emissive: 0x501a0d, emissiveMap: tiles, side: T.DoubleSide}));
}

function awning(details, left, right, back, front, height, drop) {
  const span = right - left, run = front - back;
  const count = Math.ceil(span / .19) * 4;
  const sheet = new T.PlaneGeometry(span, run, count, 1).rotateX(-Math.PI / 2);
  const p = sheet.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const fold = (i % (count + 1)) % 4;
    p.setY(i, height - drop * (p.getZ(i) / run + .5) + (fold < 2 ? .043 : 0));
  }
  sheet.computeVertexNormals();
  details.add(sheet.translate((right + left) / 2, 0, (back + front) / 2), 0xd6d4c8);
  for (const z of [back, front]) {
    details.box((right + left) / 2, height - (z === front ? drop : 0) - .055, z, span, .1, .076, 0x53483e);
  }
  for (let i = 0; i <= 5; i++) {
    const x = left + span * i / 5;
    details.bar([x, height - .054, back], [x, height - .054 - drop, front], .065, 0x4c423a);
  }
}

function steps(group, solid, details) {
  const run = .32, rise = floor / 6;
  const label = texture(256, 48, (ctx, w, h) => {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff9ed';
    ctx.font = 'bold 35px sans-serif';
    ctx.fillText('S U C I', w / 2, h - 10);
  });
  const ink = new T.MeshBasicMaterial({map: label, alphaTest: .4, side: T.DoubleSide});
  solid.box(0, floor / 2, 3.73, 2.24, floor, .56, stone);
  for (let i = 1; i <= 5; i++) {
    const z = 4.01 + (i - .5) * run, h = floor - i * rise;
    solid.box(0, h / 2, z, 2.24, h, run, stone);
    details.box(0, h + .001, z + .131, 2.23, .004, .022, 0xc2b9aa);
    if (i % 2 === 1) panel(group, new T.PlaneGeometry(.445, .084).translate(0, h - .079, z + .163), ink);
  }
  for (const side of [-1, 1]) {
    const x = side * 1.025;
    for (let i = 0; i <= 5; i++) {
      const z = 3.995 + i * run, h = floor - i * rise;
      solid.box(x, h + .4, z, .048, .816, .048, iron);
    }
    details.bar([x, 1.76, 3.995], [x, .926, 5.663], .078, 0x3b2821);
    details.box(x, 1.759, 3.75, .078, .078, .5, 0x3b2821);
  }
}

// Repeating eight-pointed stars printed on the lower glazing.
function screenPrint() {
  return texture(512, 512, ctx => {
    ctx.strokeStyle = '#d4d7d2';
    ctx.lineWidth = 5;
    function star(x, y, r) {
      for (const turn of [0, Math.PI / 4]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(turn);
        ctx.strokeRect(-r, -r, r * 2, r * 2);
        ctx.restore();
      }
    }
    for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) {
      const x = i * 256, y = j * 256;
      star(x, y, 49);
      star(x + 128, y + 128, 34);
      for (let k = 0; k < 8; k++) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(k * Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(49, 0);
        ctx.lineTo(91, -35);
        ctx.lineTo(128, 0);
        ctx.lineTo(91, 35);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
    }
  });
}

function facade(group, solid, details) {
  const glass = new T.MeshStandardMaterial({
    color: 0x414441, roughness: .23, metalness: .38, transparent: true, opacity: .72,
    depthWrite: false, side: T.DoubleSide
  });
  const motif = screenPrint();
  motif.repeat.set(2.5, 2);
  const film = new T.MeshStandardMaterial({map: motif, side: T.DoubleSide, alphaTest: .4, roughness: .78});
  for (const s of [-1, 1]) {
    const x = 2.295 * s;
    panel(group, new T.BoxGeometry(2.29, 2.63, .029).translate(x, 2.325, half), glass, false);
    panel(group, new T.PlaneGeometry(2.24, 1.52).translate(x, 2.028, half + .022), film);
    for (const y of [1.147, 1.221, 2.84]) details.box(x, y, half + .022, 2.23, .025, .008, 0x989b96);
    for (const u of [1.14, 2.3, half]) solid.box(s * u, 2.33, half, .088, 2.74, .108, iron);
    // Sliding leaves stay open, leaving a clear path up the centre.
    const leaf = s * .947;
    panel(group, new T.BoxGeometry(.635, 2.52, .036).translate(leaf, 2.26, 3.538), glass, false);
    for (const u of [.632, 1.267]) solid.box(u * s, 2.262, 3.538, .04, 2.59, .061, iron);
    for (const y of [1.015, 3.526]) details.box(leaf, y, 3.538, .65, .077, .061, iron);
    details.box(.695 * s, 2.02, 3.606, .031, .49, .045, 0xbca579);
    for (const y of [1.81, 2.23]) details.box(.695 * s, y, 3.577, .031, .03, .078, 0x807157);
    const text = texture(1024, 128, ctx => {
      ctx.fillStyle = '#fff6d6';
      ctx.textAlign = 'center';
      ctx.font = 'bold 105px sans-serif';
      ctx.fillText(s < 0 ? 'MUSHOLLA' : 'INFORMATIKA', 512, 102);
    });
    panel(group, new T.PlaneGeometry(1.35, .17).rotateZ(Math.PI / 2).translate(.864 * s, 2.68, 3.563),
      new T.MeshBasicMaterial({map: text, alphaTest: .46}));
    for (let i = 0; i < 14; i++) {
      const u = s * (1.304 + i * .176);
      details.box(u, 3.181, 3.582, .082, 1.127, .235, i % 3 ? timber : 0x9a6545);
    }
    panel(group, new T.BoxGeometry(.04, 2.66, 6.84).translate(s * half, 2.31, 0), glass, false);
    for (let i = -3; i <= 3; i++) solid.box(s * half, 2.3, i * .8625, .118, 2.76, .074, iron);
    for (const y of [1.009, 2.13, 3.57]) details.box(s * half, y, 0, .132, .092, 6.9, iron);
  }
  details.box(0, 3.656, half, 6.98, .158, .167, 0x402d24);
  awning(details, -3.76, 3.76, 3.49, 5.29, 3.806, .183);
}

function interior(group, solid, details) {
  solid.box(0, .432, 0, 6.94, .886, 6.91, 0x343030);
  solid.box(0, .909, 0, 7, .102, 6.96, 0x38312e);
  solid.box(0, 2.335, -half, 6.95, 2.75, .126, 0xe6ddc6);
  details.box(0, 3.77, 0, 6.98, .15, 6.98, 0xf1e6cd);
  for (const x of [-2.2, 0, 2.2]) for (const z of [-1.9, 1.9]) {
    details.add(new T.CylinderGeometry(.105, .105, .024, 16).translate(x, 3.69, z), 0xfff2d5);
  }

  const carpet = texture(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#23534a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c7af76';
    ctx.lineWidth = 3;
    for (const y of [7, 15, 369, 377]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#658671';
    ctx.beginPath();
    ctx.moveTo(14, 354);
    ctx.lineTo(14, 140);
    ctx.bezierCurveTo(14, 80, 105, 63, 128, 31);
    ctx.bezierCurveTo(151, 63, 242, 80, 242, 140);
    ctx.lineTo(242, 354);
    ctx.closePath();
    ctx.stroke();
  });
  carpet.repeat.set(9, 5);
  panel(group, new T.PlaneGeometry(6.75, 6.67).rotateX(-Math.PI / 2).translate(0, .965, 0),
    new T.MeshStandardMaterial({map: carpet, roughness: 1}));
  // A shallow timber surround on the far wall, visible through the open doors.
  details.box(0, 2.306, -3.36, 2.54, 2.7, .07, 0x583827);
  for (let i = -13; i <= 13; i++) {
    details.box(i * .09, 2.306, -3.297, .05, 2.7, .066, i % 3 ? 0x966347 : 0x845132);
  }
  const arch = new T.Shape();
  arch.moveTo(-.81, 0);
  arch.lineTo(-.81, 1.53);
  arch.bezierCurveTo(-.81, 2, -.28, 2.12, 0, 2.46);
  arch.bezierCurveTo(.28, 2.12, .81, 2, .81, 1.53);
  arch.lineTo(.81, 0);
  arch.closePath();
  details.add(new T.ShapeGeometry(arch).translate(0, .969, -3.259), 0xf0deb9);
  // Low external shoe rack beside the stairs.
  for (const y of [.095, .383, .663]) solid.box(2.267, y, 3.709, 1.95, .041, .429, timber);
  for (const x of [1.315, 2.267, 3.219]) solid.box(x, .354, 3.709, .044, .689, .422, 0x47332b);
}

function washingArea(group, solid, details) {
  const white = 0xf1eee4, tile = 0xd8d5c9;
  // Recess the wash area behind the main facade to keep the approach
  // to the covered passage clear all the way across the paving.
  solid.box(5.63, .017, -.975, 4.16, .094, 4.98, stone);
  // Stagger the privacy screens, leaving a separate entrance on each side.
  for (const [x, z, width, depth] of [
    [5.63, -3.4, 4.16, .115], [3.614, -1.11, .115, 4.46],
    [5.665, -1.09, .105, 4.5], [7.65, -.96, .125, 4.76],
    [4.109, 1.116, 1.091, .128], [7.205, 1.453, 1.017, .123]
  ]) {
    solid.box(x, .754, z, width, 1.38, depth, tile);
    solid.box(x, 1.76, z, width, .632, depth, white);
    details.box(x, .136, z, width + .013, .148, depth + .013, stone);
    for (let j = 1; j <= 3; j++) details.box(x, .077 + j * .34, z, width + .01, .006, depth + .01, 0xaca798);
  }
  for (const [z, h] of [[-3.39, 3.565], [1.105, 3.298]]) {
    for (const x of [3.624, 5.668, 7.648]) solid.box(x, h / 2, z, .077, h, .077, 0x43484b);
    details.box(5.637, h - .075, z, 4.17, .127, .08, 0x43484b);
  }
  awning(details, 3.53, 7.905, -3.697, 1.92, 3.591, .336);
  for (const s of [-1, 1]) {
    const x = 5.665 + s * .18;
    for (let i = -2; i <= 2; i++) {
      const z = -1.15 + i * .82;
      details.box(x, .779, z, .279, .045, .046, 0x909da1);
      details.box(x + s * .121, .723, z, .038, .125, .043, 0x929897);
      details.box(x, .82, z, .036, .051, .097, 0x52666d);
    }
    details.box(x + .138 * s, .07, -1.15, .157, .009, 4.11, 0x3d4344);
    const map = texture(512, 384, (ctx, w, h) => {
      ctx.fillStyle = '#273237';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f5f2eb';
      ctx.textAlign = 'center';
      ctx.font = '42px sans-serif';
      ctx.fillText('Tempat Wudhu', 256, 89);
      ctx.font = 'bold 75px sans-serif';
      ctx.fillText(s < 0 ? 'Wanita' : 'Pria', 256, 184);
      ctx.translate(256, 286);
      ctx.scale(-s, 1);
      ctx.beginPath();
      ctx.moveTo(-141, 0);
      ctx.lineTo(131, 0);
      ctx.lineTo(78, -53);
      ctx.moveTo(131, 0);
      ctx.lineTo(78, 53);
      ctx.lineWidth = 15;
      ctx.strokeStyle = '#f5f2eb';
      ctx.stroke();
    });
    panel(group, new T.PlaneGeometry(.469, .352).translate(s < 0 ? 4.14 : 7.2, 1.69, s < 0 ? 1.185 : 1.521),
      new T.MeshStandardMaterial({map}));
  }
}

export function mushola() {
  const group = new T.Group();
  group.name = 'Mushola Informatika';
  // Local +Z is the entrance. Rotate it towards the sports court (-X).
  group.position.set(38.95, -.025, 17.6);
  group.rotation.y = -Math.PI / 2;
  const material = new T.MeshStandardMaterial({vertexColors: true, roughness: .68});
  const solid = new Parts(material);
  const details = new Parts(new T.MeshStandardMaterial({vertexColors: true, roughness: .65, side: T.DoubleSide}));
  roof(group, details);
  steps(group, solid, details);
  facade(group, solid, details);
  interior(group, solid, details);
  washingArea(group, solid, details);
  for (const part of [solid, details]) {
    const {geometry, material} = part.build();
    panel(group, geometry, material, part === details);
  }
  return group;
}
