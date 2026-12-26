interface Actions {
  dash: () => void;
  swap: () => void;
  item: () => void;
  fire: () => void;
}

const deadZone = 8;
const diagonalThreshold = Math.tan(Math.PI / 8);

// Snap to the same eight directions as the keyboard and weapon sprites.
export function updateDirections(
  directions: Set<string>,
  dx: number,
  dy: number,
) {
  directions.clear();
  if (dx * dx + dy * dy < deadZone * deadZone) return;
  if (Math.abs(dx) > Math.abs(dy) * diagonalThreshold)
    directions.add(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
  if (Math.abs(dy) > Math.abs(dx) * diagonalThreshold)
    directions.add(dy > 0 ? 'ArrowDown' : 'ArrowUp');
}

export function bindTouchControls(actions: Actions) {
  const zone = document.querySelector<HTMLElement>('#move-zone')!;
  const stick = document.querySelector<HTMLElement>('#stick')!;
  const fire = document.querySelector<HTMLButtonElement>('#fire')!;
  const directions = new Set<string>();
  let moving: number | undefined;
  let firing: number | undefined;
  let x = 0;
  let y = 0;

  function stopMoving() {
    moving = undefined;
    directions.clear();
    stick.removeAttribute('style');
  }

  document.addEventListener(
    'touchstart',
    (event) => {
      if (document.querySelector('dialog[open]')) return;
      if (event.target instanceof Element && event.target.closest('#pause'))
        return;
      event.preventDefault();
    },
    { passive: false },
  );

  zone.addEventListener('pointerdown', (event) => {
    if (moving !== undefined) return;
    moving = event.pointerId;
    zone.setPointerCapture(moving);
    x = event.clientX;
    y = event.clientY;
    stick.style.left = x + 'px';
    stick.style.top = y + 'px';
  });
  zone.addEventListener('pointermove', (event) => {
    if (event.pointerId !== moving) return;
    const dx = event.clientX - x;
    const dy = event.clientY - y;
    const distance = Math.hypot(dx, dy);
    const scale = 1 / Math.max(1, distance / 32);
    stick.style.setProperty('--x', dx * scale + 'px');
    stick.style.setProperty('--y', dy * scale + 'px');

    updateDirections(directions, dx, dy);
  });
  zone.addEventListener('lostpointercapture', (event) => {
    if (event.pointerId === moving) stopMoving();
  });

  fire.addEventListener('pointerdown', (event) => {
    if (firing !== undefined) return;
    firing = event.pointerId;
    fire.setPointerCapture(firing);
    actions.fire();
  });
  fire.addEventListener('lostpointercapture', (event) => {
    if (event.pointerId === firing) firing = undefined;
  });
  document
    .querySelector('#touch-dash')!
    .addEventListener('pointerdown', actions.dash);
  document
    .querySelector('#touch-swap')!
    .addEventListener('pointerdown', actions.swap);
  document
    .querySelector('#touch-item')!
    .addEventListener('pointerdown', actions.item);

  return {
    get movement() {
      return moving === undefined ? undefined : directions;
    },
    get firing() {
      return firing !== undefined;
    },
    reset() {
      stopMoving();
      firing = undefined;
    },
  };
}
