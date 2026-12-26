import {
  generatorHealth,
  generatorOffset,
  type FactoryBoss,
} from '../bosses/slop-factory.ts';
import type { Enemy } from '../enemy.ts';
import { blobs } from './ai-slop.ts';
import { shell } from './dependency.ts';
import { drawSprite } from './draw.ts';
import { colors, damageFlash } from './palette.ts';

const lock = [
  '....ffff....',
  '..ff....ff..',
  '..ff....ff..',
  '..ff....ff..',
  'ffffffffffff',
  'ffffffffffff',
  'fffff00fffff',
  'ffff0000ffff',
  'fffff00fffff',
  'fffff00fffff',
  'ffffffffffff',
];
const eye = [
  '......mmmm......',
  '....mmkiiimm....',
  '..mmkiiiiiijmm..',
  '.mkiijjjjjjiijm.',
  '.miij000000jiim.',
  'miij000hh000jiim',
  'miij00hh0000jiim',
  'miij00000000jiim',
  '.miij000000jiim.',
  '.mjiijjjjjjiijm.',
  '..mmjiiiiiijmm..',
  '....mmjjjjmm....',
  '......mmmm......',
];

export function drawFactory(
  ctx: CanvasRenderingContext2D,
  core: Enemy,
  boss: FactoryBoss,
) {
  ctx.save();
  ctx.translate(Math.round(core.x), Math.round(core.y));
  const frame = Math.floor(boss.age * 12);
  const hot = boss.windingUp;
  const light = boss.locked ? 'f' : hot ? 'k' : 'i';
  function box(x: number, y: number, w: number, h: number, key: string) {
    ctx.fillStyle = colors[key];
    ctx.fillRect(x, y, w, h);
  }
  // Feed pipes, exhaust stacks and animated belts.
  for (const side of [-1, 1]) {
    const left = side < 0;
    const unit = left ? boss.left : boss.right;
    const x = side * generatorOffset;
    const live = unit.health > 0;
    const accent = left ? 'm' : 'd';
    const pipe = left ? x : 0;
    box(pipe, -10, generatorOffset, 20, '0');
    for (const y of [-8, 3]) {
      box(pipe, y, generatorOffset, 6, 'e');
      box(pipe, y, generatorOffset, 2, 'g');
      if (live) box(side * (24 + (frame % 10)) - 1, y + 1, 2, 3, accent);
    }
    box(x - 21, 14, 42, 6, '0');
    if (!live) {
      box(x - 17, 8, 34, 8, 'e');
      for (let i = 0; i < 5; i++)
        box(x - 16 + i * 7, 6 - (i % 3) * 2, 5, 6, 'w');
      for (let i = 0; i < 3; i++) {
        const rise = (frame + i * 7) % 22;
        box(x - 10 + i * 8, 4 - rise, 3, 3, rise < 8 ? 'm' : 'e');
      }
      continue;
    }
    const stack = x + side * 12;
    box(stack - 5, -30, 10, 18, '0');
    box(stack - 3, -29, 6, 14, 'g');
    box(stack - 6, -32, 12, 5, '0');
    box(stack - 5, -31, 10, 2, 'x');
    for (let i = 0; i < 3; i++) {
      const rise = (frame + i * 5) % 14;
      box(
        stack - 2 + Math.round(Math.sin(rise) * 2),
        -34 - rise,
        4,
        3,
        rise < 6 ? accent : 'e',
      );
    }
    box(x - 20, -17, 40, 34, '0');
    box(x - 18, -15, 36, 29, 'e');
    box(x - 18, -15, 36, 2, 'x');
    box(x - 13, -12, 26, 21, '0');
    box(x - 11, -10, 22, 17, 'w');
    for (const edge of [-16, 14]) {
      for (let j = 0; j < 4; j++)
        box(x + edge, -9 + j * 5, 2, 3, (j + frame) % 4 === 0 ? 'h' : accent);
    }
    const bob = frame % 6 < 3 ? 0 : 1;
    if (left)
      drawSprite(
        ctx,
        shell,
        x - 8,
        -8 + bob,
        unit.flash ? damageFlash : undefined,
      );
    else
      drawSprite(
        ctx,
        blobs[0],
        x - 6,
        -8 + bob,
        unit.flash ? damageFlash : undefined,
      );
    box(x - 12, 8, 24, 17, '0');
    box(x - 10, 9, 20, 14, 'e');
    for (let j = 0; j < 3; j++)
      box(x - 10, 9 + ((frame + j * 5) % 14), 20, 2, 'g');
    box(x - 16, -23, 32, 5, '0');
    box(
      x - 15,
      -22,
      Math.ceil((30 * unit.health) / generatorHealth),
      3,
      accent,
    );
  }
  // Riveted central housing and striped safety rail.
  box(-20, -24, 40, 48, '0');
  box(-24, -19, 48, 39, '0');
  box(-18, -22, 36, 44, 'e');
  box(-22, -17, 44, 34, 'e');
  box(-18, -22, 36, 3, 'g');
  box(-18, -16, 36, 32, '0');
  box(-16, -14, 32, 28, boss.locked ? 'w' : hot ? 'j' : '1');
  for (const side of [-1, 1]) {
    box(side * 20 - 1, -13, 2, 26, light);
    box(side * 15 - 1, -21, 2, 2, 'x');
  }
  box(-16, 17, 32, 4, '0');
  for (let i = 0; i < 4; i++) {
    box(i * 8 - 13, 17, 4, 2, 'm');
    box(i * 8 - 15, 19, 4, 2, 'm');
  }
  ctx.scale(2, 2);
  if (boss.locked) drawSprite(ctx, lock, -6, -6);
  else drawSprite(ctx, eye, -8, -6, core.flash ? damageFlash : undefined);
  ctx.restore();
}
