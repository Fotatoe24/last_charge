# VOICE_SCRIPT.md — Last Charge voice lines

Every spoken line in the game, with the ID, the voice, when it plays and the exact text. The audio is generated outside the project (ElevenLabs) and dropped in as MP3 files named after the IDs. **Kip himself never speaks.** This file is the source of truth for voice: when a line's text changes here, update `src/story/dialogue.ts` to match.

---

## 1. How to implement it

1. **Files.** Each line is `public/audio/voice/<ID>.mp3` (for example `public/audio/voice/VO_ARCEO_01.mp3`). Some may be missing while the recordings are in progress: the game must keep working and simply show the subtitle.
2. **Manifest.** Create `src/story/voice.ts` with one entry per line in this file:
   ```ts
   export interface VoiceLine { id: string; voice: Voice; text: string; trigger: string; radio?: boolean; }
   type Voice = 'narrator' | 'arceo' | 'tomas' | 'mae' | 'vos' | 'nell' | 'vesper' | 'rook' | 'warden' | 'answer' | 'aurora' | 'system';
   ```
   The `text` is the subtitle and must match this file word for word.
3. **Voice player** (`src/core/voice.ts`):
   - Plays one line at a time through an `HTMLAudioElement` routed into the Web Audio graph (so it shares the master volume). Preload a line when the player gets near its trigger.
   - **Priority**: story lines (narrator, logs, Vesper) interrupt nothing and queue; system lines are skipped if anything else is playing, and the same system line never plays twice within 10 seconds.
   - **Ducking**: while a voice line plays, lower music and ambience to 40% and fade them back afterwards.
   - **Subtitles**: show the text in the message box for the length of the clip (or 5 s if the file is missing), with the speaker's name in front, e.g. `Dr. Arceo: …`. Narrator and system lines have no name.
   - **Pausing** the game pauses the voice. Leaving an area stops it.
   - If `play()` is refused (no user gesture yet), show the subtitle only and try audio again on the next line.
4. **Settings** (add to the existing Settings screen and the save file): Voice volume (0–100, default 90), Subtitles on/off (default on), System voice on/off (default on).
5. **Voice logs cost battery.** Playing any `VO_*` log line from a terminal or radio costs 2% (see CLAUDE.md, section 5) and adds its ID to `logsHeard`. Logs can be replayed for free from the Logs screen in the pause menu, which lists each log's speaker, area and text.
6. **Tests**: a unit test checks that every ID in `voice.ts` appears in this file and the reverse, that IDs are unique, and that each trigger names a real area or event. The game must not throw if any or all MP3 files are missing.

---

## 2. Voices

