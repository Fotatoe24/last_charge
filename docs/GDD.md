# Last Charge — Game Design Document

Nov 21, 2026

## Premise

A small maintenance robot wakes up years after the world went quiet, with a dying battery and no one left to serve. A faint radio signal from far away is the only sign anything still runs. The player scavenges parts to stretch every percent of charge, crosses a dead world to reach the signal, and at the end must decide whether to give away the battery they protected all game.

Working title: **Last Charge**. Tone: quiet, lonely, hopeful at the edges.

## The world before

The world ended quietly, not in fire. The player pieces this together over the whole game; it's never told up front.

1. **The helper age.** Cities ran on small robots like Kip: cleaners, carriers, caretakers. People barely noticed them.
2. **The Quiet.** A sickness spread in one season. It made people sleepy and weak, then they didn't wake. Doctors had no cure.
3. **The plan north.** Scientists at a cold research station on the northern coast believed the cold slowed the Quiet. They broadcast a call: come north. Families left the cities in long lines of cars.
4. **The dam.** Engineers stayed behind at the hydro dam to keep power flowing north. They were the last people Kip's region ever saw.
5. **The silence.** The station's cure didn't work in time. The last scientist set a caretaker robot to keep the signal going, "in case anyone is still out there".
6. **The robots left behind.** With no one to give orders, most robots kept doing their last task until their batteries ran out. That's why the world is full of machines frozen mid-job.

The twist players slowly realise: the signal was meant for people. Kip, a robot, is the only one who answered.

## The deeper story

Kip wakes 12 years after the Quiet began. Nobody explains what happened; the player rebuilds this timeline from logs, notes and drawings, and the last pieces only land in Act 3.

| When | What happened | Where Kip learns it |
| --- | --- | --- |
| Year 0, spring | The Quiet appears in the coastal cities. People sleep a little longer each day, then don’t wake. | Hospital notes, flooded downtown |
| Year 0, autumn | Dr. Arceo’s team finds the Quiet slows in deep cold. The station starts broadcasting: come north. | Arceo’s car-radio log, highway |
| Year 0, winter | The long walk north. Cities empty in weeks. Kip’s rooftop crew joins the walk. Kip is ordered back to keep the tower’s panels running, breaks his arm on the roof and is shelved in storage, with his memory of the walk wiped. | Notes on doors, Kip’s tower |
| Year 1 | Thousands camp in Port Halden, the harbour town below the station. The cold slows the Quiet but doesn’t stop it. | Port Halden camp |
| Year 1 | Dr. Henrik Vos believes the call is bringing people north to die, and switches off the relay tower. Arceo keeps the station’s own transmitter on. They never speak again. | Relay hill, station terminals |
| Year 2 | Tomas and Mae hold the dam alone. The roads go empty. | Hydro dam |
| Year 2 | Some children in the camp start waking up. Vos takes 40 of them south on the ship Aurora to find a working hospital. Arceo stays behind to keep the signal on for everyone else. | Vos’s relay log, the ship’s record at the lighthouse (Act 4) |
| Year 3 | Arceo, the last person at the station, tells Vesper the cure failed, gives it its order and seals the seed tray in its chest. | Station radio room |
| Years 3–12 | Vesper calls every hour. Robots on the road hear it and walk north: the walkers. Rook strips the ones that stop and carries their batteries to Vesper. | The metro, frozen pass |
| Year 12 | A cracked solar panel surges, and Kip wakes up. | Act 1 |

**The argument at the heart of it.** Arceo and Vos both wanted to save people. Arceo thought hope was worth the risk; Vos thought a false promise was cruel. The player hears both sides and the game never says who was right. Kip’s choice at the relay tower (Act 2) is the player’s answer.

**The one hint of hope.** Vos’s last log ends: “Three of the children woke up this morning. I don’t know what it means.” Players who dig can find the whole truth (see Secrets), and the hidden epilogue *Someone answers* follows it up.

## Secrets

Four secrets sit under the main story. Each has an early clue that players can easily miss and a full reveal later, so the story rewards attention and a second playthrough.

| Secret | First clue | Full reveal | What it changes |
| --- | --- | --- | --- |
| Kip’s missing memory | Act 1 boot log: `MEMORY: GAP DETECTED` | Frozen pass: a walker carries a work order signed K1P. The frozen robots are Kip’s old crew. | The choice to strip or spare them; Kip’s log turns personal (`CREW: found`) |
| The false signal | Highway: a second, stronger ping on the radio | The scrapyard: it’s Rook’s old beacon, luring robots in to be stripped | Teaches radio tuning; following it blindly costs a lot of charge |
| Vesper’s supply chain | Scrapyard: battery shells stamped `DELIVER: V-SPR` | Act 4: the station basement is full of the walkers’ empty batteries. For nine years, the signal ran on the robots it called. | Vesper’s lines read differently; Rook’s delivery choice |
| The children | Vos’s relay log: “Three of the children woke up” | Act 4: the *Aurora*’s record at the lighthouse, and Arceo’s hidden log admitting she lied to Vesper about the cure | Sets `truth_found`, which changes the hidden epilogue |

### The Aurora trail

The Aurora is the story’s biggest open thread. Five pieces of evidence lead to it, mostly in Act 4, and none of them confirms who survived.

