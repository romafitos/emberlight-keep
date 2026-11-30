// Keyboard + mouse, in canvas pixels and world pixels. Click-to-move sets
// a walk target; holding E gathers; F feeds the fire; B opens crafting.
// The game never reads keys anywhere else, so input is one place to test.
export function makeInput() {
  return {
    keys: {},
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: null, // {x, y} consumed once per frame by the consumer
    moveTarget: null,
  };
}

export function bindInput(input, canvas, onFirstGesture) {
  let gestured = false;
  const gesture = () => {
    if (!gestured) { gestured = true; onFirstGesture(); }
  };
  window.addEventListener('keydown', (e) => {
    input.keys[e.key.toLowerCase()] = true;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
    gesture();
  });
  window.addEventListener('keyup', (e) => {
    input.keys[e.key.toLowerCase()] = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    input.mouseDown = true;
    const r = canvas.getBoundingClientRect();
    input.clicked = {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
    gesture();
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

export function keyDown(input, k) {
  return !!input.keys[k];
}

// WASD or arrows, as a unit vector. Zero when idle.
export function moveVec(input) {
  let x = 0;
  let y = 0;
  if (keyDown(input, 'a') || keyDown(input, 'arrowleft')) x -= 1;
  if (keyDown(input, 'd') || keyDown(input, 'arrowright')) x += 1;
  if (keyDown(input, 'w') || keyDown(input, 'arrowup')) y -= 1;
  if (keyDown(input, 's') || keyDown(input, 'arrowdown')) y += 1;
  if (x === 0 && y === 0) return null;
  const len = Math.hypot(x, y);
  return { x: x / len, y: y / len };
}

// Edge-triggered key: true only on the frame the key went down.
export function pressed(input, k) {
  if (!input.keys[k]) return false;
  if (input.keys['__seen_' + k]) return false;
  input.keys['__seen_' + k] = true;
  return true;
}

export function releaseSeen(input) {
  for (const k of Object.keys(input.keys)) {
    if (k.startsWith('__seen_') && !input.keys[k.slice(7)]) delete input.keys[k];
  }
}
