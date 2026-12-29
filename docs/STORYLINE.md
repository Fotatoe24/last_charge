# From the design document to the game

`GDD.md` is the full story and design. `VOICE_SCRIPT.md` has every spoken line. This file says how they apply to this game: which document wins, what is built, what is not, what is still unclear, and in which order to build the rest.

## Which document wins

1. `VOICE_SCRIPT.md` for the words that are spoken.
2. `GDD.md` for story, characters, areas and choices.
3. `CLAUDE.md` for rules, numbers, tech and working method.
4. `DECISIONS.md` for choices already made while building.

The expansion review (December 2026) is not kept here: its fixes are already merged into `GDD.md`. What it adds is the order of importance, used in the milestones below.

The GDD says Kip starts at 30% battery capacity. The game starts at capacity 100 with 4% charge, and that stays unless decided otherwise.

## What is built (M0 to M22)

Tower (five areas) → downtown → metro → highway → scrapyard → dam → relay hill → pass → Port Halden → station and generator hall. All five endings, the epilogue's first voice, two-robot mode, Spark as a follower, Rook, Pip, Nell's drawings and recorder, Vos's four logs, Endless mode. Since M15: the First Sunset, Kip's own log, his old crew and returned memory in the pass, and the First Green. Since M16: the robots that kept doing their last task, package 104, the seedling, the roll-call board and the two chargers on the night road. Since M17: Rook's searchlight and claw in the metro, and the scrapyard with its crushers, magnet cranes, false signal and radio tuner. Since M18: the Warden, the reply wheel and the Last Light. Since M19: the three trips of Act 4, weight, thin ice, wind, the trail of the *Aurora*, Rook's delivery, and the storm that breaks while Vesper falters. Since M20: Spark's arc, scout mode and the song. Since M21: Emergency Overload, mirrors, the dam's valves and power boards. Since M22: maintenance shelters, the heat meter and the hard runs.

## What the GDD changes in areas that exist

| Area | Now in the game | In the GDD |
|---|---|---|
| Offices | Cleaner: strip or leave, last task `CLEAN FLOOR 22` | Nothing more |
| Downtown | Hospital note, the caretaker, Spark, thruster | Nothing more |
| Metro | Rook, pinned: its searchlight sweeps the tunnel, its claw reaches for Kip, and getting caught drains charge | Nothing more |
| Highway | Notes, package 104, the janitor, the gardener, car radio, solar panel, night, the two chargers, the second signal | Spark's sounds and its song built in M20 |
| Scrapyard | The false signal, magnet cranes, crushers, the radio tuner, two frequency locks, the sorting robot, battery shells stamped `DELIVER: V-SPR` | Spark's fear of the cranes built in M20. Hidden logs found with the tuner come with Act 4 |
| Dam | Logs, scanner, the gauge robot, gates, Sync link | Valves and Emergency Overload built in M21 |
| Relay hill | Vos's third log behind the booster | The log is marked as an archived transmission from Port Halden |
| Pass | Walkers (one last instruction: `FOLLOW SIGNAL: NORTH`), heat coil, radio walker, the old crew | Heat as a second meter built in M22 |
| Port Halden | Pip (who can be given the package), the school container with its security robot and roll-call board, recorder, cable car | Nothing more |
| Station | The Warden, the Last Light, the talk with the reply wheel, then the three trips. Vesper understands Kip a little better after each. After the second, Rook knocks at the outer door if Kip freed it. After the third, Vesper falters, Kip shares 5%, and the storm breaks | Built in M19 |
| Generator hall | Kip carries the three parts across to the generator. Every gap has a slower way without the thruster | Built in M19 |
| Endings | Vesper's line, the First Green, card, Kip's own task, the seedling beside the sprout, credits. In the epilogue the *Aurora* answers by name if `truthFound` | Nothing more |

## New areas

- **Act 4, "The long night"**, three trips from the station: the **lighthouse** over cracking ice, the **antenna** field, and the **basement** with 214 empty batteries. Then Rook's delivery and the storm. Built in M19.

## New systems

Kip's task log with adaptive lines · Last Tasks robots · radio tuning (built in M17 for the locks and in M18 for the Warden, in M19 for the dish and the hidden logs) · Spark's scout mode (built in M20) · Emergency Overload (never damages parts, built in M21) · reply wheel (Act 3 built in M18, Act 4 in M19) · weight (built in M19 for the generator parts) · heat (built in M22) · maintenance shelters (built in M22) · mirrors, valves and power boards (built in M21) · hard runs (built in M22).

## Flags

