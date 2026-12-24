import { floor } from './room.ts';
import { colors } from './sprites/palette.ts';
import { pistolPose } from './sprites/pistol.ts';
import { back, front, profile } from './sprites/player.ts';

export function createPlayer() {
  return {
    x: (floor.left + floor.right) / 2,
    y: (floor.top + floor.bottom) / 2,
    facing: { x: 0, y: 1 },
    stride: 0,
  };
}

export type Player = ReturnType<typeof createPlayer>;
const speed = 80;

export function movePlayer(
  player: Player,
  keys: ReadonlySet<string>,
  seconds: number,
) {
  const dx =
    Number(keys.has('KeyD') || keys.has('ArrowRight')) -
    Number(keys.has('KeyA') || keys.has('ArrowLeft'));
  const dy =
    Number(keys.has('KeyS') || keys.has('ArrowDown')) -
    Number(keys.has('KeyW') || keys.has('ArrowUp'));
  const length = Math.hypot(dx, dy);
  if (!length) {
    player.stride = 0;
    return;
  }

  player.facing.x = dx / length;
  player.facing.y = dy / length;
  const x = player.x + player.facing.x * speed * seconds;
  const y = player.y + player.facing.y * speed * seconds;
  const nextX = Math.max(floor.left + 7, Math.min(floor.right - 7, x));
  const nextY = Math.max(floor.top + 9, Math.min(floor.bottom - 9, y));
  const distance = Math.hypot(nextX - player.x, nextY - player.y);
  player.stride = distance ? (player.stride + distance) % 16 : 0;
  player.x = nextX;
  player.y = nextY;
}

export function walkingLift(player: Player) {
  return Math.floor(player.stride / 4) % 2;
}

function drawSprite(
  ctx: CanvasRenderingContext2D,
  pose: string[],
  left: number,
  top: number,
) {
  for (let py = 0; py < pose.length; py++) {
    const row = pose[py];
    for (let px = 0; px < row.length; px++) {
      const pixel = row[px];
      if (pixel === '.') continue;
      ctx.fillStyle = colors[pixel];
      ctx.fillRect(left + px, top + py, 1, 1);
    }
  }
}

export function drawPlayer(ctx: CanvasRenderingContext2D, player: Player) {
  const step = Math.floor(player.stride / 4);
  const { x, y } = player.facing;
  const pose = y < 0 ? back : y > 0 ? front : profile;
  ctx.save();
  ctx.translate(Math.round(player.x), Math.round(player.y));
  if (x < 0) ctx.scale(-1, 1);
  ctx.fillStyle = '#10101988';
  ctx.fillRect(-7, 5, 14, 3);
  for (const leg of [-1, 1]) {
    const foot = step === (leg === -1 ? 1 : 3) ? 3 : 5;
    ctx.fillStyle = colors['0'];
    ctx.fillRect(leg * 2 - 2, foot, 4, 4);
    ctx.fillStyle = colors['e'];
    ctx.fillRect(leg * 2 - 1, foot + 1, 2, 1);
    ctx.fillStyle = colors['9'];
    ctx.fillRect(leg * 2 - 1, foot + 2, 2, 1);
  }
  ctx.translate(-7, -8 - walkingLift(player));
  drawSprite(ctx, pose, 0, 0);
  if (x && y) {
    // Show the projecting edge of the viewer on diagonal turns.
    ctx.fillStyle = colors['0'];
    ctx.fillRect(10, 4, 4, 5);
    ctx.fillStyle = colors['6'];
    ctx.fillRect(11, 5, 2, 3);
    ctx.fillStyle = colors['8'];
    ctx.fillRect(11, 5, 2, 1);
  }
  const gun = pistolPose(player.facing);
  drawSprite(ctx, gun.rows, 7 + gun.left, 8 + gun.top);
  ctx.restore();
}
