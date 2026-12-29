// All player-facing text, keyed by id. Spoken lines are in voice.ts.

import type { Voice, VoiceLine } from './voice';

export const AREA_NAMES = {
  b1_storage: 'B1 · Storage room',
  f1_offices: 'F1 · Offices',
  f2_break: 'F2 · Break room',
  f3_server: 'F3 · Server room',
  roof: 'Roof · Panel 14',
  downtown: 'Flooded downtown',
  metro: 'The metro',
  highway: 'Highway and suburbs',
  scrapyard: 'The scrapyard',
  dam: 'Hydro dam',
  relay: 'Relay hill',
  pass: 'Frozen pass',
  halden: 'Port Halden',
  station: 'Research station',
  basement: 'The basement',
  lighthouse: 'The lighthouse',
  antenna: 'Antenna field',
  hall: 'Generator hall',
  hall_duo: 'Generator hall',
} as const;

export const TASKS = {
  reachCharger: 'Reach the charger',
  climbStairs: 'Climb the stairs',
  climbRoof: 'Climb to the roof',
  findHatch: 'Find the roof hatch',
  cleanPanel: 'Clean panel 14',
  findSource: 'FIND SOURCE',
  dontStop: 'DON’T LET IT STOP',
  keepVesper: 'KEEP VESPER RUNNING',
  keepVesperDoubt: 'KEEP VESPER RUNNING…?',
  unassigned: 'UNASSIGNED',
  findSomeone: 'FIND SOMEONE',
  endless: 'Go as far as you can',
} as const;
export type TaskId = keyof typeof TASKS;

/** What Kip writes about himself. He never speaks, so these short lines are all he says. */
export const KIP_LOGS = {
  gap: 'MEMORY: GAP DETECTED.',
  people: 'PEOPLE: NOT FOUND.',
  nextUnknown: 'NEXT TASK: UNKNOWN.',
  facingNorth: 'WHY ARE THEY ALL FACING NORTH?',
  goneNorth: 'QUERY: “GONE NORTH” = ?',
  crewFound: 'CREW: FOUND.',
  memoryRestored: 'MEMORY: RESTORED.',
  crewStatus: 'CREW STATUS: 0%.',
  crewNames: 'K2R. K3L. K4T. K5M. LOGGED.',
  signalSecond: 'SIGNAL 2: STRONGER. CLOSER.',
  signalFalse: 'SIGNAL 2: NOT A CALL. BAIT.',
  shells: 'DELIVER TO: V-SPR. V-SPR = ?',
  packagePending: 'PACKAGE 104: RECIPIENT NOT FOUND.',
  packageDelivered: 'PACKAGE 104: DELIVERED.',
  overLimit: 'SAFE OUTPUT: EXCEEDED. DAMAGE: NONE.',
  threeSteps: 'UNIT: 3 STEPS FARTHER.',
  crewUsable: '4 UNITS AT 0%. PARTS: USABLE.',
  vesperFound: 'VESPER: FOUND.',
  notAlone: 'K1P: NOT ALONE.',
  unitUsable: 'UNIT AT 0%. PARTS: USABLE.',
  unitUnfinished: 'UNIT AT 0%. TASK: UNFINISHED.',
  sparkBehind: 'SPARK: 3 M BEHIND.',
  sparkAhead: 'SPARK: 3 M AHEAD.',
  heardAlarm: 'AUDIO: CAR ALARM.',
  notAlarm: 'CORRECTION: SPARK.',
  heardBell: 'AUDIO: DOORBELL. DOOR: NONE.',
  heardVoice: 'AUDIO: DR. ARCEO. SOURCE: SPARK.',
  audioUnknown: 'AUDIO: UNKNOWN.',
  audioStillUnknown: 'AUDIO: STILL UNKNOWN.',
  sparkBrave: 'SPARK: READY.',
  sparkMark: 'SPARK: SAME MARK. QUERY.',
  shellCount: 'SHELLS COUNTED: 214.',
  signalCost: 'COST OF SIGNAL: 214 UNITS.',
  signalCostMore: 'COST OF SIGNAL: 215 UNITS.',
  noMoreUnits: 'COLLECTION: ENDED. BY K1P.',
  aurora: 'SIGNAL 3: FROM THE SOUTH.',
  truth: 'VESSEL AURORA: ARRIVED. PEOPLE: FOUND?',
  keepCalling: 'TASK: KEEP CALLING.',
  byKip: 'ASSIGNED BY: K1P.',
} as const;
export type KipLogId = keyof typeof KIP_LOGS;
/** Above the last question. The first line only if Kip found every piece of his memory. */
export const BUILT_FOR = 'BUILT FOR: PANEL 14.';

