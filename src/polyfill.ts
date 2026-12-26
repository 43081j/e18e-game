import type { Enemy } from './enemy.ts';
import { waypoint, widerRoutes } from './walls.ts';
import type { Wave } from './waves.ts';

const speed = 50;
const repair = 4;

function nearestWounded(patch: Enemy, enemies: Enemy[]) {
  let best: Enemy | undefined;
  let nearest = Infinity;
  for (const enemy of enemies) {
    if (enemy.kind === 'polyfill' || enemy.health >= enemy.maxHealth) continue;
    const distance = Math.hypot(enemy.x - patch.x, enemy.y - patch.y);
    if (distance < nearest) {
      nearest = distance;
      best = enemy;
    }
  }
  return best;
}

export function updatePolyfills(wave: Wave, seconds: number, node?: Enemy) {
  const { enemies, routes, enemySpeed } = wave;
  for (let i = enemies.length - 1; i >= 0; i--) {
    const patch = enemies[i];
    if (patch.kind !== 'polyfill') continue;
    const target = node ?? nearestWounded(patch, enemies);
    if (!target?.health) {
      enemies.splice(i, 1);
      continue;
    }
    // Use a separate route graph so a repair never redirects pursuit of the player.
    const point = routes.walls.length
      ? waypoint(widerRoutes(routes, patch.radius, target), patch, target)
      : target;
    const dx = point.x - patch.x;
    const dy = point.y - patch.y;
    const distance = Math.hypot(dx, dy);
    const travel = speed * enemySpeed * seconds;
    if (point === target && distance <= target.radius + patch.radius + travel) {
      target.health = Math.min(target.maxHealth, target.health + repair);
      target.healed = 0.45;
      enemies.splice(i, 1);
      continue;
    }
    if (!distance) continue;
    const fraction = Math.min(1, travel / distance);
    patch.x += dx * fraction;
    patch.y += dy * fraction;
    patch.stride += seconds;
  }
}
