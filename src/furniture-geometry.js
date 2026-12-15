const T = AFRAME.THREE;

// Combine each material of a prototype once, then instance it per classroom.
// This keeps small parts such as the seat slats out of the render loop.
export class Parts {
  constructor(material) {
    this.material = material;
    this.positions = [];
    this.normals = [];
    this.colors = [];
    this.uv = [];
  }
  add(geometry, tint, grain = 'x') {
    const {position, normal} = geometry.attributes;
    const offset = (this.positions.length * .0137) % 1;
    const color = typeof tint === 'number' ? new T.Color(tint) : tint;
    for (let i = 0; i < (geometry.index?.count ?? position.count); i++) {
      const j = geometry.index ? geometry.index.getX(i) : i;
      const x = position.getX(j), y = position.getY(j), z = position.getZ(j);
      const nx = normal.getX(j), ny = normal.getY(j), nz = normal.getZ(j);
      this.positions.push(x, y, z);
      this.normals.push(nx, ny, nz);
      // Darken the underside, lower shelf and feet where light is occluded.
      const ao = (.68 + .32 * Math.min(1, y / .58)) * (1 + .28 * Math.min(ny, 0));
      this.colors.push(color.r * ao, color.g * ao, color.b * ao);
      // The grain in wood_table_001 runs along V.
      if (grain === 'y') this.uv.push(offset + (Math.abs(nx) > .5 ? z : x), y);
      else if (grain === 'z') this.uv.push(offset + (Math.abs(ny) > .5 ? x : y), z);
      else this.uv.push(offset + (Math.abs(ny) > .5 ? z : y), x);
    }
    geometry.dispose();
  }
  box(x, y, z, w, h, d, color) {
    this.add(new T.BoxGeometry(w, h, d).translate(x, y, z), color,
      h > w && h > d ? 'y' : d > w ? 'z' : 'x');
  }
  bar(a, b, width, color) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b);
    const middle = start.clone().lerp(end, .5);
    const beam = new T.BoxGeometry(width, start.distanceTo(end), width);
    beam.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), end.sub(start).normalize()));
    this.add(beam.translate(...middle.toArray()), color, 'y');
  }
  build() {
    const geo = new T.BufferGeometry();
    for (const [attr, values, size] of [
      ['position', this.positions, 3], ['normal', this.normals, 3],
      ['uv', this.uv, 2], ['color', this.colors, 3]
    ]) geo.setAttribute(attr, new T.Float32BufferAttribute(values, size));
    return {geometry: geo, material: this.material};
  }
}

// Bevelled board from a plan view (X,Z). Round each corner by the
// specified distance along its adjacent edges, including inside corners.
export function board(points, thickness, bevel = .003) {
  const shape = new T.Shape();
  points.forEach(([x, z, radius = 0], i) => {
    const toward = j => {
      const [a, b] = points[(j + points.length) % points.length];
      const t = radius / Math.hypot(a - x, b - z);
      return [x + t * (a - x), -z - t * (b - z)];
    };
    const p = toward(i - 1);
    if (i === 0) shape.moveTo(...p);
    else shape.lineTo(...p);
    if (radius) shape.quadraticCurveTo(x, -z, ...toward(i + 1));
  });
  shape.closePath();
  return new T.ExtrudeGeometry(shape, {
    depth: thickness - 2 * bevel, bevelThickness: bevel, bevelSize: bevel,
    bevelEnabled: bevel > 0, bevelSegments: 1, curveSegments: 3
  }).rotateX(-Math.PI / 2).translate(0, bevel, 0);
}
