import type { SaveData } from '../core/save';
import { AREA_META, AREA_ORDER } from '../levels/areas';
import { AREA_NAMES, CHOICE_SUMMARY, choiceSentence, LOG_KINDS, TEXT } from '../story/dialogue';

export interface LogEntry {
  kind: keyof typeof LOG_KINDS;
  title: string;
  text: string;
}

const KIND_OF: Record<string, LogEntry['kind']> = { N: 'note', L: 'log', T: 'terminal', Z: 'log' };

/** Everything the player has read, heard and decided, in the order of the route. */
export function collectLogs(save: SaveData): LogEntry[] {
  const { resolved } = save.flags;
  const entries: LogEntry[] = [];
  for (const area of AREA_ORDER) {
    const add = (kind: LogEntry['kind'], text: string) =>
      entries.push({ kind, title: `${LOG_KINDS[kind]} · ${AREA_NAMES[area]}`, text });
    for (const [marker, text] of Object.entries(AREA_META[area]?.texts ?? {})) {
      if (resolved.includes(`${area}.${marker}`)) add(KIND_OF[marker[0]], TEXT[text]);
    }
    for (const id of resolved) {
      if (id.startsWith(`${area}.`) && id in CHOICE_SUMMARY) add('choice', choiceSentence(id));
    }
  }
  return entries;
}