export const TEXT = {
  // Area intros
  b1_intro: 'SYSTEM REBOOT. Battery 4%. Find power before you shut down again.',
  b1_hint: '{left} {right} walk · {jump} hop · {act} use. Stand at a charger to refill.',
  f1_intro: 'F1. Empty desks. Nobody has been here in a long time.',
  f2_intro: 'F2. The floor has caved in. Mind the gaps.',
  f3_intro: 'F3. The lights are out. Kip’s own glow is the only light, and it fades with the battery.',
  roof_intro: 'The roof. Your old job is still waiting: panel 14.',

  downtown_intro: 'Flooded downtown. The streets are under water. The signal comes from the north.',
  metro_intro: 'The metro. No sun, and no chargers in the tunnels. Fill up here first.',
  highway_intro: 'The highway. Every car points north. None of them got there.',
  scrapyard_intro: 'A scrapyard, as big as a town. Nobody is here, but the machines never stopped.',
  dam_intro: 'The hydro dam. The lights are on. Something here is still running.',
  relay_intro: 'Relay hill. The storm here never stops. It keeps the chargers full, for free.',
  relay_hint: 'Lightning runs through anything metal. It hums before a strike. Be off it by then.',
  pass_intro:
    'The frozen pass. The cold doubles every drain and stiffens Kip’s joints. Go from one warm vent to the next.',
  halden_intro:
    'Port Halden. Thousands waited here, under the light of the station. The lanterns are still on.',
  station_intro: 'The research station. Snow up to the windows. Inside, one light is still on.',
  hall_intro:
    'The generator hall. Dark and freezing. The generator is at the far end, and Kip has the three parts on his back.',

  basement_intro: 'The basement, right under the radio room. No light, and a very long row of shelves.',
  lighthouse_intro:
    'The frozen bay. The lighthouse is on the far side. Between here and there, the ice is thin in places.',
  antenna_intro: 'The antenna field, along the cliffs. The wind comes in gusts. So does the lightning.',

  // Shelters, heat and hard runs
  shelter_lit:
    'A maintenance shelter, built for units like Kip. The lamp comes on. There is a radio, and room for what he has collected.',
  shelter_poor: 'Not enough charge. The shelter would take 5%. Fill up at the charger first.',
  stiff: 'Kip’s joints are freezing stiff. Shorter hops, slower steps. Find a warm vent or a charger.',
  stiff_coil: 'Kip’s joints are freezing stiff. Stand still, and the heat coil warms him up.',
  clean_hands: 'Clean hands. Kip takes nothing from another robot.',
  solar_clean:
    'A solar panel. Kip leaves the battery where it is. Stand still in sunlight to charge 3% a second.',
  charger_broken: 'A dead charger. The grid is broken, but Kip could mend this one.',
  charger_poor: 'Not enough charge. The repair would take 15%.',

  // Notes and logs
  f1_note: 'A cold coffee and a note: “Back Monday.” The date on it is years old.',
  f3_tasklog: 'TASK LOG: “SYNC LINK: missing.” Something Kip used to have.',
  f3_sealed: 'A sealed room, high above. Too far to hop. Come back with a thruster.',

  f3_crew:
    'CREW LOG: “Crew K1–K5: rooftop array, tower 7. Four units out. K1P came back alone, arm broken. Shelved.”',

  hospital_note: 'A note taped to the hospital door: “No more beds.”',

  metro_chalk: 'A chalk drawing on the wall: a girl, a round little robot, and an arrow. “This way, Pip!”',
  metro_row: 'Three robots at 0%, all facing north. Their battery hatches have been torn open.',

  house_note: 'A note on the front door: “Gone north to the station.”',
  house_drawing: 'A child’s drawing on the door: a family, a house, and a little robot holding their hands.',

  highway_chalk: 'Chalk on the road barrier: the girl and the round robot in a car. “Pip is driving.”',
  dam_chalk: 'Chalk on the wall: the round robot under an umbrella. “Pip doesn’t like water.”',
  relay_chalk: 'Chalk on a slab: the girl and the robot under a blanket. “Don’t look up, Pip.”',
  pass_chalk: 'Chalk on a rock: the girl is riding on the robot. “My feet are cold. Pip says hop on.”',

  halden_camp: 'PORT HALDEN. “Station full. Please wait for a free bed.” Someone kept count: 6,212 people.',
  halden_tent: 'A note pinned to a tent: “Papa slept nineteen hours. He says the cold is helping.”',
  halden_chalk:
    'The last chalk drawing: the round robot on a big box, with a lamp on top. The road ends here, and so does the chalk.',

  dam_note: 'A note by the coffee machine: “T., your turn to check the gates. They stick. Love, M.”',
  dam_warning: 'MAINTENANCE: “Lower tunnel flooded. Turbine room sealed. Units below 80% charge, keep out.”',

  relay_sign: 'RELAY STATION 4. “Do NOT climb in a storm.” Under it, in marker: “It is always a storm. H.V.”',

  walker_1: 'Own job: “Deliver medicine.” Last instruction: FOLLOW SIGNAL: NORTH.',
  walker_2: 'Own job: “Find where they went.” Last instruction: FOLLOW SIGNAL: NORTH.',
  walker_3: 'Own job: “Get help for unit 12.” Last instruction: FOLLOW SIGNAL: NORTH.',
  walker_4: 'Own job: “Wait here for help. Unit 12.” Last instruction: FOLLOW SIGNAL: NORTH.',
  walker_5: 'Own job: “Answer the signal: we are coming.” Last instruction: FOLLOW SIGNAL: NORTH.',
  walker_6: 'Own job: none left. It was almost there. Last instruction: FOLLOW SIGNAL: NORTH.',

  station_beds: 'Rows of beds, neatly made. A list of names on the wall, all crossed out but one: L. Arceo.',
  station_greenhouse: 'Everything here is dead. The labels still say tomato, basil, sunflower.',
  station_log: 'STATION LOG: “Day 3214. Signal sent. No answer. Will try again in one hour.” V-SPR',

  yard_sign:
    'R-00K. SALVAGE YARD. “All units: follow the beacon to bay 1.” Below it, a lamp: OUT ON COLLECTION.',
  yard_shells:
    'The loading bay. Empty battery shells, stacked to the roof. Every one has the same stamp: DELIVER: V-SPR.',

  photos:
    'A car full of boxes. On the dashboard, photos: a birthday, a beach, a little robot in a paper hat. The last one shows this road, bright with headlights.',
  halden_rollcall: 'ROLL CALL. Forty names, and every one is ticked. Under them, in large letters: SOUTH.',

  // Robots that kept doing their last task
  cleaner_task: 'CLEANING UNIT. Last task: “CLEAN FLOOR 22.” Status: WAITING FOR LIFT.',
  task_caretaker: 'CARETAKER. Last task: “PROTECT PATIENT.” Status: PATIENT NOT IN ROOM.',
  task_carrier:
    'MAIL UNIT. Last task: “DELIVER PACKAGE 104.” Delivery status: PENDING. Recipient: NOT FOUND.',
  task_janitor: 'PARK UNIT. Last task: “CLEAN THE PARK.” Status: ONE CORNER LEFT.',
  task_gardener: 'GARDEN UNIT. Last task: “WATER PLANTS.” Status: PLANTS REMAINING: 1.',
  task_gauge:
    'GAUGE UNIT. Last task: “REPORT LEVELS TO TOMAS.” Day 611: “Levels normal.” “Thanks, pal. T.” Day 612: “Levels normal.” No reply. Day 613: no reply. The roll goes on to day 1,904.',
  task_sorter:
    'CRANE UNIT. Last task: “SORT: METAL / PLASTIC / UNITS.” The metal pile is small. The plastic pile is small. The third one is robots.',
  task_guard: 'SECURITY UNIT. Last task: “KEEP CHILDREN SAFE.” Status: CHILDREN NOT PRESENT.',

  // Choices
  ward_light:
    'A lamp comes on. An empty bed, neatly made, and a card drawn by hand: “Thank you for sitting with me.” −8% charge.',
  ward_leave: 'You leave it at the window. It goes on watching a dark room.',
  ward_poor: 'Not enough charge. The lamp would take 8%.',
  package_take:
    'PACKAGE 104, for Nell. This is her house. Through a torn corner: a box of new chalks, and a card. “For Nell, 8 today.”',
  package_leave: 'You leave the package in its hands. It might still find her.',
  package_give:
    'You set package 104 down at Pip’s feet. New chalks, for an eighth birthday. Somebody should be holding them when she comes back.',
  park_sweep:
    'The last leaves are gone. It looks over the whole park, lowers its broom, and switches itself off.',
  park_leave: 'You leave it to its corner. Behind you, the broom goes on, very slowly.',
  park_poor: 'Not enough charge. Helping would take 5%.',
  garden_help:
    'Clean water runs again. The gardener looks at its plant, then at you, and digs out the smallest shoot. Keep it warm.',
  garden_strip: '+15% charge. The watering can drips a little longer.',
  garden_poor: 'Not enough charge. Mending the water line would take 12%.',
  switch_side: 'The side road lights up, one lamp after another. The road ahead stays dark.',
  switch_ahead: 'Far ahead, past the broken road, a charger hums. The side road stays dark.',
  switch_dead: 'No power. Its line runs to a switch box further back.',
  too_dark: 'A car, packed to the roof. Too dark to see what is inside.',
  walker_strip: '+15% charge. It was walking to the same light as you.',
  walker_leave: 'You brush the snow off its face and walk on.',
  radio_take: 'The radio clicks into place. The ping is inside Kip now, and it can answer.',
  radio_leave: 'You leave it calling. Someone else might still hear it.',
  cleaner_strip: '+25% battery capacity. It feels wrong. And necessary.',
  cleaner_leave: 'You straighten its brush and move on.',
  crew_order:
    'A work order, frozen into a hand: “K1P: go back. Keep the panels of tower 7 running.” Signed: K1P. Kip has walked this road before.',
  crew_strip: '+60% charge. Four cells. Each one says tower 7.',
  crew_tags: 'Four ID tags: K2R, K3L, K4T, K5M. You leave them their batteries, and carry their names.',

  spark_share: 'The drone shakes off its wires. It chirps, circles once, and stays close. −10% charge.',
  spark_leave: 'You leave it in its wires. Its eye follows you for a long time.',
  spark_poor: 'Not enough charge to share. Find a charger first.',

  searchlight: 'Rook’s searchlight. Hide behind the crates, and move when it turns away.',
  claw_hit: 'Rook’s claw. −8% charge. Stay out of the light.',

  second_signal:
    'A second signal, right on top of the first. Stronger, and much closer. It comes from off the road.',
  lure_answer:
    'Kip answers. The mast locks on, and pulls. −20% charge. It was never a call. It is how the yard gets its robots.',
  lure_leave: 'You let it call. It never stops for breath, not once.',
  crane_hit: 'A magnet crane. It takes Kip for scrap. −8% charge. Go while its lamp is green.',
  tuner_got:
    'A radio tuner. {left} {right} turn the dial. The true signal is three beeps, then silence. The other one never stops.',
  lock_deaf: 'A frequency lock. It listens for a signal, and Kip’s radio is jammed.',
  lock_open: 'Three beeps, then silence. The gate slides open.',
  beacon_bite: 'That one never stops for breath. The beacon bites. −6% charge.',

  rook_free:
    'The rubble shifts. Something huge stands up in the dark, looks at you, and lets you be. −25% charge.',
  rook_strip: '+40% battery capacity, still warm. The tunnel is very quiet now.',
  rook_poor: 'Not enough charge. The jack would take 25%. Find a charger first.',

  relay_repair:
    'The relay clicks, hums, and holds. The signal runs south again, past the dam, past the city. −40% charge.',
  relay_leave: 'You leave the switch where Vos left it. The ping stops at the dam.',
  relay_poor: 'Not enough charge. The relay would take 40%. Find a charger first.',

  pip_carry:
    'The chip is smaller than a fingernail. Kip will keep it warm. It takes a little charge, all the time.',
  pip_leave: 'You button up the coat, so the wind can’t take it. Pip keeps waiting.',
  cable_poor: 'Not enough charge for the cable car. The charger is right behind you.',

  gate_fix: 'The gates grind open. Far to the north, something just got brighter. −30% charge.',
  gate_leave: 'You leave the wheel. The needle on the gauge keeps sinking.',
  gate_poor: 'Not enough charge. The gates would take 30%. Find a charger first.',

  // Station
  warden_sign:
    'QUARANTINE IN EFFECT. Stay in your quarters. Units will be returned to the start of the corridor. All-clear: three tones, then silence.',
  warden_hint: 'Its light looks straight down. Get under a screen before it passes, then run.',
  warden_caught: 'Caught in the scan. −5% charge. It puts Kip down where the corridor starts.',
  warden_sneak: 'The light goes over the empty corridor, and back, and finds everyone in their quarters.',
  warden_trick: 'The scanner folds away. Behind you, a sealed terminal lights up.',
  warden_bite: 'That is its own order, going round and round. It heard you listening. −6% charge.',
  warden_down: 'Kip’s thruster is gone for good. The scanner sinks to the end of its rail and goes dark.',
  gap_given: 'Some gaps took the thruster, and the Warden has it now. An Overload may still carry Kip.',

  overload_got:
    'A surge through the old switchboard. Battery full, and for a moment there is no limit. {overload} · Emergency Overload: −25%, then rest at a charger. Try it on the jammed door.',
  overload_hot: 'Too hot. Rest at a charger first.',
  overload_poor: 'Not enough charge for an Overload.',
  jam_open: 'The door gives way, all at once. Without a door in the way, an Overload is a very long leap.',
  charger_started: 'Kick-started. This charger runs again.',
  walker_wakes:
    'Its eyes come on. “FOLLOW SIGNAL: NORTH.” It takes three steps through the snow. Then it is dark again.',
  warden_blind: 'The Warden’s eye goes white. It sees nothing for one round. Run.',
  warden_overload: 'Behind Kip the Warden blinks, and starts its round again. It noticed nothing.',

  mirrors_done: 'The sun jumps from mirror to mirror, onto a dusty panel. The charger wakes up.',
  solar_dead: 'A solar charger, in the shade. Somewhere to the south there were mirrors.',
  valve_open: 'The water rushes out of the tunnel. It will not stay away for long.',
  board_dead: 'No power. A line runs from here to a power board.',
  board_empty: 'No units left. Empty another machine first.',
  board_poor: 'Kip cannot lend that much now.',

  station_display:
    'STATION DISPLAY: “STORM WARNING. Arriving tonight. Generator: will not last until morning without new parts.”',
  station_hub:
    'Three parts would keep the generator alive: one in the basement, one in the lighthouse, one in the antenna field. The doors are on both sides of the radio room.',
  trip_early: 'Someone is in the radio room. Talk to them first.',
  trip_stormed: 'The storm is here. Nobody goes out in that.',
  trip_empty: 'Back in the radio room.',
  part_home: 'Back in the radio room. Kip sets the part down. He can hop properly again.',
  part_basement:
    'A voltage regulator, from the back of the last shelf. It is heavy: shorter hops, more drain.',
  part_lighthouse:
    'The generator coil, half as heavy as Kip. Thin ice will not hold him with this. Hop from one thick piece to the next.',
  part_antenna: 'A power breaker, from the foot of the dish. It is heavy: shorter hops, more drain.',
  part_locked: 'The breaker is holding the dish in place. Point the dish true first.',
  parts_ready:
    'Vesper straps the three parts to Kip’s back, slowly. Then it looks up, at the roof. It has heard something.',
  falter:
    'The ping breaks up. It comes once, half, and then not at all. Vesper’s visor is nearly dark. 1% was all it had.',
  falter_share:
    'Kip plugs in before it can fall. He shares 5% of his charge. The ping comes back, very thin.',
  rook_knocks:
    'Something very heavy knocks on the outer door, past the antenna field. Three times, then it waits.',
  storm_broke: 'The lights are out. The generator hall is to the north, at the end of the station.',
  rook_waits: 'Rook is still at the outer door, holding something out. It has come a long way.',
  delivery_take:
    'Kip carries it to the radio room himself. It is heavy, and still warm. Somebody was walking north with this.',
  delivery_take_crew:
    'Kip carries it to the radio room himself. K2R, K3L, K4T, K5M. They are going to keep the light on once more.',
  delivery_leave:
    'Rook looks at the battery for a long time. Then it sets it down in the snow, and a lamp on its chest goes out: OUT ON COLLECTION.',
  delivery_leave_crew:
    'Rook looks at the battery for a long time. Then it carries it back south, to the pass, where it found it. A lamp on its chest goes out: OUT ON COLLECTION.',
  display_one: 'STATION DISPLAY: “Generator running. Stored charge: enough for ONE unit.”',
  display_two: 'STATION DISPLAY: “Generator running. Stored charge: enough for TWO units.”',
  tell_basement:
    'Kip sets the regulator down. Then he draws a line on the floor, and another. He gets to 214.',
  tell_lighthouse: 'Kip sets the coil down. There is ice on it. Vesper wipes it off with one long finger.',
  tell_antenna: 'Kip sets the breaker down. The ping sounds clearer now. Vesper listens to it three times.',
  learned_yes: 'Two blinks. Vesper blinks back, twice.',
  learned_no: 'One long blink. Vesper takes its hand away. It understood that one.',
  learned_question:
    'A question mark. Vesper thinks about it, and tips its visor to one side: it does not know either.',
  learned_heart: 'A heart. Vesper puts its hand where its own battery is.',
  ice_thin: 'Thin ice. It holds for a moment. Keep moving.',
  gust: 'A gust is coming. Get behind something solid, or keep away from the edge.',
  dish_jolt: 'Lightning in the dish. −6% charge. The needle is gone again.',
  dish_echo: 'Only an echo, and it never stops. −6% charge.',

  basement_sign:
    'A delivery sheet by the stairs. “Received by: V-SPR.” The same line, on every page, for nine years.',
  basement_slips:
    'The last shelf. Every shell has a tag. DELIVERY. MAIL. GARDEN. CARE. These were the batteries of the ones who came when it called.',
  bay_sign: 'A sign at the shore: “WHITE ICE: walk. DARK ICE: do not stop. Nothing heavy on dark ice. H.V.”',
  aurora_manifest:
    'VESSEL: AURORA. PASSENGERS: 40. DESTINATION: SOUTHERN MEDICAL FACILITY. A list of names. The sea got into the last few, and nobody can read them now.',
  cliff_sign:
    'A sign on the fence: “Dish 1 drifts in the wind. Turn it back to THREE BEEPS. Not in a storm!”',
  aurora_message: 'The dish catches a text, broken in places. AURORA: ARRIVED. MEDICAL TEAM: … SIGNAL LOST.',
  reply_spark: 'Spark blinks at the tall robot, twice. Its visor blinks back, twice. It can read light.',
  reply_yes: 'Two blinks. Vesper looks at Kip’s battery instead.',
  reply_no: 'One long blink. Vesper waits politely for the rest of it.',
  reply_question: 'A question mark. Vesper holds out its hand, as if to steady him.',
  reply_heart: 'A heart. Vesper’s visor tilts one way, then the other. It has not seen that one before.',
  reply_warmth: 'So Kip tries something without a symbol. He plugs in, and shares 5% of his charge.',
  crew_signal:
    'Vesper reads the four ID tags, one by one. The next call goes out with their names in it: K2R. K3L. K4T. K5M.',
  hall_locked: 'The generator hall. Someone is in the next room. Talk to them first.',
  hall_done: 'The generator is running. Vesper is waiting in the radio room.',
  sync_start: '{swap} switches between Kip and Vesper. They share one battery.',
  no_power: 'No power. This charger was fed from the south.',
  door_sealed: 'Sealed from the control room. No way to call anyone. There is a ledge above it.',
  door_sealed_duo: 'Sealed. There was a lever on the other side of the gap.',
  roof_falls: 'The roof is coming down. Watch the dust, and stay out from under it.',
  roof_hit: 'A slab clips Kip. −8% charge.',
  door_open: 'Far away, something heavy slides open.',
  lift_on: 'Kip feeds the lift 5% charge. It will carry Vesper up now.',
  too_heavy: 'Too heavy for Kip. Vesper could hold it open.',
  lever_high: 'A lever, far too high for Kip.',
  need_vesper: 'Too wide for the thruster. Vesper’s arm is long enough to swing Kip across.',

  // Events
  arm_got: 'The arm that broke before the Quiet works again. Walk against a metal wall to climb it.',
  booster_got: 'Kip hears farther now. Somewhere close by, a terminal that was silent starts to whisper.',
  surge: 'The surge throws Kip off the metal. −12% charge. Wait for a strike, then go.',
  shaft_stuck: 'The shaft hatch is stiff. It takes two arms. There was a depot back there.',
  heatcoil_got:
    'Insulated shell and heat coil. The cold no longer drains extra charge. Stand still to warm up, for a little charge.',
  storm: 'Through the blizzard, on the northern coast: one small light, blinking. The station.',
  scanner_got:
    'Press {scan} to scan. It burns 1.5% a second and shows parts, hidden rooms and walls that aren’t there.',
  sync_got: 'The Sync link. Two machines, one battery, one mind. Now Kip only needs a second machine.',
  scout_ready: '{swap} sends Spark ahead. Kip waits here meanwhile.',
  scout_help:
    '{left} {right} fly · hold {jump} to rise · {act} use · {swap} back to Kip. Spark flies on its own 20 units, and Kip refills them.',
  scout_early: 'Spark hides behind Kip. It is not ready to go alone.',
  scout_scared: 'Spark stares at the crane and shakes. It will not go before Kip does.',
  scout_empty: 'Spark is empty. It refills from Kip, if he has charge to spare.',
  scout_out: 'Spark has nothing left, and comes home.',
  scout_far: 'Spark will not go farther away from Kip.',
  scout_cell: 'Spark has a battery cell. Bring it to Kip.',
  bridge_out: 'Somewhere north, steel plates slide out over a gap.',
  crushers_off: 'The crushers stop, all three, with their jaws open.',
  spark_mark: 'Spark blinks at the frozen robots, then at the logo on Kip’s shell. It is the same mark.',
  halden_birthday:
    'Inside the container, out of the wind: a paper crown, made to fit something small and round. “PIP IS 3 TODAY.”',

  sync_fetched: 'Spark drops a small chip at your feet: the Sync link. Two machines, one battery, one mind.',
  vent_go: 'Spark blinks twice and slips into the vent.',
  vent_small: 'A vent, far too narrow for Kip. Something is glinting below. A smaller robot could fetch it.',
  turning: 'It was never a call for rescue. Someone is still up there, waiting.',
  water: 'Water. It drains 10% a second. Hop over it, or get out fast.',
  charger_wet: 'Shorted out. Water and chargers don’t mix.',
  thruster_got: 'Press jump again in the air and hold it. Burns 14% a second.',
  solar_got: '+25% battery capacity, and a solar panel. Stand still in sunlight to charge 3% a second.',
  night: 'Night falls. No sunlight until morning. Plan for the next charger.',
  gap_wide: 'Too wide to hop. −3% battery. The shops behind may hold something useful.',
  charger: 'Charger: save point. Stand still here until the battery is full.',
  fell_outside: 'Kip fell and climbed back up. −3% battery.',
  fell: 'Kip fell a floor and climbed back up. −3% battery.',
  panel_clean: 'Panel 14: clean.',
  signal:
    'Then, on the old work radio: a faint repeating ping from the north. Something else is still running.',
  panel_dirty: 'Not yet. Panel 14 still needs cleaning.',

  // Endless
  endless_intro: 'Go as far as you can. Grab battery cells, find chargers, don’t fall.',
  daily_intro: 'Today’s course. It is the same for everyone, and the same on every try.',
  endless_charger: 'Charger: +45%.',
  thruster_online: 'THRUSTER ONLINE. Press jump again in the air and hold it. Burns 14% a second.',
} as const;
export type TextId = keyof typeof TEXT;

