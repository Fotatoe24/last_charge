import { SCOUT } from './tuning';
import { newStorySave, type SaveData } from './save';
import { LEVELS, type AreaId } from '../levels/areas';
import { deliveredId, isTrip, partId, toldId, TRIPS } from '../systems/trips';
import { COUNTED_LOGS } from '../story/voice';

/** What the debug menu (`?debug` in the URL) can set. */
export interface DebugOptions {
  upgrades: SaveData['upgrades'];
  salvageCount: number;
  sharedDrone: boolean;
  damFixed: boolean;
  tookRadio: boolean;
  rookFreed: boolean;
  relayOn: boolean;
  pipCarried: boolean;
  tookDelivery: boolean;
  package104: boolean; // in Kip's hands
  seedling: boolean;
  truthFound: boolean;
  crewSpared: boolean; // their ID tags, not their batteries
  partsFound: boolean; // the three generator parts, the last one not yet shown to Vesper
  allLogs: boolean;
  run: string;
}

export const debugDefaults = (): DebugOptions => ({
  upgrades: {
    thruster: true,
    solar: true,
    scanner: true,
    heatCoil: true,
    syncLink: true,
    arm: true,
    booster: true,
    tuner: true,
    overload: true,
  },
  salvageCount: 0,
  sharedDrone: true,
  damFixed: true,
  tookRadio: false,
  rookFreed: false,
  relayOn: false,
  pipCarried: false,
  tookDelivery: false,
  package104: false,
  seedling: false,
  truthFound: false,
  crewSpared: false,
  partsFound: false,
  allLogs: false,
  run: '',
});

/** A save at the start of `area`. `choice` is the radio room with the generator running. */
export function debugSave(old: SaveData, target: AreaId | 'choice', options: DebugOptions): SaveData {
  const area = target === 'choice' ? 'station' : target;
  const level = LEVELS.get(area)!;
  const {
    upgrades,
    salvageCount,
    sharedDrone,
    damFixed,
    tookRadio,
    rookFreed,
    relayOn,
    pipCarried,
    tookDelivery,
    package104,
    seedling,
    truthFound,
    crewSpared,
    partsFound,
    allLogs,
  } = options;
  const stormed = target === 'choice' || area.startsWith('hall');
  const met = stormed || isTrip(area) || partsFound;
  const at = target === 'choice' ? level.markers.filter((m) => m.char === 'C').at(-1)! : level.spawn;
  const capacity = upgrades.solar ? 125 : 100;
  return {
    ...newStorySave(old, options.run),
    area,
    furthest: 'station',
    checkpoint: { area, x: at.x },
    charge: capacity,
    capacity,
    upgrades: { ...upgrades },
    task: level.task,
    flags: {
      salvageCount,
      sharedDrone,
      sparkCharge: SCOUT.units,
      overheated: false,
      damFixed,
      tookRadio,
      relayOn,
      pipCarried,
      tookDelivery,
      rookState: rookFreed ? 'freed' : 'none',
      crewState: crewSpared ? 'tags' : 'none',
      wardenMethod: !met ? 'none' : upgrades.thruster ? 'sneak' : 'thruster',
      packageDelivered: false,
      seedling,
      truthFound,
      kipLog: [],
      logsHeard: allLogs ? [...COUNTED_LOGS] : [],
      resolved: [
        ...(package104 ? ['highway.@1#take'] : []),
        ...(met ? ['station.M1#sneak', 'station.Y1'] : []),
        ...(stormed ? ['station.storm'] : []),
        ...(stormed || (partsFound && !isTrip(area))
          ? TRIPS.flatMap((t) => [
              partId(t),
              deliveredId(t),
              ...(stormed || t !== 'antenna' ? [toldId(t)] : []),
            ])
          : []),
        ...(target === 'choice' ? ['station.power'] : []),
      ],
    },
  };
}