| # | Where | What Kip finds |
| --- | --- | --- |
| 1 | Act 3, Port Halden school container | A roll-call board with 40 names ticked and the word SOUTH. It could mean anything. |
| 2 | Act 4, lighthouse keeper’s room | The manifest: `VESSEL: AURORA` / `PASSENGERS: 40` / `DESTINATION: SOUTHERN MEDICAL FACILITY`. The last lines of names are water-damaged, so nobody can tell whether Nell was aboard. |
| 3 | Act 4, lighthouse radio room | Vos’s departure log: “We have to try. Forty of them are strong enough to travel. I won’t wait for another winter.” |
| 4 | Act 4, antenna field, once the dish is aligned | A damaged automatic message from Year 2: `AURORA: ARRIVED.` / `MEDICAL TEAM: ...` / `SIGNAL LOST.` |
| 5 (optional) | Act 4, antenna field, a deep frequency found with the tuner | A Year 4 call: “This is the Aurora, calling the northern station. Is anyone still there?” Nobody answered, because Vos’s relay shutdown blocked both directions. |

The game never confirms the children’s fate. The epilogue’s “This is the Aurora. We hear you.” is hope, not proof. `truth_found` still means the *Aurora* manifest plus Arceo’s hidden log; the other pieces are optional depth.

## The robot

**K1P ("Kip")** is a rooftop maintenance unit built to clean and repair solar panels on a coastal city tower. It is small, cheap and was never meant to leave the roof.

- **Why it survived:** Kip walked north with his crew for a few weeks, then was ordered back to keep the tower’s panels running. He broke his arm on the roof soon after and was shelved in a dark storage room, his memory of the walk wiped. He stayed powered down for twelve years.
- **What it wants at first:** to finish its job. Its first goal is literally "clean panel 14", which slowly turns into wanting to understand what happened.
- **How it talks:** Kip has no voice. It logs short system notes the player reads (`TASK: unknown. PEOPLE: not found.`). These notes become more personal as the story goes on.
- **Starting state:** 30% battery capacity, one working arm, a weak radio, no light.
- **Missing memory:** Kip’s boot log shows `MEMORY: GAP DETECTED`. Kip thinks it’s damage. It’s actually the walk north with his crew, wiped when he was sent back.

### Kip’s task log

Kip never speaks. His arc is told through short system logs that move from following instructions to choosing for himself.

| Stage | When | Logs |
| --- | --- | --- |
| Programming | Act 1 | `TASK: CLEAN PANEL 14` · `PEOPLE: NOT FOUND.` · `NEXT TASK: UNKNOWN.` → `TASK: FIND SOURCE` |
| Curiosity | Act 2, metro and highway | `WHY ARE THEY ALL FACING NORTH?` · `QUERY: "GONE NORTH" = ?` |
| Purpose | Act 2, dam | `TASK: DON'T LET IT STOP` |
| Recognition | Act 2, frozen pass | `CREW: FOUND.` · `MEMORY: RESTORED.` · `CREW STATUS: 0%.` |
| Attachment | Act 3, radio room | `VESPER: FOUND.` · `K1P: NOT ALONE.` · `TASK: KEEP VESPER RUNNING` |
| Doubt | Act 4, basement | `SHELLS COUNTED: 214.` · `COST OF SIGNAL: 214 UNITS.` · `TASK: KEEP VESPER RUNNING...?` |
| Understanding | The final choice | `TASK: UNASSIGNED.` · `...` |

After the choice, Kip writes his own task, the first one nobody gave him:

| Ending | Kip’s last log |
| --- | --- |
| Keep calling | `TASK: KEEP CALLING. ASSIGNED BY: K1P.` (then shutdown) |
| The garden | `TASK: STAY. ASSIGNED BY: K1P.` |
| Walk on | `TASK: FIND SOMEONE. ASSIGNED BY: K1P.` |
| The trade | `TASK: REMEMBER R-00K. ASSIGNED BY: K1P.` |
| Both wake | `TASK: PLANT. ASSIGNED BY: K1P, V-SPR.` |

**Adaptive lines.** Existing flags change a few of Kip’s logs, never the story itself:

- **High salvage count:** dead robots scan as `UNIT AT 0%. PARTS: USABLE.`
- **Low salvage count:** dead robots scan as `UNIT AT 0%. TASK: UNFINISHED.`
- **Spark saved:** occasional companion notes, such as `SPARK: 3 M BEHIND.`
- **Crew tags taken:** memory logs use the crew’s unit names (`K2R`, `K3L`, `K4T`, `K5M`).
- **Every memory found:** one extra line before `TASK: UNASSIGNED`: `BUILT FOR: PANEL 14.`

## Characters

Kip is the only living character on screen most of the time. Everyone else is met through what they left behind.

