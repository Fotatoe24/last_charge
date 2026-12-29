// Every tunable gameplay number lives here. Distances are tiles, times are seconds, charge is percent points.

export const VIEW = { width: 1280, height: 720, tile: 60, rows: 12 } as const;
export const VIEW_COLS = VIEW.width / VIEW.tile;

export const LOOP = { step: 1 / 120, maxFrame: 0.1 } as const;

export const KIP = {
  width: 1.0,
  height: 1.7,
  accel: 40,
  maxSpeed: 5.8,
  friction: 0.0005, // velocity × friction^dt when there is no input
  stopSpeed: 0.05,
  walkSpeed: 0.5, // faster than this on the ground counts as walking
  gravity: 42,
  maxFall: 22,
  hopVelocity: -15.5,
  coyote: 0.09,
  jumpBuffer: 0.12,
  strideRate: 2.2,
  blinkTime: 0.12,
  blinkMin: 2,
  blinkSpread: 3,
} as const;

export const THRUSTER = { accel: 70, maxRise: 7, duration: 0.9 } as const;

/** The magnet grip on metal walls. */
export const CLIMB = { speed: 3.4, stride: 1.6 } as const;

/** The storm on relay hill. */
export const LIGHTNING = {
  first: 7, // seconds until the first strike after Kip arrives
  every: 6.5,
  warn: 1.6, // how long the metal hums before a strike
  flash: 0.4,
  numb: 0.7, // how long the magnet grip fails after a surge
  throwUp: 5,
  throwBack: 4,
} as const;

/** The cable car from Port Halden up to the station. */
export const RIDE = { length: 5.5, across: 13, up: 12, fade: 0.6, skipAfter: 0.6 } as const;

/** Slippery ground. */
export const ICE = { accel: 14, friction: 0.45 } as const;

export const DRAIN = {
  cold: 2, // multiplies every drain
  hop: 1,
  thruster: 14,
  voiceLog: 2,
  water: 10,
  shareSpark: 10,
  scanner: 1.5,
  climb: 2,
  glow: 0.8, // extra while walking in the metro without Spark
  surge: 12, // lightning, while touching the frame on relay hill
  relay: 40, // repairing the relay, spread over the time it takes
  claw: 8, // caught by Rook's grabber
  warden: 5, // sent back to quarters
  crane: 8, // carried off by a magnet crane
  lure: 20, // answering the false signal
  beacon: 6, // listening to it for too long
  jack: 25, // freeing Rook, spread over the time it takes
  chip: 0.15, // per second, keeping Pip's memory warm
  cableCar: 5,
  ward: 8, // lighting the caretaker's room
  sweep: 5, // the last corner of the park
  mend: 12, // mending the gardener's water line
  seedling: 0.15, // per second in the cold, keeping it warm
  jolt: 6, // lightning in the dish while Kip is tuning it
  gate: 30, // the whole job, spread over the time it takes
  overload: 25,
  valve: 4,
  shelter: 5, // waking one up
  fixCharger: 15, // in a Broken grid run
  fall: 3,
  story: { idle: 0.2, walk: 1.6 },
  endless: { idle: 0.8, walk: 1.4 },
} as const;

export const BATTERY = {
  startCapacity: 100,
  storyStart: 4,
  endlessStart: 100,
  rebootCharge: 30,
  chargerBonus: 20,
  chargerRate: 45,
  fullMargin: 0.5, // this close to capacity counts as full, so the charging hum stops
  leaveWarning: 0.6, // warn when leaving a charger below this fraction
  cell: 14,
  solarCapacity: 25,
  solarRate: 3, // per second, standing still in sunlight
  cleanerCapacity: 25,
  cleanerCharge: 10,
  crewCharge: 60, // four cells
  crewSize: 4, // what the crew counts for in the salvage count
  walkerCharge: 15,
  rookCapacity: 40,
  high: 0.6, // teal above, amber below
  low: 0.25, // red below, eyes dim
  critical: 0.1, // blinks below
} as const;

export const REACH = {
  use: 1.3,
  charger: 1.2,
  sealed: 2.5,
  robot: 1.8,
  rook: 2.6,
  vesper: 2.6,
  swing: 3,
  radio: 14, // how far the radio walker's ping carries
  panel: 1.5,
  exit: 0.3,
  cell: { x: 0.9, y: 1.4 },
  height: 3, // how far above or below an object Kip can still use it
} as const;

