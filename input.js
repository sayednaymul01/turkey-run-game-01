// Turkey Run — keyboard, mouse and touch input.
// One clear job: turn raw events into game actions (jump, duck, dash,
// pause, restart, mute) and expose click zones for menus.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let pointerDown = false;
  let pointerX = 0;
  let pointerY = 0;
  let pointerClicked = false;

  function onKeyDown(e) {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(k);
    keys.add(k);
  }

  function onKeyUp(e) {
    keys.delete(e.key.toLowerCase());
  }

  function onPointerDown(e) {
    pointerDown = true;
    pointerClicked = true;
    const r = canvas.getBoundingClientRect();
    pointerX = ((e.clientX - r.left) / r.width) * canvas.width;
    pointerY = ((e.clientY - r.top) / r.height) * canvas.height;
  }

  function onPointerUp() {
    pointerDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

  function wasPressed(...names) {
    for (const n of names) if (pressed.has(n)) return true;
    return false;
  }

  function isDown(...names) {
    for (const n of names) if (keys.has(n)) return true;
    return false;
  }

  // Call once per frame after the game has read the inputs.
  function endFrame() {
    pressed.clear();
    pointerClicked = false;
  }

  return {
    get jumpPressed() {
      return wasPressed(' ', 'arrowup', 'w');
    },
    get duckHeld() {
      return isDown('arrowdown', 's');
    },
    get dashPressed() {
      return wasPressed('shift', 'x');
    },
    get pausePressed() {
      return wasPressed('p', 'escape');
    },
    get restartPressed() {
      return wasPressed('r', 'enter');
    },
    get mutePressed() {
      return wasPressed('m');
    },
    get startPressed() {
      return wasPressed('enter', ' ');
    },
    get pointerClicked() {
      return pointerClicked;
    },
    get pointerDown() {
      return pointerDown;
    },
    get pointerX() {
      return pointerX;
    },
    get pointerY() {
      return pointerY;
    },
    endFrame,
  };
}
