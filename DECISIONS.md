# Decisions

Choices made where the brief was unclear, or where code differs from it for now.

## M0

- **Project folder:** the project lives in this repository's root instead of a `last-charge-web/` subfolder.
- **Title backdrop** is always the night rooftop. The prototype showed whichever room you had just left.
- **Timers** (first hint, shutdown delay) count game time instead of using `setTimeout`, so the game runs without a browser in tests.
- **`npm test` uses `scripts/test.mjs`** because Vitest fails when a Windows terminal starts in a lowercase `c:\` path, which VS Code does.

## M1

- **Level headers hold text ids** (`intro: b1_intro`), not the text itself. The brief asks for both a header with text and all text in `dialogue.ts`; ids keep the text in one place.
- **Object ids** are area + letter + number from left to right (`f1_offices.R1`). Adding an object of the same letter to the left of an old one renumbers it, so append or check saves when editing a level.
- **Save shape:** one extra field, `furthest`, because the current area cannot tell what is unlocked after travelling back. Choices are stored in `resolved` with their answer (`f1_offices.R1#strip`).
- **Choices save at once**, so reloading cannot undo them. Position still returns to the last charger.
- **The save holds no-story data too** (Endless best, endings), so an empty `area` means "no story to continue".
- **Falling** returns Kip to the last ledge with solid floor half a tile past both sides.

## M2

- **Message box on touch screens** sits under the HUD with larger text. The buttons cover the bottom corners there.
- **Prompts:** one action shows a bubble above Kip; a choice shows a card above the object, with a line saying what Kip is looking at. The cleaner's line is from the brief; the old crew's line is new.
- **Pause menu** has no Settings yet: they come with M10, when there is something to set.
- **The map** moved from the title to the pause menu, as in the brief. Travel starts at the area's entrance with Kip's current charge, so it cannot be used to refill. The task stays the one from the furthest area.
- **Logs** are worked out from the save (`resolved` plus `areas.ts`), so nothing extra is stored. Notes appear once read.
- **Quitting an Endless run** from the pause menu still counts its distance.

## M3

- **Signal scene:** panel 14 starts a 5.5 s scene with cinema bars. It costs no battery, can be skipped with E or jump, and progress is saved before it starts. The brief's text is split in two so the ping falls between the halves.
- **The ping repeats faintly** every 7 s while Kip stays on the roof.
- **Sealed room:** it opens with E from the ledge, gives a battery cell (+14) once, and its crew log can be read again.
- **Thruster in story mode** already works if a save has the upgrade. Nothing gives it until M4.
- **Reduced motion** follows the system setting. It stops screen shake, flickering lamps and server lights, the thruster flame's flicker and the low-battery blink. Settings gets its own switch in M10.
- **Volume** has no in-game control until Settings (M10).
- **Kip's extra animations** from the art section (squash, dust, shutdown slump, brush) are part of this milestone, since it polishes Act 1.

### M3 addition: voice

- **Spoken text lives in `src/story/voice.ts`**, as `docs/VOICE_SCRIPT.md` asks, not in `dialogue.ts`. A test compares it with the script word for word.
- **Message box priority:** story subtitles, then the game's messages, then system subtitles. System lines mostly repeat what a message already says, so they only show in an empty box.
- **Subtitles off** still shows a story line that has no recording, or it would be lost.
- **Settings** starts with the three voice options, on the title and pause screens. The rest comes in M10.
- **Low and critical battery, charger and shutdown lines** also play in Endless.
- **Recordings** go in `public/audio/voice/`. The `voice_over/` working folder is not committed.

## M4

- **Leaving the roof** now leads straight into Flooded downtown. The summary screen moved to the end of the newest area and says "To be continued".
- **Deep water** drains while Kip's feet are below the water line. He can still walk and hop in it, so a mistake costs charge, not the run.
- **An object with water beside it** in a level file stands in water. That is how the shorted charger is placed.
- **Battery cells** in story areas are taken once and stay taken.
- **Spark** needs more than 10% charge to be freed; otherwise the choice stays open. It leans toward and chirps near uncollected cells and the sealed room.
- **The thruster** is taken with E. Falling at the broken bridge without it gives a hint to look in the shops.
- **Test bot:** it now tries hops out with the real movement code before choosing one, because a full-length hop often overshoots small platforms.

