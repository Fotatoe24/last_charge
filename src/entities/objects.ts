import type { TextId } from '../story/dialogue';

export type ObjSpec =
  | { kind: 'charger' | 'cleaner' | 'crew' | 'panel' | 'sealed'; x: number }
  | { kind: 'note' | 'log' | 'terminal'; x: number; text: TextId }
  | { kind: 'exit'; x: number; style: 'stairs' | 'hatch' | 'escape' };

interface ObjState {
  done: boolean;
  stripped: boolean;
  wasNear: boolean;
  pingT: number | null; // seconds since the signal was first heard (panel 14)
}
export type Obj = ObjSpec & ObjState;

export function spawnObject(spec: ObjSpec): Obj {
  return { ...spec, done: false, stripped: false, wasNear: false, pingT: null };
}
