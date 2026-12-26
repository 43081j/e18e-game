import { revivalTime } from '../dual-package.ts';
import type { Enemy } from '../enemy.ts';
import { colors } from './palette.ts';
import { legs as packageLegs } from './dependency.ts';

const body = [
  '......0000......',
  '...000ffff000...',
  '..0fffo00offf0..',
  '.0ffooo00oooff0.',
  '.0ooooohhooooo0.',
  '.0ppppp99ppppp0.',
  '.0f0000000000f0.',
  '.0o0000000000o0.',
  '.0o0000000000o0.',
  '.0o0000000000o0.',
  '.0o0000000000o0.',
  '.0o0000000000o0.',
  '.0ppoooooooopp0.',
  '..000000000000..',
];
function shell(letter: string[]) {
  const rows = body.slice();
  for (const [i, pixels] of letter.entries())
    rows[7 + i] = rows[7 + i].slice(0, 6) + pixels + rows[7 + i].slice(10);
  return rows;
}
function legs(light: string, dark: string) {
  return packageLegs.map((pose) =>
    pose.map((row) => row.replaceAll('i', light).replaceAll('j', dark)),
  );
}
export const esm = {
  shell: shell(['ffff', 'f000', 'fff0', 'f000', 'ffff']),
  legs: legs('o', 'p'),
};
export const commonJS = {
  shell: shell(['0fff', 'f000', 'f000', 'f000', '0fff']).map((row) =>
    row.replaceAll('f', 'm').replaceAll('o', 'n').replaceAll('p', '6'),
  ),
  legs: legs('n', '6'),
};

export function drawDualLinks(
  ctx: CanvasRenderingContext2D,
  enemies: readonly Enemy[],
) {
  for (const enemy of enemies) {
    if (!enemy.dual) continue;
    const { other, remaining } = enemy.dual;
    if (!other.health) {
      const x = Math.round(enemy.x) - 10;
      const y = Math.round(enemy.y) - 17;
      ctx.fillStyle = colors['0'];
      ctx.fillRect(x, y, 20, 5);
      ctx.fillStyle =
        remaining < 1 ? colors.i : other.kind === 'esm' ? colors.f : colors.m;
      ctx.fillRect(x + 1, y + 1, Math.ceil((18 * remaining) / revivalTime), 3);
      continue;
    }
    if (enemy.kind !== 'esm') continue;
    const dx = other.x - enemy.x;
    const dy = other.y - enemy.y;
    const steps = Math.ceil(Math.hypot(dx, dy) / 7);
    for (let i = 1; i < steps; i++) {
      ctx.fillStyle = i % 2 ? colors.f : colors.m;
      ctx.fillRect(
        Math.round(enemy.x + (dx * i) / steps) - 1,
        Math.round(enemy.y + (dy * i) / steps) - 1,
        2,
        2,
      );
    }
  }
}