## M5

- **Night falls by place, not by clock.** A level's `night: 84-97` header gives the columns between which dusk turns to night. Slow and fast players get the same challenge, and walking back south brings the dusk back.
- **Night uses the dark-area overlay**, with a lighter sky so the stars show. Amber road reflectors mark the edges of gaps, so a fall is never a surprise.
- **Solar charging** is +3% a second before the usual 0.2% standing drain, only while Kip stands completely still on the ground in an `s` column.
- **The bigger battery** adds 25 capacity but no charge. The sunny patch right after it shows how to fill it.
- **Two chargers in 156 tiles** (columns 30 and 106), with sunlight between them. The second is the gas station, the only one at night.
- **Battery cells:** the first sits on an overhead sign that needs the thruster. The second is a hop from a car roof, in the dark.

## M6

- **Two levels in 12 rows:** the story runs along the upper hall. The service level below holds the flooded tunnel and the sealed turbine room.
- **False walls hide everything behind them**, objects included. A hidden room opens up while Kip is inside. The scanner makes false walls see-through and outlines them, along with useful parts.
- **The first false wall blocks the main hall** right after the scanner. It looks like a dead end, so the player learns what the scanner is for. Kip can also just walk through it.
- **The signal terminal plays by itself** when Kip comes near, because the story turns on it. It still costs 2%, but never shuts Kip down. The subtitle names the speaker "Signal": the player has not met Vesper yet.
- **Gate:** 30% is spread over the 10 seconds. Kip can let go and finish later, and the wheel does not move unless he has enough charge for the rest. Q is only possible before he starts.
- **Tunnel to the Sync link:** the water is two tiles deep, so hopping does not get Kip out of it. A clean run costs about 79% (less 14% if Kip takes the battery cell halfway). The turbine room has a charger, so the way back is fair.
- **Vent:** Spark needs 3.5 seconds. Without Spark the vent only hints at what is below.
- **Spark's Sync link and Kip's own are the same chip**: once one route is done, the other closes.

## M7

- **Cold** doubles every drain, including hops, falls, the thruster, the scanner and the walking and standing drain. Warm vents and the heat coil cancel it. The HUD says "COLD · drain ×2" while it applies.
- **Sunny rocks** charge the solar panel but do not cancel the cold.
- **Ice** gives Kip less grip: he speeds up and stops more slowly.
- **Scanning a walker** shows its last task and keeps it in the Logs. It costs nothing beyond the scanner itself.
- **Six walkers**, two of which (W3 and W5) still hold charge and can be stripped or left.
- **The blizzard** grows by place, like nightfall, using a `storm: 118-136` header.
- **"A shortcut opens" (radio walker)** is the remote-controlled far door in the station's generator hall, so it comes with M8. The choice itself is saved now.
- **Subtitles without a recording** stay up 5 to 10 seconds, by length, instead of the 5 seconds in `VOICE_SCRIPT.md`. The project owner agreed: five seconds is too short for the long logs.

## M8

- **The station is two levels:** the domes with the radio room, and the generator hall. The hall comes in two versions, `hall` (Kip only) and `hall_duo` (with the Sync link). On the map all of them are one stop.
- **The friend greeting** needs six voice logs, not seven. The seventh, Dr. Arceo's last log, only plays during that same conversation.
- **The conversation** plays by itself and costs no power beyond the 5% Kip gives. E or jump skips a line.
- **The hall door** stays shut until Kip has talked to Vesper, and again once the generator runs.
- **Kip-only hall:** without the radio, the far door stays sealed and Kip takes the icy ledge above it.
- **With the Sync link:** `|` is a blast door that is open while Vesper stands at it, `:` is the far door (lever or radio) and `-` is the lift. Kip's battery feeds both robots, and Vesper's walking costs the same as Kip's.
- **Vesper cannot get stuck:** it climbs steps of one tile, never walks into a gap, and waits near Kip after a reboot. The swing only works once the two fuses on the near side are taken, because there is no way back.
- **The two dam-powered chargers** stand in the hall either way, but stay dark if the dam was not fixed.
- **The last question** opens when Kip answers Vesper with E, and "Not yet" closes it again.
- **"Both wake"** is a fourth answer, "Share the power". It only appears when it is possible.
- **An ending is a list of steps on a small stage.** With the Sync link the player does the steps; without it the robots do the same things by themselves. Esc skips to the card, and that still counts.
- **After the credits** the player can go back to the radio room and try another answer. The save stays where it was.
- **The title** shows every ending not found yet as "???", not only the hidden one, so nothing is given away.
- **`?debug`** adds a Debug button to the title. Nothing is saved while it is on, so it cannot damage a real save.