| Voice key | Character | Notes for playback |
|---|---|---|
| `narrator` | Narrator | Intro and ending cards only. Clean, no effects. |
| `arceo` | Dr. Lina Arceo, station scientist | Recording: `radio: true` (apply a light band-pass filter, 300 Hz–3.4 kHz, plus faint static, in code if the file is clean). |
| `tomas` | Tomas, dam engineer | Recording: `radio: true`. |
| `mae` | Mae, dam engineer | Recording: `radio: true`. |
| `vos` | Dr. Henrik Vos, station scientist | Recording: `radio: true`. |
| `nell` | Nell, a girl of about eight | Toy recorder: `toy: true` (band-pass 500 Hz–4 kHz, a little hiss, no static). |
| `vesper` | Vesper (V-SPR), caretaker robot | Live in the room. Only the decoded signal lines are `radio: true`. |
| `rook` | Rook (R-00K), scrapyard salvage robot | Live. Subtitles in capital letters (the text below is normal case so the voice doesn't shout). |
| `warden` | The Warden, station quarantine robot | Live, over a ceiling speaker: light reverb. Flat and polite. |
| `answer` | An unknown child | Hidden epilogue only. `radio: true` with heavy static. Must not be Nell's voice. |
| `aurora` | A radio operator aboard the Aurora | `radio: true`, heavy static. An adult, never named. Must not be Vos's voice, so his fate stays unknown. |
| `system` | Kip's operating system | Short announcements. Optional: controlled by the System voice setting. |

---

## 3. Opening narration

Plays over black title cards before B1 starts, one line per card, 1.5 s of silence between them. Skippable with E or Esc.

| ID | Voice | Trigger | Text |
|---|---|---|---|
| `N_INTRO_01` | narrator | New story, card 1 | The world didn't end in fire. It went quiet. |
| `N_INTRO_02` | narrator | New story, card 2 | The people left the cities and walked north. The machines stayed, and kept doing their last jobs until their batteries ran out. |
| `N_INTRO_03` | narrator | New story, card 3 | Years later, in a storage room at the bottom of a tower, one of them woke up. |

---

## 4. Voice logs (10 count towards `logsHeard`)

| ID | Voice | Trigger | Text |
|---|---|---|---|
| `VO_ARCEO_01` | arceo | `f2_break`, terminal `T` | This is Dr. Lina Arceo, northern research station. If anyone hears this, come north. The cold slows the Quiet. The station still has power. We'll keep the lights on for you. |
| `VO_ARCEO_02` | arceo | `highway`, car radio `T` | To anyone still in the cities: this is the northern station. Take the highway north, past the dam, over the pass. Bring water. Don't stop to rest in the cold. We are waiting for you. |
| `VO_TOMAS_01` | tomas | `dam`, control room terminal | Day… I've stopped counting. Mae says I should log something useful, so: turbine three is singing again. That's useful. Power's still going north. Somebody up there owes us dinner. |
| `VO_MAE_01` | mae | `dam`, gauge room terminal | Tomas thinks if he keeps joking, it won't be real. The roads are empty now. No more cars heading north. I keep checking the gauges like someone's going to thank us. |
| `VO_MAE_02` | mae | `dam`, last terminal | The station called. They want us to come up while we still can. Tomas won't go, so I won't either. If we leave, the station goes dark. Somebody has to stay. |
| `VO_SIGNAL_01` | vesper (`radio: true`, heavy static) | `dam`, turning-point terminal; afterwards the task becomes `DON'T LET IT STOP` | This is V-SPR, caretaker unit, northern station. Still here. Still here. Still waiting. Still here. |
| `VO_VOS_01` | vos | `relay`, terminal at the tower's base | Henrik Vos, relay station four. The camp passed six thousand people today. We have beds for four hundred. Lina says the cold buys us time. Time for what? |
| `VO_VOS_02` | vos | `relay`, terminal halfway up the tower | I've switched the relay off. Lina's transmitter still reaches the dam, but no farther. If she hates me for it, fine. I won't keep calling people to a place that can't save them. |
| `VO_VOS_03` | vos | `relay`, terminal behind the signal booster at the top | Three of the children woke up this morning. I don't know what it means. If anyone ever turns this relay back on… listen for them. |
| `VO_ARCEO_03` | arceo | `station`, Vesper plays it during the radio-room conversation (free, counts as heard) | Vesper, listen to me. The cure didn't work, and I'm so tired. I need you to keep calling. Don't stop. Someone will come. And when they do… show them the seeds. |

Not counted as a log:

| ID | Voice | Trigger | Text |
|---|---|---|---|
| `VO_SIGNAL_02` | vesper (`radio: true`, very faint, under the music) | Final scene, only if `tookRadio` is false (the radio walker was left calling) | …still… here… |
| `VO_VOS_04` | vos | `station`, sealed terminal that only shows up with the signal booster (bonus, free) | Lina. I was wrong to leave, and right to be afraid. Both can be true. Keep the light on. |
| `VO_VOS_05` | vos | `lighthouse` (Act 4), radio room terminal (costs 2%; Act 4 comes after the greeting, so it doesn't count) | We have to try. Forty of them are strong enough to travel. I won't wait for another winter. |
| `VO_ARCEO_04` | arceo | `antenna` (Act 4), plays by itself when the dish is aligned (free). Sets half of `truthFound` | Lina Arceo, last log. I've hidden this one in the dish, where Vesper won't look. I told Vesper the cure failed. It didn't, not for everyone. Henrik took the children south. If Vesper knew, it would want to follow them, and then no one would be calling for the rest. So I lied. Keep calling, old friend. |
| `VO_AURORA_01` | aurora | `antenna` (Act 4), a deep frequency found with the tuner (optional, free) | This is the Aurora, calling the northern station. Is anyone still there? |

### Nell's recorder (Port Halden, free, not counted)

Found inside the container where Pip stands. The three play in order, one per press of E.

| ID | Voice | Trigger | Text |
|---|---|---|---|
| `VO_NELL_01` | nell | `halden`, toy recorder, 1st press | Pip! It's me. Mum says you can't come in the tent because you're too wet. So you wait here, okay? Good robot. |
| `VO_NELL_02` | nell | `halden`, toy recorder, 2nd press | Pip, I drew you again. You're on the big box now, with the light on top. Dad says the light means they're still awake up there. |
| `VO_NELL_03` | nell | `halden`, toy recorder, 3rd press | We're going up to the station today. You have to wait here and keep my coat dry. I'll come back. Promise. Wait for me, Pip. |
| `VO_NELL_04` | nell | Final scene of every ending, only if `pipCarried` (the message saved on Pip's chip) | Hi Pip. The robot up here is called Vesper. It's really, really tall. It says it'll look after us. Night night. |

---

## 5. Vesper

### First meeting: exactly one plays
Check in this order: wary first, then friend, else stranger.

| ID | Voice | Trigger | Text |
|---|---|---|---|
| `VO_VESPER_GREET_WARY` | vesper | `station`, first meeting, `salvageCount >= 3` | Are you here for my parts?… I would understand. The cold makes us all hungry. |
| `VO_VESPER_GREET_FRIEND` | vesper | `station`, first meeting, all 10 counted logs in `logsHeard` | K1P. Rooftop crew, tower seven. You heard her voice too, didn't you? Then you know why I stayed. |
| `VO_VESPER_GREET_STRANGER` | vesper | `station`, first meeting, otherwise | A signal. After all this time… Identify yourself, small one. |

### Conversation (in this order, right after the greeting)

| ID | Voice | Trigger | Text |
|---|---|---|---|
| `VO_VESPER_THANKS` | vesper | Kip automatically shares 5% charge | Thank you. That is the first warmth I have felt in years. |
| `VO_VESPER_ORDER` | vesper | Explains the signal (then `VO_ARCEO_03` plays) | She told me to keep calling. So I called. Every hour, for nine years. You are the first to answer. |
| `VO_VESPER_PIP` | vesper | After `VO_ARCEO_03`, only if `pipCarried` | That chip… it belongs to Pip. A girl called Nell used to sit by my window and draw. Every night she asked me if Pip was still waiting. |
| `VO_VESPER_RELAY` | vesper | After `VO_VESPER_PIP` (or `VO_ARCEO_03` if that didn't play), only if `relayOn` | The relay is open again. My voice is reaching places it has not reached in years. |
| `VO_VESPER_SEEDLING` | vesper | After `VO_VESPER_RELAY` (or the last line that played), only if `seedling` | A living one. You carried it all this way… It can sit beside the others. |
| `VO_VESPER_SEEDS` | vesper | Opens its chest compartment | These are the last seeds from the greenhouse. I kept them warm with what I had left. |

### Learning to communicate

Kip answers with the reply wheel (yes, no, question, heart). These play the first time each moment happens.

| ID | Voice | Trigger | Text |
|---|---|---|---|
| `VO_VESPER_TALK_01` | vesper | Act 3, Kip's first "yes" blink | Your light is flickering. Low battery? …No? Then what are you trying to say? |
| `VO_VESPER_TALK_02` | vesper | Act 3, Kip's first "question" symbol | Are you afraid? It is all right. So was I, the first winter. |
| `VO_VESPER_TALK_03` | vesper | Act 4, back from the first trip, Kip blinks "yes" | Two blinks. That means yes. …Yes. I am learning. |
| `VO_VESPER_TALK_04` | vesper | Act 4, before the storm, Kip shows the "heart" symbol | I do not have a word for that one. But I think I understand it. |

### Act 4

| ID | Voice | Trigger | Text |
|---|---|---|---|
| `VO_VESPER_BASEMENT` | vesper | Kip returns from the basement | You found them. …I never asked where Rook got them. I did not want to know. Every hour, I spent one of them. |

### Climax

| ID | Voice | Trigger | Text |
|---|---|---|---|
| `VO_VESPER_STORM` | vesper | End of Act 4: Kip returns with the parts and the storm breaks (climax starts) | The generator. The storm has taken it. Without it, the seeds will freeze. And so will we. |
| `VO_VESPER_SYNC` | vesper | Climax start, `syncLink` true (two-robot mode begins) | A sync link? Then we do not have to do this alone. |
| `VO_VESPER_DOOR` | vesper | Vesper starts holding the blast door | I will hold the door. Go. |
| `VO_VESPER_CARRY` | vesper | Kip first stands on Vesper's head | Climb on. I can carry you across. |
| `VO_VESPER_LEVER` | vesper | Vesper reaches a far lever | My arm can reach the lever. Stand back. |
| `VO_VESPER_DAM` | vesper | Generator hall, `damFixed` true, when the extra chargers flicker on | Power… from the south. Someone kept the dam running. |
| `VO_VESPER_RADIO` | vesper (`radio: true`) | `tookRadio` true, Kip uses the walker's radio at the far door | I hear you. Opening the far door. |
| `VO_VESPER_RESTORED` | vesper | Generator restored | Power. Not much. Enough for one of us. Maybe. |
| `VO_VESPER_CHOICE` | vesper | Final choice screen opens, power for one | There is only enough for one machine. You came all this way. You choose. |
| `VO_VESPER_CHOICE_TWO` | vesper | Final choice screen opens, hidden ending available and `damFixed` true (also when `tookDelivery` is true as well) | The dam's power is still coming. There may be enough… for both of us. |
| `VO_VESPER_CHOICE_TWO_ROOK` | vesper | Final choice screen opens, hidden ending available, `tookDelivery` true and `damFixed` false | Rook's battery is still warm. There may be enough… for both of us. |
| `VO_VESPER_ROOK` | vesper | Final choice screen, right after the choice line, only if `rookState` is `freed` | I know that machine. It took the walkers apart, one by one. Now it offers itself. |

---

## 5b. Rook

| ID | Voice | Trigger | Text |
|---|---|---|---|
| `VO_ROOK_TRAPPED` | rook | `metro`, Kip comes into range of the pinned Rook | Unit detected. Small. Low value. Recover all usable parts. Recover all usable parts. |
| `VO_ROOK_FREED` | rook | `metro`, after Kip frees it (`rookState = 'freed'`) | Load lifted. Logged. You are not on my list. |
| `VO_ROOK_DARK` | rook | `metro`, as Kip takes its battery (`rookState = 'stripped'`) | Parts recovered… by you. Logical. |
| `VO_ROOK_RELAY` | rook | `relay`, Kip reaches the tower, only if `rookState` is `freed` | Copper. Good copper. Climb when the sky is quiet. I hold the ground. Payment for the metro. |
| `VO_ROOK_DELIVERY` | rook | Act 4, station door, only if `rookState` is `freed` (the delivery choice) | Delivery for V-SPR. Fresh unit. As always. |
| `VO_ROOK_ROOF` | rook | Climax, generator hall, only if `rookState` is `freed`, when the roof starts to fall | Roof failing. I hold. Go. |

## 5c. The Warden

| ID | Voice | Trigger | Text |
|---|---|---|---|
| `VO_WARDEN_SCAN` | warden | `station`, Kip is caught in a scan cycle | Quarantine in effect. Unit, return to your quarters. |
| `VO_WARDEN_TRICK` | warden | `wardenMethod = 'trick'` (the tuner fakes the all-clear) | Lockdown lifted. Thank you for your patience. |
| `VO_WARDEN_DOWN` | warden | `wardenMethod = 'thruster'` (Kip gives it the power cell) | Power cell accepted. Standing down. |

---

## 6. Endings

Vesper's line plays during the ending scene; the narrator line plays over the closing text card.

| ID | Voice | Trigger | Text |
|---|---|---|---|
| `VO_VESPER_END_CALLING` | vesper | Ending *Keep calling*, scene | I will keep calling. For both of us. |
| `N_END_CALLING` | narrator | Ending *Keep calling*, card | Kip's light went out in the radio room. In the spring, something green pushed up through the soil under the dome. And the signal kept calling. |
| `VO_VESPER_END_GARDEN` | vesper | Ending *The garden*, scene | Let them have the warmth. We have had our turn. |
| `N_END_GARDEN` | narrator | Ending *The garden*, card | Two small lights faded in the greenhouse, side by side. Years later, the dome was full of leaves. No one was left to see it. But life had come back. |
| `VO_VESPER_END_WALK` | vesper | Ending *Walk on*, scene | Go. Take the seeds. Find someone. |
| `N_END_WALK` | narrator | Ending *Walk on*, card | Vesper's light went out. Kip walked south with a tray of seeds and a small signal of his own, still looking. |
| `N_END_WALK_SPARK` | narrator | Ending *Walk on*, card, right after `N_END_WALK`, only if `sharedDrone` | Spark flew ahead of him, blinking at every empty window. |
| `VO_VESPER_END_BOTH` | vesper | Hidden ending *Both wake*, scene | Two voices are louder than one. |
| `N_END_BOTH` | narrator | Hidden ending *Both wake*, card | The station had just enough for two. They planted the seeds together, and the signal kept calling, now from two voices. Somewhere, someone might be listening. |
| `VO_ROOK_TRADE` | rook | Ending *The trade*, scene, as Rook plugs into the cradle | I took enough. This one I give. |
| `VO_VESPER_END_TRADE` | vesper | Ending *The trade*, scene, after Rook goes dark | Rest now. We will keep the light on. |
| `N_END_TRADE` | narrator | Ending *The trade*, card | Rook's lights went out by the window. Kip and Vesper planted the seeds together, and the snow slowly covered the big machine that had finally given something back. |

### Hidden epilogue: *Someone answers*

Plays after the credits of *Keep calling*, *The trade* or *Both wake*, only if `relayOn`. Black screen, the radio room's hum, then the reply.

| ID | Voice | Trigger | Text |
|---|---|---|---|
| `VO_ANSWER_01` | answer | Post-credits, `relayOn` and one of the three endings above | Hello? Is someone there? |
| `VO_ANSWER_02` | aurora | Right after `VO_ANSWER_01`, only if `truthFound` | This is the Aurora. We hear you. |

---

## 7. System voice (optional, controlled by the System voice setting)

| ID | Voice | Trigger | Text |
|---|---|---|---|
| `SYS_REBOOT` | system | `b1_storage` start, after the intro cards | System reboot. Battery four percent. |
| `SYS_CHARGER` | system | Touching a charger | Charger connected. |
| `SYS_FULL` | system | Battery reaches 100% at a charger | Battery full. |
| `SYS_LOW` | system | Battery drops below 25% (once per drop) | Battery low. |
| `SYS_CRITICAL` | system | Battery drops below 10% (once per drop) | Battery critical. |
| `SYS_SHUTDOWN` | system | Battery hits 0% | Shutting down. |
| `SYS_CAPACITY` | system | Stripping the dead cleaner in `f1_offices` | Capacity increased. |
| `SYS_THRUSTER` | system | Thruster upgrade picked up (`downtown`) | Thruster online. |
| `SYS_SOLAR` | system | Bigger battery and solar panel picked up (`highway`) | Solar panel online. |
| `SYS_SCANNER` | system | Scanner upgrade picked up (`dam`) | Scanner online. |
| `SYS_HEATCOIL` | system | Insulated shell and heat coil picked up (`pass`) | Heat coil online. |
| `SYS_SYNC` | system | Sync link found (`dam`) | Sync link found. |
| `SYS_ARM` | system | Arm repaired in the maintenance depot (`metro`) | Arm repaired. Magnet grip online. |
| `SYS_BOOSTER` | system | Signal booster picked up (`relay`) | Signal booster online. |
| `SYS_RELAY` | system | Relay repaired (`relay`, sets `relayOn`) | Relay restored. |
| `SYS_OVERLOAD` | system | Kip uses Emergency Overload | Overload. Cooling down. |
| `SYS_OVERLOAD_READY` | system | Kip rests at a charger after an Overload | Overload ready. |
| `SYS_TASK_PANEL` | system | Arriving on the `roof` | New task: clean panel fourteen. |
| `SYS_TASK_SOURCE` | system | After the signal ping on the roof | New task: find source. |
| `SYS_TASK_STOP` | system | After `VO_SIGNAL_01` | New task: don't let it stop. |
| `SYS_TASK_SOMEONE` | system | Ending *Walk on*, after `N_END_WALK` (and `N_END_WALK_SPARK` if it plays) | New task: find someone. |

---

## 8. Count

92 lines in total: 3 opening, 15 logs and signals, 4 Nell, 26 Vesper, 6 Rook, 3 Warden, 12 endings, 2 epilogue, 21 system (71 without the system voice).

By voice: narrator 9, Arceo 4, Tomas 1, Mae 2, Vos 5, Nell 4, Vesper 33, Rook 7, Warden 3, answer 1, aurora 2, system 21.

Areas used in triggers: `metro`, `relay`, `halden`, plus Act 4's `lighthouse` and `antenna`. Flags: `rookState` (`'freed' | 'stripped' | 'none'`), `relayOn`, `pipCarried`, `seedling`, `truthFound`, `wardenMethod`, `tookDelivery`. `VO_VESPER_GREET_FRIEND` needs all 10 counted logs.
