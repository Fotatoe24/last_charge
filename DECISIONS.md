# Decisions

Choices made where the brief was unclear, or where code differs from it for now.

## M0

- **Project folder:** the project lives in this repository's root instead of a `last-charge-web/` subfolder.
- **Esc / Start** returns to the title, as in the prototype, until the pause menu exists (M2). Touch gets a small menu button because phones have no Esc key.
- **Title backdrop** is always the night rooftop. The prototype showed whichever room you had just left.
- **Timers** (first hint, shutdown delay) count game time instead of using `setTimeout`, so the game runs without a browser in tests.
- **Known issue:** on phones the touch buttons overlap the message box (also true in the prototype). Fix it with the M2 message box.
- **`npm test` uses `scripts/test.mjs`** because Vitest fails when a Windows terminal starts in a lowercase `c:\` path, which VS Code does.

## M1

- **Level headers hold text ids** (`intro: b1_intro`), not the text itself. The brief asks for both a header with text and all text in `dialogue.ts`; ids keep the text in one place.
- **Object ids** are area + letter + number from left to right (`f1_offices.R1`). Adding an object of the same letter to the left of an old one renumbers it, so append or check saves when editing a level.
- **Save shape:** one extra field, `furthest`, because the current area cannot tell what is unlocked after travelling back. Choices are stored in `resolved` with their answer (`f1_offices.R1#strip`).
- **Choices save at once**, so reloading cannot undo them. Position still returns to the last charger.
- **The save holds no-story data too** (Endless best, endings), so an empty `area` means "no story to continue".
- **Falling** returns Kip to the last ledge with solid floor half a tile past both sides.
- **Map travel** starts at the area's entrance with the current charge. The task stays the one from the furthest area.
- **Map location:** it opens from the title screen until the pause menu exists (M2).