- **In the game:** `salvageCount`, `sharedDrone`, `damFixed`, `tookRadio`, `rookState`, `relayOn`, `pipCarried`, `logsHeard`, `crewState` (`stripped`, `tags`, `none`), `tookDelivery` (set at Rook's delivery since M19, read by the final choice), and the Sync link as an upgrade.
- **In the game since M16:** `packageDelivered`, `seedling`. **Since M18:** `wardenMethod` (`none`, `sneak`, `trick`, `thruster`, and `overload` since M21). **Since M19:** `truthFound`. **Since M20:** `sparkCharge`. **Since M21:** `overheated`, and the overload as an upgrade. **Since M22:** `run` and `runsWon`, beside the endings found.

## Decided

| # | Question | Decision (December 2026) |
|---|---|---|
| 1 | **Saving** | Chargers keep saving, quietly. Shelters are the bigger stops: logs, radio, collected objects. Built this way in M22. |
| 2 | **`VO_VESPER_STORM`** | Plays at the end of Act 4, when Kip returns with the parts and the storm breaks. Built this way in M19. |
| 5 | **Rook in the metro** | No chase. Rook stays pinned at 6%, and the chase becomes the stealth section above. |
| 7 | **Both wake without the dam** | New line `VO_VESPER_CHOICE_TWO_ROOK` when `tookDelivery` is true and `damFixed` is false. If both are true, `VO_VESPER_CHOICE_TWO`. |

## Open questions

Contradictions and gaps found while comparing the documents with each other and with the game. The suggestion is what will be built if nothing else is decided.

| # | Question | Suggestion |
|---|---|---|
| 3 | **`VO_ARCEO_03`** plays at the first meeting in the voice script, but in the last conversation before the choice in the GDD. | First meeting, as now. It counts for the ten logs, and Arceo's hidden log only works if this one was heard before. |
| 4 | **Vos's third log** was sent before he cut the relay, says the GDD. But he says "if anyone ever turns this relay back on", and the relay was cut in Year 1 while the children woke in Year 2. | The tower still records what it receives after the cut; it only stopped passing it on. No spoken line changes. |
| 6 | **The Warden** has a fourth way past it (Emergency Overload) without a flag value or a spoken line. | Add `overload` to `wardenMethod`, with no line. Built this way in M21. |
| 8 | **Overload can free Rook "without the jack"**, but it is learned at the dam, after the metro. | Only for players who travel back by map. Built this way in M21. |
| 9 | **Vos's sealed log** needs the signal booster. In the GDD, tricking the Warden also opens it early. | Either one opens it. Built this way in M18. |
| 10 | **The thruster** can be given away before Act 4. Travelling back to areas that need it would then be impossible. | The gaps in earlier areas stay closed. The map says so before the player goes. Built this way in M18. Since M21 an Overload can leap some of them, and the text says that too. |
| 11 | **Old saves** may have stripped the crew on the roof. | Keep their salvage count, and treat the crew in the pass as not yet met. |

## Milestones

Essential work first, as the review advises. Each one ends with tests, a build and a commit, as before.

- **M15 · Story corrections and Kip's log.** **Done.** The 17 new lines in `voice.ts`. The crew moves from the roof to the pass, with the returned memory. First Sunset. Kip's task log, adaptive lines, `TASK: UNASSIGNED` and a last log per ending. First Green.
- **M16 · Last tasks.** **Done.** Scan texts for the dead robots, the caretaker, janitor, gauge and security robots, package 104, the gardener and the seedling, the roll-call board, the two chargers.
- **M17 · The scrapyard and Rook’s searchlight.** **Done.** The stealth section in the metro. The scrapyard: level, cranes and crushers, the false signal, the radio tuner and frequency locks.
- **M18 · Act 3.** **Done.** The Warden, the station as a hub, the reply wheel, the Last Light.
- **M19 · Act 4, first part.** **Done.** Lighthouse and ice, antenna field, basement, weight, the Aurora trail, the Aurora's voice in the epilogue.
- **M19 · Act 4, second part.** **Done.** Rook's delivery, the storm, Vesper faltering, the reworked generator hall (its ways around the thruster exist since M18).
- **M20 · Spark.** **Done.** Its arc, scout mode, the song.
- **M21 · Emergency Overload and new puzzles.** **Done.** Overload, mirrors, valves, power routing.
- **M22 · Shelters, heat and hard runs.** **Done.** Then a full balance pass, performance and a new Lighthouse check.

The backlog in the GDD (Botanical Gardens, prologue, New Game+) stays out.
