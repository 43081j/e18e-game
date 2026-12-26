import { patchSize, type CveBoss } from '../bosses/cve.ts';
import type { Enemy } from '../enemy.ts';
import { drawSprite } from './draw.ts';
import { colors, damageFlash } from './palette.ts';

export const maliciousShell = [
  '........000.....',
  '...00000033000..',
  '..03iiij0iii330.',
  '.03iiiij0iiiii0.',
  '.0iiiiij0jjjii0.',
  '.0jjjjjj00000j0.',
  '.0ii000bb000ii0.',
  '.0j0000bb0000j0.',
  '.00hh00bb00hh00.',
  '.000ii0000ii000.',
  '.0j0000bb0000j0.',
  '.0jj0j0000j0jj0.',
  '..000000000000..',
];
export const infectedShell = maliciousShell.map((row) =>
  row.replaceAll('i', 'd').replaceAll('j', 'c').replaceAll('3', 'f'),
);

const shell = [
  '............000.......',
  '.....00000000ii000....',
  '...0033333ij0iiii300..',
  '..03iiiiiiij0iiiiii30.',
  '.03iiiiiiiij0jjjiiii0.',
  '.0jjjjjjjjjj000000jj0.',
  '.0iiiiii000hh00d0iii0.',
  '.0i0d00i0vv00vv000di0.',
  '.0ij00v000000000v00j0.',
  '.0i0v00000ff000000vi0.',
  '.0j00hh000ff0000hh0j0.',
  '.0j000ddi0ff0idd000j0.',
  '.0j0v00bb0000bb00v0j0.',
  '.0j00v0000ff0000v00j0.',
  '.0jj0cd00000000dc0jj0.',
  '.0j0d00vv0dd0vv00d0j0.',
  '..0jjj0d00cc00d0jjj0..',
  '...0000000000000000...',
];
const glitchRows = shell.map((row, i) => [row, shell[i + 1]]);
const legs = [
  '....000..........000..',
  '..00cc0..00..00..0cc00',
  '.0d000..0c0..0c0..000d0',
  '.00....0d0....0d0....00',
];

export function drawCve(
  ctx: CanvasRenderingContext2D,
  enemy: Enemy,
  boss: CveBoss,
) {
  const step = Math.floor(enemy.stride / 4);
  const tint = enemy.flash > 0 ? damageFlash : undefined;
  const frame = Math.floor(boss.age * 12);
  ctx.save();
  ctx.translate(Math.round(enemy.x), Math.round(enemy.y));
  ctx.fillStyle = '#10101988';
  ctx.fillRect(-20, 15, 40, 6);
  ctx.scale(2, 2);
  drawSprite(ctx, legs, -12, 6 + step, tint);
  const glitch = boss.windingUp || frame % 11 === 3;
  ctx.translate(0, -step);
  drawSprite(ctx, shell, -11, -11, tint, boss.shielded ? colors.f : colors.k);
  if (glitch) {
    const row = 4 + (frame % 10);
    const offset = frame % 2 ? 3 : -3;
    drawSprite(ctx, glitchRows[row], -11 + offset, row - 11, tint);
    ctx.fillStyle = colors.b;
    ctx.fillRect(-10 + offset, row - 10, 6, 1);
    ctx.fillStyle = colors.f;
    ctx.fillRect(6 - offset, row - 6, 5, 1);
  }
  if (boss.shielded) {
    ctx.fillStyle = frame % 5 === 4 ? colors.c : colors.f;
    for (let side = 0; side < 4; side++) {
      ctx.fillRect(-8, -13, 16, 1);
      for (let i = 0; i < 5; i++) ctx.fillRect(8 + i, -12 + i, 1, 1);
      ctx.rotate(Math.PI / 2);
    }
  }
  ctx.restore();
}

export function drawCorruption(ctx: CanvasRenderingContext2D, boss: CveBoss) {
  for (const patch of boss.patches) {
    const x = patch.x - patchSize / 2;
    const y = patch.y - patchSize / 2;
    const active = patch.age >= 0;
    ctx.fillStyle = active ? colors.j + '88' : colors.c + '44';
    ctx.fillRect(x, y, patchSize, patchSize);
    ctx.fillStyle = active ? colors.i : colors.d;
    const length = active ? 4 : 2;
    for (let i = 0; i < patchSize; i += 4) {
      for (const edge of [0, patchSize - 1]) {
        ctx.fillRect(x + i, y + edge, length, 1);
        ctx.fillRect(x + edge, y + i, 1, length);
      }
    }
    if (!active) {
      ctx.fillRect(patch.x - 1, y + 4, 2, 6);
      ctx.fillRect(patch.x - 1, y + 11, 2, 2);
      continue;
    }
    const frame = Math.floor(patch.age * 8);
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 3 ? colors.j : colors.b;
      ctx.fillRect(
        x + 2 + ((i * 17 + frame * 7) % 35),
        y + 2 + ((i * 7 + frame * 3) % 39),
        2 + (i % 5),
        2,
      );
    }
  }
}
