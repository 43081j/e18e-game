import { floor } from './room.ts';

export interface Ray {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

// Distance along the ray to the first point inside the circular hitbox.
export function hitDistance(
  ray: Ray,
  target: { x: number; y: number },
  radius: number,
) {
  const x = target.x - ray.x;
  const y = target.y - ray.y;
  const across = x * ray.dy - y * ray.dx;
  if (Math.abs(across) > radius) return Infinity;
  const along = x * ray.dx + y * ray.dy;
  const halfChord = Math.sqrt(radius * radius - across * across);
  return along + halfChord < 0 ? Infinity : Math.max(0, along - halfChord);
}

export function boundaryDistance(
  x: number,
  y: number,
  dx: number,
  dy: number,
  padding: number,
) {
  const horizontal = dx
    ? ((dx > 0 ? floor.right - padding : floor.left + padding) - x) / dx
    : Infinity;
  const vertical = dy
    ? ((dy > 0 ? floor.bottom - padding : floor.top + padding) - y) / dy
    : Infinity;
  return Math.max(0, Math.min(horizontal, vertical));
}
