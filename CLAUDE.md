# CLAUDE.md — Last Charge (browser game)

You are building **Last Charge**, a complete 2D side-scrolling platformer that runs in the browser. This file is the whole brief: the story, every rule, the level layouts, the build order and how to check your work. Read it all before writing code, then work through the milestones in section 13 one at a time.

A working prototype is in `reference/prototype.html` (one HTML file, open it in a browser). It already has the feel we want: Kip's movement, the battery, Act 1 of the story and an Endless mode. **Port it, don't throw it away.** Keep its numbers (section 5) unless a milestone says to change them.

> **The story has grown since this brief was written.** `docs/GDD.md` is the current story and design, and `docs/STORYLINE.md` says what is built, what comes next (M15 onward) and which document wins. The rules, numbers, tech and working method below still hold.

---

## 1. The game in one paragraph

Kip (unit K1P) is a small rooftop maintenance robot that wakes up years after the world went quiet, with 4% battery and nobody left. A faint radio signal pings from the far north. Kip scavenges parts to stretch every percent of charge, crosses a dead world to reach the signal, and at the end must decide whether to give away the battery the player has protected all game. Every action costs power: walking, hopping, boosting, even standing still. The tone is quiet, lonely and hopeful at the edges.

Two modes:
- **Story**: three acts, ten areas, four endings (one hidden). About 60–90 minutes.
- **Endless**: procedurally generated rooftops, go as far as you can.

---

## 2. Tech stack and project layout

- **Vite + TypeScript**, no game engine. Render with the **Canvas 2D API** at a fixed logical size of **1280 × 720** (16:9), scaled to fit the window with letterboxing.
- **No image files.** All art is drawn in code with canvas paths, like the prototype. Fonts come from Google Fonts only (Chakra Petch for display, Inter for UI text).
- **Audio**: sound effects are synthesized with the Web Audio API (no SFX files). **Exception: voice lines** are MP3 files in `public/audio/voice/`, named by the IDs in `docs/VOICE_SCRIPT.md`. Follow that file for when each line plays, subtitles and settings, and keep the game working if any file is missing.
- **Tests**: Vitest. Lint: ESLint + Prettier.
- Must run at 60 fps on a mid-range laptop and be playable on a phone (touch controls).
- Deploys as a static site (`npm run build` → `dist/`), e.g. to Vercel or GitHub Pages.

```
last-charge-web/
  CLAUDE.md
  reference/prototype.html        # the working prototype, read-only
  docs/VOICE_SCRIPT.md            # every voice line: IDs, triggers, text, playback rules
  public/audio/voice/             # voice MP3s named <ID>.mp3 (added over time)
  index.html
  src/
    main.ts                       # boot, canvas, resize, game loop
    core/                         # loop, input, camera, rng, save, audio
    world/                        # tiles, level parser, collision, camera bounds
    entities/                     # kip.ts, vesper.ts, spark.ts, objects (chargers, pickups...)
    systems/                      # battery.ts, interact.ts, story.ts, flags.ts, darkness.ts, cold.ts, water.ts
    render/                       # draw functions: kip, robots, tiles, backgrounds per region, hud, ui
    levels/                       # one .txt file per area (ASCII, section 7) + areas.ts (metadata)
    story/                        # dialogue.ts (all text), endings.ts
    modes/                        # story.ts, endless.ts
    ui/                           # title, pause, settings, choice prompt, log viewer, endings (HTML overlays)
  tests/                          # vitest unit tests + bot playthrough tests
```

Commands: `npm run dev`, `npm run build`, `npm test`, `npm run lint`.

---

## 3. Rules for working on this project

1. **One milestone at a time.** Finish its checklist, run `npm test` and `npm run build`, then commit with a message like `M3: interaction and story flags`. Don't start the next milestone in the same commit.
2. **All tunable numbers live in `src/core/tuning.ts`.** No magic numbers in gameplay code.
3. **All player-facing text lives in `src/story/dialogue.ts`**, keyed by id, so it can be edited in one place. Voiced lines must match `docs/VOICE_SCRIPT.md` word for word.
4. **Levels are data.** Every area is an ASCII file in `src/levels/` parsed at load. Don't hard-code level geometry in TypeScript.
5. **Every area must be completable.** The bot test (section 12) must pass for each area before its milestone is done.
6. Keep the prototype's look: flat colors, 3 px dark outlines (`#1e2026`), no gradients except glows.
7. When something in this brief is unclear, choose the simplest version that keeps the game fun, write the decision in `DECISIONS.md`, and keep going.
8. Don't add libraries beyond the stack above without writing the reason in `DECISIONS.md`.