| Character | Who they are | How Kip meets them |
| --- | --- | --- |
| **Vesper** (V-SPR) | Tall, old caretaker robot at the research station. Patient, worn out, still loyal to its last order. | At the end of the journey, wired into the transmitter at 1%. |
| **Spark** | A palm-sized scout drone, curious and jumpy. Speaks in chirps and light blinks. | Stranded on a flooded rooftop downtown, if the player shares charge with it. |
| **Dr. Lina Arceo** | The station's last scientist. Calm, tired, hopeful to the end. She gave Vesper its order. | Voice logs in station terminals, plus a few found along the road north. |
| **Tomas and Mae** | Two dam engineers who stayed behind to keep power going north. Tomas jokes; Mae worries. | Voice logs and notes at the hydro dam. Their last log is about choosing to stay. |
| **The walkers** | A trail of robots that tried to reach the station after the people were gone. | Frozen along the mountain pass, each one a little farther than the last. |
| **Rook** (R-00K) | A huge scrapyard salvage robot still running its last order: RECOVER ALL USABLE PARTS. Blunt, speaks in work-order phrases. What Kip becomes if it strips every robot it meets. | Pinned under rubble in the metro. If freed, it turns up again at relay hill and in the climax. |
| **Nell** | A girl of about eight whose family walked north. Draws robots on everything. | Chalk drawings along the whole road, and three toy-recorder messages at the Port Halden camp. |
| **Pip** | Nell’s family’s small, round home-helper robot. The little robot in her drawings. | Frozen at 0% at a camp container door, still holding out Nell’s coat. |
| **Dr. Henrik Vos** | The station’s other scientist. Practical, guilt-ridden. Believed Arceo’s call was drawing people north to die. | Voice logs at the relay tower he switched off, and one sealed log at the station. |
| **K1P's old crew** | The rooftop robots Kip worked beside. | Frozen near the top of the frozen pass. Kip's missing memory returns when he finds them. |

### Spark’s arc

Spark grows from a frightened passenger into a small partner. Spark is optional (`shared_drone`), so none of this is needed to finish the game.

| Region | Spark |
| --- | --- |
| Flooded downtown | Nervous. Hides behind Kip and chirps at every sound. |
| The metro | Lights the tunnels and starts flying a little ahead on its own. |
| Highway and suburbs | Plays back sounds it hears (car alarms, a doorbell, a scrap of Arceo’s voice) and starts imitating them. |
| The scrapyard | Terrified of the cranes. Won’t scout until Kip goes first. |
| Frozen pass | Notices the crew’s paint mark matches the tower seven logo on Kip’s shell, and works out who they are before Kip does. |
| Station and Act 4 | Blinks at Vesper; Vesper blinks the same pattern back, the first sign Kip and Vesper can understand each other. |

**Scout mode.** From the metro on, Spark can detach. The player steers it through vents and gaps to:

- flip distant switches
- carry one small object
- light hidden areas
- find optional secrets

Rules:

- Spark has 20 units of charge, refilled only from Kip’s battery, one unit for one unit.
- Every Spark-only path has a slower route Kip can take alone.
- Scout mode reuses the Sync link’s character-switch code.

**The song.** At a highway charger at night, Spark plays an old recording of a children’s song (an original melody). `AUDIO: UNKNOWN.` Spark plays it again. `AUDIO: STILL UNKNOWN.` Kip stays beside Spark until the charge is full. There is no dialogue and no cutscene.

## Camera and visual style

Last Charge is a 2D side-scroller, built for the browser (HTML5 Canvas). The side view fits the Metroidvania structure: players see ledges and gaps they can't reach yet, then return with the upgrade that unlocks them.

- **Scale:** Kip is tiny on screen against huge ruined buildings, dams and cliffs. The size gap tells the player they're alone without any text.
- **Background:** slow parallax layers of the dead world (skylines, power lines, distant mountains) moving behind the play area.
- **Battery on the body:** a glowing strip on Kip's back shows charge and dims as it drops. A small corner bar is optional backup. Players watch the robot, not the UI.
- **Light:** Kip's own glow is often the only light in dark rooms, so low battery also means seeing less.
- **Mood per region:** muddy greens downtown, black and sodium-orange in the metro, grey suburbs, rust red in the scrapyard, cold blue at the dam, storm violet on relay hill, white and silent in the frozen pass, dim lantern yellow in Port Halden, ice white and lighthouse beams on the frozen bay, warm greenhouse amber at the station.
- **References for feel:** Inside and Limbo for loneliness and scale, Hollow Knight for upgrade-gated exploration.

## Act 1 — Waking up

Kip learns that the world is empty and that its battery is everything. This act is the tutorial, set inside one city tower.

1. **Wake.** A power surge from a cracked solar panel reboots Kip in a dark storage room. Battery: 4%. The first task is crawling to a wall charger.
2. **The building.** Kip climbs floors looking for people. It finds empty offices, a coffee cup with dust in it, and a cleaning robot frozen mid-hallway at 0%. That robot is the first warning.
3. **First upgrade.** Kip takes the dead robot's battery cell. It feels wrong and necessary. Capacity goes up.
4. **The roof.** Kip reaches its old job: panel 14. It cleans it out of habit. From the rooftop it sees the whole silent city. As the sun sets, the last solar streetlights flicker on and fail one by one, until only Kip’s glow is left. The player can roam the roof as long as they like.
5. **The signal.** Kip's radio catches a faint, repeating ping from the north, beyond the city. It's the first proof that something else still runs. New task: `FIND SOURCE`.

Act 1 ends when Kip steps out of the tower and onto the street.

## Act 2 — Following the signal

Kip crosses seven regions, each farther from safe power, and slowly learns what happened. Each region is gated by an upgrade found in the one before it, so the map opens as the battery grows.

