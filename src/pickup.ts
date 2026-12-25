import type { Player } from './player.ts';
import { floor } from './room.ts';
import { drawSprite } from './sprites/draw.ts';
import { colors } from './sprites/palette.ts';
import { wallHit } from './walls.ts';
import type { Wave } from './waves.ts';

type Point = { x: number; y: number };
export interface PickupDefinition {
  firstWave: number;
  chance: number;
  lifetime: number;
  sprite: string[];
  onCollect(wave: Wave, position: Point, player: Player): void;
}

interface Pickup extends Point {
  definition: PickupDefinition;
  phase: 'waiting' | 'sparkle' | 'pickup';
  time: number;
  delay: number;
}

export function rollPickup(
  wave: number,
  definition: PickupDefinition,
): Pickup | undefined {
  if (wave < definition.firstWave || Math.random() >= definition.chance)
    return undefined;
  return {
    definition,
    phase: 'waiting',
    time: 0,
    delay: 0.6 + Math.random() * 2,
    x: 0,
    y: 0,
  };
}

function placePickup(item: Pickup, wave: Wave, player: Player) {
  const columns = 10;
  const slots = columns * 5;
  const start = Math.floor(Math.random() * slots);
  for (let i = 0; i < slots; i++) {
    const slot = (start + i) % slots;
    const x = floor.left + 32 + (slot % columns) * 32;
    const y = floor.top + 24 + Math.floor(slot / columns) * 32;
    if (Math.hypot(player.x - x, player.y - y) < 65) continue;
    if (wallHit(wave.routes.walls, { x, y }, 0, 0, 16) !== Infinity) continue;
    if (wave.enemies.some((enemy) => Math.hypot(enemy.x - x, enemy.y - y) < 22))
      continue;
    item.x = x;
    item.y = y;
    return true;
  }
  return false;
}

export function updatePickup(wave: Wave, player: Player, seconds: number) {
  const item = wave.pickup;
  if (!item) return;
  if (wave.cleared) {
    wave.pickup = undefined;
    return;
  }
  item.time += seconds;
  switch (item.phase) {
    case 'waiting':
      if (
        item.time >= item.delay &&
        wave.enemies.length &&
        placePickup(item, wave, player)
      ) {
        item.phase = 'sparkle';
        item.time = 0;
      }
      break;
    case 'sparkle':
      if (item.time >= 0.36) {
        item.phase = 'pickup';
        item.time = 0;
      }
      break;
    case 'pickup':
      if (item.time >= item.definition.lifetime) wave.pickup = undefined;
      else if (Math.hypot(item.x - player.x, item.y - player.y) <= 12) {
        wave.pickup = undefined;
        item.definition.onCollect(wave, { x: item.x, y: item.y }, player);
      }
  }
}

export function drawPickup(
  ctx: CanvasRenderingContext2D,
  item: Pickup | undefined,
) {
  if (!item || item.phase === 'waiting') return;
  const { phase, time, x, y } = item;
  if (
    phase === 'pickup' &&
    (time < item.definition.lifetime - 2 || Math.floor(time * 8) % 2 === 0)
  ) {
    ctx.fillStyle = '#10101988';
    const { sprite } = item.definition;
    const halfWidth = Math.floor(sprite[0].length / 2);
    ctx.fillRect(x - halfWidth, y + 5, halfWidth * 2, 2);
    drawSprite(
      ctx,
      sprite,
      x - halfWidth,
      y - Math.floor(sprite.length / 2) - 2 + Math.round(Math.sin(time * 5)),
    );
  }
  ctx.fillStyle = colors.k;
  for (let i = 0; i < 3; i++) {
    const angle = time * 3 + (i * Math.PI * 2) / 3;
    const radius = phase === 'sparkle' ? 16 - time * 30 : 10;
    const px = x + Math.round(Math.cos(angle) * radius);
    const py = y - 2 + Math.round(Math.sin(angle) * radius);
    ctx.fillRect(px - 1, py, 3, 1);
    ctx.fillRect(px, py - 1, 1, 3);
  }
}