export const STORY = {
  floorRow: 10,
  panelHold: 1.5,
  panelDecay: 2,
  gateHold: 10,
  relayHold: 8,
  sweepHold: 2.5,
  fixHold: 3,
  nearSpawn: 6, // a checkpoint before this column is the start of the area
  waterHold: 4,
  fetchTime: 3.5, // how long Spark is gone in the vent
  revealTime: 0.35, // how fast a hidden room opens up around Kip
  shutdownDelay: 0.9,
  hintDelay: 5.6,
  ledgeMargin: 0.5, // solid floor needed on both sides of a safe ledge
  fallMargin: 1, // tiles below the screen before a fall counts
} as const;

export const LIGHT = {
  base: 2.2,
  perCharge: 4,
  spark: 1.5, // extra radius when Spark is along
  night: 0.93, // how dark the ground gets at night (0 to 1)
  nightSky: 0.35, // the sky stays lighter, so the stars show
  softEdge: 1.2, // the light is half gone at the listed radius and ends a little past it
} as const;

/** The signal scene on the roof, in seconds from the moment panel 14 is clean. */
export const SIGNAL = {
  pingAt: 1.4,
  messageAt: 3.2,
  length: 5.5,
  skipAfter: 0.6,
  barTime: 0.5,
  lookAhead: 3, // tiles the camera drifts north
  beeps: [0, 0.5, 1],
  ringLife: 1.6,
  repeatEvery: 7,
} as const;

/** The First Sunset on the roof, in seconds from the moment panel 14 is clean. */
export const SUNSET = {
  down: 7, // the last daylight is gone
  lamps: 9,
  onFrom: 2,
  onEvery: 0.35,
  failFrom: 6.5,
  failEvery: 1,
  flicker: 0.45, // how long a lamp stutters when it comes on, and before it fails
  logAt: 15.6,
  end: 18, // the signal arrives
  dark: 0.72, // how dark the roof gets when only Kip's light is left
  adapt: 5, // seconds until Kip can see the roof again
} as const;

/** Kip finds his old crew in the pass. */
export const MEMORY = {
  found: 0.4,
  back: 2.6,
  status: 6.2,
  length: 8.6,
  skipAfter: 0.6,
  echoSpeed: 0.7,
} as const;

/** Kip's own log, under the task. */
export const KIP_LOG = {
  life: 7,
  gap: 1.7, // between two lines
  shown: 3,
  usedTo: 3, // from this many stripped robots on, Kip only sees parts
  spark: 45, // seconds into an area before he notes that Spark is still there
} as const;

/** The title screen. */
export const MENU = {
  pingEvery: 8,
  pingTravel: 1.1, // seconds from the tower to Kip's antenna
  beeps: SIGNAL.beeps,
  wind: 0.22,
  newCharge: 4, // what Kip wakes up with
} as const;

/** The old caretaker robot, playable with the Sync link. */
export const VESPER = {
  width: 1.2,
  height: 3,
  speed: 3,
  accel: 14,
  climb: 5, // how fast it steps up onto a ledge one tile high
  doorReach: 1.7, // how close it has to stand to hold a blast door
  share: 5, // charge Kip gives when they meet
  liftSpeed: 2.2,
  liftTop: 6,
  liftCost: 5,
  swingTime: 1.3,
  swingHeight: 3.5,
  swingTo: 99,
  edge: 81, // Vesper cannot get past the collapsed walkway
  light: 2.6,
  blackout: 0.6, // how dark the domes get when the generator stops
} as const;

/** The huge scrapyard robot in the metro. */
export const ROOK = {
  greets: 5, // on relay hill, once Kip is past the terminal
  notices: 9, // tiles from which it speaks up
  jackTime: 6,
  salvage: 3, // its battery counts for this many robots
  rise: 1.8, // seconds to get up once it is free
  speed: 2.4,
  gone: 9, // seconds until it has walked off into the dark
  knocks: 2, // parts in the station when it turns up at the door
  leaves: 3.4, // seconds until it is out of the station again
} as const;

