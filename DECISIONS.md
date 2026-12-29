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