## M9

- **The scenery is only scenery.** Every 500 m the ground and background change (rooftops, highway, dam, snow, then rooftops again), but the rules stay the prototype's. Snow does not double the drain.
- **A platform keeps one look**; the background blends over 24 m around each border.
- **Wide gaps start at column 303 for everyone.** In the prototype they started wherever the course had been generated to when the thruster came online, which depended on how the player had moved. A daily course has to be the same for all players, so from there on courses differ from the prototype's.
- **A daily run** uses the date on the player's own device as its seed. It can be retried all day.
- **Bests:** one for free runs, one for today's course and one for all daily runs together. The HUD shows the one to beat.
- **The fairness test** plays every different gap and step with the real movement code, with the abilities Kip has at that distance: 200 seeds of 2,000 m.
- **Voice levels:** the recordings differ in loudness, so `VOICE.levels` in `tuning.ts` evens them out per voice. The far signal in the endings plays at 30%.

## M10

- **Every key can be changed** except Esc, which always pauses. A new key replaces both default keys of that action, and taking a key from another action makes the two trade places, so nothing is ever left without one.
- **Key names on screen** (hints, prompts, the title) follow the player's keys. On a touch screen they show the touch buttons instead. The gamepad keeps its fixed layout.
- **The high-contrast battery** gives each level a shape as well as a colour: full above 60%, stripes or split bars from 25%, dots below that.
- **Reduced motion** is on when either the setting or the system asks for it.
- **Touch buttons** hang on the edges of the phone, not of the picture, so on a wide phone they mostly cover the empty bars. ◀ and ▶ are one pad: the thumb can slide across. Hop stays in the corner, also when more buttons unlock.
- **Leaving the page pauses the game**, so the battery does not drain unseen.
- **Fonts** load without holding up the page. After 2.5 seconds the game starts with the system's fonts.
- **"No allocations in the game loop"** means no avoidable ones: closures, lists and records made on every step are gone from the busiest places. What is left (about 8 to 17 KB a frame) is mostly the browser's own boxing of numbers and causes no visible pauses.

## Title screen

- **The title is a scene, not a page:** Kip on a roof with the moon behind, and a radio mast in the north whose beeps reach the antenna a moment later. The drawing is never covered; the menu stands beside it.
- **The battery on the title is the one in the save.** Without a story it is the 4% Kip wakes up with.
- **One marker** moves with the arrow keys, the gamepad and the mouse. Arrow up and down work in every other menu too.

## M11

- **The new storyline** comes in four milestones (see `docs/STORYLINE.md`). The voice script and `voice.ts` already hold all 75 lines; those of areas that do not exist yet simply never play.
- **One charger at each end of the metro.** The storyline has none, but a player who runs dry has to be able to try again, so the platform and the depot have one and the tunnels in between have none.
- **The glow costs +0.8% a second while walking**, half as much again as walking itself. With Spark along it is free.
- **Rook is a choice without "leave it".** Walking past is allowed and keeps `rookState` at `none`; Kip can come back later.
- **Rook's battery** gives +40% capacity and counts as three robots. That alone is enough for Vesper's wary greeting, and rules out _Both wake_.
- **The magnet grip** needs no key of its own: walking against a metal wall climbs it. Dragging crates, which the storyline also mentions, is left out until a level needs it.
- **The thruster could skip the shaft**, so the hatch at the top needs two arms.
- **Older saves** that are already past the metro keep going. Kip can travel back to it from the map.

