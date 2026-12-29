# Last Charge

A quiet 2D platformer for the browser. Kip, a small rooftop maintenance robot, wakes up years after the world went silent with 4% battery left. A faint radio signal pings from the far north. Every step costs power.

- **Story:** seventeen areas, five endings (some hidden) and an epilogue
- **Endless:** free runs, and a daily course that is the same for everyone

## How to play

| Action              | Keyboard                             | Gamepad      | Touch |
| ------------------- | ------------------------------------ | ------------ | ----- |
| Walk                | ← → or A D                           | Stick, D-pad | ◀ ▶   |
| Hop                 | Space, W or ↑                        | A            | ⤒     |
| Thruster            | Press hop again in the air, and hold | A            | ⤒     |
| Use, strip, confirm | E                                    | X            | E     |
| Leave it            | Q                                    | B            | Q     |
| Scanner             | F                                    | Y            | ◎     |
| Switch robot        | Tab                                  | LB, RB       | ⇄     |
| Overload            | R or X                               | LT, RT       | ϟ     |
| Pause               | Esc                                  | Start        | Ⅱ     |

Keys can be changed under Settings → Keys. The thruster, the scanner, the overload and other robots to steer are found along the way.

**Tips:** stand still at a charger until the battery is full. Chargers are also save points. In the dark, a fuller battery lights up more. If Spark is with you, the switch key sends it ahead from the metro on. In the cold, keep an eye on the heat meter: a frozen Kip hops lower.

**Hard runs** open under New story after the first ending: Clean hands, No shutdowns and Broken grid.

Settings also has separate volumes, subtitles, reduced motion, a high-contrast battery and the size of the touch buttons. On a phone, play in landscape.

## Run it

Needs Node.js 22.12 or newer.

```sh
npm install
npm run dev      # play at http://localhost:5173
npm test         # unit tests, and a bot that plays the whole story
npm run lint
npm run build    # the finished site, in dist/
npm run preview  # try the finished site
```

Add `?debug` to the address for a menu that jumps to any area with any choices. Nothing is saved while it is on.

## Deploy

The build is a static site with relative links, so it works from any folder.

- **Vercel:** import the repository. Vercel recognises Vite: build command `npm run build`, output folder `dist`.
- **GitHub Pages:** run `npm run build` and publish the `dist` folder.
- **Anywhere else:** upload the contents of `dist`.

## How it is made

TypeScript, Vite and the Canvas 2D API, without a game engine. All art is drawn in code and all sound effects are synthesized; only the voices are recordings.

| Folder                                        | What is in it                                                     |
| --------------------------------------------- | ----------------------------------------------------------------- |
| `src/levels/`                                 | Every area as a text file                                         |
| `src/story/`                                  | All text, voice lines and endings                                 |
| `src/core/`                                   | Tuning numbers, input, saving, audio                              |
| `src/entities/`, `src/systems/`, `src/modes/` | The rules. They run without a browser, so tests can play the game |
| `src/render/`, `src/ui/`                      | Drawing and menus                                                 |
| `docs/GDD.md`                                 | The full story and design                                         |
| `docs/STORYLINE.md`                           | What of it is built, open questions, next milestones              |
| `docs/VOICE_SCRIPT.md`                        | Every spoken line. Recordings go in `public/audio/voice/<ID>.mp3` |
| `DECISIONS.md`                                | Why things are the way they are                                   |

A line without a recording is shown as a subtitle, so the game is complete without them.