/** Rook's searchlight in the metro. Angles are in radians below the horizon. */
export const SEARCH = {
  lampX: -1.5, // the mast, relative to Rook
  lampUp: 6.3,
  wakes: 27, // tiles from Rook at which the lamp starts to search
  reach: 19,
  away: 1.9, // seconds the lamp looks elsewhere: time to move
  warn: 0.5, // it brightens this long before it turns back
  sweep: 3,
  far: 0.26,
  near: 1.15, // steeper than this is right under the lamp, where it cannot look
  half: 0.085,
  notice: 0.35, // seconds in the light until the claw goes out
  clawTime: 0.4,
  grip: 1.3,
  rest: 1.6,
  throwBack: 8,
  throwUp: 6,
  grain: 0.2, // step of the line of sight, in tiles
} as const;

/** The presses in the scrapyard. Times in seconds. */
export const CRUSHER = {
  half: 1.5,
  height: 5,
  open: 2,
  warn: 0.6,
  slam: 0.14,
  down: 0.5,
  rise: 0.5,
  stagger: 0.23, // seconds of difference per column
  mercy: 0.25, // this little under the edge only pushes Kip out
  heard: 16,
} as const;

/** The magnet cranes in the scrapyard. */
export const CRANE = {
  half: 6, // the rail, to each side
  row: 3,
  magnet: 1.1, // Kip hangs this far below the rail's row
  trip: 9, // there and back
  stagger: 0.013,
  reach: 1.2,
  on: 1.9,
  off: 1.6,
  warn: 0.45,
  liftTime: 0.45,
  carryTime: 1.1,
} as const;

/** The second signal. */
export const FALSE_SIGNAL = { from: 24, every: 1.6 } as const;

/** The radio tuner. The dial runs from 0 to 1. */
export const TUNER = {
  start: 0.5,
  slow: 0.1,
  fast: 0.4,
  speedUp: 0.3,
  width: 0.1, // how far around a signal it can be heard
  falseWidth: 0.2,
  clear: 0.7,
  hold: 1.1,
  falseHold: 1.8, // long enough to notice and move on
  thrown: 0.98,
  beat: 0.28,
  silence: 0.8,
  falseBeat: 0.16,
  locks: [
    [{ at: 0.74, real: true }],
    [
      { at: 0.66, real: false },
      { at: 0.2, real: true },
    ],
  ],
  // The Warden's own order goes round and round on both sides of the all-clear.
  warden: [
    { at: 0.7, real: false },
    { at: 0.36, real: true },
    { at: 0.1, real: false },
  ],
  // The station's own dish: two echoes, and Dr. Arceo's log far down the dial.
  dish: [
    { at: 0.72, real: false },
    { at: 0.34, real: false },
    { at: 0.13, real: true },
  ],
  // Below everything else, very faint. Only for those who keep listening.
  deep: [
    { at: 0.3, real: false },
    { at: 0.9, real: true },
  ],
} as const;

/** What a generator part does to Kip while he carries it, times how heavy it is. */
export const LOAD = {
  of: { basement: 0.5, lighthouse: 1, antenna: 0.6 },
  hall: 0.5, // all three, packed well and strapped on by Vesper
  hop: 0.1, // slower off the ground
  walk: 0.12,
  drain: 0.25,
} as const;

/** The frozen bay. Seconds. */
export const THIN_ICE = {
  holds: 0.7, // under Kip alone: long enough to walk on, not to stand on
  holdsLoaded: 0.12, // with something heavy it gives way before he is on the next piece
  heavy: 0.9,
  heals: 2.5,
  refreeze: 3,
} as const;

/** The wind on the cliffs. It pushes Kip back south. */
export const GUST = {
  from: 20, // column
  every: 6,
  calm: 3.6,
  warn: 1,
  push: 2.2,
  shelter: 3, // tiles behind something solid
} as const;

/** The empty batteries under the station. */
export const SHELLS = { from: 12, to: 65, count: 214 } as const;

/** The quarantine robot in the station. Distances in tiles, times in seconds. */
export const WARDEN = {
  rail: 24, // the corridor it scans, south of where it hangs
  speed: 9, // faster than Kip can run
  rest: 0.7, // at each end
  half: 0.6, // of the light on the floor
  wakes: 12, // it starts to scan when Kip is this close to the corridor
  past: 1.6,
  quarters: 2.5, // how far before the corridor it puts Kip down
  fade: 0.9,
  dockHold: 2.5,
} as const;

/** Kip's four symbols, and how Vesper takes them. */
export const REPLY = {
  settle: 0.35, // so that the press that skips a line does not also answer
  showTime: 5.5,
} as const;