| Region | Battery challenge | Key upgrade found | What Kip learns |
| --- | --- | --- | --- |
| Flooded downtown | Water shorts out chargers; few safe spots | Boost thruster (jump gaps, costs a lot) | A sickness people called "the Quiet" spread in one season. Hospitals filled, then went silent. |
| The metro | No sun and no chargers; Kip’s glow is the only light, and it costs charge | Repaired arm with a magnet grip (climb metal walls, drag crates) | Other robots heard the signal years ago and tried to go north. Someone has been stripping the ones that stopped. |
| Highway and suburbs | Long empty stretches between chargers | Bigger battery and a fold-out solar panel | Families left notes on doors: "Gone north to the station." Cars stopped mid-road in a long line. |
| The scrapyard | Cranes and crushers run on old timers; a beacon jams Kip’s radio | Radio tuner (tell signals apart, open frequency locks) | The second signal was a trap. Someone has been shipping batteries north. |
| Hydro dam | The dam still makes power but its gates are jammed | Scanner (shows parts and hidden paths) | Engineers kept the dam running to power the northern station. Their last log says help was coming. Nobody came. |
| Relay hill | Lightning charges the tower for free, but every strike surges through the metal around it | Signal booster (stronger radio, reveals hidden terminals) | Not everyone at the station believed in the call north. Dr. Vos switched the relay off on purpose. |
| Frozen pass | Cold drains the battery faster; nights are deadly | Insulated shell and a heat coil | A trail of robots that tried to reach the station and stopped one by one. One still has a working radio repeating the same ping. |

