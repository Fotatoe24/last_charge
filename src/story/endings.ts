import type { SaveData } from '../core/save';
import type { VoiceId } from './voice';

export const ENDING_ORDER = ['calling', 'garden', 'walk', 'trade', 'both'] as const;
export type EndingId = (typeof ENDING_ORDER)[number];

/** The most robots Kip may have stripped for the hidden ending. */
const MAX_SALVAGE = 1;

export function availableEndings({ flags }: SaveData): EndingId[] {
  const both = (flags.damFixed || flags.tookDelivery) && flags.salvageCount <= MAX_SALVAGE;
  const trade = flags.rookState === 'freed';
  return ENDING_ORDER.filter((id) => (id !== 'both' || both) && (id !== 'trade' || trade));
}

/** How Vesper asks the last question. If Rook is there, it has an offer of its own. */
export function choiceLines(save: SaveData): VoiceId[] {
  const options = availableEndings(save);
  const forTwo = save.flags.damFixed ? 'VO_VESPER_CHOICE_TWO' : 'VO_VESPER_CHOICE_TWO_ROOK';
  return [
    options.includes('both') ? forTwo : 'VO_VESPER_CHOICE',
    ...(options.includes('trade') ? (['VO_VESPER_ROOK'] as const) : []),
  ];
}

/** Every piece of what Kip forgot: the task log, the crew's log in the sealed room, and the crew itself. */
export const foundMemory = ({ flags }: SaveData): boolean =>
  ['f3_server.L1', 'f3_server.Z1', 'pass.K1'].every((id) => flags.resolved.includes(id));

/** After these the signal goes on, so someone can answer it, if the relay carries it far enough. */
export const hasEpilogue = (id: EndingId, { flags }: SaveData): boolean =>
  flags.relayOn && (id === 'calling' || id === 'trade' || id === 'both');
/** How the epilogue is remembered in `endingsSeen`. */
export const EPILOGUE_SEEN = 'answers';

/** What Vesper says in the scene itself. */
export const SCENE_LINES: Record<EndingId, VoiceId> = {
  calling: 'VO_VESPER_END_CALLING',
  garden: 'VO_VESPER_END_GARDEN',
  walk: 'VO_VESPER_END_WALK',
  trade: 'VO_VESPER_END_TRADE',
  both: 'VO_VESPER_END_BOTH',
};

/** What the narrator says over the closing card. */
export function closingLines(id: EndingId, { flags }: SaveData): VoiceId[] {
  switch (id) {
    case 'calling':
      return ['N_END_CALLING'];
    case 'garden':
      return ['N_END_GARDEN'];
    case 'walk':
      return flags.sharedDrone ? ['N_END_WALK', 'N_END_WALK_SPARK'] : ['N_END_WALK'];
    case 'trade':
      return ['N_END_TRADE'];
    case 'both':
      return ['N_END_BOTH'];
  }
}
