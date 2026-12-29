import { CAMERA, VIEW_COLS } from './tuning';

/** Eases the camera's left edge toward its target and keeps it inside the level. */
export function followCamera(
  cam: number,
  kipX: number,
  worldWidth: number,
  dt: number,
  lookAhead = 0,
): number {
  const target = kipX + 0.5 + lookAhead - VIEW_COLS * CAMERA.anchor;
  const next = cam + (target - cam) * Math.min(1, dt * CAMERA.follow);
  return Math.max(0, Math.min(worldWidth - VIEW_COLS, next));
}