/** Stepping into the radio room for the first time. */
export const LAST_LIGHT = {
  from: 9, // tiles before Vesper
  fade: 1.8,
  pingEvery: 4,
  dark: 0.94,
} as const;

/** The ceiling of the generator hall gives way when Kip comes near the generator. */
export const ROOF = {
  notices: 3, // tiles before the middle, past the far door
  hit: 8, // charge a slab costs; it never takes the last bit
  reach: 1.4,
  drop: 0.35, // seconds a slab falls
  // Where and when each slab lands, from the middle and from the first crack.
  slabs: [
    { x: 0.8, at: 1 },
    { x: -2.6, at: 1.8 },
    { x: 3.2, at: 2.6 },
  ],
} as const;

/** After the credits, if the relay carries the call south. */
export const EPILOGUE = { ping: 2.5, answer: 7, end: 3 } as const;

/** The ending scenes. Times in seconds, places in tiles on the stage. */
export const FINALE = {
  stageWidth: 21.3,
  kipSpeed: 3.4,
  vesperSpeed: 2.6,
  reach: 0.9,
  pause: 0.6, // before a robot acts by itself
  give: 3.5,
  trade: 5,
  fade: 4,
  last: 7,
  walk: 11,
  credits: 18,
  tend: 34, // how long the power lasts in the garden
  tendLeast: 0.15,
  seedling: 0.25,
  roadStart: 400,
  cardEnd: 2.2,
  ownTask: 5, // how long the card shows the task Kip gave himself
  green: 55, // the First Green: a sprout comes up while the player may stay
  sprout: 0.3, // how far it gets in that time
  leaveAfter: 0.6, // seconds of walking against the wall before the scene ends
} as const;

export const WATER = {
  surface: 0.2, // the water line sits this far below the top of its tile
  zapEvery: 0.45,
} as const;

export const SPARK = {
  behind: 1.15, // where it hovers, relative to Kip
  above: 0.55,
  pull: 14, // spring strength and damping of the follow movement
  damping: 5.5,
  snap: 12, // farther away than this it jumps to Kip
  secretReach: 7,
  chirpEvery: 4,
  idleChirp: 14,
  excited: 1.2, // seconds the "!" shows
  ahead: 1.9, // from the metro on it flies in front of Kip
  aheadAbove: 0.35,
  hiding: 0.75, // how close behind Kip it stays when it is afraid
  startle: 0.15, // seconds until it chirps at a sound
  sings: 1.8,
  mark: 12, // how far away it sees the crew's paint mark
  blinks: 1.1, // seconds it looks at the crew, then at Kip
} as const;

/** Steering Spark. */
export const SCOUT = {
  from: 'metro',
  units: 20, // its whole battery
  least: 2, // it does not take off with less
  drain: 1, // per second
  refill: 5, // per second, taken from Kip
  reserve: 15, // Kip keeps this much
  speed: 6.5,
  rise: 4.5,
  sink: 0.9,
  ease: 9, // how quickly it reaches those speeds
  size: 0.6,
  top: 0.4, // rows it stays between
  bottom: 11.4,
  leash: 24, // tiles from Kip
  reach: 1,
  reachUp: 3.4,
  home: 2.6,
  light: 2.6,
  hintAt: 7, // seconds into the metro
} as const;

/** Where on the highway Spark hears something worth repeating. */
export const MIMIC = { alarmAt: 26, bellAt: 58, voiceAt: 112 } as const;

/** The children's song: an original melody. Each note is semitones above `base`, and beats. */
export const SONG = {
  base: 523.25,
  beat: 0.34,
  wait: 2.2, // the charger's own sounds come first
  pause: 2,
  volume: 0.1,
  notes: [
    [4, 1],
    [7, 1],
    [12, 1],
    [11, 2],
    [7, 1],
    [9, 1],
    [5, 1],
    [9, 1],
    [7, 3],
    [4, 1],
    [7, 1],
    [12, 1],
    [14, 2],
    [11, 1],
    [12, 1],
    [9, 1],
    [11, 1],
    [12, 3],
  ],
} as const;

export const EFFECTS = {
  memoryFade: 1.2,
  landMin: 3, // softer landings than this make no sound or dust
  landMax: 22,
  shakeFrom: 18, // landing speed that shakes the screen (a normal hop lands at about 15)
  shakeLand: 0.35,
  shakeFall: 0.6,
  shakeDecay: 1.8,
  shakePixels: 14,
  hopStretch: 0.13,
  landSquash: 0.2,
  squashRecover: 0.00002, // squash × this^dt
  slumpTime: 0.7,
  panelFold: 0.4, // seconds the solar panel takes to fold out
  maxDust: 24,
  dustLife: 0.45,
  brushEvery: 0.24,
} as const;