export const sealedOpened = `The door gives way. A battery cell: +14% charge. ${TEXT.f3_crew}`;

export const resumed = (pct: number) => `Back online. Battery ${pct}%.`;

export const rebooted = (pct: number) => `SYSTEM REBOOT. Battery ${pct}%.`;

/** At the hall door, before the storm. */
export const partsMissing = (n: number) =>
  `The generator hall. The generator needs three new parts first. ${n} of 3 are here.`;

export const leaveWarning = (pct: number) =>
  `Battery only ${pct}%. The next charger may be far. Going back to top up is safer.`;

/** What the action keys do near an object. With a `title` it is a choice, shown as a card above the object. */
export interface Prompt {
  title?: string;
  options: readonly { key: string; text: string; hold?: boolean }[];
}
export const PROMPTS = {
  read: { options: [{ key: 'E', text: 'read' }] },
  open: { options: [{ key: 'E', text: 'force the door' }] },
  play: { options: [{ key: 'E', text: 'play voice log (−2%)' }] },
  playFree: { options: [{ key: 'E', text: 'play voice log' }] },
  takeThruster: { options: [{ key: 'E', text: 'take its thruster' }] },
  takeTuner: { options: [{ key: 'E', text: 'take the radio tuner' }] },
  tune: { options: [{ key: 'E', text: 'tune the radio' }] },
  lure: {
    title: 'A mast, calling without a pause. It is so loud that nothing else gets through.',
    options: [
      { key: 'E', text: 'answer it' },
      { key: 'Q', text: 'leave it' },
    ],
  },
  takeArm: { options: [{ key: 'E', text: 'fit the spare arm' }] },
  rook: {
    title: 'A scrapyard robot, ten times your size, pinned under the ceiling at 6%.',
    options: [
      { key: 'E', text: 'hold to jack it free (−25%)', hold: true },
      { key: 'Q', text: 'take its battery' },
    ],
  },
  takeBooster: { options: [{ key: 'E', text: 'fit the signal booster' }] },
  relay: {
    title: 'The relay, switched off by hand. Repaired, it would carry the call all the way south again.',
    options: [
      { key: 'E', text: 'hold to repair it (−40%)', hold: true },
      { key: 'Q', text: 'leave it off' },
    ],
  },
  tuneDish: { options: [{ key: 'E', text: 'turn the dish' }] },
  tuneDeep: { options: [{ key: 'E', text: 'listen deeper' }] },
  basement: { options: [{ key: 'E', text: 'go down to the basement' }] },
  lighthouse: { options: [{ key: 'E', text: 'go out to the lighthouse' }] },
  antenna: { options: [{ key: 'E', text: 'go out to the antenna field' }] },
  takePart: { options: [{ key: 'E', text: 'take the generator part' }] },
  reply: { options: [{ key: 'E', text: 'answer with your light' }] },
  wardenDock: {
    title:
      'The Warden’s power port. The thruster’s power cell would let it stand down. Kip would never boost again.',
    options: [{ key: 'E', text: 'hold to give up the thruster', hold: true }],
  },
  recorder: { options: [{ key: 'E', text: 'press play' }] },
  cableCar: { options: [{ key: 'E', text: 'power the cable car (−5%)' }] },
  pip: {
    title: 'A small round robot, frozen at the door, holding out a child’s coat. Its memory chip is intact.',
    options: [
      { key: 'E', text: 'carry its memory chip' },
      { key: 'Q', text: 'leave it waiting' },
    ],
  },
  caretaker: {
    title:
      'A caretaker at 0%, one hand on the window. Last task: PROTECT PATIENT. The room behind it is dark.',
    options: [
      { key: 'E', text: 'light the room (−8%)' },
      { key: 'Q', text: 'leave it' },
    ],
  },
  carrier: {
    title: 'A mail robot at 0%, still holding out a box. DELIVER PACKAGE 104. Status: PENDING.',
    options: [
      { key: 'E', text: 'take the package' },
      { key: 'Q', text: 'leave it' },
    ],
  },
  janitor: {
    title: 'A park robot at 1%, sweeping. CLEAN THE PARK. Status: one corner left.',
    options: [
      { key: 'E', text: 'hold to sweep with it (−5%)', hold: true },
      { key: 'Q', text: 'leave it' },
    ],
  },
  gardener: {
    title: 'A garden robot at 1%, watering its last plant with bad water. WATER PLANTS.',
    options: [
      { key: 'E', text: 'hold to mend the water line (−12%)', hold: true },
      { key: 'Q', text: 'take its battery' },
    ],
  },
  switch: {
    title: 'Two chargers, one dying line. There is only enough for one of them.',
    options: [
      { key: 'E', text: 'light the side road' },
      { key: 'Q', text: 'light the road ahead' },
    ],
  },
  givePackage: { options: [{ key: 'E', text: 'leave package 104 with Pip' }] },
  takeSolar: { options: [{ key: 'E', text: 'take its battery and solar panel' }] },
  takeHeatCoil: { options: [{ key: 'E', text: 'open the supply crate' }] },
  walker: {
    title: 'A robot, frozen mid-step on the way north. Its cell still holds charge.',
    options: [
      { key: 'E', text: 'strip its battery' },
      { key: 'Q', text: 'leave it' },
    ],
  },
  radioWalker: {
    title: 'This one stopped long ago, but its radio still repeats the signal.',
    options: [
      { key: 'E', text: 'take its radio' },
      { key: 'Q', text: 'leave it calling' },
    ],
  },
  decide: { options: [{ key: 'E', text: 'answer Vesper' }] },
  insertParts: { options: [{ key: 'E', text: 'fit the three parts' }] },
  delivery: {
    title:
      'Rook, at the outer door, holding out a battery from the pass. For V-SPR, as it has for nine years.',
    options: [
      { key: 'E', text: 'take it to Vesper' },
      { key: 'Q', text: 'refuse it' },
    ],
  },
  deliveryCrew: {
    title: 'Rook, at the outer door, holding out a battery. “TOWER 7” is painted on it. It is your crew’s.',
    options: [
      { key: 'E', text: 'take it to Vesper' },
      { key: 'Q', text: 'refuse it' },
    ],
  },
  powerLift: { options: [{ key: 'E', text: 'power the lift (−5%)' }] },
  pullLever: { options: [{ key: 'E', text: 'pull the lever' }] },
  swing: { options: [{ key: 'E', text: 'swing Kip across' }] },
  callVesper: { options: [{ key: 'E', text: 'call on the radio' }] },
  takeScanner: { options: [{ key: 'E', text: 'take its scanner' }] },
  takeSync: { options: [{ key: 'E', text: 'take the Sync link' }] },
  wakeShelter: { options: [{ key: 'E', text: 'power the shelter (−5%)' }] },
  shelter: { options: [{ key: 'E', text: 'open the shelter' }] },
  fixCharger: { options: [{ key: 'E', text: 'hold to repair the charger (−15%)', hold: true }] },
  mirror: { options: [{ key: 'E', text: 'turn the mirror' }] },
  valve: { options: [{ key: 'E', text: 'hold to open the valve (−4%)', hold: true }] },
  board: { options: [{ key: 'E', text: 'split the power' }] },
  overDoor: { options: [{ key: 'R', text: 'overload the jammed door (−25%)' }] },
  overRook: { options: [{ key: 'R', text: 'lift it with an Overload (−25%)' }] },
  overStart: { options: [{ key: 'R', text: 'kick-start the charger (−25%)' }] },
  overWake: { options: [{ key: 'R', text: 'wake it for a moment (−25%)' }] },
  overWarden: { options: [{ key: 'R', text: 'blind the Warden (−25%)' }] },
  flip: { options: [{ key: 'E', text: 'flip the switch' }] },
  sendSpark: { options: [{ key: 'E', text: 'send Spark in' }] },
  gate: {
    title: 'The flood gates are jammed. Turned by hand, they could send power north again.',
    options: [
      { key: 'E', text: 'hold to turn the wheel (−30%)', hold: true },
      { key: 'Q', text: 'leave it' },
    ],
  },
  spark: {
    title: 'A scout drone, tangled in wires at 2%. Its one eye follows you.',
    options: [
      { key: 'E', text: 'share 10% of your charge' },
      { key: 'Q', text: 'leave it' },
    ],
  },
  clean: { options: [{ key: 'E', text: 'hold to clean panel 14', hold: true }] },
  cleaner: {
    title: 'A cleaning unit, frozen mid-hallway at 0%. Its cell still holds charge.',
    options: [
      { key: 'E', text: 'strip its battery' },
      { key: 'Q', text: 'leave it' },
    ],
  },
  crew: {
    title: 'Your old crew, huddled against the wind. Their cells still hold charge.',
    options: [
      { key: 'E', text: 'strip their batteries' },
      { key: 'Q', text: 'take only their ID tags' },
    ],
  },
} as const satisfies Record<string, Prompt>;
export type PromptId = keyof typeof PROMPTS;

