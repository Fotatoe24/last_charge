// Every spoken line, generated from docs/VOICE_SCRIPT.md. That file is the source of truth: change it first.

export type Voice =
  | 'narrator'
  | 'arceo'
  | 'tomas'
  | 'mae'
  | 'vos'
  | 'nell'
  | 'vesper'
  | 'rook'
  | 'warden'
  | 'answer'
  | 'aurora'
  | 'system';

/** Triggers that are not tied to one area. All others start with an area id. */
export const VOICE_EVENTS = [
  'intro',
  'charger',
  'batteryFull',
  'batteryLow',
  'batteryCritical',
  'shutdown',
  'finalChoice',
  'finalScene',
  'endingKeepCalling',
  'endingGarden',
  'endingWalkOn',
  'endingBothWake',
  'endingTrade',
  'epilogue',
  // Not built yet, see docs/STORYLINE.md
  'lighthouse',
  'antenna',
  'act4',
  'overload',
] as const;

/** The logs that count for the summary and for Vesper's greeting. */
export const COUNTED_LOGS = [
  'VO_ARCEO_01',
  'VO_ARCEO_02',
  'VO_TOMAS_01',
  'VO_MAE_01',
  'VO_MAE_02',
  'VO_SIGNAL_01',
  'VO_VOS_01',
  'VO_VOS_02',
  'VO_VOS_03',
  'VO_ARCEO_03',
] as const;

export interface VoiceLine {
  id: string;
  voice: Voice;
  text: string; // the subtitle
  trigger: string; // an event above, or "<area>.<object or moment>"
  radio?: boolean; // a recording: band-pass filter and faint static
  toy?: boolean; // Nell's toy recorder: a narrower filter and a little hiss
  faint?: boolean; // barely audible
}

