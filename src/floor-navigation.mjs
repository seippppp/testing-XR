// Walking surface height of each playable storey in the centered TC frame.
// Movement itself follows the model geometry (world-walk.js); routes live in building-map.mjs.
export const levels = [.21, 4.33, 8.46];
export function floorNumber(y) {
  return y>=(levels[1]+levels[2])/2 ? 3 : y>=(levels[0]+levels[1])/2 ? 2 : 1;
}
