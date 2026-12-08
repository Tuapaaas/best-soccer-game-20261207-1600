// input.js — keyboard and mouse state for the human player.
// WASD / arrows move, Space passes, Shift sprints, mouse click shoots
// toward the cursor (or passes toward it when the shot is not on).
// Nothing here touches the game world; match.js asks what is pressed.

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    Space: 'pass',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
    KeyP: 'pause',
    KeyR: 'restart',
    Enter: 'start',
  };

  function onKeyDown(e) {
    const action = KEYMAP[e.code];
    if (action) {
      if (action === 'pass' || action === 'start') e.preventDefault();
      keys.add(action);
    }
  }
  function onKeyUp(e) {
    const action = KEYMAP[e.code];
    if (action) keys.delete(action);
  }
  function onMouseMove(e) {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  }
  function onMouseDown(e) {
    onMouseMove(e);
    mouse.clicked = true;
    mouse.clickX = mouse.x;
    mouse.clickY = mouse.y;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    keys,
    mouse,
    isDown(action) { return keys.has(action); },
    // One-shot: true once per press, then cleared by the caller.
    consume(action) {
      if (keys.has(action)) { keys.delete(action); return true; }
      return false;
    },
    consumeClick() {
      if (mouse.clicked) {
        mouse.clicked = false;
        return { x: mouse.clickX, y: mouse.clickY };
      }
      return null;
    },
    moveVector() {
      let x = 0, y = 0;
      if (keys.has('left')) x -= 1;
      if (keys.has('right')) x += 1;
      if (keys.has('up')) y -= 1;
      if (keys.has('down')) y += 1;
      const len = Math.hypot(x, y);
      return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
    },
  };
}
