// Metres in the complete TC model. A seat's local forward direction is -Z.
const sizes = {wood: [.56, .82], walnut: [.96, 1.16], maple: [.96, 1.16]};
const yawFor = {'-Z': 0, '+Z': Math.PI, '-X': Math.PI / 2, '+X': -Math.PI / 2};
export const seats = [];

// Row coordinates run along the viewing axis, columns across it. Rotate
// collision footprints with the furniture, including the attached tablet.
function rows(room, front, rowPositions, columns, style = 'wood') {
  const alongX = front.endsWith('X');
  const [width, depth] = sizes[style];
  for (const row of rowPositions) {
    for (const column of columns) {
      seats.push({
        room: 'IF_' + room, style, yaw: yawFor[front],
        x: alongX ? row : column, z: alongX ? column : row,
        halfX: (alongX ? depth : width) / 2, halfZ: (alongX ? width : depth) / 2
      });
    }
  }
}

// IF 104 retains the original layout and the aisle to the extinguisher.
rows(104, '-Z', [32.88, 34.16, 35.44, 36.72, 38],
  [.86, 3.10, 4.06, 5.02, 5.98, 6.94].map(offset => 2.22 + offset));

// Face the end wall nearest the entrance. The first row stops short of
// the door, with a cross-aisle between the two banks of seats.
const north = [31.36, 32.28, 33.20, 34.12, 35.38, 36.30, 37.22, 38.14];
const south = north.map(z => -z);
const west = [-24.09, -24.96, -25.83, -26.70, -27.99, -28.86, -29.73, -30.60];
for (const [room, front, wall, columns] of [
  [101, '+X', 33.00, north], [102, '-X', 17.61, north],
  [103, '+X', 17.62, north], [106, '+Z', 15.30, west],
  [108, '-Z', -15.41, west], [111, '+X', 17.46, south],
  [112, '-X', 17.46, south], [113, '+X', 32.85, south]
]) {
  const fromWall = distance => wall + (front.startsWith('+') ? -distance : distance);
  rows(room, front, [fromWall(3.22)], columns.slice(2));
  rows(room, front, [4.46, 5.70, 6.94].map(fromWall), columns);
}

// IF 105 faces the wall by its first door. Reserve the diagonal to the other.
rows(105, '+X', [-1.25, -2.74, -4.23, -5.72, -7.21, -8.70, -10.19, -11.68],
  [34.02, 34.81, 35.60, 36.52, 37.31, 38.10]);

// The partitions in IF 110 only leave space for two rows.
const narrow = [-32.36, -33.16, -33.96, -34.76, -35.72, -36.52, -37.32, -38.12];
rows(110, '+X', [-1.03], narrow.slice(1));
rows(110, '+X', [-2.43], narrow);

// IF 107 looks away from the doors, with a TV opposite each bank of desks.
export const screens = [-3.98, 3.98].map(z => ({x: -31.74, z, halfX: .37, halfZ: .94}));
const deskRows = [-25.02, -26.61, -28.20, -29.79];
rows(107, '-X', deskRows, [-6.57, -5.42, -4.27, -3.12], 'maple');
rows(107, '-X', deskRows, [3.12, 4.27, 5.42, 6.57], 'walnut');
rows(107, '-X', deskRows.slice(2), [-1.14, 0, 1.14], 'walnut');
export const if104Seats = seats.filter(seat => seat.room === 'IF_104');