export const LABELS = {
  stairs: 'Stairs up',
  hatch: 'Roof hatch',
  escape: 'Fire escape',
  road: 'Highway north',
  metro: 'Metro',
  shaft: 'Air shaft',
  yardRoad: 'Second signal',
  damRoad: 'Hydro dam',
  relayRoad: 'Relay hill',
  haldenRoad: 'Port Halden',
  cableCar: 'Cable car',
  passRoad: 'Mountain pass',
  stationRoad: 'Research station',
  hall: 'Generator hall',
  basement: 'Basement',
  lighthouse: 'Lighthouse',
  antenna: 'Antenna field',
  noPower: 'No power',
  gas: 'FUEL',
  wet: 'Shorted out',
  hospital: 'HOSPITAL',
  shop: 'SKY PARCEL',
  sealed: 'Needs thruster',
  panel: 'Panel 14',
  yard: 'BAY 1',
  deliver: 'DELIVER: V-SPR',
  quarantine: 'QUARANTINE',
  storm: 'STORM WARNING',
} as const;

/** The machines on power boards. */
export const BOARD_LABELS = {
  lights: 'LIGHTS',
  socket: 'WALL CHARGER',
  earth: 'EARTH ROD',
  topSocket: 'CHARGER, TOP',
} as const;
export type BoardLabel = keyof typeof BOARD_LABELS;