---

## 4. Controls

| Action | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Walk | ← → or A / D | Left stick / D-pad | ◀ ▶ buttons |
| Hop | Space, W or ↑ | A / Cross | ⤒ button |
| Thruster (once unlocked) | Press jump again in the air and **hold** | Same | Same |
| Use / strip / confirm | E | X / Square | E button |
| Leave it / cancel | Q | B / Circle | Q button |
| Scanner (once unlocked) | F (toggle) | Y / Triangle | Scan button |
| Switch robot (Act 3, with Sync link) | Tab | LB / RB | Swap button |
| Pause / menu | Esc | Start | Pause button |

Use a jump buffer (0.12 s) and coyote time (0.09 s). Touch buttons appear only on coarse pointers. Allow key remapping in Settings (stretch goal).

---

## 5. Core rules and starting numbers

### Scale
- **1 tile = 60 px** at the 1280 × 720 logical size. The screen shows 12 rows and about 21 columns.
- Kip's collision box is **1.0 × 1.7 tiles**. His art fills that box (body 1.0 × 1.36, boots below, backpack behind, antenna above).
- Areas are 12 rows tall. Floor surface is usually row 10.

### Movement (from the prototype)
| Name | Value |
|---|---|
| Acceleration | 40 tiles/s² |
| Max walk speed | 5.8 tiles/s |
| Ground friction | velocity × 0.0005^dt when no input |
| Gravity | 42 tiles/s², max fall 22 tiles/s |
| Hop velocity | −15.5 tiles/s (clears about 2.8 tiles up, about 4 tiles across) |
| Coyote time / jump buffer | 0.09 s / 0.12 s |
| Thruster | +70 tiles/s² upward, max rise 7 tiles/s, 0.9 s per jump, refills on landing |

Collision is axis-separated AABB against solid tiles (move X, resolve, move Y, resolve), as in the prototype.

### Battery
The battery is the heart of the game. It has **charge** and **capacity** (starts at 100). The HUD shows percent of capacity; Kip's backpack shows 5 segments that are teal above 60%, amber from 25–60%, red below 25%, and the last segment blinks below 10%. Kip's eyes dim below 25%.

| Drain (story) | Per second / per use |
|---|---|
| Standing still | 0.2 |
| Walking | 1.6 |
| Hop | 1 per hop |
| Thruster | 14 per second |
| Scanner on | 1.5 per second |
| Playing a voice log | 2 per log |
| Cold areas | all drain × 2 unless the heat coil is installed |
| Deep water (touching it) | 10 per second, and chargers short out in water |

| Gain | Amount |
|---|---|
| Charger (save point) | +20 on first touch, then +45 per second while standing at it |
| Battery cell pickup | +14 |
| Solar panel upgrade | +3 per second while standing still in a sunlight zone |
| Stripping a dead robot | see the choices in section 8 |

**At 0%** Kip freezes, his eyes go dark and the game shows *Kip shut down*: reboot at the last charger with 30% charge. **Falling into a gap** costs 3% and puts Kip back at the last safe ledge (Story) or ends the run (Endless).

### Light and darkness
Some areas are dark. Draw the world, then a near-black overlay with a soft hole around Kip. The hole's radius is `2.2 + 4 × (charge / capacity)` tiles, so low battery means seeing less. Chargers and battery cells glow through the dark.

---

## 6. Story