Mid-act turning point: at the dam, Kip finds out the signal isn't a call for rescue. It's a message saying *someone is still here, still waiting*. Kip's task log changes from `FIND SOURCE` to `DON'T LET IT STOP`.

### Flooded downtown

1. Kip steps into knee-deep water and its battery flickers. Lesson one: water is dangerous.
2. It crosses rooftops and fallen billboards to stay dry, finding a hospital with a note on the door: "No more beds."
3. On a rooftop, Spark the drone is stuck in a tangle of wires at 2%. Kip can share charge or walk away.
4. Kip finds the boost thruster on a delivery robot frozen mid-flight in a shop window, and uses it to leap the broken bridge out of the city.

### The metro

1. With the bridge down, the only way out of the city is through the flooded-out metro. Kip’s glow is the only light, and moving with it on drains charge. If Spark came along, it lights the tunnels for free.
2. In one tunnel, a line of robots stands at 0%, all facing north. Their battery hatches have been torn open.
3. Rook, a scrapyard robot ten times Kip’s size, is pinned under a collapsed ceiling at 6%, still repeating RECOVER ALL USABLE PARTS. The choice: spend charge on a jack to free it, or take its huge battery while it can’t stop you.
4. In a maintenance depot, Kip finds a spare arm for its model and repairs the one that broke years ago. The magnet grip carries it up the metal walls of a ventilation shaft to the highway.

### Highway and suburbs

1. A long, quiet road of abandoned cars all pointing north. Kip charges with its new solar panel in patches of sun.
2. Houses with notes on doors: "Gone north to the station." One child's drawing shows a family and a little robot.
3. Kip finds the first voice log from Dr. Arceo in a car radio: the original call to come north.
4. Night falls on the highway for the first time. With no chargers, the player must plan: rest in the sun, or push on with low charge.
5. **Package 104.** Outside a house, a delivery robot at 0% still holds an intact package: `DELIVERY STATUS: PENDING`, `RECIPIENT: NOT FOUND`. Kip can take it, leave it, or try to deliver it. The house is Nell’s, with “Gone north to the station” on the door. Inside the package are new chalks and a card: “For Nell, 8 today.” Kip can carry it to Port Halden and leave it with Pip. Nothing is gained, and that’s the point.
6. **The gardener.** In a collapsed backyard greenhouse, a gardener robot at 1% keeps watering one plant with bad water. Kip can fix the irrigation, share charge, leave it to its task, or strip it (+1 salvage). If helped, it gives Kip one living seedling. It adds a little carry weight, must be kept warm, and is planted beside Vesper’s seeds in the endings.
7. **The two chargers.** On the night road, two chargers share one dying line, and only one can be switched on. One lights a side road to a car full of a family’s photos; the other powers a safer route forward.

### The scrapyard

1. On the highway, a second, stronger signal appears. Following it leads off the road into a huge scrapyard: Rook’s home, empty since it got trapped in the metro.
2. The yard still runs on old timers. Magnet cranes swing, crushers slam, and the beacon jams Kip’s radio. Getting caught in a crusher is an instant shutdown.
3. In the yard office, Kip finds a radio tuner and learns to tell signals apart by ear. Frequency locks on the gates open the way back to the highway.
4. By the loading bay, stacks of empty battery shells are stamped `DELIVER: V-SPR`. Kip doesn’t know what it means yet.

### Hydro dam

1. The dam's lights still hum. It's the first place since the tower with steady power, and it feels almost safe.
2. Kip explores the control rooms and hears Tomas and Mae's logs, ending with Mae's line: "If we leave, the station goes dark."
3. Kip learns the signal isn't asking for rescue. It's saying someone is still there, waiting.
4. The choice: spend a lot of battery to unjam the gates and send power north, or save your charge and move on.

### Relay hill

1. North of the dam, a radio tower stands on a bare hill in a permanent storm. Lightning fills its capacitors, so it works as a charger, but anything touching the metal frame during a strike is surged.
2. The tower’s terminals hold Dr. Vos’s logs. The camp at Port Halden was overflowing and the Quiet was still spreading, so he cut the relay to stop more people coming.
3. Kip climbs the tower for the signal booster. If Rook was freed, it’s here stripping copper, and it grounds the frame so Kip can climb between strikes (“PAYMENT FOR THE METRO”). If Kip took Rook’s battery, the climb has to be timed between strikes alone.
4. The choice: repair the relay so the station’s signal reaches far south again, at a big cost in charge, or leave it off as Vos wanted. Vos’s last log, behind the booster, mentions the children who woke up. It’s an archived transmission Vos sent from the camp before he cut the relay; the tower stored every message that passed through it.

### Frozen pass

1. Snow and wind. Battery drains twice as fast, and Kip must hop between warm vents and sunny rocks.
2. The walkers appear: robots stopped in the snow, each a few steps farther than the last. Kip realises they were all heading where it's going. Each scan shows a different job but the same last instruction, FOLLOW SIGNAL: NORTH. The music drops out; only wind and the faint ping remain.
3. Near the top, four rooftop units stand huddled together. One carries a work order signed K1P: this is Kip’s old crew, and his missing memory comes back. The choice: strip them for the cold climb ahead, or take only their ID tags.
4. One fallen walker still has a working radio, faintly repeating the signal. Take it, or leave it calling.
5. At the top of the pass, through a blizzard, Kip sees a single blinking light on the northern coast. The station.

## Act 3 — The source

Kip reaches the research station on the northern coast and finds the signal's sender: an old robot that has been keeping it alive for years.

### Port Halden

Before the station, Kip comes down the pass into Port Halden, the harbour town where the people who answered the call lived for two years.

1. Tents and shipping containers fill every street, buried in snow. This is where all the cars on the highway were going.
2. Nell’s chalk drawings, seen all along the road, end here on a container wall: a family, a round robot, and the station dome with a light on top.
3. Pip stands frozen at the container door at 0%, holding out a child’s coat. Inside is Nell’s toy recorder with three short messages to Pip. The last one says the family is going up to the station and Pip should wait.
4. The choice: carry Pip’s memory chip up to the station (it drains a little charge to keep it warm), or leave Pip waiting at the door.
5. In a school container, a security robot at 0% still faces the door: `TASK: KEEP CHILDREN SAFE. STATUS: CHILDREN NOT PRESENT.` On the wall, a roll-call board has 40 names ticked and the word SOUTH.
6. A cable car climbs from the harbour to the station. Kip rides it into the storm, and the station’s light gets closer.

### The station

1. **The station.** Snow-buried domes, no lights. Inside, rows of empty beds and a greenhouse full of dead plants. The people who came north didn't make it either.
2. **The Warden.** The station’s quarantine robot still enforces the lockdown and blocks the way to the radio room. Kip can sneak past its scan cycles, trick it with the radio tuner into thinking the lockdown is over, or give it the thruster’s power cell to shut it down, losing the thruster for the rest of the game. Once Kip has Emergency Overload, a fourth way opens: overload the Warden’s scanner for one cycle and run.
3. **The radio room.** The transmitter is wired straight into a tall, old caretaker robot, **V-SPR ("Vesper")**. It has been sitting still for years, powering the signal with its own battery. Its charge reads 1%. As Kip enters, the music stops: for the first time the signal is completely clear, and only the transmitter’s hum and Vesper’s voice can be heard.
4. **The truth.** Vesper's logs show it was told by the last scientist: "Keep calling. Someone will come." It never stopped. Kip is the first answer it ever got.
5. **The seed.** In Vesper's chest compartment is a sealed tray of seeds from the greenhouse, kept warm by its last power. If the station's power comes back, they could grow.

This is the moment Kip sees itself: another small machine that kept doing its job long after everyone was gone.

### Learning to communicate

Vesper speaks aloud; Kip answers with symbols on his screen face and blinks of his back light.

- **The reply wheel.** At key moments the player picks one of four symbols for Kip: yes, no, question or heart.
- **Act 3.** Vesper misreads Kip several times. A “yes” blink reads as a low-battery warning, and a question mark looks like fear, so the player has to try again.
- **Act 4.** Each trip back to the radio room adds a short exchange, and the misunderstandings fade.
- **The final choice.** By now Kip and Vesper understand each other, so the choice is made between two characters, not two batteries.
- **Spark, if present.** Its blink game with Vesper is the first clue that the wheel works.

Act 3 ends with a storm warning on the station’s display. Vesper says the generator won’t survive the night without new parts.

## Act 4 — The long night

Vesper is too weak to move, the storm is coming, and the generator needs three parts that aren’t in the station’s upper levels. The station becomes a hub: Kip goes out, comes back to charge, and every trip uncovers more of the truth.

1. **The lighthouse.** Kip crosses the frozen bay to the harbour lighthouse for a generator coil. The ice cracks under weight, so heavy items mean slower, careful routes. In the keeper’s room is the ship’s record of the *Aurora*: 40 children and Dr. Vos, sailing south in Year 2. The radio room holds Vos’s departure log.
2. **The antenna field.** On the cliffs, the station’s big dish has drifted. Kip realigns it in the game’s hardest radio puzzle, with lightning strikes and wind pushing him toward the edge. With the dish aligned, Arceo’s hidden last log plays: she told Vesper the cure failed so it would never stop calling. The dish also catches the Aurora’s damaged arrival message and, on a deep frequency, a later call nobody answered.
3. **The basement.** The last part is in the station’s basement, right under Vesper. It’s full of empty battery shells, the walkers’ batteries. Kip finally understands how the signal has run for nine years. He counts 214 shells.
4. **Rook’s delivery.** If Rook was freed, it turns up at the station door with a fresh battery from the pass. If Kip spared his old crew, the battery is theirs. The choice: give it to Vesper, or refuse it.
5. **The storm breaks.** Kip gets back with the parts just as the blizzard hits, and the climax begins.

### The climax: the last storm

Before the choice, the game's hardest stretch tests everything the player has learned about the battery.

1. **Vesper falters.** When Kip returns with the last part, Vesper's 1% drops toward zero and the signal starts breaking up. Kip shares a little charge just to keep it awake long enough to talk.
2. **The storm hits.** A blizzard knocks out the station's last generator. Without it, nobody gets charged, and the seeds will freeze.
3. **Restore the generator.** Kip crosses the dark, frozen station to reach the generator hall, using every upgrade: the thruster to cross collapsed walkways, the scanner to find a safe path, the heat coil to survive the cold. Spark lights the way if it came along. If the Warden took the thruster, each gap has a slower way across: Vesper’s arm with the Sync link, a magnet-grip wall or a longer route.
4. **Echoes of the choices.** If the dam was fixed, power from the south flickers in and gives Kip breathing room. If Kip took the walker's radio, it can call Vesper from across the station to keep it going. If Rook was freed, it smashes into the generator hall and holds up a collapsing roof while Kip gets through.
5. **Lights back on.** The generator starts, but it's weak. The station's display shows the stored charge: enough for one machine, or two if the dam was fixed.
6. **The conversation.** Back in the radio room, Kip and Vesper finally talk through blinks and shared logs. Vesper plays Dr. Arceo's last message. Then the player is given the choice.

### Hidden upgrade: the Sync link

If the player finds the hidden **Sync link**, Vesper becomes playable for the Act 4 trips, the whole climax and the final scene. Players who miss it still get the full story, with Vesper as a non-playable character.

**What it is.** A pairing chip that Kip's rooftop crew used to work in teams, letting two robots share power and controls. Kip's log describes it in Act 1 (`SYNC LINK: missing`), so players know it exists without knowing where it is.

**Where it's hidden.** In a sealed turbine room under the hydro dam, behind a wall that only shows up on the scanner. There are two ways to get it:

- **With Spark:** if Kip saved the drone, Spark can fly through a tiny vent and bring the chip out.
- **Without Spark:** a hard optional route through flooded tunnels that needs careful use of the thruster and almost a full battery.

**How the climax plays with two robots.** The player switches between Kip and Vesper at any time. The Sync link joins their batteries into one shared pool, so every action either robot takes drains the same charge.

|  | Kip | Vesper |
| --- | --- | --- |
| Size and speed | Small and fast | Tall and slow |
| Movement | Thruster jumps, fits through vents | Can't jump; long reaching arm |
| Strength | Light; can't move heavy things | Holds heavy doors, pulls levers, carries Kip across gaps |
| Cold | Needs warm spots in the storm | Warm core; can stand in the cold longer |
| Special | Scanner finds parts and paths | Keeps the seed tray warm while carrying it |

Example puzzles: Vesper holds the generator hall's blast door open while Kip slips through; Kip climbs to power a lift so Vesper can ride up; Vesper's arm swings Kip across a collapsed walkway.

**How it changes the ending.** With the Sync link, the player controls the final moments of every ending as Vesper or both robots, instead of watching a cutscene:

- **Keep calling:** the player is Vesper, carrying Kip's powered-down body to the window and planting the first seed.
- **The garden:** the player switches between both as they tend the greenhouse until the power fades.
- **Walk on:** the player is Vesper for its last few steps, handing Kip the seed tray before going dark.
- **Both wake:** the two leave the station together, and the credits roll over a short co-op walk south.

## Challenges

The battery stays the main pressure, but almost every region adds a new way to spend it, so the game gets trickier as it goes.

| Challenge | Where | How it works |
| --- | --- | --- |
| Kip as a power source | Everywhere, from the tower | Dead doors, lifts and terminals take Kip’s own charge to run. Every puzzle asks how much to give. |
| Darkness | Metro, station basement | Kip’s light shows the way but drains charge. In the metro it also shows Rook where Kip is. |
| Rook’s searchlight | Metro, around the pinned Rook | Rook is pinned at 6%, but still working. Its searchlight sweeps the tunnel and its grabber arm reaches for Kip. Stay out of the light and move when it turns away. Getting caught drains charge. |
| Radio tuning | Scrapyard onward | Turn the dial until a signal comes clear. It opens frequency locks, finds hidden logs and tells the real signal from the trap. |
| Crushers and cranes | Scrapyard | Timing hazards on old timers. One mistake is an instant shutdown. |
| Lightning | Relay hill, antenna field | Strikes give free charge, but touching metal during one surges the battery. |
| Heat | Frozen pass, Act 4 | A second meter. Warming up costs charge; running cold stiffens Kip’s joints and shortens jumps. |
| Weight | Acts 3 and 4 | Carried items (seed tray, Pip’s chip, generator parts, spare cells) shorten jumps, drain more charge and crack thin ice. |
| The Warden | Station | A puzzle boss with three answers: sneak, trick, or sacrifice the thruster. |

**Optional hard runs**, unlocked after the first ending:

- **Clean hands:** strip no robots at all. The battery stays tiny the whole game.
- **No shutdowns:** finish without the battery ever hitting 0%.
- **Broken grid:** a new game where every other charger is dead and must be repaired with Kip’s own charge.

## Gameplay systems

### Puzzle types

| Puzzle | How it works | Where |
| --- | --- | --- |
| Power routing | Split a limited charge between machines; Kip’s own battery is one of the sources | Tower onward |
| Magnetic objects | Drag and lift metal platforms with the magnet grip | Metro onward |
| Solar alignment | Turn mirrors to send sunlight onto a charger or solar panel | Highway, Port Halden |
| Radio frequency | Tune to hidden signals to open locks and find logs | Scrapyard onward |
| Water pressure | Open and close valves to raise or drain water for a moment | Hydro dam |
| Robot cooperation | Spark scouts and flips switches; Vesper holds doors with the Sync link | Metro onward, Act 4 |

### Emergency Overload

From the dam on, a power surge teaches Kip to briefly push past his safe output. It’s a rare move, not one for every room. Overload can:

- jump extra far
- break a jammed door
- kick-start a dead generator
- free Rook without the jack
- briefly power a stranded robot

Each use burns a large chunk of charge and overheats Kip, so he can’t overload again until he has rested at a charger. Nothing breaks: Kip’s parts are never damaged.

### Maintenance shelters

There is one shelter per region. The tower storage room is the first, and the station’s radio room is the last. Chargers refill Kip along the way and save quietly. Shelters are the bigger stops, with the logs, the radio and everything Kip has collected.

| Function | Notes |
| --- | --- |
| Save | Like every charger, without a word |
| Memory archive | Replays found logs for free |
| Radio | Tune to any frequency found so far |
| Collected objects | Look at drawings, ID tags, the package, Pip’s chip and the seedling |

Shelters change as the journey does, driven by existing flags:

| Progress | What changes in every shelter |
| --- | --- |
| First visit | Dark and unpowered |
| Spark saved | Spark has a corner and blinks when Kip arrives |
| Nell’s drawings found | They’re pinned to the wall |
| Seedling carried | It sits in a pot under the lamp |
| Dam fixed | The lights come on by themselves |

## Choices that branch

Eleven choices along the journey change later scenes, Vesper's reaction and which endings are open. Each one costs battery or power now in exchange for something later, so the core mechanic drives the story.

| Where | Choice | What it changes later |
| --- | --- | --- |
| Act 1 — tower | Strip the dead cleaning robot for its battery, or leave it | Sets the tone of a hidden **salvage** count (see below). Leaving it means a smaller battery and a harder start. |
| Flooded downtown | Share charge with a small stranded drone, or move on | If you share, the drone follows you and lights dark rooms. It's at the station at the end, so in **Walk on** Kip isn't alone. |
| The metro | Free Rook (costs charge), or take its battery | Freed: Rook helps at relay hill and in the climax, and opens **The trade** ending. Taken: a big capacity boost, salvage count +3, and Vesper’s wary greeting is almost certain. |
| Hydro dam | Spend a big chunk of battery and time to unjam the gates, or skip it | Fixing the gates sends power north. The station has more stored charge, which unlocks the hidden fourth ending. |
| Relay hill | Repair the relay at a big charge cost, or leave it off as Vos wanted | Repaired: the signal reaches south again, which unlocks the hidden epilogue **Someone answers**. Left off: the last stretch is easier, and Vesper’s signal stays local. |
| Frozen pass | Take the fallen robot's radio for a stronger signal and a shortcut, or leave it pinging | Taking it makes the last stretch easier. Leaving it means a second faint signal still calls in the final scene, a reminder that others kept going too. |
| Frozen pass, old crew | Strip Kip’s old crew for the climb, or take only their ID tags | Stripped: a big boost for the cold, salvage count +4, and Kip’s log stays flat. Tags: a harder climb, but Vesper adds the crew’s names to the signal, and their batteries can come back later (Rook’s delivery). |
| Port Halden | Carry Pip’s memory chip to the station, or leave Pip waiting at the door | Carried: Vesper remembers Nell from the station, and her recorded voice plays in the final scene of every ending. |
| Station, the Warden | Sneak past, trick it with the tuner, or give it the thruster’s power cell | Thruster given: Act 4 and the climax must be done without boosting. Tricked: the station’s sealed terminals open early, including Vos’s last log. |
| Act 4, Rook’s delivery | Give Rook’s fresh battery to Vesper, or refuse it (only if Rook was freed) | Accepted: power for two without the dam, a second way into **Both wake**. Refused: Rook stops collecting for good, and **The trade** becomes its way to make up for it. |
| Throughout | Spend charge to play voice logs, or save it | Hearing all the station logs teaches Kip Vesper's name and call sign. Vesper recognises Kip as a friend; skip them and it treats Kip as a stranger. |

**Salvage count.** Every dead robot Kip strips for parts adds to a hidden count. A high count makes Kip stronger, but Vesper's first words are a warning: `ARE YOU HERE FOR MY PARTS?` A low count means a weaker Kip, and Vesper trusts it at once.

**Hidden ending: Both wake.** If Kip fixed the dam gates and kept a low salvage count, the station has just enough power for two. Both robots wake, plant the seeds together, and the signal keeps calling, now from two voices.

**Keeping it doable solo:** branches change scenes, dialogue lines and the ending, never whole levels. Track them as a few simple flags (`shared_drone`, `dam_fixed`, `salvage_count`, `logs_heard`, `took_radio`).

**Hidden flag:** `sync_link`, set when Kip finds the Sync link under the dam. It makes Vesper playable in the climax and ending (see Act 4).

**New flags:** `rook_state` (`freed`, `stripped` or `none`), `relay_on` and `pip_carried`.

**Act 4 flags:** `crew_state` (`stripped`, `tags` or `none`), `warden_method` (`sneak`, `trick` or `thruster`), `took_delivery`, and `truth_found` (set when Kip has both the *Aurora* record and Arceo’s hidden log).

**Story-only flags:** `package_delivered` and `seedling`. Neither one opens or closes an ending.

## The final choice and endings

The station has one charging cradle and only enough stored power for one machine. Kip's upgraded battery, built from every part the player scavenged, is the biggest power source left on Earth. The player chooses what it powers.

| Ending | Choice | What happens |
| --- | --- | --- |
| **Keep calling** | Give your battery to Vesper | Kip shuts down in the radio room. Vesper wakes, plants the seeds, and the signal keeps going. Final shot: a green sprout under the dome, the ping still sounding. |
| **The garden** | Power the greenhouse instead | Both robots wind down slowly together in the warm room. Years later, the dome is full of plants. Nobody is left to see it, but life is back. |
| **Walk on** | Keep your battery | Vesper's light goes out. Kip takes the seeds and walks back south alone, its own small signal now pinging. The task log reads `FIND SOMEONE`. |
| **The trade** | Accept Rook’s battery (only if Rook was freed) | Rook plugs itself into the cradle: “I TOOK ENOUGH. THIS ONE I GIVE.” Its lights go out. Kip and Vesper both wake and plant the seeds, and Rook stays by the window, a dark shape in the snow. |

None of the endings is "wrong". The point is that the player has spent the whole game guarding every percent of charge, so giving it away, or refusing to, should feel heavy.

**The First Green.** In every ending where seeds are planted, the last shot doesn’t cut away. The player keeps control while a sprout pushes up through the soil over about a minute, and can stay and watch or walk away. If Kip carried the seedling, it grows beside the sprout. Kip’s last log follows (see *Kip’s task log*).

**Hidden epilogue: Someone answers.** If the relay was repaired, and the ending is *Keep calling*, *The trade* or *Both wake*, a short scene plays after the credits. The radio room picks up one reply through the static, a child’s voice: “Hello? Is someone there?” If the player found the truth about the Aurora, a second, older voice follows: “This is the Aurora. We hear you.” Otherwise it is never explained. Players who heard Vos’s last log will remember the children who woke up.

**Length.** Act 1 runs about 35–45 minutes, Act 2 about 3.5–4 hours across seven regions, Act 3 about 1–1.25 hours and Act 4 about 1.5–2 hours, plus about 10 minutes of ending and epilogue. That’s roughly 7–8 hours for a first playthrough, and 10–11 hours for players who chase every secret, log and the Sync link.

## Story fragments

The story is told through things Kip finds, never cutscenes. Each one is short enough to read in a few seconds.

- **Dead robots** at 0%, frozen mid-task (sweeping, carrying a box, holding a door). Scanning one shows its last task. About two per region are Last Tasks robots, with a job, a last instruction, a final status and sometimes something Kip can do for them (see the table below). Helping usually earns nothing but the story.
- **Notes on doors and walls**, mostly about leaving: "Gone north." "Wait for us." "Feed the cat."
- **Voice logs** from the dam engineers and station scientists, found in terminals that need a little charge to play. The player spends battery to hear the story.
- **Kip's own task log**, which changes as it learns: `TASK: clean panel 14` → `FIND SOURCE` → `DON'T LET IT STOP` → KEEP VESPER RUNNING → UNASSIGNED → a task Kip gives himself (see Kip’s task log).
- **The signal itself** gets clearer as Kip gets closer. Early it's static; by the frozen pass you can hear it's a voice saying "still here".

