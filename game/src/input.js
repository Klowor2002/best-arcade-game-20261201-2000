// input.js — keyboard and mouse steering for the drone.
//
// Keyboard gives an axis the world integrates at drone speed; the mouse
// gives a target point the drone chases in the same frame. Both feed one
// small state object, so the game never cares which device is in use.
// Start / restart / pause / mute are edge-triggered flags the screen
// flow in main.js consumes once.

const KEY_AXES = {
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
};

export function createInput(canvas) {
  const held = new Set();
  const input = {
    axisX: 0,
    axisY: 0,
    pointerActive: false,
    pointerX: 0,
    pointerY: 0,
    pressedStart: false,
    pressedPause: false,
    pressedMute: false,

    consumeStart() {
      const was = input.pressedStart;
      input.pressedStart = false;
      return was;
    },
    consumePause() {
      const was = input.pressedPause;
      input.pressedPause = false;
      return was;
    },
    consumeMute() {
      const was = input.pressedMute;
      input.pressedMute = false;
      return was;
    },
    releaseAll() {
      held.clear();
      input.axisX = 0;
      input.axisY = 0;
      input.pointerActive = false;
    },
  };

  const refreshAxes = () => {
    let x = 0;
    let y = 0;
    for (const code of held) {
      const axis = KEY_AXES[code];
      if (axis) {
        x += axis[0];
        y += axis[1];
      }
    }
    input.axisX = Math.max(-1, Math.min(1, x));
    input.axisY = Math.max(-1, Math.min(1, y));
  };

  window.addEventListener('keydown', (event) => {
    if (KEY_AXES[event.code]) {
      held.add(event.code);
      refreshAxes();
      event.preventDefault();
    }
    if (event.code === 'KeyR' || event.code === 'Enter' || event.code === 'Space') {
      input.pressedStart = true;
      event.preventDefault();
    }
    if (event.code === 'KeyP') input.pressedPause = true;
    if (event.code === 'KeyM') input.pressedMute = true;
  });
  window.addEventListener('keyup', (event) => {
    if (held.delete(event.code)) refreshAxes();
  });
  window.addEventListener('blur', () => input.releaseAll());

  const pointFromEvent = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener('pointermove', (event) => {
    const point = pointFromEvent(event);
    input.pointerX = point.x;
    input.pointerY = point.y;
    input.pointerActive = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = pointFromEvent(event);
    input.pointerX = point.x;
    input.pointerY = point.y;
    input.pointerActive = true;
    input.pressedStart = true;
  });
  canvas.addEventListener('pointerleave', () => {
    input.pointerActive = false;
  });

  return input;
}
