import { drawEnemy, moveEnemy, touchingPlayer } from './enemy.ts';
import {
  createPlayer,
  drawPlayer,
  movePlayer,
  updateHealth,
} from './player.ts';
import { drawRoom, drawLights } from './room.ts';
import { nearestTarget } from './targeting.ts';
import { createWave, updateWave } from './waves.ts';
import { createWeapon, drawShots, updateWeapon } from './weapon.ts';

const canvas = document.querySelector('canvas');
const context = canvas?.getContext('2d');
if (!canvas || !context) throw new Error('Canvas 2D unavailable');

const room = new OffscreenCanvas(canvas.width, canvas.height);
const background = room.getContext('2d');
if (!background) throw new Error('Offscreen Canvas 2D unavailable');
drawRoom(background);

const health = document.querySelector<HTMLElement>('#health')!;
const gameOver = document.querySelector('dialog')!;
let player = createPlayer();
let wave = createWave();
const waveLabel = document.querySelector('#wave')!;
function showWave() {
  waveLabel.textContent = `Wave ${wave.number}${wave.cleared ? ' clear' : ''}`;
}
showWave();
let weapon = createWeapon();

health.setAttribute('aria-valuemax', String(player.health));
for (let i = 0; i < player.health; i++) {
  health.append(document.createElement('span'));
}

function showHealth() {
  health.setAttribute('aria-valuenow', String(player.health));
}
showHealth();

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
    gameOver.open ||
    !controls.has(event.code) ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey
  )
    return;
  event.preventDefault();
  if (event.repeat) return;
  keys.add(event.code);
  if (event.code === 'Space') firePressed = true;
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => {
  keys.clear();
  firePressed = false;
});

let previous: number | undefined;
gameOver.addEventListener('close', () => {
  player = createPlayer();
  wave = createWave();
  showWave();
  weapon = createWeapon();
  showHealth();
  previous = undefined;
  requestAnimationFrame(frame);
});

const frame: FrameRequestCallback = (time) => {
  const seconds = Math.min(time - (previous ?? time), 50) / 1000;
  previous = time;
  movePlayer(player, keys, seconds);
  const wasCleared = wave.cleared;
  updateWave(wave, player, seconds);
  if (wave.cleared !== wasCleared) showWave();
  const { enemies } = wave;
  for (const enemy of enemies) moveEnemy(enemy, player, seconds);
  const firing = firePressed || keys.has('Space');
  const target = firing ? nearestTarget(player, enemies) : undefined;
  updateWeapon(weapon, player, firing, seconds, target, enemies);
  firePressed = false;
  const before = player.health;
  updateHealth(player, touchingPlayer(enemies, player), seconds);
  if (before !== player.health) showHealth();

  context.drawImage(room, 0, 0);
  drawLights(context, time);
  for (const enemy of enemies) drawEnemy(context, enemy);
  drawShots(context, weapon);
  drawPlayer(context, player);
  if (player.health === 0) {
    keys.clear();
    gameOver.showModal();
    return;
  }
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