## M12

- **Lightning strikes every 6.5 s** and the metal hums for 1.6 s before. A surge costs 12% and breaks the magnet grip for a moment; it never kills by itself unless the battery is nearly empty. Concrete is always safe, and every stretch of metal can be crossed in less than half the time between two strikes.
- **The warning has three forms:** a sound, sparks on the metal and a line in the HUD. Reduced motion leaves out the flash and the rain but keeps the bolt.
- **Rook grounds the tower only,** not the broken bridge before it, so every player learns the rule and a freed Rook is felt as a relief.
- **"Charges for free"** means the hill's chargers, which work like all others. A strike never fills Kip's battery: that would reward standing in it.
- **The relay costs 40%** and has no charger beside it; the next one is at the foot of the hill. It can be left for later as long as no answer was given.
- **The booster's hidden terminal** is invisible without it, not just locked. Dr. Vos's sealed terminal at the station (M14) will use the same rule.
- **The friend greeting now needs ten logs.** Older saves past relay hill can travel back for the three new ones, but the magnet grip or the thruster is needed for the climb.
- **High platforms:** when there is no room above an object, its choice card hangs below the floor.

## M13

- **Pip's chip costs 0.15% a second,** less than standing still, everywhere from then on (also when Kip travels back). It stops while Kip is charging. A small chip icon in the HUD shows why the battery drains faster.
- **Pip is not salvage.** Taking the chip never counts as stripping a robot.
- **Nell's three messages** are free, play one per press in order, and start over after the third. They are kept in the Logs but do not count among the ten.
- **The recorder comes before Pip** on the path, so most players know who Pip is before they are asked.
- **Nell's drawings:** one each in the metro, on the highway, in the dam, on relay hill, on the pass and in the port. Outdoors they are on a slab of their own.
- **The cable car costs 5%** and has a charger next to it. The ride takes 5.5 s, uses no charge and can be skipped.
- **The cold** is still on in Port Halden, but every player has the heat coil by then.
- **New tile `k`:** a shipping container, solid, painted in lengths of five tiles.
- **All 26 capital letters** of the level format are taken, so a few letters mean something else in one area: `M` is Rook's place at the relay tower, `R` is Pip and `T` the recorder in Port Halden.

## M14

- **The roof of the generator hall** gives way once, just past the far door. A freed Rook runs in and holds it. Without Rook, three slabs come down, each marked first by dust and a red strip on the floor. A hit costs 8% and never takes the last of the battery, so the hall stays fair for every earlier choice.
- **Dr. Vos's sealed log** stands among the domes, is only visible with the signal booster, and is free because it does not count among the ten.
- **The trade** is offered to everyone who freed Rook, whatever they stripped before. It does not need the dam.
- **Rook in the other endings:** if it was freed it stands at the back of the radio room and watches. It has no lines there, because the script has none.
- **Nell's last message** plays near the end of every ending if Pip came along, always before the narrator's card.
- **The epilogue** starts when the player leaves the credits (either button), so nobody has to wait for it. The line "The radio is still on." hints at it. Esc skips it. Seeing it adds "Someone answers" to the endings list, without counting as one of the five.
- **The voice that answers** has no name in the subtitles and gets the heavy radio static.

## After M14: toasts

- **Practical notices are a small toast in the top middle:** chargers, battery warnings, not enough charge, falls, hazards and things that are locked or missing. Those about the battery show it at its current charge.
- **The message box at the bottom is only for the story:** narration, subtitles, notes, choices and tutorials. It has not changed. A toast can show at the same time, so a battery warning never waits for a voice line.

## After M14: pause and settings

- **Pause, Settings and Keys look like the title:** a list with the slanted orange marker on a dark panel, with the game or the rooftop beside it. The panel's hard edge is one CSS gradient stop, not a soft gradient.
- **The marker follows the mouse, the keys and the gamepad,** except while a slider is dragged or a new key is being chosen.
- **Map, Logs and Endless use the same panel.** The map is a road of stops from south to north. In the logs, the entry under the marker is shown beside the list, and pressing a voice log plays it.
- **Start over, shutdown and the end of an Endless run** use it too, the last two with a narrower panel so Kip stays in view. The final choice and the credits stay centred: they are part of the story, not menus.
- **On a gamepad, left and right change a volume.** Before, A stepped it up and wrapped round to 0.