export const HUD = {
  boardUnits: (free: number, lend: number) => `ON THE LINE: ${free} · KIP CAN LEND: ${lend} (5% EACH)`,
  boardHelp: (add: string, leave: string) => `◀ ▶ choose · ${add} add or empty · ${leave} done`,
  best: (m: number) => `best ${m} m`,
  metres: (m: number) => `${m} m`,
  task: (task: string) => `TASK: ${task}`,
  cold: 'COLD · drain ×2',
  stiff: 'STIFF · short hops',
  heat: 'HEAT',
  areaInRun: (area: string, run: string) => `${area} · ${run}`,
  glow: 'DARK · walking ×1.5',
  surge: 'METAL HUMMING · get off',
  load: 'HEAVY · short hops, more drain',
  gust: 'GUST',
  shells: (n: number) => `SHELLS: ${n}`,
  jammed: 'RADIO JAMMED',
  tunerNoise: 'NOISE',
  tunerTrue: '3 BEEPS, THEN SILENCE',
  tunerFalse: 'IT NEVER STOPS',
  replies: { yes: 'yes', no: 'no', question: 'question', heart: 'heart' },
  replyHelp: (send: string) => `◀ ▶ choose · ${send} blink`,
  tunerHelp: (leave: string) => `◀ ▶ turn the dial · ${leave} stop`,
  capacity: (cap: number) => `capacity ${cap}`,
  thruster: 'Thruster online',
} as const;

