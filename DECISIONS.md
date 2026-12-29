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
