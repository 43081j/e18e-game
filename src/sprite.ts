import { drawCooper, drawBomb, bombshell } from './sprites/cooper.ts';
import { stages } from './ai-slop.ts';
import { createEnemy, drawEnemy, type Enemy } from './enemy.ts';
import { drawHearts } from './hearts.ts';
import { catalogue, type Gun } from './loadout.ts';
import { createPlayer, drawPlayer } from './player.ts';
import { drawSprite } from './sprites/draw.ts';
import { shield, revert } from './sprites/items.ts';
import { e18eLogo } from './sprites/e18e.ts';
import { drawPackage } from './sprites/pnpm.ts';
import { drawLogo, drawThrow, svelte } from './sprites/rich-harris.ts';
import { viteShot } from './sprites/vite.ts';
import { weaponPose } from './sprites/weapon.ts';
import { bundle } from './sprites/webpack.ts';
import { drawZorro, paw } from './sprites/zorro.ts';

const select = document.querySelector<HTMLSelectElement>('#sprite')!;
const zoom = document.querySelector<HTMLInputElement>('#zoom')!;
const grid = document.querySelector<HTMLInputElement>('#grid')!;
const equipped = document.querySelector<HTMLInputElement>('#equipped')!;
const sheet = document.querySelector<HTMLElement>('#sheet')!;
const scale = document.querySelector('output')!;
const url = new URL(location.href);
const size = 48;
const center = size / 2;

function tile(label: string, pixels = size) {
  const figure = document.createElement('figure');
  sheet.style.setProperty('--pixels', String(pixels));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = pixels;
  const caption = document.createElement('figcaption');
  caption.textContent = label;
  figure.append(canvas, caption);
  sheet.append(figure);
  return canvas.getContext('2d')!;
}

const directions: [string, number, number][] = [
  ['Up', 0, -1],
  ['Up right', 1, -1],
  ['Right', 1, 0],
  ['Down right', 1, 1],
  ['Down', 0, 1],
  ['Down left', -1, 1],
  ['Left', -1, 0],
  ['Up left', -1, -1],
];

function showDirections(gun: Gun | null) {
  const player = createPlayer();
  player.x = player.y = center;
  for (const [label, x, y] of directions) {
    const ctx = tile(label);
    player.facing = { x, y };
    if (!gun || equipped.checked) {
      drawPlayer(ctx, player, gun);
    } else {
      const pose = weaponPose(gun.sprites, player.facing);
      ctx.translate(center, center);
      if (x < 0) ctx.scale(-1, 1);
      drawSprite(ctx, pose.rows, pose.left, pose.top, undefined, gun.color);
    }
  }
}

function showEnemy(kind: Enemy['kind']) {
  const enemy = createEnemy(center, center, kind);
  if (enemy.slop) {
    for (const [index, stage] of stages.entries()) {
      enemy.slop.stage = index;
      enemy.radius = stage.radius;
      drawEnemy(tile('Stage ' + (index + 1)), enemy);
    }
    return;
  }
  const poses =
    kind === 'bundle'
      ? ['Closed', 'Open']
      : kind === 'chain'
        ? ['Leader', 'Link']
        : ['Walk'];
  for (const pose of poses) {
    enemy.opened = pose === 'Open';
    if (pose === 'Link') enemy.link = { ahead: createEnemy(), path: [] };
    for (let step = 0; step < 2; step++) {
      enemy.stride = step * 4;
      drawEnemy(tile(pose + ' · ' + (step + 1)), enemy);
    }
  }
}

function showRich() {
  for (const left of [true, false]) {
    const side = left ? 'Left' : 'Right';
    const x = center + (left ? 5 : -5);
    drawThrow(tile(side + ' · Ready'), x, center + 5, left, 0.25, false);
    drawThrow(tile(side + ' · Throw'), x, center + 5, left, 0.41, false);
    drawThrow(tile(side + ' · Release'), x, center + 5, left, 0.1, true);
  }
}

function showZorro() {
  for (const left of [true, false]) {
    const side = left ? 'Left' : 'Right';
    for (let step = 0; step < 3; step++) {
      drawZorro(
        tile(side + ' · Run ' + (step + 1)),
        center,
        center,
        left,
        step / 16,
        'run',
        0,
      );
    }
    drawZorro(tile(side + ' · Crouch'), center, center, left, 0, 'crouch', 0);
    drawZorro(tile(side + ' · Leap'), center, center + 6, left, 0, 'leap', 10);
    drawZorro(tile(side + ' · Sit'), center, center, left, 0, 'sit', 0);
    drawZorro(tile(side + ' · Lick'), center, center, left, 0.25, 'sit', 0);
  }
}

function still(label: string, sprite: string[]) {
  drawSprite(
    tile(label),
    sprite,
    center - Math.floor(sprite[0].length / 2),
    center - Math.floor(sprite.length / 2),
  );
}

function spriteId(name: string) {
  return name.toLowerCase().replaceAll(' ', '-');
}

const views = new Map<string, () => void>();
function group(label: string) {
  const options = document.createElement('optgroup');
  options.label = label;
  select.append(options);
  return (name: string, draw: () => void) => {
    const id = spriteId(name);
    options.append(new Option(name, id));
    views.set(id, draw);
  };
}

