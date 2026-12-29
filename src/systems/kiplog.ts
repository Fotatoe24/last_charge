import { KIP_LOG } from '../core/tuning';
import type { Game } from '../game';
import { KIP_LOGS, type KipLogId } from '../story/dialogue';

interface LogLine {
  id: KipLogId;
  age: number;
}

/** What Kip writes about himself: short system lines under the task, one at a time. */
export class KipLog {
  readonly lines: LogLine[] = [];
  private queue: KipLogId[] = [];
  private gap = 0;

  add(id: KipLogId): void {
    this.queue.push(id);
  }
  clear(): void {
    this.lines.length = this.queue.length = 0;
    this.gap = 0;
  }
  update(dt: number): void {
    for (const line of this.lines) line.age += dt;
    if (this.lines.length && this.lines[0].age > KIP_LOG.life) this.lines.shift();
    this.gap -= dt;
    if (this.gap > 0 || !this.queue.length) return;
    this.gap = KIP_LOG.gap;
    this.lines.push({ id: this.queue.shift()!, age: 0 });
    if (this.lines.length > KIP_LOG.shown) this.lines.shift();
  }
}

/** Writes lines Kip has not written before. They are kept in the save, so the Logs screen can show them. */
export function think(game: Game, ...ids: KipLogId[]): void {
  const { kipLog } = game.save.flags;
  for (const id of ids) {
    if (kipLog.includes(id)) continue;
    kipLog.push(id);
    game.kipLog.add(id);
  }
}

/** Writes a line again, also when Kip has written it before. */
export function thinkAgain(game: Game, id: KipLogId): void {
  if (!game.save.flags.kipLog.includes(id)) think(game, id);
  else game.kipLog.add(id);
}

/** How a dead robot reads to Kip depends on how many he has taken apart. */
export const unitLog = (game: Game): KipLogId =>
  game.save.flags.salvageCount >= KIP_LOG.usedTo ? 'unitUsable' : 'unitUnfinished';

export const collectKipLog = (written: readonly string[]): string[] =>
  written.filter((id): id is KipLogId => id in KIP_LOGS).map((id) => KIP_LOGS[id]);
