// Keyboard and mouse input. The engine reads one plain object per step:
// {x, y, sprint, pass, shoot, aim}. Pass/shoot are edge-triggered, so a held
// key fires once; movement is the arrow keys or WASD, aim follows movement
// or the mouse position on the canvas.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 640, y: 360, down: false };
    this.passQueued = false;
    this.shootQueued = false;
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
      if (!event.repeat && event.code === 'Space') this.passQueued = true;
      if (!event.repeat && (event.code === 'KeyK' || event.code === 'KeyX')) this.shootQueued = true;
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * 1280;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * 720;
    });
    canvas.addEventListener('pointerdown', () => { this.mouse.down = true; this.shootQueued = true; });
    window.addEventListener('pointerup', () => { this.mouse.down = false; });
  }

  /** Any key or click that means "go" on the title and full-time screens. */
  get pressedStart() {
    return this.keys.has('Enter') || this.keys.has('Space') || this.mouse.down;
  }

  read(player) {
    let x = 0; let y = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) x += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) y -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) y += 1;
    if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    // Aim: the way you are running, or toward the mouse when you stand still.
    let aim = player ? Math.atan2(this.mouse.y - player.y, this.mouse.x - player.x) : 0;
    if (x !== 0 || y !== 0) aim = Math.atan2(y, x);
    const out = {
      x, y,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      pass: this.passQueued,
      shoot: this.shootQueued,
      aim,
    };
    this.passQueued = false;
    this.shootQueued = false;
    return out;
  }
}