const LINES = [
  {
    id: 'N_INTRO_01',
    voice: 'narrator',
    trigger: 'intro',
    text: "The world didn't end in fire. It went quiet.",
  },
  {
    id: 'N_INTRO_02',
    voice: 'narrator',
    trigger: 'intro',
    text: 'The people left the cities and walked north. The machines stayed, and kept doing their last jobs until their batteries ran out.',
  },
  {
    id: 'N_INTRO_03',
    voice: 'narrator',
    trigger: 'intro',
    text: 'Years later, in a storage room at the bottom of a tower, one of them woke up.',
  },
  {
    id: 'VO_ARCEO_01',
    voice: 'arceo',
    trigger: 'f2_break.T1',
    radio: true,
    text: "This is Dr. Lina Arceo, northern research station. If anyone hears this, come north. The cold slows the Quiet. The station still has power. We'll keep the lights on for you.",
  },
  {
    id: 'VO_ARCEO_02',
    voice: 'arceo',
    trigger: 'highway.radio',
    radio: true,
    text: "To anyone still in the cities: this is the northern station. Take the highway north, past the dam, over the pass. Bring water. Don't stop to rest in the cold. We are waiting for you.",
  },
  {
    id: 'VO_TOMAS_01',
    voice: 'tomas',
    trigger: 'dam.controlRoom',
    radio: true,
    text: "Day… I've stopped counting. Mae says I should log something useful, so: turbine three is singing again. That's useful. Power's still going north. Somebody up there owes us dinner.",
  },
  {
    id: 'VO_MAE_01',
    voice: 'mae',
    trigger: 'dam.gaugeRoom',
    radio: true,
    text: "Tomas thinks if he keeps joking, it won't be real. The roads are empty now. No more cars heading north. I keep checking the gauges like someone's going to thank us.",
  },
  {
    id: 'VO_MAE_02',
    voice: 'mae',
    trigger: 'dam.lastTerminal',
    radio: true,
    text: "The station called. They want us to come up while we still can. Tomas won't go, so I won't either. If we leave, the station goes dark. Somebody has to stay.",
  },
  {
    id: 'VO_SIGNAL_01',
    voice: 'vesper',
    trigger: 'dam.turningPoint',
    radio: true,
    text: 'This is V-SPR, caretaker unit, northern station. Still here. Still here. Still waiting. Still here.',
  },
  {
    id: 'VO_VOS_01',
    voice: 'vos',
    trigger: 'relay.towerBase',
    radio: true,
    text: 'Henrik Vos, relay station four. The camp passed six thousand people today. We have beds for four hundred. Lina says the cold buys us time. Time for what?',
  },
  {
    id: 'VO_VOS_02',
    voice: 'vos',
    trigger: 'relay.halfway',
    radio: true,
    text: "I've switched the relay off. Lina's transmitter still reaches the dam, but no farther. If she hates me for it, fine. I won't keep calling people to a place that can't save them.",
  },
  {
    id: 'VO_VOS_03',
    voice: 'vos',
    trigger: 'relay.booster',
    radio: true,
    text: "Three of the children woke up this morning. I don't know what it means. If anyone ever turns this relay back on… listen for them.",
  },
  {
    id: 'VO_ARCEO_03',
    voice: 'arceo',
    trigger: 'station.radioRoom',
    radio: true,
    text: "Vesper, listen to me. The cure didn't work, and I'm so tired. I need you to keep calling. Don't stop. Someone will come. And when they do… show them the seeds.",
  },
  {
    id: 'VO_SIGNAL_02',
    voice: 'vesper',
    trigger: 'finalScene',
    radio: true,
    faint: true,
    text: '…still… here…',
  },
  {
    id: 'VO_VOS_04',
    voice: 'vos',
    trigger: 'station.sealedTerminal',
    radio: true,
    text: 'Lina. I was wrong to leave, and right to be afraid. Both can be true. Keep the light on.',
  },
  {
    id: 'VO_VOS_05',
    voice: 'vos',
    trigger: 'lighthouse',
    radio: true,
    text: "We have to try. Forty of them are strong enough to travel. I won't wait for another winter.",
  },
  {
    id: 'VO_ARCEO_04',
    voice: 'arceo',
    trigger: 'antenna',
    radio: true,
    text: "Lina Arceo, last log. I've hidden this one in the dish, where Vesper won't look. I told Vesper the cure failed. It didn't, not for everyone. Henrik took the children south. If Vesper knew, it would want to follow them, and then no one would be calling for the rest. So I lied. Keep calling, old friend.",
  },
  {
    id: 'VO_AURORA_01',
    voice: 'aurora',
    trigger: 'antenna',
    radio: true,
    text: 'This is the Aurora, calling the northern station. Is anyone still there?',
  },
  {
    id: 'VO_NELL_01',
    voice: 'nell',
    trigger: 'halden.recorder',
    toy: true,
    text: "Pip! It's me. Mum says you can't come in the tent because you're too wet. So you wait here, okay? Good robot.",
  },
  {
    id: 'VO_NELL_02',
    voice: 'nell',
    trigger: 'halden.recorder',
    toy: true,
    text: "Pip, I drew you again. You're on the big box now, with the light on top. Dad says the light means they're still awake up there.",
  },
  {
    id: 'VO_NELL_03',
    voice: 'nell',
    trigger: 'halden.recorder',
    toy: true,
    text: "We're going up to the station today. You have to wait here and keep my coat dry. I'll come back. Promise. Wait for me, Pip.",
  },
  {
    id: 'VO_NELL_04',
    voice: 'nell',
    trigger: 'finalScene',
    toy: true,
    text: "Hi Pip. The robot up here is called Vesper. It's really, really tall. It says it'll look after us. Night night.",
  },
  {
    id: 'VO_VESPER_GREET_WARY',
    voice: 'vesper',
    trigger: 'station.radioRoom',
    text: 'Are you here for my parts?… I would understand. The cold makes us all hungry.',
  },
  {
    id: 'VO_VESPER_GREET_FRIEND',
    voice: 'vesper',
    trigger: 'station.radioRoom',
    text: "K1P. Rooftop crew, tower seven. You heard her voice too, didn't you? Then you know why I stayed.",
  },
  {
    id: 'VO_VESPER_GREET_STRANGER',
    voice: 'vesper',
    trigger: 'station.radioRoom',
    text: 'A signal. After all this time… Identify yourself, small one.',
  },
  {
    id: 'VO_VESPER_THANKS',
    voice: 'vesper',
    trigger: 'station.radioRoom',
    text: 'Thank you. That is the first warmth I have felt in years.',
  },
  {
    id: 'VO_VESPER_ORDER',
    voice: 'vesper',
    trigger: 'station.radioRoom',
    text: 'She told me to keep calling. So I called. Every hour, for nine years. You are the first to answer.',
  },
  {
    id: 'VO_VESPER_PIP',
    voice: 'vesper',
    trigger: 'station.radioRoom',
    text: 'That chip… it belongs to Pip. A girl called Nell used to sit by my window and draw. Every night she asked me if Pip was still waiting.',
  },
  {
    id: 'VO_VESPER_RELAY',
    voice: 'vesper',
    trigger: 'station.radioRoom',
    text: 'The relay is open again. My voice is reaching places it has not reached in years.',
  },
  {
    id: 'VO_VESPER_SEEDLING',
    voice: 'vesper',
    trigger: 'station.radioRoom',
    text: 'A living one. You carried it all this way… It can sit beside the others.',
  },
  {
    id: 'VO_VESPER_SEEDS',
    voice: 'vesper',
    trigger: 'station.radioRoom',
    text: 'These are the last seeds from the greenhouse. I kept them warm with what I had left.',
  },
  {
    id: 'VO_VESPER_TALK_01',
    voice: 'vesper',
    trigger: 'station.replyWheel',
    text: 'Your light is flickering. Low battery? …No? Then what are you trying to say?',
  },
  {
    id: 'VO_VESPER_TALK_02',
    voice: 'vesper',
    trigger: 'station.replyWheel',
    text: 'Are you afraid? It is all right. So was I, the first winter.',
  },
  {
    id: 'VO_VESPER_TALK_03',
    voice: 'vesper',
    trigger: 'act4',
    text: 'Two blinks. That means yes. …Yes. I am learning.',
  },
  {
    id: 'VO_VESPER_TALK_04',
    voice: 'vesper',
    trigger: 'act4',
    text: 'I do not have a word for that one. But I think I understand it.',
  },
  {
    id: 'VO_VESPER_BASEMENT',
    voice: 'vesper',
    trigger: 'act4',
    text: 'You found them. …I never asked where Rook got them. I did not want to know. Every hour, I spent one of them.',
  },
  {
    id: 'VO_VESPER_STORM',
    voice: 'vesper',
    trigger: 'station.climax',
    text: 'The generator. The storm has taken it. Without it, the seeds will freeze. And so will we.',
  },
  {
    id: 'VO_VESPER_SYNC',
    voice: 'vesper',
    trigger: 'station.climax',
    text: 'A sync link? Then we do not have to do this alone.',
  },
  { id: 'VO_VESPER_DOOR', voice: 'vesper', trigger: 'station.climax', text: 'I will hold the door. Go.' },
  {
    id: 'VO_VESPER_CARRY',
    voice: 'vesper',
    trigger: 'station.climax',
    text: 'Climb on. I can carry you across.',
  },
  {
    id: 'VO_VESPER_LEVER',
    voice: 'vesper',
    trigger: 'station.climax',
    text: 'My arm can reach the lever. Stand back.',
  },
  {
    id: 'VO_VESPER_DAM',
    voice: 'vesper',
    trigger: 'station.climax',
    text: 'Power… from the south. Someone kept the dam running.',
  },
  {
    id: 'VO_VESPER_RADIO',
    voice: 'vesper',
    trigger: 'station.climax',
    radio: true,
    text: 'I hear you. Opening the far door.',
  },
  {
    id: 'VO_VESPER_RESTORED',
    voice: 'vesper',
    trigger: 'station.generatorRestored',
    text: 'Power. Not much. Enough for one of us. Maybe.',
  },
  {
    id: 'VO_VESPER_CHOICE',
    voice: 'vesper',
    trigger: 'finalChoice',
    text: 'There is only enough for one machine. You came all this way. You choose.',
  },
  {
    id: 'VO_VESPER_CHOICE_TWO',
    voice: 'vesper',
    trigger: 'finalChoice',
    text: "The dam's power is still coming. There may be enough… for both of us.",
  },
  {
    id: 'VO_VESPER_CHOICE_TWO_ROOK',
    voice: 'vesper',
    trigger: 'finalChoice',
    text: "Rook's battery is still warm. There may be enough… for both of us.",
  },
  {
    id: 'VO_VESPER_ROOK',
    voice: 'vesper',
    trigger: 'finalChoice',
    text: 'I know that machine. It took the walkers apart, one by one. Now it offers itself.',
  },
  {
    id: 'VO_ROOK_TRAPPED',
    voice: 'rook',
    trigger: 'metro.M1',
    text: 'Unit detected. Small. Low value. Recover all usable parts. Recover all usable parts.',
  },
  {
    id: 'VO_ROOK_FREED',
    voice: 'rook',
    trigger: 'metro.M1',
    text: 'Load lifted. Logged. You are not on my list.',
  },
  { id: 'VO_ROOK_DARK', voice: 'rook', trigger: 'metro.M1', text: 'Parts recovered… by you. Logical.' },
  {
    id: 'VO_ROOK_RELAY',
    voice: 'rook',
    trigger: 'relay.tower',
    text: 'Copper. Good copper. Climb when the sky is quiet. I hold the ground. Payment for the metro.',
  },
  {
    id: 'VO_ROOK_DELIVERY',
    voice: 'rook',
    trigger: 'act4',
    text: 'Delivery for V-SPR. Fresh unit. As always.',
  },
  { id: 'VO_ROOK_ROOF', voice: 'rook', trigger: 'station.climax', text: 'Roof failing. I hold. Go.' },
  {
    id: 'VO_WARDEN_SCAN',
    voice: 'warden',
    trigger: 'station.warden',
    text: 'Quarantine in effect. Unit, return to your quarters.',
  },
  {
    id: 'VO_WARDEN_TRICK',
    voice: 'warden',
    trigger: 'station.warden',
    text: 'Lockdown lifted. Thank you for your patience.',
  },
  {
    id: 'VO_WARDEN_DOWN',
    voice: 'warden',
    trigger: 'station.warden',
    text: 'Power cell accepted. Standing down.',
  },
  {
    id: 'VO_VESPER_END_CALLING',
    voice: 'vesper',
    trigger: 'endingKeepCalling',
    text: 'I will keep calling. For both of us.',
  },
  {
    id: 'N_END_CALLING',
    voice: 'narrator',
    trigger: 'endingKeepCalling',
    text: "Kip's light went out in the radio room. In the spring, something green pushed up through the soil under the dome. And the signal kept calling.",
  },
  {
    id: 'VO_VESPER_END_GARDEN',
    voice: 'vesper',
    trigger: 'endingGarden',
    text: 'Let them have the warmth. We have had our turn.',
  },
  {
    id: 'N_END_GARDEN',
    voice: 'narrator',
    trigger: 'endingGarden',
    text: 'Two small lights faded in the greenhouse, side by side. Years later, the dome was full of leaves. No one was left to see it. But life had come back.',
  },
  {
    id: 'VO_VESPER_END_WALK',
    voice: 'vesper',
    trigger: 'endingWalkOn',
    text: 'Go. Take the seeds. Find someone.',
  },
  {
    id: 'N_END_WALK',
    voice: 'narrator',
    trigger: 'endingWalkOn',
    text: "Vesper's light went out. Kip walked south with a tray of seeds and a small signal of his own, still looking.",
  },
  {
    id: 'N_END_WALK_SPARK',
    voice: 'narrator',
    trigger: 'endingWalkOn',
    text: 'Spark flew ahead of him, blinking at every empty window.',
  },
  {
    id: 'VO_VESPER_END_BOTH',
    voice: 'vesper',
    trigger: 'endingBothWake',
    text: 'Two voices are louder than one.',
  },
  {
    id: 'N_END_BOTH',
    voice: 'narrator',
    trigger: 'endingBothWake',
    text: 'The station had just enough for two. They planted the seeds together, and the signal kept calling, now from two voices. Somewhere, someone might be listening.',
  },
  { id: 'VO_ROOK_TRADE', voice: 'rook', trigger: 'endingTrade', text: 'I took enough. This one I give.' },
  {
    id: 'VO_VESPER_END_TRADE',
    voice: 'vesper',
    trigger: 'endingTrade',
    text: 'Rest now. We will keep the light on.',
  },
  {
    id: 'N_END_TRADE',
    voice: 'narrator',
    trigger: 'endingTrade',
    text: "Rook's lights went out by the window. Kip and Vesper planted the seeds together, and the snow slowly covered the big machine that had finally given something back.",
  },
  { id: 'VO_ANSWER_01', voice: 'answer', trigger: 'epilogue', radio: true, text: 'Hello? Is someone there?' },
  {
    id: 'VO_ANSWER_02',
    voice: 'aurora',
    trigger: 'epilogue',
    radio: true,
    text: 'This is the Aurora. We hear you.',
  },
  {
    id: 'SYS_REBOOT',
    voice: 'system',
    trigger: 'b1_storage.start',
    text: 'System reboot. Battery four percent.',
  },
  { id: 'SYS_CHARGER', voice: 'system', trigger: 'charger', text: 'Charger connected.' },
  { id: 'SYS_FULL', voice: 'system', trigger: 'batteryFull', text: 'Battery full.' },
  { id: 'SYS_LOW', voice: 'system', trigger: 'batteryLow', text: 'Battery low.' },
  { id: 'SYS_CRITICAL', voice: 'system', trigger: 'batteryCritical', text: 'Battery critical.' },
  { id: 'SYS_SHUTDOWN', voice: 'system', trigger: 'shutdown', text: 'Shutting down.' },
  { id: 'SYS_CAPACITY', voice: 'system', trigger: 'f1_offices.R1', text: 'Capacity increased.' },
  { id: 'SYS_THRUSTER', voice: 'system', trigger: 'downtown.U1', text: 'Thruster online.' },
  { id: 'SYS_SOLAR', voice: 'system', trigger: 'highway.upgrade', text: 'Solar panel online.' },
  { id: 'SYS_SCANNER', voice: 'system', trigger: 'dam.upgrade', text: 'Scanner online.' },
  { id: 'SYS_HEATCOIL', voice: 'system', trigger: 'pass.upgrade', text: 'Heat coil online.' },
  { id: 'SYS_SYNC', voice: 'system', trigger: 'dam.syncLink', text: 'Sync link found.' },
  { id: 'SYS_ARM', voice: 'system', trigger: 'metro.U1', text: 'Arm repaired. Magnet grip online.' },
  { id: 'SYS_BOOSTER', voice: 'system', trigger: 'relay.booster', text: 'Signal booster online.' },
  { id: 'SYS_RELAY', voice: 'system', trigger: 'relay.relay', text: 'Relay restored.' },
  {
    id: 'SYS_OVERLOAD',
    voice: 'system',
    trigger: 'overload',
    text: 'Overload. Cooling down.',
  },
  {
    id: 'SYS_OVERLOAD_READY',
    voice: 'system',
    trigger: 'overload',
    text: 'Overload ready.',
  },
  { id: 'SYS_TASK_PANEL', voice: 'system', trigger: 'roof.arrival', text: 'New task: clean panel fourteen.' },
  { id: 'SYS_TASK_SOURCE', voice: 'system', trigger: 'roof.signal', text: 'New task: find source.' },
  { id: 'SYS_TASK_STOP', voice: 'system', trigger: 'dam.turningPoint', text: "New task: don't let it stop." },
  { id: 'SYS_TASK_SOMEONE', voice: 'system', trigger: 'endingWalkOn', text: 'New task: find someone.' },
] as const satisfies readonly VoiceLine[];

export type VoiceId = (typeof LINES)[number]['id'];
export const VOICE_LINES: readonly VoiceLine[] = LINES;
/** Lines of the generator hall, loaded when Kip walks in so that they start on time. */
export const HALL_LINES: readonly VoiceId[] = [
  'VO_VESPER_SYNC',
  'VO_VESPER_DOOR',
  'VO_VESPER_CARRY',
  'VO_VESPER_LEVER',
  'VO_VESPER_DAM',
  'VO_VESPER_RADIO',
  'VO_VESPER_RESTORED',
  'VO_ROOK_ROOF',
];
export const INTRO_CARDS: readonly VoiceId[] = ['N_INTRO_01', 'N_INTRO_02', 'N_INTRO_03'];

const byId = new Map<string, VoiceLine>(LINES.map((l) => [l.id, l]));
export function voiceLine(id: VoiceId): VoiceLine {
  return byId.get(id)!;
}
