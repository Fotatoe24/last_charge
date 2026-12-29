# Decisions

Choices made where the brief was unclear, or where code differs from it for now.

## M0

- **Project folder:** the project lives in this repository's root instead of a `last-charge-web/` subfolder.
- **Level tables:** Act 1 is still the prototype's table form in `src/levels/act1.ts`. M1 replaces it with ASCII files.
- **Falling in story mode** returns Kip to the last charger (or the room's start), as in the prototype. The brief's "last safe ledge" is still to do.
- **Rebooting resets the room**, as in the prototype, so a robot stripped before a shutdown can be stripped again. The `resolved` list in the M1 save fixes this.
- **Esc / Start** returns to the title, as in the prototype, until the pause menu exists (M2). Touch gets a small menu button because phones have no Esc key.
- **Title backdrop** is always the night rooftop. The prototype showed whichever room you had just left.
- **Timers** (first hint, shutdown delay) count game time instead of using `setTimeout`, so the game runs without a browser in tests.
- **Known issue:** on phones the touch buttons overlap the message box (also true in the prototype). Fix it with the M2 message box.
- **`npm test` uses `scripts/test.mjs`** because Vitest fails when a Windows terminal starts in a lowercase `c:\` path, which VS Code does.
