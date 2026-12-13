// Keyboard and mouse, flattened to what the game asks each frame:
// is the cast/reel button held, was it just pressed, was it released,
// and which one-shot keys fired.

export function createInput(canvas) {
  const input = { hold: false, pressed: false, released: false, keys: new Set(), clickX: 0, clickY: 0, clicked: false };
  const down = (x, y) => {
    if (!input.hold) input.pressed = true;
    input.hold = true; input.clicked = true; input.clickX = x; input.clickY = y;
  };
  const up = () => { if (input.hold) input.released = true; input.hold = false; };

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    input.keys.add(e.code);
    if (e.code === 'Space') down(0, 0);
  });
  window.addEventListener('keyup', (e) => { if (e.code === 'Space') up(); });
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    down((e.clientX - rect.left) * (canvas.width / rect.width),
         (e.clientY - rect.top) * (canvas.height / rect.height));
  });
  window.addEventListener('pointerup', up);
  return input;
}

export function consumeFrame(input) {
  input.pressed = false;
  input.released = false;
  input.clicked = false;
  input.keys.clear();
}