### Characters
| Character | Who | How the player meets them |
|---|---|---|
| **Kip (K1P)** | Small orange rooftop maintenance robot. Capsule body (head and torso in one), screen face with two glowing dot eyes, side camera lens, white backpack battery with a red stripe, antenna from the backpack, one working arm (shoulder pod + cleaning brush), one broken arm stub with sparking wires, short legs with red-orange boots. No voice: talks through short system lines like `TASK: clean panel 14`. | Player character. |
| **Vesper (V-SPR)** | Tall, old caretaker robot at the research station. Patient, worn out, loyal to its last order. Has been powering the signal with its own battery for years. | End of Act 3, wired into the transmitter at 1%. |
| **Spark** | Palm-sized scout drone, curious and jumpy. Chirps and blinks. | Stranded on a flooded rooftop downtown, only if the player shares charge. |
| **Dr. Lina Arceo** | The station's last scientist. Calm, tired, hopeful. Gave Vesper its order. | Voice logs in terminals. |
| **Tomas and Mae** | Dam engineers who stayed behind to keep power flowing north. Tomas jokes; Mae worries. | Voice logs and notes at the dam. |
| **The walkers** | Robots that tried to reach the station after the people were gone. | Frozen along the mountain pass. |
| **Kip's old crew** | Rooftop robots Kip worked beside. | Powered down on the roof in Act 1. |

### The world before (revealed through notes and logs, never told up front)
1. Cities ran on small helper robots like Kip.
2. **The Quiet**: a sickness that made people sleepy and weak, then they didn't wake.
3. Scientists at a cold northern research station thought the cold slowed it and called everyone north.
4. Engineers kept the hydro dam running to power the station.
5. The cure didn't come in time. The last scientist told a caretaker robot to keep the signal going "in case anyone is still out there".
6. Most robots kept doing their last task until their batteries ran out, so the world is full of machines frozen mid-job.
7. The twist players slowly realise: the signal was meant for people. A robot answered.

### Kip's task log (shown in the HUD as `TASK: …`)
`Reach the charger` → `Clean panel 14` → `FIND SOURCE` → (after the dam) `DON'T LET IT STOP` → the ending line.

### Structure
| Act | Areas | New mechanic | Upgrade found |
|---|---|---|---|
| 1 · Waking up | B1 Storage, F1 Offices, F2 Break room, F3 Server room, Roof | Battery, chargers, hop, darkness | Battery capacity (dead cleaner) |
| 2 · Following the signal | Flooded downtown | Water shorts chargers, Spark | **Thruster** |
| | Highway and suburbs | Long gaps between chargers, night | **Bigger battery + solar panel** |
| | Hydro dam | Machines that need power, hidden areas | **Scanner** (shows parts and hidden paths) |
| | Frozen pass | Cold doubles drain, warm vents | **Insulated shell + heat coil** |
| 3 · The source | Research station, the last storm | Two-robot play (with Sync link) | — |

Each area is a few connected screens wide (40–140 tiles). Areas unlock in order. Earlier areas stay replayable from a simple **map screen** so the player can go back with new upgrades (for example the sealed room in F3).

---

## 7. Levels

### File format
Each area is a text file in `src/levels/`, 12 rows tall, any width. A small header block on top, then the rows:

```text
id: b1_storage
theme: storage          # storage | office | break | server | roof | downtown | highway | dam | pass | station
dark: false
cold: false
task: Reach the charger
intro: SYSTEM REBOOT. Battery 4%. Find power before you shut down again.
next: f1_offices
---
############################################
#..........................................#
...
```

Tile legend (the parser must accept all of these):

| Char | Meaning | Solid |
|---|---|---|
| `#` | Concrete / wall / floor (draw a light top band where the tile above is open) | yes |
| `=` | Metal bridge or grate (one tile thick) | yes |
| `b` | Crate | yes |
| `d` | Desk or cabinet | yes |
| `c` | Car (draw a car across neighbouring `c` tiles) | yes |
| `%` | False wall: looks solid, is passable, revealed by the scanner | no |
| `~` | Deep water (drains 10%/s, shorts chargers placed in it) | no |
| `^` | Ice: low friction | yes |
| `.` | Empty | no |
| `_` | Gap: no floor, falling | no |
| `s` | Sunlight zone (solar charging) | no |
| `w` | Warm vent zone (cancels cold) | no |

Object legend (an object stands on the tile below it; the parser removes it from the tile grid):