export const AUDIO = {
  master: 0.7,
  hum: 0.09,
  machines: 0.05,
  wind: 0.12,
  jet: 0.22,
  radio: 0.05,
  lowBatteryEvery: 1.4,
} as const;

export const VOICE = {
  // How long a line stays up when it has no recording, by its length.
  subtitleMin: 5,
  subtitleMax: 10,
  readingSpeed: 15, // characters per second
  loadTimeout: 4,
  systemRepeat: 10, // the same system line is not repeated sooner than this
  preloadReach: 10, // tiles from a terminal at which its recording starts loading
  // Evens out the recordings: some were made louder than others.
  levels: {
    narrator: 1.2,
    arceo: 0.7,
    tomas: 1,
    mae: 1,
    vos: 1,
    nell: 1,
    vesper: 1,
    rook: 1,
    warden: 1,
    answer: 1,
    aurora: 1,
    system: 1,
  },
  faint: 0.3, // for a line that comes from very far away
  duck: 0.4, // ambience volume while someone speaks
  static: 0.012,
  toyHiss: 0.005, // Nell's toy recorder
  heavyStatic: 0.05,
  skipAfter: 0.3, // a line cannot be skipped sooner than this
  cardGap: 1.5, // silence between the opening title cards
} as const;

export const CAMERA = { anchor: 0.42, follow: 6 } as const;

export const FADE_RATE = 2;

export const ENDLESS = {
  spawnX: 3,
  firstLength: 16,
  lengthMin: 5,
  lengthSpread: 10,
  topMin: 6,
  topMax: 10,
  gapMin: 2,
  gapSpread: 2,
  wideGap: 3, // after a gap this wide the next roof is never higher
  bigGapFrom: 303, // column; always past the thruster, and the same for every player of a seed
  bigGapChance: 0.3,
  bigGapExtra: 2,
  crateChance: 0.35,
  stackChance: 0.4,
  cellChance: 0.6,
  cellHeight: 2.6,
  chargerEvery: 90,
  chargerMinLength: 7,
  chargerCharge: 45,
  thrusterAt: 250,
  initialTiles: 60,
  lookahead: 40,
  chargerReach: 1.1,
  zoneLength: 500, // metres until the scenery changes
  zoneFade: 24, // metres over which the background blends
} as const;

/** Emergency Overload. What it costs is DRAIN.overload. */
export const OVERLOAD = {
  spare: 3, // what has to be left afterwards
  leap: 10.5, // tiles per second along the ground
  rise: 17.5,
  brake: 26, // how fast Kip can hold back in the air
  rest: 3, // seconds at a charger until he has cooled down
  reach: 1.8, // from a jammed door
  wardenReach: 5, // from the start of its corridor
  wake: 3, // seconds a walker walks
} as const;

/** The water in the tunnel under the dam. */
export const VALVE = {
  hold: 1.5,
  open: 9, // seconds until the water is back
  falls: 1,
  rises: 1.3,
  surface: 9, // its row
  depth: 2,
  between: 91, // the ledge between the two pools
} as const;

/** Power boards. */
export const BOARD = {
  unit: 5, // charge in one unit that Kip lends
  spare: 5,
  earthed: 1.7, // how much longer the storm waits with the earth rod on
} as const;

/** The second meter in the cold. 1 is warm, 0 is frozen stiff. Rates are per second. */
export const HEAT = {
  lasts: 18, // seconds from warm to frozen
  lastsCoil: 40,
  storm: 1.5, // faster in a gust or a blizzard
  vent: 0.6,
  charger: 0.6, // also a lit shelter
  sun: 0.15,
  coil: 0.3, // standing still with the heat coil
  coilCost: 1.2,
  coilFrom: 0.6, // it does not bother above this
  still: 0.4, // seconds of standing still until it starts
  spare: 15, // the coil leaves Kip this much
  stiffFrom: 0.4, // his joints stiffen below this; at 0 they are as bad as the heaviest load
} as const;

/** Maintenance shelters. */
export const SHELTER = { spare: 3, blink: 1.2, charger: 4 } as const;
