// In TC coordinates the desk centre is the origin. Local +Z points
// from the lecturer to the visitors and out towards the corridor.
export const officeFloor = 4.3286;
export const floor2Offset = [-.1903, -3.1561, .012];
export const offices = [];

// Shift the desk away from the door jamb so the player can walk along
// the side of the desk. The four double-width rooms share one entrance.
function row(z, yaw, positions) {
  for (const [number, ...centres] of positions) {
    const room = 'IF_' + number;
    for (const x of centres) offices.push({room, x, z, yaw});
  }
}

row(37.59, Math.PI, [
  [201, 31.47], [203, 26.90], [205, 23.78], [207, 19.21],
  [209, 16.08], [211, 11.51], [213, 8.39], [215, 4.58],
  ['217A', -3.58, -.55], ['217B', -11.29, -8.28]
]);
row(31.07, 0, [
  [202, 27.66], [204, 22.97], [206, 19.95], [208, 15.27],
  [210, 12.23], [212, 7.56], [214, 4.55], [216, -.14]
]);
row(-31.09, Math.PI, [
  [222, -.18], [224, 3.98, 7.16], [226, 12.17], [228, 15.22],
  [230, 19.85], [232, 22.90], [234, 26.77]
]);
row(-37.62, 0, [
  [223, -3.45, .99], [225, 8.23], [227, 11.35], [229, 15.94],
  [231, 19.04], [233, 23.63], [235, 26.71], [237, 31.30]
]);
// IF 218 opens sideways. The glazed cubicle has no room number in TC.
offices.push({room: 'IF_218', x: -3.6, z: 31.99, yaw: -Math.PI / 2});
offices.push({room: 'Ruang_Sebelah_225', x: 4.47, z: -37.62, yaw: 0});

export const guestX = [-.32, .32];
export const guestZ = .706, lecturerZ = -.708;

// Separate footprints leave the corners beside the chairs walkable.
export const officeColliders = offices.flatMap(({room, x, z, yaw}) => {
  const c = Math.round(Math.cos(yaw)), s = Math.round(Math.sin(yaw));
  function footprint(dx, dz, width, depth) {
    return {
      room, x: x + c * dx + s * dz, z: z + c * dz - s * dx,
      halfX: (s ? depth : width) / 2, halfZ: (s ? width : depth) / 2
    };
  }
  return [
    footprint(0, 0, 1.7, .79),
    footprint(0, lecturerZ, .72, .75),
    ...guestX.map(dx => footprint(dx, guestZ, .49, .6))
  ];
});
