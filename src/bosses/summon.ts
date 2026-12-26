import type { Enemy } from '../enemy.ts';
import type { Player } from '../player.ts';
import { floor } from '../room.ts';
import type { Wave } from '../waves.ts';

const maxSummons = 4;
// Eject packages on the far side first so they cannot land on the player.
export function summonPackage(
  leader: Enemy,
  wave: Wave,
  player: Player,
  kind: 'dependency' | 'microdependency' | 'malicious',
) {
  if (wave.enemies.length > maxSummons) return false;
  const away = Math.atan2(leader.y - player.y, leader.x - player.x);
  const distance = leader.radius + 14;
  for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
    const angle = away + (turn * Math.PI) / 4;
    const x = leader.x + Math.cos(angle) * distance;
    const y = leader.y + Math.sin(angle) * distance;
    if (
      x < floor.left + 8 ||
      x > floor.right - 8 ||
      y < floor.top + 8 ||
      y > floor.bottom - 8
    )
      continue;
    if (Math.hypot(x - player.x, y - player.y) < 34) continue;
    if (wave.enemies.some((enemy) => Math.hypot(x - enemy.x, y - enemy.y) < 16))
      continue;
    wave.spawnEnemy(x, y, kind);
    return true;
  }
  return false;
}