/** How each answered choice reads on the summary screen, keyed by its `resolved` entry. */
export const CHOICE_SUMMARY: Readonly<Record<string, string>> = {
  'f1_offices.R1#strip': 'stripped the cleaner',
  'f1_offices.R1#leave': 'left the cleaner whole',
  // Saves from before the crew moved to the pass
  'roof.K1#strip': 'stripped your old crew',
  'roof.K1#leave': 'left your crew in peace',
  'downtown.D1#share': 'shared your charge with a drone',
  'downtown.D1#leave': 'left a drone in its wires',
  'downtown.@1#light': 'lit an empty hospital room for a caretaker',
  'downtown.@1#leave': 'left a caretaker at a dark window',
  'station.R1#take': 'took Rook’s last delivery to Vesper',
  'station.R1#leave': 'refused Rook’s last delivery',
  'metro.M1#free': 'freed a scrapyard robot in the metro',
  'metro.M1#strip': 'took a trapped robot’s battery in the metro',
  'highway.@1#take': 'took package 104 along',
  'highway.@1#leave': 'left package 104 with its robot',
  'highway.@2#help': 'swept the last corner of a park',
  'highway.@2#leave': 'left a park robot to its last corner',
  'highway.@3#help': 'mended a gardener’s water line',
  'highway.@3#strip': 'stripped the gardener',
  'highway.@4#side': 'lit the side road',
  'highway.@4#ahead': 'lit the road ahead',
  'scrapyard.O1#answer': 'answered the false signal',
  'scrapyard.O1#leave': 'did not trust the second signal',
  'dam.G1#fix': 'sent the dam’s power north',
  'dam.G1#leave': 'left the dam gates jammed',
  'relay.B1#repair': 'switched the relay back on',
  'relay.B1#leave': 'left the relay off',
  'pass.W3#strip': 'stripped the walker who went for help',
  'pass.W3#leave': 'left the walker who went for help',
  'pass.W5#strip': 'stripped the walker who wanted to answer',
  'pass.W5#leave': 'left the walker who wanted to answer',
  'pass.O1#take': 'took a dead robot’s radio',
  'pass.O1#leave': 'left a radio calling in the snow',
  'pass.K1#strip': 'stripped your old crew',
  'pass.K1#tags': 'took your crew’s ID tags, and left them their batteries',
  'halden.R1#carry': 'carried Pip’s memory north',
  'halden.R1#package': 'left package 104 with Pip',
  'halden.R1#leave': 'left Pip waiting at the door',
  'station.M1#sneak': 'slipped past the Warden',
  'station.M1#trick': 'told the Warden that the lockdown is over',
  'station.M1#overload': 'blinded the Warden with an Overload',
  'station.M1#thruster': 'gave the Warden your thruster',
};