### Last Tasks robots

| Robot | Region | Last instruction | What Kip can do |
| --- | --- | --- | --- |
| Cleaning robot | Act 1 tower | `CLEAN FLOOR 22` | The existing strip-or-leave choice; its scan now shows its last task |
| Caretaker bot | Flooded downtown, hospital | `PROTECT PATIENT` | Spend charge to light its room: an empty bed and a handmade card. No reward. |
| Janitor bot | Highway suburbs, park | `CLEAN THE PARK` | Help it sweep one last corner, and it powers down content. No reward. |
| Delivery bot | Highway suburbs | `DELIVER PACKAGE 104` | Nell’s birthday present (see Highway) |
| Gardener bot | Highway suburbs, greenhouse | `WATER PLANTS` | The living seedling (see Highway) |
| Crane bot | Scrapyard | `SORT: METAL / PLASTIC / UNITS` | Its “units” pile is stripped robots, a clue to Rook’s work |
| Gauge bot | Hydro dam | `REPORT LEVELS TO TOMAS` | Its report log quietly counts the days after Tomas stopped answering |
| Security bot | Port Halden school | `KEEP CHILDREN SAFE` | The roll-call board (Aurora trail, piece 1) |

## Backlog

Ideas kept for later, not in the first release:

| Idea | Why it waits |
| --- | --- |
| The Old Botanical Gardens as a full optional region | A whole region of new art and puzzles. The gardener robot already carries its story. If built, it gives a seedling, never seeds. |
| Prologue “A Normal Day” | Needs a living city full of people, the most expensive art in the game |
| New Game+ “Echoes of the Past” and Memory Echoes (a normal day, the evacuation, the last assignment, storage) | Best after launch. Must match the backstory: Kip walks north with his crew, is sent back, breaks his arm and is shelved. |
