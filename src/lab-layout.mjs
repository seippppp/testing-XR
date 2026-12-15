// World coordinates in TC. The standalone floor export has its own origin.
export const labFloor = 8.4553;
export const floor3Offset = [-.00485, -7.2828, .05405];
export const stations = [];
export const displays = [];

const yawFor = {'-Z': 0, '+Z': Math.PI, '-X': Math.PI / 2, '+X': -Math.PI / 2};
const pitch = 1.14;

// Local -Z points from the chair to the monitor. A station occupies
// 1.12 m along the wall and 1.24 m including the chair and its backrest.
function bank(room, front, fixed, first, count, style = 'lab') {
  const alongX = front.endsWith('X');
  for (let i = 0; i < count; i++) {
    const across = first + pitch * i;
    stations.push({
      room, style, yaw: yawFor[front],
      x: alongX ? fixed : across, z: alongX ? across : fixed,
      halfX: alongX ? .62 : .56, halfZ: alongX ? .56 : .62
    });
  }
}

// LP doors are along the long corridor wall. The two banks face the
// solid west wall. Keep a central aisle and another along the door side.
for (const [room, sign] of [['LP_1', 1], ['LP_2', -1]]) {
  for (const x of [-8.90, -6.81, -4.72, -2.63, -.54, 1.55]) {
    bank(room, '-X', x, sign * 32.58 - .57, 2, 'lp');
    bank(room, '-X', x, sign * 36.52 - pitch, 3, 'lp');
  }
  displays.push({room, x: -12.94, z: sign * 34.38, yaw: Math.PI / 2, halfX: .065, halfZ: 1.47});
}

// Wall runs stop before door recesses, glass partitions and the internal
// office entrances. Corners are left open so adjacent chairs can pull back.
bank('RPL', '-X', 26.02, 31.14, 6);
bank('RPL', '+X', 32.09, 32.42, 5);
bank('RPL', '+Z', 38.51, 27.34, 4);

bank('KBJ', '-X', 18.39, 32.32, 5);
bank('KBJ', '+X', 24.42, 33.57, 4);
bank('KBJ', '+Z', 38.49, 19.69, 4);

bank('KCV', '-X', 10.73, 30.91, 3);
bank('KCV', '+Z', 35.15, 11.32, 3);
bank('KCV', '+X', 16.73, 32.27, 2);

bank('ALPRO', '-X', 10.53, -34.71, 4);
bank('ALPRO', '+Z', -30.14, 12.15, 1);
bank('ALPRO', '+X', 16.64, -34.82, 3);

// PKT narrows behind the partition. Keep the passage by the internal
// door clear instead of putting two rows opposite each other there.
bank('PKT', '+X', 32.03, -36.32, 4);
bank('PKT', '-X', 27.46, -32.30, 2);
bank('PKT', '-Z', -38.57, 31.28, 1);

// MCI has two narrow bays behind the offices and no training spawn.
for (const x of [18.28, 22.16]) {
  bank('MCI', '-X', x, -37.93, 3);
  bank('MCI', '-Z', -38.59, x + 1.83, 1);
}

bank('GIGA', '-Z', -14.59, -28.62, 3);
bank('GIGA', '+Z', -8.54, -27.40, 4);
bank('GIGA', '+X', -23.23, -10.25, 1);

// The west window wall in NETICS is split by a projecting column.
bank('NETICS', '-X', -31.68, -5.40, 4);
bank('NETICS', '-X', -31.68, 1.25, 1);
bank('NETICS', '-Z', -6.89, -30.29, 6);
bank('NETICS', '+X', -23.23, -5.52, 4);

bank('Lab_Pascasarjana', '-Z', 8.47, -30.32, 6);
bank('Lab_Pascasarjana', '+Z', 14.51, -30.32, 4);
bank('Lab_Pascasarjana', '-X', -31.69, 9.95, 4);
bank('Lab_Pascasarjana', '+X', -23.25, 9.95, 1);
