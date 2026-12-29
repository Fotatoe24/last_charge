import type { Sound } from '../core/audio';
import type { SaveData } from '../core/save';
import { AREA_META, LOG_AREAS } from '../levels/areas';
import { AREA_NAMES, CHOICE_SUMMARY, choiceSentence, LOG_KINDS, speakerOf, TEXT } from '../story/dialogue';
import { collectKipLog } from './kiplog';
import { voiceLine, type VoiceLine } from '../story/voice';

export interface LogEntry {
  kind: keyof typeof LOG_KINDS;
  title: string;
  place: string;
  about: string; // what it is, or who is speaking
  text: string;
  sound?: Sound; // what a frequency sounds like
  line?: VoiceLine; // voice logs can be played again
}

/** Kip's own lines, as one entry. */
export function kipLogEntry({ flags }: SaveData): LogEntry | null {
  const lines = collectKipLog(flags.kipLog);
  const name = LOG_KINDS.kip;
  return lines.length ? { kind: 'kip', title: name, place: name, about: '', text: lines.join('\n') } : null;
}

const KIND_OF: Record<string, LogEntry['kind']> = {
  N: 'note',
  $: 'note',
  L: 'log',
  Z: 'log',
  W: 'walker',
  R: 'robot',
  '@': 'robot',
  Q: 'log',
};

/** Everything the player has read, heard and decided, in the order of the route. */
export function collectLogs(save: SaveData): LogEntry[] {
  const { resolved } = save.flags;
  const entries: LogEntry[] = [];
  for (const area of LOG_AREAS) {
    const place = AREA_NAMES[area];
    const add = (kind: LogEntry['kind'], text: string) =>
      entries.push({ kind, title: `${LOG_KINDS[kind]} · ${place}`, place, about: LOG_KINDS[kind], text });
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
      const about = speakerOf(line) ?? LOG_KINDS.voice;
      const title = `${LOG_KINDS.voice} · ${about} · ${place}`;
      entries.push({ kind: 'voice', title, place, about, text: line.text, line });
    }
    for (const id of resolved) {
      if (id.startsWith(`${area}.`) && id in CHOICE_SUMMARY) add('choice', choiceSentence(id));
    }
  }
  return entries;
}