## M15

- **The First Sunset** starts when panel 14 is clean and takes 18 seconds, with the player in control. The evening sky fades, nine solar streetlights come on and fail one by one, and then the signal arrives. Walking to the fire escape brings the signal at once, so nobody has to wait and nobody can miss it.
- **Kip's log** is a short line under the task. Each line is written once per story and kept as one entry in the Logs. Scanned robots and Spark can repeat theirs.
- **"High salvage" is three robots or more**, the same number that makes Vesper wary.
- **The old crew** stands on the last ridge of the pass, before the charger there, so that a +60% charge is worth something. The charger moved ten tiles north. Since M16, older saves made at it restart at the nearest charger.
- **The memory** holds Kip still for 8.6 seconds, costs no charge and can be skipped. It plays once, before the choice.
- **Older saves** that stripped the crew on the roof keep their salvage count, and meet the crew in the pass as if for the first time.
- **"Every memory found"** means the task log and the sealed crew log in the server room, and the crew in the pass.
- **The First Green** gives control to every player, with or without the Sync link, and lasts 55 seconds. Walking against a wall ends it. In _The garden_ the time until the power fades does the same job. _Walk on_ has none, because nothing is planted.
- **`KEEP CALLING`** is written while Kip still has power. The other endings show Kip's own task after the narrator's card.
- **`VO_VESPER_STORM`** still plays right after the talk in the radio room, although the script now puts it at the end of Act 4. It moves when Act 4 is built (M19); until then the generator hall needs a reason.
- **`tookDelivery`** is read by the final choice but only the debug menu can set it until M19. A low salvage count is still needed for _Both wake_, so `VO_VESPER_CHOICE_TWO_ROOK` only plays when that ending is offered.
- **The prototype and the game differ on the roof from here on.** The rest of Act 1 and Endless still match it step for step.

## M16

- **`@` in a level file** is a robot with a last task, or the switch box. `areas.ts` says which one it is.
- **Last tasks can be scanned** on every dead robot, the cleaner in the offices included. Reading one never uses up the choice. The gauge robot and the guard have no choice, so E reads them without a scanner.
- **Each walker had its own job**, but all share the last instruction: `FOLLOW SIGNAL: NORTH`.
- **The gardener follows Rook's pattern:** E mends its water line (12%, hold), Q takes its battery (+15%, and it counts as salvage), and walking past leaves it alone.
- **Helping pays nothing.** The caretaker costs 8% and the janitor 5%. Neither changes an ending; they only show up in the Logs.
- **The seedling** costs 0.15% a second, only in cold areas and not at a charger. It cannot die. It stands beside Vesper once they have met, and is planted next to the sprout. In _Walk on_ Kip takes it south.
- **Package 104** weighs nothing for now. Weight comes with Rook's delivery (M19). It can be left with Pip whatever Kip decided about the chip.
- **The two chargers** share one switch at the gas station. The side road has a charger and a car with photos, and the road ahead has a charger past the wide gap. The other line stays dark for good. The road can be finished without either.
- **Changed layouts:** a checkpoint that no longer has a charger at its exact column goes to the nearest working one.

## M17