const character = group('Characters');
character('Player', () => showDirections(null));
character('Rich Harris', showRich);
character('Zorro', showZorro);
character('Cooper', () => {
  for (const left of [true, false]) {
    for (let i = 0; i < 3; i++)
      drawCooper(
        tile((left ? 'Left' : 'Right') + ' · Flap ' + (i + 1)),
        center,
        center,
        left,
        i,
      );
  }
});

const weapon = group('Weapons');
for (const gun of catalogue) weapon(gun.name, () => showDirections(gun));

const enemy = group('Enemies');
enemy('node_modules', () => {
  const folder = createEnemy(36, 36, 'node_modules');
  if (folder.boss?.name !== 'node_modules') return;
  for (let stage = 0; stage < 4; stage++) {
    folder.boss.stage = stage;
    drawEnemy(tile('Stage ' + (stage + 1), 72), folder);
    folder.radius -= 3;
  }
});
enemy('Node.js 0.8', () => {
  const node = createEnemy(36, 36, 'node');
  const boss = node.boss;
  if (boss?.name !== 'Node.js 0.8') return;
  drawEnemy(tile('Walk', 72), node);
  boss.remaining = 0.4;
  drawEnemy(tile('Slam', 72), node);
  boss.attack = 1;
  drawEnemy(tile('Cough', 72), node);
  boss.attack = 3;
  drawEnemy(tile('Repair', 72), node);
  boss.remaining = 1;
  boss.angry = true;
  drawEnemy(tile('Angry', 72), node);
});
enemy('CVE', () => {
  const cve = createEnemy(36, 36, 'cve');
  if (cve.boss?.name !== 'CVE') return;
  drawEnemy(tile('Firewall', 72), cve);
  cve.boss.age = 5;
  drawEnemy(tile('Exposed', 72), cve);
  const minion = createEnemy(center, center, 'malicious');
  drawEnemy(tile('Malicious'), minion);
  minion.infected = true;
  drawEnemy(tile('Infected'), minion);
});
enemy('The Slop Factory', () => {
  const core = createEnemy(76, 76, 'factory');
  const boss = core.boss;
  if (boss?.name !== 'The Slop Factory') return;
  drawEnemy(tile('Producing', 152), core);
  boss.left.health = 0;
  drawEnemy(tile('Slop only', 152), core);
  boss.right.health = 0;
  boss.volleyTimer = 0.3;
  drawEnemy(tile('Overheating', 152), core);
});
enemy('Polyfill', () =>
  drawEnemy(tile('Polyfill'), createEnemy(center, center, 'polyfill')),
);
enemy('Hallucination', () => {
  drawEnemy(tile('Original'), createEnemy(center, center, 'hallucination'));
  drawEnemy(tile('Copy'), createEnemy(center, center, 'illusion'));
});
enemy('Dual Package', () => {
  drawEnemy(tile('ESM'), createEnemy(center, center, 'esm'));
  drawEnemy(tile('CommonJS'), createEnemy(center, center, 'commonjs'));
});
enemy('Dependency', () => showEnemy('dependency'));
enemy('Microdependency', () => showEnemy('microdependency'));
enemy('Dependency Chain', () => showEnemy('chain'));
enemy('Bundle', () => showEnemy('bundle'));
enemy('AI Slop', () => showEnemy('ai-slop'));

const item = group('Pickups and effects');
item('Bombshell', () => {
  still('Pickup', bombshell);
  drawBomb(tile('Fuse'), center, center, 1);
  drawBomb(tile('Flash'), center, center, 0.15);
});
item('Paw', () => still('Paw', paw));
item('Heart', () =>
  drawHearts(tile('Heart'), [{ x: center, y: center, remaining: 8 }]),
);
item('Shield', () => still('Shield', shield));
item('Revert', () => still('Revert', revert));
item('e18e', () => still('e18e', e18eLogo));
item('Svelte', () => {
  still('Pickup', svelte);
  for (let i = 0; i < 24; i++)
    drawLogo(tile(i * 15 + '°'), center, center, (i + 0.5) / 36);
});
item('Vite shot', () => still('Vite shot', viteShot));
item('Webpack shot', () => still('Webpack shot', bundle));
item('pnpm shot', () => {
  for (const r of [2, 6]) drawPackage(tile('Radius ' + r), center, center, r);
});

function render() {
  sheet.replaceChildren();
  const option = select.selectedOptions[0];
  equipped.closest('label')!.hidden =
    option.closest('optgroup')?.label !== 'Weapons';
  document.title = option.text + ' · Sprite viewer';
  views.get(select.value)!();
}

function settings() {
  sheet.style.setProperty('--zoom', zoom.value);
  scale.value = zoom.value + '×';
  url.searchParams.set('name', select.value);
  url.searchParams.set('zoom', zoom.value);
  if (grid.checked) url.searchParams.set('grid', '1');
  else url.searchParams.delete('grid');
  if (!equipped.checked) url.searchParams.set('player', '0');
  else url.searchParams.delete('player');
  history.replaceState(null, '', url);
}

const initial = spriteId(url.searchParams.get('name') ?? '');
const project = catalogue.find((gun) => spriteId(gun.project) === initial);
if (views.has(initial)) select.value = initial;
else if (project) select.value = spriteId(project.name);
zoom.value = url.searchParams.get('zoom') ?? zoom.value;
grid.checked = url.searchParams.get('grid') === '1';
equipped.checked = url.searchParams.get('player') !== '0';
select.addEventListener('change', render);
equipped.addEventListener('change', render);
document.querySelector('section')!.addEventListener('input', settings);
settings();
render();