| Char | Object |
|---|---|
| `S` | Kip spawn |
| `C` | Charger (save point) |
| `X` | Stairs / door to the next area |
| `H` | Roof hatch (exit) |
| `E` | Fire escape or final exit of an area |
| `N` | Note (E to read) |
| `T` | Terminal with a voice log (E to play, costs 2%) |
| `L` | Wall log / text panel (E to read) |
| `R` | Dead robot you can strip or leave (choice) |
| `K` | Old crew robots (choice) |
| `P` | Panel 14 (hold E to clean) |
| `Z` | Sealed room (needs thruster) |
| `U` | Upgrade pickup (which one is set in `areas.ts`) |
| `+` | Battery cell pickup (+14) |
| `D` | Spark the drone (Act 2) |
| `G` | Gate wheel (dam choice) |
| `V` | Vent where Spark can fly in |
| `W` | Frozen walker (decor, optional strip) |
| `O` | Radio walker (choice) |
| `Y` | Vesper |
| `F` | Fuse / generator part (Act 3) |

Decoration (windows, lamps, server racks, skyline, snow) is generated per theme, as in the prototype's `makeDeco`, using a seeded random number generator so it looks the same every visit.

### Act 1 layouts (port these exactly; they are the prototype's levels)
Floor surface is row 10. The column numbers are on top.

#### B1 · Storage room (start) (44 wide)
```text
        0         1         2         3         4   
        01234567890123456789012345678901234567890123
   0    ############################################
   1    #..........................................#
   2    #..........................................#
   3    #..........................................#
   4    #..........................................#
   5    #..........................................#
   6    #..........................................#
   7    #..........................................#
   8    #.....................b..........b.........#
   9    #.S.....C.......b....bb.....b....bb......X.#
  10    ############################################
  11    ############################################
```

#### F1 · Offices (52 wide)
```text
        0         1         2         3         4         5 
        0123456789012345678901234567890123456789012345678901
   0    ####################################################
   1    #..................................................#
   2    #..................................................#
   3    #..................................................#
   4    #..................................................#
   5    #..................................................#
   6    #..................................................#
   7    #..................................................#
   8    #.........................................b........#
   9    #.S.......d...N...d.......d......R.......db......X.#
  10    ####################################################
  11    ####################################################
```

#### F2 · Break room (52 wide)
```text
        0         1         2         3         4         5 
        0123456789012345678901234567890123456789012345678901
   0    ####################################################
   1    #..................................................#
   2    #..................................................#
   3    #..................................................#
   4    #..................................................#
   5    #..................................................#
   6    #..................................................#
   7    #..................................................#
   8    #..................................................#
   9    #.S.....................C........T...............X.#
  10    #############__#########################___#########
  11    #############__#########################___#########
```

#### F3 · Server room (dark) (52 wide)
```text
        0         1         2         3         4         5 
        0123456789012345678901234567890123456789012345678901
   0    ####################################################
   1    #..................................................#
   2    #..................................................#
   3    #..................................................#
   4    #......................Z...........................#
   5    #...................#######........................#
   6    #..................................................#
   7    #..................................................#
   8    #.....................................b............#
   9    #.S.......L.....................b.....bb.........H.#
  10    ####################################################
  11    ####################################################
```

#### Roof · Panel 14 (60 wide)
```text
        0         1         2         3         4         5         
        012345678901234567890123456789012345678901234567890123456789
   0    #..........................................................#
   1    #..........................................................#
   2    #..........................................................#
   3    #..........................................................#
   4    #..........................................................#
   5    #..........................................................#
   6    #..........................................................#
   7    #..........................................................#
   8    #........................b.................................#
   9    #.S....K................bb................P...C.........E..#
  10    #################__#############====########################
  11    #################__#############____########################
```

Act 1 beats and text (all text goes in `dialogue.ts`):
- **B1**: wake at 4%. Hint after the intro: "← → walk · Space hop · E use. Stand at a charger to refill." Charger message: "Charger: save point. Stand still here until the battery is full." If Kip leaves a charger below 60%, warn him: "Battery only N%. The next charger may be far. Going back to top up is safer."
- **F1**: note "A cold coffee and a note: “Back Monday.” The date on it is years old." Dead cleaner: "A cleaning unit, frozen mid-hallway at 0%. Its cell still holds charge." E = strip (+25 capacity, +10 charge, salvage +1, "It feels wrong. And necessary."). Q = leave ("You straighten its brush and move on.").
- **F2**: terminal log, Dr. Arceo: "If anyone hears this, come north. The station still has power."
- **F3** (dark): log "TASK LOG: “SYNC LINK: missing.” Something Kip used to have." Sealed room up on the ledge: "Too far to hop. Come back with a thruster." With the thruster it opens: inside are a battery cell and a log about Kip's old crew ("Crew K1–K4: rooftop array, tower 7. K1P sent for repair.").
- **Roof**: old crew, E = strip (+15 charge, salvage +1, "Sorry, team."), Q = leave ("You leave them facing the sunrise."). Panel 14: hold E for 1.5 s. Then: "Panel 14: clean. Then, on the old work radio: a faint repeating ping from the north. Something else is still running." Play the ping (three 880 Hz beeps) with rings drawn from Kip's antenna. Task becomes `FIND SOURCE`. The fire escape only works after the panel is clean.

