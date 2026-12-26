import { campaignStage } from './campaign.ts';
import type { Enemy } from './enemy.ts';
import { maxHealth, type Player } from './player.ts';
import { drawSprite } from './sprites/draw.ts';

const dropChance = 0.05;
const lifetime = 8;
const blinkTime = 2;
const pickupDistance = 12;

export interface Heart {
  x: number;
  y: number;
  remaining: number;
}

export function dropHearts(
  hearts: Heart[],
  defeated: readonly Enemy[],
  player: Player,
) {
  if (player.health >= maxHealth) return;
  for (const enemy of defeated) {
    if (!enemy.boss && Math.random() < dropChance)
      hearts.push({ x: enemy.x, y: enemy.y, remaining: lifetime });
  }
}

export function updateHearts(hearts: Heart[], player: Player, seconds: number) {
  for (let i = hearts.length - 1; i >= 0; i--) {
    const heart = hearts[i];
    heart.remaining -= seconds;
    if (heart.remaining <= 0) {
      hearts.splice(i, 1);
    } else if (
      player.health < maxHealth &&
      Math.hypot(player.x - heart.x, player.y - heart.y) <= pickupDistance
    ) {
      player.health++;
      hearts.splice(i, 1);
    }
  }
}

export function collectHearts(hearts: Heart[], player: Player, wave: number) {
  const bonus = campaignStage(wave).boss ? 1 : 0;
  player.health = Math.min(maxHealth, player.health + hearts.length + bonus);
  hearts.length = 0;
}

const sprite = [
  '..000.000..',
  '.0iii0iii0.',
  '0ihhiiiiii0',
  '0ihiiiiiij0',
  '0iiiiiiiij0',
  '.0iiiiiij0.',
  '..0iiiij0..',
  '...0iij0...',
  '....0j0....',
  '.....0.....',
];

export function drawHearts(
  ctx: CanvasRenderingContext2D,
  hearts: readonly Heart[],
) {
  for (const heart of hearts) {
    if (heart.remaining <= blinkTime && Math.floor(heart.remaining * 8) % 2)
      continue;
    const x = Math.round(heart.x);
    const y = Math.round(heart.y);
    const lift = Math.round(Math.sin(heart.remaining * 2 * Math.PI));
    ctx.fillStyle = '#10101988';
    ctx.fillRect(x - 4, y + 4, 9, 2);
    drawSprite(ctx, sprite, x - 5, y - 7 - lift);
  }
}