/** Names in front of subtitles. The narrator and the system have none. */
export const SPEAKERS: Partial<Record<Voice, string>> = {
  arceo: 'Dr. Arceo',
  tomas: 'Tomas',
  mae: 'Mae',
  vos: 'Dr. Vos',
  nell: 'Nell',
  rook: 'Rook',
  vesper: 'Vesper',
  warden: 'The Warden',
  aurora: 'The Aurora',
};
/** The decoded signal has no known sender yet. */
export const speakerOf = (line: VoiceLine): string | undefined =>
  line.id === 'VO_SIGNAL_01' ? 'Signal' : SPEAKERS[line.voice];
export function subtitle(line: VoiceLine): string {
  const speaker = speakerOf(line);
  const text = line.voice === 'rook' ? line.text.toUpperCase() : line.text; // Rook speaks in work orders
  return speaker ? `${speaker}: ${text}` : text;
}
type EndingName = 'calling' | 'garden' | 'walk' | 'trade' | 'both';
export const ENDINGS: Record<EndingName, { title: string; choice: string; detail: string }> = {
  calling: {
    title: 'Keep calling',
    choice: 'Give your battery to Vesper',
    detail: 'The signal goes on. Kip does not.',
  },
  garden: {
    title: 'The garden',
    choice: 'Power the greenhouse',
    detail: 'Warmth for the seeds, and one last evening for two robots.',
  },
  walk: {
    title: 'Walk on',
    choice: 'Keep your battery',
    detail: 'Vesper’s light goes out. Kip takes the seeds south.',
  },
  trade: {
    title: 'The trade',
    choice: 'Let Rook give its battery',
    detail: 'It took so many. Now it offers its own.',
  },
  both: {
    title: 'Both wake',
    choice: 'Share the power',
    detail: 'It might be just enough for two.',
  },
};

export type FinaleAction = 'carryKip' | 'setDown' | 'plantSeed' | 'giveSeeds' | 'tend';
/** The first task nobody gave him. In *Keep calling* he writes it before his light goes out. */
export const OWN_TASKS: Record<EndingName, string> = {
  calling: '',
  garden: 'TASK: STAY.\nASSIGNED BY: K1P.',
  walk: 'TASK: FIND SOMEONE.\nASSIGNED BY: K1P.',
  trade: 'TASK: REMEMBER R-00K.\nASSIGNED BY: K1P.',
  both: 'TASK: PLANT.\nASSIGNED BY: K1P, V-SPR.',
};
export const FINALE_TEXT: {
  green: string;
  start: Record<EndingName, string>;
  actions: Record<FinaleAction, string>;
} = {
  green: 'Something is growing. Stay as long as you like, or walk away.',
  start: {
    calling: 'Kip’s battery is yours now. You are Vesper.',
    garden: 'Plant what you can before the power fades. {swap} switches between Kip and Vesper.',
    walk: 'You are Vesper. A few steps are left.',
    trade: 'Rook sits down by the window and opens its own hatch.',
    both: 'Enough for two. Plant the seeds together.',
  },
  actions: {
    carryKip: 'carry Kip',
    setDown: 'set Kip down by the window',
    plantSeed: 'plant a seed',
    giveSeeds: 'give Kip the seeds',
    tend: 'plant and water',
  },
};

/** [what, who] */
export const CREDITS: readonly (readonly [string, string])[] = [
  ['A game about', 'one battery'],
  ['With', 'Kip and Vesper'],
  ['On the radio', 'Dr. Lina Arceo'],
  ['At the dam', 'Tomas and Mae'],
  ['At the relay', 'Dr. Henrik Vos'],
  ['Scouting ahead', 'Spark'],
  ['Recovering all usable parts', 'Rook'],
  ['Drawing the way', 'Nell'],
  ['Waiting', 'Pip'],
  ['Still walking', 'everyone who went north'],
  ['Thank you for playing', 'Last Charge'],
];

interface SummaryFlags {
  salvageCount: number;
  logsHeard: readonly string[];
  damFixed: boolean;
  sharedDrone: boolean;
  tookRadio: boolean;
  relayOn: boolean;
  pipCarried: boolean;
  rookState: string;
  crewState: string;
  wardenMethod: string;
  packageDelivered: boolean;
  seedling: boolean;
  truthFound: boolean;
  tookDelivery: boolean;
}
export function choicesSummary(f: SummaryFlags, logs: number): string {
  const robots = f.salvageCount === 1 ? '1 robot' : `${f.salvageCount} robots`;
  return [
    f.salvageCount ? `You stripped ${robots}.` : 'You stripped no one.',
    `You heard ${f.logsHeard.length} of ${logs} voice logs.`,
    f.damFixed ? 'You fixed the dam.' : 'You left the dam as it was.',
    f.relayOn ? 'You switched the relay back on.' : 'You left the relay off.',
    f.pipCarried ? 'You carried Pip’s memory.' : 'You left Pip waiting.',
    { freed: 'You freed Rook.', stripped: 'You took Rook’s battery.' }[f.rookState] ??
      'You walked past Rook.',
    f.sharedDrone ? 'You shared your charge with Spark.' : 'You left Spark behind.',
    f.tookRadio ? 'You took the walker’s radio.' : 'You left the radio walker calling.',
    ...({ stripped: ['You stripped your old crew.'], tags: ['You carried your crew’s names.'] }[
      f.crewState
    ] ?? []),
    ...({
      sneak: ['You slipped past the Warden.'],
      trick: ['You ended the lockdown.'],
      overload: ['You blinded the Warden and ran.'],
      thruster: ['You gave up your thruster.'],
    }[f.wardenMethod] ?? []),
    ...(f.packageDelivered ? ['You delivered package 104.'] : []),
    ...(f.seedling ? ['You carried a living seedling.'] : []),
    ...(f.tookDelivery ? ['You took Rook’s last delivery to Vesper.'] : []),
    ...(f.truthFound ? ['You learned what became of the Aurora.'] : []),
  ].join(' ');
}

/** Endless scenery, in order. */
export const ZONE_NAMES = ['The rooftops', 'The highway', 'The dam', 'The snow'] as const;
export const zoneReached = (m: number, name: string) => `${m} m. ${name}.`;

/** What the shelter's radio can be tuned to. */
export const RADIO_NAMES = {
  signal: 'The signal',
  car: 'Car radio',
  beacon: 'The second signal',
  decoded: 'The signal, decoded',
  relay: 'Relay station 4',
  walker: 'A radio in the snow',
  walkerTaken: 'The walker’s radio',
  allClear: 'The all-clear',
  dish: 'The station’s dish',
  aurora: 'Below everything else',
} as const;
export const RADIO_TEXTS = {
  signal: 'Three beeps, then silence. It comes from the north, and it has never missed a beat.',
  beacon: 'It never stops for breath. The mast in the yard is still calling robots to bay 1.',
  relay: 'The same three beeps, going the other way now: south, past the dam, past the city.',
  walker: 'Very faint. Somewhere in the pass, a robot that stopped long ago is still passing it on.',
  walkerTaken: 'The radio is inside Kip now. When he listens to it, he hears himself.',
  allClear: 'Three tones, then silence. For the Warden, the lockdown is over.',
} as const;