- **The searchlight** sits on a mast on Rook's back, high enough that crates throw real shadows. It looks away for 1.9 seconds, then sweeps from far to near in 3. Crates hide Kip, and so does standing right under the lamp, so the choice at Rook is never interrupted.
- **Getting caught** takes a third of a second in the light. The claw then needs 0.4 seconds to arrive, and misses if Kip is gone. It costs 8% and throws him back, but never takes the last charge. Freeing Rook or taking its battery ends the search.
- **The metro is 14 tiles longer.** Older saves made at its second charger resume at the nearest one.
- **The scrapyard is on the main road**, not a detour: the highway now ends at the second signal, and the yard's last gate leads to the dam. The tuner is needed later on, so nobody can miss it.
- **Only crushers shut Kip down at once.** The GDD's story text says so, although its table names cranes as well. A magnet crane carries Kip back to its south side for 8%. The crushers stand between two chargers.
- **All machines run on fixed timers**, so they can be learned. A green lamp means safe, amber or red means wait.
- **The false signal** can be answered (−20%) or left. It changes no ending and only shows up in the Logs.
- **The tuner:** E at a lock, then left and right. The true signal is three beeps and then silence. The false one never stops, and bites for 6% after 1.8 seconds. The line on the screen shows the same rhythm, so it can be played without sound.
- **No spoken line for the tuner:** the voice script has none, so the pickup only shows text.
- **Letters with two meanings:** in `scrapyard.txt`, `M` is a crusher, `A` a magnet crane, `Q` a frequency lock, `O` the mast and `:` a gate.

## M18

- **The Warden** runs along a ceiling rail and looks straight down, so hiding means getting under one of three bunk frames. That makes it a different puzzle from Rook's lamp, which looks sideways. It is faster than Kip, so he has to stop at each frame.
- **Getting caught** costs 5% and puts Kip back at the start of the corridor, "return to your quarters". It never takes the last charge.
- **The three ways** are separate: sneaking is just walking on, the tuner is used at the frequency desk (E), and the power port asks for a hold of 2.5 seconds, because the thruster does not come back. Whichever comes first decides `wardenMethod`, and the Warden leaves Kip alone from then on.
- **The all-clear** lies between two copies of the Warden's own order, which bite like the scrapyard's beacon (6%).
- **Vos's sealed log** opens with the signal booster or by tricking the Warden (question 9).
- **Without the thruster** the gaps in earlier areas stay closed. The map says so at the seven areas from Flooded downtown to the pass that were built for it, and so does a fall there (question 10). Kip can always leave by map, so he is never stuck.
- **The generator hall already has a way around every boost**, although its rework is planned for M19. Otherwise giving the thruster away would end the story there. The routes use metal walls for the magnet grip and catwalks, are open to everyone, and work with and without the Sync link, the radio and the dam.
- **The Last Light** has only one line in the design ("Act 3, radio room, Vesper, music rule"). It is built as the first step into the radio room: the lights, the HUD and the ambience go out, one visor and the transmitter's hum are left, and the ping is close and clear. The player keeps control. It lifts when Kip shares his charge.
- **The reply wheel** is left, right and E. In the first meeting Vesper asks three times, and misreads every answer. `VO_VESPER_TALK_01` and `_02` play for the first _yes_ and the first _question_. _No_, _heart_ and repeats have no spoken line in the script, so they are described in the message box.
- **Sharing 5% is now Kip's own idea**, after two symbols that Vesper did not understand. That is why `VO_VESPER_THANKS` comes after them.
- **The storm no longer breaks right after the talk.** The station is quiet until Kip goes to the generator hall, so he can charge, read the storm warning and try the wheel again. The storm breaks at the hall door until Act 4 takes that place (M19).
- **The crew's names** go out with the signal if Kip took their tags. This is shown as text, since there is no spoken line.
- **Spark** blinks at Vesper before the first question, as the hint that light works.
- **The station is 45 tiles longer.** Older saves resume at the nearest charger. In a story that had already met Vesper, the Warden stands aside.

## M19, first part

