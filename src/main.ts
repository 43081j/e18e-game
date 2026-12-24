import { createEnemy, drawEnemy, moveEnemy } from './enemy.ts';
import { createPlayer, drawPlayer, movePlayer } from './player.ts';
import { drawRoom, drawLights } from './room.ts';
import { nearestTarget } from './targeting.ts';
import { createWeapon, drawShots, updateWeapon } from './weapon.ts';

const canvas = document.querySelector('canvas');
const context = canvas?.getContext('2d');
if (!canvas || !context) throw new Error('Canvas 2D unavailable');

const room = new OffscreenCanvas(canvas.width, canvas.height);
const background = room.getContext('2d');
if (!background) throw new Error('Offscreen Canvas 2D unavailable');
drawRoom(background);

const player = createPlayer();
const enemies = [createEnemy()];
const weapon = createWeapon();
let firePressed = false;
const keys = new Set<string>();
const controls = new Set([
  'Space',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowLeft',
  'ArrowDown',
  'ArrowRight',
]);
window.addEventListener('keydown', (event) => {
  if (
    !controls.has(event.code) ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey
  )
    return;
  event.preventDefault();
  keys.add(event.code);
  if (event.code === 'Space' && !event.repeat) firePressed = true;
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => {
  keys.clear();
  firePressed = false;
});

let previous = 0;
requestAnimationFrame(function frame(time) {
  const seconds = Math.min(time - previous, 50) / 1000;
  previous = time;
  movePlayer(player, keys, seconds);
  for (const enemy of enemies) moveEnemy(enemy, player, seconds);
  const firing = firePressed || keys.has('Space');
  const target = firing ? nearestTarget(player, enemies) : undefined;
  updateWeapon(weapon, player, firing, seconds, target, enemies);
  firePressed = false;
  context.drawImage(room, 0, 0);
  drawLights(context, time);
  for (const enemy of enemies) drawEnemy(context, enemy);
  drawShots(context, weapon);
  drawPlayer(context, player);
  requestAnimationFrame(frame);
});
