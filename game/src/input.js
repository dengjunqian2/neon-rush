// Neon Rush — keyboard and mouse state. The game loop consumes the
// "pressed since last frame" set once per frame, so a tap is never lost
// between frames and never fires twice.
export class Input {
  constructor() {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.clicked = false;
    this.onFirstGesture = null;
  }

  attach(target) {
    const noteGesture = () => {
      if (this.onFirstGesture) {
        const fn = this.onFirstGesture;
        this.onFirstGesture = null;
        fn();
      }
    };
    // Keyboard goes to window: the canvas itself is rarely the focused
    // element, and Playwright (like a real user) sends keys to the page.
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (!this.keys.has(event.code)) this.pressed.add(event.code);
      this.keys.add(event.code);
      noteGesture();
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });
    target.addEventListener('pointerdown', (event) => {
      const rect = target.getBoundingClientRect();
      this.mouseX = event.clientX - rect.left;
      this.mouseY = event.clientY - rect.top;
      this.clicked = true;
      noteGesture();
    });
  }

  down(code) {
    return this.keys.has(code);
  }

  // True once for each physical press, until the loop consumes it.
  wasPressed(code) {
    return this.pressed.has(code);
  }

  endFrame() {
    this.pressed.clear();
    this.clicked = false;
  }
}
