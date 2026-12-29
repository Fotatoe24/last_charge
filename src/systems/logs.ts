import type { SaveData } from '../core/save';
import { AREA_META, AREA_ORDER } from '../levels/areas';
import { AREA_NAMES, CHOICE_SUMMARY, choiceSentence, LOG_KINDS, speakerOf, TEXT } from '../story/dialogue';
import { voiceLine, type VoiceLine } from '../story/voice';

export interface LogEntry {
  kind: keyof typeof LOG_KINDS;
  title: string;
  text: string;
  line?: VoiceLine; // voice logs can be played again
}

const KIND_OF: Record<string, LogEntry['kind']> = { N: 'note', L: 'log', Z: 'log', W: 'walker' };

/** Everything the player has read, heard and decided, in the order of the route. */
export function collectLogs(save: SaveData): LogEntry[] {
  const { resolved } = save.flags;
  const entries: LogEntry[] = [];
  for (const area of AREA_ORDER) {
    const place = AREA_NAMES[area];
    const add = (kind: LogEntry['kind'], text: string) =>
      entries.push({ kind, title: `${LOG_KINDS[kind]} · ${place}`, text });
    const meta = AREA_META[area];
    for (const [marker, text] of Object.entries(meta?.texts ?? {})) {
      if (resolved.includes(`${area}.${marker}`)) add(KIND_OF[marker[0]], TEXT[text]);
    }
    for (const id of [
      ...Object.values(meta?.voices ?? {}),
      ...(meta?.recorder ?? []),
      ...(area === 'station' ? (['VO_ARCEO_03'] as const) : []),
    ]) {
      if (!save.flags.logsHeard.includes(id)) continue;
      const line = voiceLine(id);
      const title = `${LOG_KINDS.voice} · ${speakerOf(line)} · ${place}`;
      entries.push({ kind: 'voice', title, text: line.text, line });
    }
    for (const id of resolved) {
      if (id.startsWith(`${area}.`) && id in CHOICE_SUMMARY) add('choice', choiceSentence(id));
    }
  }
  return entries;
}
