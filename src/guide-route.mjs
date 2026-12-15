import {levels} from './floor-navigation.mjs';
import {IF104_DOOR} from './building-map.mjs';

// Waypoint graph for Nara's floor guide. The waypoints reuse the authored
// prototype routes (classroom aisle, PATH corridors and the west staircase in
// floor-navigation.mjs). They are training routes, not approved evacuation routes.
const nodes = new Map();
const edges = new Map();
const id = p => [p.x, p.y, p.z].map(n => n.toFixed(2)).join(',');
function route(points) {
  for (let i = 0; i < points.length; i++) {
    const p = points[i], key = id(p);
    if (!nodes.has(key)) { nodes.set(key, {...p, key}); edges.set(key, []); }
    if (i > 0) {
      const a = nodes.get(id(points[i-1])), b = nodes.get(key);
      const length = Math.hypot(b.x-a.x, b.y-a.y, b.z-a.z);
      edges.get(a.key).push({to: b.key, length});
      edges.get(b.key).push({to: a.key, length});
    }
  }
}
const at = (x, z, y = levels[0]) => ({x, y, z});

// Floor 1: classroom IF 104, the corridor past the door and the alternate route.
export const GOALS = {apar: at(8.65, 31.3), fire: at(11.7, 27), assembly: at(28, -21)};
route([at(IF104_DOOR.x, 37.4), at(IF104_DOOR.x, 31.3), GOALS.apar]);
route([at(IF104_DOOR.x, 31.3), at(IF104_DOOR.x, IF104_DOOR.z), at(IF104_DOOR.x, 27), GOALS.fire]);
route([at(IF104_DOOR.x, 27), at(-20.5, 27), at(-20.5, 16.8), at(-20.5, -26.5), at(28, -26.5), GOALS.assembly]);
// Upper corridors and the two flights of the west staircase.
for (const [i, y] of levels.entries()) {
  const p = (x, z, h = y) => at(x, z, h);
  if (i > 0) route([p(27, 27), p(-8, 27), p(-20.5, 27), p(-20.5, 19.5), p(-20.5, 16.8), p(-20.5, -27.5), p(27, -27.5)]);
  if (i < 2) {
    const top = levels[i+1], mid = (y + top) / 2;
    route([p(-20.5, 16.8), p(-24, 16.8), p(-25.3, 16.8), p(-30.8, 16.8, mid), p(-31.45, 16.8, mid),
      p(-31.45, 19.5, mid), p(-30.8, 19.5, mid), p(-25.3, 19.5, top), p(-24, 19.5, top), p(-20.5, 19.5, top)]);
  }
  if (i === 1) route([p(-24, 16.8), p(-24, 19.5)]);
}

// Nearest point on any guide edge. Height differences weigh more so a player
// on one storey never snaps to the corridor directly above or below.
function project(p) {
  let best = null;
  for (const [key, list] of edges) for (const {to} of list) {
    if (key > to) continue;
    const a = nodes.get(key), b = nodes.get(to), dx = b.x-a.x, dz = b.z-a.z;
    const t = Math.max(0, Math.min(1, ((p.x-a.x)*dx + (p.z-a.z)*dz) / (dx*dx + dz*dz || 1)));
    const q = {x: a.x + t*dx, y: a.y + t*(b.y-a.y), z: a.z + t*dz};
    const d = Math.hypot(p.x-q.x, (p.y-q.y)*3, p.z-q.z);
    if (!best || d < best.d) best = {d, q, a, b};
  }
  return best;
}

function distancesTo(goalKey) {
  const dist = new Map([[goalKey, 0]]), next = new Map(), open = new Set([goalKey]);
  while (open.size) {
    let current = null;
    for (const key of open) if (current === null || dist.get(key) < dist.get(current)) current = key;
    open.delete(current);
    for (const {to, length} of edges.get(current)) {
      const d = dist.get(current) + length;
      if (d < (dist.get(to) ?? Infinity)) { dist.set(to, d); next.set(to, current); open.add(to); }
    }
  }
  return {dist, next};
}

// Polyline from the player's nearest guide point to the named goal.
export function guideRoute(player, goal) {
  const target = GOALS[goal];
  if (!target) return [];
  const start = project(player);
  const {dist, next} = distancesTo(id(target));
  const via = [start.a, start.b].map(n => ({n, d: Math.hypot(n.x-start.q.x, n.y-start.q.y, n.z-start.q.z) + (dist.get(n.key) ?? Infinity)}))
    .sort((u, v) => u.d - v.d)[0].n;
  const points = [start.q];
  for (let key = via.key; key; key = next.get(key)) {
    const n = nodes.get(key), last = points[points.length-1];
    if (Math.hypot(n.x-last.x, n.y-last.y, n.z-last.z) > .01) points.push({x: n.x, y: n.y, z: n.z});
  }
  return points;
}