- **Two parts.** This one has the three trips, weight and the trail of the _Aurora_. Rook's delivery, the storm itself and the reworked hall follow.
- **The trips belong to the station** on the map, like the generator hall. Their doors open after the first talk with Vesper and shut when the storm breaks. They can be done in any order, and visited again until then.
- **Each trip runs one way** and ends at a door back to the radio room. Kip can also come home by map. Either way the part is set down.
- **The storm breaks at the hall door once all three parts are there** (decision 2). A story that was already past the storm goes on without the trips.
- **The parts** are a coil (lighthouse), a voltage regulator (basement) and a power breaker (antenna field). The design only names the coil. For now the hall still asks for its three fuses as well; the second part changes that.
- **Weight** counts for the generator parts only: hops up to 19% lower, steps up to 12% slower, up to 25% more drain. The seed tray, Pip's chip and package 104 stay weightless, since a chip that slows Kip down would punish kindness twice.
- **Thin ice** is dark, thick ice is pale and striped. Thin ice holds a robot that keeps walking. With the coil it gives way at once, so he has to hop from one thick piece to the next. A fall costs 3% and puts him on thick ice, and the hole freezes over after 3 seconds.
- **Wind** blows for 2.4 of every 6 seconds and pushes Kip south, with a second of warning. Anything solid just north of him keeps it off.
- **The dish** has two echoes that bite and one true signal. Lightning strikes every 6.5 seconds, and if Kip is tuning at that moment it costs 6% and throws the needle off. Without the tuner (older saves) the breaker can be taken as it is.
- **`VO_ARCEO_04` and `VO_AURORA_01` are free**, and do not count for the ten logs. `VO_VOS_05` does not count either, but costs 2%, as the design says.
- **`truthFound`** needs the manifest read and the dish turned true. It adds the _Aurora_'s own voice to the epilogue. That was planned for M19 without a place, and fits here because the flag would otherwise do nothing.
- **The basement counts the shells** at the top of the screen as Kip walks past. After 214 his task gets a question mark, and keeps it.
- **The wheel after a trip:** _yes_ and _heart_ get `VO_VESPER_TALK_03` and `_04` the first time. Other answers are described in the message box, now as understood.

## M19, second part

- **The generator needs only the three parts** from the trips. The fuses are gone, and the places where they lay now hold battery cells, which are optional.
- **All three parts weigh on Kip in the hall**, but only half as much as the heaviest load. A full load would make some of its gaps too wide.
- **Rook knocks after the second part**, if Kip freed it in the metro. A Rook that was stripped or left never comes. Its question must be answered before Kip leaves for the hall, because the final choice depends on it.
- **Taking the battery** sets `tookDelivery`, which opens _Both wake_ without the dam. It does not count as salvage, since Kip stripped nobody. Kip's log then reads `COST OF SIGNAL: 215 UNITS.`
- **Refusing it** ends Rook's collection for good. Rook carries the battery back to where it found it.
- **If Kip took his crew's tags**, the battery is one of theirs, and the question says so.
- **Vesper falters** when Kip comes back with the last part. He shares 5% again, and the storm breaks at the end of that talk with `VO_VESPER_STORM` (decision 2). Saves that had already told Vesper about all three trips get the storm at the hall door, as before.
- **The station's display** tells after the hall how far the power goes: one unit, or two.
- **No new spoken lines.** Everything the voice script does not have is shown as text.
- **Fixed: blows could shut Kip down.** They are meant to leave him the last 1%, but cold and weight multiplied the drain after that check. The roof, lightning, the claw, cranes, false signals, the Warden and sharing with Vesper all use one safe function now.

## M20

- **Scout mode** uses the switch key (Tab, LB/RB, ⇄), from the metro on. Kip waits where he stands, and everything that can hurt him still can. In the hall with the Sync link the key belongs to Vesper, so Spark does not scout there.
- **Flying** needs no new keys: left and right, hold jump to rise, let go to sink slowly. That also works on touch screens.
- **Spark's 20 units** last 20 seconds. It refills by itself next to Kip, one unit for one unit, but never takes his last 15. When it is empty it comes home. The units are saved, so travelling does not refill them.
- **What Spark can do:** flip a switch, read notes and wall logs, and bring Kip a battery cell. It goes up to 24 tiles away, and through grates.
- **Three places are built for it, each with a slower way for Kip:** a switch in the metro slides plates over the six-tile gap (or use the thruster), a switch in the scrapyard stops the crushers for good (or wait for them), and an open container in Port Halden has a small find (or climb over and walk in from the far side).
- **The Sync link** in the dam is still fetched by sending Spark into the vent, as before.
- **The arc:** downtown Spark hides behind Kip and chirps at sounds. From the metro on it flies ahead. On the highway it plays back a car alarm, a doorbell and Arceo's voice, and keeps using them as chirps. Arceo's voice is only a hum with the rhythm of a sentence, since the script has no line for it. In the scrapyard it will not scout until Kip has passed the first crane. In the pass it sees the crew's mark before Kip reaches them.
- **The song** is an original melody in the code. It plays twice at the first night charger Kip uses. The charger works slowly meanwhile, so the battery is full when the song ends. It happens once, and Kip can walk away.
- **The paper crown** in Port Halden is a new find that the design does not have. It changes nothing.

