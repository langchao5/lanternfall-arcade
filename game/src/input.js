// LANTERNFALL — keyboard, mouse and touch input, one small module.
// The game reads this every frame; keys are edge-triggered through `pressed()`.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressedKeys = new Set();
    this.mouse = { x: 0, y: 0, down: false, active: false };
    this.touch = { x: 0, y: 0, down: false, active: false };
    this._attach();
  }

  _attach() {
    const canvas = this.canvas;
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressedKeys.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.down = false;
      this.touch.down = false;
    });

    const toGame = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * canvas.width,
        y: ((clientY - rect.top) / rect.height) * canvas.height,
      };
    };
    canvas.addEventListener('mousemove', (e) => {
      const p = toGame(e.clientX, e.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.active = true;
    });
    canvas.addEventListener('mousedown', (e) => {
      const p = toGame(e.clientX, e.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.down = true;
      this.mouse.active = true;
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.touches[0];
      const p = toGame(t.clientX, t.clientY);
      this.touch.x = p.x;
      this.touch.y = p.y;
      this.touch.down = true;
      this.touch.active = true;
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const t = e.touches[0];
      const p = toGame(t.clientX, t.clientY);
      this.touch.x = p.x;
      this.touch.y = p.y;
    }, { passive: false });
    canvas.addEventListener('touchend', (e) => {
      e.preventDefault();
      this.touch.down = false;
    }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // Held keys.
  isDown(code) {
    return this.keys.has(code);
  }

  // True only on the frame the key went down.
  pressed(code) {
    return this.pressedKeys.has(code);
  }

  anyPressed(...codes) {
    return codes.some((c) => this.pressedKeys.has(c));
  }

  // Movement vector from arrows / WASD, normalized.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.isDown('ArrowLeft') || this.isDown('KeyA')) x -= 1;
    if (this.isDown('ArrowRight') || this.isDown('KeyD')) x += 1;
    if (this.isDown('ArrowUp') || this.isDown('KeyW')) y -= 1;
    if (this.isDown('ArrowDown') || this.isDown('KeyS')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  // Firing held: Space or mouse held down.
  firing() {
    return this.isDown('Space') || this.mouse.down || this.touch.down;
  }

  // Pointer position to steer toward (mouse preferred, then touch).
  pointer() {
    if (this.touch.active) return { x: this.touch.x, y: this.touch.y, down: this.touch.down };
    if (this.mouse.active) return { x: this.mouse.x, y: this.mouse.y, down: this.mouse.down };
    return null;
  }

  // Call at the end of each frame: edge triggers live one frame only.
  endFrame() {
    this.pressedKeys.clear();
  }
}
