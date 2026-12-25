import type { Enemy } from '../enemy.ts';
import { windup, type FolderBoss } from '../bosses/node-modules.ts';
import { floor } from '../room.ts';
import { drawSprite } from './draw.ts';
import { colors, damageFlash } from './palette.ts';
import { shell } from './dependency.ts';

const face = [
  '00....................00',
  '0000................0000',
  '000000............000000',
  '.0ii0000........0000ii0.',
  '.0iihh000......000hhii0.',
  '..0ikkk00......00kkki0..',
  '..0000000......0000000..',
  '........................',
  '....0000000000000000....',
  '....0hh0000000000hh0....',
  '.....0h0000000000h0.....',
  '......000000000000......',
];

export function drawFolder(
  ctx: CanvasRenderingContext2D,
  enemy: Enemy,
  boss: FolderBoss,
) {
  const r = enemy.radius;
  const step = Math.floor(enemy.stride / 4);
  const lift = boss.windingUp ? 5 : step;
  const tint = enemy.flash > 0 ? damageFlash : undefined;
  ctx.save();
  ctx.translate(Math.round(enemy.x), Math.round(enemy.y));
  ctx.fillStyle = '#10101988';
  ctx.fillRect(-r - 2, r - 8, 2 * r + 4, 7);
  if (boss.windingUp)
    ctx.translate(Math.round(Math.sin(boss.slam * 60) * 2), 0);
  function box(x: number, y: number, w: number, h: number, key: string) {
    ctx.fillStyle = tint ?? colors[key];
    ctx.fillRect(x, y, w, h);
  }
  for (const side of [-1, 1]) {
    const x = side * (r - 9) - 5;
    const foot = r - 13 + (side === 1 ? step : 1 - step) * 2;
    box(x, foot, 10, 10, '0');
    box(x + 2, foot + 4, 6, 4, '6');
    box(x + 2, foot + 6, 6, 2, '7');
  }
  ctx.translate(0, -lift);
  // Raised tab, back cover and the packages spilling over its rim.
  box(-r, -r - 3, r, 14, '0');
  box(-r + 2, -r - 1, r - 4, 10, '8');
  box(-r - 2, -r + 9, 2 * r + 4, 2 * r - 17, '0');
  box(-r, -r + 11, 2 * r, 2 * r - 21, '6');
  for (let i = 0; i < 4 - boss.stage; i++) {
    const x = (2 * i - (3 - boss.stage)) * 6;
    drawSprite(ctx, shell, x - 8, -r + 1 + (i % 2) * 4 - boss.stage, tint);
  }
  const bottom = r - 7;
  const top = Math.min(5 - Math.floor(r / 2), bottom - 19);
  // Narrow the flap towards its base, keeping the face clear at every size.
  for (let y = top; y < bottom; y++) {
    const half = r + 4 - 2 * Math.floor((3 * (y - top)) / (bottom - top));
    box(-half, y, 2 * half, 1, '0');
    if (y >= top + 2 && y < bottom - 2) box(2 - half, y, 2 * half - 4, 1, '7');
  }
  box(-r - 2, top + 2, 2 * r + 4, 2, '8');
  box(-r + 2, bottom - 5, 2 * r - 4, 3, '6');
  box(-r + 3, top + 5, 2, 4, '8');
  box(-r + 6, top + 5, 3, 2, '8');
  drawSprite(ctx, face, -12, top + 4, tint);
  if (boss.windingUp) {
    box(-2, -r - 6, 4, 3, 'i');
    box(-2, -r - 14, 4, 7, 'k');
  }
  ctx.restore();
}

export function drawShockwave(
  ctx: CanvasRenderingContext2D,
  folder: Enemy,
  boss: FolderBoss,
) {
  const ring = boss.ring;
  if (!ring && !boss.windingUp) return;
  const { x, y } = ring ?? folder;
  const radius = ring
    ? ring.radius
    : folder.radius + 5 + Math.round((12 * boss.slam) / windup);
  ctx.save();
  ctx.beginPath();
  ctx.rect(
    floor.left,
    floor.top,
    floor.right - floor.left,
    floor.bottom - floor.top,
  );
  ctx.clip();
  const step = (ring ? 2 : 6) / radius;
  for (let angle = 0; angle < 2 * Math.PI; angle += step) {
    const px = Math.round(x + Math.cos(angle) * radius);
    const py = Math.round(y + Math.sin(angle) * radius);
    ctx.fillStyle = colors.j;
    ctx.fillRect(px - 2, py - 2, 5, 5);
    ctx.fillStyle = ring ? colors.m : colors.i;
    ctx.fillRect(px - 1, py - 1, 3, 3);
    ctx.fillStyle = colors.k;
    ctx.fillRect(px, py, 1, 1);
  }
  ctx.restore();
}
