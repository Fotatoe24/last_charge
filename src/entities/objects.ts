import { AREA_META, type AreaId } from '../levels/areas';
import type { TextId } from '../story/dialogue';
import type { VoiceId } from '../story/voice';
import type { Level, Marker } from '../world/parser';

type Shape =
  | { kind: 'charger' | 'cleaner' | 'crew' | 'panel' }
  | { kind: 'note' | 'log' | 'sealed'; text: TextId }
  | { kind: 'terminal'; voice: VoiceId }
  | { kind: 'exit'; style: 'stairs' | 'hatch' | 'escape' };

export type Obj = Shape & {
  id: string; // unique in the whole game, such as "f1_offices.R1"
  x: number;
  floor: number; // row of the surface it stands on
  done: boolean;
  stripped: boolean;
  wasNear: boolean;
  full: boolean; // charger: the battery was already full here
  pingT: number | null; // seconds since the signal was first heard (panel 14)
};

const TEXT_KINDS = { N: 'note', L: 'log', Z: 'sealed' } as const;

function shapeOf(level: Level, m: Marker): Shape {
  switch (m.char) {
    case 'C':
      return { kind: 'charger' };
    case 'R':
      return { kind: 'cleaner' };
    case 'K':
      return { kind: 'crew' };
    case 'P':
      return { kind: 'panel' };
    case 'X':
      return { kind: 'exit', style: 'stairs' };
    case 'H':
      return { kind: 'exit', style: 'hatch' };
    case 'E':
      return { kind: 'exit', style: 'escape' };
    case 'T': {
      const voice = AREA_META[level.id as AreaId]?.voices?.[m.name];
      if (!voice) throw new Error(`Level ${level.id}: no voice log for ${m.name} in areas.ts`);
      return { kind: 'terminal', voice };
    }
    case 'N':
    case 'L':
    case 'Z': {
      const text = AREA_META[level.id as AreaId]?.texts?.[m.name];
      if (!text) throw new Error(`Level ${level.id}: no text for ${m.name} in areas.ts`);
      return { kind: TEXT_KINDS[m.char], text };
    }
    default:
      throw new Error(`Level ${level.id}: object "${m.char}" is not built yet`);
  }
}

export function createObject(id: string, shape: Shape, x: number, floor: number): Obj {
  return { ...shape, id, x, floor, done: false, stripped: false, wasNear: false, full: false, pingT: null };
}

/** Creates a level's objects. Ones the player already used come back used. */
export function spawnObjects(level: Level, resolved: readonly string[]): Obj[] {
  return level.markers.map((m) => {
    const o = createObject(`${level.id}.${m.name}`, shapeOf(level, m), m.x, m.y + 1);
    o.stripped = resolved.includes(`${o.id}#strip`);
    o.done = o.stripped || resolved.includes(`${o.id}#leave`) || resolved.includes(o.id);
    return o;
  });
}
