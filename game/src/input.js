// Turkey Dash: keyboard + mouse (+touch) input, with edge-triggered presses
// so a held key never double-jumps and a click never double-fires.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.clicked = false;
    this.canvas = canvas;
    this.onKey = null;

    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
      if (this.onKey) this.onKey(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
      this.clicked = true;
      this.pressed.add('Pointer');
    });
    window.addEventListener('blur', () => this.keys.clear());
  }

  // Consume the edge-triggered presses for this frame.
  takePresses() {
    const out = new Set(this.pressed);
    this.pressed.clear();
    const click = this.clicked;
    this.clicked = false;
    return { presses: out, click };
  }

  isDown(code) { return this.keys.has(code); }
}
