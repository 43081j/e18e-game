import { createPlayer, drawPlayer, movePlayer } from './player.ts';
import { drawRoom, drawLights } from './room.ts';

const canvas = document.querySelector('canvas');
const context = canvas?.getContext('2d');
if (!canvas || !context) throw new Error('Canvas 2D unavailable');

const room = new OffscreenCanvas(canvas.width, canvas.height);
const background = room.getContext('2d');
if (!background) throw new Error('Offscreen Canvas 2D unavailable');
drawRoom(background);

const player = createPlayer();
const keys = new Set<string>();
const controls = new Set([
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
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());

let previous = 0;
requestAnimationFrame(function frame(time) {
  const seconds = Math.min(time - previous, 50) / 1000;
  previous = time;
  movePlayer(player, keys, seconds);
  context.drawImage(room, 0, 0);
  drawLights(context, time);
  drawPlayer(context, player);
  requestAnimationFrame(frame);
});
