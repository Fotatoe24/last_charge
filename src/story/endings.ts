import type { SaveData } from '../core/save';
import type { VoiceId } from './voice';

export const ENDING_ORDER = ['calling', 'garden', 'walk', 'both'] as const;
export type EndingId = (typeof ENDING_ORDER)[number];

/** The most robots Kip may have stripped for the hidden ending. */
const MAX_SALVAGE = 1;

export function availableEndings({ flags }: SaveData): EndingId[] {
  const both = flags.damFixed && flags.salvageCount <= MAX_SALVAGE;
  return ENDING_ORDER.filter((id) => id !== 'both' || both);
}

/** How Vesper asks the last question. */
export const choiceLine = (save: SaveData): VoiceId =>
  availableEndings(save).includes('both') ? 'VO_VESPER_CHOICE_TWO' : 'VO_VESPER_CHOICE';

/** What Vesper says in the scene itself. */
export const SCENE_LINES: Record<EndingId, VoiceId> = {
  calling: 'VO_VESPER_END_CALLING',
  garden: 'VO_VESPER_END_GARDEN',
  walk: 'VO_VESPER_END_WALK',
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
    case 'both':
      return ['N_END_BOTH'];
  }
}
