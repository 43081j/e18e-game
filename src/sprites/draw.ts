import { colors } from './palette.ts';

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  pose: string[],
  left: number,
  top: number,
  tint?: string,
) {
  for (let py = 0; py < pose.length; py++) {
    const row = pose[py];
    for (let px = 0; px < row.length; px++) {
      const pixel = row[px];
      if (pixel === '.') continue;
      ctx.fillStyle = tint ?? colors[pixel];
      ctx.fillRect(left + px, top + py, 1, 1);
    }
  }
}
