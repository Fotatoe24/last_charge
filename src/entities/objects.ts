import { AREA_META, type AreaId, type Look, type Upgrade } from '../levels/areas';
import type { TextId } from '../story/dialogue';
import type { VoiceId } from '../story/voice';
import type { Level, Marker } from '../world/parser';

type Shape =
  | { kind: 'charger' | 'cleaner' | 'crew' | 'panel' | 'cell' | 'spark' | 'gate' | 'vent' }
  | { kind: 'upgrade'; upgrade: Upgrade }
  | { kind: 'note' | 'log' | 'sealed'; text: TextId }
  | { kind: 'terminal'; voice: VoiceId }
  | { kind: 'exit'; style: 'stairs' | 'hatch' | 'escape' | 'road' | 'damRoad' | 'passRoad' };

export type Obj = Shape & {
  id: string; // unique in the whole game, such as "f1_offices.R1"
  x: number;
  look?: Look;
  floor: number; // row of the surface it stands on
  done: boolean;
  stripped: boolean;
  left: boolean; // the player chose to leave it
  progress: number; // seconds of holding E so far (gate wheel)
  wasNear: boolean;
  wet: boolean; // stands in water: a charger here is shorted out
  full: boolean; // charger: the battery was already full here
  pingT: number | null; // seconds since the signal was first heard (panel 14)
};

const TEXT_KINDS = { N: 'note', L: 'log', Z: 'sealed' } as const;

function shapeOf(level: Level, m: Marker): Shape {
  const meta = AREA_META[level.id as AreaId];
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
      return { kind: 'exit', style: meta?.exit ?? 'escape' };
    case '+':
      return { kind: 'cell' };
    case 'D':
      return { kind: 'spark' };
    case 'G':
      return { kind: 'gate' };
    case 'V':
      return { kind: 'vent' };
    case 'U': {
      const upgrade = meta?.upgrades?.[m.name];
      if (!upgrade) throw new Error(`Level ${level.id}: no upgrade for ${m.name} in areas.ts`);
      return { kind: 'upgrade', upgrade };
    }
    case 'T': {
      const voice = meta?.voices?.[m.name];
      if (!voice) throw new Error(`Level ${level.id}: no voice log for ${m.name} in areas.ts`);
      return { kind: 'terminal', voice };
    }
    case 'N':
    case 'L':
    case 'Z': {
      const text = meta?.texts?.[m.name];
      if (!text) throw new Error(`Level ${level.id}: no text for ${m.name} in areas.ts`);
      return { kind: TEXT_KINDS[m.char], text };
    }
    default:
      throw new Error(`Level ${level.id}: object "${m.char}" is not built yet`);
  }
}

export function createObject(id: string, shape: Shape, x: number, floor: number): Obj {
  return {
    ...shape,
    id,
    x,
    floor,
    done: false,
    stripped: false,
    left: false,
    progress: 0,
    wasNear: false,
    wet: false,
    full: false,
    pingT: null,
  };
}

/** Creates a level's objects. Ones the player already used come back used. */
export function spawnObjects(level: Level, resolved: readonly string[]): Obj[] {
  return level.markers.map((m) => {
    const o = createObject(`${level.id}.${m.name}`, shapeOf(level, m), m.x, m.y + 1);
    o.look = AREA_META[level.id as AreaId]?.looks?.[m.name];
    o.wet = level.grid[m.y][m.x] === '~';
    o.stripped = resolved.includes(`${o.id}#strip`);
    o.left = resolved.includes(`${o.id}#leave`);
    o.done = resolved.some((entry) => entry === o.id || entry.startsWith(`${o.id}#`));
    return o;
  });
}