### Act 2 and 3 areas (author these levels yourself)
Follow the beats in order, left to right. Use the tile and object legend above. Keep every gap and ledge within the movement limits in section 5 for the abilities Kip has at that point, and make the bot test pass. Keep chargers about 60–120 tiles apart (closer in hard sections).

**Flooded downtown** — theme `downtown`, about 140 wide, task `FIND SOURCE`. Muddy green-grey city, water in the streets.
1. Street exit from the tower. First puddle teaches that water drains battery fast.
2. Route over car roofs, awnings and fallen billboards to stay dry.
3. Hospital door with a note: "No more beds."
4. Charger on a dry rooftop. A second charger stands in the water and is shorted out (sparks, doesn't work).
5. **Spark** stuck in wires on a rooftop at 2%. E = share 10% charge (`shared_drone = true`: Spark follows Kip, adds +1.5 tiles to the light radius in dark areas, chirps near secrets). Q = leave it.
6. **Thruster upgrade** on a delivery robot frozen mid-flight in a shop window (`U`). Tutorial text: "Press jump again in the air and hold it. Burns 14% a second."
7. Broken bridge out of the city, a 6-tile gap that needs the thruster. Exit.

**Highway and suburbs** — theme `highway`, about 150 wide. Grey dusk, long road, cars all pointing north.
1. Abandoned cars to climb over (hood 1 tile, roof 2 tiles).
2. **Upgrade: bigger battery + fold-out solar panel** (+25 capacity, solar charging) in a broken-down utility robot. Sunlight zones (`s`) appear from here on.
3. Notes on house doors: "Gone north to the station." A child's drawing of a family and a little robot.
4. A car radio plays Dr. Arceo's original call north (voice log).
5. Night falls in the second half: the area turns dark (no sunlight zones) and the player must plan between chargers. One charger at a dead gas station. Exit.

**Hydro dam** — theme `dam`, about 120 wide with a lower level. Cold blue concrete, the dam still hums.
1. Steady power: chargers are closer together here; it should feel almost safe.
2. Control rooms with voice logs from Tomas and Mae, ending with Mae: "If we leave, the station goes dark."
3. **Scanner upgrade** (F to toggle, 1.5%/s): shows false walls (`%`), parts and hidden paths in an outline overlay.
4. Turning point log: the signal isn't a call for rescue, it says someone is still there, waiting. Task becomes `DON'T LET IT STOP`.
5. **Gate choice** (`G`): spend 30% charge and about 10 seconds holding E to unjam the gates and send power north (`dam_fixed = true`), or skip it.
6. **Hidden Sync link** in a sealed turbine room behind a false wall below the dam. Two ways in: with Spark, press E at the vent (`V`) and Spark fetches it; without Spark, a hard optional route through flooded tunnels that needs the thruster and almost a full battery. Sets `sync_link = true`. Kip's log in Act 1 already said it was missing.

**Frozen pass** — theme `pass`, about 130 wide, `cold: true`. White and silent, snow falling.
1. Cold doubles every drain. Kip must hop between warm vents (`w`) and sunny rocks.
2. The walkers: robots frozen in the snow, each a few steps farther than the last. Scanning one shows its last task. Two can be stripped (+15 charge each, salvage +1 each) or left.
3. **Insulated shell + heat coil** in a supply crate halfway up: cancels the cold multiplier.
4. **Radio walker** (`O`) still repeating the signal. E = take its radio (`took_radio = true`: a shortcut opens and the climax is easier). Q = leave it calling.
5. At the top, through a blizzard, a single blinking light on the northern coast: the station. Exit.

**Research station** — theme `station`, about 100 wide, Act 3.
1. Snow-buried domes, empty beds, a greenhouse full of dead plants.
2. Radio room: **Vesper** wired into the transmitter at 1%. Kip automatically shares 5% to keep it awake long enough to talk.
3. Vesper's logs: the last scientist told it "Keep calling. Someone will come." Kip is the first answer it ever got. In Vesper's chest: a tray of seeds kept warm by its last power.
4. Vesper's first words depend on choices: `salvage_count >= 3` → "ARE YOU HERE FOR MY PARTS?"; all voice logs heard → it greets Kip by his call sign as a friend; otherwise it treats Kip as a stranger.
5. **The last storm (climax)**: a blizzard knocks out the generator. Kip crosses the dark, frozen generator hall using every upgrade: thruster over collapsed walkways, scanner to find 3 fuses (`F`), heat coil to survive the cold, Spark's light if it came. If `dam_fixed`, power flickers in from the south and two extra chargers work. If `took_radio`, Kip can call Vesper to open the hall's far door remotely.
6. **Two-robot mode** if `sync_link`: Tab switches between Kip and Vesper. They share one battery pool. Vesper is 1.2 × 3 tiles, slow (3 tiles/s), can't jump, resists cold, holds heavy doors open while standing in them, pulls far levers with a long arm, and Kip can ride on Vesper's head across gaps. Use at least three two-robot puzzles: Vesper holds the blast door while Kip slips through; Kip powers a lift so Vesper can ride up; Vesper's arm swings Kip across a collapsed walkway. Without the Sync link, Vesper stays in the radio room and those rooms have a Kip-only route.
7. Generator restored: back in the radio room, the final choice (section 9).

---

## 8. Choices, flags and saving

All choices are E (take / help) or Q (leave), shown in a choice prompt above the object. Each one is permanent and saved.

| Flag | Set by | Effect later |
|---|---|---|
| `salvage_count` (0–4) | Stripping the F1 cleaner, the roof crew, the two walkers | Vesper's first words; hidden ending needs `<= 1` |
| `shared_drone` | Sharing charge with Spark | Spark follows, lights dark rooms, fetches the Sync link, is with Kip in *Walk on* |
| `logs_heard` (list of ids) | Playing voice logs | All heard → Vesper greets Kip as a friend; ending screen shows the count |
| `dam_fixed` | Unjamming the dam gates | Extra power in the climax; needed for *Both wake* |
| `sync_link` | Finding the hidden chip | Vesper playable in the climax and the ending |
| `took_radio` | Taking the radio walker's radio | Remote door in the climax; if left, a second faint signal plays in the final scene |
| Upgrades | `thruster`, `solar`, `scanner`, `heat_coil` | Abilities |

Save to `localStorage` under `lastcharge.save.v1` (wrap every read and write in try/catch; the game must still run if storage is unavailable). Save on every charger touch and area change. Save shape:

```ts
interface SaveData {
  version: 1;
  area: string;            // level id
  checkpoint: { area: string; x: number };
  charge: number;
  capacity: number;
  upgrades: { thruster: boolean; solar: boolean; scanner: boolean; heatCoil: boolean; syncLink: boolean };
  flags: { salvageCount: number; sharedDrone: boolean; damFixed: boolean; tookRadio: boolean; logsHeard: string[]; resolved: string[] };
  task: string;
  endingsSeen: string[];
  endlessBest: number;
}
```

`resolved` lists object ids that were already used (stripped robots, read notes, cleaned panel) so they stay that way.

---

## 9. Endings

Shown as a choice screen in the radio room after the generator is restored. The station can power one machine, or two if `dam_fixed`.

| Ending | Choice | Available | What happens |
|---|---|---|---|
| **Keep calling** | Give your battery to Vesper | Always | Kip shuts down in the radio room. Vesper wakes, plants the seeds, and the signal keeps going. Last shot: a green sprout under the dome, the ping still sounding. |
| **The garden** | Power the greenhouse | Always | Both robots wind down together in the warm room. Years later the dome is full of plants. Nobody is left to see it, but life is back. |
| **Walk on** | Keep your battery | Always | Vesper's light goes out. Kip takes the seeds and walks south alone, his own small signal pinging. Task: `FIND SOMEONE`. If `shared_drone`, Spark goes with him. |
| **Both wake** (hidden) | — | `dam_fixed` and `salvage_count <= 1` | Both robots wake, plant the seeds together, and the signal keeps calling, now from two voices. |

With `sync_link`, the player **controls** the final moments instead of watching: as Vesper carrying Kip to the window and planting the first seed (*Keep calling*), switching between both tending the greenhouse until the power fades (*The garden*), as Vesper for its last steps handing Kip the seed tray (*Walk on*), or a short co-op walk south under the credits (*Both wake*).

Each ending is a short playable or animated scene (drawn in canvas), then a text card, the choices summary ("You stripped 2 robots. You heard 5 of 7 voice logs. You fixed the dam."), and credits. Record it in `endingsSeen`. The title screen shows which endings you have found (hidden ones as "???").

---

## 10. UI and HUD

Build menus and dialogs as accessible HTML overlays on top of the canvas (real `<button>`s, focus rings, Esc closes), and draw the in-game HUD on the canvas.

- **Title**: Continue (if a save exists), New story, Endless, Settings, endings found. Behind it, Kip on a night rooftop with the skyline moving slowly.
- **HUD** (top left): battery bar with percent, capacity when above 100, small icons for unlocked upgrades. **Top right**: area name and `TASK: …` (Endless: distance in metres and best).
- **Prompt bubble** above Kip near interactive objects: "E · read", "E · strip its battery    Q · leave it", "Hold E · clean panel 14" with a fill bar.
- **Message box** at the bottom: wraps text, fades out after a few seconds, never covers the HUD.
- **Pause**: Resume, Map, Logs (every found note and voice log, readable again), Settings, Quit to title.
- **Map screen**: the ten areas as a simple route from the tower north to the station; locked ones greyed out; a marker on any area with something you can now reach (for example F3's sealed room once you have the thruster).
- **Settings**: master and effects volume, screen shake on/off, reduced motion (also follow `prefers-reduced-motion`), high-contrast battery (adds patterns to the segments so they don't rely on colour), touch button size, key remapping (stretch).
- **Shutdown screen**: "Kip shut down" with *Reboot at last charger*. **Endless game over**: distance, best, Try again, Menu.

---

## 11. Art direction

Flat colours, 3 px outlines in `#1e2026`, soft glows only for lights (chargers, eyes, battery, antenna tip). Kip always pops: every world is muted.

**Kip** (port `drawKip` from the prototype exactly): body `#f0a03e`, shade `#d4802a`, highlight `#fac880`, boots `#de623c` / `#b84a2c`, backpack `#e8e4da` with a red stripe `#d64034`, screen `#181a1f`, eyes `#ffe8a0`, battery teal `#50e2c8` / amber `#ffb648` / red `#ff5a4e`. Animate: walk bob, alternating boot lift, arm swing, idle breathing, blink every 2–5 s, dimming eyes at low battery, thruster flame. Add: a hop squash and stretch, a landing dust puff, a shutdown slump (eyes fade, antenna droops), a cleaning-brush loop for panel 14.

**Vesper**: tall rounded caretaker, grey-teal `#7f9aa3`, one wide visor eye, a warm chest core that glows amber when powered, a long jointed arm. **Spark**: palm-sized round drone `#c9cdd6` with a single LED eye that blinks with its mood and a blurred rotor. **Old crew and walkers**: Kip-like silhouettes in faded colours, dust on top.

| Theme | Ground / walls | Sky or background |
|---|---|---|
| storage | concrete blocks `#2f3238` | — |
| office | wall `#323846`, windows on a dead skyline | — |
| break | tiled wall `#3a424e` | — |
| server | near black `#1a1c22`, server racks with a few dim LEDs | dark overlay |
| roof | concrete `#747a88` / `#424752` | night `#1e2230`, moon, two parallax skyline layers |
| downtown | wet concrete, murky water `#3c5060` | grey-green haze |
| highway | asphalt `#3a3d44`, faded lane lines | dusk `#3a3446`, then night with stars |
| dam | cold blue concrete `#4a5a6e` | spillway mist |
| pass | snow `#e6ecf2`, rock `#7a808c` | white-blue, falling snow particles |
| station | white domes, frosted glass, warm amber greenhouse at the end | blizzard |

---

## 12. Testing

1. **Unit tests** (Vitest): battery drain and charging math, collision against tiles, level parser (every file in `src/levels/` parses, has exactly one `S`, at least one exit, rows the same length), save/load round trip, flag effects on endings.
2. **Bot playthrough tests**: keep game logic separate from drawing so `update(dt)` runs in Node without a canvas. A scripted bot holds right, hops when a wall or gap is ahead, waits at chargers until full, presses E at choices, holds E at panel 14 and uses the abilities the story has given it so far. For every area, assert the bot reaches the exit within a time limit and never shuts down. The prototype was checked this way and its bot finishes Act 1.
3. **Endless fairness test**: for 200 seeds, generate 2,000 m and assert every gap and step is crossable with the abilities unlocked at that distance.
4. Before each milestone commit: `npm test`, `npm run lint`, `npm run build` all pass.

---

## 13. Milestones

Do these in order. Each ends with a commit.

**M0 · Scaffold and port.** Vite + TS project, 1280 × 720 canvas scaled with letterboxing, fixed-step update (1/120 s) with rendering on `requestAnimationFrame`, keyboard + gamepad + touch input, `tuning.ts`. Port the prototype's Kip, physics, battery, Act 1 and Endless into the module layout.
*Done when:* the game plays the same as `reference/prototype.html`, the unit tests run, and the build deploys as a static site.

**M1 · Levels as data, saving, map.** ASCII level parser and Act 1 as five `.txt` files, `areas.ts`, save/load, Continue on the title screen, map screen.
*Done when:* Act 1 loads from files, a reload resumes at the last charger, and the bot completes Act 1.

**M2 · Story systems.** `dialogue.ts`, prompt bubble, message box, choice prompt, flags, task log, Logs viewer in the pause menu, shutdown and reboot screens.
*Done when:* every Act 1 choice is saved and shown in the Logs, and the bot test passes.

**M3 · Act 1 polish.** Darkness overlay, the roof signal scene, F3 sealed room (opens later), audio basics (steps, hop, land, charge hum, low-battery beep, ping, shutdown), and the voice player with subtitles from `docs/VOICE_SCRIPT.md` (opening narration, `VO_ARCEO_01`, system lines).
*Done when:* Act 1 is complete start to finish with sound, and reduced motion turns off shake and flicker.

**M4 · Flooded downtown.** Water, shorted chargers, Spark (follow AI, light, chirps), thruster upgrade and its tutorial, the 6-tile bridge gap.

**M5 · Highway and suburbs.** Cars, sunlight zones, bigger battery + solar panel, day-to-night transition, gas station charger.

**M6 · Hydro dam.** Scanner and false walls, Tomas and Mae logs, the `DON'T LET IT STOP` turning point, gate choice, hidden Sync link with both routes.

**M7 · Frozen pass.** Cold multiplier, warm vents, snow, the walkers, heat coil, radio walker choice, the blizzard view of the station.

**M8 · Research station and endings.** Vesper (drawing, logs, greeting rules), generator climax, two-robot mode with shared battery and the three puzzles, final choice, four ending scenes, credits, endings list on the title screen.
*Done when:* each ending can be reached from a save (add a debug menu behind `?debug` in the URL to set flags and jump to areas), and the bot reaches the final choice with and without the Sync link.

**M9 · Endless upgrade.** Keep the prototype's rules (battery drains even standing still, cells +14, charger +45 about every 90 m, thruster at 250 m) and add: themes that change every 500 m (rooftops → highway → dam → snow), daily seed option, best distance per mode, fairness test.

**M10 · Polish and ship.** Settings screen, touch layout tuning, high-contrast battery, performance pass (no allocations in the game loop), loading screen for fonts, favicon drawn as Kip's face, `README.md` with how to play and deploy.
*Done when:* Lighthouse performance and accessibility are 90+, it runs at 60 fps on a mid-range laptop and is playable on a phone in landscape.

---

## 14. Endless mode (reference)

From the prototype's `startEndless` and `genEndless`: platforms 5–14 tiles long, surface between rows 6 and 10, height change −2 to +2 (never upward after a 3-tile gap), gaps 2–3 tiles (up to 5 once the thruster is unlocked), crates sometimes, a floating battery cell over most platforms, a charger every 90+ tiles. Drain: standing 0.8/s, walking 1.4/s, hop 1, thruster 14/s. A fall ends the run. Score is metres travelled (1 tile = 1 m). Best is saved locally.
