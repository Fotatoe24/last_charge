// All player-facing text, keyed by id.

export const AREA_NAMES = {
  storage: 'B1 · Storage room',
  office: 'F1 · Offices',
  break: 'F2 · Break room',
  server: 'F3 · Server room',
  roof: 'Roof · Panel 14',
  endless: 'Endless rooftops',
} as const;

export const TASKS = {
  reachCharger: 'Reach the charger',
  climbStairs: 'Climb the stairs',
  climbRoof: 'Climb to the roof',
  findHatch: 'Find the roof hatch',
  cleanPanel: 'Clean panel 14',
  findSource: 'FIND SOURCE',
  endless: 'Go as far as you can',
} as const;

export const TEXT = {
  // Area intros
  b1_intro: 'SYSTEM REBOOT. Battery 4%. Find power before you shut down again.',
  b1_hint: '← → walk · Space hop · E use. Stand at a charger to refill.',
  f1_intro: 'F1. Empty desks. Nobody has been here in a long time.',
  f2_intro: 'F2. The floor has caved in. Mind the gaps.',
  f3_intro: 'F3. The lights are out. Kip’s own glow is the only light, and it fades with the battery.',
  roof_intro: 'The roof. Your old job is still waiting: panel 14.',

  // Notes and logs
  f1_note: 'A cold coffee and a note: “Back Monday.” The date on it is years old.',
  f2_arceo: 'VOICE LOG, Dr. Arceo: “If anyone hears this, come north. The station still has power.”',
  f3_tasklog: 'TASK LOG: “SYNC LINK: missing.” Something Kip used to have.',
  f3_sealed: 'A sealed room, high above. Too far to hop. Come back with a thruster.',

  // Choices
  cleaner_strip: '+25% battery capacity. It feels wrong. And necessary.',
  cleaner_leave: 'You straighten its brush and move on.',
  crew_strip: '+15% charge. Sorry, team.',
  crew_leave: 'You leave them facing the sunrise.',

  // Events
  charger: 'Charger: save point. Stand still here until the battery is full.',
  fell: 'Kip fell a floor and climbed back up. −3% battery.',
  panel_clean:
    'Panel 14: clean. Then, on the old work radio: a faint repeating ping from the north. Something else is still running.',
  panel_dirty: 'Not yet. Panel 14 still needs cleaning.',

  // Endless
  endless_intro: 'Endless rooftops. Grab battery cells, find chargers, don’t fall.',
  endless_charger: 'Charger: +45%.',
  thruster_online: 'THRUSTER ONLINE. Press jump again in the air and hold it. Burns 14% a second.',
} as const;
export type TextId = keyof typeof TEXT;

export const leaveWarning = (pct: number) =>
  `Battery only ${pct}%. The next charger may be far. Going back to top up is safer.`;

export const PROMPTS = {
  read: 'E · read',
  play: 'E · play voice log (−2%)',
  strip: 'E · strip its battery    Q · leave it',
  clean: 'Hold E · clean panel 14',
} as const;

export const LABELS = {
  stairs: 'Stairs up',
  hatch: 'Roof hatch',
  escape: 'Fire escape',
  sealed: 'Needs thruster',
  panel: 'Panel 14',
} as const;

export const HUD = {
  distance: 'Distance',
  metres: (m: number) => `${m} m`,
  task: (task: string) => `TASK: ${task}`,
  capacity: (cap: number) => `capacity ${cap}`,
  thruster: 'Thruster online',
} as const;

export const CHOICE_SUMMARY = {
  cleaner_strip: 'stripped the cleaner',
  cleaner_leave: 'left the cleaner whole',
  crew_strip: 'stripped your old crew',
  crew_leave: 'left your crew in peace',
} as const;
export type ChoiceId = keyof typeof CHOICE_SUMMARY;

export const SCREENS = {
  title: 'Last Charge',
  titleText:
    'A small maintenance robot wakes up years after the world went quiet, with 4% battery and a faint signal somewhere north.',
  story: 'Story · Act 1',
  endless: 'Endless rooftops',
  best: (m: number) => `Endless best: ${m} m`,
  retry: 'Try again',
  menu: 'Menu',
  playEndless: 'Play Endless',

  shutdownTitle: 'Kip shut down',
  shutdownText: (area: string) => `The battery hit 0% on ${area}. Reboot at the last charger with 30%.`,
  fellTitle: 'Kip fell',
  powerTitle: 'Out of power',
  runText: (m: number, best: number, isBest: boolean) =>
    `Kip made it ${m} m across the rooftops.` + (isBest ? ' New best!' : ` Best: ${best} m.`),

  actTitle: 'Act 1 complete',
  actText: (choices: readonly ChoiceId[], logs: number) => {
    const made = choices.map((c) => CHOICE_SUMMARY[c]).join(' and ');
    return (
      'Kip climbs down the fire escape and heads north, toward the signal. ' +
      (made ? `You ${made}. ` : '') +
      `Voice logs heard: ${logs}.`
    );
  },
} as const;

/** Controls shown on the title screen: [keys, what they do]. */
export const CONTROLS_HELP: readonly (readonly [readonly string[], string])[] = [
  [['←', '→'], 'walk'],
  [['Space'], 'hop'],
  [['E'], 'use / strip'],
  [['Q'], 'leave it'],
  [['Esc'], 'menu'],
];

export const TOUCH_LABELS = {
  left: ['◀', 'Move left'],
  right: ['▶', 'Move right'],
  act: ['E', 'Use'],
  alt: ['Q', 'Leave it'],
  jump: ['⤒', 'Jump'],
  pause: ['II', 'Menu'],
} as const;
