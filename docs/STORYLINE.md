# Storyline, second version

A summary of the updated storyline (December 2026). `VOICE_SCRIPT.md` has every spoken line. Where this file and `CLAUDE.md` disagree about the story, this file wins. The rules, numbers and tech in `CLAUDE.md` still hold: the storyline document mentions Godot and a 30% starting battery, but the game stays a browser game that starts at 100% capacity and 4% charge.

## Timeline

| When | What happened | Where Kip learns it |
|---|---|---|
| Year 0, spring | The Quiet appears. People sleep longer each day, then don't wake. | Hospital, downtown |
| Year 0, autumn | Dr. Arceo's team finds that deep cold slows it. The call goes out: come north. | Car radio, highway |
| Year 0, winter | The long walk north. Kip is already in storage with a broken arm. | Notes on doors, Kip's tower |
| Year 1 | Thousands camp in Port Halden, below the station. The cold slows the Quiet but doesn't stop it. | Port Halden |
| Year 1 | Dr. Vos believes the call brings people north to die and switches the relay tower off. | Relay hill, station |
| Year 2 | Tomas and Mae hold the dam alone. | Dam |
| Year 3 | The cure fails. Arceo gives Vesper its order and the seeds. | Radio room |
| Years 3–12 | Vesper calls every hour. Robots walk north. Rook strips the ones that stop. | Metro, frozen pass |
| Year 12 | Kip wakes up. | Act 1 |

Arceo thought hope was worth the risk; Vos thought a false promise was cruel. The game never says who was right.

## Route

Tower (five areas) → downtown → **metro** → highway → dam → **relay hill** → pass → **Port Halden** → station.

## New characters

- **Rook (R-00K):** a huge scrapyard robot still running RECOVER ALL USABLE PARTS. What Kip becomes if he strips everyone.
- **Nell** (about eight) and **Pip,** her family's small round robot. Her chalk drawings line the whole road.
- **Dr. Henrik Vos:** the station's other scientist, practical and full of guilt.

## New areas

**Metro** (black and sodium orange). No sun and no chargers in the tunnels; Kip's glow is the only light and costs charge, unless Spark lights the way. A line of robots at 0%, all facing north, their battery hatches torn open. Rook, pinned at 6%: free it (costs charge) or take its battery (big capacity boost, salvage +3). In a depot Kip repairs his arm: a **magnet grip** to climb metal walls, up a ventilation shaft to the highway.

**Relay hill** (storm violet). A radio tower in a permanent storm. Lightning charges it for free, but surges through anything touching the metal. Three logs by Vos. If Rook was freed it grounds the frame; otherwise the climb is timed between strikes. Upgrade: **signal booster** (reveals hidden terminals). Choice: repair the relay at a big cost, or leave it off.

**Port Halden** (dim lantern yellow). Tents and containers under snow. Nell's drawings end here. Pip, frozen at a container door, holding out a child's coat. Nell's toy recorder, three messages. Choice: carry Pip's memory chip (drains a little to keep it warm) or leave Pip waiting. A cable car up to the station.

## Changes at the station

- The friend greeting needs all ten counted logs.
- Vesper has extra lines about Pip's chip and the relay. A sealed fifth terminal by Vos shows up with the signal booster.
- In the generator hall Rook, if freed, holds up a falling roof.
- **The trade** (new ending, needs Rook freed): Rook gives its battery. Kip and Vesper both wake.
- Nell's last message plays in every ending if Pip's chip was carried.
- **Someone answers** (hidden epilogue): after the credits of *Keep calling*, *The trade* or *Both wake*, if the relay was repaired.

## Flags

`rookState` (`freed`, `stripped`, `none`), `relayOn`, `pipCarried`.

## Milestones

- **M11 · Metro:** the level, magnet grip, Rook's choice, new script in place.
- **M12 · Relay hill:** lightning, the climb with and without Rook, signal booster, Vos's logs, relay choice, ten counted logs.
- **M13 · Port Halden:** the camp, chalk drawings along the road, Pip and the recorder, cable car.
- **M14 · Station and endings:** new Vesper lines, Vos's sealed log, Rook in the hall, *The trade*, Nell's last message, *Someone answers*.