## M21

- **Emergency Overload** has its own key (R or X, LT/RT, ϟ). It costs 25% and needs 3% left over, so it can never shut Kip down. Afterwards Kip is too hot for another one until he has rested 3 seconds at a charger. The heat is saved. It never damages parts, as the design says.
- **Kip learns it at the dam**, from a surge in the old switchboard. The surge also fills his battery, because the jammed door behind it is the lesson and has to be paid for. Saves that are already past the dam have it from the start.
- **What it does** depends on what is near: it opens the jammed door, frees Rook, blinds the Warden for one round, kick-starts a dead charger in the generator hall, or wakes a frozen walker. With nothing near, it is a long leap that can be held back in the air.
- **The Warden** gets the fourth value `overload` (question 6), with text instead of a line. **Rook** can be freed without the jack, which only players who travel back by map can do (question 8).
- **A woken walker** says `FOLLOW SIGNAL: NORTH`, takes three steps and stops for good. It gives nothing, on purpose.
- **Gaps that needed the thruster** can now be leapt by a Kip who gave it away. The text at the edge says so.
- **The dam's valves** drain one half of the tunnel for 9 seconds, for 4% each. The way to the Sync link is then cheap for a player who runs. Wading through still works.
- **Mirrors** stand on the highway and in Port Halden. Two of them carry sunlight to a charger that has no other power. Both are optional, and stay aimed.
- **Power boards** split a few units between two things. Kip can lend up to two units of 5% and gets them back when he empties the slot. In F3 the choice is lights and a charger. On relay hill it is an earth rod, which makes lightning 1.7 times rarer, or the charger at the top, never both.
- **F3 differs from the brief** by that board and its charger. Nothing else in the room moved.
- **No new spoken lines.** The script already had `SYS_OVERLOAD` and `SYS_OVERLOAD_READY`.

## M22

- **Shelters** stand once in every region, ten in all, each beside a charger. The tower's is in B1, which adds one object to that brief layout. The first use costs 5%. Once the dam runs, they are lit by themselves.
- **Inside** the game waits and the story is saved. There are the logs, a radio with every frequency found so far, and what Kip has collected. The logs also stay in the pause menu.
- **What changes in them** follows the design: Spark's corner, Nell's drawings on the wall, the seedling under the lamp. If Spark is along, it chirps when Kip arrives.
- **Heat** exists only in cold areas. It lasts 18 seconds, or 40 with the heat coil, and drops faster in gusts and in the blizzard. Vents, chargers, lit shelters and sunlight bring it back.
- **The heat coil** warms Kip when he stands still, for 1.2% a second. It starts below 60% heat, and leaves him 15% charge. The cold still doubles every drain without it, as the brief says.
- **Stiff joints** work like a heavy load, and the two do not add up. The bot crosses every cold area with Kip frozen all the way, so the cold never closes a path.
- **Hard runs** open after any ending, one per story. A won run shows beside the endings.
- **Clean hands:** Kip refuses to strip anyone, and leaves the battery that comes with the solar panel, so his capacity stays at 100. Rook's delivery is still allowed, since nobody is stripped for it.
- **No shutdowns:** the first 0% ends the run at once, but the story goes on.
- **Broken grid:** every other charger along the route is dead, and mending one costs 15% over 3 seconds. The station is spared, because it has its own generator.
- **Balance pass:** the bot played the whole story with drains at 1, 1.5 and 2.2 times the normal rate. The metro was the one weak spot, with 2% left at 1.5 times for a player who frees Rook, so it has two more battery cells (now 21%). From the dam on, a careful player rarely drops below 70% of capacity. That is left as it is until real players have tried it.
- **Performance:** a frame takes 1 to 2 ms on the development computer, of the 16 it may take. Nothing needed changing. Lighthouse gives 100 for performance and for accessibility, on mobile and desktop.
