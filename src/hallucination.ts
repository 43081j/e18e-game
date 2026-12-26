import type { Player } from './player.ts';
import { floor } from './room.ts';
import { wallHit } from './walls.ts';
import type { Wave } from './waves.ts';

const interval = 2;
const maxCopies = 2;
const separation = 32;
const minimumDistance = 36;

export function updateHallucination(
  wave: Wave,
  player: Player,
  seconds: number,
  limit: number,
) {
  const { enemies } = wave;
  const source = enemies.find((enemy) => enemy.kind === 'hallucination');
  if (!source?.hallucination) return;
  const state = source.hallucination;
  state.age += seconds;
  if (state.age < state.nextCopy || enemies.length >= limit) return;
  state.nextCopy = state.age + interval;
  let copies = 0;
  for (const enemy of enemies) {
    if (enemy.kind === 'illusion') copies++;
  }
  if (copies >= maxCopies) return;

  // Split sideways across the line of pursuit, trying the opposite flank next.
  const heading = Math.atan2(player.y - source.y, player.x - source.x);
  for (const offset of [2, -2, 3, -3, 1, -1, 4, 0]) {
    const angle = heading + (offset * Math.PI) / 4;
    const dx = Math.round(Math.cos(angle) * separation);
    const dy = Math.round(Math.sin(angle) * separation);
    const x = source.x + dx;
    const y = source.y + dy;
    const padding = wave.routes.padding;
    if (
      x < floor.left + padding ||
      x > floor.right - padding ||
      y < floor.top + padding ||
      y > floor.bottom - padding ||
      Math.hypot(x - player.x, y - player.y) < minimumDistance ||
      wallHit(wave.routes.walls, source, dx, dy, padding) !== Infinity ||
      enemies.some(
        (other) =>
          Math.hypot(other.x - x, other.y - y) < other.radius + source.radius,
      )
    )
      continue;
    const copy = wave.spawnEnemy(x, y, 'illusion');
    copy.hallucination = state;
    return;
  }
}
