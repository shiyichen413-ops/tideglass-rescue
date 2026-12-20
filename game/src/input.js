// Keyboard + mouse steering. Held keys live in `held`; one-shot actions are
// queued in `pressed` and drained by the game loop each frame.
export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.pressed = new Set();
    this.mouseX = 0; this.mouseY = 0; this.mouseActive = false;
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      if (!e.repeat) this.pressed.add(k === ' ' ? 'space' : k);
      this.held.add(k === ' ' ? 'space' : k);
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      this.held.delete(k === ' ' ? 'space' : k);
    });
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - r.left) / r.width) * 2 - 1;
      this.mouseY = ((e.clientY - r.top) / r.height) * 2 - 1;
      this.mouseActive = true;
    });
    canvas.addEventListener('pointerdown', () => this.pressed.add('enter'));
  }
  down(...keys) { return keys.some((k) => this.held.has(k)); }
  took(key) { const hit = this.pressed.has(key); this.pressed.delete(key); return hit; }
  drain() { this.pressed.clear(); }
  // -1..1 roll/pitch wishes from keys, falling back to mouse position.
  axes() {
    let roll = 0, pitch = 0;
    if (this.down('a', 'arrowleft')) roll -= 1;
    if (this.down('d', 'arrowright')) roll += 1;
    if (this.down('w', 'arrowup')) pitch += 1;
    if (this.down('s', 'arrowdown')) pitch -= 1;
    if (roll === 0 && pitch === 0 && this.mouseActive) {
      roll = Math.abs(this.mouseX) > 0.12 ? this.mouseX : 0;
      pitch = Math.abs(this.mouseY) > 0.12 ? -this.mouseY : 0;
    }
    return { roll, pitch };
  }
}