/** What Kip has collected, and what he sees in it. */
export const OBJECT_NAMES = {
  drawings: 'Nell’s drawings',
  package: 'Package 104',
  seedling: 'The seedling',
  tags: 'Four ID tags',
  crown: 'A paper crown',
  chip: 'Pip’s memory chip',
} as const;
export const OBJECT_TEXTS = {
  drawings: 'A girl, a round little robot, and always an arrow. All of them point north.',
  package: 'New chalks, and a card. “For Nell, 8 today.” Status: PENDING.',
  seedling: 'Two leaves. It leans toward the lamp.',
  tags: 'K2R. K3L. K4T. K5M. Kip keeps them in the order they used to stand in.',
  crown: 'Made to fit something small and round. It is a little too small for Kip.',
  chip: 'Smaller than a fingernail, and warm. “Pip is driving.” All of it is in there.',
} as const;

/** Hard runs, keyed by their id in the save. */
export const RUNS: Readonly<Record<string, { name: string; detail: string }>> = {
  clean: {
    name: 'Clean hands',
    detail: 'Kip strips no one, so his battery never grows.',
  },
  steady: {
    name: 'No shutdowns',
    detail: 'The run is lost the first time the battery hits 0%.',
  },
  grid: {
    name: 'Broken grid',
    detail: 'Every other charger is dead. Mending one takes 15% charge.',
  },
};

export const SKIP_INTRO = '{act} · skip';

/** Headings in the Logs viewer. */
export const LOG_KINDS = {
  note: 'Note',
  log: 'Wall log',
  voice: 'Voice log',
  walker: 'Walker',
  robot: 'Last task',
  choice: 'Choice',
  kip: 'Kip’s log',
  radio: 'Radio',
  object: 'Collected',
} as const;
export const choiceSentence = (entry: string) => `You ${CHOICE_SUMMARY[entry]}.`;

export const SCREENS = {
  title: 'Last Charge',
  battery: (percent: number) => `Battery ${percent}%`,
  continue: 'Continue',
  newStory: 'New story',
  map: 'Map',
  back: 'Back',
  settings: 'Settings',
  masterVolume: 'Master volume',
  effectsVolume: 'Effects volume',
  voiceVolume: 'Voice volume',
  shake: 'Screen shake',
  reducedMotion: 'Reduced motion',
  highContrast: 'High-contrast battery',
  touchSize: 'Touch buttons',
  touchSizes: { small: 'Small', medium: 'Medium', large: 'Large' } as Record<string, string>,
  keys: 'Keys',
  keysText: 'Choose an action, then press the new key. Esc always pauses.',
  keyWaiting: 'Press a key…',
  keysReset: 'Reset keys',
  fullscreen: 'Full screen',
  rotate: 'Turn your phone sideways to play.',
  subtitles: 'Subtitles',
  systemVoice: 'System voice',
  replay: 'Play',
  stopReplay: 'Stop',
  noRecording: 'No recording',
  endless: 'Endless',
  endlessText: 'Run on until the battery or the ground gives out. The scenery changes every 500 m.',
  freeRun: 'Free run',
  dailyRun: 'Daily run',
  best: (m: number) => (m ? `Best free run: ${m} m` : 'No run yet'),
  dailyToday: (m: number) => (m ? `Today’s best: ${m} m` : 'No run yet today'),
  dailyInfo: (date: string, best: number) =>
    `The daily run of ${date} is the same for everyone.` + (best ? ` Best on any day: ${best} m.` : ''),
  retry: 'Try again',
  menu: 'Menu',

  runsTitle: 'New story',
  runsText: 'Kip has been to the end once. A hard run plays the same story with one more rule.',
  runsErase: 'Starting erases your current story. Endings found and your Endless bests are kept.',
  runNormal: 'Normal',
  runWon: 'Won',
  runLost: 'The hard run is lost. The story goes on without it.',
  runDone: (name: string) => `Hard run won: ${name}.`,
  shelterTitle: 'Shelter',
  shelterText: 'The story is saved. The battery rests while Kip is in here.',
  shelterLogs: 'Memory archive',
  shelterRadio: 'Radio',
  shelterObjects: 'Collected',
  shelterLeave: 'Go on',
  shelterEmpty: 'The shelf is still empty.',
  radioEmpty: 'Nothing but noise so far.',

  confirmTitle: 'Start over?',
  confirmText: 'This erases your current story. Endings found and your Endless bests are kept.',
  confirmYes: 'Erase and start',
  confirmNo: 'Keep my story',

  pauseTitle: 'Paused',
  pauseText: 'Quitting brings Kip back to the last charger.',
  resume: 'Resume',
  logs: 'Logs',
  quit: 'Quit to title',

  logsTitle: 'Logs',
  logsEmpty: 'Nothing recorded yet. Read notes and play terminals to fill this in.',
  logsNotes: 'Notes and voice logs',
  logsChoices: 'Choices',

  mapTitle: 'Map',
  mapText: 'South to north. Travel to any area Kip has reached.',
  mapHere: 'Kip is here',
  mapLocked: 'Locked',
  mapNew: 'Something new to reach',
  mapClosed: 'Some gaps need the thruster',

  shutdownTitle: 'Kip shut down',
  shutdownText: (area: string) =>
    `The battery hit 0% on ${area}. The last charger can bring Kip back with 30%.`,
  reboot: 'Reboot at last charger',
  fellTitle: 'Kip fell',
  powerTitle: 'Out of power',
  runText: (m: number, best: number, isBest: boolean) =>
    `Kip made it ${m} m.` + (isBest ? ' New best!' : ` Best: ${best} m.`),

  choiceTitle: 'Who gets the power?',
  choiceLater: 'Not yet',
  endingsFound: (n: number, all: number) => `Endings found: ${n} of ${all}`,
  endingUnknown: '???',
  epilogue: 'Someone answers',
  radioOn: 'The radio is still on.',
  credits: 'Credits',
  otherEnding: 'Back to the radio room',

  debug: 'Debug',
  debugText: 'Nothing done here is saved.',
  debugSalvage: 'Robots stripped',
  debugRun: 'Hard run',
  debugLogs: 'All voice logs heard',
  debugJump: 'Start at',
  debugChoice: 'Final choice',
} as const;

/** Controls shown on the title screen: [keys, what they do]. */
export const CONTROLS_HELP: readonly (readonly [readonly string[], string])[] = [
  [['{left}', '{right}'], 'walk'],
  [['{jump}'], 'hop'],
  [['{act}'], 'use / strip'],
  [['{alt}'], 'leave it'],
  [['Esc'], 'pause'],
];

export const ACTION_NAMES = {
  left: 'Walk left',
  right: 'Walk right',
  jump: 'Hop / thruster',
  act: 'Use / strip / confirm',
  alt: 'Leave it',
  scan: 'Scanner',
  swap: 'Switch robot',
  overload: 'Overload',
} as const;

export const TOUCH_LABELS = {
  left: ['◀', 'Move left'],
  right: ['▶', 'Move right'],
  act: ['E', 'Use'],
  alt: ['Q', 'Leave it'],
  scan: ['◎', 'Scanner'],
  swap: ['⇄', 'Switch robot'],
  overload: ['ϟ', 'Emergency Overload'],
  jump: ['⤒', 'Jump'],
  pause: ['II', 'Pause'],
} as const;
