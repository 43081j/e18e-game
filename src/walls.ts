interface Point {
  x: number;
  y: number;
}

export interface Wall {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const clearance = 8;
export const noWalls: readonly Wall[] = [];

function partition(left: number, top: number, vertical = false): Wall {
  return {
    left,
    top,
    right: left + (vertical ? 16 : 48),
    bottom: top + (vertical ? 48 : 16),
  };
}

// Each pair leaves the centre and all six entrances open.
const layouts: readonly (readonly Wall[])[] = [
  [partition(96, 64), partition(240, 160)],
  [partition(80, 96, true), partition(288, 96, true)],
  [partition(96, 160), partition(240, 64)],
  [partition(144, 96, true), partition(224, 96, true)],
];

export function nextLayout(previous: readonly Wall[], player: Point) {
  const start = layouts.indexOf(previous) + 1;
  for (let i = 0; i < layouts.length; i++) {
    const walls = layouts[(start + i) % layouts.length];
    if (
      walls.every(
        (w) =>
          player.x <= w.left - clearance ||
          player.x >= w.right + clearance ||
          player.y <= w.top - clearance ||
          player.y >= w.bottom + clearance,
      )
    )
      return walls;
  }
  throw new Error('No clear wall layout');
}

// Fraction of a movement segment before it enters a wall. Travelling along
// an edge is allowed, so actors can slide or follow a wall around a corner.
export function wallHit(
  walls: readonly Wall[],
  start: Point,
  dx: number,
  dy: number,
  padding: number,
) {
  let hit = Infinity;
  for (const wall of walls) {
    const left = wall.left - padding - start.x;
    const right = wall.right + padding - start.x;
    const top = wall.top - padding - start.y;
    const bottom = wall.bottom + padding - start.y;
    if (!dx && (left >= 0 || right <= 0)) continue;
    if (!dy && (top >= 0 || bottom <= 0)) continue;
    const enter = Math.max(
      0,
      dx ? (dx > 0 ? left : right) / dx : 0,
      dy ? (dy > 0 ? top : bottom) / dy : 0,
    );
    const exit = Math.min(
      1,
      dx ? (dx > 0 ? right : left) / dx : 1,
      dy ? (dy > 0 ? bottom : top) / dy : 1,
    );
    if (enter < exit) hit = Math.min(hit, enter);
  }
  return hit;
}

export function slide(
  player: Point,
  x: number,
  y: number,
  walls: readonly Wall[],
) {
  const dx = x - player.x;
  const dy = y - player.y;
  player.x += dx * Math.min(1, wallHit(walls, player, dx, 0, clearance));
  player.y += dy * Math.min(1, wallHit(walls, player, 0, dy, clearance));
}

function clear(walls: readonly Wall[], a: Point, b: Point, padding: number) {
  return wallHit(walls, a, b.x - a.x, b.y - a.y, padding) === Infinity;
}

interface Corner extends Point {
  links: Corner[];
  distance: number;
  visited: boolean;
}

export function createRoutes(
  walls: readonly Wall[] = layouts[0],
  padding = clearance,
) {
  const corners: Corner[] = [];
  for (const w of walls) {
    for (const x of [w.left - padding, w.right + padding]) {
      for (const y of [w.top - padding, w.bottom + padding]) {
        corners.push({ x, y, links: [], distance: Infinity, visited: false });
      }
    }
  }
  for (const a of corners) {
    for (const b of corners) {
      if (a !== b && clear(walls, a, b, padding)) a.links.push(b);
    }
  }
  return {
    walls,
    corners,
    padding,
    goal: { x: NaN, y: NaN },
    playerX: NaN,
    playerY: NaN,
  };
}

export type Routes = ReturnType<typeof createRoutes>;

export function keepClear(
  goal: Point,
  walls: readonly Wall[],
  padding: number,
) {
  for (const w of walls) {
    if (
      goal.x <= w.left - padding ||
      goal.x >= w.right + padding ||
      goal.y <= w.top - padding ||
      goal.y >= w.bottom + padding
    )
      continue;
    if (goal.x < w.left) goal.x = w.left - padding;
    else if (goal.x > w.right) goal.x = w.right + padding;
    else if (goal.y < w.top) goal.y = w.top - padding;
    else goal.y = w.bottom + padding;
  }
}

// Find distances from the player to the eight corners once for all enemies.
export function updateRoutes(routes: Routes, player: Point) {
  if (player.x === routes.playerX && player.y === routes.playerY) return;
  routes.playerX = player.x;
  routes.playerY = player.y;
  const { walls, corners, goal, padding } = routes;
  goal.x = player.x;
  goal.y = player.y;
  // The player can hug a wall more closely than a large enemy can.
  if (padding > clearance) keepClear(goal, walls, padding);
  for (const c of corners) {
    c.visited = false;
    c.distance = clear(walls, c, goal, padding)
      ? Math.hypot(c.x - goal.x, c.y - goal.y)
      : Infinity;
  }
  for (let i = 0; i < corners.length; i++) {
    let next: Corner | undefined;
    for (const c of corners) {
      if (!c.visited && (!next || c.distance < next.distance)) next = c;
    }
    if (!next) break;
    next.visited = true;
    for (const c of next.links) {
      if (!c.visited)
        c.distance = Math.min(
          c.distance,
          next.distance + Math.hypot(next.x - c.x, next.y - c.y),
        );
    }
  }
}

const wider = new WeakMap<Routes, Map<number, Routes>>();

export function widerRoutes(routes: Routes, radius: number, player: Point) {
  let graphs = wider.get(routes);
  if (!graphs) {
    graphs = new Map();
    wider.set(routes, graphs);
  }
  let graph = graphs.get(radius);
  if (!graph) {
    graph = createRoutes(routes.walls, radius);
    graphs.set(radius, graph);
  }
  updateRoutes(graph, player);
  return graph;
}

export function waypoint(
  { walls, corners, padding, goal }: Routes,
  enemy: Point,
  player: Point,
) {
  if (clear(walls, enemy, player, padding)) return player;
  if (padding > clearance && clear(walls, enemy, goal, padding)) return goal;
  let best = Infinity;
  let target = enemy;
  for (const c of corners) {
    const distance = Math.hypot(enemy.x - c.x, enemy.y - c.y);
    if (
      distance &&
      distance + c.distance < best &&
      clear(walls, enemy, c, padding)
    ) {
      best = distance + c.distance;
      target = c;
    }
  }
  return target;
}
