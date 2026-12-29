import { LOOP } from './tuning';

/** Turns uneven frame times into whole fixed steps, carrying the remainder over. */
export class FixedStep {
  private acc = 0;

  advance(frameTime: number, step: (dt: number) => void): void {
    this.acc += Math.min(LOOP.maxFrame, Math.max(0, frameTime));
    while (this.acc >= LOOP.step) {
      step(LOOP.step);
      this.acc -= LOOP.step;
    }
  }
}

export function startLoop(beforeFrame: () => void, step: (dt: number) => void, render: () => void): void {
  const fixed = new FixedStep();
  let last = performance.now();
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    beforeFrame();
    fixed.advance((now - last) / 1000, step);
    last = now;
    render();
  };
  requestAnimationFrame(frame);
}
