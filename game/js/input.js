// input.js — keyboard + mouse state. One job: remember what the player is
// pressing and where the mouse is, in canvas coordinates.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    mouseX: 480,
    mouseY: 120,
    mouseDown: false,
    pressed: new Set(),
  };

  function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    keys.add(event.key.toLowerCase());
    input.pressed.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => {
    keys.clear();
    input.mouseDown = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event.clientX, event.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = canvasPoint(event.clientX, event.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.pressed.add('click');
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });

  input.isDown = function isDown(key) {
    return keys.has(key);
  };

  input.moveX = function moveX() {
    let x = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    return x;
  };

  input.moveY = function moveY() {
    let y = 0;
    if (keys.has('w') || keys.has('arrowup')) y -= 1;
    if (keys.has('s') || keys.has('arrowdown')) y += 1;
    return y;
  };

  input.firing = function firing() {
    return input.mouseDown || keys.has(' ');
  };

  input.consumePressed = function consumePressed(key) {
    const hit = input.pressed.has(key);
    if (hit) input.pressed.delete(key);
    return hit;
  };

  input.endFrame = function endFrame() {
    input.pressed.clear();
  };

  return input;
}
