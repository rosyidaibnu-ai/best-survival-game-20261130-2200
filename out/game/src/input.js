// Emberwild — keyboard and mouse input. WASD or arrows to walk, Shift to
// sprint, Space or left click to gather / strike toward the cursor, E to
// interact, 1-4 to craft, Q to eat a berry, F for a cooked meal, M to mute,
// P or Escape to pause, R to restart after the game is over.
export function makeInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    sprint: false, attack: false, interact: false,
    mouseX: 0, mouseY: 0, mouseDown: false,
    pressed: new Set(),
    clicked: false,
    consume(key) {
      if (this.pressed.has(key)) { this.pressed.delete(key); return true; }
      return false;
    },
    // A discrete click latch: a fast press-and-release between two frames
    // must still count, so mousedown sets this and the game consumes it.
    consumeClick() {
      if (this.clicked) { this.clicked = false; return true; }
      return false;
    },
  };

  const keymap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
    Space: 'attack',
    KeyE: 'interact',
  };

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') e.preventDefault();
    const name = keymap[e.code];
    if (name) input[name] = true;
    if (!e.repeat) input.pressed.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    const name = keymap[e.code];
    if (name) input[name] = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) { input.mouseDown = true; input.attack = true; input.clicked = true; }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) { input.mouseDown = false; input.attack = false; }
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return input;
}
