import { drawRoom, drawLights } from './room.ts';

const context = document.querySelector('canvas')?.getContext('2d');
if (!context) throw new Error('Canvas 2D unavailable');

drawRoom(context);

requestAnimationFrame(function frame(time) {
  drawLights(context, time);
  requestAnimationFrame(frame);
});
