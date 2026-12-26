import type { Enemy } from '../enemy.ts';
import { drawSprite } from './draw.ts';
import { damageFlash } from './palette.ts';

const shell = [
  '......fffd......',
  '...fffddcdfff...',
  '.ffddccdcdddbb..',
  '.fddcccdccdbbb..',
  '.fcccdddddcccb..',
  '.fdddhhhhhhddb..',
  '.fccccchhccccb..',
  '.fd000000000db..',
  '.fd00ff00ff0db..',
  '.fc000f00f00cb..',
  '.fccvvvvvvvvcb..',
  '..dddccccdddb...',
  '...dd..cc..b....',
  '...d.......b....',
];
const star = [
  '...l...',
  '..lkl..',
  '.lkhkl.',
  'llhhhll',
  '.lkhkl.',
  '..lkl..',
  '...l...',
];

export function drawHallucination(ctx: CanvasRenderingContext2D, enemy: Enemy) {
  const original = enemy.kind === 'hallucination';
  const tick = Math.floor((enemy.hallucination?.age ?? 0) * 12);
  const x = Math.round(enemy.x);
  const y = Math.round(enemy.y) - Math.floor(enemy.stride / 4);
  ctx.save();
  ctx.globalAlpha = (original ? 0.9 : 0.55) - (tick % 5 === 2 ? 0.2 : 0);
  const tint = enemy.flash > 0 ? damageFlash : undefined;
  drawSprite(ctx, shell, x - 8, y - 8, tint);
  ctx.restore();
  if (original) drawSprite(ctx, star, x - 3, y - 16);
}
