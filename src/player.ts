import { floor } from './room.ts';

export function createPlayer() {
  return {
    x: (floor.left + floor.right) / 2,
    y: (floor.top + floor.bottom) / 2,
    facing: { x: 0, y: 1 },
    stride: 0,
  };
}

type Player = ReturnType<typeof createPlayer>;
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

// Each row is 14 pixels wide. Right-facing poses mirror for the left.
const colors: Record<string, string> = {
  '#': '#151520',
  h: '#613649',
  H: '#ae5953',
  r: '#ed895b',
  s: '#d78060',
  S: '#ffca98',
  c: '#ae6c36',
  C: '#e7a655',
  L: '#ffda8a',
  w: '#fff4dc',
  p: '#993e76',
  P: '#ff79c6',
  v: '#7951af',
  V: '#bd93f9',
  b: '#44475a',
  B: '#8be9fd',
};

const front = [
  '....##.###....',
  '..##HH#rHH##..',
  '.#hHrHHHHHhh#.',
  '.#hhHhhHHhhh#.',
  '.############.',
  '.#LLLLLLLLLL#.',
  '.#CCCwwwwCCC#.',
  '.#CCCwCCwCCC#.',
  '.#cccccccccc#.',
  '..#sSSSSSSs#..',
  '..##sSSSSs##..',
  '.#VP#vvvv#PV#.',
  '.#vP#VVVV#Pv#.',
  '.#Ss#VVVV#sS#.',
  '..##vvvvvv##..',
];
const profile = [
  '....##.###....',
  '..##HH#rHH##..',
  '.#hHrHHHHHhh#.',
  '.#hhHhhHHhh#..',
  '.#hhhhhh######',
  '.########ccLL#',
  '.#hhSSsh#cCCC#',
  '..#hsSSh#cCCC#',
  '..##hhSS#cccc#',
  '.#PP##sSSSS#..',
  '#PppP##sSs#...',
  '#pPPP#VV#V#...',
  '#pBpP#vv#V#...',
  '#pPPP#SS#v#...',
  '.####v##vv#...',
];
const back = [
  '....##.###....',
  '..##HH#rHH##..',
  '.#hHrHHHHHhh#.',
  '.#hhHhhHHhhh#.',
  '.#hhhhhhhhhh#.',
  '.############.',
  '.#bbbbbbbbbb#.',
  '.#ShhhhhhhhS#.',
  '..#hhHhhhHh#..',
  '..##########..',
  '.#V#PPPPPP#V#.',
  '.#V#PppppP#V#.',
  '.#v#pPPBPp#v#.',
  '.#S#pPPPPp#S#.',
  '..##pppppp##..',
];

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
    ctx.fillStyle = colors['#'];
    ctx.fillRect(leg * 2 - 2, foot, 4, 4);
    ctx.fillStyle = colors.b;
    ctx.fillRect(leg * 2 - 1, foot + 1, 2, 1);
    ctx.fillStyle = colors.w;
    ctx.fillRect(leg * 2 - 1, foot + 2, 2, 1);
  }
  ctx.translate(-7, -8 - (step % 2));
  for (let py = 0; py < pose.length; py++) {
    const row = pose[py];
    for (let px = 0; px < row.length; px++) {
      const pixel = row[px];
      if (pixel === '.') continue;
      ctx.fillStyle = colors[pixel];
      ctx.fillRect(px, py, 1, 1);
    }
  }
  if (x && y) {
    // Show the projecting edge of the viewer on diagonal turns.
    ctx.fillStyle = colors['#'];
    ctx.fillRect(10, 4, 4, 5);
    ctx.fillStyle = colors.c;
    ctx.fillRect(11, 5, 2, 3);
    ctx.fillStyle = colors.L;
    ctx.fillRect(11, 5, 2, 1);
  }
  ctx.restore();
}
