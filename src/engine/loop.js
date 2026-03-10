export class Loop {
  constructor(update, render) {
    this.update = update;
    this.render = render;
    this.last = 0;
    this.rafId = 0;
    this.running = false;
    this.boundTick = this.tick.bind(this);
  }

  start() {
    if (this.running) {
      return;
    }
    this.running = true;
    this.last = performance.now();
    this.rafId = requestAnimationFrame(this.boundTick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  tick(now) {
    if (!this.running) {
      return;
    }
    const dt = Math.min(0.033, (now - this.last) / 1000);
    this.last = now;
    this.update(dt, now);
    this.render();
    this.rafId = requestAnimationFrame(this.boundTick);
  }
}